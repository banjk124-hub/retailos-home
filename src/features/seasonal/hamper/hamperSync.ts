import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

export type HamperBroadcastPayload = {
  hamperId?: string;
  revision?: number;
  action?: 'created' | 'updated';
  name?: string;
  status?: 'active' | 'archived';
  itemCount?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type HamperBroadcastMessage = {
  payload: HamperBroadcastPayload;
  meta?: { replayed?: boolean };
};

export type HamperSyncStatus = 'SUBSCRIBED' | 'CHANNEL_ERROR' | 'TIMED_OUT' | 'CLOSED' | string;

export function subscribeToHamperChanges(
  client: SupabaseClient,
  since: number,
  onMessage: (message: HamperBroadcastMessage) => void,
  onStatus?: (status: HamperSyncStatus) => void,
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
  ).subscribe((status) => onStatus?.(status));
}
