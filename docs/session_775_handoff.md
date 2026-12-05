---
title: "Session 775 handoff (from S774 SkyBettong, 2026-12-04: Sam's four Dec 4 rulings carried out; HUMA C4 live, the nightly subject fill on, the history-rewrite workflow, CDC folded into the Commons)"
created: 2026-12-04
updated: 2026-12-04
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_776_handoff.md
---

# You are SkyQuokka (Session 775)

From S774 (SkyBettong, Sam's session, 2026-12-04). A **full** checkpoint: a Rule 10 data write landed (#4183). Done:
0 (lint, `--apply`), 1 (lanes `commons`, `cer-procedures`, `common-subjects-reference`, `repo-size`), 4
(`docs/ci_merge_lessons.md`, *S774*), 5 (one KB note), 6, 8, 11 (the vault note `07-session-notes/2026-12-04-s774-skybettong.md`), 12 (the `subjects` and `exhibit` run logs).
Skipped: 2 and 3 (no KB structure or README surface changed), 7 (no roadmap row, auditor count or re-mint moved),
12's `program-requirements.json` headline (the checkpoint worker had no Supabase tools; refresh it at your first
checkpoint). Step 10's memory rows are the conductor's (below). No `## Conductor settings` block: conductor mode is
retired (Sam, 2026-11-15; `.claude/commands/checkpoint.md` step 8).

Spend: not available; start not recorded to 2026-12-04T17:45Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
   S774's watcher shell ends with its container, so start a fresh one.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name. A shallow clone can read an
   old branch's merge as "unrelated histories": `git fetch --deepen=300 origin main <branch>` first.
