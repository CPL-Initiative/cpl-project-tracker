---
title: "Session 879 handoff (from Sky 878)"
created: 2026-12-25
updated: 2026-12-25
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_881_handoff.md
---

# Session 879 handoff (from Sky 878, 2026-12-25 UTC)

You are Sky 879, a max-effort session. **Your round is College Collections.** This was a light checkpoint. Skipped: the Pipeline tab, `kb/README.md`,
`README.md`, a new KB note, a new lessons section and the whole-harvest measure (no re-mint, no data load, no tab change).

Spend: not available; 2026-12-25T04:51Z to 2026-12-25T15:50Z.

## Standing block
1. Start the COBIx watcher in the background: `bash scripts/cobix_watch.sh [state dir]`. Clone with `git clone --filter=blob:none` (or `--depth=1`).
2. **Merges are the workflow's.** Low-risk: not a draft and `test` green. High-risk or labeled `cobix-review`: also the newest `cobi-cto` "No blockers" on
   the head. Never push to a cleared PR, never commit a generated status file, and merge `main` in only on a real conflict.
3. Collection comes first, and its fixes rank by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`). Sam put College Collections first for this session.
4. **Rule 9a is new (#5471): any number of compacts is fine while you stay grounded and efficient.** After each one, re-read the rules, the vault's
   `wiki/concepts/shared-memory.md`, this file, the Commons lane, the last 3 days of `sam_rulings.md` and COBIx's comments. Then tell Sam in one
   line. Post one line on #3358 at the start, at each compact and at the end.
5. **Merge order now:** only this handoff's #5472. It also carries the letters and sign-in notes from #5475, closed because both rebuilt the docs index.

## Read, in order
1. [`plans/college_collections_brief.md`](plans/college_collections_brief.md): COBIx's brief, word for word. It is the whole job, with its PR order and checks.
2. The approved mock, linked in the brief. If the sandbox cannot open it, ask COBIx on the plan PR for a copy before you build to it.
3. [`commons_views_retirement_plan`](reference/commons_views_retirement_plan.md) and the [Commons lane](reference/lanes/commons.md).

## Sam's words
- *"let's get ready for a new session on 5.6 max effort"*, handing over the brief.
- On the mock, relayed by COBIx: *"looks wonderful"*; the view is named **College Collections (CC)**.
- *"I'm ok with 8 compactions as long as you can stay grounded and efficient enough to keep going, I'm all for it."*
- *"i want fast, thorough, thoughtful, strategic, and unrelenting problem solving and clarifying efforts and will bring whatever resources are
  needed to enable such work..."*
- *"yes build the short version in CPLBrain, and courses fine"*: both done.

## Next, in order
1. **Plan mode first.** Post `docs/plans/college_collections_plan.md` in a draft PR labeled `cobix-review`: the PR order, the job descriptor's shape,
   where a misfile ruling saves, and what you would simplify. Start once COBIx comments, or after 15 minutes with no blocker.
2. **PR 1, the stylesheet id fix and its test.** The canonical lists and the Courses list both use the id `ccl-css`. Not yet checked here; the brief
   gives the lines and how COBIx reproduced it.
3. **PR 2, the link map,** then the rest of the brief's order. Every CC PR carries `cobix-review` and says *CC step N*.
4. **Courses 120 to 124, asked of Sam 2026-12-25;** *courses fine* accepts all five. The table is in
   [`session_878_handoff`](session_878_handoff.md). Record them in `kb/reference/misfile_rulings.json` with a `cpl_memory` row, then ask 125 to 130.
   The brief's step 14 may move where these rulings are saved.
5. **After 19:30Z Dec 25, read back:** Sierra's course list should no longer show the codes on CCC000520534 and CCC000585241. After a build that has
   #5463, Marin SPCH 155 is in COMM M10AZ, COMM 155 in RTV M1001, Reedley AS 4 in AGAS M1139, and no course is lost.
6. #5403 (My College public layer) failed once, on Dec 24, with an HTTP 500. The next run is about 19:40Z Dec 25; a pass closes the issue.
7. The memory sweep: 22 lane files still lack *This is the one note for this workstream*. The smallest are `sierra-false-absences`, `discipline-crosslist`
   and `eacr-exhibit-cr-adoption`. Old text goes to `roadmap_archive_12.md`.
8. `bot/test-durations` waits for COBIx to open its PR (asked on #5439). The 878 handoff's item 6 lists what was found and not done.

## Asked of Sam, no rush
- Was the CEO email in the letters tab sent, and when? It is still a draft with no date.
- A live sign-in test: ask for a code, type a wrong one, see that the box stays.

## What shipped
- #5471, when a session keeps going, and the context meter's fix · #5474, every session reads the shared memory page first · CPLBrain #1107, that page.
- #5473, courses 115 to 119 · #5448 and #5463, five held courses rechecked and Marin's announcing course back · #5449 and #5472, four workstreams
  down to one note each.

## Patterns and safety
- `cpl_memory_log.action` takes only create, update, verify, stale, supersede or delete. Another word rolls back the memory row with it.
- There is no lock file, so `npm ci` fails. For one JS test, install jsdom 29.1.1 in the scratchpad and set `NODE_PATH`.
- To merge a vault PR, read its comments and reviews first in a separate step; the merge guard requires it.
- Sam's rows win. Live writes need a named ruling and Sam's go. The private vault's contents never go in this public repository.

## Let go
The watches on #5471, #5472, #5473, #5474, #5475 and CPLBrain #1107, and the 20:15Z check (item 5 above holds it). Friction issues: none filed.
