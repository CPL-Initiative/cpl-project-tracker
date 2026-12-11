-- Rollback of kb/migrations/2026-12-11_s795_funding_nc_attestation_p2_kind.sql (S795, PR #4618).
--
-- Restores the previous surface and keeps every row a college entered: the insert policy takes a lead row alone
-- again, the published view and the review RPC return their previous columns, and the one-row-per-college-per-year
-- index returns when no college holds both kinds for a year (otherwise the per-kind index stays and the file says
-- so; removing a Priority 2 row is a delete of college-entered data and needs its own receipt). The `kind` and
-- `p2_description` columns and their values stay. Running the forward file again restores the change.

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
