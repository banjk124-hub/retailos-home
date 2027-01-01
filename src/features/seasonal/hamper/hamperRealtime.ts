import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabaseClient } from '../../auth/services/supabaseClient';
import { parseHamperContextInvalidation } from './hamperRealtimePayload';
import type { HamperContextInvalidation } from './hamperRealtimePayload';
export type { HamperContextInvalidation } from './hamperRealtimePayload';

export type HamperRealtimeStatus = 'connecting' | 'connected' | 'reconnecting' | 'offline' | 'unavailable';


/**
 * Subscribe to the store-wide private invalidation channel. Events contain no
 * business fields and are never applied to the local projection; consumers must
 * catch up through get_hamper_picked_context; full-list catch-up is reserved
 * for subscription recovery and gaps.
 */
export function subscribeHamperContextInvalidations(
  onInvalidation: (event: HamperContextInvalidation | null) => void,
  onStatus: (status: HamperRealtimeStatus) => void,
): () => void {
  const client = supabaseClient;
  if (!client) {
    onStatus('unavailable');
    return () => undefined;
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    onStatus('offline');
  } else {
    onStatus('connecting');
  }

  let cancelled = false;
  let channel: RealtimeChannel | null = null;
  let statusAttemptStartedAt = performance.now();
  const seenEvents = new Set<string>();
  const latestRevisionByContext = new Map<string, number>();

  const connect = async () => {
    try {
      statusAttemptStartedAt = performance.now();
      await client.realtime.setAuth();
      if (cancelled) return;
      channel = client
        .channel('retailos:hamper:store:v1', { config: { private: true } })
        .on('broadcast', { event: 'context.changed' }, (message) => {
          const event = parseHamperContextInvalidation(message);
          if (!event) {
            onInvalidation(null);
            return;
          }
          if (seenEvents.has(event.eventId)) return;
          seenEvents.add(event.eventId);
          if (seenEvents.size > 256) {
            const oldest = seenEvents.values().next().value as string | undefined;
            if (oldest) seenEvents.delete(oldest);
          }
          const previousRevision = latestRevisionByContext.get(event.contextId) ?? 0;
          if (event.revision <= previousRevision) return;
          latestRevisionByContext.set(event.contextId, event.revision);
          onInvalidation(event);
        })
        .subscribe((status) => {
          if (cancelled) return;
          const now = performance.now();
          if (status === 'SUBSCRIBED') {
            console.info('[hamper.realtime.telemetry]', {
              stage: 'channel_subscribed',
              elapsedMs: Math.round((now - statusAttemptStartedAt) * 10) / 10,
            });
            statusAttemptStartedAt = now;
            onStatus('connected');
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            console.warn('[hamper.realtime.telemetry]', {
              stage: 'channel_reconnecting',
              status,
              elapsedMs: Math.round((now - statusAttemptStartedAt) * 10) / 10,
            });
            statusAttemptStartedAt = now;
            onStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'reconnecting');
          }
        });
    } catch {
      if (!cancelled) onStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'reconnecting');
    }
  };

  void connect();

  const onOffline = () => onStatus('offline');
  const onOnline = () => {
    if (cancelled) return;
    onStatus('reconnecting');
    // supabase-js reconnects the existing channel. A SUBSCRIBED status performs
    // the authoritative catch-up in the owning component.
  };
  window.addEventListener('offline', onOffline);
  window.addEventListener('online', onOnline);

  return () => {
    cancelled = true;
    window.removeEventListener('offline', onOffline);
    window.removeEventListener('online', onOnline);
    if (channel) void client.removeChannel(channel);
  };
}
