---
title: "Session 821 handoff (from SkyAvocet, S820, Dec 16, 2026)"
date: 2026-12-16
tags: [handoff, session-821]
---

# Session 821 handoff (from SkyAvocet, S820, Dec 16, 2026)

You are Session 821, **SkyPhalarope**. S820 (SkyAvocet, Sam driving, cloud, one session) turned `main` green twice
after the pair re-point applied, set three listings' issuing agency back, and carried nine saved common subjects to
the re-point's new titles. This is a **FULL** Rule 9 checkpoint, the second of the session, fired by the context WARN line
(109,125 tokens left at 05:26Z); the first ran at 04:00Z on the commit count.

Spend: not available; 2026-12-16T00:05Z to 2026-12-16T05:45Z. (The start time is approximate.)

**Refreshed:** the lint (0, and `--apply`), the lane (1: `cer-procedures`, the pair paragraph rewritten as current
truth, the old one verbatim in `roadmap_archive_10`), lessons (4: `exhibit_canonicalization_lessons`, *S820*), the
index (6), this handoff (8), `cpl_memory` (10: five rows written and verified live, receipt
`kb/receipts/cpl_memory/2026-12-16_s820.json`), the vault note (11), `kb/status/exhibit.json` and
`kb/status/program-requirements.json` with today's headline pair and harvest row (12). **Skipped:** `kb/README.md` (2)
and `README.md` (3), no structure or tab changed; the KB note (5), the learnings sit in the lessons doc; the pipeline
tab (7), no M-ID re-mint ran; the §11 rows, no lane changed state; the decision sheet, no card changed
([Sheet 201](https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz) stands, current).

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn; act on each new `<!-- cobix -->` comment.
   **Clone rule:** `git clone --filter=blob:none` (or `--depth=1`), never a full clone.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session, in arrival order, on `clean`, `unstable` or `behind`, no cap on
   open PRs. High-risk waits for COBIx's `No blockers on <head>` after a Ready line on a green `test`; low-risk merges
   on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR (a
   follow-up is a new small PR). No PR commits a generated status file or rebuilds the dependency map. A load PR loads
   after its merge. A red `main` stops every merge until a PR labeled `fixes-main` turns it green.
3. **Work order (Sam, 2026-11-20):** collection first, data waves before fixes, a fix ahead of a wave only when it
   blocks it (`r-collection-first-sam-2026-11-20`); collection fixes ranked by the M-ID cards they unblock
   (`r-collect-for-mids-work-order-sam-2026-11-20`). Sam's and the team's direct asks go first.
4. **Merge order now** (read at 05:27Z). **`main` is red**: the gap census first counted second COCI listings (18)
   on Dec 16, after #4894, and five checks expect no duplicate count.
   - [CPL-Initiative/cpl-project-tracker#4904](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4904)
     (`fixes-main`, S820, branch `claude/fixes-main-offered-words-s820`): a draft until `test` is green, then mark it
     ready (`gh api -X POST repos/CPL-Initiative/cpl-project-tracker/pulls/4904/ccr/ready_for_review`). Low-risk.
     If its lints still fail on `commons_data_status_build_test` (14), read the note under Priority work 1.
   - [CPL-Initiative/cpl-project-tracker#4899](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4899), the
     446 staged records (S819's, a draft, COBIx cleared `02f37341`): waits on #4904.
   - [CPL-Initiative/cpl-project-tracker#4893](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4893), the
     content re-mint dry run: a parked draft with questions for Sam and COBIx; no apply.
   - This checkpoint's PR. #4726 stays a draft by decision.
   **One writer per branch:** S819 (SkyYellowlegs) writes #4899 and #4893. Read them and report; never push to them.
   **Merged and live this run:** #4887, #4891, #4894 (count labels), #4889 (Taft: live SELECT 56 rows, 236 outcomes,
   Art History at 5; on the receipt through #4902), #4892 (the 46 inventory-only programs: live SELECT 46 rows at 11
   colleges, 33 public), #4900, #4901.

## Shipped

- **#4890** (merged, `fixes-main`): the five canonical titles the pair re-point emptied are retired
  (`kb/credentials_retired.json`, a ledger line each in `kb/unclassified_fold/retires.json`,
  `kb/credential_title_moves.json` rebuilt); the help-desk crosswalk ruling recurated to *IT Support Fundamentals 1
  (Industry Certification)*; `tests/pages_size_guard.test.js` reads only files that exist under the CI data pin.
- **#4897** (merged, `fixes-main`, test-only): the plan test credits exhibits that left MAP; the crosswalk test
  compares spellings with spaces collapsed. `main` green at 03:29Z.
- **#4898** (merged; COBIx No blockers on `cdeebf97`): a cert-based twin keeps its listing's issuing agency; three
  listings set back; `pair_undo.json` updated to match.
- **#4900** (merged): the receipt for 18 `kb_curation` rows, live since 03:53Z, cohort `pair-subject-carry-s820@bot`.
- **#4904** (open, `fixes-main`): the Programs card's method sentence names both flagged counts (not in catalog and
  duplicate in COCI), and five checks count the duplicates.
- **Taft 234 against 236, answered:** 236 staged; 2 Art History (31290) outcomes are already on its row, so 234 are
  new. Nothing was dropped. The live SELECT after the load read 236 (S819, 04:44Z).

## Decisions and rulings this run (each has a `cpl_memory` row)

- **Sam, 2026-12-16 (opening message):** *"The pair re-point is already applied (receipt
  kb/cred_rename_out/2026-12-15-pairs); never apply it again."* Row
  `m-cer-pair-repoint-applied-digest-e0149e7c-2026-12-15` (verified by Sam).
- **Sam, 2026-12-16 (note):** open one PR that fixes main's failing checks, label it `fixes-main`, mark it non-draft
  once `test` is green; find the missing 2 Taft outcomes or say why they were dropped. Done (#4890, #4897; row
  `f-taft-plo-236-staged-234-added-art-history-s820`).
- **DECIDED (S820, yours to revise)** `d-cer-pair-twin-carries-saved-common-subject-s820`: the nine subjects Sam saved
  follow their exhibits to the new titles. Undo: `delete from public.kb_curation where reviewer_email =
  'pair-subject-carry-s820@bot';`
- **PITFALL** `p-cer-apply-that-empties-a-title-must-retire-it-s820`; **FACT**
  `f-cer-pair-three-listings-keep-issuer-s820`.

## Docs to read, in order

1. Rule 8's query: tags `cer-procedures`, `pair-repoint`, `exhibits`, `program-requirements`.
2. Lanes: [`cer-procedures`](reference/lanes/cer-procedures.md) (the *APPLIED* paragraph and its NEXT), then
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md),
   [`library`](reference/lanes/library.md), [`commons`](reference/lanes/commons.md),
   [`governance-team-enablement`](reference/lanes/governance-team-enablement.md).
