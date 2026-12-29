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
from missing_records_common import NO_DEGREE, a_list, run  # noqa: E402

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880j_2026-12-29.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880j_pages.json")
BATCH = "hand_filed_20261229_missing_10"
SIZE = {"courses": 25, "outcomes": 24, "careers": 21}      # what the records hold, all together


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


READERS = {"mt_san_jacinto": mt_san_jacinto}

if __name__ == "__main__":
    sys.exit(run(ROUND, BATCH, PAGES, READERS, SIZE))
