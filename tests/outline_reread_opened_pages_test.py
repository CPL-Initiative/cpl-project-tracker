#!/usr/bin/env python3
"""A new-only outline reread leaves out a page today's parser already opened and found nothing on (S882n).

hunt-courses-reread-repeats-loaded-read: the queue offered San Diego City 293 courses when read 43566273142 had opened
282 of them and none prints an outcome for City; Orange Coast's reread asked again for the codes that answer 404; the
Foothill reread of 2026-12-31 (run 52922608470) asked 126 pages to find 4 courses with outcomes. The rule
(opened_with_nothing, new_only's third argument) sets a course aside only while all of this holds: its NEWEST complete
filed read answered HTTP 200 or 404, the slice was parsed by today's parser, and the read is no older than
SETTLED_DAYS. Every one set aside is counted and named.
"""
import importlib.util
import json
import os
import sys
import tempfile
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("rd", os.path.join(ROOT, "kb", "_course_outcomes_read.py"))
rd = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rd)

FAILED = []


def check(name, ok, detail=""):
    print("%s %s%s" % ("PASS" if ok else "FAIL", name, "" if ok else ": %s" % detail))
    if not ok:
        FAILED.append(name)


NOW = datetime(2026, 12, 31, 8, 0, tzinfo=timezone.utc)
FP = "today"


def slice_(d, run, at, rows, fp=FP, complete=True, collects=("slo", "objective")):
    head = {"run": run, "at": at, "complete": complete, "parser_fingerprint": fp, "rows": rows}
    if collects is not None:
        head["collects"] = list(collects)
    json.dump(head, open(os.path.join(d, "read_%s_p1of1.json" % run), "w"))


def row(code, status, outcomes=None):
    return {"code": code, "course_id": None, "status": status, "outcomes": outcomes or [], "report": ""}


with tempfile.TemporaryDirectory() as d:
    slice_(d, "100", "2026-12-20T00:00:00Z", [
        row("HELD 1", 200, ["Analyze a balance sheet."]), row("EMPTY 1", 200), row("GONE 1", 404), row("FAIL 1", 500),
        row("TIMEOUT 1", None), row("LATER 1", 200)])
    slice_(d, "090", "2026-12-19T00:00:00Z", [row("OLDPARSER 1", 200)], fp="an earlier parser")
    slice_(d, "080", "2026-11-20T00:00:00Z", [row("OLDREAD 1", 200), row("GONE 1", 200, ["An outcome it once printed."])])
    slice_(d, "110", "2026-12-25T00:00:00Z", [row("LATER 1", 502)])
    slice_(d, "120", "2026-12-26T00:00:00Z", [row("PARTIAL 1", 200)], complete=False)
    slice_(d, "130", "2026-12-27T00:00:00Z", [row("VOID 1", 404)])
    # COBIx on #5947: an objectives-only read collected no SLOs, so it settles nothing for an SLO reread, and it does
    # not stand in front of the SLO read before it. A read that names no `collects` collected SLOs, as the loader reads it.
    slice_(d, "140", "2026-12-28T00:00:00Z", [row("OBJONLY 1", 200), row("EMPTY 1", 500)], collects=("objective",))
    slice_(d, "150", "2026-12-28T00:00:00Z", [row("NOCOLLECTS 1", 200)], collects=None)
    opened = rd.opened_with_nothing(d, FP, NOW, void={"130"})
    codes = sorted(k[0] for k in opened)
    check("GUARD: an objectives-only read settles no page for an SLO reread", "OBJONLY 1" not in codes, codes)
    check("GUARD: an objectives-only read does not hide the SLO read before it",
          opened.get(("EMPTY 1", "", "")) == ("100", "2026-12-20"), opened)
    check("a read that names no collects collected SLOs, as the loader reads it", "NOCOLLECTS 1" in codes, codes)
    codes.remove("NOCOLLECTS 1")
    check("a page that answered 200 or 404 to today's parser within the window is set aside, held or not",
          codes == ["EMPTY 1", "GONE 1", "HELD 1"], codes)
    check("each names the run and date of its newest read", opened[("GONE 1", "", "")] == ("100", "2026-12-20"), opened)
    check("GUARD: a failed or timed-out page is asked again", not {"FAIL 1", "TIMEOUT 1"} & set(codes), codes)
    check("GUARD: a page read by an earlier parser is asked again", "OLDPARSER 1" not in codes, codes)
    check("GUARD: a read older than SETTLED_DAYS settles nothing", "OLDREAD 1" not in codes, codes)
    check("GUARD: the newest read decides: a later failure reopens a page an earlier read found empty",
          "LATER 1" not in codes, codes)
    check("GUARD: a slice not filed complete and a run queue.json voids settle nothing",
          not {"PARTIAL 1", "VOID 1"} & set(codes), codes)
    past = rd.opened_with_nothing(d, FP, datetime(2027, 2, 1, tzinfo=timezone.utc), void={"130"})
    check("after SETTLED_DAYS every page is asked again", past == {}, past)

    wanted = [dict(row(c, None), named_by=["x"]) for c in
              ("HELD 1", "EMPTY 1", "GONE 1", "FAIL 1", "TIMEOUT 1", "LATER 1", "OLDPARSER 1", "OLDREAD 1", "NEW 1")]
    have = rd.filed_with_outcomes(d)
    left, n = rd.new_only(wanted, have, opened)
    check("the reread asks for the new course and every page not settled",
          sorted(c["code"] for c in left) == ["FAIL 1", "LATER 1", "NEW 1", "OLDPARSER 1", "OLDREAD 1", "TIMEOUT 1"],
          [c["code"] for c in left])
    check("the count line adds up and names what was set aside and why",
          n["wanted_all"] == 9 and n["already_read"] == 2 and n["opened_with_nothing"] == 1 and n["asked"] == 6
          and n["opened_codes"] == ["EMPTY 1"] and n["opened_runs"] == {"100": 1}
          and str(rd.SETTLED_DAYS) in n["opened_why"], n)
    check("GUARD: a course an older read holds SLOs for is held, never set aside, when its page now answers 404 (GONE 1)",
          "GONE 1" not in n["opened_codes"] and n["already_read"] + n["opened_with_nothing"] + n["asked"] == n["wanted_all"], n)
    left0, n0 = rd.new_only(wanted, have)
    check("without the second list the rule is the one before: every course with no SLOs on file is asked",
          len(left0) == 7 and set(n0) == {"wanted_all", "already_read", "asked", "why"}, n0)

