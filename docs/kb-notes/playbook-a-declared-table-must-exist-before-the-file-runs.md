---
title: A declared table must exist before the migration file runs
created: 2026-12-10
updated: 2026-12-10
tags: [playbook, supabase, migrations]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[docs/cpl_assistant_lessons]]"
artifacts:
  - scripts/supabase_migrate.py
  - kb/migrations/2026-12-09_sierra_chat_retention.sql
---

# A declared table must exist before the migration file runs

> **One-sentence summary** — `supabase_migrate.py` backs up every table a file declares before the file runs, so a
> file that creates a table, schema or extension and then writes to it goes in two applies: create first, write second.

## Context

Sierra's 90-day chat retention schedules a nightly delete with pg_cron. The file declares `cron.job` because
scheduling inserts a row there. pg_cron was not installed live (S789, 2026-12-10), so the `cron` schema and its
`job` table did not exist when the runner prepared the file.

## The claim

The runner wraps a file in one transaction and, **before the file's first statement**, creates
`<table>_backup_m<version>` beside each table a `-- declared-rows:` line names, plus a row trigger that copies each old
row into it. That preparation reads the table's shape (`like`), so it fails when the table does not exist yet. The
same holds for any table the file itself creates (the runner's own comment says so: COBIx on #4061).

So the work splits:

1. **Step 1:** a file that only creates the thing (here `create extension if not exists pg_cron`), with no
   declared-rows header because it writes no rows. Apply it through `.apply`.
2. **Read live:** the table exists, and the migration role can create a table in that schema (the backup lands
   beside the declared table, so `cron` must accept it).
3. **Step 2:** the file that writes, with its declared count, through `.apply` again.

A drop has the mirror rule: the runner refuses to drop a table that existed before the file. Dropping a backup table
after a verified apply goes through `apply_migration`, and the file is committed afterwards as the record (S789:
#4514).

## How we got here

S789's retention apply was planned as one file. Reading the runner before the PR showed the backup step would run
against a schema that did not exist; #4515 became step 1 (enable pg_cron alone). The scrub's backup tables were
dropped the same day through `apply_migration`, since the runner refuses that drop by design.

## When this applies (and when it doesn't)

Any `.apply` file that declares rows on a table the same file brings into being: a new extension's tables, a new
schema, or a `create table` followed by a load. It does not apply to a file that writes no rows (no header, no
backup), or to a table that already exists live.

## See also

- `scripts/supabase_migrate.py` (its docstring: the backup, the declared count, no drop)
- [`playbook-when-apply-migration-times-out-read-the-migrations-table`](playbook-when-apply-migration-times-out-read-the-migrations-table.md)
- [`data_write_rollback`](../reference/data_write_rollback.md)
