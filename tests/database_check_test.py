#!/usr/bin/env python3
"""The nightly database check (scripts/database_check.py) says how many counts are off and never which, and its migration opens nothing.

Fails when: a count that moved leaves the run green; an answer with a count missing reads as all clear; the public line names a count; the database
function can be run by a visitor or a signed-in account; the reviewed list is readable by them; the undo leaves something behind.
Run from the repo root: python3 tests/database_check_test.py
"""
import importlib.util
import os
import re
import sys

sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("database_check", os.path.join(ROOT, "scripts/database_check.py"))
C = importlib.util.module_from_spec(spec)
spec.loader.exec_module(C)
read = lambda p: open(os.path.join(ROOT, p), encoding="utf-8").read()
UP = read("kb/migrations/2026-12-26_s879_nightly_database_check.sql")
DOWN = read("kb/migrations/2026-12-26_s879_nightly_database_check_rollback.sql")
FLOW = read(".github/workflows/database-check.yml")
code = re.sub(r"--[^\n]*", "", UP)
KEYS = re.findall(r"^    '(\w+)', \(", code, re.M)
results = []


def check(name, ok, why=""):
    results.append(bool(ok))
    if not ok:
        print("FAIL", name, why)


good = dict({k: 0 for k in KEYS}, checked_at="2026-12-27T15:53:00Z")
check("the function gives the eight counts the script expects", len(KEYS) == C.EXPECTED == 8, KEYS)
check("all at zero is green", C.evaluate(good) == (0, "All 8 counts are at zero."), C.evaluate(good))
for k in KEYS:
    n, line = C.evaluate(dict(good, **{k: 3}))
    check("a count that moved turns the run red, and the line never says which", n == 1 and line.startswith("1 of 8") and k not in line and "3" not in line, (k, line))
check("two counts that moved read as two", C.evaluate(dict(good, **{KEYS[0]: 1, KEYS[1]: 9}))[1].startswith("2 of 8"))
for bad in (None, [], {}, {k: 0 for k in KEYS[:-1]}, dict(good, **{KEYS[0]: None}), dict(good, **{KEYS[0]: "0"}), dict(good, **{KEYS[0]: False})):
    check("an answer that is not the eight counts is never all clear", C.evaluate(bad)[0] == 2, bad)
for thing in ("table public.database_check_reviewed", "function public.database_check()", "function public.database_check_accept(text)"):
    check("closed to visitors and signed-in accounts by name", re.search(r"revoke all on %s from public, anon, authenticated;" % re.escape(thing), code), thing)
    check("the undo removes it", re.search(r"drop %s;" % re.escape(thing).replace("table\\ ", "table if exists ").replace("function\\ ", "function if exists "), DOWN), thing)
check("nothing is granted to a visitor or a signed-in account", not re.search(r"grant [^;]* to [^;]*(anon|authenticated|public)\b", code))
check("the function runs on a fixed path and only reads", "stable security definer set search_path = ''" in code)
check("the list has its row rules on", "alter table public.database_check_reviewed enable row level security;" in code)
check("no existing permission or row changes", not re.search(r"\b(update|delete from|truncate|alter default|revoke [^;]* on all)\b", code.split("create or replace function")[0].replace("grant select, insert, update, delete", "")))
check("the public file names no function, view or file store", not re.search(r"values\s*\(\s*'(open_function|stored_view|file_store)'", code))
check("the workflow gives the service key to the one step that needs it, and can write nothing", FLOW.count("secrets.SUPABASE_SERVICE_KEY") == 1 and "contents: read" in FLOW and "write" not in re.sub(r"#[^\n]*", "", FLOW))
print("%d/%d checks passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
