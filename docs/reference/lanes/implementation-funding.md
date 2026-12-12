---
title: "Implementation Funding tab / the $35M model — lane state"
created: 2026-08-28
updated: 2026-12-11
tags: [reference, roadmap-lane]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# Implementation Funding tab / the $35M model

> **Always-current lane state, not an archive** (compacted through 2026-10-27; narratives live in the [lessons](../../cpl_funding_lessons.md), which hold each dated section this file cites).

**What this lane is:** The four priorities, their shares and factors, what each counts toward, and the college-by-college allocation.

## Status

✅ **Built and live (S265 to S613):** the render that remembers its priorities, every Eligibility word editable, CCSF and College of the Desert back in their matches, the college dashboard rounds 8 and 9, the introduction video, the tab's layout, the one public explainer, the memo in the CO's format, the FAQ and its groups, and the CSM team's fixes before the Summit. Moved verbatim to `docs/cpl_funding_lessons.md`, *Moved from the lane (S667 checkpoint)*.

**LIVE (S791, 2026-12-10): the funding window's first four pieces (#4510, #4513); S792 holds the fifth open.**
- **P1 (#4539):** the mode-of-learning channel counts only Credit By Exam, Industry Certification and Portfolio Review (`NC_MODE_QUALIFYING_TYPES`; `cpl_funding_nc_counts()` returns `cpl_type`, migration applied); title, CDCP-twin, attested and crosswalk matches count whatever the type. The statewide line reads *Counted toward targets: x of y*, each institution capped at its own target. **Check after the next daily run:** Desert 3, Cuesta 4, Woodland 0; $704,732, 37.23%; and look for a mixed-type exhibit (COBIx note 3 on #4539).
- **P2 table (#4536, applied by #4538):** `cpl_funding_nc_transition`, written from the public page with no login (INSERT under `cnt_insert_self`, no anon UPDATE or DELETE), the window Dec 1, 2026 to June 30, 2028 in `cpl_funding_nc_transition_window()`; the team phrase opens `cpl_funding_nc_transition_review()` (Sam, S791: *"phrase whould open it too"*). DR-09. Proof `tests/cpl_funding_nc_transition_sql_proof.py`.
- **Text audience (#4537):** each editor on the tab says *Shows on the public page* or *Internal only*; Sam's FAQ edits had gone into the tab's own copy.
- **The one text update (#4540, applied 2026-12-10 22:44Z, receipt `applied_2026-12-10T22-44-10Z.json`):** 48 FAQ questions in 8 groups, Sam's confirmation sentence (1:53 PM PT: *"A Chancellor's Office reviewer checks each confirmation and will email you. It shows as complete on the dashboard once approved."*), the deadline June 30, 2028, `x_req_note`'s window wording. Rollback: the same workflow in mode `rollback`. The public Introduction stays hidden (`secHidden.intro`).
- **#4552 (#4510 PR 3, open; COBIx No blockers on `f943276b`):** the P2 builder, form and card; new P2 pieces are gated on the published measure `nc_transition` (Sam, 5:11 PM PT Dec 10, via COBIx). It needs `SUPABASE_SERVICE_KEY` in the builder workflow, else the measure reads TBA. The early wording moved to PR 4: the patch is [`funding_patches/4510-pr4-wording.patch`](funding_patches/4510-pr4-wording.patch) (`cpl_funding.js`: the noncredit outcomes read *a completed noncredit to credit CPL transition-support commitment*). **NEXT:** #4552 merges once #4561 greens `main`; PR 4 (the config receipt, plan dir `2026-12-10-2`, plus that wording) lands close behind; then a follow-up `.apply` PR for `kb/migrations/2026-12-10_s792_funding_nc_transition_pin_requested_at.sql`, after #4559 clears `.apply`. #4513 PR 3 (the aliases) and PR 5; COBIx's after screenshots on #4513. **Sam's open question:** does `funding-model/memo/` redirect to the ESS 26-75 PDF or carry noindex?

**The noncredit exhibit count reads MAP's mode of learning, from a table refreshed nightly (Sam, in session 2026-11-12; Malone's finding; #3185):** `chatbox/sync_chatbox_exhibits.py` rebuilds `chatbox_exhibits` in the daily build from `View_ArticulatedMAPExhibits` with `learning_mode`, and `cpl_funding_nc_counts()` counts mode N as channel 5. Open: 289 Las Positas noncredit courses carry a blank funding category in `chatbox_college_courses`, which understates `nc_cdcp`; unmeasured statewide. The paragraph as it stood: `docs/cpl_funding_lessons_archive_4.md`, *Moved from the lane (S679 checkpoint)*.

**The Noncredit CPL Lead in MAP stands in for the whole noncredit attestation (Sam, 2026-11-09 and 11-10):** the exact landing-page title, or since 2026-11-25 the College Contacts report's lead, answers `map_coordinator_summary().has_nc_cpl_lead`; no form. Guard `tests/cpl_funding_nc_lead_in_map.test.js`. The paragraph as it stood: [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S792 checkpoint)*.

✅ **Refresh everything, the published scenario on every visit, and My CPL Funding (Sam, 2026-09-30):** moved verbatim to [`cpl_funding_lessons.md`](../../cpl_funding_lessons.md), *Moved from the lane (S480)*. ⭐ **No "funding model" in college-facing text** (card 14); ⭐ **"through apportionment" is for the seed grant only.**

**The coordinator condition's second way (Sam, 2026-11-09):** coordinator plus CPL Assistant Email in MAP meets it (`has_cpl_assistant`); the 2026-11-24 ruling below makes the email required. Guard `tests/cpl_funding_first_condition.test.js` 5a to 5d. The paragraph as it stood: [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S792 checkpoint)*.

⭐ **Scenario 4 is published** (Sam, on the tab, 2026-10-23 22:06Z): the paragraph as it stood, `docs/cpl_funding_lessons.md`, *Moved from the lane (S667 checkpoint)*.

✅ **Sam's phone asks of 2026-10-29 (S518, #2558):** lessons, *Moved from the lane (S530)*.

⛔ **NEVER PIN A FIGURE THE DAILY CRON REGENERATES** (it turned `main` red on 2026-09-16), **nor its absence** (#1666). Derive every expectation from the artifact, keyed to a measure, the rival asserted absent. ⚠️ **A mutation that changes nothing proves nothing.** [note](../../kb-notes/methodology-a-test-that-pins-a-generated-figure-fails-on-a-data-refresh.md)

**An address without github.io is Sam's, with Malone (Sheet 146 card 1, 2026-10-30, "later": *"No need to ask about this anymore. I will work on it with Malone later"*):** no card asks it again; the options (a map.rccd.edu forwarding address, or a custom domain) and Sheet 140's other three cards: lessons, *Moved from the lane (S520)*.

⏳ **The memo's opening waits on Sam's paste (Sheet 129 card 1; `cpl_memory` `sam-sheet-129-rulings-2026-10-26`).**
The memo's opening follows the explainer's Overview (`x_lede`) until `memo_lead` is saved, so the Word export printed two
passages twice. He chose the proposed opening (`MEMO_LEAD_PROPOSED_128` in
`CPLBrain/decision-sheets/_build_open_asks_decision_sheet.py`) and pastes it under *Edit the memo's text* (curator text,
never SQL). Read S503 (10-27): *This page* is back in the Overview (18:16Z 10-26); `memo_lead` is unsaved.
Still open beside it: his text says 115 credit colleges and three noncredit campuses where the memo's Funding Overview
says 116 and 2, and a Priority 3 strategy still ends in *studentsr*.

✅ **The My College view and the one public page (Sam, 2026-10-15):** lessons, *Moved from the lane (S491)*.

⭐ **THE EXPLAINER READS THE MODEL, NOT COPIES OF IT (S265):** the card sentence is the config's `description`; the requirements and the deadline come from `_requirements()`; each priority's target, FTES reimbursement rate and progress and each condition's count from `_publicProgress()` (#1809). ⚠️ **The two vocabulary guards cannot see it**: `funding_model_page.test.js` scans its prose. ⚠️ **Its print stylesheet is the PDF's design**: never hide `.cplfund-caret`.

✅ **THE MEASURES.** Credit: `pe` · `pa` · `p3` units. Access: `ppe`/`ppa` (+`_u`) among portal-origin students, disjoint from `pe`/`pa`, until CollegeID2 lands. Completion with Counseling: `pac`/`pac_u`, serving **(B) alone** (Sam, 2026-09-22); ⭐ **the counselor step is a policy attestation, never a technical guarantee** (Sam, 2026-09-01). Transcribed + Counselor: `ptc`/`ptc_u`. Career: `ca_u` / `nc_ca_u` (`origin: "co"`), imported by the CO; `srcByCo()` keeps every surface from saying "MAP" about them. ⚠️ `srcDelivered()` reads an undelivered key as **$0, never a cap**: pinning a priority to an undelivered measure strands its share. ⭐ **MAP partner agencies are outside the model** (Sam, 2026-09-24; the builder skips `entity_kind: "partner"`).

✅ **COUNTS MASK UNDER 10; UNITS CARRY THE FUNDING; PUBLIC DOLLARS COARSEN** (Sam, 2026-09-03; [the ADR](../../kb-notes/adr-funding-counts-mask-under-10-units-carry-the-money.md)). Per-college unit sums are never masked; a lone masked college gets a complementary mask; dollars exact on every page since Sam's ruling of 2026-11-24 (below).

**Durable rulings:** ⭐ **SUNSHINE RULE (Sam, 2026-09-01)**: outward materials carry the model's SHAPE only (no dollar figures, weights, institution counts or the explainer link) until he confirms with CO leadership. **FUNDED and MEASURED are two axes**; a priority's goal derives from its MEASURE's milestone, never its title. Unearned funds anchor to §78093.2(d)(1). **N3 a:** Calbright's 1,000-FTES stand-in never publishes or disburses. Curating requires a magic-link reviewer; shares, factors, titles, pins and text are curator edits through the tab, never SQL. The explainer video frames the institution table, never blurs (Sam, 2026-09-12).

✅ **THE VOCABULARY RULES LIVE IN `CLAUDE.md` (Naming & terminology), NOT HERE.** Guards, one per file because a rendered-text ban covers only the branches a fixture paints: `cpl_funding_calm` (the DOM), `cpl_funding_earn_retired` (the source), `college_briefing_earn_retired` (the briefing), `funding_model_page.test.js` (the explainer).

⭐ **THE OUTCOME SECTION IS ONE FLAT CARD FAMILY** (Sam, 2026-09-14; PR #1574). Each card carries key, name, citation, the statute's sentence and a picker, with the measure-derived goal as DEFAULT. ⚠️ **Clearing stores the sentinel `"derived"`, never a deleted key** (a deleted key lets a SHARED value resurface). Every card renders always; the **totals row** names every statutory goal, served or not. The reported cards' Serves boxes (S480): lessons, *Moved from the lane (S507)*. ⭐ **The project allocation SPLITS across (C)/(D)**, fixing a double claim — [note](../../kb-notes/methodology-a-figure-tagged-to-two-owners-is-claimed-twice.md). Guard: `cpl_funding_outcome_cards.test.js` (77).

⭐ **THE COLLEGE DASHBOARD** (Sam, 2026-10-25): Institution · Max Funds (`total`) · Curr Funds (`current_total`); the CR/NC split waits in the Columns menu (store `cplfund_cols_v3`), the CSV keeps it. The Base/Cap chip hangs left of the amount; the Confirm word (`participationDeadline()`, the ONE Confirm control) sits at the Institution cell's right edge. Fixed layout on `.cplfund-coltable` ONLY, `min-width` from `COL_MIN_PX`. ⭐ **Curr cells read `cellFig()`'s RELEASED figure via `earnedMoney()`**; held funding shows only in the CSV (Sam: *"colleges need to meet all 3 baselines to receive any funding"*). ⭐ **The drill-in opens on Minimum Conditions** (`baselineStatusHtml()`); a reviewer sees the attester and **Reject**, then the Report word: the Reporting box folds behind it, naming the nearest report deadline not met (`nextReportDue`, the timeline's report milestones).

⭐ **The drill-in's priorities are rows of the table** (`prioSubRowsHtml`, college and statewide, one cell per column): the paragraph as it stood, `docs/cpl_funding_lessons.md`, *Moved from the lane (S667 checkpoint)*.

⭐ **P1 (ACCESS) MEASURES `pa_u`, EVERY APPLIED UNIT (Sam, 2026-09-30, his save 13:41Z),** Needs Action credit included (sheet 11 card 1: "keep"; `pa_u` exceeds its student view's plan units by the Needs Action share, [map-custom-reports](map-custom-reports.md)). ⚠️ `pa_u` leaves out portal-origin students (`ppa_u`, disjoint). ⭐ Do not build a combined ORIGIN+counselor source (Sam split them 2026-09-15).

⚠️ **THE CONFIG PATH IS NOT `config->'priorities'`:** `config -> projects -> <project> -> scenarios -> <scenario> -> yearPriorities -> <year> -> <slot>` (`jsonb_each`).

⭐ **GOAL (C) IS MEASURED BY THE CO FROM EDD WAGE DATA (Sam, 2026-09-22).** Career attainment (`ca_u`) derives (C) and qualifies nothing until the first import. Receiver: `funding/career_attainment_import.json` ([format](../../kb-notes/reference-career-attainment-import.md)) → `read_career_attainment()`; units only, an unmasked count under 10 stops the import (`tests/funding_career_import_test.py`). **CO research sends the first file.**

✅ **My Institution is hidden and its code kept (Sam, 2026-10-27; S502):** lessons, *Moved from the lane (S506)*; switch `oneViewOn()`, guard `cpl_funding_my_institution_hidden`.

✅ **My College's funding lives here (Sam, 2026-10-21), and the public page forgets the chosen institution on reload (Sheet 111 card 2):** lessons, *Moved from the lane (S506)*.

**The sender's own title when the form's title is Other (S623):** `attestor_title_text`, read through `cpl_funding_sender_titles()`; guards `tests/cpl_funding_nc_attestation.test.js` T1 to T4. The paragraph as it stood: [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S792 checkpoint)*.

**NEXT (credit lane):** ⭐ **"FTES reimbursement rate", never price (Sam, 2026-10-02)**; `cpl_funding_calm` bans it. ⓪a Still Sam's in the tab: card 11's two measure texts (Access *Applied CPL units (FTES) in MAP*; Completion *Transcribed CPL units (FTES) for students with the Counselor step checked in MAP*) and moving the six carried strategies to Completion in Year 1. Confirmation deadline **Dec 31, 2026** in Scenario 4 (`participationDeadline`; Scenario 3 kept Dec 30). ⓪e **ONE REQUEST TO PEDRO** (Sam waits for Pedro, 2026-09-27; no session drafts it): Origin / CollegeID2, **completions** and a **per-CPL-type unit portion**. ⚠️ **That third ask is why the builder refuses per-type unit sums**: a source row carries the STUDENT's total credits. ① **The `ppa` cutover** the day CollegeID2 lands. ② Sweep the college briefing's display names (college-district-identity).

⭐ **The noncredit lane as Sam ruled it (Open Asks Sheets 113 and 114, 2026-10-22; verbatim in `cpl_memory` `sam-sheet-113-rulings-2026-10-22`, `sam-sheet-114-rulings-2026-10-22`).** Conditions gate the noncredit share: a **Noncredit CPL Lead** named and published on the college's one landing page, attested each year in COBI until MAP carries the role (the strike-team condition retired 2026-10-25: Sam struck it, his first condition now reading *"CPL Coordinator and Noncredit CPL Lead assigned … and meeting regularly"*; `ncTeamShown()` off unless a layer restores it). Two funded outcomes split it 50/50: NC-1 exhibits built or adopted for the program's learning, the greater of 2 and 5% of its CDCP noncredit courses, capped at 10, counted through five channels (MAP lists the exhibit's mode of learning as Noncredit, the noncredit-titled exhibit, a target course mirroring a noncredit course, a credential the program's courses name, the strike team's attested list; a standalone counts at its district's credit colleges); NC-2 a noncredit CPL portfolio-development course chaptered in a CDCP program by the end of Year 1 and offered with enrollment attested in Year 2. The count of former noncredit students awarded CPL rides the annual attestation as a reported figure; the CCCID path is held (*"We’ll take this one as a long term integration request with CCCApply."*). No small-program threshold.

✅ **Scenario 4 (built S449, 2026-10-22) and the public requests' MAP team review (S502):** verbatim in `docs/cpl_funding_lessons.md`, *Moved from the lane (S519)*; guards `cpl_funding_nc_outcomes`, `cpl_funding_nc_attestation`.

**DECIDED (Sam, 2026-11-24): the first condition requires the CPL Assistant Email**, the address that makes a landing page's Request CPL button work (rows `f-cpl-assistant-email-enables-request-cpl-2026-11-24`, `d-first-condition-requires-cpl-assistant-email-2026-11-24`). **NEXT, not built (read S792):** `coordPartMissing` in `cpl_funding.js` still takes the 2026-11-09 second way; return a missing part `assistant` when `has_cpl_assistant` is not true, with words for the pie, the details row and How to meet it, update `tests/cpl_funding_first_condition.test.js`, and ship once the team confirms Coalinga, Lake Tahoe and West Valley carry the email (or name on the PR which still lack it). The paragraph as it stood, with the 2026-11-25 Noncredit CPL Lead from the College Contacts report: [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S792 checkpoint)*.

**DECIDED: public dollars are exact (Sam, 2026-11-24):** whole dollars on every page and in the CSV, the count mask under 10 kept; guards `cpl_funding_public_dollars`, `cpl_funding_public_dollars_at_cap`. The paragraph as it stood: [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S792 checkpoint 2)*.
**Simple View on the public funding page, whole dollars at the source, and the team's changes to the public page (Sam, 2026-11-24 and 25; live since 2026-11-25):** guards `cpl_funding_simple_view`, `cpl_funding_whole_dollars`, `funding_college_bar`, `funding_maximize_bar`. NEXT, offered and not asked for: the institution table on a phone (a 739px table in a 356px screen scrolls sideways; a second line under the name for the dollars). The four paragraphs as they stood: [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S792 checkpoint)*.

**Email-first forms and *Awaiting CPL Initiative Confirmation* (S506); a row's submitted word with a reviewer's Accept (Sam, 2026-10-30; S530):** lessons *S506*, *S530*; guards `cpl_funding_optin` G1–G6 and R1–R3, `cpl_funding_nc_attestation` C1b–C1d and D0r–D0t; a district's own domain lives in `cpl_funding_district_domains`. **Sam chose Microsoft 365 for Accept's email (Sheet 146 card 3, *m365*):** COBI sends as map@rccd.edu once RCCD IT grants the one mailbox; the request is drafted for him (lessons S530). NEXT: map the sender in `kb/governance_surface_map.json`, then build it.

✅ **Follow up, Nudge, and who sent it (Sam, 2026-10-31):** reviewer-only words on the funding tab; guards `tests/cpl_funding_nudge.test.js`. NEXT: COBI sends the Nudge as map@rccd.edu with a send log and a 14-day skip, after Governance maps the sender. The three paragraphs as they stood: [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S792 checkpoint)*.

✅ **The attestation form in Sam's words (#2476):** lessons, *Moved from the lane (S494)*; `NC_LEAD_TYPES` matches `cna_lead_chk`.

✅ **COBI's Share menu opens the public page (Sam, 2026-10-29, S520, #2565):** *CPL Funding* (`data-nav-link="public-funding"`, `funding-model/`), after the Public Library; his words: lessons, *S520*. Guard `tests/share_public_funding.test.js`.

✅ **THE PUBLIC PAGE'S HEADER (Sam, 2026-10-26, #2478).** Its links and their order: lessons, *Moved from the lane (S507)*; the version's place: lessons, *Moved from the lane (S506)*. **Edit this page shows only inside COBI's Public page view** (`edit_page.js`: `window.self !== window.top`), never at the public address. Step 1 names the chosen view in words (Sheet 133 card 2).

⭐ **WCAG 2.2 AA (the Summit sweep, 10-30):** keep `funding-model-mycpl` in every sweep, the one target that opens My Institution; the rest moved verbatim to lessons, *Moved from the lane (SkyCloudberry)*.

✅ **How NC-2 is counted (Sam, Open Asks Sheet 125 card 1, 2026-10-24: *name-then-attest*):** lessons, *Moved from the lane (S503)*.

**Sam's funding page rulings, approved as a mock (S795, 2026-12-11; [mock](https://claude.ai/artifact/9icZMqEhTYx7vZZpbedMqz), source `CPLBrain/decision-sheets/20261211_funding_nc_lead_and_p2_attestation_mock.html`).** (1) The Noncredit Lead needs no attestation: the row reads *Noncredit Lead not yet on file*, with *Noncredit CPL Lead: none listed in MAP* (or the lead's name) on the line under it, as the CPL Coordinator shows. (2) The noncredit attestation process now serves Priority 2: the link reads *Attest for Priority 2*; the form's email step is unchanged; its second step, headed *Priority 2 Attestation*, asks the college to confirm commitment of noncredit to credit CPL transition support completed within the funding period, such as: develop a noncredit CPL course to include CPL exploration and/or CPL documentation to transition students to for-credit pathways or from credit to noncredit certificate programs; adopt a college and career exploration counseling course to include CPL exploration and/or CPL documentation; designate a noncredit counselor or noncredit transition staff member to work directly with the CPL Lead to develop and/or facilitate CPL petitions and requests. A text area asks *Please describe how the college has advanced its efforts to create new opportunities through noncredit and credit CPL.* (3) Each minimum condition and noncredit item sits in a thin gray bordered box; no tan fill or gold bar. **NEXT:** build it on the public funding page; that PR waits on Sam (funding shown to colleges).
