---
title: "Session 869 handoff (written by Sky 868)"
tags: [handoff, session]
superseded: true
superseded_by: session_873_handoff.md
---

# Session 869 handoff (from Sky 868, 2026-12-23)

You are Sky 869. This was a FULL checkpoint, run at the c1 WARN line. Not moved, so not touched: the Pipeline tab,
`kb/README`, the root README, the Roadmap rows, `kb/status/program-requirements.json` (no Program Requirements work).
No KB note was added. **Owed:** the SkyView lane's DONE line for #5354 (item 5 below).

Spend: not available; 2026-12-23T16:55Z to 2026-12-23T18:15Z.

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh [state dir]`; act on each new
   `<!-- cobix -->` comment. Clone with `git clone --filter=blob:none` (or `--depth=1`), never in full.
2. **Merges are the workflow's.** Low-risk: not a draft and `test` green. High-risk or labeled `cobix-review`: also the
   newest `cobi-cto` "No blockers" on the head. Never push to a cleared PR; merge `main` in only when GitHub reads it
   `dirty`; commit no generated status file and no dependency map; a load PR loads after its merge.
3. Collection comes first, and its fixes rank by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order:** #5353 and #5354 are ready and merge on green. Both touch `prototype/ccr_universe.js`, the rebuilt
   `skyview.html` and `check_skyview_sweep.js`, so the second may read `dirty`: merge `main` in once, rebuild with
   `python3 prototype/build_ccr_atlas.py`, and push. This checkpoint (`claude/checkpoint-s868`) is independent.

## Sam's words, 2026-12-23 (S868)
- **SkyView, next round:** *"Will want to do some testing and tweaking on SkyView soon. Thinking I'll keep working on
  lighting round for a while and then jump over to SkyView for the next round and make sure it functions seamlessly.
  Will want to have a credentials view added to it."* SkyView already draws a CPL map of the credentials (#1547), so
  open the round by showing him that map and asking what his view adds.
- **Accidental grabs:** *"often when I mean to reposition I end up grabbing a course and dragging it somewhere unintended
  and there's no easy way to let go or undo"*. Answered in #5354.
- **A side-by-side matching view:** *"it might be helpful to have a bottom section that shows a side by side view of
  courses where on the right is a selection of closely related common courses and on the left are closely related u
  folded courses that I could drag from the left column to the right to fold. Like the old tests we used to have as kids
  where you drew a line between the words that were analogous or equivalent. What do you think? I would probs also want
  to be able to drag one mid into another. Same conc pt as SkyView drag and drop but just another way of viewing. Would
  need to be able to hover over the courses for details. Advise."* The advice is item 4 below.
- **The order:** *"Before we get knee deep in this it might be a higher priority to finish the memory and commons
  retirement but advise"*. S868 agreed; the list below follows it.
- **Zoom:** *"it doesn't zoom in quite enough before maxing out"*. Answered in #5354.

## What shipped (both waiting on their tests)
- **#5353, the old Common Course Reference tab, 1 of 2:** SkyView's links, Quick Start's routing and the sign-in tooltips
  now point at the Courses List, which gains the old tab's eight remaining audit flags as filters. A return visit no
  longer brings back the last visit's Common courses choice.
- **#5354, SkyView:** it opens on Pan, Esc lets go of a carried course, Undo takes a drop back, the closest zoom is four
  times closer, and a stand-alone course left on open ground stays there.

## First job: a plain line that says whether the session is ending (Sam, 2026-12-23)

Sam: *"The whole autocompact thing is nice but also a pain since I'm never sure if you're ending a session after the first
(which has happened many times) or truly the 2nd--seems you don't have a sure fire way to always know"*. To the fix below
he said: *"yes, add it to the handoff as the first job"*. Do it before anything else, and use the line by hand until it lands.
- Every reply opens with one of these, in place of the `S868 · c1` tag:
  *Autocompacts: 1. Room left: 60%. **Still working.*** or *Autocompacts: 1. Room left: 13%. **Ending now.***
- `kb/_context_budget.py` prints the line, so no session judges it. The count is already sound: it reads the
  `compact_boundary` records in the session's log. *Ending now* needs one autocompact and the WARN line (110,000 tokens
  left, about 30%). Two exceptions, each said in words: Sam ends the session, or the work runs out.
- Change with it: Rule 9a in `CLAUDE.md` (the tag sentence), the hook text the meter feeds
  (`docs/reference/context_pressure_hook.md`) and the meter's test. His December 18 rule stands: ride through one
  autocompact, hand off before the second.

## Next, in order
1. **Retire `#unified-courses`, part 2: delete the tab.** Start from `main` once #5353 merges. Sam's go and scope are in
   [`session_868_handoff`](session_868_handoff.md) (*First job*); his full message is in Sky 867's transcript
   (`list_events`). Scoped here:
   - The redirect goes in `tabs.js` beside `redirectCsr()`, called from `parseHash()`: `unified-courses` and
     `unified-courses/<anything>` open `#coci-lookup/courses`.
   - Remove: `unified_courses.js`; in both HTMLs the hidden nav button, the pane (`tab-unified-courses`) and the script
     line; the id in `nav_groups.js`; `a11y.config.js`'s `seedCcrList`, `ccr-list` and `ccr-list-dark`; the ledger's
     `cobi:unified-courses`; SkyView's framed-host branch, then rebuild it. `cobi_admin_surface.js` rebuilds with
     `kb/_build_cobi_admin_surface.py`.
   - Keep the index, details, members, aligned, member_desc and data files.
   - Tests: 58 `uc_*` files are mostly tab-only. Read each before deleting; rewrite one that guards a kept page. Also
     `ccr_list_ui_pass`, `ccr_subject_*`, `ccr_skyview_{first,button,read_only,universe}`, `nav_groups`,
     `lazy_tab_data`, `cpl_session_magic_link`, `team_phrase_affordance` and `pipeline_ui`. `js-tests.yml` names some.
   - People's saves this tab wrote, read live for the PR body: `merge_into` 678 (4 in 90 days, last 2026-11-25),
     `unified_title` 269 (0), `discipline` 58 (17), `cross_listed_disciplines` 21 (0), `merge_dismissed` 12 (0). The
     Courses List can already take a saved merge back, so no undo is lost and no row is touched.
   - The `cobi_nav` row `unified-courses` is hidden and harmless: leave it, and say so in the PR.
   - Its one generator edit meets the privacy plugin's refusal (*Safety patterns*). If it refuses, stop and ask Sam.
   - A later PR stops generating the standalone and suggestions files. **Hold it** until the matching view (item 4)
     has settled whether it reads the suggestions (common course into common course).
