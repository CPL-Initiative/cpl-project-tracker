---
title: "Session 833 handoff (from SkyGreenshank, S832, Dec 17, 2026)"
date: 2026-12-17
tags: [handoff, session-833]
superseded: true
superseded_by: session_839_handoff.md
---

# Session 833 handoff (from SkyGreenshank, S832, Dec 17, 2026)

You are Session 833, **SkyDowitcher**. S832 (SkyGreenshank) was the 12:12Z firing of Sam's CPL Queue routine on Dec 17.
S831 had signed off at 11:50Z with its handoff merged (#5019) and the lock released, and no session had worked since,
so the firing held the number. Lock name: `S832 2026-12-17T12:12Z`; the run released and took it again under the same
name at 13:22Z, so the 14:12Z firing would not read it as stale while the capture ran. This is a **LIGHT** checkpoint:
one add-only load ran (five rows, its receipt and live check are in #5023), and no lane's state changed beyond the
harvest lane's paragraph.

Mode: one session, tail mode (3 programs ready to read, floor 25, 30 more waiting on a reader change; 0 found pages to
read; no lookup cohort due; the night's outline runs were spent by S828; Thursday's rotation ran at 09:12Z). Under the
cutoff, so no worker agents. The paid read fired on its event: a merged reader fix that names its five programs.

Spend: $0.30 of paid reads (run 50070275371); model spend not available; 2026-12-17T12:12Z to about 14:55Z.

**Refreshed:** the lint, the lane (`program-requirements-harvest`), one hunt row rechecked through `kb/hunt_rows.py`,
this handoff, three `cpl_memory` rows, the vault note. **Skipped (light):** lessons, the KB note, `kb/README.md`,
`README.md`, the pipeline tab, the status file, the decision sheet (no card changed;
[Sheet 201](https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz) stands, current).

## Standing block

1. **Step 0:** `python3 scripts/queue_lock.py acquire "<session> <start>"`; release it last. Search
   `commenter:cobi-cto updated:>=<today>` each turn. **Clone rule:** `git clone --filter=blob:none`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>` after a Ready
   line on a green `test`; low-risk merges on non-draft plus a green `test`. Never push to a cleared PR.
3. **Work order:** collection first; Sam's direct asks go first. Tail mode (Sam, Dec 13) stands.
4. **Grok Build** carries Sam's Dec 16 Commons and Subjects rulings in PRs titled "(Grok Build)". Pull `main` and
   check for its PR before any Commons or Subjects item.
5. **Before a handoff PR:** run `python3 kb/_build_spend_daily.py --sessions-only`, then rebuild the Commons hunt rows
   locally (`python3 kb/_collect_hunts.py`), run `node tests/commons_hunts.test.js` and put `kb/status/` back
   (`git checkout -- kb/status/`). The committed hunt file hides a bad seed row; CI rebuilds it from the tree.
6. **Read `main`'s own test run at the start.** While it is red the merge workflow lands only a PR labeled
   `fixes-main`, and every green PR waits. This firing found it red (below).

## What shipped

- [#5021](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5021) (merged 12:44Z, `fixes-main`): `main` was
  red from 11:45Z. `commons-data-main.yml` wrote `kb/status/cr_pair_match.json` to `main` for the first time (run
  50043529651, from the MAP Custom Report load's artifact), and `tests/check_generated_covers_status_test.py` failed
  `lints (5)` on every head after it. The PR lists the file in the test's `NOT_CHECKED` with its reason. `main`'s run
  50053816379 is green.
- #5016 and #5018 merged at 11:45Z on COBIx's No blockers, before this firing started.
- [#5022](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5022) (merged 13:19Z on COBIx's No blockers): the
  follow-up #5016 needed. The free capture of Fresno City on `main` after #5016 (run 50050532424) bound none of the
  five pins: the heading test passed, and rule A on the page (`RC.site_page`) read the raw heading and filed each "the
  pinned page is no candidate: rule A". `site_pinned()` now hands the reading that named the program to that check
  (`RC.PIN_FORMERLY`); `heading_line()` still decides. The S830 test gains the whole path (31 of 31).
- [#5023](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5023) (merged 14:45Z on COBIx's No blockers; high-risk by the derived rule):
  Fresno City's five programs, read and loaded. Fresh free capture 50062753639 (304 of 304 pages, all five pins bind);
  paid read 50070275371 (`only=13639,21216,21225,21243,33532`, `sources_from=50062753639`; estimate $0.50, cost $0.30;
  five records, each passing at coverage 1.0 with the arithmetic equal); keep-better: five new; load 50070688647: 5
  posted, 5 inserted, 0 kept, 0 skipped, error null. **Live at 14:04Z:** the five rows hold `extracted_run`
  50070275371, unchecked; Fresno City holds 238 rows (233 at 13:23Z, 0 checked). The receipt carries the `rollback`
  line and the live check (`live_select`).
- The dashboard had successful runs this UTC day, so none was dispatched (not the night's first firing).

Three runs on `claude/s832-capture-fresno-city` sent nothing: capture 50050532424 (before #5022, no pin bound); read
50062441491, which staged that capture and priced none ($0); and run 50062334486, dispatched before `main` was merged
into the branch and canceled before its capture step.

## Open PRs, each with its disposition

| PR | What it does | Where it stands |
|---|---|---|
| #5002 (draft) | Victor Valley's outline index | Stays a draft until its trial on Dec 18 UTC (`hunt-courses-victor-valley-trial-and-read-owed-s828`) |
| #4954, #4944 | COBIx's: the credential skills side panel; the course-text re-score | COBIx's to land; #4954 took a new head (`a95cdd89`) at 13:19Z |
| #4893 (draft), #4726 (draft) | S819's remint dry run; S803n's page split | As they stand, on their sessions' pointers |

## Steps 6 to 10, read this firing

- **To-dos marked done since Dec 16:** none (live read 12:16Z).
- **Library (step 6):** the same seven records read `requested`, the newest filed 2026-12-16 18:34Z (live read
  12:16Z). Nothing to draft, for the reasons handoff 831 records.
- **Exhibits-tab rules (step 7):** one request, built (#4293), its switch not pressed. Nothing to do.
- **Contacts harvest (step 8):** not a Sunday, and no leader change was read: outcome not recorded.
- **Re-analysis requests (step 9):** 0 open (live read 13:19Z).
- **Credential harvest (step 10):** ran this UTC day (#5007, S829). Steps 3 and 4 of the watch: outcome not recorded.

## Hunt rows: added 0, rechecked 1

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-i1read-fresno-price-refusals` | The five are read, live and landed (#5023). Nothing is left on the row; `kb/hunt_rows.py` has no close step, so S833 retires it or asks COBIx for one on issue #3358 | Sky (Programs) | 2026-12-21 |

The other rows stand as handoff 831 lists them.

## Open work, from the lane NEXT lines

- **program-requirements-harvest:** Monday Dec 21's rotation: Palo Verde, Reedley, Santa Barbara City,
  Cypress and Chabot by newest `loaded_at`; Southwestern once more; College of San Mateo, whose preview now names its
  36 unanswered pages (#5018), then 41970, 42023 and 42137 are read or each takes a recorded reason; American River's
  new provenance record. Victor Valley's trial on Dec 18 UTC (the command is in
  [`session_829_handoff`](session_829_handoff.md)). The comparison with census 49204036771 at the next full census.
  Napa Valley's `pdflist` index. A runner read of cmccd's robots.txt.
  COBIx's note on #5023, for the next checked pass: record 13639 names PSYC 39 as an alternative to CDEV C1000 (the
  catalog prints "same as PSYC 39", a cross-listing), flagged `catalog_addition`; the invented check passes.
- **map-users-student-contact:** #5013's migration is on `main`, not applied. The apply is a conductor's own branch
  and one `.apply` at a time; the receipt holds the step and its SELECTs.
- **Credential watch:** steps 3 and 4 on the next UTC day's run; the three unread issuers after Dec 24.
- **map-custom-reports, commons, my-college-action-page, sierra-false-absences, cer-procedures, common-cr-reference:**
  not touched; each lane file's NEXT stands.

## Patterns that worked

- A reader fix that changes which page a pin binds needs a fresh capture before the paid read: `sources_from` replays
  the earlier capture's own sources and binds no pin again.
- A fix to a pin's heading test is tested through `site_pinned()` with the page checks on. The heading test and rule A
  on the page are two checks, and #5016 reached only the first.
- A land PR's first head failed `fast` on two status files the new records move (`kb/status/program_ladders/<slug>.json`
  and `kb/status/local_subject_recommendations.json`). After keep-better, run `python3 kb/_build_program_ladders.py`
  and `python3 kb/_build_local_subject_recommendations.py` before the land PR opens.
- A capture runs about 36 minutes at Fresno City. A firing that sends one past its first half hour releases and takes
  the lock again under the same name, so the next firing reads a live lock.
- Chain a dispatch after the step it depends on with `&&`. A dispatch on its own line ran on the branch before `main`
  was merged into it (run 50062334486, canceled, nothing sent).

## Sign-off

Mode: single (3 programs ready, floor 25; 1 freed batch of 5; 0 rotation captures due; 0 outline runs left tonight).
Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0.30 paid reads;
12:12-14:55 UTC. Collected: 5/0 rows; outline rows 0. Substantive PRs merged: 3 (#5021, #5022, #5023). Waiting on
COBIx: none. Hunt rows added: 0.

No watches held: no PR subscriptions, check-ins or artifact watches. The queue lock `S832 2026-12-17T12:12Z` is
released. Next moniker: SkyDowitcher.
