---
title: "Session 824 handoff (from SkyGodwit, S823, Dec 16, 2026)"
date: 2026-12-16
tags: [handoff, session-824]
superseded: true
superseded_by: session_826_handoff.md
---

# Session 824 handoff (from SkyGodwit, S823, Dec 16, 2026)

You are Session 824, **SkyPlover**. S823 (SkyGodwit, Sam driving, cloud, a conductor with workers) shipped Sam's
Connect rulings 1 and 4 on the Interconnectivity card, rebuilt College Activity around the Veteran Sprint goals
(Applied Rate, Next step, a Goal 2 default credit choice), merged four duplicate industry credential issuers, fixed four
merged credentials a school was labeling, and filed Sam's five-star ruling. This is a **FULL** Rule 9 checkpoint, run
at the context WARN line (71,000 tokens).

## After this handoff was written (read first)

- **Memory rows are saved.** 11 rows live in `cpl_memory` (the 10 drafted plus `r-stars-cut-scores-team-only-sam-2026-12-16`), each with its create log row, verified by a live SELECT at 2026-12-16 23:30Z.
- **Merged since:** #4955 (issuer receipts), #4957 (goal stars on College Activity).
- **Open and not named below:** #4958 (Credentials card rulings; it commits `kb/status/commons.json`, so a conflict with main is possible), #4959 (table headers, head cd22b912: first click high to low, one-line cells with the full text on hover, 2px gentle-gray right border as the resize cue; the worker's report is a comment on the PR; not yet checked in a browser, `npm run a11y` not run).
- **Runner-only test failures:** shards 3 and 5 fail on #4950 and #4956 (`priority_order_of_operations`, `innovation_showcase_pages`, `library_team_library`, `public_library`) and pass locally; COBIx was asked on #4956. #4950 needs one re-run of failed jobs on run 49925786883.
- **Sam's star rulings (Dec 16), the next build:** cut scores approved, with floors ("yes, add floors"). Star three: 25% or more of eligible units transcribed. Star four: credit offered through any four of five doors (CLEP 20+ exams; journeyworker card or license 3+; noncredit, adult school or high school 5+; industry certifications 25+; apprenticeship 10+), AP and IB left out. Star five: star four plus credit transcribed through two or more doors, at least 100 units. **Team only:** the five stars show only on the team College Activity table; hold the My College "N stars: one of M colleges" line and the public top-ten. **He also asked for** "a separate table to the cobi dash that explains the current star calcs and the college stars": one table of the five stars (what each takes, its cut score, how many colleges earn it today) and each college's stars. Rerun the door counts first (the S823 counts used easier door bars and a title word match for journeyworker credit, which needs a curated flag).
- **Table headers, still to convert** to the approved format: College Activity and the tables in `commons_data.js`, `commons_gather.js`, `commons_list.js`, `commons_subjects.js`, `cpl_funding.js`, `cpl_stories.js`, `raci.js`, `fact-sheet/factsheet_dash.js`.
- **Vault:** samueltlee/CPLBrain#1041 merged (session note and braindump); the wiki touch for the star system is owed.
- **No watches held:** every PR subscription was dropped. Worktrees left: `/home/user/ca-wt`, `cc-wt`, `ch-wt`, `th-wt`, `g2-wt`.

Spend: not available; 2026-12-16T22:00Z to 2026-12-16T23:45Z. (The start time is approximate.)

