-- ============================================================================
-- Implementation Funding: the noncredit attestation serves Priority 2 (a `kind` per row)
-- Session S795, 2026-12-11. PR #4618. Applied through supabase-migrate.yml (kb/migrations/.apply), from main only,
-- after the PR merges. Re-runnable. Rollback: kb/migrations/2026-12-11_s795_funding_nc_attestation_p2_kind_rollback.sql.
--
-- WHAT THIS DOES (Sam's approved mock, 2026-12-11; the implementation-funding lane, #4616)
--   The Noncredit Lead takes no attestation any more; the noncredit attestation now confirms Priority 2, the
--   noncredit to credit CPL transition commitment. One table holds both:
--     1. `kind` ('lead' default | 'p2'). Every existing row reads 'lead' through the column default; no row is
--        rewritten (a constant default adds no storage rewrite).
--     2. `p2_description`, the college's description on a Priority 2 row (at most 2000 characters). Private: never
--        granted to anon or authenticated for SELECT; the review RPC returns it to a funding reviewer or the team
--        phrase alone, as it returns the attestor.
--     3. One row per college, fiscal year AND kind: the new unique index first, then the old (college, fiscal_year)
--        index goes, so a college with a lead attestation on file can still attest for Priority 2.
--     4. cna_insert_self: a 'lead' row as before (the Lead's name and title required); a 'p2' row takes no Lead
--        (name, title, type, assignment and meetings all empty) and requires the description. Both still require the
--        attestor's name, title and an email on the college's or district's domain.
--     5. The published view adds `kind` (anon reads it through a column grant, security_invoker).
--     6. The review RPC returns `kind` and `p2_description` beside what it returned.
--     7. cpl_funding_requester_context() and cpl_funding_sender_titles() name a Priority 2 row 'ncp2'.
--
-- WRITES NO ROWS: schema, grants, a policy, a view and three functions. No declared-rows header.
--
-- GOVERNANCE (Rule 10 a3): no new write surface. The public insert on this table already exists (DR-09, the
--   implementation funding decision; kb/governance_surface_map.json maps the table). This narrows a lead row to what
--   it was and opens one more shape of the same college attestation.
-- PRIVACY: no student data. The description is the college's prose about programs and roles; the form asks for no
--   staff name in it, and it is never published.
--
-- UNDO: run the rollback file. It restores the previous policy, view and RPC shape and the one-kind rule where the
--   rows allow it, and keeps every row and both columns (a delete of college-entered data needs its own receipt).
-- ============================================================================

-- 1. the columns ---------------------------------------------------------------------------------------------------
alter table public.cpl_funding_nc_attestation add column if not exists kind text not null default 'lead';
alter table public.cpl_funding_nc_attestation add column if not exists p2_description text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cna_kind_chk') then
    alter table public.cpl_funding_nc_attestation add constraint cna_kind_chk check (kind in ('lead', 'p2'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'cna_p2_chk') then
    alter table public.cpl_funding_nc_attestation add constraint cna_p2_chk check (
      (p2_description is null or char_length(p2_description) <= 2000)
      and (kind = 'p2' or p2_description is null)
    );
  end if;
end $$;

-- 2. one row per college, fiscal year and kind ---------------------------------------------------------------------
create unique index if not exists cna_college_fy_kind_uq
  on public.cpl_funding_nc_attestation (college, fiscal_year, kind);
drop index if exists public.cna_college_fy_uq;

-- 3. grants: kind is published; the description is not -----------------------------------------------------------
-- INSERT is already granted on the table to anon and authenticated; stated by column so the intent is on record.
grant select (kind) on public.cpl_funding_nc_attestation to anon, authenticated;
grant insert (kind, p2_description) on public.cpl_funding_nc_attestation to anon, authenticated;
revoke select (p2_description) on public.cpl_funding_nc_attestation from anon, authenticated;

-- 4. the college's own insert ---------------------------------------------------------------------------------------
drop policy if exists cna_insert_self on public.cpl_funding_nc_attestation;
create policy cna_insert_self on public.cpl_funding_nc_attestation
  for insert to anon, authenticated
  with check (
    status = 'self_attested' and source = 'self'
    and confirmed_at is null and confirmed_by is null and revoked_at is null and noted_by is null
    and fiscal_year in (public.cpl_funding_fy(current_date),
                        public.cpl_funding_fy((current_date + interval '1 year')::date))
    and char_length(btrim(college)) between 1 and 120
    and attestor_name is not null and btrim(attestor_name) <> ''
    and attestor_title in ('VPAA', 'VPSS', 'CEO', 'NCDEAN', 'Other')
    and attestor_email is not null
        and attestor_email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    and public.cpl_funding_email_domain_ok(college, attestor_email)
    and (
      (kind = 'lead'
        and coordinator_name is not null and btrim(coordinator_name) <> ''
        and coordinator_title is not null and btrim(coordinator_title) <> ''
        and p2_description is null)
      or
      (kind = 'p2'
        and coordinator_name is null and coordinator_title is null
        and lead_types is null and lead_assignment is null and lead_meets is null
        and nc_awarded_count is null and attested_exhibits is null and portfolio_course is null
        and p2_description is not null and btrim(p2_description) <> '')
    )
  );

-- 5. the published view: kind added at the end (create or replace keeps the existing columns in order) -------------
create or replace view public.cpl_funding_nc_attestation_pub
  with (security_invoker = true) as
  select a.college, a.fiscal_year, a.status, a.coordinator_name, a.coordinator_title,
         a.requested_at, a.confirmed_at, a.revoked_at, a.kind
  from public.cpl_funding_nc_attestation a
  where a.fiscal_year >= public.cpl_funding_fy(current_date);
revoke all on public.cpl_funding_nc_attestation_pub from public, anon, authenticated;
grant select on public.cpl_funding_nc_attestation_pub to anon, authenticated, service_role;

-- 6. the CO's read: its row type grows, so it is dropped first ----------------------------------------------------
drop function if exists public.cpl_funding_nc_attestation_review();
create or replace function public.cpl_funding_nc_attestation_review()
returns table (
  college text, fiscal_year text, status text, source text,
  coordinator_name text, coordinator_title text,
  attestor_name text, attestor_title text, attestor_email text,
  nc_awarded_count integer, attested_exhibits text, portfolio_course text,
  lead_types text[], lead_assignment text, lead_meets text,
  requested_at timestamptz, confirmed_at timestamptz, confirmed_by text, revoked_at timestamptz,
  kind text, p2_description text)
language plpgsql stable security definer set search_path = ''
as $$
declare
  reviewer boolean := public.is_funding_reviewer();
begin
  -- Anyone else gets zero rows, never a name, an email or a description.
  if not (reviewer or public.team_pass_ok()) then
    return;
  end if;
  return query
    select a.college, a.fiscal_year, a.status, a.source,
           a.coordinator_name, a.coordinator_title,
           a.attestor_name, a.attestor_title, a.attestor_email,
           case when reviewer or a.nc_awarded_count is null or a.nc_awarded_count = 0
                     or a.nc_awarded_count >= 10
                then a.nc_awarded_count end,
           a.attested_exhibits, a.portfolio_course,
           a.lead_types, a.lead_assignment, a.lead_meets,
           a.requested_at, a.confirmed_at, a.confirmed_by, a.revoked_at,
           a.kind, a.p2_description
    from public.cpl_funding_nc_attestation a
    order by (a.status = 'self_attested') desc, a.requested_at desc;
end;
$$;
-- Rule 10 (b2): PUBLIC holds EXECUTE from creation and default privileges grant anon by name: close all three, then
-- open them by name. The page calls it with the anon key (the team phrase rides it), so anon keeps EXECUTE, as before.
revoke all on function public.cpl_funding_nc_attestation_review() from public, anon, authenticated;
grant execute on function public.cpl_funding_nc_attestation_review() to anon, authenticated, service_role;

-- 7. who sent each request, by kind (S795): the requester context and the sender titles name a Priority 2 row
-- 'ncp2', so a college holding both kinds for a year shows each row its own sender. Same signatures; bodies only.
create or replace function public.cpl_funding_requester_context()
returns table(kind text, college text, fiscal_year text, map_users jsonb, landing jsonb)
language plpgsql
stable
security definer
set search_path to ''
as $$
begin
  -- Anyone else gets zero rows, never a name or an email.
  if not (public.is_funding_reviewer() or public.team_pass_ok()) then
    return;
  end if;
  return query
  with req as (
    select 'part'::text as kind, p.college, null::text as fiscal_year,
           lower(trim(p.attestor_email)) as em, p.attestor_name as nm,
           split_part(lower(trim(p.attestor_email)), '@', 2) as dom
    from public.cpl_funding_participation p
    where p.source = 'self'
    union all
    -- S795: a Priority 2 row reads 'ncp2', so a college holding both kinds for a year keeps two answers.
    select case when a.kind = 'p2' then 'ncp2' else 'nc' end, a.college, a.fiscal_year,
           lower(trim(a.attestor_email)), a.attestor_name,
           split_part(lower(trim(a.attestor_email)), '@', 2)
    from public.cpl_funding_nc_attestation a
    union all
    -- The Lead the attestation names: no email, so the name at the attestor's domain. A Priority 2 row names none.
    select 'lead', a.college, a.fiscal_year, null, a.coordinator_name,
           split_part(lower(trim(a.attestor_email)), '@', 2)
    from public.cpl_funding_nc_attestation a
    where a.kind = 'lead'
  ), r as materialized (
    select q.*, public.cpl_funding_name_key(q.nm) as nk from req q
  -- MATERIALIZED: each name key is computed once, not once per request row.
  ), u as materialized (
    select m.role_name, m.user_status, m.college,
           lower(trim(coalesce(m.email, ''))) as em,
           split_part(lower(trim(coalesce(m.email, ''))), '@', 2) as dom,
           public.cpl_funding_name_key(coalesce(m.first_name, '') || ' ' || coalesce(m.last_name, '')) as nk
    from public.map_college_users m
  ), l as materialized (
    select c.contact_title, c.college, lower(trim(coalesce(c.contact_email, ''))) as em,
           public.cpl_funding_name_key(c.contact_name) as nk
    from public.map_landing_contacts c
  )
  select r.kind, r.college, r.fiscal_year,
    coalesce((select jsonb_agg(distinct jsonb_build_object('role', u.role_name, 'college', u.college,
                'status', u.user_status))
              from u
              where (r.em is not null and r.em <> '' and u.em = r.em)
                 or (r.nk is not null and r.dom <> '' and u.dom = r.dom and u.nk = r.nk)),
             '[]'::jsonb),
    coalesce((select jsonb_agg(distinct jsonb_build_object('title', l.contact_title, 'college', l.college))
              from l
              where (r.em is not null and r.em <> '' and l.em = r.em)
                 or (r.nk is not null and l.nk = r.nk)),
             '[]'::jsonb)
  from r;
end $$;
-- Rule 10 (b2): the gate is inside; the team phrase arrives as anon, a reviewer as authenticated.
revoke all on function public.cpl_funding_requester_context() from public, anon, authenticated;
grant execute on function public.cpl_funding_requester_context() to anon, authenticated, service_role;

create or replace function public.cpl_funding_sender_titles()
returns table (kind text, college text, fiscal_year text, title_text text)
language sql stable security definer set search_path = public as $$
  select 'part'::text, p.college, null::text, p.attestor_title_text
    from public.cpl_funding_participation p
   where public.is_funding_reviewer() and p.attestor_title_text is not null
  union all
  select (case when a.kind = 'p2' then 'ncp2' else 'nc' end)::text, a.college, a.fiscal_year, a.attestor_title_text
    from public.cpl_funding_nc_attestation a
   where public.is_funding_reviewer() and a.attestor_title_text is not null;
$$;
revoke all on function public.cpl_funding_sender_titles() from public, anon, authenticated;
grant execute on function public.cpl_funding_sender_titles() to authenticated, service_role;

-- Read-back (the conductor's one SELECT after the apply):
--   select json_build_object(
--     'kinds', (select json_object_agg(kind, n) from (select kind, count(*) n from public.cpl_funding_nc_attestation group by 1) k),
--     'uq', (select array_agg(indexname order by indexname) from pg_indexes where tablename = 'cpl_funding_nc_attestation' and indexname like 'cna_college_fy%'),
--     'svc_exec', has_function_privilege('service_role', 'public.cpl_funding_nc_attestation_review()', 'execute'),
--     'anon_desc', has_column_privilege('anon', 'public.cpl_funding_nc_attestation', 'p2_description', 'select'),
--     'anon_kind', has_column_privilege('anon', 'public.cpl_funding_nc_attestation', 'kind', 'select'));
--   Expect every existing row under 'lead', uq = {cna_college_fy_kind_uq}, svc_exec true, anon_desc false, anon_kind true.
