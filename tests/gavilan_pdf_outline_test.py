#!/usr/bin/env python3
"""gavilan_pdf_outline_test.py: Gavilan College's PDF course outlines (S777; Sam's go of 2026-12-07 4:54 AM PT).

Guards: (1) the index takes only the PDFs the page links, the code from the file name; (2) the PDF parser reads the
SLOs under STUDENT LEARNING OUTCOMES and the objectives under COURSE OBJECTIVES (a numbered list that runs on under a
CONTINUED heading) or, unit by unit, under STUDENT PERFORMANCE OBJECTIVES, from the text college page read 47830799676
printed for ACCT_103.pdf and ENGL_1A.pdf; (3) the PDF parts join the Gavilan host's parser fingerprint alone, so no
other host's self-recall gate moves.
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
SKIPPED = {"ECON C2001", "ECON C2002", "ENGL C1000", "ENGL C1001", "ENGL C1002", "HIST C1001", "HIST C1002",
           "PSYC C1000", "STAT C1000", "COMM C1000", "POLS C1000", "SPAN 23"}
check("the Gavilan dry run exits 0", rc == 0, rc)
check("the dry run prints all 12 skipped courses, by code",
      len(skips) == 12 and {re.match(r"  skipped (.+?) \(", ln).group(1) for ln in skips} == SKIPPED, skips)
check("each skip prints a reason in words, none a missing one",
      all(re.search(r"\): \S.{20,}", ln) and "no reason recorded" not in ln for ln in skips), skips[:2])
check("a skip that carries no reason still prints, as one",
      L.skip_lines([{"course_code": "X 1", "status": 200, "shape": "none"}])
      == ["  skipped X 1 (-): no reason recorded (status 200, shape none)"])
paths = L.read_files("gavilan")
rows, skipped = L.rows_from(paths, "gavilan")
kinds = {k: sum(1 for r in rows if r["kind"] == k) for k in ("slo", "objective")}
check("1,015 rows, 546 SLO and 469 objective, as before the flag", len(rows) == 1015 and kinds == {"slo": 546, "objective": 469},
      (len(rows), kinds))
check("every PDF-road row carries pdf_outline_read and confidence 90",
      all(r.get("flags") == [L.PDF_ROAD_FLAG] and r.get("confidence") == L.PDF_ROAD_CONFIDENCE == 90 for r in rows)
      and L.PDF_ROAD_FLAG == "pdf_outline_read")
rccd, _ = L.rows_from([os.path.join(ROOT, "kb", "course_outcomes", "trial_38317539422", "read.json")], "rccd")
check("an HTML read's rows gain no PDF flag, and its own rows no confidence",
      rccd and not any(L.PDF_ROAD_FLAG in (r.get("flags") or []) for r in rccd)
      and not any("confidence" in r for r in rccd if L.SISTER_LISTED not in (r.get("flags") or [])),
      [r.get("flags") for r in rccd][:3])

print("gavilan_pdf_outline_test: %s" % ("all passed" if not fails else "%d failed" % len(fails)))
sys.exit(1 if fails else 0)
