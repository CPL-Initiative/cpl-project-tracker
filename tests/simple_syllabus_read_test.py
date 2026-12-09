#!/usr/bin/env python3
"""kb/_simple_syllabus_read.py: one representative public syllabus per course, Cerritos and Fresno City (S785, #4409).

Rulings: Sam, 2026-12-08, 2:06 PM PT (Cerritos), 2:22 PM PT (one representative syllabus per course, SLOs and
objectives), ~2:29 PM PT (Fresno City). WHAT THIS GUARDS, on saved fixtures (tests/fixtures/simple_syllabus/, captured
by the reader's --fixtures run on the runner; no live call):
  (1) title parse: subject, number, section; "ART 6H 28363-X"; test, sandbox and ProDev titles dropped;
  (2) list paging starts at 0 and stops on the echo of page 0 past the end (Cerritos 3,988; Fresno 24,852 with one
      code listed twice and a total that moves); a distinct count off every total read fails;
  (3) term paging: Fresno's 52 terms over two pages, 2027SP on the second;
  (4) the Commons key: A&P 120 -> AP120, AED 22.06 -> AED2206, ENGL C1000 -> ENGLC1000;
  (5) one syllabus per course: newest term start, then lowest section, then lowest doc code; Demo Term ignored;
  (6) extraction: Cerritos <li> SLOs 6, 17, 7, 5, 4 and no objectives; Fresno inline numbered SLOs 2, 2, 3, 4, 4 and
      objectives 6, 4, 8, 33, 7 (objectives before or after the SLO heading);
  (7) row fields: confidence 80, flag source_simple_syllabus_public, named_by, both fingerprints, and the loader's
      rows_from posts every SLO and objective row of a filed fixture read and skips none;
  (8) an Active course with no public syllabus is in the gaps, never dropped;
  (9) Sam's saves: a saved course files no outcomes and the load skips it with its reason;
  (10) privacy: no editors in a filed read, no Instructor text, no email address in any fixture.
Run from repo root: python3 tests/simple_syllabus_read_test.py
"""
import glob
import json
import os
import re
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _course_outcomes_load as L  # noqa: E402
import _simple_syllabus_read as S  # noqa: E402

FIX = os.path.join(HERE, "fixtures", "simple_syllabus")
results = []


def check(name, ok, detail=""):
    results.append((name, bool(ok), detail))


def fixture(name):
    return json.load(open(os.path.join(FIX, name)))


class FakeReader:
    """Answers get_json from a dict of path -> payload."""

    def __init__(self, answers):
        self.answers = answers

    def get_json(self, path):
        if path in self.answers:
            return 200, self.answers[path]
        return 404, None


def list_path(page):
    return "/api2/doc-library-search?page=%d&page_size=%d" % (page, S.PAGE_SIZE)


def library(total, pages, repeat_at=None, totals=None):
    """A synthetic library of `total` distinct codes over `pages` full pages (the last short), page `pages` echoing
    page 0; repeat_at lists one code a second time on that page."""
    answers, n = {}, 0
    for p in range(pages):
        size = S.PAGE_SIZE if p < pages - 1 else total - S.PAGE_SIZE * (pages - 1)
        items = [{"code": "c%05d" % (n + i), "title": "ENGL %d %d" % (n + i, 10000 + n + i), "editors": ["X"],
                  "visibility": "general_public", "family_name": "syllabus", "term_id": "t1"} for i in range(size)]
        n += size
        if repeat_at == p:
            items[-1] = dict(items[0])
            n -= 1
        t = (totals or {}).get(p, total)
        answers[list_path(p)] = {"pagination": {"total": t, "returned": len(items), "page": p,
                                                "page_size": S.PAGE_SIZE}, "items": items}
    answers[list_path(pages)] = dict(answers[list_path(0)], pagination=dict(answers[list_path(0)]["pagination"]))
    return answers


# (1) title parse
p = S.parse_title("A&P 120 32859")
check("(1) A&P 120 32859", p == {"subject": "A&P", "number": "120", "section": "32859"}, p)
p = S.parse_title("ART 6H 28363-X")
check("(1) ART 6H 28363-X keeps subject and number", p and (p["subject"], p["number"]) == ("ART", "6H"), p)
check("(1) ACCTG 4A 31146", (S.parse_title("ACCTG 4A 31146") or {}).get("number") == "4A")
for t in ("ENGL 1A Sandbox 12345", "Test Course 1 12345", "ProDev 101 12345", "PRO DEV Workshop 2 22222"):
    check("(1) dropped: %s" % t, S.parse_title(t) is None)

