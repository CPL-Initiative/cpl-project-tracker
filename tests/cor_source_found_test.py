#!/usr/bin/env python3
"""kb/_cor_source_found.py and its two readers (#4455; the Courses bot's freshness spec, fix 1).

Guards the failure mode: a course outline source found on a hand-over, a branch or a bot's route never reached a
file the Commons builders read, so Monterey Peninsula, San Joaquin Delta and 11 more read "no COR source found".
"""
import json
import os
import re
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _cor_source_found as SF  # noqa: E402

results, failed = [], []


def check(name, ok, detail=""):
    results.append(name)
    print(("ok   " if ok else "FAIL ") + name + ("" if ok else " — " + str(detail)))
    if not ok:
        failed.append(name)


doc = json.load(open(os.path.join(ROOT, SF.OUT), encoding="utf-8"))
E = doc["entries"]

# 1. The committed file is the generator's output, never a hand edit.
check("the committed cor_source_found.json is a fresh build of the registry",
      open(os.path.join(ROOT, SF.OUT), encoding="utf-8").read() == SF.dump(SF.build()))

# 2. Every entry carries evidence a reader can open: an https link or a path in this repo (the spec's test).
bad = [e["college"] for e in E if not e.get("evidence") or not all(
    re.match(r"https://", x) or os.path.exists(os.path.join(ROOT, x)) for x in e["evidence"])]
check("every entry has an evidence link that opens (https or a repo path)", not bad, bad)

# 3. One entry per college, each in a found state.
names = [e["college"] for e in E]
check("one entry per college", len(names) == len(set(names)))
check("every entry is in a found state", all(e["state"] in SF.FOUND for e in E))

# 4. The hand-overs that went stale are in it (#4455's examples), with the issue as evidence.
by = {e["college"]: e for e in E}
for college, issue in (("Monterey Peninsula College", "4452"), ("San Joaquin Delta College", "4447")):
    check("%s is found, with issue #%s as evidence" % (college, issue),
          college in by and any(x.endswith("/issues/" + issue) for x in by[college]["evidence"]))

# 5. A record whose evidence cannot be opened is skipped and said, never silently dropped or passed.
with tempfile.TemporaryDirectory() as t:
    os.makedirs(os.path.join(t, "kb", "reference"))
    reg = {"records": [
        {"college": "A College", "data_type": "course SLOs", "path_state": "route_found_not_built",
         "evidence": ["/workspace/elsewhere/note.md"], "confidence": {}},
        {"college": "B College", "data_type": "course SLOs", "path_state": "none_found",
         "evidence": ["https://example.org/b"], "confidence": {}},
        {"college": "B College", "data_type": "course objectives", "path_state": "handover_not_loaded",
         "evidence": ["https://example.org/b2 (comment)"], "confidence": {"score": 80}},
        {"college": "C College", "data_type": "course SLOs", "path_state": "loaded_and_repeatable",
         "evidence": ["https://example.org/c"], "confidence": {}}]}
    json.dump(reg, open(os.path.join(t, SF.REGISTRY), "w"))
    d = SF.build(t)
    check("a found record with no openable evidence is skipped with its reason",
          [s["college"] for s in d["skipped"]] == ["A College"] and "no evidence link" in d["skipped"][0]["why"])
    check("the objectives record stands in when the SLOs record is not found (one entry, not two)",
          [(e["college"], e["data_type"], e["evidence"], e["confidence"]) for e in d["entries"]]
          == [("B College", "course objectives", ["https://example.org/b2"], 80)])
    check("a loaded college has no entry", "C College" not in [e["college"] for e in d["entries"]])
    check("a record's own evidence lines travel verbatim, with basis record (COBIx on #4472)",
          d["entries"][0]["evidence_basis"] == "record" and d["entries"][0]["evidence_text"] == ["https://example.org/b2 (comment)"])
    os.makedirs(os.path.join(t, SF.NOTES))
    open(os.path.join(t, SF.NOTES, "n.md"), "w").write("A College: found the outline route.")
    d2 = SF.build(t)
    a = [e for e in d2["entries"] if e["college"] == "A College"]
    check("a note that stands in keeps the record's own evidence beside it, with basis note",
          len(a) == 1 and a[0]["evidence_basis"] == "note" and a[0]["evidence"] == [SF.NOTES + "/n.md"]
          and a[0]["evidence_text"] == ["/workspace/elsewhere/note.md"], a)

# 5b. The committed file: every entry carries its basis, and every note-based entry its record's words.
check("every committed entry has a basis, and every note-based one its record's evidence text",
      all(e.get("evidence_basis") in ("record", "note") for e in E)
      and all(e.get("evidence_text") for e in E if e.get("evidence_basis") == "note"))

# 6. Both readers read it: the COR still needed group M and the outline_source_found hunt kind.
csn = open(os.path.join(ROOT, "kb", "_cor_still_needed.py"), encoding="utf-8").read()
hunts = open(os.path.join(ROOT, "kb", "_collect_hunts.py"), encoding="utf-8").read()
check("_cor_still_needed.py files a found college in group M (source_found)",
      "found = SF.load(root)" in csn and 'elif c["name"] in found:' in csn)
check("_collect_hunts.py gives a found college the outline_source_found kind",
      "found = SF.load(root)" in hunts and '"kind": "outline_source_found"' in hunts)
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _cor_still_needed as CSN  # noqa: E402
cd = json.load(open(os.path.join(ROOT, "kb", "status", "commons_data.json"), encoding="utf-8"))
out = CSN.status(ROOT, cd["colleges"], cd["live"])
none_found = {r["college"] for g in out["groups"] if g["id"] == "none_found" for r in g["colleges"]}
loaded = {r["college"] for g in out["groups"] for r in g["colleges"] if r.get("slo")}
stale = sorted(n for n in by if n in none_found and n not in loaded)
check("no college with a found entry and no live SLOs sits in 'No COR source found yet'", not stale, stale)

print("\n%d/%d checks passed" % (len(results) - len(failed), len(results)))
sys.exit(1 if failed else 0)
