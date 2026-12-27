---
title: Stackable programs are found by course containment, not by CIP
created: 2026-11-27
updated: 2026-12-27
tags: [methodology, cpl-pathways, programs, stackable-credentials, cip]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[cpl_pathways_lessons]]"
  - "[[program-requirements-harvest]]"
  - "[[methodology-top-is-a-last-in-line-signal]]"
artifacts:
  - kb/_build_program_ladders.py
  - kb/_program_course_count.py
  - kb/status/program_ladders/index.json
---

# Stackable programs are found by course containment, not by CIP

> **A certificate stacks into a degree when the degree's requirements hold its courses; compare the harvested course
> lists, and use a program code only to bridge levels where no shared course list exists.**

## Context

Sam asked for a compact row at the top of a CPL Pathways record showing what a program stacks into (2026-11-27,
`r-stackable-programs-top-row-sam-2026-11-27`). The harvested program records (ROEP) list every program's required
and elective courses at each college, which makes the question answerable from the courses themselves.

## The claim

- **Containment first.** A certificate *contains* into a same-college degree when every one of its courses appears in
  the degree's requirements, and *mostly* when 80% or more do. These are measured facts about the two records.
- **Then count the places.** A degree can list every course of a certificate and take only some of them. Rio Hondo's
  Corrections A.S. (03239) lists the four courses of its Administration of Justice certificate (38641) and asks for
  6 units from that list, so two of the four count. `kb/_program_course_count.py` reads both records' lists and gives
  *N of M courses count*: M is what the certificate asks a student to take, and N is the most of those courses that
  fill what the degree's lists ask for. Where the records do not show how many count, because a page says more than its
  lists do ("or any HSERV course") or prints more units than they hold, the page says that the courses are listed.
- **CIP misses stacks across fields.** Colleges file related programs under different program codes: Cerritos files its
  ironworker certificates under Welding (CIP 48.0508) and the Field Ironworkers A.S. under Manufacturing (15.0613). A
  CIP match would never pair them; containment does.
- **The program code and the title together bridge levels.** An associate degree and a bachelor's rarely share a
  harvested course list, so *same_field* links them where the program CIP4 agrees and the leading word of one title is
  in the other; *technology*, *technician* and *management* are not leading words. The code alone led Foothill's Sports
  Medicine to Respiratory Care. A program's CIP is reliable for the program (Sam, 2026-09-25); TOP is never used
  ([`methodology-top-is-a-last-in-line-signal`](methodology-top-is-a-last-in-line-signal.md)). A same-field link says
  *in the same field*. Only a hand entry says that credit carries in.
- **A curated link carries what no record shows**, such as Cerritos 42158 to its B.S. Field Ironworker Supervisor,
  whose curriculum is not yet published.

## How we got here

`kb/_build_program_ladders.py` (#3911, S744) measured the harvest: of 7,696 certificates, 3,680 sit wholly inside a
degree (4,427 pairs) and 4,664 at 80% or more; 27 of 35 active bachelor's link to a harvested associate; 8,295 programs
carry at least one link.

The page printed *Every course carries in* for every pair wholly inside. The count (2026-12-27) found 427 of 4,854 such
pairs where the degree has no place for them all and 97 where the records do not show how many count, and the title rule
took away 22 of 45 same-field links.

## When this applies (and when it doesn't)

It needs both records harvested with their course lists; a program with a named gap in its record can miss a stack it
has, and a record that prints a whole course more than its lists hold proves no count. The count is what the degree's own
lists take. The other courses may still count as electives, which the records do not say, and neither containment nor the
count says that the college advertises the stack. Across colleges it does not apply: course codes are local, so a
cross-college stack needs the common course layer (M-IDs) instead.

## See also

- [`cpl_pathways_lessons`](../cpl_pathways_lessons.md), *S744*
- PR #3911

---

*Authoring check: durable (still true a year out), reusable (peer
sessions/projects benefit), distilled (one concept), self-contained
(frontmatter + opener tell a stranger the claim).*
