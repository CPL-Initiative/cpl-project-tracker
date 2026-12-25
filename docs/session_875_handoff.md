---
title: "Session 875 handoff (written by Sky 874)"
created: 2026-12-24
updated: 2026-12-24
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_877_handoff.md
---

# Session 875 handoff (from Sky 874, 2026-12-24)

You are Sky 875. Sam closed Sky 874 with *"Ok compact and handoff when ready"*. This is the full checkpoint. Not moved, so not
touched: the Pipeline tab, `README.md`, the Roadmap rows, and the run logs for exhibits, courses, credit recommendations and
subjects. The lessons went to a KB note and the lane notes, since the memory sweep is folding the lessons docs away. Skipped: the whole-harvest measure, which the night run reads.

Spend: $15.81; infrastructure $15.81; 2026-12-24T18:05Z to 2026-12-24T20:26Z.

## Standing block
1. Start the COBIx watcher in the background: `bash scripts/cobix_watch.sh [state dir]`. It stops itself after two hours. Clone with
   `git clone --filter=blob:none` (or `--depth=1`). In a shallow clone fetch branches by name.
2. **Merges are the workflow's.** Low-risk: not a draft and `test` green. High-risk or labeled `cobix-review`: also the newest
   `cobi-cto` "No blockers" on the head. Never push to a cleared PR; merge `main` in only when GitHub reads it `dirty`; commit no
   generated status file and no dependency map; a load PR loads after its merge.
3. Collection comes first, and its fixes rank by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
4. A compact never ends a session. Open every reply with the meter's first line (`python3 kb/_context_budget.py`).
5. **Merge order now:** main's own test run (51658640252, on the fix #5406) has to finish green first. Then #5389, #5401, #5407 and
   this checkpoint merge by themselves.

## Start here
1. **See main green and the four pull requests merged.**
   - #5389: Sam's December 24 rulings (COBIx's PR; it holds misfiled courses 110 to 114).
   - #5401: the row auditor's rules as one note, the sixth sweep.
   - #5407: a file move stops when it would take away a path the data dictionary names. COBIx: no blockers on `2bfcf161`.
   - The checkpoint's own. If #5401 lands first and this file conflicts, keep this version.
2. **Misfiled courses 115 to 119, once Sam answers.** The recommendations he has: 115 ITIS M1272 to Electronics (also
   Electromechanical Technology); 116 MUSC M1360 stays Commercial Music (also Music); 117 ANTH M1002 stays Anthropology (also
   African American Studies); 118 BIOL M1234 to Health Care Ancillaries (also Health Information Technology); 119 CNSM M1027 to
   Industrial Maintenance (also Electromechanical Technology). Answers go in `kb/reference/misfile_rulings.json`, after #5389,
   with a `cpl_memory` row. Then 120 (INTD M1034, *Introduction to Textiles*) to 130, five at a time, then the re-mint under Rule 7.
3. **Memory sweep, seventh workstream.** Take a row of [`roadmap`](reference/roadmap.md) whose lane does not open with *This is the
   one note for this workstream*; the smallest left are `excel-to-supabase` and `ess-25-82-tab`. The shape is in
   [`session_874_handoff`](session_874_handoff.md), *Where things stand*. Look first for sheet answers that were read and never written. One
   branch at a time, cut from main after the last merges. **Phase 3 stays held until Sam signs off.**

## Asked of Sam, unanswered
- Are the homes for courses 115 to 119 right? (*Fine* accepts all five.)
- Are the student permissions signed for all 38 public stories? 36 read *Not recorded*. Mark none without that yes.
- Should the staff names in one project update (`item_updates` 53, Copper Mountain College) become roles?
- How does `#commons/lists` look to him signed in: do Programs, Course SLOs and the two PLO lists show their counts?
- DR-30 to DR-36 have no owner. He can name them on the Governance tab.

## What shipped
- **#5398, #5406:** 170 dated files (168 MB) moved to the private bucket; the tree went from 1,962 to 1,794 of 2,000 MB. The move turned
  main red, because the data dictionary named a folder it emptied; #5406 fixed the entry.
- **#5397, #5399, #5400, #5401 (open):** Repo size, the Memory tab, Governance and the row auditor's rules are one note each.
- **Sam's 118 answers of 2026-09-05 on the memory sheet are carried out,** 110 days late: 477 `cpl_memory` rows changed, receipt
  `kb/receipts/cpl_memory/2026-12-24_s874_sam_sheet_answers.json`. Not done: item 29, the broken links; run the lint on a fresh export first.
- **Vault #1100:** Sky 873's session note and the Commons wiki page.

## Then, from the lanes' NEXT lines
- [`repo-size`](reference/lanes/repo-size.md): Next 2, move the videos and the spreadsheet export out of the tree, which the history
  rewrite needs first. Measure the tree again in January.
- [`commons`](reference/lanes/commons.md): items 12 to 15 of `docs/reference/commons_views_retirement_plan.md`, in order; the matching
  view as a mockup for Sam with real records (brief: item 4 of `docs/session_869_handoff.md`); the one-line fix for a card
  opened on its own, item 6 of `session_874_handoff`, waits because Sam paused edits on the old front page.
- [`memory-tab`](reference/lanes/memory-tab.md) and [`governance-team-enablement`](reference/lanes/governance-team-enablement.md): their Next lists.
- [`audit-rules`](reference/lanes/audit-rules.md): measure what `cluster_title_drift` would find before building it.
- [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md): the night runs hold it; the next is 06:12Z Dec 25.
- [`common-subjects-reference`](reference/lanes/common-subjects-reference.md), [`nc-learning-partners`](reference/lanes/nc-learning-partners.md),
  [`my-cpl-stories`](reference/lanes/my-cpl-stories.md), [`library`](reference/lanes/library.md),
  [`skyview-ccr-interface`](reference/lanes/skyview-ccr-interface.md) and
  [`workplan-annual-goals`](reference/lanes/workplan-annual-goals.md): as their NEXT lines read.
- **Carried, not looked at:** thirteen old vault pull requests (recheck Dec 30) · the five exhibit titles after the nightly fold, and
  FTECH 304 · confirm `kb/exhibits_review_courses.json` has no reader, then stop building it.

## What worked
- Querying the rows a sheet names, before calling the sheet done, is what found the September answers.
- Before moving files, search for the folder's name in docs as well as code, and try a guard on the working copy its job holds
  ([note](kb-notes/methodology-test-a-guard-in-the-state-its-job-sees.md)).

## Safety patterns to honor
- COBI and sessions send no email; drafts only.
- The privacy plugin refuses a shell command that touches or names the dashboard generator. Respect a refusal.
- The Supabase connector hangs on SQL text with words such as drop, revoke or truncate, even inside quotes.
- Governance owner names live in the gated table. Never write them in this repo.

## Watches
None held: the watches on #5401 and #5407, the 20:36Z check-in and the COBIx watcher are all released.
