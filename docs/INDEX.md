---
title: cpl-project-tracker docs — Index
created: 2026-05-27
updated: 2026-12-24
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
| KB notes | 632 | [`catalog/kb-notes.md`](catalog/kb-notes.md) |
| Lessons docs | 98 | [`catalog/lessons.md`](catalog/lessons.md) |
| Workstream docs | 125 | [`catalog/workstream-docs.md`](catalog/workstream-docs.md) |
| Reference (pull-side) | 85 | [`catalog/reference.md`](catalog/reference.md) |
| Session handoffs | 824 | [`catalog/session-handoffs.md`](catalog/session-handoffs.md) |
| **total** | **1770** | |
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
- 2026-12-24 (Sky 873, Sam's session, full checkpoint near WARN): #5387 (AI Assist, key numbers and Arrange lists on the canonical lists, open). The memory sweep, Phase 2, is first in line after it. Handoff `session_874_handoff.md`.
- 2026-12-23 (Sky 871, Sam's session, full checkpoint at WARN): #5363 (`fixes-main`: the merge-rule test reads the row it means), #5364 (exhibit titles waiting for a name open on the Commons list, open), and a pushed branch that moves the renames there. Handoff `session_872_handoff.md`.
- 2026-12-23 (Sky 869, Sam's session, full checkpoint at WARN): #5356 (every reply opens with a plain line, still working or ending now), #5357 (the old Common Course Reference tab deleted), #5358 (the public memory digest, the last rulings without a memory row, the sweep of open rows).
- 2026-12-23 (Sky 867, Sam's session, full checkpoint at WARN): #5348 (student totals keep a row with a blank student id), #5349 (Sam's Dec 23 rulings and the documents Sky 866 owed), #5350 (the live read of five exhibit titles), #5351 (a newer approved row beats the AI-checked stamp; with COBIx), rulings on misfiled courses 105 to 109; `docs/session_868_handoff.md`.
- 2026-12-23 (Sky 866, Sam's session, PARTIAL checkpoint at WARN; its documents written by Sky 867): #5323 (dashboard cards: average units, JSTs uploaded, the Apprenticeship Sprint card), #5324 (Sam's rulings on misfiled courses 80 to 99), #5327 (star table headings in order, the trends footnote readable in dark); `docs/session_867_handoff.md`.
- 2026-12-23 (Sky 865, Sam's session, full checkpoint at WARN): #5314 (the adult ed page lists all 68 credentials, Show all clears every filter), #5315 (`fixes-main`: the Courses card check reads its newest act), #5316 (keep-better keeps a tied record with later work and restores a pinned one), #5317 (AI Assist a filled blue button at the top of Details and Curate), #5318 and #5319 (Sam's rulings on misfile splits 60 to 74). Lanes compacted: `commons`, `common-subjects-reference`, `library`, `program-requirements-harvest`; `docs/session_866_handoff.md`.
- 2026-12-22 (Sky 864, Sam's session, full checkpoint at WARN): #5308 (the 130 held misfiled courses as one Priority List job), #5309 (Sam's 59 rulings), #5311 (no false context emergency after a compaction), #5312 (keep-better refuses a partial live read, open).
- 2026-12-21 (Sky 856, Sam's ask from spotty wifi, full checkpoint): #5233 and #5237 (`fixes-main`: the reader's tree walks named; three San Jose City renumber pairs retired), #5231 (San Jose City's course codes from the COCI Subject column), #5234 (guest reread rows name the guest read; a San Jose City hunt row), #5235 (the guest road's new-only reread), #5238 (the Adult Ed page: one Quick Adopt row per credential, Could adopt built from the Exhibits data); open: #5239 (the page's Share sidebar link), #5240 (could adopt nightly); `docs/session_857_handoff.md`.
- 2026-12-21 (Sky 850, Sam's session, full checkpoint): #5204 (re-mint step 5, the misfile split list applied: 46 re-keys, one split, 49 pointer and title rows; live 0 old keys left), #5206 (its live SELECT on the receipt), #5205 (step 6, the pile mint reads `kb/split_codes.py`), #5190 (the Library hero sizes from the page beside Ask Sierra), #5207 (step 7, the weak-flags review list, open); `docs/session_851_handoff.md`.
- 2026-12-21 (Sky 849, Sam's session, checkpoint in two commits): #5200 (`fixes-main`: the adoption page's accessibility rerun), #5202 (re-mint step 4, the split list), #5201 (step 3, the split-code hold, open), #5198 (the funding hero on the shared curve, open, COBIx), #5190 (Library hero units, `main` merged twice, open); this handoff.
- 2026-12-21 (Sky 848, Sam's session, full checkpoint at WARN): #5192 (the hero header type takes the funding look, one shared hug), #5193 (story editor: crop and focus under the preview, Save and Publish say when done), #5195 (pile-mint guard, re-mint step 2), #5186 (59 learning-outcome rows, `main` merged in); Sky 847's handoff carried in from #5191.
- 2026-12-20 (Sky 846, Sam's session, full checkpoint): #5147 (lists saves Subjects and CRs), #5150 (`fixes-main`: publish line and 300 floors), #5151 and #5157 (Commons lane, memory rows), #5152 and #5154 (AI Assist grouping and lightning round), #5153 (S842 and S843 docs salvaged), #5158 (Start here block), #5159 and #5161 (follow-ups), #5156 (this handoff).
- 2026-12-19 (S839 SkyShearwater, Sam's session, full checkpoint): #5083 (ride through one compact, hand off before the second), #5082 and #5087 (`fixes-main`: the hero test counts stories; a floor), #5085 and #5088 (Stories Organization and Audience, eight audiences seeded), #5092 (a crop per view), #4893, #5091 and #5093 (the Batch-1 content re-mint applied: 23 ids re-keyed, 80 cross-lists, 109 guarded rows), #5095 (`fixes-main`: subject recommendations after the re-mint), #5096 (a 60-minute ceiling on the JS jobs), #5097 (the Common CR Reference reads the decisions live under Sam's final rules).
