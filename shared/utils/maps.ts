/**
 * Helpers for event location links. Pure (no I/O) so they are easy to test.
 */

const MAPS_SEARCH_BASE = 'https://www.google.com/maps/search/?api=1&query='

/** Builds a Google Maps search URL from a free-text address. */
export function buildGoogleMapsSearchUrl(address: string): string | null {
  const query = address.trim()
  if (!query) return null
  return `${MAPS_SEARCH_BASE}${encodeURIComponent(query)}`
}

/**
 * Resolves the effective Google Maps URL for an event location.
 * An explicit admin-provided URL wins; otherwise it is derived from the address.
 */
export function resolveEventMapsUrl(input: {
  mapsUrl?: string | null
  address?: string | null
}): string | null {
  const explicit = input.mapsUrl?.trim()
  if (explicit) return explicit
  return buildGoogleMapsSearchUrl(input.address ?? '')
}

/** True when the value is a safe Google Maps https URL. */
export function isGoogleMapsUrl(value: string): boolean {
  try {
    const url = new URL(value.trim())
    if (url.protocol !== 'https:') return false
    const host = url.hostname.toLowerCase()
    return (
      host === 'maps.google.com' ||
      host === 'www.google.com' ||
      host === 'google.com' ||
      host === 'goo.gl' ||
      host === 'maps.app.goo.gl'
    )
  } catch {
    return false
  }
}
