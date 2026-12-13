---
title: A jsdom window frees once its test block yields the event loop, so a long suite runs each block as its own task
created: 2026-12-12
updated: 2026-12-12
tags: [methodology, testing, jsdom, memory, ci]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[cpl_funding_lessons]]"
  - "[[methodology-a-rerun-tests-the-original-merge]]"
artifacts:
  - tests/cpl_funding_nc_attestation.test.js
  - tests/lib/cpl_funding_harness.js
---

# A jsdom window frees once its test block yields the event loop

> **One-sentence summary:** a jsdom suite that boots its windows in one synchronous run keeps every window to the
> end and can outgrow CI's 2 GB heap; running each block as its own task, then closing its windows and letting the
> event loop turn, gives the memory back.

## Context

On 2026-12-12 (S801) `tests/cpl_funding_nc_attestation.test.js` aborted at CI's 2 GB heap in the lints job, on
`main` and on every open PR. It booted fifteen windows in one synchronous run, 100 to 200 MB each once a test drilled
into a college, and peaked at 2.3 GB RSS. The fix is #4682; the story is in
[`cpl_funding_lessons`](../cpl_funding_lessons.md).

## The claim

1. **A window booted inside a synchronous file stays rooted until the file ends.** Its `DOMContentLoaded` work sits
   on a microtask queue that one long synchronous run never drains, so `window.close()` and nulling the reference
   free nothing. The header of `tests/lib/cpl_funding_harness.js` measured this and concluded that nothing inside a
   file can free a window.
2. **That conclusion holds only for a file that never yields.** Run each block as its own task (await a turn of the
   event loop before the next block), close the block's windows, and allow a few collections with a turn between
   them. The microtasks drain, the roots go, and the memory comes back. #4682 took the same fifteen windows from
   2.3 GB to an 857 MB peak at a 2 GB heap (823 MB at 1 GB), with all 50 assertions unchanged.
3. **So the budget is per block, not per file.** A suite may grow past the harness's "about 15 windows per file"
   rule when its blocks yield; a suite that stays synchronous keeps that rule.

## How we got here

`main` went red with an out-of-memory abort, which also flaked an unrelated PR's lints job. Measuring RSS per block
showed the windows accumulating; splitting the blocks into tasks released them. COBIx cleared #4682 with two
non-blocking notes: add a `.catch` to `runBlocks().then(finish)` so a thrown block fails the run loudly, and correct
the harness header's `close()` note, which this note supersedes.

## When this applies (and when it doesn't)

- Applies to any `tests/*.test.js` file that boots several jsdom windows; measure its peak RSS before adding a block.
- A single block that boots many windows still holds them all until it yields; split the block.
- `tests/run.js` already gives each file its own process, so the process end remains the backstop.

## See also

- [`methodology-a-test-that-only-fails-under-load-is-racing-a-timer`](methodology-a-test-that-only-fails-under-load-is-racing-a-timer.md)
- [`methodology-a-rerun-tests-the-original-merge`](methodology-a-rerun-tests-the-original-merge.md): the same day's
  PR reds from `main`'s failure needed a fresh run, not a re-run of failed jobs.
