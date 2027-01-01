#!/usr/bin/env python3
"""A common course with no objectives on file shows the statewide outline's, and never outranks the college's own (S881, 2026-12-31).

WHY. The Chancellor's Office template of a common course number prints objectives that are the same at every college. 898 college courses
had none on file. On 2027-01-01, 220 of those statewide rows stood beside the college's own list, and six of them hid it. This holds the
function kb/_statewide_objectives.py writes, and its migration, to their word, on a throwaway Postgres over invented rows:
  (1) one row for each college and common course named by the state's program list or by a catalog record, however the code is spaced;
  (2) a course that has objectives is skipped, a course with outcomes alone gains objectives, a number with no template gains nothing;
  (3) the words are the template's, word for word, and the row names the template, its flag and a read older than every real one;
  (4) a run past its limit adds nothing, a second run adds nothing, a new program adds its own course alone, and a college's own objectives read later are the newest read;
  (5) a visitor cannot run the function;
  (6) the file applies through the runner's own safety nets, twice, and the undo takes out these rows and the function alone;
  (7) the nightly run stands before the unique lists' and clear of the other jobs, and a statewide row counts for no college's collection;
  (8) at each run a statewide row leaves where the college's own list stands, however its code is spaced, with a copy kept; it leaves for no
      other reason, no other row leaves, it comes back when the own list goes, and a run past a limit changes nothing;
  (9) the migration takes away the receipt's 220 rows by id, all or none, and its undo brings back each of them and the function's first text;
  (10) no title in the function is misread ("Calculus I: Early Transcendentals â€“ Embedded Support"), the migration that mends the three changes
      nothing else of the function and the title alone of the rows it names, all or none, and its undo is exact.

With no Postgres binaries, (7) and the files' match with the reference and the receipt still run and the rest prints SKIP.
Run: python3 tests/statewide_objectives_sql_proof.py
"""
import importlib.util
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MIG = os.path.join(ROOT, "kb/migrations/2026-12-31_s881_statewide_objectives")
FORWARD, ROLLBACK, SCHEDULE = (open(MIG + s, encoding="utf-8").read() for s in (".sql", "_rollback.sql", "_schedule.sql"))
GIVE_WAY = os.path.join(ROOT, "kb/migrations/2027-01-01_s881_statewide_objectives_give_way")
LEAVE, COME_BACK = (open(GIVE_WAY + s, encoding="utf-8").read() for s in (".sql", "_rollback.sql"))
RECEIPT = json.load(open(GIVE_WAY + "_receipt.json", encoding="utf-8"))
DASHES = os.path.join(ROOT, "kb/migrations/2027-01-01_s881_statewide_title_dashes")
TITLED, UNTITLED = (open(DASHES + s, encoding="utf-8").read() for s in (".sql", "_rollback.sql"))
TITLES = json.load(open(DASHES + "_receipt.json", encoding="utf-8"))
# The backup table as the migration that made it says (2026-12-01_s761_course_outcomes_flags.sql).
_flags = open(os.path.join(ROOT, "kb/migrations/2026-12-01_s761_course_outcomes_flags.sql"), encoding="utf-8").read()
BACKUP = _flags[_flags.index("create table if not exists public.course_outcomes_flag_backup"):_flags.index("alter table public.course_outcomes_flag_backup enable")]


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, path))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


S, LO = load("statewide", "kb/_statewide_objectives.py"), load("lo", "kb/loaded_outranks_notes.py")
REFERENCE = json.load(open(S.REFERENCE, encoding="utf-8"))
TEXT = {c["ccn"]: {**c, "title": S.title(c)} for c in S.templates(REFERENCE)}
made = lambda sql: sql[sql.index("create or replace function"):sql.index("from public, anon, authenticated;\n")]   # the function a migration makes
results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), str(why)))


STUBS = """
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
create table public.course_outcomes (id bigint generated always as identity primary key, college text not null, course_code text not null,
  course_title text, heading text, lead text, outcomes jsonb not null check (jsonb_array_length(outcomes) > 0), maps_to text,
  shape text not null check (shape in ('list', 'paragraph')), fingerprint text not null check (fingerprint ~ '^[0-9a-f]{32}$'),
  source_url text not null check (source_url ~ '^https://'), source_kind text not null check (source_kind in ('course_outline', 'catalog', 'other')),
  source_system text, read_run bigint not null, loaded_at timestamptz not null default now(),
  kind text not null check (kind in ('slo', 'objective')), confidence integer check (confidence between 0 and 100), flags text[],
  unique (college, course_code, source_url, kind, fingerprint));
create table public.coci_program_courses (college text not null, program_control_number text not null, course_code text);
create table public.program_requirement_records (college text not null, control_number text not null, record jsonb not null,
  primary key (college, control_number));
"""
lit = lambda v: "$j$%s$j$" % (v if isinstance(v, str) else json.dumps(v, ensure_ascii=False))


