#!/usr/bin/env python3
"""S758: El Camino's course renumbers (kb/program_requirements_reconcile.json; Sam's afternoon note, 2026-11-30,
Part 5 item 5).

WHY. El Camino renumbered its business and noncredit ESL courses (BUS 1A is BUS 150, ESL 41A is NESL 51A). Eight of
its nine pinned records read the page under the new codes, so the scorer placed few or none of the state's listed
courses and the bar raised low_page_coverage or places_none_of_list on pages that list the same courses. Pinned here:

  * every pair is derived from the filed records' own text (missing_explained names the code the catalog prints and
    its title) and kept only where the state's title and units agree with the catalog's; the entry holds exactly
    those pairs, each cited;
  * BUS 145 and BUS 146 (Keyboarding I and II) are no pairs: the state's titles are Microcomputer Keyboarding and
    Microcomputer Keyboarding II and Document Processing;
  * with the pairs read, a fresh score places at least half of every one of the eight records' lists, and four
    place all of them;
  * 40635 Fundamentals of Construction is no renumber: its page printed an empty Required Courses list and Total
    Units 0, and it still places none (a real empty catalog list, unless a live re-fetch shows otherwise).

The pairs are not confirmed live: COBIx's re-fetch got HTTP 500, and S758's sandbox could not reach the catalog.

Run from repo root: python3 tests/program_renumbers_s758_elcamino_test.py
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
sys.path.insert(0, os.path.join(ROOT, "chatbox"))
import _program_named_gaps as NG  # noqa: E402
import _program_piles_s714_ccsf as C  # noqa: E402
import _program_requirements_reconcile as R  # noqa: E402
import build_program_courses as B  # noqa: E402
from _program_requirements_pilot import norm_code  # noqa: E402

COLLEGE = "El Camino College"
CNS = ["02489", "15492", "19859", "19860", "37191", "39004", "40200", "40201"]
WHY_PAREN = re.compile(r"(?:prints|lists) ([A-Z]+ \d+[A-Z]?) with (?:the same|a matching) title \(([^()]+)\)")
WHY = re.compile(r"(?:prints|lists) ([A-Z]+ \d+[A-Z]?)(?: -)? ([^()]+?)(?:,| \(|$)")
n, failures = 0, []


def check(cond, msg):
    global n
    n += 1
    if not cond:
        failures.append(msg)


def tnorm(t):
    t = re.sub(r"^noncredit\s+", "", (t or "").lower())
    return " ".join(re.sub(r"[^a-z0-9 ]", " ", t).replace(" and ", " ").split())


def record(cn):
    with open(os.path.join(NG.COLLEGE_DIR, "el_camino", "records", cn + ".json"), encoding="utf-8") as fh:
        return json.load(fh)


courses = B.load_courses()
derived, refused = {}, set()
for cn in CNS:
    rec = record(cn)
    page_units = {norm_code(c["code"]): c.get("units") for b in rec["record"]["blocks"] for c in b["courses"]}
    listed = {norm_code(x["code"]): x for x in C.closed_list(COLLEGE, cn)}
    for m in rec["record"].get("missing_explained") or []:
        g = WHY_PAREN.search(m["why"]) or WHY.search(m["why"])
        f = listed.get(norm_code(m["code"])) if g else None
        if not f:
            continue
        printed, ptitle = g.group(1), g.group(2).strip()
        st = next((c for c in courses.get(f["ccn"], []) if c["college"] == COLLEGE), None) or {}
        same_title = tnorm(st.get("title")) in (tnorm(ptitle), re.sub(r"\s+(?:i|ii|iii)$", "", tnorm(ptitle)))
        pu = page_units.get(norm_code(printed))
        if same_title and pu is not None and f.get("units") is not None and float(pu) == float(f["units"]):
            check(derived.get(printed, m["code"]) == m["code"], "%s maps to one file code" % printed)
            derived[printed] = m["code"]
        elif not same_title:
            refused.add(printed)

conf = R.load_steps()[COLLEGE]
check(conf.get("course_renumbers") == derived and len(derived) == 20,
      "the entry holds exactly the 20 pairs the records' text and the state's titles and units give: %r"
      % sorted(set(derived) ^ set(conf.get("course_renumbers") or {})))
cited = {c["printed"]: c for c in conf.get("course_renumbers_cited") or []}
check({k: c["file"] for k, c in cited.items()} == conf.get("course_renumbers"), "each pair is cited")
check(all(c["session"] == "S758" and c["catalog_sources"] == ["filed_record"] and c["title"]
          and c["units"] is not None and "Not confirmed live" in c["evidence"] for c in cited.values()),
      "each citation names the state's title and units, the records, and that the pair is not confirmed live")
check({"BUS 145", "BUS 146"} <= refused and not ({"BUS 145", "BUS 146"} & set(conf["course_renumbers"])),
      "Keyboarding I and II are no pairs: the state's titles differ")
check(R.prefix_aliases(COLLEGE) == conf["course_renumbers"] and not conf.get("prefix_aliases"),
      "the scorer reads exactly these pairs, and no subject prefix moves")

# What the pairs move, on a fresh score (the scorer with the college's renumbers, no page text).
ALL = {"19859", "19860", "39004", "40200", "40201"}
for cn in CNS:
    f = record(cn)
    cv = C.fresh_score(f).get("coverage") or {}
    check(not cv.get("none_placed") and cv.get("pass") and cv["placed"] * 2 >= cv["listed"],
          "%s: places at least half its list with the pairs read (%s of %s)" % (cn, cv.get("placed"), cv.get("listed")))
    check((cv.get("placed") == cv.get("listed")) is (cn in ALL), "%s: places all of its list: %s" % (cn, cn in ALL))
    check(f["score"]["coverage"]["placed"] * 2 < f["score"]["coverage"]["listed"],
          "%s: the filed score (before the pairs) placed under half" % cn)
f = record("40635")
check("Total Units: 0" in " ".join(f["record"]["notes"]) and (C.fresh_score(f).get("coverage") or {}).get("none_placed"),
      "40635: an empty printed list, still placing none: a real empty catalog list, no renumber")

print("%d checks, %d failures" % (n, len(failures)))
for m in failures:
    print("FAIL:", m)
sys.exit(1 if failures else 0)
