---
title: "CER procedures and the simpler CER tab — lane state"
created: 2026-10-18
updated: 2026-12-17
tags: [reference, roadmap-lane, cer, exhibit-canonicalization]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# CER procedures and the simpler CER tab

**What this lane is:** the common exhibits' reference run on procedures (its tab retired in CC step 12: titles in
College Collections, rules in Exhibits' *Rules*). Sam adds a rule in plain words; the nightly run applies the rules, then the classifier
(`kb/classify_exhibits.py`, which reads the exhibit-canonicalization skill as its system prompt) settles the rest; Sam
sees only the exceptions. Sam, 2026-10-18 ~02:55Z (vault braindump
`braindump-2026-10-18-0300-cer-procedures-automate-curation`): *"I want to be able to add more procedures to have you
classify and complete common exhibit titles and elements as we go. I don't have enough time to curate the growing list
and want to further automate so curation is manageable."*

## The AI-checked stamp on May titles (ruling D13, Sam's Dec 16 Commons rulings; Grok Build, 2026-12-17)

**DECIDED (D13):** the nightly stamp (`kb/exhibit_ai_checked.py --apply`, in `scripts/daily_build.sh` after the fold
and the leftover-title decisions) marks every unstamped May-classified title at 0.9+ confidence that MAP still lists as
reviewed, under `exhibit-ai-checked-d13@bot` with `review_kind: ai_checked`; repo files only, a receipt per night under
`kb/receipts/exhibit_ai_checked/`. The Commons Exhibit pair counts each at the one partial-credit weight
(`kb/status/confidence_settings.json`, 0.75); `facts.stamped` still counts every stamp. 1,130 May titles at 0.9+ had no
stamp on 2026-12-17; 57 have left MAP, leaving the ruling's 1,073; 9 of those carry a person's saved assignment and are
not stamped (person-settled wins), so the first night stamps 1,064. **Override:** a person's same-title save takes the
stamp over; a different title re-points it through the fold's supersede lane; a cohort's row does too when it is newer than
the stamp (Sam, 2026-12-23: *"We shouldn't have a rule that only a person can save."*). A person's save and an earlier
cohort's save still stand.
**Undo:** `python3 kb/exhibit_ai_checked.py --undo` unstamps them all and writes `kb/exhibit_ai_checked_hold.json`,
which holds the nightly until a PR removes it. Tests: `tests/exhibit_ai_checked_test.py`.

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

