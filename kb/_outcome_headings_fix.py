#!/usr/bin/env python3
"""Take the section headings that were filed as learning outcomes out of public.course_outcomes: the migration, its undo
and its receipt, each written from one live read and none of them applied here (S880).

  python3 kb/_outcome_headings_fix.py --rows live.json   write the three files from the answer to ROWS_SQL
  python3 kb/_outcome_headings_fix.py --check            the two SQL files hold what the receipt says, line by line, and
                                                         the load files the same rows from its committed reads

THE RULE is the readers' own (kb/_course_outcomes_headings.py), run here on each live page, so a row this migration
changes is the row the next load of the same read would file: same lines, same fingerprint, same flags.

WHAT EACH ROW MEETS
  updated    the heading leaves the list. In an objective list that ran on into the course's SLOs, the lines after the
             heading leave with it when the SLO row holds the same statements, or when they become the SLO row
  inserted   the SLO row a course lacked, from the lines after the heading in its objective list
  deleted    a list that held only its heading, or a list that without its heading repeats a later read's row of the
             same course and page (the table's unique key holds one)
No word of an outcome is edited: the SQL names the places that leave a list, never a new text.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from _course_outcomes_headings import (AFTER_WORDS, MOVED, SAME, heading_only, outcomes_after,  # noqa: E402
                                       settle_headings, slos_from_list_marks)
# The load's own fingerprint, which is also Postgres's md5(outcomes::text), so the next read finds a row unchanged.
from _course_outcomes_load import fingerprint, read_files, rows_from  # noqa: E402

STEM = "kb/migrations/2026-12-29_s880_outcome_headings"
FORWARD, UNDO, RECEIPT = STEM + ".sql", STEM + "_rollback.sql", STEM + "_receipt.json"
COLUMNS = ("id", "college", "course_code", "course_title", "heading", "lead", "outcomes", "maps_to", "shape",
           "fingerprint", "source_url", "source_kind", "source_system", "read_run", "loaded_at", "kind", "confidence",
           "flags")
PAGE = ("college", "course_code", "source_url", "kind")   # with the fingerprint, the table's unique key
# The folder of kb/course_outcomes/ that holds each college's committed reads.
FOLDERS = {"Coastline Community College": "cccd", "College of the Desert": "grok_college_of_the_desert",
           "College of the Redwoods": "redwoods", "College of the Siskiyous": "siskiyous",
           "Contra Costa College": "ccc", "East Los Angeles College": "laccd", "El Camino College": "grok_el_camino",
           "Golden West College": "cccd",
           "Grossmont College": "grok_grossmont", "Long Beach City College": "lbcc_public",
           "Los Angeles Pierce College": "laccd", "Los Angeles Southwest College": "laccd",
           "Victor Valley College": "victorvalley"}
HEADING, ONLY_HEADING, LATER_READ = "heading", "only_heading", "later_read"
WHY = {HEADING: "the heading leaves the list; every other line stays",
       ONLY_HEADING: "the list held only its heading, so the row holds no outcome and leaves the table",
       LATER_READ: "without its heading the list repeats a later read's row of the same course and page, which stays",
       **AFTER_WORDS}

# The rule in SQL, for the reads around the apply, over SLO and objective rows alike (either kind can hold a heading).
# On 2026-12-29 it found the same 715 lines in 700 rows as the rule.
LINES_SQL = r"""from public.course_outcomes o cross join lateral jsonb_array_elements_text(o.outcomes) e(raw)
cross join lateral (select btrim(regexp_replace(e.raw, '\s+', ' ', 'g')) as line) t
where t.line ~ '^[[:upper:]]' and ((t.line ~* '^((course|couse)( level)? )?((student )?learning )?(outcomes?|objectives?)(\(s\))?( ?\(c?slo[''’]?s?\))?( ?\(?continued\)?)?:?$'
 and (t.line ~* '^(course|couse)' or t.line ~ ':$' or t.line !~ '(^|[^[:alnum:]_''’(])[[:lower:]]'))
 or t.line ~ '^((C?SLO|ILO)[''’]?[sS]?:?|Expected SLO Performance:?|Student Learning:?)$')"""
# Every live row, of either kind, of each course that holds such a line; --rows takes the answer as a JSON list.
ROWS_SQL = """with hit as (select distinct o.college, o.course_code %s)
select %s from public.course_outcomes o join hit using (college, course_code) order by id""" % (
    LINES_SQL, ", ".join("loaded_at::text as loaded_at" if c == "loaded_at" else c for c in COLUMNS))


def shape(lines: list[str]) -> str:
    return "list" if len(lines) > 1 else "paragraph"


def without(lines: list[str], places: list[int]) -> list[str]:
    return [x for i, x in enumerate(lines) if i not in set(places)]


def pages_of(rows: list[dict]) -> list[dict]:
    """{kind: row} per page: one course's outline as one read filed it."""
    pages: dict[tuple, dict] = defaultdict(dict)
    for r in rows:
        page = pages[(r["college"], r["course_code"], r["source_url"], str(r["read_run"]))]
        if r["kind"] in page or fingerprint(r["outcomes"]) != r["fingerprint"] or r["shape"] != shape(r["outcomes"]):
            raise SystemExit("row %s is not one plain list of its page" % r["id"])
        page[r["kind"]] = r
    return list(pages.values())


