/**
 * Domain types shared by server and client (Phase 2 data design).
 * Mirrors the PostgreSQL enums in supabase/migrations/202612110003_domain_schema.sql.
 */

export const EVENT_STATUSES = [
  'draft',
  'ready',
  'drawn',
  'active',
  'finished',
  'cancelled',
] as const
export type EventStatus = (typeof EVENT_STATUSES)[number]

/**
 * Administrative status transitions (Phase 3). `drawn` is normally reached only
 * through the draw engine (Phase 4); it is included here so the workflow can be
 * completed manually if needed.
 */
export const EVENT_STATUS_TRANSITIONS: Record<EventStatus, readonly EventStatus[]> = {
  draft: ['ready', 'cancelled'],
  ready: ['draft', 'drawn', 'cancelled'],
  drawn: ['ready', 'active', 'cancelled'],
  active: ['finished', 'cancelled'],
  finished: [],
  cancelled: ['draft'],
}

export function canTransitionEventStatus(from: EventStatus, to: EventStatus): boolean {
  return EVENT_STATUS_TRANSITIONS[from].includes(to)
}

export const MEMBERSHIP_STATUSES = ['active', 'inactive'] as const
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number]

export const GENDER_CATEGORIES = ['female', 'male', 'neutral'] as const
export type GenderCategory = (typeof GENDER_CATEGORIES)[number]

export const DRAW_EXECUTION_STATUSES = ['pending', 'completed', 'failed'] as const
export type DrawExecutionStatus = (typeof DRAW_EXECUTION_STATUSES)[number]

/**
 * States of an individual presentation (Phase 5).
 *
 * `pending` → the draw exists but the reveal has not started.
 * `ready`   → the reveal is armed and the participant can spin.
 * `spinning`→ the roulette is animating (the times are persisted).
 * `revealed`→ the participant already saw their result.
 * `failed`  → the presentation could not be completed.
 */
export const PRESENTATION_STATUSES = [
  'pending',
  'ready',
  'spinning',
  'revealed',
  'failed',
] as const
export type PresentationStatus = (typeof PRESENTATION_STATUSES)[number]

export type Event = {
  id: string
  name: string
  year: number
  eventDate: string | null
  budget: number | null
  status: EventStatus
  createdAt: string
  updatedAt: string
}

export type EventMember = {
  id: string
  eventId: string
  userId: string
  familyId: string
  displayNameSnapshot: string
  genderCategory: GenderCategory
  membershipStatus: MembershipStatus
  createdAt: string
  updatedAt: string
}

export type DrawExecution = {
  id: string
  eventId: string
  executionNumber: number
  algorithmVersion: string
  status: DrawExecutionStatus
  isCurrent: boolean
  startedAt: string
  completedAt: string | null
  createdBy: string
}

export type Assignment = {
  id: string
  executionId: string
  giverMemberId: string
  receiverMemberId: string
  createdAt: string
}

export type DrawPresentation = {
  id: string
  executionId: string
  participantId: string
  animationDurationMs: number
  revealAt: string | null
  presentationStatus: PresentationStatus
  startedAt: string | null
  completedAt: string | null
}

export type AuditLogEntry = {
  id: number
  actorId: string | null
  action: string
  entityType: string
  entityId: string | null
  metadata: Record<string, unknown>
  createdAt: string
}
