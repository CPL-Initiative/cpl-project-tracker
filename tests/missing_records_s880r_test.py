#!/usr/bin/env python3
"""The records of the missing-records round s880r, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261229_missing_16.json holds the programs of San Diego City College, College
of Alameda and Palomar College that had no record and that their 2026-27 catalogs print; Los Angeles Trade-Technical
College prints none of its twelve. Their verdicts stand in
kb/reference/programs/catalog_check_round_s880r_2026-12-29.json (tests/catalog_check_round_s880_test.py guards the round
and the batch). tests/fixtures/missing_records_s880r_pages.json holds the lines each record was read from.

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

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880r_2026-12-29.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880r_pages.json")
BATCH = HF.MISSING_16
SIZE = {"courses": 1068, "outcomes": 71, "careers": 29}       # what the records hold, all together
FIGURE = re.compile(r"^\d+\.\d+(?:- \d+\.\d+)?$")             # a line that is a figure and nothing else: '3.00', '4.0- 5.0'


def two(figure):
    """A printed figure as its two ends, the smaller one first: Palomar prints '73.5- 72.5'."""
    return tuple(sorted(ends(figure.replace(" ", ""))))


def course(code, units=None):
    """A course as a row holds it: one figure, two where the page prints a range, none where it prints no units."""
    low, high = two(units) if units else (None, None)
    return (code, low or high or None, None if low in (0, high) else high)


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
def san_diego_city(lines):
    """The certificate's entry, then the pattern the district's three colleges share: an area's name, what it asks for, and four
    lines a course at most, a mark, a code, a title and the colleges it counts at. C is City College."""
    told = next(i for i, x in enumerate(lines) if x.startswith("Learning Outcome(s): "))
    said = [lines[told].split(" will be able to: ")[1]] + list(itertools.takewhile(lambda x: x != "Courses", lines[told + 1:]))
    out = {"heading": lines[0], "lists": [], "total": ends(next(x for x in lines if x.startswith("Total Units: "))[13:]), "outcomes": said, **NO_DEGREE}
    for x, after, third in zip(lines, lines[1:], lines[2:]):
        ask = re.match(r"^(One|Two) courses? \(.*?(\d) semester", after, re.I)
        if re.match(r"^Area \d[A-C]?: ", x) and ask:
            out["lists"].append(a_list(x, "choose_courses", COUNT[ask.group(1).lower()], ends(ask.group(2))))
        elif re.match(r"^[A-Z]{3,4} C?\d+[A-Z]*$", x) and "C" in re.findall(r"\w+", third if third.startswith("(") else ""):
            out["lists"][-1]["courses"].append([course(x)])
    out["lists"].sort(key=lambda b: b["name"])
    return out


ALAMEDA = re.compile(r"^((?:M/LAT|[A-Z]{3,5}) (?:C\d{4}[A-Z]?|\d{3}[A-Z]?))(?: \( same as .* \))?$")      # 'HIST 052 ( same as AFRAM 032 )'
UNLINKED = re.compile(r"^([A-Z]{3,5} \d{3}[A-Z]?) [A-Z]")                                                  # 'CIS 234D Web Authoring', its units next


def alameda(lines):
    """A program's entry. A list is a name with a figure under it, and a sentence under those may say what it asks for. A row is
    a code, a title and its units. A second figure opens a group: 'OR' in it puts a course in the place of the one above, or,
    where the group joins some of its courses with 'AND', begins another way to meet the list. A figure of 0.00 says nothing."""
    at = next(i for i, x in enumerate(lines) if x == "SUBJECT #")
    out = {"heading": lines[0], "lists": [], "total": None, "outcomes": [], **NO_DEGREE}
    told = [i for i, x in enumerate(lines[:at]) if x.startswith("Learning Outcome(s)")]
    for x in [lines[told[0]][len("Learning Outcome(s) "):]] + lines[told[0] + 1:at] if told else []:
        if x[:1].islower():                              # a line that begins small goes on with the one before it
            out["outcomes"][-1] += " " + x
        elif x and "*Active*" not in x:
            out["outcomes"].append(x)
    lists, i, group = out["lists"], at + 3, False
    while i < len(lines):
        x, after = lines[i], (lines + [""])[i + 1]
        row, bare = ALAMEDA.match(x), UNLINKED.match(x) if FIGURE.match(after) else None
        if row or bare:
            this = course((row or bare).group(1), after if bare else lines[i + 2])
            lists[-1]["rows"].append((lines[i - 1] if group else "", this))
            i += 2 if bare else 3
        elif FIGURE.match(x) or x in ("OR", "AND"):      # a figure of its own, under no name
            group, i = group or x not in ("OR", "AND"), i + 1
        elif FIGURE.match(after):
            figure = None if two(after)[1] == 0 else two(after)
            if re.match(r"^(?:Total\b.*|G\.E\. Units Required|(?:General Education |Electives )?[Uu]nits [Rr]equired|General E\w+(?: \w+)?)$", x):
                part = "electives" if "Elec" in x else "general education" if not x.startswith("Total") else "degree" if figure and figure[0] >= 60 else "total"
                out[part] = figure
            else:
                lists.append(dict(a_list(x, figure=figure), rows=[]))
                asks(lists[-1], x)
            group, i = False, i + 2
        else:
            if x.startswith("Complete ") and lines[i - 2] == lists[-1]["name"]:
                asks(lists[-1], x)
            i += 1
    out["lists"] = [b for these in lists if these["rows"] for b in ways(these)]      # a name with no courses under it is no list
    said = [m.group(1) for m in (re.search(r"for a total of (\d+) transferable semester units", x) for x in lines) if m]
    if said:
        out["total"] = ends(said[0])
    elif len(out["lists"]) == 1:                         # the page's one list has the total for its own figure
        out["total"] = out["lists"][0]["figure"]
    return out


def asks(this, words):
    """What a list asks for, from its name or the sentence under it."""
    units = re.search(r"(?:at least|minimum of|Complete) (\d+)(?:-(\d+))?", words)
    count = re.search(r"(?:Complete|Select) (one|two|three)\b", words)
    if count or re.match(r"^\d[ABC] [A-Z]", words):      # a part of an area asks for one course
        this.update(rule="choose_courses", minimum=COUNT[count.group(1)] if count else 1)
    elif units:
        this.update(rule="choose_units", minimum=int(units.group(1)), figure=this["figure"] or ends(units.group(1), units.group(2)))
    printed = re.search(r"\((\d+) units\)$", words)
    if printed:
        this["figure"] = ends(printed.group(1))


def ways(this):
    """A list's rows as its courses, or as one list for each way to meet it; a course printed twice in a list stands once."""
    rows = this.pop("rows")
    words = [before for before, _ in rows]
    if "OR" in words and "AND" in words:
        options = []
        for before, c in rows:
            if before == "AND":
                options[-1].append(c)
            else:
                options.append([c])
        return [dict(this, name="%s: %s" % (this["name"], " and ".join(c[0] for c in option)), group=this["name"], courses=[[c] for c in option],
                     figure=(sum(c[1] for c in option),) * 2) for option in options]
    for before, c in rows:
        if before == "OR":
            this["courses"][-1].append(c)
        elif [c] not in this["courses"]:
            this["courses"].append([c])
    return [this]


