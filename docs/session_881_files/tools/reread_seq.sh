# One reread at a time: bash reread_seq.sh <file of "college|run id" lines>. Each posts the records that run extracted, in place of unchecked older rows; the before-values stand on each receipt. Stops at the first that fails.
R=repos/cpl-initiative/cpl-project-tracker; F=$1; W=$R/actions/workflows/program-requirements-college.yml
while IFS='|' read -r C N; do
  [ -n "$C" ] || continue
  B=$(gh api -X GET $W/runs -f per_page=1 --jq '.workflow_runs[0].id' < /dev/null)
  gh api -X POST $W/dispatches -f ref=main -f "inputs[college]=$C" -f "inputs[step]=reread" -f "inputs[force]=$N" < /dev/null || { echo "NOT SENT $C"; exit 1; }
  I=""; for i in $(seq 1 20); do sleep 6; I=$(gh api -X GET $W/runs -f per_page=10 --jq "[.workflow_runs[] | select(.event==\"workflow_dispatch\" and .id > $B) | .id][0] // empty" < /dev/null); [ -n "$I" ] && break; done
  [ -n "$I" ] || { echo "NO RUN SEEN for $C"; exit 1; }
  echo "$(date -u +%H:%M:%SZ) $C run $I started"
  for i in $(seq 1 150); do s=$(gh api $R/actions/runs/$I --jq '"\(.status)/\(.conclusion)"' < /dev/null); case "$s" in completed*) break;; esac; sleep 10; done
  echo "$(date -u +%H:%M:%SZ) $C run $I $s"
  [ "$s" = "completed/success" ] || { echo "STOPPED at $C"; exit 1; }
done < "$F"
echo "ALL DONE"
