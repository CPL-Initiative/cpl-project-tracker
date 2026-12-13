---
title: My CPL Stories — Decisions & Lessons
date: 2026-12-13
updated: 2026-12-13
prs: [4693, 4696, 4697, 4699, 4700, 4716]
tags: [lessons, my-cpl-stories, library, sierra, workflows, testing]
artifacts:
  - cpl_stories.js
  - kb/stories/logo_sources.json
  - scripts/story_logos_file.py
  - .github/workflows/story-logos.yml
  - library.js
  - tests/library_team_library.test.js
  - chatbox/supabase/functions/cpl-chat/index.ts
related:
  - "[[my-cpl-stories]]"
  - "[[library_lessons]]"
  - "[[sierra-false-absences]]"
---

# My CPL Stories — Decisions & Lessons

The lane's state is [`lanes/my-cpl-stories.md`](reference/lanes/my-cpl-stories.md). The S800 to S802 record (the mock,
the table, the seed, the manager v2) is in [`library_lessons`](library_lessons.md), *S800* to *S802*; this doc carries
the workstream from S803 on.

## S803 (SkyAvocet, Sam's session, 2026-12-13)

**Shipped.** College logos for the stories (#4696, follow-up #4700): 12 colleges read from each MAP CPL landing page's
`ui-settings`, filed add-only by a dispatch-only workflow (run 49069908515: 11 filed, Chaffey skipped as hand-filed; 12
objects live at 05:10Z). The story manager's preview shows the real pages in frames at Desktop 1440 and Phone 390, and
its titles take the Team Library's Georgia title (#4699). Sierra's offerings rule stops denying or echoing COCI and MIS
(#4697); the always-sent naming rule bans COCI from every source (#4716, open at this checkpoint). The funding test
harness prints its summary when `runBlocks` rejects (#4698).

**Decisions (Sam, in session):** the preview shows the real views (*"I need to be able to preview how it will really
work"*); the manager's titles take the Team Library's title format (*"which reflects the current format scheme I am
using throughout cobi"*).

**Lesson 1: a workflow that reads `SUPABASE_SERVICE_KEY` sits in the `live-counts` environment, so it has no branch
dry run.** The lints (3) service-key census fails any workflow that reads the key outside that environment, and the
environment runs only from `main`. The story-logos workflow first carried a branch dry run; the census turned it red,
and the dry run was dropped. Plan such a workflow as dispatch-only on `main`, add-only (`x-upsert: false`), with a
receipt per run, and prove it with the first real run and a live SELECT.

**Lesson 2: a test that slices source text by a function's name breaks when the code moves.** Moving the hero CSS out
of `ensureCss` into the shared `HERO_CSS` constant (so the manager's preview and the Team Library draw one hero) broke
`tests/library_team_library.test.js`, which found its CSS by slicing `library.js` from the text `ensureCss`. The fix
tests the shared constant itself. A test that reads source text should read a named export, never a span between two
function names.

**Lesson 3: a prompt ban placed in a context-conditional block covers only answers built from that context.** The COCI
ban lived in `OFFERINGS_RULE`, which cpl-chat sends only with catalog data. Smoke 7v's failure was the visitor's own
words echoed back (#4697 fixed it there); after the deploy (run 49130355360) smoke 17 (Norco Quick Adopt) failed
because Sierra read "COCI programs" off the CPL Opportunity Analysis library page, a turn that never carried
`OFFERINGS_RULE`. Identity and vocabulary bans go in the always-sent `NAMING_RULE`, and name every source: records,
library text and the visitor's words. Durable form: [`methodology-a-vocabulary-ban-belongs-in-the-always-sent-rule`](kb-notes/methodology-a-vocabulary-ban-belongs-in-the-always-sent-rule.md).

**Found.** A save in the manager does not reach the public pages: they read `scripts/innovation_showcase/stories.json`,
and nothing syncs `cpl_stories` there. No public view draws the college logo. Asked of Sam in session; unanswered at
this checkpoint, with building the sync next as the default.
