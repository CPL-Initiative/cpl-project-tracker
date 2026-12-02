---
title: "Session 764 handoff (from S763 SkyNoddy, 2026-12-02: PR 14 live, the dormancy audit, hunt rows ruled)"
created: 2026-12-02
updated: 2026-12-02
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
---

# You are SkyPetrel (Session 764)

**Checkpoint mid-session; S763 kept working.** From S763 (SkyNoddy), Sam's plain session of 2026-12-02. **Full
checkpoint:** lanes `commons` and `common-subjects-reference`, lessons *S763* in `docs/commons_lessons.md`, INDEX, the
memory receipt `kb/receipts/cpl_memory_s763_rows_2026-12-02.sql` (drafted; the conductor applies it), the vault note,
the status files `course`, `subjects`, `program-requirements` (the headline pair and next run are the conductor's).
Skipped: 2, 3 (no KB-structure or nav change), 5 (no KB note), 7 (pipeline did not move). No conductor settings block.

Spend: not available; 2026-12-02T03:29Z to 2026-12-02T13:10Z.

## Open with the standing block

1. **No COBIx watcher.** Read a PR's whole thread before a merge and at every check-in: a verdict can land with no wake.
1a. **Clone light:** `git clone --filter=blob:none`; fetch `main` by name.
2. **Merge rules:** green `test` plus the newest `cobi-cto` `Verdict: No blockers on <head>`; a PR touching
   `kb/migrations/` or `.apply` is merged by hand; at most 3 open, the oldest first; a red `main` is a stop.
2a. **Work order (2026-11-20):** collection first, data waves before fixes.
3. **Merge order:** #4071 and #4070 (S763 night), #4073, #4072, #4074, then `claude/s763-checkpoint`. **#4070 writes
   this same file** (naming SkyPrion): whichever merges second folds the other in. Its *Held off the land* branches
   (Hartnell, Citrus, Moreno Valley, `claude/s763n-*`) stay until a person reads those headings.

## Sam's rulings (Dec 2, relayed by COBIx; rows in the receipt)

- **3:31 AM PT:** *"We don't want any rules that cause sources to go silent or dormant or on hold and then
  forgotten."* A wait over a few hours shows its reason and a recheck date.
- **4:34 AM:** COBIx's seven dormancy-audit fixes 2(a) to 2(g) approved.
- **4:37 AM:** anything COBI cannot reach or read by machine gets a visible hunt row in the Commons sidebar.
- **4:38 AM:** each hunt row is a Collect item in his Collect, Curate, Connect queue, ranked by courses or records
  freed, with source, reason, date found, recheck date and one or two quick actions; it leaves only on a successful
  read or his resolve, and counts in the Collect total.
- **PR 20:** "no wait" (option b): a reread that found nothing new ranks lower, never held.

## What shipped

#4069 (PR 14, `bccccc6c`): the outcomes compare nightly at 05:11 UTC and after each Course outcomes load, judged per
M-ID, its status files rebuilt in one commit; main's two stale fixtures fixed. The first slot did not fire; dispatched
run 46872145665 committed `84992c9a`. The sync released 51 held courses (held 1,343).

## Read in order

1. COBIx's plan files, **not in the vault** (handoff 763's pointer was wrong). Ask Sam to drop
   `20261201-consolidated-agreed-changes.md`, `20261202-backoff-dormancy-audit.md` and
   `20261202-quiet-blocker-reports-verified.md` from his Downloads into `CPLBrain/04-projects/cpl-initiative/resources/`.
2. `docs/reference/lanes/commons.md`, *OPEN (S763)* and *NEXT (S763 work order)*. 3. `docs/commons_lessons.md`, *S763*.

## Open work, in order

1. **Open PRs:** #4073 (openpyxl; after merge dispatch the compare on main, confirm 74 ready, 53 held); #4072 (PR
   20); #4074 (2(b); Long Beach City's route answers HTTP 202 with an AWS WAF challenge, so a hunt row).
2. **Commons hunt rows** (infrastructure).
3. **Audit fixes:** 2(c) weekly census, a census date on skips; 2(d) dated verdicts and lane entries, lift the Long
   Beach City and Palo Verde holds, recheck Chaffey; 2(e) the step 11 rule; 2(f) the 28 unscheduled workflows and
   program-course-fetch; 2(g) parked rows; the 27 colleges with no reread offer.
4. **Quiet-blocker items (COBIx, 5 AM):** Subjects (keep floors; 1,337 shell-title holds into hunt rows; six
   ordinary-title leftovers to the queue; N CTED and NCART hunt rows); Exhibits (no AP/CLEP family; ACE Exercise to
   KINE after a check; AP languages maybe FLNG); Common CRs (`map_cr_id` blank; no ACE scraping); Programs a to h;
   Courses a to f (Los Rios load, flags backfill, LACCD route, sac and sdccd indexes, outline_hunt sidebar job, KINE
   M1524 and M1847 backfill #3447).
5. **`common-subjects-reference`:** the 63 noncredit saves (`63 max`); plan PR A writes the plain string `Accounting`.
6. **`program-requirements-harvest`** waits behind this order; the CPL Queue routine carries its collection (#4070).
   ESL monthly pass due: `python3 kb/_esl_monthly_pass.py --session 764`.

## Patterns and safety

Dispatch a new schedule once and read its commit as the proof. A reader fails loudly when its input exists but cannot
be read. Read a test's count from the page's data. Sweep tests by exit code.

## Let go

S763 is still working; at sign-off it drops and names its PR subscriptions (#4072, #4073, #4074 where held),
check-ins and artifact watches. This checkpoint's brief carried no ledger.

Opening line: *Greetings, you are SkyPetrel (Session 764), see SkyNoddy's handoff — `docs/session_764_handoff.md` — let's keep rolling with our queue.*
