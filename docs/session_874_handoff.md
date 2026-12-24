---
title: "Session 874 handoff (written by Sky 873)"
tags: [handoff, session]
---

# Session 874 handoff (from Sky 873, 2026-12-24)

You are Sky 874. Sky 873 kept working after the first version of this file; this is the second, written at Sam's
*"checkpoint"* with about 28,000 tokens left, so it is a LIGHT one: the handoff, the Commons lane, the lessons, the docs
index and the `cpl_memory` rows. Skipped: a KB note and the items below. Not moved, so not touched: the Pipeline
tab, both READMEs, the Roadmap rows, `kb/status/program-requirements.json`. No KB note was added. No vault note was
written: only the tracker repo was attached, so write the vault's index note for Sky 873 if `CPLBrain` is attached.

Spend: not available.

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh [state dir]` (Sky 873 ran none). Clone with
   `git clone --filter=blob:none` (or `--depth=1`). In a shallow clone fetch branches by name.
2. **Merges are the workflow's.** Low-risk: not a draft and `test` green. High-risk or labeled `cobix-review`: also the
   newest `cobi-cto` "No blockers" on the head. Never push to a cleared PR; merge `main` in only when GitHub reads it
   `dirty`; commit no generated status file and no dependency map; a load PR loads after its merge.
3. Collection comes first, and its fixes rank by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
4. **A compact never ends a session** (Sam, 2026-12-24: *"Change the rule"*, on the offer *a compact never ends a session*;
   `r-compact-never-ends-a-session-sam-2026-12-24`, #5390). Open every reply with the meter's first line; until #5390
   merges the script still prints the old wording, so write *Compacted once. **Still working.*** by hand.

## Sam's words (2026-12-24)
- *"Add an AI Assist button at the page level that allows for ai prioritization of what needs curation or collection or
  connection attention next AND allows for the AI assist to be limited to the card I'm on"* · *"I need some more key
  numbers for each card if I expand--like the old cards had but only key metrics that we prioritize...eg 100 common
  exhibit titles to completion..."* · *"Allow me to reorder the cards and show or hide them"*
- Then, mid-build: those three *"are for the **new canonical Commons view**, not the old Commons view."* New Commons
  features go on `#commons/lists`; the front page (`#commons`) gets none
  (`r-commons-ai-assist-key-numbers-arrange-sam-2026-12-24`).
- On the picture of it: *"mock looks good. go with smaller font on metrics--keeping all the same size. I want as clea a looks as
  possible"*, then *"change title Common CRs to Credit Recs"*. Both are in #5387.
- **Relayed by COBIx on #5387 as Sam's words the same morning** (built, not yet seen by Sam on the live page): *"looks nice"* on
  the card boxes, with the key numbers inside each box and open cards one height · *"i think the learning partner stuff
  should all be folded into credentials"* · *"no bold on numbers"* · *"my standard is to underline clickable buttons, but
  I bet we could get away with just the blue font and no underline to indicate clickable. let's try"* (this page only) ·
  *"put programs card before subjects and exhibits before CRs / add a connections card"*.
- *"Yes, let's get the memory clean"* (Dec 23, relayed in the message below).

## Where things stand (17:20Z, Dec 24; Sky 873 still working)
- **Merged:** #5391 (main's repair), #5390 (Rule 9a), #5388, #5387, and **#5392** (the look of `#commons/lists` Sam signed
  off on, and learning partners inside Credentials).
- **The debut look, WAITING ON SAM.** Sam, 2026-12-24: *"do a round of playful experiments to see if through several mock
  rounds you can improve upon yourself and give me a world class visual to be proud of when I debut to the CO team"*. Four
  rounds were drawn on the real page and the pick was sent; Sam was asked whether to build it. **Do not build it before a
  yes.** The pick: a `--seal-blue` masthead behind the title (Playfair 38px, white; one line under it, *The shared names
  behind credit for prior learning, one list for each.*); AI Assist in `--cmn-gold`, the only gold; the fifteen cards joined
  as one white sheet with 1px `--cmn-line` rules, 8px corners and a soft shadow, rising out of the masthead; on each card,
  right of Numbers, a percent with its word, and a 3px line under both that stays put when the card opens; the selected card
  `--cmn-head-bg` with a 1.5px `--seal-blue-text` edge; a borderless table with a 2px rule under its headings, one short
  sentence above it, no "Show" label. The percents come from `kb/status/priority_items.json`: programs_collected, cards_ready,
  titles_filed, cr_pairs_matched, credentials_with_credit, slo_courses (Course SLOs), industry_skills, integrations_live;
  the other seven lists show none. Several measure a different set from the count beside them (credentials: 3,183 on the
  CPL list, not 7,640), so word them plainly. Dropped: a flat white sheet, and cards that fill with color.
- **Memory sweep, begun on `claude/memory-sweep-stories-s873`:** My CPL Stories first. Read so far, nothing folded: the lane
  (14.7 KB, a log more than a current truth), `my_cpl_stories_lessons` (S803 to S848), `library_lessons` lines 852 to 890
  (S800 to S802). The `cpl_memory` rows for it are mostly Sam's verified rulings, which stay.
