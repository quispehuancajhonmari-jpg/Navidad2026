import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { createServerClient, parseCookieHeader, serializeCookieHeader } from '@supabase/ssr'
import type { H3Event } from 'h3'
import { buildInternalEmail } from './identity'

let _admin: SupabaseClient | null = null

function readSupabaseConfig(event: H3Event) {
  const config = useRuntimeConfig(event)
  const url = config.public.supabaseUrl || process.env.SUPABASE_URL || ''
  const key = config.public.supabaseKey || process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY || ''
  const serviceRoleKey = config.supabaseServiceRoleKey || process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  return { url, key, serviceRoleKey }
}

export function useSupabaseAdmin(event: H3Event): SupabaseClient {
  if (_admin) return _admin
  const { url, serviceRoleKey } = readSupabaseConfig(event)
  if (!url || !serviceRoleKey) {
    const missing = [
      !url ? 'NUXT_PUBLIC_SUPABASE_URL' : null,
      !serviceRoleKey ? 'NUXT_SUPABASE_SERVICE_ROLE_KEY' : null,
    ].filter(Boolean).join(', ')
    throw createError({
      statusCode: 500,
      statusMessage: `Server misconfigured: missing ${missing}`,
    })
  }
  _admin = createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  })
  return _admin
}

export function useSupabaseServer(event: H3Event): SupabaseClient {
  const { url, key } = readSupabaseConfig(event)
  if (!url || !key) {
    const missing = [
      !url ? 'NUXT_PUBLIC_SUPABASE_URL' : null,
      !key ? 'NUXT_PUBLIC_SUPABASE_KEY' : null,
    ].filter(Boolean).join(', ')
    throw createError({
      statusCode: 500,
      statusMessage: `Server misconfigured: missing ${missing}`,
    })
  }

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        const raw = getRequestHeader(event, 'cookie') ?? ''
        return parseCookieHeader(raw).map(({ name, value }) => ({ name, value: value ?? '' }))
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          appendResponseHeader(event, 'Set-Cookie', serializeCookieHeader(name, value, options))
        }
      },
    },
  })
}

/**
 * Server-only secret used to sign the app-level session version cookie.
 * The service role key is already required and never exposed to the client.
 */
export function getSessionSecret(event: H3Event): string {
  const { serviceRoleKey } = readSupabaseConfig(event)
  if (!serviceRoleKey) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Server misconfigured: missing NUXT_SUPABASE_SERVICE_ROLE_KEY',
    })
  }
  return serviceRoleKey
}

export function usernameToInternalEmail(event: H3Event, username: string): string {
  const config = useRuntimeConfig(event)
  const domain = config.supabaseInternalEmailDomain || 'users.sorteonavidad.local'
  return buildInternalEmail(username, domain)
}
