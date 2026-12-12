#!/usr/bin/env bash
# The Pages size check (COBIx's Dec 10 CI audit, fix 5; Sam, 2026-12-10): measure what GitHub Pages would publish
# from this commit, the same way pages.yml assembles it, and fail at the limit before the PR merges rather than
# after, in the deploy. pages.yml fails over 1000 MB and warns over 800; this check fails a PR at 900.
#
# It runs pages.yml's own export block, read from between its "# >>> allowlist export" and
# "# <<< allowlist export" markers (the block tests/pages_allowlist.test.js runs on a fixture repo), so the
# allowlist and the export live in one place. It measures that export with du -sm, as pages.yml does. The few
# small files pages.yml builds after the export (the session spend, the stamped versions) are not counted.
#
# Run from the repo root: bash scripts/pages_size_check.sh [limit_mb]   (default 900)
set -euo pipefail
LIMIT="${1:-900}"
WF=.github/workflows/pages.yml
block=$(awk '/# >>> allowlist export/ { f = 1; next } /# <<< allowlist export/ { f = 0 } f' "$WF")
if [ -z "$block" ] || ! grep -q 'tar -x -C _site' <<< "$block"; then
  echo "::error::could not read the allowlist export block from $WF (its markers or its tar -x -C _site line moved)."
  exit 1
fi
if [ -e _site ]; then
  echo "::error::_site already exists here; move it aside so the check measures only this export."
  exit 1
fi
tmp=$(mktemp -d)
trap 'rm -rf "$tmp" _site' EXIT
ln -s "$tmp" _site
bash -euo pipefail -c "$block"
mb=$(du -sm "$tmp" | cut -f1)
files=$(find "$tmp" -type f | wc -l)
if [ "$mb" -ge "$LIMIT" ]; then
  echo "::error::Pages would publish ${mb} MB (${files} files), at or over this check's ${LIMIT} MB limit (GitHub Pages' limit is 1 GB). Withhold what the browser never fetches in .github/pages_allowlist.txt; du -sh on the export names the largest paths."
  exit 1
fi
echo "Pages would publish ${mb} MB (${files} files); the limit here is ${LIMIT} MB."
