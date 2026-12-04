#!/usr/bin/env python3
"""File the three Subjects job 6 codes that kb/_file_subjects_job6_saves.py held (S771): the forward SQL, its rollback
and its receipt, in a migration of their own.

WHY. The job 6 filer held three rows of the approved CSV (kb/reference/subjects_job6_2026-12-03.csv), because
kb/subject_decisions.py base_code folds each save onto another code whose courses then take its common code:
  B1    Glendale AD ST   credit  COUN  carries to ADST:    ADST's 13 credit courses move ADDS -> COUN;
  B111  LATTC DEISLTK    whole   DIES  carries to DIESLTK: DIESLTK's 38 credit courses and their mint routing move
  B112  LATTC DIESEL     whole   DIES                      AUTO -> DIES (a whole save stands for the credit band).
Sam ruled them at 2:56 PM PT on 2026-12-03 (relayed by COBIx): "File the three held job 6 codes as approved and accept
the course moves Sam was shown: Glendale AD ST folds into ADST (13 credit courses move ADDS to COUN), and LATTC DEISLTK
and DIESEL fold into DIESLTK (38 credit courses and their mint routing move AUTO to DIES)." He also ruled that CCSF LIS
keeps BSKL: the job 6 filing already keeps it (its guarded UPDATE never writes common_code), and this file changes
nothing there.

THE ROWS. This filer reads the job 6 CSV, takes exactly its flagged rows (B1, B111 and B112, refused otherwise), and
runs them through the job 6 filer's own plan() with the flag cleared, so every key, band, common code and title passes
the same checks the other 131 did. Each value is the job 6 value with the source naming the 2:56 PM ruling.

THE FILING. Rule 10: INSERT only, ON CONFLICT (course_id, field) DO NOTHING, under its own cohort,
subjects-s771-held@bot. The job 6 rollback deletes every subjects-s771@bot row with a SUBJ: key, so a shared cohort
would let either rollback take the other's rows; a cohort of its own keeps each rollback exact. The count is exact:
`-- declared-rows: public.kb_curation 3`. A key a person saved first takes no insert, the count falls short, and the
runner rolls the whole file back with nothing written (Sam's rows win; no UPDATE here). The filer refuses to write
when the committed read (kb/status/subject_decisions.json) already holds one of the three keys, or a save on a code
they fold onto, since a save on the folded code itself would win over the carried one and the filing would move
nothing.

THE ROLLBACK deletes the cohort's rows on the three keys only, with the same exact count.

THE RECEIPT names the courses whose common subject moves, from the committed data: each folded code's credit courses
in kb/status/subject_courses/<slug>.json, its common code in kb/status/local_subject_titles.json before, and the saved
common code after. Written by --receipt; the SQL reads only the CSV, so --check is stable after the data moves.

  python3 kb/_file_subjects_job6_held.py             write the SQL and the rollback from the CSV
  python3 kb/_file_subjects_job6_held.py --receipt   rewrite the receipt first (reads the committed status files)
  python3 kb/_file_subjects_job6_held.py --check     exit 1 if either SQL file differs from what the CSV gives
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import subject_decisions as sd  # noqa: E402
import _file_subjects_job6_saves as J6  # noqa: E402  (the job 6 filer: its CSV, its checks, one copy)
from _file_subjects_college_saves import dumps, rows_md5, sql_text  # noqa: E402

FORWARD = "kb/migrations/2026-12-03_s771_subjects_job6_held.sql"
ROLLBACK = "kb/migrations/2026-12-03_s771_subjects_job6_held_rollback.sql"
RECEIPT = "kb/migrations/2026-12-03_s771_subjects_job6_held_receipt.json"
NAME = "s771_subjects_job6_held"
COHORT = "subjects-s771-held@bot"
FIELD = J6.FIELD
HELD_ITEMS = ("B1", "B111", "B112")
TITLES = "kb/status/local_subject_titles.json"
COURSES = "kb/status/subject_courses/%s.json"
RULING = ("Sam's ruling of 2:56 PM PT, 2026-12-03 (relayed by COBIx): file the three held job 6 codes as approved and "
          "accept the course moves; %s" % J6.NOTE)
# What Sam was shown and accepted: the folded code, its credit courses, and the common code they leave.
SHOWN = {("glendale_community", "ADST"): (13, "ADDS", "COUN"),
         ("los_angeles_trade_technical", "DIESLTK"): (38, "AUTO", "DIES")}


def refuse(why):
    raise SystemExit("REFUSED: " + why)


def held_csv_rows(rows=None):
    """The job 6 CSV's flagged rows, the flag cleared: exactly B1, B111 and B112, each one a fold holds."""
    rows = J6.read_csv() if rows is None else rows
    out = [dict(r) for r in rows if (r.get("flag") or "").strip()]
    if sorted(r["item"] for r in out) != sorted(HELD_ITEMS):
        refuse("the job 6 CSV flags %s, not %s" % (sorted(r["item"] for r in out), ", ".join(HELD_ITEMS)))
    for r in out:
        if "base_code folds" not in r["flag"]:
            refuse("%s is flagged for another reason: %s" % (r["item"], r["flag"]))
        r["flag"] = ""
    return out


