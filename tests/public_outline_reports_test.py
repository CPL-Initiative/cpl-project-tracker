#!/usr/bin/env python3
"""Only a report the host's own list marks public is asked for (S881; kb/public_outline_reports.py).

A curriQunet or CurricUNET host lists each course's reports with a mark, IsPublicReport. The index took a report by its
title alone, in the order the host lists them, so a report marked otherwise could stand first under a like title. The
failures this guards:

  1. a report marked otherwise is addressed because its title fits, or because it comes first;
  2. a filed index hands the reader, the census or the queue an address whose report the host marks not public, or whose
     mark no filed index holds;
  3. a read starts where no report is public, or a course left out for that reason is dropped in silence;
  4. the queue offers a trial, a read or another report there, instead of a row that waits on the college;
  5. a second copy of the rule appears, or an index is opened for a read past it.

No network. Pure standard library; run from the repo root.
"""
import glob
import importlib.util
import io
import json
import os
import re
import sys
import tempfile
from contextlib import redirect_stdout

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load(name, *path):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, *path))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


PUB = load("public_outline_reports", "kb", "public_outline_reports.py")
IDX = load("course_outline_index", "kb", "_course_outline_index.py")
READ = load("course_outcomes_read", "kb", "_course_outcomes_read.py")
CENSUS = load("course_outline_census", "kb", "_course_outline_census.py")
QUEUE = load("next_slo_colleges", "scripts", "next_slo_colleges.py")
HUNTS = load("collect_hunts", "kb", "_collect_hunts.py")
results = []


def check(name, ok, why=""):
    results.append((name, bool(ok), why))


def write(root, rel, doc):
    path = os.path.join(root, *rel.split("/"))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(doc, f)
    return path


# A host's list for one course: two outline reports under like titles, the one it does not mark public first.
HOST = "https://north.curriqunet.com/"
FORM = "DynamicReports/AllFieldsReportByEntity/{course_id}?entityType=Course&reportId={report_id}"
CLOSED = {"Id": 71, "Title": "Course Outline Working Copy", "IsPublicReport": False}
OPEN = {"Id": 72, "Title": "Course Outline", "IsPublicReport": True}
IMPACT = {"Id": 73, "Title": "Impact Report", "IsPublicReport": True}


def college(root, slug, name, codes):
    """A college's harvest folder, its records naming the codes."""
    write(root, "program_requirements_college/%s/capture.json" % slug, {"college": name, "catalog_url": "https://%s.example.edu/" % slug})
    write(root, "program_requirements_college/%s/records/1.json" % slug,
          {"college": name, "record": {"blocks": [{"courses": [{"code": c} for c in codes]}]}})


def row(cid, number, *reports):
    return {"CourseId": cid, "SubjectCode": "WELD", "CourseNumber": str(number), "Title": "Welding %s" % number,
            "StatusTitle": "Active", "ProposalTypeTitle": "New Course", "MetaReports": list(reports)}


def address(cid, rid):
    return HOST + FORM.format(course_id=cid, report_id=rid)


# 1. The index's own choice.
both = row(501, 10, CLOSED, OPEN, IMPACT)
check("1 of two like titles, the not-public one first, the index addresses the public report alone",
      IDX.outline_reports(both, HOST, FORM) == [address(501, 72)], IDX.outline_reports(both, HOST, FORM))
check("1 a course whose one outline report is not public has no address",
      IDX.outline_reports(row(502, 11, CLOSED, IMPACT), HOST, FORM) == [])
check("1 the mark must be the host's own true: a missing mark, a word and a number are none",
      not any(IDX.reads(dict({"Id": 72, "Title": "Course Outline"}, **m)) for m in
              ({}, {"IsPublicReport": None}, {"IsPublicReport": "true"}, {"IsPublicReport": 1}, {"IsPublicReport": False}))
      and IDX.reads(OPEN))
check("1 a checked report number and a title a run names need the mark too",
      not IDX.reads(CLOSED, ids=[71]) and IDX.reads(OPEN, ids=[72])
      and not IDX.reads({"Id": 4, "Title": "All Fields", "IsPublicReport": False}, "^All Fields$")
      and IDX.reads({"Id": 4, "Title": "All Fields", "IsPublicReport": True}, "^All Fields$"))
