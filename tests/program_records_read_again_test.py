#!/usr/bin/env python3
"""The program records read again, against the words the page reader printed, and the re-read that puts them in place (S880).

kb/program_requirements_college/reread_20261229_empty_1.json names ninety programs whose live record held no course, or
another program's. kb/_program_records_read_again.py filed a new record for each one its 2026-27 catalog prints with its
courses. tests/fixtures/program_records_read_again_pages.json holds the lines each was read from.

WHAT GOES RED HERE.
  1. A record that differs from its page. This file holds one reader a college (READERS): it turns the printed lines into
     a heading, lists, courses, units, a total and outcomes, and knows nothing of the record. The two have to agree list by
     list, so a course the page does not print and a course the record leaves out are both red. Each guard also runs on
     spoiled copies (tests/missing_records_common.py SPOILS, and FIGURES here), so a check that passes everything is red.
  2. A record filed with a score that its own lines do not give, or one whose options the scorer joins otherwise than the
     page prints them (Taft's Master Teacher, 30281, the one record here that option_parts fires on).
  3. A record the re-read would not post, or one it would post beside them: a college's new records share one run, newer
     than the run each replaces, and no other record of the college carries it. C.reread is run here with a stand-in for
     the database, and its rows carry the confidence and the flag. The one program with no live record (College of the
     Desert's 36139) goes in by the load, which is run the same way.
  4. An outcome or a career that the earlier record held and that stands in neither the new one, its notes nor the manifest.
  5. A program of the list with no verdict, or with one and no reason.

Offline, no network, no database. tests/taft_plo_handover_s819_test.py runs this file (tests/every_test_runs_test.py UNRUN).
"""
import collections
import contextlib
import copy
import csv
import gzip
import io
import json
import os
import re
import shutil
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from missing_records_common import COUNT, FAILS, LIVE, N, NO_DEGREE, R, S, SPOILS, a_list, check, differs, ends, read  # noqa: E402
from missing_records_s880g_test import shasta  # noqa: E402  (Shasta's catalog prints this emphasis as it prints the others)
import _program_outcomes_add as O  # noqa: E402
import _program_records_read_again as RA  # noqa: E402
import _program_requirements_college as C  # noqa: E402

PAGES = os.path.join("tests", "fixtures", "program_records_read_again_pages.json")
SIZE = {"courses": 2138, "outcomes": 179, "careers": 98}      # what the records hold, all together
FIG = r"\d+(?:\.\d+)?"


# ── what the readers share ──
def joined(lines):
    """Printed lines as one text: a word cut at a line's end is whole again."""
    return " ".join(re.sub(r"(?<=[a-z])- (?=[a-z])", "", " ".join(x.strip() for x in lines)).split())


def between(lines, opens, closes=None):
    """The lines after the first that matches opens, up to the next that matches closes."""
    i = next(k for k, x in enumerate(lines) if re.search(opens, x))
    return lines[i + 1:next((k for k in range(i + 1, len(lines)) if closes and re.search(closes, lines[k])), len(lines))]


def items(lines, mark):
    """The items of a list, each opened by a mark (a number or a bullet) and run over as many lines as it needs."""
    out = []
    for x in lines:
        if re.match(mark, x):
            out.append([re.sub(mark, "", x, count=1)])
        elif out:
            out[-1].append(x)
    return [joined(x) for x in out]


def how(words):
    """What a list's heading asks for: its rule, how many, and the units it names."""
    units = re.search(r"(?:Select|Choose|Complete|COMPLETE)(?: any| and complete)?(?: \w+ \()?\(? ?(\d+)\)?(?:-(\d+))? units?", words)
    some = re.search(r"(?:Select|Complete|COMPLETE) (\w+)(?: of the \w+)?(?: courses?\b| COURSES?\b| (?:of|from) the following)", words)
    if units:
        return "choose_units", float(units.group(1)), ends(units.group(1), units.group(2))
    if some:
        return "choose_courses", COUNT.get(some.group(1)) or int(some.group(1)), None
    return "recommended" if words.startswith("Recommended") else "all", None, None


def listed(name, figure=None, group=None, words=None):
    rule, minimum, units = how(words or name)
    return a_list(re.sub(r"\s*:$", "", name), rule, minimum, figure or units, group)


def page(heading, lists, total, outcomes, **more):
    return {"heading": heading, "lists": [b for b in lists if b["courses"]], "total": total, "outcomes": outcomes, **NO_DEGREE, **more}


# ── the web catalogs that print a table: 'CODE<tab>Title<tab>Units' ──
CODE = re.compile(r"^(or )?([A-Z][A-Z_]+[- ][A-Z]?\d[0-9A-Z]*)(?:/([A-Z]?\d[0-9A-Z]*))?$")
COLUMNS = re.compile(r"^(?:Course List.*|Code( Number)?|Course( Code| ID)?|Title|Units|-+|Any .* course [A-Z]+ [A-Z]\d+-.*)$")


