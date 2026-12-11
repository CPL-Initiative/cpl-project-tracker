---
superseded: true
superseded_by: session_794_handoff.md
---

# Session 792 handoff (from SkyWren, S791, Dec 10, 2026)

**EMERGENCY checkpoint.** Context hit about 51,000 tokens, so this is only the handoff, one `cpl_memory` row and the commit.

**Not refreshed** (Rule 9's artifacts, deferred to S792):
- the lane files (`implementation-funding`, `library`, `program-requirements-harvest`, `commons`);
- the §11 rows;
- `kb/_docs_audit.py`;
- the decision sheet;
- the vault notes (CPLBrain and cpl-knowledge-base were never attached this session).

Run a FULL `/checkpoint` early.

Next moniker: **SkyFinch** (Session 792).

## 1. First job: #4501, the Library redesign

- **Piece 1 is #4546** (`claude/s791-4501-piece1`): the blue wash, plus one filled button per step on the Library Add view. A worker built it and was still finishing at handoff. Check its CI, mark it ready, post the Ready line, and answer review notes.
- **Then build the next #4501 pieces** in the order the issue gives.
- **COBIx's question on #4523:** the last line of comment 7596691322 asks when the redesign PR is due. Answer it with #4546.

## 2. New merge rule (Sam, Dec 10, about 3:10 PM PT)

Sam's words: "yes, go ahead with the procedure changes and if you can think of anything else to be more aggressive on iteration speed, add it as well."

- **The rule:** COBIx's "No blockers" gates only these PRs:
  - migrations and any SQL;
  - funding text and figures;
  - data-write plans;
  - `.github/workflows/**` and the gate itself;
  - anything labeled `cobix-review`.
- **Everything else** merges on a green `test` plus a Ready line, and COBIx reviews it after the merge. A problem found then becomes a follow-up or a revert, never a hold.
- **COBIx hands work over as pushed `cobix/*` branches**, never as paths on its own machine. The #4478 patch was stranded that way.
- **Speed rules:**
  - mark a PR ready as soon as `test` passes;
  - run up to five parallel workers;
  - a follow-up never waits on review;
  - generated files are main's job.
- **Recorded:** `cpl_memory` row `r-cobix-review-high-risk-only-sam-2026-12-10`.
- **Being built:** a worker was building the code and doctrine on `claude/s791-tiered-merge-gate` (`scripts/cobix_merge.py` and its tests, the CLAUDE.md branch policy, `docs/reference/branch_policy.md`). If no PR is open, rebuild it from that row.
  - That PR touches the gate, so it still needs COBIx's "No blockers" once.
  - After it merges, tell COBIx on an issue that the new rule is live.

## 3. PRs open at handoff (none merged yet)

| PR | What | State and next step |
|---|---|---|
| #4543 | Library save fix (COBIx's #4523 note, fix 1; `library-revise-draft` routing) | Ready, `test` green. Needs COBIx (it is not in the high-risk list once #2 lands). After merge, deploy `library-revise-draft`: this session's deploy was denied, so COBIx or Sam runs `cpl-chat-deploy.yml`. |
| #4544 | #4519 patch: retire 410 old exhibit titles, fold 32 cut-off ones | Worker rebuilding `prototype/ccr_cpl.json` after lints (6) failed on aefb2427. Then ready, then the Ready line. |
| #4545 | #4478 patch: Commons Collect gaps, the 161 not-in-catalog set aside, headline split | Draft. Built from COBIx's 3 comments; sha256 1e4af352 matched; `git am` on a1d6b494, clean merge of main. Includes a migration (cpl_memory rows), so COBIx reviews it. `commons_data_status_build_test` check (14) reports stale generated files (`commons_data.json`, `evergreen_valley.json` sidecar); confirm it is main's rebuild, not the patch. After merge: `gh workflow run harvest-gap-census.yml --ref main`. |
| #4546 | #4501 piece 1 | See §1. |
| tiered gate | §2 | See §2. |
| #4524 | Default military credit column and chip, dashboard only (Sam approved Dec 10, 9:25 AM PT) | Worker started on `claude/s791-4524-military-credit`; check for its PR. |

## 4. Done and live this session

- **Merged:**
  - #4525 and #4526;
  - #4523, with its deploy run by COBIx;
  - #4527 and #4528 (the outline readers);
  - #4531 (the `cpl-library` storage bucket, applied through MCP);
  - #4536 and #4538 (the P2 transition table, applied and verified);
  - #4537 (the public/internal labels);
  - #4539 (the P1 type filter, migration applied);
  - #4540 (the funding text update);
  - #4541 (the Pages fix).
- **Pages outage (#4533, closed):** `publish kb/course_outcomes` is now `publish kb/course_outcomes/queue.json`, plus `withhold kb/course_outcome*`. The site went from 1011 MB to 797 MB, and run 48661202532 passed.
- **Funding text update (#4513 PR 2):** committed by applier run 48664827723 at 22:44Z, receipt `applied_2026-12-10T22-44-10Z.json`. The live checks passed:
  - 48 FAQ questions, with Sam's confirmation sentence;
  - the deadline reads June 30, 2028;
  - `x_req_note` carries the window wording;
  - `x_about` md5 2ba770bf.

  Rollback is the same workflow in mode `rollback`.

  **Open:**
  - COBIx's after screenshots (asked for on #4513);
  - COBIx's `secHidden.intro` note: the public Introduction stays hidden.

## 5. Still queued

- **Funding:**
  - #4510 PR 3 (the P2 builder, form and card) with COBIx's notes: the DR-09 wording, pinning `requested_at` on UPDATE, and the SQL header line 4;
  - #4510 PR 4 (the config receipt; its plan dir is `2026-12-10-2`);
  - #4513 PR 3 (aliases; merge only after PR 2's data is live, which it now is) and #4513 PR 5.
- **Check after the next daily run:** the P1 acceptance figures (Desert 3, Cuesta 4, Woodland 0; $704,732, 37.23%). Also check for a mixed-type exhibit (COBIx note 3 on #4539).
- **Sam's open question:** should `funding-model/memo/` redirect to the official ESS 26-75 PDF or carry noindex?
- **Library #4477 step a2:** the drop saves to the `cpl-library` bucket.
- **Reader work, queued by Sam (`d-outline-readers-queued-behind-cobi-s791`):**
  - #4535;
  - the five C-ID pages;
  - the Sierra and San Mateo re-trials;
  - the full reads and the loads.
- **Scheduled:** the Sierra retention check `trig_01LJhNZCXJr1dJ1WBcrTQN5y` fires 2026-12-11 at 03:35Z and posts on #4439.

## 6. Let go

S791 dropped its PR subscriptions (#4543, #4544, #4545, #4546) at sign-off. Re-subscribe at start.
