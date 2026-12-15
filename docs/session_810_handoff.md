---
title: "Session 810 handoff (from SkyCurlew, S809, Dec 14, 2026)"
date: 2026-12-14
tags: [handoff, session-810]
superseded: true
superseded_by: session_813_handoff.md
---

# Session 810 handoff (from SkyCurlew, S809, Dec 14, 2026)

You are Session 810, **SkyGodwit**. S809 (SkyCurlew, Sam driving, cloud, conductor with workers) fixed a red `main`,
gave the Team Library a *Last edited* sort, gave the story manager one story order, set the Commons programs tail aside
again, and opened the no-names PR for every public page. This is a **full** Rule 9 checkpoint. Skipped: steps 2 and 3
(no KB structure or README-listed surface changed), 5 (no KB note; the learnings are in three lessons docs), 7 (the
pipeline did not move) and 12's status files: #4805 edits every `kb/status/*.json`, so this checkpoint leaves them to
avoid a conflict, and the conductor stamps `kb/status/program-requirements.json` after #4805 merges. The conductor writes
the `cpl_memory` rows from `kb/receipts/cpl_memory/2026-12-14_s809.json`. The vault session note (step 11) is the
conductor's; the documents worker could not reach `CPLBrain`.

Spend: not available; 2026-12-14T20:28Z to 2026-12-14T22:20Z.

(The start is S809's first PR, #4800; the session's own start was not recorded.)

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:** (a) #4805 (high-risk: one migration; waits on COBIx's No blockers on its head `be80a1b3`);
   (b) #4792 (COBIx No blockers carried to `70b59c29`, but it reads `dirty`: merge `main` in once, push, let the
   workflow merge it); then this checkpoint's PR. #4726 stays a draft by decision.

## Conductor settings

Copied from [`conductor_mode`](reference/conductor_mode.md), *Settings (Sam, 2026-11-11)*; they apply when the session
runs as a conductor. Conductor model Fable 5.2 with COBIx; ultracode on; the conductor at medium effort; workers on
Opus 5.5; a worker that writes shared data or changes an apply runs at high effort; a review uses at most 9 agents;
cost limits $40 per college per run for program-requirements extraction and a separate $40 per college for SLOs, PLOs
and objectives, per run, never a pot. Paid runs go through the conductor.

## Shipped in S809

- **#4800 (merged, `fixes-main`):** `main`'s JS tests, red since `098cd50f`, are green (tests read the live Catalog
  and their own held title, since the 103 loaded rulings emptied the committed held list).
- **#4801 (merged):** the Team Library list's *Last edited* column; its first press sorts newest first (`firstDir: -1`).
- **#4802 (merged, migration):** `cpl_stories.display_order` and the manager's **Order** view; `stories_sync.py` sorts
  by it. Applied by supabase-migrate run 49398282531 (receipt status 201).
- **#4804 (merged):** `TAIL_SET_ASIDE = true`; the programs target is met at 18,029, the programs job leaves the list,
  and `hunt-commons-tail-rule-off-six-checks-s803n` is dropped (totals 195, programs 83).
- **#4805 (open, high-risk):** no person's name on a public page (governance lane, *Status*).

## Decisions (S809)

