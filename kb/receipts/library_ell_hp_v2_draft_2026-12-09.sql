-- S786, 2026-12-09: ELL Healthcare Pathways CPL Starting Points, Version 2, published as a draft at its own link.
-- Written 2026-12-09T16:24:19Z.
--
-- Sam, 2026-12-09 16:00 UTC, on the card: "look at the new data included in the adult ed, rop, noncredit view created
-- for the library and add in anything needed to revise the ELL opportunities so i can use it for our meeting later
-- this morning". Built in a session from the vault source (CPLBrain/04-projects/cpl-initiative/ell-healthcare-pathways/
-- make_brief.py, which now reads library/adult-ed-cpl-starting-points/caep_core.json), then build.py, make_tabs.py,
-- public-header/apply.py and scripts/library_page.py ell-healthcare-pathways-cpl-starting-points-v2-draft.
-- The draft: https://cpl-initiative.github.io/cpl-project-tracker/library/ell-healthcare-pathways-cpl-starting-points-v2-draft/
-- Nothing public changes: the public copy stays Version 1 until someone presses Replace the public copy.
--
-- The write sets regen.ready_at, regen.draft_url, regen.drafted_by and regen.drafted_with (so the card reads the
-- draft as ready and no longer lists a rebuild as requested, as the ELL IET Version 5 draft did), adds Version 2 as a
-- Draft row to versions, points rebuild_from at the _2 files, and stamps updated_by. Guarded on the live value the
-- conductor read: regen = {"publish":"show","requested_at":"2026-12-09T16:00:40.730Z","requested_by":"Sam"},
-- status 'draft'. The statement returns the before-values (regen, versions, rebuild_from, updated_by, updated_at)
-- from the row it changed; paste them under RESULT below. cpl_library_history files the prior row too.
--
-- Expect one row. Zero rows means the record moved since the read (a new request, or a draft from the card): read it
-- again before anything else.
with b as (
  select id, regen as before_regen, versions as before_versions, rebuild_from as before_rebuild_from,
         updated_by as before_updated_by, updated_at as before_updated_at
  from public.cpl_library
  where slug = 'ell-healthcare-pathways-cpl-starting-points-mw9tepdk' and retired_at is null and status = 'draft'
    and regen->>'requested_at' = '2026-12-09T16:00:40.730Z' and regen->>'requested_by' = 'Sam'
    and regen->>'ready_at' is null and regen->>'approved_at' is null and regen->>'draft_id' is null
  for update
)
update public.cpl_library l
set regen = l.regen || jsonb_build_object(
      'draft_url', 'https://cpl-initiative.github.io/cpl-project-tracker/library/ell-healthcare-pathways-cpl-starting-points-v2-draft/',
      'ready_at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'drafted_by', 'S786 (session)', 'drafted_with', 'session'),
    rebuild_from = $S$CPLBrain/04-projects/cpl-initiative/ell-healthcare-pathways/make_brief.py --tracker <cpl-project-tracker> (reads library/adult-ed-cpl-starting-points/caep_core.json there); then ../agency-visual/build.py briefs/20261109_ELL_Healthcare_Pathways_CPL_Starting_Points_2.json -o 20261109_ELL_Healthcare_Pathways_CPL_Starting_Points_2.html; then make_tabs.py on that file; then ../public-header/apply.py; the public page: python3 scripts/library_page.py ell-healthcare-pathways-cpl-starting-points <the built HTML> (cpl-project-tracker)$S$,
    versions = coalesce(l.versions, '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'url', 'https://cpl-initiative.github.io/cpl-project-tracker/library/ell-healthcare-pathways-cpl-starting-points-v2-draft/',
      'date', '2026-12-09', 'label', 'Version 2',
      'status', $V$Draft: Version 2 from Sam's request of 9 December (16:00 UTC) adds the partners that feed each consortium, read from the Library's Adult Education CPL Starting Points (the California Adult Education Program inventory of adult school, ROP and college noncredit programs, November 23, 2026). Each of the 20 cards now names the adult schools, ROPs and member-college noncredit programs already training for its priority occupations, the member college that gives credit or could adopt an exhibit for what they teach, and the member colleges' noncredit ESL and VESL programs with their exam credit into credit courses. The Overview gains a fifth fact (242 partner programs, 185 at 64 adult schools and ROPs and 57 in college noncredit) and a table by consortium (128 noncredit ESL and VESL programs; 9 consortia where a member college gives or could adopt the credit); the statewide table gains the partner programs for each occupation, and the Round Two table the partner programs for each consortium. MAP's adoption view is read as generated December 9, 2026. Built in a session from the vault source (make_brief.py). Remediated: npm run a11y on the draft, light at nine widths and dark at 390px and 1280px, AA contrast, 24px targets and mobile layout, with axe-core: nothing failed, so nothing needed fixing.$V$)),
    updated_by = 'library-hp-s786@bot'
from b where l.id = b.id
returning l.slug, l.regen, l.updated_at, b.before_regen, b.before_versions, b.before_rebuild_from, b.before_updated_by, b.before_updated_at;
--
-- ROLLBACK (from the before-values this statement returns):
--   update public.cpl_library set regen = <before_regen>, versions = <before_versions>,
--     rebuild_from = <before_rebuild_from>, updated_by = <before_updated_by>
--   where slug = 'ell-healthcare-pathways-cpl-starting-points-mw9tepdk' and updated_by = 'library-hp-s786@bot';
--   and revert the tracker commit that added library/ell-healthcare-pathways-cpl-starting-points-v2-draft/.
--
-- RESULT: Run 2026-12-09T17:11:56Z by the S786 conductor through the Supabase MCP: 1 row. slug
--   ell-healthcare-pathways-cpl-starting-points-mw9tepdk; regen after = {publish:show, ready_at:2026-12-09T17:11:56Z,
--   draft_url:.../library/ell-healthcare-pathways-cpl-starting-points-v2-draft/, drafted_by:'S786 (session)',
--   drafted_with:session, requested_at:2026-12-09T16:00:40.730Z, requested_by:Sam}; before_regen = {publish:show,
--   requested_at:2026-12-09T16:00:40.730Z, requested_by:Sam}; before versions: 1 entry (full row in
--   cpl_library_history); before_updated_by Sam; before_updated_at 2026-12-09 16:00:41.592449+00.