titles = {t["id"]: t for t in IDX.report_titles([both])}
check("1 the run lists both reports with their marks, and which one it reads",
      (titles[71]["public"], titles[71]["read"], titles[72]["public"], titles[72]["read"]) == (False, False, True, True), titles)

with tempfile.TemporaryDirectory() as tmp:
    keep, IDX.OUT_DIR = IDX.OUT_DIR, tmp
    try:
        with redirect_stdout(io.StringIO()):
            IDX.write_index(HOST, {"rows": [both, row(502, 11, CLOSED)], "outline_links": [address(501, 72)]},
                            {"north": {"WELD 10", "WELD 11"}}, 1)
    finally:
        IDX.OUT_DIR = keep
    filed = json.load(open(glob.glob(os.path.join(tmp, "index_*.json"))[0], encoding="utf-8"))
check("1 the filed index lists public addresses only, says so, and counts the course that waits",
      filed[PUB.PUBLIC_ONLY] is True and filed["not_public"] == 1 and filed["active_with_report"] == 1
      and filed["coverage"]["north"] == {"courses": 2, "with_outline": 1}
      and "reportId=71" not in json.dumps(filed)
      and filed["index"]["WELD 11"][0]["withheld"] == {"not_public": [71]}, filed)


# 2. An index filed before the rule: every address whose title fits, and the marks of its first row alone.
def old_index(run, entries, sample, at="2026-11-01T00:00:00Z", title="outline"):
    return {"run": str(run), "at": at, "url": HOST, "report_title": title, "status_keep": "Active", "client": None,
            "coverage": {"north": {"courses": len(entries), "with_outline": len(entries)}},
            "report_titles": [{"id": r["Id"], "title": r["Title"], "rows": 1, "comparison": False, "read": True} for r in sample],
            "sample_row": {"MetaReports": sample},
            "index": {c: [{"course_id": cid, "title": c, "proposal_type": "New Course", "reports": [address(cid, r) for r in ids]}]
                      for c, (cid, ids) in entries.items()}}


with tempfile.TemporaryDirectory() as tmp:
    old = write(tmp, "index_100.json", old_index(100, {"WELD 10": (501, [71, 72]), "WELD 11": (502, [71]), "WELD 12": (503, [99])},
                                                 [CLOSED, OPEN]))
    got = PUB.open_index(old)
    check("2 from an index filed before the rule a read may ask for the public address alone, though it stands second",
          got["index"]["WELD 10"][0]["reports"] == [address(501, 72)]
          and got["index"]["WELD 10"][0]["withheld"] == {"not_public": [71]}, got["index"]["WELD 10"])
    check("2 a report not public leaves nothing to ask for, and a report no filed index marks is left out too, each named",
          got["index"]["WELD 11"][0]["reports"] == [] and got["index"]["WELD 12"][0]["reports"] == []
          and PUB.why_held(got["index"]["WELD 11"]) == PUB.WHYS[0] and PUB.why_held(got["index"]["WELD 12"]) == PUB.WHYS[1]
          and PUB.standing(got) == {"public": 1, "not_public": 1, "no_mark": 1}, PUB.standing(got))
    check("2 the census opens the public report, never the first one listed",
          CENSUS.index_reports(HOST, tmp) == ([address(501, 72)], "index_100.json"), CENSUS.index_reports(HOST, tmp))
    # A page can link to both. The census follows the public one, and a link no index marks as the page shows it.
    keep, CENSUS.INDEX_DIR = CENSUS.INDEX_DIR, tmp
    shown = {"url": HOST, "links": [{"href": address(501, r), "text": "Course Outline"} for r in (71, 72, 99)]}
    try:
        followed = [x["href"] for x in CENSUS.outline_links(shown, PUB.host_of({"url": HOST}))]
    finally:
        CENSUS.INDEX_DIR = keep
    check("2 the census never follows a page's link to a report the host marks not public",
          followed == [address(501, 72), address(501, 99)], followed)
    # A newer index of the host that lists the report again decides, both ways.
    write(tmp, "index_200.json", dict(old_index(200, {"WELD 12": (503, [])}, [dict(OPEN, IsPublicReport=False),
                                                                             {"Id": 99, "Title": "Course Outline", "IsPublicReport": True}]),
                                      at="2026-12-01T00:00:00Z"))
    got = PUB.open_index(old)
    check("2 the newest index that lists a report decides: one the host has since closed is left out, one it marks public is kept",
          got["index"]["WELD 10"][0]["reports"] == [] and got["index"]["WELD 12"][0]["reports"] == [address(503, 99)],
          got["index"])
    pdfs = write(tmp, "index_300.json", {"run": "300", "url": "https://www.example.edu/outlines/",
                                         "index": {"WELD 10": [{"reports": ["https://www.example.edu/weld_10.pdf"]}]}})
    check("2 a list of PDFs has no such mark and passes through unchanged",
          PUB.open_index(pdfs) == json.load(open(pdfs, encoding="utf-8")))

