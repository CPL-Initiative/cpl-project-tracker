#!/usr/bin/env python3
"""The records of the missing-records round s880s, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261230_missing_17.json holds the programs of Copper Mountain College,
Grossmont College, Mendocino College, Solano Community College and Yuba College that had no record and that their 2026-27
catalogs print. Their verdicts stand in kb/reference/programs/catalog_check_round_s880s_2026-12-30.json
(tests/catalog_check_round_s880_test.py guards the round and the batch). tests/fixtures/missing_records_s880s_pages.json
holds the lines each record was read from.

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

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880s_2026-12-30.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880s_pages.json")
BATCH = HF.MISSING_17
SIZE = {"courses": 1553, "outcomes": 131, "careers": 231}      # what the records hold, all together
DOTS = r" ?\.[. ]*"                                            # the dots that lead to a figure: ' ........ 3', '..3', ' . 3'
FIGURE = r"\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?"


def course(code, units=None):
    """A course as a row holds it: one figure, two where the page prints a range, none where it prints no units."""
    low, high = ends(units) if units else (None, None)
    return (code, low, None if low == high else high)


def put(this, c, beside):
    """A course in its list: beside the one above it, or in a place of its own."""
    if beside:
        this["courses"][-1].append(c)
    else:
        this["courses"].append([c])


def numbered(lines):
    """Outcomes with their numbers off, each joined over its lines. A hyphen at a line's end is the word's own ('school-age')."""
    out = []
    for x in lines:
        n = re.match(r"^\d+\. ?(.*)$", x)
        if n:
            out.append(n.group(1))
        else:
            out[-1] += ("" if out[-1].endswith("-") else " ") + x
    return out


def after(lines, first, stop):
    """The lines under the first one that begins so, down to the first that stop says ends them."""
    at = next(i for i, x in enumerate(lines) if x.startswith(first))
    return list(itertools.takewhile(lambda x: not stop(x), lines[at + 1:]))


def total_of(lines, words):
    """The figure at the end of the first line that begins with the words."""
    return ends(re.search(r"(%s)$" % FIGURE, next(x for x in lines if x.startswith(words))).group(1))


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
def copper_mountain(lines):
    """A transfer degree is one page, its name in the page's last two lines. The adult school's two programs print a code and a
    title, and the units and hours stand in each course's description: a code, a title, '0 Units', 'Total Lab Hours: 72'."""
    return adult_school(lines) if "0 Units" in lines else transfer_degree(lines)


def transfer_degree(lines):
    out = {"heading": " ".join(lines[-2:]), "lists": [a_list("Required Courses", figure=total_of(lines, "Required Courses .."))],
           "outcomes": numbered(after(lines, "Upon successful completion", str.isupper)), **NO_DEGREE}
    beside = False
    for x in after(lines, "Required Courses:", lambda x: x.startswith("Required Courses ..")):
        row = re.match(r"^([A-Z]{4} C?\d{3,4}) .*?%s(\d)$" % DOTS, x)
        name = re.match(r"^(List [AB] - Select (\d) courses?):%s(%s)$" % (DOTS, FIGURE), x)
        if row:
            put(out["lists"][-1], course(*row.groups()), beside)
        elif name:
            out["lists"].append(a_list(name.group(1), "choose_courses", int(name.group(2)), ends(name.group(3))))
        else:                                                  # codes in a sentence: a comma parts two courses, 'or' joins two
            these = [[course(c) for c in re.findall(r"[A-Z]{2,4} C?\d{3,4}", y)] for y in x.split(", ")]
            out["lists"][-1]["courses"] += [y for y in these if y]
        beside = x == "or"
    parts = [total_of(lines, "Required Courses .."), total_of(lines, "Restricted Electives")]
    return dict(out, total=tuple(map(sum, zip(*parts))), degree=total_of(lines, "MINIMUM TRANSFERABLE UNITS"),
                **{"general education": total_of(lines, "Cal-GETC General Education Requirements")})


