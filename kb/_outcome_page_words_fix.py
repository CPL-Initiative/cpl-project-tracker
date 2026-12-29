#!/usr/bin/env python3
"""Take a page's own words that were filed as learning outcomes out of public.course_outcomes: the migration, its undo
and its receipt, each written from one live read and none of them applied here (S880).

  python3 kb/_outcome_page_words_fix.py --rows live.json   write the three files from the answer to ROWS_SQL
  python3 kb/_outcome_page_words_fix.py --check            the two SQL files hold what the receipt says, line by line,
                                                           and the load files the same rows from its committed reads

THE RULE is the readers' own (settle_lists in kb/_course_outcomes_headings.py), run here on each live row, so a row this
migration changes is the row the next load of the same read would file: same lines, same fingerprint. One such row,
Mission College's NTR 040, also opens with a stray bullet, which the load has dropped since after that row was filed.

WHAT EACH ROW MEETS
  updated    the page's button, its next section's lines, or the mark (and label) of an empty field leave the list
  deleted    the list held nothing else, so the page states no outcome or objective there
No word of an outcome is edited: the SQL names the places that leave a list, never a new text. The heading repair of the
same day (kb/_outcome_headings_fix.py) ran first and took the section headings.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from _course_outcomes_headings import (BUTTON, EMPTY, LABEL, PAGE_WORDS_WHY, SECTION, page_places,  # noqa: E402
                                       settle_lists)
from _course_outcomes_load import LETTER, fingerprint  # noqa: E402
from _outcome_headings_fix import (COLUMNS, PAGE, ROOT, arr, doc, dump, load_problems, pages_of, read,  # noqa: E402
                                   shape, without)

STEM = "kb/migrations/2026-12-29_s880_outcome_page_words"
FORWARD, UNDO, RECEIPT = STEM + ".sql", STEM + "_rollback.sql", STEM + "_receipt.json"
# The folder of kb/course_outcomes/ that holds each college's committed reads.
FOLDERS = {"Coastline Community College": "cccd", "College of Marin": "elumen_marin",
           "College of the Redwoods": "redwoods", "College of the Siskiyous": "siskiyous",
           "Contra Costa College": "ccc", "Fresno City College": "fresnocitycollege_simplesyllabus",
           "Los Angeles Pierce College": "laccd", "Los Angeles Southwest College": "laccd",
           "Mission College": "mission", "Orange Coast College": "cccd", "Santa Ana College": "sac",
           "Santiago Canyon College": "sac", "Solano Community College": "elumen_solano",
           "Victor Valley College": "victorvalley"}
NO_LETTER = "no_letter"
WHY = {**{w: PAGE_WORDS_WHY[w] for w in (BUTTON, SECTION, EMPTY, LABEL)},
       NO_LETTER: "a stray mark with no letter in it, which the load drops"}

# The rule in SQL, for the reads around the apply: a line that starts or marks each case. On 2026-12-29 it found lines
# in the same 859 rows as the rule, which also takes the lines between them. It reads SLO and objective rows alike, for
# a row of either kind can hold a page's own word.
LINES_SQL = r"""from public.course_outcomes o cross join lateral jsonb_array_elements_text(o.outcomes) e(raw)
cross join lateral (select btrim(regexp_replace(e.raw, '\s+', ' ', 'g')) as line) t
where ((t.line = 'Toggle' and o.source_url ~* '\.elumenapp\.com/catalog/')
 or t.line ~ '^(Method\(s\) of Instruction|© ?\d{4}\y.*|Back to top|[Nn]/[Aa])$'
 or (t.line ~ '^N' and t.line ~* '^n(ot applicable|one|o (slo|objective)s? available)$')
 or (t.line ~ '^T' and t.line ~* '^to be determined$')
 or (t.line in ('NULL', '"NULL"') and jsonb_array_length(o.outcomes) = 1))"""
# Every live row of each course of those colleges that holds such a line; --rows takes the answer as a JSON list.
ROWS_SQL = """with hit as (select distinct o.college, o.course_code %s
 and o.college in (%s))
-- rows of either kind, for the rule reads a page's SLOs beside its objectives
select %s from public.course_outcomes o join hit using (college, course_code) order by id""" % (
    LINES_SQL, ", ".join("'%s'" % c for c in FOLDERS),
    ", ".join("loaded_at::text as loaded_at" if c == "loaded_at" else c for c in COLUMNS))


def leaving(lines: list[str], url: str, kind: str) -> dict[int, str]:
    """{place: why} for each line that leaves a live list: the page's own words, and a line with no letter beside one."""
    words = page_places(lines, url, kind)
    return {**{i: NO_LETTER for i, x in enumerate(lines) if words and not LETTER.search(x)}, **words}


