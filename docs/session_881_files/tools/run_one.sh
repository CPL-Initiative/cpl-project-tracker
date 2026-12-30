#!/bin/bash
# One test file, its failures alone. Run from the worktree.
for t in "$@"; do o=$(timeout -s KILL 300 node "$t" 2>&1); c=$?; [ $c = 0 ] && echo "ok $t" || { echo "FAILED($c) $t"; echo "$o" | grep -E "FAIL|not ok|Error" | cut -c1-240 | head -6; }; done
