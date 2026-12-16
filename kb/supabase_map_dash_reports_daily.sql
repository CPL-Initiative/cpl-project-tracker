-- The two MAP Custom Reports the dash tables read, stored nightly, and the
-- per-college snapshot the dash tables point at.
--
-- Dash source fix 2 of 2 (Sam's rulings, 2026-12-06, 8:06 to 8:09 AM PT,
-- relayed by COBIx). The MAP dashboard feed's applied and transcribed units
-- already equal View_CreditDistributionByCollege_APIDataset (statewide applied
-- 295,093.2 and transcribed 88,941.65 on 2026-12-06), and
-- View_StudentAggregatedValues_APIDataset matches the same totals once
-- potential-student units are included. Both reports arrive in the nightly
-- CustomReport pull and were thrown away. This file keeps them.
--
--   map_credit_distribution_daily   Credit Distribution, one row per college
--                                   per load_date; college_id 0 is the
--                                   statewide sum. Upserted on
--                                   (load_date, college_id).
--   stg_map_student_aggregated_values / map_student_aggregated_values
--                                   Student Aggregated Values at the view's own
--                                   grain (a student may hold several rows; they
--                                   are never collapsed). student_key is the
--                                   dense surrogate map_student_credit uses,
--                                   derived from MAP Internal StudentID in the
--                                   pull and then discarded. No names, no
--                                   StudentID, no birth dates. One load at rest,
--                                   promoted from staging in one transaction.
--   map_dash_student_totals_daily   One row per college per load_date
--                                   (college_id 0 statewide): students under the
--                                   JST-everywhere rule, Credit Distribution's
--                                   applied and transcribed units, and the
--                                   default-credit columns, kept apart.
--   map_feed_vs_report_daily        A view: the feed (fix 1's
--                                   map_dashboard_feed_daily) beside the reports,
--                                   joined on (date, college_id).
--
-- THE STUDENT RULE (Sam, 2026-12-06, 8:08 AM PT): every student with an
-- uploaded JST counts at every college, whether or not the college has set up
-- default credit and whether or not any units are applied; a student without a
-- JST counts when they hold applied or eligible credit. "Applied credits > 0"
-- is never the rule.
--
-- DEFAULT CREDIT (item 4): only where the college has a setup, in its own
-- column. "Set up" is a proxy read from map_student_credit (exhibit_id
-- 'Default Credit' or a 'Credit for Basic Military Service-*' course type);
-- there is no college-settings field in the pull yet. default_credit_units is
-- 0 at not_set_up and unknown colleges, and never written into funding
-- measures or into Credit Distribution.
--
-- The loader (kb/_sync_map_dash_reports.py, called from
-- kb/_sync_map_custom_reports.py in map-custom-report-load.yml) reuses the JSON
-- that workflow already fetched: no second getReport call. Until this file is
-- applied the loader logs "not in the database" and skips; the MAP load is
-- never failed by it.
--
-- Drill-down sums from map_student_credit (one row per student and credit
-- recommendation) do not add to these headline totals.
--
-- Access: reviewer-only, the map_student_credit gate
-- (docs/map_student_credit_reload.md, SQL 6), as fix 1's table: RLS on, one
-- SELECT policy for authenticated through is_allowed_reviewer(), no write
-- policy, nothing to anon. The service key writes. Staging has no policy and
-- no API-role grant.
--
-- Apply AFTER kb/supabase_map_dashboard_feed_daily.sql: the view joins it. If
-- that table is absent the view is created with the feed columns null, and
-- re-running this file once it exists adds them. Applied the way the other
-- kb/supabase_*.sql files are, through COBIx; not by the session that wrote it.
-- Re-runnable.

-- ── 1 · Credit Distribution, per college per night ─────────────────────────
create table if not exists public.map_credit_distribution_daily (
  load_date             date        not null,
  college_id            int         not null,
  college               text,
  students_awarded      numeric,
  applied_credits       numeric,
  eligible_credits      numeric,
  transcribed_credits   numeric,
  area_credits          numeric,
  course_credits        numeric,
  elective_credits      numeric,
  default_area_credits  numeric,
  loaded_at             timestamptz not null default now(),
  primary key (load_date, college_id)
);

comment on table public.map_credit_distribution_daily is
  'MAP View_CreditDistributionByCollege_APIDataset, one row per college per load_date as received (college_id 0 = the statewide sum). Written nightly by kb/_sync_map_dash_reports.py. Reviewer-only read.';