def adult_school(lines):
    about = {}                                                 # {code: its units and its hours}, from the first description of each
    for i, x in enumerate(lines):
        if re.match(r"^AE \d{3}[A-Z]?$", x):
            units = next(k for k in range(i, i + 5) if lines[k].endswith(" Units"))
            about.setdefault(x, (lines[units].split(" ")[0], lines[units + 1].split(": ")[1]))
    first = next(i for i, x in enumerate(lines) if x in about)
    table = [i for i, x in enumerate(lines[:first]) if x.startswith("Dept./No. Title ")]
    credits = re.search(r"a total of (\d+) high school credits", " ".join(lines))
    this = a_list(lines[table[0]][len("Dept./No. Title "):], "choose_units", int(credits.group(1)), ends(credits.group(1))) if table else a_list(lines[0])
    for x in lines[table[0] if table else 0:first]:
        row = re.match(r"^(AE \d{3})(?:([A-Z]) & ([A-Z]))? \D", x)
        for part in (row.group(2, 3) if row.group(2) else [""]) if row else []:
            this["courses"].append([course(row.group(1) + part, about[row.group(1) + part][0 if table else 1])])
    said = numbered(after(lines, "Upon successful completion", lambda x: x == "GED Preparation")) if table else []
    return {"heading": lines[lines.index("Program Learning Outcomes") - 1] if table else lines[0], "lists": [this],
            "total": ends(credits.group(1)) if table else None, "outcomes": said, **NO_DEGREE}


def grossmont(lines):
    """A web page. A table opens with 'Course List' and 'Code, Title, Units', and its cells stand a tab apart. A row is a code, a
    title and its units, or a code alone with its title on the next line. A line with a figure asks for so many courses or
    units; one without names a list. A table with no course in it is advice."""
    tables, i = [], 0
    while i < len(lines):
        x = lines[i]
        row = re.match(r"^(or )?([A-Z]{2,4}-C?\d{3,4}[A-Z]?)(?:\t.*?)?(?:\t(%s))?$" % FIGURE, x)
        if x == "Course List":
            over = next(y for y in reversed(lines[:i]) if not y.endswith(".") and not y.startswith("Note: "))
            tables.append({"over": over, "asks": lines[i - 1], "lists": [], "figures": {}})
            i += 1
        elif row and tables:
            tables[-1]["lists"] = tables[-1]["lists"] or [a_list(tables[-1]["over"])]
            put(tables[-1]["lists"][-1], course(*row.group(2, 3)), row.group(1))
            i += 0 if "\t" in x else 1                         # the title has a line of its own
        elif tables and re.match(r"^[^\t]+\t%s$" % FIGURE, x):
            words, figure = x.split("\t")
            count = re.match(r"^Select (\w+) (?:\(\d+\) additional (units)|of the following)", words)
            if count:
                tables[-1]["lists"].append(a_list(words, "choose_units" if count.group(2) else "choose_courses", COUNT[count.group(1)], ends(figure)))
            else:
                tables[-1]["figures"][words] = ends(figure)
        elif tables and (x == "Core Curriculum" or re.match(r"^\d[A-C]\. ", x)):
            tables[-1]["lists"].append(a_list(re.sub(r" \d$", "", x)))
        i += 1
    tables = [t for t in tables if any(b["courses"] for b in t["lists"])]
    said = after(lines, "Upon successful completion", lambda x: x.startswith(("Associate Degree Major", "Note: ")))
    out = {"heading": lines[0], "lists": [b for t in tables for b in t["lists"]], "total": None, "outcomes": said, **NO_DEGREE}
    if "Total Units" not in tables[-1]["figures"]:             # the general education pattern: what an area asks for stands over its table
        for t in tables:
            asks = re.match(r"^(One|Two|Three) courses? \((?:a minimum of )?(\w+) semester", t["asks"])
            for b in t["lists"]:
                b.update(rule="choose_courses", minimum=COUNT[asks.group(1).lower()] if len(t["lists"]) == 1 else 1,
                         figure=(float(COUNT[asks.group(2)]),) * 2 if len(t["lists"]) == 1 else None)
        return dict(out, total=total_of(lines, "Total Units: "))
    sums = [t["figures"]["Total Units"] for t in tables]
    for t, figure in zip(tables, sums):                        # a table with one list gives it the table's total
        if len(t["lists"]) == 1:
            t["lists"][0]["figure"] = figure
    return dict(out, heading=tables[-1]["over"], total=sums[-1] if "Plus Core" in tables[-1]["figures"] else tuple(map(sum, zip(*sums))))


