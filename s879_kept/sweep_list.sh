#!/bin/bash
# sweep_list.sh DIRNAME LISTFILE OUTNAME: run the tests named in LISTFILE inside a worktree, three at a time.
cd "/tmp/claude-0/s/846507693353/scratchpad/cc1/$1" || exit 1
export NODE_PATH=/tmp/claude-0/s/846507693353/scratchpad/jsd/node_modules OUT="/tmp/claude-0/s/846507693353/scratchpad/cc1/$3"; : > "$OUT"
one() { case "$1" in *.py) r=$(timeout 400 python3 -B "$1" 2>&1);; *) r=$(timeout 400 node "$1" 2>&1);; esac; c=$?; [ $c = 0 ] && echo "$(basename "$1") exit=0" >> "$OUT" || echo "$(basename "$1") exit=$c $(echo "$r" | grep -m2 "FAIL\|Error" | cut -c1-200 | tr '\n' ' ')" >> "$OUT"; }
export -f one
xargs -P 3 -I{} bash -c 'one {}' < "../$2"; echo done >> "$OUT"
