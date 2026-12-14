-- Event details (Phase: admin-managed event info shown to participants).
-- One row per event. Lazy upsert: existing events work without backfill.
-- Data is informational only; it never affects draws, enrollments or results.

create table if not exists public.event_details (
  event_id uuid primary key references public.events(id) on delete cascade,
  description text,
  location_name text,
  location_address text,
  location_description text,
  location_maps_url text,
  schedule jsonb not null default '[]'::jsonb,
  children jsonb not null default '{"girls":[],"boys":[]}'::jsonb,
  football_teams jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint event_details_schedule_is_array check (jsonb_typeof(schedule) = 'array'),
  constraint event_details_children_is_object check (jsonb_typeof(children) = 'object'),
  constraint event_details_football_teams_is_array check (jsonb_typeof(football_teams) = 'array')
);

drop trigger if exists set_event_details_updated_at on public.event_details;
create trigger set_event_details_updated_at
before update on public.event_details
for each row execute function public.set_updated_at();

alter table public.event_details enable row level security;

-- Participants enrolled in the event can read its details; admins can manage.
drop policy if exists "event_details_select_member_or_admin" on public.event_details;
create policy "event_details_select_member_or_admin"
on public.event_details for select
to authenticated
using (public.is_admin() or public.is_event_member(event_id));

drop policy if exists "event_details_admin_write" on public.event_details;
create policy "event_details_admin_write"
on public.event_details for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

revoke all on public.event_details from anon;
grant select on public.event_details to authenticated;
grant all on public.event_details to service_role;