def listed(college, *codes):
    return "".join("insert into public.coci_program_courses values (%s, '00001', %s);" % (lit(college), lit(c)) for c in codes)


def own(college, code, kind, run, words, flags=None):
    return ("insert into public.course_outcomes (college, course_code, outcomes, shape, fingerprint, source_url, source_kind, read_run, kind, flags) "
            "values (%s, %s, %s, 'list', md5(%s), 'https://college.edu/outline', 'course_outline', %d, '%s', %s);"
            % (lit(college), lit(code), lit([words]), lit(words), run, kind, "array[%s]" % ", ".join(map(lit, flags)) if flags else "null"))


def against_postgres():
    lib = load("libproof", "tests/library_publishing_sql_proof.py")
    runner = load("runner", "scripts/supabase_migrate.py")
    c = lib.Cluster()
    c.db = "statewide_objectives_proof_%d" % os.getpid()
    if not c.start():
        print("SKIP the database half: no Postgres server or binaries reachable")
        c.stop()
        return
    val = lambda q: c.psql(q)[1]
    added = lambda: json.loads(val("select coalesce(jsonb_agg(jsonb_build_array(college, course_code) order by college, course_code), '[]') "
                                   "from course_outcomes where flags @> array['statewide_template'];") or "[]")
    try:
        record = {"requirements": [{"title": "Core", "courses": [{"code": "STAT-C1000"}, {"code": "ART 1"}, {"options": [{"code": "COMM C1000"}]}]}]}
        ok, _, err = c.psql(STUBS + BACKUP + listed("Alpha College", "BIOL C1000", " biol c1000h ", "BIOLC1000", "BIOL 105", "ENGL C1000", "MATH C9999")
                            + listed("Delta College", "PSYC C1000")
                            + "insert into public.program_requirement_records values ('Beta College', '00002', %s);" % lit(record)
                            + own("Alpha College", "ENGLC1000", "objective", 41000000000, "The college's own objective.")
                            + own("Delta College", "PSYC C1000", "slo", 41000000000, "The college's own outcome."))
        check("the stubs load", ok, err)
        rows, rewrites, why = runner.declarations(FORWARD)
        ok, _, err = c.psql(runner.wrap(FORWARD, rows, rewrites, "20261231000001"))
        check("(6) the file applies through the runner's safety nets, and adds no row by itself", ok and not why and added() == [], err or why)
        # From here on the function stands as the migration of 2027-01-01 leaves it.
        ok, _, err = c.psql(S.function(REFERENCE))
        check("the function takes its new text", ok, err)
        ok, _, err = c.psql("select add_statewide_objectives(4);")
        check("(4) a run that would add more than it may raises, and adds nothing", not ok and "nothing was changed" in err and added() == [], err)
        got = val("select add_statewide_objectives();")
        check("(1) the first run says what it added", got == '{"added": 5, "removed": 0, "colleges": 3}', got)
        want = [["Alpha College", "BIOL C1000"], ["Alpha College", "BIOL C1000H"], ["Beta College", "COMM C1000"], ["Beta College", "STAT C1000"],
                ["Delta College", "PSYC C1000"]]
        check("(1)(2) one row for each common course with none on file, from either list, and no other", added() == want, added())
        rows = json.loads(val("select jsonb_agg(to_jsonb(o)) from course_outcomes o where flags @> array['statewide_template'];") or "[]")
        wrong = [r["course_code"] for r in rows if (r["outcomes"], r["lead"], r["course_title"], r["source_url"]) !=
                 (TEXT[r["course_code"]]["objectives"], TEXT[r["course_code"]]["objectives_lead"], TEXT[r["course_code"]]["title"], TEXT[r["course_code"]]["template"]["url"])]
        check("(3) the words, the opening line, the title and the link are the template's", rows and not wrong, wrong)
        check("(3) each row names its source, its flag and its confidence, and its fingerprint is the loader's", all(
            (r["kind"], r["source_kind"], r["source_system"], r["flags"], r["confidence"], r["fingerprint"]) ==
            ("objective", "other", "ccn_template", ["statewide_template"], 90, S.fingerprint(r["outcomes"])) for r in rows), rows[:1])
        check("(3) and its read is older than any real read's", all(r["read_run"] < 40000000000 for r in rows))
        check("(2) the college's own rows stand as they were", val("select count(*) from course_outcomes where flags is null;") == "2")
        check("(4) a second run adds nothing", val("select add_statewide_objectives();") == '{"added": 0, "removed": 0, "colleges": 0}')
        got = c.psql(listed("Gamma College", "SOCI C1000") + "select add_statewide_objectives();")[1]
        check("(4) a new program adds its own course alone", got == '{"added": 1, "removed": 0, "colleges": 1}' and len(added()) == 6, got)
        c.psql(own("Alpha College", "BIOL C1000", "objective", 53000000000, "The college's newer objective."))
        check("(4) a college's own objectives, read later, are the newest read", val(
            "select outcomes ->> 0 from course_outcomes where college = 'Alpha College' and course_code = 'BIOL C1000' order by read_run desc limit 1;")
            == "The college's newer objective.")
        c.psql("do $$ begin if not exists (select 1 from pg_roles where rolname = 'stranger') then create role stranger nologin; end if; end $$;"
               "grant usage on schema public to stranger;")   # a role with no grant of its own has PUBLIC's alone
        for role in ("anon", "authenticated", "stranger"):
            ok, _, err = c.psql("select add_statewide_objectives();", "set role %s;" % role)
            check("(5) %s cannot run the function" % role, not ok and "permission denied" in err, err)
        gives_way(c, val, added)
        ok, _, err = c.psql("begin;" + FORWARD + "commit;")
        check("(6) the file is safe to run twice", ok and len(added()) == 6, err)
        ok, _, err = c.psql("begin;" + ROLLBACK + "commit;")
        check("(6) the undo takes out these rows and the function, and no row of a college", ok and added() == []
              and val("select count(*) from course_outcomes;") == "3" and val("select "
              "to_regprocedure('public.add_statewide_objectives(integer)') is null;") == "t", err)
        removal(c, runner)
        title_dashes(c, runner)
    finally:
        c.stop()


