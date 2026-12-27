#!/usr/bin/env python3
"""The rulings of 2026-12-27 on Disciplines to confirm (753 subjects, one second listing) reach the table in the page's own shape, and nothing else does."""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _file_courses_dec26 as F  # noqa: E402
import _file_courses_dec27 as G  # noqa: E402

bad, n = 0, 0


def check(name, ok, why=""):
    global bad, n
    n += 1
    bad += 0 if ok else 1
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  [%s]" % (why,)))


SQL, BACK = F.read(G.OUT + ".sql"), F.read(G.OUT + "_rollback.sql")
ROWS = [tuple(x.replace("''", "'") for x in r) for r in
        re.findall(r"^  \('((?:[^']|'')*)', '((?:[^']|'')*)', '((?:[^']|'')*)', '([^']*)'\)", SQL, re.M)]
subjects = F.subject_rows(G.SUBJECTS)
kinds = {}
for cid, field, name, kind in subjects:
    kinds.setdefault(kind, []).append((cid, field, name))
check("(1) the committed files say what the two ruling files say", F.main(["--check"], G.files) == 0)
check("(2) 499 rows, as declared, each key once", len(ROWS) == 499 and len({r[:2] for r in ROWS}) == 499 and "-- declared-rows: public.kb_curation 499\n" in SQL, len(ROWS))
check("(3) 8 full, 88 single and 657 bulk", {k: len(v) for k, v in kinds.items()} == {"full": 8, "single": 88, "bulk": 657}, {k: len(v) for k, v in kinds.items()})
check("(3) a full and a single ruling write the common subject itself; a bulk one writes the part-credit field",
      {r[1] for k in ("full", "single") for r in kinds[k]} == {"discipline"} and {r[1] for r in kinds["bulk"]} == {"discipline_bulk_confirm"})
names = set(json.loads(F.read("kb/reference/mq_disciplines.json"))["disciplines"])
check("(4) every subject is spelled as the discipline list spells it", not [r for r in ROWS if r[2] not in names], [r for r in ROWS if r[2] not in names][:3])
check("(5) POLS M1076 goes to Chicano Studies and is also listed under Ethnic Studies",
      sorted(r[1:3] for r in ROWS if r[0] == "POLS M1076") == [("cross_listed_disciplines", "Ethnic Studies"), ("discipline", "Chicano Studies")])
first = {cid for cid, _, _, _ in F.subject_rows()}
check("(6) no course is in both files", first and not first & {r[0] for r in ROWS}, sorted(first & {r[0] for r in ROWS})[:5])
RULED = ("PSYC M1119", "CHEM M1093", "HEIT M1053", "INTD M1034", "CHEM M1089", "RSPT M1064", "JOUR M1095")
check("(7) the seven courses a split or a second listing already ruled are left out", not {r[0] for r in ROWS} & set(RULED))
doc = json.loads(F.read("kb/reference/misfile_rulings.json"))
ruled = {r["mid"]: r for r in (doc.get("rulings") or doc.get("rows")) if r.get("mid")}
odd = [(cid, name, ruled[cid]["ruling"]) for cid, _, name, _ in subjects if cid in ruled
       and not (ruled[cid]["ruling"] in ("keep", "crosslist") or (ruled[cid]["ruling"] == "split" and (ruled[cid].get("to") or [""])[0] == name))]
check("(8) a course that carries a misfiled-course ruling is confirmed only where that ruling leaves it", len(ruled) > 100 and not odd, odd[:5])
check("(9) one cohort, INSERT only, and the undo takes that cohort alone", {r[3] for r in ROWS} == {G.COHORT} and "on conflict do nothing" in SQL
      and not re.search(r"^\s*(update|delete|truncate|drop|alter)\b", SQL, re.I | re.M) and ("reviewer_email in ('%s')" % G.COHORT) in BACK)
