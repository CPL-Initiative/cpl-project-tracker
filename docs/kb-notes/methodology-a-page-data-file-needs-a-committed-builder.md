---
title: A page's data file needs a committed builder
created: 2026-12-21
updated: 2026-12-21
tags: [methodology, generated-files, library, data-freshness]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[docs/library_lessons]]"
  - "[[docs/kb-notes/methodology-a-pr-that-changes-a-builder-runs-the-builder]]"
  - "[[docs/kb-notes/methodology-a-second-copy-of-a-fact-is-a-stale-copy-waiting]]"
artifacts:
  - kb/_build_adult_ed_could_adopt.py
  - library/adult-ed-cpl-starting-points/caep_core.json
---

# A page's data file needs a committed builder

> **One-sentence summary:** a data file that a page reads stays true only while a committed script, run on the
> schedule that refreshes its inputs, can rebuild it and check it; a file written once by a script nobody committed
> freezes on the day it ran and still reads as current.

## Context

The public Library's Adult Ed and Noncredit page (`library/adult-ed-cpl-starting-points/`) showed CNA with 0 colleges
that could adopt it while the Exhibits tab named 18. Sam found it from the page (2026-12-21, S856). The page's Could
adopt counts came from `add_could_adopt.py`, run once in November and never committed. Lessons:
[`library_lessons`](../library_lessons.md), *S856*.

## The claim

1. **Every data file a page reads has a committed builder.** If the script is not in the repository, nobody can
   rebuild the file, review its join or notice that its inputs moved.
2. **The builder has a `--check`.** The check rebuilds in memory and fails when the committed file differs, so CI or
   the nightly run can tell stale from current.
3. **The builder runs where its inputs refresh.** A builder that only a person runs by hand drifts as surely as a
   missing one; it belongs on the workflow that rebuilds its inputs (here, after the Exhibits review queue in
   `cer-procedures.yml`).
4. **The builder counts what its join misses.** A join on an id prints the ids that found no match, so a miss is a
   number on the run log rather than a silent zero on the page.

## How we got here

#5238 added `kb/_build_adult_ed_could_adopt.py`, which rebuilds every family's `potential` from
`kb/exhibits_adoption.json`, joined on the `Exhibit=` id in each Quick Adopt builder link: 319 pairings became 548,
CNA went from 0 to 17, and the run prints the 7 builder exhibits that no canonical credential file names. Wiring it
into the nightly workflow is a separate high-risk PR, because it changes a workflow.

## When this applies (and when it doesn't)

It applies to any committed file a view renders: page JSON, generated JS, a status file. It does not apply to a
hand-kept record whose writer is a person (a lane file, a ruling), where the person is the builder; those carry an
"as of" date instead.

## See also

- [`methodology-a-pr-that-changes-a-builder-runs-the-builder`](methodology-a-pr-that-changes-a-builder-runs-the-builder.md)
- [`methodology-a-second-copy-of-a-fact-is-a-stale-copy-waiting`](methodology-a-second-copy-of-a-fact-is-a-stale-copy-waiting.md)
- [`methodology-a-dispatch-only-feed-goes-stale-without-a-sound`](methodology-a-dispatch-only-feed-goes-stale-without-a-sound.md)
