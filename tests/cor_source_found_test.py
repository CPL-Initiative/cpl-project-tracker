#!/usr/bin/env python3
"""kb/_cor_source_found.py and its two readers (#4455; the Courses bot's freshness spec, fix 1).

Guards the failure mode: a course outline source found on a hand-over, a branch or a bot's route never reached a
file the Commons builders read, so Monterey Peninsula, San Joaquin Delta and 11 more read "no COR source found".
"""
import contextlib
import io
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

# 4. The file holds the colleges the registry marks found, and no college that has loaded since. #4455's examples were
#    Monterey Peninsula (receipt 48364207498), San Joaquin Delta and Ventura; each left the file with its load.
by = {e["college"]: e for e in E}
want = {r["college"] for r in json.load(open(os.path.join(ROOT, SF.REGISTRY), encoding="utf-8"))["records"]
        if r["data_type"] in SF.ORDER and r["path_state"] in SF.FOUND}
check("every college with a found record is listed or skipped with its reason", set(by) | {s["college"] for s in doc["skipped"]} == want,
      (sorted(by), sorted(want)))
check("a college whose records read loaded is not listed as found and not loaded",
      not {"Monterey Peninsula College", "San Joaquin Delta College", "Ventura College"} & set(by))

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


# The registry follows its loads (kb/_collection_paths_from_receipts.py; hunt-courses-collection-paths-butte-sequoias-rows).
# Guards the failure mode: a college with live outline rows read "none found", "blocked" or "unknown" in the registry
# because each load left the hand draft behind; and its mirror, a receipt alone marking a college loaded.
import _collection_paths_from_receipts as PR  # noqa: E402


def _fixture(records, receipt_files, collected, reads=None):
    root = tempfile.mkdtemp()
    for rel in ("kb/reference", "kb/receipts", "kb/status", "kb/course_outcomes/x"):
        os.makedirs(os.path.join(root, rel))
    json.dump({"schema": 1, "records": records}, open(os.path.join(root, PR.REGISTRY), "w"))
    for name, body in receipt_files.items():
        json.dump(body, open(os.path.join(root, "kb/receipts", name), "w"))
    for name, body in (reads or {}).items():
        json.dump(body, open(os.path.join(root, name), "w"))
    cols = [{"name": n, "fields": {"slos": {"collected": v.get("slos", 0)}, "objectives": {"collected": v.get("objectives", 0)}}}
            for n, v in collected.items()]
    json.dump({"catalog_coverage": {"colleges": cols}}, open(os.path.join(root, PR.COMMONS), "w"))
    return root


def _rec(college, state, method="none", data_type="course SLOs", collected=0):
    return {"college": college, "data_type": data_type, "method": method, "path_state": state, "automation_level": "none",
            "trace": "unknown", "missing": "x", "collected": collected, "evidence": [], "reader_path": [],
            "source_system": "old", "source_url_or_location": "old", "last_run_date": None, "notes": "kept"}


def _receipt(college, n, run="100", kind="slo", error=None, host="x", reads=("kb/course_outcomes/x/read_1.json",)):
    return {"host": host, "load_run": run, "error": error, "reads": list(reads),
            "inserted_keys": [{"id": i, "kind": kind, "college": college, "course_code": "A %d" % i} for i in range(n)]}


READ = {"kb/course_outcomes/x/read_1.json": {"system": "curriqunet", "host": "https://a.curriqunet.com/",
                                             "at": "2026-12-18T03:38:13Z", "rows": [{"parsed_from": "text"}]}}
root = _fixture([_rec("A College", "none_found"), _rec("B College", "blocked"), _rec("C College", "on_hold_by_ruling"),
                 _rec("D College", "none_found"), _rec("E College", "unknown"),
                 _rec("F College", "route_found_not_built", method="pdf_parse")],
                {"course_outcomes_a_100.json": _receipt("A College", 30),
                 "course_outcomes_b_101.json": _receipt("B College", 30, run="101"),
                 "course_outcomes_c_102.json": _receipt("C College", 30, run="102"),
                 "course_outcomes_d_103.json": _receipt("D College", 3, run="103"),
                 "course_outcomes_e_104.json": _receipt("E College", 30, run="104", error="timeout"),
                 "course_outcomes_f_105.json": _receipt("F College", 30, run="105", host="f_handover")},
                {"A College": {"slos": 25}, "C College": {"slos": 25}, "D College": {"slos": 3}, "E College": {"slos": 9},
                 "F College": {"slos": 25}}, READ)