def mendocino(lines):
    """One PDF. A list is a sentence over a table: 'Required Courses', or 'Plus 9 additional units selected from the following'. An
    option's or an emphasis's name stands over its sentence, or under it."""
    out = {"heading": " ".join(lines[:2] if lines[1].startswith("(") else lines[:1]), "lists": [], **NO_DEGREE}
    out["outcomes"] = numbered(after(lines, "Program Level Student Learning Outcomes:", lambda x: x.startswith("Career Opportunities in ")))
    asked, own = None, None
    for x in lines:
        row = re.match(r"^(or )?([A-Z]{3,4} C?\d{2,4}[A-Z]?)\*{0,2} .*? (\d+(?:\.\d+)?(?: [-\u2013] \d+)?)$", x)
        units = re.match(r"^(?:Plus )?(\d+) (?:additional )?units .*selected from ", x)
        if row and out["lists"]:
            put(out["lists"][-1], course(row.group(2), re.sub(r" [-\u2013] ", "-", row.group(3))), row.group(1))
        elif units:
            name = ("%s: %s" % (own, x) if own else x) + (")" if x.count("(") > x.count(")") else "")
            asked, own = a_list(name, "choose_units", int(units.group(1)), ends(units.group(1))), None
            out["lists"].append(asked)
        elif re.match(r"^Required Courses( \u2013 Major)?$", x):
            out["lists"].append(a_list(x))
        elif re.match(r"^[A-Z][A-Za-z]+ (OPTION|EMPHASIS\*|Option:)$", x):
            if out["lists"][-1]["courses"]:
                own = x.rstrip("*:")
            else:
                asked["name"] = x
    sums = [(x, ends(re.sub(r" \u2013 ", "-", m.group(1)))) for x in lines for m in [re.match(r"^Total .*? (\d+(?: \u2013 \d+)?)$", x)] if m]
    out["total"] = sums[0][1]
    out["degree"] = next((f for x, f in sums if x.startswith("Total Degree Units")), None)
    out["general education"] = next((f for x, f in sums[1:] if x.startswith("Total units required for Certificate")), None)
    if asked:                                                  # the last list may come to what the total leaves it: one of its courses has more units
        most = sum(b["figure"][1] if b["figure"] else sum(c[0][2] or c[0][1] for c in b["courses"]) for b in out["lists"] if b is not asked)
        asked["figure"] = (asked["figure"][0], out["total"][1] - most)
    return out


def codes(text):
    """'ASTR C1001, 020, 030' as three courses. An older code in parentheses, a laboratory's '(L)' and a mark are left out. A number that
    follows another with no comma between them belongs to the subject the line above broke off with a comma: two columns in one line."""
    groups, last = [], 0
    text = re.sub(r"\([^()]*\)", "", re.sub(r" Activity\*:?", "", text).replace("Dance ", "DANC "))
    for m in re.finditer(r"\b([A-Z]{2,4})[*+]? +(?=C?\d{3})|(?<![\d-])(C\d{4}[A-Z]?|\d{3}[A-Z]?)\b(?!-)", text):
        if m.group(1):
            this = (m.group(1), [])
            groups.append(this)
        else:
            this = groups[-2] if this[1] and "," not in text[last:m.start()] else this
            this[1].append(m.group(2))
        last = m.end()
    return ["%s %s" % (subject, n) for subject, numbers in groups for n in numbers]


def solano_community(lines):
    """One PDF. The program's name and awards stand over 'Program Description'. A list is a name with 'Units' or 'Hours' at the end of
    its line; where a page has areas, each rule names the areas it draws on, and an area prints a subject and its numbers."""
    out = {"heading": " ".join(itertools.takewhile(lambda x: x != "Program Description", lines)), "lists": [], "outcomes": [], **NO_DEGREE}
    least = re.search(r"electives as needed to complete a minimum of (\d+) units", " ".join(lines))
    out["degree"] = ends(least.group(1)) if least else None
    if "Program Outcomes" in lines:
        said = after(lines, "Program Outcomes", lambda x: re.match(r"^(REQUIRED .*COURSES|WELLNESS$)", x))
        out["outcomes"] = numbered(itertools.dropwhile(lambda x: not x.startswith("1. "), said))
    out["total"] = total_of(lines, "Total Units" if "Cal-GETC 2026-2027" in lines else "Required Major Total ")
    if "Cal-GETC 2026-2027" in lines:
        out["lists"] = cal_getc(lines)
    elif "Electives" in lines or "Science" in lines:
        out["lists"] = by_area(lines)
    else:
        out["lists"] = solano_lists(lines)
        if len(out["lists"]) == 1:                             # the page's one list has the total for its own figure
            out["lists"][0]["figure"] = out["total"]
    return out


