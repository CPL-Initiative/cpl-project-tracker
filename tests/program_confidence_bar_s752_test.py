#!/usr/bin/env python3
"""No hard gates: every pass/fail gate in the harvest becomes a 0-100 confidence bar plus a public flag.

WHY. Sam, 2026-11-28 3:17 PM PT (relayed in S752; r-no-hard-gates-confidence-bars-sam-2026-11-28): "no hard gates
keep data out of collection. Convert every pass/fail gate in the harvest into a 0-100 confidence bar plus a public
flag ... Nothing is hidden. Give me a worst-first triage view." kb/_program_confidence_bar.py names the two fields
(confidence_bar, flags) and computes them; the census collects what a gate once held, worst first. Each section
below pins one conversion: the case a gate once held is now collected with its bar and its flag, and each case that
stays hard (a known-wrong page scores 0; rule B still refuses) is still refused. Fixtures live in a scratch
directory, never the committed or live files.

Run from repo root: python3 tests/program_confidence_bar_s752_test.py
"""
import json
import os
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_confidence_bar as B  # noqa: E402
import _program_named_gaps as NG  # noqa: E402
import _program_requirements_score as S  # noqa: E402
import _harvest_gap_census as G  # noqa: E402

checks, failures = [0], []


def check(cond, msg):
    checks[0] += 1
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        failures.append(msg)


def score(cov=True, inv=True, arith="equal", placed=3, listed=3, computed=None, stated=None, apass=None, **kw):
    a = {"status": arith, "pass": arith == "equal" if apass is None else apass, "why": []}
    if computed is not None:
        a["computed"] = computed
    if stated is not None:
        a["stated"] = stated
    out = {"measure": "units", "coverage": {"pass": cov, "placed": placed, "listed": listed,
                                            "share": (placed / listed) if listed else None},
           "invented": {"pass": inv}, "arithmetic": a}
    out.update(kw)
    return out


def filed(sc, cn="00001", college="Alpha College", blocks=None):
    return {"college": college, "control_number": cn, "score": sc,
            "record": {"program": {"measure": "units", "total_units": {"min": 30, "max": 30}},
                       "blocks": [{"rule": "all", "courses": []}] if blocks is None else blocks}}


def write(base, slug, college, sources, records):
    d = os.path.join(base, slug)
    os.makedirs(os.path.join(d, "records"))
    json.dump({"college": college, "cost_per_program": 0.1}, open(os.path.join(d, "summary.json"), "w"))
    json.dump({"college": college, "catalog_url": "https://catalog.%s.edu/" % slug},
              open(os.path.join(d, "capture.json"), "w"))
    json.dump([dict({"control_number": cn, "title": cn}, **(s if isinstance(s, dict) else {"method": s}))
               for cn, s in sources.items()], open(os.path.join(d, "sources.json"), "w"))
    for cn, f in records.items():
        json.dump(f, open(os.path.join(d, "records", cn + ".json"), "w"))


def census_of(sources, records, live=None):
    tmp = tempfile.mkdtemp()
    try:
        write(tmp, "alpha", "Alpha College", sources, records)
        committed = G.read_committed(tmp)
        universe = [{"college": "Alpha College", "control_number": cn} for cn in sources]
        return G.census(universe, committed, live, {}, None, parked={})
    finally:
        shutil.rmtree(tmp)


def collected(r):
    return {m["control_number"]: m for m in r["collected_with_gaps"]["members"]}


# ── the fields, named in one place ─────────────────────────────────────────
check(B.BAR == "confidence_bar" and B.FLAGS == "flags" and B.RULING == "r-no-hard-gates-confidence-bars-sam-2026-11-28",
      "the two fields are named once, in kb/_program_confidence_bar.py, with the ruling's slug")
r = B.assess(filed(score()), {"method": "sitemap_page"})
check(set(r) == {B.BAR, B.FLAGS, "refused"} and set(r[B.BAR]) == {"value", "factors", "discounts", "formula"}
      and r[B.BAR]["value"] == 100 and r[B.FLAGS] == [] and r["refused"] is None,
      "a passing record's bar is 100, with no flag: %r" % r)
check(B.bar_of({"a": 80, "b": 40}, {"d": 0.5})["value"] == 20 and B.bar_of({})["value"] is None,
      "the bar is the weakest factor times every discount")

# ── conversion 1: units do not add up and no named gap explains it ─────────
check(B.units_factor({"status": "unequal", "computed": [29, 29], "stated": [29, 30]}) == 50
      and B.units_factor({"status": "unequal", "computed": [45, 45], "stated": [30, 30]}) == 20
      and B.units_factor({"status": "unequal", "computed": [33, 33], "stated": [30, 30]}) == 44
      and B.units_factor({"status": "incomplete", "computed": [0, 0], "stated": [30, 30]}) == 20
      and B.units_factor({"status": "unstated"}) == 30,
      "the generic units gap scores 50 at the printed range, falling to 20 at half the figure off")
