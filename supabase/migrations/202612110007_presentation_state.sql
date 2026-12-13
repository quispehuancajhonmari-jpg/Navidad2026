-- Phase 5, step 2: the persisted presentation state machine.
--
-- Apply `202612110006_presentation_status.sql` BEFORE this file: the enum
-- values `ready` and `spinning` must exist and be committed, because this
-- migration uses them in constraints and function bodies.
--
-- What it adds:
--   1. Coherence constraints for the timestamps of a presentation
--      (pending/ready -> no times, spinning -> start + reveal, revealed -> all).
--   2. `start_presentation`: arms the reveal of the current execution
--      (pending -> ready) and moves the event from `drawn` to `active`.
--   3. `finish_presentation`: closes the event (`active` -> `finished`) and
--      refuses to do it when some participants have not revealed their result
--      yet, unless the administrator forces it (RR-09).
--
-- Both functions are `SECURITY DEFINER` and only the `service_role` may call
-- them: the application always goes through the server, never from the client.

-- ---------------------------------------------------------------------------
-- 1. Normalize legacy rows before adding the constraints
-- ---------------------------------------------------------------------------
-- A row in `spinning` without a persisted reveal time could never finish, so
-- it goes back to `pending` (the participant can spin again).
update public.draw_presentations
   set presentation_status = 'pending',
       started_at = null,
       reveal_at = null,
       completed_at = null
 where presentation_status = 'spinning'
   and (started_at is null or reveal_at is null);

-- A row in `revealed` keeps its times: the missing ones are completed with
-- the ones it already had.
update public.draw_presentations
   set started_at = coalesce(started_at, reveal_at, completed_at, now()),
       reveal_at = coalesce(reveal_at, started_at, completed_at, now()),
       completed_at = coalesce(completed_at, reveal_at, started_at, now())
 where presentation_status = 'revealed'
   and (started_at is null or reveal_at is null or completed_at is null);

-- ---------------------------------------------------------------------------
-- 2. Coherence constraints
-- ---------------------------------------------------------------------------
alter table public.draw_presentations
  drop constraint if exists draw_presentations_state_consistency;

alter table public.draw_presentations
  add constraint draw_presentations_state_consistency check (
    case presentation_status
      when 'pending' then started_at is null and reveal_at is null and completed_at is null
      when 'ready' then started_at is null and reveal_at is null and completed_at is null
      when 'spinning' then started_at is not null and reveal_at is not null and completed_at is null
      when 'revealed' then started_at is not null and reveal_at is not null and completed_at is not null
      else true
    end
  );

alter table public.draw_presentations
  drop constraint if exists draw_presentations_reveal_after_start;

alter table public.draw_presentations
  add constraint draw_presentations_reveal_after_start check (
    reveal_at is null or started_at is null or reveal_at >= started_at
  );

-- ---------------------------------------------------------------------------
-- 3. start_presentation: arm the reveal of the current execution
-- ---------------------------------------------------------------------------
drop function if exists public.start_presentation(uuid, uuid);

