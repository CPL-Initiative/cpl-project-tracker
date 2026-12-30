#!/usr/bin/env python3
"""Make kb/reference/course_list_additions.csv: the courses active programs name that MAP's export leaves out.

    python3 kb/_course_list_additions.py --build      write the file
    python3 kb/_course_list_additions.py --check      fail when the committed file is not what this writes
    python3 kb/_course_list_additions.py --report     the counts, and every course left out with its reason

Plan: docs/plans/missing_courses_plan.md (cleared by COBIx, December 30, 2026). Sources, all committed: the Chancellor's
Office Program Course File of July 16, 2026 (which programs name which courses, the code, the title, the TOP), the
state's course file of Fall 2025 (units and credit status), and the export itself (kb/reference/coci_course_list.xlsx).

Two kinds of line so far, each read from the college's own courses:
  common course number         its code is a common course number (HIST C1001): it carries that number
  same course under a new code the college's list holds one course of that very title under another code (AHIS 10
                              became ARTH 10): `beside` names that course, and the new number stands wherever it stands
A number the export holds, and a code the export holds at the college, need no line: the pages find their card today.
"""
import argparse
import collections
import csv
import gzip
import io
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import course_list as L                                                        # noqa: E402
from common_title import tidy                                                  # noqa: E402

PROGRAM_FILE = os.path.join(HERE, "reference", "coci_program_course_file.csv.gz")
FALL_FILE = os.path.join(HERE, "reference", "cb_course_basic_fall2025.csv")
COMMON = os.path.join(HERE, "reference", "ccn_courses.json")
SOURCE = "Chancellor's Office Program Course File, July 16, 2026"
LIVE = ("Active", "Approved")                       # of a program and of a course, as kb/_build_program_course_graph.py
CREDIT = {"Y": "Credit Course", "J": "Workforce Preparation Enhanced Funding", "K": "Other Noncredit Enhanced Funding",
          "L": "Non-Enhanced Funding"}              # CB11 as the export words it
fold = lambda t: re.sub(r"[^a-z0-9]+", " ", str(t or "").lower()).strip()      # noqa: E731


def code_key(text):
    """A code as the pages compare it: no space, hyphen, slash or leading zero; the decimal point stays."""
    s = re.sub(r"[\s\-/&]+", "", str(text or "")).upper()
    return re.sub(r"(^|[^0-9.])0+([0-9])", r"\1\2", s)


def kind(credit):
    """credit, noncredit, or None where the list leaves it blank (23,983 rows of the export do)."""
    return None if not credit else "credit" if credit == CREDIT["Y"] else "noncredit"


def digits(text):
    return re.sub(r"^[A-Z&/ \-]+", "", str(text or "").upper()).lstrip("0")


def split_code(crs, common, letters=()):
    """CDEVC1000 is the common number CDEV C1000; ARTHV02F at a college that numbers its courses V01, V02 is ARTH V02F;
    any other code splits where its first figure stands (SOCI132H is SOCI 132H)."""
    m = re.match(r"^([A-Z]{2,5})(C[12]\d{3}[A-Z]?)$", crs)
    if m and "%s %s" % m.groups() in common:
        return m.groups()
    m = re.match(r"^([A-Z&/ ]+?)[ \-]?(\d.*)$", crs)
    if not m:
        return crs, ""
    subject, number = m.groups()
    return (subject[:-1], subject[-1] + number) if len(subject) > 2 and subject[-1] in letters else (subject, number)


def read_export():
    """The export by control number, and each college's codes, titles, subjects and spelling of its name."""
    held, by_code, by_title, numbers, tops = {}, {}, {}, {}, {}
    for row, extra in L.rows(path=""):                                          # the export alone
        number = " ".join(str(row[1] or "").split()).upper()
        college, code = str(row[0] or ""), ("%s %s" % (row[2] or "", row[3] if row[3] is not None else "")).strip()
        one = {"number": number, "college": college, "code": code, "title": str(row[4] or ""), "credit": row[6]}
        held.setdefault(number, one)
        by_code.setdefault((college, code_key(code)), []).append(one)
        by_title.setdefault((college, fold(row[4])), []).append(one)
        first = str(row[3] if row[3] is not None else "")[:1].upper()
        numbers.setdefault(college, collections.Counter())[first] += 1
        top = str(row[8] or "")
        if ":" in top:
            tops.setdefault(top.partition(":")[0].replace(".", ""), top)
    letters = {c: {a for a, k in n.items() if a.isalpha() and k * 2 > sum(n.values())} for c, n in numbers.items()}
    return held, by_code, by_title, letters, tops


