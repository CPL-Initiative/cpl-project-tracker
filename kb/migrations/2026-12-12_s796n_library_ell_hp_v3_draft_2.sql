-- declared-rows: public.cpl_library 1
-- declared-rows: public.cpl_library_history 1
-- Second file, same UPDATE (S796n, 2026-12-12 08:13Z firing). The first (2026-12-12_s796n_library_ell_hp_v3_draft.sql)
-- ran as 48954899880 and the safety nets rolled it back: "public.cpl_library_history touched 1 rows, declared none".
-- The record's own trigger (cpl_library_history_trg) files the row as it was on every update, so the history row is
-- declared here. Nothing was written by the first run; the guard below still matches 1 row (read at 08:45Z).
-- S796n (night run), 2026-12-12: ELL Healthcare Pathways CPL Starting Points, Version 3, a draft at its own link
-- (tracker #4628). Sam, 2026-12-09 18:38 UTC, on the card, working from the Version 2 draft: "Add links at the top
-- of the page to public library adult ed and noncredit starting points ... and noncredit to credit view".
-- The draft: https://cpl-initiative.github.io/cpl-project-tracker/library/ell-healthcare-pathways-cpl-starting-points-v3-draft/
-- Nothing public changes: the public copy stays Version 1 until someone presses Replace the public copy.
--
-- One guarded UPDATE. It sets regen.ready_at, regen.draft_url, regen.drafted_by and regen.drafted_with (so the card
-- reads the draft as ready), adds Version 3 as a Draft row to versions, points rebuild_from at the _3 files and
-- stamps updated_by. refresh_note (Sam's words) stays. Guarded on the live value (the same WHERE matched 1 row at 07:19Z Dec 12; 2 versions on file):
-- regen.requested_at 2026-12-09T18:38:39.308Z by Sam, no ready_at, no draft_url, no approved_at, status draft.
-- Zero rows means the record moved since the read (a new request, or a draft from the card): the declared count
-- rolls the migration back, and the next run reads the record again before anything else.
-- Runs only through the migration runner (r-db-writes-through-migrations-only-sam-2026-12-10): an .apply PR names
-- this file after #4627's apply has run. The runner copies the row into its backup table before the change.
-- ROLLBACK: the receipt's undo line restores the row from public.cpl_library_backup_m<version>; or
--   update public.cpl_library set regen = regen - 'ready_at' - 'draft_url' - 'drafted_by' - 'drafted_with',
--     versions = (select coalesce(jsonb_agg(v), '[]'::jsonb) from jsonb_array_elements(versions) v where v->>'label' <> 'Version 3'),
--     rebuild_from = replace(rebuild_from, 'Starting_Points_3', 'Starting_Points_2'), updated_by = 'Sam'
--   where slug = 'ell-healthcare-pathways-cpl-starting-points-mw9tepdk' and updated_by = 'library-hp-s796n@bot';
--   and revert the tracker commit that added library/ell-healthcare-pathways-cpl-starting-points-v3-draft/.
update public.cpl_library l
set regen = l.regen || jsonb_build_object(
      'draft_url', 'https://cpl-initiative.github.io/cpl-project-tracker/library/ell-healthcare-pathways-cpl-starting-points-v3-draft/',
      'ready_at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'drafted_by', 'S796n (night run)', 'drafted_with', 'session'),
    rebuild_from = $S$CPLBrain/04-projects/cpl-initiative/ell-healthcare-pathways/make_brief.py --tracker <cpl-project-tracker> (reads library/adult-ed-cpl-starting-points/caep_core.json there); then ../agency-visual/build.py briefs/20261109_ELL_Healthcare_Pathways_CPL_Starting_Points_3.json -o 20261109_ELL_Healthcare_Pathways_CPL_Starting_Points_3.html; then make_tabs.py on that file; then ../public-header/apply.py; the public page: python3 scripts/library_page.py ell-healthcare-pathways-cpl-starting-points <the built HTML> (cpl-project-tracker)$S$,
    versions = coalesce(l.versions, '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'url', 'https://cpl-initiative.github.io/cpl-project-tracker/library/ell-healthcare-pathways-cpl-starting-points-v3-draft/',
      'date', '2026-12-12', 'label', 'Version 3',
      'status', $V$Draft: Version 3 from Sam's request of 9 December (18:38 UTC) adds one line at the top that links the Library's Adult Education and Noncredit CPL Starting Points and Noncredit to Credit. Rebuilt from the same source as Version 2, so its MAP figures are those of 12 December. Checked with npm run a11y, light at nine widths and dark at two; nothing needed fixing.$V$)),
    updated_by = 'library-hp-s796n@bot'
where l.slug = 'ell-healthcare-pathways-cpl-starting-points-mw9tepdk' and l.retired_at is null and l.status = 'draft'
  and l.regen->>'requested_at' = '2026-12-09T18:38:39.308Z' and l.regen->>'requested_by' = 'Sam'
  and l.regen->>'ready_at' is null and l.regen->>'draft_url' is null and l.regen->>'approved_at' is null;

select slug, regen->>'ready_at' as ready_at, regen->>'draft_url' as draft_url, jsonb_array_length(versions) as versions, updated_by
from public.cpl_library where slug = 'ell-healthcare-pathways-cpl-starting-points-mw9tepdk';
