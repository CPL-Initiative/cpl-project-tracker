#!/usr/bin/env python3
"""File the college-level noncredit subject saves of 2026-11-30 as kb_curation rows (S758, Part 7): the forward SQL,
its rollback and the M-ID cards to flag.

WHY. Sam's afternoon note of 2026-11-30, Part 7: stamp each clear-cut noncredit local subject code as a person's
subject_decision dated 2026-11-30, on band nc:<category slug>, so #4008 (rule families) can rebase on them. The note's
own table (377 codes) lives in a COBIx file this repo does not hold, so this script rebuilds the rows from the
committed Subjects file by the note's rule and says where its count differs.

THE RULE (--rebuild writes kb/reference/subjects_nc_saves_2026-11-30.csv from kb/status/local_subject_titles.json):
  a college's code is clear-cut when COCI lists no credit course under it and its noncredit courses sit under exactly
  one COCI noncredit category (a zero count and "(no category in the export)" are not categories), and that category
  has a noncredit MQ discipline with a common code (the file's noncredit_mq: Workforce Preparation has none);
  the code carries a printed local title (the S758 variant that came closest to the note's counts);
  Victor Valley EMC and College of the Sequoias HLTH are left out: their CPR courses move one at a time (CRS: keys),
  never the whole code;
  a code that already carries the proposed common code is skipped, and so is a key a person has already saved;
  the six overrides below are the note's, each with its band the actual category the note names.
The category is the COCI export's Non_Credit_Category, as the Subjects file carries it. No other course field is read.

THE FILING. The CSV is the record once committed: the SQL is written from the CSV, never from a fresh rebuild, so a
nightly change to the Subjects file never moves a committed save. Key SUBJ:<college slug>|<code>|nc:<category slug>,
field subject_decision, value {"common_code", "decided_by", "decided_at", "source"} (no local_title: the codes were
decided, as in S701). Rule 10: INSERT only, ON CONFLICT (course_id, field) DO NOTHING under one cohort,
subjects-nc-s758@bot; the rollback deletes that cohort's subject_decision rows and nothing else. Once applied,
kb/_sync_subject_decisions.py reads them into kb/status/subject_decisions.json like any other save.

M-ID CARDS. A save never re-mints. The script lists each M-ID whose noncredit courses under a saved code carry a
discipline prefix other than the new common code, for the Courses bot (kb/reference/subjects_nc_saves_2026-11-30_mid_flags.csv).

No clock is read; the same inputs write the same bytes.

  python3 kb/_file_nc_subject_saves.py --rebuild   rebuild the CSV from the Subjects file (once, before committing)
  python3 kb/_file_nc_subject_saves.py             write the SQL, rollback and flags from the committed CSV
  python3 kb/_file_nc_subject_saves.py --check     exit 1 if any written file differs from what the CSV gives
"""
import csv
import hashlib
import io
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TITLES = "kb/status/local_subject_titles.json"
DECISIONS = "kb/status/subject_decisions.json"
CANONICAL = "kb/discipline_canonical_subj4.json"
COURSES = "kb/status/subject_courses"
CSV_PATH = "kb/reference/subjects_nc_saves_2026-11-30.csv"
FLAGS = "kb/reference/subjects_nc_saves_2026-11-30_mid_flags.csv"
FORWARD = "kb/migrations/2026-11-30_s758_nc_subject_saves.sql"
ROLLBACK = "kb/migrations/2026-11-30_s758_nc_subject_saves_rollback.sql"
COLUMNS = ["college", "code", "local_title", "existing_common", "new_common", "nc_total", "categories"]
COHORT = "subjects-nc-s758@bot"
PREFIX, FIELD = "SUBJ:", "subject_decision"
DECIDED_AT = "2026-11-30"
SOURCE = ("Sam's afternoon note of 2026-11-30, Part 7 (college-level noncredit saves); rebuilt by "
          "kb/_file_nc_subject_saves.py into %s" % CSV_PATH)
NO_CATEGORY = "(no category in the export)"

# The note's six overrides: (college slug, code) -> (the actual category, the band; the common code saved).
OVERRIDES = {
    ("college_of_the_siskiyous", "HOSP"): ("Courses for Older Adults", "VOCE"),
    ("crafton_hills", "HSE/N"): ("Health & Safety", "VOCE"),
    ("santa_ana", "SAFE"): ("Health & Safety", "VOCE"),
    ("north_orange_continuing_education", "DAN"): ("Health & Safety", "OLAD"),
    ("crafton_hills", "CIS/N"): ("English as a Second Language (ESL)", "VOCE"),
    ("north_orange_continuing_education", "PSYC"): ("Home Economics", "OLAD"),
}
# Course-level CPR moves, never a whole-code save (the morning note's carve-outs).
CARVE_OUTS = {("victor_valley", "EMC"), ("college_of_the_sequoias", "HLTH")}


