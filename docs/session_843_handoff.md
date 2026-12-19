---
title: Session 843 handoff (from SkyPetrel, S842)
date: 2026-12-19
tags: [handoff, commons, canonical-lists, remint, misfile]
superseded: true
superseded_by: session_844_handoff.md
---

# Session 843 handoff (from SkyPetrel, S842)

You are **SkyKittiwake (Session 843)**. This was a **light checkpoint** at about 110,000 tokens left in c1, taken
while Sam stepped away (back about 9:30 AM PT, Dec 19). Skipped: the pipeline tab (nothing applied), kb/README, the
root README, the decision sheet rebuild (no new card; the one open question is in chat, below), and `kb/status/program-requirements.json` (the harvest did not move this run; refresh it at the next checkpoint). `kb/status/subjects.json` is refreshed.

## Standing block
1. Restart the COBIx watcher: `bash scripts/cobix_watch.sh` in the background; act on each new `<!-- cobix -->` comment.
1a. Clone `cpl-project-tracker` with `git clone --filter=blob:none` (or `--depth=1`), never a full clone.
2. Merge rules (Sam, 2026-12-03): a PR merges on a green `test` and, when high-risk, the newest `cobi-cto`
   "No blockers" on its head; the COBIx merge workflow merges, sessions do not. No PR commits a generated status file.
2a. Work order: collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`); collection serves
   the M-IDs (`r-collect-for-mids-work-order-sam-2026-11-20`).
3. Merge order: #5131 (Subjects tab look), #5132 (misfile re-mint dry run and the mint guard), this checkpoint.

Spend: not available; 2026-12-19T13:05Z to 2026-12-19T15:55Z.

## What S842 did
- #5128 (merged): the Commons lane names the Canonical Lists view.
- #5130 (merged): every Canonical Lists column hides and resizes to any width; Proposed title hidden on Subjects.
- #5131 (open, low-risk): Sam's approved mock on the live view (gradient, 14 equal tabs with counts, light-blue
  header), plain words on every tab, and the Subjects side panel (drafted description, PLOs and skills for 182
  subjects in `kb/reference/subject_synthesized_drafts.json`; CIP sector and code before TOP; Common courses as
  C-IDs, CCNs and M-IDs; Basis last). Mock: https://claude.ai/artifact/Rrn3J2NPYvqX3vfXw6V7CA (current).
- CPLBrain #1067 (merged): braindump, "curated means reviewed, not one by one".
- **The misfile finding.** Sam: "wow! something went wrong in our remint procedures!" The May 20 first mint keyed
  M-IDs by a modal local code; the June 12 fold read the code by its statewide majority meaning (DA, Dance at one
  college, made Advanced Tap Dance `DENT M1009`). Sweep of 14,960 corroborated M-IDs:
  `kb/remint_dryrun/s842_misfile_sweep.json`, 538 flags, 172 strong.
- #5132 (open, low-risk): `kb/_misfile_remint_dryrun.py` plans the 172 (144 moves; 26 held on split-code targets,
  Kinesiology 21, Agricultural Production 3, Foreign Languages 2; 2 held on Sam's own rows, ELEC M9019 and M9020).
  The pile mint leaves a flagged M-ID's courses out of every vote. Report `kb/remint_dryrun/s842_misfile_report.md`.

## Decisions Sam made this run (typed, in session)
- A reviewed batch is curated; the status stays "Curated", no per-item label.
- No Detail line, no Confidence line, no SLOs on the Subjects side panel; drafted description, PLOs and skills on
  every canonical tab, wording not yet exact.
- CIP sector and code before TOP; Common courses counts C-IDs, CCNs and M-IDs; Basis names the MQ and what went in.
- "Check every course", then "Build the fix and the renumbering plan".

## Queue (start here; from the lane NEXT lines)
1. **Sam's open question (asked S842, not yet answered):** build the apply for the 144 planned moves? If yes, follow
   `docs/coursecontrolnumber_remint.md`: fresh kb_curation read, receipt with alias map registered in
   `kb/alias_chain.py` ALIAS_MAPS in the same commit as the re-keyed identity files (reuse `kb/_eths_remint.py`
   `apply_plan`), `kb/_post_apply_chain.py`, the Supabase re-key, a rollback, one live SELECT on the receipt. High-risk
   PR. Then the split-code picks for the 26 (Sam's), the 366 weaker flags as a review list, and a sweep of the
   singleton (letter-suffix) M-IDs, which this one did not cover (`common-subjects-reference`).
2. `commons`: #5131 merges; drafted descriptions, PLOs and skills for the other thirteen tabs; then the next list.
3. `program-requirements-harvest`: Glendale's full guest read (Dec 20 UTC), Coalinga (Dec 21); Victor Valley recheck
   Dec 21.
4. `library`: Sam confirms the published Module 4.1, then record it as the long-piece template (#5126 waits on COBIx).
5. `common-subjects-reference`: confirm `kb/reference/subject_filings_owed.json`'s three rows read settled.
6. `governance-team-enablement`: #4557 and #4558, the lints rebalance.
7. `implementation-funding`: the Priority 2 drill-in on the public funding page in Light and Dark.
8. `my-cpl-stories`: a look at Santiago's hero upright on the funding page.
9. `common-cr-reference`: its lane carries no dated NEXT; read it before picking it up.

## Patterns that worked
- Show Sam a mock before porting; he approved it in one look.
- A model-read sweep split in eight parts, then a spot check of ten flags against their member courses.

## Safety
- Nothing in #5132 moves an id. A move is a re-mint (Rule 7): the playbook is mandatory.
- Sam's own rows hold; a person's save wins.

No PR subscriptions, check-ins or watches held by S842.
