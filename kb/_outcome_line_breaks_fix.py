#!/usr/bin/env python3
"""Read the line breaks that course outlines print as a backslash and an n in public.course_outcomes: the migration, its
undo and its receipt, each written from one live read and none of them applied here (S881).

  python3 kb/_outcome_line_breaks_fix.py --rows live.json --read-at T --table-rows N   write the three files
  python3 kb/_outcome_line_breaks_fix.py --check     the two SQL files hold what the receipt says, and the load files the
                                                     same lists from its committed reads

THE RULE is the readers' own (settle_lists in kb/_course_outcomes_headings.py), run here on each live row, so a row this
migration changes is the row the next load of the same read files: same lines, same fingerprint.

A CHANGED LIST is written as its new lines, with a number for each line that stays: its place in the list before. A list
loses its breaks and the outline form's own words, and the plan stops at a list that would lose anything else. Where the
page holds the new list already, from a read that printed no such break, the row leaves. The undo is exact: it writes
each list as it was, and puts the row that left back whole, with its id.
"""
from __future__ import annotations

import argparse
import difflib
import hashlib
import json
import os
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from _course_outcomes_headings import form_lines, lines_of  # noqa: E402
from _course_outcomes_load import fingerprint, read_files, rows_from  # noqa: E402
from _outcome_form_words_fix import settled  # noqa: E402
from _outcome_headings_fix import PAGE, ROOT, doc, dump, read, shape  # noqa: E402

STEM = "kb/migrations/2027-01-01_s881_outcome_line_breaks"
FORWARD, UNDO, RECEIPT = STEM + ".sql", STEM + "_rollback.sql", STEM + "_receipt.json"
# The folders of kb/course_outcomes/ that hold each college's committed reads.
FOLDERS = {"Antelope Valley College": ("elumen_avc",), "Bakersfield College": ("elumen_bakersfield",),
           "Cerritos College": ("elumen_cerritos",), "Citrus College": ("citruscollege",),
           "Coastline Community College": ("cccd",), "Golden West College": ("cccd",),
           "Long Beach City College": ("lbcc_public",), "Los Medanos College": ("lmc", "elumen_lmc"),
           "Mendocino College": ("elumen_mendocino",), "Moorpark College": ("vcccd_moorpark",),
           "Orange Coast College": ("cccd",), "Oxnard College": ("vcccd_oxnard",), "Sierra College": ("sierra",),
           "Ventura College": ("vcccd_ventura",)}
COLUMNS = ("id", "college", "course_code", "course_title", "heading", "lead", "outcomes", "maps_to", "shape", "fingerprint",
           "source_url", "source_kind", "source_system", "read_run", "loaded_at", "kind", "confidence", "flags")
# A list of either kind with a written-out break. A line with a backslash before another letter uses it as a slash
# ("motivations\behaviors\norms"), and there only the doubled one is a break.
BROKEN = r"""exists (select 1 from jsonb_array_elements_text(o.outcomes) x(line)
      where x.line ~ '\\\\n' or (x.line ~ '\\n' and x.line !~ '(^|[^\\])\\[A-Za-mo-z]'))"""
ROWS_SQL = """select jsonb_build_object('read_at', now(), 'table_rows', (select count(*) from public.course_outcomes), 'rows',
 (select jsonb_agg(to_jsonb(o) || jsonb_build_object('beside',
    (select jsonb_agg(jsonb_build_array(s.id, s.fingerprint)) from public.course_outcomes s where s.kind = o.kind and s.id <> o.id
      and (s.college, s.course_code, s.source_url) = (o.college, o.course_code, o.source_url))) order by o.id)
  from public.course_outcomes o   -- o.kind is either
  where strpos(o.outcomes::text, '\\\\n') > 0)) as result"""


def told(lines: list[str], other: list[str]) -> list:
    """The list as its lines, with a number for each line that `other` holds too: its place there, counted from 1."""
    out: list = list(lines)
    for same in difflib.SequenceMatcher(None, other, lines, autojunk=False).get_matching_blocks():
        out[same.b:same.b + same.size] = range(same.a + 1, same.a + same.size + 1)
    return out


def whole(said: list, other: list[str]) -> list[str]:
    """The list that told() wrote down, from the list it was compared with."""
    return [other[x - 1] if isinstance(x, int) else x for x in said]