# (2) list paging
items, meta = S.list_all(FakeReader(library(3988, 4)))
check("(2) Cerritos: 3,988 distinct over pages 0-3", len(items) == 3988 and meta["pages"] == 4, meta)
check("(2) the echo of page 0 stops the walk", "past the end" in (meta["stopped"] or "") or "returned 988" in
      (meta["stopped"] or ""), meta["stopped"])
check("(2) editors never kept", not any("editors" in it for it in items))
ans = library(24853, 25, repeat_at=3, totals={p: 24852 for p in range(9)})
items, meta = S.list_all(FakeReader(ans))
check("(2) Fresno: 24,852 distinct, one repeat, total moved", len(items) == 24852 and meta["repeats"] == 1 and
      meta["totals"] == [24852, 24853], meta)
bad = library(3988, 4)
bad[list_path(0)]["items"] = bad[list_path(0)]["items"][:-10]
bad[list_path(0)]["pagination"]["returned"] = S.PAGE_SIZE
try:
    S.list_all(FakeReader(bad))
    check("(2) a count off the total fails loudly", False)
except SystemExit as e:
    check("(2) a count off the total fails loudly", "LIST INCOMPLETE" in str(e), str(e))

# (3) term paging, on the saved term pages
ans = {"/api2/term?page=%d" % i: fixture(os.path.basename(f))
       for i, f in enumerate(sorted(glob.glob(os.path.join(FIX, "fresnocitycollege_terms_p*.json"))))}
terms = S.terms_all(FakeReader(ans))
names = [t["name"] for t in terms]
check("(3) Fresno: 52 terms over two pages", len(terms) == 52, len(terms))
check("(3) 2027SP comes from the second page", "2027SP" in names and
      "2027SP" in [t["name"] for t in fixture("fresnocitycollege_terms_p1.json")["items"]])
ans = {"/api2/term?page=%d" % i: fixture(os.path.basename(f))
       for i, f in enumerate(sorted(glob.glob(os.path.join(FIX, "cerritos_terms_p*.json"))))}
cterms = S.terms_all(FakeReader(ans))
check("(3) Cerritos: every term, Demo Term among them", any(t["name"] == "Demo Term" for t in cterms), len(cterms))

# (4) the Commons key
for printed, want in ((("A&P", "120"), "AP120"), (("AED", "22.06"), "AED2206"), (("ENGL", "C1000"), "ENGLC1000")):
    check("(4) %s %s -> %s" % (printed[0], printed[1], want), S.raw_of(*printed) == want, S.raw_of(*printed))

# (5) one syllabus per course
starts_terms = [{"entity_id": "f26", "name": "2026 Fall", "start_date": "2026-08-17"},
                {"entity_id": "s27", "name": "2027 Spring", "start_date": "2027-01-11"},
                {"entity_id": "demo", "name": "Demo Term", "start_date": "2030-01-01"}]
lib = [{"code": "zz1", "title": "MATH 114 30000", "term_id": "f26"},
       {"code": "yy2", "title": "MATH 114 31000", "term_id": "s27"},
       {"code": "aa3", "title": "MATH 114 30500", "term_id": "s27"},
       {"code": "bb4", "title": "MATH 114 20000", "term_id": "demo"},
       {"code": "cc5", "title": "HIST C1001 22222", "term_id": "s27"},
       {"code": "bb5", "title": "HIST C1001 22222", "term_id": "s27"}]
lib = [dict(x, visibility="general_public", family_name="syllabus") for x in lib]
ch = S.choose(lib, S.term_starts(starts_terms))
check("(5) newest term wins, then lowest section", ch["MATH114"]["code"] == "aa3", ch["MATH114"]["code"])
check("(5) Demo Term ignored", ch["MATH114"]["syllabi_for_course"] == 3, ch["MATH114"]["syllabi_for_course"])
check("(5) same section: lowest doc code", ch["HISTC1001"]["code"] == "bb5", ch["HISTC1001"]["code"])

# (6) extraction
want = {"cerritos_pnbwtwblq": (6, 0), "cerritos_hcue1dvgk": (17, 0), "cerritos_eqgr6drg4": (7, 0),
        "cerritos_dwqlv9kxj": (5, 0), "cerritos_p78vjobgw": (4, 0),
        "fresnocitycollege_dw8sxleqp": (2, 6), "fresnocitycollege_eeufyqitq": (2, 4),
        "fresnocitycollege_oucgtd6kk": (3, 8), "fresnocitycollege_scyr7eh4j": (4, 33),
        "fresnocitycollege_zbehj6u73": (4, 7)}
