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
check("never runs on a pull request, a merge group or a schedule",
      not any(k in on for k in ("pull_request", "pull_request_target", "merge_group", "schedule")), list(on))
check("can be dispatched, and runs again when a Harvest gap census run completes",
      "workflow_dispatch" in on and (on.get("workflow_run") or {}).get("workflows") == ["Harvest gap census"]
      and (on.get("workflow_run") or {}).get("types") == ["completed"], on.get("workflow_run"))
conc = doc.get("concurrency") or {}
check("holds its own concurrency group, runs queue (cancel-in-progress false)",
      conc.get("group") == "commons-data-main" and conc.get("cancel-in-progress") is False, conc)
jobs = doc.get("jobs") or {}
job = next(iter(jobs.values()), {}) if len(jobs) == 1 else {}
cond = str(job.get("if", ""))
check("one job, on main only (a census run on another branch starts nothing)",
      len(jobs) == 1 and "github.ref == 'refs/heads/main'" in cond
      and "github.event.workflow_run.head_branch == 'main'" in cond, cond)
check("it may write contents and read runs, nothing more",
      job.get("permissions") == {"contents": "write", "actions": "read"}, job.get("permissions"))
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
adds = re.findall(r"git add[^\n]*", script)
check("stages the two paths, the hunt rows and the Priority List, and nothing else",
      sorted(adds) == ["git add -A kb/status/commons_data_programs", "git add kb/status/collect_hunts.json",
                       "git add kb/status/commons_data.json", "git add kb/status/priority_items.json"], adds)
check("builds the Collect hunt rows after the data and before the Priority List reads them (Sam, 2026-12-03)",
      script.find("python3 kb/_build_commons_data_status.py --quiet") < script.find("python3 kb/_collect_hunts.py ||")
      < script.find("node scripts/build_priority_items.js")
      and "python3 kb/_collect_hunts.py --check" in script)
check("takes the course-outcome load receipts the hunt builder reads, and no other receipt",
      "/kb/receipts/course_outcomes_*.json" in str(w.get("sparse-checkout", "")), w)
check("writes the Priority List from the page's code after the data, with Node set up first (COBIx, 2026-12-02)",
      "node scripts/build_priority_items.js" in script
      and script.find("node scripts/build_priority_items.js") > script.find("python3 kb/_build_commons_data_status.py --quiet")
      and any(str(s.get("uses", "")).startswith("actions/setup-node") for s in steps)
      and any("npm install" in str(s.get("run", "")) for s in steps))
check("asks the builder's --check first (written_at aside), so a quiet merge commits nothing",
      "python3 kb/_build_commons_data_status.py --check --quiet" in script and "git diff --cached --quiet" in script)
check("commits as github-actions[bot] with the run in the message",
      'user.name "github-actions[bot]"' in script and "Commons data rebuilt on main (run ${{ github.run_id }})" in script)
check("holds while a census run on main is filing (it builds these files itself)",
      "--workflow harvest-gap-census.yml --branch main" in script and "census_busy" in script)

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


def scratch():
    d = tempfile.mkdtemp(prefix="commons_data_job_")
    remote = os.path.join(d, "remote.git")
    git(d, "init", "-q", "--bare", "-b", "main", remote)
    seed = os.path.join(d, "seed")
    git(d, "clone", "-q", remote, seed)
    ident(seed)
    write(seed, "kb/_build_commons_data_status.py", STUB)
    write(seed, "kb/_collect_hunts.py", HUNTS)
    write(seed, "src/a.txt", "a1\n")
    subprocess.run([sys.executable, "kb/_build_commons_data_status.py"], cwd=seed, check=True)
    subprocess.run([sys.executable, "kb/_collect_hunts.py"], cwd=seed, check=True)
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


def run_step(runner, busy=0):
    body = script.replace("${{ github.run_id }}", "1")
    sh = "sleep() { :; }\npython3() { %s \"$@\"; }\nnode() { %s -c %s; }\ngh() { echo %d; }\n%s" % (
        sys.executable, sys.executable, shlex.quote(PRIORITY), busy, body)
    env = dict(os.environ, GITHUB_REPOSITORY="example/repo")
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
    check("job (b): a moved tree pushes one commit with the rebuilt file, its new sidecar and the Priority List, and only those",
          r.returncode == 0 and count(remote) == before + 1
          and (main_json(remote) or {}).get("colleges") == ["a", "b"]
          and last_files(remote) == ["kb/status/collect_hunts.json", "kb/status/commons_data.json",
                                     "kb/status/commons_data_programs/b.json", "kb/status/priority_items.json"]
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
