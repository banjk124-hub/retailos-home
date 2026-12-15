import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type { HamperSavedSnapshot } from './hamperLocalStore';

export type HamperBroadcastPayload = {
  hamperId?: string;
  revision?: number;
  action?: 'created' | 'updated' | 'archived';
  name?: string;
  status?: 'active' | 'archived';
  itemCount?: number;
  createdAt?: string;
  updatedAt?: string;
  hamper?: HamperSavedSnapshot | null;
  requiresSnapshot?: boolean;
};

export type HamperBroadcastMessage = {
  payload: HamperBroadcastPayload;
  meta?: { replayed?: boolean };
};

export function subscribeToHamperChanges(
  client: SupabaseClient,
  since: number,
  onMessage: (message: HamperBroadcastMessage) => void,
): RealtimeChannel {
  const targetChannel = client.channel('tet-hampers', {
    config: {
      private: true,
      broadcast: { replay: { since, limit: 100 } },
    },
  });

  // Isolate the supabase-js overloaded Broadcast callback signature at this boundary.
  const registerBroadcast = targetChannel.on as unknown as (
    type: 'broadcast',
    filter: { event: string },
    callback: (message: HamperBroadcastMessage) => void,
  ) => RealtimeChannel;

  return registerBroadcast.call(
    targetChannel,
    'broadcast',
    { event: 'hamper.changed' },
    onMessage,
  ).subscribe();
}


export type HamperCollectionInvalidation = {
  collectionId?: string;
  revision?: number;
  action?: 'created' | 'updated' | 'archived';
  updatedAt?: string;
};

export type HamperCollectionBroadcastMessage = {
  payload: HamperCollectionInvalidation;
  meta?: { replayed?: boolean };
};

/** App/session-scoped signal channel. Payload is never treated as committed data. */
export function subscribeToHamperCollectionChanges(
  client: SupabaseClient,
  since: number,
  onMessage: (message: HamperCollectionBroadcastMessage) => void,
): RealtimeChannel {
  const channel = client.channel('tet-hamper-collections', {
    config: {
      private: true,
      broadcast: { replay: { since, limit: 100 } },
    },
  });
  const registerBroadcast = channel.on as unknown as (
    type: 'broadcast',
    filter: { event: string },
    callback: (message: HamperCollectionBroadcastMessage) => void,
  ) => RealtimeChannel;
  return registerBroadcast.call(channel, 'broadcast', { event: 'collection.changed' }, onMessage).subscribe();
}