def plan(rows: list[dict]) -> dict:
    """{"updated", "deleted", "left"}: one entry per row whose list changes, by id; per row whose page holds the new list
    already; and per row the rule leaves as it is. A row the SQL has no case for stops the plan."""
    out: dict[str, list] = {"updated": [], "deleted": [], "left": []}
    for r in sorted(rows, key=lambda r: r["id"]):
        lines, lead = settled(r)
        if lines == r["outcomes"]:
            out["left"].append({"id": r["id"], **{k: r[k] for k in PAGE}, "lines": [x for x in lines if "\\n" in x]})
            continue
        broken = Counter(y for x in r["outcomes"] for y in lines_of(x))
        gone = list((broken - Counter(lines)).elements())
        stop = ("is not the list its fingerprint names" if fingerprint(r["outcomes"]) != r["fingerprint"] else
                "names another shape than its list has" if shape(r["outcomes"]) != r["shape"] else
                "would be left empty" if not lines else
                "takes another lead" if lead != r["lead"] else
                "says what each outcome maps to" if r["maps_to"] is not None else
                "loses a line that is not the outline form's own" if not all(form_lines([x], r["source_url"], r["kind"]) for x in gone) else
                "gains words" if Counter(lines) - broken else None)
        if stop:
            raise SystemExit("row %s, %s %s (%s): the list %s" % (r["id"], r["college"], r["course_code"], r["kind"], stop))
        to, after = fingerprint(lines), told(lines, r["outcomes"])
        same = next((i for i, fp in r.get("beside") or [] if fp == to), None)
        if same:
            out["deleted"].append({"id": r["id"], "same": same, "from": r["fingerprint"], "to": to, "after": after,
                                   "row": {k: r[k] for k in COLUMNS}})
        else:
            out["updated"].append({"id": r["id"], **{k: r[k] for k in PAGE}, "read_run": r["read_run"], "from": r["fingerprint"],
                                   "to": to, **({"leave": gone} if gone else {}), "before": r["outcomes"], "after": after})
    return out


def counts(up: list[dict]) -> list[dict]:
    """The changes by college and kind: the lists, and their lines before and after."""
    n = defaultdict(lambda: [0, 0, 0])
    for e in up:
        for i, more in enumerate((1, len(e["before"]), len(e["after"]))):
            n[e["college"], e["kind"]][i] += more
    return [{"college": c, "kind": k, "lists": v[0], "lines": v[1:]} for (c, k), v in sorted(n.items())]


def rows_md5(rec: dict) -> str:
    return hashlib.md5(json.dumps([rec["updated"], rec["deleted"]], ensure_ascii=False).encode()).hexdigest()


# ── The SQL ─────────────────────────────────────────────────────────────
# One statement both ways: the new lists are built from the old ones, the guard looks at every row before one changes.
STATEMENT = """with plan(id, from_fp, to_fp, same, lines) as (values
%(rows)s
), target as (
  select o.id, p.to_fp, p.same, n.outcomes
  from plan p join public.course_outcomes o on o.id = p.id
  cross join lateral (
    select jsonb_agg(case when jsonb_typeof(x.line) = 'number' then o.outcomes -> (x.line::int - 1) else x.line end
                     order by x.n) as outcomes
    from jsonb_array_elements(p.lines::jsonb) with ordinality x(line, n)) n
  where o.fingerprint = p.from_fp and md5(o.outcomes::text) = p.from_fp and md5(n.outcomes::text) = p.to_fp
    and o.maps_to is null and (p.same is null or exists (
      select 1 from public.course_outcomes s where s.id = p.same and s.kind = o.kind and s.outcomes = n.outcomes
        and (s.college, s.course_code, s.source_url) = (o.college, o.course_code, o.source_url)))
), guard as (
  select %(seen)s
), changed as (
  update public.course_outcomes o
     set outcomes = t.outcomes, fingerprint = t.to_fp,
         shape = case when jsonb_array_length(t.outcomes) > 1 then 'list' else 'paragraph' end
    from target t, guard g where g.ok and t.same is null and o.id = t.id
  returning o.id
), %(moved)s
)
select case when g.ok then jsonb_build_object('updated', (select count(*) from changed), %(result)s)
            else (%(refused)s)::int::text::jsonb end as result
from guard g;
"""


