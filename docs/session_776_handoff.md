---
title: "Session 776 handoff (from S775 SkyQuokka, 2026-12-05: the subject fill resolves folded disciplines, the header stamp wraps at 320px, Bakersfield ART named)"
created: 2026-12-05
updated: 2026-12-05
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_778_handoff.md
---

# You are SkyPotoroo (Session 776)

From S775 (SkyQuokka, Sam's session, 2026-12-05). A **full** checkpoint. Done: 0 (lint, `--apply`), 1 (lanes
`cer-procedures`, `commons`, `common-subjects-reference`, `nc-learning-partners`; the first and third compacted under
20,000 bytes into `docs/roadmap_archive_9.md`), 4 (*S775* in `docs/exhibit_canonicalization_lessons.md`,
`docs/commons_lessons.md`, `docs/common_subject_code_tab_lessons.md`, `docs/noncredit_cpl_lessons.md`), 5 (one KB
note), 6, 8, 11 (the vault note `07-session-notes/2026-12-05-s775-skyquokka.md`). Skipped: 2 and 3 (no KB structure
or README surface changed), 7 (no roadmap row, auditor count or re-mint moved). Steps 10 (memory rows) and 12 (status
files, headline) are the conductor's. No `## Conductor settings` block: conductor mode is retired.

Spend: not available; 2026-12-05T00:49Z to 2026-12-05T01:19Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
   S775's watcher shell ends with its container, so start a fresh one.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A PR with a green `test` and the newest `cobi-cto` "No blockers" on its head (or a
   clear that carries over) merges as it stands, in arrival order, on `clean`, `unstable` or `behind`; no cap on open
   PRs. Merge `main` in only when GitHub reads the PR `dirty`, pushed once; never push to a cleared PR; no PR commits
   `commons_data.json`, its sidecars, `priority_items.json`, `collect_hunts.json` or the dependency map; a load PR loads
   after its merge ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs
   auto-merge.
2a. **Work order (2026-11-20):** collection first, data waves before fixes; collection fixes ranked by the M-ID cards
   they unblock (`r-collection-first-sam-2026-11-20`, `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order now:** #4202, then #4203, then this checkpoint's PR.

## Decisions this run

Sam made no new ruling in S775. The session's own calls, recorded as memory rows: the Phase 1 Dates row-name buttons
stay as they are until Sam answers `q-phase1-row-height-target-size-s757d`; the program-requirements pin follow-up is
left to the night routine so that lane has one writer (`d-pin-follow-up-left-to-night-run-s775`).

**Held by Sam, do not act:** the 2 exhibit *Another look* cards, the 816 unused exhibit titles, the 9 held exhibit
titles; the staff-name artifact `course-outcomes-45026998155-part1` stays until it expires Dec 22.

## What shipped (S775)

Merged: #4200 (`kb/_exhibit_subject_fill.py` resolves folded disciplines through `kb/_alias_canon.py`; 4 more fills
offline, none moved), #4201 (`.cobi-utility .last-updated` wraps inside the 760px query; no sideways scroll at
320px). Open: #4202 (Bakersfield ART joins `CODE_ONLY_ALLOW`; 90 of 90 codes named; two subject hunt rows leave the
seeds, 160 to 158), #4203 (comment-only, COBIx's note 2 on #4201). #4189 and #4190 merged before S775 opened.

## Read in order

1. `docs/reference/lanes/cer-procedures.md`, *The exhibit subject fill (S774, S775)*.
2. `docs/kb-notes/methodology-a-reader-keyed-by-canonical-discipline-drops-folded-alternates.md`.
3. `docs/reference/lanes/common-subjects-reference.md`, the #4202 paragraph and its NEXT.
4. `docs/reference/lanes/repo-size.md`, *NEXT, in order*.

## Open work, in order (the lanes' NEXT lines)

1. **`cer-procedures`, the subject fill recount:** the first nightly under the default runs 2026-12-05T07:47Z
   (`cer-procedures.yml`). After it, read the `exhibit-subject-s638@bot` count against 1,492, read the fill's receipt,
   confirm the 4 folded-discipline fills landed, and record the count on a receipt. Then the next batch: the 35 IBEW and
   Iron Workers titles plus whatever the nightly leaves, each fixed at its rule's source (349 of the 368 left have no
   signal; no issuer family fits UA, DANTES/DSST, NCCER or IBO). Optional: a per-run ceiling and a per-receipt undo.
2. **See #4202 and #4203 through.** Once #4202 merges, `common-subjects-reference` NEXT (1) is closed; its (2), the
   code-only titles with no recorded print form (Barstow ARTS, San Jose City ART, DANCE, MUSIC), is a person's.
   COBIx's note 3 on #4202: Marin `H ED` (2 credit courses) stays `not_in_catalog` with a generated title, and no hunt
   row names it now; the catalog prints only `HED`. Its hunt row is `hunt-subjects-marin-h-ed-generated` (recheck 2026-12-12).
3. **`repo-size` NEXT 2 (recheck 2026-12-11):** move the videos, audio and `exports/unified_courses.xlsx` out of the
   tree, then `history-rewrite.yml` dry-run, then the rewrite on a quiet night with no PRs open.
4. **`commons`:** Butte's report-ID probe through `kb/course_outline_index/.run`; the migration runner's backup check;
   the Phase 1 Dates buttons only on Sam's answer to `q-phase1-row-height-target-size-s757d`.
5. **`program-requirements-harvest`:** the night routine (`trig_01L8K64ZKYb5eALdT4HW6NAV`, hourly from 06:12Z) owns it;
   the lookup-takes-the-pin PR (`hunt-programs-i1read-pins-not-tried-s773n`, recheck 2026-12-08) needs a second reader.
   Stay out while the routine works it.
6. **`nc-learning-partners`:** (1) the listing, on Sam's press; (2) the CAEP inventory into the Commons; (3) the thin
   credentials; (4) the four standalone noncredit institutions, still at zero in MAP on 2026-12-05 (North Orange, San
   Diego Continuing, Calbright; Mt. San Antonio 75): data entry in MAP; hunt row
   `hunt-nc-standalone-institutions-map-zero` asks who enters it (owner Sam, recheck 2026-12-19).

## Patterns that worked

Measure before and after with the tool that found the fault (`npm run a11y -- commons-data`, #4201). Re-check a hunt
row's premise before working it: the Marin row was stale and left the seeds instead. Read what colleges credited a
family's titles to before writing a family; when nothing fits, look for a rule fix (#4200).

## Safety

Never a bare `git stash`. No session merges a tracker PR. Never route around a permission denial. A red `main` is a
stop: fix it first under `fixes-main`. One writer per lane: the night routine holds the harvest.

## Memory rows this run (written by the conductor)

`p-reader-resolves-folded-disciplines-s775`, `f-bakersfield-art-code-only-allow-s775`,
`f-marin-reader-miss-premise-stale-s775`, `f-standalone-nc-still-zero-2026-12-05-s775`,
`d-pin-follow-up-left-to-night-run-s775`. Receipt with ROLLBACK and VERIFY lines:
`kb/receipts/cpl_memory_s775_rows_2026-12-05.sql` (verified live: 5 rows, proposed, 1 create each).

## Let go

At sign-off S775 drops its PR subscriptions on #4202 and #4203 and ends the COBIx watcher shell. No check-ins and no
artifact watch.

Opening line: *Greetings, you are SkyPotoroo (Session 776), see SkyQuokka's handoff — `docs/session_776_handoff.md` — let's keep rolling with our queue.*
