# Held exhibit titles: Sam's 103 rulings and fixes F1 to F6 (2026-12-14)

Staged by COBIx for Sky. Sam ruled all 103 held exhibit titles on Dec 14, 2026, in the Exhibits bot's chat:
97 kept in one batch at 8:35 AM PT, and the last 6 decided one at a time between 9:36 and 9:39 AM PT. He kept every call.
Loading the rows takes the held list from 103 to 0.

**Updated about 9:50 AM PT:** the alias spellings now load as their own `kb_curation` rows, so they do not come back to Sam as new held titles.
The load is now **114 rows: 103 ruled titles + 11 alias rows**.

## Box path to repo path

| Box path | Repo path (branch `cobix/handoff-20261214`) |
|---|---|
| `/workspace/commons-bots/exhibits/held-titles-2026-12-14/README.md` | `handoffs/20261214/held-titles/exhibits-README.md` |
| `/workspace/commons-bots/exhibits/held-titles-2026-12-14/held-103-rulings-2026-12-14.json` | `handoffs/20261214/held-titles/held-103-rulings-2026-12-14.json` |
| `/workspace/commons-bots/exhibits/held-titles-2026-12-14/held-103-rulings-2026-12-14.csv` | `handoffs/20261214/held-titles/held-103-rulings-2026-12-14.csv` |
| `/workspace/commons-bots/exhibits/held-titles-2026-12-14/root-cause.md` | `handoffs/20261214/held-titles/root-cause.md` |
| `/workspace/held-titles-staging/held_titles_103_staged.json` (built by COBIx) | `handoffs/20261214/held-titles/held_titles_103_staged.json` |
| `/workspace/held-titles-staging/held_titles_103_staged.csv` (built by COBIx) | `handoffs/20261214/held-titles/held_titles_103_staged.csv` |
| `/workspace/held-titles-staging/held_titles_103_load.sql` (built by COBIx) | `handoffs/20261214/held-titles/held_titles_103_load.sql` |
| `/workspace/held-titles-staging/held_titles_103_undo.sql` (built by COBIx) | `handoffs/20261214/held-titles/held_titles_103_undo.sql` |

## Files

