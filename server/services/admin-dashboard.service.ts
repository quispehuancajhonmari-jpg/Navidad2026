import type { H3Event } from 'h3'
import type { DashboardSummary } from '../../shared/types/admin'
import type { EventStatus } from '../../shared/types/domain'
import { requireAdminUser } from './auth.service'
import { useSupabaseAdmin } from '../utils/supabase'
import { listFamilyRecords } from '../repositories/families.repository'
import { countProfiles } from '../repositories/profiles.repository'
import { listEventRecords } from '../repositories/events.repository'
import { listAuditRecords } from '../repositories/audit.repository'

export async function getDashboard(event: H3Event): Promise<DashboardSummary> {
  await requireAdminUser(event)
  const admin = useSupabaseAdmin(event)

  const [families, participants, admins, events, audit] = await Promise.all([
    listFamilyRecords(admin),
    countProfiles(admin, { accountType: 'participant' }),
    countProfiles(admin, { accountType: 'admin' }),
    listEventRecords(admin),
    listAuditRecords(admin, { limit: 8 }),
  ])

  const eventsByStatus: Partial<Record<EventStatus, number>> = {}
  for (const domainEvent of events) {
    eventsByStatus[domainEvent.status] = (eventsByStatus[domainEvent.status] ?? 0) + 1
  }

  return {
    families: families.length,
    participants,
    admins,
    events: events.length,
    eventsByStatus,
    latestEvent: events[0] ?? null,
    recentAudit: audit.entries,
    auditAvailable: audit.available,
  }
}
