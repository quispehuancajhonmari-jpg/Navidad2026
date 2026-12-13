import {
  PRESENTATION_SIGNAL_TYPES,
  type PresentationSignal,
  type PresentationSignalType,
} from '../types/presentation'

/**
 * Helpers of the real-time signals (Phase 5).
 *
 * A signal is a **non-sensitive hint**: an event id, an execution id, a type
 * and a timestamp. The parser is strict on purpose: an unexpected shape is
 * ignored instead of being used, so a malformed (or malicious) broadcast can
 * never inject data into the client.
 */

/** Name of the broadcast event used for every signal of an event. */
export const PRESENTATION_SIGNAL_EVENT = 'event'

/** Topic of the channel of an event. */
export function eventSignalTopic(eventId: string): string {
  return `event:${eventId}`
}

/**
 * Validates a received payload.
 *
 * Returns `null` when the payload is not a known signal of this event.
 */
export function parsePresentationSignal(
  payload: unknown,
  eventId: string,
): PresentationSignal | null {
  if (!payload || typeof payload !== 'object') return null
  const raw = payload as Record<string, unknown>

  const type = raw.type
  if (typeof type !== 'string') return null
  if (!(PRESENTATION_SIGNAL_TYPES as readonly string[]).includes(type)) return null

  if (raw.eventId !== eventId) return null

  const executionId =
    typeof raw.executionId === 'string' || raw.executionId === null ? raw.executionId : null

  return {
    type: type as PresentationSignalType,
    eventId,
    executionId,
    at: typeof raw.at === 'string' ? raw.at : new Date().toISOString(),
  }
}
