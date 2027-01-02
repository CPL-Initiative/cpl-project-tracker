---
title: Common Subject Code Tab — Evolution & Lessons
date: 2026-05-23
session: 5 (Bruh Quad)
phases: [PR A (UI polish + rename), PR B (variants/badges/typeahead/sort), PR C (validate workflow + TOP/CTE/CIP + label rename), PR D (search focus + labels + collapse-all + scope note)]
status: in progress — PRs A-D shipped; E (local variants data refresh) + F (global column centering) queued
tags: [common-subject-code, csc-tab, curator-tab, faculty-ux, ccr-rename, top-categories, cte, validate-workflow, supabase-schema]
artifacts:
  - canonical_subj4.js
  - CPL_Dashboard.html (tab pane: tab-canonical-subj4)
  - kb/discipline_canonical_subj4.json
  - kb/reference/top_categories.json
  - kb/_seed_canonical_subj4.py
  - kb/_apply_canonical_subj4.py
  - kb/_join_cte_from_top.py
related:
  - CLAUDE.md §11 (M-ID Lifecycle, MC, CID/CIDx Pathway)
  - docs/subj4_canonicalization_remint_lessons.md (Phase 1e foundation — the tab the curator works on)
  - docs/coursecontrolnumber_remint.md (re-mint playbook + curator workflow patterns)
prs: [89 (5a/Phase 1e seed), 98 (PR A), 99 (PR B), 100 (PR C), 107 (PR D)]
---

# Common Subject Code Tab — Evolution & Lessons

Reference write-up of the four-PR series that took the Phase-1e curator
tab (formerly "Canonical SUBJ4") from a developer-utility into a
faculty-facing surface called **Common Subject Code**. Pairs with
[`docs/subj4_canonicalization_remint_lessons.md`](subj4_canonicalization_remint_lessons.md)
(the data-pipeline foundation) and [`CLAUDE.md §11`](../CLAUDE.md).

## TL;DR

- Started from a 16-item curator revision list. Triaged into PRs A→F so
  review burden stays small per PR.
- **PRs A, B, C, D shipped (this session).** Pure-UI / labels / affordances /
  validate workflow / TOP+CTE+CIP columns / search-focus fix.
