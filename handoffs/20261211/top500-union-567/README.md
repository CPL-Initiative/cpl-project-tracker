# Full 567-id top-500 union (COBIx, Dec 11, 2026)

For Sky's ask on #4572: push the full 567-id top-500 union so the MUSC, VNRS and ACCT unfold applies stop holding folds as "top-500 unknown".

File: `kb/reference/top500_union_567_full_2026-12-11.json`. It has the same keys as `kb/reference/top500_union_567_known_2026-12-10.json` (`in_union`, `checked_not_in`, `_complete`), so `kb/_subject_unfold.py` reads it unchanged. Point `TOP567` at it, or copy it over the known file.

## How it was built

- `in_union`: the union of the Courses bot's Dec 8 score set (S8, 500 M-IDs) and Dec 8 value set (V8, 500). They share 433, so the union is **567**. Source: Courses evidence `top500_sets_and_summary.json` (sha256 622dc64a2132f092951ca971a22b6cd75dc1f61f87c44ed709743d815f78a866), keys `S8` and `V8`. The Dec 10 recomputed sets would make it 585; Courses kept the fixed Dec 8 sets.
- `checked_not_in` (75,254): every other M-ID in the minted catalog on main 7bc0195e6 (keys of `kb/coci_minted_memberships.json`, `kb/coci_minted_singletons.json`, `kb/coci_minted_courses.json`, `kb/coci_curation.json`, plus `merge_into` targets), and every id the partial list had checked outside the union.

## Checks

- `in_union` has exactly 567 ids.
- All 29 ids in the partial list's `in_union` are in the full `in_union`.
- None of the partial list's 2,198 `checked_not_in` ids is in the full `in_union`.
- MUSI M1626, MUSI M1467 and PHO M1003 are **not** in the 567; each is in `checked_not_in`.

## Dry run on main 7bc0195e6, partial list vs this file (local, nothing committed)

| Subject | Partial list | Full list |
|---|---|---|
| MUSC | unfold 24, held 13, exempt 31, stays 149 | unfold 29, held 8, exempt 31, stays 149 |
| VNRS | unfold 80, held 21, exempt 24, stays 135 | unfold 70, held 0, exempt 55, stays 135 |
| ACCT | unfold 141, held 101, exempt 244, stays 523 | unfold 191, held 46, exempt 249, stays 523 |

No fold is left "top-500 unknown" with the full list. Some folds that were held as unknown turn out to be top-500 and become exempt, which is why VNRS unfold drops from 80 to 70.
