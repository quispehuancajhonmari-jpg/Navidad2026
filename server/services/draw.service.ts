import { randomInt } from 'node:crypto'
import type { H3Event } from 'h3'
import type { EventStatus } from '../../shared/types/domain'
import type {
  DrawAssignmentDetail,
  DrawAssignmentPair,
  DrawExecutionDetail,
  DrawExecutionSummary,
  DrawParticipantInput,
  DrawPresentationDetail,
} from '../../shared/types/draw'
import { drawExecuteSchema } from '../../shared/schemas/admin'
import { requireAdminUser } from './auth.service'
import { recordAdminAction } from './audit.service'
import { parseInput } from '../utils/validation'
import { useSupabaseAdmin } from '../utils/supabase'
import { getEventRecord } from '../repositories/events.repository'
import { listEventMemberRows } from '../repositories/event-members.repository'
import {
  countRevealedPresentations,
  executeDrawTransaction,
  getCurrentExecutionRecord,
  getExecutionByIdempotencyKey,
  getExecutionRecord,
  listExecutionAssignments,
  listExecutionPresentations,
  type DrawExecutionRow,
} from '../repositories/draw-executions.repository'
import { buildDrawReport, DrawInputError, generateDraw } from './draw-algorithm'

/** Event states from which a draw can be executed. */
export const DRAWABLE_EVENT_STATUSES: readonly EventStatus[] = ['ready', 'drawn', 'active']

/**
 * Range of the individual roulette animation. It is inside the range allowed
 * by the database constraint (1000..600000 ms) and it is generated once and
 * persisted so the experience can be reconstructed after a disconnection.
 */
export const ANIMATION_DURATION_MIN_MS = 8_000
export const ANIMATION_DURATION_MAX_MS = 15_000

type ActiveMember = {
  id: string
  displayName: string
  genderCategory: DrawParticipantInput['genderCategory']
}

async function loadActiveMembers(
  admin: ReturnType<typeof useSupabaseAdmin>,
  eventId: string,
): Promise<ActiveMember[]> {
  const rows = await listEventMemberRows(admin, eventId)
  return rows
    .filter((row) => row.membership_status === 'active')
    .map((row) => ({
      id: row.id,
      displayName: row.display_name_snapshot,
      genderCategory: row.gender_category,
    }))
}

/**
 * Every member of the event, including the ones deactivated after the draw.
 * Used to resolve the names and categories of a past execution.
 */
async function loadAllMembers(
  admin: ReturnType<typeof useSupabaseAdmin>,
  eventId: string,
): Promise<ActiveMember[]> {
  const rows = await listEventMemberRows(admin, eventId)
  return rows.map((row) => ({
    id: row.id,
    displayName: row.display_name_snapshot,
    genderCategory: row.gender_category,
  }))
}

async function creatorName(
  admin: ReturnType<typeof useSupabaseAdmin>,
  userId: string,
): Promise<string | null> {
  const { data, error } = await admin
    .from('profiles')
    .select('display_name, username')
    .eq('id', userId)
    .maybeSingle()
  if (error) return null
  const row = data as { display_name: string | null; username: string } | null
  return row ? (row.display_name || row.username) : null
}

/**
 * Builds the public summary of an execution.
 *
 * The report is the snapshot stored with the execution (statistics + documented
 * exceptions). It is only recalculated from the persisted assignments when the
 * snapshot is missing (executions created before the column existed).
 */
