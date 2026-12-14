-- Auth prototype (step 1) - minimal schema for §8.3 validation
-- Source of truth for product rules: docs/srs.md, docs/modelo-de-datos.md, docs/documento-tecnico.md

create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'account_type') then
    create type public.account_type as enum ('admin', 'participant');
  end if;
  if not exists (select 1 from pg_type where typname = 'account_status') then
    create type public.account_status as enum ('active', 'disabled');
  end if;
end $$;

create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.family_credentials (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  password_hash text not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id),
  constraint family_credentials_family_id_key unique (family_id)
);

create table if not exists public.profiles (
  -- Same id as Supabase Auth user (1:1 identity).
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  display_name text,
  account_type public.account_type not null,
  status public.account_status not null default 'active',
  family_id uuid references public.families(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_key unique (username),
  constraint profiles_username_format check (username ~ '^[a-z0-9._-]{3,30}$'),
  constraint profiles_family_required_for_participant
    check ((account_type = 'admin') or (family_id is not null))
);

create index if not exists profiles_family_id_idx on public.profiles(family_id);
create index if not exists profiles_account_type_idx on public.profiles(account_type);

-- updated_at maintenance
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_families_updated_at on public.families;
create trigger set_families_updated_at
before update on public.families
for each row execute function public.set_updated_at();

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists set_family_credentials_updated_at on public.family_credentials;
create trigger set_family_credentials_updated_at
before update on public.family_credentials
for each row execute function public.set_updated_at();

-- Helper for RLS/policies.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.account_type = 'admin'
      and p.status = 'active'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

alter table public.families enable row level security;
alter table public.family_credentials enable row level security;
alter table public.profiles enable row level security;

-- Profiles: user can read own row; admins can read/manage all.
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
on public.profiles for select
to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_insert_admin_only" on public.profiles;
create policy "profiles_insert_admin_only"
on public.profiles for insert
to authenticated
with check (public.is_admin());

drop policy if exists "profiles_update_admin_only" on public.profiles;
create policy "profiles_update_admin_only"
on public.profiles for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "profiles_delete_admin_only" on public.profiles;
create policy "profiles_delete_admin_only"
on public.profiles for delete
to authenticated
using (public.is_admin());

-- Families: admins manage; authenticated users can read own family (for UI context).
drop policy if exists "families_select_own_or_admin" on public.families;
create policy "families_select_own_or_admin"
on public.families for select
to authenticated
using (
  public.is_admin()
  or exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.family_id = families.id
  )
);

drop policy if exists "families_admin_write" on public.families;
create policy "families_admin_write"
on public.families for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Family credentials: admin-only (contains password hash, never expose to participants).
drop policy if exists "family_credentials_admin_only" on public.family_credentials;
create policy "family_credentials_admin_only"
on public.family_credentials for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- No anon access.
revoke all on public.families from anon;
revoke all on public.family_credentials from anon;
revoke all on public.profiles from anon;
grant select on public.families to authenticated;
grant select on public.profiles to authenticated;
grant all on public.families to service_role;
grant all on public.family_credentials to service_role;
grant all on public.profiles to service_role;


-- Bootstrap: only register the initial admin profile if that auth user already exists.
-- Fresh environments must create the admin in Supabase Auth first (see docs/auth-prototype-step1.md).
do $$
begin
  if exists (select 1 from auth.users where id = 'bb49397e-7f55-461f-9d7c-8dcab60e5b3a') then
    insert into public.profiles (id, username, display_name, account_type, status, family_id)
    values ('bb49397e-7f55-461f-9d7c-8dcab60e5b3a', 'jhonadmin', 'Administrador', 'admin', 'active', null)
    on conflict (id) do nothing;
  end if;
end $$;

