#!/usr/bin/env python3
"""The records of the missing-records round s880j, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261229_missing_10.json holds the programs of Mt. San Jacinto College that
had no record and that its 2026-27 catalog prints. Their verdicts stand in
kb/reference/programs/catalog_check_round_s880j_2026-12-29.json (tests/catalog_check_round_s880_test.py guards the round
and the batch). tests/fixtures/missing_records_s880j_pages.json holds the lines each record was read from.

This file holds one reader a college (READERS). WHAT GOES RED HERE: tests/missing_records_common.py, whose run() reads
each record's lines again with them.

Offline, no network. tests/catalog_check_round_test.py runs this file (tests/every_test_runs_test.py UNRUN).
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "kb"))
from missing_records_common import COUNT, NO_DEGREE, a_list, ends, run  # noqa: E402

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880j_2026-12-29.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880j_pages.json")
BATCH = "hand_filed_20261229_missing_10"
SIZE = {"courses": 339, "outcomes": 24, "careers": 21}      # what the records hold, all together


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


READERS = {"mt_san_jacinto": mt_san_jacinto, "victor_valley": victor_valley}

if __name__ == "__main__":
    sys.exit(run(ROUND, BATCH, PAGES, READERS, SIZE))