async function summarizeExecution(
  admin: ReturnType<typeof useSupabaseAdmin>,
  row: DrawExecutionRow,
  eventStatus: EventStatus,
  members: ActiveMember[],
  options: { replayed?: boolean; report?: DrawExecutionSummary['report'] } = {},
): Promise<DrawExecutionSummary> {
  const assignments = await listExecutionAssignments(admin, row.id)
  const report =
    options.report ??
    row.report ??
    buildDrawReport(
      members,
      assignments.map((assignment) => ({
        giverId: assignment.giver_member_id,
        receiverId: assignment.receiver_member_id,
      })),
      { algorithmVersion: row.algorithm_version },
    )

  // Independent reads: they do not need to wait for each other.
  const [presentations, createdByName] = await Promise.all([
    listExecutionPresentations(admin, row.id),
    creatorName(admin, row.created_by),
  ])

  return {
    id: row.id,
    eventId: row.event_id,
    executionNumber: row.execution_number,
    algorithmVersion: row.algorithm_version,
    status: row.status,
    isCurrent: row.is_current,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    createdBy: row.created_by,
    createdByName,
    assignmentCount: assignments.length,
    presentationCount: presentations.length,
    replayed: options.replayed ?? false,
    eventStatus,
    report,
    warnings: report.warnings,
  }
}

/**
 * Executes the draw of an event.
 *
 * The algorithm runs in the server (pure module) and the persistence happens
 * inside a single database transaction that locks the event row, so two
 * concurrent executions are serialized instead of producing incompatible
 * results. The idempotency key makes network retries safe.
 */
export async function executeDraw(
  event: H3Event,
  eventId: string,
  input: unknown,
): Promise<{ execution: DrawExecutionSummary }> {
  const actor = await requireAdminUser(event)
  const data = parseInput(drawExecuteSchema, input)
  const admin = useSupabaseAdmin(event)

  const eventRow = await getEventRecord(admin, eventId)
  if (!eventRow) throw createError({ statusCode: 404, statusMessage: 'Event not found' })

  // A repeated idempotency key returns the same execution: no duplicates.
  const replay = await getExecutionByIdempotencyKey(admin, eventId, data.idempotencyKey)
  if (replay) {
    const members = await loadActiveMembers(admin, eventId)
    const execution = await summarizeExecution(admin, replay, eventRow.status, members, {
      replayed: true,
    })
    execution.warnings = [
      'La clave de idempotencia ya se había usado: se devuelve la ejecución existente sin repetir el sorteo.',
      ...execution.report?.warnings ?? [],
    ]
    return { execution }
  }

  if (!DRAWABLE_EVENT_STATUSES.includes(eventRow.status)) {
    throw createError({
      statusCode: 409,
      statusMessage: `A draw can only be executed from 'ready', 'drawn' or 'active'. Current status: ${eventRow.status}`,
    })
  }

  // Previous execution: kept in the history but replaced by the new one.
  // The roster and the previous execution are independent reads.
  const [members, previous] = await Promise.all([
    loadActiveMembers(admin, eventId),
    getCurrentExecutionRecord(admin, eventId),
  ])
  if (members.length < 2) {
    throw createError({
      statusCode: 409,
      statusMessage: 'At least two active participants are required to run a draw',
    })
  }

  const revealedParticipants = previous
    ? await countRevealedPresentations(admin, previous.id)
    : 0

  const participants: DrawParticipantInput[] = members.map((member) => ({
    id: member.id,
    displayName: member.displayName,
    genderCategory: member.genderCategory,
  }))

  const seed = randomInt(0, 2 ** 31 - 1)
  let result
  try {
    result = generateDraw(participants, { seed })
  } catch (error) {
    if (error instanceof DrawInputError) {
      throw createError({ statusCode: 400, statusMessage: error.message })
    }
    throw error
  }

  const presentations = members.map((member) => ({
    participantId: member.id,
    animationDurationMs: randomInt(
      ANIMATION_DURATION_MIN_MS,
      ANIMATION_DURATION_MAX_MS + 1,
    ),
  }))

  const outcome = await executeDrawTransaction(admin, {
    eventId,
    idempotencyKey: data.idempotencyKey,
    createdBy: actor.id,
    algorithmVersion: result.report.algorithmVersion,
    assignments: result.assignments.map((assignment) => ({
      giverMemberId: assignment.giverId,
      receiverMemberId: assignment.receiverId,
    })),
    presentations,
    report: result.report,
  })

  const row = await getExecutionRecord(admin, outcome.executionId)
  if (!row) {
    throw createError({ statusCode: 500, statusMessage: 'The draw execution could not be loaded' })
  }

  const refreshedEvent = await getEventRecord(admin, eventId)
  const execution = await summarizeExecution(
    admin,
    row,
    refreshedEvent?.status ?? eventRow.status,
    members,
    { report: result.report },
  )

  // Warning when the draw is repeated (RS-11 / RS-14).
  const warnings = [...result.report.warnings]
  if (previous) {
    warnings.push(
      `Repetición del sorteo: la ejecución anterior #${previous.execution_number} se conserva en el historial, ` +
        'pero deja de ser la vigente.',
    )
    if (revealedParticipants > 0) {
      warnings.push(
        `Atención: ${revealedParticipants} participante(s) ya habían visto su resultado. ` +
          'Repetir el sorteo invalida los resultados que ya pudieran haber sido revelados.',
      )
    }
  }
  execution.warnings = warnings

  await recordAdminAction(event, actor, {
    action: 'draw.execute',
    entityType: 'draw_execution',
    entityId: row.id,
    metadata: {
      eventId,
      executionNumber: row.execution_number,
      algorithmVersion: result.report.algorithmVersion,
      participants: result.report.totalParticipants,
      crossGenderPairs: result.report.crossGenderPairs,
      sameGenderPairs: result.report.sameGenderPairs,
      neutralPairs: result.report.neutralPairs,
      maximized: result.report.maximized,
      repeated: Boolean(previous),
      previousExecutionNumber: previous?.execution_number ?? null,
      revealedParticipants,
    },
  })

  return { execution }
}

