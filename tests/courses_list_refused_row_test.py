#!/usr/bin/env python3
"""A night that leaves the College Courses list as it was says so in one dated hunt row (S881; COBIx on #6109, item 4).

Until then the one trace of a refused or failed rebuild was an error line in that night's log. Each way the silence could
come back is held here, on the real guard, the real step of scripts/daily_build.sh and the real hunt builder:
  (1) a refused night gives one row, with its dates, the guard's own sentences and the courses they count;
  (2) a second refused night keeps the first night's date;
  (3) a good night takes the row away, and a file that says null already keeps its bytes;
  (4) a crash is on file too: an error, an import that fails, a kill. The step puts the list's files back and leaves the
      night's file alone, and a refusal keeps the guard's words;
  (5) a dry run writes nothing;
  (6) the night's commit carries the file, the hunt rows are built after the list, and the site does not serve the file;
  (7) the count follows every sentence the guard can say;
  (8) a file that cannot be read gives one row that says so, and every other hunt is still built.
Run: python3 tests/courses_list_refused_row_test.py"""
import contextlib
import io
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import types
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _build_coci_lookup as B  # noqa: E402
import _collect_hunts as H  # noqa: E402
import courses_list_night as N  # noqa: E402

ID = "hunt-courses-college-courses-list-refused"
fails = 0


def check(ok, label, got=None):
    global fails
    fails += 0 if ok else 1
    print(("ok   " if ok else "FAIL ") + label + ("" if ok or got is None else ": " + str(got)[:500]))


def read(*p):
    with open(os.path.join(*p), encoding="utf-8") as f:
        return f.read()


# The hunt builder over a tree with no college in its queue, so the one row it can build is this one.
H._scheduler = lambda: types.SimpleNamespace(VERDICTS=set(), queue=lambda kb: ([], None), ledger=lambda kb: {},
                                             reread_gains=lambda kb: {}, _record_codes=lambda kb: (lambda slugs: {}))


def hunts(root):
    return H.build(root)["rows"]


def on_file(root):
    return json.loads(read(root, *N.FILE.split("/")))["refused"]


# ── the nights, by the real builder: its guard, its write and its exit code ──
tree = tempfile.mkdtemp(prefix="courses_list_night_")
os.makedirs(os.path.join(tree, "kb", "status"))
N.put(tree, None)
null = open(os.path.join(tree, N.FILE), "rb").read()
SMALL, LARGE = "Small College", "Large College"


def courses(small=range(20), large=range(800)):
    return [[0, "CCC0000010%02d" % i, "HIST", str(i), "History %d" % i, 3, "C", "", "", "", ""] for i in small] \
        + [[1, "CCC000002%03d" % i, "PE", str(i), "Fitness %d" % i, 1, "C", "", "", "", ""] for i in large]


def night(day, rows, *args):
    """(exit code, what it said) of one night's run over `rows`, the courses its sources give that night."""
    listed = {"_built_at": day, "_as_of": "2026-05-21", "colleges": [SMALL, LARGE], "rows": rows}
    B.build = lambda root: (listed, {"_built_at": day, "keys": len(rows)}, {"H": {"CCC000001000": "Era 0."}}, Counter())
    N.today = lambda: day
    said = io.StringIO()
    with contextlib.redirect_stdout(said), contextlib.redirect_stderr(said):
        code = B.main(["--root", tree, *args])
    return code, said.getvalue()


code, said = night("2027-01-02", courses())
check(code == 0 and open(os.path.join(tree, N.FILE), "rb").read() == null and hunts(tree) == [], "a night that writes the list leaves null and no row", (code, said))

ONE = "Small College would lose 3 of its 20 courses, more than 10%"
code, said = night("2027-01-03", courses(small=range(3, 20)))
check(code == 3 and on_file(tree) == {"first_on": "2027-01-03", "last_on": "2027-01-03", "kind": "refused", "why": [ONE]},
      "(1) a refused night is on file with its date and the guard's own sentence", (code, on_file(tree)))
rows = hunts(tree)
row = rows[0] if rows else {}
check(len(rows) == 1 and (row.get("id"), row.get("area"), row.get("pillar"), row.get("owner"), row.get("college")) == (ID, "courses", "Build", "COBI (the nightly build)", "Statewide"),
      "(1) it gives one row, a build item for COBI", rows)
check((row.get("found_on"), row.get("recheck_on")) == ("2027-01-03", "2027-01-04"), "(1) found that night, rechecked the next day", row)
check(row.get("reason") == "The daily build of 2027-01-03 refused to write the College Courses list: %s. The list keeps the courses of the last good build." % ONE,
      "(1) the reason is the guard's sentence, in plain words", row.get("reason"))
check(row.get("frees") == {"n": 3, "what": "courses"} and row.get("leaves_when") == "The next nightly build that writes the list, or finds nothing to write, takes this row away.",
      "(1) it counts the courses the guard names, and says what takes it away", (row.get("frees"), row.get("leaves_when")))

