#!/usr/bin/env python3
"""kb/_vcccd_course_search_read.py: Ventura, Moorpark and Oxnard outlines from the district's course search (S880, #4449).

WHAT THIS GUARDS, on three outlines and one list saved from the live search on 2026-12-27 (tests/fixtures/vcccd/; no
live call here):
  (1) outcomes and objectives as printed: Ventura ACCT V01A 3 and 16, Moorpark ACCT M01 3 and 14, Oxnard ACCT R101 5
      and 17; words an edit struck out are never read as current; sub-items stay with their item; "N/A" is no outcome;
  (2) the terms: robots.txt is asked first, once, and a closed path is refused before any request; a 401, 403, 429 or a
      challenge stops the run at once, with no second try; a 500 is tried again; only the course search is ever asked;
  (3) a college's read asks only the record courses the search lists, a common course number and a noncredit course
      among them (the first draft kept the college's own letter and dropped 91 of Ventura's 1,073), files each with
      confidence 85 and the flag, names the record courses the search lacks, and says when a refusal cut it short;
  (4) the loader posts every SLO and objective row of a filed read and skips none;
  (5) an outline that names another college loads nothing;
  (7) an editor's note, a line that reads DELETE, is filed as no objective, and the row records it (Moorpark's DES M126
      and PHTC M33 each printed two; S880).
Run from repo root: python3 tests/vcccd_course_search_read_test.py
"""
import importlib.util
import json
import os
import sys
import tempfile
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FIX = os.path.join(HERE, "fixtures", "vcccd")
results = []


def check(name, ok, detail=""):
    results.append((name, bool(ok), detail))


def mod(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, "kb", file))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


V, L = mod("vcccd", "_vcccd_course_search_read.py"), mod("outcomes_load", "_course_outcomes_load.py")
raw = lambda n: open(os.path.join(FIX, n), "rb").read()
outline = lambda c: json.loads(raw("detail_%s.json" % c))

for code, slos, objs in (("ACCT_V01A", 3, 16), ("ACCT_M01", 3, 14), ("ACCT_R101", 5, 17)):
    d = outline(code)
    a, b = V.items_of(d["student_learning_outcomes"]), V.items_of(d["course_objectives"])
    check("(1) %s prints %d outcomes and %d objectives" % (code, slos, objs), (len(a["items"]), len(b["items"])) == (slos, objs),
          (len(a["items"]), len(b["items"])))
got = V.items_of('<ol><li>Weld <span class="diffdeleted">a</span><span class="diffadded">one</span> joint</li><li><del>Old</del></li></ol>')
check("(1) struck-out words are left out and noted", got["items"] == ["Weld one joint"] and got["struck"], got)
got = V.items_of("<ul><li>Two parts:<ul><li>a. first</li><li>b. second</li></ul></li><li>N/A</li><li>Third</li></ul>")
check("(1) sub-items stay with their item, and N/A is no outcome", got["items"] == ["Two parts: first; second", "Third"], got)
got = V.items_of("<p>1. Alpha<br/>2. Beta</p>")
check("(1) a field with no list splits at its line breaks", got["items"] == ["Alpha", "Beta"], got)
got = V.items_of("<p>Read</p><ul><li>One</li></ul>")
check("(1) words before the list are its lead, never an outcome", got["items"] == ["One"] and got["lead"] == "Read", got)


class Host:
    """A stand-in for the search: what it answers, and what it was asked."""

    def __init__(self, robots=None, refuse_after=None, status=403, headers=None, fail_first=0):
        self.asked, self.robots, self.after = [], robots if robots is not None else raw("robots.txt"), refuse_after
        self.status, self.headers, self.fail = status, headers or {}, fail_first

    def __call__(self, url, body=None):
        self.asked.append((url, json.loads(urllib.parse.unquote(body.decode())) if body else None))
        if url.endswith("/robots.txt"):
            return 200, {}, self.robots
        if self.fail:
            self.fail -= 1
            return 500, {}, b""
        n = sum(1 for u, _ in self.asked if "route=details" in u)
        if self.after is not None and n > self.after:
            return self.status, self.headers, b""
        if "route=search" in url:
            d = json.loads(raw("search_subject_ACCT.json"))
            d["results"] += [{"key": "900", "code": "ENGL C1000", "title": "Academic Reading and Writing"},
                             {"key": "901", "code": "ESL N100A", "title": "Beginning ESL"}]
            return 200, {}, json.dumps(d).encode()
        key = self.asked[-1][1]["key"]
        name = {"key:42": "ACCT_M01", "key:55": "ACCT_R101", "key:64": "ACCT_V01A"}.get(key, "ACCT_V01A")
        return 200, {}, raw("detail_%s.json" % name)


