-- The nightly run of public.add_statewide_objectives() (S881, 2026-12-31): one pg_cron job, 03:37 UTC, ten minutes before the unique lists.
--
-- Apply after 2026-12-31_s881_statewide_objectives.sql. NOT for kb/migrations/.apply: cron.job belongs to supabase_admin, so the runner can
-- neither back it up nor accept the row this writes. It goes through the connector's apply_migration, as
-- 2026-12-30_s881_outcome_statements_schedule.sql did.
-- 03:17, 03:27 and 03:47 hold the other three jobs. It is safe to run twice: a job of the same name takes the new line.
-- Undo: select cron.unschedule('statewide-objectives-nightly');
--
-- declared-rows: cron.job 1
select cron.schedule('statewide-objectives-nightly', '37 3 * * *',
  $job$set statement_timeout = '300s'; select public.add_statewide_objectives();$job$);
