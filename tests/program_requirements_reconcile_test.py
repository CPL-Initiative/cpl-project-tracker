#!/usr/bin/env python3
"""kb/_program_requirements_reconcile.py: the award filters, and Cañada's Cal-GETC step on
the catalog's own words. A local degree's captured page can span the sibling transfer
section (Cañada, S421: six local records took the 34 on the first run), so a transfer-only
step must leave a local degree alone even when its text carries the line. Stdlib only."""
import copy
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_requirements_reconcile as R  # noqa: E402
import _program_requirements_score as S  # noqa: E402

results = []


def check(name, cond):
    results.append((name, bool(cond)))


print("awards_match")
for award in ("A.A- T Degree", "A.S. T Degree", "Associate in Arts for Transfer", "AA-T"):
    check("transfer: %s" % award, R.awards_match("transfer", award) and R.awards_match("associate", award))
for award in ("A.A. Degree", "A.S. Degree", "Associate in Science"):
    check("local, not transfer: %s" % award, R.awards_match("associate", award) and not R.awards_match("transfer", award))
for award in ("Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units", "Baccalaureate Degree"):
    check("neither: %s" % award, not R.awards_match("associate", award) and not R.awards_match("transfer", award))
check("no kind matches everything", R.awards_match(None, "anything"))

print("Cañada's Cal-GETC step")
steps = R.load_steps()
check("the step reads transfer degrees only",
      steps["Cañada College"]["awards"] == "transfer" and steps["Cañada College"]["steps"][0]["awards"] == "transfer")
page = ("Total Required Major Units: 24 - 25\nCompletion of Cal-GETC (California General\nEducation Transfer "
        "Curriculum)\nElective courses:\nAdditional CSU or UC transferable courses needed to meet\nthe minimum 60 CSU "
        "transferable unit requirement.")
rec = {"program": {"total_units": {"min": 24, "max": 25}, "degree_total": {"min": 60, "max": 60},
                   "ge_units": {"min": None, "max": None}, "electives_fill_degree": True}, "blocks": []}
new, notes = R.reconcile(rec, page, "Cañada College", "A.S. T Degree", steps=steps)
check("a transfer degree takes Cal-GETC's 34 from the catalog's own page",
      new["program"]["ge_units"] == {"min": 34, "max": 34} and notes and notes[0]["field"] == "ge_units"
      and "34 units minimum" in notes[0]["words"] and "#page=79" in notes[0]["words"])
check("a local degree whose page spans the transfer section is left alone",
      R.reconcile(rec, page, "Cañada College", "A.S. Degree", steps=steps)[1] == [])
check("a certificate is left alone", R.reconcile(rec, page, "Cañada College", "Certificate of Achievement", steps=steps)[1] == [])
stem = "Total Required Major Units: 42\nGeneral Education Requirements:*\nCertified Completion of CSU-GE Breadth for STEM Pattern,\n33 units"
check("a STEM pattern page never matches", R.reconcile(rec, stem, "Cañada College", "A.S. T Degree", steps=steps)[1] == [])
filled = json.loads(json.dumps(rec)); filled["program"]["ge_units"] = {"min": 34, "max": 34}
check("a figure already held is not set again", R.reconcile(filled, page, "Cañada College", "A.S. T Degree", steps=steps)[1] == [])

print("Hartnell's pooled subject lists (S487)")
gah = ("Requirements · Completion requirement · For the 18 units required, select courses in List A from at least two "
       "disciplines; from one of the disciplines select at least two courses.")
def lst(name, codes):
    return {"name": name, "rule": "choose_units", "stated": {"min": None, "max": None}, "minimum": None,
            "option_group": None, "courses": [{"code": c, "units": 3} for c in codes]}
rec = {"program": {"total_units": {"min": 18, "max": 18}, "ge_units": {"min": 23, "max": 23}},
       "blocks": [lst("List A: Anthropology", ["ANT2", "ANT20"]), lst("List A: Art", ["ART3"]),
                  lst("List A: History", ["HIS4A", "HIS6"])]}
new, notes = R.reconcile(rec, gah, "Hartnell College", "A.A. Degree", steps=steps)
check("the lists the page gives one 18-unit figure become one choice of 18, courses in order",
      len(new["blocks"]) == 1 and new["blocks"][0]["stated"] == {"min": 18, "max": 18}
      and new["blocks"][0]["minimum"] == 18 and new["blocks"][0]["name"] == "Completion requirement"
      and [c["code"] for c in new["blocks"][0]["courses"]] == ["ANT2", "ANT20", "ART3", "HIS4A", "HIS6"]
      and [n for n in notes if n["field"] == "blocks"][0]["was"][0] == "List A: Anthropology")
check("the original record is left as it was", len(rec["blocks"]) == 3)
one = dict(rec, blocks=[lst("Completion requirement", ["ANT2", "ART3"])])
check("one list is never pooled", not [n for n in R.reconcile(one, gah, "Hartnell College", "A.A. Degree", steps=steps)[1]
                                       if n["field"] == "blocks"])
other = dict(rec, program=dict(rec["program"], total_units={"min": 21, "max": 21}))
check("a record whose total names another figure is left alone",
      not [n for n in R.reconcile(other, gah, "Hartnell College", "A.A. Degree", steps=steps)[1] if n["field"] == "blocks"])
stated = dict(rec, blocks=rec["blocks"][:2] + [dict(lst("List A: History", ["HIS6"]), stated={"min": 3, "max": 3})])
got = R.reconcile(stated, gah, "Hartnell College", "A.A. Degree", steps=steps)[0]
check("a list with a figure of its own stays a list",
      [b["name"] for b in got["blocks"]] == ["Completion requirement", "List A: History"])
check("a certificate is left alone",
      not [n for n in R.reconcile(rec, gah, "Hartnell College", "Certificate of Achievement", steps=steps)[1]
           if n["field"] == "blocks"])

print("Hartnell's lists with floors under one total (S489)")
lphs = "Requirements · Complete a total of 18 units from List A, List B, and List C · List A: Biology"
def floor(name, codes, mn, st=None):
    return dict(lst(name, codes), minimum=mn, stated=st or {"min": None, "max": None})
rec = {"program": {"total_units": {"min": 18, "max": 18}},
       "blocks": [floor("List A: Biology", ["BIO5", "BIO10"], 3), floor("List B: Chemistry", ["CHM22"], 4),
                  floor("List C", ["ANT1", "BIO5", "CHM22", "SOC1"], 10, {"min": 10, "max": 11})]}
new, notes = R.reconcile(rec, lphs, "Hartnell College", "A.A. Degree", steps=steps)
b = new["blocks"]
check("three lists under one printed 18 become one choice of 18",
      len(b) == 1 and b[0]["stated"] == {"min": 18, "max": 18} and b[0]["minimum"] == 18)
check("a course listed in two of the lists is listed once",
      [c["code"] for c in b[0]["courses"]] == ["BIO5", "BIO10", "CHM22", "ANT1", "SOC1"])
check("each list's figure stays in floors",
      [(f["name"], f["minimum"]) for f in b[0]["floors"]] == [("List A: Biology", 3), ("List B: Chemistry", 4), ("List C", 10)])
check("the pooled record passes the scorer's sum", S.program_units(new, {})[0] == (18, 18))
over = json.loads(json.dumps(rec)); over["blocks"][2]["stated"] = {"min": 12, "max": 12}
check("floors that sum past the total are left alone",
      not [n for n in R.reconcile(over, lphs, "Hartnell College", "A.A. Degree", steps=steps)[1] if n["field"] == "blocks"])
check("the figureless step never pools lists with floors",
      not [n for n in R.reconcile(rec, gah, "Hartnell College", "A.A. Degree", steps=steps)[1] if n["field"] == "blocks"])

print("Hartnell's Cal-GETC area totals over sub-areas (S495)")
cal = ("STATC1000: Introduction to Statistics \u00b7 Area 3: Arts and Humanities\n"
       "A total of 6 semester units is required. Two courses required: one from Area 3A (Arts) and one from Area 3B (Humanities).\n"
       "Complete at least 2 of the following Courses:\nART1A: Art History Survey I\n"
       "Area 4: Social and Behavioral Sciences\nA total of 6 semester units is required. Two courses required from two different academic disciplines.\n"
       "Area 5: Physical and Biological Sciences\nA total of 7 semester units is required. Two courses required: one from Area 5A "
       "(Physical Science) and one from Area 5B (Biological Science).\n"
       "Area 5A: Physical Science \u00b7 Complete ANY of the following Courses: \u00b7 ABT90: Soil Science\n"
       "PHY10: Introduction to Physics \u00b7 Area 6: Ethnic Studies\nA total of 3 semester units is required. One course required.")
def area(name, rule, codes, mn, st, units=3):
    return {"name": name, "rule": rule, "minimum": mn, "stated": st,
            "courses": [{"code": c, "units": units} for c in codes]}
NONE = {"min": None, "max": None}
rec = {"program": {"total_units": {"min": 34, "max": 34}},
       "blocks": [area("Area 1: English Communication", "all", ["ENG1A", "ENG2", "COM1"], None, {"min": 9, "max": 9}),
                  area("Area 2: Mathematical Concepts and Quantitative Reasoning", "choose_courses", ["MAT10", "STATC1000"], 1, {"min": 3, "max": 3}),
                  area("Area 3: Arts and Humanities - Area 3A (Arts)", "choose_courses", ["ART1A", "MUS1A"], 1, NONE),
                  area("Area 3: Arts and Humanities - Area 3B (Humanities)", "choose_courses", ["PHL2", "HIS4A"], 1, NONE),
                  area("Area 4: Social and Behavioral Sciences", "choose_courses", ["SOC1", "PSY6", "ECO10"], 2, {"min": 6, "max": 6}),
                  area("Area 5A: Physical Science", "choose_courses", ["PHY10", "CHM1A"], 1, NONE, 4),
                  area("Area 5B: Biological Science", "choose_courses", ["BIO10", "BIO5"], 1, NONE, 4),
                  area("Area 5C: Laboratory", "choose_courses", ["BIO10", "CHM1A", "AST1L"], 1, NONE, 1),
                  area("Area 6: Ethnic Studies", "choose_courses", ["ETH1", "ETH7"], 1, {"min": 3, "max": 3})]}
new, notes = R.reconcile(rec, cal, "Hartnell College", "Certificate of Achievement", steps=steps)
b = new["blocks"]
names = [x["name"] for x in b]
check("Area 3's two sub-areas become one choice of 6, named for the area",
      "Area 3: Arts and Humanities" in names and not [n for n in names if "Area 3A" in n or "Area 3B" in n]
      and [x for x in b if x["name"] == "Area 3: Arts and Humanities"][0]["stated"] == {"min": 6, "max": 6})
a5 = [x for x in b if x["name"] == "Area 5: Physical and Biological Sciences"]
check("Area 5's three sub-areas become one choice of 7, 5C's laboratory kept as a floor",
      len(a5) == 1 and a5[0]["stated"] == {"min": 7, "max": 7}
      and [f["name"] for f in a5[0]["floors"]] == ["Area 5A: Physical Science", "Area 5B: Biological Science", "Area 5C: Laboratory"]
      and all(f["rule"] == "choose_courses" for f in a5[0]["floors"]))
check("a course listed under two sub-areas is listed once",
      [c["code"] for c in a5[0]["courses"]] == ["PHY10", "CHM1A", "BIO10", "BIO5", "AST1L"])
check("areas 1, 2, 4 and 6 are left as read", [x["name"] for x in b if x["name"].startswith(("Area 1", "Area 2", "Area 4", "Area 6"))]
      == [x["name"] for x in rec["blocks"] if x["name"].startswith(("Area 1", "Area 2", "Area 4", "Area 6"))] and len(b) == 6)
check("the pooled record sums to the tab's 34", S.program_units(new, {})[0] == (34, 34))
check("the original record is left as it was", len(rec["blocks"]) == 9)
spaced = cal.replace("\n", " ")
check("the pattern reads the tab's words whether a capture joins them with a newline or a space",
      len(R.reconcile(rec, spaced, "Hartnell College", "Certificate of Achievement", steps=steps)[0]["blocks"]) == 6)
over = json.loads(json.dumps(rec)); over["blocks"][2]["stated"] = {"min": 4, "max": 4}; over["blocks"][3]["stated"] = {"min": 4, "max": 4}
check("sub-areas whose own figures sum past the area's total are left alone",
      len([x for x in R.reconcile(over, cal, "Hartnell College", "Certificate of Achievement", steps=steps)[0]["blocks"]
           if x["name"].startswith("Area 3")]) == 2)

print("Hartnell's Music repeat counts (S497)")
# The filed record carries the step's result (reconcile 40466933762), so the record as read is that one with the
# two fields taken off: no times on any course, the 2-semester list back to the one choice the reading made.
mus = json.load(open(os.path.join(ROOT, "kb", "program_requirements_college", "hartnell", "records", "43887.json")))["record"]
for b in mus["blocks"]:
    if b.pop("repeats", None):
        b["minimum"] = 1
    for c in b["courses"]:
        for e in [c] + c.get("alternatives", []):
            e.pop("times", None)
mus_text = ("Unnamed Rule \u00b7 Complete ALL of the following Courses: \u00b7 MUS 10: Class Piano I (1) or MUS 11: "
            "Applied Piano (0.5) \u00b7 If MUS 11 is chosen, it must be taken for 2 semesters.\n"
            "2 semesters of any of the following Courses: \u00b7 MUS 20: Concert Choir")
check("the record before the step reads 18-19 against 19.5", S.program_units(mus, {})[0] == (18, 19))
new, notes = R.reconcile(mus, mus_text, "Hartnell College", "Certificate of Achievement", steps=steps)
alt = [a for c in new["blocks"][0]["courses"] for a in c["alternatives"] if a["code"] == "MUS 11"]
check("MUS 11, the alternative the page says is taken twice, carries times 2", alt and alt[0]["times"] == 2)
rep = [b for b in new["blocks"] if "2 semesters" in b["name"]][0]
check("the list of 2 semesters becomes 2 enrollments a student may repeat", rep["minimum"] == 2 and rep["repeats"] is True)
check("the record then sums to 19.5-20, its low end the tab's 19.5", S.program_units(new, {})[0] == (19.5, 20))
check("each change is noted with the page's words", sorted(n["field"] for n in notes) == ["blocks", "times"]
      and all(n["words"] for n in notes))
check("the original record is left as it was", "times" not in json.dumps(mus) and "repeats" not in json.dumps(mus))
again = R.reconcile(new, mus_text, "Hartnell College", "Certificate of Achievement", steps=steps)[1]
check("a second run changes nothing", not [n for n in again if n["field"] in ("times", "blocks")])
check("a text without the words changes nothing",
      not [n for n in R.reconcile(mus, "MUS 10: Class Piano I", "Hartnell College", "Certificate of Achievement",
                                  steps=steps)[1] if n["field"] == "times"])
two = json.loads(json.dumps(mus)); two["blocks"][2]["minimum"] = 3
check("a list the reading gave a count above one is left alone",
      [b for b in R.reconcile(two, mus_text, "Hartnell College", "Certificate of Achievement", steps=steps)[0]["blocks"]
       if "2 semesters" in b["name"]][0]["minimum"] == 3)

print("Delta's Caterpillar repeat count (S498)")
cat = json.load(open(os.path.join(ROOT, "kb", "program_requirements_college", "san_joaquin_delta", "records",
                                  "44197.json")))["record"]
for b in cat["blocks"]:
    for c in b["courses"]:
        for e in [c] + c.get("alternatives", []):
            if isinstance(e, dict):
                e.pop("times", None); e.pop("units_total", None)
cat_text = ("CAT 69V Internship: Heavy Equipment-Caterpillar Units: 1-4 Students are required to enroll four times in "
            "CAT 69V for a total of 16 units.\nMinimum Units Required: 55")
cat["program"].pop("total_units_minimum", None)
check("the record before the step reads 40-43 against 55", S.program_units(cat, {})[0] == (40, 43))
new, notes = R.reconcile(cat, cat_text, "San Joaquin Delta College", "Certificate of Achievement", steps=steps)
c69 = [c for b in new["blocks"] for c in b["courses"] if c["code"] == "CAT 69V"][0]
check("CAT 69V carries times 4 and the page's 16 units", c69["times"] == 4 and c69["units_total"] == 16)
check("its printed range is kept", c69["units"] == 1 and c69["units_max"] == 4)
check("the record then sums to the page's 55", S.program_units(new, {})[0] == (55, 55))
check("a second run changes nothing",
      not [n for n in R.reconcile(new, cat_text, "San Joaquin Delta College", "Certificate of Achievement",
                                  steps=steps)[1] if n["field"] == "times"])
check("a count in figures reads too", R._count("4") == 4 and R._count("four") == 4 and R._count(None) is None)

print("unit_line (Delta's Architectural Drafting 22244, S500)")
arch = {"program": {"total_units": {"min": 23, "max": 23}, "total_units_minimum": True},
        "blocks": [{"name": "Core Requirements", "rule": "all", "minimum": None, "stated": {"min": 23, "max": 23},
                    "courses": [{"code": c, "units": u} for c, u in
                                (("ARCH 1", 3), ("ARCH 5", 4), ("ARCH 6", 3), ("ARCH 14", 3), ("ARCH 20", 3), ("ARCH 78", 3))]}]}
arch_text = "ARCH 78 Units: 3\nAssociate Degree Math Requirement Units: 4\nMinimum Units Required: 23"
check("the record before the step reads 19 against 23", S.program_units(arch, {})[0] == (19, 19))
new, notes = R.reconcile(arch, arch_text, "San Joaquin Delta College", "Certificate of Achievement", steps=steps)
check("the line becomes a block of 4 with no courses",
      [b for b in new["blocks"] if b["name"] == "Associate Degree Math Requirement" and b["minimum"] == 4 and not b["courses"]])
check("the record then sums to the page's 23", S.program_units(new, {})[0] == (23, 23))
check("a second run changes nothing",
      not [n for n in R.reconcile(new, arch_text, "San Joaquin Delta College", "Certificate of Achievement",
                                  steps=steps)[1] if n["now"] == "Associate Degree Math Requirement"])
short = R.reconcile(arch, arch_text.replace("Units: 4", "Units: 3"), "San Joaquin Delta College",
                    "Certificate of Achievement", steps=steps)[0]
check("a line that does not close the gap exactly adds nothing", len(short["blocks"]) == 1)

print("or_units, the group's figure on its heading line (S590, Monterey Peninsula 22052)")
acct_text = ("Select one of the following:\t2 · WORK 96 · Professional and Essential Skills · "
             "or WORK 99\tCareer-Focused Work Experience\nor WORK 98\tExploratory Work Experience\n")
acct = {"blocks": [{"name": "Select one of the following:", "rule": "all", "stated": {"min": 2, "max": 2},
                    "courses": [{"code": "WORK 96", "units": None, "units_max": None,
                                 "alternatives": [{"code": "WORK 99", "units": None}, {"code": "WORK 98", "units": None}]}]}],
        "program": {}}
listed = {"WORK96": 1.0, "WORK99": 0.5, "WORK98": 0.5}
steps = {"Monterey Peninsula College": {"steps": [{"kind": "or_units", "parent_from_block": True, "source_words": "x"}]}}
check("before: the state file prices the group at 0.5-1", S.program_units(acct, listed)[0] == (0.5, 1.0))
new, notes = R.reconcile(acct, acct_text, "Monterey Peninsula College", "Certificate of Achievement", steps=steps)
check("the course and its alternatives take the block's 2", S.program_units(new, listed)[0] == (2, 2))
check("both changes are noted", {n["field"] for n in notes} == {"course_units", "alternative_units"})
plain = {"Monterey Peninsula College": {"steps": [{"kind": "or_units", "source_words": "x"}]}}
check("without parent_from_block, a parent without units still gives nothing",
      R.reconcile(acct, acct_text, "Monterey Peninsula College", "Certificate of Achievement", steps=plain)[1] == [])
check("a page with no 'or CODE' row changes nothing",
      R.reconcile(acct, "Select one of the following: 2 WORK 96 WORK 99", "Monterey Peninsula College",
                  "Certificate of Achievement", steps=steps)[1] == [])
two = json.loads(json.dumps(acct))
two["blocks"][0]["stated"] = {"min": 2, "max": 4}
check("a block stating a range changes nothing",
      R.reconcile(two, acct_text, "Monterey Peninsula College", "Certificate of Achievement", steps=steps)[1] == [])

print("Las Positas's local degrees (S634; Sam, Open Asks Sheet 180 card 4: count)")
check("local kinds", R.awards_match("local_aa", "A.A. Degree") and R.awards_match("local_as", "A.S. Degree")
      and not R.awards_match("local_aa", "A.S. Degree") and not R.awards_match("local_as", "A.A. Degree")
      and not R.awards_match("local_aa", "A.A- T Degree") and not R.awards_match("local_as", "A.S. T Degree")
      and not R.awards_match("local", "AA-T") and R.awards_match("local", "Associate in Science"))
lpc_text = ("Total Units for the Major \u00b7 24.0\nAdditional General Education and Elective Units\nSee the Las Positas "
            "College General Education (LPC-GE) pattern or the California General Education Transfer Curriculum "
            "(Cal-GETC) pattern for a listing of areas and courses. Double counting courses in GE and the major is "
            "permissible. Elective units must be degree applicable.\n36.0 \u00b7 Total: 60.0")
lpc = {"program": {"ge_pattern": "LPC-GE or Cal-GETC", "ge_units": {"min": None, "max": None},
                   "degree_total": {"min": 60, "max": 60}, "electives_fill_degree": False}, "blocks": []}
aa, aa_notes = R.reconcile(lpc, lpc_text, "Las Positas College", "A.A. Degree", steps=R.load_steps())
as_, _n = R.reconcile(lpc, lpc_text, "Las Positas College", "A.S. Degree", steps=R.load_steps())
check("an A.A. takes 28, an A.S. 22", aa["program"]["ge_units"] == {"min": 28, "max": 28}
      and as_["program"]["ge_units"] == {"min": 22, "max": 22})
check("the note says the figure is summed from the areas",
      any(n["field"] == "ge_units" and "SUMMED FROM THE AREAS" in n["words"] for n in aa_notes))
check("the page's words set the overlap and the electives fill",
      aa["program"].get("ge_overlap") is True and aa["program"]["electives_fill_degree"] is True)
tr, tr_notes = R.reconcile(lpc, lpc_text, "Las Positas College", "A.A- T Degree", steps=R.load_steps())
check("a transfer degree takes none of the local steps", tr_notes == [])
check("a figure the reading filed stands",
      R.reconcile({"program": dict(lpc["program"], ge_units={"min": 16, "max": 19}), "blocks": []}, lpc_text,
                  "Las Positas College", "A.S. Degree", steps=R.load_steps())[0]["program"]["ge_units"] == {"min": 16, "max": 19})

print("Alameda's semester layouts (S634; Sam, Open Asks Sheet 180 card 2: count)")
def _sem(name, stated, units):
    return {"name": name, "rule": "all", "stated": {"min": stated, "max": stated},
            "courses": [{"code": "X %d" % i, "units": u, "units_max": None} for i, u in enumerate(units)]}
sem = {"program": {"total_units": {"min": None, "max": None}, "degree_total": {"min": None, "max": None}},
       "blocks": [_sem("FIRST SEMESTER", 10, [4, 6]), _sem("SECOND SEMESTER", 12, [4, 4, 4]),
                  {"name": "Recommended prior to enrollment", "rule": "recommended", "courses": []}]}
