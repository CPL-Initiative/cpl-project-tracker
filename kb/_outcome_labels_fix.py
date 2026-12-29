#!/usr/bin/env python3
"""Take the label off the head of each learning outcome in public.course_outcomes ("ACCT 120 SLO1 - Post entries" reads
"Post entries"), and flag the lists whose labels carry another course's number. The migration, its undo and its receipt,
each written from one live read and none of them applied here (S880).

  python3 kb/_outcome_labels_fix.py --rows rows.json --read-at T --table-rows N   write the files from the live rows
  python3 kb/_outcome_labels_fix.py --check                                       the SQL files hold what the receipt says

THE RULE is the readers' own (label_end in kb/_course_outcomes_headings.py), run here on each live row, so a row this
migration changes is the row the next load of the same read would file: same lines, same fingerprint.

WHAT EACH ROW MEETS
  updated   its labels leave; a line that was a label alone leaves with it
  flagged   a label names another course: that line stays as printed, and the row carries the flag and its confidence cap
  left      a row of the read that stands as it is, counted with its reason
No word of an outcome is edited: the SQL names how many characters leave the head of each line, never a new text.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from _course_outcomes_headings import OTHER_COURSE_FLAG, label_end, other_course_marks  # noqa: E402
from _course_outcomes_load import fingerprint  # noqa: E402

STEM = "kb/migrations/2026-12-29_s880_outcome_labels"
FORWARD, RECEIPT = STEM + ".sql", STEM + "_receipt.json"
UNDO = [STEM + "_rollback_%d.sql" % n for n in (1, 2)]
COLUMNS = ("id", "college", "course_code", "source_url", "kind", "outcomes", "maps_to", "shape", "fingerprint",
           "confidence", "flags")
# The live rows a label may open; --rows takes the answer as a JSON list.
ROWS_SQL = r"""select %s from public.course_outcomes o where o.kind = 'slo' and o.outcomes::text ~*
 '"[^"]{0,44}\m(c?slo|outcomes?)[[:space:]\u00a0]*[#(]?[[:space:]\u00a0]*[0-9]' order by o.id""" % ", ".join(
    "o." + c for c in COLUMNS)


def plan(rows: list[dict]) -> dict:
    out = {"updated": [], "left": Counter()}
    for r in rows:
        ends = [label_end(x, r["course_code"]) for x in r["outcomes"]]
        cuts, other = [n for n, _ in ends], any(o for _, o in ends)
        kept = [x[n:] for x, n in zip(r["outcomes"], cuts) if x[n:].strip()]
        marks = other_course_marks(r["confidence"], r["flags"]) if other and OTHER_COURSE_FLAG not in (r["flags"] or []) else None
        if not any(cuts) and not marks:
            out["left"]["no label the rule takes off"] += 1
            continue
        if not kept:
            out["left"]["held: the list is labels alone"] += 1
            continue
        if len(kept) < len(cuts) and r["maps_to"] is not None:
            out["left"]["held: a label stands alone in a list with a map"] += 1
            continue
        assert fingerprint(r["outcomes"]) == r["fingerprint"], r["id"]
        out["updated"].append({
            "id": r["id"], "college": r["college"], "course_code": r["course_code"], "cuts": cuts,
            "heads": [x[:n] for x, n in zip(r["outcomes"], cuts)], "from": r["fingerprint"], "to": fingerprint(kept),
            "shape": [r["shape"], "list" if len(kept) > 1 else "paragraph"],
            "whole": r["outcomes"] if len(kept) < len(cuts) else None,
            "marks": {"before": [r["confidence"], r["flags"]], "after": list(marks)} if marks else None})
    out["left"] = dict(sorted(out["left"].items()))
    return out


def q(text) -> str:
    return "null" if text is None else "'" + str(text).replace("'", "''") + "'"


def ints(xs) -> str:
    return "'{%s}'::int[]" % ",".join(map(str, xs))


def texts(xs) -> str:
    return "null::text[]" if xs is None else "array[%s]::text[]" % ",".join(q(x) for x in xs)


def lines(rows: list[str]) -> str:
    return ",\n".join("  (%s)" % r for r in rows)


def rows_md5(rec: dict) -> str:
    return hashlib.md5(json.dumps([[e["id"], e["cuts"], e["from"], e["to"], e["marks"]] for e in rec["updated"]],
                                  ensure_ascii=False).encode()).hexdigest()


GUARD = """), guard as (
  select count(*) as n, count(*) = %(n)d as ok from target
), changed as (
  update public.course_outcomes o set %(sets)s
    from target t, guard g where g.ok and o.id = t.id
  returning o.id
)
select case when g.ok then jsonb_build_object('updated', (select count(*) from changed))
            else ('refused by the guard: ' || g.n || ' of %(n)d rows stand as they were read')::int::text::jsonb end as result
