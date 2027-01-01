---
title: "CPL Pathways tab — apprenticeship-to-baccalaureate course maps (lessons)"
date: 2026-07-10
tags: [lessons, cpl-pathways, cerritos, ironworker, baccalaureate, clep, cac-presentation]
artifacts:
  - cpl_pathways.js
  - cpl_pathways_data.js
  - tests/cpl_pathways.test.js
related:
  - "[[reference-ui-design-system]]"
  - "[[reference-daily-dashboard-data-pipeline]]"
---

# CPL Pathways tab — apprenticeship-to-baccalaureate course maps

Workstream scratchpad. Session 112 side-lane (SkyIron, 2026-07-10), commissioned
by Sam for the **California Apprenticeship Council — Third Quarter Meeting,
August 13** (topic: CPL and the community college baccalaureate of applied
science in CTE disciplines), using **Cerritos College's Field Ironworker
Supervisor BS** (first cohort fall 2027) as the showcase.

## 2026-07-10 — v1 ships (SkyIron)

### What shipped

- **🎓 CPL Pathways tab** (`#cpl-pathways`, top-level nav — deliberately
  ungrouped so it stays prominent through the CAC-prep period; slot it into a
  `nav_groups.js` group later with a one-liner).
- `cpl_pathways.js` — static lazy renderer (map_export.js pattern: injected
  scoped CSS, createElement/textContent only, CONFIG-free).
- `cpl_pathways_data.js` — the curated pathway DEFINITION (requirements only).
- `tests/cpl_pathways.test.js` — 50 checks (Rule-4/static invariants, key
  normalization both directions, live-index building, unit buckets, `no_count`,
  baked fallback, full render, XSS, idempotent activate).

### The architecture call that matters: derive ✓ from live data

The tab does NOT bake "which courses are CPL". The data file carries the
degree's REQUIRED coursework; at render time the tab lazy-loads the CER
dataset (`credential_reference_data.js`, regenerated daily from the MAP
platform) and checks each course code against the college's articulation
lines (`subj`+`num`, number-normalized so "40.5" ≡ "40.50"). CLEP ◆ options
come from the ESLEI 24-35 systemwide chart already baked into CER rows
(`ge_credit`). Consequences:

- When Cerritos adds its Structural-track articulations in MAP, those courses
  flip ✓ on the dashboard **with no code or data edit**.
- The billboard number (31.5 units) is *live-verified*, not copywriter memory.
- Baked `cpl:`/`clep_fallback:` stamps cover a CER load failure (honest
  "showing the curated snapshot" note).
- `no_count: true` sections render + live-resolve but stay out of the unit
  buckets — used for the alternate-track course list so a future ✓ flip can't
  double-count the major (a student completes ONE track).

### The numbers (live-verified 2026-07-10)

- **15 Cerritos IWAP courses articulated in MAP = 31.5 units**, all Credit By
  Exam — the A.S. major (27–29 units, Reinforcing or Structural core) is fully
  covered. THE billboard stat: "your journeyworker card is worth 31.5 units."
- **24 CLEP exams** carry systemwide GE credit (ESLEI 24-35) across all four
  title 5 §55063 divisions → **15 GE units** of the CGEC admission gate are
  CLEP-eligible on the map. ✓31.5 + ◆15 = **46.5 units = 39% of the 120-unit
  degree** without repeating training or sitting GE seats.
- 9 more IWAP courses (21.5u, Structural track + welding) sit in COCI awaiting
  MAP articulation — rendered as the "articulations in progress" card.

### Program facts recovered (research fleet, 2026-07-10)

- **BS in Field Ironworker Supervision** (press name; regionalcte record says
  "Field Ironworker Supervisor"), TOP 095700. Two-part structure: A.S. + GE
  gate → 2 years upper-division, online for working ironworkers. Upper-division
  topics: industrial trades leadership, HR, labor law, operations, enterprise
  IT, cost estimating/control, negotiations, accounting, multicultural
  communication, advanced CAD.
- **Approval drama**: provisionally approved 2025 → CSU duplication objection →
  BOG January 2026 hearing → CSU withdrew → CCCCO final approval Feb 2026
  (AB 927). Developed with the California Field Ironworkers (Locals 416/433).
- **A.S.**: "Apprenticeship: Field Ironworkers" — 60u, 27–29 major units,
  Reinforcing or Structural core; stackable Certificates of Achievement
  (Reinforcing 34u / Structural 38u). GE gate = **CGEC 24–28u** (Cal-GETC 34u
  also accepted; Plans A/B/C retired fall 2025).
- **Sales facts**: 1,300+ supervisor openings/yr in LA County; +$34K/yr wage
  premium; ≈$10,560 total tuition ($46/u lower, $130/u upper).

### Research-access lessons (worth remembering)

- **regionalcte.org's COURSES section is JS-rendered** — invisible to every
  crawler, cache, and archive; the sandbox egress policy additionally denies
  regionalcte.org + archive.org CONNECTs, and WebFetch gets bot-403s from
  cerritos.edu/edsource/courseleaf. **WebSearch's server-side reads were the
  only channel** — everything recovered came through targeted search snippets.
  To get the literal course table, someone opens the page in a real browser
  (Sam can screenshot it; swap the topic rows for the real course list then).
- The **local COCI snapshot** (`kb/reference/coci_course_list.xlsx`) had the
  full 24-course IWAP inventory all along — check local reference data BEFORE
  burning web-research effort.

### Open items / next concrete steps

1. **Start-term confirmation** — "fall 2027" is Sam's premise + same-cohort
   precedent (Mesa PTA); not independently confirmed. Verify with Cerritos
   before the CAC deck goes final.
2. **Real upper-division course list** — replace the topic-area rows in
   `cpl_pathways_data.js` when Cerritos publishes the baccalaureate catalog
   (or from a browser screenshot of regionalcte.org section-4).
3. **CGEC category-level detail** — the GE card uses the title 5 divisions with
   a 24u total; refine to Cerritos's published CGEC areas when confirmed.
4. **Iterate the visual with Sam** toward the Aug 13 deck: print/export mode?
   A standalone shareable page (fact-sheet pattern)? Billboard mock?
