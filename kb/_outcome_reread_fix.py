#!/usr/bin/env python3
"""Put a newer read's list in place of an older read's in public.course_outcomes, page by page: the migration, its undo
and its receipt, each written from one live read and the college's committed reads, and none of them applied here (S880).

  python3 kb/_outcome_reread_fix.py --rows rows.json --read-at T --table-rows N   write the files from the live rows
  python3 kb/_outcome_reread_fix.py --check       the SQL files hold what the receipt says, and the load files the same
                                                  rows from its committed reads

The load only adds rows, so a page that now reads another list would stand twice. Here the older row takes the newer
read's list with its heading, lead, mapping, run and marks, under the same id.

WHAT EACH ROW MEETS
  updated    the newer read of the same page holds another list of this kind
  deleted    the newer read holds the page and finds no list of this kind on it
  stands     the newer read finds the same list
A page the newer read did not reach stops the plan, and so does a row that carries a mapping.

First use: College of the Siskiyous. Its course pages print a prerequisite's objectives, outcomes and transfer lines
above the course's own, and the reader took the first list it met. #5759 mended the reader, and run 52549949956 read all
315 pages again.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from _course_outcomes_load import fingerprint, read_files, rows_from  # noqa: E402
from _outcome_headings_fix import COLUMNS, PAGE, ROOT, doc, dump, load_problems, read  # noqa: E402

COLLEGE, HOST = "College of the Siskiyous", "siskiyous"
STEM = "kb/migrations/2026-12-29_s880_siskiyous_rows"
FORWARD, UNDO, RECEIPT = STEM + ".sql", STEM + "_rollback.sql", STEM + "_receipt.json"
CARRIED = ("heading", "lead", "outcomes", "maps_to", "shape", "fingerprint", "read_run", "confidence", "flags")
WHY = {"updated": "the page prints a prerequisite's list above the course's own, and the older read took lines of it",
       "deleted": "the page prints a prerequisite's objectives and none of the course's own"}
ROWS_SQL = "select %s from public.course_outcomes o where o.college = '%s' order by o.kind, o.id" % (
    ", ".join("o.loaded_at::text as loaded_at" if c == "loaded_at" else "o." + c for c in COLUMNS), COLLEGE)


def plan(rows: list[dict], filed: list[dict]) -> dict:
    """{"updated", "deleted", "stands"}: the live rows beside the rows the load files from the newest reads."""
    at = {tuple(r[k] for k in PAGE): r for r in filed}
    pages = {(r["course_code"], r["source_url"]) for r in filed}
    seen, up, gone, stands = set(), [], [], Counter()
    for r in sorted(rows, key=lambda x: x["id"]):
        key, name = tuple(r[k] for k in PAGE), "%s (%s)" % (r["course_code"], r["kind"])
        if key in seen or fingerprint(r["outcomes"]) != r["fingerprint"]:
            raise SystemExit(name + ": two live rows of one page, or a list its fingerprint does not name")
        seen.add(key)
        new = at.get(key)
        if new and new["fingerprint"] == r["fingerprint"]:
            stands[r["kind"]] += 1
            continue
        if r["maps_to"] is not None or (r["course_code"], r["source_url"]) not in pages:
            raise SystemExit(name + ": it carries a mapping, or the newer read did not reach its page")
        if new:
            up.append({**{k: r[k] for k in ("id",) + PAGE + ("read_run",)}, "before": {k: r[k] for k in CARRIED},
                       "after": {k: new.get(k) for k in CARRIED}, "why": "updated"})
        else:
            gone.append({"row": r, "why": "deleted"})
    return {"updated": up, "deleted": gone, "stands": dict(sorted(stands.items()))}


def rows_md5(rec: dict) -> str:
    said = [[e["id"], e["before"]["fingerprint"], e["after"]["fingerprint"]] for e in rec["updated"]]
    said += [[e["row"]["id"], e["row"]["fingerprint"], None] for e in rec["deleted"]]
    return hashlib.md5(json.dumps(sorted(said)).encode()).hexdigest()


def pairs(entries) -> str:
    return ",\n".join("  (%d, '%s')" % e for e in entries)


SQL = """
with list as (   -- the list each row takes, with its marks
  select * from jsonb_populate_recordset(null::public.course_outcomes, %(lists)s::jsonb)
), was(id, fp) as (values   -- the list each of those rows holds now
%(was)s
), %(other)s, target as (
  select l.* from list l join was w on w.id = l.id join public.course_outcomes o on o.id = l.id
  where o.college = '%(college)s' and o.fingerprint = w.fp and md5(o.outcomes::text) = w.fp and o.maps_to is null
    and md5(l.outcomes::text) = l.fingerprint
    and not exists (select 1 from public.course_outcomes t where t.college = o.college and t.course_code = o.course_code
                    and t.source_url = o.source_url and t.kind = o.kind and t.id <> o.id)
), guard as (
  select t.n as updated, m.n as moved, t.n = %(up)d and m.n = %(gone)d as ok
  from (select count(*) as n from target) t, (select count(*) as n from moving) m
), changed as (
  update public.course_outcomes o set %(set)s
    from target t, guard g where g.ok and o.id = t.id
  returning o.id
), moved as (
  %(move)s
)
select case when g.ok then jsonb_build_object('updated', (select count(*) from changed),
                                              '%(did)s', (select count(*) from moved))
            else ('refused by the guard: ' || g.updated || ' of %(up)d and ' || g.moved
                  || ' of %(gone)d rows stand as they were read')::int::text::jsonb end as result
