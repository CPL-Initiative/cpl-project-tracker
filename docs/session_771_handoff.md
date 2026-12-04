---
title: "Session 771 handoff (from S770 SkyNumbat, 2026-12-03: the doubt overlay, the merge workflow, Butte outlines, fixing main)"
created: 2026-12-03
updated: 2026-12-03
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_773_handoff.md
---

# You are SkyDibbler (Session 771)

From S770 (SkyNumbat, Sam's session, 2026-12-03). A light checkpoint run at the context WARN line (about 108,000 tokens
left). Written: the lint, lanes `commons` and `common-subjects-reference`, lessons *S770* in `docs/commons_lessons.md`,
INDEX, this handoff, the memory rows, the vault note, `kb/status/course.json` and `subjects.json`. Skipped: 2, 3, 5
(no KB note crossed the bar), 7 (the Pipeline tab did not move), the headline and harvest SQL of step 12 (the
harvest lane did not move).

Spend: not available; 2026-12-03T15:56Z to 2026-12-03T21:05Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's (Sam, 11:30 AM PT, with MERGE_BOT_TOKEN).** A session never merges with
   `gh api PUT .../merge`. It takes a cleared PR out of draft and posts "Ready for COBIx review on <head SHA>" only
   after CI's `test` passes. A PR touching `kb/migrations/` is merged by the workflow after COBIx's No blockers (Sam, Dec 3, 12:59 PM PT).
2b. **Pre-push (Sam, Dec 3; `r-pre-push-fast-job-tests-2026-12-03`):** run CI's fast selection for the changed files
   (`git diff --name-only origin/main...HEAD | python3 scripts/ci_fast_select.py`), four at once; the full `npm test`
   (over 10 minutes; run it in the background) only for shared plumbing: `tests/run.js`, a CI workflow,
   `package.json`, a file many pages load. A migration file makes CI select full.
2a. **Work order (2026-11-20):** collection first, data waves before fixes.
3. **No PR commits a generated status file** (`collect_hunts.json`, `commons_data.json`, `priority_items.json`).

## Decisions Sam made this run

- Pre-push rule as above (the earlier "full npm test before every push" was replaced the same hour).
- 11:30 AM PT: the COBIx workflow merges; sessions do not (#4134 records it).
- ~12:00 PM PT, Butte outlines: Keep, COBI keeps hunting (his Nov 28 Call 7); five items, below.
- 12:36 PM PT: Subjects job 6, all 130 codes approved as recommended (below).
- COBIx (relayed): fix main first; then the merge-trigger PR; hold the Butte PR until main is green.

## What shipped (S770)

#4132 merged: the doubt row and Courses card read Sam's rulings live, "Prompt Bot", a collapsed row closes its prompt,
the hunts metric agrees with its row. #4133 closed. #4134 (CLAUDE.md and branch_policy: the workflow merges) is
cleared and clean, held only by red main.

## Open work, in order

1. **#4136, fix main** (`claude/fix-main-objectives-standing`, `6e18d6ec`, `fixes-main`). Check 5 of
   `tests/course_outcomes_objectives_standing_test.py` failed on Long Beach City's COSS 272 and LING 1 (#4118's trial),
   which print only "Student Learning Outcomes & Course Objectives" and no objectives list. The check now counts a miss
   only under a printed objectives heading. When `test` passes: mark ready, post "Ready for COBIx review on <SHA>".
   The lints job's Cuesta course_outcomes load timeout (batch 2) is separate and unexamined.
2. **The merge-trigger PR** (`claude/cobix-merge-ready-trigger`, pushed, no PR yet). `cobix-merge.yml` gains `pull_request_target: types: [ready_for_review]`,
   `branches: [main]`, no `ref:`; the comment block says why; `tests/cobix_merge_test.py` drops its "no
   pull_request_target" assertion for one pinning that exact trigger and still refusing `pull_request:` and `ref:`;
   `branch_policy.md`'s merge bullet adds "a PR leaving draft" and says the sweep skips drafts. Full `npm test` first.
