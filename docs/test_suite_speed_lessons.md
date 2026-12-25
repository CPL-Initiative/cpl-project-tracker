---
title: Test suite speed — lessons
created: 2026-08-29
updated: 2026-12-25
tags: [lessons, testing, ci, performance, runner]
artifacts:
  - tests/run.js
  - tests/lib/limiter.js
  - tests/limiter.test.js
  - tests/runner_capture.test.js
  - .github/workflows/js-tests.yml
  - .github/workflows/test-durations-refresh.yml
related:
  - "[[methodology-measure-the-distribution-before-you-pick-a-parallel-strategy]]"
  - "[[methodology-a-test-file-is-a-memory-budget]]"
kb-status: internal
obsidian-folder: cpl-project-tracker
---

# Test suite speed — lessons

## 2026-08-29 — Session 206 (SkyCrush): 20.7 min → 6.9 min, and three symptoms that named the wrong thing

Sam: *"Is there anything I can safely do about the npm test? Takes so long now
that the code has grown."* **`npm test` 1,245s → 395s locally, and 20.7 min →
6 min 55 s in CI including `npm install`.** PR #1384. Nothing skipped, no
assertion changed.

### What was learned

**Measure the distribution before choosing a strategy.** Timing every file
individually took one loop and killed the design that sounded safest:
`cpl_funding_*` is **28 files and 967s of 1,245s — 78%**, so *"serialize the
heavy family, parallelize the rest"* is bounded at 967s no matter how many
workers you add. The heavy files ARE the suite. That turned the question from
scheduling into memory, which is a question with a measurable answer.

**`N × worst-file` is the wrong memory model.** Peak RSS: `cpl_funding_render`
**3,825 MB** (a lone outlier), the rest of the family ~2,100 MB, a typical file
258 MB. Modeling three concurrent as 11.5 GB forced the cap to 2. Running the
three heaviest together measured **6,187 MB** — peaks do not coincide. The cap
now derives from `os.totalmem()`.

**A static proxy must be scored before it is trusted.** The runner's own comment
documents *"~44 MB per booted window"*, so counting window boots looked like a
free heavy-file classifier. Checked against the timings: **2 correct, 23 missed,
4 false alarms** (`cpl_session.test.js` boots 33 windows in 2.1s). Window count
predicts memory, not time.

**The free win was in `npm install`, not the tests.** `playwright` is a RUNTIME
dependency but nothing under `tests/` requires it — only the browser-check
scripts, which are deliberately outside `npm test`. CI downloaded three browsers
on every run for a suite that never launches one.

### ⚠️ Three symptoms that named the wrong thing

Every one was found by running the **real suite end to end**; targeted tests
were green throughout.

1. **Pipes truncate.** `console.log` to a pipe is asynchronous, so a child ending
   in `process.exit()` discards whatever is still buffered. `spawnSync` never saw
   it — the parent was blocked, the OS pipe filled, and the child blocked on
   write rather than getting ahead. Measured: a child printing 20,000 lines then
   exiting delivered **3,179 lines through a pipe and 20,000 through a file
   descriptor.** It surfaced as `cip_crosswalk.test.js` reporting 178 of 354
   assertions, which the check-ledger called *"176 checks stopped running"* — the
   signal that means a rule was silently disabled. Every assertion had run.
2. **`node --check` parses; it does not resolve references.** A rewrite deleted
   the limiter's `require`, `--check` stayed green, and the runner died at
   startup having run **zero** tests.
3. **A hand-listed dependency set in a test fixture.** `check_ledger.test.js`
   copies the runner into a temp dir with a named list of `lib/` files, which did
   not include the new `lib/limiter.js`. `MODULE_NOT_FOUND` surfaced as four
   failing ledger assertions. It copies the whole directory now.

### ⚠️ Two design points that are load-bearing

- **It is a limiter, not a worker pool.** Every file gets its promise up front so
  the reporting loop awaits them in alphabetical order and the log streams in the
  serial runner's sequence. A pool would have held ~6 minutes of output, emitted
  it in one burst, and printed **nothing at all** if the job hung.
- **An unresolved promise does not keep Node alive.** The limiter's own test
  originally **exited 0** on a deadlock — a silent pass for the exact bug it
  exists to catch. Every wait is time-bounded and the check total is asserted.

### Current state

`tests/run.js` runs concurrently, width derived from measured RSS and the
machine's RAM (4 on a 16 GB runner, degrading to 2 or 1), overridable with
`TEST_CONCURRENCY`, and it prints its chosen width — a slow CI run was otherwise
indistinguishable from a serial one. `tests/limiter.test.js` 9 checks,
`tests/runner_capture.test.js` 6, check floor re-baselined 277 → 282 with nothing
lowered.

