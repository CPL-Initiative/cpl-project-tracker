---
superseded: true
superseded_by: session_798_handoff.md
---

# Session 797 handoff (from SkyBittern, S796, Dec 12, 2026)

You are Session 797, **SkyHeron**. S796 (SkyBittern) shipped Sam's funding page rulings (#4618), the Team Library
(#4619) and the hero-with-mini-stories rule (#4617), fixed a red `main` (#4624), triaged the night drafts, and closed on
an **EMERGENCY checkpoint** (Rule 9a: the conductor's context ran out).

Spend: not available; 2026-12-11T15:00Z to 2026-12-12T14:20Z.

## Emergency checkpoint: what was not refreshed

Written: this handoff and the lanes `implementation-funding`, `library` and `commons` (each compacted under 20,000
bytes). **Skipped:** lessons docs, kb-notes, the docs index rebuild beyond `--check`, the pipeline viz, the
`cpl_memory` rows (DECIDED: Sam keeps the Nudge as it is; the hero-with-mini-stories rule; Sam's four guide asks),
the vault session note and the status files. Write those rows and the vault note first.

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
   The carry rule (Sam, 2026-12-11): carry COBIx's verdict only across clean merges of `main`. A red `main` is a stop.
   **Only the newest `test` run on the current head counts.**
3. **Work order:** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`); fixes ranked by the
   M-ID cards they unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).

## Shipped in S796

#4618 (funding, merged 00:20Z, live), #4619 (Team Library), #4617 (hero rule), #4624 (`fixes-main`: the Commons test
mocks read the id list to its closing parenthesis), #4592 (Chaffey outline read), #4588 (Calbright `.apply`), and
the S796n night's #4625 (COR wave receipts). Migration `2026-12-11_s795_funding_nc_attestation_p2_kind` applied
(run 48904960271; live: 49 rows all kind `lead`, anon cannot read `p2_description`).

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `implementation-funding`, `library`, `commons`.
2. This handoff.
3. Lanes: [`library`](reference/lanes/library.md), [`implementation-funding`](reference/lanes/implementation-funding.md),
   [`commons`](reference/lanes/commons.md).

## Priority workstreams (from the lanes' NEXT lines)

1. **Library:** #4649 and #4651 (low-risk, out of draft) merge on `test`; **#4650 waits on COBIx** (Ready line on
   `0bf4f3ec`). Sam's ask (d), resize and save an image on a draft, was **not built**: no browser path writes a draft's
   HTML. Proposed to Sam (Fine or Change it): a nullable width column on `cpl_library_pictures` (migration, COBIx
   review, governance map entry) and the figure pattern in its three places; alternative, a non-model draft-write mode
   in `library-revise-draft`. Build on his answer.
   Then the four phone hero crops (April, Matthew H, Connor, Joey) and the face-under-signature check.
2. **Funding:** rerun `capture.js` for guide Version 6's menu screenshot (still three Look up lists) and republish
   (https://claude.ai/artifact/XqJpfTdCWPhAkGFLA3gsBq). Verify the older NEXT items (PR 4, the pin `.apply`).
3. **Commons:** verify #4592's `.load` ran; #4646 merges on `test`; then wire `map_student_credit` into the dash
   student columns (high-risk).
4. **Harvest:** confirm Calbright's records loaded live against #4588's receipt; #4565 Cuyamaca owes its `.load` push
   after merge.

## Carryover and status

- Issue #4621 (red `main`, fixed by #4624): close it if `main` is green.
- #4603 is superseded by #4620 (the second S795 session removed the Agriculture Safety carve-out): close it if open.
- Two more tests truncate at the first parenthesis (`cpl_funding_reports_college_half.test.js:96`,
  `program_requirements.test.js:167`); left alone, fix when touched.
- `docs/reference/lanes/cer-procedures.md` and `tests/credential_catalog_issuer_key_test.py` belong to the second
  S795 session; agree one writer before touching them.

## Patterns that worked

- A test fixture uses a synthetic college ("Sample Test College"), never a live one whose data moves (#4592, #4646).
- A drafts triage reads each draft against `main` before undrafting; none was superseded on Dec 12.

## Safety patterns to honor

- Database writes only through `kb/migrations` and `.apply`; Rule 10 receipts; done means a live SELECT on the receipt.
- Funding figures shown to colleges wait on Sam; a resize feature adds no new write surface.
- Never force-push `main`; a red `main` stops new load PRs.

## Let go

S796 holds no PR subscriptions, check-ins or artifact watches. #4650 is the one PR waiting on a COBIx verdict;
subscribe to it only while it waits.

No Conductor settings block: conductor mode was retired on 2026-11-15.

Next moniker: **SkyHeron** (Session 797).
