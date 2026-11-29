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
check("C0" not in collected(census_of({"C0": "sitemap_page"}, {"C0": f0})),
      "a record that places none of the list is not collected by the share (another program's page until checked)")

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
    C.ncl_self_test = lambda programs, feats, own, named=None: dict(_low)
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

LOW = {"control_number": "70001", "title": "Viticulture", "award": "A.S. Degree", "method": "sitemap_page",
       "coverage": 0.33, "text": "Viticulture A.S.\nVIT 101 3",
       "source": {"url": "https://c.edu/programs/viticulture-as.php", "h1": "Viticulture Associate in Science",
                  "label": {"award": 1, "title": 1.0}}}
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
desc = "https://c.edu/course-descriptions/vit.php"
check(C.low_coverage_source("Fixture College", VIT_PROG, REG7, dict(NM, url=desc), [vit_page(desc)], set()) is None,
      "KEEP HARD, rule B: a course-descriptions page is never filed, whatever its label")

# ── conversion 8: places_none converts only after a title-and-award check ──
PN = filed(score(cov=True, placed=0, listed=6), "P1")
OWN = {"control_number": "P1", "title": "Technical Theatre", "award": "Certificate of Achievement",
       "method": "sitemap_page", "source": {"url": "https://c.edu/p1.php", "h1": "Technical Theatre Certificate",
                                            "label": {"award": 1, "title": 1.0}}}
OTHER = dict(OWN, control_number="P2", source=dict(OWN["source"], url="https://c.edu/p2.php",
                                                   label={"award": 0, "title": 1.0}))
r8 = B.assess(PN, OWN)
check(r8["refused"] is None and "places_none_of_list" in [f["code"] for f in r8[B.FLAGS]]
      and r8[B.BAR]["factors"]["course_list_match"] == B.PLACES_NONE_LIST and r8[B.BAR]["value"] == 10,
      "a record placing none of the list on a page that names the title and award is kept, bar 10, flagged")
r8x = B.assess(PN, OTHER)
check(r8x["refused"] and r8x[B.BAR]["value"] == 0 and r8x[B.FLAGS] == [] and B.assess(PN)["refused"],
      "KEEP HARD, known wrong: the same record on a page whose heading misses the award scores 0 and is refused")
PDF = {"title": "Fire Technology", "award": "Certificate of Achievement", "method": "pdf_pages",
       "source": {"url": "https://c.edu/catalog.pdf#page=283", "h1": "Fire Technology", "heading_named": True}}
check(B.title_award_match(PDF) and not B.title_award_match(dict(PDF, source=dict(PDF["source"], heading_named=False))),
      "a PDF block passes the check when its heading names the program")
r = census_of({"P1": OWN, "P2": OTHER},
              {"P1": filed(score(cov=True, placed=0, listed=6, arith="unequal"), "P1"),
               "P2": filed(score(cov=True, placed=0, listed=6, arith="unequal"), "P2")})
check(collected(r).get("P1", {}).get("bar") == 10 and "P2" not in collected(r)
      and {p["control_number"]: p["cause"] for p in r["programs"]} == {"P2": "places_none"},
      "the census collects the title-and-award one and keeps the other in the gap as places_none")
check(B.refusal({"error": "timeout"}) and B.refusal({"record": {"program": {}}})
      and B.refusal(filed(score()), None) is None,
      "KEEP HARD, no record: an extraction error or a record with no blocks is refused; a real record is not")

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
check([e["control_number"] for e in kept9] == ["K1"] and kept9[0]["passing"] is False and got9 == ["K1.json"]
      and k1.get("kept_failing") is True and "kept_failing_record" in [f["code"] for f in B.assess(k1)[B.FLAGS]],
      "a failing record a read reached no page for is kept with its bar, flagged kept_failing_record: %r" % kept9)
check("K2.json" not in got9 and "K3.json" not in got9,
      "KEEP HARD: a failing record read from a page the capture gave another program, and a known-wrong record "
      "(no listed course placed, no title-and-award page), are never kept")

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


# ── second reader, S752 finding 1: the program's own page by title and award, never a related one ──
# "Every title word" passed Fullerton's Technical Theatre (18750) on Advanced Technical Theatre's (42491) page. The
# check now asks the heading for the title exactly, and refuses a page another program's source at the college holds.
FUL_URL = ("https://catalog.nocccd.edu/fullerton-college/degrees-certificates/theatre-arts-drama/"
           "advanced-technical-theatre-certificate/")
