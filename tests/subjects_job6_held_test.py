#!/usr/bin/env python3
"""Subjects job 6, the three held codes (S771): kb/_file_subjects_job6_held.py and the migration it writes, ruled by Sam
at 2:56 PM PT on 2026-12-03 (relayed by COBIx).

WHAT THIS GUARDS (each a way the ruling would be lost, widened or misapplied):
  (1) the rows: exactly the job 6 CSV's flagged rows B1, B111 and B112, through the job 6 filer's checks, keyed
      SUBJ:glendale_community|AD ST|credit (COUN), SUBJ:los_angeles_trade_technical|DEISLTK|whole and |DIESEL|whole
      (DIES), each sourced to the ruling; a CSV that flags another row is refused;
  (2) the SQL: rebuilt from the CSV it matches the committed files byte for byte; an exact count of 3 the runner reads;
      INSERT only, ON CONFLICT DO NOTHING, under subjects-s771-held@bot alone; red when the ON CONFLICT goes, the count
      moves, or a row drops;
  (3) the rollback: deletes only the held cohort's rows on the three keys, never the job 6 cohort, with the same count;
      and the job 6 rollback cannot reach this cohort;
  (4) the moves: applied to the committed saves, the three rows route Glendale ADST's 13 credit courses to COUN and
      LATTC DIESLTK's 38 to DIES (the mint's for_course), and the receipt names those courses;
  (5) the job 6 filing is untouched, and kb/migrations/.apply names this file.
Run: python3 tests/subjects_job6_held_test.py
"""
import copy
import json
import os
import re
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "kb"))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import _file_subjects_job6_held as H  # noqa: E402
import _file_subjects_job6_saves as J6  # noqa: E402
import subject_decisions as sd  # noqa: E402
import _sync_subject_decisions as sync  # noqa: E402
import supabase_migrate as M  # noqa: E402

FAILS = []


def check(name, cond, why=None):
    print(("PASS " if cond else "FAIL ") + name + ("" if cond or why is None else "  [%s]" % (why,)))
    if not cond:
        FAILS.append(name)


