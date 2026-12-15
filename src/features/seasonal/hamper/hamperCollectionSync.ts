import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import {
  commitHamperSharedDetail,
  commitHamperSharedSnapshot,
  getHamperSharedIndex,
  upsertHamperSharedSummary,
  HAMPER_SHARED_CACHE_SCOPE,
  type HamperSharedSummary,
} from './hamperLocalStore';
import {
  getSavedHamperCollection,
  getSavedHamperCollectionSyncSnapshot,
} from './hamperRepository';
import {
  subscribeToHamperCollectionChanges,
  type HamperCollectionBroadcastMessage,
} from './hamperSync';

/** Emitted only after an authoritative nested Collection cache commit. */
export const HAMPER_COLLECTION_CACHE_UPDATED_EVENT = 'retailos:hamper-collection-cache-updated';
const REPLAY_RETENTION_MS = 72 * 60 * 60 * 1000;

export function startHamperCollectionSync(client: SupabaseClient | null): () => void {
  if (!client) return () => undefined;

  let stopped = false;
  let connecting = false;
  let bootstrapping = false;
  let channel: RealtimeChannel | null = null;
  let retryTimer: number | null = null;
  let failureCount = 0;
  let replayedCount = 0;
  let buffered: HamperCollectionBroadcastMessage[] = [];
  let authSubscription: { unsubscribe: () => void } | null = null;

  const clearRetry = () => {
    if (retryTimer !== null) window.clearTimeout(retryTimer);
    retryTimer = null;
  };

  const scheduleRetry = (task: () => Promise<void>) => {
    if (stopped || retryTimer !== null) return;
    const delay = Math.min(30_000, 1_000 * (2 ** Math.min(failureCount, 5)));
    retryTimer = window.setTimeout(() => {
      retryTimer = null;
      void task().catch(() => {
        failureCount += 1;
        scheduleRetry(task);
      });
    }, delay);
  };

  const dispatchUpdated = (collectionId?: string) => {
    window.dispatchEvent(new CustomEvent(HAMPER_COLLECTION_CACHE_UPDATED_EVENT, {
      detail: collectionId ? { collectionId } : {},
    }));
  };

  const reconcileSnapshot = async (): Promise<void> => {
    const snapshot = await getSavedHamperCollectionSyncSnapshot(client);
    const asOf = Date.parse(snapshot.asOf);
    if (!Number.isFinite(asOf)) throw new Error('Collection snapshot cursor is invalid.');
    await commitHamperSharedSnapshot({
      scopeId: HAMPER_SHARED_CACHE_SCOPE,
      hampers: snapshot.collections,
      lastEventAt: asOf,
    });
    failureCount = 0;
    replayedCount = 0;
    clearRetry();
    dispatchUpdated();
  };

  const reconcileMessage = async (message: HamperCollectionBroadcastMessage): Promise<void> => {
    const payload = message?.payload;
    if (!payload || typeof payload.collectionId !== 'string' ||
        !Number.isSafeInteger(payload.revision) || Number(payload.revision) < 1 ||
        !['created', 'updated', 'archived'].includes(String(payload.action))) {
      await reconcileSnapshot();
      return;
    }

    const eventTimestamp = typeof payload.updatedAt === 'string' ? Date.parse(payload.updatedAt) : NaN;
    // Keep a small replay overlap. The timestamp advances only the replay cursor; it never
    // supplies Collection content or authority.
    const eventAt = Number.isFinite(eventTimestamp)
      ? Math.max(0, Math.min(Date.now(), eventTimestamp) - 3_000)
      : Date.now() - 3_000;
    const index = await getHamperSharedIndex(HAMPER_SHARED_CACHE_SCOPE);
    const current = index?.entries.find((entry) => entry.id === payload.collectionId);
    if (current && current.revision >= Number(payload.revision)) {
      await upsertHamperSharedSummary(HAMPER_SHARED_CACHE_SCOPE, current, eventAt);
      if (message.meta?.replayed) replayedCount += 1;
      if (replayedCount >= 100) await reconcileSnapshot();
      return;
    }

    const authoritative = await getSavedHamperCollection(client, payload.collectionId);
    if (!authoritative) {
      // Missing/inaccessible cannot be interpreted from the event. A full active snapshot
      // is the only safe way to decide whether the stale cache entry should disappear.
      await reconcileSnapshot();
      return;
    }
    if (authoritative.revision < Number(payload.revision)) {
      throw new Error('Authoritative Collection revision is behind the invalidation event.');
    }

    const summary: HamperSharedSummary = {
      id: authoritative.id,
      name: authoritative.name,
      revision: authoritative.revision,
      status: authoritative.status,
      created_at: authoritative.created_at,
      updated_at: authoritative.updated_at,
      itemCount: authoritative.items.length,
    };

    if (authoritative.status === 'archived') {
      await upsertHamperSharedSummary(HAMPER_SHARED_CACHE_SCOPE, summary, eventAt);
    } else {
      await commitHamperSharedDetail(HAMPER_SHARED_CACHE_SCOPE, authoritative);
      await upsertHamperSharedSummary(HAMPER_SHARED_CACHE_SCOPE, summary, eventAt);
    }
    failureCount = 0;
    clearRetry();
    dispatchUpdated(authoritative.id);

    if (message.meta?.replayed) {
      replayedCount += 1;
      if (replayedCount >= 100) await reconcileSnapshot();
    }
  };

  const handleMessage = (message: HamperCollectionBroadcastMessage) => {
    if (stopped) return;
    if (bootstrapping) {
      buffered.push(message);
      return;
    }
    void reconcileMessage(message).catch(() => {
      failureCount += 1;
      // Preserve the last-known-good detail and repair from one authoritative snapshot.
      scheduleRetry(reconcileSnapshot);
    });
  };

  const connect = async (): Promise<void> => {
    if (stopped || connecting || channel || !navigator.onLine) return;
    connecting = true;
    try {
      const { data, error } = await client.auth.getSession();
      if (error || !data.session?.access_token) return;
      client.realtime.setAuth(data.session.access_token);

      const cachedIndex = await getHamperSharedIndex(HAMPER_SHARED_CACHE_SCOPE).catch(() => undefined);
      const cacheCursor = cachedIndex?.lastEventAt ?? 0;
      const replayExpired = !cachedIndex || cacheCursor === 0 ||
        Date.now() - cacheCursor >= REPLAY_RETENTION_MS;
      const replaySince = replayExpired ? Date.now() - 3_000 : cacheCursor;

      bootstrapping = replayExpired;
      buffered = [];
      channel = subscribeToHamperCollectionChanges(client, replaySince, handleMessage);

      if (replayExpired) {
        await reconcileSnapshot();
        bootstrapping = false;
        const pending = buffered;
        buffered = [];
        for (const message of pending) {
          if (stopped) break;
          await reconcileMessage(message);
        }
      }
      failureCount = 0;
      clearRetry();
    } catch {
      bootstrapping = false;
      failureCount += 1;
      scheduleRetry(async () => {
        if (channel) {
          await client.removeChannel(channel);
          channel = null;
        }
        await connect();
      });
    } finally {
      connecting = false;
    }
  };

  const authListener = client.auth.onAuthStateChange((_event, session) => {
    if (session?.access_token) {
      client.realtime.setAuth(session.access_token);
      void connect();
    } else if (channel) {
      void client.removeChannel(channel);
      channel = null;
    }
  });
  authSubscription = authListener.data.subscription;

  const handleOnline = () => { void connect(); };
  const handleVisibility = () => {
    if (document.visibilityState === 'visible') void connect();
  };
  window.addEventListener('online', handleOnline);
  document.addEventListener('visibilitychange', handleVisibility);
  void connect();

  return () => {
    stopped = true;
    clearRetry();
    authSubscription?.unsubscribe();
    window.removeEventListener('online', handleOnline);
    document.removeEventListener('visibilitychange', handleVisibility);
    if (channel) void client.removeChannel(channel);
    channel = null;
  };
}
