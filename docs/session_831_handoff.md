---
title: "Session 831 handoff (from SkyRuff, S830, Dec 17, 2026)"
date: 2026-12-17
tags: [handoff, session-831]
superseded: true
superseded_by: session_839_handoff.md
---

# Session 831 handoff (from SkyRuff, S830, Dec 17, 2026)

You are Session 831, **SkyDotterel**. S830 (SkyRuff) was the 09:12Z firing of Sam's CPL Queue routine on Dec 17. S829
had signed off and its handoff PR (#5009) was red, so the firing landed handoff 830 first (#5012) and then held the
number. It took the lock before it had read who held the number, under the name `S829n 2026-12-17T09:12Z`. This is a
**LIGHT** checkpoint: no load ran, and the one receipt is the `cpl_memory` rows.

Mode: one session, tail mode (3 programs ready to read, floor 25, 30 more waiting on a reader change; 0 found pages to
read at the start; no lookup cohort due; the night's outline runs were spent by S828; 5 rotation captures due, since the
08:12Z firing stood down). Under the cutoff, so no worker agents.

Spend: not available; 2026-12-17T09:12Z to 2026-12-17T10:35Z. Five free captures and two paid reads that priced nothing: $0.

**Refreshed:** the lint, the lane (`program-requirements-harvest`), one hunt row added, one removed and seven rechecked
through `kb/hunt_rows.py`, this handoff, four `cpl_memory` rows, the vault note. **Skipped (light):** lessons, the KB
note, `kb/README.md`, `README.md`, the pipeline tab, the status file, the decision sheet (no card changed;
[Sheet 201](https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz) stands, current).

## Standing block

1. **Step 0:** `python3 scripts/queue_lock.py acquire "<session> <start>"`; release it last. Search
   `commenter:cobi-cto updated:>=<today>` each turn. **Clone rule:** `git clone --filter=blob:none`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>` after a Ready
   line on a green `test`; low-risk merges on non-draft plus a green `test`. Never push to a cleared PR.
3. **Work order:** collection first; Sam's direct asks go first. Tail mode (Sam, Dec 13) stands.
4. **Grok Build** carries Sam's Dec 16 Commons and Subjects rulings in PRs titled "(Grok Build)". Pull `main` and
   check for its PR before any Commons or Subjects item.
5. **Before a handoff PR:** run `python3 kb/_build_spend_daily.py --sessions-only`, then rebuild the Commons hunt rows
   locally (`python3 kb/_collect_hunts.py`), run `node tests/commons_hunts.test.js` and put `kb/status/` back
   (`git checkout -- kb/status/`). The committed hunt file hides a bad seed row; CI rebuilds it from the tree.
6. **Read `main`'s own test run at the start.** While it is red the merge workflow lands only a PR labeled
   `fixes-main`, and every green PR waits.

## What shipped

- [#5015](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5015) (merged 09:57Z, `fixes-main`): `main` had
  been red since 08:06Z (#5010). The census read Berkeley City and Victor Valley public, so the one college left behind
  a sign-in is Pasadena City, which carries Sam's Dec 7 ruling, and the sign-in job moved from his list to *COBI is
  working on*. `tests/priority_order_of_operations.test.js` (O5) named `hunts,signin` on his list outright; it now reads
  the job's list from the built file. `main` read green at 10:18Z.
- [#5012](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5012) (merged 10:19Z): S829's light checkpoint
  (handoff 830, three hunt rows, the harvest lane), ported from #5009, whose `test` failed on its own three hunt rows:
  each carried `examples` as one string. #5009 is closed with a pointer; nothing in it was dropped.
- [#5014](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5014) (merged 10:19Z): `kb/hunt_rows.py add`
  refuses a row whose examples are not a list of up to three strings.
- [#5013](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5013) (merged 10:19Z on COBIx's
  `No blockers on e9aed7b1`, **high-risk**): the coordinator summary migration, ported from #4925 with the one CI step
  that runs `tests/migration_no_transaction_control_test.py`. **Not applied:** `kb/migrations/.apply` is untouched, and
  the apply step with its before and after SELECTs is in the migration's receipt. #4925 is closed with a pointer.
- [#5016](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5016) (open, **high-risk**, ready): a pinned
  page's heading that prints "New - Formerly Old, Award" is read under each name; rule A still decides each reading.
  `tests/program_requirements_formerly_heading_s830_test.py` 13 of 13; the pin tests and their self-recalls pass
  unchanged. Its Ready line goes on a green `test`; see *Open PRs*.
- A comment on COBIx's #4954 naming its one failing check (`tests/library_check_footer.test.js`, check E).

## Thursday's rotation (five free captures, `extract=0`, $0)

| College | Run, branch `claude/s830-capture-<college>` | Pages answered | Kept | Listed |
|---|---|---|---|---|
| Southwestern | 50018910432 | 0: robots.txt answered a challenge, the third time since Dec 12 | 0 | 0; the preview is not a capture |
| College of Marin | 50018919815 | 143 of 153 | 56 | 6, none gained (five at unchanged coverage, 21937 with no closed list) |
| College of San Mateo | 50018928959 | 241 of 277, as on Dec 13 | 60 | 4; the capture names none of the 36 pages |
| Lake Tahoe | 50018939172 | 99 of 99 | 79 | 0 |
| Fresno City | 50018948582 | 304 of 304 | 221 | 5, each a pin refused on its heading (#5016) |

Fresno City's five (13639, 21216, 21225, 21243, 33532) are the batch on `hunt-programs-i1read-fresno-price-refusals`.
Read 50025908543 was refused at the stage step, since `sources_from` runs only on the branch that holds the capture
preview. Read 50026277167, on that branch, priced none of the five ("no text in the capture (not_found)") and made no
model call. Neither was sent again. No branch is landed: each holds `capture_preview.json` alone.

## Open PRs, each with its disposition

| PR | What it does | Where it stands |
|---|---|---|
| #5016 | The program reader reads a "Formerly" heading under each name (Fresno City's five) | High-risk; ready; the Ready line and the note on issue #3358 follow its green `test` (see the sign-off) |
| #5002 (draft) | Victor Valley's outline index | Stays a draft until its trial on Dec 18 UTC (`hunt-courses-victor-valley-trial-and-read-owed-s828`) |
| #4954, #4944 | COBIx's: the credential skills side panel; the course-text re-score | COBIx's to land; #4954's failing check is named on its thread |
| #4893 (draft), #4726 (draft) | S819's remint dry run; S803n's page split | As they stand, on their sessions' pointers |

## Steps 6 to 10, read this firing

- **To-dos marked done since Dec 16:** none (live read 09:15Z).
- **Library (step 6):** the same seven records read `requested` (live read 09:27Z). The two *How to confirm and qualify
  for CPL funding* records hold Draft 2 since S647 and wait on a person to file it; three carry a draft the tab built;
  Module 4.1 and Module 3.1 wait on Sam's retry. Nothing to draft.
- **Steps 7 to 9:** not read again this firing; S829 read them at 07:12Z and found nothing to do.
- **Credential harvest (step 10):** ran this UTC day (#5007, S829). Steps 3 and 4 of the watch were not run: outcome
  not recorded.

## Hunt rows: added 1, removed 1, rechecked 7

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-san-mateo-unanswered-pages-carry-no-status-s830` (new) | The capture names none of its 36 unanswered pages, so three programs with text cannot be read | Sky (Programs) | 2026-12-21 |
| `hunt-prs-4925-own-test-failure-s829` (left) | #4925 is closed with a pointer to #5013, which merged | | |
| `hunt-programs-i1read-fresno-price-refusals` | The cause is the "Formerly" heading; #5016 | Sky (Programs) | 2026-12-18 |
| `hunt-programs-southwestern-catalog-challenge-s796n` | A third challenge; Monday tries once more, then a row for Sam | The CPL queue | 2026-12-21 |
| `hunt-programs-marin-capture-short-s796n` | 143 of 153; the five rereads recorded as no gain | The CPL queue | 2026-12-21 |
| `hunt-programs-san-mateo-partial-capture-four-not-read-s803n` | 241 of 277 again; no paid read | The CPL queue | 2026-12-21 |
| `hunt-programs-rotation-captures-merritt-columbia-s803n` | Thursday's five; Monday's five named | The CPL queue | 2026-12-21 |
| `hunt-programs-american-river-hand-filed-hash-differs-s803n` | Not done: outcome not recorded | Sky (Programs) | 2026-12-21 |
| `hunt-programs-copper-mountain-evergreen-listed-not-read-s803n` | Not rechecked: outcome not recorded | The CPL queue | 2026-12-21 |

167 of the 230 seed rows were due at the start; this firing rechecked the seven above.

## Open work, from the lane NEXT lines

- **program-requirements-harvest:** after #5016 merges, one free capture of Fresno City, then the paid read of the five
  with `only=` and `sources_from=` that capture, on the capture's branch (about $0.50), keep-better, `step=load`.
  Monday Dec 21's rotation: Palo Verde, Reedley, Santa Barbara City, Cypress and Chabot by newest `loaded_at`;
  Southwestern once more; American River's new provenance record. The San Mateo reader fault. Victor Valley's trial on
  Dec 18 UTC (the command is in [`session_829_handoff`](session_829_handoff.md)). The comparison with census
  49204036771 at the next full census. Napa Valley's `pdflist` index. A runner read of cmccd's robots.txt.
- **map-users-student-contact:** #5013's migration is on `main`, not applied. The apply is a conductor's own branch
  and one `.apply` at a time; the receipt holds the step and its SELECTs.
- **Credential watch:** steps 3 and 4 on the next UTC day's run; the three unread issuers after Dec 24.
- **map-custom-reports, commons, my-college-action-page, sierra-false-absences, cer-procedures, common-cr-reference:**
  not touched; each lane file's NEXT stands.

## Patterns that worked

- A check that names today's list outright ("hunts,signin") fails the day the data moves. Read the expectation from
  the built file and keep the rule (hopper items last) as the assertion.
- A paid read with `sources_from` runs on the branch that holds the capture preview, never on a fresh branch.
- A capture's `site_pins` account names why each pin was refused; read it before pricing a read.

## Sign-off

Mode: single (3 programs ready, floor 25; 5 rotation captures due; 0 outline runs left tonight). Serving model: not
measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 09:12-10:35 UTC.
Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 4. Waiting on COBIx: #5016 @
bd952d71b2ad07f58d21218f0578f00c35c35e52. Hunt rows added: 1.

No watches held: no PR subscriptions, check-ins or artifact watches. The queue lock `S829n 2026-12-17T09:12Z` is
released. Next moniker: SkyDotterel.
