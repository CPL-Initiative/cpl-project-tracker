#!/usr/bin/env python3
"""Loaded records outrank stale notes (S761, PR 1 of COBIx's plan; Sam, 2026-12-01: "Load, don't hold").

Fixtures only, never the nightly live counts, so a load or a rebuild never moves these checks. The failure modes:
  (1) a course loaded under a zero-padded code (Solano's ACCT 001 for COCI's ACCT 1) counted as missing, or two
      distinct courses that fold to one key (ACCT 10 and ACCT 010 at one college) merged into one;
  (2) a misfiled row (control_number_conflict) counted as loaded: Cerritos read "in progress"
      on East LA's PUBSERV 155 filed as its AUTO 205;
  (3) a note deciding "stuck" beside loaded records, or a past-dated note printed as a promise;
  (4) "Nothing needed for SLOs now" taken from a bare count instead of the scheduler's done/gap test; SDCCE and Santa
      Barbara City pinned (addendum 2); a college with SLOs loaded left in elumen_live, laccd or blocked; a curated
      next sentence that says "none loaded yet" or "load the reader".

Run from repo root: python3 tests/loaded_outranks_notes_test.py
"""
import datetime as dt
import importlib.util
import json
import os
import re
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import course_key as CK  # noqa: E402
import loaded_outranks_notes as LO  # noqa: E402
import _commons_data_live as L  # noqa: E402
import _cor_still_needed as COR  # noqa: E402

spec = importlib.util.spec_from_file_location("next_slo_colleges_t", os.path.join(ROOT, "scripts", "next_slo_colleges.py"))
SCH = importlib.util.module_from_spec(spec)
spec.loader.exec_module(SCH)

results = []


def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond or not detail else "  -- " + str(detail)[:400]))


# (1) the key
check("the fold drops leading zeros in each numeric run",
      [CK.fold(CK.raw_key(c)) for c in ("ACCT 001", "ACCT010", "ACCT 100", "A01B02", "ESL 000", "MATH 1.05")]
      == ["ACCT1", "ACCT10", "ACCT100", "A1B2", "ESL0", "MATH1.05"])
k = CK.Keyer({"ACCT1", "ACCT2", "ACCT50"}, {"ACCT001", "ACCT002"})
check("⭐ ACCT 1 and ACCT 001 are one course across the two sources (Solano)", k.key("ACCT1") == k.key("ACCT001") == "ACCT1")
k = CK.Keyer({"ACCT10", "ACCT010", "BUS1"}, {"ACCT010"})
check("⭐ a colliding pair in one source stays unfolded: ACCT 10 and ACCT 010 stay two courses, matched only exactly",
      k.key("ACCT10") == "ACCT10" and k.key("ACCT010") == "ACCT010" and k.key("BUS01") == "BUS1", k.ambiguous)
k = CK.Keyer({"ACCT1"}, {"ACCT1", "ACCT01"})
check("a collision inside the outlines keeps those raw too, so neither stands in for the other",
      k.key("ACCT01") == "ACCT01" and k.key("ACCT1") == "ACCT1")
check("the Python fold is the SQL fold's own pattern", CK.FOLD_RE.pattern == CK.FOLD_PATTERN and CK.FOLD_PATTERN in CK.FOLD_SQL)

# (1, 2) the live read over a fixture: Solano (zero-padded outlines), a collision, and a Cerritos whose only row is misfiled
SOL, WV, CER, HAN = "Solano Community College", "West Valley College", "Cerritos College", "Allan Hancock College"
progs = [{"college": n, "control_number": "P" + str(i), "status": "Active"} for i, n in enumerate((SOL, WV, CER, HAN))]
courses = ([{"college": SOL, "program_control_number": "P0", "course_code": c, "course_control_number": c} for c in ("ACCT 1", "ACCT 2", "ACCT 50")]
           + [{"college": WV, "program_control_number": "P1", "course_code": c, "course_control_number": c} for c in ("ACCT 10", "ACCT 010", "BUS 1")]
           + [{"college": CER, "program_control_number": "P2", "course_code": c, "course_control_number": c} for c in ("AUTO 205", "AUTO 206")]
           + [{"college": HAN, "program_control_number": "P3", "course_code": c, "course_control_number": c} for c in ("ART 1", "ART 2")])