# 3. The reader: which courses it asks for, what it says of the rest, and when it starts no read.
with tempfile.TemporaryDirectory() as tmp:
    kb = os.path.join(tmp, "kb")
    college(kb, "north", "North College", ["WELD 10", "WELD 11"])
    path = write(kb, "course_outline_index/index_100.json",
                 old_index(100, {"WELD 10": (501, [71, 72]), "WELD 11": (502, [71])}, [CLOSED, OPEN]))
    shut = write(kb, "course_outline_index_shut/index_100.json", old_index(100, {"WELD 10": (501, [71]), "WELD 11": (502, [71])}, [CLOSED]))
    bare = write(kb, "course_outline_index_bare/index_100.json", old_index(100, {"WELD 10": (501, [71]), "WELD 11": (502, [71])}, []))
    # The read's own folder is the fixture's, so a reader that passes the stop leaves nothing in the repository.
    keep, READ.index_mod.HERE = READ.index_mod.HERE, kb
    out, READ.OUT_DIR = READ.OUT_DIR, os.path.join(kb, "course_outcomes")
    try:
        named = READ.index_mod.record_codes(["north"])
        asked = READ.wanted_courses(PUB.open_index(path), ["north"])
        left = READ.not_public_unread(PUB.open_index(path), ["north"])
        stops = {}
        for name, p in (("shut", shut), ("bare", bare)):
            try:
                with redirect_stdout(io.StringIO()):
                    READ.main(["--index", p, "--slugs", "north", "--trial", "12"])
                stops[name] = "read on"
            except SystemExit as e:
                stops[name] = str(e)
            except ImportError as e:
                stops[name] = "reached the browser: %s" % e
    finally:
        READ.index_mod.HERE, READ.OUT_DIR = keep, out
check("3 the fixture's records name both courses", sorted(named["north"]) == ["WELD 10", "WELD 11"], named)
check("3 the read asks for the public report's address alone", [(c["code"], c["report"]) for c in asked] == [("WELD 10", address(501, 72))], asked)
check("3 the course with no public report is named in not_read with the reason",
      left == [{"college": "north", "code": "WELD 11", "why": PUB.WHYS[0]}], left)
check("3 with no public report the read stops before any page, and says the outlines wait on the college",
      "no read" in stops["shut"] and "wait on the college" in stops["shut"], stops)
check("3 with no mark on file it stops too, and asks for a fresh index",
      "no read" in stops["bare"] and "a fresh index first" in stops["bare"], stops)
src = open(os.path.join(ROOT, "kb", "_course_outcomes_read.py"), encoding="utf-8").read()
check("3 the read's head keeps those courses in not_read", re.search(r"\+ \(not_public_unread\(index, ", src))


