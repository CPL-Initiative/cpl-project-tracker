"""Every cpl_memory INSERT in kb/migrations/ fits the live table's CHECK constraints.

COBIx on #4550 (Dec 10, 2026): a 635-character summary in
kb/migrations/2026-12-10_cobix_4478_cpl_memory_rows.sql would have failed the whole
file in supabase-migrate.yml on main, the same failure as the Dec 7 showcase Library
rows v1. tests/migration_declared_rows_test.py checks the header only, so this test
reads each tuple's literals and holds them to the caps, which mirror
cpl_memory's live CHECK constraints (read 2026-12-10):

  summary 1-400 chars, detail <= 4000, source <= 500, scope <= 120,
  kind / status / confidence / org / visibility in their lists.

Run: python3 tests/cpl_memory_insert_caps_test.py
"""
import glob
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

MAX_LEN = {"summary": 400, "detail": 4000, "source": 500, "scope": 120}
MIN_LEN = {"summary": 1}
ALLOWED = {
    "kind": {"fact", "pitfall", "opportunity", "risk", "wishlist", "question", "decision", "milestone", "procedure"},
    "status": {"proposed", "verified", "stale", "superseded"},
    "confidence": {"low", "medium", "high"},
    "org": {"cpl", "ci", "cip", "gr", "shared"},
    "visibility": {"internal", "public"},
}

# Files that broke a cap before this test existed. Each already ran (or failed and was
# superseded by a later file) and the runner never applies a file twice, so the test
# names them rather than letting them hide a new one. Shrink-only: never add a file here;
# fix the new file instead.
HISTORICAL = {
    "2026-11-17_s672_cpl_memory_rows.sql",
    "2026-11-17_s674_cpl_memory_rows.sql",
    "2026-12-08_s780_innovation_showcase_library.sql",  # the Dec 7 showcase rows v1, superseded
}

INSERT_RE = re.compile(r"insert\s+into\s+(?:public\.)?cpl_memory\s*\(([^)]*)\)\s*values\s*", re.I)


def strip_comments(sql):
    out, i, n, q = [], 0, len(sql), False
    while i < n:
        c = sql[i]
        if q:
            out.append(c)
            if c == "'":
                if i + 1 < n and sql[i + 1] == "'":
                    out.append("'")
                    i += 1
                else:
                    q = False
        elif c == "'":
            q = True
            out.append(c)
        elif sql.startswith("--", i):
            j = sql.find("\n", i)
            i = n if j < 0 else j
            continue
        else:
            out.append(c)
        i += 1
    return "".join(out)


def read_tuples(sql, pos):
    """Parse ( ... ), ( ... ) from pos; each value is a str literal or None for an expression."""
    tuples, n, i = [], len(sql), pos
    while True:
        while i < n and sql[i] in " \t\r\n,":
            i += 1
        if i >= n or sql[i] != "(":
            return tuples
        i += 1
        vals, depth, cur, lit, is_lit = [], 0, [], None, False
        while i < n:
            c = sql[i]
            if c == "'":
                j, buf = i + 1, []
                while j < n:
                    if sql[j] == "'":
                        if j + 1 < n and sql[j + 1] == "'":
                            buf.append("'")
                            j += 2
                            continue
                        break
                    buf.append(sql[j])
                    j += 1
                s = "".join(buf)
                if depth == 0 and not "".join(cur).strip():
                    lit, is_lit = s, True
                else:
                    is_lit = False
                cur.append("'" + s + "'")
                i = j + 1
                continue
            if c in "([":
                depth += 1
            elif c in ")]":
                if depth == 0:
                    vals.append(lit if is_lit and "".join(cur).strip().startswith("'") and "".join(cur).strip().endswith("'") else None)
                    i += 1
                    break
                depth -= 1
            elif c == "," and depth == 0:
                vals.append(lit if is_lit and "".join(cur).strip().startswith("'") and "".join(cur).strip().endswith("'") else None)
                cur, lit, is_lit = [], None, False
                i += 1
                continue
            cur.append(c)
            i += 1
        tuples.append(vals)


def problems_in(sql):
    sql = strip_comments(sql)
    out = []
    for m in INSERT_RE.finditer(sql):
        cols = [c.strip().lower() for c in m.group(1).split(",")]
        for t in read_tuples(sql, m.end()):
            if len(t) != len(cols):
                out.append("a tuple has %d values for %d columns" % (len(t), len(cols)))
                continue
            row = dict(zip(cols, t))
            slug = row.get("slug") or "?"
            for col, cap in MAX_LEN.items():
                v = row.get(col)
                if isinstance(v, str) and len(v) > cap:
                    out.append("%s: %s is %d characters (cap %d)" % (slug, col, len(v), cap))
            for col, lo in MIN_LEN.items():
                v = row.get(col)
                if isinstance(v, str) and len(v) < lo:
                    out.append("%s: %s is empty" % (slug, col))
            for col, ok in ALLOWED.items():
                v = row.get(col)
                if isinstance(v, str) and v not in ok:
                    out.append("%s: %s %r is not allowed" % (slug, col, v))
    return out


def main():
    fails = 0
    # The checker catches what it should.
    bad = ("insert into public.cpl_memory (slug,kind,summary,detail,status) values "
           "('a','fact','" + "x" * 401 + "',null,'verified'),('b','note','ok',null,'verified'),"
           "('c','fact','it''s fine',null,'proposed') on conflict (slug) do nothing;")
    got = problems_in(bad)
    if not (any("a: summary is 401" in p for p in got) and any("b: kind 'note'" in p for p in got) and len(got) == 2):
        print("FAIL self-check:", got)
        fails += 1
    nested = "insert into cpl_memory (slug,summary,tags,verified_at) values ('d','short, (with) commas',array['x','y'],now());"
    if problems_in(nested):
        print("FAIL nested values misparsed:", problems_in(nested))
        fails += 1
    # Every migration in the repo.
    files = sorted(glob.glob(os.path.join(ROOT, "kb", "migrations", "*.sql")))
    checked = 0
    for f in files:
        if os.path.basename(f) in HISTORICAL:
            continue
        sql = open(f, encoding="utf-8").read()
        if not INSERT_RE.search(strip_comments(sql)):
            continue
        checked += 1
        for p in problems_in(sql):
            print("FAIL %s: %s" % (os.path.relpath(f, ROOT), p))
            fails += 1
    missing = [h for h in HISTORICAL if not os.path.exists(os.path.join(ROOT, "kb", "migrations", h))]
    if missing:
        print("FAIL HISTORICAL names files that are gone; drop them:", missing)
        fails += 1
    print("checked %d migration file(s) with cpl_memory inserts (%d historical skipped)" % (checked, len(HISTORICAL)))
    if fails:
        print("%d problem(s)" % fails)
        sys.exit(1)
    print("ok")


if __name__ == "__main__":
    main()
