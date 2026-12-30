#!/usr/bin/env python3
"""The records of the missing-records round s880v, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261230_missing_20.json holds the programs of Chaffey College, Coastline
Community College, Lake Tahoe Community College, Lassen College and Bakersfield College that had no record and that their
2026-27 catalogs print; Berkeley City College prints none of its seven. Their verdicts stand in
kb/reference/programs/catalog_check_round_s880v_2026-12-30.json (tests/catalog_check_round_s880_test.py guards the round
and the batch). tests/fixtures/missing_records_s880v_pages.json holds the lines each record was read from.

This file holds one reader a college (READERS). WHAT GOES RED HERE:
  1. tests/missing_records_common.py, whose run() reads each record's lines again with them
  2. four older records of Grossmont College, mended in place (their batch is hand_filed_20261214_rounds): where a record
     and its page disagree, where a program asks for more than the core and one area of emphasis again, or where the re-read
     line posts anything but them and the six Grossmont records of round s880s that carry the same run

Offline, no network. tests/catalog_check_round_test.py runs this file (tests/every_test_runs_test.py UNRUN).
"""
import contextlib
import copy
import io
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "kb"))
import _program_requirements_college as C  # noqa: E402
import _program_requirements_hand_filed as HF  # noqa: E402
from missing_records_common import COUNT, LIVE, NO_DEGREE, R, S, SPOILS, a_list, differs, ends, read, run  # noqa: E402

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880v_2026-12-30.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880v_pages.json")
BATCH = HF.MISSING_20
SIZE = {"courses": 2038, "outcomes": 70, "careers": 10}       # what the records hold, all together


def course(code, units=None):
    """A course as a row holds it: one figure, two where the page prints a range, none where it prints no units."""
    low, high = ends(units.replace(" ", "")) if units else (None, None)
    return (code, low, None if high == low else high)


def between(lines, first, last):
    """The lines under the first one that begins so, down to the next that begins with the last words."""
    a = next(i for i, x in enumerate(lines) if x.startswith(first)) + 1
    return lines[a:next(i for i, x in enumerate(lines) if i >= a and x.startswith(last))]


def filled(lists):
    """The lists that name a course: a heading with none of its own stands over the lists below it."""
    return [b for b in lists if b["courses"]]


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
def parts(lines):
    """A Chaffey entry, piece by piece: (kind, words, figure, asterisk). A list is a name with 'Units:' under it, and its figure
    beside that or on a line below. A course is three lines: a code, a title with its standing, and its units."""
    i = 0
    while i < len(lines):
        x, below, step = lines[i], (lines + ["", ""])[i + 1:i + 3], 1
        if below[0].startswith("Units:"):
            figure = below[0][6:].replace(" ", "") or (below[1] if re.match(r"^\d+\.\d\d$", below[1]) else "")
            yield "list", x.rstrip(":"), ends(figure) if figure else None, False
            step = 2
        elif re.match(r"^[A-Z]{2,8} (?:C\d{4}|\d{1,3})[A-Z]*$", x):
            yield "course", x, below[1], below[0].endswith("*")
            step = 3
        else:
            yield "word", x, None, False
        i += step


def chaffey(lines):
    out = {"heading": lines[0], "lists": [], "outcomes": [x for x in between(lines, "Upon the successful completion", "Program Requirements") if not x.endswith(" - Requirements")],
           "total": ends(next(x for x in lines if x.startswith("Total : "))[8:].replace(" ", "")), **NO_DEGREE}
    asked = lines[lines.index("Program Requirements") + 1:]
    out["lists"] = transfer_pattern(asked) if "(Cal-GETC)" in lines[0] else award(asked)
    return out


def award(lines):
    """'Choose one group' puts the groups under it beside each other, and the figure of the list above counts one of them too."""
    lists, joined = [], ""
    for kind, x, figure, _ in parts(lines):
        units = re.match(r"^(\w+) units from", x)
        if kind == "course":
            lists[-1]["courses"][-1 if joined == "OR" else len(lists[-1]["courses"]):] = [
                (lists[-1]["courses"][-1] if joined == "OR" else []) + lettered(x, figure)]
        elif x == "Choose one group":
            core = lists[-1]
            core["figure"] = None
        elif x.startswith("Group "):
            lists.append(a_list("%s, %s" % (core["name"], x), figure=figure, group="Choose one group"))
        elif units:
            lists.append(a_list(x, "choose_units", COUNT[units.group(1).lower()], figure))
        elif kind == "list":
            lists.append(a_list(x, figure=figure))
        joined = x
    return filled(lists)


