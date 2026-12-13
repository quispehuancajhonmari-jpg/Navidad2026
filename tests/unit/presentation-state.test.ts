import { describe, expect, it } from 'vitest'
import { resolvePresentationState } from '../../server/services/presentation-state'
import { parsePresentationSignal } from '../../shared/utils/presentation-signals'

/**
 * Phase 5: the persisted state machine of the individual reveal.
 *
 * These are the rules that make the roulette recoverable: the phase is always
 * rebuilt from the persisted times, never from the state of the browser.
 */

const NOW = new Date('2026-12-24T18:00:00.000Z')

function resolve(overrides: Partial<Parameters<typeof resolvePresentationState>[0]> = {}) {
  return resolvePresentationState({
    hasExecution: true,
    hasPresentation: true,
    status: 'pending',
    revealAt: null,
    now: NOW,
    ...overrides,
  })
}

describe('resolvePresentationState', () => {
  it('espera cuando no hay ejecución vigente', () => {
    const result = resolve({ hasExecution: false })
    expect(result.phase).toBe('waiting')
    expect(result.finalize).toBe(false)
  })

  it('espera cuando el participante no tiene presentación', () => {
    const result = resolve({ hasPresentation: false })
    expect(result.phase).toBe('waiting')
  })

  it('queda en pending hasta que el administrador inicia la presentación', () => {
    const result = resolve({ status: 'pending' })
    expect(result.phase).toBe('pending')
    expect(result.remainingMs).toBe(0)
    expect(result.finalize).toBe(false)
  })

  it('queda en ready cuando la presentación está armada', () => {
    const result = resolve({ status: 'ready' })
    expect(result.phase).toBe('ready')
    expect(result.finalize).toBe(false)
  })

  it('cuenta atrás mientras la ruleta gira', () => {
    const result = resolve({
      status: 'spinning',
      revealAt: '2026-12-24T18:00:10.000Z',
    })
    expect(result.phase).toBe('spinning')
    expect(result.remainingMs).toBe(10_000)
    expect(result.finalize).toBe(false)
  })

  it('revela y pide persistir cuando la animación ya ha terminado', () => {
    const result = resolve({
      status: 'spinning',
      revealAt: '2026-12-24T17:59:50.000Z',
    })
    expect(result.phase).toBe('revealed')
    expect(result.remainingMs).toBe(0)
    expect(result.finalize).toBe(true)
  })

  it('revela exactamente en el instante persistido', () => {
    const result = resolve({
      status: 'spinning',
      revealAt: '2026-12-24T18:00:00.000Z',
    })
    expect(result.phase).toBe('revealed')
    expect(result.finalize).toBe(true)
  })

  it('no se queda bloqueado si la fila no tiene momento de revelación', () => {
    const result = resolve({ status: 'spinning', revealAt: null })
    expect(result.phase).toBe('ready')
    expect(result.finalize).toBe(false)
  })

  it('mantiene el resultado cuando ya está revelado', () => {
    const result = resolve({ status: 'revealed' })
    expect(result.phase).toBe('revealed')
    expect(result.finalize).toBe(false)
  })

  it('vuelve a esperar si la presentación falló', () => {
    const result = resolve({ status: 'failed' })
    expect(result.phase).toBe('pending')
  })
})

describe('parsePresentationSignal', () => {
  const eventId = '11111111-1111-4111-8111-111111111111'

  it('acepta una señal conocida del evento', () => {
    const signal = parsePresentationSignal(
      {
        type: 'presentation.started',
        eventId,
        executionId: '22222222-2222-4222-8222-222222222222',
        at: '2026-12-24T18:00:00.000Z',
      },
      eventId,
    )
    expect(signal).toEqual({
      type: 'presentation.started',
      eventId,
      executionId: '22222222-2222-4222-8222-222222222222',
      at: '2026-12-24T18:00:00.000Z',
    })
  })

  it('acepta una señal sin ejecución (finalización del evento)', () => {
    const signal = parsePresentationSignal(
      { type: 'presentation.finished', eventId, executionId: null },
      eventId,
    )
    expect(signal?.type).toBe('presentation.finished')
    expect(signal?.executionId).toBeNull()
  })

  it('ignora las señales de otro evento', () => {
    expect(
      parsePresentationSignal({ type: 'presentation.started', eventId: 'otra' }, eventId),
    ).toBeNull()
  })

  it('ignora los tipos desconocidos', () => {
    expect(parsePresentationSignal({ type: 'result', eventId }, eventId)).toBeNull()
  })

  it('ignora las cargas útiles que no son objetos', () => {
    expect(parsePresentationSignal('texto', eventId)).toBeNull()
    expect(parsePresentationSignal(null, eventId)).toBeNull()
  })
})
