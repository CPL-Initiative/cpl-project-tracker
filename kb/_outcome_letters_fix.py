#!/usr/bin/env python3
"""Make whole the letters a page broke in public.course_outcomes: "the Resident" + three odd letters + "s Rights" reads
"the Resident's Rights". The migration, its undo and its receipt, written from one live read and none applied here (S880).

  python3 kb/_outcome_letters_fix.py --rows rows.json --read-at T --table-rows N   write the files from the live rows
  python3 kb/_outcome_letters_fix.py --check                                       the SQL files hold what the receipt says

THE RULE is the readers' own (letters_mended in kb/_course_outcomes_headings.py), run here on each live row of either
kind, so a row this migration changes is the row the next load of the same read would file: same lines, same fingerprint.
The SQL names each spot by its place, its parts and its letter, and nothing beside a spot changes.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from _course_outcomes_headings import BROKEN_LETTER, letters_mended, whole_letter  # noqa: E402
from _course_outcomes_load import fingerprint  # noqa: E402

STEM = "kb/migrations/2026-12-29_s880_outcome_letters"
FORWARD, UNDO, RECEIPT = STEM + ".sql", STEM + "_rollback.sql", STEM + "_receipt.json"
# The live rows that may hold a broken letter, an SLO list or an objective list (kind); --rows takes them as a JSON list.
ROWS_SQL = """select o.id, o.college, o.course_code, o.course_title, o.source_url, o.kind, o.outcomes, o.fingerprint
 from public.course_outcomes o where o.outcomes::text ~ '(\\u00e2\\u20ac|\\u00c3|\\u00c2)'
 or coalesce(o.course_title, '') ~ '(\\u00e2\\u20ac|\\u00c3|\\u00c2)' order by o.id"""


def spots(line: str) -> list[list]:
    """Each broken letter of a line: where it starts, its parts, and the letter they stand for."""
    return [[m.start(), m.group(0), whole_letter(m.group(0))] for m in BROKEN_LETTER.finditer(line)]


def plan(rows: list[dict]) -> list[dict]:
    out = []
    for r in rows:
        whole, title = [letters_mended(x) for x in r["outcomes"]], r["course_title"] or ""
        if whole == r["outcomes"] and letters_mended(title) == title:
            continue
        assert fingerprint(r["outcomes"]) == r["fingerprint"], "row %d is not the list its fingerprint names" % r["id"]
        out.append({"id": r["id"], "college": r["college"], "course": r["course_code"], "kind": r["kind"],
                    "from": r["fingerprint"], "to": fingerprint(whole), "lines": len(whole),
                    "title": None if letters_mended(title) == title else [title, letters_mended(title)],
                    "spots": {str(n): spots(x) for n, x in enumerate(r["outcomes"], 1) if spots(x)}})
    return out


def q(text: str | None) -> str:
    return "null" if text is None else "'" + text.replace("'", "''") + "'"


def pieces(e: dict, back: bool) -> list[tuple]:
    """The (row, line, order, start, length, letter) that write each changed line: what stands before a spot, then its
    letter, and the rest of the line last. `back` writes the broken line from the whole one."""
    out = []
    for n, found in e["spots"].items():
        at = moved = 0
        for k, (start, broken, whole) in enumerate(found, 1):
            old, new = (whole, broken) if back else (broken, whole)
            place = start + moved if back else start
            out.append((e["id"], int(n), k, at + 1, place - at, new))
            at, moved = place + len(old), moved + len(whole) - len(broken)
        out.append((e["id"], int(n), len(found) + 1, at + 1, None, ""))
    return out


def rows_md5(rec: dict) -> str:
    return hashlib.md5(json.dumps(rec["updated"], ensure_ascii=False).encode()).hexdigest()


def sql(rec: dict, back: bool) -> str:
    up, by = rec["updated"], Counter(e["college"] for e in rec["updated"])
    fps = lambda e: (e["to"], e["from"]) if back else (e["from"], e["to"])
    names = lambda e: (None, None) if not e["title"] else tuple(reversed(e["title"])) if back else tuple(e["title"])
    top = ("""-- Undo of %s: each letter goes back to the parts its page prints. It stands alone and runs through
-- kb/migrations/.apply. A row changed since then refuses the whole file.
""" % FORWARD) if back else ("""-- Letters a page broke are made whole: %d letters in %d lists and titles, objectives and SLOs (kind) alike (S880).
-- "Fix a wrong rule at its source" (CLAUDE.md): the readers and the load mend them from now on by the one rule in
-- kb/_course_outcomes_headings.py; this file gives the live rows the lists that rule gives.
-- By college: %s.
-- Merging this file applies nothing: a later one-line pull request names it in kb/migrations/.apply (supabase-migrate.yml).
-- Privacy (Rule 10 a3): published course outline text; no student or staff detail.
-- RECEIPT: %s
-- ROLLBACK: %s
""" % (sum(len(f) for e in up for f in e["spots"].values()) + sum(1 for e in up if e["title"]), len(up),
       "; ".join("%s %d" % c for c in sorted(by.items())), RECEIPT, UNDO))
    values = lambda rows: ",\n".join("  (%s)" % r for r in rows)
    return """-- declared-rows: public.course_outcomes %(n)d