2. **Finish the memory work** (Phase 1's tools are built; #5347 wrote the slug into 314 ruling rows). Left: rerun
   `kb/_check_sam_rulings_parity.py` on a fresh export and file what is still unbacked; generate `sam_rulings.md` from
   the table; refresh `docs/memory/cpl_memory.md`, last written by hand on 2026-07-24 (the repo is public and every row
   is internal, so first record which rows may appear: S847 suggests verified decisions and pitfalls, title and slug
   only); then sweep the 3,069 proposed rows for the 10 to 15 active workstreams. 1,770 are verified.
3. **The rest of Wave 3,** items 11 to 15 of `docs/reference/commons_views_retirement_plan.md`, in order: exhibit
   assignments, credential overrides, the front page letting go of Commons Subjects, Commons Subjects itself, then the
   course edits, which leaves one course editor.
4. **Then the matching view: a mockup for Sam with real records** (a Claude artifact, First Light, before any build),
   once item 15 leaves one course editor for it to save through. S868's
   advice to him: yes; one component in a bottom bar (his rule: bottom bar for wide work), opened first from SkyView for
   the subject or course in hand, then from `#commons/lists/courses`. Left: courses not yet folded, or, by a switch,
   common courses. Right: closely related common courses. The best match is drawn as a faint line with its confidence;
   a drag or two clicks makes a line, a press on a faint line accepts it, Undo removes it, and one Save writes them all.
   Hover shows title, units, college and description. Dragging one common course into another asks which one stays (a
   C-ID or CCN course always does) and waits for the re-mint, since it changes an identity (Rule 7).
   **Build it from the Details panel** (Sam: *"There's a sidebar now that shows related courses, so maybe could work
   with that"*). For one common course the panel already lists both columns, one above the other: *Stand-alone courses in
   orbit* with Move here (`orbitsOf`), and *Similar courses* by title (`similarTo`, common courses only). The mockup lays
   those two lists side by side, opened by a word in that panel.
   Material, measured: 31,465 of 33,377 stand-alone courses already carry a nearest common course in
   `prototype/ccr_universe.json` (9,277 common courses; `o` the match, `q` its score). `KINE M1750` Swimming -
   Intermediate is a good example. `kb/coci_closest_mid.json` holds the first three matches for 1,860 courses with no
   M-ID. Reuse SkyView's gates (`canMove`, the C-ID rule) and its save; never write a second rule.
5. **After #5354 merges,** add its DONE line to [`skyview-ccr-interface`](reference/lanes/skyview-ccr-interface.md). The
   lane is at its 20,000-byte budget on #5353, so retire a finished line first.
6. **#5351, a newer approved row beats the AI-checked stamp (draft, checks green, COBIx has not answered).** Four
   questions are on the PR. Work his answers in, mark it ready, and post the Ready line once `test` passes. After the
   merge, dispatch `cer-decision-apply.yml` with `plan_dir=kb/cer_decisions_out/2026-12-23-2`, `dry-run` then `commit`
   (2 rows, cohort `exhibits-ftech-304-s867@bot`), and record one live SELECT. That finishes FTECH 304.
7. **Misfiled courses with Sam:** items 110 to 130 five at a time (`misfile_held.json` order), each with every
   college's course, the move, a secondary, and COBIx's read where it differs. Then the re-mint under Rule 7's playbook,
   after adding CNMH, DSPN and UAS Technology to `kb/reference/mq_disciplines.json`.
8. **Thirteen old vault pull requests wait on Sam** (`hunt-queue-vault-25-multi-file-prs-for-sam-s867`, recheck Dec 30).
9. **Check the five exhibit titles after tonight's fold** (California Water, College Algebra, Communications in
   Criminal Justice, Dairy Management, Diesel Engine Principles) on the Exhibits tab.
10. **Not before 00:00Z Dec 24 (night runs):** City College of San Francisco's fresh index and new-only reread, then
   Golden West's reread, with the loader's `--dry` first.
11. **The lanes' own NEXT lines:** [`common-subjects-reference`](reference/lanes/common-subjects-reference.md) (item 7) ·
   [`cer-procedures`](reference/lanes/cer-procedures.md) (item 6) ·
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md): Thursday's rotation at 06:12Z
   Dec 25 · [`library`](reference/lanes/library.md): COBIx's scoring of the 185 unreviewed credentials ·
   [`nc-learning-partners`](reference/lanes/nc-learning-partners.md): the CAEP inventory names the partners ·
   [`repo-size`](reference/lanes/repo-size.md): the Noncredit Summit film needs a SharePoint copy from Sam ·
   [`commons`](reference/lanes/commons.md): retirement wave 3 items 10 to 15 (items 1 and 3) ·
   [`workplan-annual-goals`](reference/lanes/workplan-annual-goals.md): its NEXT list, and 247 bytes to retire.

