import type { H3Event } from 'h3'
import type { EventStatus } from '../../shared/types/domain'
import type {
  AdminPresentationEntry,
  AdminPresentationState,
  ParticipantEventState,
  ParticipantEventSummary,
  ParticipantPresentation,
} from '../../shared/types/presentation'
import { finishPresentationSchema } from '../../shared/schemas/presentation'
import { requireAdminUser, requireAuthUser } from './auth.service'
import { recordAdminAction } from './audit.service'
import { parseInput } from '../utils/validation'
import { useSupabaseAdmin } from '../utils/supabase'
import { broadcastEventSignal } from '../utils/realtime'
import { getEventRecord } from '../repositories/events.repository'
import { listEventMemberRows } from '../repositories/event-members.repository'
import { getCurrentExecutionRecord } from '../repositories/draw-executions.repository'
import {
  countPresentationStatuses,
  finalizePresentation,
  finishPresentationTransaction,
  getOwnReceiverDisplayName,
  getParticipantPresentationBundle,
  listExecutionPresentationRows,
  startParticipantSpin as startParticipantSpinRecord,
  startPresentationTransaction,
  type PresentationStateRow,
} from '../repositories/presentations.repository'
import { resolvePresentationState } from './presentation-state'

/**
 * Phase 5 service: individual reveal (roulette) and real-time signals.
 *
 * Authorization boundary: the participant identity always comes from the
 * session, never from the request body. The queries are filtered by the
 * member id of the session, so a participant can only ever read their own
 * presentation and their own result (RR-06).
 */

type ParticipantContext = {
  memberId: string
  displayName: string
  event: { id: string; name: string; year: number; status: EventStatus }
  execution: { id: string; executionNumber: number } | null
  presentation: PresentationStateRow | null
}

/**
 * Resolves the participant's enrollment in the event of the request.
 *
 * The event, the enrollment and the current execution are resolved with two
 * parallel rounds: every Supabase round trip costs a few hundred
 * milliseconds and the endpoint is hit by the polling fallback of every open
 * browser.
 */
async function resolveParticipantContext(
  event: H3Event,
  eventId: string,
): Promise<ParticipantContext> {
  const user = await requireAuthUser(event)
  const admin = useSupabaseAdmin(event)

  const [domainEvent, membershipResult] = await Promise.all([
    getEventRecord(admin, eventId),
    // The membership is resolved from the session: the client cannot ask for
    // somebody else's presentation.
    admin
      .from('event_members')
      .select('id, display_name_snapshot, membership_status')
      .eq('event_id', eventId)
      .eq('user_id', user.id)
      .eq('membership_status', 'active')
      .maybeSingle(),
  ])

  if (!domainEvent) throw createError({ statusCode: 404, statusMessage: 'Event not found' })

  if (membershipResult.error) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to load the enrollment' })
  }
  const membership = membershipResult.data as
    | { id: string; display_name_snapshot: string; membership_status: string }
    | null
  if (!membership) {
    throw createError({
      statusCode: 403,
      statusMessage: 'You are not enrolled in this event',
    })
  }

  // The execution and the presentation of the participant come in a single
  // request (embedded resource).
  const bundle = await getParticipantPresentationBundle(admin, eventId, membership.id)

  return {
    memberId: membership.id,
    displayName: membership.display_name_snapshot,
    event: {
      id: domainEvent.id,
      name: domainEvent.name,
      year: domainEvent.year,
      status: domainEvent.status,
    },
    execution: bundle.execution,
    presentation: bundle.presentation,
  }
}

/**
 * Builds the state of the participant from an already resolved context.
 *
 * When the animation time has already elapsed (the participant was
 * disconnected in the middle of the roulette) the reveal is persisted before
 * answering, so the recovery is visible to every later request (RR-08).
 */
async function buildParticipantState(
  admin: ReturnType<typeof useSupabaseAdmin>,
  context: ParticipantContext,
  presentationOverride?: PresentationStateRow | null,
): Promise<ParticipantEventState> {
  const now = new Date()

  let presentation =
    presentationOverride === undefined ? context.presentation : presentationOverride
  const resolution = resolvePresentationState({
    hasExecution: Boolean(context.execution),
    hasPresentation: Boolean(presentation),
    status: presentation?.presentation_status ?? null,
    revealAt: presentation?.reveal_at ?? null,
    now,
  })

  if (resolution.finalize && presentation) {
    const finalized = await finalizePresentation(admin, presentation.id, now.toISOString())
    if (finalized) presentation = finalized
  }

  const phase = resolution.finalize ? 'revealed' : resolution.phase

  const participantPresentation: ParticipantPresentation | null = presentation
    ? {
        status: presentation.presentation_status,
        animationDurationMs: presentation.animation_duration_ms,
        startedAt: presentation.started_at,
        revealAt: presentation.reveal_at,
        completedAt: presentation.completed_at,
        remainingMs: resolution.remainingMs,
      }
    : null

  let result: ParticipantEventState['result'] = null
  if (phase === 'revealed' && context.execution) {
    // Only the participant's own assignment is read, and only once the reveal
    // has happened (RR-06).
    const receiverDisplayName = await getOwnReceiverDisplayName(
      admin,
      context.execution.id,
      context.memberId,
    )
    if (receiverDisplayName) result = { receiverDisplayName }
  }

  return {
    event: context.event,
    participant: { displayName: context.displayName },
    execution: context.execution,
    phase,
    presentation: participantPresentation,
    result,
    serverTime: now.toISOString(),
  }
}

