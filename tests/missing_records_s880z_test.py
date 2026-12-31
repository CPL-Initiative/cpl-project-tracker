#!/usr/bin/env python3
"""The records of the missing-records round s880z, against the words the page reader printed (S881).

kb/program_requirements_college/hand_filed_20261231_missing_24.json holds the programs of San Bernardino Valley, Santiago Canyon,
Woodland, Cuyamaca, Modesto Junior and Columbia Colleges that had no record and that their 2026-27 catalogs print. Their verdicts
stand in kb/reference/programs/catalog_check_round_s880z_2026-12-31.json, beside those of ten colleges whose catalogs print none of
theirs. tests/fixtures/missing_records_s880z_pages.json holds the lines each record was read from.

This file holds one reader a college (READERS). WHAT GOES RED HERE: tests/missing_records_common.py, whose run() reads
each record's lines again with them.

Offline, no network.
"""
import itertools
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from missing_records_common import COUNT, NO_DEGREE, a_list, ends, run  # noqa: E402

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880z_2026-12-31.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880z_pages.json")
BATCH = "hand_filed_20261231_missing_24"
SIZE = {"courses": 1206, "outcomes": 50, "careers": 11}       # what the records hold, all together


def course(code, units=None):
    """A course as a row holds it: one figure, two where the page prints a range, none where it prints no units."""
    low, high = ends(units) if units else (None, None)
    return (code, low, None if low == high else high)


def between(lines, start, *stops):
    """The lines between a line that begins with one word and the next one that begins with another; none where the first does not stand."""
    at = next((i for i, x in enumerate(lines) if x.startswith(start)), len(lines))
    return list(itertools.takewhile(lambda x: not x.startswith(stops), lines[at + 1:]))


def cells(lines):
    """A page that the reader printed with several cells on one line, a cell a line."""
    return [c.strip() for x in lines for c in x.split(" \u00b7 ")]


def areas(lists):
    """The areas and groups of a general education pattern that name courses: an area made of groups names none itself."""
    return [b for b in lists if b["courses"]]


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
def san_bernardino_valley(lines):
    """The Cal-GETC page: a row is a code, a title and its units on one line, and 'or' puts a course in the place of the one above, with
    no units of its own. A line under an area, or under one of its groups, says how many courses and units it asks for. A footnote that
    begins with a course ('ETHS 109 is not approved for Area 6') is no row."""
    lists = []
    for x in lines[lines.index("Area 1: English Communication"):]:
        if re.search(r"\b(?:removed from|approved for) Area ", x):
            continue
        row = re.match(r"^(or )?([A-Z]{2,7} C?\d{3,4}[A-Z]?) .*?(?: (\d+(?:-\d+)?))?$", x)
        ask = re.match(r"^(One|Two) \(\d\) courses?\b.*? (\d) semester", x)
        if re.match(r"^Area \d: ", x):
            area = x
            lists.append(a_list(x, "choose_courses", 1))
        elif re.match(r"^\d[ABC] - ", x):
            lists.append(a_list("%s: %s" % (area, x), "choose_courses", 1))
        elif ask:
            lists[-1].update(minimum=COUNT[ask.group(1).lower()], figure=ends(ask.group(2)))
        elif row and row.group(1):
            lists[-1]["courses"][-1].append(course(row.group(2)))
        elif row:
            lists[-1]["courses"].append([course(*row.groups()[1:])])
    return {"heading": next(x for x in lines if x.endswith(" Certificate of Achievement")), "lists": areas(lists), "total": None, "outcomes": [], **NO_DEGREE}


def santiago_canyon(lines):
    """A noncredit program's section: its heading breaks over lines, and so do its rows, each a code, a title and its hours."""
    asks = "The following number of Hours"
    rules, rows = " ".join(lines[next(i for i, x in enumerate(lines) if x.startswith("Program Rules: ")):]).split(asks)
    hours = r"\(Total Hours ([\d.]+) - ([\d.]+)\)"
    this = a_list(asks)
    this["courses"] = [[course(code, "%s-%s" % (low, high))] for code, low, high in re.findall(r"\b([A-Z]{2,6}\d{3}) .*?" + hours, rows)]
    return {"heading": " ".join(lines[:lines.index("Certificate of Completion")]), "lists": [this], "total": ends(*re.search(hours, rules).groups()), "outcomes": [], **NO_DEGREE}


WOODLAND = {"Communication Studies": "COMMUNICATION", "Early Childhood Education": "CHILD DEVELOPMENT", "English for Speakers of Other Languages (ESOL)": "ENGLISH FOR SPEAKERS OF OTHER LANGUAGES",
            "Speech": "COMMUNICATION"}                        # a subject whose courses stand under another heading
NO_ENTRY = {("Anthropology", "C1000"): "ANTHC1000", ("Early Childhood Education", "3"): "ECE3"}      # a number of the plan that no course entry has