def lettered(code, units):
    """'KINTM 1ABCD', 0.50 - 2.00, is four courses that stand for each other, each half a unit more than the one before it."""
    low, high = ends(units.replace(" ", ""))
    number, letters = re.match(r"^(.*\d)([A-Z]*)$", code).groups()
    if low == high:
        return [(code, low, None)]
    assert low + (len(letters) - 1) / 2 == high
    return [(number + letter, low + n / 2, None) for n, letter in enumerate(letters)]


def transfer_pattern(lines):
    """Six areas, some in parts. The table at the end says how many courses and units each list asks for. An area that prints a
    range over its parts leaves them without a figure. 'Either' and 'Or' print a lecture twice, the second time with its
    laboratory; the laboratory list is those and the courses with an asterisk, whose units stand in the lists above."""
    table = lines.index("Cal-GETC Area Subject Courses/Units Needed")
    asks, lists, laboratory, joined = re.findall(r"(\d) courses? \((\d) units?\)", " ".join(lines[table:-1])), [], [], ""
    for kind, x, figure, asterisk in parts(lines[:table]):
        if kind == "list" and x.startswith("AREA "):
            area, over = re.sub(r" \(Required - .*", "", x), figure
            lists.append(a_list(x, "choose_courses", figure=figure))
        elif kind == "list":
            each = figure is None or not over or over[0] == over[1]
            lists.append(a_list("%s, %s" % (area, x), "choose_courses", figure="as asked" if each else None))
            lists[-1]["courses"] += laboratory if "Laboratory" in x else []
        elif kind == "course" and joined in ("AND", "OR"):
            laboratory.append([course(x, figure)])
        elif kind == "course":
            lists[-1]["courses"] += [] if [course(x, figure)] in lists[-1]["courses"] else [[course(x, figure)]]
            laboratory += [[course(x)]] if asterisk else []
        joined = x
    lists = filled(lists)
    assert len(lists) == len(asks)
    for b, (courses, units) in zip(lists, asks):
        b.update(minimum=int(courses), figure=ends(units) if b["figure"] == "as asked" else b["figure"])
    return lists


def coastline(lines):
    return tabbed_areas(lines) if lines[0].endswith("(Cal-GETC)") else tabbed_award(lines)


def tabbed_award(lines):
    """A row is a code, a title and its units between tabs, or a code alone with its title on the next line. A line that ends in a
    colon says what a list asks for, with its units after a tab, and the line above it is the list's name."""
    top = next(i for i, x in enumerate(lines) if x.startswith("Banner Code: "))
    out = {"heading": lines[top - 1], "lists": [], "total": None, "outcomes": between(lines, "Program Learning Outcomes", "[Tab: "), **NO_DEGREE}
    for i, x in enumerate(lines):
        row, (words, _, figure) = re.match(r"^(or )?([A-Z]{2,4} C\d{3})(?:\t[^\t]+\t(\d))?$", x), x.partition("\t")
        if words.endswith(":"):
            units = re.match(r"^Select (\w+) units from", words)
            out["lists"].append(a_list("%s: %s" % (lines[i - 1], words[:-1]), *(("choose_units", COUNT[units.group(1)], ends(figure)) if units else ())))
        elif row and row.group(1):
            out["lists"][-1]["courses"][-1].append(course(row.group(2)))
        elif row:
            out["lists"][-1]["courses"].append([course(row.group(2), row.group(3))])
        elif words == "Total Units":
            out["total"] = ends(figure)
    return out


