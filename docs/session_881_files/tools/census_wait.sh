# wait for the newest hand-started recount and print the figures it wrote
R=repos/cpl-initiative/cpl-project-tracker; sleep 20
for i in $(seq 1 80); do
  L=$(gh api -X GET $R/actions/workflows/harvest-gap-census.yml/runs -f per_page=1 -f event=workflow_dispatch --jq '.workflow_runs[0] | "\(.id) \(.status)/\(.conclusion) \(.created_at)"'); case "$L" in *completed/*) break;; esac; sleep 15
done
echo "$L"; gh api "$R/contents/kb/status/harvest_gap_census.json?ref=main" -H "Accept: application/vnd.github.raw" | python3 -c "import json,sys; d=json.load(sys.stdin); print({k:(v if not isinstance(v,(list,dict)) else len(v)) for k,v in d.items()})" | cut -c1-600
