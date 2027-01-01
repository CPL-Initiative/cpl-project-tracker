#!/usr/bin/env python3
"""The College Courses list follows its sources by itself (kb/_build_coci_lookup.py, on the daily build since S881).

What can go wrong with a list that rebuilds every night, each held here on a small tree built by the real script:
  (1) false rows: the College of the Desert's courses the export files under Citrus College too leave, and the Desert
      course takes the title live COCI shows;
  (2) NULL taken for a control number: 44 courses stood on Work Experience (WEXP M1001) because one of them belongs there;
  (3) one number over several courses: each takes its own common course and its own description, never another's;
  (4) the common course is the one every page shows; a minted M-ID stands only for a course the site's file does not list;
  (5) a night with the same rows writes no file, and a moved course changes its own row and nothing else;
  (6) a source that came back short writes nothing and says why;
  (7) the step stands in the daily build, and what it writes is committed and served;
  (8) the scripts that read the list find each course's own text, category and common course.
Run: python3 tests/coci_lookup_build_test.py"""
import contextlib
import datetime
import glob
import io
import json
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _build_coci_lookup as B  # noqa: E402
import course_list as C  # noqa: E402
from openpyxl import Workbook  # noqa: E402

fails = 0


def check(ok, label, got=None):
    global fails
    fails += 0 if ok else 1
    print(("ok   " if ok else "FAIL ") + label + ("" if ok or got is None else ": " + str(got)[:400]))


tree = tempfile.mkdtemp(prefix="coci_lookup_build_")
at = lambda *p: os.path.join(tree, *p)
os.makedirs(at("kb", "reference"))

# ── the sources ──
CREDIT, SJ, DESERT, CITRUS = "Credit Course", "San Jose City College", "College of the Desert", "Citrus College"


def course(college, number, subject, num, title, text=None, ccn=None):
    return [college, number, subject, num, title, 3, CREDIT, CREDIT, "1501.00: English", None, text, ccn]


EXPORT = [
    course("Alpha College", "CCC000000001", "ENGL", "1A", "College Composition", "Students write essays.", "ENGL C1000"),
    course("Alpha College", "CCC000000002", "ENGL", "1B", "Literature", "Students read novels."),
    course("Alpha College", "CCC000000003", "MATH", "10", "Learnerâ€™s Statistics", "Data and chance."),
    course("Ca\u00c3\u00b1ada College", "CCC000000004", "ART", "5", "Drawing", "Line and tone."),
    # no number, said four ways
    course("Compton College", "NULL", "COSM", "95", "Cosmetology Work Experience", "Work in a salon."),
    course("Alpha College", "null", "COUN", "6", "College Success", "Study skills."),
    course("Alpha College", "NULL", "THTR", "193", "Rehearsal"),
    course("Alpha College", None, "BIO", "30", "Field Biology", "Plants and animals."),
    # one number over several courses
    course(SJ, "CCC000591769", "KIN", "10A", "Soccer I", "First steps in soccer."),
    course(SJ, "CCC000591769", "KIN", "10B", "Soccer II", "More soccer."),
    course(SJ, "CCC000591769", "KIN", "10C", "Soccer III"),
    course(SJ, "CCC000000007", "WEE", "1", "Work Experience", "One text for both."),
    course(SJ, "CCC000000007", "WEE", "2", "Work Experience", "One text for both."),
    # the Desert's courses, filed under Citrus too: the first two pinned, the third not
    course(CITRUS, "CCC000000011", "ARCH", "202", "Second Year Design 2", "Studio."),
    course(DESERT, "CCC000000011", "ARCH", "202", "Architectural Design Fundamentals 4", "Studio."),
    course(CITRUS, "CCC000000012", "MUS", "2", "Music Theory II"),
    course(DESERT, "CCC000000012", "MUS", "2", "Music Theory II"),
    course(CITRUS, "CCC000000013", "CM", "1", "Construction"),
    course(DESERT, "CCC000000013", "CM", "1", "Construction"),
] + [course("Small College", "CCC0000020%02d" % i, "HIST", str(i), "History %d" % i, "Era %d." % i) for i in range(20)] \
  + [course("Filler College", "CCC000003%03d" % i, "PE", str(i), "Fitness %d" % i, "Level %d." % i) for i in range(800)] \
  + [course(CITRUS, "CCC000004%03d" % i, "ENG", str(i), "Essay %d" % i, "Form %d." % i) for i in range(20)]


