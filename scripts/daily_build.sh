#!/usr/bin/env bash
# The daily dashboard's build, written once (COBIx #3110 finding 8, S641). .github/workflows/daily-dashboard.yml
# runs it as one step, "Build the dashboard and its kb files"; when the push meets a rebase conflict, or a clean
# rebase that changes a build input, the commit step resets to the new origin/main and reruns it FROM THAT TREE.
# dependency-map: inline (kb/_build_dependency_map.py reads these commands as the workflow's own)
#
# Each block below was one workflow step, kept in the same order, with its comments. `step NAME [SECRET ...]`
# runs the block the way GitHub ran the step:
#   - in its own `bash -e` (GitHub's shell for a `run:` with no `shell:`), so an `exit 0` ends only that block
#     and a failing command fails the build, as it failed the job;
#   - with only the secrets the step declared. Every name in DAILY_SECRETS the block does not name is unset
#     for it. tests/apply_concurrency_test.py pins each block's list against what the step declared.
#   - between ::group::NAME and ::endgroup::, so the log keeps one fold per former step.
# A value a block writes to $GITHUB_ENV reaches the steps after this one, as before; no block read another
# block's $GITHUB_ENV value in the same run, and none wrote $GITHUB_OUTPUT or $GITHUB_PATH.
#
# The four network fetches whose result does not derive from main can be skipped on the second pass:
# DAILY_REUSE_CUSTOM_REPORT, DAILY_REUSE_SCRAPE, DAILY_REUSE_VETERAN and DAILY_REUSE_FEED set to 1 (the commit step decides;
# see its comments). Not here: the node docx install (its own step, before this one) and the SkyView shard
# upload (its own step, after the push lands, cut from the tree that was pushed).
set -e
DAILY_SECRETS="MAP_API_KEY MAP_API_AUTH_HEADER MAP_API_AUTH_SCHEME CPL_SCRAPE_SECRET SUPABASE_SERVICE_KEY"

step() {
  local name="$1" body s rc
  shift
  body=$(cat)
  local drop=()
  for s in $DAILY_SECRETS; do
    case " $* " in *" $s "*) ;; *) drop+=(-u "$s") ;; esac
  done
  echo "::group::$name"
  rc=0
  env "${drop[@]}" bash -e -c "$body" || rc=$?
  echo "::endgroup::"
  if [ "$rc" != 0 ]; then
    echo "::error title=Daily build failed::\"$name\" exited $rc."
    exit "$rc"
  fi
}

reused() {
  echo "Reused from this run's first pass, not run again: $1"
}

# tests/apply_concurrency_test.py sources this file for the two functions alone.
if [ "${DAILY_BUILD_FUNCTIONS_ONLY:-}" = 1 ]; then return 0 2>/dev/null || exit 0; fi

# ── Step 1: Fetch CustomReport JSON ─────────────────────────
if [ "${DAILY_REUSE_CUSTOM_REPORT:-}" = 1 ]; then
  reused "Fetch CustomReport from MAP API"
else
step "Fetch CustomReport from MAP API" MAP_API_KEY MAP_API_AUTH_HEADER MAP_API_AUTH_SCHEME <<'STEP'
python fetch_custom_report.py --output CustomReport_latest.json \
  && echo "CUSTOM_REPORT_STATUS=success" >> "$GITHUB_ENV" \
  || echo "CUSTOM_REPORT_STATUS=fallback" >> "$GITHUB_ENV"
STEP
fi

# ── Step 2: Scrape live metrics ──────────────────────────────
if [ "${DAILY_REUSE_SCRAPE:-}" = 1 ]; then
  reused "Scrape live metrics from Cloudflare Worker"
else
step "Scrape live metrics from Cloudflare Worker" CPL_SCRAPE_SECRET <<'STEP'
# The secret goes in the x-scrape-secret header (#2893) and, until the Worker drops it, in the
# query string URL-encoded: a raw "+" in a base64 secret reads back as a space, so the Worker
# answered 403 to an identical value (S601, runs 696-698).
code=$(curl -sS -G -o live_metrics_new.json -w '%{http_code}' \
  -H "x-scrape-secret: ${CPL_SCRAPE_SECRET}" \
  --data-urlencode "secret=${CPL_SCRAPE_SECRET}" \
  "https://cpl-proxy.slee-548.workers.dev/scrape" || true)
export SCRAPE_HTTP="$code"
python3 - <<'EOF'
import json, os, shutil
code = os.environ.get('SCRAPE_HTTP', '')
try:
    raw = open('live_metrics_new.json', encoding='utf-8', errors='replace').read()
except OSError:
    raw = ''
try:
    d = json.loads(raw)
    missing = [k for k in ('scraped_at', 'metrics', 'raw') if k not in d]
    if code != '200' or missing:
        raise ValueError(f"HTTP {code}, missing {missing or 'nothing'}")
    shutil.move('live_metrics_new.json', 'live_metrics.json')
    print(f"Live metrics updated: {d['scraped_at']}")
    open('/tmp/metrics_status', 'w').write('success')
except Exception as e:
    print(f"::error title=Live metrics scrape failed::{e}; worker replied: {raw[:300]!r}. "
          "Keeping the existing live_metrics.json; the run fails at its last step.")
    open('/tmp/metrics_status', 'w').write('fallback')
    # The last step repeats this, so the reason sits at the end of the log, where a short tail reads it.
    detail = ("%s; worker replied: %s" % (e, raw[:200])).replace("\n", " ").replace("\r", " ")
    open('/tmp/scrape_detail', 'w').write(detail)
EOF
echo "LIVE_METRICS_STATUS=$(cat /tmp/metrics_status)" >> "$GITHUB_ENV"
[ -f /tmp/scrape_detail ] && echo "SCRAPE_DETAIL=$(cat /tmp/scrape_detail)" >> "$GITHUB_ENV" || true
STEP
fi

# ── Step 2b: Fetch MIL/JST (reported military vs uploaded JSTs) ──
# Same public potential-savings API the worker scrapes, but carrying the
# EnrolledMilitaryStudents (MIL) / VeteransWithJSTs (JST) counts + the
# Veteran Star (JST >= 75% of MIL) the worker doesn't surface. Runs on the
# runner (the Azure host is egress-blocked from the agent sandbox). Soft-
# fails (keeps the prior veteran_jst.json) — the generator degrades
# gracefully when it's absent (no MIL/JST column / proxy retained).
if [ "${DAILY_REUSE_VETERAN:-}" = 1 ]; then
  reused "Fetch MIL/JST veteran data"
else
step "Fetch MIL/JST veteran data" <<'STEP'
python3 fetch_veteran_jst.py || echo "veteran-jst fetch failed (non-fatal; prior artifact kept)"
STEP
fi

# ── Step 2c: Fetch the MAP dashboard feed, every field (dash source fix 1) ──
# The same public potential-savings API, kept whole: the ALL COLLEGES row and
# every college row with all 29 fields, so the population units (military,
# workforce, apprentice) the Worker's live_metrics.json drops are kept. Writes
# dashboard_feed_snapshot.json and upserts map_dashboard_feed_daily (skipped,
# logged, until the table exists). Soft-fails: the prior file is kept.
if [ "${DAILY_REUSE_FEED:-}" = 1 ]; then
  reused "Fetch the MAP dashboard feed"
else
step "Fetch the MAP dashboard feed" SUPABASE_SERVICE_KEY <<'STEP'
python3 fetch_dashboard_feed.py || echo "dashboard-feed fetch failed (non-fatal; prior artifact kept)"
STEP
fi

