import { createError, getRequestHeader, getRequestIP, type H3Event } from 'h3'

type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()

export function assertRateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now()
  const current = buckets.get(key)
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return
  }
  if (current.count >= limit) {
    throw createError({ statusCode: 429, statusMessage: 'Too many attempts. Try again later.' })
  }
  current.count += 1
}

export function getRequestIp(event: H3Event): string {
  const forwarded = getRequestHeader(event, 'x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0]?.trim() || 'unknown'
  return getRequestIP(event, { xForwardedFor: false }) || 'unknown'
}
