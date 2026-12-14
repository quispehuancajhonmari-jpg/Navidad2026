import { describe, expect, it } from 'vitest'
import { adminUserProvisionSchema } from '../../shared/schemas/admin'

const validParticipant = {
  username: 'maria.gomez',
  displayName: 'María Gómez',
  accountType: 'participant' as const,
  familyId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  password: 'ClaveSegura2026',
}

function messagesFor(input: unknown): Record<string, string> {
  const result = adminUserProvisionSchema.safeParse(input)
  if (result.success) throw new Error('the payload should be invalid')
  const issues: Record<string, string> = {}
  for (const issue of result.error.issues) {
    issues[issue.path.join('.')] = issue.message
  }
  return issues
}

describe('adminUserProvisionSchema', () => {
  it('acepta un participante válido', () => {
    const result = adminUserProvisionSchema.safeParse(validParticipant)
    expect(result.success).toBe(true)
  })

  it('acepta usuarios con espacios y caracteres del español', () => {
    const result = adminUserProvisionSchema.safeParse({
      ...validParticipant,
      username: '  María   Pérez ',
    })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.username).toBe('maría pérez')
  })

  it('rechaza emoji y símbolos no admitidos con un mensaje explicativo', () => {
    expect(messagesFor({ ...validParticipant, username: 'maria😊' }).username).toContain(
      'El usuario solo admite letras',
    )
    expect(messagesFor({ ...validParticipant, username: 'maria|gomez' }).username).toContain(
      'El usuario solo admite letras',
    )
  })

  it('rechaza un usuario demasiado corto', () => {
    expect(messagesFor({ ...validParticipant, username: 'ab' }).username).toContain(
      'al menos 3 caracteres',
    )
  })

  it('rechaza una contraseña demasiado corta', () => {
    expect(messagesFor({ ...validParticipant, password: 'corta' }).password).toContain(
      'al menos 8 caracteres',
    )
  })

  it('rechaza un nombre vacío', () => {
    expect(messagesFor({ ...validParticipant, displayName: '   ' }).displayName).toContain(
      'El nombre no puede estar vacío',
    )
  })

  it('rechaza una familia que no es un UUID', () => {
    expect(messagesFor({ ...validParticipant, familyId: 'Familia Pérez' }).familyId).toContain(
      'La familia no es válida',
    )
  })

  it('devuelve un detalle por campo para que la UI pueda señalarlo', () => {
    const issues = messagesFor({
      ...validParticipant,
      username: 'maria😊',
      password: 'corta',
    })
    expect(Object.keys(issues).sort()).toEqual(['password', 'username'])
  })
})
