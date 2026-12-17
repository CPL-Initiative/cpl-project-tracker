-- The five-star system's doors, per college (S824, 2026-12-17).
--
-- Sam, 2026-12-16 (cpl_memory r-stars-cut-scores-team-only-sam-2026-12-16): star four is credit offered through any
-- four of five doors (CLEP 20+ exams; journeyworker card or license 3+; noncredit, adult school or high school 5+;
-- industry certifications 25+; apprenticeship 10+), AP and IB left out. Star five is star four plus credit transcribed
-- through two or more doors, at least 100 units. Team only: the College Activity table, never a public page.
--
-- How each door is read (session decisions, his to revise; cpl_memory proc-college-star-doors-s824):
--   clep     distinct CLEP exams among the college's MAP exhibits: the title with "CLEP", "Exam", "Level", the score
--            wording after "(" or " - " and an "Area ..." tail taken off, so one exam entered three ways counts once
--            (Pierce: 63 exhibits, 35 exams).
--   license  distinct credentials the college adopted whose curated issuer licenses (a state board, bureau or
--            licensing department, the FAA, the FCC, a building department), or an apprenticeship body's credential
--            titled journeyworker or journeyman. Apprenticeship coursework stays on the apprenticeship door
--            (American River's 125 carpentry courses). No curated license flag exists yet; the issuer stands in.
--   nc_hs    exhibits whose MAP learning mode is H (high school) or N (noncredit, community and contract education).
--   ic       Industry Certification exhibits in any other mode.
--   appr     exhibits whose MAP learning mode is A (apprenticeship and work-based learning).
-- A CLEP exhibit counts only as CLEP; then A, then H or N, then industry certification, so no exhibit opens two doors.
-- Transcribed units by door: map_college_exhibit_credit, single exhibits only (no rollups), matched to the exhibit
-- at the same college, a transcribed figure the table withholds (fewer than 10 students) left out.
--
-- Read-only. Returns aggregates per college, no student rows. Closed to public, anon and authenticated; the nightly
-- dashboard build reads it with the service key (excel_to_dashboard.py). No table is written.
-- Governance: a read-only function over tables the dash already reads; no new write surface.
--
-- Apply: point kb/migrations/.apply here (supabase-migrate.yml), after the PR merges:
--   file=kb/migrations/2026-12-17_s824_college_star_doors.sql
--   name=s824_college_star_doors
-- Rollback: kb/migrations/2026-12-17_s824_college_star_doors_rollback.sql (drops the function).

create or replace function public.map_college_star_doors()
returns table (
  college text, college_id text,
  clep_exams int, license_creds int, nc_hs_exhibits int, ic_exhibits int, appr_exhibits int,
  doors_open int,
  clep_tx numeric, license_tx numeric, nc_hs_tx numeric, ic_tx numeric, appr_tx numeric,
  doors_transcribed int, transcribed_units numeric
)
language sql stable security definer set search_path = public as $$
  with ids as (
    select distinct on (college) college, college_id::text as college_id
    from public.map_student_aggregated_values where college is not null and college_id is not null
    order by college, college_id
  ),
  lic as (
    select unnest(adopter_colleges) as college, unified_title
    from public.chatbox_credentials
    where (issuer ~* '(department of real estate|vocational nursing|bureau of automotive|department of public health|water resources control|department of industrial relations|air resources board|real estate appraisers|dental (hygiene |assisting )?board|barbering and cosmetology|board of pharmacy|motor vehicles|federal aviation|federal communications|department of building and safety|pesticide regulation|department of insurance)'
           or (issuer ~* '(apprentice|carpenters training)' and unified_title ~* 'journey'))
      and issuer !~* 'peace officer standards'
  ),
  licc as (select college, count(distinct unified_title)::int as n from lic group by 1),
  e as (
    select college, exhibit_id,
      case when exhibit_title ~* '\mclep\M' then
        trim(regexp_replace(regexp_replace(regexp_replace(lower(exhibit_title),
          '\s+(-|–)\s+.*$|\(.*$|\s+area\s.*$', ''), '\m(clep|exam|level)\M|[,.:]', '', 'g'), '\s+', ' ', 'g')) end as exam,
      case when exhibit_title ~* '\mclep\M' then 'clep'
           when learning_mode like '%(A)' then 'appr'
           when learning_mode like '%(H)' or learning_mode like '%(N)' then 'nc_hs'
           when cpl_type = 'Industry Certification' then 'ic' end as door
    from public.chatbox_exhibits
  ),
  d as (
    select college,
      count(distinct exam)::int as clep,
      (count(distinct exhibit_id) filter (where door = 'nc_hs'))::int as nc_hs,
      (count(distinct exhibit_id) filter (where door = 'ic'))::int as ic,
      (count(distinct exhibit_id) filter (where door = 'appr'))::int as appr
    from e group by 1
  ),
  tx as (
    select ids.college, x.door, sum(m.transcribed) as u
    from public.map_college_exhibit_credit m
    join ids on ids.college_id = m.college_id::text
    join (select distinct exhibit_id, college, door from e) x on x.exhibit_id = m.exhibit_id and x.college = ids.college
    where m.transcribed > 0 and not coalesce(m.is_rollup, false) and not ('transcribed' = any(coalesce(m.withheld, '{}'::text[]))) and x.door is not null
    group by 1, 2
  )
  select d.college, ids.college_id,
    d.clep, coalesce(licc.n, 0), d.nc_hs, d.ic, d.appr,
    ((d.clep >= 20)::int + (coalesce(licc.n, 0) >= 3)::int + (d.nc_hs >= 5)::int + (d.ic >= 25)::int + (d.appr >= 10)::int),
    coalesce(sum(tx.u) filter (where tx.door = 'clep'), 0), 0::numeric,
    coalesce(sum(tx.u) filter (where tx.door = 'nc_hs'), 0), coalesce(sum(tx.u) filter (where tx.door = 'ic'), 0),
    coalesce(sum(tx.u) filter (where tx.door = 'appr'), 0),
    (count(tx.door) filter (where tx.u > 0))::int, coalesce(sum(tx.u), 0)
  from d
  left join licc using (college)
  left join ids using (college)
  left join tx using (college)
  group by d.college, ids.college_id, d.clep, licc.n, d.nc_hs, d.ic, d.appr
  order by d.college;
$$;

revoke all on function public.map_college_star_doors() from public, anon, authenticated;
grant execute on function public.map_college_star_doors() to service_role;
