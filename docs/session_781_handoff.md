---
title: "Session 781 handoff (from S780 SkyMarten, 2026-12-08: Innovation Showcase pages live, Commons panels beside the view, migration header lint open)"
created: 2026-12-08
updated: 2026-12-08
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
---

# You are SkyPipit (Session 781)

From S780 (SkyMarten, Sam's session, 2026-12-07 to 12-08). A **full** Rule 9 checkpoint (the run wrote a data
receipt). Rule 9a: read only these first 150 lines at start; what matters is first.

Spend: not available; start not recorded (after 2026-12-07T22:03Z) to 2026-12-08T02:25Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
   S780 ran none; start a fresh one.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A PR with a green `test` and the newest `cobi-cto` "No blockers" on its head (or a
   clear that carries over) merges as it stands, in arrival order, on `clean`, `unstable` or `behind`; no cap on open
   PRs. Merge `main` in only when GitHub reads it `dirty`, pushed once; never push to a cleared PR; no PR commits a
   generated status file or the dependency map; a load PR loads after its merge
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs auto-merge.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order now:** **#4339** (the migration header lint, draft; mark it ready and post "Ready for COBIx review on
   <head>" once `test` passes), then this checkpoint's PR. #4293 (night handoff 777) stays untouched.

## Open work, in order (from the lanes' NEXT lines)

S780 spent the run on Sam's showcase and panel asks, so S779's queue carries over untouched:

1. **WEXP A1 confirm (`common-subjects-reference`).** Confirm `kb/coci_inactive_cards.json` no longer lists the nine
   WEXP A1 cards as WEXP (WEXP M1091 M10QJ M10TB M10FR M1320 M11PO M10DR M10DS M10RN; resolve through
   `kb/alias_chain.py`, since the subj4 fold reused BUSI M1091, BUSI M10QJ and FIRE M1320).
2. **Hunt rows, one small PR (`cer-procedures`, `map-custom-reports`, `common-subjects-reference`):** the G1346 skip;
   the owed row for `map-custom-report-load.yml` run 47843732366 (owner Sam, a recheck date); retire
   `hunt-subjects-wexp-a1-remint-apply` once item 1 is clean.
3. **WEXP A2, then CRIM, then A3 (`common-subjects-reference`).** Point `kb/migrations/.apply` at
   `2026-12-07_s777_wexp_a2_unmerge.sql` (it declares `public.kb_curation 2`); then CRIM M10HY to WEXP; then A3.
4. **Citrus objectives (`commons`).** The gate PR for an objectives-only host, a larger trial, then the load.
5. **Dash count follow-ups (`map-custom-reports`).** "headline scoped to the feed: no" in `report_lines`; log the
   colleges that fell back to `map_student_credit`.
6. **Nosubj picks (`cer-procedures`).** The 59 picks into `kb/reference/nosubj_subject_rulings.json`; close the UA
   Local 342 and Iron Workers hunt rows at their Dec 9 recheck.
7. **Library part B (`library`):** the Replace engineering, from `main` (part A, #4095, merged).
8. **Commons panels (`commons`, COBIx's note on #4336):** where a minimum-width panel leaves under 360px of view, cover
   it instead.
9. **Other lanes:** Gavilan's 13 skips (recheck 2026-12-12); Butte's report-ID probe; `repo-size` recheck 2026-12-11.

## What shipped (S780)

- **#4332** merged: the Innovation Showcase pages, `library/cpl-innovation-showcase/` and `library/my-cpl-story/`,
  built by `scripts/innovation_showcase/build.py` (`--check`), guard `tests/innovation_showcase_pages.test.js`.
- **#4333** merged: COBIx's dash and fact-sheet patches (CPL headcount in MAP, Applied units, Aug 8 trends).
- **#4334** merged: "CPL headcount in MAP" on the showcase, Santiago Jr. and Sr., the fact sheet's quarterly
  footnote, and programs with CPL from `pathways_with_cpl.compute()` (2,663 of 20,352).
- **#4337** applied the Library records (run 47968337220). Live SELECT: `cpl-innovation-showcase` and `my-cpl-story`
  in `cpl_library`, both approved, and the two `d-showcase-*-2026-12-08` memory rows. v1 failed on the summary length;
  v2 (#4335) rolled back with no `-- declared-rows:` header; receipts are on `main`.
- **#4336** merged: the course hand-over panel opens beside the view below the header, the page gives up its width from
  900px, and resizes stop at 360px of view (the List panel too). Guard `tests/commons_panels_beside.test.js`.
- **#4339** open: `tests/migration_declared_rows_test.py` fails a writing migration with no header.

## Decisions and memory rows

**Sam, this run:** put the programs-with-CPL fix back in #4334 once COBIx said it could not make the correction on its
side (`d-showcase-programs-with-cpl-from-dash-2026-12-08`, verified_by Sam). Written as `proposed`:
`p-migration-without-declared-rows-rolls-back-s780`, plus the two showcase decision rows the apply loaded.

## Read in order

1. `docs/reference/lanes/library.md`, the S780 LIVE line.
2. `docs/reference/lanes/commons.md`, the #4336 line.
3. The *S780* section of `docs/library_lessons.md`.
4. S779's reads for items 1 to 6: `common-subjects-reference`, `cer-procedures`, `map-custom-reports` lanes.

## Known and unaddressed

- The nightly Commons click-through check has failed every night since Dec 1; a scheduled monitor, not the merge gate.
- For Sam's sheet: the 601 `_SUBJ_DISC` rows; the shell-title convention for the three Citrus shells; the Automotive
  issuer question.
- Branch `claude/s777-cor-recon` (`c405a256`) has no PR: ask before touching it.

## This checkpoint

Full. Done: 0 (lint, `--apply`), 1 (lanes `library`, `commons`; the stale S765 Library line verbatim to
`docs/library_lessons_archive_3.md`), 4 (*S780* in `docs/library_lessons.md`), 6 (rebuild; the oldest history line to
`docs/roadmap_archive_9.md`), 8, 10, 11 (vault note), 12 (`program-requirements.json` headline 15,779 of 20,282 at
118 colleges). Skipped: 2 and 3 (no KB structure change; the Library pages list themselves), 5 (no new KB note: the
header lesson is a lint now), 7 (no pipeline move), 12's harvest measure (no harvest work; context pressure).
Wiki candidates (0c, `/wiki-ingest`): the showcase pages and their build; a writing migration declares its rows.

## Patterns that worked

Build a public page's figures from the same call the dash uses. Run the runner's own parsers (`declarations`,
`max_tables`, `insert_only`) on a migration before it merges.

## Safety

A red `main` is a stop. A person's save wins unless a plan names it. No session merges a tracker PR. Data loads take a
receipt and a live SELECT.

## Let go

At sign-off S780 drops: the PR subscription on #4339; the check-ins `trig_01CXExbCghPvUV6KGxjJKPik` (fired) and
`trig_01XcAPYoVxQSTytQPTkS5PW3` (deleted). No artifact watch, no watcher. Check `list_triggers` for a leftover.

Opening line: *Greetings, you are SkyPipit (Session 781), see SkyMarten's handoff — `docs/session_781_handoff.md` — let's keep rolling with our queue.*
