#!/usr/bin/env python3
"""The statewide objectives of a common course, for each college course with none of the college's own.

WHY. The Chancellor's Office template of a common course number (CCN) prints objectives that are "Identical and Required" in every college's
outline (kb/reference/ccn_courses.json, `objectives`, read by kb/_read_ccn_templates.py). On 2026-12-31, 898 common courses that the state's
program lists or a catalog record name at 72 colleges had no objectives in course_outcomes, and 601 of them had no learning outcomes either.
Sam, 2026-12-27: "any time there is a CID or CCN, we just go with the official text." The lead's words of 2026-12-31 say where they stay:
"Keep the labeled statewide substitutes where a college publishes nothing."

WHAT. One function, add_statewide_objectives(), that holds the 66 templates' words. Each run does two things, in this order:
  1. A statewide row gives way. Where the college's own objectives stand for the same course, the statewide row leaves, and its copy goes to
     course_outcomes_flag_backup in the same statement. A list is the college's own when it carries neither the statewide flag nor the flag of a
     list that belongs to another course (NOT_LOADED_FLAGS, kb/loaded_outranks_notes.py). No other row ever leaves.
  2. Each common course with no objectives on file takes the template's words, as one `objective` row.
A run that would remove more than MOST_REMOVED or add more than MOST rows raises and changes nothing. If a college's own list leaves one day,
the next run puts the statewide row back. Both steps compare a code by its letters and digits alone: three colleges print "ARTHC 1100", and the
function as it first stood (2026-12-31) missed six such lists and put the state's words over them.

The row says where its words come from: source_system `ccn_template`, the template's PDF as its link, and the flag `statewide_template`.
Its read_run (20261231) is below every real read's. A second file calls the function every night, for the courses a new catalog brings and for
the colleges whose own objectives arrive (2026-12-31_s881_statewide_objectives_schedule.sql).

The migration of 2027-01-01 gives the function its two steps and takes away the 220 statewide rows that stood beside the college's own list
that day, each by its id from the receipt. Their copies are the runner's own (scripts/supabase_migrate.py backs up each row a file removes; it
cannot back up course_outcomes_flag_backup, a backup itself, so the file does not write there). The undo carries the rows and brings each back
with its id, and gives the function its first text again.

The reference file keeps the state's own text, and the state's summary misreads a dash in three titles ("Calculus I: Early Transcendentals â€“
Embedded Support"). The function reads each title through kb/_text_repair.py, so a page prints the dash. The migration
2027-01-01_s881_statewide_title_dashes.sql gives the function that text and the rows it had filed under such a title theirs.

Run: python3 kb/_statewide_objectives.py           write both migrations and their undos from the reference file and the receipts
     python3 kb/_statewide_objectives.py --check   exit 1 when the committed files do not match them
"""
import argparse
import hashlib
import importlib.util
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REFERENCE = os.path.join(HERE, "reference", "ccn_courses.json")
FIRST = os.path.join(HERE, "migrations", "2026-12-31_s881_statewide_objectives.sql")      # the function as it first stood
STEM = os.path.join(HERE, "migrations", "2027-01-01_s881_statewide_objectives_give_way")
OUT, UNDO, RECEIPT = STEM + ".sql", STEM + "_rollback.sql", STEM + "_receipt.json"
DASHES = os.path.join(HERE, "migrations", "2027-01-01_s881_statewide_title_dashes")
DASHES_OUT, DASHES_UNDO, DASHES_RECEIPT = DASHES + ".sql", DASHES + "_rollback.sql", DASHES + "_receipt.json"
_spec = importlib.util.spec_from_file_location("loaded_outranks_notes", os.path.join(HERE, "loaded_outranks_notes.py"))
_notes = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_notes)
_spec = importlib.util.spec_from_file_location("_text_repair", os.path.join(HERE, "_text_repair.py"))
_repair = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_repair)
READ_RUN = 20261231
MOST = 1100        # the most rows one run may add: 898 on the first, a handful a night after it
MOST_REMOVED = 400      # the most statewide rows one run may take away: 220 on the first
FLAG = _notes.STAND_IN_FLAGS[0]
CODE = r"^\s*[A-Z]{2,5}[ -]*C[0-9]{4}[A-Z]*\s*$"        # a common course number as a list or a catalog prints it
PARTS = r"^([A-Z]{2,5})[ -]*(C[0-9]{4}[A-Z]*)$"
COLUMNS = ("id, college, course_code, course_title, heading, lead, outcomes, maps_to, shape, fingerprint, source_url, source_kind, source_system, "
           "read_run, loaded_at, kind, confidence, flags")


