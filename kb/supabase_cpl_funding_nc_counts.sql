-- ============================================================================
-- Implementation Funding: what the noncredit builder reads (Scenario 4)
-- Session S471 SkyPenstemon, 2026-10-25. Applied through supabase-migrate.yml
-- (kb/migrations/.apply) to project hvuwhnbuahrtptokpqfh; this file is the SQL
-- of record. Idempotent: safe to re-run.
--
-- WHAT THIS DOES
--   Scenario 4 releases each noncredit share on two counted outcomes (Sam's Open
--   Asks Sheets 113 and 114, 2026-10-22): NC-1 exhibits built or adopted for the
--   noncredit program's learning, against a target of the greater of 2 and 5% of
--   the institution's CDCP noncredit courses, capped at 10; NC-2 a noncredit CPL
--   portfolio-development course chaptered in a CDCP program. Until the daily
--   artifact carries nc_exh, nc_cdcp and nc_course, both read TBA and $0.
--
--   This function returns the sets the builder matches; the matching (roster
--   names, a standalone's district colleges, the attested tokens) is Python,
--   funding/_build_funding_performance.py, so a test can run it from a fixture:
--     institutions       every COCI college whose courses carry a funding
--                        category: its CDCP course count and CDCP titles
--     exhibits           every MAP exhibit, keyed by id or title (61 carry no
--                        id), with its normalized title and the normalized
--                        titles of its target credit courses; nc_mode is
--                        true when MAP lists its mode of learning as Noncredit
--                        (N) (2026-11-12; chatbox_exhibits is refreshed nightly
--                        by chatbox/sync_chatbox_exhibits.py, and the targets
--                        read every course, where S471 read a sample of five);
--                        cpl_type is MAP's CPL type (Credit By Exam, Industry
--                        Certification, Portfolio Review, Standardized
--                        Assessment, Military, Other; a blank is stored as
--                        Other). The builder's mode-of-learning channel counts
--                        only the first three (Sam, 2026-12-10, #4510; applied by
--                        kb/migrations/2026-12-10_s791_cpl_funding_nc_counts_cpl_type.sql)
--     attestations       this fiscal year's standing attestations: the exhibits
--                        and the portfolio course the strike team named
--     portfolio_courses  each attested control number COCI confirms: a CDCP
--                        course in an active noncredit program at that college
--     student_exhibits   for the three noncredit-only institutions alone (NOCE,
--                        San Diego College of Continuing Education, Calbright,
--                        each under both of its MAP entries): the distinct
--                        exhibit IDs on at least one of its students, from
--                        map_student_credit. IDs only, no student and no student
--                        count. The builder counts each once per college that
--                        articulates it (Malone, 2026-12-16; applied by
--                        kb/migrations/2026-12-16_cpl_funding_nc_counts_student_exhibits.sql)
--   The mirror rule is S449's (title_norm equal at the same college), measured
--   on Cabrillo in funding/nc_outcome_feasibility/2026-10-24_cabrillo/.
--
-- PRIVACY: catalog counts only. The function reads the attestation's
--   reviewer-only columns (the exhibits, the course), so it is closed to anon
--   and authenticated and runs for the service role alone (the daily build).
--   It returns no attestor, no email and no award count.
--   student_exhibits reads the reviewer-only student table and returns exhibit
--   IDs alone: that an exhibit is on at least one student at the institution,
--   never who or how many. The builder publishes only a sum of college counts.
-- ============================================================================

