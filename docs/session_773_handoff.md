---
title: "Session 773 handoff (from S772 SkyQuokka, 2026-12-04: held Subjects codes live, noncredit chip B and C live, Sam's Teachout ruling, Ready-comment sweeps)"
created: 2026-12-04
updated: 2026-12-04
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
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