sem_text = "FIRST SEMESTER ... 10.00 SECOND SEMESTER ... 12.00"
ALA = "College of Alameda"
got, got_notes = R.reconcile(sem, sem_text, ALA, "Certificate of Achievement", steps=R.load_steps())
check("the subtotals' sum is the total, marked summed",
      got["program"]["total_units"] == {"min": 22.0, "max": 22.0} and got["program"].get("total_units_summed") is True
      and "SUMMED FROM THE SEMESTERS" in got_notes[0]["words"])
bad = json.loads(json.dumps(sem)); bad["blocks"][1]["courses"][0]["units"] = 3
check("a semester that does not add to its subtotal changes nothing",
      R.reconcile(bad, sem_text, ALA, "Certificate of Achievement", steps=R.load_steps())[1] == [])
held = json.loads(json.dumps(sem)); held["program"]["degree_total"] = {"min": 61, "max": 64}
check("a record holding a printed total changes nothing",
      R.reconcile(held, sem_text, ALA, "A.S. Degree", steps=R.load_steps())[1] == [])
other = json.loads(json.dumps(sem)); other["blocks"].append({"name": "Electives", "rule": "choose_units", "courses": []})
check("another block asking for units changes nothing",
      R.reconcile(other, sem_text, ALA, "Certificate of Achievement", steps=R.load_steps())[1] == [])
check("a heading the page does not print changes nothing",
      R.reconcile(sem, "FIRST SEMESTER only", ALA, "Certificate of Achievement", steps=R.load_steps())[1] == [])

print("De Anza's GE patterns (S638; college page read 43062313447)")
DA = "De Anza College"
da_text = ("Total Required: 90 Units. De Anza General Education or California General Education Transfer Curriculum "
           "(Cal-GETC) and electives as needed to reach at least 90 units.")
da = {"program": {"ge_pattern": "De Anza General Education or California General Education Transfer Curriculum (Cal-GETC)",
                  "ge_units": {"min": None, "max": None}, "degree_total": {"min": 90, "max": 90},
                  "electives_fill_degree": True}, "blocks": []}
loc, loc_notes = R.reconcile(da, da_text, DA, "A.A. Degree", steps=R.load_steps())
trn, _n = R.reconcile(dict(da, program=dict(da["program"], ge_pattern="Cal-GETC")), "Cal-GETC and electives", DA,
                      "A.A- T Degree", steps=R.load_steps())
check("a local degree keeps the local pattern's printed 29-41, a transfer degree Cal-GETC's 45-58",
      loc["program"]["ge_units"] == {"min": 29, "max": 41} and trn["program"]["ge_units"] == {"min": 45, "max": 58})
check("'electives as needed to reach at least 90 units' makes the 90 a floor; a page without the words keeps it exact",
      loc["program"].get("degree_total_minimum") is True and not trn["program"].get("degree_total_minimum"))
# 46339 (S638): a 64-unit major with the local 29-41 runs past the 90; the page calls the 90 a floor, so it meets it.
big = json.loads(json.dumps(loc)); big["blocks"] = [{"name": "Major", "rule": "all", "courses": [{"code": "X 1", "units": 64}]}]
check("a major past the floor with its GE range meets the 90",
      S.score(big, [{"code": "X 1", "units": 64}], da_text, "A.S. Degree")["arithmetic"]["pass"])
check("the note cites the college's own page", any("29–41 quarter units" in n["words"] for n in loc_notes))
check("a certificate takes neither", R.reconcile(da, da_text, DA, "Certificate of Achievement", steps=R.load_steps())[1] == [])
check("a figure the reading filed stands",
      R.reconcile({"program": dict(da["program"], ge_units={"min": 33, "max": 33}), "blocks": []}, da_text, DA,
                  "A.S. Degree", steps=R.load_steps())[0]["program"]["ge_units"] == {"min": 33, "max": 33})

print("Orange Coast's REQUIREMENTS tab wordings (S639; college page read 43134559539)")
OCC = "Orange Coast College"
SEQ = "\n[Tab: PROGRAM SEQUENCE]\nProgram Sequence\nSemester 1\tUnits\nOCC AS GE AREA 4 - CHOOSE ONE \t3\nUnits\t16\nTotal Units\t60-61\n"
acct = ("[Tab: REQUIREMENTS]\nCIS A111/A111H\tIntroduction to Computer Information Systems\t3\nTotal Major Units\t35\n"
        "OCC AS General Education 1,2\tUp to 21\nTransferable electives as needed to satisfy unit requirements\tvaries\n"
        "Total Minimum Degree Units - OCC AS GE\t60\n1\nSome program major units may also meet GE requirements.\n2\n"
        "Cal-GETC pattern (up to 34 units) may be substituted." + SEQ)
film = ("[Tab: REQUIREMENTS]\nProgram Major Units\t29\nOCC AA General Education and Multicultural Requirements 2,3,4\tUp to 27\n"
        "Degree-applicable electives to satisfy unit requirement\tVaries\nTotal Minimum Degree Units - OCC AA GE\t60" + SEQ)
amt = ("[Tab: REQUIREMENTS]\nAMT A181\tAirframe Communication and Navigation Systems - FAA\t2\nTotal Major Units\t63\n"
       "OCC AS General Education 1\t21\nTotal Units\t84\nProgram approved by the Federal Aviation Administration (FAA).\n"
       "[Tab: PROGRAM SEQUENCE]\nTotal Units\t84-86\n")
radt = ("[Tab: REQUIREMENTS]\nProgram Prerequisites\nCourse List Units\nRADT A100\tRadiologic Physics\t2\nTotal Units\t9.5\n"
        "RADT A275\tRadiographic Positioning and Critique 4\t2\nTotal Program Units\t67.5\n"
        "General Education Breadth for AS Degree: 21 units 2, 3\t18.0\nTotal Units\t85.5\n2\n"
        "subtotal has double-counted units removed\n[Tab: PROGRAM SEQUENCE]\nTotal Units\t85.5-87.5\n")
jour = ("[Tab: REQUIREMENTS]\nTotal Major Units\t19-21\nCalifornia General Education Transfer Curriculum (Cal-GETC) 1\tup to 34\n"
        "Transferable electives as needed to satisfy unit requirement \tVaries\nTotal Degree Units\t60\n"
        "[Tab: PROGRAM SEQUENCE - CAL-GETC]\nTotal Units\t60-64\n")
def occ(ge_pattern, **prog):
    base = {"ge_pattern": ge_pattern, "total_units": {"min": None, "max": None}, "degree_total": {"min": None, "max": None},
            "ge_units": {"min": None, "max": None}, "electives_fill_degree": False}
    base.update(prog)
    return {"program": base, "blocks": []}
def occ_run(rec, text, award):
    return R.reconcile(rec, text, OCC, award, steps=R.load_steps())
got, _n = occ_run(occ("OCC AS General Education", total_units={"min": 35, "max": 35}, degree_total={"min": 60, "max": 60}),
                  acct, "A.S. Degree")
check("Accounting 03960: 'Up to 21' with a capital U gives GE up to 21 and the 60 as a floor",
      got["program"]["ge_units"] == {"min": None, "max": 21} and got["program"].get("degree_total_minimum") is True)
got, _n = occ_run(occ("OCC AS General Education"), acct, "A.S. Degree")
check("the PROGRAM SEQUENCE tab's 'Total Units 60-61' is never the degree total",
      got["program"]["degree_total"] == {"min": 60, "max": 60} and got["program"]["total_units"] == {"min": 35, "max": 35})
got, _n = occ_run(occ("OCC AA General Education", total_units={"min": 29, "max": 29}, degree_total={"min": 60, "max": 60}),
                  film, "A.A. Degree")
check("Film & Television 03967: a local A.A. takes OCC AA GE's 'Up to 27', the 60 as a floor, and electives",
      got["program"]["ge_units"] == {"min": None, "max": 27} and got["program"].get("degree_total_minimum") is True
      and got["program"]["electives_fill_degree"] is True)
check("an A.S. never takes the A.A.'s 27",
      occ_run(occ("OCC AA General Education"), film, "A.S. Degree")[0]["program"]["ge_units"] == {"min": None, "max": None})
got, _n = occ_run(occ("OCC AS GE", degree_total={"min": 84, "max": 84}), amt, "A.S. Degree")
check("Airframe & Powerplant 03977: an exact 'OCC AS General Education 1 21' is 21, and 84 stays exact",
      got["program"]["ge_units"] == {"min": 21, "max": 21} and got["program"]["total_units"] == {"min": 63, "max": 63}
      and not got["program"].get("degree_total_minimum"))
got, _n = occ_run(occ("OCC AS GE"), amt, "A.S. Degree")
check("the Total Units line after the GE line is the degree total, not the sequence's 84-86",
      got["program"]["degree_total"] == {"min": 84, "max": 84})
got, _n = occ_run(occ("OCC AS GE"), radt, "A.S. Degree")
check("Radiologic Technology 04008: the GE Breadth line's printed 18.0 and the 85.5 after it, never the prerequisites' 9.5",
      got["program"]["ge_units"] == {"min": 18, "max": 18} and got["program"]["degree_total"] == {"min": 85.5, "max": 85.5}
      and got["program"]["total_units"] == {"min": 67.5, "max": 67.5})
check("Radiologic Technology adds up: 67.5 and 18.0 make 85.5",
      S.score(dict(got, blocks=[{"name": "Major", "rule": "all", "courses": [{"code": "RADT A100", "units": 67.5}]}]),
              [{"code": "RADT A100", "units": 67.5}], radt, "A.S. Degree")["arithmetic"]["status"] == "equal")
got, _n = occ_run(occ("Cal-GETC", total_units={"min": 19, "max": 21}, degree_total={"min": 60, "max": 60}), jour, "A.A- T Degree")
check("Journalism AA-T 32179: a transfer degree takes Cal-GETC's 'up to 34', and no electives flag",
      got["program"]["ge_units"] == {"min": None, "max": 34} and got["program"]["electives_fill_degree"] is False)
check("a local degree never takes the transfer degree's 34",
      occ_run(occ("Cal-GETC"), jour, "A.S. Degree")[0]["program"]["ge_units"] == {"min": None, "max": None})
# The degree-total step's guards (#3133 review): the "Total Units" line counts only on the line after the GE line (or
# the electives line after it), and only when the figure closes the line. Each page below fills nothing without them.
no_floor = ("[Tab: REQUIREMENTS]\nProgram Prerequisites\nRADT A100\tRadiologic Physics\t2\nTotal Units\t9.5\n"
            "Total Program Units\t67.5\n" + SEQ)
check("a page with no Total Minimum Degree Units line and no Total Units after its GE line leaves the degree total empty",
      occ_run(occ("OCC AS GE"), no_floor, "A.S. Degree")[0]["program"]["degree_total"] == {"min": None, "max": None})
footnote = ("[Tab: REQUIREMENTS]\nTotal Major Units\t63\nOCC AS General Education 1\t21\n1\n"
            "Cal-GETC pattern (up to 34 units) may be substituted.\nTotal Units\t84\n[Tab: PROGRAM SEQUENCE]\n")
check("a GE line, then a footnote, then Total Units: nothing fills the degree total",
      occ_run(occ("OCC AS GE"), footnote, "A.S. Degree")[0]["program"]["degree_total"] == {"min": None, "max": None})
trailing = ("[Tab: REQUIREMENTS]\nTotal Major Units\t63\nOCC AS General Education 1\t21\n"
            "Total Units\t60 or more with electives\n[Tab: PROGRAM SEQUENCE]\n")
check("a Total Units figure the line runs on past is not the degree total (the end-of-line anchor)",
      occ_run(occ("OCC AS GE"), trailing, "A.S. Degree")[0]["program"]["degree_total"] == {"min": None, "max": None})
check("a certificate is left alone", occ_run(occ(None), acct, "Certificate of Achievement")[1] == [])
check("a GE figure the reading filed stands",
      occ_run(occ("OCC AS GE", ge_units={"min": 18, "max": 18}), acct, "A.S. Degree")[0]["program"]["ge_units"] == {"min": 18, "max": 18})

print("Los Angeles City's degree headings (S639; college page read 43134671935)")
LAC = "Los Angeles City College"
LAC_DIR = os.path.join(ROOT, "kb", "program_requirements_college", "los_angeles_city", "records")


def as_read(path):
    """The filed record as the reading left it: a reconcile run files the record with its steps applied
    and each note's prior value (reconcile 43138495821 filed 02718 with the 18-27 and the floor), so the
    tests put each noted field back to what it was."""
    with open(path) as fh:
        filed = json.load(fh)
    prog = filed["record"]["program"]
    for n in filed.get("reconciled") or []:
        if n.get("field") in prog or n.get("field") in ("ge_units", "degree_total_minimum"):
            prog[n["field"]] = n.get("was")
    return filed


bus = as_read(os.path.join(LAC_DIR, "02718.json"))
cin = as_read(os.path.join(LAC_DIR, "02729.json"))
# pdf page 76 as pypdf gives it ("T otal" split), Business Administration's heading over its own certificate's.
bus_text = ("LACC 2026-2027 COLLEGE CATALOG 75\nABOUT OUR CAREER AND ACADEMIC PATHWAYS\nBusiness Administration\n"
            "Associate of Arts (AA) Degree\nMajor Units: 39  T otal Units: Minimum of 60\n"
            "(State Code: 02718; TOP CODE: 050100; Academic Plan: C002718C)\nThe Business Administration curriculum is "
            "designed for students\nPROGRAM STUDENT LEARNING OUTCOMES\nPROGRAM REQUIREMENTS\nMAJOR CORE COURSES (27 UNITS)\n"
            "REAL ES 021 REAL ESTATE ECONOMICS  ......................... 3\nBusiness Administration\n"
            "Certificate of Achievement\nMajor Units: 22\n(State Code: 21609; TOP Code: 050100; Academic Plan: C021609D)")
got, got_notes = R.reconcile(bus["record"], bus_text, LAC, bus["award"], steps=R.load_steps())
gp = got["program"]
check("a local degree's 'Minimum of 60' is a floor and its general education the printed 18-27",
      gp.get("degree_total_minimum") is True and gp["ge_units"] == {"min": 18, "max": 27}
      and all("Minimum of 60" in n["words"] for n in got_notes) and any("18-27 units" in n["words"] for n in got_notes))
deg = S.degree_check(gp, (60.0, 60.0), 39.0, 39.0, [], bus_text, bus["award"])
was = S.degree_check(bus["record"]["program"], (60.0, 60.0), 39.0, 39.0, [], bus_text, bus["award"])
check("Business Administration 02718 reads unequal as filed and equal after", was["status"] == "unequal" and deg["pass"])
check("the certificate below it on the page is left alone",
      R.reconcile(bus["record"], bus_text, LAC, "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units",
                  steps=R.load_steps())[1] == [])
check("a transfer degree's heading takes neither step",
      R.reconcile(bus["record"], bus_text, LAC, "A.A- T Degree", steps=R.load_steps())[1] == [])
# pdf page 185: the Film AS-T's requirements, then Cinema Production's heading. The record filed from run 39006380342
# began past its own heading and read it as "PROGRAM REQUIREMENTS"; the scope from there runs into Cinema's heading, so
# the record holding no degree total is what keeps the step out. The reread of run 43212072618 filed 02729 under its own
# heading with the 60, so the guard is held on that earlier reading, rebuilt from the filed record (S641).
misread = json.loads(json.dumps(cin["record"]))
misread["program"]["section_heading"] = "PROGRAM REQUIREMENTS"
misread["program"]["degree_total"] = {"min": None, "max": None}
cin_text = ("184 LACC 2026-2027 COLLEGE CATALOG\nABOUT OUR CAREER AND ACADEMIC PATHWAYS\n2. General Education: Completion of "
            "the California General Edu -\ncation Transfer Curriculum (CalGETC) course requirements,\nPROGRAM REQUIREMENTS\n"
            "MAJOR CORE COURSES (SELECT 6 UNITS)\nT V 001 EVOLUTION OF TELEVISION  ........................ 3\nUSED\n"
            "Cinema Production\nAssociate in Arts (AA) Degree\nMajor Units: 36  T otal Units: Minimum of 60\n"
            "(State Code: 02729: TOP Code: 061220; Academic Plan: C002729C)")
check("a record read from past its own heading, holding no degree total, takes nothing from the next heading",
      R.reconcile(misread, cin_text, LAC, cin["award"], steps=R.load_steps())[1] == [])
check("the reread files Cinema Production 02729 under its own heading, holding its 60",
      cin["record"]["program"]["section_heading"] == "Cinema Production Associate in Arts (AA) Degree"
      and cin["record"]["program"]["degree_total"] == {"min": 60, "max": 60})
other = json.loads(json.dumps(bus["record"])); other["program"]["section_heading"] = "Journalism Associate of Arts (AA) Degree"
check("a heading the page does not print reads nothing", R.reconcile(other, bus_text, LAC, bus["award"], steps=R.load_steps())[1] == [])
held = json.loads(json.dumps(bus["record"])); held["program"]["ge_units"] = {"min": 21, "max": 21}
check("a figure the reading filed stands",
      R.reconcile(held, bus_text, LAC, bus["award"], steps=R.load_steps())[0]["program"]["ge_units"] == {"min": 21, "max": 21})
check("only_with on a set step: a record without the named field is left alone",
      R.reconcile({"program": {"ge_units": {"min": None, "max": None}}, "blocks": [{"courses": [{"code": "X 1"}]}]}, "Z 9",
                  "T", "A.A. Degree", steps={"T": {"steps": [{"kind": "set", "field": "ge_units", "value": {"min": 1, "max": 1},
                                                             "pattern": "Z 9", "only_with": "degree_total"}]}})[1] == [])

print("Los Angeles City's heading above its State Code line (S639; reconcile 43136137275 held 14 of the 24)")
import _program_requirements_college as C  # noqa: E402
# pdf page 76 as pypdf gives it (page read 43134671935): the running header, then the heading, then the State Code line.
lac_76 = ("LACC 2026-2027 COLLEGE CATALOG 75\nABOUT OUR CAREER AND ACADEMIC PATHWAYS\nBusiness Administration\n"
          "Associate of Arts (AA) Degree\nMajor Units: 39  T otal Units: Minimum of 60\n"
          "(State Code: 02718; TOP CODE: 050100; Academic Plan: C002718C)\nThe Business Administration curriculum is designed\n"
          "PROGRAM STUDENT LEARNING OUTCOMES\nPROGRAM REQUIREMENTS\nMAJOR CORE COURSES (27 UNITS)\n"
          "ACCTG 021 BOOKKEEPING AND ACCOUNTING I  .................. 3\nBUS 001 INTRODUCTION TO BUSINESS  ....... 3\n"
          "BUS 017 COMPUTER USES FOR BUSINESS  ................... 3\n")
lac_prog = {"title": "BUSINESS ADMINISTRATION", "award": "A.A. Degree", "control_number": "02718"}
lac_courses = [{"code": c} for c in ("ACCTG 21", "BUS 1", "BUS 17")]
lac_above = steps_now = R.load_steps()[LAC]["heading_above_code"]
plain = C.pdf_best("https://x.edu/lacc.pdf", [lac_76], lac_prog, lac_courses, "pypdf")
kept = C.pdf_best("https://x.edu/lacc.pdf", [lac_76], lac_prog, lac_courses, "pypdf", None, lac_above)
check("without the college's setting the cut opens on the State Code line, as every other college's does",
      plain and plain["text"].startswith("[page 1]\n(State Code: 02718"))
check("with it the text keeps the title, the award and the 'Minimum of 60' line, and stops at the running header",
      kept and kept["text"].startswith("[page 1]\nBusiness Administration\nAssociate of Arts (AA) Degree\nMajor Units: 39")
      and "ABOUT OUR CAREER" not in kept["text"])
check("the codes the text finds stay the same (only their offsets move)",
      sorted(kept["found"]) == sorted(plain["found"]) and kept["coverage"] == plain["coverage"])
bus_filed = as_read(os.path.join(LAC_DIR, "02718.json"))
got, got_notes = R.reconcile(bus_filed["record"], kept["text"], LAC, bus_filed["award"], steps=R.load_steps())
check("on the kept text the steps fire for Business Administration 02718; on the cut text they cannot",
      got_notes and R.reconcile(bus_filed["record"], plain["text"], LAC, bus_filed["award"], steps=R.load_steps())[1] == [])
# A heading mid-page: the lines above it end the previous program's list; a line naming a listed course stops the walk.
mid = ("ENGLISH 270 SCIENCE FICTION – FANTASY  ....... 3\nOR ANY LIST A COURSE NOT ALREADY USED\nEnglish\n"
       "Associate of Arts (AA) Degree\nMajor Units: 21  T otal Units: Minimum of 60\n(State Code: 02751; TOP Code: 150100)\n")
start = mid.index("(State Code")
at = C.heading_above(mid, start, lac_above, [{"code": "ENGLISH 270"}])
check("the walk stops below a line naming a listed course",
      mid[at:].startswith("OR ANY LIST A COURSE") and "ENGLISH 270" not in mid[at:])
check("no setting, no walk", C.heading_above(mid, start, None, []) == start)
# A listed course two lines above the heading, inside the four-line reach: the walk stops below it.
near = ("ART 370 BEGINNING SCULPTURE  ....... 3\nSculpture Certificate\nMajor Units: 12\n"
        "(State Code: 44962; TOP Code: 100200)\n")
near_at = C.heading_above(near, near.index("(State Code"), lac_above, [{"code": "ART 370"}])
check("a listed course within reach above the heading is left out of the cut",
      near[near_at:].startswith("Sculpture Certificate\n") and "ART 370" not in near[near_at:])
# Six plain lines above the State Code line: the cut keeps exactly the four the college's setting names.
plain6 = "one\ntwo\nthree\nfour\nfive\nsix\n(State Code: 02718; TOP CODE: 050100)\n"
p6_at = C.heading_above(plain6, plain6.index("(State Code"), lac_above, [])
check("the walk keeps exactly its four lines and no more",
      lac_above["lines"] == 4 and plain6[p6_at:].startswith("three\nfour\nfive\nsix\n(State Code"))
rn = as_read(os.path.join(LAC_DIR, "14274.json"))
rn_text = ("Registered Nursing\nAssociate of Science (AS) Degree\nMajor Units: 36  T otal Units: Minimum of 72\n"
           "(State Code: 14274; TOP Code: 123010)\n")
check("Registered Nursing 14274's heading prints 'Minimum of 72': neither step reads it",
      rn["record"]["program"]["degree_total"] == {"min": 72, "max": 72}
      and R.reconcile(rn["record"], rn_text, LAC, rn["award"], steps=R.load_steps())[1] == [])
check("a heading printing 'T otal Units: 72' over 02718's record: neither step reads it",
      R.reconcile(bus_filed["record"], lac_76.replace("Minimum of 60", "72"), LAC, bus_filed["award"],
                  steps=R.load_steps())[1] == [])
check("a heading printing 'T otal Units: 60' with no 'Minimum of': neither step reads it (the floor rests on those words)",
      R.reconcile(bus_filed["record"], lac_76.replace("Minimum of 60", "60"), LAC, bus_filed["award"],
                  steps=R.load_steps())[1] == [])
check("no other college names heading_above_code",
      [k for k, v in R.load_steps().items() if v.get("heading_above_code")] == [LAC])

print("Victor Valley's noncredit course hours from the course descriptions (S639; college page read 43134526902)")
VV = "Victor Valley College"
VV_DIR = os.path.join(ROOT, "kb", "program_requirements_college", "victor_valley", "records")