def woodland_entries(lines):
    """The catalog's course entries, {(the subject's heading, number): course}: 'ART1A Art History 3.0 units', a title that may break over lines."""
    out, sect, text = {}, None, ""
    for x in lines:
        if re.match(r"^[A-Z ]+ COURSES$", x):
            sect, text = x[:-8], ""
            continue
        text = (text + " " + x).strip()
        whole = re.match(r"^([A-Z]{2,6}?)(C\d{4}[A-Z]?|\d[\d.]*[A-Z]{0,2}) [A-Z].*?(\d+\.\d(?:[-\u2013]\d+\.\d)?) units?$", text)
        if sect and whole:
            subject, number, units = whole.groups()
            out[(sect, number)], text = course(subject + number, units.replace("\u2013", "-")), ""
    return out


def woodland_community(lines):
    """A degree's section names an area of the college's general education plan, and the certificate's the Cal-GETC pattern. Each area
    names its courses by subject ('Art 1A, 1B, 1C, 5'), and a course's code and units stand in its own entry."""
    start = next(i for i, x in enumerate(lines) if x.startswith("AREA "))
    entries = woodland_entries(lines[next(i for i, x in enumerate(lines) if re.match(r"^[A-Z ]+ COURSES$", x)):])
    told = []
    for x in between(lines, "Upon successful completion of this program", "Required Courses for Major", "AREA "):
        if x.startswith("\u2713 "):
            told.append(x[2:])
        else:
            told[-1] += " " + x
    lists = []
    for x, below in zip(lines[start:], lines[start + 1:]):
        named = re.match(r"^([A-Z][A-Za-z ]+?(?: \(ESOL\))?) ((?:C?\d[\dA-Z.]*(?:, |$))+)$", x)
        area = re.match(r"^(AREA \d\u2014.*?|\d[ABC]\u2014.*?) ?(?:(\d) UNITS|\(Select 1(?: course)?\))?$", x)
        ask = re.match(r"^Select (\d) courses?(?: from two disciplines)?$", x)
        if area:
            name, figure = area.groups()
            more = re.match(r"^(AND .*) (\d) UNITS$", below)      # a name that goes on
            lists.append(a_list(name + " " + more.group(1) if more else name, "choose_courses", 1, ends(more.group(2) if more else figure) if more or figure else None))
        elif ask:
            lists[-1]["minimum"] = int(ask.group(1))
        elif named:
            subject, numbers = named.groups()
            for n in numbers.split(", "):
                lists[-1]["courses"].append([course(NO_ENTRY[subject, n]) if (subject, n) in NO_ENTRY else entries[WOODLAND.get(subject, subject.upper()), n]])
    text = re.sub(r"\.{4,}", "", " ".join(lines[:start]))
    out = {"heading": lines[0] if lines[0].endswith(")") else " ".join(lines[:2]), "lists": areas(lists), "total": ends(re.search(r"\) (\d+) UNITS", text).group(1)), "outcomes": told, **NO_DEGREE}
    name = re.search(r"\b(Select (\d+) units from courses .*? requirements)\.", text)
    if name:                                                  # a degree: one list, and what the college asks of every degree
        out["lists"][0].update(name=name.group(1), rule="choose_units", minimum=int(name.group(2)), figure=ends(name.group(2)))
        out.update({"degree": ends(re.search(r"coursework to reach (\d+) units", text).group(1)), "general education": ends(re.search(r"a minimum of (\d+) units of general education", text).group(1))})
    return out


CUYAMACA = r"[A-Z]{2,5}-C?\d{3,4}[A-Z]?"


