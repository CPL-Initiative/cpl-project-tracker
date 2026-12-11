---
title: cpl-project-tracker docs — Index
created: 2026-05-27
updated: 2026-12-11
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
| KB notes | 621 | [`catalog/kb-notes.md`](catalog/kb-notes.md) |
| Lessons docs | 96 | [`catalog/lessons.md`](catalog/lessons.md) |
| Workstream docs | 119 | [`catalog/workstream-docs.md`](catalog/workstream-docs.md) |
| Reference (pull-side) | 80 | [`catalog/reference.md`](catalog/reference.md) |
| Session handoffs | 744 | [`catalog/session-handoffs.md`](catalog/session-handoffs.md) |
| **total** | **1666** | |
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
- 2026-12-11 (S794 SkyWren, Sam's session, full checkpoint): red `main` fixed (#4591), the merge gate's freshen and carry rule (#4595; known bug: `behind` is never reported), the sign-in code box (#4599), #4580 and #4557 merged; open in the wave: #4596 (Fix 1, draft), #4597 (classifier counts), #4598 (Dec 10 *Another look* rulings), #4600 (sign-in confirm card). Notes: `methodology-mergeable-state-behind-needs-the-up-to-date-rule` (new), `methodology-a-rerun-tests-the-original-merge` (a label run). Handoff 795 (SkyFinch).
- 2026-12-11 (S793 SkyLark, Sam's session, full checkpoint at WARN): #4570 (Chaffey outline reader), #4572 (MUSC decisions and unfold dry run), #4571 (Calbright catalog), #4576 and #4561 (fixes-main) recorded; Sam's four rulings (Chaffey reader exception, statewide MUSC/VNRS/ACCT moves and the unfold rule, Path to 2030, Calbright 38573) in the CSR, harvest and Commons lanes; CSR and harvest lanes compacted (verbatim in `roadmap_archive_9`); 9 memory rows drafted as `kb/receipts/cpl_memory_s793_rows_2026-12-11.sql`; KB note `methodology-a-live-trial-catches-what-a-clean-fixture-hides`; handoff 794 (SkyWren).
- 2026-12-11 (S792 SkyFinch, Sam's session, second full checkpoint at WARN): #4548, #4549, #4550, #4553, #4554 and #4556 recorded; Sam's six Dec 10 rulings (the gate, check_generated's scope, skipped main runs, the video withhold, migrations-only writes, #4552's gating) in the governance, funding, repo-size, harvest and library lanes; 11 memory rows as `kb/migrations/2026-12-11_s792_cpl_memory_rows.sql`; handoff `session_793_handoff.md`.
- 2026-12-10 (S792 SkyFinch, Sam's session, full checkpoint's documents after S791's emergency handoff #4547): S791's #4523, #4527, #4528, #4531, #4536 to #4541, #4543 to #4546 recorded in the funding, library, harvest and Commons lanes; the four lanes compacted under 20,000 bytes (retired text verbatim in `cpl_funding_lessons_archive_5`, `library_lessons_archive_3`, `roadmap_archive_9`); `kb/README.md` names `retired_titles.py`; cpl_memory rows drafted as a receipt for the conductor.
- 2026-12-10 (S789 SkyKestrel, Sam's session, full checkpoint): #4498 and #4503 (queue_lock exits 2 on an unknown command), #4499 (smoke 16x, a forged x-forwarded-for held), #4500 and #4509 (Sierra's stored chats scrubbed, 8,132 and 90, none left), #4502 (Made for Student/Community), #4504 (Library upload only, Supabase Storage), #4506 (ask COBIx directly), #4507 (#4456); #4514 and #4515 open (backup drop record, pg_cron step 1). New KB note `playbook-a-declared-table-must-exist-before-the-file-runs`.
- 2026-12-10 (S788 SkyHarrier, Sam's session, light checkpoint): #4468 (Sierra smoke 7t reads the Ironworker figure from the page's data, not a typed-in 31.5) and #4473 (fixes-main, the nosubj checks follow the live worklist) merged, then #4471 (harvest-gap-census after every outcomes load) and #4472 (outline sources found but not loaded, group M); #4479 (7t's figure stands alone) open; lessons S758-S759 moved to archive 10; handoff 789.
- 2026-12-09 (S787 SkyOsprey, Sam's session, full checkpoint): #4458 (Delta outlines, 1,469 live rows) and #4459 (Monterey Peninsula, 2,459 live rows) loaded with their live SELECTs; #4461 and #4465 (MPC hunt rows, the label rename); #4450 and #4451 (Sierra hardening) merged and deployed with #4462 (a library piece found by its page text, read at the passage) at 18:10Z, before the salt; #4464 (notes, not yet deployed) and #4466 (Sierra hunt rows). KB note `methodology-a-long-page-is-read-at-the-passage-the-question-names`; handoff 788 (SkyHarrier).
- 2026-12-09 (S786 SkyFalcon, Sam's session, full checkpoint): #4440 (Cerritos showcase Rev 52), #4441 (Library on a magic-link sign-in), #4442 (library_check reads a showcase page), #4443 and #4445 (the mapped re-mint, dry run and apply: 564 pinned, DENT M1105 and COMP M1038 split), #4444 (the Ready-to-remint-as-mapped card), #4454 (fixes-main: SkyView payloads rebuilt). Lanes `program-requirements-harvest`, `common-subjects-reference`, `library` and `sierra-retrieval-corpus` compacted; handoff `session_787_handoff.md`.
- 2026-12-09 (S785 SkyKiwi, Sam's session, light checkpoint): A2's daily build verified; #4416 (UA Local 342 and Iron Workers hunt rows retired; A3 waits on its list); the other S785 session's #4410 and #4418 (the Simple Syllabus reader). Handoff 786.
