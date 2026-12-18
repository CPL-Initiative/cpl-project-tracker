---
title: cpl-project-tracker docs — Index
created: 2026-05-27
updated: 2026-12-17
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
| KB notes | 630 | [`catalog/kb-notes.md`](catalog/kb-notes.md) |
| Lessons docs | 97 | [`catalog/lessons.md`](catalog/lessons.md) |
| Workstream docs | 122 | [`catalog/workstream-docs.md`](catalog/workstream-docs.md) |
| Reference (pull-side) | 81 | [`catalog/reference.md`](catalog/reference.md) |
| Session handoffs | 787 | [`catalog/session-handoffs.md`](catalog/session-handoffs.md) |
| **total** | **1723** | |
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
- 2026-12-17 (S835 SkyMerlin, Sam's session, full checkpoint): #5030 (the public funding page's Dec 17 changes, approved for prod), #5038 (ten stories' logos on), #5040 (`fixes-main`: the subjects pointer check), #5041 (COCI Lookup refresh and the subject family); open: #5042 (funding lane line). Lane compacted: `implementation-funding`; `docs/session_836_handoff.md`.
- 2026-12-17 (S833 SkyWrybill, Sam's session, full checkpoint at WARN): #5027 (`kb/hunt_rows.py` close kind; Fresno City's row closed), #5029 (the Dec 16 Subjects pointer check accepts an earlier migration); open: #5028 (coordinator summary apply pointer), #5031 (its M7 check), #5030 (the funding page's Dec 17 changes, draft, held for Malone's review); `main` red on the Blueprint Reading rekey export. Lanes compacted: `implementation-funding`, `program-requirements-harvest`; `docs/session_834_handoff.md`.
- 2026-12-17 (S827 SkyPlover, Sam's session, full checkpoint): #4989 (Subjects headers and three-press sort), #4990 (Commons Data college list headers), #4972 (Clovis outlines, 856 rows loaded), #4992 (funding table header, high risk, open); `docs/session_828_handoff.md`.
- 2026-12-17 (S825 SkyAvocet, Sam's session, light checkpoint): #4965 (star doors function), #4966 (stars four and five, two star tables), #4967 (Custom Report refresh: region and ASCCC pickers, Clear all, adopt opportunities, Library copy), #4968 (Adopt chips on My College), #4969 (report names a source that did not load), all merged; lanes `map-custom-reports`, `my-college-action-page`; lessons *S825*; handoff `session_826_handoff.md`.
- 2026-12-16 (S823 SkyGodwit, Sam's session, full checkpoint at WARN): #4949 (Interconnectivity card, Connect rulings 1 and 4), #4952 (College Activity: Applied Rate, Next step, Goal 2 default credit), #4953 (one issuer for Inc with or without its period); open: #4950, #4951, #4955 (four issuer receipts), #4956 (nightly issuer link check), #4957 (goal stars); Sam's five-star ruling; lanes `map-custom-reports`, `commons` and `cer-procedures` (the last two compacted to `roadmap_archive_10`); folds in S822's unmerged #4936; handoff `session_824_handoff.md`.
- 2026-12-16 (S822 SkyDunlin, Sam's session, full checkpoint at WARN): #4939 (four MAP website stories as Drafts, and a compare tool), #4942 (the card-format test fixture), #4943 (the default military credit by MAP's own titles), #4937 (the Priority List in the Commons order of operations); open: #4940 (story photos shown whole, logos sized by a box), #4945 (receipt for Sam's batch-1 discipline rulings, 44 live curation rows, PHIL M1095 included), drafts #4946 and #4947 (Veteran Sprint Goal 2, College Activity standing); Sam's Connect rulings carried, not started; lanes `my-cpl-stories`, `commons` (compacted), `map-custom-reports`, `discipline-crosslist`, `program-requirements-harvest`; lessons *S822*; `sam_rulings` three rows; handoff `session_823_handoff.md`.
- 2026-12-16 (S821 SkyPhalarope, Sam's session, full checkpoint at WARN): #4931 (a pair apply that empties a canonical retires it at the source), #4932 (the D7 count computed); open: #4933 (College Activity table), #4934 (`default_credit_detail` migration), #4935 (hunt rows add-or-fold), #4930 (hunt list); the Priority List order of operations in flight. Lanes `commons` and `program-requirements-harvest` compacted under 20 KB; handoff `session_822_handoff.md`.
- 2026-12-16 (S819 SkyYellowlegs, Sam's session, second full checkpoint at WARN, written beside S820's #4928): #4899 (441 staged program records live), #4919 (Sierra lab codes), #4920 (course-card rescore), #4922 (KINE M1152 Keep backfill applied), #4926 (the Library hero on a wide window), #4923 (Disciplines to confirm, credit by scope) merged; #4924, #4925, #4927, #4893 open; lanes program-requirements-harvest, commons, common-subjects-reference compacted under 20,000 bytes; handoff part `session_821n_2026-12-16.md`.
- 2026-12-16 (S820 SkyAvocet, Sam's session, full checkpoint on the commit count): #4890 and #4897 (`fixes-main`: five titles the pair re-point emptied retired, two tests read a MAP read that moves), #4898 (a cert-based twin keeps its listing's issuing agency; three listings set back), #4900 (receipt: nine saved common subjects carried to the twins, 18 `kb_curation` rows); the Taft 234 against 236 answered; `session_821_handoff`. Second full checkpoint at WARN (05:27Z): #4889, #4892, #4894, #4900, #4902 merged and live-checked; #4904 (`fixes-main`: the Duplicate in COCI count in the Programs card and five checks).
