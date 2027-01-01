#!/usr/bin/env python3
"""Grossmont College's course outlines, read from the Word files the curriculum committee's page links (S881).

257 courses of Grossmont's Active programs held neither SLOs nor objectives on 2027-01-01, and the committee's page links
a Word outline for most of them. kb/_course_outcomes_word.py reads the file and its two lists.

WHAT THIS GUARDS:
  (1) a file's lists are filed only for the course the file itself names: some links open another course's outline, and
      one outline can name several courses (BUS 265 A-B-C-D);
  (2) the two lists, one line an item, in each way the files mark them (a letter, a dash, no mark): the lead and the
      running head are no item, objectives end at the next numbered part, and the closing lines, which name the board's
      date or staff, never reach a list;
  (3) the file is asked for once, politely: a refusal stops the read, and a file that gives no text says so;
  (4) the marks: the same flags and confidence the read of December 10 gave this archive, on each of its rows;
  (5) the rows of the filed reads: each course once, every empty row with its reason, no page words, no staff line, and
      the same lists as the read of December 10 where both read the same file;
  (6) the load: a later reread of a file stands in for the earlier one, each row carries the marks, and a link that opens
      another course's outline is named, never loaded;
  (7) the programs that open an older .doc file are installed for every read that names the college, alone or among others.
Run: python3 tests/grossmont_word_outlines_test.py
"""
import glob
import hashlib
import io
import json
import os
import re
import subprocess
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _course_outcomes_word as W  # noqa: E402

BASE = "https://www.grossmont.edu/faculty-staff/curriculum-committee/course-outlines/_discipline/"
FAILS, N = [], [0]


def check(what, ok, got=None):
    N[0] += 1
    if not ok:
        FAILS.append(what)
    print(("ok   " if ok else "FAIL ") + what + ("" if ok or got is None else "  -- got %r" % (got,)))


def fp(items):
    return hashlib.md5("|".join(items).encode()).hexdigest()


def outline(head, objectives, slos, close="Revised and Approved by the Governing Board: 6/14/22\nReviewed by A. Person"):
    return "\n".join(["GROSSMONT COLLEGE", "", "COURSE OUTLINE OF RECORD", "", "Curriculum Committee Approval: 04/26/2022", head, "",
                      " 1.\tCourse Number\tCourse Title\tSemester Units", "\tABC 999\tnot the line that counts when the heading names the course\t3",
                      " 4.\tCourse Objectives", "\tThe student will:"] + objectives + [
                      " 5.\tInstructional Facilities", "\tStandard classroom.", "\t\tAddendum: Student Learning Outcomes",
                      "Upon completion of this course, our students will be able to do the following:"] + slos + [close, ""])


def one(text, code):
    return W.parse(text, code, fp)


print("(1) the course a file names")
for line, want in (("MUSIC 111 – THE HISTORY OF JAZZ", ["111"]), ("BUSINESS 265 A-B-C-D - INTERNATIONAL BUSINESS INTERNSHIP", ["265A", "265B", "265C", "265D"]),
                   ("COMPUTER SCIENCE AND INFORMATION SYSTEMS 072-DRONE SURVEYING AND MAPPING", ["72"]),
                   ("MEDIA COMMUNICATIONS 119B – RADIO STATION OPERATIONS 2", ["119B"]), ("CULINARY ARTS 160 –BANQUET SERVICE PRODUCTION", ["160"]),
                   ("MUSIC 164-165-264-265 – MUSICAL THEATRE ORCHESTRA", ["164", "165", "264", "265"]), ("MUSIC 120 - A STUDY OF JAZZ", ["120"]),
                   ("HISTORY 120 - 1865 TO THE PRESENT", ["120"]), ("THEATRE ARTS 111 A-D - REHEARSAL", ["111A", "111B", "111C", "111D"])):
    got = W.printed_courses(outline(line, ["\ta.\tList."], ["a.\tList."]))[0]
    check("%r names %s" % (line, want), got == want, got)
t = outline("", ["\ta.\tList the parts of a play."], ["a.\tPlay a part."]).replace("\tABC 999\tnot the line that counts when the heading names the course\t3",
                                                                            "\n\tTHTR 122 B\tTheatre Workshop\t1")
check("with no heading the row under Course Number names the course", W.printed_courses(t)[0] == ["122B"], W.printed_courses(t))
r = one(t, "THTR 112B")
check("another course's outline files no list and says which course it is",
      not r["outcomes"] and not r["objectives"] and "another course's outline" in r["why_none"] and "THTR 122 B" in r["why_none"], r.get("why_none"))