Small find, not fixed: SkyView labels Cañada College with garbled letters. The course list file carries the name that
way; `ccr_universe.js` near line 1637 already repairs it for one reader, so the label needs the same repair.

Settled, so do not re-ask: the Apprenticeship Sprint card keeps 10,000; requested Library rows wait for the person's
Make the draft; Santiago Canyon is with Sam; high confidence is enough to save
(`r-no-person-only-save-rule-sam-2026-12-23`).

## What worked
- The browser scripts need `PLAYWRIGHT_CHROMIUM=/opt/pw-browsers/chromium`. `npm run sweep` takes about 3 minutes, so
  run it in the background. Its catalog-description check fails here because those files are not in the repo.
- The full `npm test` takes most of an hour here. Run the lane's own tests in parallel with `xargs -P 5`, and start the
  full suite in the background: it found two failures on #5353 that the chosen tests had missed.

## Safety patterns to honor
- COBI and sessions send no email; drafts only.
- The privacy plugin refuses a shell command that touches or names the dashboard generator, because the file holds a
  contact email. Respect a refusal; do not reword a command to get past it.
- `kb/_fold_unclassified.py` with no flag still rewrites the day's report; restore it before committing.

## Watches
The COBIx watcher is dropped at sign-off. No PR subscription, check-in or artifact watch remains.

## Next session
Sky 869.
