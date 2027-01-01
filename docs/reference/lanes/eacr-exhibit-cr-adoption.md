---
title: "EACR — Exhibit & CR Adoption — lane state"
created: 2026-08-28
updated: 2026-12-31
tags: [reference, roadmap-lane]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# EACR — Exhibit & CR Adoption

> **Always-current lane state, not an archive** (relocated from `CLAUDE.md` §11
> on 2026-08-28; rewritten to current truth 2026-09-24 when Sam's ten tweaks
> landed). Update it at every checkpoint that moves this lane.

**What this lane is:** One place to see every exhibit, its credit recommendations, and the colleges that could adopt it.

**Folding into the Exhibits tab (Sam, Open Asks Sheet 147 card 1, 2026-10-31).** The per-credential view (each
college's credit lines and units, the course a could-adopt college already teaches, Request Quick Adopt) lived in the
Exhibits tab's credential panel until that panel left (S880, 2026-12-27). It is here and on the public adoption page now;
`kb/exhibits_adoption.json` is still built for the ASE page and the builders that read it. **NEXT:** three files the old
list read are built every night and no page reads them: `kb/exhibits_ai_sort.json`, `kb/exhibit_slo_neighbors.json` and
`kb/exhibit_side_by_side.json` (`hunt-exhibits-nightly-files-no-page-reads-s880`, recheck January 4; #5636). Stop building
them, and keep `kb/side_by_side.json`, which the third one's builder also writes. The public adoption page
(`library/adopt/`, SkyTwinberry, 2026-10-31) now carries the college matrix, its statewide and college filters, the
exports and Create Handout, named the Credential Catalog. The tab is retired (Sam, Open Asks Sheet 148 card 2): off the side
menu since Sam hid its `cobi_nav` row at 23:51Z 2026-10-30, still open at `#exhibit-adoption`, its files kept. Its 2026-09-24
ruling travels with the fold: no could-adopt list on any screen comes from `potential_names` (the TOP and C-ID overlap).

**LIVE, Dec 29: the Credential Catalog in fewer words** (#5788; Sam's microcopy standard, `r-microcopy-minimal-labels-sam-2026-12-29`): 2,184 words to 1,433 as it opens, no figure or link moved.

**LIVE (S880, [#5667](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5667), since the site build of 6:56 AM PT, Dec 28): an exhibit keeps its common name
when MAP corrects its spacing.** The builders find a title through one lookup, `title_lookup()` and `find_title()` in
`kb/_exhibit_title_spacing.py`. All 7,979 exhibits hold a common name, from 7,903, and 88 colleges stand under *AP Human
Geography*. Guard: `tests/exhibit_names_survive_spacing_test.py`. **Left, small:** three readers still look a saved title up
among MAP's titles of today, so a corrected title loses some evidence there and never its name
(`kb/_sweep_exhibit_titles.py`, `kb/exhibit_name_check.py`, `kb/_build_standards_rename_plan.py`).

**The Exhibits list, December 29** (Sam: `r-exhibits-view-six-changes-sam-2026-12-29`, `r-past-exhibit-names-are-a-record-sam-2026-12-29`; [#5771](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5771)). The filters stand in two menus that take several picks, *Show* and *CPL type*; AI Assist is a button beside Curate; each title shows its common subject, saved on the title or read from the courses that give credit (3,167 of 3,192 have one); the details put short facts on one line. *Past names* is a record with nothing to do, and each names the exhibit in use today. A certification's name with a colon after its code is read as the name a person kept, so *Waiting for a rename* went from 23 to 2.

**Exhibits with no issuer, December 31.** Las Positas College's eight apprenticeship exhibits take the Automotive Apprenticeship Group
(AAG) as their issuer (Sam: *"Yes, all four"*, `r-four-approvals-subjects-issuer-public-key-sam-2026-12-31`): seven
`issuing_agency_override` rows, one a title, on `main` (#6059); the apply waits its turn, after the 103 outcome lists. The daily build
takes a named issuer before a blank one of the same confidence (#6060): 194 of 3,368 exhibit cards show none, 83 of them gain one at the
next build, and 111 stay blank because nothing on file names one. The list of issuers itself: [`commons`](commons.md), *Agency Issuers*.
**For Sam:** retire or keep the old title *AAG Industry Recognized Training* (`hunt-exhibits-aag-old-title-s881`, January 7); and
*Apprenticeship Engines Lab* stands under Aviation, though its issuer is automotive: which is right?

**NEXT, curation: twelve spellings lead to two credentials today.** A person picks the one credential for each. The
database already keeps one credential for each exhibit, so no student counts twice. Counted December 28 over the files on
`main`; MAP carries the first eight as titles today, and not the last four.

| Spelling | The two credentials |
|---|---|
| Basic Automotive Air Conditioning Systems | ASE A7: Heating and Air Conditioning · Heating and Air Conditioning (ASE A7 Standards) |
| Child Growth and Development | Child Development · Child Growth and Development |
| Emergency Medical Technician Preparation | Emergency Medical Technician · Emergency Medical Technician Preparation |
| Firefighter 1 Academy | Firefighter 1 · Firefighter 1 Academy |
| Introduction to Geographic Information Systems | the same name · Introduction to Geographic Information Systems and Laboratory |
| Occupational Safety and Health Administration (OSHA) Standards for General Industry | OSHA 30: General Industry · the same name |
| Paramedic Certification | Paramedic Certification · Paramedic License |
| Wall Forming | Wall Forming · Wall Forming (Carpentry) |
| Agricultural Business and Technology | Food Safety Management · Introduction to Food Microbiology |
| Automotive Braking Systems | Military Tactical Wheeled Vehicle: Chassis (ASE MIL4) · Military Tactical Wheeled Vehicle: Drive Train (ASE MIL3) |
| Elementary French | Elementary French 1 · Elementary French 2 |
| Personal Trainer Instructor | ACSM Certified Personal Trainer (CPT) · NASM Certified Personal Trainer (NASM-CPT) |

**The Exhibits work of S647 (#3233 `d2d51532`, 2026-11-13).** The per-credential view lived in the Exhibits tab then, so the fixes Sam asked for that afternoon landed there: Review's side panel shows the aligned local course first and opens each MAP source id as a summary; Another look and the rename batch stop returning decided titles; a proposal takes an official credential name only on the industry-certification path and a course title only for credit by exam and noncredit (`d-exhibits-course-title-gate-s647`). S648 tightened the issuer-word test, coded an "or" between two tests as written, kept CompTIA exam series as aliases and added each proposal's name source; the Las Positas cards wait for Sam: state, decisions and NEXT in [`cer-procedures`](cer-procedures.md), *The #3223 and #3228 follow-ups*.

**DECIDED (S838, 2026-12-18): the over_merged gate is gone (Sam).** Could-adopt is every college teaching a course in the M-ID; subject spread stays as a plain number for information; TOP/CIP never gate. The outcome-based check in `kb/_mid_mapped_readiness.py` (same college split across outline groups) is the replacement during the SLO/PLO remint. The same PR recomputes every M-ID record's `adoption_leverage` from `colleges_offering` minus `earned_by_colleges`, and `kb/_identities_rebuild.py` now refreshes it on every rebuild.

## Status

✅ **SAM'S TEN TWEAKS OF 2026-09-24 ARE LIVE** ([#1681](https://github.com/CPL-Initiative/cpl-project-tracker/pull/1681); the data
half landed with the 2026-09-24 17:03 UTC build, and every card carries
`cip_sector`). What the tab does now, in the order he asked:

1. **CIP Sectors replaces Career Cluster**, and the filter offers the COMPLETE
   two-digit family list (fifty, from the same `fams` the TOP to CIP tab reads)
   with a count beside each. The route: MAP's integer TOP id → the CCC 4-digit
   TOP (`TOP_Code_Lookup.xlsx` column D) → the family colleges actually
   assigned under that TOP (`kb/top_cip_map.json`, the 4-digit code's own
   `.00` entry first, then the programs-weighted fold), the published crosswalk
   (`kb/reference/topcip_2021_crosswalk.xlsx`) only where no college has. TOP
   4930 (AP exams, general education) lands on 24 Liberal Arts, not on the 32
   Basic Skills the raw fold sent it to. Every filter is multi-select.
   **All 198 MAP TOP ids resolve since 2026-09-25.** Column D had disagreed
   with its own program title on 81 rows (History at 2203, which is Ethnic
   Studies; Fire Technology at 2130, which is no TOP code), and nothing read
   the column before #1681. `kb/_correct_top_lookup_code4.py` corrected it
   against the TOP manual (receipt
   `kb/receipts/top_code_lookup_code4_2026-09-25_s288.json`, old and new code
   per row); `tests/top_code_lookup_code4_test.py` holds it there in CI.
   **The title rules come first for exams and fill every gap TOP leaves**
   (Sam, 2026-09-25: *"We only need the CIP sector on this tab for filter and
   quick categorization. I would be just as happy if you used your own
   analysis from your knowledge to create the sectors yourself. I don't want
   to get sucked into the top/CIP black hole, which is it's own project."*).
   `kb/reference/eacr_cip_title_rules.json` holds 37 ordered title patterns and
   an exact-title table, authored from the 669 titles that were exams or had no
   sector; the generator applies it FIRST for Standardized Assessment cards (an
   exam's MAP TOP id is a coarse general-education code, which filed AP
   Chemistry under 24 Liberal Arts and CLEP Spanish under 09 Communication) and
   as the FALLBACK for every other card. Live since the 2026-09-25 14:16 UTC
   build ([#1693](https://github.com/CPL-Initiative/cpl-project-tracker/pull/1693)) and confirmed in Chromium at 390 and 1440: the
   dropdown reads "No CIP assigned yet (3)", down from 449, and 84 exams moved
   to their subject (a random 25 all read right). The three left are course codes the session could not
   place (AT 40, NC.MEA-108, NC.PTA-100). A new title that no rule names keeps
   its TOP sector, or reads "No CIP assigned yet": add a rule or a title to the
   JSON, never to code. Guard: `tests/eacr_matrix_payload_test.py` §8c.
   Generator: `_load_cip_families()` / `_cip_sector_for_tops()` /
   `_load_cip_title_rules()` / `_cip_sector_for_title()` in
   `excel_to_dashboard.py`; the card carries `cip_sector` and `top_codes`, the
   payload `cip_sectors`.
   The TOP route itself was corrected first ([#1692](https://github.com/CPL-Initiative/cpl-project-tracker/pull/1692)): `TOP_Code_Lookup.xlsx`
   column D disagreed with its own program title on 81 of 198 rows, nothing
   read the column before #1681, and `kb/_correct_top_lookup_code4.py` set it
   from the TOP manual (receipt `kb/receipts/top_code_lookup_code4_2026-09-25_s288.json`;
   guard `tests/top_code_lookup_code4_test.py`). A route through the programs
   that list each articulated course was measured and not shipped: a course
   carries the field of every program that requires it (8 better, 15 worse on
   a random 30). [`methodology-a-program-cip-labels-the-program-not-its-courses`](../../kb-notes/methodology-a-program-cip-labels-the-program-not-its-courses.md).
   The course and program CIP question is the TOP to CIP lane's, not this
   tab's.
2. **ASCCC Area filter** beside SW Region, from `college_lookup.js`
   `ascccArea`, which `kb/_apply_asccc_areas.py` writes from
   [`kb/reference/asccc_area_map.json`](../../../kb/reference/asccc_area_map.json)
   (`--check` runs in `scripts/check_generated.sh`). **Provisional, and
   accepted as the working map by Sam's 2026-09-24 ruling — see the last
   section.** It narrows rows and matrix columns exactly as District and SW
   Region do.
3. **Vertical college headers** (bottom to top, `writing-mode: vertical-rl`),
   so a column is 32px against the diagonal's 34; six-character figures such as
   `(10.5)` get a tighter setting rather than every column widening (43 such
   cells, measured).
4. **The exhibit drill-down names each MAP record's TITLE and TOTAL UNITS**;
   the MAP id survives only as the chip's title attribute. Generator field
   `exhibit_records` (title, units, lines per id); until the data build lands,
   the consumer pairs raw titles with ids where the two lists align.
5. **No college-scope chips, no rows-threshold chips.** Filters match ADOPTERS
   (Sam's 2026-08-16 ruling, now fixed rather than switchable); the could-adopt
   column and every export carry the M-ID "already teaches a matching course"
   layer; the broad TOP/C-ID lead list reaches no screen or export from this
   tab (Rule 7). **Every credential with an adopting college is a matrix row**
   (2,675 of 2,738 titles; his screen had "1 adopter" selected when he asked —
   an assumption, stated in the PR).
6. **Matrix rows sit under CIP-sector section headers** (code ascending, the
   no-CIP bucket last, sticky under the column header), alphabetical within.
7. **Hover or focus on an inked cell opens a panel** listing what that college
   articulated — each course, its units, the recommendation text — plus the
   opportunity line and, for a likely non-adopter, the course it already
   teaches. Generator field `adopter_rec_idx` (college → indices into
   `credit_recs`); older payloads show the units alone. A real element with
   `role=tooltip` and `aria-describedby`, never a title attribute.
8. **Verified, not claimed:** `npm run a11y` passes the route at 390 and 1440;
   the jsdom suites are `eacr_matrix` (114), `eacr_a11y` (63), `eacr_scope`
   (44), `eacr_filters` (30), `eacr_handout` (16), `eacr_common_titles` (6);
   the generator half is `tests/eacr_matrix_payload_test.py` (52); the
   dependency map was regenerated.
9. **⭐ THE MATRIX IS A WINDOW, NOT A GRID.** 2,675 × 118 is ~316,000 cells. A
   chunked render was measured first: the HTML is cheap, but the table costs
   ~22 s to land in Chromium and 200–500 ms per scroll frame afterwards, with
   or without the sticky headers. So the DOM only ever holds the rows within a
   viewport-and-a-bit of the scroll position (25–40), two spacer rows carry the
   rest of the height, every credential row is 52px (titles clamp to two
   lines; the th's title attribute and DOM text carry the whole), and the
   current section's header is rendered one line early so the sticky rule keeps
   the sector named. Measured after: first paint 65–82 ms, wheel-sized scroll
   frames 33 ms median / 133–168 ms max on a re-window, `table-layout: fixed`
   with a colgroup so the phone's 180px title column reaches the layout.
   Arrow keys move between cells (a row outside the window scrolls itself in
   first), Escape returns to the region and is stopped there so the page's own
   Escape handlers do not move focus. Lesson note:
   [`methodology-a-grid-past-a-few-hundred-thousand-cells-needs-a-window-not-chunks`](../../kb-notes/methodology-a-grid-past-a-few-hundred-thousand-cells-needs-a-window-not-chunks.md).
10. **Create Handout** (a word on a button, in the shared filter bar) opens My
    College, where the handout is built — its Report builds the briefing
    document and its occupation opportunity register is the port of the
    per-college handout page. One college in the College filter travels as My
    College's remembered choice (`MY_COLLEGE_SCOPE_KEY` mirrors
    `college_briefing.js` `SCOPE_KEY`; `tests/eacr_handout.test.js` fails if
    the literals drift); two or none → the tab opens and asks, as it always
    does.

✅ **EVERY COULD-ADOPT CLAIM CARRIES THE WAY TO ACT ON IT IN MAP (Sam, 2026-10-26: "the same MAP link on every public
surface that suggests an adoption"; S493, #2485).** Beside each ID in a card's aligned-exhibits list, a chip names the
college that built it (MAP's owner field) and opens MAP's CPL Opportunities page searched for that ID (`?Exhibit=`,
Malone, 2026-10-26), where Request Quick Adopt sits. Under the could-adopt block, the near-me band and the table's Could
Adopt column, one line of chips, one per building college, at most six (a card can fold 55 IDs from 48 builders, CLEP
Western Civilization 1) and then *and N more*. Links only for IDs `kb/reference/map_cpl_opportunities_verified.json`
lists (6,418 of 6,418, 2026-10-26); no file, no links. Guard `tests/eacr_map_links.test.js`.
Since 2026-10-28 every link adds `View=Non-Military` (Pedro's routing), so MAP opens on the exhibit's own
Non-Military card, and the workbook and visual's link reads **Request Adopt** (Sam). Sierra carries the same link
(#2530). **The Fact Sheet's statewide recommendations carry it (S529; Sam, 2026-10-30, 14:25Z):** each credit
recommendation under a statewide exhibit reads **Request Quick Adopt**, opening the card of the exhibit that publishes
it. *"There are two ways to adopt on the MAP Dashboard, Request Quick Adopt, which does not require a MAP sign-in and
Quick Adopt, which does require sign-in because it initiates the actual adopting approval queue rather than just
requesting a college initiator to adopt. We want the link to go to Request Quick Adopt."* The generator records each
authoritative rec's exhibits (`eids`), `fact-sheet/_build_statewide_recs.py` keeps the first one the verified file
lists, and the renderer takes the address from `map_links.js` (`CPL_MAP_LINKS.url`, the one builder). Until the
daily run carries `eids`, only credentials with one exhibit link (277 of 419 recs). The workbook and Sierra's words
now say Request Quick Adopt needs no sign-in. **NEXT:** the rest of the sweep of public views with no MAP link
(Sam, 2026-10-28). Every COBI view builds the address through `CPL_MAP_LINKS.url`; the public adopt page keeps a copy that `tests/public_adopt.test.js` holds equal.

**Standing rulings that survive:** brown is the PEER BENCHMARK, never
`rec_units_total` · columns open on COLLEGES · brown on CREDIBLE cells only ·
`matrixCell()` is ONE function for grid, panel and CSV · roster rules
(`kb/reference/map_college_roster_rules.json`) are the one place identity folds
belong (118 = 115 credit + 3 noncredit) · a content filter never drops a column.
Story of the earlier rounds: [`docs/eacr_scope_lessons.md`](../../eacr_scope_lessons.md).

## NEXT

① Nothing waits on a build: the column-D correction and the title rules are
live and verified. ② **Sam looks at the grid in a browser** —
the 52px row, the two-line title clamp, the 0.62rem cell figures and the panel
are his to judge. ③ The Adoption table's own rows keep their opportunity-first
order; sectioning that view too is one call away if he wants it.
④ Curation carryover, unchanged: 4 unclassified-only titles the CER knows · 2
statewide cards matching no college · the 50-group credential-view cap.
⑤ **The title rules are the place to curate a sector.** A misfiled exam or a
new title no rule names is one line in `kb/reference/eacr_cip_title_rules.json`.

## The ASCCC Area map is provisional, and that is the ruling

`kb/reference/asccc_area_map.json` assigns all 118 colleges, but only 36 are
anchored to asccc.org text (the Area A directory slice, Area B's M–S slice,
Area C's four named bounds, Area D's six named colleges — read through search
snippets, because the sandbox's egress policy blocks asccc.org, cccco.edu and
web.archive.org). The other 82 follow the Areas' own geographic descriptions.
Sam, 2026-09-24: *"Go ahead and use what we have for ASCCC regions and we'll
get the new report later."* So the map is the working map and nothing waits on
him; the MAP Custom Report of locations by region (Pedro, per his 2026-09-22
note) replaces it when it arrives — edit the JSON's per-college rows, run
`python3 kb/_apply_asccc_areas.py`, and the file's `basis` field says which
rows it confirmed or corrected. My College's "Academic Senate region" scope
still reads not ready; wiring it to this field is a separate build.
