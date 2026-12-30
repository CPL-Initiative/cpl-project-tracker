S=/tmp/claude-0/s/191517059510/scratchpad; R=repos/cpl-initiative/cpl-project-tracker; cd $S/links || exit 1
export NODE_PATH=/home/user/cpl-project-tracker/node_modules:$(npm root -g)
xargs -n 1 -P 1 ../door/pyt.sh < $S/cp14_py.txt > $S/cp20_py.log 2>&1 & A=$!
xargs -n 1 -P 2 ../exh/run_one.sh < $S/cp14_js.txt > $S/cp20_js.log 2>&1 & B=$!
wait $A; wait $B
echo "python: $(grep -cE '^0 ' $S/cp20_py.log) of $(grep -c . $S/cp14_py.txt) pass; js: $(grep -oE '(^| )ok ' $S/cp20_js.log | wc -l) of $(grep -c . $S/cp14_js.txt) pass"
BAD=$(grep -vE '^0 ' $S/cp20_py.log | grep -vE '^\s*$' | head -5; grep -oE 'FAILED[^|]{0,90}' $S/cp20_js.log | head -5)
[ -z "$BAD" ] || { echo "$BAD" | cut -c1-200; echo "NOT PUSHED"; exit 1; }
[ -z "$(git status --short | grep -vE '^\?\?')" ] || { git status --short | head -5; echo "a test changed a file; NOT PUSHED"; exit 1; }
git push -q -u origin claude/checkpoint-20-s880 2>&1 | grep -vE "^remote" | tail -1
[ "$(git rev-parse HEAD)" = "$(git ls-remote origin refs/heads/claude/checkpoint-20-s880 | cut -f1)" ] || { echo "NOT PUSHED"; exit 1; }
N=$(gh api -X POST $R/pulls -f title="Rule 9 checkpoint 20 (Sky 880): 61 catalog records, a count worked out in code, and 1,540 courses our list lacks" -f head=claude/checkpoint-20-s880 -f base=main -F draft=true -F body=@$S/posts/pr_cp20.md --jq .number)
gh api -X POST $R/pulls/$N/ccr/ready_for_review | cut -c1-40; echo "opened #$N, ready"
