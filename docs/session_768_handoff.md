---
title: "Session 768 handoff (from S767 SkyNumbat, 2026-12-03: SkyView batch 1 merged, the false Citrus copies dropped, S766's checkpoint fixed)"
created: 2026-12-03
updated: 2026-12-03
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_773_handoff.md
---

# You are SkyBilby (Session 768)

From S767 (SkyNumbat, the *Citrus/Desert shared control numbers* session, 2026-12-03 01:35Z to 03:45Z), which ended
before its checkpoint; SkyBilby ran it at the start of S768. **A light checkpoint**: no Roadmap row moved, no re-mint, no
Rule 10 data load. Written: the lint, lanes `skyview-ccr-interface` (batch 1 and the Citrus drop now LIVE, COBIx's three
follow-ups as an Open line, the lane back under 20,000 bytes: the 2026-09-22 rulings moved verbatim to
`docs/ccr_atlas_lessons_archive_2.md`, the rung invariants to `docs/reference/skyview_invariants.md`),
`common-subjects-reference`, `commons`, `cer-procedures`; lessons *S767* in `docs/ccr_atlas_lessons.md`; INDEX; this
handoff; the status file; the vault note. Skipped: 2, 3, 5 (no KB note crossed the bar), 7 (the Pipeline tab did not
move). It also carries **S766's checkpoint (#4103, closed for this PR)** with COBIx's nine items on it fixed (below).

Spend: not available; 2026-12-03T01:35Z to 2026-12-03T04:40Z.

## Open with the standing block

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`
   comment. Read a PR's whole thread (`gh api repos/O/R/issues/N/comments --paginate` and `.../pulls/N/reviews
   --paginate`) in the same step as the merge; the merge-read hook refuses a merge without it.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merge rules (Sam, 2026-12-03, 5:23 and 5:30 AM PT; these replace this handoff's older lines on "at most 3 open",
   "one update from `main` right before a merge", "a fresh No blockers" and "re-merge `main`, rebuild
   `collect_hunts.json`", which are superseded):** `test` (the fan-in job of *JS tests*) succeeded on the head, plus the
   newest `cobi-cto` `Verdict: No blockers on <head>`, or one that carries over (later commits only merged `main` or
   rebuilt generated status files). Merge cleared PRs as they stand, at once, in arrival order (`clean`, `unstable`
   or `behind`), with no cap on open PRs. Merge `main` in only when GitHub reads a PR `dirty`, push once, and wait for
   COBIx's carry-over. Never push to a cleared PR; a follow-up is a new small PR. Never commit
   `kb/status/collect_hunts.json` (or `commons_data.json`, its sidecars, `priority_items.json`) in a PR: main builds
   them. A load PR is reviewed once and loads after its merge. A PR touching `kb/migrations/` or `.apply` is merged by
   hand; no dependency-map rebuild inside a PR; a red `main` is a stop
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)).
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`;
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order** (COBIx's verdicts as of 04:30Z Dec 3): this checkpoint PR; **#4094** (No blockers on `2d7597e2`) then
   **#4096** (No blockers on `9c355ab7`; re-merge `main`, rebuild `collect_hunts.json`: superseded, item 2); **#4100** (new head `37562a93`, Sam's card owners; needs COBIx's verdict); **#4104** (No blockers on `fad04d04`); **#4107** (No blockers on `a44c3451`); **#4095** (No blockers on
   `997cc305`). Each needs one update from `main` first, then a fresh "No blockers" on the new head (superseded by
   Sam's 2026-12-03 rulings, item 2: a cleared PR merges as it stands). With blockers:
   **#4101** (re-merge `main`: #4105 changed `prototype/ccr_universe.js`), **#4102**, **#4106**. The census branch
   `claude/s766-weekly-census` (`c3894361`) has no PR yet. Whichever of #4100 and #4102 merges second re-keys the
   `cobi_area_bots.json` cards and their test.

## Corrections this checkpoint made (COBIx on #4103)

- The re-mint evidence hold is Collect hunt row `hunt-subjects-remint-evidence-bar` (owner Subjects, Sam rules; recheck
  2026-12-09; examples ADS 190 X, AG-AB 104, AG-EH 132 X).
- Sam's 4:23 PM PT Dec 2 words cover the Credit-label fold; his 8:16 PM PT ruling covers Isolate's drop targets
  (`prototype/ccr_universe.js` and the lane re-cited, `skyview.html` rebuilt). Memory row
  `r-skyview-college-filter-sam-2026-12-02` split by time in two guarded UPDATEs, receipt
  `kb/receipts/cpl_memory_s768_skyview_row_fix_2026-12-03.sql`, logged in `cpl_memory_log`.
- Sam, 8:16 PM PT Dec 2: Priority List card owners. Credentials card to the Credentials bot; Plan stays a COBIx and
  Clarity roll-up with no sweep bot; Programs, Courses and Connect as designed. Done on #4100's head `37562a93` (main
  merged in, `held_cards` empty; tests pass); waits on COBIx. #4102, landing second, re-keys the cards.
