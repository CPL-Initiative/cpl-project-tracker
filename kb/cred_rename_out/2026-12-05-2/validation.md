# Credential Rename Apply Receipt — 2026-12-05

Applied: `2026-12-05T22:35:00Z`

**5 renames + 0 confirmed merges applied** across credentials.json + unified_titles.json + coci_articulations.json.

## Renames applied

| Old unified_title | → | New unified_title |
|---|---|---|
| `Certified SOLIDWORKS Associate (CSWA)` | → | `Certified SolidWorks Associate (CSWA)` |
| `Investigative report writing for public safety personnel` | → | `Investigative Report Writing for Public Safety Personnel` |
| `Programming Concepts and Methodology 1 (C++)` | → | `Programming Concepts and Methodology (C++)` |
| `Remote Pilot Ground School for small Unmanned Aircraft Systems (sUAS)` | → | `Remote Pilot Ground School for Small Unmanned Aircraft Systems (sUAS)` |
| `United States History since 1865` | → | `United States History Since 1865` |

## Confirmed merges applied (records folded into the existing key)

_None._

## Held: folds into a family title (never folded)

- `ASE Certification (any A1–A8)` (merge) into `ASE Certificate Bundles`: held: the target is a family title; these rows become family tags
- `ASE Master Automobile Technician` (merge) into `ASE Certificate Bundles`: held: the target is a family title; these rows become family tags
- `ASE Master Automobile Technician (A1–A8) or L3` (merge) into `ASE Certificate Bundles`: held: the target is a family title; these rows become family tags
- `ASE Master Medium/Heavy Truck Technician (T1–T8)` (merge) into `ASE Certificate Bundles`: held: the target is a family title; these rows become family tags

## Issuer of each folded title (kb/fold_issuer.py)

_No folds._

## Per-file results

### `credentials.json`

- **before_count**: 2863
- **after_count**: 2863
- **rekeyed**: 5
- **already_applied**: 0
- **not_found**: 0

### `unified_titles.json`

- **before_count**: 6272
- **rewrites**: 15
- **untouched**: 6257

### `coci_articulations.json`

- **articulation_records**: 4591
- **rewrites**: 4
- **pre_counts_old**: `{"Investigative report writing for public safety personnel": 2, "Programming Concepts and Methodology 1 (C++)": 1, "Remote Pilot Ground School for small Unmanned Aircraft Systems (sUAS)": 1}`
- **post_counts_new**: `{"Investigative Report Writing for Public Safety Personnel": 2, "Programming Concepts and Methodology (C++)": 1, "Remote Pilot Ground School for Small Unmanned Aircraft Systems (sUAS)": 1}`

## Rollback

`python3 kb/_cred_rename_undo.py <this folder>` puts back every value this apply changed, renames and merges alike, from `undo.json` beside this receipt; it refuses a value changed since, unless `--force`, which skips each drifted fold group whole. `--supabase-plan` writes the kb_curation reversal from every `supabase_log*.json` as guarded SQL for a person to run under Rule 10.

