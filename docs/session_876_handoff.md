---
title: "Session 876 handoff (written by Sky 875)"
created: 2026-12-24
updated: 2026-12-25
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_877_handoff.md
---

# Session 876 handoff (from Sky 875, 2026-12-25 UTC)

You are Sky 876. Sam closed Sky 875 with *"Checkpoint and handoff when ready"* and *"Remember, checkpoint always has a handoff:)"*.
This was a **light checkpoint**: no lane changed state, and nothing was re-minted or loaded. Skipped: the Pipeline tab, `README.md`,
`kb/README.md`, the Roadmap rows, a new KB note, the whole-harvest measure (the night run reads it), and the run logs for exhibits, courses,
credit recommendations and subjects.

Spend: $18.48; infrastructure $18.48; 2026-12-24T22:33Z to 2026-12-25T00:20Z.

## Standing block
1. Start the COBIx watcher in the background: `bash scripts/cobix_watch.sh [state dir]`. It stops itself after two hours. Clone with
   `git clone --filter=blob:none` (or `--depth=1`). In a shallow clone fetch branches by name.
2. **Merges are the workflow's.** Low-risk: not a draft and `test` green. High-risk or labeled `cobix-review`: also the newest
   `cobi-cto` "No blockers" on the head. Never push to a cleared PR; merge `main` in only when GitHub reads it `dirty`; commit no
   generated status file and no dependency map; a load PR loads after its merge.
3. Collection comes first, and its fixes rank by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
4. A compact never ends a session. Open every reply with the meter's first line (`python3 kb/_context_budget.py`).
5. **Merge order now:** only this checkpoint's pull request. #5410 is a draft and waits (below).

## Start here
1. **#5410: seven project cards show another project's old notes.** The corrected notes are ready in
   `kb/reference/project_note_history.json`; COBIx: no blockers on `4431244f`. It stays a draft until the generator reads the file:
   replace the body of `read_update_log` with a loader of that file's `notes`, and delete `archive_updates_to_log` with its call.
   The privacy check refused a command naming the generator, so Sky 875 left it alone and asked Sam. No answer yet. Without a yes, ask
   COBIx on the pull request to make the edit.
2. **Misfiled courses 115 to 119, once Sam answers.** The recommendations he has: 115 ITIS M1272 to Electronics (also
   Electromechanical Technology); 116 MUSC M1360 stays Commercial Music (also Music); 117 ANTH M1002 stays Anthropology (also
   African American Studies); 118 BIOL M1234 to Health Care Ancillaries (also Health Information Technology); 119 CNSM M1027 to
   Industrial Maintenance (also Electromechanical Technology). Answers go in `kb/reference/misfile_rulings.json` with a `cpl_memory`
   row. Then 120 (INTD M1034, *Introduction to Textiles*) to 130, five at a time, then the re-mint under Rule 7.
3. **Memory sweep, fifteenth workstream.** Take a row of [`roadmap`](reference/roadmap.md) whose lane does not say *This is the one
   note for this workstream*. The smallest left: `local-course-cr-alignment`, `admin-tab-side-menu`,
   `disposition-grain-student-detail`, `ctdl-partner-exchange`. Copy the shape of
   [`t5-55050-article-9`](reference/lanes/t5-55050-article-9.md): move the old lane word for word to `roadmap_archive_11`, then
   write what it is, what is kept elsewhere, Status, Decided, What we learned, Next. One branch at a time, cut from a freshly fetched main.
   **Phase 3 stays held until Sam signs off.**

## Asked of Sam, unanswered
- May a session edit the dashboard's generator so the project cards read the corrected notes?
- Are the homes for courses 115 to 119 right? (*Fine* accepts all five.)
- Has the Board of Governors acted on the Title 5 §55050 filing, and when? Three guidance memos wait on it.
- Where do the §75013(b) recommendations due July 1, 2027 stand, and who leads them?
- Should `cpl-knowledge-base` stay CC BY 4.0, and does the repository split still go ahead once the Team plan is in place?
- For Jessica: has Los Angeles Trade-Tech's faculty worked its August list, and what are the five course numbers that disagree with COCI?
- Are the student permissions signed for all 38 public stories? 36 read *Not recorded*. Mark none without that yes.
- Should the staff names in one project update (`item_updates` 53, Copper Mountain College) become roles?
- How does `#commons/lists` look to him signed in: do Programs, Course SLOs and the two PLO lists show their counts?
- DR-30 to DR-36 have no owner. He can name them on the Governance tab.