# 4. The queue and the hunt list.
with tempfile.TemporaryDirectory() as tmp:
    kb = os.path.join(tmp, "kb")
    names = {"closed": "Closed College", "loaded": "Loaded College", "asks_other": "Asks Other College", "unmarked": "Unmarked College"}
    write(kb, "exhibits_adoption.json", {"colleges": list(names.values()), "credentials": {
        "Cred": {"a": {str(i): [1.0, []] for i in range(len(names))}}}})
    codes = ["WELD %d" % i for i in range(10, 16)]
    cen = []
    for n, (slug, name) in enumerate(names.items()):
        college(kb, slug, name, codes)
        host = "https://%s.curriqunet.com/" % slug.replace("_", "")
        cen.append({"college": name, "cor_system": "curriqunet", "cor_access": "public", "cor_outline": "list_only", "cor_url": host})

        def ix(run, ids, sample, at, title="outline"):
            d = old_index(run, {c: (600 + i, ids) for i, c in enumerate(codes)}, sample, at, title)
            d["url"], d["coverage"] = host, {slug: {"courses": len(codes), "with_outline": len(codes) if ids else 0}}
            d["index"] = json.loads(json.dumps(d["index"]).replace(HOST, host))
            write(kb, "course_outline_index/index_%d.json" % run, d)
        first = 1000 + n * 10
        if slug in ("closed", "loaded"):
            ix(first, [71], [CLOSED], "2026-11-01T00:00:00Z")
        elif slug == "unmarked":
            ix(first, [71], [], "2026-11-01T00:00:00Z")
        else:
            ix(first, [72], [OPEN, {"Id": 4, "Title": "All Fields", "IsPublicReport": False}], "2026-11-01T00:00:00Z")
            ix(first + 1, [4], [OPEN, {"Id": 4, "Title": "All Fields", "IsPublicReport": False}], "2026-12-01T00:00:00Z", "^All Fields$")
    # The loaded college holds SLOs from an earlier read of that report.
    write(kb, "course_outcomes/loaded/read_50_p1of1.json", {"run": "50", "slugs": "loaded", "part": 1, "of": 1, "complete": True,
          "at": "2026-11-02T00:00:00Z", "rows": [{"code": c, "course_id": 600 + i, "status": 200, "named_by": ["loaded"],
                                                "outcomes": ["x"] if i < 4 else []} for i, c in enumerate(codes)]})
    write(kb, "receipts/course_outcomes_loaded_51.json", {"host": "loaded", "load_run": "51", "reads": ["kb/course_outcomes/loaded/read_50_p1of1.json"],
          "posted": 4, "inserted": 4, "kept": 0, "skipped": 0, "inserted_keys": [{"id": 1, "college": "Loaded College", "course_code": "WELD 10"}]})
    write(kb, "course_outline_census/census_1.json", {"at": "2026-12-01T00:00:00Z", "rows": cen})
    write(kb, "status/commons_data.json", {"colleges": [{"slug": s, "id": i} for i, s in enumerate(names, 1)], "live": {"read_at": "2026-12-31T00:00:00Z", "colleges": {
        str(i): {"program_courses": {"active_courses": 6}, "outcomes": {"slo_courses_on_active": 4 if s == "loaded" else 0}} for i, s in enumerate(names, 1)}}})
    rows = {r["slug"]: r for r in QUEUE.queue(kb)[0]}
    hunts = {r["college"]: r for r in HUNTS.build(tmp)["rows"] if str(r.get("kind")).startswith("outline_")}
c, l, o, u = (rows[k] for k in ("closed", "loaded", "asks_other", "unmarked"))
check("4 a college with no public outline report waits on the college: no trial, no read, no other report",
      c["waits_on"] == "college" and c["trigger"] is None and c["state"] == "skip"
      and "waits on the college" in c["why"] and "none public" in c["why"], c)
check("4 so does a college with SLOs loaded: its reread is not offered from that report",
      l["state"] == "gap" and l["waits_on"] == "college" and l["trigger"] is None and "waits on the college" in l["why"], l)
check("4 a run that asked for a report the host marks not public never hides the index that lists the public one",
      o["state"] == "trial" and o.get("waits_on") is None and any(x.endswith("index_1020.json") for x in o["trigger"][1]), o)
check("4 an index with no mark on file gets a fresh index first, never a trial",
      u["state"] == "reindex" and u["trigger"][0] == "kb/course_outline_index/.run" and "before an index kept the host's marks" in u["why"], u)
check("4 the hunt list holds a row for each college that waits, the college its owner, with a recheck date",
      all(hunts[n]["kind"] == "outline_not_public" and hunts[n]["owner"].startswith("The college") and hunts[n]["recheck_on"]
          and "waits on the college" in hunts[n]["reason"] for n in ("Closed College", "Loaded College")),
      {k: (v["kind"], v["owner"], v["recheck_on"]) for k, v in hunts.items()})
page = open(os.path.join(ROOT, "commons_hunts.js"), encoding="utf-8").read() + open(os.path.join(ROOT, "commons_front.js"), encoding="utf-8").read()
check("4 both views name the new kind in words", len(re.findall(r"^\s+(?:var HUNT_KIND = \{ )?outline_not_public: ", page, re.M)) == 2)

