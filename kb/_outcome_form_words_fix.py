#!/usr/bin/env python3
"""Take the outline form's own words out of the lists in public.course_outcomes, and keep a lead-in as the lead of a list
that had none: the migration, its undo and its receipt, each written from one live read and none of them applied here
(S881).

  python3 kb/_outcome_form_words_fix.py --rows live.json --read-at T --table-rows N   write the three files
  python3 kb/_outcome_form_words_fix.py --check     the two SQL files hold what the receipt says, row by row, and the load
                                                    files the same rows from its committed reads

THE RULE is the readers' own (settle_lists in kb/_course_outcomes_headings.py), run here on each live row, so a row this
migration changes is the row the next load of the same read files: same lines, same fingerprint, same lead.

WHAT LEAVES A LIST is one of the lines the receipt names under `lines`, each once, with its reason and the rows it leaves.
No word of an outcome is edited: the SQL names the places that leave a list. The one text it writes is a lead, the
lead-in's own words, in a row that had none. A list the rule would empty stops the plan.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from _course_outcomes_headings import (BASE, BASE_COURSE, HALF, HELP, HELP_TEXT, LEAD, LEAD_IN, LECTURE_LAB,  # noqa: E402
                                       NEXT_SECTION_BY_HOST, PAGE_WORDS_WHY, PART, PART_NUMBER, RUBRIC, RUBRIC_NAME,
                                       SECTION, TERM, TERM_OF_EFFECT, foreign_lines, form_lines, lead_in, settle_lists)
from _course_outcomes_load import fingerprint, read_files, rows_from  # noqa: E402
from _outcome_headings_fix import PAGE, ROOT, arr, dump, lit, read, shape, without  # noqa: E402

STEM = "kb/migrations/2026-12-30_s881_outcome_form_words"
FORWARD, UNDO, RECEIPT = STEM + ".sql", STEM + "_rollback.sql", STEM + "_receipt.json"
WHY = {w: PAGE_WORDS_WHY[w] for w in (HELP, LEAD, PART, BASE, TERM, HALF, RUBRIC, SECTION)}
# The folders of kb/course_outcomes/ that hold each college's committed reads.
FOLDERS = {
    "Allan Hancock College": ("hancockcollege",), "Antelope Valley College": ("elumen_avc",),
    "Bakersfield College": ("elumen_bakersfield",), "Cerro Coso Community College": ("grok_cerro_coso_community",),
    "Coastline Community College": ("cccd",), "College of Marin": ("elumen_marin",),
    "College of the Canyons": ("elumen_canyons",), "Cosumnes River College": ("grok_cosumnes_river",),
    "Crafton Hills College": ("craftonhills",), "Cuyamaca College": ("cuyamaca",), "De Anza College": ("elumen_deanza",),
    "East Los Angeles College": ("laccd",), "Foothill College": ("foothill",),
    "Fresno City College": ("fresnocitycollege_simplesyllabus",), "Grossmont College": ("grok_grossmont",),
    "Imperial Valley College": ("imperial",), "Irvine Valley College": ("saddleback",),
    "Lemoore College": ("elumen_westhillslemoore",), "Long Beach City College": ("lbcc_public",),
    "Los Angeles City College": ("laccd",), "Los Angeles Harbor College": ("laccd",),
    "Los Angeles Mission College": ("laccd",), "Los Angeles Pierce College": ("laccd",),
    "Los Angeles Southwest College": ("laccd",), "Los Angeles Trade Technical College": ("laccd",),
    "Los Angeles Valley College": ("laccd",), "Madera College": ("madera",), "Mendocino College": ("elumen_mendocino",),
    "Merced College": ("elumen_mccd",), "Orange Coast College": ("cccd",), "Palomar College": ("palomar",),
    "Reedley College": ("reedley",), "San Joaquin Delta College": ("san_joaquin_delta_handover",),
    "Santa Ana College": ("sac",), "Santiago Canyon College": ("sac", "elumen_sccollege"), "Shasta College": ("shasta",),
    "Solano Community College": ("elumen_solano",), "Ventura College": ("vcccd_ventura",),
    "Victor Valley College": ("victorvalley",), "West Los Angeles College": ("laccd",)}
COLUMNS = ("id", "college", "course_code", "heading", "lead", "outcomes", "maps_to", "shape", "fingerprint", "source_url",
           "kind", "read_run")
# A quick test of a list's whole text, which lets through every list the rule changes and some it does not, so that a read
# of the table ends in seconds. An underscore in it stands for each kind of space a page prints.
HINT = r"""(o.outcomes::text ~* '"_*(broader than objectives|(i_+)?part_*#?_*([0-9]|[ivx]{1,3}|one|two|three|four)[_:.]*(\([^"]{0,24}\)[_:.]*)?"|base course:|effective (fall|winter|spring|summer) [0-9]{4}|(lecture|lab|rubric|specifications)_*:?_*")'
 or o.outcomes::text ~* 'students?_+(will|should|shall|can)(_+be_+able_+to)?[^[:alnum:]"]*(identical and required[^[:alnum:]"]*)?"')"""
HINT = HINT.replace("[_:.]", r"[[:space:]\u00a0:.]").replace("_", r"[[:space:]\u00a0]")


def rows_sql(after: int, upto: int) -> str:
    """The live rows of either kind with an id in one range, as one JSON value small enough for one answer. --rows takes
    the `rows` of every part together, as one list."""
    return """select jsonb_build_object('read_at', now(), 'table_rows', (select count(*) from public.course_outcomes), 'rows',
 (select jsonb_agg(jsonb_build_object(%s) order by o.id)
  from public.course_outcomes o   -- o.kind is either
  where o.id > %d and o.id <= %d and %s)) as result""" % (", ".join("'%s', o.%s" % (c, c) for c in COLUMNS), after, upto, HINT)


def sql(pattern: re.Pattern) -> str:
    """The rule's own pattern as Postgres reads it, for the whole line."""
    text = pattern.pattern.replace("(?P<lead>", "(").replace(r"\b", r"\y").replace("'", "''")
    return "%s '^(%s)$'" % ("~*" if pattern.flags & re.I else "~", text)