def table(lines):
    """The lists of a table, and the figure each total prints with the list it stands under. A heading opens a list. A code
    alone on its line has its title on the next. 'or' before a code, an honors number after a slash and '(also CODE)' name
    another choice for the course above."""
    lists, totals, titled = [], [], True
    for x in lines:
        c = [y.strip() for y in x.split("\t")]
        m = CODE.match(c[0])
        if m:
            figure = re.match(r"^(%s)(?:-(%s))?$" % (FIG, FIG), c[-1]) if len(c) > 2 else None
            units = (float(figure.group(1)), figure.group(2) and float(figure.group(2))) if figure else (None, None)
            row = [(m.group(2),) + units] + ([(m.group(2).split(" ")[0] + " " + m.group(3),) + units] if m.group(3) else [])
            if m.group(1):
                lists[-1]["courses"][-1].extend(row)
            else:
                lists[-1]["courses"].append(row)
            titled = len(c) > 1
        elif not titled:
            titled = True
            lists[-1]["courses"][-1].extend((y, None, None) for y in re.findall(r"\(also ([A-Z]+ \d+[A-Z]?)\)", x))
        elif re.match(r"^(?:CERTIFICATE TOTAL|Total (?:Major )?Units|Required Core Units)", c[0]):
            totals.append((len(lists), ends(c[-1])))
        elif not COLUMNS.match(c[0]):
            new = listed(c[0], ends(c[1]) if len(c) > 1 else None)
            if lists and not lists[-1]["courses"]:       # a second line under a list's name: what it asks for, or another table's count
                if new["rule"] != "all":
                    lists[-1].update({k: new[k] for k in ("rule", "minimum", "figure")})
            else:
                lists.append(new)
    for n, figure in totals[:-1]:                        # a total with more after it is its own list's figure
        lists[n - 1]["figure"] = figure
    return lists, totals[-1][1] if totals else None


def tabled(opens, closes, says, says_end=None, heading=0):
    """A reader for a page whose table runs from opens to closes and whose outcomes run from says to says_end."""
    def reader(lines):
        lists, total = table(between(lines, opens, closes))
        return page(lines[heading], lists, total, between(lines, says, says_end))
    return reader


def cerritos(lines):
    out = tabled(r"^Program Requirements$", r"^ASSOCIATE OF SCIENCE DEGREE", r"^Program Student Learning Outcomes$", r"^Program Requirements$")(lines)
    return dict(out, degree=ends(re.search(r"Complete a minimum of (\d+) units", lines[-1]).group(1)))


def ventura(lines):
    out = tabled(r"^\[Tab: REQUIREMENTS\]$", r"^VCCCD General Education Pattern$", r"^Upon successful completion")(lines)
    says = {k: ends(v) for k, v in (x.split("\t") for x in between(lines, r"^VCCCD General Education Pattern$", r"^Upon") if "(" not in x)}
    return dict(out, **{"general education": says["VCCCD General Education Units"], "electives": says["Elective Units"],
                        "degree": says["Total Units for the A.S. Degree"]})


def orange_coast(lines):
    """A program's own page, then the page of each specialization it sends the student to, then the department's careers."""
    at = [k - 1 for k, x in enumerate(lines) if x.startswith("Control Number: ")]
    parts = [lines[a:b] for a, b in zip(at, at[1:] + [len(lines)])]
    lists, total = table(between(parts[0], r"^Course List", r"^OCC AS General Education|^Specialization Certificates$"))
    for p in parts[1:]:
        inner, units = table(between(p, r"^Course List", r"^Careers related"))
        b = a_list(p[0].replace(", Certificate of Achievement", ""), figure=units, group=next(x for x in lines if x == "Specialization Certificates"))
        for y in inner:                                  # 'Select one course': its courses are one choice of the specialization
            b["courses"] += y["courses"] if y["rule"] == "all" else [[e for row in y["courses"] for e in row]]
        lists.append(b)
    degree = [ends(x.split("\t")[1]) for x in parts[0] if x.startswith("Total Minimum Degree Units")]
    return page(lines[0], lists, total, between(parts[0], r"^Program Learning Outcomes$", r"^\[Tab"), degree=degree[0] if degree else None)


def moorpark(lines):
    """An area to a table. A list with no words of its own ('3A. Arts') takes one course, as the line under its area says."""
    lists, area = [], ""
    for k, x in enumerate(lines):
        if re.match(r"^Area \d - ", x):
            area, name = lines[k + 1], x
        elif re.match(r"^\d[A-C]?\. [A-Z][^\t]*$", x) and len(x) < 60:
            name = x
        elif x == "Course List":
            own = lines[k - 1] if lines[k - 1].startswith("One course: ") else area
            ask = re.match(r"^(?:One|Select and complete (\w+)) courses?(?: from two academic disciplines)?[:.] (\d) semester", own)
            rows, _ = table([name] + [y for y in between(lines[k:], r"^Course ID", r"^[^\t]*$")])
            lists.append(dict(a_list(name, "choose_courses", COUNT[(ask.group(1) or "one") if ask else "one"], ends(ask.group(2)) if ask else None),
                              courses=rows[0]["courses"]))
    said = between(lines, r"^Upon successful completion")
    return page(lines[0], lists, ends(re.search(r"minimum of (\d+)-semester units", joined(lines)).group(1)),
                items([re.sub(r"^(\d[A-C]?(?: or \d[A-C])?\. )", r"* \1", x) for x in said], r"^\* "))


