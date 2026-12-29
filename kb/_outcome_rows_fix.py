#!/usr/bin/env python3
"""Take the text of other parts of a course page out of public.course_outcomes: Foothill College's course descriptions,
Lake Tahoe Community College's approvals, Madera College's form, an editor's note at Moorpark College; and join the end
of a broken sentence to its start in four lists. The migration, its undo and its receipt, each written from one live
read and none of them applied here (S880).

  python3 kb/_outcome_rows_fix.py --rows rows.json --read-at T --table-rows N   write the files from the live rows
  python3 kb/_outcome_rows_fix.py --check       the SQL files hold what the receipt says, line by line, and the load
                                                files the same rows from its committed reads

THE RULE is the readers' own (settle_lists in kb/_course_outcomes_headings.py), run here on each live row, so a row this
migration changes is the row the next load of the same read would file: same lines, same fingerprint.

WHAT EACH ROW MEETS
  updated    the lines of the page's next section, or an editor's note, leave the list; or the end of a sentence the
             page broke in two joins the line above it
  deleted    the list held nothing else, so the row states no outcome
  left       a row of the same colleges that was read and stands as it is, counted with its reason
No word of an outcome is edited: the SQL names the places that leave a list or join the line above, never a new text.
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
from _course_outcomes_headings import (APPROVALS, EDITOR, PAGE_WORDS_WHY, SECTION, join_ends, page_places,  # noqa: E402
                                       sentence_ends, settle_lists)
from _course_outcomes_load import fingerprint  # noqa: E402
from _outcome_headings_fix import (COLUMNS, PAGE, ROOT, arr, doc, dump, load_problems, pages_of, read,  # noqa: E402
                                   shape, without)

STEM = "kb/migrations/2026-12-29_s880_outcome_rows"
FORWARD, RECEIPT = STEM + ".sql", STEM + "_receipt.json"
# The undo is three files, each whole by itself and run in any order: the lines that go back to their places, by halves
# of their rows, and the rows and joined lists that come back whole. In one file they are 1,050 KB, and the largest file
# the runner has applied is 475 KB (kb/migrations/2026-12-27_s880_plo_round_5.sql).
UNDO = [STEM + "_rollback_%s.sql" % part for part in ("lines_1", "lines_2", "rows")]
# The folder of kb/course_outcomes/ that holds each college's committed reads. Eleven of Foothill's rows came from an
# earlier outside read (grok_foothill) of pages its own folder holds too.
FOLDERS = {"Cerro Coso Community College": "grok_cerro_coso_community", "Foothill College": "foothill",
           "Lake Tahoe Community College": "ltcc", "Madera College": "madera", "Moorpark College": "vcccd_moorpark",
           "Moreno Valley College": "rccd", "Norco College": "rccd", "Riverside City College": "rccd"}
JOINED = "joined"
WHY = {**{w: PAGE_WORDS_WHY[w] for w in (SECTION, APPROVALS, EDITOR)},
       JOINED: "the end of a sentence the page broke in two, joined to the line above it"}
STANDS = "the list holds the outcomes its page prints and none of the page's other text"

# The rule in SQL, for the reads around the apply: the rows of either kind that still hold such a line. On 2026-12-29 it
# found the same 1,555 rows as the rule. The names in it are the colleges' own hosts, as the rule's are.
LEFT_SQL = r"""from public.course_outcomes o
where (o.kind = 'slo' and o.source_url like 'https://catalog.foothill.edu/%' and jsonb_exists(o.outcomes, 'Description'))
 or (o.kind = 'slo' and o.source_url like 'https://madera.curriqunet.com/%'
     and jsonb_exists(o.outcomes, 'Course Development Options'))
 or (o.source_url like 'https://catalog.vcccd.edu/%' and jsonb_exists(o.outcomes, 'DELETE'))
 or jsonb_exists_any(o.outcomes, array['outcome.', 'outcomes.'])
 or (o.source_url ~* '\.elumenapp\.com/catalog/' and not exists (
     select 1 from (select x.line, lead(x.line) over (order by x.n) as below
                    from jsonb_array_elements_text(o.outcomes) with ordinality x(line, n)) l
     where l.line !~ '^(Approved|Pending)$' and l.line !~ '^Area ([A-Z][0-9]?|[0-9][A-Za-z]?)[.:] [^[:space:]].*$'
       and coalesce(l.below, '') !~ '^(Approved|Pending)$'))"""
# The live rows of the plan, and the other SLO rows of Lake Tahoe, which stand; --rows takes the answer as a JSON list.
ROWS_SQL = """select %s %s
 or (o.college = 'Lake Tahoe Community College' and o.kind = 'slo') order by id""" % (
    ", ".join("o.loaded_at::text as loaded_at" if c == "loaded_at" else "o." + c for c in COLUMNS), LEFT_SQL)


def plan(rows: list[dict]) -> dict:
    """{"updated", "deleted", "left"} for the live rows, each entry with its before-values and the reason of each line
    that moves, sorted by id. A row the SQL has no case for stops the plan."""
    out: dict[str, list] = {"updated": [], "deleted": [], "left": []}
    keys, stands = Counter(), defaultdict(list)
    for page in pages_of(rows):
        for kind, r in page.items():
            lines, url = r["outcomes"], r["source_url"]
            got = settle_lists({"outcomes": lines if kind == "slo" else [], "shape": r["shape"], "maps_to": r["maps_to"],
                                "objectives": lines if kind == "objective" else [], "report": url})
            want = got["outcomes"] if kind == "slo" else got["objectives"]
            why = page_places(lines, url, kind)
            ends = [] if why else sentence_ends(lines)
            places = sorted(why) or ends
            if (join_ends(lines, ends) if ends else without(lines, places)) != want or (places and r["maps_to"]):
                raise SystemExit("row %s: the places do not give the rule's list, or it holds mappings" % r["id"])
            if want:
                keys[tuple(r[k] for k in PAGE) + (fingerprint(want),)] += 1
            if not places:
                stands[(r["college"], kind)].append(r["id"])
                continue
            reasons = [why[i] for i in places] if why else [JOINED] * len(ends)
            if not want:
                out["deleted"].append({"why": reasons, "row": {k: r[k] for k in COLUMNS}})
                continue
            out["updated"].append({
                "id": r["id"], **{k: r[k] for k in PAGE}, "read_run": r["read_run"], "places": places, "why": reasons,
                "before": {"outcomes": lines, "fingerprint": r["fingerprint"], "shape": r["shape"]},
                "after": {"fingerprint": fingerprint(want), "shape": shape(want)}})
    if max(keys.values(), default=0) > 1:
        raise SystemExit("two rows of one page would hold the same list, which the table's unique key refuses")
    out["updated"].sort(key=lambda e: e["id"])
    out["deleted"].sort(key=lambda e: e["row"]["id"])
    out["left"] = [{"college": c, "kind": k, "rows": len(ids), "why": STANDS, "ids": sorted(ids)}
                   for (c, k), ids in sorted(stands.items())]
    return out


def joins(e: dict) -> bool:
    """True for a row whose named lines join the line above; every other row's leave the list."""
    return JOINED in e["why"]


