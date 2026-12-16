-- ============================================================================
-- map_coordinator_summary() answers MAP's institution id beside its booleans
-- Session S819, 2026-12-16. Applied through supabase-migrate.yml (kb/migrations/.apply), from main only, after the
-- PR merges, and only once the pointer is free (another S819 file holds it today). Re-runnable.
-- Rollback: kb/migrations/2026-12-16_s819_coordinator_summary_map_id_rollback.sql.
--
-- WHY (Sam, 2026-12-16): "please match funding rows to MAP by MAP's institution id instead of by college name, and
--   keep the name alias only as a fallback. Otherwise the next rename in MAP drops the lead without any warning
--   again." The funding page matched this function's rows to its own rows on the college name alone, so the
--   Noncredit CPL Lead added to MAP for North Orange Continuing Education on 2026-12-15 never reached the row the
--   page keys "NOCE".
--
-- WHAT THIS DOES
--   Two more columns, at the end of the row, so a reader of the old shape still reads its columns by name:
--     map_college_id  integer  map_colleges.college_id for this college: its canonical name first, then a variant
--                              (trimmed, case folded). "North Orange Continuing Education Credit" is a variant of
--                              121, so it answers 121. Null where map_colleges holds no row for the name
--                              ("Calbright College Credit" waits on MAP for its id; Cal State LA has no row).
--     entity_kind     text     map_colleges.entity_kind for that row (college, continuing_education, partner,
--                              test), so the page can tell a college that lands on no funding row from a partner.
--   Everything else is the function as it stood (kb/migrations/2026-11-25_nc_lead_from_contacts.sql): booleans and a
--   sync time. Still no name, no email and no person in what it returns; an id and a kind are neither.
--
-- WHERE THE ID COMES FROM, AND ITS LIMIT. map_college_contacts has no id column: MAP's College Contacts report is
--   synced without one (map/sync_map_users.py, CONTACTS_FIELD_MAP). map_colleges is the identity crosswalk built
--   from map_college_users, the one report that carries MAP's CollegeId beside a name. So the id is resolved in the
--   database, through that crosswalk and its variants. A college MAP renames answers a null id here until
--   map_colleges learns the new name; the funding page then falls back to the name, tells a curator so, and
--   its landing check (PR #4924, scripts/funding_map_row_landing.js) names the college. To carry MAP's own id on the contact row,
--   the sync must fetch it from the report: see the receipt's `sync_change`.
--
-- A RETURN TYPE CANNOT CHANGE IN PLACE, so the function is dropped and created again (the runner wraps the file in one transaction
--   of its own, so the file carries no BEGIN or COMMIT), with the
--   same owner-side settings (STABLE, SECURITY DEFINER, search_path public) and the grants re-stated exactly as
--   2026-11-25 left them (Rule 10 b2): revoked from PUBLIC, EXECUTE to anon, authenticated and service_role. The
--   page (anon), a signed-in reader (authenticated) and the runners (service_role) all call it.
--
-- WRITES NO ROWS: one function. No declared-rows header.
-- GOVERNANCE (Rule 10 a3): no new write surface; a public read gains two non-personal columns.
-- PRIVACY: no student or staff data. map_colleges is already readable by anon (kb/supabase_map_colleges.sql).
-- ============================================================================

drop function if exists public.map_coordinator_summary();

create function public.map_coordinator_summary()
returns table (college text, has_coordinator boolean, has_primary_contact boolean,
               has_landing_page boolean, last_synced timestamptz, has_cpl_assistant boolean,
               has_nc_cpl_lead boolean, nc_lead_title_near boolean,
               map_college_id integer, entity_kind text)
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
                    and lower(trim(l.contact_title)) <> 'noncredit cpl lead') as nc_lead_title_near,
         m.college_id as map_college_id,
         m.entity_kind as entity_kind
  from public.map_college_contacts c
  left join lateral (
    select mc.college_id, mc.entity_kind
    from public.map_colleges mc
    where lower(trim(mc.college_name)) = lower(trim(c.college))
       or exists (select 1 from unnest(mc.variants) v where lower(trim(v)) = lower(trim(c.college)))
    -- A canonical name outranks a variant ("Mission College" is both), then the lower id, so the answer is one row.
    order by (lower(trim(mc.college_name)) = lower(trim(c.college))) desc, mc.college_id
    limit 1
  ) m on true;
$$;

revoke all on function public.map_coordinator_summary() from public;
grant execute on function public.map_coordinator_summary() to anon, authenticated, service_role;