def plan(rows: list[dict]) -> dict:
    """{"updated", "deleted"} for the live rows, each entry with its before-values and the reason of each line that
    leaves, sorted by id. A row the SQL has no case for stops the plan."""
    out: dict[str, list] = {"updated": [], "deleted": []}
    keys = Counter()
    for page in pages_of(rows):
        slo, objective = page.get("slo"), page.get("objective")
        url = (slo or objective)["source_url"]
        got = settle_lists({"outcomes": slo["outcomes"] if slo else [], "shape": slo["shape"] if slo else "none",
                            "maps_to": slo["maps_to"] if slo else None, "report": url,
                            "objectives": objective["outcomes"] if objective else []})
        if got.get("heading_rule"):
            raise SystemExit("%s: a heading still stands in the lists" % url)
        for r, lines in ((slo, got["outcomes"]), (objective, got["objectives"])):
            if not r:
                continue
            why = leaving(r["outcomes"], url, r["kind"])
            places = sorted(why)
            lines = [x for x in lines if not places or LETTER.search(x)]
            if without(r["outcomes"], places) != lines or (places and r["maps_to"]):
                raise SystemExit("row %s: the places do not give the rule's list, or it holds mappings" % r["id"])
            if lines:
                keys[tuple(r[k] for k in PAGE) + (fingerprint(lines),)] += 1
            if not places:
                continue
            reasons = [why[i] for i in places]
            if not lines:
                out["deleted"].append({"why": reasons, "row": {k: r[k] for k in COLUMNS}})
                continue
            out["updated"].append({
                "id": r["id"], **{k: r[k] for k in PAGE}, "read_run": r["read_run"], "places": places, "why": reasons,
                "before": {"outcomes": r["outcomes"], "fingerprint": r["fingerprint"], "shape": r["shape"]},
                "after": {"fingerprint": fingerprint(lines), "shape": shape(lines)}})
    if max(keys.values(), default=0) > 1:
        raise SystemExit("two rows of one page would hold the same list, which the table's unique key refuses")
    out["updated"].sort(key=lambda e: e["id"])
    out["deleted"].sort(key=lambda e: e["row"]["id"])
    return out


def counts(rec: dict) -> list[dict]:
    """The changes by college and kind: rows, and the lines that leave for each reason."""
    n: dict[tuple, Counter] = defaultdict(Counter)
    for change, entries in (("updated", rec["updated"]), ("deleted", rec["deleted"])):
        for e in entries:
            r = e.get("row") or e
            n[(r["college"], r["kind"], change)].update(["rows"] + e["why"])
    return [{"college": c, "kind": k, "change": ch, "rows": v["rows"], "lines": {w: v[w] for w in WHY if v[w]}}
            for (c, k, ch), v in sorted(n.items())]


# ── The SQL ──────────────────────────────────────────────────────────────────────────────────────────────────────────
def values(rec: dict, row) -> str:
    """The updated rows as VALUES, each group of one college, kind and set of reasons under its comment."""
    groups: dict[tuple, list] = defaultdict(list)
    for e in rec["updated"]:
        groups[(e["college"], e["kind"], tuple(w for w in WHY if w in e["why"]))].append(e)
    out, left = [], len(rec["updated"])
    for (college, kind, whys), entries in sorted(groups.items()):
        out.append("  -- %s, %s rows, %d: %s" % (college, "SLO" if kind == "slo" else kind, len(entries),
                                                 " and ".join(rec["why"][w] for w in whys)))
        for e in entries:
            left -= 1
            out.append("  (%s)%s" % (row(e), "," if left else ""))
    return "\n".join(out)


def rows_md5(rec: dict) -> str:
    body = [[e["id"], e["places"], e["before"]["fingerprint"], e["after"]["fingerprint"]] for e in rec["updated"]]
    body += [[e["row"]["id"], e["row"]["fingerprint"]] for e in rec["deleted"]]
    return hashlib.md5(json.dumps(body, ensure_ascii=False).encode()).hexdigest()