def gives_way(c, val, added):
    """(8), over the rows of (1) to (5): Alpha College holds the state's BIOL C1000 and, since (4), its own."""
    run = lambda most=1100: c.psql("select add_statewide_objectives(%d);" % most)
    says = lambda a, gone, colleges=0: '{"added": %d, "removed": %d, "colleges": %d}' % (a, gone, colleges)
    rows = lambda: val("select md5(string_agg(to_jsonb(o)::text, '|' order by id)) from course_outcomes o;")
    copies = lambda: val("select count(*) from course_outcomes_flag_backup;")
    image = lambda table: val("select to_jsonb(o) - '_op' - '_at' - '_flag' from %s o where college = 'Alpha College' and course_code = 'BIOL C1000' "
                              "and source_system = 'ccn_template';" % table)
    first = image("course_outcomes")
    # A new course and a statewide row to take away in one run that may add nothing: both wait.
    c.psql(listed("Gamma College", "HIST C1001"))
    before = rows()
    ok, _, err = run(0)
    check("(8) a run past the limit for new rows takes nothing away either", not ok and "nothing was changed" in err and rows() == before and copies() == "0", err)
    got = run()[1]
    check("(8) the college's own list arrived: the statewide row leaves, and the run says so", got == says(1, 1, 1)
          and ["Alpha College", "BIOL C1000"] not in added(), (got, added()))
    check("(8) its copy is the row as it stood, named by its flag", image("course_outcomes_flag_backup") == first and
          val("select _op || ' ' || _flag from course_outcomes_flag_backup;") == "DELETE statewide_template", first[:80])
    check("(8) the college's own rows stand", val("select count(*) from course_outcomes where college = 'Alpha College' and flags is null;") == "2")
    c.psql("delete from course_outcomes where college = 'Alpha College' and course_code = 'BIOL C1000' and flags is null;")
    got = run()[1]
    back = json.loads(image("course_outcomes") or "{}")
    check("(8) the own list goes: the next run puts the statewide row back, word for word", got == says(1, 0, 1) and back
          and {**json.loads(first), "id": 0, "loaded_at": 0} == {**back, "id": 0, "loaded_at": 0}, got)
    # However the code is spaced: "ARTHC 1100" is ARTH C1100, on a course with a statewide row and on one without.
    c.psql(listed("Zeta College", "ARTH C1100"))
    check("(8) a course named by a new program takes the state's list", run()[1] == says(1, 0, 1))
    c.psql(own("Zeta College", "ARTHC 1100", "objective", 44000000000, "The college's own, older and spaced another way.")
           + own("Eta College", "ARTHC 1100", "objective", 44000000000, "Another college's own.") + listed("Eta College", "ARTH C1100"))
    got = run()[1]
    check("(8) a list under \"ARTHC 1100\" is the college's own for ARTH C1100: the statewide row leaves, and none is added",
          got == says(0, 1) and not [x for x in added() if x[1] == "ARTH C1100"], (got, added()))
    # Not the college's own: a list that belongs to another course, and learning outcomes.
    c.psql(listed("Theta College", "SOCI C1000", "STAT C1000"))
    check("(8) two more courses take the state's lists", run()[1] == says(2, 0, 1))
    c.psql(own("Theta College", "SOCI C1000", "objective", 53000000000, "Another course's list.", ["control_number_conflict"])
           + own("Theta College", "STAT C1000", "slo", 53000000000, "A learning outcome.") + own("Iota College", "STAT C1000", "objective", 53000000000,
           "The list of another course.", ["printed_code_differs", "control_number_conflict"]) + listed("Iota College", "STAT C1000"))
    got = run()[1]
    check("(8) a list that belongs to another course, or learning outcomes alone, move no statewide row, and a course with only such a list takes one",
          got == says(1, 0, 1) and [x for x in added() if x[0] in ("Theta College", "Iota College")]
          == [["Iota College", "STAT C1000"], ["Theta College", "SOCI C1000"], ["Theta College", "STAT C1000"]], (got, added()))
    # The limit for rows that leave.
    kept = val("select count(*) from course_outcomes;")
    c.psql("insert into course_outcomes (college, course_code, outcomes, shape, fingerprint, source_url, source_kind, source_system, read_run, kind, flags) "
           "select 'College ' || n, 'PSYC C1000', '[\"x\"]', 'list', md5('x'), 'https://x.edu/' || s, 'other', s, 1, 'objective', "
           "case when s = 'ccn_template' then array['statewide_template'] end from generate_series(1, 401) n, unnest(array['ccn_template', 'own']) s;")
    before, had = rows(), copies()
    ok, _, err = run()
    check("(8) a run that would take away more than 400 raises, and changes nothing", not ok and "401 rows to remove, more than the 400" in err
          and rows() == before and copies() == had, err)
    c.psql("delete from course_outcomes where college = 'College 401';")
    check("(8) 400 may leave in one run", run()[1] == says(0, 400) and int(copies()) == int(had) + 400)
    c.psql("delete from course_outcomes where college like 'College %';")
    check("(8) and no other row left", val("select count(*) from course_outcomes;") == kept)
    c.psql(own("Alpha College", "BIOL C1000", "objective", 53000000000, "The college's newer objective.")
           + "delete from course_outcomes where college in ('Zeta College', 'Eta College', 'Theta College', 'Iota College') or course_code = 'HIST C1001';"
           "delete from coci_program_courses where college in ('Zeta College', 'Eta College', 'Theta College', 'Iota College') or course_code = 'HIST C1001';")