def vv_filed(cn):
    """The filed record as the reader read it: a reconcile run (43139057384) files the steps' changes,
    each with what it was, so a test of the steps starts from the reading."""
    with open(os.path.join(VV_DIR, cn + ".json")) as fh:
        filed = json.load(fh)
    rec = filed.get("record") or {}
    for n in filed.get("reconciled") or []:
        if n["field"] in ("course_hours", "course_units"):
            for b in rec.get("blocks") or []:
                for c in b.get("courses") or []:
                    for e in [c] + [a for a in c.get("alternatives") or [] if isinstance(a, dict)]:
                        if e.get("code") in n["now"]:
                            e["units"], e["units_max"] = None, None
        elif n["field"] in (rec.get("program") or {}):
            rec["program"][n["field"]] = n["was"]
    return filed


hours_filed = json.load(open(os.path.join(VV_DIR, "42728.json")))
check("run 43139057384 filed Career Success with the descriptions' hours and passing as meets_top",
      [c["units"] for c in hours_filed["record"]["blocks"][0]["courses"]] == [36.0, 36.0, 36.0]
      and hours_filed["score"]["pass"] and hours_filed["score"]["arithmetic"].get("meets_top"))


# The page text as the capture reads Career Success 42728 (the read's own lines): a total, 0.0 beside each course.
vv_text = ("[Tab: REQUIREMENTS]\nTotal Certificate Hours: 96.0 - 108.0\nCourse List\nCode\nTitle\nUnits\nRequired Courses\n"
           "WKPR 011\tPersonal Growth, Development and Wellness\t0.0\nWKPR 012\tDecision Making and Problem Solving in the "
           "Workplace\t0.0\nWKPR 014\tComminication Skills in the Workforce\t0.0\nTotal Units\t0")
vv_steps = R.load_steps()
check("Victor Valley's entry has no college-level awards gate (the Redwoods lesson): course_hours, then Cal-GETC",
      not vv_steps[VV].get("awards") and [s["kind"] for s in vv_steps[VV]["steps"]] == ["course_hours", "set"])
with open(os.path.join(ROOT, "kb", vv_steps[VV]["steps"][0]["hours_file"])) as fh:
    vv_hours = json.load(fh)
check("the hours file keeps noncredit courses only: ESL 012A's 108, never ESL 12A's 54 (3.0 Units, one normalized code)",
      vv_hours["hours"].get("ESL12A") == [108.0, 108.0] and vv_hours["hours"].get("WKPR11") == [36.0, 36.0]
      and vv_hours["hours"].get("COSM101") == [279.0, 279.0] and "Lecture Hours: 36.0" in vv_hours["words"]["WKPR11"])
cs = vv_filed("42728")
new, notes = R.reconcile(cs["record"], vv_text, VV, cs["award"], steps=vv_steps)
check("Career Success's three WKPR courses take the 36 hours each description prints",
      [c["units"] for c in new["blocks"][0]["courses"]] == [36.0, 36.0, 36.0]
      and notes and notes[0]["field"] == "course_hours" and "43134526902" in notes[0]["words"])
arith = S.score(new, [], vv_text, cs["award"])["arithmetic"]
check("108 hours of single-figure courses meets the top of 96.0 - 108.0 (meets_top, S639)",
      arith["status"] == "equal" and arith["computed"] == [108.0, 108.0] and arith["pass"] and arith.get("meets_top"))
check("the filed record is left as filed", cs["record"]["blocks"][0]["courses"][0]["units"] is None)
# The page's own call wins a code it and the hours file both give (review, S640): the file gives WKPR 011 36 hours.
won, won_notes = R.reconcile(cs["record"], vv_text, VV, cs["award"], steps=vv_steps,
                             course_hours={"call": "the page's own call", "hours": {"WKPR11": [30, 30]}})
check("course_hours: the page's call (WKPR 011 at 30) wins over the hours file's 36, and the file fills the rest",
      vv_hours["hours"]["WKPR11"] == [36.0, 36.0]
      and [c["units"] for c in won["blocks"][0]["courses"]] == [30, 36.0, 36.0]
      and won_notes[0]["now"]["WKPR 011"] == 30 and won_notes[0]["words"].startswith("the page's own call"))

print("meets_top: an hours record's single-figure courses add to its printed range's top (S639)")


def hrs(units, total, measure="hours", extra=None):
    courses = [dict({"code": "WKPR %d" % (10 + i), "units": u}, **(extra or {}).get(i, {})) for i, u in enumerate(units)]
    return {"program": {"measure": measure, "total_units": {"min": total[0], "max": total[1]}},
            "blocks": [{"name": "Required Courses", "rule": "all", "courses": courses}]}


top = S.score(hrs([36, 36, 36], (96, 108)), [], None, "Noncredit program")["arithmetic"]
check("hours, 36 + 36 + 36 against 96 - 108: passes as meets_top", top["pass"] and top.get("meets_top"))
same_units = S.score(hrs([36, 36, 36], (96, 108), measure="units"), [], None, "Certificate of Achievement")["arithmetic"]
check("a units record of the same shape stays unequal (Sheet 120 card 1, narrow, governs units)",
      same_units["status"] == "unequal" and not same_units.get("meets_top"))
inside = S.score(hrs([32, 36, 36], (96, 108)), [], None, "Noncredit program")["arithmetic"]
check("an hours sum inside the range, short of its top (104 of 96 - 108), stays unequal",
      inside["status"] == "unequal" and not inside.get("meets_top"))
var = hrs([36, 36, 36], (96, 108), extra={0: {"units": 32, "units_max": 36}})
check("a variable-hours course (32-36) reads as it does today: 104-108 against 96 - 108 is unequal",
      S.score(var, [], None, "Noncredit program")["arithmetic"]["status"] == "unequal"
      and not S.hours_meets_top(var, (96.0, 108.0), 108.0, 108.0))
rep = hrs([36, 36, 36], (96, 108), extra={0: {"times": 1}})
check("a repeated course is no single figure", not S.hours_meets_top(rep, (96.0, 108.0), 108.0, 108.0))
laney = S.score(hrs([17.5, 17.5, 17.5, 17.5], (47, 70)), [], None, "Noncredit program")["arithmetic"]
check("Laney-shaped ('min 47 hours', 70 at the top of 47 - 70, far from eight ninths): stays unequal",
      laney["status"] == "unequal" and not laney.get("meets_top"))
deanza = S.score(hrs([120, 120, 120], (240, 360)), [], None, "Noncredit program")["arithmetic"]
check("De Anza-shaped (a course that need not be taken held as required, 360 of 240 - 360): stays unequal",
      deanza["status"] == "unequal" and not deanza.get("meets_top"))
ccp = S.score(hrs([16, 4, 4, 124, 132], (256, 280)), [], None, "Noncredit program")["arithmetic"]
check("Victor Valley's Critical Care Paramedic 45880 (256 - 280, 0.914 of the top): stays unequal",
      ccp["status"] == "unequal" and not ccp.get("meets_top"))
check("the ratio's tolerance takes a low end printed to one decimal place (28.0 of 31.5 is in; 7.9 of 9.0, 0.1 off, is out)",
      S.hours_meets_top(hrs([18, 13.5], (28, 31.5)), (28.0, 31.5), 31.5, 31.5)
      and not S.hours_meets_top(hrs([4.5, 4.5], (7.9, 9.0)), (7.9, 9.0), 9.0, 9.0))
# Review of Victor Valley's last three commits (S640): pin TERM_TOL between 0 and 0.1. 7.6 is 0.044 off eight ninths
# of 8.6 (7.644) and passes; 7.58 is 0.064 off and fails.
near = S.score(hrs([4.3, 4.3], (7.6, 8.6)), [], None, "Noncredit program")["arithmetic"]
far = S.score(hrs([4.3, 4.3], (7.58, 8.6)), [], None, "Noncredit program")["arithmetic"]
check("a low end inexact yet inside 0.05 of eight ninths (7.6 of 8.6) passes as meets_top; 0.064 off (7.58) does not",
      near["pass"] and near.get("meets_top") and not far["pass"] and not far.get("meets_top")
      and S.TERM_TOL == 0.05)
# The guard reads each course's alternatives too: a mutant that loops only [c] passes neither of these.
alt_none = hrs([36, 36, 36], (96, 108), extra={0: {"alternatives": [{"code": "WKPR 99", "units": None}]}})
alt_var = hrs([36, 36, 36], (96, 108), extra={0: {"alternatives": [{"code": "WKPR 99", "units": 36, "units_max": 40}]}})
alt_bare = hrs([36, 36, 36], (96, 108), extra={0: {"alternatives": ["WKPR 99"]}})
alt_one = hrs([36, 36, 36], (96, 108), extra={0: {"alternatives": [{"code": "WKPR 99", "units": 36}]}})
check("a 36-hour course whose alternative has no hours is no meets_top, by the score and by the guard",
      not S.score(alt_none, [], None, "Noncredit program")["arithmetic"].get("meets_top")
      and not S.hours_meets_top(alt_none, (96.0, 108.0), 108.0, 108.0))
check("a 36-hour course whose alternative runs 36-40 is no meets_top, by the score and by the guard",
      not S.score(alt_var, [], None, "Noncredit program")["arithmetic"].get("meets_top")
      and not S.hours_meets_top(alt_var, (96.0, 108.0), 108.0, 108.0))
check("a bare-code alternative (no hours) is refused by the guard",
      not S.hours_meets_top(alt_bare, (96.0, 108.0), 108.0, 108.0))
check("an alternative of one figure, 36, leaves the guard passing", S.hours_meets_top(alt_one, (96.0, 108.0), 108.0, 108.0))
# A recommended block counts toward neither the sum nor the guard, priced or not.
rec_blk = hrs([36, 36, 36], (96, 108))
rec_blk["blocks"].append({"name": "Recommended", "rule": "recommended", "courses": [{"code": "WKPR 20", "units": None}]})
rec_a = S.score(rec_blk, [], None, "Noncredit program")["arithmetic"]
check("an unpriced recommended block beside [36, 36, 36] leaves 108 of 96 - 108 passing as meets_top",
      rec_a["pass"] and rec_a.get("meets_top") and rec_a["computed"] == [108.0, 108.0]
      and S.hours_meets_top(rec_blk, (96.0, 108.0), 108.0, 108.0))


def shaped(rule, units, total, **block):
    rec = hrs(units, total)
    rec["blocks"][0].update(dict({"rule": rule}, **block))
    return rec


def no_top(rec, total=(96, 108)):
    a = S.score(rec, [], None, "Noncredit program")["arithmetic"]
    return not a.get("meets_top") and not a["pass"]


# The review of 587882fc reproduced each of these passing at 108 though the courses add to less (S639).
check("a choose-courses list's printed 108 over 2 of [36, 36, 36] (the courses add to 72) is no meets_top",
      no_top(shaped("choose_courses", [36, 36, 36], (96, 108), minimum=2, stated={"min": 108, "max": 108})))
check("a choose_units minimum of 108 over [36, 36] is no meets_top",
      no_top(shaped("choose_units", [36, 36], (96, 108), minimum=108)))
oe = hrs([36, 36], (96, 108)); oe["program"]["open_elective_units"] = 36
check("open elective hours added to [36, 36] are no meets_top", no_top(oe))
check("a list that fills to 108 over [36, 36] is no meets_top", no_top(shaped("all", [36, 36], (96, 108), fills_to=108)))
check("a repeated choose 2 of [27, 27] at 54 of 48 - 54 is no meets_top",
      no_top(shaped("choose_courses", [27, 27], (48, 54), minimum=2, repeats=True)))
grp = hrs([36, 36, 36], (96, 108)); grp["blocks"][0]["option_group"] = "A"
check("a block in an option group is no meets_top", not S.hours_meets_top(grp, (96.0, 108.0), 108.0, 108.0))
check("choose 2 of [9, 9, 9] at 18 of 16 - 18 (Victor Valley 44151's shape, no printed figure) passes",
      S.score(shaped("choose_courses", [9, 9, 9], (16, 18), minimum=2), [], None, "Noncredit program")["arithmetic"].get("meets_top"))
span = shaped("choose_courses", [36, 54], (48, 54), minimum=1)
check("lo == hi: choose 1 of [36, 54] against 48 - 54 stays unequal, and the guard alone refuses 36-54",
      no_top(span) and not S.hours_meets_top(span, (48.0, 54.0), 36.0, 54.0))
bare = shaped("all", [None, None, None], (96, 108), stated={"min": 108, "max": 108})
check("a course with no hours: a rule-all block priced by its printed 108 stays unequal, and the guard refuses it",
      no_top(bare) and not S.hours_meets_top(bare, (96.0, 108.0), 108.0, 108.0))
one = S.score(hrs([108, 108], (216, 216)), [], None, "Noncredit program")["arithmetic"]
check("a total of one figure still reads equal, not meets_top", one["pass"] and not one.get("meets_top"))
check("program_verdict without the record (the rescorers' call) is unchanged",
      S.program_verdict({}, (96.0, 108.0), 108.0, 108.0) == {"pass": False, "status": "unequal"})
import _program_requirements_rescore as RS  # noqa: E402
check("the rescorer moves no filed score: an unequal hours record at its top stays as filed",
      RS.rescore({"award": "Noncredit program", "record": hrs([36, 36, 36], (96, 108)),
                  "score": {"arithmetic": {"status": "unequal", "against": "program", "computed": [108.0, 108.0],
                                           "stated": [96.0, 108.0], "pass": False}}}) is None)
for cn in ("42907", "43736"):
    one = vv_filed(cn)
    got, _n = R.reconcile(one["record"], "Total Certificate Hours: 216.0", VV, one["award"], steps=vv_steps)
    check("%s: two 108-hour ESL courses add to 'Total Certificate Hours: 216.0' and pass arithmetic" % cn,
          S.score(got, [], "Total Certificate Hours: 216.0", one["award"])["arithmetic"]["pass"])
for cn in ("37006", "38352"):
    # Sheet 85 card 4 (Sam, 2026-10-16): AUTO 82.0 printed with no units; stays as read, unchecked, shown, flagged.
    one = vv_filed(cn)
    got, n37 = R.reconcile(one["record"], "AUTO 82.0\tTotal Units\t22", VV, one["award"], steps=vv_steps)
    check("%s (Sheet 85 card 4) is never changed: a credit record is not measured in hours" % cn,
          n37 == [] and got is one["record"]
          and [c["units"] for c in got["blocks"][0]["courses"] if c["code"] == "AUTO 82.0"] == [None])
filled = json.loads(json.dumps(cs["record"]))
filled["blocks"][0]["courses"][0]["units"] = 32
got = R.reconcile(filled, vv_text, VV, cs["award"], steps=vv_steps)[0]
check("an hours figure the reading gave stands", got["blocks"][0]["courses"][0]["units"] == 32
      and got["blocks"][0]["courses"][1]["units"] == 36.0)
units_rec = {"program": {"measure": "units", "total_units": {"min": 3, "max": 3}},
             "blocks": [{"name": "Required", "rule": "all", "courses": [{"code": "ESL 12A", "units": None}]}]}
check("a credit record listing ESL 12A takes no hours", R.reconcile(units_rec, "x", VV, "A.A. Degree", steps=vv_steps)[1] == [])
check("another college's hours record takes no Victor Valley hours",
      R.reconcile(cs["record"], vv_text, "Hartnell College", cs["award"], steps=vv_steps)[1] == [])

print("Victor Valley's transfer degrees take its own Cal-GETC total, 34-42 (S639; reads 43136401325, 43137395720)")
aat_text = ("[Tab: REQUIREMENTS]\nTo earn this degree complete the major coursework listed here with “C” grades or "
            "higher and the following graduation requirements:\n60 CSU transferable units;\nthe Cal-GETC pattern; and\n"
            "2.0 minimum overall CSU GPA.\nCourse List\nCode\nTitle\nUnits\nRequired Core:\t6.0\nHIST C1001\n"
            "United States History to 1877\nTotal Units\t18")
for cn in ("31788", "44287"):
    one = vv_filed(cn)
    got, gn = R.reconcile(one["record"], aat_text, VV, one["award"], steps=vv_steps)
    check("%s takes ge_units 34-42 from the catalog's own Cal-GETC certificate" % cn,
          got["program"]["ge_units"] == {"min": 34, "max": 42}
          and any("Total Units 34-42" in n["words"] for n in gn if n["field"] == "ge_units"))
    deg = S.degree_verdict(got["program"], (60.0, 60.0), one["score"]["arithmetic"]["computed"][0] + 34,
                           one["score"]["arithmetic"]["computed"][1] + 42, one["award"])
    check("%s: the major and 34-42 allow the printed 60" % cn, deg["pass"])
nursing = vv_filed("04955")
check("a local degree (Nursing A.S. 04955, VVC General Education) takes no Cal-GETC figure",
      not [n for n in R.reconcile(nursing["record"], aat_text, VV, nursing["award"], steps=vv_steps)[1]
           if n["field"] == "ge_units"])
check("a page that does not print the graduation requirement line takes nothing",
      not [n for n in R.reconcile(vv_filed("31788")["record"], "the Cal-GETC pattern", VV, "A.A- T Degree",
                                  steps=vv_steps)[1] if n["field"] == "ge_units"])
major_only = vv_filed("31612")
check("a transfer degree holding its major alone (Communication Studies 31612, no degree total) takes nothing,"
      " so its 'major only' reading stands (only_with degree_total)",
      major_only["record"]["program"]["degree_total"]["min"] is None
      and not [n for n in R.reconcile(major_only["record"], aat_text, VV, major_only["award"], steps=vv_steps)[1]
               if n["field"] == "ge_units"]
      and S.degree_reading(major_only["record"], major_only["award"])["status"] == "major only")

print("tabs_with_prose: an Overview naming every course, the course list in a hidden tab (S639, Victor Valley's EMS)")
import _program_requirements_pilot as P  # noqa: E402
ems_courses = [{"code": "EMS 82", "units": 4.5}, {"code": "EMS 83", "units": 3.5}]
ems_body = ("State Control Number: 38353\nProgram Code: EMS.ALSM2.CA\nProgram Length: 6 months\nThis certificate is for "
            "successful completion of EMS 82 Paramedic Cardiology and EMS 83 Paramedic Pharmacology.\nOffice Hours")
ems_tab = ("Course List\nCode\nTitle\nUnits\nRequired Courses\nEMS 82\tParamedic Cardiology\t4.5\n"
           "EMS 83\tParamedic Pharmacology\t3.5\nTotal Units\t8")
ems_got = {"body": ems_body, "content": ems_body + ems_tab,
           "tabPanels": [{"label": "REQUIREMENTS", "id": "requirementstextcontainer", "text": ems_tab},
                         {"label": "PROGRAM MAP", "id": "programmaptextcontainer",
                          "text": "Suggested Plan of Study\nCareer, salary, and labor market data information."}]}
fb = P.find_codes(ems_body, ems_courses)
text, _f, field = P.best_text(ems_got, fb, P.find_codes(ems_got["content"], ems_courses), ems_courses)
check("without the opt-in the Overview alone is read, as every college reads it today",
      field == "innerText" and "Total Units" not in text)
text, _f, field = P.best_text(ems_got, fb, P.find_codes(ems_got["content"], ems_courses), ems_courses, True)
check("with it, the REQUIREMENTS tab and its 'Total Units 8' are appended",
      field == "innerText+tabs" and text.endswith("Total Units\t8") and "[Tab: REQUIREMENTS]" in text)
shown = dict(ems_got, body=ems_body + "\n" + ems_tab)
check("a page whose visible text prints its own Total Units line is read as before",
      P.best_text(shown, P.find_codes(shown["body"], ems_courses), {}, ems_courses, True)[2] == "innerText")
other = dict(ems_got, tabPanels=[{"label": "REQUIREMENTS", "id": "r", "text": "Course List\nNURS 221\tNursing\t12\nTotal Units\t12"}])
check("a hidden tab that names fewer of the courses is not appended",
      P.best_text(other, fb, {}, ems_courses, True)[2] == "innerText")
# S740 adds Ventura (four records read from an Overview that names every course, the REQUIREMENTS tab and its total
# never read: college-page-read 45837455365); each opt-in names the page read that shows the tab and its total.
check("Victor Valley's entry opts in, and Ventura's (S740); no other college does",
      R.load_steps()[VV].get("tabs_with_prose") is True
      and [c for c, e in R.load_steps().items() if e.get("tabs_with_prose")] == ["Ventura College", VV]
      and all("college-page-read" in R.load_steps()[c]["tabs_with_prose_why"].lower() for c in ("Ventura College", VV))
      and "45837455365" in R.load_steps()["Ventura College"]["tabs_with_prose_why"])
no_total = dict(ems_got, tabPanels=[{"label": "REQUIREMENTS", "id": "r", "text": ems_tab.replace("\nTotal Units\t8", "")}])
check("a tab that names both courses but prints no Total Units line is not appended",
      P.best_text(no_total, fb, {}, ems_courses, True)[2] == "innerText")
hours_body = dict(ems_got, body=ems_body + "\nTotal Certificate Hours: 96.0 - 108.0")
check("a visible 'Total Certificate Hours' line is no Total Units line: the tab is still appended",
      P.best_text(hours_body, P.find_codes(hours_body["body"], ems_courses), {}, ems_courses, True)[2] == "innerText+tabs")
check("TOTAL_UNITS reads 'Total Units', never 'Total Certificate Hours' or 'Total Required'",
      P.TOTAL_UNITS.search("Total Units\t16.5") and not P.TOTAL_UNITS.search("Total Certificate Hours: 96.0")
      and not P.TOTAL_UNITS.search("Total Required 90"))

# The college module's wiring (S639 review): the flag reaches best_text only through the program dict,
# and only a college whose reconcile entry sets it stamps it.
import _program_requirements_college as C  # noqa: E402
ems_prog = {"control_number": "38353", "title": "Advanced Life Support Module 2",
            "award": "Certificate of Achievement requiring 8S/12Q to fewer than 16S/24Q units",
            "closed_list": ems_courses}
ems_page = {"url": "https://catalog.vvc.edu/degrees-certificates/emergency-medical-services/advanced-life-support-module-2-ca/",
            "h1": "Advanced Life Support Module 2 Certificate of Achievement",
            "title": "Advanced Life Support Module 2 Certificate of Achievement | Victor Valley College",
            "codes": {"EMS82", "EMS83"}, "got": ems_got, "body": ems_body, "content": ems_got["content"]}
plain = C.candidates(ems_prog, [ems_page])
opted = C.candidates(dict(ems_prog, tabs_with_prose=True), [ems_page])
check("candidates(): a program without the flag reads the Overview alone; with it, the Overview and the tab",
      plain and plain[0]["field"] == "innerText" and opted and opted[0]["field"] == "innerText+tabs"
      and "Total Units\t8" in opted[0]["text"])
_saved = (C.fetch_all, R.load_steps)
try:
    C.fetch_all = lambda path: ([{"control_number": "38353", "program_title": "Advanced Life Support Module 2",
                                  "award": "Certificate of Achievement", "status": "Active", "top_code": "125100"}]
                                if path.startswith("coci_college_programs") else
                                [{"program_control_number": "38353", "course_code": "EMS 82", "units": 4.5,
                                  "course_title": "Paramedic Cardiology"}])
    R.load_steps = lambda path=R.STEPS: {VV: {"tabs_with_prose": True}, "Other College": {}}
    stamped = C.college_programs(VV)
    unstamped = C.college_programs("Other College")
