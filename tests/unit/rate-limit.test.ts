import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { assertRateLimit } from '../../server/utils/rate-limit'

function uniqueKey() {
  return `rate-limit-test:${Math.random().toString(36).slice(2)}`
}

describe('assertRateLimit', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('permite hasta el límite y bloquea con 429 al excederlo', () => {
    const key = uniqueKey()

    assertRateLimit(key, 2, 1000)
    assertRateLimit(key, 2, 1000)

    try {
      assertRateLimit(key, 2, 1000)
      expect.unreachable('debía lanzar un error de rate limit')
    } catch (error) {
      expect((error as { statusCode?: number }).statusCode).toBe(429)
    }
  })

  it('reinicia el contador al vencer la ventana', () => {
    const key = uniqueKey()

    assertRateLimit(key, 1, 1000)
    expect(() => assertRateLimit(key, 1, 1000)).toThrow()

    vi.setSystemTime(new Date('2026-01-01T00:00:01.001Z'))
    expect(() => assertRateLimit(key, 1, 1000)).not.toThrow()
  })
})
