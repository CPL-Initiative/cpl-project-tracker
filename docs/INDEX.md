---
title: cpl-project-tracker docs — Index
created: 2026-05-27
updated: 2026-12-08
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
| KB notes | 616 | [`catalog/kb-notes.md`](catalog/kb-notes.md) |
| Lessons docs | 96 | [`catalog/lessons.md`](catalog/lessons.md) |
| Workstream docs | 116 | [`catalog/workstream-docs.md`](catalog/workstream-docs.md) |
| Reference (pull-side) | 80 | [`catalog/reference.md`](catalog/reference.md) |
| Session handoffs | 731 | [`catalog/session-handoffs.md`](catalog/session-handoffs.md) |
| **total** | **1645** | |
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
- 2026-12-08 (S781 SkyPipit, Sam's session, full checkpoint): #4343 (hunt rows), #4345 (WEXP A2 applied, run 48009079867), #4346 (fixes-main, the ruled white background), #4347 (59 nosubj picks), #4348 (showcase rebuild in the daily build) merged; #4350 and #4351 cleared. Lane `common-subjects-reference`; Pipeline re-mint card; handoff 782.
- 2026-12-08 (S780 SkyMarten, Sam's session, full checkpoint): #4332 (Innovation Showcase pages), #4333 (dash and fact sheet), #4334 (follow-ups, the programs-with-CPL count back in), #4336 (Commons panels beside the view), #4337 (Library records applied, run 47968337220) merged; #4339 (migration header lint) open. Lanes `library`, `commons`; handoff 781.
- 2026-12-07 (S779 SkyRosella, Sam's session, full checkpoint): #4307 (the PDF outline cut in its own module), #4323 (Gavilan loaded, 1,014 rows, run 47919429196), #4320 (WEXP A1 applied; the daily push lost, re-dispatched 47927444134), #4318 (dash student-count migration applied), #4319, #4314; the dec7 and emergency_smpl exhibit loads; #4326 (fixes-main) and #4313 open. Lanes `commons`, `common-subjects-reference`, `cer-procedures`, `map-custom-reports`; Pipeline re-mint card; handoff 780.
- 2026-12-07 (S778 SkyQuoll, Sam's session, full checkpoint): #4301 (fixes-main after the ASE rename), #4302, #4303, #4304 (emergency prep and sheet metal and plumbing filing), #4306 (the cr card's live-fail line), #4300 (WEXP A1 dry run, A2 migration; nothing applied) merged by the COBIx workflow; #4299, #4307, #4311, #4312, #4298 and #4313 open. Lanes `cer-procedures`, `commons`, `common-subjects-reference`, `map-custom-reports`, `governance-team-enablement`; handoff 779.
- 2026-12-07 (S777 SkyNumbat, Sam's session, full checkpoint): #4295 (ASE bundle title through a plan that overrules Sam's Nov 17 save; apply run 47837175470, 5 applied), #4296 (Sam's Citrus common-subject batch), #4297 (a ruled job waits on its PR, off Sam's list) merged; #4298 to #4301 open; Gavilan and Citrus outlines in flight. Lanes `common-subjects-reference` and `commons` compacted; handoff `session_778_handoff.md`.
- 2026-12-07 (S776 SkyPotoroo, Sam's session, full checkpoint, Dec 6 to 07): Sam's seven Commons items (#4272, #4278, #4273, #4270, #4275, #4276, #4277), the dash (#4271, #4274), #4280 (a job leaves Sam's Priority List when nothing awaits his ruling; the collapsed "COBI is working on" section), #4281 (the live-read-failed line, capped fold lists, the Worker hunt row closed); the Dec 6 exhibit subject corrections loaded (run 47723646383, 83 titles, 166 rows). Lanes `commons` and `cer-procedures` compacted into `docs/roadmap_archive_9.md`; KB note `methodology-a-list-is-for-the-person-who-must-act`.
- 2026-12-05 (S776 SkyPotoroo, Sam's session, full checkpoint): #4205 (the migration runner rolls back a write-back with no change), #4206 (Exhibits production note 1: 557 common title changes as a ruled plan; applied 6611823f, 555 renamed, 1 held), #4208 (4 held Review-card titles, live 4/4) merged; #4210 and #4211 (`fixes-main`, tests read titles through the moves) open; one KB note; handoff 777 (SkyNumbat).
- 2026-12-05 (S775 SkyQuokka, Sam's session, full checkpoint): #4200 (the exhibit subject fill resolves folded disciplines through `kb/_alias_canon.py`), #4201 (the header stamp wraps at 320px) merged; open #4202 (Bakersfield ART joins `CODE_ONLY_ALLOW`; two subject hunt rows leave the seeds), #4203 (comment-only). Lanes cer-procedures, common-subjects-reference (both compacted under 20,000 bytes), commons, nc-learning-partners (the four standalone noncredit institutions re-measured at zero); lessons exhibit_canonicalization, commons, common_subject_code_tab, noncredit_cpl (S775); KB note `methodology-a-reader-keyed-by-canonical-discipline-drops-folded-alternates`; handoff 776 (SkyPotoroo).
- 2026-12-04 (S774 SkyBettong, Sam's session, full checkpoint; Sam's four Dec 4 rulings): #4183 (HUMA C4 to Counseling, 8 rows live, cohort `subjects-s774-c4@bot`), #4184 (the nightly exhibit subject fill on), #4185 (ICC and IAI issuer families), #4186 (`fixes-main`), #4187 (`history-rewrite.yml`), #4188 (CDC folded into the Commons); open #4189, #4190. Lanes commons, cer-procedures (both compacted under 20,000 bytes), common-subjects-reference, repo-size; lessons ci_merge (S774); KB note `methodology-a-loop-in-a-command-substitution-fails-open`; handoff 775 (SkyQuokka).

