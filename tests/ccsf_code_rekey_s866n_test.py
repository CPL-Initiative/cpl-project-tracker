#!/usr/bin/env python3
"""Guards for City College of San Francisco's course-code move (S866n, 2026-12-23):
kb/migrations/2026-12-23_s866n_ccsf_two_part_subject_code_rekey.sql.

The outline index keyed the college's two-part subjects by their second word until #5341, so the filed reads and the
live rows say SC 106 where the college says F SC 106. The failure modes pinned: the SQL, its rollback and the plan
disagreeing on an id, a code or the row count; a planned cut code the filed reads do not hold with that fingerprint;
a full code the college's loaded records do not print, or a number both subjects print; a load that posts the cut
code again beside the moved rows (De Anza's load 50891171230 did, 1,705 rows); a row that gains a confidence the
live rows never had; and a new-only reread that asks again for the 30 courses. No network. Pure-stdlib python.
"""
import collections
import glob
import importlib.util
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAME = "2026-12-23_s866n_ccsf_two_part_subject_code_rekey"
fwd = open(os.path.join(ROOT, "kb", "migrations", NAME + ".sql"), encoding="utf-8").read()
back = open(os.path.join(ROOT, "kb", "migrations", NAME + "_rollback.sql"), encoding="utf-8").read()
folder = os.path.join(ROOT, "kb", "course_outcomes", "ccsf")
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


f_vals = re.findall(r"^  \((\d+)(?:::bigint)?, '([^']*)', '([^']*)', (\d+)(?:::bigint)?, '([0-9a-f]{32})'\),?$", fwd, re.M)
b_vals = re.findall(r"^  \((\d+)(?:::bigint)?, '([^']*)', '([^']*)'\),?$", back, re.M)

check("the plan counts its own codes and rows", plan["codes"] == len(P) == 30 and plan["rows"] == 30
      and all(p["slo"] and not p["objective"] for p in P), (plan["codes"], plan["rows"], len(P)))
check("both files declare the plan's row count and no other table",
      re.findall(r"^-- declared-rows: (.*)$", fwd, re.M) == ["public.course_outcomes 30"]
      and re.findall(r"^-- declared-rows: (.*)$", back, re.M) == ["public.course_outcomes 30"])
check("the forward file lists the plan row for row: id, cut code, full code, read run, fingerprint",
      [(int(a), b, c, int(d), e) for a, b, c, d, e in f_vals]
      == [(p["live_id"], p["old_code"], p["new_code"], p["read_run"], p["fingerprint"]) for p in P], len(f_vals))
check("the rollback lists the same ids with the pair reversed",
      [(int(a), b, c) for a, b, c in b_vals] == [(p["live_id"], p["new_code"], p["old_code"]) for p in P], len(b_vals))
check("the guard names the count three times, the college and the free full codes", fwd.count("= 30") >= 3
      and "'City College of San Francisco'" in fwd and "= 0 as ok" in fwd)
check("each id, cut code and full code is planned once",
      all(len({p[k] for p in P}) == 30 for k in ("live_id", "old_code", "new_code")))
check("a full code is its cut code behind one more word, F or P",
      all(re.fullmatch(r"[FP] " + re.escape(p["old_code"]), p["new_code"]) and p["old_code"].startswith("SC ") for p in P))

# The filed reads: every planned cut code is filed with SLOs under the planned run and fingerprint, and the plan
# leaves no filed SC row behind.
held = {}
for run, r in filed:
    if str(r.get("code", "")).startswith("SC ") and r.get("outcomes"):
        held.setdefault(r["code"], (int(run), r["fingerprint"], r["course_id"]))
check("the filed reads hold SLOs for exactly the planned cut codes, first under the planned run and fingerprint",
      held == {p["old_code"]: (p["read_run"], p["fingerprint"], p["course_id"]) for p in P},
      sorted(set(held) ^ {p["old_code"] for p in P}))
check("no filed row prints objectives under a planned code (the plan moves SLO rows only)",
      not any(r.get("objectives") for _, r in filed if r.get("code") in held))
check("no filed row already carries a planned full code", not ({r.get("code") for _, r in filed} & {p["new_code"] for p in P}))

# The college's own records: the full code is the one two-part code they print with that number.
index = mod("course_outline_index", "kb/_course_outline_index.py")
subjects = index.two_part_subjects(["city_of_san_francisco"])
recs = collections.defaultdict(set)
for raw in index._record_raw_codes("city_of_san_francisco"):
    code = index.norm_code(raw, subjects=subjects)
    if code and re.match(r"[FP] SC ", code):
        recs[code.split(" ", 1)[1]].add(code)
check("the loaded records print each planned full code, and no number under both F SC and P SC",
      {"F SC", "P SC"} <= set(subjects) and all(recs.get(p["old_code"]) == {p["new_code"]} for p in P)
      and len(recs) == 30, sorted(k for k, v in recs.items() if len(v) > 1))

