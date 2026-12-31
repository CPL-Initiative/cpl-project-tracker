"""Citrus College's Cal-GETC (45031) and Public Works Administration (11244) hold their own pages (S881).

Sam, December 30, 2026, on Citrus's Cal-GETC in CPL Pathways: "is the gap becasue we haven't been able to access the
courseleaf catalog and we have the current data from coci?" It was not. The catalog opens. The read of October had opened the
associate degree's own pattern, Option I, where the certificate names Option II, and its note said so.

THE FAILURE MODE. A record that cites another page and holds no course, so a student sees an empty program. Each check reads
the page's own text (tests/fixtures/citrus_records_s881_pages.json) and fails when a code, a unit or an outcome of the record
is not printed there, when a course the page prints is left out, or when the record cites a page that is not the program's.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_records_read_again as RA  # noqa: E402

PAGES = json.load(open(os.path.join("tests", "fixtures", "citrus_records_s881_pages.json"), encoding="utf-8"))
fails = []


def check(name, ok, said=""):
    print("%s: %s%s" % ("PASS" if ok else "FAIL", name, "" if ok else " | %s" % (said,)))
    if not ok:
        fails.append(name)


def record(cn):
    with open(RA.record_path("citrus", cn), encoding="utf-8") as fh:
        return json.load(fh)


def rows(lines):
    """[(code, title, units)] the pattern's page prints: code, a tab, title, a tab, units."""
    cells = [c.strip() for line in lines for c in line.split(" · ")]
    return [m.groups() for m in (re.match(r"^([A-Z]{2,5} C?\d+[A-Z]*)\t(.+)\t(\d+)$", c) for c in cells) if m]


# Cal-GETC
getc, (cert, pattern) = record("45031"), PAGES["45031"]
printed = rows(pattern["lines"])
units = {c: int(u) for c, _, u in printed}
labs = {c for c, t, _ in printed if t.endswith("(Lab)")}
blocks = getc["record"]["blocks"]
held = [c for b in blocks for c in b["courses"]]
check("the record cites the certificate's own page", getc["source_url"] == cert["url"], getc["source_url"])
check("that page is headed with the certificate and names Option II for the courses",
      cert["title"].startswith("Certificate in Cal-GETC") and "(Cal-GETC): Option II" in " ".join(cert["lines"]))
check("its total is the one the certificate prints", "Total Units 35-44" in cert["lines"][-1]
      and getc["record"]["program"]["total_units"] == {"min": 35, "max": 44}, getc["record"]["program"]["total_units"])
check("every course held is printed on the pattern's page, with its units", all(units.get(c["code"]) == c["units"] for c in held),
      [c for c in held if units.get(c["code"]) != c["units"]][:3])
check("every course the page prints is held", set(units) == {c["code"] for c in held}, sorted(set(units) - {c["code"] for c in held})[:5])
lab_block = [b for b in blocks if "5C" in b["name"]][0]
rest = [b for b in blocks if b is not lab_block]
check("each area holds its own rows, none twice and none lost", sum(len(b["courses"]) for b in rest) == len(printed)
      and all(len({c["code"] for c in b["courses"]}) == len(b["courses"]) for b in blocks), sum(len(b["courses"]) for b in rest))
check("the laboratory list is the courses the page marks (Lab)", {c["code"] for c in lab_block["courses"]} == labs, len(labs))
check("two courses of Area 4, one of every other area", [b["minimum"] for b in blocks] == [1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1], [b["minimum"] for b in blocks])
check("the areas' units add up to the total's lower figure", sum(b["stated"]["min"] for b in blocks) == 34
      and getc["score"]["arithmetic"]["status"] == "equal", getc["score"]["arithmetic"])
cov = getc["score"]["coverage"]
check("it places all but two of the courses the state lists", (cov["placed"], cov["listed"]) == (233, 235) and not cov["unexplained"], cov)
check("the two are the ones the page prints under their older numbers", {"BIOL 105", "BIOL 105H"} <= set(units)
      and {m["code"] for m in getc["record"]["missing_explained"]} == {"BIOL C1000", "BIOL C1000H"}, getc["record"]["missing_explained"])

# Public Works Administration
pwa, (page,) = record("11244"), PAGES["11244"]
text = " ".join(page["lines"])
listed = re.findall(r"(PUB \d{3})[A-Z][A-Za-z ]+?(\d)(?= )", text[text.index("Required courses:"):text.index("Total Units")] + " ")
check("the record cites the program's own page", pwa["source_url"] == page["url"] and page["title"].startswith("Certificate in Public Works Administration"))
check("it holds the six courses the page requires, with their units", [(c["code"], str(c["units"])) for c in pwa["record"]["blocks"][0]["courses"]] == listed
      and len(listed) == 6, listed)
check("they add up to the 18 units the page prints", sum(int(u) for _, u in listed) == 18 and "Total Units18" in text)
outs = pwa["record"]["program"]["outcomes"]
check("its nine outcomes are the page's own words", len(outs) == 9 and all(o in text for o in outs), [o for o in outs if o not in text])

# The batch
path = os.path.join(RA.COLLEGE_DIR, "%s.json" % RA.CITRUS)
man = json.load(open(path, encoding="utf-8"))
recs = man["colleges"]["citrus"]["records"]
check("the batch files these two and matches its manifest", sorted(r["control_number"] for r in recs) == ["11244", "45031"] and RA.check(path) == [], RA.check(path))
check("what each replaced is named for the undo, and the discipline's outcomes with it", all(r["before"]["blob"] and r["before"]["courses"] == 0 for r in recs)
      and set(recs[1]["another_programs"]) == set(recs[1]["before"]["outcomes"]), [r["control_number"] for r in recs])
check("one run posts both", man["colleges"]["citrus"]["extracted_run"] == getc["extracted_run"] == pwa["extracted_run"] == max(p["run"] for v in list(PAGES.values())[1:] for p in v))

print("\n%s" % ("all checks passed" if not fails else "%d failed" % len(fails)))
sys.exit(1 if fails else 0)
