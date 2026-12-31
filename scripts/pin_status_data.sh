#!/usr/bin/env bash
# Hold the bot's data at the last commit whose live checks passed, so a data load on main never turns code tests red
# (SkyLark's Fix 1, approved by Sam on 2026-12-11: "yes on fixes").
#
# The pin is the git ref refs/tags/ci-pin-status-green. live-data-checks.yml moves it to main's head each time the full JS
# suite passes there with no pin. Before a test job reads the tree, this script finds every file changed since the
# pin ONLY by github-actions commits (the data the loads and rebuilds commit) and restores its pinned copy. Files a
# person changed since the pin, and every file the checked-out pull request changes, stay as they are.
#
# FAIL-OPEN, ALWAYS (Sam's worry, 2026-12-11: "we stop all jobs to fix the fixes that stopped the jobs"): any doubt
# (no pin yet, a fetch that fails, a pin that is not an ancestor, a range over MAX_COMMITS) prints a notice and exits
# 0 with the tree untouched, so the job runs exactly as it did before this script existed. It never exits non-zero.
#
# Usage: bash scripts/pin_status_data.sh            (from a job, after actions/checkout)
#        CPL_LIVE_DATA=1 bash scripts/pin_status_data.sh   (the live check: does nothing)
#        PIN_DRY=1 bash scripts/pin_status_data.sh         (lists what it would restore, writes nothing)
set -u

PIN_REF="refs/tags/ci-pin-status-green"
MAX_COMMITS="${PIN_MAX_COMMITS:-3000}"
BOT_RE='^github-actions'
# Files the bot rebuilds from CODE, not from loaded data: a pinned copy would disagree with the code beside it. One
# path per line. kb/dependency_map.json is rebuilt hourly from the repo's code, and holding it at the pin turned
# admin_tab red on main (S802, 2026-12-13, run 49046711474). The same hourly job now commits what it builds from the
# map, cobi_admin_surface.js and docs/reference/dependency_map.md, so once only the bot had changed
# cobi_admin_surface.js since the pin, the pin restored its old copy beside the current map and admin_tab went red
# again, on main and on every pull request (S816, 2026-12-15, run 49598150769).
CODE_DERIVED='kb/dependency_map.json
cobi_admin_surface.js
docs/reference/dependency_map.md'
# Paths one build writes together (one set per line, prefixes split by spaces): restored whole or not at all, below.
# The Stories sync writes the story page, its photos and the showcase's stories.json together (scripts/stories_sync.py);
# the showcase page stays out: its figures come from the metrics files (PAGE_BUILDERS, below). The Credentials card's counts
# in kb/status/commons.json are the catalog's rows counted again (commons_credentials_card C7): #4958 committed the
# file by hand, the pin set the catalog back, and C7 went red on every shard that read them (S824). A set also names its
# builder and what a person edits that it counts: #5510 changed how kb/_build_commons_status.py counts the skills, the
# pin put the older count back beside the new test, and C7 went red on main (S879, run 51917882271).
# The census job (harvest-gap-census.yml) commits its files together, and each checkpoint edits one of them by hand,
# kb/status/program-requirements.json. #5657 did so after a census had moved the count: the pin put the older census back
# beside the newer headline (commons_cdc_fold F1, S880, 2026-12-28, run 52275461674), then the older history back beside
# the newer census (commons_phase1_widget (1), run 52281077025).
# In the set: the census, its headline, the history's first-listed days, the list they are counted from, and
# commons_data.json, whose live read that job stamps into the history: left out, commons_eta_one_unit (2) reads two
# counts from the first day after the pin's.
# Out of it: commons_data_programs/, which each shard builds again from the census it holds; harvest_heading_agreement
# (from the college record files) and model_spend_daily.json (from run costs and handoffs), which no test compares with
# the census.
BUILT_SETS='library/my-cpl-story/ scripts/innovation_showcase/stories.json
kb/status/commons.json kb/it_ai_credential_catalog.json kb/_build_commons_status.py kb/credential_key.py library/adopt/credential_skills.json
kb/status/harvest_gap_census.json kb/status/harvest_gap_census.md kb/status/program-requirements.json kb/status/commons_history.json kb/status/collected_first_listed.json kb/status/commons_data.json'
# Builders of a page whose figures come from the held data and whose words come from files people edit (one per line; each
# takes --check). #5619 changed one line of the innovation showcase, the daily build then moved its figures, and the pin
# put the figures back beside the newer page, so its fresh-build check went red on main (2026-12-28, run 52205644167).
# Holding the figures current instead would split them from the fact sheet's files, which other tests compare. So a page
# that matched its builder on the tree as checked out is built again from the held data. One that did not match is left
# as it is, and its own test says so.
PAGE_BUILDERS='scripts/innovation_showcase/build.py'