# The rule in SQL, for the count before and after the apply. The lines of a rubric leave with its name.
LINES_SQL = """from (select o.id, o.college, o.kind, o.source_url, o.outcomes from public.course_outcomes o where %s) o
cross join lateral jsonb_array_elements_text(o.outcomes) e(raw)
cross join lateral (select btrim(regexp_replace(e.raw, '[[:space:]\\u00a0]+', ' ', 'g')) as line) t
where (t.line in (%s, %s) or (t.line ~ '^[[:upper:]]' and t.line %s)
 or t.line %s or t.line %s or t.line %s
 or (o.kind = 'slo' and (t.line %s or (o.source_url like 'https://madera.curriqunet.com/%%' and t.line %s))))""" % (
    HINT, lit(HELP_TEXT), lit(RUBRIC_NAME), sql(LEAD_IN), sql(PART_NUMBER), sql(BASE_COURSE), sql(TERM_OF_EFFECT),
    sql(LECTURE_LAB), sql(NEXT_SECTION_BY_HOST["madera.curriqunet.com"]))


def leaving(lines: list[str], url: str, kind: str) -> dict[int, str]:
    """{place: why} for each line of a live list that is the form's own."""
    return dict(sorted({**form_lines(lines, url, kind), **foreign_lines(lines, url, kind)}.items()))


def settled(r: dict) -> tuple[list[str], str | None]:
    """The lines and the lead the shared rule leaves a live row with."""
    keys = ("outcomes", "heading", "lead") if r["kind"] == "slo" else ("objectives", "objectives_heading", "objectives_lead")
    got = settle_lists({"outcomes": [], "shape": "none", "maps_to": None, "objectives": [], "code": r["course_code"],
                        "report": r["source_url"], **dict(zip(keys, (r["outcomes"], r["heading"], r["lead"])))}, False)
    return got[keys[0]], got[keys[2]]


