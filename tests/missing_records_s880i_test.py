#!/usr/bin/env python3
"""The records of the missing-records round s880i, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261229_missing_9.json holds the programs of College of Marin, Rio Hondo
College and Contra Costa College that had no record and that their 2026-27 catalogs print. Their verdicts stand in
kb/reference/programs/catalog_check_round_s880i_2026-12-29.json (tests/catalog_check_round_s880_test.py guards the round
and the batch). tests/fixtures/missing_records_s880i_pages.json holds the lines each record was read from.

This file holds one reader a college (READERS). WHAT GOES RED HERE: tests/missing_records_common.py, whose run() reads
each record's lines again with them.

Offline, no network. tests/catalog_check_round_test.py runs this file (tests/every_test_runs_test.py UNRUN).
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "kb"))
import _program_requirements_hand_filed as HF  # noqa: E402
from missing_records_common import COUNT, NO_DEGREE, a_list, ends, run  # noqa: E402

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880i_2026-12-29.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880i_pages.json")
BATCH = HF.MISSING_9
SIZE = {"courses": 803, "outcomes": 133, "careers": 7}      # what the records hold, all together
FIGURE = re.compile(r"\((?:Total|Minimum of|minimum of) (\d+) [Uu]nits\)")


def bare(codes):
    """A row whose courses print no units."""
    return [(c, None, None) for c in codes]


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
def college_of_marin(lines):
    """Three pages: the Cal-GETC course list, a degree whose courses stand under numbered lists with their units, and a
    degree that names its courses by number, a discipline a line."""
    if any("Cal-GETC Program" in x for x in lines):
        return college_of_marin_getc(lines)
    at = lines.index("Program Learning Outcomes") + 1
    if lines[1].startswith("ASSOCIATE OF SCIENCE DEGREE: "):
        course = [x.split(" - ")[0] for x in lines[at:] if re.match(r"^[A-Z]{4} \d{3}[A-Z]* - ", x)]
        ask = next(x for x in lines if x.startswith("Students must successfully complete "))
        out = {"heading": lines[1], "lists": [], "total": ends(re.search(r"A minimum of (\d+) units", " ".join(lines)).group(1)),
               "outcomes": [x for x in lines[at:] if x.split(" - ")[0] not in course], **NO_DEGREE}
        out["general education"] = tuple(float(FIGURE.search(x).group(1)) for x in lines if x.startswith("• ") and FIGURE.search(x))
        units = ends(re.search(r"complete (\d+) units", ask).group(1))
        out["lists"] = [a_list(ask.rstrip(":"), "choose_units", units[0], units)]
        for x in lines[lines.index(ask) + 1:lines.index(ask) + 7]:      # 'Biology 111AB, 112ABC': the subject's own lines name each course whole
            numbers = re.sub(r"[^\d,A-Z]", "", x[re.search(r"\d", x).start():]).split(",")
            mine = [c for c in course if any(c[5:] == n or (c[5:-1] == n[:3] and c[-1] in n[3:] and n not in {y[5:] for y in course}) for n in numbers)
                    and c.startswith({"Bio": "BIOL", "Che": "CHEM", "Com": "COMP", "Eng": "ENGG", "Mat": "MATH", "Phy": "PHYS"}[x[:3]])]
            out["lists"][0]["courses"] += [bare([c]) for c in mine]
        return out
    out = {"heading": lines[0], "lists": [], "total": None, "outcomes": lines[at:], **NO_DEGREE}
    for x in lines[:at]:
        figure, row = FIGURE.search(x), re.match(r"^([A-Z]{4}\d{3}[A-Z]?) - .* (\d+)$", x)
        if x.startswith("Major Requirements "):
            out["total"] = ends(figure.group(1))
        elif figure:
            name = x[:figure.start()].rstrip(": ")
            one = name.endswith("Complete one of the following")
            out["lists"].append(a_list(name, "choose_courses" if one else "all", 1 if one else None, ends(figure.group(1))))
        elif row:
            entry, rows = (row.group(1), float(row.group(2)), None), out["lists"][-1]["courses"]
            if "/" in out["lists"][-1]["name"] and rows:      # 'AUTO/ACRT 100': one course under two subjects
                rows[0].append(entry)
            else:
                rows.append([entry])
    return out


def college_of_marin_getc(lines):
    """The course list's boxes, printed out of order: a box's label and its courses run over several lines, and the boxes of
    Areas 2 and 4 print no label of their own."""
    boxes, area, now = {}, {}, None      # {'1A': [name, courses]}, {'2': (name, figure)}
    for x in lines:
        head = re.match(r"^(Area (\d) [-‐] [A-Z ]+?) (\d) units required", x)
        if head:
            area[head.group(2)] = (head.group(1), ends(head.group(3)))
        x = x.split(" · ")
        x = x[-1] if head and head.group(2) == "6" else x[0]
        named = re.match(r"^(?:\d[ABC])?((\d[ABC]) ?[-‐] [^:]+): *(.*)$", x)
        first = re.match(r"^(ANTH 102|COMP/MATH 117|ETST 110)", x)
        if named or first:
            now = named.group(2) if named else {"ANTH": "4", "COMP": "2", "ETST": "6"}[x[:4]]
            boxes[now] = [named.group(1), named.group(3)] if named else [None, x]
        elif now and re.match(r"^(?:C\d{4}|\d{3}[A-Z]?[+*]?[,; ]|\d{3}[A-Z]?$|[A-Z/]{3,9} C?\d|\(fka |Fall 2019\))", x):
            boxes[now][1] += " " + x
        else:
            now = None
    out = {"heading": lines[1], "lists": [], "total": ends(re.search(r"a (\d+)-unit general education pattern", " ".join(lines)).group(1)), "outcomes": [], **NO_DEGREE}
    for k in sorted(boxes):
        name, figure = area[k] if k in area else (boxes[k][0], None)
        rows, subjects = [], None
        text = " ".join(re.sub(r"\([^)]*\)|[+*]", " ", boxes[k][1]).split())
        text = re.sub(r"(?<=\d) (?=[A-Z]{3,4}[ /])", "; ", text)      # two boxes' lines leave out the mark between two subjects
        for item in (y.strip() for y in re.split(r"[;,]", text) if y.strip()):
            m = re.match(r"^(?:([A-Z/]{3,}) )?(C?\d{3,4}[A-Z]*)(?: or (\d+))?$", item)
            subjects = m.group(1).split("/") if m.group(1) else subjects
            codes = ["%s %s" % (s, n) for n in m.groups()[1:] if n for s in subjects]
            old = next((r for r in rows if set(r) & set(codes)), None)      # a course printed again, alone or beside its second subject
            if old is None:
                rows.append(codes)
            else:
                old += [c for c in codes if c not in old]
        out["lists"].append({**a_list(name, "choose_courses", 2 if k == "4" else 1, figure), "courses": [bare(r) for r in rows]})
    return out


def rio_hondo(lines):
    """A catalog entry: a list is a line of words over its figure, and a course is three lines, its code, its name and its
    units. The outcomes stand on the catalog's own page of program outcomes, under the program's name and award."""
    if "GETC" in lines[0]:
        return rio_hondo_getc(lines)
    end = next(i for i, x in enumerate(lines) if x.startswith("Total : "))
    course = [i for i in range(end) if "( Active )" in lines[i + 1] and re.match(r"^\d", lines[i + 2])]
    figure = [i for i in range(end) if lines[i].startswith("Units: ")]
    upper = next((i for i, x in enumerate(lines[:end]) if x.startswith("Upper Division General Education")), end)
    out = {"heading": lines[0], "lists": [], "total": ends(lines[end].split(" : ")[1]), **NO_DEGREE}
    for i, after in zip(figure, figure[1:] + [end]):
        name = lines[i - 1].rstrip(":")
        ask = name if i + 1 in course else lines[i + 1].rstrip(":")
        told = [name] if ask in (name, "Required courses") else [name, ask]
        many, units = re.match(r"^Choose (\w+) course", ask), re.search(r"a total of (\d+) units", ask)
        out["lists"].append({**a_list(": ".join((["Upper Division General Education Courses"] if i > upper else []) + told), *(
            ("choose_courses", COUNT[many.group(1)]) if many else ("choose_units", int(units.group(1))) if units else ("all", None)), ends(lines[i][7:])),
            "courses": [[(lines[c],) + (ends(lines[c + 2]) if "-" in lines[c + 2] else (float(lines[c + 2]), None))] for c in course if i < c < after]})
    told = next((i for i in range(end, len(lines)) if re.search(r"– CERTIFICATE$|Program Learning Outcomes$", lines[i])), len(lines))
    say = [x for x in lines[told + 1:] if x.startswith(("Student shall ", "Students shall "))]
    out["outcomes"] = say or [re.sub(r"^\d\. ", "", x) for x in lines[told + 1:]]
    return out


def rio_hondo_getc(lines):
    """The Cal-GETC pattern of the catalog's transfer section: a group's name, what it asks for, and a line a subject. The
    laboratories of 5C are the courses of 5A and 5B that carry a star."""
    at, end = next(i for i, x in enumerate(lines) if x.endswith("For CSU & UC")), lines.index("GENERAL EDUCATION/Cal-GETC – CERTIFICATE")
    out, star = {"heading": lines[0], "lists": [], "total": None, "outcomes": lines[end + 1:], **NO_DEGREE}, []
    for x in lines[at + 1:end]:
        if re.match(r"^(\d[ABC] ?[–:]|Area [246]:)", x):
            lab = x.startswith("5C")
            minimum = re.search(r"\((\d) units minimum\)", x)
            name = ":".join(x.split(":")[:2]) if lab else x.split(" (")[0].rstrip(":")
            out["lists"].append({**a_list(name, "choose_courses", 1, ends(minimum.group(1)) if minimum else None), "courses": star if lab else []})
        elif x.startswith("One course of 3 semester"):
            out["lists"][-1]["figure"] = ends("3")
        elif x.startswith("Choose 2 courses") and "6 semester" in x:
            out["lists"][-1].update(minimum=2, figure=ends("6"))
        elif re.match(r"^[A-Z]+ C?\d", x):
            for w in re.split(r"[ ,]+", x):
                if w.isalpha() and w.isupper():
                    subject = w
                elif re.search(r"\d", w):
                    row = [("%s %s" % (subject, w.strip("*+")), None, None)]
                    out["lists"][-1]["courses"].append(row)
                    star += [row] if "*" in w else []
    return out


def contra_costa(lines):
    """A program's page: its credits, a heading over each list with the list's units in brackets, a course and its units on two
    lines, and the outcomes last. A heading with no course under it before the next one names the semesters that follow."""
    at, end = lines.index("Program Requirements") + 1, lines.index("Program Outcomes") if "Program Outcomes" in lines else len(lines)
    total = [x.split()[0] for x in lines if re.match(r"^[\d-]+ CREDITS$", x)]
    floor = re.search(r"by completing a minimum of (\d+) units of degree", " ".join(lines))
    out = {"heading": lines[at], "lists": [], "total": ends(total[0]), "outcomes": lines[end + 2:], **NO_DEGREE}
    out["degree"] = ends(floor.group(1)) if floor else None
    groups, body = [("Program Requirements", [])], [x for x in lines[at + 1:end] if x != "Toggle" and not x.endswith("(INACTIVE)")]
    for x, below in zip(body, body[1:] + [""]):
        row, units = re.match(r"^([A-Z]+ C?\d+[A-Z]*) - ", x), re.match(r"^([\d.]+) Units$", below)
        if row and units:
            groups[-1][1].append((row.group(1), float(units.group(1)), None))
        elif not re.match(r"^[\d.]+ Units$", x):
            groups.append((x, []))
    groups = [g for g in groups if g[1]]
    for (words, rows), after in zip(groups, groups[1:] + [("", [])]):
        figure = re.search(r":? \(([\d-]+) units\)", words)
        name = re.sub(r":? \([\d-]+ units\)", "", words).rstrip(":")
        ask = re.search(r"(\d+) (?:semester )?units from", name)
        if name.startswith("Or one of the following"):
            out["lists"][-1]["courses"].append(rows)
            continue
        figure = ends(figure.group(1)) if figure and not after[0].startswith("And one of") else None
        if name.startswith("And one of"):
            name = "%s: %s" % (out["lists"][-1]["name"], name)
        if ask:
            out["lists"].append(a_list(name, "choose_units", int(ask.group(1)), ends(ask.group(1))))
        elif name.endswith("one of the following") or (figure and figure[0] < figure[1] == sum(r[1] for r in rows) - figure[0]):
            out["lists"].append(a_list(name, "choose_courses", 1, figure))
        else:
            out["lists"].append(a_list(name, figure=figure))
        out["lists"][-1]["courses"] = [[r] for r in rows]
    return out


READERS = {"college_of_marin": college_of_marin, "rio_hondo": rio_hondo, "contra_costa": contra_costa}

if __name__ == "__main__":
    sys.exit(run(ROUND, BATCH, PAGES, READERS, SIZE))