- The Sierra ghost-row delete is Sheet 183 card 6, Nov 12; COBIx read its scope on Dec 2 as covering the 89 rows.
- `kb/receipts/cpl_memory_s766_checkpoint_rows_2026-12-02.sql` now holds a SELECT dump of the six rows.
- `docs/reference/sam_rulings.md` carries S766's rulings (3:09, 3:20/3:22, 3:30, 3:43, 3:45 and 4:18 PM PT Dec 2) and
  Sam's two of 8:16 PM PT.

## What shipped (S767)

Merged: **#4108** (`4d52bf6f`): 110 College of the Desert courses that the COCI list export also files under Citrus
College are dropped from the ingest and from SkyView, pinned in `kb/reference/coci_false_college_rows.json`; three
`area: skyview` hunt rows, recheck 2026-12-09. **#4105** (`b50e8006`, merged by S768): SkyView batch 1, drop aim,
staged moves kept in localStorage, saved moves overlaid from `kb_curation`, the C-ID rule on Save, Credit-label keys.

## Read in order

1. `docs/reference/lanes/skyview-ccr-interface.md` (Drops, saves and the C-ID rule; Citrus / Desert; NEXT's Open line).
2. `docs/reference/lanes/commons.md` OPEN (S766); `common-subjects-reference.md` OPEN (S766) and the re-mint NEXT.
3. `docs/session_767_handoff.md` for S766's rulings and carried items.

## Open work, in order (the lanes' NEXT lines)

1. **#4094, then #4096** (`commons`, `program-requirements-harvest`): then the `.load`, SLOs and programs of study; the
   paid read's records PR from its own branch.
2. **Re-mint readiness** (`common-subjects-reference`): after #4096, rerun `kb/_mid_outcomes_compare.py --source live`
   without writing; then type C members only; hunt rows for the 151 M-IDs needing outline text; item 4 waits on the
   hunt row above.
3. **#4100 and #4102** (`commons`): #4100 (`37562a93`) carries Sam's 8:16 PM card owners and waits on COBIx; the Phase 1 Dates 15px buttons: check `main` before blaming #4102.
4. **#4101** (C-ID pattern folds): re-merge `main`, owner text reads Courses, clear COBIx's blockers.
5. **The weekly census** (`program-requirements-harvest`): open the PR for `claude/s766-weekly-census`.
6. **Credential batch 1, #4106** (`cer-procedures`): clear its blockers; the Sierra 89 APPLY (`confirm_count=89`,
   `allow_unaliased=false`) after COBIx checks the plan, between the 06:17, 09:17 and 12:17 UTC rebuilds.
7. **SkyView** (`skyview-ccr-interface`): COBIx's three follow-ups (recheck 2026-12-10), then the later batch; the three
   readers still showing the false Citrus rows (`chatbox_college_courses`, `subject_courses/citrus.json`,
   `coci_lookup_data.js`).
8. **Allan Hancock's paid read:** 34 dispatches left; reuse `sources_from`.
9. **ESL monthly pass, overdue** (lint): `python3 kb/_esl_monthly_pass.py --session 768`.
10. Carried from handoff 766: the noncredit chip PRs A to C (`nc-learning-partners`), Library part B (`library`), the
    migration-runner follow-up and COBIx's Commons follow-ups (`commons`).

## Patterns that worked

A finished session's PR is finished by the next one: merge on the gate, fix the review's items on a new branch, close
the old PR with a pointer. A hold becomes a hunt row in the same PR that names it.

## Safety

Never a bare `git stash`. Never route around a permission denial or a hook refusal. A human-verified memory row changes
only by an explicit, receipted UPDATE.