finally:
    C.fetch_all, R.load_steps = _saved
check("college_programs stamps tabs_with_prose only for a college whose entry sets it",
      stamped and all(p.get("tabs_with_prose") is True for p in stamped)
      and unstamped and not any("tabs_with_prose" in p for p in unstamped))

print("tabs_with_prose past the cap: the appended panels stay (S741, Ventura's Basic Law Enforcement Academy)")
# Ventura 35654 and 37415: an Overview that names both courses at its top and again far down, longer than the cap,
# and the REQUIREMENTS tab the opt-in appends after it.
blea_courses = [{"code": "POSC V01"}, {"code": "POSC V01A"}]
blea_body = ("Basic Law Enforcement Academy\nThe program consists of two courses: POSC V01A and POSC V01.\n"
             + "The academy sets rules of conduct, dress and attendance for every recruit.\n" * 280
             + "Recruits complete POSC V01A before POSC V01.\nContact the Criminal Justice Training Center.")
blea_tab = ("Course List\nCode\tTitle\tUnits\nRequired Courses\nPOSC V01\tBasic Law Enforcement Academy\t32\n"
            "POSC V01A\tOrientation for P.O.S.T. Regular and Modular Academy\t3.5\nTotal Units for the Certificate\t35.5")
blea_got = {"body": blea_body, "content": blea_body + blea_tab,
            "tabPanels": [{"label": "REQUIREMENTS", "id": "requirementstextcontainer", "text": blea_tab}]}
blea_fb = P.find_codes(blea_body, blea_courses)
blea_text, blea_found, blea_field = P.best_text(blea_got, blea_fb, {}, blea_courses, True)
flat_window = P.text_window(blea_text, blea_found)
check("the fixture is the failure: the opt-in appends the tab, and the capped window equals the Overview's alone",
      blea_field == "innerText+tabs" and len(blea_body) > P.TEXT_CAP and "Total Units" not in flat_window
      and flat_window == P.text_window(blea_body, blea_fb))
kept_window = P.window_keeps_tabs(blea_text, blea_found)
check("window_keeps_tabs keeps the whole tab within the cap, the visible text cut short under a line that says so",
      len(kept_window) <= P.TEXT_CAP and kept_window.endswith(blea_tab) and P.VISIBLE_CUT in kept_window
      and kept_window.startswith(flat_window[:P.VISIBLE_KEPT_MIN])
      and kept_window.index(P.VISIBLE_CUT) >= P.VISIBLE_KEPT_MIN)
check("where the cap cuts nothing the window is text_window's own, to the character",
      P.window_keeps_tabs(text, _f) == P.text_window(text, _f)
      and P.window_keeps_tabs(blea_body, blea_fb) == P.text_window(blea_body, blea_fb)
      and P.window_keeps_tabs(blea_text, {}) == P.text_window(blea_text, {}))
long_tab = dict(blea_got, tabPanels=[{"label": "REQUIREMENTS", "id": "r", "text": "Elective\t3\n" * 2000 + blea_tab}])
lt_text, lt_found, _lf = P.best_text(long_tab, blea_fb, {}, blea_courses, True)
lt_window = P.window_keeps_tabs(lt_text, lt_found)
check("panels longer than the cap leave the visible text its least, and the window stays within the cap",
      len(lt_window) == P.TEXT_CAP and lt_window.index(P.VISIBLE_CUT) == P.VISIBLE_KEPT_MIN
      and lt_window[P.VISIBLE_KEPT_MIN + len(P.VISIBLE_CUT):].startswith("\n\n[Tab: REQUIREMENTS]"))
# The second reader's finding (S741): Victor Valley 04967's shape, a short visible text ahead of panels longer than
# the cap. The least kept, taken from fewer visible characters than it, ran into the panels and printed their
# opening twice. With no more visible text than the least, the window stands as text_window cuts it.
short_got = dict(blea_got, body="Criminal Justice\nPOSC V01A and POSC V01 open the program.\n" + "Overview. " * 90,
                 tabPanels=[{"label": "REQUIREMENTS", "id": "r", "text": "Elective\t3\n" * 2000 + blea_tab}])
short_fb = P.find_codes(short_got["body"], blea_courses)
sh_text, sh_found, sh_field = P.best_text(short_got, short_fb, {}, blea_courses, True)
sh_window = P.window_keeps_tabs(sh_text, sh_found)
check("a visible text shorter than the least kept leaves the window as text_window cuts it, the panels printed once",
      sh_field == "innerText+tabs" and len(short_got["body"]) < P.VISIBLE_KEPT_MIN and len(sh_text) > P.TEXT_CAP
      and sh_window == P.text_window(sh_text, sh_found) and sh_window.count("[Tab: REQUIREMENTS]") == 1
      and P.VISIBLE_CUT not in sh_window)
for name, win, full in (("long visible text", kept_window, blea_text), ("long panels", lt_window, lt_text)):
    head = win.split(P.VISIBLE_CUT)[0]
    check("%s: the cut ends before the panels start, and nothing prints twice" % name,
          P.VISIBLE_CUT in win and "[Tab: " not in head and full.startswith(head)
          and win.count("[Tab: REQUIREMENTS]") == 1 and win.split(P.VISIBLE_CUT)[1] in full)
blea_prog = {"control_number": "35654", "shape": "certificate", "title": "Basic Law Enforcement Academy",
             "award": "Certificate of Achievement requiring 30S/45Q to fewer than 60S/90Q units", "status": "Active",
             "closed_list": blea_courses, "load_id": None}
blea_best = {"url": "https://catalog.vcccd.edu/ventura/programs-courses/police-science/basic-law-enforcement-academy-coa/",
             "got": blea_got, "field": blea_field, "label": None, "coverage": 1.0, "found": blea_found, "text": blea_text}
opted_src = C.source_record("Ventura College", dict(blea_prog, tabs_with_prose=True), {}, blea_best, "sitemap_page")
plain_src = C.source_record("Other College", blea_prog, {}, blea_best, "sitemap_page")
check("source_record: an opted-in college's source keeps the tab; any other college's is filed as before",
      "Total Units for the Certificate\t35.5" in opted_src["text"] and plain_src["text"] == flat_window
      and opted_src["source"]["text_from"] == plain_src["source"]["text_from"] == "innerText+tabs")
inner = dict(blea_best, field="innerText", text=blea_body, found=blea_fb)
check("source_record: a page read from its visible text alone is windowed as before, opted in or not",
      C.source_record("Ventura College", dict(blea_prog, tabs_with_prose=True), {}, inner, "sitemap_page")["text"]
      == P.text_window(blea_body, blea_fb))

print("the opt-in's self-recall on Ventura's filed pages (S741): what it moves, and that it moves nothing elsewhere")
# Held answers: the two captures filed for Ventura, the same 297 pages read 35 minutes apart, the first without the
# opt-in (capture.json, run 45847865286) and the second with it (capture_preview.json, the free capture
# 45853684392). Each files a fingerprint of the text every program would send the model, so the two files say page
# by page what the opt-in changed. Seven pages moved (their text is read from innerText+tabs where it was
# innerText); on five the text changed, and on two, 35654 and 37415, it did not, the cap cutting the appended tab:
# right on 5 and no gain on 2, which window_keeps_tabs() above closes. Three states pass: the two captures as
# filed in S740; the same capture beside a later free capture read with window_keeps_tabs, where the text of all
# seven differs from the capture's; or a later read filed over both, where each of the seven is read from
# innerText+tabs.
import json as _json  # noqa: E402
VEN = os.path.join(ROOT, "kb", "program_requirements_college", "ventura")
MOVED = ["35654", "37415", "40179", "44994", "44995", "46400", "46401"]
SAME_TEXT = ["35654", "37415"]


def _ven(name):
    path = os.path.join(VEN, name)
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as fh:
        return _json.load(fh)


ven_cap, ven_pre = _ven("capture.json"), _ven("capture_preview.json")
if str(ven_cap.get("run")) == "45847865286" and str(ven_pre.get("run")) == "45853684392":
    recorded = {n[:-5] for n in os.listdir(os.path.join(VEN, "records")) if n.endswith(".json")}
    listed = (ven_pre.get("would_extract") or {}).get("list") or []
    moved = sorted(e["control_number"] for e in listed if e["control_number"] in recorded)
    check("with the opt-in, seven of Ventura's filed pages move, each at the address and coverage it had (%r)" % moved,
          moved == MOVED and all(e["url"] == e["was_url"] and e["coverage"] == e["was_coverage"] for e in listed)
          and (ven_cap.get("would_extract") or {}).get("programs") == 0)
    fa, fb2 = ven_cap.get("fingerprints") or {}, ven_pre.get("fingerprints") or {}
    changed = sorted(cn for cn in fa if cn in fb2 and fa[cn]["sha256"] != fb2[cn]["sha256"])
    check("the text changed on five of the seven and on no other page of the 174 (%r)" % changed,
          set(fa) == set(fb2) and len(fa) == 174 and changed == sorted(set(MOVED) - set(SAME_TEXT)))
    check("35654 and 37415 moved with their text the same to the character: the cap cut the appended tab",
          all(fa[cn]["sha256"] == fb2[cn]["sha256"] for cn in SAME_TEXT))
elif str(ven_cap.get("run")) == "45847865286" and ven_pre.get("fingerprints"):
    fa, fb2 = ven_cap.get("fingerprints") or {}, ven_pre.get("fingerprints") or {}
    still = sorted(cn for cn in MOVED if (fa.get(cn) or {}).get("sha256") == (fb2.get(cn) or {"sha256": None})["sha256"])
    check("a later free capture (run %s), read with window_keeps_tabs: the text of all seven moved pages differs "
          "from the capture's, 35654 and 37415 among them (unchanged: %r)" % (ven_pre.get("run"), still),
          not still and all(cn in fb2 for cn in MOVED))
    if str(ven_pre.get("run")) == "45955854213":
        changed = sorted(cn for cn in fa if cn in fb2 and fa[cn]["sha256"] != fb2[cn]["sha256"])
        check("free capture 45955854213: the seven are the only pages of the 174 whose text differs (%r)" % changed,
              set(fa) == set(fb2) and len(fa) == 174 and changed == MOVED)
else:
    ven_src = {s["control_number"]: s for s in _ven("sources.json")}
    # A read with only= refiles the named programs' sources; a program it does not name keeps its source as filed
    # (46400 and 46401, passing, after S741's read 45964322406), so those two may still read innerText.
    named = [cn for cn in MOVED if cn not in ("46400", "46401")]
    check("a later read is filed: each moved page it named is read from innerText+tabs",
          all(((ven_src.get(cn) or {}).get("source") or {}).get("text_from") == "innerText+tabs" for cn in named)
          and all(((ven_src.get(cn) or {}).get("source") or {}).get("text_from") in ("innerText", "innerText+tabs")
                  for cn in ("46400", "46401")))

print("West Valley's transfer degrees (S639; college page read 43138048261; the areas summed, Sam's count extended)")
WV = "West Valley College"


def _wv(cn):
    """The filed record as the reading left it: a reconcile run's notes undone (each names what it was)."""
    with open(os.path.join(ROOT, "kb/program_requirements_college/west_valley/records/%s.json" % cn)) as fh:
        filed = json.load(fh)
    rec = json.loads(json.dumps(filed["record"]))
    for n in reversed(filed.get("reconciled") or []):
        rec["program"][n["field"]] = n["was"]
    return dict(filed, record=rec)


# Sociology AA-T 30972 and Geography A.A. 07619, as the capture reads them (read 43138048261).
wv_soc = ("Sociology\nAssociate in Arts Degree for Transfer\nStudents must complete the following requirements: 1. 60 "
          "semester or 90 quarter CSU-transferable units. 2. the California General Education Transfer Curriculum "
          "pattern (Cal-GETC). 3. a minimum of 18 semester or 27 quarter units in the major\n"
          "Major Electives List A: Select two. (6 units)\nTotal Major Units: 19 units\n"
          "CSU transferable elective courses are required when the major units plus transfer GE units total is less "
          "than 60.")
wv_geo = ("Geography\nAssociate in Arts Degree\nTotal Major Units: 22 units\nCompletion of WVC or Cal-GETC General "
          "Education patterns. Students whose goal is to obtain a bachelor's degree should complete the Cal-GETC General "
          "Education pattern.\nComplete additional degree-applicable units to meet the minimum 60-unit Associate Degree "
          "requirements.")
soc, geo, eco = _wv("30972"), _wv("07619"), _wv("33023")
got, got_notes = R.reconcile(soc["record"], wv_soc, WV, soc["award"], steps=R.load_steps())
check("a transfer degree naming Cal-GETC takes the 34 summed from the catalog's areas",
      got["program"]["ge_units"] == {"min": 34, "max": 34}
      and any("SUMMED FROM THE AREAS" in n["words"] for n in got_notes))
check("the electives sentence makes the 60 a floor", got["program"].get("degree_total_minimum") is True)
wv_closed = lambda f: [{"code": c["code"], "units": None} for b in f["record"]["blocks"] for c in b["courses"]]  # noqa: E731
check("Sociology AA-T reads equal once both are set, and incomplete before",
      S.score(got, wv_closed(soc), wv_soc, soc["award"])["arithmetic"]["pass"]
      and not S.score(soc["record"], wv_closed(soc), wv_soc, soc["award"])["arithmetic"]["pass"])
# Economics AA-T 33023: a 22-28 major with the 34 straddles the 60 (56-62); the floor meets it.
eco_text = wv_soc.replace("Total Major Units: 19 units", "Total Major Units: 22-28 units")
eco_got = R.reconcile(eco["record"], eco_text, WV, eco["award"], steps=R.load_steps())[0]
check("Economics AA-T, straddling the 60, meets the floor",
      S.score(eco_got, wv_closed(eco), eco_text, eco["award"])["arithmetic"]["pass"])
check("a local A.A. naming 'WVC or Cal-GETC' takes neither",
      R.reconcile(geo["record"], wv_geo, WV, geo["award"], steps=R.load_steps())[1] == []
      and R.reconcile(geo["record"], wv_soc, WV, geo["award"], steps=R.load_steps())[1] == [])
check("a certificate takes neither",
      R.reconcile(soc["record"], wv_soc, WV, "Certificate of Achievement", steps=R.load_steps())[1] == [])
# Negative pages (review of #3137): a transfer page that names no Cal-GETC words, and one whose only 'elective'
# is a major-electives heading, so neither step's pattern can be loosened unseen.
wv_no_getc = wv_soc.replace("2. the California General Education Transfer Curriculum pattern (Cal-GETC). ", "")
check("a transfer page naming no Cal-GETC words takes no general education figure",
      R.reconcile(soc["record"], wv_no_getc, WV, soc["award"], steps=R.load_steps())[0]["program"]["ge_units"]
      == soc["record"]["program"]["ge_units"])
wv_no_floor = (wv_soc.split("CSU transferable elective")[0]
               + "Major Electives List B (or any course not used above): select one elective course.\n"
               + "A student with less than 60 units completed should meet with a counselor.")
check("a transfer page with a Major Electives heading and 'less than 60' elsewhere keeps its 60 exact",
      not R.reconcile(soc["record"], wv_no_floor, WV, soc["award"],
                          steps=R.load_steps())[0]["program"].get("degree_total_minimum"))
check("a figure the reading filed stands",
      R.reconcile({"program": dict(soc["record"]["program"], ge_units={"min": 37, "max": 39}),
                   "blocks": soc["record"]["blocks"]}, wv_soc, WV, soc["award"],
                  steps=R.load_steps())[0]["program"]["ge_units"] == {"min": 37, "max": 39})

print("Berkeley City's local degrees (S639; college page reads 43138963119 and 43140339800)")
BCC = "Berkeley City College"


def _bcc(cn):
    """The filed record as the reading left it: a reconcile run's notes undone (each names what it was)."""
    with open(os.path.join(ROOT, "kb/program_requirements_college/berkeley_city/records/%s.json" % cn)) as fh:
        filed = json.load(fh)
    rec = json.loads(json.dumps(filed["record"]))
    for n in reversed(filed.get("reconciled") or []):
        rec["program"][n["field"]] = n["was"]
    return dict(filed, record=rec)


def _bcc_closed(filed):
    return [{"code": c["code"], "units": None} for b in filed["record"]["blocks"] for c in b["courses"]]


# The pages' own lines, as cq_view joins them (read 43138963119): ASL A.A. 01101 (node 39977), Fundamentals of Data
# Science A.S. 45941 (node 41937) and English AA-T 31138 (node 40014).
bcc_asl = ("American Sign Language - A.A. Degree\nRequirements\nRequired Courses\n30.0\nASL 050\n"
           "Major Requirements\n30\nGeneral Education and Electives\n30\nTotal Units\n60\nSummary")
bcc_ds = ("Fundamentals of Data Science - A.S. Degree\nMajor Requirements\n36-40\n"
          "General Education and Elective Units\n20-24\nTotal Units\n60\nSummary")
bcc_en = ("English - AA-T Degree\nMajor Requirements\n22\nGeneral Education (Cal-GETC) and Elective Courses\n38\n"
          "Total Units\n60\nSummary\nThe California General Education Transfer Curriculum (Cal-GETC)")
asl, ds, en = _bcc("01101"), _bcc("45941"), _bcc("31138")
got, got_notes = R.reconcile(asl["record"], bcc_asl, BCC, asl["award"], steps=R.load_steps())
check("a local A.A. printing 'General Education and Electives 30' takes the catalog's 18 and the electives rule",
      got["program"]["ge_units"] == {"min": 18, "max": 18} and got["program"].get("electives_fill_degree") is True)
check("the note cites the Associate Degree Requirements tab",
      any("at least 18 units in general education" in n["words"] for n in got_notes))
check("ASL A.A. reads equal: 30 + 18, electives to 60",
      S.score(got, _bcc_closed(asl), bcc_asl, asl["award"])["arithmetic"]["pass"]
      and not S.score(asl["record"], _bcc_closed(asl), bcc_asl, asl["award"])["arithmetic"]["pass"])
ds_got = R.reconcile(ds["record"], bcc_ds, BCC, ds["award"], steps=R.load_steps())[0]
check("the 'General Education and Elective Units 20-24' spelling reads equal too",
      S.score(ds_got, _bcc_closed(ds), bcc_ds, ds["award"])["arithmetic"]["pass"])
check("the combined figure is never read as general education",
      got["program"]["ge_units"] != {"min": 30, "max": 30} and ds_got["program"]["ge_units"] == {"min": 18, "max": 18})
check("a transfer degree takes neither (its line names Cal-GETC, and the gate is local)",
      R.reconcile(en["record"], bcc_en, BCC, en["award"], steps=R.load_steps())[1] == []
      and R.reconcile(en["record"], bcc_asl, BCC, en["award"], steps=R.load_steps())[1] == [])
check("a certificate takes neither",
      R.reconcile(asl["record"], bcc_asl, BCC, "Certificate of Achievement", steps=R.load_steps())[1] == [])
# Negative pages (review of #3138): a local page printing general education on its own line, and one naming
# Cal-GETC in a sentence, with no combined line, so neither pattern can be loosened to "General Education" unseen.
bcc_ge_line = ("Sample - A.A. Degree\nMajor Requirements\n30\nGeneral Education\n21\nElectives\n9\nTotal Units\n60")
bcc_getc_sentence = ("Sample - A.A. Degree\nMajor Requirements\n30\nStudents planning to transfer should complete the "
                     "General Education Transfer Curriculum (Cal-GETC) and electives.\nTotal Units\n60")
check("a local page with a separate 'General Education 21' line takes neither",
      R.reconcile(asl["record"], bcc_ge_line, BCC, asl["award"], steps=R.load_steps())[1] == [])
check("a local page naming Cal-GETC in a sentence, with no combined line, takes neither",
      R.reconcile(asl["record"], bcc_getc_sentence, BCC, asl["award"], steps=R.load_steps())[1] == [])
# A record that already holds a general education figure keeps it and takes no flag beside it (16645 filed the
# combined line's 21 as its ge_units; a curator reads that figure, the entry names it).
held = {"program": dict(asl["record"]["program"], ge_units={"min": 21, "max": 21}), "blocks": asl["record"]["blocks"]}
held_got, held_notes = R.reconcile(held, bcc_asl, BCC, asl["award"], steps=R.load_steps())
check("a filed general education figure is not overwritten, and no step fires beside it",
      held_got["program"]["ge_units"] == {"min": 21, "max": 21} and held_notes == [])

print("Rio Hondo's transfer degrees (S639; college page reads 43137946308 and 43139467468; the areas summed, Sam's count extended)")
RH = "Rio Hondo College"
# Sociology AA-T 30648 (node 24312), as the capture joins it (read 43137946308).
rh_text = ("SOCIOLOGY - Associate in Arts for Transfer\nRequirements\nRequired Courses\nUnits: 6.0\n"
           "LIST B: Choose ONE of the following courses or one not used above:\nUnits: 3.0\nSOC 105\n"
           "Cal-GETC Pattern (units will vary)\nTransferable Electives as needed to reach 60 transferable units\n"
           "DEGREE TOTAL 60 units\nTotal : 19.0\nSummary\n"
           "Completion of the California General Education Transfer Curriculum (Cal-GETC).")


def _rh(cn):
    """The filed record as the reading left it: a reconcile run's notes undone (each names what it was)."""
    with open(os.path.join(ROOT, "kb/program_requirements_college/rio_hondo/records/%s.json" % cn)) as fh:
        filed = json.load(fh)
    rec = json.loads(json.dumps(filed["record"]))
    for n in reversed(filed.get("reconciled") or []):
        rec["program"][n["field"]] = n["was"]
    return dict(filed, record=rec)


rh_filed = _rh("30648")
rh = rh_filed["record"]
got, got_notes = R.reconcile(rh, rh_text, RH, rh_filed["award"], steps=R.load_steps())
check("a transfer degree naming 'Cal-GETC Pattern (units will vary)' takes the catalog's Cal-GETC figure",
      got["program"]["ge_units"] == {"min": 34, "max": 34} and got_notes and got_notes[0]["field"] == "ge_units")
check("the note cites Rio Hondo's own catalog", any("SUMMED FROM THE AREAS" in n["words"] for n in got_notes))
closed = [{"code": c["code"], "units": None} for b in rh["blocks"] for c in b["courses"]]
check("Sociology AA-T reads equal: 19 + 34 with transferable electives to 60",
      S.score(got, closed, rh_text, rh_filed["award"])["arithmetic"]["pass"]
      and not S.score(rh, closed, rh_text, rh_filed["award"])["arithmetic"]["pass"])
# Social Work 33785, an A.A., held the AA-T's page (39982's) until S880 emptied it: the catalog prints the AA-T alone. The
# AA-T's own record stands in for that reading here, and its own award beside it takes the note the A.A. does not.
sw = _rh("39982")
check("a local A.A. read from a transfer page takes none",
      R.reconcile(sw["record"], rh_text, RH, "A.A. Degree", steps=R.load_steps())[1] == []
      and R.reconcile(sw["record"], rh_text, RH, sw["award"], steps=R.load_steps())[1] != [])
check("a certificate takes none", R.reconcile(rh, rh_text, RH, "Certificate of Achievement", steps=R.load_steps())[1] == [])
# Rio Hondo's own step reads only its line. The statewide Cal-GETC rule (Sheet 187 card 5, S648) asks the
# college's other section headings, which these calls do not give, so it holds and no note is written.
college_notes = lambda notes: [n for n in notes if not n.get("statewide")]
statewide_34 = lambda notes: notes == []
_rh_none = R.reconcile(rh, rh_text.replace("Cal-GETC Pattern (units will vary)", ""), RH, rh_filed["award"],
                       steps=R.load_steps())[1]
