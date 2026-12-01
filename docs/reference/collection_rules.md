---
title: "Collection rules — checklists for every Commons area bot"
created: 2026-12-01
tags: [reference, collection, commons]
kb-status: internal
---

# Collection rules

Why: stale notes, hand-kept lists, typed-in figures and over-strict rules hid data we already held and sent false
blockers to Sam (Dec 1, 2026). The rules are in CLAUDE.md "Collection rules"; this file is the checklists.
Areas: Courses, Programs, Subjects, Exhibits, Common CRs, Commons Clarity, Viz, Connect, Cobi.

## Two rules the code enforces (kept here, not in CLAUDE.md)
- **Misfiled rows are kept, not counted.** A row flagged `tenant_college_differs` or `control_number_conflict` is left out of every loaded count.
- **One course key.** Uppercase, spaces and hyphens removed, leading zeros folded where the match is one to one (`ACCT 1` is `ACCT 001`). SQL, scheduler and pages share it.

## Before a load
- [ ] Count what is already loaded for this college and dataset (live, Active programs), and what the file holds.
- [ ] Every row gets a bare snake_case flag and a 0-100 confidence (keep a row's own). One filter on the flag removes the batch.
- [ ] Dry run first. It prints rows in, rows filed, rows skipped (with reasons), by college. A skip with no reason is a bug.
- [ ] Courses are matched with the shared course key (leading zeros folded one to one). Rows that match no program are kept and flagged.
- [ ] A row under the wrong college is kept, flagged `tenant_college_differs` or `control_number_conflict`, and left out of every loaded count.
- [ ] A receipt with ids and an undo line. A delete or overwrite copies the rows to a backup first. More rows than the PR declares is a hard stop.
- [ ] Nothing typed in: any figure the load changes on a page is computed.

## At a hold
- [ ] Say what the hold protects, and check that thing exists. A hold on a college with nothing loaded protects nothing.
- [ ] Is it a hard stop (a person's save, a wrong-document page, student data) or a stale note? Stale notes never hide data: load it with the flag.
- [ ] A held row shows its date and who set it. No recorded outcome by that date reads "outcome not recorded".
- [ ] A person's save is terminal; a model's pick never overrides it.

## Before raising a question to Sam
- [ ] Open 2 or 3 real records or pages. Is it a stale note, a wrong source, or data we already hold?
- [ ] Put the examples in the ask: ids, file:line, live counts.
- [ ] Give your recommendation, then one or two options, then the question.
- [ ] If it is false, fix it or send it to Sky; do not queue it. If the options ran out (COR hunting), the row says so with examples.

## Weekly self-sweep
- [ ] **Applied vs approved:** for each approved change this week, check live that it landed (rows, counts, page text).
- [ ] **By-hand job freshness:** list every dispatch-only workflow or manual step a gate depends on, with its last run. Run it, or show its age.
- [ ] **Hard-coded figures:** search pages and builders for typed-in counts; replace each with a computed one or an "as of" with its source.
- [ ] **Receipts vs live coverage:** for every college a receipt calls done, compare to the live Active-program gap. List the colleges where the gap is above zero.
- [ ] **Holds and queue rows:** any with a past date and no outcome, or contradicted by loaded data.
- [ ] **Tests that pin the old answer:** any fixture or live-data test that would fail if the fix landed.
- [ ] Report findings only, with 2 or 3 examples each, to COBIx. No PRs from the sweep itself.
