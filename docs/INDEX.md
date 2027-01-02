---
title: cpl-project-tracker docs — Index
created: 2026-05-27
updated: 2027-01-02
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
| KB notes | 641 | [`catalog/kb-notes.md`](catalog/kb-notes.md) |
| Lessons docs | 99 | [`catalog/lessons.md`](catalog/lessons.md) |
| Workstream docs | 127 | [`catalog/workstream-docs.md`](catalog/workstream-docs.md) |
| Reference (pull-side) | 87 | [`catalog/reference.md`](catalog/reference.md) |
| Session handoffs | 831 | [`catalog/session-handoffs.md`](catalog/session-handoffs.md) |
| **total** | **1791** | |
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
- **2027-01-02 (Sky 881, a twentieth checkpoint, that saves):** 391 more listings of local subject codes live, so that round of 431 is complete; My College gone, with its sections on a college's own page; no blue word in dark mode; occupations that meet the program they are named for, on a college's page; six featured pathways that take turns on COBI's front page; three rows out of the College of the Siskiyous' reading; tests that read each code's newest saved answer, after a night's build turned `main` red; the ruled course moves under way. The handoff is [`session_882_handoff.md`](session_882_handoff.md).
- **2027-01-01 (Sky 881, a nineteenth checkpoint, light, that saves):** a college's page in CPL Pathways opens on its staff's next steps, the first part of their homepage; *This week in the colleges* in the header of COBI's front page; the public tour of the CPL sites; 40 more listings of local subject codes live; statewide benchmarks that say *Applied units*; the 551 course moves read again and answered by Sam kind by kind, with nothing moved yet, and every nurse aide course for Health Care Ancillaries; College of the Siskiyous read whole and loaded; the day's live readings and load records on `main`. The handoff is [`session_882_handoff.md`](session_882_handoff.md).
- **2027-01-01 (Sky 881, an eighteenth checkpoint, light, that saves):** outcome lists for San Bernardino Valley College and Compton College from public lists of their own outlines, for 248 courses that older lists had passed over, and for 505 courses from their college's outline of the same title, with 188,845 rows of outcomes on file; one bar for a search or a question on every page of CPL Pathways, and a pointer that shows the next step; very light gray titles in dark mode; My College on its way to becoming the staff homepage; the star system on hold as a team draft; the apply for the 551 courses on `main`, with nothing moved yet. The handoff is [`session_882_handoff.md`](session_882_handoff.md).
- **2027-01-01 (Sky 881, a seventeenth checkpoint, that saves):** 81 more listings of local subject codes filed under their common subject; Crafton Hills College and Santiago Canyon College show their own outlines again, and a read takes only the outlines its list names for the college; 551 courses listed with a planned home each, for the next renumbering; a rule that gives a course its college's outline of the same title under another code; two screenwriting exhibits under their own names; College Collections lists that fit a narrow pane; three colleges read whole as Sam's delegate, and Compton's 530 outlines read from a public list; the plan and the mock for college-branded and statewide CPL sites, a draft for the team in the Library. The handoff is [`session_882_handoff.md`](session_882_handoff.md).
- **2027-01-01 (Sky 881, a sixteenth checkpoint, that saves):** the access token renewed until December 31, 2027, so the applies run again; Sierra's *Request Quick Adopt* links for courses not yet approved; five corrections of outcome lists and titles, each read live; 551 courses that move to another subject at the next renumbering, on Sam's word; lists for 101 more courses at El Camino and Foothill, from archived outlines and El Camino's own reports, and for 114 at eleven other colleges; two colleges found with a neighbor's outlines. The handoff is [`session_882_handoff.md`](session_882_handoff.md).
- **2027-01-01 (Sky 881, a fifteenth checkpoint, that saves):** outcome lists for 868 courses at six colleges (Cañada, Grossmont, Palomar, Foothill, Laney and Santa Ana), from their own reports, Word files and outlines not read for them before; the courses that are left, by cause; 76 courses in their college's own words; six applies that wait for a new access token. The handoff is [`session_882_handoff.md`](session_882_handoff.md).
- **2027-01-01 (Sky 881, a fourteenth checkpoint, that saves):** the third round of rereads, 845 lists for 432 courses at five colleges, with 183,926 rows of outcomes on file; the newer public key on every page; Sierra's links follow renamed credentials; a queue of applies that waits for a new access token; a shorter handoff. The handoff is [`session_882_handoff.md`](session_882_handoff.md).
- **2027-01-01 (Sky 881, a thirteenth checkpoint, that saves):** COBI's blue masthead on the funding page, so every public page has it; the College Courses list rebuilds itself every night; outlines for renamed courses, two rounds of rereads and the Los Angeles library, with 183,081 rows of outcomes on file; a build that needs `main` to itself. The handoff is [`session_882_handoff.md`](session_882_handoff.md).