create or replace function public.cpl_funding_nc_counts()
returns jsonb language sql stable set search_path = ''
as $$
  with cc as (
    select college, subject || ' ' || course_number as code, title_norm, credit_type, control_number,
           credit_type in ('Other Noncredit Enhanced Funding', 'Workforce Preparation Enhanced Funding') as is_cdcp
    from public.chatbox_college_courses
  ),
  inst as (
    select college, count(*) filter (where is_cdcp) as cdcp,
           coalesce(array_agg(distinct title_norm) filter (where is_cdcp and coalesce(title_norm, '') <> ''), '{}') as titles
    from cc where coalesce(credit_type, '') <> '' group by college
  ),
  ex as (
    select college, coalesce(exhibit_id::text, 't:' || exhibit_title) as xid,
           min(exhibit_id::text) as exhibit_id, min(exhibit_title) as title,
           min(public.cpl_course_title_norm(exhibit_title)) as title_norm,
           coalesce(bool_or(learning_mode ~ '\(N\)\s*$'), false) as nc_mode,
           min(cpl_type) as cpl_type,
           array_agg(distinct code) filter (where code is not null) as codes
    from public.chatbox_exhibits
    left join lateral unnest(case when cardinality(courses) > 0 then courses else sample_courses end) as code on true
    group by 1, 2
  ),
  tgt as (
    select e.college, e.xid, array_agg(distinct t.title_norm) as targets
    from (select college, xid, unnest(codes) as code from ex) e
    join cc t on t.college = e.college and t.code = e.code
     and t.credit_type = 'Credit Course' and coalesce(t.title_norm, '') <> ''
    group by 1, 2
  ),
  ext as (
    select ex.college, ex.xid, ex.exhibit_id, ex.title, ex.title_norm, ex.nc_mode, ex.cpl_type, coalesce(tgt.targets, '{}') as targets
    from ex left join tgt on tgt.college = ex.college and tgt.xid = ex.xid
  ),
  att as (
    select college, status, attested_exhibits, nullif(btrim(portfolio_course), '') as portfolio_course
    from public.cpl_funding_nc_attestation
    where fiscal_year = public.cpl_funding_fy(current_date) and status in ('self_attested', 'confirmed')
  ),
  -- MAP's entries for the three noncredit-only institutions, both spellings ("... Credit" and the noncredit
  -- one). map_colleges lists one entry each, so the names also come from the daily student totals, which
  -- carry the "... Credit" entries' ids (122 and 131 on 2026-12-16).
  nco as (
    select college_id, college_name as college from public.map_colleges
    union
    select college_id, college from public.map_dash_student_totals_daily
    where load_date = (select max(load_date) from public.map_dash_student_totals_daily)
  ),
  stx as (
    select distinct n.college, s.exhibit_id::text as exhibit_id
    from public.map_student_credit s join nco n on n.college_id = s.college_id
    where s.exhibit_id is not null
      and (n.college like 'Calbright College%' or n.college like 'North Orange Continuing Education%'
           or n.college like 'San Diego College of Continuing Education%')
  ),
  pcs as (
    select distinct c.college, c.control_number
    from att join cc c on c.control_number = att.portfolio_course and c.is_cdcp
    join public.coci_program_courses p on p.course_control_number = c.control_number and p.college = c.college
    join public.coci_college_programs g on g.control_number = p.program_control_number and g.college = p.college
     and g.award = 'Noncredit program' and g.status in ('Active', 'Approved')
  )
  select jsonb_build_object(
    'fiscal_year', public.cpl_funding_fy(current_date),
    'exhibits_synced_at', (select max(synced_at) from public.chatbox_exhibits),
    'institutions', coalesce((select jsonb_agg(jsonb_build_object('college', college, 'cdcp', cdcp, 'titles', to_jsonb(titles)) order by college) from inst), '[]'),
    'exhibits', coalesce((select jsonb_agg(jsonb_build_object('college', college, 'xid', xid, 'exhibit_id', exhibit_id, 'title', title,
                          'title_norm', title_norm, 'nc_mode', nc_mode, 'cpl_type', cpl_type, 'targets', to_jsonb(targets)) order by college, xid) from ext), '[]'),
    'attestations', coalesce((select jsonb_agg(jsonb_build_object('college', college, 'status', status,
                          'exhibits', attested_exhibits, 'portfolio_course', portfolio_course) order by college) from att), '[]'),
    'portfolio_courses', coalesce((select jsonb_agg(jsonb_build_object('college', college, 'control_number', control_number)
                          order by college, control_number) from pcs), '[]'),
    'student_exhibits', coalesce((select jsonb_agg(jsonb_build_object('college', college, 'exhibit_id', exhibit_id)
                          order by college, exhibit_id) from stx), '[]'));
$$;

-- Closed to everyone but the daily build (CLAUDE.md Rule 10 b2: PUBLIC holds
-- EXECUTE from creation and default privileges grant anon by name).
revoke all on function public.cpl_funding_nc_counts() from public, anon, authenticated;
grant execute on function public.cpl_funding_nc_counts() to service_role;
