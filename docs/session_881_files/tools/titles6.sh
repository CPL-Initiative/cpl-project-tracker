# titles6.sh <mode>: run the six titles' plan in one mode and print what the log says
R=repos/cpl-initiative/cpl-project-tracker; S=/tmp/claude-0/s/191517059510/scratchpad; M=$1
O=$(gh api -X GET $R/actions/workflows/cer-decision-apply.yml/runs -f per_page=1 --jq '.workflow_runs[0].id // 0')
gh api -X POST $R/actions/workflows/cer-decision-apply.yml/dispatches -f ref=main -f "inputs[plan_dir]=kb/cer_decisions_out/2026-12-30" -f "inputs[mode]=$M"
for i in $(seq 1 30); do sleep 4; N=$(gh api -X GET $R/actions/workflows/cer-decision-apply.yml/runs -f per_page=1 --jq '.workflow_runs[0].id // 0'); [ "$N" != "$O" ] && break; done; echo "run $N $M"
for i in $(seq 1 60); do C=$(gh api $R/actions/runs/$N --jq '"\(.status)/\(.conclusion)"' 2>/dev/null); case "$C" in completed/*) break;; esac; sleep 5; done; echo "$N $C"
J=$(gh api $R/actions/runs/$N/jobs --jq '.jobs[-1].id'); gh api $R/actions/jobs/$J/logs 2>/dev/null | sed -E 's/^[0-9T:.Z-]+ //' > $S/titles6_$M.log; timeout 5 grep -nE "insert|row|would|skip|guard|human|error|Error|kept|written|title" $S/titles6_$M.log | grep -vE "^[0-9]+:(##\[|  [A-Z_]+:)" | cut -c1-220 | tail -32
