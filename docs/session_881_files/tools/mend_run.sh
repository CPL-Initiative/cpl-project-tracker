# Run the click-through on a branch on GitHub and keep its log: mend_run.sh <branch> <log name>
R=repos/cpl-initiative/cpl-project-tracker; S=/tmp/claude-0/s/191517059510/scratchpad; B=$1; L=$2
O=$(gh api -X GET $R/actions/workflows/commons-clickthrough.yml/runs -f per_page=1 -f branch=$B --jq '.workflow_runs[0].id // 0')
gh api -X POST $R/actions/workflows/commons-clickthrough.yml/dispatches -f ref=$B
for i in $(seq 1 30); do sleep 5; N=$(gh api -X GET $R/actions/workflows/commons-clickthrough.yml/runs -f per_page=1 -f branch=$B --jq '.workflow_runs[0].id // 0'); [ "$N" != "$O" ] && break; done; echo "run $N on $B"
for i in $(seq 1 90); do C=$(gh api $R/actions/runs/$N --jq '"\(.status)/\(.conclusion)"' 2>/dev/null); case "$C" in completed/*) break;; esac; sleep 10; done; echo "$N $C"
J=$(gh api $R/actions/runs/$N/jobs --jq '.jobs[0].id'); gh api $R/actions/jobs/$J/logs 2>/dev/null | sed -E 's/^[0-9T:.Z-]+ //' > $S/$L; grep -hE "links land" $S/$L | head -1; grep -E "✗|off the first screen|FAIL" $S/$L | head -6 | cut -c1-200