def removal(c, runner):
    """(9) The migration, over the receipt's own rows with the college's list beside each, and six rows it must leave alone."""
    c.db = "statewide_give_way_proof_%d" % os.getpid()
    if not c.createdb():
        check("(9) a second database", False)
        return
    val = lambda q: c.psql(q)[1]
    run = lambda sql: c.psql(runner.wrap(sql, *runner.declarations(sql)[:2], "20270101%06d" % run.n))
    ours, rows, n = {(h, k) for h, ks in RECEIPT["the_page_showed_the_statewide_list"]["courses"].items() for k in ks}, [], 900000
    for college, codes in RECEIPT["removed"].items():
        for code, i in codes.items():
            state = {**RECEIPT["images"][code], "id": i, "college": college, "course_code": code, "loaded_at": RECEIPT["loaded_at"]}
            subject, number = code.split(" C")
            printed = "%sC %s" % (subject, number) if (college, code) in ours else code if i % 2 else code.replace(" ", "")
            n += 1
            rows += [state, {**state, "id": n, "course_code": printed, "outcomes": ["The college's own."], "fingerprint": "%032x" % n, "read_run": 53000000000,
                             "source_url": "https://college.edu/%d" % n, "source_kind": "course_outline", "source_system": "elumen", "flags": None}]
    some, alone = rows[0], dict(course_code="SOCI C1000", college="Alpha College")
    rows += [{**some, **alone, "id": 1}, {**some, **alone, "id": 2, "college": "Beta College"},
             {**rows[1], **alone, "id": 3, "college": "Beta College", "flags": ["control_number_conflict"]},
             {**some, **alone, "id": 4, "college": "Gamma College"}, {**rows[1], **alone, "id": 5, "college": "Gamma College"},
             {**rows[1], **alone, "id": 6, "college": "Delta College", "outcomes": some["outcomes"], "fingerprint": some["fingerprint"]}]
    ok, _, err = c.psql(STUBS + BACKUP + FORWARD + "insert into course_outcomes overriding system value select * from jsonb_populate_recordset("
                        "null::course_outcomes, %s::jsonb); create table before as select * from course_outcomes;" % lit(rows))
    check("(9) the receipt's rows stand beside the college's own", ok and val("select count(*) from before;") == str(2 * 220 + 6), err)
    unlike = lambda: [int(val("select count(*) from (select * from %s except select * from %s) x;" % pair)) for pair in
                      (("before", "course_outcomes"), ("course_outcomes", "before"))]
    first_text = val("select md5(pg_get_functiondef('add_statewide_objectives(integer)'::regprocedure));")
    text = lambda: val("select md5(pg_get_functiondef('add_statewide_objectives(integer)'::regprocedure));") == first_text
    gone = "{%s}" % ",".join(str(i) for codes in RECEIPT["removed"].values() for i in codes.values())
    run.n = 1
    ok, out, err = run(LEAVE)
    check("(9) the file applies through the runner's safety nets, and declares its 220 rows", ok and not runner.declarations(LEAVE)[2]
          and runner.declarations(LEAVE)[0] == {("public", "course_outcomes"): 220}, err)
    check("(9) the 220 rows leave, by their ids, and no other row changes", unlike() == [220, 0] and not text()
          and val("select count(*) from course_outcomes where id = any('%s'::bigint[]);" % gone) == "0", unlike())
    check("(9) the runner keeps a copy of each, every column", val("select count(*) from (select %s from course_outcomes_backup_m20270101000001 intersect "
                                                                   "select %s from before) x;" % (S.COLUMNS, S.COLUMNS)) == "220")
    want = RECEIPT["done_when"]["expect"]
    got = json.loads(val(RECEIPT["done_when"]["sql"] + ";") or "{}")
    check("(9) the receipt's own question is answered as it says, but for the invented rows", got == {**want, "statewide": 3, "beside_own": 1}, got)
    run.n = 2
    ok, _, err = run(LEAVE)
    check("(9) a second run is refused, and changes nothing", not ok and "0 of 220 statewide rows" in err and unlike() == [220, 0], err)
    run.n = 3
    ok, _, err = run(COME_BACK)
    check("(9) the undo brings back every row as it was, and the function's first text", ok and unlike() == [0, 0] and text(), (err, unlike()))
    run.n = 4
    ok, _, err = run(COME_BACK)
    check("(9) a second undo is refused", not ok and "220 of the 220 rows are back already" in err and unlike() == [0, 0], err)
    run.n = 5
    ok, _, err = run(LEAVE)
    run.n = 6
    again, _, why = run(COME_BACK)
    check("(9) both run once more, and every row is back as it was", ok and again and unlike() == [0, 0], err or why)
    for why, change in (("one own list is gone", "delete from course_outcomes where id = 900001;"),
                        ("one own list turns out to be another course's", "update course_outcomes set flags = array['control_number_conflict'] where id = 900001;"),
                        ("one row is no longer a statewide one", "update course_outcomes set flags = null where id = %d;" % rows[0]["id"]),
                        ("one id stands for another course", "update course_outcomes set course_code = 'ARTH C1299' where id = %d;" % rows[0]["id"])):
        c.psql(change)
        run.n += 1
        had = unlike()
        ok, _, err = run(LEAVE)
        check("(9) where %s, nothing leaves and the function keeps its text" % why, not ok and "219 of 220 statewide rows" in err and unlike() == had and text(), err)
        c.psql("delete from course_outcomes; insert into course_outcomes overriding system value select * from before;")
    run.n += 1
    ok, _, err = run(LEAVE)
    got = val("select add_statewide_objectives();")
    check("(9) a row that came to stand beside an own list later leaves at the function's next run", ok and got == '{"added": 0, "removed": 1, "colleges": 0}'
          and val("select string_agg(id::text, ' ' order by id) from course_outcomes where id < 10;") == "1 2 3 5 6", (err, got))