**Refreshed:** the lint (0, and `--apply`), the lanes (1: `map-custom-reports`, `commons` and `cer-procedures`, the last
two compacted to `roadmap_archive_10`), lessons (4: `map_custom_reports_lessons`, `ci_merge_lessons`, *S823*),
`sam_rulings` (six rows), the index (6), this handoff (8), the `cpl_memory` receipt (10, drafted:
`kb/receipts/cpl_memory/2026-12-16_s823.json`, 10 rows, the conductor applies it), the vault note (11) and
`kb/status/program-requirements.json` session fields (12). **This PR also carries S822's unmerged checkpoint**
([#4936](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4936), which read `dirty`): its handoffs 822 and 823,
lanes, lessons and receipt are folded in here, so #4936 can close once this merges. **Skipped:** `kb/README.md` (2) and
`README.md` (3), no structure or tab changed; the KB note (5), the learnings sit in the lessons docs; the pipeline tab
(7), no re-mint ran; the §11 rows, no lane changed state; step 12's headline pair, harvest row and next run (they need
Supabase and `get_trigger`: the conductor's); the decision sheet, no card changed
([Sheet 201](https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz) stands, current). No conductor settings block
(checkpoint step 8: conductor mode retired 2026-11-15).

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn; act on each new `<!-- cobix -->` comment.
   **Clone rule:** `git clone --filter=blob:none` (or `--depth=1`), never a full clone.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session, in arrival order, on `clean`, `unstable` or `behind`. High-risk
   waits for COBIx's `No blockers on <head>` after a Ready line on a green `test`; low-risk merges on non-draft plus a
   green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR. No PR commits a generated
   status file. A red `main` stops every merge until a `fixes-main` PR turns it green.
3. **Work order (Sam, 2026-11-20):** collection first, data waves before fixes
   (`r-collection-first-sam-2026-11-20`, `r-collect-for-mids-work-order-sam-2026-11-20`); Sam's direct asks go first.
4. **Merge order now:**
   - [#4950](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4950), credential catalog sync follows a renamed
     title through `kb/credential_aliases.py` (issue #4232, 12 nights red). COBIx No blockers on `db359404`. Two test
     groups failed on tests it does not touch; run 49925786883 needs ONE re-run of failed jobs once it finishes:
     `gh api -X POST repos/CPL-Initiative/cpl-project-tracker/actions/runs/49925786883/rerun-failed-jobs`. After it
     merges, confirm the next nightly credential catalog sync is green.
   - [#4951](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4951), the Veteran Sprint card: Goal 2 counts
     course credit only (low-risk, waiting on tests).
   - [#4955](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4955), receipts for the four guarded
     `kb_curation` issuer rows (low-risk).
   - [#4956](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4956), the nightly issuer link check on a
     runner, the harvest restarted, eight Dec 9 hunt rows rechecked. COBIx No blockers on `b3c9495c`. Follow-up owed: a
     hunt row for the ask to allow academy.openai.com and academy.claude.com.
   - [#4957](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4957), a star per Veteran Sprint goal and a
     *Goals met* dropdown (head `3049b98c`). **High-risk:** post "Ready for COBIx review on <head SHA>" once `test`
     passes on its head.
   - [#4960](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4960), this checkpoint's docs; then close
     #4936 as folded in.
   **Merged this run:** [#4949](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4949),
   [#4952](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4952),
   [#4953](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4953); S822's #4940, #4945, #4946, #4947 landed too.

## Decisions Sam made this run (each has a drafted `cpl_memory` row; his words in `sam_rulings`)

1. **Goal 2** is met only by course credit as the default for basic training: *"one of them needs to be course only so
   we know those colleges have satisfied goal 2 entirely."*
2. **Goal 3** is credit awarded for the credit recommendations on a college's JSTs; uploading JSTs is only step 1.
3. *"Build applied rate"* (#4952) and *"Build goal stars"* (#4957); the Goal 3 bar at 25% of eligible credit
   transcribed is the session's, his to revise.
4. **One five-star system:** the first three stars are the Veteran Sprint goals, the current star becomes the first,
   the bar rises as colleges improve.
5. **Approved, not built:** *"yes, I like 1 0f 14! and then we can feature the top 10 or so colleges in the state"*.
6. **Table headers:** centered, a light blue band, plain dark blue text, gentle gray lines, no gold text, three-click
   sort, no bold (*"mock looks great! maybe no bold on headers"*); the session chose the darker blue top row.
7. *"Fix the three titles"*: four merged credentials take their real issuer (#4955).
8. **The Credentials rulings block** (four items): item 1 is #4950; item 2 the Credentials card worker, #4953 and
   #4955; item 3 the card worker and #4956; item 4 #4956.

**Unruled session suggestions:** star four, credit delivered to students who are not veterans; star five, a posted CPL
policy, a named contact and current articulations in MAP; show only earnable stars until four and five are defined.

## Priority work (from the lanes' NEXT lines)

1. **The merges above**, #4950's single re-run first and the Ready line on #4957.
2. **Two workers, not yet reported** (branches pushed, no PR): the Credentials card
   (`claude/credentials-card-rulings-s823`, worktree `/home/user/cc-wt`) and the table headers
   (`claude/table-headers-s823`, `/home/user/th-wt`, the `.exhibit-table` family to Option A). Verify, open their PRs;
   then give College Activity's table the same header look (`commons`, `map-custom-reports`).
3. **map-custom-reports:** build the *N stars: one of M colleges* line with the next star's target on My College, and a
   top-ten feature (the Veteran Sprint card and the public veteran map were proposed); retire the older *met any one
   criterion* star, which shows only when the veteran data fails to load. The College Activity and Veteran Sprint state
   lives in this lane (no lane owns College Activity by name; `my-college-action-page` sits at 19,913 bytes).
4. **After the next dashboard run**, confirm on the live page: Applied Rate, Next step, the default credit dropdown,
   the Goal 2 row, the four corrected issuers, and `default_credit_detail` cells as a local course and units. Never
   dispatch the MAP Custom Report load at midday.
5. **Small follow-ups:** unused `CHIP_WORDS` in `kb/_sync_map_dash_reports.py`; old chip wording in
   `kb/governance_surface_map.json`; the academy-hosts hunt row; the fold rule that keeps a school issuer override
   (`cer-procedures`, fix at the source, then recheck the 36); `npm run a11y` on College Activity; **tell Sam the true
   statewide eligible figure** (1,763,291 units; 3,526,582 was double, an ALL COLLEGES row) if the conductor has not.
6. **Connect rulings still open** (`commons`): item 2 (the CurrIQunet census reader at the public report URL; outlines
   for Victor Valley reportId=270, Napa Valley, Copper Mountain reportId=148; Copper Mountain off the parked list; the
   Ohlone browser capture) not started; item 3 HELD: the COMIS weekly fetch has never fetched a full run; fix the retry
   for a timed-out download and keep colleges already fetched; the Sunday schedule stays off until then.
7. **Carried from S822:** `my-cpl-stories` (after a Stories sync, confirm photo fit and logo size on a real story and
   tell Sam; the four new Drafts need a person's headline, story and permission); `commons` (read the rebuilt Priority
   List and the next daily audit's *Disciplines to confirm* count); `discipline-crosslist` (BUSI M1378 and INDT M1129
   keep their M-IDs until a playbook re-mint); `common-subjects-reference` (file KIN to KINE, ART to ARTS, CHICANO to
   ETHN; recheck Dec 18); `program-requirements-harvest` (Thursday Dec 17's rotation; the ten Sierra records recheck
   Dec 23; the capture waves' recheck Dec 18); `cer-procedures` (the subject carry at the source); carried with a NEXT:
   `library`, `governance-team-enablement`, `implementation-funding` (stay off the funding calculation files another
   session holds), `my-college-action-page`.

## Docs to read, in order

1. Rule 8's query: tags `map-custom-reports`, `college-activity`, `veteran-sprint`, `cer-procedures`, `commons`.
2. Lanes: [`map-custom-reports`](reference/lanes/map-custom-reports.md) (the last two paragraphs),
   [`cer-procedures`](reference/lanes/cer-procedures.md) (the S823 bullets after *High school issuers*),
   [`commons`](reference/lanes/commons.md) (*Status*).
3. Lessons *S823*: `map_custom_reports_lessons`, `ci_merge_lessons`; then S822's handoff for its own carryover.

## Patterns and safety

- Exclude `map_dash_student_totals_daily`'s ALL COLLEGES row before any sum; it doubles the state.
- When a PR fails tests it never touches and `main` passes them, re-run failed jobs once before changing code.
- Read rename maps only through `kb/credential_aliases.py`; a copy fails the single-source test.
- The privacy plugin refuses some Bash reads of `excel_to_dashboard.py` or `index.html` and some heredocs; use Read,
  Grep, Edit, Write.
- The context-pressure hook can fire a false EMERGENCY right after a compaction; `python3 kb/_context_budget.py` gives
  the true figure.
- Wiki candidates, flagged not written (`/wiki-ingest`): the college star system (five stars, the first three the
  Veteran Sprint goals); the Veteran Sprint's three goals as Sam defines them.

## Let go at sign-off

The conductor holds no PR subscription, check-in or artifact watch after sign-off; it watched #4950, #4951, #4955,
#4956 and #4957 by the per-turn search and drops them. Worktrees to remove: `/home/user/ca-wt`, `/home/user/cc-wt`,
`/home/user/ch-wt`, `/home/user/th-wt`, `/home/user/ck-wt` (if made), and this checkpoint's
`/home/user/cpl-project-tracker/.claude/worktrees/agent-ade594017e959732a`.

Next moniker: **SkyPlover**.

Greetings, you are SkyPlover (Session 824), see SkyGodwit's handoff — `docs/session_824_handoff.md` (https://github.com/CPL-Initiative/cpl-project-tracker/pull/4960) — let's keep rolling with our queue.
