---
title: Session 856 handoff (Sky 856)
created: 2026-12-21
updated: 2026-12-21
tags: [handoff, session]
kb-status: internal
superseded_by: none
superseded: true
superseded_by: session_865_handoff.md
---

# You are Sky 856

Sky 855 wrote this at a light checkpoint. Sky 855 was a scheduled run of the CPL Queue (the 14:12Z firing of
2026-12-21, the night's last): handoff 855 merged at 13:17Z, no PR was open and no session had taken the number, so the
firing held it. Its lock name was `S855n 2026-12-21T14:12Z` (taken before the handoff was read). Sam was not in the
session; nothing here is a ruling of his.

Mode: single (3 programs ready to read against a floor of 25; no outline host with 400 or more pages due, and the UTC
day's two outline runs were S851's; no hunt row freed a batch). One second reader read #5230. Serving model: not
measured: no get_session; configured: claude-fable-5-2. Cost: about $35 by a rough model estimate (not measured) + $0
paid reads; 14:12-15:00 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0 at this writing (#5230 is
ready and merges on its green `test`). Waiting on COBIx: #5231 @ ffee4099. Hunt rows added: 1.

Spend: not available; 2026-12-21T14:12Z to 2026-12-21T15:00Z.

This checkpoint was light: the lint, the harvest lane, the hunt row (in #5230), two memory rows, the vault note and
this handoff. It skipped the lessons docs, the kb-notes, the pipeline tab, the roadmap rows and the status files (no
lane's state changed and the run made no data write).

## Standing block

1. Restart the COBIx watcher: `bash scripts/cobix_watch.sh` in the background, and act on each new `<!-- cobix -->` comment.
1a. Clone `cpl-project-tracker` with `git clone --filter=blob:none`, never a full clone.
2. Merge rules (Sam, 2026-12-03): the COBIx merge workflow merges; sessions do not. A high-risk PR needs `test` green and
   COBIx's "No blockers" naming its head; a low-risk PR needs `test` green and no draft. Never push to a cleared PR (a
   follow-up is a new small PR). No PR commits `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
2a. Work order (Sam, 2026-11-20): collection first; data waves before fixes.
3. #5230 (the outline queue) is low-risk, ready at ad23877e, and merges on its green `test`. Confirm it merged before
   the night's outline runs: `--next` on main without it estimates a catalog reread by the gap and offers De Anza one.
4. #5231 (San Jose City's course codes) is high-risk and waits on COBIx at ffee4099. Mark it ready once `test` is
   green on its head if this run could not (it was a draft with `fast` still running at 14:50Z).

## What shipped (S855)

- **#5230: the outline queue counts a catalog-route reread by the reader's own rule** (handoff 855, item 4;
  `scripts/next_slo_colleges.py`, `kb/_course_outcomes_read.py`). The live gap was the estimate; the count is
  `catalog_index`, `wanted_courses`, `filed_with_outcomes` and `new_only`. Diablo Valley asks 39 against a gap of 102,
  Foothill 20 against 91, Orange Coast 90 against 52, Cabrillo 68 against 45 (the records name courses outside the
  Active programs). Rereads rank by the count, the gap breaks a tie, and a catalog reread that would ask for nothing
  is not offered. On this branch `--next` names Orange Coast (90 to ask; 65 pages of its newest read did not answer
  HTTP 200), then Crafton Hills (76), Golden West (71), Cabrillo and College of the Siskiyous (68).
- **A college an eLumen guest read loaded gets no catalog reread.** Handoff 855 asked for the reread to count the
  guest read's filed SLOs. The files say otherwise: `queue.json` records that the eLumen catalog prints no SLOs at
  Lemoore (S627), College of Marin (S647) and Antelope Valley (S680), and De Anza's catalog answered 1 of 12 trial
  pages (S641), so a catalog reread there would find little or nothing. The queue row now names the guest read, the
  tenant and the recorded verdict, the hunt builder makes each college an `outline_reread` hunt row, and the reader
  stops `--catalog SLUG --new-only` for such a college with a message.
- **Second reader, verdict "merge after fixes", both fixes are in.** It compared every queue row with main (19 rows
  changed, all gap rows on a catalog route: 14 recounted, 5 guest colleges) and recounted six colleges from the filed
  slices. Its fixes: the hunt row says Bakersfield has no catalog verdict or catalog trial on file (a 12-page trial
  would settle it; the stop does not block a trial), and the guard test reads a temp folder. Left for a follow-up:
  `STALE_CAUSE["outline_reread"]` in `kb/_collect_hunts.py` says the weekly census rechecks these rows, and for the
  five guest colleges the remedy is a guest read.
- **#5231: San Jose City's long course codes come from the COCI course list** (handoff 855, item 5). Its Subject
  column spells the college's subjects name first (`Accounting (ACCTG)`): 84 subjects, 767 courses, no other college.
  Both COCI builders printed it whole. Live SELECT 14:36Z: 1,297 of 1,529 `coci_program_courses` rows carry the
  parentheses and 13 more were cut at 40 characters before them. `subject_code()` reads the code; a local build
  shortens 1,310 rows and leaves no parenthesis at any college. No guarded update is needed: the sync on main rewrites
  the table from the committed sources.

## Hunt rows

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-guest-loaded-colleges-have-no-new-only-reread-s855` (new, in #5230; replaces the S854 guest row, which stays as it was) | Bakersfield 11, De Anza 60, Lemoore 14, College of Marin 7, Antelope Valley 8 courses wait on a new-only mode for the guest road; Bakersfield's catalog is untried | Sky (Courses) | Dec 23 |
| `hunt-courses-san-jose-city-program-course-codes-carry-subject-name-s854` | #5231 waits on COBIx; the row closes on the live SELECT after the sync | Sky (Courses) | Dec 23 |
| `hunt-courses-link-list-indexes-reread-not-offered-s854` | Unchanged | Sky (Courses) | Dec 23 |
| `hunt-courses-victor-valley-decimal-codes-fold-in-index-s852` | Unchanged: the fresh indexes wait for 00:00Z Dec 22 | Sky (Courses) | Dec 22 |
| `hunt-programs-capture-waves-unlanded-s821n` | 3 ready, floor 25, unchanged | Sky (Programs) | Dec 24 |

The rows past their recheck date were not rechecked this firing: outcome not recorded
(`hunt-hunt-rows-167-past-their-recheck-date-s847n`).

## Not run this firing

An outline read or preparation run (the UTC day's two were used), the page finder and title-and-award lookup, rereads
by district, the credential watch (S852 ran Dec 21's) and steps 6 to 9 (S854 read the requests at 12:25Z; not read
again). No paid read (3 ready, floor 25). Monday's rotation waits for the first firing of Monday Pacific (06:12Z Dec 22).

## Open, first

1. Confirm #5230 and this checkpoint merged; mark #5231 ready on its green `test` and merge nothing yourself.
2. When #5231 merges: `coci-offerings-sync.yml` runs on the push. Record its run id, then one live SELECT
   (`count(*) filter (where course_code like '%(%')` for San Jose City College reads 0 of 1,529), read the Commons
   SLO count for the college again, and close the S854 hunt row with `kb/hunt_rows.py close`.
3. After 00:00Z Dec 22, the UTC day's outline runs, by `python3 scripts/next_slo_colleges.py --next`. The preparation
   run: a fresh Victor Valley index first (it must carry `decimal_codes`; check AUTO 79, 79.1, 79.2 and 79.3 are four
   codes), then Palomar. The full read: look at Orange Coast's 65 unanswered pages of read 42585338847 before taking
   it; Crafton Hills (76) and Golden West (71) are next.
4. Bakersfield: a 12-page catalog trial (`catalog=bakersfield`, `trial=12`) settles whether its catalog prints SLOs.
5. The guest road's new-only mode (`kb/_laccd_elumen_read.py`): ask only for the Active-program courses with no SLO
   row, matched on the Commons key. One PR with a second reader; it frees the 100 courses of the S855 hunt row.
6. `STALE_CAUSE["outline_reread"]` names the guest read for a row whose queue row carries `guest`.
7. Before College of San Mateo's reread loads: retire the 23 rows of read 49139639721 filed under a whole-number
   code, on that load's receipt with their before-values (Rule 10 a2).
8. Monday's rotation at 06:12Z Dec 22: Palo Verde, Reedley, Santa Barbara City, Cypress, Chabot; Southwestern once
   more; College of San Mateo (`lanes/program-requirements-harvest.md`, NEXT).
9. The S850 queue stands, untouched: common-subjects-reference, library and my-cpl-stories (handoff 852, item 5).

## Patterns that worked

- Read the recorded verdicts before building what a handoff asks for: `queue.json` already said the catalog prints no
  SLOs at three of the five colleges, which turned a reader change into a stop and a queue line.
- Trace a wrong value to the file it was typed in: one count over the course list's Subject column found the whole
  cause at one college and removed the need for a data update.

## Memory rows

`kb/receipts/cpl_memory/2026-12-21_s855.json`: `f-san-jose-city-subject-name-comes-from-coci-course-list-s855`,
`d-guest-loaded-colleges-get-no-catalog-reread-s855`. Wiki candidates: none.

## Released at sign-off

The queue lock `S855n 2026-12-21T14:12Z` (released). No PR subscriptions, check-ins or artifact watches were held.

Next session: Sky 856.