def read_json(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return json.load(f)


def title_rows():
    t = read_json(TITLES)
    cols = t["columns"]
    out = []
    for c in t["colleges"]:
        for r in c["rows"]:
            row = dict(zip(cols, r))
            row["slug"] = c["slug"]
            out.append(row)
    return t, out


def named_categories(cats):
    return [(c, n) for c, n in (cats or []) if n and c != NO_CATEGORY]


def saved_keys():
    try:
        return {d.get("key") for d in read_json(DECISIONS).get("decisions") or []}
    except OSError:
        return set()


def band_slug(slugs, category):
    s = slugs.get(category)
    if not s:
        raise SystemExit("REFUSED: the category %r has no slug in %s" % (category, TITLES))
    return s


def rebuild():
    """The clear-cut rows, as the CSV's dicts, in college then code order."""
    t, rows = title_rows()
    mq, slugs = t["noncredit_mq"], t["noncredit_slugs"]
    have = saved_keys()
    out = []
    for row in rows:
        k = (row["slug"], row["code"])
        if (row.get("credit_courses") or 0) > 0 or not (row.get("noncredit_courses") or 0) or k in CARVE_OUTS:
            continue
        cats = named_categories(row.get("categories"))
        if k in OVERRIDES:
            category, new = OVERRIDES[k]
        else:
            if len(cats) != 1 or not row.get("printed_name"):
                continue
            category = cats[0][0]
            new = (mq.get(category) or {}).get("common_code")
            if not new:
                continue
        if row.get("common") == new:
            continue
        if key(row["slug"], row["code"], "nc:" + band_slug(slugs, category)) in have:
            continue
        out.append({
            "college": row["slug"], "code": row["code"], "local_title": row.get("printed_name") or "",
            "existing_common": row.get("common") or "", "new_common": new,
            "nc_total": str(row.get("noncredit_courses") or 0),
            "categories": "; ".join("%s: %d" % (c, n) for c, n in (row.get("categories") or [])),
        })
    missing = [k for k in OVERRIDES if not any((r["college"], r["code"]) == k for r in out)]
    if missing:
        raise SystemExit("REFUSED: an override's code is not a noncredit-only row: %s" % missing)
    out.sort(key=lambda r: (r["college"], r["code"]))
    return out


def write_csv(rows):
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=COLUMNS, lineterminator="\n")
    w.writeheader()
    for r in rows:
        w.writerow(r)
    return buf.getvalue()


def read_csv():
    with open(os.path.join(ROOT, CSV_PATH), encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def category_of(r):
    """The band's category: the override's, else the one named category the CSV row carries."""
    k = (r["college"], r["code"])
    if k in OVERRIDES:
        return OVERRIDES[k][0]
    named = [p.rsplit(": ", 1)[0] for p in r["categories"].split("; ") if p and not p.startswith(NO_CATEGORY)]
    if len(named) != 1:
        raise SystemExit("REFUSED: %s %s names %d categories" % (r["college"], r["code"], len(named)))
    return named[0]


def key(slug, code, band):
    if "|" in slug or "|" in code:
        raise ValueError("a key segment may not hold |: %s %s" % (slug, code))
    return PREFIX + slug + "|" + code + "|" + band


def plan(csv_rows=None):
    csv_rows = read_csv() if csv_rows is None else csv_rows
    slugs = read_json(TITLES)["noncredit_slugs"]
    canon = {v.get("canonical_subj4") for v in read_json(CANONICAL).get("disciplines", {}).values()}
    out = []
    for r in csv_rows:
        if r["new_common"] not in canon:
            raise SystemExit("REFUSED: %s is not a canonical SUBJ in %s" % (r["new_common"], CANONICAL))
        cat = category_of(r)
        value = {"common_code": r["new_common"], "decided_by": "Sam", "decided_at": DECIDED_AT, "source": SOURCE}
        out.append({"course_id": key(r["college"], r["code"], "nc:" + band_slug(slugs, cat)), "category": cat,
                    "common_code": r["new_common"], "existing": r["existing_common"],
                    "value": json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))})
    ids = [x["course_id"] for x in out]
    if len(set(ids)) != len(ids):
        raise SystemExit("REFUSED: two saves share a key")
    return out


def rows_md5(rows):
    """md5 of each row's course_id, a tab and its value, joined by newline, in course_id order (S701's digest)."""
    return hashlib.md5("\n".join(r["course_id"] + "\t" + r["value"] for r in sorted(rows, key=lambda r: r["course_id"]))
                       .encode("utf-8")).hexdigest()


def sql_text(s):
    return "'" + s.replace("'", "''") + "'"


