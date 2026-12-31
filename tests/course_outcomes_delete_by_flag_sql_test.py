#!/usr/bin/env python3
"""course_outcomes_delete_by_flag, read statically (S761, PR 1 of COBIx's stale-notes plan, 2026-12-01).

The failure modes: a batch delete that removes a misfiled row (tenant_college_differs or control_number_conflict, even
when the row also carries the flag asked for); a delete with no backup first, or a backup after the delete; a real
run by default instead of a dry run; a function anon or authenticated may call (Rule 10 b2: granted to service_role,
then revoked from public, anon, authenticated); a migration the runner's nets cannot read (its declared-rows line,
its own transaction control); a rollback that drops the backup table, the undo's source; no governance entry.

Run from repo root: python3 tests/course_outcomes_delete_by_flag_sql_test.py
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import supabase_migrate as RUN  # noqa: E402
import loaded_outranks_notes as LO  # noqa: E402

MIG = "kb/migrations/2026-12-01_s761_course_outcomes_flags.sql"
RB = "kb/migrations/2026-12-01_s761_course_outcomes_flags_rollback.sql"
sql = open(os.path.join(ROOT, MIG), encoding="utf-8").read()
rb = open(os.path.join(ROOT, RB), encoding="utf-8").read()
results = []


def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond or not detail else "  -- " + str(detail)[:300]))


m = re.search(r"create or replace function public\.course_outcomes_delete_by_flag\((.*?)\)\s*returns jsonb(.*?)\n\$\$;", sql, re.S)
body = m.group(2) if m else ""
code = re.sub(r"--[^\n]*", "", body)
check("the function is defined once, with p_dry_run defaulting to true",
      m and m.group(1).strip() == "p_flag text, p_dry_run boolean default true" and sql.count("create or replace function public.course_outcomes_delete_by_flag(") == 1,
      m.group(1) if m else "not found")
check("⭐ a dry run unless p_dry_run is false: the dry branch returns before any write, and null reads as a dry run",
      "if coalesce(p_dry_run, true) then" in code
      and code.index("if coalesce(p_dry_run, true) then") < code.index("insert into public.course_outcomes_flag_backup")
      and re.search(r"if coalesce\(p_dry_run, true\) then\s+return ", code))
prot = re.search(r"protected constant text\[\] := array\[(.*?)\];", code)
check("⭐ GUARD: the protected flags are exactly KEPT_FLAGS, and every flag the Commons counts leave out as misfiled is one",
      prot and [x.strip(" '") for x in prot.group(1).split(",")] == list(LO.KEPT_FLAGS) and set(LO.MISFILED_FLAGS) <= set(LO.KEPT_FLAGS),
      prot.group(1) if prot else "")
check("⭐ GUARD: every row it removes is chosen with the protected flags excluded, at the select and at the delete",
      "where flags @> array[p_flag] and not (flags && protected)" in code
      and "delete from public.course_outcomes where id = any(ids) and not (flags && protected);" in code
      and "where flags @> array[p_flag] and flags && protected" in code)
check("asking for a protected flag itself is refused", "if p_flag = any(protected) then" in code and "raise exception" in code)
check("⭐ a backup first: the rows are copied before the delete, and a short copy stops it",
      code.index("insert into public.course_outcomes_flag_backup") < code.index("delete from public.course_outcomes")
      and re.search(r"get diagnostics n = row_count;\s+if n <> cardinality\(ids\) then\s+raise exception", code))
check("the service role only, checked in the body", "if coalesce(auth.role(), '') <> 'service_role' then" in code)
check("it returns the ids, the refused ids and an undo line",
      all(k in code for k in ("'ids', to_jsonb(ids)", "'refused_ids', to_jsonb(refused)", "'undo', format(")) and "overriding system value" in code)
g = sql.index("grant execute on function public.course_outcomes_delete_by_flag(text, boolean) to service_role;")
r = sql.index("revoke all on function public.course_outcomes_delete_by_flag(text, boolean) from public, anon, authenticated;")
check("⭐ Rule 10 (b2): granted to service_role, then revoked from public, anon and authenticated, then checked",
      g < r < sql.index("has_function_privilege('service_role'") and "has_function_privilege('anon'" in sql)
check("the backup table: RLS on, closed to anon and authenticated, service_role reads and inserts",
      "create table if not exists public.course_outcomes_flag_backup (like public.course_outcomes);" in sql
      and "alter table public.course_outcomes_flag_backup enable row level security;" in sql
      and "revoke all on public.course_outcomes_flag_backup from public, anon, authenticated;" in sql
      and "grant select, insert on public.course_outcomes_flag_backup to service_role;" in sql)
check("a GIN index on flags", "create index if not exists course_outcomes_flags_gin on public.course_outcomes using gin (flags);" in sql)
_comment = re.sub(r"'\s*\n\s*'", "", sql.split("comment on table public.course_outcomes is", 1)[1].split("';\n", 1)[0])
_flags = re.search(r"Batch flags \(bare snake_case, one filter removes a batch\): ([a-z_, ]+)\.", _comment)
check("the table comment's flag list is exactly COBIx's six (consolidated list, row 1), and names both protected flags",
      _flags and [f.strip() for f in _flags.group(1).split(",")] == ["queue_verdict_stale", "source_program_page",
                                                                     "objectives_from_page_source", "not_in_program_records",
                                                                     "control_number_conflict", "held_by_objectives_reread"]
      and all(f in _comment for f in LO.KEPT_FLAGS), _comment[-400:])
for name, text in ((MIG, sql), (RB, rb)):
    rows, _, why = RUN.declarations(text)
    check("%s: the runner reads its header (declared-rows public.course_outcomes 0) and finds no transaction control" % os.path.basename(name),
          why is None and rows == {("public", "course_outcomes"): 0} and RUN.transaction_control(text) is None, (why, rows))
check("the rollback drops the function and the index, keeps the backup table, and restores the old comment",
      "drop function if exists public.course_outcomes_delete_by_flag(text, boolean);" in rb
      and "drop index if exists public.course_outcomes_flags_gin;" in rb
      and not re.search(r"^\s*drop table", rb, re.M | re.I) and "Public read.';" in rb)
apply = dict(line.split("=", 1) for line in open(os.path.join(ROOT, "kb", "migrations", ".apply")).read().split() if "=" in line)
# Before its merge, .apply names this migration; once supabase-migrate.yml has applied it from main, its receipt
# stands for it and .apply moves on to the next migration (COBIx on #4061, 2026-12-02).
import glob
_receipts = [json.load(open(f)) for f in glob.glob(os.path.join(ROOT, "kb", "receipts", "migration_s761_course_outcomes_flags_*.json"))]
check("the migration file exists and the runner can read it", os.path.isfile(os.path.join(ROOT, MIG)) and RUN.declarations(sql)[2] is None)
check(".apply names this migration, or its receipt shows supabase-migrate.yml applied it",
      (apply.get("file") == MIG and re.match(r"^[a-z0-9_]{3,80}$", apply.get("name", "")))
      or any(r.get("file") == MIG and r.get("name") == "s761_course_outcomes_flags" for r in _receipts), (apply, len(_receipts)))
gov = json.load(open(os.path.join(ROOT, "kb", "governance_surface_map.json")))
check("kb/governance_surface_map.json carries the function and the backup table, with reasons",
      all(len(gov["dismissed"].get(k, "")) > 80 for k in ("rpc:course_outcomes_delete_by_flag", "table:course_outcomes_flag_backup")))

print("%d of %d passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
