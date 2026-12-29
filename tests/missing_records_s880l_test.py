#!/usr/bin/env python3
"""The records of the missing-records round s880l, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261229_missing_12.json holds the programs of Santa Rosa Junior College, Napa
Valley College, Diablo Valley College and Cuesta College that had no record and that the college's 2026-27 catalog prints,
one general education certificate whose earlier file named no course among them. Their verdicts stand in kb/reference/programs/catalog_check_round_s880l_2026-12-29.json
(tests/catalog_check_round_s880_test.py guards the round and the batch). tests/fixtures/missing_records_s880l_pages.json holds
the lines each record was read from.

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

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880l_2026-12-29.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880l_pages.json")
BATCH = HF.MISSING_12
SIZE = {"courses": 1609, "outcomes": 55, "careers": 9}      # what the records hold, all together


def course(code, units=None, pair=None):
    """A course as a row holds it: one figure, two where the page prints a range, none where it prints no units."""
    low, high = ends(units) if units else (None, None)
    return (code, low, None if low == high else high) + ((pair, None) if pair else ())


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
def santa_rosa_junior(lines):
    """A section of the catalog's PDF and, for a general education certificate, the pattern it sends its reader to. A row is all
    that stands from a line that opens with a code to the next such line: a title, and its units at the end. A list to choose units from prints no figure
    beside a course, and a noncredit course has none."""
    told = lines.index("Program Student Learning Outcomes")
    pattern = next((i for i, x in enumerate(lines) if x.startswith("General Education- 2026-27 ")), len(lines))
    top = lines.index("For questions about this program, please contact the Department Chair")
    said, asked = " ".join(lines[told + 1:pattern]), " ".join(lines[top:told])
    out = {"heading": " ".join(lines[:top]), "lists": [], **NO_DEGREE,
           "outcomes": [re.sub(r"(?<=[a-z])- (?=[a-z])", "-", x) for x in re.split(r"(?:^| )\d\. (?=[A-Z])", said)[1:]],
           "total": ends(re.search(r"(?:Total Hours/Units|Complete(?= \d+\.\d\d (?:Hours|Units))) (\d+)", asked).group(1))}

    def rows(table, figures):
        text = "\n".join(table)
        starts = list(re.finditer(r"(?m)^(?:or )?([A-Z]{2,5} \d+(?:\.\d+)?[A-Z]{0,2}(?: \([A-Z]{2,5} C\d{4}\))?)(?:\n& (\d+[A-Z]+))?(?=\s?[A-Z])", text))
        for m, following in zip(starts, starts[1:] + [None]):
            tail = re.search(r"\s(\d{1,2}(?:\.\d+)?(?:-\d{1,2}(?:\.\d+)?)?)$", text[m.end():following.start() if following else len(text)].rstrip())
            yield [course(m.group(1), tail.group(1) if figures else None)]
            if m.group(2):                           # "CHEM 3A & 3AL": the lecture and its laboratory, two courses of the list
                yield [course(m.group(1).split()[0] + " " + m.group(2))]
    if pattern == len(lines):
        table = lines[lines.index("Code Title Hours/") + 2:told]
        heads = [i for i, x in enumerate(table) if i == 0 or re.match(r"^(?:Complete|Select) ", x)]
        for i, after in zip(heads, heads[1:] + [next((k for k, x in enumerate(table) if x.startswith("Total Hours/Units ")), len(table))]):
            any_of, some = re.match(r"^.* at least (\d+)\.00 units from the$", table[i]), re.match(r"^Complete (\d) .*\((\d+) hours\)$", table[i])
            if any_of:                               # its name runs over two lines, and its figure stands on the third
                block, i = a_list(table[i] + " " + table[i + 1].rstrip(":"), "choose_units", int(any_of.group(1)), ends(table[i + 2])), i + 2
            else:
                block = a_list(table[i], figure=ends(some.group(2)) if some else None)
            block["courses"] = list(rows(table[i + 1:after], not any_of and not some))
            if some and int(some.group(1)) < len(block["courses"]):
                block.update(rule="choose_courses", minimum=int(some.group(1)))
            out["lists"].append(block)
        return out
    area = re.compile(r"^(?:(?:LOCAL )?AREA \d|L?\d[A-C]- |SRJC Graduation Requirements:)")
    heads = [i for i in range(pattern, len(lines)) if area.match(lines[i])]
    for i, after in zip(heads, heads[1:] + [len(lines)]):
        table = lines[i:after]
        if "Code Title Hours/" not in table:         # an area whose courses stand in the lettered lists under it
            continue
        head, first = " ".join(table[:table.index("Code Title Hours/")]), table.index("Code Title Hours/") + 2
        name, count, figure = (re.match(r"^(L?\d[A-C]- [^()]+\((one) course(?: — (\d) semester units)?\)):", head)
                               or re.match(r"^(.*?)(?: (One|Two) courses?\b.*?)? (\d) semester units minimum\.?$", head)).groups()
        out["lists"].append(a_list(name, "choose_courses" if count else "choose_units", COUNT[count.lower()] if count else int(figure), ends(figure) if figure else None))
        out["lists"][-1]["courses"] = list(rows(table[first:], True))
    return out


def napa_valley(lines):
    """A program's own page: its name on the first line, its outcomes, then one table. "Complete one course" and "Additional
    Units" say what a list asks for, and what follows the line "OR" is one set in place of the row before it. The CalGETC
    certificate names no course: its lists are the pattern's, and only the lettered lines under its outcomes are outcomes. The
    degree in a specific major asks for units of the student's own major."""
    need = next(i for i, x in enumerate(lines) if x in ("DEGREE REQUIREMENTS", "CERTIFICATE REQUIREMENTS"))
    told = lines[lines.index("PROGRAM LEARNING OUTCOMES") + 1:need] if "PROGRAM LEARNING OUTCOMES" in lines else []
    lettered = [x[3:] for x in told if re.match(r"[A-D]\. ", x)]
    out = {"heading": lines[0], **NO_DEGREE, "outcomes": lettered or told, "lists": []}
    if lettered:
        out["total"] = ends(re.search(r"A minimum of (\d+) total units is required", lines[1]).group(1))
        pattern = lines[lines.index("[Tab: CalGETC General Education]"):]
        heads = [i for i, x in enumerate(pattern) if re.match(r"(?:\d[A-C]\. |Area \d: )", x)] + [len(pattern)]
        for i, after in zip(heads, heads[1:]):
            rows = [x.split("\t") for x in pattern[i:after] if re.match(r"[A-Z]{4}-C?\d+[A-Z]?\t", x)]
            if rows:                                 # the laboratory, 5C, names no course of its own
                asks = re.search(r"\((One|Two) courses?\b.*?(\d) semester", " ".join(pattern[i:i + 2]))
                out["lists"].append(a_list(" ".join(re.sub(r"\(.*", "", pattern[i]).split()), "choose_courses", COUNT[asks.group(1).lower()], ends(asks.group(2))))
                out["lists"][-1]["courses"] = [[course(code, units)] for code, _, units in rows]
        return out
    table = lines[lines.index("CODE\tTITLE\tUNITS") + 1:]
    own = re.search(r"consist of a minimum of (\d+) units of coursework from the selected major", " ".join(table))
    if own:
        fill = re.search(r"electives as needed totaling (\d+) semester degree-applicable units", " ".join(table))
        return dict(out, total=ends(own.group(1)), degree=ends(fill.group(1)), lists=[a_list(table[0], "choose_units", int(own.group(1)), ends(own.group(1)))])
    either = False
    for x in table:
        row = re.match(r"^(or |& )?([A-Z]{4}-C?\d+[A-Z]?)(?:\t[^\t]*(?:\t([\d.-]+))?)?$", x)
        one, more, total = (re.match(r"^%s\t([\d.-]+)$" % w, x) for w in ("Complete one course from the following:", "Additional Units:", "Total Units"))
        if total:
            out["total"] = ends(total.group(1))
            return out
        if re.match(r"^Required ", x):
            out["lists"].append(a_list(x))
            either = False
        elif one or more:
            out["lists"][-1].update(rule="choose_courses" if one else "choose_units", minimum=1 if one else int(more.group(1)), figure=ends((one or more).group(1)))
        elif row and (either or row.group(1)):
            out["lists"][-1]["courses"][-1].append(course(row.group(2), row.group(3), pair="set 1" if either else None))
        elif row:
            out["lists"][-1]["courses"].append([course(row.group(2), row.group(3))])
        either = either or x == "OR"


