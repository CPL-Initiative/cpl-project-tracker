---
title: "The Commons — one tracking system for the common references, and a Commons dash — lane state"
created: 2026-10-18
updated: 2026-11-29
tags: [reference, roadmap-lane, commons, program-requirements, cer, ccr, cr-reference, csr]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
  - "[[program-requirements-harvest]]"
  - "[[cer-procedures]]"
  - "[[skyview-ccr-interface]]"
  - "[[common-cr-reference]]"
---

# The Commons

**What this lane is:** the Program Requirements way of working (procedures that handle the gaps, a Progress dash, a
feedback loop) carried to every common reference, with one look across their dashes and a Commons dash above them.
Sam, 2026-10-18 ~14:28Z, in chat (vault braindump `braindump-2026-10-18-1430-commons-dash-one-tracking-system`;
`cpl_memory` `sam-commons-dash-one-tracking-system-2026-10-18`): *"each of our "common" projects should have the same
approach and tracking and feedback system. Would be nice to get used to the screen appearance and as we make changes to
one, keep the other related dashes aligned... It all needs to culminate in a "Commons" dash that brings all the efforts
together and places them in some order of priority and completion and known issues and settled procedures and..."*

## The pattern, named

Five parts, from Program Requirements: a universe and a definition of complete, versioned procedures, machine checks
on every item, milestones and parts, a run log. The list as it stood: [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*.

## The common references

| Reference | Tab | Lane | Where it stands |
|---|---|---|---|
| Program Requirements (Catalog ROEP) | `#program-requirements` | [program-requirements-harvest](program-requirements-harvest.md) | carries all five parts |
| Common Exhibit Reference | `#credential-reference` | [cer-procedures](cer-procedures.md) | procedures run nightly; the Progress view since S436 |
| Common Course Reference, SkyView | `#unified-courses`, SkyView | [skyview-ccr-interface](skyview-ccr-interface.md) | built and stable; the auditor's receipt on the Pipeline tab |
| Common CR Reference, with its military half | `#cr-reference` | [common-cr-reference](common-cr-reference.md), [military-ace-cr-reference](military-ace-cr-reference.md) | worklist live; the military half scoped |
| Common Subjects Reference (Sam's addition, Sheet 95) | `#canonical-subj4` | [common-subjects-reference](common-subjects-reference.md) | carries all five parts since S425: the Progress view, a procedure per card, the daily scan, the run log |

## Status

**LIVE (#3554, `5a7a6f24`; #3533, Sam's go Nov 19): the CPL Commons front page.** `commons_front.js` draws the bare `#commons`: the header and Sam's lede, the Phase 1 Dates widget and its daily chart, Needs you, the cards in Collect / Curate / Connect and the Plan (fold keys
in `cplCommons.fold.v1`; their current shape is the clarity paragraph below), the Building, More collection detail and scorecard lines. College Data Collection moved to
`#collect` (`tabs.js` folds it into this tab and rewrites every old `#commons/data...` address); the earlier first view
stays at `#commons/details` under `cplCommons.detailsOrder.v1` / `detailsFold.v1`.
Figures with no source on main sit in `ASKED`, each named. **NEXT:** the open data questions
on the ask (the 6-college status file against 0 blocked, the kinesiology rulings, the readable-course count, a COCI-only
recount); the generators' `#commons/data` links to `#collect`. Guard `tests/commons_front.test.js`. **DECIDED** `d-commons-front-page-routes-3554`, `d-commons-front-card-layout-3554`.

**LIVE (PR "Commons page clarity", Sam's eleven asks of 2026-11-21):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** a per-college credential count for the CDC card's third line; the readable-course count so SLOs and objectives join the collection date; `commons_handover_summary()` carrying the term our reader names.

**LIVE: Needs you, one path per item, a way back, live saves (#3570 `c2ef4ce1`, S687):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (plain session, 2026-11-20)*. Guard `tests/commons_needs_you.test.js`. **DECIDED** `d-commons-needs-you-ranking-s687`.

**LIVE: Course Outline and Catalog Fixes Needed (Sam's work order, 2026-11-20), met by the front page (S737 read):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. No NEXT stands.

**LIVE: hand it over in place, slice 1 (S692, #3608; S693):** the paragraph and its eight-item NEXT, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*; the pickup: [`reference-commons-hand-over`](../../kb-notes/reference-commons-hand-over.md). **NEXT (1):** find why `handover-try-link` answered 503 to Sam's three presses (read the function's log after the next press, then set or renew `HANDOVER_DISPATCH_TOKEN`).

**RULED (Sam, 2026-11-20): *no longer offered* and hand it over in place:** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S700 checkpoint)*. `r-no-longer-offered-sam-2026-11-20` (nothing is set aside until the term reports and the catalog check exist), `r-hand-over-in-place-sam-2026-11-20`; **DECIDED** `d-college-opens-cdc-panel-2026-11-20`.

**LIVE: Needs an M-ID, the one gap pile, the Closest M-ID column and Assign from the panel (S693, S694):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S700 checkpoint)*. Guards `tests/coci_list_needs_mid.test.js`, `tests/closest_mid_links_test.py`, `tests/coci_list_assign.test.js`, `tests/assign_from_panel_build_test.py`. **RULED** `r-mids-first-then-course-exhibit-titles-sam-2026-11-20`, `r-closest-mid-column-sam-2026-11-20`. **DECIDED** `d-joined-course-keeps-the-mid-row-2026-11-20`, `d-assign-first-slice-existing-only-2026-11-20`. **NEXT, in order:** (1) the pile mint's next steps, below; (2) Jev as the second stage, a same-course yes or no on the top candidates (`kb/_jev_harvest.py` is the repo's Jev caller); (3) SLOs and objectives in the score where `course_outcomes` holds them.

**LIVE (S723 to S730): the Commons top, the Courses List's Common subject in doubt and its bottom bar, Gather and its saved filters, the adapt gather (34 merges, 133 moves; `f-adapt-gather-landed-s729`), Common and Local course rows, a card's title folding the page (`#commons/card/<key>`) and Needs you folding to its item:** the paragraph as it stood, every DECIDED and guard named, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S736 checkpoint)*. **NEXT:** the nightly auto combining that reads saved filters (its confidence score first); the SLOs and objectives look-in and the add bars (each a new write surface, Rule 10 a3); mount a list under the trail once one renders into a given container; Subjects, Credit Recommendations and Exhibits on the anchor pattern; Sam's remaining doubt rulings; "Noncredit Course for MUS 15" into the review file's held list; "2 Rename batch" to curator work. ESL: the monthly pass after 2026-11-29.

**LIVE (#3893, S736; S746): the lightning round, `#commons/subjects/rapid`:** the paragraph as it stood, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** a session-start read of `procedure_note` rows with act true.

**LIVE (#3921, S745): Connections, the outside tools:** the paragraph as it stood, its RULED rows and sketch links named, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** the CVC sketch once Sam sends his saved search; send the three request drafts (vault note of 2026-11-27) on Sam's word; then a partner chip on the live cards.

**LIVE (#3928, S746; #3941, S747): the Commons click-through agrees with the List (#3555):** the paragraph as it stood, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** close #3555 once a run comes back clean; if the fail landing misses again, read the run's `out/commons_clickthrough.json`.

**LIVE (#3976, #3978, S755): the Commons follows the data** (Needs you counts the 57 held courses a decision frees; the census writes the clock's headline day; the front page reads committed files; `COCI_ONLY=713` stays asked): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S756 checkpoint)*. **DECIDED** `d-census-writes-headline-s755`.

**LIVE (#3979, #3980, #3985, S755): the Los Angeles district's course outlines are loaded** (9,833 outlines, 19,187 rows at 9 colleges; the eLumen reader `kb/_laccd_elumen_read.py`, roads `laccd` and `guest`; the `confidence` and `flags` migration): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S756 checkpoint)*. **RULED** `r-laccd-outlines-public-elumen-library-sam-2026-11-28`; **MILESTONE** `m-laccd-outlines-loaded-s755`.

**LIVE (#3981, S755): COR still needed** (`#collect/outlines-blocked`, every college in one group A to J by `kb/_cor_still_needed.py`; the proposed registry values in `cor_needed.proposed_registry` are **not applied**): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S756 checkpoint)*. **RULED** `r-cor-wording-and-cor-still-needed-sam-2026-11-29`, `r-elumen-guest-access-as-delegate-sam-2026-11-29` (COBI may use eLumen's guest sign-in as Sam's delegate; no other bot may).

**LIVE (S756, SkyTern, Sam's plain session of 2026-11-29): the eLumen guest road, first tenants.** #3990 read and loaded Bakersfield: 1,579 outlines, 3,110 `course_outcomes` rows inserted (receipt `kb/receipts/course_outcomes_elumen_bakersfield_46311209820.json`); scores 95 x933, 90 x6, 70 x20, 30 x617, 0 x3, the three hard stops skipped. **RULED** (restated by Sam): a 30 loads with its flag; only a hard stop stays out. On `claude/s756-elumen-guest-seven` (run 46312672023, no PR at the checkpoint) West Valley 1,958 rows, De Anza 3,571, Marin 2,289 and Solano 1,800 are loaded with receipts. De Anza puts 1,280 of 1,786 courses at 30: its D-prefixed codes (ACCT D001A) miss the active-program join though they carry a control number. Marin has 203 hard stops (no SLOs and no objectives). A load changes what the Commons reads, so the PR rebuilds the Commons data, as #3990 did.

**LIVE (#3989, S756): the Subjects course panel has a file for every college** (116, from `kb/status/local_subject_titles.json`), with units, TOP and control number columns; CIP shows only where a course carries one (none today). Sam's ask; it ended 97 panels' 404s.

**HOLD for Sam (#3992, S756, head `4faff08e`): the Jobs sidebar replaces Needs you** (his mock of 2026-11-29; never merged before he looks). Job 1 reads *Pick a common subject code* in the job, the card link and the view title; the held view leads with 23 codes and 57 courses, the 1,394 and 432 after; shell-only codes last; row numbers kept. Bakersfield's stuck-outlines verdict lifted (count 8); the LA library marked live, its `replaces` reading "which COBI has not read." **DECIDED** `r-commons-jobs-sidebar-one-name-one-click-sam-2026-11-29`. Open for Sam: the full-count line still says "courses the M-ID mint holds". The auto permission check denied a local web server and headless screenshot of the PR; recorded, not routed around.

**NEXT, course outlines (S756), in order:** (1) **the eLumen guest road:** finish `claude/s756-elumen-guest-seven`: Antelope Valley, Porterville and West Hills Lemoore were still reading at the checkpoint; load each with `.load host=elumen_<tenant>` one push at a time, then open the PR with the Commons data rebuild. Then De Anza's D-prefixed codes against the active-program join (1,280 at 30), the 5 shells, the possible views. (2) Apply #3981's proposed registry values (7 A hosts, De Anza, 6 E routes) through a Rule 10 receipt; Desert's, Mt. San Jacinto's, Cerro Coso's and Lassen's domains come from Courses' trial notes. (3) Los Rios program-page SLOs (4,137 of 4,249; Courses' files are on its machine, not in the repo: re-read or get the JSONL); the six new COR readers (Long Beach City, Foothill, Desert, Mt. San Jacinto, Cerro Coso, slowly for POST, Lassen); Columbia's and Contra Costa's comment objectives at confidence 50; curriQunet report IDs (Gavilan, Reedley, Butte). (4) Call 10 (`r-slo-gates-to-bars-restart-nightly-sam-2026-11-28`): the SLO gates become bars, then the nightly SLO read restarts, on a `claude/slo-*` branch. (5) #3992 waits on Sam. **Holds:** Mt. San Antonio's WebCMS waits on Pedro (Sam asks Nov 30); North Orange is Sam's. The Default environment allows `portalapi-laccd.elumenapp.com` and eLumen's `bakersfield`, `portalapi-bakersfield`, `api-prod`.

**NEXT, Commons Clarity (Sam's recommendations of 2026-11-28, `r-clarity-recs-after-remint-sam-2026-11-28`; the re-mint #3958 merged 2026-11-28, [`common-subjects-reference`](common-subjects-reference.md)):** (1) **DONE (S755, #3976):** Needs you counts the 57 held courses a decision frees; the promised *432 to about 137* mixed in the untitled-codes count (lessons, *S755*); (2) a person's save reads *Saved by you, goes live in tonight's update*, and procedure notes show; (3) a Needs you item opens its queue, with *Back to Needs you* (this settles S747's held item 2); (4) the Exhibits issuer and training-site lists that show *0 of 0*. Still open from S747: where Sam saw 514 against 433 (not reproduced). **DONE (S747, #3938):** Exhibits' *Back to CPL Commons*; *None held*. **FILED (S749,** receipt `kb/receipts/sam_morning_rulings_ccr_exhibits_2026-11-28_s749.sql`, cohort `sam-rulings-s749@bot`): Sam's four CCR doubt cards with a procedure each (`r-ccr-procedures-firstaid-sport-pe-recr-sam-2026-11-28`: KINE M1142 to Health, M1553 stays, M1568 to PEDS, M1762 to RECR) and four Exhibit titles.

**LIVE, first record: the pile mint (S694 #3621, S695 #3626; plans `kb/pile_mint_out/`):** `LSKL M9004`; the paragraph as it stood, its DECIDED rows named, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S746 checkpoint)*. **NEXT:** (1) the 168 other tutoring titles: 76 that name a subject to Assign under `LSKL M9004`, 70 that prepare tutors as a later LSKL mint, 22 for a person; (2) a Common SUBJ per local subject code for the rest, worked from `#commons/subjects/held`, saved in `kb/reference/subject_discipline_map.json`; (3) *Propose a new M-ID* in the panel, on this apply; (4) the state course list is a May export that no workflow rebuilds.

**LIVE: Subjects, by confidence (#3620 to #3771; #3655 is the brief):** the paragraph and its six-item NEXT, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT (1):** carry derived titles into `kb/status/local_subject_titles.json` as their own column (never `printed_name`), so the committed totals agree with the page; the rest in order there.

**LIVE (#3743, #3748, S719): every Commons card but Plan takes the Subjects card's design:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** College Data Collection's stuck colleges live, and the CR Progress view reading the same live count as the card.

**LIVE (S711): outlines to find by hand,** `#collect/slos` (Sam's ask, 2026-11-23): `kb/_outline_hunt.py` → `kb/status/outline_hunt.json`, nightly; rule `d-outline-hunt-ranking-s711`. Guards `tests/outline_hunt_test.py`, `tests/commons_outline_hunt.test.js`. **LIVE (S712):** a course opens its hand-over pane (`#collect/slos/outline/<college>-<code>`), Previous and Next, and its row shows what was handed over (`d-outline-hunt-handover-in-place-s712`). **NEXT:** load each outline Sam hands over or drops, rerun the compare and the list.

**Older records, all standing** (S417 to S683): the pointer line and its DECIDED rows, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S746 checkpoint)*. **NEXT:** on the deployed tab, check that a college's `course_outcomes` rows carry its college name; Subjects' 93 stray codes stay with the curator.

**The restricted tables (S660) and the College Collections ETA (S661, #3371 to #3373):** the two paragraphs as they stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*. **FINDING** `cdc-restricted-tables-read-by-team-phrase-s660` is the org-and-phrase lane's call; **DECIDED** `d-eta-clock-reads-files-s661`; **RULED** `d-eta-date-controls-are-chips-sam-s661`. **NEXT (the data dashboard):** MIS course matches and COE regional demand, each after a definition of the per-college figure; Copper Mountain's registry `catalog_url` at its next capture; the Coming next items as their sources exist; the College view on Sam's word.

**S680 (2026-11-18), discontinued programs and the Spend line (#3491, #3503):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*. **RULE (stands):** a PR that changes what the Commons data reads rebuilds `commons_data.json` in the same PR. **NEXT:** add that check to `scripts/check_generated.sh`; Sam's billing paste after Nov 15; `tests/course_outcomes_objectives_standing_test.py` in `course-outcomes-load.yml` before its load step.

**S683 daytime (#3517):** the paragraph as it stood, its NEXT included, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S701 checkpoint)*.

**NEXT:** (1) the ASE slice's public copy on the Credential Catalog; then CompTIA, the American Welding Society, NCCER, military. (2) From the path mock (https://claude.ai/artifact/PYzUNKC3Ni6F8nhbcKdSr9): Teach a rule on every reference; the confidence count for the Course auditor, which needs a receipt of what the auditor scored before a person changed the card (none is committed today); the other references' paths; then every Commons view on the `--cmn` tokens. Data sources: [`data_sources`](../data_sources.md). When a Progress card reads *Could not be read*, check the `coci_college_programs` read first (it once answered 500).

**IN PROGRESS: the Common Course Reference tab retires into the Courses List (SkyJujube, 2026-11-04; #2776):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*. **NEXT:** the ways in, then the auditor's other triage tags as List filters, then delete the tab and its `uc_*` suites. Handoff: `docs/courses_retirement_handoff.md`.

**M-ID re-clustering Step 1, the identities map and Honors steps 1 and 2:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S745 checkpoint)*.

**LIVE: rules G and M last in the confidence scorer, and their apply (S683, #3513; #3529, S688):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** rule G's `--fill-members` dry run, then the apply with `--expect` its own count, committing `kb/coci_minted_courses.json` with the receipt.

**The CCR seed re-check (ruling 4) and Discipline in doubt (S614, #3025; `#coci-lookup/list/doubt`):** both stand; the lines as they stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*.

**RULED: every Commons view in Malone's look, and the path (Sam, S573, 2026-11-04):** [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*; its NEXT is (2) above.

