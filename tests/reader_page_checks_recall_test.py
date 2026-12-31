#!/usr/bin/env python3
"""Rule A's self-recall on records whose answer is known: it finds a placing record's own page, and refuses its sisters'.

WHY. Rule A (kb/_reader_page_checks.py heading_line) is a new matcher, and a matcher tested only on hand-built fixtures
accepted the very pages it exists to refuse: an A.S. read an "Associate in Science ... for Transfer" heading, a
certificate read "Accounting: Bookkeeping - Certificate of Achievement", and a Fire Technology A.S. read "Wildland Fire
Technology AS" (S683 second reader, finding 1). This test runs rule A over the committed site-catalog records that
place courses, where the page each was read from is known to be its own, using only what the files keep of that page:
its h1, its title and its address (the committed files keep no page text).

  * recall: rule A finds the record's own page in at least RECALL_FLOOR of them, and in at least COA_FLOOR of the
    certificates (measured 2026-11-18: 10,046 of 13,243, 75.9%; certificates 4,392 of 5,489, 80.0%; the first matcher
    found 10,507 and 4,330);
  * sister pages: on a record's own page (one rule A accepts for it), rule A accepts another program of the same college
    at most SISTER_CEILING times. A pair whose titles differ only by a version ("Physics", "Physics 2.0") or not at
    all is one program filed twice, never a sister (measured 2026-11-18: 22 of 2,047,454 pairs, most of them a
    generic h1 beside a combined page's title; the first matcher accepted 1,433).

The floors sit a little under the measure, so a change that drops recall or lets sisters back in fails here.

Run from repo root: python3 tests/reader_page_checks_recall_test.py
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
os.environ.pop("CPL_READER_PAGE_CHECKS", None)
import _reader_page_checks as RC  # noqa: E402
from _program_requirements_score import places_none  # noqa: E402

BASE = os.path.join(ROOT, "kb", "program_requirements_college")
SITE_METHODS = ("sitemap_page", "link_search")
MIN_RECORDS = 10000
RECALL_FLOOR, COA_FLOOR = 0.75, 0.79
SISTER_CEILING = 30

checks, failures = [0], []


def check(cond, msg):
    checks[0] += 1
    if not cond:
        failures.append(msg)


def norm_title(t):
    return re.sub(r"[^a-z0-9]+", " ", re.sub(r"\b\d+\.\d+\b", " ", (t or "").lower())).strip()


def site_records(folder):
    """The college's site-catalog records that place courses: (record, the page's lines) each."""
    path = os.path.join(folder, "sources.json")
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as fh:
        srcs = json.load(fh)
    out = []
    for s in srcs:
        src = s.get("source") or {}
        if s.get("method") not in SITE_METHODS or not (src.get("h1") or src.get("title")):
            continue
        rp = os.path.join(folder, "records", str(s.get("control_number")) + ".json")
        if not os.path.exists(rp):
            continue
        with open(rp, encoding="utf-8") as fh:
            rec = json.load(fh)
        score = rec.get("score")
        if places_none(score) or not ((score or {}).get("coverage") or {}).get("placed"):
            continue
        lines = [src.get("h1") or "", (src.get("title") or "").split("|")[0], RC._slug_words(src.get("url"))]
        out.append((s, lines))
    return out


total = hit = coa_total = coa_hit = pairs = sisters = 0
samples = []
for college in sorted(os.listdir(BASE)):
    recs = site_records(os.path.join(BASE, college))
    own_ok = []
    for s, lines in recs:
        ok = RC.heading_line(lines, s["title"], s["award"]) >= 0
        total += 1
        hit += ok
        if RC.P.award_kind(s["award"]) == "coa":
            coa_total += 1
            coa_hit += ok
        own_ok.append(ok)
    words = [RC.title_words(s["title"]) for s, _ in recs]
    for i, (s, lines) in enumerate(recs):
        if not own_ok[i]:
            continue
        low = "\n".join(lines).lower()
        for j, (o, _) in enumerate(recs):
            if j == i or (o.get("source") or {}).get("url") == (s.get("source") or {}).get("url"):
                continue
            if norm_title(o["title"]) == norm_title(s["title"]):
                continue      # one program filed twice, or two awards of one title: page_winners() parts those
            pairs += 1
            if not words[j] or not all(w in low for w in words[j]):
                continue
            if RC.heading_line(lines, o["title"], o["award"]) >= 0:
                sisters += 1
                if len(samples) < 8:
                    samples.append("%s %r (%s) on %r" % (college, o["title"], (o["award"] or "")[:24], lines[0][:70]))

print("rule A self-recall: %d of %d (%.3f); certificates %d of %d; sister accepts %d of %d pairs"
      % (hit, total, hit / max(total, 1), coa_hit, coa_total, sisters, pairs))
check(total >= MIN_RECORDS, "the committed records hold %d site records that place courses, under %d" % (total, MIN_RECORDS))
check(hit >= RECALL_FLOOR * total, "rule A finds the own page of %d of %d placing records, under %.2f" % (hit, total, RECALL_FLOOR))
check(coa_hit >= COA_FLOOR * coa_total,
      "rule A finds the own page of %d of %d certificates, under %.2f" % (coa_hit, coa_total, COA_FLOOR))
check(sisters <= SISTER_CEILING, "rule A accepts %d sister programs on a record's own page, over %d: %s"
      % (sisters, SISTER_CEILING, "; ".join(samples)))

# ── S741: the reach of rule B's change (an entry typed without its own descriptions child page) ───────────────
# The change can move a decision only where three things hold: the rules read the program (its filed record places
# none, or a filed read refused it: mark()), its catalog's reader joins an entry with its child pages (curriQunet
# alone sets RC.OWN_PARTS; tests/reader_page_checks_test.py pins that), and rule A accepts the entry for the program.
# The committed files keep no page text, so the count here is by each marked program's filed page, through its h1,
# title and address, as above. Measured 2026-11-27 at b896d6f4: 50 marked programs at the 27 curriQunet catalogs,
# 25 with a filed page, and rule A accepts 2 of the 25, both at San Diego City: Cosmetology 22367 and CPA Preparatory
# Program 38732. The other 23 sit on a sister's entry, which rule A refuses whatever rule B says.
#
# On held text: college-page-read 45954122786 read San Diego City's four marked programs' entries as the capture
# reads them. Typed whole, all four are descriptions (each entry's Courses tab), so the rule as it stood refuses
# all four. With the change, at the reader's own bar (ACCEPT_SHARE of the listed courses on the entry's other pages):
#   * 22367 reads its own entry (right): Requirements prints COSM 50L to 80L and "Total Units: 24.0".
#   * 38732 reads the catalog's one entry of its title, "Certified Public Accountant Preparatory Program -
#     Certificate of Performance: City", 6 units, 3 of its 5 listed courses, where the state lists a Certificate of
#     Achievement of 16 units or more: another award's page (wrong), by rule A's reading of "Certificate".
#   * 22352 and 22333 stay refused (right): each sits on a sister's entry.
# Admitted 2, right 1 and wrong 1. So the change asks for every listed course (RC.OWN_REST_SHARE): admitted 1
# (22367), right 1, wrong 0, and the other three refused as before.
#
# Two checks hold that count (S741 review: a count of reach alone still passed with the share back at 0.5). The
# reach is pinned to the two programs read: a third fails here, so its page is read before a capture files it. And
# the four entries' held text, kept below as each entry's Requirements page prints its courses, is put to the rule:
# it admits 22367 alone, and at the reader's own share it would admit 38732 too.
REVIEWED = {("san_diego_city", "22367"), ("san_diego_city", "38732")}
# S757: Reedley 43050 Health Care Interpreter (a noncredit program) joins them, read on 2026-11-30 (capture and read
# 46368778147). Its entry is headed "Health Care Interpreter, Certificate of Completion", the noncredit award, and
# the filed record's required courses are HCI 314, 315 and 316 where the state lists HLTH314, HLTH315 and HLTH316:
# the program's own page, under another subject code, so the record places none of the state's list.
REVIEWED = REVIEWED | {("reedley", "43050")}
# S768n: two noncredit programs the item 1 round pins (Sam's sort, #4094) join them, read on 2026-12-03. Allan Hancock
# 43479 Personal Care Attendant is headed "Personal Care Attendant - Certificate of Completion" (capture 47057203039,
# read 47078673351) and Fresno City 30874 Maintenance Mechanic "Maintenance Mechanic, Certificate of Completion - Major
# #806V" (read 47076892984): each is the program's own page under the noncredit award. Fresno's record prints MM 370,
# 371 and 372 where the state lists MMCTC370 to 372, Reedley's case; Hancock's prints HLTH 7001 and 7002 and places
# neither (hunt-programs-i1read-own-page-places-none, owner Sky (Programs), recheck 2026-12-05).
REVIEWED = REVIEWED | {("allan_hancock", "43479"), ("fresno_city", "30874")}
# S880 (2026-12-30): five older transfer degrees join them. Each one's record held the entry of its 2.0 version, which its
# catalog prints in its place, so kb/reference/programs/wrong_page_round_s880b_2026-12-30.json answers the degree as not in
# the catalog and its record is empty now. An empty record places none, so the rules read the degree again, and rule A,
# which sets a version aside, accepts the 2.0 entry for it. Rule B's change admits none of the five: the 2.0 version's own
# record, read from that entry, holds 6 of 8, 12 of 24, 18 of 27, 5 of 8 and 7 of 10 of the courses the state lists for the
# older degree, and the change asks for every one (RC.OWN_REST_SHARE). The check below reads the counts from the round.
NEWER = {("berkeley_city", "41778"), ("irvine_valley", "30627"), ("saddleback", "31469"), ("san_diego_city", "32691"),
         ("san_diego_miramar", "32568")}
REVIEWED = REVIEWED | NEWER
# S881 (2026-12-31): seven more, the same way (wrong_page_round_s881b_2026-12-31.json). The newer version's own record prints 7 of
# 10, 17 of 21 and 12 of 15 of the courses the state lists for the first three below, so the change admits none of them. It prints
# every course the state lists for the other four, so the change would admit the newer version's entry for each: the courses do not
# part the two versions there, and the answer on file does. A capture that files one of the four again is held to that answer first.
NEWER_S881 = {("imperial_valley", "31457"): (7, 10), ("irvine_valley", "31974"): (17, 21), ("palomar", "32058"): (12, 15),
              ("allan_hancock", "31828"): (9, 9), ("cuesta", "31857"): (13, 13), ("cuesta", "32153"): (2, 2), ("riverside_city", "32745"): (7, 7)}
REVIEWED = REVIEWED | set(NEWER_S881)
marked = with_page = by_heading = catalogs = 0
reach = []
reached = set()
for college in sorted(os.listdir(BASE)):
    folder = os.path.join(BASE, college)
    try:
        with open(os.path.join(folder, "capture.json"), encoding="utf-8") as fh:
            platform = (json.load(fh) or {}).get("platform")
        with open(os.path.join(folder, "sources.json"), encoding="utf-8") as fh:
            filed = {s.get("control_number"): s for s in json.load(fh)}
    except (OSError, ValueError):
        continue
    if platform != "curriqunet":
        continue
    catalogs += 1
    for cn in sorted(RC.places_none_filed(folder) | RC.refused_standing(folder)):
        marked += 1
        s = filed.get(cn) or {}
        src = s.get("source") or {}
        if not src:
            continue
        with_page += 1
        lines = [src.get("h1") or "", (src.get("title") or "").split("|")[0], RC._slug_words(src.get("url"))]
        if RC.heading_line(lines, s.get("title"), s.get("award")) >= 0:
            by_heading += 1
            reach.append("%s %s %r" % (college, cn, (src.get("h1") or "")[:60]))
            reached.add((college, cn))
print("rule B's change, its reach: %d marked programs at %d curriQunet catalogs, %d with a filed page, rule A "
      "accepts %d: %s" % (marked, catalogs, with_page, by_heading, "; ".join(reach) or "none"))
check(catalogs >= 20, "the committed captures hold %d curriQunet catalogs, under 20" % catalogs)
check(reached <= REVIEWED, "rule B's change reaches a marked program whose entry no read has held to it: %s"
      % "; ".join(sorted("%s %s" % x for x in reached - REVIEWED)))
with open(os.path.join(ROOT, "kb", "reference", "programs", "wrong_page_round_s880b_2026-12-30.json"), encoding="utf-8") as fh:
    said = {(p["slug"], p["cn"]): re.search(r" prints (\d+) of the (\d+) courses the state lists for this one", p["evidence"])
            for p in json.load(fh)["programs"]}
short = {k: tuple(int(x) for x in said[k].groups()) for k in NEWER if said.get(k)}
check(set(short) == NEWER and all(n < RC.OWN_REST_SHARE * of for n, of in short.values()),
      "rule B's change would admit the entry of a newer version for an older degree, or its count is not on file: %r" % short)

with open(os.path.join(ROOT, "kb", "reference", "programs", "wrong_page_round_s881b_2026-12-31.json"), encoding="utf-8") as fh:
    said7 = {(p["slug"], p["cn"]): p for p in json.load(fh)["programs"]}
counts7 = {}
for k in NEWER_S881:
    m = re.search(r" prints (?:(\d+) of the|all) (\d+) courses the state lists for this one", said7[k]["evidence"]) if k in said7 else None
    counts7[k] = m and (int(m.group(1) or m.group(2)), int(m.group(2)))
admitted7 = {k for k, c in counts7.items() if c and c[0] >= RC.OWN_REST_SHARE * c[1]}
emptied7 = {k for k in NEWER_S881 if k[1] in RC.places_none_filed(os.path.join(BASE, k[0]))}
check(counts7 == NEWER_S881 and len(admitted7) == 4 and all(said7[k]["recommendation"] == "D" for k in NEWER_S881) and emptied7 == set(NEWER_S881),
      "S881's seven older degrees: the counts on file, the four that only the answer on file parts from the newer version, or their "
      "emptied records moved: %r, admitted %r" % (counts7, sorted(admitted7)))

# What the rule admits, on the four entries' held text (college-page-read 45954122786): each entry's title, the
# courses its Requirements page prints, and a Courses page of descriptions; each program's title, award and the
# courses the state lists for it.
import _program_requirements_college as C  # noqa: E402
import _program_requirements_pilot as P  # noqa: E402
SDC = "https://sdccd.curriqunet.com/catalog/alias/city26-27/iq/"
COA_SD = "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units"
HELD = [
    ("22367", "Cosmetology", COA_SD, "COSM 50L, COSM 60L, COSM 70L, COSM 80L",
     15788, "Cosmetology - Certificate of Achievement: City", "COSM 50L, COSM 60L, COSM 70L, COSM 80L"),
    ("38732", "Certified Public Accountant (CPA) Preparatory Program", COA_SD,
     "ACCT 119, ACCT 120, ACCT 125, ACCT 135, ACCT 220",
     15760, "Certified Public Accountant Preparatory Program - Certificate of Performance: City",
     "ACCT 119, ACCT 125, ACCT 135"),
    ("22352", "Honeywell Tool and Die Apprenticeship", COA_SD,
     "COMMC 1000, ENGE 151, ENGLC 1000, MACT 140, MATH 104, MFET 105",
     15821, "Manufacturing Fundamentals - Certificate of Performance: City",
     "MFET 101, MFET 105, MFET 115, MFET 120, MFET 107G, MFET 114, MFET 107H"),
    ("22333", "Communications Technician Apprenticeship",
     "Certificate of Achievement requiring 30S/45Q to fewer than 60S/90Q units",
     "ELDT 123, ELDT 123L, ELDT 124, ELDT 124L, ELDT 143, ELDT 143L, ELDT 144, ELDT 144L, ELDT 225, ELDT 225L, "
     "ELDT 228, ELDT 228L, ELDT 229, ELDT 229L, ELDT 232, ELDT 232L",
     15651, "Electronics - Certificate of Achievement: City",
     "ELDT 123, ELDT 123L, ELDT 124, ELDT 124L, ELDT 125, ELDT 125L, ELDT 126, ELDT 126L, ELDT 143, ELDT 143L, "
     "ELDT 144, ELDT 144L"),
]


def held_page(node, entry_title, printed):
    codes = printed.split(", ")
    requirements = {"page": {"text": "Requirements"}, "body": [{"text": "<div>COURSES REQUIRED FOR THE MAJOR:</div>"
                    + "".join("<div>%s</div><div>A course (Active)</div><div>3.0</div>" % c for c in codes)}]}
    courses = {"page": {"text": "Courses"}, "body": [{"text": "".join(
        "<div>%s</div><div>%s</div><div>A course</div><div>Grading:</div><div>Letter Grade Only</div>"
        "<div>Advisory: none.</div>" % tuple(c.split()) for c in codes)}]}
    return C.cq_page({"id": node, "text": entry_title, "aliaspath": "15604/15945/%d" % node},
                     {"page": {"text": entry_title}, "body": []}, SDC, [requirements, courses])


def admitted():
    out = []
    for cn, title, award, listed, node, entry_title, printed in HELD:
        program = {"control_number": cn, "title": title, "award": award, "shape": "certificate", "status": "Active",
                   "closed_list": [{"code": c} for c in listed.split(", ")], "load_id": None, RC.MARK: True}
        page = held_page(node, entry_title, printed)
        whole = dict(page, got={k: v for k, v in page["got"].items() if k != RC.OWN_PARTS})
        if RC.page_type(page["body"]) != "descriptions" or C.candidates(program, [whole]):
            out.append(cn + " (the fixture is not the refused page)")
        elif C.candidates(program, [page]):
            out.append(cn)
    return out


now = admitted()
share = RC.OWN_REST_SHARE
RC.OWN_REST_SHARE = P.ACCEPT_SHARE
try:
    at_half = admitted()
finally:
    RC.OWN_REST_SHARE = share
print("rule B's change on the four held entries: admits %s; at the reader's own share it would admit %s"
      % (now, at_half))
check(now == ["22367"], "the change admits 22367 alone of the four held entries (right 1, wrong 0), got %r" % now)
check(at_half == ["22367", "38732"], "at the reader's own share the change also admits 38732 from the Certificate "
      "of Performance entry (right 1, wrong 1): the count this test holds the share to, got %r" % at_half)

for f in failures:
    print("FAIL:", f)
print("%d/%d checks passed: reader page checks, self-recall" % (checks[0] - len(failures), checks[0]))
sys.exit(1 if failures else 0)
