#!/usr/bin/env python3
"""gavilan_pdf_outline_test.py: Gavilan College's PDF course outlines (S777; Sam's go of 2026-12-07 4:54 AM PT).

Guards: (1) the index takes only the PDFs the page links, the code from the file name; (2) the PDF parser reads the
SLOs under STUDENT LEARNING OUTCOMES and the objectives under COURSE OBJECTIVES (a numbered list that runs on under a
CONTINUED heading) or, unit by unit, under STUDENT PERFORMANCE OBJECTIVES, from the text college page read 47830799676
printed for ACCT_103.pdf and ENGL_1A.pdf; (3) the PDF parts join the Gavilan host's parser fingerprint alone, so no
other host's self-recall gate moves; (4) the load of full read 47839879771: every skip printed with its reason and
the course id; (5) the content-table heading "CONTENT, STUDENT PERFORMANCE OBJECTIVES, OUT-OF-CLASS ASSIGNMENTS"
(commas, no colon) ends a list, and an SLO's "Measure of assessment" trailer is cut, in the parser and in the load of
the read filed before the fix (the second reader on #4307); (6) a PDF trial files its real page text.
No network. Run from the repo root: python3 tests/gavilan_pdf_outline_test.py
"""
import re
import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
fails = []


def check(name, ok, detail=None):
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok else "  -- %r" % (detail,)))
    if not ok:
        fails.append(name)


