---
title: "Session 777 handoff (from S776 SkyPotoroo, 2026-12-05: Exhibits production note 1 of 3 applied, 557 title changes; main red until #4211)"
created: 2026-12-05
updated: 2026-12-05
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
---

# You are SkyNumbat (Session 777)

From S776 (SkyPotoroo, Sam's session, 2026-12-05). A **full** checkpoint. Done: 0 (lint, `--apply`), 1 (lane
`cer-procedures`, compacted to under 20,000 bytes into `docs/roadmap_archive_9.md`), 4 (*S776* in
`docs/exhibit_canonicalization_lessons.md`, one older section moved to its archive), 5 (one KB note), 6, 8, 11 (vault
note `07-session-notes/2026-12-05-s776-exhibits-production-note1.md`), 12 (`kb/status/exhibit.json`). Skipped: 2 and 3
(no KB structure or README surface changed), 7 (no roadmap row or auditor count moved; the title apply is a rename, not
a re-mint). Step 10 (memory rows) and step 12's headline are the conductor's. No `## Conductor settings` block.

Spend: not available; 2026-12-05T01:58Z to 2026-12-05T04:30Z.

(The start is S775's checkpoint merge; S776 recorded no start time of its own.)

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A PR with a green `test` and the newest `cobi-cto` "No blockers" on its head (or a
   clear that carries over) merges as it stands, in arrival order, on `clean`, `unstable` or `behind`; no cap on open
   PRs. Merge `main` in only when GitHub reads the PR `dirty`, pushed once; never push to a cleared PR; no PR commits a
   generated status file or the dependency map; a load PR loads after its merge
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs auto-merge.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order now:** #4211 (`fixes-main`), #4210, then this checkpoint's PR.

## Decisions this run

- **Sam, Dec 4, 5:03 PM PT (COBIx's relay):** the Exhibits production filing's 557 common title changes, applied.
- **Sam, Dec 4, 8:12 PM PT (COBIx's relay):** the held entry *ASE Bundle — A6 or T6 + L3* becomes exactly *ASE Bundle:
  A6 or T6 + L3*, not folded into his Nov 17 saved *ASE Certificate Bundles: A6 or T6 + L3*.
- Session calls (memory rows): `d-exhibit-held-cards-via-cer-assignment-s776`, `d-automotive-issuer-left-s776`,
  `d-tests-read-titles-through-moves-s776`.

## What shipped (S776)

Merged: #4205 (`scripts/supabase_migrate.py`: a backup whose UPDATE rows all stand unchanged rolls back), #4206 (the
ruled plan `kb/cred_rename_plans/2026-12-04_exhibit_common_titles.json`; apply run 47472089763 landed 6611823f, receipt
`kb/cred_rename_out/2026-12-05/`: 555 applied, 1 held, G0032 done by its Review card; 1 of 519 `kb_curation` moves took a
409), #4208 (4 held Review-card titles as `unified_title_assignment` rows, `exhibits-production-s776@bot`; run
47474724886; live 4/4). Open: #4210 (receipt `verified_live`, COBIx No blockers), #4211 (tests only, COBIx No blockers on
`cb1a626d0c64bae24cd72bc45bc73ce1c90767a0`).

## Read in order

1. `docs/reference/lanes/cer-procedures.md`, *Exhibits production filing, note 1 of 3 (S776)*.
2. `docs/kb-notes/methodology-a-bulk-rename-breaks-tests-that-pin-titles.md`.
3. `docs/exhibit_canonicalization_lessons.md`, *S776*.

## Open work, in order

1. **#4211 (`fixes-main`), red `main` blocks new load PRs.** COBIx cleared head `cb1a626d`. If it is still a draft once
   `test` passes, mark it ready and post "Ready for COBIx review on cb1a626d0c64bae24cd72bc45bc73ce1c90767a0"; the
   workflow merges it.
1b. **COBIx's two non-blocking notes on #4211, one small later PR:** (a) in `tests/exhibit_common_titles_plan_test.py`,
   check that the Review-card `pending` allowance is empty once the CER run has folded the 4 held-card assignments;
   (b) the applied-on-main block's drift tolerances (under 10% drifted, at least 90% unchanged; 43 of 983 today) will
   fail as nightlies touch more groups: retire that live block once the 2026-12-05 receipt ages out.
2. **#4210:** the workflow merges it; nothing to do.
3. **After the 2026-12-05T07:47Z CER run:** confirm the 4 held-card assignments folded and the next dashboard shows
   MAPICI-AAPF-1-001, MAPMM-HW&E-1-001 and MAPCXH-IAMI-1-001 under final titles. Then the subject-fill recount
   (`cer-procedures` NEXT): `exhibit-subject-s638@bot` against 1,492, recorded on a receipt. A check scheduled into S776
   fires at 08:20Z (`trig_01VUYxrc98tDbDKBGwN9RbmC`): take it over.
