---
title: A rule that re-decides its scope needs a fixed point
created: 2026-12-15
updated: 2026-12-15
tags: [methodology, exhibit-canonicalization, data-writes]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[exhibit_canonicalization_lessons]]"
artifacts:
  - kb/exhibit_blocker_rules.py
  - kb/_cred_rename_apply.py
  - .github/workflows/cred-pairs-apply.yml
---

# A rule that re-decides its scope needs a fixed point

> **One-sentence summary** — a rule that runs again over records it already changed must leave its own output as it
> is, or every rebuild after an apply proposes a new round of changes to the changes.

## Context

S817 (2026-12-15) built the runner for the exhibit pair re-points (`cred-pairs-apply.yml`). Rule 1 in
`kb/exhibit_blocker_rules.py` proposes a twin canonical name, such as *Substance Abuse (Industry Certification)*, for a
title that holds two kinds of credential. Lessons: [`exhibit_canonicalization_lessons`](../exhibit_canonicalization_lessons.md), *S817*.

## The claim

A rule whose scope is recomputed from the current records each night sees its own output after an apply. Unless the
rule recognizes what it made and skips it, the second run treats the new name as another candidate and proposes a twin
of the twin; the third proposes another. The rule needs a fixed point: applying it to its own output changes nothing.
The test is a rebuild after a simulated apply: it must propose zero changes, and anything it repeats must be harmless.

## How we got here

The pair plan was applied to a copy of the records in a scratch worktree and rebuilt. Before the fix the rebuild
proposed 92 twins of twins (*Substance Abuse (Industry Certification) (Industry Certification)*). After an `ON_TWIN`
skip and a `rule_made` mark, the rebuild proposed 0 re-points and the 61 confirms repeated harmlessly (#4874). No unit
test had caught it, because each test ran the rule once.

## When this applies (and when it doesn't)

Any nightly or repeated rule that writes into the same records it reads: renames, folds, merges, a classifier that
reads titles it titled. It does not apply to a one-time migration whose scope is a fixed, committed list; that list is
the fixed point.

## See also

- [`methodology-a-generator-that-lags-its-output-is-a-trap`](methodology-a-generator-that-lags-its-output-is-a-trap.md)
