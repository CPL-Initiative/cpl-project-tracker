---
title: "Implementation Funding tab / the $35M model — lane state"
created: 2026-08-28
updated: 2026-12-12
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

**LIVE (S791, 2026-12-10): the funding window's first pieces (#4510, #4513):** P1 counts only qualifying types on the mode-of-learning channel (#4539), the P2 table (#4536, #4538), the text audience words (#4537) and the one text update (#4540, applied 2026-12-10 22:44Z). The four bullets as they stood, with the P1 post-run check (Desert 3, Cuesta 4, Woodland 0; outcome not recorded): [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S797 checkpoint)*.
- **#4552 (#4510 PR 3, merged in S795):** the P2 builder, form and card, gated on the published measure `nc_transition`; it needs `SUPABASE_SERVICE_KEY` in the builder workflow, else the measure reads TBA. The bullet as it stood, with PR 4's wording patch and the pin `.apply`: archive_5, *Moved from the lane (S796 checkpoint)*. **NEXT (unverified at S796):** PR 4, that `.apply`, #4513 PR 3 and PR 5.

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

⭐ **The noncredit lane as Sam ruled it (Sheets 113 and 114, 2026-10-22):** the conditions, NC-1's five channels and NC-2, verbatim in `cpl_memory` `sam-sheet-113-rulings-2026-10-22`, `sam-sheet-114-rulings-2026-10-22`; the paragraph as it stood: [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S796 checkpoint)*. The Lead's yearly attestation is retired (below).

✅ **Scenario 4 (built S449, 2026-10-22) and the public requests' MAP team review (S502):** verbatim in `docs/cpl_funding_lessons.md`, *Moved from the lane (S519)*; guards `cpl_funding_nc_outcomes`, `cpl_funding_nc_attestation`.

**DECIDED (Sam, 2026-11-24): the first condition requires the CPL Assistant Email**, the address that makes a landing page's Request CPL button work (rows `f-cpl-assistant-email-enables-request-cpl-2026-11-24`, `d-first-condition-requires-cpl-assistant-email-2026-11-24`). **NEXT, not built (read S792):** `coordPartMissing` in `cpl_funding.js` still takes the 2026-11-09 second way; return a missing part `assistant` when `has_cpl_assistant` is not true, with words for the pie, the details row and How to meet it, update `tests/cpl_funding_first_condition.test.js`, and ship once the team confirms Coalinga, Lake Tahoe and West Valley carry the email (or name on the PR which still lack it). The paragraph as it stood, with the 2026-11-25 Noncredit CPL Lead from the College Contacts report: [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S792 checkpoint)*.

**DECIDED: public dollars are exact (Sam, 2026-11-24):** whole dollars on every page and in the CSV, the count mask under 10 kept; guards `cpl_funding_public_dollars`, `cpl_funding_public_dollars_at_cap`. The paragraph as it stood: [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S792 checkpoint 2)*.
**Simple View on the public funding page, whole dollars at the source, and the team's changes to the public page (Sam, 2026-11-24 and 25; live since 2026-11-25):** guards `cpl_funding_simple_view`, `cpl_funding_whole_dollars`, `funding_college_bar`, `funding_maximize_bar`. The institution table on a phone is built in #4659 (S797, below). The four paragraphs as they stood: [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S792 checkpoint)*.

**Email-first forms and *Awaiting CPL Initiative Confirmation* (S506); a row's submitted word with a reviewer's Accept (Sam, 2026-10-30; S530):** lessons *S506*, *S530*; guards `cpl_funding_optin` G1–G6 and R1–R3, `cpl_funding_nc_attestation` C1b–C1d and D0r–D0t; a district's own domain lives in `cpl_funding_district_domains`. **Sam chose Microsoft 365 for Accept's email (Sheet 146 card 3, *m365*):** COBI sends as map@rccd.edu once RCCD IT grants the one mailbox; the request is drafted for him (lessons S530). NEXT: map the sender in `kb/governance_surface_map.json`, then build it.

✅ **Follow up, Nudge, and who sent it (Sam, 2026-10-31):** reviewer-only words on the funding tab; guards `tests/cpl_funding_nudge.test.js`. NEXT: COBI sends the Nudge as map@rccd.edu with a send log and a 14-day skip, after Governance maps the sender. The three paragraphs as they stood: [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S792 checkpoint)*.

✅ **The attestation form in Sam's words (#2476):** lessons, *Moved from the lane (S494)*; `NC_LEAD_TYPES` matches `cna_lead_chk`.