COA = "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units"
TT = {"control_number": "18750", "title": "Technical Theatre", "award": COA, "method": "sitemap_page",
      "source": {"url": FUL_URL, "title": "Advanced Technical Theatre Certificate < Fullerton College",
                 "h1": "Advanced Technical Theatre Certificate", "label": {"award": 1, "title": 1.0}}}
ATT = dict(TT, control_number="42491", title="Advanced Technical Theatre")
TT_PN = filed(score(cov=True, placed=0, listed=9), "18750", "Fullerton College")
check(not B.title_award_match(TT) and B.assess(TT_PN, TT)["refused"] and B.assess(TT_PN, TT)[B.BAR]["value"] == 0,
      "KEEP HARD: Technical Theatre on Advanced Technical Theatre's page prints every title word but not the title; "
      "it scores 0 and never loads")
HELD = B.held_pages([TT, ATT])
check(B.title_award_match(ATT) and B.title_award_match(ATT, B.held_pages([ATT]))
      and not B.title_award_match(ATT, HELD)
      and "another program's source" in B.refusal(filed(score(cov=True, placed=0, listed=9), "42491"), ATT, HELD),
      "KEEP HARD: a page another program's source at the college holds is never the program's own, however its "
      "heading reads; alone on its page, the same source passes")
check(B.page_key(FUL_URL) == B.page_key(FUL_URL.rstrip("/"))
      and B.page_key("https://C.EDU/x.pdf#page=3") != B.page_key("https://c.edu/x.pdf#page=4"),
      "a page's address is compared without its closing slash; a PDF block keeps its page number")
EXACT = [("Viticulture Level 2", "Viticulture Level 1 - Certificate of Achievement", COA, False),
         ("Viticulture Level 1", "Viticulture Level 1 - Certificate of Achievement", COA, True),
         ("Mathematics", "Mathematics 2.0 Associate in Science for Transfer", "A.S. T Degree", False),
         ("Spanish", "Spanish (AA-T)", "A.A. Degree", False),
         ("Medical Assisting: Administrative Option", "Medical Assisting: Combined Administrative/Clinical", COA, False),
         ("Cosmetology", "Cosmetology Associate in Science Degree (1000 hours)", "A.S. Degree", False),
         ("Industrial Design Engineering - Level III", "Industrial Design Engineering - Level III (Certificate T0328)",
          COA, True),
         ("Economics", "Economics – Associate in Arts Degree for Transfer", "A.A- T Degree", True),
         ("Data Science", "Data Science - A.S. Degree Major (18 units or more)", "A.S. Degree", True),
         ("Nursing: ADN Program (RN)", "Nursing: ADN Program (RN)", "A.S. Degree", True)]
got = [(t, bool(B.heading_exact({"title": t, "award": a, "source": {"h1": h}}))) for t, h, a, _ in EXACT]
check(got == [(t, want) for t, _, _, want in EXACT],
      "the heading prints the title exactly: a level, a 2.0, an AA-T for an A.A., a sister option or an hours "
      "figure refuses it; award words, a printed code and a units figure are set aside: %r" % got)

# The three readers that judge a record pass the college's held pages: the census, the load and the display build.
# P3 places none of its list on its own-titled page, which P4 (a passing record) holds too; P5 is alone on its page.
P3 = {"control_number": "P3", "title": "Welding", "award": "A.S. Degree", "method": "sitemap_page",
      "source": {"url": "https://c.edu/welding/", "h1": "Welding Associate in Science",
                 "label": {"award": 1, "title": 1.0}}}
P4 = dict(P3, control_number="P4", title="Welding Technology", award="Certificate of Achievement",
          source=dict(P3["source"], url="https://c.edu/welding"))
P5 = dict(P3, control_number="P5", source=dict(P3["source"], url="https://c.edu/welding-own"))
F3 = filed(score(cov=True, placed=0, listed=6, arith="unequal"), "P3")
F5 = filed(score(cov=True, placed=0, listed=6, arith="unequal"), "P5")
r = census_of({"P3": P3, "P4": P4, "P5": P5}, {"P3": F3, "P4": filed(score(), "P4"), "P5": F5})
check("P3" not in collected(r) and collected(r).get("P5", {}).get("bar") == 10
      and {p["control_number"]: p["cause"] for p in r["programs"]} == {"P3": "places_none"},
      "the census keeps a page another program's source holds in the gap as places_none, and collects one alone on "
      "its own page at bar 10: %r" % {p["control_number"]: p["cause"] for p in r["programs"]})