**LOADED (#4858; supabase-migrate run 49623192403; S817): the 374 left-map keeps**, cohort `left-map-keep-s814@bot`, live SELECT 374 rows; **LIVE (#4854): the spacing flag** (`kb/_exhibit_title_spacing.py`); Pedro corrects the spellings in MAP and adds CR IDs to the Custom Report (`f-pedro-fixes-spacing-and-adds-cr-ids-to-custom-report-sam-2026-12-15`). The paragraph as it stood, with the measures, #4865 and #4870: verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/cer-procedures.md (S819 full checkpoint)*. **NEXT:** (a) the join of the 374 against MAP's live titles once the Custom Report file is in hand (not in the repo); (b) the Commons count at 0 once the nightly writes `kb/left_map_decisions.json`; (c) the spacing flag's count falls after the next data pull (do not re-send the list); #4865 and #4870 merge on their gates.

**APPLIED (2026-12-15, S819 on Sam's go; never apply it again): the pair re-point** (`kb/cred_rename_out/2026-12-15-pairs/`, digest `e0149e7c75046f47`; the runner `cred-pairs-apply.yml` stays for the next batch). The paragraph as it stood at S822, with S820's four fixes and S821's retire-at-source (#4931), verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/cer-procedures.md (S823 checkpoint)*. **NEXT:** (1) the subject carry at the source: a re-point that creates a twin carries the title's saved common subject (a `kb_curation` write, Rule 10). (2) The three new canonical titles' own records (the WELD M10DB pair and Building Construction for Fire Protection) still read California Community Colleges as issuer; default: leave until Sam says. (3) The two held rows' hunt row rechecks 2026-12-23; the nightly subject-fill still owes them. (4) Rule 2's 4 other keeps wait until `exhibit_repoint.Index.key_of` maps every key to itself.

**LOADED (#5351, S870):** the FTECH 304 title (`kb/cer_decisions_out/2026-12-23-2`), live 2 rows. **NEXT:** (2) #3524 and #3522 in a plain session. (3) Read the first nightly's receipt and the leftover count once Sam's first decisions land.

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
- **Five bullets (the credential family field, the S647 moves to `cer_v2_redesign_lessons`, the #3223 and #3228 fixes, the Review side panel, the S642 classifier ruling):** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/cer-procedures.md (S817 full checkpoint, five bullets)*. All stand.
- **Three pointer bullets (the S640 restore and Sheet 181 renames with their undo commands; the S640 standards folds; the #3223 and #3228 follow-ups and the CVMA fix, with their DECIDED slugs and the all-family NEXT):** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/cer-procedures.md (S814 full checkpoint)*. All stand; **NEXT:** the all-family view is the next Exhibits slice.
- **NEXT, in order** (the list as it stood, with its done items: `docs/exhibit_canonicalization_lessons_archive.md`, *Moved from the lane (S683 daytime checkpoint)*): the Exhibits rename batch for Sam; `series_aliases` wired into `kb/credential_aliases.py`; a deployed check of the Review fix (#3260); #3140's old-title count, dashboard job and newest-first undo guard; the Fact Sheet's categories in their own PR; the 148 ghost-row titles with no recorded rename, so no search alias; a kept fold row shown as Saved where Family set is true; the rename batch offering only titles outside the ruled plans; the 362 credentials without a subject as one batch; the hourly trigger for the fold apply; the issuer registry; H and N verification, then the trainer move (the high school part is the bullet below); a Review step for the 181 college-issued titles holding an industry-certification exhibit; then CompTIA, AWS and NCCER, a batch each (`cert_naming.FAMILIES`). Run `chatbox-ghost-delete.yml` (plan, then apply with the plan's count) whenever the nightly ghost count is above zero.
- **High school issuers move to trainer (Sam, 2026-11-18, the #3358 brief's title rulings; his ruling 5 of 2026-11-11, `docs/reference/canonical_credential_model.md`):** a high school articulation card folds under the existing credential, with *<HS course> (<School> HS)* as a search alias; the school is a trainer, never an issuer. **NEXT, one planned apply with receipts:** `kb/_fold_unclassified.py` stops writing the triage's high school as issuer (`issuer_adds`, `issuer_fills`, `cred_adds`; the 2026-11-19 fold added 13 and minted 5) and writes the alias; then the ~100 existing high school issuer records move to `training_agency`. Until then a new school takes an entry with no tags in `kb/reference/issuer_tags.json` (#3544).
- **Four merged titles fixed, the fold rule not yet (S823, Sam: *"Fix the three titles"*, 2026-12-16).** The 2026-12-05 merges left one school labeling a whole merged credential. Guarded UPDATEs of `kb_curation.issuing_agency_override` on rows the team account saved 2026-07-08 (receipts in [#4955](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4955)): Emergency Medical Technician (Fontana Adult School) and Emergency Medical Responder (Fontana High School) to National Registry of Emergency Medical Technicians; Engine Diagnosis and Repair (Local High School) to National Institute for Automotive Service Excellence (ASE); Culinary Arts 1 (Garden Grove High School) to California Community Colleges. Cohorts `cred-emt-issuer-s823@bot` and `cred-merged-issuer-s823@bot`; receipts `kb/receipts/kb_curation_emt_issuer_2026-12-16_s823.json` and `kb/receipts/kb_curation_merged_issuer_2026-12-16_s823.json`. Not changed: Emergency Medical Technician's training agency still reads Fontana High School. **Finding:** of 81 folded titles, 36 carried an issuer override and 4 were school-like; the fold rule "additive" keeps a target's own override when a wider title merges in. **NEXT:** fix that at the source (the fold keeps a school override only as a trainer), then recheck the 36.
- **The industry credential list (S823).** [#4953](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4953), merged: "Inc" with or without its period is one issuer; four duplicate pairs merge (`issuer_key_merges.json` 235 to 239; a local rebuild gave 7,491 rows from 7,495; main builds the catalog file). [#4950](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4950), open: the nightly credential catalog sync's peer-articulations check follows a renamed title through `kb/credential_aliases.py` (issue #4232, 12 nights red); a PR that reads rename maps itself fails `tests/credential_title_resolver_single_source_test.py`. [#4956](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4956), open: `credential-link-check.yml` checks issuer links nightly on a runner (02:51 UTC, 1,500 of 4,777 URLs a night, never yet run there), the harvest restarted as step 10 of the scheduled queue session every night, eight Dec 9 hunt rows rechecked. **NEXT:** after #4950 merges, confirm the next nightly sync is green; read the first link-check run; COBIx's follow-up on #4956: the ask to allow academy.openai.com and academy.claude.com needs a hunt row so the Credentials card's *needs you* count shows it.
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

**Sam's Dec 10 *Another look* rulings (#4598, merged 2026-12-11) and the Sheet 161 lessons:** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/cer-procedures.md (S815 checkpoint, second block)*.
