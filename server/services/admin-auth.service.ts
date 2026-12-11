import type { H3Event } from 'h3'
import { z } from 'zod'
import { usernameSchema, passwordSchema } from '../../shared/schemas/auth'
import { hashPassword, verifyPassword } from '../utils/password'
import { normalizeUsername } from '../utils/identity'
import { useSupabaseAdmin, usernameToInternalEmail } from '../utils/supabase'
import { requireAdminUser } from './auth.service'
import { recordAdminAction } from './audit.service'

const provisionUserSchema = z.object({
  username: usernameSchema,
  displayName: z.string().trim().min(1).max(120),
  accountType: z.enum(['admin', 'participant']),
  familyId: z.string().uuid().optional(),
  // For participant: must match the family's current shared password.
  // For admin: the admin's own robust password.
  password: passwordSchema,
})

export async function provisionUser(event: H3Event, input: unknown) {
  const adminUser = await requireAdminUser(event)
  const parsed = provisionUserSchema.safeParse(input)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid payload' })
  }

  const { username, displayName, accountType, familyId, password } = parsed.data
  const normalized = normalizeUsername(username)
  const admin = useSupabaseAdmin(event)

  if (accountType === 'participant') {
    if (!familyId) {
      throw createError({ statusCode: 400, statusMessage: 'familyId is required for participants' })
    }
    const { data: family, error: familyError } = await admin
      .from('families')
      .select('id')
      .eq('id', familyId)
      .maybeSingle()
    if (familyError || !family) {
      throw createError({ statusCode: 400, statusMessage: 'Family not found' })
    }

    // If family already has a credential, the supplied password must match it
    // (enforces the shared-family-password model).
    const { data: cred } = await admin
      .from('family_credentials')
      .select('password_hash')
      .eq('family_id', familyId)
      .maybeSingle()
    if (cred?.password_hash && !verifyPassword(password, cred.password_hash)) {
      throw createError({ statusCode: 400, statusMessage: 'Password must match the family shared password' })
    }
    // If no credential exists yet, first participant provisioning sets it.
    if (!cred?.password_hash) {
      const passwordHash = hashPassword(password)
      const { error: credError } = await admin
        .from('family_credentials')
        .upsert({ family_id: familyId, password_hash: passwordHash, updated_by: adminUser.id }, { onConflict: 'family_id' })
      if (credError) {
        throw createError({ statusCode: 500, statusMessage: 'Failed to store family credential' })
      }
    }
  }

  const email = usernameToInternalEmail(event, normalized)
  const { data: created, error: createErrorAuth } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { account_type: accountType },
    user_metadata: { username: normalized, display_name: displayName },
  })

  if (createErrorAuth || !created.user) {
    // Avoid leaking internal details; uniqueness conflicts show as generic.
    const msg = createErrorAuth?.message?.toLowerCase().includes('already')
      ? 'Username already exists'
      : 'Failed to create auth user'
    throw createError({ statusCode: 400, statusMessage: msg })
  }

  const { error: profileError } = await admin.from('profiles').insert({
    id: created.user.id,
    username: normalized,
    display_name: displayName,
    account_type: accountType,
    status: 'active',
    family_id: accountType === 'participant' ? familyId : null,
  })

  if (profileError) {
    // Best-effort rollback of auth user to avoid orphan identity.
    await admin.auth.admin.deleteUser(created.user.id)
    const msg = profileError.message?.toLowerCase().includes('duplicate')
      ? 'Username already exists'
      : 'Failed to create profile'
    throw createError({ statusCode: 400, statusMessage: msg })
  }

  await recordAdminAction(event, adminUser, {
    action: 'user.create',
    entityType: 'profile',
    entityId: created.user.id,
    metadata: { username: normalized, accountType, familyId: familyId ?? null },
  })

  return { id: created.user.id, username: normalized, accountType, familyId: familyId ?? null }
}
