#!/usr/bin/env python3
"""Why a college's outlines are not loaded (Sam, 2026-12-10, S792): kb/_outline_read_state.py.

Guards the failure mode: a not-loaded college with no reason. On a fixture tree: a read on main that no load receipt
names reads "read filed, not loaded" with the read's own date; the same read named by a receipt falls to the college's
COR still needed group; a read only on a claude/* branch reads "read on a branch, not merged"; a branch entry whose
path is on main is ignored; a trial read of part of the outlines is partial by its own figures; a sourced entry in
kb/reference/outline_partial.json is partial in its words. On the committed data: every college with nothing loaded
carries a reason, Sierra, San Mateo and Palo Verde read partial, and the Los Rios next step names no typed-in date.

Run from repo root: python3 tests/outline_read_state_test.py
"""
import importlib.util
import json
import os
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
spec = importlib.util.spec_from_file_location("outline_read_state", os.path.join(ROOT, "kb", "_outline_read_state.py"))
ORS = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ORS)

results = []


def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond or not detail else "  -- " + str(detail)))


def write(root, rel, obj):
    p = os.path.join(root, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w") as f:
        json.dump(obj, f)


NOTHING = {"outcomes": {"slo_courses_on_active": 0, "objective_courses_on_active": 0}}
LOADED = {"outcomes": {"slo_courses_on_active": 5, "objective_courses_on_active": 0}}
COLLEGES = [{"id": i, "name": n, "slug": s} for i, (n, s) in enumerate(
    [("Filed College", "filed"), ("Branch College", "branch"), ("Merged College", "merged"), ("Grouped College", "grouped"),
     ("Trial College", "trial"), ("Named College", "named"), ("Loaded College", "loaded"), ("Orphan College", "orphan")], 1)]
LIVE = {"colleges": {str(c["id"]): (LOADED if c["slug"] == "loaded" else NOTHING) for c in COLLEGES}}
GROUPS = [{"id": "none_found", "title": "No COR source found yet",
           "colleges": [{"slug": s} for s in ("grouped", "named", "merged")]}]

tmp = tempfile.mkdtemp()
try:
    write(tmp, "kb/course_outcomes/h_filed/read_1_p1of1.json", {"slugs": "filed", "at": "2026-12-10T18:51:54Z", "wanted": 10, "slice": 10})
    write(tmp, "kb/course_outcomes/h_grouped/read_2_p1of1.json", {"slugs": "grouped", "at": "2026-12-01T00:00:00Z", "wanted": 10, "slice": 10})
    write(tmp, "kb/receipts/course_outcomes_h_grouped_9.json", {"reads": ["kb/course_outcomes/h_grouped/read_2_p1of1.json"]})
    write(tmp, "kb/course_outcomes/trial_77/read.json", {"slugs": "trial", "at": "2026-12-09T00:00:00Z", "wanted": 758, "slice": 12})
    write(tmp, "kb/course_outcomes/h_merged/read_3_p1of1.json", {"slugs": "merged", "at": "2026-12-08T00:00:00Z"})
    write(tmp, "kb/receipts/course_outcomes_h_merged_9.json", {"reads": ["kb/course_outcomes/h_merged/read_3_p1of1.json"]})
    write(tmp, ORS.BRANCHES, {"entries": [
        {"path": "kb/course_outcomes/h_branch/read_4_p1of1.json", "slugs": "branch", "branch": "claude/x-branch", "at": "2026-12-10T19:00:00Z"},
        {"path": "kb/course_outcomes/h_merged/read_3_p1of1.json", "slugs": "merged", "branch": "claude/x-merged", "at": "2026-12-08T00:00:00Z"}]})
    write(tmp, ORS.PARTIAL, {"colleges": [{"slug": "named", "words": "its pages cover about half", "source": "test", "on": "2026-12-10"}]})
    out = ORS.status(tmp, COLLEGES, LIVE, GROUPS)["colleges"]
    check("a read on main with no load receipt reads 'read filed, not loaded' with its own date",
          out["filed"]["why"] == "read_filed" and out["filed"]["words"] == "read filed December 10, 2026, not loaded", out.get("filed"))
    check("a read a receipt loaded is not 'read filed': the college takes its COR still needed group",
          out["grouped"]["why"] == "group" and out["grouped"]["words"] == "No COR source found yet", out.get("grouped"))
    check("a read only on a claude/* branch reads 'read on a branch, not merged' with the branch",
          out["branch"]["why"] == "read_on_branch" and out["branch"]["words"].startswith("read on a branch, not merged (claude/x-branch"), out.get("branch"))
    check("a branch entry whose path is on main is ignored", out["merged"]["why"] == "group", out.get("merged"))
    check("a trial read of part of the outlines is partial by its own figures",
          out["trial"].get("partial", {}).get("words") == "partial: a trial read 12 of 758 outlines", out.get("trial"))
    check("a sourced partial entry is partial in its words", out["named"]["partial"]["words"] == "partial: its pages cover about half"
          and out["named"]["partial"]["source"] == "test", out.get("named"))
    check("a loaded college carries no reason", "words" not in (out.get("loaded") or {}), out.get("loaded"))
    check("FAILURE MODE: every not-loaded college carries a reason, even one in no group",
          all(out.get(c["slug"], {}).get("words") for c in COLLEGES if c["slug"] != "loaded"),
          [c["slug"] for c in COLLEGES if c["slug"] != "loaded" and not out.get(c["slug"], {}).get("words")])
finally:
    shutil.rmtree(tmp)

# COBIx on #4567: a branch with no merge base against main (no shared history, as a shallow checkout sees most claude/*
# branches) still yields its reads. The scan reads the branch's own tree, not a three-dot diff.
import subprocess  # noqa: E402


def git(cwd, *a):
    subprocess.run(["git", "-C", cwd, "-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false"] + list(a),
                   check=True, capture_output=True, text=True)


gtmp = tempfile.mkdtemp()
try:
    src, root = os.path.join(gtmp, "src"), os.path.join(gtmp, "root")
    os.makedirs(src)
    git(src, "init", "-q", "-b", "main")
    write(src, "kb/course_outcomes/h_main/read_1_p1of1.json", {"slugs": "onmain", "at": "2026-12-10T00:00:00Z"})
    git(src, "add", "-A")
    git(src, "commit", "-q", "-m", "main")
    git(src, "checkout", "-q", "--orphan", "claude/no-shared-history")
    write(src, "kb/course_outcomes/h_orphan/read_9_p1of1.json", {"slugs": "orphan", "at": "2026-12-11T00:00:00Z"})
    write(src, "kb/course_outcomes/h_orphan/deep/read_x.json", {"slugs": "deep"})
    git(src, "add", "-A")
    git(src, "commit", "-q", "-m", "orphan")
    git(src, "checkout", "-q", "main")
    os.makedirs(root)
    git(root, "init", "-q", "-b", "work")
    git(root, "remote", "add", "origin", src)
    sb = ORS.scan_branches(root, days=36500)
    paths = {(e["branch"], e["path"]) for e in sb["entries"]}
    check("FAILURE MODE: a branch with no shared history with main still yields its new read",
          ("claude/no-shared-history", "kb/course_outcomes/h_orphan/read_9_p1of1.json") in paths, sb)
    check("a read the branch shares with main is not listed",
          not any(p == "kb/course_outcomes/h_main/read_1_p1of1.json" for _, p in paths), sorted(paths))
    check("the read glob does not reach a deeper folder", not any("/deep/" in p for _, p in paths), sorted(paths))
    check("nothing skipped on a clean scan, and `skipped` is always present", sb.get("skipped") == [], sb.get("skipped"))
finally:
    shutil.rmtree(gtmp)

# The committed data, through kb/_cor_still_needed.py (the block commons_data.json carries as cor_needed.outline_reads).
import _cor_still_needed as COR  # noqa: E402
D = json.load(open(os.path.join(ROOT, "kb", "status", "commons_data.json")))
cn = COR.status(ROOT, D["colleges"], D["live"])
reads = cn["outline_reads"]["colleges"]
L = (D["live"] or {}).get("colleges") or {}
if D["live"].get("state") == "read":
    nothing = [c["slug"] for c in D["colleges"] if str(c["id"]) in L
               and not ((L[str(c["id"])].get("outcomes") or {}).get("slo_courses_on_active")
                        or (L[str(c["id"])].get("outcomes") or {}).get("objective_courses_on_active"))]
    check("FAILURE MODE: every college with nothing loaded in the committed data carries a reason",
          all((reads.get(s) or {}).get("words") for s in nothing), [s for s in nothing if not (reads.get(s) or {}).get("words")])
named = json.load(open(os.path.join(ROOT, ORS.PARTIAL)))["colleges"]
check("Sierra, San Mateo and Palo Verde are on the sourced partial list, each with a source and a date",
      {e["slug"] for e in named} >= {"sierra", "college_of_san_mateo", "palo_verde"} and all(e.get("source") and len(e.get("on", "")) == 10 for e in named))
check("Sierra, San Mateo and Palo Verde read partial in the committed data",
      all(((reads.get(s) or {}).get("partial") or {}).get("words", "").startswith("partial: ") for s in ("sierra", "college_of_san_mateo", "palo_verde")))
lr = next(g for g in cn["groups"] if g["id"] == "los_rios")
check("the Los Rios next step names no typed-in date and no unfilled token",
      "November 28" not in lr["next"] and "{read_filed_on}" not in lr["next"], lr["next"])

print("%d of %d passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