check("a page without the line takes none of Rio Hondo's step",
      college_notes(_rh_none) == [] and statewide_34(_rh_none))
check("a figure the reading filed stands",
      R.reconcile({"program": dict(rh["program"], ge_units={"min": 37, "max": 39}), "blocks": rh["blocks"]}, rh_text, RH,
                  rh_filed["award"], steps=R.load_steps())[0]["program"]["ge_units"] == {"min": 37, "max": 39})
# Negative pages (review of #3136): the pattern's two halves, each alone.
_rh_half = R.reconcile(rh, rh_text.replace("Cal-GETC Pattern (units will vary)", "Cal-GETC Pattern"), RH,
                       rh_filed["award"], steps=R.load_steps())[1]
check("a page printing 'Cal-GETC Pattern' without '(units will vary)' takes none of Rio Hondo's step",
      college_notes(_rh_half) == [] and statewide_34(_rh_half))
_rh_elec = R.reconcile(rh, rh_text.replace("Cal-GETC Pattern (units will vary)", "Transferable Electives (units will vary)")
                       .replace("(Cal-GETC)", ""), RH, rh_filed["award"], steps=R.load_steps())[1]
check("a page whose 'units will vary' sits on an electives line, with no Cal-GETC line, takes none of Rio Hondo's step",
      college_notes(_rh_elec) == [] and statewide_34(_rh_elec))

print("The statewide Cal-GETC 34 (Sam, Sheet 187 card 5, 2026-11-13): each gate on a fixture")
_cg_first = len(results)
# A college with no steps of its own, so only the statewide rule can fill. Each variant breaks one gate and must
# leave the record alone; removing that gate from calgetc_hold makes its check fail.
CG_COLLEGE = "Fixture Community College"
CG_HEAD = "Sociology - Associate in Arts for Transfer"
CG_TEXT = (CG_HEAD + "\nRequired Core\nSOC 101 3\nSOC 102 3\nList A: choose two\n6\n"
           "General Education: Cal-GETC Pattern\nTransferable Electives as needed to reach 60 units\nTotal Units 60\n")
CG_REC = {"program": {"section_heading": CG_HEAD, "ge_pattern": "Cal-GETC", "ge_units": {"min": None, "max": None},
                      "degree_total": {"min": 60, "max": 60}, "total_units": {"min": 18, "max": 18},
                      "electives_fill_degree": True},
          "blocks": [{"kind": "required", "courses": [{"code": "SOC 101"}, {"code": "SOC 102"}]}]}
CG_AWARD = "A.A- T Degree"
CG_SIBS = [{"control_number": "90009", "title": "Anthropology", "section_heading": "Anthropology - Associate in Arts for Transfer"}]
# The fixture college's statewide step (d-calgetc-34-per-college-evidence-s648): the rule runs only where it is.
CG_STEP = {"statewide_cal_getc": {"evidence": "fixture: the catalog's Cal-GETC page prints no unit figure",
                                  "checked": "2026-11-13", "hold": {"90077": "a fixture held by name"}}}
CG_STEPS = {CG_COLLEGE: CG_STEP}


def cg(rec=None, text=None, award=CG_AWARD, title="Sociology", siblings=CG_SIBS, steps=None, control_number=None):
    return R.reconcile(rec or CG_REC, CG_TEXT if text is None else text, CG_COLLEGE, award,
                       steps=CG_STEPS if steps is None else steps, title=title, siblings=siblings,
                       control_number=control_number)


def cg_prog(**kw):
    return dict(CG_REC, program=dict(CG_REC["program"], **kw))


def cg_text(old, new):
    assert old in CG_TEXT, old
    return CG_TEXT.replace(old, new)


cg_out, cg_notes = cg()
check("a transfer degree naming Cal-GETC alone, its sum under 60 with electives filling, takes the statewide 34",
      cg_out["program"]["ge_units"] == {"min": 34, "max": 34} and len(cg_notes) == 1
      and cg_notes[0]["field"] == "ge_units" and cg_notes[0]["was"] == {"min": None, "max": None}
      and cg_notes[0].get("statewide") == "cal_getc_34" and cg_notes[0].get("standing") == "under")
check("the note names the section's Cal-GETC words and the ruling as its source",
      "General Education: Cal-GETC Pattern" in cg_notes[0]["words"]
      and "statewide Cal-GETC, 34 units; Sam, Sheet 187 card 5, 2026-11-13" in cg_notes[0]["words"])
check("the input record is not changed", CG_REC["program"]["ge_units"] == {"min": None, "max": None})
check("gate: a college with no statewide_cal_getc step fills nothing, even a record passing every other gate",
      cg(steps={})[1] == [] and cg(steps={CG_COLLEGE: {"statewide_cal_getc": {"evidence": " "}}})[1] == []
      and cg(steps={CG_COLLEGE: {"steps": []}})[1] == [])
check("gate: a record the step holds by name takes nothing", cg(control_number="90077")[1] == []
      and len(cg(control_number="90078")[1]) == 1)
check("gate: an explicit 0 GE units is a reading, and is held",
      cg(cg_prog(ge_units={"min": 0, "max": 0}))[1] == [] and cg(cg_prog(ge_units=0))[1] == [])
check("gate: an empty siblings list is unknown, and is held", cg(siblings=[])[1] == [])
check("exact: major 18 + 34 + 8 stated electives is 60, and fills",
      cg(cg_prog(electives_fill_degree=False, open_elective_units=8))[1][0]["standing"] == "exact")
_s81 = cg(cg_prog(electives_fill_degree=False))[1]
check("a short transfer record at 60 with no electives stated fills, on Sam's Sheet 81 card 2 (basis sheet-81)",
      len(_s81) == 1 and _s81[0]["standing"] == "under" and _s81[0].get("basis") == "sheet-81")
check("the stated basis: a record saying electives fill the degree is under with basis stated",
      R.calgetc_standing(CG_REC["program"], CG_AWARD).get("basis") == "stated")
check("gate: a short sum the Sheet 81 reading does not take (an open electives figure under 60) is held",
      cg(cg_prog(electives_fill_degree=False, open_elective_units=4))[1] == []
      and R.calgetc_standing(dict(CG_REC["program"], electives_fill_degree=False, open_elective_units=4),
                             CG_AWARD)["standing"] == "short")
check("gate: a short local record at 60 does not fill, and its standing never reads Sheet 81",
      cg(cg_prog(electives_fill_degree=False), award="A.A. Degree")[1] == []
      and R.calgetc_standing(dict(CG_REC["program"], electives_fill_degree=False,
                                  section_heading="Sociology - Associate in Arts"), "A.A. Degree")["standing"] == "short")
check("gate: a short transfer record whose degree total is not 60 does not fill",
      cg(cg_prog(electives_fill_degree=False, degree_total={"min": 90, "max": 90}))[1] == [])
check("unknown: a record with no major units has no sum, and is held",
      R.calgetc_standing(dict(CG_REC["program"], total_units={"min": None, "max": None}), CG_AWARD)["standing"] == "unknown"
      and cg(cg_prog(total_units={"min": None, "max": None}))[1] == [])
check("gate: a sum past 60 (overlap) is held", cg(cg_prog(total_units={"min": 30, "max": 30}))[1] == [])
_dc = cg(cg_prog(total_units={"min": 30, "max": 30}),
         cg_text("Total Units 60", "Courses may be double counted toward the major and general education.\nTotal Units 60"))[1]
check("an overlap the section states double counting for fills, and quotes the words",
      len(_dc) == 1 and _dc[0]["standing"] == "overlap" and "double count" in _dc[0]["double_count"])
check("gate: a local degree takes nothing", cg(award="A.A. Degree")[1] == [])
check("gate: a certificate takes nothing", cg(award="Certificate of Achievement")[1] == [])
for g in ("IGETC", "CSU GE-Breadth", "Local General Education Pattern", "Local General Education or Cal-GETC",
          "Cal-GETC or CSU GE-Breadth", "Cal-GETC-Breadth", "Cal-GETC (34 units)", "", None):
    check("gate: a pattern other than Cal-GETC alone (%r) takes nothing" % g, cg(cg_prog(ge_pattern=g))[1] == [])
for g in ("CalGETC", "CAL-GETC", "California General Education Transfer Curriculum (Cal-GETC)", "Cal-GETC pattern"):
    check("Cal-GETC alone by another spelling (%r) takes it" % g, len(cg(cg_prog(ge_pattern=g))[1]) == 1)
held = cg(cg_prog(ge_units={"min": 37, "max": 39}))
check("gate: a figure the reading holds stands", held[1] == [] and held[0]["program"]["ge_units"] == {"min": 37, "max": 39})
check("gate: a degree total of 90 (quarter units, Lake Tahoe) is held",
      cg(cg_prog(degree_total={"min": 90, "max": 90}))[1] == [])
check("gate: a degree total of 72-75 (UCTP Chemistry, Los Angeles City 40232) is held",
      cg(cg_prog(degree_total={"min": 72, "max": 75}))[1] == [])
check("gate: no degree total is held", cg(cg_prog(degree_total={"min": None, "max": None}))[1] == [])
check("gate: a UCTP heading is held",
      cg(cg_prog(section_heading="UCTP Sociology Associate in Arts for Transfer"),
         cg_text(CG_HEAD, "UCTP Sociology Associate in Arts for Transfer"))[1] == [])
check("gate: a UC Transfer title is held", cg(title="Sociology for UC Transfer")[1] == [])
for line in ("General Education: Cal-GETC (one course each from Areas 1A, 1B, 4)", "General Education: Cal-GETC for STEM",
             "General Education: Cal-GETC Area 5 courses"):
    check("gate: a partial Cal-GETC line (%r) is held" % line, cg(text=cg_text("General Education: Cal-GETC Pattern", line))[1] == [])
check("gate: a page that does not print the record's heading takes nothing",
      cg(text=cg_text(CG_HEAD, "Psychology - Associate in Arts for Transfer"))[1] == [])
check("gate: with no sibling headings the section's end is unknown, so the record is held", cg(siblings=None)[1] == [])
_next = "\nAnthropology - Associate in Arts for Transfer\nGeneral Education: Cal-GETC Pattern\n"
check("the section ends at the next sibling's heading: Cal-GETC named only there is no evidence",
      cg(text=cg_text("General Education: Cal-GETC Pattern\n", "") + _next)[1] == [])
check("and a figure printed only in the next program's section does not hold this one",
      len(cg(text=CG_TEXT + "\nAnthropology - Associate in Arts for Transfer\nGeneral Education: Cal-GETC Pattern 37 units\n")[1]) == 1)
check("gate: Cal-GETC named only before the record's heading (another program's section) is no evidence",
      cg(text="General Education: Cal-GETC Pattern\n" + cg_text("General Education: Cal-GETC Pattern\n", ""))[1] == [])
for name, line in (("on one line with no unit word", "General Education (Cal-GETC) and Elective Courses 26"),
                   ("a range on the line", "Cal-GETC Pattern 37-39"),
                   ("with units", "Cal-GETC Pattern 37-39 units"),
                   ("with credits", "Cal-GETC Pattern 37 credits"),
                   ("after a tab", "Cal-GETC Pattern\t37"),
                   ("after a colon", "Cal-GETC Units: 37"),
                   ("a decimal after a colon", "Cal-GETC: 34.0"),
                   ("two decimals in a range", "General Education (Cal-GETC) and Elective Units 41.00- 42.00"),
                   ("before the name", "39 units General Education (Cal-GETC)"),
                   ("in the cell below", "General Education (Cal-GETC) and Elective Courses\n38"),
                   ("two decimals in the cell below", "General Education (Cal-GETC) and Elective Courses\n42.00"),
                   ("a Units: label then the figure", "General Education (Cal-GETC)\nUnits:\n37"),
                   ("Units: 37 below", "General Education (Cal-GETC)\nUnits: 37"),
                   ("a bare figure on the line above", "37\nGeneral Education (Cal-GETC)")):
    check("gate: a printed figure (%s) wins" % name,
          cg(text=cg_text("General Education: Cal-GETC Pattern", line))[1] == [])
for name, line in (("in parentheses", "General Education: Cal-GETC (34)"),
                   ("a range in parentheses", "General Education: Cal-GETC Pattern (34-37)"),
                   ("before the name", "34 Cal-GETC"),
                   ("in a table row", "| Cal-GETC | 37 |"),
                   ("after a blank line", "General Education: Cal-GETC Pattern\n\n34"),
                   ("with a mark after it", "Cal-GETC 34*"),
                   ("on a general education line without the name", "General Education Units: 37\nCal-GETC pattern")):
    check("gate: the broad figure hold (%s) holds" % name,
          cg(text=cg_text("General Education: Cal-GETC Pattern", line))[1] == [])
for name, line in (("a page number", "General Education: Cal-GETC Pattern (see page 37)"),
                   ("units in the major", "General Education: Cal-GETC Pattern; 24 units in the major"),
                   ("the degree total", "General Education: Cal-GETC Pattern toward the 60 units"),
                   ("area of emphasis", "General Education: Cal-GETC Pattern and the area of emphasis")):
    check("the broad hold ignores %s, and the record fills" % name,
          len(cg(text=cg_text("General Education: Cal-GETC Pattern", line))[1]) == 1)
for name, line in (("Intersegmental", "Cal-GETC Pattern; Intersegmental General Education Transfer Curriculum"),
                   ("CSU spelled out", "Cal-GETC Pattern; California State University General Education Breadth"),
                   ("CSU Breadth", "Cal-GETC Pattern; CSU Breadth"),
                   ("IGETC", "Cal-GETC Pattern; IGETC"),
                   ("Cal-GETC or a local pattern", "Cal-GETC or Fixture College General Education"),
                   ("a local pattern or Cal-GETC", "Fixture College General Education or Cal-GETC")):
    check("gate: another pattern in the section (%s) holds" % name,
          cg(text=cg_text("General Education: Cal-GETC Pattern", line))[1] == [])
_pair = [{"control_number": "42300", "title": "Sociology 2.0", "section_heading": "Sociology 2.0 - Associate in Arts for Transfer"}] + CG_SIBS
_pair_text = cg_text(CG_HEAD, "Sociology 2.0 - Associate in Arts for Transfer")
_pair_rec = cg_prog(section_heading="Sociology 2.0 - Associate in Arts for Transfer")
check("gate: the legacy number reading its 2.0 sibling's section is held (Lassen 31297 and 42300)",
      cg(_pair_rec, _pair_text, title="Sociology", siblings=_pair)[1] == []
      and R.calgetc_legacy_of("Sociology", "Sociology 2.0 - Associate in Arts for Transfer", _pair) == "42300")
check("and the 2.0 number itself fills",
      len(cg(_pair_rec, _pair_text, title="Sociology 2.0",
             siblings=[{"control_number": "31297", "title": "Sociology",
                        "section_heading": "Sociology 2.0 - Associate in Arts for Transfer"}] + CG_SIBS)[1]) == 1)
_own = cg(steps={CG_COLLEGE: dict(CG_STEP, steps=[{"kind": "set", "field": "ge_units", "pattern": r"Cal-GETC Pattern",
                                                    "value": {"min": 37, "max": 37}}])})
check("order: a college's own set step for ge_units runs first and wins; no statewide note is written",
      _own[0]["program"]["ge_units"] == {"min": 37, "max": 37} and _own[1]
      and not any(n.get("statewide") for n in _own[1]))
check("a record filled once is left alone the next time", cg(cg_out)[1] == [])
# The trace a reconcile run prints for each record the rule asks about.
check("the trace: filled, filled by the college's figure, held with the reason, and silent for any other record",
      R.calgetc_trace("90001", CG_REC, cg_notes, CG_TEXT, CG_AWARD, "Sociology", CG_SIBS, CG_STEP)
      == "cal-getc 90001 filled: the statewide 34"
      and R.calgetc_trace("90001", CG_REC, _own[1], CG_TEXT, CG_AWARD, "Sociology", CG_SIBS, CG_STEP)
      .startswith("cal-getc 90001 filled by the college's own figure")
      and R.calgetc_trace("90001", CG_REC, [], CG_TEXT, CG_AWARD, "Sociology", CG_SIBS, {})
      .startswith("cal-getc 90001 held: no statewide_cal_getc step")
      and R.calgetc_trace("90001", CG_REC, [], CG_TEXT, "A.A. Degree", "Sociology", CG_SIBS, CG_STEP) is None)
# The plan's measure reads the same record gates: four filed records, one admitted.
import _program_requirements_readings_measure as RM  # noqa: E402
_sc = {"coverage": {"pass": True}, "invented": {"pass": True}, "pass": False,
       "arithmetic": {"pass": False, "status": "unequal", "why": []}}
_plan_recs = [{"college": CG_COLLEGE, "control_number": cn, "award": aw, "title": "Sociology", "record": rec, "score": _sc}
              for cn, aw, rec in (("90001", CG_AWARD, CG_REC), ("90002", "A.A. Degree", CG_REC),
                                  ("90003", CG_AWARD, cg_prog(ge_pattern="Local GE or Cal-GETC")),
                                  ("90004", CG_AWARD, cg_prog(degree_total={"min": 90, "max": 90})))]
_plan = RM.cal_getc_34_plan(_plan_recs, "abc123", "2026-11-13", steps=CG_STEPS)
_plan_off = RM.cal_getc_34_plan(_plan_recs, "abc123", "2026-11-13", steps={})
check("the plan admits only the record the rule's record gates admit, with its standing and the measure's commit",
      [r["control_number"] for r in _plan["colleges"].get(CG_COLLEGE, [])] == ["90001"]
      and _plan["colleges"][CG_COLLEGE][0]["standing"] == "under" and _plan["counts"]["fills"] == 1
      and _plan["measured_on"]["commit"] == "abc123" and _plan["source_words"] == R.CAL_GETC_SOURCE
      and _plan["colleges"][CG_COLLEGE][0]["route"] == "statewide step"
      and _plan_off["counts"]["fills"] == 0 and _plan_off["needs_a_page_read"] == [CG_COLLEGE])

# One college's apply plan (S649, the dry run before a reconcile dispatch, after Grossmont's #3252): a set step
# reaches every transfer record its only_with admits; an overlap sum is held for main's record (#3250 unmerged).
SET_COLLEGE = "Fixture Set College"
SET_STEPS = {SET_COLLEGE: {"steps": [{"kind": "set", "field": "ge_units", "value": {"min": 35, "max": 35},
                                      "awards": "transfer", "only_with": ["ge_pattern", "degree_total"],
                                      "pattern": r"Cal-?\s?GETC", "source": "fixture#page=65",
                                      "source_words": "Cal-GETC (35 Units)"}]},
             CG_COLLEGE: CG_STEP}


def _ap_rec(cn, major, award=CG_AWARD, ge=None, pattern="Cal-GETC"):
    prog = {"ge_pattern": pattern, "ge_units": ge or {"min": None, "max": None}, "degree_total": {"min": 60, "max": 60},
            "total_units": {"min": major, "max": major}, "section_heading": "Fixture %s" % cn}
    sc = {"coverage": {"pass": True}, "invented": {"pass": True}, "pass": False,
          "arithmetic": {"against": "degree", "status": "incomplete", "computed": [major, major], "stated": [60, 60],
                         "why": ["the record names the degree total and the Cal-GETC pattern, but no units for it"]}}
    return {"college": SET_COLLEGE, "control_number": cn, "award": award, "title": "Fixture %s" % cn,
            "record": {"program": prog, "blocks": []}, "score": sc}


_ap_recs = [_ap_rec("91001", 24), _ap_rec("91002", 33), _ap_rec("91003", 24, award="A.A. Degree"),
            _ap_rec("91004", 24, ge={"min": 34, "max": 34})]
_ap = RM.calgetc_apply_plan(_ap_recs, SET_COLLEGE, "abc123", "2026-11-13", steps=SET_STEPS)
_ap_rows = {r["control_number"]: r for r in _ap["rows"]}
check("apply plan: a set step fills an under transfer record with its printed figure, failing to passing",
      _ap["route"] == "college set step" and _ap_rows["91001"]["ge_units_after"] == {"min": 35, "max": 35}
      and _ap_rows["91001"]["passes_before"] is False and _ap_rows["91001"]["passes_after"] is True
      and _ap_rows["91001"]["sum_with_fill"] == [59.0, 59.0])
check("apply plan: a set step's overlap (33 + 35 past 60) is held, kept as main files it, and restored before the reread",
      "overlap" in _ap_rows["91002"].get("held", "") and _ap_rows["91002"]["ge_units_after"] == {"min": None, "max": None}
      and _ap_rows["91002"]["passes_after"] is False and _ap["held"] == ["91002"]
      and _ap["restore_before_reread"] == ["91002"] and _ap["apply"] == ["91001"])
check("apply plan: a local degree and a record holding GE units are not rows",
      set(_ap_rows) == {"91001", "91002"} and _ap["counts"] == {"rows": 2, "apply": 1, "held": 1, "fail_to_pass": 1,
                                                                "pass_to_fail": 0, "held_would_pass": 1})
check("apply plan: the step and the measure's commit and tool are named",
      _ap["step"]["source_words"] == "Cal-GETC (35 Units)" and _ap["measured_on"]["commit"] == "abc123"
      and "--calgetc-apply" in _ap["measured_on"]["tool"])
_ap_sw = RM.calgetc_apply_plan(_plan_recs, CG_COLLEGE, steps=SET_STEPS)
check("apply plan: a statewide college takes the record gates' fills, nothing restored (the rule holds in the run)",
      _ap_sw["route"] == "statewide step" and _ap_sw["apply"] == ["90001"] and _ap_sw["restore_before_reread"] == []
      and [r["ge_units_after"] for r in _ap_sw["rows"]] == [{"min": 34, "max": 34}])
check("apply plan: a college with no Cal-GETC step has no route and no rows",
      RM.calgetc_apply_plan(_ap_recs, SET_COLLEGE, steps={})["route"] is None)
check("apply plan: passes_with_fill shows what a hold costs, and a college never reconciled says so",
      _ap_rows["91002"]["passes_with_fill"] is True and _ap["counts"]["held_would_pass"] == 1
      and _ap["first_reconcile"] is True
      and RM.calgetc_apply_plan([dict(r, reconciled=[{"field": "x"}]) for r in _ap_recs], SET_COLLEGE,
                                steps=SET_STEPS)["first_reconcile"] is False)
# The review of a reconcile run's whole filing against main (the review of #3259): a first reconcile rescores every
# record, so only an apply row taking the plan's figure is kept; every other changed record goes back to main.
_rv_main = {r["control_number"]: r for r in _ap_recs + [dict(_ap_rec("91005", 20), control_number="91005"),
                                                       dict(_ap_rec("91006", 20), control_number="91006")]}
_rv_main["91006"] = dict(_rv_main["91006"], score=dict(_rv_main["91006"]["score"],
                                                       arithmetic={"status": "equal", "against": "program"}))


def _rv_set(r, **prog):
    return dict(r, extracted_run=777, record=dict(r["record"], program=dict(r["record"]["program"], **prog)),
                score=dict(r["score"], arithmetic={"status": "equal", "against": "degree"}))


_rv_branch = dict(_rv_main)
_rv_branch["91001"] = _rv_set(_rv_main["91001"], ge_units={"min": 35, "max": 35})
_rv_branch["91002"] = _rv_set(_rv_main["91002"], ge_units={"min": 35, "max": 35})
_rv_branch["91005"] = _rv_set(_rv_main["91005"], electives_fill_words="as needed")
_rv_branch["91006"] = dict(_rv_main["91006"], extracted_run=777,
                           score=dict(_rv_main["91006"]["score"], arithmetic={"status": "unequal"}))
