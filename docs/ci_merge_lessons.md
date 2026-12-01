---
title: CI and merge machinery — Decisions & Lessons
date: 2026-12-01
prs: [4011, 4027, 4028, 4032, 4043]
tags: [lessons, ci, merge, branch-policy, cobix, testing, migrations]
artifacts:
  - .github/workflows/js-tests.yml
  - .github/workflows/supabase-migrate.yml
  - docs/reference/branch_policy.md
  - kb/_outcome_read_order.py
related:
  - "[[docs/reference/branch_policy]]"
  - "[[docs/test_suite_speed_lessons]]"
  - "[[docs/kb-notes/methodology-a-test-that-pins-a-generated-figure-fails-on-a-data-refresh]]"
---

# CI and merge machinery — Decisions & Lessons

How a tracker PR reaches `main`: the `test` check, COBIx's check, the fast set, and the workflows that merge and
apply. The rules themselves live in [`branch_policy`](reference/branch_policy.md); this doc keeps what was learned.

## S759 (SkyPetrel, 2026-12-01): the merge rule widens, and main goes red on data

**Sam's rulings this day.** At 5:17 AM PT: only funding figures published to colleges wait for him; a migration apply
and a delete merge on green `test` plus COBIx's check, behind the safety nets (a backup copy before any delete or
overwrite, the receipt's undo line, a hard stop on DROP, TRUNCATE or more rows than declared, and the morning brief
listing changes to people's saves); migrations apply only from `main` after the merge; no *Fine* card for a migration
(`r-only-funding-waits-for-sam-sam-2026-12-01`). In session: COBIx's *No blockers* carries to a head that only merged
`main` in; Sam does not review diffs; a red `main` is a stop; PRs run a fast set; no merge queue yet
(`r-ci-fast-set-cobix-carryover-red-main-stop-2026-12-01`).

**#4043, the machinery (open at checkpoint, head `7642af79`).** Gate modes full, fast and carry
(`scripts/ci_fast_select.py`, `scripts/pr_change_same.py`); `cobix-merge.yml` with `scripts/cobix_merge.py`, which
merges only with the secret `MERGE_BOT_TOKEN` and reads an anchored `Verdict: No blockers on <40-hex>` line; a red-main
stop in `cor-wave-intake`; a `merge_group` trigger with no merge queue (its ruleset blocks the bots' direct pushes;
Sam: *"Fine, no queue yet"*); `supabase-migrate.yml` applies only from `main`. COBIx's eight findings are addressed, and
COBIx routes this PR to Sam once a head is clean. #4043 moves merge-rule prose out of CLAUDE.md, which still reads 65,018 bytes against the 60,000 budget; at ~13:35Z Sam deferred the rest: *"let .md go for now and we can clean up later."* The cleanup is later work, never a blocker, and the merge-rule tests read the moved passages in their new home.

**Lessons.**

- **A test pinned to live committed data breaks on a data day.** Three times on 2026-12-01: the seven-falses test after
  #4019 (#4028), the widget and noncredit-decisions tests (#4032), then three Commons tests after the 07:59Z census.
  Pin a fixture: [`methodology-a-test-that-pins-a-generated-figure-fails-on-a-data-refresh`](kb-notes/methodology-a-test-that-pins-a-generated-figure-fails-on-a-data-refresh.md).
- **Two test-fix PRs can deadlock.** Each is red on the failure the other fixes, so neither passes `test`. Put every fix
  for one red `main` in one PR, labeled `fixes-main`.
- **A merge made with the built-in workflow token starts no push workflows.** GitHub suppresses runs triggered by that
  token, so a bot merge with it leaves `main`'s push jobs (census, dependency map, migrate) unrun. That is why
  `cobix_merge.py` needs a separate `MERGE_BOT_TOKEN`.
- **A merge queue needs its ruleset to admit the bots' pushes.** The queue's required ruleset blocked the cron's
  direct pushes to `main`, so it waits.
- **A read ranking keys on the read's date, never the run number's size** (#4027, `kb/_outcome_read_order.py`):
  `int(run)` orders runs from different workflows arbitrarily. The loader ranks by the slices' `at`; the readers by
  `loaded_at`, standing in for the read date until a `read_at` column exists
  (`d-read-order-loaded-at-stands-for-read-date-s759`).
- **Postgres `en_US` collation is not byte order**, so an md5 over an ordered aggregate differs by sort alone. Sort with
  `collate "C"` in a receipt's read-back.
