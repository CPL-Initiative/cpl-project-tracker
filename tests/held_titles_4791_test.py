#!/usr/bin/env python3
"""Guards fixes F1 to F6 for the held exhibit-title path (COBIx issue #4791).

Sam ruled all 103 held exhibit titles on 2026-12-14 (97 kept in one batch at 8:35 AM PT, six one at a time between
9:36 and 9:39 AM PT). Measured against those rulings, 40 of the 103 settle by the run's own rules once F1 to F5 are in,
each to the title Sam kept, and the remaining cards show his title more often. Each check below is one of his rows,
named by its row number in held-103-rulings-2026-12-14.json, and guards the failure mode that held it:

  F1  test_f1_course_exam_title   a "Credit by Exam - <course>" title settles on its course's tidied name
  F2  test_f2_local_issuers       a college's or school's course joining another body's title is not two issuers
  F3  test_f3_tidy_course_title   the Review card shows the course title tidied, or the classifier's when that fails
  F4  test_f4_wrong_course        one-word raws, M-ID titles in other words and two-word statewide joins stop
  F5  test_f5_letter_codes        G021N-style course codes are caught by the quality gate
  F6  test_f6_ruled_cert_names    Hyundai's and Kia's ruled names are on file, so needs_official_name stops

No network. Run from the repo root:
    python3 tests/held_titles_4791_test.py
"""
import io
import json
import os
import shutil
import sys
import tempfile
from contextlib import redirect_stdout

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _cer_procedures as cp  # noqa: E402
import _build_exhibits_review as B  # noqa: E402
import _build_it_ai_credential_catalog as CAT  # noqa: E402
import title_in_use  # noqa: E402

CCC = cp.ISSUER_CCC
LATTC = "Los Angeles Trade Technical College"
results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


def course(code, title, kind="course", ident=None):
    return {"kind": kind, "id": ident or code, "title": title, "code": code, "college": LATTC}


# Real aligned courses from kb/unclassified_suggestions.json for Sam's rows, as the run read them on 2026-12-14.
ROW = {
    12: ("Credit by Exam - Advanced Programmable Controllers", course("ECONMT 187", "ADVANCED PROGRAMMABLE CONTROLLERS")),
    13: ("Credit by Exam - Air Conditioning and Refrigeration Principles - Second Semester",
         course("REF A/C 201", "Air Conditioning and Refrigeration Principles - Second Semester")),
    18: ("Credit by Exam - Blueprint Reading II", course("WELDG/E 132", "Blueprint Reading 2", "mid", "WELD M1100")),
    19: ("Credit by Exam - Cadd For Sustainable Landscape Design bldgctq",
         course("BLDGCTQ 011", "CADD for Sustainable Landscape Design", "mid", "CNST M1110")),
    22: ("Credit by Exam - Construction Ia", course("CRPNTRY 111A", "Construction Equipment Operator IA", "mid", "CARP M1072")),
    24: ("Credit by Exam - Construction Ic", course("CRPNTRY 111C", "Construction IC")),
    26: ("Credit by Exam - Contract's License Law", course("BLDGCTQ 101", "Contract's License Law")),
    57: ("Credit by Exam - Servicing I", course("REF A/C 187", "Servicing I")),
    58: ("Credit by Exam - Servicing II", course("REF A/C 188", "Refrigeration Servicing Procedures 2", "mid", "HVAC M1080")),
    63: ("Credit by Exam - Street Maintenance Vi", course("ST MAIN206", "STREET MAINTENANCE VI")),
    70: ("Credit by Exam - Welding Laboratory - Electric I", course("WELDG/E 030", "WELDING LABORATORY - ELECTRIC I")),
    74: ("Credit by Exam - WELDING-GAS AND ELECTRIC IA", course("WELDG/E 201A", "Welding – Gas and Electric IA")),
    10: ("Credit by Exam - (O.S.H.A.) Safety Standards: Construction & Industry",
         course("ECONMT 100", "(O.S.H.A.) Safety Standards: Construction & Industry", "mid", "CNST M1113")),
    83: ("HS Credit by Exam - Beginning Graphic Design", course("GDS 035", "Graphic Design 1", "mid", "GDES M1001")),
}
ALIGNED = {raw: a for raw, a in ROW.values()}


def rec(title, conf=0.8, issuer=CCC):
    return {"unified_title": title, "issuing_agency": issuer, "confidence_title": conf, "confidence_issuer": 0.95}


