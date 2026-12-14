/**
 * Human labels for the enum values that reach the UI.
 *
 * The API keeps returning the raw values (`draft`, `drawn`, `neutral`…) because
 * they are the contract with the database. Only the presentation layer maps
 * them here, so a new enum member shows up as a missing test instead of a raw
 * English word in the admin panel.
 */

import type { AccountStatus, AccountType } from '../types/auth'
import type {
  DrawExecutionStatus,
  EventStatus,
  GenderCategory,
  MembershipStatus,
  PresentationStatus,
} from '../types/domain'
import type { PresentationPhase } from '../types/presentation'

export const LABEL_TONES = ['neutral', 'info', 'success', 'warning', 'danger'] as const
export type LabelTone = (typeof LABEL_TONES)[number]

export type StatusLabel = {
  label: string
  tone: LabelTone
}

export const EVENT_STATUS_LABELS: Record<EventStatus, StatusLabel> = {
  draft: { label: 'Borrador', tone: 'neutral' },
  ready: { label: 'Listo para sortear', tone: 'info' },
  drawn: { label: 'Sorteo realizado', tone: 'success' },
  active: { label: 'Presentación en curso', tone: 'warning' },
  finished: { label: 'Finalizado', tone: 'neutral' },
  cancelled: { label: 'Cancelado', tone: 'danger' },
}

/** Button text for a manual status transition ("ready" → "Marcar como listo"). */
export const EVENT_STATUS_ACTIONS: Record<EventStatus, string> = {
  draft: 'Devolver a borrador',
  ready: 'Marcar como listo',
  drawn: 'Marcar sorteo realizado',
  active: 'Marcar presentación en curso',
  finished: 'Finalizar evento',
  cancelled: 'Cancelar evento',
}

export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, StatusLabel> = {
  active: { label: 'Activa', tone: 'success' },
  disabled: { label: 'Deshabilitada', tone: 'danger' },
}

export const ACCOUNT_TYPE_LABELS: Record<AccountType, StatusLabel> = {
  admin: { label: 'Administrador', tone: 'warning' },
  participant: { label: 'Participante', tone: 'info' },
}

export const MEMBERSHIP_STATUS_LABELS: Record<MembershipStatus, StatusLabel> = {
  active: { label: 'Activo', tone: 'success' },
  inactive: { label: 'Inactivo', tone: 'neutral' },
}

export const GENDER_LABELS: Record<GenderCategory, StatusLabel> = {
  female: { label: 'Mujer', tone: 'neutral' },
  male: { label: 'Hombre', tone: 'neutral' },
  neutral: { label: 'Sin preferencia', tone: 'neutral' },
}

export const PRESENTATION_STATUS_LABELS: Record<PresentationStatus, StatusLabel> = {
  pending: { label: 'Sin empezar', tone: 'neutral' },
  ready: { label: 'Listo para girar', tone: 'info' },
  spinning: { label: 'Girando', tone: 'warning' },
  revealed: { label: 'Revelado', tone: 'success' },
  failed: { label: 'Fallido', tone: 'danger' },
}

export const PRESENTATION_PHASE_LABELS: Record<PresentationPhase, StatusLabel> = {
  waiting: { label: 'Sin sorteo', tone: 'neutral' },
  pending: { label: 'Preparando la revelación', tone: 'info' },
  ready: { label: 'Ruleta lista', tone: 'info' },
  spinning: { label: 'Girando', tone: 'warning' },
  revealed: { label: 'Resultado disponible', tone: 'success' },
}

export const DRAW_EXECUTION_STATUS_LABELS: Record<DrawExecutionStatus, StatusLabel> = {
  pending: { label: 'En curso', tone: 'warning' },
  completed: { label: 'Completada', tone: 'success' },
  failed: { label: 'Fallida', tone: 'danger' },
}

export const AUDIT_ACTION_LABELS: Record<string, StatusLabel> = {
  'user.create': { label: 'Participante creado', tone: 'success' },
  'user.update': { label: 'Participante actualizado', tone: 'info' },
  'user.delete': { label: 'Participante eliminado', tone: 'danger' },
  'family.create': { label: 'Familia creada', tone: 'success' },
  'family.update': { label: 'Familia actualizada', tone: 'info' },
  'family.delete': { label: 'Familia eliminada', tone: 'danger' },
  'family.password_reset': { label: 'Contraseña familiar restablecida', tone: 'warning' },
  'event.create': { label: 'Evento creado', tone: 'success' },
  'event.update': { label: 'Evento actualizado', tone: 'info' },
  'event.status': { label: 'Estado del evento cambiado', tone: 'info' },
  'event.delete': { label: 'Evento eliminado', tone: 'danger' },
  'event.details.update': { label: 'Información del evento actualizada', tone: 'info' },
  'enrollment.create': { label: 'Participante inscrito', tone: 'success' },
  'enrollment.bulk': { label: 'Inscripción en bloque', tone: 'info' },
  'enrollment.update': { label: 'Inscripción actualizada', tone: 'info' },
  'enrollment.delete': { label: 'Inscripción eliminada', tone: 'danger' },
  'presentation.start': { label: 'Presentación iniciada', tone: 'info' },
  'presentation.finish': { label: 'Presentación finalizada', tone: 'info' },
  'draw.execute': { label: 'Sorteo ejecutado', tone: 'success' },
}

