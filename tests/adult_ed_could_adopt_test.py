#!/usr/bin/env python3
"""The Adult Ed page's could-adopt build (kb/_build_adult_ed_could_adopt.py).

S857: a builder's exhibit id holding "&" ("MAPICI-H&RB-1-001", H&R Block) was read from its MAP link, which cuts the id
at the "&", so Tax preparer matched no credential. The builder row's own id (its fifth field) is read first.

Run from the repo root: python3 tests/adult_ed_could_adopt_test.py
"""
import contextlib
import io
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _build_adult_ed_could_adopt as A  # noqa: E402

URL = "https://cpldashboardcccco.azurewebsites.net/insights/exhibit-courses?Exhibit=MAPICI-H&RB-1-001&View=NonMilitary"
fails = 0


def check(name, ok, got=None):
    global fails
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  got %r" % (got,)))
    fails += 0 if ok else 1


check("a MAP link cuts an id holding & (why the row's own id is read first)", A.exhibit_id(URL) == "MAPICI-H", A.exhibit_id(URL))
core = {"regionColleges": {"Inland Empire/Desert": ["Norco", "Chaffey"]},
        "fams": [{"id": "tax-preparer", "credit": [["Norco"]], "potential": [],
                  "builders": [["Norco", "Inland Empire/Desert", URL, "H&R Block Income Tax Preparation Certificate",
                                "MAPICI-H&RB-1-001"]]}]}
adoption = {"colleges": ["Chaffey College"],
            "credentials": {"H&R Block Income Tax Preparation Certificate": {
                "x": [["MAPICI-H&RB-1-001", "H&R Block", 4]], "c": {"0": [["ACCTGFS 453", "", 3]]}}}}
lists, rep = A.build(core, adoption)
check("the builder's own id finds the credential, and its could-adopt college is listed",
      [r[0] for r in lists["tax-preparer"]] == ["Chaffey"] and not rep["unmatched"], (lists, rep["unmatched"]))

# Get credit at (S881, 2026-12-30): the page's own list was written once, in November, so CompTIA Security+ read 1 college
# where the Credential Catalog had 25. It now holds the colleges MAP lists today, and each one that leaves is printed.
MAPX = "https://example.org/insights/exhibit-courses?Exhibit=MAPX-1-001"
core = {"regionColleges": {"Inland Empire/Desert": ["Norco", "Chaffey", "Riverside"], "Orange County": ["Fullerton"]},
        "fams": [{"id": "sec", "credit": [["Fullerton", "Orange County", 0], ["Riverside", "Inland Empire/Desert", 1]], "potential": [],
                  "builders": [["Fullerton", "Orange County", MAPX, "Security+", "MAPX-1-001"], ["Norco", "Inland Empire/Desert", MAPX, "Security+", "MAPX-1-001"]]},
                 {"id": "unfiled", "credit": [["Riverside", "Inland Empire/Desert", 0]], "potential": [],
                  "builders": [["Riverside", "Inland Empire/Desert", MAPX.replace("MAPX", "MAPZ"), "Z", "MAPZ-1-001"]]},
                 {"id": "none", "potential": [], "builders": []}]}
adoption = {"colleges": ["Chaffey College", "Fullerton College", "Norco College", "A College No Region Lists"],
            "credentials": {"CompTIA Security+": {"x": [["MAPX-1-001", "Security+", 3]],
                                                  "a": {"0": [3, []], "1": [3, []], "2": [3, []], "3": [3, []]}, "c": {"0": [["CIS 1", "", 3]]}}}}
credit, said = A.credit_lists(core, adoption)
check("every college that gives credit today is listed, each with an exhibit its name opens",
      credit["sec"] == [["Chaffey", "Inland Empire/Desert", 1], ["Fullerton", "Orange County", 0], ["Norco", "Inland Empire/Desert", 1]], credit["sec"])
check("a college MAP no longer lists leaves, and is printed", said["left"] == [("sec", "Riverside")], said["left"])
check("a credential whose exhibits nothing files keeps its list", credit["unfiled"] == [["Riverside", "Inland Empire/Desert", 0]], credit["unfiled"])
check("a college no region lists is printed, never dropped in silence", said["unplaced"] == ["A College No Region Lists"], said["unplaced"])
check("a credential with no exhibit has an empty list", credit["none"] == [], credit["none"])
core["fams"][0]["credit"] = credit["sec"]
check("a college that gives credit is never also listed as one that could adopt", A.build(core, adoption)[0]["sec"] == [], A.build(core, adoption)[0]["sec"])
check("a second run changes nothing", A.credit_lists(core, adoption)[0]["sec"] == credit["sec"])
# What the page counts from the lists follows them: 25 colleges gave credit for a credential filed under "only one".
nc = lambda college, title: [college, title, "", "", "", None, None, "", "", "", "", "", "", "", "", "nc"]
counted = {"totals": {"nc_own_credit": 9, "nc_own_could": 9, "ae": 5},
        "fams": [{"id": "many", "status": "thin", "credit": [["A", "", 0], ["B", "", 0]], "potential": [["C", "", [], []]], "progs": [nc("A", "x"), nc("C", "y"), nc("D", "z")]},
                 {"id": "one", "status": "adopt", "credit": [["A", "", 0]], "potential": [], "progs": [nc("A", "x"), nc("A", "w")[:-1] + ["ae"]]},
                 {"id": "no", "status": "adopt", "credit": [], "potential": [], "progs": []}]}
A.settle(counted)
check("each credential's status follows its count of colleges", [f["status"] for f in counted["fams"]] == ["adopt", "thin", "build"], [f["status"] for f in counted["fams"]])
check("the noncredit totals follow the lists, a program in two credentials counted once", counted["totals"] == {"nc_own_credit": 1, "nc_own_could": 1, "ae": 5}, counted["totals"])
# A short MAP export never empties the page: main() refuses when more than one pairing in ten would leave.
with tempfile.TemporaryDirectory() as d:
    was = (A.CORE, A.ADOPTION, sys.argv)
    A.CORE, A.ADOPTION, sys.argv = os.path.join(d, "core.json"), os.path.join(d, "adoption.json"), ["x"]
    core["fams"][0]["credit"] = [["Fullerton", "Orange County", 0], ["Riverside", "Inland Empire/Desert", 1]]
    json.dump(core, open(A.CORE, "w")); json.dump(adoption, open(A.ADOPTION, "w"))
    before = open(A.CORE).read()
    with contextlib.redirect_stdout(io.StringIO()) as said:
        code = A.main()
    check("a run that would take away more than one pairing in ten writes nothing", code == 3 and open(A.CORE).read() == before and "REFUSED" in said.getvalue(), code)
    A.CORE, A.ADOPTION, sys.argv = was
print("\n%s" % ("all checks passed" if not fails else "%d failed" % fails))
sys.exit(1 if fails else 0)