# ── F1 ───────────────────────────────────────────────────────────────────────
def test_f1_course_exam_title():
    def prop(n, record=None):
        return cp.course_exam_proposal(ROW[n][0], ALIGNED, record)

    want = {12: "Programmable Controllers Advanced", 13: "Air Conditioning and Refrigeration Principles 2",
            18: "Blueprint Reading 2", 19: "CADD for Sustainable Landscape Design", 24: "Construction 1C",
            63: "Street Maintenance 6", 70: "Welding Laboratory: Electric 1", 74: "Welding: Gas and Electric 1A"}
    got = {n: (prop(n) or {}).get("title") for n in want}
    check("F1: a credit-by-exam title settles on its course's own name, tidied as Sam kept it (rows 12, 13, 18, 19, "
          "24, 63, 70, 74)", got == want, {n: (got[n], want[n]) for n in want if got[n] != want[n]})
    p = prop(12)
    check("F1: the settlement is sure, issued by the college, and passes the quality gate",
          p and p["confidence"] == 1.0 and p["issuer"] == CCC and not cp.residue(p["title"], p["issuer"], p["via"]), p)
    check("F1: a name the course does not share stays with a person (row 22: Construction Ia, M-ID Construction "
          "Equipment Operator IA)", prop(22) is None)
    check("F1: the classifier spelling another title holds it (row 26: Contract's License Law, the classifier read "
          "Contractor's)", prop(26, rec("Contractor's License Law", 0.75)) is None)
    check("F1: the classifier's 'cannot place it' holds it (row 57: Servicing I at 0.50; Sam kept Refrigeration "
          "Servicing Procedures 1)", prop(57, rec("Servicing 1", 0.5)) is None)
    check("F1: a dotted abbreviation is a spelling call (row 10: (O.S.H.A.))", prop(10) is None)
    check("F1: a school's title is the high school rule's (row 83)", prop(83) is None)
    check("F1: the classifier agreeing lends its spelling (row 31: Driver's License Preparation (Class B))",
          (cp.course_exam_proposal('Credit by Exam - Drivers License Preparation (Class "B")',
                                   {'Credit by Exam - Drivers License Preparation (Class "B")':
                                    course("ST MAIN209", 'Drivers License Preparation (Class "B")', "mid", "X M1")},
                                   rec("Driver's License Preparation (Class B)")) or {}).get("title")
          == "Driver's License Preparation (Class B)")
    procs = {p["id"]: p for p in cp.load_procedures()}
    rule = procs.get(cp.COURSE_EXAM_PROC) or {}
    check("F1: the course-exam-title rule is on, owns the course-exam lane and cites #4791",
          rule.get("kind") == "rule" and rule.get("on") and rule.get("lanes") == ["course-exam"]
          and "#4791" in rule["source"]["words"], rule)
    # The run itself: the rule settles ahead of the classifier, the title is staged under its procedure and never
    # reaches Needs you, and F2 lets row 18 join a title another body issues.
    saved = (cp.CLASSIFIED, cp.SUGGESTIONS, cp.CREDENTIALS, cp.pre.load_assigned, cp.pre.AUDIT_PATH)
    tmp = tempfile.mkdtemp(prefix="f1-run-")
    try:
        raws = [ROW[n][0] for n in (12, 18, 22, 57)]
        cp.pre.load_assigned = lambda: set()
        cp.pre.AUDIT_PATH = os.path.join(tmp, "audit.json")
        cp.SUGGESTIONS = os.path.join(tmp, "sugg.json")
        cp.CLASSIFIED = os.path.join(tmp, "cache.json")
        cp.CREDENTIALS = os.path.join(tmp, "creds.json")
        for path, obj in ((cp.pre.AUDIT_PATH, {"title_cards": [{"raw_title": r, "tags": ["unclassified_in_map"]}
                                                                for r in raws]}),
                          (cp.SUGGESTIONS, {"suggestions": {}, "aligned": ALIGNED}),
                          (cp.CLASSIFIED, {"records": {ROW[57][0]: dict(rec("Servicing 1", 0.5), rules="x"),
                                                       ROW[22][0]: dict(rec("Construction 1A", 0.78), rules="x")}}),
                          (cp.CREDENTIALS, {"Blueprint Reading 2": [
                              {"issuing_agency": "Carpenters Training Committee for Northern California (CTCNC)"}]})):
            with open(path, "w", encoding="utf-8") as fh:
                json.dump(obj, fh)
        with redirect_stdout(io.StringIO()):
            report, stage = cp.run(dry_run=True, catalog=False)
        st = stage["staged"]
        ny = {n["raw_title"] for n in report["needs_you"]}
        check("F1 in the run: rows 12 and 18 settle under course-exam-title, rows 22 and 57 go to a person",
              st.get(ROW[12][0], {}).get("procedure") == cp.COURSE_EXAM_PROC
              and st.get(ROW[18][0], {}).get("title") == "Blueprint Reading 2"
              and ROW[12][0] not in ny and ROW[18][0] not in ny and ROW[22][0] in ny and ROW[57][0] in ny,
              (sorted(ny), {r: v.get("procedure") for r, v in st.items()}))
        rows = cp.sure_rows(stage, report)
        check("F1 in the run: a settlement saves under its procedure's cohort, so --undo takes it back",
              any(r["course_id"] == cp.UNCLASS + ROW[12][0] and r["reviewer_email"] == "cer-procedure-course-exam-title@bot"
                  for r in rows), rows[:2])
    finally:
        cp.CLASSIFIED, cp.SUGGESTIONS, cp.CREDENTIALS, cp.pre.load_assigned, cp.pre.AUDIT_PATH = saved
        shutil.rmtree(tmp, ignore_errors=True)