def forward(rec: dict) -> str:
    up, gone = len(rec["updated"]), len(rec["deleted"])
    lines: dict[str, Counter] = defaultdict(Counter)
    for c in rec["counts"]:
        lines[c["college"]].update({c["change"]: c["rows"]})
    colleges = "; ".join("%s %s" % (c, ", ".join("%d %s" % (n, k) for k, n in sorted(v.items(), reverse=True)))
                         for c, v in sorted(lines.items()))
    return """-- declared-rows: public.course_outcomes %(all)d
-- A page's own words filed as learning outcomes leave the table: %(up)d rows updated, %(gone)d deleted (S880).
-- "Fix a wrong rule at its source" (CLAUDE.md): the readers and the load drop such a line from now on by the one rule
-- in kb/_course_outcomes_headings.py; this file gives the live rows the lists that rule gives.
-- Written by kb/_outcome_page_words_fix.py from the live rows of %(read_at)s; rows md5 %(md5)s.
-- By college: %(colleges)s.
-- No outcome's words change: `places` names the lines that leave a list, counted from 0, and the SQL holds no new text.
-- The guard: each row is found by id and must still hold the list as it was read (its fingerprint, and the md5 of its
-- outcomes), and each new list must hash to its planned fingerprint. All %(all)d or nothing is written.
-- Merging this file applies nothing: a later one-line pull request names it in kb/migrations/.apply (supabase-migrate.yml).
-- Privacy (Rule 10 a3): published course outline text; no student or staff detail.
-- RECEIPT: %(receipt)s
-- ROLLBACK: %(undo)s

with plan(id, places, from_fp, to_fp) as (values
%(plan)s
), leaves(id, fp) as (values   -- the list held nothing but the mark of an empty field, so the row leaves
%(leaves)s
), target as (
  select o.id, p.to_fp, n.outcomes
  from plan p join public.course_outcomes o on o.id = p.id
  cross join lateral (select jsonb_agg(e.line order by e.n) as outcomes from jsonb_array_elements(o.outcomes)
                      with ordinality e(line, n) where (e.n - 1)::int <> all (p.places)) n
  where o.fingerprint = p.from_fp and md5(o.outcomes::text) = p.from_fp and md5(n.outcomes::text) = p.to_fp
    and o.maps_to is null
), doomed as (
  select o.id from leaves l join public.course_outcomes o on o.id = l.id
  where o.fingerprint = l.fp and md5(o.outcomes::text) = l.fp
), guard as (
  select t.n as updated, d.n as deleted, t.n = %(up)d and d.n = %(gone)d as ok
  from (select count(*) as n from target) t, (select count(*) as n from doomed) d
), changed as (
  update public.course_outcomes o
     set outcomes = t.outcomes, fingerprint = t.to_fp,
         shape = case when jsonb_array_length(t.outcomes) > 1 then 'list' else 'paragraph' end
    from target t, guard g where g.ok and o.id = t.id
  returning o.id
), removed as (
  delete from public.course_outcomes o using doomed d, guard g where g.ok and o.id = d.id
  returning o.id
)
select case when g.ok
            then jsonb_build_object('updated', (select count(*) from changed), 'deleted', (select count(*) from removed))
            else ('refused by the guard: ' || g.updated || ' of %(up)d and ' || g.deleted
                  || ' of %(gone)d rows stand as they were read')::int::text::jsonb end as result
from guard g;
""" % {"all": up + gone, "up": up, "gone": gone, "read_at": rec["read_at"], "md5": rows_md5(rec), "colleges": colleges,
       "receipt": RECEIPT, "undo": UNDO,
       "plan": values(rec, lambda e: "%d, %s, '%s', '%s'" % (e["id"], arr(e["places"], "int[]"),
                                                            e["before"]["fingerprint"], e["after"]["fingerprint"])),
       "leaves": ",\n".join("  (%d, '%s')" % (e["row"]["id"], e["row"]["fingerprint"]) for e in rec["deleted"])}


def undo(rec: dict) -> str:
    up, gone = len(rec["updated"]), len(rec["deleted"])
    return """-- declared-rows: public.course_outcomes %(all)d
-- Undo for %(forward)s: each line goes back to its place, and the deleted rows come back
-- whole with their ids and load times. Written by kb/_outcome_page_words_fix.py from the receipt
-- (%(receipt)s); rows md5 %(md5)s.
-- The guard: a row still holds the list the migration gave it, and the list put back hashes to the fingerprint read
-- before it. All %(all)d or nothing is written: a row a later load or a person changed is restored by hand from the
-- backup table the runner made.

with plan(id, places, lines, from_fp, to_fp) as (values
%(plan)s
), whole as (
  select * from jsonb_populate_recordset(null::public.course_outcomes, %(whole)s::jsonb)
), target as (
  select o.id, p.to_fp, n.outcomes
  from plan p join public.course_outcomes o on o.id = p.id
  cross join lateral (
    select jsonb_agg(x.line order by x.place) as outcomes from (
      select u.place, p.lines::jsonb -> (u.n - 1)::int as line from unnest(p.places) with ordinality u(place, n)
      union all
      select k.place, o.outcomes -> (k.n - 1)::int from (
        select s.place, row_number() over (order by s.place) as n
        from generate_series(0, jsonb_array_length(o.outcomes) + cardinality(p.places) - 1) s(place)
        where s.place <> all (p.places)) k) x) n
  where o.fingerprint = p.from_fp and md5(o.outcomes::text) = p.from_fp and md5(n.outcomes::text) = p.to_fp
), back as (   -- each deleted row, under its own id and kind
  select w.* from whole w where not exists (select 1 from public.course_outcomes o where o.id = w.id)
), guard as (
  select t.n as updated, b.n as inserted, t.n = %(up)d and b.n = %(gone)d as ok
  from (select count(*) as n from target) t, (select count(*) as n from back) b
), changed as (
  update public.course_outcomes o
     set outcomes = t.outcomes, fingerprint = t.to_fp,
         shape = case when jsonb_array_length(t.outcomes) > 1 then 'list' else 'paragraph' end
    from target t, guard g where g.ok and o.id = t.id
  returning o.id
), added as (
  insert into public.course_outcomes (%(columns)s)
  overriding system value
  select %(from_back)s from back b, guard g where g.ok
  returning id
)
select case when g.ok
            then jsonb_build_object('updated', (select count(*) from changed), 'inserted', (select count(*) from added))
            else ('refused by the guard: ' || g.updated || ' of %(up)d and ' || g.inserted
                  || ' of %(gone)d rows stand as the migration left them')::int::text::jsonb end as result
from guard g;
""" % {"all": up + gone, "up": up, "gone": gone, "forward": os.path.basename(FORWARD), "receipt": RECEIPT,
       "md5": rows_md5(rec), "columns": ", ".join(COLUMNS), "from_back": ", ".join("b." + c for c in COLUMNS),
       "plan": values(rec, lambda e: "%d, %s, %s, '%s', '%s'" % (
           e["id"], arr(e["places"], "int[]"), doc([e["before"]["outcomes"][i] for i in e["places"]]),
           e["after"]["fingerprint"], e["before"]["fingerprint"])),
       "whole": doc([e["row"] for e in rec["deleted"]])}


