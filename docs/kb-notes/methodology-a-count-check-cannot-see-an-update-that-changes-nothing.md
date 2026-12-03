---
title: A count check cannot see an update that changes nothing
created: 2026-12-02
updated: 2026-12-02
tags: [methodology, data-writes, supabase, migrations]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[data_write_rollback]]"
artifacts:
  - scripts/supabase_migrate.py
  - tests/supabase_migrate_test.py
  - kb/receipts/migration_s765_asl_beginner_reapply_46983652023.json
---

# A count check cannot see an update that changes nothing

> **A write's receipt that counts rows touched proves the rows were touched, not that they hold the new values; a
> guarded UPDATE is verified by reading the row back.**

## Context

The migration runner wraps each file in one transaction, backs up every row it changes through a row trigger, and rolls
the file back when the rows touched differ from the declared count ([`data_write_rollback`](../reference/data_write_rollback.md)).
In S764 a guarded UPDATE (#4090) passed every net and its receipt read applied, yet the live row kept its old title.

## The claim

Postgres counts an UPDATE as a touched row whether or not the stored values change. A BEFORE UPDATE row trigger that
returns `OLD` writes the old row back: `n_tup_upd` still counts it, the backup table still holds it, and every count net
agrees. Nothing that counts can tell an applied update from a reverted one. Only the values can.

So a value-changing write carries a value check: read the changed rows back after the apply and compare them with the
intended values, and where the runner can do it, compare each backup row with its live row (equal means the old row
came back).

## How we got here

#4090's rename of "American Sign Language Beginner Level - Credit by Exam" ran in run 46976095990 with its receipt
reading applied. A read of the live row in S765 returned the old title. The runner's backup trigger ended `return old;`
for both operations; correct for DELETE (the returned row is ignored) and wrong for UPDATE. #4092 returns NEW on UPDATE,
added a test that checks the live value (128 of 128 on a local Postgres 16), and re-applied the rename (run 46983652023;
read back "Elementary American Sign Language 1"). COBIx's follow-up on #4092 moves the comparison into the runner.

## When this applies (and when it doesn't)

Any write verified by counts: migrations, guarded UPDATEs through the connector, a loader's `inserted` total. An
INSERT-only load is safer, since an inserted row either exists or does not, though its values can still be wrong. A
DELETE is fully checked by a count plus the backup.

## See also

- [`data_write_rollback`](../reference/data_write_rollback.md), *The runner's safety nets* and *Follow-ups*
- `docs/commons_lessons.md`, *S764* lesson 9 and *S765* lesson 1