f1 = filed(score(arith="unequal", computed=[33, 33], stated=[30, 30]))
r1 = B.assess(f1, {"method": "sitemap_page"})
check(r1["refused"] is None and [f["code"] for f in r1[B.FLAGS]] == ["units_dont_add_up"]
      and r1[B.BAR]["factors"]["unit_arithmetic"] == 44 and 20 <= r1[B.BAR]["value"] <= 50,
      "a record whose units alone fail carries the generic units flag and a 20-50 bar: %r" % r1[B.BAR])
check(NG.confidence(f1, None)["unit_arithmetic"] == 44 and NG.confidence(f1, NG.UNITS_GAP)["unit_arithmetic"] == 44
      and NG.GAPS[NG.UNITS_GAP] == B.FLAG_WORDS[B.UNITS_GAP],
      "the named gaps' confidence() reads the same generic score, and the flag's words are the gap's sentence")
check(NG.confidence(filed(score(cov=False, arith="unequal")), None)["unit_arithmetic"] == 0,
      "confidence() keeps its old 0 for a record that is not collectable on coverage (piles' committed scores hold)")
r = census_of({"U1": "sitemap_page", "U2": "sitemap_page"},
              {"U1": filed(score(arith="unequal", computed=[33, 33], stated=[30, 30]), "U1"),
               "U2": filed(score(), "U2")})
c = collected(r)
check("U1" in c and c["U1"]["flags"] == ["units_dont_add_up"] and c["U1"]["bar"] == 44 and r["gap"] == 0
      and r["passing"] == 1, "the census collects the units-only failure, out of the gap: %r" % c)
check(r["triage"][0]["control_number"] == "U1" and "## Worst first" in G.render_md(r, "now"),
      "the triage list sorts the collected worst first, and the report shows it")
live = {"U1": {"checks": {"coverage": True, "invented": True, "arithmetic": "unequal"}}}
r = census_of({"U1": "sitemap_page"}, {}, live)
check(collected(r).get("U1", {}).get("flags") == ["units_dont_add_up"] and collected(r)["U1"]["bar"] == 20,
      "a live row loaded before the bar existed is collected from its flat checks alone (bar 20)")
live = {"U1": {"checks": {"coverage": True, "invented": True, "arithmetic": "unequal",
                          "confidence_bar": {"value": 37, "factors": {}, "discounts": {}, "formula": B.FORMULA},
                          "flags": [B.flag(B.UNITS_GAP)]}}}
check(collected(census_of({"U1": "sitemap_page"}, {}, live))["U1"]["bar"] == 37,
      "a live row the load wrote with its bar is read as written")

# ── conversion 2: a found page with no state course list ───────────────────
import _build_roep_display as RD  # noqa: E402

NL_REC = {"program": {"measure": "units", "total_units": {"min": 6, "max": 6}}, "blocks": [
    {"name": "Required", "rule": "all", "courses": [{"code": "VIT 101", "units": 3, "catalog_addition": True,
                                                     "alternatives": []},
                                                    {"code": "VIT 102", "units": 3, "catalog_addition": True,
                                                     "alternatives": []}]}]}
NL_TEXT = "Viticulture A.S.\nVIT 101 Vines 3\nVIT 102 Vineyard 3\nTotal Required Units 6\n"
nl = {"college": "Alpha College", "control_number": "N1", "source_url": "https://c.edu/v.php", "record": NL_REC,
      "score": S.score(NL_REC, [], NL_TEXT, "A.S. Degree")}
check(nl["score"]["coverage"]["pass"] is False and NG.no_list_sole_reason(nl["score"]),
      "the scorer fails a no-list record's coverage for the empty list alone")
r = census_of({"N1": {"method": "catalog_lookup", "listed": 0}}, {"N1": nl})
c = collected(r)
check("N1" in c and "no_state_course_list" in c["N1"]["flags"] and isinstance(c["N1"]["bar"], int) and r["gap"] == 0,
      "the census collects a found page with no state course list, flagged no_state_course_list: %r" % c.get("N1"))
live = {"N1": {"checks": {"coverage": False, "invented": True, "arithmetic": "equal", "gaps": ["no_state_course_list"]}}}
check("N1" in collected(census_of({"N1": {"method": "catalog_lookup"}}, {}, live)),
      "a live row carrying the gap, coverage false for it alone, is collected")
nl_bad = dict(nl, score=dict(nl["score"], invented={"pass": False, "invented": ["VIT 102"], "flagged": []}))
check("course_added" in collected(census_of({"N1": {"method": "catalog_lookup"}}, {"N1": nl_bad}))["N1"]["flags"],
      "a no-list record whose courses are not marked as the page's own is collected, flagged course_added (conv. 12)")
work = [("k1", "college", "p1", {"score": {"coverage": {"basis": "no_state_list"}}}, {}, {}),
        ("k2", "college", "p2", nl, {}, {})]
check([w[0] for w in RD.displayed(work)] == ["k1", "k2"] and RD.no_state_list(nl["score"]),
      "the display build shows a no_state_list record, flagged, and holds none back")

# ── conversion 3: coverage fails on a share of the list ────────────────────
f3 = filed(score(cov=False, placed=3, listed=5), "C3")
r3 = B.assess(f3, {"method": "sitemap_page"})
check(r3[B.BAR]["factors"]["course_list_match"] == 60 and r3[B.BAR]["value"] == 60
      and [f["code"] for f in r3[B.FLAGS]] == ["list_incomplete"] and "3 of the 5" in r3[B.FLAGS][0]["words"],
      "a record that places 3 of 5 listed courses carries list_incomplete, its share the bar: %r" % r3[B.BAR])
