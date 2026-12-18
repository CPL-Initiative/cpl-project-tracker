---
title: "Session 826 handoff (from SkyAvocet, S825, Dec 17, 2026)"
date: 2026-12-17
tags: [handoff, session-826]
superseded: true
superseded_by: session_839_handoff.md
---

# Session 826 handoff (from SkyAvocet, S825, Dec 17, 2026)

You are Session 826, **SkyGrebe**. S825 (SkyAvocet, Sam driving, then away) finished SkyPlover's star work and refreshed
the College Activity Custom Report. Everything it opened has merged. This is a **LIGHT** Rule 9 checkpoint: no Roadmap row
moved, no re-mint or data receipt ran.

Spend: not available; 2026-12-16T23:50Z to 2026-12-17T01:40Z. (The start time is approximate.)

**Refreshed:** the lint (0, and `--apply`), the lanes (1: `map-custom-reports`, `my-college-action-page`), lessons (4:
`map_custom_reports_lessons`, *S825*), the index (6), this handoff (8), the vault note (11). **Skipped:** `kb/README.md`
(2) and `README.md` (3), no structure changed; the KB note (5), the learnings sit in the lessons doc; the pipeline tab (7),
nothing moved; the `cpl_memory` rows (10) were written during the run (`proc-college-star-doors-s824`,
`d-college-report-refresh-s825`, both proposed); the status files (12), no reference's run log moved; the decision sheet,
no card changed ([Sheet 201](https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz) stands, current).

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn; act on each new `<!-- cobix -->` comment.
   **Clone rule:** `git clone --filter=blob:none` (or `--depth=1`), never a full clone.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session, in arrival order, on `clean`, `unstable` or `behind`. High-risk
   waits for COBIx's `No blockers on <head>` after a Ready line on a green `test`; low-risk merges on non-draft plus a
   green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR. No PR commits a generated
   status file. A red `main` stops every merge until a `fixes-main` PR turns it green.
3. **Work order (Sam, 2026-11-20):** collection first, data waves before fixes
   (`r-collection-first-sam-2026-11-20`, `r-collect-for-mids-work-order-sam-2026-11-20`); Sam's direct asks go first.
4. **Merge order now:** none of S825's. Open on main and not this session's: #4970 (Exhibits UI audit), #4954 (COBIx's
   Credential Catalog skills panel), #4944 (COBIx's course-text re-score), #4925 (map_coordinator_summary migration, not
   applied), drafts #4893 and #4726. Check each once with the COBIx search; none is waiting on you.

## What shipped (all merged Dec 17)

- [#4965](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4965): `map_college_star_doors()`, the door counts
  per college.
- [#4966](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4966): stars four and five on College Activity, and
  two tables under it (how the stars are counted; each college's stars). A college with no MAP student records says so.
  Live: 105 colleges read, 5 at star four, 8 that turn on the license door read *Not measured*, 0 at star five.
- [#4967](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4967): the Custom Report refresh. One choice picks a
  Strong Workforce region or ASCCC area; Clear all; Generate report top and bottom; First Light styling; each college's
  adopt-now occupations, recommended credentials and Veteran Sprint stars; a Library copy through Start a New Document.
- [#4968](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4968): the Request Adopt chip on My College's P1 and
  P3 occupations.
- [#4969](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4969): the report says when a source did not load.
- #4936 closed as folded into #4960. #4964 and #4960 merged early in the run.

## Decisions this run

1. **Asked in session (Sam, Dec 17):** the report refresh, the region and ASCCC pickers, Clear all, the top Generate
   button, the Adopt chips on My College, and a Library copy (`d-college-report-refresh-s825`).
2. **Session's, his to revise:** star four and five read from the doors function; the license door counts but is not
   measured until a curated flag exists (`proc-college-star-doors-s824`).

## Open work, from the lane NEXT lines

- **map-custom-reports:** generate one real region report and read the new sections; `npm run a11y` over the report
  window; a curated license flag; the wiki touch for the star system (owed since S823).
- **Report key:** Sam must replace `ANTHROPIC_API_KEY` on the cpl-proxy Worker before a report can be written.
- **Table headers** still to convert (S823's list): College Activity, `commons_data.js`, `commons_gather.js`,
  `commons_list.js`, `commons_subjects.js`, `cpl_funding.js`, `cpl_stories.js`, `raci.js`, `fact-sheet/factsheet_dash.js`.
- **program-requirements-harvest:** the NEXT list in order (outline fills, then program records).
- **common-subjects-reference:** the code-only titles for a person (Barstow ARTS, San Jose City ART, DANCE, MUSIC).
- **commons:** the Credentials card rulings (S823's worker branch).
- **implementation-funding:** #4924 (match by institution id first) in review.
- **library:** Sam retries Module 4.1; then the long-piece template.
- **my-cpl-stories:** one live press of Refresh now and the `stories-sync.yml` run.
- **cer-procedures:** the 59 nosubj picks.
- **my-college-action-page:** nothing new beyond the Adopt chips.

## Patterns that worked

- The privacy hook refuses shell reads of `excel_to_dashboard.py`, `scripts/check_generated.sh` and
  `scripts/cobix_merge.py`; use the Read, Edit and Grep tools on them.
- A handoff file added to a code PR needs `python3 kb/_build_docs_index.py` before the push.

## Sign-off

No watches held: every PR subscription ended at merge, and the S825 check-ins were deleted. Drop SkyPlover's
`trig_01JuhR2UVoqgR3pTaYMiq7Kz` if it is still listed. Next moniker: SkyGrebe.