code, said = night("2027-01-04", courses(small=range(3, 20), large=range(5, 800)))
rows = hunts(tree)
check(code == 3 and len(rows) == 1 and (rows[0]["found_on"], rows[0]["recheck_on"], rows[0]["frees"]["n"]) == ("2027-01-03", "2027-01-05", 8)
      and on_file(tree)["first_on"] == "2027-01-03" and on_file(tree)["last_on"] == "2027-01-04",
      "(2) a second refused night keeps the first night's date and moves the recheck", (code, rows))
check("8 of 820 courses would leave at once" in rows[0]["reason"] and ONE in rows[0]["reason"], "(2) the row gives that night's reasons, every one", rows[0]["reason"])

was = open(os.path.join(tree, N.FILE), "rb").read()
code, said = night("2027-01-05", courses(small=range(3, 20)), "--dry-run")
check(code == 3 and open(os.path.join(tree, N.FILE), "rb").read() == was, "(5) a dry run that refuses leaves the night's file alone", code)
code, said = night("2027-01-05", courses(), "--dry-run")
check(code == 0 and open(os.path.join(tree, N.FILE), "rb").read() == was, "(5) so does one that passes", code)

code, said = night("2027-01-05", courses())
check(code == 0 and "nothing changed" in said and open(os.path.join(tree, N.FILE), "rb").read() == null and hunts(tree) == [],
      "(3) a night that finds nothing to write takes the row away", (code, said))
stamp = os.stat(os.path.join(tree, N.FILE)).st_mtime_ns
code, said = night("2027-01-06", courses(large=range(799)))
check(code == 0 and "wrote" in said and (open(os.path.join(tree, N.FILE), "rb").read(), os.stat(os.path.join(tree, N.FILE)).st_mtime_ns) == (null, stamp),
      "(3) the next good night writes the list and leaves a file that says null as it was", (code, said))
with open(os.path.join(tree, N.FILE), "w", encoding="utf-8") as f:
    f.write("<<<<<<< half a file")
code, said = night("2027-01-07", courses(large=range(799)))
check(code == 0 and open(os.path.join(tree, N.FILE), "rb").read() == null, "(3) a file that cannot be read is written new, and never stops the list", (code, said))
for name, text in {"half a file": "<<<<<<< half a file", "a night without its fields": '{"refused": {"kind": "refused"}}', "no night": "{}", "a list": "[]"}.items():
    with open(os.path.join(tree, N.FILE), "w", encoding="utf-8") as f:
        f.write(text)
    rows = hunts(tree)
    check(len(rows) == 1 and "cannot be read" in rows[0]["reason"] and rows[0]["found_on"] == N.today() and rows[0]["recheck_on"] > N.today()
          and rows[0]["frees"]["n"] == 0 and rows[0]["owner"], "(8) %s gives one row that says the record cannot be read" % name, rows)
N.put(tree, None)
check(hunts(tree) == [], "(8) the record written new takes the row away")

# ── the step itself, as the daily build runs it, in a scratch repository ──
build = read(ROOT, "scripts", "daily_build.sh")
steps = re.findall(r'^step "([^"]+)"[^\n]*<<\'STEP\'\n(.*?)^STEP$', build, re.M | re.S)
body = dict(steps).get("Rebuild the College Courses list", "")
LIST_FILES = {"coci_lookup_data.js": "yesterday's courses\n", "cpl_coci_course_keys.js": "yesterday's keys\n", "coci_lookup_desc_A.js": 'window.CPL_COCI_DESC["A"] = {};\n'}


def step(builder, had=None):
    """(exit code, the log, the night's file, the hunt rows, the list's files that changed) of the step with `builder` in the real one's place."""
    repo = tempfile.mkdtemp(prefix="courses_list_step_")
    try:
        os.makedirs(os.path.join(repo, "kb", "status"))
        shutil.copy(os.path.join(ROOT, "kb", "courses_list_night.py"), os.path.join(repo, "kb"))
        for name, text in {"kb/_build_coci_lookup.py": builder, **LIST_FILES}.items():
            with open(os.path.join(repo, name), "w", encoding="utf-8") as f:
                f.write(text)
        N.put(repo, had)
        git = lambda *a: subprocess.run(["git", "-C", repo, "-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", *a], check=True, capture_output=True)
        git("init", "-q"), git("add", "-A"), git("commit", "-q", "-m", "yesterday")
        got = subprocess.run(["bash", "-e", "-c", body], cwd=repo, capture_output=True, text=True)
        return got.returncode, got.stdout + got.stderr, on_file(repo), hunts(repo), [n for n, text in LIST_FILES.items() if read(repo, n) != text]
    finally:
        shutil.rmtree(repo, ignore_errors=True)


HALF = "open('coci_lookup_data.js', 'w').write('half a list')\n"
day = subprocess.run([sys.executable, "-c", "import courses_list_night as N; print(N.today())"], cwd=os.path.join(ROOT, "kb"), capture_output=True, text=True).stdout.strip()
code, log, held, rows, moved = step(HALF + "{}['College']\n")
check(code == 0 and held == {"first_on": day, "last_on": day, "kind": "failed", "why": ["KeyError: 'College'"]}, "(4) an error is on file, in its own words", (code, held, log))
check(len(rows) == 1 and rows[0]["reason"] == "The daily build of %s failed to write the College Courses list: KeyError: 'College'. The list keeps the courses of the last good build." % day
      and rows[0]["frees"] == {"n": 0, "what": "courses"}, "(4) and gives the row", rows)