def college_names(held):
    """The state's college code to the name the export uses, settled by the courses both files hold."""
    votes = collections.defaultdict(collections.Counter)
    for r in program_rows():
        one = held.get(r["CourseControlNumber"].strip().upper())
        if one:
            votes[r["CollegeCode"]][one["college"]] += 1
    return {k: c.most_common(1)[0][0] for k, c in votes.items()}


def program_rows():
    with gzip.open(PROGRAM_FILE) as raw:
        for r in csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8-sig", errors="replace", newline="")):
            yield r


def cards_by_number():
    """Each control number's cards on the course pages, the official number first."""
    from _build_roep_display import LIVE_MEMBERS, load_js_object
    out = {}
    for card, members in load_js_object(LIVE_MEMBERS, "CPL_UC_MEMBERS")["members"].items():
        for m in members:
            if m.get("cn"):
                out.setdefault(m["cn"], set()).add(card)
    return {n: sorted(c, key=lambda i: (re.search(r" M\d", i) is not None, i)) for n, c in out.items()}


def stop(title):
    """A title the seeding rule leaves off the cards (internship, practicum, independent study, work experience)."""
    from _seed_coci_minted_mids import STOP_PATTERNS
    return any(re.search(p, title, re.I) for p in STOP_PATTERNS)


APPRENTICE = {("Chabot College", "ECAP"), ("Santiago Canyon College", "APCD")}      # their early childhood apprenticeships
_named = {}


def apprentice(number, subject, college):
    """A course only apprenticeship programs name. It stays apart from the course of that title taught to everyone
    (Sam, 2026-12-16: "really specific to the college and trade")."""
    if not _named:
        from _build_program_course_graph import load_program_meta
        titles = {p: m["title"] for p, m in load_program_meta().items()}
        for r in program_rows():
            t = titles.get(r["ProgramControlNumber"].strip())
            if t:
                _named.setdefault(r["CourseControlNumber"].strip().upper(), set()).add("apprentic" in t.lower())
    return (college, subject) in APPRENTICE or _named.get(number) == {True}


def fall_rows():
    out = {}
    with open(FALL_FILE, encoding="utf-8-sig", errors="replace", newline="") as fh:
        for r in csv.DictReader(fh):
            out[r["CB_CONTROL_NUMBER"].strip().upper()] = r
    return out


