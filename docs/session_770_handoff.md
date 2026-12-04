---
title: "Session 770 handoff (from S769 SkyKowari, 2026-12-03: the acted marker, Collect keeps its cards, Kinesiology job 7)"
created: 2026-12-03
updated: 2026-12-03
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_773_handoff.md
---

# You are SkyNumbat (Session 770)

From S769 (SkyKowari, Sam's conductor session, 2026-12-03), which also ran the checkpoint S768's emergency handoff
(#4121, draft, never merged) deferred. **A full checkpoint**: #4127 is a Rule 10 data write. Written: the lint, lane
`commons` (back under 20,000 bytes: S766's Priority List paragraphs and the stage 2 list moved verbatim to
`docs/roadmap_archive_9.md`), lessons *S769* in `docs/commons_lessons.md` (S654 and S655 moved verbatim to
`docs/commons_lessons_archive_2.md`), INDEX, this handoff, `kb/status/course.json`, a drafted memory receipt. Skipped:
2, 3, 5 (no KB note crossed the bar), 7 (the Pipeline tab did not move); `common-subjects-reference` (it does not track
the doubt job). Left to the conductor: step 10's rows (receipt below), step 12's headline and harvest SQL and
`get_trigger`, the vault note (11).

Spend: not available; 2026-12-03T14:15Z to 2026-12-03T15:55Z.

## Open with the standing block (Sam, 2026-12-03, 5:23 and 5:30 AM PT; supersedes handoff 768's)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`
   comment, and read a PR's whole thread in the same step as its merge.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merge rules:** merge the moment `test` is green and the newest `cobi-cto` "No blockers" names the head (or a
   carry-over for a head that only merged `main`), in arrival order, as it stands. No cap on open PRs. Re-merge `main`
   only on a real conflict. Never push to a cleared PR; follow-ups go in a new small PR. No PR commits
   `collect_hunts.json`, `commons_data.json`, its sidecars or `priority_items.json`. Wake on COBIx, never a timer.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`;
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order:** **#4127** (Kinesiology job 7), **#4128** (Collect view links), this checkpoint PR, then the carried
   PRs below in arrival order.

## Decisions Sam made this run

- 6:58 AM PT: he did not ask to move Collect into a bottom bar; a click that opens a new view opens it in a side or
  bottom bar on the page (`r-sbbar-views-sam-2026-12-03`, supersedes `r-cdc-bottom-bar-sam-2026-12-02`).
- 7:31 to 7:37 AM PT: Kinesiology doubt job 7, keep 9, move 5 to Health under the M1142 rule; 7:43 AM PT: KINE 303
  (College of the Desert) and KIN A001N (Orange Coast) off M9026 to M1801. Words are the relay's: the Courses bot's
  file `common-subject-doubt-job7.md` was unreachable.
- 7:05 AM PT, relayed by COBIx, not yet seen verbatim: College Data Collection folds into the Commons (below).

## What shipped (S769)

Merged: **#4124** (`78619c80`, a folded hunt seed never pulls a recheck back to its passed date; main's red
`commons_hunts` test green), **#4123** (`da22a83f`, "Sam acted on this M-D-YY" from durable records), **#4126**
(`e6099210`, Collect keeps its cards; its detail opens in `#cmf-cview`; CLAUDE.md bullet and audit guard).
Open: **#4127** (`2b9093cc`, 30 rows live, cohort `sam-rulings-s769@bot`), **#4128** (`94eca2f5`).

## Read in order

1. `docs/reference/lanes/commons.md`: the S769 LIVE, OPEN and NEXT paragraphs.
2. `docs/commons_lessons.md`, *S769*.
3. #4121's `docs/session_769_handoff.md` (branch `claude/zen-cori-bs7c37`) for S768's carried items.

## Open work, in order (the lanes' NEXT lines)

1. **#4127, then #4128** (`commons`): merge on the gate; read the doubt page after main's rebuild (0 listed).
2. **College Data Collection into the Commons** (`commons`, one PR): get Sam's 7:05 AM PT words verbatim, then fold
   CDC's best metric cards into the Commons cards by mission, show CDC's college rows in the bottom bar, and start the
   ETA widgets collapsed when the bar opens.
3. **Carried PRs** (S768's handoff): #4122 (the Dec 3 merge rulings sweep), #4107, #4118, #4120, #4106 (the
   `exhibit_side_by_side.json` rebuild), #4101 (real conflict with `main`). Close #4121 as superseded by this handoff.
4. **The 14 Memory tab revisions** (Sam, 6:09 AM PT; `memory-tab`): one receipt PR, slugs in handoff 769.
5. **Mt. San Antonio** (`commons`): confirm #4096's `.load` with a live read, then its SLOs and programs of study.
6. **Program records** (`program-requirements-harvest`): item 1's paid reads, a free capture before each.
7. **Credentials** (`cer-procedures`): the pair apply, after #4106.
8. **Subjects** (`common-subjects-reference`): file the 35 held and the 50 under 90, then the dry run.
9. **Library part B** (`library`): part A (#4095) merged, so part B (Replace, version history with Restore) starts from `main`; it waits behind collection.
10. **ESL monthly pass, overdue** (lint, 35 days): `python3 kb/_esl_monthly_pass.py --session 770`.

## Patterns that worked

Restore what a misread ruling removed and keep the part he did ask for, in one PR with a guard on his words. A marker of
a person's act reads committed records, never session state.

## Safety

Never a bare `git stash`. Never route around a permission denial or a hook refusal. A human-verified memory row changes
only by an explicit, receipted UPDATE. A relayed ruling says it is relayed on its receipt.

## Let go

S769 holds PR subscriptions on **#4127** and **#4128**, and may have a safety-net check-in pending; drop or take them
over. It holds no artifact watch. S768's subscriptions (#4101, #4106, #4107, #4118, #4120) are not S769's.

Opening line: *Greetings, you are SkyNumbat (Session 770), see SkyKowari's handoff — `docs/session_770_handoff.md` — let's keep rolling with our queue.*
