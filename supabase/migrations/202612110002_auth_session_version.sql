-- Session versioning (auth gate §8.3, checklist item 6).
-- The server signs a version cookie at login and rejects it when the profile version changes.
-- A family password reset bumps sessions_valid_after, invalidating every existing session
-- for that family regardless of Supabase JWT/refresh-token lifetime.

alter table public.profiles
  add column if not exists sessions_valid_after timestamptz not null
  default '1970-01-01 00:00:00+00'::timestamptz;

comment on column public.profiles.sessions_valid_after is
  'Sessions signed in before this timestamp are rejected by the server. Family password resets bump it.';