# ── Step 3: Sync curation overlay from Supabase ──────────────
# Folds reviewer discipline edits (public.kb_curation) into the
# git-canonical kb/coci_curation.json so the pipeline below bakes them
# into the dataset + export. Skips gracefully until the secret is set.
step "Sync curation overlay from Supabase" SUPABASE_SERVICE_KEY <<'STEP'
if [ -n "${SUPABASE_SERVICE_KEY:-}" ]; then
  # Non-fatal like its siblings below: the curation sync is an overlay
  # enhancement and the generator falls back to the committed
  # kb/coci_curation.json. _apply_curation.py now retries transient
  # network/TLS blips itself; this guard backstops a persistent Supabase
  # outage so it can't abort the whole daily publish (a transient SSL
  # EOF here failed the 2026-06-22 manual run).
  python kb/_apply_curation.py || echo "::warning title=Curation sync failed::kb/_apply_curation.py exited non-zero — dashboard publishes from the committed kb/coci_curation.json; next run re-syncs. Check the step log."
  # Phase 1e: fold Canonical SUBJ4 curator edits (synthesized
  # _CANON_SUBJ4::<discipline> keys) into kb/discipline_canonical_subj4.json.
  # Skipped gracefully if the seed file doesn't exist yet.
  if [ -f kb/discipline_canonical_subj4.json ]; then
    # ::warning:: makes a silent-for-weeks failure LOUD in the run
    # summary (Session 47 found CIS=CSIS sat unsynced since 05-23
    # behind a bare `|| echo`). Still non-fatal — the dashboard
    # publish must not die on a sync hiccup; the seed is
    # eventually-consistent and appliers fresh-read at write-time.
    python kb/_apply_canonical_subj4.py || echo "::warning title=Canonical SUBJ4 sync failed::kb/_apply_canonical_subj4.py exited non-zero — the committed seed may drift from Supabase picks until this passes. Check the step log."
  fi
  # Cred-Ref PR-5a: fold credential-review curator edits
  # (_CREDENTIAL_REVIEW::<unified_title> rows) into the git-canonical
  # overlay at kb/credential_review_overlay.json. The dashboard reads
  # Supabase live; this script keeps the overlay in git for audit +
  # non-dashboard consumers. unified_title renames are RECORDED but
  # not applied — see Cred-Ref PR-5b for rename promotion.
  python kb/_apply_credential_review.py || echo "Credential review sync failed — non-fatal"
  # CER unclassified-triage PR-2: fold the worklist's raw-title→unified-title
  # assignments (_UNCLASSIFIED::<raw_title> rows) into the git-canonical
  # overlay kb/unclassified_assignments.json. Idempotent.
  python kb/_apply_unclassified_triage.py || echo "Unclassified triage sync failed — non-fatal"
  # CER unclassified-triage PR-3 (auto-fold, added 2026-07-07): fold the
  # overlay's saved assignments into kb/unified_titles.json + credentials.json
  # (clean adds + supersedes of unreviewed machine drafts; the curator's
  # reviewer-gated tab write, or a procedure's cohort save, IS the act).
  # Since 2026-10-18 (Sam, Open Asks Sheet 94 card 1) a hold is per
  # assignment: a conflict with a human-reviewed classification, or a raw
  # whose articulation rows carry another title, holds only itself and is
  # listed in the report's `held`; the CER procedures run brings those to
  # the tab's Needs you. --apply-if-safe never fails the run.
  python kb/_fold_unclassified.py --apply-if-safe || echo "::warning title=Unclassified fold failed::kb/_fold_unclassified.py exited non-zero — curator triage assignments are stuck in the overlay until this passes. Check the step log."
  # The titles that have left MAP (S678 #3466, wired nightly S679): carry out the Exhibits List's Keep, Move and Remove
  # (_LEFT_MAP::<raw> rows, left_map_decision) on kb/unified_titles.json, one raw key's link each, after the fold above
  # and before the pipeline below bakes the reference. Reads kb_curation with the service key and writes repo files
  # only (kb/unified_titles.json, a receipt under kb/receipts/ when something changed). A failure keeps the publish
  # going and is never silent: LEFT_MAP_STATUS=failed turns the run red in daily-dashboard.yml's last step, which the
  # workflow failure watch reports.
  if python kb/_apply_left_map.py --live --apply; then
    echo "LEFT_MAP_STATUS=success" >> "$GITHUB_ENV"
  else
    echo "::error title=Leftover-title decisions not applied::kb/_apply_left_map.py exited non-zero; kb/unified_titles.json keeps yesterday's links and the run ends red. Check the step log."
    echo "LEFT_MAP_STATUS=failed" >> "$GITHUB_ENV"
  fi
  # College short names (S545): the College Identity tab's edits in public.college_short_names fold into
  # kb/college_short_names.json + college_short_names.js here, before every builder below joins through them.
  # A changed short keeps the old one as an alias; a collision or a missing college is refused and the
  # committed files stay (the script prints its own ::warning::), so the publish never dies on it.
  python kb/_apply_college_short_names.py || echo "::warning title=College short names not folded::kb/_apply_college_short_names.py exited non-zero — the pages keep yesterday's short names. Check the step log."
else
  echo "SUPABASE_SERVICE_KEY not set — skipping curation sync."
fi
# Ruling D13 (Sam's Dec 16 Commons rulings): stamp the May-classified exhibit titles at 0.9+ confidence as AI-checked,
# after the fold and the leftover-title decisions and before the pipeline bakes the reference. Repo files only
# (kb/unified_titles.json, a receipt under kb/receipts/exhibit_ai_checked/); a person's save takes a stamp over, and
# `python3 kb/exhibit_ai_checked.py --undo` takes them all back and holds this line.
python3 kb/exhibit_ai_checked.py --apply || echo "::warning title=AI-checked stamp not applied::kb/exhibit_ai_checked.py failed; kb/unified_titles.json keeps yesterday's stamps. Check the step log."
# The plain curator label: every file this sync writes, and each one a quiet night left unwritten, names a person as
# "a curator" and a job by its own account (kb/curator_label.py). The files alone; the table keeps the account.
python3 kb/curator_label.py --apply || echo "::error title=Curator label not applied::kb/curator_label.py failed; a served data file keeps yesterday's values. Check the step log."
STEP

# ── Step 4: Run pipeline ─────────────────────────────────────
# SUPABASE_SERVICE_KEY is needed for the Workplan Goals read path
# (Phase 1 PR-4: source-of-truth = public.workplan_goals). The
# generator falls back to kb/workplan_goals_snapshot.json on Supabase
# outage; if the env var is missing AND the snapshot is missing too,
# the generator fails loudly (no silent rendering of nothing).
# It also folds the newest Supabase item_updates (RACI 📝 composer)
# into projects[].update so cards + reports carry current updates.
step "Run dashboard pipeline" SUPABASE_SERVICE_KEY <<'STEP'
python excel_to_dashboard.py
STEP

# ── The College Courses list, from the files the pipeline just wrote (S881) ──
# coci_lookup_data.js, its description files and cpl_coci_course_keys.js: every local course in COCI with the common
# course it stands on today. A person ran the builder by hand until January 2027, and by then 42,000 of the 142,000
# courses named an older common course and 14,000 named none. It writes only the files whose rows changed, so a day with the same rows
# commits nothing, and it refuses to write when too many courses would leave at once (its guard names the limits).
# After the pipeline, whose unified_courses_members.js it reads, and before every reader of the list: the fold list
# below, the closest M-ID and the Subjects builders. About 13 seconds. A failure or a refusal keeps yesterday's files
# and the build goes on. kb/status/college_courses_list.json then holds the night and the reason, and the hunt rows built
# below show them until a night that writes the list, or finds nothing to write (kb/courses_list_night.py). The builder
# says a refusal itself; a failure is said for it here.
step "Rebuild the College Courses list" <<'STEP'
said=$(mktemp)
code=0
python3 kb/_build_coci_lookup.py 2> "$said" || code=$?
cat "$said" >&2
if [ "$code" != 0 ]; then
  git checkout -- coci_lookup_data.js cpl_coci_course_keys.js 'coci_lookup_desc_*.js' 2>/dev/null || true
  python3 kb/courses_list_night.py "$code" "$said" || echo "::error title=College Courses list, no hunt row::kb/courses_list_night.py failed, so no hunt row names this night. Check the step log."
  echo "::error title=College Courses list not rebuilt::kb/_build_coci_lookup.py failed or refused; the list keeps yesterday's courses. Check the step log."
fi
STEP

