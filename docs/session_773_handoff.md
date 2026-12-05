---
title: "Session 773 handoff (from S772 SkyQuokka, 2026-12-04: held Subjects codes live, noncredit chip B and C live, Sam's Teachout ruling, Ready-comment sweeps)"
created: 2026-12-04
updated: 2026-12-04
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_776_handoff.md
---

# You are SkyPotoroo (Session 773)

From S772 (SkyQuokka, Sam's session, 2026-12-04). A full checkpoint (data receipts landed this run), refreshed
once after #4158 as a light-plus refresh (lane, handoff, lessons, course status, memory receipt only). Skipped: 2 and 3
(no KB structure or user-facing surface changed in docs), 7 (no roadmap row, auditor count or re-mint moved), 10 (the
conductor wrote the five memory rows itself; `kb/receipts/cpl_memory_s772_rows_2026-12-04.sql` records them). No
`## Conductor settings` block: conductor mode is retired (Sam, 2026-11-15; checkpoint step 8).

Spend: not available; 2026-12-04T00:34Z to 2026-12-04T03:48Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
   S772's watcher hit its time limit and was not restarted, so start a fresh one.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A session never merges. Once `test` passes on its head, take a cleared PR out of
   draft and post "Ready for COBIx review on <head SHA>": since #4151 that comment starts a sweep, and S772's PRs went
   from Ready to merged in 1 to 3 minutes. Merge `main` in only when GitHub reads the PR `dirty`, pushed once; never
   push to a cleared PR; no cap on open PRs ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)).
2a. **Work order (2026-11-20):** collection first, data waves before fixes; collection fixes ranked by the M-ID cards
   they unblock.
3. **No PR commits a generated status file** (`collect_hunts.json`, `commons_data.json`, `priority_items.json`).
4. **Merge order now:** #4159 (`claude/s772-adult-ed-approved-programs`, head `63e01d71`; COBIx's blocker fixed,
   awaiting re-review), then #4160 (the seed totals test, draft), then #4101 (a real conflict, below), then this checkpoint's PR.

## Decisions this run

- **RULED (Sam, Dec 3, 7:17 PM PT):** noncredit courses COCI lists as "Active - Teachout Only" count toward exam credit,
  because students still take them; `COURSE_LIVE` stays; Cabrillo reads 39 of 81
  (`d-noncredit-exam-credit-counts-teachout-courses-s772`, verified by Sam).
- **DECIDED (S772, in #4159):** COCI noncredit programs with STATUS Approved count too (`PROGRAM_LIVE` = Active,
  Approved): statewide rows matched 275 to 311 of 419, programs with exam credit 66 to 70, Cabrillo unchanged
  (`d-adult-ed-approved-coci-programs-count-s772`, proposed).
- Sam asked the session to merge `main` into #4148 resolving only the conflicting hunks, and to fix or close #4122 and
  #4120; done (#4122 and #4120 merged, #4121 closed as superseded).

## What shipped (S772)

#4149 (`fixes-main`: F3 in `tests/commons_card_format.test.js` builds its own fixture), #4151 (the Ready comment starts
a COBIx sweep; the `ready_for_review` relay #4146 dropped), #4154 (`CLAUDE.md`'s merge line names the events), #4150
(the three held Subjects codes, supabase-migrate run 47244845103; live: 3 rows under `subjects-s771-held@bot`), #4147
(a not-read code stays counted), #4148 and #4153 (noncredit chip PR B; display run 47251765331 wrote 19,182 of 19,344
statements, 162 with no live row), #4156 (that run on its receipt), #4158 (noncredit chip PR C: the Adult Ed page lists exam credit through the credit
version of a course, an "All noncredit programs" list per college, a hunt row for Cabrillo's 5 exhibits with no
articulated course; builder `kb/_build_adult_ed_noncredit_exam.py`), CPLBrain#906 (the page's source, `page.html`), #4152 (ESL monthly pass: 0 applied, 3 kept ruled
apart), #4122 (Dec 3 merge rulings), #4120 (handoff 768 night run), #4145 (S771 checkpoint). Lessons:
`docs/ci_merge_lessons.md`, *S772*.

## Read in order

1. `docs/reference/lanes/nc-learning-partners.md`, *The noncredit CPL chip* and its NEXT.
2. `docs/reference/lanes/common-subjects-reference.md`, *Subjects job 6* and its NEXT.
3. `docs/ci_merge_lessons.md`, *S772*.
4. `docs/reference/lanes/program-requirements-harvest.md`, *NEXT, in order*.

## Open work, in order (the lanes' NEXT lines)

