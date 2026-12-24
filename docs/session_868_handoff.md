---
title: "Session 868 handoff (written by Sky 867)"
tags: [handoff, session]
superseded: true
superseded_by: session_872_handoff.md
---

# Session 868 handoff (from Sky 867, 2026-12-23)

You are Sky 868. This was a FULL checkpoint, run at the c1 WARN line. Not moved, so not touched: the Pipeline tab,
`kb/README`, the root README, the Roadmap rows. No KB note was added. It ended
at the EMERGENCY line. **Not refreshed:** `workplan-annual-goals.md` stays 247 bytes over its 20,000-byte budget
(retire the Sheet 75 paragraph into its lessons doc), and `cer-procedures.md` is edited on #5351's branch only (it is
over budget by 147 bytes before that edit).

Spend: not available; 2026-12-23T14:55Z to 2026-12-23T16:48Z.

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh [state dir]`; act on each new
   `<!-- cobix -->` comment. Clone with `git clone --filter=blob:none` (or `--depth=1`), never in full.
2. **Merges are the workflow's.** Low-risk: not a draft and `test` green. High-risk or labeled `cobix-review`: also the
   newest `cobi-cto` "No blockers" on the head. Never push to a cleared PR; merge `main` in only when GitHub reads it
   `dirty`; commit no generated status file and no dependency map; a load PR loads after its merge.
3. Collection comes first, and its fixes rank by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order:** this checkpoint (branch `claude/eloquent-goodall-bd3hww`, with the rulings on items 105 to 109),
   then #5351 once COBIx answers.

## Sam's rulings, 2026-12-23 (do not re-ask)
- **High confidence is enough:** *"We shouldn't have a rule that only a person can save. It we've already put it
  through and it's high confidence, it should be good to go. Confer with Cobix on this"*
  (`r-no-person-only-save-rule-sam-2026-12-23`; it extends `r-confidence-not-person-settled-sam-2026-11-23`).
- **Misfiled courses:** items 100 to 104 (*"Y all"*, 7:37 AM PT) and 105 to 109 (*"Y all"*, in session). 109 of 130.
- **Exhibit titles:** drop "(Industry Certification)" from all six Another look cards (*"3 y"*).
- **The Apprenticeship Sprint card keeps 10,000.** Do not change it.
- **Requested Library rows wait for the person's Make the draft;** no session drafts them, and Module 3.1's draft stays.
- **Vault pull requests:** merge the 47 single notes, then the first group of 12 (*"4 y"*).
- **Santiago Canyon:** *"ok will see"*. The question is with him; a person sends it.

## First job: retire `#unified-courses` (Sam's go, 2026-12-23, 8:52 AM PT; not started)

Sam pasted the full instructions into S867 at its emergency line, so S867 only recorded the go
(`r-commons-retirement-wave-3-item-10-go-sam-2026-12-23`). **Sam pastes his message again with the opening line; it
governs.** A summary, not his words, because the privacy plugin refused the command that carried them whole:
- Carry out item 10 of `docs/reference/commons_views_retirement_plan.md`, with steps 3 and 4 of
  `docs/courses_retirement_handoff.md`. Keep the Courses card in `#coci-lookup` until item 15. Two PRs are fine.
- PR 1, the ways in: SkyView's three links, Quick Start's routing and its focus hand-off to COCI Lookup, the sign-in
  tooltips in `statewide_interactive.js`, and any triage tag still missing from the List's `JOB_FILTERS`.
- PR 2, the delete: a redirect from the old address to `#coci-lookup/courses`, then the tab, its pane and hidden nav
  button in both HTMLs, and its tab-only tests and accessibility routes. Rewrite a test that guards a kept page.
- **Correction in his message:** keep `unified_courses_index.js` and `unified_courses_details.js`
  (`#commons/lists/courses` reads both), and the members, aligned, member_desc and data files.
- A later PR stops generating the standalone and suggestions files, once nothing else is shown to read them.
- Say whether the hidden `cobi_nav` row stays or gets a guarded delete with a receipt.