# ── The C-ID/CCN pattern fold list, after the pipeline writes the course list ──
# kb/reference/cid_pattern_folds.json names every C-ID and CCN on file (its `groups`). Pages, SkyView and
# tests/cid_pattern_folds_test.py read that committed copy. On 2026-12-31 the pipeline gave ENGL C1000E its own
# card and the list still named 539 groups, so main's tests stayed red until a session ran --refresh by hand
# (#5952). --refresh needs no CSV: it brings the committed list up to today's members and course files.
# A failure ends the run: a stale list turns main's tests red. Runs after the pipeline, before the readers
# that apply the folds (kb/_mid_readiness.py, kb/_outline_hunt.py).
step "Refresh the C-ID pattern fold list" <<'STEP'
python3 kb/_build_cid_pattern_folds.py --refresh
STEP

# ── COCI C-ID claims that four signals call a mis-entry (SkyHarbor, 2026-11-06) ─
# Moreno Valley's HES 1 Health Science claimed HIST 150, so Basic Military
# Training read as a peer path to every world history course. Writes
# kb/cid_claim_audit.json; a finding not yet held in
# kb/reference/cid_claim_holds.json is an item for the team. Read-only; non-fatal.
step "Audit COCI C-ID claims" <<'STEP'
python3 kb/_audit_cid_claims.py || echo "C-ID claim audit failed (non-fatal)"
STEP

# ── Step 4a0: Governance drift detector (OQ-08) ────────────────
# Regenerates kb/governance_candidates.json — surfaces that look governable
# and have no row in the governance register. PROPOSALS only; nothing is
# ever auto-added to the register itself. Pure static analysis of the repo:
# no Supabase, no secrets, no network, so it cannot fail the run for an
# external reason. `|| true` because a governance NICE-TO-HAVE must never
# be what breaks the daily dashboard.
step "Rebuild governance drift candidates" <<'STEP'
python kb/_build_governance_candidates.py || true
STEP

# ── Step 4a0b: Common CR Reference worklist ────────────────────
# Regenerates kb/cr_reference_worklist.json — the ranked curation queue
# over the distinct credit-recommendation wordings colleges typed.
#
# The first two builders are PURE LOCAL transforms over committed inputs
# (kb/coci_articulations.json, credential_reference_data.js,
# statewide_data.js). Their payloads are gitignored intermediates that
# credential-catalog-sync.yml also builds for its own Supabase push;
# rebuilding them here costs seconds and removes a cross-workflow ordering
# dependency.
#
# The third READS the curators' decisions live from cr_reference_decisions
# (Sam, 2026-12-18: the queue is cleared, and the worklist names each group,
# its title form and its primary and secondary subjects from them). It only
# reads (a Range-paginated SELECT); every write to that table stays the tab's.
# A failed or empty read writes nothing: yesterday's worklist stays and the
# run shows an error annotation, never a worklist that lost the decisions.
#
# Non-fatal for the same reason as 4a0: a curation nice-to-have must never be
# what breaks the daily dashboard.
step "Rebuild Common CR Reference worklist" SUPABASE_SERVICE_KEY <<'STEP'
python kb/_build_peer_articulations.py \
  && python kb/_build_credential_recs.py \
  && python kb/_build_cr_reference.py \
  || echo "::error title=Common CR Reference::the worklist was not rebuilt; yesterday's kb/cr_reference_worklist.json stays (non-fatal)"
STEP

# ── Step 4a1: CPL Pathways — Common Course Reference enrichment ─
# Rebuilds cpl_pathways_ccr_data.js from the CURRENT minted-identity +
# articulation + catalog sources, so every mint / re-mint / merge in the
# CCR pipeline ripples onto the CPL Pathways cards (student + college
# views) on the next daily run — no separate sync (Sam, 2026-07-15).
# Non-fatal: the pathways cards degrade gracefully (prior artifact kept)
# if the minted sources are momentarily unreadable.
step "Build CPL Pathways CCR enrichment" <<'STEP'
python3 kb/_build_cpl_pathway_ccr.py || echo "CPL Pathways CCR build failed (non-fatal; prior artifact kept)"
STEP

# ── Step 4a1b: CPL Pathways — AUTHORITATIVE membership view ────
# Rebuilds the program→course graph (from the committed Program Course File
# + CB master + course list; ~67 MB, NOT committed — regenerable) and then
# cpl_pathways_membership_data.js: each baccalaureate's OWN course list +
# per-course potential CPL + its qualifying associate credentials (A.S./A.A./
# cert, same college + field) where the dense CPL lives. Supersedes the
# TOP-proxy CCR guess for the ~39 baccalaureates in the join (StarMora
# run-through, docs/cpl_pathways_lessons.md). Non-fatal: the cards fall back
# to the CCR view (prior artifact kept) if a source is momentarily unreadable.
step "Build CPL Pathways membership view" <<'STEP'
python3 kb/_build_program_course_graph.py \
  && python3 kb/_build_cpl_pathway_membership.py \
  || echo "CPL Pathways membership build failed (non-fatal; prior artifact kept)"
STEP

# ── Step 4a2: Funding priority-metric actuals (P2/P3) ─────────
# Aggregates the transient CustomReport student grain into per-college
# suppressed counts (docs/kb-notes/adr-funding-priority-metrics-privacy.md,
# ratified 2026-06-11). Skips gracefully (exit 0, keeps the prior
# artifact) when the fetch fell back; non-fatal otherwise — the
# dashboard publish matters more than one day of actuals. The service key
# reads Scenario 4's noncredit counts (cpl_funding_nc_counts, S471); a
# failed read leaves those keys absent, so the outcomes read TBA.
# Before the actuals: refresh Supabase chatbox_exhibits from this run's pull, so
# the noncredit exhibit count and Sierra both read today's exhibits and their
# mode of learning (2026-11-12; the table had stood unrefreshed since May). The
# promote is one transaction and refuses a short pull; non-fatal, the live
# table stands on any failure.
step "Refresh Sierra's exhibit list" SUPABASE_SERVICE_KEY <<'STEP'
python3 chatbox/sync_chatbox_exhibits.py CustomReport_latest.json --apply || echo "chatbox-exhibits refresh failed (non-fatal; the live table stands)"
STEP

step "Build funding priority-metric actuals" SUPABASE_SERVICE_KEY <<'STEP'
python3 funding/_build_funding_performance.py CustomReport_latest.json || echo "funding-performance build failed (non-fatal; prior artifact kept)"
STEP

# ── Step 4a3: ESS 25-82 outcome-2 rollup ──────────────────────
# Rolls credential_reference_data.js (regenerated in step 3 above) down to a
# compact per-college "adopted >= 1 statewide credit recommendation" sidecar
# for the $15M Distributions sub-view. Non-fatal: absent sidecar → the tab
# shows that outcome as pending rather than a false "not met".
step "Build ESS 25-82 statewide-recommendation rollup" <<'STEP'
python3 funding/_build_funding_ess.py || echo "funding-ess build failed (non-fatal; prior artifact kept)"
STEP

# ── Step 4a9: The course flags (Sam, 2026-11-17: "flag the record, never delete it; take flagged
# records out of counts, waiting piles, to-dos and fetch plans") ──
# Retired, inactive and not-applicable cards and courses, read by kb/_flags.py, which the auditor
# below and every counter import. After the pipeline (they read unified_courses_members.js and
# credential_reference_data.js) and before the auditor. Non-fatal: the prior files stand.
step "Build the course flags" <<'STEP'
python3 kb/_build_retired_cards.py || echo "::warning title=Course flags::kb/_build_retired_cards.py failed; the prior file stands."
python3 kb/_build_inactive_cards.py || echo "::warning title=Course flags::kb/_build_inactive_cards.py failed; the prior file stands."
python3 kb/_build_not_applicable.py || echo "::warning title=Course flags::kb/_build_not_applicable.py failed; the prior file stands."
STEP

# ── The Courses List's closest M-ID and its exhibit links (S694, Sam and COBIx, 2026-11-20) ──
# kb/coci_closest_mid.json: the closest M-ID for each course in the Needs an M-ID pile and the exhibit
# links each one carries, which order the pile. After the pipeline (unified_courses_members.js) and the
# course flags (kb/coci_not_applicable.json). --if-changed: no rebuild when no input changed (~22 s when
# one did). Display only, so a failure warns and yesterday's file stands.
step "Build the closest M-ID for the Needs an M-ID pile" <<'STEP'
python3 kb/_closest_mid.py --if-changed || { git checkout -- kb/coci_closest_mid.json 2>/dev/null || true; echo "::warning title=Closest M-ID not rebuilt::kb/_closest_mid.py failed; the Courses List reads yesterday's kb/coci_closest_mid.json."; }
STEP

