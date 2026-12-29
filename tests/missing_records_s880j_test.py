#!/usr/bin/env python3
"""The records of the missing-records round s880j, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261229_missing_10.json holds the programs of Mt. San Jacinto College, Victor
Valley College, College of San Mateo and Los Angeles Mission College that had no record and that each 2026-27 catalog
prints. Their verdicts stand in kb/reference/programs/catalog_check_round_s880j_2026-12-29.json
(tests/catalog_check_round_s880_test.py guards the round and the batch). tests/fixtures/missing_records_s880j_pages.json
holds the lines each record was read from.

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

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880j_2026-12-29.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880j_pages.json")
BATCH = HF.MISSING_10
SIZE = {"courses": 1432, "outcomes": 171, "careers": 230}      # what the records hold, all together


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
def mt_san_jacinto(lines):
    """A section of the Continuing Education page: the page's own list names the program with its code, then its heading, a
    paragraph, its outcomes where it prints any, and one table of courses. The table's credits are all 0."""
    table = [x.split("\t") for x in lines if x.count("\t") == 2]
    told = lines.index("Student Learning Outcomes:") + 1 if "Student Learning Outcomes:" in lines else lines.index("Course List")
    say = [x for x in lines[told:lines.index("Course List")] if not x.endswith("students will be able to:")]
    out = {"heading": lines[1], "lists": [a_list(lines[-len(table)] if "\t" not in lines[-len(table)] else "Course List")], "total": None,
           "outcomes": [x.split(".", 1)[1].strip() if x[0].isdigit() else x for x in say], **NO_DEGREE}
    assert lines[0].rsplit(" ", 1)[0] == lines[1] and table[0] == ["Course", "Title", "Credits"] and {r[2] for r in table[1:]} == {"0"}
    out["lists"][0]["courses"] = [[(r[0], None, None)] for r in table[1:] if re.match(r"^[A-Z]+-\d+$", r[0])]
    return out


FIGURE = r"\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?"
VVC = r"[A-Z]{2,5} (?:C\d{4}[A-Z]?|H?\d{2,3}(?:\.\d)?[A-Z]{0,2})"
VVC_LIST = (r"Required (?:Courses|Core:)|List [A-C]:|Complete .+ from (?:any of )?the following:|Area \d - .+|\d[A-C]: .+")


def victor_valley(lines):
    """A program's own page: its heading, the state's number, and one table under Code, Title and Units to the printed total. A
    figure beside a heading is the list's. An "or" row stands for the course above it, an "&" row is one course more. After
    the total stand the notes, and the lines of the discipline's own page that print a course with its units."""
    top = next(i for i in range(len(lines)) if lines[i:i + 3] == ["Code", "Title", "Units"]) + 3
    foot = next(i for i, x in enumerate(lines) if x.startswith("Total Units\t"))
    after = dict(re.fullmatch(r"(%s)  .+  \((\d)\.0 Units\)" % VVC, x).groups() for x in lines[foot:] if x.endswith(".0 Units)"))
    lists, extra, table = [], None, lines[top:foot]
    for i, x in enumerate(table):
        first, *more = x.split("\t")
        figure = more[-1] if more and re.fullmatch(FIGURE, more[-1]) else None
        row = re.fullmatch(r"(or |& )?(%s)" % VVC, first)
        if row:
            low, high = ends(figure) if figure else (float(after[row.group(2)]) if row.group(2) in after else None, None)
            entry = (row.group(2), low, high if high != low else None)
            if row.group(1) == "or ":
                lists[-1]["courses"][-1].append(entry)
            else:
                lists[-1]["courses"].append([entry])
        elif re.fullmatch(VVC_LIST, first):
            under = table[i + 1] if i + 1 < len(table) else ""
            words = first + (" " + under if first.startswith("List ") else "")
            says = re.search(r"(?:Select|Complete|\() ?(one|two|18)\b", words + (" " + under if under.startswith("(") else ""), re.I)
            a = a_list(words, figure=ends(figure) if figure else None)
            if "18" in (says.group(1) if says else ""):
                a.update(rule="choose_units", minimum=18)
            elif says or first.startswith("5C"):
                a.update(rule="choose_courses", minimum=COUNT[says.group(1).lower()] if says else 1)
            least = re.search(r"(\d) semester", first)
            lists.append(dict(a, figure=ends(least.group(1)) if least and not figure else a["figure"]))
        elif first.startswith("General Education Units"):
            extra = ends(figure)
    honors = re.search(r"(ENGL C1001H) .+ and (ENGL C1002H) .+ are acceptable alternatives\.", " ".join(lines[foot:]))
    for n, code in enumerate(honors.groups() if honors else ()):
        lists[0]["courses"][n].append((code, float(after[code]), None))
    if lists[-1]["rule"] == "choose_units":      # the page names a discipline's courses 50 to 299 but 138: its own page prints them
        lists[-1]["courses"] = [[(c, float(u), None)] for c, u in after.items() if 50 <= int(re.search(r"\d+", c).group()) <= 299 and not c.endswith(" 138")]
    return dict(NO_DEGREE, **{"heading": lines[0], "lists": [a for a in lists if a["courses"]], "total": ends(lines[foot].split("\t")[1]), "outcomes": [],
                              "general education": extra})


