import type {
  EnrollmentSummary,
  EventHistoryEntry,
  EventSummary,
  FamilyDetail,
  FamilySummary,
  ParticipantSummary,
  DashboardSummary,
} from '../../shared/types/admin'
import type { AuditLogEntry } from '../../shared/types/domain'
import type { DrawExecutionDetail, DrawExecutionSummary } from '../../shared/types/draw'
import type { AdminPresentationState } from '../../shared/types/presentation'

type AdminResponse<T> = Promise<T>

type AdminFetchOptions = { method?: string; body?: unknown; headers?: Record<string, string> }

async function adminFetch<T>(path: string, init?: AdminFetchOptions): AdminResponse<T> {
  // useRequestFetch forwards cookies during SSR so server-rendered admin pages
  // are authorized with the same session as the browser.
  const requestFetch = useRequestFetch()
  return (await requestFetch(`/api/admin${path}`, {
    method: init?.method ?? 'GET',
    body: init?.body as unknown as Record<string, unknown> | undefined,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  } as Parameters<typeof $fetch>[1])) as T
}

export function useAdmin() {
  // ------------------------------------------------------------------ families
  async function listFamilies() {
    return adminFetch<{ families: FamilySummary[] }>('/families')
  }

  async function getFamily(id: string) {
    return adminFetch<FamilyDetail>(`/families/${id}`)
  }

  async function createFamily(body: { name: string; description?: string | null; password: string; confirmPassword: string }) {
    return adminFetch<{ family: FamilySummary }>('/families', {
      method: 'POST',
      body,
    })
  }

  async function updateFamily(
    id: string,
    body: { name?: string; description?: string | null; password?: string; confirmPassword?: string },
  ) {
    return adminFetch<{ family: FamilySummary }>(`/families/${id}`, { method: 'PATCH', body })
  }

  async function deleteFamily(id: string) {
    return adminFetch<{ ok: boolean }>(`/families/${id}`, { method: 'DELETE' })
  }

  // ------------------------------------------------------------------ users
  async function listUsers(query?: Record<string, string>) {
    const qs = query ? `?${new URLSearchParams(query).toString()}` : ''
    return adminFetch<{ participants: ParticipantSummary[] }>(`/users${qs}`)
  }

  async function updateUser(id: string, body: unknown) {
    return adminFetch<{ account: ParticipantSummary }>(`/users/${id}`, {
      method: 'PATCH',
      body,
    })
  }

  async function deleteUser(id: string) {
    return adminFetch<{ ok: boolean }>(`/users/${id}`, { method: 'DELETE' })
  }

  // --------------------------------------------------------------- participants
  async function availableParticipants(eventId: string) {
    return adminFetch<{ participants: ParticipantSummary[] }>(
      `/events/${eventId}/available`,
    )
  }

  // ------------------------------------------------------------------ events
  async function listEvents() {
    return adminFetch<{ events: EventSummary[] }>('/events')
  }

  async function getEvent(id: string) {
    return adminFetch<{ event: EventSummary }>(`/events/${id}`)
  }

  async function createEvent(body: {
    name: string
    year: number
    eventDate?: string | null
    budget?: number | null
  }) {
    return adminFetch<{ event: EventSummary }>('/events', { method: 'POST', body })
  }

  async function updateEvent(id: string, body: unknown) {
    return adminFetch<{ event: EventSummary }>(`/events/${id}`, { method: 'PATCH', body })
  }

  async function getEventDetails(id: string) {
    return adminFetch<{ details: EventDetails }>(`/events/${id}/details`)
  }

  async function updateEventDetails(id: string, body: unknown) {
    return adminFetch<{ details: EventDetails }>(`/events/${id}/details`, {
      method: 'PATCH',
      body,
    })
  }

  async function deleteEvent(id: string) {
    return adminFetch<{ ok: boolean }>(`/events/${id}`, { method: 'DELETE' })
  }

  async function setEventStatus(id: string, status: string) {
    return adminFetch<{ event: EventSummary }>(`/events/${id}/status`, {
      method: 'PATCH',
      body: { status },
    })
  }

  // ------------------------------------------------------------ enrollments
  async function listEnrollments(eventId: string) {
    return adminFetch<{ enrollments: EnrollmentSummary[] }>(`/events/${eventId}/members`)
  }

  async function addEnrollment(eventId: string, body: unknown) {
    return adminFetch<{ enrollment: EnrollmentSummary | null }>(
      `/events/${eventId}/members`,
      { method: 'POST', body },
    )
  }

  async function bulkEnroll(eventId: string, body: unknown) {
    return adminFetch<{
      enrolled: number
      skipped: number
      totalActiveParticipants: number
    }>(`/events/${eventId}/members/bulk`, { method: 'POST', body })
  }

  async function updateEnrollment(eventId: string, memberId: string, body: unknown) {
    return adminFetch<{ enrollment: EnrollmentSummary | null }>(
      `/events/${eventId}/members/${memberId}`,
      { method: 'PATCH', body },
    )
  }

  async function removeEnrollment(eventId: string, memberId: string) {
    return adminFetch<{ ok: boolean }>(
      `/events/${eventId}/members/${memberId}`,
      { method: 'DELETE' },
    )
  }

  // ------------------------------------------------------------------ history
  async function eventHistory(eventId: string) {
    return adminFetch<{ executions: EventHistoryEntry[] }>(`/events/${eventId}/history`)
  }

  // --------------------------------------------------------------------- draw
  async function executeDraw(eventId: string, idempotencyKey: string) {
    return adminFetch<{ execution: DrawExecutionSummary }>(`/events/${eventId}/execute`, {
      method: 'POST',
      body: { idempotencyKey },
    })
  }

  async function getExecution(eventId: string, executionId: string) {
    return adminFetch<{ execution: DrawExecutionDetail }>(
      `/events/${eventId}/executions/${executionId}`,
    )
  }

  // -------------------------------------------------------------- presentation
  async function getPresentation(eventId: string) {
    return adminFetch<{ presentation: AdminPresentationState }>(
      `/events/${eventId}/presentation`,
    )
  }

  async function startPresentation(eventId: string) {
    return adminFetch<{ presentation: AdminPresentationState }>(
      `/events/${eventId}/presentation/start`,
      { method: 'POST' },
    )
  }

  async function finishPresentation(eventId: string, force = false) {
    return adminFetch<{ presentation: AdminPresentationState }>(
      `/events/${eventId}/presentation/finish`,
      { method: 'POST', body: { force } },
    )
  }

  // ---------------------------------------------------------------------- audit
  async function auditLog(query?: Record<string, string>) {
    const qs = query ? `?${new URLSearchParams(query).toString()}` : ''
    return adminFetch<{ entries: AuditLogEntry[]; total: number; available: boolean }>(
      `/audit${qs}`,
    )
  }

  // ---------------------------------------------------------------- family password
  async function resetFamilyPassword(
    familyId: string,
    body: { familyId: string; newPassword: string },
  ) {
    return adminFetch<{ ok: boolean }>(`/families/${familyId}/password`, {
      method: 'POST',
      body,
    })
  }

  // --------------------------------------------------------------- dashboard
  async function dashboard() {
    return adminFetch<DashboardSummary>('/dashboard')
  }

  return {
    listFamilies,
    getFamily,
    createFamily,
    updateFamily,
    deleteFamily,
    listUsers,
    updateUser,
    deleteUser,
    availableParticipants,
    listEvents,
    getEvent,
    createEvent,
    updateEvent,
    getEventDetails,
    updateEventDetails,
    deleteEvent,
    setEventStatus,
    listEnrollments,
    addEnrollment,
    bulkEnroll,
    updateEnrollment,
    removeEnrollment,
    eventHistory,
    executeDraw,
    getExecution,
    getPresentation,
    startPresentation,
    finishPresentation,
    auditLog,
    resetFamilyPassword,
    dashboard,
  }
}

export type AdminClient = ReturnType<typeof useAdmin>