create or replace function public.start_presentation(
  p_event_id uuid,
  p_started_by uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event public.events%rowtype;
  v_execution public.draw_executions%rowtype;
  v_armed integer;
  v_total integer;
  v_ready integer;
  v_spinning integer;
  v_revealed integer;
  v_event_status public.events.status%type;
begin
  -- Serialize with a concurrent draw or finish of the same event.
  select * into v_event
  from public.events
  where id = p_event_id
  for update;

  if not found then
    raise exception 'event % not found', p_event_id using errcode = 'P0002';
  end if;

  if v_event.status not in ('drawn', 'active') then
    raise exception 'event status % does not allow starting the presentation', v_event.status
      using errcode = '22023';
  end if;

  select * into v_execution
  from public.draw_executions
  where event_id = p_event_id
    and is_current = true;

  if not found then
    raise exception 'event % has no current draw execution', p_event_id using errcode = '22023';
  end if;

  select count(*) into v_total
  from public.draw_presentations
  where execution_id = v_execution.id;

  if v_total = 0 then
    raise exception 'the current execution has no presentations' using errcode = '22023';
  end if;

  -- Arm the reveal: only the presentations that did not start yet.
  update public.draw_presentations
     set presentation_status = 'ready',
         started_at = null,
         reveal_at = null,
         completed_at = null
   where execution_id = v_execution.id
     and presentation_status = 'pending';

  get diagnostics v_armed = row_count;

  select
    count(*) filter (where presentation_status = 'ready'),
    count(*) filter (where presentation_status = 'spinning'),
    count(*) filter (where presentation_status = 'revealed')
  into v_ready, v_spinning, v_revealed
  from public.draw_presentations
  where execution_id = v_execution.id;

  -- The first reveal moves the event from `drawn` to `active`.
  v_event_status := v_event.status;
  if v_event_status = 'drawn' then
    update public.events set status = 'active' where id = p_event_id;
    v_event_status := 'active';
  end if;

  return jsonb_build_object(
    'execution_id', v_execution.id,
    'execution_number', v_execution.execution_number,
    'armed', v_armed,
    'total', v_total,
    'ready', v_ready,
    'spinning', v_spinning,
    'revealed', v_revealed,
    'event_status', v_event_status,
    'started_by', p_started_by
  );
end;
$$;

revoke all on function public.start_presentation(uuid, uuid) from public;
revoke all on function public.start_presentation(uuid, uuid) from anon;
revoke all on function public.start_presentation(uuid, uuid) from authenticated;
grant execute on function public.start_presentation(uuid, uuid) to service_role;

comment on function public.start_presentation(uuid, uuid) is
  'Arms the reveal of the current execution (pending -> ready) and moves the event to active.';

-- ---------------------------------------------------------------------------
-- 4. finish_presentation: close the event
-- ---------------------------------------------------------------------------
drop function if exists public.finish_presentation(uuid, boolean);

create or replace function public.finish_presentation(
  p_event_id uuid,
  p_force boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event public.events%rowtype;
  v_execution public.draw_executions%rowtype;
  v_not_revealed integer;
begin
  select * into v_event
  from public.events
  where id = p_event_id
  for update;

  if not found then
    raise exception 'event % not found', p_event_id using errcode = 'P0002';
  end if;

  if v_event.status <> 'active' then
    raise exception 'event status % does not allow finishing the presentation', v_event.status
      using errcode = '22023';
  end if;

  select * into v_execution
  from public.draw_executions
  where event_id = p_event_id
    and is_current = true;

  if not found then
    raise exception 'event % has no current draw execution', p_event_id using errcode = '22023';
  end if;

  select count(*) into v_not_revealed
  from public.draw_presentations
  where execution_id = v_execution.id
    and presentation_status <> 'revealed';

  -- RR-09: the closing of the event takes the individual reveals into account.
  if v_not_revealed > 0 and not coalesce(p_force, false) then
    raise exception '% participant(s) have not revealed their result yet', v_not_revealed
      using errcode = '22023';
  end if;

  update public.events set status = 'finished' where id = p_event_id;

  return jsonb_build_object(
    'event_id', p_event_id,
    'event_status', 'finished',
    'execution_id', v_execution.id,
    'not_revealed', v_not_revealed,
    'forced', coalesce(p_force, false)
  );
end;
$$;

revoke all on function public.finish_presentation(uuid, boolean) from public;
revoke all on function public.finish_presentation(uuid, boolean) from anon;
revoke all on function public.finish_presentation(uuid, boolean) from authenticated;
grant execute on function public.finish_presentation(uuid, boolean) to service_role;

comment on function public.finish_presentation(uuid, boolean) is
  'Closes the event (active -> finished). Refuses to close it while there are unrevealed participants unless forced.';
