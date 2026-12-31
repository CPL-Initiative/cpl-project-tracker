---
title: When every merge conflicts a generated file, land the work as one wave pull request, not a chain
created: 2026-11-18
updated: 2026-12-31
tags: [methodology, merging, generated-files, ci, conductor]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[docs/engineering_practices_lessons]]"
  - "[[docs/kb-notes/methodology-stacked-pr-empty-squash]]"
  - "[[docs/reference/conductor_mode]]"
artifacts:
  - kb/_build_dependency_map.py
  - scripts/check_generated.sh
  - kb/migrations/.apply
  - kb/_build_commons_status.py
  - kb/_build_commons_data_status.py
  - .github/workflows/commons-data-main.yml
  - kb/_program_outcomes_add.py
---

# When every merge conflicts a generated file, land the work as one wave pull request, not a chain

> **One-sentence summary** — when each merge to `main` rewrites a generated file that every open pull request also
> carries, a chain of branches (each holding the one before it) survives one link and then conflicts, because a squash
> on `main` and a branch carrying the same change plus more both edit the same hunks; land the rest as one wave pull
> request: one merge of `main`, one CI run, one squash, and each carried pull request closed with a pointer.

## Context

The tracker regenerates `kb/dependency_map.json` and its `.md`, and the Commons data (`commons_data.json`), and CI
`--check`s them. Every code PR changes them, so the moment one merges, every other open code PR conflicts with `main`. A
PR in conflict gets no `pull_request` CI at all, and the `test` gate is the one sanctioned merge wait. S679 ran nine
merges in series at about 11 minutes each; on S680's night (2026-11-18) the runner pool was saturated and CI took 25 to
40 minutes. Detail: `docs/engineering_practices_lessons.md`, *S679* and *S680*.

## The claim

1. **A chain breaks after its first link.** S680 built five code PRs as a chain, each branch merging the one before it
   and regenerating the generated files. #3496 merged (`71548415`). #3498 then reported conflicts: `main` held #3496 as
   one squash commit, and #3498's branch held #3496's commits plus its own regenerations, and both edited the same
   hunks of the dependency maps and the Commons data. Git does not see the squash as the branch's commits, so every
   later link needed a merge of `main`, a new head and a new CI run, the serial cost the chain was meant to avoid.
2. **One wave PR lands the rest.** #3504 carried #3498 with #3501, #3490, #3503 and #3502, and the outcome PRs #3387,
   #3493, #3488, #3489 and #3421: one merge of `main`, generated files rebuilt once by their builders, one CI run, one
   squash. Each carried PR closes with a pointer to the wave.
3. **A merged branch carries its `kb/migrations/.apply` line.** Chaining copied #3496's `.apply` line onto other
   branches, and each push of such a branch re-triggered #3496's full-row apply (runs 44269433074 and 44272782139). The
   count guard refused both ("the UPDATE matched 0 rows, the plan names 39"), so nothing was written twice. A branch
   that merges another branch keeps `main`'s `.apply` text, and every apply file stays guarded and idempotent
   (`kb/_guarded_sql.py`).
4. **The checkpoint lands last**, after merging `main` with the wave on it, so it carries every generated file at its
   final state.
5. **Confirm each landing by `git log origin/main`**, never by the merged flag alone (`d-stack-top-retarget-s655`).

## Two records pull requests, one set of Commons files (S697, 2026-11-21)

Every pull request that changes program records also rebuilds the Commons files: `kb/status/commons.json`
(`kb/_build_commons_status.py`) and `kb/status/commons_data.json` with its college sidecars
(`kb/_build_commons_data_status.py`). Two such pull requests open on one night conflict on those files the moment
the first merges, as they did in S697.

1. **Merge one, then merge `main` into the next, take `main`'s side of each conflicted Commons file, and rerun both
   builders** under Python 3.12, CI's version
   ([`methodology-a-generated-file-is-built-with-the-runners-python`](methodology-a-generated-file-is-built-with-the-runners-python.md)).
   A hand-merged hunk of a generated file is never right; the builder's output from the merged inputs is
   (`p-commons-files-conflict-between-prs-s697`).