def reader(host):
    return V.Reader(delay=0, opener=host, sleep=lambda s: None)


h = Host()
r = reader(h)
r.search([{"field": "col", "value": "3"}])
r.details("key:64", "key:64")
check("(2) robots.txt is asked first, once", [u.endswith("/robots.txt") for u, _ in h.asked] == [True, False, False], h.asked)
check("(2) the request names the term and the course", h.asked[2][1] == {"group": "key:64", "key": "key:64", "srcdb": "202607", "matched": "key:64"}, h.asked[2])
h = Host(robots=b"User-agent: *\nDisallow: /course-search/\n")
try:
    reader(h).details("key:64", "key:64")
    check("(2) a path robots.txt closes is never asked", False, "no stop")
except V.Stopped:
    check("(2) a path robots.txt closes is never asked", len(h.asked) == 1, h.asked)
for status, headers in ((401, {}), (403, {}), (429, {}), (202, {"x-amzn-waf-action": "challenge"})):
    h = Host(refuse_after=0, status=status, headers=headers)
    try:
        reader(h).details("key:64", "key:64")
        check("(2) HTTP %s stops the run" % status, False, "no stop")
    except V.Stopped:
        check("(2) HTTP %s stops the run at once, with no second try" % status, len(h.asked) == 2, len(h.asked))
h = Host(fail_first=1)
check("(2) a 500 is tried again", reader(h).details("key:64", "key:64")["status"] == 200 and len(h.asked) == 3, len(h.asked))
try:
    reader(Host()).ask("/js/lfjs.js")
    check("(2) only the course search is ever asked", False, "asked")
except SystemExit:
    check("(2) only the course search is ever asked", True)

real = V._load
RECORDS = {"ventura": {"ACCT V01A", "ACCT V01B", "ACCT V999", "ENGL C1000", "ESL N100A"}, "moorpark": {"ACCT M01"}, "oxnard": {"ACCT R101"}}


def fake(name, file):
    m = real(name, file)
    if name == "simple_syllabus_read":
        m.record_codes = lambda slug: RECORDS[slug]
    return m