def title_dashes(c, runner):
    """(10) The migration of the three titles, over the receipt's own rows, a statewide row with another title and a college's own misread one."""
    c.db = "statewide_titles_proof_%d" % os.getpid()
    if not c.createdb():
        check("(10) a third database", False)
        return
    val = lambda q: c.psql(q)[1]
    n, rows = len(TITLES["rows"]), []

    def run(sql):
        run.n += 1
        return c.psql(runner.wrap(sql, *runner.declarations(sql)[:2], "20270102%06d" % run.n))
    run.n = 0
    for r in TITLES["rows"] + [{"id": 900001, "college": "Alpha College", "course_code": "BIOL C1000", "title_before": TEXT["BIOL C1000"]["title"]}]:
        x = TEXT[r["course_code"]]
        rows.append({"id": r["id"], "college": r["college"], "course_code": r["course_code"], "course_title": r["title_before"], "lead": x["objectives_lead"],
                     "outcomes": x["objectives"], "shape": "list", "fingerprint": S.fingerprint(x["objectives"]), "source_url": x["template"]["url"],
                     "source_kind": "other", "source_system": "ccn_template", "read_run": 20261231, "loaded_at": TITLES["rows"][0]["loaded_at"],
                     "kind": "objective", "confidence": 90, "flags": ["statewide_template"]})
    rows.append({**rows[0], "id": 900002, "college": "Beta College", "source_system": "elumen", "flags": None, "read_run": 53000000000, "source_url": "https://college.edu/2"})
    before = S.function(REFERENCE, S.as_filed)
    ok, _, err = c.psql(STUBS + BACKUP + before + "insert into course_outcomes overriding system value select * from jsonb_populate_recordset("
                        "null::course_outcomes, %s::jsonb); create table before as select * from course_outcomes;" % lit(rows))
    check("(10) the receipt's rows stand under the title they had", ok and val("select count(*) from before;") == str(n + 2), err)
    unlike = lambda: [int(val("select count(*) from (select * from %s except select * from %s) x;" % pair)) for pair in
                      (("before", "course_outcomes"), ("course_outcomes", "before"))]
    other = lambda: val("select count(*) from (select to_jsonb(b) - 'course_title' from before b except select to_jsonb(o) - 'course_title' from course_outcomes o) x;")
    stands = lambda: val("select md5(prosrc) from pg_proc where proname = 'add_statewide_objectives';")
    then, now = (TITLES["function"]["md5_of_prosrc_" + w] for w in ("before", "after"))
    check("(10) the function stands as the receipt says before the change", stands() == then, stands())
    ok, _, err = run(TITLED)
    check("(10) the file applies through the runner's safety nets, and declares its rows", ok and not runner.declarations(TITLED)[2]
          and runner.declarations(TITLED)[0] == {("public", "course_outcomes"): n} and stands() == now, err)
    got = json.loads(val("select json_agg(json_build_array(id, course_title) order by id) from course_outcomes;") or "[]")
    check("(10) each of them takes the title the state prints, and nothing else of it changes", unlike() == [n, n] and other() == "0"
          and [x for x in got if x[0] < 900000] == sorted([r["id"], r["title_after"]] for r in TITLES["rows"]), got)
    check("(10) a college's own row keeps its title, misread or not", [x[1] for x in got if x[0] == 900002] == [rows[0]["course_title"]], got)
    check("(10) the receipt's own question is answered as it says", json.loads(val(TITLES["done_when"]["sql"] + ";") or "{}") == TITLES["done_when"]["expect"])
    c.psql(listed("Gamma College", "MATH C2211E", "BIOL C1000H"))
    got = val("select add_statewide_objectives();")
    check("(10) a row the function adds from now on has its dash", got == '{"added": 2, "removed": 0, "colleges": 1}' and val(
        "select string_agg(course_title, ' | ' order by course_code) from course_outcomes where college = 'Gamma College';")
        == "Introduction to Biology with Lab – Honors | Calculus I: Late Transcendentals – Embedded Support", got)
    c.psql("delete from course_outcomes where college = 'Gamma College';")
    ok, _, err = run(TITLED)
    check("(10) a second run is refused, and changes nothing", not ok and "is not the function of 2027-01-01_s881_statewide_objectives_give_way.sql" in err
          and unlike() == [n, n] and stands() == now, err)
    ok, _, err = run(UNTITLED)
    check("(10) the undo gives each row the title it had, and the function its text", ok and unlike() == [0, 0] and stands() == then, (err, unlike()))
    ok, _, err = run(UNTITLED)
    check("(10) a second undo is refused", not ok and "is not the function of 2027-01-01_s881_statewide_title_dashes.sql" in err and unlike() == [0, 0], err)
    some = "where id = %d;" % rows[0]["id"]
    short = "%d of %d rows carry the title on file, and 0 others" % (n - 1, n)
    for why, change, says in (
            ("one row took another title meanwhile", "update course_outcomes set course_title = 'Biology' " + some, short),
            ("one id stands for another course", "update course_outcomes set course_code = 'ARTH C1299' " + some, short),
            ("one row gave way to the college's own list", "delete from course_outcomes " + some, short),
            ("the night added one more row under a misread title", "insert into course_outcomes overriding system value select (jsonb_populate_record(b, "
             "'{\"id\": 900003, \"college\": \"Delta College\"}')).* from before b " + some, "%d of %d rows carry the title on file, and 1 others" % (n, n)),
            ("the function is an older one", made(FORWARD) + "from public;", "is not the function of 2027-01-01_s881_statewide_objectives_give_way.sql")):
        ok, _, err = c.psql(change)
        was, text = unlike(), stands()
        done, _, said = run(TITLED)
        check("(10) where %s, no title changes and the function keeps its text" % why, ok and not done and says in said and unlike() == was and stands() == text,
              err or said)
        c.psql("delete from course_outcomes; insert into course_outcomes overriding system value select * from before;" + before)