def plan(rows: list[dict]) -> dict:
    """{"updated", "deleted", "inserted"} for the live rows, each entry with its before-values, sorted by id."""
    out: dict[str, list] = {"updated": [], "deleted": [], "inserted": []}
    slo_courses = {(r["college"], r["course_code"]) for r in rows if r["kind"] == "slo"}
    changed = []   # (the row, the lines it keeps, the places that leave, why, its flags after)
    for page in pages_of(rows):
        slo, objective = page.get("slo"), page.get("objective")
        got = settle_headings({"outcomes": slo["outcomes"] if slo else [], "shape": slo["shape"] if slo else "none",
                               "maps_to": slo["maps_to"] if slo else None, "flags": (objective or slo)["flags"],
                               "objectives": objective["outcomes"] if objective else []})
        rule = got.get("heading_rule") or {}
        if rule.get("slo"):
            places = [i for i, x in enumerate(slo["outcomes"]) if heading_only(x)]
            changed.append((slo, got["outcomes"], places, HEADING, slo["flags"]))
        if not rule.get("objective"):
            continue
        lines, why = objective["outcomes"], rule.get("after") or HEADING
        places = [i for i, x in enumerate(lines) if heading_only(x)]
        if why in (SAME, MOVED):
            at = places[-1]
            lead, own, end = outcomes_after(lines, at)
            places += list(range(at + 1, end))
        changed.append((objective, got["objectives"], places, why, got["flags"]))
        if why != MOVED:
            continue
        if (objective["college"], objective["course_code"]) in slo_courses:
            raise SystemExit("%s holds an SLO row already" % objective["course_code"])
        first = at + (2 if lead is not None else 1)
        confidence, flags = slos_from_list_marks(objective["confidence"], objective["flags"])
        out["inserted"].append({
            "from": objective["id"], "lead_place": first - 1 if lead is not None else None,
            "places": list(range(first, first + len(own))),
            "row": {**{k: objective[k] for k in COLUMNS if k not in ("id", "loaded_at")}, "heading": got["heading"],
                    "lead": got["lead"], "outcomes": got["outcomes"], "maps_to": None, "shape": got["shape"],
                    "fingerprint": got["fingerprint"], "kind": "slo", "confidence": confidence, "flags": flags}})
    # The row each unique key will hold once the headings are out: a later read's stands for an older one's.
    after = {r["id"]: fingerprint(lines) for r, lines, _places, _why, _flags in changed}
    holds: dict[tuple, dict] = {}
    for r in sorted(rows, key=lambda r: (r["loaded_at"], r["id"])):
        holds[tuple(r[k] for k in PAGE) + (after.get(r["id"], r["fingerprint"]),)] = r
    for r, lines, places, why, flags in sorted(changed, key=lambda c: c[0]["id"]):
        if without(r["outcomes"], places) != lines:
            raise SystemExit("row %s: the places do not give the rule's list" % r["id"])
        whole = {k: r[k] for k in COLUMNS}
        stays = holds[tuple(r[k] for k in PAGE) + (fingerprint(lines),)]
        if not lines:
            out["deleted"].append({"why": ONLY_HEADING, "row": whole})
        elif stays["id"] != r["id"]:
            out["deleted"].append({"why": LATER_READ, "stays": stays["id"], "row": whole})
        else:
            e = {"id": r["id"], **{k: r[k] for k in PAGE}, "read_run": r["read_run"], "why": why, "places": places,
                 "before": {"outcomes": r["outcomes"], "fingerprint": r["fingerprint"], "shape": r["shape"]},
                 "after": {"fingerprint": fingerprint(lines), "shape": shape(lines)}}
            if (flags or None) != (r["flags"] or None):
                e["before"]["flags"], e["after"]["flags"] = r["flags"], flags
            out["updated"].append(e)
    out["inserted"].sort(key=lambda e: e["from"])
    return out


