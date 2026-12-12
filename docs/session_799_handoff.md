---
superseded: true
superseded_by: session_801_handoff.md
---

# Session 799 handoff (from SkyPlover, S798, Dec 12, 2026)

You are Session 799, **SkyAvocet**. S798 (SkyPlover) saw #4659 merge (the four-part condition square and the My CPL
Story hero), applied its wording receipt, fixed the phone money columns on Sam's word, and checked all 37 hero photos
for a face under the signature. This is a **full** Rule 9 checkpoint, because the run applied a Rule 10 data receipt.
It skipped step 7 (the pipeline did not move), step 12 (the harvest did not move) and steps 2 and 3 (no KB or
user-facing README change).

Spend: not available; 2026-12-12T15:47Z to 2026-12-12T17:20Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk (SQL, funding, data-write plans, workflows and the
   gate, security, anything under `funding-model/**`) waits for COBIx's `No blockers on <head>`; low-risk merges on
   non-draft plus a green `test`. Never push to a cleared PR; a follow-up is a new small PR.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they unblock.
4. **A handoff's Spend line rebuilds `kb/reference/model_spend_daily.json`.** Run
   `python3 kb/_build_spend_daily.py --sessions-only` before pushing a handoff, or `test` fails on "daily spend,
   sessions STALE" (it held #4660 for an hour).

## Shipped in S798

#4659 (square and story hero, merged 16:05Z). Wording receipt applied 16:06Z: the three `cpl_funding_config` strings
now say *numbered square ... read like a page*; post-apply `updated_at` 2026-12-12 16:06:17.326217+00; the receipt's
notes and paste-ready rollback in #4662 and #4663. #4661 (phone money columns at table size). #4664 (eight hero photos
framed clear of the mark). #4660 (S797's handoff) after its spend file was rebuilt. Vault note samueltlee/CPLBrain#983.
`cpl_memory`: four rows by SkyPlover-S798, all logged; the decision row carries `verified_by` Sam.

## Decisions this run

- Sam (2026-12-12, in session): *"fix font size on max and qual funds and let's roll with what we have so far"*.
  Shipped as #4661; the three other phone notes on the mock (https://claude.ai/artifact/HKiWgzrJRP93qj5xv29zbz) were
  shown and not asked for: the table scrolls in its own short box, condition boxes of uneven widths, Ask Sierra over
  the table's end. Do not build them unless Sam asks.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `implementation-funding`, `library`, `program-requirements`.
2. This handoff.
3. Lanes: [`implementation-funding`](reference/lanes/implementation-funding.md) (S798 paragraph),
   [`library`](reference/lanes/library.md), [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md).

## Priority workstreams

1. **Harvest (collection first):** the nightly's first Dec 13 UTC firing reopens collection after S796n's stop line:
   keep-better and a read of each replaced row's filed checks, then Allan Hancock's 40 filed reads
   (`hunt-programs-hancock-read-filed-not-loaded-s796n`, branch `claude/s796n-lookup-hancock`); the 68 COR pages not
   read; Clovis's reader fix; guest reads for Glendale and Merced; Pasadena draft #4568. Delta's PLO book stays BLOCKED.
2. **Funding:** older NEXT items still unverified: PR 4's wording, the pin `.apply`, #4513 PR 3 and PR 5.
3. **Library:** topic chips (a new shared table and its governance entry first); #4477 step (2), the drop saves to the
   bucket. A new story photo gets the face-under-the-mark check before it ships in a hero.
4. **Commons:** the CPL Analytics "Not on file yet" student columns from `map_student_credit` (high-risk; never ahead
   of the Commons revisions, the Library page or funding).

## Carryover

- Two test stand-ins cut at the first parenthesis (`cpl_funding_reports_college_half.test.js:96`,
  `program_requirements.test.js:167`); harmless for today's numeric and quoted values; fix when touched.
- `docs/reference/lanes/cer-procedures.md` belongs to the second S795 session; agree one writer before touching it.

## Patterns that worked

- The live page drawn with live data in a cloud session: serve locally, read the page's reads once through the
  Supabase MCP, answer them with Playwright `page.route` (`procedure-render-public-funding-page-with-live-data-offline-s798`).
- Before a text-wide change to a JSON config, count the matching strings across the whole document.

## Safety patterns to honor

- The repo's Supabase guard refuses any statement containing `replace`: write receipts with `jsonb_set` at named paths.
- Database writes only through `kb/migrations`, `.apply` or a guarded receipt; done means a live read on the receipt.
- Never force-push `main`; a red `main` stops new load PRs.

## Let go

S798 held no PR subscription at sign-off beyond this checkpoint PR (dropped at merge) and stopped the COBIx watcher.
Its check-ins (`trig_0157tYLrkqrgSgHZy94w9ByV`, `trig_01FH5H9HbQUpwCL9udCsJmmP`) are deleted or fired.

Next moniker: **SkyAvocet** (Session 799).
