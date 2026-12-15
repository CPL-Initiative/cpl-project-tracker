---
title: Unified Courses Trust-Card Auditor — Decisions & Lessons
date: 2026-05-23
last_updated: 2026-05-29
session: 4 (Bruh Prime), updated across sessions 7 (Sexy Dexy, unit_anomaly), 12 (Bruh Dec, merge_into_orphan), and 18 (member_top_divergence)
phases: [1a, 1b/1, 1b/2, 1c (8 of 9), 1c-UX]
tags: [auditor, unified-courses, m-id, mc, cidx, trust-score, calibration, decisions, knowledge-base]
artifacts:
  - kb/_row_audit.py
  - kb/row_audit/latest.json
  - kb/row_audit/<date>.md (from S695 every report in the cpl-receipts bucket, kb/receipts/index/)
  - unified_courses.js
  - excel_to_dashboard.py
  - .github/workflows/daily-dashboard.yml
related:
  - CLAUDE.md §11 (M-ID Lifecycle, MC, CID/CIDx Pathway)
  - docs/coursecontrolnumber_remint.md (the playbook this auditor follows)
  - kb/README.md (KB schemas + identifier precedence)
---

# Unified Courses Trust-Card Auditor — Decisions & Lessons

Reference write-up of how the auditor was designed across session 4 (Phase 1a
through 1c + UX), why each major decision came out the way it did, the
calibration methodology, and what to reuse next time. Pairs with
[`CLAUDE.md §11`](../CLAUDE.md) (the operational rules + pipeline + roadmap)
and [`kb/_row_audit.py`](../kb/_row_audit.py) (the implementation).

## TL;DR

- The auditor produces a per-row **Trust Card** with two scores
  (`faculty_trust_score`, `mc_ready_score`) and a tag list. It walks every
  M-ID + Cluster (~16,309 cards), classifies each field by state, applies
  per-tag penalties to discipline-related fields, computes weighted scores,
  and writes `kb/row_audit/latest.json` + `<date>.md`.
- **Audit findings + scores are wired into the UCL tab.** Per-row ⚠ chip
  shows `⚠ N · 0.XX`, color-graded by severity. Hover tooltip gives a
  tag-derived score breakdown. A `Triage:` dropdown carves the cleanup
  queue 8 ways.
- **MC, not TMC** is the M-ID destination terminology (Model Curriculum,
  not Transfer MC) — transferability is intentionally out of scope to
  avoid the UC-defaults trap. The score-field roster mirrors this
  (`transferability` and `degree_applicability` are explicitly excluded
  from `MC_NOT_YET_CAPTURED`).
- **Daily auditor cron**: `.github/workflows/daily-dashboard.yml` now runs
  `python3 kb/_row_audit.py` after `excel_to_dashboard.py`, committing
  `kb/row_audit/latest.json` + the dated MD into `main` so the UCL chip
  stays current with each cron.

## What we built (commit-by-commit)

| Commit | What |
|---|---|
| `bbf7a14` | Phase 1a: read-only Trust-Card auditor (`kb/_row_audit.py`) |
| `4cd1198` | Rename TMC → MC; drop `transferability` + `degree_applicability` slots |
| `b88e86d` | Add Rule 8 (context checkpoints) + CLAUDE.md §11; real project README |
| `a878352` | Phase 1b (1/2): cluster row aggregates from members in renderer |
| `95f3123` | Phase 1b (2/2): UCL ⚠ chip + audit-status toolbar + daily cron |
| `8ad1a34` | Phase 1c: `discipline_title_mismatch` (positive-evidence, trust-anchor bagged) |
| `8f56bbb` | Phase 1c: `generic_title_concrete_discipline` |
| `62d5241` | Phase 1c: `top_discipline_disagreement` |
| `a79e565` | Rule 8 checkpoint #1 |
| `51b91dd` | Phase 1c: `description_discipline_disagreement` |
| `53622a1` | Phase 1c: SISTER_PAIRS suppression for top_discipline_disagreement |
| `f95fe0b` | UCL Triage filter (8 modes) |
| `2444365` | Score now incorporates per-tag penalties; chip shows `⚠ N · 0.XX` with severity color + breakdown hover |
| `8dca8f3` | Normalize Flags-column label font-sizes (.uc-auth-link → .68rem) |
| `8f3544f` | Rename "Potential Adoption" → "Adoptable"; flags-cell nowrap |

## Decisions, with the reasoning that locked them

### Two scores, not one — and why MC (not TMC)

The auditor surfaces:
- **`faculty_trust_score`** ∈ [0,1] — would a discipline faculty member rely
  on this row enough to ratify a cross-college articulation adoption?
- **`mc_ready_score`** ∈ [0,1] — is this row a viable Model Curriculum
  submission to ASCCC (becoming a CIDx if CTE, or CID if intersegmental
  approval is sought)?