# ── The Commons Subjects card: local subject titles, then the codes the pile mint holds on (S695, 2026-11-21) ──
# kb/status/local_subject_titles.json: each college's local subject codes, its printed catalog beside the state list
# (coci_lookup_data.js), with the common subject code from the subject map. Read by the Subjects card and by the held
# list below. --if-changed: no write when its fingerprint (the content less _sources, whose state list stamp moves
# on its own) matches (~1 s). Display only, so a failure warns and yesterday's file stands.
# First the saved decisions it honors (#3655): kb/_sync_subject_decisions.py reads the Subjects page's saves
# (subject_decision) and the Local subjects List's filings (subject_discipline_confirm) from kb_curation with the
# public anon key, asking reviewer_label and never reviewer_email, Range-paged and checked against the exact count, and
# writes kb/status/subject_decisions.json only when the rows moved. The titles, the held list and the pile mint dry run
# read it (kb/subject_decisions.py). A failed, short or empty read keeps the committed file and warns.
step "Sync the Subjects page's saved decisions" <<'STEP'
python3 kb/_sync_subject_decisions.py || { git checkout -- kb/status/subject_decisions.json 2>/dev/null || true; echo "::warning title=Subject decisions not synced::kb/_sync_subject_decisions.py could not read kb_curation, or refused a short or empty read; the builders honor the committed kb/status/subject_decisions.json until the next run. Check the step log."; }
STEP

step "Build the Subjects card's local subject titles" <<'STEP'
python3 kb/_build_local_subject_titles.py --if-changed || { git checkout -- kb/status/local_subject_titles.json 2>/dev/null || true; echo "::warning title=Local subject titles not rebuilt::kb/_build_local_subject_titles.py failed; the Commons Subjects card reads yesterday's kb/status/local_subject_titles.json."; }
STEP

# kb/status/held_subject_codes.json (#commons/subjects/held): the pile mint dry run's held list, computed in memory
# (nothing is written under kb/pile_mint_out/), grouped by local subject code. After the closest M-ID
# (kb/coci_closest_mid.json), the course flags, the identity file and the titles above, all of which the dry run
# reads. --if-changed: no write when the list's fingerprint (the content less _sources, whose plan date moves daily)
# matches (~7 s). Display only, so a failure warns and yesterday's file stands.
step "Build the codes the pile mint holds on" <<'STEP'
python3 kb/_held_subject_codes.py --if-changed || { git checkout -- kb/status/held_subject_codes.json 2>/dev/null || true; echo "::warning title=Held subject codes not rebuilt::kb/_held_subject_codes.py failed; #commons/subjects/held reads yesterday's kb/status/held_subject_codes.json."; }
STEP

# kb/status/subject_courses/<slug>.json (#3655 item 3): each college's courses under each local subject code, the
# catalog beside the state list, credit and noncredit apart, for the Subjects page's course panel. No clock is read,
# so the same inputs write the same bytes (~3 s). Display only, so a failure warns and yesterday's files stand.
#
# kb/status/local_subject_recommendations.json (#3655): a recommended local title for each Subjects row with no
# catalog heading and a recommended common code for each credit row with none, with the level each source measured
# on the titled codes. After the titles above, which it reads. No clock is read, so the same inputs write the same
# bytes (~3 s). Display only, so a failure warns and yesterday's file stands.
step "Build the Subjects page's courses by code" <<'STEP'
python3 kb/_build_subject_courses.py || { git checkout -- kb/status/subject_courses 2>/dev/null || true; echo "::warning title=Subject courses not rebuilt::kb/_build_subject_courses.py failed; the Subjects page's course panel reads yesterday's files under kb/status/subject_courses/."; }
STEP

# Programs with no catalog record, from the state's list, for CPL Pathways (Sam, 2026-12-30). A failure keeps yesterday's files.
step "Build the programs only the state lists" <<'STEP'
python3 kb/_build_state_list_programs.py || { git checkout -- kb/status/state_list_programs 2>/dev/null || true; echo "::warning title=State list programs not rebuilt::kb/_build_state_list_programs.py failed"; }
STEP

# kb/status/program_ladders/<slug>.json (Sam, 2026-11-27): each program's stack, the certificates it starts from
# and the degrees and bachelor's it leads to (course containment, program CIP, a curated ladder), for CPL Pathways'
# catalog-record view. No clock is read, so the same inputs write the same bytes (~5 s). Display only, so a failure
# warns and yesterday's files stand.
step "Build the program ladders" <<'STEP'
python3 kb/_build_program_ladders.py || { git checkout -- kb/status/program_ladders 2>/dev/null || true; echo "::warning title=Program ladders not rebuilt::kb/_build_program_ladders.py failed; CPL Pathways' catalog records read yesterday's files under kb/status/program_ladders/."; }
STEP

step "Build the noncredit subject title list" <<'STEP'
python3 kb/_build_noncredit_subject_titles.py || { git checkout -- kb/status/noncredit_subject_titles.json 2>/dev/null || true; echo "::warning title=Noncredit subject titles not rebuilt::kb/_build_noncredit_subject_titles.py failed; #commons/subjects/noncredit reads yesterday's kb/status/noncredit_subject_titles.json."; }
STEP

# Every local subject code statewide, with its colleges and a recommended common code (kb/_statewide_subject_codes.py,
# S712): it reads the members this build just wrote, the first-pass titles and the subject decisions synced above.
# It runs before the recommendations, which read its kb/status/statewide_code_courses/ to find the M-ID card a rule
# family must not re-mint; built after them, a re-mint day recommended from yesterday's cards
# (p-daily-build-subject-recs-lag-after-remint-s839).
step "Build the statewide subject codes" <<'STEP'
python3 kb/_statewide_subject_codes.py || { git checkout -- kb/status/statewide_subject_codes.json kb/status/statewide_code_courses 2>/dev/null || true; echo "::warning title=Statewide subject codes not rebuilt::kb/_statewide_subject_codes.py failed; kb/status/statewide_subject_codes.json is yesterday's."; }
STEP

# The stray-code rescore reads the statewide model just built (kb/_stray_code_rescore.py, S733): rebuilt here so its
# committed CSV and picks list never fall a day behind the model. On 2026-12-21 the 06:00Z build moved four scores by
# a point or two after a re-mint and main's lints failed until a session rebuilt the two files (S851, #5210).
step "Rebuild the stray-code rescore" <<'STEP'
python3 kb/_stray_code_rescore.py || { git checkout -- kb/subject_title_hunt/20261125_stray_code_rescore.csv kb/subject_title_hunt/20261125_stray_codes_a_person_picks.md 2>/dev/null || true; echo "::warning title=Stray-code rescore not rebuilt::kb/_stray_code_rescore.py failed; the committed CSV and picks list are yesterday's."; }
STEP

step "Build the Subjects recommendations" <<'STEP'
python3 kb/_build_local_subject_recommendations.py || { git checkout -- kb/status/local_subject_recommendations.json 2>/dev/null || true; echo "::warning title=Subject recommendations not rebuilt::kb/_build_local_subject_recommendations.py failed; the Subjects page reads yesterday's kb/status/local_subject_recommendations.json."; }
STEP

# The titles again, for their generated titles (Sam's standing rule, job 6, 2026-12-03): a code with no printed heading
# takes a generated title, first from the recommendations just built. The recommender reads printed_name only, never
# a generated title, so this second pass settles the file: its --check holds against today's recommendations (~1 s).
step "Fill the Subjects card's generated titles" <<'STEP'
python3 kb/_build_local_subject_titles.py --if-changed || echo "::warning title=Generated subject titles not rebuilt::kb/_build_local_subject_titles.py failed on its second pass, which writes nothing on a failure; the Commons Subjects card reads the first pass's generated titles."
STEP

