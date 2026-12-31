-- Undo of 2026-12-31_s881_statewide_objectives.sql: the rows it and its nightly run added, then the function and the job.
-- The flag names the batch; no other row carries it, and nothing a college prints is touched.
do $$
begin
  if to_regclass('cron.job') is not null then
    perform cron.unschedule(jobid) from cron.job where jobname = 'statewide-objectives-nightly';
  end if;
end $$;
delete from public.course_outcomes where flags @> array['statewide_template'] and source_system = 'ccn_template' and kind = 'objective';
drop function if exists public.add_statewide_objectives(integer);
