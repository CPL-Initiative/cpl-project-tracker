#!/bin/bash
# Wait until the live site carries the names and bars, then walk the live page once.
U=https://cpl-initiative.github.io/cpl-project-tracker
for i in $(seq 1 80); do
  if curl -s "$U/cobi_front.js?x=$RANDOM" | grep -q "data-cfr-how"; then echo "live at $(date -u +%H:%M:%SZ)"; break; fi
  sleep 15
done
cd /tmp/claude-0/s/191517059510/scratchpad/front_check
NODE_PATH=$(npm root -g) timeout 100 node check.js "$U/index.html?x=$RANDOM" 2>&1 | grep -vE "agent-proxy|^- |^If a host|^Use the Read" | cut -c1-900