def tabbed_areas(lines):
    """The page of the pattern. An area's second line says how many courses and units it asks for; its groups ask for one course each and
    state no figure. A code, a line '& C100L' and a line 'and ...' are a lecture with its laboratory and the units of both. The
    laboratory list is those laboratories and the courses with footnote (1)."""
    total = re.match(r"^Complete at least (\d+) units", next(x for x in lines if x.startswith("Complete at least "))).group(1)
    lists, laboratory, science = [], [], False
    for i, x in enumerate(lines):
        row = re.match(r"^([A-Z]{2,5} C\d{3,4}[A-Z]?)(?:\t([^\t]+)\t(\d))?$", x)
        asks = re.match(r"^(One|Two) courses?, (\d) semester", (lines + [""])[i + 1])
        if re.match(r"^Area \d ", x):
            area, science = x, "Biological" in x
            lists.append(a_list(x, "choose_courses", COUNT[asks.group(1).lower()], ends(asks.group(2))) if asks else a_list(x))
        elif re.match(r"^Group \d[ABC] - ", x):
            lists.append(a_list("%s, %s" % (area, x), "choose_courses", 1))
            lists[-1]["courses"] += laboratory if "Laboratory" in x else []
        elif row and row.group(3):
            lists[-1]["courses"].append([course(row.group(1), row.group(3))])
            laboratory += [[course(row.group(1))]] if science and "(1)" in row.group(2) else []
        elif row:
            laboratory.append([course(row.group(1).split()[0] + " " + re.match(r"^& (\S+)", lines[i + 1]).group(1))])
            if row.group(1) not in [c[0][0] for c in lists[-1]["courses"]]:
                lists[-1]["courses"].append([course(row.group(1))])      # printed with its laboratory alone
    for b in filled(lists):
        b.update(dict(rule="all", minimum=None) if len(b["courses"]) == 1 else {})
    return {"heading": lines[0], "lists": filled(lists), "total": ends(total), "outcomes": [], **NO_DEGREE}


def lake_tahoe(lines):
    return general_education(lines) if "General Education Patterns" in lines[:3] else quarter_units(lines)


def quarter_units(lines):
    """A program's page. A list is a name with '(Total 8)' after it, and the first such line is the program's own. A discipline that asks
    for one course at least is a part of the list above it. A degree's page prints the degree's 90 units over the 27 of its area."""
    top, asked = lines.index("Units:"), lines.index("Program Requirements")
    printed, degree = ends(lines[top + 1].split(" ")[0]), lines[top - 1] == "A.A. Degree"
    out = {"heading": lines[top - 2], "lists": [], "total": None, "outcomes": [re.sub(r"^\d\. ", "", x) for x in between(lines, "Program Learning Outcomes", "Program Requirements")], **NO_DEGREE}
    for i, x in enumerate(lines[asked:], asked):
        part, row = re.match(r"^(.+) \(Total ([\d -]+)\)$", x), re.match(r"^([A-Z]{3}\d{3}[A-Z]?) - .+ (\d+(?:\.\d+)?)$", x)
        if row:
            out["lists"][-1]["courses"].append([course(*row.groups())])
        elif part and not out["total"]:
            out["total"] = ends(part.group(2))
            out["lists"].append(a_list("%s: %s" % (part.group(1), lines[i + 1])))
        elif part and "minimum 1 course" in part.group(1):
            above = out["lists"][-1]
            above["name"] += (", " if above["courses"] else ": ") + part.group(1)
        elif part:
            figure = ends(part.group(2))
            asks = {"All": ("all", None), "One": ("choose_courses", 1)}.get(x.split(" ")[0], ("choose_units", int(figure[0])))
            out["lists"].append(a_list(part.group(1), *asks, figure))
    assert degree or printed == out["total"]
    return dict(out, lists=filled(out["lists"]), degree=printed if degree else None)


def general_education(lines):
    """The page of the pattern. An area's own line says how many courses and units it asks for, and each of its parts asks for that. A
    course is a code with its title below; OR stands between its two numbers, AND between a lecture and its laboratory."""
    out, joined = {"heading": lines[3], "lists": [], "total": None, "outcomes": [], **NO_DEGREE}, ""
    for x in lines:
        asks = re.match(r"^(?:(?:At least )?(\d) courses?, m|M)inimum (\d) units", x)
        if x.startswith("AREA "):
            area = x
            out["lists"].append(a_list(x))
        elif asks:
            count, figure = int(asks.group(1) or 1), ends(asks.group(2))
            out["lists"][-1].update(rule="choose_courses", minimum=count, figure=figure)
        elif re.match(r"^[ABC]\. ", x):
            out["lists"].append(a_list("%s, %s" % (area, x), "choose_courses", count, figure))
        elif re.match(r"^[A-Z]{3,4} ?(?:C\d{4}|\d{3}[A-Z]?)$", x):
            rows = out["lists"][-1]["courses"]
            rows[-1].append(course(x)) if joined == "OR" else rows.append([course(x)])
        joined = x
    out["lists"] = filled(out["lists"])
    for b in out["lists"]:
        b.update(dict(rule="all", minimum=None) if len(b["courses"]) == 1 else {})
    return out


