# Round 22: load the 23 filed records, one college at a time
R=repos/cpl-initiative/cpl-project-tracker; W=program-requirements-college.yml; S=/tmp/claude-0/s/191517059510/scratchpad
one() {
  O=$(gh api -X GET $R/actions/workflows/$W/runs -f per_page=1 --jq '.workflow_runs[0].id // 0')
  gh api -X POST $R/actions/workflows/$W/dispatches -f ref=main -f "inputs[step]=load" -f "inputs[college]=$1" -f "inputs[only]=$2"
  for i in $(seq 1 30); do sleep 4; N=$(gh api -X GET $R/actions/workflows/$W/runs -f per_page=1 --jq '.workflow_runs[0].id // 0'); [ "$N" != "$O" ] && break; done
  for i in $(seq 1 120); do C=$(gh api $R/actions/runs/$N --jq '"\(.status)/\(.conclusion)"' 2>/dev/null); case "$C" in completed/*) break;; esac; sleep 6; done
  J=$(gh api $R/actions/runs/$N/jobs --jq '[.jobs[] | select(.conclusion!="skipped")][-1].id'); gh api $R/actions/jobs/$J/logs 2>/dev/null | sed -E 's/^[0-9T:.Z-]+ //' > $S/load22_$N.log
  echo "$(date -u +%H:%MZ) $1: run $N $C | $(grep -vE 'new branch|\[36|##\[' $S/load22_$N.log | timeout 5 grep -Ei 'loaded|written|wrote|inserted|refus' | tail -1 | cut -c1-170)"
}
one "Los Angeles City College" 37221,38651,40566,41271,44630,45008
one "San Diego Mesa College" 11726,18281,18283,18285,44739,45826
one "Chabot College" 40798
one "Moorpark College" 31900,39413,40636
one "Ventura College" 37831,41927,41990,45355,45741
one "Taft College" 30011,30013
