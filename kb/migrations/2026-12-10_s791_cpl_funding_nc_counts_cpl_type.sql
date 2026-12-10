-- 2026-12-10, S791 (worker for SkyWren): cpl_funding_nc_counts() returns each exhibit's MAP CPL type (cpl_type), so
-- the builder counts an exhibit through the mode-of-learning channel only when MAP types it Credit By Exam, Industry
-- Certification or Portfolio Review (Sam, Dec 10, 2026, 6:36 and 9:19 AM PT; #4510 PR 1).
-- DDL only: the function body gains `min(cpl_type) as cpl_type` in the ex CTE, carries it through ext, and returns
-- it in the exhibits JSON. Nothing else in the body changes, and it writes no rows. kb/supabase_cpl_funding_nc_counts.sql
-- carries the same definition (the SQL of record).
-- Closed to everyone but the daily build (CLAUDE.md Rule 10 b2): service_role keeps its explicit grant below, and
-- public, anon and authenticated are revoked.
-- Applied by supabase-migrate.yml from main after the PR merges (kb/migrations/.apply), before the next builder run.
-- The builder reads a payload without cpl_type as it did before #4510, so either order is safe.
-- ROLLBACK: kb/migrations/2026-12-10_s791_cpl_funding_nc_counts_cpl_type_rollback.sql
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
                          order by college, control_number) from pcs), '[]'));
$$;

revoke all on function public.cpl_funding_nc_counts() from public, anon, authenticated;
grant execute on function public.cpl_funding_nc_counts() to service_role;