pages = {}
for name, (ns, no) in want.items():
    page = open(os.path.join(FIX, name + ".html")).read()
    pages[name] = page
    r = S.read_page(page)
    check("(6) %s: %d SLOs, %d objectives" % (name, ns, no), (len(r["outcomes"]), len(r["objectives"])) == (ns, no),
          (len(r["outcomes"]), len(r["objectives"])))
r = S.read_page(pages["cerritos_hcue1dvgk"])
check("(6) Cerritos letter prefixes kept as printed", r["outcomes"][0].startswith("A) "), r["outcomes"][0][:20])
r = S.read_page(pages["fresnocitycollege_dw8sxleqp"])
check("(6) a second part restarts at 1 and its label leaves the item before it",
      r["objectives"][5].startswith("1. ") and not r["objectives"][4].endswith("Part 2"), r["objectives"][4][-30:])
r = S.read_page(pages["fresnocitycollege_eeufyqitq"])
check("(6) the editor's stray ? is dropped", not any("?" in x for x in r["outcomes"] + r["objectives"]),
      r["objectives"])

# (6b) the shapes the S785 full read met
r = S.read_page("<h2>Student Learning Outcomes</h2><ul><li>A.</li><li>Describe signs of intoxication.</li>"
                "<li>B.</li><li>Recall liquor laws.</li></ul><h2>Next</h2>")
check("(6b) a marker-only <li> joins the item after it (CA 55)",
      r["outcomes"] == ["A. Describe signs of intoxication.", "B. Recall liquor laws."], r["outcomes"])
r = S.read_page("<h2>Course Objectives</h2><p>1.Given a classroom setting, describe X. 2. Given a setting, "
                "discuss Y.</p><h2>Next</h2>")
check("(6b) 1.Given with no space after the marker splits (AJ 246M)", len(r["objectives"]) == 2, r["objectives"])
r = S.read_page("<h2>Course Objectives</h2><p>Objectives: \u2022 Explain A. \u2022 Apply B. \u2022 Use C.</p><h2>N</h2>")
check("(6b) a bulleted paragraph splits on its bullets (ADN 230)", len(r["objectives"]) == 4, r["objectives"])
r = S.read_page("<h2>Course Objectives</h2><p>1. One. 2. Two.</p><h2>Other</h2><p>x</p>"
                "<h2>Course Objectives Continued</h2><p>3. Three.</p><h2>End</h2>")
check("(6b) a Continued section joins its list", len(r["objectives"]) == 3, r["objectives"])
r = S.read_page("<h2>Student Learning Outcomes</h2><p>Students will score 3.5 or better on 2 essays.</p><h2>N</h2>")
check("(6b) a decimal or a bare number is no marker", len(r["outcomes"]) == 1, r["outcomes"])

# (10b) privacy in the items themselves (the S785 full read's FM 19, RN 35B and ADN 220)
r = S.read_page("<h2>Course Objectives</h2><p>1. Develop a planned program of work experience.<br>"
                "Title: Work Experience - ( FM - 19 )<br>Section #: 63401 - Units: 8.00<br>Instructor: Pat Doe<br>"
                "Term: 2023SP<br>Room: BE 133</p><h2>N</h2>")
check("(10b) a schedule block under objectives files nothing after it",
      r["objectives"] == ["1. Develop a planned program of work experience."] and r["privacy_cut"] >= 1, r)
r = S.read_page("<h2>Course Objectives</h2><p>1. Describe resources. Teacher: 2. Discuss risk. Teacher:</p><h2>N</h2>")
check("(10b) a trailing Teacher: label is cut", r["objectives"] == ["1. Describe resources.", "2. Discuss risk."],
      r["objectives"])
r = S.read_page("<h2>Student Learning Outcomes</h2><ul><li>Apply safety protocols.</li><li>The student will email "
                "Ms. Doe at pdoe@example.edu to reschedule.</li></ul><h2>N</h2>")
check("(10b) an item with an email or a titled name is dropped", r["outcomes"] == ["Apply safety protocols."],
      r["outcomes"])
try:
    S.person_free([{"code_printed": "X 1", "outcomes": ["Instructor: Pat Doe"], "objectives": []}])
    check("(10b) the filer stops on a person's label", False)
except SystemExit as e:
    check("(10b) the filer stops on a person's label", "PRIVACY STOP" in str(e))
