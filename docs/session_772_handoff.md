---
title: "Session 772 handoff (from S771 SkyDibbler, 2026-12-03: job 6 saves, migration merges, noncredit chip A)"
created: 2026-12-03
updated: 2026-12-03
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_773_handoff.md
---

# You are SkyQuokka (Session 772)

From S771 (SkyDibbler, Sam's session, 2026-12-03). A full checkpoint. Skipped: 2 and 3 (no KB structure or
user-facing surface changed in docs), 5 (no KB note crossed the bar), 7 (the Pipeline tab did not move: no auditor
count or re-mint). The conductor writes the memory rows and the `kb/status` stamps.

Spend: not available; start not recorded to 2026-12-03T23:31Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A session never merges. It takes a cleared PR out of draft and posts "Ready for
   COBIx review on <head SHA>" once `test` passes. A migration PR merges the same way, on COBIx's No blockers (Sam,
   12:59 PM PT). The `ready_for_review` trigger does not start (below), so a PR leaving draft waits for the next sweep
   (:07 and :37). Open PRs: 5 before this checkpoint, above the old 3; re-merge `main` only on a real conflict.
2a. **Work order (2026-11-20):** collection first, data waves before fixes.
3. **No PR commits a generated status file** (`collect_hunts.json`, `commons_data.json`, `priority_items.json`).

## Decisions this run

1. Sam, 12:59 PM PT: migration PRs merge on COBIx's No blockers (#4138; funding-to-colleges hold kept).
2. Sam, 12:36 PM PT: file all job 6 codes; a code with no printed heading gets a generated title, chip Generated,
   and leaves the to-check queue (#4142).
3. S771 DECIDED: #4140's guarded UPDATE adds Sam's approved titles to his 77 title-less saves.
4. Sam, 2:56 PM PT: the three held codes approved with their course moves; CCSF LIS keeps BSKL over the "common
   blank" line; a code the reader did not read stays counted in a reader hunt row with a recheck date.
5. Sam, 1:26 PM PT: the noncredit chip ships as PRs A, B, C, in order.
6. Sam, 3:26 PM PT: `MERGE_BOT_TOKEN` holds the Workflows permission.

## What shipped (S771)

Merged: #4138, #4139, #4106, #4141 (Butte outlines), #4142 (Generated subject titles), #4143 (noncredit mirror pairs,
PR A: 3,738 rows, 2,805 public), #4144. Lessons: `docs/ci_merge_lessons.md` and
`docs/common_subject_code_tab_lessons.md`, *S771*.

## Read in order

1. `docs/reference/lanes/common-subjects-reference.md`, *Subjects job 6 (S771)*.
2. `docs/reference/lanes/nc-learning-partners.md`, *IN FLIGHT (S765, S771)*.
3. `docs/reference/branch_policy.md`, *The merge* (the trigger note).
4. `docs/reference/lanes/commons.md`, *LIVE (#4141)* and its NEXT lines.

## Open work, in order (the lanes' NEXT lines)

1. **#4140, job 6 saves** (`claude/subjects-job6`, `1148b29c`, draft; 77 guarded UPDATEs, 131 INSERTs, 54 land,
   exact 131). COBIx cleared it; mark ready once `test` passes; confirm the apply with one live SELECT.
2. **The held codes** (`claude/subjects-job6-held`, `6551fc80`, no PR): open after #4140 merges and its apply runs.
   Glendale AD ST to ADST (13 courses ADDS to COUN; its title shows *Addiction Studies*), LATTC DEISLTK and DIESEL
   to DIESLTK (38 courses, mint routing AUTO to DIES); `subjects-s771-held@bot`, exact 3, its own rollback.
3. **The `ready_for_review` relay** (`claude/cobix-ready-relay`): #4139's trigger ends in `startup_failure`, zero
   jobs; a relay workflow on `pull_request` hands off through `workflow_run`.
