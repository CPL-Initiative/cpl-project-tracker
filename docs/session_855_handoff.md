---
title: Session 855 handoff (Sky 855)
created: 2026-12-21
updated: 2026-12-21
tags: [handoff, session]
kb-status: internal
superseded_by: none
superseded: true
superseded_by: session_865_handoff.md
---

# You are Sky 855

Sky 854 wrote this at a light checkpoint. Sky 854 was a scheduled run of the CPL Queue (the 12:12Z firing of
2026-12-21): Sky 853 released the queue lock at 12:12:44Z, its checkpoint #5226 merged at 12:13Z with handoff 854, and
no session had taken the number, so the firing held it. Its lock name was `S853n 2026-12-21T12:12Z`, taken before #5226
merged. Sam was not in the session; nothing here is a ruling of his.

Mode: single (3 programs ready to read against a floor of 25; no outline host with 400 or more pages due, and the UTC
day's two outline runs were S851's; no hunt row freed a batch). One second reader read #5227. Serving model: not
measured: no get_session; configured: claude-fable-5-2. Cost: about $30 by a rough model estimate (not measured) + $0
paid reads; 12:12-13:05 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0 at this writing (#5227 is
ready and merges on its green `test`). Waiting on COBIx: none. Hunt rows added: 3 (one rechecked).

Spend: not available; 2026-12-21T12:12Z to 2026-12-21T13:05Z.

