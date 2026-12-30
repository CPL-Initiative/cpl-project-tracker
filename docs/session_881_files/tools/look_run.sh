R=repos/cpl-initiative/cpl-project-tracker; S=/tmp/claude-0/s/191517059510/scratchpad
wait_run() { for i in $(seq 1 90); do C=$(gh api $R/actions/runs/$1 --jq '"\(.status)/\(.conclusion)"' 2>/dev/null); case "$C" in completed/*) echo "$1 $C"; return;; esac; sleep 10; done; echo "$1 still $C"; }
log_of() { J=$(gh api $R/actions/runs/$1/jobs --jq '.jobs[0].id'); gh api $R/actions/jobs/$J/logs 2>/dev/null | sed -E 's/^[0-9T:.Z-]+ //' > $S/$2; }
wait_run 52779293339; log_of 52779293339 ctrun_now.log; grep -hE "links land" $S/ctrun_now.log | head -1; grep -cE "off the first screen" $S/ctrun_now.log
gh api -X POST $R/actions/workflows/commons-clickthrough.yml/dispatches -f ref=claude/clickthrough-look-s880; sleep 15
N=$(gh api -X GET $R/actions/workflows/commons-clickthrough.yml/runs -f per_page=1 -f branch=claude/clickthrough-look-s880 --jq '.workflow_runs[0].id'); echo "look run $N"
wait_run $N; log_of $N look_run.log; grep -hE "links land" $S/look_run.log | head -1; grep -E "^LOOK BAD" $S/look_run.log | head -14 | cut -c1-150
