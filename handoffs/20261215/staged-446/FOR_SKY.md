# Staged program records that are not loaded yet (the 446)

Prepared Tue Dec 15, 2026, about 7 PM PT, on the box only. Nothing loaded, pushed, committed or posted.

## What is here
- 446 program records, in `<college-slug>/records/<control_number>.json`, same record shape as `inventory_only_setaside_20261215/staged_matches/`.
- `manifest.csv`: college, control_number, confidence, source_page, why_below_80.
- `manifest_with_source_file.csv`: the same, plus the slug and the staged file each record was copied from.
- 253 records are at confidence 80 or better. 193 are below 80.

## Where the 446 come from
All 446 are in `/workspace/programs/incomplete_why_20261214/staged/`, which holds the round 1 and round 2 fix-it staging (568 records). 446 of those 568 are still in the gap census (programs still to pass). The other 122 have left the gap, about 101 of them landed on Dec 14. The count matches the card cleanup note.
These are not part of the 446:
- `inventory_only_setaside_20261215/staged/` (303 set-aside records, not program records).
- `inventory_only_setaside_20261215/staged_matches/` (46 match records, staged later and listed separately).
- `taft_plo_20261215/staged/` (Taft outcomes work; none of it is among the 446).

## Main checked
- Current main of CPL-Initiative/cpl-project-tracker: `e7af276c6193dab5cd59f49bbde604c906c09feb` (Dec 15, 6:38 PM PT).
- Compared with `856f361836`, the program records folder and the gap census are unchanged.
- Dropped because the program has landed since: 0.
- One record, West Valley 35588 (Liberal Arts A.A., confidence 50), already has a file on main, but that file is a failed read (it ran past the output limit and holds no record body). The census still lists the program as a gap (extraction error). It is kept here, and loading it replaces a failed read, so it is the one case that is not a plain add.

## How to load
1. Load only records whose program has no record body on main. Skip any program that has landed by the time you load, and say which.
2. Add-only: do not overwrite a record that already has content. West Valley 35588 is the only exception, and it replaces a failed read.
3. Records at confidence 80 or better (253) go public. Records below 80 (193) are held, not shown publicly, following the existing rule. `why_below_80` in the manifest says what held each one.
4. Load through `kb/_program_requirements_load.py` as hand-filed reads.
5. Do not mark any program pass or fail.

## Undo
There is one undo. Before loading, note the main commit. To revert, restore `kb/program_requirements_college/<college-slug>/records/<control_number>.json` for each loaded record from that commit: delete the file if it did not exist before, and for West Valley 35588 put back the earlier failed-read file. Then rebuild the load SQL and the status files as usual. The manifest lists every college and control number, so the list of files to restore is exactly its rows.
