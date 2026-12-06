---
title: "Common Subjects Reference (CSR) — one Common SUBJ per MQ discipline — lane state"
created: 2026-10-19
updated: 2026-12-06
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
**OPEN #4202 (S775, `claude/bakersfield-art-title`): the C3 reader misses close.** `("bakersfield", "ART")` joins
`CODE_ONLY_ALLOW` in `kb/_file_found_subject_titles.py` (Bakersfield's eLumen Courses view prints "Name - CODE", so
"Art - ART" prints title and code apart); Bakersfield names 90 of 90 codes (was 89), ART's 34 COCI courses show the
printed title. Two hunt rows leave `kb/reference/area_hunt_seeds.json` (160 to 158): the Bakersfield row, and
`hunt-subjects-reader-miss-marin-elumen`, whose premise was stale (the reader has read Marin's 2026-27 eLumen catalog
since 2026-11-25, run 45630168042; H ED, printed only as HED, shows the generated Health Education at 88).
**NEXT:** (1) see #4202 merge; (2) the code-only titles with no recorded print form, for a person: Barstow ARTS, San
Jose City ART, DANCE, MUSIC.
**DONE, LIVE (#4183, S774): job 6 C4**, the HUMA move to Counseling/Human Services: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/common-subjects-reference.md (S775 checkpoint)*.

**OPEN (S776, `claude/csr-subjects-audit-s776`): the Subjects bot's common-subject audit, table side** (Sam approved it 2026-12-06 7:13 AM PT, relayed by COBIx; `kb/_apply_csr_subjects_audit_s776.py`, receipt `kb/receipts/csr_subjects_audit_s776.json`, guard `tests/csr_subjects_audit_s776_test.py`). Five swaps, each old code kept in `formerly`: HOTL to HOSP, BFIN to FINA, DTTC to DIET, MDIV to MDTC, SHME to SMTL; 33 COBI picks follow (the 32 local mappings plus Marin VOCH) and `subject_decisions.recoded()` composes S749's receipt with this one. **HELD:** TRVL to TOUR, since TRVL prefixes 12 M-IDs (the re-mint playbook's). BREW, CNMH, UASY carry `mq_backed`; six carry the 20th-edition `mq_name`; DSPN's `display_title`. CCSF PHTC to PHMT is one row (`kb/migrations/2026-12-06_s776_ccsf_phtc_pharmacy.sql`). The Dec 4 filing's Certified Dietary Manager stays on DTTC (a recorded former code) until the Exhibits filing moves it. Item 3: 61 assigned codes nothing uses carry `exhibit_pick_hidden` (the 64 COBIx cleared, MDTC for MDIV, less ADDS, SHPB and UASY, which Sam's Dec 6 exhibit corrections pick); nothing deleted, and the loader's `pick_refusal()` names why a new filing's hidden or retired code is refused. The TRVL hold is hunt row `hunt-subjects-trvl-tour-remint` (recheck 2026-12-13; it would reverse S749's Nov 28 TRVL ruling).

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

**LIVE (S766, merged S773 2026-12-04): C-ID pattern folds, #4101** (S773 merged `main` in at `ef2e5cee`: main's Collect cards, which Sam restored Dec 3, with the three fold jobs on `courses`; COBIx carried the clear over; Sam's rule 3:35 PM PT, approved 4:18 PM PT, `r-cid-pattern-fold-sam-2026-12-02`): `kb/reference/cid_pattern_folds.json`, 808 folds from 302 M-IDs, 85 M-IDs emptied (not about 101), 238 flagged for a person, labeled "Pattern-folded into <C-ID>, not C-ID approved."; Priority List jobs `foldretire` and `foldlook`. **On its next push:** the owner text reads Courses, not "Sam (curator)". Bar P: no committed bar-P rule was found; COBIx names the source of the 259.
**NEXT, the re-mint readiness, in order:** (1) after #4096 merges, rerun `kb/_mid_outcomes_compare.py --source live` without writing (expect ready 259 to 280, 8 needs-text to ready) and confirm `mid_readiness.json`; (2) credit M-IDs count only COCI type C members, and C-ID or CCN carriers leave the scoring (191 in 111 M-IDs); (3) Collect hunt rows for the 151 M-IDs that need outline text (American River, El Camino, Santa Rosa, Canyons, Cypress, Monterey Peninsula, then Santa Barbara, San Joaquin Delta, Southwestern, Gavilan; owner, 2026-12-09 recheck, examples); (4) HELD for Sam, as Collect hunt row `hunt-subjects-remint-evidence-bar` (owner Subjects, Sam rules; recheck 2026-12-09; examples ADS 190 X, AG-AB 104, AG-EH 132 X): the re-mint evidence records wait for him to adopt the bar; the 49 C-ID/CCN candidates are review-only.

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

**NEXT (S719), in order:** (1) re-point the folded local codes (the Accounting codes' dry run is #3867, item 4 above), a re-mint under
[`docs/coursecontrolnumber_remint.md`](../../coursecontrolnumber_remint.md), dry run first: ACCT, ACCTG, ACC and ACTG
to ACCT under Accounting, LING, HOSP, the religion codes (RLST, RELS, RELG) to RLST, MCOM, AERO (its AFROTC courses
to MILS); `kb/reference/subject_discipline_map.json` still sends ACC, ACCT and ACCTG to Business; AT and INS are
homonyms (Automotive, tutoring), read college by college; (2) test CIP in place of TOP for MQ type, on the September 2026 taxonomy (#3948); (3) collect the
outline's MQ discipline in the SLO pass ([`data_sources`](../data_sources.md)); (4) re-read `kb/reference/mq_sections.json`
from the 20th edition. The MQ view and the local subject-title collection live in [`commons`](commons.md).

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
