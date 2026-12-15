---
title: CPL Project Tracker — Roadmap Archive, part 10
date: 2026-12-15
tags: [archive, roadmap, project-memory, session-history]
related:
  - docs/roadmap_archive.md (part 1)
  - docs/roadmap_archive_9.md (part 9, at the 150 KB archive budget)
status: archive
---

# Roadmap Archive, part 10

Opened on 2026-12-15 (S812's second checkpoint) because part 9 reached the 150 KB archive budget. Text here moved
verbatim from the file it names.

## Moved from lanes/commons.md (S812 second checkpoint)

The #4569 line and Sam's ask of 2026-12-15, as they stood (#4832 then filled the student columns):

**SHIPPED (#4569, 2026-12-11): Clarity's dash redesign and the Path to 2030 chart** (`r-commons-dash-clarity-redesign-sam-2026-12-10`). The S795 NEXT as it stood (the cause, the S795 counts, the build): [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S812 checkpoint)*. **NEXT, top of the queue (Sam, 2026-12-15, end of S812, with a screenshot of the dash's *Credit Recommendations by CCC Discipline* card):** *"check in on the cobi dash and the refresh of the metric tables that seems like it didn't complete. a few of the tables don't have all their data wired in and the gold was supposed to go in favor of blue and the new styling"*. A build, no ask. (a) Fill the four CPL Analytics cards whose student columns read *Not on file yet* (Collaborative vs Local, Discipline, Top 50 Exhibits, Unified Course): `View_StudentAggregatedValues_APIDataset` has no exhibit, collaborative, discipline or course field; `View_StudentDetailsCredits_APIDataset` (staged as `stg_map_student_credit`, loaded nightly into `map_student_credit`) carries ExhibitID at credit-recommendation grain, so count a student once per group from it (a reviewed dedupe, never a credit-rec sum, which double-counts), with `STUDENT_CELL_K` 10 suppression in Python before any HTML; a test. The ruling says data is fixed, never footnoted. (b) Replace the gold on those cards with the blue Clarity specified: `.exhibit-card` (4px `--gold-accent` top border, `--mustard-text` title), `.analytics-export-btn` (the Excel button) and the sort words, all in the dash CSS in `excel_to_dashboard.py`. (c) The Discipline card's *Not Mapped* row is 92.5% of CRs: say why on the card or map them. Change the generator, never the HTML (Rule 1); high-risk (a reviewer-only table feeding a public page), so COBIx reviews it.

The Path to 2030 ruling, as it stood (#4569 merged on 2026-12-11):

**RULED (Sam, 2026-12-10, 5:46 PM PT; confirmed in S793) `r-dash-path-to-2030-goal-rows-by-activity-sam-2026-12-10`: the dash's Path to 2030 chart** picks its `workplan_goals` rows by `activity_id` 3.1.1, 3.1.2 and 3.1.3, never a name substring, and targets each row's 2030 value (goal 250K, stretch 500K), fixed in `excel_to_dashboard.py` (Rule 1) and folded into Clarity's dash redesign PR. #4569 (`claude/s793-path-to-2030`, Clarity 0004 with the chart) is out of draft and in the merge wave (S794). **NEXT:** it merges on a green `test`; then read the dash on Pages.

## Moved from lanes/commons.md (S812 second checkpoint), pointer lines

**S763 and S764 (rulings, PRs #4069 to #4091):** pointer lines verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S778 checkpoint), the pointer lines*.

**Pointer lines moved (S812):** S769's, S777 to S785's and S809's: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S812 checkpoint), pointer lines*.
**LIVE (S779 to S785): Gavilan, Citrus and the Simple Syllabus reader's loads:** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S792 checkpoint 2)*.

**Records with no open NEXT** (Course Outline and Catalog Fixes Needed; the Los Angeles district's outlines, #3979 to #3985; the eLumen guest road's first tenants, S756; the Jobs sidebar, #3992, `r-commons-jobs-sidebar-one-name-one-click-sam-2026-11-29`; the Priority List, #4004, guard `tests/commons_priority_list.test.js`; CPL Pathways' Adopt word, #4022; S683 daytime, #3517; M-ID re-clustering Step 1): their pointer lines verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S766 checkpoint), the pointer lines*.

**Pointers moved (S764):** #4047 (the Commons data built on main), S761's hidden-blockers sweep and *NEXT, course outlines (S756)*: verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S764 checkpoint)*.

**Pointers moved (S776 Dec 7):** #3976 and #3978 (the Commons follows the data; `d-census-writes-headline-s755`), the CCR seed re-check and Discipline in doubt, and the Malone-look ruling of S573: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S776 Dec 7 checkpoint), the pointer lines*.

## Moved from lanes/commons.md (S813 checkpoint)

**SHIPPED (#4569, 2026-12-11): Clarity's dash redesign and the Path to 2030 chart** (`r-commons-dash-clarity-redesign-sam-2026-12-10`); Sam's ask of 2026-12-15 and its NEXT as they stood: [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S812 second checkpoint)*. **SHIPPED (#4832, S812; `m-dash-student-columns-filled-s812`): the student columns** on Top 50, Discipline and Collaborative vs. Local, from `map_student_credit` in `excel_to_dashboard.py`: a student is one person at one college; units at *Applied to CPL Plan*, transcribed units at any status; *<10* under 10 students (k=10 in Python). *More than one* rows; discipline also *Credit for Basic Military Service*. Unified Course stays *Not on file yet* (no course identity on student rows). Guard `tests/cpl_analytics_t7_test.py`. **NEXT:** read the cards on Pages after the next `daily-dashboard.yml` run; then, in the generator (high-risk, COBIx reviews), blue for gold (`.exhibit-card` in `EXHIBIT_ANALYSIS_CSS`, `.analytics-export-btn`, the sort words) and the Discipline card's *Not Mapped* row (92.5% of CRs).

**IN REVIEW (#4834, draft, low-risk; S812, `r-commons-rank-and-burndown-eta-sam-2026-12-15`): COBIx's Dec 15 audit built (`handoffs/20261215/sidebar-eta-audit.md`, branch `cobix/handoff-20261215`).** `TAIL_SET_ASIDE` on in `commons_program_records.js` (#4804 changed only its comment, `f-tail-switch-off-until-s812`); test E1 ties it to `kb/_catalog_coverage.py` and the headline's tail (Dec 15: 0 programs left). One `burndown()` for Collect, Curate and new SLO and objective lanes: 14-day done as one total, added and retired apart, and a ratchet: the date never moves later on a day when left fell and nothing was added (`p-eta-mean-of-lumps-drifts-later-s812`; [`methodology-an-eta-needs-a-burndown-and-a-ratchet`](../../kb-notes/methodology-an-eta-needs-a-burndown-and-a-ratchet.md)). **DECIDED** `d-rank-replaces-wave-pillar-order-s812`: a pinned milestone first, then course equivalents freed times readiness, recomputed in `jobItems` every build (`priority_items.json` gains `rank`). The mapped remint pins first when ready M-IDs miss the pinned list (`kb/_mid_mapped_readiness.py` writes the gap: 213 ready not pinned, 141 pinned no longer pass). Rechecks default to the first Monday after the data day. **NEXT:** five older tests (a worker has them); mark it ready; after `commons-data-main.yml` rebuilds, read the live Commons for the pin and the rank lines. Then the SLO lane's hunt set-aside once hunt rows carry course ids; a ranked CTE top-200 builder (none is committed); rerun `mid-outcomes-compare.yml` (1,672 outlines outside its pairs; ready could reach about 845).

## Moved from lanes/cer-procedures.md (S814 full checkpoint)

## The exhibit subject fill (S774, S775; 2026-12-04 to 12-05)

The fill runs nightly (Sam, 2026-12-04, `d-subject-fill-nightly-on-sam-2026-12-04`; `subject_fill` on in `cer-procedures.yml`, #4184); a subject already on a title never moves. The S774 to S775 record: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S803 checkpoint)*. **Held by Sam, do not act:** the 2 *Another look* cards, the 816 unused titles, the 9 held titles.

**LOADED (S810, #4807 and #4808 merged): the Dec 14 nosubj ruling.** Sam, 2026-12-14 2:18 PM PT: *"use construction"*. Filing `nosubj_2026-12-14` in `kb/_exhibit_common_subjects_load.py`: 8 `kb_curation` `subj_override` rows, CNST for LATTC's ST MAIN batch, cohort `exhibit-subject-nosubj14-s810@bot`; receipt `kb/exhibit_subject_out/production/saved_2026-12-14T23-17-56Z.json` with its live check (16 rows inserted; live SELECT n=8). `subject_discipline_map.json` gains `STMAIN` to Construction Technology (count 325). The 29 credentials of S804 (`exhibit-subject-nosubj13-s803@bot`): [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S810 checkpoint)*. **NEXT:** read the next nightly CER procedures run: the fill should give CNST to 11 more ST MAIN credentials and take the no-subject worklist to 0 (not yet observed); record both counts here.

## The 103 held exhibit titles (#4791, S808, 2026-12-14)

**RULED (Sam, 2026-12-14, in the Exhibits chat):** all 103 held titles; 97 kept in one batch at 8:35 AM PT, rows 57, 58, 66, 67, 95 and 98 one at a time, 9:36 to 9:39 AM PT. COBIx staged them on `cobix/handoff-20261214` and filed issue #4791: (a) load them, (b) fix the path that held them.
- **(a) #4794, merged 18:21Z:** `kb/migrations/2026-12-14_s808_held_titles_103.sql`, one `unified_title_assignment` row per raw title as `_UNCLASSIFIED::<raw>` under Sam's email, add-only (`ON CONFLICT (course_id, field) DO NOTHING`, declared max 103); `_rollback.sql` deletes only rows still holding what the load wrote; `_receipt.json` carries the pre-read (S808, ~17:55Z: no row on the 103 keys or the 11 alias keys; no merge row names a kept title). Applied by supabase-migrate run 49359269163 (18:22Z); live SELECT ~18:30Z: 103 rows (97 at 16:35Z, 2 each at 17:36Z, 17:38Z, 17:39Z), on the receipt.
- **The 11 alias rows** in COBIx's staged JSON are not loaded (#4791 names only the 103). DECIDED default: a follow-up add-only file after #4794 applies; asked of COBIx on #4791.
- **(b) #4795, draft, COBIx No blockers on `6871fec1`:** F1 a `course-exam-title` rule procedure (Credit by Exam and Industry Training Evidence titles settle on the aligned course's name); F2 no issuer-conflict hold for a local issuer; F3 the aligned course title tidied; F4 tighter title matching (M-ID title a hint unless it names the course in its own words); F5 one-letter course codes (`COSM G021N`); F6 Sam's Hyundai and Kia names in `RULED_NAMES`. Dry run on Sam's 103: held 103 to 63, 40 settle to his kept title, 0 mis-settled; nothing else in the queue of 166 moves. Test `tests/held_titles_4791_test.py` (36). Merged 18:35Z Dec 14.

Three bullets of the lane's *Certification naming* section, verbatim:

- **Applied and standing, records in `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S640)*:** the restore (`kb/cer_decisions_out/2026-11-11-4`, 13 rows; undo `-4` before phase 1) and Sheet 181's ruled renames (`kb/cred_rename_out/2026-11-12/`, 22 renames and 2 merges; undo `kb/_cred_rename_undo.py kb/cred_rename_out/2026-11-12`, `--supabase-plan` for the `kb_curation` reversal). No dry-run-only mode: run `kb/_cred_rename_dryrun.py --only-plan <id>` locally first.
- **The standards folds (S640, both plans applied; receipts `kb/cred_rename_out/2026-11-12-2/` and `-3/`; undo `kb/_cred_rename_undo.py` newest first, `-3` then `-2`) and the S640 conductor's three decisions** (`d-standards-plan-four-entries-s640`, `d-rename-apply-drops-fulfilled-approvals-s640`, `d-standards-second-plan-s640`) moved verbatim to `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S642)*. What stands: a rename apply drops the approval rows it fulfils, each before-row kept in its receipt.
- **The #3223 and #3228 follow-ups (S648, #3241, #3248) and Sheet 195 card 4's CVMA fix (#3275, S649)** moved verbatim to `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S666 checkpoint)*. Their decisions stand: `d-named-credential-issuer-tag-or-half-s648`, `d-or-between-tests-coded-as-written-s648`, `d-comptia-series-is-alias-s648`, `d-official-name-source-confidence-s648`, `d-comptia-after-ase-s648`, `d-cvma-three-rows-guarded-s649`, `d-cvma-three-rows-applied-s649` (rollback in `kb/receipts/migration_s649_cvma_three_rows_43542969094.json`). Sam's card 4 answer is written to `kb/status/exhibit.json` on draft #3398 (S666; one writer). **NEXT:** the all-family view is the next Exhibits slice. The A6 or T6 + L3 title is ruled (Sam, Dec 4): *ASE Bundle: A6 or T6 + L3*, its own plan (the S776 section above).

## Moved from docs/INDEX.md update history (S812 second checkpoint)

- 2026-12-14 (S807 SkyPlover, Sam's session, light checkpoint): the red main's fix could not reach a green test (#4750: freshen a fixes-main PR on a red main); the census lost its push (#4759: rebuild, never rebase); #4752 and #4753 (My CPL Stories); #4756 and #4757 (the character-reference guard everywhere); four `cpl_memory` rows; handoff `session_808_handoff.md`.
- 2026-12-14 (S806 SkyKnot, Sam's session, full checkpoint): Sam's Team Library mock rulings (lane *S806*; four `cpl_memory` rows); #4740, #4741, #4742 merged; #4745 (COBIx's follow-ups) and #4747 (the draft writer's `quiz` and `as_written` flags, one Ask Sierra chip at publish) open; #4748 (`fixes-main`: the missed Dec 13 census reddened `hunt_owner_recheck_test`); Library lane compacted (text to `library_lessons_archive_3`); no KB note; handoff `session_807_handoff.md` (SkyPlover).
- 2026-12-13 (S805 SkyDunlin, Sam's session, full checkpoint at WARN): #4739 (`scripts/cobi_snapshot.js`, a COBI view captured as PNGs and static copies); #4740 (Library Details cleanup, Retire renamed Delete), #4741 (the publish run removes a deleted piece's public folder; COBIx cleared), #4742 (Start a New Document as a filled button); Library lane compacted to 19,970 B; handoff `session_806_handoff.md`.

## Moved from docs/INDEX.md update history (S814 full checkpoint)

- 2026-12-14 (S807 SkyPlover, Sam's session, full checkpoint): #4761 (a Library piece opens in a resizable sidebar, its draft under the list, the request flags), #4762 and #4763 (the team-only lock: `cpl_library.public_allowed` and a trigger, then the UI), #4764 (the accessibility line on three Pages folders, `scripts/library_a11y_line.py`); #4765 and #4766 open; the census rerun committed on main; red `main` on `tests/priority_job_rulings.test.js` with a `fixes-main` PR in flight; no KB note; handoff `session_808_handoff.md` (SkyAvocet).

## Moved from lanes/cer-procedures.md (S815 checkpoint)

**IN REVIEW (#4848, high-risk SQL, head `498eb483`, ready, waits on `test`, then the Ready line and COBIx):** `kb/migrations/2026-12-15_s814_left_map_keep_374.sql`, 374 add-only `kb_curation` rows `_LEFT_MAP::<raw local title>`, field `left_map_decision`, value `keep`, cohort `left-map-keep-s814@bot`, rollback file beside it; the migration runner applies it from `main` after the merge. **NEXT, after the apply:** (a) record the live SELECT on the receipt (`live_select_after_apply` is null); (b) one join of the 374 against the live MAP exhibit titles: how many MAP's Custom Report still lists; (c) the nightly writes the new `kb/left_map_decisions.json` and the Commons count reads 0 (a decision that changes no committed file could not move that count before). **NEXT, spacing (Sam, 15:08Z: *"flag the leading and trailing stuff so i can correct on map"*):** the list comes from `kb/_audit_exhibits.py` tagging `stale_kb_entry` when a `unified_titles.json` key is missing from the stripped *Exhibit Title* in `CustomReport_latest.json` (a MAP Custom Report, not committed). Against the committed course-credit listings, 308 of the 374 appear verbatim, 9 differ only by spacing, 1 by case or punctuation, 56 not at all. The 9 keys end in one trailing space, all marked used, their stripped spelling listed (LA Mission, LA Pierce, Chaffey, Barstow, Las Positas); Sam has them with exhibit ids as a chat snapshot. Conductor scan, 15:10Z (2,532 titles of `kb/coci_articulations.json` plus the 6,255 reference keys): 420 mechanical spacing errors, 379 a tab between course code and title (all Modesto Junior College, e.g. *ADJU 222<tab>Profiling Terrorism*, MAPPRA-A2T1-1-001), 34 a doubled inner space, 4 a space after an opening bracket, the 9 trailing spaces; Sam has them as a CSV snapshot (`20261215_MAP_local_exhibit_titles_to_correct.csv`, scratchpad only, script not committed) and sent it to Pedro at about 15:12Z (*"sent pedro the list"*): the corrections are with him in MAP, so expect the counts to fall after a later data pull and do not re-send the list. (1) A durable flag in the Exhibits List for a local title whose raw MAP spelling has a tab or a leading, trailing, doubled or after-bracket space, read before any stripping, so Sam corrects it in MAP (never on our side: a local title is not edited); its committed generator replaces the one-off script. (2) `stale_kb_entry` compares stripped to stripped and stops tagging for spacing alone; re-test on the nine. **NEXT, six places still blur local exhibit titles and canonical CER titles** (unchanged by #4848): `exhibits.js` near 5267 (*Nothing points to it*), 5271 and 5276 (confirm dialogs: *old titles*, *canonical title*), `leftRow` (*Still in MAP: <twin>*), `exhibit_progress.js:95` (*The reference matches MAP*), `commons.js:77` (`keep_call`, *keep, retire or rename call*), `credential_reference.js:5139` (*Not in MAP*). Whether the 71 rule-2 `left_map_keep` rows below fall inside #4848's 374 is not checked.

## Moved from lanes/cer-procedures.md (S815 checkpoint, second block)

**Sam's Dec 10 *Another look* rulings (#4516) are #4598 (merged 2026-12-11):** 12 `kb_curation` rows (6 inserts, 6 updates, one overwriting his own Nov 22 save on *Completion of ESLN 310C* to *ESL Multiple Skills 1*, backed up), the live Agriculture Safety credential, and the ESL Foundations sweep rule. The daily export names *Agriculture Safety* since the 2026-12-11 rebuild, so the test's `ahead_of_fold` carve-out is gone (S795). **NEXT:** (0) After each of Sam's runs through *Another look*, read the next fold's `credential_moves` and
`credential_retires` and move the panel rows they list (receipts `kb/receipts/credential_panel_move_*.json`; a row
that cannot fan in, or whose rename the fold carried out, stays under its old key, named in the receipt).
Sheet 161, applied 16:08Z 2026-11-03: lessons. (1) The Catalog's *Courses that may align*,
once a source names courses. (2) Training sites for a held title new to the reference, and the *Held titles by group*
table, only if Sam asks.

## Moved from docs/INDEX.md update history (S815 full checkpoint)

- 2026-12-14 (S808 SkyAvocet, Sam's session, full checkpoint at WARN): new-only outline rereads live at Allan Hancock, Cuesta, City College of San Francisco and Long Beach City College (#4781 to #4787); a long Library piece's contents list from its h2s (#4786, #4789); Valencia hidden and synced off (run 49348244677), Save and autosave (#4790), the hourly stories sync (#4793); Sam's 103 held exhibit titles loaded (#4794, run 49359269163, 103 rows live); handoff `session_809_handoff.md`.

## Moved from lanes/my-college-action-page.md (S816 full checkpoint)

✅ **Five changes to CPL Pathways (Sam, 2026-11-16, S667 SkyPlover).** (1) *"Request Adopt links to course cards on
programs wherever possible"*: each Could adopt or For consideration credential on a catalog-record card gets the
`map_links.js` line (one chip per college that built a verified exhibit, opening MAP where Request Quick Adopt sits),
named per credential when a card holds two or more; a title MAP lists no exhibit for hides its line. (2) *"Sierra bubble
on bottom right ... open to sidebar instead of new tab"*: the tab loads `sierra/sidebar.js` like the Library, and the
program's Ask Sierra word calls `CPL_SIERRA_BAR.ask`; the two tabs share `window.CPL_SIERRA_TABS`, so neither listener
hides the other's chip. (3) *"SLOs and Objectives ... open to a side bar"*: a course with `course_outcomes` rows (either
kind) or outcomes in its catalog record carries *SLOs*, *Objectives* or *SLOs and objectives*, opening a right-side
non-modal panel with the newest read of each kind and its source; on catalog-record, featured-map, ladder and
membership rows. (4) *"full width of window"*: `#tab-cpl-pathways .main-container` lifts the 1400px cap. (5) the CPL
Visual (`library/cpl-opportunity/`) streams its five data files and shows a bar, the step and a clock from the first
byte; the COBI link says the tab opened. Guard `tests/cpl_pathways_side_panels.test.js`.

✅ **Drafts for the college, for review (Sam, open-asks sheet 42 card 3, 2026-10-05 20:58Z, his own call: *Show them now*; S336, #1878).** *Your program records, for review* sits right after *Start here*: each program's college-owned drafts from the program requirements harvest, word for word, marked *For review* and *Beta draft*, read from the view `program_record_college_items` (one row an item, a page at a time; S386, #2097: Cerritos 577 rows, where every record's display was about 4 MB). `loadCollege` turns the `college_id` into the harvest's name through `program_source_registry`; a college the harvest has not read, or a failed read, shows no section. 3,353 items on 947 records at 16 colleges (2026-10-13). Guard `tests/my_college_drafts.test.js`. The MAP team still decides when to send each one ([harvest lane](program-requirements-harvest.md)).

## Moved from docs/INDEX.md update history (S816 full checkpoint)

- 2026-12-14 (S809 SkyCurlew, Sam's session, full checkpoint): #4800 (`fixes-main`, tests read the live Catalog), #4801 (Library *Last edited* sort), #4802 (one story order, `display_order`, migration applied), #4804 (programs tail set aside, target met at 18,029); #4805 open (no person's name on a public page, `--scrub` in the rebuild); handoff `session_810_handoff.md`.

## Moved from lanes/cer-procedures.md (S817 full checkpoint)

**MERGED, NOT APPLIED (#4848, 16:52Z):** `kb/migrations/2026-12-15_s814_left_map_keep_374.sql`, 374 add-only `kb_curation` rows `_LEFT_MAP::<raw local title>`, field `left_map_decision`, value `keep`, cohort `left-map-keep-s814@bot`, rollback file beside it. The paragraph as it stood at S814: [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/cer-procedures.md (S815 checkpoint)*. **PITFALL (S815; `p-kb-curation-reviewer-label-is-generated-s815`):** supabase-migrate run 49595021348 refused the whole insert, `428C9`: `kb_curation.reviewer_label` is a generated column (from `reviewer_email`: a `@bot` cohort's label is its email, a person's reads *a reviewer*), so an insert names `course_id, field, value, reviewer_email` and never the label. The *neutral label* S814 asked for (`r-keep-load-row-label-neutral-language-sam-2026-12-15`) is that generated cohort label. Live read after: 0 rows `course_id like '_LEFT_MAP::%'`. **CLEARED (#4858, high-risk, COBIx No blockers on `b6adbc42`):** the same 374 rows without the column (same titles sha256, same cohort, `ON CONFLICT (course_id, field) DO NOTHING`) and one `.apply` comment line; it merges once `test` passes (main was red until #4863, 18:08Z, 2026-12-15). **NEXT, after #4858 merges and the runner applies it:** (a) one live SELECT recorded on the receipt (`live_select_after_apply`), in a small PR; (b) one join of the 374 against MAP's live exhibit titles: how many the Custom Report still lists; (c) the Commons count at 0 once the nightly writes `kb/left_map_decisions.json` (`facts.left_map` reads `kb/exhibit_audit/latest.json`); (d) whether the 71 rule-2 `left_map_keep` rows below fall inside the 374.

**NEXT:** (1) the pair apply needs a runner path first (S807, `d-cer-pair-apply-needs-runner-path-s807`): no `--pairs` mode in `cred-rename-apply.yml`, no Supabase carry. Build both, then the reviewed apply; then the 71 `left_map_keep` rows INSERT-only under `exhibits-rules-s683@bot` after a fresh live read. Rule 2's 4 other keeps wait until `exhibit_repoint.Index.key_of` maps every key to itself. (2) #3524 and #3522 in a plain session. (3) Read the first nightly's receipt and the leftover count once Sam's first decisions land.

## Moved from lanes/cer-procedures.md (S817 full checkpoint, five bullets)

- **A credential family is a field, never a fold (#3117; the write, S639)** moved verbatim to `docs/exhibit_canonicalization_lessons_archive.md`, *Moved from the lane (S648 checkpoint)*. It stands: `kb/reference/credential_families.json` declares the family, `credential-family-apply.yml` writes it under `credential-family-s638@bot` (undo `mode=rollback`), and Sam's 31 fold rows stay beside the tags.
- **Moved verbatim to `docs/cer_v2_redesign_lessons.md`, *Moved from the lane (S647)*:** Sierra's ghost-row delete (Sheet 183 card 6) and the S642 ghost-delete DECIDED line, the S640 and S641 read-time resolution decisions (D1 to D3), and the S643 returned-titles list.
- **The Exhibits fixes of #3223 and #3228 (S647, #3233)** moved verbatim to `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S649 checkpoint)*, with **DECIDED** `d-exhibits-course-title-gate-s647`; all stand.
- **The Exhibits Review side panel (S642; #3157, #3160)** moved verbatim to `docs/cer_v2_redesign_lessons.md`, *Moved from the lane (S647 afternoon)*, with the S642 DECIDED lines `d-side-panel-folds-reuse-rename-rows-s642` and `d-alignment-line-same-issuer-s642`; all stand.
- **DECIDED (Sam, in session S642, 2026-11-12; `sam-classifier-suggests-title-in-use-2026-11-12`, `sam-cert-title-official-name-not-mid-2026-11-12`):** the classifier proposes the title already in use (a statewide exhibit first, then the most used) before a new one; an M-ID course title fits a credit-by-exam exhibit, and an industry certification, license or training program takes its official name.

## Moved from lanes/my-cpl-stories.md (S817 full checkpoint)

**S808 SkyAvocet (2026-12-14, Sam driving).**
- **Hide is status Hidden (same save path).** A public page changes only when `stories-sync.yml` runs. Sam hid Valencia
  P. (Chaffey College) at 17:22Z pending consent: the story came from a Chaffey CPL handout, and whether Chaffey got her
  consent is not known. `mode=on` run 49348244677 (preview 49347989110 showed that one change) removed her and her photo
  (commit `73df339f`, receipt `kb/receipts/stories_sync/2026-12-14_49348244677.json`); Pages dispatched (run 49349123556).
- **Consent (live read of `cpl_stories`, S813, 13:20Z Dec 15):** Valencia P. (Chaffey College) reads consent *Given*,
  release "The college's own release", consent date 2026-12-14, saved in the manager at 23:01:48Z Dec 14, status
  Published. A person's save settles the Chaffey question. The other 36 read *Not recorded*. Sam: *"we have most
  permissions; just haven't recorded them on here yet"*.
- **#4790 (merged):** Sam: *"the save, publish, hide buttons are way down on the bottom and the save should be a normal
  button and we need another save button on top--though it should really auto save on entry."* Save, Publish to every
  view and Hide sit in the panel's frozen top row and at its foot; Save is the one filled button (`.cst-go`, 6.3:1 Light
  and Dark); a saved story autosaves 1.5 s after typing stops (0.3 s on a list, checkbox, slider or rating); a new story
  waits for its first Save. Test `tests/cpl_stories_tab.test.js` 17.
- **#4792 (merged S810; `main` merged in once, both sides of `scripts/stories_sync.py` kept: the `web` column and `display_order`):** Sam: *"Use Rocio's story for any the had valencia's
  previously...but it would be better to get hard coded pages wiored into our cpl mnanager"*. The closing panel's face
  is `__CTAFACE__`, filled by `build.py cta_face()` from the story whose `stories.json` entry carries `cta`; the manager's
  **Closing panel** checkbox writes `web.closing` (no migration) and `stories_sync.py` carries it as `cta`. Rocio is
  marked; `photos/valencia_cta.jpg` is removed.
- **#4793 (merged 18:22Z):** `stories-sync.yml` runs hourly (`'23 * * * *'`), dispatches Pages after a run that commits,
  and has a failure-watch entry. COBIx's blocker fixed with `photoFrom`/`photo_synced`, so an unchanged upload is never
  fetched again (No blockers on `cdd6d7cd`). Non-blocking: a photo that keeps failing would commit every hour; fix only
  if it shows.
- **#4796 (merged 18:37Z, `fixes-main`):** `tests/library_team_library.test.js` expected 37 stories and
  `tests/innovation_showcase_pages.test.js` expected Valencia first; both now read `stories.json`.

## Moved from docs/INDEX.md update history (S817 full checkpoint)

- 2026-12-15 (S810 SkyGodwit, Sam's session, full checkpoint): #4792 (Rocio in the closing panel) merged; #4807 and #4808 (Sam's "use construction": 8 CNST rows for LATTC ST MAIN, `STMAIN` in the subject map); #4810 (the tag box's Add word); #4809 merged (Start after the Module 3.3 demo, Made for All colleges); #4811 open (`quiz_keep` and `based_on`); the sidebar branch opens its PR next; Edit text approved. Handoff `session_811_handoff.md`.

## Moved from docs/INDEX.md update history (S818 full checkpoint)

- 2026-12-15 (S811 SkyPlover, Sam's session, full checkpoint): #4805 merged (no names on public pages, its migration live-read 0 rows); the Library's sidebar (#4812), kept quiz (#4814, deployed) and Edit text (#4815); blank course descriptions (#4816: 5,303 cards to 537); Not complete yet (#4817, #4818; 102 hand-read records live, 84 public); #4822 open; handoff `session_812_handoff.md`.
