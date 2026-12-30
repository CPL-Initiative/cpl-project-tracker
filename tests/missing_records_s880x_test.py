#!/usr/bin/env python3
"""The records of the missing-records round s880x, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261230_missing_22.json holds the programs of Los Angeles City College, San Diego
Mesa College, Chabot College, Moorpark College, Ventura College and Taft College that had no record and that their 2026-27
catalogs print; College of the Siskiyous prints none of its five, and West Valley College's pages were not read. Their verdicts
stand in kb/reference/programs/catalog_check_round_s880x_2026-12-30.json (tests/catalog_check_round_s880_test.py guards the
round and the batch). tests/fixtures/missing_records_s880x_pages.json holds the lines each record was read from.

This file holds one reader a college (READERS). WHAT GOES RED HERE: tests/missing_records_common.py, whose run() reads each
record's lines again with them.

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

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880x_2026-12-30.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880x_pages.json")
BATCH = HF.MISSING_22
SIZE = {"courses": 1138, "outcomes": 131, "careers": 7}       # what the records hold, all together


def course(code, units=None):
    """A course as a row holds it: one figure, two where the page prints a range, none where it prints no units."""
    low, high = ends(units.replace(" ", "")) if units else (None, None)
    return (code, low, None if high == low else high)


def joined(lines, goes_on):
    """The lines, each that goes on from the one above run together with it."""
    out = []
    for x in lines:
        if out and goes_on(x):
            out[-1] += " " + x
        else:
            out.append(x)
    return out


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
CODE = re.compile(r"((?:[A-Z][A-Z.&]* )+?)(C?\d{3,4}[A-Z]{0,2}(?:-\d)?(?: CE)?)(?= )")      # a code that opens a line: T V 025-1, ESL NC 360 CE


def unbroken(lines):
    """Lines run together, a word that breaks at a line's end made whole."""
    return re.sub(r"(?<=[A-Za-z])- (?=[a-z]|CANO|TORY|SIAN)", "", " ".join(lines))


def los_angeles_city(lines):
    """A program in the catalog's PDF. A course's title can run over several lines, and its units stand at the end, after a row of
    dots. The last list of the Essential Skills certificate is the college's Cal-GETC pattern, printed after it."""
    figures = re.match(r"(?:Major Units|Total Lecture Hrs): ([\d-]+)(?: Total Units: Minimum of (\d+))?$", lines[2])
    pattern = re.search(r"\((\d+) semester/45 quarter units\)", " ".join(lines))
    told, asked = lines.index("PROGRAM STUDENT LEARNING OUTCOMES"), lines.index("PROGRAM REQUIREMENTS")
    end = next((i for i, x in enumerate(lines) if x.startswith("Requirements for California General Education")), len(lines))
    lists, over, stands, row = [], "", False, None
    for x in itertools.takewhile(lambda x: not x.startswith("successfully"), lines[asked + 1:end]):
        code, named = CODE.match(x), re.match(r"MAJOR CORE|REQUIRED|ELECTIVE|LIST [A-C]:|AREA A\d:|SELECT ONE OF|CHOOSE ONE-TWO", x)
        if x in ("OR", "AND"):
            stands, row = x == "OR", None
        elif named and "EACH AREA" in x:      # it stands over the areas below it
            over, row = x.split(":")[0] + ", ", None
        elif named:
            asks, figure = re.search(r"SELECT (?:ONE|(\d+) UNITS)", x), re.search(r"\((?:SELECT )?([\d-]+) UNITS\)", x)
            lists.append(a_list((over if x.startswith("AREA") else "") + x, figure=ends(figure.group(1)) if figure else None))
            if asks:
                units = asks.group(1)
                lists[-1].update(rule="choose_units" if units else "choose_courses", minimum=int(units or 1))
            row = None
        elif code:
            row = [code.group(1) + code.group(2), x]
            if stands:
                lists[-1]["courses"][-1].append(row)
            else:
                lists[-1]["courses"].append([row])
            stands = False
        elif x.startswith(("OR ANY", "ANY COURSE")):      # a note under the list
            row = None
        elif row:
            row[1] += " " + x
        elif lists and lists[-1]["name"].startswith("CHOOSE"):
            lists[-1]["name"] += " " + x
    for this in lists:
        for i, choice in enumerate(this["courses"]):
            units = [re.search(r"[ .](\d+)$", x) for _, x in choice]
            this["courses"][i] = [course(code, m.group(1) if m else None) for (code, _), m in zip(choice, units)]
        if this["name"].startswith(("LIST A, AREA", "CHOOSE")) and len(this["courses"]) != 1:
            this.update(rule="choose_courses", minimum=1)
        if this["name"].startswith("CHOOSE"):
            this["courses"] = [[course(c)] for c in other_areas(lines[end:])]
    outcomes = unbroken(lines[told + 1:asked]).split(" to: ", 1)[1]
    degree = {"degree": ends(figures.group(2)), "general education": ends(pattern.group(1))} if figures.group(2) else {}
    return {"heading": " ".join(lines[:2]), "total": ends(figures.group(1)), "lists": [b for b in lists if b["courses"]],
            "outcomes": [x.strip() for x in re.split(r"(?:^| )\d{1,2}\. ", outcomes)[1:]], **NO_DEGREE, **degree}


