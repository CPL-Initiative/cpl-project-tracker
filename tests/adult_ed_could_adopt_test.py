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
# The exhibits to adopt follow MAP too (S881): one for each college, the page's own rows first and in their place.
core = {"regionColleges": {"Inland Empire/Desert": ["Norco", "Chaffey", "Riverside"], "Orange County": ["Fullerton"]},
        "fams": [{"id": "sec", "builders": [["Norco", "Inland Empire/Desert", "https://x/?Exhibit=MAP-1", "Security+", "MAP-1"]],
                  "credit": [["Chaffey", "Inland Empire/Desert", 0]], "potential": []},
                 {"id": "osha-10", "builders": [], "credit": [], "potential": []}, {"id": "none", "builders": []}]}
adoption = {"colleges": ["Norco College", "Chaffey College", "Fullerton College"], "credentials": {
    "Security+": {"a": {"0": [3, []], "1": [3, []]}, "c": {}, "x": [["MAP-1", "Security+", 3], ["MAP-0", "Prep for it", 3],
                  ["MAP-H&B", "Security+", 3], ["MAP-4", "Security+", 3], ["MAP-5", "Nobody's", 3]]},
    "OSHA 10 Card": {"a": {"2": [1, []]}, "c": {}, "x": [["MAP-O", "OSHA 10", 1]]}}}
catalog = {"colleges": [["Norco College"], ["Chaffey College"]],
           "credentials": [{"m": [["MAP-1", 0, ""], ["MAP-0", 1, ""], ["MAP-H&B", 1, ""], ["MAP-4", 0, ""]]}]}
rows, homeless = A.exhibits_to_adopt(core, adoption, catalog)
check("one exhibit for each college: its own row stays, and the one titled as the credential is joins", [r[0::4] for r in rows["sec"]] == [["Norco", "MAP-1"], ["Chaffey", "MAP-H&B"]], rows["sec"])
check("a MAP link spells out an id's &", rows["sec"][1][2] == A.MAP_PAGE % "MAP-H%26B", rows["sec"][1][2])
check("an exhibit with no college on file is counted, never dropped in silence", homeless == [("sec", "MAP-5")], homeless)
check("a credential joined by name takes its lone exhibit's one college", [r[0::4] for r in rows["osha-10"]] == [["Fullerton", "MAP-O"]], rows["osha-10"])
check("a credential MAP does not hold keeps an empty list", rows["none"] == [], rows["none"])
for f in core["fams"]:
    f["builders"] = rows[f["id"]]
credit = A.credit_lists(core, adoption)[0]
check("a college's name opens its own exhibit", credit["sec"] == [["Chaffey", "Inland Empire/Desert", 1], ["Norco", "Inland Empire/Desert", 0]], credit["sec"])
check("and OSHA 10 names the college that gives credit", credit["osha-10"] == [["Fullerton", "Orange County", 0]], credit["osha-10"])
check("a second run adds nothing", A.exhibits_to_adopt(core, adoption, catalog)[0] == rows)


# A class leaves a group whose license it does not lead to, and never leaves the page (found on Grossmont Adult School's page,
# 2026-12-30: a vocational nursing class read as leading to a psychiatric technician license, because the board that licenses
# both is named for both).
def cls(school, name, joint):
    return [school, name, "", "", joint, None, "", "", "1", ""]


LVN, DENTAL = cls("Grossmont Adult School", "Licensed Vocational Nurse (LVN)", "A"), cls("Mt. Diablo", "Dental Assistant", "B")
core = {"fams": [
    {"id": "psychiatric-technician", "programs": 2, "consortia": 2, "progs": [list(LVN), cls("Hacienda La Puente", "Psychiatric Technician", "C")]},
    {"id": "licensed-vocational-nurse", "programs": 1, "consortia": 1, "progs": [list(LVN)]},
    {"id": "radiologic-and-x-ray-technician", "programs": 3, "consortia": 2, "progs": [list(DENTAL), cls("Napa", "Dental X-ray", "B"), cls("Napa", "Limited X-ray Technician", "B")]},
    {"id": "dental-assistant-rda", "programs": 1, "consortia": 1, "progs": [list(DENTAL)]}]}
gone = A.refile(core)
by = {f["id"]: f for f in core["fams"]}
check("a vocational nursing class leaves the psychiatric technician group", [p[1] for p in by["psychiatric-technician"]["progs"]] == ["Psychiatric Technician"], by["psychiatric-technician"])
check("and stays in its own group", len(by["licensed-vocational-nurse"]["progs"]) == 1 and by["licensed-vocational-nurse"]["programs"] == 1)
check("a dental assistant class leaves the X-ray technician group", "Dental Assistant" not in [p[1] for p in by["radiologic-and-x-ray-technician"]["progs"]])
check("a class no other group holds stays, whatever its name", "Dental X-ray" in [p[1] for p in by["radiologic-and-x-ray-technician"]["progs"]])
check("the counts follow", (by["psychiatric-technician"]["programs"], by["psychiatric-technician"]["consortia"], by["radiologic-and-x-ray-technician"]["programs"], by["radiologic-and-x-ray-technician"]["consortia"]) == (1, 1, 2, 1), [(f["id"], f["programs"], f["consortia"]) for f in core["fams"]])
check("every move is named", sorted(g[0] for g in gone) == ["psychiatric-technician", "radiologic-and-x-ray-technician"], gone)
check("a second run moves nothing", A.refile(core) == [])
check("the words are for groups the page has", all(k in open(A.CORE, encoding="utf-8").read() for k in A.OTHER_LICENSE))

print("\n%s" % ("all checks passed" if not fails else "%d failed" % fails))
sys.exit(1 if fails else 0)