r = census_of({"C3": "sitemap_page"}, {"C3": f3})
check(collected(r).get("C3", {}).get("bar") == 60 and collected(r)["C3"]["flags"] == ["list_incomplete"],
      "the census collects it, out of the gap")
live = {"C3": {"checks": {"coverage": False, "invented": True, "arithmetic": "equal", "placed": 4, "listed": 5}}}
check(collected(census_of({"C3": "sitemap_page"}, {}, live)).get("C3", {}).get("bar") == 80,
      "a live row's placed and listed counts give the share where no filed record agrees")
f0 = filed(score(cov=False, placed=0, listed=5), "C0")
c0 = collected(census_of({"C0": "sitemap_page"}, {"C0": f0})).get("C0", {})
check(c0.get("bar") is not None and c0["bar"] <= B.LABEL_MISS and "places_none_of_list" in c0.get("flags", []),
      "S753 (COBIx on #3971): a record that places none of the list, on a page no other program holds, is collected "
      "with a low bar and flagged, never by the share: %r" % c0)

# ── conversion 4: found pages at every college, recall and match on the bar ─
import _program_requirements_college as C  # noqa: E402

check(not hasattr(C, "ncl_asks_found") and not hasattr(C, "ncl_asking") and C.ncl_reads_found("Any College", None)
      and C.ncl_reads_found("Any College", {"clears": False, "wrong": 3}),
      "no opt-in: the found pages are read at every college, whatever its recall")
check(B.page_finder_factor({"tested": 30, "right": 23}) == 77
      and B.page_finder_factor({"tested": 55, "right": 47, "oracle_errors_dropped": ["05745", "10927", "33393"]}) == 90
      and B.page_finder_factor({"tested": 0, "right": 0}) == B.UNMEASURED,
      "the page-finder score is right of tested, the confirmed oracle errors out of tested; unmeasured is 50")
found_rec = dict(nl, control_number="N2")
lk = {"found_read": {"tested": 20, "right": 18, "min_tested": 30}, "self_test": {"tested": 40, "hits": 36, "searches": True}}
r4 = B.assess(found_rec, {"method": "catalog_lookup"}, lk)
codes = [f["code"] for f in r4[B.FLAGS]]
check(r4[B.BAR]["factors"]["page_finder"] == 90 and r4[B.BAR]["factors"]["lookup_self_test"] == 90
      and r4[B.BAR]["discounts"].get("found_pages_sample") == round(0.5 + 0.5 * 20 / 30, 3)
      and "found_page" in codes and "small_sample" in codes and r4[B.BAR]["value"] < 90,
      "a found page's record carries found_page, the page finder's scores, and a discount for 20 of 30 tested: %r"
      % r4[B.BAR])

# ── conversions 5 and 13: the lookup's self-test floor and its minimum tested become bar factors ─
_real = {k: getattr(C, k) for k in ("ncl_pages", "ncl_self_test", "ncl_claims", "ncl_answer")}
_low = {"tested": 4, "hits": 2, "false": 1, "false_off_own": 0, "searches": False}
try:
    C.ncl_pages = lambda pages, college=None, year=None: []
    C.ncl_self_test = lambda programs, feats, own, named=None, held_out=None: dict(_low)
    C.ncl_claims = lambda own, feats: {}
    C.ncl_answer = lambda prog, feats, claimed, programs: {"result": "found", "page": {"url": "https://c.edu/p.php"}}
    progs = [{"control_number": "L1", "title": "Viticulture", "award": "A.S.", "closed_list": []},
             {"control_number": "L2", "title": "Enology", "award": "A.S.", "closed_list": [{"code": "X 1"}]}]
    answers, test = C.ncl_lookup(progs, [], {}, college="Low College")
finally:
    for k, v in _real.items():
        setattr(C, k, v)
a = answers.get("L1") or {}
check(a.get("result") == "found" and "below_floor" in a and a.get("self_test_score") == 25
      and test["score"] == 25 and test["sample"] == B.sample_discount(4, C.NCL_MIN_TESTED) == 0.7
      and not any(x.get("result") == "not_searched" for x in answers.values()),
      "a college under the self-test's old floor, on 4 of 10 tested, is looked up all the same; the answer carries "
      "the score (2 right less 1 false of 4: 25) and the old floor's words: %r" % a)
r5 = B.assess(found_rec, {"method": "catalog_lookup"}, {"self_test": dict(_low)})
codes = [f["code"] for f in r5[B.FLAGS]]
check(r5[B.BAR]["factors"]["lookup_self_test"] == 25 and "lookup_below_floor" in codes and "small_sample" in codes
      and r5[B.BAR]["discounts"]["self_test_sample"] == 0.7 and r5[B.BAR]["value"] == round(25 * 0.7),
      "its record's bar takes the self-test as a factor and the thin sample as a discount: %r" % r5[B.BAR])
