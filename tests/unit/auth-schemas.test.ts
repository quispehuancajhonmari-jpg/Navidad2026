import { describe, expect, it } from 'vitest'
import {
  familyPasswordResetSchema,
  loginSchema,
  passwordSchema,
} from '../../shared/schemas/auth'

describe('loginSchema', () => {
  it('acepta credenciales válidas', () => {
    const result = loginSchema.safeParse({ username: 'maria.gomez', password: 'secreto123' })
    expect(result.success).toBe(true)
  })

  it('recorta espacios del usuario', () => {
    const result = loginSchema.safeParse({ username: '  maria  ', password: 'secreto123' })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.username).toBe('maria')
  })

  it('acepta usuarios con espacios y caracteres del español', () => {
    const result = loginSchema.safeParse({
      username: '  María   Pérez ',
      password: 'secreto123',
    })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.username).toBe('maría pérez')
  })

  it('rechaza usuarios demasiado cortos o con caracteres no permitidos', () => {
    expect(loginSchema.safeParse({ username: 'ab', password: 'secreto123' }).success).toBe(false)
    expect(loginSchema.safeParse({ username: 'maria😊', password: 'secreto123' }).success).toBe(
      false,
    )
    expect(loginSchema.safeParse({ username: 'maria|gomez', password: 'secreto123' }).success).toBe(
      false,
    )
  })

  it('rechaza contraseñas fuera de rango', () => {
    expect(loginSchema.safeParse({ username: 'maria', password: 'corta' }).success).toBe(false)
  })
})

describe('passwordSchema', () => {
  it('acepta exactamente el mínimo y el máximo', () => {
    expect(passwordSchema.safeParse('12345678').success).toBe(true)
    expect(passwordSchema.safeParse('a'.repeat(128)).success).toBe(true)
  })

  it('rechaza fuera de rango', () => {
    expect(passwordSchema.safeParse('1234567').success).toBe(false)
    expect(passwordSchema.safeParse('a'.repeat(129)).success).toBe(false)
  })
})

describe('familyPasswordResetSchema', () => {
  it('exige un UUID de familia', () => {
    expect(
      familyPasswordResetSchema.safeParse({
        familyId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
        newPassword: 'nuevaClave123',
      }).success,
    ).toBe(true)

    expect(
      familyPasswordResetSchema.safeParse({
        familyId: 'no-es-uuid',
        newPassword: 'nuevaClave123',
      }).success,
    ).toBe(false)
  })
})
