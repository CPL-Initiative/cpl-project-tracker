---
title: The Catalog Commons List norms, what every common reference's List shares and what stays different
created: 2026-11-01
updated: 2026-12-30
tags: [reference, commons, commons-list, ui]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[commons]]"
  - "[[cer-procedures]]"
artifacts:
  - commons_list.js
---

# The Catalog Commons List norms

> **Every common reference's List reads the same for the folding and consolidation work, and keeps its own rules where
> a fold means something different.** Sam, 2026-11-01: *"Would be nice to use any design lessons and norms from the
> exhibit list view for courses and all the other commons modules...moving toward consistent views for all the folding
> and consolidation work"*, with Fable as advisor (its review shaped this note).

## Context

`commons_list.js` draws a List from a spec (S542). The first was the Exhibits List, which grew from Sam's live use (S540 to
S542; `docs/cer_v2_redesign_lessons.md`). The engine makes the table consistent; these norms make the work consistent.

**Since 2026-12-27 (S880) it draws four pages:** the Courses List, the Programs List, the Library and CPL Pathways. The
Exhibits, CR and Subjects Lists retired into College Collections (`#commons/lists`, `commons_canonical_lists.js`), where a
person corrects a title in a round (`commons_jobs.js`). Editing in the table, the flag, kept groups, suggestions and find
and replace left the engine with them.

## The List is the workspace (Sam, 2026-11-03)

Sam, in session: *"I believe we could consolidate the main views for each by incorporating the list view below the
action/metric cards and make that top level collapsible while keeping the one-line action/metric links like we do
elsewhere."* Then: *"The idea would be to retire the original common work spaces once we can do everything we need to
do from list view, which will have the action cards on it--all consolidated and consistent with other commons
datasets"*, and *"Let's plan to have a side bar open for list items to show all the details (like an exhibits or the
nice side bar that opens for courses on SkyView."* (cpl_memory `sam-the-list-is-the-commons-workspace-2026-11-03`.)

Each reference's List becomes its one workspace, in this shape, top to bottom:

1. **One line of the reference's counts,** each a word that opens where its card's count opens, outside the fold: the
   CSM Workspace's *Today* line (#2727). The line carries the Commons row (the headline, each known issue); the List's
   own filter row keeps the per-filter counts, so a count shows once.
2. **The action and metric cards,** folded behind one word for the visit (*Hide the summary*, *Show the summary*).
3. **The List,** full width. A row's title opens **a side panel** beside the table: the engine's `panel` hook
   (`commons_list.js`, #2738; the title's drawer moves into it, so nothing is lost), SkyView's course outline the model.

A reference's original views retire once its List does everything they do, one PR each.

**The panel's shared parts are the engine's** (`h.title`, `h.meta`, `h.heading`, `h.table`, `h.fold`, `h.open` in
`commons_list.js`), so every List's panel reads alike: one line of what the row is, its members in a sortable table, and
folds that keep their place for the visit. **The line is the engine's too** (`api.line`, with `CPL_COMMONS_LIST.readCommons`
reading `kb/status/commons.json` once a visit, `tests/commons_one_reader.test.js`, and `lineItems` shortening a row), each
count opening the List's own filter where it has one. A line's count resets the List to its first page (`api.LIMIT`); a
null limit drew an empty table. Programs (2026-11-04): a program's panel lists its courses block by block with the CPL on
record at its college, reading a light record once from the panel. Courses (2026-11-04): every count opens the List, SkyView one word away (Sam, 2026-11-04: *"Skyview is still too buggy to make the main workspace"*, reversing 2026-11-03's SkyView first; each job count opens its filter, `tests/coci_list_jobs.test.js`), the line shares the tab's one read of the
Commons file with its Progress page, and a course's panel lists the local courses its M-ID holds. Programs' Program
records view is next, in three PRs: the panel carries the record's card (its checks in full, the flags, each course's codes, flag marks, outcomes and CPL dialog, Side by side, and Confirm and Needs a fix or the sign-in) with a reviewer's *No reviewer's reading* as a List filter (2026-11-04, `tests/program_requirements_list_record_port.test.js`; the filter *Confirmed by a person* left on 2026-12-30); then every way in opens the List (each Progress count on its filter, a call's record searched with its panel open, CPL Pathways' college line on the College filter; an older `view: "records"` address maps to the List), Program records' District, College, SWP Region and CIP Sector dropdowns sit over the List, the records on programs COCI does not list as active are rows under their own filter, a record with items for the college points to its drafts on Catalogs, and side by side's next record follows the List's order (2026-11-04); then the view is deleted. Courses' older view follows.

## What every List shares

**The row is the thing that folds:** a credential, a wording, an MQ discipline, an M-ID, a program. In COCI Lookup the
row is a local course and the fold unit is its M-ID band. Columns are found by name, never position (S541).

**Four words, one meaning each.**
- A **fold** joins one row's records to another's and changes the reference.
- A **group** is an arrangement a reviewer keeps; it changes nothing.
- A **suggestion** is a machine's proposed fold with its reason, taken with Accept or Confirm.
- **Waiting** is accepted and not yet in the reference, and each List says what lands it (Exhibits: the daily dry-run
  and a reviewed apply; CR: at once; Subjects: a code change waits for a re-mint).

**One verb per act, everywhere:** Accept, Confirm, Not a topic, Move, Edit, Find and replace. Controls are blue words,
underlined on hover and focus.

