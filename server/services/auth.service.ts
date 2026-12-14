import type { H3Event } from 'h3'
import { deleteCookie, getCookie, getRequestProtocol, setCookie } from 'h3'
import type { AuthUser } from '../../shared/types/auth'
import { loginSchema, familyPasswordResetSchema } from '../../shared/schemas/auth'
import { hashPassword } from '../utils/password'
import { foldUsername, normalizeUsername } from '../../shared/utils/username'
import {
  SESSION_VERSION_COOKIE,
  sessionVersionFor,
  signSessionVersion,
  verifySessionVersion,
} from '../utils/session-version'
import {
  getSessionSecret,
  useSupabaseAdmin,
  useSupabaseServer,
  usernameToInternalEmail,
} from '../utils/supabase'
import { recordAdminAction } from './audit.service'

const GENERIC_LOGIN_ERROR = 'Invalid credentials'
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30

type ProfileRow = {
  id: string
  username: string
  display_name: string | null
  account_type: 'admin' | 'participant'
  status: 'active' | 'disabled'
  family_id: string | null
  sessions_valid_after: string
}

function toAuthUser(row: ProfileRow): AuthUser {
  return {
    id: row.id,
    username: row.username,
    accountType: row.account_type,
    status: row.status,
    familyId: row.family_id,
    displayName: row.display_name,
  }
}

function sessionCookieOptions(event: H3Event) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: getRequestProtocol(event) === 'https',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  }
}

function setSessionVersionCookie(event: H3Event, profile: ProfileRow) {
  const version = sessionVersionFor(profile.sessions_valid_after)
  setCookie(
    event,
    SESSION_VERSION_COOKIE,
    signSessionVersion(version, getSessionSecret(event)),
    sessionCookieOptions(event),
  )
}

function hasCurrentSessionVersion(event: H3Event, profile: ProfileRow): boolean {
  const provided = verifySessionVersion(
    getCookie(event, SESSION_VERSION_COOKIE),
    getSessionSecret(event),
  )
  return provided !== null && provided === sessionVersionFor(profile.sessions_valid_after)
}

async function getProfileByUsername(event: H3Event, username: string): Promise<ProfileRow | null> {
  const admin = useSupabaseAdmin(event)
  const normalized = normalizeUsername(username)
  const { data, error } = await admin
    .from('profiles')
    .select(
      'id, username, display_name, account_type, status, family_id, sessions_valid_after',
    )
    .eq('username', normalized)
    .maybeSingle()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to load profile' })
  }
  if (data) return data as ProfileRow

  // Fallback: permite iniciar sesión aunque se escriba con/sin acentos.
  // Ej: guardado "maría" y el usuario ingresa "maria" (o al revés).
  const folded = foldUsername(username)
  const { data: candidates, error: candidatesError } = await admin
    .from('profiles')
    .select('id, username, display_name, account_type, status, family_id, sessions_valid_after')

  if (candidatesError) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to load profile' })
  }

  const matches = ((candidates ?? []) as ProfileRow[]).filter(
    (row) => foldUsername(row.username) === folded,
  )
  // Solo aceptamos cuando la coincidencia es única; si hay ambigüedad, no adivinamos.
  if (matches.length === 1) return matches[0] ?? null
  return null
}

async function getProfileById(event: H3Event, id: string): Promise<ProfileRow | null> {
  const admin = useSupabaseAdmin(event)
  const { data, error } = await admin
    .from('profiles')
    .select(
      'id, username, display_name, account_type, status, family_id, sessions_valid_after',
    )
    .eq('id', id)
    .maybeSingle()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to load profile' })
  }
  return (data as ProfileRow | null) ?? null
}

