#!/usr/bin/env python3
"""Files the rulings of 2026-12-27 on Disciplines to confirm, its last 21 subjects (batches 6 and 7), as kb_curation rows.

The rows take the shape the page's own confirm saves, as the first file's do (kb/_file_courses_dec26.py, which builds these files too):

  kb/reference/courses_rulings_2026-12-27_subjects.csv       course_id, kind, discipline
      full: a first-batch course's common subject confirmed. bulk: confirmed with all of its subject's. single: one course ruled into
      another common subject.
  kb/reference/courses_rulings_2026-12-27_cross_listed.csv   course_id, field, value
      a course that is also listed under a second common subject.

  python3 kb/_file_courses_dec27.py           write the SQL, its rollback and its receipt
  python3 kb/_file_courses_dec27.py --check   fail when a committed file differs from what the CSVs say

INSERT only, ON CONFLICT DO NOTHING, one cohort. Nothing is applied by the merge.
"""
import csv
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _file_courses_dec26 as F  # noqa: E402

SUBJECTS = "kb/reference/courses_rulings_2026-12-27_subjects.csv"
CROSS = "kb/reference/courses_rulings_2026-12-27_cross_listed.csv"
OUT = "kb/migrations/2026-12-27_s880_courses_rulings"
COHORT = "cc-subjects-s880@bot"


def cross_rows():
    """Every second listing as (course_id, field, subject, word). A name off the discipline list, or a course's own subject, stops the run."""
    names = set(json.loads(F.read("kb/reference/mq_disciplines.json"))["disciplines"])
    own = {cid: name for cid, _, name, _ in F.subject_rows(SUBJECTS)}
    out = []
    for r in csv.DictReader(F.read(CROSS).splitlines()):
        cid, field, name = r["course_id"], r["field"], r["value"]
        if field != "cross_listed_disciplines" or name not in names or own.get(cid) in (None, name):
            raise SystemExit("not a second listing this file can write: %s" % r)
        out.append((cid, field, name, "also listed"))
    return out


def files():
    subjects = F.subject_rows(SUBJECTS)
    rows = [(c, f, v, COHORT, k) for c, f, v, k in subjects + cross_rows()]
    return F.build(OUT, "2026-12-27", "Disciplines to confirm, batches 6 and 7", rows, [SUBJECTS, CROSS], "kb/_file_courses_dec27.py",
                   "A course ruled into another common subject keeps its number until the next re-mint (docs/coursecontrolnumber_remint.md).",
                   {"remint_inputs": {"singles_under_another_code": F.remint_inputs(subjects)}})


if __name__ == "__main__":
    sys.exit(F.main(sys.argv[1:], files))
