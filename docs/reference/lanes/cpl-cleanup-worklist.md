---
title: "CPL clean-up worklist — lane state"
created: 2026-08-28
updated: 2026-12-24
tags: [reference, roadmap-lane, cleanup-worklist]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# CPL clean-up worklist

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
section for a session. **What the lane is:** what to fix in the CPL data in MAP, in what order, and who fixes it. It is built for the
Customer Success team.

**Kept elsewhere:** the method and the rules for each class are in [`map_cleanup_worklist`](../../map_cleanup_worklist.md), whose
counts are August's; the student records behind it are the [student detail lane](disposition-grain-student-detail.md)'s.
**History, closed:** this lane as it stood before the sweep, in [`roadmap_archive_11`](../../roadmap_archive_11.md).

## Status

- ✅ **Two lists are live on the MAP Data Quality tab** (`map_cleanup_views.js`): the worklist, by college and class, and the Credit by
  Exam guidance, by ACE exhibit. Both are rebuilt every night and are read only: *COBI is where you find out what to change; MAP is
  where you change it.* The guidance list, which the old lane called invisible, is the second one.
- ✅ **All five classes are present.** An audit reported on 2026-09-05 that classes 1 and 5 had dropped out; both are back.
- **Counted on 2026-12-24** in `map_cleanup_worklist`. Read the table for today's figures.

| Class | Rows | Colleges | Where it sits |
|---|---|---|---|
| 1. Cannot yield credit | 18,724 | about 107 | One rule for each college |
| 2. Transcribed with no units, from a batch upload | 13,071 | 5 | Los Angeles Pierce and Merced hold 99%; the upload is what needs repair |
| 2. Transcribed with no units, one at a time | 1,071 | 8 | Row by row |
| 3. Applied with zero units | 730 | 15 | Long Beach and Chaffey hold most |
| 4. Waiting in the approval steps | 2,374 | 50 or more | The first step, initiator, has 1,158 at 10 colleges |
| 5. Credit by Exam, course named | 1,984 | 101 | Can be offered to students now |
| 5. Credit by Exam, no course named | 6,063 | 106 | Needs the exhibit's title first; the MAP team's |

- ⚠️ **Three colleges with work have no contact to call** (12 in August).

## Decided

- **Class 5 is offered to students as Credit by Exam, never closed in bulk** (Sam, 2026-08-20). The one reason to close a row is a
  college that does not permit an exam for that course.
- **An offer names a course to challenge.** Without one it says only *you may request an exam*, which every student can already do.
- **COBI guides, MAP holds the change** (Sam, 2026-08-20): no status, check-off or notes on these lists.
- **The team opens them with the team phrase, not reviewer access,** which would also open student records and the access list. The
  lists are internal and hold small counts, so they never go on a public page.

## What we learned

- **Rank by decisions, not rows.** The largest class by rows was two phone calls.
- **Read a class's own text before writing one instruction for it.** 5,311 rows nearly got a refusal's instruction when ACE had only
  deferred ([note](../../kb-notes/methodology-a-one-rule-class-must-be-checked-against-its-own-text.md)).
- **Colleges agreeing is not proof.** One course can be mapped to 33 exhibits by habit
  ([note](../../kb-notes/methodology-agreement-is-not-corroboration-when-the-behavior-is-systematic.md)).

## Next

1. **Class 2, two colleges:** a repaired upload for Los Angeles Pierce and Merced clears 12,971 rows, more than a quarter of the list.
2. **Class 5, course named:** draft the offer the Customer Success team can send for the 1,984 rows. A person sends it.
3. **Class 1:** one instruction for every college, checked against the rows' own text first.
4. **Class 4:** the ten colleges whose rows wait on the initiator.
