#!/usr/bin/env python3
"""Guards for kb/_mid_outcomes_compare.py, the MID re-clustering Step 1 comparison (#2962, S642).

The standing rules it must hold on a small fixture, each a way the comparison could go wrong quietly:
  1. A same-college suite whose courses teach different things splits (AGAB M1002's shape, Sam 2026-11-11).
  2. Identical outcomes at two colleges confirm.
  3. A member with no text is never the reason for a split (Sam, 2026-11-09: a missing SLO never counts against a
     course); it joins no group.
  4. A TOP difference alone never splits (CLAUDE.md Rule 7: TOP is a last-in-line corroborator).
  5. A units difference never splits (Sam, 2026-09-27).
  6. Outcomes alone never make a split above limited (Sam, 2026-11-09: an SLO never overrides on its own).
  7. Two levels of one sequence are never proposed as a merge.
  8. The levels are Sam's three match levels (Sheet 181, 2026-11-11).
  9. The live read: the anon key only, the exact count, and zero rows stop the run (COBIx on #3165).
 10. One district is one voice, for confirmations, splits and merges (COBIx on #2962, comment 6829696579).
 11. A level word and a numeral are both read; a lecture never merges with its laboratory.
 12. Exhibit reach counts credit by exam titled from the M-ID, never a certification (COBIx on #3111, 6827702046).
 13. The structural subject check reads subject codes, never TOP (CLAUDE.md Rule 7).

Run from repo root: python3 tests/mid_outcomes_compare_test.py
"""
import importlib.util
import os
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("mid_outcomes_compare", os.path.join(REPO, "kb", "_mid_outcomes_compare.py"))
moc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(moc)

results = []


def check(name, cond):
    results.append((name, bool(cond)))


A, B, C = "Fixture College A", "Fixture College B", "Fixture College C"

INTRO = ["Explain the mission of the agricultural ambassador program and the duties of an ambassador officer.",
         "Plan a schedule of ambassador meetings, officer elections and campus service hours for the semester."]
PR = ["Write press releases and social media posts announcing agricultural events to newspapers and radio stations.",
      "Produce a newsletter with photographs, interviews and feature stories about livestock judging teams."]
RECRUIT = ["Conduct campus tours for prospective high school students and their parents visiting the farm laboratory.",
           "Deliver a recruitment presentation at a high school career fair describing transfer pathways and majors."]
CELL = ["Describe cell membrane transport, mitochondria respiration and photosynthesis chloroplast reactions in eukaryotes.",
        "Interpret Mendelian genetics crosses, meiosis chromosome segregation and DNA replication enzymes."]
GENE = ["Interpret Mendelian genetics crosses, pedigree charts and Punnett squares for dominant recessive alleles.",
        "Model meiosis chromosome segregation, crossing over and nondisjunction in gamete formation."]
MOLE = ["Diagram DNA replication forks, helicase, polymerase and ligase enzymes on leading and lagging strands.",
        "Compare transcription promoters, messenger RNA splicing and ribosome translation of codons into proteins."]
ORGN = ["Locate organelles with a compound microscope: nucleus, ribosomes, golgi apparatus, lysosomes and vacuoles.",
        "Stain prepared slides of onion epidermis and cheek epithelium cells and measure cell diameter in micrometers."]
SEQ = ["Classify kingdoms of life, protists, fungi, plants and animals by phylogenetic trees and cladograms.",
       "Dissect a frog and a fetal pig to trace digestive, circulatory and respiratory organ systems."]
ECON = ["Calculate gross domestic product, inflation indexes and unemployment rates from national income accounts.",
        "Explain monetary policy, federal reserve interest rates and fiscal deficits in aggregate demand models."]

D_INTRO = ("An orientation to the ambassador program: officer duties, meeting procedures, campus service hours, "
           "dress code, the ambassador handbook and the program's history at the college farm.")
D_PR = ("Public relations writing for agriculture: press releases, newsletters, photography, radio interviews, social "
        "media calendars and feature stories about the livestock and crops teams.")
D_RECRUIT = ("Student recruitment: campus tours, high school visits, career fair booths, transfer pathway talks and "
             "follow-up letters to prospective students and their parents.")