def other_areas(lines):
    """The courses of the pattern's Areas 3 to 6, each once: the certificate's own lists hold those of Areas 1 and 2. A subject
    stands before the first of its numbers alone, and a code in parentheses is an old one."""
    text, out = unbroken(lines[next(i for i, x in enumerate(lines) if x.startswith("Area 3:")):]), []
    for area in re.split(r"(?=\b(?:Area [3-6]|[35][ABC])[:.] )", text):
        subject = None
        for m in re.finditer(r"(?:(A S L|[A-Z][A-Z]+(?: ?&? ?[A-Z]{2,})?) )?(C?\d{3,4}[A-Z]?)\b\*?(?=[ ;,.*]|$)", re.sub(r"\([^()]*\)", " ", area)):
            subject = m.group(1) or subject
            code = "%s %s" % (subject, m.group(2))
            out += [code] if subject and code not in out else []
    return out


def san_diego_mesa(lines):
    """A program's entry. 'Semester Units:' stands under a list's name, and a name without it is a part of the list above. A course
    is a code, a title and its units; a figure alone opens a choice, which belongs to the list above the part, and 'OR' joins its
    courses. The Cal-GETC certificate names no course: the pattern the district's three colleges share has its areas, and M is Mesa."""
    told = next(i for i, x in enumerate(lines) if x.startswith("Learning Outcome(s): "))
    said = [lines[told].split(" will be able to: ", 1)[1]] + list(itertools.takewhile(lambda x: x != "Courses", lines[told + 1:]))
    total = next((ends(x[13:]) for x in lines if x.startswith("Total Units: ")), None)
    out = {"heading": lines[0], "lists": [], "total": total, "outcomes": joined(said, lambda x: x[0].islower()), **NO_DEGREE}
    if "CAL-GETC" in lines[0]:
        for x, following, third in zip(lines, lines[1:], lines[2:]):
            ask = re.match(r"(One|Two) courses? \(.*?(\d) semester", following, re.I)
            if re.match(r"Area \d[A-C]?: ", x) and ask:
                out["lists"].append(a_list(x, "choose_courses", COUNT[ask.group(1).lower()], ends(ask.group(2))))
            elif re.match(r"[A-Z]{3,4} C?\d+[A-Z]*$", x) and "M" in re.findall(r"\w+", third if third.startswith("(") else ""):
                out["lists"][-1]["courses"].append([course(x)])
        out["lists"].sort(key=lambda b: b["name"])
        return out
    names, joins = [], False      # the names a course stands under, the list's own first
    for i, x in enumerate(lines[2:told], 2):
        if x.startswith("Total Units: "):
            break
        asks, under = re.search(r"Select (?:a minimum of )?(\d+(?:-\d+)?) units", x), re.match(r"Semester Units: ([\d.]+)$", lines[i + 1])
        if re.match(r"[A-Z]{4} C?\d+[A-Z]*$", x):
            row = course(x, lines[i + 2])
            if joins:
                out["lists"][-1]["courses"][-1].append(row)
            else:
                out["lists"][-1]["courses"].append([row])
            joins = False
        elif x == "OR":
            joins = True
        elif re.match(r"\d+\.\d$", x):
            if len(names) > 2 and not lines[i - 1].endswith("(Active)"):
                names.pop()
                out["lists"].append(a_list(": ".join(names)))
        elif not re.match(r"Semester Units: |or any |.* \(Active\)$", x):
            names = ([] if under else names) + [x if x.endswith(("from:", "following:")) else x.rstrip(":")]
            figure = ends((asks or under).group(1)) if asks or under else None
            if figure:
                out["lists"].append(a_list(": ".join(names), "choose_units" if asks else "all", int(figure[0]) if asks else None, figure if any(figure) else None))
    out["lists"] = [b for b in out["lists"] if b["courses"]]
    return out


