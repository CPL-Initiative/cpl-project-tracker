#!/usr/bin/env python3
"""Guards for the De Anza course-code move (S781n, 2026-12-08): kb/migrations/2026-12-08_s781n_deanza_course_code_rekey.sql.

The failure modes pinned: the SQL, its rollback and the plan file disagreeing on a code or on the row count; a
planned code that the filed read (46312672023) did not leave unmatched, or that it filed twice; a planned record
code a filed row already carries; and a declared count that is not the plan's. The filed read never changes, so
nothing here follows a nightly figure. No network. Pure-stdlib python.
"""
import collections
import importlib.util
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAME = "2026-12-08_s781n_deanza_course_code_rekey"
fwd = open(os.path.join(ROOT, "kb", "migrations", NAME + ".sql"), encoding="utf-8").read()
back = open(os.path.join(ROOT, "kb", "migrations", NAME + "_rollback.sql"), encoding="utf-8").read()
folder = os.path.join(ROOT, "kb", "course_outcomes", "elumen_deanza")
plan = json.load(open(os.path.join(folder, "code_rekey_plan_s781n.json"), encoding="utf-8"))
rows = []
for part in ("p1of2", "p2of2"):
    rows += json.load(open(os.path.join(folder, "read_46312672023_%s.json" % part), encoding="utf-8"))["rows"]
results = []


def check(name, ok, why=""):
    results.append((name, bool(ok), why))


LIT = r"'((?:[^']|'')*)'"
f_vals = re.findall(r"^  \(%s, %s, (\d+), array\[(.*?)\]::text\[\]\),?$" % (LIT, LIT), fwd, re.M)
b_vals = re.findall(r"^  \(%s, %s, array\[(.*?)\]::text\[\]\),?$" % (LIT, LIT), back, re.M)
flags = lambda s: [x.strip().strip("'") for x in s.split(",") if x.strip()]
P = plan["plan"]

check("the plan counts its own codes and rows", plan["codes"] == len(P) == 853
      and plan["rows"] == sum(p["slo"] + p["objective"] for p in P) == 1705, (plan["codes"], plan["rows"], len(P)))
check("both files declare the plan's row count and no other table",
      re.findall(r"^-- declared-rows: (.*)$", fwd, re.M) == ["public.course_outcomes %d" % plan["rows"]]
      and re.findall(r"^-- declared-rows: (.*)$", back, re.M) == ["public.course_outcomes %d" % plan["rows"]])
check("the forward file lists the plan, code for code, with its confidence and flags",
      [(a, b, int(c), flags(f)) for a, b, c, f in f_vals]
      == [(p["old_code"], p["new_code"], p["confidence"], p["flags"]) for p in P], len(f_vals))
check("the rollback lists the same pairs reversed, with the read's own flags",
      [(a, b, flags(f)) for a, b, f in b_vals] == [(p["new_code"], p["old_code"], p["old_flags"]) for p in P],
      len(b_vals))
check("the guard and the result both name the plan's count",
      fwd.count("= %d" % plan["rows"]) >= 3 and "read_run = 46312672023" in fwd and "'De Anza College'" in fwd)
by_code = collections.Counter(r["code"] for r in rows)
none = {r["code"]: r for r in rows if r["match"] == "none"}
check("every planned printed code is one filed row the read left at no_code_match, confidence 30",
      all(by_code[p["old_code"]] == 1 and p["old_code"] in none and none[p["old_code"]]["confidence"] == 30
          and "no_code_match" in none[p["old_code"]]["flags"] for p in P))
check("the row count is the filed blocks of the planned courses",
      plan["rows"] == sum(bool(none[p["old_code"]].get("outcomes")) + bool(none[p["old_code"]].get("objectives"))
                          for p in P))
new = collections.Counter(p["new_code"] for p in P)
check("no two printed codes move to one record code, and no filed row already carries one",
      max(new.values()) == 1 and not (set(new) & set(by_code)), [c for c, n in new.items() if n > 1][:5])
check("every moved row leaves no_code_match and carries how it joined",
      all("no_code_match" not in p["flags"] and (p["match"] == "control_number" or "campus_prefix_dropped" in p["flags"])
          and p["confidence"] in (70, 90, 95) for p in P))
code = lambda sql: "\n".join(ln for ln in sql.splitlines() if not ln.lstrip().startswith("--"))
check("the files update three columns and write nothing else",
      not re.search(r"\b(insert\s+into|delete\s+from|truncate|drop\s+table)\b", code(fwd) + code(back), re.I)
      and re.findall(r"\bset\s+(\w+)", code(fwd), re.I) == ["course_code"]
      and re.findall(r"^\s+(?:set )?(\w+) = ", code(fwd), re.M) == ["course_code", "flags"]
      and "confidence = t.new_confidence," in fwd)

# The loader posts the plan's codes (S859). Load 50891171230 posted the filed spelling and inserted 1,705 rows twice.
spec = importlib.util.spec_from_file_location("load", os.path.join(ROOT, "kb", "_course_outcomes_load.py"))
load = importlib.util.module_from_spec(spec)
spec.loader.exec_module(load)
paths = [os.path.join(folder, "read_46312672023_%s.json" % part) for part in ("p1of2", "p2of2")]
got, _ = load.rows_from(paths, "elumen_deanza")
want = {p["new_code"]: p for p in P}
mine = [r for r in got if r["course_code"] in want]
check("GUARD: the loader posts no printed code the live rows moved off, and as many rows as the live read holds",
      not ({r["course_code"] for r in got} & {p["old_code"] for p in P}) and len(got) == 3571, len(got))
check("the moved rows carry the plan's confidence and flags, as the live rows do",
      len(mine) == plan["rows"] and all(r["confidence"] == want[r["course_code"]]["confidence"]
                                        and r["flags"][:len(want[r["course_code"]]["flags"])]
                                        == want[r["course_code"]]["flags"] for r in mine), len(mine))
check("a host with no plan moves nothing", load.code_moves("elumen_marin") == {} and load.code_moves("") == {})

fail = 0
for n, ok, why in results:
    print(("PASS " if ok else "FAIL ") + n + ("" if ok else "\n     " + str(why)[:400]))
    fail += not ok
print("%d/%d checks passed" % (len(results) - fail, len(results)))
sys.exit(1 if fail else 0)
