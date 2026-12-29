---
title: A fast test set cannot see a new path, and a new CI mode needs one run per fault class
created: 2026-12-01
updated: 2026-12-29
tags: [methodology, ci, testing, merge]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[ci_merge_lessons]]"
  - "[[branch_policy]]"
artifacts:
  - scripts/ci_fast_select.py
  - .github/workflows/js-tests.yml
  - tests/pages_allowlist.test.js
  - tests/hunt_rows_no_rewrite_test.py
  - kb/hunt_rows.py
---

# A fast test set cannot see a new path, and a new CI mode needs one run per fault class

> **One-sentence summary** — a test set chosen by the names a change touches misses every test that checks the
> whole tree, so a docs-only PR can pass its fast set and turn `main` red; and a new CI mode meets its own faults
> one per PR until it has run once against each kind of change.

## Context

The tracker's PRs run a fast set since #4043 (S759): `scripts/ci_fast_select.py` picks each test that is a changed
file or names one (by path, basename, module or record folder), and the full set runs on `main` after the merge.
S761's first day in fast mode lost four CI rounds to it. Lessons: [`ci_merge_lessons`](../ci_merge_lessons.md), *S761*.

## The claim

### A whole-tree check is invisible to name-based selection

Some tests read the whole repository rather than a file: `tests/pages_allowlist.test.js` (guard B) fails when any
tracked file is neither published nor withheld. No such test names the new file, so a selector that matches names
never picks it. #4056 added one report under a new folder, `kb/reports/`; its fast set was green, and the full set on
`main` went red. #4058 withheld the folder (`fixes-main`). The fix in the selector is a class, not a name: a change
that **adds** a path selects every whole-tree check (the allowlist, the docs index `--check`, the size lints).

### A new CI mode needs one run per fault class before PRs depend on it

The fast job's first runs met three faults no full-set run could: it installed no Python packages (every openpyxl
builder read STALE, #4052), the runner has no vault (the open-asks line failed, #4053), and (25b) raced a 600 ms
retry that passed only under `tests/run.js` because the fast job runs files directly (#4054). Each surfaced on a
different PR. Before a mode carries real PRs, run it once per kind of change: code, data-only, docs-only, a new
folder, a migration, and a test edited alone.

### Naming the class in a note does not run the check: put the check on a list the picker always adds

The paragraph above named the cure on December 1, and the picker never took it. On December 28 the same fault came back:
[#5714](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5714) added one file under `kb/`, passed its short run, and turned `main` red ([#5717](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5717) withheld the file). Since
[#5720](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5720) the picker holds `ALWAYS`, the checks that read the whole repository in seconds, and adds them to every short run.
A test on the picker fails when one leaves the list.

### A guard that compares with a base must find the base, or fail

The short run checks out one commit and passes no arguments. `tests/hunt_rows_no_rewrite_test.py` compares each tracked row
with `main`; with no base to read it printed a note and passed, so an owner change went through unrecorded (#5644). It now
takes the base from the merge commit GitHub tests (its first parent), fetches that one commit, and requires the
comparison. Its own test builds a small repository, clones it one commit deep, and sees the change caught.

## How we got here

#4050 (the S760 checkpoint) was the first fast-mode PR; its failures named faults 1 and 2. #4053 met the vault line,
#4056 the allowlist. Each fix PR touched `.github/` and so ran the full set, which is why none of them caught the next.

## When this applies (and when it doesn't)

Any selective CI: path filters, affected-test pickers, monorepo "changed packages" jobs. It does not apply where the
fast set is a strict subset that `main` never relies on, or where every whole-tree check runs on every PR anyway.

## See also

- [`branch_policy`](../reference/branch_policy.md), *Fast set, full set and the COBIx merge*
- [`methodology-chain-prs-when-every-merge-conflicts-a-generated-file`](methodology-chain-prs-when-every-merge-conflicts-a-generated-file.md)