_rv = RM.reconcile_run_review(_ap, _rv_branch, _rv_main, "777")
_rvd = {r["control_number"]: r for r in _rv["records"]}
check("run review: the apply row taking the figure is kept; the held row, another rule's change and a pass turned "
      "failing are restored",
      _rv["kept"] == ["91001"] and _rv["restored"] == ["91002", "91005", "91006"]
      and "held in the plan" in _rvd["91002"]["why"] and _rvd["91005"]["fields"] == ["electives_fill_words"]
      and _rvd["91006"]["why"] == "a passing record would fail" and _rv["changed"] == 4)
_src = lambda cn, pages: {"control_number": cn, "source": {"pages": pages}}
_rs, _rs_moved = RM.restore_sources([_src("91001", [10]), _src("91002", [20]), _src("91003", [30])],
                                    [_src("91001", [11]), _src("91002", [99]), _src("91003", [30]), _src("91009", [5])],
                                    ["91001"])
check("restore: sources.json is main's but for the kept program's entry, and every moved page is named",
      [e["source"]["pages"] for e in _rs] == [[11], [20], [30]]
      and [m["control_number"] for m in _rs_moved] == ["91001", "91002", "91009"])
_rc = RM.restore_capture({"run": "1", "pdf": {"picks": [{"control_number": "91001", "pages": [10]},
                                                        {"control_number": "91002", "pages": [20]}]},
                          "fingerprints": {"91001": "a", "91002": "b"}, "found": 2},
                         {"run": "2", "pdf": {"picks": [{"control_number": "91001", "pages": [11]},
                                                        {"control_number": "91002", "pages": [99]}]},
                          "fingerprints": {"91001": "A", "91002": "B"}, "found": 3}, ["91001"])
check("restore: capture.json is main's but for the kept program's pick and fingerprint",
      _rc["run"] == "1" and _rc["found"] == 2 and [p["pages"] for p in _rc["pdf"]["picks"]] == [[11], [20]]
      and _rc["fingerprints"] == {"91001": "A", "91002": "b"})
_rv_unfilled = RM.reconcile_run_review(_ap, dict(_rv_main, **{"91001": dict(_rv_main["91001"], extracted_run=777)}),
                                       _rv_main, "777")
check("run review: an apply row the run did not fill (no field moved) is restored with its own reason",
      _rv_unfilled["restored"] == ["91001"] and "did not fill" in _rv_unfilled["records"][0]["why"])
check("run review: a changed record kept by name carries the rule it was kept on",
      RM.reconcile_run_review(_ap, _rv_branch, _rv_main, "777", {"91005": "the page's sentence"})["kept"]
      == ["91001", "91005"])
# Cerro Coso's committed apply plan (S649): the step's quoted page, and no passing record turned failing.
_cc_conf = R.load_steps().get("Cerro Coso Community College") or {}
_cc_step = next((s for s in _cc_conf.get("steps") or [] if s.get("field") == "ge_units"), {})
check("Cerro Coso: the set step quotes p.65's printed 35 for transfer degrees naming the pattern and degree total",
      _cc_step.get("value") == {"min": 35, "max": 35} and _cc_step.get("awards") == "transfer"
      and _cc_step.get("source", "").endswith("#page=65")
      and "(Cal-GETC) (35 Units)" in _cc_step.get("source_words", "")
      and _cc_step.get("only_with") == ["ge_pattern", "degree_total"] and R.calgetc_step(_cc_conf) is None)
_cc_plan = json.load(open(os.path.join(ROOT, "kb", "program_requirements_college", "cerro_coso_community",
                                       "calgetc_apply_plan.json")))
check("Cerro Coso's apply plan: six programs, five applied, 40922 (overlap) held and restored, none passing to failing",
      _cc_plan["route"] == "college set step" and len(_cc_plan["rows"]) == 6
      and _cc_plan["apply"] == ["30766", "31540", "38665", "40868", "43206"]
      and _cc_plan["held"] == ["40922"] and _cc_plan["restore_before_reread"] == ["40922"]
      and _cc_plan["counts"]["pass_to_fail"] == 0
      and all(r["ge_units_after"] == {"min": 35, "max": 35} for r in _cc_plan["rows"] if "held" not in r))
_cc_rv = _cc_plan["run_review"]
check("Cerro Coso's first reconcile (43520153161): the five apply rows kept, 40922, 41968 and 44885 restored, none "
      "passing to failing, and the hold's cost named",
      _cc_rv["run"] == "43520153161" and _cc_rv["kept"] == _cc_plan["apply"]
      and _cc_rv["restored"] == ["40922", "41968", "44885"] and _cc_rv["pass_to_fail_kept"] == []
      and _cc_rv["held_would_pass"] == ["40922"])
check("Cerro Coso: the run's 15 page moves for programs it did not keep go back to main's (30793 p.181, 10976 p.79)",
      len(_cc_rv["pages_moved_restored"]) == 15 and _cc_rv["pages_moved_kept"] == []
      and {"30793", "10976", "33715", "44598"} <= {m["control_number"] for m in _cc_rv["pages_moved_restored"]})

# A later reconcile run keeps a statewide fill's note while its value stands (reconcile_filed, S648): a step that
# fires on another field replaces the record's reconciled list, and the cal_getc_34 note stays in it.
import tempfile  # noqa: E402
import _program_requirements_college as CC  # noqa: E402
with tempfile.TemporaryDirectory() as _td:
    _keep, _out = os.path.join(_td, "keep"), os.path.join(_td, "out")
    os.makedirs(os.path.join(_keep, "records"))
    os.makedirs(os.path.join(_out, "sources"))
    _url = "https://catalog.example.edu/soc"
    _filed = {"college": CG_COLLEGE, "control_number": "90001", "title": "Sociology", "award": CG_AWARD,
              "source_url": _url, "extracted_run": 1, "record": cg_out, "reconciled": cg_notes, "score": _sc}
    json.dump(_filed, open(os.path.join(_keep, "records", "90001.json"), "w"))
    json.dump({"control_number": "90001", "text": CG_TEXT + "Electives 8 units\n", "source": {"url": _url},
               "closed_list": [{"code": "SOC 101"}, {"code": "SOC 102"}], "award": CG_AWARD},
              open(os.path.join(_out, "sources", "90001.json"), "w"))
    _saved = R.load_steps
    R.load_steps = lambda path=None: {CG_COLLEGE: {"steps": [{"kind": "set", "field": "open_elective_units",
                                                              "pattern": r"Electives 8 units", "value": 8}]}}
    try:
        import contextlib as _cl, io as _io  # noqa: E401,E402
        with _cl.redirect_stdout(_io.StringIO()):
            CC.reconcile_filed(CG_COLLEGE, _out, "2", _keep)
    finally:
        R.load_steps = _saved
    _again = json.load(open(os.path.join(_out, "records", "90001.json")))
    check("a later reconcile run that changes another field keeps the statewide note",
          [n["field"] for n in _again["reconciled"]] == ["open_elective_units", "ge_units"]
          and _again["reconciled"][1].get("statewide") == "cal_getc_34"
          and _again["record"]["program"]["ge_units"] == {"min": 34, "max": 34})

# A floor for this block's checks (the second readers of #3244): deleting gate checks must fail the run.
CG_FLOOR = 99
check("the statewide Cal-GETC block runs at least %d checks (%d)" % (CG_FLOOR, len(results) - _cg_first),
      len(results) - _cg_first >= CG_FLOOR)

print("S644: the electives sentence and the general education units, on each catalog's own words")
ST = R.load_steps()
GRC = ("Sociology AA-T\nUnits in the major 20-22\nPlus General Education Requirements (Cal-GETC) 34\nTotal Units 60\n"
       "Complete transferable units as needed to reach 60.")
grc = {"program": {"section_heading": "Sociology AA-T", "total_units": {"min": 20, "max": 22},
                   "degree_total": {"min": 60, "max": 60},
                   "ge_units": {"min": 34, "max": 34}, "ge_pattern": "Cal-GETC", "electives_fill_degree": True},
       "blocks": []}
g_new, g_notes = R.reconcile(grc, GRC, "Grossmont College", "A.A- T Degree", steps=ST)
check("Grossmont: a transfer degree files the sentence, and the scorer's guard reads it",
      g_new["program"].get("electives_fill_words") == "Complete transferable units as needed to reach 60"
      and S.degree_check(g_new["program"], (60.0, 60.0), 20.0, 22.0, [], GRC, "A.A- T Degree")["pass"]
      and not S.degree_check(grc["program"], (60.0, 60.0), 20.0, 22.0, [], GRC, "A.A- T Degree")["pass"])
check("Grossmont: a local degree is left alone", R.reconcile(grc, GRC, "Grossmont College", "A.S. Degree", steps=ST)[1] == [])
ELT = ("KINESIOLOGY ASSOCIATE IN ARTS FOR TRANSFER\nCOMPLETE THE FOLLOWING: 30-31 UNITS\nKIN 101 3\nCAL-GETC GE PATTERN\nCOMPLETE ADDITIONAL CSU UNITS, IF NEEDED, TO REACH 60 CSU "
       "TRANSFERABLE UNITS\nTOTAL 60\nCompletion of the California General Education Transfer Curriculum (Cal-GETC) "
       "course requirements (34 semester/45 quarter units)")
elt = {"program": {"section_heading": "KINESIOLOGY ASSOCIATE IN ARTS FOR TRANSFER",
                   "total_units": {"min": 30, "max": 31}, "degree_total": {"min": 60, "max": 60},
                   "ge_units": {"min": None, "max": None}, "ge_pattern": "Cal-GETC", "electives_fill_degree": True},
       "blocks": [{"name": "Major", "rule": "all", "courses": [{"code": "KIN 101", "units": 3}]}]}
e_new, e_notes = R.reconcile(elt, ELT, "East Los Angeles College", "A.S. T Degree", steps=ST)
ep = e_new["program"]
check("East Los Angeles 41097's shape: the sentence and the ADT paragraph's 34 both filed, and the degree passes as overlap",
      ep.get("electives_fill_words", "").startswith("ADDITIONAL CSU UNITS") and ep.get("ge_units") == {"min": 34, "max": 34}
      and S.degree_check(ep, (60.0, 60.0), 30.0, 31.0, [], ELT, "A.S. T Degree").get("overlap"))
no_pat = json.loads(json.dumps(elt))
no_pat["program"]["ge_pattern"] = None
check("East Los Angeles: a record naming no pattern takes no units",
      (R.reconcile(no_pat, ELT, "East Los Angeles College", "A.S. T Degree", steps=ST)[0]["program"].get("ge_units")
       or {}).get("min") is None)
major_only = json.loads(json.dumps(elt))
major_only["program"]["degree_total"] = {"min": None, "max": None}
check("East Los Angeles: a record holding its major alone takes no units",
      (R.reconcile(major_only, ELT, "East Los Angeles College", "A.S. T Degree", steps=ST)[0]["program"].get("ge_units")
       or {}).get("min") is None)
ELL = ("SOCIOLOGY ASSOCIATE IN ARTS\nSOC 001 3\nCOMPLETE ADDITIONAL DEGREE-APPLICABLE UNITS, IF NEEDED, TO REACH 60 "
       "UNITS.\nTOTAL 60")
ell = {"program": {"section_heading": "SOCIOLOGY ASSOCIATE IN ARTS", "total_units": {"min": 30, "max": 30},
                   "degree_total": {"min": 60, "max": 60}, "ge_units": {"min": 27, "max": 27},
                   "electives_fill_degree": True},
       "blocks": [{"name": "Major", "rule": "all", "courses": [{"code": "SOC 001", "units": 3}]}]}
l_new = R.reconcile(ell, ELL, "East Los Angeles College", "A.A. Degree", steps=ST)[0]["program"]
check("East Los Angeles: a local degree files the local sentence and never the transfer one or the 34",
      l_new.get("electives_fill_words", "").startswith("ADDITIONAL DEGREE-APPLICABLE")
      and S.degree_check(l_new, (60.0, 60.0), 30.0, 30.0, [], ELL, "A.A. Degree")["pass"]
      and R.reconcile(ell, ELL.replace("DEGREE-APPLICABLE", "CSU"), "East Los Angeles College", "A.A. Degree",
                      steps=ST)[1] == [])
# Review of #3193, finding 3: a window that opens on the program before this one (32170 after Social Work).
NEIGH = ("SOCIAL WORK ASSOCIATE IN ARTS FOR TRANSFER\nCOMPLETE ADDITIONAL CSU UNITS, IF NEEDED, TO REACH 60 CSU "
         "TRANSFERABLE UNITS\nTOTAL 60\nKINESIOLOGY ASSOCIATE IN ARTS FOR TRANSFER\nCOMPLETE THE FOLLOWING: 30-31 "
         "UNITS\nKIN 101 3\nTOTAL 60")
n_new = R.reconcile(elt, NEIGH, "East Los Angeles College", "A.A- T Degree", steps=ST)[0]["program"]
check("East Los Angeles: the program before this one's sentence is not this record's",
      not n_new.get("electives_fill_words"))
check("the scorer reads a filed sentence only from the record's heading onward",
      not S.electives_named(dict(elt["program"], electives_fill_words="ADDITIONAL CSU UNITS, IF NEEDED, TO REACH 60 CSU "
                                 "TRANSFERABLE UNITS"), NEIGH))
no_head = json.loads(json.dumps(elt))
no_head["program"]["section_heading"] = "Kinesiology Department"
check("East Los Angeles: a record whose heading the window does not print takes no sentence",
      not R.reconcile(no_head, ELT, "East Los Angeles College", "A.A- T Degree", steps=ST)[0]["program"]
      .get("electives_fill_words"))
PRC = "General Education Options\nCal-GETC (34 units)\nLACCD GE (21 units)\nTotal 60"
prc = {"program": {"total_units": {"min": 36, "max": 36}, "degree_total": {"min": 60, "max": 60},
                   "ge_units": {"min": None, "max": None}, "ge_pattern": "Cal-GETC or LACCD GE"}, "blocks": []}
p_new = R.reconcile(prc, PRC, "Los Angeles Pierce College", "A.A. Degree", steps=ST)[0]["program"]
check("Pierce 08330: both printed figures give the span 21-34, and 57-70 against 60 passes as within",
      p_new.get("ge_units") == {"min": 21, "max": 34}
      and S.degree_check(p_new, (60.0, 60.0), 36.0, 36.0, [], PRC, "A.A. Degree").get("within"))
check("Pierce: one figure alone sets nothing",
      R.reconcile(prc, "Cal-GETC (34 units)\nTotal 60", "Los Angeles Pierce College", "A.A. Degree", steps=ST)[1] == [])
check("Pierce: a transfer degree is left alone",
      R.reconcile(prc, PRC, "Los Angeles Pierce College", "A.A- T Degree", steps=ST)[1] == [])

# Cosumnes River's statewide Cal-GETC 34 (S649): the evidence quotes the page read (run 43519918667), and the
# plan's three rows fill on the page's own words while the four overlap records stay with the rule.
import _program_requirements_readings_measure as RM2  # noqa: E402
_cr_conf = R.load_steps().get("Cosumnes River College") or {}
_cr_ev = (R.calgetc_step(_cr_conf) or {}).get("evidence", "")
check("Cosumnes River: the statewide step quotes pp.95-96 (minimums, no total) and each degree's Cal-GETC words",
      "43519918667" in _cr_ev and "for a minimum of nine semester units" in _cr_ev and "no total" in _cr_ev
      and all(w in _cr_ev for w in ("30566 (p.552)", "33072 (p.404)", "39656 (p.576)")))
# S752 (Sam's queue ruling of 2026-11-28): Cosumnes River carries one ge_units set step, the local AA/AS pattern's
# seven area minimums (24, PDF pp.84-86), for local degrees alone; its transfer degrees keep the statewide 34, so
# the step is no Cal-GETC route (calgetc_apply_plan reads a local-only step beside a statewide step as none).
_cr_ge = [s for s in _cr_conf.get("steps") or [] if s.get("field") == "ge_units"]
check("Cosumnes River: one ge_units set step, 24 for local degrees on the local CRC pattern's words, 30576 held",
      len(_cr_ge) == 1 and _cr_ge[0].get("kind") == "set" and _cr_ge[0].get("value") == {"min": 24, "max": 24}
      and _cr_ge[0].get("awards") == "local"
      and _cr_ge[0].get("only_with") == ["ge_pattern", "degree_total", "total_units"]
      and _cr_ge[0].get("pattern") == r"local\s+CRC\s+General\s+Education\s+Requirement"
      and _cr_ge[0].get("source", "").endswith("crc-catalog-26-27.pdf#page=84")
      and list((_cr_ge[0].get("hold") or {}).keys()) == ["30576"]
      and not R.awards_match(_cr_ge[0].get("awards"), "A.A- T Degree")
      and RM2.calgetc_apply_plan([], "Cosumnes River College")["route"] == "statewide step")
_cr_plan = json.load(open(os.path.join(ROOT, "kb", "program_requirements_college", "cosumnes_river",
                                       "calgetc_apply_plan.json")))
check("Cosumnes River's apply plan: the statewide route fills 30566, 33072 and 39656, the rule holds four overlaps, "
      "no restore, none passing to failing, and the run is the college's first reconcile",
      _cr_plan["route"] == "statewide step" and _cr_plan["apply"] == ["30566", "33072", "39656"]
      and _cr_plan["held"] == ["31055", "31995", "41992", "46419"] and _cr_plan["restore_before_reread"] == []
      and _cr_plan["counts"]["pass_to_fail"] == 0 and _cr_plan["first_reconcile"] is True
      and _cr_plan["page_read"]["run"] == "43519918667")
# A later reconcile's review keeps this one in earlier_run_reviews (S650).
_cr_rv = next(r for r in [_cr_plan["run_review"]] + (_cr_plan.get("earlier_run_reviews") or [])
              if r.get("run") == "43521338550")
check("Cosumnes River's first reconcile (43521338550): only 39656 filled and is kept; the 14 rescored records restored; "
      "none passing to failing",
      _cr_rv["run"] == "43521338550" and _cr_rv["kept"] == ["39656"] and len(_cr_rv["restored"]) == 14
      and "30566" in _cr_rv["restored"] and _cr_rv["pass_to_fail_kept"] == [] and _cr_rv["fail_to_pass_kept"] == ["39656"])
_cr_moved = {m["control_number"]: m for m in _cr_rv["pages_moved_restored"]}
check("Cosumnes River: the run's page moves go back to main's, 30566 to p.552 and 33072 to p.404, and 39656 kept its own",
      _cr_moved["30566"]["main"][0] == 552 and _cr_moved["33072"]["main"][0] == 404 and _cr_rv["pages_moved_kept"] == []
      and len(_cr_moved) == 58)
# 30566's section shape from the read (p.552): a generic 'Degree Requirements' heading, ended by a sibling's heading.
_cr_text = ("ADTs also require that students must earn a C or better.\nDegree Requirements\nPSYC C1000 Introduction "
            "to Psychology 3\nTotal Units: 19\nThe Associate in Arts in Psychology for Transfer (AA-T) degree may be\n"
            "obtained by completion of 60 transferable, semester units with a\nminimum 2.0 GPA, including (a) the "
            "major or area of emphasis\ndescribed in the Required Program, and (b) the California General\nEducation "
            "Transfer Curriculum (Cal-GETC) Requirement.\nCareer Information\nPSYC 312 Biological Psychology\n"
            "General Education: Local GE L5; Cal-GETC Area 5B")
_cr_rec = {"program": {"section_heading": "Degree Requirements", "ge_pattern": "Cal-GETC",
                       "ge_units": {"min": None, "max": None}, "degree_total": {"min": 60, "max": 60},
                       "total_units": {"min": 19, "max": 19}}, "blocks": []}
_cr_sibs = [{"control_number": "35742", "title": "Fixture", "section_heading": "Career Information"}]
_cr_why, _cr_read = R.calgetc_hold(_cr_rec, _cr_text, "A.A- T Degree", "Psychology", _cr_sibs, _cr_conf, "30566")
check("Cosumnes River 30566: the section ends at the sibling's heading, before a course's 'Cal-GETC Area' line, and fills",
      _cr_why is None and "(Cal-GETC) Requirement" in _cr_read["words"]
      and R.calgetc_hold(_cr_rec, _cr_text, "A.A- T Degree", "Psychology", [], _cr_conf, "30566")[0] is not None)

# Cosumnes River's own pages for 30566 and 33072 (S650): reconcile 43521338550's fresh capture took them to pp.467-470
# and 94-96, so neither took the 34. The college's entry names each page with the words the filed capture of
# 2026-10-17 opened on there (pdf_pages), and the capture binds a pin only while the page prints them.
print("Cosumnes River's pinned pages (S650)")
import re as _re  # noqa: E402
import shutil as _shutil  # noqa: E402
import tempfile as _tempfile  # noqa: E402
_CR = "Cosumnes River College"
_CR_DIR = os.path.join(ROOT, "kb", "program_requirements_college", "cosumnes_river")
_cr_all_pins = _cr_conf.get("pdf_pages") or {}
# S680 pins four local degrees too (checked below, "the heading's page"); the S650 checks read the two.
_CR_S680 = {"11338": 168, "04607": 179, "11319": 205, "07305": 212}
# S703 pins four more to their own pages (tests/program_requirements_pins_s703_test.py checks them).
_CR_S703 = {"33053": 333, "20227": 367, "20147": 625, "20193": 227}
# S714 pins sixteen more to their own sections with through and until (tests/program_requirements_rios_pins_s714_test.py
# checks them on the pages free read 45167465999 printed).
_CR_S714 = {cn: v["page"] for cn, v in _cr_all_pins.items() if "45167465999" in (v.get("evidence") or "")}
_cr_pins = {cn: v for cn, v in _cr_all_pins.items() if cn not in _CR_S680 and cn not in _CR_S703 and cn not in _CR_S714}
_cr_capture = json.load(open(os.path.join(_CR_DIR, "capture.json")))
_cr_picks = {p["control_number"]: p for p in _cr_capture["pdf"]["picks"]}
check("the entry pins 30566 to p.552 and 33072 to p.404, and beside them only the four S680, four S703 and sixteen "
      "S714 pins", len(_CR_S714) == 16 and {cn: v["page"] for cn, v in _cr_all_pins.items()}
      == dict({"30566": 552, "33072": 404}, **_CR_S680, **_CR_S703, **_CR_S714))
check("each pin's words are what the filed capture opened on, on the pinned page, and its evidence names both runs",
      all(" ".join(v["words"].split()) in _cr_picks[cn]["opens"] and _cr_picks[cn]["pages"][0] == v["page"]
          and "43519918667" in v["evidence"] and "43521338550" in v["evidence"] for cn, v in _cr_pins.items()))
check("each pinned page is the page the filed record was extracted from",
      all(as_read(os.path.join(_CR_DIR, "records", cn + ".json"))["source_url"].endswith("#page=%d" % v["page"])
          for cn, v in _cr_pins.items()))
