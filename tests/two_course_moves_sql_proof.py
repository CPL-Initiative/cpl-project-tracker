#!/usr/bin/env python3
"""The approved moves off the cards that hold two different courses, run in a throwaway Postgres (S880; kb/_two_course_moves.py).

Each committed file runs inside the migration runner's own nets (scripts/supabase_migrate.py, wrap()), so its declared rows are proven
with it. The table starts as the plan read it, with other people's and other passes' rows beside it.
(1) every row lands as planned, nothing beside them moves, each before-row is in the runner's backup, and done_when reads as expected;
(2) a second run is refused; (3) the rollback puts every row back, who saved it and when included; (4) a row a person saved after the
apply stays theirs through the rollback; (5) each guard refuses its own case, names the row and no person, and leaves the table alone;
(6) with the guard cut out, the exact count alone still rolls the file back; (7) the live read returns what changed since the sync, with
no address in it, and a plan made with it keeps those courses.

Every person here is invented. It needs Postgres binaries (see tests/library_publishing_sql_proof.py). With none it prints SKIP and exits 0.
Run: python3 tests/two_course_moves_sql_proof.py
"""
import importlib.util
import json
import os
import re
import sys
import tempfile
from collections import Counter

sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _two_course_moves as M  # noqa: E402


def load(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


Cluster = load("libproof", "tests/library_publishing_sql_proof.py").Cluster
R = load("supabase_migrate", "scripts/supabase_migrate.py")
SCHEMA = load("guarded", "tests/kb_curation_guarded_sql_proof.py").SCHEMA
WHO, results = "ana@example.org", []


def check(name, cond, why=""):
    results.append((name, bool(cond), str(why)))


def proof(c, day, turn):
    f = M.names(day)
    sql, back, plan, receipt = M.read(f["sql"]), M.read(f["rollback"]), json.loads(M.read(f["plan"])), json.loads(M.read(f["receipt"]))
    rows, lit = plan["rows"], M.lit
    was = [r for r in rows if r["before"]]
    course = next(x for x in plan["courses"] if x["row"] == "CN:" + x["control_number"])          # one that leaves by itself
    direct = [x for x in plan["courses"] if x["row"] == x["record"] and x["home"] != x["row"]]   # each brought by an earlier card
    carried = direct[0]
    second = next(x for x in direct if x["row"] != carried["row"])
    kept = next(r for r in was if r["course_id"] == second["row"])                               # a row that will change
    beside = [("ZZZZ M1001", "merge_into", kept["before"]["value"], "automerge-v1@bot"), ("ZZZZ M1002", "unified_title", "A Title", WHO),
              (course["home"], "discipline", "A Subject", WHO), ("CN:" + course["control_number"], "mid_member_confirm", course["home"], WHO),
              ("CN:" + carried["control_number"], "discipline", "A Subject", WHO), ("UC:9", "merge_dismissed", "ZZZZ M1001|ZZZZ M1002", WHO)]
    start = ("truncate public.kb_curation;\ninsert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values\n%s;\n" % ",\n".join(
        "(%s)" % ", ".join(map(lit, x)) for x in [(r["course_id"], r["field"], r["before"]["value"], r["before"]["saved_by"], r["before"]["saved_at"]) for r in was]
        + [b + ("2026-12-01T00:00:00+00:00",) for b in beside]))

    def one(q):
        ok, out, err = c.psql(q)
        assert ok, err
        return out

    def table():
        return one("select md5(jsonb_agg(to_jsonb(k) order by course_id, field)::text) from public.kb_curation k;")

    def run(text):
        turn[0] += 1
        declared, rewrites, why = R.declarations(text)
        return (False, "", why) if why else c.psql(R.wrap(text, declared, rewrites, "2026122812%04d" % turn[0]))

    def fresh(change=""):
        one(start + change)
        return table()

    # (1) to (4)
    base = fresh()
    others = "select md5(jsonb_agg(to_jsonb(k) order by course_id, field)::text) from public.kb_curation k where (course_id, field) not in (%s);" % ", ".join(
        "(%s, %s)" % (lit(r["course_id"]), lit(r["field"])) for r in rows)
    aside = one(others)
    ok, _, err = run(sql)
    check("%s: the file runs inside the runner's nets, %d rows" % (day, len(rows)), ok, err[-400:])
    now = {(a, b): (v, w) for a, b, v, w in json.loads(one("select jsonb_agg(jsonb_build_array(course_id, field, value, reviewer_email)) from public.kb_curation;"))}
    check("%s: every row reads as planned, under the pass's own name" % day,
          all(now.get((r["course_id"], r["field"])) == ((r["after"], M.COHORT) if r["after"] else None) for r in rows))
    check("%s: no other row moves, a person's saves on the same courses and homes included" % day, one(others) == aside)
    check("%s: every row changed or removed is in the runner's backup, as it was" % day,
          one("select count(*) from %s b;" % R._q(*R.backup_name("public", "kb_curation", "2026122812%04d" % turn[0]))) == str(len(was)))
    check("%s: done_when reads what the receipt expects" % day, json.loads(one(receipt["done_when"]["sql"] + ";")) == receipt["done_when"]["expect"])
    landed = table()
    ok, _, err = run(sql)
    check("%s: a second run is refused, and changes nothing" % day, not ok and "refused by the guard" in err and table() == landed, err[-200:])
    ok, _, err = run(back)
    check("%s: the rollback puts every row back, who saved it and when included" % day, ok and table() == base, err[-400:])
    fresh()
    run(sql)
    one("update public.kb_curation set value = 'ZZZZ M1003', reviewer_email = %s where course_id = %s and field = 'merge_into';" % (lit(WHO), lit(kept["course_id"])))
    ok, _, err = run(back)
    check("%s: the rollback's count stops it when a person has saved a row since" % day, not ok, "it ran")
    ok, _, err = run(back.replace("kb_curation %d\n" % len(rows), "kb_curation %d\n" % (len(rows) - 1)))
    check("%s: with the count read live, it undoes the rest and leaves the person's row" % day,
          ok and one("select value || reviewer_email from public.kb_curation where course_id = %s and field = 'merge_into';" % lit(kept["course_id"])) == "ZZZZ M1003" + WHO
          and one("select count(*) from public.kb_curation where reviewer_email = %s;" % lit(M.COHORT)) == "0", err[-300:])

    # (5) each on the table as the plan read it
    key, cn, home = kept["course_id"], "CN:" + course["control_number"], course["home"]
    at = "where course_id = %s and field = 'merge_into'" % lit(key)
    add = "insert into public.kb_curation (course_id, field, value, reviewer_email) values (%s);"
    for name, change, words in (
            ("a row reads another card", "update public.kb_curation set value = 'ZZZZ M1001' %s;" % at, "not as it was read: " + key),
            ("a person saved a row again", "update public.kb_curation set reviewer_email = %s %s;" % (lit(WHO), at), "not as it was read: " + key),
            ("a row was saved again by a pass", "update public.kb_curation set reviewed_at = now() %s;" % at, "not as it was read: " + key),
            ("a person checked a row", "update public.kb_curation set validated_at = now(), validated_by = %s %s;" % (lit(WHO), at), "not as it was read: " + key),
            ("a row is gone", "delete from public.kb_curation %s;" % at, "not as it was read: " + key),
            ("a person moved a course by itself", add % ", ".join(map(lit, (cn, "merge_into", "ZZZZ M1001", WHO))), "not as it was read: " + cn),
            ("a person moved a course an earlier card brings", add % ", ".join(map(lit, ("CN:" + carried["control_number"], "merge_into", "ZZZZ M1001", WHO))),
             "placed since: CN:" + carried["control_number"]),
            ("a person said a course belongs where it is", add % ", ".join(map(lit, ("CN:" + carried["control_number"], "mid_member_confirm", carried["card"], WHO))),
             "placed since: CN:" + carried["control_number"]),
            ("a home was merged away", add % ", ".join(map(lit, (home, "merge_into", "ZZZZ M1001", WHO))), "a home was merged into another card since: " + home),
            ("a person keeps two of the cards apart", add % ", ".join(map(lit, ("UC:8", "merge_dismissed", "%s|%s" % (kept["after"], key), WHO))), "keeps two of these cards apart: UC:8")):
        before = fresh(change)
        ok, _, err = run(sql)
        check("%s: refused when %s, naming it and no person" % (day, name), not ok and words in err and WHO not in err and table() == before, err[-300:])

    # (6) the second net
    before = fresh("delete from public.kb_curation %s;" % at)
    ok, _, err = run(re.sub(r"do \$guard\$.*?end \$guard\$;\n", "", sql, flags=re.S))
    check("%s: with the guard cut out, the exact count alone rolls a missed row back" % day, not ok and "refused by the guard" not in err and table() == before, err[-300:])

    # (7) the live read. The person's word on the carried course names no card of the plan; other people's words on other courses are not asked for.
    into = Counter(r["before"]["value"] for r in was if r["field"] == "merge_into")
    lost = min((r for r in was if r["field"] == "merge_into" and r is not kept), key=lambda r: into[r["before"]["value"]])      # often a card's only one
    synced = plan["_read"][M.OVERLAY + " synced"]
    fresh("update public.kb_curation set reviewer_email = %s, reviewed_at = '2030-01-01' %s;" % (lit(WHO), at)
          + "delete from public.kb_curation where course_id = %s and field = 'merge_into';" % lit(lost["course_id"])
          + add % ", ".join(map(lit, ("CN:" + carried["control_number"], "mid_member_confirm", "ZZZZ M1009", WHO)))
          + add % ", ".join(map(lit, ("CN:ZZ1", "mid_member_confirm", carried["card"], WHO)))
          + add % ", ".join(map(lit, ("ZZZZ M1005", "unified_title", "Saved During the Sync", WHO)))
          + "update public.kb_curation set reviewed_at = %s::timestamptz - interval '30 minutes' where course_id = 'ZZZZ M1005';" % lit(synced))
    out = one(M.select(plan, synced))
    with tempfile.NamedTemporaryFile("w", suffix=".json", encoding="utf-8") as f:
        f.write(out)
        f.flush()
        live = M.answer(f.name, plan)          # it stops unless the answer names every card and course the plan asks about
    check("%s: the live read is one JSON value: what a person saved since or said of an approved course, and a merge into these cards that is not June's, with no address" % day,
          {(r[0], r[1], r[3]) for r in live["rows"]} == {(key, "merge_into", "person"), ("CN:" + carried["control_number"], "mid_member_confirm", "person"),
                                                         ("CN:" + course["control_number"], "mid_member_confirm", "person"), ("ZZZZ M1001", "merge_into", "automerge-v1@bot"),
                                                         ("ZZZZ M1005", "unified_title", "person")}
          and "@example" not in out, out[-900:])
    saved = {r["course_id"]: {r["field"]: r["before"]["value"]} for r in was}
    check("%s: it counts the merges into each card, and the one that is gone shows by its card" % day,
          M.unexplained(live, M.Cards({}, {}, M.lay(live, saved), {})) == {lost["before"]["value"]: -1}, live["merges_into"])
    # The plan made with it, on just these two courses: nothing here reads a file the daily build writes.
    two = [carried, second]
    cards = M.Cards({x["record"]: [{"control_number": x["control_number"]}] for x in two}, {},
                    M.lay(live, {x["row"]: {"merge_into": x["card"], "reviewed_by": "automerge-v1@bot"} for x in two}),
                    {i: "t" for x in two for i in (x["card"], x["home"])})
    p = M.plan({"numbers": [{"number": i, "card": x["card"], "home": {"kind": "existing card", "id": x["home"]}, "courses": [
        {k: x[k] for k in ("control_number", "college", "course", "title")}]} for i, x in enumerate(two)]},
        {"cards": cards, "official": {}, "shared": set(), "credit": {}})
    check("%s: a plan made with it leaves both courses where the person put them, and says so" % day,
          [x["reason"].split(" ")[:3] for x in p["left_out"]] == [["a", "person", "said"], ["a", "person", "saved"]] and not p["rows"], p)


def main():
    c = Cluster()
    if not c.start():
        print("SKIP - no Postgres binaries here (initdb, pg_ctl, psql); the proof runs where they are.")
        return 0
    turn = [0]
    try:
        ok, _, err = c.psql(SCHEMA)
        check("the table stands as the live one is shaped", ok, err)
        for day in M.days():
            proof(c, day, turn)
    finally:
        c.stop()
    bad = [r for r in results if not r[1]]
    for name, ok, why in results:
        print(("PASS " if ok else "FAIL ") + name + ("" if ok else ": " + why))
    print("%d of %d passed" % (len(results) - len(bad), len(results)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
