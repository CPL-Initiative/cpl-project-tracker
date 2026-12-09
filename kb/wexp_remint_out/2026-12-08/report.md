# WEXP cleanup A2 re-mint: the A2 work-experience M-ID (CRIM M10HY) to WEXP - dry run 2026-12-08

The ruling: Sam, Dec 7 2026, 5:52 AM PT, Subjects' chat ("as recommended, with the holds kept"): WEXP cleanup section A2, CRIM M10HY re-minted under WEXP once the A2 unmerge applied (run 48009079867, #4345). The re-mint runs under the playbook (docs/coursecontrolnumber_remint.md, docs/reference/mid_lifecycle.md). Nothing is applied.

## Validation

- **V0_pinned_nine**: pass
- **V0b_nothing_merged_into_them**: pass
- **P0_not_applied**: pass
- **V2_new_ids_unique_and_free**: pass
- **V3_codes_and_bands**: pass

## Moves (1 M-IDs, 1 member courses, to WEXP / Work Experience Instructors)

| Old id | New id | How | Title | Discipline before | Members | Local courses |
|---|---|---|---|---|---:|---|
| CRIM M10HY | WEXP M10HY | kept number | Work Exp: Admin of Justice | Administration of Justice | 1 | Santa Barbara City College AJ 290 |

## After the review: the apply, in one cron window

1. Run `kb/wexp_remint_out/2026-12-08/fresh_read.sql` (one SELECT, one JSON value) and save it as live.json.
2. `python3 kb/_wexp_remint.py --apply --receipt kb/wexp_remint_out/2026-12-08/alias_map.json --fresh-read live.json` (P1 and P3 gate it).
3. Register the receipt in `kb/alias_chain.py` ALIAS_MAPS in the same commit, and run `python3 kb/_post_apply_chain.py` (promotions, crnc mirrors).
4. `python3 kb/_wexp_remint.py --rekey-skyview --receipt kb/wexp_remint_out/2026-12-08/alias_map.json`, then rebuild the payloads the lints check.
5. After the merge, before the next cron's curation sync: dispatch `supabase-rekey.yml` with `alias_map_path=kb/wexp_remint_out/2026-12-08/alias_map.json`, then dispatch the daily build.
