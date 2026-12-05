---
title: A bulk rename breaks every test that pins a title
created: 2026-12-05
updated: 2026-12-05
tags: [methodology, testing, exhibit-canonicalization, ci]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - docs/exhibit_canonicalization_lessons.md
artifacts:
  - kb/cred_rename_plans/2026-12-04_exhibit_common_titles.json
---

# A bulk rename breaks every test that pins a title

> **One-sentence summary:** when a ruled apply renames hundreds of titles in the real data, every test that asserts a
> title string or the pre-apply state goes red at once; have tests read a title through the recorded moves, and expect
> a CI job that stops at its first red step to hide the rest.

## Context

S776 (2026-12-05) applied Sam's 557 common exhibit title changes as one ruled plan (#4206, apply 6611823f). Nine tests
on `main` failed after the apply. The plan PR itself had passed the steps that ran.

## The claim

### Tests on real data pin a moment, unless they read through the moves

A test that checks a fixture drawn from the committed data (`kb/unified_titles.json`, a rename plan, a fold) holds the
title as it stood the day the test was written. A bulk rename makes all of those strings wrong together. Re-pinning
the new strings only moves the failure to the next apply. The durable fix reads the title through the recorded renames:
`tests/lib/title_now.js` maps an old title to its current one for the JS tests, and `tests/lib/rename_rewind.py`
rewinds the data to a plan's before-state for tests that assert the pre-apply shape (both added by #4211, open at
this writing).

### A job that stops at its first red step hides the tests behind it

CI's lints job runs its steps in order and stops at the first failure. On the plan PR, `fold_unclassified`'s test
failed first, so the standards tests after it never ran; they surfaced only on `main`. A red job reports one failure,
never the count of failures.

## How we got here

#4206 merged; the apply landed; `main` went red with 9 failing tests (renamed titles pinned, or the pre-apply state
asserted). #4211 (label `fixes-main`) fixed tests only. Lessons: `docs/exhibit_canonicalization_lessons.md`, *S776*.

## When this applies (and when it doesn't)

Any apply that rewrites many identifiers or titles in committed data: renames, re-mints, folds. It does not apply to
tests on synthetic fixtures, which should stay pinned. Before a large apply, run the whole Python and JS suites against
the dry run's after-state, not only the CI steps that reach it.

## See also

- `docs/kb-notes/methodology-a-blocked-path-hides-the-defects-behind-it.md`
- `docs/reference/mid_lifecycle.md` (re-mints, the same shape for M-IDs)
