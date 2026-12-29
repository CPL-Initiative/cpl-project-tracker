---
title: cpl-project-tracker docs — Index
created: 2026-05-27
updated: 2026-12-29
tags: [meta, index, obsidian-target]
kb-status: internal
obsidian-folder: cpl-project-tracker
related:
  - "[[CLAUDE]]"
  - "[[docs/kb-notes/README]]"
---

# cpl-project-tracker — Docs Index

Landing page for the project's documentation surface, intended as the
**Obsidian vault entry-point** when browsing this repo from the vault-side clone
at `CPLBrain/COG-second-brain/cpl-project-tracker/`.

The per-lane catalogs below are **generated** by `kb/_build_docs_index.py` from
each doc's own frontmatter — rebuild rather than hand-append. The prose on this
page is hand-written and is preserved across rebuilds; only the block between
the `generated:corpus` markers is replaced.

> Previously this page listed every document inline and reached **273,616 B,
> 6.8× the 40,000 B index budget** — a landing page you must scroll is not a
> landing page. The catalogs are where the full listings live now.

## Start here

A session, or a person new to this repo, reads these in order:

1. **The newest handoff:** the highest-numbered `docs/session_<N>_handoff.md` says what the last session finished, what is open and what comes next.
2. **The roadmap:** [`reference/roadmap.md`](reference/roadmap.md) has one row per lane, and each row links its lane file in [`reference/lanes/`](reference/lanes/), which holds that lane's state and its decisions.
3. **The memory table:** `cpl_memory` in Supabase holds the durable facts, pitfalls and decisions; `CLAUDE.md` Rule 8 gives the query to run before work. Its digest, [`memory/cpl_memory.md`](memory/cpl_memory.md), was written by hand on 2026-07-24 and lists none of the later rows, so read the table itself.
4. **What is still true across the three repos:** the `CPLBrain` vault's root `index.md` catalogs its wiki pages.

## The three lanes

| Lane | What | Where |
|---|---|---|
| **KB notes** | Durable, distilled, reusable knowledge | [`docs/kb-notes/`](kb-notes/) |
| **Lessons (WIP)** | Workstream scratchpads, append-only | `docs/<workstream>_lessons.md` |
| **Session handoffs** | "Fattyfat" capsules for the next session | `docs/session_<N>_handoff.md` |

See [`docs/kb-notes/README.md`](kb-notes/README.md) for the lane contract.

## CLAUDE.md reference offloads (`docs/reference/`) — added 2026-07-10 (Session 111, the pare-down)

Always-current project memory moved out of `CLAUDE.md` (2,514 → ~590 lines);
**Rule 9 checkpoints update these files now**, and `CLAUDE.md` keeps read-before
stubs pointing here.

