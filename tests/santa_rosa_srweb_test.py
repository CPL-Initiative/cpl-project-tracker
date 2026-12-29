#!/usr/bin/env python3
"""Santa Rosa Junior College's course outlines, read with the decimal point in their codes (S880, 2026-12-29).

The read of December 10 asked the college's portal for 1,261 codes, the count its program records give when a course
number's decimal point is dropped; with the point they name 1,531. So 471 courses of Active programs held no outcome,
and nothing offered a reread. kb/_course_outcomes_srweb.py reads the outlines, kb/cor_routes.json records the route.

WHAT THIS GUARDS:
  (1) every decimal course has its own address with its point (ck=ADED731.1), and no two courses share one; the Coast
      district's address keeps a point too;
  (2) the page parser: numbered statements in order, a wrapped line joined, a number without its point, a second list
      that starts at 1 again, the end of the section, and the older template with one list for both kinds;
  (3) a page is filed only for the course it is about: a retired code answered with the course's new outline is
      flagged, an unknown code answered with a neighbor's is refused, and an empty answer says so;
  (4) the State's courses no program record names are asked for once each, under the State's spelling, and the ones
      left out are named;
  (5) a new-only reread counts the outlines filed on December 10 as held, wherever they are filed;
  (6) the gate: the filed trial's pages, parsed by the current parser, read the same as the outcomes already held;
  (7) the load takes the rows as they are filed: the State-listed courses for the college the State names, under their
      flag, and a refused page with its reason.
Run: python3 tests/santa_rosa_srweb_test.py
"""
import glob
import importlib.util
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
SLUG = "santa_rosa_junior"
FAILS, N = [], [0]


