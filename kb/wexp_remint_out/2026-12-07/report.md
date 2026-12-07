# WEXP cleanup A1 re-mint: nine work-experience M-IDs to WEXP - dry run 2026-12-07

The ruling: Sam, Dec 7 2026, 5:52 AM PT, Subjects' chat ("as recommended, with the holds kept"): WEXP cleanup section A1, nine whole M-IDs re-minted under WEXP through the re-mint playbook. The re-mint runs under the playbook (docs/coursecontrolnumber_remint.md, docs/reference/mid_lifecycle.md). Nothing is applied.

## Validation

- **V0_pinned_nine**: pass
- **V0b_nothing_merged_into_them**: pass
- **P0_not_applied**: pass
- **V2_new_ids_unique_and_free**: pass
- **V3_codes_and_bands**: pass

## Moves (9 M-IDs, 11 member courses, to WEXP / Work Experience Instructors)

| Old id | New id | How | Title | Discipline before | Members | Local courses |
|---|---|---|---|---|---:|---|
| BUSI M1091 | WEXP M1091 | kept number | Work Exp/Bus Adm | Business | 2 | Cerritos College BA 173; Cerritos College BA 174 |
| BUSI M10QJ | WEXP M10QJ | kept number | CO-OP-ED - Business | Business | 1 | Saddleback College CWE 180 |
| CDEV M10TB | WEXP M10TB | kept number | Child Development & Education Work Exper | Child Development/Early Childhood Education | 1 | College of the Desert CDE 095A |
| ELET M10FR | WEXP M10FR | kept number | Cooperative Career Education | Electronics | 1 | El Camino College ECHT 95 |
| FIRE M1320 | WEXP M1320 | kept number | Fire Protection Work Exp | Fire Technology | 2 | City College of San Francisco F SC 105A; F SC 105E |
| ITIS M11PO | WEXP M11PO | kept number | Directed Work Exp in Csis | Computer Information Systems | 1 | Grossmont College CSIS 282 |
| REAL M10DR | WEXP M10DR | kept number | Real Estate Work Exper | Real Estate | 1 | Cerritos College RE 174A |
| REAL M10DS | WEXP M10DS | kept number | Work Exper/Real Estate | Real Estate | 1 | Cerritos College RE 172 |
| THTR M10RN | WEXP M10RN | kept number | Work Exp in Theatre Arts | Drama/Theater Arts | 1 | Sacramento City College TA 498 |

## Pinned, waiting on the A2 delete

These move with a fresh dry run once kb/migrations/2026-12-07_s777_wexp_a2_unmerge.sql has applied (hunt row hunt-subjects-wexp-crim-m10hy-after-a2):

- CRIM M10HY: merged into CRIM M1330 until the A2 delete applies

## After the review: the apply, in one cron window

1. Run `kb/wexp_remint_out/2026-12-07/fresh_read.sql` (one SELECT, one JSON value) and save it as live.json.
2. `python3 kb/_wexp_remint.py --apply --receipt kb/wexp_remint_out/2026-12-07/alias_map.json --fresh-read live.json` (P1 and P3 gate it).
3. Register the receipt in `kb/alias_chain.py` ALIAS_MAPS in the same commit, and run `python3 kb/_post_apply_chain.py` (promotions, crnc mirrors).
4. `python3 kb/_wexp_remint.py --rekey-skyview --receipt kb/wexp_remint_out/2026-12-07/alias_map.json`, then rebuild the payloads the lints check.
5. After the merge, before the next cron's curation sync: dispatch `supabase-rekey.yml` with `alias_map_path=kb/wexp_remint_out/2026-12-07/alias_map.json`, then dispatch the daily build.
