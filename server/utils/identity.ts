import { createHash } from 'node:crypto'
import { normalizeUsername } from '../../shared/utils/username'

/**
 * Pure identity helpers shared by auth services and tests.
 * Kept free of Nuxt/h3 dependencies so they can be unit tested in a plain Node environment.
 *
 * `normalizeUsername` vive en `shared/utils/username.ts` para que el esquema
 * Zod (cliente + servidor) y la autenticación usen exactamente la misma regla.
 */

/** Máximo de una parte local de email (RFC 5321). */
const MAX_LOCAL_PART_LENGTH = 64

export function buildInternalEmail(username: string, domain: string): string {
  const normalized = normalizeUsername(username)
  // Encode to keep a valid local-part while preserving uniqueness for allowed chars.
  // Los usuarios ASCII (los ya existentes) generan exactamente el mismo email que antes.
  const local = encodeURIComponent(normalized).replace(/%/g, '.')
  // Un usuario con tildes ocupa 6 caracteres por acento (`%C3%A9` -> `.C3.A9`):
  // si el local-part se pasa del límite RFC, se usa un hash determinista para
  // que el alta y el login sigan resolviendo el mismo email.
  const safeLocal =
    local.length <= MAX_LOCAL_PART_LENGTH
      ? local
      : `u.${createHash('sha256').update(normalized).digest('hex').slice(0, 40)}`
  return `${safeLocal}@${domain}`
}
