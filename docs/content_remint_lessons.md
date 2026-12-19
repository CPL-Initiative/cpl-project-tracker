---
title: The content re-mint — lessons and state
date: 2026-12-19
last_updated: 2026-12-19
session: 839 (SkyShearwater, the Batch-1 apply)
tags: [re-mint, content-remint, m-id, cross-list, alias-chain, lessons]
artifacts:
  - kb/_content_remint.py and kb/_content_remint_apply.py
  - kb/content_remint_out/2026-12-18/apply/ (plan, alias_map, split_manifest, rollback, report)
  - kb/migrations/2026-12-18_s839_content_remint_b1.sql (rollback beside it)
  - kb/receipts/migration_s839_content_remint_b1_50391427200.json
related:
  - docs/reference/mid_lifecycle.md (the re-mint record)
  - docs/reference/lanes/common-subjects-reference.md
  - docs/coursecontrolnumber_remint.md (the playbook)
---

# The content re-mint — lessons and state

The content re-mint re-keys and splits M-IDs on course content (descriptions, outcomes, objectives) rather than on
titles. Batch 1 was planned at S819 (#4893, a dry run) and applied at S839.

## S839 SkyShearwater (2026-12-18): Batch 1 applied

- **The gate:** COBIx cleared the discipline gate (`d-batch-1-remint-discipline-gate-cleared-2026-12-18`) on the live
  disciplines, after the three statewide subject filings (KIN, ART, CHICANO) settled the held groups.
- **What moved:** 20 re-keys and 5 discipline-only moves (BUSI M1019 to ACCT M1110, ITIS M1417 to BUSI M1523), 7 held
  cards split plus ELEC M1047, 80 cross-lists, ELEC M1045, M9011 and M9046 to Welding, no retirements (ITIS M1578 and
  MACH M1063 kept).
- **Sam's rule:** ELEC, ELET and ELCT stay separate MQ disciplines and cross-list
  (`r-electricity-electronics-cross-list-sam-2026-12-18`).
- **Order of operations held:** the re-key (`supabase-rekey` run 50388866495, 23 ids) ran before the `kb_curation`
  apply (`supabase-migrate` run 50391427200, 109 guarded rows), and one live read-back on #5091 recorded the outcome:
  cross_lists 80, CNST M1189 pointers 7, BUSI M1019 rows 0, ACCT M1110 rows 3; Honors pairs 381.
- **A test that compared ids directly broke on the re-mint** (#5093): the twin-courses check now resolves through
  `kb/alias_chain.py`, as Rule 7 requires of any stored id.
- **The daily build lags a day after a re-mint** (`p-daily-build-subject-recs-lag-after-remint-s839`):
  `scripts/daily_build.sh` builds `local_subject_recommendations.json` before `_statewide_subject_codes.py` rewrites
  the cards, so `main` went red until #5095 rebuilt it. Reorder the two steps before the next batch.
- **NEXT:** SkyView layout points for DENT M1143, CNST M1188 and CNST M1189; the 28 Common CR Reference groups whose
  M-ID prefix matches neither subject are candidates for the next batch
  (`q-cr-reference-28-groups-mid-prefix-mismatch-s839`).
