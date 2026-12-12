---
superseded: true
superseded_by: session_801_handoff.md
---

# Session 798 handoff (from SkyHeron, S797, Dec 12, 2026)

You are Session 798, **SkyPlover**. S797 (SkyHeron) started from S796's emergency checkpoint, wrote its skipped
`cpl_memory` rows, loaded Cuyamaca's outlines, built Sam's picture resize and the four phone hero crops, and opened the
funding page's four-part square with the My CPL Story hero (#4659). This was a **full** Rule 9 checkpoint, run at 70%
context (Rule 9a WARN): finish the merges and the apply named below before new work.

Spend: not available; 2026-12-12T13:55Z to 2026-12-12T15:45Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`. Restart it when it
   exits at the 2-hour background cap, or search `commenter:cobi-cto updated:>=<today>` each turn.
   - **Clone rule:** `git clone --filter=blob:none` (or `--depth=1`), never a full clone.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. A high-risk PR (migrations and SQL, funding, data-write plans,
   workflows and the gate, security, `cobix-review`) waits for COBIx's `Verdict: No blockers on <head>` and a Ready
   line once `test` is green; a low-risk PR merges on non-draft plus a green `test`. Arrival order, on `clean`,
   `unstable` or `behind`; merge `main` in only on `dirty`, pushed once; never push to a cleared PR (a follow-up is a
   new small PR); no PR commits a generated status file or rebuilds the dependency map; a load PR loads after merge.
   Only the newest `test` run on the current head counts. A red `main` is a stop.
3. **Work order:** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`); fixes ranked by the
   M-ID cards they unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:** #4659 (funding square and story hero, high-risk), then this checkpoint PR. #4653 (S796's
   emergency checkpoint) is still open; this checkpoint carries its lane and archive text, so if #4653 has not merged
   when this one is ready, close #4653 as superseded rather than merging both.

## Shipped in S797