# ── The files ────────────────────────────────────────────────────────────────────────────────────────────────────────
def receipt(rows: list[dict], read_at: str, table_rows: int) -> dict:
    p = plan(rows)
    return {
        "_what": "Receipt for %s: a page's own words filed as outcomes leave public.course_outcomes." % FORWARD,
        "migration": FORWARD, "rollback": UNDO, "filer": "kb/_outcome_page_words_fix.py",
        "rule": "kb/_course_outcomes_headings.py", "table": "public.course_outcomes", "decided_at": "2026-12-29",
        "read_at": read_at, "table_rows_when_read": table_rows,
        "rows": {k: len(v) for k, v in p.items()}, "rows_md5": rows_md5(p),
        "done_when": {"sql": "select count(*) as page_word_lines " + LINES_SQL.replace("\n", " "),
                      "expect": {"page_word_lines": 0}},
        "why": WHY,
        "how_to_read": "places: the lines that leave the list, counted from 0. why: the reason of each, in the same "
                       "order. before: the value of each changed column as read. A deleted row is here whole.",
        "counts": counts(p), **p}


def problems(rec: dict, forward_text: str, undo_text: str) -> list[str]:
    """What does not agree between the receipt and the two SQL files, between each row's lists and its fingerprints, and
    until the migration is applied, between each row's lists and the rule, which may grow after it."""
    out = []
    if forward(rec) != forward_text:
        out.append("%s is not what the receipt gives" % FORWARD)
    if undo(rec) != undo_text:
        out.append("%s is not what the receipt gives" % UNDO)
    if counts(rec) != rec["counts"] or rows_md5(rec) != rec["rows_md5"]:
        out.append("the receipt's counts or md5 are not its rows'")
    for e in rec["updated"]:
        lines, kept = e["before"]["outcomes"], without(e["before"]["outcomes"], e["places"])
        if fingerprint(lines) != e["before"]["fingerprint"] or fingerprint(kept) != e["after"]["fingerprint"]:
            out.append("row %d: a fingerprint is not its list's" % e["id"])
        if not kept:
            out.append("row %d keeps nothing" % e["id"])
    if "applied" in rec:
        return out
    for e in rec["updated"]:
        if leaving(e["before"]["outcomes"], e["source_url"], e["kind"]) != dict(zip(e["places"], e["why"])):
            out.append("row %d loses a line the rule keeps, or keeps one it takes" % e["id"])
    for r in (e["row"] for e in rec["deleted"]):
        if len(page_places(r["outcomes"], r["source_url"], r["kind"])) != len(r["outcomes"]):
            out.append("row %d holds an outcome and would leave the table" % r["id"])
    return out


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
        print("  %-30s %-9s %3d %-7s %s" % (c["college"], c["kind"], c["rows"], c["change"],
                                            ", ".join("%s %d" % kv for kv in c["lines"].items())))
    print("rows: %s; md5 %s" % (json.dumps(rec["rows"]), rec["rows_md5"]))
    if "applied" not in rec:   # a receipt of an applied change is a record, and the rule may grow after it
        compared, later, differs = load_problems(rec, FOLDERS)
        print("rows compared with the load's own from the committed reads: %d; on a page read again later: %d"
              % (compared, later))
        bad += differs
    for line in bad:
        print("PROBLEM: " + line)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