def lassen(lines):
    """A page of the PDF. The program counts hours: a row is a code, a title and the hours of the course. Its list has no name."""
    name, hours = next(m.groups() for m in (re.match(r"^Total Hours for the (.+): (\d+) Hours$", x) for x in lines) if m)
    rows = [re.match(r"^(BS \d{3}) .+ (\d+)$", x) for x in between(lines, "Course No Course Title Hours", "Program Student Learning Outcome")]
    return {"heading": name, "lists": [dict(a_list("Courses"), courses=[[course(*m.groups())] for m in rows])], "total": ends(hours),
            "outcomes": lines[next(i for i, x in enumerate(lines) if x.startswith("Upon completion of the")) + 1:], **NO_DEGREE}


def bakersfield(lines):
    """A program's page, with its total and its outcomes. The sheet metal degree names no course: each part is a name with a range of units
    under it. The other three send the reader to the page of a pattern, whose lines follow."""
    asked = lines.index("Program Requirements")
    out = {"heading": lines[0], "total": ends(re.search(r"\(Total ([\d -]+)\)$", lines[asked + 1]).group(1)),
           "outcomes": [re.sub(r"^\d\. ?", "", x) for x in lines[lines.index("Program Learning Outcomes") + 1:asked]], **NO_DEGREE}
    if lines[0].startswith("Sheet Metal"):
        named = [(lines[i - 1].split(" In addition, ")[0], ends(x)) for i, x in enumerate(lines) if re.match(r"^\d+ - \d+$", x)]
        return dict(out, lists=[a_list(name, "choose_units", int(figure[0]) or None, figure) for name, figure in named])
    return dict(out, lists=subjects(lines[asked:], [ends(n) for n in re.findall(r"\nArea \d[ABC]? .*?\(Total (\d)\)", "\n".join(lines[asked:]))]))


def subjects(lines, totals):
    """The lists of a pattern. A line is a subject and its numbers, 'CHEM B1A*, B1B*': brackets name the same course under another subject, and
    an asterisk marks a laboratory. The line under an area says what it asks for. Nine units from two groups are a course from
    each and one more from either. A language asks for competence and adds no units. The Cal-GETC page's figures are the ones
    its program's own page prints for each list in turn (totals)."""
    first, last = (next(i for i, x in enumerate(lines) if re.match(words, x)) for words in (r"^(?:AREA|Area) [1A]: ", r"^CSU U\.S\. History"))
    areas = []
    for i, x in enumerate(lines[first:last], first):
        row = re.match(r"^([A-Z]{3,4}) ([BC]\d.*)$", x)
        if re.match(r"^(?:AREA|Area) \w\w?: ", x):
            areas.append((x, lines[i + 1], [[None, []]]))
        elif re.match(r"^(?:Group \w+: |[ABC]\.\d\. )", x):
            areas[-1][2].append([x, []])
        elif row:
            areas[-1][2][-1][1] += [("%s %s" % (row.group(1), n), "*" in marks) for n, marks in re.findall(r"([BC]\d+[A-Z]*)([*^~#+]*)", re.sub(r"\([^)]*\)", "", row.group(2)))]
    lists = []
    for area, said, groups in areas:
        units, courses = re.match(r"^Take (\d)", said), re.match(r"^(One|Two) courses?", said)
        groups = [g for g in groups if g[1]]
        if "Language Other than English" in area:
            continue
        for name, rows in groups:
            if "Laboratory" in (name or ""):
                rows += [r for g in groups if g[0] != name for r in g[1] if r[1]]
            this = (a_list("%s, %s" % (area, name), "choose_courses", 1, ends("3") if name.endswith("(3 units)") else None) if name
                    else a_list(area, "choose_units", int(units.group(1)), ends(units.group(1))) if units else a_list(area, "choose_courses", COUNT[courses.group(1).lower()]))
            lists.append(dict(this, courses=[[course(c)] for c in dict.fromkeys(r[0] for r in rows)]))
        if units and units.group(1) == "9" and len(groups) == 2:
            both = dict.fromkeys(r[0] for g in groups for r in g[1])
            lists.append(dict(a_list("%s, one more course from either %s" % (area, "group" if "Group" in groups[0][0] else "subarea"), "choose_courses", 1), courses=[[course(c)] for c in both]))
    for b, figure in zip(lists, totals):
        b.update(figure=figure, **(dict(rule="all", minimum=None) if len(b["courses"]) == 1 else {}))
    assert len(totals) in (0, len(lists))
    return lists


