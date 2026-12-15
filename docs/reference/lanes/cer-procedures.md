---
title: "CER procedures and the simpler CER tab — lane state"
created: 2026-10-18
updated: 2026-12-15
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
**Moved (S810):** the S779 and S778 pointer lines, the #4718 line, and the PARKED #3482 and IN FLIGHT (S766) pointers: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S810 checkpoint)*.
**LOADED (#4299, #4304; S779):** the dec7 filing and `emergency_smpl_2026-12-07`; the paragraph verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S808 checkpoint)*. Its open NEXT: (1) the 59 nosubj picks into `kb/reference/nosubj_subject_rulings.json`; (2) G1346's one-title filing (`hunt-exhibits-g1346-subject-skip`); (4) the seven held titles stay with Sam.

**The Credentials area cleanup (S766):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S776 checkpoint)*.

**The classifier's HTTP 413 (2026-11-07 to #2925, S604) and the procedures report's Pages fix (#2924):** `docs/exhibit_canonicalization_lessons.md`, *Moved from the lane (S640)*. **#4597 (merged 2026-12-11) and its first reading:** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S808 checkpoint)*. Read each nightly report's `classifier_run.answered`, `errors` and `reason`.

**`classifier_run` is written on every run (S794):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S803 checkpoint)*; it stands (`tests/cer_procedures_test.py`).

## Titles that have left MAP (S678, 2026-11-17; nightly, Rename and Combine, the guard, S679)

**LIVE (#3466 `a9f7eec2`, item 2):** on the Exhibits List a leftover title takes Keep, Move or Remove (`_LEFT_MAP::`
rows, `left_map_decision`; a link only, nothing deleted), split and bulk, CPL type labels, and the graded and
cert-based guard on Move and an accepted combine. `kb/_build_left_map.py` writes `kb/exhibit_left_map.json`;
`kb/_apply_left_map.py` carries decisions out; `excel_to_dashboard.py` leaves a removed title out.

