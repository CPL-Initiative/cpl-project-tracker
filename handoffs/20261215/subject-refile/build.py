#!/usr/bin/env python3
"""Stage the Dec 15 refile patch. Read-only on the repo; writes only into this folder."""
import json, csv, hashlib, collections, os
OUT = "/workspace/subjects/plo_crosscheck/refile_20261215"
R = "/workspace/courses-fold-spec/cpl-project-tracker"
COMMIT = "99059e28880e52fd3c2e442861967d1c537ccd3a"
scan = json.load(open(OUT + "/scan.json"))
unf = json.load(open(OUT + "/unfold_detail.json"))
byc = unf["bycollege"]
flags = {}
for f in csv.DictReader(open("/workspace/subjects/plo_crosscheck/plo_crosscheck_flags.csv", encoding="utf-8")):
    flags[(f["slug"], f["local_code"].upper())] = f
mv = {r["code"]: r for r in json.load(open(R + "/kb/status/mq_view.json"))["rows"]}
def mq(code):
    r = mv[code]; return "%s (MQ 20th ed., p.%s)" % (r["name"], r.get("pages"))
SRC = "PLO cross-check 2026-12-15 + owner ruling 2026-12-15"
WORDS = {"PE": "Yes, refile to KINE", "THREE": "Yes, all three", "CHICANO": "Yes, ETHN"}
COHORT = "subjects-refile-20261215@bot"

rows, excluded = [], []
def add(o, ruling, new, current, current_source, note=""):
    band = "credit" if o["credit"] > 0 else "whole"
    key = "SUBJ:%s|%s|%s" % (o["slug"], o["code"], band)
    bc = byc.get(o["slug"] + "|" + o["code"], {})
    rows.append(dict(ruling=ruling, college=o["college"], slug=o["slug"], local_code=o["code"], printed_title=o["title"], band=band, key=key, field="subject_decision",
        current_common=current, current_source=current_source, new_common=new, courses=o["state"], credit_courses=o["credit"], noncredit_courses=o["nc"],
        source=SRC, ruled_by="Sam", ruled_at="2026-12-15", ruled_words=WORDS[ruling if ruling != "THREE" else "THREE"],
        unfold_prefix_differs=bc.get("prefix_differs", 0), unfold_discipline_differs=bc.get("discipline_differs", 0), note=note))

for o in sorted(scan, key=lambda o: o["college"]):
    cu = o["code"].upper()
    if cu in ("PE", "P.E."):
        if o["state"] == 0:
            excluded.append(dict(college=o["college"], slug=o["slug"], local_code=o["code"], reason="catalog-only PE with 0 state-list courses; not one of the 30 colleges; current %s" % o["common"])); continue
        if o["common"] != "PEDS" or o["src"] != "statewide_filing":
            excluded.append(dict(college=o["college"], slug=o["slug"], local_code=o["code"], reason="PE not currently under the statewide PEDS filing: %s / %s" % (o["common"], o["src"]))); continue
        add(o, "PE", "KINE", "PEDS", "statewide filing _SUBJ_DISC::PE (a reviewer, 2026-11-24)")
    elif o["slug"] == "antelope_valley" and cu == "CA":
        add(o, "THREE", "ITIS", None, "none: CA is in the subject map's deliberately-unmapped list, so the statewide CA filing (CULN) does not reach it",
            "Ruling says 'from CULN'. Live data: the college row has no common code. The statewide CA filing is CULN but does not apply to this code.")
    elif o["slug"] == "madera" and cu == "PLS":
        add(o, "THREE", "HORT", o["common"], "statewide filing _SUBJ_DISC::PLS (a reviewer, 2026-11-24)")
    elif o["slug"] == "modesto_junior" and cu == "PLSC":
        add(o, "THREE", "HORT", o["common"], "statewide filing _SUBJ_DISC::PLSC (a reviewer, 2026-11-24)")
    elif cu == "CHICANO":
        excluded.append(dict(college=o["college"], slug=o["slug"], local_code=o["code"], courses=o["state"], current_common=o["common"], current_source=o["src"],
            reason="already reads ETHN (subject map draft); nothing to refile. A save would only record the confirm."))

pe = [r for r in rows if r["ruling"] == "PE"]; three = [r for r in rows if r["ruling"] == "THREE"]
assert len(pe) == 30, len(pe)
assert sum(r["courses"] for r in pe) == 1530

def value_of(r):
    return {"common_code": r["new_common"], "decided_at": "2026-12-15", "decided_by": "Sam", "local_title": r["printed_title"],
            "source": SRC + "; owner ruling: \"%s\"" % r["ruled_words"],
            "was": {"common_code": r["current_common"], "common_source": r["current_source"]}}

refile = {"_what": "Staged, not loaded. College-level common-subject decisions (kb_curation subject_decision rows), one per college and local code, matching kb/migrations/2026-12-11_s793_subjects_musc_moves.sql.",
          "_commit": COMMIT, "_cohort": COHORT, "_local_codes": "unchanged; only the common code a college's code reads changes",
          "rows": [dict({k: r[k] for k in ("ruling", "college", "slug", "local_code", "printed_title", "band", "key", "field", "current_common", "current_source", "new_common", "courses", "credit_courses", "noncredit_courses", "source", "ruled_by", "ruled_at", "ruled_words", "note")},
                        kb_curation_row={"course_id": r["key"], "field": "subject_decision", "value": value_of(r), "reviewer_email": COHORT}) for r in rows]}
