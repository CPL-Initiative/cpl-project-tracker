#!/usr/bin/env python3
"""The records of the missing-records round s880q, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261229_missing_15.json holds the programs of Cerritos College, Allan Hancock
College, Riverside City College and Irvine Valley College that had no record and that their 2026-27 catalogs print, and two
certificates of Allan Hancock College whose earlier file named no course. Their verdicts stand in
kb/reference/programs/catalog_check_round_s880q_2026-12-29.json (tests/catalog_check_round_s880_test.py guards the round
and the batch). tests/fixtures/missing_records_s880q_pages.json holds the lines each record was read from.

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

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880q_2026-12-29.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880q_pages.json")
BATCH = HF.MISSING_15
SIZE = {"courses": 1635, "outcomes": 127, "careers": 62}      # what the records hold, all together
FIGURE = re.compile(r"^\d+\.\d+(?:- \d+\.\d+)?$")             # a line that is a figure and nothing else: '3.0', '500.0- 600.0'


def course(code, units=None):
    """A course as a row holds it: one figure, two where the page prints a range, none where it prints no units."""
    low, high = ends(units.replace(" ", "")) if units else (None, None)
    return (code, low, None if low == high else high)


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
CERRITOS = re.compile(r"^(or )?([A-Z&]+ [A-Z]{0,2}\d[\w.]*)(?:\t([^\t]+)(?:\t(\S+))?)?$")     # 'DA 51', 'or PSYC 150', 'AED CR1A', 'A&P 120'


def cerritos(lines):
    """A program's page. A row is a code, a title and its units with tabs between them. In a list to choose from, the code has
    a line of its own and its title, with the units in brackets, stands on the next. 'or' puts a course in the place of the one
    above it. Two areas of emphasis share a page: the area's name stands two paragraphs above its table."""
    if lines[1] == "CERTIFICATE OF ACHIEVEMENT":
        return cerritos_getc(lines)
    text, table = " ".join(lines), lines.index("Course List")
    floors = [float(n) for n in re.findall(r"minimum of (\d+) (?:degree-applicable )?units", text)]
    general = re.search(r"CGEC requires a minimum of (\d+)-\d+ units.*Cal-GETC requires a minimum of (\d+) units", text)
    out = {"heading": lines[0], "lists": [], "total": None, "outcomes": [], **NO_DEGREE}
    if general:
        out["heading"], out["general education"] = "%s: %s" % (lines[0], lines[table - 3]), ends(*general.groups())
    if floors:
        out["degree"] = (max(floors), max(floors))
    if "Program Student Learning Outcomes" in lines:
        told = lines[lines.index("Program Student Learning Outcomes") + 1:]
        out["outcomes"] = list(itertools.takewhile(lambda x: not x.isupper() and x != "Program Requirements", told))
    part, i, lists = None, table, out["lists"]
    while i < len(lines) and not re.match(r"^[A-Z ]{12,}$", lines[i]):       # up to the next heading in capitals
        x, row, label = lines[i], CERRITOS.match(lines[i]), lines[i].partition("\t")
        i += 1
        if row:
            other, code, name, units = row.groups()
            if name is None:
                units, i = (re.findall(r"\(([\d.]+)\)$", lines[i]) + [None])[0], i + 1
            elif units == "0.0":                     # a noncredit course: its hours stand in its title, where the page prints them
                units = (re.findall(r"\((\d+) hours\)$", name) + [None])[0]
            if other:
                lists[-1]["courses"][-1].append(course(code, units))
            else:
                lists[-1]["courses"].append([course(code, units)])
        elif x in ("Required Courses", "Recommended Courses", "Recommended Electives"):
            lists.append(a_list(x, "recommended" if x.startswith("Recommended") else "all"))
        elif re.match(r"^(?:Section \d - .*|Option \d:)$", x):
            part = x.rstrip(":")
            if x == "Option 2:":
                lists.append(a_list(part, group="Option"))
        elif re.match(r"^Students can select from any offered courses to complete the required \d+ hours", x):
            asked = re.search(r"\d+", x).group(0)
            lists.append(a_list("%s: %s" % (part, x), "choose_units", int(asked), ends(asked), "Option"))
        elif label[0] == "Subtotal":
            lists[-1]["figure"] = ends(label[2])
        elif label[0].startswith("Total Units"):     # the page's one required list has the total for its own figure
            out["total"] = ends(label[2])
            if len(lists) == 1:
                lists[0]["figure"] = lists[0]["figure"] or out["total"]
        elif re.match(r"^Total (?:units|Hours) for Option \d: (\d+) hours$", x):
            out["total"] = lists[-1]["figure"] = ends(re.findall(r"\d+", x)[-1])
        elif re.match(r"^(?:Select|Add classes) ", x):
            lists.append(a_list(part or label[0], "choose_units", int(ends(label[2])[0]), ends(label[2])))
    more = re.search(r"must take ([A-Z&]+ \d+), electives", text)
    if more:                                         # the degree asks for one course the certificate does not, and prints no sum of the two
        at = next(i for i, x in enumerate(lines) if more.group(0) in x)
        lists.append(a_list(lines[at - 1]))
        lists[-1]["courses"].append([course(more.group(1), next(x for x in lines if x.startswith(more.group(1) + "\t")).split("\t")[-1])])
        out["total"] = None
    return out


