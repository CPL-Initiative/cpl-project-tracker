# bash display_after.sh <pr>: wait for the merge of that pull request, then one display step for every college, and print its results.
R=repos/cpl-initiative/cpl-project-tracker; W=$R/actions/workflows/program-requirements-college.yml; N=$1
for i in $(seq 1 120); do m=$(gh api $R/pulls/$N --jq .merged); [ "$m" = "true" ] && break; sleep 15; done
[ "$m" = "true" ] || { echo "NOT MERGED"; exit 1; }
echo "$(date -u +%H:%M:%SZ) #$N is merged"
B=$(gh api -X GET $W/runs -f per_page=1 --jq '.workflow_runs[0].id')
gh api -X POST $W/dispatches -f ref=main -f "inputs[step]=display" -f "inputs[extract]=0" || { echo "DISPLAY NOT SENT"; exit 1; }
I=""; for i in $(seq 1 20); do sleep 6; I=$(gh api -X GET $W/runs -f per_page=10 --jq "[.workflow_runs[] | select(.event==\"workflow_dispatch\" and .id > $B) | .id][0] // empty"); [ -n "$I" ] && break; done
[ -n "$I" ] || { echo "NO DISPLAY RUN SEEN"; exit 1; }
echo "$(date -u +%H:%M:%SZ) display run $I started"
for i in $(seq 1 240); do s=$(gh api $R/actions/runs/$I --jq '"\(.status)/\(.conclusion)"'); case "$s" in completed*) break;; esac; sleep 15; done
echo "$(date -u +%H:%M:%SZ) display run $I $s"
for j in $(gh api "$R/actions/runs/$I/jobs?per_page=60" --jq '.jobs[] | select(.conclusion=="success" or .conclusion=="failure") | .id'); do gh api $R/actions/jobs/$j/logs 2>/dev/null | cut -c30- | grep -E "^(plan|confirmed|applied records|STOPPED|NOT STARTED)" | cut -c1-230; done
