import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js'
import {
  PRESENTATION_SIGNAL_EVENT,
  parsePresentationSignal,
} from '../../shared/utils/presentation-signals'
import type { PresentationSignal } from '../../shared/types/presentation'

/**
 * Real-time signals of an event (Phase 5).
 *
 * The channel only carries **non-sensitive** hints (identifiers and
 * timestamps). When a signal arrives, the client refetches its own state from
 * the server: the server is the authority and the broadcast is only a way to
 * notice a change quickly (documento-tecnico 12.3 and 12.4).
 *
 * If Realtime is not available, `failed` stays true and the page keeps working
 * with the polling fallback.
 */

let client: SupabaseClient | null = null

/** Lazily created browser client (public key only, no session persistence). */
function realtimeClient(): SupabaseClient | null {
  if (client) return client
  const config = useRuntimeConfig()
  const url = config.public.supabaseUrl
  const key = config.public.supabaseKey
  if (!url || !key) return null
  client = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
  return client
}

/**
 * Validates a received payload. Only the known fields are accepted: an
 * unexpected shape is ignored instead of being used.
 */
export { parsePresentationSignal } from '../../shared/utils/presentation-signals'

/**
 * Subscribes to the signals of an event.
 *
 * `onSignal` is called with every valid signal of the channel.
 */
export function useEventSignals(
  eventId: string,
  onSignal: (signal: PresentationSignal) => void,
): { connected: Ref<boolean>; failed: Ref<boolean> } {
  const connected = ref(false)
  const failed = ref(false)
  let channel: RealtimeChannel | null = null

  onMounted(() => {
    const supabase = realtimeClient()
    if (!supabase) {
      failed.value = true
      return
    }

    channel = supabase.channel(`event:${eventId}`, {
      config: { broadcast: { self: false } },
    })

    channel.on('broadcast', { event: PRESENTATION_SIGNAL_EVENT }, (message) => {
      const signal = parsePresentationSignal(message.payload, eventId)
      if (signal) onSignal(signal)
    })

    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        connected.value = true
        failed.value = false
        return
      }
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        connected.value = false
        failed.value = true
      }
    })
  })

  onBeforeUnmount(() => {
    const current = channel
    channel = null
    if (current) void realtimeClient()?.removeChannel(current)
  })

  return { connected, failed }
}
