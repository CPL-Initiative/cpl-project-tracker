#!/usr/bin/env python3
"""The Commons data is built on main after each merge, and a PR builds it but never commits it (Sam, S760, 2026-12-01).

Sam's words: "Stop committing commons_data.json in PRs. Rebuild it on main in a job that runs after each merge, and
have the PR checks build it but not commit it. That ends the conflict chain between #4037, #4040 and #4041."
kb/_build_commons_data_status.py writes kb/status/commons_data.json and the per-college sidecars under
kb/status/commons_data_programs/; every load PR rebuilt them, so each merge made the other open load PRs conflict.

Failure modes this file guards:

1. THE MAIN JOB STOPS, LEAVES MAIN, OR FORCES IT. Pinned: .github/workflows/commons-data-main.yml runs on a push to
   main, a dispatch and the end of a census run on main, never on a pull request; holds its own concurrency group
   with cancel-in-progress false; commits only the two paths; never forces a push or rebases into a conflict. Its
   commit step runs here in scratch repos with a stand-in builder: a current tree commits nothing; a moved tree
   pushes one commit holding the two paths and nothing the builder also touched; a writer that lands first is
   reset onto and rebuilt from; a writer that committed the files too is rebuilt over; a census run filing on main
   holds the job.
2. A PR COMMITS IT AGAIN. Pinned: scripts/check_generated.sh reports the file on a notice line, and its guard fails a
   branch whose commits or index change either path, run here both ways, and its fix clears a real conflict;
   js-tests.yml's gate fails a pull request that changes either path, its step run here on three lists.
3. THE PR CHECKS STOP BUILDING IT. Pinned: the suite shards, every lints shard and the fast job build it from the
   tree before any test, and the fast job hands its readers to the selection when the build moves it.
4. A FAILED RUN GOES UNSEEN. Pinned: workflow-failure-watch.yml lists the workflow by its name.
5. PAGES SERVES A STALE COPY. Pinned: pages.yml redeploys on the workflow's completion, from main's tip.
6. A COMMONS FILE WAITS FOR THE NEXT MERGE (COBIx's seven-PR note, item 1, 2026-12-06). Pinned: a daily cron, every
   day; a run when the Daily CPL Dashboard, MID outcomes compare and CER procedures complete on main; every builder
   in rebuild(), in order (the Subjects pair, the Exhibits group, the data, the hunt rows, the Commons status, the
   Priority List), with the receipts they read; an Exhibits failure puts the whole group back and the data still
   lands, run here in scratch repos; the Commons status is rebuilt with --out and --if-changed, so the history is
   never committed and a quiet tree commits nothing. No loop: none of the listened-to workflows listens to this one.
7. THE SIGN-IN COUNT IS TYPED IN. Pinned: commons_front.js reads the curriculum systems behind a sign-in from
   commons_data.json's cor_needed blocked group (access "sign_in"), run here on a fixture, and no line says the
   count is written by hand.
8. THE SUNDAY CENSUS IS LATE OR DROPPED. Pinned: course-outline-census.yml keeps its Sunday cron, adds Monday and
   Tuesday catch-ups, and its gate stands a scheduled run down when a full census on main succeeded or is running
   since Sunday 00:00 UTC; the gate's script runs here with a stand-in gh.

Run from repo root: python3 tests/commons_data_main_built_test.py
"""
import json
import os
import re
import shlex
import shutil
import subprocess
import sys
import tempfile

import yaml

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WF = os.path.join(REPO, ".github", "workflows")
JOB = os.path.join(WF, "commons-data-main.yml")
PATHS = ["kb/status/commons_data.json", "kb/status/commons_data_programs"]
# The fix merges no main (Sam, 2026-12-03, 5:30 AM PT): it restores the copy main had at the branch point.
FIX = ('git reset -q "$(git merge-base origin/main HEAD)" -- kb/status/commons_data.json kb/status/commons_data_programs'
       ' kb/status/priority_items.json kb/status/collect_hunts.json')
BUILD = "python3 kb/_build_commons_data_status.py --quiet"

results = []


def check(name, cond, detail=None):
    results.append((name, bool(cond), detail))


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def git(cwd, *args, check_rc=True):
    out = subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True)
    if check_rc and out.returncode != 0:
        raise RuntimeError("git %s: %s" % (" ".join(args), out.stderr))
    return out.stdout.strip()


def ident(cwd):
    git(cwd, "config", "user.name", "t")
    git(cwd, "config", "user.email", "t@example.invalid")
    git(cwd, "config", "commit.gpgsign", "false")