reg, changes, left = PR.plan(root)
changed = {w["college"]: new for _, new, w in changes}
why_left = {s["college"]: s["why"] for s in left}
check("a record behind a receipt and a live count is rewritten as loaded",
      changed.get("A College", {}).get("path_state") == "loaded_and_repeatable", changed)
check("a record with no method takes its method, source and read date from the receipt's read file",
      changed.get("A College", {}).get("method") == "html_reader"
      and "a.curriqunet.com" in changed["A College"].get("source_url_or_location", "")
      and changed["A College"].get("last_run_date") == "2026-12-18", changed.get("A College"))
check("a receipt alone never marks a college loaded: no live count, the record is left and named",
      "B College" not in changed and "counts none collected" in why_left.get("B College", ""), why_left)
check("a record a ruling holds is left as written", "C College" not in changed and "C College" in why_left, why_left)
check("a few rows in a receipt (a misfiled row, a small reread) mark no college loaded",
      "D College" not in changed and "marks no college loaded" in why_left.get("D College", ""), why_left)
check("a receipt with an error is not read", "E College" not in changed and "E College" not in why_left, (changed, why_left))
check("a hand-over load reads loaded_one_off and manual, and keeps the method the record had",
      changed.get("F College", {}).get("path_state") == "loaded_one_off"
      and changed["F College"].get("automation_level") == "manual" and "method" not in changed["F College"], changed.get("F College"))
PR.apply(reg, changes)
a = next(r for r in reg["records"] if r["college"] == "A College")
check("the rewrite keeps the before values and the record's notes",
      a["from_receipts"]["before"].get("path_state") == "none_found" and a["from_receipts"]["before"].get("method") == "none"
      and a["notes"] == "kept" and a["collected"] is None and any("course_outcomes_a_100.json" in e for e in a["evidence"]), a)
json.dump(reg, open(os.path.join(root, PR.REGISTRY), "w"), indent=1)
check("a second run changes nothing", PR.plan(root)[1] == [], PR.plan(root)[1])
# A college whose SLOs stand in its own reports (Cerritos, one a subject; Cañada, two a department, S881): the filed read's
# own head, as its load's receipt will name it.
filed = json.load(open(os.path.join(PR.ROOT, "kb/course_outcomes/canada_slo_reports/read_53134658857_p1of1.json"), encoding="utf-8"))
root = _fixture([_rec("Cañada College", "none_found")], {"course_outcomes_canada_1.json": _receipt("Cañada College", 30)},
                {"Cañada College": {"slos": 25}}, {"kb/course_outcomes/x/read_1.json": filed})
_, changes, left = PR.plan(root)
check("a load of a college's SLO reports gives its record the reports' page and their reader",
      [(w["college"], new["method"], new["path_state"]) for _, new, w in changes]
      == [("Cañada College", "pdf_parse", "loaded_and_repeatable")] and left == []
      and "canadacollege.edu/assessmentsloplo/plos.php" in changes[0][1]["source_url_or_location"], (changes, left))
# One unknown system names its own record and holds back no other: on 2026-12-31 a hand-over nobody had added to SYSTEMS
# stopped the whole step while the loads of 19 more colleges waited behind it.
root = _fixture([_rec("A College", "none_found"), _rec("B College", "none_printed")],
                {"course_outcomes_a_100.json": _receipt("A College", 30),
                 "course_outcomes_b_101.json": _receipt("B College", 30, run="101", reads=("kb/course_outcomes/x/read_2.json",))},
                {"A College": {"slos": 25}, "B College": {"slos": 25}},
                dict(READ, **{"kb/course_outcomes/x/read_1.json": {"system": "a_new_system", "rows": []},
                              "kb/course_outcomes/x/read_2.json": READ["kb/course_outcomes/x/read_1.json"]}))
reg, changes, left = PR.plan(root)
check("a read system the step does not know leaves its record as written and names it: no method is guessed",
      [s.get("unknown_system") for s in left if s["college"] == "A College"] == ["a_new_system"]
      and not any(w["college"] == "A College" for _, _, w in changes), (changes, left))
check("the other colleges' records are still brought up to date", [w["college"] for _, _, w in changes] == ["B College"], changes)
here = PR.ROOT
PR.ROOT = root
try:
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        codes = [PR.main([]), PR.main(["--check"])]
finally:
    PR.ROOT = here