def plan(rows: list[dict]) -> dict:
    """{"lines", "updated"} for the live rows: each distinct line that leaves, numbered, and each row that loses one, by id.
    A row the SQL has no case for stops the plan."""
    found, n = [], Counter()
    for r in sorted(rows, key=lambda r: r["id"]):
        lines, lead = settled(r)
        if lines == r["outcomes"] and lead == r["lead"]:
            continue
        why = leaving(r["outcomes"], r["source_url"], r["kind"])
        first = next((r["outcomes"][i] for i, w in why.items() if w == LEAD), None) if r["lead"] is None else None
        stop = ("holds nothing but the form's own words" if not lines else
                "is not the list its fingerprint names" if fingerprint(r["outcomes"]) != r["fingerprint"] else
                "says what each outcome maps to" if r["maps_to"] is not None else
                "names another shape than its list has" if shape(r["outcomes"]) != r["shape"] else
                "changes in a way the places do not give" if (without(r["outcomes"], list(why)) != lines
                                                              or lead != (lead_in(first) if first else r["lead"])) else None)
        if stop:
            raise SystemExit("row %s, %s %s (%s): the list %s" % (r["id"], r["college"], r["course_code"], r["kind"], stop))
        n.update((w, r["outcomes"][i]) for i, w in why.items())
        found.append((r, why, first, lines))
    order = {w: i for i, w in enumerate(WHY)}
    number = {key: i for i, key in enumerate(sorted(n, key=lambda k: (order[k[0]], -n[k], k[1])), 1)}
    return {"lines": [{"n": i, "why": w, "times": n[w, line], "line": line, **({"lead": lead_in(line)} if w == LEAD else {})}
                      for (w, line), i in number.items()],
            "updated": [{"id": r["id"], **{k: r[k] for k in PAGE}, "read_run": r["read_run"], "places": list(why),
                         "lines": [number[w, r["outcomes"][i]] for i, w in why.items()],
                         "lead": number[LEAD, first] if first else None, "from": r["fingerprint"], "to": fingerprint(lines),
                         "shape": [r["shape"], shape(lines)]} for r, why, first, lines in found]}


def reasons(rec: dict) -> dict[int, str]:
    return {x["n"]: x["why"] for x in rec["lines"]}


def counts(rec: dict) -> list[dict]:
    """The changes by college and kind: rows, rows given a lead, and the lines that leave for each reason."""
    why, n = reasons(rec), defaultdict(Counter)
    for e in rec["updated"]:
        n[(e["college"], e["kind"])].update(["rows"] + ["leads"] * bool(e["lead"]) + [why[i] for i in e["lines"]])
    return [{"college": c, "kind": k, "rows": v["rows"], "leads": v["leads"], "lines": {w: v[w] for w in WHY if v[w]}}
            for (c, k), v in sorted(n.items())]


# ── The SQL ─────────────────────────────────────────────────────────────
def values(rec: dict, row) -> str:
    """The rows as VALUES, each group of one college, kind and set of reasons under its comment."""
    why, groups = reasons(rec), defaultdict(list)
    for e in rec["updated"]:
        groups[(e["college"], e["kind"], tuple(w for w in WHY if w in {why[i] for i in e["lines"]}))].append(e)
    out, left = [], len(rec["updated"])
    for (college, kind, whys), entries in sorted(groups.items()):
        out.append("  -- %s, %s rows, %d: %s" % (college, "SLO" if kind == "slo" else kind, len(entries),
                                                 " and ".join(WHY[w] for w in whys)))
        for e in entries:
            left -= 1
            out.append("  (%s)%s" % (row(e), "," if left else ""))
    return "\n".join(out)


def number(n: int | None) -> str:
    return "null::int" if n is None else str(n)


def rows_md5(rec: dict) -> str:
    return hashlib.md5(json.dumps([[e[k] for k in ("id", "places", "lines", "lead", "from", "to")] for e in rec["updated"]]
                                  + [[x["n"], x["line"]] for x in rec["lines"]], ensure_ascii=False).encode()).hexdigest()


GUARD = """), guard as (
  select count(*) as n, count(*) = %(n)d as ok from target
), changed as (
  update public.course_outcomes o
     set outcomes = t.outcomes, fingerprint = t.to_fp, lead = %(lead)s,
         shape = case when jsonb_array_length(t.outcomes) > 1 then 'list' else 'paragraph' end
    from target t, guard g where g.ok and o.id = t.id
  returning o.id
)
select case when g.ok then jsonb_build_object('updated', (select count(*) from changed))
            else ('refused by the guard: ' || g.n || ' of %(n)d rows stand as %(stand)s')::int::text::jsonb end as result
from guard g;
"""


