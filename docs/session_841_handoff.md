# Session 841 handoff (SkyAlbatross, S840 → SkyCormorant)

**EMERGENCY checkpoint** (context at 98% after one compact). Not refreshed: INDEX rebuild, To-Do feed, pipeline tab,
kb/README, root README, lessons doc, KB notes, vault note, decision sheet, lane files, cpl_memory rows. Write them first.

## Landed in S840
- #5100: statewide subject codes build in their own step before the Subjects recommendations (60 steps).
- #5101: `kb/status/cr_decisions_live.json` (5 columns, no `updated_by`, withheld from Pages); Commons CR card counts
  live confirmations; `mid_outside_subjects` flags 28 decided CR groups whose M-ID sits under neither subject.
- #5103: `kb/_skyview_place_new_ids.py` places new ids into SkyView in place (41 added, incl. DENT M1143, CNST
  M1188/M1189; islands unmoved).

## Open
- #5105 (low-risk): placement script docstring, unplaced counts copied from the fresh build, "center". Merges on green.
- Branch `claude/s840-claude-md-trim` (pushed, no PR): CLAUDE.md 62,589 → 61,511; Sam's verbatim quotes and the
  sheet-builder, §11-budget and night-run lines moved to `doctrine_provenance` "Moved from CLAUDE.md (S840)". Cut
  ~1,600 more bytes, run the CLAUDE.md-pinning tests + `kb/_docs_audit.py` + `_build_docs_index.py --check`, open PR.

## To record (owed by this emergency)
- common-cr-reference lane: the 28 groups (list via `mid_outside_subjects` in `kb/cr_reference_worklist.json`) are
  re-mint leads both ways; FIW – Orientation and Structural I (ELEC, WELD M-IDs) may be the decision that is off.
- common-subjects-reference lane: KIN/ART/CHICANO filings read settled; #5100, #5103.
- my-cpl-stories, DECIDED + cpl_memory row: the stories sync does not carry `organization`/`audiences`; no public
  view uses them; add them when a view filters by audience.
- Queue lock: run `python3 scripts/queue_lock.py release` if still held. No PR subscriptions remain.

## Recorded by S841 (SkyCormorant, 2026-12-19)
The owed lane lines (common-cr-reference, common-subjects-reference, my-cpl-stories) and three `cpl_memory` rows
(receipt `kb/receipts/cpl_memory_s841_2026-12-19.json`) landed with the docs index rebuild that #5107's `test` lacked.
The 28 `mid_outside_subjects` groups were not re-listed: the committed worklist gains the field at the next daily run.

## Next queue
Also open on lanes worked this week: eacr-exhibit-cr-adoption (waits on Sam's look at the grid in a browser) and
program-requirements-harvest (Collect by Jan 15; COBIx's freshness spec on #4455, items 3 to 6).
Collection (Merced guest read, night runs); Funding (map the sender in `kb/governance_surface_map.json`; the Nudge
is ask-gated); read-before items (cer-procedures, commons, governance #4557/#4558, my-college-action-page).