after = {r["college"]: r["path_state"] for r in json.load(open(os.path.join(root, PR.REGISTRY)))["records"]}
check("the run writes what it knows, says the system's name and ends with exit 1",
      codes == [1, 1] and after == {"A College": "none_found", "B College": "loaded_and_repeatable"}
      and "a_new_system" in out.getvalue(), (codes, after))
# A hand-over is a system like the others, and its read file names the file and the parser.
root = _fixture([_rec("H College", "none_found")],
                {"course_outcomes_h_100.json": _receipt("H College", 30, host="h_handover")}, {"H College": {"slos": 25}},
                {"kb/course_outcomes/x/read_1.json": {"system": "handover", "host": "handover:x", "at": "2026-12-21T20:49:22Z", "rows": [],
                                                      "source": {"file": "kb/course_outcomes/x/h.csv", "parser": "kb/course_outcomes/x/parse_h.py"}},
                 "kb/course_outcomes/x/parse_h.py": {}, "kb/_course_outcomes_load.py": {}})
h = PR.plan(root)[1][0][1]
check("a hand-over takes its own file and parser, and reads loaded_one_off",
      h["path_state"] == "loaded_one_off" and h["method"] == "handover_manual"
      and h["source_url_or_location"].startswith("kb/course_outcomes/x/h.csv ; read file ")
      and h["reader_path"] == ["kb/course_outcomes/x/parse_h.py", "kb/_course_outcomes_load.py"], h)
# A reader drafted as "(not built)" gives way to the one that read the college, loaded record or not.
built = [dict(_rec("L College", "loaded_and_repeatable", method="pdf_parse"), reader_path=["(not built) a draft"], blockers=["a rule to keep"],
              from_receipts={"receipt": "old", "before": {"path_state": "blocked"}}),
         dict(_rec("N College", "route_found_not_built", method="api"), reader_path=["(not built)"], blockers=["a rule to keep"]),
         dict(_rec("K College", "loaded_and_repeatable", method="api"), reader_path=["kb/a_reader.py"])]
root = _fixture(built, {"course_outcomes_%s_100.json" % c.lower(): _receipt(c + " College", 30) for c in "LNK"},
                {c + " College": {"slos": 25} for c in "LNK"}, dict(READ, **{"kb/_course_outcomes_load.py": {}}))
reg, changes, left = PR.plan(root)
PR.apply(reg, changes)
got = {r["college"][0]: r for r in reg["records"]}
check("a record that says its reader is not built takes the reader that read it, and keeps its blockers",
      all(got[c]["reader_path"] == ["kb/_course_outcomes_load.py"] and got[c]["method"] == "html_reader"
          and got[c]["blockers"] == ["a rule to keep"] for c in "LN")
      and got["N"]["path_state"] == got["L"]["path_state"] == "loaded_and_repeatable", got)
check("a loaded record keeps the first before value of each field, and one with a built reader is not touched",
      got["L"]["from_receipts"]["before"] == dict(got["L"]["from_receipts"]["before"], path_state="blocked", method="pdf_parse")
      and "path_state" in got["L"]["from_receipts"]["before"] and "from_receipts" not in got["K"], got["L"].get("from_receipts"))
root = _fixture([_rec("A College", "none_found")], {}, {})
try:
    PR.plan(root)
    stopped = False
except SystemExit:
    stopped = True
check("Commons data with no colleges stops the step: an unreadable live count is never read as zero", stopped)
tree = json.load(open(os.path.join(ROOT, PR.REGISTRY), encoding="utf-8"))
built = [r for r in tree["records"] if r.get("from_receipts")]
bad = [(r["college"], r["data_type"]) for r in built
       if r["path_state"] not in PR.LOADED or not os.path.exists(os.path.join(ROOT, r["from_receipts"]["receipt"]))
       or r["method"] in PR.NO_METHOD or "path_state" not in r["from_receipts"]["before"]]
check("every record the step rewrote names a receipt in the tree, a method and its before state", built and not bad, bad)
check("the step writes the registry in the format it is committed in",
      json.dumps(tree, indent=1) == open(os.path.join(ROOT, PR.REGISTRY), encoding="utf-8").read())

print("\n%d/%d checks passed" % (len(results) - len(failed), len(results)))
sys.exit(1 if failed else 0)