outs, i = [], 0
for college, code, kind, flags in ((SOL, "ACCT 001", "slo", None), (SOL, "ACCT 002", "objective", ["missing_slos"]),
                                   (WV, "ACCT010", "slo", None), (WV, "BUS 01", "slo", []),
                                   (CER, "AUTO 205", "slo", ["control_number_conflict"]),
                                   (CER, "AUTO 206", "objective", ["control_number_conflict", "missing_slos"]),
                                   (HAN, "ART 1", "slo", ["queue_verdict_stale"])):
    i += 1
    outs.append({"id": i, "college": college, "course_code": code, "kind": kind, "loaded_at": "2026-11-%02dT00:00:00Z" % i, "flags": flags})
src = L.Fixture({"coci_college_programs": progs, "coci_program_courses": courses, "course_outcomes": outs,
                 "program_requirement_records": [], "program_source_registry": []})
resolve = L.resolver(ROOT)
block = L.read(src, resolve)
by = {resolve(n): block["colleges"].get(str(resolve(n))) for n in (SOL, WV, CER, HAN)}
sol, wv, cer, han = (by[resolve(n)] for n in (SOL, WV, CER, HAN))
check("the live read selects flags, and only the columns its guard allows", "flags" in L.OUTCOMES_QS and "flags" in L.COLUMN_READS["course_outcomes"])
check("⭐ Solano: ACCT 001 and ACCT 002 meet ACCT 1 and ACCT 2 on Active programs",
      sol["program_courses"]["active_courses"] == 3 and sol["outcomes"]["slo_courses_on_active"] == 1
      and sol["outcomes"]["objective_courses_on_active"] == 1, sol["outcomes"])
check("⭐ West Valley: the colliding ACCT 10 / ACCT 010 stay two courses; ACCT010 meets only itself; BUS 01 meets BUS 1",
      wv["program_courses"]["active_courses"] == 3 and wv["outcomes"]["slo_courses_on_active"] == 2
      and wv["program_courses"]["key_collisions"] == 1 and sol["program_courses"]["key_collisions"] == 0, (wv["program_courses"], wv["outcomes"]))
check("⭐ GUARD: a Cerritos whose only rows are misfiled stays at 0 loaded (control_number_conflict)",
      cer["outcomes"]["slo_courses_on_active"] == 0 and cer["outcomes"]["objective_courses_on_active"] == 0
      and cer["outcomes"]["slo_courses"] == 0, cer["outcomes"])
check("a row with another flag (a batch flag) still counts as loaded", han["outcomes"]["slo_courses_on_active"] == 1, han["outcomes"])
check("a statewide outline's objectives count toward no college's own collection (S881)", not LO.counts_toward_loaded(["statewide_template"])
      and LO.NOT_LOADED_FLAGS == LO.MISFILED_FLAGS + LO.STAND_IN_FLAGS)
check("counts_toward_loaded: a control number that disagrees is misfiled; an outline another college's read files here counts (S881)",
      LO.MISFILED_FLAGS == ("control_number_conflict",) and not LO.counts_toward_loaded(["x", "control_number_conflict"])
      and LO.counts_toward_loaded(["tenant_college_differs"]) and not LO.counts_toward_loaded(["tenant_college_differs", "control_number_conflict"])
      and LO.counts_toward_loaded(["queue_verdict_stale"]) and LO.counts_toward_loaded(None))

# (2b) a program-record prefix the outlines leave out (Palomar's AP, N and NAP; S866n)
PAL = "Palomar College"
A = lambda c, o, names=(PAL,): CK.prefix_aliases(names, set(c), set(o))
check("⭐ Palomar: AP AC 701, N ESL 901 and NAPPRE901 join the outlines AC 701, ESL 901 and PRE 901",
      A({"APAC701", "NESL901", "NAPPRE901", "ART100"}, {"AC701", "ESL901", "PRE901", "ART100"})
      == {"APAC701": "AC701", "NESL901": "ESL901", "NAPPRE901": "PRE901"})
check("⭐ GUARD: the longest prefix wins, so NAPPRE901 never reads as N + APPRE901 or as the bare 901",
      A({"NAPPRE901"}, {"PRE901", "APPRE901"}) == {"NAPPRE901": "PRE901"}
      and A({"N901", "AP1"}, {"901", "1", "PRE901"}) == {"N901": "901", "AP1": "1"} and A({"AP", "N"}, {"", "P"}) == {})
check("⭐ GUARD: a code an outline carries in full never moves (NURS 103 is not N + URS 103; APPL 10 is not AP + PL 10)",
      A({"NURS103", "APPL10"}, {"NURS103", "URS103", "APPL10", "PL10"}) == {})
check("⭐ GUARD: a code never joins an outline that is another Active-program course's own code",
      A({"NESL901", "ESL901"}, {"ESL901"}) == {})