# On the committed files, pinned to the read's own parser and date so the check does not move with the calendar.
cccd = os.path.join(ROOT, "kb", "course_outcomes", "cccd")
head = json.load(open(os.path.join(cccd, "read_52531386556_p1of1.json")))
gone = [r for r in head["rows"] if r.get("status") == 404]
opened = rd.opened_with_nothing(cccd, head["parser_fingerprint"],
                                datetime.strptime(head["at"], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc))
check("Orange Coast's read 52531386556: each of the %d codes that answered 404 is set aside on the day of that read"
      % len(gone), len(gone) == 54 and all(rd._read_key(r) in opened for r in gone),
      [r["code"] for r in gone if rd._read_key(r) not in opened][:5])

# Each Coast college has its own page for a course, and a common number is one code at all three, so Orange Coast's read
# of COMM C1000 neither holds nor settles Coastline's (S881: 14 of Coastline's were never asked for at its own address).
with tempfile.TemporaryDirectory() as tmp:
    os.makedirs(os.path.join(tmp, "cccd"))
    page = "https://catalog.cccd.edu/%s/courses/%s/"
    for run, slug, rows in (
            ("201", "orange_coast", [{"code": "COMM C1000", "status": 200, "outcomes": ["Give a speech."],
                                      "report": page % ("orange-coast", "comm-c1000")},
                                     {"code": "ENGL C1002", "status": 404, "report": page % ("orange-coast", "engl-c1002")}]),
            ("202", "coastline_community", [{"code": "ACCT C100", "status": 200, "outcomes": ["Read a balance sheet."],
                                             "report": page % ("coastline", "acct-c100")}])):
        json.dump({"run": run, "slugs": slug, "part": 1, "of": 1, "complete": True, "at": "2026-12-23T07:00:00Z",
                   "parser_fingerprint": FP, "rows": rows}, open(os.path.join(tmp, "cccd", "read_%s_p1of1.json" % run), "w"))
    asked = [{"code": c, "report": page % ("coastline", c.lower().replace(" ", "-")), "named_by": ["coastline_community"]}
             for c in ("ACCT C100", "COMM C1000", "ENGL C1002")]
    url, day = "https://catalog.cccd.edu/coastline/", datetime(2026, 12, 24, tzinfo=timezone.utc)

    def left_for(slug, u):
        only = rd.page_slugs(u, [slug])
        have = rd.held_outcomes(tmp, "cccd", u, [slug])
        done = rd.opened_with_nothing(os.path.join(tmp, "cccd"), FP, day, only=only)
        return [c["code"] for c in rd.new_only(asked, have, done)[0]]
    check("Coastline is still asked for the common numbers only Orange Coast's read opened, and not for its own held page",
          left_for("coastline_community", url) == ["COMM C1000", "ENGL C1002"], left_for("coastline_community", url))
    check("GUARD: on a host whose one outline serves every college, any college's slice still counts",
          left_for("coastline_community", "https://district.example.edu/") == [] and
          rd.page_slugs("https://sdccd.curriqunet.com/PublicSearch", ["san_diego_city"]) == set(),
          left_for("coastline_community", "https://district.example.edu/"))
check("Orange Coast's own common numbers stay held for Orange Coast by its read 51263988881",
      rd.held_outcomes(rd.OUT_DIR, "cccd", "https://catalog.cccd.edu/orange-coast/", ["orange_coast"]).get(("COMM C1000", "", "")) == "51263988881")

print("%d failed" % len(FAILED) if FAILED else "all passed")
sys.exit(1 if FAILED else 0)
