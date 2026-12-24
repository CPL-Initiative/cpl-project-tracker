---
title: "Repo size — what lives in the tree, what lives in the bucket, and the limits — lane state"
created: 2026-11-18
updated: 2026-12-24
tags: [reference, roadmap-lane, repo-size, receipts, infrastructure]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
  - "[[program-requirements-harvest]]"
  - "[[docs/engineering_practices_lessons]]"
---

# Repo size

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
section for a session. **What the lane is:** keeping the tracker small enough to clone, check out and test, by moving bulky
generated data into private storage and holding the tree under a limit on every pull request. Plan: issue #3476.

**History, closed:** this lane as it stood before the sweep, with every run and measurement, in
[`roadmap_archive_11`](../../roadmap_archive_11.md).

## Status

- ✅ **The tree is at 1,794 MB of its 2,000 MB limit (measured 2026-12-24, after the move).** It stood at 1,962 MB that
  morning and had grown about 45 MB in the week before. 170 dated files (168 MB) went to the private bucket: #5398, then
  `receipt-slim.yml` run 51645594991, each copy read back first, none left behind.
- ✅ The size guard, the private bucket and the display path through it are live.
- 🔨 The history rewrite is built and has Sam's go; it has never run.

## Sam's rulings in force

- *"Let's move the bloated data out first thing and make sure we don't allow to go beyond a limit."* and *"As cto you can
  restructure us."* (2026-11-17, `sam-repo-size-limit-2026-11-17`; [`sam_rulings`](../sam_rulings.md)).