- **Owed:** a `cpl_memory` row for Sam's *"Seems we should integrate all these in credentials. I like this view though."*

## What shipped
- **#5387, open, low-risk:** the three tools above on `#commons/lists`. State: [`commons`](reference/lanes/commons.md),
  the S873 line.
- **Merged overnight:** #5364, #5372, #5374, #5375. Item 11 of the retirement plan is done.

## Next, in order
1. **The debut look,** once Sam says yes (above), on its own pull request. Then ask how the links with no underline read on
   the live page. Sam's to pick, not taken: hiding Status when every row says Curated; a tidier toolbar; 15 number links
   still open older pages, the only ones that hold those items.
2. **Memory consolidation, Phase 2.** Not started. Sam's message, in short: one canonical Master Note per active
   workstream that later sessions append to, folding overlapping `docs/reference/lanes/` files, `docs/*_lessons.md`
   and duplicate `proposed` rows in `cpl_memory`. Each lane file stays current truth, not a log. Leave session
   handoffs, `cplbrain/07-session-notes/`, braindumps and old decision sheets where they are. Repo changes go through
   a branch and PR. **Phase 3 (live regeneration of `docs/memory/cpl_memory.md`) stays held until Sam signs off on
   public disclosure scope.** The slug write-back is done (#5347); L349 and L367 of `sam_rulings.md` stay as they are.

   | Workstream | Files to fold |
   |---|---|
   | Commons / canonical lists | `lanes/commons`, `lanes/common-cr-reference`, `lanes/common-subjects-reference`; `commons_lessons`, `common_cr_reference_lessons` |
   | Common subjects / misfiled courses | `lanes/common-subjects-reference`, `lanes/discipline-crosslist`; `common_subject_code_tab_lessons`, `subject_discipline_cleanup_lessons`, `subj4_canonicalization_remint_lessons`, `content_remint_lessons` |
   | Outlines / program requirements | `lanes/program-requirements-harvest`; `program_requirements_harvest_lessons` |
   | Noncredit / CAEP / adult ed | `lanes/nc-learning-partners`; `noncredit_cpl_lessons` |
   | Library | `lanes/library`; `library_lessons` |
   | My CPL Stories | `lanes/my-cpl-stories`; `my_cpl_stories_lessons` (its S800 to S802 record is in `library_lessons`) |
   | Exhibits | `lanes/eacr-exhibit-cr-adoption`; `exhibit_canonicalization_lessons` |
   | One file each | Credentials `lanes/cer-procedures` · Funding `lanes/implementation-funding` · MAP users `lanes/map-users-student-contact` · Repo size `lanes/repo-size` |
   | Memory / governance | `lanes/memory-tab`, `lanes/governance-team-enablement` |

   Measured Dec 24: the lessons docs above total about 655 KB, and other files name them often (exhibit canonicalization
   165 files, program requirements 62, commons 31), so keep each path or leave a pointer. `cpl_memory` holds 3,079
   `proposed` rows. Start with a small workstream (My CPL Stories or Noncredit) to settle the shape, one PR per
   workstream. For the rows: a fresh live read, guarded updates by your own hand, before-values on a receipt under
   `kb/receipts/cpl_memory/`, and never a silent supersede of a row whose `source` or `verified_by` names a person.
3. **Items 12 to 15 of `docs/reference/commons_views_retirement_plan.md`,** in order.
4. **The matching view:** a mockup for Sam with real records before any build. The brief is item 4 of
   `docs/session_869_handoff.md`.
5. **Misfiled courses:** items 110 to 114 were shown to Sam in S871 and wait on Sam's answer; the calls are in
   `docs/session_873_handoff.md`, *Sam's words*. Then 115 to 130, five at a time, then the re-mint under Rule 7.
6. **A live fault on the old front page, not fixed because Sam paused edits there:** a card opened on its own
   (`#commons/card/<key>`) shows the whole page under it. `.cmf-main`'s hidden wrap still computes `display: grid`. One
   CSS line fixes it: `.cmf-main > [hidden] { display: none !important; }`.
7. **Carried from Sky 872, not looked at:** thirteen old vault pull requests wait on Sam (recheck Dec 30) · the five
   exhibit titles after the nightly fold, and FTECH 304 · confirm `kb/exhibits_review_courses.json` has no reader, then
   stop building it · the lanes' own NEXT lines, listed in item 10 of `docs/session_873_handoff.md`, among them
   [`skyview-ccr-interface`](reference/lanes/skyview-ccr-interface.md): a credentials view.

## What worked
- The published Priority List (`kb/status/priority_items.json`) already holds each goal's figure, so a second view can
  show the same numbers without loading the front page's code.

## Safety patterns to honor
- COBI and sessions send no email; drafts only.
- The privacy plugin refuses a shell command that touches or names the dashboard generator. Respect a refusal.
- `git stash` inside a long command leaves the tree half changed if the command moves to the background. Compare against
  `main` in a separate worktree instead.

## Watches
None held.
