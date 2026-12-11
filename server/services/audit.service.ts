import type { H3Event } from 'h3'
import type { AuthUser } from '../../shared/types/auth'
import type { AuditListResult } from '../../shared/types/admin'
import { auditListQuerySchema } from '../../shared/schemas/admin'
import { useSupabaseAdmin } from '../utils/supabase'
import { listAuditRecords, insertAuditRecord } from '../repositories/audit.repository'
import { requireAdminUser } from './auth.service'

let auditWarningShown = false

/**
 * Writes an administrative action to the append-only audit log. If migration
 * 202612110004 has not been applied yet, the action is not blocked; a one-time
 * server warning is emitted instead so development can continue.
 */
export async function recordAdminAction(
  event: H3Event,
  actor: AuthUser,
  input: {
    action: string
    entityType: string
    entityId?: string | null
    metadata?: Record<string, unknown>
  },
): Promise<void> {
  const admin = useSupabaseAdmin(event)
  const { available } = await insertAuditRecord(admin, {
    actorId: actor.id,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId ?? null,
    metadata: input.metadata ?? {},
  })
  if (!available && !auditWarningShown) {
    auditWarningShown = true
    console.warn(
      '[audit] audit_log table not found. Apply supabase/migrations/202612110004_audit_log.sql to enable the audit trail.',
    )
  }
}

export async function listAuditHistory(event: H3Event, input: unknown): Promise<AuditListResult> {
  await requireAdminUser(event)
  const parsed = auditListQuerySchema.safeParse(input)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid audit query' })
  }
  const admin = useSupabaseAdmin(event)
  return await listAuditRecords(admin, parsed.data)
}
