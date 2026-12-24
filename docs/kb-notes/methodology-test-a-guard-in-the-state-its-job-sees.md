---
title: Test a guard in the state its job sees
created: 2026-12-24
updated: 2026-12-24
tags: [methodology, ci, verification]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
artifacts:
  - kb/_build_commons_data_status.py
  - .github/workflows/receipt-slim.yml
---

# Test a guard in the state its job sees

> **One-sentence summary**: a guard written after an incident has to be tried on the working copy the job holds at the moment
> it runs, because the tree everyone sees afterward can differ from it.

## Context

On 2026-12-24 a job moved 170 dated files to private storage and pushed. One folder lost its last file. The data dictionary
named that folder as evidence, so main's tests failed until #5406 corrected the entry.

## The claim

- **A move breaks whoever names the path, documents included.** Before a move, search for the folder's name in docs, tests and
  code. The plan for this move had checked the scripts that read the files and missed a document that names the folder.
- **Reproduce the incident at the guard's own moment.** The first guard (#5407) checked that each named path exists. It was
  tried on the tree after the push, where the folder was gone, and it passed that trial. Inside the job the folder is still
  on disk, empty, because git keeps no empty folder and the job removes only the files and their dated subfolder. The guard
  would have let the same incident through.
- **For anything git will store, a folder with no file under it is missing.**

## How we got here

COBIx reviewed #5407, rebuilt the job's working copy from the commit before the move, and showed the check exit 0. The fix
walks the folder for a file. Both versions were then run on the same emptied folder: the first missed it, the second named it.

## When this applies (and when it doesn't)

It applies to any check that runs between a change and its commit: staging gates, prune steps, migration preflights. A check
that runs on a fresh checkout already sees what git stores and needs no such care.

## See also

- [`methodology-a-fixture-too-small-to-fail-makes-a-guard-a-decoration`](methodology-a-fixture-too-small-to-fail-makes-a-guard-a-decoration.md)
- [`repo-size`](../reference/lanes/repo-size.md)
