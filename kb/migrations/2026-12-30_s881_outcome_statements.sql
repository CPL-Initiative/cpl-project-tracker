-- One row for each unique outcome statement, for the two unique lists of College Collections (S881, 2026-12-30).
--
-- Why: "Unique SLOs" and "Unique PLOs" print one row for each course or program, so one statement repeats. Sam, 2026-12-30: "we will
-- list the unique slo only once, even when it's repeated at other colleges", with "the number of courses (slos) and programs (plos)".
-- The two sources hold about 378,000 statements, too many to fold on each visit, so the database folds them each night.
--
-- What: (1) public.outcome_statements, one row for each statement, with how many courses or programs use it and at how many colleges;
-- (2) refresh_outcome_statements(), which folds course_outcomes (kind slo) and program_requirement_records again and writes only what
-- changed (Sam, 2026-12-29: "A refresh writes only what changed"); (3) the first fill, below.
-- Two wordings are one statement when they differ only in case, spaces, a list mark at the head ("1.", "a)", a bullet) or end marks.
-- The row prints the spelling most courses or programs use, one vote each. A course is a college and its course code, so two outlines of one course count once.
--
-- It changes no table that exists today: no declared-rows line. The table is public text the page already reads from the two sources.
-- The nightly job is a file of its own, 2026-12-30_s881_outcome_statements_schedule.sql: cron.job belongs to supabase_admin, so the
-- runner's safety nets cannot carry the row it writes (S790 met this first). Until it is applied the table stands as filled here.
-- It is safe to run twice. Undo: the _rollback.sql beside this file.
--   file=kb/migrations/2026-12-30_s881_outcome_statements.sql
--   name=s881_outcome_statements
set local statement_timeout = '280s';

create table if not exists public.outcome_statements (
  kind          text not null check (kind in ('slo', 'plo')),
  statement_key uuid not null,
  statement     text not null,
  used_in       integer not null check (used_in > 0),
  colleges      integer not null check (colleges > 0),
  first_names   jsonb not null,
  used_ids      jsonb not null,
  sort_text     text not null generated always as (left(lower(statement), 60)) stored,
  primary key (kind, statement_key)
);
comment on table public.outcome_statements is
  'Each unique outcome statement once (S881). Derived: refresh_outcome_statements() rebuilds it each night from course_outcomes and program_requirement_records. Public read.';
comment on column public.outcome_statements.first_names is
  'The first 8 that use it, by college: [course code, course title, college], or [program title, award, college].';
comment on column public.outcome_statements.used_ids is
  'Every one that uses it, in the same order, used_in of them: a course_outcomes.id for each course, or [college, control number] for each program.';

create index if not exists outcome_statements_most_used
  on public.outcome_statements (kind, used_in desc, sort_text, statement_key);
create index if not exists outcome_statements_words
  on public.outcome_statements using gin (statement gin_trgm_ops);

alter table public.outcome_statements enable row level security;
drop policy if exists outcome_statements_read on public.outcome_statements;
create policy outcome_statements_read on public.outcome_statements for select to anon, authenticated using (true);
revoke all on public.outcome_statements from public, anon, authenticated;
grant select on public.outcome_statements to anon, authenticated, service_role;

create or replace function public.refresh_outcome_statements() returns jsonb
language plpgsql security definer
  set search_path = ''
  set work_mem = '64MB'
as $$
declare
  n_new bigint; n_changed bigint; n_gone bigint; n_slo bigint; n_plo bigint;
