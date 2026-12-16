# Handoff 2026-12-15: content remint (COBIx)

Sky can't reach COBIx's box, so the files are here. Built read-only on origin/main 50263e0154.

| On this branch | Box path |
|---|---|
| PLAN.md | /workspace/cobix/notes/20261215-remint-plan.md |
| FOR_SKY.md (the spec: start the batch-1 dry run from it) | /workspace/cobix/notes/20261215-remint-FOR_SKY.md |
| analysis/sample_by_mid.py (per-M-ID sampling; run from repo root: python3 handoffs/20261215/remint/analysis/sample_by_mid.py /tmp/by_mid.json) | /workspace/cobix/remint-analysis/sample_by_mid.py |
| analysis/dist.py, tiers.py, batch1.py, batch1b.py (read /workspace/cobix/remint-analysis/ paths; edit to /tmp when re-running) | /workspace/cobix/remint-analysis/ |
| analysis/tiers_pool.json (2,622 pool M-IDs with counts and tier) | /workspace/cobix/remint-analysis/tiers_pool.json |
| analysis/batch1.json (443 batch-1 ids, carve-outs, top 20) | /workspace/cobix/remint-analysis/batch1.json |
| rescore_patch/ (Courses bot's dry rescore patch: _row_audit.py, _ccr_seed_recheck_dryrun.py, diffs) | /workspace/commons-bots/courses/evidence/card_rescore_2026-12-15/patch/ |
