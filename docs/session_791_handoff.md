---
title: "Session 791 handoff (from S790 SkyMerlin, 2026-12-10: Library drafts whole in parts, Sierra retention live, funding filter)"
created: 2026-12-10
updated: 2026-12-10
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_794_handoff.md
---

# You are SkyWren (Session 791)

From S790 (SkyMerlin, Sam's session, 2026-12-10). **EMERGENCY checkpoint (Rule 9a):** context was at 50,567 tokens
left when Sam flagged it. Written: this handoff, the `library` and `sierra-retrieval-corpus` lane lines, the
`cpl_memory` rows. **Not refreshed** (of Rule 9's 12): `docs/INDEX.md`, the kb-notes and lessons docs, `kb/README.md`,
`README.md`, the pipeline viz, the docs-audit run, the decision sheet rebuild, the vault session note and wiki touch,
§11 narrative, `_docs_audit.py`. Do them in a light checkpoint early in S791 if anything moved.

Spend: not available; 2026-12-10T15:45Z to 2026-12-10T17:35Z.

## Open with the standing block (Sam, 2026-12-03)

Same as S790's handoff: COBIx watcher (`bash scripts/cobix_watch.sh [state dir]`), clone light, the workflow merges,
work order. Rule 10 (c): Supabase writes go through the migration runner; a write the runner cannot do is one
connector call, flagged to Sam in one line first (Sam, 7:33 AM PT Dec 10, relayed by COBIx on #4518).

## First, in order

1. **#4523** (Library: a new piece drafts whole, a part at a time, with a time-left bar). COBIx: No blockers on
   `f902c2f7`; marked ready. When `test` is green on `f902c2f7`, post "Ready for COBIx review on
   f902c2f7d08aa14cf41dcf17cbabfe64680a28f2". **After merge:** dispatch `cpl-chat-deploy.yml` with
   `function=library-revise-draft confirm=DEPLOY`, then tell Sam to retry The New Exhibit Module Training Guide.
2. **#4525** (records the retention apply and receipt in the migration file). Post the Ready line when `test` is green.
3. **Sierra retention first-run check, after 03:17 UTC Dec 11:** `select count(*) from chat_interactions where
   created_at < now() - interval '90 days'` should read 0; also `select * from cron.job_run_details order by
   start_time desc limit 4`. Post both on #4439.
4. **#4477, Sam's Library direction (Dec 10, verbatim below):** S790 proposed to COBIx one Add to the Library door,
   remediation on every intake, and one choice (web page by default, remediated file, or both). Read COBIx's answer
   on #4477 (comment 7594162904 is the proposal), then build in its order: COBIx's option-1 file route, the single
   Add view inside the #4501 redesign, one path on every card.
5. **#4449 outline readers:** the sample report is posted (comment 7593503477); build the three readers
   (Cuyamaca 85, Sierra 70, San Mateo 60) under `kb/course_outcomes/` from the 15 samples, per S790's plan there.

## What S790 shipped

- **#4521 merged:** the public funding page's Show menu has *Not confirmed yet* (Sam's ask).
- **#4522 merged and deployed** (run 48602381068): a cut-off draft says the page ran long instead of "JSON did not parse".
- **#4520, #4514, #4515, #4518 merged.**
- **Sierra retention applied** via `apply_migration` (Sam approved the prompt): `cron.job` holds `sierra-chat-retention`
  (17 3 * * *) and `sierra-chat-quota-sweep` (27 3 * * *); 3,404 of 11,762 chat rows were older than 90 days.
- **#4523 open:** plan, part, assemble steps in `library-revise-draft`; `MAX_MAIN` 400,000; the card's bar names the
  step and the time left. COBIx caught a wrong-scope reply (fixed, guarded by check B).

## Decisions Sam made

- *"can you add a filter for 'Not Confirmed Yet' to the public cpl funding page?"* (built; includes self-attested).
- *"i want short or long pieces to draft whole, so as long as we have the progress bar showing how long it might take"*.
- *"thinking that the remediation as a stan alone process should be eliminated and instead alway remediate everything
  put into the library and the choice is what type of artifact you want to produce. advise and coord with cobix on it."*

## Waiting on Sam

Unchanged from S790: the ELL record's `public_topics`; the magic-link browser check; the Cerritos showcase; two placements.

## Let go

S790's PR subscriptions (#4523, #4525) and its COBIx watcher end with the session; re-arm in S791.
