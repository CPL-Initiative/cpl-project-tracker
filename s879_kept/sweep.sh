#!/usr/bin/env bash
# sweep.sh DIR BASE OUT: run every test of one worktree that names a file changed since BASE, two at a time.
cd "/tmp/claude-0/s/846507693353/scratchpad/cc1/$1" || exit 1
export NODE_PATH=/tmp/claude-0/s/846507693353/scratchpad/jsd/node_modules
export OUT="/tmp/claude-0/s/846507693353/scratchpad/cc1/$3"; : > "$OUT"
names=$(git diff --name-only "$(git merge-base "$2" HEAD)" HEAD | grep -v "^docs/\|check_floor\|durations" | sed 's#.*/##' | paste -sd'|')
one() { case "$1" in *.py) r=$(timeout 400 python3 "$1" 2>&1);; *) r=$(timeout 400 node "$1" 2>&1);; esac; c=$?; [ $c = 0 ] && echo "$(basename "$1") exit=0" >> "$OUT" || echo "$(basename "$1") exit=$c $(echo "$r" | grep -m2 "FAIL\|Error" | cut -c1-200 | tr '\n' ' ')" >> "$OUT"; }
export -f one
{ grep -lE "$names" tests/*.test.js tests/*_test.py < /dev/null; ls tests/cc_link_map.test.js; } | sort -u | xargs -P 2 -I{} bash -c 'one {}'
echo done >> "$OUT"
