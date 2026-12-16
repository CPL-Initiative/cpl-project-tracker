#!/usr/bin/env python3
"""The KINE M1152 Keep backfill (kb/migrations/2026-12-16_s819_kine_m1152_keep_backfill.sql; S819, the issue #3447
pattern, from COBIx's hand-over of 2026-12-16).

A Keep ruling of 2026-11-09 on KINE M1152 never saved its discipline row. The file writes that one row through
supabase-migrate.yml. Failure modes this file guards:

1. IT OVERWRITES A PERSON'S SAVE. The file is one INSERT of one row, ON CONFLICT (course_id, field) DO NOTHING, under
   a `max` header, with no UPDATE or DELETE: a discipline row already on the card stands.
2. IT CANNOT BE UNDONE. The rollback deletes by the cohort address on that one card and field, the receipt names the
   migration, the rollback, the dry-run SELECT and the undo.
3. IT WRITES SOMETHING THE RULING DID NOT SAY. The value is the discipline the card carries, the ruling is a keep on
   that card, and the committed overlay holds no discipline for it (once the row syncs, the overlay holds this value).

Run from repo root: python3 tests/kine_m1152_keep_backfill_test.py
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "kb/migrations/2026-12-16_s819_kine_m1152_keep_backfill"
COHORT = "keep-backfill-s819@bot"
results = []


def check(name, cond, detail=None):
    results.append((name, bool(cond), detail))


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


sql = read(BASE + ".sql")
body = "\n".join(l for l in sql.splitlines() if not l.strip().startswith("--")).strip()
check("the header declares one row at most on kb_curation (an add-only load)", sql.startswith("-- declared-rows: public.kb_curation 1 max\n"))
check("one INSERT, no UPDATE, DELETE, MERGE, TRUNCATE, DROP or ALTER",
      len(re.findall(r"\binsert\s+into\b", body, re.I)) == 1 and not re.search(r"\b(update|delete|merge|truncate|drop|alter)\b", body, re.I), body)
check("it ends ON CONFLICT (course_id, field) DO NOTHING: a row already there stands",
      re.search(r"on conflict \(course_id, field\) do nothing;\s*$", body, re.I))
rows = re.findall(r"\(\s*'([^']*)',\s*'([^']*)',\s*'([^']*)',\s*'([^']*)',\s*'([^']*)'\s*\)", body)
check("one row: KINE M1152, discipline, Kinesiology, the cohort, the ruling's own day",
      rows == [("KINE M1152", "discipline", "Kinesiology", COHORT, "2026-11-09T14:57:00Z")], rows)
check("it names its rollback and its receipt", "-- ROLLBACK: %s_rollback.sql" % BASE in sql and "-- RECEIPT: %s_receipt.json" % BASE in sql)

rb = read(BASE + "_rollback.sql")
rbody = " ".join(l.strip() for l in rb.splitlines() if not l.strip().startswith("--"))
check("the rollback deletes that card's discipline row by the cohort address alone",
      rb.startswith("-- declared-rows: public.kb_curation 1\n")
      and rbody == "delete from public.kb_curation where course_id = 'KINE M1152' and field = 'discipline' and reviewer_email = '%s';" % COHORT, rbody)

rc = json.loads(read(BASE + "_receipt.json"))
check("the receipt names the migration, the rollback, the cohort's undo and both SELECTs",
      rc.get("migration") == BASE + ".sql" and rc.get("rollback") == BASE + "_rollback.sql" and COHORT in rc.get("undo", "")
      and "KINE M1152" in rc.get("dry_run", {}).get("select", "") and "KINE M1152" in rc.get("after", {}).get("select", ""))

courses = json.loads(read("kb/coci_minted_courses.json"))["courses"]
check("the value is the discipline the card carries", (courses.get("KINE M1152") or {}).get("discipline") == "Kinesiology")
reqs = [r for r in json.loads(read("kb/ccr_procedures.json")).get("requests") or [] if r.get("mid") == "KINE M1152"]
check("the ruling is a keep on that card, ruled 2026-11-09", [(r.get("ruling"), r.get("ruled_on")) for r in reqs] == [("keep", "2026-11-09")], reqs)
held = (json.loads(read("kb/coci_curation.json")).get("curations") or {}).get("KINE M1152") or {}
check("the committed overlay holds no other discipline for the card", held.get("discipline") in (None, "Kinesiology"), held)

fails = [r for r in results if not r[1]]
for name, ok, detail in results:
    print("  %s %s%s" % ("ok  " if ok else "FAIL", name, "" if ok or detail is None else "  -> %r" % (detail,)))
print("kine_m1152_keep_backfill_test.py: %d/%d checks passed" % (len(results) - len(fails), len(results)))
sys.exit(1 if fails else 0)
