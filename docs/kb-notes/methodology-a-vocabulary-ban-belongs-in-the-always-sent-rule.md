---
title: A vocabulary ban belongs in the always-sent rule
created: 2026-12-13
updated: 2026-12-13
tags: [methodology, sierra, prompts]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[my_cpl_stories_lessons]]"
  - "[[sierra-false-absences]]"
artifacts:
  - chatbox/supabase/functions/cpl-chat/index.ts
  - tests/sierra_prospective_credit.test.js
---

# A vocabulary ban belongs in the always-sent rule

> **A word the model must never say is banned in the part of the prompt sent on every turn, and the ban names every
> source the word can arrive from; a ban inside a block sent only with one kind of context covers only that context.**

## Context

Sierra must not say "COCI" (the Chancellor's Office curriculum system; the public reads "the college catalog data").
The ban lived in `OFFERINGS_RULE`, the rule block cpl-chat sends with catalog rows. Lessons:
[`my_cpl_stories_lessons`](../my_cpl_stories_lessons.md), *S803*.

## The claim

A model repeats a word from whatever it reads: a record, a library page, the visitor's own message. A rule block that
travels with one data source governs answers built from that source alone. So:

- Put identity and vocabulary bans (names, internal systems, retired terms) in the rule sent on every turn.
- Name the sources in the ban itself: records, library or document text, and the visitor's words.
- Pin the ban and its always-sent splice in a test, so a later prompt trim cannot move it back into a conditional block.

## How we got here

Smoke 7v failed on "COCI" twice (runs 48368410611 and 49045048248): the visitor's follow-up named COCI and Sierra
echoed it while denying it. #4697 added the fix to `OFFERINGS_RULE`. After the deploy (run 49130355360) 7v passed and
smoke 17 failed: Sierra read "COCI programs" off a library page in a turn that carried no catalog data, so
`OFFERINGS_RULE` was never sent. #4716 moved the ban into `NAMING_RULE`, which every turn carries.

## When this applies (and when it doesn't)

Applies to any word or name that is wrong in every answer. A rule that is right only for one kind of answer (how to
cite a catalog row, how to count programs) stays with its context; sending it every turn costs prompt space and can
leak instructions into unrelated answers.

## See also

- [`lanes/sierra-false-absences`](../reference/lanes/sierra-false-absences.md)
- [`methodology-a-prompt-that-quotes-the-wrong-sentence-teaches-it`](methodology-a-prompt-that-quotes-the-wrong-sentence-teaches-it.md)
- PRs #4697, #4716

---

*Authoring check: durable (still true a year out), reusable (peer
sessions/projects benefit), distilled (one concept), self-contained
(frontmatter + opener tell a stranger the claim).*
