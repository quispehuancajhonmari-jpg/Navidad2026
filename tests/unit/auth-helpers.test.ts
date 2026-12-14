import { describe, expect, it } from 'vitest'
import { buildInternalEmail } from '../../server/utils/identity'
import { foldUsername, normalizeUsername } from '../../shared/utils/username'
import { hashPassword, verifyPassword } from '../../server/utils/password'
import {
  sessionVersionFor,
  signSessionVersion,
  verifySessionVersion,
} from '../../server/utils/session-version'

describe('identity helpers', () => {
  it('normaliza el usuario a minúsculas y espacios simples', () => {
    expect(normalizeUsername('  Maria.Gomez ')).toBe('maria.gomez')
    expect(normalizeUsername('  Maria   Gomez ')).toBe('maria gomez')
    expect(normalizeUsername('María Pérez')).toBe('maría pérez')
  })

  it('unifica acentos precompuestos y combinados (NFC)', () => {
    expect(normalizeUsername('Jose\u0301')).toBe('josé')
    expect(normalizeUsername('Jose\u0301')).toBe(normalizeUsername('José'))
  })


  it('foldUsername ignora acentos para comparar login', () => {
    expect(foldUsername('María')).toBe('maria')
    expect(foldUsername('  MARIA  ')).toBe('maria')
    expect(foldUsername('José  Ñuñez')).toBe('jose nunez')
  })

  it('construye el email interno a partir del usuario normalizado', () => {
    expect(buildInternalEmail('  Maria.Gomez ', 'users.example.test')).toBe(
      'maria.gomez@users.example.test',
    )
    expect(buildInternalEmail('María Pérez', 'users.example.test')).toBe(
      'mar.C3.ADa.20p.C3.A9rez@users.example.test',
    )
  })

  it('usa un hash determinista si el local-part supera el límite RFC', () => {
    const long = 'á'.repeat(30)
    const email = buildInternalEmail(long, 'users.example.test')
    expect(email.startsWith('u.')).toBe(true)
    expect(email.length < 128).toBe(true)
    expect(buildInternalEmail(long, 'users.example.test')).toBe(email)
  })
})

describe('password hashing', () => {
  it('verifica la contraseña correcta y rechaza la incorrecta', () => {
    const stored = hashPassword('secreto-familiar-123')
    expect(stored.startsWith('scrypt$')).toBe(true)
    expect(verifyPassword('secreto-familiar-123', stored)).toBe(true)
    expect(verifyPassword('otra-contraseña', stored)).toBe(false)
  })

  it('rechaza hashes malformados sin lanzar', () => {
    expect(verifyPassword('x', '')).toBe(false)
    expect(verifyPassword('x', 'plain$text')).toBe(false)
    expect(verifyPassword('x', 'scrypt$salt$not-hex')).toBe(false)
  })
})

describe('session version', () => {
  const secret = 'test-secret-value'

  it('firma y verifica una versión', () => {
    const signed = signSessionVersion(1_767_225_600_000, secret)
    expect(verifySessionVersion(signed, secret)).toBe(1_767_225_600_000)
  })

  it('rechaza payload manipulado, secreto distinto o formato inválido', () => {
    const signed = signSessionVersion(1234, secret)
    const [, mac] = signed.split('.')

    expect(verifySessionVersion(`9999.${mac}`, secret)).toBeNull()
    expect(verifySessionVersion(signed, 'other-secret')).toBeNull()
    expect(verifySessionVersion('', secret)).toBeNull()
    expect(verifySessionVersion('only-payload', secret)).toBeNull()
    expect(verifySessionVersion('1234.', secret)).toBeNull()
    expect(verifySessionVersion('-1.abc', secret)).toBeNull()
  })

  it('normaliza timestamps a milisegundos', () => {
    expect(sessionVersionFor('1970-01-01T00:00:00+00:00')).toBe(0)
    expect(sessionVersionFor('2026-01-01T00:00:00.000Z')).toBe(1_767_225_600_000)
    expect(sessionVersionFor(null)).toBe(0)
    expect(sessionVersionFor('not-a-date')).toBe(0)
  })
})
