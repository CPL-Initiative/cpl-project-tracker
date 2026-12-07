---
title: A to-do list is for the person who must act; keep the rest beside it, keyed the same way
created: 2026-12-07
updated: 2026-12-07
tags: [methodology, commons, ui, priority-list]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[commons]]"
  - "[[commons_lessons]]"
artifacts:
  - commons.js
  - tests/commons_priority_list.test.js
---

# A to-do list is for the person who must act; keep the rest beside it, keyed the same way

> **One-sentence summary**: a job leaves an owner's numbered list when nothing awaits their ruling, moves to a
> collapsed section naming who is working on it, and returns the moment it needs them again, while its state and
> address stay keyed to the job rather than to its place in the list.

## Context

The CPL Commons Priority List numbered every job, including jobs where nothing waited on Sam and COBI was doing the
work. A list headed "yours" that mostly holds other people's work teaches its reader to skim it. #4280 (S776,
2026-12-07) split it. The lessons: `docs/commons_lessons.md`, *S776*.

## The claim

1. **Split by who must act, from the data.** A job sits on the owner's list while something awaits their ruling or
   something will be asked of them (on the Commons, X > 0 or Z > 0). Otherwise it moves to a collapsed section named
   for whoever is acting ("COBI is working on"), and moves back when either count rises. No hand-kept flag.
2. **Count the owner's list only.** "Job N of M" numbers the owner's jobs. A count that includes rows they cannot act
   on overstates their load.
3. **Key state and addresses to the job, not its position.** Fold state, card state and the link
   (`#commons/jobs/<key>`) follow the job's key across both sections. An old positional link (a number) resolves
   against the owner's list, so links already sent keep working.
4. **Say the empty state plainly.** "Nothing waits on you." beats an empty list, and the collapsed section names its
   count so the work done for the owner stays visible.

## How we got here

COBIx and Clarity (UI/UX) reviewed #4280 at 1440px and 390px; Clarity's addendum set the lead line, the empty states,
numbering of Sam's jobs only and key addresses. Merged 01:46Z Dec 7.

## When this applies (and when it doesn't)

Any queue shown to one person where others also act on its items. It does not apply where the list is a census (every
item is the point) or where the ownership signal cannot be computed. Then keep one list and label who acts.

## See also

- `docs/reference/lanes/commons.md`, *LIVE (#4280)*
- [`methodology-a-capped-list-must-never-read-as-a-census`](methodology-a-capped-list-must-never-read-as-a-census.md)
