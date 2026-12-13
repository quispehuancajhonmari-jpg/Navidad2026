import type { H3Event } from 'h3'
import type { PresentationSignal, PresentationSignalType } from '../../shared/types/presentation'
import {
  PRESENTATION_SIGNAL_EVENT,
  eventSignalTopic,
} from '../../shared/utils/presentation-signals'
import { useSupabaseAdmin } from './supabase'

/**
 * Real-time signals (Phase 5).
 *
 * The payload of a signal is deliberately minimal: an event identifier, an
 * execution identifier, a type and a timestamp. **No names, no assignments and
 * no results** are ever broadcast (RR-07): a signal is only a hint that tells
 * the clients "something changed, ask the server again".
 *
 * The server stays the authority: if the broadcast fails (Realtime disabled,
 * network hiccup, ...) the clients keep working through the refetch fallback.
 */

/**
 * Publishes a signal on the channel of an event.
 *
 * It never throws: a failure only means that the clients will notice the
 * change through the refetch fallback.
 */
export async function broadcastEventSignal(
  event: H3Event,
  signal: { type: PresentationSignalType; eventId: string; executionId: string | null },
): Promise<boolean> {
  try {
    const admin = useSupabaseAdmin(event)
    const payload: PresentationSignal = {
      type: signal.type,
      eventId: signal.eventId,
      executionId: signal.executionId,
      at: new Date().toISOString(),
    }

    const channel = admin.channel(eventSignalTopic(signal.eventId))
    try {
      // REST broadcast: it does not need to subscribe to the channel.
      const result = (await channel.httpSend(PRESENTATION_SIGNAL_EVENT, payload)) as
        | { success: true }
        | { success: false; status: number; error: string }
      if (result?.success !== true) {
        // The clients keep working through the refetch fallback, but the
        // failure is not silent: it is the only symptom of a broken Realtime.
        console.warn('[realtime] broadcast rejected', {
          type: signal.type,
          eventId: signal.eventId,
          status: result?.status,
          error: result?.error,
        })
        return false
      }
      return true
    } finally {
      await admin.removeChannel(channel)
    }
  } catch (error) {
    // A failed broadcast is not an error: the refetch fallback covers it.
    console.warn('[realtime] broadcast failed', {
      type: signal.type,
      eventId: signal.eventId,
      error: error instanceof Error ? error.message : String(error),
    })
    return false
  }
}