def main():
    then, now = made(LEAVE).splitlines(), made(TITLED).splitlines()
    changed = [(a, b) for a, b in zip(then, now) if a != b]
    said = lambda t: '"title": %s,' % json.dumps(t, ensure_ascii=False)
    check("(10) no title in the function is misread, and the titles of the receipt's three are all that differs from the text before",
          all(S._repair.fix_moji(x["title"]) == x["title"] for x in TEXT.values()) and not re.search("[âÃÂ]", "".join(x["title"] for x in TEXT.values()))
          and len(now) == len(then) and len(changed) == len(TITLES["titles"]) == 3 and made(UNTITLED) == made(LEAVE)
          and [b.replace(said(x["title_after"]), said(x["title_before"])) for (_, b), x in zip(changed, TITLES["titles"])] == [a for a, _ in changed], changed[:1])
    check("(10) the migration of the titles and its undo are what the builder writes from the reference and their receipt",
          (S.dashes(REFERENCE, TITLES), S.dashes_undo(REFERENCE, TITLES)) == (TITLED, UNTITLED))
    check("the committed migration and its undo are what the builder writes from the reference and the receipt",
          (S.migration(REFERENCE, RECEIPT), S.undo(RECEIPT)) == (LEAVE, COME_BACK))
    check("the undo gives the function the text of the migration that made it", COME_BACK.endswith(FORWARD[FORWARD.index("create or replace function"):]))
    minute, hour = map(int, re.search(r"'statewide-objectives-nightly', '(\d+) (\d+) \* \* \*'", SCHEDULE).groups())
    lists = open(os.path.join(ROOT, "kb/migrations/2026-12-30_s881_outcome_statements_schedule.sql"), encoding="utf-8").read()
    after = int(re.search(r"'outcome-statements-nightly', '(\d+) 3 \* \* \*'", lists).group(1))
    check("(7) the nightly run stands before the unique lists' and clear of the other jobs and of minutes 08 to 20",
          hour == 3 and 20 < minute < after and minute not in (17, 27), (hour, minute, after))
    check("(7) a statewide row counts for no college's own collection", not LO.counts_toward_loaded(["statewide_template"]) and LO.counts_toward_loaded([]))
    against_postgres()
    bad = [r for r in results if not r[1]]
    for name, ok, why in results:
        print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  [" + why[:500] + "]"))
    print("%d/%d passed" % (len(results) - len(bad), len(results)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