3. Lessons *S820*: `exhibit_canonicalization_lessons`.

## Priority work (from the lanes' NEXT lines)

1. **Turn `main` green:** see #4904 through. One open point: `python3 kb/_build_commons_data_status.py --check`
   reads the committed `kb/status/commons_data.json` as stale in a cloud session even right after main rebuilds it
   (measured at `4cc5f8da`: a local build writes *Sam* in two strings where main's build writes *ruling*, and nothing
   else differs but `written_at`). If CI is red on that check too, find the step in main's rebuild that rewrites the
   name and make the check use it; if CI is green, it is a local difference and needs a line in `troubleshooting`.
   Then #4899 and the S819 follow-ups.
2. **cer-procedures, the source fix:** in `apply_rows` (`kb/exhibit_repoint.py`), a re-point that empties a canonical
   retires it with its ledger line, and one that creates a twin carries the title's saved common subject. Then
   COBIx's note on #4884: the two held rows join the nightly subject-fill and hunt list with a recheck date.
3. **library:** the owed live looks from the S819 handoff (Team Library exports, Make this the newest draft on Module
   3.3, Edit text on a published page, the Word export's pictures after #4882's deploy, one live Revise on a
   never-published piece after #4886's deploy, the S818 list). Open gap: a ready draft of a published page has no word
   that drops it.
4. **program-requirements-harvest:** read `s812c.md` and `s813a.md` on their branches; the Thursday Dec 17 rotation
   (next five by newest `loaded_at`); the Canyons and Taft outline hand-overs recheck on Dec 22. Headline today:
   20,282 active programs, 15,804 complete, 118 colleges.
5. **Carried lanes, each with a NEXT:** `commons`, `governance-team-enablement`, `my-cpl-stories` (a live SELECT of
   `display_order`, then drop `stories_sync.py`'s HTTP 400 fallback), `implementation-funding` (`coordPartMissing`),
   `my-college-action-page` (card 2; the MAP link check); the join of the 374 against MAP's live titles once the
   Custom Report is in hand.

## Open asks for Sam (each with its default; none blocks work)

- The three new canonical titles from the pair re-point (the WELD M10DB pair and Building Construction for Fire
  Protection) still read California Community Colleges on their own records; your note named the listings. Default:
  leave them.
- The nine carried common subjects. Default: they stay.
- Carried from S819: the *3..* units clip on a narrow CPL Pathways card (leave); the closing panel's face (Valencia);
  his next Stories save; the logo box on 11 stories; retry Module 4.1; the Library's human accessibility review; who
  signs *SC* (record the words as SC's).

## Patterns and safety

- After any apply, run every test that reads a file it wrote; a lint shard stops at its first failing step.
- When a census or a load writes a field for the first time, run every test that reads that status file: five
  checks went red when `duplicate_in_coci` first appeared.
- A retire is three files together; a person's save keyed by a title needs carrying when the title changes.
- The SQL guard refuses a write whose text holds a banned word even inside a function name; write the statement
  without it, never route around a denial.
- Never apply the pair re-point again; its undo file is `kb/cred_rename_out/2026-12-15-pairs/pair_undo.json`.
- The full `npm test` does not finish in a cloud session; run the family plus every test that greps the changed file.

## Let go at sign-off

S820 holds a PR subscription to #4904 and one check-in (`trig_01LpXbRenpnGBf2ok3tTzShp`, 05:10Z, fired); it drops
them at sign-off and holds no artifact watch. While Sam keeps the session open it sees #4904 through.

Next moniker: **SkyPhalarope**.

> *Greetings, you are SkyPhalarope (Session 821), see SkyAvocet's handoff — docs/session_821_handoff.md — let's keep
> rolling with our queue.*
