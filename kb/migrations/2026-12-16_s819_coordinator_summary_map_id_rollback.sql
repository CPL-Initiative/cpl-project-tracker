-- Rollback of 2026-12-16_s819_coordinator_summary_map_id.sql: the function as it stood before it (the shape
-- kb/migrations/2026-11-25_nc_lead_from_contacts.sql created, and the conductor read live on 2026-12-16), with its
-- grants. The funding page reads a row without map_college_id by name, as it did, so this is safe at any time.

begin;

drop function if exists public.map_coordinator_summary();

create function public.map_coordinator_summary()
returns table (college text, has_coordinator boolean, has_primary_contact boolean,
               has_landing_page boolean, last_synced timestamptz, has_cpl_assistant boolean,
               has_nc_cpl_lead boolean, nc_lead_title_near boolean)
language sql stable security definer set search_path = public as $$
  select c.college,
         (nullif(trim(coalesce(c.cpl_coordinator, '')), '') is not null
          or nullif(trim(coalesce(c.cpl_coordinator_email, '')), '') is not null) as has_coordinator,
         (nullif(trim(coalesce(c.primary_contact, '')), '') is not null
          or nullif(trim(coalesce(c.primary_contact_email, '')), '') is not null) as has_primary_contact,
         (coalesce(c.landing_page_url, '') ~* '^https://[^[:space:]]+$') as has_landing_page,
         c.synced_at as last_synced,
         (nullif(trim(coalesce(c.cpl_assistant_email, '')), '') is not null) as has_cpl_assistant,
         (nullif(trim(coalesce(c.nc_cpl_lead, '')), '') is not null
          or nullif(trim(coalesce(c.nc_cpl_lead_email, '')), '') is not null
          or exists (select 1 from public.map_landing_contacts l
                      where lower(trim(l.college)) = lower(trim(c.college))
                        and lower(trim(l.contact_title)) = 'noncredit cpl lead')) as has_nc_cpl_lead,
         exists (select 1 from public.map_landing_contacts l
                  where lower(trim(l.college)) = lower(trim(c.college))
                    and l.contact_title ~* 'non-?credit'
                    and lower(trim(l.contact_title)) <> 'noncredit cpl lead') as nc_lead_title_near
  from public.map_college_contacts c;
$$;

revoke all on function public.map_coordinator_summary() from public;
grant execute on function public.map_coordinator_summary() to anon, authenticated, service_role;

commit;
