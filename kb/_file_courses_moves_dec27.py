#!/usr/bin/env python3
"""Files the 40 courses that move to the common subject first ruled for each (asked in session December 27; the answer: "Move the 40 courses").

Each was ruled into another common subject on December 26, or at 4:58 AM PT on December 27, and then confirmed in its present subject with its
whole group between 5:30 and 5:38 AM PT. The two files of those rulings left them out and named them on their receipts. This one reads the
list from there, so no course is typed here twice:
  left_out.held_for_a_person            39 courses: a new `discipline` row. It outranks the group confirm, and the group confirm stays.
  left_out.saved_under_another_subject  BUSI M1434, saved on its own as Business: its `discipline` row changes. BUSI M1365 is not one of the
                                        40: it was saved on its own as Interdisciplinary Studies and stays there.

  python3 kb/_file_courses_moves_dec27.py           write the SQL, its rollback and its receipt
  python3 kb/_file_courses_moves_dec27.py --check   fail when a committed file differs from what the receipts say

A row is written only while the live row still reads as it did when the question was put; one changed since leaves the count short, and the exact
count rolls the whole file back. Nothing is applied by the merge.
"""
import hashlib
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _file_courses_dec26 as F  # noqa: E402

RECEIPTS = ["kb/migrations/2026-12-26_s879_courses_rulings_receipt.json", "kb/migrations/2026-12-27_s880_courses_rulings_receipt.json"]
OUT = "kb/migrations/2026-12-27_s880_courses_moves"
COHORT = "cc-subjects-s880b@bot"
STAYS = "BUSI M1365"
CHANGED = {"BUSI M1434": "2026-12-27 13:37:57.179+00"}   # the saved row's own time, read live December 27, 5:15 PM UTC
WORDS = "Move the 40 courses"


def moves():
    """(39 of (course, subject ruled, subject confirmed), 1 of (course, subject ruled, subject saved, saved at))."""
    names = set(json.loads(F.read("kb/reference/mq_disciplines.json"))["disciplines"])
    new, changed = [], []
    for path in RECEIPTS:
        left = json.loads(F.read(path))["left_out"]
        new += [(h["course"], h["ruled"], h["since_confirmed_as"]) for h in left["held_for_a_person"]]
        for s in left["saved_under_another_subject"]:
            if s["course"] == STAYS:
                continue
            changed.append((s["course"], s["ruled"], s["saved"], CHANGED[s["course"]]))
    every = [m[0] for m in new + changed]
    if len(every) != 40 or len(set(every)) != 40 or len(changed) != 1:
        raise SystemExit("not the 40 courses the question named: %d and %d" % (len(new), len(changed)))
    for m in new + changed:
        if m[1] not in names or m[2] not in names or m[1] == m[2]:
            raise SystemExit("not a move between two common subjects: %s" % (m,))
    return sorted(new), changed


def files():
    new, changed = moves()
    body = ",\n".join("  (%s, %s, %s)" % tuple(F.lit(x) for x in m) for m in new)
    cid, to, was, at = changed[0]
    md5 = hashlib.md5((body + "|" + "|".join(changed[0])).encode("utf-8")).hexdigest()
    codes = json.loads(F.read(F.CODES))["disciplines"]
    under = [{"mid": m[0], "to_subject": m[1], "to_code": (codes.get(m[1]) or {}).get("canonical_subj4")} for m in new + changed]
    sql = """-- declared-rows: public.kb_curation 40
-- 40 courses move to the common subject first ruled for each: 39 new discipline rows and 1 changed.
-- Ruled December 26 and 27, 2026; each was then confirmed in its present subject with its whole group (December 27, 5:30 to
-- 5:38 AM PT). Asked which of the two is meant, the person answered "%s" (December 27, 9:11 AM PT).
-- Written by %s from the receipts of the two files of rulings; rows md5 %s.
-- The 39: INSERT, ON CONFLICT DO NOTHING, only while the group confirm still names the subject it did. The 1: UPDATE, only while
-- the row is the one that was read. A row saved since leaves the count short, and the exact count rolls the whole file back.
-- The group confirms stay: a course's own discipline row outranks them. Cohort %s.
-- A course ruled into another common subject keeps its number until the next re-mint (docs/coursecontrolnumber_remint.md).
-- Merging this file applies nothing: a later one-line pull request names it in kb/migrations/.apply (supabase-migrate.yml).
-- Privacy (Rule 10 a3): a course number and two subject names per row; no student or staff detail.
-- RECEIPT: %s_receipt.json
-- ROLLBACK: %s_rollback.sql

insert into public.kb_curation (course_id, field, value, reviewer_email)
select m.course_id, 'discipline', m.to_subject, %s
  from (values
%s
  ) as m(course_id, to_subject, confirmed_as)
  join public.kb_curation k
    on k.course_id = m.course_id and k.field = 'discipline_bulk_confirm' and k.value = m.confirmed_as
on conflict do nothing;

update public.kb_curation
   set value = %s, reviewer_email = %s, reviewed_at = now()
 where course_id = %s and field = 'discipline' and value = %s
   and reviewed_at = %s::timestamptz;
""" % (WORDS, "kb/_file_courses_moves_dec27.py", md5, COHORT, OUT, OUT, F.lit(COHORT), body, F.lit(to), F.lit(COHORT), F.lit(cid), F.lit(was), F.lit(at))
    back = """-- declared-rows: public.kb_curation 40
-- Rollback of %s.sql. Read live first (docs/reference/data_write_rollback.md) and set the count to the rows this will touch.
-- It takes out this file's 39 rows and gives the changed one its subject back; a row a person saved since carries that person's
-- address and stays. The changed row as it stood, its reviewer and time included, is in the runner's backup table, which the
-- receipt names after the apply.
delete from public.kb_curation
 where reviewer_email = %s and field = 'discipline' and course_id <> %s;

update public.kb_curation
   set value = %s
 where course_id = %s and field = 'discipline' and value = %s and reviewer_email = %s;
""" % (OUT, F.lit(COHORT), F.lit(cid), F.lit(was), F.lit(cid), F.lit(to), F.lit(COHORT))
    receipt = {"_what": "Receipt for %s.sql: 40 courses move to the common subject first ruled for each." % OUT, "migration": OUT + ".sql",
               "rollback": OUT + "_rollback.sql", "filer": "kb/_file_courses_moves_dec27.py", "source_receipts": RECEIPTS, "table": "public.kb_curation",
               "cohort_reviewer_email": [COHORT], "decided_at": "2026-12-27", "decided_in_the_words": WORDS, "rows": 40, "rows_md5": md5,
               "new_rows": [{"course": c, "to": t, "confirmed_as": w} for c, t, w in new],
               "before_values": [{"course": cid, "field": "discipline", "value": was, "reviewed_at": at, "to": to}],
               "stays": {STAYS: "saved on its own as Interdisciplinary Studies; not one of the 40"},
               "remint_inputs": {"singles_under_another_code": [u for u in under if u["to_code"] != u["mid"].split(" ")[0]]},
               "status": "built, not applied"}
    return {OUT + ".sql": sql, OUT + "_rollback.sql": back, OUT + "_receipt.json": json.dumps(receipt, ensure_ascii=False, indent=2) + "\n"}


if __name__ == "__main__":
    sys.exit(F.main(sys.argv[1:], files))
