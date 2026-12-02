#!/usr/bin/env python3
"""scripts/mid_outcomes_compare_publish.py and the scheduled mid-outcomes-compare.yml (PR 14, S763).

WHAT THIS GUARDS:
  (1) a new report that changed something replaces every older dated report (the tree holds the newest alone);
  (2) a new report that equals the previous one is dropped, and the previous one stays;
  (3) one report alone is kept, and a PINNED report (read by name elsewhere) is never removed;
  (5) openpyxl is installed before the rebuild, at requirements.txt's pin;
  (6) a filed export that cannot be read stops the run (kb/_build_subject_courses.py read_categories);
  (4) the workflow runs nightly and after each outcomes load, on main, stages removals with the report, and rebuilds
      mid_readiness.json and outline_hunt.json into the same commit (check_generated.sh checks both against the newest
      compare).

Run from repo root: python3 tests/mid_outcomes_compare_publish_test.py
"""
import gzip
import importlib.util
import json
import os
import sys
import tempfile

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("pub", os.path.join(REPO, "scripts", "mid_outcomes_compare_publish.py"))
P = importlib.util.module_from_spec(spec)
spec.loader.exec_module(P)
FAILS = []


def check(name, ok, got=None):
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  got: %r" % (got,)))
    if not ok:
        FAILS.append(name)


def tree(files):
    t = tempfile.mkdtemp()
    sd = os.path.join(t, "kb", "status")
    os.makedirs(sd)
    for name, doc in files.items():
        p = os.path.join(sd, name)
        if name.endswith(".gz"):
            with gzip.open(p, "wt", encoding="utf-8") as f:
                json.dump(doc, f)
        elif name.endswith(".json"):
            with open(p, "w", encoding="utf-8") as f:
                json.dump(doc, f)
        else:
            with open(p, "w", encoding="utf-8") as f:
                f.write("report")
    return t, sd


A = {"inventory": {"rows": {"slo": 1}}, "mids": {"X M1": {"cls": "Confirmed"}}}
B = {"inventory": {"rows": {"slo": 2}}, "mids": {"X M1": {"cls": "Confirmed"}}}

t, sd = tree({"mid_outcomes_compare_2026-11-10.json": A, "mid_outcomes_compare_2026-11-10.md": None,
              "mid_outcomes_compare_2026-11-23.json.gz": A, "mid_outcomes_compare_2026-11-23.md": None,
              "mid_outcomes_compare_2026-12-02.json.gz": B, "mid_outcomes_compare_2026-12-02.md": None,
              "other.json": {}})
r = P.publish(t)
check("(1) the changed new report is kept", r["kept"] == "2026-12-02" and not r["unchanged"], r)
check("(1) every older dated report is removed, other files stay",
      sorted(os.listdir(sd)) == ["mid_outcomes_compare_2026-12-02.json.gz", "mid_outcomes_compare_2026-12-02.md", "other.json"],
      sorted(os.listdir(sd)))

t, sd = tree({"mid_outcomes_compare_2026-11-23.json.gz": A, "mid_outcomes_compare_2026-11-23.md": None,
              "mid_outcomes_compare_2026-12-02.json.gz": json.loads(json.dumps(A)), "mid_outcomes_compare_2026-12-02.md": None})
r = P.publish(t)
check("(2) an unchanged new report is dropped and the previous one stays",
      r["unchanged"] and r["kept"] == "2026-11-23"
      and sorted(os.listdir(sd)) == ["mid_outcomes_compare_2026-11-23.json.gz", "mid_outcomes_compare_2026-11-23.md"],
      (r, sorted(os.listdir(sd))))

t, sd = tree({"mid_outcomes_compare_2026-11-12.json": B, "mid_outcomes_compare_2026-11-12.md": None,
              "mid_outcomes_compare_2026-12-02.json": B, "mid_outcomes_compare_2026-12-02.md": None})
r = P.publish(t)
check("(3) one report alone is kept, and the pinned Nov 12 report stays (not compared, not removed)",
      r["kept"] == "2026-12-02" and r["removed"] == [] and not r["unchanged"] and len(os.listdir(sd)) == 4, r)
check("(3) every pinned report names its reader", all(" reads " in v for v in P.PINNED.values()))

wf = open(os.path.join(REPO, ".github", "workflows", "mid-outcomes-compare.yml")).read()
check("(4) the workflow runs on a schedule", "schedule:" in wf and "cron:" in wf)
check("(4) the workflow runs after each outcomes load", "workflow_run:" in wf and "Course outcomes load" in wf)
check("(4) the workflow publishes through the keep-newest script and stages removals",
      "scripts/mid_outcomes_compare_publish.py" in wf and "git add -A -- 'kb/status/mid_outcomes_compare_*'" in wf)
check("(4) the readiness and outline-hunt files are rebuilt after the publish and staged in the same commit (COBIx on #4069)",
      wf.index("scripts/mid_outcomes_compare_publish.py") < wf.index("python3 kb/_mid_readiness.py")
      < wf.index("python3 kb/_outline_hunt.py") < wf.index("git add kb/status/mid_readiness.json kb/status/outline_hunt.json")
      < wf.index("git commit"))
check("(4) every run on main shares one concurrency group", "github.ref_name || 'main' }}" in wf.split("concurrency:")[1].split("jobs:")[0])
check("(4) a scheduled or load-triggered run reads and pushes main", wf.count("&& github.ref_name || 'main'") == 2 and "&& github.ref || 'main'" in wf)

check("(5) openpyxl is installed before the rebuild that reads the noncredit categories (run 46872145665)",
      "pip install openpyxl==" in wf and wf.index("pip install openpyxl==") < wf.index("python3 kb/_mid_readiness.py"))
_req = open(os.path.join(REPO, "requirements.txt")).read()
check("(5) the workflow's openpyxl pin matches requirements.txt",
      [l for l in _req.splitlines() if l.startswith("openpyxl==")][0] in wf)

# (6) A filed export that cannot be read stops the run instead of reading as no categories.
import builtins  # noqa: E402
sys.path.insert(0, os.path.join(REPO, "kb"))
import _build_subject_courses as BSC  # noqa: E402
t = tempfile.mkdtemp()
os.makedirs(os.path.join(t, "kb", "reference"))
open(os.path.join(t, BSC.EXPORT), "wb").close()
_real = builtins.__import__


def _no_openpyxl(name, *a, **k):
    if name == "openpyxl":
        raise ImportError("no openpyxl")
    return _real(name, *a, **k)


builtins.__import__ = _no_openpyxl
try:
    BSC.read_categories(t)
    _stopped = False
except SystemExit as e:
    _stopped = "openpyxl is not installed" in str(e)
finally:
    builtins.__import__ = _real
check("(6) a filed export with no openpyxl stops the run", _stopped)
check("(6) no export filed still reads as no categories", BSC.read_categories(tempfile.mkdtemp()) == {})

print("\n" + ("%d FAILED" % len(FAILS) if FAILS else "all passed"))
sys.exit(1 if FAILS else 0)