export async function loginWithUsernamePassword(event: H3Event, input: unknown) {
  const parsed = loginSchema.safeParse(input)
  if (!parsed.success) {
    // Generic message to avoid leaking validation/oracle details.
    throw createError({ statusCode: 400, statusMessage: 'Invalid login payload' })
  }

  const username = normalizeUsername(parsed.data.username)
  const password = parsed.data.password

  const profile = await getProfileByUsername(event, username)
  // Do not reveal whether the username exists.
  if (!profile || profile.status !== 'active') {
    throw createError({ statusCode: 401, statusMessage: GENERIC_LOGIN_ERROR })
  }

  // Usar el nombre guardado (canónico) para que funcione aunque se escriba con/sin acento.
  const email = usernameToInternalEmail(event, profile.username)
  const supabase = useSupabaseServer(event)
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })

  if (error || !data.user) {
    throw createError({ statusCode: 401, statusMessage: GENERIC_LOGIN_ERROR })
  }

  // Defense in depth: session identity must match the profile we resolved.
  if (data.user.id !== profile.id) {
    await supabase.auth.signOut()
    throw createError({ statusCode: 401, statusMessage: GENERIC_LOGIN_ERROR })
  }

  // App-level session version: lets a family password reset invalidate existing sessions
  // even if a Supabase JWT or refresh token would still be accepted.
  setSessionVersionCookie(event, profile)

  return { user: toAuthUser(profile) }
}

export async function logoutCurrentUser(event: H3Event) {
  const supabase = useSupabaseServer(event)
  await supabase.auth.signOut()
  deleteCookie(event, SESSION_VERSION_COOKIE, { path: '/' })
  return { ok: true }
}

export async function getCurrentAuthUser(event: H3Event): Promise<AuthUser | null> {
  const supabase = useSupabaseServer(event)
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) return null

  const profile = await getProfileById(event, data.user.id)
  if (!profile || profile.status !== 'active') return null
  if (!hasCurrentSessionVersion(event, profile)) return null
  return toAuthUser(profile)
}

export async function requireAuthUser(event: H3Event): Promise<AuthUser> {
  const user = await getCurrentAuthUser(event)
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Authentication required' })
  }
  return user
}

export async function requireAdminUser(event: H3Event): Promise<AuthUser> {
  const user = await requireAuthUser(event)
  if (user.accountType !== 'admin') {
    throw createError({ statusCode: 403, statusMessage: 'Admin access required' })
  }
  return user
}

export async function resetFamilyPassword(event: H3Event, input: unknown) {
  const adminUser = await requireAdminUser(event)
  const parsed = familyPasswordResetSchema.safeParse(input)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid payload' })
  }

  const { familyId, newPassword } = parsed.data
  const admin = useSupabaseAdmin(event)

  // Load family members (participants) that must share this password.
  const { data: members, error: membersError } = await admin
    .from('profiles')
    .select('id, username, account_type, status')
    .eq('family_id', familyId)
    .eq('account_type', 'participant')

  if (membersError) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to load family members' })
  }

  const memberRows = (members ?? []) as Array<Pick<ProfileRow, 'id' | 'username' | 'account_type' | 'status'>>
  if (memberRows.length === 0) {
    throw createError({ statusCode: 404, statusMessage: 'Family not found or has no participants' })
  }

  // Revoke existing sessions first: bump the session version for every member.
  // Even if a later Auth password update fails, old sessions stay invalid.
  const revokedAt = new Date().toISOString()
  const { error: revokeError } = await admin
    .from('profiles')
    .update({ sessions_valid_after: revokedAt })
    .in('id', memberRows.map((member) => member.id))

  if (revokeError) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to revoke family sessions' })
  }

  // Update Supabase Auth password for every family member (keeps shared-password model).
  for (const member of memberRows) {
    const { error } = await admin.auth.admin.updateUserById(member.id, { password: newPassword })
    if (error) {
      throw createError({ statusCode: 500, statusMessage: 'Failed to update member credential' })
    }
  }

  // Store family credential hash (model requirement; never plaintext).
  const passwordHash = hashPassword(newPassword)
  const { error: upsertError } = await admin
    .from('family_credentials')
    .upsert(
      {
        family_id: familyId,
        password_hash: passwordHash,
        updated_by: adminUser.id,
      },
      { onConflict: 'family_id' },
    )

  if (upsertError) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to store family credential' })
  }

  await recordAdminAction(event, adminUser, {
    action: 'family.password_reset',
    entityType: 'family',
    entityId: familyId,
    metadata: { updatedMembers: memberRows.length, sessionsRevokedAt: revokedAt },
  })

  // Note: configure short access-token TTL / refresh rotation in Supabase as defense in depth.
  // The app-level session version is the authority for invalidation on this server.
  return { ok: true, familyId, updatedMembers: memberRows.length, sessionsRevokedAt: revokedAt }
}