def cerritos_getc(lines):
    """The certificate's page, then the pattern: an area, what it asks for, and a table for the area or for each of its parts.
    A part asks for one course. The laboratory part has no table: it takes the science courses whose titles say lab."""
    out = {"heading": lines[0], "lists": [], "total": ends(re.search(r"minimum of (\d+) units", lines[2]).group(1)), "outcomes": [], **NO_DEGREE}
    area, before, lab = None, "", []
    for x in lines[3:]:
        row, part, ask = CERRITOS.match(x), re.match(r"^([A-C]\. .*?) ?- 1 course \( ?(\d) semester", x), re.match(r"^(\d) courses? \((\d) semester", x)
        if re.match(r"^Area \d - ", x):
            area = x
        elif ask and before == area:
            out["lists"].append(a_list(area, "choose_courses", int(ask.group(1)), ends(ask.group(2))))
        elif part:
            out["lists"].append(a_list("%s: %s" % (area, part.group(1)), "choose_courses", 1, ends(part.group(2))))
            if part.group(1) == "C. Laboratory":
                out["lists"][-1]["courses"] = lab
        elif row:
            out["lists"][-1]["courses"].append([course(row.group(2), row.group(4))])
            if area.startswith("Area 5") and re.search(r"\blab(?:oratory)?\b", row.group(3).lower()):
                lab.append([course(row.group(2))])
        before = x
    out["lists"] = [b for b in out["lists"] if b["courses"]]      # an area with parts has no courses of its own
    return out


SAME = re.compile(r"^([A-Z]{2,4} C?\d+[A-Z]?)(?: \( same as (.*) \))?$")      # 'BUS 141 ( same as ECON 141 , GBST 141 )'


def allan_hancock(lines):
    """A program's entry. Where a level asks for the level below it, that level's entry follows, and its lists come first."""
    if lines[0].startswith("Cal-GETC"):
        return allan_hancock_getc(lines)
    starts = [i - 1 for i, x in enumerate(lines) if x == "Requirements"] + [len(lines)]
    mine, below = lines[:starts[1]], lines[starts[1]:]
    told = next(i for i, x in enumerate(mine) if re.match(r"^The graduate of the .* will:$", x)) + 1
    said = [m.group(1) for m in (re.match(r"^A (?:major|total) of (\d+) units is required", x) for x in mine) if m]
    general = [m.group(1) for m in (re.search(r"General Education .*\((\d+) units\)$", x) for x in mine) if m]
    out = {"heading": mine[0], "total": ends(said[0] if said else next(x[8:] for x in mine if x.startswith("Total : ")).replace(" ", "")),
           "outcomes": list(itertools.takewhile(lambda x: not x.startswith("A MINIMUM OF 60 units"), mine[told:])), **NO_DEGREE}
    if general:
        out["general education"] = ends(general[0], general[1])
    out["lists"] = [dict(b, name="%s: %s" % (below[0].split(" - ")[0], b["name"])) for b in (hancock_lists(below) if below else [])] + hancock_lists(mine)
    return out