def counts(rec: dict) -> list[dict]:
    """The changes by college, kind and reason: rows, heading lines, and the other lines that left a list."""
    n: dict[tuple, Counter] = defaultdict(Counter)
    for e in rec["updated"]:
        heads = sum(1 for i in e["places"] if heading_only(e["before"]["outcomes"][i]))
        n[(e["college"], e["kind"], "updated", e["why"])].update(
            rows=1, heading_lines=heads, other_lines_out=len(e["places"]) - heads)
    for e in rec["deleted"]:
        r = e["row"]
        n[(r["college"], r["kind"], "deleted", e["why"])].update(
            rows=1, heading_lines=sum(1 for x in r["outcomes"] if heading_only(x)), other_lines_out=0)
    for e in rec["inserted"]:
        n[(e["row"]["college"], "slo", "inserted", MOVED)].update(rows=1, outcomes=len(e["row"]["outcomes"]))
    return [{"college": c, "kind": k, "change": ch, "why": w, **v} for (c, k, ch, w), v in sorted(n.items())]


# ── The SQL ──────────────────────────────────────────────────────────────────────────────────────────────────────────
def lit(text: str | None) -> str:
    return "null" if text is None else "'%s'" % text.replace("'", "''")


def arr(values, cast: str) -> str:
    return "null::%s" % cast if values is None else "'{%s}'::%s" % (",".join(map(str, values)), cast)


def doc(value) -> str:
    text = json.dumps(value, ensure_ascii=False)
    if "$j$" in text:
        raise SystemExit("a line holds the quote the SQL uses")
    return "$j$%s$j$" % text


def groups(rec: dict) -> list[tuple[str, list[dict]]]:
    """The updated rows in groups that lose the same headings for the same reason, each with its words for a reader."""
    out: dict[tuple, list] = defaultdict(list)
    for e in rec["updated"]:
        heads = tuple(x for x in (e["before"]["outcomes"][i] for i in e["places"]) if heading_only(x))
        out[(e["college"], e["kind"], e["why"], heads)].append(e)
    return [("%s, %s rows, %d: %s out; %s" % (c, "SLO" if k == "slo" else k, len(es), " and ".join(
        '"%s"' % h for h in heads), WHY[w]), es) for (c, k, w, heads), es in sorted(out.items())]


def values(rec: dict, row) -> str:
    """The updated rows as VALUES, each group under its comment."""
    out, last = [], rec["updated"] and groups(rec)[-1][1][-1]["id"]
    for words, es in groups(rec):
        out.append("  -- " + words)
        out += ["  (%s)%s" % (row(e), "" if e["id"] == last else ",") for e in es]
    return "\n".join(out)


def rows_md5(rec: dict) -> str:
    body = [[e["id"], e["places"], e["before"]["fingerprint"], e["after"]["fingerprint"]] for e in rec["updated"]]
    body += [[e["row"]["id"], e["row"]["fingerprint"]] for e in rec["deleted"]]
    body += [[e["from"], e["row"]["fingerprint"], e["row"]["confidence"], e["row"]["flags"]] for e in rec["inserted"]]
    return hashlib.md5(json.dumps(body, ensure_ascii=False).encode()).hexdigest()


