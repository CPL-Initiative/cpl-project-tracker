#!/usr/bin/env python3
"""Guards kb/_misfile_weak_review.py, the weaker misfile flags as a review list (re-mint step 7, S850).

Fails if the committed list is stale, if a flag drops without a state, if a strong flag (the re-mint's) lands on the
review list, or if an open row names an M-ID that does not exist today (ruling 8: resolve before reading).
"""
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _eths_remint as er  # noqa: E402
import _misfile_weak_review as W  # noqa: E402

passed = failed = 0


def check(name, ok, detail=""):
    global passed, failed
    if ok:
        passed += 1
        print("PASS", name)
    else:
        failed += 1
        print("FAIL", name, detail)


r = subprocess.run([sys.executable, os.path.join(ROOT, "kb", "_misfile_weak_review.py"), "--check"],
                   capture_output=True, text=True)
check("the committed review list is current", r.returncode == 0, (r.stdout + r.stderr)[-300:])

doc = json.load(open(W.OUT_JSON, encoding="utf-8"))
sweep = json.load(open(W.SWEEP, encoding="utf-8"))
weak = [f for f in sweep["flags"] if f["confidence"] < W.STRONG]
c = doc["counts"]
check("every weak flag is on the list, once (%d)" % len(weak),
      len(doc["rows"]) == len(weak) == c["weak"] and sorted(x["mid_flagged"] for x in doc["rows"]) == sorted(f["mid"] for f in weak))
check("nothing drops silently: open + settled + gone = weak", c["open"] + c["settled"] + c["gone"] == c["weak"])
check("no strong flag is on the review list", all(x["confidence"] < W.STRONG for x in doc["rows"])
      and doc["skipped"].get("strong (the re-mint took these)") == len(sweep["flags"]) - len(weak))
docs = er.load_docs()
live = set(docs["courses"]["courses"]) | set(docs["singletons"]["courses"])
bad = [x["mid_today"] for x in doc["rows"] if x["state"] != "gone" and x["mid_today"] not in live]
check("every row that is not gone names an M-ID that exists today", not bad, bad[:5])

print("\n%d/%d passed" % (passed, passed + failed))
sys.exit(1 if failed else 0)