def plan(rows=None):
    """The three kb_curation rows, in the CSV's order, through the job 6 filer's checks, sourced to the ruling."""
    filed, flagged = J6.plan(held_csv_rows(rows))
    if flagged or len(filed) != len(HELD_ITEMS):
        refuse("the job 6 plan gave %d rows and %d flagged, not 3 and 0" % (len(filed), len(flagged)))
    for r in filed:
        v = json.loads(r["value"])
        v["source"] = RULING
        r["value"] = dumps(v)
        r["folds_to"] = sd.code_key(sd.base_code(r["slug"], r["code"]))
        if r["folds_to"] == sd.code_key(r["code"]):
            refuse("%s folds onto no other code, so it was not held for a fold" % r["course_id"])
    return filed


def blockers(rows, status):
    """Why the committed read stops the filing: a person's save on one of the keys, or on a code they fold onto (a
    save on the folded code itself wins over a carried one, so the filing would move nothing)."""
    out = []
    keys = {r["course_id"] for r in rows}
    folded = {(r["slug"], r["folds_to"]) for r in rows}
    for d in status.get("decisions") or []:
        k = sd.parse_key(d.get("key") or "")
        if d.get("key") in keys:
            out.append("%s: a save holds the key (%s, %s)" % (d["key"], d.get("who"), d.get("at")))
        elif k and (k[0], sd.code_key(k[1])) in folded and k[2] in sd.BANDS:
            out.append("%s: a save on the code the held rows fold onto (%s, %s)" % (d["key"], d.get("who"), d.get("at")))
    for c in status.get("courses") or []:
        k = sd.parse_course_key(c.get("key") or "")
        if k and (k[0], sd.code_key(k[1])) in folded:
            out.append("%s: a person's course move under the folded code" % c["key"])
    return out