# ── the web catalogs that print a course over several lines ──
def bakersfield(lines):
    """'AGBSB2 - Title', its units on the next line; each list's heading ends with its own total."""
    lists, total = [], None
    for x, y in zip(lines, lines[1:] + [""]):
        said, row = re.search(r" \(Total (%s)(?: - (%s))?\)$" % (FIG, FIG), x), re.match(r"^([A-Z]+\d+) - ", x)
        if said and x.startswith(lines[0]):
            total = ends(*said.groups())
        elif said:
            lists.append(listed(x, ends(*said.groups())))
        elif row:
            lists[-1]["courses"].append([(row.group(1), float(y), None)])
    return page(lines[0], lists, total, items(lines, r"^\d\. "))


def curriqunet(lines):
    """A code, its title and its units, a line each. A list's name has its figure on the next line; Reedley prints no name."""
    named = next(k for k, x in enumerate(lines) if k and x.endswith("Certificate of Achievement") or " (formerly " in x or k == 0 and " - " in x)
    lists, either = [], False
    body = between(lines, r"^UNITS$")
    for k, x in enumerate(body):
        if re.match(r"^[A-Z]{2,4} \d+$", x):
            low, _, high = body[k + 2].partition("-")
            lists = lists or [a_list("Required Courses")]
            row = (x, float(low), float(high) if high else None)
            if either:
                lists[-1]["courses"][-1].append(row)
            else:
                lists[-1]["courses"].append([row])
            either = False
        elif x == "OR":
            either = True
        elif re.match(r"^%s$" % FIG, body[k + 1] if k + 1 < len(body) else "") and not re.match(r"^%s$|^Total" % FIG, x) \
                and not re.match(r"^[A-Z]{2,4} \d+$", body[k - 1] if k else ""):
            lists.append(listed(x, ends(body[k + 1])))
    total = next(re.match(r"^Total ?: (%s)$" % FIG, x).group(1) for x in lines if x.startswith("Total :") or x.startswith("Total:"))
    return page(lines[named], lists, ends(total), between(lines, r"^(?:Program )?Learning Outcome\(s\):$", r"^SUBJECT #$|^Certificate Requirements"))


def taft(lines):
    """'CODE<tab>Title', its units on the next line. Three options stand for one another, and each may ask for a choice of its own."""
    lists, group, option = [], None, ""
    for x, y in zip(lines, lines[1:] + [""]):
        c = x.split("\t")
        row, opens = re.match(r"^[A-Z]{2,5}(?: |C)\d{4}$", c[0]), re.match(r"^(Option \d: )", x)
        if row:
            units = re.match(r"^(%s) Credits\(s\)$" % FIG, y)
            lists[-1]["courses"].append([(c[0], float(units.group(1)) if units else None, None)])
        elif re.match(r"^\d units of specialization .*:$", x):
            group = x[:-1]
        elif opens:
            option = opens.group(1)
            lists.append(a_list(x, group=group))
        elif re.match(r"^Choose \d units? from the following", x):
            lists.append(listed(option + x, group=group))
        elif x == "Required Courses" or re.match(r"^Select .*:$", x):
            lists.append(listed(x))
    total = [ends(x.split(": ")[1]) for x in lines if x.startswith("Total Credit Hours: ")]
    said = between(lines, r"(?:a student|students) will be able to:$", r"^Courses$")
    return page(lines[0], lists, total[0] if total else lists[0]["figure"], said)


# ── the catalogs that are one PDF ──
def santiago_canyon(lines):
    """Each course and each list ends with '(Total Units 3.0 - 3.0)', on its own line or the next."""
    lists, total = [], None
    for x, y in zip(lines, lines[1:] + [""]):
        said = re.search(r"\(Total Units (%s) - (%s)\)$" % (FIG, FIG), x) or re.search(r"^[^:]*\(Total Units (%s) - (%s)\)$" % (FIG, FIG), y)
        row, name = re.match(r"^[A-Z]{2,4}\d{3} ", x), re.match(r"^(.*): \(Total", x)
        if row:
            lists[-1]["courses"].append([(row.group().strip(), float(said.group(1)), None)])
        elif name:
            lists.append(listed(name.group(1), ends(*said.groups()), words=name.group(1).replace("nine (9)", "9")))
        elif x.startswith("(Total Units") and not lists:
            total = ends(*said.groups())
    return page(lines[0], lists, total, between(lines, r"^Learning Outcomes$"))


def dotted(lines, code):
    """The rows of a PDF's list: a code, a title, dots, units. 'OR' on its own line makes the next course another choice."""
    out, either = [], False
    for x in lines:
        row = re.match(r"^\*?(%s)\*? ?(?:\.+ +)?\D.*?[ .]\(?(%s)\)?$" % (code, FIG), x)
        if row:
            course = (row.group(1), float(row.group(2)), None)
            if either:
                out[-1].append(course)
            else:
                out.append([course])
        either = x == "OR"
    return out


def los_angeles_valley(lines):
    last = next(k for k, x in enumerate(lines) if x.startswith(("Total: ", "Major Units: ")))
    figures = re.findall(r"\d+", lines[last])
    opens = [k for k, x in enumerate(lines) if re.match(r"^(?:LIST [AB]:? )?COMPLETE ", x)] + [last]
    lists = [dict(listed(lines[a], words=re.sub(r"^LIST [AB]:? ", "", lines[a]).replace("THE FOLLOWING 5", "").replace("THE FOLLOWING 6", "")),
                  courses=dotted(lines[a + 1:b], r"[A-Z]+ \d{3}")) for a, b in zip(opens, opens[1:])]
    said = [x for x in between(lines, r"^Program Student Learning Outcomes:$", r"^COMPLETE THE") if not x.startswith("Estimated time")]
    return page(lines[0], lists, ends(figures[0]), items(said, r"^\d\. "), degree=ends(figures[1]) if len(figures) > 1 else None)