def render(rows):
    n = len(rows)
    by = {}
    for r in rows:
        by[r["common_code"]] = by.get(r["common_code"], 0) + 1
    replaced = sum(1 for r in rows if r["existing"])
    head = [
        "-- %d college-level noncredit subject saves as kb_curation rows (S758, Sam's afternoon note of 2026-11-30, Part 7)." % n,
        "-- NOT APPLIED. Sam applies it (a data load waits for Sam); NOT pointed at by kb/migrations/.apply.",
        "-- Written by kb/_file_nc_subject_saves.py from %s (rows md5 %s)." % (CSV_PATH, rows_md5(rows)),
        "-- Key SUBJ:<college>|<local code>|nc:<category slug>, field subject_decision; by common code: %s." %
        ", ".join("%s %d" % (c, by[c]) for c in sorted(by, key=lambda c: (-by[c], c))),
        "-- %d replace a credit common code the subject map gave the row; the save sets the noncredit code, and no M-ID" % replaced,
        "-- is re-minted (the cards to flag: %s)." % FLAGS,
        "-- Rule 10: INSERT only, ON CONFLICT (course_id, field) DO NOTHING, so a row a person saved first stands. One cohort,",
        "-- reviewer_email %s; reviewer_label is generated from it and reads the same cohort id." % COHORT,
        "-- Privacy (Rule 10 a3): a college slug, a subject code and a common code per row, and the cohort id; no student or",
        "-- staff detail. kb/governance_surface_map.json maps field:kb_curation.subject_decision to DR-25.",
        "-- ROLLBACK: %s" % ROLLBACK,
        "insert into public.kb_curation (course_id, field, value, reviewer_email) values",
    ]
    vals = ["  (%s, %s, %s, %s)" % (sql_text(r["course_id"]), sql_text(FIELD), sql_text(r["value"]), sql_text(COHORT))
            for r in sorted(rows, key=lambda r: r["course_id"])]
    body = ",\n".join(vals) + "\non conflict (course_id, field) do nothing;\n"
    tail = ("\n-- Read back (expect %d rows under the cohort; a key a person held first shows its own reviewer):\n"
            "select json_build_object('cohort_rows', count(*) filter (where reviewer_email = %s),\n"
            "  'nc_keys', count(*) filter (where course_id like '%%|nc:%%'),\n"
            "  'md5', md5(string_agg(course_id || chr(9) || value, chr(10) order by course_id)\n"
            "    filter (where reviewer_email = %s)))\n"
            "from public.kb_curation where field = %s and course_id like 'SUBJ:%%';\n"
            % (n, sql_text(COHORT), sql_text(COHORT), sql_text(FIELD)))
    forward = "\n".join(head) + "\n" + body + tail
    rollback = (
        "-- Rollback of %s (S758). Deletes only the cohort's subject_decision rows, so a row a person saved\n"
        "-- under the same key (their own reviewer_email) stays. Per docs/reference/data_write_rollback.md, read live first\n"
        "-- and hold out any row changed since the apply.\n"
        "delete from public.kb_curation where reviewer_email = %s and course_id like 'SUBJ:%%' and field = %s;\n"
        % (FORWARD, sql_text(COHORT), sql_text(FIELD)))
    return forward, rollback


def mid_flags(csv_rows):
    """One line per M-ID whose noncredit courses under a saved code carry a discipline prefix other than the new code."""
    agg = {}
    for r in csv_rows:
        path = os.path.join(ROOT, COURSES, r["college"] + ".json")
        if not os.path.exists(path):
            continue
        d = read_json(os.path.relpath(path, ROOT))
        cols = d["columns"]
        cat = category_of(r)
        for c in d["codes"].get(r["code"], []):
            c = dict(zip(cols, c))
            if c["band"] not in ("N", "E") or not c["mid"]:
                continue
            if (r["college"], r["code"]) not in OVERRIDES and c["category"] != cat:
                continue
            prefix = c["mid"].split()[0]
            if prefix == r["new_common"]:
                continue
            e = agg.setdefault(c["mid"], {"mid": c["mid"], "now": prefix, "saves": set(), "courses": 0})
            e["saves"].add("%s %s -> %s" % (r["college"], r["code"], r["new_common"]))
            e["courses"] += 1
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    w.writerow(["mid", "discipline_prefix_now", "saved_codes", "nc_courses"])
    for m in sorted(agg):
        e = agg[m]
        w.writerow([m, e["now"], " | ".join(sorted(e["saves"])), e["courses"]])
    return buf.getvalue(), len(agg)


def outputs():
    csv_rows = read_csv()
    rows = plan(csv_rows)
    forward, rollback = render(rows)
    flags, _ = mid_flags(csv_rows)
    return {FORWARD: forward, ROLLBACK: rollback, FLAGS: flags}


def main(argv):
    if "--rebuild" in argv:
        rows = rebuild()
        with open(os.path.join(ROOT, CSV_PATH), "w", encoding="utf-8", newline="") as f:
            f.write(write_csv(rows))
        print("%s: %d rows" % (CSV_PATH, len(rows)))
    files = outputs()
    if "--check" in argv:
        stale = []
        for rel, text in files.items():
            try:
                with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
                    if f.read() != text:
                        stale.append(rel)
            except OSError:
                stale.append(rel)
        if stale:
            print("behind %s: %s; run python3 kb/_file_nc_subject_saves.py" % (CSV_PATH, ", ".join(stale)))
            return 1
        print("the noncredit subject saves filing is current")
        return 0
    for rel, text in files.items():
        with open(os.path.join(ROOT, rel), "w", encoding="utf-8") as f:
            f.write(text)
    print("%s, %s, %s written" % (FORWARD, ROLLBACK, FLAGS))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