tmp = tempfile.mkdtemp()
try:
    d = os.path.join(tmp, "alpha")
    os.makedirs(os.path.join(d, "records"))
    json.dump({"college": "Alpha College", "catalog_year": "2026-2027"}, open(os.path.join(d, "capture.json"), "w"))
    json.dump({}, open(os.path.join(d, "summary.json"), "w"))
    json.dump([P3, P4, P5], open(os.path.join(d, "sources.json"), "w"))
    for cn, f in (("P3", F3), ("P4", filed(score(), "P4")), ("P5", F5)):
        json.dump(dict(f, college="Alpha College", extracted_run="37961137169", error=None),
                  open(os.path.join(d, "records", cn + ".json"), "w"))
    rows, skipped = C.load_rows("Alpha College", folder=d)
    check(sorted(x["control_number"] for x in rows) == ["P4", "P5"]
          and [(x["control_number"], x["why"]) for x in skipped]
          == [("P3", "places none of its listed courses (another program's page)")],
          "the load skips the record on a page another program's source holds and posts the one on its own page: "
          "%r" % skipped)
    import _build_roep_display as D  # noqa: E402
    keep, D.COLLEGE_RECORDS = D.COLLEGE_RECORDS, tmp
    D._SOURCES_CACHE.clear()
    D._HELD_CACHE.clear()
    try:
        shown = sorted(k for k, _, _, _ in D.college_records(set()))
    finally:
        D.COLLEGE_RECORDS = keep
        D._SOURCES_CACHE.clear()
        D._HELD_CACHE.clear()
    check(shown == ["alpha_P4", "alpha_P5"], "the display build leaves out the same record: %r" % shown)
finally:
    shutil.rmtree(tmp)

# ── second reader, S752 finding 2: one page is never filed for two programs ──
# Bakersfield's IGETC pair (36745, 36746) and Moreno Valley's 37393 and 37431 each put one near-miss page on two
# programs, since taken was built once. The capture grows taken as it files, and unshare_low_coverage() takes back a
# low-coverage filing whose page another program's source holds or another program's near miss claims.
VIT2 = dict(VIT_PROG, control_number="70002")
NF1 = dict(C.source_record("Fixture College", VIT_PROG, REG7, None, "not_found"), near_miss=NM)
NF2 = dict(C.source_record("Fixture College", VIT2, REG7, None, "not_found"), near_miss=NM)
recs = [C.low_coverage_source("Fixture College", VIT_PROG, REG7, NM, [vit_page()], set()), NF2]
back = C.unshare_low_coverage(recs, {"70001": NF1}, [VIT_PROG, VIT2], [vit_page()])
check(back == ["70001"] and recs[0]["method"] == "not_found" and recs[0]["near_miss"]["shared_page"] == ["70002"],
      "a near-miss page two programs claim is filed for neither: %r" % back)
lone = [C.low_coverage_source("Fixture College", VIT_PROG, REG7, NM, [vit_page()], set())]
check(C.unshare_low_coverage(lone, {"70001": NF1}, [VIT_PROG], [vit_page()]) == [] and lone[0]["low_coverage"],
      "a near-miss page one program claims alone stays filed")
LINK = C.source_record("Fixture College", VIT2, REG7, {"url": VIT_URL + "/", "got": {}, "coverage": 0.9, "found": {},
                                                        "text": "x"}, "link_search")
two = [C.low_coverage_source("Fixture College", VIT_PROG, REG7, NM, [vit_page()], set()), LINK]
check(C.unshare_low_coverage(two, {"70001": NF1}, [VIT_PROG, VIT2], [vit_page()]) == ["70001"],
      "a near-miss filing on a page a later link search filed for another program is taken back")
check(C.low_coverage_source("Fixture College", VIT_PROG, REG7, NM, [vit_page()], {VIT_URL + "/"}) is None,
      "taken is compared by page address, its closing slash aside")
check(C.low_coverage_source("Fixture College", dict(VIT_PROG, title="Viticulture Management"), REG7, NM,
                            [vit_page()], set()) is None,
      "a near miss whose heading does not print the title exactly (the old label rule passed it) is never filed")