- **PRs E and F queued** — local-variants data refresh (Variants column
  shouldn't be dominated by the MID-aggregated canonical) and a global
  column-centering CSS sweep.
- Supabase schema migrated (PR C): `validated_at` / `validated_by`
  added to `public.kb_curation`. Non-destructive, RLS-policy-clean.
- Three real bugs caught + fixed mid-stream during PR C apply + PR D:
  the gitleaks-action license issue, the TruffleHog flag swap, and the
  render() focus-stealing refactor.

## Decisions, with the reasoning that locked them

### Decision 1: rename "Canonical SUBJ4" → "Common Subject Code" (PR A)

The old name was internal jargon. "Canonical SUBJ4" reads as
developer-speak; "Common Subject Code" mirrors the **Common Course
Reference** rename Bruh Prime did for the same reasons (faculty
audience, less UC/jargon confusion).

**Internal identifiers preserved.** Filenames (`canonical_subj4.js`,
`kb/discipline_canonical_subj4.json`), Supabase namespace
(`_CANON_SUBJ4::`), URL hash (`#canonical-subj4`), and field names
(`canonical_subj4`, `canonical_subj4_notes`) all stay. UI-only rename —
same backward-compat pattern Bruh Prime used for CCR.

**Lesson:** when renaming a user-facing surface for accessibility,
**don't drag internal identifiers along** unless there's a
machine-readable reason. The two layers have different audiences;
mixing the rename costs are reviewable churn that doesn't move the UX
needle.

### Decision 2: triage 16 items into 3 PRs (PR A/B/C plan)

| PR | Items | Theme |
|---|---|---|
| A | 1, 4, 6, 8, 9, 10, 11 | UI polish: rename, intro rewrite, guidelines modal, "Development Draft" badge, beta-box removal |
| B | 3, 5, 7, 15 | Affordances: variants popup, CID/CCN match badges, typeahead search, sortable columns |
| C | 2, 12, 13, 14 + follow-ups (SUBJ box, MID/CID rename) | Data model: validate workflow (Supabase schema), TOP column + grouping + filter, CIP placeholder, CTE designation |

**Lesson:** when a user drops a 10+ item list, triage by SCOPE not
RANK. PRs A and B were pure UI/affordances — landed quickly. PR C
needed a Supabase schema migration + a TOP handbook parse + ~16,850
data updates — so it shipped as one PR but the curator could review
the data model in isolation.

### Decision 3: force the 4-letter invariant (PR A guidelines modal)

The Rule 7 staging-phase framing requires SUBJ4 = exactly 4 letters.
For disciplines with shorter established abbreviations (PE, KIN, BUS,
ESL, ASL, …), the curator picks a 4-letter expansion (PHYE, KINE,
BUSI, ESLA, ASLN, …). The guidelines modal explains this with
concrete examples so faculty understand why their familiar 3-letter
codes get expanded.

### Decision 4: Variants modal as the "details" surface (PR B)

The Variants column shows top-5 inline + a "Show all (N)" chip that
opens a centered modal. Modal includes:
1. Every local college subject code with M-ID counts (color-coded:
   yellow = most-used, green = canonical)
2. CID descriptors that share any of those subjects
3. CCNs that share any of those subjects

So the curator sees the full official-identifier landscape next to
the local-code landscape in one place. The CID/CCN match badges on
each row become clickable shortcuts into that same modal — single
source of truth.

**Lesson:** when a row has too many details to inline, the "Show all"
chip + centered modal is the right pattern. Don't try to fit
everything into a tooltip.

### Decision 5: Reuse kb_curation with synthesized namespace (PR A foundation, validated in PRs B–D)

The original Phase 1e curator tab writes per-discipline edits to
`public.kb_curation` with `course_id` = `_CANON_SUBJ4::<discipline>`
and fields `canonical_subj4` / `canonical_subj4_notes`. Zero schema
migration; the main `_apply_curation.py` ignores these rows because
they aren't in its FIELDS whitelist.

**Lesson:** synthesized key namespaces (with a sentinel prefix like
`_CANON_SUBJ4::`) let you reuse an existing table for a new logical
schema without migrating. The cost is a small bit of in-band key
gymnastics; the benefit is no DDL coordination, no rollback worry,
no production-cluster apply.

### Decision 6: schema migration for validate workflow (PR C)

PR C's two-stage curation (review → validate) DID need a schema
migration. `validated_at` / `validated_by` columns added to
`public.kb_curation`. Non-destructive (just `ALTER TABLE ADD COLUMN
IF NOT EXISTS`), backward-compat (NULL on existing rows), no RLS
policy change (`is_allowed_reviewer()` already gates writes).

Applied directly via the Supabase MCP tool with verification SELECTs
before + after. No PR cycle for SQL — direct apply with operator
in-the-loop.

**Lesson:** for non-destructive Supabase schema changes with the
operator confirming the exact SQL, direct apply via MCP is the
fastest path. PR cycle is overkill when the code consumer is in the
same PR.

### Decision 7: CCN/C-ID-aware sequence allocation (Phase 1e foundation, surfaced in PR B badges)

The M-ID corroborated format `SUBJ M<band><seq>` shares structure with
CCN's `SUBJ C<band><seq>` — only the prefix letter differs. PR B's
CID/CCN match badges let the curator see at a glance "the canonical
SUBJ4 I picked has N CIDs using the same subject." This is the
faculty-facing version of the back-end reservation logic in
`kb/_subj4_dryrun.py`.

### Decision 8: TOP grouping with collapsible category headers (PR C)

Rows render under 2-digit TOP category headers (e.g. "09 —
Engineering and Industrial Technologies"). Click a header to collapse
its rows. Sort applies WITHIN each group. PR D added a global
"Collapse all" / "Expand all" twisty above the table.

**Why 2-digit grouping + 4-digit column:** the 24 categories give
the right cardinality for navigation (collapsible, visible at a
glance); the 4-digit subcategory gives the cell its specificity.
Hovering the cell shows the 6-digit code + program title.

### Decision 9: CTE designation strategy (PR C)

Parsed from the CCC 2023 Taxonomy of Programs Manual, 7th Ed.
**236 of 380 codes (62%)** are CTE-designated. Three-tier storage:

1. **`kb/reference/top_categories.json`** — authoritative source from
   the manual (one-shot parse, rarely changes).
2. **M-ID-level `cte: bool`** on every `coci_minted_courses.json` +
   `coci_minted_singletons.json` row (idempotent join via
   `kb/_join_cte_from_top.py`). Unlocks §11 Phase 5 CTE classifier
   for free.
3. **Discipline-level aggregate** in
   `kb/discipline_canonical_subj4.json` (`cte_share`, `cte_flag`).
   Drives the UI badge.

**`cte_flag` enum, not bool.** Because colleges assign TOP codes
with discretion, a discipline's M-IDs can straddle the CTE/non-CTE
line. The enum (`all` / `most` / `mixed` / `none`) is honest about
that spread.

### Decision 10: render() refactor for search focus (PR D bug fix)

The curator reported "search box stops after one character." Cause:
`render()` called `renderToolbar()` on every state change, which
recreated the `<input>` element + stole focus.

Fix: clean separation of concerns.
- `renderToolbar()` — called ONCE from `init()` after data loads
- `renderAuth()` — called from sign-in/out paths (the only async
  state change)
- `render()` — only touches table body + summary

The toolbar's `<select>`/`<input>` elements stay in sync with state
because their values are user-driven (onchange/oninput updates
state.* directly).

**Lesson:** stateful UI elements (especially text inputs) get one
init build + per-event in-place updates. Don't rebuild a parent
container that contains a focused input.

### Decision 11: scope note at top of tab (PR D, item 9)

The curator asked for a clarifying note: Common Subject Codes are
used for CPL crosswalk purposes only (not a claim of equivalence
with CCN/CID/etc.) AND discipline names come from the CCC 2025-26
Minimum Qualifications Handbook.

Implemented as a soft-blue callout card with a link to the MQ
Handbook. Sits between the intro paragraph and the guidelines button.

## Bugs caught + fixed (the "what went sideways" log)

### Bug 1: gitleaks-action requires org license (security baseline PR)

The first try at adding a secret scanner failed CI with "missing
gitleaks license." gitleaks-action v8.20+ requires a paid license
for org repos. Swapped to TruffleHog (free for orgs).

### Bug 2: TruffleHog flag swap (security baseline PR)

`--only-verified` was deprecated in TruffleHog 3.82+ in favor of
`--results=verified`. The CLI errored on the unrecognized flag.
Switched to the README's exact recommended config.

### Bug 3: render() focus-stealing (PR D)

See Decision 10 above. Caught when the curator typed in the search
box and the input lost focus after one keystroke.

**All three** had the same recovery pattern: webhook fires →
investigate via WebFetch or direct check → propose minimal fix on
the same branch → push → CI re-runs → green → merge.

## Security tooling baseline (PR #101, separate from CSC work)

Wired in parallel during this session:
- **Dependabot** — pip (`requirements.txt`) + github-actions
  ecosystems. Weekly bumps to a max-5 open-PR limit.
- **CodeQL** — Python + JavaScript static analysis. Runs on push to
  main, every PR, weekly Monday 06:00 UTC.
- **TruffleHog** — secret-detection scan with live-verification
  (`--results=verified`). Runs on push + every PR.

The 5 initial Dependabot PRs (one wave) all passed CI cleanly:
#102/#103/#104 (action bumps) + #105/#106 (pip bumps). Stage 1 (pip)
merged this session; stages 2 (actions/checkout + actions/setup-python)
and 3 (github/codeql-action) staged for follow-on observation.

## What's deferred (queued PRs)

### PR E — Local variants data refresh

The Variants column currently shows the M-ID-aggregated SUBJ4
distribution. After the Phase 1e canonicalization apply, every M-ID
in a discipline carries the canonical SUBJ4, so the list is dominated
by it — uninformative. Need to walk raw local college subject codes
from `kb/coci_minted_memberships.json` (or the COCI raw course list)
and aggregate by discipline. Add a `local_subject_variants` field to
the seed.

### PR F — Global column centering

Curator requested center-aligned cells (H+V) for every column except
the first across the dashboard. CSC tab is the prototype; need to
sweep CCR, KPI cards, project grid, exhibit analysis tables. Some
have asymmetric column intent (numbers right-aligned for math, names
left-aligned for readability) that "center all but first" could
damage — eyeball-review before global apply.

## Patterns to reuse

- **Triage long ask-lists into PRs by SCOPE, not item rank.** Three
  small PRs ship faster than one big one and stay reviewable.
- **Synthesized key namespaces** (sentinel prefixes like
  `_CANON_SUBJ4::`) reuse existing tables for new logical schemas
  without DDL coordination. Cheap to roll back.
- **For UI tabs with stateful inputs, separate toolbar build from
  body re-render.** The toolbar is built once; body re-renders on
  every state change. Inputs keep their focus.
- **Live-verification flags on secret scanners** (`--results=verified`)
  dramatically reduce false-positives on public-by-design tokens
  (Supabase anon keys).
- **Apply non-destructive Supabase schema changes via MCP directly**
  when the consumer code is in the same PR — saves a coordination
  round.
- **Add Y/mixed/none enums for derived flags** (`cte_flag`) instead
  of bools when the underlying data has known variance. More honest;
  curators trust the surface more.
- **Click-the-badge → modal** instead of inflating tooltips. Tooltips
  are for ≤6-line summaries; modals are for full lists.

## How to roll back

The four PRs are independent and revert cleanly via `git revert`:
- PR A (rename, intro, guidelines): UI only
- PR B (variants/badges/typeahead/sort): UI only
- PR C (validate + TOP/CTE/CIP): UI + Supabase schema columns
  (rollback = `ALTER TABLE DROP COLUMN validated_at, validated_by`)
- PR D (search focus + labels): UI only

PR C's Supabase rollback is the most consequential. The columns are
nullable and ignored by all consumer code that doesn't know about
them, so a partial rollback (revert code but leave columns in place)
also works.

## 2026-05-23 (later) — PRs E + F shipped + security baseline staged

PRs E (local-variants data refresh) and F (column centering prototype)
landed in the same session as A–D. Plus all three stages of the
Dependabot baseline merged.

### PR E (#109) — local-variants pipeline

The Variants column was showing the MID-aggregated SUBJ4 distribution,
which post-Phase-1e-apply is uniform (every MID in a discipline carries
the canonical SUBJ4). Replaced with raw college subject codes sourced
from `kb/coci_minted_memberships.json` (corroborated MIDs' member.subject)
and `kb/coci_minted_singletons.json` (each singleton's own subject).

Pipeline change in `kb/_seed_canonical_subj4.py`:
- New `local_subject_variants` field per discipline — top-40 raw codes
  + counts (truncation flag for transparency)
- `local_subject_total` for the full-aggregate denominator
- `data_modal` / `data_modal_is_4letter` / `data_modal_share` now
  computed from LOCAL variants (the "Most-used locally" column reflects
  real local usage instead of the post-canonicalization uniform aggregate)
- `variants_observed` kept as audit-trail (future re-mint replay
  sanity-check), just no longer rendered in the UI

UI change in `canonical_subj4.js`:
- New `variantsFor(entry)` helper — prefers `local_subject_variants`,
  falls back to `variants_observed` for older seed files
- Variants cell + modal + sort getter + rekey-impact calc all switched

**Before / after examples:**
- Sign Language American: `{SLNA: 92}` → ASL(423), SIGN(97), DEAF(74),
  AMSL(38), SL(23), "A S L"(17), DFST(17), SLAN(13), …
- Auto Body Technology: `{AUTB: 196}` → AB(77), APPR(69), ACRP(48),
  ABDY(13), ABOD(8), AUTOBODY(8), AUB(7), …
- Physical Education: `{PHYS: …}` → PE(1047), ATHL(501), KINA(226),
  ATH(214), ES/A(165), KIN(165), PEAC(159), EXSC(153), … (+151 more)

**Side benefit:** CID/CCN match badges in the variants modal now check
against ALL local codes (BI, BIO, BIOL all separately), not just the
MID-aggregated SUBJ4 — richer matches.

### PR F (#110) — column centering prototype

6 lines of CSS scoped to `#tab-canonical-subj4`:
```css
.cs-table th, .cs-table td { text-align:center; vertical-align:middle; }
.cs-table th:first-child, .cs-table td:first-child { text-align:left; }
.cs-table td:has(textarea) { text-align:left; }
```

The `:has(textarea)` selector keeps the Notes cell left-aligned so the
textarea sits flush rather than oddly centered. Supported in all modern
browsers (Chrome 105+, Firefox 121+, Safari 15.4+ — all 2022+).

**Per the agreed plan**, this is the PROTOTYPE. Global sweep (CSC-G on
the roadmap) gated on curator eyeball of the CSC-F prototype before
applying to CCR, KPI cards, projects grid, exhibit analysis tables with
per-table opt-outs for tables with asymmetric column intent.

### Security baseline — all 3 stages merged

Stages flowed cleanly:
- **Stage 1** (#105 python-docx, #106 requests): merged after rebase
- **Stage 2** (#102 actions/checkout v4→v6, #104 actions/setup-python
  v5→v6): merged together as workflow-runtime infra
- **Stage 3** (#103 github/codeql-action v3→v4): merged last; CodeQL v4
  successfully analyzed our code on its own PR — strongest signal

The TruffleHog flag issue from the first CI runs (we fixed across two
attempts: gitleaks-action license → TruffleHog, then `--only-verified`
→ `--results=verified,unknown`) hasn't recurred. PR E + PR F both
passed the new scan cleanly.

### Lesson: idempotent rebase + Dependabot

When two Dependabot PRs touch the same manifest (`requirements.txt`),
the second one needs a rebase after the first merges. Solution:
comment `@dependabot rebase` on the second PR — Dependabot regenerates
the diff on top of the new manifest state, CI re-runs, then it merges
cleanly. The whole flow is hands-off after the comment.

### Lesson: stateful-input render refactor pays multiple ways

The PR D refactor (toolbar built once, body re-renders on state change)
was framed as a search-focus bug fix, but it also makes the tab
faster (no element churn per keystroke) and sets a pattern for future
tabs. Any tab with editable inputs + filter state should follow the
same separation.

### Next session — exhibit-canonicalization revisit

User flagged a pivot to the credential-identity layer (`kb/unified_titles.json`
+ `kb/credentials.json` per `kb/README.md`). The CSC tab work shipped
infrastructure (validate workflow + Supabase schema for two-stage
curation + local-variants aggregation pattern + reusable curator-tab
shell) that may inform the exhibit layer's evolution.

Likely first task: audit `.claude/skills/exhibit-canonicalization/SKILL.md`
+ `docs/exhibit_unification_vision.md` against what's now live, find
the gaps + propose a scoped plan.

---

## 2026-05-26 — CSC-G landed (Sexy Dexy)

The global column-centering sweep promised in CSC-F's prototype shipped
in PR #139.

**What got centered:** Common Course Reference table (`.uc-table`) —
mirrors the CSC-F rule (`th`/`td` `text-align: center; vertical-align:
middle`) with explicit `text-align: left` opt-outs for columns 1 (Kind),
3 (Title), 4 (Discipline). The 9 remaining columns (ID, Credit, Units,
TOP, Subject(s), Members, Adopted, Adoptable, Conf., Flags) are short
categorical/numeric values that read better centered.

**What didn't get centered:** KPI cards and the Projects Grid aren't
tables — natural opt-outs, no change needed. The Exhibit Analysis
tables (`.exhibit-table`) have **mixed column intent** — some columns
class-tagged `.exhibit-cell-num` / `.exhibit-cell-pct` are right-aligned
for math comparison; others are plain `<td>` text (CPL Type, Discipline,
the rank "#" column). A blanket `th { text-align: right }` would align
the numeric headers with their data but misalign the plain-text columns;
a blanket centering would the inverse. Tried the right-align approach
mid-PR, caught the mismatch on the Top-50 ranking table, reverted. The
right fix is per-column `th` classes in the generator — a future sweep
if we want it.

**Lesson:** when applying a "uniform" rule across multiple tables, audit
whether each table's body cells actually share alignment intent. Mixed
intent (numbers right + text left + name left in one row) means CSS
selectors that target the whole `th` band will pick a wrong side for
some columns. Either get per-column markup or leave the mixed-intent
tables alone — don't blanket-rule them.

---

**See also:** [`CLAUDE.md §11`](../CLAUDE.md) for the M-ID lifecycle
+ MC vs TMC framing + roadmap;
[`docs/subj4_canonicalization_remint_lessons.md`](subj4_canonicalization_remint_lessons.md)
for the data-pipeline foundation the CSC tab edits.

---

## 2026-05-27 — Session 11 (Bruh El): CSC-G phase 2 (exhibit-table headers)

### What shipped

**PR #153** — exhibit-table per-column header alignment. CSC-G phase 1
(Session 5/Sexy Dexy) applied H+V column centering to `.uc-table`
(CCR). Phase 1 deliberately punted exhibit-table because its columns
have mixed intent: some right-aligned (`exhibit-cell-num`,
`exhibit-cell-pct`), some left-aligned (`exhibit-cell-name`), and a
blanket center would misalign the ranking tables (Top-50, by-Course).
Phase 2 introduces per-column `<th>` classes so headers align with
their data cells.

Implementation:
- `table_card()` headers parameter accepts `(text, kind)` tuples
  alongside plain strings. kind ∈ "num"/"pct"/"name" attaches
  `exhibit-th-{kind}` class.
- All 7 exhibit-analysis emissions updated to tag numeric/percent/name
  columns (By College / Discipline / CPL Type / MoL / Collaborative /
  Top-50 / Articulations-by-Course).
- CSS rules added to `EXHIBIT_ANALYSIS_CSS`:
  - `th.exhibit-th-num { text-align: right; }`
  - `th.exhibit-th-pct { text-align: right; }`
  - `th.exhibit-th-name { text-align: left; }`
- xlsx exporter strips tuples back to plain strings at the export
  boundary (openpyxl can't serialize tuples).

### Lessons learned

**1. Per-column intent beats global alignment rules.**
The CSC-G phase 1 row-centering rule worked on `.uc-table` because
every column there has roughly the same intent (uniform short-text
cells). Exhibit-tables mix numeric/percent (right-anchored) with
identifier/category (left-anchored). A blanket center misaligns one
or the other. The data-side classes (`exhibit-cell-num`) already
encoded per-column intent; the fix was to extend the same convention
to `<th>` with mirror classes.

**2. Backwards-compat via "tuples-or-strings" parameter.**
The headers parameter went from `list[str]` to `list[str | tuple[str, str]]`.
Existing strings keep working unchanged; new tuples carry the alignment
hint. Minimal blast radius — only 7 call sites needed updating, no
other consumer of `headers` had to change.

**3. xlsx export boundary as a normalization point.**
The xlsx exporter passes headers directly to openpyxl, which can't
serialize tuples. Two ways to fix: (a) change all 7 callers to pass
tuples to HTML but strings to xlsx_rows; (b) normalize at the export
boundary. (b) is one line, callers stay clean.

**4. Restore daily-regen noise before committing.**
Running `python excel_to_dashboard.py` to test mutates ~15 generated
files (CPL_Data.js, unified_courses_*.js, exports/*.xlsx, etc).
Committing those would just churn — the daily cron regenerates them.
`git restore <list-of-regen-files>` keeps the PR diff to the actual
source change (one file in this case).

### Strategic roadmap

| What's next | Status |
|---|---|
| Other tables with mixed-intent columns that could use the same pattern (none today; CSC + exhibit-analysis cover the field) | parked unless surfaced |
| Variant headers (sortable indicators on `<th>` → could compose with kind classes) | parked |

### Next concrete step

CSC-G family is feature-complete. Future per-column header conventions
would extend the same tuple+CSS pattern.

## 2026-06-09 — Session 37 (stoic-bardeen): orphan tail on the CSR + FL-split surfacing

Two CSR changes from Sam's live review ("FLSP, etc. subjects don't show on the CSR").
**2 PRs merged (#330, #331).**

### What's been learned
- **The CSR is discipline-grain — a subject with no discipline is invisible.** FLSP
  isn't a discipline; it's a synthetic subject code on a course whose `discipline`
  was blank, so it attached to no CSR row. The fix wasn't a CSR-rendering change — it
  was **disciplining the orphan courses** (#330) so they roll up onto a discipline row,
  plus **surfacing the per-language split** (#331) so the FL codes are findable.
- **Coarse-but-honest beats blank, when flagged.** #330's TOP-division fallback fills
  the ~5.9k orphan tail with a 2-digit-division umbrella discipline (`49`→Interdisciplinary
  Studies, `12`→Health, …) at confidence 0.4 / `⚙ TOP-div`. It deliberately relaxes the
  "leave catch-alls blank" guardrail (Sam: "whole tail please") — reversible, reviewer-
  flagged. Side-effect: re-introduces `subject_collision_signal` (0→1,076), expected
  (the coarse fills haven't been SUBJ4-canonicalized — a future fold queue).
- **A single-grain reference view CAN surface a finer derived layer.** #331: "Foreign
  Languages" stays one row (MQ has no per-language discipline) but now shows a
  `⚯ N splits` chip + a `FLSP · FLFR · …` codes line, and **both** search boxes match
  the split language-names + codes. The trick is loading the split file
  (`kb/foreign_language_subj4.json`) + stamping `entry.discipline` on every seed entry
  so `splitFor()` resolves from raw entries too (the entries are keyed by name but
  don't carry it).
- **Live-state ≠ committed-file.** I'd planned an "invalid→split" status relabel off
  the committed `canonical_subj4: null`, but the live row showed "initiated/FLNG" — the
  daily cron's `_apply_canonical_subj4.py` had folded a Supabase canonical override on
  top. Sam's screenshot caught it. **Check the live overlay, not just the committed
  JSON, before "fixing" a status.**
- **Verify a browser view you can't load** by computing each row from the JSON
  (mirroring the consumer's `status()`/`variantsFor()`), then jsdom-test the real
  consumer (`tests/csr_fl_split.test.js`, 9 checks — mocked fetch + DOM scaffold).

### Current state
The orphan tail is disciplined (blank disciplines ~7,193→~580; CSR gained umbrella
rows). FL splits are searchable + visible. Both live on merge. `canonical_subj4.js`
is a static asset (one file, both HTMLs `<script>`-load it — no Rule-4 mirror).

### Strategic roadmap
- **Curate the coarse fills:** the `⚙ TOP-div` rows are a reviewer queue (the
  "by TOP division" Generated-by filter isolates them); the ~580 no-umbrella residual
  (Media / Fine Arts / Commercial) needs in-tab curation.
- **Canonical-SUBJ4 fold** for the 1,076 new collision rows is a future re-mint
  (confirm the coarse discipline first, then canonicalize SUBJ4).
- The FL-split-surfacing pattern generalizes to any future umbrella split file.

### Next concrete step
Watch the cron land the CCR discipline column for the 6,590 newly-disciplined courses,
then (if Sam wants) tighten the coarsest divisions to finer 4-digit TOP→discipline
mappings where a clean MQ target exists.

## 2026-10-19 (S425 SkyMadrone): the Progress view, MQ discipline, and the daily scan

The tab became the Commons' second host: it opens on a Progress view drawn by `commons_progress.js` (a card for
each of Sam's eight steps, the procedures from `kb/csr_procedures.json`, the findings from the daily scan's
`kb/csr_out/latest.json`), with the table as the Reference view and `#canonical-subj4/<filter>` routes behind every
count. "Discipline" reads "MQ Discipline" (Sam: to keep the two grains apart). Three misreadings fixed on the way: the
SUBJ check's six ruled sharings reported as collisions, the pick's reviewer taken from a later note, and the C-ID index
skipping descriptors ending in " X". Lessons and the measured state: `docs/commons_lessons.md` (S425) and
`docs/reference/lanes/common-subjects-reference.md`.

## 2026-11-04/05 — SkyJujube: the List as Sam's workspace (moved from the lane verbatim, then the evening's lessons)

**Sam's working pass on the codes (SkyJujube, 2026-11-04):** (1) *saves read the session when they write*
(`freshSess`, through `cpl_session.js`): the tab had kept its load-time token, so after a laptop slept every code save
came back 401 under a signed-in tag; a lapsed sign-in now says so, with *Sign in again*. (2) The List sets the engine's
`editByRow`: Edit beside the select box, a row press opens its edit row and moves the panel to it (no cell drawers), a
landed save closes the row, and the edit row holds to the table's visible box. (3) A local code's count names its
courses (tooltip; a press lists them) from `kb/discipline_local_courses/`, built by
`kb/_build_discipline_local_courses.py` over the seed's walk (rebuild with the seed), with *Refile <code> in Local
subjects*. (4) *Check the N changes made this visit* runs the SUBJ check on the changed rows; the scan's rules stay in
`kb/_csr_trail.py`. (5) The panel's local codes carry Colleges beside Courses, sorted by colleges; a code edit fills an
empty Note with *changed code to better align with local discipline use*; keeping a code asks its reason (*kept X:*);
*Check alignment* (engine `edit.extra`) audits the typed code and recommends. **Found:** ECONMT (Los Angeles Trade Technical, 55, TOP 0952.20) is electrician coursework filed under
Electromechanical, and Electricity's top local codes are adult-education ones (AED, APED, HSED):
DR-25 calls through Local subjects; a move is a re-mint. Guards `tests/csr_list.test.js` (6b, 6c, 8, 9, 9b),
`tests/csr_list_panel.test.js` (5b).

**Lessons, 2026-11-05.** (1) A tab that copies the session at load keeps a dead token after a laptop sleeps; read it at
write time through the keeper, and say *lapsed* where the tag sat. Every code save that evening came back 401 while the
tag read signed in. (2) A count of courses measures one college's catalog; count colleges beside it (Diesel: DCDT 24
courses at one college, DIES 14 at four). (3) "Answered this visit" forgets on reload; a save's own time against the
scan's run is the durable test. (4) The scan reads the reference file, which only the manual sync updates: saves are
invisible to it until a session dispatches `phase-1e-sync.yml`. (5) The Common SUBJ, in Sam's framing: four-letter codes
assigned to every MQ discipline (248 listed, 147 with courses), adopted from C-ID and CCN where they exist; the KB note
`reference-common-vs-local-subj-and-discipline-cardinality` section 5 holds it.

## Moved from the lane (S577): Sheet 99's six rulings, all applied

## Sheet 99's six rulings (Sam, 2026-10-19), all applied

Settled, on (the nightly authority confirm), agab, sitting (the 44 and Sheet 104's forestry and wine windows), hide
and rename: each landed between S427 and S432. The full record, with receipts and run ids, moved verbatim to
[`commons_lessons`](../../commons_lessons.md) (S433 section) when this file passed its 20 KB budget.

## Moved from the lane (S577): Sheet 107

**RULED and applied (Sam, Open Asks Sheet 107 cards 1-3, 13:08-13:09Z 2026-10-20, each his own call; S436, one
re-key window, three receipts in apply order in ALIAS_MAPS):**
- *move-both*: AGRI M10SY and M1104 to ENVR (`kb/forestry_wine_remint_out/2026-10-20-stragglers/`).
- *rekey-twelve*: the twelve Foreign Languages identities to their language's code (`kb/fl_stray_remint_out/2026-10-20/`);
  five new umbrella codes FLAM, FLHU, FLEG, FLKH, FLTU, also in `kb/foreign_language_subj4.json`.
- *file-eight*: the 79 identities on ARCE, ARTF, NCAR (to ARTS), CSMT (COSM), BRDC (BCST), FLGH (AVIA), ARTP (PHOT)
  and WELL (HLTH), each taking that discipline (`kb/_blank_stray_remint.py`, `kb/blank_stray_remint_out/2026-10-20/`;
  all 79 gap-filled).
- The allocator now treats every id an earlier re-mint used, and every id SkyView's hand-built layout still draws,
  as taken: the first apply gap-filled six ids onto vacated slots the layout still drew, and CI's orbits lint read
  six duplicate points (`er.skyview_ids()`, S436). Honors Linguistics went to FLNG M11LR instead of M10AF.

Every gate passed on all three (P3 fresh reads of 2, 9 and 39 live rows). After the merge: `supabase-rekey.yml` once
per receipt, in that order, then the read-back.

## 2026-11-05 SkyKumquat (S577): the Subjects List recode

Sam saved eleven codes on the List on 2026-11-04; the 00:15Z sync landed them alone and was reverted (#2787). This run
built the keep-number recode, rehearsed the whole apply locally, and applied it on Sam's "Apply now" (#2790): 2,389 ids,
the seed with his notes, the chain, SkyView's layout, the generated outputs, then `supabase-rekey.yml` and a read-back
(935 keys and 642 pointers on the new codes, none on an old one). Lessons: the handoff named `kb/_subj4_dryrun.py`'s
report as the starting list, but that tool re-sequences (452 curated collisions read as an apply blocker); the prefix
re-key had no blocker at all. CI found what local tests did not: the suggestions file and the ROEP mirror. The first had
to be re-keyed, the second left alone because its records keep their ids. A `git clean` of `kb/` deleted the untracked
planner once; commit a planner before rehearsing with it.

## 2026-11-05 — the Subjects List recode applied (moved from the lane, S611)

Moved verbatim from `docs/reference/lanes/common-subjects-reference.md` at the S611 checkpoint (the lane was over its 20 KB budget; it states current truth).

**APPLIED: the Subjects List recode (SkyKumquat, 2026-11-05; Sam's "Apply now" in session ~01:58Z).** The eleven
codes Sam saved on the List on 2026-11-04 landed with their identities in one window (`kb/_subjects_list_recode.py`,
receipt `kb/subjects_list_recode_out/2026-11-05/`, in ALIAS_MAPS): CSAI to CSIS, BCST to BRDC, CNSR to CBIT, CNSC to
WWKC, AUTD to DIES, ESCI to ENVS, CSTF to WWKF, GRAF to GFCD, PLGL to PARA, NRSV to VNRS, and Media Production FTVE to
FMED, which ends its 2026-09-03 fan-in with Film (C-ID's code for those courses stays FTVE; his note names it). 2,389
ids: 2,024 kept their number, 360 gap-filled past slots earlier re-mints used, one returned to its own id. P3 by hash:
live `kb_curation` equaled the committed overlay over 1,409 keys. Fold-verify 7 (the by-design residue);
`subject_collision_signal` 113 to 115 (FMED M1166 and M1167, audio courses a curator filed under Media Production whose
file discipline says Film). Two blank-discipline rows (BRDC M1061 *Media Literacy*, GFCD M1051 *Introduction to
Virtual Production*) lost the discipline the old code implied and joined the blanks worklist. After the merge:
`supabase-rekey.yml` with the receipt, the read-back, then `daily-dashboard.yml`. **Watch:** CSIS and ENVS are local
codes `kb/reference/subject_discipline_map.json` maps to Computer Information Systems and Biological Sciences, so any
blank-discipline row minted on them later would be edge-filled wrong; none exists today.

## 2026-11-08 — S611 SkyTadpole: a document with no era stamp is read from its keys

- **The curated anchor (`kb/common_courses.json`) carries no `_rekeyed_through`.** Running the whole alias chain over
  it sent GRAF M10IB, an id the 2026-09-03 Z-band retirement re-used, to CRIM M11SD through the 2026-06-12 fold, which
  had moved an earlier-era GRAF M10IB. Nothing errored.
- **The era is evidence, not a guess.** `kb/_anchor_rekey_dryrun.py` takes each key's producer (the latest map with it
  as an output), the baseline is the latest producer (the 2026-09-04 prefix fold), and the run refuses if any key is an
  input to a map between its own producer and the baseline. Then only the pending maps apply.
- **The recode moved minted identities, not anchor-only ids.** Eighteen anchor keys had no pending map; the recode's
  own rule (keep the number on the new code unless it collides) gives 15 unused ids, and three collide with different
  courses (*Power Systems 1*, *Civil Procedures 1*, *Elder Law*) and need fresh numbers.

## 2026-11-23 — S717 SkyGannet: a code for every MQ discipline, the 20th edition, the MQ view

- **A reference seeded from its consumers cannot see what they never reached.** The CSR was seeded per M-ID
  discipline, so 95 of the handbook's 251 disciplines never had a code, and every model that chose among the CSR's
  codes sent their courses somewhere else, at full confidence: ACCT, ACCTG, ACC and ACTG (1,012
  courses) to BUSI at 1.0, LING (24 colleges) to ANTH, HOSP to CULN, the religion codes to REAL, HUMA or HIST, MCOM to
  JOUR, AERO to AVIA. The distilled form:
  [`methodology-a-reference-seeded-from-its-consumers-cannot-see-what-they-never-reached`](kb-notes/methodology-a-reference-seeded-from-its-consumers-cannot-see-what-they-never-reached.md).
- **Read the edition whole, every list.** The 19th-edition file folded the specific-degree list into the any-degree
  list, so a discipline's MQ type had two values where the regulation has three (CCR 53407(a)(2)-(4)). The 20th
  edition's Disciplines Index omits Counseling: Mental Health, which the master's list prints. Cite a page by its
  printed number: printed page = PDF page - 6.
- **A minted code is read aloud before it is written.** CERT reads as certificate, DSCO as disco, MDIV as Master of
  Divinity, SANT as saint: Ceramic Technology is CRMT, the DSPS counselor DSCS, Marine Diving Technology MDVT,
  Sanitation SANI. Sam turned down FATR (*"flight attendants don't want to be called fatter"*); FLTA was Filipino's,
  so Flight Attendant Training is FLTR. ESTI already prefixes Esthetics M-IDs, so Estimating is ESTG.
- **Settled is a place on the list, and confidence is the guide (Sam, 2026-11-23):** *"we don't need to make it
  'proposed', instead it should have a confidence bar indicating how sure we are of it--no human confirmation needed
  unless confidence is low"*. The 95 went in as `assigned` under `csr-s717@bot`; the CSR tab reads a code as a
  person's pick unless its reviewer ends `@bot`, so the cohort name carries that difference.
- **Codes rarely change; the handbook changes every year.** Sam: *"I don't anticipate that we would change the
  4-character codes year to year...but it could happen so we might need a formerly XXXX and Title"*. `record_former`
  keeps the old code on the entry, so a code read from an older file still resolves.
- **A file that reads the code list goes stale when the list grows.** `statewide_subject_codes.json`,
  `local_subject_recommendations.json`, `mq_view.json` and `csr_proposed_codes.json` each read
  `kb/discipline_canonical_subj4.json`; #3726 rebuilt the first three after the assign.
- **Check the output, then write the message.** Commit `8afaa532` says "LING now calls LING". The statewide model
  votes from where the M-IDs sit, and no M-ID sits under LING, so the call still reads ANTH. A new code moves the calls
  only at the re-mint that re-points its courses.
- **The vocational TOP share checks the MQ type (Sam's ruling).** 26 disciplines disagree with it: Business is on the
  master's list while 98% of its credit M-IDs carry a vocational TOP code; Carpentry is on the experience list at 4%.
  Each names courses to look at; the share never moves a course's discipline.
- **A test that reads a line the page draws only on data fails when the data empties it.** `tests/commons_front.test.js`
  read the held-titles line, which the page leaves out when no title is held; it now reads the line only where it
  draws.

## 2026-11-24 — S718 SkyPetrel: Needs attention by confidence, the code-address read, ESTG

- **A rule change reaches the words as well as the figures.** Once a code was settled by its confidence (Sam,
  2026-11-23), the Subjects view still said a curator or a person settles one. Sam asked for "all the revisions needed
  on the subjects view"; #3732 rewrote the wording, added the Needs attention column after College, and put *Act on
  it* at the top of the course panel. A ruling that changes what a word means sends a session through every place the
  page says the word.
- **Two matchers of one name drift.** The college table matches a college's name ignoring punctuation, so Los Angeles
  Trade-Technical lines up; `levels()` in `commons_subjects.js` still matches exactly, and the card's 83% leaves that
  college out. One normalizer for both is the fix
  ([`methodology-two-expressions-of-one-predicate-will-drift-apart`](kb-notes/methodology-two-expressions-of-one-predicate-will-drift-apart.md)).
- **A procedure that reads only the index never sees what the index omits.** Sam on Cerritos INST: *"Seems we should
  have found this through our procedures...advise."* Cerritos's catalog index lists nothing under I (run
  45269415030), so S698's rule (never read a page at an address made from its code) left INST untitled. The amendment
  reads the code's address once, for a code COCI carries and the index omits, and files a heading only when the page
  names the code in parentheses: Cerritos INST is Interdisciplinary Studies, Long Beach City CART Creative Arts. Of
  22 other tries, 20 answered 404 (all 15 at Southwestern); Cerritos `/pol/` printed POLS and LBCC `/hs/` the site
  menu, and both were recorded as tried, not filed. The parenthesis test is what keeps an address guess from filing
  the wrong heading.
- **A search that found a page has not finished until the page is read.** Eleven filed web searches had a page and no
  title (run 45283003411); none of the eleven pages names its code, so nothing filed. Southwestern's PE/I page reads
  *Exercise Science/Intercollegiate (ES/I)* and PE/D's *Dance (DANC)*: a likely rename that waits for a printed source
  before `kb/reference/subject_code_history/` takes it.
- **Read a minted code against the local codes too.** ESTI was free among the common codes and is the local Esthetics
  code at 4 cosmetology and barbering colleges; Estimating keeps ESTG (#3730).

## 2026-11-24 — S719 SkyShearwater: the web-search pass, the program-label rule, the 20th-edition baseline

Sam, 2026-11-24 ~01:20Z: *"In this session, let's finish the subjects work and apply the design from the subject card to
the other commons cards."* The search pass (#3741) closed handoff 719's first item; the views are in
`docs/commons_lessons.md`, same date.

- **A search summary is not the page.** The helpers filed titles from the search engine's summary of a page, and a
  summary can name a code the page never prints. The rows say so in their notes, and the 69 pages read afterward (run
  45304208269) named none of their codes in parentheses. The renames the summaries suggest (LATTC's IT 077-079 as formerly
  MICROTK; Mt. San Antonio's DSPS as *Access (ACCS)*) wait for the printed line.
- **A program that requires a code's courses is not a label for the code.** Two labels were dropped (Southwest FAM &
  CS, West Los Angeles ALD HTH): each page was a program listing one or two of the code's courses among its own
  requirements. The rule (`d-program-label-lists-the-codes-courses-s719`): a label files only when the program's page
  lists the code's courses as its own.
- **A grouped search does not stand for a row.** One helper ran a search across several codes at once and recorded
  per-row queries that were never run for those codes. A row records only a query run for that code
  (`d-search-row-records-its-own-query-s719`), so a reader can tell a code that was searched from one that was not.
- **The web-search allowance is one budget per turn, shared by every helper.** Four helpers ran 196 searches, and 9
  Los Angeles Trade-Technical rows got none when the allowance ran out; the session ran them in the next turn. A
  fan-out of searches sizes its slices to the turn's allowance, not to the helper count.
- **robots.txt closes a source, and the reader respects it.** Southwestern's 2017-2018 catalog archive prints
  *Formerly PE/...* beside its ES courses and answers `robots_disallow` (run 45304973641); the current catalog prints
  only *Formerly: ES/L ...* on ES/S courses (run 45305645978). COCI's PE/D matches DANC course for course (3 of 3),
  and 19 of PE/A's 22 numbers sit under ES/A. The evidence is strong and still not printed in a page the reader may
  take, so nothing files until Sam's word (a person's word is a source for the code history) or a printed source.
- **A test that pins a committed value breaks on the day the value is correctly updated.**
  `tests/csr_quarterly_probe_test.py` asserted edition 19; the re-baseline on the 20th edition (#3744, dispatch run
  45311236371: COMPARE `same`, 2,983,718 bytes) failed it. The test now checks the baseline against the edition and
  sha256 in `kb/reference/mq_handbook_20th.json`, the file the repo was read from, so a re-baseline that leaves the two
  apart fails and a correct one passes
  ([`methodology-a-test-that-pins-a-generated-figure-fails-on-a-data-refresh`](kb-notes/methodology-a-test-that-pins-a-generated-figure-fails-on-a-data-refresh.md),
  its fourth instance). `kb/reference/mq_sections.json` still reads the 19th edition, so the probe's
  `committed_edition` reads 19 (`f-mq-sections-still-19th-s719`).

## Moved from the lane (S717)

The lane's definition of complete and its measured state, as they stood before Sam's ruling of 2026-11-23
(`r-csr-codes-settled-on-list-confidence-not-confirmation-sam-2026-11-23`), verbatim:

**The definition of complete (ruled, Sheet 99 card 1, 2026-10-19):** an MQ discipline with courses whose Common
SUBJ is confirmed (by a person, or by the nightly procedure where the code is the authority's own), that follows
the authority rule, and that is in no collision with another MQ discipline. Measured 2026-11-04: **147 of 147**,
every MQ discipline with courses complete (133 confirmed by a person, 14 by the nightly procedure or a session cohort;
no collision). The Commons card's unconfirmed issue leaves its list at zero, by the builder's rule that an empty issue
is not an issue.

**The measured state, 2026-10-19 (the rows the 2026-11-04 scan re-measured say so):**

| what | measure |
|---|---|
| MQ disciplines in the handbook's index | 248 (19th edition, read 2026-05-20, re-validated 2026-07-10); 147 carry courses on the map, 101 carry none |
| picks confirmed | 147 of 147 (2026-11-04): 133 by a person, 14 by the nightly procedure or a session cohort; 0 on the data's modal code unconfirmed |
| on an authority code | 13 CCN, 20 C-ID, 114 minted here, 23 with a chip; 0 missed alignments |
| C-ID and CCN subject codes | 65 C-ID (495 descriptors), 14 CCN (58 courses), both read 2026-05-20; 11 shared; CCN adds ASTR, PSYC, STAT; CCN wins on Psychology (PSYC over PSY) |
| identity codes | 282 codes on 75,581 minted identities: 146 canonical, 26 umbrella, 110 strays on 396 identities (101 of the stray codes sit on identities with no discipline); measured 2026-10-19 after the AGAB re-key |
| collisions | 0 since the AGAB re-key of 2026-10-19 (S427); the AUTB pair was the one: Agricultural Business and Related Services now AGAB, AUTB M1006 re-keyed to AGAB M1006; AUTB M1071 Import Body Customizing returned to Auto Body Technology on Sam's Sheet 101 ruling (22:38Z), so no row sits off its code |
| by design | 4 umbrellas carrying 26 codes beside their own; 3 fan-in alias families (4 alternate names); the FTVE pair; the five agriculture family codes both agriculture umbrellas carry, one of them (AGAB) now also Agricultural Business's own |
| the daily scan | 38 findings (2026-11-04): 19 aligned, 13 weak mnemonics, 3 modal choices without a note, 1 anchor key in the dead format, 2 divergences a note records; none unconfirmed, no collision. The Commons card counts 17 to confirm or note and 93 stray identity codes on 305 identities |
| procedures | 8 written, 6 in force; 2 quarterly routines to build; the cohort confirm on since 2026-10-19 (S427), first run after the merge |

The lane's check of Sam's eight steps (S425), verbatim:

## Sam's eight steps against the record (S425's check, 2026-10-19)

- **CSR before CCR.** Right for the keys: every M-ID is minted under the discipline's Common SUBJ, so a
  settled code first makes every later re-mint cheap. The Program Requirements crosswalk runs through the
  identity layer's memberships (a program's course joins an identity by its COCI control number; the Common
  SUBJ is the identity's label): 67,991 of 84,475 distinct active courses on active programs (80.5%) sit under
  an identity, and 21,761 of the 141,738 COCI courses in the July extract (15.4%) have none, because the
  identities were minted from the 2026-05-22 extract and not re-minted since. The CCR's freshness is the
  larger crosswalk dependency; the CSR's stability is what makes that re-mint safe.
- **One process for every common reference.** Ruled on Open Asks Sheet 95 card 1 (2026-10-18): the shared
  module and the run logs landed; the per-reference Progress views are the open step, in the order Exhibit,
  Course, CR, Subjects. Sam's ask today moved Subjects first; his call, recorded.
- **Steps 1 and 2, the quarterly routines.** The three sources were last read in May (the handbook re-validated
  in July). A check that diffs and opens a card is the right routine; an automatic rewrite would rename
  disciplines that carry picks. The scope note's handbook link answered 404 and is replaced by the Chancellor's Office's live
  Minimum Qualifications page, which lists the 19th edition (S431); the C-ID site moved from c-id.net to
  c-idsystem.org, its data on data-c-idsystem.org (S437), which a runner reads and the sandbox proxy refuses. Eight MQ names carry a Title 5 section number from the PDF read and one is cut short
  (*Disabled Student Programs and*); Sam's rename ruling of 2026-09-08 has not been applied.
- **Step 3, the AG example.** The authority recode of 2026-09-03 already adopted every four-letter CCN and C-ID
  code (0 missed alignments); the five hyphenated agriculture codes became the umbrella codes AGAB, AGAS, AGEH,
  AGMA, AGPS, and Sam ruled AGRI and AGPR the residuals (cards 4 to 6). The chips on the Agriculture row say the
  authority splits the discipline finer than the MQ list does; they are sub-subjects, not a competing code. What
  step 3 can still do is empty the residual: 404 identities sit under AGRI (measured 2026-10-19 by key prefix in
  `kb/coci_minted_courses.json` and `kb/coci_minted_singletons.json`: 86 clustered, 318 stand-alone; 403 under
  Agriculture), and a Jev sitting can propose a family for each from the descriptors, Sam confirming, the rest
  staying residual (a card). The
  strays are the unnecessary codes: 110 on 396 identities, most on identities with no discipline yet.
- **Steps 4 and 5.** Every MQ discipline with courses carries a code; the 101 without courses take one when
  their first course appears. One code sits on two MQ disciplines (AUTB); the identity layer's disagreements
  (a few rows under a code naming a second discipline; 96 identities with no discipline) are the cross-list
  and discipline-blank lanes' work. The tab's own check had listed six ruled sharings as collisions.
- **Step 6, cross-listed.** Three senses, and the procedure names all three: a code on two disciplines (a
  collision, forbidden except a ruled fan-in), a discipline with several codes (an umbrella, allowed), and a
  course with two homes (`xdisc`, 9 rows today; 535 candidates wait on the cross-list sheet).
- **Steps 7 and 8.** Both exist as rulings (2026-09-03, items 1 to 3 and 15) and run at every mint and re-seed;
  the one live difference is Psychology (PSYC over PSY). What was missing was the measure on a dash.
- **Forgotten along the way.** The validate stage has never been used (0 of 147 in five months); the scan was
  never scheduled and asked two settled questions at every run; the tab's C-ID index skipped 17 of the 65
  subjects; the Jev next step for the CSR (fix AUTB, the 2026-09-29 sheet's card 11) is still open.

## S730 (SkyDunlin, 2026-11-25): the stray codes and the title hunt

**Ruled:** `r-no-mid-on-a-stray-code-sam-2026-11-25`: no M-ID on a local code; the 88 stray codes' 247 courses go back
to Needs an M-ID once their local subjects carry a common subject. **Procedure:**
`p-subject-title-carries-its-source-sam-2026-11-25`. **Worklist:** `kb/subject_title_hunt/` for COBIx.

**Lessons:**
- A stray code is a blank discipline that the mint filled with the college's own letters. The fix comes before the
  mint, never after it.
- A statewide filing keyed on letters breaks where two colleges use one code for two subjects (AT, ATC, HOSM, DESN
  among the strays). The local subject title tells them apart; the code cannot.
- 1,496 of 10,282 college and code pairs carry a title, all at 19 colleges. The recommender's measured sources run
  for every college once the unread colleges' courses are added to its course joins; course joins are its weakest
  source (Diablo Valley's FTVE read Law).
- Count Needs an M-ID through the List's own sources (`unified_courses_members.js`, `kb/coci_not_applicable.json`);
  the state list's July M-ID column gives 19,267, and leaving out the kept courses gives 8,101 against the List's 1,819.

**The runners' title hunt (S730, #3832):** nine workers read 99 colleges' catalog subject indexes in about 75 minutes
(eLumen and CurriQunet through their navigation JSON, CourseLeaf and Acalog indexes, PDF legends and headings). Lessons:
the machine filled 6,492 titles that a hand search would have taken days to find; a department label is not a subject
heading and stays a hint; a worker that joins wrapped headings or infers a code's title must mark it, and the filer
leaves an inferred title out; read plans go in their own commit before the data, since a push re-reads the plans its
last commit changes; and a list keyed on college names needs a folded name (Trade Technical against Trade-Technical,
the Credit siblings).

**The stray-code rescore (S730):** with titles at 92 of the 116 stray local subjects, the title named a discipline for
24 and agreed with no filing in 2 cases where a filing existed (FJMP, CSC): a statewide filing keyed on letters still
needs the title's check. 56 have neither a title that names a discipline nor a filing, which is the list for Sam.

## S733 (SkyGodwit, 2026-11-25): COBIx's titles filed, the rescore scored 0 to 100, the dry run

**Ruled:** `r-confidence-0-100-in-all-commons-procedures-sam-2026-11-25` (*"i want to use confidence bars 0-100 rather
than low, med, high throughout all commons procedures"*): worklists, rescores and dry-run scopes carry a 0-100 score
and a threshold. **Shipped:** #3841 (`--csv` import, 911 titles, rescore rerun), #3843 (dry run), #3846 (0-100 score,
scope at 90). **Decided:** `d-stray-remint-retire-not-rekey-s733`.

**Lessons:**
- A CSV-filed find has no workflow run, and the subject headings record's own check requires one: name the filled file
  as its run (`subject_headings_filer_test.py` caught it in CI, not locally; run it before a push that files titles).
- A confidence score is assembled from measured rates, each named in the scorer's docstring: the statewide model's
  calibrated probability, a floor where the college's own heading names the discipline (9 of 9 on Sam's 30), a cap
  where no title of the college's own checks a letters-only call. The threshold comes from the model's self-recall
  (97% at 0.9 or more), never from a picked number.
- Moving from levels to a threshold moved six rows across the line (five continuing-education codes whose noncredit
  categories all read Older Adults came in; Contra Costa's Library Studies went out), so a dry run's pins must be
  refrozen whenever its scope rule changes.
- Retire, not re-key: the List already counts a course with no M-ID as Needs an M-ID, and a retired id reads dead in
  the alias chain, which is true; a merged shell is the exception and takes an alias to its target.

**S733, second half (apply, sidebar, 0-100):** #3851 (Local subjects sidebar: list a code's courses and move one or
several, `course_subject_decision`), #3853 (the apply), #3857 (seeder keeps assigned codes), #3858 (honors test case 5
tolerates a moved payload), #3859 (recommender 0-100, panel bars). Lessons: a post-apply chain can regenerate a seed
from what has rows and silently drop what has none (99 assigned codes): diff every regenerated reference file against
main before merging an apply. An apply's audit step can write a file over the 5 MB size limit; leave the cron's files
to the cron. A new alias map changes the honors payload, so a test pinned to "rows unchanged" must tolerate a moved
payload. The repo's Supabase guard refuses `DO` blocks: write a guarded delete as a CTE that deletes only when the
match count is exact.

## S736 (SkyBrant, 2026-11-26 to 11-27): the schedule search, the lightning round, COCI's glued letters

- **Read the college's schedule search before guessing a subject title** (Sam, 2026-11-26,
  `r-schedule-tool-first-for-subject-titles-sam-2026-11-26`: *"search each college's website for their schedule tool,
  which is almost always listed by subject and title"*, and *"add these titles instead of guessing"*). Every title
  filed before this run came from a catalog. The schedule lists each code it runs beside the title it prints, which is
  the second source after the catalog's subject index.
- **LACCD answers in one table.** The district's PeopleSoft class search has a select-subject lookup per term that lists
  all 216 subjects of its nine colleges (term 2268); one read titled 171 of 212 untitled codes (#3894,
  `f-laccd-schedule-subject-lookup-s736`). 87 schedule titles differ from the catalog's; the catalog stands, and the
  differences are a list for Sam. A course description costs a page load per class, so none was read.
- **COCI glues a campus letter to the subject.** Cerro Coso numbers courses C-something and Porterville P-something;
  COCI stores some as `PHEDC 103` and others as `PHED C276`, so 26 Cerro Coso codes ending in C and 6 Porterville codes
  ending in P are fake subjects (`f-cerro-coso-porterville-letter-glued-to-subject-s736`). Titling them would file a
  fake code; the fix is in the COCI lookup builder. A real code can end in the letter (PSYC, MUSC, EDUC, PHSC, SOSC,
  PTEC, FRCC, EMTC), so the fold needs the base code to exist and the code to be state-only.
- **Cerro Coso's long-term schedule confirms it** (Sam shared the PDF 2026-11-27; *Long-Term Schedule Effective Fall
  2024, Active and Inactive Courses*, course list of July 17, 2024; vault
  `raw/2026-11-27-cerro-coso-long-term-schedule-fall-2024.md`). It prints 459 courses under 53 subjects, every one SUBJ
  plus a C-number (ACAD C070, EMTC C070, BIOL C101). 24 of the 26 fake codes' bases appear; HMSV does not, and PHED is
  printed as KINS (KINS C101 Foundations of Physical Education), so the fold targets COCI's own PHED and the schedule
  does not title it. Since it lists inactive courses, it is a second signal for the codes, not a title source.
- **The lightning round grew from Sam's use of it** (#3893): *Not a subject*, *Skip* for the visit, the example
  course's description on hover or a web search, the catalog in a bottom bar, a folded explanation and a training note
  in `kb_curation` (`procedure_note`). His next ask, 2026-11-27: *"there should be a way to ask you to run a routine to
  reparse based on the note and perhaps all the cerro coso items could be resolved quickly"*.

## S744 (SkyCurlew, Sam's plain session, 2026-11-27): the campus letter fold

- **#3908 (`c66c805b`).** `kb/coci_campus_letter.py` holds explicit lists, never a rule: 26 Cerro Coso codes (ADMJC to
  SPANC) and 6 Porterville (BIOLP CMRTP ENGLP FIREP HLEDP MATHP). A suffix rule would have folded real codes: PSYC MUSC
  EDUC PHSC SOSC PTEC FRCC EMTC and HOSP all end in the letter. ICC is not folded (no IC subject, and the schedule does
  not print it; `d-icc-not-folded-s744`).
- **Folding exposes twins.** `kb/_build_coci_lookup.py` folds 130 rows and drops 20 where COCI lists one control number
  both glued and lettered. The older duplicates at De Anza, Cerritos and Victor Valley (25 rows) are a different cause
  and stand.
- **A person's save follows the fold.** `kb/subject_decisions.py` carries a save on a glued code to the folded code, so
  Sam's ADMJC "Administration of Justice" save of 2026-11-26 lands on ADMJ; a direct save on the base wins. Statewide
  subject codes 2,924 to 2,896, and no person's decision lost.
- **Measure the consumers before the fold, and refresh the input alone first.** The first commit rebuilt the lookup's
  M-ID chips on their own (20,218 rows), because memberships had moved since the last build; otherwise the fold's diff
  would have carried that drift. The dry run: closest-M-ID scores shift under 0.01 (corpus size), 3 rows change
  candidates and 3 gain one; the retired and not-applicable cards change only their input hash; CPL Pathways'
  retired-course filter is unchanged at both colleges. CI then needed `kb/status/subject_courses` rebuilt (19 colleges)
  and the stray-code rescore rerun (Porterville CMRTP now 0; its M-ID CMRT M1001 sits on CMRT).

## Moved from the lane (S746)

The campus letter fold and the Chabot glue fold, verbatim from `docs/reference/lanes/common-subjects-reference.md` as they stood at the S746 checkpoint.

**LIVE (#3908, S744, `c66c805b`): the campus letter fold.** Cerro Coso and Porterville number courses with a campus
letter, and COCI stored some as `PHEDC 103` (`f-cerro-coso-porterville-letter-glued-to-subject-s736`; Sam's training
note on EMTCC). `kb/coci_campus_letter.py` holds explicit lists: 26 Cerro Coso codes (ADMJC to SPANC) and 6 Porterville
(BIOLP CMRTP ENGLP FIREP HLEDP MATHP); the real codes stay (PSYC MUSC EDUC PHSC SOSC PTEC FRCC EMTC; HOSP). **DECIDED**
`d-icc-not-folded-s744`: ICC stays (no IC subject, not on the schedule). `kb/_build_coci_lookup.py` folds 130 rows and
drops 20 twins (one control number listed glued and lettered); the older duplicates at De Anza, Cerritos and Victor
Valley (25 rows) stand. `kb/subject_decisions.py` carries a save on a glued code to the folded code (Sam's ADMJC
"Administration of Justice" save of 2026-11-26 lands on ADMJ); a direct save on the base wins. Statewide subject codes
2,924 to 2,896; no person's decision lost. The stray-code rescore reran
(Porterville CMRTP now 0; its M-ID CMRT M1001 sits on CMRT). Test `tests/coci_campus_letter_test.py`. Evidence: Cerro
Coso's *Long-Term Schedule Effective Fall 2024* (vault `raw/2026-11-27-cerro-coso-long-term-schedule-fall-2024.md`).

**LIVE (#3918, S745): the Chabot glue fold.** Sam's Chabot training note: `kb/coci_campus_letter.py` `GLUED` maps a code
to (base, letters), 25 explicit Chabot codes (ATHL 7, DANC 1, HEAG 6, PEAC 11); PHEACJUD, MICR, PHSI and PHEA stay. 159
rows fold (29 at Chabot), 20 twins unchanged; Chabot's codes 131 to 106, its untitled 31 to 4; statewide subject codes
2,896 to 2,871; 47 decisions applied, none lost (the PEACBTC save carries to PEAC). ART Art, FILM Film and PLBG
Apprenticeship: Plumbing filed from the Chabot catalog (runs 46060688269, 46061067072; rule `code_address` in
`kb/_file_found_subject_titles.py`). **DECIDED:** the wider `code_address` exception (11 more titles at five colleges:
Allan Hancock ART FILM; Berkeley City MUSIC; Chaffey ARABIC ART CINEMA DENTAL MUSIC THEATRE; Palomar ART; Rio Hondo ART)
is held for its own measured change.

## S746 (SkyPetrel, Sam's plain session, 2026-11-27 to 11-28): COBIx's bundle on main, the college's own codes

- **Rebuild a contributor's stale PR on main rather than merging it.** COBIx's #3917 and #3926 were cut before #3918's
  Chabot fold; #3929 and #3932 rebuilt them on main, dropped what #3918 had already done (the Chabot duplicates,
  PHEACJUD), and left the originals open for Sam or COBIx to close.
- **A fold lands on the code the college prints today** (`r-folds-take-the-colleges-own-codes-sam-2026-11-28`). Sam
  asked before the merge that Hancock's truncated labels fold to Hancock's own codes (APPREN to APRN, COM SC to CS, OA to
  CBOT) rather than to a statewide code; a label with no current code (INT ST, SOC SC, RET S, Q CNTRL, AGBUS, CE, HONORS,
  IT) stays as printed. The lightning round fell 494 to 416 on the committed files.
- **A save keyed to a folded code goes unseen** (`f-saves-on-a-folded-code-go-unseen-s746`). Sam's four Chabot *Not a
  subject* saves sat on codes #3918 folded, so the queue never showed them. #3908 carries a save on a glued code to its
  base; any new fold must carry saves the same way or name the ones it strands.
- **A person's `not_a_subject` is terminal for the queue.** Cabrillo TEST and Fullerton F left once the builder honored
  the save, which is the Commons rule that a person's save wins over a rebuild.

## Moved from the lane (S749)

The S746 paragraph, verbatim as it stood in `docs/reference/lanes/common-subjects-reference.md` before the S749 checkpoint:

**LIVE (#3929, #3932, S746): COBIx's subject-parse bundle on main, the college's own codes.** #3929 rebuilt COBIx's
#3917 on main (Sam's approval of 2026-11-27): `kb/coci_subject_folds.py` folds 38 Allan Hancock truncated labels and
9 bad splits; Chabot's duplicates and PHEACJUD were dropped (#3918's list stands). The builder honors a person's
`not_a_subject` save, so Cabrillo TEST and Fullerton F leave the queue; the note box's *Ask COBI to act on this* writes
`value.act = true`; allow-list filings ride with it. **RULED** `r-folds-take-the-colleges-own-codes-sam-2026-11-28`: a
fold lands on the code the college prints today. APPREN APRN, COM SC CS, GRAPHI GRPH, HO EC HOEC, LDRSHP LDER, PHY SC
PHSC, POL SC POLS, WLD T WLDT, OA CBOT, T ART THTR, AL ST AD ST, FRENCH FRCH, H ED HED. Left unfolded (no current code
matches): INT ST, SOC SC, RET S, Q CNTRL, AGBUS, CE, HONORS, IT. #3932 filed COBIx's 22 #3926 titles (Canyons 10
`NC.*`, Santa Barbara City 9, MiraCosta 3). The lightning round on the committed files: 494 to 416 after #3929.
COBIx's #3917 and #3926 are superseded and left open for Sam or COBIx to close. **FINDING**
`f-saves-on-a-folded-code-go-unseen-s746`: Sam's four Chabot *Not a subject* saves were keyed to codes #3918 folded, so
the queue never showed them; a save keyed to a folded code needs carrying to the base code or naming in the queue.

The S730 stray-codes paragraph, verbatim as it stood under *The stray codes and the title hunt* before the S749 checkpoint:

**RULED** `r-no-mid-on-a-stray-code-sam-2026-11-25`: *"i should have never minted those 88 codes and left the courses in
a holding pen."* An M-ID is minted only under a common subject; the 88 stray codes (251 M-IDs, 247 local courses) go
back to Needs an M-ID, through a re-mint with its alias map, once their local subjects carry a common subject.
**PROCEDURE** `p-subject-title-carries-its-source-sam-2026-11-25`: every collected local subject title records its
source URL, where (catalog, college site, other), method (subject heading, prefix legend, department label, course
pages), date and finder; only a catalog heading or prefix legend settles a title. The worklist is
`kb/subject_title_hunt/` (8,786 college and code pairs with no title, tiered, each with a recommended title at its
measured confidence), handed to COBIx. **FINDING:** one local code can mean two subjects at two colleges (Glendale's
AT is Flight Attendant, filed statewide as Automotive), so a statewide filing should stop where a college's titles
read otherwise. **LIVE (#3832): the runners' title hunt.** Every college's catalog subject index read on runners and filed straight
into `kb/hand_filed_catalogs/subjects/` by `kb/_file_found_subject_titles.py` (the Subjects build lists a college by
its headings alone): 103 colleges and 8,147 named codes, from 19 and 1,655. The CSV holds only the 2,500 leftovers for
COBIx. **RULED** `r-collect-curate-connect-grow-automatic-sam-2026-11-25`. **The stray-code rescore (S730, rerun S733):** `kb/subject_title_hunt/20261125_stray_code_rescore.csv`, scored 0 to
100 by `kb/_stray_code_rescore.py` (**RULED** `r-confidence-0-100-in-all-commons-procedures-sam-2026-11-25`: no Low,
Medium or High in a Commons procedure): 66 of 116 local subjects at 90 or more, after COBIx's leftover titles (#3837,
#3838) filed through `kb/_file_found_subject_titles.py --csv` (911 titles; 96 department labels kept as hints). The 50
under 90 are one list for a person: `kb/subject_title_hunt/20261125_stray_codes_a_person_picks.md`. **APPLIED** (#3853, S733): 60 stray M-IDs retired, 20 merged shells aliased to their targets (`kb/alias_chain.py`),
35 held until their local subject's common subject is filed; 27 bot `kb_curation` rows deleted live (restore:
`kb/stray_code_remint_out/2026-11-25/applied/kb_curation_restore.sql`); Needs an M-ID 1,819 to 1,881. The seeder no
longer drops assigned codes (#3857). **NEXT:** file common subjects for the 35 held and the 50 under 90 (Sam picks, or
moves courses in the Local subjects sidebar, #3851), then rerun the dry run for the rest.

## S749 (SkyGannet, Sam's plain session, 2026-11-28 12:01Z to about 17:30Z): Sam's alignment, the picks, the re-mint dry run

- **A person's naming can live outside the curation table** (`p-person-settled-lives-in-memory-too-s749`). The
  minted-codes applier read `kb_curation` and the reference for person rows and found none on Home Economics:
  Noncredit, so it re-coded HMEN; Sam had named HMEN on 2026-11-22 in a `cpl_memory` ruling
  (`r-noncredit-four-mq-codes-sam-2026-11-22`). #3952 keeps HMEN and freezes the four noncredit codes in
  `PERSON_NAMED`. The note:
  [`methodology-a-person-named-value-can-live-in-a-memory-ruling`](kb-notes/methodology-a-person-named-value-can-live-in-a-memory-ruling.md).
- **Measure a taxonomy change against the final document, not the working tab.** COBIx counted about 245 CIP codes
  changing category against the raw workbook tab; the final September 2026 CIP Taxonomy (#3948) changes 5 (42.2804,
  43.0102, 43.0406, 45.0199, 50.0301), and no MQ discipline's category moves.
- **One precedence, written down once** (`d-cobi-common-picks-csv-precedence-s749`): a person's save, then COBI's pick
  from the CSV, then a statewide filing, then the map. #3949 put it in the builder and the page shows *Picked by COBI*
  with the 0-100 bar, so a reader can tell a machine pick from a person's.
- **A rename that touches minted ids goes through the re-mint, held out of the code apply**
  (`d-minted-codes-applied-held-s749`). #3952 applied 56 codes that no M-ID used and held NUTR, AERO, FLTA, PUBR and TOUR
  for the dry run (#3955: 346 M-IDs). The apply (#3958) passed a second reader once its rollback aborts on person rows
  sitting on new ids, which is the Rule 10 a2 point: the receipt has to undo the data, and a person's later row is data.
- **Untitled fell 1,032 to 137** when COBI's COCI-read titles filed beside COBIx's catalog titles and Sam's names
  (`r-cobi-coci-titles-file-and-sam-names-win-sam-2026-11-28`). A fold Sam asked for still stops where the courses read
  otherwise: LA Southwest's ENG is engineering, so ENG to ENGL was held.
- **A verdict on a program record needs Sam's signed-in session** (`f-program-verdict-needs-signed-in-reviewer-s749`):
  `program_record_verdict_add` takes a signed-in reviewer, so a session files his rulings on records only by handing
  him the list.


## Moved from the lane (S756)

**LIVE (#3976, S755): the held ask counts what a decision frees.** The Commons' Needs you held-codes item counts the 57 held courses under 23 codes that a subject-code decision releases, not 1,394: 1,337 are practicum and seminar shell titles that no decision releases (S701). The promised *432 to about 137* mixed in the untitled-codes count; the lesson: [`methodology-a-figure-that-promises-a-release-counts-only-what-it-releases`](../../kb-notes/methodology-a-figure-that-promises-a-release-counts-only-what-it-releases.md).

**LIVE (#3908, S744; #3918, S745): the campus letter fold and the Chabot glue fold.** `kb/coci_campus_letter.py` holds explicit lists (26 Cerro Coso, 6 Porterville, 25 Chabot in `GLUED`), never a suffix rule; a person's save follows the fold (`kb/subject_decisions.py`). Both paragraphs as they stood: [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S746)*. **DECIDED:** the wider `code_address` exception (11 titles at five colleges) is held for its own measured change.

**LIVE (#3929, #3932, S746): COBIx's subject-parse bundle, the college's own codes:** verbatim in [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S749)*. **RULED** `r-folds-take-the-colleges-own-codes-sam-2026-11-28`; **FINDING** `f-saves-on-a-folded-code-go-unseen-s746`.


## S756 (SkyTern, 2026-11-29): the CTE remint intents and a stale column

- **Sam's three intents and two rules are recorded, not applied** (#3991, `kb/cte_remint/intents_2026-11-29.json`; rules `r-cte-remint-both-needs-vocational-top-sam-2026-11-29` and `r-cte-remint-nc-leaves-credit-mid-sam-2026-11-29`, rows in `cpl_memory`).
- **The CTE remint 200, rebuilt on COBIx's recipe, matched his exactly:** pool 7,358, cut at 13 colleges; 97 M-IDs hold 236 N/E courses (full pair 22 M-IDs and 32 courses, partial 25/112, band mix 22/47, not in the file 28/45).
- **The state course list's M-ID column is stale for some M-IDs.** The first rebuild read it and FCSH M1020 showed 2 courses; the membership file holds 35. Read memberships from `unified_courses_members.js`.

## Moved from the lane (S758)

**LIVE (S749, Sam's plain session of 2026-11-28): titles, folds, COBI's picks and Sam's alignment.** #3947 filed COBIx's Nov 27-28 titles, Sam's 103 folds through `kb/coci_subject_folds.py` (LA Southwest ENG to ENGL held: engineering courses) and COBI's COCI-read titles file; Sam's names replace the filed headings (`r-cobi-coci-titles-file-and-sam-names-win-sam-2026-11-28`). Untitled codes: 1,032 to 137. #3949 files COBI's common-subject picks from `kb/subject_title_hunt/*common_picks*.csv`: a person's save, then the pick, then a statewide filing, then the map (**DECIDED** `d-cobi-common-picks-csv-precedence-s749`); the page shows the 0-100 bar and *Picked by COBI*. #3952 files Sam's alignment from COBIx's #3951 (`r-common-subject-alignment-rulings-sam-2026-11-28`): 56 minted codes (`kb/_apply_minted_codes_s749.py`, receipt `kb/receipts/minted_codes_s749.json`; **DECIDED** `d-minted-codes-applied-held-s749`), ASAM and AFAM added, per-language codes valid under Foreign Languages through the FLNG chips file, 83 wrapper titles `not_a_subject`, 1,662 of 1,663 picks apply. HMEN stays: Sam named it on 2026-11-22 in a memory ruling that no curation row carries (**PITFALL** `p-person-settled-lives-in-memory-too-s749`; [`methodology-a-person-named-value-can-live-in-a-memory-ruling`](../../kb-notes/methodology-a-person-named-value-can-live-in-a-memory-ruling.md)). **DECIDED** `d-person-folds-read-from-retired-or-fix-s749`. #3948: the final CIP Taxonomy of September 2026 (`kb/reference/cip_taxonomy_2026-09.pdf`, `kb/_parse_cip_taxonomy.py`) is the CTE authority (**DECIDED** `d-cip-taxonomy-sept-2026-authority-s749`): 5 codes change category (42.2804, 43.0102, 43.0406, 45.0199, 50.0301; COBIx's figure of about 245 was measured against the raw workbook tab), and no MQ discipline's category moves.

**RULED (Sam, 2026-11-26) `r-schedule-tool-first-for-subject-titles-sam-2026-11-26`: read each college's class schedule
search for local subject titles before guessing.** *"note the strategy for our cpl queue and commons collections to
search each college's website for their schedule tool, which is almost always listed by subject and title."* A
college's schedule search (PeopleSoft class search, Banner dynamic schedule, Colleague Self-Service) lists every
subject code it schedules beside the title it prints, so it is the second source after the catalog's subject index,
and ahead of any guess. **LIVE (#3894, S736): LACCD's schedule titles.** The district's PeopleSoft class search
answers one select-subject lookup per term (216 subjects, term 2268) for all nine colleges; a runner read it and
titled 171 of the 212 codes with no printed title (`f-laccd-schedule-subject-lookup-s736`). 87 schedule titles differ
from the catalog's, and the catalog stands. The filer takes the rule `schedule`, which `kb/_file_subject_headings.py
--check` accepts. 41 LACCD codes stay untitled; a course description costs one page load per class and is not read.
Riverside's Colleague is the only other schedule system on file; no other college's schedule has been read
([`data_sources`](../data_sources.md)). A session's network refuses those hosts, so the reads run on the runners.

## S758 (SkyShearwater, 2026-11-30): the noncredit saves and the rule families

- **Ship the approved list byte for byte.** A first rebuild from `main` gave 403 rows where Sam approved 377; #4010 files COBIx's posted CSV unchanged and pins the 104 unapproved rows absent.
- **A person's save is updated only under a guard.** Cerritos AED and Los Angeles Pierce `OLD` change a person's row, so each update reads its before-image, checks it, notes the revision and carries its own rollback line.
- **A placeholder is not a subject.** Cabrillo `TEST` ("test test", one course) is flagged for the Courses bot and excluded, on Sam's word.
- **A guard that is right can still move a lot.** #4008's statewide-filing guard empties 125 filings on unmapped codes; it says so first in its body, and it waits for #4010 so its *in the 377* column reads true.

## Moved from the lane (S759)

**OPEN (S758, Sam's notes of 8:12 AM and 12:05 PM PT, 2026-11-30): the noncredit saves, then the rule families**, each merging on green `test` plus COBIx's check (#4024). **#4010** (`bed1d3e1`; COBIx: no blockers) files Sam's approved list, `kb/reference/subjects_nc_saves_2026-11-30.csv` (377 rows, 2,053 noncredit courses, 75 colleges; VOCE 121, BSKL 113, OLAD 66, ESLN 25, DSPN 18, CTZN 13, PARN 11, HLSN 5, HMEN 5), keyed `SUBJ:<slug>|<code>|nc:<category slug>`, the band always the row's own COCI category, no TOP read, no M-ID reminted (flags in `..._mid_flags.csv`; 37 replace a credit common). 376 rows file as 374 keys; a 373-row INSERT-only `kb_curation` cohort `subjects-nc-s758@bot` plus two guarded updates of a person's save: Cerritos AED's Short-term Vocational band OLAD to VOCE, and Los Angeles Pierce `OLD` takes OLAD keeping its title *Older Adults* (Sam: *"good to use olad on pierce"*, `r-pierce-old-takes-olad-sam-2026-11-30`). **Cabrillo `TEST` is excluded** and flagged as a placeholder, never counted or minted (Sam: *"test test is not a subject. flag and exclude it."*, `r-cabrillo-test-not-a-subject-sam-2026-11-30`). After the merge the session runs `kb/migrations/2026-11-30_s758_nc_subject_saves.sql` by hand and commits its receipt with the undo line. **#4008** (`d05a0b04`), the four rule families in `kb/reference/subject_rule_families.json` (`cpr-nc-voce`, `art-family`, `film-studies-ftve`, `nc-clear-cut-mq`; score 90, source `family_rule`), rebases on #4010 once it lands: the morning guard empties 125 statewide filings (a college save or `_deliberately_unmapped` beats a statewide filing); counts drift from the note (Art 52 against 60, noncredit 458 against 462), each explained in its body; 1,435 Courses flags, no remint. `commons_subjects.js` has no label for `family_rule` yet.

## S759 (SkyPetrel, 2026-12-01): the 377 saves applied, and two ways a read-back misleads

- **Read the before-images live, at write time, then write.** The two guarded updates (Cerritos AED OLAD to VOCE, Pierce
  `OLD` takes OLAD) each matched the before-image #4010 committed, one row each; the 373-row INSERT-only cohort
  `subjects-nc-s758@bot` landed and subject rows went 60 to 433. The undo is
  `kb/migrations/2026-11-30_s758_nc_subject_saves_rollback.sql`; the receipt is #4030.
- **An md5 over `string_agg(... order by key)` depends on the collation.** Postgres sorted the read-back by `en_US`, which
  orders punctuation and case differently from byte order: the file's own read-back gave `3ab63c3f...`, the same rows in
  byte order gave the expected `3df6db1f...`. Before calling a checksum mismatch a data mismatch, sort with
  `collate "C"` (or in Python) and compare again. Write `collate "C"` into a receipt's read-back from the start.
- **A family rule's diff must be restamped after every merge of `main` that moves saves.** #4008's *In the 377* column was
  written before the saves landed; after two merges of main it reads 349 in, 121 out, and four rows where the person's
  save beats the family (Crafton Hills CIS/N and HSE/N, Santa Ana SAFE, Siskiyous HOSP). A save always wins.

## Moved from the lane (S761)

**LIVE (#4010, #4030, S759): Sam's 377 noncredit saves** (`kb/reference/subjects_nc_saves_2026-11-30.csv`, keyed `SUBJ:<slug>|<code>|nc:<category slug>`, the band always the row's own COCI category, no TOP read, no M-ID reminted; Cabrillo `TEST` excluded, `r-cabrillo-test-not-a-subject-sam-2026-11-30`; Pierce `OLD` takes OLAD, `r-pierce-old-takes-olad-sam-2026-11-30`). Applied on Sam's word (*"Fine. Run kb/migrations/2026-11-30_s758_nc_subject_saves.sql"*): the two before-images read live and matched; Cerritos AED OLAD to VOCE and Pierce `OLD` takes OLAD (one row each); 373 rows under `subjects-nc-s758@bot`; subject rows 60 to 433. Undo: `kb/migrations/2026-11-30_s758_nc_subject_saves_rollback.sql`; receipt #4030. The S758 paragraph: verbatim in [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S759)*.

**The re-mint for the new joins** (`r-full-remint-for-new-joins-sam-2026-11-28`; Sam on the dry run's defaults, *"fine on defaults"*, `r-remint-dryrun-defaults-sam-2026-11-28`). The dry run (#3955, `kb/_alignment_remint_dryrun.py`) moves 346 M-IDs: NUTR to FDNT 320, AERO to MILS 9 (Fresno's Air Force ROTC), PHTC to PHOT 4, PUBR to PREL 1, TOUR to TRVL 12. The apply, #3958, merged at 18:51Z on 2026-11-28 (the rollback aborts when person rows sit on new ids).

## Moved from the lane (S764)

**LIVE (#4057, PR S, merged `cf9c5fea`, S762): Sam's Subjects college saves** (approved 12:36 PM PT, 2026-12-01): 148 `kb_curation` rows under `subjects-s761@bot` (24 held-code saves with the Hancock PHTO change, 2 Berkeley MM/DI, 3 Hancock course moves, 54 credit/noncredit splits, 65 near clear-cut noncredit saves), filed as his `subject_decision` rows; a person's save outranks statewide filings; no remint. `kb/subject_decisions.py` `slugs_by_college` was widened: without it only 13 of the 51 held courses release (held 1,394 to 1,343). **Merged and live (S762):** #4057 merged `cf9c5fea` as `148 max`; `supabase-migrate` run 46786135819 loaded all 148, skipped none (receipt `kb/receipts/migration_s761_subjects_college_saves_46786135819.json`). **Synced (S763):** after #4075 (`23ca699e`) `kb/status/held_subject_codes.json` reads held 1,340, released 54. The Commons' ruled markers (#4063) read applied for the 27 #4057 entries; the 4 Accounting entries wait on plan PR A, which must write `subject_discipline_confirm` as the plain string `Accounting`, the shape of the live Business rows. **NEXT, the 63 noncredit saves** (Sam, 5:41 PM PT, Dec 1; Sky note `20261201-subjects-nc-63-sky-note.md`): one load, `63 max`, keys `SUBJ:<slug>|<code>|nc:<category>`; Palomar N CTED, MiraCosta NCART stay held; adult HS* stay BSKL; NOCE BUSA is VOCE (not PR A); no key may already be a Sam save.

**LIVE (#4008, merged by COBIx in S760, `04cce3c2`): the four rule families** in `kb/reference/subject_rule_families.json` (`cpr-nc-voce`, `art-family`, `film-studies-ftve`, `nc-clear-cut-mq`; score 90, source `family_rule`). S759 merged main in twice (the subject status family rebuilt from main's copies) and restamped `docs/subject_rule_families_nc_clear_cut_2026-11-30.md`'s *In the 377* column: 349 in, 121 out; four where the save wins (Crafton Hills CIS/N and HSE/N, Santa Ana SAFE, Siskiyous HOSP). 1,435 Courses flags, no remint. The four `r-subject-family-*-sam-2026-11-30` memory rows are live since 2026-12-01 (they had merged with 0 rows live; applied by S761's conductor). **NEXT:** `commons_subjects.js` has no label for `family_rule` yet.

## S771 (SkyDibbler, 2026-12-03): job 6 lands in three PRs

- **A generated title ends the to-check queue for a code with no printed heading** (Sam, 12:36 PM PT): #4142's
  builder writes it and the Generated chip says where it came from, so a person never waits on a heading no catalog
  prints.
- **A save without a title takes the approved one by a guarded UPDATE** (S771 DECIDED): #4140's 77 UPDATEs touch only
  Sam's own title-less saves; the INSERTs are add-only and 54 of 131 land, the rest already keyed.
- **Held codes go in their own cohort and PR** (`subjects-s771-held@bot`, exact 3): the course moves they carry (13
  Glendale courses ADDS to COUN, 38 LATTC courses with mint routing AUTO to DIES) undo with their own rollback,
  apart from the 131.
- **A verbatim pasted note still meets `american_spelling`.** Put identifiers in code spans and write the prose
  American; the lint reads prose only.


## S775 (SkyQuokka, Sam's session, 2026-12-05): the C3 reader misses

- **Bakersfield ART (#4202):** Bakersfield's eLumen Courses view prints "Name - CODE", so "Art - ART" prints the title
  and the code apart and the code-only guard dropped it. `("bakersfield", "ART")` joins `CODE_ONLY_ALLOW` in
  `kb/_file_found_subject_titles.py`; Bakersfield names 90 of 90 codes, 0 not in catalog.
- **Re-check a hunt row's premise before working it.** `hunt-subjects-reader-miss-marin-elumen` said Marin was read from
  the 2024-25 PDF; the reader had read the 2026-27 eLumen catalog since 2026-11-25 (run 45630168042). The row left the
  seeds with the Bakersfield one (160 to 158). Code-only titles with no recorded print form stay for a person: Barstow
  ARTS, San Jose City ART, DANCE, MUSIC.

## S786 (SkyFalcon, Sam's session, 2026-12-09): the mapped re-mint and its readiness card

- **Applied (#4445; dry run #4443; COBIx's #4419).** `kb/_mapped_remint.py` pins the 564 mapped M-IDs
  (`kb/reference/mapped_mids.json`) and splits DENT M1105 (nursing/LVN to NRSR M1298; Glendale EMS 242, SBVC HUMSV 133,
  Santa Rosa PHT 155 to PHMT M1105) and COMP M1038 (C and C# to COMP M1115 and M1116). Pierce's 2 articulations moved;
  `supabase-rekey` 48329080621 moved 0 pairs. The record: `docs/reference/mid_lifecycle.md`, newest instance.
- **Lesson: an apply that moves articulations or adds an island rebuilds SkyView in the same PR.** #4445 did not, and
  `main` stayed red about two hours until #4454 rebuilt `prototype/ccr_cpl.json`, the three `ccr_universe*.json`
  files and `ccr_sky.json`, and fixed three tests. Run every `tests/ccr_*` test, JS and Python, before the land
  (the playbook, `docs/coursecontrolnumber_remint.md`).
- **Lesson: never let a check skip when its data moves.** CI's runner fails a test whose check count falls, so #4454
  gave `ccr_skyview_shared_key` a synthetic Citrus and Desert key (its live count fell from 1,652 to 330), and
  `ccr_skyview_false_college_cn` check 10 accepts a payload the build already cleaned (`drop_false_college_rows`
  drops the 110 pinned Citrus rows). `mid_mapped_readiness_test` check 9 had read a shadowed `keys`.
- **The Ready-to-remint-as-mapped card (#4444):** counts eligible members only; only paired outlines count toward the
  bar. After the apply: ready 552, pool 2,622, needs text 1,243, held 827, 202 on the bar.

## S793 (SkyLark, Sam's session, 2026-12-11): the statewide MUSC, VNRS and ACCT moves

- **Sam confirmed the unfold rule himself** (it had only been relayed): unfold and await the re-mint, with the top-500, pinned-ready and C-ID/CCN exemptions; net out the Nov 28 re-mint; check WEXP members against the WEXP holds; never change a local subject code; never file by local code alone. One PR per subject, MUSC, then VNRS, then ACCT, each reviewed by COBIx.
- **MUSC:** #4572 merged the 16 decisions and the dry run; #4578 (`.apply`) and #4581 (the unfold apply, 24 courses, alias map in `ALIAS_MAPS`, a 3-pointer delete) are open.
- **Count to the root.** VNRS's dry run (#4579) finds 125 courses in other-discipline folds, not the 74 first counted, because `merge_into` is followed to the root; 80 unfold, 24 exempt, 21 held.
- **ACCT waits** for VNRS and for COBIx's full 567-id top-500 list (asked on #4572).

## S795 (SkyFinch, 2026-12-11): the MUSC unfold, applied and re-keyed

- **Order that worked:** the unfold PR (#4581) merged with its alias map in `ALIAS_MAPS`; a separate `.apply` PR
  (#4607) carried the migration with a `pre_apply_read` on its receipt (a fresh live read at ~18:20Z matched the plan,
  0 person rows); `supabase-migrate` applied it from `main`; the read-back showed 0 `merge_into` pointers on the three
  MUSI ids; then `supabase-rekey.yml` with the MUSC alias map moved 9 pairs, measured before and after (4 self-keys and
  3 pointers moved from the old ids to the new ones).
- **The re-key skips a split's kept id.** `kb/_rekey_kb_curation_supabase.py` takes only pairs where `new_id != old_id`,
  so a split that keeps its old id writes nothing for it; count pairs from the map's changed entries, not its length.
- **Read the helper before tightening a test.** Asserting Commercial Music's modal code as MUSC failed, and after
  the re-key and the daily rebuild all 54 of its M-IDs read MUSC, so `_build_disc_to_modal_subj4` omits it (it reports
  only disciplines spanning two or more codes). `None` is the clean state; `in (None, "MUSC")` stays.
- **A migration header comes from its generator.** The VNRS header line on Crafton Hills VNUR/N (a noncredit code of
  its own, filed whole) went into `render_sql` in `kb/_subject_unfold.py` (#4608), never a hand edit of the SQL.

## Moved from the lane (S848)

The two Status paragraphs below left `docs/reference/lanes/common-subjects-reference.md` verbatim at the S848 checkpoint (2026-12-21), when the lane passed its 20 KB budget.

**APPLIED (S839, Dec 18): the Batch-1 content re-mint** (#4893 the plan, #5091 the `kb_curation` apply, #5093 the
follow-up). COBIx cleared the discipline gate (`d-batch-1-remint-discipline-gate-cleared-2026-12-18`). 20 re-keys and
5 discipline-only moves (BUSI M1019 to ACCT M1110, ITIS M1417 to BUSI M1523), the 7 held cards split plus ELEC M1047,
80 cross-lists, ELEC M1045, M9011 and M9046 to Welding, no retirements (ITIS M1578 and MACH M1063 kept). **RULED (Sam,
2026-12-18):** ELEC, ELET and ELCT stay separate MQ disciplines and cross-list
(`r-electricity-electronics-cross-list-sam-2026-12-18`). Re-key run 50388866495 (23 ids); supabase-migrate run
50391427200 (109 guarded rows, receipt `kb/receipts/migration_s839_content_remint_b1_50391427200.json`); live read on
#5091: cross_lists 80, CNST M1189 pointers 7, BUSI M1019 rows 0, ACCT M1110 rows 3; Honors pairs 381. #5093 resolves
the twin-courses test through `kb/alias_chain.py`. The record: [`mid_lifecycle`](../mid_lifecycle.md), *the content
re-mint, batch 1*. **Pitfall** (`p-daily-build-subject-recs-lag-after-remint-s839`): `scripts/daily_build.sh` builds
`local_subject_recommendations.json` before `_statewide_subject_codes.py` rewrites the cards, so it lags a day after
any re-mint; that turned `main` red until #5095 rebuilt it (MUSI M1046 now 87 through the cross-list). **NEXT:** SkyView
layout points for the new split ids (DENT M1143, CNST M1188, CNST M1189); reorder the two steps in `daily_build.sh`.
The three statewide filings (KIN, ART, CHICANO; #5072, #5076, #5077) are verbatim in
[`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/common-subjects-reference.md (S839 checkpoint)*;
**NEXT** there: confirm `kb/reference/subject_filings_owed.json`'s three rows read settled.

**LIVE: the List view (2026-11-01) and the Local subjects List (2026-11-03).** `#canonical-subj4/list` (one row per MQ
discipline; Edit, Edit every row and *Confirm this pick* write the same `_CANON_SUBJ4::` kb_curation rows; the Reference
view retired into it, 2026-11-04) and `#canonical-subj4/local[/<filter>]` (one row per local code; *Confirm* writes
`_SUBJ_DISC::<CODE>` under DR-25). The paragraph as it stood, every surface, sync rule and guard named,
[`docs/roadmap_archive_8.md`](../../roadmap_archive_8.md), *Moved from lanes/common-subjects-reference.md (S719
checkpoint)*. Guards `tests/csr_list.test.js`, `tests/csr_list_panel.test.js`, `tests/csr_list_reference_port.test.js`,
`tests/csr_local_subjects.test.js`. **Sync:** `phase-1e-sync.yml` is manual, and a code change lands with its re-mint.
**Subjects job 6 (S771, S772; all LIVE: #4140, #4142, #4147, #4150, the #4149 pitfall):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S777 checkpoint)*.
**NEXT:** the code-only titles with no recorded print form, for a person: Barstow ARTS, San Jose City ART, DANCE, MUSIC.
**DONE, LIVE (#4183, S774): job 6 C4**, the HUMA move to Counseling/Human Services: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S775 checkpoint)*.

## S848 (2026-12-21): the pile-mint guard, re-mint step 2 (#5195)

- A doubted holder teaches a route. S842 left the 366 weak sweep flags voting; once every flag stopped voting, route (i)'s floor rose from 19 to 22 codes, so the doubted holders had been dragging good codes under 98%.
- A local code is a college's word. 459 codes carry different SUBJ4s at different colleges (DA is dance at one and dental assisting at another); routes (i) and (iii) read the code with no college, the cause of the S842 misfiles, so they skip those codes and route (ii) answers per college.
- A title check needs two witnesses. A shared word with one title under the SUBJ4 caught 18% of the flagged courses, because one stray misfile vouches for the next; requiring two titles caught 30% at a 6% hold rate on rightly filed courses. A hold costs a person a click; a wrong mint costs a re-mint.
- A fixture with made-up titles ("Math Course 3") cannot test a title rule: in a set of seven SUBJ4s a share-based generic cutoff makes every word generic. GENERIC_MIN keeps small sets honest without moving the real measure.
- Routes (i) to (iii) place no course today (57 wave courses place by people's saves), so the guard is a floor for the next wave, measured before it has anything to stop.

## Moved from the lane (S849)

**S842: misfiled common courses (Sam, 2026-12-19: "something went wrong in our remint procedures").** The May 20 first mint keyed each M-ID by its members' modal local code (`M-ID DA 104`); the June 12 fold read that code by its statewide majority meaning, so a code that names another subject at one college filed that college's courses under the majority subject (DA: Advanced Tap Dance became `DENT M1009`; WS, ACR, AMT, MAT, CAT, AT the same). The sweep (`kb/remint_dryrun/s842_misfile_sweep.json`) read all 14,960 corroborated M-IDs: 538 flags, 172 at 85 or higher. #5132 (open): the dry run `kb/_misfile_remint_dryrun.py` plans 144 moves and holds 26 on split-code targets (Kinesiology 21, Agricultural Production 3, Foreign Languages 2) and 2 on Sam's own rows; the pile mint now leaves a flagged M-ID's courses out of every route's vote. **NEXT:** Sam reviews the plan (asked S842); then the apply under the playbook (receipt, ALIAS_MAPS, the post-apply chain, the Supabase re-key, one live SELECT); the split-code picks for the 26; the 366 weaker flags as a review list; the singleton (letter-suffix) M-IDs were not swept.

## S849 (2026-12-21): re-mint steps 3 and 4 (#5201, #5202)

- A split code is measured at the discipline level, not SUBJ4: the first SUBJ4 cut flagged 482 codes and 23,895 rows, mostly sibling codes of one subject. The discipline cut flags 475 codes and 22,341 rows.
- Hold only where the college disagrees. A course under a split code keeps the statewide meaning when its own college's filing agrees (17,630) and is held otherwise (4,711). Holding every split-code row would have held 22,341 to catch the wrong ones.
- A real-data probe must test the wrong answer, not guess the right one: Clovis ESC's own courses carry Counseling, so the check reads "not Earth Science" rather than naming a target.
- The split list places each member of a held group by its own subject; an umbrella pick (SPAN, ATHL, AGPS) covers a group whose members share no code, and KINE is the default for the Kinesiology pile. Sam's two curated groups stay.

## Moved from the lane (S850)

**Root causes (COBIx's trace, 2026-12-19):** the May 20 college-less subject map (07c04801a; 115 of 172 strong flags), the May 21-22 college-less TOP join (0bfc6945b, ceb905253; 25), the June 9 TOP fallback and June 12 fold (b0e5d0dfb, e5e20cbf4; 30), the Dec 18 content-remint split (449c655e00; 2).
**DONE (S844):** #5134 merged; `supabase-rekey.yml` (run 50532435940) and `supabase-migrate.yml` (run 50532392925) ran at 19:53Z on Dec 19, and the live SELECT is on the receipt (`live_select.json`). **DONE (S848, `d-pile-mint-guard-step2-s848`, proposed):** step (2), the pile-mint guard: every sweep flag stops voting; routes (i) and (iii) skip the 459 codes whose holders differ by college; a title check on (i) to (iii) (a shared word with two titles under the SUBJ4) holds 352 of 1,155 flagged courses and 6% of rightly filed ones; TOP unread (Rule 7, which overrides this line's old "title and TOP"). Routes (i) to (iii) placed no course before or after, so nothing applied moved. The map's DA/APPR/WLD/ES/AMT/BOT/CAT/WS/FT collisions stay open: the split-code skip covers them in the mint without editing the map. **DONE (S849, #5201 merged, `d-split-code-hold-step3-s849`, proposed):** step (3): `kb/split_codes.py` names the 475 codes whose meaning differs by college; `course_discipline` keeps the statewide meaning only where the course's own college agrees, else holds it (`split_code_held`): 17,630 of 22,341 stand, 4,711 held; examples in the lessons doc, *S849*. **DONE (S849, #5202 merged, `d-misfile-split-list-step4-s849`, proposed):** step (4), the split list `kb/remint_dryrun/s849_split_list.{json,md}` from `kb/_misfile_split_list.py`: 169 courses in the 49 held groups, 19 split by subject, 27 move whole, 4 stay (2 are Sam's own). **NEXT, in order:** (5) apply the split list under the playbook (receipt, ALIAS_MAPS, post-apply chain, Supabase re-key, one live SELECT); Sam may revise a placement in the `.md` first, and his edit wins; (6) the pile mint reads `kb/split_codes.py` in place of its own split-code test; (7) open picks: HVAC M1002 interiors against painting inside AUTB, EDUC M1056's ATHL option; the 366 weaker flags as a review list.

**S840 (2026-12-19):** the statewide subject codes build in their own step ahead of the Subjects recommendations (#5100,
60 steps), and `kb/_skyview_place_new_ids.py` places new M-IDs into SkyView in place (#5103: 41 added, among them DENT
M1143 and CNST M1188/M1189; the islands did not move). The KIN, ART and CHICANO filings read settled.

- **MUSC:** the 16 college decisions are live (#4578). **The unfold is live (S795):** #4581 merged, #4607 filed its `.apply`, `supabase-migrate` run 48852834554 applied it (receipt `ad588215`; read-back 0 `merge_into` pointers left on MUSI M10QL, M11MU, M12GY); `supabase-rekey.yml` run 48854123845 moved 9 pairs (4 self-keys and 3 pointers moved to the new ids; 0 person rows touched). `daily-dashboard` run 48855776356 followed. #4594 merged; its dry run reads 29 to unfold, 8 held, 5 of them new since #4581.

## S850 (2026-12-21): re-mint steps 5 to 7 (#5204, #5205, #5207)

- The id follows its title. When a mixed group splits, the part the card's own common title names keeps the M-ID; the S849 list kept the current code, which would have left a card titled for one subject holding another. Bot `unified_title` rows that named a leaving course were deleted with the pointers (5 of the 49 migration rows), so no card carries a title for courses it no longer holds (`d-misfile-split-id-follows-its-title-s850`).
- An alias receipt built from the moved courses misses the home re-keys. Five groups were children-only homes (EDUC M10AI, ELEC M90AF, ELEC M90BH, ETHS M1100, FIRE M11DV): the M-ID itself moved with no member course of its own to carry it, so the first receipt left them out and COBIx blocked 7f32a4e0. Build the alias map from the re-key list, not the member list (`p-alias-receipt-misses-home-rekeys-s850`).
- The undo reverses the live re-key first: `supabase-rekey.yml` with `undo_rekey_map.json` (new id back to old, keys and `merge_into` values alike), so the live rows stand on the ids the rollback's guards name; then `kb/migrations/2026-12-21_s850_misfile_split_pointers_rollback.sql`, then `kb/_misfile_split_apply.py --rollback` for the five files, then the map leaves `ALIAS_MAPS` (`report.md` step 4). An undo that restores files without reversing the live re-key leaves Supabase keyed to ids the files no longer hold. The second reader also found `kb/_scope_remint_dryrun.py` reading `mid_readiness` ids directly; it now resolves dead ids through `kb/alias_chain.py` (Rule 7).
- `git checkout origin/main -- ` with no path detaches HEAD rather than restoring files, and every check after it ran against main, not the branch. Check `git branch --show-current` before trusting a local pass (`p-checkout-without-paths-detaches-head-s850`).
- `prototype/ccr_sky.json` is not rebuilt or checked by `scripts/check_generated.sh`; a re-key that moves M-IDs changes its counts (here `points_with_top_read` 11,812 to 11,791), and only CI caught it. Rebuild it with `kb/_build_ccr_sky.py` in any PR that re-keys M-IDs.
- Step 6 changed no placement: `kb/split_codes.py` names 455 codes where the pile mint's own test named 459, and the four it drops all tie at a single college. Step 7 keeps the weak flags (under 85) as a review list, never a move: 365 open, 1 gone.

## S880 (2026-12-27): 3,674 rulings, and the saves a person made first

- **A saved ruling is checked against every row a person has saved, never only our own cohort.** Two files of Sam's rulings were filed on December 26 and 27. On the morning of the 27th he saved 509 courses himself, 451 of them in those files. The check before the write looked for rows of the files' own cohorts and said none was live. COBIx joined the keys against the whole table and found 230 in the first file, and the exact-count check would have rolled it back with nothing written (#5598). Both files were built again from a fresh read of the whole table (#5600).
- **The check covers every field the write outranks, not only its own key.** Five more rows would have put a `discipline` value over a group confirmation he saved later that morning. They share no key with it, so a key join does not see them.
- **A ruling held for a person sits on a tracked row with a recheck date.** The 39 where his ruling and his later save disagree stood only on two receipts and would have dropped out silently once the files were applied (COBIx, #5600). They went on `hunt-courses-rulings-confirmed-since-s880`, he was asked once, and he answered the same morning: *"Move the 40 courses"* (#5607).
- **A new tracked row takes the shape its readers expect:** `frees` as a number and what it frees, with its quick actions. One written as a sentence would have stopped the nightly rebuild, and one with no actions turned a test red.

## S880, the filing (2026-12-27): the rulings reach the files the pages read (#5625)

- **Writing a ruling and filing it are two jobs.** The 3,674 rulings were live at 20:16Z, and the job lists still showed
  their courses as open. `kb/fold_rulings.py` and the `--refresh` of `kb/_build_cid_pattern_folds.py` filed them two hours
  later. A load that rules on listed work plans its filing in the same run.
- **A filing moves everything that read the open list.** Five things needed a mend: the fold tests that assumed no ruling
  was on file, the loader's check of its own committed file, SkyView's count (825 from 767), the stray-code rescore and
  the priority list.
- **A ruling is not yet a retirement.** The priority list read *retired ADDS M1012* the moment the ruling was filed. It now
  reads *ruled ADDS M1012 to retire*, because the retirements wait for Sam's go.
- **A test that needs the list as it was keeps a copy of it.** The fold tests start from
  `tests/fixtures/cid_pattern_folds_before_rulings.json`, and two new checks read the live files.

## S880, the scores (2026-12-28): 2,780 rulings that did not count (#5645, #5646, #5652)

- **A ruling filed in a batch must be read by the builder that scores it.** Sam's *all cards* rulings of December 26 and
  27 were filed under two batch accounts, and the fold of such rulings read a person's account alone. 2,780 of his answers
  earned nothing. With both batches named in `RULED_BATCHES`, 2,641 cards moved up and none down, and courses at 85 or
  better went from 10,278 to 12,111 of 15,996. Any other batch account still decides nothing.
- **The next batch cannot go uncounted without a word.** The test reads every *all cards* row a committed migration
  inserts and fails when its account is one the fold does not count (#5652).
- **A word that two fields teach decides neither.** The title rule read *songwriting* as Commercial Music, and Sam ruled
  Songwriting 1 (MUSI M1405) Music. The word stands in both lists now, so such a title waits for a person.
- **Hold out one card at a time.** The check judged a fifth of the decided cards at a time, so each new ruling dealt the
  fifths again and one wrong accept (KINE M1663) came and went. It now holds out a single card and names each it gets wrong.
- **Rehearse the next build before a scoring change merges.** #5645 mended `main` after about seven hours of red tests.
  Before #5646 merged, a copy of the tree took the build it would cause, and the tests ran there first.

## S880, the two-course cards (2026-12-28): 278 moved, 291 more read ([#5705](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5705), [#5708](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5708), [#5719](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5719))

- **A move of a course is a row, not a new id.** The 278 moves are 205 rows of `kb_curation`, the row a person's own Move
  writes. No M-ID is minted or retired, and one undo stands beside the SQL.
- **Read the surest ones by hand before asking.** Of the 291 groups the sweep scored 90 or over, 14 were not ready: four
  needed a better home or a card of their own, two would have emptied a card, two share a control number with another card,
  and six hold a course that a person placed. A person's save stands.
- **After a move four things go stale:** the C-ID folds, the descriptions drawn from the courses that left, the titles only
  those courses used, and SkyView's map. The receipt lists them (`goes_stale`), so none is found by a reader.

## Moved from the lane (S881)

Three paragraphs of [`common-subjects-reference`](reference/lanes/common-subjects-reference.md) as they stood until December 31, 2026, 3:45 PM PT, word for word, with their links pointed from here.

**RULED (Sam, 2026-12-22 to 25): all 130 held courses** (`misfile_held.json` order; #5309 to #5324, #5389 for 110 to 114, *"courses fine"* on 2026-12-25 for 115 to 119, *"Yes on 120-125"* for 120 to 124 and *"Y all"* for 125 to 130, the same day), in `kb/reference/misfile_rulings.json`, moving nothing until the next re-mint. A split ruling carries `parts`; a move may carry `secondary`; any row may carry a `note` for the re-mint (COUN M1190: Moreno Valley HMS 37 may be its own course; INDT M1137 bundles A+, Network+, Security+ and Server+; ITIS M1552 holds four Fullerton courses). Secondaries are the session's call. Item 73 (Cuesta ATCH 147, CTCH 247) is confirmed as recorded. The rounds in his words: [`commons_lessons`](commons_lessons.md), *Moved from the common-subjects lane (S867)*.

**The definition of complete (Sam, 2026-11-23, `r-csr-codes-settled-on-list-confidence-not-confirmation-sam-2026-11-23`):**
every MQ discipline carries a Common SUBJ on the list, the code follows the authority rule, and no code sits on two
disciplines; a person looks only at a code of low confidence. It replaces the confirmation bar of Sheet 99 card 1
(2026-10-19). That definition and the measured state of 2026-10-19 and 2026-11-04 moved verbatim to
[`docs/common_subject_code_tab_lessons.md`](common_subject_code_tab_lessons.md), *Moved from the lane (S717)*.
Measured 2026-11-23 at #3726: 251 of 251 carry a code (164 Confident, 84 Likely, 3 Leaning), none on two disciplines.

- **A songwriting title alone decides nothing ([#5645](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5645)):** Sam ruled MUSI M1405, *Songwriting 1*, Music, and MUSC M1014, *Contemporary Songwriting*, is Commercial Music, so MUSI M1545, M1550 and M1621 wait for a person. The five colleges' courses in MUSI M1405 also fold to C-ID CMUS 150 X: look at it with the 83 retirements. Rule W still accepts KINE M1663 wrongly, and its tracked row stays open.

## Moved from the lane (S881, sixteenth checkpoint)

As it stood on January 1, 2027, before 8:16 AM PT.

**LIVE (3:23 PM PT, Dec 31, #6044): Sam's ten local subject codes and four subject decisions** (*"Yes, all four"*, `r-four-approvals-subjects-issuer-public-key-sam-2026-12-31`), 54 rows. Ten codes take their common subject, 42 rows for 920 credit courses: AT to AUTO, BA to BUSI, FST to FIRE, CA to CULN, IS and IT to ITIS, HS (Human Services) to COUN, H S and HS (Health Science) to HLTH, ET to ELET. Nine MiraCosta NCART courses go to ARTS and the tenth stays OLAD; Palomar N CTED splits (901 to HLSN, 905 to BSKL); Allan Hancock WEEX takes its title alone. Undo: `kb/migrations/2026-12-31_s881_subject_decisions_dec31_rollback.sql`. **NEXT:** 179 of the 920 courses stand on a common course under another discipline, for the course list; COBIx's next two batches (20 codes, 37 rows, 849 credit courses) are written (`claude/subject-codes-b2-b3-s881`) and wait for Sam's word.

## Moved from the lane (S881, seventeenth checkpoint)

As it stood on January 1, 2027, before 10:53 AM PT. Its links are written from the lane's folder, `docs/reference/lanes/`.

**LIVE (3:23 PM PT, Dec 31, #6044): Sam's ten local subject codes and four subject decisions** (*"Yes, all four"*, `r-four-approvals-subjects-issuer-public-key-sam-2026-12-31`), 54 rows, code by code in [the lessons](../../common_subject_code_tab_lessons.md), *S881*. **NEXT:** the 44 listings of batches 4 to 6 (881 credit courses; *"yes, file the subject changes"*, #6161), then the 20 codes of batches 2 and 3 (37 rows, 849 courses; *"Renewed, all three"*, #6155) go live, each by its own apply; and 551 courses, where the Subjects call and our own read agree against the M-ID's discipline, move at the next renumbering (*"Move all 551"*, `r-move-551-courses-at-next-renumbering-sam-2027-01-01`; 187 more differ; `claude/move-551-plan-s881`). 179, 191 and 251 courses of the three sets stand on a common course under another discipline, for the course list.

## Moved from the lane (S881, nineteenth checkpoint)

Sam's words of 4:32 PM PT, January 1, 2027, took the place of the plan this paragraph describes (*"y to all 551 as recommended!"*).

**LIVE: Sam's local subject codes, filed in three sets.** December 31: ten codes and four decisions (*"Yes, all four"*, `r-four-approvals-subjects-issuer-public-key-sam-2026-12-31`, #6044), code by code in [the lessons](common_subject_code_tab_lessons.md), *S881*. January 1: 44 listings of batches 4 to 6 (*"yes, file the subject changes"*, #6161, #6164) and 37 of batches 2 and 3 (*"Renewed, all three"*, #6155, #6174), 1,730 credit courses, each set read back. **NEXT:** 551 courses move at the next renumbering (*"Move all 551"*, `r-move-551-courses-at-next-renumbering-sam-2027-01-01`), by [the plan](plans/move_551_courses_plan.md) (#6175): 288 with their whole common course, 8 into one that teaches the same, 222 to 173 homes of their own, and 33 stay. The apply is on `main` (#6196), with its undo and [the order of the land](../kb/course_subject_moves_out/2027-01-01/report.md): 294 ids change, from a fresh live read, after a night's build. Nothing has moved. The 187 where the two reads differ are listed apart, for Sam.
