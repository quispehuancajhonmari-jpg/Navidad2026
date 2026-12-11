-- Domain schema (Phase 2: PostgreSQL schema, RLS and snapshots).
-- Source of truth: docs/modelo-de-datos.md and docs/reglas-de-negocio.md.
--
-- Tables added on top of the auth prototype:
--   events, event_members, draw_executions, assignments, draw_presentations.
-- All write access is intended to go through the Nuxt server (service role).
-- RLS here is defense in depth for any direct Supabase client access.

-- ---------------------------------------------------------------------------
-- Enums (idempotent creation)
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'event_status') then
    create type public.event_status as enum (
      'draft', 'ready', 'drawn', 'active', 'finished', 'cancelled'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'membership_status') then
    create type public.membership_status as enum ('active', 'inactive');
  end if;

  if not exists (select 1 from pg_type where typname = 'gender_category') then
    create type public.gender_category as enum ('female', 'male', 'neutral');
  end if;

  if not exists (select 1 from pg_type where typname = 'draw_execution_status') then
    create type public.draw_execution_status as enum ('pending', 'completed', 'failed');
  end if;

  if not exists (select 1 from pg_type where typname = 'presentation_status') then
    create type public.presentation_status as enum ('pending', 'running', 'revealed', 'failed');
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Events
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  year integer not null,
  event_date date,
  budget numeric(12, 2),
  status public.event_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_name_not_blank check (length(btrim(name)) > 0),
  constraint events_year_range check (year between 2000 and 2100),
  constraint events_budget_non_negative check (budget is null or budget >= 0)
);

create index if not exists events_status_idx on public.events(status);
create index if not exists events_year_idx on public.events(year);

-- ---------------------------------------------------------------------------
-- Event members (enrollment + family snapshot used for that event)
-- ---------------------------------------------------------------------------
create table if not exists public.event_members (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete restrict,
  family_id uuid not null references public.families(id) on delete restrict,
  display_name_snapshot text not null,
  gender_category public.gender_category not null default 'neutral',
  membership_status public.membership_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint event_members_event_user_key unique (event_id, user_id),
  constraint event_members_display_name_not_blank check (length(btrim(display_name_snapshot)) > 0)
);

create index if not exists event_members_event_id_idx on public.event_members(event_id);
create index if not exists event_members_user_id_idx on public.event_members(user_id);
create index if not exists event_members_family_id_idx on public.event_members(family_id);

-- ---------------------------------------------------------------------------
-- Draw executions (history is never deleted when redrawing)
-- ---------------------------------------------------------------------------
create table if not exists public.draw_executions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  execution_number integer not null,
  algorithm_version text not null default 'v1',
  status public.draw_execution_status not null default 'pending',
  idempotency_key text,
  is_current boolean not null default false,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint draw_executions_number_positive check (execution_number > 0),
  constraint draw_executions_event_number_key unique (event_id, execution_number),
  constraint draw_executions_event_idempotency_key unique (event_id, idempotency_key),
  constraint draw_executions_completed_after_start check (
    completed_at is null or completed_at >= started_at
  )
);

-- At most one current execution per event.
create unique index if not exists draw_executions_current_per_event_idx
  on public.draw_executions(event_id)
  where is_current;

create index if not exists draw_executions_event_id_idx on public.draw_executions(event_id);
create index if not exists draw_executions_status_idx on public.draw_executions(status);

-- When a new current execution is written, demote the previous one.
create or replace function public.fn_single_current_draw_execution()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_current then
    update public.draw_executions
      set is_current = false
      where event_id = new.event_id
        and id <> new.id
        and is_current;
  end if;
  return new;
end;
$$;

drop trigger if exists draw_executions_single_current on public.draw_executions;
create trigger draw_executions_single_current
before insert or update of is_current on public.draw_executions
for each row execute function public.fn_single_current_draw_execution();