def chabot(lines):
    """A program's entry. A list is a name with its units on the next line and, for a choice, 'Choose 1' under them: 'OR' stands
    between its courses. A course is a code, a title with its standing, and its units."""
    told, asked = lines.index("Program Learning Outcomes"), lines.index("Program Requirements")
    outcomes = [x.replace("Upon the successful completion of this program, students should be able to: ", "") for x in lines[told + 1:asked]]
    out = {"heading": lines[0], "lists": [], "outcomes": outcomes, "total": ends(next(x for x in lines if x.startswith("Total : "))[8:]), **NO_DEGREE}
    for x, following, third in zip(lines[asked:], lines[asked + 1:], lines[asked + 2:]):
        choose = re.match(r"Choose (\d)$", third)
        if re.match(r"THTR \d+[A-Z]?$", x):
            out["lists"][-1]["courses"].append([course(x, third)])
        elif re.match(r"(?:Required Core|List [A-Z])$", x):
            out["lists"].append(a_list("%s: %s" % (x, third) if choose else x, "choose_courses" if choose else "all",
                                       int(choose.group(1)) if choose else None, ends(following)))
    return out


ROW = re.compile(r"(or )?([A-Z]{2,4} [A-Z]\d{2,4}[A-Z]*) ?\t[^\t]+(?:\t([\d.]+(?:-[\d.]+)?))?$")      # a code, a title and its units, a tab between them


def tabbed(lines, name, stop):
    """The lists of an entry whose courses stand in a table, one a line; 'or' stands before a course that may take the place of the
    one above. name() makes the list a line opens, or None. The lines end at the first that begins with the stop words."""
    lists = []
    for i, x in enumerate(itertools.takewhile(lambda x: not x.startswith(stop), lines)):
        row, opened = ROW.match(x), name(i, x)
        if row and row.group(1):
            lists[-1]["courses"][-1].append(course(row.group(2), row.group(3)))
        elif row:
            lists[-1]["courses"].append([course(row.group(2), row.group(3))])
        elif opened:
            lists.append(opened)
    return lists


def beside(lines, *words):
    """The figure after the tab on the first line that begins with one of these."""
    return next((ends(re.sub(r"[ ()]", "", x.split("\t")[1])) for x in lines if x.startswith(words) and "\t" in x), None)


def outcomes_of(lines, stop=None):
    return list(itertools.takewhile(lambda x: x != stop, lines[lines.index("PROGRAM STUDENT LEARNING OUTCOMES") + 2:]))


def moorpark(lines):
    """A program's entry, in tabbed tables. The core's table prints the units each later list asks for, and a table with no name keeps
    its heading. The areas of the degree for UC transfer stand after its core: they are general education, and their units one figure."""
    total = beside(lines, "Total Units for the Major", "Total Hours")

    def name(i, x):
        m = re.match(r"(REQUIRED CORE[^\t]*?|LIST ([A-C]): Select one[^\t]*?) *(?:\t([\d -]+))?$", x)
        if m and m.group(2):
            return a_list(m.group(1), "choose_courses", 1, beside(lines, "Units from LIST " + m.group(2)))
        if m or (x == "Course List" and ROW.match(lines[i + 2])):
            return a_list(m.group(1) if m else x, figure=beside([x], "REQUIRED") or total)

    return {"heading": lines[0], "lists": tabbed(lines, name, "Cal-GETC General Education Requirements"), "outcomes": outcomes_of(lines, "REQUIREMENTS"),
            "total": total, "degree": beside(lines, "Total Units for the AA-T Degree", "Total Units for the Degree"),
            "general education": beside(lines, "General Education Pattern", "Cal-GETC Requirements"), "electives": beside(lines, "Electives Units")}