def cuyamaca(lines):
    """A program's page: a row is a code, a title and its units, and a slash gives a course a second code. In a list to choose from, a code
    stands on one line and its title on the next. The Cal-GETC certificate sends its reader to the page of the pattern."""
    out = {"heading": lines[0], "lists": [], "total": None, "outcomes": between(lines, "Upon successful completion of this program", "Career Opportunities", "See General Education"), **NO_DEGREE}
    pattern, lists, area = lines[0].endswith("(Cal-GETC) Certificate of Achievement"), out["lists"], None
    for x in lines[lines.index("Area 1 \u2013 English Communication" if pattern else "Core Curriculum"):None if pattern else len(lines) - 1 - lines[::-1].index("Certificate of Achievement")]:
        row = re.match(r"^(%s)(?:/(%s))?(?: .* (\d+))?$" % (CUYAMACA, CUYAMACA), x)
        group, pick = re.match(r"^[ABC]\. ", x), re.match(r"^(Select (two|three) of the following): (\d+)$", x)
        ask = re.match(r"^\((?:At least )?(\d) courses?(?: required)?, (\d) semester units\)$", x)
        if re.match(r"^Area \d \u2013 ", x):
            area = x
            lists.append(a_list(x, "choose_courses"))
        elif ask:
            lists[-1].update(minimum=int(ask.group(1)), figure=ends(ask.group(2)))
        elif group and pattern:
            lists.append(a_list("%s: %s" % (area, x), "choose_courses", 1))
        elif x == "Core Curriculum" or x.startswith("Area of Emphasis: "):
            lists.append(a_list(x))
        elif pick:
            name = next(b["name"] for b in lists if b["name"].startswith("Area of Emphasis: ")).split(": Select")[0]
            lists.append(a_list("%s: %s" % (name, pick.group(1)), "choose_courses", COUNT[pick.group(2)], ends(pick.group(3))))
        elif x.startswith("Total Units "):
            out["total"] = ends(x[12:])                       # the last of them is the degree's
            if len(lists) == 1:
                lists[0]["figure"] = out["total"]
        elif row:
            lists[-1]["courses"].append([course(c, row.group(3)) for c in row.groups()[:2] if c])
    if pattern:
        out["total"] = ends(re.search(r"a minimum of (\d+) units", " ".join(lines)).group(1))
    out["lists"] = areas(lists)
    return out


def modesto_junior(lines):
    """An award's page: a list is a name with '(Total 6)' and a row 'COMM102 - Introduction to Human Communication' with its units after it.
    The pattern's page gives a row four lines, a code, a title, its units and its first semester; a former number, '(See ENGL C1000)', is no row."""
    page = cells(lines)
    out = {"heading": lines[0], "lists": [], "total": None, "outcomes": between(page, "Upon satisfactory completion of this award", "AWARD INSTRUCTIONS"), **NO_DEGREE}
    lists = out["lists"]
    for i, x in enumerate(page):
        head, row = re.match(r"^(.+) \(Total (\d+)\)$", x), re.match(r"^([A-Z]{2,6}(?:C\d{4}|\d{3})) - ", x)
        if head and page[i + 1].startswith("Complete the following number of credits: "):
            lists.append(a_list(head.group(1), "choose_units", int(head.group(2)), ends(head.group(2))))
        elif row:
            lists[-1]["courses"].append([course(row.group(1), page[i + 1])])
        elif x == "Total Units:":
            out["total"] = ends(page[i + 1].split()[0])
    if lines[0] == "Cal-GETC Pattern":
        for i, x in enumerate(lines[:lines.index("Key")]):
            area = re.match(r"^(?:Area )?\d[ABC]?: .*?(?= [-\u2013] Complete|$)", x)
            ask = re.search(r"\bComplete (one|2) courses?\b.*?\((\d) semester units\)", x)
            row = re.match(r"^([A-Z]{2,6} C?\d{1,4}[A-Z]{0,2})(?: ?[*+]+)*$", x)
            if area:
                lists.append(a_list(area.group(0), "choose_courses", 1))
            if ask:
                lists[-1].update(minimum=COUNT.get(ask.group(1)) or int(ask.group(1)), figure=ends(ask.group(2)))
            if row and not lines[i + 1].startswith("(See "):
                lists[-1]["courses"].append([course(row.group(1), lines[i + 2])])
    out["lists"] = areas(lists)
    return out


def columbia(lines):
    """The certificate's page: every area and every group prints its units under its name, and a row 'COMM2 - Argumentation' has its units after it."""
    page = cells(lines)
    lists = []
    for x, below in zip(page, page[1:]):
        area = re.match(r"^(?:AREA|Area) \d.*? Complete (?:at least )?(ONE|TWO|THREE) COURSES?", x)
        row, units = re.match(r"^([A-Z]{2,6} ?C?\d{1,4}[A-Z]{0,2}) - ", x), re.match(r"^\(Total (\d+)(?: - (\d+))? units\)$", x)
        if area or re.match(r"^\d[ABC]: ", x):
            lists.append(a_list(x, "choose_courses", COUNT[area.group(1).lower()] if area else 1))
        elif units and lists:
            lists[-1]["figure"] = ends(*units.groups())
        elif row:
            lists[-1]["courses"].append([course(row.group(1), below[:-6])])
    low, high = re.search(r"(\d+)\.0 - (\d+)\.0 Units", " ".join(page)).groups()
    return {"heading": lines[0], "lists": areas(lists), "total": ends(low, high), "outcomes": between(page, "Upon satisfactory completion of this award", "APPLY NOW"), **NO_DEGREE}


READERS = {"san_bernardino_valley": san_bernardino_valley, "santiago_canyon": santiago_canyon, "woodland_community": woodland_community, "cuyamaca": cuyamaca, "modesto_junior": modesto_junior,
           "columbia": columbia}

if __name__ == "__main__":
    sys.exit(run(ROUND, BATCH, PAGES, READERS, SIZE))