def forward(rec: dict) -> str:
    up, gone, new = (len(rec[k]) for k in ("updated", "deleted", "inserted"))
    flagged = [e for e in rec["updated"] if "flags" in e["after"]]
    total: dict[str, Counter] = defaultdict(Counter)
    for c in rec["counts"]:
        total[c["college"]][c["change"]] += c["rows"]
    colleges = "; ".join("%s %s" % (c, ", ".join("%d %s" % (n, k) for k, n in sorted(v.items(), reverse=True)))
                         for c, v in sorted(total.items()))
    head = """-- declared-rows: public.course_outcomes %(all)d
-- Section headings filed as learning outcomes leave the table: %(up)d rows updated, %(gone)d deleted, %(new)d inserted (S880).
-- "Fix a wrong rule at its source" (CLAUDE.md): the readers and the load drop such a line from now on by the one rule
-- in kb/_course_outcomes_headings.py; this file gives the live rows the lists that rule gives.
-- Written by kb/_outcome_headings_fix.py from the live rows of %(read_at)s; rows md5 %(md5)s.
-- By college: %(colleges)s.
-- No outcome's words change: `places` names the lines that leave a list, counted from 0, and the SQL holds no new text.
-- The guard: each row is found by id and must still hold the list as it was read (its fingerprint, and the md5 of its
-- outcomes), each new list must hash to its planned fingerprint, and a course that takes an SLO row must still have
-- none. All %(all)d or nothing is written.
-- An inserted SLO row carries the flag slos_from_objectives_list and a confidence of at most 90, so one filter finds
-- the batch (the collection rule, Load, don't hold).
-- Merging this file applies nothing: a later one-line pull request names it in kb/migrations/.apply (supabase-migrate.yml).
-- Privacy (Rule 10 a3): published course outline text; no student or staff detail.
-- RECEIPT: %(receipt)s
-- ROLLBACK: %(undo)s""" % {
        "all": up + gone + new, "up": up, "gone": gone, "new": new, "read_at": rec["read_at"], "md5": rows_md5(rec),
        "colleges": colleges, "receipt": RECEIPT, "undo": UNDO}
    return head + """

with plan(id, places, from_fp, to_fp) as (values
%s
), flagged(id, from_flags, to_flags) as (values   -- the course has its SLO row now, so "missing_slos" comes off
%s
), leaves(id, fp) as (values   -- %s
%s
), fresh(id, places, lead_place, heading, confidence, flags, fp) as (values   -- the SLO rows, from the objective row `id`
%s
), target as (
  select o.id, p.to_fp, n.outcomes, coalesce(f.to_flags, o.flags) as flags
  from plan p join public.course_outcomes o on o.id = p.id left join flagged f on f.id = p.id
  cross join lateral (select jsonb_agg(e.line order by e.n) as outcomes from jsonb_array_elements(o.outcomes)
                      with ordinality e(line, n) where (e.n - 1)::int <> all (p.places)) n
  where o.fingerprint = p.from_fp and md5(o.outcomes::text) = p.from_fp and md5(n.outcomes::text) = p.to_fp
    and o.maps_to is null and (f.id is null or o.flags = f.from_flags)
), doomed as (
  select o.id from leaves l join public.course_outcomes o on o.id = l.id
  where o.fingerprint = l.fp and md5(o.outcomes::text) = l.fp
), source as (
  select o.college, o.course_code, o.course_title, f.heading, o.outcomes ->> f.lead_place as lead, n.outcomes, f.fp,
         o.source_url, o.source_kind, o.source_system, o.read_run, f.confidence, f.flags
  from fresh f join plan p on p.id = f.id join public.course_outcomes o on o.id = f.id
  cross join lateral (select jsonb_agg(e.line order by e.n) as outcomes from jsonb_array_elements(o.outcomes)
                      with ordinality e(line, n) where (e.n - 1)::int = any (f.places)) n
  where o.fingerprint = p.from_fp and md5(n.outcomes::text) = f.fp and o.kind = 'objective'
    and not exists (select 1 from public.course_outcomes s
                    where s.college = o.college and s.course_code = o.course_code and s.kind = 'slo')
), guard as (
  select t.n as updated, d.n as deleted, s.n as inserted, t.n = %d and d.n = %d and s.n = %d as ok
  from (select count(*) as n from target) t, (select count(*) as n from doomed) d, (select count(*) as n from source) s
), changed as (
  update public.course_outcomes o
     set outcomes = t.outcomes, fingerprint = t.to_fp, flags = t.flags,
         shape = case when jsonb_array_length(t.outcomes) > 1 then 'list' else 'paragraph' end
    from target t, guard g where g.ok and o.id = t.id
  returning o.id
), removed as (
  delete from public.course_outcomes o using doomed d, guard g where g.ok and o.id = d.id
  returning o.id
), added as (
  insert into public.course_outcomes (college, course_code, course_title, heading, lead, outcomes, shape, fingerprint,
                                      source_url, source_kind, source_system, read_run, kind, confidence, flags)
  select s.college, s.course_code, s.course_title, s.heading, s.lead, s.outcomes,
         case when jsonb_array_length(s.outcomes) > 1 then 'list' else 'paragraph' end, s.fp,
         s.source_url, s.source_kind, s.source_system, s.read_run, 'slo', s.confidence, s.flags
  from source s, guard g where g.ok
  returning id
)
select case when g.ok
            then jsonb_build_object('updated', (select count(*) from changed), 'deleted', (select count(*) from removed),
                                    'inserted', (select count(*) from added))
            else ('refused by the guard: ' || g.updated || ' of %d, ' || g.deleted || ' of %d and ' || g.inserted
                  || ' of %d rows stand as they were read')::int::text::jsonb end as result
from guard g;
""" % (values(rec, lambda e: "%d, %s, '%s', '%s'" % (e["id"], arr(e["places"], "int[]"), e["before"]["fingerprint"],
                                                    e["after"]["fingerprint"])),
       ",\n".join("  (%d, %s, %s)" % (e["id"], arr(e["before"]["flags"], "text[]"), arr(e["after"]["flags"], "text[]"))
                 for e in flagged),
       "; ".join("%d where %s" % (n, WHY[w]) for w, n in sorted(Counter(e["why"] for e in rec["deleted"]).items())),
       ",\n".join("  (%d, '%s')%s" % (e["row"]["id"], e["row"]["fingerprint"], "") for e in rec["deleted"]),
       ",\n".join("  (%d, %s, %s, %s, %s, %s, '%s')" % (
           e["from"], arr(e["places"], "int[]"), "null::int" if e["lead_place"] is None else e["lead_place"],
           lit(e["row"]["heading"]), "%d::smallint" % e["row"]["confidence"], arr(e["row"]["flags"], "text[]"),
           e["row"]["fingerprint"]) for e in rec["inserted"]),
       up, gone, new, up, gone, new)


