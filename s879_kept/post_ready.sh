#!/bin/bash
# post_ready.sh PR HEAD BODYFILE: wait for the check named test on HEAD, then post the Ready line if it passed and HEAD is still the PR's head.
R=repos/CPL-Initiative/cpl-project-tracker
for i in $(seq 1 90); do
  S=$(gh api "$R/commits/$2/check-runs?check_name=test&filter=latest" --jq '[.check_runs[] | select(.conclusion!="cancelled") | .conclusion] | join(",")' 2>/dev/null)
  [ -n "$S" ] && [ "$S" != "null" ] && break
  sleep 30
done
NOW=$(gh api "$R/pulls/$1" --jq .head.sha)
if [ "$S" = "success" ] && [ "$NOW" = "$2" ]; then gh api "$R/issues/$1/comments" -F body=@"$3" --jq '"ready line posted \(.id) \(.created_at)"'; else echo "not posted: test=$S head=$NOW"; fi
