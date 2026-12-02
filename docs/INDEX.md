---
title: cpl-project-tracker docs — Index
created: 2026-05-27
updated: 2026-12-01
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
| KB notes | 611 | [`catalog/kb-notes.md`](catalog/kb-notes.md) |
| Lessons docs | 96 | [`catalog/lessons.md`](catalog/lessons.md) |
| Workstream docs | 115 | [`catalog/workstream-docs.md`](catalog/workstream-docs.md) |
| Reference (pull-side) | 79 | [`catalog/reference.md`](catalog/reference.md) |
| Session handoffs | 712 | [`catalog/session-handoffs.md`](catalog/session-handoffs.md) |
| **total** | **1619** | |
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
- 2026-12-01 (S761 SkyKittiwake, Sam's plain session, full checkpoint): #4052, #4053, #4054 (the fast job's three faults), #4048, #4047 (Commons data built on main), S759's loads #4038, #4039, #4041, #4040, #4050, #4051, #4056 (the hidden-blockers sweep), #4058 (`fixes-main`); COBIx's plan filed in the vault as `04-projects/cpl-initiative/resources/20261201_cobix_consolidated_agreed_changes.md`; #4060 (PR 1, applied by run 46772133834); open #4061 (PR 18), #4057 (PR S). Lanes commons, common-subjects-reference, program-requirements-harvest; lessons ci_merge (S761) and commons (lessons 11 to 23); KB note `methodology-a-fast-test-set-cannot-see-a-new-path`; handoff 762 (SkyShearwater).
- 2026-12-01 (S760 SkyFulmar, Sam's plain session, full checkpoint): #4042 (main green: a missed census day no longer blanks the widget's pace), #4044, #4045 (the migrate runner's nets), #4036, #4035, #4008, #4043 (fast set, merge bot, red-main stop), #4037, #4046 (CLAUDE.md 57,197 bytes) merged; #4047 (the Commons data built on main) and #4048 open, S759's four load PRs waiting on #4047. Lanes `commons`, `program-requirements-harvest`, `common-subjects-reference`; `ci_merge_lessons` (*S760*); an *S760* section in the chain-PRs KB note; memory draft `kb/receipts/cpl_memory_s760_rows_2026-12-01.sql` (14); handoff 761 (SkyKittiwake).
- 2026-12-01 (S759 SkyPetrel, full checkpoint): #4027 the COR read ranking, #4010's 377 noncredit saves applied (receipt #4030), #4011, #4028 merged; #4043 the merge machinery open for Sam; main red on three Commons tests. Lanes `commons` and `common-subjects-reference`, the subjects lessons, new `ci_merge_lessons`, the pinned-figure KB note's fifth instance, handoff 760 (SkyFulmar).
- 2026-11-30 (S758 SkyShearwater, Sam's plain session, conductor, full checkpoint with named skips): #4004, #4006, #4007 (the seven falses), #4009, #4024, #4012, #4016, #4018, #4019, #4021 merged; eleven PRs open with their merge rules; lanes program-requirements-harvest, common-subjects-reference and commons compacted under 20,000 bytes; memory draft `kb/receipts/cpl_memory_s758_rows_2026-11-30.sql` (7); handoff `docs/session_759_handoff.md` (SkyPetrel). KB notes: none.
- 2026-11-30 (S757 daytime SkyPuffin, Sam's plain Commons session, light checkpoint): #3992 (the Jobs sidebar replaces Needs you), #3997 (fix it as high up as you can), #3998 (`24ba43575`; the College Collections ETA in one unit, `counting_change` days dashed, one writer for `outcomes`, `collected_first` stamped from every census, Sam's Phase 1 Dates widget); El Camino and San Joaquin Delta rereads; the routine's #4001, #4000, #3999 and #3383 merged by Sam. KB notes: none. Section added to `docs/session_758_handoff.md`.
- 2026-11-30 (S757 night, the CPL Queue routine's 06:12Z collection run, conductor, light checkpoint): 96 new records and 39 rereads for $8.72; #4000 (the title-and-award lookup's per-college self-test) and the land PR green and unmerged behind the merge block (`merge_read_guard.py` refuses a `gh` merge); lane `program-requirements-harvest` compacted; handoff `docs/session_758_handoff.md` (SkyShearwater).
- 2026-11-30 (S756 SkyTern, Sam's plain session, full checkpoint): #3989 (the Subjects course panel, a file for every college), #3990 (Bakersfield's eLumen guest load, 3,110 rows), #3991 (Sam's CTE remint intents, recorded, not applied), #3987 (San Joaquin Delta landed, 19 records for $1.19); #3992 (the Jobs sidebar) held for Sam; El Camino's 9 pins and four more eLumen tenants loaded on branches. Lanes commons, program-requirements-harvest and common-subjects-reference compacted under 20,000 bytes.
- 2026-11-29 (S755 SkyAuk, Sam's plain session, full checkpoint): #3976 (Needs you counts the 57 held courses a decision frees; the census writes the clock's headline day), #3978 (Commons constants read committed files), #3979/#3980/#3985 (the eLumen reader, the `course_outcomes` confidence migration, the LA district's 9,833 outlines, 19,187 rows at 9 colleges), #3981 (COR still needed), #3982 to #3984 and #3986 (the blocked-120 pins, low-coverage binds); #3987 open (Delta, 14 records). Handoff 756; lanes commons and program-requirements-harvest (both compacted under 20 KB) and common-subjects-reference; lessons *S755* (commons lessons compacted); KB note `methodology-a-figure-that-promises-a-release-counts-only-what-it-releases`.

