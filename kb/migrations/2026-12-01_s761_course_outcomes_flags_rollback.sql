-- Rollback of 2026-12-01_s761_course_outcomes_flags.sql: the batch-delete function and the flags index dropped, and
-- the table comment back to chatbox/supabase_course_outcomes.sql's words. No row of course_outcomes changes.
--
-- The backup table course_outcomes_flag_backup stays on purpose: it holds every row the function ever removed and
-- is the undo source for that batch (each call's result carries its undo line). Restore any batch first, then, once
-- it holds no row anyone needs, a person may drop it by hand; the runner refuses a drop of a table that existed
-- before the file, so this file never drops it.
--
-- Apply: point kb/migrations/.apply here (file=kb/migrations/2026-12-01_s761_course_outcomes_flags_rollback.sql,
-- name=s761_course_outcomes_flags_rollback). It writes no row.
--
-- declared-rows: public.course_outcomes 0

drop function if exists public.course_outcomes_delete_by_flag(text, boolean);
drop index if exists public.course_outcomes_flags_gin;
comment on table public.course_outcomes is
  'Course SLOs exactly as printed, by college and course (Sam, Open Asks Sheet 70 card 3). '
  'Written only by course_outcomes_load() on the service role, insert-only; the newest read_run '
  'per college, course and kind is current (kind since S584). Public read.';
