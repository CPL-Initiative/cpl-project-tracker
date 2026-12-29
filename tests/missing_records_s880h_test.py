#!/usr/bin/env python3
"""The records of the missing-records round s880h, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261229_missing_8.json holds the programs of Fresno City College, Butte
College, Gavilan College and El Camino College that had no record and that their 2026-27 catalogs print. Their verdicts
stand in kb/reference/programs/catalog_check_round_s880h_2026-12-29.json (tests/catalog_check_round_s880_test.py guards
the round and the batch). tests/fixtures/missing_records_s880h_pages.json holds the lines each record was read from.

This file holds one reader a college (READERS). WHAT GOES RED HERE: tests/missing_records_common.py, whose run() reads
each record's lines again with them.

Offline, no network. tests/catalog_check_round_test.py runs this file (tests/every_test_runs_test.py UNRUN).
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from missing_records_common import COUNT, HF, NO_DEGREE, a_list, ends, run  # noqa: E402

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880h_2026-12-29.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880h_pages.json")
SIZE = {"courses": 318, "outcomes": 12, "careers": 0}      # what the records hold, all together
FIGURE = r"(\d+(?:\.\d+)?)(?:- ?(\d+(?:\.\d+)?))?"
CODE = r"([A-Z]+(?: [A-Z]+)* C?\d+[A-Z]*)(?: \( ?same as .*)?"


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
def tokens(lines):
    """A curriQunet entry in its printed order. A course is three lines: its code, its title with its state, its units. A
    figure stands on a line of its own, once or twice; 'or' and 'and' join two courses; every other line is words."""
    out, k = [], 0
    while k < len(lines):
        code, units = re.fullmatch(CODE, lines[k]), re.fullmatch(FIGURE, lines[k + 2]) if k + 2 < len(lines) else None
        figure = re.fullmatch(FIGURE + r"(?: [\d.-]+)?", lines[k])
        if code and units and re.search(r"\( ?(?:Active|Historical) ?\)", lines[k + 1]):
            out.append(("course", (code.group(1), float(units.group(1)), float(units.group(2)) if units.group(2) else None)))
            k += 3
            continue
        out.append(("join", lines[k].upper()) if lines[k].upper() in ("OR", "AND") else
                   ("figure", ends(figure.group(1), figure.group(2) or figure.group(1))) if figure else ("words", lines[k]))
        k += 1
    return out


def ways(rows):
    """The rows under one heading as items: each is the ways to meet it (OR), and a way is its courses (AND) and its figure."""
    items, figure, join = [], None, None
    for kind, value in rows:
        if kind == "figure":
            figure = value
        elif kind == "join":
            join = value
        elif kind == "course":
            if join == "AND":
                items[-1][-1]["courses"].append(value)
            elif join == "OR":
                items[-1].append({"figure": figure, "courses": [value]})
            else:
                items.append([{"figure": figure, "courses": [value]}])
            figure = join = None
    return items


def under(rows):
    """[(the words of a heading, the rows to the next one)]."""
    out = []
    for kind, value in rows:
        if kind == "words":
            out.append((value, []))
        else:
            out[-1][1].append((kind, value))
    return out


def adds_up(b):
    """A printed figure is a list's own when its courses add up to it, or run from its low end to its high one where one is chosen."""
    low, high = [min(c[1] for c in row) for row in b["courses"]], [max(c[2] or c[1] for c in row) for row in b["courses"]]
    return b["figure"] == ((sum(low), sum(high)) if b["rule"] == "all" else (min(low), max(high)))


def fresno_city(lines):
    """A certificate or a degree of the catalog: its title, its numbered outcomes, its lists and 'Total : 40- 42'. Two pairs of
    courses joined by OR are read course beside course; a course or a pair in its place are two lists of one group. An OR that
    stands between two headings parts the bachelor's degree's two routes. In the Cal-GETC pattern a heading says how many
    courses and units it asks for, and a group with no count of its own asks for one, as its area says."""
    start = lines.index("Learning Outcome(s):") + 1
    end = next(k for k in range(start, len(lines)) if not re.match(r"\d+\. ", lines[k]))
    degree = re.search(r"a minimum of (\d+) semester units", " ".join(lines))
    out = {"heading": lines[0], "total": ends(lines[-1].partition("Total : ")[2].replace(" ", "")), "lists": [], **NO_DEGREE,
           "outcomes": [x.partition(". ")[2] for x in lines[start:end]], "degree": ends(degree.group(1)) if degree else None}
    route, routes = None, []
    for words, rows in under(tokens(lines[end:-1])):
        own = rows.pop(0)[1] if rows and rows[0][0] == "figure" else None
        items = ways(rows)
        if not items:                          # a heading over other headings
            routes += [words] if words.startswith("Bachelor") else []
            route = len(routes) or None
            continue
        name = words.rstrip(".: ")
        count = re.search(r"\b(One|[Ss]elect 1|At least two) courses?\b", name) or re.match(r"(Group)\b", name)
        said = re.search(r"\b(\w+) semester units? minimum", name)
        b = a_list(name, *(("choose_courses", {"At least two": 2}.get(count.group(1), 1)) if count else ("all",)))
        for item in items:
            if len({len(way["courses"]) for way in item}) > 1:      # one course, or two in its place
                out["lists"] += [dict(a_list("Option %d: %s" % (n, " and ".join(c[0] for c in way["courses"])), group=name),
                                      figure=way["figure"], courses=[[c] for c in way["courses"]]) for n, way in enumerate(item, 1)]
            else:
                b["courses"] += [list(row) for row in zip(*(way["courses"] for way in item))]
        if b["courses"]:
            n = said and said.group(1)
            b["figure"] = own
            b["figure"] = ends(str(COUNT.get(n, n))) if said else own if own and adds_up(b) else None
            out["lists"].append(dict(b, name="Option %d: %s" % (route, name), group=True) if route else b)
    for b in out["lists"]:
        if b["group"] is True:
            b["group"] = "%s, or the %s" % (routes[0], routes[1].partition("Degree ")[2])
    return out


READERS = {"fresno_city": fresno_city}

if __name__ == "__main__":
    sys.exit(run(ROUND, HF.MISSING_8, PAGES, READERS, SIZE))