4. **Workers in flight:** the reader hunt row for codes not read (`claude/subjects-not-read-hunt`, with COBIx's two
   notes on #4142); noncredit chip PR B (`claude/s765-noncredit-chip-b`), then the display rebuild dispatch with its
   run id on the receipt, then PR C (the Adult Ed page; keep #4107's Send-a-student).
5. **Job 6 still open:** C4, HUMA M10AA..M10BK, M1001 and M10BH as a Counseling/Human Services discipline ruling
   (#3447), after checking other colleges' members for true Humanities; C3 reader misses (Bakersfield "Art - ART",
   Marin's 2026-27 eLumen catalog).
6. **Carried PRs:** #4122, #4120, #4101 (a real conflict with main, head `d8888ff0`); close #4121 as superseded.
7. **Commons:** Butte's report-ID probe and objectives load through `kb/course_outline_index/.run`; CDC into the
   Commons (get Sam's words verbatim first).
8. **cer-procedures:** the pair apply (rebuild the list, dry run `kb/_cred_rename_apply.py`, reviewed apply, then the
   71 `left_map_keep` rows). Not worked this run.
9. **The ESL monthly pass** is due (35 days): `python3 kb/_esl_monthly_pass.py --session 772`.
10. `nc-learning-partners` (the listing waits on Sam's press), `skyview-ccr-interface` and `library` (Library part B:
    write the records with Trained by; score the 185 unreviewed credentials) keep their NEXT lines; none was worked this run.

## Patterns that worked

Two migration PRs share `kb/migrations/.apply`; merge `main` into the second. Held codes get their own cohort and PR.

## Pitfalls

A trigger can parse and pass its tests yet never start: check one live event. A verbatim pasted note still meets
`american_spelling`: identifiers in code spans, prose American. A new committed `kb/reference` file needs its
`pages_allowlist` line.

## Safety

Never a bare `git stash`. No session merges. Never route around a permission denial.

## Memory rows this run

Nine rows (five of Sam's rulings verified; the session's decision and three pitfalls proposed), drafted in
`kb/receipts/cpl_memory_s771_rows_2026-12-03.sql`; the conductor runs it. Undo: delete by slug, as the file says.

## Let go

S771 holds PR subscriptions on #4140 and on each PR it opens this run (the relay, the held codes, the reader hunt,
noncredit PR B, this checkpoint); it drops them at sign-off. No check-ins, no artifact watch.

Opening line: *Greetings, you are SkyQuokka (Session 772), see SkyDibbler's handoff — `docs/session_772_handoff.md` — let's keep rolling with our queue.*

## Emergency addendum (S771, 2026-12-04 ~00:05Z, context exhausted)

This is an emergency checkpoint addendum. Not refreshed since the body above: lane files, lessons, INDEX/catalog,
kb/status run logs, pipeline viz. The 9 cpl_memory rows ARE written (each with its log create row). Vault note #904 merged.

State at handoff, take in this order:
1. #4149 (fixes-main, rebuilds kb/status/local_subject_titles.json, stale on main after #4142): COBIx cleared 2d94f889.
   Its first test run was canceled; mark ready + post the Ready line once test passes. Main is red until it lands.
2. #4145 (this checkpoint): test fails only on main's stale file; merge main in after #4149 lands, then ready.
3. #4150 (job 6 held codes, migration, exact 3): COBIx cleared afda18ff; ready after test. #4140's apply succeeded
   (run 47229833665). After #4150 merges, confirm its supabase-migrate run and the live rows on the receipt.
4. #4147 (not_read codes stay counted, Sam 2:56 PM PT item 3): COBIx cleared 54f4932d; ready after test.
5. #4148 (noncredit chip PR B): both blockers fixed at f5615580 (hunt row hunt-exhibits-mode-of-learning-per-exhibit;
   mirror_index raises on missing inputs). Needs COBIx re-review, then ready. After merge: run
   python3 kb/_build_roep_display.py, commit the page (main's page is behind its inputs), dispatch
   program-requirements-college.yml step=display, put the run id in kb/receipts/noncredit_mirror_chip_s765.json
   display_run.run_id. Then PR C (Adult Ed page; keep #4107 Send-a-student). Later small PR: "same title" wording for
   fuzzy/stopword pairs (COBIx note).
6. Merge-delay audit PR #4151 ("COBIx merge: no dropped sweeps, ready trigger, retry unknown", relayed 3:55 PM PT): opened by a worker
   building it on claude/cobix-merge-no-dropped-sweeps. #4146 (relay) is CLOSED as superseded. Fill in two
   eligible-to-merged timings in its body after the next two merges. js-tests.yml waits on Sam (runner capacity).
   Until it lands, marking ready starts no sweep; the cron rarely fires, so a cobi-cto comment or JS-tests run does.
7. Next checkpoint: fix the "relay fix in flight" wording here, in ci_merge_lessons.md and branch_policy.md (the relay
   was dropped; root cause is GitHub's default block of pull_request_target on public repos).

Subscriptions dropped at handoff: #4145, #4147, #4148, #4149, #4150, #4151 (resubscribe in S772).
