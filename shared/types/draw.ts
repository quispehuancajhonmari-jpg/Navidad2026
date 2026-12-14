import type {
  DrawExecutionStatus,
  EventStatus,
  GenderCategory,
  PresentationStatus,
} from './domain'

/** Participant as seen by the draw algorithm. */
export type DrawParticipantInput = {
  id: string
  displayName: string
  genderCategory: GenderCategory
}

/** A single assignment: `giverId` gives to `receiverId`. */
export type DrawAssignmentPair = {
  giverId: string
  receiverId: string
}

/**
 * Documented exception of a draw (RS-09). Only assignments between two
 * participants of the same explicit category are reported as exceptions;
 * assignments involving a neutral category are allowed (RS-08) and are only
 * counted in the report statistics.
 */
export type DrawException = {
  kind: 'same_gender'
  giverId: string
  giverName: string
  giverCategory: GenderCategory
  receiverId: string
  receiverName: string
  receiverCategory: GenderCategory
  detail: string
}

/** Validation report of a draw. */
export type DrawReport = {
  algorithmVersion: string
  seed: number
  totalParticipants: number
  crossGenderPairs: number
  sameGenderPairs: number
  neutralPairs: number
  maxPossibleCrossGenderPairs: number
  maximized: boolean
  oddParticipants: boolean
  /** Number of disjoint assignment cycles (1 = everyone in one ring). */
  cycleCount: number
  /** Size of the largest cycle. */
  largestCycleSize: number
  /** Mutual pairs (A->B and B->A), i.e. 2-cycles. */
  mutualPairs: number
  categoryCounts: Record<GenderCategory, number>
  warnings: string[]
  exceptions: DrawException[]
}

export type DrawResult = {
  assignments: DrawAssignmentPair[]
  report: DrawReport
}

/** Summary of an execution returned by the API. */
export type DrawExecutionSummary = {
  id: string
  eventId: string
  executionNumber: number
  algorithmVersion: string
  status: DrawExecutionStatus
  isCurrent: boolean
  startedAt: string
  completedAt: string | null
  createdBy: string
  createdByName: string | null
  assignmentCount: number
  presentationCount: number
  /** True when the idempotency key matched an already existing execution. */
  replayed: boolean
  eventStatus: EventStatus
  report: DrawReport | null
  warnings: string[]
}

export type DrawAssignmentDetail = {
  id: string
  giverMemberId: string
  giverName: string
  giverCategory: GenderCategory
  receiverMemberId: string
  receiverName: string
  receiverCategory: GenderCategory
}

export type DrawPresentationDetail = {
  id: string
  participantMemberId: string
  participantName: string
  animationDurationMs: number
  revealAt: string | null
  presentationStatus: PresentationStatus
  startedAt: string | null
  completedAt: string | null
}

/** Full detail of an execution. */
export type DrawExecutionDetail = DrawExecutionSummary & {
  idempotencyKey: string | null
  assignments: DrawAssignmentDetail[]
  presentations: DrawPresentationDetail[]
}
