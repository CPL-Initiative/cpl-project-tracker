# After #5858 merges: round 21's six loads and the two mended Las Positas records' reread, one at a time, then one display step. Nothing starts in minutes 08 to 20 of an hour.
R=repos/cpl-initiative/cpl-project-tracker; S=/tmp/claude-0/s/191517059510/scratchpad; P=5858
quiet() { while M=$(date -u +%M); [ "$M" -ge 08 ] && [ "$M" -lt 20 ]; do sleep 20; done; }
for i in $(seq 1 1200); do m=$(gh api $R/pulls/$P --jq .merged); [ "$m" = "true" ] && break; sleep 15; done
[ "$m" = "true" ] || { echo "NOT MERGED"; exit 1; }
echo "$(date -u +%H:%M:%SZ) #$P is merged"
gh api "$R/contents/kb/program_requirements_college/hand_filed_20261230_missing_21.json?ref=main" -H "Accept: application/vnd.github.raw" > $S/door/load21.json || exit 1
N=$(gh api "$R/contents/kb/program_requirements_college/las_positas/records/39074.json?ref=main" -H "Accept: application/vnd.github.raw" | python3 -c "import json,sys; print(json.load(sys.stdin)['extracted_run'])")
N2=$(gh api "$R/contents/kb/program_requirements_college/las_positas/records/45735.json?ref=main" -H "Accept: application/vnd.github.raw" | python3 -c "import json,sys; print(json.load(sys.stdin)['extracted_run'])")
echo "reread runs: $N $N2"; [ "$N" = "$N2" ] || { echo "TWO RUNS: look first"; exit 1; }
quiet; bash $S/door/load_seq.sh $S/door/load21.json || exit 1
quiet; echo "Las Positas College|$N" > $S/door/r21_one.txt; bash $S/door/reread_seq.sh $S/door/r21_one.txt || exit 1
quiet; bash $S/door/display_after.sh $P