CSM = r"[A-Z]{2,4}\.? C?\d{3,4}[A-Z]?"
CSM_MEDIUMS = {"Drawing:", "Painting:", "Ceramics and Sculpture:", "Digital Art:", "Photography (Darkroom):", "Digital Photography:"}


def csm_asks(words):
    """What the words of a list ask for: its rule, and how many courses or units."""
    if re.fullmatch(r"Required Core Courses(?: \(.+\))?: [\d. -]+ units", words):
        return "all", None
    if "not required" in words:
        return "recommended", None
    if "remaining units" in words or words.startswith("You may complete the required"):
        return "choose_units", None      # what the lists before it leave of the total
    many = re.search(r"at least (2) courses|: (3) courses|(Two) courses", words)
    if many:
        return "choose_courses", {"2": 2, "3": 3, "Two": 2}[next(g for g in many.groups() if g)]
    if re.search(r"at least one|select one of|: One |, one course|each group|^Group \d$|Select one course|^Area 5[ABC]", words):
        return "choose_courses", 1
    return "choose_units", int(re.search(r"(\d+)(?: or more)? units", words).group(1))


def college_of_san_mateo(lines):
    """A program's own page: its heading, careers and outcomes, then its lists, each under a line that ends in Units. OR puts a
    course in the place of the one above it, AND ties the two. After the total stand a degree's own line and the course
    listings of the subjects a list names without printing their courses."""
    told = lines.index("Students completing this program will be able to:") + 1
    foot = next(i for i, x in enumerate(lines) if re.match(r"Total Required (?:Major )?Units: ", x))
    top = next(i for i in range(told, foot) if lines[i] in ("Major Requirements", "Requirements", "AREA 1 - ENGLISH COMMUNICATION"))
    total = ends(lines[foot].split(": ")[1].replace(" ", ""))
    shelf = [(m.group(1), float(m.group(2)), None) for m in (re.fullmatch(r"(%s)\t[^\t]+\t(%s)(?:\t.+)?" % (CSM, FIGURE), x) for x in lines[foot:]) if m]
    number = lambda e: int(re.search(r"\d+", e[0]).group())
    literature = [[e] for e in shelf if e[0].startswith("LIT.") and (number(e) < 300 or number(e) == 430)]
    lists, join, above = [], None, ""
    for x in lines[top:foot]:
        row = re.fullmatch(r"(%s)(?: [*#])?\t[^\t]+?(?:\t([\d.]+) units?)?" % CSM, x)
        first, _, last = x.partition("\t")
        a = lists[-1] if lists else None
        if row:
            entry = (row.group(1), float(row.group(2)) if row.group(2) else None, None)
            if a["rule"] == "recommended" or not join:
                a["courses"].append([entry])
            elif join == "AND":
                a["courses"][-1].append(entry)
            elif len(a["courses"][-1]) == 2 and join == "OR":      # two courses taken together, or the one below them
                both = a["courses"].pop()
                a["courses"].append([entry] + [e + (" + ".join(z[0] for z in both), None) for e in both])
            else:
                a["courses"][-1].append(entry)
            join = None
        elif x in ("OR", "AND"):
            join = x
        elif last == "Units" and first not in CSM_MEDIUMS:
            said = above if first.startswith("4: ") else first
            rule, minimum = csm_asks(said)
            figure = re.search(r"(\d+(?:\.\d+)?(?: ?- ?\d+(?:\.\d+)?)?)(?: or more)? units?", first)
            figure = ends(figure.group(1).replace(" ", "")) if figure and "Group" not in first else None
            lists.append(a_list(first, rule, minimum, figure))
            join = None
        elif first.startswith(("A minimum of 6 units of any other", "4 or more units from CIS courses")):
            a["name"] += ": " + first
            core = {c[0][0] for c in lists[0]["courses"] if len(c) == 1}
            a["courses"] = [[e] for e in shelf if (number(e) >= 110 if e[0].startswith("CIS ") else e[0] not in core)]
        elif first.startswith("One course from any of the following disciplines"):
            a["courses"] = [[e] for e in shelf if e[1] == 3]
        elif first.startswith("Plus, completion of the General Education English requirement"):
            lists.append(a_list(first, "choose_units", 3, ends(last.replace(" ", "").replace("units", ""))))
        elif first.startswith("Literature courses in the 100 series"):
            a.update(name="Group A: " + first, group=a["name"].split(": ", 1)[1], figure=(15.0, 15.0), courses=literature)
        elif first.startswith("9-12 units from Literature courses"):
            lists.append(dict(a_list("Group B: " + first, "choose_units", 15, (15.0, 15.0), a["group"]), courses=list(literature)))
        elif first.startswith("Plus 3-6 units from Creative Writing"):
            a["name"] += ". " + first
            join = None
        above = x if x.endswith(".") else above
    sum_of = lambda a, end: sum(end(e[1] for e in c if e[1]) for c in a["courses"])
    for n, a in enumerate(lists):
        if a["rule"] == "all" and sum_of(a, max) < a["figure"][0]:      # the figure takes in what the page asks for next
            a["figure"] = None
        if a["rule"] == "choose_units" and a["minimum"] is None:
            a["minimum"] = int(total[0] - sum(b["figure"][1] if b["figure"] else max(e[1] for c in b["courses"] for e in c) for b in lists[:n]))
    sixty = any("to meet the minimum 60 units required for the Associate degree" in x for x in lines[foot:])
    return dict(NO_DEGREE, **{"heading": lines[0], "lists": lists, "total": total, "outcomes": lines[told:top], "degree": (60.0, 60.0) if sixty else None})


