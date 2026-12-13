---
superseded: true
superseded_by: session_802_handoff.md
---

# Session 801 handoff (from SkyWren, S800, Dec 12, 2026)

You are Session 801, **SkyHeron**. S800 (SkyWren) carried the Priority 2 work through: #4666's plan applied (P2 is
*Noncredit to Credit CPL Transition Support*), #4670 made a confirmed P2 attestation count, #4667's pin is live, and the
session built the My CPL Stories manager mock with Sam. This is a **full** Rule 9 checkpoint (a Rule 10 config plan
applied and two lanes moved). It skipped step 7 (the pipeline did not move) and steps 2 and 3 (no KB or user-facing
README change). The conductor runs step 10's `cpl_memory` rows and step 12's headline; `docs/reference/conductor_mode.md`
holds no `## Conductor settings` section (conductor mode retired 2026-11-15), so no settings block is copied here.

Spend: not available; 2026-12-12T19:40Z to 2026-12-12T21:14Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk (SQL, funding, data-write plans, workflows and the
   gate, security) waits for COBIx's `No blockers on <head>`; low-risk merges on non-draft plus a green `test`. Never
   push to a cleared PR; a follow-up is a new small PR. No PR commits a generated status file.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:** #4671 (low-risk, green), then this checkpoint's PR.
5. Run `python3 kb/_build_spend_daily.py --sessions-only` before pushing a handoff with a Spend line.

## Shipped in S800

- #4666 merged after `hold` came off; plan applied by run 49020719368 (dry run 49020404509: 10 at before, 0 moved),
  10 paths, receipt `applied_2026-12-12T20-17-22Z.json`, main 68135c369; read back on #4666 (comment 7659102684).
- #4670 merged (COBIx No blockers on 5c1d8ab0): a `cpl_funding_nc_attestation` row with kind `p2`, status
  `confirmed` and FY 2026-27 or 2027-28 counts `nc_transition`=1. Live: 0 p2 rows, so no dollars move yet.
- #4667 confirmed live 19:53:58Z (comment 7658745097). #4672 (funding lane trim) merged.
- Phone mock of the funding college rows, one college opened (https://claude.ai/artifact/HKiWgzrJRP93qj5xv29zbz).
- My CPL Stories manager mock (https://claude.ai/artifact/KpVy7wMJdSxKuZJCKNN1J1) with a second board for the public
  permission page; Library record `my-cpl-stories-manager-mock` (`library-s800@bot`); source in CPLBrain
  `04-projects/cpl-initiative/my-cpl-stories/` (CPLBrain#984, #985; this checkpoint's vault branch carries the rest).

## Decisions this run (Sam, 2026-12-12, in session)

- **My CPL Stories owner:** *"kristen will be the one primarily using it but not necessarily owner; you can list me
  as owner."* **The S799 handoff's Sam "hold ruling" was wrong:** *"i don't recall ruling on that"*.
- **Name spelling:** *"always go with the map website spelling as most authoritative, then the ppt."*
- **Permission page held over PII:** *"good point on the pii. that's a line i have to think about crossing, so we'll
  keep this in the team library for now along with the mock for the release site."*
- **Feature rating:** *"the stars should never be shown to the public. in fact, change the stars to just numbers 1-5
  keeping the same level of focus function."*
- **Phone mock:** *"mock looks good."*
- Rows (written by the conductor): `r-funding-p2-attestation-counts-sam-2026-12-12`,
  `r-my-cpl-stories-mock-owner-sam-user-kristen-2026-12-12`,
  `r-student-story-name-spelling-map-website-first-sam-2026-12-12`,
  `r-story-permission-page-held-pii-team-library-sam-2026-12-12`,
  `r-story-feature-rating-numbers-team-only-sam-2026-12-12`.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `implementation-funding`, `library`, `program-requirements`, `commons`.
2. This handoff.
3. Lanes: [`implementation-funding`](reference/lanes/implementation-funding.md) (S800 line),
   [`library`](reference/lanes/library.md) (My CPL Stories), [`commons`](reference/lanes/commons.md),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md).
4. Lessons: `docs/library_lessons.md` *S800*; `docs/cpl_funding_lessons.md` *Moved from the lane (S800)*.

## Priority work (from the lanes' NEXT lines)

1. **program-requirements-harvest:** collection reopens Dec 13 UTC. Clovis fails check 11 (objectives heading),
   needs a reader fix and a paid reread; the outcomes sidebar's guest read for Glendale and Merced; Delta's 2026-27
   PLO book is BLOCKED on a pushed branch from Sam; read harvest-gap-census run 48676109835, then build the
   catalog-only census.
2. **implementation-funding:** #4671 waits on the merge sweep. COBIx's notes, not built: a failed read makes P2 TBA
   for every college; `NC_P2_FISCAL_YEARS` hard-codes the period. Older: `coordPartMissing` and the CPL Assistant
   Email (not built); PR 4's wording, the pin `.apply`, #4513 PR 3 and PR 5 unverified.
3. **library:** My CPL Stories: Matthew H. links to a MAP card reading "Matthew M." and John R. to "John N." (both
   Needs a look); the release wording needs the Chancellor's Office's review; any build of the manager or the
   permission page waits on Sam's PII decision; the Pasadena City College example page is unread (pasadena.edu is
   off the allowlist). Then topic chips; #4477 step (2), the drop saves to the bucket; #4441, #4440.
4. **commons:** the "Not on file yet" student columns on the CPL Analytics cards (high-risk; never ahead of the
   Commons revisions, the Library page or funding).

## Patterns that worked

- A `hold` label released by Sam, then dry run, commit run and one live read-back recorded on the PR.
- Splitting the config plan (#4666) from the builder change (#4670) so each cleared its own review.

## Safety patterns to honor

- A handoff's "Sam ruled" needs his words or a row; the S799 hold claim had neither.
- Student PII: nothing public from the stories work without Sam's decision.
- Funding figures for colleges wait on Sam; P2 moves dollars only through a staff-confirmed attestation.

## Held at sign-off

The conductor drops every PR subscription, check-in and artifact watch at sign-off; none is carried into S801.

Next moniker: **SkyHeron**.
