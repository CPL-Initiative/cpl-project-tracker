-- ============================================================================
-- Library: Seen by All Colleges, and what a template is for
-- Session S801, 2026-12-12. Applied through supabase-migrate.yml (kb/migrations/.apply), from main only, after the PR
-- merges. Re-runnable. Rollback: kb/migrations/2026-12-12_s801_library_seen_all_colleges_template_use_rollback.sql.
--
-- WHAT THIS DOES (Sam's Team Library fixes, 2026-12-12, after the Start flow on "Module 3.1 - Leads and Coordinators")
--   Item 14, "All choice to list of Seen By: All Colleges": cpl_library.seen_by takes a fourth value, all_colleges.
--     The tab reads it All Colleges; colleges stays the value a college's own pieces carry (its CPL Opportunity pair)
--     and now reads The colleges it is made for. Listing in the Public Library still needs seen_by = 'public'
--     (cpl_library_public_ck is unchanged).
--   Item 10, "when checking the Template box, should allow the user to indicate for what use": one nullable column,
--     template_use, what a template is a starting point for (200 characters). Start's template list shows it.
--   The tab (library.js, the S801 UI PR) offers both only once a read row carries template_use, so it merges first and
--   nothing it sends is refused before this applies.
--   Item 11 (a group) needs no column: cpl_library.project is the group, labeled Group on the tab.
--
-- WRITES NO ROWS: one column, one widened check. No declared-rows header. Every existing row keeps its seen_by and
--   reads template_use null.
--
-- GRANTS AND POLICIES: unchanged. The table's grants and its team-phrase or reviewer policies cover the new column; no
--   function is created, so nothing to revoke.
-- GOVERNANCE (Rule 10 a3): no new write surface. The same writers under the same gate set a record's audience and its
--   template box today; kb/governance_surface_map.json (table:cpl_library) names both.
-- PRIVACY: no student or staff data; an audience value and a short phrase a teammate types.
--
-- UNDO: run the rollback file. It moves any all_colleges row back to colleges (the history trigger files each row as
--   it was), restores the three-value check and drops template_use.
-- ============================================================================

alter table public.cpl_library drop constraint if exists cpl_library_seen_ck;
alter table public.cpl_library add constraint cpl_library_seen_ck
  check (seen_by is null or seen_by in ('team', 'colleges', 'all_colleges', 'public'));

alter table public.cpl_library add column if not exists template_use text;
alter table public.cpl_library drop constraint if exists cpl_library_template_use_ck;
alter table public.cpl_library add constraint cpl_library_template_use_ck
  check (template_use is null or char_length(btrim(template_use)) between 1 and 200);

comment on column public.cpl_library.template_use is
  'What a template is a starting point for, typed when the Template box is ticked (Sam, 2026-12-12, S801 item 10); null when not said.';