r = S.read_page("<h2>Student Learning Outcomes</h2><p>1. Measured by instructor evaluation. 2. Plan a term "
                "project.</p><h2>N</h2>")
check("(10b) an outcome that only mentions an instructor or a term is kept", len(r["outcomes"]) == 2, r["outcomes"])

# (7)-(9): a filed read over fixture pages, and the loader's own rows_from on it
cer_lib = [{"code": "pnbwtwblq", "title": "ENGL C1000 30138", "sub_title": "Academic Reading and Writing",
            "term_name": "2026 Fall", "term_id": "f26"},
           {"code": "hcue1dvgk", "title": "A&P 120 32859", "sub_title": "Human Anatomy and Physiology",
            "term_name": "2026 Fall", "term_id": "f26"},
           {"code": "dwqlv9kxj", "title": "MATH 114 30000", "sub_title": "Intermediate Algebra",
            "term_name": "2026 Fall", "term_id": "f26"},
           {"code": "p78vjobgw", "title": "HIST C1001 22222", "sub_title": "US History",
            "term_name": "2026 Fall", "term_id": "f26"}]
cer_lib = [dict(x, visibility="general_public", family_name="syllabus") for x in cer_lib]
html = {"pnbwtwblq": pages["cerritos_pnbwtwblq"], "hcue1dvgk": pages["cerritos_hcue1dvgk"],
        "dwqlv9kxj": pages["cerritos_dwqlv9kxj"], "p78vjobgw": pages["cerritos_p78vjobgw"]}
record_raw = {"ENGLC1000": "ENGL C1000", "AP120": "A&P 120", "MATH114": "MATH 114", "BIOL105": "BIOL 105"}
rows, gaps, _ = S.build("cerritos", cer_lib, starts_terms, html, {k: 200 for k in html}, saved={"HISTC1001"},
                        record_raw=record_raw, college="Cerritos College")
by = {r["code_printed"]: r for r in rows}
check("(7) every row at confidence 80 with the flag", all(r["confidence"] == 80 and S.FLAG in r["flags"]
                                                          for r in rows))
check("(7) a record course is named_by cerritos", by["A&P 120"]["named_by"] == ["cerritos"] and
      by["A&P 120"]["code"] == "A&P 120", by["A&P 120"].get("named_by"))
check("(7) fingerprints match", all(r["fingerprint"] == L.fingerprint(r["outcomes"]) for r in rows if r["outcomes"]))
check("(8) BIOL 105 (Active, no public syllabus) is a gap", gaps == ["BIOL 105"], gaps)
check("(9) HIST C1001 saved: no outcomes, kept note", by["HIST C1001"]["outcomes"] == [] and
      by["HIST C1001"]["note"] == "kept: Sam's save", by["HIST C1001"].get("note"))

fre_lib = [{"code": "dw8sxleqp", "title": "ENGL C1001 34004", "sub_title": "Critical Thinking and Writing",
            "term_name": "2026FA", "term_id": "f26"},
           {"code": "scyr7eh4j", "title": "HIST 2 27028", "sub_title": "History of the United States",
            "term_name": "2026FA", "term_id": "f26"}]
fre_lib = [dict(x, visibility="general_public", family_name="syllabus") for x in fre_lib]
fhtml = {"dw8sxleqp": pages["fresnocitycollege_dw8sxleqp"], "scyr7eh4j": pages["fresnocitycollege_scyr7eh4j"]}
frows, fgaps, _ = S.build("fresnocitycollege", fre_lib, starts_terms, fhtml, {k: 200 for k in fhtml}, saved=set(),
                          record_raw={"ENGLC1001": "ENGL C1001"}, college="Fresno City College")
fby = {r["code_printed"]: r for r in frows}
check("(7) Fresno objectives fingerprint matches", fby["HIST 2"]["objectives_fingerprint"] ==
      L.fingerprint(fby["HIST 2"]["objectives"]))
check("(7) a course no record names files with its college, not named_by", fby["HIST 2"]["named_by"] == [] and
      fby["HIST 2"].get("college_from_file") is True, fby["HIST 2"].get("named_by"))

