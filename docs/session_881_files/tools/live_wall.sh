#!/bin/bash
U=https://cpl-initiative.github.io/cpl-project-tracker
for i in $(seq 1 80); do
  if curl -s "$U/cobi_front.js?x=$RANDOM" | grep -q 'WALL = \["cpl-pathways"' && curl -s "$U/admin.js?x=$RANDOM" | grep -q "adm-front"; then echo "live at $(date -u +%H:%M:%SZ)"; break; fi
  sleep 15
done
cd /tmp/claude-0/s/191517059510/scratchpad/front_check; NODE_PATH=$(npm root -g) timeout 100 node live_wall.js 2>&1 | grep -vE "agent-proxy|^- |^If a host|^Use the Read" | cut -c1-1200
