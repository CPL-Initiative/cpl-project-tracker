---
title: Ask whether the list can contain what you are counting
created: 2026-08-24
updated: 2026-12-30
tags: [methodology, verification, measurement, pitfall, lint]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[docs/ccr_atlas_lessons]]"
artifacts:
  - kb/_build_esl_fold_preview.py
  - kb/_esl_package_apply.py
---

# Ask whether the list can contain what you are counting

> **One-sentence summary** — a derived list built for one purpose will happily
> return "nothing found" when queried for something outside that purpose, and
> that empty answer reads as a clean bill of health rather than as "never
> measured".

## Three instances, one session

| surface | reported | true | why |
|---|---|---|---|
| ESL carve-out card | "22 of 22 still standing" | **8** | read a skip list scoped to the three FOLD buckets; no carve-out id can appear in it |
| survivor strength check | Vocational and Civic pools **empty** | 116 and 35 | same list, same scoping |
| college identity lint | **0 findings** — tab said "Nothing outstanding" | 13 | the `--observed-json` input is optional; a rebuild without it publishes zero |

Different code, different authors, same shape.

## The shape

1. A list is derived for one job — "the rows this apply will write".
2. Later, something asks it a different question — "which carve-outs survived?"
3. The list cannot express the answer, so it returns nothing.
4. **Nothing looks like good news.**

The danger is entirely in step 4. A wrong number invites scrutiny; a reassuring
zero does not. That asymmetry is why this survives review.

## What actually fixes it

**Not a bigger list.** Widening the scope just moves the boundary. Three things
work:

- **Derive from the authoritative source** for each question, not from whatever
  list is nearest. The carve-out figures now come from the curation file and the
  published rows directly, and reconcile exactly with a hand trace.
- **Make the surface report what it LOST**, not what it found. "8 of 22 still
  standing · 8 curated away · 6 vanished" cannot be mistaken for intact; "22"
  can. A committed check asserts the card still says so.
- **Refuse to publish an unmeasured zero.** The identity builder now exits
  non-zero rather than overwrite a linted artifact with an unlinted one, and the
  tab renders **"not checked"** — never "Nothing outstanding".

## The check that catches it

Before trusting a count, ask one question:

> *Could the list I just read have contained the thing I am counting, if it
> existed?*

If the honest answer is "no" or "I'm not sure", the number is not a measurement.
Say **"not checked"** and mean it.

## Related

A count going UP because you started showing something is the same family of
false finding — see the Admin tab's "Not checked" rising by two the day Share
became visible.

## December 30, 2026: a gap counted twice, 3,557 and 1,540

Nine programs at one college showed no credit to adopt. The page was right about its list, and the list could not hold the courses. So the gap was counted statewide: active programs name 89,528 courses, and 5,124 of them stand on none of our cards by control number.

The first count called 3,557 of those *missing from our course list*. It had compared them with the cards, not with the list, and it had kept leading zeros in the codes. Opening five rows showed three that the list holds. The second count reads:

| What the 5,124 are | Courses |
|---|---|
| Held under another control number: same college, code and title | 1,419 |
| The same code with another title | 338 |
| Another code with the same title | 223 |
| In the list, on no card (practicums, internships, independent study) | 1,604 |
| Not in the list | 1,540 |

The first cause was half right too. The list is an export of May 21 and the programs' lists are of July 16, but 931 of the 1,540 stood in the state's Fall 2025 file, so the export leaves courses out whatever its date.

**The rule.** Before a gap is named, say which list it was counted against, compare codes the way the rest of the project does, and open five of the rows. A list that is one step downstream of the one you name will hold less than it.