def counts(rec: dict) -> list[dict]:
    """The rows by college, kind and change, and the lines that move for each reason."""
    n: dict[tuple, Counter] = defaultdict(Counter)
    for change, entries in (("updated", rec["updated"]), ("deleted", rec["deleted"])):
        for e in entries:
            r = e.get("row") or e
            n[(r["college"], r["kind"], change)].update(["rows"] + e["why"])
    out = [{"college": c, "kind": k, "change": ch, "rows": v["rows"], "lines": {w: v[w] for w in WHY if v[w]}}
           for (c, k, ch), v in n.items()]
    out += [{"college": e["college"], "kind": e["kind"], "change": "left", "rows": e["rows"], "lines": {}} for e in rec["left"]]
    return sorted(out, key=lambda c: (c["college"], c["kind"], c["change"]))


# ── The SQL ──────────────────────────────────────────────────────────────────────────────────────────────────────────
def values(entries: list[dict], row) -> str:
    """Rows as VALUES, each group of one college, kind and set of reasons under its comment."""
    groups: dict[tuple, list] = defaultdict(list)
    for e in entries:
        r = e.get("row") or e
        groups[(r["college"], r["kind"], tuple(w for w in WHY if w in e["why"]))].append(e)
    out, left = [], len(entries)
    for (college, kind, whys), group in sorted(groups.items()):
        out.append("  -- %s, %s rows, %d: %s" % (college, "SLO" if kind == "slo" else kind, len(group),
                                                 " and ".join(WHY[w] for w in whys)))
        for e in group:
            left -= 1
            out.append("  (%s)%s" % (row(e), "," if left else ""))
    return "\n".join(out)


