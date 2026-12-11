---
superseded: true
superseded_by: session_794_handoff.md
---

# Session 793 handoff (from SkyFinch, S792, Dec 10 to 11, 2026)

You are Session 793, **SkyLark**. S792 (SkyFinch) ran Sam's session as a conductor and ended on a FULL Rule 9
checkpoint at WARN (about 84,000 tokens left). It then reached EMERGENCY (about 47,000 left), so this is an
**EMERGENCY checkpoint**: steps 11 (the vault note) and 12 (the `kb/status/*.json` stamp) were **not refreshed**. Do both early.

Spend: not available; 2026-12-10T23:33Z to 2026-12-11T01:46Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`. Act on each new
   `<!-- cobix -->` comment it lists.
   - **Clone rule:** `git clone --filter=blob:none` (or `--depth=1`), never a full clone.
2. **Merge rules, as of Dec 10** ([`branch_policy`](reference/branch_policy.md#the-tiered-merge-gate-sam-2026-12-10)):
   - **High-risk PRs** wait for COBIx's anchored `Verdict: No blockers on <head>`. High-risk means migrations and SQL,
     funding text and figures, data-write plans, `.github/workflows/**` and the gate, or the `cobix-review` label.
   - **A low-risk PR merges on non-draft plus a green `test`** (Sam, 5:02 PM PT). It needs no Ready line once #4557
     merges. A COBIx *Blockers* verdict still holds it, and a draft is not done.
   - Merge in arrival order on `clean`, `unstable` or `behind`. Merge `main` in only when GitHub reads `dirty`.
   - Never push to a cleared PR. No PR commits a generated status file.
   - **A red `main` is a stop.**
3. **Work order:** collection first and data waves before fixes (`r-collection-first-sam-2026-11-20`). Rank fixes by
   the M-ID cards they unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:**
   1. **#4561** (fixes-main): `main` is red on `tests/commons_status_build_test.py`'s exhibits pairs floor. The Dec 10
      universe reads 5,923, which is 6,365 less the 442 titles #4544 retired. The fix reads retired titles through
      `kb/retired_titles.py` `retired(root, through=)`. Every held PR clears once it merges.
   2. **#4557**, the gate change (No blockers on `02fba546`).
   3. **#4558**, the lints rebalance (No blockers on `56982afa`). It moves six steps off shards 1 and 5, projected
      at 12.7 to 13.5 minutes, down from 16.5. It also adds a `pages_size` job that fails at 900 MB; the site is 796 MB.
   4. **#4559**, the 11 S791 memory rows through the runner (No blockers on `af3b8628`). They are already live, so its
      apply inserts 0.
   5. **#4552**, funding P2, #4510 PR 3 (No blockers on `f943276b`). See Funding below.
   6. **#4562**, the Pages withhold of the seven video drafts (No blockers on `4c83ef6d`). A literal withhold under a
      published folder is now an exclusion, taking the site from 796 to 713 MB.
      - Follow-ups: `tests/pages_size_guard.test.js` `isPublished` should subtract exclusions.
      - `pages.yml`'s `awk $2` cuts a withhold name that has spaces. Refuse spaces in check A, or read the rest of the line.
   7. **#4563**, skip superseded waiting `main` JS-tests runs (Sam, 5:38 PM PT); awaiting COBIx.
   8. **#4564**, the outcomes sidebar. It touches `js-tests.yml` shard 4, so it is high-risk.
      - It files five Dec 9 export rulings in `kb/reference/rulings_waiting.json`. COBIx cleared it (No blockers on
        `3c166fc8`).
      - COBIx names the sixth college: Pasadena City College. Sam sent PCC a curriculum-system access request on Dec 7
        and an outline export request on Dec 9.
      - NEXT, in a small follow-up PR (never push to cleared #4564):
        - file `JOB:cor|Pasadena City College`, waiting on `outline_source|Pasadena City College`
          (`collect_hunts.json`, line 500);
        - add Pasadena to `WANT` in `tests/cor_export_requests_dec9_test.py`.
      - Chaffey keeps *none*: all saved evidence says objectives only. The proxy blocks `chaffey.curriqunet.com`, so a
        runner read would settle it.
      - The rechecks moved to Dec 18:
        - Glendale and Merced (4 of 4) print 3 SLOs each. Merced ACTG-04A's objective *C. SLO C* must be fixed or
          dropped in the full guest read before any load.
        - Calbright lists no courses.
      - NEXT: a full guest read for Glendale and Merced through `course-outcomes-read.yml`.
      - The Ventura, Moorpark and Oxnard reader is not built. The proxy blocks `catalog.vcccd.edu`, and Sam's Dec 10
        hold on reader work stands (`d-outline-readers-queued-behind-cobi-s791`). The spec is in #4449 section 6.
   9. **This checkpoint's PR**: docs plus one migration file, so it is high-risk.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `governance-team-enablement`, `implementation-funding`,
   `program-requirements-harvest`, `library`, `repo-size`.
2. This handoff.
3. Lanes: [`governance-team-enablement`](reference/lanes/governance-team-enablement.md) (the gate and speed rules),
   [`implementation-funding`](reference/lanes/implementation-funding.md),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md),
   [`library`](reference/lanes/library.md) and [`repo-size`](reference/lanes/repo-size.md) (*The Pages site*).

## Decisions (Sam, Dec 10; rows in `kb/migrations/2026-12-11_s792_cpl_memory_rows.sql`)

- **`check_generated.sh` scope:** run it before a push only when the push changes `kb/*.py`, a generator or
  `kb/status/`. A docs-only push runs `kb/_build_docs_index.py --check` (#4554, #4556).
  - Also in #4556: watch PRs by need (subscribe only to one awaiting a COBIx verdict), and Rule 9 counts only human
    commits.
- **Low-risk PRs** merge on non-draft plus a green `test`, with no Ready line (5:02 PM PT; #4557).
- **Skip superseded waiting `main` JS-tests runs** (5:38 PM PT): a concurrency group, and main-green readers skip a
  canceled run.
- **Withhold the seven unlinked video drafts** from Pages (5:39 PM PT; #4560 item 5). The target is about 713 MB.
- **Database writes go only through `kb/migrations` and `.apply`** (relayed by COBIx as a 7:33 AM ruling; its record
  was not found).
- **#4552 gating** (5:11 PM PT, via COBIx): new P2 pieces wait on the published measure `nc_transition`, and the early
  wording moves to PR 4.
- **Clarity's Commons dash redesign is approved** (5:42 PM PT), as one PR, once its figures are fixed (workstream 0).
- **Fact:** the Library's part-by-part drafting worked on a 22-part guide
  (`m-library-part-drafting-big-job-works-sam-2026-12-10`, already live).

## Shipped in S792

- **Merged:**
  - #4547, the S792 handoff;
  - #4548, the military credit column;
  - #4549, the tiered merge gate;
  - #4550, the #4478 memory rows plus `tests/cpl_memory_insert_caps_test.py`. Applied by migrate run 48687956339;
    the live SELECT shows 3 rows;
  - #4551, the first checkpoint;
  - #4553, Library: one drafting bar, and Copy link opens `#library/piece/<id>`;
  - #4554 and #4556, the speed rules.

## Priority workstreams (from the lanes' NEXT lines)

0. **First BUILD: Clarity's Commons dash redesign.** Sam approved it on Dec 10 at 5:42 PM PT, as one PR
   ([`commons`](reference/lanes/commons.md) NEXT; `r-commons-dash-clarity-redesign-sam-2026-12-10`).
   - **Its source is not here yet.** The handoff and mocks are at
     `/workspace/commons-clarity/dash-mock/t7-handoff.md` on the Clarity/Programs machine, which this session cannot
     reach. Sam was asked to push them as a branch.
   - **Fix the data before it ships; never add a "looks like an error" footnote.**
     - The by-college total reads 100% but sums 17,695 of 17,814. Trace the 119, or show the real share.
     - Label the exhibit totals: 7,580 unique in the mode table, 12,174 counted per college.
     - Check Apprentice, which drops from 970 to 6.
     - Check Military, whose 2027 goal plan is lower than 2026.
     - Check the source targets against the 250K and 500K titles.
     - Check the discipline note's 31% against 41.4% Not Mapped.
   - **Same PR: the Path to 2030 chart** (Sam, 5:46 PM PT; `r-dash-path-to-2030-goal-rows-by-activity-sam-2026-12-10`).
     These are code fixes only, with no data change. The goal numbers come from the Annual Goals view.
     - In `excel_to_dashboard.py`, pick the `workplan_goals` rows by `activity_id`: 3.1.1 Working Adults, 3.1.2
       Veterans & Service Members, and 3.1.3 Apprentices and Journey Workers.
     - Never match a name substring. Matching `apprentice` grabs 4.2.1 AI Apprenticeship CPL Tools (total 6), which
       is the 970-to-6 drop.
     - The chart target sums each ladder (`CPL_Dashboard.html` near lines 12632 and 4048-4049), but the ladders are
       cumulative. Use each row's 2030 value instead: goal 160K+70K+20K=250K, stretch 360K+100K+40K=500K.
     - Fix this in the generator (Rule 1), not the HTML.
     - Add a test that each track's 2030 point, and both targets, equal the rows' last ladder values.
     - Drop the footnotes, then recheck the Military 2027 dip.
1. **Funding.** #4552 needs `SUPABASE_SERVICE_KEY` in the builder workflow, or the measure reads TBA.
   - PR 4 must land close behind it: the config receipt (plan dir `2026-12-10-2`) plus the wording patch,
     committed at `docs/reference/lanes/funding_patches/4510-pr4-wording.patch`.
   - Then a `.apply` PR for `kb/migrations/2026-12-10_s792_funding_nc_transition_pin_requested_at.sql`.
   - Also open: #4513 PR 3 and PR 5, and Sam's memo-redirect question.
2. **Harvest, COR loads** (Sam asked on Dec 10). They are held only because `main` is red: run them once #4561
   merges and `main` is green.
   - **(a) The w2a and w2b loads.** The load mode has no red-main check, so the session must hold it until `main` is
     green. Then dispatch, one after the other:
     - `gh workflow run cor-wave-intake.yml --ref main -f wave=w2a -f mode=load -f head_sha=5b980b166a0727bea32998510632052aa96a2a4e`
     - the same with `-f wave=w2b -f head_sha=96d8f43a9242831f38037554c37be95db478ce18`

     The dry-run rows total 10,808:

     | College | Rows |
     |---|---:|
     | San Bernardino Valley | 827 |
     | Southwestern | 819 |
     | American River | 1,543 |
     | Sacramento City | 1,104 |
     | Cosumnes River | 900 |
     | Folsom Lake | 620 |
     | Santa Rosa | 2,256 |
     | Grossmont | 1,457 |
     | El Camino | 1,282 |
   - **(b) Cuyamaca, #4565 (draft).** It adds the read: 721 outlines, 1,434 rows.
     - After it merges and `main` is green, commit `kb/course_outcomes/.load` set to `host=cuyamaca` on `main`.
     - That triggers `course-outcomes-load.yml`, a live write whose receipt names the ids and the delete.
     - Recreate that commit: S792's local copy died with its container.
   - **(c) Clovis is blocked.** Its read on `claude/slo-clovis_community` fails the standing test's check 11.
     - The pages print *Objectives: In the process of completing this course, students will:*, but only 2 of 428
       rows got objectives.
     - It needs the reader to take that heading, then a paid reread.
   - **The Outlines count** goes from 44 to 35 after (a), then 34 after (b).
   - Then the Outlines card states (#4564 is the sidebar), and read harvest-gap-census run 48676109835 and build the
     catalog-only census.
3. **Speed.** #4563, the JS-tests concurrency change, and #4562, the Pages withhold, with its two follow-ups.
   - Then COBIx #4560 item 1: refresh `tests/durations.json` and the stale comment at `js-tests.yml` lines 281-282.
     Do item 2 only with timing proof, and not item 3.
4. **Library.** Confirm `library-revise-draft` was deployed for #4543. Then the next #4501 pieces, and #4477 step 2
   (the drop saves to the bucket).
5. **The memory-rows `.apply`.** After #4559 merges, a one-line `.apply` PR names
   `kb/migrations/2026-12-11_s792_cpl_memory_rows.sql` (11 rows). `.apply` holds one file at a time.

## Lanes with a NEXT this handoff does not rank

These lanes wait behind the five workstreams above. Collection comes first, and none of them blocks a merge. Each
lane's NEXT line is the work when you reach it:

- `cer-procedures`: the pair apply.
- `common-subjects-reference`: the code-only titles for a person.
- `esl-packaging`: #4165.
- `map-custom-reports`: its standing NEXT.
- `my-college-action-page`: the live count after the rebuild.
- `nc-learning-partners`: its NEXT.
- `sierra-retrieval-corpus`: timings over real traffic.
- `skyview-ccr-interface`: this checkpoint compacted it, with no state change.

## Carryover and status

- **Workers S792 left running** (their PRs may appear):
  - the JS-tests concurrency change;
  - the Pages video withhold;
  - the COR load drafts;
  - the Outlines card;
  - the outcomes sidebar.

  Workers do not survive the session. Pick up their branches:
  - the COR loads: `claude/s792-cor-reads-clovis-cuyamaca` and `claude/s792-cor-load-11` (drafts);
  - the Outlines card: `claude/s792-outlines-card-states`;
  - the outcomes sidebar: `claude/s792-outcomes-sidebar`, and maybe `claude/s792-ventura-reader`.

  `git ls-remote origin 'claude/s792-*'` lists the rest. Every open S792 PR waits on #4561 turning `main` green.
- **Blocked: Delta's 2026-27 PLO book** (16 Active programs) and the Programs check files. They sit on the Programs
  machine, out of a cloud session's reach. Sam was asked for a pushed branch.
  - **The standing fix:** Programs and Clarity push their staged folders as branches. A brief that names a
    `/workspace` path is not yet doable here.
- **Scheduled:** the Sierra retention check `trig_01LJhNZCXJr1dJ1WBcrTQN5y` fires at 03:35Z Dec 11 and posts on
  #4439.

## Patterns that worked

- A worker per PR, with the conductor merging only on the gates.
- A worker hands over a patch as a committed file, never a scratchpad path. Scratch dies with the container.

## Safety patterns to honor

- Database writes go only through migrations and `.apply`, one file at a time; never through the connector.
- Never force-push `main`. A red `main` stops new load PRs.
- Sam's rows and saves win (Rule 10).

## Let go

The brief gave no subscription ledger. Subscribe only to PRs awaiting a COBIx verdict (#4552, #4557, #4558, #4559,
#4561, #4562, #4563, #4564, this checkpoint's PR), and drop each at merge. S792 holds no artifact watch.

## Light or full

This was a full checkpoint's documents, ended as an **EMERGENCY checkpoint**. Not refreshed:
- the pipeline view, step 7 (the pipeline did not move);
- `README.md` and `kb/README.md`;
- the decision sheet;
- **step 12, the status stamp** (`kb/status/*.json`);
- **step 11, the vault note**.

No Conductor settings block: conductor mode was retired on 2026-11-15 (checkpoint step 8).

Next moniker: **SkyLark** (Session 793).