3. **The Butte PR** (`commons` lane OPEN S770; `claude/butte-outlines`, pushed, no PR yet). Hold until main is green; the workflow merges it after COBIx's No blockers (Sam, 12:59 PM PT). Then item 1: Butte's public report IDs
   past 213 and its objectives load, through `kb/course_outline_index/.run` in CI (the sandbox gets a 403 on
   butte.curriqunet.com).
4. **Subjects job 6** (`common-subjects-reference` NEXT S770): one PR. Ask Sam or COBIx to paste the note again; it
   reached S770 as an upload and is in no repo. Saves go to `kb_curation` as `subject_decision` rows
   (`SUBJ:<slug>|<code>|<band>`), as `kb/migrations/2026-12-01_s761_subjects_college_saves.sql` did.
5. **Follow-ups owed by S770:** the owed-job redraw when the doubt live read fails (`commons_front.js` ~:1453).
6. Carried: #4122, #4120, #4106, #4101 (real conflict); close #4121 as superseded. Then handoff 770's items 2, 4 to 10
   (CDC into the Commons, the Memory tab revisions, Mt. San Antonio, program records, credentials, Subjects' 35 held,
   Library part B, the ESL monthly pass). `nc-learning-partners` and `skyview-ccr-interface` keep their lane NEXT lines;
   neither was worked this run.

## Patterns that worked

Read the failing page before changing a check: COSS 272 printed no objectives, so the check was wrong, not the reader.
A stored snippet loses its line breaks; a heading test cannot re-run on it, so correct stored rows with a test built
for the stored form.

## Safety

The auto-mode check denied a merge dispatch and a copy into the vault's `raw/`; neither was routed around. Never a
bare `git stash`. Push a branch before a checkpoint that may end the container (both S770 branches are pushed, no PR open).

## Let go

S770 holds PR subscriptions on #4134 and #4136; it drops them at sign-off. No check-ins, no artifact watch.

Opening line: *Greetings, you are SkyDibbler (Session 771), see SkyNumbat's handoff — `docs/session_771_handoff.md` — let's keep rolling with our queue.*

## Memory rows this run (rollback: delete by slug)

`r-pre-push-fast-job-tests-2026-12-03`, `r-cobix-workflow-merges-sessions-do-not-2026-12-03`,
`d-subjects-job6-approved-sam-2026-12-03`, `p-stored-snippet-is-not-the-page-2026-12-03` (each logged in
`cpl_memory_log`). Undo: `delete from cpl_memory where slug in (...)`.

## Emergency note (S770, 20:59Z)

S770 hit the context EMERGENCY line after this checkpoint. Not done since: posting "Ready for COBIx review" on #4136
and #4137 once `test` passes (both are out of draft with COBIx's No blockers); the merge-trigger PR (branch pushed,
full `npm test` not finished); the Butte PR (branch pushed). COBIx asked Sam who merges a migration PR (#4137 comment):
follow the ruling once relayed.

## Brief relayed after the checkpoint (COBIx, Dec 3; Sam ruled 12:59 PM PT) — do these first

Sam ruled: the merge workflow merges PRs that touch `kb/migrations/` (the `.apply` pointer included) once COBIx's
review has read the SQL and posted No blockers on the head. No person or session merges them. This replaces S760's
"a session merges a migration PR by hand" and this handoff's earlier "Sam merges it by hand".
1. One small PR: drop the `kb/migrations/` hold in `scripts/cobix_merge.py` (MIGRATIONS, ~lines 18-20, 55-60, 106,
   113; comments cite this ruling); say the same in `docs/reference/branch_policy.md`; in `tests/cobix_merge_test.py`
   replace the hold test with a migration PR that merges on No blockers. Keep the funding-to-colleges hold exactly.
   Leave the safety nets in `scripts/supabase_migrate.py` (#4045) alone. CI plumbing: full `npm test` first.
2. In that PR (or the next checkpoint) fix the `commons` lane's Butte line the same way.
3. Open the Butte PR once main is green; no "Sam merges by hand" on it. Its full `npm test` passed locally at 21:1xZ on Dec 3 (exit 0, no FAIL), so it needs only a rerun if main moved.
4. #4136: leave it alone (full-mode run 47200357475; COBIx starts the sweep when it passes).
5. #4106: merge main into it and fix only the conflict.