export const ENTITY_TYPE_LABELS: Record<string, string> = {
  profile: 'Participante',
  event: 'Evento',
  family: 'Familia',
  event_member: 'Inscripción',
  draw_execution: 'Sorteo',
}

const LABEL_MAPS = {
  event: EVENT_STATUS_LABELS,
  account: ACCOUNT_STATUS_LABELS,
  accountType: ACCOUNT_TYPE_LABELS,
  membership: MEMBERSHIP_STATUS_LABELS,
  gender: GENDER_LABELS,
  presentation: PRESENTATION_STATUS_LABELS,
  phase: PRESENTATION_PHASE_LABELS,
  execution: DRAW_EXECUTION_STATUS_LABELS,
} as const

export type StatusKind = keyof typeof LABEL_MAPS

/** Label + tone for a known enum value; unknown values fall back to the raw text. */
export function statusLabel(kind: StatusKind, value: string): StatusLabel {
  const map = LABEL_MAPS[kind] as Record<string, StatusLabel>
  return map[value] ?? { label: value, tone: 'neutral' }
}

/** Button text for a manual event status change. */
export function eventStatusActionLabel(status: EventStatus): string {
  return EVENT_STATUS_ACTIONS[status]
}

export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action]?.label ?? action
}

export function auditActionTone(action: string): LabelTone {
  return AUDIT_ACTION_LABELS[action]?.tone ?? 'neutral'
}

export function entityTypeLabel(entityType: string): string {
  return ENTITY_TYPE_LABELS[entityType] ?? entityType
}

/**
 * Metadata keys that only repeat identifiers already shown in the table.
 * Hidden in the activity log so the detail column says something useful.
 */
const HIDDEN_METADATA_KEYS = new Set([
  'eventId',
  'userId',
  'familyId',
  'executionId',
  'sessionsRevokedAt',
])

const METADATA_KEY_LABELS: Record<string, string> = {
  name: 'Nombre',
  year: 'Año',
  username: 'Usuario',
  accountType: 'Tipo de cuenta',
  status: 'Estado',
  from: 'Desde',
  to: 'Hasta',
  enrolled: 'Inscritos',
  skipped: 'Omitidos',
  fields: 'Campos',
  sections: 'Secciones',
  updatedMembers: 'Miembros actualizados',
  executionNumber: 'Ejecución',
  algorithmVersion: 'Algoritmo',
  participants: 'Participantes',
  crossGenderPairs: 'Pares mixtos',
  sameGenderPairs: 'Pares repetidos',
  neutralPairs: 'Pares neutrales',
  maximized: 'Optimizado',
  armed: 'Preparados',
  total: 'Total',
  notRevealed: 'Sin revelar',
  forced: 'Forzado',
}

const FIELD_LABELS: Record<string, string> = {
  name: 'Nombre',
  year: 'Año',
  eventDate: 'Fecha',
  budget: 'Presupuesto',
  description: 'Descripción',
  displayName: 'Nombre',
  displayNameSnapshot: 'Nombre en el evento',
  familyId: 'Familia',
  status: 'Estado',
  genderCategory: 'Género',
  membershipStatus: 'Estado de inscripción',
  password: 'Contraseña',
  location: 'Ubicación',
  schedule: 'Cronograma',
  children: 'Niñas y niños',
  footballTeams: 'Equipos de fútbol',
}

function metadataValue(key: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Sí' : 'No'
  if (typeof value === 'number') return String(value)

  if (key === 'fields' && Array.isArray(value)) {
    return value.map((field) => FIELD_LABELS[String(field)] ?? String(field)).join(', ')
  }

  if (Array.isArray(value)) {
    return value.map((item) => metadataValue(key, item)).join(', ')
  }

  const text = String(value)
  if (key === 'status' || key === 'from' || key === 'to') {
    return statusLabel('event', text).label
  }
  if (key === 'accountType') return statusLabel('accountType', text).label
  if (key === 'genderCategory') return statusLabel('gender', text).label
  if (key === 'membershipStatus') return statusLabel('membership', text).label
  return text
}

/**
 * Human-readable audit detail: `"Estado: Sorteo realizado · Participantes: 70"`.
 * Identifier-only keys are omitted; a metadata object with nothing else shows `—`.
 */
export function formatAuditMetadata(
  metadata: Record<string, unknown> | null | undefined,
): string {
  const entries = Object.entries(metadata ?? {}).filter(
    ([key]) => !HIDDEN_METADATA_KEYS.has(key),
  )
  if (entries.length === 0) return '—'
  return entries
    .map(([key, value]) => {
      const label = METADATA_KEY_LABELS[key] ?? key
      return `${label}: ${metadataValue(key, value)}`
    })
    .join(' · ')
}