READERS = {"chaffey": chaffey, "coastline_community": coastline, "lake_tahoe_community": lake_tahoe, "lassen": lassen, "bakersfield": bakersfield}


# ── the four Grossmont records mended in place ──
def grossmont(title):
    """The page the four programs share: a core, then three areas of emphasis, each a table with its total. A student takes the core and
    one area. A program whose title names an area has that one; Noninvasive names none, so its two others stand beside each other."""
    def reader(lines):
        tables = []
        for i, x in enumerate(lines):
            row = re.match(r"^(CVTE-\d{3})\t[^\t]+\t(\d)$", x)
            if x == "Core Curriculum" or x.endswith(" Area of Emphasis"):
                tables.append(a_list(x))
            elif row:
                tables[-1]["courses"].append([course(*row.groups())])
            elif x.startswith("Total Units\t"):
                tables[-1]["figure"] = ends(x.split("\t")[1])
        core, *areas = tables
        mine = [a for a in areas if a["name"].startswith(title.split(": ")[1])]
        return {"heading": lines[0], "lists": [core] + (mine or [dict(a, group="Area of emphasis") for a in areas if not a["name"].startswith("Invasive")]),
                "total": None, "outcomes": between(lines, "Upon successful completion", "Associate Degree Major Requirements"), **NO_DEGREE}
    return reader


def verdict(ok, words):
    print(("ok    " if ok else "FAIL  ") + words)
    return 0 if ok else 1


def mended():
    college, page = "Grossmont College", read(PAGES)["mended"]
    man = read(os.path.join("kb", "program_requirements_college", "hand_filed_20261214_rounds.json"))
    ours = {cn: read(os.path.join("kb", "program_requirements_college", "grossmont", "records", "%s.json" % cn)) for cn in page["programs"]}
    wrong = {cn: differs(d, page, grossmont(d["title"])) for cn, d in ours.items()}
    bad = verdict(set(ours) == {"05011", "21389", "21390", "43515"} and not any(wrong.values()), "the four Grossmont records read as their page does, list by list: %r" % {k: v[:3] for k, v in wrong.items() if v})
    missed = []
    for cn, d in ours.items():
        for what, change in SPOILS.items():
            copy_ = copy.deepcopy(d)
            try:
                change(copy_["record"])
            except IndexError:                                 # nothing of the kind in this record
                continue
            missed += [] if copy_["record"] == d["record"] or differs(copy_, page, grossmont(d["title"])) else [(cn, what)]
    bad = max(bad, verdict(not missed, "red on each of the changes to them: %r" % missed))
    sums = {cn: d["score"]["arithmetic"]["computed"] for cn, d in ours.items()}
    again = {cn: S.score(d["record"], LIVE.closed_list(college, cn), "\n".join(page["lines"]), d["award"], R.prefix_aliases(college, year="2026-2027"), R.packed_codes(college)) for cn, d in ours.items()}
    bad = max(bad, verdict(set(map(tuple, sums.values())) == {(47.0, 47.0)} and all(json.loads(json.dumps(again[cn])) == d["score"] for cn, d in ours.items()),
                           "each asks for the core and one area, 47 units, and scores as it was filed: %r" % sums))
    note = [x for x in man["changed_since"] if x["run"] == "20261230" and set(x["records"]) == set(ours)]
    bad = max(bad, verdict(len(note) == 1 and all(d["extracted_run"] == "20261230" and len(d["hand_filed"]["filed_changes"]) == 1 for d in ours.values()),
                           "their batch's manifest names the four, and each record says in a line of its own what changed"))
    rows, receipt = [], C.reread_receipt_path(college, "999996")
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            C.reread(college, "999996", post=lambda body: rows.extend(body["p_rows"]) or {}, extracted_run="20261230")
    finally:
        if os.path.exists(receipt):
            os.remove(receipt)
    beside = {r["control_number"] for r in read(HF.manifest_path(HF.MISSING_17))["colleges"]["grossmont"]["records"]}
    posted = {r["control_number"]: (r["checks"].get("hand_filed") or {}).get("confidence") for r in rows}
    return max(bad, verdict(set(posted) == set(ours) | beside and {cn: posted[cn] for cn in ours} == {"05011": 70, "21389": 60, "21390": 50, "43515": 70},
                            "the re-read line posts the four, each with its confidence, and round s880s's six, which the live table already holds from that run: %r" % posted))


if __name__ == "__main__":
    sys.exit(max(run(ROUND, BATCH, PAGES, READERS, SIZE), mended()))