**One filter order, in each List's own nouns, each with its count:** All, Needs you, Waiting, Decided, Selected. (Before
this note four Lists used four words for "open".) Filters forget across visits (Sam, 2026-10-21).

**Every write answers in the status line:** what saved and where it lands, or "did not reach the reference; nothing
changed". A sign-in message names where to sign in. A failed read says it is a failed read, never an empty list (S343).

**The frame:** full width while a List shows, the table scrolling in its own box only when narrower than its columns
(Sam, 2026-11-01); small type, Wrap text, sort with levels, a filter box per header, resizable columns, drawers,
Download; a band over every run, with titles alone under *Not in a group* (S542).

**Narrow panes (Sam, 2027-01-01).** Sam reads most tables in the narrow pane beside a chat. A list or table fills the width of its
container: no fixed minimum or maximum width leaves blank space beside it while columns are cut off. Text wraps inside its cell
instead of ending in an ellipsis or running past the edge, and wrapping is on unless the reader turns *Wrap text* off. Words break
only when a whole word cannot fit its column. The decision columns (Status, the pick, Confidence or "How sure") come right after
the Item column, so they are never the columns that run off the edge. Every column stays resizable.

**Job tables (Sam, 2027-01-01).** A job at `#commons/lists/<list>/job/<id>` that works items one at a time also shows those items
as a table of four short columns: #, Code (with its printed title), Recommended pick (the recommended code in bold, then its short
name), and Page pick ("Same" and the value when it matches, or a flag and the page's value when it differs). The flag is a thin
outline warning triangle in the page's red (`--red-alert`), never an emoji character, with the accessible label "Differs from page".
Each score is the shared 0 to 100 bar, its number in regular weight. No note under the table explains it. The evidence sits in a numbered list under the table, not in extra columns. A row for a local subject code shows a
short summary of its courses by the common subject of the M-ID card each sits on, largest group first ("MULT 11 · DRAF 5"), and a
*Show courses* button (`aria-expanded`, never hover) opens the courses, grouped under those subjects with each group's count. The
table and the opened courses stay within the pane at 480px.

**Above the table, tiles carry the reference's Commons row** (Sam, 2026-11-01): the headline pair, known issues,
settled procedures, the Decision Sheet Library and the last run, drawn by **one renderer** shared with the Commons tab
(in `commons_progress.js` or beside it), never a second reader of the status files.

**Engine or tab.** The engine owns the frame, finder, filters and counts, sort, resize, drawers, the side panel, bands and
the status words. The tab owns its rows, columns, writes, refusals (four letters, no empty title), its drawers' facts, and
which features it declines and why.

## What stays different

- **The write behind Accept differs in kind.** In the row only where its receipt reverses it (Exhibits' two rename
  rows, CR's decision row). A Common SUBJ code change and an M-ID merge or move are re-mints under the playbook: the
  List proposes, SkyView and the playbook act. One code, one MQ discipline (umbrella and fan-in excepted;
  `canonCheck` refuses a code another discipline owns); units never split an identity; TOP never gates (Rule 7).
- **A band only gathers rows.** In Courses the band is the M-ID; on a card in doubt its box ticks every course under it.
- **Find and replace is for exhibit titles alone** (`#commons/lists/exhibits/job/replace`): in credit recommendations,
  subjects or courses one replace would rewrite a group or hand one code to several disciplines. **Program Requirements**
  is read only.
- **Second signals never decide:** SLO matches and TOP are hints a person accepts.

## Where each List stands (2026-12-27)

| List | Row (fold unit) | What it takes from the engine |
|---|---|---|
| Courses (COCI Lookup) | local course (M-ID band) | finder, filters with counts, M-ID bands, drawers, a side panel |
| Programs (Program Requirements) | program | finder, filters with counts, drawers, a side panel |
| Library | piece | finder, the filters as one select, the quiet table |
| CPL Pathways, two lists | program; credential | finder; a title opens its own page |

## Next, one PR each (Fable's ranking)

1. **Landed (S544), and gone since S880: the engine's `suggest` slot and the `changed` tracker.** They left with the
   Exhibits List, their last user. The rule they carried stands: **a suggestion never proposes a collision;** an open pick
   whose code another MQ discipline holds is a call for a person.
2. **Landed (S544): the filter words carry their counts, from the engine.** Each count is the rows that filter keeps
   over every row, the finder and the column boxes aside; the engine counts by the filter's own pass unless the tab
   hands `counts()` from a build that already counted (Program Requirements, Courses). A filter whose data is unread
   shows no count, never a 0 (`uncounted(id)`; the Courses List's jobs until their file arrives). The words refresh with
   the table, so a save or a tick moves them. *Selected* is the engine's on every List. The status-line words stay each tab's, already in the norm's shape.
3. **Landed (S543 and S545): bands from the spec.** The norms' `groupOf(r)` is the engine's `bands` hook: `key(r)`
   names a row's band, and `order(key, members)` the text bands sort by when the key is an internal one. #2670
   (S543) built the hook for the Courses List's M-ID bands and made `listRows` filter before it sorts (a fixed List
   sorts once per sort and only filters per keystroke). S545 added `order` and banded the CR List's wordings by group,
   ordered by the group's reference; two keys that read alike take two places, so bands never interleave.

**All three steps landed by S545.** Filter counts and bands are still the engine's; what stays each tab's is what the norms
list under *What stays different*.

## How to apply it

A PR that builds or changes a List names which shared norms it carries and which it declines, with the reason.
A folding control one List gains belongs in the engine once a second reference will use it.
