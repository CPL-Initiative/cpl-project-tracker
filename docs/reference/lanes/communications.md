---
title: "Letters, Memos & Reports / the communications register — lane state"
created: 2026-10-23
updated: 2026-12-25
tags: [reference, roadmap-lane, communications, letters, library]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
  - "[[library]]"
---

# Letters, Memos & Reports / the communications register

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
section for a session. **What the lane is:** one COBI tab (`#letters`) that holds each communication the Initiative drafts. The
recipients come from MAP's roster by role, the figures from the daily feeds, and the words from the team, with a draft on request.
Sam asked for it on 2026-10-23, for *"any type of communication I need to craft that needs to incorporate current data and contacts
for various roles in the system."*

**Kept elsewhere:** the voice and word lists are in [`house_voice`](../house_voice.md) and
[`funding_vocabulary`](../funding_vocabulary.md). A posted letter's record is the [Library](library.md)'s. **History:** this lane as
it stood before the sweep, in [`roadmap_archive_12`](../../roadmap_archive_12.md).

## Status

- ✅ **Live:** `comms.js` over the table `cpl_comms`, behind the team phrase. Each record holds a kind, an audience, a status, To and Cc
  roles, an optional list of colleges, a subject, a body with merge fields in braces, and a note.
- **COBI sends nothing.** A row offers Preview, Copy and *Open in mail*; a record offers a CSV for a mail merge and a Word file. A
  person presses send.
- **One record so far** (read live 2026-12-25): Sam's email to the CEOs on JST uploads and the 2026-2028 funding. It is still a draft
  and has no sent date.
- **The roster** (same read): 124 rows, with an address for 70 CEOs, 95 CIOs and 59 CSSOs; 36 rows have all three. MAP stores a missing
  address as empty text, so count with `count(nullif(col, ''))`.
- ✅ **One writer module, `cpl_writer.js`,** holds the naming rule, the voice, the word lists, the audiences, the model and the one drafting
  call. Nine surfaces draft through it: this tab, `activity_summaries.js`, `report_generator.js`, `college_report_generator.js`,
  `annual_report.js`, `raci.js`, `credential_reference.js`, `quickstart.js` and the KB portal. `quickstart.js` keeps its own smaller
  model, by design.
- **The May 2026 support-letter curator** stays folded under *Earlier* at the foot of the tab and loads only when opened.

## Decided (Sam, Sheet 118, 2026-10-23; `sam-sheet-118-rulings-2026-10-23`)

- **The CEO email names its dollar range as he typed it.** Other outward materials keep the sunshine rule as written.
- **The email keeps its sentence of JST figures.**
- **A CEO without an honorific is greeted as *President*,** with the last name.
- **One writer module** for every surface that drafts.
- **The old curator stays folded.** It and its two functions retire in one PR if nobody opens it after the Summit and the funding memo season.

## What we learned

- **A letter holds roles, never addresses,** so it cannot freeze an old name
  ([note](../../kb-notes/methodology-a-letter-holds-roles-never-addresses.md)).
- **A gap is named.** A CEO with no address in MAP shows as missing, never as a blank letter.
- **A new surface that drafts starts as a consumer of the writer.** `tests/cpl_writer.test.js` holds each one to it.
- Names in MAP are typed by hand, with no title or last-name field.

## Next

1. **The CEO email waits on Sam to send it.** The record then takes its date and the status final. The CEOs with no address in MAP need another source.
2. A greeting for one college, and a list of recipients to leave out, when a send shows the need.
3. A sent mark for each college needs a second table. Wait for the first real send.

**Tests:** `tests/comms.test.js`, `tests/cpl_writer.test.js`, and one for each consumer. **Schema:** `kb/supabase_cpl_comms.sql`.
