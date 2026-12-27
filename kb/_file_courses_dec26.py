#!/usr/bin/env python3
"""Files the rulings of 2026-12-26 on the Courses card as kb_curation rows: SQL, rollback and receipt.

Three jobs asked a person to rule, and the rulings came as files. This script turns them into rows in the shape the page's
own rounds save (commons_jobs.js), so everything that reads a round's answer reads these:

  kb/reference/courses_rulings_2026-12-26_folds.csv     job, course_id, ruling
      foldlook: courses whose title and units look like a C-ID course. foldretire: common course numbers a fold left with
      no local course. Everything else about a course comes from kb/reference/cid_pattern_folds.json.
  kb/reference/courses_rulings_2026-12-26_subjects.csv  course_id, kind, discipline
      full: a first-batch course's common subject confirmed (field discipline). bulk: confirmed with all of its subject's
      (field discipline_bulk_confirm, part credit). single: one course ruled into another common subject (field discipline).

  python3 kb/_file_courses_dec26.py           write the three files
  python3 kb/_file_courses_dec26.py --check   fail when a committed file differs from what the CSVs say

INSERT only, ON CONFLICT DO NOTHING, one cohort per part. A retire is recorded here and carried out at the next re-mint.
"""
import csv
import hashlib
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV = "kb/reference/courses_rulings_2026-12-26_folds.csv"
FOLDS = "kb/reference/cid_pattern_folds.json"
SUBJECTS = "kb/reference/courses_rulings_2026-12-26_subjects.csv"
CODES = "kb/discipline_canonical_subj4.json"   # each common subject's own code
OUT = "kb/migrations/2026-12-26_s879_courses_rulings"
COHORT = "cc-folds-s879@bot"
SUBJECT_COHORT = "cc-subjects-s879@bot"
KINDS = {"full": "discipline", "single": "discipline", "bulk": "discipline_bulk_confirm"}
VIA = "courses-files-2026-12-26"
JOBS = {"foldlook": ("_CID_FOLD_LOOK::", "cid_pattern_fold_look", ("fold", "keep")),
        "foldretire": ("_CID_FOLD_RETIRE::", "cid_pattern_fold_retire", ("retire", "keep"))}


def read(path):
    with open(os.path.join(ROOT, path), encoding="utf-8") as f:
        return f.read()


def fold_rows():
    """Every fold ruling as (course_id, field, value). An id the review does not list, a second ruling or an unknown word stops the run."""
    folds = json.loads(read(FOLDS))
    look = {"|".join((c["college"], c["course"], c["from_mid"], c["target"])): c for c in folds["flagged_for_review"]}
    empty = {e["mid"]: e for e in folds["emptied_mids"]}
    out, seen = [], set()
    for r in csv.DictReader(read(CSV).splitlines()):
        job, cid, ruling = r["job"], r["course_id"], r["ruling"]
        prefix, field, words = JOBS[job]
        if ruling not in words or cid in seen or not cid.startswith(prefix):
            raise SystemExit("not a ruling this file can write: %s" % r)
        seen.add(cid)
        key = cid[len(prefix):]
        item = (look if job == "foldlook" else empty).get(key)
        if item is None:
            raise SystemExit("the review does not list %s" % cid)
        if job == "foldlook":
            value = {"college": item["college"], "course": item["course"], "title": item.get("title") or "", "from_mid": item["from_mid"],
                     "target": item["target"], "control_number": item.get("control_number"), "person_flags": item.get("person_flags") or ""}
        else:
            value = {"mid": key, "title": item.get("title") or "", "members_before": item.get("members_before")}
        value.update(ruling=ruling, words="", job=job, via=VIA, confidence=None)
        out.append((cid, field, value))
    return out


def subject_rows(path=SUBJECTS):
    """Every subject ruling as (course_id, field, subject, kind). A course named twice, or an unknown kind, stops the run."""
    out, seen = [], set()
    for r in csv.DictReader(read(path).splitlines()):
        cid, kind, name = r["course_id"], r["kind"], r["discipline"]
        if kind not in KINDS or cid in seen or not name or name != name.strip() or not re.match(r"^[A-Z][A-Z-]* M?[0-9A-Z]+$", cid):
            raise SystemExit("not a ruling this file can write: %s" % r)
        seen.add(cid)
        out.append((cid, KINDS[kind], name, kind))
    return out


def lit(s):
    return "'" + s.replace("'", "''") + "'"


