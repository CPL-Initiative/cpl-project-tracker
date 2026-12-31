#!/usr/bin/env python3
"""A sister college's learning outcomes, for a course whose own college has none on file (Sam, 2026-12-29).

Sam: "Madera is state center district; I wonder if they share courses with fcc or Clovis or Reedley?", and on the plan to
show Reedley's outcomes on Madera's course, labeled as Reedley's, until Madera prints its own: "Sounds like a great plan".

WHAT IT WRITES. kb/sister_outcomes.json: for a course with no learning outcomes of its own on file, the college of the same
district that teaches the course under the same number, how alike the two catalog descriptions are, and how often the two
colleges' outcomes agree on the courses where both print them. It holds no outcome: the page reads the sister college's own
row, so nothing is copied and nothing goes stale. A college's own outcomes always come first; the page looks here only when
it finds none.

WHAT DECIDES. A shared description does not mean shared outcomes: the three San Diego colleges teach 801 courses under one
description and agree on the outcomes of 3. So the agreement is measured, for the two colleges and for descriptions that
alike, and a course is listed only where at least SHOW of 100 agree. That measure is the confidence the page shows.

    python3 kb/_sister_outcomes.py --sql                      the reads to run: every learning outcome of the shared districts
    python3 kb/_sister_outcomes.py --build ROWS.json ...      write the file from those answers
    python3 kb/_sister_outcomes.py --live                     the same, reading the table itself (cer-procedures.yml, each night)
    python3 kb/_sister_outcomes.py --check                    the file keeps its own rules (no reads)
"""
import argparse
import datetime
import difflib
import json
import os
import re
import sys
import urllib.parse
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = "kb/sister_outcomes.json"
DISTRICTS = "kb/reference/ccc_coll_dist_2025.json"
COURSES = "kb/reference/coci_course_list.xlsx"
SHOW = 50          # the page shows a sister's outcomes where at least this many of 100 agree
PAIRS = 20         # a measure rests on at least this many courses with outcomes at both colleges
LINE = 0.85        # two outcomes say the same thing at this likeness
LIST = 0.80        # two lists agree when this share of each has its like in the other
BANDS = ((100, "100"), (90, "90 to 99"), (80, "80 to 89"), (70, "70 to 79"))

# What a catalog adds around a description: the courses to take first, and a number the course had before.
TAIL = re.compile(r"\(?\b(?:pre-?requisites?|co-?requisites?|advisor(?:y|ies)|formerly|limitations? on enrollment)\b[^.)]*[.)]?", re.I)


def words(text):
    return re.sub(r"[^a-z0-9]+", " ", str(text or "").lower()).strip()


def number(code):
    """A course number as every list spells it alike: ESL 315G, ESL-315G and ESL315G."""
    return re.sub(r"[^A-Z0-9]", "", str(code or "").upper())


def college_key(name):
    return " ".join(w for w in words(name).split() if w not in ("college", "community", "of", "the", "at"))


def alike(a, b):
    """How alike two descriptions are, 0 to 100, their requisites left out. 100 is word for word."""
    p, q = words(TAIL.sub(" ", a or "")), words(TAIL.sub(" ", b or ""))
    if not p or not q:
        return 0
    if p == q:
        return 100
    m = difflib.SequenceMatcher(None, p, q, autojunk=False)
    return 0 if m.real_quick_ratio() < 0.7 or m.quick_ratio() < 0.7 else min(99, int(100 * m.ratio()))


def band(n):
    return next((name for low, name in BANDS if n >= low), None)


def agree(one, two):
    """True when two lists of outcomes say the same: LIST of each has its like in the other."""
    a, b = [w for w in map(words, one) if w], [w for w in map(words, two) if w]
    if not a or not b:
        return False
    if a == b:
        return True

    def share(x, y):
        return sum(any(difflib.SequenceMatcher(None, i, j, autojunk=False).ratio() >= LINE for j in y
                       if abs(len(i) - len(j)) < 0.4 * max(len(i), len(j), 1)) for i in x) / len(x)
    return share(a, b) >= LIST and share(b, a) >= LIST