- `held_titles_103_staged.json`: 114 staged `kb_curation` rows in the table's column names (`course_id`, `field`, `value`, `reviewer_email`, `reviewed_at`), as used by the earlier exhibit title loads (`kb/migrations/2026-12-05_s776_exhibit_held_card_titles.sql`, `kb/migrations/2026-12-11_s794_another_look_rulings.sql`). `field` is `unified_title_assignment` and `reviewer_email` is `slee@cccco.edu`. The first 103 rows are the ruled titles (`course_id` = `_UNCLASSIFIED::<raw>`, `reviewed_at` = the time of Sam's ruling). The last 11 are alias rows (`row_kind` "alias of row N", `alias_of` = the parent's key). The file keeps its `103` name so earlier links still work.
- `held_titles_103_staged.csv`: the same 114 rows for people to read.
- `held_titles_103_load.sql`: the add-only load. `INSERT ... ON CONFLICT (course_id, field) DO NOTHING`, `-- declared-rows: public.kb_curation 114 max`. A row already saved on a key stays as saved.
- `held_titles_103_undo.sql`: the undo. Deletes only rows this load inserted, and only while each still holds exactly the key, value, reviewer and reviewed_at the load wrote.
- `held-103-rulings-2026-12-14.json` / `.csv`: the Exhibits bot's rulings, the source of the staged rows. Unchanged: 103 rows.
- `root-cause.md`: fixes F1 to F6.
- `exhibits-README.md`: the Exhibits bot's own README.

## Counts (checked by COBIx)

- Staged rows: **114** = 103 ruled titles + 11 alias rows. Distinct keys: 114. Duplicate keys: 0.
- The 103 ruled-title rows match the rulings JSON row for row on `course_id`, `field`, `value`, `reviewer_email`, `reviewed_at` and `aliases`. The source CSV agrees with the JSON on all 103.
- Each of the 11 alias rows has the same `field`, `value`, `reviewer_email` and `reviewed_at` as its parent row.
- Rulings: 97 batch keeps (reviewed_at 2026-12-14T16:35:00Z, 8:35 AM PT); 6 one-at-a-time decisions (rows 57 and 58 at 17:36Z, 66 and 67 at 17:38Z, 95 and 98 at 17:39Z).
- Aliases: 7 rows carry 12 aliases (rows 1, 57, 58, 66, 67, 90, 98). 11 became rows. 1 was skipped (see below).
- Load SQL: 114 value tuples, each equal to its staged row. Undo SQL: 114 tuples, each equal to its staged row. Staged CSV: 114 rows.
- None of the 103 raws is in `kb/unified_titles.json` on main.

## Alias rows

`public.kb_curation` has no alias column. Each alias spelling is staged as its own row: `course_id` = `_UNCLASSIFIED::<alias>`, with the same field, value, reviewer and reviewed_at as its parent row.

| Alias row | Alias key | Value (same as parent) | Parent |
|---|---|---|---|
| 1a1 | `_UNCLASSIFIED::Introduction to Public Speaking` | Public Speaking | row 1 |
| 57a1 | `_UNCLASSIFIED::Servicing I` | Refrigeration Servicing Procedures 1 | row 57 |
| 57a2 | `_UNCLASSIFIED::Servicing 1` | Refrigeration Servicing Procedures 1 | row 57 |
| 58a1 | `_UNCLASSIFIED::Servicing II` | Refrigeration Servicing Procedures 2 | row 58 |
| 58a2 | `_UNCLASSIFIED::Servicing 2` | Refrigeration Servicing Procedures 2 | row 58 |
| 66a1 | `_UNCLASSIFIED::Modern Water Works I` | Water Distribution 1 | row 66 |
| 66a2 | `_UNCLASSIFIED::Modern Water Works 1` | Water Distribution 1 | row 66 |
| 67a1 | `_UNCLASSIFIED::Modern Water Works II` | Water Distribution 2 | row 67 |
| 67a2 | `_UNCLASSIFIED::Modern Water Works 2` | Water Distribution 2 | row 67 |
| 90a1 | `_UNCLASSIFIED::Introduction to Cisco Networks (Cisco)` | Introduction to Cisco Networks | row 90 |
| 98a2 | `_UNCLASSIFIED::Kia Service Technician: Maintenance` | Kia Elite Certification: Maintenance Technician | row 98 |

**Skipped:** row 98's alias "KIA University Certification Service Technician Maintenance". Its key `_UNCLASSIFIED::KIA University Certification Service Technician Maintenance` is row 98's own key, because the alias is the raw title itself. Row 98 already loads that key with the same ruling.

**Duplicate check:** a read-only SELECT on live `public.kb_curation` (46,092 rows) on Dec 14, about 9:50 AM PT, found no row on any of the 103 ruled keys or any of the 12 alias keys, exact or case-insensitive. No alias key repeats another staged key, apart from the skipped one above.

## Line numbers on current main (1217d65)

- F2: `issuer_conflicts` is still at `kb/_cer_procedures.py:338-347`. It is now called at :966 and :1030 (root-cause.md says :935 and :997).
- F3: `proposal_of` now starts at `kb/_build_exhibits_review.py:169`. The line that returns the untidied course title is :186 (root-cause.md says :180-185).
- F4: `shares_words` is in `kb/_cer_procedures.py:244-253`, not `_build_exhibits_review.py`. The `if len(mine) < 2 ... return True` line is :251.
- F5: `_CODE_LEFT` is still at `kb/_cer_procedures.py:183`.
- F1: `SURE = 0.85` is still at `kb/_cer_procedures.py:98`. The confidence hold is now at :1036.
- F6: `settle()` in `kb/_build_exhibits_review.py` now starts at :268.

## Notes

- Row 58 (LATTC REF A/C 188) joins the live "Refrigeration Servicing Procedures 2" exhibit alongside REF A/C 143. That matches Courses' model course HVAC M1080 (members HVAC M10TU = 143 and M10TW = 188), so there is no conflict.
- FYI for Courses or the CPL team, not part of this filing: the Pierce Hyundai and Kia entry-level maintenance certs each earn 8 units of brakes and manual-transmission credit.
