---
title: A live five-record trial catches what a clean fixture hides
created: 2026-12-11
updated: 2026-12-18
tags: [methodology, testing, fixtures, readers, course-outcomes]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[docs/kb-notes/methodology-a-fixture-too-small-to-fail-makes-a-guard-a-decoration]]"
  - "[[docs/program_requirements_harvest_lessons]]"
artifacts:
  - kb/_course_outcomes_read.py
  - tests/chaffey_outline_reader_test.py
---

# A live five-record trial catches what a clean fixture hides

> **One-sentence summary** — before a reader's full run and load, read about five real records from the live source
> and check every field the loader writes, because a fixture is usually a cleaner copy of the source than the source.

## Context

Outline readers parse a college's own pages into `course_outcomes` rows. Each ships with a fixture-backed test, then a
trial run, then the full read and the load.

## The claim

A fixture proves the parser handles the shape someone copied; it says nothing about the fields the copy left tidy. The
trial must check **every field the loader writes**, not only the field the reader was built for. Five records are
enough to see a systematic field error and cheap enough to run before every full read.

## How we got here

Chaffey's reader (#4570, S793) passed its tests. The trial (run 48716654993) read five courses with the SLOs right,
yet filed "TOP Code: ... Transfer Status" as each course title: the fixture's catalog entry was cleaner than the live
one, and the loader writes `course_title` from that field. The fix (#4582) went in before any row loaded.

## When this applies (and when it doesn't)

Any reader or loader whose source is a live page or export. It does not replace the fixture test, which guards the
parse against regressions; the trial guards against the fixture being wrong about the source.

## A second case: a button that calls a deployed function (S838, 2026-12-18)

My CPL Stories' Refresh now (#4877) shipped with a jsdom guard that proved the call. The deployed function held no dispatch token, so every press from Dec 15 to Dec 18 answered 503; nobody pressed it until Sam did. The fix (#5078) was one fallback token. The same rule holds: a control that calls a deployed function is not done until one live press returns 200 and the run it starts succeeds.

## See also

- [`methodology-a-fixture-too-small-to-fail-makes-a-guard-a-decoration`](methodology-a-fixture-too-small-to-fail-makes-a-guard-a-decoration.md)
