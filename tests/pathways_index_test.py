"""The published list of programs the CPL Pathways front page opens on (kb/_build_pathways_index.py)."""
import datetime as dt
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
          "checked": n == 7, "counts": {"here": 1, "adopt": 2, "courses": 9, "consider": 3} if n % 5 else None}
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
back = [{"college": p["colleges"][r[0]], "control_number": r[1], "program_title": r[2], "award": p["awards"][r[3]] or None, "checked": bool(r[4]),
         "counts": dict(zip(b.COUNTS, r[5:])) or None} for r in p["rows"]]
check("⭐ the file gives back every row as the table held it", back == TABLE)
check("a program with no counts says so, and is never shown as zero", p["counted"] == 1200 and [len(r) for r in p["rows"][:5]] == [9, 9, 9, 9, 5], p["counted"])

now = dt.datetime(2026, 12, 27, 14, 30, tzinfo=dt.timezone.utc)
check("the published copy is kept for an hour", b.fresh(p, now) and not b.fresh(p, now + dt.timedelta(minutes=31)))
check("and never when it is broken, short or from the future", not any(b.fresh(x, now) for x in (None, {}, dict(p, n=9), dict(p, at="soon"), dict(p, at="2026-12-28T00:00:00Z"))))

url, key = b.page_key()
js = open(os.path.join(ROOT, "cpl_pathways.js"), encoding="utf-8").read()
check("it reads with the page's own public key", url.startswith("https://") and key in js)
check("the page reads the row in the order the file writes it", "counts = { here: r[5], adopt: r[6], consider: r[7], courses: r[8] }" in js and b.COUNTS == ("here", "adopt", "consider", "courses"))
yml = open(os.path.join(ROOT, ".github/workflows/pages.yml"), encoding="utf-8").read()
line = next((x for x in yml.splitlines() if "_build_pathways_index.py --out" in x), "")
check("⭐ a failed list never stops a publish", "_site/kb/status/pathways_index.json" in line and "|| echo" in line, line)

with tempfile.TemporaryDirectory() as d:
    kept, out = os.path.join(d, "kept.json"), os.path.join(d, "a", "out.json")
    at = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    json.dump(dict(p, at=at), open(kept, "w"))
    b.reader = lambda *a: (_ for _ in ()).throw(AssertionError("asked the database"))
    check("a copy under an hour old is written through with no read", b.main(["--out", out, "--keep", "file://" + kept]) == 0 and json.load(open(out))["at"] == at)

print("%d/%d checks passed: the published list of programs" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
