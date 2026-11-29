---
title: A figure that promises a release counts only what the release can release
created: 2026-11-29
updated: 2026-11-29
tags: [methodology, commons, needs-you, measurement, common-subjects]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[commons]]"
  - "[[common-subjects-reference]]"
artifacts:
  - kb/status/held_subject_codes.json
  - commons_front.js
  - scripts/queue_status.py
---

# A figure that promises a release counts only what the release can release

> **When a count sits beside an ask ("decide these and N items move"), N must hold only the items the decision itself
> releases.** Anything else in N is a promise no answer can keep, and the figure stops moving however many answers come.

## Context

The Commons' Needs you list showed a held item of 432, forecast to fall to about 137 once Sam's subject-code decisions
and the re-mint landed. Decisions came in for days and the figure never moved. S755 (#3976) measured why.

## The claim

A count attached to an ask is a promise about a mechanism. Before it ships, name the mechanism (here: a person files a
common subject for a local code, and the next build releases the courses held under that code) and count only the items
that mechanism can release. Items held for any other reason belong in their own line, or nowhere near the ask.

- **Measure the reason each item is held.** Of the 1,394 held courses, 1,337 (96%) were practicum and seminar shell
  titles, held by the shell rule of S701; no subject-code decision ever releases them. The honest count was 57 courses
  under 23 codes.
- **Never mix two counts in one promise.** The forecast *432 to about 137* folded in the untitled-codes count, a second
  queue with its own mechanism. A blended figure moves when neither queue moves and stalls when one does.
- **Pin it with a test.** A figure that promises a release should fail a test when an item it counts cannot be released
  by the mechanism it names (the census headline test in #3976 is the same shape: it fails when the headline lags its
  source).

## How we got here

S747 could not reproduce Sam's 514 against 433; S749's re-mint did not move the count; S755 split the held list by its
hold reason and found the shells. #3976 changed the item to count what a decision frees. Lessons:
`docs/commons_lessons.md`, *S755*.

## When this applies (and when it doesn't)

Any to-do figure, progress bar or ETA tied to an action: Needs you items, decision sheets, collection clocks. It does not
apply to an inventory figure that promises nothing (a count of all held courses is fine on its own line, labeled as
such).

## See also

- [`commons`](../reference/lanes/commons.md), the Needs you paragraph
- [`common-subjects-reference`](../reference/lanes/common-subjects-reference.md)