# 5. One rule, on every filed index.
code = sorted(glob.glob(os.path.join(ROOT, "kb", "*.py")) + glob.glob(os.path.join(ROOT, "scripts", "*.py")))
text = {os.path.relpath(p, ROOT): open(p, encoding="utf-8").read() for p in code}
check("5 the host's mark is tested in one file",
      [p for p, s in text.items() if re.search(r"""["']IsPublicReport["']""", s)] == ["kb/public_outline_reports.py"],
      [p for p, s in text.items() if re.search(r"""["']IsPublicReport["']""", s)])
check("5 the reader opens an index by the rule alone",
      "json.load(open(a.index))" not in text["kb/_course_outcomes_read.py"] and "public_reports.open_index(a.index)" in text["kb/_course_outcomes_read.py"])
bad, hosts = [], 0
marks = {}
paths = sorted(glob.glob(os.path.join(ROOT, "kb", "course_outline_index", "index_*.json")))
docs = {p: json.load(open(p, encoding="utf-8")) for p in paths}
for d in docs.values():   # the hosts' own words, read here apart from the rule's code: a list's first row, and each report's mark where filed
    for rep in (d.get("sample_row") or {}).get("MetaReports") or []:
        marks.setdefault((d["url"].rstrip("/"), rep["Id"]), set()).add(rep.get("IsPublicReport"))
    for rep in d.get("report_titles") or []:
        if "public" in rep:
            marks.setdefault((d["url"].rstrip("/"), rep["id"]), set()).add(rep["public"])
by_host = {}
for d in docs.values():
    by_host.setdefault(PUB.host_of(d), []).append(d)
for p, d in docs.items():
    if not PUB.lists_reports(d):
        continue
    hosts += 1
    for entries in PUB.public_only(d, by_host[PUB.host_of(d)])["index"].values():
        for a in (a for e in entries for a in e.get("reports") or []):
            said = marks.get((d["url"].rstrip("/"), PUB.report_id(a)))
            if d.get(PUB.PUBLIC_ONLY) is not True and said != {True}:
                bad.append((os.path.basename(p), a, said))
check("5 on every filed index, each address a read may ask for is one the host's own list marks public",
      hosts >= 30 and not bad, (hosts, len(bad), bad[:3]))

# A page read's plan can name a report by its number too (kb/_college_page_read.py): only a public one.
said_public = {}
for (url, rid), s in marks.items():
    said_public.setdefault((PUB.host_of({"url": url}), rid), set()).update(s)
for d in docs.values():
    for rid, public in (PUB.marks_of(d) if d.get(PUB.PUBLIC_ONLY) is True else {}).items():
        said_public.setdefault((PUB.host_of(d), rid), set()).add(public)
UNMARKED_BEFORE = {("chaffey.curriqunet.com", 1225)}   # opened by a plan filed before the rule; no filed index of the host
named = {}
for p in sorted(glob.glob(os.path.join(ROOT, "kb", "college_reads", "*.json"))):
    for a in re.findall(r'https?://[^"\\\s]*curri(?:q|c)unet\.com/[^"\\\s]*reportId=\d+', open(p, encoding="utf-8").read(), re.I):
        named.setdefault((PUB.host_of({"url": a}), PUB.report_id(a)), set()).add(os.path.basename(p))
for url, _why in CENSUS.COR_SEEDS.values():   # and so can a start a person gave the census
    if PUB.lists_reports({"url": url}) and PUB.report_id(url) is not None:
        named.setdefault((PUB.host_of({"url": url}), PUB.report_id(url)), set()).add("COR_SEEDS")
off = {k: sorted(v) for k, v in named.items() if said_public.get(k) != {True} and k not in UNMARKED_BEFORE}
check("5 a page read's plan, or a start given to the census, names no outline report by number unless the host marks it public", len(named) >= 5 and not off, off)

passed = sum(1 for _, ok, _ in results if ok)
for name, ok, why in results:
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok or not why else " — " + str(why)[:600]))
print("\npublic_outline_reports_test.py: %d/%d checks passed" % (passed, len(results)))
sys.exit(0 if passed == len(results) else 1)
