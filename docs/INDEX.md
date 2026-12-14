---
title: cpl-project-tracker docs — Index
created: 2026-05-27
updated: 2026-12-14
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
| KB notes | 625 | [`catalog/kb-notes.md`](catalog/kb-notes.md) |
| Lessons docs | 97 | [`catalog/lessons.md`](catalog/lessons.md) |
| Workstream docs | 120 | [`catalog/workstream-docs.md`](catalog/workstream-docs.md) |
| Reference (pull-side) | 81 | [`catalog/reference.md`](catalog/reference.md) |
| Session handoffs | 756 | [`catalog/session-handoffs.md`](catalog/session-handoffs.md) |
| **total** | **1685** | |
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
- 2026-12-14 (S807 SkyPlover, Sam's session, light checkpoint): the red main's fix could not reach a green test (#4750: freshen a fixes-main PR on a red main); the census lost its push (#4759: rebuild, never rebase); #4752 and #4753 (My CPL Stories); #4756 and #4757 (the character-reference guard everywhere); four `cpl_memory` rows; handoff `session_808_handoff.md`.
- 2026-12-14 (S806 SkyKnot, Sam's session, full checkpoint): Sam's Team Library mock rulings (lane *S806*; four `cpl_memory` rows); #4740, #4741, #4742 merged; #4745 (COBIx's follow-ups) and #4747 (the draft writer's `quiz` and `as_written` flags, one Ask Sierra chip at publish) open; #4748 (`fixes-main`: the missed Dec 13 census reddened `hunt_owner_recheck_test`); Library lane compacted (text to `library_lessons_archive_3`); no KB note; handoff `session_807_handoff.md` (SkyPlover).
- 2026-12-13 (S805 SkyDunlin, Sam's session, full checkpoint at WARN): #4739 (`scripts/cobi_snapshot.js`, a COBI view captured as PNGs and static copies); #4740 (Library Details cleanup, Retire renamed Delete), #4741 (the publish run removes a deleted piece's public folder; COBIx cleared), #4742 (Start a New Document as a filled button); Library lane compacted to 19,970 B; handoff `session_806_handoff.md`.
- 2026-12-13 (S804 SkyGrebe, Sam's session, full checkpoint): #4718's 29 no-subject credentials loaded live (run 49142269160, 58 rows); #4721 and #4728 (the `cpl_stories` to public pages sync, preview a no-op); #4716 merged, deploy waits on a dispatch; #4729 (page meta lost COCI; the 14-record migration refused by the public-text guard); lanes cer-procedures, sierra-false-absences, my-cpl-stories; handoff 805 (SkyDunlin).
- 2026-12-13 (S803 SkyAvocet, Sam's session, full checkpoint at WARN): #4696 and #4700 (12 college logos for the stories, run 49069908515), #4699 (the story preview shows the real views; Library Georgia titles), #4697 and open #4716 (Sierra never says COCI; the ban moves to the always-sent rule), #4698 (funding harness summary); the 29 no-subject credentials in flight; lanes my-cpl-stories, sierra-false-absences, cer-procedures (compacted, text to `roadmap_archive_9`) and implementation-funding; new `my_cpl_stories_lessons` and `methodology-a-vocabulary-ban-belongs-in-the-always-sent-rule`; handoff 804 (SkyGrebe).
- 2026-12-13 (S802 SkyPhalarope, Sam's session, full checkpoint): Sheet 201 answered (funding text "leave", Library item 13 "split"); #4686, #4687, #4688 (Library fixes, Seen by All Colleges, the long-document split on Sierra's read); #4689 (Commons Settled and parked, `stuck` 34 to 5); #4691 (37 stories live); #4693 (stories v2, waiting); #4694 (red `main`: the pin held a code-derived file). New note: `methodology-a-data-pin-must-exclude-files-derived-from-code`.
- 2026-12-12 (S801 SkyHeron, Sam's session, full checkpoint): #4675 (one P2 `NC_PERIOD` per language), #4678 and #4682 (two red `main`s: a carried-over retired word, a suite past the 2 GB heap), My CPL Stories as table #4676, `.apply` #4683, seed #4677 and tab #4679 (new lane `my-cpl-stories`), #4680 (Library Start without a stand-alone Remediate); note `methodology-a-jsdom-window-frees-once-its-block-yields-the-event-loop`.
- 2026-12-12 (S800 SkyWren, Sam's session, full checkpoint): #4666 (the P2 config plan, applied 20:17Z, run 49020719368), #4670 (a confirmed p2 attestation counts `nc_transition`), #4667 (stamp pin live) and #4672 (funding lane trim) recorded; #4671 open; the My CPL Stories manager mock and Sam's four rulings on it in the library lane; library and funding lanes compacted (verbatim in `library_lessons_archive_3` and `cpl_funding_lessons`); no KB note; handoff `session_801_handoff.md` (SkyHeron).
- 2026-12-12 (S797 SkyHeron, Sam's session, full checkpoint at WARN): #4657 (Cuyamaca's first outline load, 1,434 rows live), #4655 and #4656 (a picture's size on the page, `cpl_library_pictures.shown_pct`), #4658 (phone hero crops) recorded; #4659 (the funding page's four-part square and story hero) open with its config wording receipt to apply after merge; carries #4653's lane text; one KB note, `methodology-saved-text-and-code-default-change-together`; handoff `session_798_handoff.md` (SkyPlover).