| Doc | Was | Read before |
|---|---|---|
| [Pipeline Reference](reference/pipeline_reference.md) | `CLAUDE.md` §Pipeline Reference (1,087 lines) | generator/workflow/tabs/Supabase/EACR/C-ID work |
| [KB Build Status](reference/kb_build_status.md) | `CLAUDE.md` §KB & Unified Courses (421 lines) | KB/CCR curation work, build-phase history |
| [M-ID Lifecycle & CID/CIDx](reference/mid_lifecycle.md) | `CLAUDE.md` §11 prose + strategic roadmap (449 lines) | re-mints, MC/TMC calls, auditor, pathway decisions |
| [Branch policy](reference/branch_policy.md) | `CLAUDE.md` §Branch policy evidence (2026-08-28) | why a merge rule says what it says |
| [Engineering & UI practices](reference/engineering_ui_practices.md) | `CLAUDE.md` §Engineering & UI evidence (2026-08-28) | a UI rework, a First Light artifact, a table layout |
| [Design principles (v3)](reference/design-principles.md) | `CLAUDE.md` §Presentation rules, issue #3107 (2026-11-14) | building or mocking any view: the job first, tool or view, ship checks |
| [Sam's rulings](reference/sam_rulings.md) | issue #3055 item 2 (2026-11-14) | before asking Sam something he may already have ruled: his words, dated, with a link to each rule; a row with a Replaced-by entry no longer stands |
| [Obsidian vault wiring](reference/obsidian_vault_wiring.md) | `CLAUDE.md` §Obsidian vault wiring (2026-08-28) | vault-sync, exclusion, the sparse-checkout fix |
| [**`reference/lanes/` — one file per §11 roadmap lane**](catalog/reference.md) | `CLAUDE.md` §11 roadmap cells, 88 KB (2026-08-28) | **working any lane — and REFRESHING it at checkpoint** |

⚠️ **The lane files are the usual checkpoint edit now.** §11's table is a
pointer index: it carries each lane's state, and the lane file carries what you
learned. A checkpoint that updates only the row leaves 30 files to go stale.

---

## The catalogs

Every document in `docs/`, by lane. Rebuild with `python3 kb/_build_docs_index.py`
(`--check` fails when a rebuild would change anything, so CI catches a stale index).

<!-- generated:corpus -->
| Lane | Docs | Catalog |
|---|---:|---|
| Doctrine (behavior-shaping) | 6 | [`catalog/doctrine.md`](catalog/doctrine.md) |
| KB notes | 636 | [`catalog/kb-notes.md`](catalog/kb-notes.md) |
| Lessons docs | 99 | [`catalog/lessons.md`](catalog/lessons.md) |
| Workstream docs | 126 | [`catalog/workstream-docs.md`](catalog/workstream-docs.md) |
| Reference (pull-side) | 86 | [`catalog/reference.md`](catalog/reference.md) |
| Session handoffs | 830 | [`catalog/session-handoffs.md`](catalog/session-handoffs.md) |
| **total** | **1783** | |
<!-- /generated:corpus -->

Not covered by a lane catalog:

- [`visuals/README.md`](visuals/README.md) — **Visuals**: decision briefs and
  mock-ups worth returning to, committed as HTML with a dated filename.
- [`catalog/`](catalog/) — the generated catalogs themselves.

## Top-level orientation docs

- [`../CLAUDE.md`](../CLAUDE.md) — project memory, Critical Rules, M-ID lifecycle (§11)
- [`co_platform_strategy.md`](co_platform_strategy.md) — **the long-term "plan of attack"** (Session 83): scaling COBI + the CPL KB into a governed, team-based, CO-wide platform — operating model, account migration off personal logins, knowledge lanes, real APIs vs scraping, governance/security/accessibility/HUMANS, decisions only humans make, pushback, and a scorecard against all ~14 asks
- [`roadmap_archive.md`](roadmap_archive.md) — museum annex to CLAUDE.md: completed roadmap rows + Session 26-31 narratives (moved out Session 33 to keep CLAUDE.md to live, steering content)
- [`../README.md`](../README.md) — first-time visitor entry
- [`../kb/README.md`](../kb/README.md) — knowledge-base schemas + generators

## Sierra integration docs (vendor-facing, added 2026-07-02)

Commissioned by Sam for integrating Sierra into a vendor-built platform:

- [`sierra_technical_reference.md`](sierra_technical_reference.md) — how
  Sierra is built: architecture, the full `cpl-chat` API contract (request /
  SSE protocol / errors), the six-lookup answer pipeline, behavior rules,
  data layer, client surfaces, security model, ops, v13→v26 timeline.
- [`sierra_integration_analysis.md`](sierra_integration_analysis.md) —
  benefits / risks / challenges of embedding Sierra on another site, the
  pre-launch preconditions checklist, and the decision points for Sam.
- [`sierra_integration_guide.md`](sierra_integration_guide.md) — the vendor
  implementation plan: link / iframe / native-API / server-proxy paths, a
  minimal reference client, non-negotiable client requirements, launch
  checklist, ongoing-operations expectations.
- [`sierra_iframe_implementation_guide.md`](sierra_iframe_implementation_guide.md)
  — the **day-one iframe recipe** (2026-07-03): the exact `?ctx=external`
  URL, annotated markup/CSP/sandbox, sizing, QA checklist (incl. the
  contacts-gate check), launch coordination, rollback.
- [`sierra_maturity_roadmap.md`](sierra_maturity_roadmap.md) — **Malone's
  scope-and-sequence to end-state** (2026-07-03): Phases 1–6 (guardrails →
  contract hardening → content maturity → integration graduation →
  recommender depth → platform ops), efforts, dependencies, the three
  human-only decisions, the critical path. The iframe is explicitly interim.
- [`sierra_vendor_lane_handoff.md`](sierra_vendor_lane_handoff.md) — the
  lane handoff (2026-07-03): what shipped (#654/#657 + v27 LIVE), locked
  decisions, verified access facts, the priority queue, safety rails.

## Reference materials

Authoritative external sources we've cached:
- [`reference/`](reference/) — ASCCC / COCI / CCN-CID source documents

## Update history
- **2026-12-29 (Sky 880, a thirteenth checkpoint, full, that saves):** outcomes stand on 71,607 of 88,735 courses after loads at thirteen more colleges, Santa Rosa and Cerritos last; 56 more catalog records are live, so 18,724 of 20,282 active programs hold one; 132 courses show the labeled outcomes of a college in their district; and the Exhibits list takes Sam's six changes, with past names that read as a record.
- **2026-12-29 (Sky 880, a twelfth checkpoint, full, that saves):** 31 more catalog records and 38 mended ones are live, so 18,668 of 20,282 active programs hold one; 1,555 outcome lists at Foothill, Lake Tahoe and Madera read clean; 400 courses' outcomes read in November and held back by a one-kind load are live, so 70,329 of 88,735 courses show outcomes; and where a college prints none, a sister college's stand ready to show, labeled, on Sam's yes ([note](kb-notes/methodology-measure-agreement-before-a-sister-record-stands-in.md)).
- **2026-12-29 (Sky 880, an eleventh checkpoint, full, that saves):** 113 catalog records at eight colleges are live with their program pages, so 20,227 programs hold one; page words such as *Toggle* and *N/A* left the outcome lists of 859 course outlines at 14 colleges; program titles read in title case on every view of CPL Pathways, and the Credential Catalog's list reads whole at every width; and a branch that merges `main` no longer asks a college's site for pages already read ([handoff](session_881_handoff.md)).
- **2026-12-29 (Sky 880, a tenth checkpoint, full, that saves):** printed headings left the outcome lists of 700 course outlines at 13 colleges and 41 courses have their own list back; San Diego College of Continuing Education's 13 catalog records are live and all 57 of the night's show on the program pages; 78 drafted descriptions follow the moved courses; and five small faults in CPL Pathways are mended ([handoff](session_881_handoff.md)).
- **2026-12-29 (Sky 880, a ninth checkpoint, full, that saves):** 44 catalog records are live at Golden West and Los Angeles Southwest, and Glendale and San Diego College of Continuing Education are read; a certification that needs a graduate degree first is off *Request* in CPL Pathways and says so in the Credential Catalog; SkyView's map holds the 278 moved courses, and the 291 surest groups left are read by hand, 277 of them ready for Sam's yes; closing a course's details keeps the reader's place; and two checks run on every pull request where the short run had skipped them ([handoff](session_881_handoff.md)).
- **2026-12-29 (Sky 880, an eighth checkpoint, light, that saves):** COBI's new front page is on for everyone, and the old one stays at `?front=old` until January 4, 2027 at least; CPL Pathways names the certifications that earn credit in a program, those a college could adopt and those it could be asked to evaluate; 278 courses left cards that held two courses, on Sam's three answers, with an undo beside the write; eight more catalog records are live at Mt. San Antonio and Ohlone; and the accessibility check measures every word where it stands ([handoff](session_881_handoff.md)).
- **2026-12-28 (Sky 880, a seventh checkpoint, light, that saves):** CPL Pathways' full program list shows a low record's confidence and names the programs that earn no credit yet (14,088 of 19,992); round 5 of program outcomes is live on 549 programs; SkyView has one blue header by night and by day, and its map carries the day's titles; Sam defines CPL Pathways as all of the colleges' pathways, each course card with what is approved, what could be adopted and what could be requested; CVC and *Adopt* chips show at rest; and the newest asks lead the queue ([handoff](session_881_handoff.md)).
- **2026-12-28 (Sky 880, a sixth checkpoint, light, that saves):** Sam has answered all 301 M-ID titles, and 287 common courses take the title most of their courses use; the credit facts of 20,023 programs are built again, the 220 filed by hand among them; *Request Adopt*, the last of CPL Pathways' four parts, is live; round 5 of program outcomes is merged and waits for its load; and COBI's new front end is being built from the mock, on Sam's go ([handoff](session_881_handoff.md)).