def forward(rec: dict) -> str:
    up, out, left = rec["updated"], rec["deleted"], rec["left"]
    n, by = len(up) + len(out), Counter([e["college"] for e in up] + [e["row"]["college"] for e in out])
    return """-- declared-rows: public.course_outcomes %(n)d
-- The line breaks that %(n)d lists of course outcomes hold as a backslash and an n are read as what they stand for (S881).
-- Between two outcomes the break is a new line of the list. In a sentence, or under a heading, it is one space. The outline
-- form's own word before a break ("Part 1:", "Effective Fall 2018") leaves the list. Nothing else changes: in %(up)d lists,
-- %(before)s lines become %(after)s.
%(same)s-- "Fix a wrong rule at its source" (CLAUDE.md): the readers and the load read such a break from now on by the one rule in
-- kb/_course_outcomes_headings.py; this file gives the live rows the lists that rule gives.
-- By college: %(colleges)s.
%(left)s-- Written by kb/_outcome_line_breaks_fix.py from the live rows of %(read_at)s; rows md5 %(md5)s.
-- `lines` is the new list: a number is a line that stays, by its place in the list before, and a text is a new line.
-- The guard: each row is found by id and must still hold the list as it was read (its fingerprint, and the md5 of its
-- outcomes), and each new list must hash to its planned fingerprint. The lists that hold a break are counted again, and
-- there are %(n)d of them, no more and no fewer. All %(n)d or nothing is written.
-- Merging this file applies nothing: a later one-line pull request names it in kb/migrations/.apply (supabase-migrate.yml).
-- Privacy (Rule 10 a3): published course outline text; no student or staff detail.
-- RECEIPT: %(receipt)s
-- ROLLBACK: %(undo)s

""" % {"n": n, "up": len(up), "before": format(sum(len(e["before"]) for e in up), ","),
       "after": format(sum(len(e["after"]) for e in up), ","),
       "same": "".join("-- Row %d (%s, %s) leaves: row %d holds the same list\n"
                       "-- word for word, from the same page, whose read printed no such break. The guard compares the two.\n" % (
                           e["id"], e["row"]["college"], e["row"]["course_code"], e["same"]) for e in out),
       "left": "".join("-- Row %d (%s, %s) stays as it is: its backslash stands for a slash, and no line breaks there.\n"
                       % (e["id"], e["college"], e["course_code"]) for e in left),
       "colleges": "; ".join("%s %d" % c for c in sorted(by.items())), "read_at": rec["read_at"], "md5": rows_md5(rec),
       "receipt": RECEIPT, "undo": UNDO} + STATEMENT % {
        "rows": ",\n".join("  (%d, '%s', '%s', %s, %s)" % (e["id"], e["from"], e["to"], e.get("same", "null::bigint"), doc(e["after"]))
                           for e in up + out),
        "seen": """t.n, b.broken, t.n = %(n)d and b.broken = %(n)d as ok
  from (select count(*) as n from target) t, (
    select count(*) as broken from public.course_outcomes o   -- o.kind is either
    where %(broken)s) b""" % {"n": n, "broken": BROKEN},
        "moved": """removed as (
  delete from public.course_outcomes o using target t, guard g where g.ok and t.same is not null and o.id = t.id
  returning o.id""",
        "result": "'deleted', (select count(*) from removed)",
        "refused": "'refused by the guard: ' || g.n || ' of %d lists stand as they were read, and ' || g.broken || ' hold a break'" % n}


def undo(rec: dict) -> str:
    up, out = rec["updated"], rec["deleted"]
    return """-- declared-rows: public.course_outcomes %(n)d
-- Undo for %(forward)s: each list takes back its line breaks and the words that left with them%(back)s.
-- It stands alone and runs through kb/migrations/.apply.
-- Written by kb/_outcome_line_breaks_fix.py from the receipt (%(receipt)s);
-- rows md5 %(md5)s.
-- The guard: each row still holds the list the migration gave it, and the list put back hashes to the fingerprint read
-- before it. All %(n)d or nothing is written: a row a later load or a person changed is restored by hand from the backup table
-- the runner made.

""" % {"n": len(up) + len(out), "forward": os.path.basename(FORWARD), "receipt": RECEIPT, "md5": rows_md5(rec),
       "back": "".join(",\n-- and row %d comes back whole, with its id" % e["id"] for e in out)} + STATEMENT % {
        "rows": ",\n".join("  (%d, '%s', '%s', null::bigint, %s)" % (
            e["id"], e["to"], e["from"], doc(told(e["before"], whole(e["after"], e["before"])))) for e in up),
        "seen": "count(*) as n, count(*) = %d as ok from target" % len(up),
        "moved": """inserted as (
  insert into public.course_outcomes (%(columns)s) overriding system value
  select %(r)s from guard g, jsonb_populate_recordset(null::public.course_outcomes, %(rows)s::jsonb) r where g.ok
  returning id""" % {"columns": ", ".join(COLUMNS), "r": ", ".join("r.%s" % c for c in COLUMNS), "rows": doc([e["row"] for e in out])},
        "result": "'inserted', (select count(*) from inserted)",
        "refused": "'refused by the guard: ' || g.n || ' of %d lists stand as the migration left them'" % len(up)}