check("⭐ GUARD: two program codes landing on one outline both stay put",
      A({"NAC701", "APAC701"}, {"AC701"}) == {})
check("⭐ GUARD: the rule is the listed college's alone; no outline for the rest, no move",
      A({"APAC701"}, {"AC701"}, names=("Solano Community College",)) == {} and A({"APAC701"}, {"AC702"}) == {}
      and CK.prefixes_for(("Palomar College",)) == ("NAP", "AP", "N") and CK.prefixes_for(()) == ()
      and set(CK.PROGRAM_CODE_PREFIXES) == {"Palomar College"})
pprogs = [{"college": n, "control_number": "Q" + str(i), "status": "Active"} for i, n in enumerate((PAL, SOL))]
pcourses = [{"college": n, "program_control_number": q, "course_code": c, "course_control_number": c}
            for n, q, cs in ((PAL, "Q0", ("AP AC 701", "N ESL 901", "NAPPRE901", "NURS 103", "MUS 28")),
                             (SOL, "Q1", ("AP AC 701", "N ESL 901"))) for c in cs]
pouts = [{"id": j, "college": n, "course_code": c, "kind": kd, "loaded_at": "2026-12-21T00:00:00Z", "flags": None}
         for j, (n, c, kd) in enumerate(((PAL, "AC 701", "slo"), (PAL, "ESL 901", "slo"), (PAL, "PRE 901", "objective"),
                                         (PAL, "NURS 103", "slo"), (SOL, "AC 701", "slo"), (SOL, "ESL 901", "slo")), 1)]
pblock = L.read(L.Fixture({"coci_college_programs": pprogs, "coci_program_courses": pcourses, "course_outcomes": pouts,
                           "program_requirement_records": [], "program_source_registry": []}), resolve)
pal, sol2 = (pblock["colleges"].get(str(resolve(n))) for n in (PAL, SOL))
check("⭐ the live read: Palomar's five Active courses stay five, three hold SLOs and one objectives; the same codes "
      "at Solano join nothing",
      pal["program_courses"]["active_courses"] == 5 and pal["outcomes"]["slo_courses_on_active"] == 3
      and pal["outcomes"]["objective_courses_on_active"] == 1 and sol2["program_courses"]["active_courses"] == 2
      and sol2["outcomes"]["slo_courses_on_active"] == 0, (pal, sol2))

# (2b') a subject the state's list prints with periods (San Mateo's MUS.100 and P.E.102; S881)
check("⭐ MUS.100 on an Active program is the course on file as MUS 100, and P.E.102 is P.E. 102; the number keeps its "
      "period, so AQUA 109.1 is not AQUA 109",
      CK.raw_key("MUS.100") == CK.raw_key("MUS 100") == "MUS100" and CK.raw_key("P.E.102") == CK.raw_key("PE 102") == "PE102"
      and CK.raw_key("AQUA 109.1") == "AQUA109.1" and CK.raw_key("AED 22.06") == "AED22.06" and CK.raw_key(".") == ".")
SMA = "College of San Mateo"
mblock = L.read(L.Fixture({
    "coci_college_programs": [{"college": SMA, "control_number": "M0", "status": "Active"}],
    "coci_program_courses": [{"college": SMA, "program_control_number": "M0", "course_code": c, "course_control_number": c}
                             for c in ("MUS.100", "P.E.102", "AQUA 109.1")],
    "course_outcomes": [{"id": j, "college": SMA, "course_code": c, "kind": "slo", "loaded_at": "2026-12-11T00:00:00Z", "flags": None}
                        for j, c in enumerate(("MUS 100", "P.E. 102", "AQUA 109"), 1)],
    "program_requirement_records": [], "program_source_registry": []}), resolve)["colleges"].get(str(resolve(SMA)))
check("⭐ the live read: of San Mateo's MUS.100, P.E.102 and AQUA 109.1 the first two hold the SLOs filed as MUS 100 and P.E. 102",
      mblock["program_courses"]["active_courses"] == 3 and mblock["outcomes"]["slo_courses_on_active"] == 2, mblock)

# (2b'') the State's own renames: one control number under two codes (kb/_build_renamed_by_control_number.py; S881)
import _build_renamed_by_control_number as RC  # noqa: E402
HX = "Hx College"
_listed = {HX: {"C1": ("PSYCH 7", "Abnormal Psychology"), "C2": ("SPAN 1", "Elementary Spanish I"), "C3": ("CIS 38", "Programming the Mobile Web"),
                "C4": ("ENGL C1000", "Academic Reading and Writing"), "C5": ("ART 103", "Art History Ancient to Medieval"),
                "C6": ("HUMAN 2", "Studies in Selected Cultures"), "C7": ("PSYCH 17", "Introduction to Counseling Theories"),
                "C8": ("ADAPT 333", "Adapted Deep Water Aerobics"), "C9": ("ADED 731.1", "Skills"), "C10": ("SPAN 1H", "Honors Elementary Spanish I"),
                "C11": ("ADAPT 333", "Adapted Shallow Water Aerobics")},
           "Gavilan College": {"G1": ("BIOS 1", "Biology")}}