check(B.sample_discount(10, 10) == 1.0 and B.sample_discount(0, 10) == B.SAMPLE_FLOOR
      and B.sample_discount(15, 30) == 0.75, "a sample discount runs from 1.0 at the old minimum to 0.5 at none")

# ── conversion 6: written catalog gaps are collected, the gap noted ────────
r = census_of({"G1": {"method": "no_closed_list", "title": "CSU General Education Breadth"},
               "G2": {"method": "no_closed_list", "title": "Viticulture"}}, {})
c = collected(r)
check("G1" in c and c["G1"]["record"] is False and c["G1"]["flags"] == ["ge_pattern_certificate"]
      and c["G1"]["bar"] == B.NO_RECORD_BAR["ge_pattern_certificate"] and c["G1"]["cause"] == "no_closed_list"
      and r["named_gaps"]["ge_pattern_certificate"]["programs"] == 1
      and [p["control_number"] for p in r["programs"]] == ["G2"],
      "a GE-pattern certificate is collected with its written gap and bar, its cause kept; a plain no-list program "
      "stays in the gap: %r" % c.get("G1"))
nr = B.no_record("listed_twice")
check(nr[B.BAR]["value"] == 60 and nr[B.FLAGS][0]["code"] == "listed_twice" and nr["refused"] is None
      and B.no_record("college_named", "its own words")[B.FLAGS][0]["words"] == "its own words",
      "a program the state lists twice scores 60; a college-named gap keeps its file's words")

# ── conversion 7: MIN_COVERAGE converts where the title and award match ────
import _program_requirements_extract as X  # noqa: E402

LOW = {"method": "sitemap_page", "coverage": 0.33, "text": "Viticulture A.S.\nVIT 101 3", "title": "Viticulture",
       "source": {"url": "https://c.edu/programs/viticulture-as.php", "label": {"award": 1, "title": 1.0},
                  "h1": "Viticulture, A.S."}}
check(X.sendable(LOW) and not X.sendable(dict(LOW, source=dict(LOW["source"], label={"award": 0, "title": 1.0})))
      and not X.sendable(dict(LOW, source=dict(LOW["source"], label={"award": 1, "title": 0.75})))
      and not X.sendable(dict(LOW, text="")) and X.sendable(dict(LOW, coverage=0.6, source={}))
      and X.MIN_COVERAGE == 0.5,
      "below 0.5 a page is sent only where it names the title and award (and has text); at 0.5 or more, as before")
check("low_page_coverage" in [f["code"] for f in B.assess(filed(score(placed=1, listed=3, cov=True)), LOW)[B.FLAGS]],
      "its record carries the flag low_page_coverage")
VIT_URL = "https://c.edu/programs/viticulture-as.php"
VIT_BODY = "Viticulture Associate in Science Degree\nRequired courses\nVIT 101 Introduction to Vines 3\n"
VIT_PROG = {"control_number": "70001", "title": "Viticulture", "award": "A.S. Degree", "shape": "local",
            "status": "Active", "load_id": None, "closed_list": [{"code": "VIT 101", "units": 3},
                                                                 {"code": "VIT 102", "units": 3},
                                                                 {"code": "VIT 103", "units": 3}]}


def vit_page(url=VIT_URL, body=VIT_BODY):
    got = {"body": body, "h1": "Viticulture Associate in Science", "title": "Viticulture"}
    return {"url": url, "h1": got["h1"], "title": got["title"], "body": body, "got": got}


NM = {"url": VIT_URL, "label": {"award": 1, "title": 1.0}, "why": "coverage 0.33 in innerText, below 0.50"}
REG7 = {"catalog_url": "https://c.edu/", "catalog_year": "2026-2027"}
low = C.low_coverage_source("Fixture College", VIT_PROG, REG7, NM, [vit_page()], set())
check(low is not None and low["method"] == "sitemap_page" and low["low_coverage"] is True
      and low["source"]["url"] == VIT_URL and X.sendable(dict(low, source=dict(low["source"], label=NM["label"]))),
      "a near miss that names the title and award, short only on the listed share, is filed as a flagged source")
check(C.low_coverage_source("Fixture College", VIT_PROG, REG7, NM, [vit_page()], {VIT_URL}) is None
      and C.low_coverage_source("Fixture College", VIT_PROG, REG7, dict(NM, label={"award": 0, "title": 1.0}),
                                [vit_page()], set()) is None
      and C.low_coverage_source("Fixture College", VIT_PROG, REG7,
                                dict(NM, why="a candidate, lost to a program the page names more fully"),
                                [vit_page()], set()) is None,
      "a page another program holds, a label that misses the award, or a page lost to a better-named program: none")
held = set()
first = C.file_low_coverage("Fixture College", VIT_PROG, REG7, NM, [vit_page()], held)
second = C.file_low_coverage("Fixture College", dict(VIT_PROG, control_number="70002"), REG7, NM, [vit_page()], held)
check(first is not None and second is None and held == {VIT_URL},
      "S753 finding 2: the first program filed on a near-miss page holds it, and the next program is refused")
desc = "https://c.edu/course-descriptions/vit.php"
check(C.low_coverage_source("Fixture College", VIT_PROG, REG7, dict(NM, url=desc), [vit_page(desc)], set()) is None,
      "KEEP HARD, rule B: a course-descriptions page is never filed, whatever its label")

