---
title: Data-write rollback — undoing a bulk write to a shared Supabase table
created: 2026-08-30
tags: [reference, supabase, rollback, curation-safety, rule-10]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference
---

# Data-write rollback — undoing a bulk write to a shared Supabase table

PULL-side procedure for `CLAUDE.md` Rule 10 (a2). Read this BEFORE a bulk
write (the receipt you commit is what makes rollback possible) and AGAIN
before rolling one back. Remediation C of the 2026-08-29 matched-pair
findings (`cpl_memory`: `sam-approved-five-doctrine-remediations-2026-08-29`):
`git revert` covers code; **nothing covers data unless the receipt does.**

## The invariant

**Every bulk write must be reversible from its committed receipt alone** — a
session that did not perform the write, reading only the repo, must be able
to undo it. If the receipt you are about to commit does not contain enough
to do that, the write is not ready.

What each write shape requires of its receipt:

| Shape | Receipt must contain | Rollback |
|---|---|---|
| INSERT-only cohort (`ON CONFLICT DO NOTHING`) | the cohort `reviewer_email` (`<lane>-s<N>@bot`), row count, target table | delete (or mark superseded, where the table has a status column) by `reviewer_email` |
| Guarded UPDATE (reviewed plan only) | per-row key + BEFORE-value of every changed column | re-apply the before-images |
| DELETE | sessions do not bulk-delete; a reviewed plan that authorizes one must put FULL row images in the receipt | re-insert the row images |
| Nightly procedure save (INSERT-only, `cer-procedure-<id>@bot`; `kb/_cer_procedures.py --save on`) | the receipt in `kb/cer_procedures_out/saved/` (every row, its cohort, the live rows that held) | `kb/_cer_procedures.py --undo <id>`: one DELETE by that procedure's cohort, receipted; a row the daily fold already carried into `kb/unified_titles.json` carries the cohort as `reviewed_by`, and the fold commit that carried it is reverted |
| Credential fold issuer resolution (INSERT one row per folded target, field `issuer_resolution`, cohort `cred-fold-s638@bot`; `kb/_cred_fold_resolution_write.py`, a step of `cred-rename-apply.yml`) | `kb/cred_rename_out/<fold>/alias_map.json` `resolution_rows` (each value, its fold id) and `resolution_log*.json` (each insert, and the before-value of any earlier cohort row a later fold onto the same target replaced) | `kb/_cred_rename_undo.py <receipt> --apply --supabase-plan`: the JSON undo, `undone.json` (the nightly ignores the fold at once), and SQL that deletes the cohort's rows for that fold and moves the folded rows back, each statement guarded and raising when it matches nothing. No issuer row a person wrote is changed by the fold, so none needs restoring |
| Pair re-point (no database write: `kb/unified_titles.json` values, created `kb/credentials.json` keys and re-issued `kb/coci_articulations.json` rows, committed on main by `cred-pairs-apply.yml`, mode `apply`, which runs `kb/_cred_rename_apply.py --pairs` only when the rows hash to the reviewed dry run's plan digest; S817) | `kb/cred_rename_out/<date>-pairs[-N]/`: `pair_undo.json` (every changed value, before and after, and the plan digest), `pair_report.json` (each applied and held row), `validation.md` | dispatch `cred-pairs-apply.yml` with mode `undo` and the receipt folder: it restores each value, refuses one changed since the apply, rebuilds the derived files and commits. No `kb_curation` row moves in either direction. |
| Exhibits production common subjects (note 2 of 3; Sam, 2026-12-04 5:03 PM PT): INSERT and guarded UPDATE of `kb_curation` `subj_override` and `subj_source` on `_CREDENTIAL_REVIEW::<title>`, cohort `exhibit-common-subjects-s776@bot`; `kb/_exhibit_common_subjects_load.py`, `exhibit-common-subjects-load.yml` | `kb/exhibit_subject_out/production/saved_<UTC>.json`, written before the first write: every row, its action and its before-image (a cohort's reviewer_email as it is; a person's as a label and a sha256, the exact address stored first in the private `cpl-receipts` bucket and named in `kb/receipts/index/`) | `exhibit-common-subjects-load.yml` `mode=undo receipt=<saved_<UTC>.json>`: a fresh read, then a guarded DELETE of each inserted row and a guarded PATCH back to each before-image, holding out any row changed since; files `undo_<UTC>.json` |
| Sierra's ghost rows (DELETE from `chatbox_credentials` of titles `credential_reference_data.js` no longer holds; Sam, Open Asks Sheet 183 card 6; `kb/_chatbox_ghost_delete.py`, `chatbox-ghost-delete.yml`) | `kb/receipts/chatbox_ghost_delete_<UTC>/plan.json`: every ghost's full row, numerics as read; `apply_log.json` (written before the first delete) and `applied.json` (a fresh read after) | `chatbox-ghost-delete.yml` `mode=undo plan_dir=<that directory>`: re-inserts the absent before-rows ON CONFLICT DO NOTHING, so a title the sync re-created stays as the sync wrote it, then files `undone.json` from a fresh read |
| Program display build (PATCH of `program_requirement_records.display` alone; `step=display` of `program-requirements-college.yml`, `kb/_program_requirements_display_apply.py`) | the applied record `kb/receipts/program_requirement_records_display_<date>_<build>.applied_<run>.json` (each planned row's before-build and, from S880, the md5 of the facts it held, `before_facts`; only rows whose facts changed are planned; from S695 stored gzipped in `cpl-receipts` at `display/applied/` and named in the tree by its index entry `kb/receipts/index/<record name>.json`, with the repo file's sha256, size and git blob, and committed itself only when the store fails) and, from S680, the receipt itself in the private bucket `cpl-receipts`, named with its size, sha256 and row count in its own file `kb/receipts/index/<receipt name>.json` (`kb/_receipt_store.py`; the apply refuses bytes whose sha256 differs) | for each build in the record's `rollback.reapply`, dispatch `step=display` on the branch holding the record with `force=<that build's receipt name> <the applied record's path>` (for example `force=program_requirement_records_display_2026-11-13_cdd185495ce4.sql.gz kb/receipts/program_requirement_records_display_2026-11-18_<build>.applied_<run>.json`): the runner reads that receipt from the bucket, checks its sha256, and writes it back to those keys only, filing its own applied record. A row whose display was edited outside any build held other facts than that receipt's: the run leaves it alone, names it and exits 1, and it goes back by hand. If the display job stored the record but every push failed, the pointer is not on the branch: take the index entry from the run's summary or its `pointers-<run>-<attempt>` artifact, save it as `kb/receipts/index/<record name>.json` (the file named by its `name` field) and commit it; `python3 kb/_receipt_store.py check` confirms its shape, and the object stays in the bucket. A stored applied record is named by the same path: the apply finds its index entry and fetches it to a temporary folder, checked against its sha256 (`local_or_stored` in `kb/_receipt_store.py`), and refuses the rollback before any table read when the bucket cannot be read. A receipt committed before S680 and not yet stored is re-applied the same way once the move indexes it. Set `display` to null for `to_null` keys by a guarded UPDATE plan. To read a stored receipt or applied record from a session, dispatch `step=fetch` with `force=<its name>` and run `gh run download <run> -n receipt-<run>`; the runner checks it against the index sha256 first |
| Row audit reports (every dated report from S695; past the newest 14 until then; a move of committed files to the private bucket `cpl-receipts`, `row_audit/`; `kb/_row_audit_prune.py`, from the daily dashboard; the S680 one-time move, run 44258551009, stored 165; `receipt-slim.yml` moves what remains) | its entry `kb/receipts/index/row_audit_<date>.md.json` (object, bytes, sha256), written after the read-back matches and before git removes the file | `git revert` of the commit that removed the file brings it back from history; on a runner, `python3 kb/_receipt_store.py fetch row_audit_<date>.md --out kb/row_audit` reads it from the bucket, refused unless its sha256 is the entry's, then rename it to `<date>.md` |
| The move of the display receipts committed before S680 (one time: run 44259862567 of `receipt-move.yml`, since removed; `kb/_receipt_move_display.py`) | each receipt's own entry under `kb/receipts/index/`: the stored object's sha256 and size, and the repo file's sha256, size and git blob id (`gzip: true` where a plain `.sql` was gzipped to be stored) | the files never left history: each is in the parent of the commit that removed it, `git show $(git log --diff-filter=D -1 --format=%H -- kb/receipts/<name>)^:kb/receipts/<name>` (fetch enough history first), and its blob is the entry's `repo_blob`. To restore one to the tree, check that blob out of that parent and commit it; the bucket copy stays. `step=fetch` with `force=<name>` returns the same bytes from the bucket, checked against `repo_sha256` |

## The procedure

1. **Fresh live read first — the rollback is itself a bulk write**, so all of
   Rule 10 (a) applies to it: Sam curates live beside sessions, and his rows
   always win, including rows he has touched SINCE the write you are undoing.
2. **Diff live state against the receipt.** Three buckets:
   - rows still exactly as the write left them → roll back;
   - rows changed since the write (curator activity) → **hold them out**, and
     list them for Sam — undoing a row a human has since curated is
     overwriting the curator, the exact failure Rule 10 exists to prevent;
   - rows already gone or already restored → note and skip.
3. **Apply the rollback under its own cohort** (`<lane>-rollback-s<N>@bot`
   pattern) so it is itself attributable and reversible.
4. **Verify counts** — rolled back + held out + skipped must equal the
   receipt's count. A mismatch means the receipt or the diff is wrong; stop
   and reconcile before continuing.
5. **Commit a rollback receipt** beside the original (what was undone, what
   was held out and why, the counts), and land it in one cron window if the
   table feeds the dashboard (`docs/reference/mid_lifecycle.md` has the
   worked atomic-land pattern).

## The runner's safety nets (Sam, S760, 2026-12-01)

Sam's ask: *"each migration runs in one transaction, the affected rows are backed up first, and it rolls back if the
rows touched don't match the declared count or if it drops or truncates a table."* `scripts/supabase_migrate.py`, the
step `supabase-migrate.yml` runs, applies every committed migration that way. It reads no SQL to find the writes. The
database reports them.

- **The header.** A file that inserts, updates or deletes rows in an existing table names each such table and the rows
  it touches there in all: `-- declared-rows: public.kb_curation 373`, one line per table. A file that writes no rows
  needs no header. A table rewrite the file means (an `ALTER COLUMN ... TYPE`) is named with `-- rewrites: public.t`.
- **One transaction.** The runner adds its own `begin;` and `commit;`. A file with its own transaction control is
  refused before it runs.
- **A backup first.** Each declared table gets `<table>_backup_m<version>` and a temporary BEFORE UPDATE OR DELETE row
  trigger that copies each old row there, with `_op` and `_at`, before the row changes. An upsert, a MERGE, a
  function's writes and dynamic SQL are backed up the same way. An empty backup table is dropped. One that holds rows
  stays as the undo's source, and the receipt names it.
- **Rolled back, whole,** when a declared table's rows touched (from `pg_stat_xact_user_tables`, its partitions
  included) differ from the declared count; when a table the header does not name was written; when the backup holds
  fewer rows than were updated and deleted; when a table that existed before the file is gone after it (`DROP TABLE`,
  `DROP SCHEMA`); or when its storage was replaced (`TRUNCATE`, or a rewrite the header does not name). Tables the file
  creates are its own to fill and drop. A dynamic or function-made drop, truncate or write is caught the same way.
