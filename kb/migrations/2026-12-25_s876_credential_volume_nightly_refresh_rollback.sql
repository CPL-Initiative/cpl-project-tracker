-- Rolls back 2026-12-25_s876_credential_volume_nightly_refresh.sql: the load stops refreshing the three views, and they
-- return to the earlier definitions. Building the old exhibit list takes minutes, so the timeout is raised here.
set local statement_timeout = '900s';

create or replace function public.map_promote_custom_reports()
returns jsonb language plpgsql security definer
  set search_path = public
  -- The whole promotion is one transaction over ~800k rows plus two aggregate
  -- rebuilds; it does not fit in a 60s default. Set on the FUNCTION so it holds
  -- whatever the caller's role default is — the runner reaches this through
  -- PostgREST, which inherits the role setting, not the client's patience.
  set statement_timeout = '900s'
as $$
declare
  s_cr    bigint; s_st   bigint; s_stud bigint;
  l_cr    bigint; l_st   bigint; l_stud bigint;
  s_coll  bigint; l_coll bigint;
  sk_min  int;    sk_max int;    sk_null bigint;
  s_title bigint;
  bad     bigint; unknown_dest bigint; ungated int;
  warnings text[] := '{}';
begin
  select count(*) into s_cr   from stg_map_college_cr_unit;
  select count(*) into s_st   from stg_map_student_credit;
  select count(*) into l_cr   from map_college_cr_unit;
  select count(*) into l_st   from map_student_credit;
  select count(distinct student_key) into s_stud from stg_map_student_credit;
  select count(distinct student_key) into l_stud from map_student_credit;
  select count(distinct college_id) into s_coll from stg_map_student_credit;
  select count(distinct college_id) into l_coll from map_student_credit;

  -- G1 · staging is populated at all. An empty staging table replacing a live
  -- one is the single worst outcome available here.
  if s_cr = 0 or s_st = 0 then
    raise exception 'G1 staging is empty (cr_unit=%, student=%) — refusing to promote', s_cr, s_st;
  end if;

  -- G2/G3 · the pull is not truncated. A partial insert leaves staging short,
  -- and short-but-plausible is exactly what a row count catches and eyeballing
  -- does not. 10% is deliberately loose: the legitimate movement so far is
  -- upward (+3.07%, +10.02%), and a real drop that large deserves a human.
  if s_cr < l_cr * 0.90 then
    raise exception 'G2 cr_unit staging % is >10%% below live % — refusing to promote', s_cr, l_cr;
  end if;
  if s_st < l_st * 0.90 then
    raise exception 'G3 student staging % is >10%% below live % — refusing to promote', s_st, l_st;
  end if;

  -- G4 · the student population did not collapse. Row count and student count
  -- can move independently, so both are checked.
  if s_stud < l_stud * 0.90 then
    raise exception 'G4 distinct students % is >10%% below live % — refusing to promote', s_stud, l_stud;
  end if;

  -- G5 · THE PRIVACY TRIPWIRE, from docs/map_student_credit_reload.md. The
  -- surrogate must be dense 1..N with no nulls. A max in the millions means a
  -- MAP identifier reached the database instead of a counting surrogate.
  select min(student_key), max(student_key), count(*) filter (where student_key is null)
    into sk_min, sk_max, sk_null from stg_map_student_credit;
  if sk_null > 0 or sk_min <> 1 or sk_max <> s_stud then
    raise exception 'G5 surrogate key is not dense 1..N (min=%, max=%, distinct=%, nulls=%) — refusing to promote',
      sk_min, sk_max, s_stud, sk_null;
  end if;

  -- G6 · colleges did not vanish. One appearing is normal; several disappearing
  -- is a keying change, not a refresh.
  if s_coll < l_coll - 2 then
    raise exception 'G6 college count fell % -> % — refusing to promote', l_coll, s_coll;
  end if;

  -- ── Swap CONTENTS, never the table. Policies and grants are untouched. ──
  -- TRUNCATE, not DELETE: it is fully transactional in Postgres (it rolls back
  -- with everything else) and does not write ~800k dead tuples, which is what
  -- pushed the first attempt past a minute. It takes a stronger lock, so
  -- readers block for the length of the transaction rather than seeing the old
  -- snapshot throughout — acceptable because the run is nightly and short, and
  -- because a reader blocking briefly is better than a reader served a table
  -- mid-rewrite.
  truncate map_college_cr_unit;
  insert into map_college_cr_unit (
    college_id, source_code, exhibit_id, credit_rec, college_course,
    cpl_status_plan, catalog_year, course_type, distinct_students,
    sum_potential_credits, sum_articulated_credits, sum_applied_credits,
    sum_transcribed_credits)
  select college_id, source_code, exhibit_id, credit_rec, college_course,
    cpl_status_plan, catalog_year, course_type, distinct_students,
    sum_potential_credits, sum_articulated_credits, sum_applied_credits,
    sum_transcribed_credits
  from stg_map_college_cr_unit;

  truncate map_student_credit;
  insert into map_student_credit (
    source_row_id, student_key, college_id, exhibit_id, course_type, catalog_year,
    credit_rec, cpl_status_plan, status, cpl_plan_status, potential_credits,
    credits_in_review, applied_credits, transcribed_credits, articulated_credits,
    military_credits, non_military_credits, apprenticeship_credits)
  select source_row_id, student_key, college_id, exhibit_id, course_type, catalog_year,
    credit_rec, cpl_status_plan, status, cpl_plan_status, potential_credits,
    credits_in_review, applied_credits, transcribed_credits, articulated_credits,
    military_credits, non_military_credits, apprenticeship_credits
  from stg_map_student_credit;

  -- ── ACE exhibit titles: enrichment, so a SKIP not a BLOCK ────────────────
  -- What MOS-42A-001 actually is. Swapped only when staging has rows: an empty
  -- title pull is a bad parse or a renamed upstream column, and replacing live
  -- titles with nothing would turn that into a silent data loss. Losing today's
  -- titles is recoverable; a titleless guidance list that looks complete is not.
  select count(*) into s_title from stg_map_ace_exhibit_titles;
  if s_title > 0 then
    truncate map_ace_exhibit_titles;
    -- cpl_type_code (2026-09-30): MAP's own CPL type, the military bucket's
    -- source in rebuild_map_college_credit_sources(). NULL when absent.
    insert into map_ace_exhibit_titles (exhibit_id, title, cpl_type_code)
    select exhibit_id, title, cpl_type_code from stg_map_ace_exhibit_titles;
  else
    warnings := warnings || 'no ACE exhibit titles in staging - live titles left untouched; the Cx guidance list will show blanks where a title is missing'::text;
  end if;

  -- ── Rebuild the published aggregates in the SAME transaction ─────────────
  perform rebuild_map_college_goal2();
  perform rebuild_map_college_credit_summary();
  -- Where the applied and transcribed credit comes from: the military split and
  -- the exhibits behind it (sheet 2026-09-30-sierra-credit-source items 4 and
  -- 5). After the title swap, for MAP's CPL type code, and after the summary,
  -- whose totals its breakdowns add up to. It raises on its own suppression
  -- property, which rolls this whole promotion back.
  perform rebuild_map_college_credit_sources();
  -- The Customer Success clean-up list. Rebuilt here rather than on its own
  -- schedule so it can never describe a different day's data from the tables it
  -- is derived from — a worklist that disagrees with the dashboard costs more
  -- trust than one that is a few hours old.
  perform rebuild_map_cleanup_worklist();
  -- The follow-up detail behind clean-up priority 2, at the grain a college can
  -- search on. Same transaction, same reason: a follow-up list that describes a
  -- different day from the worklist above it is worse than no list.
  perform rebuild_map_transcribed_gap();
  -- The Credit-by-Exam guidance list. Depends on BOTH the swap above (for the
  -- exhibit titles) and map_college_cr_unit (for what peers named), so it must
  -- rebuild after both and inside the same transaction.
  perform rebuild_map_cx_exhibit_guidance();

  -- G7 · THE SUPPRESSION PROPERTY. Blocking, and the most important gate here:
  -- one hidden cell alongside a visible sibling is recoverable by subtraction,
  -- so this is a disclosure, not an inconvenience. Tests the PROPERTY, not the
  -- flag — checking `suppressed = true` would pass on a broken implementation.
  select count(*) into bad from (
    select college_id
    from map_college_goal2
    group by college_id
    having count(*) filter (where suppressed) = 1
       and count(*) filter (where not suppressed) > 0) x;
  if bad > 0 then
    raise exception 'G7 % college(s) have exactly one suppressed cell beside a visible sibling — the hidden cell is recoverable by subtraction. REFUSING to publish', bad;
  end if;

  -- G8 · a suppressed cell must carry no numbers at all.
  select count(*) into bad from map_college_goal2
   where suppressed and (students is not null or rows_n is not null);
  if bad > 0 then
    raise exception 'G8 % suppressed cell(s) still carry students/rows_n — REFUSING to publish', bad;
  end if;

  -- G9 · every team-facing table rebuilt above is DROP/CREATEd, so its policy is
  -- re-declared each night and a mistake would be SILENT: the table would simply
  -- be readable, and nothing about a readable table looks wrong. Checked as a
  -- LIST rather than one name, so adding a rebuild without gating it fails here
  -- instead of shipping quietly.
  select count(*) into ungated from (values
      ('map_cleanup_worklist'),('map_transcribed_gap'),
      ('map_college_credit_bucket'),('map_college_exhibit_credit')) t(name)
   where not exists (
     select 1 from pg_policies p
      where p.schemaname = 'public' and p.tablename = t.name
        and p.qual = '(is_allowed_reviewer() OR team_pass_ok())');
  if ungated > 0 then
    raise exception 'G9 % rebuilt table(s) lost the team-phrase gate - REFUSING to publish', ungated;
  end if;

  -- WARN (never block) · a course_type MAP has newly invented. UNKNOWN exists
  -- so it stays countable; freezing every figure in the system over one
  -- mis-bucketed cell is the worse failure.
  select coalesce(sum(rows_n), 0) into unknown_dest
    from map_college_goal2 where dest = 'UNKNOWN';
  if unknown_dest > 0 then
    warnings := warnings || format('%s row(s) landed in goal2 dest=UNKNOWN — a new course_type value; extend the vocabulary in rebuild_map_college_goal2()', unknown_dest);
  end if;
  if s_cr < l_cr then
    warnings := warnings || format('cr_unit shrank %s -> %s; expected cause is the catalog-year roll-forward, confirm if large', l_cr, s_cr);
  end if;

  insert into map_data_loads (table_name, source_rows, loaded_rows, reconciled, note)
  values ('map_custom_report_promote', s_cr + s_st, s_cr + s_st, true,
          format('promoted cr_unit %s and student %s (%s students) from staging; aggregates, cleanup worklist and transcribed gap rebuilt',
                 s_cr, s_st, s_stud));

  return jsonb_build_object(
    'promoted', true,
    'cr_unit',  jsonb_build_object('was', l_cr,   'now', s_cr),
    'student',  jsonb_build_object('was', l_st,   'now', s_st),
    'students', jsonb_build_object('was', l_stud, 'now', s_stud),
    'cleanup_items', (select count(*) from map_cleanup_worklist),
    'transcribed_gap_rows', (select count(*) from map_transcribed_gap),
    'warnings', to_jsonb(warnings));