# ── conversion 8: places_none converts only after a title-and-award check ──
PN = filed(score(cov=True, placed=0, listed=6), "P1")
OWN = {"method": "sitemap_page", "control_number": "P1", "title": "P1",
       "source": {"url": "https://c.edu/p1.php", "label": {"award": 1, "title": 1.0}, "h1": "P1 Certificate of Achievement"}}
OTHER = {"method": "sitemap_page", "source": {"url": "https://c.edu/p2.php", "label": {"award": 0, "title": 1.0}}}
r8 = B.assess(PN, OWN)
check(r8["refused"] is None and "places_none_of_list" in [f["code"] for f in r8[B.FLAGS]]
      and r8[B.BAR]["factors"]["course_list_match"] == B.PLACES_NONE_LIST and r8[B.BAR]["value"] == 10,
      "a record placing none of the list on a page that names the title and award is kept, bar 10, flagged")
r8x = B.assess(PN, OTHER)
check(r8x["refused"] is None and r8x[B.BAR]["value"] <= B.LABEL_MISS
      and "label_not_title_award" in [f["code"] for f in r8x[B.FLAGS]] and B.assess(PN)["refused"] is None,
      "NO 0 FOR A LABEL (COBIx on #3971): the same record on a page whose label misses the award is kept, flagged "
      "label_not_title_award, its bar at most %d (a renamed program reads this way too)" % B.LABEL_MISS)
check(B.title_award_match({"method": "pdf_pages", "title": "Fire Technology",
                            "source": {"heading_named": True, "h1": "FIRE TECHNOLOGY"}})
      and not B.title_award_match({"method": "pdf_pages", "title": "Fire Technology",
                                   "source": {"heading_named": False, "h1": "FIRE TECHNOLOGY"}})
      and B.heading_exact({"method": "pdf_pages", "title": "Fire Technology", "source": {"h1": "FIRE TECHNOLOGY"}}),
      "a PDF block passes the check when its heading names the program")

# ── S753: the second reader's findings, and COBIx on #3971 (a gate turned into a bar, Sam's 3:17 ruling) ──
# The capture's label scores title WORDS, so "Viticulture Level 2" scored 1.0 on the "Viticulture Level 1" page. The
# exact title is a MEASURE: a page whose heading misses it is kept with a low bar and the flag heading_not_title. Only
# what is known wrong scores 0: a page whose label misses the title or award, or one another program with a different
# title was read from (Level 1 holds the Level 1 page).
LEVEL = {"method": "sitemap_page", "control_number": "42208", "title": "Viticulture Level 2",
         "source": {"url": "https://c.edu/vit1", "label": {"award": 1, "title": 1.0},
                    "h1": "Viticulture Level 1 - Certificate of Achievement"}}
lv = B.assess(PN, LEVEL)
check(lv["refused"] is None and "heading_not_title" in [f["code"] for f in lv[B.FLAGS]]
      and lv[B.BAR]["factors"]["heading_match"] == B.HEADING_LOOSE and lv[B.BAR]["value"] <= B.HEADING_LOOSE,
      "NO GATE: a heading without the exact title is kept, flagged heading_not_title, its bar low: %r" % lv[B.BAR])
HL = B.url_holders([LEVEL, {"method": "sitemap_page", "control_number": "19896", "title": "Viticulture Level 1",
                            "source": {"url": "https://c.edu/vit1"}}])
check(B.assess(PN, LEVEL, holders=HL)["refused"] and B.assess(PN, LEVEL, holders=HL)[B.BAR]["value"] == 0,
      "KEEP HARD, known wrong: the page another program (Viticulture Level 1) was read from scores 0 and is refused")
r8own = B.assess(PN, OWN)
check("heading_not_title" not in [f["code"] for f in r8own[B.FLAGS]] and "heading_match" not in r8own[B.BAR]["factors"],
      "a page whose heading carries the exact title is not flagged")
H = B.url_holders([OWN, {"method": "sitemap_page", "control_number": "P9", "source": {"url": "https://c.edu/p1.php"}},
                   {"method": "pdf_pages", "control_number": "P7", "source": {"url": "https://c.edu/p1.php"}}])
check(B.assess(PN, OWN, holders=H)["refused"] and "P9" in B.assess(PN, OWN, holders=H)["refused"]
      and B.assess(PN, OWN, holders=B.url_holders([OWN]))["refused"] is None
      and B.held_by_other(dict(OWN, method="pdf_pages"), H) == [],
      "KEEP HARD: a page another program was read from is refused for a record placing none of its list; a PDF "
      "catalog url every program shares is not a hold")
FX = json.load(open(os.path.join(ROOT, "tests", "fixtures", "exact_label_s753.json")))


def _exact(x):
    return B.exact_label(x["title"], x["h1"], x["award"]) or B.exact_label(x["title"], x["page_title"], x["award"])


recall = sum(map(_exact, FX["own"])) / len(FX["own"])
false_pass = sum(map(_exact, FX["wrong"])) / len(FX["wrong"])
check(recall >= 0.75, "SELF-RECALL: the exact label passes %.1f%% of %d committed own pages (pages that place their "
      "program's whole list), at least 75%%" % (100 * recall, len(FX["own"])))
