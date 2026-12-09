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
-- Without pg_cron it raises, so the runner rolls back and nothing half-applies.
--
-- Backup per docs/reference/branch_policy.md: this is a standing delete, not a one-off, so the safety net is the window
-- itself and the undo line below; no copy of the deleted text is kept (a copy would keep the personal details the
-- delete exists to drop).
do $$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise exception 'pg_cron is not enabled: enable it in Database > Extensions, then apply this file.';
  end if;
  perform cron.unschedule(jobid) from cron.job where jobname = 'sierra-chat-retention';
  perform cron.schedule('sierra-chat-retention', '17 3 * * *',
    $job$delete from public.chat_interactions where created_at < now() - interval '90 days'$job$);
  perform cron.unschedule(jobid) from cron.job where jobname = 'sierra-chat-quota-sweep';
  perform cron.schedule('sierra-chat-quota-sweep', '27 3 * * *',
    $job$delete from public.chat_quota where day < current_date - 7$job$);
end $$;
-- Undo: select cron.unschedule(jobid) from cron.job where jobname in ('sierra-chat-retention', 'sierra-chat-quota-sweep');
