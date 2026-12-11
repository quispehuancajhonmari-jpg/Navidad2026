import { createHmac, timingSafeEqual } from 'node:crypto'

const CONTEXT = 'auth-session-version:v1'

export const SESSION_VERSION_COOKIE = 'as_session_version'

export function signSessionVersion(version: number, secret: string): string {
  const payload = String(Math.trunc(version))
  const mac = createHmac('sha256', secret).update(`${CONTEXT}:${payload}`).digest('base64url')
  return `${payload}.${mac}`
}

export function verifySessionVersion(
  raw: string | null | undefined,
  secret: string,
): number | null {
  if (!raw) return null

  const separator = raw.indexOf('.')
  if (separator <= 0) return null

  const payload = raw.slice(0, separator)
  const provided = raw.slice(separator + 1)
  if (!provided) return null

  const expected = createHmac('sha256', secret).update(`${CONTEXT}:${payload}`).digest('base64url')
  const providedBuf = Buffer.from(provided)
  const expectedBuf = Buffer.from(expected)
  if (providedBuf.length !== expectedBuf.length) return null
  if (!timingSafeEqual(providedBuf, expectedBuf)) return null

  const version = Number(payload)
  return Number.isSafeInteger(version) && version >= 0 ? version : null
}

export function sessionVersionFor(timestamp: string | null | undefined): number {
  if (!timestamp) return 0
  const ms = Date.parse(timestamp)
  return Number.isFinite(ms) && ms > 0 ? ms : 0
}