2. **`scripts/check_generated.sh` does not run either Commons builder**, so its last line can read current while the
   Commons files are stale. After a records change, run the builders and their tests,
   `tests/commons_status_build_test.py` and `tests/commons_data_status_build_test.py`; in S697 the second test found
   `commons_data.json` and the college sidecars stale where `check_generated.sh` had passed
   (`p-check-generated-misses-commons-data-s697`).

## The fix: build the file on main (S760, 2026-12-01)

The wave and the rebuild round treat the symptom: each merge still conflicts every other open PR that carries the
file. On 2026-12-01 the load PRs serialized on `commons_data.json` and its college sidecars: #4036 conflicted #4037,
#4040 and #4041; #4037 then conflicted #4040 and #4041. Sam's ask: *"Stop committing commons_data.json in PRs. Rebuild
it on main in a job that runs after each merge, and have the PR checks build it but not commit it."*

1. **Main builds it.** A workflow on each push to `main` (and after each census) rebuilds the file from the committed
   inputs and commits only a real change, so a timestamp alone never makes a commit. It defers while a census run
   on `main` is still writing the same files, and on a rejected push it resets to the new `main`, rebuilds and retries; it never
   force-pushes (#4047, `.github/workflows/commons-data-main.yml`).
2. **A PR builds it and never commits it.** The test jobs build it before any test, so every test that reads it sees
   the PR's own inputs. The gate fails a PR whose diff carries the file and prints the fix: merge `origin/main`, then
   `git checkout --no-overlay origin/main -- <the files>`.
3. **The generated-file check reads it as a notice,** like the dependency map, and a guard fails a branch whose own
   commits touch it.
4. **A PR already carrying the file restores `main`'s copy once,** then merges without conflicting. The merge that
   restores it changes the diff, so the reviewer's verdict on the earlier head does not carry over.

**Superseded in part (Sam, 2026-12-03, 5:23 and 5:30 AM PT).** `kb/status/collect_hunts.json` joined the set, and the
fix in steps 2 and 4 no longer merges main: it restores the copy main had at the branch point
(`git reset -q "$(git merge-base origin/main HEAD)" -- <the files>`), and the verdict carries over commits that only
merge main or rebuild these files. A cleared PR merges as it stands
([`branch_policy`](../reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)).

The same move took the dependency map out of PRs on 2026-11-18. Any file that every PR of a kind rewrites, and that
can be rebuilt from committed inputs, belongs on `main`.

## Two rounds of records in one evening (S881, 2026-12-30)

#5933 and #5938 each filed program records, and #5940 filed a round of program outcomes over the same colleges. Main now
owns the Commons files, and the rounds' other built files (the page file, the certifications, the outcome receipts) still
conflict when the first of them merges. What it took to bring #5938 in after the others, in order:

1. **Merge `main`, resolve, and commit the merge before anything is checked.** `scripts/check_generated.sh` compares the
   staged files with the point where the branch left `main`, and while a merge is uncommitted that point is still the old
   one. Every file `main` rebuilt since then reads as the branch's own change: *Commons data left to main: STALE, 44
   Commons data file(s) changed on this branch*. The command it prints would put `main`'s old copies back into the merge.
   Commit the merge, then run the check again; the 44 are gone.
2. **Then run the builders,** the page file last, on the merged inputs.
3. **A record filed on an outcomes round's own day belongs to that round.** `filed_after()` in
   `kb/_program_outcomes_add.py` leaves a record out of a round only when its batch carries a later day than the round's
   live read, so records filed that same evening enter the round's own counts (Modesto Junior 190 to 193, Woodland 65 to
   69) and its receipts go stale. Rebuild those receipts on the branch that files the records. A record the round never
   looked at is named, with its reason, under `outside` in `kb/program_outcomes_places/<college>.json`: Modesto Junior's
   44877, from a catalog that prints no outcomes for it.

## When it does not apply

A PR that touches no generated file merges on its own. A wave whose carried work has not all passed its second reader
waits for it, or leaves that PR out.