check(moved == [], "(4) the step puts the list's files back and leaves the night's file alone", moved)
check("Traceback" in log and "::error title=College Courses list not rebuilt" in log, "(4) the log keeps the whole error and the error line", log)
code, log, held, rows, moved = step("import no_such_module\n", {"first_on": "2026-12-30", "last_on": "2026-12-31", "kind": "refused", "why": [ONE]})
check(code == 0 and (held["first_on"], held["last_on"], held["kind"], held["why"]) == ("2026-12-30", day, "failed", ["ModuleNotFoundError: No module named 'no_such_module'"]),
      "(4) an import that fails is on file, after a refused night, with the first night's date", (code, held, log))
code, log, held, rows, moved = step("import os\nos.kill(os.getpid(), 9)\n")
check(code == 0 and held and (held["kind"], held["why"]) == ("failed", ["exit code 137, with no error message"]) and len(rows) == 1, "(4) so is a run that is killed with no word", (code, held, log))
code, log, held, rows, moved = step("import os\nopen(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'kb', 'reference', 'gone.xlsx'))\n")
check(held and held["why"] == ["FileNotFoundError: [Errno 2] No such file or directory: 'kb/reference/gone.xlsx'"], "(4) a path reads from the repository, never from the machine the build ran on", held)
REFUSES = """import sys
from collections import Counter
sys.path.insert(0, %r)
import _build_coci_lookup as B
row = lambda i: [0, "CCC%%09d" %% i, "HIST", str(i), "History", 3, "C", "", "", "", ""]
doc = lambda n: {"_as_of": "2026-05-21", "colleges": ["Small College"], "rows": [row(i) for i in range(n)]}
B.write_js("coci_lookup_data.js", "window.CPL_COCI_LOOKUP = ", doc(20))
B.build = lambda root: (doc(17), {}, {}, Counter())
sys.exit(B.main(["--root", "."]))
""" % os.path.join(ROOT, "kb")
code, log, held, rows, moved = step(REFUSES)
check(code == 0 and held and held["kind"] == "refused" and ONE in held["why"] and len(rows) == 1 and rows[0]["frees"]["n"] == 3 and moved == [],
      "(4) after a refusal the step keeps the guard's words", (code, held, log))
code, log, held, rows, moved = step("print('wrote nothing')\n")
check(code == 0 and held is None and rows == [] and "::error" not in log, "(4) a good run leaves no night on file and no error line", (code, held, log))

# ── (6) what carries it ──
at = {name: i for i, (name, _) in enumerate(steps)}
late = [i for i, (_, text) in enumerate(steps) if re.search(r"^\s*python3 kb/_collect_hunts\.py\b", text, re.M)]
check(len(late) == 1 and late[0] > at["Rebuild the College Courses list"], "(6) the daily build makes the hunt rows once, after the list", late)
workflow = read(ROOT, ".github", "workflows", "daily-dashboard.yml")
stage = workflow[workflow.index("          stage() {"):workflow.index("\n          }\n", workflow.index("          stage() {"))]
check(re.search(r"^\s*git add %s\b" % re.escape(N.FILE), stage, re.M), "(6) the night's commit takes the file")
check("withhold " + N.FILE in read(ROOT, ".github", "pages_allowlist.txt").splitlines(), "(6) the site serves the row, never the file")
doc = json.loads(read(ROOT, *N.FILE.split("/")))
check(list(doc) == ["_about", "refused"] and (doc["refused"] is None or list(doc["refused"]) == ["first_on", "last_on", "kind", "why"]), "(6) the committed file holds its one shape", list(doc))

# ── (7) the count, on each sentence of the real guard ──
guard = lambda left=0, lost=(), minted=0, texts=100000: B.refusals({"left": left, "lost": dict(lost)}, 142084, "a", "a", 142084, minted, 100000, texts)
CASES = [("the whole list", guard(left=900), 900), ("one college inside it", guard(left=900, lost=[(SMALL, [60, 200])]), 900),
         ("two colleges alone", guard(left=90, lost=[(SMALL, [60, 200]), (LARGE, [30, 250])]), 90), ("over a thousand", guard(left=1030, lost=[(LARGE, [1030, 2000])]), 1030),
         ("the site's file of common courses", guard(minted=1234), 1234), ("descriptions, which are no courses", guard(texts=90000), 0), ("nothing", guard(), 0)]
check(all(why for name, why, _ in CASES[:-1]), "(7) the guard speaks in every case but the last", [why for _, why, _ in CASES])
off = [(name, why, H.courses_named(why), want) for name, why, want in CASES if H.courses_named(why) != want]
check(not off, "(7) the row counts the courses each of its sentences counts", off)

print("\n%s" % ("ALL PASS" if not fails else "%d FAILED" % fails))
sys.exit(1 if fails else 0)
