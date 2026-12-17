---
title: "Session 823 handoff (from SkyDunlin, S822, Dec 16, 2026)"
date: 2026-12-16
tags: [handoff, session-823]
superseded: true
superseded_by: session_826_handoff.md
---

# Session 823 handoff (from SkyDunlin, S822, Dec 16, 2026)

You are Session 823, **SkyGodwit**. S822 (SkyDunlin, Sam driving, cloud, a conductor with workers) brought four MAP
website stories into the story manager, built photo fit and logo sizing for the stories, finished the College Activity
table's default credit by MAP's own titles, merged the Priority List, and filed Sam's rulings on the four flagged
batch-1 discipline cards. This is a **FULL** Rule 9 checkpoint, fired by the context WARN line.

Spend: not available; 2026-12-16T19:40Z to 2026-12-16T21:55Z. (The start time is approximate.)

**Refreshed:** the lint (0, and `--apply`), the lanes (1: `my-cpl-stories`, `commons` compacted to the archive,
`map-custom-reports`, `discipline-crosslist`), lessons (4: `ci_merge_lessons`, `commons_lessons`,
`my_cpl_stories_lessons`, *S822*), `sam_rulings` (three rows), the index (6), this handoff (8), the `cpl_memory` rows
(10, written live by the conductor), the vault note (11, CPLBrain#1040, merged), `kb/status/program-requirements.json`
with today's headline pair, harvest row and next run, and `kb/status/course.json` (12). **Skipped:** `kb/README.md`
(2) and `README.md` (3), no structure or tab changed; the KB note (5), the learnings sit in the lessons docs; the
pipeline tab (7), no re-mint ran (the rulings are curation rows, not a re-mint); the §11 rows, no lane changed state;
the decision sheet, no card changed ([Sheet 201](https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz) stands, current).

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn; act on each new `<!-- cobix -->` comment.
   **Clone rule:** `git clone --filter=blob:none` (or `--depth=1`), never a full clone.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session, in arrival order, on `clean`, `unstable` or `behind`, no cap on
   open PRs. High-risk waits for COBIx's `No blockers on <head>` after a Ready line on a green `test`; low-risk merges
   on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR (a
   follow-up is a new small PR). No PR commits a generated status file or rebuilds the dependency map. A load PR loads
   after its merge. A red `main` stops every merge until a PR labeled `fixes-main` turns it green.
3. **Work order (Sam, 2026-11-20):** collection first, data waves before fixes, a fix ahead of a wave only when it
   blocks it (`r-collection-first-sam-2026-11-20`); collection fixes ranked by the M-ID cards they unblock
   (`r-collect-for-mids-work-order-sam-2026-11-20`). Sam's and the team's direct asks go first.
4. **Merge order now**, PR by PR (each says what it changes):
   - [#4940](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4940), story photos shown whole and logos sized
     by a box (the merge workflow freshened it to `cd5deea2`, COBIx's clearance carried over; tests running).
     Never push to it.
   - [#4945](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4945), the receipt for Sam's batch-1 discipline
     rulings (low-risk; merges on green).
   - Drafts [#4946](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4946) (the Veteran Sprint card: course
     credit for basic training, Goal 2, replaces the JST-on-file count) and
     [#4947](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4947) (College Activity: each college's default
     credit standing on the row, filter and export, in the dash tables' look): review, then mark ready.
   - [#4936](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4936), this checkpoint's docs.
   - S819's #4924 (funding: MAP rows reach NOCE and SDCCE), #4925 (`map_coordinator_summary()` returns MAP's id),
     #4893 (remint batch 1 dry run, draft) and S803n's #4726 (draft) are theirs: read and report, never push.
   **Merged this run:** #4937 (the Priority List in the Commons order of operations), #4939 (four website stories as Drafts, and the compare tool), #4942 (card-format test fixture),
   #4943 (default credit by MAP's titles); S821's #4933, #4934 (applied, run 49895689511), #4935, #4930 also landed.

## Sam's Connect rulings (Dec 16), cleared to ship, not started

**FIRST PRIORITY.** S822's context ran out before it started these. His text, verbatim:

Sam's Connect rulings (Dec 16) — five housekeeping items cleared to ship (Sam's message in session S822, about 22:00Z, verbatim):

1. CVC live (6 of 16): update kb/cdc_integrations.json (cvc -> status "live") and commons_front.js so the Interconnectivity card reflects PR #4867 ("Listed on CVC" on CPL Pathways cards and course sidebar, browser lookup storing nothing; 115 colleges have a CVC id, 3 aren't in CVC's filter).
2. Group H false blocks + census fix + Ohlone: re-point the CurrIQunet census reader at the public report URL so challenge-page dashboards (Victor Valley, Berkeley City) stop reading as sign_in; load public outlines for Victor Valley (842 courses, AllFieldsReportByEntity reportId=270), Napa Valley (445 courses, 711 public committee PDFs), and Copper Mountain (192 courses, reportId=148), matching to COCI by subject and number; remove Copper Mountain from the parked export-wait list; and run a browser capture on Ohlone (curricunet.com/ohlone/search/course/) to check whether its outlines print SLOs. That leaves Pasadena City College as the lone true sign-in.
3. COMIS Program Course File weekly fetch: uncomment the Sunday cron (23 8 * * 0) in .github/workflows/program-course-fetch.yml and update the stale July failure note on comis_datamart in kb/cdc_integrations.json (Dec 13 run 49140859548 succeeded).
4. Interconnectivity card & registry cleanup: allow a "not needed" status in kb/cdc_integrations.json so kb/reference/commons_card_goals.json can measure "Ruled not needed" and "Blocked"; clear the stale "ACE recommendation text not stored" wording in commons_front.js (105,412 rows / 26,366 exhibits are stored in Supabase map_ace_catalog_cr — what remains is matching to rows); update MAP CR ID line to "the MAP team is adding it"; and remove Malone's name from public wording in commons_front.js (lines 4518 and 4616 -> "ask the MAP team" / "the MAP team's new exhibit module").
(Full line-by-line old->new wording is in /workspace/connect-notes/20261215-connect-stuck-lines.md. Check ASSIST v2 is also cleared by Sam on ASSIST terms; Connect is handling that PR separately.)

**Notes.** The file he names, `/workspace/connect-notes/20261215-connect-stuck-lines.md`, is not in a cloud session's
container (it is on another machine or session's disk): ask Sam or the Connect session for it, or work from his summary
above. Item 2 is collection work under the Collection rules and Rule 10 (loads with receipts); items 1, 3 and 4 are
small code and registry edits; ASSIST v2 is handled by the Connect session's own PR. Lane pointers: `commons`
(Interconnectivity card, items 1 and 4) and `program-requirements-harvest` (items 2 and 3).

## Decisions Sam made this run (each has a live `cpl_memory` row)

1. **Stories (2026-12-16):** photos *"come in zoomed with no room to crop (or zoom out)"*; *"many of the college logos
   come in too small"*; *"we also have some new stories on the map website that aren't in the list yet"*; **RULED:**
   *"kristen will be managing this page and will begin loading any new stories to the manager before anywhere else"*
   (`r-kristen-manages-stories-loads-manager-first-sam-2026-12-16`).
2. **Batch-1 disciplines:** PHIL M1056 keeps Philosophy and also lists Religious Studies; CRIM M1213 keeps
   Administration of Justice and also lists Public Safety; BUSI M1378 moves to Office Technologies and also lists
   Business; INDT M1129 moves to Aviation; then *"tag the other religion courses under PHIL with RLST"* (ten more
   cards), and *"make PHIL M1095 Philosophy primary with RLST secondary"* (done 21:58Z: one guarded UPDATE of the July
   machine row, before-value on the receipt; 44 rows in cohort `sam-rulings-s822@bot`; 12 religion cards tagged). Standing: religion courses under PHIL keep PHIL primary with RLST second; all BSOT courses stay together in
   BSOT; never change a college's local subject code
   (`r-batch1-four-discipline-rulings-and-secondary-tags-sam-2026-12-16`; his words in
   [`sam_rulings`](reference/sam_rulings.md)).
3. **College Activity and Goal 2 (follow-up ask):** the Veteran Sprint card's *Basic training credit* becomes the real
   Goal 2 count; each college's standing on the row, filter and export; the card styled like the newer dash tables
   (the `map-custom-reports` lane, *IN FLIGHT*).

**Session decisions (yours to revise):** the Programs gate counts a program a curator grabs by hand; the story frame's
`v` 2 marks a person's framing, and only that travels to the public heroes
(`d-story-photo-show-whole-photo-and-logo-box-s822`). Other memory rows: `m-four-website-stories-drafted-s822`,
`p-ci-fast-job-has-no-pillow-s822`.

## Docs to read, in order

1. Rule 8's query: tags `commons`, `my-cpl-stories`, `map-custom-reports`, `discipline-crosslist`, `program-requirements`.
2. Lanes: [`map-custom-reports`](reference/lanes/map-custom-reports.md) (the last two paragraphs),
   [`my-cpl-stories`](reference/lanes/my-cpl-stories.md) (*Next*, the S822 bullets),
   [`commons`](reference/lanes/commons.md) (*Status*), [`discipline-crosslist`](reference/lanes/discipline-crosslist.md)
   (the S822 paragraph).
3. Lessons *S822*: `ci_merge_lessons`, `commons_lessons`, `my_cpl_stories_lessons`.

## Priority work (from the lanes' NEXT lines)

0. **Sam's Connect rulings** (the section above): items 1, 3 and 4 as small PRs; item 2's loads with receipts.
1. **map-custom-reports:** review drafts #4946 and #4947 and mark them ready. After the 04:57 UTC MAP Custom
   Report load, confirm `default_credit_detail` cells read as a local course and units (null on all 118 rows at
   21:30Z); never dispatch that load at midday.
2. **my-cpl-stories:** after #4940 merges, confirm photo fit and logo size on a real story after the next Stories
   sync, and tell Sam. The four new Drafts need a headline, a short story and a permission (a person's work).
3. **commons:** #4937 merged; read the rebuilt Priority List (*Disciplines to confirm* first, the second mapped
   remint after it); read the next daily audit for the ruled cards' scores and the to-confirm count (not yet seen).
4. **discipline-crosslist:** the two moved cards (BUSI M1378, INDT M1129) keep their M-IDs until a re-mint under the
   playbook; PHIL M1095 is done.
5. **commons, hunt rows:** night runs write hunt rows only through `kb/hunt_rows.py` (#4935 merged).
6. **program-requirements-harvest:** the reader writes "and" for Sierra's lab pairing (#4930 merged), the ten records
   recheck Dec 23; the Thursday Dec 17 rotation; the capture waves' recheck Dec 18; S819's night list (Sierra 10808 and
   12059, Southwestern 08156, Taft 30281 to 30283) in `session_821n_2026-12-16.md`.
7. **common-subjects-reference:** file the three statewide decisions (KIN to KINE, ART to ARTS, CHICANO to ETHN;
   recheck Dec 18); then the code-only titles with no recorded print form.
8. **cer-procedures:** the subject carry at the source (a `kb_curation` write, Rule 10); the next nightly's CNST count.
9. **Carried, each with a NEXT:** `library`, `governance-team-enablement`, `implementation-funding` (another live
   session holds the funding calculation files: stay off them), `my-college-action-page`.

## Patterns and safety

- When every PR fails one check and `main` does not, compare the pinned data with the tree; it happened twice in two
  sessions.
- Count live cards through the auditor or the curation overlay, never `kb/coci_minted_courses.json` alone.
- Guard an optional import in a test and print the skip; the quick CI job has no Pillow.
- A test pins seeded keys, never every story a person may add.
- The Supabase write guard refuses `replace()` in a data statement; the vault's merge guard wants comments and reviews
  read in a separate call first.
- Wiki candidates, flagged not written (`/wiki-ingest`): a Stories system page (who manages it, where a story enters,
  what the sync carries); the rule that religion courses stay under Philosophy with Religious Studies second.

## Let go at sign-off

S822 holds PR subscriptions to #4937, #4940 and #4945 and one check-in (`trig_01Y1jZuYxjrPJdcAuEXNcZvm`); it drops
them at sign-off and holds no artifact watch.

Next moniker: **SkyGodwit**.

> *Greetings, you are SkyGodwit (Session 823), see SkyDunlin's handoff — docs/session_823_handoff.md — let's keep
> rolling with our queue.*