- **The undo.** A delete restores from the backup table (`insert into t select <columns> from t_backup_m<version> where
  _op = 'DELETE'`); an update restores the old values by key; an insert is a cohort delete, as above.

- **A run started again.** Each attempt of a run applies the whole file again, in its own transaction, and files its own
  receipt: `migration_<name>_<run>.json` for the first attempt, `migration_<name>_<run>_a2.json` for the second. The one
  with status 201 names what was written. Read it before starting a run again: after a 201 the data stands.

`tests/supabase_migrate_test.py` runs each case against a real Postgres (CI's runner starts one).

**The backup trigger returns OLD on DELETE and NEW on UPDATE (#4092, S765).** Until then it ended `return old;`, so a
guarded UPDATE (#4090) wrote the old row back while the count net counted the row and the receipt read applied. A count
cannot see an UPDATE that changes nothing, so a guarded UPDATE's receipt is checked by reading the row back.

### Follow-ups

- **Done (S776): after an UPDATE file, fail when no updated row changed** (COBIx's non-blocking note on #4092): the old
  row written back is the case the count nets cannot see. `wrap()` now counts the backup's `UPDATE` rows that no longer
  stand unchanged in the table, and rolls the file back when that count is 0. A session pick: *at least one changed*,
  the second form COBIx offered, because an idempotent `set` legitimately rewrites some rows that already held the
  value. Guard: `tests/supabase_migrate_test.py`.

## An add-only load declares a maximum (Sam, 2026-12-01)

Sam, relayed by COBIx at 2:59 PM PT: *"An INSERT-only load declares a `max` row count, and the runner accepts any count
from 0 up to that max. The receipt lists every skipped row and why ... Rows past the max go to a flagged holding table,
not the live table. Every other migration (deletes, overwrites and updates) keeps exact counts."* Without it, one save
a person makes between the dry run and the apply rolls a whole `ON CONFLICT DO NOTHING` load back.

- **The header.** `-- declared-rows: public.subjects 148 max`. Allowed only for a file that only inserts: the runner
  refuses `max` beside UPDATE, DELETE, MERGE, TRUNCATE, DROP, ALTER, `ON CONFLICT DO UPDATE`, a DO block, a function
  body or CALL, and each INSERT into the table must end `on conflict (<key columns>) do nothing`. Those columns are the
  key the receipt names rows by; a file without a readable conflict target is refused, never guessed at.
- **Skipped rows.** The runner adds two row triggers on the table for its one transaction, created after its `begin;`
  and dropped before its `commit;`, so no other session ever fires them. BEFORE INSERT records each proposed key and
  whether a row with that key is already present; AFTER INSERT records each inserted key. Skipped = proposed minus
  inserted, each with the reason `key already present`. The file needs no RETURNING: the receipt's `load` block
  (`max`, `loaded`, `inserted`, `skipped`, `overflow`) is the transaction's last result. `CREATE TRIGGER` holds a
  SHARE ROW EXCLUSIVE lock on the table until the transaction ends, as the backup trigger already does: a curator's
  save to that table waits for the load, then proceeds.
- **Rows past the max** go to `public.load_overflow` (load name, version, file, table, key, the row as jsonb, reason
  `over_declared_max`), never to the live table: the BEFORE trigger counts the rows that would insert and returns
  NULL for each one past N. A person or a bot promotes them later by a normal reviewed load with its own counts. Until
  `kb/migrations/2026-12-01_s761_load_overflow.sql` is applied, a load that goes past its max rolls back whole.
- **A computed load orders by its key.** An `INSERT ... SELECT` under `max` ends its SELECT with `ORDER BY` the
  conflict key, so which rows load and which go to `load_overflow` is reproducible (COBIx on #4061).
- **A table the file creates is filled by a second file.** The nets back up and count only tables that existed before
  the file, so a declared count on a table the same file creates fails at the apply; the lint below fails it at review.
- **Before merge.** `tests/migration_declared_rows_test.py` (a lints step) counts the literal VALUES rows per table on
  the runner's own blanking: over a `max` fails, as a wrong header; different from an exact N fails in a file that
  only inserts. An INSERT ... SELECT is computed: it declares `max` and names its dry-run receipt
  (`-- requires-check-receipt:`), and its rows past the max are diverted at the apply.
- **At the nets.** A `max` table must show no update or delete, at most N inserts, and as many inserts as the runner's
  trigger saw (a write with triggers off rolls back); `load_overflow` may hold exactly the rows the runner diverted,
  and any other write there is an undeclared write. **The undo** is the cohort delete by the keys under
  `load.inserted`; the held rows stay in `load_overflow` until a reviewed load promotes them.

## Boundaries

- **`cpl_memory` rows are never rolled back by delete** — supersede, or file
  a corrected row; a human-sourced row is never silently superseded (Rule 8).
- **MAP is read-only** (system of record) — nothing here applies to it.
- All Supabase access goes through the MCP tools (Rule 10 (c)).
- Worked receipt examples:
  [`playbook-trail-crew-method-magic-audit`](../kb-notes/playbook-trail-crew-method-magic-audit.md).
