#!/usr/bin/env python3
"""A refused push carries the run's files onto the new tip and rebuilds the shared ones there (S860, #5241, #5256).

The failure mode: cer-procedures.yml and harvest-gap-census.yml retried with `git pull --rebase`; a second writer of the
same generated status file made it conflict, and the run's work, save receipts included, never reached main.
Runs scripts/push_run_files.sh in throwaway repositories; no network."""
import os, re, subprocess, sys, tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SCRIPT = os.path.join(ROOT, "scripts", "push_run_files.sh")
ENV = dict(os.environ, PUSH_WAIT="0", GIT_AUTHOR_NAME="t", GIT_AUTHOR_EMAIL="t@example.invalid",
           GIT_COMMITTER_NAME="t", GIT_COMMITTER_EMAIL="t@example.invalid", GIT_CONFIG_COUNT="1",
           GIT_CONFIG_KEY_0="commit.gpgsign", GIT_CONFIG_VALUE_0="false")
results = []


def check(name, ok, extra=""):
    results.append(bool(ok))
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  " + str(extra)))


def sh(cmd, cwd, ok=True, **env):
    r = subprocess.run(cmd, cwd=cwd, shell=True, capture_output=True, text=True, env=dict(ENV, **env))
    if ok and r.returncode:
        raise RuntimeError(cmd + "\n" + r.stdout + r.stderr)
    return r