def export(rows, day="20260521"):
    book = Workbook()
    book.active.title = "%s Course List from MAP" % day
    book.active.append(C.COLUMNS)
    for r in rows:
        book.active.append(r)
    book.save(at(*B.SHEET.split("/")))


def put(rel, doc):
    with open(at(*rel.split("/")), "w", encoding="utf-8") as f:
        f.write(doc if isinstance(doc, str) else json.dumps(doc, ensure_ascii=False))


export(EXPORT)
with open(at("kb", "reference", "course_list_additions.csv"), "w", encoding="utf-8") as f:
    f.write(",".join(C.COLUMNS + C.EXTRA) + "\n")
    f.write("Alpha College,CCC000000009,STAT,C1000,Introduction to Statistics,4,Credit Course,,1701.00,,,STAT C1000,STAT C1000,"
            "CCC000000003,common course number,95,,Program Course File 2026-07-16\n")
put("kb/reference/coci_false_college_rows.json", {"rows": [{"control_number": "CCC000000011"}, {"control_number": "CCC000000012"}]})
member = lambda college, number, subject, num: {"college": college, "control_number": number, "subject": subject, "course_number": num}
put("kb/coci_minted_memberships.json", {"memberships": {
    "WEXP M1001": [member("Compton College", "NULL", "COSM", "95"), member(SJ, "CCC000000007", "WEE", "1")],
    "MATH M1001": [member("Alpha College", "CCC000000003", "MATH", "10")]}})
put("kb/coci_minted_singletons.json", {"courses": {
    "COUN M9001": member("Alpha College", "NULL", "COUN", "6"), "ENGL M9001": member("Alpha College", "CCC000000001", "ENGL", "1A"),
    "BIOL M9001": member("Alpha College", "", "BIO", "30")}})
# The site's file. COUN M9001 was merged into COUN M1001 since it was minted (the curation below), and ENGL 1A moved.
NAMES = ["Alpha College", SJ, "Ca\u00f1ada College", DESERT, CITRUS, "Small College", "Filler College", "San Jose City College "]
site = {"ENGL M1001": [[0, "CCC000000001", "ENGL 1A"], [5, "CCC000002001", "HIST 1"]], "ENGL M1002": [[0, "CCC000000002", "ENGL 1B"]],
        "COUN M1001": [[5, "CCC000002002", "HIST 2"]],
        "KINE M1001": [[1, "CCC000591769", "KIN 10A"], [5, "CCC000002003", "HIST 3"], [5, "CCC000002004", "HIST 4"]],
        "KINE M1002": [[1, "CCC000591769", "KIN 10B"]], "KINE M1003": [[7, "CCC000591769", "KIN 10C"]],
        "WEXP M1001": [[1, "CCC000000007", "WEE 1"], [1, "CCC000000007", "WEE 2"]], "ARTS M1001": [[2, "CCC000000004", "ART 5"]],
        "ARCH M1001": [[3, "CCC000000011", "ARCH 202"]], "STAT C1000": [[0, "CCC000000009", "STAT C1000"]]}


def write_site(doc):
    put("unified_courses_members.js", "// built\nwindow.CPL_UC_MEMBERS = " + json.dumps({"colleges": NAMES, "members": {
        k: [{"c": c, "cn": n, "n": code, "t": ""} for c, n, code in v] for k, v in doc.items()}}) + ";\n")


write_site(site)
put("kb/coci_curation.json", {"curations": {"COUN M9001": {"merge_into": "COUN M1001"}}})


def run(*args):
    """(exit code, what it said) for one run of the script on the tree."""
    out, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        code = B.main(["--root", tree, *args])
    return code, out.getvalue() + err.getvalue()


def files():
    """{name: (bytes, when it was written)} of every file the script writes."""
    return {os.path.basename(p): (open(p, "rb").read(), os.stat(p).st_mtime_ns)
            for p in glob.glob(at("coci_lookup_*.js")) + glob.glob(at("cpl_coci_course_keys.js"))}


def rows():
    doc = B.read_js(at(B.LIST))
    return {(doc["colleges"][r[0]], r[2] + " " + r[3]): r for r in doc["rows"]}


text = lambda college, code: C.text_of(C.texts(tree), college, rows()[(college, code)][1], code)