/**
 * State of the participant's own presentation.
 */
export async function getParticipantEventState(
  event: H3Event,
  eventId: string,
): Promise<ParticipantEventState> {
  const admin = useSupabaseAdmin(event)
  const context = await resolveParticipantContext(event, eventId)
  return buildParticipantState(admin, context)
}

/**
 * Starts the roulette of the participant.
 *
 * Idempotent: if the roulette is already spinning (or finished) the current
 * state is returned instead of failing.
 */
export async function startParticipantSpin(
  event: H3Event,
  eventId: string,
): Promise<ParticipantEventState> {
  const admin = useSupabaseAdmin(event)
  const context = await resolveParticipantContext(event, eventId)

  if (!context.execution) {
    throw createError({
      statusCode: 409,
      statusMessage: 'There is no draw to reveal yet',
    })
  }
  if (!context.presentation) {
    throw createError({
      statusCode: 409,
      statusMessage: 'You are not part of the current draw',
    })
  }

  const current = context.presentation
  if (current.presentation_status === 'pending') {
    throw createError({
      statusCode: 409,
      statusMessage: 'The reveal has not started yet',
    })
  }

  if (current.presentation_status === 'ready') {
    const startedAt = new Date()
    const revealAt = new Date(startedAt.getTime() + current.animation_duration_ms)
    const started = await startParticipantSpinRecord(admin, {
      executionId: context.execution.id,
      memberId: context.memberId,
      startedAt: startedAt.toISOString(),
      revealAt: revealAt.toISOString(),
    })
    // The row that was actually written is the one that is reported: a
    // concurrent click may have won the compare-and-set.
    return buildParticipantState(admin, context, started ?? current)
  }

  return buildParticipantState(admin, context)
}

/** Events the participant is enrolled in, with the phase of their reveal. */
export async function listParticipantEvents(event: H3Event): Promise<ParticipantEventSummary[]> {
  const user = await requireAuthUser(event)
  const admin = useSupabaseAdmin(event)

  const { data: memberships, error: membershipError } = await admin
    .from('event_members')
    .select('id, event_id')
    .eq('user_id', user.id)
    .eq('membership_status', 'active')
  if (membershipError) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to load the enrollments' })
  }
  if (!memberships || memberships.length === 0) return []

  const memberByEvent = new Map(
    (memberships as Array<{ id: string; event_id: string }>).map((row) => [
      row.event_id,
      row.id,
    ]),
  )
  const eventIds = [...memberByEvent.keys()]
  const memberIds = [...memberByEvent.values()]

  const [{ data: events, error: eventsError }, { data: executions, error: executionsError }] =
    await Promise.all([
      admin
        .from('events')
        .select('id, name, year, status')
        .in('id', eventIds)
        .order('year', { ascending: false }),
      admin
        .from('draw_executions')
        .select('id, event_id')
        .eq('is_current', true)
        .in('event_id', eventIds),
    ])
  if (eventsError) throw createError({ statusCode: 500, statusMessage: 'Failed to load the events' })
  if (executionsError) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to load the current executions' })
  }

  const executionByEvent = new Map(
    ((executions ?? []) as Array<{ id: string; event_id: string }>).map((row) => [
      row.event_id,
      row.id,
    ]),
  )

  const executionIds = [...executionByEvent.values()]
  const { data: presentations, error: presentationsError } =
    executionIds.length && memberIds.length
      ? await admin
          .from('draw_presentations')
          .select('execution_id, participant_id, presentation_status, reveal_at')
          .in('execution_id', executionIds)
          .in('participant_id', memberIds)
      : { data: [], error: null }
  if (presentationsError) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to load the presentations' })
  }

  const presentationByExecution = new Map<string, PresentationStateRow>()
  for (const row of (presentations ?? []) as Array<{
    execution_id: string
    participant_id: string
    presentation_status: PresentationStateRow['presentation_status']
    reveal_at: string | null
  }>) {
    const key = `${row.execution_id}:${row.participant_id}`
    presentationByExecution.set(key, {
      id: key,
      execution_id: row.execution_id,
      participant_id: row.participant_id,
      animation_duration_ms: 0,
      reveal_at: row.reveal_at,
      presentation_status: row.presentation_status,
      started_at: null,
      completed_at: null,
      created_at: '',
    })
  }

  const now = new Date()
  return ((events ?? []) as Array<{
    id: string
    name: string
    year: number
    status: EventStatus
  }>).map((domainEvent) => {
    const memberId = memberByEvent.get(domainEvent.id)!
    const executionId = executionByEvent.get(domainEvent.id) ?? null
    const presentation = executionId
      ? presentationByExecution.get(`${executionId}:${memberId}`) ?? null
      : null

    const resolution = resolvePresentationState({
      hasExecution: Boolean(executionId),
      hasPresentation: Boolean(presentation),
      status: presentation?.presentation_status ?? null,
      revealAt: presentation?.reveal_at ?? null,
      now,
    })

    return {
      id: domainEvent.id,
      name: domainEvent.name,
      year: domainEvent.year,
      status: domainEvent.status,
      phase: resolution.phase,
      executionId,
      revealed: resolution.phase === 'revealed',
    }
  })
}

