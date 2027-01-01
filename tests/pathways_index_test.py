"""The published list of programs the CPL Pathways front page opens on (kb/_build_pathways_index.py)."""
import contextlib
import datetime as dt
import io
import json
import os
import re
import sys
import tempfile
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _build_pathways_index as b  # noqa: E402

results = []


def check(name, ok, why=""):
    results.append(bool(ok))
    print("%s  %s%s" % ("PASS" if ok else "FAIL", name, "" if ok else "  [%s]" % (why,)))


TABLE = [{"college": c, "control_number": "%05d" % n, "program_title": 'Welding "A", %s' % n, "award": "A.S. Degree" if n % 2 else None,
          "bar": 40 + n % 60 if n % 7 else None, "counts": {"here": 1, "adopt": 2, "courses": 9, "consider": 3} if n % 5 else None}
         for c in ("Alpha College", "Beta, College", 'Gamma "G" College') for n in range(1, 501)]


def table(rows, total=None):
    """Answers as the table would: the filter, the order, the page size."""
    asked = []

    def get(path, count=False):
        q = dict(urllib.parse.parse_qsl(path.partition("?")[2]))
        asked.append(q)
        got = rows
        if "or" in q:
            c, n = [json.loads(v) for v in re.fullmatch(r'\(college\.gt\.(".*"),control_number\.gt\.(".*")\)', q["or"]).groups()]
            assert q["college"] == "gte." + c
            got = [r for r in rows if r["college"] >= c and (r["college"] > c or r["control_number"] > n)]
        return got[:int(q["limit"])], (len(rows) if total is None else total) if count else None
    get.asked = asked
    return get


g = table(TABLE)
rows = b.read_rows(g)
check("every row is read once, across pages and colleges whose names hold a comma or a quote", rows == TABLE, len(rows))
check("and a full last page asks once more, then stops", len(g.asked) == 4, len(g.asked))
for name, bad in (("short of the table's own count", table(TABLE[:499], 1500)), ("with no row at all", table([])),
                  ("with one program twice", table(TABLE[:400] + TABLE[:1]))):
    try:
        b.read_rows(bad)
        check("⭐ a read %s publishes nothing" % name, False)
    except ValueError:
        check("⭐ a read %s publishes nothing" % name, True)

p = b.pack(TABLE, [{"college": "Alpha College", "catalog_platform": "Acalog"}], "2026-12-27T14:00:00Z")
back = [{"college": p["colleges"][r[0]], "control_number": r[1], "program_title": r[2], "award": p["awards"][r[3]] or None, "bar": p["bars"][i],
         "counts": dict(zip(b.COUNTS, r[5:])) or None} for i, r in enumerate(p["rows"])]
check("⭐ the file gives back every row as the table held it, each with its confidence", back == TABLE)
check("⭐ no row says a person confirmed it (Sam, 2026-12-30), and the read never asks", all(r[4] == 0 for r in p["rows"]) and "checked" not in b.SELECT)
check("a program with no counts says so, and is never shown as zero", p["counted"] == 1200 and [len(r) for r in p["rows"][:5]] == [9, 9, 9, 9, 5], p["counted"])

# What no row can say, marked once at the publish (Sam, 2026-11-28), so no page holds a rule of its own.
SF, thin, field = "City College of San Francisco", {"code": "low_course_match", "words": "Few of its courses  match."}, {"code": "low_confidence", "words": "Low confidence."}
row = lambda n, t, **more: dict({"college": SF, "control_number": n, "program_title": t, "award": "Certificate", "counts": {"here": 0, "adopt": 1, "consider": 0, "courses": 4}}, **more)
lost = lambda n, t, bar=20, award="A.A. Degree": {"college": SF, "control_number": n, "program_title": t, "award": award, "bar": bar, "words": "Not in the current catalog."}
SEEN = [row("31602", "CCSF High School Diploma", bar=100, flags=[]), row("45768", "Cal-GETC: California General Education Transfer Curriculum", bar=60, flags=[thin]),
        row("45900", "Welding", bar=b.LOW_UNDER - 1, flags=[field, thin]), row("45901", "Baking", bar=b.LOW_UNDER, flags=[thin]), row("45902", "Drafting", bar=5, flags=None), row("45903", "Not scored yet")]
