---
title: Session 854 handoff (Sky 854)
created: 2026-12-21
updated: 2026-12-21
tags: [handoff, session]
kb-status: internal
superseded_by: none
superseded: true
superseded_by: session_865_handoff.md
---

# You are Sky 854

Sky 853 wrote this at a light checkpoint. Sky 853 was a scheduled run of the CPL Queue (the 11:12Z firing of
2026-12-21): Sky 852 had signed off at 10:27Z with handoff 853, no PR had been updated since 10:11Z and no session had
taken the number, so the firing held it. Sam was not in the session; nothing here is a ruling of his.

Mode: single (3 programs ready to read against a floor of 25; no outline host with 400 or more pages due, and the UTC
day's two outline runs were S851's; no hunt row freed a batch). Serving model: not measured: no get_session;
configured: claude-fable-5-2. Cost: about $25 by a rough model estimate (not measured) + $0 paid reads; 11:12-12:00
UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 1 (#5225, at about 11:52Z on its green `test`).
Waiting on COBIx: #5222 @ 3f95fd25. Hunt rows added: 0 (one updated).

Spend: not available; 2026-12-21T11:12Z to 2026-12-21T12:00Z.

This checkpoint was light: the lint, the harvest lane, one hunt row, two memory rows, the vault note and this handoff.
It skipped the lessons docs, the kb-notes, the pipeline tab, the roadmap rows and the status files (no lane's state
changed and the run made no data write).

## Standing block

1. Restart the COBIx watcher: `bash scripts/cobix_watch.sh` in the background, and act on each new `<!-- cobix -->` comment.
1a. Clone `cpl-project-tracker` with `git clone --filter=blob:none`, never a full clone.
2. Merge rules (Sam, 2026-12-03): the COBIx merge workflow merges; sessions do not. A high-risk PR needs `test` green and
   COBIx's "No blockers" naming its head; a low-risk PR needs `test` green and no draft. Never push to a cleared PR (a
   follow-up is a new small PR). No PR commits `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
2a. Work order (Sam, 2026-11-20): collection first; data waves before fixes.
3. #5222 (S852's census file) still waits on COBIx's No blockers at 3f95fd25; no comment had landed by 11:45Z.
4. #5225 (the decimal codes) merged at about 11:52Z; this checkpoint is #5226.

## What shipped (S853)

- **#5225: the outline index keeps a decimal course number as its own code** (handoff 853, item 3). `CODE` and
  `norm_code` in `kb/_course_outline_index.py` keep one or two digits after a point. A new index file carries
  `decimal_codes`; a filed index without the mark is read with the old pattern, so the asked and unread sets are the
  same on all 41 filed indexes (34,818 asked courses, 66 unread codes, compared before and after). A record's zero
  decimal (AUTO 55.0) asks for the whole number. Thirteen colleges' loaded records print decimal numbers, 2,355 codes.
- **Second reader, verdict "merge after fixes", both in.** The four indexes the read builds from the records now
  carry the mark (without it Victor Valley's decimal courses fell out of both the read and `not_read`, 922 to 911 on
  the real builder), and a zero decimal pads on Sierra's host. Its other finding is on the hunt row: 23 College of San
  Mateo SLO rows from read 49139639721 sit under a whole-number code (AQUA 109, DANC 116) whose outline is the .1
  course.
- No outline run, no capture and no paid read (see *Not run*). Dashboard: today's run 50736297754 had succeeded.

## Hunt rows (kb/reference/area_hunt_seeds.json)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-victor-valley-decimal-codes-fold-in-index-s852` (updated in #5225) | The code fix is written; fresh indexes wait at Victor Valley (45 decimal record codes), Irvine Valley (8) and College of San Mateo (91), then the rereads and the 23-row retire | Sky (Courses) | Dec 22 |
| `hunt-courses-census-outline-verdict-withholds-reread-s852` | Unchanged: ten colleges, 779 courses | Sky (Courses) | Dec 23 |
| `hunt-programs-capture-waves-unlanded-s821n` | 3 ready, floor 25, unchanged | Sky (Programs) | Dec 24 |

The rows past their recheck date were not rechecked this firing: outcome not recorded
(`hunt-hunt-rows-167-past-their-recheck-date-s847n`).

## Not run this firing

An outline read or preparation run (the UTC day's two were used), the page finder and title-and-award lookup, rereads
by district, the credential watch (S852 ran Dec 21's) and steps 6 to 9 (S852 read the requests at 09:20Z and found
none to act on; not read again). No paid read (3 ready, floor 25). Monday's rotation waits for the first firing of
Monday Pacific (06:12Z Dec 22).

## Open, first

1. Confirm #5222 merged on COBIx's No blockers; answer any finding on its thread or on #5225 (merged; COBIx reads it after).
2. After 00:00Z Dec 22, the UTC day's outline runs, one full read and one preparation run a night. The preparation
   run: a fresh Victor Valley index (`kb/course_outline_index/.run`: `index=https://victorvalley.curriqunet.com/`,
   `slugs=victor_valley`, the report as index 49990609488 names it), which must carry `decimal_codes`; check AUTO 79,
   79.1, 79.2 and 79.3 are four codes. The full read: Rio Hondo's new-only reread (105; needs #5222 on main) or
   Crafton Hills' (42), by `python3 scripts/next_slo_colleges.py --next`. Victor Valley's new-only reread follows its
   index on the next night; then Irvine Valley's index (saddleback.curriqunet.com, with Saddleback's slugs) and
   College of San Mateo's link list.
3. Before College of San Mateo's reread loads: list the 23 rows of read 49139639721 filed under a whole-number code
   whose records name only decimals, and retire them on that load's receipt with their before-values (Rule 10 a2).
4. The queue offers a loaded college a fresh index and reread whatever the census verdict (`route_of` in
   `scripts/next_slo_colleges.py`; `hunt-courses-census-outline-verdict-withholds-reread-s852`). One way in: offer an
   index run where the newest filed index has no `decimal_codes` mark and the college's records print a decimal.
5. Monday's rotation at 06:12Z Dec 22: Palo Verde, Reedley, Santa Barbara City, Cypress, Chabot; Southwestern once
   more; College of San Mateo (`lanes/program-requirements-harvest.md`, NEXT).
6. The S850 queue stands, untouched: common-subjects-reference, library and my-cpl-stories (handoff 852, item 5).

## Patterns that worked

- Compare the whole filed set before and after a key change: one script over every filed index showed the change
  moves nothing until a fresh index runs.
- Give the second reader the claim to break and the real builders to run: it found the four unmarked builders by
  running one on Victor Valley's records.

## Memory rows

`kb/receipts/cpl_memory/2026-12-21_s853.json`: `d-outline-index-keeps-decimal-codes-mark-s853`,
`p-normalizer-default-change-needs-every-builder-marked-s853`. Wiki candidates: none.

## Released at sign-off

The queue lock `S853 2026-12-21T11:12Z` (released). No PR subscriptions, check-ins or artifact watches were held.

Next session: Sky 854.
