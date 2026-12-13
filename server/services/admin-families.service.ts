import type { H3Event } from 'h3'
import type { FamilyDetail, FamilySummary } from '../../shared/types/admin'
import { familyCreateSchema, familyUpdateSchema } from '../../shared/schemas/admin'
import { requireAdminUser } from './auth.service'
import { recordAdminAction } from './audit.service'
import { parseInput } from '../utils/validation'
import { useSupabaseAdmin } from '../utils/supabase'
import {
  createFamilyRecord,
  deleteFamilyRecord,
  getFamilyRecord,
  listFamilyRecords,
  toFamilySummary,
  updateFamilyRecord,
} from '../repositories/families.repository'
import { listParticipantSummaries } from '../repositories/profiles.repository'
import { countEventMembersByFamily } from '../repositories/event-members.repository'

export async function listFamilies(event: H3Event): Promise<{ families: FamilySummary[] }> {
  await requireAdminUser(event)
  const admin = useSupabaseAdmin(event)
  return { families: await listFamilyRecords(admin) }
}

export async function getFamily(event: H3Event, familyId: string): Promise<FamilyDetail> {
  await requireAdminUser(event)
  const admin = useSupabaseAdmin(event)
  const family = await getFamilyRecord(admin, familyId)
  if (!family) throw createError({ statusCode: 404, statusMessage: 'Family not found' })
  const members = await listParticipantSummaries(admin, { familyId })
  return { ...family, members }
}

export async function createFamily(event: H3Event, input: unknown) {
  const actor = await requireAdminUser(event)
  const data = parseInput(familyCreateSchema, input)
  const admin = useSupabaseAdmin(event)
  const row = await createFamilyRecord(admin, data, actor.id)
  await recordAdminAction(event, actor, {
    action: 'family.create',
    entityType: 'family',
    entityId: row.id,
    metadata: { name: row.name },
  })
  return { family: toFamilySummary(row) }
}

export async function updateFamily(event: H3Event, familyId: string, input: unknown) {
  const actor = await requireAdminUser(event)
  const data = parseInput(familyUpdateSchema, input)
  const admin = useSupabaseAdmin(event)
  const row = await updateFamilyRecord(admin, familyId, data, actor.id)
  await recordAdminAction(event, actor, {
    action: 'family.update',
    entityType: 'family',
    entityId: row.id,
    metadata: { fields: Object.keys(data) },
  })
  return { family: toFamilySummary(row) }
}

export async function deleteFamily(event: H3Event, familyId: string) {
  const actor = await requireAdminUser(event)
  const admin = useSupabaseAdmin(event)
  const family = await getFamilyRecord(admin, familyId)
  if (!family) throw createError({ statusCode: 404, statusMessage: 'Family not found' })
  if (family.memberCount > 0) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Cannot delete a family with members. Reassign or delete its participants first.',
    })
  }
  if ((await countEventMembersByFamily(admin, familyId)) > 0) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Cannot delete a family that appears in event history.',
    })
  }
  await deleteFamilyRecord(admin, familyId)
  await recordAdminAction(event, actor, {
    action: 'family.delete',
    entityType: 'family',
    entityId: familyId,
    metadata: { name: family.name },
  })
  return { ok: true }
}
