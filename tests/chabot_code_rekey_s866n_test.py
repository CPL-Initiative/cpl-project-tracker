#!/usr/bin/env python3
"""Guards for Chabot College's course-code move (S866n, 2026-12-23):
kb/migrations/2026-12-23_s866n_chabot_lettered_number_code_rekey.sql.

The college numbers its athletics, dance and physical education activity courses with letters first (PEAC AQA1), and
the outline index read the letters as the subject, so the filed reads and the live rows say AQA 1. The failure modes
pinned: the SQL, its rollback and the plan disagreeing on an id, a code, a kind or the row count; a planned cut code
the loaded read does not hold with that fingerprint; a full code the college's loaded records do not print, or a cut
code two of them read as; a load that posts the cut code again beside the moved rows (De Anza's load 50891171230
did, 1,705 rows); a row that gains a confidence the live rows never had; and a new-only reread that asks again for
the 34 courses. No network. Pure-stdlib python.
"""
import collections
import glob
import importlib.util
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAME = "2026-12-23_s866n_chabot_lettered_number_code_rekey"
RUN = 44472580748
fwd = open(os.path.join(ROOT, "kb", "migrations", NAME + ".sql"), encoding="utf-8").read()
back = open(os.path.join(ROOT, "kb", "migrations", NAME + "_rollback.sql"), encoding="utf-8").read()
folder = os.path.join(ROOT, "kb", "course_outcomes", "chabot")
plan = json.load(open(os.path.join(folder, "code_rekey_plan_s866n.json"), encoding="utf-8"))
P = plan["plan"]
paths = sorted(glob.glob(os.path.join(folder, "read_*_p*of*.json")))
filed = [(str(d["run"]), r) for d in (json.load(open(p, encoding="utf-8")) for p in paths) for r in d["rows"]]
results = []


def check(name, ok, why=""):
    results.append((name, bool(ok), why))


