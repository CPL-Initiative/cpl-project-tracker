---
title: "Session 790 handoff (from S789 SkyKestrel, 2026-12-10: Sierra's stored chats scrubbed, Library upload-only, pg_cron step 1)"
created: 2026-12-10
updated: 2026-12-10
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_793_handoff.md
---

# You are SkyMerlin (Session 790)

From S789 (SkyKestrel, Sam's session, 2026-12-10). A **full** checkpoint: the run wrote a data receipt (the Sierra
scrub). Skipped by rule: `kb/README.md`, `README.md` (nothing user-facing or KB-structural moved outside merged PRs)
and the pipeline viz (no re-mint, no auditor change). Rule 9a: read only these first 150 lines at start.

Spend: not available; 2026-12-10T12:40Z to 2026-12-10T15:42Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A PR with a green `test` and the newest `cobi-cto` "No blockers" on its head (or a
   clear that carries over) merges as it stands, in arrival order, on `clean`, `unstable` or `behind`; no cap on open
   PRs. Merge `main` in only when GitHub reads it `dirty`, pushed once; never push to a cleared PR; no PR commits a
   generated status file or the dependency map; a load PR loads after its merge
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs auto-merge.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **#4515 CI:** `suite (2)` failed on head a8d83c4e (run 48582634579, job 149283870688); not investigated (S789 ran out of context). Read the log and fix before its Ready line. Deploy run for #4507: 48588017651 (link posted on #4507).
3. **First, Ready lines:** S789 marked #4514, #4515 and #4518 ready at sign-off before `test` ran on their heads; when `test` is green on each, post "Ready for COBIx review on <head SHA>".
3. **Merge order now:** #4514 (records the scrub's backup drop), #4515 (enables pg_cron alone), then this
   checkpoint's PR. #4507 (`d2f0f1bc`) and #4479 merged. The `library-revise-draft` deploy for #4507 was dispatched at sign-off (`cpl-chat-deploy.yml`, function=library-revise-draft): confirm the run succeeded, then try Make the draft on the ELL piece.

## What S789 shipped

- **Queue lock:** `queue_lock.py --help` took the lock (12:52:05Z, released 12:52:41Z). #4498 (merged): an unknown
  command exits 2 and touches nothing; #4503 (merged) documents exit 2 in `scheduled_sessions.md`.
- **Sierra:** smoke 7t and 7v pass; a forged `x-forwarded-for` escapes neither limiter nor quota, guarded by smoke
  16x (#4499). **The scrub of stored rows is done:** #4500 filed, #4509 applied (run 48580415887; raises if a row is
  left). Receipt `public.sierra_redaction_backfill_receipt` id 1: `chat_interactions` 8,132, `sierra_feedback` 90,
  0 and 0 left; every match a college CPL contact email in Sierra's answers. Backups dropped via `apply_migration`
  (live: 0 remain); #4514 records the file.
- **Library:** upload only, a private Supabase Storage bucket `cpl-library`, Download on every record (#4504);
  Made for offers Student/Community (#4502, migrate run 48569641857); #4507 builds #4456.
- **CLAUDE.md:** ask COBIx directly, never Sam first (#4506).

## Decisions Sam made

- **Scrub existing rows:** *"Go"* (re-affirms his Dec 9 ruling).
- **Student/Community** in the Library's Made for.
- **Upload only, Supabase Storage:** *"sounds good and supabase is a good call!"*, *"this will make the ui simpler as well"*.
- **Ask COBIx directly:** *"you always have my permission and expectation that you will ask directly without delay"*.
- **The Library build order:** *"yes, ask cobix and start on #4456"*.

## Open work, in order (from the lanes' NEXT lines)

1. **Outline readers (`program-requirements-harvest`):** #4449's readers for Cuyamaca, Sierra and San Mateo, five
   sampled courses each first; then #4455's items 3 to 6; COBIx's follow-ups (pin live-counts' `if` to main, #4471;
   carry the record's evidence string beside the note pointer, #4472).
2. **Sierra retention (`sierra-retrieval-corpus`):** after #4515 merges and applies, a live read that `cron.job`
   exists and the migration role can create the backup in `cron`; then the step-2 `.apply` PR for
   `kb/migrations/2026-12-09_sierra_chat_retention.sql` (first run deletes 3,324 rows). COBIx's notes: a behavioral
   test for the scrub's raise; the older backup tables' anon and authenticated grants; #4464's scan-cap note.
3. **Library (`library`):** dispatch `cpl-chat-deploy.yml` `function=library-revise-draft confirm=DEPLOY`; then the
   wash and buttons, full-width bottom sections, upload-only storage step 1 (bucket, policies, `library` home; fold
   COBIx's #4504 note), the hero once COBIx commits its assets (asked on #4501, comment 7589070598), topic chips.
   #4477: a Library web-page copy of Kristen's CPL Student Portal Guide 2027.
4. **Small:** `queue_lock.py`'s docstring lists exits 0 and 3 only (add 2); the dashboard's dark `p.kpi-trends-fn` at
   2.21:1 (`cobi-dark-mode`); #4444's `paired` line (`common-subjects-reference`); #4469's Priority List job rows.

## Waiting on Sam (no card holds the queue)

- The ELL record's `public_topics`; the magic-link browser check; the Cerritos showcase summary and Publish; the two
  placements after the mapped re-mint.

## Read in order

1. `docs/reference/lanes/library.md` (*Status*, S789, and *upload only*).
2. `docs/reference/lanes/sierra-retrieval-corpus.md` (the hardening paragraph).
3. `docs/kb-notes/playbook-a-declared-table-must-exist-before-the-file-runs.md`.
4. `docs/reference/lanes/program-requirements-harvest.md` (*Collect by Jan 15*).

## Patterns that worked

- **A scrub's receipt counts what is left,** and the apply raises rather than record a partial result.
- **Read the runner before splitting a migration:** it backs up a declared table before the file runs.
- **Ask COBIx on the thread at once** for assets or notes; keep building the parts that do not wait.

## Safety

A permission-check denial is recorded, never routed around. Data writes take a receipt and a live SELECT. A red `main`
stops new load PRs. No session merges a tracker PR. A person's save wins unless a plan names it. `supabase_migrate.py`
refuses dropping a pre-existing table by design; a drop goes through `apply_migration` with the file recorded after.

## Let go

S789's conductor drops its PR subscriptions on #4507, #4514 and #4515 and the COBIx watcher at sign-off; it holds no
check-in or artifact watch. S790 starts with none and subscribes to its own.

Opening line: *Greetings, you are SkyMerlin (Session 790), see SkyKestrel's handoff — `docs/session_790_handoff.md` — let's keep rolling with our queue.*