end $$;
revoke all on function public.map_promote_custom_reports() from public, anon, authenticated;
grant execute on function public.map_promote_custom_reports() to service_role;
drop function if exists public.refresh_map_credential_volume();

-- ── Layer 1: exhibit_id -> canonical credential ─────────────────────────────
drop materialized view if exists public.map_exhibit_credential cascade;

create materialized view public.map_exhibit_credential as
with pairs as (
  select x.exhibit_id,
         c.unified_title,
         max(case when lower(btrim(x.exhibit_title)) = lower(btrim(c.unified_title))
                  then 1 else 0 end) as exact_title,
         max(c.n_articulation_lines)  as n_lines
  from public.chatbox_exhibits x
  join public.chatbox_credentials c
    on lower(btrim(x.exhibit_title)) = lower(btrim(c.unified_title))
    or exists (select 1 from unnest(c.raw_variants) v
               where lower(btrim(v)) = lower(btrim(x.exhibit_title)))
  where x.exhibit_id is not null and btrim(x.exhibit_id) <> ''
  group by 1, 2
),
ranked as (
  select p.*, count(*) over (partition by p.exhibit_id) as n_candidates from pairs p
)
-- Deterministic: an exact title beats a variant, then the better-articulated
-- credential, then alphabetical. `ambiguous` keeps the 13 near-duplicate
-- catalogue pairs ("AP Physics 1" vs "AP Physics 1: Algebra-Based") VISIBLE.
select distinct on (exhibit_id)
       exhibit_id, unified_title, (n_candidates > 1) as ambiguous