say() { echo "pin_status_data: $*"; [ -n "${GITHUB_STEP_SUMMARY:-}" ] && echo "- $*" >> "$GITHUB_STEP_SUMMARY"; return 0; }
open_() { echo "::notice::pin_status_data: $* (tests read the tree as checked out)"; exit 0; }

run() {
  if [ "${CPL_LIVE_DATA:-}" = 1 ]; then say "live-data run: no pin"; exit 0; fi
  git fetch --quiet --no-tags --depth=1 origin "+$PIN_REF:$PIN_REF" 2>/dev/null || open_ "no status pin yet"
  local pin t since base
  pin=$(git rev-parse --verify -q "$PIN_REF^{commit}") || open_ "the pin does not name a commit"
  t=$(git show -s --format=%ct "$pin" 2>/dev/null) || open_ "cannot read the pin's date"
  since=$(date -u -d "@$((t - 3600))" +%Y-%m-%dT%H:%M:%SZ 2>/dev/null) || open_ "cannot compute the pin's date"
  # The main this tree stands on: a pull request's merge commit's first parent, else the head itself.
  # A depth-1 checkout of a pull request's merge commit carries no parents: fetch them (one level).
  [ "${GITHUB_EVENT_NAME:-}" = pull_request ] && \
    git fetch --quiet --no-tags --deepen=1 origin "$(git rev-parse HEAD)" 2>/dev/null
  if [ "${GITHUB_EVENT_NAME:-}" = pull_request ] && git rev-parse -q --verify HEAD^2 >/dev/null 2>&1; then
    base=$(git rev-parse HEAD^1)
  else
    base=$(git rev-parse HEAD)
  fi
  git fetch --quiet --no-tags --shallow-since="$since" origin main 2>/dev/null || open_ "cannot fetch main since the pin"
  git cat-file -e "$base^{commit}" 2>/dev/null || open_ "the tree's main commit is not in the fetched history"
  git merge-base --is-ancestor "$pin" "$base" 2>/dev/null || open_ "the pin is not an ancestor of this tree's main"
  local n
  n=$(git rev-list --count "$pin..$base" 2>/dev/null) || open_ "cannot count commits since the pin"
  [ "$n" -le "$MAX_COMMITS" ] || open_ "$n commits since the pin, over $MAX_COMMITS"
  [ "$n" -gt 0 ] || { say "the tree is at the pin ${pin:0:8}: nothing to restore"; exit 0; }

  # Per file: restore only when every commit since the pin that touched it is a github-actions commit.
  local list own
  list=$(git log --no-renames --format='@%an' --name-only "$pin..$base" 2>/dev/null \
    | awk -v bot="$BOT_RE" '/^@/ { a = substr($0, 2); next } NF { if (a ~ bot) { if (!($0 in h)) b[$0] = 1 } else { h[$0] = 1; delete b[$0] } }
                            END { for (f in b) print f }' | sort) || open_ "cannot read the commits since the pin"
  own=$(git diff --no-renames --name-only "$base" HEAD 2>/dev/null) || open_ "cannot read this tree's own changes"
  list=$(printf '%s\n' "$list" | grep -vxF -- "$CODE_DERIVED" || true)
  [ -n "$own" ] && list=$(comm -23 <(printf '%s\n' "$list") <(printf '%s\n' "$own" | sort))
  # A built set restores whole or not at all (S824, 2026-12-16, runs 49930251059 and 49932570637). The Stories sync (a
  # bot) wrote john-s's story, photo and stories.json; #4940 (a person) then changed the story page. The page stayed
  # current while the photo and stories.json went back to the pin, and public_library, innovation_showcase_pages and
  # library_team_library went red on main. So when a person, or this tree, changed any file of a set since the pin, no
  # file of that set is restored. Each library/<slug>/ folder is a set of its own; BUILT_SETS joins the paths one build
  # writes together, one set per line.
  local touched held
  touched=$( { git log --no-renames --format='@%an' --name-only "$pin..$base" 2>/dev/null \
      | awk -v bot="$BOT_RE" '/^@/ { a = substr($0, 2); next } NF && a !~ bot { print }'; printf '%s\n' "$own"; } | sort -u)
  held=$(printf '%s\n' "$touched" | awk -v sets="$BUILT_SETS" -F/ '
    BEGIN { n = split(sets, L, "\n"); for (i = 1; i <= n; i++) { m = split(L[i], P, " "); for (j = 1; j <= m; j++) grp[P[j]] = i } }
    NF { if ($1 == "library" && NF > 2) print "dir:" $1 "/" $2 "/"
         for (p in grp) if (index($0, p) == 1) print "set:" grp[p] }' | sort -u)
  if [ -n "$held" ]; then
    list=$(printf '%s\n' "$list" | awk -v sets="$BUILT_SETS" -F/ '
      BEGIN { n = split(sets, L, "\n"); for (i = 1; i <= n; i++) { m = split(L[i], P, " "); for (j = 1; j <= m; j++) grp[P[j]] = i } }
      NR == FNR { h[$0] = 1; next }
      { if ($1 == "library" && NF > 2 && (("dir:" $1 "/" $2 "/") in h)) next
        for (p in grp) if (index($0, p) == 1 && (("set:" grp[p]) in h)) next
        print }' <(printf '%s\n' "$held") - || true)
  fi
  [ -n "$list" ] || { say "$n commits since the pin ${pin:0:8}; no bot-only file to restore"; exit 0; }

  # Stage every pinned copy first; the tree changes only once all of them are in hand, so a failure leaves it as is.
  local stage restored=0 removed=0 f
  stage=$(mktemp -d) || open_ "no temp dir"
  local -a keep=() gone=()
  while IFS= read -r f; do
    [ -n "$f" ] || continue
    if git cat-file -e "$pin:$f" 2>/dev/null; then
      mkdir -p "$stage/$(dirname "$f")" && git show "$pin:$f" > "$stage/$f" 2>/dev/null \
        || { rm -rf "$stage"; open_ "could not read the pinned copy of $f"; }
      keep+=("$f")
    else
      gone+=("$f")
    fi
  done <<< "$list"
  if [ -n "${PIN_DRY:-}" ]; then
    for f in "${keep[@]}"; do echo "would restore $f"; done
    for f in "${gone[@]}"; do echo "would remove $f (added by a bot after the pin)"; done
    rm -rf "$stage"; say "dry run at pin ${pin:0:8}: ${#keep[@]} to restore, ${#gone[@]} to set aside"; exit 0
  fi
  local b matched=''
  for b in $PAGE_BUILDERS; do
    [ -f "$b" ] && python3 "$b" --check >/dev/null 2>&1 && matched="$matched $b"
  done
  for f in "${keep[@]}"; do mkdir -p "$(dirname "$f")"; cp -- "$stage/$f" "$f"; restored=$((restored + 1)); done
  for f in "${gone[@]}"; do rm -f -- "$f"; removed=$((removed + 1)); done
  rm -rf "$stage"
  for b in $matched; do
    python3 "$b" --check >/dev/null 2>&1 && continue
    if python3 "$b" >/dev/null 2>&1; then say "built the pages of $b again from the held data"
    else say "$b cannot build from the held data: its pages stay as checked out"; fi
  done
  say "held the data at pin ${pin:0:8} ($n commits behind this tree's main): $restored file(s) restored, $removed bot-added file(s) set aside"
}

run
exit 0