def write(root, rel, body):
    p = os.path.join(root, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        f.write(body)


# ── 1. The main job: triggers, group, paths, no force ───────────────────────
check("commons-data-main.yml exists", os.path.exists(JOB))
doc = yaml.safe_load(read(JOB)) if os.path.exists(JOB) else {}
text = read(JOB) if os.path.exists(JOB) else ""
check("its name is \"Commons data on main\"", doc.get("name") == "Commons data on main", doc.get("name"))
on = doc.get("on", doc.get(True)) or {}
check("runs on a push to main and on no other branch, with no path filter",
      isinstance(on.get("push"), dict) and on["push"].get("branches") == ["main"] and set(on["push"]) == {"branches"},
      on.get("push"))
check("never runs on a pull request or a merge group",
      not any(k in on for k in ("pull_request", "pull_request_target", "merge_group")), list(on))
crons = [str(c.get("cron", "")) for c in (on.get("schedule") or [])]
check("runs once a day, every day, weekends too (COBIx, item 1)",
      len(crons) == 1 and len(crons[0].split()) == 5 and crons[0].split()[2:] == ["*", "*", "*"], crons)
wr = on.get("workflow_run") or {}
check("can be dispatched, and runs again when a census, the dashboard, MID outcomes compare or the CER procedures "
      "completes on main",
      "workflow_dispatch" in on and set(wr.get("workflows") or []) >= {
          "Harvest gap census", "Daily CPL Dashboard", "MID outcomes compare (read-only)", "CER procedures"}
      and wr.get("types") == ["completed"] and wr.get("branches") == ["main"], wr)
# The names it listens to are real workflow names, and none of them listens to this one (no loop).
names = {}
for f in sorted(os.listdir(WF)):
    if f.endswith((".yml", ".yaml")):
        y = yaml.safe_load(read(os.path.join(WF, f))) or {}
        names[y.get("name")] = y
missing = [n for n in wr.get("workflows") or [] if n not in names]
check("every workflow it listens to exists under that name", not missing, missing)
loops = [n for n in wr.get("workflows") or [] if n in names and "Commons data on main" in
         (((names[n].get("on", names[n].get(True)) or {}).get("workflow_run") or {}).get("workflows") or [])]
check("no workflow it listens to listens to it (no loop)", not loops, loops)
conc = doc.get("concurrency") or {}
check("holds its own concurrency group, runs queue (cancel-in-progress false)",
      conc.get("group") == "commons-data-main" and conc.get("cancel-in-progress") is False, conc)
jobs = doc.get("jobs") or {}
job = next(iter(jobs.values()), {}) if len(jobs) == 1 else {}
cond = str(job.get("if", ""))
check("one job, on main only (a census run on another branch starts nothing)",
      len(jobs) == 1 and "github.ref == 'refs/heads/main'" in cond
      and "github.event.workflow_run.head_branch == 'main'" in cond, cond)
check("it may write contents and start and read runs (the gap census on a dispatch, S819), nothing more",
      job.get("permissions") == {"contents": "write", "actions": "write"}, job.get("permissions"))
# S819 (Sam, 2026-12-16: "Rerun the gap census after the load and wire it into Refresh everything"): the Commons
# Refresh dispatches this workflow, so a dispatch runs the gap census first, waits, and takes main as it left it.
_cf = next((s for s in (job.get("steps") or []) if "gap census first" in str(s.get("name", ""))), {})
_cfr = str(_cf.get("run", ""))
_names = [str(s.get("name", "")) for s in (job.get("steps") or [])]
check("a dispatch, and only a dispatch, starts the gap census on main first (a census's completion starts no census)",
      _cf.get("if") == "github.event_name == 'workflow_dispatch'"
      and "gh workflow run harvest-gap-census.yml" in _cfr and "--ref main" in _cfr
      and sum(str(s.get("run", "")).count("gh workflow run") for s in (job.get("steps") or [])) == 1, _cf.get("if"))
check("it starts no second census while one is going, waits for it, then takes main as the census left it",
      _cfr.find('if [ "$(census_runs)" = "0" ]; then') >= 0
      and _cfr.find('if [ "$(census_runs)" = "0" ]; then') < _cfr.find("gh workflow run harvest-gap-census.yml")
      and _cfr.find("sleep 15") > _cfr.find("gh workflow run harvest-gap-census.yml")
      and _cfr.rstrip().endswith("git reset -q --hard origin/main"))
check("the census step fails soft (no set -e; each failure warns) and holds no secret",
      "set -uo pipefail" in _cfr and "set -e" not in _cfr and _cfr.count("::warning") == 3
      and "secrets." not in str(_cf))
check("it runs before any step stages a file, so its reset drops nothing",
      _cf and all("git add" not in str(s.get("run", "")) for s in (job.get("steps") or [])[:_names.index(_cf.get("name"))]))
check("the job's time covers the wait for the census (25 minutes) and the rebuild",
      job.get("timeout-minutes", 0) >= 45 and "seq 1 100" in _cfr, job.get("timeout-minutes"))
steps = job.get("steps") or []
co = next((s for s in steps if str(s.get("uses", "")).startswith("actions/checkout")), {})
w = co.get("with") or {}
check("checks out main's newest tree without kb/receipts/ (the builder never reads them)",
      w.get("ref") == "main" and "!/kb/receipts/*" in str(w.get("sparse-checkout", "")), w)
commit = next((s for s in steps if "git push" in str(s.get("run", ""))), {})
script = str(commit.get("run", ""))
check("never forces main (Rule 5): no --force, -f, +HEAD or --mirror in any push",
      script and not re.search(r"git push[^\n]*(--force|\s-f\b|\s\+HEAD|--mirror)", text))
check("never rebases: a lost push resets to the new main and rebuilds there",
      "pull --rebase" not in text and "git rebase" not in text and "git reset -q --hard origin/main" in script
      and script.find("git reset -q --hard origin/main") < script.rfind("rebuild"))
check("pushes HEAD to main in a five-attempt loop", "for i in 1 2 3 4 5; do" in script
      and "git push origin HEAD:main && exit 0" in script)
EXHIBIT_FILES = ["kb/exhibits_review.json", "kb/exhibits_review_courses.json", "kb/exhibits_review_subjects.json",
                 "kb/exhibits_adoption.json", "kb/it_ai_credential_catalog.json",
                 "kb/reference/issuer_review_groups.json", "kb/exhibit_cert_links.json",
                 "kb/exhibit_side_by_side.json", "kb/side_by_side.json"]
# The Exhibits add is written out path by path so tests/pages_allowlist.test.js can check each is decided.
adds = re.findall(r"git add[^\n]*", script)  # "git add $staged" re-stages only what the rebuild staged (the names scrub, S809)
check("stages the Commons files the cards read, and nothing else",
      sorted(adds) == sorted(["git add -A kb/status/commons_data_programs", "git add kb/status/collect_hunts.json",
                              "git add kb/status/commons_data.json", "git add kb/status/priority_items.json",
                              "git add kb/status/local_subject_titles.json", "git add kb/status/held_subject_codes.json",
                              "git add " + " ".join(EXHIBIT_FILES), "git add kb/status/commons.json", "git add $staged",
                              # S881: the Agency Issuers list, and what it leaves out.
                              "git add kb/status/canonical_lists_registry.json kb/status/agency_issuers_left_off.json",
                              "git add kb/reference/rulings_waiting.json", "git add kb/coci_minted_courses.json",
                              "git add kb/reference/outline_reads_on_branches.json",
                              # S819: the course card scores, the seed re-check's verdicts and the audit they feed.
                              "git add kb/ccr_seed_recheck_dryrun/verdicts.json kb/row_audit/latest.json",
                              # D11 (Sam, 2026-12-16): the CR card's pair-match counts, from the load's artifact.
                              "git add kb/status/cr_pair_match.json"]), adds)
# D11 (Sam, 2026-12-16, "d11 yes"): the CR card reads the pair-match counts the MAP Custom Report load writes. That job
# holds the service key and commits nothing, so it uploads the counts in apply mode only and this job takes the newest
# artifact inside rebuild() (a retry after a reset takes it again), checks it is counts, and never fails for it.
_pm = script[script.find("pair_match() {"):script.find("rebuild() {")]
check("D11: the pair-match fetch runs first inside rebuild(), takes the newest successful load's artifact on main, "
      "checks matched = exact + typographic and that the buckets add up to map_pairs, and keeps main's copy with a notice when there is none",
      "pair_match() {" in script and re.search(r"rebuild\(\) \{\n\s*pair_match\n", script)
      and "--workflow map-custom-report-load.yml --branch main --status success" in _pm
      and "gh run download" in _pm and "-n cr-pair-match" in _pm
      and 'd["matched"] == d["exact"] + d["typographic"]' in _pm
      and 'd["matched"] + d["differs"] + d["ace_missing"] == d["map_pairs"]' in _pm
      and "::notice" in _pm and "exit 1" not in _pm and "::error" not in _pm, _pm[:200])
check("D11: the job runs again when the MAP Custom Report load completes on main",
      "MAP Custom Report load (staging)" in (wr.get("workflows") or []), wr.get("workflows"))
_load = names.get("MAP Custom Report load (staging)") or {}
_lsteps = next(iter((_load.get("jobs") or {}).values()), {}).get("steps") or []
_up = next((s for s in _lsteps if "upload-artifact" in str(s.get("uses", ""))), {})
_upi = _lsteps.index(_up) if _up in _lsteps else -1
_rm = next((i for i, s in enumerate(_lsteps) if "Remove the raw pull" in str(s.get("name", ""))), -1)
check("D11: the load uploads only the pair-match file, as cr-pair-match, in apply mode, after the raw pull is removed",
      (_up.get("with") or {}).get("name") == "cr-pair-match"
      and str((_up.get("with") or {}).get("path", "")).endswith("/cr_pair_match.json")
      and "'apply'" in str(_up.get("if", "")) and "success()" in str(_up.get("if", ""))
      and 0 <= _rm < _upi, _up)
# COBIx on #4816 (S811): the card-description fill runs inside rebuild(), so a push retry that resets to main fills
# the cards again rather than dropping a fill staged once before the loop.
rb = script.find("rebuild() {")
check("the card-description fill runs inside rebuild(), so a retry after a reset carries it (S811)",
      rb >= 0 and rb < script.find("kb/_card_descriptions.py --apply") < script.find("git push origin HEAD:main"),
      script[rb:rb + 200] if rb >= 0 else "no rebuild()")
ex = re.search(r'EXHIBITS="([^"]*)"', script)
check("the Exhibits group stages its review files, the credential catalog, the cert links and the side by side",
      ex is not None and ex.group(1).split() == EXHIBIT_FILES, ex and ex.group(1))
seg = script[script.find("public_pages_no_names_test.py --scrub"):script.find("git diff --cached --quiet")]
check("the names scrub runs on the rebuilt status files after the last builder and before the commit, and never stops the job (S809)",
      script.find("node scripts/build_priority_items.js") < script.find("python3 tests/public_pages_no_names_test.py --scrub $staged")
      < script.find("git diff --cached --quiet") and "exit 1" not in seg and "git add $staged" in seg and "git diff --cached --name-only -- 'kb/status/*.json'" in script, seg)
order = ["python3 scripts/close_job_rulings.py", "python3 kb/_build_local_subject_titles.py --if-changed", "python3 kb/_held_subject_codes.py --if-changed",
         "if exhibits; then",
         "if python3 kb/_build_agency_issuers.py; then",  # S881: it reads the catalog the group just built
         # S819 (the rulings of Dec 15 and 16, 2026): a Refresh rescoring the course cards. The verdicts, then the
         # audit, before the Commons status that reads it; tests/seed_recheck_verdicts_kept_test.py runs the step.
         "python3 kb/_ccr_seed_recheck_dryrun.py --verdicts", "python3 kb/_row_audit.py --latest-only --if-changed",
         "python3 kb/_build_commons_data_status.py --quiet", "python3 kb/_collect_hunts.py ||",
         "python3 kb/_build_commons_status.py --out kb/status/commons.json --if-changed --quiet",
         "node scripts/build_priority_items.js"]
rb = script[script.find("rebuild() {"):]
at = [rb.find(x) for x in order]
check("rebuild() runs every builder, in order: the job-ruling closer (S778, #4309), the Subjects pair, the Exhibits group, the Agency Issuers list, the data, the hunt rows, the "
      "Commons status, the Priority List", all(i >= 0 for i in at) and at == sorted(at), list(zip(order, at)))
exf = script[script.find("exhibits() {"):script.find("rebuild() {")]
group = ["python3 kb/_build_exhibits_review.py --live --quiet", "python3 kb/_build_it_ai_credential_catalog.py",
         "python3 kb/_build_exhibit_cert_links.py", "python3 kb/_build_side_by_side.py"]
gat = [exf.find(x) for x in group]
check("the Exhibits group: the review queue (--live, exit 3 allowed), the catalog, the cert links, then the side by "
      "side that reads them", all(i >= 0 for i in gat) and gat == sorted(gat) and '[ "$rc" = 3 ]' in exf, gat)
check("an Exhibits failure puts the whole group back as main holds it", "git checkout -- $EXHIBITS" in script)
check("the Commons status is built with --out (the history stays as committed) and --if-changed",
      "--out kb/status/commons.json --if-changed" in script and "commons_history" not in " ".join(adds))
check("the MAP dashboard scrape is never run or dispatched here",
      not re.search(r"scrape|gh workflow run|excel_to_dashboard|bash scripts/daily_build\.sh|scrape_",
                    "\n".join(ln for ln in script.splitlines() if not ln.lstrip().startswith("#"))), None)
check("builds the Collect hunt rows after the data and before the Priority List reads them (Sam, 2026-12-03)",
      script.find("python3 kb/_build_commons_data_status.py --quiet") < script.find("python3 kb/_collect_hunts.py ||")
      < script.find("node scripts/build_priority_items.js")
      and "python3 kb/_collect_hunts.py --check" in script)
sparse = [ln.strip() for ln in str(w.get("sparse-checkout", "")).splitlines() if ln.strip()]
check("takes the receipts its builders read, and no other receipt: the course-outcome loads (hunt rows), the "
      "credit-recommendation decisions (Commons status) and the two re-codes (the Subjects builders)",
      sorted(x for x in sparse if x.startswith("/kb/receipts/")) == sorted([
          "/kb/receipts/course_outcomes_*.json", "/kb/receipts/cr_reference_decisions_*.json",
          "/kb/receipts/minted_codes_s749.json", "/kb/receipts/csr_subjects_audit_s776.json"]), sparse)
_sd = read(os.path.join(REPO, "kb", "subject_decisions.py"))
check("the re-code receipts it takes are the ones kb/subject_decisions.py reads",
      '"minted_codes_s749.json"' in _sd and '"csr_subjects_audit_s776.json"' in _sd)
check("writes the Priority List from the page's code after the data, with Node set up first (COBIx, 2026-12-02)",
      "node scripts/build_priority_items.js" in script
      and script.find("node scripts/build_priority_items.js") > script.find("python3 kb/_build_commons_data_status.py --quiet")
      and any(str(s.get("uses", "")).startswith("actions/setup-node") for s in steps)
      and any("npm install" in str(s.get("run", "")) for s in steps))
check("asks the builder's --check first (written_at aside), so a quiet merge commits nothing",
      "python3 kb/_build_commons_data_status.py --check --quiet" in script and "git diff --cached --quiet" in script)
check("commits as github-actions[bot] with the run in the message",
      'user.name "github-actions[bot]"' in script and "Commons data rebuilt on main (run ${{ github.run_id }})" in script)
check("holds while a census, a dashboard or a CER procedures run on main is building these files",
      "for wf in harvest-gap-census.yml daily-dashboard.yml cer-procedures.yml; do" in script
      and '--workflow "$wf" --branch main' in script and "census_busy" in script)

STUB = r'''import json, pathlib, sys, time
r = pathlib.Path(__file__).resolve().parents[1]
src = {p.stem: p.read_text() for p in sorted((r / "src").glob("*.txt"))}
d = {"written_at": str(time.time_ns()), "colleges": sorted(src)}
side = {k + ".json": json.dumps({"college": k, "body": v}, sort_keys=True) + "\n" for k, v in src.items()}
out = r / "kb" / "status" / "commons_data.json"
pdir = r / "kb" / "status" / "commons_data_programs"
if "--check" in sys.argv:
    old = json.loads(out.read_text()) if out.exists() else {}
    old.pop("written_at", None)
    same = old == {k: v for k, v in d.items() if k != "written_at"}
    have = sorted(p.name for p in pdir.glob("*.json")) if pdir.is_dir() else []
    stale = [f for f in have if f not in side] + [n for n, v in side.items()
             if not (pdir / n).exists() or (pdir / n).read_text() != v]
    sys.exit(0 if same and not stale else 1)
pdir.mkdir(parents=True, exist_ok=True)
for p in pdir.glob("*.json"):
    if p.name not in side:
        p.unlink()
for n, v in side.items():
    (pdir / n).write_text(v)
out.write_text(json.dumps(d, sort_keys=True) + "\n")
# The real builder also stamps the history file; the job must never commit it.
(r / "kb" / "status" / "commons_history.json").write_text(json.dumps({"stamped": d["written_at"]}) + "\n")
'''


# A stand-in for kb/_collect_hunts.py: the hunt rows follow the Commons data they are built from.
HUNTS = r'''import json, pathlib, sys
r = pathlib.Path(__file__).resolve().parents[1]
d = json.loads((r / "kb" / "status" / "commons_data.json").read_text())
text = json.dumps({"rows": d["colleges"]}, sort_keys=True) + "\n"
out = r / "kb" / "status" / "collect_hunts.json"
if "--check" in sys.argv:
    sys.exit(0 if out.exists() and out.read_text() == text else 1)
out.write_text(text)
'''


# Stand-ins for the other Commons builders. A "src" builder's files follow the merged tree, so a merge moves them; a
# fixed one writes the same bytes each run. FAIL names an environment variable that makes the stand-in fail once its files
# are written, so a job that leaves them in the tree is caught.
def stand_in(outs, src=False, fail=None):
    return r'''import json, os, pathlib, sys
r = pathlib.Path(__file__).resolve().parents[1]
body = json.dumps({"src": sorted(p.stem for p in (r / "src").glob("*.txt"))} if %r else {"fixed": 1}, sort_keys=True) + "\n"
for rel in %r:
    p = r / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    if not p.exists() or p.read_text() != body:
        p.write_text(body)
if %r and os.environ.get(%r):
    sys.exit(1)
''' % (src, outs, fail, fail)


# A stand-in for kb/_build_commons_status.py: the status follows the Commons data; --out writes no history, and
# --if-changed leaves a file whose only change would be written_at.
STATUS = r'''import json, pathlib, sys, time
r = pathlib.Path(__file__).resolve().parents[1]
a = sys.argv
out = pathlib.Path(a[a.index("--out") + 1]) if "--out" in a else r / "kb" / "status" / "commons.json"
d = json.loads((r / "kb" / "status" / "commons_data.json").read_text())
data = {"rows": d["colleges"], "written_at": str(time.time_ns())}
old = json.loads(out.read_text()) if out.exists() else None
if not ("--if-changed" in a and old is not None and {k: v for k, v in old.items() if k != "written_at"} == {"rows": d["colleges"]}):
    out.write_text(json.dumps(data, sort_keys=True) + "\n")
if "--out" not in a:
    (r / "kb" / "status" / "commons_history.json").write_text(json.dumps({"stamped": data["written_at"]}) + "\n")
'''

STAND_INS = {
    "kb/_build_local_subject_titles.py": stand_in(["kb/status/local_subject_titles.json"], src=True),
    "kb/_held_subject_codes.py": stand_in(["kb/status/held_subject_codes.json"]),
    "kb/_build_exhibits_review.py": stand_in(["kb/exhibits_review.json", "kb/exhibits_review_courses.json",
                                              "kb/exhibits_review_subjects.json", "kb/exhibits_adoption.json"], src=True),
    "kb/_build_it_ai_credential_catalog.py": stand_in(["kb/it_ai_credential_catalog.json",
                                                       "kb/reference/issuer_review_groups.json"]),
    "kb/_build_exhibit_cert_links.py": stand_in(["kb/exhibit_cert_links.json"]),
    "kb/_build_side_by_side.py": stand_in(["kb/exhibit_side_by_side.json", "kb/side_by_side.json"], fail="SBS_FAIL"),
    "kb/_build_agency_issuers.py": stand_in(["kb/status/canonical_lists_registry.json", "kb/status/agency_issuers_left_off.json"],
                                            src=True, fail="ISSUERS_FAIL"),
    "kb/_build_commons_status.py": STATUS,
}
SEED_ORDER = ["kb/_build_local_subject_titles.py", "kb/_held_subject_codes.py", "kb/_build_exhibits_review.py",
              "kb/_build_it_ai_credential_catalog.py", "kb/_build_exhibit_cert_links.py", "kb/_build_side_by_side.py",
              "kb/_build_agency_issuers.py"]


def scratch():
    d = tempfile.mkdtemp(prefix="commons_data_job_")
    remote = os.path.join(d, "remote.git")
    git(d, "init", "-q", "--bare", "-b", "main", remote)
    seed = os.path.join(d, "seed")
    git(d, "clone", "-q", remote, seed)
    ident(seed)
    write(seed, "kb/_build_commons_data_status.py", STUB)
    write(seed, "kb/_collect_hunts.py", HUNTS)
    for rel, body in STAND_INS.items():
        write(seed, rel, body)
    # The real names check (S809): the job runs it on the rebuilt status files before its commit.
    write(seed, "tests/public_pages_no_names_test.py", open(os.path.join(REPO, "tests/public_pages_no_names_test.py"), encoding="utf-8").read())
    write(seed, "src/a.txt", "a1\n")
    for rel in SEED_ORDER:
        subprocess.run([sys.executable, rel], cwd=seed, check=True)
    subprocess.run([sys.executable, "kb/_build_commons_data_status.py"], cwd=seed, check=True)
    subprocess.run([sys.executable, "kb/_collect_hunts.py"], cwd=seed, check=True)
    subprocess.run([sys.executable, "kb/_build_commons_status.py", "--out", "kb/status/commons.json"], cwd=seed,
                   check=True)
    subprocess.run([sys.executable, "-c", PRIORITY], cwd=seed, check=True)
    git(seed, "add", "-A")
    git(seed, "commit", "-qm", "seed")
    git(seed, "push", "-q", "origin", "HEAD:main")
    clones = []
    for name in ("runner", "other"):
        c = os.path.join(d, name)
        git(d, "clone", "-q", remote, c)
        ident(c)
        clones.append(c)
    return d, remote, clones[0], clones[1]


def land(clone, files, msg):
    git(clone, "pull", "-q", "--rebase", "origin", "main")
    for rel, body in files.items():
        write(clone, rel, body)
    git(clone, "add", "-A")
    git(clone, "commit", "-qm", msg)
    git(clone, "push", "-q", "origin", "HEAD:main")


# A stand-in for scripts/build_priority_items.js: the Priority List follows the Commons data it is built from.
PRIORITY = r'''import json, pathlib
r = pathlib.Path(".")
d = json.loads((r / "kb" / "status" / "commons_data.json").read_text())
(r / "kb" / "status" / "priority_items.json").write_text(json.dumps({"items": d["colleges"]}, sort_keys=True) + "\n")
'''


def run_step(runner, busy=0, **env_extra):
    body = script.replace("${{ github.run_id }}", "1")
    sh = "sleep() { :; }\npython3() { %s \"$@\"; }\nnode() { %s -c %s; }\ngh() { echo %d; }\n%s" % (
        sys.executable, sys.executable, shlex.quote(PRIORITY), busy, body)
    env = dict(os.environ, GITHUB_REPOSITORY="example/repo", **env_extra)
    return subprocess.run(["bash", "-c", sh], cwd=runner, capture_output=True, text=True, env=env)


def main_json(remote, rel="kb/status/commons_data.json"):
    out = subprocess.run(["git", "--git-dir", remote, "show", "main:" + rel], capture_output=True, text=True)
    return json.loads(out.stdout) if out.returncode == 0 else None


def main_has(remote, rel):
    return subprocess.run(["git", "--git-dir", remote, "cat-file", "-e", "main:" + rel],
                          capture_output=True).returncode == 0


def count(remote):
    return int(git(remote, "rev-list", "--count", "main"))


def last_files(remote):
    return sorted(git(remote, "show", "--name-only", "--format=", "main").splitlines())


if shutil.which("git") and script:
    # (a) the tree already matches: no commit, green
    d, remote, runner, _ = scratch()
    before = count(remote)
    r = run_step(runner)
    check("job (a): current Commons data commits nothing and ends green",
          r.returncode == 0 and count(remote) == before, r.stdout[-300:] + r.stderr[-300:])
    shutil.rmtree(d)

    # (b) a merge moved the tree: one commit holding the two paths and nothing else the builder wrote
    d, remote, runner, other = scratch()
    land(other, {"src/b.txt": "b1\n"}, "a merge")
    git(runner, "pull", "-q", "origin", "main")
    before = count(remote)
    r = run_step(runner)
    check("job (b): a moved tree pushes one commit with every Commons file it moved, and only those",
          r.returncode == 0 and count(remote) == before + 1
          and (main_json(remote) or {}).get("colleges") == ["a", "b"]
          and last_files(remote) == ["kb/exhibits_adoption.json", "kb/exhibits_review.json",
                                     "kb/exhibits_review_courses.json", "kb/exhibits_review_subjects.json",
                                     "kb/status/agency_issuers_left_off.json",
                                     "kb/status/canonical_lists_registry.json",
                                     "kb/status/collect_hunts.json", "kb/status/commons.json",
                                     "kb/status/commons_data.json", "kb/status/commons_data_programs/b.json",
                                     "kb/status/local_subject_titles.json", "kb/status/priority_items.json"]
          and (main_json(remote, "kb/status/commons.json") or {}).get("rows") == ["a", "b"]
          and (main_json(remote, "kb/status/local_subject_titles.json") or {}).get("src") == ["a", "b"]
          and (main_json(remote, "kb/status/collect_hunts.json") or {}).get("rows") == ["a", "b"]
          and (main_json(remote, "kb/status/priority_items.json") or {}).get("items") == ["a", "b"],
          (last_files(remote), r.stdout[-300:] + r.stderr[-300:]))
    shutil.rmtree(d)

    # (c) another merge lands between the build and the push: reset onto it, rebuild from its tree, push
    d, remote, runner, other = scratch()
    land(other, {"src/b.txt": "b1\n"}, "first merge")
    git(runner, "pull", "-q", "origin", "main")
    land(other, {"src/c.txt": "c1\n"}, "second merge, before the push")
    r = run_step(runner)
    check("job (c): a writer who lands first is reset onto, and the data matches the tree it lands on",
          r.returncode == 0 and (main_json(remote) or {}).get("colleges") == ["a", "b", "c"]
          and main_has(remote, "src/c.txt") and main_has(remote, "kb/status/commons_data_programs/c.json"),
          r.stdout[-400:] + r.stderr[-400:])
    shutil.rmtree(d)

    # (d) another writer committed the files too: main taken as it stands and rebuilt over, its sidecar gone
    d, remote, runner, other = scratch()
    land(other, {"src/b.txt": "b1\n"}, "a merge")
    git(runner, "pull", "-q", "origin", "main")
    land(other, {"src/c.txt": "c1\n", "kb/status/commons_data.json": '{"colleges": ["hand"]}\n',
                 "kb/status/commons_data_programs/zz.json": "{}\n"}, "a PR that still committed the data")
    r = run_step(runner)
    check("job (d): a commit of the data by another writer is rebuilt over from main's tree, never kept or forced",
          r.returncode == 0 and (main_json(remote) or {}).get("colleges") == ["a", "b", "c"]
          and not main_has(remote, "kb/status/commons_data_programs/zz.json"), r.stdout[-400:] + r.stderr[-400:])
    shutil.rmtree(d)

    # (f) the Exhibits group fails: every one of its files stays as main holds it, and the Commons data still lands
    d, remote, runner, other = scratch()
    land(other, {"src/b.txt": "b1\n"}, "a merge")
    git(runner, "pull", "-q", "origin", "main")
    r = run_step(runner, SBS_FAIL="1")
    check("job (f): an Exhibits failure warns, keeps the whole group as main holds it, and still lands the data",
          r.returncode == 0 and "::warning title=Exhibits files not rebuilt" in r.stdout
          and (main_json(remote) or {}).get("colleges") == ["a", "b"]
          and (main_json(remote, "kb/exhibits_review.json") or {}).get("src") == ["a"]
          and "kb/exhibits_review.json" not in last_files(remote), (last_files(remote), r.stdout[-400:]))
    shutil.rmtree(d)

    # (g) the Agency Issuers list fails (S881): main keeps the list it holds, and the Commons data still lands
    d, remote, runner, other = scratch()
    land(other, {"src/b.txt": "b1\n"}, "a merge")
    git(runner, "pull", "-q", "origin", "main")
    r = run_step(runner, ISSUERS_FAIL="1")
    check("job (g): an Agency Issuers failure warns, keeps the list as main holds it, and still lands the data",
          r.returncode == 0 and "::warning title=Agency Issuers not rebuilt" in r.stdout
          and (main_json(remote) or {}).get("colleges") == ["a", "b"]
          and (main_json(remote, "kb/status/canonical_lists_registry.json") or {}).get("src") == ["a"]
          and (main_json(remote, "kb/status/agency_issuers_left_off.json") or {}).get("src") == ["a"]
          and "kb/exhibits_review.json" in last_files(remote)
          and not {"kb/status/canonical_lists_registry.json", "kb/status/agency_issuers_left_off.json"} & set(last_files(remote))
          and not git(runner, "status", "--porcelain", "--", "kb/status/canonical_lists_registry.json", "kb/status/agency_issuers_left_off.json"),
          (last_files(remote), r.stdout[-400:]))
    shutil.rmtree(d)

    # (e) a census run on main is filing: the job leaves the files to it
    d, remote, runner, other = scratch()
    land(other, {"src/b.txt": "b1\n"}, "a merge")
    git(runner, "pull", "-q", "origin", "main")
    before = count(remote)
    r = run_step(runner, busy=1)
    check("job (e): while a census run on main is filing, nothing is committed and the run ends green",
          r.returncode == 0 and count(remote) == before and "::notice::" in r.stdout, r.stdout[-300:] + r.stderr[-300:])
    shutil.rmtree(d)
else:
    check("git is on PATH and the commit step was found", False)

# ── 2. A PR never commits it: check_generated.sh and the gate ───────────────
gen = read(os.path.join(REPO, "scripts", "check_generated.sh"))
lines = [ln for ln in gen.splitlines() if "_build_commons_data_status.py --check" in ln and not ln.lstrip().startswith("#")]
check("check_generated.sh checks the Commons data on a report line only, never srun or run",
      lines and all(ln.lstrip().startswith("report ") for ln in lines), lines)
rep = gen[gen.find('report "status: commons_data.json"'):][:400]
check("its notice says the main job rebuilds it and not to commit it",
      "notice only: the main job rebuilds it after each merge; do not commit it" in rep, rep[:200])
fn = re.search(r"^commons_data_left_to_main\(\) \{\n(.*?)^\}", gen, re.M | re.S)
call = gen.find('run "Commons data left to main" "commons_data_left_to_main"')
first_srun = gen.find("\nsrun ")
check("the guard runs as a failing check, before any background check starts",
      fn is not None and call != -1 and first_srun != -1 and call < first_srun)
check("the guard compares the index with the merge base of origin/main, and names the fix",
      fn is not None and 'git merge-base origin/main HEAD' in fn.group(0)
      and 'git diff --cached --name-only "$mb" -- kb/status/commons_data.json kb/status/commons_data_programs'
      in fn.group(0) and FIX in fn.group(0))
check("the guard covers the Collect hunt rows too (Sam, 2026-12-03, 5:23 AM PT)",
      fn is not None and "kb/status/collect_hunts.json)" in fn.group(0))


def guard(cwd):
    sh = "%s\ncommons_data_left_to_main" % fn.group(0)
    return subprocess.run(["bash", "-c", sh], cwd=cwd, capture_output=True, text=True)


if fn and shutil.which("git"):
    d = tempfile.mkdtemp(prefix="commons_data_guard_")
    remote = os.path.join(d, "remote.git")
    git(d, "init", "-q", "--bare", "-b", "main", remote)
    dev = os.path.join(d, "dev")
    git(d, "clone", "-q", remote, dev)
    ident(dev)
    write(dev, "kb/status/commons_data.json", '{"v": 1}\n')
    write(dev, "kb/status/commons_data_programs/a.json", "{}\n")
    write(dev, "src/a.txt", "a\n")
    git(dev, "add", "-A")
    git(dev, "commit", "-qm", "seed")
    git(dev, "push", "-q", "origin", "HEAD:main")
    git(dev, "fetch", "-q", "origin")

    git(dev, "checkout", "-qb", "clean", "origin/main")
    write(dev, "src/b.txt", "b\n")
    git(dev, "add", "-A")
    git(dev, "commit", "-qm", "a load with no Commons data")
    r = guard(dev)
    check("guard: a branch that leaves the Commons data alone passes", r.returncode == 0, r.stdout + r.stderr)

    git(dev, "checkout", "-qb", "dirty", "origin/main")
    write(dev, "kb/status/commons_data.json", '{"v": 2}\n')
    write(dev, "kb/status/commons_data_programs/zz.json", "{}\n")
    git(dev, "add", "-A")
    git(dev, "commit", "-qm", "a load that rebuilt the Commons data")
    r = guard(dev)
    check("guard: a branch commit that changes the Commons data fails and names the fix",
          r.returncode == 1 and FIX in r.stdout and "2 Commons data file(s)" in r.stdout, r.stdout + r.stderr)

    git(dev, "checkout", "-qb", "staged", "origin/main")
    write(dev, "kb/status/commons_data_programs/b.json", "{}\n")
    git(dev, "add", "-A")
    r = guard(dev)
    check("guard: a sidecar staged but not committed fails too", r.returncode == 1, r.stdout + r.stderr)
    git(dev, "reset", "-q", "--hard")
    git(dev, "clean", "-fdq")

    # The fix merges no main (Sam, 2026-12-03, 5:30 AM PT): main's job rebuilt the file after the branch committed its
    # own, and restoring the branch point's copy clears the branch without bringing main in.
    main2 = os.path.join(d, "main2")
    git(d, "clone", "-q", remote, main2)
    ident(main2)
    write(main2, "kb/status/commons_data.json", '{"v": 3}\n')
    git(main2, "add", "-A")
    git(main2, "commit", "-qm", "Commons data rebuilt on main (run 1)")
    git(main2, "push", "-q", "origin", "HEAD:main")
    git(dev, "checkout", "-q", "dirty")
    git(dev, "fetch", "-q", "origin", "main")
    before_mb = subprocess.run(["git", "merge-base", "origin/main", "HEAD"], cwd=dev, capture_output=True, text=True).stdout
    subprocess.run(["bash", "-c", FIX], cwd=dev, check=True, capture_output=True)
    git(dev, "commit", "-qm", "leave the Commons data to main", check_rc=False)
    r = guard(dev)
    shown = subprocess.run(["git", "show", "HEAD:kb/status/commons_data.json"], cwd=dev, capture_output=True, text=True)
    tracked = subprocess.run(["git", "ls-files", "kb/status/commons_data_programs"], cwd=dev, capture_output=True, text=True)
    after_mb = subprocess.run(["git", "merge-base", "origin/main", "HEAD"], cwd=dev, capture_output=True, text=True).stdout
    check("guard: the named fix clears the branch with no main merge and drops a branch-only sidecar, then passes",
          r.returncode == 0 and before_mb == after_mb and shown.stdout == '{"v": 1}\n'
          and "zz.json" not in tracked.stdout and "Merge" not in subprocess.run(
              ["git", "log", "-3", "--format=%s"], cwd=dev, capture_output=True, text=True).stdout,
          r.stdout + r.stderr)

    lone = os.path.join(d, "lone")
    git(d, "init", "-q", "-b", "main", lone)
    ident(lone)
    write(lone, "kb/status/commons_data.json", "{}\n")
    git(lone, "add", "-A")
    git(lone, "commit", "-qm", "no remote")
    r = guard(lone)
    check("guard: with no origin/main it passes (CI's gate covers the pull request)", r.returncode == 0,
          r.stdout + r.stderr)
    shutil.rmtree(d)

js = yaml.safe_load(read(os.path.join(WF, "js-tests.yml")))
jj = js.get("jobs") or {}
gate_steps = (jj.get("gate") or {}).get("steps") or []
gi = next((i for i, s in enumerate(gate_steps) if "commons_data" in str(s.get("run", ""))), None)
mi = next((i for i, s in enumerate(gate_steps) if s.get("id") == "mode"), None)
gstep = gate_steps[gi] if gi is not None else {}
check("the gate checks a pull request's paths after the step that lists them, in every mode",
      gi is not None and mi is not None and gi > mi and gstep.get("if") == "github.event_name == 'pull_request'"
      and "$RUNNER_TEMP/changed.txt" in str(gstep.get("run", "")) and FIX in str(gstep.get("run", "")), gstep)


def gate_run(paths):
    t = tempfile.mkdtemp(prefix="commons_data_gate_")
    with open(os.path.join(t, "changed.txt"), "w") as f:
        f.write("\n".join(paths) + "\n")
    r = subprocess.run(["bash", "-c", str(gstep.get("run", "false"))], capture_output=True, text=True,
                       env=dict(os.environ, RUNNER_TEMP=t))
    shutil.rmtree(t)
    return r.returncode


check("the gate fails a pull request that commits commons_data.json",
      gate_run(["kb/program_requirements_college/x/records/a.json", "kb/status/commons_data.json"]) == 1)
check("the gate fails a pull request that commits a sidecar", gate_run(["kb/status/commons_data_programs/x.json"]) == 1)
check("the gate fails a pull request that commits the Priority List", gate_run(["kb/status/priority_items.json"]) == 1)
check("the gate fails a pull request that commits the Collect hunt rows (Sam, 2026-12-03, 5:23 AM PT)",
      gate_run(["kb/status/collect_hunts.json"]) == 1)
check("the gate passes a pull request that changes the builder or a neighbor file but not the data",
      gate_run(["kb/_build_commons_data_status.py", "kb/status/commons.json", "kb/status/commons_history.json"]) == 0)


# ── 3. The PR checks build it before any test ───────────────────────────────
def build_index(steps_):
    return next((i for i, s in enumerate(steps_) if BUILD in str(s.get("run", "")) and not s.get("if")), None)


suite = (jj.get("suite") or {}).get("steps") or []
b = build_index(suite)
t = next((i for i, s in enumerate(suite) if "node tests/run.js" in str(s.get("run", ""))), None)
check("each suite shard builds the Commons data before tests/run.js", b is not None and t is not None and b < t, (b, t))
lints = (jj.get("lints") or {}).get("steps") or []
check("every lints shard builds it, then the hunt rows, as the fifth setup step, with no shard condition",
      len(lints) > 4 and str(lints[4].get("run", "")).strip().startswith(BUILD)
      and "python3 kb/_collect_hunts.py" in str(lints[4].get("run", "")) and "if" not in lints[4])
sb = build_index(suite)
check("each suite shard builds the hunt rows after the data, with the receipts they read",
      sb is not None and "python3 kb/_collect_hunts.py" in str(suite[sb].get("run", ""))
      and any("/kb/receipts/course_outcomes_*.json" in str((s.get("with") or {}).get("sparse-checkout", ""))
              for s in suite))
fast = (jj.get("fast") or {}).get("steps") or []
b = build_index(fast)
pick = next((i for i, s in enumerate(fast) if "scripts/ci_fast_select.py" in str(s.get("run", ""))), None)
check("the fast job builds it before it picks and runs any test", b is not None and pick is not None and b < pick,
      (b, pick))
check("the fast job hands the readers to the selection when the build moves the file",
      b is not None and "--check --quiet" in str(fast[b].get("run", ""))
      and "commons_data_moved.txt" in str(fast[b].get("run", ""))
      and pick is not None and "commons_data_moved.txt" in str(fast[pick].get("run", "")))
pushes = [s.get("name") for j in jj.values() for s in j.get("steps") or []
          if "git push" in str(s.get("run", "")) and "commons_data" in str(s.get("run", ""))]
check("no js-tests.yml step commits or pushes the Commons data", not pushes, pushes)
mine = [s for s in lints if "tests/commons_data_main_built_test.py" in str(s.get("run", ""))]
check("this test runs in the lints job on one named shard",
      len(mine) == 1 and re.fullmatch(r"matrix\.shard == \d", str(mine[0].get("if", ""))), mine)

# ── 7. The sign-in count is read from data ──────────────────────────────────
front = read(os.path.join(REPO, "commons_front.js"))
check("commons_front.js no longer types the sign-in count in",
      "written by hand" not in front and "CourseLeaf CIM behind sign-ins (Pasadena)" not in front
      and 'metric: "1 college (Pasadena' not in front)
# The old front page's Interconnectivity card read them too, and left with that page (CC step 8, 2026-12-26).
check("the signin job reads the census's sign-in rows (corCounts signin)",
      'r.access === "sign_in"' in front and "var SI = Cl.cor && Cl.cor.signin;" in front
      and "n: SI.length" in front)
cc = re.search(r"\n  function corCounts\(D\) \{.*?\n  \}\n", front, re.S)
sw = re.search(r"\n  function signinWords\(rows\) \{.*?\n  \}\n", front, re.S)
FIXTURE = {"cor_needed": {"groups": [{"id": "none_found", "count": 1, "colleges": []},
                                     {"id": "blocked", "count": 3, "courses": 9, "colleges": [
                                         {"college": "A College", "system": "CourseLeaf CIM", "access": "sign_in"},
                                         {"college": "B College", "system": "CurricUNET", "access": "refused"},
                                         {"college": "C College", "system": "CurrIQunet", "access": "sign_in"}]}]}}
if cc and sw and shutil.which("node"):
    js = cc.group(0) + sw.group(0) + "var c = corCounts(%s); console.log(JSON.stringify([c.signin.length, signinWords(c.signin)]));" % json.dumps(FIXTURE)
    o = subprocess.run(["node", "-e", js], capture_output=True, text=True)
    got = json.loads(o.stdout) if o.returncode == 0 and o.stdout.strip() else None
    check("on a fixture, the sign-in rows are the blocked group's sign_in rows, in the census's order",
          got == [2, "A College, CourseLeaf CIM; C College, CurrIQunet"], (got, o.stderr[-300:]))
else:
    check("corCounts and signinWords were found, and node is on PATH", False)

# ── 8. The weekly census catches up ──────────────────────────────────────────
census = yaml.safe_load(read(os.path.join(WF, "course-outline-census.yml")))
con = census.get("on", census.get(True)) or {}
ccrons = [str(c.get("cron", "")) for c in (con.get("schedule") or [])]
check("the census keeps its Sunday cron and adds Monday and Tuesday catch-ups",
      "13 10 * * 0" in ccrons and any(c.split()[4] in ("1,2", "1-2") for c in ccrons if c != "13 10 * * 0"), ccrons)
gate = (census.get("jobs") or {}).get("gate") or {}
gscript = str(next((s_.get("run") for s_ in gate.get("steps") or [] if s_.get("id") == "diff"), ""))
check("its gate may read runs and passes the token to gh",
      (gate.get("permissions") or {}).get("actions") == "read"
      and "github.token" in str(next((s_.get("env") for s_ in gate.get("steps") or [] if s_.get("id") == "diff"), "")))


def gate_run(event, gh_out):
    body = gscript.replace("${{ github.event_name }}", event).replace("${{ github.run_id }}", "7")
    out = tempfile.mkstemp(prefix="census_gate_")[1]
    sh = "gh() { echo %s; }\ngit() { return 1; }\n%s" % (gh_out, body)
    r = subprocess.run(["bash", "-c", sh], capture_output=True, text=True,
                       env=dict(os.environ, GITHUB_OUTPUT=out, GITHUB_REPOSITORY="example/repo"))
    go = read(out).strip()
    os.unlink(out)
    return go, r


go, r = gate_run("schedule", 1)
check("a scheduled run stands down when a full census on main already ran or is running this week",
      go == "go=0", (go, r.stdout[-200:], r.stderr[-200:]))
go, r = gate_run("schedule", 0)
check("a scheduled run goes when none has this week", go == "go=1", (go, r.stderr[-200:]))
go, r = gate_run("workflow_dispatch", 1)
check("a dispatched run always goes (it is how a person asks for one)", go == "go=1", (go, r.stderr[-200:]))
check("the gate counts this week's scheduled or dispatched runs on main, less itself, that succeeded or are running",
      '--workflow course-outline-census.yml --branch main' in gscript and 'date -u +%w' in gscript
      and '.databaseId != ${{ github.run_id }}' in gscript and '.status != \\"completed\\" or .conclusion == \\"success\\"' in gscript,
      gscript[:300])

# ── 4. The failure watch ─────────────────────────────────────────────────────
watch = yaml.safe_load(read(os.path.join(WF, "workflow-failure-watch.yml")))
won = watch.get("on", watch.get(True)) or {}
check("workflow-failure-watch.yml lists \"Commons data on main\" by its name",
      "Commons data on main" in ((won.get("workflow_run") or {}).get("workflows") or []))

# ── 5. Pages serves what the main job commits ─────────────────────────────────
# The job pushes with GITHUB_TOKEN, which starts no push workflow, so Pages redeploys on its workflow_run; without
# it the live Commons tab reads the merge commit's stale copy until the next daily deploy (COBIx on #4047).
pages = yaml.safe_load(read(os.path.join(WF, "pages.yml")))
pon = pages.get("on", pages.get(True)) or {}
check("pages.yml redeploys when \"Commons data on main\" completes",
      "Commons data on main" in ((pon.get("workflow_run") or {}).get("workflows") or []))
check("pages.yml's checkout takes no fixed ref, so a workflow_run deploy reads main's tip with the job's commit",
      all(not (st.get("with") or {}).get("ref") for j in (pages.get("jobs") or {}).values()
          for st in (j.get("steps") or []) if str(st.get("uses", "")).startswith("actions/checkout")))

failed = [r for r in results if not r[1]]
for name, ok, detail in results:
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok or detail is None else "  -> %s" % (str(detail)[:500],)))
print("commons_data_main_built_test.py: %d/%d checks passed" % (len(results) - len(failed), len(results)))
sys.exit(1 if failed else 0)
