#!/usr/bin/env python3
"""The records of the missing-records round s880u, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261230_missing_19.json holds the programs of Cosumnes River College, Long Beach
City College, Mission College, Norco College and San Diego Miramar College that had no record and that their 2026-27 catalogs
print. Their verdicts stand in kb/reference/programs/catalog_check_round_s880u_2026-12-30.json
(tests/catalog_check_round_s880_test.py guards the round and the batch). tests/fixtures/missing_records_s880u_pages.json holds
the lines each record was read from.

This file holds one reader a college (READERS). WHAT GOES RED HERE: tests/missing_records_common.py, whose run() reads
each record's lines again with them.

Offline, no network. tests/catalog_check_round_test.py runs this file (tests/every_test_runs_test.py UNRUN).
"""
import itertools
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "kb"))
import _program_requirements_hand_filed as HF  # noqa: E402
from missing_records_common import COUNT, NO_DEGREE, a_list, ends, run  # noqa: E402

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880u_2026-12-30.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880u_pages.json")
BATCH = HF.MISSING_19
SIZE = {"courses": 847, "outcomes": 114, "careers": 24}       # what the records hold, all together


def course(code, units=None):
    """A course as a row holds it: one figure, two where the page prints a range ('1.00- 4.00'), none where it prints no units."""
    low, high = ends(units.replace(" ", "")) if units else (None, None)
    return (code, low, None if low == high else high)


def after(lines, start, stop=None):
    """The lines between a line that begins with one word and the next one that begins with another."""
    at = next(i for i, x in enumerate(lines) if x.startswith(start)) + 1
    return list(itertools.takewhile(lambda x: not (stop and x.startswith(stop)), lines[at:]))


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
CODE = r"[A-Z]{2,5} (?:C\d{4}[A-Z]?|\d{3})"
ROWS = re.compile(r"\b(?:(or|and) )?(%s) .*?(?: \((\d)\)(?: \d+(?: - \d+)?)?| (\d+))(?= (?:(?:or |and )?%s |All 400-level )|$)" % (CODE, CODE))


def cosumnes_river(lines):
    """A two-column page of the printed catalog. The lines of the requirements are one text here, because a code, a title and its
    units break anywhere. 'A minimum of 12 units from the following: 12' opens a list. A course in brackets, '(3)', has its units
    there; a figure behind a title may carry a footnote's number, '51' for five units and note 1."""
    named = lines[0].startswith("A.A. in ") or lines[0].endswith("Certificate")
    text = " ".join(after(lines, ("Degree Requirements", "Certificate Requirements"), "Student Learning Outcomes"))
    text = re.sub(r"\bCourse(?: Code)? (?:Code )?Course Title Units ?", "", text)
    asked, total = re.search(r"^(.*?) ?Total Units: (\d+(?: - \d+)?)", text).groups()
    out = {"heading": lines[0] if named else "%s %s" % tuple(lines[:2]), "lists": [], "total": ends(total.replace(" ", "")), "outcomes": [], **NO_DEGREE}
    for part in re.split(r"(?<!Electives: )(?=(?:Electives: )?A minimum of \d+ units from the following: )", asked):
        ask = re.match(r"((?:Electives: )?A minimum of (\d+) units from the following): (\d+)", part)
        rest, name = part[ask.end() if ask else 0:].strip(), ask.group(1) if ask else next(x for x in lines if x.endswith(" Requirements"))
        rows = ROWS.findall(rest)
        if ask and not rows:                                  # a list that names no course says in words what counts
            name += ": " + rest
        elif not rows:
            continue
        this = a_list(name, "choose_units", int(ask.group(2)), ends(ask.group(2))) if ask else a_list(name)
        for joined, code, bracket, plain in rows:
            one = course(code, bracket or plain[:1])
            if joined == "or" and not ask:                    # in a list to choose from every course stands for itself
                this["courses"][-1].append(one)
            else:
                this["courses"].append([one])
        out["lists"].append(this)
    for x in after(lines, "Upon completion of this program", "Career Information"):
        if x.startswith("\u2022 "):
            out["outcomes"].append(re.sub(r"^SLO #\d: ", "", x[2:]))
        else:                                                 # a word pair that breaks at its stroke or its dash has no space there
            out["outcomes"][-1] += ("" if out["outcomes"][-1][-1] in "/-" else " ") + x
    return out


