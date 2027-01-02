#!/usr/bin/env python3
"""Sam's Subjects rule families (Sky note of 2026-11-30, Part A; kb/subject_rule_families.py).

WHAT THIS GUARDS:
  (1) precedence in kb/subject_decisions.py resolve: a college save, Sam's noncredit curation and
      _deliberately_unmapped beat a family rule; a family rule beats a COBI pick, a statewide filing and the subject
      map; a statewide filing never beats a college save, _deliberately_unmapped or a family rule;
  (2) the recommender (kb/_build_local_subject_recommendations.py recommend_common) answers family_rule for an art or
      film-studies title, and for a course vote a film-studies title carries to FTVE under a BRDC M-ID;
  (3) the fixtures of section 5.5, read from the committed builds (CI checks they are current): DART MULT, GDES and
      VISCOM GFCD, ARTG ARTS, TAFILM and Cinema Studies FTVE, Mt. SAC R-TV 24 and Canyons CINEMA 120 flagged and not
      moved, FST placed by no rule and no filing, CRS:city_of_san_francisco|HLTH|5000 to VOCE with CCSF HLTH not
      whole-coded, Sequoias HLTH not whole-coded, a clear-cut ESLN fill, a borderline multi-category code left
      undecided, and Film as Literature not moved. A code a person has filed since reads that answer, its one value
      here (tests/newest_subject_answer.py): FST Film Studies at Moreno Valley and Riverside City is FTVE since
      January 1, 2027 (Sam, 7:53 AM PT, in session: "yes, file the subject changes");
  (4) the documented misses are not applied: credit CPR, EMC 047A, Sequoias HLTH 405, Film as Literature, FST,
      multi-category noncredit, Graphic Arts without design or communication.
Run from repo root: python3 tests/subject_rule_families_test.py
"""
import glob
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import newest_subject_answer as NEWEST  # noqa: E402
sys.path.insert(0, os.path.join(ROOT, "kb"))
import subject_decisions as SD  # noqa: E402
import subject_rule_families as SRF  # noqa: E402
import _build_local_subject_recommendations as REC  # noqa: E402

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


FAM = SRF.load(ROOT)
NC = {"English as a Second Language (ESL)": "ESLN", "Short-term Vocational": "VOCE", "Workforce Preparation": None,
      "Parenting": "PARN"}
FAM_SYN = SRF.Families(FAM.doc, NC)
CANON = {"disciplines": {
    "Multimedia": {"canonical_subj4": "MULT"}, "Art": {"canonical_subj4": "ARTS"},
    "Graphic Arts": {"canonical_subj4": "GFCD"}, "Film and Media Studies": {"canonical_subj4": "FTVE"},
    "Fire Technology": {"canonical_subj4": "FIRE"}, "English as a Second Language (ESL): Noncredit": {"canonical_subj4": "ESLN"},
    "Vocational": {"canonical_subj4": "VOCE"}, "Parent Education: Noncredit": {"canonical_subj4": "PARN"},
}}
SLUGS = {"Short-term Vocational": "short-term-vocational", "English as a Second Language (ESL)": "english-as-a-second-language-esl",
         "Parenting": "parenting"}
DOC = {
    "decisions": [
        {"key": "SUBJ:alpha|DART|credit", "common_code": "ARTS", "who": "a reviewer", "at": "2026-11-30T00:00:00."},
        {"key": "SUBJ:alpha|KIDS|nc:parenting", "local_title": "Kids", "who": "a reviewer", "at": "2026-11-30T00:00:00."},
    ],
    "statewide": [
        {"key": "_SUBJ_DISC::DART", "code": "DART", "discipline": "Art"},
        {"key": "_SUBJ_DISC::FST", "code": "FST", "discipline": "Fire Technology"},
        {"key": "_SUBJ_DISC::GD", "code": "GD", "discipline": "Art"},
        {"key": "_SUBJ_DISC::MULTIMD", "code": "MULTIMD", "discipline": "Art"},
    ],
}
PICKS = [{"college": "beta", "local_subject_code": "IMA", "band": "credit", "common_code": "ARTS", "confidence": "95",
          "found_by": "COBI", "_file": "t.csv", "_line": 2}]