t = outline("BUSINESS 265 A-B-C-D - INTERNATIONAL BUSINESS INTERNSHIP", ["\ta.\tDraft a contract."], ["a.\tCarry out a contract."])
check("BUS 265A and BUS 265D are both the outline of 265 A-B-C-D", all(one(t, c)["outcomes"] == ["Carry out a contract."] for c in ("BUS 265A", "BUS 265D")))
check("BUS 265 and BUS 265E are not", not one(t, "BUS 265")["outcomes"] and not one(t, "BUS 265E")["outcomes"])
check("a file that names no course files no list", "no course number" in (one("A page\nof words", "MUS 111").get("why_none") or ""))
check("the code's spelling does not matter", W.number_of("CSIS 072") == W.number_of("CSIS 72") == "72" and W.number_of("THTR 122 B") == "122B")

print("(2) the two lists")
obj = ["       \ta.\tAnalyze simple charges.", "       \tb.\tPredict the path of a particle.", "PHYSICS 131 – FUNDAMENTALS OF PHYSICS\tpage 2", "       \tc.\tAnalyze circuits."]
slo = ["a.\tCalculate electric fields.", "b.\tCalculate the current in a circuit."]
r = one(outline("PHYSICS 131 – FUNDAMENTALS OF PHYSICS", obj, slo), "PHYC 131")
check("lettered items, the running head left out", r["objectives"] == ["Analyze simple charges.", "Predict the path of a particle.", "Analyze circuits."], r["objectives"])
check("the outcomes end at the closing lines", r["outcomes"] == ["Calculate electric fields.", "Calculate the current in a circuit."], r["outcomes"])
check("both leads are kept apart", (r["lead"] or "").startswith("Upon completion") and r["objectives_lead"] == "The student will:", (r["lead"], r["objectives_lead"]))
check("the headings as the outline prints them", (r["heading"], r["objectives_heading"]) == ("Student Learning Outcomes", "Course Objectives"))
r = one(outline("PHYSICS 131 – FUNDAMENTALS OF PHYSICS", ["\t\tAnalyze simple charges.", "\tc.\tPredict the path."], ["- Calculate fields.", "-\tCalculate currents."]), "PHYC 131")
check("an unmarked line and a dash are items too", r["objectives"] == ["Analyze simple charges.", "Predict the path."] and r["outcomes"] == ["Calculate fields.", "Calculate currents."],
      (r["objectives"], r["outcomes"]))
r = one(outline("MUSIC 290 – PIANO", ["\ta.\tPlay scales at a", "moderate to fast tempo (MM = 60-160).", "-", "b Perform assigned parts."], ["a.\tPlay."]), "MUS 290")
check("a wrapped line joins its item, an empty mark is none, and a letter with no period is a mark",
      r["objectives"] == ["Play scales at a moderate to fast tempo (MM = 60-160).", "Perform assigned parts."], r["objectives"])
r = one(outline("CSIS 070 – DRONE FLIGHT SCHOOL", ["\ta.\tFly."], ["a.\tLand."]).replace("Course Objectives\n\tThe student will:", "Course Objectives The student will:")
        .replace("Outcomes\nUpon", "Outcomes Upon"), "CSIS 70")
check("a heading that carries its lead on the same line", (r["objectives"], r["objectives_lead"], r["outcomes"]) == (["Fly."], "The student will:", ["Land."])
      and r["lead"].startswith("Upon completion"), r)
for close in ("Revised and Approved by the Governing Board: 5/21/19", "Approved by the Governing Board: 5/21/19", "Date approved by the Governing Board: December 14, 2021",
              "Submitted by A. Person", "Prepared by A. Person", "Originator: A. Person", "Department Chair: A. Person"):
    got = one(outline("MUSIC 111 – JAZZ", ["\ta.\tName styles."], ["a.\tName players."], close), "MUS 111")["outcomes"]
    check("the closing line %r is no outcome" % close, got == ["Name players."], got)
for item in ("Prepare, revise and perform a memorized role for a specific production.", "Revise a story in response to an editor's decisions.",
             "Reviewed works are compared by style."):
    got = one(outline("THEATRE ARTS 111 A – REHEARSAL", ["\ta.\tAct."], ["a.\t" + item]), "THTR 111A")["outcomes"]
    check("%r stays an outcome" % item[:44], got == [item], got)
r = one(outline("MUSIC 111 – JAZZ", ["\ta.\tName styles."], []).replace("Addendum: Student Learning Outcomes", ""), "MUS 111")
check("an outline with no outcomes heading keeps its objectives and says so", r["objectives"] and not r["outcomes"] and "no Student Learning Outcomes heading" in r["no_slos_why"], r)

print("(3) the file")


