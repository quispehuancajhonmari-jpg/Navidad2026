/**
 * Pure identity helpers shared by auth services and tests.
 * Kept free of Nuxt/h3 dependencies so they can be unit tested in a plain Node environment.
 */

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase()
}

export function buildInternalEmail(username: string, domain: string): string {
  const normalized = normalizeUsername(username)
  // Encode to keep a valid local-part while preserving uniqueness for allowed chars.
  const local = encodeURIComponent(normalized).replace(/%/g, '.')
  return `${local}@${domain}`
}
