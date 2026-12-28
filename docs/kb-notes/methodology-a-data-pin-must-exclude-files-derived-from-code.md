---
title: A data pin must exclude files derived from code
created: 2026-12-13
updated: 2026-12-28
tags: [methodology, ci, generated-files]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[ci_merge_lessons]]"
artifacts:
  - scripts/pin_status_data.sh
  - kb/dependency_map.json
---

# A data pin must exclude files derived from code

> **One-sentence summary** — when CI holds bot-written data at a known-good commit, it must leave out every file a
> generator derives from code, because who committed a file does not say what the file is.

## Context

`scripts/pin_status_data.sh` (S791's Fix 1) restores, before a test job, every file changed since the pin only by
`github-actions` commits, so a data load on `main` never turns code tests red. On 2026-12-13 (S802) `main`'s JS tests
(run 49046711474) failed admin_tab's "cobi_admin_surface.js in sync" because of it. Lessons:
[`ci_merge_lessons`](../ci_merge_lessons.md), *S802*.

## The claim

A pin keyed on the committer treats every bot-committed file as data. Some are code-derived: `kb/dependency_map.json`
is rebuilt hourly by a bot from the code. Pinning it puts an old derivation beside new code, and a test that compares
the two (or a person's commit built from the current copy) reads stale. The pin must name what it holds by kind, data
loaded from outside, and exclude files a generator derives from the tree.

## How we got here

#4694 (`fixes-main`) excluded `kb/dependency_map.json`; the failure reproduced locally with the file pinned and passed
with it excluded; `pin_status_data_test` 15/15.

## The other side: a test must not read what the pin sets aside (S817)

The pin also sets aside files a bot *added* after the pin commit. On 2026-12-15 `tests/library_team_library.test.js`
checked a story's logo against live story data; the 14 logos under `library/my-cpl-story/logos/` were bot-added after
pin `5676afc7`, so in CI no story had a logo and the test failed only there (run 49623192284; #4872). A test that reads
data a job writes passes locally and fails under the pin. Give it its own fixture (here, a logo set on the tab's own
copy of the stories), and reproduce a CI-only failure with `bash scripts/pin_status_data.sh` in a scratch worktree.
Lessons: [`ci_merge_lessons`](../ci_merge_lessons.md), *S817*.

**A changed builder is the same trap (S879, 2026-12-26, run 51917882271).** A person changed how a status file is
counted, a bot rebuilt the file, and the pin put the older count back beside the new test, so `main` went red while
every pull request stayed green (a pull request's fast job reads no pin). A set in `BUILT_SETS` therefore names its
builder and any file a person edits that it counts: a change to one keeps the whole set current.

**So is a page built from the data and from words people edit (S880, 2026-12-28, run 52205644167).** A person changed
one line of the innovation showcase, the daily build then moved its figures, and the pin put the figures back beside the
newer page. Holding the figures current with the page would split them from the fact sheet's files, which other tests
compare. `PAGE_BUILDERS` names such a page's builder instead: a page that matched its builder on the tree as checked out
is built again from the held data. One that did not match is left as it is, so its own test still fails.

## When this applies (and when it doesn't)

Any freeze, cache or pin of generated files by author or path pattern. It does not apply to data a load writes from
an outside source (status JSON, collected rows): those are what the pin is for.

## See also

- [`branch_policy`](../reference/branch_policy.md): no PR commits a generated status file or rebuilds the dependency map.
