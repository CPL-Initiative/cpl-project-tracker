#!/bin/bash
U=https://cpl-initiative.github.io/cpl-project-tracker
for i in $(seq 1 200); do
  if curl -s "$U/cobi_front.js?x=$RANDOM" | grep -q "cfr-per"; then echo "live at $(date -u +%H:%M:%SZ)"; break; fi
  sleep 15
done
cd /tmp/claude-0/s/191517059510/scratchpad/front_check
NODE_PATH=$(npm root -g) timeout 80 node avg.js "$U/index.html?x=$RANDOM" /tmp/claude-0/s/191517059510/scratchpad/stud/live_nested.png names 2>&1 | grep -E "^\{" | cut -c1-500
NODE_PATH=$(npm root -g) timeout 80 node phone2.js "$U/index.html?x=$RANDOM" 2>&1 | grep -E "^\[\[" | cut -c1-600