def solano_lists(lines):
    lists, figures, held, beside, option = [], {}, "", False, None
    for x in lines[next(i for i, x in enumerate(lines) if x.startswith("REQUIRED ")):]:
        held = (held + " " + x).strip()
        row = re.match(r"^([A-Z]{3,4} C?\d{3,4}) .*?%s(%s)$" % (DOTS, FIGURE), held)
        name = re.match(r"^([A-Z][^.]*?(?:COURSES|\(select (\w+) courses?\)))%s(?:Units|Hours)$" % DOTS, held)
        part = re.match(r"^\w+ courses? from ([^.]*?)%s(%s)$" % (DOTS, FIGURE), held)
        if row:
            put(lists[-1], course(*row.groups()), beside)
        elif name:
            lists.append(a_list(name.group(1), "choose_courses" if name.group(2) else "all", COUNT[name.group(2)] if name.group(2) else None))
        elif part:                                             # 'Two courses from Specialty Courses .... 4-5': the figure of a list further down
            figures[part.group(1)] = ends(part.group(2))
        elif re.match(r"^OPTION \d$", held):
            option = held.capitalize()
            lists.append(a_list(option, group="Option"))
        elif held == "One course from List A":
            lists.append(a_list("%s: %s" % (option, held), "choose_courses", 1, group="Option"))
        elif re.match(r"^[A-Z]{3,4} \d{3} ", held):            # a row that goes on in the next line
            continue
        beside, held = held == "or", ""
    for b in lists:
        b["figure"] = next((f for w, f in figures.items() if b["name"].startswith(w)), None)
    return lists


def by_area(lines):
    """The areas first, {name: (the rows it requires, the codes under it)}; then each rule, with the courses of the areas it names."""
    areas, name, part = {}, None, None
    for x in lines[next(i for i, x in enumerate(lines) if x.startswith("Required Major Total ") or x == "WELLNESS"):]:
        row = re.match(r"^([A-Z]{3,4} \d{3}[A-Z]?) .*?%s(\d)$" % DOTS, x)
        if x in ("Science", "Quantitative Reasoning", "WELLNESS", "SELF DEVELOPMENT"):
            name, part = x.lower(), "electives"
            areas[name] = {"required": [], "electives": []}
        elif x.startswith(("Required (select", "Electives")):
            part = x.split(" ")[0].lower()
        elif x.startswith(("Note: ", "REQUIRED COURSES")):
            name = None
        elif row and part == "required":
            areas[name][part].append(course(*row.groups()))
        elif name:
            areas[name][part].append(x)
    held, lists = "", []
    for x in lines[next(i for i, x in enumerate(lines) if x.startswith("REQUIRED COURSES")) + 1:]:
        held = (held + " " + x).strip()
        rule = re.match(r"^((?:Minimum )?(\d+) units (?:from|of any) .*?)(?:%s\d)?$" % DOTS, held)
        if x.startswith(("*", "Required Major Total ")):
            break
        if held.endswith("and/or"):                            # the rule goes on in the next line
            continue
        these = []
        for area, has in areas.items():
            if area in rule.group(1).lower():
                more = [] if rule.group(1).endswith(" Required") else [course(c) for c in codes(" ".join(has["electives"]))]
                these += [c for c in has["required"] + more if c not in these]
        lists.append(dict(a_list(rule.group(1), "choose_units", int(rule.group(2)), ends(rule.group(2))), courses=[[c] for c in these]))
        held = ""
    return lists


