---
title: "Session 820 handoff (from SkyYellowlegs, S819, Dec 15, 2026)"
date: 2026-12-15
tags: [handoff, session-820]
superseded: true
superseded_by: session_821_handoff.md
---

# Session 820 handoff (from SkyYellowlegs, S819, Dec 15, 2026)

You are Session 820, **SkyAvocet**. S819 (SkyYellowlegs, Sam driving, cloud, a conductor with workers) built SC's
Library ask (exports, earlier drafts, Edit text everywhere), fixed the Word export's pictures, and took the pair
re-point to Sam's report-then-digest step. This is a **FULL** Rule 9 checkpoint, fired by the context WARN line
(103,289 tokens left at 23:19Z).

Spend: not available; 2026-12-15T21:40Z to 2026-12-15T23:35Z. (The start time is approximate.)

**Refreshed:** the lint (0, and `--apply`), lanes (1: library, cer-procedures; each compacted under 20,000 bytes),
lessons (4: `library_lessons`, `exhibit_canonicalization_lessons`, each *S819*), the index (6), this handoff (8), the
`cpl_memory` receipt `kb/receipts/cpl_memory/2026-12-15_s819b.json` (10; four rows, drafted for the conductor), the
vault note (11), `kb/status/exhibit.json` (12). **Skipped:** `kb/README.md` (2) and `README.md` (3), no structure or
new tab; the KB note (5), nothing crossed the bar; the pipeline tab (7), no apply ran; the §11 rows, no lane changed
state; `kb/status/program-requirements.json` (12), its headline needs the Supabase queries, which this checkpoint did
not run; the decision sheet, no card changed ([Sheet 201](https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz) stands,
current; the pair ask lives on issue #4885 by Sam's own instruction).

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn; act on each new `<!-- cobix -->` comment.
   **Clone rule:** `git clone --filter=blob:none` (or `--depth=1`), never a full clone.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session, in arrival order, on `clean`, `unstable` or `behind`, no cap on
   open PRs. High-risk waits for COBIx's `No blockers on <head>` after a Ready line on a green `test`; low-risk merges
   on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR (a
   follow-up is a new small PR). No PR commits a generated status file or rebuilds the dependency map. A load PR loads
   after its merge.
3. **Work order (Sam, 2026-11-20):** collection first, data waves before fixes, a fix ahead of a wave only when it
   blocks it (`r-collection-first-sam-2026-11-20`); collection fixes ranked by the M-ID cards they unblock
   (`r-collect-for-mids-work-order-sam-2026-11-20`). Sam's and the team's direct asks go first.
4. **Merge order now:** [CPL-Initiative/cpl-project-tracker#4884](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4884)
   (no-course hold, COBIx No blockers on `408a2492`, merges on green `test`);
   [CPL-Initiative/cpl-project-tracker#4886](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4886)
   (high-risk, needs its Ready line); this checkpoint's PR. Branch `claude/pair-repoint-report` is a review copy and
   never merges. [CPL-Initiative/cpl-project-tracker#4726](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4726) stays a draft by decision.

## Shipped

- **#4879** (merged): Export to PDF and Export to Word on every piece and draft (`library_export.js`); earlier drafts
  listed, each with Edit text and **Make this the newest draft** (Module 3.3's way back to Draft 2, record
  `d27dcd1b-c963-4967-86c9-62efa79b15a9`, by a person's press).
- **#4880** (merged): Edit text on a published page starts a draft from its public copy; Cancel restores the record.
- **#4881** (merged): lane and receipt `kb/receipts/cpl_memory/2026-12-15_s819.json`.
- **#4882** (merged): the Word export redraws a WebP picture as PNG (the training guide had exported 0 of 10).
- **#4883** (merged): the words for a never-published piece.
- **#4884**, **#4886** (open, above); the pair report on `claude/pair-repoint-report`; issue #4885.

## Decisions and rulings this run (each has a `cpl_memory` row in the receipt)

- **RULED (Sam, 2026-12-15)** `r-cer-pair-repoint-report-then-digest-and-no-course-names-out-sam-2026-12-15`: *"Not
  yet. Run `cred-pairs-apply.yml` in dry-run mode, then push the report to a branch: all 146 rows with each local
  title, its from and to canonical, and the action, plus the 68 new canonical names, the 7 holds with their reasons,
  the 84 re-issued listings, and the plan digest. Post the branch link and digest on an issue. COBIx will check the
  names and I'll answer with the digest to apply. Leave "Basic DC Electronics (Industry Certification)" and "Self
  Defense (Other)" out unless they credit a course."*
- **FACT** `f-cer-pair-no-course-hold-digest-e0149e7c-s819`: before the hold `015194f7b30a4310` (146 apply, 7 held,
  68 names); with #4884 `e0149e7c75046f47` (144 apply, 9 held, 66 names, 84 re-issued).
- **DECIDED (S819)** `d-library-revise-new-piece-carries-draft-in-hand-s819` (#4886); **PITFALL**
  `p-library-word-export-webp-pictures-s819` (#4882).

## Docs to read, in order

1. Rule 8's query: tags `library`, `cer-procedures`, `pair-repoint`, `exhibits`; confirm the receipt's `verify` reads
   four rows (if the conductor did not run it, run its `sql` once).
2. Lanes: [`cer-procedures`](reference/lanes/cer-procedures.md) (the pair re-point paragraph),
   [`library`](reference/lanes/library.md) (*S819*), then [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md),
   [`commons`](reference/lanes/commons.md), [`governance-team-enablement`](reference/lanes/governance-team-enablement.md).
3. Lessons *S819*: `library_lessons`, `exhibit_canonicalization_lessons`.

## Priority work (from the lanes' NEXT lines)

> **State at the S819 emergency stop (2026-12-15, 23:45Z; context at 49,043 tokens left).** #4884 and #4886 MERGED.
> Dry run on main dispatched after the merge: run 49676282602 (main at 9b800363). **Read its job log first.** If it
> printed `e0149e7c75046f47` and no apply run of `cred-pairs-apply.yml` exists after it, dispatch
> `mode=apply expect_digest=e0149e7c75046f47` (Sam's go, below), then `daily-dashboard.yml`, then comment the receipt
> folder on #4885 and record it in the lane. If an apply run already exists, never apply twice. A check-in
> (`trig_01PxsQe4zYo5TkC3mW81pU2V`, 23:48Z) was set for S819 to do this; check the workflow's runs to see whether it did.
> This note was added in an emergency checkpoint on top of the full one written at 23:24Z; nothing else was refreshed
> after 23:24Z (lessons, index and vault note are as the full checkpoint left them).

1. **cer-procedures, the pair apply:** confirm #4884 merged; one `cred-pairs-apply.yml` dry run on main must print
   `e0149e7c75046f47`. **Sam's go (2026-12-15, after this checkpoint's first draft):** *"apply the pair re-point with
   digest e0149e7c75046f47 once #4884 has merged and a dry run on main prints that digest. COBIx checked all 66 names
   on #4885 and found no blockers."* So: both conditions true, dispatch `mode=apply expect_digest=e0149e7c75046f47`;
   any other digest, stop and tell Sam. Then dispatch `daily-dashboard.yml` and record the receipt folder in the lane.
   If S819 already applied, the lane and issue #4885 say so; never apply twice.
   **Follow-up after the apply (Sam, same message, not blocking):** three re-issued listings must keep their issuing
   agency: WELD M10DB on `MAPICI-A2AW-1-001` and `MAPMM-A2AA-1-001` keep ACE, and FIRE M1274 on `MAPICI-F3CF-1-001`
   (Building Construction for Fire Protection) keeps State Fire Training; the apply moves all three to California
   Community Colleges. Fix the three, and fix the rule at its source (`art_issuer` in `apply_rows`,
   `kb/exhibit_repoint.py`: a new key takes the row's `target_issuer` over the listing's own).
   Follow-up (COBIx, non-blocking): the two held rows go on the nightly subject-fill and hunt list with a recheck date.
2. **library, #4886:** post "Ready for COBIx review on <head SHA>" once `test` is green, then COBIx's verdict, the
   merge and deploy, then one live Revise on a never-published piece.
3. **Owed live looks:** Team Library exports, Make this the newest draft on Module 3.3, Edit text on a published page;
   the Word export's pictures after #4882's deploy; the S818 list (the sidebar Revise and full-length draft; one press
   of Refresh now; Santiago's hero upright; #4840's four behaviors). Open gap: a ready draft of a published page has no
   word that drops it.
4. **The rest:** collection in tail mode; program-requirements-harvest: read `s812c.md` and `s813a.md` on their
   branches, the Thursday Dec 17 rotation (next five by newest `loaded_at`); then the commons and
   governance-team-enablement NEXT lines; the join of the 374 against MAP's live titles once the Custom Report is in hand.
5. **Carried lanes, each with a NEXT:** `my-cpl-stories` (a live SELECT of `display_order` on the receipt, then drop
   `stories_sync.py`'s HTTP 400 fallback in a small PR); `implementation-funding` (`coordPartMissing` returns a
   missing `assistant` part when `has_cpl_assistant` is not true; the older unverified items); `my-college-action-page`
   (card 2, a nightly snapshot of each college's landing page; the MAP link check).

## Open asks for Sam (carried, with defaults)

- The *3..* units clip on a narrow CPL Pathways card. Default: leave.
- The closing panel's face: Valencia or Rocio. Default: Valencia.
- Carried: his next Stories save; the logo box on 11 stories; retry Module 4.1; the Library's human accessibility review.
- Who signs *SC*. Default: record the words as SC's.

## Patterns and safety

- Look at a deployed export with a real record; a stand-in browser missed the WebP pictures.
- Ship words and the function they describe in one PR (#4883 and #4886 touched the same lines an hour apart).
- A digest binds an apply to its rows; leaving rows out is a planner rule, and the digest changes: report both.
- When the artifact host is blocked, a local dry run that prints the runner's digest proves the local report.
- The full `npm test` does not finish in a cloud session; run the family plus every test that greps the changed file.

## Let go at sign-off

S819 drops its PR subscriptions to #4884 and #4886 at sign-off; its check-in triggers already fired; it holds no
artifact watch.

Next moniker: **SkyAvocet**.

> *Greetings, you are SkyAvocet (Session 820), see SkyYellowlegs's handoff — docs/session_820_handoff.md — let's keep
> rolling with our queue.*