%(top)s-- Written by kb/_outcome_letters_fix.py from the live rows of %(read_at)s; rows md5 %(md5)s.
-- The guard: each row is found by id and must still hold the list and title as they were read (its fingerprint, and the
-- md5 of its outcomes), and each new list must hash to its planned fingerprint. All %(n)d or nothing is written.

with plan(id, from_fp, to_fp, old_title, new_title) as (values
%(plan)s
), piece(id, line, k, start, len, letter) as (values
%(pieces)s
), target as (
  select o.id, p.to_fp, coalesce(p.new_title, o.course_title) as title, n.outcomes
  from plan p join public.course_outcomes o on o.id = p.id
  cross join lateral (
    select jsonb_agg(to_jsonb(coalesce((
        select string_agg(case when c.len is null then substr(e.line, c.start) else substr(e.line, c.start, c.len) end
                          || c.letter, '' order by c.k)
        from piece c where c.id = p.id and c.line = e.n), e.line)) order by e.n) as outcomes
    from jsonb_array_elements_text(o.outcomes) with ordinality e(line, n)) n
  where o.fingerprint = p.from_fp and md5(o.outcomes::text) = p.from_fp and md5(n.outcomes::text) = p.to_fp
    and (p.old_title is null or o.course_title = p.old_title)
), guard as (
  select count(*) as n, count(*) = %(n)d as ok from target
), changed as (
  update public.course_outcomes o set outcomes = t.outcomes, fingerprint = t.to_fp, course_title = t.title
    from target t, guard g where g.ok and o.id = t.id
  returning o.id
)
select case when g.ok then jsonb_build_object('updated', (select count(*) from changed))
            else ('refused by the guard: ' || g.n || ' of %(n)d rows stand as they were read')::int::text::jsonb end as result
from guard g;
""" % {"n": len(up), "top": top, "read_at": rec["read_at"], "md5": rows_md5(rec),
       "plan": values("%d, '%s', '%s', %s, %s" % (e["id"], *fps(e), *((q(t) + ("::text" if i == 0 else "")) for t in names(e)))
                      for i, e in enumerate(up)),
       "pieces": values("%d, %d, %d, %d, %s, %s" % (i, n, k, at, ("null" if ln is None else ln) if j else "%s::int" % ln, q(x))
                        for j, (i, n, k, at, ln, x) in enumerate(p for e in up for p in pieces(e, back)))}


def problems(rec: dict, forward: str, undo: str) -> list[str]:
    out = ["%s is not the file the receipt gives" % p for p, text, back in ((FORWARD, forward, False), (UNDO, undo, True))
           if text != sql(rec, back)]
    for e in rec["updated"]:
        for found in e["spots"].values():
            if any(whole_letter(broken) != whole or not BROKEN_LETTER.fullmatch(broken) for _, broken, whole in found):
                out.append("row %d: a spot is not a broken letter and its whole one" % e["id"])
    return out


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--rows", help="the live rows, as ROWS_SQL gives them (JSON)")
    ap.add_argument("--read-at", help="when they were read")
    ap.add_argument("--table-rows", type=int, help="the table's rows at that moment")
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    path = lambda p: os.path.join(ROOT, p)
    if a.check:
        rec = json.load(open(path(RECEIPT), encoding="utf-8"))
        bad = problems(rec, *(open(path(p), encoding="utf-8").read() for p in (FORWARD, UNDO)))
        print("\n".join(bad) or "%d rows: the files hold what the receipt says" % len(rec["updated"]))
        return 1 if bad else 0
    rec = {"_what": "Receipt for %s: the letters a page broke are made whole." % FORWARD, "migration": FORWARD,
           "rollback": UNDO, "filer": "kb/_outcome_letters_fix.py", "table": "public.course_outcomes", "read_at": a.read_at,
           "table_rows_when_read": a.table_rows, "applied": None, "updated": plan(json.load(open(a.rows, encoding="utf-8")))}
    rec["rows_md5"] = rows_md5(rec)
    for p, back in ((FORWARD, False), (UNDO, True)):
        open(path(p), "w", encoding="utf-8").write(sql(rec, back))
    head = json.dumps({k: v for k, v in rec.items() if k != "updated"}, ensure_ascii=False, indent=1)[:-2]
    body = ",\n".join("  " + json.dumps(e, ensure_ascii=False) for e in rec["updated"])
    open(path(RECEIPT), "w", encoding="utf-8").write(head + ',\n "updated": [\n' + body + "\n ]\n}\n")
    print("%d rows, %d letters in %d lines, %d titles" % (len(rec["updated"]), sum(len(f) for e in rec["updated"] for f in e["spots"].values()),
          sum(len(e["spots"]) for e in rec["updated"]), sum(1 for e in rec["updated"] if e["title"])))
    return 0


if __name__ == "__main__":
    sys.exit(main())