PALOMAR = re.compile(r"^[A-Z]{2,4} (?:C\d{4}[A-Z]?|\d{2,3}(?:-?[A-Z]{1,2})?)(?: / [A-Z]{2,4} \d{3})*$")      # 'NURS 117-MS', 'SOC 200 / AMS 200 / MCS 200'


def palomar(lines):
    """A program's entry. A section is a name with 'Units: 21.0' under it. Its rows stand under it, or under names of their own
    with a figure below; those of a pathway carry the pathway's name. A line that is a subject and numbers is its own list."""
    if "Cal-GETC" in lines[0]:
        return palomar_getc(lines)
    told, last = lines.index("Learning Outcome(s):") + 1, next(i for i, x in enumerate(lines) if x.startswith("Total : "))
    out = {"heading": lines[0], "lists": [], "total": two(lines[last][8:]), **NO_DEGREE,
           "outcomes": list(itertools.takewhile(lambda x: not re.search(r" Department - |^(?:Nursing )?Program Requirements\b", x), lines[told:]))}
    lists, i, pathway = out["lists"], told + len(out["outcomes"]), ""
    while i < last:
        x, after = lines[i], lines[i + 1]
        if x == "LVN-RN Pathway":                        # the same courses again, for a student who holds a license
            break
        if PALOMAR.match(x):
            lists[-1]["courses"].append([course(x, lines[i + 2])])
            i += 3
            continue
        units = re.search(r"\(Select (\d+) units\)", x)
        if after.startswith("Units: ") and not x.startswith("Nursing Program Requirements"):
            pathway = "%s: " % x if x.endswith("Pathway") else ""
            if not pathway:
                lists.append(a_list(x, "choose_units" if units else "all", int(units.group(1)) if units else None, two(after[7:])))
        elif FIGURE.match(after) and two(after)[0] and not x.startswith("Additional ") and not x.endswith(" Requirement"):
            this = a_list(pathway + x, figure=two(after))
            if x.startswith("One approved pair"):
                this.update(rule="choose_units", minimum=int(two(after)[0]))
            elif not pathway and x != "Science Competency":
                subject = None
                for word, number in re.findall(r"(?:([A-Z]{3,4}) )?\b(C?\d{3,4})\b", x):
                    subject = word or subject            # the college's own sociology courses are SOC, the state's common one is SOCI
                    this["courses"].append([course("%s %s" % ("SOC" if subject == "SOCI" and number.isdigit() else subject, number))])
                this.update(rule="choose_courses", minimum=1)
            lists.append(this)
        i += 2 if FIGURE.match(after) else 1
    return out


