#!/usr/bin/env python3
"""A page reader's log holds course and program text, and no contact line (kb/_text_only_log.py)."""
import contextlib
import io
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "kb"))
import _college_page_read as CPR  # noqa: E402
import _text_only_log as LOG  # noqa: E402

FAILS = 0


def check(name, ok, got=""):
    global FAILS
    FAILS += not ok
    print(("ok    " if ok else "FAIL  ") + name + ("" if ok else "  " + repr(got)[:300]))


def through(fn):
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        with LOG.text_only_log():
            fn()
    return out.getvalue()


COURSE = "CADD-115\tEngineering Graphics\t3"
got = through(lambda: print(COURSE + "\nPat Example, Program Director: pat.example@college.edu\nTotal Units\t6"))
check("a short line with an address reads as a contact line; the lines around it stand", got == COURSE + "\n" + LOG.CONTACT + "\nTotal Units\t6\n", got)

LONG = "Students complete 24 units with a grade of C or better in each course. " * 4 + "Write to pat.example@college.edu before the term begins."
got = through(lambda: print(LONG))
check("a long paragraph keeps its text and loses the address alone", got == LONG.replace("pat.example@college.edu", LOG.ADDRESS) + "\n", got)

ROW = {"n": 3, "url": "https://college.edu/a", "links": ["mailto:pat.example@college.edu", "mailto:pat%40college.edu"]}
got = through(lambda: print(json.dumps(ROW)))
check("a line of JSON still parses, with no address in it", json.loads(got)["url"] == ROW["url"] and "college.edu\"]" not in got and "pat" not in got, got)

for keep in ("5 @ 3 units", "https://medium.com/@college", "BIOL C1000, 1, 4, 5", "Meet @ noon, Room 5"):
    check("%r is no address and stands" % keep, through(lambda: print(keep)) == keep + "\n")



def pieces():
    for x in ("Pat Example, pat.example", "@college", ".edu"):
        print(x, end="", flush=True)
    print("\n" + COURSE)
    sys.stdout.writelines(["Lee Example lee.", "example@college.edu\n", COURSE + "\n"])
    print("Kim Example kim.example@college.edu", end="")


got = through(pieces)
check("a line printed in pieces is read whole, flushed or not, and so is a last line with no newline",
      got == "\n".join([LOG.CONTACT, COURSE] * 2 + [LOG.CONTACT]), got)
err = io.StringIO()
with contextlib.redirect_stderr(err):
    through(lambda: print("Pat Example pat.example@college.edu", file=sys.stderr))
check("stderr goes the same way", err.getvalue() == LOG.CONTACT + "\n", err.getvalue())

was, seen = sys.stdout, CPR.read_plan
try:
    CPR.read_plan = lambda argv=None: print("Pat Example pat.example@college.edu\n" + COURSE) or 0
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        code = CPR.main(["plan.json"])
finally:
    CPR.read_plan = seen
check("the college page read writes its whole log this way, and hands back its own code", code == 0 and out.getvalue() == LOG.CONTACT + "\n" + COURSE + "\n", out.getvalue())
check("the log is the reader's own again afterwards", sys.stdout is was)

print("\n%s" % ("all passed" if not FAILS else "%d FAILED" % FAILS))
sys.exit(1 if FAILS else 0)
