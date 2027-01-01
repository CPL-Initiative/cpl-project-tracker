#!/usr/bin/env bash
# Every generated file CI verifies, checked in one command.
#
# ⚠️ WHY THIS EXISTS. `node tests/run.js` covers NONE of these. It passed
# 310/310 locally while the docs catalogs and the dependency map were both
# stale, and three CI cycles this session (S242) were spent finding exactly
# that — each time because a generator was run BEFORE the last edit of the run,
# so what got committed was already behind.
#
# Run it as the LAST thing before a push, not the first.
#
# It covers every committed kb/status/*.json (S718, Sam 2026-11-24: a PR rebuilt local_subject_titles.json, and
# statewide_subject_codes.json and subject_sources.json, which read it, failed CI's lints job one round each after
# this script said all was current). Each file is named below beside its check, or in NOT_CHECKED of
# tests/check_generated_covers_status_test.py with the reason no check can hold it; that test fails a file in
# neither, so a new status file must pick one.
set -u
cd "$(dirname "$0")/.."
fail=0
run() {
  printf '%-46s ' "$1"
  if out=$(eval "$2" 2>&1); then echo "ok"; else echo "STALE"; echo "$out" | tail -4 | sed 's/^/    /'; fail=1; fi
}
# A report line that never fails the gate: the dependency map (Sam, 2026-11-18) and the Commons data (S760).
report() {
  printf '%-46s ' "$1"
  if eval "$2" >/dev/null 2>&1; then echo "ok"; else echo "$3"; fi
}
# The Commons data is main's to build (Sam, S760, 2026-12-01: "Stop committing commons_data.json in PRs. Rebuild it
# on main in a job that runs after each merge, and have the PR checks build it but not commit it."). A branch whose
# commits or index change kb/status/commons_data.json or kb/status/commons_data_programs/ against its merge base
# with origin/main fails here, with the fix. kb/status/priority_items.json is main's to build too (COBIx, 2026-12-02):
# scripts/build_priority_items.js writes it in the same job. So is kb/status/collect_hunts.json (Sam, 2026-12-03, 5:23 AM
# PT: "No PR commits a generated status file"): kb/_collect_hunts.py runs in the same job. Without origin/main, or with no merge base in a shallow clone, it passes:
# js-tests.yml's gate fails such a pull request in CI. It runs first, before any check below touches the index.
commons_data_left_to_main() {
  git rev-parse -q --verify origin/main >/dev/null || return 0
  local mb hit
  mb=$(git merge-base origin/main HEAD 2>/dev/null) || return 0
  hit=$(git diff --cached --name-only "$mb" -- kb/status/commons_data.json kb/status/commons_data_programs kb/status/priority_items.json kb/status/collect_hunts.json)
  [ -z "$hit" ] && return 0
  echo "$(echo "$hit" | wc -l) Commons data file(s) changed on this branch; .github/workflows/commons-data-main.yml builds them after each merge"
  # Sam, 2026-12-03, 5:30 AM PT: no main merge to clear it. The PR diff is read from the merge base, so the copy that
  # clears it is the merge base's (main's newer copy would still read as a change).
  echo 'fix (restore the copy main had at the branch point; no main merge): git reset -q "$(git merge-base origin/main HEAD)" -- kb/status/commons_data.json kb/status/commons_data_programs kb/status/priority_items.json kb/status/collect_hunts.json, then commit'
  return 1
}
run "Commons data left to main" "commons_data_left_to_main"
# The kb/status checks are the slow ones (mid_readiness ~25s, statewide_subject_codes ~20s, alone), so they start
# here in the background and their lines print last, in this order. Every one is a --check: it writes nothing.
st=$(mktemp -d); trap 'rm -rf "$st"' EXIT
slabels=()
skinds=(); snotes=()
srun() {
  local i=${#slabels[@]}; slabels+=("$1"); skinds+=(check); snotes+=("")
  ( eval "$2" >"$st/$i.out" 2>&1; echo $? >"$st/$i.rc" ) &
}
# A report line (never a failure, see report() above) run in the background the same way; its notice prints last.
sreport() {
  local i=${#slabels[@]}; slabels+=("$1"); skinds+=(report); snotes+=("$3")
  ( eval "$2" >"$st/$i.out" 2>&1; echo $? >"$st/$i.rc" ) &
}
# The subject family, in the daily run's order (scripts/daily_build.sh): each reads the one before it.
srun "reference: cor_source_found.json"         "python3 kb/_cor_source_found.py --check"
srun "status: local_subject_titles.json"          "python3 kb/_build_local_subject_titles.py --check"
srun "status: held_subject_codes.json"            "python3 kb/_held_subject_codes.py --check"
srun "status: noncredit_categories.json"          "python3 kb/_build_noncredit_categories.py --check"
srun "status: noncredit_subject_titles.json"      "python3 kb/_build_noncredit_subject_titles.py --check"
srun "status: local_subject_recommendations.json" "python3 kb/_build_local_subject_recommendations.py --check"
srun "status: outline_hunt.json"                  "python3 kb/_outline_hunt.py --check"
srun "status: collected_first_listed.json"       "python3 kb/_collected_first_listed.py --check"
srun "status: statewide_subject_codes.json"       "python3 kb/_statewide_subject_codes.py --check"
srun "status: subject_sources.json"               "python3 kb/_subject_sources.py --check"
srun "status: subject_courses/"                  "python3 kb/_build_subject_courses.py --check"   # reads the COCI folds (S749: a fold change staled it unseen)
srun "status: stray_code_rescore"                "python3 kb/_stray_code_rescore.py --check"   # reads the subject-title CSVs (S749)
srun "status: mq_view.json"                       "python3 kb/_mq_view.py --check"
srun "status: csr_proposed_codes.json"            "python3 kb/_csr_propose_codes.py --check"
# The harvest's committed-file builds. commons_data.json is a report line below: main builds it (S760).
srun "status: program_discontinued.json"          "python3 kb/_program_discontinued.py --check"
srun "status: program_ladders/"                   "python3 kb/_build_program_ladders.py --check"
srun "status: program_certs/"                     "python3 kb/_build_program_certs.py --check"
# The session side of each Progress view, written at checkpoints: course.json, cr.json, exhibit.json,
# subjects.json and program-requirements.json. Hand-kept, so the check is their shape, never their bytes.
srun "status: five checkpoint-written files"      "q() { python3 scripts/queue_status.py --check --project \$1; }; q course && q cr && q exhibit && q subjects && q program-requirements"
# front_week.json is what front_week_days.json gives: the daily run writes both, and no page is read to check them.
srun "status: front_week.json, front_week_days.json" "python3 kb/_build_front_week.py --check"
# The two readiness counts are report lines (main rebuilds them after each merge), and each takes about 2 minutes,
# so they run here in the background too instead of one after the other in the foreground. Both are --check and
# write nothing; they read committed inputs only, and no step between here and their old place writes one.
sreport "status: mid_readiness.json"  "python3 kb/_mid_readiness.py --check" \
  "behind this tree (notice only: the main job rebuilds it after each merge; a wave PR need not commit it)"
sreport "status: mapped_remint_readiness.json"  "python3 kb/_mid_mapped_readiness.py --check" \
  "behind this tree (notice only: the compare job and the main job build it; a PR need not commit it)"
run "docs index + catalogs"   "python3 kb/_build_docs_index.py --check"
# The dependency map is a report line, never a failure (Sam, 2026-11-18: "No dependency-map rebuild inside PRs.
# kb/dependency_map.json and docs/reference/dependency_map.md are rebuilt by one job on main after each merge.").
# .github/workflows/dependency-map.yml rebuilds it, with cobi_admin_surface.js, once an hour (S698). A PR
# leaves both map files as main has them; do not run the builder or commit its output.
report "dependency map"       "python3 kb/_build_dependency_map.py --check" \
  "behind this tree (notice only: the main job rebuilds it within the hour; do not commit it)"
# The Commons data, with its per-college sidecars, is a report line too (Sam, S760, 2026-12-01).
# .github/workflows/commons-data-main.yml rebuilds it after each merge, and js-tests.yml builds it in the runner
# before the tests that read it. A PR leaves both paths as main has them; the guard at the top fails one that does not.
report "status: commons_data.json"   "python3 kb/_build_commons_data_status.py --check --quiet" \
  "behind this tree (notice only: the main job rebuilds it after each merge; do not commit it)"
# The Collect hunt rows (S763) are main's to build too (Sam, 2026-12-03): commons-data-main.yml runs kb/_collect_hunts.py
# after each merge. A PR leaves the file as main has it; the guard at the top fails one that does not.
report "status: collect_hunts.json"   "python3 kb/_collect_hunts.py --check" \
  "behind this tree (notice only: the main job rebuilds it after each merge; do not commit it)"
# The Agency Issuers list of College Collections (S881) follows the credential catalog, MAP's reference and the decisions
# in kb/reference/issuer_tags.json and credential_issuers.json; commons-data-main.yml rebuilds it too, with what it leaves
# out (agency_issuers_left_off.json). The file's two other lists are kept by hand.
report "status: canonical_lists_registry.json" "python3 kb/_build_agency_issuers.py --check" \
  "behind this tree (notice only: the main job rebuilds it after each merge; a PR need not commit it)"
# The M-ID readiness count (COBIx relay, 2026-12-05) and Ready to remint as mapped (#4414) are main's to build too;
# their report lines start in the background group above.
run "exhibit title spacing"     "python3 kb/_exhibit_title_spacing.py --check"
run "re-mint blast radius"    "python3 kb/_build_remint_blast_radius.py --check"
# A new map in kb/alias_chain.py ALIAS_MAPS moves the alias era, and kb/_flags.py then sets aside these four as stamped
# before it (S784: #4404's first head missed them; COBIx caught it, coci_flags_test and noncredit_mirror_pairs_test red).
run "flags: not applicable"     "python3 kb/_build_not_applicable.py --check"
run "flags: inactive cards"     "python3 kb/_build_inactive_cards.py --check"
run "flags: retired cards"      "python3 kb/_build_retired_cards.py --check"
run "noncredit mirror pairs"    "python3 kb/_build_noncredit_mirror_pairs.py --check"
# The weaker misfile flags as a review list (S850) shows each M-ID as it stands today, so a re-mint stales it.
run "misfile weak review list"  "python3 tests/misfile_weak_review_test.py"
run "misfile joint read"  "python3 tests/misfile_joint_read_test.py"
run "misfile held list"  "python3 kb/_build_misfile_held.py --check"
run "docs corpus lint"        "python3 tests/docs_audit_test.py"
run "docs index builder"      "python3 tests/docs_index_build_test.py"
run "American spelling"       "python3 tests/american_spelling_test.py"
run "dependency map contents" "python3 tests/dependency_map_test.py"
run "refresh button, no secret" "python3 tests/refresh_button_no_secret_test.py"
# A new tests/*_test.py needs a step in .github/workflows/js-tests.yml or a reason on its UNRUN list, or CI's fast job
# fails on tests/every_test_runs_test.py after a full run (friction #5484: #5482 read ok on every line here, then lost a
# 16-minute fast run). The census runs only when this branch adds a test file (it takes several seconds), and always
# when origin/main or a merge base is missing.
new_test_files() {
  local mb
  git rev-parse -q --verify origin/main >/dev/null || { echo unknown; return; }
  mb=$(git merge-base origin/main HEAD 2>/dev/null) || { echo unknown; return; }
  git diff --name-only --diff-filter=A "$mb" -- 'tests/*_test.py'
  git ls-files --others --exclude-standard -- 'tests/*_test.py'
}
if [ -n "$(new_test_files)" ]; then
  run "every test has a CI step"  "python3 tests/every_test_runs_test.py"
fi
# ⚠️ ADDED AFTER THIS SCRIPT ALREADY MISSED ONE. The first version had the two
# generators I happened to have tripped over that day; admin_tab.test.js then
# failed on cobi_admin_surface.js, a THIRD generated file, for the same reason.
# These two are found by their own suites rather than a --check flag, so they
# only surface in a full `node tests/run.js` — which is exactly the run this
# script exists to save you.
# A new COBI tab also stales the UI pass ledger (kb/ui_pass_ledger.json): CI's lints job refuses a
# nav tab it does not list, and this gate missed the Exhibits tab on 2026-10-31 (#2602).
run "UI pass ledger lists every view" "python3 scripts/ui_pass.py --check"
run "COBI admin surface"      "python3 kb/_build_cobi_admin_surface.py --check 2>/dev/null || node tests/admin_tab.test.js >/dev/null"
run "Sierra rule defaults"    "node tests/sierra_rules.test.js >/dev/null 2>&1 || python3 kb/_build_sierra_rule_defaults.py --check"
# The funding FAQ Sierra reads (S518): funding-model/faq.json is built from the FAQ's
# house text in cpl_funding.js, so an edit to the FAQ stales it here.
run "funding FAQ for Sierra"  "node scripts/build_funding_faq.js --check"
# Sierra's statewide catalog (S398) is built from statewide_data.js,
# kb/statewide_exhibit_categories.json and fact_sheet_metrics.json. The daily run
# rebuilds it beside them; an edit to the categories or to the builder stales it here.
run "statewide catalog (Fact Sheet + Sierra)" "python3 fact-sheet/_build_statewide_catalog.py --check"
# The discipline-blank worklist (S243) derives from unified_courses_data.js AND
# the subject map, so a map edit staled it in the same commit that made it.
run "discipline blanks worklist" "python3 kb/_build_discipline_blanks_worklist.py --check"
run "orphan-parent worklist"   "python3 kb/_build_orphan_parent_worklist.py --check"
# College Data Collection's data dictionary (#3310): kb/cdc_data_dictionary.json is hand-kept; the status file and the
# doc are built from it, so an edit to the JSON stales both here (kb/status/cdc_sharing.json, kb/status/cdc_integrations.json).
run "CDC data dictionary"      "python3 kb/_build_cdc_sharing.py --check"
# A stored credential title is resolved at read time through the applied renames (S641): the browser reads
# kb/credential_title_moves.json, which the one resolver writes, so a new rename snapshot stales it here.
run "credential title moves"    "python3 kb/credential_aliases.py --check"
run "slash-to-and title plan"    "python3 kb/slash_titles.py --check"
# The outline reports a course page may link (S881). A new index can mark more reports public: a report line, since the page then
# only names them without a link. A link to a report no list marks public fails in tests/outline_links.test.js.
report "course outline links"   "python3 kb/_build_outline_links.py --check" \
  "public reports on file and not linked yet: run python3 kb/_build_outline_links.py"
# The daily spend file's sessions key is read from the handoffs' Spend: lines (S680): a checkpoint that adds one
# stales it here, so the session's dollars land with its handoff instead of waiting a day for the census job.
run "daily spend, sessions"       "python3 kb/_build_spend_daily.py --sessions-only --check"
run "credential title resolver, one copy" "python3 tests/credential_title_resolver_single_source_test.py >/dev/null"
# ⚠️ AND IT MISSED ONE MORE, WHICH SHIPPED (2026-09-18, #1618). prototype/skyview.html
# is assembled by prototype/build_ccr_atlas.py, and step 4d2 of daily-dashboard.yml
# re-runs that build whenever the unified-courses artifacts move. A session edited the
# served page directly; it passed review, merged and deployed, and #1617's rebuild
# stripped it out of main twenty minutes later. The SkyView lane file already told
# people to run THIS script before a push — the page just was not in it.
run "SkyView built page"      "python3 tests/skyview_built_from_source_test.py >/dev/null"
# The public veteran map is built by veteran-sprint-map/build_selfcontained.py (S350
# ported it to First Light); an edit made in the page is lost at the next build.
run "veteran map built page"  "python3 veteran-sprint-map/build_selfcontained.py --check"
# The standing open-asks sheet (Sam, 2026-09-22: "Always give me a decision
# sheet for any outstanding items for me"). This is a COVERAGE check, never a
# byte-equality one: the cards are hand-written, so what has to stay true is
# that every lane carrying a NEEDS-SAM marker is asked about or dismissed by
# name. A lane that gains an ask fails here until somebody puts it on the sheet.
# The builder lives in the private vault since 2026-10-06 (Sam's call 9): find the
# vault beside the tracker (CPLBrain in the cloud, COG-second-brain on Sam's machine).
SHEETS=""
for v in "${CPL_VAULT_ROOT:-}" ../CPLBrain ../COG-second-brain; do
  if [ -n "$v" ] && [ -f "$v/decision-sheets/_build_open_asks_decision_sheet.py" ]; then SHEETS="$v/decision-sheets"; break; fi
done
if [ -n "$SHEETS" ]; then
  run "open-asks sheet coverage" "CPL_TRACKER_ROOT=\"$PWD\" python3 \"$SHEETS/_build_open_asks_decision_sheet.py\" --check >/dev/null"
elif [ "${CPL_VAULT_CHECKED_ELSEWHERE:-}" = 1 ]; then
  # CI's fast job sets this (S761): a GitHub runner holds only the tracker, and the vault's own CI
  # (CPLBrain decision-sheets.yml) runs this coverage check. Everywhere else a missing vault still fails.
  printf '%-46s %s\n' "open-asks sheet coverage" "notice only: the vault's own CI checks it (CPL_VAULT_CHECKED_ELSEWHERE=1)"
else
  printf '%-46s %s\n' "open-asks sheet coverage" "NOT RUN: the vault is not beside the tracker (attach CPLBrain, or set CPL_VAULT_ROOT)"
  fail=1
fi
wait
for i in "${!slabels[@]}"; do
  printf '%-46s ' "${slabels[$i]}"
  if [ "$(cat "$st/$i.rc" 2>/dev/null)" = 0 ]; then echo "ok"
  elif [ "${skinds[$i]}" = report ]; then echo "${snotes[$i]}"
  else echo "STALE"; tail -4 "$st/$i.out" | sed 's/^/    /'; fail=1; fi
done
echo
if [ "$fail" -ne 0 ]; then
  echo "Regenerate, re-run this, THEN push:"
  echo "  python3 kb/_build_docs_index.py \\"
  echo "    && python3 kb/_build_cobi_admin_surface.py && python3 kb/_build_sierra_rule_defaults.py \\"
  echo "    && python3 fact-sheet/_build_statewide_catalog.py && python3 kb/credential_aliases.py \\"
  echo "    && python3 kb/slash_titles.py && python3 kb/_build_spend_daily.py --sessions-only"
  echo "  after a re-mint apply: python3 kb/_build_not_applicable.py && python3 kb/_build_inactive_cards.py \\"
  echo "    && python3 kb/_build_retired_cards.py && python3 kb/_build_noncredit_mirror_pairs.py"
  echo "A STALE status: line names its builder; run the subject family in its order, from the first stale one:"
  echo "  kb/_build_local_subject_titles.py, _held_subject_codes.py, _build_noncredit_subject_titles.py,"
  echo "  _build_local_subject_recommendations.py, _mid_readiness.py, _outline_hunt.py, _statewide_subject_codes.py,"
  echo "  _subject_sources.py, _mq_view.py, _csr_propose_codes.py"
  exit 1
fi
echo "All generated files are current (the dependency map and the Commons data are main's jobs to rebuild)."