# kb/status/mid_readiness.json (#3655, S709): which M-IDs in a re-mint's scope pass the draft readiness gate
# (d-remint-ready-gate-draft-s707) and why each of the rest is held, for the Subjects page and the re-mint dry run.
# After the subject files above and the pipeline (unified_courses_members.js). It does not rerun the outcomes
# comparison: when the reads have grown past the newest kb/status/mid_outcomes_compare_<date>.json, every M-ID holds
# on test 3 until a session reruns kb/_mid_outcomes_compare.py. Display only, so a failure warns.
step "Build the re-mint readiness count" <<'STEP'
python3 kb/_mid_readiness.py || { git checkout -- kb/status/mid_readiness.json 2>/dev/null || true; echo "::warning title=Re-mint readiness not rebuilt::kb/_mid_readiness.py failed; kb/status/mid_readiness.json is yesterday's."; }
# The course outlines to find by hand (kb/_outline_hunt.py, S711): it reads the members this build just wrote and the
# newest outcomes comparison, so it reruns here or the Commons SLOs view lists yesterday's courses.
python3 kb/_outline_hunt.py || { git checkout -- kb/status/outline_hunt.json 2>/dev/null || true; echo "::warning title=Outline hunt not rebuilt::kb/_outline_hunt.py failed; kb/status/outline_hunt.json is yesterday's."; }
# kb/status/collect_hunts.json (S763; Sam, 2026-12-02, 3:31, 4:37 and 4:38 AM PT): every source COBI cannot read, as a
# dated Collect hunt row. It reads the scheduler over today's files, so it is rebuilt after them.
python3 kb/_collect_hunts.py || { git checkout -- kb/status/collect_hunts.json 2>/dev/null || true; echo "::warning title=Collect hunt rows not rebuilt::kb/_collect_hunts.py failed; kb/status/collect_hunts.json is yesterday's."; }
# Every college's subject titles by source (kb/_subject_sources.py, S717): it reads the statewide list and the titles
# file this build just wrote, so it runs after both.
python3 kb/_subject_sources.py --if-changed || { git checkout -- kb/status/subject_sources.json 2>/dev/null || true; echo "::warning title=Subject sources not rebuilt::kb/_subject_sources.py failed; #commons/subjects/sources reads yesterday's kb/status/subject_sources.json."; }
# The MQ view (kb/_mq_view.py, S717): every MQ discipline joined to its common subject code, the M-IDs and the local
# codes this build just wrote, so it runs after them.
python3 kb/_mq_view.py || { git checkout -- kb/status/mq_view.json 2>/dev/null || true; echo "::warning title=MQ view not rebuilt::kb/_mq_view.py failed; kb/status/mq_view.json is yesterday's."; }
python3 kb/_csr_propose_codes.py || { git checkout -- kb/status/csr_proposed_codes.json 2>/dev/null || true; echo "::warning title=Proposed common codes not rebuilt::kb/_csr_propose_codes.py failed or found a problem."; }
STEP

# ── Step 4b: Re-run row Trust-Card auditor ────────────────────
# Read-only over kb/coci_*.json; writes kb/row_audit/{latest.json,
# <date>.md} that the UCL "⚠ hinky" badge consumes. See CLAUDE.md §11.
# Failure is non-fatal (auditor output is a UI enhancement, not load-
# bearing for the dashboard itself).
# The seed re-check's per-card verdicts first (S819; the Dec 15 and Dec 16, 2026 rulings on the card scores): the
# auditor reads kb/ccr_seed_recheck_dryrun/verdicts.json as the receipt of an AI-checked discipline, so the file is
# written from this build's cards before the auditor scores them. A failure warns and the auditor reads the file
# as committed.
step "Run row Trust-Card auditor" <<'STEP'
python3 kb/_ccr_seed_recheck_dryrun.py --verdicts || echo "::warning title=Seed re-check verdicts not rebuilt::kb/_ccr_seed_recheck_dryrun.py --verdicts failed; the auditor reads kb/ccr_seed_recheck_dryrun/verdicts.json as committed. Check the step log."
python3 kb/_row_audit.py || echo "Auditor failed — UCL hinky chips will use prior latest.json"
STEP

# ── Step 4b1: Store the row audit reports (#3476 Part 4 step 5; the newest 14 stayed until S695) ──
# After the day's report is written: each dated report, the day's own included, goes to the
# private bucket cpl-receipts (row_audit/) and leaves the tree only once its entry in
# kb/receipts/index/ names its sha256. latest.json always stays. Never fails the run: a
# failed upload or read-back leaves the files where they are and the log says so.
step "Store the row audit reports" SUPABASE_SERVICE_KEY <<'STEP'
# --budget-seconds bounds every bucket call (one try, timeout within what is left); `timeout 200`
# stops the process outright if a call trickles past its socket timeout.
timeout 200 python3 kb/_row_audit_prune.py --max-store 3 --budget-seconds 180 \
  || echo "Row audit prune did not finish (non-fatal; the reports stay)"
STEP

# ── Step 4b1b: Store the older fold reports (S874, #3476) ──
# The nightly fold (step 1e) writes kb/unclassified_fold/<date>/report.json, about 1.2 MB a day. Its readers take
# the newest, so the newest 3 stay and each older one goes to cpl-receipts, the same way and with the same limits.
step "Store the older fold reports" SUPABASE_SERVICE_KEY <<'STEP'
timeout 100 python3 kb/_dated_output_prune.py --kind unclassified_fold --max-store 3 --budget-seconds 80 \
  || echo "Fold report prune did not finish (non-fatal; the reports stay)"
STEP

# ── Step 4b2: Re-run the EXHIBIT auditor (credential layer) ───
# Writes kb/exhibit_audit/{latest.json, <date>.md} — the CER's triage
# worklist reads latest.json LIVE, and it had been frozen at 2026-05-24
# because no workflow ran kb/_audit_exhibits.py (found 2026-07-07: the
# stale snapshot listed already-classified titles as unclassified).
# Runs AFTER the curation sync + unclassified fold so freshly-folded
# titles don't re-flag, and uses the step-1 CustomReport_latest.json for
# MAP drift checks (KB-only mode when it's absent — non-fatal either way).
step "Run exhibit-canonicalization auditor" <<'STEP'
python3 kb/_audit_exhibits.py || echo "Exhibit auditor failed — CER worklist will use prior latest.json"
STEP

# ── Step 4b2a: the titles that have left MAP (S679) ───────────
# kb/exhibit_left_map.json, which the Exhibits List's leftover rows read beside the auditor's latest.json: each old
# title's CPL type, pointers, twin and review. After the auditor (its stale_kb_entry cards) and after the curation sync
# applied the night's Keep, Move and Remove to kb/unified_titles.json, so the file agrees with both; before the Commons
# status. Committed files only, no secret. tests/left_map_build_test.py fails when the committed file is not current.
step "Build the titles that have left MAP" <<'STEP'
python3 kb/_build_left_map.py || echo "::warning title=Leftover titles not rebuilt::kb/_build_left_map.py failed; the Exhibits List reads the previous kb/exhibit_left_map.json until the next run. Check the step log."
STEP

# ── Step 4b2b: local exhibit titles with spacing to correct in MAP (S815) ──
# kb/exhibit_title_spacing.json: each local title read raw from kb/coci_articulations.json and kb/unified_titles.json
# that carries a tab, a line break, a non-breaking space, a space at either end, two spaces in a row or a space after an
# opening bracket, with its suggested spelling, colleges and exhibit ids (Sam, 2026-12-15: "flag the leading and
# trailing stuff so i can correct on map"). After both sources are final for the night; reads committed files only and
# never edits a title. tests/exhibit_title_spacing_test.py fails when the committed file is not current.
step "Build the local titles with spacing to correct in MAP" <<'STEP'
python3 kb/_exhibit_title_spacing.py || echo "::warning title=Spacing list not rebuilt::kb/_exhibit_title_spacing.py failed; kb/exhibit_title_spacing.json keeps the previous night's list. Check the step log."
STEP

# ── Step 4b3: identity-anchored triage suggestions (Rule 5c) ──
# After the auditor refreshes the unclassified queue, regenerate the
# worklist's 💡 fill chips: CCN > C-ID > COS authority > modal local
# course title, per skill Rule 5c. Suggestions only — curator confirms.
step "Build unclassified-triage suggestions" <<'STEP'
python3 kb/_suggest_unclassified.py || echo "Triage suggestions failed — worklist renders without chips"
STEP