def undo(rec: dict) -> str:
    up, gone, new = (len(rec[k]) for k in ("updated", "deleted", "inserted"))
    flagged = [e for e in rec["updated"] if "flags" in e["after"]]
    head = """-- declared-rows: public.course_outcomes %(all)d
-- Undo for %(forward)s: each line goes back to its place, the deleted rows come back whole with
-- their ids and load times, and the SLO rows it added leave. Written by kb/_outcome_headings_fix.py from the receipt
-- (%(receipt)s); rows md5 %(md5)s.
-- The guard: a row still holds the list the migration gave it, and the list put back hashes to the fingerprint read
-- before it. All %(all)d or nothing is written: a row a later load or a person changed is restored by hand from the
-- backup table the runner made.""" % {"all": up + gone + new, "forward": os.path.basename(FORWARD), "receipt": RECEIPT,
                                     "md5": rows_md5(rec)}
    return head + """

with plan(id, places, lines, from_fp, to_fp) as (values
%s
), flagged(id, from_flags, to_flags) as (values
%s
), taken(id, fp) as (values   -- the SLO row each of these objective rows gave
%s
), whole as (
  select * from jsonb_populate_recordset(null::public.course_outcomes, %s::jsonb)
), target as (
  select o.id, p.to_fp, n.outcomes, coalesce(f.to_flags, o.flags) as flags
  from plan p join public.course_outcomes o on o.id = p.id left join flagged f on f.id = p.id
  cross join lateral (
    select jsonb_agg(x.line order by x.place) as outcomes from (
      select u.place, p.lines::jsonb -> (u.n - 1)::int as line from unnest(p.places) with ordinality u(place, n)
      union all
      select k.place, o.outcomes -> (k.n - 1)::int from (
        select s.place, row_number() over (order by s.place) as n
        from generate_series(0, jsonb_array_length(o.outcomes) + cardinality(p.places) - 1) s(place)
        where s.place <> all (p.places)) k) x) n
  where o.fingerprint = p.from_fp and md5(o.outcomes::text) = p.from_fp and md5(n.outcomes::text) = p.to_fp
    and (f.id is null or o.flags = f.from_flags)
), doomed as (
  select s.id from taken t join public.course_outcomes o on o.id = t.id
  join public.course_outcomes s on s.college = o.college and s.course_code = o.course_code and s.source_url = o.source_url
   and s.kind = 'slo' and s.fingerprint = t.fp and 'slos_from_objectives_list' = any (s.flags)
), back as (
  select w.* from whole w where not exists (select 1 from public.course_outcomes o where o.id = w.id)
), guard as (
  select t.n as updated, d.n as deleted, b.n as inserted, t.n = %d and d.n = %d and b.n = %d as ok
  from (select count(*) as n from target) t, (select count(*) as n from doomed) d, (select count(*) as n from back) b
), changed as (
  update public.course_outcomes o
     set outcomes = t.outcomes, fingerprint = t.to_fp, flags = t.flags,
         shape = case when jsonb_array_length(t.outcomes) > 1 then 'list' else 'paragraph' end
    from target t, guard g where g.ok and o.id = t.id
  returning o.id
), removed as (
  delete from public.course_outcomes o using doomed d, guard g where g.ok and o.id = d.id
  returning o.id
), added as (
  insert into public.course_outcomes (%s)
  overriding system value
  select %s from back b, guard g where g.ok
  returning id
)
select case when g.ok
            then jsonb_build_object('updated', (select count(*) from changed), 'deleted', (select count(*) from removed),
                                    'inserted', (select count(*) from added))
            else ('refused by the guard: ' || g.updated || ' of %d, ' || g.deleted || ' of %d and ' || g.inserted
                  || ' of %d rows stand as the migration left them')::int::text::jsonb end as result
from guard g;
""" % (values(rec, lambda e: "%d, %s, %s, '%s', '%s'" % (
           e["id"], arr(e["places"], "int[]"), doc([e["before"]["outcomes"][i] for i in e["places"]]),
           e["after"]["fingerprint"], e["before"]["fingerprint"])),
       ",\n".join("  (%d, %s, %s)" % (e["id"], arr(e["after"]["flags"], "text[]"), arr(e["before"]["flags"], "text[]"))
                 for e in flagged),
       ",\n".join("  (%d, '%s')" % (e["from"], e["row"]["fingerprint"]) for e in rec["inserted"]),
       doc([e["row"] for e in rec["deleted"]]), up, new, gone, ", ".join(COLUMNS),
       ", ".join("b." + c for c in COLUMNS), up, new, gone)