def forward(rec: dict) -> str:
    up, led = rec["updated"], {e["lead"] for e in rec["updated"] if e["lead"]}
    by = Counter(e["college"] for e in up)
    return """-- declared-rows: public.course_outcomes %(n)d
-- The outline form's own words leave %(n)d lists of course outcomes: its help text, a lead-in, the number of a part (S881).
-- A lead-in becomes the row's lead in the %(leads)d rows that had none. A lead a row carries stays.
-- "Fix a wrong rule at its source" (CLAUDE.md): the readers and the load drop such a line from now on by the one rule in
-- kb/_course_outcomes_headings.py; this file gives the live rows the lists and the leads that rule gives.
-- Written by kb/_outcome_form_words_fix.py from the live rows of %(read_at)s; rows md5 %(md5)s.
-- By college: %(colleges)s.
-- No outcome's words change: `places` names the lines that leave a list, counted from 0, and the only text here is a lead.
-- The guard: each row is found by id and must still hold the list as it was read (its fingerprint, and the md5 of its
-- outcomes), each new list must hash to its planned fingerprint, and a row that takes a lead must still have none.
-- All %(n)d or nothing is written.
-- Merging this file applies nothing: a later one-line pull request names it in kb/migrations/.apply (supabase-migrate.yml).
-- Privacy (Rule 10 a3): published course outline text; no student or staff detail.
-- RECEIPT: %(receipt)s
-- ROLLBACK: %(undo)s

with plan(id, places, lead, from_fp, to_fp) as (values
%(plan)s
), leads(n, words) as (values
%(words)s
), target as (
  select o.id, p.to_fp, l.words as lead, n.outcomes
  from plan p join public.course_outcomes o on o.id = p.id
  left join leads l on l.n = p.lead
  cross join lateral (select jsonb_agg(e.line order by e.n) as outcomes from jsonb_array_elements(o.outcomes)
                      with ordinality e(line, n) where (e.n - 1)::int <> all (p.places)) n
  where o.fingerprint = p.from_fp and md5(o.outcomes::text) = p.from_fp and md5(n.outcomes::text) = p.to_fp
    and o.maps_to is null and (p.lead is null or (o.lead is null and l.words is not null))
%(guard)s""" % {
        "n": len(up), "leads": sum(1 for e in up if e["lead"]), "read_at": rec["read_at"], "md5": rows_md5(rec),
        "colleges": "; ".join("%s %d" % c for c in sorted(by.items())), "receipt": RECEIPT, "undo": UNDO,
        "plan": values(rec, lambda e: "%d, %s, %s, '%s', '%s'" % (e["id"], arr(e["places"], "int[]"), number(e["lead"]),
                                                                e["from"], e["to"])),
        "words": ",\n".join("  (%d, %s)" % (x["n"], lit(x["lead"])) for x in rec["lines"] if x["n"] in led),
        "guard": GUARD % {"n": len(up), "lead": "coalesce(t.lead, o.lead)", "stand": "they were read"}}


def undo(rec: dict) -> str:
    return """-- declared-rows: public.course_outcomes %(n)d
-- Undo for %(forward)s: each line goes back to its place, and a lead the migration gave leaves.
-- Written by kb/_outcome_form_words_fix.py from the receipt (%(receipt)s);
-- rows md5 %(md5)s.
-- The guard: a row still holds the list and the lead the migration gave it, and the list put back hashes to the fingerprint
-- read before it. All %(n)d or nothing is written: a row a later load or a person changed is restored by hand from the
-- backup table the runner made.

with plan(id, places, lines, lead, from_fp, to_fp) as (values
%(plan)s
), words(n, line, lead) as (values
%(words)s
), target as (
  select o.id, p.to_fp, p.lead, n.outcomes
  from plan p join public.course_outcomes o on o.id = p.id
  left join words l on l.n = p.lead
  cross join lateral (
    select jsonb_agg(x.line order by x.place) as outcomes from (
      select u.place, to_jsonb(w.line) as line from unnest(p.places, p.lines) u(place, n) join words w on w.n = u.n
      union all
      select k.place, o.outcomes -> (k.n - 1)::int from (
        select s.place, row_number() over (order by s.place) as n
        from generate_series(0, jsonb_array_length(o.outcomes) + cardinality(p.places) - 1) s(place)
        where s.place <> all (p.places)) k) x) n
  where o.fingerprint = p.from_fp and md5(o.outcomes::text) = p.from_fp and md5(n.outcomes::text) = p.to_fp
    and (p.lead is null or o.lead = l.lead)
%(guard)s""" % {
        "n": len(rec["updated"]), "forward": os.path.basename(FORWARD), "receipt": RECEIPT, "md5": rows_md5(rec),
        "plan": values(rec, lambda e: "%d, %s, %s, %s, '%s', '%s'" % (
            e["id"], arr(e["places"], "int[]"), arr(e["lines"], "int[]"), number(e["lead"]), e["to"], e["from"])),
        "words": ",\n".join("  (%d, %s, %s)" % (x["n"], lit(x["line"]), lit(x.get("lead"))) for x in rec["lines"]),
        "guard": GUARD % {"n": len(rec["updated"]), "lead": "case when t.lead is null then o.lead end",
                          "stand": "the migration left them"}}