## Let go

S767 held no subscriptions at its end. S768 subscribed to #4105 and dropped it after the merge; it watches this
checkpoint PR until it merges.

Opening line: *Greetings, you are SkyBilby (Session 768), see SkyNumbat's handoff — `docs/session_768_handoff.md` — let's keep rolling with our queue.*

## Night run (S768n), 2026-12-03

The CPL Queue routine's 06:12Z firing. No session was live (last PR update 05:15Z, no run in flight), S768 had worked
since this handoff, so the run is S768n: no moniker, no `session_769_handoff.md`. A light checkpoint: the lint, the lane
`program-requirements-harvest` (NEXT (2), one sentence), memory receipt
`kb/receipts/cpl_memory_s768n_rows_2026-12-03.sql` (3 rows, applied and read back), the vault note, this section.

**Mode: one session.** Counts at the start: 222 pinned pages to read at 35 colleges (item 1's paid read, one lane); 1
stale reread owed (Mission, its link unchecked); lookup candidates not counted (no committed list of what remains);
outline queue 2 trials and no host with 400 pages due; 8 open PRs. Only one lane had 25 programs due, so COBIx's
provisional cutoff gives one session.

**`main` is red, and #4112 fixes it (waits on COBIx).** The dashboard run this firing dispatched (47048583974, commit
`929d59c1`) carried Sam's Dec 2 saves into the committed data, and four tests that pinned the earlier state fail on
every head holding `main`: `subject_rule_families_test` (CCSF HLTH 5000 now reads `guarded`), `commons_page_clarity`
and `commons_subjects_held` (the held file now holds shell titles only, so no held job), `ccr_confidence_rules_test`
check 6 (held rule W accepts Kinesiology for KINE M1663 against Sam's 2026-11-09 move). `main` passed at `dea5539b`.
#4112 (`claude/s768n-fixes-main`, labeled `fixes-main`) updates the four and adds `hunt-courses-rule-w-wrong-accept`
(owner Sky, recheck 2026-12-05). Check 6 is the one judgment call, written up on the PR for COBIx: applied rules stay at
zero wrong, a rule with a wrong accept stays in `HELD_RULES` with its hunt row. **No load PR merges before #4112.**

**Merged (3), each on a green `test` and COBIx's "No blockers" on the head `main` was merged into:** #4104
(`15b315d5`); #4095 (`8dd97898`; the merge kept `main`'s moved lane text and the mock paragraph, docs index rebuilt);
#4094 (`162b7be9`; both sides' hunt seeds kept, 122 rows, `collect_hunts.json` rebuilt). All three merged before the
red was seen; their CI ran on heads that held `main` from before `929d59c1`.

**Open PRs, in the order to land them (the seeds file `kb/reference/area_hunt_seeds.json` makes it serial):**
1. **#4112** fixes `main`. Then re-merge `main` into each below; keep both sides' seed rows, run
   `python3 kb/_item1_round.py` and `python3 kb/_collect_hunts.py`, never hand-merge the built file. *Superseded by
   Sam's 2026-12-03 rulings (standing block, item 2): re-merge `main` only where GitHub reads a PR `dirty` (a seeds
   conflict is one), and never commit `collect_hunts.json`; main builds it.*
2. **#4096** (Mt. SAC outlines): `main` merged in at `1c413ef8` (124 seed rows, `mid_readiness.json` rebuilt, its seven
   tests pass locally); COBIx's "No blockers" is on `9c355ab7`. It needs `main` once more after #4112, then the `.load`.
3. **#4107** (Adult Ed student link): cleared on `a44c3451`; not yet updated from `main` (it conflicts in the seeds).
4. **#4110** (the weekly census, new): `claude/s766-weekly-census` held #4098's pre-squash commits and conflicted in
   seven files, so its two census commits are cherry-picked onto `claude/s768n-weekly-census`. Census 46997695085 moves
   Evergreen Valley, Reedley and Butte from skip to `index`. Needs COBIx. The old branch is superseded.
5. **#4106** (credentials batch 1): COBIx's blocker fixed at `fa546a8a` (`name_key()` keeps a level in parentheses; 235
   merges; EPA Section 608 Type I and Type II are two rows; a test pins it) and answered on the thread. Still owed: the
   merge of `main` (seeds, `adopt_data.json`, `adopt_more.json`), the adopt and `exhibit_cert_links.json` rebuild, and
   hunt row H5's wording.