def shared_districts():
    """{district: {college key: the state's name}} for the districts with more than one college."""
    out = defaultdict(dict)
    for c in json.load(open(os.path.join(ROOT, DISTRICTS)))["colleges"]:
        out[c["district"]][college_key(c.get("map_college") or c["college_name"])] = c["college_name"]
    return {d: m for d, m in out.items() if len(m) > 1}


def names_read():
    """Each college of a shared district by every name the table may hold it under: the state still lists Madera Community College
    and West Hills College Coalinga, and the table says Madera College and Coalinga College."""
    shared = shared_districts()
    return sorted(sorted({c["college_name"], (c.get("map_college") or c["college_name"]).strip()})
                  for c in json.load(open(os.path.join(ROOT, DISTRICTS)))["colleges"] if c["district"] in shared)


def course_list():
    """{college key: {number: (code as printed, description)}} and {college key: name}, from the state's course list."""
    from openpyxl import load_workbook
    out, names = defaultdict(dict), {}
    book = load_workbook(os.path.join(ROOT, COURSES), read_only=True)
    lines = book[book.sheetnames[0]].iter_rows(values_only=True)
    next(lines)
    for r in lines:
        if r[0]:
            k = college_key(r[0])
            names[k] = r[0]
            out[k][number("%s%s" % (r[2] or "", r[3] or ""))] = ("%s %s" % (r[2] or "", r[3] or ""), r[10])
    book.close()
    return out, names


PAGE = 1000        # the most rows one read of the table answers


def live_rows(get):
    """[[college, course code, outcomes]] for the shared districts, a college at a time, from the public table the page reads.
    A read that fails stops the run, so a college is never taken for one with no outcomes."""
    out = []
    for names in names_read():
        after = 0
        while True:
            got = get("/course_outcomes?" + urllib.parse.urlencode([
                ("select", "id,college,course_code,outcomes"), ("kind", "eq.slo"), ("college", "in.(%s)" % ",".join('"%s"' % n for n in names)), ("id", "gt.%d" % after),
                ("order", "id"), ("limit", str(PAGE))]))[0]
            out += [[r["college"], r["course_code"], r["outcomes"]] for r in got]
            if len(got) < PAGE:
                break
            after = got[-1]["id"]
    return out


def outcome_rows(paths):
    """{(college key, number): [outcomes]} and {college key: the name the table uses}, from the answers of --sql, or from
    the rows live_rows read."""
    out, names = {}, {}
    if paths and isinstance(paths[0], list):
        for college, code, outcomes in paths:
            if outcomes:
                out[(college_key(college), number(code))] = outcomes
                names[college_key(college)] = college
        return out, names
    for p in paths:
        text = open(p, encoding="utf-8").read()
        try:
            text = json.loads(text)["result"]
        except (ValueError, TypeError, KeyError):
            pass
        rows = json.loads(text[text.index("[{"):text.rindex("}]") + 2]) if "[{" in text else json.loads(text)
        for r in (list(rows[0].values())[0] if isinstance(rows[0], dict) else rows):
            if r[2]:
                out[(college_key(r[0]), number(r[1]))] = r[2]
                names[college_key(r[0])] = r[0]
    return out, names


def plan(districts, courses, rows):
    """The measures, and the courses each college could show from a sister college."""
    seen, pairs = defaultdict(lambda: [0, 0]), []
    for d, colleges in sorted(districts.items()):
        keys = sorted(k for k in colleges if k in courses)
        for i, a in enumerate(keys):
            for b in keys[i + 1:]:
                for n in sorted(set(courses[a]) & set(courses[b])):
                    like = alike(courses[a][n][1], courses[b][n][1])
                    where = band(like)
                    if not where:
                        continue
                    pairs.append((d, a, b, n, like, where))
                    one, two = rows.get((a, n)), rows.get((b, n))
                    if one and two:
                        same = agree(one, two)
                        for key in ((d, a + "|" + b, where), (d, "", where)):
                            seen[key][0] += 1
                            seen[key][1] += same

    def measure(d, a, b, where):
        for key in ((d, a + "|" + b, where), (d, "", where)):
            both, same = seen.get(key, (0, 0))
            if both >= PAIRS:
                return int(100 * same / both)
        return None

    best = defaultdict(dict)
    for d, a, b, n, like, where in pairs:
        for own, sister in ((a, b), (b, a)):
            if rows.get((own, n)) or not rows.get((sister, n)):
                continue
            m = measure(d, a, b, where)
            if m is None or m < SHOW:
                continue
            have = best[own].get(n)
            if not have or (m, like) > (have["agree"], have["alike"]):
                best[own][n] = {"from": sister, "alike": like, "agree": m}
    return seen, best