Its one generator edit meets the privacy plugin's refusal (*Safety patterns* below). If it refuses, stop and ask Sam.

## Next, in order
1. **#5351, a newer approved row beats the AI-checked stamp (draft, with COBIx).** Four questions are on the PR: is
   "newer than the stamp" the right test, does a row need a confidence floor, should an earlier bot cohort's save give
   way, and where else a machine's mark counts as a person's. Work his answers into the PR, mark it ready, and post the
   Ready line once `test` passes. After the merge, dispatch `cer-decision-apply.yml` with
   `plan_dir=kb/cer_decisions_out/2026-12-23-2`, `dry-run` then `commit` (2 rows, cohort
   `exhibits-ftech-304-s867@bot`), and record one live SELECT. That finishes FTECH 304.
2. **Misfiled courses with Sam:** items 110 to 130 five at a time (`misfile_held.json` order), each with every
   college's course, the move, a secondary, and COBIx's read where it differs. Then the re-mint under Rule 7's playbook,
   after adding CNMH, DSPN and UAS Technology to `kb/reference/mq_disciplines.json`.
3. **Thirteen old vault pull requests wait on Sam** (`hunt-queue-vault-25-multi-file-prs-for-sam-s867`, recheck
   Dec 30). The suggestion with him: check the ten project ones one by one and close the three setup ones.
4. **Check the five exhibit titles after tonight's fold** (California Water, College Algebra, Communications in
   Criminal Justice, Dairy Management, Diesel Engine Principles) on the Exhibits tab.
5. **Not before 00:00Z Dec 24 (night runs):** City College of San Francisco's fresh index and new-only reread, then
   Golden West's reread, with the loader's `--dry` first.
6. **The lanes' own NEXT lines:** [`common-subjects-reference`](reference/lanes/common-subjects-reference.md) (item 2) ·
   [`cer-procedures`](reference/lanes/cer-procedures.md) (item 1) ·
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md): Thursday's rotation at 06:12Z
   Dec 25 · [`library`](reference/lanes/library.md): COBIx's scoring of the 185 unreviewed credentials ·
   [`nc-learning-partners`](reference/lanes/nc-learning-partners.md): the CAEP inventory names the partners ·
   [`repo-size`](reference/lanes/repo-size.md): the Noncredit Summit film needs a SharePoint copy from Sam ·
   [`commons`](reference/lanes/commons.md): retirement wave 3 item 10 (the first job above) ·
   [`workplan-annual-goals`](reference/lanes/workplan-annual-goals.md): its NEXT list; the card's 10,000 is settled.

## What shipped
- **#5348:** the student totals load keeps up to 25 rows with a blank student id, each counted as one student, in place
  of refusing the day. Veteran Sprint's basic-training row reads 15 of 112 colleges, live. Dec 20 to 22 stay unfilled.
- **#5349:** Sam's morning rulings and the documents Sky 866 owed. **#5350:** the live read of the exhibit titles
  (run 51379504372, 10 rows).
- **The vault:** 47 single notes merged, #147 and #765 closed as already landed; then #133, #326, #797, #830, #866,
  #879, #889 and #891 merged as they stood, and #834, #835, #836 and #853 combined in #1093.

## What worked
- Before loosening a guard, measure what it would move. With no date check, 61 CLEP titles would have gone back to
  July's names.
- A vault merge passes the merge-read guard only when the comments were read in an earlier command that spells out
  `repos/O/R/issues/N/comments` in full (no variables), at most 3 minutes before.

## Safety patterns to honor
- COBI and sessions send no email; drafts only.
- The privacy plugin refuses a shell command that touches or names the dashboard generator, because the file holds a
  contact email. Respect a refusal; do not reword a command to get past it.
- `kb/_fold_unclassified.py` with no flag still rewrites the day's report; restore it before committing.

## Watches
The COBIx watcher is dropped at sign-off. No PR subscription, check-in or artifact watch remains.

## Next session
Sky 868.