check(false_pass <= 0.01, "FALSE PASSES: the exact label passes %.1f%% of %d committed wrong pages (another program's "
      "own page at the same college), at most 1%%" % (100 * false_pass, len(FX["wrong"])))
hard = sum(map(_exact, FX["hard_wrong"])) / len(FX["hard_wrong"])
check(hard <= 0.15, "HARD NEGATIVES: the exact label passes %.1f%% of %d committed pages whose heading begins or ends "
      "with another program's title, at most 15%% (most that pass are the same program under a catalog name; a miss "
      "only leaves a flag off a bar that is already low)" % (100 * hard, len(FX["hard_wrong"])))
PN0 = {"record": {"blocks": []}, "score": {"coverage": {"pass": True, "placed": 0, "listed": 6}}}
kept = [x for x in FX["conversion8_kept"]
        if B.refusal(PN0, x, {x["source"]["url"]: x["holders"]} if x["source"]["url"] else None) is None]
flagged = [x for x in kept if not B.heading_exact(x)]
check(len(FX["conversion8_kept"]) == 27 and len(kept) == 18 and len(flagged) == 10,
      "of the 27 records conversion 8 kept on the word-score label, refusal() recomputed keeps 18 (the 9 refused are "
      "on a page another program was read from), 10 of them flagged heading_not_title")
check(not B.exact_label("Accounting", "Accounting II") and not B.exact_label("English", "English as a Second Language")
      and not B.exact_label("Child Development", "Child Development, Associate Teacher Certificate")
      and not B.exact_label("Computer Science", "Computer Science with Emphasis in Video Gaming")
      and not B.exact_label("History", "Art History AA-T") and B.exact_label("Art History", "Art History AA-T")
      and not B.exact_label("Intermediate ESL", "Low-Intermediate ESL")
      and not B.exact_label("Accounting", "Accounting: Full-Charge Bookkeeper")
      and B.exact_label("English", "English Associate in Arts and Certificate of Achievement")
      and not B.exact_label("Spanish", "Spanish (AA-T)", "A.A. Degree")
      and B.exact_label("Spanish", "Spanish (AA-T)", "Associate in Arts for Transfer")
      and B.exact_label("Real Estate", "AS Degree in Real Estate", "A.S. Degree")
      and B.exact_label("Accounting", "Accounting - Associate of Science Degree: City", "A.S. Degree")
      and B.exact_label("Economics", "Economics - Associate in Arts for Transfer (ADT) - MAA757 (Cal-GETC)", "A.A- T Degree")
      and B.exact_label("Accounting", "Accounting | Ventura College"),
      "the second read's cases: only award words may follow the title, a transfer award must agree; a leading award, "
      "a campus tail, a catalog code and a site tail are cut")
SAME = B.url_holders([dict(OWN, control_number="P1", title="English"),
                      {"method": "sitemap_page", "control_number": "P3", "title": "English",
                       "source": {"url": "https://c.edu/p1.php"}}])
check(B.held_by_other(dict(OWN, title="English"), SAME) == [],
      "a page two programs of the same title hold (an A.A. and its certificate) is no other program's page")
r = census_of({"P1": dict(OWN, title="P1"), "P2": dict(OTHER, title="P2")},
              {"P1": filed(score(cov=True, placed=0, listed=6, arith="unequal"), "P1"),
               "P2": filed(score(cov=True, placed=0, listed=6, arith="unequal"), "P2")})
check(collected(r).get("P1", {}).get("bar") == 10 and collected(r).get("P2", {}).get("bar", 99) <= B.LABEL_MISS
      and "label_not_title_award" in collected(r)["P2"]["flags"] and not r["programs"],
      "the census collects both: the title-and-award one at 10, the other lower and flagged label_not_title_award")
check(B.refusal({"error": "timeout"}) and B.refusal({"record": {"program": {}}})
      and B.refusal(filed(score()), None) is None,
      "KEEP HARD, no record: an extraction error or a record with no blocks is refused; a real record is not")

# ── S880: a heading that is another program's title ────────────────────────
# Lemoore's 43533 held the certificate in Networking Fundamentals and placed four of its six listed courses, so its list
# read 67 of 100 and it carried no flag. The check reads the heading the record carries against the college's other programs.
def headed(title, award, heading, placed=4, listed=6, courses=7):
    f = filed(score(placed=placed, listed=listed), "43533", blocks=[{"rule": "all", "courses": [{"code": "C %d" % i} for i in range(courses)]}])
    f.update(title=title, award=award)
    f["record"]["program"]["section_heading"] = heading
    return f


def held_by(*programs):
    return B.url_holders([{"method": "pdf_pages", "control_number": cn, "title": t, "award": a, "coverage": c} for cn, t, a, c in programs])