def diablo_valley(lines):
    """The Cal-GETC certificate's own page: its lists stand under a heading that ends with its total, and the line under the
    heading says what the list asks for. The three lists of Area 5 ask for "rules: 0" and a total of 0, and each heading says
    one course."""
    told, need = lines.index("Program Learning Outcomes"), lines.index("Program Requirements")
    text = "\n".join(lines[need:])
    whole = re.search(r"(?m)^Cal-GETC \(Total (\d+ - \d+)\)\nComplete all of the following$", text)
    out = {"heading": lines[0], **NO_DEGREE, "outcomes": lines[told + 1:need], "total": ends(whole.group(1).replace(" ", "")), "lists": []}
    heads = list(re.finditer(r"(?m)^(.+?),? \(Total (\d+)(?: - \d+)?\)\nComplete .*?(?:: (\d+))?(?:-\d+)?$", text[whole.end():]))
    for m, after in zip(heads, heads[1:] + [None]):
        table = text[whole.end():][m.end():after.start() if after else None]
        name, total, asks = m.group(1), m.group(2), m.group(3)
        if name.startswith("AREA 5 "):               # its courses stand in the three lists under it
            continue
        one = re.match(r"5[ABC] - .* - (1) course\b", name)
        out["lists"].append(a_list(name, "choose_courses" if one else "choose_units" if asks else "all", 1 if one else int(asks) if asks else None, None if one else ends(total)))
        out["lists"][-1]["courses"] = [[course(c, u.replace(" ", ""))] for c, u in re.findall(r"(?m)^([A-Z]+C?\d+[A-Z]*) - .* (\d+(?:\.\d+)?(?: ?- ?\d+(?:\.\d+)?)?)$", table)]
    return out