_file = lambda rows: {c: {n: {CK.pointless(k): (k, t) for k, t in codes} for n, codes in by.items()} for c, by in rows.items()}  # noqa: E731
_program = _file({HX: {"C2": [("SPAN1H", "Honors Elementary Spanish I")], "C5": [("ARTHC1100", "Survey of Art from Prehistory to the Medieval Era")],
                       "C6": [("HUMAN008", "Great Women in the Humanities")], "C8": [("ADAPT334", "Adapted Deep Water Aerobics")], "C9": [("ADED7311", "Skills")]},
                  "Gavilan College": {"G1": [("BIOL1", "Biology")]}})
_mis = _file({HX: {"C1": [("PSYC 7", "Abnormal Psychology")], "C3": [("CIS-120", "Data"), ("CIS-123", "Tableau")], "C4": [("ENGL 1A", "Academic Reading and Writing")],
                   "C7": [("PSYC 17", "Intro to Counseling Theories")]}})
_pairs, _left = RC.pairs_of(_listed, [(RC.PROGRAMS, _program), (RC.MIS, _mis)])
check("⭐ one control number, two codes: a title written short and a common course number stand, and the newer file is asked first",
      [(p["old"], p["new"], p["file"]) for p in _pairs] == [("PSYCH 7", "PSYC 7", RC.MIS), ("ART 103", "ARTHC1100", RC.PROGRAMS), ("PSYCH 17", "PSYC 17", RC.MIS)], _pairs)
check("⭐ GUARD: a code another course holds, a page code two courses share, a control number with several codes, a local number "
      "under a common one and a title that differs are left with their reason; a missing decimal point and Gavilan give nothing",
      {(x["old"], x["why"].split(" ")[0]) for x in _left} == {("SPAN 1", "another"), ("ADAPT 333", "the"), ("CIS 38", "the"), ("ENGL C1000", "the"), ("HUMAN 2", "the")}
      and [x["why"] for x in _left if x["old"] == "ADAPT 333"] == ["the pages show the first code for another course too"]
      and {x["why"] for x in _left if x["old"] in ("CIS 38", "HUMAN 2")} == {"the file gives this control number 2 other codes", RC.TITLES_DIFFER}, _left)
check("the titles: MIS cuts a title to fit, and another course's title is never one",
      RC.one_title("Introduction to Counseling Theories", "Intro to Counseling Theories") and RC.one_title("Stdnt Scss Hybrd Onl", "Student Success in Hybrid and Online Class")
      and not RC.one_title("Creativ Innov Ldrshp", "The Creative Edge: Outstanding Leadership") and not RC.one_title("", "Skills"))
with open(CK.RENAMED_BY_CONTROL, encoding="utf-8") as f:
    RCF = json.load(f)
_state = CK.one_control_number()
check("⭐ the file: every pair is two codes of one control number, none at Gavilan, no outline stands for two courses, and its counts are its rows'",
      RCF["count"] == len(RCF["rows"]) and RCF["left_count"] == sum(RCF["left_why"].values()) and not [r for r in RCF["rows"] if r["college"] in RC.LEFT_ALONE]
      and all(CK.pointless(r["old"]) != CK.pointless(r["new"]) and r["control_number"].startswith("CCC") for r in RCF["rows"])
      and len({(r["college"], CK.pointless(r["new"])) for r in RCF["rows"]}) == RCF["count"]
      and _state["San Joaquin Delta College"]["PSYC7"] == [("PSYCH 7", ("Abnormal Psychology", "Abnormal Psychology"))], (RCF["count"], RCF["left_why"]))
check("GUARD: the counts credit no pair of the State's files: only a load does", "PSYC7" not in CK.RENAMED_SQL
      and not CK.renamed_credits(["San Joaquin Delta College"], {"PSYCH7"}, {"PSYC7"}))

