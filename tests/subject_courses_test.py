#!/usr/bin/env python3
"""kb/_build_subject_courses.py: a college's courses under each local subject code (S700, #3655 item 3; Sam,
2026-11-21: credit and noncredit apart).

Failure modes: a course counted twice because the catalog and the state list write its number differently; a
catalog-only course given a band nobody recorded; the enhanced-funding noncredit letter read as a third band; a
title taken from the state list where the catalog prints one; a subject matched loosely; a rerun that writes other bytes;
a committed file the build would rewrite; a course grouped by the letters of its card's number when that card's common
subject has moved (COBIx on #6179, 2027-01-01).

Run from repo root: python3 tests/subject_courses_test.py
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _build_subject_courses as B  # noqa: E402

results = []


def check(name, cond):
    results.append(bool(cond))
    print(("  ok  " if cond else "FAIL  ") + name)


STATE = [[0, "C1", "math ", "022A", "ALGEBRA LAB", 1, "C", "", "MATH 151", "", "MATH M1001"],
         [0, "C2", "MATH", "300", "Math Lab", 0, "N", "", "", "", ""],
         [0, "C3", "MATH", "301", "Math Lab II", 0, "E", "", "", "", ""],
         [0, "C4", "MATHS", "1", "Other Subject", 3, "C", "", "", "", ""]]
CAT = [{"subject": "MATH", "code": "MATH 22A", "title": "Algebra Lab", "units": "1"},
       {"subject": "MATH", "code": "MATH 9", "title": "Topics", "units": "2"},
       {"subject": "ES/A", "code": "ES/A 101", "title": "Yoga", "units": "1"}]
d = B.build_college("Alpha College", "alpha", CAT, STATE)
M = {r[0]: dict(zip(d["columns"], r)) for r in d["codes"]["MATH"]}
check("a course is one row where the catalog and the state list write its number apart (22A and 022A)", len(d["codes"]["MATH"]) == 4 and M["022A"]["listed"] == "Both")
check("the title is the catalog's where the catalog lists the course", M["022A"]["title"] == "Algebra Lab" and M["300"]["title"] == "Math Lab")
check("the state list's N and E stay apart: noncredit and noncredit enhanced", M["300"]["band"] == "N" and M["301"]["band"] == "E" and M["022A"]["band"] == "C")
check("a catalog-only course has no band: none is guessed", M["9"]["band"] == "" and M["9"]["listed"] == "Catalog")
check("C-ID, CCN and M-ID are the state list's", M["022A"]["cid"] == "MATH 151" and M["022A"]["mid"] == "MATH M1001")
check("a subject is matched exactly after trimming and upper-casing, nothing looser", "MATHS" in d["codes"] and len(d["codes"]["MATHS"]) == 1)
check("a code that holds a slash keeps its number", d["codes"]["ES/A"][0][0] == "101")
check("rows run in number order", [r[0] for r in d["codes"]["MATH"]] == ["9", "022A", "300", "301"])
check("S756: a state-list course carries its control number and its TOP code alone", M["022A"]["control"] == "C1" and M["9"]["control"] == ""
      and B.top_code("1701.00: Mathematics, General") == "1701.00" and "cip" in d["columns"] and M["022A"]["cip"] == "")
check("two builds write the same bytes", B.dump(d) == B.dump(B.build_college("Alpha College", "alpha", list(CAT), list(STATE))))
import json  # noqa: E402
import tempfile  # noqa: E402

# The card's common subject today: what the Courses list shows, else a person's answer, else the minted record's.
with tempfile.TemporaryDirectory() as tree:
    def put(path, doc, head=""):
        os.makedirs(os.path.dirname(os.path.join(tree, path)) or tree, exist_ok=True)
        with open(os.path.join(tree, path), "w", encoding="utf-8") as f:
            f.write(head + json.dumps(doc) + (";\n" if head else ""))
    put(B.MINTED[0], {"courses": {"AGAS M1001": {"discipline": "Agriculture"}, "MATH M1001": {"discipline": "Mathematics"}, "MATH M1002": {"discipline": "Mathematics"},
                                  "MATH M1003": {"discipline": None}, "MATH M1004": {"discipline": "No Such Subject"}}})
    put(B.MINTED[1], {"courses": {"MATH M1005": {"discipline": "Mathematics"}}})
    put(B.CURATED, {"curations": {"MATH M1001": {"discipline": "Statistics"}, "MATH M1002": {"reviewed_by": "x"}, "MATH M1005": {"discipline": "Statistics"}}})
    put(B.SHOWN, {"rows": [{"id": "AJ 110", "disc": "Administration of Justice"}, {"id": "MATH M1005", "disc": "Agriculture"}, {"id": "HOSP 120", "disc": None}]}, "/* x */\nwindow.X = ")
    put(B.CANONICAL, {"disciplines": {n: {"canonical_subj4": c} for n, c in (("Agriculture", "AGRI"), ("Mathematics", "MATH"), ("Statistics", "STAT"), ("Administration of Justice", "CRIM"))}})
    S = B.card_subjects(tree)
check("a card's subject is the one it is under today, whatever letters its number carries: an older M-ID and a C-ID", S["AGAS M1001"] == "AGRI" and S["AJ 110"] == "CRIM")
check("a person's answer outranks the minted record, and what the Courses list shows outranks both", S["MATH M1001"] == "STAT" and S["MATH M1002"] == "MATH" and S["MATH M1005"] == "AGRI")
check("a card with no common subject, or one that has no code, is left out", not {"MATH M1003", "MATH M1004", "HOSP 120"} & set(S))
e = B.build_college("Alpha College", "alpha", CAT, STATE, subjects={"MATH M1001": "STAT"})
at, E = e["columns"].index("subject"), {r[0]: dict(zip(e["columns"], r)) for r in e["codes"]["MATH"]}
check("a course carries its card's subject, and a course on no card carries none", E["022A"]["subject"] == "STAT" and E["300"]["subject"] == "" and E["9"]["subject"] == "")
with tempfile.TemporaryDirectory() as tree:
    def same(doc):
        with open(os.path.join(tree, "a.json"), "w", encoding="utf-8") as f:
            f.write(B.dump(doc))
        return B.current(os.path.join(tree, "a.json"), e)
    bare = dict(e, columns=e["columns"][:at], codes={k: [r[:at] for r in v] for k, v in e["codes"].items()})
    check("a subject that moved leaves a file current for --check, since the daily build writes it; a changed title, or no such column, does not",
          same(e) and same(d) and not same(B.build_college("Alpha College", "alpha", [dict(CAT[0], title="Algebra")] + CAT[1:], STATE)) and not same(bare))

docs = B.build(ROOT)
stale = [s for s, doc in docs.items() if not B.current(os.path.join(ROOT, B.OUT_DIR, s + ".json"), doc)]
check("every committed file is the one the build would write (%d colleges)" % len(docs), len(docs) >= 16 and not stale)
cards, blank = 0, 0
for doc in docs.values():
    m, s = doc["columns"].index("mid"), doc["columns"].index("subject")
    for rows in doc["codes"].values():
        cards += sum(1 for r in rows if r[m])
        blank += sum(1 for r in rows if r[m] and not r[s])
check("fewer than 1 in 50 courses on a card has no common subject to show (%d of %d)" % (blank, cards), cards > 50000 and blank * 50 < cards)
listed = [c["slug"] for c in json.load(open(os.path.join(ROOT, B.TITLES), encoding="utf-8"))["colleges"]]
check("S756: every college the Subjects page lists has its course file, so no panel answers 404 (%d)" % len(listed),
      len(listed) > 100 and all(sl in docs for sl in listed))
check("no file is filed for a college the build does not name", sorted(f[:-5] for f in os.listdir(os.path.join(ROOT, B.OUT_DIR))) == sorted(docs))

print("%d/%d checks passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