COA, AS, AST = "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units", "A.S. Degree", "A.S. T Degree"
NETWORK = held_by(("35112", "Networking Fundamentals", "Certificate of Achievement: 12 to < 18 units", 0.0), ("43533", "Information Technology Specialist", COA, 0.7))
it = headed("Information Technology Specialist", COA, "Networking Fundamentals (COA)")
was, now = B.assess(it), B.assess(it, holders=NETWORK)
label = [f["words"] for f in now[B.FLAGS] if f["code"] == "label_not_title_award"]
check(was[B.BAR]["factors"]["course_list_match"] == 67 and was[B.BAR]["value"] == 60 and was[B.FLAGS] == [] and now[B.BAR]["value"] == B.LABEL_MISS and now["refused"] is None
      and label == [B.NAMES_ANOTHER % "Networking Fundamentals, Certificate of Achievement (control number 35112)"],
      "a record whose heading is another program's title keeps its place with a low bar and the flag, which names that program: %r" % now)
ART = held_by(("08446", "Art History", "A.A. Degree", 1.0))
check(B.names_another(headed("Art", "A.A. Degree", "Art History Associate in Arts degree", 3, 6), ART) == "Art History, A.A. Degree (control number 08446)"
      and B.names_another(headed("Art", "A.A. Degree", "Art History Associate in Arts degree", 5, 6), ART) is None
      and B.names_another(headed("Art", "A.A. Degree", "Art History Associate in Arts degree", 3, 6), held_by(("08446", "Art History", "A.A. Degree", 0.6))) is None,
      "two programs that share a page are told apart by the list: the flag comes only where the other program's page fits its own list better by a fifth")
check(B.names_another(headed("Art", "A.A. Degree", "Art History Associate in Arts degree", 6, 6, 0), ART)
      and B.names_another(headed("Information Technology Specialist", COA, "Networking Fundamentals (COA)", 0, 0), NETWORK)
      and B.names_another(headed("Information Technology Specialist", COA, "Networking Fundamentals (COA)", 5, 6), NETWORK) is None
      and B.names_another(headed("Retail Management", COA, "Management - Certificate of Achievement", 0, 0), held_by(("21524", "Management", COA, 1.0))) is None,
      "with no course read, or no word in common and under four fifths of the list placed, it is flagged; a heading that shares a word, on a "
      "program the state gives no list, is not")
check(B.names_another(headed("Accounting", AS, "Business: Accounting, A.S.", 1, 6), held_by(("1", "Business Accounting", AS, 1.0))) is None
      and B.names_another(headed("Culinary Arts Management", AS, "Culinary Arts, Associate in Science", 1, 6), held_by(("1", "Culinary Arts", COA, 1.0))) is None
      and B.names_another(headed("Public Health Science", AST, "Public Health A.S.-T Degree", 3, 6), held_by(("1", "Public Health", AS, 1.0), ("2", "Public Health", AST, 0.9)))
      == "Public Health, A.S.-T Degree (control number 2)",
      "the program's own title is never another's, and the award the heading names picks the program of that award, or none")
check(B.names_another(headed("Hospitality and Tourism", COA, "Hospitality Management (Certi\ufb01cate of Achievement)", 1, 6),
                      held_by(("1", "Hospitality Management", AST, 1.0), ("2", "Hospitality Management", COA, 0.9)))
      == "Hospitality Management, Certificate of Achievement (control number 2)", "a heading printed with a ligature names its award as any other")
check(B.names_another(headed("Lifeguard Training", COA, "Kinesiology (KINE)", 0, 6, 0), held_by(("1", "Kinesiology", "A.A- T Degree", 1.0))) is None
      and B.names_another(headed("PHYSICAL THERAPIST ASSISTANT AS", AS, "Physical Therapist Assistant Program (Technical Phase)", 1, 6),
                          held_by(("1", "Physical Therapist Assistant", AS, 1.0))) is None
      and B.names_another(headed("Small Business Management", AS, "Associate in Science Degree and Certificate of Achievement: Entrepreneurship", 0, 0),
                          held_by(("1", "Entrepreneurship", "Noncredit program", 1.0))) is None,
      "a department's page, one program the state lists twice, and a noncredit program under a credit award's heading are not another program's page")
twice = B.assess(headed("Supervision", "A.A. Degree", "Business (Applied), Associate of Science Degree", 0, 9, 0), {"source": {"label": {"award": 0, "title": 0.0}}},
                 holders=held_by(("23043", "Business", AS, 1.0)))
check([f["code"] for f in twice[B.FLAGS]] == ["places_none_of_list", "label_not_title_award"] and "Business, A.S. Degree (control number 23043)" in twice[B.FLAGS][1]["words"]
      and twice[B.BAR]["value"] == B.PLACES_NONE_LIST, "a record that already carried the flag carries it once, now with the other program's name: %r" % twice)
check(B.names_another(it, None) is None and B.names_another(it, {}) is None and B.names_another(None, NETWORK) is None and B.names_another({"record": None}, NETWORK) is None
      and B.names_another(dict(it, control_number="35112"), NETWORK) is None and dict(NETWORK) == {},
      "with no list of the college's programs, or no record, it says nothing; the page holders stay what they were")

