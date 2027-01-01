#!/usr/bin/env python3
"""Run the S881 statement that completes 103 outcome lists, and its rollback, against a throwaway Postgres.

WHY (Rule 10 a and a2). kb/migrations/2026-12-31_s881_plo_partial.sql writes over lists that rows already hold. This runs
the committed file over a table that holds every row as it was read, beside rows it does not name, and proves:
  (1) each named row takes its printed list and its cohort key, and nothing else on any row moves;
  (2) a second run raises and changes nothing;
  (3) when one row's list moved since it was read, the statement raises and writes no row at all;
  (4) the rollback gives every row back exactly as it was, and leaves alone a college whose row changed since.

It needs Postgres binaries (see tests/library_publishing_sql_proof.py). With none it prints SKIP and exits 0.

Run: python3 tests/program_outcomes_partial_sql_proof.py
"""
import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_outcomes_add as A  # noqa: E402

FORWARD, BACK = A.partial_paths()["migration"], A.partial_paths()["rollback"]
spec = importlib.util.spec_from_file_location("libproof", os.path.join(ROOT, "tests/library_publishing_sql_proof.py"))
_lib = importlib.util.module_from_spec(spec)
spec.loader.exec_module(_lib)
results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


def q(v):
    return "'" + (v if isinstance(v, str) else json.dumps(v, ensure_ascii=False)).replace("'", "''") + "'"


def table():
    """Every college's committed records as they stood before the statement, and the live rows with no committed record."""
    rows = []
    for slug in A.partial_pairs():
        for cn, r in A.partial_records(slug).items():
            rows.append((A.COLLEGES[slug]["college"], cn, {"program": {"title": r["title"], "outcomes": A.held(r)}, "notes": ["kept"]},
                         {"bar": 95, **({"plo_handover": A.checks_block(r["plo_handover"])} if r.get("plo_handover") else {})}))
    return rows


def main():
    rows, named = table(), {}
    for slug, rc in ((s, A._json(A.partial_receipt_path(s))) for s in A.partial_pairs()):
        for r in rc["rows"]:
            after = r["outcomes_after"] if r["verdict"] == "keep" else [a["text"] for a in r["outcomes_after"]]
            named[rc["college"], r["control_number"]] = (r["outcomes_before"], after, rc["batch"], r["flag"])
    check("the receipts name 105 rows, among %d rows of the nine colleges" % len(rows), len(named) == 105 and len(rows) > 500, len(named))
    c = _lib.Cluster()
    c.db = "plo_partial_proof_%d" % os.getpid()
    if not c.start():
        print("SKIP - no Postgres binaries here (initdb, pg_ctl, psql); the proof runs where they are.")
        return 0
    forward, back = open(FORWARD, encoding="utf-8").read(), open(BACK, encoding="utf-8").read()

    def fill():
        ok, _, err = c.psql("drop table if exists public.program_requirement_records; create table public.program_requirement_records "
                            "(college text, control_number text, record jsonb, checks jsonb, primary key (college, control_number)); "
                            "insert into public.program_requirement_records values %s;" % ",\n".join(
                                "(%s,%s,%s::jsonb,%s::jsonb)" % tuple(q(x) for x in r) for r in rows))
        check("the table holds every row as it was read", ok, err[:300])

    def now():
        _, out, _ = c.psql("select json_agg(json_build_array(college, control_number, record, checks)) from public.program_requirement_records;")
        return {(r[0], r[1]): (r[2], r[3]) for r in json.loads(out)}

    try:
        fill()
        start = now()
        ok, out, err = c.psql(forward)
        done, wrong = now(), []
        said = json.loads(out.strip().splitlines()[0]) if ok else {}
        for k, (rec, chk) in start.items():
            got_rec, got_chk = done[k]
            if k in named:
                before, after, batch, flag = named[k]
                rec = {**rec, "program": {**rec["program"], "outcomes": after}}
                key = got_chk.get("plo_handover") or {}
                if key.get("batch") != batch or key.get("flag") != flag or set(key) != {"batch", "flag", "confidence", "application"}:
                    wrong.append(k)
                chk = {**chk, "plo_handover": key}
            if (got_rec, got_chk) != (rec, chk):
                wrong.append(k)
        check("each named row takes its list and its key, and nothing else on any row moves", ok and not wrong and sum(said.values()) == 105, err[:300] or wrong[:4])
        ok, out, err = c.psql(A.partial_select())
        want = {rc["college"]: rc["live_select_expected"] for rc in (A._json(A.partial_receipt_path(s)) for s in A.partial_pairs()) if rc["rows"]}
        check("the SELECT that proves the load returns each college's rows and outcomes as its receipt expects them",
              ok and json.loads(out) == want and sum(w["rows"] for w in want.values()) == 105, err[:200] or out[:300])
        ok, _, err = c.psql(forward)
        check("a second run raises and changes nothing", not ok and "s881 guard: 0 of 105" in err and now() == done, err[:200])
        ok, _, err = c.psql(back)
        check("the rollback gives every row back exactly as it was", ok and now() == start, err[:300])
        moved = next(k for k in sorted(named) if named[k][0])
        c.psql("update public.program_requirement_records set record = jsonb_set(record, '{program,outcomes,0}', '\"A person changed this.\"') "
               "where college = %s and control_number = %s;" % (q(moved[0]), q(moved[1])))
        held = now()
        ok, _, err = c.psql(forward)
        check("when one row's list moved since it was read, no row is written", not ok and "104 of 105" in err and now() == held, err[:200])
        fill()
        c.psql(forward)
        c.psql("update public.program_requirement_records set record = jsonb_set(record, '{program,outcomes,0}', '\"A person changed this.\"') "
               "where college = %s and control_number = %s;" % (q(moved[0]), q(moved[1])))
        held = now()
        ok, _, err = c.psql(back)
        check("the rollback raises on a college whose row changed since, and keeps that row's list", not ok and now()[moved] == held[moved], err[:200])
    finally:
        c.stop()
    bad = [r for r in results if not r[1]]
    for name, good, why in results:
        print(("ok   " if good else "FAIL ") + name + ("" if good else ": %s" % (why,)))
    print("%d FAILED" % len(bad) if bad else "all passed")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
