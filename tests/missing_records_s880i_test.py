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
from missing_records_common import NO_DEGREE, a_list, ends, run  # noqa: E402

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880i_2026-12-29.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880i_pages.json")
BATCH = "hand_filed_20261229_missing_9"
SIZE = {"courses": 288, "outcomes": 6, "careers": 1}      # what the records hold, all together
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


READERS = {"college_of_marin": college_of_marin}

if __name__ == "__main__":
    sys.exit(run(ROUND, BATCH, PAGES, READERS, SIZE))