d = SD.Decisions(DOC, CANON, nc_slugs={v: k for k, v in SLUGS.items()}, nc_codes=NC, picks=PICKS,
                 slugs={"beta": "beta"}, families=FAM_SYN, unmapped={"FST": "mixed", "FS": "mixed"})


def row(title, credit=3, noncredit=0, categories=None):
    return {"printed_name": title, "credit_courses": credit, "noncredit_courses": noncredit, "categories": categories}


# (1) precedence
r, by = d.resolve("alpha", "DART", "credit", row=row("Digital Arts"))
check("a college save beats the art family", by == "subject_decision" and r["common_code"] == "ARTS", (by, r))
r, by = d.resolve("beta", "DART", "credit", row=row("Digital Arts"))
check("the art family beats a statewide filing (DART Digital Arts -> MULT)", by == "family_rule" and r["common_code"] == "MULT"
      and r["confidence"] == 90, (by, r))
r, by = d.resolve("beta", "DART", "credit")
check("without the row, the statewide filing answers (as before)", by == "local_subjects_list" and r["common_code"] == "ARTS", (by, r))
r, by = d.resolve("beta", "IMA", "credit", row=row("Interactive Media Art"))
check("the art family beats a COBI pick", by == "family_rule" and r["common_code"] == "MULT", (by, r))
r, by = d.resolve("beta", "FST", "credit", row=row("Film Studies"))
check("_deliberately_unmapped beats the film family and the FIRE filing (FST stays for Sam)", r is None and by is None, (by, r))
rec, guard = d.family_for("beta", "FST", "credit", row("Film Studies"))
check("FST: the family's hit is held back by unmapped", rec and guard == "unmapped", (rec, guard))
r, by = d.resolve("beta", "FS", "credit", row=row("Film Festival Studies"))
check("FS, unmapped, takes no family rule", by is None, (by, r))
r, by = d.resolve("beta", "GD", "credit", row=row("Graphic Design"))
check("GFCD beats the ARTS filing", by == "family_rule" and r["common_code"] == "GFCD", (by, r))
r, by = d.resolve("beta", "ARTG", "credit", row=row("Art: Gallery & Professional Practices"))
check("a gallery studio is ARTS", by == "family_rule" and r["common_code"] == "ARTS", (by, r))
r, by = d.resolve("beta", "ARTC", "credit", row=row("Art: Graphic Design and Illustration"))
check("Graphic Design wins over illustration (Mt. SAC ARTC)", r and r["common_code"] == "GFCD", (by, r))
r, by = d.resolve("beta", "ESLX", "noncredit", row=row("ESL", 0, 4, [["English as a Second Language (ESL)", 4]]))
check("a clear-cut noncredit code takes its MQ (ESLN fill)", by == "family_rule" and r["common_code"] == "ESLN", (by, r))
r, by = d.resolve("alpha", "KIDS", "noncredit", row=row("Kids", 0, 2, [["Parenting", 2]]))
check("Sam's noncredit curation beats the clear-cut rule (a title-only save holds it)", by is None, (by, r))
r, by = d.resolve("beta", "MIX", "noncredit", row=row("Adult Ed", 0, 9, [["Short-term Vocational", 5], ["Parenting", 4]]))
check("a multi-category noncredit code is not decided", by is None, (by, r))
r, by = d.resolve("beta", "WP", "noncredit", row=row("Work Prep", 0, 3, [["Workforce Preparation", 3]]))
check("Workforce Preparation only is not clear-cut (no MQ code)", by is None, (by, r))
r, by = d.resolve("beta", "UNC", "noncredit", row=row("Misc", 0, 3, [["(no category in the export)", 3]]))
check("no category in the export is not clear-cut", by is None, (by, r))
r, by = d.resolve("beta", "STVC", "noncredit", row=row("Vocational", 0, 3, [["Short-term Vocational", 3], ["(no category in the export)", 1]]))
check("one category plus uncategorized is not clear-cut", by is None, (by, r))
check("Victor Valley EMC is never whole-coded", FAM_SYN.clear_cut("victor_valley", "EMC", 0, 15, [["Short-term Vocational", 15]]) is None)
check("Sequoias HLTH is never whole-coded", FAM_SYN.clear_cut("college_of_the_sequoias", "HLTH", 0, 2, [["Short-term Vocational", 2]]) is None)
r, by = d.resolve("beta", "GRPH", "credit", row=row("Graphics"))
check("Graphics without design or communication takes no family", by is None, (by, r))
r, by = d.resolve("beta", "ENGL", "credit", row=row("Film as Literature"))
check("Film as Literature as a subject title takes no family", by is None, (by, r))
r, by = d.resolve("beta", "FTMA", "credit", row=row("Film, Television, and Media Arts"))
check("a production umbrella is not the film-studies matcher", by is None, (by, r))
r, by = d.resolve("beta", "MULTIMD", "credit", row=row("Multimedia Arts Video"))
check("Multimedia Arts Video is excluded from MULT", by == "local_subjects_list", (by, r))