m = b.pack(SEEN, [], "2026-12-28T14:00:00Z", [lost("05440", "Finance"), lost("45900", "Welding"), lost("05441", ""), lost("05439", "Dance", 10, "")])
named = lambda k: [m["rows"][r[0] if isinstance(r, list) else r][1] for r in m[k]]
check("⭐ San Francisco's Cal-GETC (45768) is marked a general education pattern", named("ge") == ["45768"], named("ge"))
check("⭐ and its high school diploma (31602) is a program like any other", "31602" not in named("ge") and len(m["rows"]) == m["n"] == 6)
check("⭐ so is a high school equivalency whose title says general education, as Pasadena's 33410 does", [t for t in (
    "GENERAL EDUCATION DIPLOMA", "General Education Development (GED)", "CSU General Education Breadth", "IGETC", "UC 7 Course Pattern", "Biology UC Pathway") if b.ge_pattern(t)]
      == ["CSU General Education Breadth", "IGETC", "UC 7 Course Pattern"])
check("⭐ a record under the display build's own line for low confidence carries its bar and what its checks found", [[m["rows"][r[0]][1], r[1], [m["flags"][f] for f in r[2]]] for r in m["low"]]
      == [["45768", 60, ["Few of its courses match."]], ["45900", b.LOW_UNDER - 1, ["Low confidence.", "Few of its courses match."]], ["45902", 5, []]], m["low"])
hand = {"code": "hand_filed_low_confidence", "words": "Filed by hand at a confidence under 80."}
h = b.pack([row("05862", "Welding", bar=70, flags=[hand, thin]), row("05730", "Child Development", bar=79, flags=[thin]), row("20441", "Early Childhood", bar=None, flags=[hand])], [], "2026-12-28T14:00:00Z")
check("⭐ a record filed by hand under 80 is low too, at a bar of 70 (Allan Hancock's 05862), and one at 79 without that flag is not (Sam, 2026-12-28)",
      [[h["rows"][r[0]][1], r[1], [h["flags"][f] for f in r[2]]] for r in h["low"]] == [["05862", 70, [hand["words"], "Few of its courses match."]]], h["low"])
check("and the flag is the confidence bar's own, handed to the page beside the line", h["low_codes"] == [b.B.READER_LOW] == ["hand_filed_low_confidence"])
check("and the line is the display build's, where it stops calling a score low", m["low_under"] == b.LOW_UNDER and "low_confidence" in b.D.load_band_flags(b.LOW_UNDER - 1) and "low_confidence" not in b.D.load_band_flags(b.LOW_UNDER))
check("⭐ a program its college's catalog does not print is listed with its bar and its flag, and is in no count", [[m["colleges"][r[0]], r[1], r[2], m["awards"][r[3]], r[4], m["flags"][r[5]]] for r in m["absent"]]
      == [[SF, "05439", "Dance", "", 10, "Not in the current catalog."], [SF, "05440", "Finance", "A.A. Degree", 20, "Not in the current catalog."]] and m["counted"] == 6, m["absent"])
gone = b.absent_programs()
check("⭐ on the committed rounds: every one has a college, a low bar and a sentence that says why", len(gone) > 500 and all(g["college"] and g["control_number"] and 0 <= g["bar"] < b.LOW_UNDER and g["words"].endswith(".") for g in gone), len(gone))
check("and none says it is taught out, or speaks of a count it is not in", not [g for g in gone if re.search(r"teach\s*-?out|in the count", g["words"], re.I)])
letters = [v["recommendation"] for v in b.B.not_in_catalog_round().values()]
twice = sum(x in b.B.DUPLICATE_LETTERS for x in letters)
check("a second listing of a program already collected is not one of them", twice > 0 and len(gone) == len(letters) - twice, (twice, len(gone), len(letters)))

now = dt.datetime(2026, 12, 27, 14, 30, tzinfo=dt.timezone.utc)
check("the published copy is kept for an hour", b.fresh(p, now) and not b.fresh(p, now + dt.timedelta(minutes=31)))
check("and never when it is broken, short or from the future", not any(b.fresh(x, now) for x in (None, {}, dict(p, n=9), dict(p, at="soon"), dict(p, at="2026-12-28T00:00:00Z"))))
check("⭐ nor when it was written before the marks, so the first publish after they landed carries them", not any(b.fresh({k: v for k, v in p.items() if k != gone_key}, now) for gone_key in ("ge", "low", "low_codes", "absent", "flags")))

url, key = b.page_key()
js = open(os.path.join(ROOT, "cpl_pathways.js"), encoding="utf-8").read()
check("it reads with the page's own public key", url.startswith("https://") and key in open(os.path.join(ROOT, "cpl_api.js"), encoding="utf-8").read())
check("the page reads the row in the order the file writes it", "counts = { here: r[5], adopt: r[6], consider: r[7], courses: r[8] }" in js and b.COUNTS == ("here", "adopt", "consider", "courses"))
check("⭐ and each list of marks, by its key and its own order", all(line in js for line in (
    "(f.ge || []).forEach(function (i) { index[i].ge = true; });",
    "(f.low || []).forEach(function (r) { index[r[0]].low = { bar: r[1], says: words(r[2]) }; });",
    "under: f.low_under || 0, codes: f.low_codes || []",
    'college: f.colleges[r[0]], control: r[1], title: shownTitle(r[2]), award: f.awards[r[3]] || "", bar: r[4], says: words([r[5]])')))