- **Sam, 2026-12-14:** *"make it so I can sort for most recent (by date last edited) items in the list"* (#4801).
- **Sam:** *"on the story manager, add a place i can set the order the stories appear in the various views"* (#4802).
  **DECIDED (session):** one shared order for every view.
- **Sam:** *"Public pages must not show people's names in internal notes or attributions. Role contacts ... and My CPL
  Story student names stay."* **Sam, same day:** a name in a rebuilt file never stops the Commons rebuild or Refresh
  everything; the rebuild scrubs and logs. **DECIDED (session):** `our_process.js` names *the project lead* and *the
  account administrator*, titles Sam has not confirmed.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `library`, `my-cpl-stories`, `commons`, `governance`, `program-requirements-harvest`.
2. Lanes: [`governance-team-enablement`](reference/lanes/governance-team-enablement.md) (top of *Status*),
   [`commons`](reference/lanes/commons.md) (*S809*), [`my-cpl-stories`](reference/lanes/my-cpl-stories.md) (*S809*),
   [`library`](reference/lanes/library.md) (*S809*), [`cer-procedures`](reference/lanes/cer-procedures.md).
3. Lessons: `docs/governance_lessons.md`, `docs/my_cpl_stories_lessons.md`, `docs/library_lessons.md` (each *S809*).

## Priority work (from the lanes' NEXT lines)

1. **governance / commons:** #4805 through COBIx; after it merges, read the first `commons-data-main.yml` run's
   `::notice` lines and confirm the migration's live counts on its receipt. Then the leftovers: Sierra's `cpl-chat`
   deploy (COBIx's), `item_updates` id 53 (three staff named), `reviewed_by` emails in
   `kb/discipline_canonical_subj4.json`, two reference notes citing *supplied by Sam*.
2. **my-cpl-stories:** a live SELECT of `display_order` on the migration receipt; a small PR removing
   `stories_sync.py`'s HTTP 400 fallback (COBIx's note on #4802); #4792's `main` merge; read the hourly sync runs.
3. **cer-procedures:** the 11 alias rows as a follow-up add-only file; the nightly no-subject count (29 to 0); the
   pair apply's runner path (`d-cer-pair-apply-needs-runner-path-s807`).
4. **library:** `npm run a11y` on the COBI Library view, including the versions table's *Open Version 2* link at about
   9px at 1440px; Sam retries Module 4.1, then record the long-piece template; the human accessibility review.
5. **program-requirements-harvest:** the `outline_source` hunt rows; the Thursday Dec 17 rotation (next five by newest
   `loaded_at`); LBCC's 10 that answer 404; no college outreach without Sam's OK.
6. **sierra-false-absences:** `cpl-chat-deploy.yml` on `main` for #4716 and #4757 waits on Sam or COBIx.

## Open asks for Sam

Record each story's permission in the manager (all 37 read *Not recorded*); learn from Chaffey whether Valencia
consented; retry Module 4.1; confirm or change the two role titles on Our Process.

## Patterns that worked

- A red `main` fixed first, by tests that read the live content rather than a committed count.
- A switch flipped back (#4804) with every dependent test reading `compute` and also loading a copy where the switch
  would matter, so both paths stay checked.

## Safety patterns to honor

- An unattended rebuild rewrites and logs; only PR CI stops on a finding.
- A fallback written for a migration that has not applied comes out once it applies.
- A checkpoint never edits a file an open high-risk PR edits (this one left `kb/status/` to #4805).

## Held at sign-off

The brief named no PR subscription, check-in or artifact watch; the conductor drops any it holds at sign-off and
names it in the closing message. None is carried into S810.

Next moniker: **SkyGodwit**.

> *Greetings, you are SkyGodwit (Session 810), see SkyCurlew's handoff — `docs/session_810_handoff.md` — let's keep
> rolling with our queue.*

## Late addendum (S809, emergency context checkpoint, 22:16Z)

The S809 conductor wrote this at the context EMERGENCY line. Nothing beyond it was refreshed after the checkpoint above.
- **#4805 (names), high-risk:** COBIx: "No blockers" on 73c8b840. Two fixes were pushed after that review: 6893a88a (pages_allowlist DYNAMIC entry for commons-data-main.yml's `$staged` restage) and 6701d720 (`grant select ... to service_role` on the two backup tables; `supabase_table_grants_test` failed without it). Both change the PR's own diff, so COBIx's verdict does not carry over. **NEXT:** when `test` is green on the head, post "Ready for COBIx review on <head SHA>" once.
- **COBIx's non-blocking follow-ups on #4805**, for a small follow-up PR after it merges:
  1. The part B rollback sets `item_updates.edited_at = null`. Restore it from the runner's backup table instead.
  2. `--scrub` re-serializes JSON with the default separators. Keep the source file's separators.
  3. Sierra's change goes out on the normal cpl-chat-deploy path. COBIx does not deploy.
- **Subscriptions:** this session dropped all of them at sign-off. #4805 waits on SkyGodwit.
