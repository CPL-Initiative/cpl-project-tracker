---
title: COBI — the masthead rename and the Mamba brand layer
created: 2026-06-19
updated: 2027-01-02
tags: [lessons, cobi, branding, masthead, ui, easter-egg, kpi-cards]
kb-status: internal
obsidian-folder: cpl-project-tracker
related:
  - "[[CLAUDE]]"
  - "[[docs/first_light_lessons]]"
artifacts:
  - cobi_brand.js
  - kpi_cards.js
  - excel_to_dashboard.py
  - tests/cobi_brand.test.js
  - tests/kpi_cards.test.js
---

# COBI — the masthead rename + the Mamba brand layer

Workstream scratchpad for renaming the dashboard masthead to **COBI —
Chancellor's Office Business Intelligence**, a light Kobe homage Sam asked for.

## Session 65 (2026-06-19, Skyloft) — shipped PR #475

### What shipped

- **Masthead → COBI.** The wordmark **COBI** + the backronym tagline
  *Chancellor's Office Business Intelligence* (Sam's improvement on his own
  "Interface" → "Intelligence": it *is* a BI/analytics surface). Nav label
  "CPL Project Tracker" → "COBI"; CPL stays discoverable in the project
  description + the data tabs.
- **`cobi_brand.js`** — a STATIC, regen-proof asset (the `first_light.js`
  pattern): injects its own CSS + runtime DOM. Three touches:
  1. a **rotating "Mamba" subtitle**, a fresh phrase each load (Mamba Mentality ·
     Bean Counting 🫘 · Mamba Time · Mambadata · Black Mambanator · Job's Not
     Finished · Every Unit Counts · Data Don't Lie · Mambacademics · …);
  2. an **8 → 24 jersey wink** — a tiny superscript on the wordmark that flips
     between Kobe's two retired numbers on hover;
  3. **Mamba Day (Aug 24)** — the masthead goes purple & gold for the day.
- **Generator (`excel_to_dashboard.py`)** — the `<title>`/`<h1>` now emit COBI,
  **decoupled from `proj_title`** so the Word reports keep the project's own
  name. Rule 1 honored (the generator still owns the h1; the static template
  carries the same COBI fallback).
- **Tests** — `tests/cobi_brand.test.js`, 17 jsdom checks (Rule 4, the rotating
  slot drawn from the lineup, the 8→24 hover flip, Mamba Day). Full suite green
  (59 files).

### Lessons worth remembering

1. **Decouple the masthead from `proj_title`.** The generator built the h1 from
   `proj_title`, which also (potentially) names other outputs. Hardcoding the
   COBI h1/title literally — rather than repurposing `proj_title` — kept the
   rename scoped to the dashboard surface and out of the Word reports.
2. **Keep the generator-replaced h1 simple.** The generator's `<h1>[^<]*</h1>`
   regex only matches plain text — so the wordmark is `<h1>COBI</h1>` and all
   the personality (the 8→24 span, the sizing) is layered on at runtime by
   `cobi_brand.js`. Same regen-proof move as First Light's chip.
3. **A double-quoted Python string for the apostrophe.** "Chancellor's" inside a
   single-quoted f-string would break; the `re.sub` replacement uses a
   double-quoted literal.
4. **The homage winks, it doesn't shout.** A rotating subtitle + a hover flip +
   a once-a-year color flip read as warmth to those who notice and as a normal
   BI masthead to everyone else — defensible on an org-facing CO dashboard.

### Current state / next steps

- **DONE + LIVE** (PR #475 merged to `main`). COBI is the masthead now.
- Tunables on the table if Sam wants: wordmark size/letter-spacing, the Mamba
  lineup (add/cut phrases in `cobi_brand.js` `MAMBA`), the Mamba-Day colors.
- No follow-on work queued. The rename is self-contained.

## Session 68 (2026-06-22, SkyAlizarin) — the masthead consolidation (PR #487)

Sam asked to make the whole title "as simple and cohesive as possible." Iterated
five prototypes (`prototype/cobi_header_v1..v5.html`, sent via `SendUserFile` with
real tokens/fonts) → locked a **single-row "app bar"**, then ported it regen-safe.

### What shipped (PR #487 — built, tested, ready; holding merge for the seal asset)
- **Layout**: `seal + COBI`​`CPL` / tagline` (left) · **centered "Where To?" search**
  (the quick-start, moved out of its own yellow band into the masthead center slot,
  label + box + Go on one line) · subtle utility cluster (**ℹ About** popover ·
  **Manually Refresh COBI** · Updated stamp).
- **ℹ About popover** collapses the three info links (Project Description / See
  Attachments / Cheat Sheet) + **Today's painting** into one menu — the top bar reads
  as identity + one action, not a row of competing chrome.
- **Brand**: tagline = "Chancellor's Office Business Intelligence" **under COBI** (the
  "for CPL" suffix dropped); the **Kobe 8→24 wink → a gold `CPL` superscript**; the
  rotating **Mamba subtitle retired** ("for now," Sam). A v5 hairline outline on the
  gold CPL was tried then **removed** (Sam). **COBI now renders in seal-navy**
  (`--seal-blue`, a new `:root` token) with a Chancellor's-Office **seal to its left**.

### Lessons worth remembering
1. **You can rework a generator-owned + Rule-4 region almost without touching the
   generator** — park its text-anchor (the now-hidden `#cobi-mamba`) *inside* the new
   structure so the existing PROJ-INFO inject lands where you want; inject the new
   layout CSS from `cobi_brand.js` (no Rule-4 `<style>` mirror); keep `<h1>COBI</h1>`
   plain for the regex; only the Refresh button needed a generator edit (label +
   **strip-by-id** so a label change can't orphan a duplicate). Full method:
   `docs/kb-notes/methodology-regen-safe-section-rework.md`.
2. **Prove idempotency by running `excel_to_dashboard.py` twice and diffing** — the
   only delta should be the timestamp. (Also cleared 159 blank lines the old header
   had silently accreted.) jsdom test rewritten to 26 checks; full suite 61 files green.
3. **Code-only PR** — reset the HTMLs to the cron's `main`, re-apply *only* the
   structure + token, leave PROJ-INFO empty + no Refresh seed; the post-merge dispatch
   repopulates. Never commit the regenerated `unified_courses_*.js` data artifacts.
4. **Graceful-degrade a pending hand-off asset** — the seal `<img onerror=…hide>` means
   the rework merges with no broken image, decoupled from the seal upload.
5. **An image binary can't be pulled from chat** in this sandbox — Sam must upload the
   seal to the repo (GitHub web upload to the branch). Plan the hand-off, don't fight it.

### Current state / next steps
- **PR #487 is READY**, all green, **holding the merge only on the seal upload**
  (`assets/cccco_seal.png` on `claude/awesome-brown-dyd33o`). Next session: pull it,
  point `<img src>` at it, **sample its exact navy into `--seal-blue` (both HTMLs)**,
  commit, squash-merge, **dispatch the daily workflow** to publish the populated header.
- The seal `<img>` onerror-hides, so "merge now" (seal-less, fills in later) is a safe
  fallback if Sam prefers.

## Session 86 (2026-06-30, SkyGuy) — six COBI refinements (PR #610)

Sam's list of six refinements. Five shipped as code; one was already built and got
clarity polish. Patterns worth keeping:

1. **KPI cards: hide + centered title row + per-card collapse — a NEW static
   `kpi_cards.js`, NOT a generator change.** The headline KPI card markup is
   regenerated daily, so the regen-safe move (the `kpi_reorder.js` pattern) is a
   runtime overlay: on load, wrap each `.kpi-number` + `.kpi-label` into a centered
   `.kc-head` and the rest into a collapsible `.kc-body`, inject controls + CSS, and
   re-match cards by `.kpi-label` text across regens. Per-browser `localStorage`, no
   auth, no generator/HTML edit beyond the one `<script>` tag (mirrored, Rule 4).
   **Scope to `.kpi-section > .kpi-card`** — the grid also holds two full-width
   non-`.kpi-card` panels (KPI Trends, College Activity) that must be left alone.
   **Coexists with `kpi_reorder.js`:** controls live INSIDE the card so they ride a
   drag; `stopPropagation` on control clicks + a head-click toggle (a drag suppresses
   the click) keep both working. Default = collapsed ("only the top half shows").
2. **Activity-card big number → live KPI: a post-pass, never inline.** Same lesson
   Session 85 learned for the Annual Workplan: `build_activity_kpis()` runs BEFORE
   `merge_live_metrics`, so the live value isn't available there. `apply_live_activity_current()`
   mutates `activity_kpis` AFTER the merges + `apply_live_workplan_current()`,
   mirroring the workplan hybrid (mapped → live verbatim string; unmapped+explicit
   `workplan_goals.current` → that). Stamp a `current_manual_explicit` flag in the
   build so the post-pass only overrides an explicitly-set manual Current (un-set
   cards keep their `kpi_metric` — zero regression). Real regen: 3.1 43,630 → 48,158.
   Pitfall fixed: `_parse_metric_num` didn't handle `k`/`M`/`B` → `"100k"`/`"$269M"`
   live strings parsed to `None` and silently disabled the computed progress bar.
3. **"Already built" is a real outcome — verify before building.** The RACI Update
   popup already showed the full history (no `.limit()`) with per-row ✏️/🗑 for any
   entry, incl. team-phrase reviewers (`canEdit = !!state.sess`, and a team-phrase
   session IS a `state.sess`). The right move was clarity (a live `Updates (N)` count)
   + robustness (re-fetch on a missing-id fresh save) + a test that GUARDS the
   show-all/edit-any behavior — not a rebuild. Likely source of the user's confusion:
   the read-only `card_updates.js` card-FACE overlay shows only the newest update by
   design; the full list is one click away in the popup.
4. **Reuse the server-enforced team-phrase gate cross-bundle via shared same-origin
   localStorage.** The KB portal is a SEPARATE Supabase project with its own
   magic-link auth, but it's served same-origin as the dashboard, so the team phrase
   stored under `cpl_team_pass` (by `raci.js`) is readable there. kb-portal validates
   it against the MAIN project's `team_pass_ok()` RPC (the secret never leaves
   Postgres), then unlocks the portal + composer WITHOUT a Supabase session — the
   composer's only "write" is a tokenless GitHub deep-link, so unlocking it for
   team-phrase users is pure UX. The pure request builder (`KBComposer.teamPassRequest`)
   keeps the URL/header contract unit-tested even though `app.js` (esm.sh imports)
   can't be eval'd in Node.

**Delivery:** code-only PR (#610) — restore the regenerated HTMLs to `main`,
re-apply only the `<script>` tag, let the post-merge `daily-dashboard.yml` dispatch
publish the activity-card change. 112 JS test files + Python tests green; generator
EXIT 0.

## Session 87 cont. (2026-06-30, SkyGuy) — light/glass theme (#611) + MAP-Users scope (#612)

Same session, two more asks after the six refinements.

### Light/glass theme (PR #611)
Sam: make the **KPI Metrics + CPL Analytics tables** match COBI's light look, then
"**EACR should also be adjusted… consistent look throughout COBI**," with **chips +
trendlines** contrast-fixed. Flipped four dark-navy surfaces to light:
- **KPI Trends card** (`render_kpi_history_card` + `_delta_badge` + `_sparkline_svg`).
- **CPL Analytics + EACR** — the *shared* `EXHIBIT_ANALYSIS_CSS` `.exhibit-*`/`.sw-*`
  families, so **one base-rule flip covered both** (the consistent outcome Sam wanted).
- **College Activity card** (`college_activity_template.html` + `college_activity.js`).
- **EACR interactive** (`statewide_interactive.js` `CV_STYLE`/`.cv-*`/`.sv-*`).

Lessons (full mapping → `docs/kb-notes/methodology-dark-to-light-recolor-mapping.md`):
1. **Contrast is the whole point** — delta chips `--*-on-dark`→`--hunter`/`--crimson`,
   gold text `--gold-accent`→`--mustard-text`, sparkline `#E3B341`→`#8B6800`, white
   bar-tracks→`rgba(28,28,26,.08)`. Light tints kept; only their text flips.
2. **Generator-injected CSS can't be verified in the sandbox** — `EXHIBIT_ANALYSIS_CSS`
   injects only `if exhibit_tables:` (MAP fetch, egress-blocked here), so a sandbox
   regen leaves the stale baked copy. **Guard the SOURCE** (`kb/_test_light_theme.py`,
   15 assertions) instead of a rendered diff; the daily cron strips+injects the light
   version. The static JS (college_activity/statewide_interactive) is live on commit.
3. **Parallelized the independent files** — 2 subagents (College Activity, EACR JS)
   with ONE precise token mapping while I owned the shared CSS + KPI Trends; verified
   by grep (no stray dark) + the source test.
4. **Scope discipline** — flipped exactly the fully-dark "boxes" Sam named; left the
   CCR/CSR/CER reference tabs (light tables w/ dark header bands) and flagged them for
   his call rather than unilaterally restyling the heaviest tabs.

### MAP-Users management tab — scoped (PR #612)
Sam asked whether we have MAP college **users**. Research finding: yes in MAP
(`View_CollegeUsersRoles`, category #9, ~2,710 rows / 11 fields = staff
names+emails+roles) but **NOT in our datasets** — dropped from the fetch for
PII-minimization (Session 34) and never committed. Delivered a **PII-safe schema
probe** (`map/probe_users_schema.py`, dispatch-only, runner-as-proxy, masks all
names/emails, writes nothing) + a 4-phase **scope** (`docs/map_users_tab_scope.md`:
runner sync → gated Supabase `map_college_users` → COBI tab → reuse the RACI nudge).
**Probe lesson:** MAP's API is **column-oriented** — each dataset is
`{columnName:[fields], columnValue:[rows], dataCount, responseCode/Message}`, and a
no-`columnName` request returns the field list but **no values**, so the probe is
2-pass (discover fields → re-request WITH them for the rows). NEXT: dispatch the
fixed probe, fold the schema into the scope doc, build P1 (the gated sync).

## Session 87 — StarMax: population sub-activity cards = live KPI breakdowns

Sam's screenshot review of Goal 2: 3.1 (48,176, ✅) and 3.2 (100k, ✅) matched the
headline KPIs, but **3.1.1 Working Adults (21,552), 3.1.2 Veterans (22,149), and
3.1.2a Apprentice (700)** were stale (sad faces). Session 86's
`apply_live_activity_current` only wired the 5 `PID_TO_KPI_KEY` sub-activities,
which map to **top-level** headline KPIs. These three populations are instead
**breakdown ROWS within** the STUDENTS SERVED KPI (`cumulative_students.breakdowns`
= Military / Workforce-Other / Apprentice, reported by CCCCO directly), so they had
no key and kept their Excel `kpi_metric`.

Fix (generator-only, mirrors the Session-85/86 hybrid):
- New module map **`PID_TO_KPI_BREAKDOWN`** = `{3.1.1→(cumulative_students,
  workforce), 3.1.2→(…,military), 3.1.2a→(…,apprentice)}` + a
  **`_kpi_breakdown_value()`** helper (case-insensitive label-prefix match;
  returns `None` when the KPI/breakdown is absent → graceful Excel-fallback no-op).
- Wired into **both** post-passes so the card == the Annual Workplan Current ==
  the headline breakdown by construction: `apply_live_activity_current`
  (card `metric`, `metric_source='live'`) and `apply_live_workplan_current`
  (the AWG Current row flips read-only-live via a new `current_kpi_breakdown`
  stamp on the annual_goals row). The renderer gates purely on
  `current_source=='live'`, so **no renderer change** was needed.
- Mapping rationale: Military→Veterans/Service, Workforce-Other (non-military)→
  Working Adults, Apprentice→Apprentice — confirmed against the 2030 goal split
  (160k + 70k + 20k = 250k).

Result (live 2026-06-30): cards now read **23,388 / 24,864 / 753**, all
`metric_source=live`; generator EXIT 0 ("Activity cards: 7 synced", "Annual
Workplan: 8 synced" — each +3). Verification extended **both** existing Python
tests (`kb/_test_activity_card_current.py` + `kb/_test_workplan_current_hybrid.py`)
with breakdown cases incl. the no-breakdowns graceful-degrade path.

Lessons: (1) **a "sub-activity" can map to a breakdown, not a KPI** — the live-sync
mechanism needed a parallel breakdown map, not a new entry in `PID_TO_KPI_KEY`.
(2) **One value, two surfaces** — wiring only the card would have re-introduced
card↔Annual-Workplan drift (the exact thing Session 85 killed); fix both in
lockstep through a shared helper. (3) **Code-only PR** — reverted all regenerated
artifacts; the post-merge `daily-dashboard.yml` dispatch publishes the live HTML/JS.

## Session 87 — StarMax: the MAP Users tab end-to-end (P1→P2→P3)

Sam wanted a COBI tab to **manage MAP's per-college user roster** (staff PII) + a
**nudge** to remind colleges to keep it current. Built it across PRs #618–#621.

**The schema probe — value-signature, not structure.** MAP's Custom Report API has
no self-describe mode (a no-`columnName` request 500s) AND it **pads unknown columns
into 2-wide rows** — so a structural "did the column come back?" guess-and-confirm
**over-accepts** (run #1: all 57 candidates "passed"). The reliable method is
**value signature**: probe each candidate alongside a known-good anchor, and keep it
only if its VALUES come back (`responseCode='000'`, non-null) — calibrated with 3
**garbage sentinel** columns so the "fake" baseline is data-driven. Two more gotchas:
MAP is **case-sensitive** (`UserName` ✓ vs `Username` ✗), and the multi-word Contacts
columns keep the **spaces** from the Builder labels (`VPAA Email` ✓, `VPAAEmail` ✗).
PII-safe throughout: print field names + counts + low-cardinality non-`@` enums only.
KB note: [`docs/kb-notes/methodology-map-api-value-signature-probe.md`](docs/kb-notes/methodology-map-api-value-signature-probe.md).

**The gated-PII pattern (reusable).** Staff PII must never touch the repo, so it lives
ONLY in a gated Supabase table: **no anon SELECT policy** (the public key can't read
rows), a reviewer/team-phrase SELECT policy (`is_allowed_reviewer() OR team_pass_ok()`),
and **no write policy at all** (only the service-role sync mutates it, bypassing RLS).
The PUBLIC surface is a separate **SECURITY DEFINER aggregate RPC** (`map_users_summary()`,
anon-granted) that returns counts + role-mix only — never a row. The sync is the
**runner-as-proxy** template (the MAP API is egress-blocked from the sandbox): fetch on a
runner with an explicit `columnName`, write via the service key through an **atomic replace
RPC**. Gotcha that cost two failed runs: Supabase's **pg-safeupdate** guard blocks an
unqualified `DELETE` through the PostgREST API roles (`21000` "DELETE requires a WHERE
clause") even though it worked via the MCP/direct SQL — add `where true`.

**The nudge is a `mailto:`, not an email server.** The RACI nudge (the precedent) just
opens the user's mail client pre-filled — nothing is auto-sent. So P3 needed no email
infra: a gated `map_college_contacts` table (Primary Contact / VPAA = VP Instruction /
VPSS = VP Student Services + emails, confirmed via the same probe) + a 📣 button that
builds a `mailto:` to the present emails. Cheap, honest, reviewer-driven.

**Other lessons.** (1) **A "sub-activity" can map to a KPI BREAKDOWN, not a top-level
KPI** — the card fix (#617) needed a parallel `PID_TO_KPI_BREAKDOWN` map, wired through
BOTH the card and the Annual-Workplan post-passes so they stay consistent. (2) **Lazy
tabs need their workflow on the DEFAULT branch to be API-dispatchable** — a brand-new
`workflow_dispatch` workflow 404s on the dispatch API until it's merged to main. (3)
**Surface the error body** — the sync swallowed an opaque 400; capturing the PostgREST
message (PII-free) made the safeupdate cause obvious in one more run.

## Session 87 follow-up — the MAP Users nudge grows up (2026-06-30, PRs #623–#626)

After the tab shipped, Sam refined the nudge. Four PRs, all code/docs-only (the static
`map_users.js` publishes via Pages; the schema bits applied live via MCP + a sync re-run):

- **Recipient PICKER + CEO + last-nudged log (#623).** Clicking 📣 now opens a confirm
  dialog with every contact **pre-checked** — uncheck anyone, then *✉ Open email draft*.
  `buildNudgeMailto(college, picks, …)` takes the chosen picks, not the whole contacts
  row. **CEO** joined Primary Contact / VPAA / VPSS as a 4th recipient (new `ceo`/`ceo_email`
  columns; 71/121 colleges have one). A new gated **`map_college_nudges`** table
  (`last_nudged_at`/`last_nudged_by`) logs each open — kept **separate** from
  `map_college_contacts` so the monthly full-refresh sync never wipes it (a clean instance
  of "mutable state and refreshed-from-source data don't share a table").
- **Deep-link into MAP (#624).** The draft links the college to **their own MAP CPL
  dashboard** — reused the per-college `landing_page_url` already in
  `chatbox_college_profiles` (the CPL Assistant's source), joined in the sync by exact
  college name (118/121 match). Lesson: **before sourcing a new field, check what an
  adjacent feature already stores** — the landing URLs were one join away.
- **Roster-in-the-email, as a Check-All checklist (#626).** Leadership wanted "eyes on
  their CPL heroes," so the nudge body now carries the college's **own** user roster.
  Rendered in the picker as an **opt-out checklist** (all checked) with a **Check-All
  master in the header row** + a checkbox per user (drop a departed staffer before
  sending). Only checked users hit the email. "Add a Check All" was the tell that Sam
  wanted *per-user* checkboxes, not a single toggle — a single checkbox has nothing to
  "check all." Privacy: it's the college's OWN staff shown to that college's OWN
  leadership (no cross-college leak), client-side draft only, never logged. The per-user
  checklist doubles as the escape hatch for big colleges (a long roster can hit Outlook's
  mailto length cap).

**The load-bearing architecture call.** Sam asked for a self-service "edit your users"
link that *feeds MAP*. The right answer was to **not** build that: MAP is the system of
record for users and exposes **no write API** (the Custom Report API is read-only), so a
COBI-side editor would be a second roster that drifts. COBI owns the **nudge + the
deep-link + the accountability log**; colleges edit **in MAP**. Distilled to an ADR:
`docs/kb-notes/adr-surface-dont-edit-readonly-system-of-record.md`. Parked the "✓ confirmed
current" attestation loop (buildable COBI-only later). Incoming: 3 per-user Custom Report
fields Sam asked MAP to add (Active/Inactive · Disciplines · Last updated) — fold them in
via the value-signature probe when they land (`map_users_tab_scope.md` §8).

---

## Session 88 — SkyThru: CCC-metric match · MIL/JST + Veteran Star · About z-index · MAP-Users 3 fields (2026-06-30)

Four COBI tweaks across two PRs (both merged + live).

**PR #628 — three tweaks (code-only → daily-workflow dispatch publishes the HTML).**

- **CCC Collaborative metric match.** The KPI Trends "CCC Collaborative" row read
  the snapshot key `ccc_collaborative` = `ccc.adopting_colleges` (61), but the MAP
  Exhibits card's "CCC Collaborative" breakdown is `ccc.unique_exhibits` (132,
  "statewide exhibits"). Same label, two different quantities → Sam flagged the
  mismatch. Fix: a **NEW** snapshot key `ccc_exhibits` (= `unique_exhibits`),
  repoint the Trends `METRICS` row to it, keep the legacy adopting-colleges series
  for provenance (it still feeds the Statewide Exhibits card's "Adopting Colleges").
  **Lesson — repointing a metric's *meaning* needs a NEW key, not a redefined one:**
  the deltas/`_history_lookup` filter `val>0`, so a new key naturally reads "—"
  until its own series accrues, instead of computing a fake +71/+116% jump off the
  old metric's 78-day history. No backfill, no destroyed data. Test:
  `tests/ccc_metric_test.py`.

- **MIL vs JST data element + the Veteran Star.** MIL (`EnrolledMilitaryStudents` =
  service members a college *reports*) and JST (`VeteransWithJSTs` = transcripts
  *uploaded*) are tracked separately on the MAP dashboard; the gold ⭐ is JST ≥ 75%
  of MIL. These counts are in the `potential-savings` API but **NOT** in the worker
  scrape's `live_metrics.json` (the worker emits 6 KPIs + tiers, no MIL/JST), and
  **the worker can't be redeployed from a session** (Cloudflare). **Lesson —
  runner-as-proxy direct fetch beats waiting on the worker:** new
  `fetch_veteran_jst.py` hits the same public API on the runner (the Azure host is
  egress-blocked from the sandbox but reachable from Actions) → commits
  `veteran_jst.json` (aggregate, no PII — same counts the public MAP dashboard
  shows). The generator reads it (`read_veteran_jst` + `apply_veteran_jst` +
  `render_college_activity_card(veteran_jst=…)`), **degrading gracefully** when
  absent. Surfaces: the **Veteran Sprint card** swaps its military-students *proxy*
  for the real JST + a new "Service Members (MIL)" line + a 75%-rule footnote; the
  **College Activity table** gets a "MIL / JST" column and its ★ becomes the
  Veteran Star (vstar), both gated on `window.COLLEGE_HAS_JST` (column hidden +
  criteria-star restored when absent). **The 46-vs-50 discrepancy (note for next
  session):** my exact 75% rule flags ~46 star colleges; MAP's `StarCollegeCount`
  headline is 50. The savings API has **no per-college star flag**, so the rule is
  the best available signal; `fetch_veteran_jst.py` logs `computed_star_colleges`
  vs `statewide.star_colleges` so the gap is visible. Likely a rounding / boundary
  / MIL=0 difference in MAP's internal rule. Tests:
  `tests/veteran_jst_test.py` (parser/star rule), `tests/veteran_sprint_jst_test.py`
  (card), `tests/college_activity_jst.test.js` (column + star).

- **About-box z-index.** The About popover slipped *behind* the KPI cards. Root
  cause: `.header` has `backdrop-filter`, which makes its **own stacking context**
  that paints *before* the later cards; the popover (z-index:300) is trapped inside
  it. **Lesson — a trapped popover is an ANCESTOR problem:** bumping the popover's
  own z-index can't escape its ancestor's context. Fix in `cobi_brand.js`'s
  injected CSS (one static file, regen-proof, both HTMLs): lift `.header` to
  `position:relative; z-index:150` — above page content, below the mobile
  rail/hamburger (199–201) so those still cover it. Guards in `tests/cobi_brand.test.js`.

**PR #629 — MAP Users: the 3 new Custom Report fields.**

Sam added Active/Inactive · Disciplines · Last-updated to the "College Users &
Roles" Custom Report. **Lesson — value-signature probe before extending a MAP-fed
schema:** Builder labels can differ from API column names (`CollegeID` vs
`CollegeId`), so a runner probe (`map/probe_users_schema.py`, GUESS_COLUMNS +
the new variants) confirmed `UserStatus` ∈ {Active, Inactive}, `UserDisciplines`
(comma-delimited, 947/2741), `LastUpdatedOn` (10-char date, 2741/2741) on the
16-field `View_CollegeUsersRoles_APIDataset`. (`Active` "True"/"False" is the
redundant boolean twin of `UserStatus` → not synced.) Schema (Supabase MCP):
`map_college_users` += `user_status`/`disciplines`/`last_updated_on`;
`map_users_replace` carries them; `map_users_summary()` adds a public
**`active_count`** — **and the gating call:** Disciplines + Last-updated attach to
*named staff* → reviewer-gated roster only; only the active *count* is public.
Sync FIELD_MAP + the tab (`(N active)` per row; Status/Disciplines/Last-updated in
the reviewer roster). `tests/map_users.test.js` → 70 checks.

**Process notes:** code-only PRs + post-merge `daily-dashboard.yml` dispatch
published the HTML + the first `veteran_jst.json`; merged each PR on **`unstable`**
(required TruffleHog green; non-required js-tests still running). One self-inflicted
gotcha: a **stale `origin/main` ref** — branched the checkpoint off `origin/main`
*before* re-fetching after the #629 merge → got the pre-merge tree; always
`git fetch origin main` immediately before `git checkout -B … origin/main`.

## Session 96 — SkyPress: report generators go live-data + the attach handoff (2026-07-02)

Sam's batch: *"see the state of the Master Report and Custom Report generator …
make sure both are wired to pull in current data and updates on the activity and
project cards. Also add the project cards check boxes to the list of Activities
to include in the Master Report"* + three tweaks + the attach-doc confusion.

### What was actually wrong (the audit)

- **Custom Report** (`report_generator.js`) prompted Claude with
  `CPL_DATA.projects[].update` = the creation-era `projects.latest_update`.
  Every update posted through the RACI 📝 composer since Session 77 lives in
  Supabase `item_updates` and only reached the CARD FACE (via the
  `card_updates.js` overlay) — never a report. Leads were the abandoned
  `projects.lead`, not the RACI Responsible.
- **Master Report** was worse: the button was a bare `<a download>` to
  `reports/CPL_Master_Report.docx`, and that artifact was **stale by
  construction** — the daily runner never installed the node `docx` module, so
  `generate_reports.js` failed (non-fatal warning) on every cron; AND
  `reports/` was never in the workflow `git add` list. The committed docx only
  refreshed when a session happened to commit one (last: #617, 2026-06-30).
  Same story for the 34 per-card mini-report links.

### What shipped

1. **Live overlay for the Custom Report.** Before building the prompt it now
   fetches the same anon reads the card faces use — newest `item_updates` per
   `activity:N`/`project:<id>` + `item_raci` (lead = Responsible → Accountable)
   — and folds them into the selected projects + a new "Latest Activity-Level
   Updates" prompt block. Falls back to the build-time `CPL_DATA.live_updates`,
   then the baked fields. Pure helpers exported (`window.CPL_CUSTOM_REPORT`).
2. **Master Report = a selection modal + client-side docx** (new
   `master_report.js`, lazy-loaded by the filter-bar button via
   `CPL_TABS.loadScript`). Same Activities & Projects checkbox tree as the
   Custom Report (Sam's ask), same live overlay at click time, and the
   Workplan-style layout ported 1:1 from `generate_reports.js` to the local
   `docx.min.js` UMD (title page → exec summary/highlights → KPI table →
   activity sections incl. the activity-level live update → annual goals
   summary → conclusion; partial selections stamp a "Scope: N of M" line).
   The daily pre-built docx stays as the modal's fallback link.
3. **Pipeline fold** — `kb/_load_projects.py:load_item_updates()` (service key
   with the public anon key as fallback; soft-fails to `{}`) + a fold in
   `main()` that overrides `p.update`/`p.update_date` with the newest
   `project:<id>` row BEFORE anything renders, and exports the whole map as
   `CPL_DATA.live_updates`. So the baked card lines, `CPL_Data.js`, the node
   master/mini reports, and the Annual Report tab all read current updates
   even before the client overlays kick in.
4. **Workflow repair** — `npm install --no-save docx@8.0.4` step before the
   pipeline + `reports/*.docx` added to the daily `git add` list. The stale-
   reports failure mode is dead.
5. **The three tweaks:** RACI 📝 composer now acknowledges ("✓ Saved.") then
   closes ~0.9s later (it used to sit open); every nudge mailto joins
   recipients with **semicolons** (Outlook rejects comma lists — raci.js team
   + per-item nudges, map_users.js college nudge); the Path-to-2030 trajectory
   charts moved from the TOP of CPL Analytics to the BOTTOM
   (`render_exhibit_analysis_html` `extra_top_html` → `extra_bottom_html`).
6. **Attach-doc explainer.** Sam hit the 📎 button, landed in the SharePoint
   folder, and saw "no way to select and attach". The flow is BY DESIGN a
   handoff — COBI deep-links the project's SharePoint folder and the upload is
   SharePoint's own **＋ Create or upload** / drag-&-drop (COBI can't push into
   SharePoint without MS auth); the card count refreshes on the next daily
   scan. A first-click explainer popover now walks those three steps, with a
   per-browser "Got it — take me straight to the folder next time"
   (`cplAttachHelp.v1`). Toolbar attach anchor gained `id="attachDocBtn"`.

### Decisions parked for Sam (captured in the To-Do feed)

- **Native attachments?** Supabase CAN take attachments now — we already run
  the `factsheet-images` Storage bucket (Session 81). A `project-attachments`
  bucket + per-card upload (reviewer/team-phrase gated) would kill the
  SharePoint tab-hop and the next-day lag. The blocker is the ACCESS MODEL:
  public-read URLs (like factsheet-images) vs team-gated reads (private bucket
  + signed URLs) — project docs may be internal, and this repo has PII
  history. Sam picks; then it's a build.
  **RESOLVED same evening (Sam): "Attachments should be team only. The
  Supabase solution sounds good" — build lands next session (his call); spec
  locked in `docs/session_97_handoff.md` priority #1.**
- **Attachments → KB markdown.** Sam's stretch idea: process uploaded docs
  into md for the KB/vault. Feasible as a runner-side ingest (docx/pdf → md →
  `docs/kb-notes/` candidates or CPLBrain), same lane as the Sierra Phase-3
  document-ingest plan — scope when the native-attachment decision lands.
  **Rides the Session-97 build (same upload event).**

### Tests

`tests/master_report.test.js` (28 — modal tree, selection, live-overlay model,
renderDocx packs a real >10KB docx via the local UMD), 
`tests/report_live_wiring.test.js` (20 — custom-report overlay + prompt, the
semicolon mailtos incl. a functional map_users check, the composer
close-on-save source pin), `tests/attach_explainer.test.js` (12). Suite: 128
files green. Regen A/B: chart-at-bottom verified by unit call (sandbox regen
can't produce the analytics section — no CustomReport fetch); artifacts
reverted, code-only PR per the artifact policy.


---

## Session 97 — BigSky: Activities tab optimization + reports consolidation (2026-07-03)

Sam's laundry list session ("assess, design, and implement — the list informs your
recommendations"), plus two naming directives and an auth question. One code-only PR.

### The MAP naming lock

The Session-96 Legislative Report expanded MAP as "Military Articulation Platform"
twice — nothing in any prompt said otherwise, so the model reached for the 2017-era
name from its training data. Sam's directive (new identity phase): **CPL Initiative**
(never "MAP Initiative"), **Mapping Articulated Pathways (MAP) platform**, old name =
history-only. Fixed at every layer that WRITES prose: `NAMING_RULE` in the Custom
Report prompt, the college report's hard constraints, the Annual Report polish prompt,
both docx footers ("| MAP Initiative" → "| CPL Initiative"), a live `sierra_guidance`
row (id `cb226a48` — steers all Sierra surfaces incl. the production widget, no
redeploy), and the public KB's two CLAUDE.md files (which carried a THIRD, wrong
expansion — "Map Academic Pathways"; fixed via the curation-gated draft PR).
Historical titles/quotes stay verbatim. Left alone deliberately: `CPL_Data.js` update
bodies (Sam's own content), the SharePoint library name (an external path), and the
fact-sheet's baked text — its Curate override keys derive from text content
(`methodology-stable-dom-keys`), so a baked-text edit could orphan live overrides;
Sam edits those via ✎ Curate instead.

### Custom Report: elevation, titles, progress, consolidation

- **Elevation slider** (0→30,000 ft): five bands (`ELEVATION_BANDS`) map altitude to
  an Altitude prompt block — Ground level explains everything for a CPL newcomer;
  30,000 ft is a Board-of-Governors brief (500–800 words, no per-project detail; the
  structure itself swaps to Highlights-by-Activity above 20k ft). Band drives
  max_tokens too (8192 below 12.5k ft). Persisted per-browser.
- **Per-audience titles**: each audience carries a `title` the docx template stamps
  ("CPL Initiative — Legislative Report", "…— Workforce & Industry Report"); the
  prompt forbids the model writing its own title (the college report's pattern) —
  this is what had made every report a "Legislative Report".
- **Progress bar** replaces "Generating...": staged (fetch overlays → prompt → API
  call with time-based creep to 85% → docx → done), red on failure.
- **Master Report consolidated in** as a Report-Type radio (⚡ narrative / 📋 master);
  master mode hides audience+elevation, drives `master_report.js`'s builder with the
  modal's own selection. The filter-bar button is retired; `master_report.js` keeps
  its exports (and its dormant modal) as the builder library.
- Models de-pinned: `claude-sonnet-4-5-20250929` → `claude-sonnet-4-5` in all three
  report generators (the retired-model 502 playbook).

### The slim actions bar + the frozen-lead-options bug

The filter bar's four selects (Activity/Vision/Goal/Status), Apply/Reset, and the
bar-level Attach Doc went away (Sam's screenshot X's); Lead + Search + Element Map
stay, moved to the TOP of the pane near Where To. Key mechanic: the actual
`.filter-bar` div moved but **the `<!-- Filter Bar -->` comment stayed put** — it's
the generator's strip/inject anchor for Activity Metrics, so no generator anchor
surgery was needed (verified: two full regens, all anchors hold, byte-idempotent
modulo timestamps). Found + fixed along the way: the generator's Lead-options regex
only matched an EMPTY select, so the dropdown had been frozen since the run that
first populated it — now a full-replace every run. `applyFilters()` reads all
controls defensively; quickstart's HINT_VOCAB dropped the retired select hints
(search covers "Activity 3"-type asks against an 11-project grid).

### Sidebar groups + Where To reset

`nav_groups.js` runtime-wraps the 21-tab flat rail into 5 collapsible groups +
Share (Workplan · Funding · Strategy & Impact · Reference & Curation · Sierra &
Team Tools), Dashboard pinned. The kpi_cards.js pattern again: no template
restructuring, tabs.js untouched (buttons stay under `nav.cpl-tabs`, listeners
survive the DOM move), unlisted future tabs stay top-level instead of vanishing,
active tab force-opens its group (deep links always land visible), state per-browser.
Sidebar label → **Activities** (Sam: "Activities" generally means activities + their
projects — now in CLAUDE.md's terminology section). Where To resets after each jump
(input cleared + status fades; it used to keep the old query forever).

### Team-phrase expansion (recommendation only, Sam's ask)

Full inventory + phased plan in `docs/team_phrase_expansion_plan.md`. Headline:
widen most remaining magic-link-only writes to `is_allowed_reviewer() OR
team_pass_ok()` in two phases (Phase 1: workplan_goals/budget/personnel/
tmc_curator_notes/kpi_order; Phase 2: kb_curation with a `team:<name>` attribution
stamp), and KEEP reviewer-only: `tmc_review_submission` (CO authority claim),
`team_access` manage, `projects` DELETE — plus hold the public Fact Sheet Curate
layer pending Sam's call.

### Tests

+3 files: `tests/report_session97.test.js` (26), `tests/nav_groups.test.js` (12),
`tests/actions_bar_slim.test.js` (15 — incl. Rule-4 identity + template-position
guards + the Where To reset). Two files updated to pin the retirements
(`attach_explainer`, `master_report`). Suite: **132 files green**. Regen A/B: two
full generator runs against the moved bar — anchors hold, idempotent; artifacts
reverted (code-only PR).


### S97 continued — team-phrase Phase 1 EXECUTED (same day, "Go phase 1")

Sam ratified the plan same-session. Shipped in a follow-up PR:

- **DB (applied live, 2 migrations):** `team_phrase_widen_p1` — `workplan_goals`,
  `budget_funding`, `budget_expenditures`, `personnel` INSERT/UPDATE →
  `is_allowed_reviewer() OR team_pass_ok()`; `tmc_curator_notes` write/update
  RECREATED for `anon, authenticated` (they were `authenticated`-only — a phrase
  user is anon and never even reached the predicate; the recon's best catch).
  `team_phrase_widen_p1_associations` — the Annual Workplan "+ Add row" flow and
  the shared ✎ popover also write `workplan_activity_associations`, which would
  have half-failed; link rows widen on all three ops (a join-table delete is a
  reversible edit, unlike the content DELETEs, which all stay reviewer-only).
  **`kpi_order` dropped from scope — the table was never built.**
- **Client:** new shared `team_phrase.js` (the raci.js mechanics extracted:
  validate-before-store, anon-bearer + `x-team-pass` decoration, stale-phrase
  drop + `cpl-team-pass-dropped` event) consumed by `workplan_goals.js`,
  `budget_editor.js`, `assoc_editor.js`, and `tmc_builder.js`. TMC nuance:
  the header rides ONLY on `authHeaders` (curator-note upserts) — never the
  base `sbHeaders` (anon reads + the reviewer-only review RPC); phrase users
  get "✓ Team unlocked (phrase) — notes only" while approve/return stays
  visibly magic-link-gated (affordance-visibility-vs-eligibility); phrase
  notes stamp `reviewer_email: "(team)"`.
- **Found along the way:** every one of these editors hardcoded
  `Bearer sess.access_token` inline — a phrase pseudo-session would have sent
  "Bearer undefined" and 401'd at PostgREST before RLS ever ran. All write
  paths now go through a shared `authHeaders(sess, prefer)` per file.
- **Tests:** `tests/team_phrase_p1.test.js` (41 — helper functional coverage +
  per-consumer pins incl. the sbHeaders isolation + DELETE-not-widened schema
  pins). Adversarial review workflow (3 lenses → refute pass) run pre-PR.

## Session 109 addendum — Common Exhibit Titles: the headline re-grain (2026-07-09)

Sam: *"Let's start counting the common exhibit titles rather than the raw
exhibits"* → a full audit of every exhibit-quantification site (three grains:
raw ExhibitIDs · issuer/CPL-type GROUPS · canonical unified TITLES), then the
re-grain, label per Sam: **"Common Exhibit Titles."**

- **`_parse_exhibits()`** gained `common_titles` / `ccc_common_titles`
  accumulators (pure distinct-`unified_title` sets beside the existing group
  key — the group key itself is UNCHANGED, so `_build_statewide_adoption`
  lockstep is preserved). Local breakdown = total − CCC so the card sums.
- **KPI card** (`kpis["map_exhibits"]` — KEY unchanged, CPL_Data.js + the
  fact-sheet writer read it by key): label → "Common Exhibit Titles", value →
  the title count, sub carries the raw-exhibit + originating-college counts,
  and the old group count stays visible as the **"Issuer/type variants"**
  breakdown. Statewide Exhibits card headline → CCC common titles (~84); its
  per-category rollup re-grained to titles-per-category (a title maps to one
  category, so categories now sum to the headline).
- **kpi_history**: NEW keys `common_titles` + `ccc_common_titles` per the
  Session-88 precedent (never repurpose a key to a different grain — the
  1d/7d/30d deltas would splice incompatible series and print a fake ▼769).
  Old keys keep recording for provenance; Trends rows repointed
  ("Common Exhibit Titles" / "CCC Common Titles", deltas "—" until accrual).
- **EACR header** now leads with the common-title count; the CARDS stay at
  the (title, issuer, CPL type) grain deliberately — AHA vs Red Cross First
  Aid are distinct credential records a curator acts on. Fact Sheet follows
  the KPI card automatically (labels/fallbacks refreshed).
- **Verified two ways**: a synthetic-dataset import test of
  `_parse_exhibits` + `merge_exhibit_metrics` (groups=3 / titles=2 /
  CCC+Local sum / fallback-dataset path falls back to the raw count) and the
  committed `tests/eacr_common_titles.test.js` (header leads with 2, cards
  stay 3). Deferred (secondary): CPL Analytics per-college/discipline
  "Exhibits" columns + Top-50 stay raw-ID/raw-title grain; the college custom
  report prints those buckets — re-key in a follow-up if Sam wants the
  per-college numbers on the same grain.

---

## 2026-08-18 — the Alpha-testing notice (Sky168)

Sam: *"add a notice to the COBI header that clarifies that it is in Alpha
testing and only used for testing purposes."*

**What shipped.** Two surfaces, one wording:

- An **`Alpha` chip** on the wordmark and a one-line notice row under the
  brand — **centered, italic, `.88rem`** (a step above the `.8rem` tagline):
  *"COBI is an experimental data suite in Alpha development phase. Features and
  figures may be incomplete or wrong — please don't cite or share them outside
  the team."*
- **`(Alpha)` in `<title>` + `og:title`** — `COBI ᶜᴾᴸ (Alpha) — …`.

**Why the title too.** The on-page notice only reaches someone who already
opened the page. A COBI link pasted into Teams or Slack unfurls as its
`<title>`/`og:title`, and that is exactly the moment the "still in testing"
signal has to travel — the person deciding whether to click, or worse, whether
to forward the numbers. Same reason the change is in `COBI_TITLE` in
`excel_to_dashboard.py` (Rule 1) rather than typed into the HTML.

**Where the code lives, and why.** Both the chip and the notice row are
injected at runtime by `cobi_brand.js`, not written into the masthead markup.
The generator rewrites `<h1>` on every daily run (`re.sub(r'<h1>[^<]*</h1>',
'<h1>COBI</h1>')`), so a chip typed into the HTML survives until 06:17 UTC
tomorrow and then quietly vanishes — the same trap the gold `CPL` superscript
already solved. `addAlphaNotice()` is idempotent and re-runnable, and
`cobi_brand.test.js` guards the failure mode that matters: **the notice
disappearing**, including a check that re-running the injector after a
simulated `<h1>` regen puts the chip back.

**Wording.** Two sentences: what COBI *is* right now, then what to do about
it. Sam supplied the first on review — *"COBI is an experimental data suite in
Alpha development phase"* — and it is the half that was missing. The original
opened with a bare **Alpha testing.**, which names the stage but not the thing:
a reader who has never met COBI learns that *something* is in alpha without
learning that the whole suite is experimental. The second sentence stays as it
was, because "don't cite or share outside the team" is the actual ask and the
only part a colleague can comply with.

**Presentation is part of the message.** Sam also asked for centered, italic and
a bit larger. Left-aligned at `.74rem` the line read as a caption on the
wordmark — the visual grammar of a fine-print disclaimer, which is exactly the
register a reader skips. Centered across the full header width, italic, and
larger than the tagline it sits under, it reads as a *statement about the whole
page*. The `<b>Alpha testing.</b>` lead was dropped in the same pass: with the
line already set apart, the bold was competing emphasis rather than adding it.

**Layout.** The notice is a grid child at `grid-column:1 / -1` with a late
`order`, so it takes its own row under the brand in both the wide and the
≤1180px header layouts without disturbing the columns above it. Colors come
from `--mustard-fill` / `--mustard-text` (the caution grades) — no raw hex.

**Not done — deliberately.** The standalone public pages (the CPL Fact Sheet,
the Sierra assistant page) carry their own headers and were left alone; Sam's
ask named the COBI header. If those should carry it too, that is a separate,
larger call, since they are the pages actually pointed at colleges.

---

## 2026-09-04 — SkyMint S227: the masthead decluttered, both credentials in one pane, and the zoom overlap root-caused (PR #1469)

Sam, opening the session: *"See the header is all a mess when I zoom in or out,
it gets messed up and ugly"*, with six asks.

**The zoom bug was geometry, not styling — and three defaults each caused it.**
Measured on `main` at a 768px viewport: `.cobi-brand` drew **580px of content
inside a 322px grid track**, painting 240px straight across the utility cluster.
The floor came from `.cobi-orgswitch`, a flex item whose default
`min-width:auto` would not yield — the outer container already carried
`min-width:0` and it made no difference. Two more defaults reproduce the same
symptom alone: a bare `1fr` is `minmax(auto,1fr)`, and a non-stretch
`justify-self` sizes an item to its own content. All three are now cleared. Full
claim: [`methodology-a-grid-item-sized-to-its-content-overflows-its-track`](kb-notes/methodology-a-grid-item-sized-to-its-content-overflows-its-track.md).

**The six asks.** ① The tagline left the masthead *and* the `<title>`/`og:title`
it also rode in — via `COBI_TITLE` in the generator, which is the source of
truth for the title (Rule 1). ② The gold CPL superscript and the per-site org
tag are gone; `cobi_brand.js` now **sweeps** any `.cobi-num` rather than
declining to add one, so a cached `cobi_orgs.js` cannot put it back. ③ Refresh
moved into About **at runtime**, not in the markup — `excel_to_dashboard.py`
re-injects that button after `.last-updated` on every daily run, so an HTML edit
would be undone by the next cron. ④ The team phrase gave up its 🔒 masthead
button for `mountInto()`, the seam `reviewer_signin.js` already used, so
`cobi_identity.js` now holds both credentials in one pane. ⑤ Site options read
`<code> — <full title>`, derived from `ORGS`. ⑥ The alpha banner, below.

⭐ **`cobi_identity.js` argued against ④ in its own docstring** — the phrase is
site-scoped, a sign-in is not, and nesting one in the other implies an isolation
the database does not enforce. The objection was about the **copy**, not the
container: the mounted box now states its scope on every render (*"Opens the
Finance tabs, plus every shared team tab"*) instead of implying it by which
cluster it sat in. Position implied it; words state it. Worth honoring the
pattern — a docstring that argues against a future change is doing its job, and
the resolution is to answer the argument, not to delete it.

⭐ **Sam corrected the alpha banner as FALSE.** It had said *"please don't cite
or share them outside the team"* — but COBI's figures are shared outward by
design, through Sierra and the CPL Fact Sheet. *"Maybe rather than saying 'don't
cite...' we should say something like, 'always doublecheck and revise outputs as
needed...'"* A banner that forbids what the product does daily teaches readers
to ignore the banner. It now asks the reader to verify, and names what COBI
answers from and how it is governed. Then, on the treatment: *"remove the
formatting around the text and shrink the font and make it unbold so it's just a
low-key part of the header"* — reversing his own 2026-08-18 bordered/italic/gold
treatment a step larger than everything else.

**Accessibility, measured not asserted** — see
[`public_pages_a11y_lessons`](public_pages_a11y_lessons.md) for the seven AA
failures this found in the masthead alone, three of them written the same day.

---

## 2026-09-09 — SkyTouch (S248): four kinds of token that cannot flip, and a fifth theme control

**PR [#1534](https://github.com/CPL-Initiative/cpl-project-tracker/pull/1534).**
Sam, mid-session, with three screenshots: *"the remaining COBI surfaces that are
still not responsive to dark mode … and there are many more."*

⭐ **THE REMAINDER WAS NEVER "A LONG TAIL OF RAW HEXES" — IT WAS FOUR SHAPES OF
TOKEN THAT CANNOT CHANGE VALUE BETWEEN THEMES, EACH READING AS CORRECT CODE.**
That is why three prior sessions of sweeping left so much: a raw `#ffffff` is
caught by grep and by review; `var(--surface-2, #eef3f9)` is caught by neither.
The four shapes, the role-count rule and the detection method are one KB note,
[`methodology-a-token-that-cannot-flip-is-a-surface-that-cannot-theme`](kb-notes/methodology-a-token-that-cannot-flip-is-a-surface-that-cannot-theme.md);
what belongs here is how the run went wrong and right.

⭐ **THE BIGGEST CAUSE WAS A TOKEN THAT DID NOT EXIST.** `--surface-1` /
`--surface-2` were referenced 26 times across seven files and defined nowhere,
so every site painted its hardcoded light fallback in **both** themes — **19 of
128** dark contrast findings from one missing declaration. Found by a
**structural scan**, not the sweep: collect every `--x:` definition across the
codebase, collect every `var(--x, …)` reference, subtract. That takes a second
and needs no browser.

⚠️ **DEFINING THEM IN LIGHT TOO WOULD HAVE BEEN A RESTYLE, NOT A FIX.** The 26
fallbacks are six different tints (`#eef3f9` · `#f4f7fb` · `#fdf8ec` · `#f5f5f5`
· `#fafbfc` · a translucent), so one light value repaints six tabs. Defining
them in the **dark blocks only** leaves every light pixel where it was — an
asymmetry that looks like an oversight and is the whole point, so it is
commented in place and pinned by a test that fails if someone "completes" it.

⭐ **COUNT A TOKEN'S USES BY ROLE BEFORE YOU DECIDE ANYTHING ABOUT IT.**
`--navy-primary` measured **551 INK vs 26 FILL** — flipping it was right, the
fills are collateral. `--seal-blue` measured **65 FILL vs 20 INK** — which is
exactly why this repo refuses to flip it. Same question, opposite answers, and
nothing but the count tells you which you are in. Guessing either would have
been defensible and wrong.

⚠️ **A FIFTH ANSWER TO "IS IT DARK", AND IT SURVIVED FOUR ROUNDS BECAUSE OF HOW
WE LOOKED.** `cip_crosswalk.js` kept its own button, its own `cipx_theme` key
and a 108-ground palette gated on its own **class** — using neither `data-theme`
nor `prefers-color-scheme`, the two spellings every previous scan grepped for.
**A search for known spellings cannot find an unknown one.** The durable fix is
not a better grep but a behavioral invariant: *no tab may persist a theme of its
own, whatever it calls it* — which is what the new guard asserts.

⚠️ **BOTH PAIRING GUARDS COULD NOT FIRE, AND THE FIX FOR THAT COULD NOT FIRE
EITHER.** They were single regexes requiring `color:` to sit immediately after
`background:`, in that order; every defect that actually shipped broke one of
those assumptions (`border-color:` in between, or the ink written first). Both
were green against four real defects. Rewritten as a declaration-block parser —
and then narrowing the match to the outermost `var()` returned a bare token name
while every regex matched on the `var(--` prefix, so both stopped firing again.
**Caught only by reverting each fix and watching the suite stay green.** Third
session running to find a check of this shape; the falsification pass is the
only thing that has ever caught one.

⚠️ **`git checkout <file>` DISCARDS AN UNCOMMITTED FIX — IT DOES NOT UNDO A
REVERT.** Falsifying a guard by `sed`-ing the fix out and restoring with
`git checkout` silently threw away three of this run's own edits, because they
had never been committed. Back up with `cp` and restore from the copy. The tell
was a guard "firing" on a file it had no business reading.

⚠️ **AND THE FALSIFICATION HARNESS ITSELF MISCOUNTED.** `stdout.count("\nFAIL")`
misses a `FAIL` on the first line, which is exactly where the Rule-4 check
prints. It reported a working guard as broken. Count with `grep -cE "^FAIL"`.

⭐ **THE CONTRAST SWEEP UNDER-REPORTS, AND THIS RUN PROVED IT.** Annual Report
showed **2** findings while both of its panes were white in Sam's screenshot —
that tab builds its content on demand, so the sweep sampled it empty. The sweep
finds what is wrong on screen and misses what is not drawn; the structural scan
finds what cannot be right and over-reports. **Run both**; fix what the sweep
names, and use the scan only to size what is left.

⭐ **VERIFY A SCREENSHOT AGAINST `main` BEFORE CHASING IT.** That same Annual
Report screenshot was **already fixed** — `.car-preview` took `--surface-opaque`
five commits earlier, and `git merge-base --is-ancestor` proved it in two
minutes. It was a cached asset. ⚠️ The sandbox cannot reach the Pages site (the
proxy returns 403), so the check is git, never the deployed URL.

⭐ **THE LIGHT BASELINE WAS MEASURED, NOT ASSUMED.** A `git worktree` at
`origin/main` with a symlinked `node_modules` gives a clean-tree sweep in two
minutes: **63 findings / 18 routes**, against 62 / 18 after forty-odd edits. The
lane had been claiming "light held at 18" from the route count alone, which is
far too coarse to carry that claim.

⚠️ **AND SAY WHICH SWEEP A NUMBER CAME FROM.** S245 published 120 dark findings
with Implementation Funding **excluded**; including it, this run started at
**128**. Without that sentence the next session cannot tell a regression from a
widened scope.

**Measured:** dark **128 → 87** contrast findings (−32%), **26 → 20** failing
routes; light **63 → 62**, 18 → 18 routes; `npm test` **321/321**. One suite
failed and was right to — `uc_kinship_gate` pinned the literal `color:#fff` on
the member-table band — so the assertion moved to the intent it was written for,
per the S245 precedent for a guard with no ruling behind it.

## 2026-09-10 — SkyTouch (S249): the rest of the phantoms, and a fix whose own measurement said nothing

**PR #1542** (continued). Three findings, and the second is the one that changes
how this lane should be worked.

### 1 · The remaining 21 phantom color tokens

S248 cleared `--surface-1`/`--surface-2`/`--gold-soft` and left 25 more measured
but unfixed. 21 of them are now defined in the dark blocks only, covering 62
uses across `cpl_pathways`, `map_users`, `team_phrases`, `unified_courses`,
`gr_priorities`, `map_team_queue`, `credential_reference`, `annual_report`,
`mission_control`, `raci`, `admin`, `sierra_training`, `reviewer_signin` and
`governance`.

Every value is an **alias**, never a new hex — inks to `--hunter` / `--crimson`
/ `--mustard-text` / `--text-muted`, grounds to `--surface-subtle` /
`--surface-muted` / `--surface-opaque` / `--gold-soft`, borders to `--border`.
The role a token plays is then stated by the token it points at, which is the
property that survives a palette change. All 12 new dark pairs computed with
`prototype/check_contrast.py`: worst 4.93:1 against AA 4.5.

⚠️ **The entry condition is "every use carries a fallback."** `--brand` (14
uses), `--link` (6) and `--text` (4) were held out: they have uses written
`var(--brand)` with no fallback, which are invalid at computed-value time and
resolve to nothing in **both** themes today — `college_briefing.js`'s
`.cb-bfrac>i` progress bar is `transparent` and its `.cb-lead`/`.cb-next`
accent borders do not draw. A dark-only definition there would paint something
light does not have. It is a both-themes bug whose fix changes light, so it went
to Sam rather than into the sweep.

### 2 · ⭐ The sweep measured nothing, and that is the finding

The fix moved `npm run a11y cobi-dark` **66 → 67**. Measured both ways on the
same tree with `git stash`, not inferred — and the diff of the two finding lists
is **empty in one direction**. Not one of the 62 phantom uses was ever being
sampled, so none could be reported fixed. (The single extra line is
`map_data_quality`'s primary button, which the earlier run had not sampled; it
is a pre-existing fixed-ink defect and is now fixed.)

`.cplccr` chips, `.cplmem` cards, `.mtq` items, `.tphx` cards and `.grx` boxes
are all built on demand. **So a finding count cannot be the acceptance test for
a token-layer fix.** Prove the token layer directly instead: load both themes
and read each token off `getComputedStyle(document.documentElement)`. 21/21
resolved to the intended value in dark and were unset in light — which is also
a stronger proof that no light pixel moved than the sweep can give. The light
sweep merely agreed: 63 → 63, byte-identical lists.

⚠️ **Falsify the probe too.** Its first version could not fail — it compared the
light value against `""` after an `|| "(unset)"` coalesce, so all 21 read BAD
while the data underneath was perfect. That is the third check this lane has
produced that could not fire.

### 3 · Three CI failures, none of them this branch's

- **`tests/discipline_edge_fill_test.py` was red on `main` itself.** Its live-
  payload check asserted `filled >= blank_before * 0.5` — yield — and S242 had
  wired the fill into the generator, so the committed payload now arrives
  already at the fixed point and yield goes to zero **on success**. Reproduced
  on a clean worktree at `9ba2551`.
- ⚠️ **It went red with no CI run reporting it.** `js-tests.yml` runs on push to
  `main`, but a push made with `GITHUB_TOKEN` does not trigger workflows, so the
  cron's commits never test themselves. `main`'s last js-tests run was an
  **ancestor** of the commit that broke it. Same mechanism as the four
  `background:#fff` form controls earlier in this session.
- **Another session fixed the same test from the other side** (#1541) while this
  branch was working. Both fixes are kept, and the reason is measured rather than
  polite — see the KB note below.
- ⭐ **#1541 also shipped `tests/kpi_history_no_gaps_test.py` with no runner.**
  Named in no workflow, no script and no `package.json`, and `tests/run.js`
  auto-discovers `tests/*.test.js` only, so a `*_test.py` runs nowhere unless a
  step names it. Rule 3's guard had been reporting nothing since it landed. Now
  wired into `js-tests.yml` beside the other 40 python steps.

### Carried forward

`--text-faint` on Implementation Funding, the raw dark inks the sweep names, the
raw light grounds under them, printing while in dark mode, and the 24
unresolved `var(--brand)`/`var(--link)`/`var(--text)` declarations — the last
one needs Sam because it changes light.

### S249, second pass — fixing what the sweep NAMES, and the contrast with the first

The same session, an hour later. The first pass fixed what reading the code
said was wrong and moved the sweep by one finding. The second fixed what the
sweep itself named and moved it **67 → 38 dark, 63 → 58 light, zero
regressions**. Both passes were correct; only one of them was measurable, and
the difference is worth remembering when planning the next one.

**⭐ A fifth "cannot flip" shape, and it was the biggest single color pair.**
`rgba(255,255,255,.5)` as a fill is a **light-only construct**: over the night
ground it composites to a mid grey (`#8A8A8A`, `#8F8F8E` — measured, not
computed) that fights every themed ink laid on it. Seven findings from three
declarations: `.uc-badge`, `.cs-badge`, `.cr-chip`.

⚠️ **The recipe was deliberate, and the repo had already said so.** It is First
Light spec v1.6's "glass-quiet chip", pinned by `tests/retheme_tokens.test.js`
— which is how the conflict surfaced: `npm test` went red on a test whose name
explained the design decision I had just overwritten. So it got a **dark
branch, not a removal**: the light value moved into the fallback slot of
`var(--glass-quiet, rgba(255,255,255,.5))`, with `--glass-quiet: #262624`
defined dark-only. Light renders byte-identically, every themed ink clears AA
(worst `--hunter` at 5.65:1), and the recipe's own `--border-strong` keeps the
chip boundary from being carried by color alone.

**98 raw slate inks swept.** `#374151`/`#3A3A36`/`#4B5563` → `--text-body`;
`#5A6478`/`#64748B`/`#94A3B8` → `--text-muted`. Each mapped to the token whose
LIGHT value is equal or darker, so light cannot regress — except that
`#64748B` (4.25:1) and `#94A3B8` (2.29:1) were **already failing AA in light**,
so those darkened on purpose and fixed five light findings too.

### ⚠️ Three regressions, and the check that let them through

The sweep caused three, all the same fault. I had checked every rule for a
light background **of its own** and found none on the sites I swept. But **a
rule's own `background` is not its ground — the ground is the composited
ancestor chain**:

- `.cr-summary` inherits a `--gold-accent` band (composite `#CFCBB2`)
- `.cr-sort-indicator` sits inside a `--seal-blue` table header (`#002F6D`)

Both fills are **deliberately not redefined dark**, so flipping the ink to a
token that does flip is exactly wrong. `.cr-sort-indicator`'s original
`#94A3B8` was *correct* at 5.03:1 on the navy; sweeping it to `--text-muted`
landed at **1.92:1 in light**. `--on-mustard` already existed for the gold
case; the seal-blue equivalent did not, so `--on-seal-blue-muted: #94A3B8` is
now declared once in the base `:root` beside it.

The third was two JS variables — `const nc = row.tier === 'Leading' ?
'#1C1C1A' : '#3A3A36'` — which a `color:` regex cannot see. A painted color
does not have to be written next to the word `color`.

**What caught all three: re-measuring BOTH themes and diffing the finding
lists.** Not the tests, which stayed green. The diff named each one with its
selector and its ratio.

### ⭐ The most consequential find: a sanitizer that blinded every guard

A new guard reported that `.cs-badge` had no background rule. The rule was
plainly there in the file. The guard was right; its input was wrong:

```js
const stripComments = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "")
                              .replace(/^\s*(\/\/|#).*$/gm, "");
```

`#` starts a comment in Python and an **ID selector** in CSS. Applied to
`index.html`, that helper deleted **942 lines** before any scanner saw them —
329 CSS rules beginning with an ID selector, **179 carrying a `color:`
declaration**. Every raw-hex ink guard in `tests/cpl_theme.test.js`, including
the ones written earlier the same day, had been scanning a stylesheet with most
of its color declarations already removed.

Split into `stripComments` (JS/CSS) and `stripPyComments` (adds `#`, used only
for `excel_to_dashboard.py`). Proven both ways: with the old helper the injected
defect is invisible; with the new one the guard fires.

⚠️ **A sanitizer is a check's blind spot and it is invisible in the check's own
source.** Falsify through the whole pipeline, from the file on disk, and put the
defect where real ones live — a defect injected into a string literal inside the
test would have passed and proved nothing. And print the count once when you
write a sanitizer: *how many lines does this blank?* would have caught it at any
point in the months it was live.

## Moved from the cobi-dark-mode lane (S469, 2026-10-24)

The lane passed its 20 KB budget; this settled section moved verbatim.

### ✅ RULED AND LANDED (Sam, open-asks sheet items 11-13, 2026-09-22)

All three changed the LIGHT theme, which is why none had been swept.

1. **`--surface-1`/`--surface-2` carry light values now** — aliases of
   `--surface-subtle`/`--surface-muted`, whose dark values they were already
   byte-identical to. Dark-only had left twelve hand-picked tints behind
   fallbacks (`#eef3f9`, `#f4f7fb`, `#fafcff`, `#F6F2FD`, `#fdf8ec` …), cool
   blues on a warm ground. Every ink clears AA on both (worst 5.56:1).
   ⚠️ **`--gold-soft` sat in the same assertion and STAYS dark-only** — item 11
   named the two surface tokens, and sweeping the gold ground in beside them is
   how a ruling grows past what was asked.
2. **The Implementation Funding `--text-faint` sites moved to `--text-muted`** —
   19 of them. ⚠️ **It was never a dark-mode bug.** Measured against the real
   grounds, `--text-faint` fails AA in BOTH themes (3.24:1 light on `--paper`,
   4.23:1 dark) while `--text-muted` passes everywhere (6.02–7.91:1). This lane
   recorded it as a dark finding only because that is where the a11y pass ran.
   ⚠️ **34 sites carry the same defect on 7 other tabs** — `cpl_memory` 12,
   `contracts` 9, `map_data_quality` 5, `cpl_todos` 3, `cr_reference` 2,
   `cpl_news` 2, `cpl_pathways` 1. Not ruled on, not touched.
3. **The 24 phantom-token declarations point at real roles** —
   `var(--brand,var(--cobalt))`, `--link` → `--accent-link`, `--text` →
   `--text-strong`. Exactly 24, matching this lane's own count.

Guard: `tests/phantom_token_repair.test.js` (6 checks) + `cpl_theme` 66.
⚠️ **`cpl_theme` had asserted the OPPOSITE of item 1**, and its comment said
why: *"Defining them light too would repaint six tabs; that is Sam's call, not a
tidy-up."* A guard parked awaiting a ruling. It stopped the unilateral change it
was written to stop, and the ruling released it.

## Moved from the cobi-dark-mode lane (S881, eighteenth checkpoint, January 1, 2027)

Two items of *Named, measured, and deliberately NOT fixed*, as they stood. Sam ruled on both on September 22, 2026, and both landed (the lane, *Ruled and landed*).

- **`--text-faint` (#7A7A74, 3.87:1) carrying essential text on Implementation
  Funding** — 6 findings, ~12 sites (`cplfund-src`, `-card-note`, `-goal-cite`,
  `-foot`, `-repnote`, `-saving`). S245 did this pass everywhere else; the tab
  was excluded because Sam was working it. **`--text-muted` is the fix** (6.9:1);
  it changes light too, on his tab, so it is his call.
- ⭐ **`--brand` · `--link` · `--text` — 24 declarations that resolve to
  NOTHING, in both themes (found S249).** `college_briefing.js` writes
  `background:var(--brand)` and `border-left:4px solid var(--brand)` with no
  fallback and no definition anywhere, so the whole declaration is invalid and
  the property falls back to its initial value: the `.cb-bfrac>i` progress bar
  is transparent and the `.cb-lead`/`.cb-next` accent borders do not draw. This
  is **not** a theming defect and the dark-only rule does not apply to it —
  fixing it changes what LIGHT looks like, so it is Sam's call, same as
  `--text-faint` below. Sizes: `--brand` 14 · `--link` 6 · `--text` 4.

## S881 (2027-01-02): every blue word turned white in dark ([#6224](https://github.com/CPL-Initiative/cpl-project-tracker/pull/6224), [#6225](https://github.com/CPL-Initiative/cpl-project-tracker/pull/6225))

- **A contrast check cannot see a ruling about a color.** Sam asked for white words in dark mode. The old light blue, `#7DA1D4`,
  scores 6.9:1 on the dark paper, so no check had ever named it. A finder that reads the color each word is painted in counted
  16,303 blue words in 274 of 287 views. It stays in the sweep: `npm run a11y -- --dark` fails on a blue word.
- **One color did two jobs.** `--cobalt` was both the word and its edge, ring or bar, so a swap of its value would have taken the
  edges too. The word got a name of its own, `--link-text`, and a test fails where an edge turns white with its word. Five had.
- **Proof that light stays the same is a measurement.** The color, size and weight of 9.1 million elements in 517 views matched
  `main`'s before the change went in.
- **The daily run writes colors as well.** `excel_to_dashboard.py` and the College Activity card's template name the new role, or
  the next build would have brought the old color back.