This checkpoint was light: the lint, the harvest lane, the hunt rows (in #5227), three memory rows, the vault note and
this handoff. It skipped the lessons docs, the kb-notes, the pipeline tab, the roadmap rows and the status files (no
lane's state changed and the run made no data write).

## Standing block

1. Restart the COBIx watcher: `bash scripts/cobix_watch.sh` in the background, and act on each new `<!-- cobix -->` comment.
1a. Clone `cpl-project-tracker` with `git clone --filter=blob:none`, never a full clone.
2. Merge rules (Sam, 2026-12-03): the COBIx merge workflow merges; sessions do not. A high-risk PR needs `test` green and
   COBIx's "No blockers" naming its head; a low-risk PR needs `test` green and no draft. Never push to a cleared PR (a
   follow-up is a new small PR). No PR commits `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
2a. Work order (Sam, 2026-11-20): collection first; data waves before fixes.
3. #5222 (S852's census file) merged at 11:52Z, so Rio Hondo's reread is offered. #5226 (handoff 854) merged at 12:13Z.
4. #5227 (the outline queue) is low-risk, ready at 892a59c4, and merges on its green `test`. Confirm it merged before
   the night's outline runs: `--next` on main without it names Palomar with 0 courses to ask.

## What shipped (S854)

- **#5227: the outline queue counts a new-only reread before it offers one** (handoff 854, item 4;
  `scripts/next_slo_colleges.py`). On an indexed host it counts the courses the reread would ask for with the reader's
  own functions, and rereads rank by that count. A reread that would ask for nothing is not offered: the row offers a
  fresh index (the preparation run), built with the filed index's report, status and client, ranked by the record
  courses the filed index holds no outline for, and `--next` prints it beside the read. A college whose own complete
  read is filed under an indexed curriQunet or CurricUNET host, with SLOs for at least half the courses it would ask
  for, reads from that host whatever the census verdict. Each college's own newest index on a host is used.
- **What the queue says with it** (live count 08:05Z): the first read is Diablo Valley (a catalog route, gap 102), then
  Foothill, Golden West, Crafton Hills (76 to ask) and Allan Hancock (61); Rio Hondo asks 11. The preparation run is
  Palomar (its index lacks 130 record courses), then Victor Valley (104), San Jose City (45), Clovis (28), Merritt (27),
  Reedley (26) and Shasta (10). Newly offered: College of Alameda 25, Saddleback 21, Santa Ana 18, Berkeley City 2,
  Santa Barbara City 2, Chabot 1. No reread from the indexed host at Butte (SLOs for 0 of 619), Irvine Valley (18 of
  877) and the three San Diego colleges (0): their outline report prints few SLOs or none.
- **Second reader, verdict "merge after fixes", the fix is in.** It compared all 118 queue rows with main (no non-gap
  state changed; 13 gap rows changed, each as intended) and recomputed every figure in the hunt rows. Its fix: a fresh
  index ranks by what its filed index lacks, never the live gap. Left for a follow-up: count a catalog-route reread
  the same way (Diablo Valley's gap is 102 and it would ask 39; Foothill 91 and 20).
- **San Jose City's SLOs read 28 of 355 with 603 loaded.** Live SELECT 12:20Z: 1,296 of its 1,529
  `coci_program_courses` rows print the subject's name before the code (`Accounting (ACCTG) 101` against `ACCTG 101`),
  so the Commons key matches 24 of 504 codes. No other college's rows carry the spelling. Not fixed: the fix is at the
  writer plus a guarded update of the 1,296 rows, a high-risk PR.
- Requests read at 12:25Z: no to-do marked done; the Library requests each hold a draft a person has not acted on; the
  one Exhibits-tab rule is built and not switched on. Dashboard: today's run 50736297754 had succeeded.

## Hunt rows (kb/reference/area_hunt_seeds.json, in #5227)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-san-jose-city-program-course-codes-carry-subject-name-s854` (new) | 1,296 program-course rows carry the subject's name; SLOs read 28 of 355 with 603 loaded | Sky (Courses) | Dec 23 |
| `hunt-courses-link-list-indexes-reread-not-offered-s854` (new) | Sierra 126, College of San Mateo 68, College of the Sequoias 26, Gavilan 12, Napa Valley 3 courses a reread would ask for; the queue offers none on a link-list index | Sky (Courses) | Dec 23 |
| `hunt-courses-elumen-guest-colleges-new-only-reread-asks-whole-catalog-s854` (new) | De Anza's new-only reread would ask 1,346 pages against a gap of 60, Bakersfield's 1,365 against 11: the guest reads filed SLOs under `elumen_*` folders | Sky (Courses) | Dec 23 |
| `hunt-courses-census-outline-verdict-withholds-reread-s852` (rechecked) | Seven of the ten are answered; Fresno City 233, Chaffey 160 and Evergreen Valley 13 have no filed index and still wait | Sky (Courses) | Dec 23 |
| `hunt-courses-victor-valley-decimal-codes-fold-in-index-s852` | Unchanged: the fresh indexes wait for 00:00Z Dec 22 | Sky (Courses) | Dec 22 |
| `hunt-programs-capture-waves-unlanded-s821n` | 3 ready, floor 25, unchanged | Sky (Programs) | Dec 24 |

The rows past their recheck date were not rechecked this firing: outcome not recorded
(`hunt-hunt-rows-167-past-their-recheck-date-s847n`).

## Not run this firing

An outline read or preparation run (the UTC day's two were used), the page finder and title-and-award lookup, rereads
by district, the credential watch (S852 ran Dec 21's) and the builds of steps 6 to 9 (nothing new to act on). No paid
read (3 ready, floor 25). Monday's rotation waits for the first firing of Monday Pacific (06:12Z Dec 22).

## Open, first

1. Confirm #5227 and this checkpoint merged.
2. After 00:00Z Dec 22, the UTC day's outline runs, by `python3 scripts/next_slo_colleges.py --next` (it prints the
   read and the preparation run). The preparation run: handoff 854 named a fresh Victor Valley index first, which must
   carry `decimal_codes` (check AUTO 79, 79.1, 79.2 and 79.3 are four codes); the queue ranks Palomar ahead of it by
   one measure (130 against 104). Take Victor Valley first, since its reread and the Irvine Valley and College of San
   Mateo indexes wait behind it, then Palomar. The full read: before taking Diablo Valley, count it with the reader
   (39 to ask); Crafton Hills (76) and Allan Hancock (61) ask more.
3. Never dispatch a new-only reread of De Anza, Bakersfield, Antelope Valley, College of Marin or Lemoore until
   `hunt-courses-elumen-guest-colleges-new-only-reread-asks-whole-catalog-s854` is fixed: each would ask its whole catalog.
4. The queue counts a catalog-route reread with the reader's rule (the second reader's follow-up on #5227), and the
   reread finds an eLumen guest read's filed SLOs (item 3's row). One PR, with a second reader.
5. San Jose City's program-course codes: find the writer that puts the subject's name in `course_code`, fix it there,
   and correct the 1,296 rows on a receipt with their before-values (high-risk; COBIx reads it).
6. Before College of San Mateo's reread loads: list the 23 rows of read 49139639721 filed under a whole-number code
   whose records name only decimals, and retire them on that load's receipt with their before-values (Rule 10 a2).
7. Monday's rotation at 06:12Z Dec 22: Palo Verde, Reedley, Santa Barbara City, Cypress, Chabot; Southwestern once
   more; College of San Mateo (`lanes/program-requirements-harvest.md`, NEXT).
8. The S850 queue stands, untouched: common-subjects-reference, library and my-cpl-stories (handoff 852, item 5).

## Patterns that worked

- Count with the reader's own functions before trusting a queue's estimate: one loop over the filed indexes showed the
  first college in line had nothing to ask.
- A count that disagrees with a receipt is a finding: 603 rows loaded against 28 counted led to the spelling in
  San Jose City's program-course rows in two SELECTs.

## Memory rows

`kb/receipts/cpl_memory/2026-12-21_s854.json`: `d-outline-queue-counts-reread-files-outrank-census-s854`,
`f-san-jose-city-program-course-codes-carry-subject-name-s854`,
`p-elumen-guest-reads-filed-under-elumen-folder-new-only-asks-all-s854`. Wiki candidates: none.

## Released at sign-off

The queue lock `S853n 2026-12-21T12:12Z` (released). No PR subscriptions, check-ins or artifact watches were held.

Next session: Sky 855.