yml = open(os.path.join(ROOT, ".github/workflows/pages.yml"), encoding="utf-8").read()
line = next((x for x in yml.splitlines() if "_build_pathways_index.py --out" in x), "")
check("⭐ a failed list never stops a publish", "_site/kb/status/pathways_index.json" in line and "|| echo" in line, line)

# The same course at other colleges, cut from the members file into one small file per subject code.
one = lambda c, n, t="Lead Hazard", u=2: {"c": c, "n": n, "t": t, "u": u}
cut = b.shared({"generated_at": "2026-12-28 09:28", "colleges": ["Cerritos College", "San Jose City College ", "CaÃ±ada College", "Gamma College", "Gamma College Credit"], "members": {
    "INDT M1152": [one(0, "IWAP 40.11"), one(0, "IWAP 41.03"), one(0, "IWAP 41.05"), one(0, "IWAP 41.06")],
    "INDT M1149": [one(1, "Ironworker Apprenticeship (IRON) 160", "Lead  Hazard,\nFirst Aid", 1.5), one(0, "IWAP 40.63"), one(0, "IWAP 40.63"), one(2, "IW 9", "Lead Hazard", 0)],
    "WELD M1": [one(3, "WELD 1"), one(4, "WELD 801")], "CHEM 150, CHEM 160 S": [one(0, "CHEM 1"), one(1, "CHEM 1A")]}})
check("⭐ a shared ID that one college alone uses is no match, however many of its courses are on it", "INDT M1152" not in cut["INDT"]["courses"], cut["INDT"])
check("⭐ and a college's credit and noncredit lists are one college", cut["WELD"]["courses"] == {} and cut["WELD"]["colleges"] == [], cut["WELD"])
check("each course once, its college, its code and its title as a reader knows them", cut["INDT"]["colleges"] == ["Cañada College", "Cerritos College", "San Jose City College"]
      and cut["INDT"]["courses"]["INDT M1149"] == [[0, "IW 9", "Lead Hazard", None], [1, "IWAP 40.63", "Lead Hazard", 2], [2, "IRON 160", "Lead Hazard, First Aid", 1.5]], cut["INDT"])
check("an ID that joins two numbers sits under its subject", list(cut["CHEM"]["courses"]) == ["CHEM 150, CHEM 160 S"], cut["CHEM"])
raw = b.read_members()
live, at_two = b.shared(raw), {k for k, v in raw["members"].items() if len({b.college_name(raw["colleges"][m["c"]]) for m in v}) > 1}
check("⭐ on the live file: the cut holds every shared ID two or more colleges use, and no other", {k for f in live.values() for k in f["courses"]} == at_two and len(at_two) > 5000, len(at_two))
check("no college name in it is garbled or trails off", not [c for f in live.values() for c in f["colleges"] if "Ã" in c or c != c.strip() or c.endswith("Credit")])

with tempfile.TemporaryDirectory() as d:
    out, b.reader = os.path.join(d, "site", "list.json"), lambda *a: (_ for _ in ()).throw(OSError("no database"))
    try:
        b.main(["--out", out])
    except OSError:
        pass
    cuts = os.listdir(os.path.join(d, "site", "shared_courses"))
    check("⭐ a list that fails still leaves the cut, one file for every subject", not os.path.exists(out) and len(cuts) == len(live) > 300, len(cuts))
    big = max(os.path.getsize(os.path.join(d, "site", "shared_courses", f)) for f in cuts)
    check("and no visitor loads much: the largest is under 400 KB of the file's 14 MB", big < 400_000, big)

with tempfile.TemporaryDirectory() as d:
    kept, out = os.path.join(d, "kept.json"), os.path.join(d, "a", "out.json")
    at = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    json.dump(dict(p, at=at), open(kept, "w"))
    b.reader = lambda *a: (_ for _ in ()).throw(AssertionError("asked the database"))
    check("a copy under an hour old is written through with no read", b.main(["--out", out, "--keep", "file://" + kept]) == 0 and json.load(open(out))["at"] == at)
    b.read_members, said = lambda *a: {}, io.StringIO()
    with contextlib.redirect_stdout(said):
        done = b.main(["--out", out, "--keep", "file://" + kept])
    check("and a cut that fails is said and never stops the list", done == 0 and json.load(open(out))["at"] == at and "Shared courses not cut" in said.getvalue(), said.getvalue())

print("%d/%d checks passed: the published list of programs" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