/** Full detail of an execution: assignments, presentations and report. */
export async function getExecutionDetail(
  event: H3Event,
  eventId: string,
  executionId: string,
): Promise<DrawExecutionDetail> {
  await requireAdminUser(event)
  const admin = useSupabaseAdmin(event)

  const eventRow = await getEventRecord(admin, eventId)
  if (!eventRow) throw createError({ statusCode: 404, statusMessage: 'Event not found' })

  const row = await getExecutionRecord(admin, executionId)
  if (!row || row.event_id !== eventId) {
    throw createError({ statusCode: 404, statusMessage: 'Draw execution not found' })
  }

  const members = await loadAllMembers(admin, eventId)
  const byId = new Map(members.map((member) => [member.id, member]))

  const assignments = await listExecutionAssignments(admin, executionId)
  const presentations = await listExecutionPresentations(admin, executionId)

  const assignmentDetails: DrawAssignmentDetail[] = assignments.map((assignment) => {
    const giver = byId.get(assignment.giver_member_id)
    const receiver = byId.get(assignment.receiver_member_id)
    return {
      id: assignment.id,
      giverMemberId: assignment.giver_member_id,
      giverName: giver?.displayName ?? '—',
      giverCategory: giver?.genderCategory ?? 'neutral',
      receiverMemberId: assignment.receiver_member_id,
      receiverName: receiver?.displayName ?? '—',
      receiverCategory: receiver?.genderCategory ?? 'neutral',
    }
  })

  const presentationDetails: DrawPresentationDetail[] = presentations.map((presentation) => ({
    id: presentation.id,
    participantMemberId: presentation.participant_id,
    participantName: byId.get(presentation.participant_id)?.displayName ?? '—',
    animationDurationMs: presentation.animation_duration_ms,
    revealAt: presentation.reveal_at,
    presentationStatus: presentation.presentation_status,
    startedAt: presentation.started_at,
    completedAt: presentation.completed_at,
  }))

  const summary = await summarizeExecution(admin, row, eventRow.status, members)
  const pairs: DrawAssignmentPair[] = assignments.map((assignment) => ({
    giverId: assignment.giver_member_id,
    receiverId: assignment.receiver_member_id,
  }))

  return {
    ...summary,
    idempotencyKey: row.idempotency_key,
    assignments: assignmentDetails,
    presentations: presentationDetails,
    // The stored snapshot wins: it is the report that was validated when the
    // draw ran. It is only recalculated for legacy executions without it.
    report:
      row.report ??
      summary.report ??
      buildDrawReport(members, pairs, { algorithmVersion: row.algorithm_version }),
  }
}