V._load = fake
with tempfile.TemporaryDirectory() as tmp:
    s = V.read_college(reader(Host()), "ventura", "123456789", None, tmp)
    path = os.path.join(tmp, "vcccd_ventura", "read_123456789_p1of1.json")
    d = json.load(open(path))
    codes = [x["code"] for x in d["rows"]]
    check("(3) only the record courses the search lists are asked", codes == ["ACCT V01A", "ACCT V01B", "ENGL C1000", "ESL N100A"], codes)
    check("(3) a record course the search lacks is named", d["gaps"]["codes"] == ["ACCT V999"], d["gaps"])
    check("(3) the form's date placeholder is no date", V.date_of("MM/DD/YYYY") is None and V.date_of("09/16/2025") == "09/16/2025")
    check("(3) every row carries confidence 85 and the flag", all(x["confidence"] == 85 and V.FLAG in x["flags"] for x in d["rows"]))
    check("(3) the description and the control number come along", d["rows"][0]["control_number"] == "CCC000650000" and d["rows"][0]["description"].startswith("This course explores"), d["rows"][0]["description"])
    rows, skipped = L.rows_from([path])[:2]
    kinds = sorted(x.get("kind") for x in rows)
    check("(4) the loader posts every outcome and objective row and skips none", kinds == ["objective"] * 4 + ["slo"] * 4 and not skipped, (kinds, skipped))
    s = V.read_college(reader(Host(refuse_after=1)), "ventura", "123456780", None, tmp)
    d = json.load(open(os.path.join(tmp, "vcccd_ventura", "read_123456780_p1of1.json")))
    check("(3) a read a refusal cut short keeps what it holds and says so", len(d["rows"]) == 1 and d["complete"] is False and "403" in d["stopped"], (len(d["rows"]), d["complete"]))
    V.read_college(reader(Host()), "oxnard", "123456781", None, tmp)

    class Noted(Host):
        """The same search, with an editor's note on the last line of every objective list."""

        def __call__(self, url, body=None):
            status, headers, out = super().__call__(url, body)
            if "route=details" in url:
                out = json.dumps({**json.loads(out), "course_objectives": "<ol><li>Edit a print</li><li>DELETE</li></ol>"}).encode()
            return status, headers, out
    V.read_college(reader(Noted()), "moorpark", "123456782", None, tmp)
    path = os.path.join(tmp, "vcccd_moorpark", "read_123456782_p1of1.json")
    d = json.load(open(path))
    noted = d["rows"][0]
    check("(7) an editor's note is no objective, and the row records it", noted["objectives"] == ["Edit a print"]
          and noted["page_words"] == {"objective": {"editor": ["DELETE"]}} and len(noted["outcomes"]) == 3
          and noted["objectives_fingerprint"] == L.fingerprint(["Edit a print"]), noted["objectives"])
    rows, skipped = L.rows_from([path])[:2]
    check("(7) the load files the same list", [x["outcomes"] for x in rows if x["kind"] == "objective"] == [["Edit a print"]] and not skipped, skipped)
    row = V.row_of({"code": "ACCT R101", "title": "x"}, 200, outline("ACCT_V01A"), "oxnard", "ACCT R101", "k", real("simple_syllabus_read", "_simple_syllabus_read.py"))
    check("(5) an outline that names another college loads nothing", "Ventura College" in (row["why_none"] or ""), row["why_none"])

# (6) One refused line costs one line, never a college's read (run 52112888985 lost 853 Moorpark pages to one sentence).
SS = V._load("simple_syllabus_read", "_simple_syllabus_read.py")
good, bad = "Perform a short study", "create studies that meet requirements presented by the instructor:"
two = [{"code_printed": "DANC M12B", "outcomes": [good, "Move in time"], "objectives": [bad, "Name three steps"], "flags": ["f"],
        "shape": "list", "fingerprint": "x", "objectives_fingerprint": "y"},
       {"code_printed": "ART M10", "outcomes": ["Draw"], "objectives": [], "flags": ["f"], "shape": "paragraph", "fingerprint": "z",
        "objectives_fingerprint": None}]
held = V.withhold(two, SS)
check("(6) the refused line is taken out, its row flagged, the rest kept", held == [("DANC M12B", 1)] and two[0]["objectives"] == ["Name three steps"]
      and two[0]["outcomes"] == [good, "Move in time"] and two[0]["flags"] == ["f", V.WITHHELD] and two[0]["objectives_fingerprint"] != "y", two[0])
check("(6) a row with nothing refused is unchanged", two[1]["flags"] == ["f"] and two[1]["fingerprint"] == "z", two[1])
SS.person_free(two)
leaks = [{"code_printed": "X 1", "outcomes": ["Email jo@college.edu", "Instructor: Jo Doe", "Meets with Dr. Doe weekly", "Weld a joint"], "objectives": [],
          "flags": [], "shape": "list", "fingerprint": "x", "objectives_fingerprint": None}]
check("(6) an email, a schedule label and a titled name are still never filed", V.withhold(leaks, SS) == [("X 1", 3)] and leaks[0]["outcomes"] == ["Weld a joint"], leaks)

fails = [x for x in results if not x[1]]
for name, ok, detail in results:
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  -> %s" % (detail,)))
print("%d/%d checks passed" % (len(results) - len(fails), len(results)))
sys.exit(1 if fails else 0)