from ranked
order by exhibit_id, exact_title desc, n_lines desc, unified_title;

create unique index map_exhibit_credential_pk on public.map_exhibit_credential (exhibit_id);
create index map_exhibit_credential_title on public.map_exhibit_credential (unified_title);

-- ── Layer 2a: per (credential x college) ────────────────────────────────────
--
-- ⚠️ COMPLEMENTARY SUPPRESSION IS LOAD-BEARING (ADR decision 5). Suppressing
-- the row was necessary and NOT sufficient. This view publishes the per-college
-- components of a statewide total that layer 2b also publishes, and units SUM —
-- so where exactly ONE college cell was hidden, the residual
--     statewide_units - sum(published sibling units)
-- WAS that college's figure, exactly. Measured on the first cut, before the fix:
--     AP Chemistry            755.00 - 695.00 = 60.00   (1 hidden cell of 3)
--     AP Calculus BC          588.00 - 540.00 = 48.00
--     AP 2-D Art and Design    66.00 -  42.00 = 24.00
-- Twelve-plus credentials were in that shape. Hiding one cell of a set that sums
-- to a published total hides nothing.
--
-- Fix: within a credential, if only ONE cell would be suppressed, suppress the
-- SMALLEST published cell alongside it, so two unknowns share the residual and
-- no single college is pinned. Smallest = cheapest real information to lose.
-- Cost measured: 16 complement cells (139 -> 123 published of 543).
-- Standing assertion: `suppressed_cells = 1` must return ZERO rows.
drop materialized view if exists public.map_credential_student_rollup cascade;