-- ---------------------------------------------------------------------------
-- Assignments (one giver and one receiver per execution)
-- ---------------------------------------------------------------------------
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  execution_id uuid not null references public.draw_executions(id) on delete cascade,
  giver_member_id uuid not null references public.event_members(id) on delete restrict,
  receiver_member_id uuid not null references public.event_members(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint assignments_no_self_assignment check (giver_member_id <> receiver_member_id),
  constraint assignments_execution_giver_key unique (execution_id, giver_member_id),
  constraint assignments_execution_receiver_key unique (execution_id, receiver_member_id)
);

create index if not exists assignments_execution_id_idx on public.assignments(execution_id);
create index if not exists assignments_giver_idx on public.assignments(giver_member_id);
create index if not exists assignments_receiver_idx on public.assignments(receiver_member_id);

-- Giver and receiver must be active members of the execution's event.
create or replace function public.fn_enforce_assignment_scope()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  execution_event uuid;
begin
  select event_id into execution_event
  from public.draw_executions
  where id = new.execution_id;

  if execution_event is null then
    raise exception 'draw execution % not found', new.execution_id;
  end if;

  if not exists (
    select 1 from public.event_members
    where id = new.giver_member_id
      and event_id = execution_event
      and membership_status = 'active'
  ) then
    raise exception 'giver member % is not an active member of the execution event', new.giver_member_id;
  end if;

  if not exists (
    select 1 from public.event_members
    where id = new.receiver_member_id
      and event_id = execution_event
      and membership_status = 'active'
  ) then
    raise exception 'receiver member % is not an active member of the execution event', new.receiver_member_id;
  end if;

  return new;
end;
$$;

drop trigger if exists assignments_enforce_scope on public.assignments;
create trigger assignments_enforce_scope
before insert or update on public.assignments
for each row execute function public.fn_enforce_assignment_scope();

-- ---------------------------------------------------------------------------
-- Draw presentations (individual roulette state per participant)
-- ---------------------------------------------------------------------------
create table if not exists public.draw_presentations (
  id uuid primary key default gen_random_uuid(),
  execution_id uuid not null references public.draw_executions(id) on delete cascade,
  participant_id uuid not null references public.event_members(id) on delete restrict,
  animation_duration_ms integer not null,
  reveal_at timestamptz,
  presentation_status public.presentation_status not null default 'pending',
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint draw_presentations_execution_participant_key unique (execution_id, participant_id),
  constraint draw_presentations_duration_range check (animation_duration_ms between 1000 and 600000),
  constraint draw_presentations_completed_after_start check (
    completed_at is null or started_at is null or completed_at >= started_at
  )
);

create index if not exists draw_presentations_execution_id_idx on public.draw_presentations(execution_id);
create index if not exists draw_presentations_participant_id_idx on public.draw_presentations(participant_id);

-- The participant must belong to the execution's event.
create or replace function public.fn_enforce_presentation_scope()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  execution_event uuid;
begin
  select event_id into execution_event
  from public.draw_executions
  where id = new.execution_id;

  if execution_event is null then
    raise exception 'draw execution % not found', new.execution_id;
  end if;

  if not exists (
    select 1 from public.event_members
    where id = new.participant_id
      and event_id = execution_event
  ) then
    raise exception 'participant % does not belong to the execution event', new.participant_id;
  end if;

  return new;
end;
$$;

drop trigger if exists draw_presentations_enforce_scope on public.draw_presentations;
create trigger draw_presentations_enforce_scope
before insert or update on public.draw_presentations
for each row execute function public.fn_enforce_presentation_scope();

-- ---------------------------------------------------------------------------
-- updated_at triggers (reuse public.set_updated_at from the auth migration)
-- ---------------------------------------------------------------------------
drop trigger if exists set_events_updated_at on public.events;
create trigger set_events_updated_at
before update on public.events
for each row execute function public.set_updated_at();

drop trigger if exists set_event_members_updated_at on public.event_members;
create trigger set_event_members_updated_at
before update on public.event_members
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Authorization helpers (SECURITY DEFINER to avoid RLS recursion)
-- ---------------------------------------------------------------------------
create or replace function public.is_event_member(p_event_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.event_members m
    where m.event_id = p_event_id
      and m.user_id = auth.uid()
      and m.membership_status = 'active'
  );
$$;