def los_angeles_southwest(lines):
    """What a student needs before admission is in no list; a year's two semesters are one list."""
    opens = [k for k, x in enumerate(lines) if re.match(r"^(?:First Year|Second Year|Required) Courses:", x)]
    opens.append(next(k for k, x in enumerate(lines) if x.startswith("TOTAL UNITS")))
    lists = [dict(listed(" ".join(lines[a].split())), courses=dotted(lines[a + 1:b], r"[A-Z]+(?: [A-Z]+)? C?\d{3,4}[AB]?")) for a, b in zip(opens, opens[1:])]
    said = between(lines, r"^Program (?:Graduate|Learning) Outcomes:$", r"^Prerequisite Courses|^Required Courses")
    return page(lines[0], lists, ends(lines[opens[-1]].split()[-1]), items(said, r"^\d\. "))


def los_angeles_pierce(lines):
    """One run of codes, its subject printed once: 'ANTHRO 102 (3 units), 105 (3 units)'."""
    state = lines.index("(STATE CODE 19181)")
    ask = next(x for x in lines if x.startswith("Complete 18 units in one of the areas"))
    out, subject = listed(ask.rstrip(".")), None
    text = joined(between(lines[state:], r"pass-no pass. basis\.$", r"EMPHASIS TOTAL UNITS"))
    for word, number, units in re.findall(r"(?:([A-Z][A-Z ]*) )?(C?\d{3,4}[A-Z]?(?:-\d)?),? \((\d) units?\)", text):
        subject = word or subject
        out["courses"].append([("%s %s" % (subject, number), float(units), None)])
    said = between(lines, r"^PROGRAM LEARNING OUTCOMES$", r"^CHOOSE A SINGLE AREA")
    total = re.search(r"EMPHASIS TOTAL UNITS[. ]+(\d+)", joined(lines)).group(1)
    return page(" ".join(lines[state - 2:state]), [out], ends(total), items(said, r"^• "))


# ── the Cal-GETC pattern: an area's name, what it asks for, then subjects with their numbers ──
OPENS = re.compile(r"^(?:AREA \d ?[-–]|\d[A-C]? ?[-–.] ?|\d[A-C] |[AB]\. )")
SUBJECT = r"&?[A-Z][A-Z.&]*(?: +&?[A-Z][A-Z.&]*)*"
NUMBER = r"C?\d{3,4}[A-Z]{0,2}\b"
RUN = re.compile(r"(?:(%s) )?\b(%s)" % (SUBJECT, NUMBER))


def pattern(heading, total, lines, lab=False):
    """Every area that names courses is a list. Its name is all that is printed before its first course, which opens a line
    or follows the name's own colon."""
    at, lists = [k for k, x in enumerate(lines) if OPENS.match(x)], []
    for a, b in zip(at, at[1:] + [len(lines)]):
        beside = re.match(r"^([^:]*): (%s %s.*)$" % (SUBJECT, NUMBER), lines[a])
        k = next((n for n in range(a + 1, b) if re.match(r"^%s +%s" % (SUBJECT, NUMBER), lines[n])), None)
        if not beside and k is None:
            continue                                     # an area over other areas
        name, text = (beside.group(1), [beside.group(2)] + lines[a + 1:b]) if beside else (joined(lines[a:k]), lines[k:b])
        text = re.sub(r"\((?:formerly [^)]*|with \d+)\)", "", joined(text))
        some = re.search(r"\b(one|two|\d) (?:\(\d\) )?courses?\b", name, re.I)
        units = re.search(r"\b(three|six|\d) (?:lower-division )?semester", name, re.I)
        many = (COUNT.get(some.group(1).lower()) or int(some.group(1))) if some else 1
        figure = ends(str(COUNT.get(units.group(1).lower(), units.group(1)))) if units else None
        name = re.sub(r"[ .:]*$", "", re.sub(r" Corequisite lecture noted.*| Choose (?:one|two) .*", "", name))
        rows, subject = [], None
        for word, number in RUN.findall(text):
            subject = " ".join(word.split()) or subject
            code = "%s %s" % (subject, re.sub(r"(?<=\d{3})L$", "", number) if lab else number)
            rows += [] if [(code, None, None)] in rows else [[(code, None, None)]]
        lists.append(dict(a_list(name, *(("all", None) if many == 1 and len(rows) == 1 else ("choose_courses", many)), figure), courses=rows))
    return page(heading, lists, total, [])


def cal_getc(lines):
    """East Los Angeles, Los Angeles Mission, West Los Angeles and Canyons: each prints the certificate, then the pattern."""
    start = next(k for k, x in enumerate(lines) if re.match(r"^(?:AREA 1 |1\. +E)", x))
    said = re.search(r"(\d\d)-unit Cal-GETC|Cal-GETC: (\d\d) units|Plan totals (\d\d) ", joined(lines))
    west = "W044945D" in " ".join(lines[:start])
    body = [x for x in lines[start:] if not re.match(r"^(?:Note: Students taking|should consult with|\(Course must be taken|AP credit is not|2026-2027 LOS|CURRICULUM|This Cal)", x)]
    heading = lines[0] if lines[1] != "Certificate of Achievement" else " ".join(lines[:2])
    out = pattern(heading, ends(next(y for y in said.groups() if y)) if said else None, [re.sub(r"[Δ†+*◊]", "", x) for x in body], lab=west)
    return dict(out, outcomes=items(between(lines, r"^of this program, students will be able to", r"^• Cal-GETC"), r"^\d\. ")) if west else out


