---
title: "Common Subjects Reference (CSR) — one Common SUBJ per MQ discipline — lane state"
created: 2026-10-19
updated: 2027-01-01
tags: [reference, roadmap-lane, csr, commons, subjects, mq-disciplines]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
  - "[[commons]]"
  - "[[mid_lifecycle]]"
  - "[[discipline-crosslist]]"
---

# Common Subjects Reference (CSR)

**What this lane is:** the four-letter Common SUBJ each MQ discipline carries, the key layer every M-ID is
minted under (Sam, 2026-07-10: *"they are used to mint MIDs; the CSR, CCR, CER constitute the heart of our
ability to scale CPL statewide then nationwide"*), run the Commons way: a Progress dash on the tab, a
procedure per card, a daily scan, a run log. Sam, 2026-10-19 (vault braindump
`braindump-2026-10-19-1515-finish-the-csr-first-and-the-commons-as-moonshot`): *"I should finish the CSR
before moving to CCR, both of which will enable the PR data to be crosswalked and adoptable"*; *"a CSR dash
card for each key step that needs monitoring and stores the procedures needed by agents"*; the prize is *"a
nearly fully automated, self-curating and monitoring procedure to maintain the CSR"*. The re-mint
mechanics and the M-ID invariants stay in [`mid_lifecycle`](../mid_lifecycle.md) (Phase 1e); this file
holds the reference's state.

**Vocabulary (Sam, 2026-10-19: "MQ Discipline ... will help me remember the difference between SUBJECT and
DISCIPLINE").** The **MQ discipline** is the handbook's discipline (`kb/reference/mq_handbook_20th.json`, the 20th
edition of November 2026: 251 disciplines; the 19th-edition read, `kb/reference/mq_disciplines.json`, holds 248). The
**Common SUBJ** is our four-letter code for it, the M-ID's prefix. The **Local SUBJ** is each college's own code,
display only. One Common SUBJ belongs to one MQ discipline; one MQ discipline usually has one Common SUBJ and an
umbrella has several
([`reference-common-vs-local-subj-and-discipline-cardinality`](../../kb-notes/reference-common-vs-local-subj-and-discipline-cardinality.md)).

## Status

**LIVE (#3726, S717): a Common SUBJ for every MQ discipline** (95 assigned codes in `kb/discipline_canonical_subj4.json`, receipt `kb/receipts/csr_assigned_codes_s717.json`): verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/common-subjects-reference.md (S839 checkpoint)*.

**LIVE: the 20th edition and the MQ view's data (#3726; the MQ view `#commons/subjects/mq`, #3745):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S771 checkpoint)*.

**LIVE: Sam's local subject codes.** December 31: ten codes and four decisions (*"Yes, all four"*, `r-four-approvals-subjects-issuer-public-key-sam-2026-12-31`, #6044), code by code in [the lessons](../../common_subject_code_tab_lessons.md), *S881*. January 1: 44 listings of batches 4 to 6 (*"yes, file the subject changes"*, #6161, #6164) and 37 of batches 2 and 3 (*"Renewed, all three"*, #6155, #6174), 1,730 credit courses; then job 8's four batches, 40 listings of 530 credit courses (*"File all 30"*, #6201, #6203; *"File all 10"*, #6206, #6208). Each set is read back. No common course moves by a listing.

**NEXT, the 551 courses: approved by kind of class, and nothing has moved** (*"y to all 551 as recommended!"*, Sam, January 1, 4:32 PM PT; `r-move-551-as-recommended-by-kind-sam-2027-01-01`). The first plan (#6175, #6196) would have left the same class behind at other colleges, so all were reread by description and outcomes, in 40 kinds. A common course moves whole unless his answer names some of its classes. Three kinds stay: computer drafting, video production and small business. Classes outside the list stay, except one kind, at every college: *"put all nurse aide courses under health care ancillaries"* (3:30 PM PT; `r-nurse-aide-courses-health-care-ancillaries-sam-2027-01-01`). [The plan](../../plans/move_551_courses_plan.md), its apply, its undo and [the order of the land](../../../kb/course_subject_moves_out/2027-01-02/report.md) are built: 898 classes of 438 common courses, 386 whole and 52 in part, 403 ids, after January 1's daily build and from a fresh live read. His December answers stand over three rows (*"Yes follow my Dec answers"*, 6:20 PM PT): Blueprint Reading (CNST M1181) stays whole in Construction Technology, Advanced AutoCAD goes to Drafting/CADD, and Rio Hondo VN 73 and Madera LVN 200 go to vocational nursing. Three Santa Barbara continuing education classes wait for a person. A guard in `kb/_course_subject_moves.py` refuses a move that parts a class from the same class elsewhere. The 187 where two reads differ wait for Sam. The first plan's figures: the lessons, *nineteenth checkpoint*.

**RULED (Sam, 2026-11-23).** `r-csr-codes-settled-on-list-confidence-not-confirmation-sam-2026-11-23`: every MQ
discipline takes a code without waiting for a course; a code on the list is settled; confidence informs, and a person
looks only at a low one; Sam changes a code with a note on the CSR tab; a check flags a collision. It supersedes item 6
of the 2026-09-03 authority sheet (C-ID's ACCT as a chip on Business). The check: `kb/_apply_canonical_subj4.py`
refuses a save that takes a code in use; `mq_view.json` names a code on two disciplines (none) or on another's C-ID or
CCN prefix. `f-mq-handbook-revised-yearly-sam-2026-11-23`: the handbook changes yearly and codes rarely, so
`record_former` keeps `{code, title, until, by, note}` in an entry's `formerly` when a save changes its code.
`r-top-vocational-flag-sets-mq-type-sam-2026-11-23`: the TOP vocational asterisk sets a course's MQ type (master's or
experience), never its discipline ([`methodology-top-is-a-last-in-line-signal`](../../kb-notes/methodology-top-is-a-last-in-line-signal.md)).
`r-mq-view-more-than-codes-sam-2026-11-23`: the MQ view joins disciplines, codes and decisions. **DECIDED**
`d-next-cip-for-mq-type-sam-2026-11-23`.

**In [`common_subject_code_tab_lessons`](../../common_subject_code_tab_lessons.md), verbatim, *Moved from the lane*:** the Batch-1 content re-mint, applied (S839, Dec 18), with the List view (2026-11-01) and the Local subjects List (2026-11-03), live (*S848*); the statewide subject codes built ahead of the recommendations (#5100), and new M-IDs placed into SkyView in place (#5103) (*S850*); Sheets 99 and 107 (Sam, 2026-10-19 and 20), applied (*S577*).

**In [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md*, *S778* and *S779 checkpoint*:** #4202 and S776's audit (TRVL hold `hunt-subjects-trvl-tour-remint`, recheck 2026-12-13); the #4298 and #4300 lines; Sam's Citrus common-subject batch, LIVE (#4296, S777), with its HELD shells and the 601-row note for his sheet.
**WEXP cleanup, #4298 to #4416 (S777 to S785):** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/common-subjects-reference.md (S819 checkpoint)*. **NEXT** stands there: the Hancock WEEX hold's hunt row; A3 is BLOCKED until the ruled list (`wexp_cleanup.csv`) is committed under `kb/reference/` (#4416); then route (a), `d-wexp-a3-route-a-s777`.

**OPEN (S793): Sam's statewide MUSC, VNRS and ACCT moves, one PR per subject in that order** (Sam in session, 2026-12-11; `kb/reference/subjects_statewide_acct_vnrs_musc_2026-12-10.csv`). Read its scope, its exemptions and what each dry run found before any apply: [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880, eighth checkpoint*.
**NEXT, one `.apply` file at a time:** (1) done, MUSC; (2) a second MUSC apply for the 5 new unfolds #4594 found, on a fresh live read, with a hunt row carrying a recheck date; (3) VNRS's `.apply`, then its unfold per #4594; (4) ACCT's PR. The VNRS header on Crafton Hills VNUR/N is in (#4608, from `kb/_subject_unfold.py`); ACCT's PR rebuilds its stale outputs.
**NEXT:** ECONMT and Electricity's adult-education codes, his refile in Local subjects (`hunt-subjects-local-codes-read-as-another-subject-s881`); the Commons card's second count
(local codes confirmed by a person) needs the confirms synced to a committed file.

**The definition of complete (the same ruling):** every MQ discipline carries a Common SUBJ on the list, the code follows the authority
rule, and no code sits on two disciplines. Measured 2026-11-23 at #3726: 251 of 251 carry a code (164 Confident, 84 Likely, 3 Leaning).
The bar it replaced and the earlier measures: [`common_subject_code_tab_lessons`](../../common_subject_code_tab_lessons.md), *Moved from
the lane (S717)* and *(S881)*.

## Sam's eight steps against the record (S425's check, 2026-10-19)

Moved verbatim to [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from
the lane (S717)*; the 2026-11-23 ruling replaced its steps 4 and 5 (a code waited for a course). Still open from it:
the AGRI residual (404 identities; a Jev sitting proposes a family each, Sam confirming) and the stray identity codes.

## The stray codes and the title hunt (S730, Sam, 2026-11-25)

The stray-codes paragraph (S730 to S733: `r-no-mid-on-a-stray-code-sam-2026-11-25`, `p-subject-title-carries-its-source-sam-2026-11-25`, the runners' title hunt #3832, the 0-100 rescore, the apply #3853 with its restore file): verbatim in [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S749)*. **NEXT:** file common subjects for the 35 held and the 50 under 90 (`kb/subject_title_hunt/20261125_stray_codes_a_person_picks.md`), then rerun the dry run for the rest.

**RULED (Sam, 2026-11-26) `r-schedule-tool-first-for-subject-titles-sam-2026-11-26`: read each college's class schedule search for local subject titles before guessing.** LACCD's schedule titles are live (#3894, S736: 171 of 212 untitled codes titled; `f-laccd-schedule-subject-lookup-s736`); no other college's schedule has been read. The paragraph verbatim in [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S758)*.

## The misfiled-subject re-mint (S842 dry run #5132; S843 apply #5134; S850 split apply #5204)

**S843 to S862 (the 144 strong moves, #5134; the split list, #5204; the weak-flag list, #5207; the joint read, S861; the 235 `ready` rows, S862):** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/common-subjects-reference.md (S865 checkpoint)*; S842's in [the lessons](../../common_subject_code_tab_lessons.md), *Moved from the lane (S849)*. Their NEXTs stand there: the rekey, live SELECT and dashboard dispatch after S862's apply; the later split of Evergreen Valley DESGN 31 and Victor Valley CT 119.
**RULED (Sam, 2026-12-22 to 25): all 130 held courses,** in `kb/reference/misfile_rulings.json`, moving nothing until the next re-mint. A split ruling carries `parts`, a move may carry `secondary` (the session's call), and a `note` speaks to the re-mint (COUN M1190, INDT M1137, ITIS M1552). The rulings and the rounds in his words: [`common_subject_code_tab_lessons`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S881)*, and [`commons_lessons`](../../commons_lessons.md), *Moved from the common-subjects lane (S867)*.

**LIVE, filed and counted: Sam's Courses rulings (his typed yes, 8:21 AM PT, Dec 27: *"yes on the courses"*, `r-write-the-courses-rulings-sam-2026-12-27`).** 3,674 rulings stand (#5598, #5606, #5607, #5612 and the 451 he saved himself); how each went in: [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880, third checkpoint*. [#5625](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5625) files them, so the job lists stop showing them: 58 more courses fold into a C-ID course (825 in all, 174 stay), and 83 of 84 M-IDs are ruled to retire (`ruled_mids` of `kb/reference/cid_pattern_folds.json`). Nothing is retired and no M-ID moved.

- **Counted since the site build of 09:37Z, Dec 28 ([#5646](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5646)):** 12,111 of 15,996 M-ID courses score 85 or better (76%), from 10,278; 6,080 score 90 or better, from 5,639; 188 need repair, from 328. 2,780 of his *all cards* answers sit under two batch accounts, which the scorer now names (`RULED_BATCHES` in `kb/_apply_curation.py`). Any other batch account decides nothing, and a committed batch it does not name fails `tests/course_rescore_test.py` (#5652).
- **Cards that hold two courses (Sam, Dec 28: *"y all"*, *"Move 31 to 60"*, *"Move 61 to 90 and 564"*; `r-two-course-cards-1-to-30-move-sam-2026-12-28`, `r-two-course-cards-31-to-60-move-sam-2026-12-28`, `r-two-course-cards-61-to-90-and-564-move-sam-2026-12-28`).** **91 numbers are live in the table:** 278 courses on 71 cards go to the home shown beside each ([#5705](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5705), `kb/_two_course_moves.py`; applied by [#5708](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5708)). They are 205 rows of `kb_curation`, each the row a person's own Move writes, no M-ID minted or retired, one undo beside the SQL. A course with a C-ID of its own, or one a person placed, stays. On the pages, the program pages ([#5712](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5712)) and SkyView's map ([#5719](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5719)). **The whole list is 1,926 groups, 4,437 courses. All 291 of the surest are read by hand:** 277 hold (759 courses, 108 colleges) and wait for Sam's yes, asked Dec 28; 14 wait for a better home, six of them for Sam, since a person placed a course there. **NEXT:** on the yes, the plan for exactly those 277 and the list on `main`; then thirty at a time. Left of `goes_stale`: the C-ID folds, ten descriptions, three credit records (REAL M1036, REAL M1011), *Verified* on HIT 103 X and MATH M1190, and the titles that no longer fit, to Sam in one list.
- **301 titles, all answered by Sam (Dec 28):** 287 take the title most of their courses use; 14 stay (ten fire titles, KINE M1213, ENGL M1350, CRIM M1097, ITIS M1090; `r-301-m-id-titles-answered-sam-2026-12-28`). Live ([#5680](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5680)). **ENGL C1000E has its own card (#5865):** two official numbers never fold together. **NEXT:** to Sam, the eight *Programmable Logic Controllers* M-IDs beside C-ID EET 140 X.
- **NEXT, for a person:** five courses still open (Santa Rosa EMC 162, Palomar WTE 272, San Bernardino WST 62, Reedley MUS 21, Copper Mountain CS 086A); two emptied M-IDs (ARTS M1265, MUSI M1326); three folded courses that stand under two control numbers each and take one (Glendale CSIS 194, Los Angeles Trade-Tech OPMA AP704, San Bernardino SOC 141H); and two titles that say the opposite of their courses: PHIL M1056, *Great Religions of the Eastern World* (four of its eleven courses teach Eastern religions, six Western ones), and FTVE M1060, *Introduction to Digital Filmmaking and Video Production* (its courses teach the intermediate level).
- **Songwriting, for a person:** MUSI M1545, M1550 and M1621, since such a title alone decides nothing (#5645); and, with the 83 retirements, MUSI M1405's fold to C-ID CMUS 150 X. As it stood, with Rule W's open row: [`common_subject_code_tab_lessons`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S881)*.

**ON HOLD until Sam says go (2026-12-26):** the 83 retirements and the re-mint of the 130 ruled courses under the playbook. A course keeps only its main subject unless a certificate in the other field asks for it (he put *Advanced AutoCAD*, `ARCH M1009`, under Drafting/CADD and Architecture). First add CNMH, DSPN and UAS Technology to `kb/reference/mq_disciplines.json` (none is there). DENT M1001 and M1002, merged into Merritt's radiology cards RADT M1087 and M1088, are a split candidate. The item as it stood, with SLPA M1042/M1043: [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880 checkpoint*.

## NEXT

**LIVE (S744 to S749 and S764):** the campus letter and Chabot glue folds, S749's titles and folds, and the noncredit band saves (#4082, #4083; CCSF HLTH 5000 only to HLSN): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S766 checkpoint), S744 to S764*. **NEXT (from S764):** (1) the 63 noncredit saves (Sam, 5:41 PM PT, Dec 1): one load, `63 max`, keys `SUBJ:<slug>|<code>|nc:<category>`, no key already a Sam save; (2) plan PR A writes `subject_discipline_confirm` as the plain string `Accounting`.

**LIVE and finished, S755 to S764:** Sam's 377 noncredit saves (#4010, #4030), the four rule families (#4008; shown as *a family rule*), his 148 college saves (#4057), the re-mint for the new joins (#3955, #3958; `r-full-remint-for-new-joins-sam-2026-11-28`) and the held ask that counts what a decision frees (#3976): verbatim in [`common_subject_code_tab_lessons`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S756)*, *(S761)* and *(S764)*.

**RECORDED, not applied (#3991, S756): Sam's CTE remint intents** (`kb/cte_remint/intents_2026-11-29.json`; FCSH M1020, BIOL M1022, HLTH M1157): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S766 checkpoint)*. **NEXT:** its dry run under the playbook ([`mid_lifecycle`](../mid_lifecycle.md)).

**LIVE (#4101): C-ID pattern folds** (`kb/reference/cid_pattern_folds.json`, `r-cid-pattern-fold-sam-2026-12-02`): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S778 checkpoint)*.
**The mapped re-mint, APPLIED (#4445, S786; 564 M-IDs pinned; the Ready-to-remint-as-mapped card, #4444):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S793 checkpoint), the mapped re-mint*; its two placement questions with Sam (the other part by sibling subject; nursing/LVN to NRSR M1128, NRSR M1179 or VNRS M1017) and its NEXT (COBIx's #4444 note, a small PR) stand there. **The second, batch 1:** its goal was met December 27 (19.8 percent of the pool below the text bar, against 20). It can be prepared, and runs only when Sam says go.

**NEXT (S749) and NEXT (S744), in order** (after #3958; COBIx's #3956; display chips and course-level moves; LACCD's 41 untitled codes; the schedule-tool sweep beyond LACCD; the Accounting move ruled 2026-12-01, now the S793 ACCT PR above; the 35 held and the 50 under 90): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S793 checkpoint)*; the items stand there.

**NEXT (S719)** (re-point the folded local codes: LING, HOSP, the religion codes, MCOM, AERO; CIP in place of TOP for MQ type, #3948; the outline's MQ discipline; `mq_sections.json` from the 20th edition): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S786 checkpoint)*.

**The Subjects card (S694, #3620):** each college's local subject codes and printed names beside the common subject codes; since S879 two lists in College Collections, `#commons/lists/subjects` and `#commons/lists/local_codes`; where it stands and its NEXT: [`commons`](commons.md).

**In [`roadmap_archive_8`](../../roadmap_archive_8.md), verbatim.** *S745 checkpoint:* **DECIDED** `d-step-b-owner-courses-bot-2026-11-20`, and a correction (commit `8afaa532`, the statewide calls until the re-point re-mint). *S736 checkpoint:* the Progress view, live since S425 (guard `tests/csr_progress.test.js`); the machine side (`kb/_csr_trail.py --latest` daily, `kb/_apply_canonical_subj4.py`, the C-ID index) and the Commons row (`row_subjects` in `kb/_build_commons_status.py`); the quarterly routine and the C-ID source (S433, #2279; the 20th-edition baseline, #3744); the anchor re-key, applied (S612, receipt `kb/anchor_rekey_out/2026-11-08/`); and, for a curator, the five cross-discipline merges and the two ENVR merge candidates (S433, #2278).

**Then:** the strays Sheet 106 does not cover (86 codes with no checkable answer, and the seven set aside) stay on
the discipline-blank worklist for a curator; the Commons' remaining Progress
views (Exhibit, Course, CR) from the same module.