def palomar_getc(lines):
    """The certificate's entry prints the six areas and their units, and the page of the pattern their courses, under a line for
    each subject. A course two subjects share is printed under both. The laboratory list is the science courses the page marks."""
    at = next(i for i, x in enumerate(lines) if x.startswith("Total : ")) + 1
    entry, pattern = lines[:at], lines[at:]
    told, units = entry.index("Learning Outcome(s):") + 1, {}
    for x, after in zip(entry, entry[1:]):
        if re.match(r"^Area \d", x):
            units[x[5]] = two(after)
    out = {"heading": lines[0], "lists": [], "total": two(entry[-1][8:]), **NO_DEGREE,
           "outcomes": list(itertools.takewhile(lambda x: x != "Program Requirements", entry[told:]))}
    lab = []
    for i, x in enumerate(pattern):
        area, part = re.match(r"^AREA (\d): .*? \u2013 (\d) courses?", x), re.match(r"^\d\.?[ABC]\. [A-Z][A-Za-z ]+[a-z]", x)
        if x.startswith("CSU GRADUATION REQUIREMENT"):   # not a part of the certificate
            break
        if area or part:
            out["lists"].append(a_list(part.group(0) if part else x, "choose_courses", 1 if part else int(area.group(2)), None if part else units[area.group(1)]))
            if x.startswith("5C. "):
                out["lists"][-1]["courses"] = lab
        elif PALOMAR.match(x):
            these, courses = [course(c, pattern[i + 2]) for c in x.split(" / ")], out["lists"][-1]["courses"]
            if {c[0] for c in these} not in [{c[0] for c in y} for y in courses]:
                courses.append(these)
                if out["lists"][-1]["name"].startswith("5") and (pattern[i + 1].endswith(" *") or x.endswith("L")):
                    lab.append(these)
    out["lists"] = [b for b in out["lists"] if b["courses"]]      # an area with parts has no courses of its own
    return out


READERS = {"san_diego_city": san_diego_city, "college_of_alameda": alameda, "palomar": palomar}

if __name__ == "__main__":
    sys.exit(run(ROUND, BATCH, PAGES, READERS, SIZE))