def ventura(lines):
    """A program's entry, in the same tables. A plan of study prints the courses once more. The Cal-GETC certificate names an area and
    what it asks for on one line, and an outcome there begins with its area: a line that does not goes on from the one above."""
    pattern = next((x for x in lines if re.match(r"Complete a minimum of \d+ semester units in Cal-GETC", x)), None)

    def name(i, x):
        area = re.match(r"(\d[A-C]?: .*?|Ethnic Studies) - (One|Two) Courses?(?: from Two Disciplines)? \((\d) units? minimum\)$", x)
        m = re.match(r"(Required Core(?: Courses)?|List [A-Z].*?\bSelect (one|\d) courses?[^\t:]*):?\s*(?:\t(\d+))?$", x)
        if area:
            title = area.group(1) if area.group(1)[0].isdigit() else lines[i - 2]
            return a_list(title, "choose_courses", COUNT[area.group(2).lower()], ends(area.group(3)))
        if m and m.group(2):
            return a_list(m.group(1), "choose_courses", COUNT.get(m.group(2)) or int(m.group(2)), ends(m.group(3)) if m.group(3) else None)
        if m:
            return a_list(m.group(1), figure=ends(m.group(3)) if m.group(3) else beside(lines, "Required Core Hours"))

    return {"heading": lines[0], "lists": tabbed(lines, name, "PLAN OF STUDY"), "degree": beside(lines, "Degree Total"),
            "outcomes": joined(outcomes_of(lines), lambda x: pattern and not re.match(r"(?:\d[A-C]? or )?\d[A-C]?\. ", x)),
            "total": ends(pattern.split()[4]) if pattern else beside(lines, "Total Hours for the Certificate", "Major Units"),
            "general education": beside(lines, "CalGETC Pattern"), "electives": beside(lines, "Electives (CSU transferable")}


def taft(lines):
    """An area of emphasis. A course's units stand on the line under it, and a course the catalog no longer describes is a code alone.
    One line names several, before a note on them; a note on how a course is offered, or that it is inactive, names it again."""
    code, lists = r"[A-Z]{3,4} ?C?\d{4}", []
    for x, following in zip(lines, lines[1:] + [""]):
        opened = re.match(r"((Required|Electives)|Select a minimum of one course from the following|Additional courses to be selected from):(?: \((\d+) units\))?$", x)
        units = re.match(r"([\d.-]+) Credits\(s\)$", following)
        if opened:
            asked, figure = opened.group(2) == "Required", opened.group(3)
            lists.append(a_list(opened.group(1), "all" if asked else "choose_units" if figure else "choose_courses",
                                None if asked else int(figure or 1), ends(figure) if figure else None))
        elif re.match(r"%s(?:\t|$)" % code, x):
            lists[-1]["courses"].append([course(re.match(code, x).group(), units.group(1) if units else None)])
        elif re.match(r"%s or %s$" % (code, code), x):
            lists[-1]["courses"].append([course(c) for c in x.split(" or ")])
        elif re.match(r"%s, .*: Note: " % code, x):
            lists[-1]["courses"] += [[course(c)] for c in x.split(": ")[0].split(", ")]
    asks = next(re.match(r"Select (\d+) units from the following requirements:$", x) for x in lines if x.startswith("Select "))
    return {"heading": lines[0], "lists": lists, "outcomes": [], "total": ends(asks.group(1)), **NO_DEGREE}


READERS = {"los_angeles_city": los_angeles_city, "san_diego_mesa": san_diego_mesa, "chabot": chabot, "moorpark": moorpark, "ventura": ventura, "taft": taft}

if __name__ == "__main__":
    sys.exit(run(ROUND, BATCH, PAGES, READERS, SIZE))