# ── The files ───────────────────────────────────────────────────────────────────
def receipt(rows: list[dict], read_at: str, table_rows: int) -> dict:
    p = plan(rows)
    return {
        "_what": "Receipt for %s: the outline form's own words leave public.course_outcomes." % FORWARD,
        "migration": FORWARD, "rollback": UNDO, "filer": "kb/_outcome_form_words_fix.py",
        "rule": "kb/_course_outcomes_headings.py", "table": "public.course_outcomes", "decided_at": "2026-12-30",
        "read_at": read_at, "table_rows_when_read": table_rows,
        "rows": {"updated": len(p["updated"]), "given_a_lead": sum(1 for e in p["updated"] if e["lead"])},
        "rows_md5": rows_md5(p),
        "done_when": {"sql": "select count(*) as form_word_lines " + LINES_SQL.replace("\n", " "),
                      "expect": {"form_word_lines": 0}},
        "why": WHY,
        "how_to_read": "lines: each distinct line that leaves a list, with its number, its reason and how often it leaves. "
                       "updated: one entry per row. places: the lines that leave it, counted from 0; lines: their numbers, "
                       "in the same order; lead: the number of the lead-in that became its lead, null where the lead did "
                       "not change (a changed lead was null before). from, to: the list's fingerprint before and after. "
                       "shape: before and after. The rest of the old list still stands in the row, and `from` proves it.",
        "counts": counts(p), **p}


def problems(rec: dict, forward_text: str, undo_text: str) -> list[str]:
    """What does not agree between the receipt and the two SQL files and, until the migration is applied, between each
    row's lines and the rule, which may grow after it."""
    out = ["%s is not what the receipt gives" % rel for rel, text, want in (
        (FORWARD, forward_text, forward(rec)), (UNDO, undo_text, undo(rec))) if text != want]
    if counts(rec) != rec["counts"] or rows_md5(rec) != rec["rows_md5"]:
        out.append("the receipt's counts or md5 are not its rows'")
    if rec.get("applied"):
        return out
    line = {x["n"]: x for x in rec["lines"]}
    for e in rec["updated"]:
        mine = [line[n] for n in e["lines"]]
        if len(e["places"]) != len(mine) or list(leaving([x["line"] for x in mine], e["source_url"], e["kind"]).values()) != [
                x["why"] for x in mine]:
            out.append("row %d loses a line the rule keeps" % e["id"])
        if e["lead"] and (e["lead"] != next((x["n"] for x in mine if x["why"] == LEAD), None)
                          or line[e["lead"]]["lead"] != lead_in(line[e["lead"]]["line"])):
            out.append("row %d takes a lead that is not its own lead-in" % e["id"])
    return out


def load_problems(rec: dict, folders: dict[str, tuple] = FOLDERS) -> tuple[int, list[str]]:
    """(rows compared, what differs) between the receipt's rows and the ones kb/_course_outcomes_load.py files from the
    committed reads: the same list, shape and lead, and with the lines back at their places, the list as it was read."""
    line, filed = {x["n"]: x for x in rec["lines"]}, defaultdict(dict)
    for host in sorted({h for hosts in folders.values() for h in hosts}):
        for r in rows_from(read_files(host), host)[0]:
            filed[tuple(r[k] for k in PAGE)][r["fingerprint"]] = r
    compared, out = 0, []
    for e in rec["updated"]:
        if e["college"] not in folders:
            continue
        compared += 1
        got = filed[tuple(e[k] for k in PAGE)].get(e["to"])
        whole = list(got["outcomes"]) if got else []
        for place, n in zip(e["places"], e["lines"]):
            whole.insert(place, line[n]["line"])
        if not got or got["shape"] != e["shape"][1] or fingerprint(whole) != e["from"] or (
                e["lead"] and got["lead"] != line[e["lead"]]["lead"]):
            out.append("%s %s (%s): the load files another list" % (e["college"], e["course_code"], e["kind"]))
    return compared, out


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--rows", help="the live rows, the `rows` of each answer to rows_sql in one list (JSON)")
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
        print("  %-34s %-9s %4d rows, %4d given a lead: %s" % (c["college"], c["kind"], c["rows"], c["leads"], ", ".join(
            "%s %d" % kv for kv in c["lines"].items())))
    print("rows: %s; md5 %s" % (json.dumps(rec["rows"]), rec["rows_md5"]))
    if not rec.get("applied"):   # a receipt of an applied change is a record, and the rule may grow after it
        compared, differs = load_problems(rec)
        print("rows compared with the load's own from the committed reads: %d" % compared)
        bad += differs
    for line in bad:
        print("PROBLEM: " + line)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