# ── F2 ───────────────────────────────────────────────────────────────────────
def test_f2_local_issuers():
    have = {"Blueprint Reading 2": {"Carpenters Training Committee for Northern California (CTCNC)"},
            "Graphic Design 1": {"Cleveland High School"},
            "Introduction to Engineering": {"Emerald High School", "California Community Colleges"},
            "CompTIA Linux+": {"CompTIA"}}
    got = cp.issuer_conflicts({
        "row 18": {"title": "Blueprint Reading 2", "issuer": CCC},
        "row 83": {"title": "Graphic Design 1", "issuer": "Local High School"},
        "row 92": {"title": "Introduction to Engineering", "issuer": "Mission Valley Regional Occupational Program"},
        "vendor": {"title": "CompTIA Linux+", "issuer": "Linux Professional Institute"}}, have)
    check("F2: a college's course joining CTCNC's Blueprint Reading 2 is not two issuers (row 18)", "row 18" not in got)
    check("F2: a high school's course joining another school's title is not two issuers (rows 83, 92)",
          "row 83" not in got and "row 92" not in got, got)
    check("F2: two certifying bodies that differ still hold the title", "vendor" in got, got)
    check("F2: the local-issuer test reads a district, a county office and an ROP as schools, never a vendor",
          all(cp.local_issuer(n) for n in (CCC, "Local High School", "Corona-Norco Unified School District",
                                            "Riverside County Office of Education", "Mission Valley ROP"))
          and not any(cp.local_issuer(n) for n in ("CompTIA", "Hyundai Motor America", "")))


# ── F3 ───────────────────────────────────────────────────────────────────────
def test_f3_tidy_course_title():
    def card(n, classifier):
        raw, a = ROW[n]
        item = {"raw_title": raw, "proposal": {"title": classifier, "issuer": CCC, "confidence": 0.8}}
        return B.proposal_of(item, a, True, ())

    p = card(12, "Programmable Controllers Advanced")
    check("F3: the card shows ADVANCED PROGRAMMABLE CONTROLLERS tidied, from the course (row 12)",
          p["title"] == "Programmable Controllers Advanced" and p["source"] == B.SRC_COURSE, p)
    p = card(70, "Welding Laboratory: Electric 1")
    check("F3: WELDING LABORATORY - ELECTRIC I reads Welding Laboratory: Electric 1 (row 70)",
          p["title"] == "Welding Laboratory: Electric 1", p)
    p = card(10, "OSHA Safety Standards: Construction and Industry")
    check("F3: a tidied course title the gate still refuses yields to the classifier's (row 10: (O.S.H.A.) leads "
          "with a mark), the course title beside it", p["title"] == "OSHA Safety Standards: Construction and Industry"
          and "(O.S.H.A.) Safety Standards: Construction and Industry" in p["alternates"], p)
    check("F3: a hyphen inside a word stays (SY0-701)", cp.tidy_course_title("CompTIA Security+ SY0-701 Prep")
          == "CompTIA Security+ SY0-701 Prep")


# ── F4 ───────────────────────────────────────────────────────────────────────
def test_f4_wrong_course():
    check("F4: a one-word raw no longer takes any title holding its word (row 22: Construction Ia vs Construction "
          "Equipment Operator IA)", not cp.shares_words(ROW[22][0], "Construction Equipment Operator IA"))
    check("F4: a one-word raw still takes its own course (Construction IA)", cp.shares_words(ROW[22][0], "Construction IA"))
    check("F4: a code-only raw still has nothing to check", cp.shares_words("CJ G064N", "Police Academy"))
    raw, a = ROW[22]
    p = B.proposal_of({"raw_title": raw, "proposal": {"title": "Construction 1A", "issuer": CCC}}, a, True, ())
    check("F4: an M-ID title in other words is a hint beside the classifier's title (row 22)",
          p["title"] == "Construction 1A" and p["alternates"][:1] == ["Construction Equipment Operator IA"], p)
    raw, a = ROW[58]
    p = B.proposal_of({"raw_title": raw, "proposal": {"title": "Servicing 2", "issuer": CCC}}, a, True,
                      {"Refrigeration Servicing Procedures 2"})
    check("F4: an M-ID title already in the reference is still shown (row 58: Refrigeration Servicing Procedures 2, "
          "which Sam kept)", p["title"] == "Refrigeration Servicing Procedures 2", p)
    rw = title_in_use.rel_words
    check("F4: Flux Cored Arc Welding never names Introduction to Gas Tungsten Arc Welding (row 34)",
          not title_in_use.both_halves(rw("Flux Cored Arc Welding"), rw("Introduction to Gas Tungsten Arc Welding")))
    check("F4: Firefighter Academy still reaches Firefighter 1 (Sam's card of 2026-11-12)",
          title_in_use.both_halves(rw("Firefighter Academy"), rw("Firefighter 1")))