D_CELL = ("Cellular biology for majors: membranes, organelles, respiration, photosynthesis, genetics, meiosis, DNA "
          "replication and laboratory microscopy with prepared slides and experiments.")


def row(college, code, title, lines, url):
    return {"college": college, "course_code": code, "course_title": title, "kind": "slo", "outcomes": lines,
            "source_url": url}


def mem(college, code, title, units=3, top="0101.00", desc=""):
    return {"college": college, "code": code, "title": title, "units": units, "top": top, "desc": desc}


ROWS = [
    row(A, "AG 31A", "Ambassadors - Introduction", INTRO, "u1"),
    row(A, "AG 31B", "Ambassadors - Public Relations", PR, "u2"),
    row(A, "AG 31C", "Ambassadors - Recruitment", RECRUIT, "u3"),
    row(A, "BIO 1", "General Biology", CELL, "u4"),
    row(B, "BIOL 101", "General Biology", CELL, "u5"),
    row(A, "BIO 2", "Cell Biology", GENE, "u6"),
    row(B, "BIOL 102", "Cell Biology", GENE, "u7"),
    row(A, "BIO 3", "Molecular Biology", MOLE, "u8"),
    row(B, "BIOL 103", "Molecular Biology", MOLE, "u9"),
    row(A, "BIO 4", "Biology of Cells", ORGN, "u10"),
    row(B, "BIOL 104", "Biology of Cells", ORGN, "u11"),
    row(A, "ECO 1", "Principles of Biology", ECON, "u12"),
    row(B, "BIOL 105", "Principles of Biology", SEQ[:1] + ORGN[:1], "u13"),
    row(A, "BIO 10", "Biology I", SEQ, "u14"),
    row(B, "BIOL 11", "Biology II", SEQ, "u15"),
]

MEMBERS = {
    "AGAB M9001": [mem(A, "AG 31A", "Ambassadors - Introduction", desc=D_INTRO),
                   mem(A, "AG 31B", "Ambassadors - Public Relations", desc=D_PR),
                   mem(A, "AG 31C", "Ambassadors - Recruitment", desc=D_RECRUIT)],
    "BIOL M9002": [mem(A, "BIO 1", "General Biology", desc=D_CELL), mem(B, "BIOL 101", "General Biology", desc=D_CELL)],
    # The third member prints nothing and names something else: it must not be split out.
    "BIOL M9003": [mem(A, "BIO 2", "Cell Biology", desc=D_CELL), mem(B, "BIOL 102", "Cell Biology", desc=D_CELL),
                   mem(C, "ZOO 9", "Marine Mammal Field Studies", desc=D_PR)],
    # Different TOP codes, same outcomes.
    "BIOL M9004": [mem(A, "BIO 3", "Molecular Biology", top="0401.00", desc=D_CELL),
                   mem(B, "BIOL 103", "Molecular Biology", top="1201.00", desc=D_CELL)],
    # Units 1 and 5, same outcomes.
    "BIOL M9005": [mem(A, "BIO 4", "Biology of Cells", units=1, desc=D_CELL),
                   mem(B, "BIOL 104", "Biology of Cells", units=5, desc=D_CELL)],
    # Same title and description at two colleges, different outcomes: outcomes alone disagree.
    "BIOL M9006": [mem(A, "ECO 1", "Principles of Biology", desc=D_CELL),
                   mem(B, "BIOL 105", "Principles of Biology", desc=D_CELL)],
    # Two levels of one sequence in two M-IDs, same outcomes: never a merge.
    "BIOL M9007": [mem(A, "BIO 10", "Biology I", desc=D_CELL)],
    "BIOL M9008": [mem(B, "BIOL 11", "Biology II", desc=D_CELL)],
}

state = moc.run(ROWS, MEMBERS, {}, {}, "fixture", "2026-11-12")
R = state["results"]

# 1. The suite splits: the college files three codes, and descriptions and titles agree they differ. Every group is
# one college, so one voice (COBIx, 6829696579): partial, never strong (the district guard, check 10).
s = R["AGAB M9001"]
check("1 a same-college suite with distinct outcomes splits", s["cls"] == "Split")
check("1 into three groups, one per course", len(s.get("groups") or []) == 3)
check("1 at partial: descriptions and titles disagree too, but no group holds two districts' outlines",
      s["level"] == "partial")
