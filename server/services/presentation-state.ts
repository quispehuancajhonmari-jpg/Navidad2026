/**
 * Presentation state machine (Phase 5).
 *
 * Pure module: no I/O, no Nuxt, no Supabase. It resolves the phase of a
 * participant's presentation from the persisted values, which is what makes
 * the roulette recoverable after a disconnection (RR-08): the times are stored
 * in the database, so the state can always be rebuilt from the clock.
 */

import type { PresentationStatus } from '../../shared/types/domain'
import type { PresentationPhase } from '../../shared/types/presentation'

export type PresentationStateInput = {
  /** There is a current execution for the event. */
  hasExecution: boolean
  /** The participant has a presentation row in that execution. */
  hasPresentation: boolean
  status: PresentationStatus | null
  revealAt: string | null
  now: Date
}

export type PresentationStateResolution = {
  phase: PresentationPhase
  /** Milliseconds left until the reveal (0 when it already happened). */
  remainingMs: number
  /**
   * True when the server must persist the transition to `revealed`.
   * It happens when the animation time has already elapsed (for example after
   * a disconnection in the middle of the roulette).
   */
  finalize: boolean
}

const IDLE: PresentationStateResolution = { phase: 'waiting', remainingMs: 0, finalize: false }

/**
 * Resolves the phase of the participant's presentation.
 *
 * - `pending` → the administrator has not started the reveal yet.
 * - `ready`   → the participant can spin their own roulette.
 * - `spinning`→ the roulette is animating; `remainingMs` counts down to the
 *               persisted `reveal_at`.
 * - `revealed`→ the result is available (and must be finalized when the
 *               animation time has already elapsed).
 */
export function resolvePresentationState(input: PresentationStateInput): PresentationStateResolution {
  if (!input.hasExecution || !input.hasPresentation) return IDLE

  switch (input.status) {
    case 'pending':
      return { phase: 'pending', remainingMs: 0, finalize: false }

    case 'ready':
      return { phase: 'ready', remainingMs: 0, finalize: false }

    case 'spinning': {
      const revealAt = input.revealAt ? new Date(input.revealAt) : null
      if (!revealAt || Number.isNaN(revealAt.getTime())) {
        // Inconsistent row (no persisted reveal time): fall back to `ready`
        // instead of showing a roulette that can never finish.
        return { phase: 'ready', remainingMs: 0, finalize: false }
      }
      const remainingMs = revealAt.getTime() - input.now.getTime()
      if (remainingMs <= 0) {
        // The animation already finished: the server persists the reveal.
        return { phase: 'revealed', remainingMs: 0, finalize: true }
      }
      return { phase: 'spinning', remainingMs, finalize: false }
    }

    case 'revealed':
      return { phase: 'revealed', remainingMs: 0, finalize: false }

    default:
      // `failed` (or any unknown state): the participant waits for the admin.
      return { phase: 'pending', remainingMs: 0, finalize: false }
  }
}