6. **#4111** (Foothill outlines, new): below.
7. **#4101** (C-ID pattern folds) and **#4102** (the Collect bottom bar): not touched. Each has COBIx's blockers open
   and conflicts with `main` (#4101 in 14 files, among them `prototype/ccr_universe.js` and `skyview.html`).

**Collection.** Live at 07:22Z: `program_requirement_records` 19,172, `course_outcomes` 85,139. Tonight's reads are
filed on their branches and **not loaded yet**: 24 program records for $1.52.
- **Item 1's paid read.** Run 46984555809 (Allan Hancock, from `claude/s765-item1-paid-read`) failed at the price step
  after a 2 h 37 m capture: 15 of the 20 pinned programs had no text and `only=` refuses a run that names one. It sent
  nothing to the model. A retry with `sources_from=46984555809` (47055452579) was refused too, since `sources_from`
  takes only the capture filed on the branch; $0. So each college gets a free capture first (`extract=0`) on its own
  branch from `main`, `claude/s768n-item1-<slug>`, then a paid read naming only the pinned programs its
  `capture_preview.json` lists under `would_extract`.
  - **Read and filed (paid):** Bakersfield 8 of 9 pinned (capture 47055557095, read 47059682102, $0.50; 09248 had no
    text); Victor Valley 14 of 17 (47055534705, 47059686015, $0.92; 04942, 07532, 10798 had none); Napa Valley 2 of 8
    (47055572426, 47059689995, $0.10; 03686, 03698, 19942, 19943, 19947, 35806 had none).
  - **Captured, nothing to read:** College of Marin 0 of 29 (47055519287: the capture's `site_pins` is null, so no item 1
    pin was tried on its eLumen catalog); San Jose City 0 of 13 (47055541453; its one `would_extract` program, 18738,
    was refused as `not_found` by read 47059694973, $0).
  - **Captures still running at sign-off:** Allan Hancock 47057203039, Pasadena City 47055527124, Butte 47055549566,
    Fresno City 47055564796, Cabrillo 47055579792.
  - **The next firing:** run the land PR's recall test over the three filed colleges, then `step=load` for each and one
    land PR (after #4112); read the five captures and dispatch their paid reads the same way; 25 colleges are not
    started (the three RCCD colleges share one host and go one at a time; Foothill waits for its outline read to end).
- **Course outlines (step 11).** Foothill's 12-page trial (47053910510) parsed 9 of 9 pages that answered; objectives
  print. Its full read is running in four slices (47057296881) on `claude/slo-foothill`, #4111. **The next firing:** when
  every slice is filed, run `tests/course_outcomes_objectives_standing_test.py`, then write `.load` with `host=foothill`.
  Long Beach City's trial is the next preparation run.

**Hunt rows (8 added tonight; 1 in the seeds on #4112, 7 here until #4112 merges and the seeds file is free).**

| Source | What | Reason | Examples | Found | Owner | Recheck |
|---|---|---|---|---|---|---|
| `kb/_ccr_confidence_score.py`, rule W | A held rule's wrong auto-accept | 1 wrong in 3 on the decided cards after the nightly sync | KINE M1663; the excused word "nutrition"; KINE M1933 (base band) | 2026-12-03 | Sky (Courses) | 2026-12-05 (in the seeds, #4112) |
| College of Marin, item 1 pins | 29 pins never tried | The capture's `site_pins` is null on its eLumen catalog; a reader fault until shown otherwise | 03367, 03368, 21959 | 2026-12-03 | Sky (Programs) | 2026-12-04 |
| San Jose City, item 1 pins | 13 pinned programs with no text | 12 unbound; 18738 listed under `would_extract` yet refused as `not_found` | 06200, 08863, 18738 | 2026-12-03 | Sky (Programs) | 2026-12-04 |
| Allan Hancock, Bakersfield, Victor Valley, Napa Valley pins | 25 pinned programs with no text | The pinned page gave no course list, or the pin did not bind | Hancock 05844; Napa 19942 (`listed_twice` with 03685); Victor Valley 04942 | 2026-12-03 | Sky (Programs) | 2026-12-04, Hancock after capture 47057203039 |
| Item 1's paid read | 24 records filed and not loaded; 5 captures unread; 25 colleges not started | `main` is red; the runner pool was full | Bakersfield 8, Victor Valley 14, Napa Valley 2 | 2026-12-03 | the queue | next nightly; updates `hunt-programs-unlanded-item1-paid-read` |
| Course outline census run 47053682171 | A second census this UTC day | Pushing #4110's branch changed `kb/course_outline_census/.run` and started it; the permission check denied the cancel | It will file a census on `claude/s768n-weekly-census` | 2026-12-03 | the queue | next nightly: keep the newer census file or drop it from #4110 |
| #4101 and #4102 | Two PRs with COBIx's blockers open | Courses and Commons build work, behind collection tonight | #4101 stale folds skipped silently; #4102 two bases on the Programs line | 2026-12-03 | Sky (S768) | 2026-12-04 |
| #4106 | Its merge of `main` and adopt rebuild | Waits on #4112, #4096 and #4107 landing the seeds | `adopt_data.json`, `adopt_more.json`, hunt row H5's wording | 2026-12-03 | Sky (the queue) | next nightly |

**Decided tonight (yours to revise):** check 6's new shape (`d-held-rule-wrong-accept-stays-held-s768n`); a free
capture before every item 1 paid read (`f-paid-read-needs-free-capture-first-s768n`); the census on a fresh branch.
**Pitfall:** `p-nightly-sync-reddens-tests-pinning-presync-data-s768n`.

**Let go.** The run held no PR subscription, check-in or artifact watch. It leaves running: the five captures above,
the Foothill read 47057296881, census run 47053682171, and CI on #4110, #4111, #4112 and #4113. It asked to cancel
three runs to free runners for #4112 (the second census and two CI runs that fail on red `main`); the permission check
denied it, and nothing was canceled.

Mode: single (222 pinned pages at 35 colleges in one lane; 1 stale reread; 2 outline trials; 8 open PRs). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $1.52 paid reads; 06:12-07:50 UTC. Collected: 0/0 rows live (24 program records filed, not loaded); outline rows 0. Substantive PRs merged: 3. Waiting on COBIx: #4112 @ e6fe59ec (cleared and merged by the 09:12Z firing; #4110 had Blockers on 3ce1ced1 and #4096 No blockers on 1c413ef8, corrected per COBIx on #4113). Hunt rows added: 8.

### The 09:12Z firing (S768n, same night)

The 06:12Z firing had signed off (07:50Z) and left its runs for this one; the PR update at 09:11Z was COBIx's review
and the run in flight was the Hancock capture it left, so no session was live and this firing went on as S768n.

**Mode: one session.** Counts at the start: item 1's lane (24 records filed and not loaded, 5 captures to read, 25
colleges not started); 1 stale reread owed (Mission, link unchecked); the outline queue's one host (Foothill, 1,253
pages read, 61 not answered); 8 open PRs. One lane with 25 programs due, so COBIx's provisional cutoff gives one
session.

**Merged (2), each on a green `test` and COBIx's "No blockers" on its head:** #4112 (`b0d79de1`), which turned `main`
green again (`test` passed on `0ea7fb01`), and #4113 (`0ea7fb01`).

**Collected: 39 program records, live.** `program_requirement_records` read 19,172 at the start and 19,211 at 09:59Z
(one live SELECT; the six colleges' keys read 9, 14, 2, 6, 3 and 5). All add-only, no row replaced. The land is
**#4115** (`claude/s768n-item1-land`), with each receipt and its one-line undo.

| College | Paid read | Load | Inserted | Note |
|---|---|---|---|---|
| Bakersfield | 47059682102 ($0.50) | 47076792902 | 9 | the ninth is 09237, a committed record with no live row |
| Victor Valley | 47059686015 ($0.92) | 47076797988 | 14 | |
| Napa Valley | 47059689995 ($0.10) | 47076802646 | 2 | |
| Cabrillo | 47076021007 (estimate $0.60) | 47076976421 | 6 | 06362 reads Nursing 2.0's page (hunt row) |
| Fresno City | 47076892984 (estimate $0.30) | 47078541518 | 3 | 5 of 8 refused at the price step (hunt row) |
| Allan Hancock | 47078673351 (estimate $0.50) | 47079452164 | 5 | 42208 and 42210 skipped by the loader's hard rule |

Pasadena City (capture 47055527124) and Butte (47055549566) list nothing to send. Free captures started for the next
six, each on `claude/s768n-item1-<slug>` from `main`: Mt. San Antonio 47079691236, Golden West 47079701898, Rio Hondo
47079711858, San Diego City 47079721352, Santa Ana 47079732307, Santa Barbara City 47079742587. **The next firing:**
read each `capture_preview.json`, dispatch a paid read of the `would_extract` programs whose `was_method` is
`not_found`, drop any the price step refuses and dispatch again, then `step=load` and a second land PR. 19 colleges are
not started (Foothill after its outline reread; the three RCCD colleges and the Coast district one at a time).

**Course outlines.** #4111 (Foothill): COBIx's blocker is fixed at `668c264c`. A 404 is read again with the number's
zeros dropped (`course_url_alternates`, `retry_alternates`; the row keeps `report`, `report_first` and
`reports_tried`); the retry sits outside `read_one` and `read_courses`, so the parser fingerprint stays `2629a09a`;
fixture test (5) in `tests/cor_route_templates_test.py`. The loader takes a host's newest read whole, so the fix is a
full reread, not a 50-page patch: run **47078468453** (4 slices, queued behind the six captures at 10:00Z). **The next
firing:** when every slice is filed, count the pages still not 200 (each a hunt row), run
`tests/course_outcomes_objectives_standing_test.py`, then write `.load` with `host=foothill` once COBIx clears the
head. No outline row loaded tonight; `course_outcomes` reads 85,139.

**Open PRs, in the order to land them:**
1. **#4096** (Mt. SAC outlines) @ `475067cc`: `main` merged in, both sides' seeds kept (125 rows), `collect_hunts.json`
   rebuilt, `test` green, marked ready. The merge resolved a conflict, so it waits on COBIx's re-review. Then `.load`.
2. **#4115** (the item 1 land) @ `18df10d6`: new; CI running at sign-off.
3. **#4110** (the weekly census) @ `e5bb9c71`: COBIx's blocker fixed. Every outline skip is a hunt row or a named
   exemption (`SKIP_EXEMPT`: the two Continuing Education Credit labels, Cal State LA); Yuba and Woodland hold rows;
   test (7) reads `next_slo_colleges --all`. `main` merged in, the hunts file rebuilt (252 rows). Marked ready before
   its `test` finished; the next firing checks it.
4. **#4111** (Foothill) @ `668c264c`: `test` green; waits on COBIx and on the reread.
5. **#4107** (Adult Ed student link): cleared on `a44c3451`; it conflicts in the seeds, so it takes `main` once, after
   #4096 lands. `seeds_resolve` steps: keep both sides' rows, set `totals.rows` to the row count, join the two `_edits`
   sentences, run `python3 kb/_collect_hunts.py` to test, and do not commit `collect_hunts.json` (Sam, 2026-12-03).
6. **#4106**, **#4101**, **#4102**: not touched; their hunt rows above stand.

**Hunt rows (7 added by this firing; with the 7 above, 14 wait to move into `kb/reference/area_hunt_seeds.json`).**

| Source | What | Reason | Examples | Found | Owner | Recheck |
|---|---|---|---|---|---|---|
| The seeds file | 14 hunt rows held in this handoff | #4096, #4107 and #4106 each change the seeds, one at a time; COBIx asked for the move in the first PR after #4112 | the rule W row is in; College of Marin's pins; Cabrillo 06362 | 2026-12-03 | the queue | the firing after #4096 merges |
| Fresno City, item 1 pins | 5 programs `would_extract` lists yet the price step refuses | "no text in the capture (not_found)" at staging from `sources_from`; the same fault as San Jose City 18738, a reader fault | 13639, 21216, 21225 | 2026-12-03 | Sky (Programs) | 2026-12-04 |
| Cabrillo 06362 Nursing A.S. | A record read from another program's page | Its pin (confidence 70) prints "Nursing 2.0"; it places 0 of 10 listed courses; 46464 Nursing 2.0 has no record | 06362, 46464 | 2026-12-03 | Sky (Programs) | 2026-12-05 |
| Records loaded with no blocks | 4 pinned pages that print no course list | The loader posts an empty-block record (lane NEXT (3)) | Bakersfield 02090; Napa Valley 03685; Victor Valley 07595 | 2026-12-03 | Sky (Programs) | 2026-12-05 |
| Pasadena City and Butte, item 1 pins | 3 pins with nothing to send | The capture binds or keeps them and lists no program to extract | Pasadena 3 site pins; Butte 1 | 2026-12-03 | Sky (Programs) | 2026-12-05 |
| Allan Hancock 42208, 42210 | 2 filed records the loader skips | "places none of its listed courses (another program's page)": both lose the Viticulture page to a program it names more fully | 42208, 42210 | 2026-12-03 | Sky (Programs) | 2026-12-09 |
| Foothill outlines | 61 pages not HTTP 200 in read 47057296881 | 50 zero-padded codes (fixed, reread 47078468453 running); 11 others answer 404 | APSM 154C, DANC 14, CHLD 91 | 2026-12-03 | the queue | next nightly |

Sandbox reach: `catalog.foothill.edu` is refused by the session's proxy, so the alternate address was not tried from
here; the runner's reread tries it.

**Decided (yours to revise):** this firing went on though a run was in flight, because the earlier firing had signed
off and named that run as left for the next one (`d-orphan-run-is-not-a-live-session-s768n`); Foothill's fix is a full
reread (`d-foothill-full-reread-not-patch-s768n`); Cabrillo 06362 loads flagged, per the no-gate ruling.

**Let go.** This firing held no PR subscription, check-in or artifact watch. It leaves running: the six free captures
above, the Foothill reread 47078468453, and CI on #4110, #4115 and this section's PR.

Mode: single (item 1's lane: 24 filed records, 5 captures, 25 colleges not started; 1 stale reread; 1 outline host; 8 open PRs). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$35 model estimate (not metered: about 260k tokens of context at sign-off) + $1.40 paid reads on the estimates (Cabrillo $0.60, Fresno City $0.30, Allan Hancock $0.50); 09:12-10:10 UTC. Collected: 39/0 rows; outline rows 0. Substantive PRs merged: 2. Waiting on COBIx: #4096 @ 475067cc, #4115 @ 18df10d6, #4110 @ e5bb9c71, #4111 @ 668c264c. Hunt rows added: 7.

### The 12:12Z firing (S768n, same night)

No session was live: the newest PR update (11:46Z) was COBIx's review of #4111, the last session act was 10:04Z, and
no run was in flight. The dashboard had run today (47097394726), so none was dispatched.

**Mode: one session.** Counts at the start: item 1's lane (6 captures to read, 20 colleges not started; no lane with 25
programs due); 1 stale reread owed (Mission, link unchecked); the outline queue's one host (Foothill, 1,253 pages
reread) and 1 trial (Long Beach City); 9 open PRs. COBIx's provisional cutoff gives one session.

**Merged (3), each on a green `test` and COBIx's "No blockers" on its head:** #4096 (Mt. SAC outlines, `d19554f7`),
#4116 (the 09:12Z section, `c1a45d78`), #4110 (the weekly census, `f657665f`). #4110's `test` was red on `e5bb9c71`:
the census is a scheduled workflow and `workflow-failure-watch.yml` did not list it; one line fixed it.

**Collected, live (one SELECT at 13:13Z): `course_outcomes` 85,139 to 87,605; `program_requirement_records` 19,211 to
19,220.**
- **Foothill's outlines, 2,466 rows** (1,233 SLO, 1,233 objective), load 47108269833 on #4111, receipt
  `kb/receipts/course_outcomes_foothill_47108269833.json` (ids 92597 to 95062; its `rollback` line deletes them). The
  standing test passed 28/28 before `.load` was pushed. 20 pages answer 404 and loaded nothing (hunt row).
- **Item 1, 9 program records**, add-only, each receipt with its undo on the college's branch:

| College | Capture | Paid read | Load | Inserted | Note |
|---|---|---|---|---|---|
| Mt. San Antonio | 47079691236 | 47108482082 ($0.05) | 47110736784 | 1 | 22161 places 0 of 8, bar 10 |
| Santa Ana | 47079732307 | 47108492076 ($0.22) | 47110744898 | 4 | 10565, 24362, 32272, 43223; no closed list, bar 60 |
| San Diego City | 47079721352 | 47108486457 ($0.06) | 47110740951 | 4 | 39358 (bar 75) and three older filed records |

  San Diego City's three extra rows (22333, 22352, 38732, bar 10) are filed records that three earlier loads skipped
  as "places none (another program's page)". Since S753 (#3971) that hard rule holds only a page another program's
  record was read from, so this load, the college's first since, posts them flagged
  (`f-s753-rule-loads-older-skipped-records-s768n`). Golden West, Rio Hondo and Santa Barbara City list no pinned
  program to send; Rio Hondo holds no item 1 pin. **The second land PR is owed** (the three branches' records and
  receipts, after #4115 merges; the seeds row names it).
- **Free captures started (12:45Z), each on `claude/s768n-item1-<slug>` from `main`:** Foothill 47108610400, Moreno
  Valley 47108620916 and Imperial Valley 47108642130 are done and unread; Orange Coast 47108631374, Cuesta 47108653735
  and San Diego Miramar 47108664389 were running at sign-off. 14 colleges are not started.
- **Long Beach City's outline trial** (#4118, run 47111209599): 12 of 12 pages answered 200 and all parsed (27
  outcomes), so the college moves to a full read, the next night's.

**Open PRs, in the order to land them (each changes the hunt seeds or the built hunts file, so one at a time):**
1. **#4115** (the item 1 land) @ `d9bac5f7`. Its `test` was red on `18df10d6` though COBIx had cleared it: three
   tests written before the item 1 round did not know its pins. Fixed: a filed pinned page is read against the round's
   pins too; Allan Hancock 43479 and Fresno City 30874 join `REVIEWED`; Victor Valley 33025 is a named pinned-unread
   case; `RIGHT` 18 to 23 (against the held answer still 1); Cabrillo 06362 is `YIELDS_S768N`; `_item1_round.py` rerun
   (221 pins, Napa Valley 19942's page is held by 03685). COBIx cleared `2458dec0`; two commits followed.
2. **#4111** (Foothill) @ `55ef7c41`: the load's receipt is on the branch and `main` is merged in. COBIx asked to
   review the `.load` step.
3. **#4107** (Adult Ed student link) @ `d8928e71`: `main` merged in twice, both sides' seeds kept (its two library
   rows), marked ready.
4. **#4118** (Long Beach City trial): draft; it merges with the full read.
5. **#4106**, **#4101**, **#4102**: not touched; each has a seeds row now.

**Hunt rows.** The 14 rows the two earlier firings held here are in `kb/reference/area_hunt_seeds.json` on #4115 (13
new rows, `hunt-programs-unlanded-item1-paid-read` rewritten; ids `hunt-programs-i1read-*`, since
`hunt-programs-item1-*` is the round builder's prefix). Added by this firing: `hunt-programs-i1read-own-page-places-none`
(4 programs), `hunt-programs-i1read-pins-not-tried` (12 pins untried and 1 refused at five colleges),
`hunt-courses-foothill-404-pages` (20). Not carried: the second census run 47053682171 (#4110 merged with it). One row
waits here until the seeds are free:

| Source | What | Reason | Examples | Found | Owner | Recheck |
|---|---|---|---|---|---|---|
| Item 1 captures of 12:45Z | 3 captures unread, 3 running, 14 colleges not started | The firing ended before they finished | Foothill 47108610400; Moreno Valley 47108620916; Imperial Valley 47108642130 | 2026-12-03 | the queue | 2026-12-04 (next nightly) |

**Decided (yours to revise):** item 1's pins count as named pins in the older pin check
(`d-item1-pins-count-as-named-pins-s768n`); #4107 took `main` before #4115 landed, so COBIx's next pass can clear both.
Mission's stale reread and steps 6 to 10 were not reached; Mission's row stands in the lane.

**Let go.** This firing held no PR subscription, check-in or artifact watch. It leaves running: the three captures
above and CI on #4115, #4111, #4107 and this section's PR.

Mode: single (item 1: 6 captures to read, 20 colleges not started; 1 stale reread; 1 outline host and 1 trial; 9 open PRs). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$40 model estimate (not metered) + $0.33 paid reads; 12:12-13:25 UTC. Collected: 2,475/0 rows; outline rows 2,466. Substantive PRs merged: 2. Waiting on COBIx: #4115 @ d9bac5f7, #4111 @ 55ef7c41, #4107 @ d8928e71. Hunt rows added: 4.
