---
title: Exhibit Canonicalization — Decisions & Lessons (credential-identity layer)
date: 2026-05-24
last_updated: 2026-06-04
session: 6 (Bruh Hex), updated through 8 (Octaman), 10 (Sexy Dexy), 11 (Bruh El), 12 (Bruh Dec), 30–31 (CER triage), 32 (CER refinement + merge tool)
status: ACTIVE — Session 32 added the existing→existing credential MERGE tool (kb/_merge_credentials.py); CER UI refinements shipped (#284/#285/#286)
tags: [exhibit-canonicalization, credential-identity, audit, kb, eacr, rename-promotion]
artifacts:
  - kb/unified_titles.json
  - kb/credentials.json
  - kb/_audit_exhibits.py
  - kb/classify_exhibits.py
  - kb/_flag_hinky_exhibits.py
  - kb/_curation_credentials_01.py
  - .claude/skills/exhibit-canonicalization/SKILL.md
  - docs/exhibit_unification_vision.md
  - kb/exhibit_audit/{latest.json, <date>.md}
related:
  - CLAUDE.md §9 (EACR Exhibit Identity — current state, future direction)
  - kb/README.md (KB schemas + identifier precedence)
  - docs/subj4_canonicalization_remint_lessons.md (the course-identity sibling layer)
  - docs/unified_courses_audit_lessons.md (the kb/_row_audit.py pattern this auditor mirrors)
prs: [TBD — PR-A in flight, PR-B queued, PR-C deferred]
---

# Exhibit Canonicalization — Credential-Identity Layer

This is the lessons doc for the **credential-identity** workstream — the
synthetic layer above MAP's freehand exhibit titles that collapses title
drift into unified credential names. Sister workstream:
[`docs/subj4_canonicalization_remint_lessons.md`](subj4_canonicalization_remint_lessons.md)
covers the **course-identity** layer (M-IDs, C-IDs, CCN-IDs); this one
covers credentials (Industry Cert / AP / POST / IBEW apprenticeship /
JST / Cx generic buckets / …).

Design doc (the why): [`docs/exhibit_unification_vision.md`](exhibit_unification_vision.md).
Operational rules: [`.claude/skills/exhibit-canonicalization/SKILL.md`](../.claude/skills/exhibit-canonicalization/SKILL.md).

## What this is

Each raw MAP exhibit title (`View_ArticulatedMAPExhibits_APIDataset`) gets
classified into three synthetic fields with per-field confidence:

| Field | Storage | Curated key |
|---|---|---|
| `unified_title` | `kb/unified_titles.json` | `raw_title` |
| `issuing_agency` + `training_agency` | `kb/credentials.json` | `unified_title` → list of issuer records |

The classifier is `kb/classify_exhibits.py` (Phase 3 batch) — sends each
distinct raw title to Claude with the skill's decision rules as the system
prompt, caches the result, never re-classifies a row whose `reviewed_at`
is set. Quality flagger `kb/_flag_hinky_exhibits.py` adds
`quality_flag: "suspect_course_as_exhibit"` to the ~200 Modesto-JC-pattern
data-entry artifacts where colleges typed "Industry Certification" for
something that's actually a course with no associated credential.

## 2026-05-24 baseline audit (the work shipped this checkpoint)

`kb/_audit_exhibits.py` — re-runnable read-only auditor, modeled on
`kb/_row_audit.py`. Walks the credential layer, surfaces what's stale,
low-confidence, or suspect. Outputs to `kb/exhibit_audit/{latest.json,
<date>.md, <date>.full.json}` (the full breakdown is gitignored, same
pattern as row_audit).

**Headline numbers (2026-05-24):**

| Metric | Value |
|---|---|
| Raw titles classified | 3,217 |
| Distinct unified titles | 1,969 (61.2% compression) |
| Singleton unified titles (1 raw → 1 unified) | 1,575 (low compression value) |
| Credential records | 1,991 across 126 distinct issuers |
| Titles `reviewed_at` set | **0** ⚠ |
| Credentials `reviewed_at` set | 16 |
| Unclassified raw titles in current MAP | **194** (re-classification backlog) |
| Stale KB entries (no longer in MAP) | 155 |
| `suspect_course_as_exhibit` flags | 200 |
| `agency_name_collision_signal` (canonicalization opportunity) | 211 |

**Title confidence distribution:**

| band | count | % |
|---|---:|---:|
| 0.95–1.00 | 836 | 26.0% |
| 0.80–0.94 | 1246 | 38.7% |
| 0.60–0.79 | 882 | 27.4% (review queue) |
| 0.40–0.59 | 220 | 6.8% (high-priority triage) |
| <0.40 | 33 | 1.0% (lowest — usually course-code-as-title artifacts) |

**Active audit rules:**

- `low_confidence_title` / `very_low_confidence_title` — confidence_title
  in the 0.60–0.79 / 0.40–0.59 bands respectively.
- `low_confidence_issuer` / `very_low_confidence_issuer` — same for
  `confidence_issuer`.
- `low_confidence_trainer` / `very_low_confidence_trainer` — same for
  `confidence_trainer` (fired only when `training_agency` is non-null).
- `agency_name_collision_signal` — issuer-name pairs where one's token set
  is a proper subset/superset of another. Often catches the same agency
  under two spellings (e.g. `Google` vs `Google LLC`) AND genuinely
  different orgs with overlapping name patterns (e.g. American Council on
  **Exercise** (ACE) vs American Council on **Education** (ACE) —
  different orgs, same abbreviation; surfacing both is desired so a
  curator can verify before any consolidation).
- `suspect_course_as_exhibit` — pass-through from `_flag_hinky_exhibits.py`.
- `blank_unified_title` — sanity-check; should always be 0.
- `unclassified_in_map` — raw title exists in current MAP but not in KB.
- `stale_kb_entry` — KB entry no longer in current MAP data (low priority).

A `null_issuer_with_high_confidence` rule was scoped and then **dropped**
because it fired on 626 records — 99% of which are legitimate
local-college Cx / portfolio buckets where null issuer is semantically
correct, not a data quirk. The classifier confidently marks them null;
that's by design. Lesson: audit rules need to be calibrated against the
actual data shape, not the abstract idea of "what could go wrong" — a
600+ noise-tag count drowns the actionable signals.

## Current state — what's done, what's not

| Vision-doc phase | Status |
|---|---|
| 1. Skill + prompt | DONE (2026-05-18) |
| 2. KB seed (50 hand-curated) | DONE (2026-05-19) |
| 3. Full first-pass classification (3,217 titles) | DONE (2026-05-20) |
| **3.1 Audit baseline** | **DONE (2026-05-24, this checkpoint — PR-A)** |
| 4. Pipeline integration — EACR groups by unified title | **NOT DONE** (architecturally significant; deferred — see roadmap below) |
| 5. UI — curator-facing surface (Credential Reference tab) | **NOT DONE** (PR-B, queued for this session) |
| 6. Quality loop — review workflow / periodic re-classification | **PARTIAL** — the classifier supports `--reclassify` and never overwrites `reviewed_at` rows; no UI yet for marking rows reviewed |

**Pipeline coupling today.** `excel_to_dashboard.py` does NOT read
`unified_titles.json` directly when building the EACR table — that table
still groups by `(raw title, CPL Type, Collaborative Type)` per
`_build_statewide_adoption()` (~line 3944). The unified-title field is
consumed indirectly via `kb/coci_articulations.json` (Phase 3 of the
course-identity workstream inlines the unified_title there), which feeds
the "Articulations by Unified Course" CPL Analytics card. So we get the
benefit of unified-title grouping in *one* card today, but the headline
EACR cards still suffer from title drift.

**Daily-cron coupling: none.** `kb/unified_titles.json` and
`kb/credentials.json` are committed static artifacts. The classifier is
not on the daily schedule; new raw titles flowing in from MAP land in the
audit's `unclassified_in_map` queue until the classifier is run.

## Strategic roadmap (Session 6 → next)

| Phase | What | When |
|---|---|---|
| **PR-A** | Audit baseline + this lessons doc + .gitignore + classifier re-run on the 194 unclassified-in-MAP titles | **In flight (this checkpoint)** |
| **PR-B** | **Credential Reference tab** (working title) — top-level dashboard tab modeled on the CSC tab. Read-only MVP first: list every unified_title with raw-variant count, issuer, confidence band, quality_flag, "also entered as…" disclosure. Filters: confidence band, issuer, flagged-only, blank-only. Allowed-reviewers auth + synthesized `kb_curation` namespace (`_UNIFIED_TITLE::<raw_title>` / `_CREDENTIAL::<unified_title>::<issuing_agency>`) so no new Supabase tables are needed. Two-stage curation workflow (initiated → validated) added if the MVP lands clean. | Queued — Session 6 |
| **PR-C — DEFERRED** | **EACR Phase 4 re-pivot** — change `_build_statewide_adoption()` grouping key from raw title to unified title (and probably to `(unified_title, issuing_agency, …)` per vision doc §6.1). **Architecturally significant** (changes headline EACR adoption numbers; 3,274 cards → ~2,000 est.). Treated like the course-identity "Approach B" (CLAUDE.md §9) — scope before any build. Probably its own session. | Deferred |
| Phase 6 | Quality loop — make classifier runs cron-scheduled OR add a "reclassify-on-demand" button to the curator tab (reviewer-gated). Add `validated_at` two-stage curation per the CSC tab pattern. | Parked |

## Patterns to reuse from sibling workstreams

The credential layer arrives at this milestone roughly where the
course-identity layer was pre Session 5 — data laid down, no curator
surface, pipeline only partially consuming. Patterns that worked there:

1. **Curator tab UX shell.** `canonical_subj4.js` + the new `cs-*` CSS
   namespace + the toolbar/body separation (toolbar built once, body
   re-renders) gives a clean template. The Credential Reference tab
   should reuse the same pattern — filter dropdown, native-datalist
   typeahead, sortable columns, Variants modal.
2. **Synthesized key namespaces in `kb_curation`** (no DDL needed). The
   CSC tab uses `_CANON_SUBJ4::<discipline>`; mirror it with
   `_UNIFIED_TITLE::<raw_title>` for unified-title overrides and
   `_CREDENTIAL::<unified_title>::<issuing_agency>` for issuer/trainer
   edits. Both go into the existing `kb_curation` Supabase table.
3. **Two-stage curation (initiated → validated).** Same column shape as
   the CSC tab (`reviewed_at` / `reviewed_by` for stage 1,
   `validated_at` / `validated_by` for stage 2, both gated on the
   allowed-reviewers list). Now that the CSC tab's UI label is
   **"Initiated"** (not "Reviewed") — PR #112, this checkpoint — the
   Credential Reference tab should ship with the same vocabulary from
   day one.
4. **`⚙` provenance badges + `⚠ N` audit chips.** CCR rows carry both;
   Credential Reference rows should too — `⚠ N` showing the audit tag
   count, `⚙` showing the confidence-band signal.
5. **Pending-sync indicator.** The CCR tab's "⟳ N edits awaiting daily
   sync" indicator (diffed against `committed_curation`) is a curator
   trust pattern. Apply it here once the curator-write path exists.

## Risk hot-spots when picking up

- **PR-C (EACR re-pivot) changes adoption numbers.** Treat like Approach
  B in CLAUDE.md §9. Scope-first session before any build.
- **`kb/coci_articulations.json` already inlines `unified_title`.** Any
  unified-title rename (e.g. consolidating "EMT Certification" variants)
  ripples there. If we ever do a credential-layer re-mint, the same
  re-mint playbook (`docs/coursecontrolnumber_remint.md`) discipline
  applies: dry-run first, alias map committed, fresh-read at write-time,
  atomic land within one cron window.
- **Modesto JC `suspect_course_as_exhibit` (200 rows)** needs college
  outreach to resolve, not data work. Surface them in the curator tab so
  a reviewer can mark "yes this is a course, not a credential" and the
  EACR can downstream-filter or visually flag those cards.
- **194 unclassified-in-MAP titles** — re-running the classifier requires
  an `ANTHROPIC_API_KEY`. Estimated ~$1–3 with cache (system prompt
  cached after first chunk). Either set the env var in the Claude Code
  on the web env-vars panel and re-run via web session, or run
  `python3 kb/classify_exhibits.py` locally.

## Next concrete step

Land PR-A (this checkpoint), then start PR-B — the **Credential
Reference** tab, read-only MVP first. The auditor surfaces the queue;
the tab gives a curator a place to work it.

---

## 2026-05-24 through 2026-06-04 — moved to the archive

PR-B, PR-D, the Cred-Ref PR-1 through PR-5b series and Sessions 8 through 32 moved verbatim to
[`exhibit_canonicalization_lessons_archive.md`](exhibit_canonicalization_lessons_archive.md) on 2026-10-18.

## 2026-07-07 — the stuck triage session: moved to the archive (S649 compaction)

The token-expiry root cause and the fold's supersede lane moved verbatim to [`exhibit_canonicalization_lessons_archive.md`](exhibit_canonicalization_lessons_archive.md) on 2026-11-14.

## 2026-07-07 (continued 7) — Session 104: moved to the archive (S814 compaction)

Verbatim in `docs/exhibit_canonicalization_lessons_archive.md`, *Moved from the lessons doc (S814 full checkpoint)*.

## 2026-07-08 — continued 8 (Session 105, SkyClose): the truncated-read bug, the missing-issuer lane, and the glass pass

**The "didn't save" mystery — one bug, three symptoms.** Sam reported (a) a
set of hand-completed fire certs that "did not save" via Save All, (b) "113
show on the list even though they've been saved", and (c) the 10-Key "＋ set
doesn't work". Root cause for (a)+(b): **PostgREST caps every response at
1,000 rows and returns them in ARBITRARY order** — the worklist overlay had
grown to **1,200 `_UNCLASSIFIED::` rows**, so each unpaginated
`fetchUnclassOverlay()` silently dropped a *different* ~200-row tail and
already-saved assignments rendered as "needs triage". The fire certs HAD
saved. Fix: `fetchAllRows()` — Range-header pagination over a stable
`order=course_id.asc,field.asc` until a short page — wired into BOTH overlay
fetchers (the `_CREDENTIAL_REVIEW::` one would have hit the same wall the
moment the new issuer lane started writing hundreds of overrides).
`tests/cer_overlay_pagination.test.js` pins it with a 1,200-row fixture.
Durable pattern: `docs/kb-notes/methodology-paginate-postgrest-reads.md`.

**(c) was real and worse than it looked:** the `_CREDENTIAL_REVIEW::`
namespace held **ZERO rows** — Sam's Session-104 "Proctored Testing Center"
save never landed anywhere (Supabase 0, overlay `count: 0`, credentials.json
still null), even though the whole path passes in jsdom. Production cause
unrecoverable (most likely an auth-window blip during his 4-hour triage);
response: made the path *observable and direct* — "＋ set" now jumps STRAIGHT
into the Curate panel's issuer edit input (previously a click with the panel
already open did nothing = "the + doesn't work"), edit-mode scrollIntoView +
focus, and his 10-Key pick was seeded server-side
(`session105-skyclose@bot`) so Mode A2 folds it canonically on the next cron.

