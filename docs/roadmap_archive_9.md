---
title: CPL Project Tracker — Roadmap Archive, part 9
date: 2026-12-03
tags: [archive, roadmap, project-memory, session-history]
related:
  - docs/roadmap_archive.md (part 1)
  - docs/roadmap_archive_8.md (part 8, near the 150 KB archive budget)
status: archive
---

# Roadmap Archive, part 9

Opened on 2026-12-03 (S766 checkpoint) because part 8 neared the 150 KB archive budget. Text here moved verbatim from
the lane file it names.

## Moved from lanes/skyview-ccr-interface.md (S766 checkpoint, 2026-12-03): Sam's three rulings of 2026-09-22

## Sam's three rulings of 2026-09-22

⚠️ **TWO OF THESE THREE WERE ALREADY BUILT WHEN SAM RULED ON THEM (verified
2026-09-22, open-asks sheet items 14-16).** They stayed on this list after the
work landed, so the sheet carried them to him and he spent a ruling on each.

- **① the statewide treatment — ALREADY SHIPPED.** `ccr_universe.js` draws the
  second ring today, and its comment cites the ask by date: *"A statewide
  exhibit wears a second ring (Sam, 2026-09-10: 'shown visibly on the sky') — a
  mark, not a color, so it reads by day and by night; the word rides the label
  and the card."* The word is on the label (`nd.sw` in the head line) and on the
  card. Sam's ruling — a persistent mark on the node — describes what exists.
- **② the `sierra_guidance` CHECK constraint — ALREADY ALIGNED.** Read live:
  `sierra_guidance_surface_ck` allows `my-college · cobi-assistant · public ·
  fact-sheet · memory-autogen · memory-briefing · gr-analysis · skyview-ask`.
  There is no migration to run and no save failure to fix.
- **③ the phone opening — DONE (S301, 2026-09-29).** See below.


③ **The opening width on a phone — RULED "narrow" (Sam, 2026-09-22), DONE
(S301, 2026-09-29).** Measured on the served page at 390×844 (`__ccrSkyAcross`,
`skyWindow`): the stereographic scale is proportional to the canvas's width, so
188° across drew 100 of the 117 islands in view with no stars, and cut 11 of 17
names at the edges. Every island in view shows its stars at 75° and narrower,
through a turn of the sky; 80° loses 10 of 43. Narrowing alone never fixed the
names: about half ran past an edge at every width.

So a phone (a viewport under 700px) opens at the desktop opening's SCALE, 65°
across at 390px (31 of 31 with stars), and a name there is drawn whole or not at
all. At 700px and wider the opening stays 188°. The test reads the viewport,
because the canvas has not settled when the view resets (a tablet read 489px). Screenshots before and after: the S301
session note. Mechanics: [`skyview_invariants`](../skyview_invariants.md).

⚠️ **Measured, not changed:** a 768px tablet still opens at 188°, where the
center islands sit below `NODE_ZOOM` (the scale there is about half the
desktop's), and the desktop cuts 6 of 34 names at 188°. The phone rules would
apply to both unchanged; neither was in Sam's ruling.

## Moved from lanes/commons.md (S766 checkpoint, 2026-12-03): S765's runner fix and Mt. San Antonio's outlines

**LIVE (S765, SkyPetrel, 2026-12-02): the migration runner keeps the new row on an UPDATE.** #4090's guarded UPDATE did not take: the runner's backup trigger ended `return old;`, so it wrote the old row back while the count net and the receipt read applied. **#4092** (`e02e95a0`) returns OLD on DELETE and NEW on UPDATE (`tests/supabase_migrate_test.py` 128 of 128 on a local PG16) and re-applied the rename: run 46983652023, receipt `kb/receipts/migration_s765_asl_beginner_reapply_46983652023.json`, read back "Elementary American Sign Language 1". **NEXT (migration-runner follow-ups):** COBIx's non-blocking check on #4092: after an UPDATE file, the runner fails when any backup row still equals its live row (the old row written back); [`data_write_rollback`](../data_write_rollback.md), *Follow-ups*.

**OPEN (S765): Mt. San Antonio's course outlines from Pedro's WebCMS extract.** **#4096**: 2,086 objective rows, 60,655 items, the gzipped source under `kb/reference/mtsac/`; a course with no program record loads flagged `not_in_program_records`. **NEXT, after it merges:** a live SELECT, then commit `kb/course_outcomes/.load` (host `mtsac_webcms`, kind `objective`), then a SELECT after; then the `kb/cor_routes.json` note. **Then the SLOs:** 2,104 outlines fetched, 1,348 with SLO text, load as kind `slo` under the same `course_code` and `source_url` in their own PR. The fetch sits in the session scratchpad (`slo/mtsac_slos.json`), which does not survive; if it is gone, re-fetch with `read_slos.py`'s logic (`www.mtsac.edu` is on the environment's allowed hosts). **The programs of study, the next PR after #4096:** built on `claude/s765-mtsac-pos` @ `c28c043c`, no PR yet; the dry run matches COBIx (293 read, 9 collapsed, 284 to load). Two migrations through `.apply`, one per merge or apply run: the INSERT-only table `program_webcms_extract`, then the load (`284 max`), the SELECTs before and after in its receipt's `live` block; the flag counts that differ from COBIx's note are in handoff 766. Three hunt rows, recheck 2026-12-09.

## Moved from lanes/program-requirements-harvest.md (S766 checkpoint, 2026-12-03): S765's posts

**S765's posts** (SkyPetrel, Sam's plain session of 2026-12-02): **#4089 merged** (`735eb7a9`). **#4094, open** (head `ce6dcbdf`, waiting on COBIx's re-review): the Programs lightning round's item 1, all three buckets. Bucket a, 380: 222 pinned; 158 with no pin, each under a hunt row (`page_held` 97, `pdf_page_candidate` 29, `other_college_page` 21, `weak_heading` 11). Bucket b, 134 flagged `coci_only_not_in_catalog`. Bucket c, 187 as 21 hunt rows, plus one row for the 18 short-listing programs (Irvine Valley, Feather River, San Bernardino Valley); recheck 2026-12-09. **The paid read** of the first 233 pins: 35 sequential runs from `claude/s765-item1-paid-read`, $16.47, first run 46984555809; its records commit to that branch and reach `main` in their own records PR after #4094 merges, a PR that names the 11 `weak_heading` pins it still read. Lessons: [`commons_lessons`](../../commons_lessons.md), *S765*.

## Moved from lanes/cer-procedures.md (S766 checkpoint, 2026-12-03): the S683 to S698 records

**#3472 closed, carried by #3515:** one re-point list keyed by MAP exhibit id and local title (`kb/exhibit_repoint_list.json`) and `--pairs` in the reviewed apply, with undo. Its S679 DECIDED lines stand: a key a re-point creates is written `slash_titles.ruled_form`; a C-ID descriptor title keeps its slash; a name the rule holds for two whole names goes to a person. Both paragraphs as they stood: `docs/exhibit_canonicalization_lessons_archive.md`, *Moved from the lane (S683 daytime checkpoint)*.
**MERGED: #3515 at Sam's go (`main` f0f51081, with #3472's pair list):** blocker rules 1 (`cert_twin`) and 2 (`left_keep`) as pair rows in `kb/exhibit_blocker_rules_list.json` (`kb/exhibit_blocker_rules.py`). Rule 1 re-points 95 of 121 pairs to 76 twins; rule 2 keeps 75 of 95; Sam's pile goes from 397 to 216 once applied. Nothing is applied, and the apply refuses a stale list. A Rule 10 plan covers 71 `_LEFT_MAP::` keep rows under `exhibits-rules-s683@bot`.
**MERGED: #3520 (`main` 45d28491):** `cer-procedures.yml` rebuilds the Side by side views (`main` had gone red after CER run 44350607385); a failed rebuild holds the review queue back and ends the run red; the tests pick fixtures by rule. **PITFALL** `p-cer-procedures-left-side-by-side-stale-s683`.
**LIVE: the Review card's two panels (Sam, 2026-11-21; `r-exhibits-review-card-sam-2026-11-21`):** chips, the set-aside line, *Course details* (with *Same subject*, #3528) beside *Exhibits*, a title's details in place, full width, and *Possible duplicate*, a flag that never merges (`KNOWN_ALIASES`): two names of one agency flag a pair only when the rest of the two titles shares a word, so two programs of one agency are left alone (`d-possible-duplicate-shares-a-word-s698`). The whole tab says *combine* (S698); a chip is a note a screen reader reads; a details read that failed is tried again when a person opens a title. `issuer_resolution.js` words and the Queue view's name are not yet reviewed for coder words. Guard `tests/exhibits_review_card_panels.test.js`. **PARKED: #3516 as issue #3522** (the Exhibits page fixes; the renamed-title decision waits on the Governance surface map).

## Moved from lanes/common-subjects-reference.md (S766 checkpoint, 2026-12-03): Sam's CTE remint intents