def east_los_angeles(lines):
    if lines[0] == "Cal-GETC":
        return cal_getc(lines)
    opens = [k for k, x in enumerate(lines) if re.match(r"^[A-Z]+ SESSION$", x)]
    opens.append(next(k for k, x in enumerate(lines) if x.startswith("TOTAL UNITS REQUIRED")))
    row = re.compile(r"([A-Z]+(?: TH)? \d{3})[*+]* \D.*?\.[ .]+(\d)(?= |$)")
    lists = [dict(a_list(lines[a]), courses=[[(code, float(units), None)] for code, units in row.findall(joined(lines[a + 2:b]))]) for a, b in zip(opens, opens[1:])]
    return page(" ".join(lines[:2]), lists, ends(lines[opens[-1]].split()[-1]), items(between(lines, r"^be able to:$", r"^FALL SESSION$"), r"^• "))


def shasta_emphasis(lines):
    """As its round's reader has it; the star after a list's name sends to the list's footnote and is no part of the name."""
    out = shasta(lines)
    return dict(out, lists=[dict(b, name=b["name"].rstrip("*")) for b in out["lists"]])


def victor_valley(lines):
    """The outcomes are the department's list for all of its programs. The one for Basic Masonry and Concrete, a program of
    its own, is not this program's (the record's plo_handover says so)."""
    out = tabled(r"^Course List$", r"^Program Learning Outcomes$", r"^Upon completion of this program")(lines)
    return dict(out, outcomes=[x for x in out["outcomes"] if "masonry" not in x])


READERS = {
    "bakersfield": bakersfield, "cerritos": cerritos, "college_of_the_canyons": cal_getc,
    "college_of_the_desert": tabled(r"^Course List$", r"^--- a tab", r"^Upon satisfactory completion"),
    "cuyamaca": tabled(r"^Course List$", r"^Plus General", r"^Upon successful completion", r"^Career Opp"),
    "east_los_angeles": east_los_angeles, "feather_river": curriqunet,
    "golden_west": tabled(r"^Course List", None, r"^Program Learning Outcomes$", r"^Potential careers"),
    "grossmont": tabled(r"^Note: All courses", r"^Plus General", r"^Upon successful completion", r"^Associate Degree"),
    "long_beach_city": tabled(r"^Course List$", None, r"^Program Student Learning Outcome$", r"^\[Tab"),
    "los_angeles_mission": cal_getc, "los_angeles_pierce": los_angeles_pierce, "los_angeles_southwest": los_angeles_southwest,
    "los_angeles_valley": los_angeles_valley, "moorpark": moorpark, "orange_coast": orange_coast,
    "pasadena_city": tabled(r"^Course List$", None, r"^Program Outcomes$", r"^Required Courses$", heading=1),
    "reedley": curriqunet, "santiago_canyon": santiago_canyon, "shasta": shasta_emphasis,
    "sierra": tabled(r"^Course List$", r"^Program Student Learning", r"^Program Student Learning"), "taft": taft, "ventura": ventura,
    "victor_valley": victor_valley, "west_los_angeles": cal_getc}
# The one figure a record keeps from the earlier read that no page read again prints; its note says so.
KEPT_FIGURE = {"17627": {"general education": (27.0, 34.0)}}


def reader_of(cn, slug):
    return lambda lines: dict(READERS[slug](lines), **KEPT_FIGURE.get(cn, {}))


# ── options: the units each one asks for, as the page prints them and as the scorer joins a record's lists ──
def printed_options(lines):
    """{option number: units}: the credits of each course an option requires, and a choose line's own figure in place of the
    courses listed under it."""
    out, option, choosing = {}, None, False
    for x in lines[:lines.index("Required Courses")]:
        opens, asks = re.match(r"^Option (\d): ", x), re.match(r"^Choose (\d+) units? from the following", x)
        if opens:
            option, choosing = opens.group(1), False
        elif option and asks:
            out[option], choosing = out.get(option, 0) + float(asks.group(1)), True
        elif option and not choosing and x.endswith(" Credits(s)"):
            out[option] = out.get(option, 0) + float(x.split()[0])
    return out


def joined_options(record):
    """{option number: units} by the lists S.option_parts takes as one option."""
    out = {}
    for i, (_, option) in S.option_parts(record).items():
        b = record["blocks"][i]
        out[option] = out.get(option, 0) + (b["minimum"] if b["rule"] == "choose_units" else sum(c["units"] for c in b["courses"]))
    return out