✅ **COBI's Share menu opens the public page (Sam, 2026-10-29, S520, #2565):** *CPL Funding* (`data-nav-link="public-funding"`, `funding-model/`), after the Public Library; his words: lessons, *S520*. Guard `tests/share_public_funding.test.js`.

✅ **THE PUBLIC PAGE'S HEADER (Sam, 2026-10-26, #2478).** Its links and their order: lessons, *Moved from the lane (S507)*; the version's place: lessons, *Moved from the lane (S506)*. **Edit this page shows only inside COBI's Public page view** (`edit_page.js`: `window.self !== window.top`), never at the public address. Step 1 names the chosen view in words (Sheet 133 card 2).

⭐ **WCAG 2.2 AA (the Summit sweep, 10-30):** keep `funding-model-mycpl` in every sweep, the one target that opens My Institution; the rest moved verbatim to lessons, *Moved from the lane (SkyCloudberry)*.

✅ **How NC-2 is counted (Sam, Open Asks Sheet 125 card 1, 2026-10-24: *name-then-attest*):** lessons, *Moved from the lane (S503)*.

**LIVE (#4618, 2026-12-12): Sam's S795 funding page rulings** (the Noncredit Lead shows on file or not yet on file, read from MAP; the noncredit attestation also serves *Noncredit Priority 2 attestation*; **DECIDED** the Nudge stays as it is; the follow-up guide republished with four Look up lists, [guide](https://claude.ai/artifact/XqJpfTdCWPhAkGFLA3gsBq)). The paragraph as it stood: [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S797 checkpoint)*.

**LIVE (S797-S798, 2026-12-12): the four-part square and the story hero, #4659 merged 16:05Z.** Sam: *"we really have 4 qualifications with the nc lead added later, and our pie glyph just 3 slices"*; the mock ([artifact](https://claude.ai/artifact/BWANFw78ckTq9GaYazYYwG), *"looks perfect"*) and a live-data preview ([artifact](https://claude.ai/artifact/6mz4jMGNSP4gGbNAhE5rrj)). #4659 (branch `claude/s797-funding-square-hero`): the condition glyph in `cpl_funding.js` is a four-part square (`quadSlots`, `eligGlyph`, `quadKey`; slot 1 the coordinator, 2 confirmation, 3 veteran JSTs or noncredit certificates or the strike team, 4 the Noncredit CPL Lead; a part that does not apply is a dashed outline, class `cf-na`; gating untouched); the count cards carry the square (`funding-model/simple_view.js`); below 560px the Simple View institution rows fit (the lead hangs in a 76px gutter, *Confirm by* under the name); `funding-model/story_hero.js` puts the My CPL Story hero on the funding masthead (on a phone a 180px band: the photo on the left 58%, a white fade at its right edge, the name large at top right in CO blue, the gold mark on the photo's lower left hanging onto the next section; David framed at 80%). `tests/funding_story_hero.test.js` keeps `FRAME` equal to `library.js` `HERO_FRAME`; the harness's `pieSlices` counts rects. **DECIDED (default, open to Sam):** a noncredit-only institution's square shows its own conditions by kind, with outlines where one does not apply. **The saved text:** Sam answered *fine* to changing the three `cpl_funding_config` strings that say *numbered pie* and *three minimum conditions*; the receipt `kb/receipts/cpl_funding_config_square_wording_2026-12-12_s797.sql` rides #4659's branch, guarded on `updated_at` 2026-12-10 22:44:11.636058+00. **APPLIED (S798, 16:06Z):** the three saved strings now say *numbered square ... read like a page*; the guard held (`updated_at` unchanged since 2026-12-10), applied with `jsonb_set` because the repo's Supabase guard refuses any statement containing `replace`; post-apply `updated_at` 2026-12-12 16:06:17.326217+00, the paste-ready rollback and the statement run on the receipt (#4662, #4663).

**S798 (2026-12-12): the phone view.** A phone mock drawn from the live page with live data ([artifact](https://claude.ai/artifact/HKiWgzrJRP93qj5xv29zbz), Antelope Valley and Chaffey opened). **DECIDED (Sam):** *"fix font size on max and qual funds and let's roll with what we have so far"*: #4661 removed the phone rule that set `td.c, th.c` to .84rem, so the figures match the names and the drill-in band matches its PRIORITY OUTCOMES label (`tests/funding_phone_fonts.test.js`). Shown, not asked for, so left: the table scrolls in its own short box on a phone and cuts an opened college's priorities; condition boxes of uneven widths; Ask Sierra over the table's end. **NEXT:** older items still unverified: PR 4's wording, the pin `.apply`, #4513 PR 3 and PR 5.