def load(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


IDX = load("coi", "kb/_course_outline_index.py")
R = load("cor_read", "kb/_course_outcomes_read.py")
INDEX_URL = "https://www.gavilan.edu/committee/curriculum/course_outline_1.php"

# 1. the index
links = [{"href": "https://www.gavilan.edu/committee/curriculum/docs/cor/ACCT/ACCT_103.pdf", "text": "ACCT_103.pdf"},
         {"href": "docs/cor/AJ/AJ_262A.pdf", "text": "AJ_262A.pdf"},
         {"href": "https://www.gavilan.edu/committee/curriculum/docs/cor/ACCT/ACCT_103.pdf", "text": "again"},
         {"href": "https://www.gavilan.edu/committee/index.php", "text": "Committees"}]
ix = IDX.pdf_list_index(links, INDEX_URL)
check("the index keys each linked PDF by the code its file name prints, once", sorted(ix) == ["ACCT 103", "AJ 262A"]
      and len(ix["ACCT 103"]) == 1, ix)
check("a relative link resolves against the index page",
      ix["AJ 262A"][0]["reports"] == ["https://www.gavilan.edu/committee/curriculum/docs/cor/AJ/AJ_262A.pdf"], ix)
check("a link that is not an outline PDF is left out", all("index.php" not in e["reports"][0] for v in ix.values() for e in v))
check("the Gavilan host files under its own folder", IDX.PDF_LIST_HOSTS.get("www.gavilan.edu") == "gavilan")


# 2. the parser
def pages(name):
    with open(os.path.join(ROOT, "tests", "fixtures", "gavilan_cor", name + ".json"), encoding="utf-8") as f:
        return json.load(f)["pages"]


acct = R.pdf_parse(pages("ACCT_103"))
check("ACCT 103: four SLOs as printed, the lead apart",
      acct["outcomes"][0] == "Define ethics as it relates to accounting." and len(acct["outcomes"]) == 4
      and acct["lead"] == "By the end of this course, a student should:" and acct["shape"] == "list", acct["outcomes"])
check("ACCT 103: the numbered objectives run on across the CONTINUED pages (18 printed on pages 2 to 4)",
      len(acct["objectives"]) == 18 and acct["objectives_heading"] == "Course Objectives", len(acct["objectives"]))
check("ACCT 103: a wrapped item is one item; a word broken at a hyphen keeps it",
      "Double-declining-balance" in acct["objectives"][4] and "\n" not in "".join(acct["objectives"]), acct["objectives"][4])
check("ACCT 103: no page header or CONTINUED heading inside an item",
      not any("6/15/2026" in x or "CONTINUED" in x for x in acct["objectives"] + acct["outcomes"]))
engl = R.pdf_parse(pages("ENGL_1A"))
check("ENGL 1A: five SLOs, ending at COURSE CONTENT", len(engl["outcomes"]) == 5
      and engl["outcomes"][-1].startswith("Practice and apply research techniques"), engl["outcomes"])
check("ENGL 1A: one objective per unit under STUDENT PERFORMANCE OBJECTIVES, the unit's CONTENT left out",
      engl["objectives_heading"] == "Student Performance Objectives" and len(engl["objectives"]) == 8
      and engl["objectives"][0] == "To become familiar with the requirements and expectations of the course."
      and not any(x.startswith("CONTENT") or "HOURS" in x for x in engl["objectives"]), engl["objectives"][:2])
none = R.pdf_parse(["6/15/2026 1\nCOURSE DESCRIPTION:\nAn outline with no SLO section."])
bot = R.pdf_parse(pages("BOT_100"))
check("BOT 100: inline mixed-case 'Student Performance Objectives:' read one item per unit (6 units)",
      len(bot["outcomes"]) == 4 and len(bot["objectives"]) == 6 and bot["objectives"][0].startswith("Explain the elements")
      and bot["objectives_heading"] == "Student Performance Objectives", bot["objectives"][:1])
pols = R.pdf_parse(pages("POLS_1"))
check("POLS 1: 'Performance Objectives:' with no 'Student' is read, one per unit",
      len(pols["objectives"]) == 15 and pols["objectives"][0].startswith("(1) Critically examine"), len(pols["objectives"]))
art = R.pdf_parse(pages("ART_10A"))
check("ART 10A: a bare mid-line 'Objectives:' runs on until the next unit's hours line, never cut at a lowercase line",
      len(art["objectives"]) == 8 and all(len(x) > 100 for x in art["objectives"]), [x[:40] for x in art["objectives"]])
check("no inline item swallows the next unit's hours line or the caps table header",
      not any(re.search(r"\b\d+ Hours\b", x) or "STUDENT PERFORMANCE" in x for x in bot["objectives"] + pols["objectives"] + art["objectives"]))
check("a PDF with no SLO or objectives heading files none", none["shape"] == "none" and not none["objectives"], none)
# The common-course-numbered layout (S878n; college page read 51791261072 of 2026-12-25): one list under a heading that
# names both kinds. Full read 47839879771 parsed nothing from the eleven such outlines.
c1000 = R.pdf_parse(pages("ENGL_C1000"))
check("ENGL C1000: the three items under STUDENT LEARNING OUTCOMES/OBJECTIVES file as its SLOs, ending at COURSE CONTENT",
      len(c1000["outcomes"]) == 3 and c1000["heading"] == "Student Learning Outcomes/Objectives"
      and c1000["outcomes"][0] == "Read analytically to understand and respond to diverse academic texts."
      and c1000["outcomes"][-1].endswith("proofreading written work."), c1000["outcomes"])
check("ENGL C1000: the same list files as its objectives, marked as the SLO list again",
      c1000["objectives"] == c1000["outcomes"] and c1000["objectives_same_as_slos"] is True
      and c1000["objectives_heading"] == "Student Learning Outcomes/Objectives", c1000["objectives"])
c2002 = R.pdf_parse(pages("ECON_C2002"))
check("ECON C2002: STUDENT LEARNING OUTCOMES/COURSE OBJECTIVES, the lead apart, the common three then the college's four",
      len(c2002["outcomes"]) == 7 and c2002["lead"] == "By the end of this course, a student should:"
      and c2002["heading"] == "Student Learning Outcomes/Course Objectives"
      and c2002["outcomes"][2] == "Analyze the effects of macroeconomic policies."
      and c2002["outcomes"][3].startswith("Gather real-world data"), c2002["outcomes"])
check("ECON C2002: the 'Part 2' divider, the page header and the content outline are in no item",
      not any("Part 2" in x or "11/21/2025" in x or "Scarcity" in x for x in c2002["outcomes"]), c2002["outcomes"])
check("an outline with the plain headings is read as before, with no same-as-SLOs mark",
      "objectives_same_as_slos" not in acct and "objectives_same_as_slos" not in engl
      and acct["heading"] == "Student Learning Outcomes")
both = R.pdf_parse(["1/1/2026 1\nSTUDENT LEARNING OUTCOMES:\n1. Plain one.\n2. Plain two.\n"
                    "STUDENT LEARNING OUTCOMES/OBJECTIVES:\n1. Other one.\nCOURSE CONTENT:\nTopics."])
check("where a plain SLO heading printed, the combined heading is not read",
      both["outcomes"] == ["Plain one.", "Plain two."] and not both["objectives"], both)
phil = R.pdf_parse(pages("PHIL_23"))
check("PHIL 23: an SLO heading with nothing under it files none (the content-table heading is no outcome)",
      phil["shape"] == "none" and not phil["outcomes"] and not phil["objectives"], phil)

# 3. the fingerprint
base = R.parser_fingerprint("https://rccd.curriqunet.com/")
check("the PDF parts join the Gavilan host's fingerprint", R.parser_fingerprint(INDEX_URL) != base)
check("every other host keeps the base fingerprint (no self-recall gate moves)",
      all(R.parser_fingerprint(h) == base for h in ("ccsf.curricunet.com", "saddleback.curriqunet.com",
                                                     "riohondo.curriqunet.com", "catalog.foothill.edu")))
check("a PDF row is read by the PDF loop, an HTML row by read_courses",
      R.pdf_host("https://www.gavilan.edu/committee/curriculum/docs/cor/ACCT/ACCT_103.pdf")
      and not R.pdf_host("https://catalog.citruscollege.edu/course-outlines/ACCT-100/"))

# 4. the load of the filed full read 47839879771 (S778): every skip prints with its reason (nothing drops silently),
# and every PDF-road row carries the batch flag and its 0-100 confidence, the row counts as the dry run gave them.
import contextlib
import io

L = load("cor_load", "kb/_course_outcomes_load.py")
out = io.StringIO()
with contextlib.redirect_stdout(out):
    rc = L.main(["--host", "gavilan", "--dry"])
printed = out.getvalue().splitlines()
skips = [ln for ln in printed if ln.startswith("  skipped ")]
# PHIL 23's one filed SLO item is the content table's own heading; the cut leaves it none, a counted skip.
SKIPPED = {"ECON C2001", "ECON C2002", "ENGL C1000", "ENGL C1001", "ENGL C1002", "HIST C1001", "HIST C1002",
           "PSYC C1000", "STAT C1000", "COMM C1000", "POLS C1000", "SPAN 23", "PHIL 23"}
check("the Gavilan dry run exits 0", rc == 0, rc)
check("the dry run prints all 13 skipped courses, by code",
      len(skips) == 13 and {re.match(r"  skipped (.+?) \(", ln).group(1) for ln in skips} == SKIPPED, skips)
check("each skip prints a reason in words, none a missing one",
      all(re.search(r"\): \S.{20,}", ln) and "no reason recorded" not in ln for ln in skips), skips[:2])
check("a skip that carries no reason still prints, as one",
      L.skip_lines([{"course_code": "X 1", "status": 200, "shape": "none"}])
      == ["  skipped X 1 (no course id in the read): no reason recorded (status 200, shape none)"])
check("a skip prints the row's real course id where the read carries one",
      L.skip_lines([{"course_code": "X 1", "course_id": 4242, "why": "a reason"}])
      == ["  skipped X 1 (course id 4242): a reason"])
check("no skip prints a bare dash for its course id", not any("(-)" in ln for ln in skips), skips[:1])
paths = L.read_files("gavilan")
rows, skipped = L.rows_from(paths, "gavilan")
kinds = {k: sum(1 for r in rows if r["kind"] == k) for k in ("slo", "objective")}
check("1,014 rows, 545 SLO and 469 objective (PHIL 23's SLO row cut to none)",
      len(rows) == 1014 and kinds == {"slo": 545, "objective": 469}, (len(rows), kinds))
check("PHIL 23's skip names the cut, not a parse that found nothing",
      any(ln.startswith("  skipped PHIL 23 ") and "cut by the load" in ln for ln in skips), skips)
check("every PDF-road row carries pdf_outline_read and confidence 90",
      all(r.get("flags") == [L.PDF_ROAD_FLAG] and r.get("confidence") == L.PDF_ROAD_CONFIDENCE == 90 for r in rows)
      and L.PDF_ROAD_FLAG == "pdf_outline_read")
rccd, _ = L.rows_from([os.path.join(ROOT, "kb", "course_outcomes", "trial_38317539422", "read.json")], "rccd")
check("an HTML read's rows gain no PDF flag, and its own rows no confidence",
      rccd and not any(L.PDF_ROAD_FLAG in (r.get("flags") or []) for r in rccd)
      and not any("confidence" in r for r in rccd if L.SISTER_LISTED not in (r.get("flags") or [])),
      [r.get("flags") for r in rccd][:3])

# 5. the content table and the assessment trailer (the second reader on #4307). The read filed before the fix let the
# last item before "CONTENT, STUDENT PERFORMANCE OBJECTIVES, OUT-OF-CLASS ASSIGNMENTS" run on through the table (93 SLO
# rows, 104 objective rows; JLE 144's last SLO 14,761 characters, and its table's numbered units read as 5 more SLOs) and
# filed ART 10A's "Measure of assessment ... Year assessed" trailers inside its SLOs.
MARK = re.compile(r"CONTENT,\s*STUDENT PERFORMANCE OBJECTIVES|Measure of assessment|Year assessed", re.I)
items = [(len(o), r["course_code"], r["kind"]) for r in rows for o in r["outcomes"]]
marked = [(r["course_code"], r["kind"]) for r in rows if any(MARK.search(o) for o in r["outcomes"])]
check("no loaded Gavilan row holds the content-table heading or the assessment trailer", not marked, marked[:5])
check("no loaded Gavilan item runs past 2,000 characters (one unit's objectives is the longest a page prints)",
      max(items)[0] <= 2000, max(items))
jle = [r for r in rows if r["course_code"] == "JLE 144" and r["kind"] == "slo"]
check("JLE 144: its 5 printed SLOs, the content table's units no longer read as more",
      len(jle) == 1 and len(jle[0]["outcomes"]) == 5
      and jle[0]["outcomes"][-1].endswith("consensual encounters, detentions and arrests."),
      [o[-60:] for o in jle[0]["outcomes"]] if jle else None)
check("a cut row's fingerprint is its cut items' own", all(r["fingerprint"] == L.fingerprint(r["outcomes"]) for r in rows))
check("the load prints how many items the cut changed",
      any(ln.startswith("PDF items changed by the cut") for ln in printed), printed[:6])
for name in ("BOT_100", "POLS_1"):
    got = R.pdf_parse(pages(name))
    check("%s: the parser ends the SLOs at the content-table heading (commas, no colon)" % name,
          not any(MARK.search(x) for x in got["outcomes"] + got["objectives"])
          and got["outcomes"][-1].endswith("."), got["outcomes"][-1][-80:])
table = R.pdf_parse(["6/15/2026 2\nSTUDENT LEARNING OUTCOMES:\n1. Plan a budget.\n2. Read a ledger.\n"
                     "Measure of assessment: exams\nYear assessed, or planned year of assessment: 2019\n"
                     "CONTENT, STUDENT PERFORMANCE OBJECTIVES, OUT-OF-CLASS ASSIGNMENTS\n"
                     "Curriculum Approval Date: 04/14/2020\n1. Unit one content\n2. Unit two content\n"])
check("a numbered content table after the heading is never read as SLOs, and the trailer is cut",
      table["outcomes"] == ["Plan a budget.", "Read a ledger."], table["outcomes"])
check("the cut: the table's heading ends the list, a trailer ends its item, an emptied item drops",
      R.pdf_items_cut(["A. Measure of assessment: x", "B. CONTENT, STUDENT PERFORMANCE OBJECTIVES, OUT", "C."])
      == ["A.", "B."] and R.pdf_items_cut(["CONTENT, STUDENT PERFORMANCE OBJECTIVES, OUT-OF-CLASS"]) == [])
check("the recount of trial 47837112086 still passes the gate under the current parser (11 of 12)",
      R.rows_recall(R.GAVILAN_RECALL).get("ok") and R.rows_recall(R.GAVILAN_RECALL).get("right") == 11,
      {k: v for k, v in R.rows_recall(R.GAVILAN_RECALL).items() if k != "wrong"})

# 6. a PDF trial's page file holds the page text the read handed over, not the filed row's (which drops _text).
filed = [{"code": "X 1", "report": "https://www.gavilan.edu/x.pdf", "objectives": []}]
check("settle_row returns the handed row's page text", R.settle_row(filed, dict(filed[-1], _text="PAGE TEXT")) == "PAGE TEXT"
      and "_text" not in filed[-1])

print("gavilan_pdf_outline_test: %s" % ("all passed" if not fails else "%d failed" % len(fails)))
sys.exit(1 if fails else 0)