**LIVE (S679, #3477):** the nightly applies the left-map decisions before the reference bake; the newest decision per title is in force (undo is a newer `keep` row); Move and Remove only on a title nothing uses; every fold goes through `foldWrite` or `foldGate`. Verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S776 checkpoint)*.

**RULED (Sam, 2026-12-15, relayed in session; `r-left-map-keep-all-374-sam-2026-12-15`): all 374 titles in `kb/exhibit_left_map.json` are kept under their current reference titles;** no local or reference title is edited; surfaces count only undecided titles and say *titles MAP no longer lists in this exact spelling*, with the still-used figure. **RULED (Sam, 2026-12-15; `r-local-exhibit-title-vs-canonical-cer-title-sam-2026-12-15`):** *"there has been confusion about the difference between the locally assigned exhibit titles, which should not be changed and the canonical CER title i assign, which sit above the local titles and allow us to see all the local titles that point to the canonical title"*; then *"all the local titles will still appear in the map custom reports, so they can be restored if needed"*. Not ruled: whether every surface must always label the two apart.

**IN REVIEW (#4848, high-risk SQL, head `498eb483`, ready, waits on `test`, then the Ready line and COBIx):** `kb/migrations/2026-12-15_s814_left_map_keep_374.sql`, 374 add-only `kb_curation` rows `_LEFT_MAP::<raw local title>`, field `left_map_decision`, value `keep`, cohort `left-map-keep-s814@bot`, rollback file beside it; the migration runner applies it from `main` after the merge. **NEXT, after the apply:** (a) record the live SELECT on the receipt (`live_select_after_apply` is null); (b) one join of the 374 against the live MAP exhibit titles: how many MAP's Custom Report still lists; (c) the nightly writes the new `kb/left_map_decisions.json` and the Commons count reads 0 (a decision that changes no committed file could not move that count before). **NEXT, spacing (Sam, 15:08Z: *"flag the leading and trailing stuff so i can correct on map"*):** the list comes from `kb/_audit_exhibits.py` tagging `stale_kb_entry` when a `unified_titles.json` key is missing from the stripped *Exhibit Title* in `CustomReport_latest.json` (a MAP Custom Report, not committed). Against the committed course-credit listings, 308 of the 374 appear verbatim, 9 differ only by spacing, 1 by case or punctuation, 56 not at all. The 9 keys end in one trailing space, all marked used, their stripped spelling listed (LA Mission, LA Pierce, Chaffey, Barstow, Las Positas); Sam has them with exhibit ids as a chat snapshot. Conductor scan, 15:10Z (2,532 titles of `kb/coci_articulations.json` plus the 6,255 reference keys): 420 mechanical spacing errors, 379 a tab between course code and title (all Modesto Junior College, e.g. *ADJU 222<tab>Profiling Terrorism*, MAPPRA-A2T1-1-001), 34 a doubled inner space, 4 a space after an opening bracket, the 9 trailing spaces; Sam has them as a CSV snapshot (`20261215_MAP_local_exhibit_titles_to_correct.csv`, scratchpad only, script not committed) and sent it to Pedro at about 15:12Z (*"sent pedro the list"*): the corrections are with him in MAP, so expect the counts to fall after a later data pull and do not re-send the list. (1) A durable flag in the Exhibits List for a local title whose raw MAP spelling has a tab or a leading, trailing, doubled or after-bracket space, read before any stripping, so Sam corrects it in MAP (never on our side: a local title is not edited); its committed generator replaces the one-off script. (2) `stale_kb_entry` compares stripped to stripped and stops tagging for spacing alone; re-test on the nine. **NEXT, six places still blur local exhibit titles and canonical CER titles** (unchanged by #4848): `exhibits.js` near 5267 (*Nothing points to it*), 5271 and 5276 (confirm dialogs: *old titles*, *canonical title*), `leftRow` (*Still in MAP: <twin>*), `exhibit_progress.js:95` (*The reference matches MAP*), `commons.js:77` (`keep_call`, *keep, retire or rename call*), `credential_reference.js:5139` (*Not in MAP*). Whether the 71 rule-2 `left_map_keep` rows below fall inside #4848's 374 is not checked.

**NEXT:** (1) the pair apply needs a runner path first (S807, `d-cer-pair-apply-needs-runner-path-s807`): no `--pairs` mode in `cred-rename-apply.yml`, no Supabase carry. Build both, then the reviewed apply; then the 71 `left_map_keep` rows INSERT-only under `exhibits-rules-s683@bot` after a fresh live read. Rule 2's 4 other keeps wait until `exhibit_repoint.Index.key_of` maps every key to itself. (2) #3524 and #3522 in a plain session. (3) Read the first nightly's receipt and the leftover count once Sam's first decisions land.

## The exhibit subject fill (S774, S775; 2026-12-04 to 12-05)

The fill runs nightly (`d-subject-fill-nightly-on-sam-2026-12-04`); a subject already on a title never moves. **Held by Sam, do not act:** the 2 *Another look* cards, the 816 unused titles, the 9 held titles. The section as it stood, with the S810 nosubj load (`exhibit-subject-nosubj14-s810@bot`, live n=8): verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/cer-procedures.md (S814 full checkpoint)*. **NEXT:** read the next nightly CER procedures run: CNST for 11 more ST MAIN credentials and a no-subject worklist of 0 (not yet observed); record both counts here.

## The 103 held exhibit titles (#4791, S808, 2026-12-14)

**LOADED and fixed (#4794 applied, 103 rows live; #4795 merged):** the section as it stood, verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/cer-procedures.md (S814 full checkpoint)*. Open from it: the 11 alias rows (asked of COBIx on #4791).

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
- **The Exhibits Review side panel (S642; #3157, #3160)** moved verbatim to `docs/cer_v2_redesign_lessons.md`, *Moved from the lane (S647 afternoon)*, with the S642 DECIDED lines `d-side-panel-folds-reuse-rename-rows-s642` and `d-alignment-line-same-issuer-s642`; all stand.
- **DECIDED (Sam, in session S642, 2026-11-12; `sam-classifier-suggests-title-in-use-2026-11-12`, `sam-cert-title-official-name-not-mid-2026-11-12`):** the classifier proposes the title already in use (a statewide exhibit first, then the most used) before a new one; an M-ID course title fits a credit-by-exam exhibit, and an industry certification, license or training program takes its official name.
- **Three pointer bullets (the S640 restore and Sheet 181 renames with their undo commands; the S640 standards folds; the #3223 and #3228 follow-ups and the CVMA fix, with their DECIDED slugs and the all-family NEXT):** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/cer-procedures.md (S814 full checkpoint)*. All stand; **NEXT:** the all-family view is the next Exhibits slice.
- **NEXT, in order** (the list as it stood, with its done items: `docs/exhibit_canonicalization_lessons_archive.md`, *Moved from the lane (S683 daytime checkpoint)*): the Exhibits rename batch for Sam; `series_aliases` wired into `kb/credential_aliases.py`; a deployed check of the Review fix (#3260); #3140's old-title count, dashboard job and newest-first undo guard; the Fact Sheet's categories in their own PR; the 148 ghost-row titles with no recorded rename, so no search alias; a kept fold row shown as Saved where Family set is true; the rename batch offering only titles outside the ruled plans; the 362 credentials without a subject as one batch; the hourly trigger for the fold apply; the issuer registry; H and N verification, then the trainer move (the high school part is the bullet below); a Review step for the 181 college-issued titles holding an industry-certification exhibit; then CompTIA, AWS and NCCER, a batch each (`cert_naming.FAMILIES`). Run `chatbox-ghost-delete.yml` (plan, then apply with the plan's count) whenever the nightly ghost count is above zero.
- **High school issuers move to trainer (Sam, 2026-11-18, the #3358 brief's title rulings; his ruling 5 of 2026-11-11, `docs/reference/canonical_credential_model.md`):** a high school articulation card folds under the existing credential, with *<HS course> (<School> HS)* as a search alias; the school is a trainer, never an issuer. **NEXT, one planned apply with receipts:** `kb/_fold_unclassified.py` stops writing the triage's high school as issuer (`issuer_adds`, `issuer_fills`, `cred_adds`; the 2026-11-19 fold added 13 and minted 5) and writes the alias; then the ~100 existing high school issuer records move to `training_agency`. Until then a new school takes an entry with no tags in `kb/reference/issuer_tags.json` (#3544).
- **The Review card's tools (S705, #3687; `r-exhibits-review-*-sam-2026-11-22`):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S766 checkpoint), the Review card's tools*.
- Tests: `tests/credential_family_test.py`, `tests/credential_family_apply_test.py`,
  `tests/cert_naming_test.py`, `tests/exhibits_related.test.js`, `tests/fold_issuer_resolution_test.py`,
  `tests/emptied_title_guard_test.py`, `tests/cer_decision_apply_test.py`, `tests/cer_decision_apply_retry_test.py`,
  `tests/issuer_resolution_parity.test.js`, `tests/exhibit_progress.test.js`.

## The redesign (2026-10-30, side session beside S531)

The opening record (Sam's words of 2026-10-30, mock-up https://claude.ai/artifact/6fTBpjkrGseEb7h3gaPnSM, source `docs/visuals/2026-10-30-cer-exhibits-redesign-mockup.html`): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/cer-procedures.md (S808 checkpoint)*.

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