from guard g;
"""


def sql(rec: dict, back: bool) -> str:
    """The forward statement, or with back=True the one that undoes it."""
    to, frm = ("before", "after") if back else ("after", "before")
    gone = [e["row"] for e in rec["deleted"]]
    if back:
        other = "whole as (   -- the rows that come back, each under its own id\n  select * from " \
                "jsonb_populate_recordset(null::public.course_outcomes, %s::jsonb)\n), moving as (\n  select w.* from whole w " \
                "where not exists (select 1 from public.course_outcomes o where o.id = w.id or (o.college = w.college\n" \
                "    and o.course_code = w.course_code and o.source_url = w.source_url and o.kind = w.kind))\n)" % doc(gone)
        move = "insert into public.course_outcomes (%s)\n  overriding system value\n  select %s from moving m, guard g " \
               "where g.ok\n  returning id" % (", ".join(COLUMNS), ", ".join("m." + c for c in COLUMNS))
    else:
        other = "gone(id, fp) as (values   -- the rows whose page prints no list of their kind\n%s\n), moving as (\n" \
                "  select o.id from gone g join public.course_outcomes o on o.id = g.id\n  where o.college = '%s' and " \
                "o.fingerprint = g.fp and md5(o.outcomes::text) = g.fp and o.maps_to is null\n)" % (
                    pairs((r["id"], r["fingerprint"]) for r in gone), COLLEGE)
        move = "delete from public.course_outcomes o using moving m, guard g where g.ok and o.id = m.id\n  returning o.id"
    return SQL % {"lists": doc([{"id": e["id"], **e[to]} for e in rec["updated"]]), "college": COLLEGE,
                  "was": pairs((e["id"], e[frm]["fingerprint"]) for e in rec["updated"]), "other": other, "move": move,
                  "set": ", ".join("%s = t.%s" % (c, c) for c in CARRIED), "did": "inserted" if back else "deleted",
                  "up": len(rec["updated"]), "gone": len(gone)}


def head(rec: dict, back: bool) -> str:
    up, gone = len(rec["updated"]), len(rec["deleted"])
    lines = ["-- declared-rows: %s %d" % (rec["table"], up + gone)]
    if back:
        lines += ["-- Undo of %s: %d rows take their older list back and %d come back whole, with their ids" % (FORWARD, up, gone),
                  "-- and load times (S880). Run it only through kb/migrations/.apply."]
    else:
        lines += ["-- %s: %d lists that held a prerequisite's lines take the course's own, and %d rows leave," % (COLLEGE, up, gone),
                  "-- for their page prints no objective of the course (S880).",
                  '-- "Fix a wrong rule at its source" (CLAUDE.md): #5759 mended the reader, and the newer read of the same pages is',
                  "-- committed in kb/course_outcomes/%s/. The other %d live rows of the college read the same." % (
                      HOST, sum(rec["stands"].values()))]
    return "\n".join(lines + [
        "-- Written by kb/_outcome_reread_fix.py from the live rows of %s; rows md5 %s." % (rec["read_at"], rec["rows_md5"]),
        "-- The guard: each row is found by id, must still hold the list as it was read, carry no mapping and stand alone",
        "-- on its page, and each new list must hash to its fingerprint. All %d rows or nothing is written." % (up + gone),
        "-- Privacy (Rule 10 a3): published course outline text; no student or staff detail.",
        "-- RECEIPT: " + RECEIPT, "-- ROLLBACK: " + UNDO]) + "\n"


def files(rec: dict) -> dict:
    return {FORWARD: head(rec, False) + sql(rec, False), UNDO: head(rec, True) + sql(rec, True)}


def receipt(rows: list[dict], read_at: str, table_rows: int) -> dict:
    p = plan(rows, rows_from(read_files(HOST), HOST)[0])
    rec = {"_what": "Receipt for %s: a newer read's lists stand in place of an older read's." % FORWARD,
           "migration": FORWARD, "rollback": [UNDO], "filer": "kb/_outcome_reread_fix.py", "table": "public.course_outcomes",
           "college": COLLEGE, "decided_at": "2026-12-29", "read_at": read_at, "table_rows_when_read": table_rows,
           "rows_read": len(rows), "why": WHY, "applied": None, "rows_md5": None, "stands": p["stands"],
           "updated": p["updated"], "deleted": p["deleted"]}
    rec["rows_md5"] = rows_md5(rec)
    return rec


def problems(rec: dict, said: dict) -> list[str]:
    out = [f for f, text in files(rec).items() if said.get(f) != text] + (["rows md5"] if rows_md5(rec) != rec["rows_md5"] else [])
    for e in rec["updated"]:
        for side in ("before", "after"):
            if fingerprint(e[side]["outcomes"]) != e[side]["fingerprint"]:
                out.append("%s: the %s list" % (e["course_code"], side))
    compared, later, differs = load_problems(rec, {rec["college"]: HOST})
    if later or compared != len(rec["updated"]) + len(rec["deleted"]):
        out.append("the load answers for %d rows, and %d pages were read again later" % (compared, later))
    return out + differs


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--rows", help="the live rows, as ROWS_SQL gives them (a JSON list)")
    ap.add_argument("--read-at")
    ap.add_argument("--table-rows", type=int)
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    if a.rows:
        rec = receipt(json.load(open(a.rows, encoding="utf-8")), a.read_at, a.table_rows)
        for name, text in {**files(rec), RECEIPT: dump(rec)}.items():
            with open(os.path.join(ROOT, name), "w", encoding="utf-8") as f:
                f.write(text)
        print("%d updated, %d deleted, %s stand" % (len(rec["updated"]), len(rec["deleted"]), rec["stands"]))
    rec = json.loads(read(RECEIPT))
    bad = problems(rec, {f: read(f) for f in (FORWARD, UNDO)})
    print("\n".join(bad) or "the files hold what the receipt says, and the load files the same rows")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
