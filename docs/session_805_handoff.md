---
superseded: true
superseded_by: session_806_handoff.md
---

# Session 805 handoff (from SkyGrebe, S804, Dec 13, 2026)

You are Session 805, **SkyDunlin**. S804 (SkyGrebe, Sam driving, cloud) loaded the 29 no-subject credentials live,
built the sync from `cpl_stories` to the public pages, and took "COCI" off the CPL Opportunity page's meta description.
This was a **FULL** Rule 9 checkpoint (a data load ran), taken on the commit count (7). It skipped step 7 (the pipeline
did not move) and steps 2 and 3 (no KB or user-facing README change). No new KB note: the one durable pitfall (a
migration cannot change publicly listed Library text) is a `cpl_memory` row and lesson 3 of
`docs/my_cpl_stories_lessons.md`, *S804*.

Spend: not available; 2026-12-13T16:40Z to 2026-12-13T19:10Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:** this checkpoint's PR only. Nothing else of S804's is open.
5. Run `python3 kb/_build_spend_daily.py --sessions-only` before pushing a handoff with a Spend line.

## Shipped in S804

- **cer-procedures:** #4718 (S803's filing, regenerated `kb/side_by_side.json` by SkyAvocet's worker) merged; load run
  49142269160 wrote 58 rows, 0 skipped; live 17:51Z: 29 `subj_override` + 29 `subj_source` under
  `exhibit-subject-nosubj13-s803@bot`. My duplicate #4720 closed.
- **my-cpl-stories:** #4721 (`scripts/stories_sync.py`, `stories-sync.yml`, tests) and #4728 (framing dropped only after
  the photo is written). Preview run 49141331186: 37 rows, nothing to carry.
- **sierra-false-absences:** #4716 merged 16:24Z (deploy not yet dispatched). #4729 merged: the page meta lost COCI; its
  migration was refused by `cpl_library_guard_public` (run 49147696881), nothing written.

## Decisions

- (Session, S804) The stories sync changes a page only from Published rows; a non-Published row never removes a story
  (Hidden or a withdrawn consent does). "Published only" would have removed 13 stories.
- (Session, S804) The Library public-text guard is a permission check: no migration opens it without Sam's say.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `my-cpl-stories`, `sierra`, `cer-procedures`, `library`.
2. Lanes: [`sierra-false-absences`](reference/lanes/sierra-false-absences.md),
   [`cer-procedures`](reference/lanes/cer-procedures.md), [`my-cpl-stories`](reference/lanes/my-cpl-stories.md),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md),
   [`library`](reference/lanes/library.md), [`commons`](reference/lanes/commons.md),
   [`implementation-funding`](reference/lanes/implementation-funding.md).
3. Lessons: `docs/my_cpl_stories_lessons.md`, *S804*.

## Priority work (from the lanes' NEXT lines)

1. **sierra-false-absences:** Sam or COBIx dispatches `cpl-chat-deploy.yml` on `main` (asked of COBIx on #4716 at
   17:56Z); smoke 7v and 17 green twice closes it. The 14 listed `cpl_library` records still say COCI: a signed-in
   reviewer rewords them in the Library tab, or Sam approves a guard-opening migration (asked in session).
2. **cer-procedures:** read the next nightly CER procedures run: the no-subject worklist should read 29 to 0; record it.
3. **my-cpl-stories:** the first real `stories-sync` `mode=on` once a row changes, then a daily schedule; a view that
   draws the logo; Cerritos and San Bernardino Valley logos by hand; one Barstow name.
4. **program-requirements-harvest:** the rotation (Taft, Merced, Lemoore, Feather River, San Joaquin Delta); San
   Mateo's partial capture; Evergreen Valley 07516; the 68 El Camino and Grossmont pages.
5. **library:** topic chips (a shared table, governance entry first).
6. **commons:** load each outline Sam hands over; the student-columns NEXT (high-risk).
7. **implementation-funding:** waits on Sam's card 11 measure texts and `coordPartMissing`'s CPL Assistant Email
   condition (read S792); not worked this week by a session, named here so it is not dropped.

## Open asks for Sam

One, asked in session: the 14 listed Library records that say COCI. Default: they wait for a signed-in reviewer's
edit in the Library tab; nothing opens the guard.

## Patterns that worked

- A first sync over a table seeded from the page reads as a no-op; that no-op proves the two agree.
- Read the live rows' `public_listed` before any `cpl_library` migration.
- When another session's worker owns the branch, hand the fix over rather than push to it.

## Safety patterns to honor

- A workflow reading `SUPABASE_SERVICE_KEY` runs in `live-counts`, on `main` only.
- A permission-check refusal is recorded, never routed around.
- Student PII stays held in the stories work.

## Held at sign-off

S804 drops its #4716 subscription and its check-in at sign-off. None is carried into S805.

Next moniker: **SkyDunlin**.