# ── The files ────────────────────────────────────────────────────────────────────────────────────────────────────────
def receipt(rows: list[dict], read_at: str, table_rows: int) -> dict:
    p = plan(rows)
    rec = {
        "_what": "Receipt for %s: headings filed as learning outcomes leave public.course_outcomes." % FORWARD,
        "migration": FORWARD, "rollback": UNDO, "filer": "kb/_outcome_headings_fix.py",
        "rule": "kb/_course_outcomes_headings.py", "table": "public.course_outcomes", "decided_at": "2026-12-29",
        "read_at": read_at, "table_rows_when_read": table_rows,
        "rows": {k: len(p[k]) for k in ("updated", "deleted", "inserted")},
        "rows_md5": rows_md5(p),
        "done_when": {
            "sql": "select (select count(*) %s) as heading_lines, (select count(*) from public.course_outcomes where "
                   "kind = 'slo' and 'slos_from_objectives_list' = any(flags)) as slo_rows_added"
                   % LINES_SQL.replace("\n", " "),
            "expect": {"heading_lines": 0, "slo_rows_added": len(p["inserted"])}},
        "why": WHY,
        "how_to_read": "places: the lines that leave the list, counted from 0. before: the value of each changed "
                       "column as read. An inserted row takes its lines from `places` of the objective row `from`; "
                       "its id and load time are the database's. A deleted row is here whole."}
    rec["counts"] = counts(p)
    return {**rec, **p}


def dump(rec: dict) -> str:
    """JSON with one line per row, so a diff names the row."""
    out = []
    for k, v in rec.items():
        if isinstance(v, list) and v:
            lines = ("  " + json.dumps(e, ensure_ascii=False) for e in v)
            out.append(" %s: [\n%s\n ]" % (json.dumps(k), ",\n".join(lines)))
        else:
            out.append(" %s: %s" % (json.dumps(k), json.dumps(v, ensure_ascii=False)))
    return "{\n" + ",\n".join(out) + "\n}\n"