code, said = run("--dry-run")
check(code == 0 and not files(), "a dry run says what would change and writes nothing", said)
code, said = run()
got = rows()
check(code == 0 and len(got) == len(EXPORT) + 1 - 2, "the first build lists every course of the export and the one added, less the two false copies", (code, len(got), said))

# ── (1) the false rows ──
check((CITRUS, "ARCH 202") not in got and (CITRUS, "MUS 2") not in got and (DESERT, "MUS 2") in got, "(1) a pinned Citrus copy of a Desert course is not listed")
check(got[(DESERT, "ARCH 202")][4] == "Second Year Design 2", "(1) the Desert course takes the title live COCI shows", got[(DESERT, "ARCH 202")])
check((CITRUS, "CM 1") in got and "1 more numbers are filed under both colleges and not pinned" in said, "(1) a pair that is not pinned keeps both rows, and the run says so", said)
keys = B.read_js(at(B.KEYS))
check("ARCH 202.00" not in keys["keys"].get(str(keys["colleges"].index(CITRUS)), []), "(1) CPL Pathways' course keys lose the copy too")

# ── (2) no number ──
none = [("Compton College", "COSM 95"), ("Alpha College", "COUN 6"), ("Alpha College", "THTR 193"), ("Alpha College", "BIO 30")]
check([got[k][1] for k in none] == [""] * 4, "(2) NULL in any case, and a blank, are no control number", [got[k][1] for k in none])
check([got[k][10] for k in none] == ["WEXP M1001", "COUN M1001", "", "BIOL M9001"],
      "(2) a course with no number joins its common course by its college and code alone, and stands on none where neither names it", [got[k][10] for k in none])
check(text("Compton College", "COSM 95") == "Work in a salon." and text("Alpha College", "THTR 193") == "" and text("Alpha College", "BIO 30") == "Plants and animals.",
      "(2) each shows its own description, or none")
check([C.numbered(v) for v in (None, "", " null ", "Null", "n/a", "NONE", " ccc000000001 ")] == [""] * 6 + ["CCC000000001"], "(2) the one reader of a number folds them all")

# ── (3) one number, several courses ──
check([got[(SJ, "KIN 10" + x)][10] for x in "ABC"] == ["KINE M1001", "KINE M1002", "KINE M1003"],
      "(3) each course under one number stands on the common course that lists its own code", [got[(SJ, "KIN 10" + x)][10] for x in "ABC"])
check([text(SJ, "KIN 10" + x) for x in "ABC"] == ["First steps in soccer.", "More soccer.", ""],
      "(3) each shows its own description; the one with none never shows another's", [text(SJ, "KIN 10" + x) for x in "ABC"])
found = C.texts(tree)
check("CCC000591769" not in found and found.get("CCC000000007") == "One text for both." and found.get("CCC000000001") == "Students write essays.",
      "(3) the number stays the key wherever it singles out its text, so the files barely change")
with open(os.path.join(ROOT, "tests", "fixtures", "course_text_keys.json"), encoding="utf-8") as f:
    vectors = json.load(f)
bad = [x for x in vectors["cases"] + vectors["no_number"] if C.own_key(x["college"], x["number"], x["subject"] + " " + x["course_number"]) != x["key"]]
check(not bad and len(vectors["cases"]) >= 3, "(3) an own key is written as the two pages write it (tests/coci_list_sources.test.js)", bad)

# ── (4) the common course every page shows ──
check(got[("Alpha College", "ENGL 1A")][10] == "ENGL M1001", "(4) a course that moved since it was minted stands where the site shows it", got[("Alpha College", "ENGL 1A")])
check(got[("Ca\u00c3\u00b1ada College", "ART 5")][10] == "ARTS M1001", "(4) a college the export misspells still joins by its name")
check(got[("Alpha College", "MATH 10")][10] == "MATH M1001" and got[("Alpha College", "STAT C1000")][10] == "STAT C1000", "(4) the minted M-ID stands for a course the site's file does not list; an official number shows as itself")
ids = C.minted_ids(tree)
check(C.minted_of(ids, "Alpha College", "CCC000000001", "ENGL 1A") == "ENGL M9001" and C.minted_of(ids, "Alpha College", "CCC000000009", "STAT C1000") == "MATH M1001"
      and C.minted_of(ids, "Alpha College", "NULL", "COUN 6") == "COUN M9001", "(4) a script that feeds the site's own build still reads the minted M-ID")
