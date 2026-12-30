-- Undo of 2026-12-30_s881_outcome_statements.sql and its schedule. The table is derived from course_outcomes and
-- program_requirement_records, so no source row is lost, and the page goes back to one row for each course or program by itself.
-- Through the connector's apply_migration, never kb/migrations/.apply: the runner refuses a dropped table and a write to cron.job.
do $$
begin
  if to_regclass('cron.job') is not null then
    perform cron.unschedule(jobid) from cron.job where jobname = 'outcome-statements-nightly';
  end if;
end $$;
drop function if exists public.refresh_outcome_statements();
drop table if exists public.outcome_statements;
notify pgrst, 'reload schema';
