-- Audit log (Phase 2, optional but recommended by the technical doc).
-- Server-side operations (service role) write entries; only admins can read them.
-- No participant/anon access. Audit history is append-only: no update/delete policies.

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint audit_log_action_not_blank check (length(btrim(action)) > 0),
  constraint audit_log_entity_type_not_blank check (length(btrim(entity_type)) > 0)
);

create index if not exists audit_log_created_at_idx on public.audit_log(created_at desc);
create index if not exists audit_log_actor_id_idx on public.audit_log(actor_id);
create index if not exists audit_log_entity_idx on public.audit_log(entity_type, entity_id);

alter table public.audit_log enable row level security;

-- Admins may read the audit trail.
drop policy if exists "audit_log_admin_read" on public.audit_log;
create policy "audit_log_admin_read"
on public.audit_log for select
to authenticated
using (public.is_admin());

-- Writes happen through the Nuxt server with the service role, which bypasses RLS.
-- Explicitly deny client-side writes (no insert/update/delete policy for authenticated).

revoke all on public.audit_log from anon;
revoke all on public.audit_log from authenticated;
grant select on public.audit_log to authenticated;
grant all on public.audit_log to service_role;
grant usage, select on sequence public.audit_log_id_seq to service_role;