def text(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def refused(fn, *a):
    try:
        fn(*a)
    except SystemExit as e:
        return str(e)
    return None


KEYS = {"SUBJ:glendale_community|AD ST|credit": "COUN",
        "SUBJ:los_angeles_trade_technical|DEISLTK|whole": "DIES",
        "SUBJ:los_angeles_trade_technical|DIESEL|whole": "DIES"}

# (1) The rows.
rows = H.plan()
check("(1) three rows, B1, B111 and B112, on the three keys with their common codes",
      [r["item"] for r in rows] == ["B1", "B111", "B112"]
      and {r["course_id"]: r["common_code"] for r in rows} == KEYS)
check("(1) each folds onto the code Sam was shown: AD ST -> ADST; DEISLTK and DIESEL -> DIESLTK",
      [(r["code"], r["folds_to"]) for r in rows] == [("AD ST", "ADST"), ("DEISLTK", "DIESLTK"), ("DIESEL", "DIESLTK")])
vals = [json.loads(r["value"]) for r in rows]
check("(1) each value is Sam's, dated 2026-12-03, sourced to the 2:56 PM ruling and the job 6 note",
      all(v["decided_by"] == "Sam" and v["decided_at"] == "2026-12-03" and "2:56 PM PT" in v["source"]
          and J6.NOTE in v["source"] for v in vals))
check("(1) the values keep the job 6 shape: title, common code, title_generated", all(
    v["local_title"] and v["common_code"] and v["title_generated"] is True for v in vals))
csv_rows = J6.read_csv()
extra = [dict(r) for r in csv_rows]
extra[0]["flag"] = "held for a reason of its own"
check("(1) red: a CSV that flags another row is refused", "not B1, B111, B112" in (refused(H.held_csv_rows, extra) or ""))
check("(1) the job 6 filer still holds exactly these three and files the other 131",
      sorted(r["item"] for r in J6.plan()[1]) == ["B1", "B111", "B112"] and len(J6.plan()[0]) == 131)

# (2) The SQL.
fwd, rb = text(H.FORWARD), text(H.ROLLBACK)
for rel in H.outputs():
    check("(2) %s rebuilds byte for byte from the CSV" % rel, H.current(rel, text(rel)))


def sql_keys(sql):
    return re.findall(r"^  \('(SUBJ:[^']*)', 'subject_decision', ", sql, re.M)


check("(2) the SQL's keys are the three keys, one each", sorted(sql_keys(fwd)) == sorted(KEYS))
decl, _rw, why = M.declarations(fwd)
check("(2) the declared count is exact and is 3", not why and decl == {("public", "kb_curation"): 3}
      and fwd.startswith("-- declared-rows: public.kb_curation 3\n") and not M.max_tables(fwd))
check("(2) the runner's count lint passes the file", M.count_lint(fwd) == [], M.count_lint(fwd))
code = M._code(fwd).lower()
check("(2) INSERT only, ON CONFLICT DO NOTHING, one cohort; no update, delete, drop or transaction control",
      code.count("insert into public.kb_curation") == 1 and "on conflict (course_id, field) do nothing;" in fwd
      and not M.transaction_control(fwd) and fwd.count("'%s')" % H.COHORT) == 3
      and not any(w in code for w in ("update ", "delete ", "truncate", "drop ", "alter ")))
check("(2) the cohort is the held one, never the job 6 cohort",
      H.COHORT == "subjects-s771-held@bot" and "'subjects-s771@bot'" not in fwd)
check("(2) the sync reads the cohort as a bot", sync.label_of(H.COHORT) == H.COHORT)
no_conflict = fwd.replace("\non conflict (course_id, field) do nothing;", ";")
check("(2) red: dropping the ON CONFLICT no longer matches the CSV and loses the guard",
      not H.current(H.FORWARD, no_conflict) and "on conflict" not in M._code(no_conflict).lower())
moved = fwd.replace("kb_curation 3\n", "kb_curation 4\n", 1)
check("(2) red: a changed count fails the rebuild and the runner's lint",
      not H.current(H.FORWARD, moved) and bool(M.count_lint(moved)), M.count_lint(moved))
dropped = "\n".join(ln for ln in fwd.splitlines() if "|DIESEL|" not in ln or "course_id in" in ln) + "\n"
check("(2) red: a row dropped from the SQL no longer matches the CSV",
      sorted(sql_keys(dropped)) != sorted(KEYS) and not H.current(H.FORWARD, dropped))

# (3) The rollback.
check("(3) the rollback declares the same exact count", M.declarations(rb)[0] == {("public", "kb_curation"): 3}
      and not M.max_tables(rb))
rcode = M._code(rb, dollar=" x ").lower()
in_list = re.search(r"course_id in \(([^)]*)\)", rb)
check("(3) the rollback is one delete on the held cohort and the three keys only",
      rcode.count("delete from public.kb_curation") == 1 and not any(w in rcode for w in ("insert ", "update ", "drop "))
      and "where reviewer_email = '%s'" % H.COHORT in rb and "and field = 'subject_decision'" in rb
      and in_list and sorted(re.findall(r"'([^']*)'", in_list.group(1))) == sorted(KEYS)
      and "like" not in rcode)
check("(3) the rollback never names the job 6 cohort", "reviewer_email = 'subjects-s771@bot'" not in rb)
j6rb = text(J6.ROLLBACK)
check("(3) the job 6 rollback deletes only its own cohort, so it cannot reach these rows",
      re.findall(r"delete from public\.kb_curation where reviewer_email = '([^']*)'", j6rb) == [J6.COHORT]
      and J6.COHORT != H.COHORT)

# (4) The moves.
# The filing is live (#4150, supabase-migrate run 47244845103), so the nightly sync carries its three rows into the
# committed read (first on 2026-12-04, commit 23f09c00). The checks below measure the filing against the read as it
# stood before it: the committed read with the filing's own three keys taken out. Any other save on those keys or on
# the codes they fold onto still fails the first check.
status = sd.read_status(ROOT)
filed = [d for d in status.get("decisions") or [] if d["key"] in KEYS]
check("(4) the committed read holds the filing's three saves, or none before the sync carries them",
      len(filed) in (0, len(KEYS)), [d["key"] for d in filed])
status = dict(status, decisions=[d for d in status.get("decisions") or [] if d["key"] not in KEYS])
check("(4) apart from the filing's own rows, the committed read holds no save on the three keys or the codes they fold onto",
      H.blockers(rows, status) == [], H.blockers(rows, status))
api = [{"course_id": r["course_id"], "field": r["field"], "value": r["value"], "reviewed_at": "2026-12-03T23:00:00Z",
        "reviewer_label": sync.label_of(H.COHORT)} for r in rows]
shaped = sync.shape(api, slugs=sd.read_slugs(ROOT))
check("(4) the sync reads 3 decisions, none unreadable", shaped["totals"]["decisions"] == 3 and not shaped["unreadable"])
after = copy.deepcopy(status)
have = {d["key"] for d in after.get("decisions") or []}
after["decisions"] = sorted((after.get("decisions") or []) + [d for d in shaped["decisions"] if d["key"] not in have],
                            key=lambda d: d["key"])
tmp = tempfile.mkdtemp()
path = os.path.join(tmp, "after.json")
with open(path, "w", encoding="utf-8") as f:
    json.dump(after, f)
before_path = os.path.join(tmp, "before.json")
with open(before_path, "w", encoding="utf-8") as f:
    json.dump(status, f)
canon = json.loads(text(J6.CANONICAL))
BEFORE, AFTER = sd.load(ROOT, canon, path=before_path), sd.load(ROOT, canon, path=path)
check("(4) none of the three is refused", not [x for x in AFTER.refused if x.get("key") in KEYS])
rec = json.loads(text(H.RECEIPT))
mv = {(m["slug"], m["code"]): m for m in rec["moves"]}
ad, dl = mv.get(("glendale_community", "ADST")), mv.get(("los_angeles_trade_technical", "DIESLTK"))
check("(4) the receipt names 13 Glendale ADST credit courses, ADDS -> COUN",
      ad and ad["credit_courses"] == 13 == len(ad["courses"]) and ad["common_before"] == "ADDS"
      and ad["common_after"] == "COUN" and ad["carried_from"] == ["AD ST"])
check("(4) the receipt names 38 LATTC DIESLTK credit courses, AUTO -> DIES, carried from DEISLTK and DIESEL",
      dl and dl["credit_courses"] == 38 == len(dl["courses"]) and dl["common_before"] == "AUTO"
      and dl["common_after"] == "DIES" and dl["carried_from"] == ["DEISLTK", "DIESEL"])
check("(4) each named course appears once, by control number",
      all(len({c["control"] for c in m["courses"]}) == len(m["courses"]) for m in rec["moves"]))
check("(4) the receipt's moves agree with what Sam was shown", all(s["agrees"] for s in rec["moves_agree_with_ruling"])
      and len(rec["moves_agree_with_ruling"]) == 2)


def routes(D, slug, code):
    r = D.for_course(slug, code, sd.CREDIT)
    return r["common_code"] if r else None


check("(4) after the filing the mint routes each moved course's credit row by the save: ADST -> COUN, DIESLTK -> DIES",
      routes(AFTER, "glendale_community", "ADST") == "COUN"
      and routes(AFTER, "los_angeles_trade_technical", "DIESLTK") == "DIES")
check("(4) before the filing no save routes them (the change is this file's)",
      routes(BEFORE, "glendale_community", "ADST") is None
      and routes(BEFORE, "los_angeles_trade_technical", "DIESLTK") is None)
rA = AFTER.for_row("glendale_community", "ADST", "credit")
check("(4) ADST reads the carried save, carried from AD ST", rA and rA.get("carried_from") == "AD ST"
      and rA["key"] == "SUBJ:glendale_community|AD ST|credit")

# (5) The job 6 filing is untouched; the trigger names this file.
check("(5) the job 6 SQL still rebuilds byte for byte", all(J6.current(rel, text(rel)) for rel in J6.outputs()))
trig = M.parse_trigger(text("kb/migrations/.apply"))
# The trigger moves on with each later migration (S774: it named this file until the next one landed), so the check
# accepts this file, or a later-dated migration the runner accepts.
_later = (trig.get("file") or "").rsplit("/", 1)[-1][:10] > H.FORWARD.rsplit("/", 1)[-1][:10]
check("(5) kb/migrations/.apply names this file and its name, or a later migration",
      ((trig.get("file") == H.FORWARD and trig.get("name") == H.NAME) or _later) and M.check_trigger(trig) is None, trig)
check("(5) the receipt carries the rows, their md5, the cohort and no blocker",
      rec["rows"] == 3 and rec["rows_md5"] == J6.rows_md5(rows) and rec["cohort_reviewer_email"] == H.COHORT
      and rec["blockers"] == [] and sorted(k["key"] for k in rec["keys"]) == sorted(KEYS))

print("\n%s" % ("FAILED %d" % len(FAILS) if FAILS else "all passed"))
sys.exit(1 if FAILS else 0)