def long_beach_city(lines):
    """A page of the catalog's own site: a row is a code, a title and its units with tabs between them, or a code, and on the next
    line a title with its units in brackets. A list ends in its subtotal; a sentence with units and no rows is a list as well."""
    out = {"heading": lines[0], "lists": [], "total": None, "outcomes": after(lines, "Program Student Learning", "[Tab: "), **NO_DEGREE}
    rows, subject = after(lines, "Code Number \tCourse Title"), None
    for x, following in zip(rows, rows[1:] + [""]):
        cells = x.split("\t")
        figure = cells[-1] if len(cells) > 1 and re.match(r"^[\d.]+(?:-[\d.]+)?$", cells[-1]) else None
        code = re.match(r"^(or |& )?((?:[A-Z]{3,5} )?C?\d+[A-Z]*(?:/C?\d+[A-Z]+)?)$", cells[0])
        ask = re.search(r"\((\d+)-(\d+)\) units from", x)
        if x.startswith(("Total Hours", "Required Subtotal")):
            out["total"] = ends(figure)
        elif x.startswith("Minimum Degree Total"):
            out["degree"] = ends(figure)
            break
        elif x.startswith("Complete one of the following"):   # the two general education patterns
            out["general education"] = ends(figure)
        elif x == "REQUIRED COURSES":
            out["lists"].append(a_list(x))
        elif ask or x.startswith("IN ADDITION"):
            span = ask.groups() if ask else figure.split("-")
            this = a_list(re.sub(r" \d$", "", cells[0].rstrip(":")), "choose_units", int(span[0]), ends(*span))
            if out["lists"][-1]["name"] == "REQUIRED COURSES":     # the sentence under the heading says what the list asks for
                out["lists"].pop()
            out["lists"].append(this)
        elif code:
            joined, name = code.groups()
            subject = name.split()[0] if " " in name else subject
            first, _, honors = name.partition("/")
            first = first if " " in first else "%s %s" % (subject, first)
            bracket = re.search(r"\(([\d.]+)\)$", following) if len(cells) == 1 else None
            units = None if joined == "& " or following.startswith("& ") else figure or (bracket and bracket.group(1))
            these = [course(first, units)] + ([course("%s %s" % (subject, honors), units)] if honors else [])
            if joined == "or ":
                out["lists"][-1]["courses"][-1] += these
            else:
                out["lists"][-1]["courses"].append(these)
    return out


PATTERN = re.compile(r"^([A-Z]{2,4}) (C?\d{3,4}[A-Z]?)(?: or (C?\d{3,4}[A-Z]{1,2}))?(?: ?[-\u2013])? ?(.*?)(?: \((\d)\))?$")      # 'MAT 003A or 003AH - Analytic Geometry and Calculus I (5)'


def mission_areas(lines):
    """The catalog's page of the Cal-GETC pattern: each area with its courses. A course has three units unless its line ends in
    another figure, and a laboratory the units its own entry in the printed catalog has."""
    start = lines.index("Cal-GETC")
    stop = next(i for i, x in enumerate(lines) if x.startswith("FOR CSU"))
    entries, areas = lines[stop:], {}
    for x in lines[start:stop]:
        area = re.match(r"^(Area (\d)) [-\u2013] .*?(?=: \d)|^(\d[ABC])\. .*", x)
        row = PATTERN.match(x)
        if area:
            areas[area.group(2) or area.group(3)] = this = dict(name=area.group(0), courses=[])
        elif row and areas:
            subject, number, honors, _, units = row.groups()
            at = [i for i, y in enumerate(entries) if y.startswith("%s %s - " % (subject, number)) and number.endswith("L")]
            units = next(y for y in entries[at[0]:] if y.endswith(" Units")).split(".")[0] if at else units or "3"
            this["courses"].append([course("%s %s" % (subject, n), units) for n in (number, honors) if n])
    return areas


