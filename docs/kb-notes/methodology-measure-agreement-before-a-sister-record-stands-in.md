---
title: Measure agreement on the pairs you can check before a sister record stands in for a missing one
created: 2026-12-29
updated: 2026-12-29
tags: [methodology, collection, outcomes, districts, confidence]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[program_requirements_harvest_lessons]]"
  - "[[docs/reference/lanes/cpl-pathways]]"
artifacts:
  - kb/_sister_outcomes.py
  - kb/sister_outcomes.json
  - tests/sister_outcomes_test.py
---

# Measure agreement before a sister record stands in

> **One-sentence summary**: when a missing value could be borrowed from a close relative, first count how often the two
> agree where both are known, relative by relative, and borrow only where that count supports it.

**What happened.** Colleges in one district often teach the same course under the same number. Where one college prints
no learning outcomes, a sister college's looked like a safe stand-in, and one district seemed to gain the most because
it shares the most courses. Counting the courses where both colleges print outcomes changed the answer: in one district
the outcomes agree on every course with the same description, in another on most, and in the largest on 3 of 801. The
descriptions are written together there and the outcomes are not.

**The rule.** Take the pairs where both sides are known. Group them by the pair of sources and by how alike the
evidence is (here, the two descriptions). Report the share that agree. That share is the confidence the page shows, and
under half it shows nothing.

**What the page says.** Whose words they are, how alike the evidence is, and how often such pairs agree. The borrowed
value leaves as soon as the college prints its own, because the page looks for that first.

**Where else it applies.** A credit recommendation, a program map or a requirement carried from one campus to another,
and any field filled from a parent record.
