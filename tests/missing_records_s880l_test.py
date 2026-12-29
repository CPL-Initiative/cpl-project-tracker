#!/usr/bin/env python3
"""The records of the missing-records round s880l, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261229_missing_12.json holds the programs of Santa Rosa Junior College that had
no record and that its 2026-27 catalog prints, one general education certificate whose earlier file named no course among them.
Their verdicts stand in kb/reference/programs/catalog_check_round_s880l_2026-12-29.json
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
SIZE = {"courses": 873, "outcomes": 14, "careers": 8}      # what the records hold, all together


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
            entry = [course(m.group(1), tail.group(1) if figures else None)]
            yield entry + ([course(m.group(1).split()[0] + " " + m.group(2), pair="pair 1")] if m.group(2) else [])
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


READERS = {"santa_rosa_junior": santa_rosa_junior}

if __name__ == "__main__":
    sys.exit(run(ROUND, BATCH, PAGES, READERS, SIZE))