check("1 each group proposes its course's own title",
      sorted(g["title"] for g in s["groups"]) == ["Ambassadors - Introduction", "Ambassadors - Public Relations",
                                                   "Ambassadors - Recruitment"])

# 2. Identical outcomes at two colleges confirm.
c = R["BIOL M9002"]
check("2 identical outcomes across colleges confirm", c["cls"] == "Confirmed")
check("2 at strong", c["level"] == "strong")

# 3. A member with no text is never the reason for a split.
n = R["BIOL M9003"]
check("3 a member with no text does not split the M-ID", n["cls"] == "Confirmed")
check("3 it is counted as having no text", n["members"] == 3 and n["with_text"] == 2)
check("3 it joins no group", "groups" not in n)
thin = moc.compare_mid("X M1", [mem(A, "BIO 2", "Cell Biology", desc=D_CELL), mem(C, "ZOO 9", "Marine Mammals")],
                       state["courses"], state["out_space"], state["desc_space"])
check("3 one member with text and one without is Not enough text", thin["cls"] == "Not enough text")

# 4. A TOP difference alone never splits.
t = R["BIOL M9004"]
check("4 different TOP codes, same outcomes: confirmed", t["cls"] == "Confirmed")
check("4 both TOP codes are shown", t["tops"] == ["0401.00", "1201.00"])

# 5. A units difference never splits.
u = R["BIOL M9005"]
check("5 units 1 and 5, same outcomes: confirmed", u["cls"] == "Confirmed")
check("5 the unit range is shown", u["units"] == [1.0, 5.0])

# 6. Outcomes alone never split above limited.
o = R["BIOL M9006"]
check("6 outcomes disagree with the same title and description", o["cls"] == "Split")
check("6 so the split is limited, a flag for a person", o["level"] == "limited")

# 7. Two levels of one sequence are never a merge.
check("7 Biology I and Biology II are not a merge candidate",
      ("BIOL M9007", "BIOL M9008") not in state["merges"])
check("7 the level reader sees I and II", moc.levels_differ("Biology I", "Biology II")
      and not moc.levels_differ("General Biology", "General Biology Honors"))

# 8. Sam's three levels, and every result uses one of them or none.
check("8 the levels are strong, partial and limited", moc.LEVELS == ("strong", "partial", "limited"))
check("8 every result's level is one of them", all(r["level"] in moc.LEVELS + (None,) for r in R.values()))

# The stored M-ID resolves through the alias chain module (imported, never copied).
check("the named M-ID resolves through kb/alias_chain.py", state["named"].get("AGAB M1002") == "AGAB M1002")
check("the script declares no alias chain of its own",
      "ALIAS_MAPS = [" not in open(os.path.join(REPO, "kb", "_mid_outcomes_compare.py")).read())

# 9. The live read (COBIx on #3165): the anon key only, no fallback, and a read checked against the exact count.
def raises(fn):
    try:
        fn()
    except SystemExit:
        return True
    return False


def after_id(rows, after, page):
    """The next page in id order: what PostgREST answers to id=gt.<after>&order=id.asc&limit=<page>."""
    return [r for r in rows if r["id"] > after][:page]


def pager(rows, total):
    """The live read's two calls as one argument dict: keyset pages, and the exact count asked once."""
    def get(endpoint, key, after, page):
        return after_id(rows, after, page)
    return {"get_page": get, "get_count": lambda endpoint, key, after=None, page=None: total}


# The ids have gaps, as the live table's do (137,960 rows under a highest id of 150,642 on 2026-12-18): a pager that
# counted rows instead of following the last id would skip or repeat rows here.
live_rows = [{"id": 3 * i + 7, "college": A, "course_code": "BIO %d" % i, "kind": "slo", "outcomes": ["x"],
              "read_run": "1"} for i in range(2500)]
check("9 a live read with no anon key stops the run",
      raises(lambda: moc.outcome_rows_live(**pager(live_rows, 2500), env={})))
check("9 the service key is not accepted in its place",
      raises(lambda: moc.outcome_rows_live(**pager(live_rows, 2500), env={"SUPABASE_SERVICE_KEY": "s"})))