**RECORDED, not applied (#3991, S756): Sam's CTE remint intents** in `kb/cte_remint/intents_2026-11-29.json`: FCSH M1020 to CDEV, retitled *Care and Education for Infants and Toddlers*, never merged with CDEV M1185; BIOL M1022 to DENT, ANAT 115 and BMS 119A kept and flagged; HLTH M1157's credit courses to NRSR, noncredit out first. No M-ID or membership is written. **RULED** `r-cte-remint-both-needs-vocational-top-sam-2026-11-29`, `r-cte-remint-nc-leaves-credit-mid-sam-2026-11-29`, `i-cte-remint-three-intents-sam-2026-11-29` (receipt `kb/cte_remint/memory_receipt_s756.md`). The CTE remint 200 rebuilt on COBIx's recipe matched his (lessons, *S756*). Read memberships from `unified_courses_members.js`, never the state course list's M-ID column (FCSH M1020: 2 courses there, 35 in the membership file). **NEXT:** its dry run under the playbook ([`mid_lifecycle`](../mid_lifecycle.md)).

## Moved from lanes/commons.md (S766 checkpoint, 2026-12-03): the pointer lines

**LIVE: Course Outline and Catalog Fixes Needed (Sam's work order, 2026-11-20), met by the front page (S737 read):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. No NEXT stands.

**LIVE (#3979, #3980, #3985, S755): the Los Angeles district's course outlines are loaded:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint, second pass)*.

**LIVE (S756, SkyTern): the eLumen guest road, first tenants** (Bakersfield, #3990; West Valley, De Anza, Marin and Solano on `claude/s756-elumen-guest-seven`, run 46312672023): the paragraph as it stood, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S757 daytime checkpoint)*. **RULED** (Sam): a 30 loads with its flag; only a hard stop stays out. #3989's line moved there too.

**LIVE (#3992, S756; merged by Sam after his look, 2026-11-30): the Jobs sidebar replaces Needs you:** the paragraph as it stood, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S757 daytime checkpoint)*. **DECIDED** `r-commons-jobs-sidebar-one-name-one-click-sam-2026-11-29`.

**LIVE (#4004, merged by Sam 2026-11-30, `c8e2a2f2`): the Priority List** (the Jobs sidebar renamed; Write a Bot Prompt; the Detailed View bottom bar): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S760 checkpoint)*. Guard `tests/commons_priority_list.test.js`.

**LIVE (#4022, S758): CPL Pathways' Adopt word** (`adopt_panel.js`; Moreno Valley 30165 not verified; #4023 closed): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *(S759 checkpoint)* and *(S760 checkpoint)*.

**S683 daytime (#3517):** the paragraph as it stood, its NEXT included, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S701 checkpoint)*.

**M-ID re-clustering Step 1, the identities map and Honors steps 1 and 2:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S745 checkpoint)*.

## Moved from lanes/cer-procedures.md (S766 checkpoint, 2026-12-03): the Review card's tools

- **The Review card's tools (S705, #3687, Sam's asks of 2026-11-22):** Previous and Next move between cards and write nothing; *Undo the last save* clears a save made this visit on a card that held none; a line under the words names the title Change saves (the word reads *Change to Edited Title* once the box is edited) and the one Keep saves; *Changes this visit* lists every save, before and after, at the foot of the view; *Move the issuer to training sites* carries the issuer down (a high school or ROP) and saves it to the credential with the choice; *Edit training sites* opens the credential's issuer and sites in a side panel over the card, its top row frozen; a source id opens MAP in a new tab where Course details is not drawn; the card shows *Articulated with*, each college course and its credit recommendation, and flags an exhibit with none as not valid, for MAP team follow-up (`r-exhibits-card-shows-articulated-course-cr-sam-2026-11-22`); Course details can look in another subject (every discipline joins `kb/exhibits_review_subjects.json` at tonight's rebuild, 250 titles each). Rulings `r-exhibits-review-*-sam-2026-11-22`, `r-exhibits-look-in-another-subject-sam-2026-11-22`. Guards `tests/exhibits.test.js` (S705 block), `tests/exhibits_same_subject.test.js` (7).

## Moved from lanes/common-subjects-reference.md (S766 checkpoint, 2026-12-03): S744 to S764

**LIVE (S744 to S746): the campus letter fold, the Chabot glue fold and COBIx's subject-parse bundle** (`kb/coci_campus_letter.py`; **RULED** `r-folds-take-the-colleges-own-codes-sam-2026-11-28`): verbatim in [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S756)*.

**LIVE (S749, #3947 to #3952): titles, folds, COBI's picks and Sam's alignment** (untitled codes 1,032 to 137; 56 minted codes; HMEN stands on a memory ruling, `p-person-settled-lives-in-memory-too-s749`; the September 2026 CIP Taxonomy is the CTE authority): verbatim in [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S758)*.

**LIVE (S764, SkyPrion, 2026-12-02): the noncredit band saves release courses.** #4082 routes a noncredit course by its band's save (`for_noncredit_course` in `kb/subject_decisions.py`; Berkeley City MM/DI 550 the fixture): held 1,340 to 1,338, released 54 to 56 (Berkeley City MM/DI 550, Coastline SPED C022N). #4083 saved CCSF HLTH's Short-term Vocational band to HLSN (migration run 46956941361). **RULED (Sam, Dec 2, relayed by COBIx):** only CCSF HLTH 5000 CPR goes to HLSN; the other 11 HLTH band courses stay VOCE. It supersedes `cpr-nc-voce` for that course and the morning band save. **Live, written directly** through the connector because #4090 holds `kb/migrations/.apply`: one `course_subject_decision` row `CRS:city_of_san_francisco|HLTH|5000` (cohort `subjects-s764b@bot`), the #4083 band row deleted; receipt `kb/receipts/kb_curation_s764_ccsf_hlth_5000_only_2026-12-02.json` and the `sam_rulings` rows on main through #4091 (merged S765). **NEXT:** (1) the 63 noncredit saves (Sam, 5:41 PM PT, Dec 1; Sky note `20261201-subjects-nc-63-sky-note.md`): one load, `63 max`, keys `SUBJ:<slug>|<code>|nc:<category>`; Palomar N CTED, MiraCosta NCART stay held; adult HS* stay BSKL; NOCE BUSA is VOCE (not PR A); no key may already be a Sam save; (2) plan PR A writes `subject_discipline_confirm` as the plain string `Accounting`.


## Moved from docs/INDEX.md Update history (S766 checkpoint)

- 2026-11-30 (S758 SkyShearwater, Sam's plain session, conductor, full checkpoint with named skips): #4004, #4006, #4007 (the seven falses), #4009, #4024, #4012, #4016, #4018, #4019, #4021 merged; eleven PRs open with their merge rules; lanes program-requirements-harvest, common-subjects-reference and commons compacted under 20,000 bytes; memory draft `kb/receipts/cpl_memory_s758_rows_2026-11-30.sql` (7); handoff `docs/session_759_handoff.md` (SkyPetrel). KB notes: none.

## Moved from lanes/commons.md (S769 checkpoint, 2026-12-03): S766's Priority List and its OPEN line

**LIVE (S766, SkyQuoll, 2026-12-02): the Priority List's three pillars and the Kinesiology doubt page (#4098, `1b149980`).** Each card carries Collect, Curate and Connect marks (needs action, waits on, done) from one rule, `jobStates`; a card Sam acted on says "Sam acted on this M-D-YY" and its bot prompt is rebuilt after he acts (Sam, 3:20 and 3:22 PM PT). The doubt page carries a listed card until a person rules or curates it (`d-doubt-card-leaves-only-by-a-person-s766`), dates the ruled cards, names the similar cards' owner and recheck, adds an as-of line and the header "Dashboard last updated"; a hunt row whose recheck passed unmade states a cause and takes the 2026-12-09 floor (`d-hunt-passed-recheck-cause-and-floor-s766`). Sam's Kinesiology rulings (3:09 PM PT, `r-kine-m1656-m1806-sam-2026-12-02`): M1656 to Health (C-ID PH 100), M1806 stays Kinesiology (C-ID PH 107), loaded INSERT-only, 7 rows, cohort `sam-rulings-s766@bot`, receipt `kb/receipts/sam_rulings_kine_doubt_2026-12-02_s766.sql`. Rulings recorded: `r-priority-list-marks-sam-2026-12-02`.

**OPEN (S766):** **#4100** (`claude/s766-priority-items`): `priority_items.json` is built on main by `scripts/build_priority_items.js` in `commons-data-main.yml`, never committed in a PR; `cobi_area_bots.json` gains Viz and Connect, hunts go to Courses, sign-in to Connect with Courses assisting; the held card owners (colleges, courses-data, credentials, plan) waited on COBIx, who gave "No blockers" on head `4ba9bac1` at 01:27Z 2026-12-03; it merges after an update from `main`. **Sam, 8:16 PM PT Dec 2:** the Credentials card goes to the Credentials bot; Plan stays a COBIx and Clarity roll-up with no sweep bot (not Viz); Programs to Colleges and catalogs, Courses to Courses and M-IDs, Connect to Interconnectivity; #4100's head `37562a93` (S768) clears their `held_cards`. **#4102** (`claude/s766-cdc-bottom-bar`, head `31833af7`, draft; Sam, 3:30 PM PT, `r-cdc-bottom-bar-sam-2026-12-02`): College Data Collection as a Commons bottom bar; it deletes the cards colleges, programs and courses-data, and the new goal keys are `bar.catalogs`, `bar.programs` and `bar.outlines`. Whichever of #4100 and #4102 merges second re-keys the `cobi_area_bots.json` cards and their test. **a11y, check on main first:** the Phase 1 Dates widget's row buttons are 15px tall (under 24px) on the new bar views and on `commons-front-open` and `commons-fold`, so the finding is likely already on main (`q-phase1-row-height-target-size-s757d`), not #4102's.

## Moved from lanes/commons.md (S769 checkpoint, 2026-12-03), stage 2

**NEXT (stage 2, named, not started; COBIx's docs-coherence note):** (1) `collection_rules.md` the one home of the rules, with a `rules_coherence_test`; (2) `holds_registry.json` and its lint (Sky recommends required); (3) the memory load: supersede `d-hunt-only-still-taught-colleges-2026-11-20`, update `r-area-bot-prs-one-dataset-sam-2026-12-01`; (4) `kb/_build_dependency_map.py` reads a commented cron as a schedule; (5) area hunt readers and the quick actions; (6) a wrong-band course-save refusal test and the receipt round-trip check (COBIx on #4075); (7) audit fixes 2(c) weekly census and dated skips, 2(d) dated verdicts (lift Long Beach City and Palo Verde, recheck Chaffey), 2(e) the step 11 rule, 2(f) the 28 unscheduled workflows and program-course-fetch, 2(g) parked rows, the 27 colleges with no reread offer; (8) the quiet-blocker items (Subjects, Exhibits, Common CRs, Programs a to h, Courses a to f): the seed rows on #4077.

## Moved from docs/INDEX.md Update history (S769 checkpoint)

- 2026-12-01 (S760 SkyFulmar, Sam's plain session, full checkpoint): #4042 (main green: a missed census day no longer blanks the widget's pace), #4044, #4045 (the migrate runner's nets), #4036, #4035, #4008, #4043 (fast set, merge bot, red-main stop), #4037, #4046 (CLAUDE.md 57,197 bytes) merged; #4047 (the Commons data built on main) and #4048 open, S759's four load PRs waiting on #4047. Lanes `commons`, `program-requirements-harvest`, `common-subjects-reference`; `ci_merge_lessons` (*S760*); an *S760* section in the chain-PRs KB note; memory draft `kb/receipts/cpl_memory_s760_rows_2026-12-01.sql` (14); handoff 761 (SkyKittiwake).
- 2026-12-01 (S759 SkyPetrel, full checkpoint): #4027 the COR read ranking, #4010's 377 noncredit saves applied (receipt #4030), #4011, #4028 merged; #4043 the merge machinery open for Sam; main red on three Commons tests. Lanes `commons` and `common-subjects-reference`, the subjects lessons, new `ci_merge_lessons`, the pinned-figure KB note's fifth instance, handoff 760 (SkyFulmar).

## Moved from lanes/common-subjects-reference.md (S771 checkpoint, 2026-12-03)

**LIVE: the 20th edition and the MQ view's data (#3726).** `kb/_mq_handbook_parse.py` writes `kb/reference/mq_handbook_20th.json`
from the CO's PDF (address and sha256 recorded, the PDF out of the repo): 251 disciplines, 3 new since the 19th
(Counseling: Mental Health is printed in the master's list and missing from the index), each with its list type per CCR 53407(a)(2)-(4)
(master's 91, a degree in the discipline plus experience 20, any degree plus experience 146) and the Title 5
provisions read from printed pages 56-67 (printed page = PDF page - 6: 53410.1 licenses, 53412 to 53417). The
19th-edition `kb/reference/mq_sections.json` folds the second list into the third (`f-mq-20th-edition-vs-dataset-s717`).
`kb/_mq_view.py` writes `kb/status/mq_view.json` nightly: each discipline's list type, provisions, code and confidence,
M-IDs, vocational TOP share, local codes, noncredit categories and *To look at* (46 today: 26 list type against
vocational share, 15 names, 4 codes on a C-ID or CCN prefix attributed elsewhere, 3 new). Guards
`tests/mq_view_test.py`, `tests/csr_code_history_test.py`. Mock: https://claude.ai/artifact/SHS5eNN4nb5vLkNCzzWvVE.
The COBI view, `#commons/subjects/mq`, is live (#3745, `48d67aa4`; [`commons`](commons.md)), and Pages now
serves `kb/status/mq_view.json`. **FINDING** `f-mq-sections-still-19th-s719` (informational): the quarterly probe's
`committed_edition` still reads 19, because `kb/reference/mq_sections.json` was read from the 19th edition. **FINDING** `f-mq-sections-reread-reaches-the-vocabulary-s722`: the re-read is its own planned pass. `mq_handbook_20th.json`'s parse checks against the PDF (sha256 matches; Physics/Astronomy and Theater Arts carry one mark, master's only, where the 19th listed both), but `mq_sections.json` shares its 248 names with `mq_disciplines.json`, which about ten builders read (the discipline list, M-ID seeding, the auditor's fire-gate vocabulary), and `tests/mq_sections.test.js` pins the 19th's both-lists rows. Plan it: keep the 19th file under its own name for `_mq_view.py`'s *new in the 20th* check, map 20th names to the 19th keys, then measure each reader's change.

## Moved from docs/INDEX.md Update history (S771 checkpoint)

- 2026-12-02 (S762 SkyShearwater, Sam's plain session, full checkpoint): #4061 (PR 18; `load_overflow` live), #4063 (PR C1, the ruled marker), #4057 (PR S; 148 Subjects saves live, none skipped), #4064 (PR C2, cards read done of total), #4065, #4062 merged; one guarded `cpl_memory` UPDATE with its receipt. Lanes commons and common-subjects-reference; commons lessons *S762* (1 to 10); memory receipt `kb/receipts/cpl_memory_s762_rows_2026-12-02.sql` (4); handoff 763 (SkyNoddy).
- 2026-12-01 (S761 SkyKittiwake, Sam's plain session, full checkpoint): #4052, #4053, #4054 (the fast job's three faults), #4048, #4047 (Commons data built on main), S759's loads #4038, #4039, #4041, #4040, #4050, #4051, #4056 (the hidden-blockers sweep), #4058 (`fixes-main`); COBIx's plan filed in the vault as `04-projects/cpl-initiative/resources/20261201_cobix_consolidated_agreed_changes.md`; #4060 (PR 1, applied by run 46772133834); open #4061 (PR 18), #4057 (PR S). Lanes commons, common-subjects-reference, program-requirements-harvest; lessons ci_merge (S761) and commons (lessons 11 to 23); KB note `methodology-a-fast-test-set-cannot-see-a-new-path`; handoff 762 (SkyShearwater).

## Moved from docs/INDEX.md Update history (S772 checkpoint)

- 2026-12-02 (S763 SkyNoddy, Sam's plain session, full checkpoint; the night run S763n folded in): #4069 (PR 14) and #4073 (the compare live, AED 74 ready, 53 held), #4072 (PR 20, no wait), #4074 (audit fix 2(b)), #4075 (course saves release; held 1,340); #4076 and #4077 (hunt rows) open; #4070 closed and folded into handoff 763. Lanes commons, common-subjects-reference and program-requirements-harvest under 20,000 bytes.


## Moved from lanes/commons.md (S774 checkpoint, 2026-12-04)

**LIVE (S769, SkyKowari, 2026-12-03): Collect keeps its cards; a click opens its view in a bottom bar (#4126, `e6099210`).** Sam, 6:58 AM PT, correcting the reading of his Dec 2, 3:30 PM PT ruling (`r-sbbar-views-sam-2026-12-03` supersedes `r-cdc-bottom-bar-sam-2026-12-02`): he did not ask to move Collect into a bottom bar; a click that opens a new view opens it in a side or bottom bar on the page. The Collect column (Colleges and catalogs, Programs, Courses data) is back beside Curate and Connect; #4102's sticky Collect bar is gone. A Collect card's figure or College Data Collection link opens the detail view (Colleges, Catalogs, Programs, Outlines, Sources, More, the college picker) in `#cmf-cview` at `#commons/bar/<tab>[/college/<slug>]`; the page never changes. Goals, `cobi_area_bots.json` owners and `build_priority_items.js` are back on the card keys. Each other Commons card converts at its UI pass. Guards: `tests/commons_collect_view.test.js`, `r-sbbar-views-sam-2026-12-03` in `kb/_docs_audit.py`. **OPEN #4128** (`claude/commons-cview-links`, `94eca2f5`): the per-college line opens `#commons/bar/colleges/college/<slug>`, More and the Colleges method link go to `#commons/bar/more` (V8); merges as it stands on green `test` and COBIx's No blockers on its head.

**LIVE (S769): "Sam acted on this M-D-YY" reads durable records (#4123, `da22a83f`).** The Priority List and the cards draw the marker from `kb/ccr_doubt.json` settled entries (doubt acts), the statewide rulings (on the Subjects card) and exhibit saves (`jobActs`), so it survives a rebuild. Guard `tests/commons_acted_durable.test.js`. #4124 (`78619c80`): a folded hunt seed only lowers `recheck_on` when it is past `recheck_was`.

**LIVE (#4141, `baee2698`, merged by the COBIx workflow 22:55Z 2026-12-03, S771): Butte outlines and the misfiled SBCC rows** (built S770). It stops an Objectives heading reading as SLOs (`objectives_lead_in`, which also corrects stored census rows for Butte, Chabot, Las Positas, Palomar and Shasta without moving their read routes); gives a college at the index step an `outline_index` hunt row (Butte, Reedley); counts a census-public source with no link and no SLOs as `source_found` in COR still needed; says "loaded" on an `outline_reread` row only where the live count holds an SLO; and moves Bakersfield's ART B38 (ids 77379, 77380) off SBCC, with the eLumen reader fixed at its source (`scored()`). Butte's report-ID probe and objectives load (item 1) are not started: the sandbox cannot reach butte.curriqunet.com, so it runs through `kb/course_outline_index/.run` in CI. #4127 and #4128 merged.

## Moved from docs/INDEX.md Update history (S774 checkpoint)

- 2026-12-02 (S765 SkyPetrel, Sam's plain session, full checkpoint): #4091, #4090, #4089, #4092 (the runner's backup trigger returns NEW on UPDATE; the ASL rename re-applied and read back), #4093 merged; #4094 (Programs item 1), #4095 (Library part A), #4096 (Mt. SAC outlines) open; the noncredit pair table ready; lanes program-requirements-harvest, commons, nc-learning-partners, library; KB note on count checks; handoff `docs/session_766_handoff.md` (SkyQuoll).

## Moved from lanes/cer-procedures.md (S775 checkpoint, 2026-12-05)

**IN FLIGHT (S766): credential cleanup batch 1, `claude/s766-credential-cleanup-1`** (COBIx's batch): the `issuer_key` acronym collapse (227 pairs), `industry_cer_join_check` (16/8/8), retiring 23 stale `credentials.json` keys, a link checker, hunt rows H1 to H9. **Sierra's 89 ghost rows:** the plan only (`kb/receipts/chatbox_ghost_delete_2026-12-03T00-41-15Z`); the ruling is Sheet 183 card 6, Nov 12 (receipt `chatbox_ghost_delete_2026-11-12T13-37-23Z`); COBIx read its scope on Dec 2 as covering them (`r-sierra-ghost-delete-89-sam-2026-12-02`). The APPLY (`confirm_count=89`, `allow_unaliased=false`) is the conductor's after COBIx checks the plan, in a window between the 06:17, 09:17 and 12:17 UTC rebuilds.

**PARKED: #3482 as issue #3524 (PR closed, branch kept):** the shared `combine_guard.js` for the tab's five writers. **DECIDED (the S679 conductor):** an untyped title takes the two-press check, never a silent pass.
**#3472, #3515, #3520 and the Review card's two panels** (`r-exhibits-review-card-sam-2026-11-21`; `d-possible-duplicate-shares-a-word-s698`; `p-cer-procedures-left-side-by-side-stale-s683`; #3516 parked as issue #3522): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S766 checkpoint)*.
**Re-analysis (first run S626, 2026-11-10):** a press of the List's re-analyze box runs the checks (`kb/_exhibit_reanalysis_checks.py`), then the Jev runner (`typesafe-smoke.yml`, input `reanalysis`); Sheet 180's rulings are carried out. The record moved verbatim to `docs/cer_v2_redesign_lessons.md`, *Moved from the lane (S639)*. **NEXT:** the next request runs both.

## Moved from lanes/common-subjects-reference.md (S775 checkpoint, 2026-12-05)

**DONE, LIVE (#4183, S774; supabase-migrate run 47385210954): job 6 C4** (Sam, 2026-12-04 7:30 AM PT, `d-huma-counseling-move-sam-2026-12-04`: *"approved to move to Counseling/Human Services, after you check the other colleges' members for any that are true Humanities. Keep those in Humanities and list them in the PR. College local subject codes stay unchanged."*). 8 `field=discipline` Counseling rows, cohort `subjects-s774-c4@bot`, on HUMA M1001, M10AD, M10AG, M10AM, M10BH, M10BI, M10BJ, M10BK (the rest of M10AA..M10BK merge into M1001); 11 members are true Humanities or speech and stay. Live SELECT 2026-12-04T17:30Z: all 8 rows. Receipt `kb/migrations/2026-12-04_s774_huma_human_services_counseling_receipt.json`; undo: its rollback file (delete by the cohort). Local subject codes unchanged.

## Moved from docs/INDEX.md Update history (S775 checkpoint)

- 2026-12-03 (S766 SkyQuoll, Sam's plain session, full checkpoint): #4097, #4098 (Priority List three-pillar marks, the Kinesiology doubt page), #4099 (SkyView's college filter) merged; 7 `kb_curation` rows (`sam-rulings-s766@bot`); open #4094, #4096, #4100, #4101, #4102; lanes compacted into the new `roadmap_archive_9`; handoff 767 (SkyNumbat).

## Moved from lanes/cer-procedures.md (S776 checkpoint, 2026-12-05)

## The Credentials area cleanup (S766, 2026-12-02; COBIx's audit on main 24fa1204)

- **Issuer key (catalog) and issuer links (S766):** `issuer_key` merges only the pairs in `kb/reference/issuer_key_merges.json`; `kb/_check_credential_links.py` flags, never deletes. Verbatim in `docs/exhibit_canonicalization_lessons_archive.md`, *Moved from the lane (S774 checkpoint)*.
- **Industry/CER join check:** `kb/reference/industry_cer_join_check.json`, keyed by issuer and name (never ITC id): 16 in_map, 8 related (out of MAP, off the `not_in_map_shares_cer_title` flag), 8 person (hunt row `hunt-credentials-x1-review`).
- **Retired keys:** the 23 `kb/credentials.json` keys no unified title maps to moved to `kb/credentials_retired.json` (records intact; 16 carry map@rccd.edu reviews). `kb/credential_review_overlay.json` and `kb/unclassified_assignments.json` still name some; untouched.
- **Sierra ghosts:** plan `kb/receipts/chatbox_ghost_delete_2026-12-03T00-41-15Z` (89 ghosts, 84 aliased, 5 not); the apply (confirm_count=89, allow_unaliased=false) waits on COBIx's read of the plan. Hunt rows `hunt-credentials-*` (8) sit in `kb/reference/area_hunt_seeds.json`.

**LIVE (S679, #3477 `ed6b1162`):** `scripts/daily_build.sh` runs `kb/_apply_left_map.py --live --apply` nightly before
the reference bake; it writes repo files only (`kb/unified_titles.json`, and a `kb/receipts/left_map_apply_<stamp>.json`
carrying `before_left_map`), and a failure keeps yesterday's links and turns the run red after the push. The newest
decision per title is in force; undo is a newer `keep` row, never a `git revert`. Each undecided leftover row also
offers Rename and Combine on its canonical title. **DECIDED (the S679 conductor):** Move and Remove only on a title
nothing uses; a used title takes Keep, Rename or Combine, and the apply holds a saved Move on a used title.
**DECIDED (the S679 conductor, the third-round redesign):** every fold goes through one choke point (`foldWrite` for a
single fold, `foldGate` for a save that folds many, both reading `foldLanding` along `listChainPath`); it fails
closed while the CPL types are unread, keys the second press per surface and pair, and logs an override as a
`cpl_type_group_override` row. The build detail as it stood: `docs/exhibit_canonicalization_lessons_archive.md`,
*Moved from the lane (S679 checkpoint)*. Tests `tests/exhibits_list_left.test.js`, `tests/left_map_build_test.py`.

**LIVE (#4185), batch 1:** issuer families ICC to CBIT and IAI to CRIM in `kb/reference/issuer_family_subject.json` (15 credentials). IBEW and the Iron Workers were tried and removed: colleges credit their lineman, wireman and Level titles to CNST, HVAC and WEXP courses, so a family would hold those titles for a person. **LIVE (#4200, S775): the fill resolves folded disciplines.** `kb/_exhibit_subject_fill.py`'s `Reference` resolves a discipline through `kb/_alias_canon.py`'s `alternate_to_canonical()` when the CSR does not key it: the subject map (`kb/reference/subject_discipline_map.json`) names official MQ disciplines, folded alternates among them (Theater Arts, Physical Education, Dietetics/Nutritional Science; 26 codes), while the CSR keys the canonicals (Drama/Theater Arts, Kinesiology, Nutritional Science/Dietetics; `kb/discipline_aliases.json`, Sam 2026-09-08). Offline plan: 4 more fills (Introduction to Dramatic Arts, Musical Theater Workshop 1 and Theatre Arts to THTR; Rotations in Supervised Practice, Level A to FDNT), no existing fill moved. Guard: `tests/exhibit_subject_fill_test.py` "Fitness Folded". **Batch 2 finding (S775):** of the 368 worklist titles left, 349 have no signal (no college course credited and no issuer family), and no issuer family fits the rest: UA Journeyperson votes HVAC 24 against PLMB 22 (as IBEW does), and DANTES/DSST, NCCER and IBO span disciplines. Batch 2 was the rule fix above, not a family.

## Moved from docs/INDEX.md Update history (S776 checkpoint)

- 2026-12-03 (S767 SkyNumbat, checkpointed by S768 SkyBilby, light): #4108 (the false Citrus copies of College of the Desert courses) and #4105 (SkyView batch 1) merged; S766's checkpoint #4103 carried with COBIx's nine items fixed (the re-mint hold as a hunt row, the 4:23 PM attribution, the memory dump, S766's rulings in `sam_rulings.md`); handoff 768.

## Moved from lanes/cer-procedures.md (S776 Dec 7 checkpoint)

## Exhibits production filing, note 1 of 3 (S776, 2026-12-05; COBIx's relay of Sam's Dec 4 5:03 PM PT approval)

**LIVE (#4206, applied):** Sam's 557 common exhibit title changes are one ruled plan,
`kb/cred_rename_plans/2026-12-04_exhibit_common_titles.json` (`exhibit-common-titles-2026-12-04`; CSV
`kb/reference/exhibits_production_2026-12-04/title_changes.csv`; builder `kb/_build_exhibit_common_titles_plan.py`;
test `tests/exhibit_common_titles_plan_test.py`). `cred-rename-apply.yml` `only_plan` run 47472089763 landed 6611823f
(receipt `kb/cred_rename_out/2026-12-05/`; undo `kb/_cred_rename_undo.py kb/cred_rename_out/2026-12-05`): 555 applied,
1 held (*ASE Bundle — A6 or T6 + L3*, below), G0032 done through its Review card. 1 of 519 `kb_curation` moves hit 409:
the *Automotive Maintenance & Light Repair* issuer override (Santiago HS) against the new key's row (Summit HS); the page
shows Summit. Which school is Sam's or COBIx's call, left as it stands (`d-automotive-issuer-left-s776`).
**LIVE (#4208):** the 4 held Review-card titles as `_UNCLASSIFIED::` `unified_title_assignment` rows under
`exhibits-production-s776@bot` (`kb/migrations/2026-12-05_s776_exhibit_held_card_titles.sql`; run 47474724886, verified
live 4/4; `d-exhibit-held-cards-via-cer-assignment-s776`). #4210 records `verified_live` on the receipt.
**IN FLIGHT (#4211, `fixes-main`):** the apply turned `main` red (9 tests pinned renamed titles or pre-apply state); the
fix reads titles through the moves (`tests/lib/title_now.js`, `tests/lib/rename_rewind.py`;
`d-tests-read-titles-through-moves-s776`); tests only.
**DECIDED (Sam, Dec 4 8:12 PM PT, relayed by COBIx):** the held entry becomes exactly *ASE Bundle: A6 or T6 + L3*, not
folded into his Nov 17 saved *ASE Certificate Bundles: A6 or T6 + L3* (no exhibit carries that one).
**NEXT:** (1) #4211 to review when `test` passes; (2) after the 2026-12-05T07:47Z CER run, confirm the 4 assignments
folded and the dashboard shows MAPICI-AAPF-1-001, MAPMM-HW&E-1-001 and MAPCXH-IAMI-1-001 under final titles; (3) the ASE
plan `kb/cred_rename_plans/2026-12-05_ase_bundle_a6_t6_l3.json`: an entry field naming the one stored value it overrules
(`"overrules": {"unified_title_override": "ASE Certificate Bundles: A6 or T6 + L3"}`), honored by
`kb/ruled_renames.overlay()` on that exact value only, and an earlier plan's entry whose old title a later plan names
reports done (*superseded by <plan_id>*); the two exhibits MAPCXI-ACAO-1-001 and MAPICI-ACAO-1-001 still read the dash
title; (4) note 2 of 3, the common subjects (250 delta rows; the CSV was not uploaded to the session); (5) note 3 of 3,
CIP (`cip_override`, 19 rows; branch `claude/exhibits-note3-cip`, a new write surface through
`kb/governance_surface_map.json`). Specs: `docs/session_777_handoff.md`.
**REFERENCE (Dec 5 delta, note 3 of 3):** `kb/reference/exhibits_production_2026-12-05/never_reflag_pairs.csv` lists the
look-alike titles the Exhibits bot does not flag again (34 rows, one per flagged group, about 17 pairs); nothing reads it
and nothing writes from it. On 30 rows the Exhibits bot removed the flag itself after Sam named only Micro and
Macroeconomics, and the status says so; Sam kept the last four (two pairs) separate. `fold_sets.csv` beside it (39 sets,
89 groups) is read by `tests/exhibit_fold_sets_test.py` only; the six sets with two subjects stay held.
**DECIDED (Dec 6, Sam "ok as built"):** 84 subject corrections, `exhibits_production_2026-12-06/subject_corrections.csv`, load via `filing=corrections_2026-12-06` (`exhibit-subject-corrections-s776@bot`).

## Moved from lanes/commons.md (S776 Dec 7 checkpoint)

**LIVE (#4188, S774, 2026-12-04): College Data Collection folded into the Commons** (Sam, 2026-12-04, 7:30 AM PT, `d-cdc-fold-into-commons-sam-2026-12-04`: *"Fold the College Data Collection page's best metric cards into the CPL Commons cards wherever they fit a card's mission. Show its college list rows in the Commons bottom bar, and keep its ETA widgets but start them collapsed when the bar opens. Collect stays a column beside Curate and Connect, and any click that opens a new view opens it in a side or bottom bar on the page."*). Ten CDC figures fold onto the card whose mission they fit (Colleges and catalogs, Programs, Courses data, Interconnectivity), each `tiles()`'s own value and a link that opens what it counts in the bottom bar; Confidence, Overall completeness, Read cost and the ETA card stay in the bar. The bar's Colleges tab draws CDC's own list (`listSection` in `commons_data.js`, through `embed()`); More draws CDC's views at `#commons/bar/more/<view>`; the ETA widgets sit in a disclosure collapsed on every open; `#collect[/...]` redirects into the bar (`collectToBar` in `commons.js`). Guard: `tests/commons_cdc_fold.test.js`. **LIVE (#4189):** when `tiles()` throws, each folding card reads "College Data Collection's figures: TBA (they could not be drawn)" instead of dropping them (COBIx's note 3 on #4188; check F8). **LIVE (#4201, S775):** `cobi_brand.js` lets `.cobi-utility .last-updated` wrap inside the 760px query, so the header no longer scrolls 13px sideways at 320px (`npm run a11y -- commons-data` before: "page scrolls sideways by 13px"; after: clean; guard `tests/cobi_brand.test.js`). **OPEN #4203** (`claude/header-stamp-comment`): comment-only, COBIx's non-blocking note 2 on #4201. **Sam's call, not session work:** the Phase 1 Dates row-name buttons (`button.cmn-word` "Programs", "Courses w/ SLOs", "Curate ETA", 15px, under WCAG 2.2's 24px target) wait on his open card `q-phase1-row-height-target-size-s757d` (shipped at 17px rows as his diff drew it); change them only on his answer.

## Moved from lanes/commons.md (S776 Dec 7 checkpoint), the pointer lines

**LIVE (#3976, #3978, S755): the Commons follows the data** (Needs you counts the 57 held courses a decision frees; the census writes the clock's headline day; the front page reads committed files; `COCI_ONLY=713` stays asked): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S756 checkpoint)*. **DECIDED** `d-census-writes-headline-s755`.

**The CCR seed re-check (ruling 4) and Discipline in doubt (S614, #3025; `#coci-lookup/list/doubt`):** both stand; the lines as they stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*.

**RULED: every Commons view in Malone's look, and the path (Sam, S573, 2026-11-04):** [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*; its NEXT is (2) above.

## Moved from docs/INDEX.md Update history (S776 Dec 7 checkpoint)

- 2026-12-03 (S769 SkyKowari, Sam's conductor session, full checkpoint): #4124 (hunt seed fold, main green), #4123 ("Sam acted on this" from durable records), #4126 (Collect keeps its cards; detail in a bottom bar) merged; #4127 (Kinesiology job 7, 30 `kb_curation` rows live) and #4128 open; lane `commons` and `commons_lessons.md` compacted; handoff 770 (SkyNumbat).

## Moved from lanes/common-subjects-reference.md (S777 checkpoint)

**OPEN #4202 (S775, `claude/bakersfield-art-title`): the C3 reader misses close.** `("bakersfield", "ART")` joins
`CODE_ONLY_ALLOW` in `kb/_file_found_subject_titles.py` (Bakersfield's eLumen Courses view prints "Name - CODE", so
"Art - ART" prints title and code apart); Bakersfield names 90 of 90 codes (was 89), ART's 34 COCI courses show the
printed title. Two hunt rows leave `kb/reference/area_hunt_seeds.json` (160 to 158): the Bakersfield row, and
`hunt-subjects-reader-miss-marin-elumen`, whose premise was stale (the reader has read Marin's 2026-27 eLumen catalog
since 2026-11-25, run 45630168042; H ED, printed only as HED, shows the generated Health Education at 88).

**OPEN (S776, `claude/csr-subjects-audit-s776`): the Subjects bot's common-subject audit, table side** (Sam approved it 2026-12-06 7:13 AM PT, relayed by COBIx; `kb/_apply_csr_subjects_audit_s776.py`, receipt `kb/receipts/csr_subjects_audit_s776.json`, guard `tests/csr_subjects_audit_s776_test.py`). Five swaps, each old code kept in `formerly`: HOTL to HOSP, BFIN to FINA, DTTC to DIET, MDIV to MDTC, SHME to SMTL; 33 COBI picks follow (the 32 local mappings plus Marin VOCH) and `subject_decisions.recoded()` composes S749's receipt with this one. **HELD:** TRVL to TOUR, since TRVL prefixes 12 M-IDs (the re-mint playbook's). BREW, CNMH, UASY carry `mq_backed`; six carry the 20th-edition `mq_name`; DSPN's `display_title`. CCSF PHTC to PHMT is one row (`kb/migrations/2026-12-06_s776_ccsf_phtc_pharmacy.sql`). The Dec 4 filing's Certified Dietary Manager stays on DTTC (a recorded former code) until the Exhibits filing moves it. Item 3: 61 assigned codes nothing uses carry `exhibit_pick_hidden` (the 64 COBIx cleared, MDTC for MDIV, less ADDS, SHPB and UASY, which Sam's Dec 6 exhibit corrections pick); nothing deleted, and the loader's `pick_refusal()` names why a new filing's hidden or retired code is refused. The TRVL hold is hunt row `hunt-subjects-trvl-tour-remint` (recheck 2026-12-13; it would reverse S749's Nov 28 TRVL ruling).

**Subjects job 6 (S771; Sam approved all 130 codes Dec 3, 12:36 PM PT, `d-subjects-job6-approved-sam-2026-12-03`).**
**LIVE (#4142, S771):** `kb/_build_local_subject_titles.py` gives every code with no printed heading a generated title,
chipped Generated on Subjects, and the code leaves the to-check queue (Sam, 12:36 PM PT). **LIVE (#4140, merged 2026-12-03, apply run 47229833665):** his job 6 saves, 77 guarded UPDATEs and 131 INSERTs
(54 land), exact declared 131; **DECIDED** (S771) the guarded UPDATE adds his approved titles to his 77 title-less saves.
**LIVE (#4150, S772; supabase-migrate run 47244845103, receipt
`kb/receipts/migration_s771_subjects_job6_held_47244845103.json`, cohort_rows 3): Sam's three held codes (2:56 PM PT).**
Live SELECT 2026-12-04: `kb_curation` holds 3 rows under `subjects-s771-held@bot`: Glendale AD ST to COUN (13 courses
ADDS to COUN; its title shows *Addiction Studies*), LATTC DEISLTK and DIESEL to DIES (38 courses). Undo: delete by that
cohort. CCSF LIS keeps BSKL over the "common blank" line (Sam, 2:56 PM PT).
**LIVE (#4147, merged 2026-12-04):** a code the reader did not read stays counted under its generated title, in one
reader hunt row with a recheck date (Sam, 2:56 PM PT, item 3).
**Pitfall (#4149, S772, `p-test-reads-nightly-rebuilt-status-s772`):** a test that reads a file main rebuilds
(`kb/status/local_subject_titles.json`) goes red when the generator changes; `tests/commons_card_format.test.js` F3
builds its own fixture now.

## Moved from lanes/commons.md (S777 checkpoint)

**LIVE (S776, Sam's seven Commons items, Dec 6):** #4272 rebuilds every status file daily (item 1; the Exhibits `git
add` lists nine literal paths so `tests/pages_allowlist.test.js` check F can read them); #4278 a Refresh button re-reads
live figures and lets a reviewer rebuild through the cpl-proxy Worker `/trigger` (item 2); #4273 every card opens
collapsed, its state under `cplCommons.cardFold.v2.<scope>.<key>` (item 3); #4270 cor shows Sam's rulings in its
metric; #4275 nosubj, #4276 foldretire and #4277 foldlook read his rulings (items 5 to 7). The dash: #4271 (fix 2b stores
Credit Distribution and Student Aggregated Values), #4274 (rollback SQL `kb/supabase_map_dash_reports_daily_rollback.sql`,
the `student_key` join warning, the surface-map line).
**LIVE (#4280, merged 01:46Z Dec 7): a job leaves Sam's Priority List when nothing awaits him.** With X (awaiting his
ruling) and Z (he'll ask) both 0, the job moves to a collapsed "COBI is working on" section (a button with
`aria-expanded` and `aria-controls`, 44px; state `cplCommons.cardFold.v2.priority.cobiWorking`) and returns when X or Z
is above 0. "job N of M" counts his jobs only; COBI rows carry a sweep note; addresses are `#commons/jobs/<key>`, an old
numeric hash resolving against his list; the own-pillar mark reads "Collect: COBI is working on it"; cor moved 14 to 13.
Clarity's addendum shaped it (the lead line, the empty states "Nothing waits on you." and "...COBI is working on 1 job,
listed below.", dates as "Dec 9, 2026") and checked the 1440 and 390 screenshots. **DECIDED (Sam, Dec 6 5:51 PM PT):**
the link-blue Prompt Bot button on COBI rows stays (COBIx suggested a quieter one).
**LIVE (#4281, 02:29Z):** one helper draws "Live read failed; showing the last nightly build." under each live overlay;
the foldretire and foldlook ruled lists show 3 and "and N more"; the rollback SQL's header says the `map_data_loads`
audit rows stay on purpose; hunt row `hunt-commons-refresh-worker-deploy` closed (COBIx redeployed cpl-proxy 4:31 PM PT
Dec 6 from main 9aa83157, Cloudflare version c2998faf; `/trigger/status` signed out now answers 403, was 405).

## Moved from docs/INDEX.md Update history (S777 checkpoint)

- 2026-12-03 (S770 SkyNumbat, Sam's session, light checkpoint at the context WARN line): #4132 (the doubt overlay, Prompt Bot) merged; #4134 cleared, held by red main; #4136 fixes main; the Butte outlines and merge-trigger branches pushed with no PR; Subjects job 6 approved and handed to S771; handoff 771 (SkyDibbler).

## Moved from lanes/cer-procedures.md (S778 checkpoint)

**LIVE (#4295, S777): the ASE entry (Sam, Dec 4, 8:12 PM PT).** Plan `ase-bundle-a6-t6-l3-2026-12-07` renames *ASE
Bundle — A6 or T6 + L3* to *ASE Bundle: A6 or T6 + L3*. An entry's new `overrules` field in `kb/ruled_renames.py` names
the one stored value it overrules (his Nov 17 save), and supersession is global across plans: an earlier plan's entry
whose old title a later plan names reports done. Apply run 47837175470: 5 applied, 0 held, 677 done; `credentials.json`
rekeyed 1. Dashboard run 47839433031 rebuilds `credential_reference_data.js`; until it lands `main` is red in lints(4)
(`credential_catalog_issuer_key_test` RetiredKeys). **Pitfall:** a family check must count a title a ruled plan landed
on as ruled; #4301 (`fixes-main`) fixes `tests/credential_family_test.py`, red in lints(6) until it merges.
**OPEN #4299 (Sam, Dec 7, 5:59 AM PT, "all yes on 25-row"):** 25 corrections, the 59-row nosubj picks and 23 PLMB
cross-reference rows, in a new `cross_ref_subjects` field (governance map DR-07); head 427ea4c0 fixes the test-count
format. After merge: `exhibit-common-subjects-load.yml` `filing=dec7_2026-12-07`, `mode=preview` then `mode=on`, a
receipt and a live SELECT. Not done: the 59 picks are not yet in `kb/reference/nosubj_subject_rulings.json`.
**NEXT:** (1) #4301, then #4299 and its load; (2) the seven held titles stay with Sam; (3)
`kb/reference/exhibits_production_2026-12-05/never_reflag_pairs.csv` is reference only, and nothing writes from it.

**LIVE (#4263, #4269; Sam, Dec 6 7:33 AM PT, "ok as built"): the Dec 6 subject corrections.**
`kb/reference/exhibits_production_2026-12-06/subject_corrections.csv`, loaded by `exhibit-common-subjects-load.yml` with
`filing=corrections_2026-12-06` after COBIx checked preview 47710314223: run 47723646383 mode=on wrote 24 updates, 56
inserts and 3 pin inserts (1 already, 0 skipped): 83 titles, 166 rows (118 inserted, 48 updated). Each write is guarded
on the effective subject. Live check: `subj_override` 83/83 and `subj_source` 83/83 under
`exhibit-subject-corrections-s776@bot`. Receipt `kb/exhibit_subject_out/production/saved_2026-12-07T00-41-06Z.json`;
undo: the same workflow, `mode=undo` with that receipt. Seven titles stay held, outside the file (AP Seminar, Blueprint
Reading 1, CLEP Introductory Business Law, CLEP Natural Sciences, Emergency Medical Technician, Engineering Design
Graphics, Residential Electrician Journeyman Certificate).

## Moved from lanes/commons.md (S778 checkpoint)

**LIVE (#4297, S777): a ruled job waits on its PR, off Sam's list.** A job with a `job_ruling` entry in
`kb/reference/rulings_waiting.json` leaves Sam's Priority List while its work waits on a PR; the lightning prompt names
the job key; topfix's free-lever text is fixed. The programs round field in `kb/status/program-requirements.json` is
unfilled, so programs stays on his list (his Dec 2 rulings, to hand over). **NEXT (COBIx, non-blocking):**
a `job_ruling` entry has no end: its load PR deletes it, or the list shows "#NNNN merged".
**IN PROGRESS (S777, branch `claude/s777-gavilan-citrus-cor`, no PR yet; Sam, Dec 7, 4:54 AM PT: *"go at citrus and
gavilan"*): two colleges out of COR still needed.** Gavilan: PDF index `kb/course_outline_index/index_47832682455.json`
(558 of 610 wanted courses); `kb/_course_outcomes_read.py` reads PDFs (`PDF_HOSTS`, `pdf_parse`, an inline SPO
fallback), and `course-outcomes-read.yml` installs pypdf. `kb/course_outcomes/gavilan_recall.json` passes 11 of 12
against trial 47837112086; the miss, CMUN 10's unnumbered first SLO, stays so the gate holds (a
parser fix needs a new trial and recount). Full read 47839879771 (4 parts) was running. Citrus: route
in `kb/cor_routes.json` (CourseLeaf `catalog.citruscollege.edu/course-outlines/{CODE}/`, objectives only);
`kb/_cor_still_needed.py` moves a curated college with `prints_none` to K. **NEXT:** (1) Gavilan: file the read, dry
run, `.load host=gavilan`, receipt and live SELECT; (2) Citrus: trial (`.run catalog=citrus trial=12`),
`citrus_recall.json` (each page slo 0, objectives by eye), full read, objectives load; (3) open the draft PR. Both leave
group H on the next Commons data build; the `proposed_registry` outline links apply under Rule 10.
**NEXT (COBIx's two non-blocking notes on #4281, with the next Commons change):** (1) in `liveReads` the crLive success
handler clears `M.crLiveError` but redraws the cr card only when F is truthy, so a failed read followed by a null read
leaves the line until the next redraw: call `redrawCards(M,["cr"])` when an error had been set; (2) `sig()` pushes
each `.cmf-livefail` twice (harmless). **Needs a person:** delete the never-merge branch `claude/priority-list-screens`
(4 screenshots, head 5165a8249) on GitHub (a session's proxy refuses deletes).

## Moved from lanes/commons.md (S778 checkpoint), the pointer lines

**S763's rulings, LIVE and OPEN PRs** (Sam's Dec 2 rulings relayed by COBIx: no source goes silent, hunt rows, the quiet-blocker watch, unblock first; #4069, #4073, #4072, #4074, #4075; #4076 and #4077, both merged): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S764 checkpoint)*; rows in `kb/receipts/cpl_memory_s763_rows_2026-12-02.sql`.

**LIVE (S764) and S764's PRs** (#4085 the cards' goals, #4086 the Kinesiology doubt page, #4082 the noncredit band route; #4088 to #4091, merged in S765): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S765 checkpoint)*.

## Moved from lanes/common-subjects-reference.md (S778 checkpoint)

**OPEN #4298 (WEXP cleanup B and C; Sam, Dec 7, 5:52 AM PT, holds kept):** B takes 20 codes (178 courses) off WEXP, C
puts 9 of 10 (32 courses) on it. COBIx's blocker: the Hancock WEEX hold needs a hunt row and recheck date (a worker is on
it, merging `main`; the #4296 conflict is `tests/csr_subjects_audit_s776_test.py`, expected 59 hidden).
**OPEN #4300 (WEXP re-mint, draft):** A1 dry-runs 9 M-IDs and 11 courses (`kb/_wexp_remint.py`,
`kb/wexp_remint_out/2026-12-07/`); A2 is the un-merge migration `kb/migrations/2026-12-07_s777_wexp_a2_unmerge.sql`, not
yet named in `kb/migrations/.apply`. After merge, in order: `fresh_read.sql`, `--apply`, the receipt into `ALIAS_MAPS`,
the post-apply chain, the SkyView rekey and `supabase-rekey`; then point `.apply` at A2; then CRIM
M10HY to WEXP. 

**LIVE (S766, merged S773 2026-12-04): C-ID pattern folds, #4101** (S773 merged `main` in at `ef2e5cee`: main's Collect cards, which Sam restored Dec 3, with the three fold jobs on `courses`; COBIx carried the clear over; Sam's rule 3:35 PM PT, approved 4:18 PM PT, `r-cid-pattern-fold-sam-2026-12-02`): `kb/reference/cid_pattern_folds.json`, 808 folds from 302 M-IDs, 85 M-IDs emptied (not about 101), 238 flagged for a person, labeled "Pattern-folded into <C-ID>, not C-ID approved."; Priority List jobs `foldretire` and `foldlook`. **On its next push:** the owner text reads Courses, not "Sam (curator)". Bar P: no committed bar-P rule was found; COBIx names the source of the 259.

**Moved (S777):** #4202 (Bakersfield ART reads its printed title; merged) and S776's common-subject audit, table side (five swaps, the TRVL hold as `hunt-subjects-trvl-tour-remint`, recheck 2026-12-13; merged): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S777 checkpoint)*.

## Moved from docs/INDEX.md Update history (S778 checkpoint)

- 2026-12-03 (S771 SkyDibbler, Sam's session, full checkpoint): #4138 (migration PRs merge on COBIx's No blockers), #4139 (the `ready_for_review` trigger; it ends in `startup_failure`), #4141 (Butte outlines), #4142 (Generated subject titles), #4143 (noncredit mirror pairs, PR A), #4144 and #4106 merged; #4140 (job 6 saves) open; lanes `common-subjects-reference` (compacted to 19,160 B), `nc-learning-partners`, `commons`; lessons in `docs/ci_merge_lessons.md` and `docs/common_subject_code_tab_lessons.md`.


## Moved from lanes/commons.md (S779 checkpoint)

**OPEN #4313 (draft, S778; Sam, Dec 7, 7:16 AM PT, issue #4309):** his ruled jobs filed as `job_ruling` entries in
`kb/reference/rulings_waiting.json`, an entry ends itself (`scripts/close_job_rulings.py`), one date style. **DECIDED
(S778, pending the worker's show-me-first check):** programs item 4 (the 178 shared-page programs, his "keep", Dec 2
7:23 AM PT) gets its own hunt row, so his list reads 9 jobs. **NEXT:** the hunt row lands on #4313, then its gates.
**OPEN #4307 (S777, S778; cleared by COBIx, head `09bf08c8`): Gavilan's PDF outlines and a Citrus objectives
reader.** **DECIDED (S778):** Gavilan loads as PDF rows under flag `pdf_outline_read`, confidence 90, after a
loader-side cut at the content-table heading and the "Measure of assessment" trailer (the second reader's finding: 311
items dropped, longest item 1,892 characters; the cut landed in `7ed140e6`). **Sam's ruling (Dec 7, 8:20 AM PT, relayed
by COBIx on #4307):** Citrus SLOs on hold; its course data is the public CourseLeaf outlines, objectives only.
**DECIDED (S778):** Citrus keeps the 12-page trial floor; the gate learns to count objectives for an objectives-only
host in its own PR. **NEXT:** (1) after #4307 merges, a small PR writes `kb/course_outcomes/.load` with `host=gavilan`
and `run=<date -u> S779 Gavilan College, read 47839879771`; expect 1,014 rows (545 SLO, 469 objective; 6,117 items);
receipt and live SELECT. Undo: `select public.course_outcomes_delete_by_flag('pdf_outline_read', true)` (confirms
1,014 ids), then `false`. (2) Citrus: the gate PR, a larger trial, then the load; fill `frees.n` on hunt row
`hunt-courses-citrus-objectives-load` (recheck 2026-12-08). Also open: `hunt-courses-gavilan-pdf-outlines-skipped` (11
common-course PDFs and SPAN 23), `hunt-courses-citrus-common-number-404s`.

## Moved from lanes/common-subjects-reference.md (S779 checkpoint)

**OPEN #4298 (WEXP cleanup B and C; Sam, Dec 7, 5:52 AM PT, holds kept; head `7a1f7257` after merging `main`):** B
takes 20 codes (178 courses) off WEXP, C puts 9 of 10 (32 courses) on it. **DECIDED (S778):** the hidden exhibit-pick
subject count is 58 (64, less ADDS, SHPB, UASY and HLMS picked by filings, less EOPS and APPL mapped since), counted
from the module. **NEXT:** `test` on its head, COBIx's clear carried over; the Hancock WEEX hold's hunt row.
**MERGED, nothing applied (#4300, `41195d14`):** A1 dry-runs 9 M-IDs and 11 courses (`kb/_wexp_remint.py`,
`kb/wexp_remint_out/2026-12-07/`); A2 is `kb/migrations/2026-12-07_s777_wexp_a2_unmerge.sql`, not yet in `.apply`. S778
held the re-mint (context near the WARN line). **NEXT, in one cron window (06:17, 09:17, 12:17 UTC), under the
mandatory `docs/coursecontrolnumber_remint.md`:** `fresh_read.sql` through Supabase saved as `live.json`;
`kb/_wexp_remint.py --apply --receipt kb/wexp_remint_out/2026-12-07/alias_map.json --fresh-read live.json`; the map
into `kb/alias_chain.py` `ALIAS_MAPS` in the same commit; `_post_apply_chain.py`; `--rekey-skyview`;
`supabase-rekey.yml`; the daily build. Then A2 through `.apply`; CRIM M10HY to WEXP; then A3 (49+1 course moves, then
the pile mint; `hunt-subjects-wexp-a3-mint`, recheck 2026-12-14).

## Moved from lanes/cer-procedures.md (S779 checkpoint)

**MERGED, nothing loaded (#4304, `e27aa6f3`; Sam, Dec 7, 6:42 AM PT, *"yes, file both"*):** emergency prep (18) and sheet
metal and plumbing (30), 48 primaries, no cross references, filing `emergency_smpl_2026-12-07`. Its load refuses until
the dec7 receipt shows WEXP on UA Local 342; that title goes to WEXP (#4299), then PLMB (this filing), recorded as
overwriting Sam's pick.
**OPEN #4299 (Sam, Dec 7, 5:59 AM PT, "all yes on 25-row"; cleared by COBIx, head `7f65430a`):** 25 corrections, the
59-row nosubj picks and 23 PLMB cross-reference rows in a new `cross_ref_subjects` field (governance map DR-07). `main`
was merged in at `7f65430a` to clear a filing-list conflict with #4304. **Pitfall (S778):** when two cleared PRs add a
choice to the same list, the second to merge conflicts; say so in the first one's Ready line.
**NEXT:** (1) after #4299 merges, `exhibit-common-subjects-load.yml` `filing=dec7_2026-12-07` `mode=preview`, read it,
then `mode=on`; receipt and one live SELECT; add the 59 picks to `kb/reference/nosubj_subject_rulings.json`; (2) then
`filing=emergency_smpl_2026-12-07` preview (it settles the G1115, G1440, G2042 and G1346 mismatches), then on, receipt
and live SELECT; (3) close the UA Local 342 and Iron Workers hunt rows at their Dec 9 recheck; (4) the seven held
titles stay with Sam; `kb/reference/exhibits_production_2026-12-05/never_reflag_pairs.csv` is reference only.

## Moved from lanes/commons.md (S779 checkpoint), the #4063 paragraph

**LIVE (#4063 PR C1, `98e760a6`; #4064 PR C2, `87517d56`; S762): what Sam ruled shows, and every card reads done of total:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. **NEXT:** (1) Interconnectivity's headline, pill and the sign-in job read `kb/status/cdc_integrations.json` (still literals); (2) a "stays held" mark for the four courses the mint keeps held; (3) the Programs job metric still says "of 20,282" (the card says of 19,569); (4) a folded card's unit words (`.cmf-rest`); (5) held codes: Curate on the list, Connect on the card (one word if Sam wants Connect). (6) **LIVE (#4184, S774): the nightly exhibit subject fill writes** (`subject_fill` defaults on in `cer-procedures.yml`; Sam, 2026-12-04 7:30 AM PT, `d-subject-fill-nightly-on-sam-2026-12-04`); its state and the worklist batches: [`cer-procedures`](cer-procedures.md), *The exhibit subject fill*.

## Moved from lanes/common-subjects-reference.md (S779 checkpoint), #4296

**LIVE (#4296, S777): Sam's Citrus common-subject batch (Dec 7, 5:18 AM PT, relayed by the Subjects bot).** SOC to SOCI,
CS to COMP, MTRK to DIES, ACCT to ACCT, UAS to UASY, and VNRS, LIBT, EOPS and MUSC; the GAME and ART title and side
fixes. STEM stays WEXP; NC unmapped. EOPS left S776's `exhibit_pick_hidden` list. **HELD:** shells CCC000621386,
CCC000621387 and CCC000634247 (`shell_title_no_convention`) wait on a shell-title convention for the volunteer and
seminar kinds. **For Sam's sheet:** the report-only Nov 24 `_SUBJ_DISC` check found 601 standing
rows whose filing diverges from the printed title (`f-nov24-subject-filings-diverge-from-printed-titles-s777`).

## Moved from docs/INDEX.md Update history (S779 checkpoint)

- 2026-12-04 (S772 SkyQuokka, Sam's session, full checkpoint): #4149 (fixes-main: a test's own fixture), #4151 (the Ready comment starts a COBIx sweep), #4154, #4150 (the three held Subjects codes live), #4147, #4148 and #4153 (noncredit chip PR B live, display run 47251765331), #4156, #4152 (ESL monthly pass), #4122, #4120, #4145; refreshed after #4158 (noncredit chip PR C live: the Adult Ed page's exam credit through the credit version of a course; Sam's Teachout ruling) with #4159 (approved COCI programs count) in flight; handoff `session_773_handoff.md`; lessons `ci_merge_lessons.md` *S772*.

## Moved from docs/INDEX.md (S780 checkpoint), the oldest update-history line

- 2026-12-04 (S773 SkyPotoroo, Sam's session, light checkpoint): #4162 (orphan hunt-seed gaps out; the totals test checks every gap names a row), #4163 ("nearly the same title" for stopword and fuzzy pairs), #4101 (C-ID pattern folds, merged after S773 merged `main` in), #4164, #4165, CPLBrain#908 (#4159's wording in the Adult Ed page source); the routine ran beside it as S773n; handoff `session_774_handoff.md`; lessons `ci_merge_lessons.md` *S773*.

## Moved from docs/INDEX.md Update history (S783 checkpoint)

- 2026-12-05 (S776 SkyPotoroo, Sam's session, full checkpoint): #4205 (the migration runner rolls back a write-back with no change), #4206 (Exhibits production note 1: 557 common title changes as a ruled plan; applied 6611823f, 555 renamed, 1 held), #4208 (4 held Review-card titles, live 4/4) merged; #4210 and #4211 (`fixes-main`, tests read titles through the moves) open; one KB note; handoff 777 (SkyNumbat).

## Moved from lanes/commons.md (S783 checkpoint)

**OPEN #4326 (`fixes-main`, head `fb087587`, S779):** `main` went red after `eab2f2d1` (the exhibit subjects load
that emptied the no-subject worklist) and #4307 (Citrus and Gavilan into `cor_found`); `commons_live_fail_line` (L1
nosubj, L3), `commons_cor_still_needed` and `commons_status_build_test` each get their own fixture. **NEXT:** it merges
first. **OPEN #4313 (S778; Sam, Dec 7, 7:16 AM PT, issue #4309; COBIx No blockers on `d28c2e14`, out of draft):** his
ruled jobs as `job_ruling` entries in `kb/reference/rulings_waiting.json`; programs item 4 gets its own hunt row; the 249
against 442 Active-programs question is in its body. **NEXT:** after #4326 merges, re-run its `test` once; when green,
post "Ready for COBIx review on d28c2e146dd5513ed7bef41f45c7161e4731bbbb".

## Moved from lanes/my-college-action-page.md (S784 checkpoint)

✅ **UI pass on a college's page (S370, #2030).** The public contact measure reads the coordinator, else the counselor, from `map_college_contacts_pub` (it read the absent `primary_contact_email`, so every college told the public "No contact listed in MAP" beside its listed coordinator); signed in, MAP's primary contact. Seeded targets `my-college-page` and `-dark`; controls are underlined words; clean light and dark at 320, 390, 1440. Guard `tests/my_college_public_contact.test.js`.

✅ **The queue lists each college's program record items (S385, #2093; Sam, Open Asks Sheet 77 card 3):** *Program record items for the colleges to correct* counts them a college from `program_record_college_items` and opens each college to its list, read on demand; My College's *Your program records, for review* reads the same view (S386). Detail: the [harvest lane](program-requirements-harvest.md).

## Moved from docs/INDEX.md Update history (S784 checkpoint)

- 2026-12-07 (S776 SkyPotoroo, Sam's session, full checkpoint, Dec 6 to 07): Sam's seven Commons items (#4272, #4278, #4273, #4270, #4275, #4276, #4277), the dash (#4271, #4274), #4280 (a job leaves Sam's Priority List when nothing awaits his ruling; the collapsed "COBI is working on" section), #4281 (the live-read-failed line, capped fold lists, the Worker hunt row closed); the Dec 6 exhibit subject corrections loaded (run 47723646383, 83 titles, 166 rows). Lanes `commons` and `cer-procedures` compacted into `docs/roadmap_archive_9.md`; KB note `methodology-a-list-is-for-the-person-who-must-act`.


## Moved from lanes/commons.md (S785 checkpoint)

**LIVE (#4336, S780): the course hand-over panel opens beside the view.** Below the header, the page gives up its width from 900px, a resize stops at 360px of view; the List panel too. Guard `tests/commons_panels_beside.test.js`. **S781 (`claude/s781-handover-cover-narrow`):** the hand-over panel covers the view where its minimum would leave under 360px (check 5). **S782 (`claude/s782-list-panel-cover`):** the List panel stacks under the table where its row cannot leave 360px of list beside the panel's minimum (`cl-cover`, check 6); NEXT cleared.
**LIVE (#4306, `fdc74946`, S778):** the credit-recommendation card's live-fail line clears when a null read follows a
failed one (COBIx's #4281 note 1). Note 2 (`sig()` pushes each `.cmf-livefail` twice) is harmless and stands.
**Pitfall (S779):** a receipt commit by github-actions[bot] starts no `test`; push a real follow-up commit
([`branch_policy`](../branch_policy.md), S491). (the pitfall stands in `branch_policy`.)

## Moved from lanes/common-subjects-reference.md (S785 checkpoint)

**LIVE (#4320, `947c033d`, S779): WEXP A1 applied,** nine M-IDs to WEXP (Sam, Dec 7; dry run #4300). Its map is last in
`ALIAS_MAPS`; resolve from the era before it, since the subj4 fold reused the strings BUSI M1091, BUSI M10QJ and FIRE
M1320. `supabase-rekey` 47917075577 succeeded; a live SELECT finds 0 `kb_curation` rows naming the nine old ids.
**DONE (S781):** the inactive file on `main` (ids through the 12-07 alias map) lists none of the nine under old or new
ids; `hunt-subjects-wexp-a1-remint-apply` retired.

## Moved from docs/INDEX.md update history (S785 checkpoint)

- 2026-12-07 (S777 SkyNumbat, Sam's session, full checkpoint): #4295 (ASE bundle title through a plan that overrules Sam's Nov 17 save; apply run 47837175470, 5 applied), #4296 (Sam's Citrus common-subject batch), #4297 (a ruled job waits on its PR, off Sam's list) merged; #4298 to #4301 open; Gavilan and Citrus outlines in flight. Lanes `common-subjects-reference` and `commons` compacted; handoff `session_778_handoff.md`.

## Moved from lanes/program-requirements-harvest (S786 checkpoint)

**The lookup's found pages at a curriQunet college (S786n, 2026-12-09, #4437 open):** rule B typed a no-closed-list program's entry whole, so San Diego Mesa's 8 found pages (free capture 48069080642) filed no source; a runner read three (run 48289776105) and the Courses tab alone is descriptions. #4437 types a looked-up entry by its other tabs when they print a units total and a course. After its merge: one free capture of San Diego Mesa, then a paid read of what it files (`hunt-programs-sdmesa-lookup-found-rule-b`; Imperial Valley 45036 may be the same case). Madera's address serves the 2026-2027 catalog (run 48290051898).

**S766's posts** (SkyQuoll, 2026-12-02): **#4094 open** (head `2d7597e2`): the paid read is a hunt row (`hunt-programs-unlanded-item1-paid-read`) and `_item1_round` is fixed; it waits on COBIx and merges before #4096. **The weekly census (Sam, 3:43 PM PT, `r-weekly-outline-census-sam-2026-12-02`: no wait to Dec 9):** `claude/s766-weekly-census` schedules the census Sundays 10:13 UTC with a dispatch, and a hunt row's recheck is the Sunday after the newest census; `.run` run=6 started a full census (run 46997695085); the PR opens after the census commits back, then main is merged in. **Allan Hancock's paid read:** 34 dispatches left at about 2 hours each; recommended: reuse `sources_from`. S765's posts: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md).

From NEXT (2): **S773n (2026-12-04):** the land PR `claude/s773n-item1-land` carries those 9 and 24 more read tonight (Foothill 1, Moreno Valley 3, Orange Coast 20: 18998 and 19 older filed records; 19,220 to 19,244 live); six free captures on `claude/s773n-item1-<slug>` are unread and 8 colleges are not started (handoff 773, *Night run (S773n)*); **before more paid reads, read why a capture drops the pins it is handed** (26 of 35 absent from `site_pins` at six colleges, `f-item1-capture-reports-few-pins-s773n`); rule A keeps 95.1% of right pages against its 0.95 floor, San Diego City 84 of 152 (`f-rule-a-keeps-95-1-of-right-pages-s773n`); Mission's address is being read from a runner (run 47280882512). **S773n, the 08:12Z firing:** 23 more records are live (19,244 to 19,267) and De Anza's reread replaced 27; #4171 lands 11 (Laney, Antelope Valley, Sequoias, Las Positas, Mission), Redwoods's 5 are held out under rule A's floor (94.7% with them, `f-rule-a-under-floor-with-redwoods-s773n`), and De Anza's and Palomar's wait for a land PR; a capture drops a pin whose program has no closed course list, with no account (`f-pin-passed-over-without-closed-list-s773n`): fix that and rule A's heading test before more item 1 reads (handoff 773, *The 08:12Z firing*). **S773n, the 11:12Z firing:** #4171 merged; rule A reads San Diego CCD's heading tail (#4175 merged; 4,765 of 4,902 right pages, 97.2%, `f-rule-a-site-tail-sdccd-s773n`), so Redwoods's 5 land with De Anza's and Palomar's in #4176 (12 inserted and 28 replaced, all live); Merritt's capture lists nothing to send and Saddleback's lists one program, 38813; the passed-over pins are still the fix owed before more item 1 reads, and 137 right pages still fail rule A by form (`hunt-programs-rulea-heading-forms`; handoff 773, *The 11:12Z firing*). **S773n, the 13:12Z firing:** the capture's account now names every pin it is handed (#4179 merged, `b76f8ed0`); on `main`'s filed captures 163 of the 167 pins it left out are programs with no closed course list, and the title-and-award lookup that reads them does not look at the pin, so 146 stay unread: the lookup taking the pin is the next PR, with a second reader and its own self-recall test (`f-absent-pins-are-no-closed-list-programs-s773n`, `hunt-programs-i1read-pins-not-tried-s773n`; handoff 773, *The 13:12Z firing*).

From NEXT: **The 30-day artifact** `course-outcomes-45026998155-part1` (`p-lan-not-outcomes-only-filed-names-s703`): owner Sky, recheck 2026-12-03; it expires on its own 30 days after its run. **Golden West's 476 header rows** (`f-golden-west-476-header-rows-s690`; plan on `claude/s690-goldenwest-header` 0995d8b5): a hunt row, owner Sky (the next plain session), recheck 2026-12-03.

From NEXT: **Next (S768n):** #4094 merged (`162b7be9`); item 1's paid reads loaded 48 records at nine colleges (39 in the land #4115; 9 at Mt. San Antonio, Santa Ana and San Diego City wait for a second land PR), three captures are unread, three run and 14 colleges are not started (handoff 768, *The 12:12Z firing*); the paid read takes a free capture first on `claude/s768n-item1-<college>` (handoff 768, *Night run (S768n)*); the hunt rows recheck 2026-12-09; reconcile the blocked counts (10, 9, 9 against 1, 15, 13) once the item 1 CSV settles them.

From NEXT: **Stale rereads:** of S759's 17 colleges only Mission is owed, and its saved address may be current (47 of 108 filed pages end `-2026fa`; the sandbox proxy refused both Mission hosts, so a runner or a person checks it, `f-mission-saved-address-may-be-current-s763n`). **A hunt row, owner Sky, recheck 2026-12-03:** Hartnell's capture found 72 pages against October's 94 and 23 filed records stay unread (`f-hartnell-capture-reads-short-s763n`).

From NEXT: (10) **Holds S748 did not reach** stand as the moved text lists them (lessons, *Moved from the lane (S748 checkpoint)*, NEXT (3) to (5)): San Jose City 18449; San Diego City 22352, 38732; Cabrillo 11293; Contra Costa 33660; East Los Angeles 31017 (54-61 around the printed 60; **DECIDED** `d-list-minimum-units-refused-s748`); Santa Barbara City 30746; Sierra 21525 (a tie, **DECIDED** `d-sierra-21525-not-reread-s748`); West Valley 35588; Southwestern 30344 and 32693 (read worse, not reread), Antelope Valley; Saddleback's `repeat` window before its next read (`f-saddleback-repeat-window-s731`); College of the Desert behind robots.txt; Glendale 44488 the college's call. Then a fresh census's wave over its largest gaps (`f-yield-from-census-gaps-s748`).

## Moved from lanes/common-subjects-reference.md (S786 checkpoint)

**NEXT, the re-mint readiness, in order:** (1) after #4096 merges, rerun `kb/_mid_outcomes_compare.py --source live` without writing (expect ready 259 to 280, 8 needs-text to ready) and confirm `mid_readiness.json`; (2) credit M-IDs count only COCI type C members, and C-ID or CCN carriers leave the scoring (191 in 111 M-IDs); (3) Collect hunt rows for the 151 M-IDs that need outline text (American River, El Camino, Santa Rosa, Canyons, Cypress, Monterey Peninsula, then Santa Barbara, San Joaquin Delta, Southwestern, Gavilan; owner, 2026-12-09 recheck, examples); (4) HELD for Sam, as Collect hunt row `hunt-subjects-remint-evidence-bar` (owner Subjects, Sam rules; recheck 2026-12-09; examples ADS 190 X, AG-AB 104, AG-EH 132 X): the re-mint evidence records wait for him to adopt the bar; the 49 C-ID/CCN candidates are review-only.

**NEXT (S719), in order:** (1) re-point the folded local codes (the Accounting codes' dry run is #3867, item 4 above), a re-mint under
[`docs/coursecontrolnumber_remint.md`](../../coursecontrolnumber_remint.md), dry run first: ACCT, ACCTG, ACC and ACTG
to ACCT under Accounting, LING, HOSP, the religion codes (RLST, RELS, RELG) to RLST, MCOM, AERO (its AFROTC courses
to MILS); `kb/reference/subject_discipline_map.json` still sends ACC, ACCT and ACCTG to Business; AT and INS are
homonyms (Automotive, tutoring), read college by college; (2) test CIP in place of TOP for MQ type, on the September 2026 taxonomy (#3948); (3) collect the
outline's MQ discipline in the SLO pass ([`data_sources`](../data_sources.md)); (4) re-read `kb/reference/mq_sections.json`
from the 20th edition. The MQ view and the local subject-title collection live in [`commons`](commons.md).

## Moved from lanes/sierra-retrieval-corpus.md (S786 checkpoint)

**Statewide exhibits in full (S398-S399, live).** For a request for the whole set, Sierra receives the Fact Sheet's 164 statewide exhibits by program area (`fact-sheet/statewide_catalog.json`, rebuilt daily): #2164, deployed 2026-10-16 on Sam's go (Open Asks Sheet 85 card 7; deploy run 38943025631, production smoke 38943211844 green with mode 7w). **NEXT:** render the Fact Sheet's baked title lists from the catalog (132 baked, 50 current titles missing); retire the April vault note `map-exhibit-analysis.md`; curate the 22 "Other Statewide" exhibits into program areas.

## Moved from lanes/library.md (S786 checkpoint)

**Adult Ed CPL Starting Points, with noncredit and ROPs (#3970, S753), passed its check** (run 46212552579, 0
findings, 01:45Z 2026-11-29); its first check had failed with 19 findings, fixed in #3868, so a card must say a failed
first check plainly. 68 credentials, 1,733 adult school and 1,550 noncredit programs; the page's state is in the
[NC lane](nc-learning-partners.md). The published copy is now its source (the S735 build never reached the vault);
CPLBrain#884, stacked on #870, carries `add_noncredit.py` and `split_families.py`. **The listing waits on Sam's
press:** the public summary (`public_summary` is still NULL) and the record title *Adult Education and Noncredit CPL
Starting Points*, both set with *Publish to Public Library* on the card; then the next library-publish run lists it.

**LIVE: Publish now shows one status line (#3562, `0159aacb`; Sam's test of Nov 19, COBIx on #3560).** Publishing,
Deploying, Live (only once the page's own address answers), or Failed with the function's reason (`not_configured`,
`token_refused` named). Guard `tests/library_publish_now.test.js`.

## Moved from lanes/sierra-retrieval-corpus.md (S787 checkpoint)

**Test traffic (S651, plan v2 Q4 on #3111).** Sierra's test callers carry fixed session ids (`smoke-ci`, `health-probe`, `preflight`, `sierra-ask-workflow`, `ab-cap-probe`): 30 days of `chat_interactions` read 09:21Z 2026-11-14 held 2,391 turns, 2,146 from those five (`smoke-ci` 2,024), 245 across 141 other sessions. **DECIDED** `d-sierra-test-session-ids-excluded-s651`: a report excludes the five ids. **NEXT:** an `is_test` column set by the edge function (a deploy, so not built unattended).

**A named college's funding section (S529, live).** The funding note gives each of the 118 institutions a section headed `<full name>: CPL funding standing` (`scripts/funding_sierra_note.js`); a funding question that names one college reads that section by heading, ahead of the similarity search (`fetchCollegeFundingSection`). Deployed with handoff 530's held changes on Sam's Sheet 153 *deploy all*. The index race behind S528's miss: `cpl_assistant_lessons.md`, S543.

**Instructions matched to the question (S540, 2026-11-01; Sam: *"worrying that we are removing part of her brain"*).** Before #2647 every active instruction went newest first to 9,000 characters (19, about 9,360), the question playing no part. First step: match each to the question, matches first, log sent/matched/dropped ids; Jev later, behind a flag. Sam, Sheet 153 card 3, *deploy*, then *"deploy all"* with handoff 530's three held changes: built #2647, preview A/B, one deploy of main. Fable's advice: `docs/sierra_rules_lessons.md`, *Matched instructions*.

**CPL-AI's course ratings (SkyFern, 2026-11-07; #2869, #2870; live).** Sam, 2026-11-06: *"I do want the CPL-AI recs on public view."* cpl-chat reads the Catalog's `library/adopt/adopt_ai.json` (an hour's cache; `CPL_AI_URL` overrides) and lists the named college's rated courses by tier, or the colleges with the most Strong evidence, under a rule that keeps a rating evidence for faculty review. `cplAiPick` chooses the credential: among every route's matches CPL-AI rated, the one whose words the question uses most (the routes had ranked LA City Certified Welder first for a Security+ question, on "city"). Each answer's timings carry `cpl_ai {credential, college, loaded, chars}`. `tests/sierra_cpl_ai.test.js` (37); smoke mode 18. **Deployed on Sam's go** (in session 2026-11-07, Sheet 164 card 5): preview A/B run 42333759325 (preview all modes OK, no regressions), deploy run 42334534191 on 36ddc5b4.

## Moved from lanes/library.md (S787 checkpoint)

- **PR 2, the move (call 5), after that:** remove the deliverable binaries from `main` (the five Title 5 files can go now;
  `.gitignore` `exports/*.docx`, and `kb/_build_55050_redline_docx.py` still writes there), take the Summit film's two
  player pages off the site, and add a guard test so a deliverable binary cannot be committed again. Then the vault's
  binaries (29 on 2026-10-05).

## Moved from lanes/program-requirements-harvest (S787 checkpoint)

**S786n (2026-12-09):** Cuesta 32132, 35717, 36981 and Los Medanos 45774 were read from the Dec 9 free captures ($0.21), merged (#4432) and loaded (19,389 to 19,393 live); Los Medanos's six other pinned pages were not read (`hunt-programs-los-medanos-six-pins-not-read`), and Imperial Valley 38186's filed page now reads as claimed (`hunt-programs-imperial-valley-38186-page-claimed`). **S786n, the 10:12Z firing:** a runner read 38186's three addresses (run 48279375212): the filed page still answers under the program's title and both candidates are Business Office Technician, so the filed record stands and the claim is a reader item (a capture does not open a filed page its section no longer lists); the page now prints five courses where the filed record found the state's eight, so no reread was sent.

## Moved from docs/INDEX.md update history (S786 checkpoint)

- 2026-12-07 (S778 SkyQuoll, Sam's session, full checkpoint): #4301 (fixes-main after the ASE rename), #4302, #4303, #4304 (emergency prep and sheet metal and plumbing filing), #4306 (the cr card's live-fail line), #4300 (WEXP A1 dry run, A2 migration; nothing applied) merged by the COBIx workflow; #4299, #4307, #4311, #4312, #4298 and #4313 open. Lanes `cer-procedures`, `commons`, `common-subjects-reference`, `map-custom-reports`, `governance-team-enablement`; handoff 779.

## Moved from docs/INDEX.md update history (S787 checkpoint)

- 2026-12-07 (S779 SkyRosella, Sam's session, full checkpoint): #4307 (the PDF outline cut in its own module), #4323 (Gavilan loaded, 1,014 rows, run 47919429196), #4320 (WEXP A1 applied; the daily push lost, re-dispatched 47927444134), #4318 (dash student-count migration applied), #4319, #4314; the dec7 and emergency_smpl exhibit loads; #4326 (fixes-main) and #4313 open. Lanes `commons`, `common-subjects-reference`, `cer-procedures`, `map-custom-reports`; Pipeline re-mint card; handoff 780.

## Moved from lanes/sierra-retrieval-corpus.md (S788 checkpoint)

**Sierra hardening, live (#4451 merged; issue #4439; S786, S787):** an origin allowlist, public-only caps of 150 per IP hash and 600 a day, redaction triggers, 90-day retention (`supabase-migrate` 48361734821 succeeded). Deployed with #4462 by `cpl-chat-deploy.yml` run 48368410611 at 18:10Z 2026-12-09, before `CPL_CHAT_QUOTA_SALT` was set: the MCP's secret prompt asks Sam to enter the value in the dashboard and timed out unanswered at ~17:35Z. **DECIDED** `d-deploy-without-salt-s787`: deploy before the salt to make Sam's 11 AM PT ELL IET grantee presentation; the daily digest stays unsalted until he sets it, then redeploy. The smoke job failed two checks this change did not touch, with no baseline (earlier deploys skipped smoke): 7t (an anon read shows Cerritos control_number 42158 up_to 38.0, expected 31.5; the ROEP display build is not applied) and 7v (a follow-up answer used the inside term *COCI*). **NEXT:** #4466's six hunt rows (merged ~22:09Z; area `sierra`, recheck 2026-12-10): the scrub and backup delete, the retention `.apply`, the salt and redeploy, `x-forwarded-for`, smoke 7t, smoke 7v.

**A library piece found by its page text (#4462 merged `00224e05`, S787; COBIx's notes, #4464, merged ~22:09Z).** Sam asked Ask Sierra on the ELL Healthcare Pathways page, as a student at Los Angeles Regional Adult Education Consortium, where to get college credit; she said she had no credential to match. Two causes: library pieces matched on title, `for_name` and topics only (the record's `public_topics` are empty), and the 67,495-character page was cut to its opening and end (34,000) while LA's card sits near character 37,400. **DECIDED** `d-sierra-library-text-fallback-s787`: when no piece matches, a hosted piece whose page text holds the question's longest distinctive word run (3+ words, 2 distinct) matches, and `libraryCut` keeps the opening 40%, the passage 35% and the end 25%. Adding `public_topics` to the record was refused by the guard (team phrase or reviewer sign-in): a permission-check denial, not routed around; Sam can add topics such as *adult education consortium* in the Library tab. **NEXT, waiting on Sam:** #4464 is on `main` but not live (live is the 18:10Z deploy); the session's redeploy was denied by its permission check, not routed around. Sam replies *deploy Sierra* or runs `cpl-chat-deploy.yml` with DEPLOY, best after he sets the salt so one deploy covers both. COBIx's non-blocking #4464 note: the 25-piece scan cap test is a source regex, not a run-time check (a small PR).

## Moved from lanes/program-requirements-harvest (S788 checkpoint)

**Collect by Jan 15 (Sam's target; the plan on #4453, comment 7558313258, S786):** at the observed rates no type closes by Jan 15 (programs about 1,050 of 1,572 left; PLOs 91 to 93%; the SLO and objective gap is 76% at 45 colleges with no source). Proposed weekly targets: 300 programs, 8,000 SLO and objective courses, 900 PLOs; seven night-run config follow-ups are listed on the comment. Headline 2026-12-09 ~17:00Z: 20,282 Active, 15,789 complete, 118 colleges. **Outline loads landed (S787, 2026-12-09):** Delta (#4458; read 20261209162753, load run 48359604913; live 1,469 rows, ids 121563-123031, on `kb/receipts/course_outcomes_san_joaquin_delta_handover_48359604913.json`) and Monterey Peninsula (#4459; read 20261209163629, run 48364207498; live 2,459 rows, 1,226 SLO and 1,233 objective, ids 123032-125490, on its `_48364207498` receipt with COBIx's notes 5 and 6). MPC's hunt rows merged (#4461: ENGL 2 and POLS 90 held; eight courses *SLOs for the current outline*; recheck 2026-12-16); the label rename to `newest_outline_prints_no_slos` merged (#4465). Pitfall: the load workflow's github-actions receipt commit starts no `test` (its runs read action_required), so the live-SELECT push onto the receipt is the next real change; keep the receipt's indent=1 JSON so the diff stays small. **DECIDED** `d-load-line-on-claude-branch-s786`: the `.load` line is pushed on each claude branch (the workflow's designed path), Delta first; each load takes its live SELECT on the receipt. **NEXT:** #4449's readers for Cuyamaca, Sierra and San Mateo after #4450 (the blocked-hosts list `kb/reference/blocked_hosts.json`, #4446) merges, five sampled courses per college first.

## Moved from docs/INDEX.md update history (S788 checkpoint)

- 2026-12-08 (S780 SkyMarten, Sam's session, full checkpoint): #4332 (Innovation Showcase pages), #4333 (dash and fact sheet), #4334 (follow-ups, the programs-with-CPL count back in), #4336 (Commons panels beside the view), #4337 (Library records applied, run 47968337220) merged; #4339 (migration header lint) open. Lanes `library`, `commons`; handoff 781.

## Moved from lanes/sierra-retrieval-corpus.md (S789 checkpoint)

**Sierra hardening, live with the salt (#4451; issue #4439; S786 to S788):** an origin allowlist, public-only caps of 150 per IP hash and 600 a day, redaction triggers, 90-day retention. Sam saved `CPL_CHAT_QUOTA_SALT` and deployed at 22:25Z 2026-12-09 (`cpl-chat-deploy.yml` run 48420038760), which also put #4464 live. **Smoke 7t is data-driven (S788, #4468 merged):** it failed on that deploy because `chatbox/smoke_test.sh` held S327's typed-in 31.5 for Cerritos 42158 (Field Ironworkers A.S.) while the page and live display say up to 38.0 (S746); the data was right, and S787's "display build not applied" row is corrected by `f-smoke-7t-stale-literal-s788`. 7t now reads its figure from `cpl_pathways_roep_data.js`. **#4479** (draft, head d552cff4): the answer regex requires the figure to stand alone (COBIx's note on #4468). **NEXT:** #4479; #4466's hunt rows (area `sierra`, recheck 2026-12-10): the scrub and backup delete, the retention `.apply`, `x-forwarded-for`, smoke 7v (the inside term *COCI* in a follow-up). The S786-S787 paragraph as it stood: [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/sierra-retrieval-corpus.md (S788 checkpoint)*.

**Every institution's JST standing (S543, live).** A JST question that names no single college reads the funding note's section *Veteran JSTs: which institutions have met the 75 percent condition* by heading (every institution not yet met with its counts, then the met), and her live metrics name `MilitaryStudents` the statewide JST count. Deployed on Sam's Sheet 154 *deploy* (#2666). Story: `cpl_assistant_lessons.md`, S543.

## Moved from docs/INDEX.md Update history (S789 checkpoint)

- 2026-12-08 (S781 SkyPipit, Sam's session, full checkpoint): #4343 (hunt rows), #4345 (WEXP A2 applied, run 48009079867), #4346 (fixes-main, the ruled white background), #4347 (59 nosubj picks), #4348 (showcase rebuild in the daily build) merged; #4350 and #4351 cleared. Lane `common-subjects-reference`; Pipeline re-mint card; handoff 782.

## Moved from lanes/program-requirements-harvest (S792 checkpoint)

**Collect by Jan 15 (Sam's target; the plan on #4453, comment 7558313258, S786):** at the observed rates no type closes by Jan 15; proposed weekly targets 300 programs, 8,000 SLO and objective courses, 900 PLOs; seven night-run config follow-ups are listed on the comment. Headline 01:2xZ 2026-12-10: 20,282 Active, 15,789 complete, 118 colleges; slo_courses 46,810. S787's Delta and Monterey Peninsula loads (#4458, #4459) and the receipt-commit pitfall: [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S788 checkpoint)*, and lessons, *S787*. **Live counts follow a load (S788):** MPC and Delta read SLOs 0 because live counts were read at 09:43Z, before their loads; harvest-gap-census run 48436830354 (`d6e5ac3d`) puts MPC at 928 and Delta at 874 SLO courses, group A. **#4471** (merged, `fdbf758a`) runs harvest-gap-census after every "Course outcomes load"; COBIx's follow-up, a small PR: check (8) also asserts live-counts' `if` is main-only. **Source found, not loaded (#4472, merged, `a6182499`):** COBIx's 472-record `college_collection_paths` registry in `kb/reference/`; `kb/_cor_source_found.py` builds `kb/reference/cor_source_found.json` (25 colleges); COR still needed files them as group M `source_found` (locally I `none_found` 22 to 8, M 0 to 17); Collect hunts kind `outline_source_found` (19 rows, owner "COBI (load PR)"). It is step 1 of COBIx's freshness spec on #4455; **NEXT** items 3 to 6 (a shared "source known" helper, `loaded()` on live SLOs for the SBCC misfiled receipt, an inputs freshness block, a PR-template line), and COBIx's follow-up: carry the record's own evidence string beside the note pointer. **NEXT:** #4449's readers for Cuyamaca, Sierra and San Mateo, five sampled courses per college first.

**Outlines loaded Dec 10 (S788n):** Butte 1,238 rows, Sequoias 1,381, San Jose City 603, Santa Barbara City 2,713 (#4484, #4488, #4492, #4496); Clovis's read 48546903287 loads next ([night](../../session_788n_2026-12-10b.md)).

From the lane's NEXT, item (0), as it stood:

(0) Standing, each with its slug: lessons, *Moved from the lane (S750 checkpoint)*, *(S748 checkpoint)* and *(S742 checkpoint)*, NEXT (0), and [`conductor_mode`](../conductor_mode.md). The ones that bite first: never force a re-extraction blind (`d-rccd-pilot-no-blind-force-s671`) and never rerun a read or a load whose result is unexplained (`d-west-valley-no-blind-rerun-s727`); read a PR's whole thread before its merge or any apply of a file it carries (`p-apply-before-thread-read-s685`); since #4047 (S761) a PR never commits `commons_data.json` or its sidecars, main builds them; the conductor alone writes `.apply`, after an APPLY verdict and a clean pre-read, on its own apply branch (`d-conductor-owns-applies-s720`, `d-applies-on-own-branch-s742`); a paid read goes on a sibling branch (`p-paid-read-on-sibling-avoids-cancel-s742`); a worker's push counts once `git ls-remote` shows its head (`p-worker-push-proved-by-ls-remote-s731`). S748's and S750's standing lessons: there, too.

## Moved from lanes/commons.md (S792 checkpoint)

**LIVE (#4307, `4c8ee658`; #4323, `5c24b10e`; S779): Gavilan's PDF outlines loaded.** Read 47839879771, load run
47919429196, receipt `kb/receipts/course_outcomes_gavilan_47919429196.json`: 1,014 inserted (545 SLO, 469 objective),
13 skipped; a live SELECT (21:3xZ) finds 1,014 rows with that read run, all `pdf_outline_read` at confidence 90. The
cut lives in `kb/_course_outcomes_pdf_cut.py`; `commons_cor_still_needed` accepts outlines that print none (Citrus).
The 13 skips (11 C-numbered common courses, SPAN 23, PHIL 23 cut by `pdf_items_cut`) sit on
`hunt-courses-gavilan-pdf-outlines-skipped` (recheck 2026-12-12). Undo:
`select public.course_outcomes_delete_by_flag('pdf_outline_read', true)` (confirms 1,014 ids), then `false`.
**Sam's ruling (Dec 7, 8:20 AM PT, relayed by COBIx on #4307):** Citrus
SLOs on hold; objectives only, from its public CourseLeaf outlines. **LIVE (S782, #4370, #4386): Citrus objectives
loaded,** 972 rows (6,967 objectives at 972 of 1,029 courses, 0 SLOs), load run 48100000869, receipt
`kb/receipts/course_outcomes_citruscollege_48100000869.json` with its live SELECT (ids 116775 to 117746);
`hunt-courses-citrus-objectives-load` retired. **LIVE (S783, #4389, #4390): 29 common-number courses** read from the catalog's C-less addresses, load run 48123222618, ids 117747 to 117775, live SELECT on the receipt; #4390 merged (`ecce8cd5`). **NEXT (Citrus):** 22 codes stay on `hunt-courses-citrus-common-number-404s` (recheck 2026-12-15) with reasons; `hunt-courses-citrus-outline-stubs` (6 pages).
**MERGED (#4418, S785, issue #4409): the Simple Syllabus reader** (`kb/_simple_syllabus_read.py`), one syllabus per course (Sam, Dec 8 PM). Read 48193440338: Cerritos 930 courses (917 with SLOs, 30 with objectives; dry run 947 rows), Fresno City 1,424 (1,421 SLOs, 1,418 objectives; dry run 2,839 rows); person lines cut, `person_free` stops any. **LIVE (#4420 merged 06:30Z Dec 9; #4423 marks the failed run's rollback do-not-run):** Cerritos 947 rows (run 48207785293), Fresno City 2,839 (run 48208170496), live SELECT on each receipt; Cerritos left `queue.json`. `source_kind` admits only course_outline, catalog, other (test 12). Citrus SLOs wait on a CourseLeaf API (Sam, Dec 8, 2:15 PM PT): `hunt-courses-citrus-slos-wait-courseleaf-api`, recheck 2027-03-09.
**Known, not addressed:** the nightly Commons click-through check has failed every night since Dec 1
(`#coci-lookup/list/nomid`, `#exhibits/list/nosubj`); it is a scheduled monitor, not the merge gate. **Needs a
person:** delete the never-merge branch `claude/priority-list-screens` (head 5165a8249) on GitHub.

## Moved from lanes/common-subjects-reference.md (S793 checkpoint)

**NEXT (S749), in order:**
1. **After #3958:** confirm 1,663 picks apply, 0 refused, on the next dashboard build. Not blocking: SkyView's leftover *Dietetics/Nutritional Science* island; stale `_machine_cluster_members` and `current_home` fields.
2. **COBIx's #3956** (titles for the 137 untitled, Sam's rulings, folds, chips): Sky files it.
3. **The rest of COBIx's list:** display chips (FLNG, WEXP, AGRI, ETHS, VOCE, CDCP) and the noncredit flag; noncredit picks (#4010 and #4008 landed, above); 33 duplicate college and code keys; CIP-family headers on Subjects; course-level moves (BUS to MRKT, MGMT, ACCT and the rest).
4. Then the S744 list.

**NEXT (S744), in order:**
1. **LACCD:** 41 codes still untitled; offer Sam the 87 schedule titles that differ from the catalog as one list.
2. **The schedule-tool sweep beyond LACCD** (`r-schedule-tool-first-for-subject-titles-sam-2026-11-26`): none read.
   The most codes left in the lightning round after #3929 (before #3932's 22 titles): Glendale 31, Santa Barbara City 28, North Orange
   Continuing Education 20, MiraCosta 20, Canyons 17, Santiago Canyon 17, Allan Hancock 15. Name each college's system in `data_sources` as it is found.
3. **The Accounting move, RULED (Sam, 2:35 PM PT, 2026-12-01, relayed by COBIx: *"move them to acct"*):** ACC, ACCT, ACCTG and ACTG leave Business for ACCT, over his Business saves of 2026-11-24; Copper Mountain's ACC (ACCESS) excluded; mixed families stay in BUSI; a later college save that differs wins. The dry run (#3867, `kb/_acct_repoint_dryrun.py`): 372 M-IDs and 907 courses; re-run it from current main first and explain a difference over 5%. It is the plan's PR A, after PR 9 and PR 17, with a backup of every affected row and the ruling in the same commit (DR-25).
4. **The 35 held and the 50 under 90** (the stray-codes paragraph above): Sam's picks.

## Moved from lanes/common-subjects-reference.md (S793 checkpoint), the mapped re-mint

**The mapped re-mint, APPLIED (#4445, S786, 2026-12-09; dry run #4443; COBIx's #4419):** the 564 mapped M-IDs are pinned (`kb/reference/mapped_mids.json`); DENT M1105 and COMP M1038 split (the ids, runs and receipt: [`mid_lifecycle`](../mid_lifecycle.md), the re-mint record). **The Ready-to-remint-as-mapped card (#4444, COBIx's #4414):** `kb/_mid_mapped_readiness.py` builds `kb/status/mapped_remint_readiness.json` on `main`; eligible members only, and only paired outlines count toward the bar (`hunt-courses-outlines-not-in-pairs`, recheck 2026-12-16). After the apply: ready 552, pool 2,622, needs text 1,243, held 827 (711 weak agreement, 62 over-merge, 54 split), 202 on the bar. Two placement questions are with Sam (asked in session, S786): split the other part by sibling subject (EMST, COUN, PHMT), and whether nursing/LVN joins NRSR M1128, NRSR M1179 or VNRS M1017; the apply stands until he answers. **NEXT:** COBIx's non-blocking #4444 note (the `paired` line above the hold returns), a small PR. The S778 readiness list: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S786 checkpoint)*.

## Moved from lanes/program-requirements-harvest (S793 checkpoint), running

**Parked, displayed or standing as filed earlier** (no college is parked: the census reads `parked_college` 0, S754; eleven colleges, Monterey Peninsula to Butte; Redwoods and De Anza open; a choose-courses list's printed units are its floor, Sheet 144 card 2): lessons, *Moved from the lane (S644)*. **A refused read follows [`blocked_sources`](../blocked_sources.md) before any card.**

**Running a college:** `program-requirements-college.yml` (`college`, `extract` default `1`, so leaving it out spends; `limit`, `step`, `force` adds programs and never limits; `route`). A run files to the branch it ran on: a paid run goes on the college's branch, never `ref main`.
**A wave** (`program-requirements-wave.yml`, #3191): up to eight colleges on distinct hosts, one branch, one PR, one filing job, no table written (lessons, *Running a wave*). **DECIDED** `d-wave-one-branch-hard-stop-s644`, `d-wave-price-rate-floor-s644`.
**The display apply (#3190, #3204, #3495):** `step=display` writes the whole build, `display_college` one college; no display receipt is committed (the private bucket `cpl-receipts` holds it). The two paragraphs as they stood: lessons, *Moved from the lane (S687 checkpoint)*.

## Moved from lanes/program-requirements-harvest (S793 checkpoint), standing

**Standing pieces moved at the S739 checkpoint** (the extraction gate and one spend meter, `d-extraction-gate-every-run-s653` and `d-one-spend-meter-s654`; cheap piles under Sam's collect-with-gaps ruling, `sam-collect-with-gaps-2026-11-17`; the unblocker step, `scheduled_sessions` step 12; Rule D, `d-rule-d-from-committed-previews-s687`): each as it stood, lessons archive 9, *Moved from the lane (S739 checkpoint)*. They stand.

**The reader's page checks (#3514, #3587, #3590) and the reread waves** (rules A to D and `fold`; `refused_filed`; keep-the-better; the S683 reread plan, worked through row 73 in S691; the $40 stop per college per run, `d-reads-stop-is-forty-dollars-s685`): the paragraph as it stood, with its slugs, lessons archive 9, *Moved from the lane (S714 checkpoint)*.

**Posts and NEXT lists of S742 to S766** (the catalog speed-up `r-catalog-speedup-recs-sam-2026-11-28`, S749's signed-in verdicts, S750 to S766's posts): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md) (*S745*, *S754*, *S757 night*, *S764*, *S765 checkpoint*) and [`roadmap_archive_9`](../../roadmap_archive_9.md) (*S786 checkpoint*); open items are in NEXT below.

**San Diego Mesa's found pages (#4437 merged 11:51Z 2026-12-09):** rule B now types a looked-up curriQunet entry by its other tabs; next, one free capture of San Diego Mesa, then a paid read of what it files (`hunt-programs-sdmesa-lookup-found-rule-b`; Imperial Valley 45036 may be the same case). The S786n paragraph as it stood: [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S786 checkpoint)*.

## Moved from docs/INDEX.md Update history (S793 checkpoint)

- 2026-12-08 (S783 SkyHeron, Sam's session, light checkpoint at start): a checkpoint of S782's afternoon: #4370 and #4386 (Citrus objectives, 972 rows live), #4384 (Library part B) with apply #4387, #4385 (List panel follow-up). Lanes `commons`, `library`; handoff 784.

## Moved from docs/INDEX.md Update history (S792 checkpoint)

- 2026-12-08 (S782 SkyWombat, Sam's session, light checkpoint at start): the web session took the S782 queue over from the phone session (which finishes #4369 and #4370); `main` red behind #4382. No lane moved; handoff 783.

## Moved from lanes/program-requirements-harvest (S792 checkpoint 2, 2026-12-11)

**S791 (2026-12-10).** **Outline readers for Cuyamaca, Sierra and San Mateo merged** (#4527, #4449; flags `source_cuyamaca_outline_pdf` 85, `source_sierra_outline_page` 70, `source_san_mateo_outline_pdf` 60), and they stop at the first refusal (#4528, COBIx's note 2). Their gap fixes (objectives and codes the trials missed) are draft #4535. **Queued by Sam behind COBI's work** (`d-outline-readers-queued-behind-cobi-s791`): #4535, the five C-ID pages, the Sierra and San Mateo re-trials, then the full reads and the loads. COR waves w2a and w2b filed their reads from the drops repo (#4530, #4534). **#4545 (#4478) merged:** the not-in-catalog letters A and D leave the targets as *set aside, college to confirm* (ruling below); harvest-gap-census run 48676109835 dispatched on `main` after it. **NEXT:** read that census (the set-aside count and the new targets), then the catalog-only census `r-catalog-only-programs-count-sam-2026-12-09` asks for.

## Moved from lanes/program-requirements-harvest (S792 checkpoint 2, Collect by Jan 15)

**Collect by Jan 15 (Sam's target; the plan on #4453, comment 7558313258, S786):** proposed weekly targets 300 programs, 8,000 SLO and objective courses, 900 PLOs. **#4471** runs harvest-gap-census after every "Course outcomes load"; COBIx's follow-up: check (8) also asserts live-counts' `if` is main-only. **Source found, not loaded (#4472):** `kb/reference/cor_source_found.json` (25 colleges) files group M `source_found`; **NEXT** COBIx's freshness spec on #4455, items 3 to 6 (a shared "source known" helper, `loaded()` on live SLOs for the SBCC misfiled receipt, an inputs freshness block, a PR-template line), and the record's own evidence string beside the note pointer. The paragraph as it stood, with S788's live counts and S788n's four outline loads (Butte, Sequoias, San Jose City, Santa Barbara City; Clovis's read 48546903287 next): [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S792 checkpoint)*.

## Moved from docs/INDEX.md Update history (S792 checkpoint 2)

- 2026-12-08 (S783 SkyHeron, Sam's session, light checkpoint at start): a checkpoint of S782's afternoon: #4370 and #4386 (Citrus objectives, 972 rows live), #4384 (Library part B) with apply #4387, #4385 (List panel follow-up). Lanes `commons`, `library`; handoff 784.

## Moved from lanes/commons.md (S792 checkpoint 2)

**LIVE (S779 to S785): Gavilan's PDF outlines (1,014 rows), Citrus objectives (972 rows) and 29 common-number courses, and the Simple Syllabus reader (Cerritos 947, Fresno City 2,839):** each load's receipt carries its live SELECT; the block as it stood: [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S792 checkpoint)*. **Open from it:** `hunt-courses-gavilan-pdf-outlines-skipped` (recheck 2026-12-12); `hunt-courses-citrus-common-number-404s` (22 codes, recheck 2026-12-15) and `hunt-courses-citrus-outline-stubs`; Citrus SLOs wait on a CourseLeaf API (`hunt-courses-citrus-slos-wait-courseleaf-api`, recheck 2027-03-09). **Known, not addressed:** the nightly Commons click-through check has failed every night since Dec 1 (`#coci-lookup/list/nomid`, `#exhibits/list/nosubj`); a scheduled monitor, not the merge gate. **Needs a person:** delete the never-merge branch `claude/priority-list-screens` on GitHub.

## Moved from lanes/program-requirements-harvest (S792 checkpoint 2, display build)

**Display build `ec5874a88566` is live** (S754, #3969; it carries `checks.confidence_bar` and `checks.flags` to every displayed program; the census of 2026-11-29 on `main`): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/program-requirements-harvest (S758 checkpoint)*.

## Moved from lanes/cer-procedures.md (S794 checkpoint)

- **Moved verbatim to `docs/exhibit_canonicalization_lessons_archive.md`:** the CER decision-plan applier (#3118, #3120; *Moved from the lane (S678 checkpoint)*), and in *Moved from the lane (S679 checkpoint)* the fold's one issuer (#3116, `kb/fold_issuer.py`, `effective_issuer`), readers ignoring a saved row on an emptied title (**DECIDED** Sky and COBIx, 2026-11-11, #3110), the exhibit subject fill (#3119; `kb/exhibit_subject_out/worklist.json`), a person's save never returning (`d-person-saved-never-returns-s666`), the *(ASE <code> standards)* title rule, and a decided Review card staying decided (`d-exhibits-review-reads-saved-titles-s649`, `d-review-builder-anon-read-s649`). All stand.
- **Moved verbatim to `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S642)*:** the applier's retry-safe undo (S639, #3123; `tests/cer_decision_apply_retry_test.py`), the family live on 25 titles under `credential-family-s638@bot` (undo `credential-family-apply.yml` `mode=rollback`), Sheet 181's four rulings (all carried out; `d-sheet-181-replies-2026-11-11`) and the S639 conductor's two titles left for a person.

## Moved from docs/INDEX.md Update history (S794 checkpoint)

- 2026-12-08 (S784 SkyTakahe, Sam's session, full checkpoint): #4400 (fixes-main, the WEXP pins read the synced state), #4401 (WEXP A2 dry run) and #4404 (applied: CRIM M10HY to WEXP M10HY; rekey run 48163732068, 0 rows live), #4402 (CPL Pathways Reading line, issue #4391), #4396 and #4397 (showcase); #4406 open; one KB note (a re-run tests the original merge); handoff 785 (SkyKiwi).

## Moved from docs/INDEX.md Update history (S795 checkpoint)

- 2026-12-09 (S786 SkyFalcon, Sam's session, full checkpoint): #4440 (Cerritos showcase Rev 52), #4441 (Library on a magic-link sign-in), #4442 (library_check reads a showcase page), #4443 and #4445 (the mapped re-mint, dry run and apply: 564 pinned, DENT M1105 and COMP M1038 split), #4444 (the Ready-to-remint-as-mapped card), #4454 (fixes-main: SkyView payloads rebuilt). Lanes `program-requirements-harvest`, `common-subjects-reference`, `library` and `sierra-retrieval-corpus` compacted; handoff `session_787_handoff.md`.
- 2026-12-09 (S785 SkyKiwi, Sam's session, light checkpoint): A2's daily build verified; #4416 (UA Local 342 and Iron Workers hunt rows retired; A3 waits on its list); the other S785 session's #4410 and #4418 (the Simple Syllabus reader). Handoff 786.

## Moved from lanes/program-requirements-harvest (S796n night, Chaffey)

**S793 (2026-12-11).** **Chaffey's outline reader merged (#4570; Sam in session: a Chaffey-only exception to the Dec 10 reader hold `d-outline-readers-queued-behind-cobi-s791`):** report 225 by plain GETs, 1225 the PDF fallback, an identifying user agent, stop on any 403; it loads SLOs and objectives, files the "(ACES-ILO: ...)" lines as institutional outcomes, and skips and notes the 6 Historical entries. Trial run 48716654993 read 5 courses right (HS 15's 5 SLOs match the page; 883 Active) but filed "TOP Code: ... Transfer Status" as the course title; #4582 fixed it; S794n's trial rerun passed (run 48753616292); the full read (run 48755220313) loaded Chaffey's outlines at 12:19Z 2026-12-11 (the harvest gap census, run 48781335456, followed). #4592 merged (the receipt with its live SELECT, the verdict fix); its hunt row is closed. Live at 06:20Z Dec 12: 875 slo, 883 objective.

## Moved from lanes/commons.md (S796 checkpoint, 2026-12-12)

The pointer lines, verbatim.

**Moved (S777):** S776's seven Commons items (#4270 to #4278), #4280 (a job leaves Sam's Priority List when nothing awaits him; `cplCommons.cardFold.v2.priority.cobiWorking`; **DECIDED** the link-blue Prompt Bot button stays, Sam, Dec 6 5:51 PM PT) and #4281 (the live-read-failed line): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S777 checkpoint)*.
**Moved (S779):** the #4313 and #4307 OPEN lines as S778 left them: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S779 checkpoint)*.
**Moved (S778):** #4297's paragraph (a ruled job waits on its PR), S777's Gavilan and Citrus IN PROGRESS block and COBIx's #4281 notes as they stood: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S778 checkpoint)*.
**Moved (S785):** the #4336 and #4306 lines: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S785 checkpoint)*.
**Moved (S783):** the #4326 and #4313 OPEN lines as S779 left them (#4326 merged): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S783 checkpoint)*.

## Moved from lanes/program-requirements-harvest (S797 checkpoint)

The S792 paragraph, verbatim:

**S792 (2026-12-10).** **COR loads:** nine merged w2a and w2b reads have no load receipt (American River, Cosumnes River, Folsom Lake, Sacramento City, San Bernardino Valley, Southwestern, El Camino, Grossmont, Santa Rosa), they load by `cor-wave-intake.yml` `mode=load` once `main` is green (10,808 rows; the handoff names the head shas). Cuyamaca is #4565, then `.load` `host=cuyamaca`; Clovis fails check 11 (objectives heading) and needs a reader fix and a paid reread. Outlines 44 to 35 to 34. The Outlines card gains two states (*read filed, not loaded*; *read on a branch, not merged*). The outcomes sidebar is #4564 (high-risk, shard 4): five Dec 9 export rulings filed (the sixth, Pasadena City College, joins `collect_hunts.json` in a follow-up PR), Chaffey kept *none* (a runner read settles it), rechecks moved to Dec 18; NEXT a guest read for Glendale and Merced (fix or drop Merced's *C. SLO C* first); the Ventura district reader waits on Sam's reader hold (#4449 section 6). **BLOCKED: Delta's 2026-27 PLO book** (16 Active programs: 15 outcomes-only, 46410 an empty list; file like #4458, confidence 90, the file hash): its staged folder, like the check files `outlines_44` and `outlines_30_sidebar`, is on the Programs machine, out of a cloud session's reach; Sam was asked for a pushed branch. **Standing from S791:** the outline readers queued behind COBI's work (`d-outline-readers-queued-behind-cobi-s791`: #4535, the five C-ID pages, the Sierra and San Mateo re-trials); read harvest-gap-census run 48676109835 (the set-aside count, the new targets), then build the catalog-only census. The S791 paragraph as it stood: [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S792 checkpoint 2)*.

## Moved from docs/INDEX.md Update history (S797 checkpoint)

- 2026-12-09 (S787 SkyOsprey, Sam's session, full checkpoint): #4458 (Delta outlines, 1,469 live rows) and #4459 (Monterey Peninsula, 2,459 live rows) loaded with their live SELECTs; #4461 and #4465 (MPC hunt rows, the label rename); #4450 and #4451 (Sierra hardening) merged and deployed with #4462 (a library piece found by its page text, read at the passage) at 18:10Z, before the salt; #4464 (notes, not yet deployed) and #4466 (Sierra hunt rows). KB note `methodology-a-long-page-is-read-at-the-passage-the-question-names`; handoff 788 (SkyHarrier).

## Moved from docs/INDEX.md Update history (S800 checkpoint)

- 2026-12-10 (S788 SkyHarrier, Sam's session, light checkpoint): #4468 (Sierra smoke 7t reads the Ironworker figure from the page's data, not a typed-in 31.5) and #4473 (fixes-main, the nosubj checks follow the live worklist) merged, then #4471 (harvest-gap-census after every outcomes load) and #4472 (outline sources found but not loaded, group M); #4479 (7t's figure stands alone) open; lessons S758-S759 moved to archive 10; handoff 789.

## Moved from docs/INDEX.md Update history (S801 checkpoint)

- 2026-12-10 (S789 SkyKestrel, Sam's session, full checkpoint): #4498 and #4503 (queue_lock exits 2 on an unknown command), #4499 (smoke 16x, a forged x-forwarded-for held), #4500 and #4509 (Sierra's stored chats scrubbed, 8,132 and 90, none left), #4502 (Made for Student/Community), #4504 (Library upload only, Supabase Storage), #4506 (ask COBIx directly), #4507 (#4456); #4514 and #4515 open (backup drop record, pg_cron step 1). New KB note `playbook-a-declared-table-must-exist-before-the-file-runs`.

## Moved from lanes/commons.md (S802 checkpoint)

From `docs/reference/lanes/commons.md`, *Status*, verbatim:

**RULED (Sam, 2026-12-09, about 5:31 PM PT, #4478)** `r-split-catalog-headline-sam-2026-12-09`: the Colleges and catalogs headline reads catalog items (programs and program outcomes) and course outline items (course SLOs and objectives), the pooled figure under them (`catalog_coverage.statewide.split`). Same PR: the Priority List job *Catalog data still to collect* (`catalogdata`), the `stuck` job renamed *Colleges with no course outlines loaded*, with stuck as nothing loaded and no read can run (the builder's `slo_next`), *Catalog websites pre-checked* moved off the card, and *Colleges with every Active program collected* (a college the live census lists nothing for reads 0 left). **Merged S791 (#4545, COBIx's patch, `ad1e7343`);** harvest-gap-census run 48676109835 followed on `main`. **Also S791, the exhibit card's data:** #4544 (#4519, COBIx's patch) retired 410 stale exhibit titles and folded 32 cut-off ones (`stale_kb_entry` 816 to 374; `kb/unified_titles.json` 6,347 to 5,905; receipt `kb/stale_title_retires/receipt_2026-12-10.json`; `kb/retired_titles.py` keeps the nightly fold from adding one back).

## Moved from docs/INDEX.md Update history (S802 checkpoint)

- 2026-12-10 (S792 SkyFinch, Sam's session, full checkpoint's documents after S791's emergency handoff #4547): S791's #4523, #4527, #4528, #4531, #4536 to #4541, #4543 to #4546 recorded in the funding, library, harvest and Commons lanes; the four lanes compacted under 20,000 bytes (retired text verbatim in `cpl_funding_lessons_archive_5`, `library_lessons_archive_3`, `roadmap_archive_9`); `kb/README.md` names `retired_titles.py`; cpl_memory rows drafted as a receipt for the conductor.

## Moved from lanes/cer-procedures.md (S803 checkpoint)

**`classifier_run` is written on every run (S794, 2026-12-11):** it read null on the Dec 9 and Dec 10 runs because all 18 waiting titles already held an answer under the night's procedures and hints, so the run asked nothing and wrote null, which also stood for "did not run". `classifier_record` in `kb/_cer_procedures.py` now always writes `ran`, `reason`, `at`, `offered`, `asked`, `answered` (calls), `titles_answered`, `error_count`, `first_error` and `errors`; a run whose every call fails ends red (`classifier_failed`). Guarded in `tests/cer_procedures_test.py`.

Sam, 2026-12-04, 7:30 AM PT (`d-subject-fill-nightly-on-sam-2026-12-04`): *"601 credentials with no Common SUBJ: let the nightly fill run, and take kb/exhibit_subject_out/worklist.json in batches."* **LIVE (#4184):** `cer-procedures.yml`'s `subject_fill` defaults on, so the nightly writes; a subject already on a title never moves. Live count of `exhibit-subject-s638@bot` rows before the first nightly under the new default: 1,492 (2026-12-04T17:30Z). Batch 1 (#4185), the folded-discipline fix (#4200) and the batch 2 finding: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S776 checkpoint)*. **NEXT:** (1) the first nightly under the default runs 2026-12-05T07:47Z (the last run, 47375828557, was 2026-12-04T16:25Z, before #4184 went live): read the `exhibit-subject-s638@bot` count against 1,492 and the fill's receipt, and confirm the 4 folded-discipline fills landed; (2) the next batch: the 35 IBEW and Iron Workers titles, plus whatever the nightly leaves, each fixed at its rule's source; (3) optional: a per-run ceiling on the fill and a per-receipt undo. **Held by Sam, do not act:** the 2 exhibit *Another look* cards, the 816 unused exhibit titles, the 9 held exhibit titles.

## Moved from docs/INDEX.md Update history (S803 checkpoint)

- 2026-12-11 (S792 SkyFinch, Sam's session, second full checkpoint at WARN): #4548, #4549, #4550, #4553, #4554 and #4556 recorded; Sam's six Dec 10 rulings (the gate, check_generated's scope, skipped main runs, the video withhold, migrations-only writes, #4552's gating) in the governance, funding, repo-size, harvest and library lanes; 11 memory rows as `kb/migrations/2026-12-11_s792_cpl_memory_rows.sql`; handoff `session_793_handoff.md`.

## Moved from lanes/program-requirements-harvest (S803n, Dec 13 re-plan)

**Rereads by district (S803n, the 08:12Z firing of Dec 13):** oldest read first by a live read of each college's newest `loaded_at`; Merritt and Columbia (both loaded Oct 16) took a free capture (49086069096, 49086071106; `hunt-programs-rotation-captures-merritt-columbia-s803n`), then Cañada, Oxnard and Imperial Valley. **The 09:12Z firing:** Merritt, Cañada, Imperial Valley and Oxnard list nothing to read; College of the Siskiyous 40178 is read and live (read 49095053113, $0.05; load 49095189643; 74 rows at 09:55Z; #4706, waits on COBIx); Berkeley City's capture 49092870117 lists 21 and paid read 49096388993 ($1.44, 0 errors) is filed and not loaded (`hunt-programs-berkeley-city-read-filed-not-loaded-s803n`: hold 37797's reread, load 37808); **The 11:12Z firing:** Berkeley City is live (load 49102655362 inserted 37808, reread 49102761712 replaced 17; 90 rows at 11:16Z; #4708, waits on COBIx; 37797 held, `hunt-programs-berkeley-city-37797-reread-held-s803n`); Los Angeles City, Compton and Woodland's paid reads ($4.48) found nothing new and no reread was sent (on a PDF route, read only a listed program whose coverage rose or whose page was not found before); Compton 37970, 38172 and 38175 read empty (`hunt-programs-compton-three-lookup-reads-empty-s803n`); Madera lists nothing. **The 12:12Z firing:** Cerro Coso's four looked-up programs are live (read 49109087335, $0.47; load 49109408959; 60 rows at 12:28Z; #4710, waits on COBIx; 30793 and 42678 held, `hunt-programs-cerro-coso-30793-42678-read-empty-s803n`); Barstow, Sierra, Santa Rosa, West Valley and Yuba list nothing that qualifies; Folsom Lake's read ($0.54) returned the filed courses and no reread was sent (a preview's coverage rise is not a better read; read a program whose page was not found before); Copper Mountain's five and Evergreen Valley 07516 are listed and not read (`hunt-programs-copper-mountain-evergreen-listed-not-read-s803n`); American River's capture ended red on its hand-filed PDF's hash (`hunt-programs-american-river-hand-filed-hash-differs-s803n`). **The 13:12Z firing:** Copper Mountain's five are read and live from the college's revised catalog file of Nov 18 (read 49114104003, $0.47; reread 49114320607 replaced 5; 48 rows at 13:18Z; #4713, COBIx No blockers); College of the Canyons, Golden West, Coastline and San Bernardino Valley list nothing that qualifies; College of San Mateo's capture answered 241 of 277 pages and its four listed programs were not read (`hunt-programs-san-mateo-partial-capture-four-not-read-s803n`); on a PDF route, compare the capture's file with the filed records' file before ruling a reread out. **NEXT** in the rotation: Taft, Merced, Lemoore, Feather River, San Joaquin Delta; Porterville after the 06773 guard.

## Moved from docs/INDEX.md update history (S804 checkpoint)

- 2026-12-11 (S793 SkyLark, Sam's session, full checkpoint at WARN): #4570 (Chaffey outline reader), #4572 (MUSC decisions and unfold dry run), #4571 (Calbright catalog), #4576 and #4561 (fixes-main) recorded; Sam's four rulings (Chaffey reader exception, statewide MUSC/VNRS/ACCT moves and the unfold rule, Path to 2030, Calbright 38573) in the CSR, harvest and Commons lanes; CSR and harvest lanes compacted (verbatim in `roadmap_archive_9`); 9 memory rows drafted as `kb/receipts/cpl_memory_s793_rows_2026-12-11.sql`; KB note `methodology-a-live-trial-catches-what-a-clean-fixture-hides`; handoff 794 (SkyWren).

## Moved from lanes/program-requirements-harvest (S803n records)

**S793 (2026-12-11), Chaffey's outline reader and first load** (#4570, #4582, #4592; 875 slo and 883 objective rows live at 06:20Z Dec 12; its hunt row closed): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S796n night, Chaffey)*.
**S797 (2026-12-12): Cuyamaca's first outline load is live.** #4565 had loaded nothing; #4657 pushed `kb/course_outcomes/.load` `host=cuyamaca`: receipt `course_outcomes_cuyamaca_48985687496.json`, 1,434 inserted and 3 skipped, and a live SELECT read ids 143992 to 145425, 1,434 rows. Chaffey's outlines read live again (1,758 rows) and Calbright's #4588 records are live.
**Calbright's 2026-27 catalog merged (#4571):** 50 program outcomes, clock hours, 42338 Data Analysis; Sam paired the noncredit IT Support Program with Active 38573, not 46480, and flagged 41215 and 42862 as possibly COCI-only. **Applied** (#4588, run 48910323792): 11 rows, 11 with outcomes, 11 in hours, 50 outcomes, read live at 06:20Z Dec 12 (S796n). The Dec 9 recheck (run 48709371888, signed in) found 5 departments and 0 courses, so Calbright stays on Outlines; set a new recheck date on `hunt-courses-elumen-guest-calbright`.
**COR waves:** w2a and w2b are loaded (runs 48716583029, 48720928723): 10,808 rows live at 06:21Z Dec 12 (S796n), the nine receipts merged (#4625); **NEXT:** the 68 pages not read (`hunt-courses-el-camino-grossmont-pages-not-read-s796n`). **San Diego Mesa (S796n, Dec 12):** the 8 looked-up programs are live (read 48946604660, $0.62; load 48953963672, 8 of 8; 185 rows at 08:46Z; #4634). Coalinga (#4637) and San Diego City (#4639) merged; Miramar's 12 are live (#4640). Miramar 05088 is restored (#4643, #4647, run 48979079470; live at 13:23Z Dec 12). **NEXT:** before any reread, read each replaced row's filed checks; **Allan Hancock (S803n, Dec 13):** the read of 40 is live but for two: load 49078048925 inserted 19898, reread 49078180386 replaced 37, 170 rows at 06:45Z (#4702, waits on COBIx); 12129 and 30363 keep their filed records, since the reread would drop `noted_figures_differ` and its confidence (`hunt-programs-hancock-12129-30363-rereads-held-s803n`, owner Sky (Programs): the reread path carries a named gap forward, then the two are sent); 42 looked-up programs unfiled by rules A and B (`hunt-programs-s796n-lookup-found-unfiled-by-rule`); Southwestern's catalog answered a challenge (`hunt-programs-southwestern-catalog-challenge-s796n`; again on Dec 13, capture 49078943146).

## Moved from docs/INDEX.md update history (S805 checkpoint)

- 2026-12-11 (S794 SkyWren, Sam's session, full checkpoint): red `main` fixed (#4591), the merge gate's freshen and carry rule (#4595; known bug: `behind` is never reported), the sign-in code box (#4599), #4580 and #4557 merged; open in the wave: #4596 (Fix 1, draft), #4597 (classifier counts), #4598 (Dec 10 *Another look* rulings), #4600 (sign-in confirm card). Notes: `methodology-mergeable-state-behind-needs-the-up-to-date-rule` (new), `methodology-a-rerun-tests-the-original-merge` (a label run). Handoff 795 (SkyFinch).

## Moved from docs/INDEX.md update history (S806 checkpoint)

- 2026-12-11 (S795 SkyFinch, Sam's session, full checkpoint): 21 PRs merged; the gate's freshen keys on compare `behind_by` (#4606); the MUSC unfold applied and re-keyed (#4581, #4607; runs 48852834554, 48854123845); Sam's sign-in confirm fixes (#4609); handoff `session_796_handoff.md`.

## Moved from docs/INDEX.md update history (S807 checkpoint)

- 2026-12-12 (S800 SkyWren, Sam's session, full checkpoint): #4666 (the P2 config plan, applied 20:17Z, run 49020719368), #4670 (a confirmed p2 attestation counts `nc_transition`), #4667 (stamp pin live) and #4672 (funding lane trim) recorded; #4671 open; the My CPL Stories manager mock and Sam's four rulings on it in the library lane; library and funding lanes compacted (verbatim in `library_lessons_archive_3` and `cpl_funding_lessons`); no KB note; handoff `session_801_handoff.md` (SkyHeron).
- 2026-12-12 (S797 SkyHeron, Sam's session, full checkpoint at WARN): #4657 (Cuyamaca's first outline load, 1,434 rows live), #4655 and #4656 (a picture's size on the page, `cpl_library_pictures.shown_pct`), #4658 (phone hero crops) recorded; #4659 (the funding page's four-part square and story hero) open with its config wording receipt to apply after merge; carries #4653's lane text; one KB note, `methodology-saved-text-and-code-default-change-together`; handoff `session_798_handoff.md` (SkyPlover).

## Moved from lanes/program-requirements-harvest (S808n night, 2026-12-14)

Mission's saved address (24-25 in its path) is the 2026-27 catalog (page read 49086451315; its hunt row is dropped).



## Moved from docs/INDEX.md update history (S808 checkpoint)

- 2026-12-12 (S801 SkyHeron, Sam's session, full checkpoint): #4675 (one P2 `NC_PERIOD` per language), #4678 and #4682 (two red `main`s: a carried-over retired word, a suite past the 2 GB heap), My CPL Stories as table #4676, `.apply` #4683, seed #4677 and tab #4679 (new lane `my-cpl-stories`), #4680 (Library Start without a stand-alone Remediate); note `methodology-a-jsdom-window-frees-once-its-block-yields-the-event-loop`.

## Moved from lanes/cer-procedures.md (S808 checkpoint, 2026-12-14)

**LOADED (#4299, `148fc0a6`; #4304, `e27aa6f3`; S779):** the dec7 filing (25 corrections, 59 nosubj picks, 23 PLMB
cross-reference rows in `cross_ref_subjects`) loaded at 20:20Z (run 47909477406); `emergency_smpl_2026-12-07` at 20:58Z
(run 47916692926), and a live SELECT finds 92 rows for `exhibit-subject-emsmpl-s777@bot` (92 expected). That load
emptied the no-subject worklist, which turned three tests red (#4326, [`commons`](commons.md)). **NEXT:** (1) add the
59 nosubj picks to `kb/reference/nosubj_subject_rulings.json`; (2) G1346 (Sam's target FIRE, the filing expected BIOL, the
Catalog reads ENVS): a one-title follow-up filing with current_code ENVS; hunt row `hunt-exhibits-g1346-subject-skip` (S781, recheck 2026-12-10); (3) DONE (S785, Dec 9): the UA Local 342 and Iron Workers hunt
rows retired at their recheck, every title holding a subject (worklist `no_subject` 0); (4) the seven held titles stay with Sam;
`kb/reference/exhibits_production_2026-12-05/never_reflag_pairs.csv` is reference only.
**OPEN (#4718, Dec 13):** filing `nosubj_2026-12-13` loads Sam's 29 nosubj picks (8:05-8:09 AM PT; CARP 16, HVAC 6, DRAF 3, CNST 3, ENVS 1) under `exhibit-subject-nosubj13-s803@bot`, and the fill's `course_code()` now reads whole local prefixes, with five added to the subject map. **After merge:** dispatch `exhibit-common-subjects-load.yml` with mode=preview and then mode=on (expect 58 rows), run one live SELECT for the cohort, and expect worklist `items` 0 after the next nightly run.
**The classifier's HTTP 413 (2026-11-07 to #2925, S604) and the procedures report's Pages fix (#2924):** `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S640)*. **#4597 (merged 2026-12-11):** `classifier_run` is written on every run (answered, error counts and a reason); a night with nothing to ask had left it null. First reading, run 48908643089 (2026-12-12T01:01Z): `ran: 6 calls answered`, 332 offered, 90 asked and answered in 6 calls, 0 errors, $1.94; 242 titles remain for later nights. Read each nightly report's `classifier_run.answered`, `errors` and `reason`.
**IN FLIGHT (S803, 2026-12-13): the 29 credentials with no Common SUBJ.** Sam ruled them in the Exhibits chat, 8:05 to
8:09 AM PT (CARP 16, HVAC 6, DRAF 3, CNST 3, ENVS 1; 31 exhibits); COBIx handed them over on `cobix/handoff-20261213`
(`handoffs/20261213/exhibits-nosubj-29/`). A worker files them as `nosubj_2026-12-13` in
`kb/_exhibit_common_subjects_load.py` (cohort `exhibit-subject-nosubj13-s803@bot`) with the root-cause fix:
`course_code()` in `kb/_exhibit_subject_fill.py` keeps multi-word and parenthesized prefixes, and five prefixes (REF A/C,
CRPNTRY, DRAFT, CNSTR, SWM TEK) join `kb/reference/subject_discipline_map.json`. Live read about 15:50Z: none of the 29
keys holds a subject row, so every row is an INSERT. **LOADED (S804):** #4718 merged; preview run 49141804834 (29
inserts, 58 rows), then `mode=on` run 49142269160 wrote 58 rows, 0 skipped (receipt
`kb/exhibit_subject_out/production/saved_2026-12-13T17-50-14Z.json`). Live SELECT 17:51Z: 29 `subj_override` and 29
`subj_source` rows under `exhibit-subject-nosubj13-s803@bot` (CARP, CNST, DRAF, ENVS, HVAC). **NEXT:** the next nightly
CER procedures run (it runs the fill) should read the no-subject worklist 29 to 0; record that count here.
Sam, 2026-10-30: *"Have a good look at the current CER and notice how crowded it is and not intuitive to navigate. It is
now part of our Catalog Commons overall project and I want you to help me make it much more manageable and simple."*
Design record: mock-up https://claude.ai/artifact/6fTBpjkrGseEb7h3gaPnSM (version 26), source
`docs/visuals/2026-10-30-cer-exhibits-redesign-mockup.html` (#2595, merged). Built so far: the high school and ROP
rule and the CPL-AI dialog (#2601); the Exhibits tab's Review queue (SkyRowanberry, 2026-10-31, below). What Sam ruled in the
mock-up, each his words in the lessons doc (`docs/cer_v2_redesign_lessons.md`, 2026-10-30):

## Moved from lanes/program-requirements-harvest.md (S808 checkpoint, 2026-12-14)

**Open from S792 (2026-12-10):** Clovis fails check 11 (objectives heading) and needs a reader fix and a paid reread; **BLOCKED (S801):** its host is unreachable from the sandbox, so the reader could not be tried (`b-clovis-objectives-heading-unseen-s801`); trial it after Dec 13 UTC. The outcomes sidebar (#4564, merged): NEXT a guest read for Glendale and Merced (fix or drop Merced's *C. SLO C* first); the Ventura district reader waits on Sam's reader hold (#4449 section 6). **BLOCKED: Delta's 2026-27 PLO book** (16 Active programs; file like #4458, confidence 90, the file hash): its staged folder is on the Programs machine, out of a cloud session's reach; Sam was asked for a pushed branch. **Standing from S791:** the outline readers queued behind COBI's work (`d-outline-readers-queued-behind-cobi-s791`); read harvest-gap-census run 48676109835, then build the catalog-only census. The S792 paragraph as it stood (the nine COR loads, since live): [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S797 checkpoint)*.
**S793 to S803n before the re-plan** (Chaffey's outline reader and first load, the COR waves w2a and w2b, San Diego Mesa, Miramar, Allan Hancock, Southwestern's challenge, Pasadena's draft): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S803n records)*; each open item keeps its hunt row. **RULED, tail mode (Sam, 2026-12-13, relayed in session; [source](../../rulings_sources/2026-12-13-collect-replan.md)):** a paid program read fires only at 25 or more programs ready to read (`python3 scripts/programs_ready_to_read.py`) or when a hunt row frees a batch; free rotation captures run on Monday's and Thursday's first firing only; no keep-better reread is dispatched; the outline lane runs first (his Dec 10 reader hold, `d-outline-readers-queued-behind-cobi-s791`, is lifted for it): Sierra (1,446 rows, load 49148482011, #4731) and College of San Mateo (820 rows, load 49148335383, #4730) are read and live at 18:47Z Dec 13, their remainders in `hunt-courses-sierra-san-mateo-outline-remainders-s803n`; **NEXT** the new-only rereads (#4770; Shasta's 92 courses live, #4772), one a night (`hunt-courses-new-only-rereads-three-hosts-s808n`), then the `outline_source` hunt rows; no outreach to a college without his OK. **The two bounded builds reported little to gain:** the Program Course File sample (#4727) unlocks 1 of 150 `no_closed_list` programs, and the Data Mart's gateway answered 403 on the fifth fetch (`hunt-programs-datamart-gateway-403-s803n`, owner Sam); the sibling-page heading split (#4726, a draft by decision) took 0 sections for 23 programs on real page text (`hunt-programs-job4-item4-shared-pages`; **NEXT** size the shared-list record). **The Collect headline's tail rule** (#4725, `r-collect-tail-set-aside-sam-2026-12-13`) is built and switched off by #4730: **NEXT** `hunt-commons-tail-rule-off-six-checks-s803n`. The session's record: [`session_803n_2026-12-13`](../../session_803n_2026-12-13.md). **Rereads by district (S803n, Dec 13), 26 colleges captured:** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *(S803n, Dec 13 re-plan)*; open: `hunt-programs-san-mateo-partial-capture-four-not-read-s803n`. Dec 14's five captures read whole, no paid read (`hunt-programs-rotation-captures-merritt-columbia-s803n`). **NEXT** in the rotation, Thursday Dec 17: the next five by newest `loaded_at`; Porterville after the 06773 guard. San Jose City 18738's refused read is a pin that does not bind on a page title opening with its department (`hunt-programs-sjcc-18738-only-refused-s796n`, owner Sky (Programs)). **Pasadena:** draft #4568; after #4564 merges, rebase it, add PCC to `WANT` in `tests/cor_export_requests_dec9_test.py`, mark it ready. #4567 (the Outlines card states) is cleared.

## Moved from lanes/commons.md (S809 checkpoint)

**S796 and S797 (2026-12-12): Chaffey's outline read and the clarity test samples.** #4592 merged and its load is live (S797 read 1,758 rows: 875 slo, 883 objective); `tests/commons_clarity_units.test.js` reads a synthetic *Sample Test College*, and #4646 (merged) gives check (7) its own synthetic sample and a zero-samples guard. **NEXT:** the student-columns NEXT above, high-risk.

**LIVE (S802, #4689 merged, 2026-12-13): Settled and parked** (`r-commons-settled-parked-norm-sam-2026-12-12`, Sam's words verbatim in #4689's body). A lightning-round card shows only items awaiting Sam; a settled or parked item moves to a calm section grouped by card, job and reason. `stuck` read 34 and now reads 5 active (Copper Mountain, Imperial Valley, Madera, Napa Valley, Victor Valley). A new outline reason, `loaded_since_count`, covers a college loaded after the count (Cuyamaca). `priority_items.json` carries `parked` (built on main, never in a PR).

## Moved from docs/INDEX.md update history (S809 checkpoint)

- 2026-12-13 (S802 SkyPhalarope, Sam's session, full checkpoint): Sheet 201 answered (funding text "leave", Library item 13 "split"); #4686, #4687, #4688 (Library fixes, Seen by All Colleges, the long-document split on Sierra's read); #4689 (Commons Settled and parked, `stuck` 34 to 5); #4691 (37 stories live); #4693 (stories v2, waiting); #4694 (red `main`: the pin held a code-derived file). New note: `methodology-a-data-pin-must-exclude-files-derived-from-code`.

## Moved from lanes/cer-procedures.md (S810 checkpoint, 2026-12-15)

**Moved (S779):** the #4304 MERGED and #4299 OPEN lines as S778 left them: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S779 checkpoint)*.

**Moved (S778):** #4295's ASE entry paragraph (plan `ase-bundle-a6-t6-l3-2026-12-07`, the `overrules` field, apply run 47837175470) and the #4299 OPEN line as S777 left it: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S778 checkpoint)*.

**LOADED (S804): the 29 credentials with no Common SUBJ** (58 rows, `exhibit-subject-nosubj13-s803@bot`, run 49142269160): the paragraph verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S808 checkpoint)*. **NEXT:** read the nightly CER procedures run's no-subject worklist (expect 29 to 0) and record the count here.

**#4718 (the 29 nosubj picks) merged and loaded (S804):** its OPEN line as S803 left it, verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S808 checkpoint)*.

**PARKED #3482 (issue #3524) and the #3472, #3515, #3520 pointer:** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S775 checkpoint)*.

**IN FLIGHT (S766): credential cleanup batch 1 and Sierra's 89 ghost rows:** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S775 checkpoint)*.

## Moved from docs/INDEX.md update history (S810 checkpoint)

- 2026-12-13 (S803 SkyAvocet, Sam's session, full checkpoint at WARN): #4696 and #4700 (12 college logos for the stories, run 49069908515), #4699 (the story preview shows the real views; Library Georgia titles), #4697 and open #4716 (Sierra never says COCI; the ban moves to the always-sent rule), #4698 (funding harness summary); the 29 no-subject credentials in flight; lanes my-cpl-stories, sierra-false-absences, cer-procedures (compacted, text to `roadmap_archive_9`) and implementation-funding; new `my_cpl_stories_lessons` and `methodology-a-vocabulary-ban-belongs-in-the-always-sent-rule`; handoff 804 (SkyGrebe).


## Moved from lanes/program-requirements-harvest (S811 checkpoint)

The outline lane's reads of Dec 13, as the lane stated them:

Sierra (1,446 rows, load 49148482011, #4731) and College of San Mateo (820 rows, load 49148335383, #4730) are read and live at 18:47Z Dec 13, their remainders in `hunt-courses-sierra-san-mateo-outline-remainders-s803n`; the new-only rereads (#4770) are done and live: Shasta 184 rows (#4772), Allan Hancock 123 of 125 (61 SLO, 62 objective; #4781, receipt `kb/receipts/course_outcomes_hancockcollege_49320705125.json`), Cuesta 4 (#4782), City College of San Francisco 2 SLO (BIO 32L, SC 11L; #4783), Long Beach City College's eight GED/HSET 600 to 635 courses, 16 of 17 rows (#4785's `HSET`→`GEDHSET` alias in `kb/cor_route_templates.py`, load #4787); LBCC's 10 still 404 and are not on the college's list (ADN 11AL, ARCHT 64, CHIN 2, CONST 284, COSA 55, COSA 60, COSA 660, ESL 612, KINPP 17, PSYCH 41; `hunt-courses-lbcc-404-pages`);

NEXT item (3) of the lane, as it stood:

(3) **The found pages are loaded at five colleges** (#4040: Diablo Valley, Alameda, Gavilan, Glendale, Skyline); out of it: Gavilan 06111 (empty list), Lemoore 33017 (rule B), Skyline 39394 (a wrong found_read) and 07651 (13 units against a printed 18 to 19, page not read by hand), San Mateo's 18 (rule B), Saddleback (its repeat window), Napa 11495 (narrative), El Camino's 24 and Delta's 3 (only from a fetch the catalog accepts), Delta's 11 rule-B pages; the 26 Crafton Hills found-page records of #4007 have no load receipt on `main`. The wider wave (`o-found-pages-194-programs-s748`) waits on no person: Sam's Nov 28 no-per-college-gate ruling clears the sample-read wait (Sam, 2026-12-02 6:48-6:49 AM PT; `d-finder-clean-cohort-only-s754` superseded). **Next run:** `load_rows` posts a record with empty blocks though hard rule `no_record` names it. **The finder is exhausted at the clean cohort until a reader change (S763 night):** it searches no-closed-list programs only, and the cohort's 75 page-not-found programs all have closed lists (lessons, *S763 night*). Saddleback's free capture 46824695902 (`claude/s763n-finder-saddleback`) is the next run's to read.

NEXT item (5) of the lane, as it stood:

(5) **Cosumnes River's `set` step** is a plain session's: an option on `set` testing the record's own `ge_pattern`, a test, a second reader, a fresh free reconcile showing 12790 and 35175 untouched, then the load (`d-cosumnes-set-step-not-reread-s757n`); `claude/s757n-pins-cosumnes` holds one stale reconcile and no code, discard it. `python3 kb/_program_named_gaps.py --dry-run` fails self-recall on Modesto 06671 twice on `main` and writes no plan.

NEXT item (7) of the lane, as it stood:

(7) **Los Medanos' four units gaps are gaps noted** (01531, 30466, 32029, 32030; no printed figure reaches 60, `f-los-medanos-four-units-gaps-noted-s759`; named in `kb/program_requirements_college/los_medanos/named_gaps_s763.json`, #4071).


## Moved from lanes/commons.md (S811 checkpoint)

Settled: the census has pushed on its own since (the harvest gap census commit of run 49450679860 on main).

**S807 (2026-12-14):** the census push fix (#4759; why, in `commons_lessons` *S807*) worked: rerun 49204036771 committed `2a7d4cd4` on main (`collect_hunts.json` now 319 rows); the 01:53Z scheduled run 49194632217 had failed at push on the pre-#4759 code. **NEXT:** the next scheduled census run should push on its own; if it fails, read the push step's log first.

**S809 SkyCurlew (2026-12-14): no person's name on a public page (#4805, open, high-risk, waits on COBIx).** **RULED (Sam, 2026-12-14):** *"Public pages must not show people's names in internal notes or attributions. Role contacts ... and My CPL Story student names stay."* Neutral words (*Acted on this {date}*, *Owner: CPL curator*, *Filed {date}*); `tests/public_pages_no_names_test.py` fails PR CI on a hit. **RULED (Sam, same day):** a name never stops the Commons rebuild or Refresh everything: `commons-data-main.yml` runs the check with `--scrub` (rewrite, a `::notice`, exit 0). #4804 set the programs tail aside (target met at 18,029). **LIVE (#4805, merged Dec 15; migration `s809_strip_name_attributions`, run 49438970984):** a live read finds 0 rows still carrying the stripped attribution text. **NEXT:** read the first rebuild's `--scrub` notices; check `kb/status/commons.json` for a *Sam (retire…* form the patterns miss; the three non-blocking follow-ups in the S810 handoff's *Late addendum*.


## Moved from docs/INDEX.md update history (S811 checkpoint)

- 2026-12-13 (S804 SkyGrebe, Sam's session, full checkpoint): #4718's 29 no-subject credentials loaded live (run 49142269160, 58 rows); #4721 and #4728 (the `cpl_stories` to public pages sync, preview a no-op); #4716 merged, deploy waits on a dispatch; #4729 (page meta lost COCI; the 14-record migration refused by the public-text guard); lanes cer-procedures, sierra-false-absences, my-cpl-stories; handoff 805 (SkyDunlin).


## Moved from lanes/program-requirements-harvest (S812 checkpoint)

The *Not complete yet, unblocked* paragraph, as it stood:

**Not complete yet, unblocked (S811, Sam's Dec 14 ask; COBIx's handoff `cobix/handoff-20261214` fae1860):** **DECIDED**
`d-hand-read-batch-public-line-s811`: the 102 hand-read records (`kb/_program_requirements_hand_filed.py`, manifest
`kb/program_requirements_college/hand_filed_20261214.json`, run `20261214`) load through `step=load` with `only=`, one
dispatch a college after the merge; `checks.hand_filed` carries batch, confidence and `public` (84 at 80 or more show on
the display build, 18 load and count but are left off it until a person confirms). Set-asides the catalog prints leave
the rounds (`kb/reference/programs/set_aside_catalog_prints_s811.json`: ARC 40545, Hancock 43817, Barstow 35100 and
40067; Barstow 39718 at 30 stays). The census reads a no-closed-list program by title: sub-causes `no_lookup` (lever
`capture_title_lookup`, a free capture), `lookup_not_matched` (`reader_title_lookup`), and `lookup_found_unfiled`,
collected with `no_state_course_list_page_found`. The reader takes "Cert of Completion/Competency" curriQunet titles,
Roman and digit levels as one number, award-first ADT headings and dash subtitles; the title lookup takes a pin where
its page was read (`ncl_take_pins`). **LIVE (S811, Dec 15):** the seven loads ran
(runs 49450698296 to 49450755851); a live SELECT reads 102 rows, 84 public (Hancock 40, Cañada 40, Skyline 7, American
River 6, Barstow 6, Bakersfield 2, Antelope Valley 1); rollback `checks->'hand_filed'->>'batch'='hand_filed_20261214'`.
The card splits Not complete yet (#4818) into still to pass, collected with a gap and set aside (before 2,090, 2,234
and 163; projected after the next census about 1,937, 2,383 and 158). **NEXT:** free capture-only reads of the 28
curriQunet colleges for their new entry counts; the next census fills the split; Bakersfield 09247's pin waits on a
person's confirm; Hancock 45970 Barbering stays blocked (empty catalog page). Guard: `tests/program_requirements_hand_filed_s811_test.py`.


## Moved from lanes/commons.md (S812 checkpoint)

The #4569 line, as it stood:

**SHIPPED (#4569, 2026-12-11): Clarity's dash redesign and the Path to 2030 chart** (`r-commons-dash-clarity-redesign-sam-2026-12-10`; its data checks are in #4569's body). **NEXT (Sam, 2026-12-11, S795; never ahead of the Commons revisions, the Library page or funding): fill the "Not on file yet" student columns** on the CPL Analytics cards Top 50 Exhibits, By Discipline, Collaborative vs Local and Unified Course. Cause: `excel_to_dashboard.py` reads only `View_StudentAggregatedValues_APIDataset`, which has no exhibit field, while `map_student_credit` already holds student x college x exhibit, loaded nightly; #4569 missed it. S795: 133,179 rows with units, 2,039 exhibits, 35,307 on `Default Credit` (its own row). Applied counts only at `Applied to CPL Plan`, transcribed everywhere (`kb/supabase_map_college_credit_sources.sql`); it does not tie to SAV's total (375,729 applied units against 314,793), so each card names its source. Build: page the rows over REST in the dashboard step (the service-key read near line 4927); map `exhibit_id` to title, collaborative category and discipline; a student once per group (*More than one* otherwise); Top 50 has no total row; a test. High-risk (a reviewer-only table on a public page).

The S811 line, as it stood:

**S811 SkyPlover (2026-12-15, Sam's Dec 14 asks): blank course descriptions and Not complete yet.** **LIVE (#4816):** `kb/_card_descriptions.py` fills a blank card from its members' COCI description at 95, the re-mints keep it, Refresh everything runs it; the to-do counts a card only when no member has one: 5,303 before, 537 after (target about 441). **LIVE (#4818):** Collect splits Not complete yet into three groups. The detail: [`unified_courses_audit_lessons`](../../unified_courses_audit_lessons.md), *S811*. **NEXT:** #4822 through COBIx; the 164 public outlines and the Peralta sample from a runner; the to-do at about 537 after the daily run.


## Moved from lanes/commons.md (S812 checkpoint), pointer lines

**Moved (S777, S778, S779, S783, S785):** their pointer lines (#4270 to #4281, #4297, #4306, #4313, #4326, #4336; **DECIDED** the link-blue Prompt Bot button stays, Sam, Dec 6 5:51 PM PT), verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S796 checkpoint)*.

**Moved (S809):** S796 and S797's Chaffey read and clarity test samples (#4592, #4646) and S802's Settled and parked (#4689, `r-commons-settled-parked-norm-sam-2026-12-12`): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S809 checkpoint)*.

**Moved (S769):** S766's Priority List LIVE paragraph and its OPEN line (#4100 and #4102 both merged in S768): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S769 checkpoint)*.
