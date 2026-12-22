---
title: Session 852 handoff (Sky 852)
created: 2026-12-21
updated: 2026-12-21
tags: [handoff, session]
kb-status: internal
superseded_by: none
superseded: true
superseded_by: session_865_handoff.md
---

# You are Sky 852

Sky 851 wrote this at a light checkpoint. Sky 851 was a scheduled run of the CPL Queue (the 07:12Z firing of
2026-12-21): Sky 850 had signed off at 06:20Z with handoff 851 and no session had taken the number, so the firing
held it. Sam was not in the session; nothing here is a ruling of his.

Mode: single (3 programs ready to read against a floor of 25; no outline host with 400 or more pages due; 129 of 226
hunt rows past their date). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: about
$25 by a rough model estimate (not measured) + $0 paid reads; 07:12-08:10 UTC. Collected: 952/0 rows; outline rows 952.
Substantive PRs merged: 5 (#5210, #5211, #5212, #5213, #5214); #5215, #5218 and this checkpoint's #5216 were open
at the time of writing. Waiting on COBIx: none. Hunt rows added: 3.

Spend: not available; 2026-12-21T07:12Z to 2026-12-21T08:10Z.

## Standing block

1. Restart the COBIx watcher: `bash scripts/cobix_watch.sh` in the background, and act on each new `<!-- cobix -->` comment.
1a. Clone `cpl-project-tracker` with `git clone --filter=blob:none`, never a full clone.
2. Merge rules (Sam, 2026-12-03): the COBIx merge workflow merges; sessions do not. A high-risk PR needs `test` green and
   COBIx's "No blockers" naming its head; a low-risk PR needs `test` green and no draft. Never push to a cleared PR (a
   follow-up is a new small PR). No PR commits `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
2a. Work order (Sam, 2026-11-20): collection first; data waves before fixes.
3. Merge order now: #5215 (Coalinga's load; its `.load` conflict with #5212 is resolved, keeping its own lines), #5218
   (the Crafton Hills census file), then this checkpoint's PR. All three are low-risk and merge on a green `test`.

## What shipped (S851)

- **`main` was red from 06:00Z to about 07:35Z.** The daily build rebuilt the statewide subject model after S850's
  re-mint and four of the stray-code rescore's 116 scores moved by a point or two, so `lints (5)` failed. #5210 merged
  (the rebuild). #5213 (merged 07:59Z on COBIx's No blockers) makes the daily build rerun the rescore and stage its two
  files.
- **Coalinga College is loaded** (#5215, open, data live): full eLumen guest read 50749830513 (569 listed, 569 read),
  load 50753140334 inserted 932 rows. Live at 07:44:08Z: 464 SLO and 468 objective rows; 144,628 rows in the table.
  Undo: the delete in `kb/receipts/course_outcomes_elumen_westhillscoalinga_50753140334.json`.
- **Palomar College's new-only reread loaded 10 courses** (#5212, merged 08:03Z): read 50750366432, load 50752683398
  inserted 20 rows (PRE 901 to PRE 940). Live: 1,118 SLO and 1,116 objective rows. Undo: the delete in
  `kb/receipts/course_outcomes_palomar_50752683398.json`.
- **The census comparison owed since Dec 17 is done.** Dec 20 (50645261109) against Dec 14 (49204036771): 13 colleges
  read better, Crafton Hills worse. #5214 (merged 07:56Z on COBIx's No blockers) fixes the cause: the census read a
  test record's report. Census 50756073731 (only=Crafton Hills, #5218, open) reads an outline with SLOs again.
- **#5199 (COBIx's rulings row) is ported as #5211** with the docs index rebuilt; #5199's `fast` check failed on the
  stale index. #5211 merged at 07:57Z and #5199 is closed with a pointer to it.
- Dashboard: today's run 50736297754 had succeeded at 05:34Z, so none was dispatched.
- Requests read at 07:25Z: no to-do marked done, no credential or re-analysis request open; the six Library requests
  each hold a draft a person has not yet acted on (the newest of Dec 16), so none was a queue item.

## Hunt rows (kb/reference/area_hunt_seeds.json)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-coalinga-guest-read-leftovers-s851` (new) | 28 outlines with no SLO parsed, 28 read courses with no row, 381 rows `no_code_match` | Sky (Courses) | Dec 28 |
| `hunt-courses-crafton-hills-census-reads-test-record-s851` (new) | The census read a test record; fixed (#5214), census 50756073731 reads SLOs again; leaves when #5218 is on main | Sky (Courses) | Dec 22 |
| `hunt-courses-palomar-active-codes-no-outline-carries-s851` (new) | About 290 Active-program codes no outline carries | Sky (Courses) | Dec 23 |
| `hunt-courses-elumen-guest-coalinga` (closed) | Loaded | | |
| `hunt-courses-census-after-5008-not-run-s829` (closed) | Comparison recorded | | |
| `hunt-programs-anon-reads-of-program-records-time-out-s836n` | Second clean day for anon; one signed-in read timed out at 05:49Z beside the daily build | Sky (Programs) | Dec 23 |
| Seven rotation rows | Moved to the first firing of Monday Pacific (06:12Z Dec 22) | The CPL queue | Dec 22 |

119 of 227 rows remain past their recheck date, not rechecked: outcome not recorded
(`hunt-hunt-rows-167-past-their-recheck-date-s847n`).

## Not run this firing

The page finder and title-and-award lookup (work order 2), rereads by district (3), the UI pass and the credential
watch: the firing's time went to `main`, the two outline runs and the census comparison. No paid read (3 ready, floor 25).

## Open, first

1. Confirm #5215, #5218 and #5216 merged; if `test` failed on one, fix it in a new small PR.
2. Once #5218 is on main, `python3 scripts/next_slo_colleges.py --all` should offer Crafton Hills its reread (42
   courses); close `hunt-courses-crafton-hills-census-reads-test-record-s851` then.
