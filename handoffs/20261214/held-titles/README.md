# Held exhibit titles: Sam's 103 rulings and fixes F1 to F6 (2026-12-14)

Staged by COBIx for Sky. Sam ruled all 103 held exhibit titles on Dec 14, 2026, in the Exhibits bot's chat:
97 kept in one batch at 8:35 AM PT, and the last 6 decided one at a time between 9:36 and 9:39 AM PT. He kept every call.
Loading the 103 rows takes the held list from 103 to 0.

## Box path to repo path

| Box path | Repo path (branch `cobix/handoff-20261214`) |
|---|---|
| `/workspace/commons-bots/exhibits/held-titles-2026-12-14/README.md` | `handoffs/20261214/held-titles/exhibits-README.md` |
| `/workspace/commons-bots/exhibits/held-titles-2026-12-14/held-103-rulings-2026-12-14.json` | `handoffs/20261214/held-titles/held-103-rulings-2026-12-14.json` |
| `/workspace/commons-bots/exhibits/held-titles-2026-12-14/held-103-rulings-2026-12-14.csv` | `handoffs/20261214/held-titles/held-103-rulings-2026-12-14.csv` |
| `/workspace/commons-bots/exhibits/held-titles-2026-12-14/root-cause.md` | `handoffs/20261214/held-titles/root-cause.md` |
| `/workspace/held-titles-staging/held_titles_103_staged.json` (built by COBIx) | `handoffs/20261214/held-titles/held_titles_103_staged.json` |
| `/workspace/held-titles-staging/held_titles_103_load.sql` (built by COBIx) | `handoffs/20261214/held-titles/held_titles_103_load.sql` |
| `/workspace/held-titles-staging/held_titles_103_undo.sql` (built by COBIx) | `handoffs/20261214/held-titles/held_titles_103_undo.sql` |

## Files

- `held_titles_103_staged.json`: 103 staged `kb_curation` rows in the table's column names (`course_id`, `field`, `value`, `reviewer_email`, `reviewed_at`), as used by the earlier exhibit title loads (`kb/migrations/2026-12-05_s776_exhibit_held_card_titles.sql`, `kb/migrations/2026-12-11_s794_another_look_rulings.sql`). `course_id` is `_UNCLASSIFIED::<raw>`, `field` is `unified_title_assignment`, `reviewer_email` is `slee@cccco.edu`, and `reviewed_at` is the time of Sam's ruling. Each row also carries `aliases`, `issuer`, `colleges` and `how` for reference.
- `held_titles_103_load.sql`: the add-only load. `INSERT ... ON CONFLICT (course_id, field) DO NOTHING`, `-- declared-rows: public.kb_curation 103 max`. A row already saved on a key stays as saved.
- `held_titles_103_undo.sql`: the undo. Deletes only rows this load inserted, and only while each still holds exactly the key, value, reviewer and reviewed_at the load wrote.
- `held-103-rulings-2026-12-14.json` / `.csv`: the Exhibits bot's rulings, the source of the staged rows.
- `root-cause.md`: fixes F1 to F6.
- `exhibits-README.md`: the Exhibits bot's own README.

## Counts (checked by COBIx)

- Staged rows: 103. Distinct keys: 103. Duplicate keys: 0.
- Every `course_id`, `field`, `value`, `reviewer_email`, `reviewed_at`, `aliases`, `issuer` and `colleges` matches the rulings JSON row for row. The CSV agrees with the JSON on all 103.
- Rulings: 97 batch keeps (reviewed_at 2026-12-14T16:35:00Z, 8:35 AM PT); 6 one-at-a-time decisions (rows 57 and 58 at 17:36Z, 66 and 67 at 17:38Z, 95 and 98 at 17:39Z).
- Aliases: 7 rows carry 12 aliases (rows 1, 57, 58, 66, 67, 90, 98).
- Load SQL: 103 value tuples, each equal to its staged row. Undo SQL: 103 tuples, each equal to its staged row.
- None of the 103 raws is in `kb/unified_titles.json` on main.

## Aliases

`public.kb_curation` has no alias column, and no alias field is used in earlier `kb_curation` loads. The load writes only the five columns above. The aliases stay on the staged rows so Sky can file them wherever search aliases are kept, if anywhere.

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