create or replace function public.can_view_assignment(p_execution_id uuid, p_giver_member_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.draw_executions e
    join public.event_members m on m.event_id = e.event_id
    where e.id = p_execution_id
      and e.is_current
      and m.id = p_giver_member_id
      and m.user_id = auth.uid()
      and m.membership_status = 'active'
  );
$$;

create or replace function public.can_view_presentation(p_execution_id uuid, p_participant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.draw_executions e
    join public.event_members m on m.event_id = e.event_id
    where e.id = p_execution_id
      and e.is_current
      and m.id = p_participant_id
      and m.user_id = auth.uid()
      and m.membership_status = 'active'
  );
$$;

revoke all on function public.is_event_member(uuid) from public;
revoke all on function public.can_view_assignment(uuid, uuid) from public;
revoke all on function public.can_view_presentation(uuid, uuid) from public;
grant execute on function public.is_event_member(uuid) to authenticated;
grant execute on function public.can_view_assignment(uuid, uuid) to authenticated;
grant execute on function public.can_view_presentation(uuid, uuid) to authenticated;
grant execute on function public.is_event_member(uuid) to service_role;
grant execute on function public.can_view_assignment(uuid, uuid) to service_role;
grant execute on function public.can_view_presentation(uuid, uuid) to service_role;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.events enable row level security;
alter table public.event_members enable row level security;
alter table public.draw_executions enable row level security;
alter table public.assignments enable row level security;
alter table public.draw_presentations enable row level security;

-- Events: participants see events they belong to; admins manage everything.
drop policy if exists "events_select_member_or_admin" on public.events;
create policy "events_select_member_or_admin"
on public.events for select
to authenticated
using (public.is_admin() or public.is_event_member(id));

drop policy if exists "events_admin_write" on public.events;
create policy "events_admin_write"
on public.events for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Event members: participants only see their own enrollment; admins manage all.
drop policy if exists "event_members_select_own_or_admin" on public.event_members;
create policy "event_members_select_own_or_admin"
on public.event_members for select
to authenticated
using (public.is_admin() or user_id = auth.uid());

drop policy if exists "event_members_admin_write" on public.event_members;
create policy "event_members_admin_write"
on public.event_members for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Draw executions: participants see the current execution of their events only.
drop policy if exists "draw_executions_select_current_or_admin" on public.draw_executions;
create policy "draw_executions_select_current_or_admin"
on public.draw_executions for select
to authenticated
using (public.is_admin() or (is_current and public.is_event_member(event_id)));

drop policy if exists "draw_executions_admin_write" on public.draw_executions;
create policy "draw_executions_admin_write"
on public.draw_executions for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Assignments: a participant can only read their own giver row of the current execution.
drop policy if exists "assignments_select_own_or_admin" on public.assignments;
create policy "assignments_select_own_or_admin"
on public.assignments for select
to authenticated
using (public.is_admin() or public.can_view_assignment(execution_id, giver_member_id));

drop policy if exists "assignments_admin_write" on public.assignments;
create policy "assignments_admin_write"
on public.assignments for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Presentations: a participant can only read their own row of the current execution.
drop policy if exists "draw_presentations_select_own_or_admin" on public.draw_presentations;
create policy "draw_presentations_select_own_or_admin"
on public.draw_presentations for select
to authenticated
using (public.is_admin() or public.can_view_presentation(execution_id, participant_id));

drop policy if exists "draw_presentations_admin_write" on public.draw_presentations;
create policy "draw_presentations_admin_write"
on public.draw_presentations for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Grants (row visibility still governed by RLS)
-- ---------------------------------------------------------------------------
revoke all on public.events from anon;
revoke all on public.event_members from anon;
revoke all on public.draw_executions from anon;
revoke all on public.assignments from anon;
revoke all on public.draw_presentations from anon;

grant select on public.events to authenticated;
grant select on public.event_members to authenticated;
grant select on public.draw_executions to authenticated;
grant select on public.assignments to authenticated;
grant select on public.draw_presentations to authenticated;

grant all on public.events to service_role;
grant all on public.event_members to service_role;
grant all on public.draw_executions to service_role;
grant all on public.assignments to service_role;
grant all on public.draw_presentations to service_role;
