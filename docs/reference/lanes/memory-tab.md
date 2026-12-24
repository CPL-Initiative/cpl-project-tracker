---
title: "Memory tab / Autogenerate + the Briefing — lane state"
created: 2026-08-28
updated: 2026-12-24
tags: [reference, roadmap-lane]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# Memory tab / Autogenerate + the Briefing

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
lessons section elsewhere. **What the lane is:** `cpl_memory`, the shared table of what the team and its sessions know, and
the COBI tab (`cpl_memory.js`) where a person drafts an entry from a typed topic, reads entries back and curates them.

**Kept elsewhere:** when a session writes a row is the checkpoint command's step 10 and
[`playbook-cpl-memory-auto-write-at-checkpoint`](../../kb-notes/playbook-cpl-memory-auto-write-at-checkpoint.md); who may
decide what is the [governance lane](governance-team-enablement.md)'s. **History, closed:**
[`cobi_memory_tab_lessons`](../../cobi_memory_tab_lessons.md), and this lane as it stood before the sweep in
[`roadmap_archive_11`](../../roadmap_archive_11.md).

## Status

- ✅ **The tab is live:** Autogenerate, the Report, the Briefing (Sam confirmed it in his browser, 2026-08-25; do not ask
  again) and the curate actions, *Mark inactive* first and delete as the last resort.
- ✅ **Sam's 118 answers of 2026-09-05 are carried out (Sky 874, 2026-12-24).** They had been read and planned in S231 and
  never written: 477 rows changed and one lesson re-filed, from the receipt
  [`2026-12-24_s874_sam_sheet_answers`](../../../kb/receipts/cpl_memory/2026-12-24_s874_sam_sheet_answers.json). It names what was
  held back.
- **Rows on 2026-12-24, after that write:** 2,640 proposed, 2,198 verified, 144 superseded, 29 stale.
- ✅ **The public digest** ([`docs/memory/cpl_memory.md`](../../memory/cpl_memory.md)): `kb/_build_cpl_memory_doc.py` lists a
  row only when it is verified, is a decision or a pitfall, and its slug already stands in another committed file. It shows
  the date, slug and title (Sky 869, Sam's to revise). Rebuild it at a full checkpoint.
- ✅ **The table has a lint:** `kb/_memory_audit.py`, twelve rules, reports in `kb/memory_audit/`. It reads an export, since the
  sandbox cannot reach the database.

## Rulings in force

- **Who verified a row is a label, never a gate on use (Sam, 2026-12-19,
  `r-memory-verification-is-a-qualifier-sam-2026-12-19`).** No row is downgraded by age. A session may verify a row it
  checks against code or data, naming itself. A person's row stays protected: supersede it only by saying so.
- **The Briefing reads in plain language, cites with superscript numbers, and a click opens the entry (Sam, 2026-08-24).**
- **The title is for the reader (Sam, 2026-08-26):** the Report prints it above every paragraph.
- **A decision sheet reads in plain English, and every item on it takes its own reply (Sam, 2026-09-05).**
- **A session logs its writes** to `cpl_memory_log` (Sam, 2026-09-23), with rows, log and check in one `execute_sql` call
  (his SQL budget, 2026-09-24).
- [`sam_rulings.md`](../sam_rulings.md) **stays written by hand;** `kb/_check_sam_rulings_parity.py` finds a row that parts from
  the table.

## How it works

- **`plain` and `title` are the reader's text; `summary` and `detail` are the working text.** The Report and the Briefing read
  `plain` first. The live table caps a summary at 400 characters and a detail at 4,000.
- **The Briefing reads what the Report shows, up to 20,000 characters** (`QUERY_CAP_BRIEFING` in `cpl-chat`). Only a small part
  of the verified rows fits, so `briefOrder()` takes a proportional share of each kind, oldest first, and the panel says how
  many it read. Raising the cap takes a `cpl-chat` deploy.
- **Sierra never reads `cpl_memory`.** The only bridge is a `sierra_guidance` row on the `memory-briefing` surface.
- **Supersede points forward, stale does not.** Superseded names the newer row's slug; stale clears the stamp.
- **A rule on UPDATE that is stricter than the one on INSERT locks the curator out:** the write matches no row and reads as a
  refusal. A new team-curated table gives the team SELECT, INSERT and UPDATE from the start.
- **MAP Data Quality register** (`map_data_quality.js`): built beside this tab, for problems to raise with the MAP developers.

## What we learned

- **An answer is not carried out until the row reads it.** The 118 answers were filed as "read and interpreted", the next
  handoff turned to another subject, and the retired rows were used as current for 110 days. After a sheet, query the rows it
  names.
- **A memory goes stale in its claims, not its links.** The audit found 3 dead paths in 653 citations, and 31 claims a later
  ruling had overturned ([the note](../../kb-notes/methodology-a-memory-table-goes-stale-in-its-claims-not-its-links.md)).
- **When a corpus does not fit, the order is the selection**
  ([the note](../../kb-notes/methodology-when-a-corpus-does-not-fit-the-order-is-the-selection.md)), and
  [a silent input cap swaps the content](../../kb-notes/methodology-a-silent-input-cap-is-a-content-swap.md).
- **Sweep by kind.** Questions, risks, opportunities and wishes are written to be answered; a dated fact stays true of its date.
- **Half of this feature deploys itself:** the page ships with Pages, and `cpl-chat` ships only when its workflow is run.
- **Page an export by `(created_at, id)`;** `created_at` alone repeats and skips rows on ties.
- **A bulk write is the session's own hand,** one guarded statement, never handed to a worker.

## Next

1. **The entries Sam flagged to come back to on that sheet, still open:** auto-generated findings and a follow-up nudge for the
   MAP Data Quality register (`w3`, `w4`), a MAP recent-activity view (`w5`), each college's own link to its page
   (`my-college-access-shape-is-an-rls-decision`), the credit recommendation backlog (`cr-backlog-two-free-wins`,
   `cr-curation-is-head-heavy-work-the-head`), 4,196 students marked transcribed with no units
   (`four-thousand-students-marked-transcribed-with-no-units`), and Stagecraft as a discipline
   (`a-bot-cohort-wrote-a-non-mq-discipline-stagecraft-on-thes-m1087`). Each belongs to its own lane: re-measure it there,
   then answer the row.
2. **Item 29 of that sheet:** the dead paths and dangling `related` pointers the lint lists. Re-run the lint on a fresh export
   first; the September list is old.
3. **At a full checkpoint:** rebuild the digest and reread the open rows by kind. Six rows have no slug, and 245 verified rows
   written since September name no verifier.
