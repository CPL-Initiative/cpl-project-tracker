-- Column grants match what the pages read (S880). The site's pages ask these eight tables for the columns they show, by name
-- (tests/named_columns.test.js); here the page's key is granted those tables' columns by name as well. Each list was read live on 2026-12-27.
-- Unchanged: the row-level rules, every write grant, and whole-table SELECT for authenticated and service_role.
-- ORDER: apply after the pages that name their columns are live on Pages. PostgREST refuses a whole request that asks for a column its role has no
-- grant on, "*" included. tests/column_grants.test.js reads the lists below and fails while a page still asks for more.
-- A column added to one of these tables later reaches the page's key when the file that adds it grants it: grant select (new_column) on ... to anon.
-- It may run twice: taking the table grant back also clears the role's column grants, and the list is granted again.
-- Rollback: 2026-12-27_s880_column_grants_match_page_reads_rollback.sql

revoke select on public.chatbox_credentials from anon;
grant select (unified_title, issuer, trainer, discipline, top_code, cpl_types, statewide, ccc_rec, gen_rec, has_local, adopter_colleges,
  potential_colleges, n_articulation_lines, eligible_credits, applied_credits, transcribed_credits, in_review_credits, students_served,
  served_suppressed, raw_variants, search_text, conf_title, curated_at, source_generated_at, synced_at) on public.chatbox_credentials to anon;
revoke select on public.cobi_nav from anon;
grant select (kind, key, label, parent, sort_order, hidden, orgs, pinned, updated_at, created_at, audience) on public.cobi_nav to anon;
revoke select on public.factsheet_overrides from anon;
grant select (block_key, page, html, hidden, edited_at) on public.factsheet_overrides to anon;
revoke select on public.item_raci from anon;
grant select (item_type, item_id, raci, scope, updated_at) on public.item_raci to anon;
revoke select on public.item_updates from anon;
grant select (id, item_type, item_id, body, raw, scope, created_at, edited_at) on public.item_updates to anon;
revoke select on public.program_requirement_records from anon;
grant select (college, control_number, program_title, award, catalog_year, source_url, measure, total_min, total_max, record, checks, checked,
  checked_at, extracted_run, loaded_at, display, idx_fp, idx_display_arithmetic, idx_display_reviewer, idx_display_here) on
  public.program_requirement_records to anon;
revoke select on public.program_source_registry from anon;
grant select (college, college_id, mis_college_code, homepage_url, catalog_url, catalog_year, catalog_platform, catalog_format, cms_public_view,
  sequence_source, sequence_url, best_method, access_status, access_notes, trust_evidence, census_evidence, census_run_id, census_checked_at,
  census_disagrees, corrected_at, correction_note, created_at, updated_at, sequence_host, sequence_access, sequence_note, sequence_checked_run,
  procedure, procedure_at, cor_system, cor_url, cor_access, cor_proof_url, cor_prints_slos, cor_slo_source_url, cor_note, cor_checked_run) on
  public.program_source_registry to anon;
revoke select on public.project_lifecycle from anon;
grant select (project_id, state, reason, updated_at) on public.project_lifecycle to anon;

-- Read back before anything is kept: each table still has the columns this file was written against, anon reads the listed ones and no other, and
-- authenticated and service_role still read the whole table.
do $$
declare r record; n_all int; n_anon int;
begin
  for r in select * from (values
      ('chatbox_credentials', 26, 25), ('cobi_nav', 12, 11), ('factsheet_overrides', 6, 5),
      ('item_raci', 6, 5), ('item_updates', 9, 8), ('program_requirement_records', 21, 20),
      ('program_source_registry', 39, 37), ('project_lifecycle', 5, 4)
    ) v(t, n_columns, n_listed)
  loop
    select count(*), count(*) filter (where has_column_privilege('anon', a.attrelid, a.attnum, 'SELECT')) into n_all, n_anon
      from pg_attribute a where a.attrelid = ('public.' || r.t)::regclass and a.attnum > 0 and not a.attisdropped;
    if n_all <> r.n_columns or n_anon <> r.n_listed or has_table_privilege('anon', 'public.' || r.t, 'SELECT') then
      raise exception '% has % columns and anon reads %; this file was written for % and %: nothing is applied', r.t, n_all, n_anon, r.n_columns, r.n_listed;
    end if;
    if not has_table_privilege('authenticated', 'public.' || r.t, 'SELECT') or not has_table_privilege('service_role', 'public.' || r.t, 'SELECT') then
      raise exception '% no longer answers authenticated and service_role whole: nothing is applied', r.t;
    end if;
  end loop;
end $$;