def mod(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


# The plan's rows as the files must list them: the objective row, then the SLO row, of each course.
rows = [x for p in P for x in ((p["objective_id"], p["old_code"], p["new_code"], "objective", p["objective_fingerprint"]),
                               (p["slo_id"], p["old_code"], p["new_code"], "slo", p["slo_fingerprint"]))]
f_vals = re.findall(r"^  \((\d+)(?:::bigint)?, '([^']*)', '([^']*)', '(slo|objective)', '([0-9a-f]{32})'\),?$", fwd, re.M)
b_vals = re.findall(r"^  \((\d+)(?:::bigint)?, '([^']*)', '([^']*)'\),?$", back, re.M)
OLD, NEW = {p["old_code"] for p in P}, {p["new_code"] for p in P}

check("the plan counts its own codes and rows", plan["codes"] == len(P) == 34 and plan["rows"] == len(rows) == 68
      and all(p["read_run"] == RUN for p in P), (plan["codes"], plan["rows"], len(P)))
check("both files declare the plan's row count and no other table",
      re.findall(r"^-- declared-rows: (.*)$", fwd, re.M) == ["public.course_outcomes 68"]
      and re.findall(r"^-- declared-rows: (.*)$", back, re.M) == ["public.course_outcomes 68"])
check("the forward file lists the plan row for row: id, cut code, full code, kind, fingerprint",
      [(int(a), b, c, d, e) for a, b, c, d, e in f_vals] == rows, len(f_vals))
check("the rollback lists the same ids with the pair reversed",
      [(int(a), b, c) for a, b, c in b_vals] == [(r[0], r[2], r[1]) for r in rows], len(b_vals))
check("the guard names the count three times, the college, the read run and the free full codes",
      fwd.count("= 68") >= 3 and "'Chabot College'" in fwd and "o.read_run = %d" % RUN in fwd and "= 0 as ok" in fwd)
check("each id is planned once, and each cut code and full code for one course",
      len({r[0] for r in rows}) == 68 and len(OLD) == len(NEW) == 34 and not (OLD & NEW))
check("a full code is its cut code closed up behind the subject: AQA 1 under PEAC reads PEAC AQA1",
      all(re.fullmatch(r"(ATHL|DANC|PEAC) [A-Z]{2,3}\d{1,2}", p["new_code"])
          and p["new_code"].split(" ", 1)[1] == p["old_code"].replace(" ", "") for p in P))

# The filed reads: the loaded read holds every planned cut code with SLOs and objectives under the planned
# fingerprints and course id, and no other filed row reads as one of the college's lettered numbers.
held = {r["code"]: (r["fingerprint"], r["objectives_fingerprint"], r["course_id"])
        for run, r in filed if run == str(RUN) and r.get("code") in OLD and r.get("outcomes") and r.get("objectives")}
check("the loaded read holds SLOs and objectives for each planned cut code, under the planned fingerprints",
      held == {p["old_code"]: (p["slo_fingerprint"], p["objective_fingerprint"], p["course_id"]) for p in P},
      sorted(set(held) ^ OLD))
check("no filed row already carries a planned full code", not ({r.get("code") for _, r in filed} & NEW))

# The college's own records: the full code is the one code they print that the index read as the cut code.
index = mod("course_outline_index", "kb/_course_outline_index.py")
recs = collections.defaultdict(set)
for raw in index._record_raw_codes("chabot"):
    up = " ".join(raw.upper().split())
    if re.fullmatch(r"[A-Z]{2,7} [A-Z]{2,4}\d{1,3}", up):
        recs[index.norm_code(up)].add(up)
check("the loaded records print each planned full code, no cut code under two subjects, and no lettered number "
      "the plan leaves out",
      dict(recs) == {p["old_code"]: {p["new_code"]} for p in P}, sorted(set(recs) ^ OLD))

code = lambda sql: "\n".join(ln for ln in sql.splitlines() if not ln.lstrip().startswith("--"))
check("the files update one column and write nothing else",
      not re.search(r"\b(insert\s+into|delete\s+from|truncate|drop\s+table)\b", code(fwd) + code(back), re.I)
      and re.findall(r"\bset\s+(\w+) = \S+$", code(fwd), re.I | re.M) == ["course_code"]
      and re.findall(r"\bset\s+(\w+) = \S+$", code(back), re.I | re.M) == ["course_code"])

flat = lambda sql: re.sub(r"\s+", " ", code(sql))
check("GUARD: the update runs only under the guard, on the planned ids, and the guard reads the kind, the "
      "fingerprint, every row under a planned cut code and every row at a planned full code",
      "from target t, guard g where g.ok and o.id = t.id" in flat(fwd)
      and "join plan p on p.id = o.id" in flat(fwd) and "o.fingerprint = p.fingerprint" in flat(fwd)
      and "o.course_code = p.old_code" in flat(fwd) and "o.kind = p.kind" in flat(fwd)
      and "o.course_code in (select old_code from plan)" in flat(fwd)
      and "join plan p on p.new_code = o.course_code" in flat(fwd)
      and "(select count(*) from target) = 68 and (select n from cut) = 68 and (select n from taken) = 0 as ok" in flat(fwd))
check("GUARD: every clause reads this college, the target reads the source system, a refusal raises, and each file "
      "sets the code the right way",
      flat(fwd).count("o.college = 'Chabot College'") == 3 and "o.source_system = 'curriqunet'" in flat(fwd)
      and "::int::text::jsonb" in flat(fwd) and "set course_code = t.new_code" in flat(fwd)
      and "select o.id, p.new_code from public.course_outcomes o join plan p on p.id = o.id" in flat(fwd)
      and "set course_code = p.old_code" in flat(back) and "with plan(id, new_code, old_code) as" in flat(back))
check("GUARD: the rollback touches a listed id that still carries its full code, at this college",
      "where o.id = p.id and o.college = 'Chabot College' and o.course_code = p.new_code" in flat(back))

# The loader posts the plan's codes, and a code-only plan adds no confidence.
load = mod("load", "kb/_course_outcomes_load.py")
got, _ = load.rows_from(load.read_files("chabot"), "chabot")
codes = {r["course_code"] for r in got}
mine = [r for r in got if r["course_code"] in NEW]
check("GUARD: the loader posts no cut code the live rows moved off", not (codes & OLD))
check("the loader posts each moved row once, under the live row's read run, kind and fingerprint",
      sorted((r["course_code"], int(r["read_run"]), r["kind"], r["fingerprint"]) for r in mine)
      == sorted((r[2], RUN, r[3], r[4]) for r in rows), len(mine))
check("a code-only plan gives no row a confidence or a flag (the live rows hold none)",
      all("confidence" not in r and "flags" not in r for r in mine))
before, _ = load.rows_from(load.read_files("chabot"), "")
check("the plan changes the code of the 68 rows and nothing else the load posts",
      len(before) == len(got) and sum(a != b for a, b in zip(before, got)) == 68
      and all(a == b or dict(a, course_code=b["course_code"]) == b for a, b in zip(before, got)), len(got))

# FT 1 is two courses: football (outline 7150) moves, Fire Technology's own FT 1 (outline 8924) stays.
shared = collections.Counter(index.norm_code(raw) for raw in index._record_raw_codes("chabot")
                             if re.fullmatch(r"\s*[A-Z]{2,4}[ \-]?\d{1,3}[A-Z]?\s*", raw.upper()))
check("the records print one planned cut code bare, FT 1, and its entry alone names the outline it moves for",
      {c for c in OLD if shared.get(c)} == {"FT 1"}
      and {p["old_code"]: p["only_course_id"] for p in P if "only_course_id" in p} == {"FT 1": 7150}
      and [p["course_id"] for p in P if p["old_code"] == "FT 1"] == [7150], sorted(c for c in OLD if shared.get(c)))
moves = load.code_moves("chabot")
check("GUARD: the loader moves football's FT 1 and leaves a read of outline 8924 at FT 1",
      load.moved({"code": "FT 1", "course_id": 7150}, moves)["code"] == "ATHL FT1"
      and load.moved({"code": "FT 1", "course_id": 8924}, moves)["code"] == "FT 1"
      and load.moved({"code": "AQA 1", "course_id": 99999}, moves)["code"] == "PEAC AQA1")

# The reader's new-only count: a course whose live rows a plan moved is held under both codes.
reader = mod("reader", "kb/_course_outcomes_read.py")
have = reader.filed_with_outcomes(folder)
check("GUARD: a new-only reread holds the 34 courses under the full code (an index that keeps the lettered number "
      "asks by it) and under the cut code (the filed index asks by that)",
      all((p["new_code"], str(p["course_id"]), "") in have and (p["old_code"], str(p["course_id"]), "") in have
          for p in P), [p["new_code"] for p in P if (p["new_code"], str(p["course_id"]), "") not in have][:5])
old_index = json.load(open(os.path.join(ROOT, "kb", "course_outline_index", "index_44253437890.json"), encoding="utf-8"))
asked = {c["code"] for c in reader.new_only(reader.wanted_courses(old_index, ["chabot"]), have)[0]}
check("GUARD: on the filed index the reread asks for none of the 34 cut codes", not (asked & OLD), sorted(asked & OLD))
check("GUARD: Fire Technology's FT 1 (outline 8924) is not held by football's read: a reread asks for it when "
      "the index offers it", ("FT 1", "8924", "") not in have and ("ATHL FT1", "8924", "") not in have
      and reader.filed_code_move_only(folder) == {"FT 1": "7150"}
      and reader.filed_code_move_only(os.path.join(ROOT, "kb", "course_outcomes", "ccsf")) == {})
fresh = dict(old_index, index=dict(old_index["index"]))
for p in P:
    fresh["index"][p["new_code"]] = fresh["index"].pop(p["old_code"])
have_new = {k for k in have if k[0] in NEW}
check("an index that keys the lettered number whole lists the 34 courses, each held already",
      all(any((p["new_code"], str(e["course_id"]), "") in have_new for e in fresh["index"][p["new_code"]]) for p in P))

fail = 0
for n, ok, why in results:
    print(("PASS " if ok else "FAIL ") + n + ("" if ok else "\n     " + str(why)[:400]))
    fail += not ok
print("%d/%d checks passed" % (len(results) - fail, len(results)))
sys.exit(1 if fail else 0)