def build(paths):
    districts, (courses, state), (rows, table) = shared_districts(), course_list(), outcome_rows(paths)
    seen, best = plan(districts, courses, rows)
    out = {"_about": "Written by kb/_sister_outcomes.py. A course with no learning outcomes on file at its own college, and the "
                     "college of its district whose outcomes stand in for it. alike: how alike the two catalog descriptions "
                     "are, of 100. agree: of 100 shared courses described that alike, how many carry the same outcomes at both.",
           "as_of": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d"),
           "courses": {state[k]: {courses[k][n][0]: dict(v, **{"from": table[v["from"]]}) for n, v in sorted(m.items())}
                       for k, m in sorted(best.items())},
           "measured": [{"district": d, "colleges": " and ".join(state[x] for x in p.split("|")) if p else "all", "alike": w,
                         "both": n[0], "agree": n[1]} for (d, p, w), n in sorted(seen.items())]}
    was = json.load(open(os.path.join(ROOT, OUT), encoding="utf-8")) if os.path.exists(os.path.join(ROOT, OUT)) else None
    fault = refused(was, out)
    if fault:
        raise SystemExit("%s: not written. %s" % (OUT, fault))
    if was and {k: v for k, v in was.items() if k != "as_of"} == {k: v for k, v in out.items() if k != "as_of"}:
        return was     # the same facts keep their date, so a quiet night changes no file
    with open(os.path.join(ROOT, OUT), "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    return out


def listed(data):
    return sum(len(v) for v in data["courses"].values())


def refused(was, new):
    """Why a new file does not stand in the old one's place: a night that lists under half as many courses read too little."""
    if was and listed(new) * 2 < listed(was):
        return "It lists %d courses and the file on hand lists %d." % (listed(new), listed(was))
    return ""


def check(data=None):
    """What the file must keep: a sister in the same district, a measure at or over SHOW, never the college itself."""
    data = data or json.load(open(os.path.join(ROOT, OUT), encoding="utf-8"))
    home = {k: d for d, m in shared_districts().items() for k in m}
    wrong = []
    for college, listed in data["courses"].items():
        for code, v in listed.items():
            a, b = home.get(college_key(college)), home.get(college_key(v["from"]))
            if not a or a != b or college_key(college) == college_key(v["from"]):
                wrong.append("%s %s: %s is not another college of its district" % (college, code, v["from"]))
            if not SHOW <= v["agree"] <= 100 or not BANDS[-1][0] <= v["alike"] <= 100:
                wrong.append("%s %s: outside what the page shows (%s)" % (college, code, v))
    return wrong


def sql():
    names = [n for both in names_read() for n in both]
    for i in range(0, len(names), 14):
        listed = ", ".join("'%s'" % n.replace("'", "''") for n in names[i:i + 14])
        print("select json_agg(json_build_array(college, course_code, outcomes)) from public.course_outcomes "
              "where kind = 'slo' and college in (%s);\n" % listed)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--sql", action="store_true")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--build", nargs="+", metavar="ROWS")
    ap.add_argument("--live", action="store_true")
    a = ap.parse_args()
    if a.sql:
        return sql()
    if a.build or a.live:
        if a.live:
            import _build_pathways_index as page
            rows = live_rows(page.reader(*page.page_key()))
            print("%d outcome rows read" % len(rows))
        got = build(rows if a.live else a.build)
        for college, courses in got["courses"].items():
            print("%-34s %3d courses: %s" % (college, len(courses), ", ".join(
                "%d from %s" % (sum(v["from"] == s for v in courses.values()), s) for s in sorted({v["from"] for v in courses.values()}))))
    wrong = check()
    print("%s: %s" % (OUT, "%d fault%s" % (len(wrong), "" if len(wrong) == 1 else "s") if wrong else "keeps its rules"))
    for w in wrong[:10]:
        print("  " + w)
    sys.exit(1 if wrong else 0)


if __name__ == "__main__":
    main()
