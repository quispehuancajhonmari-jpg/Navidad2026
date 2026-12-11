type SupabaseLikeError = { code?: string; message?: string } | null | undefined

/** PostgREST/Postgres codes that mean the table has not been created yet. */
export function isMissingTable(error: SupabaseLikeError): boolean {
  return error?.code === '42P01' || error?.code === 'PGRST205'
}

export function isUniqueViolation(error: SupabaseLikeError): boolean {
  return error?.code === '23505'
}

/**
 * Converts an opaque database failure into a safe HTTP error. Never forwards
 * database messages or payloads to the client.
 */
export function throwDbError(statusMessage: string, error: SupabaseLikeError): never {
  if (error?.code) {
    console.error(`[db] ${statusMessage} (${error.code})`)
  }
  throw createError({ statusCode: 500, statusMessage })
}
