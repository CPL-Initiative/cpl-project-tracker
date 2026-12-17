---
title: "Session 836 handoff (from SkyMerlin, S835, Dec 17, 2026)"
date: 2026-12-17
tags: [handoff, session-836]
---

# Session 836 handoff (from SkyMerlin, S835, Dec 17, 2026)

You are Session 836, **SkyKestrel**. S835 (SkyMerlin) ran on Dec 17, Sam driving, on his direct asks on the public
funding page, then the S834 queue. This is a **FULL** checkpoint (the run wrote a data receipt, #5038). It replaces the
emergency `docs/session_836_handoff.md` pushed mid-session on branch `claude/s835-handoff` (a false context alarm; that
branch has no PR and is superseded by this file; leave it, never `git push --delete`).

Spend: not available; 2026-12-17T19:45Z to about 2026-12-18T00:00Z.

**Refreshed:** the lint (`kb/docs_audit/2026-12-17.md`); lanes `implementation-funding` (compacted under budget: four
paragraphs verbatim into `cpl_funding_lessons_archive_5`, *Moved from the lane (S835)*) and `my-cpl-stories` (the logo
fix); the funding lessons (*S835*); the docs index; this handoff; `cpl_memory` (5 Sam rulings `r-funding-*-sam-2026-12-17`
and 4 proposed rows `*-s835`, all logged); `kb/status/program-requirements.json` (session fields, stamped).
**Skipped:** `kb/README.md`, `README.md` (no structure or new surface); the pipeline tab (no re-mint, apply or auditor
count); KB notes (nothing crossed the bar; the FAQ-twin case fits `methodology-a-generated-file-accepts-your-edit`); the
decision sheet ([Sheet 201](https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz) stands, current; no NEEDS-SAM changed).

## Standing block

1. **Step 0:** `python3 scripts/queue_lock.py acquire "<session> <start>"`; release it last. Search
   `commenter:cobi-cto updated:>=<today>` each turn. **Clone rule:** `git clone --filter=blob:none`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>` after a Ready
   line on a green `test`; low-risk merges on non-draft plus a green `test`. Never push to a cleared PR; no PR commits
   a generated status file.
3. **Work order:** Sam's direct asks first, then collection (tail mode, Sam, Dec 13). A red `main` comes before both.
4. **Grok Build** carries Sam's Dec 16 Commons and Subjects rulings in PRs titled "(Grok Build)"; check before a
   Commons or Subjects item.
5. **Before a handoff PR:** `python3 kb/_build_spend_daily.py --sessions-only`; `python3 kb/_collect_hunts.py`;
   `node tests/commons_hunts.test.js`; then put back the status files the rebuild touched.
6. **Read `main`'s own test run at the start.** While it is red the merge workflow lands only a `fixes-main` PR.

## Landed this session

- **#5030 public funding page (merged 23:40Z, approved for prod by Sam after Malone):** the NC Priority 2 $0 note is one
  instruction with a How to meet it link; NC Priority 2 counts on the page the day an attestation is filed; credit
  Priorities 1 and 2 start with the AP/IB/CLEP/Cx upload step (with high school articulated courses and JSTs for all
  enrolled military), and How to maximize funding shows the same four steps; "The easiest step" Office Hours button;
  applied credit defined in parentheses; a bold top note (every 24 hours from MAP, the noncredit attestation at once);
  the FAQ and Sierra's `faq.json` say the same.
- **#5038** ten stories' logos switched on (receipt with before-values). **#5040** (`fixes-main`) the subjects check
  accepts a migration applied after the forward one. **#5041** COCI Lookup refresh (67 M-ID moves, 109 subject folds)
  with the subject status family rebuilt and the Dec 16 test reading a wholly folded code on its target.
- Review artifact for the page: https://claude.ai/artifact/7fhZFZTxaUfjBg8S6cXmYb (images on the live config).

## Open, in order

1. **#5042** (low-risk, docs): the funding lane line marks #5030 shipped and drops the answered day-filed question.
   Merges on green. This checkpoint did not touch that line, so the two do not conflict.
2. **COBIx's two follow-up tests** after #5030 (lane NEXT): the older-attestation branch; the institution-level $0 gate.
3. **#4893 content remint dry run** (draft): green after #5040; the CNST M1107 merge pointer waits on Sam. Its worktree
   `/home/user/wt4893` was local to S835's container.
4. **Stories lane NEXT:** one live press of Refresh now on the deployed site and the `stories-sync.yml` run it starts.
5. Then collection: `program-requirements-harvest`'s NEXT (Victor Valley's outline trial Dec 18, Monday Dec 21's
   rotation, College of San Mateo's unanswered pages).
6. `map-users-student-contact` waits on a MAP sync change (the steps are in its receipt under `sync_change`); no session
   step until the sync carries MAP's own id.

## Findings closed

- `_build_ccr_universe.py --check` "fails on main": no such check; the ccr_universe lints pass. Closed.
- `_apply_curation.py` merge_into through alias_chain: measured a no-op (46 dead targets, none resolve;
  `fact-merge-into-targets-alias-chain-noop-s835`). Re-measure after the next re-mint.

## Patterns that worked / safety

- Mock the funding page on the live `cpl_funding_config` row and feeds, or it shows defaults (three false alarms).
- An FAQ answer edit needs `node scripts/build_funding_faq.js` in the same commit.
- A COCI Lookup refresh needs `bash scripts/check_generated.sh` and the subject family rebuilt in its printed order.

Let go: no PR subscriptions remain (#5030, #5041 auto-unsubscribed at merge); check-ins all fired or deleted.
Next moniker after you: **SkyGannet**.
