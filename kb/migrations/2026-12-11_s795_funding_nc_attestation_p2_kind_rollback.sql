-- Rollback of kb/migrations/2026-12-11_s795_funding_nc_attestation_p2_kind.sql (S795, PR #4618).
--
-- Restores the previous surface and keeps every row a college entered: the insert policy takes a lead row alone
-- again, the published view and the review RPC return their previous columns, and the one-row-per-college-per-year
-- index returns when no college holds both kinds for a year (otherwise the per-kind index stays and the file says
-- so; removing a Priority 2 row is a delete of college-entered data and needs its own receipt). The `kind` and
-- `p2_description` columns and their values stay. Running the forward file again restores the change.
--
-- Left in place on purpose (COBIx on #4618): the check constraints cna_kind_chk (kind in 'lead', 'p2') and
-- cna_p2_chk (p2_description only on a p2 row, at most 2000 characters) stay with the columns they guard, and so do
-- the column grants `insert (kind, p2_description)` and `select (kind)` to anon, authenticated, and the
-- `select (p2_description)` revoke. The restored insert policy (kind = 'lead' and p2_description is null) keeps
-- those grants inert for public writes. To remove them as well, after this file:
--   revoke insert (kind, p2_description) on public.cpl_funding_nc_attestation from anon, authenticated;
--   revoke select (kind) on public.cpl_funding_nc_attestation from anon, authenticated;
--   alter table public.cpl_funding_nc_attestation drop constraint if exists cna_p2_chk, drop constraint if exists cna_kind_chk;

drop policy if exists cna_insert_self on public.cpl_funding_nc_attestation;
create policy cna_insert_self on public.cpl_funding_nc_attestation
  for insert to anon, authenticated
  with check (
    status = 'self_attested' and source = 'self'
    and confirmed_at is null and confirmed_by is null and revoked_at is null and noted_by is null
    and fiscal_year in (public.cpl_funding_fy(current_date),
                        public.cpl_funding_fy((current_date + interval '1 year')::date))
    and char_length(btrim(college)) between 1 and 120
    and coordinator_name is not null and btrim(coordinator_name) <> ''
    and coordinator_title is not null and btrim(coordinator_title) <> ''
    and attestor_name is not null and btrim(attestor_name) <> ''
    and attestor_title in ('VPAA', 'VPSS', 'CEO', 'NCDEAN', 'Other')
    and attestor_email is not null
        and attestor_email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    and public.cpl_funding_email_domain_ok(college, attestor_email)
    and kind = 'lead' and p2_description is null
  );

-- The view loses its last column: create or replace cannot drop one, so it is recreated.
drop view if exists public.cpl_funding_nc_attestation_pub;
create view public.cpl_funding_nc_attestation_pub
  with (security_invoker = true) as
  select a.college, a.fiscal_year, a.status, a.coordinator_name, a.coordinator_title,
         a.requested_at, a.confirmed_at, a.revoked_at
  from public.cpl_funding_nc_attestation a
  where a.fiscal_year >= public.cpl_funding_fy(current_date) and a.kind = 'lead';
revoke all on public.cpl_funding_nc_attestation_pub from public, anon, authenticated;
grant select on public.cpl_funding_nc_attestation_pub to anon, authenticated, service_role;
revoke select (kind) on public.cpl_funding_nc_attestation from anon, authenticated;

drop function if exists public.cpl_funding_nc_attestation_review();
create or replace function public.cpl_funding_nc_attestation_review()
returns table (
  college text, fiscal_year text, status text, source text,
  coordinator_name text, coordinator_title text,
  attestor_name text, attestor_title text, attestor_email text,
  nc_awarded_count integer, attested_exhibits text, portfolio_course text,
  lead_types text[], lead_assignment text, lead_meets text,
  requested_at timestamptz, confirmed_at timestamptz, confirmed_by text, revoked_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
declare
  reviewer boolean := public.is_funding_reviewer();
begin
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
           a.requested_at, a.confirmed_at, a.confirmed_by, a.revoked_at
    from public.cpl_funding_nc_attestation a
    where a.kind = 'lead'
    order by (a.status = 'self_attested') desc, a.requested_at desc;
end;
$$;
revoke all on function public.cpl_funding_nc_attestation_review() from public, anon, authenticated;
grant execute on function public.cpl_funding_nc_attestation_review() to anon, authenticated, service_role;

do $$
begin
  if exists (select 1 from public.cpl_funding_nc_attestation group by college, fiscal_year having count(*) > 1) then
    raise notice 'cna_college_fy_uq not restored: a college holds both kinds for a year; cna_college_fy_kind_uq stays.';
  else
    create unique index if not exists cna_college_fy_uq on public.cpl_funding_nc_attestation (college, fiscal_year);
    drop index if exists public.cna_college_fy_kind_uq;
  end if;
end $$;

-- The requester context and the sender titles return to one 'nc' answer per college and year.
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
    select 'nc', a.college, a.fiscal_year, lower(trim(a.attestor_email)), a.attestor_name,
           split_part(lower(trim(a.attestor_email)), '@', 2)
    from public.cpl_funding_nc_attestation a
    union all
    -- The Lead the attestation names: no email, so the name at the attestor's domain.
    select 'lead', a.college, a.fiscal_year, null, a.coordinator_name,
           split_part(lower(trim(a.attestor_email)), '@', 2)
    from public.cpl_funding_nc_attestation a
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
  select 'nc'::text, a.college, a.fiscal_year, a.attestor_title_text
    from public.cpl_funding_nc_attestation a
   where public.is_funding_reviewer() and a.attestor_title_text is not null;
$$;
revoke all on function public.cpl_funding_sender_titles() from public, anon, authenticated;
grant execute on function public.cpl_funding_sender_titles() to authenticated, service_role;