def docx(text, space="http://schemas.openxmlformats.org/wordprocessingml/2006/main"):
    esc = lambda s: s.replace("&", "&amp;").replace("<", "&lt;")
    body = "".join("<w:p><w:r>%s</w:r></w:p>" % "".join("<w:tab/>" if p == "\t" else "<w:t xml:space=\"preserve\">%s</w:t>" % esc(p)
                                                     for p in re.split(r"(\t)", ln) if p) for ln in text.split("\n"))
    b = io.BytesIO()
    with zipfile.ZipFile(b, "w") as z:
        z.writestr("word/document.xml", '<?xml version="1.0"?><w:document xmlns:w="%s"><w:body>%s</w:body></w:document>' % (space, body))
    return b.getvalue()


import college_files  # noqa: E402

said = [college_files.word_text(docx("One\ttwo\nthree", s)) for s in ("http://schemas.openxmlformats.org/wordprocessingml/2006/main",
                                                                     "http://purl.oclc.org/ooxml/wordprocessingml/main")]
check("both kinds of .docx give their text", said == ["One\ttwo\nthree"] * 2, said)
ANSWERS, ASKED = {}, []
college_files.fetch = lambda reader, url, timeout_ms=0: (ASKED.append(url), dict(ANSWERS[url], url=url))[1]
good, gone, no = BASE + "mus/111-mus-cor-2022-06-14.docx", BASE + "mus/gone.docx", BASE + "mus/no.docx"
ANSWERS[good] = {"status": 200, "access": "ok", "data": docx(outline("MUSIC 111 – THE HISTORY OF JAZZ", ["\ta.\tName & place styles."], ["a.\tName players."]))}
ANSWERS[gone] = {"status": 404, "access": "unreachable", "data": None}
ANSWERS[no] = {"status": 403, "access": "blocked", "data": None}
rows, seen = [], []
W.read_courses(None, [{"code": "MUS 111", "title": "History of Jazz", "report": good}, {"code": "MUS 112", "title": "x", "report": gone}], rows, fp,
               lambda n, c, row: seen.append(row.get("_text", "")))
check("one request a file, in order", ASKED == [good, gone], ASKED)
check("a .docx gives both lists", rows[0]["outcomes"] == ["Name players."] and rows[0]["objectives"] == ["Name & place styles."], rows[0])
check("the text goes to the caller and not into the filed row", "HISTORY OF JAZZ" in seen[0] and not any("_text" in r for r in rows))
check("a file that answers 404 is filed with its answer and no reason of the parser's", rows[1]["status"] == 404 and not rows[1]["outcomes"] and "why_none" not in rows[1], rows[1])
filed = W.filed_text(seen[0])
check("what a trial files holds the two sections and no closing line", "Name players." in filed and "Person" not in filed and "Governing" not in filed, filed)
src = open(os.path.join(ROOT, "kb", "_course_outcomes_read.py")).read()
import _course_outcomes_read as R  # noqa: E402

check("the host stops a read at its first refusal", W.HOST in R.STOP_AT_REFUSAL_HOSTS and R.refused({"report": no, "status": 403, "access": "blocked"}))
check("the PDF road does not take a Word file", not R.pdf_host(good))

print("(4) the marks")
check("the month from the file's own name", W.approved_month(good) == "2022-06" and W.approved_month(BASE + "aoj/207-aoj-12-08.doc") == "0000-00")
agree = lambda a, b: a.lower() == b.lower()
m = W.marks({"report": good, "title": "History of Jazz", "course_printed": "MUSIC 111 – THE HISTORY OF JAZZ"}, agree)
check("a title that differs says so", m["confidence"] == 65 and "title_differs" in m["flags"] and "cor_before_fall_2019" not in m["flags"], m)
m = W.marks({"report": good, "title": "The History of Jazz", "course_printed": "MUSIC 111 – THE HISTORY OF JAZZ"}, agree)
check("a title that agrees says nothing", not [f for f in m["flags"] if f.startswith("title_")], m)
held, off = 0, []
for path in glob.glob(os.path.join(ROOT, "kb", "course_outcomes", "grok_grossmont", "read_*.json")):
    for r in json.load(open(path))["rows"]:
        if r.get("confidence") != W.CONFIDENCE:
            continue
        held += 1
        ours = ("control_number", "source_", "cor_")        # the archive's own; a missing list is another reader's flag
        mine, theirs = ({f for f in x if f.startswith(ours)} for x in (W.marks(r)["flags"], r["flags"]))
        if mine != theirs:
            off.append((r["code"], sorted(mine ^ theirs)))
check("each row of December's read at 65 would carry the same flags (%d rows)" % held, held >= 600 and not off, off[:4])

