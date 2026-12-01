#!/usr/bin/env python3
"""A migration's declared row counts agree with the rows it lists, before it merges (S761, COBIx's consolidated list,
PR 18). Sam, 2026-12-01, 3:01 PM PT, relayed by COBIx: "If an INSERT-only load would insert more rows than it
declared, the declared rows still load, and the extra rows never touch the live table." From a literal VALUES file,
rows past the max are a wrong header, so this lint fails the PR instead.

For each kb/migrations/*.sql with a `-- declared-rows:` header, scripts/supabase_migrate.py's count_lint() counts the
literal VALUES rows per table on the runner's own _code() blanking: over a `max` fails; different from an exact N
fails in a file that only inserts; an INSERT ... SELECT is computed, so it declares `max` and names its dry-run receipt
(`-- requires-check-receipt:`). Also the proof line: the runner's --dry on a 148-row `max` fixture prints `max 148`.

Run from repo root: python3 tests/migration_declared_rows_test.py
"""
import glob
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import supabase_migrate as M  # noqa: E402

failures, n = [], [0]


def check(cond, msg):
    n[0] += 1
    print(("  ok   " if cond else "  FAIL ") + msg)
    if not cond:
        failures.append(msg)


INS = "insert into public.s (code, title) values %s on conflict (code) do nothing;"
VALS = lambda k: ", ".join("('C%d', 'it''s (%d); x')" % (i, i) for i in range(k))  # noqa: E731

ok = "-- declared-rows: public.s 3 max\n" + INS % VALS(3)
made = M.count_lint("-- declared-rows: public.newt 2 max\ncreate table newt (code text primary key);\n"
                    "insert into public.newt (code) values ('a'), ('b') on conflict (code) do nothing;")
check(made and "created by this file" in made[0], "a declared count on a table the same file creates fails at review")
check(M.count_lint("-- declared-rows: public.s 2 max\ncreate table public.other (x int);\n" + INS % VALS(2)) == [],
      "creating some other table beside a declared load is fine")
check(M.count_lint(ok) == [], "a `max` file listing exactly its max passes (parentheses and a semicolon in a string aside)")
check(M.count_lint("-- declared-rows: public.s 3 max\n" + INS % VALS(2)) == [], "a `max` file listing fewer than its max passes")
over = M.count_lint("-- declared-rows: public.s 3 max\n" + INS % VALS(4))
check(over and "lists 4 rows in VALUES and declares at most 3" in over[0],
      "a `max` file listing N+1 VALUES rows fails: a wrong header, caught before merge")
two = M.count_lint("-- declared-rows: public.s 3 max\n" + INS % VALS(2) + "\n" + INS % VALS(2))
check(two and "lists 4 rows" in two[0], "the rows of two INSERTs into one table add up")
ex = "-- declared-rows: public.s 3\ninsert into public.s (code, title) values %s;"
check(M.count_lint(ex % VALS(3)) == [], "an exact file listing exactly N passes")
bad = M.count_lint(ex % VALS(2))
check(bad and "lists 2 rows in VALUES and declares exactly 3" in bad[0], "an exact file listing a different count fails")
skip = "-- declared-rows: public.s 3\n" + INS
check(M.count_lint(skip % VALS(4)) == [] and M.count_lint(skip % VALS(2)),
      "an exact file that skips conflicts may list more than N (some may stand), never fewer")
sel = "-- declared-rows: public.s 2 max\ninsert into public.s (code, title) select code, title from src on conflict (code) do nothing;"
check(M.count_lint(sel) and "names its dry-run receipt" in M.count_lint(sel)[0],
      "a computed INSERT ... SELECT under `max` names its dry-run receipt")
check(M.count_lint("-- requires-check-receipt: kb/out/r.json\n" + sel) == [],
      "with its receipt named, the computed `max` load passes here (the runner checks the receipt at the apply)")
esel = "-- declared-rows: public.s 2\ninsert into public.s (code, title) select code, title from src;"
check(M.count_lint(esel) and "declares `max`" in M.count_lint(esel)[0],
      "a computed INSERT ... SELECT under an exact count fails: a computed load declares `max`")
check(M.count_lint("-- declared-rows: public.s 3\nupdate public.s set title = 'x';\ninsert into public.s values ('a', 'b');") == [],
      "a file that also updates is counted by the database at the apply, not here")
up = M.count_lint("-- declared-rows: public.s 3 max\n" + (INS % VALS(2)).replace("do nothing", "do update set title = excluded.title"))
check(up and "ON CONFLICT DO UPDATE" in " ".join(up), "a `max` file that upserts fails here too")

# Every committed migration with a declared-rows header, and the fixture.
files = sorted(glob.glob(os.path.join(ROOT, "kb", "migrations", "*.sql"))
               + glob.glob(os.path.join(ROOT, "kb", "migrations", "fixtures", "*.sql")))
seen, bad = 0, []
for f in files:
    src = open(f, encoding="utf-8", errors="replace").read()
    if not M.DECLARED.search(src):
        continue
    seen += 1
    bad += ["%s: %s" % (os.path.basename(f), w) for w in M.count_lint(src)]
check(seen >= 2 and not bad, "%d committed migrations with a declared-rows header: their counts agree with their VALUES%s"
      % (seen, "" if not bad else ": " + "; ".join(bad)[:600]))

# The proof line (COBIx's list, PR 18): the runner's --dry on a 148-row `max` load prints `max 148`.
r = subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "supabase_migrate.py"), "--trigger",
                    "kb/migrations/fixtures/max148.apply", "--dry"], capture_output=True, text=True, cwd=ROOT)
check(r.returncode == 0 and "declared: public.load_fixture_never_applied max 148" in r.stdout
      and '"key": [\n     "code"\n    ]' in r.stdout,
      "the runner's --dry on the 148-row fixture prints `max 148` and names its key column")
check(M.literal_rows(open(os.path.join(ROOT, "kb", "migrations", "fixtures", "2026-12-01_s761_max148_fixture.sql")).read(),
                     ("public", "load_fixture_never_applied")) == 148, "the fixture lists 148 rows")
check("fixtures" not in open(os.path.join(ROOT, "kb", "migrations", ".apply")).read(),
      "the workflow's trigger never names the fixture")

if failures:
    print("FAIL: %d" % len(failures))
    sys.exit(1)
print("migration_declared_rows_test.py: %d/%d checks passed" % (n[0], n[0]))
