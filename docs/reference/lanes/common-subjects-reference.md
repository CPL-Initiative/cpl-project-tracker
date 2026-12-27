---
title: "Common Subjects Reference (CSR) — one Common SUBJ per MQ discipline — lane state"
created: 2026-10-19
updated: 2026-12-27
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

**APPLIED (S839, Dec 18): the Batch-1 content re-mint:** verbatim in [`common_subject_code_tab_lessons`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S848)*.

**LIVE (#3726, S717): a Common SUBJ for every MQ discipline** (95 assigned codes in `kb/discipline_canonical_subj4.json`, receipt `kb/receipts/csr_assigned_codes_s717.json`): verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/common-subjects-reference.md (S839 checkpoint)*.

**LIVE: the 20th edition and the MQ view's data (#3726; the MQ view `#commons/subjects/mq`, #3745):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S771 checkpoint)*.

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

**Correction** (commit `8afaa532`, the statewide calls until the re-point re-mint): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *(S745 checkpoint)*.

**LIVE: the Progress view (S425, 2026-10-19; guard `tests/csr_progress.test.js`):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *(S736 checkpoint)*.

**LIVE: the List view (2026-11-01) and the Local subjects List (2026-11-03):** verbatim in [`common_subject_code_tab_lessons`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S848)*.

**Moved (S779):** the #4298 OPEN and #4300 MERGED lines as S778 left them: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S779 checkpoint)*.

**#4202 and S776's audit (TRVL hold `hunt-subjects-trvl-tour-remint`, recheck 2026-12-13):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S778 checkpoint)*.

**LIVE (#4296, S777): Sam's Citrus common-subject batch:** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S779 checkpoint), #4296*; its HELD shells and the 601-row note for Sam's sheet stand there.
**WEXP cleanup, #4298 to #4416 (S777 to S785):** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/common-subjects-reference.md (S819 checkpoint)*. **NEXT** stands there: the Hancock WEEX hold's hunt row; A3 is BLOCKED until the ruled list (`wexp_cleanup.csv`) is committed under `kb/reference/` (#4416); then route (a), `d-wexp-a3-route-a-s777`.

**OPEN (S793): Sam's statewide MUSC, VNRS and ACCT moves, one PR per subject in that order** (Sam in session, 2026-12-11, confirming the Dec 10 list, `APPROVED_MOVES.md`, and, directly for the first time, the unfold rule that had only been relayed; `kb/reference/subjects_statewide_acct_vnrs_musc_2026-12-10.csv`). Scope: every CLEAR row except Citrus MUS, plus only the 16 MIXED rows named; never file by local code alone; the plain-"Music" MUSC colleges stay out; unfold and await the re-mint, exempting the top 500, the pinned-ready and C-ID/CCN members; net out the Nov 28 re-mint; check WEXP members against the WEXP holds; never change a local subject code; COBIx reviews each PR.
- **MUSC:** the 16 college decisions and the unfold are live (#4578, #4581, S795): verbatim in [`common_subject_code_tab_lessons`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S850)*; its second apply is NEXT (2) below.
- **VNRS:** #4579 merged (`5b709ab9`; 25 decision rows, md5 `b76d5b8d196c584a226da3cbea803470`; `kb/migrations/2026-12-11_s793_subjects_vnrs_moves.sql`, not yet applied). #4594's dry run: 70 to unfold, 0 held, 55 exempt (125 courses sit in other-discipline folds because `merge_into` is followed to the root).
- **ACCT:** last; #4594 (open) carries the full 567-id top-500 union and its dry run, 191 to unfold, 46 held, 249 exempt; its 31 WEXP members are checked against `kb/subject_title_hunt/20261207_common_picks_sam_rulings_wexp.csv` (it carries out the Dec 1 Accounting ruling, S744 item 3 below).
**NEXT, one `.apply` file at a time:** (1) done: `daily-dashboard` run 48855776356 passed, and all 54 Commercial Music M-IDs read MUSC, so `_build_disc_to_modal_subj4` omits the discipline (one code, no collision) and the test's `in (None, "MUSC")` stays as written; (2) a second MUSC apply for the 5 new unfolds #4594 found, on a fresh live read, with a hunt row carrying a recheck date; (3) VNRS's `.apply`, then its unfold per #4594; (4) ACCT's PR. The VNRS header on Crafton Hills VNUR/N is in (#4608, from `kb/_subject_unfold.py`); ACCT's PR rebuilds its stale outputs.
**NEXT:** ECONMT and Electricity's adult-education codes, his refile in Local subjects; the Commons card's second count
(local codes confirmed by a person) needs the confirms synced to a committed file.

**The definition of complete (Sam, 2026-11-23, `r-csr-codes-settled-on-list-confidence-not-confirmation-sam-2026-11-23`):**
every MQ discipline carries a Common SUBJ on the list, the code follows the authority rule, and no code sits on two
disciplines; a person looks only at a code of low confidence. It replaces the confirmation bar of Sheet 99 card 1
(2026-10-19). That definition and the measured state of 2026-10-19 and 2026-11-04 moved verbatim to
[`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S717)*.
Measured 2026-11-23 at #3726: 251 of 251 carry a code (164 Confident, 84 Likely, 3 Leaning), none on two disciplines.

**The machine side (`kb/_csr_trail.py --latest` daily, `kb/_apply_canonical_subj4.py`, the C-ID index):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *(S736 checkpoint)*.

**The Commons row (`kb/_build_commons_status.py` `row_subjects`):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *(S736 checkpoint)*.

**S840 (2026-12-19): the statewide subject codes build ahead of the recommendations (#5100) and new M-IDs place into SkyView in place (#5103):** verbatim in [`common_subject_code_tab_lessons`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S850)*.

## Sam's eight steps against the record (S425's check, 2026-10-19)

Moved verbatim to [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from
the lane (S717)*; the 2026-11-23 ruling replaced its steps 4 and 5 (a code waited for a course). Still open from it:
the AGRI residual (404 identities; a Jev sitting proposes a family each, Sam confirming) and the stray identity codes.

## Sheet 99's six rulings (Sam, 2026-10-19), all applied

Their record moved verbatim to [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S577)*.

## The stray codes and the title hunt (S730, Sam, 2026-11-25)

The stray-codes paragraph (S730 to S733: `r-no-mid-on-a-stray-code-sam-2026-11-25`, `p-subject-title-carries-its-source-sam-2026-11-25`, the runners' title hunt #3832, the 0-100 rescore, the apply #3853 with its restore file): verbatim in [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S749)*. **NEXT:** file common subjects for the 35 held and the 50 under 90 (`kb/subject_title_hunt/20261125_stray_codes_a_person_picks.md`), then rerun the dry run for the rest.

**RULED (Sam, 2026-11-26) `r-schedule-tool-first-for-subject-titles-sam-2026-11-26`: read each college's class schedule search for local subject titles before guessing.** LACCD's schedule titles are live (#3894, S736: 171 of 212 untitled codes titled; `f-laccd-schedule-subject-lookup-s736`); no other college's schedule has been read. The paragraph verbatim in [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S758)*.

## The misfiled-subject re-mint (S842 dry run #5132; S843 apply #5134; S850 split apply #5204)

**S843 to S862 (the 144 strong moves, #5134; the split list, #5204; the weak-flag list, #5207; the joint read, S861; the 235 `ready` rows, S862):** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/common-subjects-reference.md (S865 checkpoint)*. Their NEXTs stand there: the rekey, live SELECT and dashboard dispatch after S862's apply; the later split of Evergreen Valley DESGN 31 and Victor Valley CT 119.
**RULED (Sam, 2026-12-22 to 25): all 130 held courses** (`misfile_held.json` order; #5309 to #5324, #5389 for 110 to 114, *"courses fine"* on 2026-12-25 for 115 to 119, *"Yes on 120-125"* for 120 to 124 and *"Y all"* for 125 to 130, the same day), in `kb/reference/misfile_rulings.json`, moving nothing until the next re-mint. A split ruling carries `parts`; a move may carry `secondary`; any row may carry a `note` for the re-mint (COUN M1190: Moreno Valley HMS 37 may be its own course; INDT M1137 bundles A+, Network+, Security+ and Server+; ITIS M1552 holds four Fullerton courses). Secondaries are the session's call. Item 73 (Cuesta ATCH 147, CTCH 247) is confirmed as recorded. The rounds in his words: [`commons_lessons`](../../commons_lessons.md), *Moved from the common-subjects lane (S867)*.

**GOING IN: the Courses rulings (Sam's typed yes, 8:21 AM PT, Dec 27: *"yes on the courses"*, `r-write-the-courses-rulings-sam-2026-12-27`).** 3,674 rulings, of which he had saved 451 himself in the Commons that morning, between 5:30 and 5:38; those stand as he saved them, and #5600 took them out of both files. **(1) LIVE:** December 26, 2,685 rows (316 folds, 2,369 subject confirmations), #5598, read back at 17:49Z: 50,651 rows in the table, 47,966 before. **(2) NEXT:** December 27, 499 rows for the last 21 subjects of *Disciplines to confirm* (`r-courses-rulings-batches-6-7-sam-2026-12-27`), the second one-line `.apply` pull request. **(3) THEN:** the 40 courses where his first ruling and his later save disagree move to the subject he first ruled (Sam, 9:11 AM PT: *"Move the 40 courses"*; `claude/courses-40-moves-s880`: 39 rows added, BUSI M1434 updated under a guard). Before each: a read for anything saved since, 0 expected. After all three: `kb/fold_rulings.py`, `kb/_build_cid_pattern_folds.py --refresh`. The 83 retirements wait with the re-mint.
**NEXT, after that:** the re-mint of the ruled courses under the playbook, **on hold until Sam says go (2026-12-26)**. A course keeps only its main subject unless a certificate in the other field asks for it (he put *Advanced AutoCAD*, `ARCH M1009`, under Drafting/CADD and Architecture). First add CNMH, DSPN and UAS Technology to `kb/reference/mq_disciplines.json` (none is there). DENT M1001 and M1002, merged into Merritt's radiology cards RADT M1087 and M1088, are a split candidate. The item as it stood, with SLPA M1042/M1043: [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880 checkpoint*.
**By pull request (19:30Z, Dec 27), both waiting on review:** (2) is #5606 and writes on its merge; the table should then read 51,150 rows, 499 of them under `cc-subjects-s880@bot`. (3) is #5607, which files the 40 and writes nothing; its own one-line apply (`s880_courses_moves`) should leave 51,189 rows, with BUSI M1365 still in Interdisciplinary Studies. Then `hunt-courses-rulings-confirmed-since-s880` closes.

## NEXT

**LIVE (S744 to S749 and S764):** the campus letter and Chabot glue folds, S749's titles and folds, and the noncredit band saves (#4082, #4083; CCSF HLTH 5000 only to HLSN): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S766 checkpoint), S744 to S764*. **NEXT (from S764):** (1) the 63 noncredit saves (Sam, 5:41 PM PT, Dec 1): one load, `63 max`, keys `SUBJ:<slug>|<code>|nc:<category>`, no key already a Sam save; (2) plan PR A writes `subject_discipline_confirm` as the plain string `Accounting`.

**LIVE (#4010, #4030, S759): Sam's 377 noncredit saves** (373 rows under `subjects-nc-s758@bot`; undo `kb/migrations/2026-11-30_s758_nc_subject_saves_rollback.sql`): verbatim in [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S761)*.

**LIVE (#4008, S760): the four rule families** (`cpr-nc-voce`, `art-family`, `film-studies-ftve`, `nc-clear-cut-mq`; score 90, source `family_rule`; the four `r-subject-family-*-sam-2026-11-30` rows live): verbatim in [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S764)*. **NEXT:** `commons_subjects.js` has no label for `family_rule` yet.

**LIVE (#4057, PR S, S762): Sam's 148 Subjects college saves** (`subjects-s761@bot`, run 46786135819; the #4063 ruled markers): verbatim in [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S764)*.

**The re-mint for the new joins** (`r-full-remint-for-new-joins-sam-2026-11-28`; the dry run #3955 moved 346 M-IDs, the apply #3958 merged 2026-11-28): verbatim in [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S761)*.

**LIVE (#3976, S755): the held ask counts what a decision frees** (57 held courses under 23 codes, not 1,394): verbatim in [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S756)*.

**RECORDED, not applied (#3991, S756): Sam's CTE remint intents** (`kb/cte_remint/intents_2026-11-29.json`; FCSH M1020, BIOL M1022, HLTH M1157): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S766 checkpoint)*. **NEXT:** its dry run under the playbook ([`mid_lifecycle`](../mid_lifecycle.md)).

**LIVE (#4101): C-ID pattern folds** (`kb/reference/cid_pattern_folds.json`, `r-cid-pattern-fold-sam-2026-12-02`): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S778 checkpoint)*.
**The mapped re-mint, APPLIED (#4445, S786; 564 M-IDs pinned; the Ready-to-remint-as-mapped card, #4444):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S793 checkpoint), the mapped re-mint*; its two placement questions with Sam (the other part by sibling subject; nursing/LVN to NRSR M1128, NRSR M1179 or VNRS M1017) and its NEXT (COBIx's #4444 note, a small PR) stand there.

**NEXT (S749) and NEXT (S744), in order** (after #3958; COBIx's #3956; display chips and course-level moves; LACCD's 41 untitled codes; the schedule-tool sweep beyond LACCD; the Accounting move ruled 2026-12-01, now the S793 ACCT PR above; the 35 held and the 50 under 90): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S793 checkpoint)*; the items stand there.

**NEXT (S719)** (re-point the folded local codes: LING, HOSP, the religion codes, MCOM, AERO; CIP in place of TOP for MQ type, #3948; the outline's MQ discipline; `mq_sections.json` from the 20th edition): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S786 checkpoint)*.

**The Subjects card (S694, #3620):** each college's local subject codes and printed names beside the common subject codes; since S879 two lists in College Collections, `#commons/lists/subjects` and `#commons/lists/local_codes`; where it stands and its NEXT: [`commons`](commons.md).

**DECIDED** `d-step-b-owner-courses-bot-2026-11-20`: verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *(S745 checkpoint)*.

**Sheet 107 cards 1-3 (S436, 2026-10-20), applied:** the record moved verbatim to [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S577): Sheet 107*.

**For a curator, the five cross-discipline merges:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *(S736 checkpoint)*.

**The two ENVR merge candidates (S433, #2278):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *(S736 checkpoint)*.

**The quarterly routine and the C-ID source (S433, #2279; the 20th-edition baseline, #3744):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *(S736 checkpoint)*.

**The anchor re-key, APPLIED (S612 SkySunflower, 2026-11-08; receipt `kb/anchor_rekey_out/2026-11-08/`):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *(S736 checkpoint)*.

**Then:** the strays Sheet 106 does not cover (86 codes with no checkable answer, and the seven set aside) stay on
the discipline-blank worklist for a curator; the Commons' remaining Progress
views (Exhibit, Course, CR) from the same module.

**S842: misfiled common courses:** verbatim in [`common_subject_code_tab_lessons`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S849)*; its apply landed (#5134) and its NEXT is the step list above.
