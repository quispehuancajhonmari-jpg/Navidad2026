import { loginWithUsernamePassword } from '../../services/auth.service'
import { assertRateLimit, getRequestIp } from '../../utils/rate-limit'
import { normalizeUsername } from '../../../shared/utils/username'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ username?: string; password?: string }>(event)
  const username = typeof body?.username === 'string' ? normalizeUsername(body.username) : 'unknown'
  const ip = getRequestIp(event)
  // Prototype guard for §8.3 (brute force / enumeration). Production should use distributed limits.
  // The per-IP budget is generous on purpose: a household shares one public IP,
  // so a tight IP limit would lock out the whole family. The per-account limit
  // is the one that actually stops credential stuffing.
  assertRateLimit(`login:ip:${ip}`, 100, 10 * 60 * 1000)
  assertRateLimit(`login:user:${username}`, 10, 10 * 60 * 1000)
  return await loginWithUsernamePassword(event, body)
})