alter table public.map_credit_distribution_daily enable row level security;
drop policy if exists map_credit_distribution_daily_read on public.map_credit_distribution_daily;
create policy map_credit_distribution_daily_read
  on public.map_credit_distribution_daily for select
  to authenticated
  using (public.is_allowed_reviewer());
revoke all on public.map_credit_distribution_daily from public, anon, authenticated;
grant select on public.map_credit_distribution_daily to authenticated;
grant select, insert, update, delete on public.map_credit_distribution_daily to service_role;

-- ── 2 · Student Aggregated Values: staging, live, promotion ────────────────
-- The view's own grain: a student may hold more than one row (catalog year,
-- CPL mode, CPL type). Stored as received; never collapsed.
create table if not exists public.stg_map_student_aggregated_values (
  load_date               date    not null,
  source_row_id           bigint  not null,
  student_key             int,
  college_id              int,
  college                 text,
  catalog_year            text,
  applied_credits         numeric,
  eligible_credits        numeric,
  transcribed_credits     numeric,
  military_credits        numeric,
  non_military_credits    numeric,
  apprenticeship_credits  numeric,
  cpl_mode                text,
  cpl_type                text,
  test_student            boolean,
  potential_student       boolean,
  uploaded_date           timestamp,
  last_updated            timestamp,
  counselor_verified      boolean
);

create table if not exists public.map_student_aggregated_values (
  load_date               date    not null,
  source_row_id           bigint  not null,
  student_key             int     not null,
  college_id              int,
  college                 text,
  catalog_year            text,
  applied_credits         numeric,
  eligible_credits        numeric,
  transcribed_credits     numeric,
  military_credits        numeric,
  non_military_credits    numeric,
  apprenticeship_credits  numeric,
  cpl_mode                text,
  cpl_type                text,
  test_student            boolean,
  potential_student       boolean,
  uploaded_date           timestamp,
  last_updated            timestamp,
  counselor_verified      boolean,
  primary key (load_date, source_row_id)
);

comment on table public.map_student_aggregated_values is
  'MAP View_StudentAggregatedValues_APIDataset at its own grain, one load at rest. student_key is a dense surrogate derived in the pull (MAP Internal StudentID is discarded); no names, StudentID or birth dates. Promoted from staging by map_promote_student_aggregated_values(). Reviewer-only read.';
comment on column public.map_student_aggregated_values.student_key is
  'Dense 1..N over this table''s own pull only. It shares the key function with map_student_credit, not the key values: map_student_credit.student_key numbers a different pull, so the two never name the same student. Never join them.';

-- Staging: no RLS policy and no API-role grant; only the service key sees it.
revoke all on public.stg_map_student_aggregated_values from public, anon, authenticated;
grant select, insert, update, delete on public.stg_map_student_aggregated_values to service_role;

alter table public.map_student_aggregated_values enable row level security;
drop policy if exists map_student_aggregated_values_read on public.map_student_aggregated_values;
create policy map_student_aggregated_values_read
  on public.map_student_aggregated_values for select
  to authenticated
  using (public.is_allowed_reviewer());
revoke all on public.map_student_aggregated_values from public, anon, authenticated;
grant select on public.map_student_aggregated_values to authenticated;
grant select, insert, update, delete on public.map_student_aggregated_values to service_role;

-- Empties staging server-side with TRUNCATE (the map_clear_custom_report_staging
-- lesson: a mass DELETE timed out). No argument: the table is named here.
create or replace function public.map_clear_student_aggregated_staging()
returns jsonb language plpgsql security definer
  set search_path = public
  set statement_timeout = '120s'
as $$
declare was bigint;
begin
  select count(*) into was from stg_map_student_aggregated_values;
  truncate table stg_map_student_aggregated_values;
  return jsonb_build_object('was', was);
end $$;

-- Staging to live in ONE transaction, gated the way map_promote_custom_reports()
-- is. Every gate raises, which rolls the whole call back: live is fully old or
-- fully new.
--   A1 staging is not empty.
--   A2 staging holds exactly the rows the loader sent (p_expected), and, when
--      MAP's dataCount is given, exactly that many: a short or padded pull.
--   A3 every staging row carries this load_date.
--   A4/A5 rows and distinct students are not >10% below live (a truncated pull).
--   A6 the surrogate is dense 1..N with no nulls: a MAP identifier never lands.
create or replace function public.map_promote_student_aggregated_values(
  p_load_date date, p_expected bigint, p_data_count bigint default null)
returns jsonb language plpgsql security definer
  set search_path = public
  set statement_timeout = '600s'
as $$
declare
  s_rows bigint; l_rows bigint; s_stud bigint; l_stud bigint;
  sk_min int; sk_max int; sk_null bigint; other_dates bigint;
