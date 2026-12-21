#!/usr/bin/env bash
# Rebuild and stage every file harvest-gap-census.yml commits, on the tree as it stands (S860, issue #5256).
#
# scripts/push_run_files.sh runs it when another writer landed during a census: the tree is then the newest main, and
# every census file is generated, so each is built again from that tree and this run's own live reads
# (out/harvest_gap_live.json and out/commons_data_live.json). No network. The steps and their order are the
# workflow's; tests/push_run_files_test.py holds the two together. The census must succeed; the rest fail soft, as there.
set -euo pipefail

put_back() { git checkout -- "$@" 2>/dev/null || true; }

python3 kb/_build_spend_daily.py || { echo "::warning::the daily spend file's measured series did not regenerate"; put_back kb/reference/model_spend_daily.json; }
python3 kb/_harvest_gap_census.py --from out/harvest_gap_live.json
python3 kb/_program_requirements_heading_agreement.py || {
  echo "::warning::the heading-agreement snapshot did not regenerate"
  for f in kb/status/harvest_heading_agreement.json kb/status/harvest_heading_agreement.md; do put_back "$f"; done
}
shift_arg=()
if [ "${ACCEPT_ACTIVE_SHIFT:-}" = "true" ]; then shift_arg=(--accept-active-shift); fi
python3 kb/_build_commons_data_status.py --live out/commons_data_live.json --census kb/status/harvest_gap_census.json "${shift_arg[@]}" || {
  echo "::warning::the Commons data dashboard did not regenerate"
  for f in kb/status/commons_data.json kb/status/commons_history.json kb/status/commons_data_programs; do put_back "$f"; done
  git clean -fdq -- kb/status/commons_data_programs
}
python3 scripts/queue_status.py --headline-from-census
python3 kb/_collected_first_listed.py

for f in kb/status/harvest_gap_census.json kb/status/harvest_gap_census.md kb/status/program-requirements.json kb/status/harvest_heading_agreement.json kb/status/harvest_heading_agreement.md kb/status/commons_data.json kb/status/commons_history.json kb/status/collected_first_listed.json kb/reference/model_spend_daily.json; do
  if [ -f "$f" ]; then git add "$f"; fi
done
if [ -d kb/status/commons_data_programs ]; then git add -A kb/status/commons_data_programs; fi
