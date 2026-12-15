---
title: cpl-project-tracker docs — Index
created: 2026-05-27
updated: 2026-12-15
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
| KB notes | 626 | [`catalog/kb-notes.md`](catalog/kb-notes.md) |
| Lessons docs | 97 | [`catalog/lessons.md`](catalog/lessons.md) |
| Workstream docs | 121 | [`catalog/workstream-docs.md`](catalog/workstream-docs.md) |
| Reference (pull-side) | 81 | [`catalog/reference.md`](catalog/reference.md) |
| Session handoffs | 764 | [`catalog/session-handoffs.md`](catalog/session-handoffs.md) |
| **total** | **1695** | |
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
- 2026-12-15 (S814 SkyTurnstone, Sam's session, light checkpoint under context pressure): #4842 (the funding hero cards keep two columns, `.masthead` on the hero rules) and #4843 (a drafted Library piece stays new whatever its status reads) merged; Sam ruled a Priority 2 attestation counts when submitted, its branch unpushed; the `library-revise-draft` deploy owed. Handoff `session_815_handoff.md`.
- 2026-12-15 (S813 SkyKnot, Sam's session, full checkpoint at the warning line): #4837 and #4838 merged (the dash's cards blue; *General Education Areas* on the Discipline card); #4839 (#4834's follow-ups) open; Library sort, focus and Close in build, sidebar mock 2 waits on Sam; Revise on a drafted piece fell to a session (lane NEXT 0); step 12's stamps not run; no KB note; handoff `session_814_handoff.md` (SkyTurnstone).
- 2026-12-15 (S812 SkyDunlin, Sam's session, second full checkpoint at WARN): #4832 (the dash's student columns on Top 50, Discipline and Collaborative from `map_student_credit`, k=10) and #4833 (the Library sidebar: one *Status:* line, Kind and Group, Revise for a draft) merged; #4834 open as a draft (COBIx's Dec 15 audit: the tail switch on, one `burndown()` with a ratchet, the ranked Priority List, the remint pin); KB note `methodology-an-eta-needs-a-burndown-and-a-ratchet`; lanes `commons` and `library` compacted (text to `roadmap_archive_10` and `library_lessons_archive_3`); handoff `session_813_handoff.md` rewritten.
- 2026-12-15 (S812 SkyDunlin, Sam's session, full checkpoint at WARN): main green again (#4825: the ETA spend test, the NAUI issuer row, the pin split); #4826 (the names check catches attributions), #4827, #4806, #4822, #4823 merged; `blank_description` 537 and the census split (1,937, 2,383, 158) read live; curriQunet capture-only waves s812a to c at $0 (59 entries would extract in a and b); Sam's dash ask (wire the Not on file yet student columns, blue for gold) tops S813's queue; lanes commons and program-requirements-harvest compacted; handoff `docs/session_813_handoff.md`.
- 2026-12-15 (S811 SkyPlover, Sam's session, full checkpoint): #4805 merged (no names on public pages, its migration live-read 0 rows); the Library's sidebar (#4812), kept quiz (#4814, deployed) and Edit text (#4815); blank course descriptions (#4816: 5,303 cards to 537); Not complete yet (#4817, #4818; 102 hand-read records live, 84 public); #4822 open; handoff `session_812_handoff.md`.
- 2026-12-15 (S810 SkyGodwit, Sam's session, full checkpoint): #4792 (Rocio in the closing panel) merged; #4807 and #4808 (Sam's "use construction": 8 CNST rows for LATTC ST MAIN, `STMAIN` in the subject map); #4810 (the tag box's Add word); #4809 merged (Start after the Module 3.3 demo, Made for All colleges); #4811 open (`quiz_keep` and `based_on`); the sidebar branch opens its PR next; Edit text approved. Handoff `session_811_handoff.md`.
- 2026-12-14 (S809 SkyCurlew, Sam's session, full checkpoint): #4800 (`fixes-main`, tests read the live Catalog), #4801 (Library *Last edited* sort), #4802 (one story order, `display_order`, migration applied), #4804 (programs tail set aside, target met at 18,029); #4805 open (no person's name on a public page, `--scrub` in the rebuild); handoff `session_810_handoff.md`.
- 2026-12-14 (S808 SkyAvocet, Sam's session, full checkpoint at WARN): new-only outline rereads live at Allan Hancock, Cuesta, City College of San Francisco and Long Beach City College (#4781 to #4787); a long Library piece's contents list from its h2s (#4786, #4789); Valencia hidden and synced off (run 49348244677), Save and autosave (#4790), the hourly stories sync (#4793); Sam's 103 held exhibit titles loaded (#4794, run 49359269163, 103 rows live); handoff `session_809_handoff.md`.
- 2026-12-14 (S807 SkyPlover, Sam's session, full checkpoint): #4761 (a Library piece opens in a resizable sidebar, its draft under the list, the request flags), #4762 and #4763 (the team-only lock: `cpl_library.public_allowed` and a trigger, then the UI), #4764 (the accessibility line on three Pages folders, `scripts/library_a11y_line.py`); #4765 and #4766 open; the census rerun committed on main; red `main` on `tests/priority_job_rulings.test.js` with a `fixes-main` PR in flight; no KB note; handoff `session_808_handoff.md` (SkyAvocet).