# (2c) a course the catalog renamed (Diablo Valley's BIOSC 116 is BIOL 116; S878n)
DVC = "Diablo Valley College"
RP = CK.renamed_pairs()
RC = lambda c, h, names=(DVC,), pairs=None: CK.renamed_credits(names, set(c), set(h), RP if pairs is None else pairs)
check("⭐ the pairs come from the renamed-pages file, each from a page that prints the old code after Formerly",
      RP.get(DVC, {}).get("BIOSC116") == {"BIOL116"} and RP[DVC].get("ECON220") == {"ECONC2002"}
      and all(pg.get("formerly_line", "").startswith("Formerly ")
              for e in json.load(open(CK.RENAMED_PAGES))["colleges"].values() for pg in e["pages"].values())
      and all(e.get("college") for e in json.load(open(CK.RENAMED_PAGES))["colleges"].values()), sorted(RP))
check("⭐ Diablo Valley: BIOSC 116 and ECON 220 on an Active program are credited with the SLOs under BIOL 116 and ECON C2002",
      RC({"BIOSC116", "ECON220", "ART105"}, {"BIOL116", "ECONC2002", "ART105"}) == {"BIOSC116", "ECON220"})
check("⭐ GUARD: no credit when the new code holds no row, when the old code holds its own, or for a code the file does not list",
      RC({"BIOSC116"}, {"BIOL117"}) == set() and RC({"BIOSC116"}, {"BIOSC116", "BIOL116"}) == set()
      and RC({"BIOSC157", "PLUMB114"}, {"BIOL157", "PLUMB114X"}) == set())
check("⭐ GUARD: the rule is the listed college's alone, and an old code off the Active list is never credited",
      RC({"BIOSC116"}, {"BIOL116"}, names=(SOL,)) == set() and RC({"ART105"}, {"BIOL116"}) == set()
      and RC({"BIOSC116"}, {"BIOL116"}, pairs={}) == set())
check("⭐ GUARD: a padded code is paired under its raw and its folded key, and a page with no new code pairs nothing",
      CK._variants("ACCT 001") == ("ACCT001", "ACCT1") and CK._variants("BIOL 116") == ("BIOL116",) and CK._variants("") == ())
try:
    CK.renamed_pairs(os.path.join(ROOT, "tests", "loaded_outranks_notes_test.py"))
    _broken = False
except ValueError:
    _broken = True
check("⭐ GUARD: a renamed-pages file that does not parse fails the read; it never reads as no pairs", _broken)
dprogs = [{"college": n, "control_number": "D" + str(i), "status": "Active"} for i, n in enumerate((DVC, SOL))]
dcourses = [{"college": n, "program_control_number": q, "course_code": c, "course_control_number": c}
            for n, q, cs in ((DVC, "D0", ("BIOSC 116", "ECON 220", "HIST 120", "BIOSC 157", "ART 105")),
                             (SOL, "D1", ("BIOSC 116",))) for c in cs]
douts = [{"id": j, "college": n, "course_code": c, "kind": kd, "loaded_at": "2026-12-25T00:00:00Z", "flags": None}
         for j, (n, c, kd) in enumerate(((DVC, "BIOL 116", "slo"), (DVC, "BIOL 116", "objective"), (DVC, "ECON C2002", "slo"),
                                         (DVC, "ART 105", "slo"), (DVC, "HIST C1001", "slo"),
                                         (SOL, "BIOL 116", "slo")), 1)]
for r in douts:
    if r["course_code"] == "HIST C1001":
        r["flags"] = ["control_number_conflict"]
dblock = L.read(L.Fixture({"coci_college_programs": dprogs, "coci_program_courses": dcourses, "course_outcomes": douts,
                           "program_requirement_records": [], "program_source_registry": []}), resolve)
dvc, sol3 = (dblock["colleges"].get(str(resolve(n))) for n in (DVC, SOL))
check("⭐ the live read: Diablo Valley's five Active courses stay five; SLOs on three (ART 105 and two credited), "
      "objectives on one credited; a misfiled row under the new code credits nothing; Solano's BIOSC 116 is not credited",
      dvc["program_courses"]["active_courses"] == 5 and dvc["outcomes"]["slo_courses_on_active"] == 3
      and dvc["outcomes"]["slo_renamed_credited"] == 2 and dvc["outcomes"]["objective_courses_on_active"] == 1
      and dvc["outcomes"]["objective_renamed_credited"] == 1 and dvc["outcomes"]["slo_courses"] == 3
      and sol3["outcomes"]["slo_courses_on_active"] == 0 and sol3["outcomes"]["slo_renamed_credited"] == 0, (dvc, sol3))