code = lambda sql: "\n".join(ln for ln in sql.splitlines() if not ln.lstrip().startswith("--"))
check("the files update one column and write nothing else",
      not re.search(r"\b(insert\s+into|delete\s+from|truncate|drop\s+table)\b", code(fwd) + code(back), re.I)
      and re.findall(r"\bset\s+(\w+) = \S+$", code(fwd), re.I | re.M) == ["course_code"]
      and re.findall(r"\bset\s+(\w+) = \S+$", code(back), re.I | re.M) == ["course_code"])

flat = lambda sql: re.sub(r"\s+", " ", code(sql))
check("GUARD: the update runs only under the guard, on the planned ids, and the guard reads the fingerprint and "
      "every SC row",
      "from target t, guard g where g.ok and o.id = t.id" in flat(fwd)
      and "join plan p on p.id = o.id" in flat(fwd) and "o.fingerprint = p.fingerprint" in flat(fwd)
      and "o.course_code = p.old_code" in flat(fwd) and "o.read_run = p.read_run" in flat(fwd)
      and "o.course_code like 'SC %'" in flat(fwd) and "join plan p on p.new_code = o.course_code" in flat(fwd))
check("GUARD: the rollback touches a listed id that still carries its full code, at this college",
      "where o.id = p.id and o.college = 'City College of San Francisco' and o.course_code = p.new_code" in flat(back))

# The loader posts the plan's codes, and a code-only plan adds no confidence.
load = mod("load", "kb/_course_outcomes_load.py")
got, _ = load.rows_from(paths, "ccsf")
codes = {r["course_code"] for r in got}
mine = [r for r in got if r["course_code"] in {p["new_code"] for p in P}]
want = {p["new_code"]: p for p in P}
check("GUARD: the loader posts no cut code the live rows moved off",
      not (codes & {p["old_code"] for p in P}) and not any(c.startswith("SC ") for c in codes))
check("the loader posts each moved course once, under the live row's read run and fingerprint",
      sorted((r["course_code"], int(r["read_run"]), r["fingerprint"], r["kind"]) for r in mine)
      == sorted((p["new_code"], p["read_run"], p["fingerprint"], "slo") for p in P), len(mine))
check("a code-only plan gives no row a confidence or a flag (the live rows hold none)",
      all("confidence" not in r and "flags" not in r for r in mine))
check("a plan that names a confidence still carries it (De Anza, S781n)",
      load.moved({"code": "A 1"}, {"A 1": {"new_code": "B 1", "confidence": 70, "flags": ["x"]}})
      == {"code": "B 1", "confidence": 70, "flags": ["x"]}
      and load.moved({"code": "A 1", "confidence": 30}, {"A 1": {"new_code": "B 1"}}) == {"code": "B 1", "confidence": 30}
      and load.moved({"code": "C 1"}, {"A 1": {"new_code": "B 1"}}) == {"code": "C 1"})

# The reader's new-only count: a course whose live rows a plan moved is held under its full code.
reader = mod("reader", "kb/_course_outcomes_read.py")
have = reader.filed_with_outcomes(folder)
check("GUARD: a new-only reread holds the 30 courses under the full code (a fresh index asks by it) and under the "
      "cut code (the filed index asks by that)",
      all((p["new_code"], str(p["course_id"]), "") in have and (p["old_code"], str(p["course_id"]), "") in have
          for p in P), [p["new_code"] for p in P if (p["new_code"], str(p["course_id"]), "") not in have][:5])
# A fresh index, as #5341 builds it: the filed index's SC rows keyed under the full code, with the subjects' mark.
old_index = json.load(open(os.path.join(ROOT, "kb", "course_outline_index", "index_44696736058.json"), encoding="utf-8"))
fresh = dict(old_index, two_part_subjects=subjects, index=dict(old_index["index"]))
for p in P:
    fresh["index"][p["new_code"]] = fresh["index"].pop(p["old_code"])
asked = {c["code"] for c in reader.new_only(reader.wanted_courses(fresh, ["city_of_san_francisco"]), have)[0]}
wanted = {c["code"] for c in reader.wanted_courses(fresh, ["city_of_san_francisco"])}
check("GUARD: on an index that keys the subject whole, the reread wants the 30 full codes and asks for none of them",
      {p["new_code"] for p in P} <= wanted and not (asked & {p["new_code"] for p in P}), sorted(asked)[:8])
check("a folder with no plan moves nothing", reader.filed_code_moves(os.path.join(ROOT, "kb", "course_outcomes", "cccd")) == {})

fail = 0
for n, ok, why in results:
    print(("PASS " if ok else "FAIL ") + n + ("" if ok else "\n     " + str(why)[:400]))
    fail += not ok
print("%d/%d checks passed" % (len(results) - fail, len(results)))
sys.exit(1 if fail else 0)