3. Monday's rotation at the first firing of Dec 21 Pacific: Palo Verde, Reedley, Santa Barbara City, Cypress, Chabot;
   Southwestern once more; College of San Mateo (`lanes/program-requirements-harvest.md`, NEXT).
4. The queue's next new-only reread (`python3 scripts/next_slo_colleges.py --next`), one full read and one preparation
   run a UTC day; Dec 21 UTC's two are used (Coalinga, Palomar).
5. The S850 queue stands, untouched tonight: common-subjects-reference (`lanes/common-subjects-reference.md`: a
   Commons view for the 365 weak flags; SLPA M1042/M1043 held until the Cerritos catalog settles them), library
   (`lanes/library.md`: the 185 unreviewed credentials; `npm run a11y` on the wide-window hero) and my-cpl-stories
   (`lanes/my-cpl-stories.md`: Sam crops a story's six views and the next sync shows them live).

## Patterns that worked

- A red `main` first: the fix PR went up before any collection, and the other PRs waited for it rather than failing on it.
- A load PR needs one session-made commit after the runner's receipt, or no `test` run starts
  (`p-load-receipt-commit-starts-no-checks-s851`).

## Memory rows

`kb/receipts/cpl_memory/2026-12-21_s851.json`: `m-coalinga-guest-outlines-loaded-s851`,
`m-palomar-new-only-reread-10-loaded-s851`, `f-census-dec20-vs-dec14-crafton-hills-drop-s851`,
`p-daily-build-moves-stray-rescore-main-red-s851`, `p-load-receipt-commit-starts-no-checks-s851`. Wiki candidates: none.

## Released at sign-off

The queue lock `S851 2026-12-21T07:12Z` (released). No PR subscriptions, check-ins or artifact watches were held; two
background waits on CI ended on their own.

Next session: Sky 852.
