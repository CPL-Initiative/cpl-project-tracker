---
title: "CER procedures and the simpler CER tab — lane state"
created: 2026-10-18
updated: 2026-12-13
tags: [reference, roadmap-lane, cer, exhibit-canonicalization]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# CER procedures and the simpler CER tab

**What this lane is:** the Common Exhibit Reference (COBI's *Common Exhibit Reference* tab, `credential_reference.js`)
run on procedures. Sam adds a rule in plain words; the nightly run applies the rules, then the classifier
(`kb/classify_exhibits.py`, which reads the exhibit-canonicalization skill as its system prompt) settles the rest; Sam
sees only the exceptions. Sam, 2026-10-18 ~02:55Z (vault braindump
`braindump-2026-10-18-0300-cer-procedures-automate-curation`): *"I want to be able to add more procedures to have you
classify and complete common exhibit titles and elements as we go. I don't have enough time to curate the growing list
and want to further automate so curation is manageable."*

## Exhibits production filing, notes 1 to 3 and the Dec 6 corrections (S776, 2026-12-05 to 07)

The note 1 section as it stood at the Dec 5 checkpoint (#4206, #4208, #4211, the ASE ruling, the never-reflag pairs):
verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S776 Dec 7 checkpoint)*.

**LIVE, all loaded:** note 1, the 557 title changes (#4206; receipt `kb/cred_rename_out/2026-12-05/`) and the Dec 5
delta plan (#4234; `kb/cred_rename_out/2026-12-05-2/`); note 2, the common subjects as deltas (#4228 and #4235, cohort
`exhibit-common-subjects-s776@bot`; receipts `kb/exhibit_subject_out/production/saved_2026-12-05T16-05-38Z.json` and
`saved_2026-12-06T14-47-52Z.json`); note 3, CIP as a stored `cip_override` (#4229).
**LIVE (#4263, #4269), the Dec 6 subject corrections (run 47723646383, 83 titles):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S778 checkpoint)*.
**Moved (S779):** the #4304 MERGED and #4299 OPEN lines as S778 left them: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S779 checkpoint)*.
**Moved (S778):** #4295's ASE entry paragraph (plan `ase-bundle-a6-t6-l3-2026-12-07`, the `overrules` field, apply run 47837175470) and the #4299 OPEN line as S777 left it: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S778 checkpoint)*.
**LOADED (#4299, `148fc0a6`; #4304, `e27aa6f3`; S779):** the dec7 filing (25 corrections, 59 nosubj picks, 23 PLMB
cross-reference rows in `cross_ref_subjects`) loaded at 20:20Z (run 47909477406); `emergency_smpl_2026-12-07` at 20:58Z
(run 47916692926), and a live SELECT finds 92 rows for `exhibit-subject-emsmpl-s777@bot` (92 expected). That load
emptied the no-subject worklist, which turned three tests red (#4326, [`commons`](commons.md)). **NEXT:** (1) add the
59 nosubj picks to `kb/reference/nosubj_subject_rulings.json`; (2) G1346 (Sam's target FIRE, the filing expected BIOL, the
Catalog reads ENVS): a one-title follow-up filing with current_code ENVS; hunt row `hunt-exhibits-g1346-subject-skip` (S781, recheck 2026-12-10); (3) DONE (S785, Dec 9): the UA Local 342 and Iron Workers hunt
rows retired at their recheck, every title holding a subject (worklist `no_subject` 0); (4) the seven held titles stay with Sam;
`kb/reference/exhibits_production_2026-12-05/never_reflag_pairs.csv` is reference only.
**OPEN (#4718, Dec 13):** filing `nosubj_2026-12-13` loads Sam's 29 nosubj picks (8:05-8:09 AM PT; CARP 16, HVAC 6, DRAF 3, CNST 3, ENVS 1) under `exhibit-subject-nosubj13-s803@bot`, and the fill's `course_code()` now reads whole local prefixes, with five added to the subject map. **After merge:** dispatch `exhibit-common-subjects-load.yml` with mode=preview and then mode=on (expect 58 rows), run one live SELECT for the cohort, and expect worklist `items` 0 after the next nightly run.

**The Credentials area cleanup (S766):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S776 checkpoint)*.

**The classifier's HTTP 413 (2026-11-07 to #2925, S604) and the procedures report's Pages fix (#2924):** `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S640)*. **#4597 (merged 2026-12-11):** `classifier_run` is written on every run (answered, error counts and a reason); a night with nothing to ask had left it null. First reading, run 48908643089 (2026-12-12T01:01Z): `ran: 6 calls answered`, 332 offered, 90 asked and answered in 6 calls, 0 errors, $1.94; 242 titles remain for later nights. Read each nightly report's `classifier_run.answered`, `errors` and `reason`.

**`classifier_run` is written on every run (S794):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S803 checkpoint)*; it stands (`tests/cer_procedures_test.py`).

## Titles that have left MAP (S678, 2026-11-17; nightly, Rename and Combine, the guard, S679)

**LIVE (#3466 `a9f7eec2`, item 2):** on the Exhibits List a leftover title takes Keep, Move or Remove (`_LEFT_MAP::`
rows, `left_map_decision`; a link only, nothing deleted), split and bulk, CPL type labels, and the graded and
cert-based guard on Move and an accepted combine. `kb/_build_left_map.py` writes `kb/exhibit_left_map.json`;
`kb/_apply_left_map.py` carries decisions out; `excel_to_dashboard.py` leaves a removed title out.

**LIVE (S679, #3477):** the nightly applies the left-map decisions before the reference bake; the newest decision per title is in force (undo is a newer `keep` row); Move and Remove only on a title nothing uses; every fold goes through `foldWrite` or `foldGate`. Verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S776 checkpoint)*.

**PARKED #3482 (issue #3524) and the #3472, #3515, #3520 pointer:** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S775 checkpoint)*.

**IN FLIGHT (S766): credential cleanup batch 1 and Sierra's 89 ghost rows:** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S775 checkpoint)*.

**NEXT:** (1) the pair apply: rebuild the list first if its inputs moved (`python3 kb/exhibit_blocker_rules.py`), dry run `python3 kb/_cred_rename_apply.py --pairs kb/exhibit_blocker_rules_list.json` with the runner's MAP snapshot, then the reviewed apply; then the 71 `left_map_keep` rows INSERT-only under `exhibits-rules-s683@bot` after a fresh live read. Rule 2's 4 other keeps wait until `exhibit_repoint.Index.key_of` maps every key to itself. (2) #3524 and #3522 in a plain session. (3) Read the first nightly's receipt and the leftover count once Sam's first decisions land.

## The exhibit subject fill (S774, S775; 2026-12-04 to 12-05)

The fill runs nightly (Sam, 2026-12-04, `d-subject-fill-nightly-on-sam-2026-12-04`; `subject_fill` on in `cer-procedures.yml`, #4184); a subject already on a title never moves. The S774 to S775 record: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S803 checkpoint)*. **Held by Sam, do not act:** the 2 *Another look* cards, the 816 unused titles, the 9 held titles.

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

## Certification naming, the fold, the subject fill and the ASE plans (S637, S638; 2026-11-11)

The S637 build record (Sam's title ruling, the rename batch, related titles, aliases, the canonical model, the fold
precedence) moved verbatim to `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S638)*. What stands:

- **Titles:** the certification's official name first, the code in parentheses (*Medium/Heavy Truck Parts Specialist
  (ASE P1)*; Sam, 2026-11-11; `kb/cert_naming.py`). No card or builder renames a reference title; only the rename batch
  (`#exhibits/rename-batch`) does, by Sam's approval. Old titles stay search aliases (`kb/credential_aliases.py`). The
  canonical title carries the issuer, each local exhibit its path and assessor
  (`docs/reference/canonical_credential_model.md`, DR-34). The ASE Military Tactical Wheeled Vehicle series MIL1 to MIL8
  carries ASE's official titles, and `ASE_SERIES_CIP` places MIL and A6/A7/T6/T7 in automotive (#3118; Sam: *"so the
  hvac mil should be in auto not hvac subj"*).
- **A slash joining words is written "and" (Sam, S679, 2026-11-18; `kb/slash_titles.py`, its `--check` in `scripts/check_generated.sh`, applied by run 44227947795):** verbatim in `docs/exhibit_canonicalization_lessons_archive.md`, *Moved from the lane (S774 checkpoint)*. **NEEDS A PERSON:** the 7 held whole-name titles (`held_for_a_person`), held by Sam.
- **Two pointer bullets (the S678 and S679 applier and fold records; the S642 undo, family and Sheet 181 records):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S794 checkpoint)*. All stand.
- **A credential family is a field, never a fold (#3117; the write, S639)** moved verbatim to `docs/exhibit_canonicalization_lessons_archive.md`, *Moved from the lane (S648 checkpoint)*. It stands: `kb/reference/credential_families.json` declares the family, `credential-family-apply.yml` writes it under `credential-family-s638@bot` (undo `mode=rollback`), and Sam's 31 fold rows stay beside the tags.
- **Moved verbatim to `docs/cer_v2_redesign_lessons.md`, *Moved from the lane (S647)*:** Sierra's ghost-row delete (Sheet 183 card 6) and the S642 ghost-delete DECIDED line, the S640 and S641 read-time resolution decisions (D1 to D3), and the S643 returned-titles list.
- **The Exhibits fixes of #3223 and #3228 (S647, #3233)** moved verbatim to `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S649 checkpoint)*, with **DECIDED** `d-exhibits-course-title-gate-s647`; all stand.
- **The #3223 and #3228 follow-ups (S648, #3241, #3248) and Sheet 195 card 4's CVMA fix (#3275, S649)** moved verbatim to `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S666 checkpoint)*. Their decisions stand: `d-named-credential-issuer-tag-or-half-s648`, `d-or-between-tests-coded-as-written-s648`, `d-comptia-series-is-alias-s648`, `d-official-name-source-confidence-s648`, `d-comptia-after-ase-s648`, `d-cvma-three-rows-guarded-s649`, `d-cvma-three-rows-applied-s649` (rollback in `kb/receipts/migration_s649_cvma_three_rows_43542969094.json`). Sam's card 4 answer is written to `kb/status/exhibit.json` on draft #3398 (S666; one writer). **NEXT:** the all-family view is the next Exhibits slice. The A6 or T6 + L3 title is ruled (Sam, Dec 4): *ASE Bundle: A6 or T6 + L3*, its own plan (the S776 section above).
- **The Exhibits Review side panel (S642; #3157, #3160)** moved verbatim to `docs/cer_v2_redesign_lessons.md`, *Moved from the lane (S647 afternoon)*, with the S642 DECIDED lines `d-side-panel-folds-reuse-rename-rows-s642` and `d-alignment-line-same-issuer-s642`; all stand.
- **DECIDED (Sam, in session S642, 2026-11-12; `sam-classifier-suggests-title-in-use-2026-11-12`, `sam-cert-title-official-name-not-mid-2026-11-12`):** the classifier proposes the title already in use (a statewide exhibit first, then the most used) before a new one; an M-ID course title fits a credit-by-exam exhibit, and an industry certification, license or training program takes its official name.
- **Applied and standing, records in `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S640)*:** the restore (`kb/cer_decisions_out/2026-11-11-4`, 13 rows; undo `-4` before phase 1) and Sheet 181's ruled renames (`kb/cred_rename_out/2026-11-12/`, 22 renames and 2 merges; undo `kb/_cred_rename_undo.py kb/cred_rename_out/2026-11-12`, `--supabase-plan` for the `kb_curation` reversal). No dry-run-only mode: run `kb/_cred_rename_dryrun.py --only-plan <id>` locally first.
- **The standards folds (S640, both plans applied; receipts `kb/cred_rename_out/2026-11-12-2/` and `-3/`; undo `kb/_cred_rename_undo.py` newest first, `-3` then `-2`) and the S640 conductor's three decisions** (`d-standards-plan-four-entries-s640`, `d-rename-apply-drops-fulfilled-approvals-s640`, `d-standards-second-plan-s640`) moved verbatim to `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S642)*. What stands: a rename apply drops the approval rows it fulfils, each before-row kept in its receipt.
- **NEXT, in order** (the list as it stood, with its done items: `docs/exhibit_canonicalization_lessons_archive.md`, *Moved from the lane (S683 daytime checkpoint)*): the Exhibits rename batch for Sam; `series_aliases` wired into `kb/credential_aliases.py`; a deployed check of the Review fix (#3260); #3140's old-title count, dashboard job and newest-first undo guard; the Fact Sheet's categories in their own PR; the 148 ghost-row titles with no recorded rename, so no search alias; a kept fold row shown as Saved where Family set is true; the rename batch offering only titles outside the ruled plans; the 362 credentials without a subject as one batch; the hourly trigger for the fold apply; the issuer registry; H and N verification, then the trainer move (the high school part is the bullet below); a Review step for the 181 college-issued titles holding an industry-certification exhibit; then CompTIA, AWS and NCCER, a batch each (`cert_naming.FAMILIES`). Run `chatbox-ghost-delete.yml` (plan, then apply with the plan's count) whenever the nightly ghost count is above zero.
- **High school issuers move to trainer (Sam, 2026-11-18, the #3358 brief's title rulings; his ruling 5 of 2026-11-11, `docs/reference/canonical_credential_model.md`):** a high school articulation card folds under the existing credential, with *<HS course> (<School> HS)* as a search alias; the school is a trainer, never an issuer. **NEXT, one planned apply with receipts:** `kb/_fold_unclassified.py` stops writing the triage's high school as issuer (`issuer_adds`, `issuer_fills`, `cred_adds`; the 2026-11-19 fold added 13 and minted 5) and writes the alias; then the ~100 existing high school issuer records move to `training_agency`. Until then a new school takes an entry with no tags in `kb/reference/issuer_tags.json` (#3544).
- **The Review card's tools (S705, #3687; `r-exhibits-review-*-sam-2026-11-22`):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S766 checkpoint), the Review card's tools*.
- Tests: `tests/credential_family_test.py`, `tests/credential_family_apply_test.py`,
  `tests/cert_naming_test.py`, `tests/exhibits_related.test.js`, `tests/fold_issuer_resolution_test.py`,
  `tests/emptied_title_guard_test.py`, `tests/cer_decision_apply_test.py`, `tests/cer_decision_apply_retry_test.py`,
  `tests/issuer_resolution_parity.test.js`, `tests/exhibit_progress.test.js`.

## The redesign (2026-10-30, side session beside S531)

Sam, 2026-10-30: *"Have a good look at the current CER and notice how crowded it is and not intuitive to navigate. It is
now part of our Catalog Commons overall project and I want you to help me make it much more manageable and simple."*
Design record: mock-up https://claude.ai/artifact/6fTBpjkrGseEb7h3gaPnSM (version 26), source
`docs/visuals/2026-10-30-cer-exhibits-redesign-mockup.html` (#2595, merged). Built so far: the high school and ROP
rule and the CPL-AI dialog (#2601); the Exhibits tab's Review queue (SkyRowanberry, 2026-10-31, below). What Sam ruled in the
mock-up, each his words in the lessons doc (`docs/cer_v2_redesign_lessons.md`, 2026-10-30):

**The List view** (S540, S541; live): its record moved verbatim to `docs/library_lessons.md` (*Moved from the lane, SkyFern*).

**Re-analysis (S626) and its NEXT:** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S775 checkpoint)*.

Sam's mock-up rulings, item by item, moved verbatim to `docs/cer_v2_redesign_lessons.md`, *Moved from the lane (SkyCloudberry)*.

**Sam's rulings, Open Asks Sheet 147** (completed 2026-10-31, all five built or standing; cpl_memory `sam-sheet-147-rulings-2026-10-31`) moved verbatim to `docs/cer_v2_redesign_lessons.md`, *Moved from the lane (S634)*. Two still govern: the public adoption page lists settled credentials only, and it takes Malone's CPL/AI look.

**The Exhibits tab** (`#exhibits`, `exhibits.js`; built 2026-10-31 in #2602 to #2604): the record moved verbatim to `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S639)*.

The review queue's builder, the students function and the buttons: `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S640)*.

**CPL-AI (SkyLantern, 2026-11-06).** Hosted frozen and on public view (Sam); the record moved verbatim to `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S639)*; detail in `docs/library_lessons.md`.

**The Credential Catalog** (`library/adopt/`, SkyTwinberry, 2026-10-31) and **the Commons Exhibits List's shape** (Sam, 2026-11-06; what is there and what is still to add) moved verbatim to `docs/cer_v2_redesign_lessons.md`, *Moved from the lane (S639)*. Ruled and standing: settled means a local title under the credential carries a review stamp; the statewide route is a public request to prioritize review, never an evaluation promise.

Sheet 148's rulings (the Credential Catalog's name and links, the CER and EACR tabs retired) and Sheet 149's (fold, routine) are in the lessons doc.

**Rules (`#exhibits/rules`, SkyBilberry, 2026-10-31; Teach a rule's *Send to the routine*):** verbatim in `docs/exhibit_canonicalization_lessons_archive.md`, *Moved from the lane (S774 checkpoint)*. Guards: `tests/exhibits_rules.test.js`, `tests/cer_procedures_test.py`. **The rule Sam sent on 2026-11-19** (a course outside COCI gives its own title; `non-coci-course-takes-course-title`) is in the store, off, since #4293, and its `cer_procedure_built` row is live (S786n, 2026-12-09; receipt `kb/cer_procedures_out/routine/2026-12-09.json`; its dry run reads 18 waiting). It turns on only on Sam's Turn on in the Rules view.

**IB and CLEP on the AP pattern (SkyInkberry and SkyTeaberry, 2026-11-01; Sam kept both, Sheet 150 cards 1 and 2)** moved verbatim to `docs/cer_v2_redesign_lessons.md` (*Moved from the lane, SkyBeacon, 2026-11-06*).

**Sam's Dec 10 *Another look* rulings (#4516) are #4598 (merged 2026-12-11):** 12 `kb_curation` rows (6 inserts, 6 updates, one overwriting his own Nov 22 save on *Completion of ESLN 310C* to *ESL Multiple Skills 1*, backed up), the live Agriculture Safety credential, and the ESL Foundations sweep rule. The daily export names *Agriculture Safety* since the 2026-12-11 rebuild, so the test's `ahead_of_fold` carve-out is gone (S795). **NEXT:** (0) After each of Sam's runs through *Another look*, read the next fold's `credential_moves` and
`credential_retires` and move the panel rows they list (receipts `kb/receipts/credential_panel_move_*.json`; a row
that cannot fan in, or whose rename the fold carried out, stays under its old key, named in the receipt).
Sheet 161, applied 16:08Z 2026-11-03: lessons. (1) The Catalog's *Courses that may align*,
once a source names courses. (2) Training sites for a held title new to the reference, and the *Held titles by group*
table, only if Sam asks.