def key(code):
    """A course code by its letters and digits, in SQL: "ARTHC 1100" and "ARTH C1100" are one course."""
    return "regexp_replace(upper(%s), '[^A-Z0-9]', '', 'g')" % code


def flags(names):
    return "array[%s]" % ", ".join("'%s'" % f for f in names)


# A college's own objectives, and a statewide row: the one rule of both steps and of the removal by id.
OWN = ("jsonb_array_length(o.outcomes) > 0 and not (coalesce(o.flags, '{}'::text[]) && %s)"
       % flags(_notes.MISFILED_FLAGS + _notes.STAND_IN_FLAGS))
STATEWIDE = "s.flags @> %s and s.source_system = 'ccn_template'" % flags([FLAG])
HELD = "not (coalesce(o.flags, '{}'::text[]) && %s)" % flags(_notes.MISFILED_FLAGS)

HEAD = """-- A statewide objective list gives way to the college's own, and the function keeps it so (S881, 2027-01-01).
-- Written by kb/_statewide_objectives.py from kb/reference/ccn_courses.json and the receipt; the reasons are in that file's head.
-- declared-rows: public.course_outcomes @N@
-- 1. At each run, add_statewide_objectives() first takes a statewide row away where the college's own objectives stand for the same course,
--    and copies it to course_outcomes_flag_backup in the same statement. Then it adds, as before, one row for each course with none. It compares
--    a code by its letters and digits: "ARTHC 1100" is ARTH C1100. A run that would remove more than @MOST_REMOVED@ rows or add more than @MOST@
--    raises and changes nothing. The templates' words are those of 2026-12-31_s881_statewide_objectives.sql, line for line.
-- 2. The @N@ statewide rows that stood beside the college's own list when they were read leave, by id. Each must still be that row and still
--    stand beside an own list: all @N@ or nothing. The runner copies them first, and the undo carries them.
-- Privacy (Rule 10 a3): published course outline text; no student or staff detail. The function stays closed to visitors.
-- RECEIPT: kb/migrations/2027-01-01_s881_statewide_objectives_give_way_receipt.json
-- ROLLBACK: kb/migrations/2027-01-01_s881_statewide_objectives_give_way_rollback.sql

"""
FUNCTION = """create or replace function public.add_statewide_objectives(most integer default @MOST@) returns jsonb
language plpgsql security definer
  set search_path = ''
as $fn$
declare
  n integer;        -- the rows added
  c integer;        -- and their colleges
  gone integer;     -- the statewide rows that gave way
  copies integer;   -- and their copies
begin
  with own as (
    select distinct o.college, @KEY(o.course_code)@ as k from public.course_outcomes o
    where o.kind = 'objective' and @OWN@
  ), leaves as (
    delete from public.course_outcomes s using own w
    where s.kind = 'objective' and @STATEWIDE@
      and w.college = s.college and w.k = @KEY(s.course_code)@
    returning s.*
  ), copied as (
    insert into public.course_outcomes_flag_backup select l.*, 'DELETE', now(), '@FLAG@' from leaves l returning 1
  )
  select (select count(*) from leaves), (select count(*) from copied) into gone, copies;
  if gone > @MOST_REMOVED@ then
    raise exception 'add_statewide_objectives: % rows to remove, more than the @MOST_REMOVED@ one run may remove; nothing was changed', gone;
  end if;
  if copies <> gone then
    raise exception 'add_statewide_objectives: % of % rows copied before they leave; nothing was changed', copies, gone;
  end if;
  with template as (
    select * from jsonb_to_recordset($t$[
"""
TAIL = """
]$t$::jsonb) as t(ccn text, title text, lead text, objectives jsonb, fingerprint text, url text)
  ), listed(college, code) as (
    select p.college, p.course_code from public.coci_program_courses p where p.course_code ~* '@CODE@'
    union
    select r.college, x.v #>> '{}' from public.program_requirement_records r
      cross join lateral jsonb_path_query(r.record, '$.**.code') x(v)
      where jsonb_typeof(x.v) = 'string' and (x.v #>> '{}') ~* '@CODE@'
  ), pairs as (
    select distinct college, regexp_replace(upper(btrim(code)), '@PARTS@', '\\1 \\2') as code from listed where college is not null
  ), held as (
    select distinct o.college, @KEY(o.course_code)@ as k from public.course_outcomes o
    where o.kind = 'objective' and @HELD@
  ), added as (
    insert into public.course_outcomes (college, course_code, course_title, heading, lead, outcomes, shape, fingerprint, source_url,
                                        source_kind, source_system, read_run, kind, confidence, flags)
    select p.college, p.code, t.title, 'Course Objectives/Outcomes', t.lead, t.objectives, 'list', t.fingerprint, t.url,
           'other', 'ccn_template', @READ_RUN@, 'objective', 90, array['@FLAG@']
      from pairs p join template t on t.ccn = p.code
      where not exists (select 1 from held h where h.college = p.college and h.k = @KEY(p.code)@)
      on conflict do nothing
      returning college
  )
  select count(*), count(distinct college) into n, c from added;
  if n > most then
    raise exception 'add_statewide_objectives: % rows to add, more than the % one run may add; nothing was changed', n, most;
  end if;
  return jsonb_build_object('added', n, 'colleges', c, 'removed', gone);
end
$fn$;
revoke all on function public.add_statewide_objectives(integer) from public, anon, authenticated;
"""
REMOVAL = """
with want as (   -- each statewide row that leaves, by college and course, with its id
  select c.key as college, x.key as code, x.value::bigint as id from jsonb_each($j${
@WANT@
}$j$::jsonb) c cross join lateral jsonb_each_text(c.value) x
), own as (
    select distinct o.college, @KEY(o.course_code)@ as k from public.course_outcomes o
    where o.kind = 'objective' and @OWN@
), beside as (
  select s.id from want join public.course_outcomes s on s.id = want.id and s.college = want.college and s.course_code = want.code
    join own w on w.college = s.college and w.k = @KEY(s.course_code)@
  where s.kind = 'objective' and @STATEWIDE@
), guard as (
  select count(*) as n, count(*) = @N@ as ok from beside
), leaves as (
  delete from public.course_outcomes s using beside b, guard g where g.ok and s.id = b.id returning s.id
)
select case when g.ok then jsonb_build_object('removed', (select count(*) from leaves))
            else ('refused by the guard: ' || g.n || ' of @N@ statewide rows stand beside the college''s own objectives')::int::text::jsonb end as result
from guard g;
"""
UNDO_HEAD = """-- Undo of 2027-01-01_s881_statewide_objectives_give_way.sql (S881): the @N@ statewide rows come back as they were, each with its id, and the
-- function takes its first text again (2026-12-31_s881_statewide_objectives.sql), or its next run would take them away.
-- All @N@ rows or nothing: it refuses where one of them is back already. The words are the receipt's `images`.
-- declared-rows: public.course_outcomes @N@
-- RECEIPT: kb/migrations/2027-01-01_s881_statewide_objectives_give_way_receipt.json

with want as (   -- each row that comes back, by college and course, with its id
  select c.key as college, x.key as code, x.value::bigint as id from jsonb_each($j${
@WANT@
}$j$::jsonb) c cross join lateral jsonb_each_text(c.value) x
), said as (   -- and what it said, by course
  select k.key as code, i.* from jsonb_each($j${
@IMAGES@
}$j$::jsonb) k cross join lateral jsonb_populate_record(null::public.course_outcomes, k.value) i
), guard as (
  select (select count(*) from want join said on said.code = want.code) as n,
         (select count(*) from public.course_outcomes o join want on want.id = o.id) as back   -- of any kind: an id is one row
), restored as (
  insert into public.course_outcomes (@COLUMNS@)
  overriding system value
  select w.id, w.college, w.code, @C_COLUMNS@
  from want w join said on said.code = w.code, guard g where g.n = @N@ and g.back = 0 returning 1
)
select case when g.n = @N@ and g.back = 0 then jsonb_build_object('restored', (select count(*) from restored))
            else ('refused by the guard: ' || g.back || ' of the @N@ rows are back already')::int::text::jsonb end as result
from guard g;

"""