def make():
    """(lines, why): the lines of the file in order, and every course an active program names that gets none."""
    held, by_code, by_title, letters, tops = read_export()
    cards = cards_by_number()
    names, fall = college_names(held), fall_rows()
    common = {c["ccn"]: c for c in json.load(open(COMMON, encoding="utf-8"))["courses"]}
    want = {}
    for r in program_rows():
        number = r["CourseControlNumber"].strip().upper()
        if r["ProgramStatus"] in LIVE and r["CourseStatus"] in LIVE and number and number not in held:
            want.setdefault(number, r)
    lines, found, why = [], [], collections.defaultdict(list)
    for number, r in sorted(want.items()):
        college, crs, title = names.get(r["CollegeCode"], ""), r["CrsId"].strip().upper(), " ".join(r["Title"].split())
        row = {k: "" for k in L.COLUMNS + L.EXTRA}
        subject, num = split_code(crs, common, letters.get(college, ()))
        row.update(College=college, CourseControlNumber=number, Subject=subject, Course_Number=num, CourseTitle=tidy(title),
                   CreditType=CREDIT.get(r["CourseClassificationCode"].strip(), ""),
                   TopCode=tops.get(r["TopCode"], r["TopCode"]), source=SOURCE)
        f = fall.get(number)
        if f:
            units = f["CB_UNITS_MAXIMUM"].strip()
            row.update(UnitValue=units, source=SOURCE + "; units from the state's course file, Fall 2025")
        ccn = "%s %s" % (subject, num)
        same = [o for o in by_title.get((college, fold(title)), []) if fold(title)
                and len({kind(o["credit"]), kind(row["CreditType"])} - {None}) < 2]
        if not college:
            why["the college's code is in no course we hold"].append((number, crs, title))
        elif by_code.get((college, code_key(crs))):
            why["the college's list holds that code: its card is found today"].append((number, crs, title))
        elif ccn in common:
            row.update(CommonCourseNumber=ccn, card=ccn, evidence="common course number", confidence="95")
            lines.append(row)
        elif stop(title):
            why["a title the seeding rule leaves off the cards: the next step's"].append((number, crs, title))
        elif same:
            alike = [o for o in same if digits(o["code"]) == digits(num)]
            where = {tuple(cards.get(o["number"], ())) for o in same}
            sure = len({o["number"] for o in same}) == 1
            one = (alike[0] if len({o["number"] for o in alike}) == 1
                   else same[0] if sure or (len(where) == 1 and where != {()}) else None)
            if not one:
                why["several courses of that title at the college, on more than one card: the next step's"].append((number, crs, title))
            else:
                found.append((row, one, crs))
        else:
            why["no course of that title at the college: the next step's"].append((number, crs, title))
    subject_of = lambda o: re.sub(r"[ .\-]*\S*\d\S*$", "", o["code"].upper()).strip(" .-")   # noqa: E731
    pairs = collections.Counter((r["College"], subject_of(o), r["Subject"]) for r, o, _ in found)
    for row, o, crs in found:
        bare = code_key(o["code"]).replace(".", "") == code_key(crs)
        if apprentice(row["CourseControlNumber"], row["Subject"], row["College"]) and not (
                bare or apprentice(o["number"], subject_of(o), row["College"])):
            why["an apprenticeship's course beside one that is not: they stay apart"].append(
                (row["CourseControlNumber"], crs, row["CourseTitle"], o["code"]))
            continue
        how = (95 if bare else 90 if digits(o["code"]) == digits(row["Course_Number"])
               else 85 if subject_of(o) == row["Subject"] or pairs[(row["College"], subject_of(o), row["Subject"])] > 1 else 0)
        if not how:
            why["the title alone, under another subject and another number: the next step's"].append(
                (row["CourseControlNumber"], crs, row["CourseTitle"], o["code"]))
            continue
        row.update(CourseTitle=o["title"] or row["CourseTitle"], beside=o["number"],
                   card="; ".join(cards.get(o["number"], ())), evidence="same course under a new code",
                   confidence=str(how), flag="continues %s" % o["code"])
        lines.append(row)
    return lines, why


def text(lines):
    out = io.StringIO()
    w = csv.DictWriter(out, fieldnames=L.COLUMNS + L.EXTRA, lineterminator="\n")
    w.writeheader()
    for r in sorted(lines, key=lambda r: (r["College"], r["Subject"], r["Course_Number"], r["CourseControlNumber"])):
        w.writerow(r)
    return out.getvalue()


def main():
    ap = argparse.ArgumentParser()
    for a in ("build", "check", "report"):
        ap.add_argument("--" + a, action="store_true")
    o = ap.parse_args()
    lines, why = make()
    print("lines:", len(lines), dict(collections.Counter(r["evidence"] for r in lines)))
    for k, v in sorted(why.items(), key=lambda x: -len(x[1])):
        print("  no line, %s: %d" % (k, len(v)))
        for x in v[:20] if o.report and len(v) < 60 else ():
            print("     ", *x)
    if o.build:
        with open(L.ADDITIONS, "w", encoding="utf-8", newline="") as fh:
            fh.write(text(lines))
    if o.check and open(L.ADDITIONS, encoding="utf-8", newline="").read() != text(lines):
        raise SystemExit("kb/reference/course_list_additions.csv is not what kb/_course_list_additions.py --build writes")


if __name__ == "__main__":
    main()
