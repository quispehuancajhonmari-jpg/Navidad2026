import { describe, expect, it } from 'vitest'
import {
  ANIMATION_DURATION_MAX_MS,
  ANIMATION_DURATION_MIN_MS,
  assignmentInputSchema,
  eventInputSchema,
  eventMemberInputSchema,
  presentationInputSchema,
} from '../../shared/schemas/domain'

describe('eventInputSchema', () => {
  it('acepta un evento válido y recorta el nombre', () => {
    const parsed = eventInputSchema.parse({ name: '  Navidad 2026 ', year: 2026 })
    expect(parsed.name).toBe('Navidad 2026')
    expect(parsed.budget).toBeUndefined()
  })

  it('rechaza nombre vacío, año fuera de rango y presupuesto negativo', () => {
    expect(eventInputSchema.safeParse({ name: '   ', year: 2026 }).success).toBe(false)
    expect(eventInputSchema.safeParse({ name: 'Evento', year: 1999 }).success).toBe(false)
    expect(eventInputSchema.safeParse({ name: 'Evento', year: 2101 }).success).toBe(false)
    expect(eventInputSchema.safeParse({ name: 'Evento', year: 2026, budget: -1 }).success).toBe(false)
  })

  it('acepta fechas ISO y rechaza fechas inválidas', () => {
    expect(
      eventInputSchema.safeParse({ name: 'Evento', year: 2026, eventDate: '2026-12-24' }).success,
    ).toBe(true)
    expect(
      eventInputSchema.safeParse({ name: 'Evento', year: 2026, eventDate: '2026-02-31' }).success,
    ).toBe(false)
    expect(
      eventInputSchema.safeParse({ name: 'Evento', year: 2026, eventDate: '24/12/2026' }).success,
    ).toBe(false)
  })
})

describe('eventMemberInputSchema', () => {
  const base = {
    eventId: '11111111-1111-4111-8111-111111111111',
    userId: '22222222-2222-4222-8222-222222222222',
    familyId: '33333333-3333-4333-8333-333333333333',
    displayNameSnapshot: 'María',
  }

  it('usa la categoría neutral por defecto', () => {
    expect(eventMemberInputSchema.parse(base).genderCategory).toBe('neutral')
  })

  it('rechaza identificadores que no son UUID o categorías desconocidas', () => {
    expect(eventMemberInputSchema.safeParse({ ...base, eventId: 'nope' }).success).toBe(false)
    expect(
      eventMemberInputSchema.safeParse({ ...base, genderCategory: 'other' }).success,
    ).toBe(false)
  })
})

describe('assignmentInputSchema', () => {
  const base = {
    executionId: '11111111-1111-4111-8111-111111111111',
    giverMemberId: '22222222-2222-4222-8222-222222222222',
    receiverMemberId: '33333333-3333-4333-8333-333333333333',
  }

  it('acepta una asignación entre dos miembros distintos', () => {
    expect(assignmentInputSchema.safeParse(base).success).toBe(true)
  })

  it('rechaza la autoasignación', () => {
    expect(
      assignmentInputSchema.safeParse({ ...base, receiverMemberId: base.giverMemberId }).success,
    ).toBe(false)
  })
})

describe('presentationInputSchema', () => {
  const base = {
    executionId: '11111111-1111-4111-8111-111111111111',
    participantId: '22222222-2222-4222-8222-222222222222',
  }

  it('respeta los límites de duración', () => {
    expect(
      presentationInputSchema.safeParse({ ...base, animationDurationMs: ANIMATION_DURATION_MIN_MS })
        .success,
    ).toBe(true)
    expect(
      presentationInputSchema.safeParse({ ...base, animationDurationMs: ANIMATION_DURATION_MAX_MS })
        .success,
    ).toBe(true)
    expect(
      presentationInputSchema.safeParse({
        ...base,
        animationDurationMs: ANIMATION_DURATION_MIN_MS - 1,
      }).success,
    ).toBe(false)
    expect(
      presentationInputSchema.safeParse({ ...base, animationDurationMs: 1500.5 }).success,
    ).toBe(false)
  })
})