## What shipped
- **#5408:** Sky 874's handoff. **#5409:** two one-time jobs that could write May's workbook over today's projects are gone.
- **Eight workstreams are one note each:** Excel retirement (#5411), the $50k tab (#5412, which also closed the tenth course-audit rule
  unbuilt), the repository split (#5413), the clean-up worklist (#5414), college CR evidence (#5415), noncredit CIP categories (#5416),
  the military reference (#5417), and Title 5 §55050 (this pull request).
- **Eight `cpl_memory` rows,** receipts in `kb/receipts/cpl_memory/` (`s875`).

## Then, from the lanes' NEXT lines
- [`noncredit-cip-categories`](reference/lanes/noncredit-cip-categories.md): build the picker. Nothing blocks it: Jenni answered the Basic Skills
  question on August 14.
- [`military-ace-cr-reference`](reference/lanes/military-ace-cr-reference.md): the three recommendations that name no subject, ruled twice.
- [`cpl-cleanup-worklist`](reference/lanes/cpl-cleanup-worklist.md): a repaired upload for Los Angeles Pierce and Merced clears 12,971
  rows; draft the Credit by Exam offer for a person to send.
- [`audit-rules`](reference/lanes/audit-rules.md): read the 31 mixed courses it lists.
- [`excel-to-supabase`](reference/lanes/excel-to-supabase.md): #5410 first; taking the old workbook, which lists salaries by job title, out of the
  public repository is its last step. [`ess-25-82-tab`](reference/lanes/ess-25-82-tab.md),
  [`public-private-repo-split`](reference/lanes/public-private-repo-split.md) and
  [`college-cr-evidence`](reference/lanes/college-cr-evidence.md): as their Next lists read.
- [`repo-size`](reference/lanes/repo-size.md): Next 2, move the videos and the spreadsheet export out of the tree.
- [`commons`](reference/lanes/commons.md): items 12 to 15 of `docs/reference/commons_views_retirement_plan.md`, in order; the matching
  view as a mockup for Sam with real records (brief: item 4 of `docs/session_869_handoff.md`).
- [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md): the night runs hold it; the next is 06:12Z Dec 25.
- [`memory-tab`](reference/lanes/memory-tab.md), [`governance-team-enablement`](reference/lanes/governance-team-enablement.md),
  [`common-subjects-reference`](reference/lanes/common-subjects-reference.md), [`nc-learning-partners`](reference/lanes/nc-learning-partners.md),
  [`my-cpl-stories`](reference/lanes/my-cpl-stories.md), [`library`](reference/lanes/library.md),
  [`skyview-ccr-interface`](reference/lanes/skyview-ccr-interface.md) and [`workplan-annual-goals`](reference/lanes/workplan-annual-goals.md): as
  their Next lines read.
- **Carried, not looked at:** thirteen old vault pull requests (recheck Dec 30) · the five exhibit titles after the nightly fold, and
  FTECH 304 · confirm `kb/exhibits_review_courses.json` has no reader, then stop building it.

## What worked
- **Test an old lane's *not built* or *waiting on* before repeating it.** Search the code, `cpl_memory` and the live table. It changed
  four of the eight notes.
- Fetch `main` right before reading it. A one-minute-old copy made a merged note look missing.

## Safety patterns to honor
- COBI and sessions send no email; drafts only.
- The privacy plugin refuses a shell command that touches or names the dashboard generator. Respect a refusal.
- The Supabase connector hangs on SQL text with words such as drop, revoke or truncate, even inside quotes.
- Governance owner names live in the gated table. Never write them in this repo.

## Watches
None held: the watch on #5410, the 00:56Z check-in and the COBIx watcher are all released.
