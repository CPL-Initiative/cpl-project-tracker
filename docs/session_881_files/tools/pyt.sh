#!/bin/bash
# one Python test file after another: exit code, seconds, name
for t in "$@"; do s=$(date +%s); CPL_VAULT_ROOT=/home/user/CPLBrain timeout -s KILL 260 python3 "$t" > /tmp/claude-0/s/191517059510/scratchpad/door/log_$(basename "$t").txt 2>&1; echo "$? $(( $(date +%s)-s ))s $t"; done