def render(rows):
    n = len(rows)
    head = [
        "-- declared-rows: public.kb_curation %d" % n,
        "-- Subjects job 6, the three codes kb/_file_subjects_job6_saves.py held, as kb_curation rows (S771): Sam ruled",
        "-- them at 2:56 PM PT on 2026-12-03 (relayed by COBIx), accepting the course moves each fold carries:",
    ]
    for r in rows:
        head.append("--   %s %s %s|%s (%s) folds onto %s, common %s" % (r["item"], r["slug"], r["code"], r["band"],
                                                                     r["local_title"], r["folds_to"], r["common_code"]))
    head += [
        "-- Glendale ADST's 13 credit courses move ADDS -> COUN; LATTC DIESLTK's 38 credit courses and their mint routing",
        "-- move AUTO -> DIES. The receipt names each course.",
        "-- Written by kb/_file_subjects_job6_held.py from %s; rows md5 %s." % (J6.CSV, rows_md5(rows)),
        "-- INSERT only, ON CONFLICT (course_id, field) DO NOTHING, under its own cohort, reviewer_email %s, so the" % COHORT,
        "-- job 6 rollback (subjects-s771@bot) and this one each delete only their own rows. The count is exact: a key a",
        "-- person saved first takes no insert, and the runner rolls the whole file back with nothing written.",
        "-- Applies from main through kb/migrations/.apply (supabase-migrate.yml) once the PR merges, after the job 6",
        "-- filing (kb/migrations/2026-12-03_s771_subjects_job6_saves.sql) has applied.",
        "-- Privacy (Rule 10 a3): a college slug, a subject code, a title and a common code per row, and the cohort id;",
        "-- no student or staff detail. kb/governance_surface_map.json maps subject_decision to DR-25.",
        "-- RECEIPT: %s" % RECEIPT,
        "-- ROLLBACK: %s" % ROLLBACK,
        "",
    ]
    vals = ["  (%s, %s, %s, %s)" % (sql_text(r["course_id"]), sql_text(r["field"]), sql_text(r["value"]),
                                    sql_text(COHORT)) for r in rows]
    keys = ", ".join(sql_text(r["course_id"]) for r in rows)
    forward = ("\n".join(head) + "\ninsert into public.kb_curation (course_id, field, value, reviewer_email) values\n"
               + ",\n".join(vals) + "\non conflict (course_id, field) do nothing;\n"
               "\n-- Read back (expect cohort_rows %d):\n"
               "select json_build_object('cohort_rows', count(*))\n"
               "from public.kb_curation where reviewer_email = %s and field = %s\n"
               "  and course_id in (%s);\n" % (n, sql_text(COHORT), sql_text(FIELD), keys))
    rollback = (
        "-- declared-rows: public.kb_curation %d\n"
        "-- Rollback of %s (S771). Per docs/reference/data_write_rollback.md, read live first; set the count to the\n"
        "-- rows this will delete. It deletes the cohort's rows on the three keys only; a row a person saved under the\n"
        "-- same key (their own reviewer_email) stays, and the job 6 cohort (subjects-s771@bot) is not touched.\n"
        "delete from public.kb_curation where reviewer_email = %s\n"
        "  and field = %s\n"
        "  and course_id in (%s);\n" % (n, FORWARD, sql_text(COHORT), sql_text(FIELD), keys))
    return forward, rollback


def outputs():
    forward, rollback = render(plan())
    return {FORWARD: forward, ROLLBACK: rollback}


def current(rel, text):
    return text == outputs()[rel]


def moves(rows, root=ROOT):
    """The courses whose common subject moves, per folded code: its credit courses in the committed course file, the
    common code the committed titles file gives it before, and the saved common code after."""
    titles = J6.read_json(TITLES)
    trow = {(c["slug"], r[0]): dict(zip(titles["columns"], r)) for c in titles["colleges"] for r in c["rows"]}
    out = {}
    for r in rows:
        at = (r["slug"], r["folds_to"])
        if at in out:
            out[at]["carried_from"].append(r["code"])
            continue
        with open(os.path.join(root, COURSES % r["slug"]), encoding="utf-8") as f:
            doc = json.load(f)
        cols = doc["columns"]
        courses = [dict(zip(cols, x)) for x in doc["codes"].get(r["folds_to"]) or []]
        credit = [c for c in courses if c.get("band") == "C"]
        row = trow.get(at) or {}
        out[at] = {"slug": r["slug"], "code": r["folds_to"], "carried_from": [r["code"]], "band_saved": r["band"],
                   "common_before": row.get("common"), "common_before_source": row.get("common_source"),
                   "title_before": row.get("printed_name"), "common_after": r["common_code"],
                   "title_after": r["local_title"], "credit_courses": len(credit),
                   "courses": [{"number": c["number"], "title": c["title"], "control": c["control"], "mid": c["mid"]}
                               for c in credit]}
    return list(out.values())


