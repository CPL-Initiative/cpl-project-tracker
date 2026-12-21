#!/usr/bin/env python3
"""The Adult Ed page's could-adopt build (kb/_build_adult_ed_could_adopt.py).

S857: a builder's exhibit id holding "&" ("MAPICI-H&RB-1-001", H&R Block) was read from its MAP link, which cuts the id
at the "&", so Tax preparer matched no credential. The builder row's own id (its fifth field) is read first.

Run from the repo root: python3 tests/adult_ed_could_adopt_test.py
"""
import os
import sys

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
print("\n%s" % ("all checks passed" if not fails else "%d failed" % fails))
sys.exit(1 if fails else 0)
