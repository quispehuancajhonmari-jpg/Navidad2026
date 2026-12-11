import { z } from 'zod'

export const usernameSchema = z
  .string()
  .trim()
  .min(3)
  .max(30)
  .regex(/^[a-z0-9._-]+$/i, 'Username may contain letters, numbers, dot, underscore, dash')

export const passwordSchema = z.string().min(8).max(128)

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
