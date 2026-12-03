---
title: Session 769 handoff (from S768 SkyBilby, EMERGENCY checkpoint)
date: 2026-12-03
tags: [handoff, session-769]
kb-status: internal
---

# Session 769 handoff

Written by S768 (SkyBilby) as an **EMERGENCY checkpoint** at about 14:10Z on 2026-12-03 (context meter under 50,000
tokens). Next moniker: **SkyKowari**.

**Not refreshed (deferred to S769):** lane files, `docs/INDEX.md` rebuild, the To-Do feed, the pipeline tab,
`kb/README`, the root README, the lessons doc, KB notes, `cpl_memory` rows for this run, the vault session note,
`scripts/queue_status.py --stamp`, `kb/_docs_audit.py`. Run a light `/checkpoint` first.

## Standing rules (Sam, 2026-12-03, 5:23 and 5:30 AM PT; supersede the standing block in handoff 768)

Merge a PR the moment `test` is green and the newest cobi-cto `Verdict: No blockers on <head>` names its head (or
COBIx posts a carry-over for a head that only merged main or rebuilt main-built files), in arrival order, as it
stands. No cap of 3 open. Re-merge main only on a real conflict (one push, then wait for COBIx's carry-over). Never
push to a cleared PR; follow-ups go in a new small PR. Fix blockers only, one push per finding. No PR commits
`kb/status/collect_hunts.json`, `commons_data.json`, its sidecars or `priority_items.json` (main builds them; #4119).
A load PR's script and `.load` are tested once; the load runs after merge; never re-run a read on a later push
(when a `kb/course_outcomes/.run` conflicts, take main's so the read does not fire again). Wake on COBIx comments,
not timers.

## Merged this run

#4105, #4109, #4100, #4115, #4111, #4102, #4119 (collect_hunts.json main-built; 9 Programs seed rows got owners).
CPLBrain #897, #900 (vault PRs auto-merge).

## Open, in order (check each head's `test` and newest COBIx comment, then merge as-is)

- **#4107** `257d2006` cleared. Waits on `test` (runners were backed up).
- **#4118** `8c0d0789` carry-over cleared, out of draft. Waits on `test`.
- **#4120** `8a1a3148` carry-over cleared, out of draft. Waits on `test`.
- **#4106** `22472900` cleared, but `lints (5)` FAILED: `kb/exhibit_side_by_side.json` is stale after the cert-link
  rebuild. The rebuild (`python3 kb/_build_side_by_side.py`, `tests/side_by_side_test.py` 37/37) is staged,
  uncommitted, in worktree `/tmp/claude-0/wt4106`. Once run 47117844674 ends, check the other shards, then commit
  and push once, then wait for COBIx's carry-over.
- **#4101** cleared on `d1ab9a05`; it really conflicts with main after #4102. A worker in `/tmp/claude-0/wt4101`
  was told to merge main per COBIx's comment 7380962085 (JOB_CARD and `cobi_area_bots.json`: main's `bar/*` keys
  plus `foldretire`, `foldlook`, `foldstale` on Courses) and push once. If no push landed, do it.

## In progress, not yet a PR

1. **The sweep PR** (Sam's 5:41 AM note and its add-on): a worker is committing locally on branch `sweep-local` in
   `/tmp/claude-0/wtsweep` (not pushed). Scope: `scripts/cobix_merge.py` accepts `behind`; carry-over ignores
   generated status files (`scripts/pr_change_same.py`); the fix text in `check_generated.sh` and the js-tests gate
   restores main's copy; `course-outline-census.yml` commits no `collect_hunts.json` on `claude/**`; handoff 768's
   standing block marked superseded; CLAUDE.md, branch_policy, cobix_pr_loop, conductor_mode, worker.md,
   conductor-brief, pr-gate.md, scheduled_sessions, ci_merge_lessons, the chain-PRs kb-note, collection_rules,
   csm_workspace_lessons; tests pinning the old wording; the hunt row held at handoff 768 :334-338 moved into
   `kb/reference/area_hunt_seeds.json`; sam_rulings' two Dec 3 rows with Replaced by filled; a receipt inserting the
   two ruling rows (`r-generated-status-on-main-and-carryover-sam-2026-12-03`, `r-merge-cleared-prs-as-is-sam-2026-12-03`).
   If the worktree is gone, redo it from Sam's notes. Push it on a new `claude/*` branch, open a draft PR, merge on
   green plus COBIx.
2. **The 14 Memory tab revisions** (Sam, 6:09 AM PT): COBIx's texts are in the upload
   `cobi-memory-tab-revisions-2026-12-03.txt` (ask Sam to re-attach if it is not on disk). One receipt PR, modeled on
   `kb/receipts/cpl_memory_s768n_rows_3_2026-12-03.sql`: per slug insert a new version with the text verbatim, set
   the old row's `superseded_by`, log in `cpl_memory_log`; keep kind, tags, affects, related; source gets "revised
   2026-12-03"; a working undo with balanced parens. Test once, load after merge, then confirm each
   `#memory/entry/<slug>` shows the new text. Slugs: r-every-tracker-pr-merges-on-cobix-check-sam-2026-11-30,
   r-cor-wave-merge-on-cobix-check-sam-2026-11-30, r-internal-commons-merge-on-cobix-check-sam-2026-11-30,
   f-cobix-verdict-carries-only-pure-main-merge-s760, r-ci-fast-set-cobix-carryover-red-main-stop-2026-12-01,
   r-commons-data-built-on-main-sam-2026-12-01, d-main-built-commons-set-includes-sidecars-s760,
   d-load-prs-wait-for-main-built-commons-s760, d-dependency-map-on-main-s683, d-merge-on-clean-when-files-disjoint-s691,
   p-records-prs-merge-one-at-a-time-s703, p-commons-files-conflict-between-prs-s697,
   p-dependency-map-serializes-merges-s679, p-branch-update-starts-read-only-workflows-s684.
3. **Small follow-ups COBIx named (non-blocking):** `bar/sources` to Courses in `cobi_area_bots.json` (#4102 note 5);
   #4101's `sam_rulings.md` row for the C-ID fold rule (3:35 PM PT) and the `commons_front.js` fold-read line;
   #4120's notes 2 and 3; `_course_outcomes_load.py` declared-rows max (#4111 note 2).

## Subscriptions held at sign-off

PR activity on #4101, #4106, #4107, #4118, #4120. Drop or take them over.
