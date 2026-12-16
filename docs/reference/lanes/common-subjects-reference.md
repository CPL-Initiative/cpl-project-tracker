---
title: "Common Subjects Reference (CSR) — one Common SUBJ per MQ discipline — lane state"
created: 2026-10-19
updated: 2026-12-11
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

**IN REVIEW (#4923, S819): three subject rulings made, statewide filing owed.** Sam ruled yes on local subject KIN to common subject KINE Kinesiology and local subject ART to common subject ARTS Art (2026-12-16, 7:19 AM PT, relayed by COBIx on #4923), and local subject CHICANO to common subject ETHN Ethnic Studies (2026-12-15, 4:46 PM PT, [`sam_rulings`](../sam_rulings.md)). `kb/reference/subject_filings_owed.json` records each with the filing owed by COBI and recheck 2026-12-18; `kb/_disciplines_to_confirm.py` counts the cards and held remint groups under each (29, 63 and 2 of the 94 on #4893's plan), and the statewide filing for the local code in `kb/status/subject_decisions.json` settles a row. Until then its cards are held out of the bulk discipline confirm, and the Priority List shows the three under *COBI is working on*. **NEXT:** file the three statewide decisions. State: [`commons`](commons.md).

**LIVE (#3726, S717; merged 2026-11-23): a Common SUBJ for every MQ discipline.** The reference was seeded from the
M-IDs' disciplines, so 95 of the handbook's disciplines had no code and the statewide calls could pick only an
existing one (`f-csr-seeded-from-mids-left-95-mq-disciplines-uncoded-s717`;
[`methodology-a-reference-seeded-from-its-consumers-cannot-see-what-they-never-reached`](../../kb-notes/methodology-a-reference-seeded-from-its-consumers-cannot-see-what-they-never-reached.md)).
`kb/_csr_propose_codes.py` proposes one for each and `kb/_csr_assign_codes.py --apply` wrote all 95 into
`kb/discipline_canonical_subj4.json` (source `assigned`, reviewer `csr-s717@bot`, confidence, level, basis; receipt
`kb/receipts/csr_assigned_codes_s717.json`, undone by `git revert`): 2 from C-ID (ACCT, HOSP), 18 from codes colleges
use (LING at 24 colleges, AERO, FINA from FINANCE, ADST from C-ID's ADS), 75 minted and read for connotation (CRMT,
DSCS, MDVT, SANI, RSPC). FLTA (Foreign Languages: Filipino) and ESTI (Esthetics' M-IDs) were taken: Flight Attendant
Training is FLTR (Sam's pick, formerly FATR), Estimating ESTG (**DECIDED** `d-estimating-keeps-estg-s718`: ESTI is
the local Esthetics code at 4 cosmetology and barbering colleges; #3730 made the proposer, the note and the receipt's
`_corrected` line agree with the reference). Of the 251 disciplines, 156 read a person's pick and 95
an assigned code (8 Confident, 84 Likely, 3 Leaning: ECOL, HOSP, UASY); no M-ID sits under an assigned code yet.
`statewide_subject_codes.json` and `local_subject_recommendations.json` were rebuilt, since both read the code list.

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

**LIVE: the List view (2026-11-01) and the Local subjects List (2026-11-03).** `#canonical-subj4/list` (one row per MQ
discipline; Edit, Edit every row and *Confirm this pick* write the same `_CANON_SUBJ4::` kb_curation rows; the Reference
view retired into it, 2026-11-04) and `#canonical-subj4/local[/<filter>]` (one row per local code; *Confirm* writes
`_SUBJ_DISC::<CODE>` under DR-25). The paragraph as it stood, every surface, sync rule and guard named,
[`docs/roadmap_archive_8.md`](../../roadmap_archive_8.md), *Moved from lanes/common-subjects-reference.md (S719
checkpoint)*. Guards `tests/csr_list.test.js`, `tests/csr_list_panel.test.js`, `tests/csr_list_reference_port.test.js`,
`tests/csr_local_subjects.test.js`. **Sync:** `phase-1e-sync.yml` is manual, and a code change lands with its re-mint.
**Subjects job 6 (S771, S772; all LIVE: #4140, #4142, #4147, #4150, the #4149 pitfall):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S777 checkpoint)*.
**NEXT:** the code-only titles with no recorded print form, for a person: Barstow ARTS, San Jose City ART, DANCE, MUSIC.
**DONE, LIVE (#4183, S774): job 6 C4**, the HUMA move to Counseling/Human Services: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S775 checkpoint)*.

**Moved (S779):** the #4298 OPEN and #4300 MERGED lines as S778 left them: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S779 checkpoint)*.

**#4202 and S776's audit (TRVL hold `hunt-subjects-trvl-tour-remint`, recheck 2026-12-13):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S778 checkpoint)*.

**LIVE (#4296, S777): Sam's Citrus common-subject batch:** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S779 checkpoint), #4296*; its HELD shells and the 601-row note for Sam's sheet stand there.
**MERGED (#4298, `4cd909d5`):** WEXP cleanup B and C (20 codes, 178 courses off WEXP; 9 codes, 32 courses on); the
hidden exhibit-pick subject count is 58. **NEXT:** the Hancock WEEX hold's hunt row.
**Moved (S785):** A1 (#4320) applied and verified: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S785 checkpoint)*. **LIVE (#4345, S781): A2 applied** (supabase-migrate 48009079867, receipt `2afcf132`); a live SELECT finds 0
`merge_into` rows left, HORT M10KU kept, Feather River's 2 held. **LIVE (#4404, `f93fb852`, S784): CRIM M10HY re-minted to WEXP M10HY,** kept number (dry run #4401, receipt
`kb/wexp_remint_out/2026-12-08/`, scope `wexp-cleanup-a2`); fresh read 0 rows, every gate passed; map last in `ALIAS_MAPS`;
`supabase-rekey` 48163732068 succeeded and a live SELECT finds 0 `kb_curation` rows on either id. #4406 retires
`hunt-subjects-wexp-crim-m10hy-after-a2`. **DONE (S785):** the daily build `be62e424` dropped WEXP M10HY from
`kb/coci_inactive_cards.json`. **NEXT:** A3 (49+1 course moves in `kb_curation`, then the pile mint;
`hunt-subjects-wexp-a3-mint`, recheck 2026-12-14). **BLOCKED (S785):** the ruled list (`wexp_cleanup.csv`, A3_no_today_mid)
is not in the repo, GitHub or `cpl_memory`; a rebuild from the state list misses the counts (El Camino 26 vs 24,
Grossmont 42 vs 2), so no move is written until the Subjects bot commits it under `kb/reference/` (#4416).
**DECIDED (S777) `d-wexp-a3-route-a-s777`:** A3's 50 mints (ARC FSE 297 goes to funeral service, not
WEXP) take route (a), one course-move row per course in `kb_curation`, then a pile-mint run (a follow-up PR after #4300).

**OPEN (S793): Sam's statewide MUSC, VNRS and ACCT moves, one PR per subject in that order** (Sam in session, 2026-12-11, confirming the Dec 10 list, `APPROVED_MOVES.md`, and, directly for the first time, the unfold rule that had only been relayed; `kb/reference/subjects_statewide_acct_vnrs_musc_2026-12-10.csv`). Scope: every CLEAR row except Citrus MUS, plus only the 16 MIXED rows named; never file by local code alone; the plain-"Music" MUSC colleges stay out; unfold and await the re-mint, exempting the top 500, the pinned-ready and C-ID/CCN members; net out the Nov 28 re-mint; check WEXP members against the WEXP holds; never change a local subject code; COBIx reviews each PR.
- **MUSC:** the 16 college decisions are live (#4578). **The unfold is live (S795):** #4581 merged, #4607 filed its `.apply`, `supabase-migrate` run 48852834554 applied it (receipt `ad588215`; read-back 0 `merge_into` pointers left on MUSI M10QL, M11MU, M12GY); `supabase-rekey.yml` run 48854123845 moved 9 pairs (4 self-keys and 3 pointers moved to the new ids; 0 person rows touched). `daily-dashboard` run 48855776356 followed. #4594 merged; its dry run reads 29 to unfold, 8 held, 5 of them new since #4581.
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

## Sam's eight steps against the record (S425's check, 2026-10-19)

Moved verbatim to [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from
the lane (S717)*; the 2026-11-23 ruling replaced its steps 4 and 5 (a code waited for a course). Still open from it:
the AGRI residual (404 identities; a Jev sitting proposes a family each, Sam confirming) and the stray identity codes.

## Sheet 99's six rulings (Sam, 2026-10-19), all applied

Their record moved verbatim to [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S577)*.

## The stray codes and the title hunt (S730, Sam, 2026-11-25)

The stray-codes paragraph (S730 to S733: `r-no-mid-on-a-stray-code-sam-2026-11-25`, `p-subject-title-carries-its-source-sam-2026-11-25`, the runners' title hunt #3832, the 0-100 rescore, the apply #3853 with its restore file): verbatim in [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S749)*. **NEXT:** file common subjects for the 35 held and the 50 under 90 (`kb/subject_title_hunt/20261125_stray_codes_a_person_picks.md`), then rerun the dry run for the rest.

**RULED (Sam, 2026-11-26) `r-schedule-tool-first-for-subject-titles-sam-2026-11-26`: read each college's class schedule search for local subject titles before guessing.** LACCD's schedule titles are live (#3894, S736: 171 of 212 untitled codes titled; `f-laccd-schedule-subject-lookup-s736`); no other college's schedule has been read. The paragraph verbatim in [`docs/common_subject_code_tab_lessons.md`](../../common_subject_code_tab_lessons.md), *Moved from the lane (S758)*.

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
