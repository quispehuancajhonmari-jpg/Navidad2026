import type { SupabaseClient } from '@supabase/supabase-js'
import type { AuditLogEntry } from '../../shared/types/domain'
import type { AuditListResult } from '../../shared/types/admin'
import { isMissingTable, throwDbError } from '../utils/db-errors'

export type AuditRow = {
  id: number | string
  actor_id: string | null
  action: string
  entity_type: string
  entity_id: string | null
  metadata: Record<string, unknown> | null
  created_at: string
}

export const AUDIT_COLUMNS = 'id, actor_id, action, entity_type, entity_id, metadata, created_at'

export function toAuditEntry(row: AuditRow): AuditLogEntry {
  return {
    id: Number(row.id),
    actorId: row.actor_id,
    action: row.action,
    entityType: row.entity_type,
    entityId: row.entity_id,
    metadata: row.metadata ?? {},
    createdAt: row.created_at,
  }
}

export async function insertAuditRecord(
  client: SupabaseClient,
  input: {
    actorId: string | null
    action: string
    entityType: string
    entityId?: string | null
    metadata?: Record<string, unknown>
  },
): Promise<{ available: boolean }> {
  const { error } = await client.from('audit_log').insert({
    actor_id: input.actorId,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    metadata: input.metadata ?? {},
  })
  if (error) {
    if (isMissingTable(error)) return { available: false }
    throwDbError('Failed to write audit entry', error)
  }
  return { available: true }
}

export async function listAuditRecords(
  client: SupabaseClient,
  filters: {
    limit: number
    entityType?: string
    entityId?: string
    action?: string
    dateFrom?: string
    dateTo?: string
  },
): Promise<AuditListResult> {
  let query = client
    .from('audit_log')
    .select(AUDIT_COLUMNS, { count: 'exact' })
    .order('created_at', { ascending: false })
    .limit(filters.limit)
  if (filters.entityType) query = query.eq('entity_type', filters.entityType)
  if (filters.entityId) query = query.eq('entity_id', filters.entityId)
  if (filters.action) query = query.eq('action', filters.action)
  if (filters.dateFrom) query = query.gte('created_at', `${filters.dateFrom}T00:00:00.000Z`)
  if (filters.dateTo) query = query.lte('created_at', `${filters.dateTo}T23:59:59.999Z`)

  const { data, error, count } = await query
  if (error) {
    if (isMissingTable(error)) return { entries: [], total: 0, available: false }
    throwDbError('Failed to load audit log', error)
  }
  return {
    entries: ((data ?? []) as AuditRow[]).map(toAuditEntry),
    total: count ?? 0,
    available: true,
  }
}
