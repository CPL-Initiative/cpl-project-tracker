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
SIZE = {"courses": 1682, "outcomes": 175, "careers": 99}      # what the records hold, all together
FIGURE = r"(\d+(?:\.\d+)?)(?:- ?(\d+(?:\.\d+)?))?"
CODE = r"([A-Z]+(?: [A-Z]+)* C?\d+[A-Za-z]*)(?: \( ?same as .*)?"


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


def butte(lines):
    """A program page. Its outcomes stand under a lead-in, and a line of small letters or of one word ends the outcome before
    it. Its lists run from 'Required courses:' to the first 'Total : 29.00'; the plan by term behind them prints the degree's
    total. 'Select one group' and 'Select one ... option' open other ways to meet the program: its ways are parted by OR, or
    each has a heading. A heading that asks for no count takes every course, and its figure, which can cover the lists under
    it, is no list's own. The college's general education pattern prints its units on a page of its own; a plan whose first
    term holds every area it names, and no course, prints them there."""
    start, end = lines.index("Program Learning Outcome(s):") + 2, lines.index("Required courses:")
    totals = [ends(x.partition(" : ")[2].replace(" ", "")) for x in lines if x.startswith("Total : ")]
    pattern = [x for x in lines if x.startswith("Complete a minimum of ")]
    out = {"heading": lines[0], "total": totals[-1] if "Cal-GETC" in lines[0] else totals[0], "outcomes": [], "lists": [], **NO_DEGREE}
    for x in lines[start:end]:
        if out["outcomes"] and (x[0].islower() or " " not in x):
            out["outcomes"][-1] += " " + x
        else:
            out["outcomes"].append(x)
    if "Cal-GETC" in lines[0]:
        return dict(out, lists=cal_getc(lines))
    if pattern:
        first, second = lines.index("Term 1"), lines.index("Term 2")
        areas = [k for k, x in enumerate(lines) if re.match(r"Area \S+ Choice", x)]
        alone = max(areas) < second and len(areas) == len([x for x in lines[first:second] if re.search(r"[A-Za-z]", x)]) - 1
        out.update({"degree": totals[1], "general education": ends(lines[first + 1].replace(" ", "")) if alone else ends(re.search(r"\d+", pattern[0]).group())})
    group, over, choose = None, None, None
    for words, rows in under(tokens([x for x in lines[end:lines.index(next(x for x in lines if x.startswith("Total : ")))]
                                     if not x.startswith("(the group above ends here")])):
        name, figure = words.rstrip(":"), rows.pop(0)[1]
        told = re.match(r"(?:Select|Complete) (\w+)\b(?!.* (?:group|option)$)", name)
        n = told and (COUNT.get(told.group(1)) or (told.group(1).isdigit() and int(told.group(1))))
        parts = [[]]
        for kind, value in rows:
            if kind == "join":
                parts.append([])
            else:
                parts[-1].append([value])
        parts = [p for p in parts if p]
        if re.match(r"Select one .*(?:group|option)$", name):
            group, over, choose = name, None, None
            out["lists"] += [dict(a_list("%s: option %d" % (name, k), group=name), courses=p) for k, p in enumerate(parts, 1)]
        elif n and (over or not group or not name.startswith("Select one")):     # so many courses, of this heading or of the ones under it
            group = group if over else None
            choose = dict(a_list("%s: %s" % (over, name) if over else name, "choose_courses", n, figure, group), courses=[c for p in parts for c in p])
            out["lists"].append(choose)
        elif n:
            group, over, choose = None, None, dict(a_list(name, "choose_courses", n, figure), courses=[c for p in parts for c in p])
            out["lists"].append(choose)
        elif group:                                                                   # one way to meet the program, or a heading over two
            whole = "%s: %s" % (over, name) if over and name.startswith("Group ") else name
            if parts:
                over = over if name.startswith("Group ") else None
                out["lists"].append(dict(a_list(whole, "all", None, figure, group), courses=parts[0]))
            else:
                over = re.sub(r" \(Select one group\)$", "", name)
        elif choose:
            choose["courses"] += [c for p in parts for c in p]
        elif parts:
            out["lists"].append(dict(a_list(name), courses=parts[0]))
    return out


def cal_getc(lines):
    """Butte's certificate in the pattern itself: its map prints each area with its units, and the catalog's guide the courses of
    an area. A course marked with the degree sign takes its laboratory to Area 5C: the second number of 'GEOG 2/3', or itself."""
    areas, now = {}, None
    for name, figure in zip(lines[lines.index("Map"):], lines[lines.index("Map") + 1:]):
        if re.match(r"Area \d", name) and re.fullmatch(FIGURE, figure):
            areas[name.split()[1]] = dict(a_list(name, "choose_courses", 2 if "from 2 disciplines" in name else 1), figure=ends(figure.replace(" ", "")))
    for x in lines[lines.index("Butte College Cal-GETC Courses by Area"):]:
        head = re.match(r"(?:Area )?(\d[A-C]?)\b(?! or)", x)
        row = re.match(r"([A-Z]+) (C?\d+[A-Za-z]*)(?: \(was [^)]*\))?(?:/(\w+))? .*?\((\d)\)", x)
        if head:
            now = areas.get(head.group(1))
        elif row:
            now["courses"].append([("%s %s" % row.group(1, 2), float(row.group(4)), None)])
            if "\u00b0" in x:
                areas["5C"]["courses"].append([("%s %s" % (row.group(1), row.group(3) or row.group(2)), None, None)])
    return list(areas.values())


