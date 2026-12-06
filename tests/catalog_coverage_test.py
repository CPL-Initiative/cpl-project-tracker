#!/usr/bin/env python3
"""The catalog data coverage figure (kb/_catalog_coverage.py; Sam, 2026-12-06: "pool every item statewide").

No network. What it guards, each a way the Colleges and catalogs card could mislead:
  (1) over the frozen rows of December 6 (tests/fixtures/catalog_coverage_2026-12-06.json, from the committed
      commons_data.json live block and the live gap census on main), the headline reads Sam's 110,221 of 217,323
      (51%), field by field: programs 17,982 of 19,569, program outcomes 14,827 of 20,282, course SLOs 41,868 of
      88,736, course objectives 35,544 of 88,736;
  (2) the five weakest colleges, weakest first, are those of that day;
  (3) the college rows, plus the one statewide COCI-only line, sum back to the headline;
  (4) the programs field statewide is complete plus gap noted, the Programs card's own figure (15,779 + 2,203);
  (5) without a live census the programs field and the headline read null (TBA), never a zero;
  (6) the COCI-only count is read from commons_program_records.js, the one constant, never restated;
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
B = CC.block(rows, F["coci_only"], F["connected"], F["colleges"])
S = B["statewide"]

# (1)
check("(1) the headline reads 110,221 of 217,323", (S["collected"], S["needed"]) == (110221, 217323), (S["collected"], S["needed"]))
check("(1) 51 percent", round(100 * S["collected"] / S["needed"]) == 51, S["share"])
want = {"programs": (17982, 19569), "plos": (14827, 20282), "slos": (41868, 88736), "objectives": (35544, 88736)}
got = {k: (S["fields"][k]["collected"], S["fields"][k]["needed"]) for k in CC.FIELDS}
check("(1) the four fields", got == want, got)
check("(1) 118 of 118 colleges connected", (S["connected"], S["colleges"]) == (118, 118), (S["connected"], S["colleges"]))

# (2)
five = [c["name"] for c in B["colleges"][:5]]
check("(2) the five weakest colleges", five == ["El Camino College", "Hartnell College", "College of San Mateo",
                                                "Victor Valley College", "Taft College"], five)
shares = [c["share"] for c in B["colleges"] if c["share"] is not None]
check("(2) weakest first throughout", shares == sorted(shares))
check("(2) one row per college", len(B["colleges"]) == 118 and len({c["id"] for c in B["colleges"]}) == 118)

# (3)
check("(3) the rows' collected sum to the headline", sum(c["collected"] for c in B["colleges"]) == S["collected"])
check("(3) the rows' needed, less the COCI-only line, sum to the headline",
      sum(c["needed"] for c in B["colleges"]) - S["coci_only"] == S["needed"])
check("(3) each row is its four fields", all(c["needed"] == sum(c["fields"][k]["needed"] for k in CC.FIELDS)
                                            and c["collected"] == sum(c["fields"][k]["collected"] for k in CC.FIELDS)
                                            for c in B["colleges"]))

# (4)
P = S["fields"]["programs"]
check("(4) programs collected = complete + gap noted (15,779 + 2,203)", (P["complete"], P["gaps_noted"]) == (15779, 2203)
      and P["complete"] + P["gaps_noted"] == P["collected"], P)

# (5)
nocen = [dict(r, gap=None, gaps_noted=None, discontinued=None) for r in rows]
N = CC.block(nocen, F["coci_only"])
check("(5) no live census: headline TBA", N["statewide"]["needed"] is None and N["statewide"]["collected"] is None and N["basis"] is None)
check("(5) no live census: no complete count", N["statewide"]["fields"]["programs"]["complete"] is None)
check("(5) no COCI-only constant: headline TBA", CC.block(rows, None)["statewide"]["needed"] is None)

# (6)
c = CC.coci_only(ROOT)
check("(6) the COCI-only count comes from commons_program_records.js", isinstance(c, int) and c > 0, c)
src = open(os.path.join(ROOT, "kb", "_catalog_coverage.py"), encoding="utf-8").read()
check("(6) the builder module restates no COCI-only figure", str(F["coci_only"]) not in src)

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
          and sum(x["needed"] for x in cc["colleges"]) - cs["coci_only"] == cs["needed"])
    check("(7) connected is the colleges with a collected catalog", cs["connected"] == d["statewide"]["harvested"])

print("\n%d failed" % len(fails) if fails else "\nall passed")
sys.exit(1 if fails else 0)