4. **The ASE plan (Sam's Dec 4 8:12 PM PT ruling).** The one blocker is the overlay's `unified_title_override` (live is
   not new, and not a family) in `kb/ruled_renames.overlay`. New plan
   `kb/cred_rename_plans/2026-12-05_ase_bundle_a6_t6_l3.json` with an entry field naming the one stored value it
   overrules (`"overrules": {"unified_title_override": "ASE Certificate Bundles: A6 or T6 + L3"}`), honored by
   `overlay()` only on that exact value; plus a rule that an earlier plan's entry whose old title a later plan names
   reports done (*superseded by <plan_id>*), so the exhibit plan holds zero. No exhibit carries the Nov 17 title (0 in
   `exhibit_side_by_side`); MAPCXI-ACAO-1-001 and MAPICI-ACAO-1-001 still read the dash title. Leave siblings alone;
   update the "none held" tests (the lane line is already corrected). Dry run in the PR body, apply by
   `cred-rename-apply.yml` `only_plan` after merge, then `daily-dashboard.yml`.
5. **Note 2 of 3, common subjects.** COBIx's full spec is in S776's chat; the CSV
   `20261204-exhibits-common-subject-assignments.csv` was not uploaded: ask Sam to upload it. Write `subj_override` and
   `subj_source` on `_CREDENTIAL_REVIEW::<final title>` for 250 delta rows (155 Sam, 90 Exhibits 60+, 5 Exhibits 90+),
   never "existing" (list mismatches); skip ` | ` keys; hold six multi-group titles (Blueprint Reading 1, Emergency
   Medical Technician, Engineering Design Graphics, Residential Electrician Journeyman Certificate, Microsoft Excel 1,
   Microsoft Word 1); Sam's 97 overwrites as guarded updates with before-images; skip a person-saved row newer than
   Dec 4 5:03 PM PT. Loader modeled on `kb/_exhibit_subject_fill.py` (runner, preview default, live read, receipt
   before write, one cohort, `--undo`); CSV to `kb/reference/exhibits_production_2026-12-04/common_subjects.csv`.
6. **Note 3 of 3, CIP.** CSV on branch `claude/exhibits-note3-cip` (00a0b8134,
   `kb/reference/exhibits_production_2026-12-04/cip_top.csv`, 2,648 rows, 19 "Exhibits 80+"); no PR yet. New stored
   `cip_override` and `cip_source` on `_CREDENTIAL_REVIEW::<final title>`, a loader like the subject fill writing only
   the 19 rows; `listCip` in `exhibits.js` reads `cip_override` first, then the derived sector (no gate, no filter);
   report, never apply, the 11 existing-value differences (G0451, G1043, G1044, G1046, G1047, G1206, G1208, G2312,
   G1905, G1924, G1925); never write TOP. A new write surface: map it in `kb/governance_surface_map.json` (Rule 10 a3).
7. **Sam's call to surface:** *Automotive Maintenance & Light Repair*'s issuer. Both saves are map@rccd.edu's, not
   Sam's (live read S776): Santiago HS on the old key at 2026-07-08 21:43:03Z, Summit HS on the new key at 21:43:15Z.
   The later save shows (Summit). Ask which school is meant.
8. **Other lanes, unchanged since S775:** `repo-size` NEXT 2 (recheck 2026-12-11); `commons` (Butte's report-ID probe);
   `program-requirements-harvest` is the night routine's; `nc-learning-partners` NEXT (1) to (4); `common-subjects-reference` NEXT (2), the code-only titles with no recorded
   print form (Barstow ARTS, San Jose City ART, DANCE, MUSIC), waits on a person.

## Patterns that worked

A ruled CSV becomes one plan and one apply, with a dry run that names what it holds. Held cards take an assignment
row, not a rename. A test reads a title through the moves instead of pinning a new string.

## Safety

A red `main` is a stop: no load PR before #4211 merges. Run the whole suites against a large apply's after-state; CI's
lints job stops at its first red step. Never a bare `git stash`. No session merges a tracker PR. A person's save wins.

## Let go

At sign-off S776 drops its PR subscriptions on #4210 and #4211, the 08:20Z check (`trig_01VUYxrc98tDbDKBGwN9RbmC`,
take it over) and the COBIx watcher (task b4t3n75xv). No artifact watch.

Opening line: *Greetings, you are SkyNumbat (Session 777), see SkyPotoroo's handoff — `docs/session_777_handoff.md` — let's keep rolling with our queue.*

**EMERGENCY CHECKPOINT ADDENDUM (S776, after this handoff was written).** Context ran out. #4211 (fixes-main) has a
second commit b4d6e8ce8: CI found three more tests hidden behind the first red step. The cert-link builder had lost 32
links to the renames; it is fixed at the source (kb/_build_exhibit_cert_links.py reads titles through
credential_aliases) and kb/exhibit_cert_links.json is regenerated (278 links, none lost). Two returned titles are now
acknowledged in kb/returned_titles_acknowledged.json, and kb/credential_title_moves.json is rebuilt.
credential_catalog_widening_test and credential_title_resolver_test are updated. CI has NOT run on that head, and the
full shard 4 Python list was not finished locally. **S777 item 1:** watch #4211's CI on b4d6e8ce8, fix any further
hidden red the same way, and post the Ready line once `test` passes. Not refreshed: INDEX, To-Do feed, lessons. The
S776 KB note should gain: "fix the generator (a hand table keyed by title), not only the test." The vault note is
merged (CPLBrain #916). Let go: the #4211 and #4212 subscriptions and the check-in trig_01AdyX8HRgv36rtgXm1Ufgog. S777
takes over the 08:20Z post-CER check (trig_01VUYxrc98tDbDKBGwN9RbmC).