# ── Step 4c: Cred-Ref PR-5b/0 — credential rename dry-run ─────
# Read-only over kb/credential_review_overlay.json (synced from Supabase
# at step 3); writes kb/cred_rename_dryrun/{report.md, alias_map.json,
# collisions.json}. Mode B preview — projects unified_title_override
# curator entries onto the post-rename state, surfaces collisions +
# apply-gate status. Does NOT apply renames; apply is Cred-Ref PR-5b/1,
# manual workflow_dispatch only. Failure is non-fatal.
step "Run credential rename dry-run" <<'STEP'
python3 kb/_cred_rename_dryrun.py || echo "Credential rename dry-run failed — non-fatal"
STEP

# Build the public Fact Sheet's statewide credit-rec data from the freshly
# regenerated statewide_data.js (authoritative CCC-tagged recs only). Logs
# any statewide credential lacking a CCC exhibit. Non-fatal.
step "Build statewide credit recs (Fact Sheet)" <<'STEP'
python3 fact-sheet/_build_statewide_recs.py || echo "statewide recs build failed (non-fatal; prior artifact kept)"
STEP

# Every statewide exhibit by program area, with its total units and its lines,
# from the same statewide_data.js and fact_sheet_metrics.json this run just wrote
# (S398). Sierra reads this file from main when a visitor asks for the statewide
# list, so it is current as of this run with no deploy. The builder refuses when
# its program-area counts disagree with fact_sheet_metrics.json; the prior file is
# then kept, and tests/sierra_statewide_catalog.test.js names the mismatch on main.
step "Build statewide catalog (Fact Sheet + Sierra)" <<'STEP'
python3 fact-sheet/_build_statewide_catalog.py || echo "::warning title=Statewide catalog not rebuilt::fact-sheet/_build_statewide_catalog.py failed; Sierra reads the previous catalog until the next run. Check the step log."
STEP

# ── Step 4d2: SkyView's decision payload ──────────────────────
# Sam's ruling, 2026-09-06: rebuild the ATLAS payload nightly, leave the
# universe LAYOUT hand-rebuilt. It had not been rebuilt since 2026-08-24,
# and by 09-06 89 of the 593 identity ids in its five decision packs (15%)
# resolved to nothing through the alias chain — a curator could be offered
# a decision about a course that no longer exists under that id.
#
# ⚠️ prototype/skyview.html is rebuilt with it because the atlas payload is
# INLINE in the served page (only the universe and its members are
# fetched), so regenerating the JSON alone never reaches the deployed page.
# That is NOT a layout rebuild: ccr_universe.json is untouched here and
# stays hand-built, which is the half of the ruling that says no.
step "Rebuild SkyView's decision payload (when the corpus changed)" <<'STEP'
if git diff --quiet HEAD -- unified_courses_data.js \
                           unified_courses_members.js \
                           unified_courses_suggestions.js; then
  echo "Unified-courses artifacts unchanged — atlas payload left as built."; exit 0; fi
( python3 kb/_build_ccr_atlas_extract.py && python3 prototype/build_ccr_atlas.py ) \
  || echo "::warning title=SkyView decision payload not rebuilt::kb/_build_ccr_atlas_extract.py or prototype/build_ccr_atlas.py failed — the Decisions column and the decision packs may lag the corpus until the next run. Check the step log."
STEP

# ── Step 4d3: SkyView's CPL payload (Session 238) ─────────────
# The CPL face and the articulations light read prototype/ccr_cpl.json:
# the articulation crosswalk joined to the curated agencies in
# credential_reference_data.js (step 3) and the articulated-exhibit feed in
# statewide_data.js — both regenerated above, so the payload is rebuilt
# every run (~5 s, local files only). tests/ccr_cpl_payload_test.py fails
# CI when the committed file is not a fresh build, which is why this step
# runs unconditionally rather than on a corpus-changed guard.
step "Rebuild SkyView's CPL payload" <<'STEP'
python3 kb/_build_ccr_cpl.py --quiet \
  || echo "::warning title=SkyView CPL payload not rebuilt::kb/_build_ccr_cpl.py failed — the CPL face and the articulations light read the previous build until the next run. Check the step log."
STEP

# ── Step 4d3b: SkyView's CPL UNIVERSE (Session 252) ──────────
# The second universe Sam ruled on 2026-09-10: the entities are EXHIBITS,
# not courses. Built from credential_reference_data.js's curated unified
# titles (step 3, regenerated above) — the identity, its local exhibits,
# its discipline, its articulated courses and its agencies all come from
# the CER, never from the crosswalk's inlined issuing_agency (a 2026-05-21
# snapshot wrong on 1,743 of 4,592 records). Pure Python over one local
# file, ~2 s. tests/ccr_cpl_universe_test.py fails CI on a stale file, so
# this runs unconditionally like its siblings.
step "Rebuild SkyView's CPL universe" <<'STEP'
python3 kb/_build_ccr_cpl_universe.py --quiet \
  || echo "::warning title=SkyView CPL universe not rebuilt::kb/_build_ccr_cpl_universe.py failed — CPL mode reads the previous build until the next run. Check the step log."
STEP

# Its MEMBERS (the rows behind the counts: per credential, the local MAP
# exhibits folded in and the course identities articulated to it) are a
# second file so the layout stays small — the same split as the course
# universe. Same one input, ~2 s; tests/ccr_cpl_universe_members_test.py
# fails CI on a stale file, and on a members key the universe does not carry.
step "Rebuild SkyView's CPL universe members" <<'STEP'
python3 kb/_build_ccr_cpl_universe_members.py --quiet \
  || echo "::warning title=SkyView CPL universe members not rebuilt::kb/_build_ccr_cpl_universe_members.py failed — the CPL map's cards read the previous build until the next run. Check the step log."
STEP

# ── Step 4d4: SkyView's sky placement (Session 239) ───────────
# The Sky view places the 159 discipline islands on a sphere three ways
# (committed · spread · by kind) from prototype/ccr_universe.json and the
# CTE share per discipline — TOP's one sanctioned use, the manual's CTE
# flag on each identity's TOP code (unified_courses_data.js, regenerated
# above, + kb/reference/top_categories.json). The builder fingerprints its
# inputs and relaxes only when they changed (~90 s of pure Python then,
# ~5 s otherwise, local files only); a discipline's side is held across a
# threshold by a 0.05 margin so no island changes sides on a daily rebuild
# by a hair. tests/ccr_sky_payload_test.py fails CI on a stale file.
step "Rebuild SkyView's sky placement" <<'STEP'
python3 kb/_build_ccr_sky.py --quiet \
  || echo "::warning title=SkyView sky placement not rebuilt::kb/_build_ccr_sky.py failed — the Sky view reads the previous placement until the next run. Check the step log."
STEP

# ── Step 4d5: the discipline-blank worklist (Session 243) ─────
# The identities discipline_edge_fill() cannot reach, named for a curator
# rather than filled by inference (Sam's ruling of 2026-09-08, sheet item
# 9). It reads unified_courses_data.js — regenerated above — and the
# subject map, so it has to be rebuilt HERE or it describes yesterday's
# payload. Read-only, ~2 s, local files only.
# tests/discipline_blanks_worklist_test.py fails CI on a stale file.
step "Rebuild the discipline-blank worklist" <<'STEP'
python3 kb/_build_discipline_blanks_worklist.py \
  || echo "::warning title=Discipline-blank worklist not rebuilt::kb/_build_discipline_blanks_worklist.py failed — the curator list describes the previous payload until the next run. Check the step log."
STEP

# ── Step 4d6: the orphan-parent worklist (Session 282) ─────────
# Identities whose recorded discipline appears NOWHERE among their
# members' mapped disciplines — item 9 of Sam's cross-list sheet,
# 2026-09-22. Same reason as 4d5: it reads unified_courses_data.js and the
# subject map, so it has to be rebuilt HERE or it describes yesterday's
# payload. Read-only, ~2 s, local files only.
# tests/orphan_parent_worklist_test.py fails CI on a stale file.
step "Rebuild the orphan-parent worklist" <<'STEP'
python3 kb/_build_orphan_parent_worklist.py \
  || echo "::warning title=Orphan-parent worklist not rebuilt::kb/_build_orphan_parent_worklist.py failed — the curator list describes the previous payload until the next run. Check the step log."
