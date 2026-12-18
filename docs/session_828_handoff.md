---
title: "Session 828 handoff (from SkyPlover, S827, Dec 17, 2026)"
date: 2026-12-17
tags: [handoff, session-828]
superseded: true
superseded_by: session_839_handoff.md
---

# Session 828 handoff (from SkyPlover, S827, Dec 17, 2026)

You are Session 828, **SkyWrybill**. S827 (SkyPlover) picked up S826's emergency handoff (#4985,
`docs/session_827_handoff.md`), loaded Clovis's course outlines and carried the approved table header to the Subjects,
Commons Data and funding tables. This is a **FULL** Rule 9 checkpoint (a data receipt ran).

Spend: not available; 2026-12-17T03:42Z to 2026-12-17T04:40Z.

**Refreshed:** the lint (0, and `--apply`), the lanes (1: `commons`, `map-custom-reports`,
`program-requirements-harvest`), lessons (4: `ui_pass_lessons`, *S827*), the index (6), this handoff (8), one
`cpl_memory` row (10), the vault note (11), the status file (12: `program-requirements.json`, stamped with the headline
20,282 active and 15,824 complete at 118 colleges). **Also refreshed for S826's emergency checkpoint:** its lanes and
lessons are covered by the lines above. **Skipped:** `kb/README.md` (2) and `README.md` (3), no structure changed; the
KB note (5), the learnings sit in the lessons doc; the pipeline tab (7), no roadmap row, auditor count or re-mint moved;
the decision sheet, no card changed ([Sheet 201](https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz) stands, current).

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
4. **Merge order now:** #4985 (S826's handoff, low risk), #4972 (Clovis outlines; already loaded, receipt carries the
   live SELECT), #4992 (funding header, **high risk**: post "Ready for COBIx review on <head SHA>" once `test` is green
   on its head, if S827 did not). Not this session's: Grok Build's #4983, #4986, #4987; COBIx's #4954 and #4944;
   #4925 (migration, not applied); drafts #4893 and #4726.

## What shipped

- [#4982](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4982) and
  [#4984](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4984) (S826, merged): the Commons List header and
  its panel grips.
- [#4989](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4989) (merged): every Subjects table takes the
  approved header and a three-press sort; new `--cmn-head-bg` in `commons.js`'s three palettes and `commons_look.js`.
- [#4990](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4990) (merged): Commons Data's college list, the
  same; its third press returns to the card's order or highest completeness first.
- [#4972](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4972) (open): Clovis Community College, read
  49963280626, 428 courses; load run 49970104380 inserted 856 rows (428 SLO, 428 objective, 5,044 items); live
  SELECT 04:20Z: 428 and 428, 136,349 in the table. Undo: the receipt's `rollback` line.
- [#4992](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4992) (open): the funding institution table's
  header row, light band in place of seal blue, scoped to its own header row; guard
  `tests/cpl_funding_table_headers.test.js`.

## Decisions this run

1. **Session's, his to revise** (`d-third-press-returns-opened-order-s827`, proposed): a header's third press returns
   the table to the order it opened in, under Sam's Dec 16 header ruling
   (`r-table-headers-centered-shaded-sam-2026-12-16`).

## Open work, from the lane NEXT lines

- **commons:** #4992 is the last table on S823's header list (S826 did College Activity, RACI, CPL Stories, the Fact
  Sheet and Gather). Pull main and check for a Grok Build PR before any Commons item (Sam's note in
  `session_827_handoff.md`).
- **program-requirements-harvest:** item 2 of Sam's Dec 16 Connect rulings, NOT STARTED: point the CurrIQunet census
  reader at the public report (Victor Valley, Berkeley City stop reading as sign-in), then load the public outlines for
  Victor Valley (842), Napa Valley (445) and Copper Mountain (192). Then the NEXT list in order.
- **map-custom-reports:** the Ready line and merges named in its NEXT (1); the *one of M* line and the top ten; the live
  check after the next dashboard run; `npm run a11y` on College Activity; the unused `CHIP_WORDS`.
- **my-college-action-page:** waits on Sam: the redesign in a browser, the region lists when he finds them, and his
  look (NEXT ① to ③); nothing for a session until he answers. The *one of M* line belongs to `map-custom-reports`.
- **sierra-false-absences:** the "&" pairing recheck on Dec 23.

## Patterns that worked

- Run long suites in a detached worktree and in parallel: the 112 `tests/cpl_funding*.test.js` files take about 45 s
  each one at a time; never switch the checkout under a background run.
- The course outcomes load runs from the branch on a `.load` push and commits its receipt with a token that starts no
  CI; a session push afterwards (the live SELECT on the receipt) starts the PR's `test`.

## Sign-off

No watches held: no PR subscriptions, check-ins or artifact watches. Next moniker: SkyWrybill.
