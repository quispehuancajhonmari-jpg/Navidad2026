import { z } from 'zod'
import { normalizeUsername } from '../utils/username'

/**
 * Nombre de usuario: letras del español (con tildes, ñ y diéresis), números,
 * punto, guion, guion bajo y espacios simples entre palabras.
 *
 * El valor se normaliza antes de validar (`normalizeUsername`): NFC, espacios
 * simples y minúsculas, de modo que «María  Pérez» y «maría pérez» son la misma
 * cuenta. Los espacios repetidos o en los extremos se colapsan, nunca se rechazan.
 */
const USERNAME_PATTERN = /^[a-z0-9._\-áéíóúüñ]+( [a-z0-9._\-áéíóúüñ]+)*$/

export const usernameSchema = z
  .string()
  .transform((value) => normalizeUsername(value))
  .superRefine((value, ctx) => {
    if (value.length < 3) {
      ctx.addIssue({ code: 'custom', message: 'El usuario debe tener al menos 3 caracteres' })
      return
    }
    if (value.length > 30) {
      ctx.addIssue({ code: 'custom', message: 'El usuario no puede superar los 30 caracteres' })
      return
    }
    if (!USERNAME_PATTERN.test(value)) {
      ctx.addIssue({
        code: 'custom',
        message:
          'El usuario solo admite letras (con tildes y ñ), números, punto, guion, guion bajo y espacios simples entre palabras',
      })
    }
  })

export const passwordSchema = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .max(128, 'La contraseña no puede superar los 128 caracteres')

export const loginSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
})

export type LoginInput = z.infer<typeof loginSchema>

export const familyPasswordResetSchema = z.object({
  familyId: z.string().uuid(),
  newPassword: passwordSchema,
})

export type FamilyPasswordResetInput = z.infer<typeof familyPasswordResetSchema>