STEP

# ── Step 4d7: the re-mint blast radius (Session 295) ───────────
# What a re-mint would touch, per identity, for SkyView. It reads
# kb/coci_curation.json — re-synced from Supabase in Step 2 — so it has
# to be rebuilt HERE or it describes yesterday's curation. Measured
# 2026-09-27: the run that carried the ESL sheet writes into
# coci_curation.json left this file stale, and js-tests' lints job
# (`--check`) turned every PR red until a session rebuilt it.
# Read-only, under 1 s, local files only.
step "Rebuild the re-mint blast radius" <<'STEP'
python3 kb/_build_remint_blast_radius.py \
  || echo "::warning title=Re-mint blast radius not rebuilt::kb/_build_remint_blast_radius.py failed — SkyView's re-mint footprint reads the previous curation until the next run, and js-tests' lints job reports it stale. Check the step log."
STEP

# ── Step 5: Prepare GitHub Pages entry point ─────────────────
# The Common Subjects Reference's daily scan (Sam, 2026-10-19: a self-monitoring CSR):
# the canon rules and every minted identity's code, read-only, stdlib, local files only.
# kb/csr_out/latest.json feeds the tab's Progress view and the Commons row's known issues.
step "Scan the Common Subjects Reference" <<'STEP'
python3 kb/_csr_trail.py --latest || echo "::warning title=CSR scan not rebuilt::kb/_csr_trail.py failed; the Common Subjects Reference's Progress view and the Commons row read the previous kb/csr_out/latest.json until the next run. Check the step log."
STEP

# The Exhibits tab's Review queue (Sam, Open Asks Sheet 147 card 1, 2026-10-31): each title
# the CER procedures held, joined to its aligned course (step 4b3's `aligned`), its exhibits
# (statewide_data.js) and the colleges holding a course of the same identity. Writes
# kb/exhibits_review.json, kb/exhibits_review_courses.json and kb/exhibits_review_subjects.json (the
# Same subject lists), and kb/exhibits_adoption.json
# (the credential panel's Who could adopt it?, Exhibit Adoption's per-credential view, read from
# this run's statewide_data.js and statewide_prescriptive.js); exhibits.js reads them. The
# nightly cer-procedures.yml rebuilds them after its run too. --live reads the saved title assignments
# with the public anon key the tab uses, so a card decided since step 3's sync stays decided (#3223,
# S649); no secret, and it writes no row. --overlay-fresh: step 3 synced the overlay in this run, so the
# stale guard is off here (a failed step 3 stops the run).
step "Build the Exhibits review queue" <<'STEP'
# Exit 3 is the builder's own refusal (a stale overlay), already said in its warning; anything else failed.
rc=0; python3 kb/_build_exhibits_review.py --live --overlay-fresh --quiet || rc=$?
if [ "$rc" != 0 ] && [ "$rc" != 3 ]; then echo "::warning title=Exhibits review not rebuilt::kb/_build_exhibits_review.py failed; the Exhibits tab reads the previous file until the next run. Check the step log."; fi
STEP

# Another look (Sam, 2026-10-31): titles already in the reference that still differ (an ASE test
# to name, Roman numerals, a language level, a course number left in, a level that disagrees,
# two titles to fold). Runs after the fold and the review build, so a title saved today is read
# as it now stands and a held one is left to Review. kb/exhibits_sweep.json; exhibits.js reads it.
step "Build the Exhibits tab's Another look" <<'STEP'
python3 kb/_sweep_exhibit_titles.py --quiet || echo "::warning title=Another look not rebuilt::kb/_sweep_exhibit_titles.py failed; the Exhibits tab reads the previous file until the next run. Check the step log."
STEP

# The Review card's Related titles panel and the rename batch (Sam, 2026-11-11): every canonical title with
# its issuer and counts, and the ASE titles not yet named "<Official cert name> (ASE <code>)". Renames
# nothing; Sam approves the batch in Review. kb/exhibits_related.json; exhibits.js reads it.
step "Build the Exhibits tab's related titles and rename batch" <<'STEP'
python3 kb/_build_exhibits_related.py --quiet || echo "::warning title=Related titles not rebuilt::kb/_build_exhibits_related.py failed; the Exhibits tab reads the previous file until the next run. Check the step log."
STEP

# The credential title moves table (S641, #3148): its report follows the live set and the retire ledger the fold appends.
step "Rebuild the credential title moves table" <<'STEP'
python3 kb/credential_aliases.py || echo "::warning title=Credential title moves not rebuilt::kb/credential_aliases.py failed; map_links.js reads the previous table. Check the step log."
STEP

# The MAP link index read through those renames (S881), with no call to MAP: Sierra and the ASE list look a
# credential up by its title now, and read this file as it stands on main.
step "Follow the credential renames in the MAP link index" <<'STEP'
python3 kb/_verify_map_exhibit_links.py --renames || echo "::warning title=MAP link index not rebuilt::kb/_verify_map_exhibit_links.py --renames failed; Sierra reads the previous index. Check the step log."
STEP

# The List view's AI sort (Sam, 2026-11-01: "like with like in an alpha-like order"): every credential
# grouped by the subject words its title shares, the groups A to Z. Reads the credential reference
# this run wrote. kb/exhibits_ai_sort.json; exhibits.js reads it when AI sort is pressed.
step "Build the Exhibits List's AI sort" <<'STEP'
python3 kb/_build_exhibits_ai_sort.py || echo "::warning title=AI sort not rebuilt::kb/_build_exhibits_ai_sort.py failed; the List view reads the previous order until the next run. Check the step log."
STEP

# The exhibit-to-cert link (Sam, 2026-11-01: "a separate canonical list of just our certs, apart from how
# they might be bundled"): which certs each canonical title holds, by the industry credential catalog's
# ids. ASE first. kb/exhibit_cert_links.json; the Exhibits List's finder and title drawer read it.
step "Build the exhibit-to-cert link" <<'STEP'
python3 kb/_build_exhibit_cert_links.py || echo "::warning title=Cert links not rebuilt::kb/_build_exhibit_cert_links.py failed; the List reads the previous links until the next run. Check the step log."
STEP

# The read-only Side by side views (S678 item 7, wired nightly S679): kb/exhibit_side_by_side.json, one row per MAP
# exhibit with its canonical title, and kb/side_by_side.json, the Courses List's fold. Rows read this run's
# kb/exhibits_adoption.json (the review queue step), kb/coci_articulations.json, kb/exhibits_review.json and
# kb/exhibit_cert_links.json (the step above); a rename or the night's fold moves them, and the file went stale on main
# after the 2026-11-18 rename. Committed files only, no secret. A failure keeps the publish going and is never silent:
# SIDE_BY_SIDE_STATUS=failed turns the run red in daily-dashboard.yml's last steps, which the failure watch reports.
# tests/side_by_side_test.py fails when the committed files are not current.
step "Build the Side by side views" <<'STEP'
if python3 kb/_build_side_by_side.py; then
  echo "SIDE_BY_SIDE_STATUS=success" >> "$GITHUB_ENV"
else
  echo "::error title=Side by side not rebuilt::kb/_build_side_by_side.py exited non-zero; the Exhibits tab and the Courses List read the previous files and the run ends red. Check the step log."
  echo "SIDE_BY_SIDE_STATUS=failed" >> "$GITHUB_ENV"
fi
STEP

