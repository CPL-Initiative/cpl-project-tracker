---
title: A count built from committed files moves only when a file does
created: 2026-12-15
updated: 2026-12-15
tags: [methodology, commons, exhibits, data-flow]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[exhibit_canonicalization_lessons]]"
artifacts:
  - kb/_build_commons_status.py
  - kb/exhibit_audit/latest.json
  - kb/_audit_exhibits.py
---

# A count built from committed files moves only when a file does

> **A decision saved only in the database cannot change a figure the build reads from the repo.** Before saying a
> decision "clears" a count, trace the count back to its input and confirm the decision reaches that input.

## Context

The Commons status reports how many exhibit titles have left MAP and still wait on a decision (`facts.left_map`). Sam
ruled on 2026-12-15 that all 374 are kept (`r-left-map-keep-all-374-sam-2026-12-15`). Saving the keeps alone would not
have moved the count. Lessons: [`exhibit_canonicalization_lessons`](../exhibit_canonicalization_lessons.md), *S814*.

## The claim

A count has one input. When that input is a committed file (here `kb/exhibit_audit/latest.json`: `kb/_build_commons_status.py`
counts its title cards tagged `stale_kb_entry`, written by `kb/_audit_exhibits.py`), the count moves only when a run
rewrites the file. A decision stored in `kb_curation` changes
nothing the build reads until some step carries it into a committed file: on #4848's path the nightly writes
`kb/left_map_decisions.json` so the decided titles leave the count (expected, not yet observed at S814). Until that step exists and has run, the
surface keeps showing the old figure, and it is right to.

Three checks before promising a figure will move:

1. Name the file or table the count reads.
2. Name the step that writes that input, and when it runs.
3. After the change, read the figure from the surface, not from the decision table.

## How we got here

S814 (SkyTurnstone) found that keeps saved before #4848 never left the Commons status, because the status reads the
committed audit and no step carried a keep into it. #4848 loads the 374 keep rows and relies on the nightly to write the
decisions file; the Commons count reads 0 only after that run.

## When this applies (and when it doesn't)

Applies to any figure built in CI or a nightly run from committed artifacts (the Commons status, the dependency map,
generated JS). It does not apply to a surface that reads the live table at view time, where a saved decision shows at
once. Same family as the funding page's *Funds Qualified So Far*, which moves only when its builder's run rebuilds the
output.

## See also

- [`methodology-a-test-that-pins-a-generated-figure-fails-on-a-data-refresh`](methodology-a-test-that-pins-a-generated-figure-fails-on-a-data-refresh.md)
- [`cer-procedures` lane](../reference/lanes/cer-procedures.md), *Titles that have left MAP*