def mission(lines):
    """A program's entry. '(Total 18 - 20)' stands behind the name of a list, and the line under it says what the list asks for.
    Four awards name an area of the Cal-GETC pattern in place of courses, and the pattern's page prints them."""
    asked = [x for x in after(lines, "Program Requirements", "Program Outcomes") if x != "Toggle"]
    told = list(itertools.takewhile(lambda x: x.startswith("\u2022 "), after(lines, "Program Outcomes")))
    total = lambda x: re.search(r"^(.*) \(Total (\d+)(?: - (\d+))?\)$", x)
    out = {"heading": lines[0], "lists": [], "total": ends(total(asked[0]).group(2)), "outcomes": [x[2:] for x in told], **NO_DEGREE}
    areas = mission_areas(lines) if "Cal-GETC" in lines else {}
    for x in asked[1:]:
        named, code, area = total(x), re.match(r"^(NCE\d{3}[A-Z]{2}) - .* (\d)$", x), re.match(r"^Complete 1 course from (?:Area )?(\d[ABC]?)\b.*? (\d)(?: - (\d))?$", x)
        lab = re.match(r"^Complete the Area (5C) lab requirement", x)
        if named:
            name, *units = named.groups()
            out["lists"].append(a_list(name, figure=ends(*units)))
        elif x.startswith("Select a minimum of "):            # an area of emphasis: every course of the areas it names, in one list
            says = re.match(r"Select a minimum of (\d+) units from .*? (\d+) - (\d+)$", x)
            this = out["lists"][-1]
            this.update(name="%s: %s" % (this["name"], x[:says.start(2)].rstrip(". ")), rule="choose_units", minimum=int(says.group(1)))
            picked = sorted(set(re.findall(r"Area (\d)", x)))
            this["courses"] = [c for key, a in areas.items() if key[0] in picked for c in a["courses"]]
        elif x == "Complete at least one of the following rules":
            out["lists"][-1].update(rule="choose_courses", minimum=1)
        elif code:
            out["lists"][-1]["courses"].append([course(*code.groups())])
        elif area or lab:                                     # one list for each part of an area
            key = (area or lab).group(1)
            these = dict(a_list(areas[key]["name"], "choose_courses", 1, ends(*area.groups()[1:]) if area else None), courses=areas[key]["courses"])
            out["lists"].append(these)
        elif x.startswith("Complete 1 additional course"):
            this = out["lists"][-1]
            this.update(minimum=2, figure=tuple(2 * n for n in this["figure"]))
    out["lists"] = [b for b in out["lists"] if b["courses"]]  # an area with parts has no courses of its own
    return out


FIGURE = re.compile(r"^\d+\.\d+(?:- \d+\.\d+)?$")             # a line that is a figure and nothing else: '3.00', '1.00- 4.00'