/** Administrator view of the reveal: who has already seen their result. */
export async function getAdminPresentationState(
  event: H3Event,
  eventId: string,
): Promise<AdminPresentationState> {
  await requireAdminUser(event)
  const admin = useSupabaseAdmin(event)

  const [domainEvent, execution, members] = await Promise.all([
    getEventRecord(admin, eventId),
    getCurrentExecutionRecord(admin, eventId),
    listEventMemberRows(admin, eventId),
  ])

  if (!domainEvent) throw createError({ statusCode: 404, statusMessage: 'Event not found' })

  const nameByMember = new Map(members.map((member) => [member.id, member.display_name_snapshot]))

  if (!execution) {
    return {
      event: { id: domainEvent.id, name: domainEvent.name, status: domainEvent.status },
      execution: null,
      counts: { pending: 0, ready: 0, spinning: 0, revealed: 0, failed: 0, total: 0 },
      participants: [],
      canStart: false,
      canFinish: false,
    }
  }

  const rows = await listExecutionPresentationRows(admin, execution.id)
  const counts = countPresentationStatuses(rows)

  const participants: AdminPresentationEntry[] = rows.map((row) => ({
    memberId: row.participant_id,
    displayName: nameByMember.get(row.participant_id) ?? '—',
    status: row.presentation_status,
    startedAt: row.started_at,
    revealAt: row.reveal_at,
    completedAt: row.completed_at,
  }))

  return {
    event: { id: domainEvent.id, name: domainEvent.name, status: domainEvent.status },
    execution: { id: execution.id, executionNumber: execution.execution_number },
    counts,
    participants,
    canStart:
      (domainEvent.status === 'drawn' || domainEvent.status === 'active') &&
      counts.pending > 0,
    canFinish: domainEvent.status === 'active',
  }
}

/**
 * Starts the reveal: every participant of the current execution moves to
 * `ready` and can spin their own roulette.
 */
export async function startEventPresentation(
  event: H3Event,
  eventId: string,
): Promise<AdminPresentationState> {
  const actor = await requireAdminUser(event)
  const admin = useSupabaseAdmin(event)

  const outcome = await startPresentationTransaction(admin, {
    eventId,
    startedBy: actor.id,
  })

  // Non-sensitive signal: the clients refetch their own state.
  await broadcastEventSignal(event, {
    type: 'presentation.started',
    eventId,
    executionId: outcome.executionId,
  })

  await recordAdminAction(event, actor, {
    action: 'presentation.start',
    entityType: 'event',
    entityId: eventId,
    metadata: {
      executionId: outcome.executionId,
      executionNumber: outcome.executionNumber,
      armed: outcome.armed,
      total: outcome.total,
    },
  })

  return getAdminPresentationState(event, eventId)
}

/**
 * Closes the event. It refuses to do it while there are participants that
 * have not revealed their result, unless the administrator forces it (RR-09).
 */
export async function finishEventPresentation(
  event: H3Event,
  eventId: string,
  input: unknown,
): Promise<AdminPresentationState> {
  const actor = await requireAdminUser(event)
  const admin = useSupabaseAdmin(event)
  const data = parseInput(finishPresentationSchema, input)

  const outcome = await finishPresentationTransaction(admin, {
    eventId,
    force: data.force,
  })

  await broadcastEventSignal(event, {
    type: 'presentation.finished',
    eventId,
    executionId: null,
  })

  await recordAdminAction(event, actor, {
    action: 'presentation.finish',
    entityType: 'event',
    entityId: eventId,
    metadata: {
      notRevealed: outcome.notRevealed,
      forced: outcome.forced,
    },
  })

  return getAdminPresentationState(event, eventId)
}