# The district's crosswalk is the second file of renamed courses (Riverside City's AHS 1 is ARTH C1100; S881).
RCC, NCO, REE = "Riverside City College", "Norco College", "Reedley College"
CROSS = json.load(open(CK.RENAMED_CROSSWALK))["rows"]
MATCHED = [r for r in CROSS if r["status"] == "matched"]
check("⭐ every matched row of the district and Reedley crosswalk is a pair at its own college, each from a public page, and "
      "an unmatched row is none",
      len(MATCHED) == 99 and all(r["source_url"].startswith("https://") for r in MATCHED)
      and all(set(CK._variants(r["new_code"])) <= RP.get(r["college"], {}).get(CK.raw_key(r["old_code"]), set()) for r in MATCHED)
      and not any(CK.raw_key(r["old_code"]) in RP.get(r["college"], {}) for r in CROSS if r["status"] != "matched"),
      [r["old_code"] for r in MATCHED if CK.raw_key(r["old_code"]) not in RP.get(r["college"], {})])
check("⭐ Riverside City's AHS 1 and MAT 1A are credited with the rows under ARTH C1100 and MATH C2210; FIT C30, which the "
      "crosswalk could not match, is not, and Reedley's ANTHRO 2 is credited at Reedley alone",
      RC({"AHS1", "MAT1A", "FITC30"}, {"ARTHC1100", "MATHC2210"}, names=(RCC,)) == {"AHS1", "MAT1A"}
      and RC({"ANTHRO2"}, {"ANTH2"}, names=(REE,)) == {"ANTHRO2"} and RC({"ANTHRO2"}, {"ANTH2"}, names=(NCO,)) == set())
# Coastline's own course pages are the third file (S881): a lecture and its laboratory joined into one course.
COA = "Coastline Community College"
check("⭐ Coastline's CHEM C180 and CHEM C180L are both credited with the rows under CHEM C180C, its ART C101 with those under "
      "ARTH C1200, and ART C100, whose page prints no old code, with none",
      RC({"CHEMC180", "CHEMC180L", "CHEMC185", "ARTC100", "ARTC101"}, {"CHEMC180C", "ARTHC1100", "ARTHC1200"}, names=(COA,))
      == {"CHEMC180", "CHEMC180L", "ARTC101"} and RC({"CHEMC180"}, {"CHEMC180C"}, names=(DVC,)) == set())
check("⭐ every row of that file names the page it was read on", all(
    r["source_url"].startswith("https://catalog.cccd.edu/coastline/courses/") and "prints Formerly" in r["source_note"]
    and r["old_code"] in r["source_note"] for r in json.load(open(CK.RENAMED_COASTLINE))["rows"]))
# The same pairs the other way round, for the load: the codes a new code is also listed by, as the file prints them.
LA = CK.listed_as()
check("⭐ listed_as: CHEM C180C is listed as CHEM C180 and CHEM C180L at Coastline, ECON C2002 as ECO 7 at Moreno Valley, and "
      "every pair stands in both directions",
      LA[COA]["CHEMC180C"] == ["CHEM C180", "CHEM C180L"] and "ECO 7" in LA["Moreno Valley College"]["ECONC2002"]
      and {(c, CK.fold(CK.raw_key(o)), n) for c, by in LA.items() for n, os_ in by.items() for o in os_}
      == {(c, CK.fold(o), CK.fold(n)) for c, by in RP.items() for o, ns in by.items() for n in ns}, LA.get(COA))
with tempfile.TemporaryDirectory() as _d:
    _one = os.path.join(_d, "pairs.json")
    def _pairs_of(doc):
        json.dump(doc, open(_one, "w"))
        return CK.renamed_pairs(_one)
    _row = {"college": NCO, "old_code": "AHS 1", "new_code": "ARTH C1100", "status": "matched", "source_url": "https://rccd.edu/x"}
    check("⭐ GUARD: a crosswalk row pairs nothing without its public page, its college or its new code",
          _pairs_of({"rows": [_row]}) == {NCO: {"AHS1": {"ARTHC1100"}}}
          and all(_pairs_of({"rows": [dict(_row, **{k: None})]}) == {} for k in ("source_url", "college", "new_code", "old_code", "status")))
    try:
        _pairs_of({"rowz": []})
        _formless = False
    except ValueError:
        _formless = True
    check("⭐ GUARD: a renamed-courses file in a form the module does not know fails the read", _formless)
check("the statewide sum carries the credited counts, so the figure can be taken out again",
      L.statewide(dblock["colleges"])["outcomes"]["slo_renamed_credited"] == 2, L.statewide(dblock["colleges"]).get("outcomes"))