DASHES_HEAD = """-- Three common course titles print their dash, in the function and on the @N@ rows it filed under them (S881, 2027-01-01).
-- Written by kb/_statewide_objectives.py from kb/reference/ccn_courses.json and the receipt; the reasons are in that file's head.
-- declared-rows: public.course_outcomes @N@
-- The state's summary misreads a dash in three titles: @NAMED@.
-- 1. add_statewide_objectives() takes its text again. Those three titles are all that differs from
--    2027-01-01_s881_statewide_objectives_give_way.sql, and the file stops where the function that stands is not that one.
-- 2. The @N@ rows it filed under such a title take the right one, by id. Each must still be that row under that title, and no other statewide
--    row may carry a misread title: all @N@ or nothing. No other column changes, and no row of a college.
-- Privacy (Rule 10 a3): published course titles; no student or staff detail. The function stays closed to visitors.
-- RECEIPT: kb/migrations/2027-01-01_s881_statewide_title_dashes_receipt.json
-- ROLLBACK: kb/migrations/2027-01-01_s881_statewide_title_dashes_rollback.sql

"""
DASHES_UNDO_HEAD = """-- Undo of 2027-01-01_s881_statewide_title_dashes.sql (S881): the @N@ rows take the title they had, and the function the text of
-- 2027-01-01_s881_statewide_objectives_give_way.sql. All @N@ rows or nothing.
-- declared-rows: public.course_outcomes @N@
-- RECEIPT: kb/migrations/2027-01-01_s881_statewide_title_dashes_receipt.json

"""
STANDS = """do $guard$
begin
  if (select md5(f.prosrc) from pg_catalog.pg_proc f where f.oid = to_regprocedure('public.add_statewide_objectives(integer)'))
     is distinct from '@STANDING@' then
    raise exception 'add_statewide_objectives is not the function of @FROM@; nothing was changed';
  end if;
end
$guard$;

"""
RETITLE = """
with want as (   -- each row, the title it carries and the one it takes
  select * from jsonb_to_recordset($j$[
@ROWS@
]$j$::jsonb) as x(id bigint, college text, course_code text, has text, takes text)
), same as (
  select s.id from want w join public.course_outcomes s on s.id = w.id and s.college = w.college and s.course_code = w.course_code and s.course_title = w.has
  where s.kind = 'objective' and @STATEWIDE@
), guard as (
  select (select count(*) from same) as n, @OTHERS@ as others
), titled as (
  update public.course_outcomes s set course_title = w.takes from want w, guard g where g.n = @N@ and g.others = 0 and s.id = w.id returning 1
)
select case when g.n = @N@ and g.others = 0 then jsonb_build_object('titled', (select count(*) from titled))
            else ('refused by the guard: ' || g.n || ' of @N@ rows carry the title on file, and ' || g.others || ' others a misread one')::int::text::jsonb
       end as result
from guard g;
"""
OTHERS = ("(select count(*) from public.course_outcomes s where s.kind = 'objective' and @STATEWIDE@ and strpos(s.course_title, 'â€') > 0\n"
          "    and s.id not in (select id from want))")


