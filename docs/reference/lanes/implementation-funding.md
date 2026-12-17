---
title: "Implementation Funding tab / the $35M model — lane state"
created: 2026-08-28
updated: 2026-12-17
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

- **DECIDED (Sam, 2026-12-17, S835): one timing wording and simpler credit steps on #5030 (approved for prod 2026-12-17).** The top note, the credit panels and the FAQ say the page updates every 24 hours from MAP, except the noncredit attestation, which updates immediately. Credit Priorities 1 and 2's How to maximize funding lists the $0 note's four steps; the upload step adds high school articulated courses (Cx) and JSTs for all enrolled military (test W5).
- **DECIDED (Sam, 2026-12-17, S835): noncredit Priority 2 counts the day it is filed.** *"can you count the nc attestation on the day it's filed?"* The page earns Priority 2 from the live commitments and p2 attestations (`earnFraction`, `ncTransReported`) before the overnight build; the build then agrees. Its $0 note is one plain instruction with no step heading, and its *How to meet it* closes the note and opens Priority 2's How to meet it. #5030; tests 7a/7b, W3e, W3f.
**APPROVED FOR PROD (Sam, 2026-12-17, S835), after Malone's review; #5030 marked ready, merging on green through cobix-merge. (Held as a draft since S833.)** Sam: *"I want to be very careful about changes to this page because the colleges are actively using it daily."* **DECIDED (Sam's words in `cpl_memory`, slugs `r-funding-*-sam-2026-12-17`):** the noncredit course attestation count card loses its four squares (`simple_view.js`); the college name is plain text in the regular font with the row toggle and opens no bottom bar, while the details row's CPL landing page link still opens the page in a new tab; *Why are my qualified funds $0?* sits beside How to maximize funding on each $0 priority row, only for an institution whose Funds Qualified So Far reads $0 in all (the mock's audit: 17 of 118, exactly those 17); its panel (`whyHtml` in `funding-model/maximize_bar.js`) defines applied credit as CPL added to a student's CPL Plan in MAP, not yet transcribed, and its Priority 1 steps are: act on each CR marked Needs Action, if the college has not yet set up default credit for basic military training, and if it has not yet, consider articulating the CRs its students hold most often, all sources, as MAP Student Intake lists them; noncredit rows gain How to maximize funding; the NC Priority 2 row's link reads *Explanation of NC Priority 2*. **DECIDED (S833):** the steps stay general, since tailoring them per college would publish each college's default-credit set-up. **NEXT:** Malone's review through Sam, then #5030 goes ready; after it ships, COBIx's two follow-up tests (the older-attestation branch; the institution-level $0 gate). **Asked, unanswered:** whether NC Priority 2 dollars count an attestation the day it is filed; today they wait for the daily performance file (lessons, *S833*).

**Found (S833):** Feather River's credit $0 was right, and 15 of 17 eligible colleges with nothing applied have not set up default credit: lessons, *S833*.