def cuesta(lines):
    """An entry of the catalog. The noncredit certificate prints one list whose figures are hours, and a noncredit course
    carries no units. The Cal-GETC certificate names no course: its lists are the pattern's, printed after it. There each area
    prints its units, and each list its own units and how many courses it asks for. The lists of Areas 2, 4 and 6 print no
    name of their own and take the area's."""
    figure = r"(\d+\.\d)(?:- ?(\d+\.\d))?"
    text = "\n".join(lines)
    row = re.compile(r"(?m)^([A-Z]{2,5} C?\d+[A-Z]*)\n.* \( (?:Active|Historical) \)\n%s$" % figure)
    total = re.search(r"(?m)^Total : %s$" % figure, text)
    out = {**NO_DEGREE, "outcomes": [], "total": ends("-".join(x for x in total.groups() if x))}
    if "Learning Outcome(s):" in lines:
        asks = re.search(r"(?m)^(.*) \(0\.0 credits\)\nHours: %s$" % figure, text)
        block = a_list(asks.group(1), figure=ends("-".join(asks.groups()[1:])))
        block["courses"] = [[course(m.group(1))] for m in row.finditer(text)]
        return dict(out, heading=lines[0], outcomes=lines[lines.index("Learning Outcome(s):") + 1:], lists=[block])
    out.update(heading=lines[1], lists=[])
    heads = list(re.finditer(r"(?m)^(AREA|Area) (\d[ABC]?)(: .*)?\n(\d\.\d)\n(?=(.*))", text))
    for m, after in zip(heads, heads[1:] + [None]):
        area = re.search(r"(?m)^AREA %s: .*$" % m.group(2)[0], text).group(0)
        block = a_list("AREA " + m.group(2) + m.group(3) if m.group(3) else area, "choose_courses", 2 if m.group(5).startswith("Complete two courses") else 1, ends(m.group(4)))
        block["courses"] = [[course(r.group(1), r.group(2))] for r in row.finditer(text[m.end():after.start() if after else None])]
        out["lists"].append(block)
    return out


READERS = {"santa_rosa_junior": santa_rosa_junior, "napa_valley": napa_valley, "diablo_valley": diablo_valley, "cuesta": cuesta}

if __name__ == "__main__":
    sys.exit(run(ROUND, BATCH, PAGES, READERS, SIZE))