from guard g;
"""


def forward(rec: dict) -> str:
    up = rec["updated"]
    by = Counter(e["college"] for e in up)
    off = sum(1 for e in up for n in e["cuts"] if n)
    named = lambda e: "%d, %s, '%s', '%s', %s, %s" % (
        e["id"], ints(e["cuts"]), e["from"], e["to"], "null::smallint" if not e["marks"] else e["marks"]["after"][0],
        texts(e["marks"] and e["marks"]["after"][1]))
    return """-- declared-rows: public.course_outcomes %(n)d
-- The label at the head of a learning outcome leaves its line ("ACCT 120 SLO1 - Post entries" reads "Post entries"):
-- %(off)d labels in %(n)d lists; %(flags)d of these rows carry a label with another course's number, so those lines stay as
-- printed and the row takes the flag %(flag)s with a confidence of at most 75 (S880).
-- "Fix a wrong rule at its source" (CLAUDE.md): the readers and the load take a label off from now on by the one rule in
-- kb/_course_outcomes_headings.py; this file gives the live rows the lists that rule gives.
-- Written by kb/_outcome_labels_fix.py from the live rows of %(read_at)s; rows md5 %(md5)s.
-- By college: %(colleges)s.
-- No outcome's words change: `cuts` counts the characters that leave the head of each line, and the SQL holds no new text.
-- The guard: each row is found by id and must still hold the list as it was read (its fingerprint, and the md5 of its
-- outcomes), and each new list must hash to its planned fingerprint. All %(n)d or nothing is written.
-- Merging this file applies nothing: a later one-line pull request names it in kb/migrations/.apply (supabase-migrate.yml).
-- Privacy (Rule 10 a3): published course outline text; no student or staff detail.
-- RECEIPT: %(receipt)s
-- ROLLBACK, two files that stand alone:%(undo)s

