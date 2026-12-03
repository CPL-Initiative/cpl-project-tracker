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