def gavilan(lines):
    """An entry of the catalog. A printed line of its outcomes that ends in no stop goes on in the next. A list is a heading, its
    figure ('Units: 3- 4') and its courses; a figure over several lists that print none of their own is no list's own, and one
    under what the courses add to asks for part of them. Two headings with no figure and an 'or' between them are two options.
    An area of emphasis prints one rule and then its subjects, each a heading; 'from each area below' makes each a list. A
    degree prints its major's units, its general education and its electives on lines of their own. An entry whose requirements
    are headed with another program's name holds no list of its own."""
    lines = [x[7:] if x.startswith("Units: ") else x for x in lines]
    figure_at = lambda k: ends(lines[k].replace(" ", "")) if re.fullmatch(FIGURE, lines[k]) else None
    named = {kind: re.sub(r"\W", "", x[:m.start()]) for x in lines for kind in ("summary", "requirement") for m in [re.search(r" program %ss?$" % kind, x, re.I)] if m}
    out = {"heading": lines[0], "total": None, "outcomes": [], "lists": [], **NO_DEGREE}
    k = lines.index("Learning Outcome(s):") + 1 if "Learning Outcome(s):" in lines else 1
    going, first = False, k
    while going or not (figure_at(k + 1) or re.search(r"program requirements?$", lines[k], re.I)):
        if first > 1:
            out["outcomes"] = out["outcomes"][:-1] + [out["outcomes"][-1] + " " + lines[k]] if going else out["outcomes"] + [lines[k]]
            going = lines[k][-1] not in ".;"
        k += 1
    if named and not named["requirement"].startswith(named.get("summary", "")):
        return out
    k += bool(re.search(r" program requirements?$", lines[k], re.I))
    stop = next(n for n in range(k, len(lines)) if re.match(r"General Education|(?:Units )?Required for the Major|Associate Degree|Double-Counted|Total: ", lines[n]))
    own, over, each, parted = [], None, None, False
    for words, rows in under(tokens(lines[k:stop])):
        name, figure = words.rstrip(".: "), rows.pop(0)[1] if rows and rows[0][0] == "figure" else None
        courses = [list(row) for item in ways(rows) for row in zip(*(way["courses"] for way in item))]
        units = re.search(r"(?:minimum of|Choose) (\d+) units", name)
        count = re.search(r"(?:Select|Choose|complete) (one|\d+)\b(?! units)", name)
        own += [figure] if figure else []
        if "Emphasis" in lines[0]:
            if units and "each area" in name:
                each = (name, int(units.group(1)))
            elif each:
                out["lists"].append(dict(a_list("%s: %s" % (each[0], name), "choose_units", each[1]), courses=courses))
            elif units or figure:
                n = int(units.group(1)) if units else figure[0]
                out["lists"].append(dict(a_list(name, "choose_units", n, own[0] if n == own[0][0] else None), courses=courses))
            else:
                out["lists"][-1]["courses"] += courses
            continue
        if re.match(r"(?:any|one) course not used", name, re.I):
            out["lists"][-1].update(courses=courses, **({"rule": "choose_courses", "minimum": 1} if name.startswith("One") else {}))
            continue
        if not (courses or figure):
            continue
        if courses and not figure and out["lists"] and not over:
            out["lists"][-1]["figure"] = None                    # it covers this list too
        b = dict(a_list(name, figure=figure), courses=courses)
        top, cost = sum(max(c[2] or c[1] for c in row) for row in courses), [u for row in courses for c in row for u in (c[1], c[2] or c[1])]
        if units:
            b.update(rule="choose_units", minimum=int(units.group(1)))
        elif count:
            b.update(rule="choose_courses", minimum=COUNT.get(count.group(1)) or int(count.group(1)))
        elif figure and figure[1] < top and len(courses) > 1:
            b.update(**({"rule": "choose_courses", "minimum": 1} if figure == (min(cost), max(cost)) else {"rule": "choose_units", "minimum": figure[1]}))
        if not courses and not count and not re.search(r"elective", name, re.I):
            over = name                                            # a figure over the options under it
            continue
        joined = bool(rows) and rows[-1][0] == "join"
        b["group"] = over if not figure and (joined or parted) else None
        parted = joined
        out["lists"].append(b)
    out["lists"] = [b for b in out["lists"] if b["courses"] or "not already used" in b["name"]]
    for b in out["lists"]:                                         # a course printed twice in one list
        b["courses"] = [row for n, row in enumerate(b["courses"]) if row[0] not in [x[0] for x in b["courses"][:n]]]
    last = ends([x for x in lines if x.startswith("Total: ")][-1][7:].replace(" ", ""))
    if not lines[0].endswith("Degree"):
        return dict(out, total=last)
    said = {key: ends(re.sub(r"[^\d-]", "", m.group(1))) for x in lines for key, shape in (
        ("major", r"(?:Units )?Required for the Major: (.*)"), ("degree", r"Total Units for the Degree: (.*)"), ("electives", r"Electives? .* 60 [Uu]nits: ([\d-]+) transferable.*"),
        ("asked", r"\(1\) Completion of (\d+) semester units .*")) for m in [re.fullmatch(shape, x)] if m}
    beside = lambda words: next((figure_at(n + 1) for n, x in enumerate(lines[:-1]) if x.startswith(words)), None)
    twice = beside("Double-Counted")                               # units that the last line adds a second time
    return dict(out, **{"total": said.get("major") or (own[0] if len(own) == 1 else None), "general education": beside("General Education"),
                        "electives": said.get("electives") or beside("Elective ("), "degree": said.get("degree") or (said["asked"] if twice else last)})