# (2d) one outline for a family of courses (Chaffey's GEOG 16ABC is the outline of GEOG 16A, 16B and 16C; S881). The loader
# files it under each (tests/course_outcomes_load_test.py); the rule that says which is here.
MTN = "Field Geography: Mountains"
FAM = {"GEOG16A": {MTN}, "GEOG16B": {"Field geography - mountains"}, "GEOG16C": {MTN}}
check("⭐ a family code names its courses as it spells them, and only for letters in alphabetical order after the number",
      CK.family_members("GEOG 16ABC") == ["GEOG 16A", "GEOG 16B", "GEOG 16C"]
      and CK.family_members("danc 287abcd") == ["DANC 287A", "DANC 287B", "DANC 287C", "DANC 287D"]
      and CK.family_members("MATH 003BC") == ["MATH 003B", "MATH 003C"]
      and not any(CK.family_members(c) for c in ("GEOG 16A", "ANTH C1200HL", "GEOG 16AC", "GEOG 16BA", "ABC", "", None)))
check("⭐ GUARD: a family outline is for a course only under the same title, word for word: three field courses take it, a "
      "calculus supplement is never the outline of the course it supplements, and a blank title is no title",
      CK.family_names("GEOG 16ABC", MTN, FAM) == (["GEOG 16A", "GEOG 16B", "GEOG 16C"], [])
      and CK.family_names("PHYS 108BC", "General Physics II (Calculus Supplement)", {"PHYS108B": {"General Physics II"}})
      == ([], ["PHYS 108B"])
      and CK.family_names("GEOG 16ABC", MTN, dict(FAM, GEOG16B={"Field Geography: Coasts"}))
      == (["GEOG 16A", "GEOG 16C"], ["GEOG 16B"])
      and CK.family_names("GEOG 16ABC", "", {"GEOG16A": {""}}) == ([], ["GEOG 16A"]))
check("⭐ GUARD: a joined code that is itself a course on an Active program is no family, and a course on none is not named",
      CK.family_names("PE 106ABC", "Softball Team", {"PE106ABC": {"Softball Team"}, "PE106A": {"Softball Team"}}) == ([], [])
      and CK.family_names("GEOG 16ABC", MTN, {"GEOG16A": {MTN}}) == (["GEOG 16A"], []) and CK.family_names("GEOG 16ABC", MTN, {}) == ([], []))

# (3) precedence and dated notes
check("⭐ state: a held note with loaded courses is progress; held with 0 loaded is stuck; all loaded is done",
      LO.state([612, 613], 620, "held") == "progress" and LO.state([0, 0], 620, "held") == "stuck"
      and LO.state([620, 620], 620, "held") == "done" and LO.state([0, 0], 620, None) == "progress"
      and LO.state([0, 5], 620, "none") == "progress")
mt = {"college": "Mt. San Antonio College", "note": "Sam asks Pedro about WebCMS on November 30. Its SLOs come from its SLO pages.",
      "on": "2026-11-29"}
check("⭐ a note whose date has passed with no outcome says so, never a past date as a promise",
      LO.note_words(mt, dt.date(2026, 12, 1)).endswith(LO.PAST_WORDS) and LO.note_words(mt, dt.date(2026, 11, 30)) == mt["note"]
      and LO.note_words(dict(mt, outcome="Pedro answered"), dt.date(2026, 12, 1)) == mt["note"])
check("a note with no date stays as written", LO.note_words({"note": "North Orange district; Sam is trying it himself.", "on": "2026-11-29"},
                                                           dt.date(2026, 12, 1)) == "North Orange district; Sam is trying it himself.")

# (4) the shared done/gap test, and COR still needed over fixture live counts
check("slo_standing: done at a zero gap, or where the outline prints none; else the gap",
      SCH.slo_standing({"program_courses": {"active_courses": 10}, "outcomes": {"slo_courses_on_active": 10}})["done"]
      and not SCH.slo_standing({"program_courses": {"active_courses": 10}, "outcomes": {"slo_courses_on_active": 9}})["done"]
      and SCH.slo_standing({"program_courses": {"active_courses": 10}, "outcomes": {"slo_courses_on_active": 0}}, "x.json")["done"]
      and SCH.slo_standing({}) is None)
cer_st = SCH.slo_standing(cer)
check("⭐ the Cerritos fixture's standing reads its whole Active list as the gap, never done",
      cer_st and not cer_st["done"] and cer_st["gap"] == cer_st["of"] == 2, cer_st)
check("SDCCE's page census says the outline prints no SLOs (kb/course_outcomes/sdcce_recall.json)",
      SCH.prints_no_slos().get("san_diego_of_continuing_education") == "kb/course_outcomes/sdcce_recall.json")