- **The history rewrite: go,** on a quiet night with no pull requests open (2026-12-04).
- **Seven unlinked video drafts are withheld from the public site** (2026-12-10; #4562 merged).
- **No dependency-map rebuild inside a pull request;** `dependency-map.yml` does it on `main`, hourly.

## What lives where

- **The tree:** code, docs, the generated files the site serves, and one small index entry per stored file under
  `kb/receipts/index/`.
- **The private bucket `cpl-receipts`:** display receipts (`display/`), applied records (`display/applied/`) and dated row
  audit reports (`row_audit/`). One store module, `kb/_receipt_store.py`; its `PUBLIC_SAFE` table names what a run may hand out,
  because a run's download on this public repo is public.
- **A display receipt is never committed.** `step=display` stores it, files its index entry, and only then applies it.
- **A file leaves the tree only after the bucket reads back the same bytes** (`tests/receipt_move_gate_test.py`).
- **A move never takes a path the data dictionary names.** `receipt-slim.yml` runs
  `python3 kb/_build_commons_data_status.py --evidence` before it commits, and stops when one is gone. On 2026-12-24 the first
  crosswalk move emptied `kb/regional_cpl_out/`, which the COE entry named, and main's tests went red (fixed by #5406).
- **Row audit reports** leave daily (`kb/_row_audit_prune.py`); `latest.json` stays. `receipt-slim.yml` clears a backlog.
- **Dated run output** leaves through `kb/_dated_output_prune.py`: the fold reports (`kb/unclassified_fold/<date>/report.json`)
  every day, the newest 3 staying, and a regional crosswalk (`kb/regional_cpl_out/<run>/crosswalk.json`) on a
  `receipt-slim.yml` run. `applied.json` and `retires.json` always stay. A fold report names reviewers, so it is never in
  `PUBLIC_SAFE`.
- **A *Fail when a file stayed* on `receipt-slim.yml`** means the bucket already holds other bytes under that name. That was
  the 2026-12-22 failure: three row audit reports, fixed in S863.

## How a stored file comes back

- Re-apply a stored display receipt (the rollback): `step=display force="<receipt name> [<applied record>]"`.
- A rollback limited by a stored applied record names it by its old path,
  `force="<receipt name> kb/receipts/<record name>"`: the apply finds the entry and fetches the record to a temporary
  folder, checked by sha256 (`local_or_stored`), and refuses before any table read when the bucket cannot be read.
- Fetch one for a session: `step=fetch force=<receipt name>` hands it over as a one-day run artifact, for the
  `PUBLIC_SAFE` kinds only. COBIx found that a fetch artifact on this public repo would publish a private-bucket
  receipt; the table was the fix, confirmed by COBIx at 07:38Z 2026-11-18.
- A file removed by the one-time moves also stays in the parent of the commit that removed it.

## The limits (`scripts/repo_size_guard.py`)

A step of the `lints` job: no added or changed file over 5 MB outside the shrink-only `.github/repo_size_exceptions.txt`; 25 MB
compressed a pull request; the tree under 2,000 MB; a weekly job fails when `main` grew over 50 MB compressed in 7 days. The
base is the merge commit's first parent, since a pull request's own base value goes stale. The public site's own check warns
over 800 MB and fails over 1,000 MB.

## Part 5 runbook (the history rewrite)

**Sam's go (2026-12-04, 7:30 AM PT):** *"Repo-size Part 5 history rewrite: go, on a quiet night with no PRs open, per
docs/reference/lanes/repo-size.md."* `cpl_memory` `d-repo-size-part5-history-rewrite-go-sam-2026-12-04`. Rule 5's one
permitted rewrite of `main`. The executor is `.github/workflows/history-rewrite.yml` (dispatch only): `main`'s ruleset
21839496 (`deletion`, `non_fast_forward`; bypass Integration 262318) stops a session's force-push. Guard:
`tests/history_rewrite_workflow_test.py`. **LIVE (#4187, S774):** the workflow is merged and pinned in the `daily-dashboard` group.
Never run yet (read 2026-12-24).

- **What it removes:** `.github/history_rewrite_paths.txt`, one list for the live-file check and `filter-repo`: the
  display receipts (`kb/receipts/program_requirement_records_display_*`, which also catches the applied records), the
  videos and audio under `prototype/` (mp4, mov, webm, m4a, mp3, wav) and `exports/unified_courses.xlsx`. Every commit
  stays (`--prune-empty never`); HEAD's tree must be the same object before and after.
- **It refuses** on any open PR, any other run queued or in progress on `main`, `rewrite` without `confirm` =
  `REWRITE MAIN HISTORY`, or any listed path still at `main`'s HEAD. **HEAD still holds listed files (read 2026-12-24): the videos and audio under `prototype/` and the spreadsheet export, 155 MB.** Next 2
  (move them out of the tree) comes first, or the run stops at that step.
- **Backup:** a bundle of the full mirror (`refs/pull/*` included) in `cpl-receipts` under
  `history/<UTC stamp>_run<id>_<attempt>/`, as gzipped 40 MiB parts and `manifest.json` (the bucket takes 50 MB an
  object and gzip or JSON), read back part by part and as a whole by size and sha256 before `filter-repo` runs.
  Restore: `python3 scripts/history_backup.py fetch <prefix> repo.bundle` on a runner with the service key, then
  `git clone --mirror repo.bundle`.
- **Steps:** (1) dispatch `mode=dry-run` on `main`; read the step summary and the `history-rewrite-report-<run>` artifact
  (count-objects before and after, commit counts, the tree check). (2) On a quiet night, outside the cron rungs
  (06:17, 09:17, 12:17 UTC; 30 minutes clear), every PR merged or closed, dispatch `mode=rewrite` with the phrase.
  The dry-run's duration sets how wide that window must be: the run holds the `daily-dashboard` group, and a newer
  pending run in the group cancels an older one, so a cron rung inside the window can drop. It
  disables every active workflow with a timer (the list goes to the summary), pushes `main` alone with
  `MERGE_BOT_TOKEN` and a lease on the old head, and re-enables exactly that list in an `always()` step. (3) After a
  push: every session and clone re-clones (Sam's Windows clone and the vault clones included; `/coord` tells the live
  sessions), stale `claude/*` branches are deleted on Sam's list, the tags (`catalog-files`, as of 2026-12-04) are re-pointed
  at rewritten commits or deleted, since each still holds the old objects, and someone opens a GitHub Support request to purge
  the cached objects behind the old pull requests. Open PRs from before are re-created, never rebased (the playbook).
- **Unverified:** whether `MERGE_BOT_TOKEN` may bypass the ruleset (the run says *REFUSED* plainly and re-enables the
  timers); whether the job token's `actions: write` may disable and enable workflows; the bucket upload of a
  multi-GB bundle in parts (the dry-run proves it).

## Next, in order

1. **Keep the room.** At about 45 MB a week the limit is four to five weeks off, longer now that the fold reports leave daily.
   Measure again in January. The largest folders left: `kb/course_outcomes` 249 MB, `kb/program_requirements_college` 169,
   `kb/reference` 100, `prototype/funding_video` 78. Never raise the limit instead.
2. **The videos and the spreadsheet export out of the tree** (155 MB), which the rewrite needs. First a copy outside git for
   the Noncredit Summit film and the linked funding cuts, and new links in the Library records that point at a pinned commit.
   The pull request that does it lowers `TOTAL_CAP_MB` to 1,500, then 1,000.
3. **The history rewrite:** dry run, then the rewrite (runbook above).
4. Cap what the timed workflows commit to once a day; the session trim; `START_HERE.md` with the `CLAUDE.md` cut. Each in a
   plain session, not a conductor's.