def fill(text, **more):
    """The text with its @WORDS@ in place."""
    said = {"MOST": MOST, "MOST_REMOVED": MOST_REMOVED, "READ_RUN": READ_RUN, "FLAG": FLAG, "CODE": CODE, "PARTS": PARTS, "OWN": OWN,
            "STATEWIDE": STATEWIDE, "HELD": HELD, "COLUMNS": COLUMNS, "C_COLUMNS": ", ".join("said." + c for c in COLUMNS.split(", ")[3:]),
            "KEY(o.course_code)": key("o.course_code"), "KEY(s.course_code)": key("s.course_code"), "KEY(p.code)": key("p.code"), **more}
    for word, value in said.items():
        text = text.replace("@%s@" % word, str(value))
    return text


def fingerprint(items):
    """The course outcomes load's own (kb/_course_outcomes_load.py)."""
    return hashlib.md5(json.dumps(items, ensure_ascii=False).encode()).hexdigest()


def templates(reference):
    """Every template with objectives, by its number."""
    both = reference["courses"] + reference["templates_only"]
    return sorted((c for c in both if c.get("objectives")), key=lambda c: c["ccn"])


def title(course):
    """A template's title as the state prints it: the reference keeps the text of the state's summary, which misreads a dash."""
    return _repair.fix_moji(course["title"])