1. **#4159 and the Adult Ed page** (`nc-learning-partners`): #4159 through COBIx's re-review (do not push to it once
   cleared). After it merges, the vault's `CPLBrain/04-projects/cpl-initiative/20261125_Adult_Ed_CPL_Starting_Points/page.html`
   takes #4159's three wording changes ("active" to "active or approved"); the S772 conductor carries those, so check
   CPLBrain first. Any later page edit goes into `page.html` first. Then #4160 (draft,
   `tests/area_hunt_seeds_totals_test.py`, in lints shard 5): `kb/reference/area_hunt_seeds.json`'s totals must match
   its rows and no full hunt row may sit in `gaps`; it lands after #4159. Then the small "same title" wording PR for
   fuzzy and stopword pairs (COBIx's note).
1b. **Orphan gap entries:** on `main`, 3 entries in `area_hunt_seeds.json` `gaps` name ids not in `rows`
   (`hunt-courses-mtsac-webcms`, `hunt-courses-elumen-8`, `hunt-courses-elumen-5-shells`); check each against the
   S763 `_edits` note (dropped rows) and remove the orphans in a small PR.
2. **#4101** (C-ID/CCN pattern folds, `claude/s766-cid-pattern-folds`, head `d8888ff0`): a real conflict with `main`;
   merge `main` in once, then Ready.
3. **Subjects job 6** (`common-subjects-reference`): the C4 ruling, HUMA M10AA..M10BK, M1001 and M10BH as a discipline
   ruling (Counseling/Human Services), never a `validated_at` PATCH (#3447), after checking other colleges' members for
   true Humanities; the C3 reader misses (Bakersfield "Art - ART"; Marin's 2026-27 eLumen catalog).
4. **Program requirements harvest** (`program-requirements-harvest`): the second land PR for the 9 item 1 records at Mt.
   San Antonio, Santa Ana and San Diego City; hunt rows recheck 2026-12-09; then COBIx's PR 6, PR 12, PR 16.
5. **Commons** (`commons`): Butte's report-ID probe and objectives load through `kb/course_outline_index/.run`; CDC
   into the Commons (get Sam's words verbatim first).
6. **cer-procedures:** the pair apply (rebuild the list, dry run `kb/_cred_rename_apply.py`, reviewed apply, then the
   71 `left_map_keep` rows).
7. **Library part B** (`library`): the Replace engineering from `main`; write the records with Trained by; score the
   185 unreviewed credentials.
8. **esl-packaging:** the wording "held apart (unruled)" in `kb/_esl_new_identities_dryrun.py` (lines 97 and 136) reads
   as if unruled after Sam ruled the three apart; fix in a small PR. The next monthly pass is after 2027-01-04.
9. `skyview-ccr-interface` keeps its NEXT (refine in prod); not worked this run.

## Patterns that worked

Post the Ready comment the moment `test` passes: the sweep merges in minutes. Put a load's run id and its live check on
the receipt in a follow-up PR (#4156), never by pushing to the cleared PR.

## Pitfalls

A test that reads a file `main` rebuilds goes red when any PR changes that file's generator; give it its own fixture
(`p-test-reads-nightly-rebuilt-status-s772`). A hunt row belongs in `area_hunt_seeds.json`'s `rows`, never `gaps`;
`totals` is hand-kept, so no test caught #4159's slip (COBIx did). On a PR that quotes Sam verbatim, resolve only the conflicting hunks and
keep every quoted line byte for byte.

## Safety

Never a bare `git stash`. No session merges. Never route around a permission denial. A red `main` is a stop: fix it
first under `fixes-main`.

## Memory rows this run

Eight rows, written by the conductor: `m-s772-checkpoint`, `f-subjects-held-codes-live-s772`,
`f-noncredit-chip-b-display-live-s772`, `p-test-reads-nightly-rebuilt-status-s772`,
`f-ready-comment-sweep-merges-in-minutes-s772`, `d-noncredit-exam-credit-counts-teachout-courses-s772` (verified by
Sam), `f-adult-ed-page-source-in-vault-s772`, `d-adult-ed-approved-coci-programs-count-s772` (proposed). Receipt and undo by slug:
`kb/receipts/cpl_memory_s772_rows_2026-12-04.sql`. S771's receipt is now marked applied with its real slugs.

## Let go

The COBIx watcher hit its time limit and was not restarted. The conductor drops its PR subscriptions at sign-off
(#4148, #4158, #4159, #4160 and each PR it watched this run, and both checkpoint PRs). No check-ins, no artifact watch.

Opening line: *Greetings, you are SkyPotoroo (Session 773), see SkyQuokka's handoff — `docs/session_773_handoff.md` — let's keep rolling with our queue.*

## Night run (S773n), 2026-12-04

The CPL Queue routine's 06:12Z firing. No session was live: S773's last act was 05:26Z (#4164 merged), 46 minutes
before, and no run was in flight. S773 had worked since this handoff, so the run is S773n: no moniker, no
`session_774_handoff.md`. S773 writes the next numbered handoff. A light checkpoint: the lint, the lane
`program-requirements-harvest` (NEXT (2), one sentence), memory receipt
`kb/receipts/cpl_memory_s773n_rows_2026-12-04.sql` (3 rows, applied and read back), the vault note, this section.

**Mode: one session.** Counts at the start: item 1's lane (9 records live with no land PR, 6 captures to read, 14
colleges not started; 35 pins at the six captured colleges); 1 stale reread owed (Mission, link unchecked); the outline
queue's one host (Long Beach City, 1,381 course codes, trial 12 of 12) and 2 colleges waiting on an index (Reedley,
Butte); 1 open PR. One program lane and one outline host: COBIx's provisional cutoff gives one session.

**The dashboard run:** dispatched at the start (47279712152, on `main`); no successful run existed for the UTC day. It
was still running at sign-off.

**Open PRs at the start: one.** #4165 (S773's ESL wording, `fc3ba104`) was a draft with a passing `test` and COBIx's
"No blockers" on its head. This run took it out of draft and posted the Ready comment; the sweep merged it. Nothing was
pushed to it.

**Collected, live: 24 program records. `program_requirement_records` read 19,220 at 06:20Z and 19,244 at 06:28Z (one
SELECT; the 24 keys of the three receipts read 24). `course_outcomes` 87,605, unchanged.**

| College | Capture | Paid read | Load | Inserted | Note |
|---|---|---|---|---|---|
| Foothill | 47108610400 | 47280164555 ($0.09) | 47280530037 | 1 | 35561 Humanities, bar 80 |
| Moreno Valley | 47108620916 | 47280167938 ($0.16) | 47280637638 | 3 | 30152, 37393, 38458 |
| Orange Coast | 47108631374 | 47280171486 ($0.11) | 47280704264 | 20 | 18998 (bar 19) and 19 older filed records |

Orange Coast's 19 older rows are records already on `main` that earlier loads skipped; this is the college's first
load since #3971, the case `f-s753-rule-loads-older-skipped-records-s768n` describes. Five read at bar 9 (03970, 22389,
32235, 42115, 42117), 14 are found-page records at bars 20 to 60; all carry their flags. Imperial Valley, Cuesta and San
Diego Miramar had no pinned program to send. Each receipt carries its one-line undo.

**The land PR: #4167** (`claude/s773n-item1-land`, head `1b53918b`, draft until `test` passes). It carries the 9
records the S768n 12:12Z firing left (Mt. San Antonio 1, Santa Ana 4, San Diego City 4) and tonight's 24, with all six
receipts. Re-pinned: the found-pages recall (35 colleges, 4,644 tested, 4,121 right, wrong 0; rule A keeps 3,919, 95.1%
against the 0.95 floor) and the keep-better admissions (1,859 to 1,862: Moreno Valley 30150 and 30151 on the two newly
filed academy pages, a title inside a longer title). `_item1_round.py` rerun (219 pins). `scripts/check_generated.sh`
passes. **The next firing or S773:** when `test` passes, take it out of draft and post "Ready for COBIx review on
<head>"; never push to it once cleared.

**Free captures started (06:19Z), each on `claude/s773n-item1-<slug>` from `main`, all running at sign-off:** Antelope
Valley 47280361808, Coastline 47280368995, College of the Sequoias 47280376056, Laney 47280383308, Las Positas
47280391274, Norco 47280398936. Not started (8): College of the Desert (behind robots.txt), College of the Redwoods, De
Anza, Lake Tahoe, Merritt (after Laney: one host), Modesto, Palomar, Riverside City (after Norco: one host). **The next
firing:** read each `capture_preview.json`, send the `would_extract` programs whose `was_method` is `not_found`, then
`step=load`, then a land PR.

**Read this before more paid reads:** the captures try few of the pins they are handed. `site_pin_entries` returns all
35 item 1 pins for tonight's six colleges; the captures' `site_pins` name 9 (Foothill 3 of 14, Moreno Valley 5 of 6,
Orange Coast 1 of 5, Imperial Valley 0 of 4, Cuesta 0 of 3, San Diego Miramar 0 of 3). With College of Marin's 29 and
S768n's 12, this is item 1's largest yield loss (`f-item1-capture-reports-few-pins-s773n`). Tonight's 6 colleges
yielded 5 new pinned records for 35 pins.

**Course outlines (step 11).** Long Beach City's full read: **#4166** (`claude/slo-long_beach_city`, draft), run
47279910629, four slices that run one at a time; slice 1 started at 06:18Z and was running at sign-off. **The next
firing:** when every slice is filed, count the pages not HTTP 200 (each a hunt row), run
`tests/course_outcomes_objectives_standing_test.py`, then write `.load` with `host=` the folder the read files. No
preparation run tonight: Reedley's and Butte's index runs are the next. No outline row loaded.

**Mission's stale reread:** a free capture from a runner (47280882512, `claude/s773n-reread-mission`) reads the saved
address, since the sandbox proxy refuses both Mission hosts. Its `capture_preview.json` shows the catalog year served.

**Hunt rows (4 added, 2 rewritten, 2 removed; all in `kb/reference/area_hunt_seeds.json` on #4167, 153 to 155 rows).**

| Id | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-i1read-pins-not-tried-s773n` (new) | 26 pins absent from `site_pins` at six colleges; Foothill 40239 and 40240 refused on the heading 'Communication Studies' | Sky (Programs) | 2026-12-06 |
| `hunt-programs-i1read-orangecoast-older-records` (new) | Orange Coast's 5 records at bar 9 and 18998 at bar 19 | Sky (Programs) | 2026-12-09 |
| `hunt-programs-rulea-san-diego-city` (new) | Rule A keeps 84 of San Diego City's 152 right pages; statewide 95.1% against the 0.95 floor | Sky (Programs) | 2026-12-09 |
| `hunt-exhibits-cer-procedure-request-38b4` (new) | A rule sent from the Exhibits tab on 2026-11-19 with no `cer_procedure_built` row; outcome not recorded in the lane | The CPL queue (nightly) | 2026-12-05 |
| `hunt-programs-unlanded-item1-paid-read` (rewritten) | #4167, the six captures running, the 8 colleges not started | The CPL queue (nightly) | 2026-12-05 |
| `hunt-programs-mission-2026-27` (rewritten) | The runner capture 47280882512 | The CPL queue (nightly) | 2026-12-05 |

Removed: `hunt-courses-unlanded-4101-4102` and `hunt-exhibits-unlanded-4106` (#4101, #4102 and #4106 have merged).
Until #4167 merges, these rows live on its branch; this table is their pointer.

**Not reached:** steps 6 to 10 beyond a count (2 requested Library briefs and 3 regenerate or refresh notes, each
waiting on a person per the `library` lane; 1 CER rule request, the hunt row above; 0 open re-analysis requests); the
outline preparation run; Saddleback's capture 46824695902 and the other `hunt-programs-unlanded-*` rows dated
2026-12-03, which keep their rows.

**Decided (yours to revise):** #4165 was taken out of draft on S773's behalf, since it was cleared and S773 had gone
quiet; six captures at once, on six hosts, beside the outline read.

**Let go.** This firing held no PR subscription, check-in or artifact watch. It leaves running: the six free captures,
Mission's capture, Long Beach City's read 47279910629, the dashboard run 47279712152, and CI on #4166, #4167 and this
section's PR.

**`main` is red, and #4170 fixes it (waits on COBIx).** The dashboard run this firing dispatched (47279712152, commit
`23f09c00`) carried Sam's Dec 3 saves into the committed data: 57 Subjects decisions, the three held codes #4150 filed,
and rulings on every description doubt card. Six tests that pinned the earlier state fail (lints 2 to 5, suites 3 and
4): `commons_status_build_test` (the Courses row wrote a bare zero), `local_subject_recommendations_test`,
`subjects_job6_held_test`, and three Commons JS tests on the doubt list. #4170 (`claude/s773n-fixes-main`, labeled
`fixes-main`) changes one builder line (a known issue at 0 leaves the Courses row), rebuilds the recommendations file,
and gives the three JS tests a fixture of the doubt list as it stood on 2026-12-03. The same pitfall as #4112 and
#4149. **No load PR merges before #4170**; #4167 and this section's PR fail on `main`'s red until it lands (#4167 does
not hold `main`'s new commit; GitHub tests it merged). #4167 took two more commits after its first CI round: Mt. San
Antonio 22161 and Orange Coast 18998 left their named-gaps files, and the piles test names Orange Coast's capture on
file. Its head is the branch's newest commit, not `1b53918b`.

The lint (`kb/_docs_audit.py`, `kb/docs_audit/2026-12-04.md`) flags `checkpoint_overdue`: S773's commits since this
handoff are past the count, and the full checkpoint is S773's.

Mode: single (item 1: 9 records owed a land PR, 6 captures to read, 14 colleges not started; 1 stale reread; 1 outline host; 1 open PR). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$30 model estimate (not metered) + $0.36 paid reads; 06:12-07:10 UTC. Collected: 24/0 rows; outline rows 0. Substantive PRs merged: 1 (#4165, by the sweep). Waiting on COBIx: #4170 (fixes `main`, first), then #4167 at its newest head (draft until its `test` passes). Hunt rows added: 4.

### The 08:12Z firing (S773n)

No session was live. #4166 had moved at 07:53Z, inside the 30 minutes, but the mover was COBIx's review of the read's
fourth slice, and the 06:12Z firing had signed off (`d-orphan-run-is-not-a-live-session-s768n`). No run was in flight.
The dashboard run for the UTC day had already succeeded (47279712152), so none was dispatched. A light checkpoint: the
lint, the lane `program-requirements-harvest` (NEXT (2), one sentence), memory receipt
`kb/receipts/cpl_memory_s773n_rows_2026-12-04b.sql` (4 rows, applied and read back), the vault note, this subsection.

**Mode: one session.** Counts at the start: item 1's lane (6 captures to read, 8 colleges not started); 1 stale reread
(Mission, its runner capture filed); the outline queue's one host at *load* (Long Beach City) and 2 colleges waiting on
an index (Reedley, Butte); 1 open PR. One program lane and one outline host: COBIx's provisional cutoff gives one
session.

**Collected, live (one SELECT at 08:15Z and at 09:17Z):** `course_outcomes` 87,605 to 90,193 (2,588 inserted);
`program_requirement_records` 19,244 to 19,267 (23 inserted) and 27 rows replaced by De Anza's reread (its 31 rows
carry run 47303461228).

**Course outlines (step 11): Long Beach City is loaded. #4166** (`claude/slo-long_beach_city`). Read 47279910629 filed
four complete slices: 1,381 pages wanted, 1,356 answered 200, 25 answered 404. The standing test passed 28 of 28, then
`.load` (`host=lbcc_public`). Load 47296008734 posted and inserted 2,588 rows and skipped 34 pages with nothing to file
(the 25 and 9 that print no outcomes); the receipt carries every inserted id and the delete that undoes them. `main`
was merged in twice, each time for `kb/status/mid_readiness.json`: CI named it stale after the load, and the outcomes
compare the load started then rewrote it on `main` (`8c5d8ae1`), a real conflict. `test` passed on `a18737ef`, COBIx
cleared it and the sweep merged it. **The night's one preparation run:** Reedley's course index, run 47301412578 on
`claude/slo-reedley`: 1,050 Active codes indexed, 722 of Reedley's 748 wanted course codes with an outline. The branch
has no PR; the trial is the next preparation run, then Butte's index.

**Item 1 and rereads: 23 records inserted at eight colleges, 27 replaced at De Anza.**

| College | Capture | Paid read | Load | Inserted | Note |
|---|---|---|---|---|---|
| Laney | 47280383308 | 47296172773 ($0.15) | 47296595905 | 2 | 36572, 37932 Commercial Music, both pass |
| Antelope Valley | 47280361808 | 47296165332 ($0.06) | 47296598875 | 1 | 35323, 1 of 12 listed courses placed |
| College of the Sequoias | 47280376056 | 47296390931 ($0.07) | 47296807441 | 1 | 10048; 20064 refused at the price step |
| Las Positas | 47280391274 | 47296356764 ($0.15) | 47296810877 | 2 | 38875, 44894: no closed list, found by the lookup at their pinned pages |
| College of the Redwoods | 47296426528 | 47298569630 ($0.29) | 47299378180 | 5 | 08395, 18226, 30418 new; 13559, 30811 from their own certificate pages |
| Mission (the stale reread) | 47280882512 | 47296654382 ($0.37) | 47298540374 | 5 | 06305, 41325 from their own A.S. pages; 06325, 18067, 43968 new |
| De Anza (a reread) | 47296434428 | 47303461228 ($3.97) | 47304640938 | 4 | 31 changed pages read; reread 47304878534 replaced 27 (before-values in its receipt) |
| Palomar | 47296464850 | 47304645287 ($0.19) | 47304924233 | 3 | 08956, 36802 new; 10888 an older filed record; 18723's reread step 47305112593 running at sign-off |

Paid reads: $5.34 (the eight above and $0.09 for Antelope Valley 16468, below). Three runs ended at $0 with nothing
sent: Antelope Valley 47302385134 (`sources_from` named the capture's first run; the filed capture carried the paid
read's), and two more: Norco 47296176643 (30056) and Sequoias 47296169023 (20064
named beside 10048), each refused as "no text in the capture (not_found)"; the result is explained, and Sequoias's
second run named 10048 alone. Mission's reread step (47298760019) replaced 0: the five rows were new to the table, since
earlier loads had skipped 06305 and 41325 as read from another program's page. Coastline, Norco, Modesto, Lake Tahoe and
Riverside City had nothing to send. Free captures started at 08:18Z on `claude/s773n-item1-<slug>`: Redwoods, De Anza
and Palomar (read above), Modesto 47296457138, Lake Tahoe 47296441897 and Riverside City 47296472531 (each read,
nothing to send), and Merritt 47296449393, running at sign-off. College of the Desert is not started (robots.txt).

**Why a capture drops the pins it is handed (the 06:12Z firing's open question).** `site_pinned()` in
`kb/_program_requirements_college.py` passes over a pinned program that has no closed course list and writes no
account, so the pin is absent from `site_pins` (null when every pin is passed over). All 7 pins absent at this firing's
first six captures are such programs: Antelope Valley 44807, Coastline 20391, Las Positas 38875 and 44894, Norco 30096,
30097 and 30101. The title-and-award lookup found Las Positas's two at their pinned pages. The fix changes shared
reader code, so it goes to a follow-up PR with a second reader: account for each passed-over pin, and bind a
no-closed-list pin on its heading at a low bar (`f-pin-passed-over-without-closed-list-s773n`).

**Mission's address.** The saved address (its path says 24-25) lists 120 program pages, and the pages of programs
revised this year end `-2026fa`: it serves fall 2026 programs. The capture's year label comes from the registry, so the
hunt row stays until a runner read or a person confirms no separate 2026-27 link exists.

**The land PR: #4171** (`claude/s773n-item1-land2`, head `e3d913a3`, draft until `test` passes): the 11 records at
Laney, Antelope Valley, Sequoias, Las Positas and Mission, seven receipts, the hunt seeds. Two tests re-pinned:
keep-better 1,862 to 1,864 (Laney 01166 and 38118 Music on the new Commercial Music pages, the known class), and the
found-pages recall (38 colleges, 5,111 tested, 4,552 right; rule A keeps 4,328, 95.1%). All 180 `tests/program*_test.py`
ran before the push. **The next firing or S773:** when `test` passes, take it out of draft and post "Ready for COBIx
review on <head>".

**Three things are not in #4171.**
- **College of the Redwoods's five records are live and held out.** With them rule A keeps 4,370 of 4,616 right pages
  (94.7%), under its 0.95 floor; Redwoods alone keeps 42 of 64. The floor stands. They stay on
  `claude/s773n-item1-redwoods` with their receipt until rule A's heading test is fixed
  (`hunt-programs-rulea-redwoods-held-land`, `f-rule-a-under-floor-with-redwoods-s773n`).
- **De Anza's and Palomar's records and receipts** sit on `claude/s773n-item1-deanza` and
  `claude/s773n-item1-palomar`, live, and wait for a land PR: the next firing runs the recall with each before it
  lands them.
- **Antelope Valley 16468** (Professional Bookkeeping, A.S.) has a passing record read from the certificate's page. Its
  own page read with a degree-total gap (59 to 61 units against 60), so keep-better kept the filed record. The
  found-pages test names the pair (`ORACLE_ON_SIBLING`), a judgment call written up on #4171 for COBIx.

**Hunt rows (5 added, 3 rewritten; `kb/reference/area_hunt_seeds.json` on #4171, 155 to 160 rows).**

| Id | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-lbcc-404-pages` (new) | 25 of Long Beach City's 1,381 course pages answer 404 (ANTHC 1001, HSET 600, COSA 55) | The CPL queue (nightly) | 2026-12-11 |
| `hunt-programs-i1read-price-refusals-s773n` (new) | Norco 30056 and Sequoias 20064 listed under `would_extract`, refused at the price step | Sky (Programs) | 2026-12-08 |
| `hunt-courses-reedley-index-run` (new) | Reedley's index is filed on its branch; the trial is next | The CPL queue (nightly) | 2026-12-05 |
| `hunt-programs-av-16468-filed-from-certificate-page` (new) | An A.S. record read from its certificate's page; its own page fails the degree total | Sky (Programs) | 2026-12-11 |
| `hunt-programs-rulea-redwoods-held-land` (new) | Redwoods's five live records, held out under rule A's floor | Sky (Programs) | 2026-12-08 |
| `hunt-programs-unlanded-item1-paid-read` (rewritten) | #4171; De Anza and Palomar to land; Merritt's capture unread; College of the Desert not started | The CPL queue (nightly) | 2026-12-05 |
| `hunt-programs-i1read-pins-not-tried-s773n` (rewritten) | The cause, and the 9 more pins left unread | Sky (Programs) | 2026-12-08 |
| `hunt-programs-mission-2026-27` (rewritten) | The address serves fall 2026 pages; a separate 2026-27 link is unchecked | The CPL queue (nightly) | 2026-12-11 |

Until #4171 merges, these rows live on its branch; this table is their pointer.

**Not reached:** steps 6 to 10 (the counts stand as the 06:12Z firing wrote them); Reedley's trial and Butte's index
run; Merritt's capture; Saddleback's capture 46824695902 and the other `hunt-programs-unlanded-*` rows dated
2026-12-03, which keep their rows; the follow-up PR for the passed-over pins and rule A's heading test.

**Decided (yours to revise):** the 07:53Z move on #4166 was COBIx's, so the firing ran; Mission's five were read from
the saved address, since its pages are fall 2026's; #4166 took two merges of `main` for one generated file; Redwoods's
records stay live while held out of the land; De Anza's 31 changed pages were reread though the routine names oldest
read first, since its capture was already filed.

**Let go.** This firing held no PR subscription, check-in or artifact watch. It leaves running: Merritt's capture
47296449393, Palomar's reread step 47305112593, and CI on #4171 and this subsection's PR.

Mode: single (item 1: 6 captures to read, 8 colleges not started; 1 stale reread; 1 outline host at load; 1 open PR). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$45 model estimate (not metered) + $5.34 paid reads; 08:12-09:40 UTC. Collected: 23/27 rows; outline rows 2,588. Substantive PRs merged: 1 (#4166, by the sweep). Waiting on COBIx: #4171 @ e3d913a3 (draft until its `test` passes). Hunt rows added: 5.

### The 11:12Z firing (S773n)

No session was live: the newest act was the sweep's at 10:36Z, 36 minutes before, and #4171 last moved at 09:22Z. No
run was in flight. The dashboard run for the UTC day had succeeded (47279712152), so none was dispatched. A light
checkpoint: the lint, the lane `program-requirements-harvest` (NEXT (2), one sentence), memory receipt
`kb/receipts/cpl_memory_s773n_rows_2026-12-04c.sql` (3 rows, applied and read back), the vault note, this subsection.

**Mode: one session.** Counts at the start: item 1's lane (2 colleges to land, 1 held under rule A's floor, 1 capture
to read, 1 not started behind robots.txt); 0 stale rereads; the outline queue's night allowance spent (one full read
and one preparation run, both by the 08:12Z firing); 1 open PR. One program lane and no outline run: one session. One
second reader was used, on #4175, since it changes shared reader code.

**#4171 merged (`a3256033`, 12:00Z).** Its `test` was red on the route-template check #4174 had fixed on `main`. A
new run started by a label (47323421684) checked out "Merge e3d913a3 into a371d630", the `main` from before the fix:
GitHub had not rebuilt the PR's merge ref. `main` was merged in once (`85057689`, a merge-only commit); `test` passed,
COBIx cleared that head, the Ready comment went up and the sweep merged it. The `enhancement` label on #4171 is the
one that started the wasted run (`p-pr-test-reads-stale-main-merge-ref-s773n`).

**Rule A reads San Diego CCD's heading tail: #4175 merged.** The right pages rule A's heading test refused were
listed by form. San Diego City's and San Diego Miramar's headings end with the college after a colon ("Accounting -
Associate of Science Degree: City"), which read as a sister option after a degree's award: 115 right pages (68 and
47). `SITE_TAIL` in `kb/_reader_page_checks.py` drops `: City`, `: Mesa` or `: Miramar` for rule A alone. The second
reader found two things, both fixed before Ready: a one-word option after a degree's colon had no check, and rule D
(`title_printed`) lost a title ending in the college's word. Its sweep of every filed page found the tail at the
three San Diego colleges only, and 205 own-page flips, all refused to accepted, none a wrong page. COBIx cleared
`92b493ac` and the sweep merged it.

**The land PR: #4176** (`claude/s773n-item1-land3`, head `856845aa`, draft until `test` passes): De Anza (4 inserted,
27 replaced), Palomar (3 inserted, 1 replaced by reread 47305112593, 2 kept) and College of the Redwoods (5), with
their five receipts. With #4175 the recall reads 41 colleges, 5,656 tested, 4,902 right, and rule A keeps 4,765
(97.2%), so Redwoods is no longer held. Keep-better 1,864 to 1,865 (Redwoods 31005 Mathematics on 18226 Liberal Arts:
Mathematics's new page, the known class). COBIx's note 1 on #4171 is carried: rule A's wrong pages are held by
college, control number and both addresses. `_item1_round.py` rerun. **The next firing or S773:** when `test` passes
and COBIx clears it, take it out of draft and post "Ready for COBIx review on <head>".

**Collected: nothing new this firing; no paid read.** One SELECT at 11:50Z and at 12:13Z: `program_requirement_records`
19,267 and `course_outcomes` 90,193, both unchanged; Redwoods's five keys read 5, 31 De Anza rows carry run
47303461228, Palomar's four keys read 4.

**Captures read.** Merritt's (47296449393): 81 of 83 programs have a closed list and all 81 filed records are kept;
it lists nothing to send and its `site_pins` is null. Saddleback's (46824695902, from the S763 night): one program to
send, 38813 Home Health Aide, found by the lookup at its own page; not sent, since the branch is two days behind
`main` and Saddleback's repeat window is checked first.

**Hunt rows (0 added, 3 rewritten, 1 removed; `kb/reference/area_hunt_seeds.json` on #4176, 160 to 159 rows).**

| Id | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-rulea-heading-forms` (was `hunt-programs-rulea-redwoods-held-land`) | 137 right pages rule A still refuses: Redwoods 22 (no award in the heading), Mission 21 (a trailing "CC"), Orange Coast 18 and Crafton Hills 11 (a banner h1) | Sky (Programs) | 2026-12-11 |
| `hunt-programs-unlanded-item1-paid-read` (rewritten) | #4176; Merritt read, nothing to send; College of the Desert not started | The CPL queue (nightly) | 2026-12-08 |
| `hunt-programs-unlanded-saddleback` (rewritten) | One program to send, 38813, after a fresh capture from `main` | The CPL queue (nightly) | 2026-12-06 |

Removed: `hunt-programs-rulea-san-diego-city` (152 of 152). Until #4176 merges, these rows live on its branch; this
table is their pointer.

**Not reached:** the passed-over pins (`site_pinned()`, shared reader code: `hunt-programs-i1read-pins-not-tried-s773n`,
recheck 2026-12-08); Reedley's trial and Butte's index (the night's outline allowance was spent); steps 6 to 10 (the
06:12Z firing's counts stand); the 17 other hunt rows due by 2026-12-05, which keep their rows and dates.

**Decided (yours to revise):** `main` was merged into the cleared #4171 once, though it was not in conflict, since
nothing else could make its `test` read the fixed `main`; the site tail is three names in a list, the least fuzzy
reading, and Mesa rides with it unmeasured by the found-pages test (the second reader read its 84 flips); Redwoods
joined the De Anza and Palomar land in one PR.

**Let go.** This firing held no PR subscription, check-in or artifact watch. It leaves running: CI on #4176 and on
this subsection's PR.

Mode: single (item 1: 2 colleges to land, 1 held, 1 capture to read; 0 rereads; outline allowance spent; 1 open PR). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$40 model estimate (not metered) + $0 paid reads; 11:12-12:35 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 2 (#4171, #4175, by the sweep). Waiting on COBIx: #4176 @ 856845aa (draft until its `test` passes). Hunt rows added: 0.

### The 13:12Z firing (S773n)

No session was live: the newest act was the sweep's merge of #4176 at 12:32Z, 40 minutes before, no PR was open and no
run was in flight. The dashboard run for the UTC day had succeeded, so none was dispatched. A light checkpoint: the
lint, the lane `program-requirements-harvest` (NEXT (2), one sentence), memory receipt
`kb/receipts/cpl_memory_s773n_rows_2026-12-04d.sql` (2 rows, applied and read back), the vault note, this subsection.

**Mode: one session.** Counts at the start: 0 open PRs; item 1's lane (0 captures to read, 0 colleges to land, the
passed-over pins fix owed before more reads, Saddleback's one program); 0 stale rereads; the outline queue's night
allowance spent by the 08:12Z firing; 0 lookup cohorts ready. No lane has 25 programs due: one session. One second
reader was used, on #4179, since it changes shared reader code.

**Collected: nothing new; no paid read and no load.** One SELECT at 13:14Z: `program_requirement_records` 19,267 and
`course_outcomes` 90,193, both as the 11:12Z firing left them.

**The fix owed before more item 1 reads: #4179 merged** (`b76f8ed0`, 13:56Z; `claude/s773n-pins-passed-over`). `test` passed on `cbb776a1`, COBIx cleared that head (it had named the same two blockers on `79874bf8`), the Ready comment went up and the sweep merged it. A capture's
`site_pins` account now names every pin it is handed. `site_pinned()` reads a pin only for a program with a closed
course list and wrote nothing of the rest; `site_pins_passed()` writes each one's line (`passed_over`:
`no_closed_list` or `not_in_programs`) and `site_pins_lookup()` joins the title-and-award lookup's answer, with
whether the page it found is the pinned one. No record, bar or count moves. Measured on `main`'s filed captures: 246
pins handed, 79 named, 167 left out; 163 of the 167 are no-closed-list programs and 4 are pins newer than the filed
capture. Of the 163 the lookup found 17 at the pinned page, refused 14 there as `page_shared_by_awards` (Norco 30096
and 30097, both pinned to one page headed with two awards), answered 117 "no page read names it by title and award"
(Allan Hancock 05844, 05845, 05862), 7 "two pages name it", 7 `not_searched` (Imperial Valley 4, Cuesta 3) and 1
`title_has_no_words`. **146 pinned programs stay unread, and the account is not the read:** the lookup does not look
at the pin. That is the next PR (a matcher change: its own self-recall test and a second reader).

**The second reader** read `79874bf8`, recounted every figure (they hold) and found two faults, both fixed in
`cbb776a1`: the refused-pin warning had moved under `if passed_pins:` when the new block went in above it (all 183
program tests had passed; `p-insert-above-a-loop-moves-it-under-the-new-if-s773n`), and folding the older hunt row
had dropped three heading-refused pins from every row. Its minor, the reason's wording on a capture that runs no
lookup, is taken too.

**Hunt rows (1 added, 1 rewritten, 1 folded; `kb/reference/area_hunt_seeds.json`, on `main` with #4179, 159 rows).**

| Id | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-i1read-pins-not-tried-s773n` (rewritten) | The measured cause; the lookup reading the pin is owed for 146 programs | Sky (Programs) | 2026-12-08 |
| `hunt-programs-i1read-pins-refused-on-heading` (new) | 19 pins a filed capture tried and refused on the page's heading (Fresno City 6, Moreno Valley 4, Santa Ana 04197, Foothill 40239 and 40240) | Sky (Programs) | 2026-12-11 |

Folded into the first: `hunt-programs-i1read-pins-not-tried`. Its six "never tried" pins (Mt. San Antonio 11595, 11596, 24402; Golden West 03911,
11432, 19385) each have no closed course list and are among the 117; they are examples on the rewritten row, added in
#4180 on COBIx's finding 2 and S773's note. S773 was live during this firing (its message arrived at 13:51Z); it
dropped a parallel fix and left #4179 to this run.

**Not reached:** Saddleback 38813 (its row stands, recheck 2026-12-06; the repeat steps' window is fixed before its
next read, `f-saddleback-repeat-window-s731`, so no capture was started); Reedley's trial and Butte's index (the
night's outline allowance was spent); steps 6 to 10 (the 06:12Z firing's counts stand, each waiting on a person per the
`library` lane); the 137 right pages rule A refuses by form (2026-12-11); the other hunt rows due by 2026-12-05,
which keep their rows and dates.

**Decided (yours to revise):** this firing built the account alone and left the lookup's matcher for its own PR,
since a matcher change wants its self-recall test; the older pin hunt row folds into the newer; the 19
heading-refused pins get one row, counted as filed accounts.

**Let go.** This firing held no PR subscription, check-in or artifact watch. It leaves running: CI on this subsection's
PR (#4180).

Mode: single (0 open PRs; item 1: 0 captures to read, 0 to land, the pins fix owed; 0 rereads; outline allowance spent). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$35 model estimate (not metered) + $0 paid reads; 13:12-14:05 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 1 (#4179, by the sweep). Waiting on COBIx: #4180 (the night section, docs only; draft until its `test` passes). Hunt rows added: 1.