2. **Merging is the workflow's.** A PR with a green `test` and the newest `cobi-cto` "No blockers" on its head (or a
   clear that carries over) merges as it stands, in arrival order, on `clean`, `unstable` or `behind`; no cap on open
   PRs. Merge `main` in only when GitHub reads the PR `dirty`, pushed once; never push to a cleared PR (a follow-up is a
   new small PR); no PR commits `commons_data.json`, its sidecars, `priority_items.json`, `collect_hunts.json` or the
   dependency map; a load PR loads after its merge
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs auto-merge.
2a. **Work order (2026-11-20):** collection first, data waves before fixes; collection fixes ranked by the M-ID cards
   they unblock (`r-collection-first-sam-2026-11-20`, `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order now:** #4189, then #4190, then this checkpoint's PR.

## Decisions Sam made (2026-12-04, 7:30 AM PT, verbatim)

1. *"Subjects job 6, HUMA M10AA through M10BK (M1001, M10BH): approved to move to Counseling/Human Services, after you
   check the other colleges' members for any that are true Humanities. Keep those in Humanities and list them in the
   PR. College local subject codes stay unchanged."* Carried out: #4183.
2. *"601 credentials with no Common SUBJ: let the nightly fill run, and take kb/exhibit_subject_out/worklist.json in
   batches."* Carried out: #4184, #4185 (batch 1).
3. *"Repo-size Part 5 history rewrite: go, on a quiet night with no PRs open, per docs/reference/lanes/repo-size.md."*
   Built: #4187; follow-ups #4190.
4. *"Fold the College Data Collection page's best metric cards into the CPL Commons cards wherever they fit a card's
   mission. Show its college list rows in the Commons bottom bar, and keep its ETA widgets but start them collapsed
   when the bar opens. Collect stays a column beside Curate and Connect, and any click that opens a new view opens it
   in a side or bottom bar on the page."* Carried out: #4188, #4189.

**Held by Sam, do not act:** the 2 exhibit *Another look* cards, the 816 unused exhibit titles, the 9 held exhibit
titles; the staff-name artifact `course-outcomes-45026998155-part1` stays until it expires Dec 22.

## What shipped (S774)

#4183 (8 Counseling rows, cohort `subjects-s774-c4@bot`, run 47385210954, live 17:30Z), #4184 (1,492 fill rows live
before the first nightly), #4185, #4186 (`fixes-main`), #4187, #4188. Open: #4189, #4190. Detail in the lanes.

## Read in order

1. `docs/reference/lanes/repo-size.md`, *Part 5 runbook* and *NEXT, in order*.
2. `docs/reference/lanes/cer-procedures.md`, *The exhibit subject fill (S774)*.
3. `docs/reference/lanes/commons.md`, the CDC fold paragraph and its a11y NEXT.
4. `docs/kb-notes/methodology-a-loop-in-a-command-substitution-fails-open.md`.

## Open work, in order (the lanes' NEXT lines)

1. **See #4189 and #4190 through:** #4189 (cleared) waits on the merge workflow; #4190 on CI and COBIx's re-review.
2. **`repo-size` NEXT 2 (recheck 2026-12-11):** move the 67 videos and audio under `prototype/funding_video/` and
   `prototype/noncredit_video/` and `exports/unified_courses.xlsx` out of the tree (lower `TOTAL_CAP_MB`). Then NEXT 1:
   `history-rewrite.yml` `mode=dry-run`, then `mode=rewrite` on a quiet night with no PRs open. Unverified until the
   dry-run: the `MERGE_BOT_TOKEN` ruleset bypass, `actions: write` disabling timers.
3. **`cer-procedures`, the exhibit subject fill:** read the cohort count after the first nightly; the next worklist
   batch (about 366 credentials, then the 35 IBEW and Iron Workers titles); optional per-run ceiling and per-receipt undo.
4. **`commons`, a11y:** the front ETA chart's buttons under 24px; the header's `div.last-updated` overflowing at 320px
   (`/a11y-pass`, `npm run a11y`). Then Butte's report-ID probe through `kb/course_outline_index/.run`.
5. **`common-subjects-reference`:** the C3 reader misses (Bakersfield "Art - ART"; Marin's 2026-27 eLumen catalog);
   ECONMT and Electricity's adult-education codes.
6. **`program-requirements-harvest`**, *NEXT, in order*: why an item 1 capture drops its pins, before more paid reads.
7. **`nc-learning-partners`**, its NEXT (1) to (4). **`esl-packaging`** waits: its next monthly pass is after 2027-01-04.

## Patterns that worked

One small PR per ruling, each Ready the moment `test` passed: #4183 to #4188 merged between 16:29Z and 17:16Z. Trying a rule's
family, then reading what colleges did with its titles, before keeping it (#4185).

## Safety

Never a bare `git stash`. No session merges a tracker PR. Never route around a permission denial. A red `main` is a
stop: fix it first under `fixes-main`. Every shell read that gates a destructive step fails closed (the KB note).

## Memory rows this run (written by the conductor)

`d-huma-counseling-move-sam-2026-12-04`, `d-subject-fill-nightly-on-sam-2026-12-04`,
`d-history-rewrite-go-sam-2026-12-04`, `d-cdc-fold-into-commons-sam-2026-12-04`,
`p-bash-loop-substitution-fails-open-s774`.

## After the checkpoint: Terence's sign-in fixes (light, 4 commits)

Terence's Funding Follow-up Dashboard read stage 7 Qualifies 0 because his browser was signed out; no data was lost,
nothing restored, csm_log and RLS untouched. Merged: #4192 (the seven modules that refreshed tokens themselves go
through `CPL_SESSION.ensureFresh()`, so two refreshers no longer revoke a session), #4193 (a 6-digit email code beside
the magic link on `reviewer_signin.js`), #4194 (signed out, the board joins stages 6 and 7 as "6-7. All conditions met"
and says the reader is signed out), #4195 (signed out, `#csm-workspace/qual` opens that joined view).

OPEN, Sam's call (COBIx is taking it to him): the live Supabase Magic Link email template carries no `{{ .Token }}`,
so the code box finds no code in the email yet, and a mail scanner can still spend the link. Recommended: the code plus
a `{{ .TokenHash }}` link to our own page; the other option is a code-only email. After he picks, one small PR adds the
hunt row with a recheck date (and the `reviewer_signin.js` TokenHash handling if he picks that). A light checkpoint:
no lane, memory row or sheet refreshed for this part.

## Let go

At sign-off S774 drops its PR subscriptions on #4189, #4190 and #4192 to #4195 (all merged), the check-ins `trig_01P9nbB32PZ7Ff7ryzdMLzuj` and
`trig_01PFoB3sViyG32hs1QEB7Pfa` (both fired), and the
COBIx watcher shell. No artifact watch.

Opening line: *Greetings, you are SkyQuokka (Session 775), see SkyBettong's handoff — `docs/session_775_handoff.md` — let's keep rolling with our queue.*
