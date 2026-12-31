#!/usr/bin/env python3
"""The statewide objectives of a common course, for each college course that has no objectives on file.

WHY. The Chancellor's Office template of a common course number (CCN) prints objectives that are "Identical and Required" in every college's
outline (kb/reference/ccn_courses.json, `objectives`, read by kb/_read_ccn_templates.py). On 2026-12-31, 898 common courses that the state's
program lists or a catalog record name at 72 colleges had no objectives in course_outcomes, and 601 of them had no learning outcomes either.
Sam, 2026-12-27: "any time there is a CID or CCN, we just go with the official text."

WHAT. One migration: a function that holds the 66 templates' words and adds one `objective` row for each pair that has none.
The migration itself changes no table; the function's first run fills the 898, and it stops, adding nothing, past MOST rows.
The row says where its words come from: source_system `ccn_template`, the template's PDF as its link, and the flag `statewide_template`.
Its read_run (20261231) is below every real read's, and the function skips a course that has an objective row, so a college's own objectives
always win. It adds rows and never changes or removes one. A second file calls the function every night, for the courses a new catalog brings.

Run: python3 kb/_statewide_objectives.py           write the migration from the reference file
     python3 kb/_statewide_objectives.py --check   exit 1 when the committed migration does not match it
"""
import argparse
import hashlib
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REFERENCE = os.path.join(HERE, "reference", "ccn_courses.json")
OUT = os.path.join(HERE, "migrations", "2026-12-31_s881_statewide_objectives.sql")
READ_RUN = 20261231
MOST = 1100        # the most rows one run may add: 898 on the first, a handful a night after it
FLAG = "statewide_template"
CODE = r"^\s*[A-Z]{2,5}[ -]*C[0-9]{4}[A-Z]*\s*$"        # a common course number as a list or a catalog prints it
PARTS = r"^([A-Z]{2,5})[ -]*(C[0-9]{4}[A-Z]*)$"

HEAD = """-- The statewide objectives of the common courses, for each college course with none on file (S881, 2026-12-31).
-- Written by kb/_statewide_objectives.py from kb/reference/ccn_courses.json; the reasons and the counts are in that file's head.
-- It builds one function and changes no table: no declared-rows line. The outcomes come from one run of the function after it, then the
-- nightly run (2026-12-31_s881_statewide_objectives_schedule.sql). The function adds rows only: a course that has an objective row is
-- skipped, so a college's own objectives always win, a second run adds none, and a run that would add more than %d raises and adds nothing.
-- Privacy (Rule 10 a3): published course outline text; no student or staff detail. The function is closed to visitors.
-- RECEIPT: kb/migrations/2026-12-31_s881_statewide_objectives_receipt.json
-- ROLLBACK: kb/migrations/2026-12-31_s881_statewide_objectives_rollback.sql

create or replace function public.add_statewide_objectives(most integer default %d) returns jsonb
language plpgsql security definer
  set search_path = ''
as $fn$
declare
  n integer;
  c integer;
begin
  with template as (
    select * from jsonb_to_recordset($t$[
""" % (MOST, MOST)
TAIL = """
]$t$::jsonb) as t(ccn text, title text, lead text, objectives jsonb, fingerprint text, url text)
  ), listed(college, code) as (
    select p.college, p.course_code from public.coci_program_courses p where p.course_code ~* '{code}'
    union
    select r.college, x.v #>> '{{}}' from public.program_requirement_records r
      cross join lateral jsonb_path_query(r.record, '$.**.code') x(v)
      where jsonb_typeof(x.v) = 'string' and (x.v #>> '{{}}') ~* '{code}'
  ), pairs as (
    select distinct college, regexp_replace(upper(btrim(code)), '{parts}', '\\1 \\2') as code from listed where college is not null
  ), held as (
    select distinct college, regexp_replace(upper(btrim(course_code)), '{parts}', '\\1 \\2') as code
      from public.course_outcomes where kind = 'objective' and course_code ~* '{code}'
  ), added as (
    insert into public.course_outcomes (college, course_code, course_title, heading, lead, outcomes, shape, fingerprint, source_url,
                                        source_kind, source_system, read_run, kind, confidence, flags)
    select p.college, p.code, t.title, 'Course Objectives/Outcomes', t.lead, t.objectives, 'list', t.fingerprint, t.url,
           'other', 'ccn_template', {run}, 'objective', 90, array['{flag}']
      from pairs p join template t on t.ccn = p.code
      where not exists (select 1 from held h where h.college = p.college and h.code = p.code)
      on conflict do nothing
      returning college
  )
  select count(*), count(distinct college) into n, c from added;
  if n > most then
    raise exception 'add_statewide_objectives: % rows to add, more than the % one run may add; nothing was added', n, most;
  end if;
  return jsonb_build_object('added', n, 'colleges', c);
end
$fn$;
revoke all on function public.add_statewide_objectives(integer) from public, anon, authenticated;
"""


def fingerprint(items):
    """The course outcomes load's own (kb/_course_outcomes_load.py)."""
    return hashlib.md5(json.dumps(items, ensure_ascii=False).encode()).hexdigest()


def templates(reference):
    """Every template with objectives, by its number."""
    both = reference["courses"] + reference["templates_only"]
    return sorted((c for c in both if c.get("objectives")), key=lambda c: c["ccn"])


def migration(reference):
    rows = [json.dumps({"ccn": c["ccn"], "title": c["title"], "lead": c["objectives_lead"], "objectives": c["objectives"],
                        "fingerprint": fingerprint(c["objectives"]), "url": c["template"]["url"]}, ensure_ascii=False) for c in templates(reference)]
    assert not any("$t$" in r or "$fn$" in r for r in rows)
    return HEAD + ",\n".join(rows) + TAIL.format(code=CODE, parts=PARTS, run=READ_RUN, flag=FLAG)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    with open(REFERENCE, encoding="utf-8") as f:
        said = migration(json.load(f))
    if a.check:
        with open(OUT, encoding="utf-8") as f:
            same = f.read() == said
        print("the migration matches the templates on file" if same else "the migration differs from the templates on file")
        return 0 if same else 1
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(said)
    print("%s: %d templates" % (os.path.relpath(OUT, os.path.dirname(HERE)), said.count('{"ccn"')))
    return 0


if __name__ == "__main__":
    sys.exit(main())