json.dump(refile, open(OUT + "/refile.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)

undo = {"_what": "Undo of refile.json. Every staged row is a new college-level decision (none of these keys has a college save today), so deleting the staged rows restores the exact prior values below.",
        "_cohort": COHORT,
        "rows": [dict(key=r["key"], field="subject_decision", college=r["college"], local_code=r["local_code"], staged_common=r["new_common"],
                      restore_common=r["current_common"], restore_source=r["current_source"], action="delete the staged row (reviewer_email %s)" % COHORT) for r in rows]}
json.dump(undo, open(OUT + "/undo.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)

def q(s): return "'" + s.replace("'", "''") + "'"
def sql_json(v): return q(json.dumps(v, ensure_ascii=False, separators=(",", ":")))
n = len(rows)
lines = ["-- declared-rows: public.kb_curation %d max" % n,
 "-- STAGED, NOT APPLIED. Owner rulings of 2026-12-15, 4:46 PM PT: PE -> KINE (30 colleges), Antelope Valley CA -> ITIS, Madera PLS -> HORT, Modesto PLSC -> HORT.",
 "-- One college decision per college and local code (SUBJ:<slug>|<local code>|<band>), the shape of kb/migrations/2026-12-11_s793_subjects_musc_moves.sql.",
 "-- A college decision outranks the statewide filing, so the move reaches that college's code and no other college's. Local subject codes never change.",
 "-- Rule 10: INSERT only, ON CONFLICT (course_id, field) DO NOTHING, cohort reviewer_email %s. A key a person saved first keeps their row and is named as skipped." % COHORT,
 "-- Read from main %s. Load only through the migration runner after review." % COMMIT, "",
 "insert into public.kb_curation (course_id, field, value, reviewer_email) values"]
vals = ["  (%s, 'subject_decision', %s, %s)" % (q(r["key"]), sql_json(value_of(r)), q(COHORT)) for r in rows]
lines.append(",\n".join(vals))
lines.append("on conflict (course_id, field) do nothing;")
lines.append("")
lines.append("-- Read back (expect cohort_rows %d):" % n)
lines.append("select count(*) as cohort_rows from public.kb_curation where reviewer_email = %s and field = 'subject_decision' and course_id like 'SUBJ:%%';" % q(COHORT))
open(OUT + "/refile.sql", "w", encoding="utf-8").write("\n".join(lines) + "\n")

ul = ["-- declared-rows: public.kb_curation %d" % n,
 "-- STAGED undo of refile.sql. Read live first and hold out any row changed since the apply (docs/reference/data_write_rollback.md).",
 "-- Every staged row is a new college-level decision: none of these keys holds a college save today, so deleting the cohort's rows restores the prior values",
 "-- (the statewide filing for PE, PLS and PLSC; no common code for Antelope Valley CA). Deletes only this cohort's rows; a row a person saved under the same key stays.",
 "delete from public.kb_curation where reviewer_email = %s" % q(COHORT),
 "  and field = 'subject_decision' and course_id in (", ",\n".join("    " + q(r["key"]) for r in rows), "  );"]
open(OUT + "/undo.sql", "w", encoding="utf-8").write("\n".join(ul) + "\n")

with open(OUT + "/receipts.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["ruling", "college", "local_code", "old_common", "new_common", "courses", "credit_courses", "noncredit_courses", "program", "outcome_line", "mq_basis_new", "mq_basis_old", "owner_words", "unfold_courses_mid_prefix_differs", "unfold_courses_mid_discipline_differs", "note"])
    for r in rows:
        fl = flags.get((r["slug"], r["local_code"].upper()))
        old = r["current_common"]
        w.writerow([{"PE": "PE -> KINE", "THREE": "all three"}[r["ruling"]], r["college"], r["local_code"], old if old else "(none)", r["new_common"], r["courses"], r["credit_courses"], r["noncredit_courses"],
                    fl["program"] if fl else "", fl["outcome_line"] if fl else "", mq(r["new_common"]), mq(old) if old else "(none)", r["ruled_words"],
                    r["unfold_prefix_differs"], r["unfold_discipline_differs"], r["note"]])
json.dump(excluded, open(OUT + "/excluded.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print("rows", n, "PE", len(pe), sum(r["courses"] for r in pe), "three", len(three), sum(r["courses"] for r in three), "excluded", len(excluded))
for r in three: print(r["college"], r["local_code"], r["current_common"], r["new_common"], r["courses"], r["key"])
print([ (e["college"], e["local_code"], e["reason"][:60]) for e in excluded if e["local_code"] != "CHICANO"])
print("chicano excluded", [(e["college"], e["courses"], e["current_common"]) for e in excluded if e["local_code"] == "CHICANO"])
for g in ("PE", "CA", "PLS", "PLSC"):
    rr = [r for r in rows if (r["ruling"] == "PE") == (g == "PE") and (g == "PE" or r["local_code"] == g)]
    print(g, "prefix differs", sum(r["unfold_prefix_differs"] for r in rr), "discipline differs", sum(r["unfold_discipline_differs"] for r in rr), "noncredit", sum(r["noncredit_courses"] for r in rr))