# ── the figures of a degree that no reader returns, each with the words that have to stand on its page ──
def figures(filed, lines):
    """What a record says of a minimum, a pattern or electives and its page does not. Returns the problems."""
    p, notes, text = filed["record"]["program"], " ".join(filed["record"]["notes"]), " ".join(lines)
    small, ge = text.lower(), p["ge_units"]
    said = {"a total that is a minimum": (p.get("total_units_minimum"), "minimum of %s" % p["total_units"]["min"] in small or "%s-unit cal-getc" % p["total_units"]["min"] in small),
            "a degree's total that is a minimum": (p.get("degree_total_minimum"), re.search(
                r"minimum (?:of|units:|degree units - occ as ge)\s*%s\b" % re.escape(str(p["degree_total"]["min"])), small)),
            "general education with no lower end": (ge["max"] is not None and ge["min"] is None, "up to %s" % ge["max"] in small),
            "a general education pattern": (p["ge_pattern"], all(w.strip() in text for w in re.split(r"[()]| or ", p["ge_pattern"] or ""))),
            "electives that fill the degree": (p["electives_fill_degree"], re.search(r"electives as needed", small)),
            "open electives": (p["open_elective_units"], False),
            "a figure kept from the earlier read": (filed["control_number"] in KEPT_FIGURE, "are the earlier record's; no page read here prints them" in notes)}
    return [k for k, (says, printed) in said.items() if says and not printed]


FIGURES = {
    "a total called a minimum": lambda p: p.update(total_units_minimum=True),
    "a degree's total called a minimum": lambda p: p.update(degree_total_minimum=True),
    "general education up to a figure": lambda p: p["ge_units"].update(min=None, max=77),
    "another general education pattern": lambda p: p.update(ge_pattern="Plan Z"),
    "electives said to fill the degree": lambda p: p.update(electives_fill_degree=True),
    "open electives": lambda p: p.update(open_elective_units=6),
}


