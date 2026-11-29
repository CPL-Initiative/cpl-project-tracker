#!/usr/bin/env python3
"""COR still needed (S755; Sam, 2026-11-29): kb/_cor_still_needed.py puts every college in exactly one group.

Guards: every college of the universe lands once and only once; a routes file that names a college twice, or one
that is not a college, is reported as a problem and never drawn twice; every curated entry carries a source and a
date; the derived groups follow their definitions (a blocked census row, SLOs with or without a registry link, a
link with no SLOs, neither); the A group's proposed registry links are each read's own host, never invented; and the
committed kb/status/commons_data.json carries the block the module computes.

Run from repo root: python3 tests/cor_still_needed_test.py
"""
import copy
import importlib.util
import json
import os
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("cor_still_needed", os.path.join(ROOT, "kb", "_cor_still_needed.py"))
COR = importlib.util.module_from_spec(spec)
spec.loader.exec_module(COR)

results = []


def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond or not detail else "  -- " + str(detail)))


D = json.load(open(os.path.join(ROOT, "kb", "status", "commons_data.json")))
ROUTES = json.load(open(os.path.join(ROOT, "kb", "cor_routes.json")))
out = COR.status(ROOT, D["colleges"], D["live"])
names = [c["name"] for c in D["colleges"]]
placed = [r["college"] for g in out["groups"] for r in g["colleges"]]
check("every college of the universe is placed exactly once", sorted(placed) == sorted(names) and len(set(placed)) == len(placed),
      set(names) ^ set(placed))
check("the routes file raises no problem", not out["problems"], out["problems"])
check("every curated entry has a source and a date", all(e.get("source") and len(e.get("on", "")) == 10
                                                      for g in ROUTES["groups"] for e in g["colleges"]))
check("group counts and course sums match their rows", all(g["count"] == len(g["colleges"]) and g["courses"] == sum(r["courses"] or 0 for r in g["colleges"])
                                                          for g in out["groups"]))

by = {g["id"]: g for g in out["groups"]}
check("blocked rows carry the census access that put them there", all(r.get("access") in COR.BLOCKED for r in by["blocked"]["colleges"]))
check("A: SLOs on file and no registry link", all(r["slo"] and not r["link"] for r in by["on_file_no_link"]["colleges"]))
check("K: SLOs on file and a registry link", all(r["slo"] and r["link"] for r in by["on_file"]["colleges"]))
check("J: a link and no SLOs", all(r["link"] and not r["slo"] for r in by["no_slos_link"]["colleges"]))
check("I: no link and no SLOs", all(not r["link"] and not r["slo"] for r in by["none_found"]["colleges"]))
hosts = {r["college"]: r["cor_url"] for r in out["proposed_registry"] if "outcomes read" in r.get("source", "")}
check("A's proposed registry links are each college's own read host, one per A college",
      sorted(hosts) == sorted(r["college"] for r in by["on_file_no_link"]["colleges"]) and all(u.startswith("https://") for u in hosts.values()), hosts)

# A broken routes file: one college twice, one that is not a college.
tmp = tempfile.mkdtemp()
try:
    os.makedirs(os.path.join(tmp, "kb"))
    os.symlink(os.path.join(ROOT, "scripts"), os.path.join(tmp, "scripts"))
    os.symlink(os.path.join(ROOT, "kb", "course_outline_census"), os.path.join(tmp, "kb", "course_outline_census"))
    os.symlink(os.path.join(ROOT, "kb", "course_outcomes"), os.path.join(tmp, "kb", "course_outcomes"))
    os.symlink(os.path.join(ROOT, "kb", "status"), os.path.join(tmp, "kb", "status"))
    bad = copy.deepcopy(ROUTES)
    bad["groups"][1]["colleges"].append(copy.deepcopy(bad["groups"][0]["colleges"][0]))
    bad["groups"][1]["colleges"].append({"college": "Nowhere College", "source": "test", "on": "2026-11-29"})
    with open(os.path.join(tmp, "kb", "cor_routes.json"), "w") as f:
        json.dump(bad, f)
    o2 = COR.status(tmp, D["colleges"], D["live"])
    p2 = [r["college"] for g in o2["groups"] for r in g["colleges"]]
    check("a college named twice in the routes file is a problem and is still placed once",
          any("already in" in p for p in o2["problems"]) and len(p2) == len(set(p2)) == len(names), o2["problems"])
    check("a name that is no college is a problem", any("Nowhere College" in p for p in o2["problems"]))
finally:
    shutil.rmtree(tmp)

committed = D.get("cor_needed") or {}
check("the committed data file carries the block the module computes", json.dumps(committed.get("groups"), sort_keys=True) == json.dumps(out["groups"], sort_keys=True))

print("%d of %d passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