# course level
check("noncredit CPR on a mixed parent goes to VOCE", FAM.cpr_course("x", "HLTH", "CPR", "N", 86) == "VOCE")
check("credit CPR is never moved", FAM.cpr_course("x", "KIN", "First Aid and CPR", "C", 5) is None)
check("noncredit CPR on a noncredit-only parent is not this rule", FAM.cpr_course("x", "SAFE", "CPR", "N", 0) is None)
check("EMC 047A is not a CPR title", FAM.cpr_course("victor_valley", "EMC", "Transport Professional Advanced Trauma Course", "E", 0) is None)
check("Victor Valley EMC CPR goes to VOCE at course level", FAM.cpr_course("victor_valley", "EMC", "HeartSaver First Aid, CPR, AED (Lecture)", "E", 0) == "VOCE")
check("Sequoias HLTH 405 is not a CPR title", FAM.cpr_course("college_of_the_sequoias", "HLTH", "Rehabilitation Aide", "N", 0) is None)
check("first aid alone is not CPR", FAM.cpr_course("x", "HLTH", "Standard First Aid", "N", 3) is None)
check("Film as Literature is not a film-studies course", not FAM.film_course_hit("Film as Literature"))
check("Introduction to Film Production is not film studies", not FAM.film_course_hit("Introduction to Film Production"))
check("Introduction to Film and Media Aesthetics is film studies", FAM.film_course_hit("Introduction to Film and Media Aesthetics"))
check("American Film History is film studies", FAM.film_course_hit("American Film History"))


# (2) the recommender
class Fake:
    pass


data = Fake()
data.families = FAM
data.disc_by_name, data.code_title = {}, {}
data.fold = {"BRDC": "BRDC", "FTVE": "FTVE"}
data.mid_own = {("s", "RTV", "C"): {"FTVE": 3, "BRDC": 1}}
data.mid_all = {}
data.film_own = {("s", "RTV", "C"): 2}
data.film_all = {}
got = REC.recommend_common(data, "s", "DART", "Digital Arts")
check("recommend_common: a Digital Arts title is family_rule MULT", got and got[:2] == ("MULT", "family_rule"), got)
got = REC.recommend_common(data, "s", "RTV", None)
check("recommend_common: film-studies titles under BRDC vote FTVE as the family", got and got[:2] == ("FTVE", "family_rule"), got)
got = REC.recommend_common(data, "s", "DART", "Digital Arts", use_families=False)
check("recommend_common: a guarded row reads no family", not got or got[1] != "family_rule", got)

# (3) the fixtures, on the committed builds
titles = json.load(open(os.path.join(ROOT, "kb", "status", "local_subject_titles.json"), encoding="utf-8"))
col = {c: i for i, c in enumerate(titles["columns"])}
T = {(c["slug"], r[0]): r for c in titles["colleges"] for r in c["rows"]}


def common(slug, code):
    r = T.get((slug, code))
    return (r[col["common"]], r[col["common_source"]], r[col["common_confidence"]]) if r else None


for slug, code, title, ruled in (("el_camino", "DART", "Digital Arts", "MULT"), ("college_of_marin", "GDES", "Graphic Design", "GFCD")):
    want = NEWEST.common_row(slug, code, (ruled, "family_rule", 90))
    check("fixture: %s %s %s is %s (%s)" % (slug, code, title, want[0], want[1]), common(slug, code) == want, common(slug, code))