def norco(lines):
    """A program's entry: a list is a name with 'Units: 18.00' under it, and a row a code, a title and its units on three lines.
    'OR' puts a course in the place of the one above. A sentence with a figure under it speaks for the whole list ('Select 12
    units from the following:'), for the courses under it ('Only one of the following may apply:'), or names an area."""
    told = after(lines, "Upon successful completion", "Program Requirements")
    if told[0].count("Graduates will be able to ") > 1:       # three outcomes in one paragraph
        told[:1] = re.split(r"(?<=\.) (?=Graduates )", told[0])
    out = {"heading": lines[0], "lists": [], "total": None, "outcomes": told, **NO_DEGREE}
    rows, i, joined, one = after(lines, "Program Requirements"), 0, False, ""
    while out["total"] is None:
        x, below, this = rows[i], rows[i + 1], (out["lists"] or [None])[-1]
        if x.startswith("Total : "):
            out["total"] = ends(x[8:].replace(" ", ""))
        elif below.startswith("Units: "):
            out["lists"].append(a_list(x, figure=ends(below[7:].replace(" ", ""))))
            asks(out["lists"][-1], x)
            one, i = "", i + 5
        elif FIGURE.match(below):
            one = "first" if x == "Only one of the following may apply:" else ""      # its courses stand in one place, with no 'OR' between them
            if not re.match(r"^(?:Select|Only) one\b", x):
                if x.startswith("Select "):
                    this["name"] += ": " + x
                    asks(this, x)
                elif this["rule"] == "choose_courses":        # an area: one course from each
                    this["minimum"] += 1
            i += 2
        elif x == "OR":
            joined, i = True, i + 1
        else:
            if joined or one == "more":
                this["courses"][-1].append(course(x, rows[i + 2]))
            else:
                this["courses"].append([course(x, rows[i + 2])])
            joined, one, i = False, one and "more", i + 3
    return out


def asks(this, words):
    """What a Norco list asks for, from its name or the sentence under it."""
    units, count = re.search(r"(?:Take|Select) (\d+) units", words), re.search(r"Select (two) courses|(maximum of one \(1\) course from each area)", words)
    if units:
        this.update(rule="choose_units", minimum=int(units.group(1)))
    elif count:
        this.update(rule="choose_courses", minimum=COUNT[count.group(1)] if count.group(1) else 0)


def san_diego_miramar(lines):
    """A program's entry: 'Semester Units: 25.0' under the name of a list. A choice prints the units of one course under that, and
    'OR' between its courses. The Cal-GETC certificate names no course: the pattern the district's three colleges share has its
    areas, and four lines a course at most, a mark, a code, a title and the colleges it counts at. MMR is Miramar College."""
    told = next(i for i, x in enumerate(lines) if x.startswith("Learning Outcome(s): "))
    said = [lines[told].split(" will be able to: ")[1]] + list(itertools.takewhile(lambda x: x != "Courses", lines[told + 1:]))
    out = {"heading": lines[0], "lists": [], "total": ends(next(x for x in lines if x.startswith("Total Units: "))[13:]), "outcomes": said, **NO_DEGREE}
    for i, (x, following, third) in enumerate(zip(lines, lines[1:], lines[2:])):
        ask = re.match(r"^(One|Two) courses? \(.*?(\d) semester", following, re.I)
        many = re.match(r"^Select (one|two) courses? from:$", x, re.I)
        if re.match(r"^Area \d[A-C]?: ", x) and ask:
            out["lists"].append(a_list(x, "choose_courses", COUNT[ask.group(1).lower()], ends(ask.group(2))))
        elif following.startswith("Semester Units: ") and "Cal-GETC" not in lines[0]:
            n = COUNT[many.group(1).lower()] if many else None
            out["lists"].append(a_list(x, "choose_courses" if many else "all", n, ends(following[16:])))
        elif re.match(r"^DIES \d{3}$", x):
            out["lists"][-1]["courses"].append([course(x, third)])
        elif re.match(r"^[A-Z]{3,4} C?\d+[A-Z]*$", x) and "MMR" in re.findall(r"\w+", third if third.startswith("(") else ""):
            out["lists"][-1]["courses"].append([course(x)])
    out["lists"].sort(key=lambda b: b["name"] if b["name"].startswith("Area ") else "")
    return out


READERS = {"cosumnes_river": cosumnes_river, "long_beach_city": long_beach_city, "mission": mission, "norco": norco,
           "san_diego_miramar": san_diego_miramar}

if __name__ == "__main__":
    sys.exit(run(ROUND, BATCH, PAGES, READERS, SIZE))