def hancock_lists(lines):
    """The lists of one entry. A row is three lines: a code, often with the codes it is the same as, a title and its units. A
    heading with a figure under it is a list; an option's name, or an area's with no figure, belongs to the list above it, but
    where the major asks for one course of each area, each area is a list. A figure with 0.0 in it is no units."""
    body = lines[lines.index("TITLE") + 2:next(i for i, x in enumerate(lines) if x.startswith("Total : "))]
    own, out, i, each = {m.group(1) for m in map(SAME.match, body) if m}, [], 0, False
    while i < len(body):
        x, row, figure = body[i], SAME.match(body[i]), i + 1 < len(body) and FIGURE.match(body[i + 1])
        if row:
            units = None if "0.0" in body[i + 2].split("- ") else body[i + 2]
            codes = [row.group(1)] + [c for c in (row.group(2) or "").split(" , ") if c and c not in own]
            if codes[0] not in {c[0][0] for c in out[-1]["courses"]}:      # an option may name a course again
                out[-1]["courses"].append([course(c, units) for c in codes])
            i += 3
            continue
        ask = re.match(r"^(Plus a minimum of|A major of) (\d+) units", x)
        if ask and "one course in biological science, one course in" in x:
            each = True
        elif figure and ask:
            out.append(a_list(x, "choose_units", int(ask.group(2)), ends(body[i + 1])))
        elif figure and x.startswith("Select one course "):
            out.append(a_list(x, "choose_courses", 1, ends(body[i + 1])))
        elif figure and x.startswith("Required core courses"):
            out.append(a_list(x, figure=ends(body[i + 1].replace(" ", ""))))
        elif each:
            out.append(a_list(x, "choose_courses", 1))
        i += 2 if figure else 1
    for a, b in zip(out, out[1:]):                   # 27 units: 24 of the core's own courses and the 3 of the choice after it
        if a["rule"] == "all" and sum(c[0][1] for c in a["courses"]) + b["figure"][0] == a["figure"][0]:
            a["figure"] = None
    return out


def allan_hancock_getc(lines):
    """The certificate's entry says what each area asks for. The transfer page prints an area's courses, a line a subject:
    'Mathematics: MATH 131, 135, C2210; STAT C1000'."""
    held, area = {}, None
    for x in lines:
        here = re.match(r"^Area (\d[A-C]?): ", x)
        if here:
            area = held.setdefault(here.group(1), [])
        elif area is not None and ": " in x:
            subject = None
            for word, number in re.findall(r"(?:([A-Z]{2,4}) )?(C?\d{3,4}[A-Z]?)", re.sub(r"\(.*?\)", "", x.partition(": ")[2])):
                subject = word or subject
                area.append([course("%s %s" % (subject, number))])
    told = next(i for i, x in enumerate(lines) if x.startswith("The graduate of the ")) + 1
    out = {"heading": lines[0], "lists": [], "total": ends(next(x for x in lines if x.startswith("Total : "))[8:]),
           "outcomes": list(itertools.takewhile(lambda x: not x.startswith("Courses can only be used in one area"), lines[told:])), **NO_DEGREE}
    for x in lines:
        ask = re.match(r"^Cal-GETC Area (\w+) - (\w+) courses? .*\(minimum (\d) units\)$", x)
        if ask:                                      # an area that prints one course asks for that course
            area, count, units = ask.groups()
            rule, least = ("choose_courses", COUNT[count]) if len(held[area]) > 1 else ("all", None)
            out["lists"].append(dict(a_list(x, rule, least, ends(units)), courses=held[area]))
    return out


def riverside_city(lines):
    """A program's entry. A list is a name with 'Units: 15.00' or 'Hours 72.00' under it; a row is three lines, a code, a title
    and a figure. A sentence with a figure under it says what the list asks for, or offers a choice: the courses after it whose
    units are the choice's own. An area's name in a list to choose from belongs to the list."""
    told, at = lines.index("Program Learning Outcomes") + 2, lines.index("Program Requirements")
    last = next(i for i, x in enumerate(lines) if x.startswith("Total : "))
    out = {"heading": lines[0], "lists": [], "total": ends(lines[last][8:].replace(" ", "")), "outcomes": lines[told:at], **NO_DEGREE}
    lists, i, choice, options = out["lists"], at + 1, None, None
    while i < last:
        x, after = lines[i], lines[i + 1]
        sized, figure = re.match(r"^(?:Units:|Hours) (.*)$", after), FIGURE.match(after)
        if re.match(r"^[A-Z]+-[A-Z]?\d+[A-Z]*$", x):
            this, courses = course(x, lines[i + 2]), lists[-1]["courses"]
            if choice and choice != "opens" and this[1] == choice:
                courses[-1].append(this)
            else:
                courses.append([this])
                choice = this[1] if choice == "opens" else None
            i += 3
        elif sized:
            lists.append(a_list(x, figure=ends(sized.group(1).replace(" ", ""))))
            i += 5                                   # the name, the figure and the table's three headings
        elif figure:
            units, count = re.match(r"^Take (\d+) units from ", x), re.search(r"^Select (\w+) from the|from any (\w+) of the following areas", x)
            if x in ("Select one of the following:", "Only one course from the following may be used:"):
                choice = "opens"
            elif x.endswith(" from one of the following options:"):
                options = lists.pop()["name"].partition(" ")[0]
            elif x.startswith("Option "):
                lists.append(a_list(x, "choose_units", int(ends(after)[0]), ends(after), options))
            elif units or count:
                lists[-1].update(name="%s: %s" % (lists[-1]["name"], x), rule="choose_units" if units else "choose_courses",
                                 minimum=int(units.group(1)) if units else COUNT[count.group(1) or count.group(2)], figure=ends(after.replace(" ", "")))
            i += 2
        else:
            i += 1
    return out


