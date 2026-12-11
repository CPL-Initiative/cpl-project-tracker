#!/usr/bin/env python3
"""Guards for kb/_calbright_catalog_s793.py (S793; Sam, 2026-12-11): Calbright's 2026-27 catalog hand-over.

The failure modes these checks pin: a committed record, sources.json, the migration trio, the receipt or the round
file drifting from the hand-over (--check); an outcome reworded or dropped (the 50 outcomes are plo_rows.csv's words,
in order); a course's clock hours or the program total not adding up; 44618 or 38571 left in units; the catalog's
Information Technology Support Program put on 46480 instead of 38573; the migration losing its declared row count, its
guard or its all-or-nothing end; and 41215 and 42862 losing letter D (coci_only_not_in_catalog, bar 20) to the Nov 28
round's C. Committed files only; no network. Pure-stdlib python. Run from repo root:
python3 tests/calbright_catalog_s793_test.py
"""
import csv
import importlib.util
import io
import json
import os
import sys
from contextlib import redirect_stdout

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))


def _mod(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


M = _mod("calbright_catalog_s793", "kb/_calbright_catalog_s793.py")
FAILS = []


def check(ok, what):
    print(("ok   " if ok else "FAIL ") + what)
    if not ok:
        FAILS.append(what)


def rec(cn):
    with open(os.path.join(M.RECORDS, cn + ".json"), encoding="utf-8") as fh:
        return json.load(fh)


buf = io.StringIO()
with redirect_stdout(buf):
    rc = M.main(["--check"])
check(rc == 0, "the committed records, SQL, receipt and round file match the hand-over (--check)")

with open(os.path.join(M.HANDOVER, "plo_rows.csv"), encoding="utf-8", newline="") as fh:
    plos = [r for r in csv.DictReader(fh) if r["control_number"]]
LOADED = ["38571", "38572", "38573", "41516", "42338", "43231", "43528", "43529", "44618", "44851", "46233"]
check(sorted({r["control_number"] for r in plos}) == LOADED, "the hand-over's outcomes name the 11 loaded programs")
total = 0
for cn in LOADED:
    r = rec(cn)
    prog = r["record"]["program"]
    want = [x["outcome_text"] for x in sorted((x for x in plos if x["control_number"] == cn),
                                              key=lambda x: int(x["outcome_seq"]))]
    total += len(prog["outcomes"])
    check(prog["outcomes"] == want, "%s: the outcomes are plo_rows.csv's words, in order" % cn)
    hours = [c["units"] for b in r["record"]["blocks"] for c in b["courses"]]
    check(prog["measure"] == "hours" and all(isinstance(h, int) for h in hours)
          and sum(hours) == prog["total_units"]["min"] == prog["total_units"]["max"],
          "%s: measure hours, every course has clock hours, and they add up to the total" % cn)
    check(r["score"]["pass"] is True and r["score"]["arithmetic"]["status"] == "equal"
          and not r["score"]["outcomes"]["not_verbatim"], "%s: the scorer passes it, arithmetic equal" % cn)
    check(r["catalog_handover"]["flag"] == M.FLAG and r["catalog_handover"]["confidence"] == 90,
          "%s: carries the hand-over flag and confidence 90" % cn)
check(total == 50, "50 program outcomes in all (45 on the 10 Active programs, 5 on Approved 44851)")
for cn in ("44618", "38571"):
    check(rec(cn)["catalog_handover"]["before"]["program"]["measure"] == "units", "%s moves from units to hours" % cn)
check(rec("42338")["catalog_handover"]["before"] is None and rec("42338")["extracted_run"] == M.HANDOVER_RUN,
      "42338 is a new record at the hand-over run")

r38573, r46480 = rec("38573"), rec("46480")
check(r38573["catalog_handover"].get("pairing", {}).get("paired_with") == "38573",
      "the IT Support Program is paired with 38573")
check("catalog_handover" not in r46480 and r46480["record"]["program"]["outcomes"] == []
      and r46480["record"]["program"]["measure"] == "units", "46480 is left as filed")

with open(M.MIGRATION, encoding="utf-8") as fh:
    sql = fh.read()
check(sql.startswith("-- declared-rows: public.program_requirement_records 11\n"), "the migration declares 11 rows")
check("r.checked is not true" in sql and "r.extracted_run = v.before_run" in sql
      and "jsonb_array_length(r.record->'program'->'outcomes'), 0) = 0" in sql,
      "the UPDATE is guarded: the compared run, unchecked, no outcomes yet")
check("on conflict (college, control_number) do nothing" in sql and "::int::text::json" in sql,
      "the INSERT never overwrites, and a short count raises")
check("'46480'" not in sql.split("-- Read back")[0], "the migration never names 46480")
with open(M.ROLLBACK, encoding="utf-8") as fh:
    rb = fh.read()
check("program_requirement_records_backup_mVERSION" in rb and "checked is not true" in rb,
      "the rollback restores from the runner's backup and spares a person's check")

import _program_confidence_bar as B  # noqa: E402
nic = B.not_in_catalog_round()
for cn in M.COCI_ONLY:
    e = nic.get((M.SLUG, cn)) or {}
    check(e.get("recommendation") == "D" and e.get("code") == "coci_only_not_in_catalog" and e.get("bar") == 20,
          "%s is flagged coci_only_not_in_catalog, letter D, bar 20" % cn)

print("\n%d failed" % len(FAILS) if FAILS else "\nall passed")
sys.exit(1 if FAILS else 0)
