#!/usr/bin/env bash
# Push a run's one commit; when another writer landed first, carry the run's own files onto the new tip and
# rebuild the shared ones there. Never a rebase into a conflict, never a force-push (Rule 5).
#
# WHY (issues #5241 and #5256, S860). cer-procedures.yml and harvest-gap-census.yml retried a refused push with
# `git pull --rebase`. When the other writer had written the same generated status file, the rebase stopped on a
# conflict, the step ended before its next try, and the run's work was lost with it, a save receipt included.
#
#   scripts/push_run_files.sh BRANCH REBUILD SHARED...
#
#   BRANCH   the branch to push to
#   REBUILD  a command run on the new tip after the run's own files are back; it rebuilds AND stages the shared files
#   SHARED   the paths (a file, or a folder) REBUILD writes: main's copy stands until REBUILD rewrites it
#
# HEAD must be the run's one commit on top of the tip it checked out. Files in that commit and outside SHARED are the
# run's own: they land as the run wrote them, additions and removals alike. When the other writer changed one of them
# too, the run's copy wins and a warning names the file, so nothing is replaced silently.
# PUSH_TRIES (default 5) and PUSH_WAIT (seconds times the try, default 5) are for the test.
set -euo pipefail

branch=$1; rebuild=$2; shift 2
shared=("$@")
tries=${PUSH_TRIES:-5}; wait=${PUSH_WAIT:-5}

run_commit=$(git rev-parse HEAD)
base=$(git rev-parse 'HEAD~1')
message=$(git log -1 --format=%B "$run_commit")

own=()
for s in "${shared[@]}"; do own+=(":(exclude)$s"); done
kept=$(mktemp); gone=$(mktemp)
git diff --no-renames --name-only -z --diff-filter=d "$base" "$run_commit" -- . "${own[@]}" > "$kept"
git diff --no-renames --name-only -z --diff-filter=D "$base" "$run_commit" -- . "${own[@]}" > "$gone"

for i in $(seq 1 "$tries"); do
  if git push origin "HEAD:refs/heads/$branch"; then exit 0; fi
  if [ "$i" = "$tries" ]; then break; fi
  sleep $((i * wait))
  git fetch -q origin "+refs/heads/$branch:refs/remotes/origin/$branch"
  tip=$(git rev-parse "refs/remotes/origin/$branch")
  cat "$kept" "$gone" | while IFS= read -r -d '' f; do
    if [ "$(git rev-parse -q --verify "$base:$f" || true)" != "$(git rev-parse -q --verify "$tip:$f" || true)" ]; then
      echo "::warning title=Two writers on one file::$f changed on $branch during this run; this run's copy lands."
    fi
  done
  git reset -q --hard "$tip"
  if [ -s "$kept" ]; then git checkout "$run_commit" --pathspec-from-file="$kept" --pathspec-file-nul; fi
  if [ -s "$gone" ]; then git rm -q --ignore-unmatch --pathspec-from-file="$gone" --pathspec-file-nul; fi
  bash -c "$rebuild"
  if git diff --cached --quiet; then echo "$branch already carries this run's files. Nothing to push."; exit 0; fi
  git commit -q -m "$message"
done
echo "::error::The run's commit did not reach $branch after $tries tries."
exit 1