for slug, code, title, ruled in (("los_angeles_trade_technical", "VISCOM", "Visual Communications", "GFCD"),
                                 ("mt_san_antonio", "ARTG", "gallery", "ARTS"), ("american_river", "TAFILM", "film", "FTVE"),
                                 ("santiago_canyon", "CINE", "Cinema Studies", "FTVE")):
    want = NEWEST.common(slug, code, ruled)
    check("fixture: %s %s %s is %s" % (slug, code, title, want), common(slug, code)[0] == want, common(slug, code))
# November 30, 2026 (Sam, Part A section 3): FST stays unmapped, so neither the FIRE filing nor the film family places it.
# January 1, 2027 (Sam, 7:53 AM PT): "yes, file the subject changes", FST Film Studies to FTVE at both colleges. The page
# reads the save, and with the save set aside the rule still places nothing.
unsaved = SD.load(ROOT)
for slug in ("moreno_valley", "riverside_city"):
    want = NEWEST.common_row(slug, "FST", (None, None, None))
    check("fixture: %s FST Film Studies reads %s" % (slug, "%s, its newest save" % want[0] if want[0] else "no common subject"),
          common(slug, "FST") == want, common(slug, "FST"))
    for band in SD.BANDS:
        unsaved.college.pop((slug, "FST", band), None)
    r, by = unsaved.resolve(slug, "FST", "credit", row=row("Film Studies"))
    check("fixture: with no save, %s FST Film Studies stays unmapped (no FIRE, no FTVE)" % slug, r is None and by is None, (by, r))
check("fixture: CCSF HLTH is not whole-coded to VOCE", common("city_of_san_francisco", "HLTH")[0] != "VOCE"
      and common("city_of_san_francisco", "HLTH")[1] != "family_rule", common("city_of_san_francisco", "HLTH"))
check("fixture: Sequoias HLTH is not whole-coded", common("college_of_the_sequoias", "HLTH")[1] != "family_rule", common("college_of_the_sequoias", "HLTH"))
check("fixture: Victor Valley EMC is not whole-coded", common("victor_valley", "EMC")[1] != "family_rule", common("victor_valley", "EMC"))
# Since the daily sync of 2026-12-02 (be0fd9d2) Sam's college save (#4057) also files Allan Hancock ELDN as ESLN, and by
# (1) a college save outranks the family rule (S763, fixes main).
_eldn, want = common("allan_hancock", "ELDN"), NEWEST.common_row("allan_hancock", "ELDN", ("ESLN", "family_rule", 90),
                                                                 "nc:" + SLUGS["English as a Second Language (ESL)"])
check("fixture: a clear-cut ESLN fill (Allan Hancock ELDN) reads %s (%s)" % want[:2], _eldn == want, _eldn)
check("fixture: Glendale STV, multi-category, is not decided", common("glendale_community", "STV")[1] != "family_rule", common("glendale_community", "STV"))
check("fixture: Allan Hancock GRPH Graphics takes no family", common("allan_hancock", "GRPH")[1] != "family_rule")
check("fixture: Laney GRART Graphic Arts takes no family", common("laney", "GRART")[1] != "family_rule")
check("fixture: Cerritos AED stays Sam's", common("cerritos", "AED")[1] == "person", common("cerritos", "AED"))

recs = json.load(open(os.path.join(ROOT, "kb", "status", "local_subject_recommendations.json"), encoding="utf-8"))["rule_families"]
mc = {c: i for i, c in enumerate(recs["course_moves"]["columns"])}
moves = {r[mc["key"]]: r for r in recs["course_moves"]["rows"]}
fc = {c: i for i, c in enumerate(recs["courses_flags"]["columns"])}
flags = recs["courses_flags"]["rows"]
m = moves.get("CRS:city_of_san_francisco|HLTH|5000")
# Sam, 2026-12-02 (#4091): only CCSF HLTH 5000 CPR goes to HLSN, saved at course level. The family rule still
# names VOCE, and his save guards the row: a person's save wins, so the state reads "guarded", never "apply".
check("fixture: CRS:city_of_san_francisco|HLTH|5000 still targets VOCE by rule, and Sam's course-level save guards it",
      m and m[mc["target"]] == "VOCE" and m[mc["state"]] == "guarded", m)