**MC, NOT TMC.** TMC implies *transferability* (CCC/CSU/UC agreement via
CIAC) — the hard/slow lane M-IDs were designed to avoid. M-IDs are CPL
articulation-adoption signals, full stop; calling them "TMCs in waiting"
would reintroduce the UC-defaults trap and undo the angst-removal benefit
for faculty + AOs. Decision locked in commit `4cd1198`. CLAUDE.md §11 has
the long-form framing.

Practical implication: `transferability` and `degree_applicability` are
deliberately **excluded** from `MC_NOT_YET_CAPTURED` (the forward-compat
slot list for fields the data model doesn't yet hold). Including them
would muddy the score and the strategic message.

### Field-state taxonomy as the score backbone

Each faculty-field gets a state:

  `real / curated / aggregated-unanimous / aggregated-modal / inferred-high
  / inferred-low / aggregated-varied / seed-untouched / off-scheme /
  missing / conflicting / not_yet_captured`

`STATE_SCORE` maps each state to a [0,1] per-field score; the row's
`faculty_trust_score` is the weighted mean across `FACULTY_WEIGHTS`
(discipline 0.30, credit_status 0.20, typical_units 0.20, description
0.15, top_code 0.10, confidence 0.05).

**Why states, not just tags:** states are a closed vocabulary that
describes *how* the data got into the field (curator vs aggregation vs
inference vs original Phase B seed). Tags describe *what's wrong* with
the data. The two are orthogonal — a row's discipline can be in state
`curated` (trustworthy) AND simultaneously have an audit tag (e.g. the
curator picked a discipline that the title disagrees with). The score
combines both signals.

### Per-tag penalties (added late — calibration matters)

Initially `faculty_trust_score` was state-only — tags fired alongside but
didn't depress the score. We caught this when reviewing: a row with
`seed_untouched_discipline` + 3 audit signals scored the same as a row
with just `seed_untouched_discipline`. Wrong; each tag is independent
evidence.

Added `TAG_PENALTY_ON_DISCIPLINE`:
- `discipline_title_mismatch` −0.20
- `top_discipline_disagreement` −0.15
- `description_discipline_disagreement` −0.15
- `generic_title_concrete_discipline` −0.20

Floor at 0; cap at state-score. Compounds (4 signals can push the
discipline field's per-field score from 0.30 to 0). Calibration shift:
- AB M1011 (3 tags): 0.73 → 0.70
- COMM M9007 (4 tags + credit-mixed): ~0.65 → 0.51
- Clean rows: unchanged at 0.94

**Lesson for future**: design the score model with combiners (tags →
field-score penalties) from the start, not bolted on. Once you ship a
score, every UI surface anchors on it; changes propagate everywhere.

### Bag-construction circularity (3 iterations)

For `discipline_title_mismatch`, we needed a "discipline keyword bag" to
compare titles against. Iteration mattered:

- **V1: lexicon-only bag** (`discipline_inference.json` title_keywords +
  discipline name). Result: 6,382 flags, top-20 entirely false positives
  ("Intermediate Algebra" → Mathematics flagged because the Mathematics
  bag didn't contain "algebra"). REJECTED — bags too thin.
- **V2: bootstrap from corpus** (rows with corroboration_members ≥ 10).
  Result: 3,695 flags; test cases like `AB M1011 "Shop Math and
  Measurement"` NOT flagged because Auto Body bag had been **polluted with
  "shop, math, measurement" from M1011 itself** — circular self-validation.
  REJECTED.
- **V3: positive-evidence + same bootstrap** (require ≥2 overlap with some
  OTHER discipline's bag, not just absence of overlap with assigned).
  Result: 573 flags, but same circular issue. REJECTED.
- **V4: bootstrap ONLY from `discipline_source == "subject_map"` rows**
  (the trust anchor — discipline was assigned because the lexicon's
  subject_map unambiguously mapped subject code to discipline; Phase B
  seeds excluded). Result: 742 flags, AB M1011 correctly flagged
  (suggests Steamfitting; curator decides). **LANDED.**

**Lesson**: when bootstrapping a classifier from corpus statistics,
**exclude the population you're evaluating** from the bootstrap set.
Otherwise the classifier validates the very mistakes you're hunting.

### Calibration cycle: dry-run before wiring

For every new rule we ran an inline Python dry-run against live data
**before** editing the auditor — measured flag count, sampled the top-20
by leverage, sanity-checked test cases, and only then wired it in. This
caught V1/V2/V3 bag-construction bugs without polluting `_row_audit.py`
or `latest.json`. The dry-run pattern mirrors `kb/_remint_dryrun.py`
from the re-mint playbook.

Calibration targets emerged from the data:
- 30-80 flags = sweet spot for hand-review
- 200-1,000 = leverage-ranked cleanup queue (top-50 actionable in one sitting)
- > 2,000 = needs a suppression set or a tighter guard

### SISTER_PAIRS as data-driven suppression, not guessed

`top_discipline_disagreement` first calibrated at 2,201 flags — too noisy.
We ran a *separate* dry-run to count distinct disagreement pairs and
their leverage:

```
554 rows  Kinesiology ↔ Physical Education       ← biggest noise source alone
 95       Computer Information Systems ↔ Computer Science
 75       Carpentry ↔ Construction Technology
 70       Commercial Music ↔ Music
 ...
```

Top-25 pairs accounted for the bulk. Encoded ~21 sister pairs (where one
is a specialization of the other, or synonymous): 2,201 → 857 (~61%
reduction). The SISTER_PAIRS set is data-driven (each entry traceable to
a row count) and edited as curators identify more synonyms.

**Lesson**: noise-suppression sets should be data-derived, not invented.
Run the disagreement-pair audit first, then encode the high-leverage
sister pairs.

### "Show me the breakdown" without bloating the JSON

User asked: should the hover tooltip on a row's chip show the score
breakdown? Two options:
- **Inline per-field state** in `latest.json` for every M-ID (~1-1.5MB
  added; cluster cards already have it).
- **Compute the breakdown client-side** from tags + score (zero new data).

Chose option 2. JS string assembly at hover time produces *"discipline
penalized −0.35 (2 signals)"* or *"discipline contribution unchanged by
tags"*. Faithful explanation, no bloat. The hover is light enough to
generate inline; doesn't impact page load.

**Lesson**: prefer **derive client-side from existing data** over
**inline pre-computed metadata** when both produce the same observable
output. The data file stays small and the explanation stays in sync
with the algorithm (one source of truth in
`TAG_PENALTY_ON_DISCIPLINE`).

The mirror is maintained manually: `TAG_PENALTY_ON_DISCIPLINE` lives in
both `kb/_row_audit.py` (server-side score) and `unified_courses.js`
(client-side tooltip math). Code comments in each file flag the mirror
dependency.

### Chip severity colors anchor on readiness tiers

The chip's background color grades by `faculty_trust_score`:
- `warn` (red) for < 0.40 — `needs_repair` / `not_ready`
- `mix` (amber) for 0.40-0.65 — `needs_review`
- `muted` (gray) for ≥ 0.65 — `ready` (still informational since tags exist)

This deliberately mirrors `READINESS_TIERS` in `_row_audit.py` so the
chip's color is *the same signal* as the row's faculty_readiness tier.
Curators can scroll the table and see at a glance which rows are red
(act now), amber (review), or gray (probably fine but flagged for
context).

### UCL "Triage:" dropdown — surfacing the cleanup queue

The audit produces 12,858 flagged rows out of 16,309 total — far too many
for sequential review. The Triage filter carves the queue 8 ways:

| Mode | Count | Use case |
|---|---:|---|
| Any audit flag | 12,195 | overview of all flagged rows |
| **3+ findings** | **246** | **high-confidence misassignment subset (start here)** |
| Title mismatch | 692 | targeted cleanup pass on title-vs-discipline |
| TOP mismatch | 838 | TOP cross-validation pass |
| Description mismatch | 77 | small + high-confidence (descriptions are reliable signal) |
| Generic title | 43 | quick pass; usually blank-discipline outcome |
| Seed untouched | 10,169 | broadest bucket — typically batch-Verify via existing UI |
| Cluster issues | 1 | the lone UC-CUR cluster |

The "3+ findings" mode is the strategic tier — rows where the auditor's
rules fire on multiple independent axes are very-likely-wrong. Start
curator review there.

### Adoption column rename: clarity + space-saving

Renamed "Potential Adoption" → "Adoptable". The semantic is "able to be
adopted" (parallel to "Adopted") — short, clear, and shrinks the column
from ~140px to ~84px, giving the Flags column the breathing room to
keep all chips on one line (with `td.uc-flags-cell { white-space:nowrap }`).

UI lesson: when a column header is long, the *column itself* widens to
fit. Shrinking the header (semantically equivalent shorter label) often
frees more space than fighting the layout with CSS.

## Tab rename: "Unified Courses" → "Common Course Reference"

Late in session 4 the user flagged that **"Unified Courses" is being
confused with University of California** (UC) — a real risk given the
audience is CCC faculty + administrators who use "UC" daily for the
4-year segment.

Deeper concern: in CCC, **faculty hold primacy on all curricular matters**,
and there's well-documented sensitivity to AI being seen as making
curriculum decisions for them. "Unified Courses" reads in passive voice
— *the system has unified your courses* — which subtly positions the
machine as actor.

Rename to **"Common Course Reference"** (CCR) addresses both:

- **"Common"** echoes "Common Course Numbering" (AB 1111) — CCC's own
  statewide vocabulary. Faculty trust this term.
- **"Reference"** is the load-bearing word. A reference doesn't make
  decisions — it surfaces information faculty consult to make their
  own decisions. Same posture as a dictionary, glossary, directory.
- No "AI / smart / intelligent / unified / inferred" language in the
  visible name.
- No UC confusion. CCR is unclaimed in CCC's common acronym space.

### Scope of the rename (deliberate boundaries)

**Renamed (user-facing UI only):**
- Dashboard tab button label
- H2 heading + subtitle ("a cross-college course identity reference for
  faculty review")
- README user-facing descriptions

**NOT renamed (internal — preserves bookmarks + the file ecosystem):**
- URL hash: stayed `#unified-courses` (changing breaks saved links)
- File names: `unified_courses_*.js`, `unified_courses.js`,
  `unified_courses_audit_lessons.md`, `kb/coci_minted_courses.json`
- JS globals: `window.CPL_UNIFIED_COURSES`, `window.CPL_UC_*`
- Python identifier `export_unified_courses()`, function comments
- Console-log strings during the cron

**Rationale**: Internal identifiers are stable contracts that
consumers depend on. The cost of renaming them (touching the daily cron's
git-add list, all lazy-load logic, every cross-reference) is high; the
benefit is zero (nobody outside the dev loop sees these). The UI rename
delivers the user value with surgical scope.

### Microcopy follow-on (deferred)

Worth a future pass: soften any UI copy that says "consolidated by the
system" / "machine-inferred" toward "drawn together for faculty review"
/ "suggested for faculty review." Faculty want to see themselves as the
authority, the system as the instrument. Not done yet — flag for next
session.

## Rule 7 revision (post-PR-#87): staging-cleanup phase

After PR #87 merged, the user flagged a sanity-check issue: the
**Common Course Reference** tab shows 92 M-IDs all sharing
`discipline == "Sign Language, American"` but spread across 10
different SUBJ4 codes (ASL/AMSL/DEAF/SIGN/INT/INTR/ACCS/MULT/SL/SNLA).
Plus the 27 single-letter SUBJ outliers from the auditor's
`mid_id_off_scheme` tag.

### Root cause

The 2026-05-22 re-mint synthesized SUBJ4 from each M-ID's **modal
local college subject code**, not from the discipline. Different
colleges use different local subjects for the same discipline. Per
CLAUDE.md §10, this was a *documented* limitation, accepted because
"no authoritative CCN 4-letter subject list exists." The logic isn't
wrong — it's working as documented. The documented behavior produces
the splits.

### Decision: Rule 7 was over-locked

Rule 7 used to say "M-IDs are stable identifiers — don't renumber
them casually." The user pointed out: we're not at the
*faculty-published* stage yet. M-ID file headers say "AI-assisted
STAGING." The whole point of the auditor + the curation tab is to
**clean up before faculty see it**. Re-mints in the staging phase
are exactly the right move.

Reframed Rule 7 (this session, committed on
`claude/rule-7-staging-phase`): re-mints **permitted under the
playbook** ([`docs/coursecontrolnumber_remint.md`](coursecontrolnumber_remint.md))
until faculty publication. The "never bulk renumber" prohibition was
defensive against accidental re-keys; for principled cleanup re-mints
that follow the playbook (dry-run + alias map + Supabase fresh-read
+ atomic land + cron-window), the playbook is the gate, not the
rule.

### M-ID structural invariants (new, also in Rule 7)

Enforced at every re-mint:

1. SUBJ portion is **exactly 4 letters** (folds the 27
   single-letter SUBJ artifacts).
2. Within `id_system == "M-ID"`, **all rows sharing a discipline
   share a SUBJ4** (collapses the 10 SUBJ4 variants per Sign
   Language American).
3. C-IDs and CCN-IDs preserve their official format — external
   authorities, never re-key.
4. New M-IDs consult `kb/discipline_canonical_subj4.json` (TBD —
   created in the next re-mint project) for canonical SUBJ4 per
   discipline.

### Next session (Bruh Max / session 5)

Phase 1e: the SUBJ4-canonicalization re-mint. Build the canonical
map, dry-run the changes, apply under the playbook. First re-mint
in the new staging-phase framing. Scope is roughly:

1. **`kb/discipline_canonical_subj4.json`** — seed from data-modal
   per discipline; surface as a doc or simple tab for curator
   review; expect ~10-15 cases where the data-modal isn't the
   curator's preferred choice.
2. **Dry-run** (`kb/_subj4_dryrun.py`) — produce the diff
   (M-IDs whose SUBJ4 changes), the alias map, the splits/merges
   report, the second-pass validation (every discipline now has
   exactly one SUBJ4; every SUBJ is exactly 4 chars).
3. **Apply** (reusing `_remint_apply.py` patterns) — atomic re-key
   of `coci_minted_*.json` + `coci_articulations.json` +
   `kb/coci_curation.json` + live Supabase `kb_curation.course_id`
   update, all within one 10:17 UTC window.

Estimated 2-3 sessions; step 1 (the canonical map) is the longest
because it's curator-decision-heavy.

After the re-mint, the `subject_collision_signal` audit rule (Phase
1c queued) should fire zero flags — that's the cleanup receipt.

## What's deferred (open follow-ups)

1. **Phase 1b (3/3) — Repair-from-members curate action.** Touches
   Supabase schema (new columns on `kb_curation` for credit_status / top_code
   / typical_units / confidence_override), `_apply_curation.py` extension,
   UCL modal, fresh-read + cron-window. Parked at low immediate value (1
   cluster); build when ≥5 clusters mint.
2. **Phase 1c remaining rules:** `subject_collision_signal`, `unit_anomaly`,
   `merge_into_orphan`, `cluster_title_drift`. Diminishing returns —
   pick up if specific signals matter.
3. **Optional: more sister pairs.** SISTER_PAIRS can be expanded as
   curators flag new noise patterns. Data-driven additions only.
4. **MC-readiness scoring becomes meaningful when SLO ingestion lands
   (Phase 4 of roadmap).** Until then every row sits well below
   `mc_ready` — the strategic message: MC-readiness is the destination,
   not the current state.
5. **CIDx classifier (Phase 5).** When the COCI CTE field is wired in,
   the auditor can surface CTE-eligible rows separately so curators
   prioritize MC packages destined for the CIDx (ASCCC-only) lane.

## Patterns to reuse

- **Calibrate every rule against live data before wiring.** Inline Python
  dry-run, sample top-20 by leverage, verify your test cases land where
  you expect. Caught V1/V2/V3 bag-construction bugs cheaply.
- **Bootstrap classifiers from a trust anchor**, not the population you're
  evaluating. `discipline_source == "subject_map"` rows were the right
  bootstrap set; the Phase B seeds were the target.
- **Data-driven noise suppression.** Run the disagreement-pair audit
  first; encode the high-leverage pairs. Don't guess what's noisy.
- **Derive client-side over inlining metadata.** When the explanation can
  be computed from data the client already has, do that — keeps the file
  small + the explanation in sync with the algorithm.
- **Score tags as compounding signals, not just flags.** A score that
  doesn't depress under multi-tag evidence isn't measuring whole-package
  trust. Wire per-tag penalties from the start.
- **Color-grade the chip by tier so signal pops without numbers.** Anchor
  the color buckets on the same readiness tiers used elsewhere
  (`READINESS_TIERS`) so the UI tells the same story as the data.
- **Mirror server-side constants client-side** when both surfaces need
  them. Document the mirror dependency in code comments in each file.
- **Rule 8 checkpoints**: at every ~100K context, refresh CLAUDE.md /
  kb/README.md / docs/ / README.md. Sessions end abruptly; what's not in
  markdown is effectively lost.

## How to roll back the score change (if it ever comes to that)

The per-tag penalty addition (`2444365`) is reversible — single commit, no
data migration. To roll back: `git revert 2444365` and re-run
`python3 kb/_row_audit.py`. The score model reverts to state-only;
existing tags continue to fire but stop depressing the score.

The audit's tag SET hasn't changed; only the score's *interpretation* of
tags. Downstream consumers (the chip, the Triage filter) keep working —
they read `fts` and `tags` separately. A rollback would just make some
rows score slightly higher than they should.

---

## 2026-05-26 — `unit_anomaly` rule + per-field penalty generalization (Sexy Dexy)

Seventh audit rule landed (PR #140). First **member-level**
cross-validation (vs M-ID-record-level rules that just read aggregated
fields), and first **non-discipline** penalty.

**The pivot.** Initial framing: "flag M-IDs whose `typical_units`
disagrees with the modal member-unit value." Wrote the code, ran the
auditor, got 2,101 flags. Spot-checked 3 — all looked like 50/50 ties
in 2-member M-IDs where my tie-breaking picked the smaller value and
flagged `typical_units` as wrong. Tightened the tie semantics (accept
typical if it's ANY of the tied modal values), got 0 flags. Then
surveyed the data: **16,308 of 16,308 M-IDs have typical_units equal
to one of the modal member values.** The seed script at mint time
already picks the modal — there is no "seed picked wrong" signal
because the seed's algorithm IS modal-pick. The originally-intended
rule was structurally impossible.

**Re-pivoted.** The meaningful signal isn't "wrong pick" — it's
**variance**. When `typical_units` represents fewer than half of
member colleges, the seed picked a minority view because the M-ID
clusters colleges with substantially-varying unit values. That implies
possible over-merge: members may not actually be the same course at
different unit loads. Rewrote `_classify_unit_anomaly` around variance:
fires when the count of members at `typical_units` falls short of strict
majority. Lands at **4,385 flags** — mid-band signal (between
top_discipline_disagreement at 857 and blank_description at 1,733).
71% are 2-member splits like `[3.0, 0.0]` — credit + noncredit drift
in the same M-ID, the real over-merge cases.

**Lesson: survey the data before committing to the rule.** I burned ~3
iterations on tie semantics before stepping back and counting how
often typical disagreed with modal at all. The 16,308/16,308 result
would have killed the rule on the first commit if I'd run the survey
up front. Cheap to do; expensive to skip. Adding to the auditor's
build-time checklist: every new rule should print a "would-fire-on-N
rows" sanity check before its penalty constants are baked in.

**Generalized the penalty mechanism.** `TAG_PENALTY_ON_DISCIPLINE` was
the only per-field penalty map; added `TAG_PENALTY_ON_UNITS` in
parallel, with `_compute_scores` summing both into the shared
`per_field_penalty` dict. The `_score()` helper already supported
per-field penalties (`per_field_penalty={"discipline": x,
"typical_units": y}`) — the discipline-only naming convention was the
constraint. Future per-field penalty maps (TOP, credit_status,
description) follow the same pattern with no further refactor.

**Client mirror.** `unified_courses.js` carries a parallel
`TAG_PENALTY_ON_UNITS` constant + a units-aware `auditTagsTip` that
emits an extra "typical_units penalized −X" line when relevant. Triage
filter dropdown gets a new entry "Unit anomaly (high member-unit
variance)" — the predicate just `indexOf("unit_anomaly") >= 0`. Triage
options stay flat (no nested groupings yet); the dropdown is at 10
options now, still navigable but getting close to where a categorized
picker would help.

**Strategic — what this unlocks.** Now that per-field penalty
generalization exists, queued rules can land more cheaply:
`unit_anomaly` was both the rule AND the refactor; the next rule is
just data. Cluster-related rules (`merge_into_orphan`,
`cluster_title_drift`) still wait for more clusters to mint — low
yield until then. The bigger lever is **a cohort-quality classifier**
on member colleges: when a 2-member [3.0, 0.0] split fires, can we
suggest WHICH member is the over-merge? The 0.0 (likely noncredit) is
the natural suspect, but a curator-facing "candidate to split off"
badge would speed triage materially.

## 2026-05-27 — `merge_into_orphan` rule (Bruh Dec)

Eighth audit rule landed. First **curation-pointer** rule (not derived
from the row's own faculty fields or member aggregates — derived from
the curation overlay's `merge_into` edge). Fires when a curation
entry's target doesn't resolve to anything the auditor recognizes.

**The framing.** Bruh El left this in the menu as "small PR; cost a
half-hour. The rule type that's been queued for a while because no
session committed the time." Right call to ship it as a warm-up — the
per-field penalty generalization from `unit_anomaly` already paved the
implementation path, so the rule itself was about 30 lines of
classifier + 4 lines of wiring. Most of the time went to the survey
(what counts as a valid target?), the docs (CLAUDE.md tag inventory +
phase roadmap), and the UI mirror (chip label + triage option).

**Survey first.** Per the `unit_anomaly` lesson — every new rule
should print "would-fire-on-N rows" before its constants bake in.
Current data: 7 curation entries, 3 carry `merge_into`, all 3 point
to `UC-CUR-MPG029OM`. Zero orphans today. Confirmed the rule is
**preventive infrastructure**, not a cleanup pass.

**Valid-target definition.** A `merge_into` target is RESOLVABLE iff:
- It's a key in `coci_minted_courses.json` (M-ID exists), OR
- It's a key in `coci_minted_singletons.json` (singleton exists), OR
- It starts with `UC-CUR-` (synthetic cluster id; self-defining by
  construction — pointing to a UC-CUR-* IS what makes it a cluster).

Skipped: self-pointers (cycle bug, different rule); C-ID / CCN
reference anchors (not loaded by the auditor; a typo'd official-id
target is rare enough to defer until we wire those catalogs in).

**Tag attaches symmetrically.** The same `_curation_orphan_tags()`
helper runs in both the M-ID loop and the Cluster loop in `main()`.
Clusters can chain (their own curation entry with its own
`merge_into`), so an orphan on a cluster row catches a broken
cluster-chain. End-to-end test with two synthetic orphans (one on an
M-ID, one on a cluster) confirmed both fire.

**No per-field penalty.** Unlike `discipline_*` rules (penalize
`discipline`) and `unit_anomaly` (penalizes `typical_units`),
`merge_into_orphan` is a curation-pointer integrity signal that
doesn't reflect on any specific faculty field. The tag surfaces in
the chip + triage; readiness scoring is unaffected. Documented inline
near the `TAG_PENALTY_ON_UNITS` block so future maintainers don't
look for a penalty entry that intentionally isn't there.

**UI mirror.** `unified_courses.js` got three updates: the
`AUDIT_TAG_LABELS` entry, the new Triage option ("Orphan merge target
(dangling pointer)"), and the matching `TRIAGE_PRED` predicate. No
penalty mirror needed (rule has no per-field penalty); `auditTagsTip`
already lists every tag's label in its `—` section, so the chip
tooltip is self-explanatory.

**What this leaves open.** `cluster_title_drift` is the last queued
Phase 1c rule. Diagnostic value is low until more clusters mint — at
1 cluster, there's nothing to detect drift against. Picking it up
won't pay off until cluster count crosses ~5–10. The bigger lever
remains the cohort-quality classifier teased in the `unit_anomaly`
section: when a 2-member [3.0, 0.0] unit split fires, suggest WHICH
member is the over-merge so curators can split it off in one click.

**Mini-lesson on curation-pointer rules.** Until this rule, every
auditor signal was derived from the row's own data (its discipline,
its description, its TOP code, its member units). `merge_into_orphan`
is the first signal derived from the row's **relationships** — its
curation-overlay pointer to another row. The `_curation_orphan_tags`
helper is a clean separation: record-derived tags stay in
`_tags_for_mid` / `_tags_for_cluster`; curation-derived tags grow in
the new helper. Future curation-pointer rules (e.g. cycle detection,
title-drift between source and merge_into target) plug into the same
helper without touching record-tag code.

---

## 2026-05-29 — `member_top_divergence` (Session 18, the cross-discipline over-merge detector)

**Trigger.** Sam, opening a CCR cleanup workstream, screenshotted a Cluster
row (`UC-00987` "Ethics and Leadership") and asked to "track down the error."
Tracing it: the cluster grouping was sound (two CRIM M-IDs), but one level
down the M-ID minting had over-merged — `CRIM M1231` consolidated Diablo
Valley's `ADJUS 126` (Administration of Justice, TOP 2105.00) with Mission
College's `HOC 62` + `RNB 42` (Registered Nursing, TOP 1230.10) purely
because the normalized title matched. Root cause: `_seed_coci_minted_mids.py`
grouped by normalized title with **no discipline/TOP guard**; generic titles
are the failure mode.

**The gap this rule closes.** `CRIM M1231` carried only `seed_untouched_discipline`
— the *worst* over-merge in the cluster slipped through every strong signal.
`top_discipline_disagreement` missed it because that rule checks the M-ID's
single *representative* TOP code (2105.00, which matches the assigned Admin-of-
Justice discipline) — it never looks at the member spread. `unit_anomaly`
missed it because 1.0 units was a 2/3 majority (the rule needs <50%). So the
auditor was structurally blind to the M1231 pattern: **members diverge, but
the representative happens to match.** That's the gap `member_top_divergence`
fills — it's the first rule keyed on the *distribution of member TOP codes*,
not a single representative.

**Measure-first paid off (again).** The standing count for "cross-discipline
over-merge" was implicitly `top_discipline_disagreement` = 857, but that
measures a different, weaker thing. Prototyping the real metric before
committing a threshold revealed the honest population and let me calibrate:

| Cut | Count | Catches M1230? | M1231? |
|---|---|---|---|
| ≥2 two-digit divisions (any split) | 1,995 | yes | yes |
| ≥2 divisions, 2nd division ≥2 members | 417 | **no** | **no** |
| **≥2 divisions, minority share ≥ 0.30** | **1,299** | **yes** | **yes** |
| plurality division ≠ assigned (map-based) | 359 | **no** | yes |

The "2nd division ≥2 members" cut is the intuitive one and it's *wrong* — it
misses both motivating cases (their minority division has 1 member). The
map-based cut misses M1230 (Admin Justice IS the plurality; Law is the stray)
and leans on the incomplete TOP→discipline map. **Minority-share ≥ 0.30** is
the sweet spot: a 9-vs-1 split (0.10) is a lone TOP miscode and doesn't fire;
a 2-vs-1 (0.33) or 1-vs-1 (0.50) does. Of the 1,299, **736 (57%) carry no
other strong signal** — the measured value-add — and **255 are "mis-disciplined"**
(the assigned discipline isn't even the members' plurality division;
`MUSI M1512` "Independent Projects" labeled Music but plurality Engineering).

**The 2-digit division is load-bearing.** TOP codes wobble within a division
college-to-college (CLAUDE.md §9: ~52% of M-IDs are TOP-mixed, "coarser TOP
digits are more stable"). Grouping at the 2-digit *division* — not the 4-digit
program or 6-digit code — is what keeps this clean: cross-division divergence
(12xx Health vs 21xx Public/Protective) is the real over-merge; within-division
wobble (2105.00 vs 2105.50) is noise and never fires. A bonus falls out: most
sister-discipline pairs that `top_discipline_disagreement` needs `SISTER_PAIRS`
to suppress (Kinesiology/PE both 0835, CIS/CompSci both 07, Nursing/LVN both
1230, Business/Office-Tech both 05) **share a division**, so this rule never
fires on them — zero suppression list needed. A few cross-division sisters
(Art↔Multimedia 10↔06) survive; folded into the calibration follow-on.

**Mini-lesson — match the signal to the mechanism, not the symptom.** Both
`unit_anomaly` and `top_discipline_disagreement` *incidentally* catch some
over-merges (M1230 fires `unit_anomaly` because its units happen to be all-
distinct). But neither is keyed on the actual mechanism — members from
different program areas. A rule keyed on the symptom catches the easy cases
and misses the clean ones (M1231). Keying on the mechanism (member TOP
distribution) catches the class. When a rule "sort-of works," check whether
it's measuring the cause or a side effect.

**Implementation — mirrors `unit_anomaly` exactly.** `_build_mid_top_divergence(memberships)`
pre-builds `{mid: {fams, labels, n}}` for ≥2-division M-IDs (keyed like
`_build_mid_unit_modal`); `_classify_member_top_divergence(rec, mid_top_div)`
applies the 0.30 floor; threaded through `_tags_for_mid` via a new
`mid_top_div=` param. Penalty −0.15 on the discipline field (parallel to its
sibling `top_discipline_disagreement`; conservative for a v1). Report-only
`audit_detail` is attached to the full card (not slim `latest.json`) so the
MD report can render a dedicated worst-offenders table with division splits +
★ mis-disciplined flag, ranked mis-disciplined-first. Client mirror in
`unified_courses.js`: penalty in `TAG_PENALTY_ON_DISCIPLINE`, tooltip label,
a new `Triage:` option ("Cross-discipline over-merge (member TOP)"), + the
`QS_TRIAGE` whitelist entry.

**Current state + strategic roadmap.** This is a **measurement instrument**,
not a fix — the deliverable was the count + ranked worst-offender queue so
the team can pick the cleanup *lane* on evidence. The fix is a genuine fork:
(a) **curation** — re-discipline / split worst offenders via the tab +
Supabase overlay (additive, safe, but the overlay can't cleanly *split* an
over-merged M-ID today), vs. (b) **discipline-aware re-mint** — fix
`_seed_coci_minted_mids.py` to never conflate across divisions, re-mint under
Rule 7 + the playbook (dry-run, alias map, atomic land). The root cause is in
the minter, so (b) is the durable fix — but only justified once the count +
shape say the population is systemic (it is: 1,299, 736 invisible). The next
concrete step is Sam's call between curate-now and scope-the-re-mint.

**Calibration follow-ons (next session, if pursued).** (1) Penalty may want
to scale by severity — the 255 mis-disciplined cases (assigned ≠ plurality
division) are provably wrong and could warrant a stronger dock than the
uniform −0.15; some high-corroboration over-merges (MUSI M1512, 28 members)
still score 0.88 "ready" because one −0.15 dock can't move a well-populated
row. (2) A few cross-division sister pairs (Art↔Multimedia) could get a small
family-pair suppression if curators report them as noise. (3) The auditor
flags the M-ID; surfacing the same signal on the parent `coci_unified_courses`
cluster rows (which the auditor doesn't currently score) is a follow-on if
curators prefer browsing clusters. (4) The teased cohort-quality classifier —
when this fires, suggest WHICH members are the intrusion (the minority-division
ones) so a curator can split them off in one click — pairs naturally with the
`unit_anomaly` "which member is the over-merge" idea.

---

**See also:** [`CLAUDE.md §11`](../CLAUDE.md) for the M-ID lifecycle +
MC vs TMC framing + roadmap table; [`kb/_row_audit.py`](../kb/_row_audit.py)
for the implementation; [`unified_courses.js`](../unified_courses.js) for
the UCL surface;
[`docs/coursecontrolnumber_remint.md`](coursecontrolnumber_remint.md)
for the re-mint playbook this auditor's calibration discipline mirrors.

## S811 SkyPlover (2026-12-15): the card description that two re-mints dropped

Sam (Dec 14): *"check whether we have any and /unblock where possible"*, on COBIx's package `cobix/handoff-20261214`
(fae1860, `handoffs/20261214/blank-descriptions/`). The lane paragraph as it was first written:

**S811 SkyPlover (2026-12-15, Sam's Dec 14 asks): blank course descriptions and Not complete yet.** **LIVE (#4816):** the re-mints never carried a description, so every card in `kb/coci_minted_courses.json` read null; `kb/_card_descriptions.py` fills a blank card from its members' COCI CatalogDescription (the most common text; on a tie the longest under 1,000 characters from an active course; confidence 95), `_zband_retire_apply.py`, `_remint_apply.py` and `_row_audit.py` keep the field, and `commons-data-main.yml` runs the fill inside `rebuild()` (#4822 moves it there so a lost push race keeps it). 5,031 cards filled; 326 collected descriptions in `kb/reference/local_course_descriptions.json` (300 public, 26 not); 614 cards marked *No public catalog description found (legacy course)* at 0 (`legacy_no_public_description`); the to-do counts a card only when no member has a description: 5,303 before, 537 after (target about 441; the rest wait on reads). **HELD by the sandbox network:** the 164 public outlines (119 currIQunet, 11 Grossmont, the SDCCE 2011-12 PDF) and the 5-row Peralta sample, flagged `public_outline_found_not_read`, two hunt rows in `kb/reference/area_hunt_seeds.json` (recheck 2026-12-16); NOCE `noce_catalog_archive_not_read`. **LIVE (#4818):** the Collect card splits Not complete yet into still to pass, collected with a gap and set aside; the next census fills it. **NEXT:** #4822 through COBIx; read the outlines and the Peralta sample from a runner; check the to-do reads about 537 after the daily run.

**Learned.** A field a re-mint does not name is a field the re-mint deletes: `_zband_retire_apply.py` and
`_remint_apply.py` built each card from a fixed key list, so `description` read null on all 5,303 cards while 12,512
local courses held the text in COCI. The fix lives where the card is built, and `_row_audit.py` now keeps the field, so
the next re-mint cannot drop it again. Counting a card blank only when no member has a description took the to-do from
5,303 to 537 without one fetch. A fill staged once before a retry loop is lost on the loop's `git reset --hard`; it
runs inside `rebuild()` (#4822).