def irvine_valley(lines):
    """A program's entry. A row is three lines: a code, sometimes with the code it is the same as, a title and its units. 'OR'
    stands between the two courses of a choice. A list is a name with its units under it; a recommended one counts 0.0."""
    if lines[0].startswith("Certificate of Achievement in California General Education"):
        return irvine_valley_getc(lines)
    last = next(i for i, x in enumerate(lines) if x.startswith("Total : "))
    told = [i for i, x in enumerate(lines) if x.endswith("Learning Outcome(s):")]
    out = {"heading": lines[0], "lists": [], "total": ends(lines[last][8:]), **NO_DEGREE,
           "outcomes": list(itertools.takewhile(lambda x: not x.startswith("Complete a minimum of 12 semester units"), lines[told[0] + 1:])) if told else []}
    for i in range(last):
        row, sized = SAME.match(lines[i]), re.match(r"^Units: (.*)$", lines[i + 1])
        if row:
            these = [course(c, lines[i + 2]) for c in row.groups() if c]
            if lines[i - 1] == "OR":
                out["lists"][-1]["courses"][-1] += these
            else:
                out["lists"][-1]["courses"].append(these)
        elif sized:
            units = None if sized.group(1) == "0.0" else ends(sized.group(1))
            out["lists"].append(a_list(lines[i], "all" if units else "recommended", figure=units))
    out["lists"] = [b for b in out["lists"] if b["courses"]]      # a recommendation may name no course
    return out


def irvine_valley_getc(lines):
    """The certificate's paragraph, then the college's chart: a part's heading, and its courses, a subject by its full name and
    its numbers after it. A former number stands in brackets, a mark beside a number is a note's, and '1/1L' is a lecture with
    its laboratory. An area with parts prints one figure for them together. The catalog's list of subjects comes last, each name
    with its code: 'AJ-Administration of Justice'. The chart writes statistics by its code, and SRM's name in other words."""
    out = {"heading": lines[0].rstrip(":"), "lists": [], "total": ends(re.search(r"minimum of (\d+) units", lines[1]).group(1)), "outcomes": [], **NO_DEGREE}
    codes = {m.group(2).upper(): m.group(1) for m in map(re.compile(r"^([A-Z]{2,4}) ?- ?(\w.*)$").match, lines) if m}
    codes.update({"STAT": "STAT", "SUSTAINABILITY AND RESOURCE MANAGEMENT": codes["SUSTAINABLE RESOURCE MANAGEMENT"]})
    chart = " ".join(lines[3:]).replace("3B: HUMANITIES (CONTINUED):", "").split(" OPTIONAL ")[0]
    for label, rest in re.findall(r"(\d[ABC]|AREA \d): (.*?)(?= (?:\d[ABC]|AREA \d): |$)", chart):
        asks = re.match(r"^[A-Z ]+ \u2014 \((One|Two) courses? .*?(\d) semester.*?\)", rest)
        if label in ("AREA 1", "AREA 3", "AREA 5", "5C"):
            continue
        name = asks.group(0) if asks else rest.partition(":")[0]
        held = re.split(r"(?:\d[AB] c|C)ourse from other college|[\u00ab\u00a7\u2021\u25b2] Credit given", rest[len(name):])[0]
        block = a_list("%s: %s" % (label, name), "choose_courses", COUNT[asks.group(1).lower()] if asks else 1, ends(asks.group(2)) if asks else None)
        subject = None
        for word, number, lab in re.findall(r"(?:([A-Z]{2,}(?: [A-Z]+)*) )?(C?\d+[A-Z]*)[*\u00ba\u00a7\u00ab\u2021\u25b2]*(?:/(\d+[A-Z]*))?", re.sub(r"\([^()]*\)", "", held)):
            subject = word or subject
            for n in filter(None, (number, lab)):
                this = [course("%s %s" % (codes[subject], n))]
                if this not in block["courses"]:
                    block["courses"].append(this)
        out["lists"].append(block)
    return out


READERS = {"cerritos": cerritos, "allan_hancock": allan_hancock, "riverside_city": riverside_city, "irvine_valley": irvine_valley}

if __name__ == "__main__":
    sys.exit(run(ROUND, BATCH, PAGES, READERS, SIZE))