# S680: Lassen pins the five transfer degrees its set step waits on, each to the page main files it from
# (tests/program_requirements_lassen_calgetc.test.js checks the words on the pages).
_LS_DIR = os.path.join(ROOT, "kb", "program_requirements_college", "lassen")
_ls_pins = (R.load_steps().get("Lassen College") or {}).get("pdf_pages") or {}
# S720 (lever): American River, Los Angeles Southwest, Mendocino and Santiago Canyon pin the gap census's
# reader_page_assignment lever (tests/program_requirements_lever_pins_s720_test.py checks the pages).
# S739 (lever): East Los Angeles pins 38332 (tests/program_requirements_lever_pins_s739_test.py checks the pages).
# S739 (wave A): Copper Mountain pins 41085 to its own page in the catalog's reissue
# (tests/program_requirements_wave_a_s739_test.py checks the page).
# S739 wave B: San Diego College of Continuing Education and Yuba pin one program each on the same lever
# (tests/program_requirements_lever_pins_s739b_test.py checks the pages).
# S752: College of the Canyons pins Art History A.A.-T 37868 to its own section, pp.78-79, until the Studio Arts
# A.A.-T's heading (college-page-read run 46181379137).
check("no college but American River, City College of San Francisco, Clovis, College of the Canyons, Copper Mountain, "
      "Cosumnes River, East Los Angeles, Folsom Lake, Lassen, Los Angeles Southwest, Mendocino, Ohlone, Sacramento City, San Diego College of "
      "Continuing Education, Santa Monica, Santiago Canyon and Yuba names pdf_pages",
      sorted(k for k, v in R.load_steps().items() if v.get("pdf_pages"))
      == sorted([_CR, "American River College", "City College of San Francisco", "Clovis Community College",
                 "College of the Canyons", "Copper Mountain College", "East Los Angeles College",
                 "Folsom Lake College", "Lassen College", "Los Angeles Southwest College", "Mendocino College",
                 "Ohlone College", "Sacramento City College", "San Diego College of Continuing Education",
                 "Santa Monica College", "Santiago Canyon College", "Yuba College"]))
# S752: the Canyons pin binds on the lines pp.78-79 print (run 46181379137), from the Art History heading to the Studio
# Arts heading, and binds nothing where the page prints the local A.A. heading in its place.
_coc_pin = ((R.load_steps().get("College of the Canyons") or {}).get("pdf_pages") or {}).get("37868") or {}
_coc_p78 = ("Santa Clarita Community College District76\nCREDIT PROGRAMS / COURSE DESCRIPTIONS\nART\n"
            "the community.\nAssociate in Arts for Transfer Degree:\nArt History\nThe Student Transfer Achievement\n")
_coc_p79 = ("College of the Canyons 77\nProgram Requirements:\nUnits Required: 18\nARTH-C1100 Survey of Art\n"
            "ART-115 Art History: U.S and\nEuropean Modernism ......3.0\nAssociate in Arts for Transfer Degree:\n"
            "Studio Arts\nThe Student Transfer Achievement\n")
_coc_pages = [""] * 77 + [_coc_p78, _coc_p79]
_coc_head = CC.pdf_pinned_heading(_coc_pages, {"control_number": "37868", "title": "Art History"}, _coc_pin)[0]
check("College of the Canyons pins 37868 to p.78 through p.79, from its heading to the Studio Arts A.A.-T's",
      sorted(_coc_pin) == ["evidence", "page", "through", "until", "words"] and "46181379137" in _coc_pin["evidence"]
      and _coc_head is not None and _coc_p78[_coc_head["at"]:].startswith("Associate in Arts for Transfer Degree:\nArt")
      and _coc_head["until"]["page"] == 78 and _coc_p79[_coc_head["until"]["at"]:].startswith(
          "Associate in Arts for Transfer Degree:\nStudio Arts")
      and CC.pdf_pinned_heading([""] * 77 + [_coc_p78.replace("for Transfer ", ""), _coc_p79],
                                {"control_number": "37868", "title": "Art History"}, _coc_pin)[0] is None)
# S691: Santa Monica pins eleven programs to the page their heading and 'Area of Emphasis' total print on, the page
# before the one capture 39567439681 handed them (college-page-read runs 44881390798 and 44883047940). After the
# re-read the filed record is read from the pin's page, so a pin names the filed page or the one after it.
_SM_DIR = os.path.join(ROOT, "kb", "program_requirements_college", "santa_monica")
_sm_pins = (R.load_steps().get("Santa Monica College") or {}).get("pdf_pages") or {}
check("Santa Monica pins its eleven, each on the filed page or the one before, with words, evidence and a read run",
      sorted(_sm_pins) == ["03256", "03272", "03274", "08970", "19299", "19300", "21007", "30899", "31231", "39651", "45928"]
      and all(as_read(os.path.join(_SM_DIR, "records", cn + ".json"))["source_url"].rsplit("#page=", 1)[1]
              in (str(v["page"]), str(v["page"] + 1)) and v["words"].strip()
              and ("44881390798" in v["evidence"] or "44883047940" in v["evidence"]) for cn, v in _sm_pins.items())
      and not (R.load_steps().get("Santa Monica College") or {}).get("steps"))
check("each Lassen pin is the page its filed record was extracted from",
      sorted(_ls_pins) == ["31132", "33263", "33729", "33730", "42300"]
      and all(as_read(os.path.join(_LS_DIR, "records", cn + ".json"))["source_url"].endswith("#page=%d" % v["page"])
              for cn, v in _ls_pins.items()))
_fx = json.load(open(os.path.join(ROOT, "tests", "fixtures", "program_requirements_cosumnes_pinned_pages.json")))
_fx_pages = [""] * _fx["pages_total"]
for _k, _v in _fx["pages"].items():
    _fx_pages[int(_k) - 1] = _v
_fx_progs = {p["control_number"]: dict(p, closed_list=[{"code": c} for c in p["courses"]]) for p in _fx["programs"]}
_fx_want = {"30566": (552, 467), "33072": (404, 94)}
for _cn, (_own, _decoy) in _fx_want.items():
    _p = _fx_progs[_cn]
    _plain = C.pdf_best("https://x.edu/c.pdf", _fx_pages, _p, _p["closed_list"], "pypdf")
    _head, _why = C.pdf_pinned_heading(_fx_pages, _p, _cr_pins[_cn])
    _got = C.pdf_best("https://x.edu/c.pdf", _fx_pages, _p, _p["closed_list"], "pypdf", _head)
    check("%s: on the fixture the heading picker takes the decoy p.%d" % (_cn, _decoy), _plain["pages"][0] == _decoy)
    check("%s: the pin binds p.%d, its window opens on the pin's words and names every listed course" % (_cn, _own),
          _why is None and _got["pages"][0] == _own and _got["url"].endswith("#page=%d" % _own)
          and _re.sub(r"\s+", " ", _got["text"]).startswith("[page %d] %s" % (_own, _cr_pins[_cn]["words"]))
          and _got["coverage"] == 1.0)
_p30 = _fx_progs["30566"]
check("a pinned page that lacks the words binds nothing, and says so",
      C.pdf_pinned_heading(_fx_pages[:551] + ["Degree Requirements\nPSYC C1000 3"], _p30, _cr_pins["30566"])
      == (None, "the quoted words are not on PDF page 552"))
check("a pinned page that lacks a title word binds nothing",
      C.pdf_pinned_heading(_fx_pages, dict(_p30, title="Sociology"), _cr_pins["30566"])[0] is None)
check("a pin past the file's last page binds nothing",
      C.pdf_pinned_heading(_fx_pages[:400], _p30, _cr_pins["30566"])[0] is None)
check("no pin, no heading", C.pdf_pinned_heading(_fx_pages, _p30, None) == (None, None))
# The pinned text is what reconcile reads: the filed records take the statewide 34 on it.
_cr_family = [{"control_number": f.get("control_number"), "title": f.get("title"),
               "section_heading": ((f.get("record") or {}).get("program") or {}).get("section_heading")}
              for f in (as_read(os.path.join(_CR_DIR, "records", n)) for n in sorted(os.listdir(os.path.join(_CR_DIR, "records"))))]
for _cn, (_own, _decoy) in _fx_want.items():
    _f = as_read(os.path.join(_CR_DIR, "records", _cn + ".json"))
    _sibs = [x for x in _cr_family if x["control_number"] != _cn]
    _head, _ = C.pdf_pinned_heading(_fx_pages, _fx_progs[_cn], _cr_pins[_cn])
    _txt = C.pdf_best("https://x.edu/c.pdf", _fx_pages, _fx_progs[_cn], _fx_progs[_cn]["closed_list"], "pypdf", _head)["text"]
    _new, _notes = R.reconcile(_f["record"], _txt, _CR, _f["award"], title=_f["title"], siblings=_sibs,
                               control_number=_cn, steps=R.load_steps())
    check("%s: on its pinned page the filed record takes the statewide 34 and nothing else moves" % _cn,
          _new["program"]["ge_units"] == {"min": 34, "max": 34} and [n["field"] for n in _notes] == ["ge_units"])


def _cr_capture_run(pages):
    """capture_pdf on the fixture under Cosumnes River's own entry, the hand-filed file stood in by the pages."""
    tmp = _tempfile.mkdtemp()
    os.makedirs(os.path.join(tmp, "sources"))
    programs = [dict(p, shape="adt", status="active", load_id="1") for p in _fx_progs.values()]
    saved = C.read_hand_filed
    C.read_hand_filed = lambda hf: {"url": "https://x.edu/c.pdf", "access": "hand_filed", "pages": pages,
                                    "extractor": "pypdf"}
    try:
        report = {}
        C.capture_pdf(_CR, tmp, programs, {"catalog_url": "https://x.edu/c.pdf"}, report,
                      {"meta": {"url": "https://x.edu/c.pdf", "fetched_by": "test", "fetched_at": "2026-11-14", "sha256": "0"}})
        srcs = {n[:-5]: json.load(open(os.path.join(tmp, "sources", n))) for n in os.listdir(os.path.join(tmp, "sources"))}
        return report, srcs
    finally:
        C.read_hand_filed = saved
        _shutil.rmtree(tmp)


_rep, _srcs = _cr_capture_run(_fx_pages)
check("capture_pdf: both programs are read from their own pages, the picks marked pinned",
      _srcs["30566"]["source"]["pages"][0] == 552 and _srcs["33072"]["source"]["pages"][0] == 404
      and all(p.get("pinned") for p in _rep["pdf"]["picks"])
      and _rep["pdf"]["pinned"] == {"30566": {"page": 552, "bound": True}, "33072": {"page": 404, "bound": True}})
_moved = list(_fx_pages)
_moved[551] = _moved[551].replace("ADTs also require", "Transfer degrees require")
_rep2, _srcs2 = _cr_capture_run(_moved)
check("capture_pdf: a refused pin gives its program no fresh text (never the picker's p.467), and the capture says why",
      _srcs2["30566"]["method"] == "not_found" and not _srcs2["30566"].get("text")
      and "pin is refused" in _srcs2["30566"]["near_miss"]["why"]
      and _srcs2["33072"]["source"]["pages"][0] == 404
      and _rep2["pdf"]["pinned"]["30566"] == {"page": 552, "bound": False,
                                              "why": "the quoted words are not on PDF page 552"})

# The review of the run, on the fixture's captures (S650, the second reader's findings A, B1, B2).
print("Cosumnes River's review: only the two pinned rows, on main's pages (S650)")
_rv_main = {cn: as_read(os.path.join(_CR_DIR, "records", cn + ".json")) for cn in ("30566", "33072", "31055")}
_rv_branch = {}
for _cn in ("30566", "33072"):
    _f = _rv_main[_cn]
    _txt = _srcs[_cn]["text"]
    _new, _notes = R.reconcile(_f["record"], _txt, _CR, _f["award"], title=_f["title"],
                               siblings=[x for x in _cr_family if x["control_number"] != _cn],
                               control_number=_cn, steps=R.load_steps())
    _rv_branch[_cn] = dict(_f, record=_new, reconciled=_notes, extracted_run="9")
_f31 = _rv_main["31055"]
_rv_branch["31055"] = dict(_f31, record=dict(_f31["record"], program=dict(_f31["record"]["program"],
                                                                           ge_units={"min": 34, "max": 34})),
                           extracted_run="9")
_own = {cn: _srcs[cn]["source"]["pages"] for cn in ("30566", "33072")}
_pg = {cn: {"main": p, "run": p} for cn, p in _own.items()}
_pg["31055"] = {"main": [1], "run": [1]}
_pins_ok = _rep["pdf"]["pinned"]
_rv = RM2.reconcile_run_review(_cr_plan, _rv_branch, _rv_main, "9", None, _pg, _pins_ok)
check("both pinned rows are kept on main's pages, and the held overlap 31055 is restored",
      _rv["kept"] == ["30566", "33072"] and _rv["restored"] == ["31055"] and _rv["fail_to_pass_kept"] == []
      and _rv["pass_to_fail_kept"] == [])
_pg_moved = dict(_pg, **{"30566": {"main": _own["30566"], "run": [467]}})
_rv_b1 = RM2.reconcile_run_review(_cr_plan, _rv_branch, _rv_main, "9", None, _pg_moved, _pins_ok)
check("B1: a row the fresh capture moved is restored though only ge_units changed",
      _rv_b1["kept"] == ["33072"] and "30566" in _rv_b1["restored"]
      and "other pages" in next(r["why"] for r in _rv_b1["records"] if r["control_number"] == "30566"))
_rv_a = RM2.reconcile_run_review(_cr_plan, _rv_branch, _rv_main, "9", None, _pg, _rep2["pdf"]["pinned"])
check("A: a pinned program whose pin was refused is restored",
      _rv_a["kept"] == ["33072"] and "30566" in _rv_a["restored"]
      and "pin was refused" in next(r["why"] for r in _rv_a["records"] if r["control_number"] == "30566"))
_plan_b2 = dict(_cr_plan, held=_cr_plan["held"] + ["30566"])
_rv_b2 = RM2.reconcile_run_review(_plan_b2, _rv_branch, _rv_main, "9", {"31055": "a keep naming a held row"}, _pg,
                                  _pins_ok)
check("B2: a row on the held list is restored though the apply list or a keep names it",
      _rv_b2["kept"] == ["33072"] and set(_rv_b2["restored"]) == {"30566", "31055"})
_plan_noheld = {k: v for k, v in _cr_plan.items() if k != "held"}
_rv_nh = RM2.reconcile_run_review(_plan_noheld, _rv_branch, _rv_main, "9", None, _pg, _pins_ok)
check("B2: with no held list the review runs, and 31055 (no apply row, no keep) is still restored",
      _rv_nh["kept"] == ["30566", "33072"] and _rv_nh["restored"] == ["31055"])
check("Cosumnes River's next run names the two pinned rows alone; the seven rescore-only rows are out and wait",
      _cr_plan["next_run"]["apply"] == ["30566", "33072"] and "rescore_apply" not in _cr_plan
      and "rescore_apply" not in _cr_plan["next_run"] and _cr_plan["next_run"]["expect"]["kept"] == ["30566", "33072"]
      and _cr_plan["next_run"]["expect"]["pins"] == {"30566": {"page": 552, "bound": True},
                                                      "33072": {"page": 404, "bound": True}}
      and all(cn in _cr_plan["next_run"]["not_in_this_run"]
              for cn in ("04602", "04607", "04614", "07305", "11319", "11338", "33542")))

# Glendale's 2026-27 site read beside its 2025-2026 PDF's units (S646): where the page's own call priced the
# read, a code the call does not price stays unpriced, and the note says so instead of naming the call.
GST = {"Glendale Community College": {"steps": [{"kind": "course_units", "field": "units",
                                                  "read": "college-page-read runs 41007920360 (2025-2026 PDF)",
                                                  "units": {"ACCTG101": [5, 5], "ACCTG102": [5, 5]}}]}}
grec = {"program": {}, "blocks": [{"courses": [{"code": "ACCTG 101", "units": None}, {"code": "ACCTG 102", "units": None}]}]}
gcall = {"call": "https://app.coursedog.com/api/v1/cm/glendale_peoplesoft_direct/courses/search", "units": {"ACCTG101": [4, 4]}}
g_out, g_notes = R.reconcile(grec, "ACCTG 101 ACCTG 102", "Glendale Community College", "A.S. Degree", steps=GST,
                             course_units=gcall)
gc = g_out["blocks"][0]["courses"]
check("Glendale 2026-27: the call's figure fills its code; a code the call does not price stays unpriced",
      gc[0]["units"] == 4 and gc[1]["units"] is None)
check("Glendale 2026-27: the note names the call and the code left unpriced",
      len(g_notes) == 1 and g_notes[0].get("unpriced") == ["ACCTG 102"] and "left unpriced" in g_notes[0]["words"]
      and g_notes[0]["words"].startswith(gcall["call"]))
g_pdf = R.reconcile(grec, "ACCTG 101 ACCTG 102", "Glendale Community College", "A.S. Degree", steps=GST)[0]["blocks"][0]["courses"]
check("Glendale 2025-26: with no call, the step's figures fill as before", [c["units"] for c in g_pdf] == [5, 5])

print("Cosumnes River's six local degrees, pinned to the heading's page (S680; college page read 44255327142)")
# Each program's heading and the start of its requirement list print at the foot of one PDF page, and the list runs
# on to the next. The heading picker took the next page alone, so the filed record (capture 39047009824) lost the
# list's first block: Art - Design 11338 placed 6 of 24 units, Automotive Mechanics Technology 04607 29 of 43,
# Building Inspection Technology 07305 lacks BIT 100 and 101. The fixture holds the pages as the free read printed
# them, with the log's folded short lines broken again; the closed lists are the filed records' own (placed and
# missing). On it the plain picker takes the late page, as the filing did; the pin opens on the heading's page,
# names at least as many listed courses, and starts the text at the heading wherever the page allows the cut.
# S697's named-programs read 44917314201 filed each from the pin's own page, so the filed record now names it.
_s6_text = open(os.path.join(ROOT, "tests", "fixtures", "cosumnes_seven_pages.txt")).read()
_s6_parts = _re.split(r"^\[pdf page (\d+)\]\n", _s6_text, flags=_re.M)
_s6_fx = {int(_s6_parts[i]): _s6_parts[i + 1] for i in range(1, len(_s6_parts), 2)}
_s6_pages = [_s6_fx.get(n, "") for n in range(1, 654)]
_s6_lists = json.load(open(os.path.join(ROOT, "tests", "fixtures", "cosumnes_seven_closed_lists.json")))["programs"]
for _cn, _own in _CR_S680.items():
    _p = dict(_s6_lists[_cn], control_number=_cn, closed_list=[{"code": c} for c in _s6_lists[_cn]["codes"]])
    _plain = C.pdf_best("https://x.edu/c.pdf", _s6_pages, _p, _p["closed_list"], "pypdf")
    _head, _why = C.pdf_pinned_heading(_s6_pages, _p, _cr_all_pins[_cn])
    _got = C.pdf_best("https://x.edu/c.pdf", _s6_pages, _p, _p["closed_list"], "pypdf", _head) if _head else None
    _filed = as_read(os.path.join(_CR_DIR, "records", _cn + ".json"))["source_url"]
    check("%s: the plain picker takes p.%d, the late page; the filed record (S697) names the pin's p.%d"
          % (_cn, _own + 1, _own), _plain["pages"][0] == _own + 1 and _filed.endswith("#page=%d" % _own))
    check("%s: the pin binds p.%d, its window runs on to p.%d and names at least as many listed courses" % (_cn, _own, _own + 1),
          _why is None and _got["pages"][:2] == [_own, _own + 1] and _got["coverage"] >= _plain["coverage"])
    check("%s: the pin's words are not on the late page, so the pin cannot bind there" % _cn,
          C.pdf_pinned_heading(_s6_pages, _p, dict(_cr_all_pins[_cn], page=_own + 1))[0] is None)
_s6_cut = {cn: _re.sub(r"\s+", " ", C.pdf_best("https://x.edu/c.pdf", _s6_pages,
                                                dict(_s6_lists[cn], control_number=cn),
                                                [{"code": c} for c in _s6_lists[cn]["codes"]], "pypdf",
                                                C.pdf_pinned_heading(_s6_pages, dict(_s6_lists[cn]),
                                                                     _cr_all_pins[cn])[0])["text"])
           for cn in _CR_S680}
check("every S680 pin's text opens on the pin's words, its own heading",
      all(_s6_cut[cn].startswith("[page %d] %s" % (_CR_S680[cn], _cr_all_pins[cn]["words"])) for cn in _CR_S680))
# The S680 second reader: 04614 and 04602 share the cause, but on their pages the lines above the heading name listed
# codes, so pdf_best does not cut there and the text opens on the program before (Art - Design's tail; Information
# Technology's whole list, CISC 310 found only there). Neither is pinned until a reader fix makes the cut.
_s6_uncut = {"04614": {"page": 169, "words": "A.A. in Art - Studio Art"},
             "04602": {"page": 248, "words": "A.S. in Management Information Systems"}}
for _cn, _pin in _s6_uncut.items():
    _h, _ = C.pdf_pinned_heading(_s6_pages, dict(_s6_lists[_cn]), _pin)
    _t = _re.sub(r"\s+", " ", C.pdf_best("https://x.edu/c.pdf", _s6_pages, dict(_s6_lists[_cn], control_number=_cn),
                                         [{"code": c} for c in _s6_lists[_cn]["codes"]], "pypdf", _h)["text"])
    check("%s carries no pin, and a pin at its heading would open on the program before it" % _cn,
          _cn not in _cr_all_pins and _h is not None and not _t.startswith("[page %d] %s" % (_pin["page"], _pin["words"])))
check("the S680 pins raise the share of the listed courses read: 11338, 04607 and 07305",
      all(C.pdf_best("https://x.edu/c.pdf", _s6_pages, dict(_s6_lists[cn], control_number=cn),
                     [{"code": c} for c in _s6_lists[cn]["codes"]], "pypdf",
                     C.pdf_pinned_heading(_s6_pages, dict(_s6_lists[cn]), _cr_all_pins[cn])[0])["coverage"]
          > C.pdf_best("https://x.edu/c.pdf", _s6_pages, dict(_s6_lists[cn], control_number=cn),
                       [{"code": c} for c in _s6_lists[cn]["codes"]], "pypdf")["coverage"]
          for cn in ("11338", "04607", "07305")))

print("RCCD's repeated course rows (S672; college page reads 44034775728 and 44045355408)")
# Each page prints a course's row once per enrollment, and the reading keeps one row. The filed record may already
# carry the step's result once a reconcile has run, so the record as read is that one with times taken off.
def _as_read(college_slug, cn):
    rec = json.load(open(os.path.join(ROOT, "kb", "program_requirements_college", college_slug, "records",
                                      cn + ".json")))["record"]
    for b in rec["blocks"]:
        for c in b["courses"]:
            for e in [c] + [a for a in c.get("alternatives") or [] if isinstance(a, dict)]:
                e.pop("times", None)
    return rec
RCCD_STEPS = R.load_steps()
D = " \u00b7 "
piano = ("Required Courses (12.5 units)" + D + "Units: 12.50" + D + "COURSE" + D + "TITLE" + D + "UNITS"
         + (D + "MUS-P12*" + D + "Applied Piano I*" + D + "3.00") * 4 + D + "MUS-52" + D + "Recital Performance" + D
         + "0.50" + D + "*Course must be taken four times\nElective Courses (6 units) Course must be repeated up to four "
         "times.\nUnits: 6.00" + D + "MUS-P36" + D + "Piano Ensemble" + D + "1.50" + D + "Total: 18.50")
