-- The nightly refresh of public.outcome_statements (S881, 2026-12-30): one pg_cron job, 03:47 UTC.
--
-- Apply after 2026-12-30_s881_outcome_statements.sql. NOT for kb/migrations/.apply: cron.job belongs to supabase_admin, so the runner
-- can neither back it up nor accept the row this writes. The chat-retention jobs met the same wall on 2026-12-10 and went through the
-- connector's apply_migration (kb/migrations/2026-12-09_sierra_chat_retention.sql); this file goes the same way.
-- 03:17 and 03:27 hold those two jobs, and minutes 08 to 20 of an hour are kept clear.
-- It is safe to run twice: cron.schedule replaces a job of the same name.
-- Undo: select cron.unschedule('outcome-statements-nightly');
--
-- declared-rows: cron.job 1
select cron.schedule('outcome-statements-nightly', '47 3 * * *',
  $job$set statement_timeout = '900s'; select public.refresh_outcome_statements();$job$);
