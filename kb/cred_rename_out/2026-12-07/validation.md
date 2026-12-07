# Credential Rename Apply Receipt — 2026-12-07

Applied: `2026-12-07T14:13:20Z`

**1 renames + 0 confirmed merges applied** across credentials.json + unified_titles.json + coci_articulations.json.

## Renames applied

| Old unified_title | → | New unified_title |
|---|---|---|
| `ASE Bundle — A6 or T6 + L3` | → | `ASE Bundle: A6 or T6 + L3` |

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

- **before_count**: 2868
- **after_count**: 2868
- **rekeyed**: 1
- **already_applied**: 0
- **not_found**: 0

### `unified_titles.json`

- **before_count**: 6336
- **rewrites**: 1
- **untouched**: 6335

### `coci_articulations.json`

- **articulation_records**: 4591
- **rewrites**: 2
- **pre_counts_old**: `{"ASE Bundle — A6 or T6 + L3": 2}`
- **post_counts_new**: `{"ASE Bundle: A6 or T6 + L3": 2}`

## Rollback

`python3 kb/_cred_rename_undo.py <this folder>` puts back every value this apply changed, renames and merges alike, from `undo.json` beside this receipt; it refuses a value changed since, unless `--force`, which skips each drifted fold group whole. `--supabase-plan` writes the kb_curation reversal from every `supabase_log*.json` as guarded SQL for a person to run under Rule 10.

