#!/usr/bin/env bash
# a11y8.sh DIR TARGET...: run accessibility targets of one worktree, three at a time, and print each result with its failures.
cd "/tmp/claude-0/s/846507693353/scratchpad/cc1/$1" || exit 1
shift
export NODE_PATH=/usr/local/lib/node_modules_global:/tmp/claude-0/s/846507693353/scratchpad/jsd/node_modules
LOGS=/tmp/claude-0/s/846507693353/scratchpad/cc1
one() {
  node scripts/a11y.js "$1" > "$LOGS/a11y8_$1.log" 2>&1
  echo "$? $1"
  grep -E "FAIL|contrast|too small|Error" "$LOGS/a11y8_$1.log" | cut -c1-220 | head -6
}
export -f one
export LOGS
printf '%s\n' "$@" | xargs -P 3 -I{} bash -c 'one {}'
