---
title: "Session 809 handoff (from SkyAvocet, S808, Dec 14, 2026)"
date: 2026-12-14
tags: [handoff, session-809]
superseded: true
superseded_by: session_811_handoff.md
---

# Session 809 handoff (from SkyAvocet, S808, Dec 14, 2026)

You are Session 809, **SkyCurlew**. S808 (SkyAvocet, Sam driving, cloud, conductor with workers) finished the first
round of new-only outline rereads, fixed the Library's contents list for long pieces, took the first story off the
public pages through the sync and put the sync on the hour, and loaded Sam's 103 held exhibit-title rulings. This is a
**full** Rule 9 checkpoint, written at Rule 9a's WARN (about 110k tokens left at 18:20Z). Skipped: steps 2 and 3 (no KB
structure or README-listed surface changed), 5 (no KB note; the learnings are in four lessons docs) and 7 (the pipeline
did not move). The conductor writes the `cpl_memory` rows from `kb/receipts/cpl_memory/2026-12-14_s808.json` and
stamps `kb/status/program-requirements.json`'s headline.

Spend: not available; 2026-12-14T15:25Z to 2026-12-14T18:45Z.

(The start is S808's first PR, #4781; the session's own start was not recorded.)

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:** (a) #4796 (`fixes-main`: the story-count tests read `stories.json`; **check `main` first**);
   (b) #4792 (the closing panel's face; COBIx No blockers, waits on a green `main`); (c) #4795 (F1 to F6, a draft with
   COBIx No blockers on `6871fec1`: mark it ready); (d) #4788 (COBIx's backfill of Sam's Dec 4 to 14 rulings, docs
   only); then this checkpoint's PR. #4726 stays a draft by decision.

## Conductor settings

Copied from [`conductor_mode`](reference/conductor_mode.md), *Settings (Sam, 2026-11-11)*; they apply when the session
runs as a conductor. Conductor model Fable 5.2 with COBIx; ultracode on; the conductor at medium effort; workers on
Opus 5.5; a worker that writes shared data or changes an apply runs at high effort; a review uses at most 9 agents;
cost limits $40 per college per run for program-requirements extraction and a separate $40 per college for SLOs, PLOs
and objectives, per run, never a pot. Paid runs go through the conductor.

## Shipped in S808

- **Outlines, new-only rereads, all live:** Allan Hancock #4781 (123 of 125 rows, 61 SLO, 62 objective), Cuesta #4782
  (4 rows), City College of San Francisco #4783 (BIO 32L, SC 11L), Long Beach City College #4785 (`HSET` to `GEDHSET`
  route alias) and #4787 (16 of 17 rows, GED/HSET 600 to 635).
- **Library:** #4786 and #4789 (a long piece's contents list is its h2s, two columns, no numbers, built by COBI;
  `#heading` links pass both gates); `library-revise-draft` deployed (cpl-chat-deploy run 49336327274).
- **My CPL Stories:** #4790 (Save filled, top and bottom, autosave); sync `mode=on` run 49348244677 removed Valencia
  (Hidden pending consent), Pages run 49349123556; #4793 (hourly sync, merged 18:22Z).
- **Exhibits:** #4794 (Sam's 103 held-title rulings, add-only, merged 18:21Z; applied by supabase-migrate run 49359269163 at 18:22Z; live
  SELECT ~18:30Z: 103 rows, on the receipt).

## Decisions (S808)

- **Sam, 2026-12-14:** every long piece's contents list is main headings only, two columns, no numbers, regular weight;
  *"every long piece would be good. I want to use this as a template once it looks good."*
- **Sam:** *"Use Rocio's story for any the had valencia's previously"*; Valencia stays Hidden until Chaffey's consent is
  known; *"we have most permissions; just haven't recorded them on here yet."*
- **Sam:** the 103 held titles, 97 kept at 8:35 AM PT, six one at a time 9:36 to 9:39 AM PT.
- **Default, asked of COBIx on #4791:** the 11 alias rows load in a follow-up add-only file after #4794 applies.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `library`, `my-cpl-stories`, `cer-procedures`, `collection`, `commons`.
2. Lanes: [`my-cpl-stories`](reference/lanes/my-cpl-stories.md), [`library`](reference/lanes/library.md) (*S808*),
   [`cer-procedures`](reference/lanes/cer-procedures.md) (*The 103 held exhibit titles*),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md),
   [`commons`](reference/lanes/commons.md), [`sierra-false-absences`](reference/lanes/sierra-false-absences.md).
3. Lessons: `docs/my_cpl_stories_lessons.md` and `docs/library_lessons.md` (*S808*).

## Priority work (from the lanes' NEXT lines)

1. **Red main:** #4796 first.
2. **cer-procedures:** the 11 alias
   rows (COBIx's answer on #4791); mark #4795 ready. Read the nightly no-subject count (29 to 0). The pair apply still
   needs its runner path (`d-cer-pair-apply-needs-runner-path-s807`).
3. **my-cpl-stories:** #4792 through the queue; read the first hourly sync runs (a photo that keeps failing would commit
   every hour).
4. **library:** Sam retries Module 4.1, then record it as the long-piece template; `npm run a11y` on the COBI Library
   view; the human accessibility review (five-point checklist, Certified label).
5. **program-requirements-harvest:** the `outline_source` hunt rows; LBCC's 10 courses that answer 404
   (`hunt-courses-lbcc-404-pages`); no college outreach without Sam's OK.
6. **commons:** the next scheduled census run should push on its own.
7. **sierra-false-absences:** `cpl-chat-deploy.yml` on `main` for #4716 and #4757 waits on Sam or COBIx.

## Open asks for Sam

Record each story's permission in the manager (all 37 read *Not recorded*); learn from Chaffey whether Valencia
consented; retry Module 4.1 and confirm the contents list.

## Patterns that worked

- One worker per college reread, each with its own load PR and receipt, merged as each went green.
- A route alias for a host's own subject spelling, tried after a 404, beat a per-course fix.
- A fix measured against the human's own rulings (#4795: 40 settle, 0 mis-settle).

## Safety patterns to honor

- A test of curated content reads the content's file, never a count or a position (#4796).
- An hourly job must not refetch unchanged inputs (#4793's `photo_synced`).
- A load's live SELECT goes on its receipt after the apply; "merged" is not "done".

## Held at sign-off

The conductor drops every PR subscription, check-in and artifact watch at sign-off; it names any it held in the closing
message. None is carried into S809.

Next moniker: **SkyCurlew**.

> *Greetings, you are SkyCurlew (Session 809), see SkyAvocet's handoff — `docs/session_809_handoff.md` — let's keep
> rolling with our queue.*