doc = B.read_js(at(B.LIST))
check(doc["_as_of"] == "2026-05-21", "(4) the list carries the day of COCI's export, from the export itself", doc.get("_as_of"))
check(got[("Alpha College", "MATH 10")][4] == "Learner\u2019s Statistics", "(4) a garbled title is read as written")

# ── (5) only what changed is written ──
before = files()


class Later(datetime.date):
    @classmethod
    def today(cls):
        return cls(2030, 1, 1)


B.date, real = Later, B.date
code, said = run()
check(code == 0 and files() == before and "nothing changed" in said, "(5) another day with the same rows writes no file", said)
site["ENGL M1001"], site["ENGL M1002"] = site["ENGL M1001"][1:], site["ENGL M1002"] + site["ENGL M1001"][:1]
write_site(site)
was, (code, said), now = rows(), run(), rows()
after = files()
check(code == 0 and [n for n in after if after[n] != before[n]] == [B.LIST], "(5) a moved course writes the list alone: no description file, no course keys", [n for n in after if after[n] != before[n]])
check([k for k in now if now[k] != was[k]] == [("Alpha College", "ENGL 1A")] and now[("Alpha College", "ENGL 1A")][10] == "ENGL M1002"
      and "came 0, left 0, changed 1 (common course 1)" in said, "(5) its row alone changes, and the run counts it", said)
B.date = real
before = files()
EXPORT[1][10] = "Students read novels and plays."
export(EXPORT)
code, said = run()
after = files()
check(code == 0 and [n for n in after if after[n] != before[n]] == [B.TEXTS % "E"], "(5) a new description writes its own letter's file alone", [n for n in after if after[n] != before[n]])

# ── (6) the guard ──
names = lambda college, n: [r for r in EXPORT if not (r[0] == college and int(re.sub(r"\D", "", r[3])) < n)]


def refused(label, *words):
    before = files()
    code, said = run()
    check(code == 3 and files() == before and all(w in said for w in words), label, (code, said))


export(names("Small College", 3))
refused("(6) a college that would lose 3 of its 20 courses stops the write, and is named", "REFUSED", "Small College would lose 3 of its 20 courses", "Small College loses 3 of its 20 courses (15.0%)")
export(names("Filler College", 5))
refused("(6) so do 5 of 858 courses in all, though no college loses a tenth", "5 of 858 courses would leave at once, more than 0.5%")
export([r[:10] + [None] + r[11:] for r in EXPORT])
refused("(6) an export whose descriptions came back blank stops the write", "descriptions would leave at once")
export(EXPORT)
put("unified_courses_members.js", "window.CPL_UC_MEMBERS = " + json.dumps({"colleges": NAMES, "members": {}}) + ";\n")
minted = dict(json.load(open(at("kb", "coci_minted_singletons.json"), encoding="utf-8"))["courses"])
put("kb/coci_minted_singletons.json", {"courses": dict(minted, **{"KINE M9%03d" % i: member("Filler College", "CCC000003%03d" % i, "PE", str(i)) for i in range(50)})})
refused("(6) a short file of common courses stops the write, though no course leaves", "courses are missing from unified_courses_members.js")
write_site(site)
put("kb/coci_minted_singletons.json", {"courses": minted})
# A handful of courses may leave, and a meant loss is named by the export that brings it.
export(names("Filler College", 4))
code, said = run()
check(code == 0 and ("Filler College", "PE 1") not in rows() and "Filler College loses 4 of its 800 courses (0.5%)" in said, "(6) four courses may leave, and the run names their college", said)
export(names("Small College", 5), "20270601")
refused("(6) a new export is held to the same limits")
B.LOSS_OK = {"2027-06-01": "a test"}
code, said = run()
check(code == 0 and B.read_js(at(B.LIST))["_as_of"] == "2027-06-01", "(6) an export named in LOSS_OK passes", said)
export(names("Small College", 12), "20270601")
refused("(6) its name counts once: the same export may not lose more the next night", "Small College would lose 7 of its 15 courses")
B.LOSS_OK = {}

# ── (8) the scripts that read the list, on the first build's courses ──
import _audit_cid_claims as CLAIMS  # noqa: E402
import _build_subject_courses as SUBJECTS  # noqa: E402
import _ccr_desc_signal as SIGNAL  # noqa: E402
import _pile_mint_dryrun as PILE  # noqa: E402