### Next concrete step

**Split `cpl_funding_render.test.js`.** At 3,825 MB against ~2,100 MB for the
rest of the family it alone forces the conservative cap; splitting it would let
the width rise on every machine. The repo has precedent — `cpl_funding.test.js`
was split into nine suites for memory, peak 8,642 → 2,393 MB. Secondary: seven
files still print no readable check count and are unprotected by the ledger.

## 2026-10-30 — Session 522 (SkyCrowberry): a lost summary, then a wait with no margin

- **A pipe write in the PARENT is as asynchronous as one in a child.** S206 moved the children to files for exactly this reason; the runner's own summary still went to the CI pipe and ended in `process.exit(1)`, which discarded megabytes of child output and the summary behind them. Reproduced through a pipe: 146 KB of 3.3 MB, no summary, read promptly or slowly. Setting `process.exitCode` and returning lets Node drain stdout. `tests/runner_capture.test.js` now runs a copy of the real runner through a pipe (11 checks; 4 fail against the old runner). #2572.
- **A check that passes alone and fails on its shard is a wait with no margin.** `library.test.js` (19) drops a Word file and waited two settles for JSZip; locally the read lands after exactly two, so any slower turn misses it. Poll for the condition, bounded, as the file's other async blocks already did. To prove it, delay the async step (300 ms on `JSZip.loadAsync`) and watch the old check fail CI's two checks while the new one passes.
- **CPU spinners did not reproduce it; a delayed step did.** Six busy loops on four cores left it green. Slowing the one async call the check waits on reproduced CI's exact pair of failures, which is the cheaper and surer test.
- **Adding a test file reshuffles every shard.** A file's neighbors change with any PR that adds or removes a test, so a load-sensitive check surfaces on an unrelated PR. Read the named file before blaming the diff.


## 2026-11-26 — Session 737 (SkyWhimbrel): the shards rebalanced, six lint shards, the docs-only lint skip

- **A durations table rots in a week, and rot costs the critical path.** `tests/durations.json` knew 597 of 714
  files; the 117 it did not know weighed the median (1.6 s), and `csm_workspace.test.js` read 84 s against 459 s on
  CI. Re-measured (`npm run test:durations`), the balanced split holds 778 s a shard where the old one gave 613 to
  1,043 s; the slowest suite shard went 9.2 to 7.7 min (#3873).
- **Rebalancing four lint shards could not beat runner noise.** One step reads 20 to 30% faster or slower from runner
  to runner (the Commons status rebuild: 207 s, then 360 s), so two rebalances still ran 9 to 11 min. Six shards, each
  step weighed at the slower of two runs and at least 1 s, brought the whole check to 7.7 min (run 45747296062, from
  10.3). The Commons status rebuild fills one shard alone, so `lints_shards_test` asks for one step a shard, not 20.
- **Trace a step's reads instead of grepping its source for a path.** A grep for `docs/` flagged most program steps
  (they name a docs path in a message, or write a report); `strace -e openat` over each heavy step showed 35 of 39
  (1,264 s) open no docs-shaped path. They skip on a docs-only diff (#3874, `tests/lints_docs_only_skip.json`); the
  four that do read docs (dependency map, the Commons data dashboard pair, the apply-workflow group check) run on
  every diff, and main's push run still runs everything.

### Next concrete step

Read the first docs-only PR's lints after #3874 merges: the skipped steps show as skipped and the job runs a few
minutes shorter. Re-run the lint reassignment (heaviest first, slower of two runs) when one shard drifts past the
others by a minute. The weekly job below re-measures `tests/durations.json`.

## 2026-12-25 — Session 877: the checks four at a time, and a weekly job for the timings

- **The timing table is re-measured on a GitHub runner every Monday, 13:00 UTC** (#5439, COBIx's patch, `test-durations-refresh.yml`). It opens or updates one pull request from
  `bot/test-durations` and never pushes to `main`. A table measured on another machine misleads: COBIx's box read `csm_workspace.test.js` at 188 s, and CI took 422 s.
- **Running one lints step four at a time saved about two minutes a run** (#5446, COBIx's patch). Before, the median of 25 full runs; after, one run: the whole run 19.1 to 17.1 min, the
  longest lints shard 18.1 to 15.9, the longest suite shard 10.3 to 10.1, the Commons status readers 355 s to 226 s.
- **Splitting the slowest file did not speed up the slowest shard** (#5443). The file went from 332 s to 223 s in its longest part, and the slowest shard's test step went from 414 s to 429 s,
  all funding tests. The table sets the balance, so correct the table before splitting another file.
- **`PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD` does nothing at Playwright 1.62.1,** which has no install scripts. A new workflow does not need it.
