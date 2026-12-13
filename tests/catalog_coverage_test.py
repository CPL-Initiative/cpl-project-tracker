#!/usr/bin/env python3
"""The catalog data coverage figure (kb/_catalog_coverage.py; Sam, 2026-12-06: "pool every item statewide").

No network. What it guards, each a way the Colleges and catalogs card could mislead:
  (1) over the frozen rows of December 6 (tests/fixtures/catalog_coverage_2026-12-06.json, from the committed
      commons_data.json live block and the live gap census on main; no college set-aside in them), the headline
      reads 110,221 of 215,736, field by field: programs 17,982 of 17,982 with a tail of 2,300 set aside (Sam,
      2026-12-13; 218,036 and 20,282 before it, which (8) still reads with the rule off), program outcomes 14,827 of 20,282,
      course SLOs 41,868 of 88,736, course objectives 35,544 of 88,736, and its split (Sam, 2026-12-09);
  (2) the five weakest colleges, weakest first, are those of that day;
  (3) the college rows sum back to the headline, with no statewide-only line;
  (4) the programs field statewide is complete plus gap noted, the Programs card's own figure (15,779 + 2,203);
  (5) without a live census the programs field and the headline read null (TBA), never a zero;
  (6) a program set aside, college to confirm (Sam, 2026-12-09, #4478), leaves its college's programs and program
      outcomes needed, from the census's set_aside block or, before it, from the rounds' letters A and D;
  (8) the tail (Sam, 2026-12-13: "Re-base the Collect headline target to 88.9% collected with gaps noted and the tail
      set aside"): a college's programs needed is what it has collected, its tail is counted beside it, program
      outcomes keep their target, and with the rule off the December 9 target comes back;
  (7) the builder files the block in commons_data.json from this tree's files, and its figures agree with the
      live census beside it (its passing and collected with gaps).

Run from the repo root: python3 tests/catalog_coverage_test.py
"""
import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _catalog_coverage as CC  # noqa: E402

FIX = os.path.join(ROOT, "tests", "fixtures", "catalog_coverage_2026-12-06.json")
fails = []


def check(name, ok, got=None):
    print(("ok   " if ok else "FAIL ") + name + ("" if ok or got is None else "  (got %r)" % (got,)))
    if not ok:
        fails.append(name)


F = json.load(open(FIX, encoding="utf-8"))
rows = [dict(zip(F["fields"], r)) for r in F["rows"]]
B = CC.block(rows, F["connected"], F["colleges"])
S = B["statewide"]

# (1)
check("(1) the headline reads 110,221 of 215,736 (no typed COCI-only subtraction; the tail of 2,300 set aside)", (S["collected"], S["needed"]) == (110221, 215736), (S["collected"], S["needed"]))
check("(1) 51 percent", round(100 * S["collected"] / S["needed"]) == 51, S["share"])
want = {"programs": (17982, 17982), "plos": (14827, 20282), "slos": (41868, 88736), "objectives": (35544, 88736)}
got = {k: (S["fields"][k]["collected"], S["fields"][k]["needed"]) for k in CC.FIELDS}
check("(1) the four fields", got == want, got)
check("(1) 118 of 118 colleges connected", (S["connected"], S["colleges"]) == (118, 118), (S["connected"], S["colleges"]))
check("(1) the split: catalog items and course outline items (Sam, 2026-12-09)",
      S["split"] == {"catalog": {"needed": 38264, "collected": 32809}, "outlines": {"needed": 177472, "collected": 77412}}, S["split"])

# (2)
five = [c["name"] for c in B["colleges"][:5]]
check("(2) the five weakest colleges", five == ["El Camino College", "Hartnell College", "College of San Mateo",
                                                "Victor Valley College", "Taft College"], five)
shares = [c["share"] for c in B["colleges"] if c["share"] is not None]
check("(2) weakest first throughout", shares == sorted(shares))
check("(2) one row per college", len(B["colleges"]) == 118 and len({c["id"] for c in B["colleges"]}) == 118)