def lv(of, slo, obj, link):
    return {"program_courses": {"active_courses": of}, "outcomes": {"slo_courses_on_active": slo, "objective_courses_on_active": obj},
            "registry": {"course_outline_link": link}}


FIX = [  # (id, name, slug, live)
    (1, "San Diego College of Continuing Education", "san_diego_of_continuing_education", lv(267, 0, 191, True)),
    (2, "Santa Barbara City College", "santa_barbara_city", lv(1397, 0, 0, False)),
    (3, "Mt. San Antonio College", "mt_san_antonio", lv(1458, 917, 0, False)),
    (4, "Antelope Valley College", "antelope_valley", lv(620, 612, 613, True)),
    (5, "East Los Angeles College", "east_los_angeles", lv(816, 587, 593, False)),
    (6, "Berkeley City College", "berkeley_city", lv(346, 183, 183, True)),
    (7, "Lemoore College", "lemoore", lv(288, 0, 0, True)),
    (8, "Los Angeles Valley College", "los_angeles_valley", lv(700, 0, 0, True)),
    (9, "Norco College", "norco", lv(1080, 1080, 900, True)),
    (10, "Riverside City College", "riverside_city", lv(1098, 990, 900, True)),
]
cols = [{"id": i, "name": n, "slug": s, "outcomes_file": None, "slo_queue": None} for i, n, s, _ in FIX]
live = {"colleges": {str(i): v for i, _, _, v in FIX}, "statewide": {}}
out = COR.status(ROOT, cols, live, outcomes={}, today="2026-12-01")
where = {r["college"]: (g["id"], r) for g in out["groups"] for r in g["colleges"]}
g = lambda n: where[n][0]
row = lambda n: where[n][1]
check("⭐ SDCCE: Nothing needed for SLOs now, and the row reads the outline prints none with its objectives",
      g("San Diego College of Continuing Education") == "on_file"
      and row("San Diego College of Continuing Education").get("note") == "SLOs: the outline prints none. Objectives: 191 of 267 Active.",
      where.get("San Diego College of Continuing Education"))
check("⭐ Santa Barbara City (0 of 1,397 live, its one row misfiled) is never on file, and no registry link is proposed for it",
      g("Santa Barbara City College") not in ("on_file", "on_file_no_link", "on_file_gap")
      and not any(p["college"] == "Santa Barbara City College" for p in out["proposed_registry"]), where.get("Santa Barbara City College"))
check("⭐ GUARD: a college with loaded SLOs is never in elumen_live, laccd or blocked",
      g("Antelope Valley College") == "on_file_gap" and g("East Los Angeles College") == "on_file_no_link"
      and g("Berkeley City College") == "on_file_gap"
      and all(gid not in ("elumen_live", "laccd", "blocked") for gid, r in where.values() if r["slo"]), {n: g(n) for n in where})
check("colleges with no SLOs loaded keep their curated group (Lemoore in elumen_live, LA Valley in laccd)",
      g("Lemoore College") == "elumen_live" and g("Los Angeles Valley College") == "laccd")
check("a college that left a curated group carries the group it left and its gap",
      row("Antelope Valley College").get("left") == "elumen_live" and row("Antelope Valley College")["gap"] == 8
      and "8 Active-program courses still without SLOs." in row("Antelope Valley College")["note"])
check("⭐ GUARD: on_file takes the scheduler's done test: every Active course covered is on_file, a gap is on_file_gap",
      g("Norco College") == "on_file" and g("Riverside City College") == "on_file_gap"
      and row("Riverside City College")["gap"] == 108, (g("Norco College"), g("Riverside City College")))
mts = row("Mt. San Antonio College")
# Group G's rule is met for Mt. SAC (Pedro's WebCMS extract was the hand-over, #4096; the SLO fetch is COBI's), so it
# left kb/cor_routes.json and falls to its derived group: SLOs loaded and no registry link (COBIx on #4096).
check("⭐ Mt. San Antonio, out of Sam's group, falls to its derived group with its live gap and no objectives",
      g("Mt. San Antonio College") == "on_file_no_link" and "left" not in mts and "figures" not in mts
      and mts.get("note") == "541 Active-program courses still without SLOs. No objectives on file.", mts)
nexts = [gr.get("next") or "" for gr in out["groups"]]
check("no next sentence says none loaded yet or load the reader", not any(re.search(r"none loaded yet|load the reader", n, re.I) for n in nexts),
      [n for n in nexts if re.search(r"none loaded yet|load the reader", n, re.I)])

print("%d of %d passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