def put(cwd, path, text):
    full = os.path.join(cwd, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w") as fh:
        fh.write(text)


def world(t, depth=""):
    """origin with main, the run's checkout (`run`), and the other writer's (`other`)."""
    sh("git init -q --bare -b main o.git && git clone -q o.git other 2>/dev/null; cd other && git checkout -q -B main", t)
    o = os.path.join(t, "other")
    for p, x in (("status.json", "base\n"), ("own.json", "base\n"), ("old report.md", "x\n"), ("human.txt", "a\n")):
        put(o, p, x)
    sh("git add -A && git commit -qm base && git push -q origin main", o)
    sh("git clone -q %s file://%s/o.git run" % (depth, t), t)
    return o, os.path.join(t, "run")


REBUILD = "cat human.txt own.json > status.json; git add status.json"

for depth in ("", "--depth 1"):
    label = " (shallow checkout)" if depth else ""
    with tempfile.TemporaryDirectory() as t:
        o, r = world(t, depth)
        put(r, "own.json", "run\n"); put(r, "saved/receipt 1.json", "undo\n"); put(r, "status.json", "run built\n")
        sh("git rm -q 'old report.md' && git add -A && git commit -qm 'the run'", r)
        put(o, "status.json", "other built\n"); put(o, "human.txt", "b\n")
        sh("git add -A && git commit -qm other && git push -q origin main", o)
        old = sh("git clone -q . ../probe && cd ../probe && git pull -q --rebase file://%s/o.git main" % t, r, ok=False)
        check("the old retry conflicts on this fixture" + label, old.returncode != 0)
        p = sh("bash %s main '%s' status.json" % (SCRIPT, REBUILD), r, ok=False)
        check("⭐ the run lands after another writer" + label, p.returncode == 0, p.stdout + p.stderr)
        show = lambda f: sh("git show 'main:%s'" % f, os.path.join(t, "o.git"), ok=False).stdout
        check("⭐ its receipt is on main" + label, show("saved/receipt 1.json") == "undo\n")
        check("its own file and its removal land" + label, show("own.json") == "run\n" and show("old report.md") == "")
        check("the other writer's work stands" + label, show("human.txt") == "b\n")
        check("the shared file is rebuilt from the new tip, neither side picked" + label, show("status.json") == "b\nrun\n", show("status.json"))
        log = sh("git log --format=%s main", os.path.join(t, "o.git")).stdout.split("\n")
        check("one commit on top of the other writer's, no history rewritten" + label, log[:3] == ["the run", "other", "base"], log)
        check("no warning when only the shared file met" + label, "Two writers" not in p.stdout)

with tempfile.TemporaryDirectory() as t:
    o, r = world(t)
    put(r, "own.json", "run\n"); sh("git add -A && git commit -qm 'the run'", r)
    put(o, "own.json", "person\n"); sh("git add -A && git commit -qm other && git push -q origin main", o)
    p = sh("bash %s main true status.json" % SCRIPT, r, ok=False)
    check("a file of the run's own that another writer changed is named in a warning", p.returncode == 0 and "own.json changed on main" in p.stdout, p.stdout + p.stderr)

with tempfile.TemporaryDirectory() as t:
    o, r = world(t)
    put(r, "status.json", "run\n"); sh("git add -A && git commit -qm 'the run'", r)
    put(o, "human.txt", "b\n"); sh("git add -A && git commit -qm other && git push -q origin main", o)
    p = sh("bash %s main 'exit 3' status.json" % SCRIPT, r, ok=False)
    check("a failed rebuild ends the step red and pushes nothing", p.returncode != 0
          and sh("git log -1 --format=%s main", os.path.join(t, "o.git")).stdout.strip() == "other")

with tempfile.TemporaryDirectory() as t:
    o, r = world(t)
    put(r, "own.json", "run\n"); sh("git add -A && git commit -qm 'the run'", r)
    sh("git remote set-url --push origin file:///nowhere", r)
    p = sh("bash %s main true none.json" % SCRIPT, r, ok=False, PUSH_TRIES="2")
    check("a push that never lands ends red and says so", p.returncode != 0 and "did not reach main after 2 tries" in p.stdout, p.stdout + p.stderr)

# The three workflows use it, and each one's lists agree.
wf = {n: open(os.path.join(ROOT, ".github/workflows", n), encoding="utf-8").read() for n in ("cer-procedures.yml", "harvest-gap-census.yml", "mid-outcomes-compare.yml")}
for n, s in wf.items():
    code = "\n".join(l for l in s.split("\n") if not l.lstrip().startswith("#"))
    check(n + " pushes through the script and never rebases", "scripts/push_run_files.sh" in code and "--rebase" not in code)
    tip = "ref: ${{ github.event_name == 'workflow_dispatch' && github.ref || 'main' }}" if n == "mid-outcomes-compare.yml" else "ref: ${{ github.ref_name }}"
    check(n + " builds on the branch's tip, not the commit that queued it", tip in code)
census = wf["harvest-gap-census.yml"]
retry = open(os.path.join(ROOT, "scripts/census_rebuild_on_tip.sh"), encoding="utf-8").read()
FILE = re.compile(r"kb/(?:status|reference)/[\w./-]+")
step = census[census.index("- name: Commit to the branch that ran it"):]
added, handed = step[:step.index("push_run_files.sh")], step[step.index("push_run_files.sh"):step.index("- uses:")]
staged = retry[retry.index("for f in kb/status/harvest_gap_census.json"):]
check("⭐ every file the census commits is rebuilt and staged on a retry", set(FILE.findall(added)) == set(FILE.findall(handed)) == set(FILE.findall(staged)),
      (set(FILE.findall(added)) ^ set(FILE.findall(handed)), set(FILE.findall(added)) ^ set(FILE.findall(staged))))
RUNS = re.compile(r"python3 ((?:kb|scripts)/\w+\.py)")
strip = lambda s: "\n".join(l for l in s.split("\n") if not l.lstrip().startswith("#"))
job = strip(census[census.index("  census:\n"):])
check("⭐ the retry runs the census job's builders in its order", RUNS.findall(job) == RUNS.findall(strip(retry)), (RUNS.findall(job), RUNS.findall(strip(retry))))

# The nightly compare (run 52925316482, 2026-12-31): its report is the run's own; the files main writes too are rebuilt.
compare = strip(wf["mid-outcomes-compare.yml"])
last = compare[compare.index("- name: Commit the report"):]
first, again = last[:last.index("push_run_files.sh")], last[last.index("push_run_files.sh"):]
rebuild, shared = again[again.index("'") + 1:again.rindex("'")], again[again.rindex("'") + 1:]
named = set(FILE.findall(first)) - {"kb/status/mid_outcomes_compare_"}
check("⭐ every file the compare commits beside its report is rebuilt, staged and named as shared", named == set(FILE.findall(rebuild)) == set(FILE.findall(shared)) and len(named) == 3,
      (sorted(named), FILE.findall(rebuild), FILE.findall(shared)))
check("⭐ the report itself is the run's own, never named as shared", "mid_outcomes_compare_" in first and "mid_outcomes_compare_" not in again, again)
built = compare[compare.index("- name: Rebuild what reads the newest compare"):compare.index("- name: Commit the report")]
check("⭐ the retry runs the compare's builders in the job's order", RUNS.findall(built) == RUNS.findall(rebuild), (RUNS.findall(built), RUNS.findall(rebuild)))

print("%d/%d passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