check("9 a read short of the exact count stops the run",
      raises(lambda: moc.outcome_rows_live(**pager(live_rows[:2000], 2500), env={"SUPABASE_ANON_KEY": "a"})))
check("9 a read with no exact count stops the run",
      raises(lambda: moc.outcome_rows_live(**pager(live_rows, None), env={"SUPABASE_ANON_KEY": "a"})))
check("9 a whole read across three pages returns every row",
      len(moc.outcome_rows_live(**pager(live_rows, 2500), env={"SUPABASE_ANON_KEY": "a"})) == 2500)
check("9 a live read that returns zero rows stops the run (an empty count matches an empty read)",
      raises(lambda: moc.outcome_rows_live(**pager([], 0), env={"SUPABASE_ANON_KEY": "a"})))
import urllib.error  # noqa: E402


def flaky(rows, total, fails, code=500):
    """A pager whose second page raises HTTP <code> the first <fails> times it is asked."""
    seen = {"n": 0}

    def get(endpoint, key, after, page):
        if after == rows[999]["id"] and seen["n"] < fails:
            seen["n"] += 1
            raise urllib.error.HTTPError(endpoint, code, "boom", {}, None)
        return after_id(rows, after, page)
    return {"get_page": get, "get_count": lambda endpoint, key, after=None, page=None: total}


def raises_http(fn):
    try:
        fn()
    except urllib.error.HTTPError:
        return True
    return False


waits = []
check("9 a page that fails once with a 500 is retried and the read is whole (COBIx on #4069)",
      len(moc.outcome_rows_live(**flaky(live_rows, 2500, 1), env={"SUPABASE_ANON_KEY": "a"},
                                sleep=waits.append)) == 2500 and waits == [5])
check("9 a page that keeps failing stops the run after three retries",
      raises_http(lambda: moc.outcome_rows_live(**flaky(live_rows, 2500, 9), env={"SUPABASE_ANON_KEY": "a"},
                                           sleep=lambda s: None)))
def flaky_timeout(rows, total):
    seen = {"n": 0}

    def get(endpoint, key, after, page):
        if after == 0 and not seen["n"]:
            seen["n"] += 1
            raise TimeoutError("read timed out")
        return after_id(rows, after, page)
    return {"get_page": get, "get_count": lambda endpoint, key, after=None, page=None: total}


waits = []
check("9 a page that times out once is retried and the read is whole",
      len(moc.outcome_rows_live(**flaky_timeout(live_rows, 2500), env={"SUPABASE_ANON_KEY": "a"},
                                sleep=waits.append)) == 2500 and waits == [5])
# #4734: the read pages by id and asks the count once. The old pager sent Range and Prefer: count=exact on every page,
# so each page paid a full count and an offset scan; at offset 97,000 that ran 6.6 seconds against anon's 3.
asked = {"urls": [], "counts": 0}


def recording_page(endpoint, key, after, page):
    asked["urls"].append("%s&id=gt.%d&limit=%d" % (endpoint, after, page))
    return after_id(live_rows, after, page)


def recording_count(endpoint, key, after=None, page=None):
    asked["counts"] += 1
    return 2500


got_live = moc.outcome_rows_live(get_page=recording_page, get_count=recording_count, env={"SUPABASE_ANON_KEY": "a"})
check("9 the read follows the last id of each page and asks for no offset (#4734)",
      [u.split("&id=gt.")[1] for u in asked["urls"]] == ["0&limit=1000", "%d&limit=1000" % live_rows[999]["id"],
                                                          "%d&limit=1000" % live_rows[1999]["id"]]
      and all("order=id.asc" in u and "offset" not in u for u in asked["urls"]))
check("9 the exact count is asked once, after the last page (#4734)", asked["counts"] == 1 and len(got_live) == 2500)
check("9 a count that keeps failing stops the run",
      raises_http(lambda: moc.outcome_rows_live(
          get_page=recording_page, env={"SUPABASE_ANON_KEY": "a"}, sleep=lambda s: None,
          get_count=lambda e, k, after=None, page=None: (_ for _ in ()).throw(
              urllib.error.HTTPError(e, 500, "boom", {}, None)))))