with tempfile.TemporaryDirectory() as tmp:
    paths = S.file_read("48181794604", rows, S.head_of("48181794604", "cerritos", {"pages": 1}, 3, gaps, 4), tmp)
    fpaths = S.file_read("48181794604", frows, S.head_of("48181794604", "fresnocitycollege", {"pages": 1}, 3,
                                                         fgaps, 1), os.path.join(tmp, "f"))
    real_college_of = L.college_of
    L.college_of = lambda slug: {"cerritos": "Cerritos College", "fresno_city": "Fresno City College"}[slug]
    try:
        loaded, skipped = L.rows_from(paths, host="cerritos_simplesyllabus")
        floaded, fskipped = L.rows_from(fpaths, host="fresnocitycollege_simplesyllabus")
    finally:
        L.college_of = real_college_of
    filed = json.load(open(paths[0]))
    want_slo = sum(1 for r in rows if r["outcomes"])
    check("(7) the loader posts every Cerritos SLO row", sum(1 for x in loaded if x["kind"] == "slo") == want_slo,
          (len(loaded), want_slo))
    check("(7) loaded rows carry confidence 80 and the flag", all(x.get("confidence") == 80 and S.FLAG in x["flags"]
                                                                  for x in loaded + floaded))
    check("(7) read_run is numeric", all(re.fullmatch(r"\d{6,}", x["read_run"]) for x in loaded))
    check("(9) the saved course is skipped with its reason", [s["course_code"] for s in skipped] == ["HIST C1001"] and
          "saves win" in skipped[0]["why"], skipped)
    check("(7) Fresno: SLO and objective rows, none skipped",
          sorted((x["course_code"], x["kind"]) for x in floaded) == [("ENGL C1001", "objective"), ("ENGL C1001", "slo"),
                                                                     ("HIST 2", "objective"), ("HIST 2", "slo")]
          and not fskipped, (floaded and [(x["course_code"], x["kind"]) for x in floaded], fskipped))
    hist = [x for x in floaded if x["course_code"] == "HIST 2"]
    check("(7) a course no record names loads flagged not_in_program_records",
          all(L.NOT_IN_RECORDS in x["flags"] for x in hist), [x["flags"] for x in hist])
    text = json.dumps(filed)
    check("(10) no editors in the filed read", '"editors"' not in text)
    check("(10) filed rows carry only KEPT fields", all(set(r) <= set(S.KEPT) for r in filed["rows"]))

alltext = "".join(open(f).read() for f in glob.glob(os.path.join(FIX, "*")))
check("(10) no email address in any fixture", not S.EMAIL.search(alltext))
check("(10) no Instructor text kept beyond the placeholder",
      all(open(f).read().count("<h2>Instructor</h2><p>[removed]</p>") == 1
          for f in glob.glob(os.path.join(FIX, "*.html"))))
check("(10) no editors in any list fixture", '"editors"' not in alltext)

# (11) no hold goes quiet (Sam, Dec 2; COBIx on #4418): Citrus's SLO hold has a dated recheck and a hunt seed
queue = json.load(open(os.path.join(ROOT, "kb", "course_outcomes", "queue.json")))["colleges"]["citrus"]
seeds = json.load(open(os.path.join(ROOT, "kb", "reference", "area_hunt_seeds.json")))["rows"]
seed = [x for x in seeds if x.get("key") == "hunt-courses-citrus-slos-wait-courseleaf-api"]
check("(11) the Citrus queue row names a recheck date and its hunt row",
      re.search(r"Recheck \d{4}-\d{2}-\d{2}", queue["why"]) and "hunt-courses-citrus-slos-wait-courseleaf-api" in
      queue["why"], queue["why"])
check("(11) the Citrus hunt seed has an owner, a recheck and a leave rule",
      len(seed) == 1 and seed[0].get("recheck_on") and seed[0].get("owner") and seed[0].get("leaves_when"), seed)

# (12) source_kind is one course_outcomes admits (its check: course_outline, catalog, other); "syllabus" stopped the
# first Cerritos load with HTTP 400 (S785, run 48207283889)
ALLOWED_KINDS = {"course_outline", "catalog", "other"}
filed = sorted(glob.glob(os.path.join(ROOT, "kb", "course_outcomes", "*_simplesyllabus", "read_*.json")))
bad = [(os.path.basename(f), k) for f in filed for d in [json.load(open(f))]
       for k in {d.get("source_kind")} | {r.get("source_kind") for r in d.get("rows", [])} if k not in ALLOWED_KINDS]
check("(12) the reader's source_kind is one the table admits", S.SOURCE_KIND in ALLOWED_KINDS, S.SOURCE_KIND)
check("(12) every filed Simple Syllabus read carries an admitted source_kind", filed and not bad, bad[:3])

fails = [r for r in results if not r[1]]
for name, ok, detail in results:
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  -> %s" % (detail,)))
print("%d/%d checks passed" % (len(results) - len(fails), len(results)))
sys.exit(1 if fails else 0)