def main():
    man, printed = read(RA.MANIFEST), read(PAGES)["programs"]
    entry = {r["control_number"]: (slug, col, r) for slug, col in man["colleges"].items() for r in col["records"]}
    ours = {cn: read(RA.record_path(slug, cn)) for cn, (slug, _, _) in entry.items()}
    page_of = {cn: dict(p, lines=p["lines"] + (p.get("kept") or {}).get("lines", [])) for cn, p in printed.items()}

    # 1. the record and its page
    check(set(printed) == set(ours) and all(p["slug"] == entry[cn][0] and p["pages"] == entry[cn][2]["pages"] for cn, p in printed.items()),
          "each of the %d has its printed lines on file, from the pages the manifest names" % len(ours))
    wrong = {cn: differs(filed, page_of[cn], reader_of(cn, printed[cn]["slug"])) + figures(filed, page_of[cn]["lines"]) for cn, filed in ours.items()}
    held = {k: sum(len(v) if isinstance(v, list) else v for v in (RA.held(f)[k] for f in ours.values())) for k in SIZE}
    check(not any(wrong.values()) and held == SIZE, "the page and the record read the same, list by list (%r): %r" % (held, {k: v[:3] for k, v in wrong.items() if v}))
    check({p["slug"] for p in printed.values()} == set(READERS), "each reader has a college's records to read")
    for what, change in list(SPOILS.items()) + [(k, lambda r, f=f: f(r["program"])) for k, f in FIGURES.items()]:
        kept, n = [], 0
        for cn, filed in ours.items():
            bad = copy.deepcopy(filed)
            try:
                change(bad["record"])
            except IndexError:           # nothing of the kind in this record
                continue
            if bad["record"] != filed["record"]:
                n += 1
                kept += [] if differs(bad, page_of[cn], reader_of(cn, printed[cn]["slug"])) or figures(bad, page_of[cn]["lines"]) else [cn]
        true = {"a total called a minimum": {"los_angeles_mission", "west_los_angeles"}}.get(what, set())      # the page prints those words too
        kept = [cn for cn in kept if printed[cn]["slug"] not in true]
        check(n and not kept, "red on %s, in each of the %d records it can be tried on: %r" % (what, n, kept))
    for cn, p in printed.items():
        if p.get("kept"):
            with open(p["kept"]["file"], encoding="utf-8") as fh:
                source = " ".join(json.dumps(json.load(fh), ensure_ascii=False).split())
            check(p["kept"]["lines"] and all(json.dumps(x, ensure_ascii=False)[1:-1] in source for x in p["kept"]["lines"]) and entry[cn][2]["kept"]["file"] == p["kept"]["file"],
                  "%s: the outcomes it keeps stand in %s" % (cn, p["kept"]["file"]))

    # 2. the score
    state = collections.defaultdict(dict)
    with gzip.open(os.path.join("kb", "reference", "coci_program_course_file.csv.gz"), "rt", encoding="utf-8-sig", newline="") as fh:
        for r in csv.DictReader(fh):
            state[r["ProgramControlNumber"].strip()][r["CrsId"].strip()] = {"code": r["CrsId"].strip(), "units": None}
    other = []
    for cn, filed in ours.items():
        again = S.score(filed["record"], LIVE.closed_list(filed["college"], cn) or list(state[cn].values()), "\n".join(page_of[cn]["lines"]), filed["award"],
                        R.prefix_aliases(filed["college"], year="2026-2027"), R.packed_codes(filed["college"]))
        other += [] if json.loads(json.dumps(again)) == filed["score"] else [cn]
    check(not other, "the scorer, run again on the printed lines, gives each record the score it was filed with: %r" % other)
    # The scorer takes lists whose names open with the same option number as one option (option_parts). Its answer for a record
    # is held in kb/_program_piles_s714_ccsf.py OPTION_PARTS_HELD as the verdict, and the state lists no course for 30281, so
    # its verdict is none whichever way the lists are joined. The page settles it: 6 units an option, 33 with the rest.
    fires = sorted(cn for cn, f in ours.items() if S.option_parts(f["record"]))
    lines, record, score = page_of["30281"]["lines"], ours["30281"]["record"], ours["30281"]["score"]
    six = {"1": 6, "2": 6, "3": 6}
    check(fires == ["30281"] and "6 units of specialization from one of the following areas:" in lines and "Total Credit Hours: 33" in lines
          and printed_options(lines) == six == joined_options(record) and score["arithmetic"]["computed"] == score["arithmetic"]["stated"] == [33, 33],
          "30281: the scorer joins each option's lists as the page prints them, 6 units an option and 33 in all: %r, %r"
          % (fires, joined_options(record)))
    check(score["coverage"]["no_list"]["gap"] == "no_state_course_list" and not score["coverage"]["missing"] and score["invented"]["pass"],
          "30281 lacks the state's course list and nothing else")
    for i, x in enumerate(record["blocks"]):
        other_one = {"1": "2", "2": "3", "3": "1"}.get(S.option_parts(record).get(i, (None, None))[1])
        if other_one:
            bad = copy.deepcopy(record)
            bad["blocks"][i]["name"] = re.sub(r"^Option \d", "Option " + other_one, x["name"]) + " (moved)"
            check(joined_options(bad) != six, "red where %r is joined to option %s" % (x["name"][:40], other_one))

    # 3. the re-read
    check(RA.check() == [], "each record is the one the manifest names, and no other record of its college carries its run: %r" % RA.check()[:3])
    runs = {slug: col["extracted_run"] for slug, col in man["colleges"].items() if col["records"]}
    check(all(re.fullmatch(r"\d{11}", run) for run in runs.values()) and all(
              ours[cn]["extracted_run"] == col["extracted_run"] == str(max(int(p["run"]) for r in col["records"] for p in r["pages"]))
              and int(r["before"]["extracted_run"]) < int(col["extracted_run"]) for cn, (slug, col, r) in entry.items()),
          "a college's new records share one run, a page read's own, newer than the run each one replaces")
    absent = {slug: [r["control_number"] for r in col["records"] if r["was"] == "no_live_record"] for slug, col in man["colleges"].items()}
    check(all(col["reread"] == (RA.REREAD % (col["college"], col["extracted_run"]) if len(col["records"]) > len(absent[slug]) else None)
              and col.get("load") == (RA.LOAD % (col["college"], ",".join(absent[slug])) if absent[slug] else None) for slug, col in man["colleges"].items())
          and {k: v for k, v in absent.items() if v} == {"college_of_the_desert": ["36139"]},
          "each college's line names its own run, and the one program with no live record is named to the load: the re-read adds no row")
    posted, quiet, bare = {}, io.StringIO(), []
    os.environ.pop("SUPABASE_SERVICE_KEY", None)
    for slug, run in runs.items():
        got = []

        def post(body):
            got.extend(body["p_rows"])
            return {"replaced_keys": [r["control_number"] for r in body["p_rows"]]}
        college = man["colleges"][slug]["college"]
        receipt = (C.receipt_path if absent[slug] else C.reread_receipt_path)(college, "999999")
        try:
            with contextlib.redirect_stdout(quiet):
                if absent[slug]:
                    C.load(college, "999999", post=post, only=",".join(absent[slug]))
                else:
                    C.reread(college, "999999", post=post, extracted_run=run)
        finally:
            if os.path.exists(receipt):
                os.remove(receipt)
        posted[slug] = sorted(r["control_number"] for r in got)
        for r in got:
            mark, filed = r["checks"].get("hand_filed") or {}, ours.get(r["control_number"])
            bare += [] if filed and mark.get("confidence") == filed["hand_filed"]["confidence"] and mark.get("batch") == RA.BATCH else [r["control_number"]]
    want = {slug: sorted(r["control_number"] for r in man["colleges"][slug]["records"]) for slug in runs}
    check(posted == want and not bare, "the line of each of the %d colleges posts its new records and nothing else, each with its confidence: %r"
          % (len(runs), bare or {k: (posted[k], want[k]) for k in want if posted[k] != want[k]}))

    # 4. what the earlier records held
    gone = {cn: RA.lost(r["before"], ours[cn], r.get("another_programs") or []) for cn, (_, _, r) in entry.items()}
    check(not any(gone.values()) and all(r["before"] and r["courses"] for _, _, r in entry.values()), "no outcome or career of an earlier record is lost: %r" % {k: v for k, v in gone.items() if v})
    check({cn: len(r["another_programs"]) for cn, (_, _, r) in entry.items() if r.get("another_programs")} == {"36761": 2},
          "the two careers of Building Inspection that Construction Technology's earlier record held are named as another program's")

    # An earlier round that counted one of these programs sees the read it looked at, and the new record stays this batch's file.
    # Reedley's Assistant Teacher (30465) stood in that round with no outcome; its new page prints five.
    rounds = {(slug, cn): O.records(slug).get(cn) for cn, (slug, _, _) in entry.items() if slug in O.COLLEGES}
    check(rounds and all(rec and rec["source_url"] == entry[cn][2]["before"]["source_url"]
                         and O.held(rec) == ([] if "plo_handover" in ours[cn] else entry[cn][2]["before"]["outcomes"]) for (_, cn), rec in rounds.items())
          and len(ours["30465"]["record"]["program"]["outcomes"]) == 5 and entry["30465"][2]["before"]["outcomes"] == []
          and "30465" not in {r["control_number"] for r in O.rechecks() if r["slug"] == "reedley"},
          "the outcomes round of Dec 27, 2026 sees each of the %d programs it counted as it found them: %r" % (len(rounds), sorted(rounds)))

    # 5. the list
    every = [(slug, r) for slug, col in man["colleges"].items() for r in col["records"] + col["left"]]
    counts = collections.Counter(r["verdict"] for _, r in every)
    check(len(every) == len({(s, r["control_number"]) for s, r in every}) == man["programs"] == 90 and dict(counts) == {k: n for k, n in man["by_verdict"].items() if n}
          and counts["filed"] == man["filed"] == len(ours) and all(re.search(r'\.["”]?$', r["why"]) and len(r["why"]) > 30 for _, r in every),
          "ninety programs, each once, each with a verdict and its reason: %r" % dict(counts))
    KEYS = {"batch", "confidence", "public", "flags", "match_confidence", "match_why", "source_url", "retrieved"}
    check(all(KEYS <= set(f["hand_filed"]) and f["hand_filed"]["public"] == (f["hand_filed"]["confidence"] >= man["public_at"]) and f["hand_filed"]["batch"] == RA.BATCH
              and f["model"].startswith("none (deterministic parse") and f["catalog_year"] == "2026-2027" for f in ours.values()),
          "each record carries the hand-filed block, no model and the catalog year 2026-2027")

    # 6. the filing script refuses a bad record, and its check sees a changed one
    with tempfile.TemporaryDirectory() as tmp:
        src, dest, slug, cn = os.path.join(tmp, "staged"), os.path.join(tmp, "dest"), "golden_west", "19381"
        os.makedirs(os.path.join(src, slug))
        os.makedirs(os.path.join(dest, slug, "records"))
        old = dict(ours[cn], extracted_run="39688079435", record=dict(ours[cn]["record"], blocks=[]))
        staged = {k: ours[cn][k] for k in ours[cn] if k not in ("hand_filed", "extracted_run")}
        hf, r = ours[cn]["hand_filed"], entry[cn][2]
        staged["staging"] = {"source_url": hf["source_url"], "machine_bar": 0, "parser_issues": [], "confidence": hf["confidence"], "retrieved": hf["retrieved"],
                             "match_confidence": hf["match_confidence"], "match_why": hf["match_why"], "flags": hf["flags"], "pages": r["pages"], "lines": []}
        verdict = {"slug": slug, "college": staged["college"], "control_number": cn, "title": staged["title"], "award": staged["award"],
                   "was": "no_course", "verdict": "filed", "why": "The earlier read took another page."}

        def attempt(change_old=None, change_new=None, beside=None):
            a, b = copy.deepcopy(old), copy.deepcopy(staged)
            (change_old or (lambda d: None))(a)
            (change_new or (lambda d: None))(b)
            for path in (os.path.join(dest, "%s.json" % RA.BATCH), RA.record_path(slug, "00001", dest)):
                if os.path.exists(path):
                    os.remove(path)
            for path, d in ((RA.record_path(slug, cn, dest), a), (os.path.join(src, slug, "%s.json" % cn), b), (os.path.join(src, "verdicts.json"), [verdict])) + (
                    ((RA.record_path(slug, "00001", dest), beside),) if beside else ()):
                with open(path, "w", encoding="utf-8") as fh:
                    json.dump(d, fh)
            try:
                return RA.apply(src, dest, log=lambda *_: None)
            except ValueError as e:
                return str(e)
        good = attempt()
        again = RA.apply(src, dest, log=lambda *_: None)
        check(isinstance(good, dict) and good == again and RA.check(os.path.join(dest, "%s.json" % RA.BATCH), dest) == []
              and good["colleges"][slug]["records"][0]["before"]["extracted_run"] == "39688079435",
              "a second filing changes nothing and keeps what the first one replaced")
        filed = read(RA.record_path(slug, cn, dest))
        filed["record"]["blocks"][0]["courses"].pop()
        with open(RA.record_path(slug, cn, dest), "w", encoding="utf-8") as fh:
            json.dump(filed, fh)
        check(len(RA.check(os.path.join(dest, "%s.json" % RA.BATCH), dest)) == 1, "red on a filed record that has lost a course")
        run = r["pages"][0]["run"]
        for what, said in {
                "an outcome the new record leaves out": attempt(change_old=lambda d: d["record"]["program"]["outcomes"].append("Keep a ledger.")),
                "a run older than the one on file": attempt(change_old=lambda d: d.update(extracted_run="99999999999")),
                "another program's title": attempt(change_new=lambda d: d.update(title="Tax Preparer")),
                "a title the file on record does not have": attempt(change_old=lambda d: d.update(title="Tax Preparer")),
                "a second record of the college under the run": attempt(beside={"extracted_run": run})}.items():
            check(isinstance(said, str), "the filing stops on %s: %s" % (what, said if isinstance(said, str) else "it filed"))
        shutil.rmtree(dest)
    print("\n%d checks, %d failed" % (N[0], len(FAILS)))
    return 1 if FAILS else 0


if __name__ == "__main__":
    sys.exit(main())
