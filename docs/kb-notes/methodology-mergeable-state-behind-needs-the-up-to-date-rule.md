---
title: GitHub reads a pull request "behind" only under the up-to-date rule, so measure staleness with behind_by
created: 2026-12-11
updated: 2026-12-11
tags: [methodology, ci, github, pull-requests, merge-gate]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[ci_merge_lessons]]"
  - "[[methodology-a-rerun-tests-the-original-merge]]"
artifacts:
  - scripts/cobix_merge.py
---

# `mergeable_state` is not a staleness signal

> **One-sentence summary**: in a repository whose branch protection does not require branches to be up to date,
> GitHub reports a stale pull request as `clean` or `unstable`, never `behind`, so code that asks "is this PR behind
> `main`?" reads the compare API's `behind_by`.

## Context

The COBIx merge workflow (`scripts/cobix_merge.py`) gained `freshen()` in #4595 (S794, 2026-12-11): when a cleared PR's
`test` failed and the PR is behind `main`, it calls update-branch so the next run tests the current `main`. It keyed
on `mergeable_state == "behind"`, and it never fired.

## The claim

- `mergeable_state` describes whether GitHub will let the merge button work. Without the "require branches to be up
  to date" protection, a stale branch does not block the merge, so GitHub reports its other states (`clean`,
  `unstable`, `dirty`, `blocked`) and `behind` does not appear.
- How far a branch trails is a separate measure: `GET /repos/{owner}/{repo}/compare/{base}...{head}` returns
  `behind_by`. Staleness logic keys on `behind_by > 0`.
- A rule written against a state that the repository's settings never produce fails silent: no error, no action.
  Check a gate's trigger value against live PRs before trusting it.

## How we got here

Measured 2026-12-11 after #4595 merged: #4590 at `behind_by` 4 read `unstable`; #4552 at `behind_by` 61 read `clean`.
The follow-up PR moves `freshen()` to `behind_by` (`docs/ci_merge_lessons.md`, S794).

## When this applies (and when it doesn't)

- Applies to any repository without the up-to-date requirement, which is this one: the merge rules let a PR merge
  on `clean`, `unstable` or `behind` and merge `main` in only on `dirty`
  ([`branch_policy`](../reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)).
- In a repository that does require up-to-date branches, `behind` is reported and is a fair signal.

## See also

- [`methodology-a-rerun-tests-the-original-merge`](methodology-a-rerun-tests-the-original-merge.md): what a re-run or
  a label run tests when the branch is stale.

---

*Authoring check: durable (still true a year out), reusable (peer
sessions/projects benefit), distilled (one concept), self-contained
(frontmatter + opener tell a stranger the claim).*