def rows_md5(rec: dict) -> str:
    body = [[e["id"], e["places"], e["before"]["fingerprint"], e["after"]["fingerprint"]] for e in rec["updated"]]
    body += [[e["row"]["id"], e["row"]["fingerprint"]] for e in rec["deleted"]]
    return hashlib.md5(json.dumps(body, ensure_ascii=False).encode()).hexdigest()


def forward(rec: dict) -> str:
    up, gone = len(rec["updated"]), len(rec["deleted"])
    by: dict[str, Counter] = defaultdict(Counter)
    for c in rec["counts"]:
        by[c["college"]].update({c["change"]: c["rows"]})
    colleges = "; ".join("%s %s" % (c, ", ".join("%d %s" % (v[k], k) for k in ("updated", "deleted", "left") if v[k]))
                         for c, v in sorted(by.items()))
    named = lambda e: "%d, %s, '%s', '%s'" % (e["id"], arr(e["places"], "int[]"), e["before"]["fingerprint"],
                                              e["after"]["fingerprint"])
    return """-- declared-rows: public.course_outcomes %(all)d
-- Text of other parts of a course page leaves the learning outcomes, and %(joined)d lists have a broken sentence whole
-- again: %(up)d rows updated, %(gone)d deleted (S880).
-- "Fix a wrong rule at its source" (CLAUDE.md): the readers and the load drop such a line from now on by the one rule
-- in kb/_course_outcomes_headings.py; this file gives the live rows the lists that rule gives.
-- Written by kb/_outcome_rows_fix.py from the live rows of %(read_at)s; rows md5 %(md5)s.
-- By college: %(colleges)s.
-- No outcome's words change: `places` names the lines, counted from 0, that leave a list or join the line above, and
-- the SQL holds no new text.
-- The guard: each row is found by id and must still hold the list as it was read (its fingerprint, and the md5 of its
-- outcomes), and each new list must hash to its planned fingerprint. All %(all)d or nothing is written.
-- Merging this file applies nothing: a later one-line pull request names it in kb/migrations/.apply (supabase-migrate.yml).
-- Privacy (Rule 10 a3): published course outline text; no student or staff detail.
-- RECEIPT: %(receipt)s
-- ROLLBACK, three files that stand alone:%(undo)s

with plan(id, places, from_fp, to_fp) as (values   -- the lines that leave a list
%(plan)s
), ends(id, places, from_fp, to_fp) as (values   -- the lines that join the line above them
%(ends)s
), leaves(id, fp) as (values   -- the list held no outcome, so the row leaves
%(leaves)s
), target as (
  select o.id, p.to_fp, n.outcomes
  from plan p join public.course_outcomes o on o.id = p.id
  cross join lateral (select jsonb_agg(e.line order by e.n) as outcomes from jsonb_array_elements(o.outcomes)
                      with ordinality e(line, n) where (e.n - 1)::int <> all (p.places)) n
  where o.fingerprint = p.from_fp and md5(o.outcomes::text) = p.from_fp and md5(n.outcomes::text) = p.to_fp
    and o.maps_to is null
  union all
  select o.id, p.to_fp, n.outcomes
  from ends p join public.course_outcomes o on o.id = p.id
  cross join lateral (
    select jsonb_agg(to_jsonb(e.line || coalesce(' ' || b.line, '')) order by e.n) as outcomes
    from jsonb_array_elements_text(o.outcomes) with ordinality e(line, n)
    left join jsonb_array_elements_text(o.outcomes) with ordinality b(line, n)
      on b.n = e.n + 1 and (b.n - 1)::int = any (p.places)
    where (e.n - 1)::int <> all (p.places)) n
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
       "receipt": RECEIPT, "undo": "".join("\n--   " + x for x in UNDO),
       "joined": sum(map(joins, rec["updated"])), "plan": values([e for e in rec["updated"] if not joins(e)], named),
       "ends": values([e for e in rec["updated"] if joins(e)], named),
       "leaves": values(rec["deleted"], lambda e: "%d, '%s'" % (e["row"]["id"], e["row"]["fingerprint"]))}


def undo(rec: dict) -> list[str]:
    """The text of each undo file, in UNDO's order."""
    lines = [e for e in rec["updated"] if not joins(e)]
    half = (len(lines) + 1) // 2
    return [undo_lines(rec, lines[:half], 1), undo_lines(rec, lines[half:], 2), undo_rows(rec)]