# The Exhibits List's Outcomes match hints (Sam, 2026-11-01: "yes to SLO hints and the nightly harvest"): credentials
# whose articulated courses' SLOs match at cosine 0.5+ through distinct courses, each with its AI sort group. Reads
# public.course_outcomes (public record) through PostgREST with the service key, and this run's adoption file and AI
# sort. A hint only; nothing moves. kb/exhibit_slo_neighbors.json; exhibits.js reads it in the List.
step "Build the Exhibits List's Outcomes match hints" SUPABASE_SERVICE_KEY <<'STEP'
if [ -z "${SUPABASE_SERVICE_KEY:-}" ]; then echo "SUPABASE_SERVICE_KEY not set; the Outcomes match hints keep the previous file."; exit 0; fi
python3 kb/_build_exhibit_slo_neighbors.py || echo "::warning title=Outcomes match not rebuilt::kb/_build_exhibit_slo_neighbors.py failed; the List reads the previous hints until the next run. Check the step log."
STEP

# The public adoption page (Sam, Open Asks Sheet 147, 2026-10-31): settled credentials only,
# from the adoption file the step above wrote. library/adopt/adopt_data.json, adopt_more.json and adopt_ai.json (CPL-AI); library/adopt/.
step "Build the public adoption page's data" <<'STEP'
python3 kb/_build_adopt_page.py --quiet || echo "::warning title=Adoption page not rebuilt::kb/_build_adopt_page.py failed; library/adopt/ reads the previous file until the next run. Check the step log."
STEP

# The comparison beside each credential in *Worth a faculty review* (Sam, 2026-12-31): the scores are read by hand and
# stay; a course's title, units and member colleges follow the common courses built above, and the credentials waiting
# for a comparison follow the adoption page's list. library/adopt/review_matches.json. No clock is read, so the same
# inputs write the same bytes (~11 s). Display only, so a failure warns and yesterday's file stands.
step "Build the faculty review's comparisons" <<'STEP'
python3 kb/_build_review_matches.py || { git checkout -- library/adopt/review_matches.json 2>/dev/null || true; echo "::warning title=Faculty review comparisons not rebuilt::kb/_build_review_matches.py failed; Worth a faculty review reads yesterday's file until the next run. Check the step log."; }
STEP

# kb/status/program_certs/<slug>.json (Sam, 2026-11-27): each program's industry certifications, the ones that earn
# CPL on its courses at the college (the adoption file the step above wrote, with kb/exhibits_adoption.json's full
# lines) and the ones its catalog names, for CPL Pathways' Industry certs. After the adoption page's data, which it
# reads. No clock is read, so the same inputs write the same bytes (~11 s). Display only, so a failure warns and
# yesterday's files stand.
step "Build the program certifications" <<'STEP'
python3 kb/_build_program_certs.py || { git checkout -- kb/status/program_certs 2>/dev/null || true; echo "::warning title=Program certifications not rebuilt::kb/_build_program_certs.py failed; CPL Pathways' Industry certs read yesterday's files under kb/status/program_certs/."; }
STEP

# The catalog's analysis for faculty (Sam, 2026-11-06): issuer skill areas against the harvested course
# outcomes, read from public.course_outcomes. library/adopt/adopt_align.json, read when a panel opens.
step "Build the catalog's skills-to-outcomes analysis" SUPABASE_SERVICE_KEY <<'STEP'
if [ -z "${SUPABASE_SERVICE_KEY:-}" ]; then echo "SUPABASE_SERVICE_KEY not set; the catalog's analysis keeps the previous file."; exit 0; fi
python3 kb/_build_adopt_align.py --quiet || echo "::warning title=Catalog analysis not rebuilt::kb/_build_adopt_align.py failed; library/adopt/ reads the previous analysis until the next run. Check the step log."
STEP

# CPL Pathways' person confirmations for the Commons card (Sheet 160; Sam, S565, 2026-11-03): a
# person's Confirm sets checked on program_requirement_records live; this commits which records,
# without the person's address. Read-only. kb/status/program-requirements-checked.json.
step "Sync CPL Pathways' confirmed records" SUPABASE_SERVICE_KEY <<'STEP'
if [ -z "${SUPABASE_SERVICE_KEY:-}" ]; then echo "SUPABASE_SERVICE_KEY not set; the Commons card keeps the previous confirmed list."; exit 0; fi
python3 kb/_sync_program_checked.py || echo "::warning title=Pathways confirmations not synced::kb/_sync_program_checked.py failed; the Commons card reads the previous list until the next run. Check the step log."
STEP

# The Commons tab's figures (Sam, 2026-10-18: "Build it as a tab now"): every common
# reference's complete pair, known issues, settled procedures and machine stamp, read
# from the committed files the steps above rebuilt. kb/status/commons.json; commons.js.
# The Courses List's Discipline in doubt job (Sam, 2026-11-09): the active discipline's cards the
# two-signal re-check could not settle, from the curation synced above, so a ruled card leaves.
# The run's dry-run plan and report stay as committed; kb/ccr_doubt.json is kept, and so is
# kb/ccr_seed_recheck_dryrun/verdicts.json, the receipts the auditor scores from (S819): the reset names the plan and
# the report alone, never the folder, or the daily build would discard the receipts
# (tests/seed_recheck_verdicts_kept_test.py).
step "Discipline in doubt (the Courses List's job)" <<'STEP'
python3 kb/_ccr_seed_recheck_dryrun.py --doubt || echo "::warning title=Discipline in doubt not rebuilt::kb/_ccr_seed_recheck_dryrun.py --doubt failed; the Courses List reads the previous kb/ccr_doubt.json. Check the step log."
git checkout -- kb/ccr_seed_recheck_dryrun/plan.json kb/ccr_seed_recheck_dryrun/report.md 2>/dev/null || true
STEP

step "Build the Commons status" <<'STEP'
python3 kb/_build_commons_status.py --quiet || echo "::warning title=Commons status not rebuilt::kb/_build_commons_status.py failed; the Commons tab reads the previous file until the next run. Check the step log."
STEP

# The Innovation Showcase pages (S781; COBIx on #4346): their figures read the dash's own feed (live_metrics.json,
# kpi_history.json, veteran_jst.json, fact_sheet_metrics.json) and the Commons data, so they are rebuilt here, after
# the refresh, or JS tests' build --check turns main red the next time the data moves.
step "Rebuild the Innovation Showcase pages" <<'STEP'
python3 scripts/innovation_showcase/build.py || echo "::warning title=Showcase pages not rebuilt::scripts/innovation_showcase/build.py failed; the pages keep their previous figures and JS tests' --check reads them stale. Check the step log."
STEP

# The Adult Ed CPL Starting Points page's college noncredit block reads this run's statewide_data.js (MAP's exhibits),
# so it is rebuilt here, after the refresh, or JS tests' freshness check turns main red every evening the exhibits
# move (issue #5274, S861). cer-procedures.yml rebuilds it again beside the could-adopt lists. Committed files only.
step "Rebuild the Adult Ed page's college noncredit block" <<'STEP'
python3 kb/_build_adult_ed_noncredit_exam.py || echo "::warning title=Adult Ed noncredit not rebuilt::kb/_build_adult_ed_noncredit_exam.py failed; the page reads the previous block and JS tests' freshness check reads it stale. Check the step log."
STEP

# CPL Pathways' class list (Sam, 2026-12-30): every adult school's and noncredit program's classes by the credential each
# leads to. After the adoption page's data and the noncredit block, which it reads; the CER procedures run builds it too.
step "Build CPL Pathways' class list" <<'STEP'
node scripts/build_pathways_classes.js || echo "::warning title=Class list not rebuilt::scripts/build_pathways_classes.js failed; CPL Pathways reads the previous list until the next run. Check the step log."
STEP

# This week in the colleges, for COBI's new front end (docs/plans/cobi_front_end_live_build.md): each college's students served, units applied
# and units transcribed, read from the page this run built, one reading a day, nine kept. kb/status/front_week.json
# holds what rose since the nearest kept day at least seven days back; kb/status/front_week_days.json holds the readings.
# No clock is read and no secret is needed. A failure warns, and yesterday's week stands with its own dates on it.
step "Build this week in the colleges" <<'STEP'
python3 kb/_build_front_week.py || { git checkout -- kb/status/front_week.json kb/status/front_week_days.json 2>/dev/null || true; echo "::warning title=This week in the colleges not rebuilt::kb/_build_front_week.py failed; COBI's front end reads the previous week, which carries its own dates. Check the step log."; }
STEP

step "Copy dashboard to index.html" <<'STEP'
cp CPL_Dashboard.html index.html
STEP