def cal_getc(lines):
    """The certificate's page prints each area with its units; the pattern after it prints each area's courses and how many it asks for."""
    courses, asks, at = {}, {}, None
    for x in after(lines, "CCal--GGETCC iiss not", lambda x: x.startswith("CSU Graduation Requirement")):
        whole, part = re.match(r"^AREA (\d) ", x), re.match(r"^(\d[A-C])(?: [A-Z]|$)", x)
        many = re.match(r"^x Complete (\d) courses? ", x)
        if whole or part:
            at = (whole or part).group(1)
            courses[at] = []
        if many:
            asks[at] = int(many.group(1))
        elif not whole:
            courses[at].append(x)
    lists, held = [], ""
    for x in lines[next(i for i, x in enumerate(lines) if x.startswith("Area 1A ")):lines.index("Cal-GETC 2026-2027") - 1]:
        held = (held + " " + x).strip()
        area = re.match(r"^(Area (\d[A-C]?) .*?)%s(%s)$" % (DOTS, FIGURE), held)
        if area:
            lists.append(dict(a_list(area.group(1), "choose_courses", asks.get(area.group(2), 1), ends(area.group(3))),
                              courses=[[course(c)] for c in codes("\n".join(courses[area.group(2)]))]))
            held = ""
    return lists


def yuba(lines):
    """One PDF. The name and the award stand in capitals over the text. A list is a sentence, or a name with a figure; a row whose title
    ends in OR shares its place with the next row."""
    out = {"heading": " ".join(itertools.takewhile(lambda x: x.replace("Cal-GETC", "").isupper() and not x.startswith(("*", "REQUIRED ")), lines)),
           "lists": [], "total": total_of(lines, "TOTAL UNITS REQUIRED FOR "), "outcomes": [], **NO_DEGREE}
    if any(x.startswith("Students who complete this program should") for x in lines):
        out["outcomes"] = numbered(after(lines, "Students who complete this program should", lambda x: x.startswith("REQUIRED COURSES")))
    general = re.search(r"must complete a minimum of (\d+) units of General Education", " ".join(lines))
    out["general education"] = ends(general.group(1)) if general else None
    lists, held, beside, over = [a_list("REQUIRED COURSES")], "", False, ""
    for x in after(lines, "REQUIRED COURSES", lambda x: x.startswith("TOTAL UNITS REQUIRED")):
        held = (held + " " + x).strip()
        row = re.match(r"^([A-Z]{2,5} C?\d{1,4}[A-Z]?) (.*?)%s(%s)$" % (DOTS, FIGURE), held)
        place = re.match(r"^((?:AREA \d[A-C]?: |Any ).*?)%s(%s)$" % (DOTS, FIGURE), held)
        sentence = re.match(r"^((?:Group \d: |List A: )?(?:Plus|Complete|Required Courses)\b.*?)(?: \(example.*)?[:.]?$", held)
        if row:
            put(lists[-1], course(row.group(1), row.group(3)), beside)
            beside = row.group(2).endswith(" OR")
        elif place:
            lists.append(a_list(place.group(1), "choose_courses", 1, ends(place.group(2))))
        elif re.match(r"^List B: .* Group 2$", held):          # one course from each of its two groups
            over = "List B, "
        elif sentence and re.search(r"([:.]|\(\d+ units\))$", held):
            words = sentence.group(1)
            units, count = re.search(r"\b(\d+) units", words), re.search(r"\bComplete (one|two) courses?\b", words)
            this = a_list((over if words.startswith("Group") else "") + words, figure=ends(units.group(1)) if units else None)
            if count:
                this.update(rule="choose_courses", minimum=COUNT[count.group(1)])
            elif not words.startswith("Required Courses"):
                this.update(rule="choose_units", minimum=int(units.group(1)))
            lists.append(this)
        elif not re.search(r"\(\d+ [Uu]nits\)$", held):        # a row or a sentence that goes on in the next line; an area's own heading ends so
            continue
        held = ""
    out["lists"] = [b for b in lists if b["courses"] or b["rule"] == "choose_courses"]      # 'REQUIRED COURSES' over a sentence is no list
    if len(out["lists"]) == 1:                                 # the program's one list has the total for its own figure
        out["lists"][0]["figure"] = out["total"]
    return out


READERS = {"copper_mountain": copper_mountain, "grossmont": grossmont, "mendocino": mendocino, "solano_community": solano_community, "yuba": yuba}

if __name__ == "__main__":
    sys.exit(run(ROUND, BATCH, PAGES, READERS, SIZE))