print("(5) the filed reads")
STAFF = re.compile(r"\b(?:approved|reviewed|revised|prepared|submitted|written)\b[^.]{0,40}\bby\b|governing board|curriculum committee|originator", re.I)
old = {}
for path in glob.glob(os.path.join(ROOT, "kb", "course_outcomes", "grok_grossmont", "read_*.json")):
    for r in json.load(open(path))["rows"]:
        old.setdefault(r["report"], r)
for path in sorted(glob.glob(os.path.join(ROOT, "kb", "course_outcomes", "grossmont", "read_*.json"))):
    d = json.load(open(path))
    rows, name = d["rows"], os.path.basename(path)
    check("%s: each course once, every file on the committee's own host" % name,
          len({r["code"] for r in rows}) == len(rows) and all(W.on_host(r["report"]) for r in rows), len(rows))
    check("%s: an empty row says why" % name, all(r.get("outcomes") or r.get("objectives") or r.get("why_none") or r.get("status") != 200 for r in rows))
    check("%s: no page words in a row" % name, not [r["code"] for r in rows if "_text" in r or "text" in r])
    said = [(r["code"], x) for r in rows for k in ("outcomes", "objectives") for x in r.get(k) or []]
    check("%s: no closing or staff line in a list (%d items)" % (name, len(said)), not [s for s in said if STAFF.search(s[1])], [s for s in said if STAFF.search(s[1])][:4])
    same = diff = 0
    odd = []
    for r in rows:
        o = old.get(r["report"])
        if not o or not r.get("outcomes") or not o.get("outcomes"):
            continue
        if [W._ws(x) for x in r["outcomes"]] == [W._ws(x) for x in o["outcomes"]]:
            same += 1
        else:
            diff += 1
            odd.append(r["code"])
    print("     %s: %d files December read too give the same outcomes, %d differ %s" % (name, same, diff, odd[:10]))
    check("%s: nine in ten of the files December read too give the same outcomes" % name, same >= 9 * diff, (same, diff, odd[:10]))

print("(6) the load")
import _course_outcomes_load as L  # noqa: E402

paths = L.read_files("grossmont")
rows, skipped = L.rows_from(paths, "grossmont") if paths else ([], [])
of = {}
for r in rows:
    of.setdefault((r["course_code"], r["kind"]), []).append(r)
check("a load takes every filed read and gives each course one list of each kind (%d courses)" % len({c for c, _ in of}),
      len(paths) == len(glob.glob(os.path.join(ROOT, "kb", "course_outcomes", "grossmont", "read_*.json"))) and len(of) >= 250
      and all(len(x) == 1 for x in of.values()), [k for k, x in of.items() if len(x) > 1][:4])
check("every row carries the archive's marks and the flag that removes this batch alone",
      all(r["confidence"] == W.CONFIDENCE and {W.ROAD_FLAG, W.SOURCE_FLAG} <= set(r["flags"]) and r["college"] == W.COLLEGE for r in rows)
      and not any(W.ROAD_FLAG in (r.get("flags") or []) for r in old.values()))
check("a link that opens another course's outline loads nothing and the log names that course",
      not [k for k in of if k[0] == "BUS 258"] and any(s["course_code"] == "BUS 258" and "BUSINESS 259" in s["why"] for s in skipped),
      [s["why"] for s in skipped if s["course_code"] == "BUS 258"])

print("(7) the programs a read installs")
# The step that installs antiword and catdoc asks kb/course_outcomes/.run with one grep, and this runs that very pattern.
with open(os.path.join(ROOT, ".github", "workflows", "course-outcomes-read.yml"), encoding="utf-8") as f:
    step = re.search(r"if grep -qE '([^']+)' kb/course_outcomes/\.run; then sudo apt-get install -y -qq antiword catdoc", f.read())
asks = lambda run: bool(step) and subprocess.run(["grep", "-qE", step.group(1)], input=run, text=True).returncode == 0
runs = {"alone": "index=a.json\nslugs=%s\nparts=1\n", "first of two": "slugs=%s,cuesta\n", "last of two": "slugs=cuesta,%s\n",
        "between two, with spaces": "slugs=cuesta, %s, laney\n", "by its list alone": "index=kb/course_outline_index/index_%s_word_outlines_s881.json\n"}
check("a read that names a college with Word outlines installs them, alone or among others",
      all(asks(x % W.SLUG) for x in runs.values()), [k for k, x in runs.items() if not asks(x % W.SLUG)])
others = ["slugs=cuesta\n", "slugs=cuesta,laney\n", "slugs=\n", "catalog=el_camino\n", "slugs=%s_adult\n" % W.SLUG,
          "run=the %s read of January 1\nslugs=cuesta\n" % W.SLUG]
check("and no other read does", not any(asks(x) for x in others), [x for x in others if asks(x)])

print("\n%d checks, %d failed" % (N[0], len(FAILS)))
sys.exit(1 if FAILS else 0)
