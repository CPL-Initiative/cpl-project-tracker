#!/usr/bin/env python3
"""Guards kb/_misfile_joint_read.py (S861): a course reads ready only when every reader on file agrees.

Run from the repo root: python3 tests/misfile_joint_read_test.py
"""
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _misfile_joint_read as J  # noqa: E402

fails = []


def check(name, ok):
    print(("PASS " if ok else "FAIL ") + name)
    if not ok:
        fails.append(name)


def flag(mid, to):
    return {"mid_flagged": mid, "mid_today": mid, "title": "T", "filed_under_today": "Art", "belongs_in": to,
            "confidence": 70, "members": 2, "state": "open"}


def call(mid, c, s, n=90):
    return {"mid_flagged": mid, "call": c, "subject": s, "confidence": n, "reason": "r"}


def groups(mine, cobix=None):
    sweep = {"rows": [flag(m["mid_flagged"], "Welding") for m in mine]}
    return {r["mid_flagged"]: r["group"] for r in J.build(sweep, {"rows": mine}, cobix)["rows"]}


mine = [call("A", "move", "Welding"), call("B", "move", "Welding", 60), call("C", "move", "Plumbing"),
        call("D", "stay", "Art"), call("E", "split", ["Welding", "Art"])]
g = groups(mine)
check("agreed and sure is ready", g["A"] == "ready")
check("agreed and unsure is looked at", g["B"] == "look")
check("a different subject from the sweep's is looked at", g["C"] == "look")
check("a stay is looked at", g["D"] == "look")
check("a split is a split", g["E"] == "split")
check("COBIx agreeing keeps it ready", groups(mine[:1], [call("A", "move", "Welding")])["A"] == "ready")
check("COBIx naming another subject holds it", groups(mine[:1], [call("A", "move", "Plumbing")])["A"] == "look")
check("COBIx saying stay holds it", groups(mine[:1], [call("A", "stay", "Art")])["A"] == "look")
check("COBIx alone saying split holds it for a look", groups(mine[:1], [call("A", "split", "Welding / Art")])["A"] == "look")
check("the session's split stays a split when COBIx would move it whole", groups(mine[4:], [call("E", "move", "Welding")])["E"] == "split")
check("COBIx agreeing with an unsure call makes it likely", groups(mine[1:2], [call("B", "move", "Welding")])["B"] == "likely")
check("COBIx agreeing against the sweep makes it likely", groups(mine[2:3], [call("C", "move", "Plumbing")])["C"] == "likely")
check("a subject whose own name holds a slash is one subject", J.subjects({"subject": "Forestry/Natural Resources"}) == ["Forestry/Natural Resources"])
try:
    J.build({"rows": [flag("A", "Welding"), flag("Z", "Welding")]}, {"rows": mine[:1]})
    check("a flag nobody read stops the build", False)
except SystemExit:
    check("a flag nobody read stops the build", True)
import _misfile_joint_read as jr  # noqa: E402
_held = {"rows": [{"group": "look", "mid_today": "A", "filed_under": "Art"}, {"group": "ready", "mid_today": "B", "filed_under": "Art"}]}
check("a held row whose card changed subject is named, a ready one is not",
      jr.held_rows_that_moved(_held, {"A": {"discipline": "Dance"}}) == ["A"]
      and jr.held_rows_that_moved(_held, {"A": {"discipline": "Art"}}) == [])
check("one whose move was ruled since waits no longer", jr.held_rows_that_moved(_held, {"A": {"discipline": "Dance"}}, {"A"}) == [])
r = subprocess.run([sys.executable, os.path.join(ROOT, "kb", "_misfile_joint_read.py"), "--check"],
                   capture_output=True, text=True)
check("the committed files are current", r.returncode == 0)
print("%d failed" % len(fails))
sys.exit(1 if fails else 0)
