---
title: "Common Subjects Reference (CSR) — one Common SUBJ per MQ discipline — lane state"
created: 2026-10-19
updated: 2026-12-22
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

**DECIDED (Sam, 2026-12-19, S843): "Build with the check."** The 144 strong (85+) misfiled-subject moves apply only where every member course agrees; `kb/remint_dryrun/s843_member_check.json` holds the verdicts. **#5134 (high-risk, COBIx No blockers on a201eef1 and 4491dc9e):** 123 moves applied in the committed files; 19 mixed and 2 wrong-target (SLPA M1042, M1043) held for splits; receipt `kb/misfile_remint_out/2026-12-19/apply/`; alias map registered in `kb/alias_chain.py`; one guarded bot `discipline` UPDATE (AUTO M1296 to AUTB M1296, `mismint-s113@bot`) in `kb/migrations/2026-12-19_s843_misfile_remint_discipline.sql`.
**Open on SLPA M1042/M1043:** COBIx reads Cerritos dental-assisting clinicals filed by local code on Dec 18; S843 read speech-language (TOP 1220). Held either way; settle from the Cerritos catalog.
**Root causes and steps 1 to 4 (S844 #5134 to S849 #5202, done), with the step list as S849 left it:** verbatim in [`common_subject_code_tab_lessons`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S850)*.
**DONE (S850, #5204 merged `785c317a`; `d-misfile-split-id-follows-its-title-s850`, proposed): step (5), the split list applied.** 46 re-keys: 26 groups moved whole (five children-only homes: EDUC M10AI to KINE M14QS, ELEC M90AF to ENGL M90FU, ELEC M90BH to MATH M90LO, ETHS M1100 to MUSI M1653, FIRE M11DV to FTVE M11DV), 19 mixed groups split, one member-level split (MANU M1016 to new AUTO M1322 and HVAC M1126). The id stays with the part the card's own common title names (the S849 list kept the current code); bot `unified_title` rows naming a leaving course were deleted (ARTS M1011, ARTS M1075, CHEM M1088, HIST M1128, HVAC M1002). `d-hvac-m1002-and-educ-m1056-picks-s850`: HVAC M1002's interiors keep the card (AUTB M1072), painting takes AUTB M10DO; EDUC M1056 goes to KINE M2026. Held: SLPA M1042/M1043 and Sam's curated Electricity cards ELEC M9019/M9020. Receipt `kb/misfile_remint_out/2026-12-21/apply/` (alias map in `ALIAS_MAPS`; `report.md` step 4 is the undo order); `kb/_misfile_split_apply.py`, guard `tests/misfile_split_apply_test.py`. Live: `supabase-migrate` run 50735669897 applied the 49 rows of `kb/migrations/2026-12-21_s850_misfile_split_pointers.sql` (44 pointers, 5 title deletes; backup `kb_curation_backup_m20261221053147`); `supabase-rekey` run 50736014797 moved 46 self-keys and 46 `merge_into` filters; the live SELECT (#5206 merged, `apply/live_select.json`) reads 0 old keys, 0 old pointers, 33 new keys, 79 new pointers (13 of the 46 new ids hold no curation row).
**DONE (S850, #5205 merged): step (6),** `kb/_pile_mint_dryrun.py` reads its split codes from `kb/split_codes.py` (459 to 455, the four dropped all ties at one college; no course places differently).
**DONE (S850, #5207 open, low-risk; `d-misfile-weak-flags-review-list-s850`, proposed): step (7),** the 366 weaker flags (under 85) as a review list, `kb/remint_dryrun/s850_weak_flags_review.{json,md}` from `kb/_misfile_weak_review.py` (guard `tests/misfile_weak_review_test.py`, run by `scripts/check_generated.sh`): 365 open, 1 gone; the largest pair is Counseling to Addiction Paraprofessional Training (39).
**OPEN (S861; Sam, 2026-12-21: *"Can you collab with Cobix on the misaligned common subjects and give me your recommendation with confidence score for each?"*):** the session's own read of the 365 open flags is in `kb/remint_dryrun/s861_session_misfile_read.json` (325 move, 32 split, 8 stay), and `kb/_misfile_joint_read.py` joins it with the sweep and COBIx's read into `s861_misfile_recommendations.{json,md}`: with COBIx's read in (2026-12-22), 235 ready (all three reads agree), 59 likely (the session and COBIx agree), 32 to split, 39 to look at. No live save names another subject for any of the 365 (overlay of 2026-12-22T00:43Z). COBIx read the sweep's stored member list, which is shorter than some cards' full membership, so its keep-whole calls on the splits are weaker evidence. Sam's page: [Misfiled courses: what I recommend](https://claude.ai/artifact/2rHEefw6Hs3t2tyZ3ttv8y). Nothing moves until Sam decides.
**RULED (Sam, 2026-12-22, S862): "Approved. Execute all 235 rows in the `ready` group ... Hold the remaining 130 rows (59 likely, 32 splits, 39 look) until Sam rules on them."** Applied in the committed files by `kb/_misfile_ready_apply.py` (161 keep their number, 74 take the next free one); receipt `kb/misfile_remint_out/2026-12-22/apply/`, registered in `ALIAS_MAPS`. The live read before it matched the overlay on all 487 rows. Five moved on the ruling past a hold: ITIS M1123 and M1124 keep Sam's titles; EDUC M1057 went to KINE; ARTS M1096 and CNST M1133 moved whole. **NEXT:** after the merge, `supabase-rekey.yml` with the alias map, a live SELECT on the receipt, and a `daily-dashboard.yml` dispatch, before the next cron. **Later split:** Evergreen Valley DESGN 31 Design Modelmaking (child of ARTS M1096) and Victor Valley CT 119 Load Calculations and Circuit Design (child of CNST M1133).
**PLACED (COBIx on issue #3055, 2026-12-22; S864):** the 130 held courses are one Curate job on the Priority List, `misfile`, worked in lightning rounds ten at a time: the 59 both readers agree on first (57 moves and two keeps), then the 32 splits, then the 39 to look at. No view of its own (Sam, S863: *"We're doing all these rulings by lightning round now rather than curated views like this"*). Inventory `kb/reference/misfile_held.json` (`kb/_build_misfile_held.py`), each course with its members' titles and printed departments; rulings go in `kb/reference/misfile_rulings.json`, and a Courses List ruling on the same course counts too. A ruling waits for the next re-mint and moves nothing.
**RULED (Sam, 2026-12-22, S864): the 59 `likely` rows of the 130 held.** 56 moves, two keeps (READ M1022, SOCI M1064), and ANTH M1015 stays in Anthropology and is also listed under Native American/American Indian Studies and Ethnic Studies. They are in `kb/reference/misfile_rulings.json` (#5309) and move nothing until the next re-mint. The 32 splits wait for Sam (*"that's where we'll actually want to look closely at each one"*), then the 39 to look at.
**NEXT, in order:** (a) the first round with Sam, from the job's prompt; (b) after the last ruling, the re-mint of the ruled courses under the playbook; (c) **DONE (S860, #5267; `d-slpa-m1042-m1043-stay-s860`):** SLPA M1042/M1043 stay. Cerritos SLP 241 and 246 are speech-language pathology field experience by their own COCI descriptions and TOP 1220; the dental text was copied from DENT M1042/M1043 at the split. 41 split cards carried a parent's text, all replaced with their own members'; the three split scripts now fill a new card from its members. **Seen, not moved:** DENT M1001 and M1002 (dental, radiology and neurodiagnostic clinicals in one card) are merged into Merritt's radiology cards RADT M1087 and M1088; a split candidate for (b)'s review list.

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

**The Subjects card (S694, #3620):** each college's local subject codes and printed names beside the common subject codes, on the Commons front at `#commons/subjects`; where it stands and its NEXT: [`commons`](commons.md).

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