moc_src = open(os.path.join(REPO, "kb", "_mid_outcomes_compare.py")).read()
live_src = moc_src[moc_src.index("def _get_page("):moc_src.index("def _get_count(")]
check("9 the page request itself carries no count and no Range (#4734)",
      "count=exact" not in live_src.split('"""')[2] and "Range" not in live_src.split('"""')[2])
waits = []
check("9 a 4xx is not retried",
      raises_http(lambda: moc.outcome_rows_live(**flaky(live_rows, 2500, 1, code=401), env={"SUPABASE_ANON_KEY": "a"},
                                           sleep=waits.append)) and waits == [])
wf = open(os.path.join(REPO, ".github", "workflows", "mid-outcomes-compare.yml")).read()
check("9 the workflow names no service key", "SERVICE" not in wf and "secrets." not in wf)
check("9 the workflow runs the live source with no fallback branch",
      "--source live" in wf and "else" not in wf)

# 10. One district is one voice (COBIx on #2962, 6829696579): a pair of colleges inside one district never makes a
# confirmation, a split or a merge above what one college alone could. A and B are put in one district here.
ONE = {moc.norm_college(A): "Fixture District", moc.norm_college(B): "Fixture District"}
TWO = {moc.norm_college(A): "Fixture District A", moc.norm_college(B): "Fixture District B"}
DM = {
    # BIO 1 (A) and BIOL 101 (B) teach alike; AG 31A (A) is another course from the same college.
    "BIOL M9010": [mem(A, "BIO 1", "General Biology", desc=D_CELL), mem(B, "BIOL 101", "General Biology", desc=D_CELL),
                   mem(A, "AG 31A", "Ambassadors - Introduction", desc=D_INTRO)],
    # The same course at two colleges, minted as two M-IDs: a merge candidate.
    "CELL M9011": [mem(A, "BIO 3", "Molecular Biology", desc=D_CELL)],
    "CELL M9012": [mem(B, "BIOL 103", "Molecular Biology", desc=D_CELL)],
    "BIOL M9002": MEMBERS["BIOL M9002"],
}
one = moc.run(ROWS, DM, {}, {}, "fixture", "2026-11-12", districts=ONE)
two = moc.run(ROWS, DM, {}, {}, "fixture", "2026-11-12", districts=TWO)
check("10 two colleges of two districts confirm at strong", two["results"]["BIOL M9002"]["level"] == "strong")
check("10 the same two colleges inside one district confirm at limited, one voice",
      one["results"]["BIOL M9002"]["level"] == "limited")
check("10 a split whose group holds two districts' outlines is strong",
      two["results"]["BIOL M9010"]["cls"] == "Split" and two["results"]["BIOL M9010"]["level"] == "strong")
check("10 the same split with every group inside one district is partial (ITIS 140's shape)",
      one["results"]["BIOL M9010"]["cls"] == "Split" and one["results"]["BIOL M9010"]["level"] == "partial")
check("10 a merge across two districts is above limited",
      (two["merges"].get(("CELL M9011", "CELL M9012")) or {}).get("level") in ("strong", "partial"))
check("10 the same merge inside one district is limited (BIOL M1094/M1095's shape)",
      (one["merges"].get(("CELL M9011", "CELL M9012")) or {}).get("level") == "limited")
check("10 a college the crosswalk does not name is its own voice",
      moc.voice_of({})("Nowhere College") != moc.voice_of({})("Elsewhere College"))
dist, cw = moc.load_districts()
check("10 the districts come from the committed identity crosswalk, and RCCD's colleges share one",
      cw and "college_identity" in cw and len({dist.get(moc.norm_college(c)) for c in
                                               ("Norco College", "Riverside City College", "Moreno Valley College")}) == 1
      and dist.get(moc.norm_college("Norco College")) != dist.get(moc.norm_college("Shasta College")))

# 11. Levels: the level word and the numeral are both read; a lecture never merges with its laboratory.
check("11 Elementary Spanish II and Spanish: Beginning I are two levels",
      moc.levels_differ("Elementary Spanish II", "Spanish: Beginning I"))
check("11 a lecture and its laboratory never merge",
      moc.levels_differ("Biological Anthropology", "Biological Anthropology Laboratory"))