def el_camino(lines):
    """A program page. A course is one line: its code, its title and its units; an 'or' puts the next one beside it. A list is a
    heading with its figure: 'Required Core' takes every course, 'List A' and '6 units from' so many units. The General Studies
    page prints one rule for an area ('Select 18 units ...'), and the headings under it are parts of one list; where each heading
    prints a minimum, each is a list, and the last one, which prints none, takes what is left of the 18. A degree prints the
    units of its general education patterns and its own total; the line under a pattern says which degrees it is required for,
    the local ones (24 units) or the transfer ones (34), and the degree takes its own kind's."""
    out = {"heading": lines[0], "total": None, "outcomes": [], "lists": [], **NO_DEGREE}
    patterns, kind = {}, "transfer" if lines[0].endswith("-T") else "local"
    figure, whole, left, beside = None, None, None, False           # whole: an area's units; left: those no list has asked for yet
    for x in lines:
        shape = lambda pattern: re.fullmatch(pattern, x)
        course = shape(r"((?:[A-Z] )?[A-Z]+ [A-Z]?\d+[A-Za-z]*) - .*? (\d)(?:-(\d))?(?: units?)?(?: \*)?")
        every, some = shape(r"(Required (?:Core|Courses)): (\d+(?:-\d+)?) units"), shape(r"(?:(List [A-Z]): )?(\d+)(-\d+)? units( from:)?")
        rule, part = shape(r"(Select (?:a total of )?(\d+) units\b.*)[.:]"), shape(r"([A-Z][A-Za-z ]+):(?: minimum (\d+) units)?")
        if x == "or":
            beside = True
            continue
        if course and out["lists"]:
            row = (course.group(1), float(course.group(2)), float(course.group(3)) if course.group(3) else None)
            if beside:
                out["lists"][-1]["courses"][-1].append(row)
            else:
                out["lists"][-1]["courses"].append([row])
        elif shape(r"Total (?:Major )?Units: .*"):
            out["total"], left = ends(x.partition("Units: ")[2].replace(" ", "")), None
        elif every:
            out["lists"].append(a_list(every.group(1), figure=ends(every.group(2))))
        elif some and (some.group(1) or some.group(4)):
            out["lists"].append(a_list(some.group(1) or x[:-1], "choose_units", int(some.group(2)), ends(some.group(2) + (some.group(3) or ""))))
        elif rule:
            whole = left = int(rule.group(2))
            out["lists"].append(a_list(rule.group(1), "choose_units", whole, ends(rule.group(2))))
        elif part and left and (part.group(2) or left < whole):
            if left == whole:
                out["lists"].pop()                                  # the headings under this rule are its lists
            units = int(part.group(2) or left)
            left -= units
            out["lists"].append(a_list(part.group(1), "choose_units", units, ends(part.group(2)) if part.group(2) else None))
        elif shape(r"(?:ECC GE|Cal-GETC): (\d+) units"):
            figure = ends(re.search(r"\d+", x).group())
        elif shape(r"Required for (?:local|transfer) degrees .*"):
            patterns[x.split()[2]] = figure
        elif x.startswith("Minimum Degree Total: "):
            out.update({"degree": ends(x.split()[-2]), "general education": patterns[kind]})
        beside = False
    return out


READERS = {"fresno_city": fresno_city, "butte": butte, "gavilan": gavilan, "el_camino": el_camino}

if __name__ == "__main__":
    sys.exit(run(ROUND, HF.MISSING_8, PAGES, READERS, SIZE))