def receipt(rows, status=None):
    status = J6.read_json(J6.STATUS) if status is None else status
    mv = moves(rows)
    shown = []
    for m in mv:
        want = SHOWN.get((m["slug"], m["code"]))
        shown.append({"slug": m["slug"], "code": m["code"], "shown": list(want) if want else None,
                      "committed": [m["credit_courses"], m["common_before"], m["common_after"]],
                      "agrees": bool(want) and list(want) == [m["credit_courses"], m["common_before"], m["common_after"]]})
    return {
        "_what": ("Receipt for %s (S771): the three Subjects job 6 codes the job 6 filer held, ruled by Sam at 2:56 PM "
                  "PT on 2026-12-03 (relayed by COBIx), as %d kb_curation subject_decision rows under one cohort, "
                  "INSERT only." % (FORWARD, len(rows))),
        "migration": FORWARD, "rollback": ROLLBACK, "filer": "kb/_file_subjects_job6_held.py", "apply_name": NAME,
        "source_csv": J6.CSV, "source_note": J6.NOTE, "table": "public.kb_curation", "field": FIELD,
        "shape": "INSERT only, ON CONFLICT (course_id, field) DO NOTHING, one cohort",
        "cohort_reviewer_email": COHORT,
        "cohort_why": ("its own cohort: the job 6 rollback deletes every subjects-s771@bot row with a SUBJ: key, so a "
                       "shared cohort would let either rollback take the other's rows"),
        "declared_rows": "-- declared-rows: public.kb_curation %d (exact)" % len(rows),
        "ruling": ("Sam, 2:56 PM PT, 2026-12-03 (relayed by COBIx): \"File the three held job 6 codes as approved and "
                   "accept the course moves Sam was shown: Glendale AD ST folds into ADST (13 credit courses move ADDS "
                   "to COUN), and LATTC DEISLTK and DIESEL fold into DIESLTK (38 credit courses and their mint routing "
                   "move AUTO to DIES).\" Also: CCSF LIS keeps BSKL (his earlier save stands over the job 6 'common "
                   "blank' line); the job 6 filing already keeps it, and this file writes nothing there."),
        "status": "not applied",
        "apply_how": ("From main, after the PR merges and after the job 6 filing has applied, through kb/migrations/.apply "
                      "(supabase-migrate.yml), which this PR points at the file. Exact count: a key a person saved first "
                      "rolls the whole file back with nothing written."),
        "rows": len(rows), "rows_md5": rows_md5(rows),
        "rows_md5_rule": "md5 of each row's course_id, a tab and its value, joined by newline, in course_id order",
        "keys": [{"item": r["item"], "key": r["course_id"], "common_code": r["common_code"],
                  "local_title": r["local_title"], "folds_to": r["folds_to"]} for r in rows],
        "blockers_read_from": "%s as committed when this receipt was written" % J6.STATUS,
        "blockers": blockers(rows, status),
        "moves_read_from": "%s and %s as committed when this receipt was written" % (TITLES, COURSES % "<slug>"),
        "moves": mv,
        "moves_agree_with_ruling": shown,
        "undo_all": "%s: deletes the cohort's rows on the three keys; read live first." % ROLLBACK,
        "proof": ("the read-back select at the end of %s; then the Subjects sync (kb/_sync_subject_decisions.py) carries "
                  "the rows into %s." % (FORWARD, J6.STATUS)),
    }


def main(argv):
    rows = plan()
    why = blockers(rows, J6.read_json(J6.STATUS))
    if why:
        refuse("the committed read holds a save the filing would meet: " + "; ".join(why))
    if "--receipt" in argv:
        with open(os.path.join(ROOT, RECEIPT), "w", encoding="utf-8") as f:
            json.dump(receipt(rows), f, ensure_ascii=False, indent=2)
            f.write("\n")
    files = outputs()
    if "--check" in argv:
        stale = []
        for rel in files:
            try:
                with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
                    if not current(rel, f.read()):
                        stale.append(rel)
            except OSError:
                stale.append(rel)
        if stale:
            print("behind %s: %s; run python3 kb/_file_subjects_job6_held.py" % (J6.CSV, ", ".join(stale)))
            return 1
        print("the S771 Subjects job 6 held filing is current")
        return 0
    for rel, text in files.items():
        with open(os.path.join(ROOT, rel), "w", encoding="utf-8") as f:
            f.write(text)
    print("%s and %s written: %d keys, md5 %s" % (FORWARD, ROLLBACK, len(rows), rows_md5(rows)))
    for m in moves(rows):
        print("  %s %s (from %s): %d credit courses, %s -> %s" % (m["slug"], m["code"], ", ".join(m["carried_from"]),
                                                               m["credit_courses"], m["common_before"], m["common_after"]))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
