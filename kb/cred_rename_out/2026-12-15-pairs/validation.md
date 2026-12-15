# Pair re-point apply receipt — 2026-12-15

List: `kb/exhibit_blocker_rules_list.json`. Run: `2026-12-15T23:51:01Z`.

144 of 153 applicable rows applied, 9 held. 142 local-title links changed, 66 canonical keys created, 84 articulations re-issued across 82 pairs; 4508 articulations untouched.

Applied by batch: `{"cert_twin": 83, "left_keep": 61}`. By grain: `{"title": 144}`.

Plan digest: `e0149e7c75046f47`.

## Held

- exhibit grain: 7
- no credited course: 2

## Rollback

`python3 kb/_cred_rename_apply.py --undo-pairs <this folder>` puts back every value in `pair_undo.json` and refuses one changed since. `--force` leaves each local title that holds a changed value whole (its link and its articulations) and any created canonical that changed or is still named, restores the rest, and lists what it left in `pair_undo_skipped.json`. No local title is edited and no canonical is renamed, so nothing else needs reversing.