def remint_inputs(rows):
    """The single rulings whose new common subject carries another code than the course number does: those numbers change at
    the next re-mint. One line each, so the re-mint reads them here (COBIx, #5555)."""
    codes = json.loads(read(CODES))["disciplines"]
    out = []
    for cid, _, name, kind in rows:
        code = (codes.get(name) or {}).get("canonical_subj4")
        if kind == "single" and code != cid.split(" ")[0]:
            out.append({"mid": cid, "to_subject": name, "to_code": code})
    return out


def build(out, date, what, rows, sources, filer, note, extra=None):
    """The three files of one batch of rulings. rows: (course_id, field, value, cohort, word); word is what the ruling said."""
    body = ",\n".join("  (%s, %s, %s, %s)" % (lit(c), lit(f), lit(v), lit(who)) for c, f, v, who, _ in rows)
    md5 = hashlib.md5(body.encode("utf-8")).hexdigest()
    count, cohorts = {}, []
    for _, f, _, who, word in rows:
        count.setdefault(f, {}).setdefault(word, 0)
        count[f][word] += 1
        if who not in cohorts:
            cohorts.append(who)
    words = "; ".join("%s %s" % (f, ", ".join("%s %d" % (k, n) for k, n in sorted(c.items()))) for f, c in sorted(count.items()))
    sql = """-- declared-rows: public.kb_curation %d
-- The rulings of %s on %s, as kb_curation rows: %s.
-- Written by %s from %s; rows md5 %s.
-- INSERT only, ON CONFLICT DO NOTHING, cohort %s. A row a person saved first stands, and the exact count then
-- rolls the whole file back with nothing written; refile from a fresh read.
-- %s
-- Merging this file applies nothing: a later one-line pull request names it in kb/migrations/.apply (supabase-migrate.yml).
-- Privacy (Rule 10 a3): a college, a course code, a title and a course number per row; no student or staff detail.
-- RECEIPT: %s_receipt.json
-- ROLLBACK: %s_rollback.sql

insert into public.kb_curation (course_id, field, value, reviewer_email) values
%s
on conflict do nothing;
""" % (len(rows), date, what, words, filer, " and ".join(sources), md5, ", ".join(cohorts), note, out, out, body)
    back = """-- declared-rows: public.kb_curation %d
-- Rollback of %s.sql. Read live first (docs/reference/data_write_rollback.md) and set the count to the rows this will
-- touch. It takes out this file's cohort only (%s); a row a person saved since under the same key carries that
-- person's address and stays.
delete from public.kb_curation
 where reviewer_email in (%s)
   and field in (%s);
""" % (len(rows), out, ", ".join(cohorts), ", ".join(lit(c) for c in cohorts), ", ".join(lit(f) for f in sorted(count)))
    receipt = {"_what": "Receipt for %s.sql: the rulings of %s on %s." % (out, date, what), "migration": out + ".sql", "rollback": out + "_rollback.sql",
               "filer": filer, "source_csv": sources, "table": "public.kb_curation", "cohort_reviewer_email": cohorts, "decided_at": date,
               "rows": len(rows), "by_field": count, "rows_md5": md5, "before_values": "none: INSERT only", "status": "built, not applied"}
    receipt.update(extra or {})
    return {out + ".sql": sql, out + "_rollback.sql": back, out + "_receipt.json": json.dumps(receipt, ensure_ascii=False, indent=2) + "\n"}


def files():
    folds, subjects = fold_rows(), subject_rows()
    R = [(c, f, json.dumps(v, ensure_ascii=False), COHORT, v["ruling"]) for c, f, v in folds] + [(c, f, v, SUBJECT_COHORT, k) for c, f, v, k in subjects]
    return build(OUT, "2026-12-26", "the Courses card", R, [CSV, SUBJECTS], "kb/_file_courses_dec26.py",
                 "A retire is recorded here. The number itself retires at the next re-mint (docs/coursecontrolnumber_remint.md).",
                 {"remint_inputs": {"retires": sorted(v["mid"] for _, f, v in folds if f == "cid_pattern_fold_retire" and v["ruling"] == "retire"),
                                    "singles_under_another_code": remint_inputs(subjects)}})


def main(argv, build_files=files):
    bad = []
    for path, text in build_files().items():
        if "--check" in argv:
            have = read(path) if os.path.exists(os.path.join(ROOT, path)) else ""
            if path.endswith("_receipt.json") and have:   # the receipt gains its read-back after the apply
                a, b = json.loads(have), json.loads(text)
                same = all(a.get(k) == b[k] for k in b if k != "status")
            else:
                same = have == text
            if not same:
                bad.append(path)
        else:
            with open(os.path.join(ROOT, path), "w", encoding="utf-8") as f:
                f.write(text)
            print("wrote", path)
    for path in bad:
        print("differs from the rulings file:", path)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