**LIVE (S800, 2026-12-12): Priority 2 (noncredit) is Noncredit to Credit CPL Transition Support** (#4666, #4670): verbatim in [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S817)*.

**LIVE (S814 to S817): a Priority 2 attestation counts when submitted, its *How to meet it* button (#4846, #4862, #4866 merged):** the paragraph as it stood, verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/implementation-funding.md (S819 checkpoint)*. Rows `r-funding-p2-attestation-counts-when-submitted-sam-2026-12-15`, `r-funding-nc-p2-how-to-meet-it-sam-2026-12-15`. **NEXT:** the Priority 2 drill-in on the public funding page in Light and Dark, from a browser that reaches Supabase.

**DECIDED (Sam, S835, 2026-12-17): NC Priority 2's "Why are my qualified funds $0?" panel uses one wording** (#5030, approved for prod 2026-12-17): *"use just card 2 for all instances by only showing the date done when there is one. on card 1 the step 1 is not correct--they don't choose one of the options, they just attest that they meet the commitment."* Step 1 attests the college meets the commitment; "(done <date>)" only with an attestation; test W3 in `tests/funding_maximize_bar.test.js`. Row `r-funding-nc-p2-zero-panel-one-wording-sam-2026-12-17`.

**DECIDED (Sam, S835, 2026-12-17): four more panel and page changes on #5030 (approved for prod 2026-12-17).** Credit Priorities 1 and 2 lead with *"Upload the last two years the students who have been awarded AP, IB, CLEP, and Credit by Exam credit. This will immediately improve priority 1 and 2 funding and will establish a baseline for your college to build upon."*; every panel introduces Office Hours with *"The easiest step: "*, larger and bold, with *"The CPL Team can do most of the work for you:)"* below; applied credit's definition sits in parentheses; and a bold note under the page title reads *This page updates every 24 hours from MAP.* Test W4. Row `r-funding-panels-easiest-step-and-upload-first-sam-2026-12-17`.

**LIVE (#4924, merged 2026-12-16 23:26Z): funding rows match MAP by institution id first, the name second** (NOCE and San Diego Continuing Ed. become landing links; the *NC only* chip is gone): the paragraph as it stood, verbatim in [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S833 checkpoint)*. **CONFIRMED ON LIVE DATA (S834, 2026-12-17):** `map_college_contacts_pub` holds a landing page URL for NOCE and San Diego Continuing Ed; `map_coordinator_summary()` reads NOCE's lead and landing page true, San Diego's landing page true with no lead, and since #5028's apply carries MAP's id on both (121, 119). The rendered page was not checked: the sandbox browser cannot reach `*.supabase.co`. **NEXT:** older than #4924: Sierra's funding note looks up conditions by the shown name, so the nine display-alias colleges get no lines.

**The exhibits outcome for the three noncredit-only institutions (Malone, 2026-12-16; the code is on `main`; Sam's go: outcome not recorded):** NOCE and San Diego Continuing Ed take the higher of the student-exhibit count and the channel count; Calbright takes the student-exhibit count and a fixed target of 10. Verbatim in [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S833 checkpoint)*; guards `tests/funding_nc_counts_test.py` section 11, `tests/cpl_funding_calbright_exhibit_target.test.js`. ⚠️ Both counts are floors: [`reference-exhibit-table-keeps-one-id-per-title`](../../kb-notes/reference-exhibit-table-keeps-one-id-per-title.md).

**The S814 hero-cards fix (#4842) and the S801 pointer line:** verbatim in [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S815, second block)*; guard `tests/funding_hero_cards.test.js`.

**The noncredit exhibit count** (MAP's mode of learning, #3185; open: 289 Las Positas courses with a blank funding category): [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S816)*.

✅ **Refresh everything, the published scenario on every visit, and My CPL Funding (Sam, 2026-09-30):** moved verbatim to [`cpl_funding_lessons.md`](../../cpl_funding_lessons.md), *Moved from the lane (S480)*. ⭐ **No "funding model" in college-facing text** (card 14); ⭐ **"through apportionment" is for the seed grant only.**

**The coordinator condition's second way (Sam, 2026-11-09):** coordinator plus CPL Assistant Email in MAP meets it (`has_cpl_assistant`); the 2026-11-24 ruling below makes the email required. Guard `tests/cpl_funding_first_condition.test.js` 5a to 5d. The paragraph as it stood: [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S792 checkpoint)*.

⭐ **Scenario 4 is published** (Sam, on the tab, 2026-10-23 22:06Z): the paragraph as it stood, `docs/cpl_funding_lessons.md`, *Moved from the lane (S667 checkpoint)*.

✅ **Sam's phone asks of 2026-10-29 (S518, #2558):** lessons, *Moved from the lane (S530)*.

⛔ **NEVER PIN A FIGURE THE DAILY CRON REGENERATES** (it turned `main` red on 2026-09-16), **nor its absence** (#1666). Derive every expectation from the artifact, keyed to a measure, the rival asserted absent. ⚠️ **A mutation that changes nothing proves nothing.** [note](../../kb-notes/methodology-a-test-that-pins-a-generated-figure-fails-on-a-data-refresh.md)

**An address without github.io is Sam's, with Malone (Sheet 146 card 1, 2026-10-30, "later": *"No need to ask about this anymore. I will work on it with Malone later"*):** no card asks it again; the options (a map.rccd.edu forwarding address, or a custom domain) and Sheet 140's other three cards: lessons, *Moved from the lane (S520)*.

⏳ **The memo's opening waits on Sam's paste (Sheet 129 card 1; `cpl_memory` `sam-sheet-129-rulings-2026-10-26`):** he pastes the chosen opening (`MEMO_LEAD_PROPOSED_128`) under *Edit the memo's text*, never SQL; `memo_lead` read unsaved at S503. The paragraph as it stood, with the 115 or 116 colleges and the *studentsr* typo still open beside it: [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S833 checkpoint)*.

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

**DECIDED (Sam, 2026-11-24): the first condition requires the CPL Assistant Email** (`d-first-condition-requires-cpl-assistant-email-2026-11-24`): verbatim in [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S833 checkpoint)*. **NEXT, not built:** `coordPartMissing` in `cpl_funding.js` returns a missing part `assistant` when `has_cpl_assistant` is not true, with its words and `tests/cpl_funding_first_condition.test.js`; ship once the team confirms Coalinga, Lake Tahoe and West Valley carry the email.

**DECIDED: public dollars are exact (Sam, 2026-11-24):** whole dollars on every page and in the CSV, the count mask under 10 kept; guards `cpl_funding_public_dollars`, `cpl_funding_public_dollars_at_cap`. The paragraph as it stood: [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S792 checkpoint 2)*.
**Simple View on the public funding page, whole dollars at the source, and the team's changes to the public page (Sam, 2026-11-24 and 25; live since 2026-11-25):** guards `cpl_funding_simple_view`, `cpl_funding_whole_dollars`, `funding_college_bar`, `funding_maximize_bar`. The institution table on a phone is built in #4659 (S797, below). The four paragraphs as they stood: [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S792 checkpoint)*.

**Email-first forms, *Awaiting CPL Initiative Confirmation*, a row's submitted word with Accept, and Accept's email through Microsoft 365 (S506, S530; Sheet 146 card 3):** verbatim in [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S833 checkpoint)*; guards `cpl_funding_optin`, `cpl_funding_nc_attestation`. **NEXT:** map the map@rccd.edu sender in `kb/governance_surface_map.json`, then build it.

✅ **Follow up, Nudge, and who sent it (Sam, 2026-10-31):** verbatim in [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S833 checkpoint)*; guard `tests/cpl_funding_nudge.test.js`. **NEXT:** COBI sends the Nudge as map@rccd.edu after Governance maps the sender.

✅ **The attestation form in Sam's words (#2476):** lessons, *Moved from the lane (S494)*; `NC_LEAD_TYPES` matches `cna_lead_chk`.

✅ **COBI's Share menu opens the public page (Sam, 2026-10-29, S520, #2565):** *CPL Funding* (`data-nav-link="public-funding"`, `funding-model/`), after the Public Library; his words: lessons, *S520*. Guard `tests/share_public_funding.test.js`.

✅ **THE PUBLIC PAGE'S HEADER (Sam, 2026-10-26, #2478).** Its links and their order: lessons, *Moved from the lane (S507)*; the version's place: lessons, *Moved from the lane (S506)*. **Edit this page shows only inside COBI's Public page view** (`edit_page.js`: `window.self !== window.top`), never at the public address. Step 1 names the chosen view in words (Sheet 133 card 2).

⭐ **WCAG 2.2 AA (the Summit sweep, 10-30):** keep `funding-model-mycpl` in every sweep, the one target that opens My Institution; the rest moved verbatim to lessons, *Moved from the lane (SkyCloudberry)*.

✅ **How NC-2 is counted (Sam, Open Asks Sheet 125 card 1, 2026-10-24: *name-then-attest*):** lessons, *Moved from the lane (S503)*.

**LIVE (#4618, 2026-12-12): Sam's S795 funding page rulings** (the Noncredit Lead shows on file or not yet on file, read from MAP; the noncredit attestation also serves *Noncredit Priority 2 attestation*; **DECIDED** the Nudge stays as it is; the follow-up guide republished with four Look up lists, [guide](https://claude.ai/artifact/XqJpfTdCWPhAkGFLA3gsBq)). The paragraph as it stood: [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S797 checkpoint)*.

**LIVE (S797-S798): the four-part square and the story hero (#4659, #4662, #4663):** verbatim in [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S814 full checkpoint)*; its DECIDED default (a noncredit-only institution's square shows its own conditions by kind) stands.

**S798 (2026-12-12): the phone view** (Sam: *"fix font size on max and qual funds and let's roll with what we have so far"*, #4661; `tests/funding_phone_fonts.test.js`): the paragraph as it stood, verbatim in [`cpl_funding_lessons_archive_5`](../../cpl_funding_lessons_archive_5.md), *Moved from the lane (S814 full checkpoint)*. **NEXT:** older items still unverified: PR 4's wording, the pin `.apply`, #4513 PR 3 and PR 5.