begin
  select count(*), count(distinct student_key) into s_rows, s_stud from stg_map_student_aggregated_values;
  select count(*), count(distinct student_key) into l_rows, l_stud from map_student_aggregated_values;

  if s_rows = 0 then
    raise exception 'A1 student aggregated staging is empty - refusing to promote';
  end if;
  if s_rows <> p_expected then
    raise exception 'A2 staging holds % rows; the loader sent % - refusing to promote', s_rows, p_expected;
  end if;
  if p_data_count is not null and s_rows <> p_data_count then
    raise exception 'A2 staging holds % rows; MAP dataCount is % (a short or padded pull) - refusing to promote',
      s_rows, p_data_count;
  end if;
  select count(*) into other_dates from stg_map_student_aggregated_values
   where load_date is distinct from p_load_date;
  if other_dates > 0 then
    raise exception 'A3 % staging row(s) do not carry load_date % - refusing to promote', other_dates, p_load_date;
  end if;
  if s_rows < l_rows * 0.90 then
    raise exception 'A4 staging % rows is >10%% below live % - refusing to promote', s_rows, l_rows;
  end if;
  if s_stud < l_stud * 0.90 then
    raise exception 'A5 distinct students % is >10%% below live % - refusing to promote', s_stud, l_stud;
  end if;
  select min(student_key), max(student_key), count(*) filter (where student_key is null)
    into sk_min, sk_max, sk_null from stg_map_student_aggregated_values;
  if sk_null > 0 or sk_min <> 1 or sk_max <> s_stud then
    raise exception 'A6 surrogate key is not dense 1..N (min=%, max=%, distinct=%, nulls=%) - refusing to promote',
      sk_min, sk_max, s_stud, sk_null;
  end if;

  truncate map_student_aggregated_values;
  insert into map_student_aggregated_values (
    load_date, source_row_id, student_key, college_id, college, catalog_year,
    applied_credits, eligible_credits, transcribed_credits, military_credits,
    non_military_credits, apprenticeship_credits, cpl_mode, cpl_type,
    test_student, potential_student, uploaded_date, last_updated, counselor_verified)
  select load_date, source_row_id, student_key, college_id, college, catalog_year,
    applied_credits, eligible_credits, transcribed_credits, military_credits,
    non_military_credits, apprenticeship_credits, cpl_mode, cpl_type,
    test_student, potential_student, uploaded_date, last_updated, counselor_verified
  from stg_map_student_aggregated_values;

  insert into map_data_loads (table_name, source_rows, loaded_rows, reconciled, note)
  values ('map_student_aggregated_values', s_rows, s_rows, true,
          format('promoted %s rows (%s students) for load_date %s', s_rows, s_stud, p_load_date));

  return jsonb_build_object('promoted', true, 'load_date', p_load_date,
    'rows', jsonb_build_object('was', l_rows, 'now', s_rows),
    'students', jsonb_build_object('was', l_stud, 'now', s_stud));
end $$;

revoke all on function public.map_clear_student_aggregated_staging() from public, anon, authenticated;
revoke all on function public.map_promote_student_aggregated_values(date, bigint, bigint) from public, anon, authenticated;
grant execute on function public.map_clear_student_aggregated_staging() to service_role;
grant execute on function public.map_promote_student_aggregated_values(date, bigint, bigint) to service_role;

-- ── 3 · The dash snapshot ──────────────────────────────────────────────────
-- students            the JST-everywhere rule, test students out, potential
--                     students in (students_potential says how many)
-- applied_units, transcribed_units, students_awarded
--                     Credit Distribution, the feed's own figures
-- sav_applied_units, sav_transcribed_units
--                     Student Aggregated Values, potential included, test out:
--                     the cross-check, never the headline
-- default_credit_*    item 4, apart from applied_units so the addition shows
-- no_default_credit   JST > 0, status known, nothing applied on the Default
--                     Credit / BMS rows and default_credit_units 0
create table if not exists public.map_dash_student_totals_daily (
  load_date                       date not null,
  college_id                      int  not null,
  college                         text,
  students                        int,
  students_potential              int,
  jst_students                    int,
  non_jst_credit_students         int,
  students_awarded                numeric,
  applied_units                   numeric,
  transcribed_units               numeric,
  eligible_units                  numeric,
  sav_applied_units               numeric,
  sav_transcribed_units           numeric,
  default_credit_status           text check (default_credit_status in ('set_up', 'not_set_up', 'unknown')),
  default_spec_units              numeric,
  default_spec_area               numeric,
  default_spec_course             numeric,
  default_spec_elective           numeric,
  default_credit_detail           jsonb,   -- [{name, units, kind}]: the default by MAP's titles (S821 migration)
  default_credit_students_applied int,
  default_credit_applied_units    numeric,
  default_credit_units            numeric,
  no_default_credit               boolean,
  loaded_at                       timestamptz not null default now(),
  primary key (load_date, college_id)
);

