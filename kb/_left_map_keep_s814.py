#!/usr/bin/env python3
"""Write the add-only kb_curation load of Sam's keep on all 374 leftover local exhibit titles (S814, 2026-12-15).

Sam's call, relayed in session on 2026-12-15: every local exhibit title in kb/exhibit_left_map.json stays under the
canonical CER title it points to today. 319 of them are still named on a course-credit listing or a Common CR worklist
row, and he does not want any of them disregarded or relabeled. The load records that as one leftover-title decision per
title, the same row the Exhibits List writes for Keep (exhibits.js leftSave):

    course_id = '_LEFT_MAP::' || <the local exhibit title exactly as kb/exhibit_left_map.json keys it>
    field     = 'left_map_decision'
    value     = 'keep'   (the value kb/_apply_left_map.py's plan() accepts, lower case)

under the session cohort left-map-keep-s814@bot, INSERT only, ON CONFLICT (course_id, field) DO NOTHING, so a decision a
person saved first stands. A keep changes no link: kb/_apply_left_map.py applies nothing for it (it only undoes an
earlier Move or Remove), and it edits no local title and no canonical CER title.

    python3 kb/_left_map_keep_s814.py           # write the migration and its rollback from kb/exhibit_left_map.json
    python3 kb/_left_map_keep_s814.py --check   # exit 1 when the committed migration is not what this writes

The titles are pinned by TITLES_SHA256 (the sha256 of the sorted key list as JSON), so the nightly rebuild of
kb/exhibit_left_map.json cannot change what this load names: the write refuses when the file's keys have moved on.
tests/left_map_keep_test.py parses the committed SQL back and checks it against the pin byte for byte.
"""
import argparse
import hashlib
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEFT_MAP = "kb/exhibit_left_map.json"
MIGRATION = "kb/migrations/2026-12-15_s814_left_map_keep_374.sql"
ROLLBACK = "kb/migrations/2026-12-15_s814_left_map_keep_374_rollback.sql"
PREFIX = "_LEFT_MAP::"
FIELD = "left_map_decision"
VALUE = "keep"
COHORT = "left-map-keep-s814@bot"
# kb_curation.reviewer_label is a generated column: a @bot cohort's label is its reviewer_email, which names no person
# (Sam, 2026-12-15: "use neutral language"). The first apply listed the column and Postgres refused the whole insert
# (428C9, supabase-migrate run 49595021348, nothing written), so the insert names four columns and no label.
INSERT_COLUMNS = ("course_id", "field", "value", "reviewer_email")
N = 374
TITLES_SHA256 = "649308533edd8f97bfed35e5fe4b0489f4f43542cc582625e2fbc007d5ee11e3"


def titles_hash(titles):
    return hashlib.sha256(json.dumps(sorted(titles), ensure_ascii=False).encode("utf-8")).hexdigest()


def lit(s):
    """A standard SQL string literal (standard_conforming_strings on: a backslash is itself, a quote is doubled)."""
    return "'" + str(s).replace("'", "''") + "'"


def insert_sql(titles):
    titles = sorted(titles)
    head = [
        "-- declared-rows: public.kb_curation %d max" % len(titles),
        "-- Sam's call, relayed in session on 2026-12-15 (S814): keep all %d local exhibit titles in kb/exhibit_left_map.json" % len(titles),
        "-- under the canonical CER title each points to today. 319 are still named on a course-credit listing or a Common CR",
        "-- worklist row, and he does not want any of them disregarded or relabeled. One leftover-title decision per title, the",
        "-- row the Exhibits List writes for Keep (exhibits.js leftSave): course_id '_LEFT_MAP::' || <local exhibit title exactly",
        "-- as keyed>, field left_map_decision, value keep (kb/_apply_left_map.py's value, lower case).",
        "-- INSERT only, ON CONFLICT (course_id, field) DO NOTHING: a decision a person saved first stands. Add-only.",
        "-- Edits no local exhibit title and no canonical CER title; a keep changes no link (kb/_apply_left_map.py applies",
        "-- nothing for a keep with no earlier Move or Remove). No unclassified assignment, no remint, no retires file.",
        "-- Pre-read (S814 conductor, live, 2026-12-15 14:58Z, Supabase): zero kb_curation rows with course_id like '_LEFT_MAP::%'.",
        "-- Privacy (Rule 10 a3): a local exhibit title per row; no student or staff detail. The Exhibits List's existing write.",
        "-- Written by kb/_left_map_keep_s814.py (titles pinned by sha256 %s)." % titles_hash(titles),
        "-- ROLLBACK: %s" % ROLLBACK,
        "-- RECEIPT: kb/migrations/2026-12-15_s814_left_map_keep_374_receipt.json",
        "",
        "insert into public.kb_curation (%s) values" % ", ".join(INSERT_COLUMNS),
    ]
    rows = ["  (%s, %s, %s, %s)" % (lit(PREFIX + t), lit(FIELD), lit(VALUE), lit(COHORT)) for t in titles]
    tail = [
        "on conflict (course_id, field) do nothing;",
        "",
        "-- Read back (expect %d rows, fewer only where a decision was saved first):" % len(titles),
        "--   select count(*) from public.kb_curation",
        "--   where reviewer_email = '%s' and field = '%s' and course_id like '\\_LEFT\\_MAP::%%';" % (COHORT, FIELD),
    ]
    return "\n".join(head) + "\n" + ",\n".join(rows) + "\n" + "\n".join(tail) + "\n"


def rollback_sql(n):
    return "\n".join([
        "-- declared-rows: public.kb_curation %d" % n,
        "-- Undo of %s (S814). Deletes exactly that load's cohort: the rows it inserted carry" % MIGRATION,
        "-- reviewer_email %s, and a decision a person saved (before or since) carries the person's own address, so it" % COHORT,
        "-- stays. Per docs/reference/data_write_rollback.md, read live first and set the declared count to the cohort's rows",
        "-- (%d if none was skipped on a conflict at the load):" % n,
        "--   select count(*) from public.kb_curation where reviewer_email = '%s' and field = '%s'" % (COHORT, FIELD),
        "--     and course_id like '\\_LEFT\\_MAP::%';",
        "-- A keep changed no link, so nothing in kb/unified_titles.json needs reverting after this.",
        "delete from public.kb_curation",
        " where reviewer_email = '%s' and field = '%s' and course_id like '\\_LEFT\\_MAP::%%';" % (COHORT, FIELD),
        "",
    ])


def current_titles():
    with open(os.path.join(ROOT, LEFT_MAP), encoding="utf-8") as f:
        return sorted(json.load(f)["titles"])


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    titles = current_titles()
    if len(titles) != N or (TITLES_SHA256 != "PIN" and titles_hash(titles) != TITLES_SHA256):
        print("kb/exhibit_left_map.json no longer holds the %d titles this load was written for; the committed migration "
              "stands as written" % N)
        return 0 if a.check else 1
    text = insert_sql(titles)
    path = os.path.join(ROOT, MIGRATION)
    if a.check:
        cur = open(path, encoding="utf-8").read() if os.path.exists(path) else ""
        print(MIGRATION + (" is current" if cur == text else " is STALE"))
        return 0 if cur == text else 1
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    with open(os.path.join(ROOT, ROLLBACK), "w", encoding="utf-8") as f:
        f.write(rollback_sql(len(titles)))
    print("wrote %s (%d rows, titles sha256 %s) and %s" % (MIGRATION, len(titles), titles_hash(titles), ROLLBACK))
    return 0


if __name__ == "__main__":
    sys.exit(main())
