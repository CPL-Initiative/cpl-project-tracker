R=repos/cpl-initiative/cpl-project-tracker; S=/tmp/claude-0/s/191517059510/scratchpad; I=$1; T=$2
for i in $(seq 1 240); do s=$(gh api $R/actions/runs/$I --jq '"\(.status)/\(.conclusion)"'); case "$s" in completed*) break;; esac; sleep 15; done
echo "run $I $s"
gh api "$R/actions/runs/$I/jobs?per_page=20" --jq '.jobs[] | "\(.name) \(.conclusion) \(.started_at) \(.completed_at) \(.id)"'
J=$(gh api "$R/actions/runs/$I/jobs?per_page=20" --jq '[.jobs[] | select(.name|test("smoke";"i")) | .id][0]'); gh api $R/actions/jobs/$J/logs > $S/smoke_$T.log
grep -E "ALL MODES OK|WARN|FAIL|::warning|::error" $S/smoke_$T.log | sed -E 's/^[^ ]+ //' | cut -c1-240 | head -14
