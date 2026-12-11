import type { SupabaseClient } from '@supabase/supabase-js'
import type { FamilySummary } from '../../shared/types/admin'
import { isUniqueViolation, throwDbError } from '../utils/db-errors'

export type FamilyRow = {
  id: string
  name: string
  description: string | null
  status: string
  created_at: string
  updated_at: string
}

export const FAMILY_COLUMNS = 'id, name, description, status, created_at, updated_at'

export function toFamilySummary(row: FamilyRow, memberCount = 0): FamilySummary {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    status: row.status,
    memberCount,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

async function memberCounts(client: SupabaseClient): Promise<Map<string, number>> {
  const { data, error } = await client.from('profiles').select('family_id').not('family_id', 'is', null)
  if (error) throwDbError('Failed to count family members', error)
  const counts = new Map<string, number>()
  for (const row of (data ?? []) as Array<{ family_id: string | null }>) {
    if (!row.family_id) continue
    counts.set(row.family_id, (counts.get(row.family_id) ?? 0) + 1)
  }
  return counts
}

export async function familyNameMap(client: SupabaseClient): Promise<Map<string, string>> {
  const { data, error } = await client.from('families').select('id, name')
  if (error) throwDbError('Failed to load families', error)
  return new Map(((data ?? []) as Array<{ id: string; name: string }>).map((row) => [row.id, row.name]))
}

export async function listFamilyRecords(client: SupabaseClient): Promise<FamilySummary[]> {
  const [{ data, error }, counts] = await Promise.all([
    client.from('families').select(FAMILY_COLUMNS).order('name', { ascending: true }),
    memberCounts(client),
  ])
  if (error) throwDbError('Failed to list families', error)
  return ((data ?? []) as FamilyRow[]).map((row) => toFamilySummary(row, counts.get(row.id) ?? 0))
}

export async function getFamilyRecord(
  client: SupabaseClient,
  id: string,
): Promise<FamilySummary | null> {
  const { data, error } = await client.from('families').select(FAMILY_COLUMNS).eq('id', id).maybeSingle()
  if (error) throwDbError('Failed to load family', error)
  if (!data) return null
  const { count, error: countError } = await client
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .eq('family_id', id)
  if (countError) throwDbError('Failed to count family members', countError)
  return toFamilySummary(data as FamilyRow, count ?? 0)
}

export async function createFamilyRecord(
  client: SupabaseClient,
  input: { name: string; description?: string | null },
): Promise<FamilyRow> {
  const { data, error } = await client
    .from('families')
    .insert({ name: input.name, description: input.description ?? null })
    .select(FAMILY_COLUMNS)
    .single()
  if (error || !data) throwDbError('Failed to create family', error)
  return data as FamilyRow
}

export async function updateFamilyRecord(
  client: SupabaseClient,
  id: string,
  input: { name?: string; description?: string | null },
): Promise<FamilyRow> {
  const patch: Record<string, unknown> = {}
  if (input.name !== undefined) patch.name = input.name
  if (input.description !== undefined) patch.description = input.description
  const { data, error } = await client
    .from('families')
    .update(patch)
    .eq('id', id)
    .select(FAMILY_COLUMNS)
    .maybeSingle()
  if (error) {
    if (isUniqueViolation(error)) {
      throw createError({ statusCode: 409, statusMessage: 'Family already exists' })
    }
    throwDbError('Failed to update family', error)
  }
  if (!data) throw createError({ statusCode: 404, statusMessage: 'Family not found' })
  return data as FamilyRow
}

export async function deleteFamilyRecord(client: SupabaseClient, id: string): Promise<void> {
  const { error } = await client.from('families').delete().eq('id', id)
  if (error) throwDbError('Failed to delete family', error)
}
