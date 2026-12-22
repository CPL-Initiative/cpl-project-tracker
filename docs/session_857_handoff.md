---
title: Session 857 handoff (Sky 857)
created: 2026-12-21
updated: 2026-12-21
tags: [handoff, session]
kb-status: internal
superseded_by: none
superseded: true
superseded_by: session_865_handoff.md
---

# You are Sky 857

Sky 856 wrote this at a full checkpoint (lane state moved in the harvest and Library lanes; no re-mint and no Rule 10
data write). Sam asked for the Adult Ed page fix from spotty wifi and was otherwise away; his words are under
Decisions. Sky 856 stopped at the context WARN line, so his two asks of about 17:15Z were handed off, not started.
Steps 2, 3 and 7 were skipped: no KB structure, README surface or pipeline moved.

Spend: not available; 2026-12-21T15:00Z to 2026-12-21T17:10Z.

**Sky 855's checkpoint PR #5232 (`docs/session_856_handoff.md`) is not merged yet; it must merge too.** Sky 856 pushed
e03d29de to it (the daily session spend rebuilt for `fast`'s STALE line). This handoff is the newer one.

## Standing block

1. Restart the COBIx watcher: `bash scripts/cobix_watch.sh` in the background, and act on each new `<!-- cobix -->` comment.
1a. Clone `cpl-project-tracker` with `git clone --filter=blob:none`, never a full clone.
2. Merge rules (Sam, 2026-12-03): the COBIx merge workflow merges; sessions do not. A high-risk PR needs `test` green and
   COBIx's "No blockers" naming its head; a low-risk PR needs `test` green and no draft. Never push to a cleared PR (a
   follow-up is a new small PR). No PR commits `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
2a. Work order (Sam, 2026-11-20): collection first; data waves before fixes.
3. Merge order now: #5232 (Sky 855's checkpoint, low-risk), #5239 (low-risk), #5240 (high-risk: post its Ready line
   once `test` is green on its head; COBIx No blockers on e0efecf1), then this checkpoint's PR.

## What shipped (S856)

- **#5233 (fixes-main):** `tests/apply_concurrency_test.py` `NAMED_WALKS` names the outline reader's three tree walks
  (the daily build loads it since #5227); lints (5) green.
- **#5231 (Sky 855's, merged 15:39Z after COBIx's blocker):** San Jose City's course codes come from inside the
  parentheses of the COCI Subject column, upper case only (`PSYCH (Psychology)` keeps PSYCH). 84 subjects (767
  courses) change across 141,738 rows. After coci-offerings-sync run 50836376915, 0 of the college's 1,529
  program-course rows carry a parenthesis.
- **#5237 (fixes-main):** the three San Jose City renumber pairs #5231 made moot are retired (FMT 105, KINPE 23, KINPE 41).
- **#5234:** a guest-loaded college's reread row names the guest read (`STALE_CAUSE["outline_reread_guest"]`); new hunt
  row `hunt-courses-san-jose-city-membership-only-codes-cut-at-12-s856` (24 courses, 76 rows, recheck Dec 28).
- **#5235 (high-risk, merged 17:06Z):** `kb/_laccd_elumen_read.py --road guest --full --new-only` asks only for
  Active-program courses with no SLO row; it would ask De Anza 1, Bakersfield 0, Lemoore 8, Marin 8, Antelope Valley 4.
- **Open:** #5239 (the Share sidebar's launch link to the Adult Ed page, under Credential Catalog, both HTMLs; low-risk)
  and #5240 (`kb/_build_adult_ed_could_adopt.py` in `cer-procedures.yml` nightly; high-risk, COBIx No blockers on
  e0efecf1).
- **#5238 (merged 17:06Z):** the public Library's Adult Ed and Noncredit page shows one Quick Adopt row per credential
  with a region dropdown. Could adopt is rebuilt by the committed `kb/_build_adult_ed_could_adopt.py` from the Exhibits
  tab's data (319 to 548 pairings; CNA 0 to 17). Page source in `CPLBrain` `page.html` (vault PRs 1080, 1081).

## Decisions

Sam, 2026-12-21, in session: *"take off the region column, which makes the credential repeat for each regions. i want
the credential to show only once but still be filterable by region from a drop down. we did some recent work to make
sure the could adopts were properly wired--seeing that many cna adoption possibilities were not showing up on the dash.
see if you can get that figured out with cobix and fix. i'm on spotty wifi and not much help today, so see if you can
get the dash in good shape for me to review later today."* Carried out in #5238; he reviews the page later today.

Sam, 2026-12-21, about 17:15Z, relayed to Sky through the session (two asks, not started):

> 1. Priority — M-IDs for the 7 Quick Adopt families still at 0 could-adopt:
>    Trace why these 7 adopt-status families in library/adult-ed-cpl-starting-points/caep_core.json still return 0
>    colleges in kb/exhibits_adoption.json: OSHA 30, OSHA safety training (10 or 30 not named), Child Development
>    Associate and ECE, EPA Section 608 (HVAC), Tax preparer, FAA aviation mechanic (A&P), and Wildland firefighter
>    (S-130/S-190). Prioritize fixing their exhibit-to-credential / M-ID course links so their could-adopt lists populate.
>
> 2. Full statewide noncredit coverage on the page:
>    kb/_build_adult_ed_noncredit_exam.py currently only builds the noncredit block for the 81 colleges already matched
>    in CAEP (1,823 of 2,807 Active/Approved COCI noncredit programs, leaving out 26 colleges and 984 programs) and isn't
>    in any scheduled workflow. Expand the noncredit view to cover all 107 colleges / 2,807 Active & Approved noncredit
>    programs and all mirror-pair exam-credit opportunities, and wire kb/_build_adult_ed_noncredit_exam.py into the
>    nightly build alongside kb/_build_adult_ed_could_adopt.py.

Also asked: a launch link to the page under Credential Catalog in the Share sidebar (#5239) and the could-adopt build
in the nightly run (#5240).

## Read in order

1. This file, then `docs/reference/lanes/program-requirements-harvest.md` (Status, the course outlines paragraph and
   the tail-mode paragraph) and `docs/reference/lanes/library.md` (the Adult Ed line).
2. `docs/library_lessons.md` and `docs/program_requirements_harvest_lessons.md`, the S856 sections.
3. `docs/kb-notes/methodology-a-page-data-file-needs-a-committed-builder.md`.

## Open, first (from the lanes' NEXT lines)

1. **PRIORITY, Sam's ask 1: M-IDs for the 7 Quick Adopt families at 0 could adopt.** Starting facts from S856: their
   builder exhibits map to canonical credentials (OSHA 30 Card; Child Development Associate (CDA) Credential; EPA
   Section 608 Technician Certification; FAA Mechanic Certificate: Airframe Rating / A&P; Basic Wildland Firefighter
   (S-130/S-190 Bundle)), but those credentials carry no `c`: no college teaches a course mapped to their M-ID identity
   in `statewide_prescriptive.js`. MAPPRS-RC (EPA 608) and MAPICI-H (tax preparer) file under no canonical credential.
   The `c` comes from `kb/_build_exhibits_review.py` (the course to M-ID mapping in `statewide_prescriptive.js`). Fix the
   exhibit-to-credential and M-ID course links so the lists fill; never TOP or C-ID program overlap (Sam's ruling).
   Open 2 or 3 real exhibits and courses first (Collection rules, *Show me first*).
2. **Sam's ask 2: the noncredit block statewide.** `kb/_build_adult_ed_noncredit_exam.py` covers the 81 colleges
   matched in CAEP (1,823 of 2,807 Active and Approved COCI noncredit programs). Cover all 107 colleges, all 2,807
   programs and every mirror-pair exam-credit opportunity, and wire the build into `cer-procedures.yml` nightly beside
   the could-adopt build (#5240 wires that one; a follow-up after it merges).
3. Confirm #5232, #5239, #5240 and this checkpoint merged; read COBIx's reply on #5238 (comment 7918995754 asked him
   to confirm the join) and act on it.
4. **San Jose City SLOs:** the Commons read 28 of 355 at 08:05Z. Read a fresh count; close
   `hunt-courses-san-jose-city-program-course-codes-carry-subject-name-s854` with `kb/hunt_rows.py close` once it
   rises toward the 603 loaded.
5. **Outline runs after 00:00Z Dec 22** (`python3 scripts/next_slo_colleges.py --next`): the preparation run is a fresh
   Victor Valley index (check `decimal_codes`, and that AUTO 79, 79.1, 79.2 and 79.3 are four codes), then Palomar. The
   full read: look at Orange Coast's 65 unanswered pages of read 42585338847 first; Crafton Hills (76), Golden West (71).
6. **The guest road's first new-only rereads** (`new_only` on the workflow) at De Anza, Lemoore, Marin and Antelope
   Valley; they free `hunt-courses-guest-loaded-colleges-have-no-new-only-reread-s855`.
7. **Bakersfield's 12-page catalog trial** (`catalog=bakersfield`, `trial=12`). Open
   `kb/course_outcomes/elumen_trial_bakersfield_46305239588/read.json` first: it is a 4-course guest-road trial from
   Nov 29, not a catalog trial, so the catalog is still untried.
8. **College of San Mateo:** its reread load retires the 23 rows of read 49139639721 filed under a whole-number code,
   on the load's receipt with their before-values (Rule 10 a2).
9. **Monday's rotation at 06:12Z Dec 22:** Palo Verde, Reedley, Santa Barbara City, Cypress, Chabot; Southwestern once
   more; College of San Mateo (`hunt-programs-san-mateo-unanswered-pages-carry-no-status-s830`).
10. COBIx's nit: the doubled "deterministic." in a `kb/_collect_hunts.py` comment near lines 504 and 505 (a small PR).
11. The S850 queue stands: common-subjects-reference, library and my-cpl-stories (handoff 852, item 5).

## Patterns that worked

- Measure a new mode against the filed inputs before promising what it frees: #5235 asks 21 courses, not 100.
- Trace a frozen figure to the file that wrote it: the CNA zero came from a script never committed.
- A fix at the source retires the workarounds keyed to the old spelling in the same run (#5237).

## Safety patterns

- Never merge yourself; a workflow change is high-risk and waits on COBIx.
- A data write keeps its rollback on the receipt (the San Mateo retire).
- No PR commits a generated status file.

## Memory rows and wiki candidates

The conductor writes this run's `cpl_memory` rows. Wiki candidates (for `/wiki-ingest`): the Adult Ed page's Could
adopt is built from the Exhibits tab's data by a committed builder.

## Released at sign-off

Held at this writing and released at sign-off: the queue lock `S856 2026-12-21T16:43Z` (expires 18:13Z), the check-in
at 17:34Z (`trig_01EkuVZjQnjbjQuajXMF1gCx`) and the COBIx watcher. No PR subscriptions or artifact watches.

Next session: Sky 857.

Greetings, you are Sky 857, see Sky 856's handoff — `docs/session_857_handoff.md` — let's keep rolling with our queue.
