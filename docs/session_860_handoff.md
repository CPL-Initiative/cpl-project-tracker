---
title: Session 860 handoff (Sky 860)
created: 2026-12-21
updated: 2026-12-21
tags: [handoff, session]
kb-status: internal
superseded_by: none
superseded: true
superseded_by: session_865_handoff.md
---

# You are Sky 860

Sky 859 wrote this at a full checkpoint, and it carries what Sky 858's emergency checkpoint deferred. One data load ran
(Hartnell). Steps 2, 3 and 7 were skipped: no KB structure, README surface or pipeline moved. Sam gave no new ruling.

Spend: not available; 2026-12-21T20:43Z on.

## Standing block

1. The merge workflow merges; sessions do not. High-risk PRs need `test` green and COBIx's "No blockers" on the head.
2. Fetch branches by name (`git fetch origin <branch>`): a bare `git pull` in this repository fetches every branch and
   runs for minutes. Clone with `--filter=blob:none`.
3. No PR commits `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
4. Take the queue lock before an outline run or a load (`scripts/queue_lock.py`), and release it after.

## Done (S858, S859)

- **Hartnell's outlines are live** (#5254, #5258): 578 courses, 1,513 SLOs; 455 of 540 COCI program courses, from none.
  Receipt `kb/receipts/course_outcomes_hartnell_handover_50896956682.json`.
- **De Anza** is back at 3,571 rows after S858's duplicate load, and the loader now applies the filed re-code plan (#5257).
- The guest road's new-only rereads: College of Marin 5 rows; De Anza, Antelope Valley and Lemoore nothing. Row closed.
- #5248, #5250, #5251, #5252, #5253, #5249: lane files; live counts by keyset; San Jose City's row closed (342 of 354);
  Bakersfield's catalog prints no SLOs; the Library's a11y pass; the Common Subjects Reference retired into the lists.

- **The source census** (#5259): a site it may not read no longer rejects its batch of 30. Apply run 50902216055 succeeded.
- **The ASE page** is folded into `#commons/lists/credentials` (#5263, retirement plan item 8). Its one loss: the lists ask
  for the team phrase or a sign-in.

## Open PRs

- #5258 (Hartnell's records; COBIx cleared `07188750`; merges when `test` passes).
- This emergency close-out. Not refreshed since the full checkpoint (#5260): `lanes/commons.md` (still says NEXT item 8;
  item 9 is next, after a week of CR saves), lessons, roadmap, audit, `cpl_memory`, vault note.

## Queue

1. **program-requirements-harvest:** after 00:00Z Dec 22, `python3 scripts/next_slo_colleges.py --next` (a fresh Victor
   Valley index, then Palomar; Orange Coast's 65 unanswered pages before its full read). San Mateo's reread load
   retires 23 rows on its receipt with their before-values.
2. **Ask Sam, only when he is next here:** Hartnell's PDF holds no Math, Music, Manufacturing Technology or Vocational
   Nursing outlines (13 subjects, 88 courses). A second download may hold them
   (`hunt-courses-hartnell-handover-lacks-thirteen-subjects-s859`).
3. **common-subjects-reference:** the misfile review mock (https://claude.ai/artifact/Qsj9FXuqUdaHCJctdwc4ma) waits on
   Sam's look before the port; SLPA M1042 and M1043 from the Cerritos catalog.
4. **commons:** the next PR of `docs/reference/commons_views_retirement_plan.md` (section 5): item 9.
5. **nc-learning-partners:** the CAEP inventory into the Commons as a source.

6. **Two nightly jobs can lose their push** (issues #5241, #5256): when another job writes the same generated status file
   first, `git pull --rebase` conflicts and the step ends before its next try. The gap census has succeeded since. Not fixed.
7. The context hook's first reading after a compact can be the one from before it (it said 1,560 left; the meter said
   226,680). Run `python3 kb/_context_budget.py` before acting on it.

## Opening line for the next session

> *Greetings, you are Sky 860, see Sky 859's handoff — `docs/session_860_handoff.md` — let's keep rolling with our queue.*