# ── F5 ───────────────────────────────────────────────────────────────────────
def test_f5_letter_codes():
    for t in ("Cosmetology (COSM G021N)", "Criminal Justice (CJ G064N)"):
        check("F5: %s is held as a course code left in (rows 5 to 9)" % t,
              "a course code left in" in cp.residue(t, CCC, "classifier"), cp.residue(t, CCC, "classifier"))
    check("F5: ENGR 50 and ABT 131 are still caught", all("a course code left in" in cp.residue(t, CCC, "classifier")
                                                         for t in ("Engineering (ENGR 50)", "Agriculture (ABT 131)")))
    check("F5: an ASE test code is not a course code", "a course code left in" not in
          cp.residue("Engine Repair (ASE A1)", CCC, "classifier"))
    check("F5: a level keeps its letter-led number out of the gate's reach (Grade A12 is not a code)",
          "a course code left in" not in cp.residue("Welding Level 2", CCC, "classifier"))
    ase = {p["id"]: p for p in cp.load_procedures()}["ase-paren"]["rule"]
    check("F5: the classifier is told the code in parentheses is a certification's, never a course's",
          "COSM G021N" in ase and "never" in ase, ase[-200:])


# ── F6 ───────────────────────────────────────────────────────────────────────
def test_f6_ruled_cert_names():
    ruled = {(r["issuer"], r["name"]) for r in CAT.RULED_NAMES}
    check("F6: Sam's two ruled names are the builder's (rows 95 and 98)",
          ruled == {("Hyundai Motor America", "Hyundai Express Technician"),
                    ("Kia America", "Kia Elite Certification: Maintenance Technician")}, ruled)
    with redirect_stdout(io.StringIO()):
        built = CAT.build()
    cat = built[0] if isinstance(built, tuple) else built
    rows = {(c["issuer"], c["name"]): c for c in cat["credentials"]}
    kia = rows.get(("Kia America", "Kia Elite Certification: Maintenance Technician")) or {}
    check("F6: the catalog build carries both, sourced to the ruling, with Kia's alias spellings and no URL",
          ("Hyundai Motor America", "Hyundai Express Technician") in rows and kia.get("sources") == [CAT.RULED_SOURCE]
          and "Kia Service Technician: Maintenance" in (kia.get("aliases") or []) and not kia.get("url"), kia)
    names = B.official_names(cat)
    ex = {"ids": [], "types": ["Industry Certification"], "art": [], "recs": []}
    out = {}
    for n, title, issuer in ((95, "Hyundai Express Technician", "Hyundai Motor America"),
                             (98, "Kia Service Technician: Maintenance", "Kia America")):
        out[n] = B.settle({"title": title, "issuer": issuer, "source": B.SRC_CLASSIFIER, "alternates": []},
                          title, ex, [], set(), names, set())
    check("F6: row 95's card no longer asks for an official name", not out[95].get("needs_official_name")
          and out[95]["title"] == "Hyundai Express Technician", out[95])
    check("F6: row 98's classifier spelling reads as Sam's ruled Kia name, with no flag",
          out[98]["title"] == "Kia Elite Certification: Maintenance Technician"
          and not out[98].get("needs_official_name") and out[98]["source"] == B.SRC_OFFICIAL, out[98])


for fn in (test_f1_course_exam_title, test_f2_local_issuers, test_f3_tidy_course_title, test_f4_wrong_course,
           test_f5_letter_codes, test_f6_ruled_cert_names):
    try:
        fn()
    except Exception as exc:  # a crash is a failure of that fix's test, not of the file
        check("%s ran" % fn.__name__, False, repr(exc))

failed = [r for r in results if not r[1]]
for name, ok, why in results:
    print("%s %s%s" % ("PASS" if ok else "FAIL", name, "" if ok else " — %s" % (why,)))
print("%d checks, %d failed" % (len(results), len(failed)))
sys.exit(1 if failed else 0)