5. **Next pathways** — the model generalizes: add a program object per
   pathway (carpentry → construction management BS is the obvious #2).

### Same-day iteration 2 (Sam's feedback): status stages + PDF extract

Sam: *"I want them to see that this is discussion draft only — a mock-up of
what it could be — and use it to ask for feedback."*

- **Status stages** — `discussion-draft` (mustard, 📝) / `active` (hunter, ✓) /
  `tabled` (neutral, ⏸). The published default is the pathway's `stage` in
  `cpl_pathways_data.js` (fallback discussion-draft — a mock-up can never
  accidentally present as Active). The above-the-fold **selector is a
  per-browser VIEW override** (localStorage `cplPathwaysStage.<id>`) so Sam can
  flip the label live while presenting; changing the published default = edit
  the data file. Big banner above the hero + a matching stage chip in the hero
  meta row (so a cropped hero screenshot still carries the label).
- **⬇ PDF** — opens a print window with a clone of the map (toolbar stripped,
  CLEP exam panels expanded for the handout) and calls `print()` → save as
  PDF. The print window has no `:root`, so `var()` can't resolve — a
  literal-hex First Light token block is injected there (the sanctioned
  canvas/SVG-style exception).

**The switch left on 2026-12-27**, with the build of the approved mock (`docs/plans/cpl_pathways_live_build.md`): a visitor
met *Status: Discussion Draft / Active / Tabled* and could not tell what it did, and it relabeled one browser alone. The
label stays, from the data file; ⬇ PDF became *Print or save this page*; and nothing on the tab writes to browser storage.

### Close-out (2026-07-10, end of the SkyIron side-lane)

**State:** #732 (the tab) + #733 (status stages + PDF) both merged same-day;
live on Pages. Sam sent the link to colleagues for a first look — the tab is
now in its feedback-collection phase, shipped as 📝 Discussion Draft.
**Roadmap:** iterate on colleague feedback → swap in the real upper-division
course list (browser screenshot of regionalcte section-4) → confirm fall 2027
→ pathway #2 (carpentry). **Next concrete step:** whatever the feedback wave
asks first; the continuation capsule is `docs/cpl_pathways_handoff.md`
(named, not numbered — the `session_<N>` lane belongs to the CSR mainline).
Durable learning distilled to
`docs/kb-notes/methodology-live-derived-pathway-checkoffs.md`.

### Same-day iteration 3 (Sam): Foothill BS views + the ⊕ adoption-option chips

Sam: *"They don't have as much CPL identified, but maybe this is an opportunity
to add in adoption option chips to courses where others have articulated…
I'm thinking of West LA and their solid work on Dental Hygiene."*

- **⊕ adoption-option chips** (violet, `adopt:{credentials|disc}` curated stamp
  → live-derived from every CER articulation line at OTHER colleges, home
  college excluded; expandable credential → college: course (units) panel;
  opportunity-not-credit — buckets untouched, ✓ rows never chip, legend line
  conditional). The chips turn a sparse map into an adoption menu.
- **Foothill Dental Hygiene BS** (SB 850 pilot original, fall 2016; quarter
  system): Foothill's MAP presence = 12 AP lines only → tiles read ✓0 / ◆17 /
  9%, and six ⊕ chips carry the story — West LA's RDA License (11 courses) +
  RDH License (capstone · pharmacology · nutrition) are the adoption model.
  Includes the 44-unit online RDH completion track card (`no_count`).
- **Foothill Respiratory Care BS** (AB 927 first cycle, fall 2024,
  RRT-to-BS completion, one online year): **the find — Foothill's catalog
  already awards 24 quarter units of CPL for the NBRC TMC (high cut) + CSE +
  RCP licensure + Law & Ethics**, so the map is scoped to the 68-unit
  completion path (24 CPL ✓ + 44 coursework) and the campaign line writes
  itself: catalog CPL nobody can see vs MAP CPL every counselor sees.
  New renderer knobs: `cpl.source` (college-awarded-outside-MAP phrasing),
  `total_tile_label`, `unit_system:"quarter"` (tile unit word + the CLEP
  panel's 4-quarter-unit chart minimum).
- Suite 69 → 84. Research: two agents, WebSearch-only again (Foothill's
  CourseLeaf bot-blocks like Cerritos's); unit values for CHEM/ENGL/COMM and
  RSPT 300/304 unverified — flagged in footnotes on the page itself.
- Parked (Sam, for another day): a looping harvest of all CCC catalog
  course/program data into Supabase — see the handoff's open items.

### Same-day iteration 4 (Sam): ⚡ Quick Adopt v1 — the intake queue

Sam picked "intake queue in COBI" from the v1 fork (vs MAP deep-link / both /
design-doc-first). Every ⊕ adoption panel now carries **⚡ Quick Adopt**: an
inline form (college* / name / work email* / note) POSTing to the new
**`cpl_adoption_interest`** table stamped with the full pathway context
(program, course, credentials, the other-college precedent lines). RLS = the
cpl_reflections write-only pattern: anon INSERT-only (`status='new'` check),
NO public SELECT (contact info never publicly readable), team SELECT via
`is_allowed_reviewer() OR team_pass_ok()`; rows immutable to the public after
insert (triage RPC comes with the lane build). Schema of record:
`kb/supabase_adoption_interest.sql`; migration `cpl_adoption_interest_intake`
applied 2026-07-10. Suite 84 → 97. **Next step on this thread:** a small
adoption-queue lane (team-gated) + re-point the button at the MAP Exhibit
Module's authenticated adoption flow when Malone exposes one.

### Day close (2026-07-10, the SkyIron high-rise)

Final riders: **#740** — Teams unfurls now read **"COBI ᶜᴾᴸ — …"** (Unicode
modifier-letter superscripts in the GENERATOR-owned title, `COBI_TITLE` in
`excel_to_dashboard.py`, + og:title/og:description in both HTMLs; the rewrite
proved idempotent so the daily cron won't churn). And the **uc_desc_lane red-X
saga**: diagnosed the pinned ECED fixture drift, raced the mainline to the
same presence-conditional fix — SkyMighty's #739 won by minutes; #738 closed
as superseded; **suite fully green (154/154)** for the first time in days.
Six SkyIron PRs merged (#732–#736, #740), one superseded (#738). The lane
rests in feedback-collection; continuation = `docs/cpl_pathways_handoff.md`.

### Safety patterns honored

- Rule 4: tab shell mirrored in both HTMLs (test enforces byte-identity).
- Static-consumer pattern: no generator changes, no cron-owned files touched.
- Design system: `var(--token)` only; glyph-paired status colors (✓ hunter /
  ◆ cobalt / ○ neutral); no raw hex; no innerHTML with data.

---

## 2026-07-14 — StarRunner: the DIRECTORY tier — every CCC baccalaureate

Sam's ask: expand CPL Pathways to **all CCC baccalaureate degrees in the
system**, so students/faculty see CPL along the whole associate→bachelor's
pathway and colleges see where peers already approved CPL they could adopt.
"Rather than a chip for each pathway, make a drop down." + "Push back or
recommend a better strategy."

### The strategy call (the pushback)

Hand-curating 40+ full course-by-course maps like the 3 featured ones is
**infeasible and unsourceable** — the per-college catalogs that carry the exact
course lists are the same CourseLeaf/COCI pages that bot-block us, and there's
no course→program join in our data. So the tab became **two-tier**:

- **Featured** (`cpl_pathways_data.js`, unchanged) — the 3 deep hand-curated
  maps (Cerritos Ironworker, Foothill DH / Respiratory). Full course lists,
  stage banner, campaign, PDF.
- **Directory** (`cpl_baccalaureates_data.js`, NEW) — one auto-generated card
  per baccalaureate (45 today), **program metadata only**; the CPL picture is
  **derived live** in `cpl_pathways.js` from the CER dataset.

### The keystone: CER carries a TOP code on every articulation line

`unified_titles[].articulations[].top` (+ `.local[].colleges/subj/num/u`) lets
us join each baccalaureate to live MAP CPL data by **TOP-family + college** — no
course list needed. Per card we derive:
- ✓ **CPL this college already articulates in the field** (byCollegeTop4).
- ⊕ **Adoption pool** — credentials peers articulate that this college does NOT
  (byTop4 minus the home college's own), sorted by #colleges, ⚡ Quick Adopt on
  each (reuses the featured `buildQuickAdopt` + `cpl_adoption_interest`).
- 🏛 **field cohort** — the same-TOP baccalaureate colleges (the peer network an
  adopted articulation travels; home chip green, non-Active status-tagged).
- ◆ GE-by-CLEP count (systemwide, reused).

The picture is honest at both extremes: **Automotive (0948)** = 5 own + **82
adoptable from 27 colleges**; **Biomanufacturing (0430) / Respiratory (1210)** =
the mustard **"CPL frontier — be first"** banner (0/0). Cards track MAP live —
a new articulation lights up with no edit.

### Build notes

- Generator `kb/_build_baccalaureate_pathways.py` reads
  `tmc/source_data/coci_program_export_2026-06-17.csv` (AWARD =
  "Baccalaureate of Science/Arts"), filters non-Inactive (45 of 46 rows; drops
  the superseded Rio Hondo Auto), and resolves the **COCI→CER college-name
  bridge** ("FOOTHILL"→"Foothill College", "WEST L.A."→"West Los Angeles
  College") to an exact `cer_college` key (7 have no CER CPL → frontier cards).
  Re-run when a newer COCI export drops in.
- Renderer: `buildDirectoryIndex` (global, over the same CER payload — the
  featured `buildLiveIndexes` is single-college), `resolveDirectory`,
  `renderDirectory`; the chip picker → a grouped `<select>` (★ Featured optgroup
  + one optgroup per field). Adoption pool caps at `DIR_POOL_CAP=20` with a
  "Show all N" toggle so the Automotive wall (82) stays digestible.
- Boot: both HTMLs load `cpl_baccalaureates_data.js` (Rule 4); `activate()`
  lazy-loads it too as a fallback.
- Tests: `tests/cpl_pathways.test.js` **97 → 132** (directory index, resolver,
  dropdown routing featured↔directory, frontier college, pool cap/toggle, data
  file parses + join keys, boot in both HTMLs). Real-Chromium verified all four
  card shapes (featured deep map, rich pool, frontier, capped) — 0 console
  errors.

### Open items / next steps

1. **Feedback wave** — Sam to react to the directory shape; likely asks: card
   density, whether to fold GE-CLEP detail in, per-field landing.
2. **Deepen-on-request** — convert any directory program into a full featured
   course map when Sam flags a priority (the hybrid loop).
3. **Refresh cadence** — the COCI export is a 2026-06-17 snapshot missing newer
   approvals (e.g. Cerritos Field Ironworker isn't in it — it's a featured map).
   Drop a newer export + re-run the generator to add programs.
4. **Cohort precision** — grouping is by TOP4; a couple of broad TOP families
   (2199 "Other Public/Protective") mix arguably-distinct programs. Fine for v1.

### Safety patterns honored (this pass)

- Rule 4 (both HTMLs byte-identical — test enforces); static-consumer (no
  generator/cron files touched); `var(--token)` only, no raw hex; createElement/
  textContent only (XSS). `cpl_adoption_interest` RLS unchanged (no public
  SELECT). `package.json` reverted after a local-only Playwright install.

### Same-day iteration 5 — the metric: units → "sus" → COURSE COUNTS

Sam poked the live tab and asked for two things: the **total on the ✓ tile**,
and **current/potential per dropdown entry** ("e.g. 12/32"). First cut used CPL
**units** — and Sam's instinct flagged Automotive's `127/357u` as "sus." He was
right, and the dig became the valuable part:

- **The unit totals were course-catalog footprints, not student-claimable CPL.**
  Santa Ana articulates 31 automotive courses = 127u, but **4 different courses
  all map to ASE A4**; a student holding A4 gets one course, not four. CPL is
  granted **per credential**, so summing course-units double-counts competencies.
  (Also caught a real double-count: a course articulated to several credentials
  — `AVIATEK 1` → FAA Airframe AND Powerplant — counted twice.)
- **Fix (Sam's call): course COUNTS, not unit sums.** `current` = distinct
  courses articulated; `potential` = current + adoptable credentials. A count
  reads as *coverage*, not degree-credit, so no "357 units" that makes a dean
  wince. `resolveDirectory` dedups by distinct course; the ✓ list groups by
  course listing its credential(s). #777. Tests 132 → **137**.
- **Lesson (`methodology-verify-consumer-before-migrating` cousin):** when a
  metric looks inflated, check whether you're counting the *catalog footprint*
  vs *what a person actually holds*. The unit of account here is the credential,
  not the course-unit.

### The CER credential-merge doctrine (Rule 8c) — spun out of the "sus count"

Chasing the inflation opened a **new curation lane**: merging redundant CER
credential titles. This is the **CER exhibit-credential lane** (`_CREDENTIAL_
REVIEW::` + confirm-merge), **NOT** the CCR's M-ID course convergence — wave 4
(multi-college course ranks 2,001–4,000) would roll right past it. Ratified
doctrine, now **Rule 8c** in `.claude/skills/exhibit-canonicalization/SKILL.md`:

1. **Mechanism/assessment qualifiers collapse** — `(with Practical Assessment)`
   is *how* credit is verified, not a competency → fold into the base cert.
2. **Industry cert vs local course-Cx is a SPLIT, not a merge** — the CPL basis
   is the axis. *This is why the automotive count is legitimately large, not
   junk-redundant* (ASE certs + bundles + local Cx courses are all distinct).
3. **Narrower competency doesn't fold** (Brake *Inspection* ≠ Brake *Service*).
4. **Read the curator's own curation before assuming a mis-issue (Rule 9).**

Two passes APPLIED via the `cred-rename-apply` workflow (Rule-9 pre-flight —
fresh read, pending-merge cross-check, INSERT-only cohort rows, doctrine in
Supabase `merge_doctrine_notes`):

- **#778** — the **10 ASE `(with Practical Assessment)` → base-cert** folds
  (A1–A8, G1, L1). Verified: `credentials.json` 2016 → 1993 keys, all 10 gone.
- **#779** — the **Long Beach `Automative` cluster** (AUTO 611–619, catalogd
  with LB's OWN "Automative" typo). Rule 8c-4 self-corrected mid-flight: the
  Rule-9 read showed **Sam had deliberately set `issuer = ASE`** + CPL Type
  Industry Certification, so these are ASE-competency exhibits, **not** local
  Cx. **6 folded** into ASE certs where the competency matched exactly (611→A1,
  612→A2, 613→A3, 615→A5, 616→A6, 619→A9); **2 spelling-only fixes** where the
  competency is narrower per 8c-3 (614 alignment ⊊ A4, 618 fuel ⊊ A8, keeping
  Sam's ASE issuer); 617 A/C left as-is. Scope: `docs/ase_practical_merge_scope.md`.

**The big reframe for the pathways tab:** the adoption-pool counts are **mostly
legitimate** — a rich field genuinely carries the ASE cert family AND distinct
local Cx courses. The only true dupes were the mechanism variants + a college's
catalog typos. So `/100` on Automotive isn't loose; it's real.

### Checkpoint state (2026-07-14, StarRunner — session close)

**Shipped + merged:** #774 directory tier · #775 handoff · #777 course-count
metric · #778 practical-variant merge + Rule 8c · #779 Automative cluster +
8c-4 correction. All on `main`, tree clean, Supabase migrations verified.
**Side-lane discipline:** left `kb/cpl_todos.json` + the numbered
`session_<N>_handoff.md` untouched (CER mainline owns those).
**Open, non-urgent:** (a) directory feedback/polish; (b) deepen a directory
program into a featured map on request; (c) refresh the COCI export to add newer
baccalaureates; (d) the credential lane could use a **calibration re-seed** now
that Rule 8c exists; (e) generalize 8c-1 (`(with Practical Assessment)`-style
suffixes) beyond automotive.

## 2026-07-14 — StarMarathon: the retired-course filter (the "sus count" root cause)

Picked up StarRunner's **🔑 PRIORITY finding**: the directory ✓ counts are
inflated by **retired/renumbered course numbers the MAP platform still carries
as articulations**. Santa Ana Automotive read **31 courses** but the truth is
**~18 credentials** — MAP holds the retired `AT`-series (`AT 106`, `AT 112`, …)
*and* old `AUTO` numbers (`AUTO 53/54/A1/B33`) alongside the current
`AUTO 111–119`, so each ASE competency is articulated two or three times.

### What I verified before writing code (the join is the crux)

- Reproduced `resolveDirectory`'s `mine` list in Python for Santa Ana (0948) and
  joined it to the current MAP course catalog (`coci_course_list.xlsx` →
  `coci_lookup_data.js`, keyed by **college + SUBJ + normalized number**).
  Result: **31 distinct courses → 12 current** (19 dropped = 5 retired `AT` + 14
  old `AUTO` numbers). The 12 survivors map cleanly to ASE A1–A9 + Master + G1.
- **College-scoped is the right key, not subject-only.** All 19 stale courses
  are `coci_subjonly=True` (the SUBJ exists *somewhere*) but
  `coci_collegescoped=False`. A subject-only check would keep every stale one.
- Confirmed Santa Ana's catalog = **72 `AUTO`, 0 `AT`** (matches the handoff).

### Sam's data-quality question (mid-session) — and why the answer is safe

Sam asked whether the course export includes inactive/historical/draft rows (he
wants to count **only Active/Approved**). Findings:
- The **program** export (`coci_program_export_*.csv`) has a `STATUS` column; the
  **course** export ("Course List from MAP") has **no status column** — can't
  filter by status *within* it.
- But two independent tests show it's **already an active catalog**: retired
  numbers are absent, and only **0.04%** of `(college, subj, num)` codes carry a
  second control number (no historical versions retained).
- **The safety property that settles it:** the filter can only ever *drop a
  course absent from the catalog*. An active course is always in the catalog, so
  **the filter can never drop a genuinely active course** — worst case (if some
  inactive row leaked in) it's a no-op for that row. Sam chose **proceed with the
  MAP course list**.

### What shipped

- **Generator** (`kb/_build_coci_lookup.py`) emits a new sidecar
  **`cpl_coci_course_keys.js`** (`window.CPL_COCI_COURSE_KEYS`, ~1.85 MB /
  0.36 MB gz): `{ colleges:[…], keys:{ "<idx>": ["SUBJ NNN.NN", …] } }`, built
  from the same rows as `coci_lookup_data.js` so the two can never drift. Static
  (not a cron artifact) → committed, like `coci_lookup_data.js`.
- **Consumer** (`cpl_pathways.js`): `getCociKeyMap()` builds a
  `collegeUpper → Set("SUBJ NNN.NN")` once; `isRetiredCourse()` returns *drop*
  only when the college IS in the catalog and the course is NOT — **fail-open**
  otherwise (no catalog loaded, or college absent). `resolveDirectory` filters
  the ✓ `rawMine` list; a footnote names the catalog snapshot. Lazy-loads the
  sidecar in `activate()` (fail-soft), so it costs nothing outside this tab.
- **Scope decision:** filter **only the home college's ✓ list**, leave the ⊕
  adoption pool **inclusive** — a peer's recognized competency is still adoptable
  even if its local course number has rolled, and inclusiveness avoids ever
  hiding a real opportunity against a slightly-stale snapshot. The pool count is
  credential-based, so it wasn't inflated anyway.
- **Tests** `cpl_pathways.test.js` **137 → 143**: fail-open with no catalog,
  drop on catalog match (4 → 2), normalization guard, college-absent fail-open,
  boot wiring. **Real-Chromium verified:** Santa Ana Automotive now reads
  **✓ 12 courses · 18 credentials** (dropdown "12/81 courses"), list is all
  current `AUTO`, zero `AT`, catalog footnote present, no console errors.

### The reusable lesson (→ KB note)

`docs/kb-notes/methodology-filter-live-counts-against-current-catalog.md`:
live-derived counts inflate when the upstream keeps **retired identifiers**
alive; filter against a **current-catalog snapshot**, keyed **precisely**
(college-scoped, not subject-only), and **fail-open per entity** so you can only
ever remove a confirmably-stale record — never a valid one.

### Still open / flagged to the numbered mainline

- **ROOT fix (#1) is a mainline candidate** — a systemwide **stale-articulation
  data-quality signal** in the CER/CCR generator (flag any articulation whose
  `(college, subj, num)` is absent from the current course catalog). That
  tightens *every* count (CSR, CER tab, everything), not just this tab, and the
  all-college `CPL_COCI_COURSE_KEYS` set (or the same join) is reusable for it.
  Left for the next numbered session per side-lane discipline.
- Untouched: `kb/cpl_todos.json` + numbered `session_<N>_handoff.md`.

---

## 2026-07-15/16 — StarX: the Common Course Reference redesign (engine + two views + feeder fields)

Sam's "foundational" observation about the Auto CPL Pathway ("still duplicates
with different names") opened a full redesign. Arc + learnings:

- **The clutter wasn't naive duplication.** Across all 1,987 CER titles only 2
  naive drift-dupe clusters remained; the apparent redundancy was *topic
  fragmentation* (brakes across ASE A5 + local-Cx + inspection), legitimate under
  Rule 8c. Stripping ASE codes would NOT merge the like-courses (issuer/CPL-basis
  + differing names do the splitting) — so **don't strip; add structure**.
- **The pivot to CCR-identity linkage (Sam's call).** Course-grain adoption via the
  **minted M-ID / C-ID / CCN** join (`coci_minted_memberships`) — not fuzzy title
  match. Payoff twofold: the **field-agreement chip** on articulated courses ("N
  colleges also give CPL for this same course") is the DENSE, high-trust value;
  the course-grain opportunity list is honestly short (0–few for comprehensive
  colleges — a feature, per Sam's "pretty short").
- **Field-from-catalog, not articulation TOP.** `coci_articulations` stamps the
  2-digit TOP division ("58"); the program field is 4-digit ("0948"). Driving the
  join from the CATALOG fixed the 0-rows bug. The over-merge flag is
  **program/course-relative** (ref's canonical field vs the course's own) — precise
  (3 flags / 45 programs), and it caught the AUTO 116 → Construction mis-mint live.
- **Feeder fields = the multidisciplinary-program fix.** A management BS (Miramar
  Public Safety Management, TOP 2199) draws CPL from lower-div feeders (Fire 2133,
  EMS 1250, AJ 2105) under other TOP codes. `kb/pathway_feeder_fields.json` +
  aggregation → 0 → 34 courses / 104u of Fire CPL. (Sam's "pending in COCI" hunch
  was wrong — the courses were there; the single-TOP scope was the miss.) The
  committed JSON is the interim form of a Supabase program-supplement store
  (`in_coci:false` reserved for genuinely-pending courses).
- **Two views resolve the chip tension.** Chips are noise to a student, gold to a
  curator → **🎓 student** (course + local cert to present) vs **🏛️ college** (+ CCR
  chip, field-agreement, opportunities, ⚠ flags). Local cert (searchable on the
  college landing page) shown, canonical CER names held until curated (Sam).
- **Shipped:** #794 (engine, daily-fresh) · #796 (feeder fields) · #797 (two-view
  render, fails-open). Mockup iterated live in an artifact then ported. Deferred:
  the `map_college_contacts` coordinator/landing block; AUTO 116 split (CCR
  mainline); competency-spine adoption view (parked).
- **Method note:** heavy multi-turn artifact iteration with Sam (10+ refinements)
  before porting — the "prototype in a fast-feedback canvas, then port" practice
  paid off; the port was mechanical because the spec was locked.
- Untouched: `kb/cpl_todos.json` + numbered `session_<N>_handoff.md` (side-lane).

---

## 2026-07-16 — StarBoard: the AS/BS reframe — CPL magnitude + the qualifying-associate-degree callout (#803)

Sam asked for a comparison of the Miramar Public Safety Management BS pathway
(StarX's feeder fix, #796) against the college's published courses. The dig
produced a metric correction AND a cleaner mental model for the whole pathways
tab.

### The comparison (what I verified)

- **The feeders are correct.** Fire (2133) + AJ (2105) + EMS (1250) map cleanly to
  the degree's two tracks (Emergency Management + Law Enforcement) and its
  qualifying associate degrees; the PSMA subject's own courses split across those
  same TOPs (PSMA 460–470 EMS→1250, 475–485 Law→2105, 401–455 mgmt→2199). **PARA
  is correctly EXCLUDED** — it's *Paralegal* (TOP 1402), not Paramedic. (Verify
  before recommending: the "missing Paramedic feeder" hypothesis was wrong.)
- **The degree = 121u: 60 lower-division + 61 upper-division.** CPL rightly
  applies to the 60u lower-division *qualifying associate degree*; the 61u
  PSMA upper-division core (PSMA 401–490) carries **no CPL** (new courses) — so
  it's correctly invisible on the card. Sources: the college reqs page + SDCCD
  news via WebSearch; the site + curriQunet catalog bot-block WebFetch (the
  CourseLeaf/curriQunet block the SkyIron notes flagged — WebSearch server-reads
  are the only channel).
- **The "104.2 units" headline was inflated** — the same "sus" double-count Sam
  flagged on Automotive: **64.5u** is five *mutually-exclusive* entry academies
  (POST 24u OR SD Fire Academy 13u OR Corrections 11.5u OR Regional Fire 9u OR
  EMT 7u — a student does ONE), and **7.2u** is fifteen sub-1u State Fire Training
  CE modules (cert stackers, not degree-applicable units).

### The reframe (Sam's model — the durable idea)

Entry to a CCC BS **requires a qualifying associate degree**, so the feeder
Fire/EMS/AJ CPL counts toward **that associate degree**, not the BS itself. That
dissolves the inflation at the root: the AS CPL was never BS credit. Target model:

- **BS pathway** = the BS's own course requirements + CPL eligible for *those*
  (≈0 for a brand-new upper-division management degree) + a **one-line callout**:
  "Entry requires a qualifying associate degree — CPL is available for those
  (Fire, EMS, Administration of Justice)."
- **AS/AA/certificate pathways become their own first-class entries** in the CPL
  Pathways list — *later, when the program+course data to display them exists.*

### What shipped now (#803, the interim)

- **Course COUNTS, not the unit sum** — dropped the aggregate `units_total` from
  the CCR ✓ header + the directory ✓ tile (`cpl_pathways.js`); featured
  single-track maps (Ironworker) keep their unit billboard (no double-count there).
- **The qualifying-associate-degree callout** (`.ccr-scope`) renders on feeder
  programs (`ccr.feeders` present). Feeder ✓ courses stay **visible but relabeled**
  as associate-degree CPL — preserving the Fire faculty workgroup's board-deck
  story (#796) rather than emptying the card.
- Tests `cpl_pathways_ccr_render` 21 → **23**. No CIP-tab files touched (SkyLoft's
  lane).

### Next concrete steps (the deferred full build)

1. **BS-requirements-only cards** — wire the program's own required-course list
   (COCI has PSMA 401–490) into the directory/CCR card as the checklist, instead
   of deriving membership from articulations. Then the BS card shows its own
   (near-zero) CPL + the callout, and the feeder ✓ list moves off it.
2. **AS/AA/certificate pathways as their own entries** — needs the associate
   program+course data (the parked "CCC catalog → Supabase harvest"). Each
   qualifying AS (Fire, EMS, AJ …) becomes a pathway card where its rich CPL
   actually lives.
3. Then the BS callout can deep-link to those AS pathway cards.

Side-lane: left `kb/cpl_todos.json` + the numbered handoff to the mainline.

---

## 2026-07-16 — StarMora: the AS/BS reframe SHIPPED — cards on the authoritative program→course master file (#810)

Sam: *"let's do a run through of all the CPL Pathways on COBI to make sure the
correct courses are listed based on our new Program/Course master file."* The
run-through found the cards were listing the **wrong courses**, and the fix
became StarBoard's deferred full reframe — now unblocked by the committed
Program Course File.

### The run-through (what the master file exposed)
Joined every directory card to `program_course_graph.json` by **control number**
(globally unique — 20,044 distinct, one college each — so NO college-name
reconciliation needed for the join). Against the TOP-proxy the cards used:
- **34%** of the proxy's course universe was actually in the program;
- **8%** of the courses *rendered* on cards (✓ + ⊕) were in the BS;
- **0 of 39** baccalaureates had CPL on their **own** courses.

Every CPL ✓ shown sat on a lower-division **associate-degree** course. Santa Ana
Automotive BS showed `AUTO 100–216`; its real courses are `AUTO 300–499` (new
upper-division). Proof it's structural, not a join artifact: the articulated
courses were the *qualifying associate degree's* courses (Santa Ana Automotive
A.S. ctrl 04209 holds exactly `AUTO 102–119`). **CCC baccalaureates are
upper-division programs whose new courses carry ~0 CPL** — the CPL lives in the
qualifying associate degree, and (Sam) *that lower-division credit is accepted
toward BS access with none of the CSU/UC transfer limits* (the real power; CSU/UC
only take Cx for Cal-GETC GE).

### The reframe (Sam's four live refinements, all shipped)
1. **List the BS's own courses** (master file, not TOP) + **per-course potential
   CPL where known** — resolve each course's Common Course Reference → any peer
   that articulates it: `◍` potential / `✓` home-articulated.
2. **A.S./A.A. AND certificates** as first-class qualifying-credential sub-cards
   (same college, BS field + declared feeders) where the dense CPL lives.
3. **Embedded certificates especially** — detect `cert.courses ⊆ AS/AA.courses`,
   show the nesting (`⊂ N embedded certs` / `⊂ embedded`).
4. **Method & magic — required-core first** (Sam: *"rock star of the ages"*):
   COCI carries no required/elective flag (catalog-only), so infer it from
   structure — a course inside an embedded Certificate of Achievement is
   required-core, ranked by **field-family frequency** (foundational courses
   recur across the family; niche electives don't). Labeled inferred, catalog
   authoritative.
Plus the **transfer-mobility callout** in Sam's framing.

### What shipped (#810, MERGED, live)
- **`kb/_build_program_course_graph.py`** — join program title/award by control
  (fixes the `title:null` gap → 99% populated). Test +2 (16/16).
- **`kb/_build_cpl_pathway_membership.py`** (new) → `cpl_pathways_membership_data.js`
  (39 BS + **181 qualifying credentials**; 37 BS-course + 365 qualifying-course
  CPL marks; 54 KB gzip). NO-OPs without the graph; daily-regenerated (graph →
  membership) + committed so the page loads on merge.
- **`cpl_pathways.js`** — `renderMembership` supersedes the TOP-proxy CCR view
  when a program is in the join; fails open to CCR/legacy otherwise. Two-view
  (student/college) reused; `.col-only` chrome = ref chips + `core` badges.
- Tests: `cpl_pathway_membership_test.py` (15) + `cpl_pathways_membership_render.test.js`
  (19). Full suite **165 files green**; real-Chromium verified (student /
  expanded / college), 0 console errors.

### Lessons
- **Control number is the clean join key.** Globally unique across colleges, so
  the CB-long-vs-export-short name mismatch (which had left `title:null`)
  vanishes — join `prog_meta` by control, prefer Active on the rare collision.
- **College names still bite the CPL join.** Articulations/memberships use CER
  full names ("Santa Ana College"); the graph uses the CB upper form. `norm()`
  (upper) bridges nearly all; the directory's pre-resolved `cer_college` is the
  reliable per-family key.
- **Embedded-cert structure is a real required-core signal.** Santa Ana's
  Automotive A.S. → 7 embedded certs; every AS course sits in ≥1 cert, and
  family-frequency (x8 → x2) gives a clean foundational-first ranking. Distilled
  to a KB note (`methodology-embedded-cert-required-core-inference`).
- **The honest BS card is more compelling, not less.** Showing ~0 BS-own CPL +
  the dense qualifying-credential CPL + the transfer-mobility frame tells the
  real value story (lower-end CPL flows up with no limits) better than the old
  inflated ✓ count did.

### Deferred / next (carryover)
- **6 unmatched directory programs** (newest DH / Respiratory / Biomanufacturing,
  Draft/Review) aren't in the June membership export — they keep the CCR/legacy
  fallback until a fresher Program Course File / Data Mart Program File lands.
- **Featured hand-curated maps** (Cerritos Ironworker, Foothill DH/Respiratory)
  untouched — the Ironworker "BS" isn't in the export (only its A.S./cert), same
  AS-under-BS pattern, arguably intentional for the apprenticeship pitch.
- **AS/AA/cert as top-level dropdown entries** (not only in-page sub-cards), and
  **BS→AS deep-links**, if Sam wants them navigable on their own.
- Program **title/award** now populates from the export; the Data Mart **Program
  File** option would sidestep even that (handoff step 2).

Side-lane: left `kb/cpl_todos.json` + the numbered handoff to the CCR mainline.

## S448 SkyDeergrass (2026-10-22): clear, search, sort, a faster list, the header

Sam's asks (2026-10-22): no way to clear the Pathway filter; the filters slow to load; are the pathways current;
the header overlaps when resized or zoomed and the chip sits low; a search box after the college ("drone"); the
list sorted alpha; then: a college picked after a search left the old matches on screen.

- **Measure before answering "lazy load?"** In Chromium with 17,439 stub records at a 250 ms round trip, drawing the
  full list cost ~0.26 s; the wait was the table read, 35 pages of 500 one after another (~10.4 s). `roepGetAll`
  reads the first page alone, then six at a time: ~3.1 s. A short list still costs one request (#2353).
- **The list is current by construction:** it reads the table live. 17,414 of 17,439 rows carried the latest display
  build (be2635ed5b73); 25 at 13 colleges kept an older build's CPL marks.
- **A cleared pathway is a state, not a fallback.** "No pathway chosen" is the list's first entry and Clear its control;
  a college change keeps it cleared. The view under a cleared pathway is the search's matches or a prompt, so every
  input that changes the list (the college, the words, Enter on the same words) must redraw that view: the first build
  redrew it only on typing, which is the fault Sam found (#2356).
- **Search matches words, not meanings:** "drone" finds 35 catalog records and Fullerton's baccalaureate; "unmanned"
  finds four titles "drone" does not.
- **The header overlap was a width the search box kept for itself.** Its wrapper sized to the input's default width,
  painting over Sign in and Theme at 1,024 to 1,180 px (or 125% zoom); the chip sat 6 px low on a `vertical-align`
  nudge. `cobi_brand.js`: the box follows its slot, its own row below 1,180 px, one column below 760 px, the chip
  centered by flex (#2353).

## Moved from the lane (S667 checkpoint)

Verbatim from `docs/reference/lanes/my-college-action-page.md`, moved to keep the lane under its budget:

✅ **Folding My College into CPL Pathways, done S448 (Sam, 2026-10-21: "consolidate the My College tab with in CPL Pthways"; S442 advised three steps; his go: "go on step 1, move funding to Implementation Funding").** Step 1: one college choice for both tabs, held in memory only (`window.CPL_COLLEGE_CHOICE`, names matched through `college_short_names.js`), an Open CPL Pathways link (Open My College retired at step 3), and CPL Pathways keeping its college when its record list lands (#2313, `tests/college_choice_shared.test.js`). Funding moved (S443): My CPL Funding is a link to the funding page's My Institution view (`funding-model/?college=<roster key>&view=one`, #2316), and the expenditure reports sit at the top of Implementation Funding's 2026-28 view through `reportsPanel` (#2320). **Step 2 (Sam, 2026-10-22: "go on step 2"; S448, #2355):** a folded *My College: <college>* section under CPL Pathways' college line, loaded on its first open, drawn by My College's own renderer through `CPL_COLLEGE_BRIEFING.mountInto(host, college)` (host marked `data-cb-embed`; the scope question, picker and duplicate header actions do not show; a college My College does not hold says so). Guard `tests/college_briefing_embed.test.js`. `tab:cpl-pathways` maps to DR-09/CA-06 with My College. **Step 3 (Sam, 2026-10-22: "go on step 3"; S448):** My College is off the side menu (`cobi_nav` hidden, `kb/receipts/cobi_nav_my_college_hidden_2026-10-22_s448.sql`, through supabase-migrate.yml); `#college-briefing` still opens it. CPL Pathways' Open My College link is gone, and the statewide map's Create Handout opens CPL Pathways with the college and its My College section open (an in-memory hand-off, `open: "my-college"`). Sierra Training's "Try it in: My College" still opens the tab by its address. Hold: one Sierra per page, each section loads when opened, and no choice is remembered across visits (Sam, 2026-10-21, #2325: My College reads only a hand-off another tab marks `handoff`, once, and clears it). Story: lessons S442, S443.

## S667 (SkyPlover, Sam's session, 2026-11-16): five changes, one registry, a bar that counts bytes

- **Sam's five asks in one PR (#3402, `da29bf82`).** Request Adopt on catalog-record course cards (the `map_links.js`
  line per Could adopt or For consideration credential; 342 of 358 could-adopt titles have a verified exhibit in the
  pilot file), Ask Sierra's chip and side bar, an SLOs and objectives panel, the full window width, and the CPL Visual's
  build progress. Guard `tests/cpl_pathways_side_panels.test.js` (36 checks; a mutation run caught a lost kind, a lost
  newest-run filter and the old Library-only chip rule).
- **Two tabs that toggle one shared widget must ask one registry.** `library.js` hid the Sierra chip on every tab but
  its own, so with CPL Pathways also showing it, whichever `cpl-tab-activated` listener ran last won. Both now ask
  `window.CPL_SIERRA_TABS[current tab]` (`p-tab-listeners-share-one-registry-s667`).
- **A reader of `course_outcomes` names its kind, even one that wants both.** CI's standing guard
  (`course_outcomes_objectives_standing_test.py` check 25) failed the panel's first read, which selected `kind` but
  never filtered on it. The panel reads `kind=in.(slo,objective)` and heads each kind separately.
- **Five files loading in parallel finish together, so a per-file bar sits still and then jumps.** Measured under a
  4 MB/s throttle: 6% for eight seconds, then 88%. The visual now streams each file (`fetch` body reader into a blob
  URL script) and counts bytes against its rough size; the bar moved 7, 15, 22 ... 85 a second. The clock freezes for
  the synchronous build, about five seconds, which no timer can paint through.
- **The full `npm run a11y` sweep crashes Chromium in the cloud container partway through** (197 "did not finish",
  all after one browser close). A narrowed config of the touched targets passed 10 of 10; the 42 COBI tabs in light
  passed before the crash.

## S744 (SkyCurlew, Sam's plain session, 2026-11-27): Get credit, stackable programs, the compact cards

- **Get credit (#3910, `45349aae`).** Each *CPL here* line links to the college's MAP landing page with the course's
  exhibit codes (`here.exhibits`); landing URLs are read once from `map_college_contacts_pub`; a code MAP refuses is
  skipped; a college with no landing page says so. 14 of 15 CPL-here tiles on Cerritos 42158 link to an exhibit;
  statewide 59 of 96 across 22 programs. The compact cards replace the line (below). Sam's words:
  *"we could use the CPL Pathways views to add the 'Get Credit' button that goes to the lp"*
  (`r-get-credit-on-pathways-cards-sam-2026-11-27`).
- **Stackable programs (#3911, `1d798625`, built by a worker).** `kb/_build_program_ladders.py` writes
  `kb/status/program_ladders/<slug>.json` and `index.json` (2.9 MB). Kinds: *contains* (every course of a certificate
  sits in a same-college degree), *mostly* (80% or more), *same_field* (associate to bachelor's by program CIP4, never
  TOP) and *curated* (Cerritos 42158 to the B.S. Field Ironworker Supervisor, pathway `cerritos-field-ironworker-bs`,
  first cohort Spring 2027). Measured: 7,696 certificates, 3,680 wholly inside a degree (4,427 pairs), 4,664 at 80% or
  more; 27 of 35 active bachelor's link to a harvested associate; 8,295 programs carry a link. A compact *Stackable
  programs* row tops the record view. Wired into `daily_build.sh` (54 blocks), `check_generated.sh`, the daily
  workflow's `git add`, js-tests shard 6 and the Pages allowlist. Containment beats CIP across fields: Cerritos files
  its ironworker certificates under Welding 48.0508 and the A.S. under Manufacturing 15.0613. Sam: *"the stackable
  programs is very exciting development! would be nice to see a very compact set of cards in a top section of the
  pathway view showing the stackable possibilities..."*; *"yes, measure and build it."*
  (`r-stackable-programs-top-row-sam-2026-11-27`).
- **The compact course cards (in flight, branch `claude/pathways-compact-cards`).** Mock-up
  https://claude.ai/artifact/BQjk5FcRjeHPGZp57bpDJe (*CPL Pathways Compact Cards*, private), iterated live with Sam
  until *"OK, let's go with that"* (`r-compact-course-cards-sam-2026-11-27`). One-size short cards (~92px): row 1 the
  course code (a button to a sidebar with the catalog description and exhibits), units and the CPL control; row 2 the
  title. The control (the CPL chip, settled 2026-11-27): the word CPL (16px, regular weight, navy, uppercase) and the
  MAP pointer (the notched arrowhead from the A in MAP, `prototype/funding_video/assets/map_arrow.png`) in MAP crimson
  #9E2A2B, on one white tile with no underline (*"now give the cpl chip white background and get rid of the
  underline"*); the pointer leans 30 degrees clockwise in its path data (*"tilt it another 5 degrees to the right"*),
  sits on the baseline of CPL, rises a little above it and nearly touches the L (*"now just a teeny bit of space between
  the L and pointer"*). While its bar is open the pointer turns down toward it, right toward a sidebar (*"try it!"*,
  *"that's cool!"*); the spec is in `reference-ui-design-system`, beside the underlined-words rule. Hover lists exhibit titles
  with type; a click opens a bottom bar framing the landing page on the course's exhibits. Gone: the Details link, the
  counts, the CPL-type line and the Get credit link. Sam: *"the '- 2' in the cpl chips doesn't mean anything to the user
  at this point...so let's take the numbers out"*; *"delete Details link since cpl chip does same thing"*; *"make course
  clickable to show course details in sidebar"*; *"now we could get rid of the cpl type label because user will need to
  click the cpl chip anyway"*. On links: *"have the get credit link open a bottom bar so the user doesn't get stranded.
  bottom bars for wide (lots of) information and sidebars for more compact details..."* and *"again, all links to lp go
  to bottom bar iframe of the lp"* (`r-all-lp-links-open-bottom-bar-sam-2026-11-27`). MAP's landing page sends no
  X-Frame-Options or CSP, so it can be framed.
- **The CPL glyph (`r-cpl-glyph-map-pointer-sam-2026-11-27`).** Sam: *"I think we may want to incorporate a CPL glyph
  symbol that becomes recognizable over time. Thinking of using the MAP directional pointer we incorporate into the A in
  MAP."* A ruled exception to the glyph rule, the 27th ruled mark beside the 26 of 2026-09-09: an a11y sweep keeps it.
- **All 24 Cerritos Field Ironworkers A.S. courses carry CPL, not 15** (`f-cerritos-ironworkers-all-24-cpl-s744`). MAP
  articulates Cerritos's Ironworker Apprenticeship exhibits (Reinforcing and Structural, periods 1 to 8,
  `MAPICA-RA4P*`/`SA4P*`, issuer the International Association of Bridge, Structural, Ornamental and Reinforcing Iron
  Workers) to every IWAP course, Welding I and the Structural option included; live-verified (MAPICA-SA4P1-1-001 lists
  IWAP 40.21 and 41.06; MAPICA-RA4P3-1-001 lists 40.10 and 40.63). The display build (`kb/_build_roep_display.py`, feed
  `kb/coci_articulations.json`) carries only the credit-by-exam exhibits (`MAPCXA-*`), so the A.S. view says 15 of 24 and
  the B.S. page says the Structural option carries none yet. `library/adopt/adopt_data.json` holds the apprenticeship
  exhibits per college (`a` articulations, `m` exhibit codes).
- **Ways an ironworker apprentice qualifies for CPL at Cerritos** (Sam asked; from MAP data): completed apprenticeship
  periods (industry certification, apprenticeship mode; each period maps to specific courses), credit by exam per course
  (15 courses), and adopting another college's credit (American River's H07/H47/H75/H77 modules, 3 courses; not yet
  adopted).
- **Why the B.S. view uses rows.** It is the first, hand-built pathway (`cpl_pathways_data.js`, for the Apprenticeship
  Council presentation), drawn by the original ladder renderer; the card views read catalog records, and Cerritos has
  not published the B.S. curriculum (not in the June COCI program export either). Sam likes its metric cards.
- **The description shards carry mojibake** (`f-coci-description-shards-mojibake-s744`): `coci_lookup_desc_*.js` holds
  `_x000D_` and UTF-8 read as cp1252 (`Ã¢â‚¬â„¢` for a right quote, `Ã‚Â` for a space); the Commons' course hover
  likely shows it. Clean it at build in `kb/_build_coci_lookup.py`.

## S745 (SkyTattler, Sam's plain session, 2026-11-27): credentials bar, industry certs, the CPL chip, the outside tools

- **What shipped.** #3919 the Credentials list's titles in the Programs blue, opening a bottom bar (the landing page
  on the college's own exhibits, or the Credential Catalog framed); #3920 the *Industry certs* chip (1,326 programs at
  76 colleges earn CPL on an industry cert, 634 programs prepare for one, 45 both); #3921 the frame check and the
  Interconnectivity card's priority connections; #3916 the Pages deploy wait and retry. #3922, the live CPL chip, was
  finishing at the checkpoint.
- **Measure a text matcher before it ships.** The prepares-for matcher read 93% and 90% precision over two rounds and
  about 77% recall (`kb/status/program_certs/_measure.md`); the chip ships with the misses named.
- **Check an outside page's framing on a runner before designing around it.** Three tools gave three answers: PPM's
  directory frames, ASSIST refuses, CVC's search refuses readers
  ([`reference-outside-tools-framing-and-reading`](kb-notes/reference-outside-tools-framing-and-reading.md)).
- **A sketch in the partner's own logo and terms moves the conversation.** Sam iterated the PPM and ASSIST sketches
  live and named the advisors (Craig Hayward, Jory Hadsell), both *"all in on interconnecting"*.
- **Trained by is a gap in `kb/credentials.json`, not in the display.** Only 348 of 2,970 credentials name a training
  agency; the Cerritos Ironworker Period credentials carry none, so the fill goes through a receipt first.

## S745: the Chabot glue fold (Common Subjects Reference)

- A training note named the pattern (Chabot's ATHL7, PEAC11); explicit code lists again beat a suffix rule, and four
  look-alike codes (PHEACJUD, MICR, PHSI, PHEA) stay. 47 person decisions carried through the fold, none lost.
- A filing rule widened for one college (`code_address`) is held at the others until its own measured change.

## S746 (SkyPetrel, Sam's plain session, 2026-11-27 to 11-28): Trained by, MAP's live view, one Request Adopt

- **What shipped.** #3925 *Trained by* on the program card (19 programs: Carpenters Training Committee 9, IBEW JATC 7,
  Ironworker JATC 3; the 15 Cerritos Period trainers of receipt #3923 fold with the next daily run, since the credential
  sync runs before the certs build); #3927 the display build reads MAP's live view (`kb/exhibits_adoption.json`) as a
  third CPL-here source, applied to 18,751 records (run 46092611343, build `229a759101f7`). #3930, Request Adopt in one
  form on every CPL Pathways view, was open at the checkpoint.
- **Trained by names training committees only** (`d-trained-by-committees-only-s746`). `training_agency` in
  `kb/credentials.json` often names the one college site that filed the exhibit, so on a widely articulated credential
  it reads wrong: AP Biology "trained by" Mater Dei HS at Glendale, MOS Excel by U.S. Armed Forces
  (`f-trainer-field-names-one-site-s746`). A training committee or JATC is the trainer wherever it appears, so the chip
  shows those and nothing else until the field is read per college.
- **A dated feed hides what the live view holds.** The display read MAP's CR text and the feed of 2026-09-03; the
  Cerritos apprenticeship exhibits reached MAP after that, so Field Ironworkers read 16.5 of 19 core units with Welding I
  at *None yet*. Adding the live view (only where the other two do not already name the credential) gave 2,395 programs
  CPL here (1,573 from none) and dropped nothing; Field Ironworkers reads 24 of 24, up to 38 units. A 14-entry sample
  matched MAP's own lines before the apply.
- **A test that pins a figure is re-pinned with its reason.** #3927 moved figures five suites pinned (31.5 to 38, Irvine
  Valley Art 3 to 12, the Structural block 0 to 19). Each re-pin carries a comment naming the source change and the
  finding, so the next reader can tell a re-pin from a test bent to pass. The featured B.S. page's hero figures
  (`cpl_pathways_data.js`) still say 31.5 and are open work.
- **One form for one act** (`r-request-adopt-one-form-sam-2026-11-28`). Sam: *"the new request adopt is not just for BS
  directory but all cpl pathway programs, right?"* Featured rows take `adopt_panel.js`'s chip; the B.S. directory takes
  Request Adopt (N) and a per-row Request Adopt into one sidebar; `map_links.js` `nearest(title, home)` gives one MAP
  link, to the nearest college's exhibit, in place of a list.
- **The "Last Updated" header is the daily run's time** (`f-pages-header-is-the-daily-run-s746`): a page reading an
  older time after a merge was Pages still deploying, not a failed build.

## S747 (SkyShearwater, Sam's plain session, 2026-11-28): the featured B.S. counts 38; panels beside the view; the adopt stylesheet

**What shipped.** #3936: the featured Field Ironworker Supervisor B.S. (`cpl_pathways_data.js`) lays out the A.S. major
as the catalog prints it (42158: a 19-unit core, then the Structural option, 19 units, or the Reinforcing option, 15
units). The core and Structural sections count (38 units of CPL, matching the record's *up to 38*); Reinforcing renders
as the uncounted alternate path. The nine courses MAP now articulates through the Period credentials carry `cpl`
stamps from the record's display build. The page had said 31.5: Welding I (IWAP 40.10, a core course) and the eight
Structural courses sat in an uncounted *articulations in progress* section. #3936 also made `.cplpw-panel` (the Request
Adopt and SLO panel) open beside the view from 900px (`body.cplpw-panel-on` gives up `min(520px, 100vw)`); live it had
covered the rows' own Request Adopt buttons on Foothill Dental Hygiene. #3939: `adopt_panel.js` adds its stylesheet
in `model()` and `openFor()`; a B.S. directory card builds its own chips and panel, so it reached neither `chip()` nor
`ownPanel()` and painted unstyled.

**Lessons.**
- A hand-curated page that fixes its sections around today's articulations goes stale when MAP adds more. Lay a
  program out the way its catalog does (core, options) so a new articulation lands in a counted section.
- Look at a shipped view live, not only in jsdom: both the panel overlap and the missing stylesheet passed every test
  and were plain on the deployed page. A path that skips a shared module's entry point skips its side effects too.
- Request Adopt shows on 4 of the 45 B.S. directory cards (Foothill and Fresno City Dental Hygiene, Santa Monica
  Interaction Design, Modesto Respiratory Care); the rest have nothing to adopt.

## S816 SkyDunlin (2026-12-15): count cards that resolve, and Listed on CVC

**The cards (#4864, Sam's spec).** Statewide, CPL here, Could adopt and For consideration said *Reading* forever: the
card waited on reads that the statewide view never starts. A card now says *Reading* only while a read that could
fill it is in flight (`roepTable.counted`, `countsFailed`), then the number summed over the same rows as the chips, a
line *N programs not counted yet*, and TBA only when the counts read itself failed. The lesson: a loading word names a
read in flight, never the absence of a number. Guard `tests/cpl_pathways_table_read.test.js` (85 checks).

**Listed on CVC (#4867, Sam: *"a live lookup in the visitor's browser, with no harvest and nothing stored"*).** CVC's
course search answers with `access-control-allow-origin: *` and no key, one college per call, so the browser asks
on sidebar open, hover (150 ms) or focus, one request in flight and newest first, kept for the visit, with a
3-second limit. A match is the result code equal to the course code with spaces and punctuation removed. CVC names
differ from ours (Lassen and Madera carry "Community"), so the ids were read once from CVC's College filter into
`kb/reference/cvc_college_ids.json` (115 colleges). The session's two calls, Sam's to revise: an underlined link in
the card's top row; under 260px a card says *CVC*, and beside Adopt the words show in the sidebar only. Guard
`tests/cpl_pathways_cvc.test.js` (67 checks). Source entry: `docs/reference/data_sources.md`, *CVC course search*.

## S880 (December 27, 2026): pressing every working part

**Why.** Sam, 6:07 AM PT: *"Really just wanna take a run, at cleaning up and clarifying and simplifying and making sure
all the different working parts are working on the CPL pathways because that's the working end of all the college
collections."*

**What shipped.** #5585: the bar a CPL chip opens keeps the course in sight. #5586: the address bar names the program on
screen, so a pathway can be shared. #5588: the front page opens on a list built at each publish, 26.8 seconds to 6.0 in
the trial. #5592: a press on a program always counts. What stands and what is next:
[the lane](reference/lanes/my-college-action-page.md).

**Lessons.**
- **A walk pressed on a runner sees what a browser here cannot.** The published page reads the live tables, and a session's
  browser cannot reach them. `scripts/pathways_walk.js` pressed 38 parts on a GitHub runner, signed out. It found a jump
  of 1,377 pixels, an Adopt word under a note, a front page of 27 seconds, a pathway with no address and a press that did
  nothing. Every jsdom test had passed.
- **A list redrawn mid-press loses the press.** At Cerritos the records arrived between the press and its release, and the
  button was gone. A redraw now waits for the release, and a late file repaints only the chips and cards it changes.
- **Move heavy counting to the publish.** Each visit asked for 20,041 programs in 41 pages and their counts in 41 more.
  One read of the list with its counts takes 4.45 seconds, more than a visitor's read is given, so no single call could
  replace them. The publish step reads it once for everyone.
- **A list built at publish still asks what changed.** The page then reads only the rows loaded or confirmed since. A count
  that a job recomputes is the gap: it shows its old value until the next publish (COBIx).
- **A sticky bar needs a host as tall as the page.** Inside a host of its own size it sat at the end of the page, and taking
  focus scrolled there.
- **Focus handed back is not a reader arriving.** Close returned focus to the chip, the chip showed its note again, and the
  note covered the next card's Adopt.
- **Read the entry rule before drawing a door.** The 188-hour pre-apprenticeship certificate admits registered apprentices
  only. The first mock drew it as a way in before college.
- **Measure words against the light, not the base color.** On the College Collections band small white words fall to 3.8 to 1
  in the brightest corner. A 38 percent shade behind them clears 4.5.
- **Parts that work can still fail to join.** 35 of 38 parts did their job. In order, the views showed one table for every
  reader, a Student or College choice only inside a program, one journey in three entries, a record that opens on its
  checks, and nothing to take along at the end. A mock of every view, start to end, showed that; the walk could not.

## S880, the afternoon (December 27, 2026): the header on 26 pages, the mock and two claims

- **A list match does not prove that credit carries in.** The live page said *Every course carries in* wherever a degree
  lists every course of a certificate. A degree can list four and take two. Of 4,854 such pairs, 460 have no place for
  them all. The mend says *every* only where both records prove it, and prints the count elsewhere
  (`kb/_program_course_count.py`, on `claude/pathway-rule-s880`).
- **A program code alone is a weak sign of the same field.** It led Foothill's Sports Medicine to Respiratory Care. A
  shared title word is now needed too, and 22 of 45 links leave.
- **An accessibility check reads the letters, not the line they stand on.** On a drawn ground `scripts/a11y.js` measured
  the whole line box, so it held a chip's white against the sentence around it and counted words hidden behind an open
  panel. It now measures the letters where they show, and `tests/a11y_ink_boxes.test.js` holds that (#5609).
- **A picture of a page that reads live data is taken with the data in it.** The first picture of the funding page's new
  header lacked its six figure boxes, because a browser here cannot reach the database, and Sam read them as gone. The
  page is now drawn with a copy of the day's figures before a picture leaves.
- **One drawing, many pages.** The header's builder takes its numbers from the College Collections code and writes one
  file. A page links it and never copies it, a test fails when the two differ, and page heights were measured before and
  after (#5595, #5609).
- **A fact on a mock has its source opened before the live build.** Cerritos's general education areas came from search
  summaries at first. Its own 2026-27 catalog confirmed both (run 52141797449).

## S880, the evening (December 27, 2026): the count, the front page and what only a first visit shows

- **A number told to a person comes from the finished build.** The section above says 460 of 4,854 certificates have no
  place for all their courses. A draft of the rule counted them, and a wrong example went to Sam with it. The finished
  build counts 427 of those, and 552 of the 2,355 certificates that sit mostly inside a degree. The example was wrong as
  well: Rio Hondo's certificate 38641 counts all four of its courses toward the transfer degree, whose last list takes any
  course not used above. The Corrections degree is the one that takes two (#5622).
- **Read each list's own rule, then prove the count a second way.** *6 units selected from the following courses* has room
  for two courses, however many the list names. An exact solver agreed with the count on all 7,558 pairs, and the tests
  caught each of 91 deliberately broken copies. Where a record prints a course more than its lists hold, the page gives no
  count (33 stops).
- **A helper that clears the way also hides what stood there.** First Light's daily painting opened over the new front page
  on a visitor's first arrival. The accessibility run marks the day as greeted before it reads a view, so its pictures
  never showed it. A first visit to the live page did, four minutes after the merge, and #5629 keeps it off.
- **A view that moves takes its addresses with it.** The list of programs moved to `/programs`. The walk that presses the
  page still opens the old address, and that mend rides with the pathway page. Moving also showed two older faults: the
  links to stackable programs opened nothing, and a return to every college kept the old list in memory (#5628).

## S880, the night (December 28, 2026): a pathway on one page, start to end (#5650)

- **Compare course codes by their letters and digits.** A certificate files `ELTE 105` and its degree files `ELTE105`. The
  links compared the codes as filed and missed 192 certificate and degree pairs at 27 colleges.
- **One question, one rule.** A pathway accepted a bachelor's degree where one program states no CIP code, and the
  degree's own page asked for both. So 17 of the 41 pathways that reach a bachelor's never showed it there. One function,
  `joins()`, answers for both now.
- **A column's resize handle takes the touch meant for its heading.** On a phone the handle lay over the words, so a press
  resized the column in place of sorting it: 5 of 10 headings on *All programs*. The words now lie above the handle.
- **A panel of text needs a stop for the keyboard.** A sidebar with no control in it gave the keyboard nothing to stop on,
  so a reader could not scroll what a small screen cuts off. Each panel's body is a stop of its own, named by its heading.
- **Replace a view one piece at a time, and keep every old link working.** The page's words and drawing merged beside the
  earlier page, then the router handed over, then the tests moved. *Get credit* and *Request Adopt* still open the earlier
  versions from the new page.

## S880, December 28, 2026: certifications by name, and a place that was lost

- **Offer a request only where a student could hold the credential.** *Request* listed a nurse practitioner's certification on
  a Vocational Nursing program. A certification that needs a graduate degree first leaves *Request* by its issuer, its title or
  its profession, each with a reason in `kb/cert_graduate_first.json`: 391 of 3,342 ([#5714](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5714)), and 603 of 7,308 in the
  Credential Catalog ([#5718](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5718)). 63 titles are in doubt, and no guess is written for them: they say *Likely* or keep the request.
- **The browser announces a step back twice, and the page may move between the two.** On *Close* the tab heard `popstate`
  first, opened itself again and went to its top; the reader's place was read later, on `hashchange`, when it was already 0.
  It is read on `popstate` now ([#5721](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5721)). A trace of every scroll found it; a first mend by reading the code did not.
- **A panel that opens on a phone needs its own way to close,** tested at 390 pixels ([#5711](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5711)).

## S880, December 29, 2026: every control pressed, and what the download said

- **A press of every kind of control on the live site** found what no test had: *Clear the selection* was missing once a row was ticked (#5728), a college with no checked ASSIST number got a link that led nowhere (#5729), and a page of ours framed in another brought a second *Ask Sierra* (#5726).
- **Open the file a button gives.** The program list's spreadsheet named its rows `roep:Cerritos College|42158`; it now opens on the state's control number ([#5733](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5733)). The shared table takes `keyOut(r)`, and an empty `keyHeader` leaves the column out.
- **A title in capitals is a print habit, not a name.** 555 program titles read in title case on the pages while the record keeps COCI's print ([#5734](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5734)); a general education pattern such as *IGETC* stays as printed, read from the published mark and never from a list of our own.
- **A page's file has readers in two languages.** 49 browser tests passed and a Python test still failed: it pins the page's own line. Search `tests/*.py` for the file's name too.
- **A push can be refused in silence.** The merge workflow had brought `main` into the branch, so the correction did not go up, and a branch hash alone looked like proof. Compare `git rev-parse HEAD` with `git ls-remote`.

## S880, December 29 (2026), before 12:55 PM PT: the page and Sierra give one answer ([#5789](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5789), [#5790](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5790), [#5795](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5795))

- **Match by the course first.** A program page can carry a credential under an older common name. By name alone, *none is in this program* was wrong for 90 of 974 pairs of a program and a credential at Chaffey College, and 38 of 437 at Moreno Valley College. The course's code comes first, then the exhibit's number, then the name.
- **A list cut short never proves none.** The Catalog prints *and 3 more*; the page then says only what the credential earns.
- **An entry requirement is not a program course.** An EMT earns EMS 50 and EMS 51 at Moreno Valley, and its Paramedic certificate begins at EMS 60. A plain *yes* leaves that out.
- **Short names stand for titles that are written out:** EMT, CNA, LVN (`SHORT` in `cpl_pathways_frame.js`).
- **A question can be typed in two places.** The page heard its own field only; Sierra's panel now hands each question to the page beside it.
- **A check counts only when it turns red with its guard taken out.** Two of six new ones did not, and were written again.

## S880, December 29 (2026), before 2:39 PM PT: plain questions and plain words ([#5799](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5799), [#5802](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5802), [#5805](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5805))

- **A plain question belongs to Sierra.** A question draws an offer only when its words are met in full by the start of a program's title or a credential's name; *online*, *aid* and *time* name nothing a student asks for.
- **A word a reader types is never looked up in a plain object.** Every JavaScript object already answers to *constructor*, so that search stopped the page. `Object.create(null)` holds nothing until a word is read.
- **Words are trimmed on the live page's own inventory.** A list of every string by its slot, before and after, shows what left; a sentence that a test pins keeps its words.

## S881, December 30 (2026): one pathway for every audience ([#5886](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5886) to [#5902](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5902))

- **Meet a course code by its letters and digits.** The Catalog writes `FIT 1` and Moreno Valley's records write `FIT-1`, so *Could count in N programs* found none of the six programs there. Program records print a hyphen at 19 colleges and no separator at 33. `anySpelling` in `cpl_pathways.js` meets them all ([#5886](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5886)).
- **A record with no course is not a program with none.** 175 records held no course because their read had opened another page. The state lists the courses of 165 of them, 4,149 in all. The page draws that list as cards, says *Not matched with the catalog yet* and claims no rule, since the state names a program's courses and never which are required ([#5889](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5889), [#5890](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5890)). How such a record is put right: [`playbook-put-right-a-record-read-from-the-wrong-page`](kb-notes/playbook-put-right-a-record-read-from-the-wrong-page.md).
- **A list written once ages without a sign.** The Adult Ed page's colleges were written in October: 255 pairings of a credential with a college, where MAP lists 344. CompTIA Security+ read one college and has 25, and OSHA 10 read none and has four. Nine colleges on the page had no credit to give. A nightly run now builds the list from the file the Exhibits tab reads, prints every college that leaves, and writes nothing when more than one in ten would ([#5888](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5888), [#5891](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5891)).
- **Two equal counts are not one list.** On December 30 CPL Pathways' *No credit yet* held 29 certifications and the Adult Ed page had 29 with no college, and the two lists differed by four names. CPL Pathways holds Dental assistant (RDA) and Tax preparer, where a college's exhibit is on file and the Catalog has not settled it. The Adult Ed page held OSHA 10 and Community health worker, which the Catalog files under other titles. Compare the names before one count is used to check another.
- **A label is for a reader; the code reads a flag.** The follow-up answer looked for the words of a row's status, and stopped working when the word became *Adopt*. It reads `row.adopt` now ([#5892](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5892)).
- **A passing test can have lost its checks.** A wide text replacement cut two sections out of `tests/cpl_pathways_taught.test.js`, and it still read *31/31 passed*. It holds 51. Compare the count with the last one, and not only the exit code.
- **A page that links by its own names needs one resolver.** The Adult Ed page's 68 groups are named by hand (*EMT certification*), and the Catalog's credentials by MAP. `join` ties them, scored against a list read by hand, and `opensAt` turns a group's name in an address into its page: 56 open one credential, 9 open a list and 3 take no link ([#5900](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5900)).
- **An edit to the Catalog's own page outdates its accessibility line.** `library/adopt/index.html` carries the hash of the page that was checked, so [#5893](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5893) failed one test out of the whole run until `python3 scripts/library_a11y_line.py adopt` was run again. An edit to the Catalog's scripts or data does not.
- **Mark a pilot before you see its scores.** The scoring of a request's evidence ran first on 60 pairs, 395 rows, for less than a cent. Sky 881 marked 205 of those rows, from all 60 pairs, with the scores hidden: 180 scores stand within 25 points of the mark, and so does each pair's average. Scores under 50 run 11 to 15 points low and scores of 75 or more run 9 high, so a pair's average says more than one row does. The full run, about $1.13, started only after that ([#5897](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5897)).
- **A file of skills is keyed by issuer and name, and 138 of the 2,577 credentials match on both.** The EMT skills, from the national registry's exam, sit under an adult school. Where no key matches, a name held once under another issuer answers, and the page then links the source and does not call the words the issuer's own ([#5895](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5895)).
- **Look at a live page where its database answers.** A session's workspace reaches the site and not Supabase, so its live looks draw stand-in rows. The first look on GitHub's runner found the letter saying *No email on file* at 19 colleges that name two CPL coordinators in one cell ([#5934](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5934)). *Live pages* ([#5935](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5935)) opens 16 pages this way every night.
- **Read the tab that is showing.** `#coci-lookup/courses` forwards to `#commons/lists/courses`, and the tab it left still holds *Loading the COCI catalog*, so a check that read the old tab reported a list that never loads. A drop-down's options are not words on the page either: every college stands on one.

## S881, December 31 (2026), before 4:30 AM PT: a program with no record, and a stand-in for what is missing ([#5937](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5937), [#5941](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5941))

**Set a count of what is missing against the page's own list before anyone hears it.** The builder found 650 active programs with courses on the state's list and no catalog record, and Sam heard that they were missing from CPL Pathways. The page already listed most of them, among 943 programs its colleges' current catalogs do not print; 222 were left, and he had the right number within minutes. About 80 of those show the state's list now. **A stand-in never joins the count of what is on file.** A program with no record stands in a file of its own, because a row in the records table would count as a catalog record. The statewide outline's objectives had to be rows, 898 of them, so they carry a flag that the counters leave out (`STAND_IN_FLAGS` in `kb/loaded_outranks_notes.py`); without it, ten colleges with no outcomes of their own would have read as loaded. Find who counts a table before you add a stand-in to it.

## S881, December 31 (2026), before 11:05 AM PT: a page's own words, and a page left behind ([#5988](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5988), [#5994](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5994), [#5995](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5995))

**Drive each road before a cause is named.** Sam asked Sierra about a dental assisting license, and his question went out with a sentence about Murrieta's adult school that he never typed; he did not remember opening that school. A reading of one function, `hereWords()`, said the front page still held the last school, and he heard so. A page test then took every road back to the general view, from a school, a credential, a college, a program and a search. The front page forgets. The road that kept the last page was leaving for another COBI view and pressing *CPL Pathways* again, a choice an older test had pinned (*finds the view as they left it*). He had the correction within minutes, and `tests/cpl_pathways_fresh_start.test.js` holds each road now.

**What a page adds to a question stays the page's.** Context helps Sierra answer, and drawn in the reader's bubble it reads as words put in their mouth. The question travels word for word, the page travels beside it with its own label, and the panel names it on a line of its own. A school goes by what it is, *the classes of Murrieta, an adult school or college noncredit program*, because she had answered that no college is called Murrieta.

## S881, December 31 (2026), before 3:12 PM PT: a stage counts where a student could take it ([#6034](https://github.com/CPL-Initiative/cpl-project-tracker/pull/6034))

**A credential two colleges share had joined their records.** Two thirds of the high school stages behind *Featured programs* rested on another college's class, matched through the credential both name. A class counts now only at the college that gives CPL for it. KIN 30, a first aid course on a list of choices, had carried three colleges' early childhood pathways the same way; the course must now be in the pathway's own field, at least a quarter of the courses its certificate or degree requires, or of all it lists. With the adult schools read from the class list the Adult Ed page publishes, 27 of 424 pathways hold every stage, from 11, and no pathway was added or dropped to reach that count.

**A title is a claim, so its rule changes with it.** *Featured programs showing all stages* was live while the row still picked its three cards by the most credit, and a card could lack a stage. The row reads the complete pathways alone now, and each stage on a card is a link, so a reader can check the claim.

**Learn how a college writes a mark before you name a school from it.** Moreno Valley marks a high school class *(HS: RCOE)* or *HS CE(MVUSD)*. The page read neither, so *Before college* named no high school, or a school called *Ce*.

## Moved from the My College lane (S881, first checkpoint, December 30, 2026)

These paragraphs stood in [`my-college-action-page`](reference/lanes/my-college-action-page.md) until CPL Pathways took a lane of its own, [`cpl-pathways`](reference/lanes/cpl-pathways.md). They are word for word, with their links pointed from here. What is still true of them is in that lane.

⭐ **THE CPL PATHWAYS RUN (S880, Dec 27; Sam: *"making sure all the different working parts are working on the CPL pathways because that's the working end of all the college collections"*, `r-cpl-pathways-clean-up-run-sam-2026-12-27`).** The day's first mends, the walk's first readings and the section as it stood: [`roadmap_archive_12`](roadmap_archive_12.md), *S880, third checkpoint*.

**CPL PATHWAYS, DEFINED (Sam, Dec 28, about 12:27 PM PT, `r-cpl-pathways-are-all-ccc-pathways-approved-adoptable-requestable-sam-2026-12-28`):** *"cpl pathways are really all CCC pathways and any with cpl opportunities available or adoptable embedded on the course cards. should be an opportunity for everyone to see what's already approved and what could be adopted or requested."* So a course card shows what is approved and what could be adopted, and since #5706 what could be requested.

**LIVE: the front page and *Guided by Sierra* ([#5628](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5628), 3:11 PM PT; looked at live four minutes later, wide and on a phone).** `#cpl-pathways` opens as the mock does: a student's story, two ways in, popular searches, three pathways that reach a bachelor's degree, and three figures (5,896 programs with CPL here, 19,992 programs and 118 colleges as of 10:18 AM PT, Dec 28). `/guide` asks a few questions by tapping and ends on the list or the program that fits. The list of every program is at `/programs`, beside `/credentials` and `/colleges`. Record checks show to signed-in reviewers only. The day's greeting painting no longer opens over this tab ([#5629](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5629)). Files: `cpl_pathways_frame.js`, `cpl_pathways_front.js`, `cpl_pathways_guide.js`; guards `tests/cpl_pathways_front.test.js`, `tests/cpl_pathways_guide.test.js`. It differs from the mock in three places: COBI's own header stands above it, the college step is a menu, and for a course at another college Sierra says that the college decides and that matching is *Planned*.

**LIVE: a pathway opens on one page, drawn from start to end ([#5650](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5650)), with a course, *Get credit* and the list to take along ([#5665](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5665), Dec 28).** *Before college* comes first and the career last; each stop says what a student earns there and what carries on to the next, has its own link and carries no number. Any other program opens on the same page. Detail opens in a sidebar or a bottom bar. With the live record out of reach a page says it shows a saved copy. Pay shows only on the ironworkers' page; a program nobody counted says so. In full: [`roadmap_archive_12`](roadmap_archive_12.md), *S880, eighth checkpoint*. Files: `cpl_pathways_way.js`, `cpl_pathways_course.js`, `cpl_pathways_list.js`, `kb/_build_program_ladders.py`; guards `tests/cpl_pathways_way.test.js`, `tests/program_ladders_test.py`.

**LIVE: a search, and a page for each college ([#5670](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5670), 7:32 AM PT, Dec 28; both looked at live four minutes later, wide and on a phone).** `/search/<words>` draws whole pathways, the most credit first: *ironworker* finds nine programs at three colleges, and *iron* never finds *Environmental*. `/college/<College>` opens for a student on the programs with credit, and for a college on *Credentials to adopt first*, each with *Request Adopt*. Each figure opens the rows it counts (Cerritos: 305 programs, 16 with credit, 216 to open), so the five repeated cards are gone; what they opened keeps its link, and the List is one press away. Units no longer clip on a card. **General education patterns are out of the program count (Sam, Nov 28): 20,049 records read 19,992 programs.** The publish step marks the 57 patterns, at 46 colleges, by the one title rule (two came in [#5675](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5675)), and each stands on its college's page under *General education patterns*. A program that its college's current catalog does not print stands in a fold with a low bar and the reason, in no count (747 at 87 colleges). Files: `cpl_pathways_search.js`, `cpl_pathways_college.js`, `kb/_build_pathways_index.py`; guards `tests/cpl_pathways_search.test.js`, `tests/cpl_pathways_college.test.js`. Safari and Firefox are not checked.

**LIVE: *Request Adopt* beside the program's page, the last of the four in [the plan](plans/cpl_pathways_live_build.md) ([#5677](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5677), Dec 28; seen at 10:35 AM PT, wide, nothing sent).** The form opens in the sidebar (`/course/<code>/adopt`): one box for each exhibit, the nearest college first, one button, one request; a failed save leaves it as typed. *Request recorded* (`/sent`) then says what was asked and what comes next. The page keeps nothing between visits. A student may ask too since #5693. Files: `cpl_pathways_sent.js`, `adopt_panel.js`; guard `tests/cpl_pathways_sent.test.js`.

**LIVE: the full program table (Dec 28).** A record with low confidence shows its bar and number under *Beta draft*, and the spreadsheet says it in words ([#5689](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5689), seen 12:05 PM PT). *No credit yet* (`/programs/none`, [#5692](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5692)) lists the programs where no course earns credit at their own college: 14,088 of 19,992, and 205 of Allan Hancock's 210; 10,261 of them hold a course another college already credits. Guard: `tests/cpl_pathways_published_list.test.js`. **LIVE ([#5693](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5693), `r-pathways-chips-at-rest-and-see-all-is-a-button-sam-2026-12-28`; the button seen 1:01 PM PT, the CVC chip still to be seen):** a CVC chip asks as its card comes into view, one request at a time; a student sees *Adopt* and may ask too; and *See all N programs* is an outlined button.

**LIVE: the certifications by name ([#5706](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5706); Sam, Dec 28: *"Put the chips live"*, `r-certification-chips-live-on-cpl-pathways-sam-2026-12-28`, `r-certification-chip-words-adopt-request-green-check-sam-2026-12-28`).** *Do you have any of these certifications?* stands under a program's title: a green check where this college credits one, *Adopt* where another college does, *Request* where none does yet. A course card carries up to two. A certification any college credits never reads *Request*. **None that needs a graduate degree first ([#5714](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5714)):** 391 of 3,342 left *Request*, by issuer, title and profession (`kb/cert_graduate_first.json`); 63 are in doubt, since this workspace cannot open the issuers' sites. A match's bar is the share of right ones among the 239 certifications MAP holds; of 30 pairs read by hand, the program lists had 5 plainly wrong. Files: `cpl_pathways_certs.js`, `kb/_cert_fields.py`; guards `tests/cpl_pathways_certs.test.js`, `tests/cert_fields_build_test.py`.

**LIVE: a card says how many of a certificate's courses count ([#5622](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5622), figures as of #5650).** *Every course carries in* stays where both records prove it. 1,007 of 7,401 pairs print *N of M courses count* (444 of the 4,987 pairs wholly inside a degree, 563 of the 2,414 mostly inside), and 214 read *listed*, because the records do not show how many count. Codes are compared by letters and digits alone (`ELTE 105`, `ELTE105`), which found 192 pairs more. A bachelor's reads *In the same field* and needs a shared title word: 40 links stand and 25 are left out; a true neighbor the rule drops comes back by a hand entry (`CURATED`). `kb/_build_program_ladders.py` finds 3,345 pathways at 115 colleges, 41 of them reaching a bachelor's and 110 starting before college. The count's rule: `kb/_program_course_count.py`.

**RULED: the live pages match the mock** (`r-build-the-live-pathways-pages-sam-2026-12-27`), and every page of [the plan](plans/cpl_pathways_live_build.md) is live. The mock's source: `prototype/cpl_pathways_every_view/` on `claude/cpl-pathways-run-s880`. *Get credit* hands the student to **Credit for Being You**, the CO's student portal, where the request is made.

**The public header (`r-college-collections-header-is-the-public-standard-sam-2026-12-27`) is LIVE on every public page that has a header:** the funding page (#5595), 25 more (#5609, the CPL Library and SkyView among them), Sierra's arriving view (#5623, [`sierra-page-redesign`](reference/lanes/sierra-page-redesign.md)) and the front page here. Class `cpl-band` from `library/public_band.css`, written by `scripts/build_public_band.js`; a new public page takes it the same way. Sierra's ridgeline mark is on the *Ask Sierra* button they share (#5597).

**Links with no underline at rest (`r-links-carry-no-underline-sam-2026-12-27`; [`reference-ui-design-system`](kb-notes/reference-ui-design-system.md)) are LIVE on the public pages:** #5619 at 1:31 PM PT, the funding page and its memo in #5624 at 3:22 PM PT. The line returns under the pointer and at keyboard focus; a chosen word keeps it as the mark of a state. Guard: `tests/public_links_rest_plain.test.js`. The three lists here follow the rule since #5689; COBI's tabs follow, each with its own pass.

**LIVE, Dec 29:** a student's view with one way in and Sierra on every page (#5780); the page and Sierra give one answer on what a credential earns, by course first (#5790). **Its words follow the microcopy standard** (#5802). A credential named with a college gets its answer (#5815). **A printed common course number finds its card everywhere** (#5861, #5870: 4,963 more *Adopt* chips). **NEXT, in order:** ① A sister college's outcomes (live on 132 courses, #5765): next the College Courses list and Program Requirements. ② **On Sam's yes, asked Dec 28: a request that carries its evidence** (`r-request-shows-skill-to-outcome-alignment-sam-2026-12-28`; `claude/request-evidence-s880`, built, pictures sent): each skill beside the outline's own words, with one score. Then about 60 pairs read by hand, then the 10,877 strong ones (about $3). A request sends the college nothing today; three ways: a *Copy the link* button, a letter drafted in the Commons that a person sends, or the course carried in the request's note. ③ **On the same yes:** adult ed and noncredit credentials on the Credentials table, built ([`nc-learning-partners`](reference/lanes/nc-learning-partners.md), *Next*). ④ *Request Adopt* on a phone, and `/sent`, which draws only once a request is saved. ⑤ Dark and the signed-in views; then the walk's own pull request (`scripts/pathways_walk.js`, which must open `/programs`; `pathways-walk.yml`; label `cobix-review`), once `settled()` stops waiting 45 seconds on a page with no figure cards. **Later, for Sam:** may pay from the Centers of Excellence show on pathways beyond the ironworkers'? Its reuse terms are not confirmed.

✅ **The List (`/programs`; Sam, 2026-11-06 and 2026-12-15).** With no college chosen it shows every college. *Programs | Credentials* switches it, on `commons_list.js`; a title opens the pathway at full width, and *Back* returns to the List as left. A count says *Reading* only while a read that fills it is in flight (`roepTable.counted`, `countsFailed`; `r-pathways-cards-resolve-sam-2026-12-15`). The figure cards draw only when the college page's file cannot load. Guards: `tests/cpl_pathways_college_selector.test.js`, `tests/cpl_pathways_table_read.test.js` and the files driven through `tests/cpl_pathways_drive.js`. Its two paragraphs as they stood: [`roadmap_archive_12`](roadmap_archive_12.md), *S880, fifth checkpoint*.

✅ **Listed on CVC (Sam, 2026-12-15: *"CVC chips on CPL Pathways as a live lookup in the visitor's browser, with no harvest and nothing stored."*; #4867).** A course card and the course sidebar look a course up in the CVC search on open, on hover or focus, and as its card comes into view (#5693), and link `https://search.cvc.edu/courses/<number>`; ids in `kb/reference/cvc_college_ids.json` (115 colleges); a card under 260px says *CVC* (`r-cvc-listed-live-lookup-sam-2026-12-15`, `cvc-card-narrow-says-cvc-s816`). Data source: [`data_sources`](reference/data_sources.md), *CVC course search*. Guard: `tests/cpl_pathways_cvc.test.js`. Seen live (S817, S880). In full: [`roadmap_archive_12`](roadmap_archive_12.md), *S880 checkpoint*.

## Moved from the CPL Pathways lane (S881, fourth checkpoint, December 31, 2026)

Two parts of [`cpl-pathways`](reference/lanes/cpl-pathways.md) as they stood on December 30, 2026, word for word. What is still true of them is in that lane.

### New on December 30 (Sky 881)

- **A page for each credential** ([#5895](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5895)): the route across the
  top (Class, Certification, Credit, Program, Degree, Work), then the colleges that give credit, the programs it counts in, the
  classes toward it, the regions and the skills.
- **A school's own route, a page to hand on, and *No credit yet***
  ([#5898](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5898)). A school's name leads its own route, with *Copy link*
  and *Print*. The filter lists 29 of the 2,587 credentials, each taught toward at an adult school or a noncredit program: 27 that no
  college credits, and 2 that read *Being reviewed*, since a college's exhibit is on file and the Catalog has not settled it (Dental
  assistant (RDA), West Los Angeles; Tax preparer, Norco). Medical assistant (CCMA) leads with 121 programs, then home health and home
  care aide with 72. Modesto Junior College holds exhibits for its own medical assisting courses (MDAST 322, 323, 325, 326) whose titles
  say *Industry Certification* and never name the certification they accept.
- **Adult ed and noncredit credentials on the Credentials list** ([#5892](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5892)):
  *Also taught in*, and a filter for each. At Cerritos, 64 of 588.
- **A credit request carries its evidence** ([#5893](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5893)):
  `library/adopt/evidence/?credential=<title>&issuer=<issuer>&college=<college>&course=<code>` sets each skill of the certification
  beside the course outcome that asks for it, with *Copy link* for a message to the college. Every pair with course outcomes carries
  scores (*Next*, 2).
- **Match notes are the college's** ([#5887](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5887)): *Catalog check*
  stands in the College view, open to anyone who chooses it. A student sees the confidence bar, and one short line
  where the score is low. *Confirmed* is gone; a *Confidence* column and the filter *Low confidence* take its place.
- **A record with no course shows the state's own list** ([#5890](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5890),
  [#5889](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5889)), marked *Not matched with the catalog yet*: 165 records at
  65 colleges. No rule is claimed for those courses, since the state names a program's courses and never which are required.
- **A follow-up to Sierra opens the college's pathway** ([#5886](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5886)).
- **The doors to a credential's page** ([#5900](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5900), merged 3:03 PM PT):
  *Colleges and classes* on a program's certification, *Degree route* on the Adult Ed page and in the Credential Catalog (settled
  credentials only), and a follow-up to Sierra that names a credential.
- **The exhibit a request leads to** ([#5902](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5902), merged 3:13 PM PT): the
  evidence page lists MAP's exhibits to adopt, the college's own first, or answers MAP's own form where MAP holds none, field by field,
  with *Copy*. It writes nothing in MAP.
- **Colleges that teach it, where no college gives credit** ([#5915](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5915)): 26 of the 29 certifications on *No credit yet* are already taught
  for credit, at 112 colleges. A credential's page lists those colleges with their courses and a *Request* to each, then *Related
  credit*, the Catalog's own credentials in the same work. A school's *No credit yet* names the closest college that teaches it.

### Next, 1 to 8

1. **Looked at live, December 30:** a program's *Colleges and classes*, *Degree route* from a school's panel, a follow-up that names a
   credential, an exhibit to adopt (EMT at Chaffey), a draft (CompTIA SecurityX at Allan Hancock, AJ 162) and *Colleges that teach it*.
   What that found: a list that cannot load says so ([#5921](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5921)), a shortened course list says how many more ([#5922](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5922)), and from a
   school the closest college that gives credit stands first ([#5923](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5923)).
2. **The scores behind the evidence: live** ([#5897](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5897), [#5906](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5906)): 10,875 pairs, 89,239 rows,
   $1.13 in all, one file for each certification in `library/adopt/evidence/ratings/`; `evidence.js` reads them, and the hand-written scores
   in `ratings.json` win. **They were checked against 205 rows marked without seeing them:** 180 stand within 25 points (88%), and each
   pair's average does on 60 of 60. Low scores run 11 to 15 points under the marks and high ones 9 over.
3. ***Colleges that teach it* and *Related credit*: built** ([#5915](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5915)).
   - **The colleges come from course titles,** by the rules in `kb/reference/certification_course_words.json`: every title each rule finds
     was read. `node scripts/build_pathways_classes.js --titles "Phlebotomy"` prints what a rule finds; the nightly run builds the list again.
   - **No rule yet:** notary public (taught at West Los Angeles, CAOT 023A to C, and East Los Angeles, LAW 002, by its outcomes and not its
     title), loan signing agent and dialysis technician.
   - **Related credit is a short list a person can read** (`RELATED` in `cpl_pathways_taught.js`), each pair checked against the course's
     own outcomes. Left out: College of the Canyons' *Medical Assisting*, whose units sit in two screenwriting courses (MEA 108, 208);
     read that exhibit in MAP first. `SAME_CREDENTIAL` in `kb/_build_adult_ed_could_adopt.py` leaves course exhibits out on purpose.
4. **The adult ed view: live.**
   - **Students sent to a school** ([#5903](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5903)): a pathway's *Before college* stop lists the classes within
     about 40 miles that lead to a certification the program gives credit for, adult schools first. A school's name opens the route
     from its class. Until then only 114 of 3,458 routes named a school, by its agreement.
   - **A page for each school** ([#5908](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5908)): `#cpl-pathways/schools` lists 175 adult schools and 83
     colleges by region, with a search, and `/schools/<School>` holds *Classes that lead to credit*, *No credit yet* with *Request*,
     *Colleges nearby* and *Other classes*; *Copy link* and *Print* carry the whole page. A search finds a school by name.
   - **The closest college is measured.** Ranked by region and units, Grossmont's CNA class named Lemoore College, while two Los Angeles
     colleges give the same credit. `classes_by_credential.json` holds a place for each school (its own where on file, else the middle of
     its consortium's colleges, its county's or its region's), so a page prints a region, never a number of miles.
   - **The list follows its sources every night** ([#5911](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5911)): `cer-procedures.yml` and
     `scripts/daily_build.sh` each run `scripts/build_pathways_classes.js` (213 credentials, 4,091 classes, 258 schools and colleges).
   - **A class takes its group's certifications,** so *Adobe Character Animator* leads to Adobe's Photoshop certification, and *CEUs for
     CNA* to *CNA*. Two groups held classes of another license (vocational nursing under Psychiatric technician, dental assistants under
     X-ray technician): the nightly step moves them out ([#5914](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5914)).
   - **Retiring the Adult Ed page** is Sam's to say.
5. **A sister college's outcomes** in the College Courses list and Program Requirements: live ([#5924](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5924)). `kb/sister_outcomes.json`
   (read December 29) is still to follow its sources every night, as the classes do.
   A common course with no objectives on file shows the statewide outline's (`kb/_statewide_objectives.py`).
6. **A request reaches the college, and MAP answers: live.** *Draft letter* opens a letter to every CPL coordinator on file, for a person
   to send ([#5926](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5926), [#5934](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5934)); the evidence page says *In MAP* where the college gives the credit
   ([#5929](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5929)); the team reads every request, its status and its letter at `#cpl-pathways/requests`, behind the team phrase
   ([#5930](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5930)). Left: *Request Adopt* on a phone, and `/sent`, which draws only once a request is saved.
7. **Live pages** (`kb/live_pages/pages.json`, `live-pages.yml`) opens CPL Pathways' working pages every night with the live database,
   in place of the walk script. Left: dark and the signed-in views; Safari and Firefox; one CVC chip at rest.
8. **The employer view** comes last, with one workforce board and one occupation to start.

## Moved from the CPL Pathways lane (S881, seventh checkpoint, December 31, 2026)

Thirteen paragraphs of [`cpl-pathways`](reference/lanes/cpl-pathways.md) as they stood at 7:50 AM PT that day, word for word, with their links pointed from here. What is still true of them is in that lane.

### The front page, before *Resource Links*, the wording and the fresh start had lines of their own

- **Student, College or Partner comes first** (#5978, looked at live). A visit that reaches the front page chooses one; a shared link to
  a program or college never waits on it, and the choice lives in memory only. The header then holds one row: the question or search box,
  the college, *Ask Sierra* and *Search*. *Featured programs showing all stages, from high school to
  Bachelor's and Career* follows. A student and a partner see no catalog checks; a program or course page tells them its confidence in one
  line and sends them to the college's catalog and a counselor. The pages say *CPL* where *credit* was vague. *Resource Links*, with
  *What is CPL?* first, is in COBI's header (#5981) and comes to this one ([#5986](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5986)),
  all from `resource_links.js`; the window shows the Fact Sheet's own section.

### A request reaches the college

  #5934). The team reads every request, its status and its letter at `#cpl-pathways/requests`, behind the team phrase (#5930). There the
  phrase's field has a visible edge (#5970, looked at live), and *a reviewer's sign-in* opens the sign-in form on the page itself, whose
  link comes back to it ([#5972](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5972), in tests). A check fails when a `cpl_pathways*.js` file names a color that
  `index.html` does not hold.

### A long choice list folds on a phone

- **A long choice list folds on a phone** (S881): past 16 courses, a list to choose from shows its first 8, with each course that earns credit or is ticked, then *All 38 courses* (`onPhone` in `cpl_pathways_way.js`, `LONG`). A computer, a printed page and a list of required courses show it whole; Sam approved Citrus's Cal-GETC page as it stands on a computer (`r-citrus-cal-getc-page-approved-sam-2026-12-30`). 2,412 lists in about 1,900 programs run past 16.

### Next, 1, before the figures and Cal-JAC's path were live

1. **The good features on the Catalog, then on the Adult Ed and noncredit page** (Sam, December 31). The Catalog's part is the
   [library lane](reference/lanes/library.md)'s. **Open figures that filter, on the other views:** [#5984](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5984), fifteen views, one
   style (`cpl-figs`). The Adult Ed and noncredit page takes its turn after that merge.
   **Cal-JAC's path from the partner's page** (Sam, December 31):
   [#5982](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5982), `#cpl-pathways/partner/cal-jac`, from its EMT Academy to Moreno Valley's bachelor's. Two gaps it shows: the
   Firefighter Journeyperson Certificate has no statewide recommendation on file, and Moreno Valley gives CPL for none of the five.

### A stop before the fire certificate

**A stop before the fire certificate:** Cal-JAC's Firefighter Pre-Apprenticeship Academy is an EMT academy, and its path is #5982. We hold
no local fire pre-apprenticeship; Sam may send the name of one. **For Sam, later:** may pay from the Centers of Excellence show beyond the
ironworkers'? Its reuse terms are not confirmed.

### The scores behind the evidence

- **The scores behind the evidence:** 10,875 pairs, 89,239 rows, one file for each certification in `library/adopt/evidence/ratings/`; the
  hand-written scores in `ratings.json` win. Of 205 rows marked without seeing them, 180 stand within 25 points, and each pair's average
  does on 60 of 60. Low scores run 11 to 15 points under the marks and high ones 9 over.

### A program with no catalog record

- **A program with no catalog record shows the state's course list** (#5937): about 80 programs, each card marked *Not matched with the
  catalog yet*. The nightly build writes them from committed files (`kb/_build_state_list_programs.py`: an index and one file for each
  college in `kb/status/state_list_programs/`) and never as table rows, because a row would count as a catalog record. A program leaves
  once its record is filed, and the table's record wins. Left off, and counted: a program its college's catalog no longer prints, one the
  state lists no course for, and a pattern that Cal-GETC replaced. A record that holds no course shows the same list (#5889, #5890). No
  rule is claimed for those courses: the state names a program's courses and never which are required.

### The classes and colleges by credential

- **The classes and colleges by credential** (`classes_by_credential.json`) follow their sources every night (#5911): `cer-procedures.yml`
  and `scripts/daily_build.sh` run `scripts/build_pathways_classes.js`. A college that teaches a certification is found by its course
  titles, by the rules in `kb/reference/certification_course_words.json` (`--titles "Phlebotomy"` prints what a rule finds). *Related
  credit* is a short list a person can read (`RELATED` in `cpl_pathways_taught.js`). The file holds a place for each school (its own where
  on file, else the middle of its consortium's colleges, its county's or its region's), so a page prints a region, never miles. A class
  takes its group's certifications, and the nightly step moves out a class of another license (#5914).

### What adult schools and noncredit programs teach toward

- **What adult schools and noncredit programs teach toward** (#5892): *Also taught in* on the Credentials list, with a filter for each.
  *No credit yet* lists 29 of the 2,587 credentials (#5898): 27 that no college credits, and 2 that read *Being reviewed*, since a
  college's exhibit is on file and the Catalog has not settled it (Dental assistant (RDA), West Los Angeles; Tax preparer, Norco).
  26 of the 29 are taught for credit, at 112 colleges: a credential's page names those colleges with their courses and a *Request* to
  each, then *Related credit* (#5915).

### A session's workspace

- **A session's workspace cannot reach the database,** so the program a follow-up opens, and a credential's Program and Degree stops, are
  seen on the live site by a person or from a workspace that allows that host.

### The Adult Ed page's 68 groups

- **The Adult Ed page's 68 groups** carry names of their own (*EMT certification*). `join` in `cpl_pathways_taught.js` ties each to the
  Catalog's titles, and `opensAt` turns a group's name in an address into its page: 56 open one credential, 9 open a list (*ASE
  automotive certifications*), and 3 name no certification and take no link (IT support, Welding, Food safety).
  `tests/cpl_pathways_taught_join.test.js` holds all 68.

### The employer view

2. **The employer view:** [a picture](https://claude.ai/artifact/Uva8LmYCKVF9vNstCoBgxf) of one job in one region (emergency medical
   technicians, Inland Empire and Desert) is with Sam, and nothing is built until he reacts. To become real it needs a link from each
   program and credential to its jobs. It names a region's workforce board as a place, never as a partner
   (`sam-hold-lwda-frame-the-video-build-the-sierra-surface-field`), and leaves pay out.

### Colleges that teach it, the rules still to write

5. **Colleges that teach it, the rules still to write:** notary public (West Los Angeles CAOT 023A to C, and East Los Angeles LAW 002, by
   its outcomes and not its title), loan signing agent and dialysis technician. Left out of *Related credit*: College of the Canyons'
   *Medical Assisting*, whose units sit in two screenwriting courses (MEA 108, 208); read that exhibit in MAP first.

## Moved from the CPL Pathways lane (S881, ninth checkpoint, December 31, 2026)

Three paragraphs of [`cpl-pathways`](reference/lanes/cpl-pathways.md) as they stood at 3:45 PM PT that day, word for word, with their links pointed from here.

### A license by name, and the shared table on a phone

- **A license said by name opens its own page** (#5998, looked at live): *i have a dental assisting license* opens *Dental assistant (RDA)*, where only a
  college's course carries those words; two licenses that fit alike open the search (`cardFor()`, `tests/cpl_pathways_license.test.js`).
- **On a phone, the shared table names each value** (#6001): a row stacks, with each column's name above its value, on the credential,
  adult school and partner pages.

### Next, 1, before the featured row and the Adult Ed page were live

1. **The good features on the Catalog, then on the Adult Ed and noncredit page** (Sam, December 31). The Catalog's part is the
   [library lane](reference/lanes/library.md)'s; the other views' open figures are live (#5984, `cpl-figs`). The Adult Ed page is in work
   (`claude/adult-ed-harmony-s881`), and its source in the vault changes with it.
   **More complete pathways to feature** (Sam): COBIx extends `kb/_build_cpl_pathways_candidates.py` (the adult
   school stage from the class list, each stage in the pathway's own field, a family for each); then the featured row reads the complete
   families, Moreno Valley, Santa Ana, Cerritos and West Los Angeles first.

## Moved from the CPL Pathways lane (S881, sixteenth checkpoint, January 1, 2027)

- ***Resource Links*, *What is CPL?* first,** stands in COBI's header and in this one (#5981, #5986), from `resource_links.js`. The window
  shows the Fact Sheet's own section and follows a dark device (#5989).

From *Next*, 5: Two *Medical Assisting* exhibits at College of the Canyons credit screenwriting courses: their own titles are written and wait for Sam's yes (`claude/two-screenwriting-exhibits-s881`).

From *Next*, 6: the first scheduled run passed December 31, 11:56 AM PT, hours after its 12:19 UTC.

## Moved from the CPL Pathways lane (S881, seventeenth checkpoint, January 1, 2027)

As it stood on January 1, 2027, before 10:53 AM PT. Its links are written from the lane's folder, `docs/reference/lanes/`.

From *Next*, 1: **The good features are live on the Catalog and on the Adult Ed page** (#6006, #6037): the [library lane](library.md)'s and the [NC / Learning Partners lane](nc-learning-partners.md)'s.

From *Next*, 3: **222 programs with no catalog record and no verdict** are a reading list, the [program requirements lane](program-requirements-harvest.md)'s (*the missing pieces run*).

From *Next*, 5: Two *Medical Assisting* exhibits at College of the Canyons credit screenwriting courses: their own titles wait for their apply (#6154).

- **Going back to the general view is a fresh start** (#5994): by any road, no college, school,
  program, word or filter stays; *View as* does, and a link still opens its own page (`tests/cpl_pathways_fresh_start.test.js`).
  `r-cpl-pathways-fresh-start-and-page-note-sam-2026-12-31`

From *Next*: **A local fire pre-apprenticeship** is not on file (Cal-JAC's is an EMT academy); Sam may send the name of one.

## Moved from the CPL Pathways lane (S881, eighteenth checkpoint, January 1, 2027)

As it stood on January 1, 2027, before 1:15 PM PT. Its links are written from the lane's folder, `docs/reference/lanes/`.

- **Student, College or Partner comes first** (#5978). A visit that reaches the front page chooses one; a shared link to a program or
  college never waits on it, and the choice lives in memory only. The header then holds one row: the question or search box, the college,
  *Ask Sierra* and *Search*. **In hand** (Sam, January 1: `r-cpl-pathways-one-bar-search-and-sierra-sam-2027-01-01`): one box there,
  *Search or ask Sierra*, with one button, *Search* (#6180, open). **Next:** the same bar on every page. A student and a partner see no catalog checks; a program or course page tells them its confidence in one line
  and sends them to the college's catalog and a counselor.

From *Next*, 1: **Nothing is built.** A slide show of the three together is a private page until Sam says go
   (`r-cpl-pathways-tour-with-pilot-invitation-sam-2027-01-01`).

## The best features, and where each one stands

Sam, December 30, about 1:15 PM PT: *"pick the best features from each view and make sure a version of those are on our views"*.

| Feature | Best in the view for | On CPL Pathways |
|---|---|---|
| Colleges that give credit, nearest first | student | the credential's page, *Credit* |
| Classes toward it, adult schools first | student, adult ed | the credential's page, *Classes* |
| What it counts toward, to the degree | student | the credential's page, the route and *Programs* |
| Could adopt, with the evidence | college | the credential's page, *Request Adopt* and *Evidence* (College view) |
| The school's name first, and a page to hand on | adult ed | `/class/<School>`, *Copy link*, *Print* |
| Taught widely, no credit yet | adult ed | the filter *No credit yet* |
| Whom to ask for a new exhibit | college, adult ed | the credential's page, *Colleges that teach it*; a school's page, *Taught at* |
| Who trains and who gives credit, by region | employer, workforce board | the credential's page, *Regions* |
| Skills, as the exam or standard prints them | employer, standards body | the credential's page, *Skills* |
| The courses each college matched | standards body | the credential's page, *Credit* |
| A filled-in exhibit to carry into MAP | college | the evidence page |
| The exhibit's status, read back from MAP | college | the evidence page, *In MAP*; *in review* needs MAP's side |
