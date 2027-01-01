export type HamperContextInvalidation = {
  eventId: string;
  contextId: string;
  revision: number;
};

type RealtimeEnvelope = {
  id?: unknown;
  event_id?: unknown;
  context_id?: unknown;
  revision?: unknown;
  event_type?: unknown;
};

/**
 * Supabase realtime.send() injects payload.id when the supplied payload does
 * not contain it. Accept that envelope and the pre-injection legacy shape,
 * while rejecting any unrelated extra fields.
 */
export function parseHamperContextInvalidation(message: unknown): HamperContextInvalidation | null {
  if (!message || typeof message !== 'object') return null;
  const outer = message as { payload?: unknown };
  const candidate = outer.payload && typeof outer.payload === 'object'
    ? outer.payload as RealtimeEnvelope
    : message as RealtimeEnvelope;
  const keys = Object.keys(candidate).sort();
  const hasSupabaseMessageId = Object.prototype.hasOwnProperty.call(candidate, 'id');
  const expectedKeys = hasSupabaseMessageId
    ? 'context_id|event_id|event_type|id|revision'
    : 'context_id|event_id|event_type|revision';
  if (candidate.event_type !== 'context.changed'
    || keys.length !== (hasSupabaseMessageId ? 5 : 4)
    || keys.join('|') !== expectedKeys
    || (hasSupabaseMessageId && (typeof candidate.id !== 'string' || !candidate.id))
    || typeof candidate.event_id !== 'string' || !candidate.event_id
    || typeof candidate.context_id !== 'string' || !candidate.context_id
    || typeof candidate.revision !== 'number' || !Number.isSafeInteger(candidate.revision)
    || candidate.revision < 1) return null;
  return {
    eventId: candidate.event_id,
    contextId: candidate.context_id,
    revision: candidate.revision,
  };
}