def undo_head(rec: dict, part: int, rows: int, what: str) -> str:
    return """-- declared-rows: public.course_outcomes %d
-- Undo for %s, file %d of 3: %s.
-- The three files stand alone and run in any order. Written by kb/_outcome_rows_fix.py from the receipt
-- (%s); rows md5 %s.
-- The guard: a row still holds the list the migration gave it, and the list put back hashes to the fingerprint read
-- before it. All %d or nothing is written: a row a later load or a person changed is restored by hand from the
-- backup table the runner made.
""" % (rows, os.path.basename(FORWARD), part, what, RECEIPT, rows_md5(rec), rows)


def undo_lines(rec: dict, entries: list[dict], part: int) -> str:
    return undo_head(rec, part, len(entries), "%d lists take their lines back, each at its place" % len(entries)) + """
with plan(id, places, lines, from_fp, to_fp) as (values
%(plan)s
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
), guard as (
  select count(*) as n, count(*) = %(rows)d as ok from target
), changed as (
  update public.course_outcomes o
     set outcomes = t.outcomes, fingerprint = t.to_fp,
         shape = case when jsonb_array_length(t.outcomes) > 1 then 'list' else 'paragraph' end
    from target t, guard g where g.ok and o.id = t.id
  returning o.id
)
select case when g.ok then jsonb_build_object('updated', (select count(*) from changed))
            else ('refused by the guard: ' || g.n || ' of %(rows)d rows stand as the migration left them')::int::text::jsonb
       end as result
from guard g;
""" % {"rows": len(entries), "plan": values(entries, lambda e: "%d, %s, %s, '%s', '%s'" % (
        e["id"], arr(e["places"], "int[]"), doc([e["before"]["outcomes"][i] for i in e["places"]]),
        e["after"]["fingerprint"], e["before"]["fingerprint"]))}


def undo_rows(rec: dict) -> str:
    joined, gone = [e for e in rec["updated"] if joins(e)], len(rec["deleted"])
    what = "%d joined lists and %d deleted rows come back whole,\n-- the rows with their ids and load times" % (
        len(joined), gone)
    return undo_head(rec, 3, len(joined) + gone, what) + """
with broken(id, outcomes, from_fp, to_fp) as (values   -- the list with each end on its own line again
%(broken)s
), whole as (
  select * from jsonb_populate_recordset(null::public.course_outcomes, %(whole)s::jsonb)
), target as (
  select o.id, b.to_fp, b.outcomes::jsonb as outcomes
  from broken b join public.course_outcomes o on o.id = b.id
  where o.fingerprint = b.from_fp and md5(o.outcomes::text) = b.from_fp and md5(b.outcomes::jsonb::text) = b.to_fp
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
""" % {"up": len(joined), "gone": gone, "columns": ", ".join(COLUMNS), "from_back": ", ".join("b." + c for c in COLUMNS),
       "broken": values(joined, lambda e: "%d, %s, '%s', '%s'" % (
           e["id"], doc(e["before"]["outcomes"]), e["after"]["fingerprint"], e["before"]["fingerprint"])),
       "whole": doc([e["row"] for e in rec["deleted"]])}