def load(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


R = load("reader", "kb/_course_outcomes_read.py")
L = load("loader", "kb/_course_outcomes_load.py")
S = R.srweb


def check(name, ok, got=None):
    N[0] += 1
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  got: %r" % (got,)))
    if not ok:
        FAILS.append(name)


# (1) One address a course.
index = R.catalog_index(SLUG)
urls = {code: entry[0]["reports"][0] for code, entry in index["index"].items()}
decimals = [c for c in urls if "." in c]
check("(1) the college's records name hundreds of decimal courses, and each keeps its point in its address",
      len(decimals) > 300 and all(urls[c].split("ck=")[1].count(".") == c.count(".") for c in decimals), len(decimals))
check("(1) no two courses of the records share an address (with the point dropped, KFIT 1.1 asked for KFIT 11)",
      len(set(urls.values())) == len(urls), len(urls) - len(set(urls.values())))
check("(1) ADED 731.1 is asked for at ck=ADED731.1",
      urls.get("ADED 731.1") == "https://portal.santarosa.edu/SRweb/SR_CourseOutlines.aspx?ck=ADED731.1",
      urls.get("ADED 731.1"))
coast = {}
real_codes = R.index_mod.record_codes
R.index_mod.record_codes = lambda slugs, *a, **k: {slugs[0]: ["ACCT C101.5", "ACCT C1015"]}
try:
    coast = R.catalog_index("coastline_community")["index"]
finally:
    R.index_mod.record_codes = real_codes
check("(1) the Coast district's address keeps a decimal point too",
      coast["ACCT C101.5"][0]["reports"][0].endswith("/acct-c101.5/")
      and coast["ACCT C1015"][0]["reports"][0].endswith("/acct-c1015/"),
      {c: e[0]["reports"] for c, e in coast.items()})


# (2) The page.
def page(code="MUSC 18.1", title="Diction and Repertoire: Italian", formerly="", state="Changed Course", body=None,
         term="Summer 2025"):
    return "\n".join([
        "SRJC COURSE OUTLINES", "", "12/29/2026 5:30:35 AM\t%s Course Outline as of %s" % (code, term), "", "\t" + state,
        "CATALOG INFORMATION", "", "", "Discipline and Nbr:  %s\tTitle:  SHORT TITLE\t " % code, "Full Title:  %s" % title,
        "Last Reviewed:12/9/2019", "Formerly:  %s" % formerly, "Catalog Description:",
        "Students will study inactive volcanoes and the outcomes and objectives of field work.", "COURSE CONTENT", ""]
        + (body or ["Student Learning Outcomes:", "At the conclusion of this course, the student should be able to:",
                    "1.  Sing in Italian.", "", "Objectives:", "1.  Read a score.", "", "Topics and Scope", "I. Vowels"]))


got = S.outline_parse(page(body=[
    "Student Learning Outcomes:", "At the conclusion of this course, the student should be able to:",
    "1.  Apply the 5 steps of a self-", "directed plan of 10 weeks or", "more in class.", "2.  Name 3 muscle groups.",
    "3  Retain a sequence.", "", "Objectives:", "During this course, students will:", "1.  Count music in", "3/4 time.",
    "2.  Stretch.", "Repeating students will:", "1.  Lead a warm-up.", "2.  Coach a peer.", "Topics and Scope",
    "1. Not an objective."]))
check("(2) numbered statements in order: a wrapped line joined, a word broken at its hyphen kept whole, and a number "
      "without its point read as the next statement",
      got["outcomes"] == ["Apply the 5 steps of a self-directed plan of 10 weeks or more in class.",
                          "Name 3 muscle groups.", "Retain a sequence."], got["outcomes"])
check("(2) a line that starts with a number inside a statement stays in it, and a second list that starts at 1 again "
      "follows the first",
      got["objectives"] == ["Count music in 3/4 time.", "Stretch.", "Lead a warm-up.", "Coach a peer."],
      got["objectives"])
check("(2) the section ends at the next heading", not any("Not an objective" in x for x in got["objectives"]))
old = S.outline_parse(page(body=["Outcomes and Objectives:", "Upon completion, students will be able to:",
                                 "1.  Weld a joint.", "2.  Read a drawing.", "Topics and Scope"]))
check("(2) the older template prints one list for both kinds, filed as both and marked",
      old["one_list"] and old["outcomes"] == old["objectives"] == ["Weld a joint.", "Read a drawing."], old)
check("(2) the outline's state stands above its catalog section: a description's own words never make it inactive",
      not S.outline_parse(page())["printed"]["inactive"]
      and S.outline_parse(page(state="Inactive"))["printed"]["inactive"])


# (3) The tie between the page and the course.
def settle(text, code="MUSC 18.1", title="Diction and Repertoire: Italian", **more):
    return S.settle({"code": code, "title": title, "status": 200, "named_by": [SLUG],
                     "report": "https://portal.santarosa.edu/SRweb/SR_CourseOutlines.aspx?ck=" + code.replace(" ", ""),
                     "outcomes": ["what the base parser read"], "fingerprint": "x", **more}, text)


row = settle(page())
check("(3) the page's own code and title: filed at 70 with its term",
      row["outcomes"] == ["Sing in Italian."] and row["objectives"] == ["Read a score."] and row["confidence"] == 70
      and row["flags"] == ["source_srjc_srweb_outline", "outline_as_of_summer_2025"]
      and row["fingerprint"] == S.fingerprint(row["outcomes"]) == L.fingerprint(row["outcomes"]), row)
row = settle(page(code="DANC 10", title="Dance Survey", formerly="DANCE 2"), code="DANC 2", title="Survey of Dance History")
check("(3) a retired code answered with the course's new outline, which names it under Formerly: flagged, at 60",
      row["outcomes"] and row["confidence"] == 60 and "outline_prints_new_code" in row["flags"]
      and row["printed_code"] == "DANC 10", row)
row = settle(page(code="WINE 1", title="World Viticulture"), code="WINE 111", title="Wine Service")
check("(3) an unknown code answered with another course's outline: refused, both codes named",
      not row["outcomes"] and not row["objectives"] and "WINE 111" in row["why_none"] and "WINE 1 " in row["why_none"], row)
row = settle(page(code="DANC 12", title="Dance Survey", formerly="DANC 21"), code="DANC 2", title="Survey of Dance History")
check("(3) a Formerly line that names another number is no tie", not row["outcomes"] and row["why_none"], row)
row = settle(page(title="Choral Conducting"))
check("(3) the right code under another title is filed at 60 with its flag, never as a plain match",
      row["outcomes"] and row["confidence"] == 60 and "title_differs" in row["flags"], row)
row = settle(page(), code="MUSC181", asked_as="MUSC 18.1", title="Diction and Repertoire: Italian", named_by=[])
check("(3) the State's code without its point is filed from its decimal twin's outline, flagged, at 60",
      row["code"] == "MUSC181" and row["outcomes"] and row["confidence"] == 60
      and "state_code_lost_decimal" in row["flags"], row)
row = settle(page(), code="MUSC181", asked_as="MUSC 18.1", title="Brass Ensemble", named_by=[])
check("(3) and refused when the twin's title is not the State's title", not row["outcomes"] and row["why_none"], row)
row = settle("SRJC COURSE OUTLINES\nThere are no course outlines matching your selection criteria.\nPrint PDF")
check("(3) an empty answer says the portal holds no outline", not row["outcomes"]
      and row["why_none"] == "the college's portal holds no outline under this code", row)
row = settle(page(body=["Objectives:", "1.  Read a score.", "Topics and Scope"]))
check("(3) an outline with objectives and no outcomes keeps its objectives and says why it has no outcomes",
      not row["outcomes"] and row["objectives"] and row.get("no_slos_why") and not row.get("why_none"), row)
other = {"code": "ACCT 1", "status": 200, "report": "https://example.edu/x", "outcomes": ["kept"]}
check("(3) a page of another host comes back untouched", S.settle(dict(other), page()) == other)

# (4) The courses asked for beside the records'.
listed = index["listed"]
named = {S.key(c) for c in urls}
keys = [S.key(c["code"]) for c in listed]
check("(4) each State-listed course is asked for once, and none is a course a program record names",
      listed and len(set(keys)) == len(keys) and not set(keys) & named, len(listed))
check("(4) each names the college and its control number, and no program record",
      all(c["college"] == "Santa Rosa Junior College" and c["college_from_file"] and c["named_by"] == []
          and re.match(r"CCC\d{9}$", c["control_number"]) for c in listed))
state = S.state.state_courses(S.MIS)
# The local general education pattern filed on 2026-12-29 (S880, 37016) names both courses of the next check and of the last
# one, so those two read the list as it stands when no record names them.
beside, left = S.listed_courses([c for c in urls if S.key(c) not in ("HUMAN28", "KFIT62")], urls.get)
check("(4) the college's list gives a course its point, never another subject: HUMAN28 stays the State's",
      all(S.key(c["code"]).replace(".", "") == S.key(state[c["control_number"]][0]) for c in listed + beside)
      and "HUMAN28" in [S.key(c["code"]) for c in beside],
      [c["code"] for c in listed + beside if S.key(c["code"]).replace(".", "") != S.key(state[c["control_number"]][0])])
twins = [c for c in listed if c.get("asked_as")]
check("(4) a pointless State code asks for its decimal twin's outline, and only where a record names the twin",
      twins and all(S.key(c["asked_as"]) in named and S.key(c["asked_as"]).replace(".", "") == S.key(c["code"])
                    and c["report"].endswith("ck=" + S.key(c["asked_as"])) for c in twins), twins[:2])
fit = [c for c in beside if S.key(c["code"]) == "KFIT62"]
check("(4) two State courses spelled KFIT62: the one whose title the college's list prints takes the code, and the "
      "other is named with its reason",
      len(fit) == 1 and fit[0]["title"] == "Personal Fitness Technique"
      and any(x["title"] == "Intermediate Yoga" and x["why"] for x in left), (fit, left))

# (5) What a new-only reread asks for.
wanted = R.wanted_courses(index, [SLUG])
held = R.held_outcomes(R.OUT_DIR, index["host"], index["url"], [SLUG])
asked, counts = R.new_only(wanted, held)
drop = json.load(open(glob.glob(os.path.join(R.OUT_DIR, "grok_" + SLUG, "read_*_p1of1.json"))[0]))
filed = {S.key(r["code"]) for r in drop["rows"] if r.get("outcomes") and r.get("status") == 200}
check("(5) the outlines filed on December 10 under grok_%s count as held" % SLUG,
      not {S.key(c["code"]) for c in asked} & filed and counts["already_read"] >= 1000, counts)
check("(5) the college's own folder alone would not have shown them",
      len(R.filed_with_outcomes(os.path.join(R.OUT_DIR, index["host"]))) < counts["already_read"])
check("(5) another host's drop never counts: Santa Rosa's filed rows hold nothing for another address",
      not R.held_outcomes(R.OUT_DIR, "no_such_folder", "https://example.edu/", [SLUG]))

# (6) The gate, on the filed trial.
fingerprint = R.parser_fingerprint(index["url"])
gate = S.held_recall(R.OUT_DIR, fingerprint)
check("(6) the newest trial, read by the current parser, reads the same as the outcomes already held", gate["ok"], gate)
check("(6) another parser's trial opens no full read", not S.held_recall(R.OUT_DIR, "another parser")["ok"])
trial = S.newest_trial(R.OUT_DIR)
folder = os.path.join(R.OUT_DIR, "trial_%s" % trial["run"])
flat = lambda x: re.sub(r"\s+", "", x)
again, printed = [], []
for r in trial["rows"]:
    text = open(os.path.join(folder, R.page_stem(r) + ".txt"), encoding="utf-8").read()
    if R.settle_lists(S.settle(dict(r), text)) != r:
        again.append(r["code"])
    printed += [(r["code"], x) for x in r["outcomes"] + r["objectives"] if flat(x) not in flat(text)]
check("(6) each trial page parses to the row filed from it", not again, again)
check("(6) every filed statement stands in the page's own text", not printed, printed[:3])
december = {S.key(r["code"]): r for r in drop["rows"] if r.get("outcomes") and r.get("status") == 200}
fresh = S.compare(trial["rows"], december)      # the full read filed since holds the trial's new courses too
check("(6) against the December read the trial covers courses it held and courses it never held, and those print outcomes",
      fresh["compared"] >= S.RECALL_COURSES and fresh["new"] >= 12 and fresh["new_with_outcomes"] == fresh["new"], fresh)
bad = [dict(r, outcomes=r["outcomes"][:-1]) for r in trial["rows"]]
check("(6) a parser that loses each outline's last statement fails the comparison",
      S.compare(bad, december)["right"] < S.RECALL_SHARE * fresh["compared"])

# (7) What the load makes of the rows.
source = [settle(page(), code="MUSC181", asked_as="MUSC 18.1", title="Diction and Repertoire: Italian", named_by=[],
                 college_from_file=True, college="Santa Rosa Junior College"),
          settle(page(code="WINE 1", title="World Viticulture"), code="WINE 111", title="Wine Service")]
check("(7) a State-listed row names its college for the load, and no program record",
      L.college_from_file(source[0]) and not source[0]["named_by"] and not source[1]["outcomes"])
reads = [json.load(open(p)) for p in sorted(glob.glob(os.path.join(R.OUT_DIR, index["host"], "read_*_p*of*.json")))]
rows = [r for d in reads for r in d["rows"]]
if rows:
    seen = [S.key(r["code"]) for r in rows]
    check("(7) the full read asked for each course once, none of them held before", len(set(seen)) == len(seen)
          and not set(seen) & filed, len(seen) - len(set(seen)))
    points = [r for r in rows if "." in S.key(r["code"]) and r.get("outcomes")]
    check("(7) the courses the December read could not name fill: outlines asked for with the point in their number",
          len(points) >= 300, len(points))
    check("(7) every row that prints nothing says why",
          all(r.get("outcomes") or r.get("why_none") or r.get("no_slos_why") or r["status"] != 200 for r in rows),
          [r["code"] for r in rows if not (r.get("outcomes") or r.get("why_none") or r.get("no_slos_why")
                                           or r["status"] != 200)][:5])
    check("(7) every row carries the source's flag and a confidence",
          all("source_srjc_srweb_outline" in r["flags"] and 0 < r["confidence"] <= 70 for r in rows if r["status"] == 200))
    check("(7) the read was filed by the parser the gate passed", {d["parser_fingerprint"] for d in reads} == {fingerprint},
          {d["parser_fingerprint"] for d in reads})

print("santa_rosa_srweb_test.py: %d/%d checks passed" % (N[0] - len(FAILS), N[0]))
sys.exit(1 if FAILS else 0)