LAMC_NUMBER = r"C?\d{3,4}[A-Z]{0,2}"
LAMC = r"[A-Z][A-Z.&]*(?: &?[A-Z][A-Z.]*)? " + LAMC_NUMBER


def lamc_flow(rows):
    """Printed lines as running text: a hyphen at a line's end breaks a word, and a slash there takes no space."""
    return re.sub(r"(?<=/) ", "", re.sub(r"(?<=\w)- (?=\w)", "", " ".join(rows)))


def lamc_areas(lines):
    """The courses of the general education areas a General Studies degree names, in the order the two plans print them: a
    subject stands for each number after it, over the line's end too. Brackets hold a course's older number."""
    out, subject, fresh = [], [], True
    for x in lines:
        words = re.sub(r"\((?:formerly|FORMERLY) [^)]*\)", "", x).replace(",", " ").split()
        if not all(re.fullmatch(r"[A-Z][A-Z.&]*|" + LAMC_NUMBER, w) for w in words):
            continue
        for w in words:
            if re.fullmatch(LAMC_NUMBER, w):
                out.append(" ".join(subject + [w]))
                fresh = True
            else:
                subject, fresh = [w] if fresh else subject + [w], False
    return list(dict.fromkeys(out))


def los_angeles_mission(lines):
    """A program's section of the catalog's one PDF: its award and title to the state's number in brackets, a paragraph, its
    outcomes, then its lists to the printed total. A choice prints its figure beside its heading and none beside its courses.
    A General Studies degree prints no list and names areas of two plans, whose own lines follow the section here."""
    top = next(i for i, x in enumerate(lines) if re.search(r"\(M0\d{5}[A-Z]\)$", x)) + 1
    told = lines.index("will be able to:") + 1
    foot = next((i for i in range(told, len(lines)) if lines[i].startswith(("REQUIRED ", "NOTE:", "\u2020 "))), len(lines))
    rows, lists, total, text = [], [], None, lamc_flow(lines)
    for x in lines[foot:]:
        if x.startswith(("NOTE:", "\u2020 ")):
            break
        if re.match(r"REQUIRED |RECOMMENDED |Select |Choose |Total |" + LAMC, x):
            rows.append(x)
        else:
            rows[-1] = lamc_flow([rows[-1], x])
    for x in rows:
        name, last = x.rsplit(" ", 1)
        if name.startswith("Total"):
            total = ends(last)
        elif x.startswith(("REQUIRED ", "RECOMMENDED ")):
            lists.append(a_list(name if last in ("UNITS", "HOURS") else x, "all" if x.startswith("REQUIRED") else "recommended"))
        elif x.startswith(("Select ", "Choose ")):
            some = re.match(r"Select (\w+) \(\d+\) course", name)
            lists.append(a_list(name, "choose_courses" if some else "choose_units", COUNT[some.group(1)] if some else int(last), ends(last)))
        else:
            lists[-1]["courses"].append([(re.match(LAMC, x).group(), None if lists[-1]["figure"] else float(last), None)])
    out = dict(NO_DEGREE, heading=lamc_flow(lines[:top]), lists=lists, total=total, outcomes=[x.strip() for x in lamc_flow(lines[told:foot]).split("\u2022 ")[1:]])
    if "(34 semester/45 quarter units)" in text:
        out["general education"] = (34.0, 34.0)
    if "General Studies" in out["heading"]:
        name, many = re.search(r" 2\. (Major/Area of Emphasis: Any (\w+) \(\d\) .+?); each course must", text).groups()
        plans = next(i for i, x in enumerate(lines) if x.startswith("LACCD GENERAL EDUCATION PLAN"))
        out["lists"] = [dict(a_list(name, "choose_courses", COUNT[many]), courses=[[(c, None, None)] for c in lamc_areas(lines[plans:])])]
        out["total"] = ends(re.search(r"a minimum of (\d+) units in one area of concentration", text).group(1))
        out["degree"] = ends(re.search(r"Complete a minimum of (\d+) total units", text).group(1))
    return out


READERS = {"mt_san_jacinto": mt_san_jacinto, "victor_valley": victor_valley, "college_of_san_mateo": college_of_san_mateo, "los_angeles_mission": los_angeles_mission}

if __name__ == "__main__":
    sys.exit(run(ROUND, BATCH, PAGES, READERS, SIZE))
