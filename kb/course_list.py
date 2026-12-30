"""The state's course list, read in one place: MAP's export, then the courses that programs name and the export lacks.

The export is kb/reference/coci_course_list.xlsx (May 21, 2026: 141,738 rows). It left out 1,540 courses that active
programs name, and 223 more stand in it under another code (docs/plans/missing_courses_plan.md, cleared by COBIx,
December 30, 2026). kb/reference/course_list_additions.csv holds those, one line each: the export's 12 columns, then

  card        the common course the line stands on (a common course number, a C-ID or an M-ID)
  beside      the control number of a course the export holds: the line stands wherever that course stands, so it
              follows a Move or a re-mint of it; blank with no card: the line stands alone
  evidence    what put it there, one of EVIDENCE
  confidence  0 to 100
  flag        why it has no card, or what a reader should know
  source      the state file and its date

A person's Move or save wins over an addition's card. A control number the export already holds is never added again,
so a newer export takes an addition's place by itself.

    for row, extra in course_list.rows():      # row: the 12 values; extra: None, or the addition's own fields
"""
import csv
import os

HERE = os.path.dirname(os.path.abspath(__file__))
SHEET = os.path.join(HERE, "reference", "coci_course_list.xlsx")
ADDITIONS = os.path.join(HERE, "reference", "course_list_additions.csv")
COLUMNS = ("College", "CourseControlNumber", "Subject", "Course_Number", "CourseTitle", "UnitValue", "CreditType",
           "Non_Credit_Category", "TopCode", "CIDNumber", "CatalogDescription", "CommonCourseNumber")
EXTRA = ("card", "beside", "evidence", "confidence", "flag", "source")
EVIDENCE = ("common course number", "same course under a new code", "same code and title at another college",
            "same subject code and title at another college", "same title at another college", "stands alone",
            "no card by rule")


def _number(value):
    """A CSV cell as the spreadsheet gives it: a number where it reads as one, None where it is blank."""
    text = str(value or "").strip()
    if not text:
        return None
    try:
        n = float(text)
    except ValueError:
        return text
    return int(n) if n == int(n) else n


def control(value) -> str:
    """A control number as the list compares it: one space at most between its parts, capitals."""
    return " ".join(str(value if value is not None else "").split()).upper()


def additions(path: str = ADDITIONS) -> list[dict]:
    """The added courses, checked: every column, a known kind of evidence, a confidence, a source, one line a number."""
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8", newline="") as fh:
        reader = csv.DictReader(fh)
        if tuple(reader.fieldnames or ()) != COLUMNS + EXTRA:
            raise ValueError("%s: the columns are %s" % (os.path.basename(path), ", ".join(COLUMNS + EXTRA)))
        out, seen = [], set()
        for i, r in enumerate(reader, 2):
            r = {k: (v or "").strip() for k, v in r.items()}
            r["CourseControlNumber"], r["beside"] = control(r["CourseControlNumber"]), control(r["beside"])
            why = ("no college" if not r["College"] else "no control number" if not r["CourseControlNumber"]
                   else "no title" if not r["CourseTitle"] else "no source" if not r["source"]
                   else "evidence %r is not on the list" % r["evidence"] if r["evidence"] not in EVIDENCE
                   else "no card, no course beside it and no flag" if not (r["card"] or r["beside"] or r["flag"])
                   else "a new code with no course beside it" if r["evidence"] == EVIDENCE[1] and not r["beside"]
                   else "confidence %r" % r["confidence"] if not (r["confidence"].isdigit() and int(r["confidence"]) <= 100)
                   else "listed twice" if r["CourseControlNumber"] in seen else None)
            if why:
                raise ValueError("%s line %d: %s" % (os.path.basename(path), i, why))
            seen.add(r["CourseControlNumber"])
            out.append(r)
    return out


def rows(sheet: str = SHEET, path: str = ADDITIONS):
    """Every course: the export's rows as it holds them, then each addition whose number the export does not hold."""
    from openpyxl import load_workbook
    book = load_workbook(sheet, read_only=True)
    try:
        lines = book[book.sheetnames[0]].iter_rows(values_only=True)
        next(lines)                                                   # the header
        held = set()
        for row in lines:
            held.add(control(row[1]))
            yield row, None
    finally:
        book.close()
    for r in additions(path):
        if r["CourseControlNumber"] in held:
            continue
        values = [r[c] or None for c in COLUMNS]
        values[COLUMNS.index("UnitValue")] = _number(r["UnitValue"])
        yield tuple(values), {k: r[k] for k in EXTRA}