def read(rel: str) -> str:
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def problems(rec: dict, forward_text: str, undo_text: str) -> list[str]:
    """What does not agree between the receipt and the two SQL files, and between each row's lists and its marks."""
    out = []
    if forward(rec) != forward_text:
        out.append("%s is not what the receipt gives" % FORWARD)
    if undo(rec) != undo_text:
        out.append("%s is not what the receipt gives" % UNDO)
    if counts(rec) != rec["counts"] or rows_md5(rec) != rec["rows_md5"]:
        out.append("the receipt's counts or md5 are not its rows'")
    for e in rec["updated"]:
        lines, left = e["before"]["outcomes"], [e["before"]["outcomes"][i] for i in e["places"]]
        kept = without(lines, e["places"])
        if fingerprint(lines) != e["before"]["fingerprint"] or fingerprint(kept) != e["after"]["fingerprint"]:
            out.append("row %d: a fingerprint is not its list's" % e["id"])
        if not kept or any(heading_only(x) for x in kept):
            out.append("row %d keeps a heading or nothing" % e["id"])
        heads = [heading_only(x) for x in left]
        if not any(heads) or (e["why"] not in (SAME, MOVED) and not all(heads)):
            out.append("row %d loses a line that is no heading" % e["id"])
    for e in rec["deleted"]:
        if e["why"] == ONLY_HEADING and not all(map(heading_only, e["row"]["outcomes"])):
            out.append("row %d holds an outcome and would leave the table" % e["row"]["id"])
    objective = {e["id"]: e for e in rec["updated"]}
    for e in rec["inserted"]:
        lines, own = objective[e["from"]]["before"]["outcomes"], e["row"]["outcomes"]
        if [lines[i] for i in e["places"]] != own or fingerprint(own) != e["row"]["fingerprint"]:
            out.append("the SLO row from %d is not that row's lines" % e["from"])
    return out


def load_problems(rec: dict, folders: dict[str, str] = FOLDERS) -> tuple[int, int, list[str]]:
    """(rows compared, rows whose page was read again later, what differs) between the receipt's rows and the ones
    kb/_course_outcomes_load.py files from the committed reads: the same list and marks on each page, and no row for a
    list that held no outcome. `folders` names each college to compare with the folder that holds its reads. The load
    files a page's newest read, so an older wording has no match."""
    filed: dict[tuple, list] = defaultdict(list)
    for host in sorted(set(folders.values())):
        for r in rows_from(read_files(host), host)[0]:
            filed[tuple(r[k] for k in PAGE)].append(r)
    want = [(e, e["after"]) for e in rec["updated"]] + [
        (e["row"], {k: e["row"][k] for k in ("fingerprint", "shape", "heading", "lead", "confidence", "flags")})
        for e in rec.get("inserted") or []]
    want += [(e["row"], None) for e in rec["deleted"] if e["why"] != LATER_READ]
    compared, later, out = 0, 0, []
    for row, marks in want:
        if row["college"] not in folders:
            continue
        page = filed.get(tuple(row[k] for k in PAGE)) or []
        got = next((r for r in page if marks and r["fingerprint"] == marks["fingerprint"]), None)
        if marks and not got and page and all(str(r["read_run"]) != str(row["read_run"]) for r in page):
            later += 1
            continue
        compared += 1
        if (page if marks is None else not got or any((got.get(k) or None) != (v or None) for k, v in marks.items())):
            out.append("%s %s (%s): the load files another list" % (row["college"], row["course_code"], row["kind"]))
    return compared, later, out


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
        print("  %-30s %-9s %3d %-8s %s" % (c["college"], c["kind"], c["rows"], c["change"], ", ".join(
            [c["why"]] + ["%s %d" % (k.replace("_", " "), c[k]) for k in ("heading_lines", "other_lines_out", "outcomes")
                          if c.get(k)])))
    print("rows: %s; md5 %s" % (json.dumps(rec["rows"]), rec["rows_md5"]))
    if "applied" not in rec:   # a receipt of an applied change is a record, and the rule may grow after it
        compared, later, differs = load_problems(rec)
        print("rows compared with the load's own from the committed reads: %d; on a page read again later: %d"
              % (compared, later))
        bad += differs
    for line in bad:
        print("PROBLEM: " + line)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
