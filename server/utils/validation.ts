import type { z } from 'zod'

/**
 * Validates untrusted input with a Zod schema and throws a 400 with safe field
 * details. The UI can read `data.issues` for per-field messages.
 */
export function parseInput<S extends z.ZodType>(
  schema: S,
  input: unknown,
  statusMessage = 'Invalid payload',
): z.infer<S> {
  const parsed = schema.safeParse(input)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage,
      data: {
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    })
  }
  return parsed.data
}
