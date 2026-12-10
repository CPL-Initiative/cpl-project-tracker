-- APPLIED 2026-12-10 17:29Z by S790 through the Supabase apply_migration tool (Sam approved the prompt), as
-- 2026_12_09_sierra_chat_retention, on COBIx's go on #4439 (17:21Z): cron.job is owned by supabase_admin, so neither
-- the runner's backup trigger nor its schedule write can run from the migration role; Sam's 7:33 AM PT rule allows a
-- connector write the runner truly cannot do. Not for kb/migrations/.apply. This file is the record of what ran.
-- Receipt (live read, 2026-12-10 17:29Z): cron.job holds exactly 2 jobs, both active:
--   1 sierra-chat-retention   '17 3 * * *'  delete from public.chat_interactions where created_at < now() - interval '90 days'
--   2 sierra-chat-quota-sweep '27 3 * * *'  delete from public.chat_quota where day < current_date - 7
-- chat_interactions then held 11,762 rows, 3,404 of them older than 90 days; the first nightly run (03:17 UTC Dec 11)
-- deletes those. Next-morning check: 0 rows older than 90 days, posted on #4439.
--
-- declared-rows: cron.job 2
--
-- Sierra chat log retention (#4439): 90 days, ruled by Sam 2026-12-09 5:31 AM PT (ruling 1: keep chat text 90 days,
-- with personal details scrubbed by the triggers on both chat_interactions and sierra_feedback).
-- Schedules two pg_cron jobs: a nightly delete of chat_interactions rows older than 90 days (03:17 UTC), and a sweep
-- of chat_quota rows older than 7 days (03:27 UTC). sierra_feedback is scrubbed by its trigger and not deleted: it is
-- deliberate review data, as COBIx's relay of the ruling on #4439 says.
--
-- NOT YET NAMED IN kb/migrations/.apply. It applies in its own PR after 2026-12-09_sierra_chat_quota_and_privacy.sql,
-- once a live read confirms pg_cron is enabled and the migration role may create the runner's backup table in the cron
-- schema: cron.schedule inserts into cron.job, which the runner's safety nets count, so the header declares those two
-- rows for the first apply. A re-apply unschedules and reschedules (four rows) and needs the header changed.
-- S789 (2026-12-10): the live read found pg_cron not installed (1.6.4 available), so this file enables it first, in the
-- same transaction: if the runner cannot back up cron.job or schedule, the whole file rolls back, the extension with it.
-- The runner backs up cron.job BEFORE this file runs, so pg_cron must already be installed: step 1 is
-- 2026-12-10_s789_enable_pg_cron.sql, applied on its own first; the create extension below is then a no-op.
-- At that read 3,324 chat_interactions rows were older than 90 days; the first nightly run deletes them.
--
-- Backup per docs/reference/branch_policy.md: this is a standing delete, not a one-off, so the safety net is the window
-- itself and the undo line below; no copy of the deleted text is kept (a copy would keep the personal details the
-- delete exists to drop).
create extension if not exists pg_cron with schema pg_catalog;
do $$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise exception 'pg_cron did not install: enable it in Database > Extensions, then apply this file.';
  end if;
  perform cron.unschedule(jobid) from cron.job where jobname = 'sierra-chat-retention';
  perform cron.schedule('sierra-chat-retention', '17 3 * * *',
    $job$delete from public.chat_interactions where created_at < now() - interval '90 days'$job$);
  perform cron.unschedule(jobid) from cron.job where jobname = 'sierra-chat-quota-sweep';
  perform cron.schedule('sierra-chat-quota-sweep', '27 3 * * *',
    $job$delete from public.chat_quota where day < current_date - 7$job$);
end $$;
-- Undo: select cron.unschedule(jobid) from cron.job where jobname in ('sierra-chat-retention', 'sierra-chat-quota-sweep');
-- (and, if no other job uses it: drop extension pg_cron;)
