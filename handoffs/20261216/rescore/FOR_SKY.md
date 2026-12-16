# FOR_SKY: Courses card confidence rescore (COBIx handoff, Dec 16, 2026)

Land the Courses card confidence rescore as **one PR**. It is low-risk code plus one small data backfill. Nothing here has been applied to main or to the database.

## Rulings this carries out
- Ruling, Dec 15 (3:52 PM PT): confidence credits curation already done. A person's ruling or confirm counts fully (1.00). An AI-checked value with a receipt and a passed check gets partial credit. A value with neither stays unchanged.
- Ruling, Dec 16 (6:36 AM PT): the Nov 24 bulk confirm by subject code, the 1,309 statewide filings in `kb/status/subject_decisions.json` saved within one minute (2026-11-24 12:46 UTC), counts as partial credit, not as a full human confirm. Every other human receipt keeps full credit.
- Ruling, Dec 16 (6:50 AM PT): the partial-credit weight is **0.75**.

## What is here
| File | What it is |
|---|---|
| `patch/row_audit.diff`, `patch/_row_audit.py` | `kb/_row_audit.py`: adds the `ai-checked` state, `_load_receipts` and `_apply_receipts`, the weight setting, and the bulk-confirm-as-partial rule |
| `patch/ccr_seed_recheck_dryrun.diff`, `patch/_ccr_seed_recheck_dryrun.py` | `kb/_ccr_seed_recheck_dryrun.py`: writes a per-card verdict to `kb/ccr_seed_recheck_dryrun/verdicts.json`, the AI receipt |
| `evidence/rerun_summary_courses_2026-12-16.json` | The Courses bot's Dec 16 dry rerun summary (baseline 0431aed) |
| `evidence/cobix_rerun_on_main.json` | COBIx's rerun of this patch on 0431aed and on origin/main 0109d887e8 |
| `evidence/counts.py`, `evidence/cmp.py` | The counting and no-card-down comparison scripts used for that check |
| `m1152_backfill/kine_m1152_keep_backfill.sql` | The KINE M1152 Keep backfill (not applied) |

Both diffs apply cleanly to origin/main 0109d887e8 (`git apply --check`). The Dec 16 patch is the Dec 15 patch (already on `cobix/handoff-20261215-remint` under `rescore_patch/`) plus one change: a statewide filing match that depends on one of the 1,309 bulk filings is recorded as class `bulk` and scored at the `ai-checked` weight instead of `curated`. A card whose matching codes all come from the other 11 filings keeps full credit, and a card that also has a card-tied human receipt keeps full credit (a person's receipt always wins).

## 1. Apply the patch
```
git apply handoffs/20261216/rescore/patch/row_audit.diff
git apply handoffs/20261216/rescore/patch/ccr_seed_recheck_dryrun.diff
python3 kb/_ccr_seed_recheck_dryrun.py      # writes kb/ccr_seed_recheck_dryrun/verdicts.json
python3 kb/_row_audit.py
```
Commit `verdicts.json`.

## 2. Weight as a setting, default 0.75
The patch reads the weight in this order: env `COBI_AI_CHECKED_WEIGHT`, then optional `kb/status/confidence_settings.json` (`{"ai_checked_weight": 0.75}`), then the default 0.75. Keep one setting with default 0.75; a committed settings file is optional. A value outside 0 to 1 falls back to 0.75.

## 3. Bulk confirm as partial
Already in the patch (`BULK_CONFIRM_MINUTE = "2026-11-24T12:46"`, class `bulk`). Pin the minute rather than "the busiest minute", so later filings cannot change which filings count as bulk.

## 4. KINE M1152 Keep backfill
A Keep ruling on KINE M1152 (2026-11-09, `kb/ccr_procedures.json` requests, state `to_write`) never saved its discipline row, the issue #3447 pattern. The overlay holds only its `unified_title`. Run `m1152_backfill/kine_m1152_keep_backfill.sql` the way the 2026-12-02 KINE backfill ran (INSERT only, ON CONFLICT DO NOTHING, read before writing, receipt with before-values). The discipline stays Kinesiology. The rescore already credits the ruling as human through `kb/ccr_procedures.json`, so the backfill does not change the counts; it makes the saved record match the ruling. A database write follows the usual data-load review (reviewed once on its script and load step).

## 5. Tests
- Counts at 0.75: cards at 85+ = 9,204, at 90+ = 4,954, needs repair = 397, 15,885 counted, 4,542 of 9,044 discipline-only reviews cleared to 85.
- No card moves down against the baseline (0 cards).
- A bulk-dependent filing match scores `ai-checked`, never `curated`; the other 11 filings and card-tied human receipts still score `curated`.
- The weight setting defaults to 0.75 (0.50 gives 5,913 at 85+, 0.80 gives 9,543).
- No discipline value changes; a receipt only confirms the value the card carries.
- If the Subjects refiles below land first, pin the tests to ranges or re-baseline and say so in the PR.

## 6. Wire into Refresh everything
- `scripts/daily_build.sh` runs `kb/_ccr_seed_recheck_dryrun.py --doubt` and then `git checkout -- kb/ccr_seed_recheck_dryrun/`, which would throw away a freshly written `verdicts.json`. Either write the verdicts outside that folder (and point `RECHECK_VERDICTS` there), or narrow the checkout so `verdicts.json` survives and is committed by the daily build, before the auditor step (`python3 kb/_row_audit.py`).
- Make sure a refresh regenerates `verdicts.json` and then the audit, so the scores stay current.

## 7. Courses and M-IDs card
Show the 85+ headline change on the Courses and M-IDs card (ready at 85+: 4,322 -> 9,204 on today's data), in plain words, with no person's name in any label or attribution.

## 8. Expected shift
The Subjects Dec 15 refiles (PE to KINE, CA to ITIS, PLS and PLSC to HORT) are staged on `cobix/handoff-20261215-commons-cards` and not on main yet. Once they land, the counts will shift a little.

## Counts COBIx got
Applied to origin/main 0109d887e8 and reran the auditor: baseline 4,322 at 85+, 2,352 at 90+, 516 needs repair; with the patch at 0.75: **9,204**, **4,954**, **397**; 7,980 cards up, **0 down**; 15,885 counted. Same on 0431aed, and 0 of 15,885 per-card scores differ from the Courses bot's Dec 16 rerun. KINE M1152 goes 0.80 -> 0.96.