# 12. Exhibit reach: credit by exam titled from the M-ID counts; a certification and an exam under another title do
# not (COBIx on #3111, 6827702046; Sam, 2026-11-12, a certification keeps its official name).
AL = {"BIOL M9002": {"cbe": [["General Biology", "A college", 2], ["Plant Propagation", "A college", 1]],
                     "cert": [["Lab Safety Certificate", "An issuer", 3]], "other": 0}}
rr = moc.run(ROWS, DM, {}, {}, "fixture", "2026-11-12", aligned=AL, districts=TWO)["results"]["BIOL M9002"]
check("12 credit by exam titled from the M-ID is its reach", [x[0] for x in rr["cbe"]] == ["General Biology"])
check("12 credit by exam under another title reaches it but is not counted",
      [x[0] for x in rr["cbe_other"]] == ["Plant Propagation"])
check("12 a certification is shown and kept apart", [x[0] for x in rr["cert"]] == ["Lab Safety Certificate"])
src = open(os.path.join(REPO, "kb", "_mid_outcomes_compare.py")).read()
check("12 the aligned keys pass through kb/alias_chain.py", "alias_chain.pending_maps" in src
      and "alias_chain.resolve_id(key" in src)

# 13. The structural check reads subject codes, never TOP, and needs no outcome text.
SM = {"MATH": "Mathematics", "CHEM": "Chemistry", "ALH": "Health Care Ancillaries"}
SMEM = {"MATH 1": [mem(A, "MATH 13", "Finite Mathematics", top="1701.00"), mem(B, "MATH 12", "Finite Mathematics"),
                   mem(C, "MATH 130", "Finite Mathematics"), mem(C, "CHEM 5", "Quantitative Analysis", top="1701.00"),
                   mem(B, "ALH 9", "Finite Mathematics")]}
so = moc.subject_outliers(SMEM, SM, {"MATH 1": {"title": "Finite Mathematics"}})
check("13 a member from another subject is flagged", [o[1] for o in so["MATH 1"]["outliers"]] == ["CHEM 5"])
check("13 a member whose title agrees with the M-ID's is a prefix, not flagged",
      "ALH 9" not in [o[1] for o in so["MATH 1"]["outliers"]])
check("13 the check never reads TOP", "top" not in moc.subject_outliers.__code__.co_names
      and '"top"' not in __import__("inspect").getsource(moc.subject_outliers))

# 14. De Anza's committed read keeps eLumen's printed codes; the live table moved them to the records' codes by the
# s781n rekey plan, so the committed outlines must pair under the records' codes too.
import json as _json
import tempfile as _tempfile
_root = _tempfile.mkdtemp(prefix="moc_deanza_")
os.makedirs(os.path.join(_root, "kb", "course_outcomes", "elumen_deanza"))
_json.dump({"plan": [{"old_code": "ACCT D067.", "new_code": "ACCT 67"}, {"old_code": "ARTS D001C", "new_code": "ARTS 1C"}]},
           open(os.path.join(_root, "kb", "course_outcomes", "elumen_deanza", "code_rekey_plan_s781n.json"), "w"))
_rows = [{"college": "De Anza College", "course_code": "ACCT D067.", "kind": "slo"},
         {"college": "De Anza College", "course_code": "ARTS D001C", "kind": "slo"},
         {"college": "De Anza College", "course_code": "ZZZZ D999", "kind": "slo"}]
_got = moc.de_anza_rekeyed(_rows, _root)
check("14 a committed De Anza outline takes the records' code from the s781n plan",
      [r["course_code"] for r in _got] == ["ACCT 67", "ARTS 1C", "ZZZZ D999"])
check("14 a code the plan does not move stays as filed, and the input rows are not changed",
      _got[2]["course_code"] == "ZZZZ D999" and _rows[0]["course_code"] == "ACCT D067.")
check("14 without the plan the rows are left as they are",
      moc.de_anza_rekeyed(_rows, _tempfile.mkdtemp(prefix="moc_noplan_")) == _rows)
check("14 the committed reads are rekeyed for De Anza only",
      'if host == "elumen_deanza":' in src and "got = de_anza_rekeyed(got, root)" in src)


failed = [name for name, ok in results if not ok]
for name, ok in results:
    print(("PASS " if ok else "FAIL ") + name)
print("%d/%d checks passed" % (len(results) - len(failed), len(results)))
sys.exit(1 if failed else 0)