check("(10) the header says the merge applies nothing, here and in the first file", all("-- Merging this file applies nothing" in F.read(o + ".sql") for o in (G.OUT, F.OUT)))
codes = json.loads(F.read("kb/discipline_canonical_subj4.json"))["disciplines"]
for out, rows, want in ((F.OUT, F.subject_rows(), 16), (G.OUT, subjects, 52)):
    left = json.loads(F.read(out + "_receipt.json"))["remint_inputs"]["singles_under_another_code"]
    check("(11) the receipt lists the %d single rulings whose number changes at the next re-mint" % want,
          len(left) == want and all(e["to_code"] == codes[e["to_subject"]]["canonical_subj4"] and not e["mid"].startswith(e["to_code"] + " ") for e in left), len(left))
saved, receipt = F.saved_live(), json.loads(F.read(G.OUT + "_receipt.json"))
left = receipt["left_out"]
check("(12) no row repeats a key a person has saved since, and none moves a course the person has since confirmed where it is",
      not [r for r in ROWS if (r[0], r[1]) in saved or (r[1] == "discipline" and saved.get((r[0], "discipline_bulk_confirm"), r[2]) != r[2])])
check("(12) every ruling is accounted for: 499 to write, 221 already saved, 34 held for a person",
      (len(ROWS), left["already_saved_by_a_person"], len(left["held_for_a_person"]), receipt["rulings"]) == (499, 221, 34, 754) and 499 + 221 + 34 == 754)
check("(12) the two saved under another subject are named, and neither is written", [e["course"] for e in left["saved_under_another_subject"]] == ["BUSI M1434", "BUSI M1365"]
      and not {"BUSI M1434", "BUSI M1365"} & {r[0] for r in ROWS}, left["saved_under_another_subject"])
# The 40 courses that move to the common subject first ruled for each (kb/_file_courses_moves_dec27.py).
import _file_courses_moves_dec27 as M  # noqa: E402
new, changed = M.moves()
made = M.files()
sql, back, rec = made[M.OUT + ".sql"], made[M.OUT + "_rollback.sql"], json.loads(made[M.OUT + "_receipt.json"])
check("(M1) the three committed files are what the receipts say", F.main(["--check"], M.files) == 0)
check("(M2) 39 new rows and 1 changed, the count the header declares", (len(new), len(changed), sql.splitlines()[0]) == (39, 1, "-- declared-rows: public.kb_curation 40"))
check("(M3) every course held for a person is moved, and none of the 40 is in either file of rulings",
      not {m[0] for m in new + changed} & {l.split("'")[1] for o in (F.OUT, "kb/migrations/2026-12-27_s880_courses_rulings")
                                          for l in F.read(o + ".sql").splitlines() if l.startswith("  ('") and "', 'discipline', " in l})
check("(M4) BUSI M1365, saved on its own, stays", M.STAYS not in sql.split("insert into")[1] and M.STAYS in rec["stays"])
check("(M5) a new row is written only while the group confirm still names the subject it did", "k.field = 'discipline_bulk_confirm' and k.value = m.confirmed_as" in sql and "on conflict do nothing" in sql)
check("(M6) the changed row is changed only while it is the row that was read, and its value before is on the receipt",
      "and value = 'Business'" in sql and "reviewed_at = '2026-12-27 13:37:57.179+00'" in sql and rec["before_values"][0]["value"] == "Business")
check("(M7) the undo takes out this cohort's 39 rows only and gives the changed row its subject back",
      "reviewer_email = 'cc-subjects-s880b@bot'" in back and "course_id <> 'BUSI M1434'" in back and "set value = 'Business'" in back)
ADDRESS = __import__("re").compile(r"[A-Za-z0-9._-]+@(?!bot\b)[A-Za-z0-9-]+[.][A-Za-z]")
check("(M8) no address of a person in any of the three files, and the check sees one", not [t for t in made.values() if ADDRESS.search(t)] and bool(ADDRESS.search("a row by some.one@college.edu")))
print("%d/%d passed" % (n - bad, n))
sys.exit(1 if bad else 0)