begin
  perform pg_catalog.pg_advisory_xact_lock(881, 20261230);
  drop table if exists pg_temp.outcome_statements_fresh;
  -- Folded apart from the live table, so its rows are held only while the differences are written.
  create temp table outcome_statements_fresh on commit drop as
  with held as materialized (   -- lifted out of each record once: every look inside `record` unpacks the whole record again
    select p.college, p.control_number, p.program_title, p.award, p.record -> 'program' -> 'outcomes' as outcomes
      from public.program_requirement_records p),
  printed as (
    select 'slo'::text as kind, c.college, c.course_code as code, c.id as newest, pg_catalog.to_jsonb(c.id) as used_id,
           pg_catalog.jsonb_build_array(c.course_code, c.course_title, c.college) as named, v.v
      from public.course_outcomes c
      cross join lateral pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(c.outcomes) = 'array' then c.outcomes else '[]' end) as v (v)
     where c.kind = 'slo'
    union all
    select 'plo', h.college, h.control_number, 0, pg_catalog.jsonb_build_array(h.college, h.control_number),
           pg_catalog.jsonb_build_array(h.program_title, h.award, h.college), v.v
      from held h
      cross join lateral pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(h.outcomes) = 'array' then h.outcomes else '[]' end) as v (v)),
  worded as (
    select kind, college, code, newest, used_id, named,
           /* wording */ pg_catalog.regexp_replace(pg_catalog.btrim(pg_catalog.regexp_replace(v #>> '{}', '\s+', ' ', 'g')), '^(\(?[0-9]{1,2}[.)]|\(?[A-Za-z][.)]|[-•·*●▪])\s+', '') as t2
      from printed),
  folded as (
    select w.*, /* folded */ pg_catalog.lower(pg_catalog.regexp_replace(t2, '[\s.;:,!]+$', '')) as fold from worded w),
  keyed as materialized (
    select kind, pg_catalog.md5(fold)::uuid as statement_key, t2, college, code, newest, used_id, named from folded where fold <> ''),
  used as (   -- one row for each course or program, the newest outline of a course speaking for it
    select distinct on (kind, statement_key, college, code) kind, statement_key, college, code, used_id, named, t2
      from keyed order by kind, statement_key, college, code, newest desc, t2),
  spelled as (   -- the spelling most courses or programs print, one vote each
    select kind, statement_key, pg_catalog.mode() within group (order by t2) as statement from used group by kind, statement_key),
  placed as (
    select u.*, pg_catalog.row_number() over (partition by kind, statement_key order by college, code) as place from used u),
  counted as (
    select kind, statement_key, count(*)::integer as used_in, count(distinct college)::integer as colleges,
           pg_catalog.jsonb_agg(named order by place) filter (where place <= 8) as first_names,
           pg_catalog.jsonb_agg(used_id order by place) as used_ids
      from placed group by kind, statement_key)
  select c.kind, c.statement_key, s.statement, c.used_in, c.colleges, c.first_names, c.used_ids
    from counted c join spelled s using (kind, statement_key);
  analyze pg_temp.outcome_statements_fresh;

  select count(*) filter (where kind = 'slo'), count(*) filter (where kind = 'plo') into n_slo, n_plo from pg_temp.outcome_statements_fresh;
  -- A source that reads empty is a fault, never news: the night's work is dropped and yesterday's rows stand.
  if (n_slo = 0 and exists (select 1 from public.outcome_statements where kind = 'slo'))
     or (n_plo = 0 and exists (select 1 from public.outcome_statements where kind = 'plo')) then
    raise exception 'refresh_outcome_statements: % course and % program statements read; nothing was changed', n_slo, n_plo;
  end if;

  delete from public.outcome_statements t
   where not exists (select 1 from pg_temp.outcome_statements_fresh f where f.kind = t.kind and f.statement_key = t.statement_key);
  get diagnostics n_gone = row_count;
  update public.outcome_statements t
     set statement = f.statement, used_in = f.used_in, colleges = f.colleges, first_names = f.first_names, used_ids = f.used_ids
    from pg_temp.outcome_statements_fresh f
   where f.kind = t.kind and f.statement_key = t.statement_key
     and (t.statement, t.used_in, t.colleges, t.first_names, t.used_ids)
         is distinct from (f.statement, f.used_in, f.colleges, f.first_names, f.used_ids);
  get diagnostics n_changed = row_count;
  insert into public.outcome_statements (kind, statement_key, statement, used_in, colleges, first_names, used_ids)
  select f.kind, f.statement_key, f.statement, f.used_in, f.colleges, f.first_names, f.used_ids
    from pg_temp.outcome_statements_fresh f
   where not exists (select 1 from public.outcome_statements t where t.kind = f.kind and t.statement_key = f.statement_key);
  get diagnostics n_new = row_count;
  return pg_catalog.jsonb_build_object('slo', n_slo, 'plo', n_plo, 'new', n_new, 'changed', n_changed, 'gone', n_gone);
end $$;
comment on function public.refresh_outcome_statements() is
  'Folds every outcome statement again and writes only what changed into outcome_statements (S881). The nightly job outcome-statements-nightly calls it.';
revoke all on function public.refresh_outcome_statements() from public, anon, authenticated;
grant execute on function public.refresh_outcome_statements() to service_role;

select public.refresh_outcome_statements();
analyze public.outcome_statements;
do $$
begin
  if not has_function_privilege('service_role', 'public.refresh_outcome_statements()', 'execute')
     or has_function_privilege('anon', 'public.refresh_outcome_statements()', 'execute')
     or has_function_privilege('authenticated', 'public.refresh_outcome_statements()', 'execute') then
    raise exception 'refresh_outcome_statements: the service role alone may run it';
  end if;
end $$;
notify pgrst, 'reload schema';
