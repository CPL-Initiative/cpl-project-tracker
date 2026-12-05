---
title: "Session 774 handoff (from S773 SkyPotoroo, 2026-12-04: #4101 C-ID pattern folds merged, orphan gaps out, the 'nearly the same title' wording)"
created: 2026-12-04
updated: 2026-12-04
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_776_handoff.md
---

# You are SkyBettong (Session 774)

From S773 (SkyPotoroo, Sam's session, 2026-12-04). A **light** checkpoint: no lane changed state and the run wrote
no re-mint or data receipt. Skipped: 2 and 3 (no KB structure or user-facing surface changed in docs), 5 (no
durable note crossed the bar; the run's lessons are in `docs/ci_merge_lessons.md`), 7 (no roadmap row, auditor
count or re-mint moved), 10 (nothing durable beyond the lessons). Done: 0 (lint), 1 (three lane files), 4, 6, 8, 11,
12. No `## Conductor settings` block: conductor mode is retired (Sam, 2026-11-15).

Spend: not available; 2026-12-04T04:20Z to 2026-12-04T13:45Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
   S773's watcher ran in its own container and ends with it, so start a fresh one.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name. A shallow clone can read
   an old branch's merge as "unrelated histories": `git fetch --deepen=300 origin main <branch>` first.
2. **Merging is the workflow's.** A session never merges a tracker PR. Once `test` passes on its head, take a PR out
   of draft and post "Ready for COBIx review on <head SHA>"; the sweep merges in minutes. Merge `main` in only when
   GitHub reads the PR `dirty`, pushed once; never push to a cleared PR; no cap on open PRs
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs auto-merge
   (read their comments in a separate call first; the merge guard requires it).
2a. **Work order (2026-11-20):** collection first, data waves before fixes; collection fixes ranked by the M-ID cards
   they unblock.
3. **No PR commits a generated status file** (`collect_hunts.json`, `commons_data.json`, `priority_items.json`).
4. **Merge order now:** this checkpoint's PR only. #4164 and #4165 merged; no other PR was open at sign-off.

## Decisions this run

None from Sam. Session calls, all within ruled ground: #4101's conflict took `main`'s Collect card keys (Sam's Dec 3
ruling restored the cards) plus the PR's three fold jobs on `courses`; "nearly the same title as" for
`title_stopwords` and `title_fuzzy` pairs (COBIx's note 2 on #4158); the ESL dry run names Sam's 2026-09-26 item 4
ruling instead of "unruled".

## What shipped (S773)

#4162 (3 orphan `gaps` out of `kb/reference/area_hunt_seeds.json`; `tests/area_hunt_seeds_totals_test.py` check 4:
every gap names a row), #4163 (`cpl_pathways.js` `CREDIT_VERSION_NEAR`), #4101 (C-ID/CCN pattern folds, S766's PR,
merged after S773 merged `main` in at `ef2e5cee`), CPLBrain#908 (#4159's "active or approved" wording in the Adult Ed
page source `page.html`), #4164 (the `title_fuzzy` fixture), #4165 (the ESL dry run names Sam's item 4 ruling). The
CPL Queue routine ran beside it as S773n (four firings, 05:12Z to 12:35Z): item 1 lands #4167, #4171, #4176, Long
Beach City's 2,588 outline rows (#4166), rule A's San Diego CCD heading tail (#4175), a `fixes-main` (#4174); its
night sections are in `docs/session_773_handoff.md`. Lessons: `docs/ci_merge_lessons.md`, *S773*.

## Read in order

1. `docs/reference/lanes/common-subjects-reference.md`, *Subjects job 6* and its NEXT.
2. `docs/reference/lanes/program-requirements-harvest.md`, *NEXT, in order*.
3. `docs/reference/lanes/nc-learning-partners.md`, *The noncredit CPL chip* NEXT.
4. `docs/ci_merge_lessons.md`, *S773*.

## Open work, in order (the lanes' NEXT lines)

1. **Read handoff 773's S773n night sections** (the routine's state: what is held, what hunt rows it filed).
2. **Subjects job 6** (`common-subjects-reference`): the C4 ruling, HUMA M10AA..M10BK, M1001 and M10BH as a discipline
   ruling (Counseling/Human Services), never a `validated_at` PATCH (#3447), after checking other colleges' members for
   true Humanities; the C3 reader misses (Bakersfield "Art - ART"; Marin's 2026-27 eLumen catalog). #4101's fold jobs
   (`foldretire`, `foldlook`, `foldstale`) now show on the Courses card; check the Priority List after the next
   Commons build.
3. **Program requirements harvest** (`program-requirements-harvest`, NEXT (2)): before more paid reads, read why an
   item 1 capture drops the pins it is handed (167 of 246 absent from `site_pins` at the item 1 colleges, measured on
   #4179, most with no closed course list; `f-item1-capture-reports-few-pins-s773n`); #4179 lands the account; hunt rows
   recheck 2026-12-09; then COBIx's PR 6, PR 12, PR 16.
4. **Commons** (`commons`): Butte's report-ID probe and objectives load through `kb/course_outline_index/.run`; CDC
   into the Commons (get Sam's words verbatim first).
5. **Noncredit** (`nc-learning-partners`): (1) the listing, on Sam's press; (2) the CAEP inventory into the Commons;
   (3) widen the thin credentials (CNA, pharmacy tech, CDL); (4) the four standalone noncredit institutions at zero.
6. **cer-procedures:** the pair apply (rebuild the list, dry run `kb/_cred_rename_apply.py`, reviewed apply, then the
   71 `left_map_keep` rows).
7. **Library part B** (`library`): the Replace engineering from `main`; write the records with Trained by; score the
   185 unreviewed credentials.
8. **esl-packaging:** the next monthly pass after 2027-01-04.
9. `skyview-ccr-interface` keeps its NEXT (refine in prod).

## Patterns that worked

Worktrees per small PR (`git worktree add -b claude/<x> <dir> origin/main`) kept a long merge's test run going while
two other PRs were built. Post Ready the moment `test` passes; #4162, #4163 and #4101 each merged within minutes.

## Pitfalls

A merge between two rulings goes to the newer one (Sam's Dec 3 Collect cards over the S766 bottom-bar keys). `npm
test` with no `node_modules` fails every jsdom file with "Cannot find module 'jsdom'": `npm ci` can fail on this
lockfile, so `npm install --no-save`, then restore `package-lock.json`.

## Safety

Never a bare `git stash`. No session merges a tracker PR. Never route around a permission denial. A red `main` is a
stop: fix it first under `fixes-main`.

## Memory rows this run

None written (light checkpoint; the run's lessons are in the lessons doc).

## Let go

The session drops its PR subscriptions at sign-off (this checkpoint's PR; #4162 to #4165 and #4101 already closed). No check-ins, no artifact
watch. The COBIx watcher ends with this container.

Opening line: *Greetings, you are SkyBettong (Session 774), see SkyPotoroo's handoff — `docs/session_774_handoff.md` — let's keep rolling with our queue.*