jazz = ("Required Courses (12.5 units)" + D + "Units: 12.00" + D + "MUS-25" + D + "Jazz Appreciation" + D + "3.00" + D
        + "MUS-36" + D + "Instrumental Chamber Ensembles" + D + "1.50"
        + (D + "MUS-39Course must be taken twice" + D + "Applied Music ICourse must be taken twice" + D + "3.00") * 2
        + D + "MUS-52" + D + "Recital Performance" + D + "0.50" + D + "MUS-74" + D + "Jazz Proficiency" + D + "1.00\n"
        "Course must be taken twiceThis course must be taken twice.")
perf = ("Required Courses" + D + "Units: 9.50" + D + "COURSE" + D + "TITLE" + D + "UNITS\nTake MUS-39 three times over "
        "three semesters.\n9.00" + (D + "MUS-39" + D + "Applied Music I" + D + "3.00") * 3 + D + "MUS-52" + D
        + "Recital Performance" + D + "0.50")
norco = ("MUS-93" + D + "The Business of Music" + D + "3.00" + D + "Take MUS-39 twice for a total of six units:" + D
         + "6.00" + D + "MUS-39" + D + "Applied Music I" + D + "3.00" + D + "Take MUS-79 twice for a total of six units:"
         + D + "6.00" + D + "MUS-79" + D + "Applied Music II" + D + "3.00\nOption 1: Take MUS-41 four times over four "
         "semesters:\n8.00" + D + "MUS-41" + D + "Chamber Singers" + D + "2.00\nOption 2: Take both MUS-41 and MIS-81 two "
         "times each over four semesters:\n8.00" + D + "MUS-41" + D + "Chamber Singers" + D + "2.00\nOption 3: Take both "
         "MIS-11A and MIS-11B two times each over four semesters:\n8.00" + D + "MIS-11A" + D + "Studio Ensemble I" + D
         + "2.00")
for cn, text, want, code, n in (("38626", piano, (18.5, 18.5), "MUS-P12", 4), ("38627", jazz, (17, 17), "MUS-39", 2),
                                ("38628", perf, (17.5, 17.5), "MUS-39", 3)):
    rec = _as_read("riverside_city", cn)
    new, notes = R.reconcile(rec, text, "Riverside City College", "Certificate of Achievement", steps=RCCD_STEPS)
    hit = [c for b in new["blocks"] for c in b["courses"] if c["code"] == code]
    check("RCC %s: %s carries times %d" % (cn, code, n), hit and all(c.get("times") == n for c in hit))
    check("RCC %s: the blocks sum to the page's total" % cn, S.program_units(new, {})[0] == want)
    check("RCC %s: a second run changes nothing" % cn,
          not [x for x in R.reconcile(new, text, "Riverside City College", "Certificate of Achievement",
                                      steps=RCCD_STEPS)[1] if x["field"] == "times"])
check("RCC: a footnote with no starred code ahead of it changes nothing",
      not [x for x in R.reconcile(_as_read("riverside_city", "38626"), "MUS-P12 3.00 *Course must be taken four times",
                                  "Riverside City College", "Certificate of Achievement", steps=RCCD_STEPS)[1]
           if x["field"] == "times"])
check("RCC: 'repeated up to four times' on an elective list changes nothing",
      not [x for x in R.reconcile(_as_read("riverside_city", "38626"), "MUS-P36 1.50 Course must be repeated up to four "
                                  "times.", "Riverside City College", "Certificate of Achievement", steps=RCCD_STEPS)[1]
           if x["field"] == "times"])
nrec = _as_read("norco", "30606")
nnew, nnotes = R.reconcile(nrec, norco, "Norco College", "A.A. Degree", steps=RCCD_STEPS)
ntimes = {c["code"]: c.get("times") for b in nnew["blocks"] for c in b["courses"] if c["code"] in ("MUS-39", "MUS-79", "MUS-41")}
check("Norco 30606: MUS-39 and MUS-79 twice", ntimes.get("MUS-39") == 2 and ntimes.get("MUS-79") == 2)
# S673: each option's heading gives its own courses their count, so MUS-41 takes 4 in Option 1 and 2 in Option 2.
opt = {b["name"].split(":")[0]: {c["code"]: c.get("times") for c in b["courses"]}
       for b in nnew["blocks"] if b["name"].startswith("Option")}
check("Norco 30606: Option 1's MUS-41 four times", opt.get("Option 1") == {"MUS-41": 4})
check("Norco 30606: Option 2's MUS-41 and MUS-81 two times each", opt.get("Option 2") == {"MUS-41": 2, "MUS-81": 2})
check("Norco 30606: Option 3's MIS-11A and MIS-11B two times each", opt.get("Option 3") == {"MIS-11A": 2, "MIS-11B": 2})
check("Norco 30606: the blocks sum to the page's 36-37", S.program_units(nnew, {})[0] == (36, 37))
check("Norco 30606: a second run changes nothing",
      not [x for x in R.reconcile(nnew, norco, "Norco College", "A.A. Degree", steps=RCCD_STEPS)[1]
           if x["field"] == "times"])
check("Norco 30606: an option heading the page does not print changes nothing",
      not [x for x in R.reconcile(nrec, norco.split("\nOption 1")[0], "Norco College", "A.A. Degree",
                                  steps=RCCD_STEPS)[1] if x["words"].startswith("Take MUS-41")])
_odd = json.loads(json.dumps(nrec))
for b in _odd["blocks"]:
    if b["name"].startswith("Option 1"):
        b["stated"] = {"min": 6, "max": 6}
check("Norco 30606: a count whose sum is not the option's stated figure changes nothing",
      all(c.get("times") is None for b in R.reconcile(_odd, norco, "Norco College", "A.A. Degree", steps=RCCD_STEPS)[0]["blocks"]
          if b["name"].startswith("Option 1") for c in b["courses"]))
check("Norco 30606: the required list sums to its printed 25",
      sum(c["units"] * (c.get("times") or 1) for c in nnew["blocks"][0]["courses"]) == 25)

print("printed_total: Moreno Valley 38758 (S674)")
_mrec = json.load(open(os.path.join(ROOT, "kb/program_requirements_college/moreno_valley/records/38758.json")))["record"]
_mrec = json.loads(json.dumps(_mrec))
_mrec["program"]["total_units"] = {"min": 16, "max": 20}
mvc = ("Guitar Performance - Certificate of Achievement - MCE930\nRequired Courses (16-20 Units)\n"
       "Music Theory (includes musicianship)\nMUS-3*\tMusicianship\t4.00\nMUS-4\t4.00\nMUS-5\t4.00\n"
       "Applied Music (1 unit per semester for a total of 4 units)\t0.00\nMUS-87\t4.00\n"
       "Ensemble (1 unit per semester for a total of 4 units)\nMUS-70\t4.00\nUnits: 20.00\n"
       "* (Test out option available)\nTotal : 20.00\n")
mnew, mnotes = R.reconcile(_mrec, mvc, "Moreno Valley College", "Certificate of Achievement", steps=RCCD_STEPS)
check("Moreno Valley 38758: the record takes the printed total 20",
      mnew["program"]["total_units"] == {"min": 20, "max": 20})
check("Moreno Valley 38758: one note, from 16-20", [n["was"] for n in mnotes if n["field"] == "total_units"] == [{"min": 16, "max": 20}])
check("Moreno Valley 38758: a second run changes nothing",
      not [n for n in R.reconcile(mnew, mvc, "Moreno Valley College", "Certificate of Achievement", steps=RCCD_STEPS)[1]
           if n["field"] == "total_units"])
check("Moreno Valley 38758: no test-out words, no change",
      R.reconcile(_mrec, mvc.replace("* (Test out option available)\n", ""), "Moreno Valley College", "Certificate",
                  steps=RCCD_STEPS)[0]["program"]["total_units"] == {"min": 16, "max": 20})
check("Moreno Valley 38758: a total that is not the range's top, no change",
      R.reconcile(_mrec, mvc.replace("Total : 20.00", "Total : 18.00"), "Moreno Valley College", "Certificate",
                  steps=RCCD_STEPS)[0]["program"]["total_units"] == {"min": 16, "max": 20})
_mchoose = json.loads(json.dumps(_mrec))
_mchoose["blocks"][2]["rule"] = "choose_units"
check("Moreno Valley 38758: a block that is a choice, no change",
      R.reconcile(_mchoose, mvc, "Moreno Valley College", "Certificate", steps=RCCD_STEPS)[0]["program"]["total_units"]
      == {"min": 16, "max": 20})
_msum = json.loads(json.dumps(_mrec))
_msum["blocks"][1]["stated"] = {"min": 2, "max": 2}
check("Moreno Valley 38758: blocks that do not sum to the total, no change",
      R.reconcile(_msum, mvc, "Moreno Valley College", "Certificate", steps=RCCD_STEPS)[0]["program"]["total_units"]
      == {"min": 16, "max": 20})
_mother = json.loads(json.dumps(_mrec))
_mother["program"]["total_units"] = {"min": 18, "max": 20}
check("Moreno Valley 38758: a record holding another range, no change",
      R.reconcile(_mother, mvc, "Moreno Valley College", "Certificate", steps=RCCD_STEPS)[0]["program"]["total_units"]
      == {"min": 18, "max": 20})

_mwide = json.loads(json.dumps(_mrec))
_mwide["program"]["total_units"] = {"min": 12, "max": 20}
check("Moreno Valley 38758: a 12-20 range a 4-unit starred course does not account for, no change",
      R.reconcile(_mwide, mvc.replace("(16-20 Units)", "(12-20 Units)"), "Moreno Valley College", "Certificate",
                  steps=RCCD_STEPS)[0]["program"]["total_units"] == {"min": 12, "max": 20})
check("Moreno Valley 38758: test-out words after the total, outside the span, no change",
      R.reconcile(_mrec, mvc.replace("* (Test out option available)\nTotal : 20.00\n", "Total : 20.00\n* (Test out option available)\n"),
                  "Moreno Valley College", "Certificate", steps=RCCD_STEPS)[0]["program"]["total_units"] == {"min": 16, "max": 20})
check("Moreno Valley 38758: the note keeps the heading and the total, not the course table",
      [n for n in mnotes if n["field"] == "total_units"][0]["words"].startswith("Required Courses (16-20 Units)")
      and "Total : 20" in [n for n in mnotes if n["field"] == "total_units"][0]["words"]
      and "MUS-87" not in [n for n in mnotes if n["field"] == "total_units"][0]["words"])

print("Berkeley City's statewide Cal-GETC step beside its local set step (S689)")
_bcc = R.load_steps()["Berkeley City College"]
check("Berkeley City carries a statewide_cal_getc step quoting its Cal-GETC tab (node 41802)",
      R.calgetc_step(_bcc) is not None and "41802" in _bcc["statewide_cal_getc"]["evidence"])
_bcc_rec = {"program": {"section_heading": "English - AA-T Degree", "total_units": {"min": 22, "max": 22},
                        "ge_pattern": "Cal-GETC", "degree_total": {"min": 60, "max": 60},
                        "ge_units": {"min": None, "max": None}, "electives_fill_degree": False},
            "blocks": []}
_bcc_page = ("English - AA-T Degree\nMajor Requirements 22\nGeneral Education (Cal-GETC) and Elective Courses 38\n"
             "Total Units 60\nPolitical Science - AA-T Degree\n")
_sib = [{"control_number": "31984", "title": "Political Science", "section_heading": "Political Science - AA-T Degree"}]
_out, _notes = R.reconcile(_bcc_rec, _bcc_page, "Berkeley City College", "A.A- T Degree", title="English",
                           siblings=_sib, control_number="31138")
check("Berkeley City English AA-T 31138: the local 18 is left out and the statewide 34 fills, by its note",
      _out["program"]["ge_units"] == {"min": 34, "max": 34}
      and [n.get("statewide") for n in _notes if n["field"] == "ge_units"] == ["cal_getc_34"])
check("the fill's note keeps the page's combined line",
      [n.get("combined") for n in _notes if n["field"] == "ge_units"] == ["General Education (Cal-GETC) and Elective Courses 38"])
for _page, _label in [
        (_bcc_page.replace("Courses 38", "Courses 30"), "a combined figure that is not the degree's remainder (22 + 30)"),
        (_bcc_page.replace("Major Requirements 22", "Major Requirements 28").replace("Courses 38", "Courses 32"),
         "a combined figure under the statewide 34"),
        (_bcc_page.replace("Total Units 60", "Cal-GETC 37 units\nTotal Units 60"), "a Cal-GETC line printing its own figure"),
        (_bcc_page.replace("General Education (Cal-GETC) and Elective Courses 38", "General Education (Cal-GETC) 38"),
         "a general education figure with no electives in its line")]:
    _rec2 = _bcc_rec if "Requirements 28" not in _page else dict(
        _bcc_rec, program=dict(_bcc_rec["program"], total_units={"min": 28, "max": 28}))
    _why = R.calgetc_hold(_rec2, _page, "A.A- T Degree", "English", _sib, _bcc, "31138")[0]
    check("the combined line holds as a printed figure: %s" % _label, bool(_why) and "figure" in _why)
check("COMBINED_GE_ELECTIVES reads Alameda's G.E. line and its decimal figure",
      R.calgetc_combined("G.E. (Cal-GETC) and elective units 35.00", {"total_units": {"min": 25, "max": 25},
                                                                     "degree_total": {"min": 60, "max": 60}})[1]
      == ["G.E. (Cal-GETC) and elective units 35.00"])
_cos = dict(_bcc, statewide_cal_getc=dict(_bcc["statewide_cal_getc"], combined_line=None))
check("without the step's combined_line the reading is off: the combined line holds as a printed figure",
      "figure" in (R.calgetc_hold(_bcc_rec, _bcc_page, "A.A- T Degree", "English", _sib, _cos, "31138")[0] or ""))
check("a range major is never read against a single combined figure",
      R.calgetc_combined(_bcc_page, {"total_units": {"min": 22, "max": 24}, "degree_total": {"min": 60, "max": 60}})[1] == [])
check("a range major beside the combined range that mirrors it (Political Science 31984: 18-19 and 41-42)",
      R.calgetc_combined("General Education (Cal-GETC) and Elective Courses 41-42",
                         {"total_units": {"min": 18, "max": 19}, "degree_total": {"min": 60, "max": 60}})[1]
      == ["General Education (Cal-GETC) and Elective Courses 41-42"])
check("a combined range that does not mirror the major's holds (18-19 beside 40-42)",
      R.calgetc_combined("General Education (Cal-GETC) and Elective Courses 40-42",
                         {"total_units": {"min": 18, "max": 19}, "degree_total": {"min": 60, "max": 60}})[1] == [])
check("a combined range whose low end is under 34 holds (Elementary Teacher Education 31835: 39-44 beside 16-21)",
      R.calgetc_combined("General Education (Cal-GETC) and Elective Requirements 16-21",
                         {"total_units": {"min": 39, "max": 44}, "degree_total": {"min": 60, "max": 60}})[1] == [])
_loc = dict(_bcc_rec, program=dict(_bcc_rec["program"], ge_pattern=None, section_heading="English - AA Degree"))
_out, _notes = R.reconcile(_loc, _bcc_page.replace("AA-T", "AA").replace(" (Cal-GETC)", ""), "Berkeley City College",
                           "A.A. Degree", title="English", siblings=_sib, control_number="99999")
check("a Berkeley City local degree still takes the local 18, never the statewide 34",
      _out["program"]["ge_units"] == {"min": 18, "max": 18}
      and not any(n.get("statewide") for n in _notes))
_plan = RM2.calgetc_apply_plan([], "Berkeley City College")
check("the apply plan takes Berkeley City's statewide step, never its local-only set step, as the Cal-GETC route",
      _plan["route"] == "statewide step")
# The page renders the line as a table row with its figure alone in the cell below (reconcile run 44719698056 read
# every Berkeley City AA-T so: "General Education (Cal-GETC) and Elective Courses" over "38").
_cell = _bcc_page.replace("Elective Courses 38", "Elective Courses\n38")
_out, _notes = R.reconcile(_bcc_rec, _cell, "Berkeley City College", "A.A- T Degree", title="English",
                           siblings=_sib, control_number="31138")
check("the combined line with its figure in the cell below fills the statewide 34 (English AA-T 31138)",
      _out["program"]["ge_units"] == {"min": 34, "max": 34}
      and [n.get("combined") for n in _notes if n["field"] == "ge_units"]
      == ["General Education (Cal-GETC) and Elective Courses / 38"])
check("the cell below a combined range mirrors a range major (Political Science 31984: 18-19 over 41-42)",
      R.calgetc_combined("General Education (Cal-GETC) and Elective Courses\n\n41-42",
                         {"total_units": {"min": 18, "max": 19}, "degree_total": {"min": 60, "max": 60}})[1]
      == ["General Education (Cal-GETC) and Elective Courses / 41-42"])
check("the cell below under 34 holds (Business Administration 2.0 41766: 28 over 32)",
      "figure" in (R.calgetc_hold(dict(_bcc_rec, program=dict(_bcc_rec["program"], total_units={"min": 28, "max": 28})),
                                  _cell.replace("Requirements 22", "Requirements 28").replace("\n38", "\n32"),
                                  "A.A- T Degree", "English", _sib, _bcc, "31138")[0] or ""))
check("a cell below that is no figure alone holds (a label over a course line)",
      R.calgetc_combined("General Education (Cal-GETC) and Elective Courses\nENGL 1A 4",
                         {"total_units": {"min": 22, "max": 22}, "degree_total": {"min": 60, "max": 60}})[1] == [])
check("a combined range whose high end overshoots holds (18-19 beside 41-43: 18 + 43 is 61)",
      R.calgetc_combined("General Education (Cal-GETC) and Elective Courses 41-43",
                         {"total_units": {"min": 18, "max": 19}, "degree_total": {"min": 60, "max": 60}})[1] == [])
for _c in ("Los Angeles City College", "Los Angeles Pierce College"):
    check("%s's Cal-GETC plan keeps its college set step route (the local-only filter is Berkeley City's)" % _c,
          RM2.calgetc_apply_plan([], _c)["route"] == "college set step")
check("the combined reading is quoted at Berkeley City alone",
      sorted(c for c, v in R.load_steps().items() if isinstance(v, dict)
             and (R.calgetc_step(v) or {}).get("combined_line")) == ["Berkeley City College"])

# S690, census lever 5: Glendale's "Minimum Required Units for Degree (with GE) 60" is a degree floor. The real record
# 02547 (Architectural Drafting & Design A.S., major 33 of a 60) as main files it, with the page's own two lines.
_gl = json.load(open(os.path.join(ROOT, "kb", "program_requirements_college", "glendale_community", "records",
                                  "02547.json")))["record"]
# The filed record carries the floor since reread 44783518135 posted it; the step reads the record as it stood before.
_gl["program"].pop("degree_total_minimum", None)
_gl_page = ("AD&D-AS - Architectural Drafting & Design - Associate of Science\nMinimum/Maximum Required Units/Hours for "
            "Major 33\nMinimum Required Units for Degree (with GE) 60\nRequired Courses\nARCH 101 3\n")
_gl_new, _gl_notes = R.reconcile(copy.deepcopy(_gl), _gl_page, "Glendale Community College", "A.S. Degree")
check("Glendale: 'Minimum Required Units for Degree (with GE) 60' sets the degree floor on 02547",
      _gl_new["program"].get("degree_total_minimum") is True
      and any(n["field"] == "degree_total_minimum" for n in _gl_notes))
check("Glendale: a degree field printing another figure than 60 sets no floor",
      not R.reconcile(copy.deepcopy(_gl), _gl_page.replace("(with GE) 60", "(with GE) 66"), "Glendale Community College",
                      "A.S. Degree")[0]["program"].get("degree_total_minimum"))
check("Glendale: the floor waits for a record that holds the degree total (only_with)",
      not R.reconcile(copy.deepcopy(dict(_gl, program=dict(_gl["program"], degree_total={"min": None, "max": None}))),
                      _gl_page, "Glendale Community College", "A.S. Degree")[0]["program"].get("degree_total_minimum"))
check("Glendale: the floor step is Glendale's alone among the colleges that print this field's words",
      [c for c, v in R.load_steps().items() if isinstance(v, dict) and any(
          "with\\s+GE" in (st.get("pattern") or "") for st in v.get("steps") or [])] == ["Glendale Community College"])

# S697 (piles2): Glendale's Addiction Studies Counseling 02570 prints its 1-unit internship as "AD ST 50 · Alcohol and Drug
# Studies Internship · 2 x 1" (college-page-read 44914829120), and the repeat step counts it twice: 38 to the printed 39.
_ad = json.load(open(os.path.join(ROOT, "kb", "program_requirements_college", "glendale_community", "records",
                                  "02570.json")))["record"]
for _b in _ad["blocks"]:
    for _c in _b["courses"]:
        _c.pop("times", None)  # the step reads the record as the extraction filed it
_ad_page = ("Field Placement/Internship · AD ST 152 · Internship I · 3 · AD ST 153 · Internship II · 3 · AD ST 50 · "
            "Alcohol and Drug Studies Internship · 2 x 1 · TOTAL UNITS REQUIRED · 39")
check("Glendale 02570: as filed, the blocks sum to 38 against the printed 39",
      S.program_units(_ad, {})[0] == (38.0, 38.0) and _ad["program"]["total_units"] == {"min": 39, "max": 39})
_ad_new, _ad_notes = R.reconcile(copy.deepcopy(_ad), _ad_page, "Glendale Community College", "A.S. Degree",
                                 control_number="02570")
check("Glendale 02570: '2 x 1' gives AD ST 50 times 2, and the blocks sum to the printed 39",
      [(c["code"], c.get("times")) for b in _ad_new["blocks"] for c in b["courses"] if c.get("times")]
      == [("AD ST 50", 2)] and S.program_units(_ad_new, {})[0] == (39.0, 39.0)
      and any(n["field"] == "times" and "2 x 1" in n["words"] for n in _ad_notes))
# The certificate 36155 prints the same line, and its reading already gave AD ST 50 2 units: free reconcile 44915445658,
# run before the pattern named one enrollment's figure (each), counted it twice (39 to 41). The step now leaves it.
_ad_c = json.load(open(os.path.join(ROOT, "kb", "program_requirements_college", "glendale_community", "records",
                                    "36155.json")))["record"]
check("Glendale 36155: the certificate as filed sums to its printed 39, with AD ST 50 read as 2 units",
      S.program_units(_ad_c, {})[0] == (39.0, 39.0)
      and [c.get("units") for b in _ad_c["blocks"] for c in b["courses"] if c["code"] == "AD ST 50"] == [2])
_ad_c_new, _ad_c_notes = R.reconcile(copy.deepcopy(_ad_c), _ad_page, "Glendale Community College",
                                     "Certificate of Achievement", control_number="36155")
check("Glendale 36155: '2 x 1' leaves an AD ST 50 the reading gave 2 units (each), and the sum stays 39",
      not any(c.get("times") for b in _ad_c_new["blocks"] for c in b["courses"])
      and S.program_units(_ad_c_new, {})[0] == (39.0, 39.0) and not any(n["field"] == "times" for n in _ad_c_notes))
check("Glendale 02570: a page printing AD ST 50 with its plain units counts it once",
      not any(c.get("times") for b in R.reconcile(copy.deepcopy(_ad), _ad_page.replace("2 x 1", "1"),
                                                  "Glendale Community College", "A.S. Degree")[0]["blocks"]
              for c in b["courses"]))

failed = [n for n, ok in results if not ok]
for n, ok in results:
    print(("ok   " if ok else "FAIL ") + n)
print("%d/%d checks passed" % (len(results) - len(failed), len(results)))
sys.exit(1 if failed else 0)
