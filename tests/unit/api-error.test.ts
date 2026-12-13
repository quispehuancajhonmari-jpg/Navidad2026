import { describe, expect, it } from 'vitest'
import { apiErrorMessage } from '../../shared/utils/api-error'

describe('apiErrorMessage', () => {
  it('usa data.data.message cuando existe', () => {
    const error = { data: { data: { message: 'Usuario duplicado' } } }
    expect(apiErrorMessage(error, 'Fallo genérico')).toBe('Usuario duplicado')
  })

  it('usa data.message de segundo nivel', () => {
    const error = { data: { message: 'Validación fallida' } }
    expect(apiErrorMessage(error, 'Fallo genérico')).toBe('Validación fallida')
  })

  it('usa data.statusMessage', () => {
    const error = { data: { statusMessage: 'No autorizado' } }
    expect(apiErrorMessage(error, 'Fallo genérico')).toBe('No autorizado')
  })

  it('usa statusMessage de raíz', () => {
    const error = { statusMessage: 'Sesión expirada' }
    expect(apiErrorMessage(error, 'Fallo genérico')).toBe('Sesión expirada')
  })

  it('usa message de raíz', () => {
    const error = { message: 'Algo salió mal' }
    expect(apiErrorMessage(error, 'Fallo genérico')).toBe('Algo salió mal')
  })

  it('devuelve el fallback cuando no hay mensaje usable', () => {
    expect(apiErrorMessage({}, 'Fallo genérico')).toBe('Fallo genérico')
    expect(apiErrorMessage(null, 'Fallo genérico')).toBe('Fallo genérico')
    expect(apiErrorMessage(undefined, 'Fallo genérico')).toBe('Fallo genérico')
    expect(apiErrorMessage({ data: {} }, 'Fallo genérico')).toBe('Fallo genérico')
  })

  it('ignora strings vacíos', () => {
    const error = { data: { message: '   ' } }
    expect(apiErrorMessage(error, 'Fallo genérico')).toBe('Fallo genérico')
  })
})
