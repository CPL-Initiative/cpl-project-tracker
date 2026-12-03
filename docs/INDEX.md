---
title: cpl-project-tracker docs — Index
created: 2026-05-27
updated: 2026-12-03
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
| KB notes | 612 | [`catalog/kb-notes.md`](catalog/kb-notes.md) |
| Lessons docs | 96 | [`catalog/lessons.md`](catalog/lessons.md) |
| Workstream docs | 116 | [`catalog/workstream-docs.md`](catalog/workstream-docs.md) |
| Reference (pull-side) | 80 | [`catalog/reference.md`](catalog/reference.md) |
| Session handoffs | 718 | [`catalog/session-handoffs.md`](catalog/session-handoffs.md) |
| **total** | **1628** | |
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
- 2026-12-03 (S767 SkyNumbat, checkpointed by S768 SkyBilby, light): #4108 (the false Citrus copies of College of the Desert courses) and #4105 (SkyView batch 1) merged; S766's checkpoint #4103 carried with COBIx's nine items fixed (the re-mint hold as a hunt row, the 4:23 PM attribution, the memory dump, S766's rulings in `sam_rulings.md`); handoff 768.
- 2026-12-03 (S766 SkyQuoll, Sam's plain session, full checkpoint): #4097, #4098 (Priority List three-pillar marks, the Kinesiology doubt page), #4099 (SkyView's college filter) merged; 7 `kb_curation` rows (`sam-rulings-s766@bot`); open #4094, #4096, #4100, #4101, #4102; lanes compacted into the new `roadmap_archive_9`; handoff 767 (SkyNumbat).
- 2026-12-02 (S765 SkyPetrel, Sam's plain session, full checkpoint): #4091, #4090, #4089, #4092 (the runner's backup trigger returns NEW on UPDATE; the ASL rename re-applied and read back), #4093 merged; #4094 (Programs item 1), #4095 (Library part A), #4096 (Mt. SAC outlines) open; the noncredit pair table ready; lanes program-requirements-harvest, commons, nc-learning-partners, library; KB note on count checks; handoff `docs/session_766_handoff.md` (SkyQuoll).
- 2026-12-02 (S764 SkyPrion, Sam's plain session, full checkpoint): #4078, #4081, #4084 (rule A's matcher, recall 96.2%, 0 wrong), #4082 (noncredit band route; held 1,338), #4083, #4085 (the cards' goals), #4086 (Kinesiology doubt page), #4087 (Citrus, Moreno Valley, Hartnell landed) merged; #4088, #4089, #4090 and #4091 merged in S765 (the ASL rename live only after #4092); the CCSF HLTH 5000-only correction live by direct write. Lanes `program-requirements-harvest`, `commons`, `common-subjects-reference` compacted; lessons *S764* in `docs/commons_lessons.md`; handoff 765 (SkyPetrel).
- 2026-12-02 (S763 SkyNoddy, Sam's plain session, full checkpoint; the night run S763n folded in): #4069 (PR 14) and #4073 (the compare live, AED 74 ready, 53 held), #4072 (PR 20, no wait), #4074 (audit fix 2(b)), #4075 (course saves release; held 1,340); #4076 and #4077 (hunt rows) open; #4070 closed and folded into handoff 763. Lanes commons, common-subjects-reference and program-requirements-harvest under 20,000 bytes.
- 2026-12-02 (S762 SkyShearwater, Sam's plain session, full checkpoint): #4061 (PR 18; `load_overflow` live), #4063 (PR C1, the ruled marker), #4057 (PR S; 148 Subjects saves live, none skipped), #4064 (PR C2, cards read done of total), #4065, #4062 merged; one guarded `cpl_memory` UPDATE with its receipt. Lanes commons and common-subjects-reference; commons lessons *S762* (1 to 10); memory receipt `kb/receipts/cpl_memory_s762_rows_2026-12-02.sql` (4); handoff 763 (SkyNoddy).
- 2026-12-01 (S761 SkyKittiwake, Sam's plain session, full checkpoint): #4052, #4053, #4054 (the fast job's three faults), #4048, #4047 (Commons data built on main), S759's loads #4038, #4039, #4041, #4040, #4050, #4051, #4056 (the hidden-blockers sweep), #4058 (`fixes-main`); COBIx's plan filed in the vault as `04-projects/cpl-initiative/resources/20261201_cobix_consolidated_agreed_changes.md`; #4060 (PR 1, applied by run 46772133834); open #4061 (PR 18), #4057 (PR S). Lanes commons, common-subjects-reference, program-requirements-harvest; lessons ci_merge (S761) and commons (lessons 11 to 23); KB note `methodology-a-fast-test-set-cannot-see-a-new-path`; handoff 762 (SkyShearwater).
- 2026-12-01 (S760 SkyFulmar, Sam's plain session, full checkpoint): #4042 (main green: a missed census day no longer blanks the widget's pace), #4044, #4045 (the migrate runner's nets), #4036, #4035, #4008, #4043 (fast set, merge bot, red-main stop), #4037, #4046 (CLAUDE.md 57,197 bytes) merged; #4047 (the Commons data built on main) and #4048 open, S759's four load PRs waiting on #4047. Lanes `commons`, `program-requirements-harvest`, `common-subjects-reference`; `ci_merge_lessons` (*S760*); an *S760* section in the chain-PRs KB note; memory draft `kb/receipts/cpl_memory_s760_rows_2026-12-01.sql` (14); handoff 761 (SkyKittiwake).
- 2026-12-01 (S759 SkyPetrel, full checkpoint): #4027 the COR read ranking, #4010's 377 noncredit saves applied (receipt #4030), #4011, #4028 merged; #4043 the merge machinery open for Sam; main red on three Commons tests. Lanes `commons` and `common-subjects-reference`, the subjects lessons, new `ci_merge_lessons`, the pinned-figure KB note's fifth instance, handoff 760 (SkyFulmar).

