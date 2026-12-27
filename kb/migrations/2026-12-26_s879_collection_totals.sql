-- 2026-12-26 (S879): the statewide totals of College Collections are counted in the database.
--
-- WHY. The slide deck puts each raw total beside its consolidated count (Sam, 2026-12-26). These nine figures count the statements inside each
-- course and program record, so no committed file holds them.
-- WHAT. collection_totals(): nine whole numbers in one read. The local courses in the state inventory; the learning outcome statements, the
-- course rows and colleges they come from, and how many differ by exact wording; the same four for program outcome statements.
-- WHO. The service role alone, for the live-counts job (kb/_commons_data_live.py in harvest-gap-census.yml). A page reads the published file and
-- never this function. It runs with the caller's own rights, reads and never writes, it names no person's column, and no row or name leaves it.
-- NOTHING HERE CHANGES A PERMISSION OR A ROW THAT EXISTS TODAY.
-- ROLLBACK: kb/migrations/2026-12-26_s879_collection_totals_rollback.sql

create or replace function public.collection_totals() returns json
language sql stable
  set search_path = ''
  -- The job reaches this through PostgREST, whose own limit is 8 seconds, and a read that finds the tables cold took 15 to 20 (2026-12-26).
  -- Set on the function, so it holds whatever the caller's default is.
  set statement_timeout = '120s'
as $$
  with slo as (
    select college, outcomes from public.course_outcomes where kind = 'slo'),
  slo_lines as (
    select l.line from slo cross join lateral pg_catalog.jsonb_array_elements_text(slo.outcomes) as l (line)),
  -- Lifted out of each record once: every look inside `record` unpacks the whole record again.
  held as materialized (
    select college, record -> 'program' -> 'outcomes' as outcomes from public.program_requirement_records),
  -- A case, because the planner is free to measure the length first, and measuring anything but a list is an error.
  plo as (
    select college, outcomes from held
     where case when pg_catalog.jsonb_typeof(outcomes) = 'array' then pg_catalog.jsonb_array_length(outcomes) > 0 else false end),
  plo_lines as (
    select l.line from plo cross join lateral pg_catalog.jsonb_array_elements_text(plo.outcomes) as l (line))
  select pg_catalog.json_build_object(
    'local_courses',  (select count(*) from public.chatbox_college_courses),
    'slo_statements', (select count(*) from slo_lines),
    'slo_courses',    (select count(*) from slo),
    'slo_colleges',   (select count(distinct college) from slo),
    'slo_wordings',   (select count(*) from (select 1 from slo_lines group by line) w),
    'plo_statements', (select count(*) from plo_lines),
    'plo_programs',   (select count(*) from plo),
    'plo_colleges',   (select count(distinct college) from plo),
    'plo_wordings',   (select count(*) from (select 1 from plo_lines group by line) w))
$$;
revoke all on function public.collection_totals() from public, anon, authenticated;
grant execute on function public.collection_totals() to service_role;
comment on function public.collection_totals() is
  'Nine statewide totals of College Collections, counts alone (S879). Called once by kb/_commons_data_live.py in the live-counts job.';
