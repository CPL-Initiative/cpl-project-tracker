---
title: A re-run of a pull request's failed jobs tests the original merge, so it cannot pick up a fixed main
created: 2026-12-08
updated: 2026-12-12
tags: [methodology, ci, github, pull-requests, fixes-main]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[ci_merge_lessons]]"
  - "[[commons_lessons]]"
  - "[[methodology-a-conflicted-pr-cannot-produce-a-ci-run]]"
artifacts:
  - .github/workflows/js-tests.yml
---

# A re-run tests the original merge

> **One-sentence summary**: re-running a pull request's failed jobs replays the run against the merge commit it was
> first built on, so a PR that went red because `main` was red stays red after `main` is fixed until the branch takes
> the new `main` once.

## Context

A `pull_request` run tests the merge of the PR head into `main` as `main` stood when the run started. When `main` is
red, every PR run started in that window inherits the failure. The fix lands on `main` as its own `fixes-main` PR,
and the natural next move, "re-run failed jobs", does not help.

## The claim

- A re-run reuses the original run's merge SHA. It answers "was that flaky", never "is `main` fixed now".
- To test a PR against a fixed `main`, give the branch the new `main` once: merge `main` in (or GitHub's update-branch),
  pushed once and explained on the PR. A new head SHA starts a fresh run on a fresh merge.
- Here a merge-only commit keeps COBIx's clear: the merge rules carry a "No blockers" over a head whose later commits
  only merged `main` ([`branch_policy`](../reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)).
  So the one merge costs no new review.

## How we got here

- S781 (2026-12-08): #4348 went red on a red `main`; after #4346 fixed `main`, a single re-run tested the old merge
  (`34c0f777`) and failed the same way; update-branch fixed it (`docs/ci_merge_lessons.md`, S781).
- S794n (2026-12-11): nine label-started runs all failed on the stale merge (`docs/ci_merge_lessons.md`, S794).
- S784 (2026-12-08): a PR whose `test` started before #4400 (`fixes-main`) merged failed again on rerun-failed-jobs;
  merging `main` into the branch once turned it green (`docs/commons_lessons.md`, S784).

## A label does not refresh the merge either (S794, 2026-12-11)

Adding a label to start a fresh `pull_request` run looks like a new run, and it is one, but it checks out the merge
ref GitHub last computed for the PR. On 2026-12-11 the night run gave nine cleared PRs a fresh `test` with the
`cobix-review` label after `main` was fixed; every run tested a merge that predated the fixes and failed on the old
red `main`. Only an event that moves the branch (update-branch, a merge of `main`) makes GitHub recompute the merge.

## The same again (S801, 2026-12-12)

`main` went red twice that day (a vocabulary guard at 20:29Z, then an out-of-memory suite). Each open PR that failed
on `main`'s failure stayed red under a re-run of its failed jobs until an event moved its branch; the fixes (#4678,
#4682) reached it only through a fresh run on a recomputed merge.

## When this applies (and when it doesn't)

- Applies to any check that runs on `pull_request` against the merge ref.
- A genuinely flaky failure (a timeout, a runner fault) is what a re-run is for; read the failure first.
- Merge `main` in only once, and only for this reason or a real conflict; the merge rules otherwise say merge `main`
  in only when GitHub reads the PR `dirty`. Pages deploys have their own rule: never `rerun_failed_jobs` there
  ([`playbook-github-pages-manual-redeploy`](playbook-github-pages-manual-redeploy.md)).

## See also

- [`methodology-a-conflicted-pr-cannot-produce-a-ci-run`](methodology-a-conflicted-pr-cannot-produce-a-ci-run.md),
  the other way the merge ref surprises a reader.
- `docs/ci_merge_lessons.md`, S781; `docs/commons_lessons.md`, S784.

---

*Authoring check: durable (still true a year out), reusable (peer
sessions/projects benefit), distilled (one concept), self-contained
(frontmatter + opener tell a stranger the claim).*