# (3)
check("(3) the rows' collected sum to the headline", sum(c["collected"] for c in B["colleges"]) == S["collected"])
check("(3) the rows' needed sum to the headline, with no statewide-only line",
      sum(c["needed"] for c in B["colleges"]) == S["needed"] and "coci_only" not in S)
check("(3) each row is its four fields", all(c["needed"] == sum(c["fields"][k]["needed"] for k in CC.FIELDS)
                                            and c["collected"] == sum(c["fields"][k]["collected"] for k in CC.FIELDS)
                                            for c in B["colleges"]))

# (4)
P = S["fields"]["programs"]
check("(4) programs collected = complete + gap noted (15,779 + 2,203)", (P["complete"], P["gaps_noted"]) == (15779, 2203)
      and P["complete"] + P["gaps_noted"] == P["collected"], P)

# (5)
nocen = [dict(r, gap=None, gaps_noted=None, discontinued=None) for r in rows]
N = CC.block(nocen)
check("(5) no live census: headline TBA", N["statewide"]["needed"] is None and N["statewide"]["collected"] is None and N["basis"] is None)
check("(5) no live census: no complete count", N["statewide"]["fields"]["programs"]["complete"] is None)
check("(5) no live census: no split", N["statewide"]["split"]["catalog"]["needed"] is None)

# (6) set aside, college to confirm (Sam, 2026-12-09, r-set-aside-not-in-catalog-ad-sam-2026-12-09)
one = dict(rows[0], set_aside=5)
c1, c0 = CC.college(one), CC.college(rows[0])
check("(6) a college's set-aside leaves its programs and program outcomes needed",
      c1["fields"]["programs"]["needed"] == c0["fields"]["programs"]["needed"] - 5
      and c1["fields"]["plos"]["needed"] == c0["fields"]["plos"]["needed"] - 5
      and c1["fields"]["slos"] == c0["fields"]["slos"], (c1["fields"], c0["fields"]))
check("(6) the set-aside is never collected: collected = active - set aside - gap - discontinued",
      c1["fields"]["programs"]["collected"] == one["active"] - 5 - one["gap"] - (one.get("discontinued") or 0))
S6 = CC.block([one] + rows[1:])["statewide"]
check("(6) statewide carries the set-aside count, and the rows still sum to the headline",
      S6["set_aside"] == 5 and S6["fields"]["programs"]["set_aside"] == 5
      and S6["needed"] == S["needed"] - 10, (S6["set_aside"], S6["needed"]))
# (8) the tail set aside (Sam, 2026-12-13, r-collect-tail-set-aside-sam-2026-12-13)
check("(8) statewide: the tail is 2,300, the programs still listed by the census, and active = needed + set aside + tail",
      S["tail"] == 2300 and S["fields"]["programs"]["tail"] == 2300 and S["tail_ruling"] == CC.TAIL_RULING
      and sum(r["active"] for r in rows) == S["fields"]["programs"]["needed"] + S["set_aside"] + S["tail"], S.get("tail"))
check("(8) each college's programs needed is what it collected, and its tail is its census gap",
      all(c["fields"]["programs"]["needed"] == c["fields"]["programs"]["collected"] for c in B["colleges"])
      and sum(c["fields"]["programs"]["tail"] for c in B["colleges"]) == 2300)
check("(8) program outcomes keep their target: Active programs less those set aside, college to confirm",
      S["fields"]["plos"]["needed"] == sum(r["active"] for r in rows) - S["set_aside"])
check("(8) no share is typed in: the source holds no 88.9", "88.9" not in open(os.path.join(ROOT, "kb", "_catalog_coverage.py"), encoding="utf-8").read().split("TAIL_SET_ASIDE = True")[1])
CC.TAIL_SET_ASIDE = False
S8 = CC.block(rows)["statewide"]
CC.TAIL_SET_ASIDE = True
check("(8) with the rule off the December 9 target comes back: 110,221 of 218,036, programs 17,982 of 20,282",
      (S8["collected"], S8["needed"]) == (110221, 218036) and S8["fields"]["programs"]["needed"] == 20282
      and S8["tail"] == 0 and S8["tail_ruling"] is None, (S8["needed"], S8["tail"]))
