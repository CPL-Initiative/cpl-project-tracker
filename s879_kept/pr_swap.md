Find and replace comes to the Exhibits list of College Collections, so the old list can go (**CC step 12 of the PR order**, part 4b, second of three).

Sam, December 26 (relayed, 9:05 AM PT), on what to keep of the old Exhibits list: find and replace, *Edit* on any row, the download and *Combinations waiting*. *Edit* is live since #5529; the download and the filter came with #5563.

**A person's steps.** *Find and replace*, a word beside the list, opens a box over it at `#commons/lists/exhibits/job/replace`. They pick titles, issuing agencies or training sites, type the words, and press to see the changes: each one before and after, with a tick. Nothing is saved until they press *Save*, which names how many it saves. *Undo* takes the same rows back, and gives back a name a person had saved.

**Its saves are the title editor's own saves.** `swapRows` hands each change to the same check and the same rows the editor writes (`titleCheck` and the editor's row builder in `commons_jobs.js`), so there is one rule, not two:
- a graded title never joins a certification-based one; the editor's stop stands beside that change and nothing is saved;
- a name that is a title already says it will join it;
- a training site keeps the college saved beside it;
- the first save the records refuse ends the press, and the rest are not tried;
- 200 changes at a time, the rest shown again after.

**Two notes of COBIx's on #5563 are in here.** The wide read of saved combinations feeds one filter, so its failure or silence can no longer turn saving off on the whole list; two checks in `canonical_lists_exhibits` hold it, and both catch the old behavior. The comment above that read says what it does now. His third option, building the spreadsheet from row values, is left out on purpose: the file is written from the page's own cells, so the two cannot differ.

**Checked**
- `cc_find_and_replace` 22 of 22, `cc_combinations_waiting` 6 of 6 (was 5), `canonical_lists_exhibits` 75 of 75 (was 73). No recorded count is lowered.
- 13 planted mistakes, each caught.
- Every test that names a changed file: SWEEP_HERE.
- Looked at in a browser at 1440 and 390 wide. Both of its new accessibility views, light and dark, are clean.

No new table, no migration, no link to an old view. **Next:** the old list and its side panel leave the Exhibits tab.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01Rvwe2X6Dpxyt5JzuMAcusJ
