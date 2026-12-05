---
title: A reader keyed by canonical discipline drops folded alternates
created: 2026-12-05
updated: 2026-12-05
tags: [methodology, disciplines, common-subjects, exhibit-subject-fill]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[methodology-alias-map-resolution-semantics]]"
artifacts:
  - kb/_alias_canon.py
  - kb/discipline_aliases.json
  - kb/_exhibit_subject_fill.py
  - kb/reference/subject_discipline_map.json
  - tests/exhibit_subject_fill_test.py
---

# A reader keyed by canonical discipline drops folded alternates

> **One-sentence summary**: any reader that looks a discipline name up in a store keyed by canonical disciplines must
> first resolve the name through `kb/_alias_canon.py`'s `alternate_to_canonical()`, because a folded alternate is still
> a valid MQ name and the lookup misses it without an error.

## Context

Sam folded some Minimum Qualifications disciplines into one canonical each on 2026-09-08 (`kb/discipline_aliases.json`:
Kinesiology holds Physical Education; Drama/Theater Arts holds Theater Arts; Nutritional Science/Dietetics holds
Dietetics/Nutritional Science). The Common Subjects Reference (CSR) keys the canonicals. Other files still name the
official MQ discipline, alternates included.

## The claim

A lookup from an MQ discipline name into a canonical-keyed store fails silently on an alternate: the name is valid,
the key is absent, and the reader reports "no subject" where one exists. Resolve the name first:

```python
from _alias_canon import alternate_to_canonical
name = alternate_to_canonical().get(name, name)
```

Import the resolver; never copy the alias list into a reader.

## How we got here

S775 (2026-12-05, #4200): the exhibit subject fill (`kb/_exhibit_subject_fill.py`) read
`kb/reference/subject_discipline_map.json`, which names 26 subject codes under folded alternates, against the CSR. The
fill left Introduction to Dramatic Arts, Musical Theater Workshop 1 and Theatre Arts without THTR, and Rotations in
Supervised Practice, Level A without FDNT. Resolving through `alternate_to_canonical()` when the CSR does not key the
name added those 4 fills and moved no existing one. Guard: `tests/exhibit_subject_fill_test.py`, "Fitness Folded".

## When this applies (and when it doesn't)

It applies to every reader that joins a discipline name to a canonical-keyed store: the CSR, M-ID minting, the
discipline inference passes (most already import the resolver). It does not apply to display: a page that prints the
official MQ name a college or the state used keeps that name. Resolve only when the CSR does not already key the name,
so a canonical is never rewritten.

## See also

- `docs/exhibit_canonicalization_lessons.md`, *S775*.
- [`cer-procedures`](../reference/lanes/cer-procedures.md), *The exhibit subject fill*.
