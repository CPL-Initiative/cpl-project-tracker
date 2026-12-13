# Session 803 handoff (from SkyPhalarope, S802, Dec 13, 2026)

You are Session 803, **SkyAvocet**. S802 (SkyPhalarope, Sam driving, cloud) took Sam's answers on Open Asks Sheet
201, put the Library's long-document split and the fifteen Team Library fixes live, gave the Commons a Settled and
parked section, put 37 My CPL Stories live and built the story manager v2, and found why `main` went red. This is a
**full** Rule 9 checkpoint (lanes moved, two NEEDS SAM markers retired, a seed applied). It skipped step 7 (the
pipeline did not move) and steps 2 and 3 (no KB or user-facing README change), and step 12's Supabase reads (the
program-requirements headline and harvest row; this checkpoint's writer had no Supabase), so
`kb/status/program-requirements.json` stands as S801 left it; `kb/status/course.json` is refreshed. The conductor
writes step 10's `cpl_memory` rows. Conductor mode is retired (2026-11-15), so no `## Conductor settings` block.
This PR, #4685, is the combined S801 and S802 checkpoint.

Spend: not available; 2026-12-12T23:30Z to 2026-12-13T01:45Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:** #4694 (`fixes-main`, the pin fix; awaiting the merge workflow's freshen) → #4693 (stories v2,
   COBIx No blockers on fda41e64, ready) → #4685 (this checkpoint).
5. Run `python3 kb/_build_spend_daily.py --sessions-only` before pushing a handoff with a Spend line.

## Shipped in S802

- **Sheet 201** (https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz; vault CPLBrain#991 merged), both cards answered.
- **Library:** #4686 (the Team Library fixes), #4687 (Seen by All Colleges, `template_use`; migration applied, read
  live), #4688 (the long-document split on Sierra's read; `withContents`). Both Edge Functions deployed from `main`.
- **Commons:** #4689, Settled and parked; `stuck` 34 to 5 active; `loaded_since_count` (Cuyamaca).
- **My CPL Stories:** #4691, the seed's `.apply`: 37 stories live (count read 00:39Z). #4693 built, waiting.
- **Red `main`:** #4694 opened; cause below.

## Decisions Sam made (in session)

- Sheet 201 card 1, funding rewording: *"leave"*; the text colleges read stays as is.
- Sheet 201 card 2, Library item 13: *"split"*; built in #4688.
- The Commons norm: lightning rounds show only what awaits him (his words verbatim in #4689's body).
- The story manager v2 asks, the 118-college filter (*"include the noncredit campuses noce and sdcce, so 118
  colleges"*), full width, keyword search; *"the college logos are on the map cpl landing pages"*. Verbatim in
  [`my-cpl-stories`](reference/lanes/my-cpl-stories.md).

## Memory rows (the conductor writes them)

`sam-sheet-201-funding-text-leave-2026-12-12` · `sam-sheet-201-library-split-long-verbatim-2026-12-12` ·
`r-commons-settled-parked-norm-sam-2026-12-12` · `r-story-manager-v2-asks-sam-2026-12-13` ·
`r-story-college-filter-118-sam-2026-12-13` · `pitfall-ci-pin-code-derived-dependency-map-2026-12-13` ·
`fact-story-deck-over-drive-connector-limit-2026-12-13`.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `my-cpl-stories`, `library`, `commons`, `sierra`, `program-requirements`.
2. This handoff.
3. Lanes: [`my-cpl-stories`](reference/lanes/my-cpl-stories.md), [`library`](reference/lanes/library.md),
   [`commons`](reference/lanes/commons.md), [`sierra-false-absences`](reference/lanes/sierra-false-absences.md),
   [`implementation-funding`](reference/lanes/implementation-funding.md),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md).
4. Lessons: `docs/library_lessons.md` and `docs/ci_merge_lessons.md`, *S802*. Note:
   `docs/kb-notes/methodology-a-data-pin-must-exclude-files-derived-from-code.md`.

## Priority work (from the lanes' NEXT lines)

1. **Red `main`:** #4694 merges (excludes `kb/dependency_map.json` from `scripts/pin_status_data.sh`). If its `test`
   is still red, read the newest run on its head; staleness is the workflow's freshen, never a re-run of failed jobs.
2. **my-cpl-stories:** #4693 merges; read `photos` and `show_logo` live on `cpl_stories` once migration
   `2026-12-13_s802_cpl_stories_photos_logo` applies; tell Sam to drop the deck into *Add photos from the deck*. Then
   the college logos from the MAP CPL landing pages (the fetch was refused in S802) and photos for the five with none.
3. **sierra-false-absences:** the cpl-chat smoke fails 7v ("COCI" in a follow-up) twice now (runs 48368410611,
   49045048248): find where record text carries "COCI" into the follow-up context.
4. **library:** topic chips (a shared table, governance entry first); #4477 step (2), the drop saves to the bucket;
   #4441, #4440; the S745 sketch records.
5. **program-requirements-harvest:** Clovis's objectives reader (BLOCKED from the sandbox,
   `b-clovis-objectives-heading-unseen-s801`); the 68 El Camino and Grossmont pages not read.
6. **commons:** the five stuck colleges' outlines; the "Not on file yet" student columns (high-risk, never ahead of
   the Commons revisions, the Library page or funding).
7. **implementation-funding:** COBIx's non-blocking follow-up to #4682 (`.catch` on `runBlocks().then(finish)`).

## Open asks for Sam

None; Sheet 201's two cards are answered and their markers retired.

## Patterns that worked

- UI and schema as separate PRs: the high-risk review never held the UI.
- A large deck read in the browser when a connector caps the size.
- Reproduce a red check both ways locally before calling the fix.

## Safety patterns to honor

- A pin or cache keyed on the committer must exclude code-derived files.
- Student PII stays held in the stories work; funding text colleges see changes only on Sam's word.
- A host on the environment's allowlist can still be refused by the session's check: record it, never route around it.

## Held at sign-off

The conductor's ledger names no PR subscription, check-in or artifact watch held into sign-off; any it holds is
dropped in the sign-off turn. None is carried into S803.

Next moniker: **SkyAvocet**.
