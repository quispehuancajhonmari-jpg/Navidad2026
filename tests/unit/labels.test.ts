import { describe, expect, it } from 'vitest'
import {
  AUDIT_ACTION_LABELS,
  auditActionLabel,
  auditActionTone,
  DRAW_EXECUTION_STATUS_LABELS,
  ENTITY_TYPE_LABELS,
  EVENT_STATUS_ACTIONS,
  EVENT_STATUS_LABELS,
  formatAuditMetadata,
  GENDER_LABELS,
  MEMBERSHIP_STATUS_LABELS,
  PRESENTATION_PHASE_LABELS,
  PRESENTATION_STATUS_LABELS,
  statusLabel,
} from '../../shared/utils/labels'

describe('EVENT_STATUS_LABELS', () => {
  it('traduce todos los estados de evento', () => {
    expect(EVENT_STATUS_LABELS.draft.label).toBe('Borrador')
    expect(EVENT_STATUS_LABELS.ready.label).toBe('Listo para sortear')
    expect(EVENT_STATUS_LABELS.drawn.label).toBe('Sorteo realizado')
    expect(EVENT_STATUS_LABELS.active.label).toBe('Presentación en curso')
    expect(EVENT_STATUS_LABELS.finished.label).toBe('Finalizado')
    expect(EVENT_STATUS_LABELS.cancelled.label).toBe('Cancelado')
  })
})

describe('EVENT_STATUS_ACTIONS', () => {
  it('devuelve el texto del botón de transición manual', () => {
    expect(EVENT_STATUS_ACTIONS.ready).toBe('Marcar como listo')
    expect(EVENT_STATUS_ACTIONS.draft).toBe('Devolver a borrador')
    expect(EVENT_STATUS_ACTIONS.finished).toBe('Finalizar evento')
  })
})

describe('statusLabel', () => {
  it('devuelve etiqueta y tono conocidos', () => {
    expect(statusLabel('event', 'active')).toEqual({
      label: 'Presentación en curso',
      tone: 'warning',
    })
    expect(statusLabel('account', 'disabled')).toEqual({
      label: 'Deshabilitada',
      tone: 'danger',
    })
    expect(statusLabel('gender', 'neutral')).toEqual({
      label: 'Sin preferencia',
      tone: 'neutral',
    })
  })

  it('falla de forma segura con valores desconocidos', () => {
    expect(statusLabel('event', 'desconocido')).toEqual({
      label: 'desconocido',
      tone: 'neutral',
    })
  })
})

describe('etiquetas de dominio', () => {
  it('ACCOUNT_STATUS_LABELS', () => {
    expect(MEMBERSHIP_STATUS_LABELS.active.label).toBe('Activo')
    expect(MEMBERSHIP_STATUS_LABELS.inactive.label).toBe('Inactivo')
  })
  it('GENDER_LABELS', () => {
    expect(GENDER_LABELS.female.label).toBe('Mujer')
    expect(GENDER_LABELS.male.label).toBe('Hombre')
    expect(GENDER_LABELS.neutral.label).toBe('Sin preferencia')
  })
  it('PRESENTATION_STATUS_LABELS', () => {
    expect(PRESENTATION_STATUS_LABELS.revealed.label).toBe('Revelado')
    expect(PRESENTATION_STATUS_LABELS.failed.label).toBe('Fallido')
  })
  it('PRESENTATION_PHASE_LABELS', () => {
    expect(PRESENTATION_PHASE_LABELS.waiting.label).toBe('Sin sorteo')
    expect(PRESENTATION_PHASE_LABELS.ready.label).toBe('Ruleta lista')
  })
  it('DRAW_EXECUTION_STATUS_LABELS', () => {
    expect(DRAW_EXECUTION_STATUS_LABELS.completed.label).toBe('Completada')
    expect(DRAW_EXECUTION_STATUS_LABELS.failed.label).toBe('Fallida')
  })
})

describe('audit', () => {
  it('auditActionLabel traduce acciones conocidas', () => {
    expect(auditActionLabel('family.create')).toBe('Familia creada')
    expect(auditActionLabel('enrollment.bulk')).toBe('Inscripción en bloque')
    expect(auditActionLabel('draw.execute')).toBe('Sorteo ejecutado')
  })

  it('auditActionLabel deja lo desconocido tal cual', () => {
    expect(auditActionLabel('algo.desconocido')).toBe('algo.desconocido')
  })

  it('auditActionTone devuelve el tono asociado', () => {
    expect(auditActionTone('user.delete')).toBe('danger')
    expect(auditActionTone('draw.execute')).toBe('success')
  })

  it('entityTypeLabel traduce tipos de entidad', () => {
    expect(entityTypeLabel('profile')).toBe('Participante')
    expect(entityTypeLabel('event_member')).toBe('Inscripción')
    expect(entityTypeLabel('desconocido')).toBe('desconocido')
  })
})

describe('formatAuditMetadata', () => {
  it('oculta claves que solo repiten identificadores', () => {
    expect(
      formatAuditMetadata({ eventId: 'abc', userId: 'def', name: 'Sorteo 2026' }),
    ).toBe('Nombre: Sorteo 2026')
  })

  it('devuelve — cuando solo hay claves ocultas', () => {
    expect(formatAuditMetadata({ eventId: 'abc', familyId: 'def' })).toBe('—')
    expect(formatAuditMetadata(null)).toBe('—')
    expect(formatAuditMetadata(undefined)).toBe('—')
    expect(formatAuditMetadata({})).toBe('—')
  })

  it('formatea booleanos y arrays', () => {
    expect(formatAuditMetadata({ forced: true, fields: ['name', 'status'] })).toBe(
      'Forzado: Sí · Campos: Nombre, Estado',
    )
  })

  it('traduce estados de evento en metadata', () => {
    expect(formatAuditMetadata({ status: 'draft' })).toBe('Estado: Borrador')
  })
})
