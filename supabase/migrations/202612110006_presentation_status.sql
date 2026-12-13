-- Phase 5, step 1: the presentation state machine needs its own enum values.
--
-- The Phase 2 enum was `pending | running | revealed | failed`. Phase 5 requires
-- `pending | ready | spinning | revealed` (see docs/presentation.md):
--   - `ready`   the reveal is armed and the participant can spin their roulette
--   - `spinning` the roulette is animating (the times are persisted)
--
-- IMPORTANT: this migration must be applied **before**
-- `202612110007_presentation_state.sql` and in a transaction of its own.
--
-- `ALTER TYPE ... ADD VALUE` cannot be used inside the same transaction that
-- later references the new label ("unsafe use of new value"), so the enum is
-- changed here and the functions/constraints that use `ready` live in the next
-- migration.

-- `running` was never used by the application: the old value is renamed.
alter type public.presentation_status rename value 'running' to 'spinning';

-- The new state: the reveal is armed and waiting for the participant.
alter type public.presentation_status add value if not exists 'ready';

comment on type public.presentation_status is
  'State of an individual presentation: pending -> ready -> spinning -> revealed (failed on error).';