check("fixture: the guarded row is the only one a person's save holds",
      [r[mc["key"]] for r in recs["course_moves"]["rows"] if r[mc["state"]] == "guarded"] == ["CRS:city_of_san_francisco|HLTH|5000"])
check("fixture: Sequoias HLTH 406 goes to VOCE at course level", (moves.get("CRS:college_of_the_sequoias|HLTH|406") or [None] * 11)[mc["state"]] == "apply")
check("fixture: Sequoias HLTH 405 is not moved", "CRS:college_of_the_sequoias|HLTH|405" not in moves)
check("fixture: Victor Valley EMC 047A is not moved", "CRS:victor_valley|EMC|047A" not in moves)
check("fixture: the LATTC VOC ED pair is keyed", all(k in moves for k in ("CRS:los_angeles_trade_technical|VOC ED|311CE",
                                                                         "CRS:los_angeles_trade_technical|VOC ED|317CE")))
check("fixture: no credit course is moved", all(r[mc["band"]] in ("N", "E") for r in moves.values()))
check("fixture: every move is the course level of a mixed parent or a named code",
      all(r[mc["parent"]] in ("mixed", "course_level_only") for r in moves.values()))
film_flags = {(r[fc["slug"]], r[fc["code"]], r[fc["number"]]) for r in flags if r[fc["family"]] == "film-studies-ftve"}


def common_course(college, number, title):
    """The common courses this class is a member of today, from the state course list the recommender reads."""
    got = set()
    for path in glob.glob(os.path.join(ROOT, "kb", "status", "statewide_code_courses", "*.json")):
        with open(path, encoding="utf-8") as f:
            for v in (json.load(f).get("codes") or {}).values():
                names = v.get("colleges") or []
                got |= {r[6] for r in v.get("rows") or [] if names[r[0]].startswith(college) and str(r[2]).strip() == number and r[3] == title}
    return got


# A film class is flagged while its common course is a broadcasting one. Once a ruled move takes the course to Film (Sam's 551
# course moves, 2027-01-01: BRDC M1036 became FTVE M1169) the flag has done its work and leaves, so each fixture reads the class's
# own common course and asks for the flag or for the move, never for neither.
for slug, college, code, number, title in (("mt_san_antonio", "Mt. San Antonio", "R-TV", "24", "American Film History"),
                                           ("college_of_the_canyons", "College of the Canyons", "CINEMA", "120", "Film Aesthetics")):
    on = common_course(college, number, title)
    codes = {str(m or "").split(" ")[0] for m in on}
    check("fixture: %s %s %s is flagged for Courses while its common course is BRDC, and never once it stands on FTVE" % (college, code, number),
          codes in ({"BRDC"}, {"FTVE"}) and ((slug, code, number) in film_flags) == (codes == {"BRDC"}), (on, sorted(film_flags)))
check("fixture: a film flag moves no course", not any(k.startswith("CRS:mt_san_antonio|R-TV|") for k in moves))
check("fixture: no Film as Literature course is flagged or moved", not any("film as literature" in str(r[fc["title"]]).lower() for r in flags)
      and not any("film as literature" in str(r[mc["title"]]).lower() for r in moves.values()))
rc = {c: i for i, c in enumerate(recs["rows"]["columns"])}
fam_rows = {(r[rc["slug"]], r[rc["code"]]): r for r in recs["rows"]["rows"]}
# The film family's hit on FST is listed with what holds it back: the save where the college has one, else the map.
want = "subject_decision" if NEWEST.save("moreno_valley", "FST") else "unmapped"
check("fixture: FST is listed as guarded by %s" % want, fam_rows[("moreno_valley", "FST")][rc["guard"]] == want,
      fam_rows[("moreno_valley", "FST")])
check("the source and score are Sam's", recs["source"] == "family_rule" and recs["score"] == 90 and recs["band"] == "90_plus")

failed = [r for r in results if not r[1]]
for name, ok, why in results:
    print(("ok   " if ok else "FAIL ") + name + ("" if ok else "  " + str(why)[:300]))
print("%d checks, %d failed" % (len(results), len(failed)))
sys.exit(1 if failed else 0)