comment on table public.map_dash_student_totals_daily is
  'The dash tables'' source, one row per college per load_date (college_id 0 = statewide). students: every JST student at every college, plus non-JST students with applied or eligible credit (Sam, 2026-12-06). applied/transcribed units: Credit Distribution. default_credit_units: only at colleges with a default-credit setup (a proxy from map_student_credit), in its own column. Drill-down sums from map_student_credit do not add to these totals. Reviewer-only read.';

alter table public.map_dash_student_totals_daily enable row level security;
drop policy if exists map_dash_student_totals_daily_read on public.map_dash_student_totals_daily;
create policy map_dash_student_totals_daily_read
  on public.map_dash_student_totals_daily for select
  to authenticated
  using (public.is_allowed_reviewer());
revoke all on public.map_dash_student_totals_daily from public, anon, authenticated;
grant select on public.map_dash_student_totals_daily to authenticated;
grant select, insert, update, delete on public.map_dash_student_totals_daily to service_role;

-- ── 4 · Feed beside the reports ────────────────────────────────────────────
-- security_invoker, so a reader sees only what the reviewer policies above and
-- on map_dashboard_feed_daily let them see.
do $do$
declare feed_cols text; feed_join text;
begin
  if to_regclass('public.map_dashboard_feed_daily') is not null then
    feed_cols := 'f.students as feed_students, f.units as feed_units, f.transcribed_units as feed_transcribed_units,
      f.military_students as feed_military_students, f.non_military_students as feed_non_military_students,
      f.apprentice_students as feed_apprentice_students, f.military_credits as feed_military_credits,
      f.non_military_credits as feed_non_military_credits, f.apprenticeship_credits as feed_apprenticeship_credits,
      f.transcribed_military_units as feed_transcribed_military_units,
      f.transcribed_non_military_units as feed_transcribed_non_military_units,
      f.transcribed_apprenticeship_units as feed_transcribed_apprenticeship_units,
      s.applied_units - f.units as applied_gap, s.transcribed_units - f.transcribed_units as transcribed_gap,
      s.students - f.students as students_gap';
    feed_join := 'full join public.map_dashboard_feed_daily f on f.feed_date = s.load_date and f.college_id = s.college_id';
  else
    feed_cols := 'null::numeric as feed_students, null::numeric as feed_units, null::numeric as feed_transcribed_units,
      null::numeric as feed_military_students, null::numeric as feed_non_military_students,
      null::numeric as feed_apprentice_students, null::numeric as feed_military_credits,
      null::numeric as feed_non_military_credits, null::numeric as feed_apprenticeship_credits,
      null::numeric as feed_transcribed_military_units, null::numeric as feed_transcribed_non_military_units,
      null::numeric as feed_transcribed_apprenticeship_units,
      null::numeric as applied_gap, null::numeric as transcribed_gap, null::numeric as students_gap';
    feed_join := '';
  end if;
  execute 'drop view if exists public.map_feed_vs_report_daily';
  execute format($v$
    create view public.map_feed_vs_report_daily with (security_invoker = true) as
    select coalesce(s.load_date, %s) as day,
           coalesce(s.college_id, %s) as college_id,
           %s as college,
           %s,
           s.students_awarded, s.applied_units, s.transcribed_units,
           s.students, s.jst_students, s.default_credit_status,
           s.default_credit_units, s.no_default_credit
      from public.map_dash_student_totals_daily s %s$v$,
    case when feed_join = '' then 'null::date' else 'f.feed_date' end,
    case when feed_join = '' then 'null::int' else 'f.college_id' end,
    case when feed_join = '' then 's.college' else 'coalesce(s.college, f.college)' end,
    feed_cols, feed_join);
  execute $c$comment on view public.map_feed_vs_report_daily is
    'The MAP dashboard feed (map_dashboard_feed_daily) beside Credit Distribution and the dash snapshot, joined on (date, college_id). A gap is logged, never a failed load. Reviewer-only through the tables it reads.'$c$;
  execute 'revoke all on public.map_feed_vs_report_daily from public, anon, authenticated';
  execute 'grant select on public.map_feed_vs_report_daily to authenticated, service_role';
end $do$;