**Save-All contract corrected:** the old bulk read only `.cr-wl-preseeded`
rows, silently skipping hand-completed ones — exactly Sam's fire-cert
workflow. Now **"Save all filled shown"** saves every shown, still-unassigned
row with a filled title (what-you-see-is-what-saves), failures mark the row
`⚠ cr-wl-save-failed` + flip its button to *retry* (a partial batch can never
pass silently), typed-but-unsaved input survives re-renders via
`state.wlDraft`, and a newly typed issuer lands in the datalists immediately
(`addIssuerOption`) — Sam's "the list should update dynamically".

**The missing-issuer triage lane (Sam: "exhibits that don't have an issuing
agency [should] pop on the Triage list"):** the worklist gained a second
section over the **1,130 null-issuer classified credentials** (own
`cr-ni-table`/`cr-ni-row` classes so the two lanes never mix). Saves write
the standard `issuing_agency_override` → Mode A2 promotes into
credentials.json; **an empty-box Save is the explicit "no formal issuer
(local exhibit)" verdict** (button relabels to *Save "no issuer"*).
`kb/_preseed_null_issuers.py` staged **978 of 1,130** into
`kb/issuer_preseed.json` (cx→CCC 749 · course-as-exhibit "" 169 · family 31
receipted · local-hs "" 29; **residual 152** = apprenticeship-articulation
rows held for DIR DAS confirmation per the Ironworkers precedent + Military/
Standardized-Assessment judgment calls). The family lane was tightened twice
during authoring — single-token anchors only for brand-shaped tokens, bigrams
need ≥2 corroborating siblings — after "Child…"→CDA-council and
"Database…"→ACE over-reaches surfaced in the receipt. Verifier:
`kb/_verify_issuer_preseed.py` (19 checks). Bulk save in the lane saves
filled rows + only the ""-STAGED empties (mass no-issuer needs staged
intent). ⚠ el() allowlist gotcha rediscovered: a new `data-*` attribute must
be added to the builder's fixed-name list or it silently never renders
(`data-ut` cost an hour).

**The glass/light pass (Sam: "no black headers or chips; dark headers → dark
CO blue" + "the triage form is nicer than the main CER" + "rows are too
tall"):** `--navy-primary` remaps to INK (#1C1C1A) since the retheme, so
every `background:var(--navy-primary)` header rendered black — swapped to
`var(--seal-blue)` (#002F6D) across both HTMLs (CER/CCR/CSR table th, export/
action buttons, toasts, kbcs chrome, hamburger, Element-Map button), the
generator's budget-table header row, and the injected CSS of cpl_news/
map_users/sierra_training/tmc_builder (the funding tab's Session-3 precedent,
now COBI-wide). The **Curate panel's black label boxes** were the main
table's sticky `th` rule bleeding into the panel's `<th>` labels
(`.cr-table th` background + slate text = black-on-black) — neutralized via
higher-specificity injected CSS. Row height: `.cr-title-cell` max-width:32ch
lifted (min-width:30ch), title chips forced onto ONE hidden-scrollbar row,
td padding tightened. Suite: **142 files green** (2 new; preseed test
rewritten to the new bulk contract).

## 2026-07-08 — continued 9 (Session 106, SkySeal): Rule 5f — the school IS the agency, and the issuer lane grows title editing + context

**Sam's four asks (verbatim intent):** (1) edit the pre-seeded exhibit title
IN Triage — "quite a lot of trouble" to flip to the main CER, search, and
Curate; (2) see the original (raw) title and originating college in Triage so
the process completes in one place; (3) a standing rule for HS-course
Cx exhibits: strip the school from the title, make it the ISSUING agency —
and generalize to any HS / noncredit / ROP / adult-school course earning
credit via Cx or portfolio, with issuer and training agency **defaulting to
the same school**; (4) re-run the pre-seed over all such rows.

**Rule 5f codified** (SKILL.md, after Rule 5e): strip the trainer from the
title (the course/pathway remains — `AB MILLER HIGH SCHOOL- Business and
Finance` → `Business and Finance`), school = issuer = trainer by default, an
EXISTING real issuer (PLTW via an ROP) is never overwritten (school stays
trainer-only), Rule 5c's issuer-CCC line now yields to 5f whenever a school
is identifiable, and two schools entering the same course = ONE title with
issuer as the discriminator (Rule 4 multi-issuer shape). **Per-credential
grain caution baked into the rule:** a unified identity whose raw variants
span SEVERAL schools (EMT-405: Fontana HS + Kaiser HS + Baldy View ROP +
Learn 4 Life) takes NO single-school default — the first-draft extractor
"found" Fontana because it could only parse 2 of the 9 variants, a
partial-signal trap now guarded by the unanimity check (`school_of()`:
every variant must name the SAME school, else raw-conflict/raw-partial →
no default).

**The pre-seed redo (ask 4):** `kb/_preseed_null_issuers.py` rewritten to
plan schema v2 — entries may stage `title` + `trainer` beside `issuer`;
`issuer: null` = "don't touch the issuer" (the `resurface: true` cohort:
issuer-carrying rows surfaced for title/trainer cleanup only). The
Session-105 `local-hs` ""-verdict lane is RETIRED — its rows now stage the
school. Run: **989 staged** over the 1,129-row null-issuer queue —
local-trainer **74** (59 school-as-issuer+trainer, 51 title strips, 3
resurface) · cx→CCC 717 (now explicitly "no local trainer identifiable") ·
course-as-exhibit "" 167 · family 31 · residual 143. Title derivation strips
decoration from the EXISTING unified title (safer than re-parsing raws);
school extraction precedence trainer-field > unanimous-raw-parse >
title-decoration; "HS" counts only after a proper noun and never before a
digit (`Basic Arrhythmias HS 081 Cx` — Health Science, not a school).
Verifier rewritten: `kb/_verify_issuer_preseed.py` (25 checks, incl. the
issuer==trainer invariant and never-rewrite-a-real-issuer).

**The issuer lane grows up (asks 1+2, credential_reference.js):** each
`cr-ni-row` now carries an editable **unified-title input** (prefilled staged
title > current display; saves `unified_title_override` — display-only until
PR-5b), the **raw college-entered title(s)** (mono `cr-ni-rawline`), and
**originating-college chips** (auditor-stamped per raw title — classified
`title_cards` now carry `colleges` too, populating at the next auditor run
with the PII-purged CustomReport; falls back to articulation-derived earning
colleges meanwhile). One Save writes up to three overrides
(title/issuer/trainer — `laneJobsFor()`); the staged trainer FOLLOWS an
issuer edit when the plan staged them the same ("both default the same");
a resurface row's Save never writes an issuer unless Sam actually changed
it; bulk save inherits all of it and reports per-kind counts in its confirm
(empty issuers still bulk-save ONLY when ""-staged). `issuerQueue()` widened
with a convergence rule: a resurface row leaves the lane once its staged
title/trainer match reality or an override lands.

**Canonical promotion:** Mode A2 (issuer) already existed; added **Mode A3 —
trainer promotion** to `kb/_apply_credential_review.py`: fill
`training_agency` when null on the first record, never overwrite, receipted
in the run report. Title renames stay recorded-not-applied (Mode B) — the
CER shows the display rename; the real KB re-key remains PR-5b with the
re-mint playbook. Display-title duplicates across schools ("Business and
Finance" ×2 with different issuers) are the intended Rule-4 interim shape
until that re-key merges them.

**Suite: 142 files green** (`cer_issuer_lane.test.js` rewritten — 38
assertions covering title-edit save, the three-override write, the
resurface never-rewrite guard, raw/college context, and the widened queue).

## 2026-07-08 — continued 10 (Session 106, SkySeal): Rule 5c mechanized — the pre-seed now stages student-searchable TITLES

Sam, poking the new Triage equipment: "We are doing this work to make it as
easy and simple as possible for prospective students to find CPL that matches
their experience" — so the cx-lane pre-seeds should stage TITLES too, per the
Rule 5c course-identity precedence (C-ID/CCN/common-COCI title FIRST; M-IDs
still excluded — "many MIDs are not merged with common titles yet"). His four
worked examples became the spec: discipline-prefix strip ("Administration of
Justice — Community Relations" → "Community Relations"), the Lemoore HS row
validated Rule 5f, and the East-LA code rows ("Administration of Justice 049",
raw "ADM JUS 049") demanded a COCI lookup → local title or aligned C-ID/CCN.

**Built as `enrich_titles()` in `kb/_preseed_null_issuers.py`, REUSING the
`_suggest_unclassified.py` machinery** (one definition of `build_coci_index` /
`parse_course_refs` / the title-sanity guard — the two scripts can't drift):

- **COCI code lookup, college-scoped**: parse the local course code from the
  raw variant, join `(College, SUBJ, NUM)` via the row's ARTICULATING colleges
  (for a local Cx exhibit the articulating college IS whose catalog names the
  course), fall back to the global key only for unanimity-gated CCN/C-ID tiers
  or a ≥60%-dominant modal title. Tier order CCN > C-ID > local COCI title.
  SHOUTING-CASE catalog titles are title-cased (`_polish_title` — roman
  numerals + a small acronym allowlist preserved): "NARCOTICS AND VICE
  CONTROL" → "Narcotics and Vice Control".
- **Discipline-prefix strip**: `<exact MQ discipline> — <content>` sheds the
  prefix (240-name MQ vocabulary; content must carry real words; school-
  decorated content stays Rule 5f's).
- **`course-title` lane**: queue rows NO issuer lane matched (the types-none
  "Administration of Justice 102" family) still stage a title — issuer stays
  null AND the row keeps its `_residual` record (title staged; issuer still
  needs judgment). Same for 5f rows with unidentifiable schools.

Run: **131 titles staged** (111 onto existing cx/family entries + 20
course-title) — AoJ 049 → "Narcotics and Vice Control" (East LA local title),
AoJ 067 → C-ID "Community and the Justice System", AoJ 075 → C-ID
"Introduction to Corrections". Verifier grew to **32 checks** (arithmetic
redefined: issuer-STAGING entries + residual == queue; titled entries cite
their rule; staged title ≠ current display; Sam's example spot-anchors).
ZERO client changes needed — the Session-106 lane UI already prefills
`ps.title` and saves the override.

**Gotcha for future sandbox runs:** `build_coci_index()` needs `openpyxl`,
absent in a fresh sandbox — and `load_title_authorities()` deliberately
soft-fails, so a missing module silently yields 7 titles instead of 131
(`pip install openpyxl` first; the count line "Rule 5c titles staged: N" is
the tell). SKILL.md Rule 5c now carries the discipline-prefix + code-lookup
items and the mechanization note.

**Continued-10 addendum (same day):** Sam's CCSF screenshot exposed two
lookup blind spots, both fixed: (1) discipline-NAME-led course codes —
"Administration of Justice 68 (CCSF)" spells the subject as the full
discipline name while CCSF's COCI subject is ADMJ; `name_led_refs()` resolves
the name → candidate codes via the inverse `subject_discipline_map.json`
(99 disciplines → 309 codes) and accepts only an EXACTLY-ONE (code, college)
scoped resolution — ADMJ 68 → "Criminal Justice Report Writing", ADMJ 72 →
"Police Work Experience", ADMJ 85 → "P.C. 832 Arrest and Control
Certification", CS 111B → "Programming Fundamentals: Java". (2) The title
gate now includes `suspect_course_as_exhibit`-flagged rows regardless of CPL
type (rows 68/85 are IC-typed courses-as-exhibits). Titles staged 131 → 171.

**Continued-10 addendum 2 (same day):** two more live-triage rulings from Sam.
(1) **The apprenticeship lane** — Norco/Santiago Canyon apprenticeship exhibits
strip the college/program decoration from the title and prefill the DIR-DAS-
registered sponsor as issuer AND trainer: carpentry (the regional default) →
"Southwest Carpenter And Affiliated Trade J.A.T.C." (DAS occId=82, the existing
house spelling), electrician → "Riverside Area Electrical J. A. C." (occId=490).
Best-option-by-region prefills at 0.6 confidence (Sam: "the search … is not
exact, so prepopulating with best option is good for now"). ⚠ "IBEW" alone is
NOT an electrical signal — the Norco "IBEW/Carpenters Articulation" rows are
carpentry (the 2026-05-20 curated correction); electrical routes only on an
electric token with no carpentry token. 6 Norco rows staged; the residual
apprenticeship family at OTHER colleges stays DIR-pending. The 6 IBEW
Electrician rows already carry a generic IBEW issuer — the never-overwrite
guard leaves them; re-pointing them to the Riverside JAC is a curator call.
(2) **The Modesto ENGL 102 verification** — Sam expected a C-ID/CCN title on
"Advanced Composition and Introduction to Literature"; the lookup HAD staged
exactly that (C-ID ENGL 120 "Introduction to Literature", unanimous across all
4 colleges teaching ENGL 102; the AB-1111 CCN ENGL C1002 carries the SAME
title — our COCI extract is stale-mid-CCN so the C-ID tier caught it). His
screenshot predated the #691 Pages deploy, so the input wasn't yet prefilled
and he hand-saved "Introduction to Literature and Composition" — a title that
matches neither authority; flagged for his re-title call.

**Continued-10 addendum 3 (same day):** Sam found the statewide **CA
Apprenticeship Completion Dashboard** (Tableau Public — all registered CA
apprenticeship programs). Recorded in
`docs/kb-notes/reference-issuing-agency-authority-sources.md` under the DIR DAS
section. It's a statistics surface, **not yet a sponsor resolver**: it carries
no CCC-affiliation field (the join we need for the ~143 DIR-pending
apprenticeship residuals), and Tableau Public is JS-rendered so bulk use would
need runner-as-proxy or a manual export. Sam is still searching for a source
with the college affiliation; until then the per-occupation
`results_aigdetail` pages + region matching remain the path.

## 2026-07-08 — continued 11 (SkySeal): Rule 5g title styling + the unresponsive-Save trap + the welding statewide-agency lane

Three live-triage items from Sam, one wave:

**Rule 5g (SKILL.md).** Students browse the CER by SUBJECT, so a leading level
word buries it. Every staged/saved unified title: leading
Beginning/Intermediate/Advanced moves to the END ("Advanced Floral Design" →
"Floral Design Advanced"); "Introduction…" titles stay as-is; the abbreviation
"Intro" expands to "Introduction" (word-boundary — Introduction/Introductory
untouched). **Official proper names are exempt** (`_LEVEL_KEEP`): Advanced
Placement, Advanced EMT (NREMT level), Advanced Cardiac/Cardiovascular Life
Support — Rule 8b outranks 5g. Mechanized as `restyle_title()` + a LAST
`restyle_pass()` in `kb/_preseed_null_issuers.py` (restyles every staged
title including 5c/DAS ones — the authority receipt stays in the note; stages
`title-style` entries for triage rows the rule alone changes). **68 restyles**
this run. Pitfall found + guarded: gating new stagings on
`restyle_title(display) != display` — without it, `_polish_title`'s SHOUTING
detector staged a junk case-tweak ("ESL 108C" → "ESL 108c"). Scope: the triage
cohort only — already-issuered rows are never mass-resurfaced for styling.

**The unresponsive firearms Save = the save→re-edit trap.** The lane's
`applySavedLane` disables the button ("✓ Saved") but the INPUTS stay live;
`syncLabel()` on the next keystroke relabeled the still-disabled button back
to "Save" — a dead, slightly-faded button (`.cr-wl-save:disabled{opacity:.6}`
— the "light blue Save" in Sam's screenshot; Desserts had it too). Fix:
`noteDraft()` RE-ARMS the button on any edit of a saved row (re-enable, drop
`niSaved`, leave the done state) unless a save is mid-flight (`data-busy`
guards the in-flight window). jsdom repro confirmed the base flow was sound —
the trap needed save-then-re-edit in one page session. Regression:
`tests/cer_issuer_lane.test.js` "re-edit trap" block (43 assertions total).

**The welding statewide-agency lane.** The 5 welding-process Cx rows
(GTAW ×2 / GMAW / SMAW / FCAW) are statewide exhibits whose statewide record
carries a BLANK issuer — circular: `statewide_data.js` issuers come from
`kb/credentials.json`, i.e. from this very queue. Sam: the agency is the
American Welding Society (the Faculty Collaborative PDF's AGENCY row —
"America Welding Society" is a source typo; house canonical **"American
Welding Society (AWS)"** per Rule 6 + the AWS D1.x family). New curated
`STATEWIDE_BLANK_ISSUERS` rules + `load_statewide_blank_titles()` — the gate
is presence in the statewide DATASET with a blank issuer, **any collaborative
type** (MAP types the FCAW record "Local" while its process siblings are CCC
Collaborative — the label is not the gate). 5 rows staged via
`statewide-agency` at 0.75. NOTE for Sam: his hand-saved welding issuer
"American Welding Society" (no parenthetical) differs from the house
"American Welding Society (AWS)" family — worth aligning on one spelling.

Verifier now 46 checks; suite 142 files green.

**Continued-11 addendum (same day):** two more asks. (1) **The FAA
cert-family lane** — the aircraft/airframe/powerplant Cx rows ARE the course
side of the FAA certification family: the queue's 22 aviation rows (Part-147
AMT curriculum at Chaffey, the 14-course Reedley FLGHT flight-training
ladder, pilot ground school, drone-pilot Cx) sit beside an EXISTING 12-record
"Federal Aviation Administration (FAA)" house family (Mechanic A&P/Airframe/
Powerplant, pilot certs, CFI/CFII, Part-107 Remote Pilot). New generic
`CERT_FAMILIES` lane (the welding/AWS precedent, runs before cx): pattern →
certifying body; FAA staged on all 22 at 0.7. Precision guard: `drone pilot`
never bare `drone` — "Drone Photography" is a photography course (negative
spot check pins it). FAA added to the authority-sources KB note + SKILL.
Bonus: Rule 5c had already resolved several opaque FLGHT codes to real COCI
titles ("Remote Pilot Ground School for sUAS"). (2) **The "＋ add issuing
agency" affordance** — Rule 4 multi-issuer straight from Triage: a ＋ link
under the issuer input reveals a second input that saves to the NEW
`issuing_agency_additional_override` field (its own kb_curation row, so it
never clobbers the primary override), and `_apply_credential_review.py`
Mode A2 promotes BOTH fields with the same fill-or-append / never-overwrite
semantics — the second agency lands as its own credential record in
kb/credentials.json on the daily sync. Empty second input = unused; clearing
a recorded one writes "" (recorded, never promoted). Tests: the multi-issuer
block in `tests/cer_issuer_lane.test.js` (46 assertions). Verifier 50 checks.

**Session 106 close-out (Rule 8 checkpoint, 2026-07-08 evening).** The session's
full arc: six merged PRs (#690–#695) turned Sam's live triage feedback into
three codified rules (5f school-as-agency · 5c title mechanization with the
CCSF name-led extension · 5g level-to-end styling), four new pre-seed lanes
(apprenticeship / statewide-agency / cert-family / title-style), the
save→re-edit dead-button fix (KB note:
`methodology-rearm-disabled-save-on-edit.md`), and the ＋ add-issuing-agency
multi-issuer affordance (new `issuing_agency_additional_override` field; Mode
A2 promotes both issuer fields additively). Working rhythm that made it work:
Sam triages live on the deployed page → screenshots + rulings arrive →
mechanize the ruling as a rule + lane + verifier checks + jsdom test → merge on
green → Pages deploy → he continues on fresher prefills, usually within the
hour. Plan state at close: 1,009 of the 1,125-row null-issuer queue staged,
284 titles, 152 residual; verifier 50 checks; suite 142 files.

## 2026-07-08 — continued 12 (Session 107, SkyKey): the PR-5b re-key goes LIVE — 49 renames applied + the confirm-merge lane

The handoff named this session "the one that turns the recorded renames into
the PR-5b re-key," and that is exactly what happened — plus the collision case
PR-5b/2 had been deferred for finally materialized, six times at once.

**The state at pickup.** Sam saved **137 overrides** during/after Session 106
(72 issuers · 55 titles · 8 trainers · 2 uses of the brand-new ＋
additional-issuer — both `CalCERTS, Inc.`, a new-to-the-vocabulary HERS
certification body), ALL after the day's last cron bake. A dispatched
daily-dashboard run folded them (Modes A2/A3 promoted the agencies), and the
refreshed PR-5b/0 dry-run projected the batch: **49 clean renames + 6
collisions**, apply_safe=false.

**The blanket hold (#697).** `apply_safe` carried a `not collisions` term, so
Sam's 6 deliberate merge-shaped retitles (AoJ code rows → C-ID-anchored titles
that already exist as credential keys) held the other 49 renames hostage —
contradicting collisions.json's own "decision queue" policy text. Fixed:
queued collisions no longer gate the clean set (safe by construction — a
collision source always exists as a credentials key, a clean target never
does, so the sets are disjoint). Same PR: the Supabase-apply pre-fetch got
Range pagination (the Session-105 PostgREST 1,000-row lesson, applied
server-side before it bit — the slice is at 138 rows).

**The first production rename apply (PR-5b/1, run #1).** Dispatched
`cred-rename-apply.yml` → **49 renames landed**: credentials.json re-keyed,
2,000+ unified_titles values + articulations rewritten, V1–V4 gates passed,
Supabase row migration **106 ops / 0 failures** (fulfilled override rows
deleted; issuer/trainer/marker rows re-keyed to the new identities). Receipts:
`kb/cred_rename_out/2026-07-08/{alias_map.json, validation.md, supabase_log.json}`.
The batch had been semantically reviewed first: overwhelmingly Rule-5g
restyles + Rule-5c code→title lookups + school/decoration strips; "Mach Tool"
turned out to be the college's own raw truncation (kept faithfully), the
Desserts rename has no near-dup target. Watch item: five early Norco carpentry
saves kept a leading "Advanced" (saved before 5g deployed) — restylable in a
later batch.

**PR-5b/2 ships the day a curator hit it (#698).** The deferred confirm-merge
lane, end to end: the issuer lane's Save now DETECTS a typed title that
exactly matches a different credential's key and asks the curator to confirm;
accepting writes the new **`unified_title_merge_confirm`** kb_curation field
(the additional-issuer pattern — its own row, names the EXACT target) beside
the rename override. A **pending-merges strip** at the top of the triage
worklist surfaces already-saved colliding renames (Sam's six) with ✓ Confirm
merge / re-title-instead (a re-title clears a stale confirm). Pipeline: the
dry-run graduates a confirmed collision into the alias map's `merges` section
(stale confirms + chain hazards — target itself retitled in-batch — stay
queued); the apply **folds** the old title's records into the existing key
(dedupe on normalized issuer+trainer, count gate, target-drift abort) and
re-keys raws + articulations via the combined renames∪merges map (the V4
cardinality formula is additive-correct for merges); the Supabase migration
deletes the fulfilled decision rows and yields to the target's own curator
data on field conflicts. Tests: `tests/cer_merge_confirm.test.js` (17) + a
python fixture exercise (15 checks incl. idempotent re-run); suite 143 files.
KB note: `docs/kb-notes/methodology-confirmed-merge-via-decision-row.md`.

**Sam's three watched rulings, resolved or framed:**
1. **Modesto ENGL 102** — his save "Introduction to Literature and
   Composition" (matching neither the C-ID ENGL 120 nor CCN C1002 title,
   both "Introduction to Literature") STOOD and was applied in the 49. His
   curator save wins; re-titling later is one lane edit.
2. **AWS spelling** — he saved "American Welding Society" (no parenthetical)
   again on Advanced GTAW; the house family holds 13 records as "American
   Welding Society (AWS)". 13-vs-1 → recommend aligning the one row, his call.
   Same shape: 2 saves of "Occupational Safety and Health Administration
   (OSHA)" vs the 9-record house "U.S. Occupational Safety and Health
   Administration (OSHA)".
3. **IBEW Electrician re-point** — NOT done; the 6 rows keep the generic IBEW
   issuer + JATC trainer (never-overwrite holds). Still his call.

**Working note:** Sam was saving live THROUGH this session (5 more titles
20:11–20:18 while the apply ran) — the fold → dry-run → apply loop coexisted
with live triage cleanly because every step re-reads fresh state and the
collision queue absorbs timing races. The pending-merges strip reached his
deployed page within the same hour, per the Session-106 rhythm.

**Continued-12 addendum (same evening — Sam's four asks, the Session-106 rhythm
again).** Sam, mid-triage: "Note that I'm working on triage as you chug away."
Four asks, four PRs within the hour (#699–#702), plus a pipeline save (#700):

1. **Unlimited ＋ agencies (#699).** The Session-106 ＋ capped at one
   additional agency. Now each click stacks another input; all extras join
   into the SAME `issuing_agency_additional_override` row " | "-delimited
   (one kb_curation row — the (course_id, field) PK stays honest), and Mode
   A2 splits + promotes each fill-or-append. Backward compatible.
2. **hs-generic lane (#702).** "If it refers to just high school, set agency
   to 'Local High School'" — his Astronomy save set the convention. Generic
   HS wording + no named school → the placeholder agency; a proper noun
   before "High School"/"HS" is a NAMED school and keeps 5f; trainer stays
   open. SKILL.md Rule 5f item 6.
3. **ase-align lane (#702).** Auto exhibits aligned to ONE ASE cert stage
   the ASE title + the HOUSE-canonical issuer ("National Institute for
   Automotive Service Excellence (ASE)" ×55 — Sam's message said "Automotive
   Services Excellence"; flagged, house family wins pending his word).
   Context-gated (building-trades A/C never → A7; aviation stays FAA);
   ordered-subsumption collapse (A2+A3; L3 Hybrid/EV shadows A6's bare
   "electric" — caught by eyeballing the staged rows); ambiguous
   multi-competency rows stay for judgment. 12 staged — and each staged
   title IS an existing credential key, so the Save flows through the
   brand-new PR-5b/2 confirm-merge and the exhibit FOLDS under the ASE
   credential. The machinery composed the same evening it shipped.
4. **🔎 + ✨ issuer lookup (#701).** His manual workflow ("who is the agency
   that issues an Aspects of Building and Safety certificate?" → ICC) as a
   one-click 🔎 (opens the exact question, built from the CURRENT title
   input) and an ✨ AI suggestion via the existing Custom-Report Cloudflare
   proxy (`window.CPL_REPORT_PROXY_URL`; claude-sonnet-4-5; Rule-6
   long-canonical answer as a click-to-fill chip — a recommendation, never
   auto-saved; none/unknown render honestly).

**The daily-run race (#700).** The 20:23 dispatch died: #698 merged mid-run,
push rejected, and the retry loop's rebase refused on the tree's UNSTAGED
regenerated files ("You have unstaged changes"). Fix: `git checkout -- .`
before the retry rebase — that output is disposable. The race fires whenever
a PR merges during a daily run; a session that merges 5 PRs in an evening
finds it fast.

Plan state after the fresh-bake regen: queue **1,036** · staged 922
(`ase-align 12 · hs-generic 3` + the standing lanes) · titles 236 ·
residual 140 · verifier **56 checks** · suite **145 test files**.

## 2026-07-08 — continued 13 (Session 107, SkyKey evening): the fan-in night — twins, V4, and the 409s

Sam kept saving after "Sam Out!" (187+ rows between 21:00 and 22:07, then
more), and the 22:13 self check-in found 17 merge confirms waiting. Landing
them took THREE fixes, each one layer deeper into the same phenomenon:
**fan-in** — several sources converging on one target — which the rename
pipeline had never seen before PR-5b/2 made it expressible.

1. **Run #2 (22:14) — V1 FAIL, the intra-batch twins (#704).** Sam retitled
   PAIRS of rows to the same NEW name in one batch ("C++ Programming I" +
   "II" → "C++ Programming"; Choreography I/II; CD-005 + Child Growth →
   "Child Development") — Rule-3 level convergences whose target exists
   NOWHERE yet, so the collision/merge lane can't see them, and V1's
   post-rename uniqueness check blanket-held the whole batch (the #697
   lesson, one gate over). Fix: twin-group pruning BEFORE V1 — the
   earliest-saved source (by `reviewed_at`) proceeds as a plain rename, the
   rest queue as `intra_batch_same_target` with a `first_of_group` receipt.
   After the first lands + a bake, the queued twins become ORDINARY
   collisions in the CER strip → Sam's ✓ folds them. Never inferred.
   (4 twin groups by the time run #4 ran — Critical Thinking and the
   Nursing Process I/II appeared while the fix was being written.)
2. **Run #3 (22:24) — V4 FAIL, per-source cardinality (#705).** The dry-run
   now passed (54 renames + 20 merges) but the apply's V4 articulation gate
   computed `expected = old_pre + new_pre` PER SOURCE — a confirmed-merge
   fan-in (two AoJ rows ⇒ "Community and the Justice System") makes every
   source under-expect the target's post-count. The rewrite was
   cardinality-preserving all along; only the check was wrong. Fix: group
   V4 by TARGET (`expected(new) = Σ old_pre + new_pre`). A chained mapping
   (P→Q while Q→R) still aborts — V4 stays the defensive backstop. Nothing
   landed from either failed run (fail-closed; Supabase step never reached).
3. **Run #4 (22:30) — SUCCESS with 8 Supabase 409s (#706).** 56 renames +
   23 merges applied (credentials 2101→2078 = −23 exactly; 92 articulation
   rewrites; receipts `kb/cred_rename_out/2026-07-08/`). But the row
   migration's `target_fields` was a STATIC pre-fetch snapshot: the first
   fan-in source's `issuing_agency_override` PATCH created the target row,
   and every later sibling 409'd (the 4-source ASE A6 fold + the 3-source
   Community-and-the-Justice-System fold = all 8). The workflow's
   deliberate `continue-on-error` kept the run green — correct call: the
   file-side KB is the source of truth and the log is replayable. Fix:
   LIVE target-field claims (a successful PATCH claims the field; later
   siblings supersede-DELETE) + a 409→supersede-DELETE fallback for
   mid-run curator-save drift. The 8 stranded orphan rows were verified
   (5 byte-identical to the surviving target row, 3 superseded per the
   documented target-wins rule — every value preserved in the frozen alias
   map + the folded credentials.json records) and deleted directly.

**The meta-lesson:** PR-5b/2 didn't just add a confirm row — it added a
CARDINALITY class (N→1) that every downstream per-source assumption had
been free to ignore. Three of them fell in one evening: V1's uniqueness
check, V4's count formula, and the Supabase claims set. When a pipeline
gains fan-in, audit every "for each old → new" loop for hidden
one-source-per-target assumptions.

**Receipt-dir gap (noted, not fixed):** `kb/cred_rename_out/<date>/` keys
by DATE, so run #4's receipt overwrote run #1's same-day receipt at HEAD
(both recoverable from git history — the frozen alias maps are commits).
Same-day multi-apply is clearly now a real pattern; a `<date>-runN/` or
timestamp suffix is a small future hardening.

Post-fix state: 4 twins queued for the strip; a fresh bake dispatched so
the CER reflects the re-keyed KB and surfaces them. Suite 145 green;
fixtures for both fixes live in the session scratchpad (twin pruning 15,
V4 fan-in 8/8, Supabase fan-in 10/10).

## 2026-07-08 — continued 14 (Session 108, SkyPhilo): moved to the archive (S776 compaction)

The COCI code-title resolution and the title lookup (#707) moved verbatim to [`exhibit_canonicalization_lessons_archive.md`](exhibit_canonicalization_lessons_archive.md) on 2026-12-05.

## 2026-07-09 — continued 15 (Session 108, SkyPhilo): the HS pass lands + the bulk-CCC close-out

Sam's three-part late-night ask, all landed while he kept saving:

1. **The HS rule (#710, merged).** Rule 5f learned his "**HS" heuristic —
   fused tokens (BIRMINGHAM CCHS), dotted "Santa Ana H.S.", all-caps "HIGH
   SCHOOL ARTICULATION", multi-school rows → the "Local High School"
   placeholder (schools receipted, no single trainer — the EMT-405 guard
   stands), with the critical NEGATIVE: bare `HS ###` before digits is a
   SUBJECT code (Copper Mountain's Health Science — COCI-verified), never a
   school. hs-generic lane 3 → 11 on the fresh post-fold bake.
2. **The audit answered itself.** The 17 CCC-saved rows with HS signals
   turned out to be Sam's own SPLIT pattern in action — his rename/split
   pass had already minted per-school credentials ("High School Articulation
   — Anatomy and Physiology Honors (Colton-Redlands-Yucaipa ROP)", the
   Fontana Articulated-CTE family) while the aggregates stay CCC
   deliberately. NO corrections written — correcting the aggregates would
   have FOUGHT the split pattern. Lesson: **audit against the LIVE overlay,
   not the bake** — the stale bake made handled rows look like misses. Only
   2-3 variants look possibly unsplit (Crime Scene Mgmt's Summit "Cyber
   Scene Management", Auto Electricity's Summit) — reported; splits are
   curator moves.
3. **The bulk-CCC close-out (Sam's scope pick: cx + residuals +
   no-formal-issuer; Military excluded).** 368 targets → **339 INSERTed**
   (cohort `ccc-bulk-s108@bot`, receipt `kb/ccc_bulk_out/2026-07-09/`);
   29 lost the race to Sam's own saves — ON CONFLICT DO NOTHING let his
   rows win, exactly as designed. Mode-A2 semantics checked FIRST: these
   rows have no credentials.json issuer, so the fold FILLS rec0 (the
   overwrite hazard only exists for issuer-carrying rows). The 22
   HS/agency-staged lane rows (Medical Core × 5 schools, FAA, AWS…) were
   deliberately left prefilled for his review.

Also his query ask (in #710): the 🔎 who-issues-this search drops
course-lead decoration and scopes to CA — `who is the agency that issues a
"Warehouse Management" certificate in CA?`.

**The meta-lesson:** with a curator saving live, every bulk decision needs a
LAST-SECOND live diff + conflict-yielding writes. Between my first pending
count (430) and the insert, Sam had saved another ~60 rows — three snapshots
in one hour, each staler than the last. The bake is history; kb_curation is
the present.

### continued 15 addendum — the fold receipt (Session 108 close)

The dispatched daily run + Sam's confirmed-merge apply (PR-5b/1 Mode B run)
landed within minutes: null-issuer queue **830 → 233**. The 233 are almost
entirely NEW rows minted by tonight's rename/split applies (only 1 of them
had an override in the pre-fold snapshot) — retitle residue + split-out
per-school rows awaiting agencies — and the regenerated plan stages **200**
of them (cx 155 · course-as-exhibit 20 · local-trainer 10 · family 9 ·
hs-generic 3 · statewide-agency 1 · course-title 2). Verifier note: the
Ironworker family spot check went PRESENCE-CONDITIONAL (Sam folded every
Ironworker row tonight — an unconditional spot on a triage queue is a latent
failure the moment the curator finishes; the CD-005/Cinema-24 convention is
the right default for ALL queue-anchored spots).

## 2026-10-18 — Session 412 (SkyJoshua): the procedures run and the classifier

Sam, ~02:55Z: *"I want to be able to add more procedures to have you classify and complete common exhibit
titles and elements as we go."* Built and run this session (#2217, #2218, #2219):

- **The pre-fill file had stood still since 2026-07-07** (97 of 451 then). The July lanes, run on the 1,498-title
  queue, staged 642, and read badly: "Portfolio for MUS 27" became "for MUS 27", "EMT-405 Kaiser High School"
  became "Kaiser High School", and an Army course (AR-1728-0188) converged on another as a high school code.
  **A strip rule validated on one queue misreads the next.** The cx, hs and ic lanes now only hint the
  classifier; the lanes that retarget to an existing name (family, statewide, NCCER, CSLB, the trades) settle.
- **The identity join needs the college's own words.** HIST 035 *History of African Americans* had joined C-ID
  *Western Civilization II*; an identity title must now share half its words with the raw title.
- **The classifier (cer-classify Edge Function, `claude-opus-5-5`, 15 titles a call, the skill plus every
  procedure plus the 1,986 house families, ~48,000 tokens cached):** first pass 75 calls, all answered, $8.30;
  1,116 of 1,322 waiting titles pre-filled, 428 held. Sampled 30 across bands: the sure band (606) is right
  (ASE A7, PCAP, IB History HL, AP Studio Art mapped to its renamed exam); the middle band (311) is plausible
  (Colton-Redlands-Yucaipa ROP named from "HS CE(CRYROP)"); the low band (111) is mostly code-only titles.
- **A model hands back a non-breaking space as a plain one.** 105 answers were dropped by an exact match on
  `raw_title`; answers now match on the spacing-free form and are keyed by the title as asked.
- **Code-only titles need the catalog.** "Discipline Exam - CS 119" came back "Computer Science (CS 119)";
  the college's course is Programming in Python. The run now looks the code up in COCI at the college that
  entered it and hands the title on as a hint (94 titles); a record carries its hints' fingerprint, so an
  unsure title is asked again when its hints change.
- **Rule 8's read could not see this week's memory rows**: the playbook's insert left `event_date` out (186
  rows), and the read ordered by it. Fixed in the read and the template.

## 2026-10-18 — Session 413 (SkyPinyon): the follow-up pass and the tab's three views

- **The follow-up pass (run 39103573166, `classify=200`):** 13 calls, all answered, $2.67 (the estimate was $1.50).
  Of the 1,322 waiting titles, 1,287 now pre-fill (was 1,116) and 396 are held for a person (was 428); none is left
  unasked. The 105 answers the non-breaking space had dropped came back with #2219's spacing-free match.
- **The college's own course title settles a code-only title.** 195 records now carry hints; their title confidence sits
  at 0.8 to 0.9 (131 at 0.9, 55 at 0.8), where the first pass put code-only titles in the low band. *Discipline Exam -
  ADM JUS 006* reads *Patrol Procedures* at 0.92, *Portfolio for MUS 19* reads *Studies in Music Composition*. One to
  watch: *Industry for GDDM 53* became the course's title *Adobe Photoshop 1*, where an industry certification would
  name the credential (Adobe Certified Professional); a hint names the course, and an *Industry for* title names a
  credential tied to it. A guidance procedure for that shape is a candidate.
- **The tab now leads with the exceptions (#2221):** Needs you › Held is the first screen whenever the run holds titles,
  and each held title opens alone in Unclassified, where its pre-filled proposal saves. The views are the S411 mock-up's;
  the Initiated sign-off and the Curate panel stay until Open Asks Sheet 93 card 3. UI pass notes:
  `docs/ui_pass_lessons.md` S413.

## 2026-11-10 (S633 SkySilverDollar): the re-analysis's Jev runner

- **The runner asks two questions and carries no gate.** `kb/_exhibit_reanalysis_jev.py` (#3076) reads the code checks'
  findings file and asks only step 9's questions: a `shared_mid_same_issuer` pair as one credential under two names, and
  an issuer on a changed credential as a training site. Step 9 had named "the 0.85 gate", but `kb/_jev_adjudicate.py`
  holds that a gate belongs to the reference and question it was measured on (only the CCRR has one), so the exhibits
  run as a calibration sitting: each answer is Jev's probability for Sam's word, and nothing reads as suggested. Sam's
  verdicts on these items are what would earn the exhibits a gate.
- **It runs only on a runner.** typesafe.ai is egress-blocked from the sandbox; `typesafe-smoke.yml` takes the findings
  path as `reanalysis` (passed through `env`, never interpolated into the shell) and uploads `jev-exhibit-reanalysis`.
- **The first findings file gives it little to ask.** Over `kb/exhibits_reanalysis/2026-11-10.json` the dry run found no
  pair (the checks flagged none) and 13 issuers, among them *Proctored Testing Center* and *Johnson Controls Training
  Institute*, the names the second question is for.

## Moved from the lane (S634): the re-analysis's first run and Add your credential, as they stood

**Re-analysis, first run (S626, 2026-11-10).** Sam's press of 2026-11-09 12:39Z (no comments) ran the code checks alone (`kb/_exhibit_reanalysis_checks.py`; findings `kb/exhibits_reanalysis/2026-11-10.json`; done row under `exhibit-reanalysis-s626@bot`). **RULED and done (Sam, Open Asks Sheet 180 card 3, 19:35Z 2026-11-10: long):** Wildland Fire-Basics' issuer now reads *California State Fire Training (SFT)*, as the other 110 credentials do (guarded update of his one row, cohort `exhibit-reanalysis-s633@bot`; receipt `kb/receipts/kb_curation_wildland_issuer_2026-11-10_s633.json` restores his save). **The findings panel is built (S628 SkyDraco):** under the List view's re-analyze box, the last pass (`kb/exhibits_reanalysis/latest.json`) leads with what needs the sender's word, then folds the checks' counts and the routine's notes; `tests/exhibits_reanalysis_panel.test.js` guards it and fails a `latest.json` older than the newest dated file. **The Jev runner is built (S633):** `kb/_exhibit_reanalysis_jev.py` on `typesafe-smoke.yml` (input `reanalysis`, the findings file), the two questions only, no gate (none is measured for the exhibits), so each answer carries Jev's probability for Sam's word; guard `tests/exhibit_reanalysis_jev_test.py`. Its dry run over the first findings: 0 pairs (the checks flagged none), 13 issuers. **First sitting (S633, run 42873788079, 13 calls):** no pair to ask (the checks flagged none); of 13 issuers, five read as training sites, filed under `jev` in the findings and `latest.json`: Proctored Testing Center 0.90, California Specialized Training Institute (CSTI) 0.77, Graduate Level Institution of Higher Education 0.71, Johnson Controls Training Institute 0.71, Spaulding Marine Center 0.66. **RULED (Sam, Open Asks Sheet 180 card 6, 19:37Z 2026-11-10: two, "and go with your recommendation on the remaining 3"):** Proctored Testing Center and Graduate Level Institution of Higher Education describe a setting; CSTI, Johnson Controls Training Institute and Spaulding Marine Center stay as issuers. **DECIDED and done (S634, 2026-11-10):** 10-Key Data Entry's two exhibits are Modesto's own BIT 375 by credit by exam, so its issuer reads *California Community Colleges* alone (guarded update of the bot's row, cohort `exhibit-reanalysis-s634@bot`, and `kb/credentials.json`; receipt `kb/receipts/kb_curation_10key_issuer_2026-11-10_s634.json`). **DECIDED (S634):** the two Graduate Level credentials are Los Angeles Pierce's exhibits for a doctorate (*Clinical Psychology Ph.D.*, MAP 63381; *Psy.D.*, MAP 64857); the university that confers a doctorate issues it and MAP names none, so Sam's two rows stand until Pierce names one (a question for its CSM). Seen beside it: the Ph.D. exhibit sits under the credential *Clinical Counseling Laws and Ethics*, the name of one course it awards (ADDICST 004); the row is Sam's to move. `kb/_apply_credential_review.py` fills or appends an issuer and never removes one, so a changed override needs the reference edited with it (S634 did so for Wildland Fire-Basics' long form too). These five verdicts are the exhibits' first calibration set for the training-site question.

Request Quick Adopt. **Add your credential is built (#2860; Sam: "yes, build the add your credential route"):** an empty search offers *Add it*; `credential_submission_add()` is INSERT-only; a reviewer Verifies, Merges, Declines or Reopens in Exhibits Requests; verified ones join the Catalog. DR-32, live 2026-11-06. **Seven triage titles corrected (Sam, Open Asks Sheet 164 card 4, 2026-11-07: *Correct all seven*; SkyBramble):** the four whole-college Credit by Exam exhibits return to *Credit by Exam*, and ECHT 144, 146 and 142 take *CompTIA A+*, *Network+* and *Server+* (`kb/cer_decisions_out/2026-11-07/plan.json`, cohort `exhibits-s596@bot`, guarded replaces of his rows; the fold's revise lane re-points them, *Plant Propagation* and *Water Supply* retire). His issuer rows stay as saved, so the fold names California Community Colleges an issuer of the three, as Security+ already shows from the same triage. **Ruled (Sam, Open Asks Sheet 167 card 1, 15:03Z 2026-11-07, his words):** *"it depends--if the credit is based on a course exam rather than the official CompTIA exam as certificate, then it is treated as Cx and the issuer is the college. If the credit is based on the certificate granted by passing the comptia administered exam, the issuer is comptia."* **Read (S602): all four are course exams; no row changes.** Each is El Camino's own course (*ECHT 144 — CompTIA A+ Computer Hardware Systems*) filed in MAP as Credit by Exam (63639 to 63642), so by his rule it is Cx, issuer the college, as the rows say. Should El Camino's page say the certificate stands in for the exam, the issuer becomes CompTIA. **Quick Adopt (2026-11-07):** a Strong evidence course in the panel, at a college without the award, offers Request Quick Adopt. Sierra's CPL-AI answers: live 2026-11-07 ([`sierra-retrieval-corpus`](sierra-retrieval-corpus.md)). **Next:** the Department of Insurance's license types (`data_sources`; the sandbox cannot reach the site).

**Sam's "1 yes, 2 yes" is applied (SkyBeacon, #2855):** the applier gained a guarded retire path (`retires`
in a plan: a named curator row goes only while it still holds that value from that reviewer; the receipt keeps it whole;
`--rollback` reinstates it); plan `kb/cer_decisions_out/2026-11-06-2/` retired his four spent 2026-10-27 Spanish 1 and 2
rows and confirmed the Wheel Alignment merge (receipt `applied_2026-11-06T21-24-44Z.json`: 1 written, 4 retired), and
`cred-rename-apply.yml` (run 42298978785) then folded ServSafe Food Protection Manager into its Certification title and
the two Wheel Alignment titles into one (2 confirmed merges, apply_safe).

## 2026-11-10 (S634 SkyBackward): the two setting-style issuers

- **An issuer override that changes leaves the old issuer in the reference.** `kb/_apply_credential_review.py` fills an
  empty issuer or appends one; it never removes. 10-Key Data Entry's *Proctored Testing Center* and Wildland
  Fire-Basics' short form were edited out of `kb/credentials.json` by hand in #3087. A retire path in the apply is a
  candidate.
- **A lookup can end with no body to save.** Los Angeles Pierce's two doctorate exhibits name no conferring university
  in MAP, so the rows stand and the question goes to the college through its CSM.

## Moved from the lane (S638): certification naming and the fold, as S637 and S638 built them

**Sam's ruling, 2026-11-11** (the card for *Noncredit for AUTO P1*, which kept returning to Another look): *"Use the
cert's official name first and the code in parentheses: 'Medium/Heavy Truck Parts Specialist (ASE P1)'. Don't put the
program name in front, so 'Automotive Technology (...)' is out. Students search by the cert name, and colleges adopt by
it."* It supersedes the 2026-10-31 form (*Automotive Technology (ASE A7 Heating and Air Conditioning)*). The rule's notes
carry why a noncredit course with a certification's title can qualify for CPL (credit by exam mirrored; credit by exam
not mirrored, a CX notation and a grade on the credit course; the industry certification through an existing
articulation): all three point to the same canonical title, so a cert-named noncredit title folds under the
certification. The notes show in the Rules view, never on a card.

- **The format lives in `kb/cert_naming.py`** (the ASE table, `ase_read`, `canonical`, the rule's words and notes).
  Another look's `rule_ase` proposes it and gives a title already in it no card again; Review's builder puts a new
  proposal in it and keeps the older wording as *Also proposed*; the classifier reads it in the skill's Rule 5h and the
  `ase-paren` procedure.
- **Related titles:** every Review card and Another look card has a side panel (`kb/exhibits_related.json`,
  `kb/_build_exhibits_related.py`, nightly and daily after the sweep): the same test, the same series, then ASE's other
  titles, each with its issuer, its local titles, *In the reference* or *Proposed*, and **Use this title**, which fills
  the title and the issuer that title carries. A card outside ASE lists titles by issuer and shared words.
- **The rename batch** (`#exhibits/rename-batch`, a Review tile): no title in the reference is renamed by a card or a
  builder. The batch lists each ASE title not in the format (68 on 2026-11-11, 33 with a proposed title; the 35 bundles,
  masters and uncoded titles carry none and stay unless Sam writes one). Approving writes `_CREDENTIAL_REVIEW::`
  `unified_title_override`, and `unified_title_merge_confirm` where two titles are one certification (ASE's own title
  leads, saved a second earlier, so the dry run renames it and folds the rest on the next apply); a skipped row writes
  `cert_rename_kept` (DR-07). Until decided, the panel marks a title *Rename pending*.
- **Aliases:** `kb/credential_aliases.py` reads the applied snapshots under `kb/cred_rename_out/`; the List's finder and
  the public Credential Catalog (`aka`) find a credential by a title it used to carry.
- **The canonical credential model (Sam's six rulings on #3110, 2026-11-11; DR-34;
  [`docs/reference/canonical_credential_model.md`](../canonical_credential_model.md)):** the canonical title carries the credential's
  issuer and each local exhibit its path and assessor, read from the MAP exhibit id (`kb/exhibit_paths.py`). A title in
  the format fills its issuer with ASE; the panel and each batch row show a title's exhibits by path (*9 by industry
  certification, assessed by ASE; 2 by credit by exam, assessed by the college*). This replaced his 06:20 PT note
  *"Keep the college as issuer on the P1 title"* and S637's decision to leave the issuer to the card. The hold on the
  16 merges ends with this display, the condition he set.
- **NEXT (rulings 3 to 5):** no canonical title for a college's set of tests (the 30 bundle rows stay without a
  proposal; ASE Master stays); *AWS* is the American Welding Society and *ACE* the American Council on Education
  (recounted 20 to 4 and 29 to 3), the other body spelled out, before the AWS batch; high schools, districts, ROPs and
  JATCs move from issuer to trainer (130 titles) in one data PR with receipts, with the 10 duplicate spellings and the
  *alifornia Veterinary Medical Association* typo.
- **The fold keeps one issuer, in one pass (#3110 build step 1, S638):** `kb/fold_issuer.py` is the one rule set for
  the JSON fold, in order: (1) a person's issuer saved at or after the group's earliest
  fold save wins (newest on a disagreement, the target's before-value in the receipt; the July map@rccd.edu
  overrides are ordinary records); (2) a cert-form target keeps its issuer and drops the folded college record;
  (2b) a "(ASE … standards)" target keeps the college and drops ASE; (3) additive. The college kept as issuer on a
  title holding IC exhibits is an exception line, never a block; a person-set record a rule drops is named. A lead and its confirmed siblings apply in one dispatch (the lead is the source with no
  confirm). `kb/_cred_rename_undo.py <receipt>` reverses an apply from `undo.json` (refuses drift) and
  `--supabase-plan` writes the `kb_curation` reversal as guarded SQL. The decision is stored as one
  `issuer_resolution` row per folded target (cohort `cred-fold-s638@bot`, written before the row moves and the
  commit); no issuer row a person wrote is changed. Every reader resolves through `effective_issuer`
  (`issuer_resolution.js` in the browser): an issuer saved after `decided_at` wins. The nightly enforces it on
  `kb/credentials.json`. Tests: `tests/cred_rename_fold_issuer_test.py`, `tests/fold_issuer_resolution_test.py`,
  `tests/fold_issuer_single_source_test.py`, `tests/issuer_resolution_parity.test.js`,
  `tests/issuer_resolution_readers.test.js`.
- **NEXT:** after the precedence PR merges, read `kb/cred_rename_dryrun/alias_map.json`'s summary and its
  `issuer_preview`, then dispatch `cred-rename-apply.yml` once, then `daily-dashboard.yml` (statewide_data.js is
  rebuilt there, never in the apply). Then turn on the next family in `cert_naming.FAMILIES`
  with its table of official names (CompTIA, AWS, NCCER, one batch each). Sierra's corpus does not read aliases yet.
- Tests: `tests/cert_naming_test.py` (42), `tests/exhibits_related.test.js` (57); `npm run a11y -- exhibits-related
  exhibits-rename-batch` and their dark targets.

## 2026-11-11 (S638 SkyTamarind): a conductor's day, and what broke

- **Three reviews before a redesign (#3116).** Independent readers by dimension, with a second reader trying to refute
  each finding, found 14, then 8, then 8 more faults in the fold's issuer precedence. The fix was a redesign: record the
  decision as one `issuer_resolution` row (`cred-fold-s638@bot`) and stop updating people's rows. Reviews also found
  9 and 5 on #3117 and 2 on #3109, one a blocker: the unpacking of packed course codes would have rewritten codes at
  every other eLumen college; it is gated to De Anza.
- **A workflow's folder rule is part of the plan's contract.** `cer-decision-apply.yml` refused the three ASE plan
  folders (`2026-11-11-s638`, `-b2`, `-c`; run 43104136989, nothing written): it accepts `<date>` or `<date>-<2-9>`.
  #3120 renames them.
- **A builder change broke `main` after a green PR (#3119).** KB note
  `methodology-a-pr-that-changes-a-builder-runs-the-builder`.
- **The subject fill's first live run** (run 43104720166, 21:41Z): 747 credentials took a Common SUBJ (709 from
  courses at one college, 29 from several colleges, 9 from the issuer family, as reported by a worker), 747
  `subj_override` plus 747 `subj_source` rows under `exhibit-subject-s638@bot`; the worklist leaves 362.
- **A web search answers an anomaly before Sam does.** ASE MIL3 is the Military Tactical Wheeled Vehicle (TWV) Drive
  Train certification; Sam found it as the first search result.
- **Process faults:** GitHub's runner queue stalled CI from about 20:17Z to 21:20Z and a worker pushed an empty commit
  to restart it (the PR rules forbid it); a container restart at about 19:00Z (worker reports recovered from
  transcripts); disk reached 95% with 4.4 GB worker checkouts. The conductor's rules: `docs/reference/conductor_mode.md`.

## Moved from the lane (S639): the Exhibits tab and CPL-AI, as they stood on 2026-11-11

**The Exhibits tab** (`#exhibits`, `exhibits.js`; built 2026-10-31 in #2602, #2603 and #2604, history in the lessons
doc's 2026-10-31 sections). *Review* draws mock-up v26's card per held title, the step tiles as filters and *Go to an
exhibit*; `#exhibits/held`, `/conflict` and `/credentials` open one place, read once per visit, and the Commons' CER row
links them (#2612). A List row's side panel (the Credentials view retired into it, 2026-11-03) sets the issuer and training
sites (each with its college), saved as `_CREDENTIAL_REVIEW::` rows; `resolve_sites` and `resolveSites` decide which
stands (`tests/credential_review_sites_test.py`); `field:kb_curation.training_sites_override` maps to DR-07. The panel
reads `kb/exhibits_adoption.json`: each college's lines and units, the course a could-adopt college already teaches,
the peer median. **Could adopt never reads the TOP and C-ID overlap** (Sam, 2026-09-24; Rule 7; KB note
`methodology-a-fold-carries-the-folded-tabs-rulings`). EACR's matrix, filters, exports and Create Handout live on the
public Credential Catalog. Not built: sites for a title new to the reference, and the *Held titles by group* table. **The review card (Sam, 2026-10-31, #2620):** Change to Proposed Title, Keep Current Title, Teach a rule, Back, Skip; the local title in bold. Back reopens this visit's cards, naming the save, and a new choice replaces it. *Accept all proposed titles (N)* asks first and leaves a conflict, or a title someone already saved, as it is.

**CPL-AI (SkyLantern, 2026-11-06; detail in `docs/library_lessons.md`).** Sam's words: host it all, frozen (*"make sure
we can host all the data, which for now will not have any further updates"*); join the 115; fix the seven titles; name
the pairs on the List; and *"I do want the CPL-AI recs on public view"* (answers Sheet 147 card 5). **State:**
`kb/cpl_ai/hosted/` holds all 33,232 pairs with full reports (`kb/_harvest_cpl_ai_reports.py`, `kb/_build_cpl_ai_hosted.py
--check`); `kb/cpl_ai/exhibit_join.json` (`kb/_build_cpl_ai_join.py --check`, a reason per call; a curator's correction
wins): 46 exact, 8 related, 61 none once tonight's fold lands. Exhibits shows them at `#exhibits/cpl-ai` and on each List
row (`#exhibits/list/cplai`, #2853). The seven title moves are written (`kb/cer_decisions_out/2026-11-06/`) and the nightly fold re-points the
five titles. **Sam's "1 yes, 2 yes" is applied (SkyBeacon, #2855):** the applier's guarded retire path, the four retired Spanish rows and the two confirmed merges are in the lessons, *Moved from the lane (S634)*.
**The Catalog's badges and a college's first
view are live with the next daily run (SkyBeacon, #2856):** *Statewide recommendation* (152 credentials across every
credit status) and *CPL-AI course match* (43) on cards, the List's Recommended column and the panel; the Recommendations
filter; a single college pick opens on *Recommended credentials <college> could adopt* (no award there, an aligned course
there: the course mapped in MAP or CPL-AI's Strong evidence and Faculty interpretation courses), each with Request Quick
Adopt (42 for Allan Hancock); the panel's CPL-AI section with a college picker and the full recommendation read in place
from `kb/cpl_ai/hosted/shards/`. The builder writes `library/adopt/adopt_ai.json`, read after first paint. Sam's words: *"like badges on the credential"*; *"If you're Allan Hancock College and you open the cred catalog and
select Allan Hancock filter, you should immediately be presented with any statewide or AI recommended exhibits with
Request Adopt buttons on all their local aligned courses."* **The ask rule is live (#2854):** *Ask us to prioritize* only
where no college has articulated the credential, the *Worth a faculty review* cards included; an articulated one offers
Request Quick Adopt. **Add your credential is built (#2860, DR-32, live 2026-11-06):** an empty search offers *Add it*; `credential_submission_add()` is INSERT-only; a reviewer Verifies, Merges, Declines or Reopens in Exhibits Requests; verified ones join the Catalog. **Ruled (Sam, Open Asks Sheet 167 card 1, 2026-11-07):** credit based on a college's own course exam is Credit by Exam and the college is the issuer; credit based on the certificate from the vendor's own exam names the vendor (his words, the seven corrected triage titles and El Camino's four CompTIA courses: lessons, *Moved from the lane (S634)*). **Quick Adopt (2026-11-07):** a Strong evidence course in the panel, at a college without the award, offers Request Quick Adopt. Sierra's CPL-AI answers: live 2026-11-07 ([`sierra-retrieval-corpus`](sierra-retrieval-corpus.md)). **Next:** the Department of Insurance's license types (`data_sources`; the sandbox cannot reach the site).

## 2026-11-12 (S639 SkyQuail): the family, the restore and the first ruled rename, live

- **Every apply's undo reads its own plan, never a write's echo.** Review of #3122 found the family undo read the
  INSERT's echo and the gate compared a count; #3123 and #3127 had the same echo fault. `Rest._call` retries a request
  whose response was lost, and the retry echoes nothing for a write that landed. Each applier now writes a pending
  receipt of its planned rows before the first write, files what landed from a fresh read, and gates on a hash of the
  set (`038293de0093`, then `3a4d0f3d969b`).
- **A rename strands what keys on the old title.** Review of #3127 found the rename would leave the family tags on the
  old keys; the row move now carries them (22 family tags, 2 subject rows, 1 issuer override moved; Sam's 47 fold rows
  kept in place; 73 steps, 0 failed; receipt `kb/cred_rename_out/2026-11-12/`).
- **Saved rows on an emptied title do nothing, and come back as they were.** The 13 rows people had saved on the eight
  titles the ASE plans emptied went back under their own reviewers and stamps (`-4`, run 43129235942); readers ignore
  them until a raw maps to the title again (`fold_issuer.hold_emptied_folds`). `load_plan` refuses a plan that retires
  a person's saved row other than a `reviewed_marker`.
- **Tests pinned to committed data break on the apply, not on the PR.** Two checks in
  `tests/credential_family_test.py` read committed titles and expected the pre-rename state; `main` went red after
  the rename apply, with every PR check green. The conductor's rule is in `docs/reference/conductor_mode.md`.
- **A dry run's exit code is not its result.** Read its summary line in the job log.

## Moved from the lane (S640): the restore and Sheet 181's renames, as applied

Verbatim from `docs/reference/lanes/cer-procedures.md` as it stood at 05:25Z 2026-11-12.

- **The restore is applied:** `-4`, run 43129235942, receipt `applied_2026-11-12T00-46-52Z.json` (commit `f632db03`),
  13 rows back on the eight emptied titles under their own reviewers and stamps (12 slee@cccco.edu: 8
  `unified_title_override`, 3 `unified_title_merge_confirm`, 1 `issuing_agency_override`; 1 map@rccd.edu issuer row
  on Automotive Air Conditioner). The 4 July `reviewed_marker` ticks stay retired; phases 1 and 2 stand (20 rows under
  `cer-s638@bot`). Undo order: `-4` before phase 1.
- **Sheet 181's ruled renames are applied** (`cred-rename-apply.yml` `only_plan=sheet181-2026-11-12`, commit `da9f2f90`
  00:54Z 2026-11-12, receipt `kb/cred_rename_out/2026-11-12/`): 22 renames to *ASE Certificate Bundles: …* and 2
  merges (*ASE Bundle — A2, A3, A6* into its twin; *ASE Master Automobile Technician (A1–A8 + L1)* into *ASE Master
  Automobile Technician*). `kb_curation`: 73 steps, 0 failed: 47 of Sam's fold rows kept on the old keys (op `keep`),
  25 rows moved to the new keys (22 family tags, 2 subject rows, 1 map@rccd.edu issuer override), 1 bot family tag
  deleted on the merged twin. Undo: `kb/_cred_rename_undo.py kb/cred_rename_out/2026-11-12` (`--supabase-plan` writes
  the `kb_curation` reversal as guarded SQL). 11 other renames and merges were deferred, the five "standards" folds among them.
  The apply has no dry-run-only mode: run `kb/_cred_rename_dryrun.py --only-plan <id>` locally first.

**The classifier answered nothing from 2026-11-07 to the merge of #2925 (S604).** Every call came back HTTP 413: the
house families pushed the standing rules to 251,866 characters against `cer-classify`'s `MAX_RULES` 250,000. #2925 lists
the families under their issuer over a 240,000 budget (lossless, ~165,600), drops far families only as a last resort,
and stops the run rather than send a refused call. COBIx asked for a replay: the first trim kept every family line but
stripped the issuer from 156 of 1,115 saved joined answers; the grouping keeps all 1,115 (`tests/cer_classifier_rules_size_test.py`).
Read the next nightly report's `classifier_run.answered` and `errors` after it lands. Also #2924: the procedures report
`kb/cer_procedures_out/latest.json` is served by Pages again (it 404'd for Exhibits, the CER tab and the progress).

- `kb/_build_exhibits_review.py` writes `kb/exhibits_review.json` and the lazy `kb/exhibits_review_courses.json` from the
  procedures run's `needs_you`, the `aligned` course, `statewide_data.js`, the identity members, the reference and the
  overlay's training sites; nightly at the end of `cer-procedures.yml` and daily. A title settled or saved since the
  run leaves the queue. First published 2026-10-31 02:12Z: 468 held (401, 36, 13, 18), 209 aligned.
- **Students:** `exhibit_title_students(p_keys, p_ids)` (`kb/migrations/2026-10-31_exhibit_title_students.sql`),
  distinct students per title, an allowed reviewer only, k=10 inside the function. Governance:
  `rpc:exhibit_title_students` dismissed, `tab:exhibits` mapped to DR-07.
- **The buttons** write the CER's own `_UNCLASSIFIED::<local title>` rows (title and issuer). A conflict's *Change to
  Proposed Title* with the reference's title clears the saved assignment; any other title on a conflict re-keys a
  person-reviewed entry and stays a session's change. *Teach a rule* copies the rule for a session.

## 2026-11-12 (S640 SkyHeron, the conductor): the first standards plan, live

- **The standards plan was four entries, not five** (`d-standards-plan-four-entries-s640`). The lane's "five" counted Sam's saved folds at ruling time; phases 1 and 2 had emptied four source titles since. Count what remains to apply from a fresh read, never from the lane's figure.
- **A rename apply drops the approval rows it fulfils** (`d-rename-apply-drops-fulfilled-approvals-s640`). Sam's override and merge confirm on each source title say "fold this title into that one"; the apply does it and keeps each before-row in its receipt. S639's rule protects a saved row whose instruction was never carried out, which is a different row.
- **Applied:** `standards-2026-11-12` (#3142; review of three readers and three second readers: the builder reproduces the plan byte for byte, no industry-certification exhibit on the four sources, the undo restores the rows, suites pass on the post-apply tree), dispatched 05:12Z, filed `99d4ff32`, receipt `kb/cred_rename_out/2026-11-12-2/`; `kb_curation` 13 steps, 0 failed. Detail and undo: the lane.
- **The second plan applied** (`standards-2-2026-11-12`, #3143, `bf8c576a`; review of two readers and one second reader, nothing stood): filed `838e9320` 05:48Z, receipt `kb/cred_rename_out/2026-11-12-3/`, 7 renames, 19 row steps, 0 failed. Two applies on one day stack: undo newest first.
- **Noticed, not chased:** the `issuer_resolution` row the apply inserted on *Engine Performance (ASE A8 standards)* carries `decided_at` 2026-11-12T01:28:50Z, hours before the apply. Read where the fold builder takes that stamp before the second plan's apply.
- **A second write path needs the whole receipt machinery again, and a fourth review round means replace the design** (#3140, `d-rename-repoint-stopped-resolve-at-read-s640`). Re-pointing saved machine values went as hand-run SQL, then a separate job, then inside the apply; five review rounds (20, 12, 9, 3 and 1 findings) each found a new wrong-data fault: an out-of-order undo stranding values, a re-point-only receipt skipping step 4's retry, then step 4 replaying the newest receipt folder's moves on an undone or failed apply (`_find_latest_snapshot` has no in-force filter). The conductor stopped it. Read-time resolution through the applied alias map (`kb/credential_aliases.py`), as `kb/alias_chain.py` does for M-IDs, rewrites no live row and needs no undo.
- **A test outside every workflow goes red unseen.** `tests/partner_crosswalk_test.py` check 4 fails on `main` on five titles, and no workflow runs it. The governance lane carries the fix with COBIx's findings 7 to 9.

## Moved from the lane (S642): the standards folds and the S640 conductor's decisions, as applied

Moved verbatim from `docs/reference/lanes/cer-procedures.md` on 2026-11-12 (the lane stood at 1.06 times its budget).

- **The "standards" folds, first plan, applied (S640):** `standards-2026-11-12` (#3142, `cc327236`): the A5, A7 and A8 titles to their *(ASE A5 standards)*-style names, and *Engine Performance (ASE A8 Engine Performance)* merged into the A8 one. Dispatched 05:12Z, filed `99d4ff32`, receipt `kb/cred_rename_out/2026-11-12-2/`: 13 `kb_curation` steps, 0 failed (7 of Sam's fulfilled approval rows deleted, before-rows kept; 6 bot subject rows superseded or moved), one `issuer_resolution` insert (`cred-fold-s638@bot`); the 6 held rows untouched. Published by `138779a4`. Undo: `kb/_cred_rename_undo.py kb/cred_rename_out/2026-11-12-2` (`--supabase-plan`), after `-3`.
- **DECIDED (the S640 conductor, 2026-11-12; `d-standards-plan-four-entries-s640`):** the standards plan is four entries, not five. The lane's "five" counted Sam's saved folds at ruling time; phases 1 and 2 emptied four source titles, and what remained were his four saves of 15:26Z 2026-11-11.
- **DECIDED (the S640 conductor; `d-rename-apply-drops-fulfilled-approvals-s640`):** a rename apply drops the approval rows it fulfils (a person's override or merge confirm saying "fold this title into that one"), each before-row kept in the receipt (`kb/_cred_rename_apply_supabase.py`, *Why DELETE + PATCH*). S639's rule still protects a saved row whose instruction was never carried out. Told to COBIx before the dispatch (#3110, comment 6814772340).
- **DECIDED (the S640 conductor; `d-standards-second-plan-s640`), applied:** the other seven standards folds, Sam's saved renames of 15:26:54Z 2026-11-11 for ASE L1, A2, A6, L3, A9, A3 and A4, ran as `standards-2-2026-11-12` (#3143, `bf8c576a`; dispatched 05:45Z after a fresh read: 19 rows on the sources, 7 Sam's, 12 bot subject rows). Filed `838e9320` (05:48Z), receipt `kb/cred_rename_out/2026-11-12-3/`: 7 renames, 19 row steps, 0 failed (7 of Sam's fulfilled overrides deleted, 12 subject rows moved); count 05:48:59Z: 0 on the old keys, 3,484 `_CREDENTIAL_REVIEW::` rows. Undo newest first: `kb/_cred_rename_undo.py kb/cred_rename_out/2026-11-12-3`, then `-2`. The A6 *Automotive Electrical/Electronics 1* and *2* saves sit on emptied titles and stay out.

- **The family is live on 25 titles** under `credential-family-s638@bot`: the 24 bundles (#3122; dry run 43120144849,
  commit 43120939284, set `038293de0093`, receipt `applied_2026-11-11T23-38-21Z.json`), then the two any-one-test
  members *ASE C1 or G1* and *ASE Certification (any A1–A8)* (commit 01:28Z 2026-11-12, set `3a4d0f3d969b`, receipt
  `applied_2026-11-12T01-28-47Z.json`), less the bot tag removed on the merged A2 + A3 + A6 twin. Of the 25, 22 sit
  on renamed bundle titles, 1 on *ASE Bundle — A6 or T6 + L3*, 2 are any-one-test. Undo:
  `credential-family-apply.yml` `mode=rollback`. `kb/credentials.json` carries 23 `family` values until the next daily run.
- **DECIDED (Open Asks Sheet 181, Sam, 22:55Z 2026-11-11; `d-sheet-181-replies-2026-11-11`):** ASE Master is one
  Automobile title and one Truck title, both canonical; *ASE Certification (any A1–A8)* and *ASE C1 or G1* keep their
  titles as any-one-test family members, no fold; *Advanced Electrical and Electronic Systems* follows the emptied-title
  rule; the bundle renames run with the old names kept as aliases. All four are carried out above.
- **The applier's undo never reads a write's echo (S639 review, #3123).** `Rest._call` retries a request whose response
  was lost, and the retry echoes nothing for a write that landed. So the receipt is `pending` with the planned lists
  before the first write, a fresh read files each row after the writes, and `--rollback` works from the planned lists
  of every receipt (pending ones too), each step guarded by live value and reviewer (and stamp) and read back
  (`tests/cer_decision_apply_retry_test.py`, a PostgREST-level fake). `load_plan` refuses a retire of a person's row
  but a `reviewed_marker` unless the plan names `ruling_allows_retire_of_saved_rows`; applied plans load for rollback.
- **DECIDED (the S639 conductor):** *ASE Master Automobile Technician (A1–A8) or L3* keeps its own title (L3 alone
  qualifies, so an L3 holder is no Master) and *ASE Bundle — A6 or T6 + L3* stays unrenamed; both are left for a
  person. Restored 13 rows, not 12: the map@rccd.edu issuer row is a person's.

## 2026-11-12 (S642 SkyKestrel, the conductor): Sierra's ghost rows, the side panel, titles in use

- Sam answered Sheet 183 card 6 "delete" (12:17Z). The delete shipped as a plan, apply and undo workflow (#3158) after
  four reviewers found two faults that would have deleted too early: the sync-first hold missed fold-retired titles,
  and a local apply could delete before its plan was committed. COBIx then found two more after the merge and the run
  (#3166): an absent case-only successor let its ghost through, and the receipt could carry a count under the
  disclosure floor. Lesson: the conductor ran the apply without reading COBIx's 13:13Z note on the PR's own thread.
  Neither finding touched the 230 already deleted (none held a small count; the case-only path held none), *as
  reported* by the follow-up worker.
- 148 of the 230 ghosts had no recorded rename, so their old names reach no successor as an alias. The delete was still
  right: a ghost is a row the reference no longer emits, and Sierra read it as a live credential.
- Sam's Firefighter Academy card showed the gap the side panel fills: the statewide exhibit (*Firefighter 1*) was known
  to the Fact Sheet and not to the card. The first build named titles across issuers; the review measured three wrong
  names on real cards, and the same-issuer rule fixed all three. A test built from the real files guards each.
- Sam's two rulings set the classifier's next step: a proposal prefers a title already in use, and an industry
  certification takes its official name, since its several credit recommendations fit no one course title.


## Moved from the lane (S649 checkpoint)

Verbatim from `docs/reference/lanes/cer-procedures.md`; the lane keeps a summary and the DECIDED lines.

- **The Exhibits fixes of #3223 and #3228 (S647, #3233 `d2d51532`, on Sam's in-session ask about 14:35Z: *"and the fixes to the commons exhibits cobix commented on"*).** Another look stops returning Sam's *(ASE X standards)* titles and the rename batch its decided rows. Review's panel shows Course details above Related titles, the local course title first (a noncredit or thin COCI description marked a lead, #3219), from `local_courses`; source ids open their MAP summary there. **DECIDED** `d-exhibits-course-title-gate-s647`: a proposal left with a course code takes the credential the course names (`named_credential`) only on the `ic` path, and the course title (`leftover_code_proposal`) only for credit by exam and noncredit. A rename-batch row reads *Renames on approval* until saved; a skip on a row with no proposal saves `cert_rename_kept` naming the title; a failed read of saved decisions says so. **Declined:** the apply and rebuild failing loudly in `daily-dashboard.yml` and `cer-procedures.yml` (it changes how the daily run fails).

- **A decided Review card stays decided (S649 worker, #3223, #3260; Sam 2026-11-13, 1:38 PM PT: *"I changed those las positas exhibits in the exhibit commons and think we have a loop going where the reanalysis does know I just relied on them and then brings them back endlessly"*).** The tab: `reconcileReview` in `exhibits.js` reads `kb_curation` on load and on each return to the tab (anon, `field=eq.unified_title_assignment` with `reviewed_at`, `_UNCLASSIFIED::<raw MAP title>`, 40 titles a request, Range-paged, one read at a time). A card with a non-empty assignment leaves the open queue; a clear deletes the row, so the card returns. A conflict card exists only because of a saved title, so for it no row or an empty one is the decision (a clear), and a save later than the file is too. The Names, Aligned course, Saved not folded and Students waiting figures count settled cards where they belong. Until the read answers the queue reads *Reading the saved titles* and offers no card; a read with no answer in 20 seconds, or a title the browser cannot encode, fails like any other read, and a return to the tab reads again. A failed read leaves the file's cards, Review and the Queue say so in words, and Change to Proposed Title, Keep Current Title and Accept all are off with the reason (a save could replace one the tab cannot see). The builder: **DECIDED** `d-exhibits-review-live-assignments-s649`: `kb/_build_exhibits_review.py --live` reads the live assignment set with the public anon key the tab ships (`cpl_session.js`; anon selects `course_id, field, value, reviewed_at` under `kb_curation_read`, `kb/migrations/2026-11-09_kb_curation_hide_reviewer_email.sql`), by the tab's rule, Range-paged and checked against a `count=exact` total, and the live set replaces the overlay. `daily_build.sh`'s Review step and `cer-procedures.yml`'s pass `--live` and no secret (the conductor's call on COBIx's least-privilege note, #3260), since the nightly run syncs no overlay; without `--live`, or with no network, the overlay decides. The anon key parses from any declaration and quote style in `cpl_session.js`. The file stamps `sources.assignments` (`live` or `overlay`, when, and `decided`: the held titles it left out because a title is saved). The guard compares content, since the sync leaves `_synced_at` alone when nothing changed: with no live read, the builder exits 3 and leaves the Review file when a title the committed file left out as decided would come back as a card; both callers read exit 3 as that refusal. The daily passes `--overlay-fresh` (step 3 synced the overlay in the same run, so a refusal there could only be wrong) and skips the guard; `cer-procedures.yml` and local builds keep it. Ship code only and let the run rebuild. Tests: `tests/exhibits_review_reconcile.test.js`, `tests/exhibits_review_build_test.py`.

- **The #3223 and #3228 follow-ups (S648, #3241).** COBIx's recommendations of 16:41Z 2026-11-13 (6859080666, 6859081196; no words of Sam quoted), taken by the S648 conductor. **DECIDED** `d-named-credential-issuer-tag-or-half-s648`: a title counts as named by a course only when it carries one of its issuer's tags as whole tokens (`kb/reference/issuer_tags.json`), every word of a one- or two-word name, or half the words of a longer one (`issuer_named`); CNT 7285 holds; EMS 20 (NREMT and EMSA both carry its title) and two APCL cards return to the classifier. A title several issuers carry names none without its acronym. A new issuer needs its tags (`tests/issuer_tags.test.js`). **DECIDED** `d-or-between-tests-coded-as-written-s648`: an "or" between two tests in a bundle is coded as written, *ASE Certificate Bundles: A6 or T6 + L3*, its own mix; the tests inside an "or" sort and fold; a mix that is only a choice (*C1 or G1*) stays any one test, and an "or" in a comma list (*A4, A5 or A6*) goes to a person (`test_mix.family_read`). **DECIDED** `d-comptia-series-is-alias-s648`: a CompTIA title never carries its exam series, a search alias (`cert_naming.series_aside`; a course title is never stripped). The card shows it in words from Review's `series_aliases`; wiring it into `kb/credential_aliases.py` is open. **DECIDED** `d-official-name-source-confidence-s648`: no person signs off before a title is proposed; a Review record whose title is an official name or in use carries `name_source` (`strong`, the catalog holds the issuer's own page; `partial`, a sibling exhibit carries it; `limited`, anything else or nothing), shown as a word beside the proposal and never holding it back. **DECIDED** `d-comptia-after-ase-s648`: CompTIA's batch follows ASE's, ahead of AWS and NCCER. The Oct 31 fold of *Industry for CNT 7285* (Sam) is *CompTIA Cloud+*, the card's proposal. Sheet 192's cards 5 and 6 are carried by these decisions as the Decided card 1 of [Sheet 194](https://claude.ai/artifact/B6NYwHtu9cuMAEBqA9S6sq) (COBIx is also raising the exam-series question with Sam). **Follow-up #3248, merged** (`2e5bcfc9`): the shared-title count reads only issuers with tags or an industry type; *NFPA <number>* is a standard; CPP, FPC and the NFPA 1670 title name their issuer again. **Answered by Sam's own saves (Sheet 194 card 5, Sheet 192 card 4 carried; closed on Sheet 195 card 1):** he saved the Las Positas *Industry Training Evidence* titles on 2026-11-13 and the Review queue is empty (`kb/exhibits_review.json`, 0 held, 00:02Z 2026-11-14). **NEEDS SAM (Sheet 195 card 4, carried from Sheet 194 card 4):** three human `kb_curation` rows (map@rccd.edu, 2026-07-09, field `issuing_agency_additional_override`) carry *alifornia Veterinary Medical Association (CVMA)* on Veterinary Assistance & Nursing: Emergency Procedures; Veterinary Equipment, Operation, Instrumentation and Safety; and Water Treatment Facilities. Not changed: a person's rows. **NEXT:** the rename to *ASE Certificate Bundles: A6 or T6 + L3* rides the next rename batch for Sam's approval there, never applied by a session; the all-family view is the next Exhibits slice.

## 2026-11-14 (S649 SkyOriole, the conductor): a decided card stays decided

- **The loop Sam named.** He saved the Las Positas titles in the Exhibits Review on 2026-11-13 and the cards came back,
  because the tab and its builder read only the committed overlay, which the nightly run never synced. Both now read the
  saved `unified_title_assignment` rows from COBI (#3260). The daily run of 23:53Z took the held queue from 168 to 0.
- **Least privilege for a build step.** The builder reads with the public anon key the tab already ships, never the
  service key, so the build and the tab read the same rows under the same policy. A lint that asserted "no network call"
  was restated to the true contract (one anon read, only under `--live`, no key, no write) rather than deleted.
- **A refusal beats a silent regression.** Without a live read, the builder exits 3 when a title the committed file
  left out as decided would come back as a card; the daily run, which syncs the overlay in the same run, passes
  `--overlay-fresh` and skips that guard.
- **A test that asserts a non-empty live queue fails the day the queue is worked.** `main` went red at 00:02Z when
  Sam's saves emptied it (the S643 lesson a second time). #3269 pinned the test to a measured fixture; the other 26 tests
  reading the file pass on an empty queue (`p-test-reads-live-review-file-s649`).
- **Open:** a title cleared in another browser tab reopens only on reload (COBIx, #3260).

## Moved from the lane (S649 final refresh)

Verbatim from `docs/reference/lanes/cer-procedures.md`, replaced by the S649 final state (#3275 applied and merged, the daily run read).

- **RULED (Sam, Open Asks Sheet 195 card 4, Complete pressed 01:18Z 2026-11-14, his own call, no notes; `sam-sheet-195-answers-2026-11-14`):** *"Fix both, remove the Water Treatment row"*: of the three rows a person saved on 2026-07-09 in `issuing_agency_additional_override` reading *alifornia Veterinary Medical Association (CVMA)*, Veterinary Assistance & Nursing: Emergency Procedures and Veterinary Equipment, Operation, Instrumentation and Safety take *California Veterinary Medical Association (CVMA)*, and the Water Treatment Facilities row goes (its SWRCB issuer row stays). His answer covers these three rows and nothing else. **DECIDED (S649 worker; `d-cvma-three-rows-guarded-s649`):** one statement on one guard CTE, `kb/migrations/2026-11-14_s649_cvma_three_rows.sql` (the three rows, the misspelled value, a reviewer outside `@bot`, the saved stamps; a failed guard raises), the updates changing the value alone so each row stays the person's save; every before-image returns to the receipt, and the rollback restores all three. **APPLIED** after the conductor's live reads matched (01:42Z 2026-11-14): `supabase-migrate.yml` run 43542969094, receipt `kb/receipts/migration_s649_cvma_three_rows_43542969094.json` (status and ledger 201; `response` holds the two updates, each with its before-image, and the deleted Water Treatment row whole); undo: the rollback file. Left: the conductor's live count, the merge, one `daily-dashboard.yml` dispatch, then a read of the published `credential_reference_data.js`. The nightly `kb/_apply_credential_review.py` only fills or appends (its containment test reads the right spelling as already present), so the same PR edits the three downstream copies in `kb/credentials.json`: the two veterinary curator records take the right spelling, and the CVMA record under Water Treatment Facilities goes (`tests/cvma_three_rows_s649.test.js` pins both). After the apply, in order: the post-apply read, the merge (never before the read: merged first, the nightly re-appends the misspelled Water Treatment record from the live row), one `daily-dashboard.yml` dispatch, then a read of the published `credential_reference_data.js`. `kb/reference/issuer_tags.json` keeps the misspelling as an alias of the right spelling. **NEXT:** the rename to *ASE Certificate Bundles: A6 or T6 + L3* rides the next rename batch for Sam's approval there, never applied by a session; the all-family view is the next Exhibits slice.
- **A decided Review card stays decided (S649, #3260 `dc4ba840`, #3269 `88e96c5f`; Sam, 1:38 PM PT 2026-11-13, relayed by COBIx on #3223: *"I changed those las positas exhibits in the exhibit commons and think we have a loop going where the reanalysis does know I just relied on them and then brings them back endlessly"*; `sam-review-loop-las-positas-2026-11-13`).** The tab's `reconcileReview` (`exhibits.js`) reads the saved `unified_title_assignment` rows on load and on each return to the tab (anon, Range-paged, 40 titles a request, 20 s timeout); a card with a saved title leaves the open queue, a cleared conflict card counts as decided, and while the read is pending or failed the card actions are off with the reason. `kb/_build_exhibits_review.py --live` reads the same rows with the public anon key, by the tab's rule; `daily_build.sh` passes `--overlay-fresh`; with no live read, a content guard (the decided-title set) exits 3 rather than bring a decided title back. The daily run dispatched 23:53Z (`28569a14`, 00:02Z) took `kb/exhibits_review.json` held from 168 to 0; the conductor confirmed all 168 old held raw titles are keys in the synced overlay (2,744 keys), and 201 assignments were saved 2026-11-13 (*as reported*). `tests/exhibits_related_actions.test.js` reads `tests/fixtures/exhibits_review_measured_cards.json`, so an empty queue keeps `main` green (#3269; `p-test-reads-live-review-file-s649`). The build record as the worker wrote it: `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S649 checkpoint)*. **DECIDED** `d-exhibits-review-reads-saved-titles-s649`: the Review tab and its builder read saved titles from COBI; a decided card leaves the queue; with the read failed, card actions are off. **DECIDED** `d-review-builder-anon-read-s649`: the builder's live read uses the public anon key under `--live`, never the service key (COBIx's option, taken for least privilege and so tab and builder read the same rows); the lint that said the builder makes no network call now reads "one anon read, only under --live, no key, no write". Tests: `tests/exhibits_review_reconcile.test.js`, `tests/exhibits_review_build_test.py`.

## Moved from the lane (S666 checkpoint)

Verbatim from `docs/reference/lanes/cer-procedures.md`, compacted under the lane budget.

- **The #3223 and #3228 follow-ups (S648, #3241; follow-up #3248 `2e5bcfc9`)** moved verbatim to `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S649 checkpoint)*. Its decisions stand: `d-named-credential-issuer-tag-or-half-s648` (a course names a title only through an issuer tag or enough of its words; `kb/reference/issuer_tags.json`), `d-or-between-tests-coded-as-written-s648`, `d-comptia-series-is-alias-s648` (wiring `series_aliases` into `kb/credential_aliases.py` is open), `d-official-name-source-confidence-s648` (`name_source` strong, partial or limited), `d-comptia-after-ase-s648`. The Las Positas card is answered by Sam's own saves (closed on Sheet 195 card 1; above). **Sheet 195 card 4, carried out (Sam: *"Fix both, remove the Water Treatment row"*, Complete pressed 01:18Z 2026-11-14; `sam-sheet-195-answers-2026-11-14`; DECIDED `d-cvma-three-rows-guarded-s649`, `d-cvma-three-rows-applied-s649`):** #3275 (`b27d7aab`, merged 02:12Z) ran one migration, `kb/migrations/2026-11-14_s649_cvma_three_rows.sql` (run 43542969094): two guarded UPDATEs changing the value alone (the person's reviewer and reviewed_at kept; before-values in the receipt `kb/receipts/migration_s649_cvma_three_rows_43542969094.json`) and one guarded DELETE of the Water Treatment Facilities row (whole in the receipt); the rollback restores all three. The same PR hand-edited three `kb/credentials.json` curator records (the two veterinary issuers corrected, the CVMA record under Water Treatment Facilities removed; `tests/cvma_three_rows_s649.test.js`) because the nightly only adds; the conductor took those copies as inside card 4. After the daily run, no published record carries the misspelling, and Water Treatment Facilities' issuer is the State Water Resources Control Board. `kb/reference/issuer_tags.json` keeps the misspelling as an alias; the `kb/status/*.json` card titles and three history docs keep it (left). The record as the worker wrote it: `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S649 final refresh)*. **NEXT:** the rename to *ASE Certificate Bundles: A6 or T6 + L3* rides the next rename batch for Sam's approval there, never applied by a session; the all-family view is the next Exhibits slice.

## 2026-11-16 (S666 SkyDipper, Sam's session): a person's save is the end of the question

- **A sweep that proposes a move away from a person's own save asks him to repeat himself.** The 2026-11-13 Another look build held 6 cards, and every one was a title Sam had saved that afternoon: the sweep read the overlay's saved title as the current state and proposed the classifier's alternative against it. #3396 drops a move whose current title is a person's overlay save, keyed by the reviewer (a bot cohort's save still gets its card), so the sweep fell to 0 cards.
- **The fold's revise lane needs the same test.** `_fold_unclassified.py` may supersede a human-reviewed title only with a person's row; a machine row never does. It moved 0 rows today, which is the point: the guard costs nothing until a fold tries it.
- **The rule now lives in doctrine** (CLAUDE.md, *person-settled wins*, #3395): a person's save is terminal, keyed by raw title or record key so it survives re-id and rebuilds, and a machine reopens it only on new source evidence, never because a score or fold moved.

## S775 (SkyQuokka, Sam's session, 2026-12-05): the subject fill resolves folded disciplines

- **The miss:** `kb/reference/subject_discipline_map.json` names official MQ disciplines, folded alternates among them
  (Theater Arts, Physical Education, Dietetics/Nutritional Science; 26 codes); the CSR keys the canonicals. The fill's
  lookup missed every alternate without an error. #4200 resolves through `kb/_alias_canon.py`'s
  `alternate_to_canonical()` when the CSR does not key the name: 4 more fills offline (three to THTR, one to FDNT), no
  existing fill moved. KB note: `docs/kb-notes/methodology-a-reader-keyed-by-canonical-discipline-drops-folded-alternates.md`.
- **Batch 2 was a rule fix, not a family.** Of the 368 worklist titles left, 349 have no signal at all (no college
  course credited and no issuer family). The remaining issuers do not fit a family: UA Journeyperson votes HVAC 24
  against PLMB 22, as IBEW does; DANTES/DSST, NCCER and IBO span disciplines. Reading what colleges credited a family's
  titles to, before keeping the family, is the test that held (#4185 and now).
- **The first nightly under the default had not run at checkpoint time:** run 47375828557 (2026-12-04T16:25Z) came
  before #4184 went live at 17:30Z; the next is 2026-12-05T07:47Z, and the recount against 1,492 is owed after it.

## S776 (SkyPotoroo, Sam's session, 2026-12-05): Exhibits production filing, note 1 of 3

- **A ruled CSV becomes one plan, then one apply.** Sam's 557 title changes (COBIx's relay of his Dec 4 5:03 PM PT
  approval) went in as `kb/cred_rename_plans/2026-12-04_exhibit_common_titles.json`, built by
  `kb/_build_exhibit_common_titles_plan.py` from the committed CSV (#4206). The dry run named what it would hold before
  anything moved: 555 applied, 1 held (the ASE bundle, which collided with Sam's Nov 17 saved override), 1 already done
  through its Review card. `cred-rename-apply.yml` `only_plan` (run 47472089763) applied it as 6611823f.
- **A rename that lands on a key with a row of its own takes a 409, and the row there wins.** 1 of 519 `kb_curation`
  moves: the *Automotive Maintenance & Light Repair* issuer override said Santiago HS; the new key already said Summit
  HS. The apply left it; the shown issuer is now Summit, for Sam or COBIx to settle.
- **Held Review cards take an assignment row, not a rename.** The 4 cards still under `_UNCLASSIFIED::` received
  `unified_title_assignment` rows through a committed migration (#4208, run 47474724886, verified live 4/4), so the
  nightly CER run folds them like any other assignment.
- **A bulk title apply breaks every real-data test that pins a title.** Nine tests went red on `main` after the apply:
  they asserted a renamed title or the pre-apply state of the data. The fix (#4211) reads a title through the moves
  (`tests/lib/title_now.js`, `tests/lib/rename_rewind.py`) instead of re-pinning the new strings. CI's lints job stops at
  its first red step, so on the plan PR the standards tests behind `fold_unclassified` never ran: a green subset says
  nothing about the steps after the first failure. KB note:
  `docs/kb-notes/methodology-a-bulk-rename-breaks-tests-that-pin-titles.md`.
- **The migration runner's write-back guard (#4205):** a backup whose UPDATE rows all stand unchanged after the write
  rolls the file back (`scripts/supabase_migrate.py`; `tests/supabase_migrate_test.py`); the
  `data_write_rollback` follow-up is marked done.

## S777 (SkyNumbat, Sam's session, 2026-12-07): a plan that overrules a save; family checks after a ruled title lands

- **A later ruling overrules an earlier save by naming it.** Sam's Dec 4 title for the ASE bundle collided with his own
  Nov 17 saved override. Plan `ase-bundle-a6-t6-l3-2026-12-07` (#4295) carries an `overrules` field naming the one
  stored value it replaces, and `kb/ruled_renames.py` honors it on that exact value only, so no other save can be
  run over. Supersession is now global across plans: an earlier plan's entry whose old title a later plan names reports
  done. Apply run 47837175470: 5 applied, 0 held, 677 done.
- **A title a ruled plan landed on is ruled.** After the apply, `tests/credential_family_test.py` read the new title
  as an unruled family member and went red (lints(6)); #4301 counts a landed ruled title as ruled. A generated file the
  apply changes (`credential_reference_data.js`) stays red in `credential_catalog_issuer_key_test` until the dashboard
  run rebuilds it: dispatch it in the same sitting as the apply.
- **The runner reads only "N/M checks passed" counts.** #4299's test printed its count in another shape and the
  runner read it as nothing; head 427ea4c0 prints the shape the runner parses.

## S808 SkyAvocet (2026-12-14): the 103 held titles (#4791)

Sam ruled every held title in one sitting (97 kept at 8:35 AM PT, six one at a time). COBIx split the work: (a) load
the rulings, (b) fix the path that held them. #4794 loads 103 `unified_title_assignment` rows add-only with an undo that
deletes only unchanged rows. #4795 measured each fix against Sam's own answers: 40 of the 103 now settle to his title
and 0 to any other, and the issue's ~55 estimate dropped to 32 for F1 once guards stopped four mis-settles. **Lesson:**
score a fix on the human's rulings it was built from, and count mis-settles beside settles; a rule that settles more but
names one title wrongly costs more review than it saves.

## S810 SkyGodwit (2026-12-15): the Dec 14 nosubj ruling

Sam's *"use construction"* (2026-12-14, 2:18 PM PT) settled LATTC's ST MAIN batch: #4807 filed `nosubj_2026-12-14`
(8 `subj_override` rows, CNST, cohort `exhibit-subject-nosubj14-s810@bot`) and added `STMAIN` to
`subject_discipline_map.json`, so the nightly fill can carry the subject to the other ST MAIN credentials on its own;
#4808 put the live check on the receipt (live SELECT n=8). **Lesson:** a ruling on one batch reaches its siblings
through the map the fill reads, not through more override rows; the proof is the next nightly count (11 more CNST, the
no-subject worklist at 0), which is still to be read.

## S814 SkyTurnstone (2026-12-15): keep all 374, and the local title is not the canonical title

- **Two kinds of title, two owners.** Sam: *"there has been confusion about the difference between the locally assigned
  exhibit titles, which should not be changed and the canonical CER title i assign, which sit above the local titles
  and allow us to see all the local titles that point to the canonical title"*; and *"all the local titles will still
  appear in the map custom reports, so they can be restored if needed"*. He kept all 374 titles that left MAP under
  their current reference titles (`r-left-map-keep-all-374-sam-2026-12-15`); #4848 loads 374 add-only
  `left_map_decision` `keep` rows under `left-map-keep-s814@bot`. Six places in the UI still blur the two kinds (the
  CER procedures lane names them).
- **A decision that changes no committed file cannot move a count built from committed files.** The Commons status
  counts `stale_kb_entry` title cards in the committed `kb/exhibit_audit/latest.json`; a keep saved only in
  `kb_curation` left that count where it was until the nightly writes `kb/left_map_decisions.json` (#4848's path). Note:
  [`methodology-a-count-built-from-files-moves-only-when-a-file-does`](kb-notes/methodology-a-count-built-from-files-moves-only-when-a-file-does.md).
- **"Left MAP" partly meant "spelled with a space".** The list is `kb/_audit_exhibits.py`'s `stale_kb_entry`: a
  `unified_titles.json` key missing from the stripped *Exhibit Title* of the MAP Custom Report. Of the 374, 308 appear
  verbatim in the committed course-credit listings, 9 differ only by a trailing space, 1 by case or punctuation, 56 not
  at all; the 9 were compared unstripped against stripped. The conductor's 15:10Z scan found 420 mechanical spacing
  errors in the local titles (379 tabs at Modesto Junior College, 34 doubled spaces, 4 after an opening bracket, the 9
  trailing). Sam: *"flag the leading and trailing stuff so i can correct on map"*: the fix is a flag he acts on in MAP,
  never an edit on our side, and the auditor compares stripped to stripped.

## S815 SkyRedshank (2026-12-15): a merged load is not a loaded one, and spacing is flagged, never fixed

- #4848 merged and the runner refused the whole insert: `kb_curation.reviewer_label` is a generated column (`428C9`).
  One transaction, so nothing was written; a live read showed 0 `_LEFT_MAP::` rows. #4858 drops the column. Before
  writing an insert, read the table's columns for `is_generated`; a dry run on a branch cannot catch it, since the
  runner applies only from `main`.
- #4854 made the spacing flag durable: a generator reads raw titles before any stripping, the Exhibits List names the
  fault in words, and the auditor compares stripped to stripped. The correction happens in MAP (Pedro, per Sam), and
  the flag's count falling after a data pull is the check. A new daily build step raises the step-block count in
  `tests/apply_concurrency_test.py`.

## S817 SkyKilldeer (2026-12-15): the keep load is live, and the pair runner is built before the pair apply

- **Done means live, recorded where the load is.** supabase-migrate run 49623192403 applied #4858's 374 `_LEFT_MAP::`
  keep rows; the SELECT at 19:10:54Z (374 rows, 374 distinct keys, cohort `left-map-keep-s814@bot`, 0 other reviewers)
  went onto the receipt in #4870. The follow-up measures closed one queued step without a write: of the rules list's 71
  `left_map_keep` rows, 57 are inside the 374 and 14 left the list, so the planned INSERT under `exhibits-rules-s683@bot`
  was moot. Measure a queued write against today's inputs before carrying it.
- **Simulate an apply end to end in a scratch worktree before shipping its runner.** Running the pair plan, applying it
  to a copy of the records and rebuilding showed what no unit test did: Rule 1 then proposed 92 twins of twins
  (*Substance Abuse (Industry Certification) (Industry Certification)*), because a rule that re-decides its own scope
  read its earlier output as new input. The fix is a fixed point (`ON_TWIN` skip, `rule_made` in
  `kb/exhibit_blocker_rules.py`): after it a rebuild yields 0 re-points, and the 61 confirms repeat harmlessly.
- **A workflow that runs the rename apply must rebuild and stage `kb/credential_title_moves.json`** and the files derived
  from it, or the next build reads the old moves beside the new titles.
- **The committed pair list is pinned to a reviewed snapshot** (`tests/exhibit_blocker_rules_test.py` holds COBIx's hashes),
  so the runner reads a fresh plan but never commits a rebuilt list; the stale list makes the test skip its count pins
  while the hashes differ, which is the signal that a new review is owed.
- **A digest gate makes a dry run and an apply the same plan.** `cred-pairs-apply.yml` applies only when `expect_digest`
  equals the dry run's `pairs_digest` (`015194f7b30a4310` on Dec 15): 146 rows (85 re-points, 61 confirms), 68 new
  canonical names, 0 re-points touching the 374 keeps, no `kb_curation` row to move.
- **A rule that mints canonical names waits on the person who assigns them.** Sam ruled on Dec 15 that the canonical CER
  title is the one he assigns; no memory row records him approving Rule 1's 68 names, so the session held the apply
  for his word (`pair-apply-held-for-sam`) and built everything up to it.


## S819 SkyYellowlegs (2026-12-15, Sam driving): the pair report, the no-course hold, and two digests

- **A digest binds an apply to its rows, so leaving rows out is a planner rule, not an exception list.** Sam asked that
  two names with no credited course stay out; #4884 holds any row whose new canonical takes no articulation with it
  (`NO_COURSE_HOLD`) and plans again, which moves the digest from `015194f7b30a4310` to `e0149e7c75046f47`. Report
  both digests beside the rows each binds (#4885).
- **A local dry run that prints the runner's digest proves the local report is the runner's rows** when the artifact
  host (productionresultssa5.blob.core.windows.net) is blocked from sessions.

## S820 SkyAvocet (2026-12-16, Sam driving): what an apply leaves behind

- **An apply that moves every exhibit off a canonical title must retire that title in the same run.** The pair
  re-point emptied five titles and left their keys in `kb/credentials.json`; three checks on `main` went red the next
  hour. Retire means three files together: the key moves to `kb/credentials_retired.json`, a line goes in the ledger
  `kb/unclassified_fold/retires.json`, and `kb/credential_title_moves.json` is rebuilt. Without the ledger line the
  Exhibits review list shows the old title as a dead end (#4890).
- **A person's save keyed by a title does not follow the exhibit to a new title.** Nine re-pointed titles carried a
  common subject Sam saved; the new twin read its subject from its listings and differed on eight. Carry the save in
  the apply, or as an insert-only cohort afterward (#4900).
- **"A new key takes the row's issuer" was right for the graded split and wrong for a cert-based twin.** Scope a rule
  to the planner rule that needs it (`keep_listing_issuer`, set by `rule_cert_twin`), and keep the undo file equal to
  the tree it restores (#4898).
- **A lint shard stops at its first failing step, so a red `main` can hide a second failure.** Before calling a
  fixes-main PR done, run every test that reads a file the PR touched; #4890's own CI surfaced two the main run never
  reached.
- **A test that compares a committed plan to today's MAP read must allow MAP to move.** Exhibits leave MAP and
  spellings get corrected daily; count what the plan moved, what a later apply moved and what left the map, and compare
  spellings with spaces collapsed (#4897).
- **A file `git ls-files` lists may be absent in CI.** `scripts/pin_status_data.sh` sets aside bot-added files; a
  test reads only the files that exist (`tests/pages_size_guard.test.js`).
- **A field a census writes for the first time is new data for every test that reads its file.** #4894 taught the
  page to show *Duplicate in COCI*; the census wrote the first 18 an hour later and five checks on `main` went red,
  one of them a real fault (a sentence that subtracted 461 and printed a target that needs 479). Fix in #4904.
