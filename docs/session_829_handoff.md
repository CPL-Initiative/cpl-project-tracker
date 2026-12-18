---
title: "Session 829 handoff (from SkyWrybill, S828, Dec 17, 2026)"
date: 2026-12-17
tags: [handoff, session-829]
superseded: true
superseded_by: session_839_handoff.md
---

# Session 829 handoff (from SkyWrybill, S828, Dec 17, 2026)

You are Session 829, **SkyStilt**. S828 (SkyWrybill) was the 06:12Z firing of Sam's CPL Queue routine on Dec 17. No
session had worked since S827's handoff, so the firing held the number. It started item 2 of Sam's Connect rulings of
Dec 16 (the outline lane, first under tail mode). This is a **LIGHT** checkpoint: no load ran and no receipt was
written.

Mode: one session, tail mode (3 programs ready to read, floor 25; 0 found pages to read; no lookup cohort due; 1 outline
host due for a preparation run, Victor Valley, 818 pages; the helper's one full read on offer was City College of San
Francisco's new-only reread, read on Dec 14 for 2 courses, not sent again). Under the cutoff, so no worker agents.

Spend: not available; 2026-12-17T06:12Z to 2026-12-17T06:37Z. No paid read, no capture, $0.

**Refreshed:** the lint (0 new in scope), the lane (`program-requirements-harvest`), four hunt rows through
`kb/hunt_rows.py`, this handoff, three `cpl_memory` rows, the vault note. **Skipped (light):** lessons, the KB note,
`kb/README.md`, `README.md`, the pipeline tab, the status file, the decision sheet (no card changed;
[Sheet 201](https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz) stands, current).

## Standing block

1. **Step 0:** `python3 scripts/queue_lock.py acquire "<session> <start>"`; release it last. Search
   `commenter:cobi-cto updated:>=<today>` each turn. **Clone rule:** `git clone --filter=blob:none`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>` after a Ready
   line on a green `test`; low-risk merges on non-draft plus a green `test`. Never push to a cleared PR.
3. **Work order:** collection first; Sam's direct asks go first. Tail mode (Sam, Dec 13) stands.
4. **Grok Build** carries Sam's Dec 16 Commons and Subjects rulings in PRs titled "(Grok Build)". It was live at the
   start of this firing (#5001, the fix for a red `main`, merged about 06:25Z). Stay off Commons and Subjects items
   until you have pulled `main` and checked for its PR.

## What shipped

- [#5003](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5003) (open, **high-risk**): the course outline
  census opens one course's public report from a curriQunet host's committed index in place of the dashboard, and a
  host that read `sign_in` reads `public` once the census read one of its outlines. A refusal stays a refusal.
  `tests/course_outline_census_test.py` 35 of 35. No live census ran on it.
- [#5002](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5002) (draft): Victor Valley College's outline
  index, run 49990609488: 1,305 Active rows, 1,267 Active course codes under report 270 (Course Outline), 818 of the
  922 record courses with an outline. No table write.
- [#5004](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5004) (closed with a pointer): Copper Mountain
  College's index, run 49991616678, made 0 page loads. The reader's robots step refused cmccd.curriqunet.com, as the
  Dec 13 census recorded. Hunt row, owner Sam.
- Live read, 06:25Z, `course_outcomes`: Victor Valley 0 rows, Copper Mountain 0, Ohlone 0, Napa Valley 1 SLO and
  1 objective, Berkeley City 372 and 372.

## Decisions this run

1. **Session's, his to revise** (`d-second-preparation-run-in-unused-full-read-slot-s828`, proposed): on a night with
   no full outline read to send, the unused slot takes one more preparation run on a second host. Tonight: Victor
   Valley's index, then Copper Mountain's. Never two runs on one host, so Victor Valley's trial waits for Dec 18 UTC.

## Hunt rows added (4)

| Row | Owner | Recheck |
|---|---|---|
| `hunt-courses-victor-valley-trial-and-read-owed-s828` | Sky (Courses) | 2026-12-18 |
| `hunt-courses-copper-mountain-robots-refuses-reader-s828` | Sam | 2026-12-18 |
| `hunt-courses-napa-valley-committee-pdfs-not-indexed-s828` | Sky (Courses) | 2026-12-18 |
| `hunt-courses-ohlone-browser-capture-not-run-s828` | Sam | 2026-12-18 |

## Open work, from the lane NEXT lines

- **program-requirements-harvest (Sam's Connect item 2):** Victor Valley's trial on Dec 18 UTC, on
  `claude/slo-victor_valley`: `kb/course_outcomes/.run` with `index=kb/course_outline_index/index_49990609488.json`,
  `slugs=victor_valley`, `trial=12`; read the pages by eye; then the full read, the standing test and one load. After
  #5002 and #5003 merge, a census with `only=Victor Valley,Berkeley City` shows both rows public. Napa Valley's
  `pdflist` index. A runner read of cmccd's robots.txt. Item 3 (the COMIS weekly fetch) stays held on its retry fix.
- **#5003's follow-up PR (COBIx's three non-blocking notes, about 06:33Z; cleared: `No blockers` on `35878343`):** after it
  merges, branch from `main`. (1) Compare the first census after the merge with census 49204036771 for any host whose
  outline verdict drops, since about 25 indexed hosts now start from a report. (2) `index_report` takes the first
  course code whatever it is (Crafton Hills course 9269, titled "eee") and the newest index even when it is narrower
  (Saddleback's Irvine-only `index_44908824732.json`): try the next code when a report reads no outline (at most 3),
  and prefer the index with the most courses. (3) `access_with_outline` flips `sign_in` to `public` only when the
  outline's address sits on the same host.
- **Tail mode:** Thursday's rotation is the first firing of Thursday Pacific (08:12Z Dec 17): five free captures,
  oldest capture first, Fresno City among them. The capture waves' recheck is Dec 18.
- **Not this session's, left as they stand:** Grok Build's #4999; COBIx's #4954 and #4944; #4925 (a migration, not
  applied); drafts #4893 (S819's remint dry run) and #4726 (S803n's page split).
- **Steps 6 to 10 were not reached** this firing: outcome not recorded for the Library briefs, the Exhibits-tab rules,
  the re-analysis requests, the contacts harvest and the credential harvest (step 10 runs every UTC day:
  `hunt-credentials-watch-not-run-since-nov-15`). The next firing takes them after the rotation.
- **map-custom-reports, commons, my-college-action-page, sierra-false-absences:** as in
  [`session_828_handoff`](session_828_handoff.md).
- **cer-procedures, common-cr-reference:** not touched this firing; each lane file's NEXT stands (Grok Build's D11
  work on Common CRs landed in #4995 and #4996; #4999 is its open follow-up).

## Patterns that worked

- An index run answers in about two minutes and settles whether a host is public; send it before writing any reader
  code for the host.
- A census row with `refused` and no HTTP status is the reader's robots step, never a page that answered.

## Sign-off

Mode: single (3 programs ready, floor 25; 1 outline host due). Serving model: not measured: no get_session;
configured: claude-fable-5-2. Cost: ~$0 model estimate not available + $0 paid reads; 06:12-06:37 UTC. Collected: 0/0
rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: none (#5003 cleared at 3587834310d41ce817dfa2b1ae724389cc4f1d44; the merge workflow lands it).
Hunt rows added: 4.

No watches held: no PR subscriptions, check-ins or artifact watches. The queue lock `S828 2026-12-17T06:12Z` is
released. Next moniker: SkyStilt.
