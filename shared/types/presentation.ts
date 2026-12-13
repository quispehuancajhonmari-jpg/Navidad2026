/**
 * Phase 5 contracts: individual reveal (roulette) and real-time signals.
 *
 * The participant view is strictly individual: the server resolves the state
 * from the authenticated session and only ever returns the participant's own
 * presentation and their own result (RR-06).
 */

import type { EventStatus, PresentationStatus } from './domain'

/**
 * Phases of the presentation state machine, as seen by the participant.
 *
 * - `waiting`  there is no current execution yet (or no presentation for them)
 * - `pending`  the draw exists but the administrator has not started the reveal
 * - `ready`    the reveal is armed: the participant can spin their own roulette
 * - `spinning` the roulette is animating (the times are persisted, so it can be
 *              reconstructed after a disconnection)
 * - `revealed` the result is available to the participant
 */
export const PRESENTATION_PHASES = ['waiting', 'pending', 'ready', 'spinning', 'revealed'] as const
export type PresentationPhase = (typeof PRESENTATION_PHASES)[number]

/** State of the participant's own presentation. */
export type ParticipantPresentation = {
  status: PresentationStatus
  animationDurationMs: number
  startedAt: string | null
  revealAt: string | null
  completedAt: string | null
  /** Milliseconds left until the reveal (0 when it already happened). */
  remainingMs: number
}

/** The participant's own result: the only assignment they may ever read. */
export type ParticipantResult = {
  receiverDisplayName: string
}

export type ParticipantEventState = {
  event: {
    id: string
    name: string
    year: number
    status: EventStatus
  }
  /** Identity of the participant: resolved from the session, never sent by the client. */
  participant: {
    displayName: string
  }
  execution: {
    id: string
    executionNumber: number
  } | null
  phase: PresentationPhase
  presentation: ParticipantPresentation | null
  result: ParticipantResult | null
  /** Server clock: the client uses it to compensate for clock drift. */
  serverTime: string
}

/** Compact state used by the participant's home screen. */
export type ParticipantEventSummary = {
  id: string
  name: string
  year: number
  status: EventStatus
  phase: PresentationPhase
  executionId: string | null
  revealed: boolean
}

/** One row of the administrator's "revealed" table. */
export type AdminPresentationEntry = {
  memberId: string
  displayName: string
  status: PresentationStatus
  startedAt: string | null
  revealAt: string | null
  completedAt: string | null
}

export type AdminPresentationState = {
  event: {
    id: string
    name: string
    status: EventStatus
  }
  execution: {
    id: string
    executionNumber: number
  } | null
  counts: Record<PresentationStatus, number> & { total: number }
  participants: AdminPresentationEntry[]
  canStart: boolean
  canFinish: boolean
}

/**
 * Real-time signals. They only carry identifiers and timestamps: never a
 * name, never an assignment (RR-07). The server is the authority, so a
 * signal is only a hint that triggers a refetch.
 */
export const PRESENTATION_SIGNAL_TYPES = [
  'draw.executed',
  'presentation.started',
  'presentation.finished',
] as const
export type PresentationSignalType = (typeof PRESENTATION_SIGNAL_TYPES)[number]

export type PresentationSignal = {
  type: PresentationSignalType
  eventId: string
  executionId: string | null
  at: string
}