create materialized view public.map_credential_student_rollup as
with grain as (
  select k.unified_title, m.college_id,
         count(distinct m.student_key) as students,
         sum(m.potential_credits)      as potential_units,
         sum(m.applied_credits)        as applied_units,
         sum(m.transcribed_credits)    as transcribed_units,
         sum(m.articulated_credits)    as articulated_units,
         sum(m.apprenticeship_credits) as apprenticeship_units,
         count(*) filter (where m.cpl_status_plan = 'Needs Action') as rows_needs_action,
         count(*)                      as rows_total
  from public.map_student_credit m
  join public.map_exhibit_credential k on k.exhibit_id = m.exhibit_id
  group by 1, 2
), flagged as (
  select g.*,
         (g.students < 10) as base_supp,
         count(*) filter (where g.students < 10)
           over (partition by g.unified_title) as n_supp,
         row_number() over (
           partition by g.unified_title, (g.students < 10)
           order by g.students, g.college_id) as rn_in_band
  from grain g
), pub as (
  select f.*,
         (f.base_supp
          or (f.n_supp = 1 and not f.base_supp and f.rn_in_band = 1)) as supp
  from flagged f
)
select p.unified_title, p.college_id, col.college_name,
       c.cpl_types, c.statewide, c.discipline,
       p.supp                                                        as students_suppressed,
       (p.supp and not p.base_supp)                                  as suppressed_as_complement,
       case when not p.supp then p.students end                      as students,
       case when not p.supp then round(p.potential_units,2) end      as potential_units,
       case when not p.supp then round(p.applied_units,2) end        as applied_units,
       case when not p.supp then round(p.transcribed_units,2) end    as transcribed_units,
       case when not p.supp then round(p.articulated_units,2) end    as articulated_units,
       case when not p.supp then round(p.apprenticeship_units,2) end as apprenticeship_units,
       case when not p.supp then p.rows_needs_action end             as rows_needs_action,
       case when not p.supp then p.rows_total end                    as rows_total
