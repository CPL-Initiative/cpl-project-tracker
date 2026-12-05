---
title: A loop in a command substitution fails open
created: 2026-12-04
updated: 2026-12-04
tags: [methodology, ci, bash, github-actions, fail-closed, safety]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[docs/kb-notes/methodology-a-guard-must-fail-closed-when-it-cannot-decide]]"
  - "[[docs/kb-notes/methodology-a-failed-read-is-not-an-empty-result]]"
  - "[[docs/ci_merge_lessons]]"
artifacts:
  - .github/workflows/history-rewrite.yml
  - tests/history_rewrite_workflow_test.py
---

# A loop in a command substitution fails open

> **One-sentence summary** — `x=$(for s in a b c; do read_one "$s"; done)` exits with the status of the last pass
> only, so a failed read on an earlier pass leaves `x` short and every check on it reads "nothing found"; guard each
> read inside the loop with `|| { echo ...; exit 1; }` before any destructive step.

## Context

The repo-size history rewrite (`.github/workflows/history-rewrite.yml`, #4187) refuses to run while any other run on
`main` is queued, in progress, pending or waiting. It read those four statuses in one loop inside a command
substitution and counted the lines. COBIx's blocker on #4190 (S774, 2026-12-04) found that the check failed open.
Lessons: [`ci_merge_lessons`](../ci_merge_lessons.md), *S774*.

## The claim

- **A loop's exit status is its last command's.** In `runs=$(for s in queued in_progress pending waiting; do gh api
  ...; done)`, a `gh api` that fails on `queued` is followed by three that succeed; the loop, the substitution and the
  assignment all report success, and `runs` holds no line for the queued runs.
- **`set -e` does not save it.** Bash does not carry `errexit` into a command substitution (unless
  `shopt -s inherit_errexit`), so the failed pass does not stop the loop, and the assignment takes the substitution's
  status, which is the last pass's. GitHub Actions' default `bash -e` is no guard here.
- **An empty result then reads as "safe".** A check that counts lines in `runs` sees zero and lets the destructive
  step go ahead: the shape of [a failed read is not an empty result](methodology-a-failed-read-is-not-an-empty-result.md).
- **The fix is a guard on each read, inside the loop:**
  `gh api ... || { echo "::error::could not read $s runs on main; refusing." >&2; exit 1; }`. The `exit` leaves the
  substitution's subshell at once with status 1, the assignment takes it, and `bash -e` stops the step. A pipeline in
  the same step also needs `set -o pipefail`, for the same reason one level down.

## How we got here

#4187 merged the workflow with the loop unguarded. #4190 took COBIx's five non-blocking notes; his re-review blocked
on the loop, and commit `2414db85` guarded both run-status reads (the first refusal and the pre-push re-check).
`tests/history_rewrite_workflow_test.py` pins the guard.

## When this applies (and when it doesn't)

Any shell read that gates a destructive or irreversible step: a force-push, a delete, a migration apply, a bucket
purge. It does not matter where a failed read only makes a report thinner and nothing acts on it; there, say so in
the report instead. Reading one status per command, each with its own `|| exit 1`, avoids the loop entirely.

## See also

- [A guard must fail closed when it cannot decide](methodology-a-guard-must-fail-closed-when-it-cannot-decide.md)
- [`repo-size` lane](../reference/lanes/repo-size.md), *Part 5 runbook*
