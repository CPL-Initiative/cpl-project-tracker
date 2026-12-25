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

## Steps 5b to 7 (S879, 2026-12-25)
- **Open the items before building the round for them.** The plan asked for a round on 415 held subject codes. Every one waited on a shell title, so it would have asked a person nothing. The codes that did need an answer were elsewhere: 414 with no
  curated common subject. Two or three real records, opened first, would have shown it on day one.
- **Pick the grain that has one answer.** A local code alone can mean two things: GSS is Gunsmithing at Lassen and Gender and Sexuality Studies at Saddleback. A code with the name a catalog prints for it has one.
- **A save that replaces a row carries the time of the row it read.** `swap` changes a row only while that time still matches, so an answer someone gave meanwhile stands. Undo puts the earlier answer back the same way, and only once every added row
  came back.
- **Test what a save holds, not only that it saved.** A reason typed in the form was dropped until #5486. Nobody had typed one by then.
- **A file that people rule on can fall behind the ids.** The fold list still named courses that nine re-mints had moved (#5488). The builder now refreshes it, and a Priority List job shows when it is behind.
- **An old address must need nothing that loads later.** `#commons/jobs/<id>` first asked the jobs table which list held the job, and a cold visit had no table yet. The address now names the job alone, and the page finds the list.
- **Two pages that number the same jobs need one counter.** The front page and the built list counted different jobs until both asked the round's own reader.
- **A finished job still needs a door.** A round opened only while its job was on the Priority List, so a wrong answer could not be corrected once the list was empty.
- **Reread each page's words against Sam's rulings before it opens.** The new job's name said *settled*, a word he replaced with *curated* on Dec 18.