from pub p
left join public.chatbox_credentials c on c.unified_title = p.unified_title
left join public.map_colleges col on col.college_id = p.college_id;

create unique index map_credential_student_rollup_pk
  on public.map_credential_student_rollup (unified_title, college_id);
create index map_credential_student_rollup_college
  on public.map_credential_student_rollup (college_id);

-- ── Layer 2b: statewide per credential ──────────────────────────────────────
-- Students counted from the GRAIN, never summed from 2a: one student can hold
-- recommendations at more than one college and would be double-counted.
drop materialized view if exists public.map_credential_volume cascade;

create materialized view public.map_credential_volume as
with grain as (
  select k.unified_title,
         count(distinct m.student_key) as students,
         count(distinct m.college_id)  as colleges_with_data,
         sum(m.potential_credits)      as potential_units,
         sum(m.applied_credits)        as applied_units,
         sum(m.transcribed_credits)    as transcribed_units,
         sum(m.articulated_credits)    as articulated_units,
         count(*) filter (where m.cpl_status_plan = 'Needs Action') as rows_needs_action,
         count(*)                      as rows_total
  from public.map_student_credit m
  join public.map_exhibit_credential k on k.exhibit_id = m.exhibit_id
  group by 1
), pub as (
  select g.*, (g.students < 10) as supp from grain g
)
select c.unified_title, c.issuer, c.statewide, c.ccc_rec, c.discipline, c.cpl_types,
       cardinality(c.adopter_colleges)::integer   as colleges_adopted,
       cardinality(c.potential_colleges)::integer as colleges_potential,
       coalesce(p.colleges_with_data, 0)          as colleges_with_student_data,
       (p.unified_title is null)                  as no_student_data,
       coalesce(p.supp, false)                    as students_suppressed,
       case when not coalesce(p.supp, true) then p.students end                  as students,
       case when not coalesce(p.supp, true) then round(p.potential_units,2) end  as potential_units,
       case when not coalesce(p.supp, true) then round(p.applied_units,2) end    as applied_units,
       case when not coalesce(p.supp, true) then round(p.transcribed_units,2) end as transcribed_units,
       case when not coalesce(p.supp, true) then round(p.articulated_units,2) end as articulated_units,
       case when not coalesce(p.supp, true) then p.rows_needs_action end         as rows_needs_action,
       case when not coalesce(p.supp, true) then p.rows_total end                as rows_total
from public.chatbox_credentials c
left join pub p on p.unified_title = c.unified_title;

create unique index map_credential_volume_pk on public.map_credential_volume (unified_title);
create index map_credential_volume_students on public.map_credential_volume (students desc nulls last);

-- ── Grants: the MV cannot carry RLS, so the grant is the access control ─────
revoke all on public.map_exhibit_credential          from anon, authenticated;
revoke all on public.map_credential_student_rollup   from anon, authenticated;
revoke all on public.map_credential_volume           from anon, authenticated;
grant select on public.map_exhibit_credential        to anon, authenticated, service_role;
grant select on public.map_credential_student_rollup to anon, authenticated, service_role;
grant select on public.map_credential_volume         to anon, authenticated, service_role;