def function(reference, titles=title):
    """The function's whole text."""
    rows = [json.dumps({"ccn": c["ccn"], "title": titles(c), "lead": c["objectives_lead"], "objectives": c["objectives"],
                        "fingerprint": fingerprint(c["objectives"]), "url": c["template"]["url"]}, ensure_ascii=False) for c in templates(reference)]
    assert not any("$t$" in r or "$fn$" in r for r in rows)
    return fill(FUNCTION) + ",\n".join(rows) + fill(TAIL)


def body_md5(text):
    """md5(prosrc) of the function a text makes."""
    return hashlib.md5(text.split("$fn$")[1].encode()).hexdigest()


def first_function():
    """The function as it first stood, from the migration that made it."""
    with open(FIRST, encoding="utf-8") as f:
        text = f.read()
    return text[text.index("create or replace function"):]


def lines(by_name):
    """A JSON object, one line for each of its names."""
    return ",\n".join("%s: %s" % (json.dumps(k, ensure_ascii=False), json.dumps(by_name[k], ensure_ascii=False)) for k in sorted(by_name))


def count(receipt):
    return sum(map(len, receipt["removed"].values()))


def migration(reference, receipt):
    """The function with its two steps, its titles as the reference has them, then the removal of the receipt's rows."""
    return fill(HEAD, N=count(receipt)) + function(reference, as_filed) + fill(REMOVAL, N=count(receipt), WANT=lines(receipt["removed"]))


def undo(receipt):
    """The receipt's rows as they were, then the function as it first stood."""
    said = {code: {**image, "loaded_at": receipt["loaded_at"]} for code, image in receipt["images"].items() if not code.startswith("_")}
    assert "$j$" not in json.dumps(said, ensure_ascii=False)
    return fill(UNDO_HEAD, N=count(receipt), WANT=lines(receipt["removed"]), IMAGES=lines(said)) + first_function()


def retitle(receipt, has, takes, others):
    """The update of the receipt's rows from one title to the other, all or none."""
    rows = [json.dumps({"id": r["id"], "college": r["college"], "course_code": r["course_code"], "has": r[has], "takes": r[takes]}, ensure_ascii=False)
            for r in receipt["rows"]]
    assert not any("$j$" in r for r in rows)
    return fill(fill(RETITLE, N=len(rows), ROWS=",\n".join(rows), OTHERS=others))


def as_filed(course):
    """A template's title as the reference has it: the function of 2027-01-01_s881_statewide_objectives_give_way.sql printed that."""
    return course["title"]


def dashes(reference, receipt):
    """The function with each title as the state prints it, then the rows filed under a misread one."""
    stands = fill(STANDS, STANDING=body_md5(function(reference, as_filed)), FROM=os.path.basename(OUT))
    named = ", ".join('"%s" (%s)' % (c["title"], c["ccn"]) for c in templates(reference) if title(c) != c["title"])
    return fill(DASHES_HEAD, N=len(receipt["rows"]), NAMED=named) + stands + function(reference) + retitle(receipt, "title_before", "title_after", OTHERS)


def dashes_undo(reference, receipt):
    """The rows under the title they had, then the function as the migration before made it."""
    stands = fill(STANDS, STANDING=body_md5(function(reference)), FROM=os.path.basename(DASHES_OUT))
    return fill(DASHES_UNDO_HEAD, N=len(receipt["rows"])) + stands + retitle(receipt, "title_after", "title_before", "0").lstrip("\n") + "\n" + function(
        reference, as_filed)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    with open(REFERENCE, encoding="utf-8") as f:
        reference = json.load(f)
    with open(RECEIPT, encoding="utf-8") as f:
        receipt = json.load(f)
    with open(DASHES_RECEIPT, encoding="utf-8") as f:
        titled = json.load(f)
    files = {OUT: migration(reference, receipt), UNDO: undo(receipt), DASHES_OUT: dashes(reference, titled), DASHES_UNDO: dashes_undo(reference, titled)}
    if a.check:
        unlike = []
        for path, said in files.items():
            with open(path, encoding="utf-8") as f:
                if f.read() != said:
                    unlike.append(os.path.basename(path))
        print("these differ from what the templates and the receipts say: " + ", ".join(unlike) if unlike
              else "both migrations and their undos match the templates and the receipts on file")
        return 1 if unlike else 0
    for path, said in files.items():
        with open(path, "w", encoding="utf-8") as f:
            f.write(said)
        print("%s: %d templates" % (os.path.relpath(path, os.path.dirname(HERE)), said.count('{"ccn"')))
    return 0


if __name__ == "__main__":
    sys.exit(main())