with plan(id, cuts, from_fp, to_fp, conf, marks) as (values
%(plan)s
), target as (
  select o.id, p.to_fp, p.conf, p.marks, n.outcomes
  from plan p join public.course_outcomes o on o.id = p.id
  cross join lateral (
    select jsonb_agg(to_jsonb(substr(e.line, p.cuts[e.n] + 1)) order by e.n) as outcomes
    from jsonb_array_elements_text(o.outcomes) with ordinality e(line, n)
    where substr(e.line, p.cuts[e.n] + 1) ~ '[^[:space:]\\u00a0]') n
  where o.fingerprint = p.from_fp and md5(o.outcomes::text) = p.from_fp and md5(n.outcomes::text) = p.to_fp
    and jsonb_array_length(o.outcomes) = cardinality(p.cuts)
%(guard)s""" % {
        "n": len(up), "off": off, "flags": sum(1 for e in up if e["marks"]), "flag": OTHER_COURSE_FLAG,
        "read_at": rec["read_at"], "md5": rows_md5(rec), "receipt": RECEIPT, "undo": "".join("\n--   " + x for x in UNDO),
        "colleges": "; ".join("%s %d" % c for c in sorted(by.items())), "plan": lines([named(e) for e in up]),
        "guard": GUARD % {"n": len(up), "sets": "outcomes = t.outcomes, fingerprint = t.to_fp,\n"
                          "         shape = case when jsonb_array_length(t.outcomes) > 1 then 'list' else 'paragraph' end,\n"
                          "         confidence = coalesce(t.conf, o.confidence), flags = coalesce(t.marks, o.flags)"}}


def undo(rec: dict) -> list[str]:
    """Two files, each for its half of the rows: every line takes its label back, and a list that lost a line comes back whole."""
    up, half = rec["updated"], (len(rec["updated"]) + 1) // 2
    out = []
    for part, rows in enumerate((up[:half], up[half:]), 1):
        named = lambda e: "%d, '%s', '%s', %s, %s::jsonb, %s, %s, %s::smallint, %s" % (
            e["id"], e["to"], e["from"], texts(None if e["whole"] else e["heads"]),
            q(json.dumps(e["whole"], ensure_ascii=False)) if e["whole"] else "null", q(e["shape"][0]),
            "true" if e["marks"] else "false", "null" if not e["marks"] or e["marks"]["before"][0] is None else e["marks"]["before"][0],
            texts(e["marks"] and e["marks"]["before"][1]))
        out.append("""-- declared-rows: public.course_outcomes %(n)d
-- Undo, part %(part)d of 2, of %(forward)s: %(n)d rows take back the labels their lines were printed with.
-- It stands alone and runs through kb/migrations/.apply. A row changed since then refuses the whole file.
-- Written by kb/_outcome_labels_fix.py; rows md5 of the forward file %(md5)s.

with plan(id, from_fp, to_fp, heads, whole, shape, marked, conf, marks) as (values
%(plan)s
), target as (
  select o.id, p.to_fp, p.shape, p.marked, p.conf, p.marks, n.outcomes
  from plan p join public.course_outcomes o on o.id = p.id
  cross join lateral (
    select coalesce(p.whole, (select jsonb_agg(to_jsonb(p.heads[e.n] || e.line) order by e.n)
                              from jsonb_array_elements_text(o.outcomes) with ordinality e(line, n))) as outcomes) n
  where o.fingerprint = p.from_fp and md5(o.outcomes::text) = p.from_fp and md5(n.outcomes::text) = p.to_fp
%(guard)s""" % {"n": len(rows), "part": part, "forward": FORWARD, "md5": rows_md5(rec), "plan": lines([named(e) for e in rows]),
                "guard": GUARD % {"n": len(rows), "sets": "outcomes = t.outcomes, fingerprint = t.to_fp, shape = t.shape,\n"
                                  "         confidence = case when t.marked then t.conf else o.confidence end,\n"
                                  "         flags = case when t.marked then t.marks else o.flags end"}})
    return out


def problems(rec: dict, forward_text: str, undo_texts: list[str]) -> list[str]:
    out = []
    if forward_text != forward(rec):
        out.append("%s is not the file the receipt gives" % FORWARD)
    for path, text, want in zip(UNDO, undo_texts, undo(rec)):
        if text != want:
            out.append("%s is not the file the receipt gives" % path)
    for e in rec["updated"]:
        if len(e["cuts"]) != len(e["heads"]) or any(len(h) != n for h, n in zip(e["heads"], e["cuts"])):
            out.append("row %d: a label and its count differ" % e["id"])
        if any(h and not re.search(r"(?i)slo|outcome", h) for h in e["heads"]):
            out.append("row %d: something other than a label would leave" % e["id"])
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
        bad = problems(rec, open(path(FORWARD), encoding="utf-8").read(), [open(path(p), encoding="utf-8").read() for p in UNDO])
        print("\n".join(bad) or "%d rows: the files hold what the receipt says" % len(rec["updated"]))
        return 1 if bad else 0
    got = plan(json.load(open(a.rows, encoding="utf-8")))
    rec = {"_what": "Receipt for %s: the label leaves the head of each learning outcome." % FORWARD, "migration": FORWARD,
           "rollback": UNDO, "filer": "kb/_outcome_labels_fix.py", "table": "public.course_outcomes", "read_at": a.read_at,
           "table_rows_when_read": a.table_rows, "applied": None, "left": got["left"], "updated": got["updated"]}
    rec["rows_md5"] = rows_md5(rec)
    texts_ = [forward(rec)] + undo(rec)
    for p, t in zip([FORWARD] + UNDO, texts_):
        open(path(p), "w", encoding="utf-8").write(t)
    head = json.dumps({k: v for k, v in rec.items() if k != "updated"}, ensure_ascii=False, indent=1)[:-2]
    body = ",\n".join("  " + json.dumps(e, ensure_ascii=False) for e in rec["updated"])
    open(path(RECEIPT), "w", encoding="utf-8").write(head + ',\n "updated": [\n' + body + "\n ]\n}\n")
    bad = problems(rec, texts_[0], texts_[1:])
    print("%d rows, %d labels, %d flagged; left: %s; sizes KB: %s" % (
        len(rec["updated"]), sum(1 for e in rec["updated"] for n in e["cuts"] if n), sum(1 for e in rec["updated"] if e["marks"]),
        rec["left"], [len(t.encode()) // 1024 for t in texts_]))
    print("\n".join(bad[:10]))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
