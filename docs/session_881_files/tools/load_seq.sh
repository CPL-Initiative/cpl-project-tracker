# One add-only load at a time: bash load_seq.sh <batch manifest .json>. Dispatches a college's load, waits for its end, stops at the first that fails.
R=repos/cpl-initiative/cpl-project-tracker; F=$1; W=$R/actions/workflows/program-requirements-college.yml
python3 -I - "$F" > "$F.lines" <<'P'
import json,sys
d=json.load(open(sys.argv[1]))
for k,v in d['colleges'].items():
    print(v['college']+'|'+','.join(sorted(r['control_number'] for r in v['records'])))
P
while IFS='|' read -r C N; do
  B=$(gh api -X GET $W/runs -f per_page=1 --jq '.workflow_runs[0].id' < /dev/null)
  gh api -X POST $W/dispatches -f ref=main -f "inputs[college]=$C" -f "inputs[step]=load" -f "inputs[only]=$N" < /dev/null || { echo "NOT SENT $C"; exit 1; }
  I=""; for i in $(seq 1 20); do sleep 6; I=$(gh api -X GET $W/runs -f per_page=10 --jq "[.workflow_runs[] | select(.event==\"workflow_dispatch\" and .id > $B) | .id][0] // empty" < /dev/null); [ -n "$I" ] && break; done
  [ -n "$I" ] || { echo "NO RUN SEEN for $C"; exit 1; }
  echo "$(date -u +%H:%M:%SZ) $C run $I started ($(echo "$N" | tr ',' '\n' | wc -l) records)"
  for i in $(seq 1 150); do s=$(gh api $R/actions/runs/$I --jq '"\(.status)/\(.conclusion)"' < /dev/null); case "$s" in completed*) break;; esac; sleep 10; done
  echo "$(date -u +%H:%M:%SZ) $C run $I $s"
  [ "$s" = "completed/success" ] || { echo "STOPPED at $C"; exit 1; }
done < "$F.lines"
echo "ALL DONE"
