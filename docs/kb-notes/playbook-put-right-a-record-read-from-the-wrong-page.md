---
title: Put right a record read from the wrong page
created: 2026-12-30
updated: 2026-12-30
tags: [playbook, program-requirements, catalogs, collection, college-reads]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[docs/cpl_pathways_lessons]]"
  - "[[docs/reference/lanes/program-requirements-harvest]]"
  - "[[docs/kb-notes/methodology-check-the-saved-reads-before-calling-a-source-blocked]]"
artifacts:
  - kb/_program_records_read_again.py
  - .github/workflows/college-page-read.yml
  - .github/workflows/program-requirements-college.yml
  - kb/_build_roep_display.py
---

# Put right a record read from the wrong page

> **One-sentence summary**: a program record that holds no course, or another program's courses, was usually read from a
> neighboring page of a catalog we can read, so follow the record's own note to the right page, file that read over the old
> record with its undo, and then run the two steps a merge does not run.

## Context

The catalog reader matches a program to a page by its title. Where a catalog prints two options under nearly one name, or a
department's page above the program's own, the match can land one page away. The record then holds no course, or a neighbor's,
and the live page shows a program with nothing in it. On December 30, 2026, 230 of 20,735 record files held no course. The
story: [`cpl_pathways_lessons`](../cpl_pathways_lessons.md), *S881, December 30*.

## The claim

**Start from the record's own note, never from access.** Each record file says which page it was read from and what the reader
made of it. In 32 of the 230, the note asks for another page or says to fetch one. Then:

1. **Read the note.** `kb/program_requirements_college/<college>/records/<control number>.json`: `source_url` is the page that
   was read, and `record.notes` says what was missing from it.
2. **Read the right page.** Write a plan, `kb/college_reads/<name>.json` (the address, the question, the words to keep), and push
   it on a `claude/` branch. `college-page-read.yml` reads only the plans that push adds, slowly and under the CPL Initiative's own
   name, and prints the page in its log. It writes nothing. Where the address is unknown, a first plan reads the page that lists
   programs and keeps its links.
3. **Stage the new record.** One folder with `verdicts.json` and `<college>/<control number>.json`, each naming its page and the
   run that read it. An outcome or a career of the old record stays in the new one, or in its notes.
4. **File it over the old one:** `python3 kb/_program_records_read_again.py apply DIR --batch <batch>`. The manifest,
   `kb/program_requirements_college/<batch>.json`, keeps the old file's hash, so git can bring it back. A new batch takes its own
   words in `BATCHES` and a test that compares each record with the page it cites, course by course.
5. **Rebuild the page's file:** `python3 kb/_build_roep_display.py`. Merge.
6. **After the merge, two steps.** `program-requirements-college.yml` with `step=reread`, `college=<the college's full name>` and
   `force=<the run that read the newest page>`; then the same workflow with `step=display` and `extract=0`. The re-read replaces a
   row only while no person has checked it and the row comes from an earlier run. Its receipt,
   `kb/receipts/program_requirement_records_college_reread_<slug>_<run>.json`, holds the values from before and the rollback.
7. **Prove it live.** One SELECT on the rows, recorded on the receipt.

A program with a filed record and no live row takes `step=load` with `only=<control number>` in place of the re-read, because a
load adds a row only where none stands.

## How we got here

Citrus College's Certificate in Cal-GETC (45031) showed no course, and the team asked whether the catalog could be reached at
all. It could. The October read had opened *General Education Requirements: Option I*, the associate degree's own pattern, and its
note named the page to open, *Option II*. On December 30 the page reader opened the certificate's own page (run 52837609159), which
names Option II too, and then that page (run 52837869586). The new record places 233 of the 235 courses the state lists. A second
Citrus record, Public Works Administration (11244), had been read from its discipline's page. Its own page was the last one read, so
both records carry that run and go up together with `force=52838713431`
([#5896](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5896)).

Until a record is put right, the page shows the state's own course list as cards marked *Not matched with the catalog yet*
([#5889](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5889)). That list never says which courses are required.

## When this applies (and when it doesn't)

- **Applies** to a record with no course, with another program's courses, or with a unit total its own page does not print.
- **Does not** apply where the current catalog has dropped the program. The verdict is then *not in the current catalog*, dated.
- **Does not** loosen the reader's rules: a site that refuses the reader stays refused, and a *closed* verdict quotes the refusal
  ([`methodology-check-the-saved-reads-before-calling-a-source-blocked`](methodology-check-the-saved-reads-before-calling-a-source-blocked.md)).

## See also

- [`program-requirements-harvest`](../reference/lanes/program-requirements-harvest.md): the lane and its counts.
- [`methodology-count-what-a-change-takes-as-well-as-what-it-gives`](methodology-count-what-a-change-takes-as-well-as-what-it-gives.md):
  build every page with and without a change before it ships.
- `python3 kb/_program_records_read_again.py --check`: every filed record still matches its manifest.

---

*Authoring check: durable (catalogs will keep printing options side by side), reusable (any program record at any college),
distilled (one repair, start to finish), self-contained.*