# ── the programs absent from their live 2026-27 catalogs (Sam, 2026-11-28, r-not-in-catalog-abc-sam-2026-11-28) ──
# COBIx's round of 385: A (27) likely discontinued, the college can correct it; B (49) real programs the catalog does
# not print; C (309) not in the current catalog, to verify, no college ask. Each keeps its COCI status (Active) and
# its place in the gap and the Active universe; the round adds a flag and a low bar, never a status or a Teachout.
NIC = B.not_in_catalog_round()
NIC_FILE = json.load(open(B.NOT_IN_CATALOG_ROUND))
by_letter = {k: sum(1 for v in NIC.values() if v["recommendation"] == k) for k in "ABC"}
check(by_letter == {"A": 27, "B": 49, "C": 309} and len(NIC) == 385 == len(NIC_FILE["programs"])
      and NIC_FILE["totals"] == {"A": 27, "B": 49, "C": 309, "n": 385},
      "the round's file holds 27 A, 49 B and 309 C, one entry each by slug and control number: %r" % by_letter)
check(all(p["coci_status"] == "Active" for p in NIC_FILE["programs"])
      and not any("teachout" in str(p.get("coci_status")).lower() for p in NIC_FILE["programs"]),
      "every program in the round is Active in COCI, none Teachout")
fields = {k: B.not_in_catalog_fields({"recommendation": k, "code": c, "bar": b, "college_can_correct": k == "A"})
          for k, (c, b) in B.NOT_IN_CATALOG.items()}
check(all(set(f) <= {"not_in_catalog", "bar", "flags", "college_can_correct"} for f in fields.values())
      and not any("status" in k or "teachout" in k.lower() for f in fields.values() for k in f)
      and not any("teachout" in c for c, _ in B.NOT_IN_CATALOG.values())
      and fields["A"]["flags"] == ["likely_discontinued"] and fields["A"].get("college_can_correct") is True
      and fields["B"]["flags"] == ["not_in_current_catalog"] and "college_can_correct" not in fields["B"]
      and fields["C"]["flags"] == ["not_in_current_catalog_verify"] and "college_can_correct" not in fields["C"]
      and all(f["bar"] <= 25 for f in fields.values())
      and all(B.FLAG_WORDS[c] for c, _ in B.NOT_IN_CATALOG.values()),
      "a flag and a low bar, never a status or a Teachout; A alone says the college can correct it: %r" % fields)
A1 = next(p for p in NIC_FILE["programs"] if p["recommendation"] == "A")
C1 = next(p for p in NIC_FILE["programs"] if p["recommendation"] == "C")
tmp = tempfile.mkdtemp()
try:
    for p in (A1, C1):
        if not os.path.isdir(os.path.join(tmp, p["slug"])):
            write(tmp, p["slug"], p["college"], {}, {})
        d = os.path.join(tmp, p["slug"])
        json.dump([{"control_number": p["cn"], "title": p["title"], "method": "not_found", "source": None}],
                  open(os.path.join(d, "sources.json"), "w"))
    committed = G.read_committed(tmp)
    universe = [{"college": p["college"], "control_number": p["cn"]} for p in (A1, C1)]
    r = G.census(universe, committed, None, {}, None, parked={})
    rows = {g["control_number"]: g for g in r["programs"]}
    check(r["universe"] == 2 and r["gap"] == 2 and rows[A1["cn"]]["flags"] == ["likely_discontinued"]
          and rows[A1["cn"]]["bar"] == 10 and rows[A1["cn"]]["college_can_correct"] is True
          and rows[C1["cn"]]["flags"] == ["not_in_current_catalog_verify"]
          and "college_can_correct" not in rows[C1["cn"]]
          and not any("status" in k for g in rows.values() for k in g)
          and r["not_in_catalog_round"]["in_gap"] == {"A": 1, "C": 1}
          and r["not_in_catalog_round"]["programs"] == {"A": 27, "B": 49, "C": 309},
          "the census keeps each in the gap and the universe, flagged with its low bar, its cause and lever as "
          "before: %r" % {cn: {k: g[k] for k in ("cause", "lever", "flags", "bar")} for cn, g in rows.items()})
    r0 = G.census(universe, committed, None, {}, None, parked={}, not_in_catalog={})
    check(r0["gap"] == 2 and [{k: v for k, v in g.items() if k not in ("not_in_catalog", "bar", "flags",
                                                                          "college_can_correct")}
                              for g in r["programs"]] == r0["programs"],
          "the round changes nothing on a row beyond its flag, bar and letter")
finally:
    shutil.rmtree(tmp)

print("\n%d checks, %d failures" % (checks[0], len(failures)))
sys.exit(1 if failures else 0)
