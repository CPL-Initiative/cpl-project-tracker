---
title: "College Collections (CC): lessons"
date: 2026-12-25
updated: 2026-12-25
tags: [lessons, commons, college-collections]
artifacts:
  - commons_canonical_lists.js
  - commons_jobs.js
  - commons_save.js
  - commons_addresses.js
  - scripts/cc_link_map.js
  - tests/commons_job_round.test.js
related:
  - docs/plans/college_collections_plan.md
  - docs/plans/college_collections_brief.md
  - docs/reference/lanes/commons.md
---

# College Collections (CC): lessons

One view for the Commons, built in small steps from Sam's approved mock (2026-12-25). What each step does is in the [plan](plans/college_collections_plan.md); this file keeps what the building taught.

## Steps 1 to 5 (S879, 2026-12-25)
- **Read the code that saves today before trusting a brief's save place.** The brief sent a *confirm* to `_SUBJ_DISC::`. That row files a local subject code at every college. The Courses list's own confirm writes one row a course, which is what the
  round needed, and COBIx agreed on #5481. A wrong row there would have changed a statewide map.
- **Put a job's rules in data on the second job, at the latest.** The first round had `misfile` written into the page. The second and third moved each rule (items, answers, facts, words, fresh read, rows) into the job's own entry in `commons_jobs.js`.
  The page's half now names no job, and the same move let the front page drop its own readers.
- **An insert-only save guards one key, not one fact.** A course can hold a confirm under either of two fields, so `ignore-duplicates` on one still needs a fresh read of both.
- **Undo is a snapshot plus a save time.** Each step keeps the queue as it was, so nothing is patched back by hand. A row is taken back only while it still carries the time of that save, so a later save on the same course stays.
- **Rows that must land together need the same columns.** `commons_save.js` sends rows with a save time and rows without in two requests. A ruling and its subject went out apart until a test read the request itself.
- **Two readers of one ruling must agree on the empty case.** An *also list* with no subject left rules nothing. The Python reader knew; the page's did not (COBIx, #5482).
- **Say what the list beside a round can show.** A subject counted 42 courses while the list held 37, because five had no local course left. The line now counts both.
- **Break each guard once.** Removing a guard on purpose showed which tests watch it. Every guard in step 5b fails at least one check when it is gone.