# ── The files ────────────────────────────────────────────────────────────────────────────────────────────────────────
def receipt(rows: list[dict], read_at: str, table_rows: int) -> dict:
    p = plan(rows)
    return {
        "_what": "Receipt for %s: text of other parts of a course page leaves public.course_outcomes." % FORWARD,
        "migration": FORWARD, "rollback": UNDO, "filer": "kb/_outcome_rows_fix.py",
        "rule": "kb/_course_outcomes_headings.py", "table": "public.course_outcomes", "decided_at": "2026-12-29",
        "read_at": read_at, "table_rows_when_read": table_rows,
        "rows_read": "One read-only SELECT gave each row's id, fingerprint and marks, and the md5 of the whole row. "
                     "Each row's text is its committed read's, and the md5 of all its columns is the live row's on "
                     "every one of the %d rows." % len(rows),
        "rows": {"updated": len(p["updated"]), "deleted": len(p["deleted"]), "left": sum(e["rows"] for e in p["left"])},
        "rows_md5": rows_md5(p),
        "done_when": {"sql": "select count(*) as rows_left " + " ".join(LEFT_SQL.split()), "expect": {"rows_left": 0}},
        "why": WHY,
        "how_to_read": "places: the lines, counted from 0, that leave the list, or that join the line above where the "
                       "reason is \"joined\". why: the reason of each, in the same order. before: the value of each "
                       "changed column as read. A deleted row is here whole. left: the rows read that stand as they are.",
        "counts": counts(p), **p}


def problems(rec: dict, forward_text: str, undo_texts: list[str]) -> list[str]:
    """What does not agree between the receipt and the SQL files, between each row's lists and its fingerprints, and
    until the migration is applied, between each row's lists and the rule, which may grow after it."""
    out = ["%s is not what the receipt gives" % path for path, text, want in
           zip([FORWARD] + UNDO, [forward_text] + undo_texts, [forward(rec)] + undo(rec)) if text != want]
    if counts(rec) != rec["counts"] or rows_md5(rec) != rec["rows_md5"]:
        out.append("the receipt's counts or md5 are not its rows'")
    for e in rec["updated"]:
        lines = e["before"]["outcomes"]
        kept = join_ends(lines, e["places"]) if joins(e) else without(lines, e["places"])
        if fingerprint(lines) != e["before"]["fingerprint"] or fingerprint(kept) != e["after"]["fingerprint"]:
            out.append("row %d: a fingerprint is not its list's" % e["id"])
        if not kept:
            out.append("row %d keeps nothing" % e["id"])
    if "applied" in rec:
        return out
    for e in rec["updated"]:
        lines = e["before"]["outcomes"]
        words = page_places(lines, e["source_url"], e["kind"]) or dict.fromkeys(sentence_ends(lines), JOINED)
        if words != dict(zip(e["places"], e["why"])):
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
        for rel, text in [(RECEIPT, dump(rec)), (FORWARD, forward(rec))] + list(zip(UNDO, undo(rec))):
            with open(os.path.join(ROOT, rel), "w", encoding="utf-8") as f:
                f.write(text)
            print("wrote %s (%d bytes)" % (rel, len(text.encode())))
    elif not a.check:
        ap.error("--rows or --check")
    rec = json.loads(read(RECEIPT))
    bad = problems(rec, read(FORWARD), [read(x) for x in UNDO])
    for c in rec["counts"]:
        print("  %-30s %-9s %4d %-7s %s" % (c["college"], c["kind"], c["rows"], c["change"],
                                            ", ".join("%s %d" % kv for kv in c["lines"].items()) or STANDS))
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
