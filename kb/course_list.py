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
import hashlib
import json
import os
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
SHEET = os.path.join(HERE, "reference", "coci_course_list.xlsx")
ADDITIONS = os.path.join(HERE, "reference", "course_list_additions.csv")
SAVED_OVER = 1_000_000          # bytes: a smaller workbook opens at once, so it is read each time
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


def _opened(path: str):
    """The first sheet of a workbook, row by row, as openpyxl gives it."""
    from openpyxl import load_workbook
    book = load_workbook(path, read_only=True)
    try:
        yield from book[book.sheetnames[0]].iter_rows(values_only=True)
    finally:
        book.close()


def saved_copy(path: str) -> str:
    """Where a workbook's rows are saved. The name holds the file's own fingerprint, so a changed file has no copy yet
    and no reader meets an old one."""
    mark = hashlib.sha256()
    with open(path, "rb") as fh:
        for part in iter(lambda: fh.read(1 << 20), b""):
            mark.update(part)
    return os.path.join(tempfile.gettempdir(), "cobi_sheet_%s.jsonl" % mark.hexdigest())


def _save(path: str, copy: str) -> bool:
    """Save a workbook's rows, one line each. False where there is no room, or where a value is one JSON does not hold (a date)."""
    part = "%s.%d" % (copy, os.getpid())
    try:
        with open(part, "w", encoding="utf-8") as fh:
            for row in _opened(path):
                fh.write(json.dumps(row) + "\n")
        os.replace(part, copy)
        return True
    except (OSError, TypeError):
        return False
    finally:
        if os.path.exists(part):
            os.remove(part)


def sheet_rows(path: str = SHEET):
    """A workbook's first sheet, row by row with the header first: the same values openpyxl gives, sooner.

    openpyxl takes nine seconds to open the course list, and one run of the tests opens it over and over (S881). The
    first reading saves the rows in the temp folder; each later one, in any process, reads that copy in half a second.
    The copy takes its name only once it is whole, so tests running side by side never read half of one."""
    if os.path.getsize(path) >= SAVED_OVER:
        copy = saved_copy(path)
        if os.path.exists(copy) or _save(path, copy):
            with open(copy, encoding="utf-8") as fh:
                for line in fh:
                    yield tuple(json.loads(line))
            return
    yield from _opened(path)


def rows(sheet: str = SHEET, path: str = ADDITIONS):
    """Every course: the export's rows as it holds them, then each addition whose number the export does not hold."""
    lines = sheet_rows(sheet)
    next(lines)                                                       # the header
    held = set()
    for row in lines:
        held.add(control(row[1]))
        yield row, None
    for r in additions(path):
        if r["CourseControlNumber"] in held:
            continue
        values = [r[c] or None for c in COLUMNS]
        values[COLUMNS.index("UnitValue")] = _number(r["UnitValue"])
        yield tuple(values), {k: r[k] for k in EXTRA}