# ── conversion 9: keep_no_read keeps a failing record, flagged ─────────────
with tempfile.TemporaryDirectory() as td9:
    keep9, out9 = os.path.join(td9, "keep"), os.path.join(td9, "out")
    os.makedirs(os.path.join(keep9, "records"))
    os.makedirs(os.path.join(out9, "records"))
    failing = dict(filed(score(arith="unequal", computed=[33, 33], stated=[30, 30]), "K1"),
                   source_url="https://c.edu/own.php")
    lost = dict(filed(score(arith="unequal"), "K2"), source_url="https://c.edu/other.php")
    wrong = dict(filed(score(cov=True, placed=0, listed=4, arith="unequal"), "K3"), source_url="https://c.edu/x.php")
    for cn, f in (("K1", failing), ("K2", lost), ("K3", wrong)):
        json.dump(f, open(os.path.join(keep9, "records", cn + ".json"), "w"))
    srcs9 = [{"control_number": "K1", "method": "not_found", "status": "Active", "near_miss": {"why": "rule B"}},
             {"control_number": "K2", "method": "page_claimed", "status": "Active",
              "lost_pages": ["https://c.edu/other.php"]},
             {"control_number": "K3", "method": "not_found", "status": "Active"}]
    kept9 = C.keep_no_read(keep9, out9, srcs9)
    got9 = sorted(os.listdir(os.path.join(out9, "records")))
    k1 = json.load(open(os.path.join(out9, "records", "K1.json"))) if "K1.json" in got9 else {}
    k3 = json.load(open(os.path.join(out9, "records", "K3.json"))) if "K3.json" in got9 else {}
check([e["control_number"] for e in kept9] == ["K1", "K3"] and kept9[0]["passing"] is False
      and got9 == ["K1.json", "K3.json"]
      and k1.get("kept_failing") is True and "kept_failing_record" in [f["code"] for f in B.assess(k1)[B.FLAGS]],
      "a failing record a read reached no page for is kept with its bar, flagged kept_failing_record: %r" % kept9)
check("K2.json" not in got9 and "label_not_title_award" in [f["code"] for f in B.assess(k3)[B.FLAGS]]
      and B.assess(k3)[B.BAR]["value"] <= B.LABEL_MISS,
      "KEEP HARD: a failing record read from a page the capture gave another program is never kept; one that places "
      "none of its list on no named page is kept low and flagged (COBIx on #3971)")

# ── conversion 10: a truncated read is flagged (the cap unchanged) ─────────
import _program_requirements_pilot as PP  # noqa: E402
r10 = B.assess(filed(score()), {"method": "sitemap_page", "text_chars": PP.TEXT_CAP})
check(B.TEXT_CAP == PP.TEXT_CAP == 16000 and "text_truncated" in [f["code"] for f in r10[B.FLAGS]]
      and r10[B.BAR]["discounts"] == {"text_truncated": B.TEXT_TRUNCATED} and r10[B.BAR]["value"] == 90
      and "text_truncated" in [f["code"] for f in B.assess(filed(score()), {"text_truncated": True})[B.FLAGS]]
      and not B.assess(filed(score()), {"method": "sitemap_page", "text_chars": PP.TEXT_CAP - 1})[B.FLAGS],
      "a read whose text reached the 16,000-character cap is flagged text_truncated, the bar times 0.9; one under it "
      "is not")
code10 = open(os.path.join(ROOT, "kb", "_program_requirements_college.py"), encoding="utf-8").read()
# S881: the mark is of the page in the sources.json entry. San Diego City's Photography (22360) was filed again from its
# own page, and the entry still names the Digital Photography page, 16,000 characters and cut.
_cut = {"text_chars": 16000, "source": {"url": "https://catalog.test/iq/1/2/15667"}}
_same, _own = (dict(filed(score()), source_url="https://catalog.test/iq/1/2/%s" % n) for n in ("15667/", "15711"))
check("text_truncated" in [f["code"] for f in B.assess(_same, _cut)[B.FLAGS]]
      and "text_truncated" not in [f["code"] for f in B.assess(_own, _cut)[B.FLAGS]]
      and B.assess(_own, _cut)[B.BAR]["value"] > B.assess(_same, _cut)[B.BAR]["value"],
      "a record filed from another page than its entry's carries no text_truncated for that page; one filed from it does")
check(code10.count('text_truncated=len(src.get("text") or "") >= P.TEXT_CAP') == 2,
      "both filings of sources.json mark text_truncated")

# ── conversion 12: a course added is a flag and a lower list score ─────────
f12 = filed(score(inv=False, placed=4, listed=4), "A1")
f12["score"]["invented"] = {"pass": False, "invented": ["XYZ 1"], "flagged": []}
r12 = B.assess(f12, {"method": "sitemap_page"})
check("course_added" in [f["code"] for f in r12[B.FLAGS]] and r12[B.BAR]["factors"]["course_list_match"] == 80,
      "a record with one unmarked added course of five carries course_added, its list score 80: %r" % r12[B.BAR])
check(collected(census_of({"A1": "sitemap_page"}, {"A1": f12})).get("A1", {}).get("bar") == 80,
      "the census collects it")

# ── S880: a state list older than the catalog. Its verdicts, its guards and its bars have a test of their own. ──
import subprocess  # noqa: E402
older = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "program_renumbered_courses_test.py")])
check(older.returncode == 0, "tests/program_renumbered_courses_test.py passes")

print("\n%d checks, %d failures" % (checks[0], len(failures)))
sys.exit(1 if failures else 0)