src = open(os.path.join(ROOT, "kb", "_catalog_coverage.py"), encoding="utf-8").read()
check("(6) no typed COCI-only constant is read or restated", "PROGRAM_RECORDS_JS" not in src and "def coci_only" not in src)
cols = [{"id": 1, "name": "A College", "slug": "a"}, {"id": 2, "name": "B College", "slug": "b"}]
live = {"colleges": {"1": {"programs": {"active": 10}}, "2": {"programs": {"active": 4}}}}
old = {"programs_by_college": {"A College": {"111": "x", "222": "y", "333": "z"}, "B College": {"444": "x"}}}
res = {"A College": 1, "B College": 2}.get
R1 = CC.rows_from(cols, live, old, res, {("a", "111"), ("a", "222"), ("b", "999")})
check("(6) a census with no set_aside block: the rounds' letters A and D leave its gap",
      [(r["gap"], r["set_aside"]) for r in R1] == [(1, 2), (1, 0)], R1)
new = dict(old, programs_by_college={"A College": {"333": "z"}, "B College": {"444": "x"}},
           set_aside={"programs": 2, "members": [{"college": "A College", "control_number": "111"},
                                                 {"college": "A College", "control_number": "222"}]})
R2 = CC.rows_from(cols, live, new, res, {("a", "111"), ("a", "222")})
check("(6) a census with the block: its members are the set-aside, and the gap is its own",
      [(r["gap"], r["set_aside"]) for r in R2] == [(1, 2), (1, 0)], R2)
check("(6) either way the programs collected agree",
      [CC.college(r)["fields"]["programs"]["collected"] for r in R1] == [CC.college(r)["fields"]["programs"]["collected"] for r in R2] == [7, 3])

# (7)
spec = importlib.util.spec_from_file_location("build_cdd", os.path.join(ROOT, "kb", "_build_commons_data_status.py"))
bm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bm)
d = bm.build(ROOT)
cc = d.get("catalog_coverage") or {}
cs = cc.get("statewide") or {}
check("(7) the builder files catalog_coverage", bool(cc) and len(cc.get("colleges") or []) == len(d["colleges"]))
if cc.get("basis") == "live":
    lc = json.load(open(os.path.join(ROOT, bm.CENSUS), encoding="utf-8"))
    chk = (lc["passing"], (lc.get("collected_with_gaps") or {}).get("programs", 0))
    pf = cs["fields"]["programs"]
    check("(7) programs agree with the live census (passing, collected with gaps)",
          (pf["complete"], pf["gaps_noted"]) == chk, (pf, chk))
    check("(7) the built rows sum to the built headline",
          sum(x["collected"] for x in cc["colleges"]) == cs["collected"]
          and sum(x["needed"] for x in cc["colleges"]) == cs["needed"])
    check("(7) the set-aside leaves the programs needed", cs["fields"]["programs"]["needed"]
          == sum(x["fields"]["programs"]["needed"] + x["fields"]["programs"]["set_aside"] for x in cc["colleges"]) - cs["set_aside"]
          and isinstance(cs["set_aside"], int) and cs["set_aside"] > 0, cs["set_aside"])
    check("(7) the tail is the census's gap, and the programs target is what is collected",
          cs["tail"] == lc["gap"] and pf["needed"] == pf["collected"] == chk[0] + chk[1], (cs.get("tail"), lc["gap"], pf))
    check("(7) connected is the colleges with a collected catalog", cs["connected"] == d["statewide"]["harvested"])

print("\n%d failed" % len(fails) if fails else "\nall passed")
sys.exit(1 if fails else 0)