pile = PILE.pile_of(PILE.lookup_courses(doc), PILE.holders({"WEXP M1001": [{"cn": "NULL", "n": "COSM 95"}], "ENGL M1001": [{"cn": "CCC000000001", "n": "ENGL 1A"}]}), set())
left = {(c["college"], c["subj"] + " " + c["num"]) for c in pile}
check(("Alpha College", "THTR 193") in left and not left & {("Alpha College", "COUN 6"), ("Compton College", "COSM 95"), ("Alpha College", "ENGL 1A")},
      "(8) a course with no number waits for a common course only where the list names none")
soccer = [member(SJ, "CCC000591769", "KIN", "10" + x) for x in "ABC"]
check([SIGNAL.record_text("KINE M1", {}, {"KINE M1": [m]}, found) for m in soccer] == ["First steps in soccer.", "More soccer.", ""],
      "(8) an audit reads each course's own description under a shared number")
check([CLAIMS.member_text(found, [SJ], {"c": 0, "cn": "CCC000591769", "n": "KIN 10" + x}) for x in "ABC"] == ["First steps in soccer.", "More soccer.", ""],
      "(8) so does the C-ID claim audit")
cats = SUBJECTS.read_categories(ROOT)
SF = "City College of San Francisco"
check(cats.get(SUBJECTS.category_key(SF, "NULL", "TRST 3331")) == "Elementary and Secondary Basic Skills"
      and cats.get(SUBJECTS.category_key("Santa Barbara City College", None, "PHOWNC201")) == "Workforce Preparation" and "NULL" not in cats,
      "(8) a noncredit course with no number keeps its own category, never another's", cats.get("NULL"))

# ── (7) the daily build ──
with open(os.path.join(ROOT, "scripts", "daily_build.sh"), encoding="utf-8") as f:
    build = f.read()
steps = re.findall(r'^step "([^"]+)"[^\n]*<<\'STEP\'\n(.*?)^STEP$', build, re.M | re.S)
runs = [i for i, (_, body) in enumerate(steps) if re.search(r"^\s*python3 kb/_build_coci_lookup\.py\b", body, re.M)]
order = [name for name, _ in steps]
check(len(runs) == 1 and order[runs[0] - 1] == "Run dashboard pipeline", "(7) the daily build makes the list once, right after the pipeline that decides each common course", [order[i - 1:i + 1] for i in runs])
readers = ("_build_cid_pattern_folds.py", "_audit_cid_claims.py", "_build_not_applicable.py", "_closest_mid.py", "_build_subject_courses.py", "_statewide_subject_codes.py",
           "_held_subject_codes.py", "_build_local_subject_recommendations.py", "_build_local_subject_titles.py", "_mid_readiness.py", "_ccr_seed_recheck_dryrun.py")
late = [r for r in readers if min([i for i, (_, body) in enumerate(steps) if "python3 kb/" + r in body] or [-1]) <= (runs or [999])[0]]
check(not late, "(7) every step that reads the list runs after it", late)
body = steps[runs[0]][1] if runs else ""
check("git checkout -- coci_lookup_data.js cpl_coci_course_keys.js 'coci_lookup_desc_*.js'" in body and "::error" in body, "(7) a failed run puts the night's files back, and says so")
with open(os.path.join(ROOT, ".github", "workflows", "daily-dashboard.yml"), encoding="utf-8") as f:
    staged = set(re.findall(r"[\w./-]+\.js\b", re.sub(r"\\\n\s*", " ", f.read())))
with open(os.path.join(ROOT, ".github", "pages_allowlist.txt"), encoding="utf-8") as f:
    served = {line.split(None, 1)[1].strip() for line in f if line.startswith("publish")}
made = {B.LIST, B.KEYS} | {B.TEXTS % B.shard_key(r[B.SUBJ]) for r in B.read_js(os.path.join(ROOT, B.LIST))["rows"]}
there = set(subprocess.run(["git", "-C", ROOT, "ls-files", "coci_lookup_desc_*.js"], capture_output=True, text=True).stdout.split())
check(len(made) > 20 and made - staged == set() and there - staged == set(), "(7) the night's commit takes every file the list needs", sorted((made | there) - staged))
check(made - served == set(), "(7) and the site serves each", sorted(made - served))

print("\n%s" % ("ALL PASS" if not fails else "%d FAILED" % fails))
sys.exit(1 if fails else 0)