# ── The files ────────────────────────────────────────────────────────────
def receipt(rows: list[dict], read_at: str, table_rows: int) -> dict:
    p = plan(rows)
    rec = {"_what": "Receipt for %s: the line breaks that outlines print as a backslash and an n are read." % FORWARD,
           "migration": FORWARD, "rollback": UNDO, "filer": "kb/_outcome_line_breaks_fix.py",
           "rule": "kb/_course_outcomes_headings.py", "table": "public.course_outcomes", "decided_at": "2027-01-01",
           "read_at": read_at, "table_rows_when_read": table_rows,
           "rows": {"lists_with_a_backslash_n": len(rows), **{k: len(v) for k, v in p.items()}}, "applied": None,
           "done_when": {"sql": "select count(*) as lists from public.course_outcomes o where o.kind in ('slo', 'objective') and "
                         + " ".join(BROKEN.split()), "expect": {"lists": 0}},
           "how_to_read": "updated: one entry per list. before: the list as it was read. after: the list now, where a number "
                          "is a line that stays, by its place in `before`, counted from 1. from, to: the list's fingerprint "
                          "before and after. leave: the outline form's own words that leave it. deleted: a row whose page "
                          "holds the new list already, whole, and the id of the row that stays (`same`). left: a list whose "
                          "backslash stands for a slash, and the line that says so.",
           "counts": counts(p["updated"]), **p}
    return {**rec, "rows_md5": rows_md5(rec)}


def problems(rec: dict, forward_text: str, undo_text: str) -> list[str]:
    """What does not agree between the receipt and the two SQL files and, until the migration is applied, between each list
    and the rule, which may grow after it."""
    out = ["%s is not what the receipt gives" % rel for rel, text, want in (
        (FORWARD, forward_text, forward(rec)), (UNDO, undo_text, undo(rec))) if text != want]
    if counts(rec["updated"]) != rec["counts"] or rows_md5(rec) != rec["rows_md5"]:
        out.append("the receipt's counts or md5 are not its rows'")
    for e in rec["updated"] + rec["deleted"]:
        row = e.get("row") or {**e, "outcomes": e["before"], "heading": None, "lead": None}
        after = whole(e["after"], row["outcomes"])
        if [fingerprint(row["outcomes"]), fingerprint(after)] != [e["from"], e["to"]]:
            out.append("row %d: its lists are not the ones its fingerprints name" % e["id"])
        elif not rec.get("applied") and settled(row)[0] != after:
            out.append("row %d: the rule reads its list another way" % e["id"])
    return out


def load_problems(rec: dict, folders: dict[str, tuple] = FOLDERS) -> tuple[int, list[str], int]:
    """(lists compared, what differs, lists whose read is not committed) between the receipt and the rows
    kb/_course_outcomes_load.py files from the committed reads."""
    filed, runs = defaultdict(dict), set()
    for host in sorted({h for hosts in folders.values() for h in hosts}):
        paths = read_files(host)
        runs.update(os.path.basename(p).split("_")[1] for p in paths)
        for r in rows_from(paths, host)[0]:
            filed[r["college"], r["source_url"], r["kind"]][r["fingerprint"]] = r["outcomes"]
    compared, away, out = 0, 0, []
    for e in rec["updated"] + rec["deleted"]:
        r = e.get("row") or {**e, "outcomes": e["before"]}
        if r["college"] not in folders:
            continue
        lines = filed[r["college"], r["source_url"], r["kind"]].get(e["to"])
        if lines is None and str(r["read_run"]) not in runs:
            away += 1
            continue
        compared += 1
        if lines != whole(e["after"], r["outcomes"]):
            out.append("%s %s (%s): the load files another list" % (r["college"], r["course_code"], r["kind"]))
    return compared, out, away


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--rows", help="the live rows, as ROWS_SQL gives them (JSON)")
    ap.add_argument("--read-at", help="when they were read")
    ap.add_argument("--table-rows", type=int, help="the table's rows at that moment")
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    if a.rows:
        rec = receipt(json.load(open(a.rows, encoding="utf-8")), a.read_at, a.table_rows)
        for rel, text in ((RECEIPT, dump(rec)), (FORWARD, forward(rec)), (UNDO, undo(rec))):
            with open(os.path.join(ROOT, rel), "w", encoding="utf-8") as f:
                f.write(text)
            print("wrote %s (%d bytes)" % (rel, len(text.encode())))
    elif not a.check:
        ap.error("--rows or --check")
    rec = json.loads(read(RECEIPT))
    bad = problems(rec, read(FORWARD), read(UNDO))
    for c in rec["counts"]:
        print("  %-30s %-9s %4d lists, %4d lines before, %4d after" % (c["college"], c["kind"], c["lists"], *c["lines"]))
    print("rows: %s; md5 %s" % (json.dumps(rec["rows"]), rec["rows_md5"]))
    if not rec.get("applied"):   # a receipt of an applied change is a record, and the rule may grow after it
        compared, differs, away = load_problems(rec)
        print("lists compared with the load's own from the committed reads: %d; %d of a read that is not committed" % (compared, away))
        bad += differs
    for line in bad:
        print("PROBLEM: " + line)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
