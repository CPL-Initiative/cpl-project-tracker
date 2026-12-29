---
title: A merge of main into a working branch fires every push trigger the merge brings
created: 2026-12-29
updated: 2026-12-29
tags: [methodology, ci, github, workflows, collection]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[program_requirements_harvest_lessons]]"
  - "[[methodology-a-rerun-tests-the-original-merge]]"
artifacts:
  - .github/workflows/college-page-read.yml
  - tests/college_page_read_test.py
---

# A merge of main fires the push triggers it brings

> **One-sentence summary**: a workflow that starts on a push to a working branch when a request file changes also
> starts when the branch merges `main`, because the push then carries every request file `main` gained.

**What happened.** `college-page-read.yml` reads the page lists a push adds, and it compared the new commit with its
first parent. For a merge of `main` that difference holds all the lists other branches had merged, so on December 29,
2026 three runs set out to read pages already read, and each was stopped by hand. Nothing failed, and nothing said so:
the only sign was a run on a branch that had asked for none.

**The rule.** A job that acts on a request file asks whether `main` already holds that file as it stands. If it does,
the request was answered on the branch that wrote it. `git rev-parse FETCH_HEAD:<path>` against `HEAD:<path>` answers
in one line, and a request that a branch adds or changes still runs.

**Where it still applies.** A workflow that starts from a single trigger file (`kb/course_outcomes/.run`, `.load`) can
repeat its last request after such a merge. Look at the branch's runs after every push that merges `main`, and cancel
only your own.