#4657 (Cuyamaca's first outline load: receipt `course_outcomes_cuyamaca_48985687496.json`, 1,434 inserted, 3
skipped; live ids 143992 to 145425, 1,434 rows), #4655 (migration: `cpl_library_pictures.shown_pct`, applied, the
constraint read back), #4656 (the *Size on the page* slider, `size_pictures`, 21 checks), #4658 (phone hero crops for
April, Matthew H, Connor and Joey). #4650 cleared by COBIx and merged. Verified live: Chaffey's outlines (1,758 rows),
Calbright's #4588 records. The funding follow-up guide's menu screenshot now shows four Look up lists, republished
(https://claude.ai/artifact/XqJpfTdCWPhAkGFLA3gsBq). S796's skipped `cpl_memory` rows are written. Vault PRs
samueltlee/CPLBrain#980 and #981 merged.

## Decisions this run

- Sam (2026-12-12): *"we really have 4 qualifications with the nc lead added later, and our pie glyph just 3 slices"*;
  the mock "looks perfect" (https://claude.ai/artifact/BWANFw78ckTq9GaYazYYwG); live-data preview
  https://claude.ai/artifact/6mz4jMGNSP4gGbNAhE5rrj.
- Sam answered *fine* to changing the three saved `cpl_funding_config` strings to the square's wording.
- Sam on picture resize: *"build it"*.
- Default chosen, open to Sam: a noncredit-only institution's square shows its own conditions by kind, with outlines
  where one does not apply.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `implementation-funding`, `library`, `program-requirements`.
2. This handoff.
3. Lanes: [`implementation-funding`](reference/lanes/implementation-funding.md) (S797 paragraph, last),
   [`library`](reference/lanes/library.md), [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md),
   [`commons`](reference/lanes/commons.md).

## Priority workstreams (from the lanes' NEXT lines)

1. **Funding, #4659** (branch `claude/s797-funding-square-hero`): once `test` is green on its head, post the Ready line;
   it merges on COBIx's No blockers. **Then apply** `kb/receipts/cpl_funding_config_square_wording_2026-12-12_s797.sql`
   through the Supabase MCP and read the three strings back. Its guard is `updated_at` 2026-12-10 22:44:11.636058+00:
   0 rows matched means Sam edited the text since, so stop and ask. Older funding NEXTs still unverified: PR 4's wording,
   the pin `.apply`, #4513 PR 3 and PR 5.
2. **Library:** check every hero photo for a face under the signature (2 of 37 checked); `HERO_FRAME` in `library.js`
   now also frames the funding hero, so fix a crop there and keep `tests/funding_story_hero.test.js` green. Then topic
   chips (a new shared table and its governance entry first); #4477 step (2), the drop saves to the bucket.
3. **Harvest:** the 68 COR pages not read (`hunt-courses-el-camino-grossmont-pages-not-read-s796n`); Allan Hancock's
   filed read of 40, not loaded; Clovis's reader fix and paid reread; guest reads for Glendale and Merced; Pasadena's
   draft #4568 follow-up. Delta's PLO book stays BLOCKED on a pushed branch from Sam.
4. **Commons:** fill the CPL Analytics "Not on file yet" student columns from `map_student_credit` (high-risk; never
   ahead of the Commons revisions, the Library page or funding).

## Carryover and status

- Issue #4621 (red `main`, fixed by #4624): close it if `main` is green. #4603 is superseded by #4620: close it if open.
- Two tests truncate at the first parenthesis (`cpl_funding_reports_college_half.test.js:96`,
  `program_requirements.test.js:167`); fix when touched.
- `docs/reference/lanes/cer-procedures.md` belongs to the second S795 session; agree one writer before touching it.

## Patterns that worked

- A migration and the feature that reads it ship as two PRs (#4655 high-risk, #4656 low-risk).
- Mock, then a live-data preview, then the PR: the preview showed the not-applicable parts on real institutions.
- A code change that alters what a page draws changes its saved text too, by a guarded receipt applied after the merge
  ([note](kb-notes/methodology-saved-text-and-code-default-change-together.md)).

## Safety patterns to honor

- Database writes only through `kb/migrations`, `.apply` or a guarded receipt; done means a live SELECT on the receipt.
- Funding figures shown to colleges wait on Sam; #4659 changes no figure and no gating.
- Never force-push `main`; a red `main` stops new load PRs.

## Let go

The conductor's brief named no PR subscription, check-in or artifact watch held at this checkpoint. #4659 is the one PR
waiting on a COBIx verdict: subscribe to it only while it waits, and drop it at merge.

No Conductor settings block: conductor mode was retired on 2026-11-15.

Next moniker: **SkyPlover** (Session 798).

## Late additions (S797, 15:46Z, emergency context line)

Context hit EMERGENCY (87%) after the full checkpoint above, so this note is the only addition. Not refreshed after the checkpoint: step 12 (kb/status Progress files, skipped this run: the harvest did not move) and the vault note's last hour.

- #4653 (S796 handoff) is CLOSED as superseded by this PR (Sam's go).
- #4659: COBIx "No blockers on 3d812a3". One later commit moved the phone mark onto the white under the story, in the hero's own gold (Sam: "move sig into the text side so we eliminate the washout problem"), so it needs `test` green on its head, the Ready line, and a fresh COBIx pass. Do not push more to it.
- After #4659 merges, apply `kb/receipts/cpl_funding_config_square_wording_2026-12-12_s797.sql`: first read the three live strings and confirm they equal the rollback's BEFORE strings (COBIx), then apply, read back, and record the post-apply `updated_at` on the receipt.
- Sam's phone-hero rulings this hour, in order: story on the photo; fade on the right, photos 40% smaller; photo left; names start under the mark; fade to white, words in CO dark blue; all photos lean left (Valencia's face left); mark lower left, name large at the top; David framed higher; mark hangs onto the next section; then onto the text side, no glow.
- Preview: https://claude.ai/artifact/6mz4jMGNSP4gGbNAhE5rrj
- Let go: the check-in "Check PR 4659" (trig_01NZdYqJLEzdqjr3C9mYnFmR, 16:24Z) and the #4659 / #4660 PR subscriptions.
