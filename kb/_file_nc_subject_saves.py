#!/usr/bin/env python3
"""File Sam's approved college-level noncredit subject saves of 2026-11-30 as kb_curation rows (S758, Part 7): the
forward SQL, its rollback and the M-ID cards to flag.

WHY. Sam's afternoon note of 2026-11-30, Part 7, and his approved list of 377 saves, posted by COBIx on #4010
(comment 7293130299, Sam's call of 1:55 PM PT). The list is committed as-is at
kb/reference/subjects_nc_saves_2026-11-30.csv and is the only source: nothing here rebuilds it, because the repo's COCI
export cannot reproduce it (North Orange CE DAN and PSYC carry no category there).

THE KEYS. The CSV's college column holds names; each maps to the tracker slug by the Subjects file's college names
(lower case, every run of other characters one space), plus Hartnell, which that file does not list. The band is the
row's actual COCI category, nc:<its slug>, overridden rows included. Three codes take the key the comment names:
Glendale RET is RET S (kb/coci_subject_folds.py), Chabot HEAGFN and HEAGSW are one save under HEAG
(kb/coci_campus_letter.py), and Cerro Coso EDUC is saved on its noncredit band only (its credit course C170 is untouched,
as every nc: key is). Cabrillo TEST is excluded by Sam's ruling (EXCLUDED: a placeholder record, "test test"). So
376 of the 377 rows file 374 keys (Chabot's HEAG, HEAGFN and HEAGSW are one). A TOP code is never read.

THE FILING. Field subject_decision, value {"common_code", "decided_by": "Sam", "decided_at": "2026-11-30", "source"}
(no local_title: codes were decided, as in S701). Rule 10: INSERT only, ON CONFLICT (course_id, field) DO NOTHING under
one cohort, subjects-nc-s758@bot; the rollback deletes that cohort's subject_decision rows and nothing else.

CERRITOS AED. The approved list changes one existing save, SUBJ:cerritos|AED|nc:short-term-vocational, from OLAD to
VOCE; the other AED category saves stand. It is a person's row, so the migration reads its full row image first (the
receipt's before-value), then a guarded UPDATE sets common_code VOCE and adds a "revised" note only where the value
still reads OLAD with no revised note; its rollback line restores OLAD and drops the note under the reverse guard.

LA PIERCE OLD AND CABRILLO TEST (Sam in session, 2026-11-30). Pierce OLD holds a person's save with the title "Older
Adults" and no code; "good to use olad on pierce" makes it a second guarded UPDATE of the same shape (OLAD added, the
title kept), and it is left out of the INSERT. Cabrillo TEST is a placeholder COCI record ("test test is not a subject.
flag and exclude it."): EXCLUDED skips its row, its person's save stands, and the flags file names it for Courses.

M-ID CARDS. A save never re-mints. kb/reference/subjects_nc_saves_2026-11-30_mid_flags.csv lists, for the Courses bot,
each M-ID whose noncredit courses under a saved key carry a discipline prefix other than the new common code, and
each row that replaces a credit common code (the 37).

No clock is read; the same inputs write the same bytes.

  python3 kb/_file_nc_subject_saves.py           write the SQL, rollback and flags from the committed CSV
  python3 kb/_file_nc_subject_saves.py --check   exit 1 if any written file differs from what the CSV gives
"""
import csv
import hashlib
import io
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TITLES = "kb/status/local_subject_titles.json"
CANONICAL = "kb/discipline_canonical_subj4.json"
COURSES = "kb/status/subject_courses"
MEMBERS = "unified_courses_members.js"
CSV_PATH = "kb/reference/subjects_nc_saves_2026-11-30.csv"
FLAGS = "kb/reference/subjects_nc_saves_2026-11-30_mid_flags.csv"
FORWARD = "kb/migrations/2026-11-30_s758_nc_subject_saves.sql"
ROLLBACK = "kb/migrations/2026-11-30_s758_nc_subject_saves_rollback.sql"
COHORT = "subjects-nc-s758@bot"
PREFIX, FIELD = "SUBJ:", "subject_decision"
DECIDED_AT = "2026-11-30"
SOURCE = "Sam's approved noncredit saves of 2026-11-30 (#4010, comment 7293130299); %s" % CSV_PATH

# College names the Subjects file does not list.
EXTRA_SLUGS = {"hartnell college": "hartnell"}
# (slug, the CSV's code) -> the code the key carries (the comment's verified keys).
KEY_CODE = {("glendale_community", "RET"): "RET S", ("chabot", "HEAGFN"): "HEAG", ("chabot", "HEAGSW"): "HEAG"}
# The note's six overrides, as the approved list carries them: (slug, code) -> (actual category, common code).
OVERRIDES = {
    ("college_of_the_siskiyous", "HOSP"): ("Courses for Older Adults", "VOCE"),
    ("crafton_hills", "HSE/N"): ("Health & Safety", "VOCE"),
    ("santa_ana", "SAFE"): ("Health & Safety", "VOCE"),
    ("north_orange_continuing_education", "DAN"): ("Health & Safety", "OLAD"),
    ("crafton_hills", "CIS/N"): ("English as a Second Language (ESL)", "VOCE"),
    ("north_orange_continuing_education", "PSYC"): ("Home Economics", "OLAD"),
}
# The existing save the approved list changes (Pierce OLD, below, is the other guarded update).
AED_KEY = "SUBJ:cerritos|AED|nc:short-term-vocational"
AED_FROM, AED_TO = "OLAD", "VOCE"
# CSV rows that file nothing, each with Sam's words. The CSV stays as approved; the builder skips the row and the
# flags file names the record for the Courses bot as a placeholder (not a real course: never counted or minted).
EXCLUDED = {
    ("cabrillo", "TEST"): "Sam in session, 2026-11-30, about 3:30 PM PT: \"test test is not a subject. flag and exclude "
                          "it.\" The person's save (not a subject) stands untouched.",
}
# Approved keys a person saved first (kb/status/subject_decisions.json at 534cd288), left out of the INSERT. Pierce OLD
# carries the person's title "Older Adults" and no code; Sam ruled in session (2026-11-30, about 3:25 PM PT, "good to
# use olad on pierce"), so a guarded UPDATE adds OLAD and keeps the title.
PERSON_HELD = {"SUBJ:los_angeles_pierce|OLD|nc:courses-for-older-adults"}
PIERCE_KEY = "SUBJ:los_angeles_pierce|OLD|nc:courses-for-older-adults"
PIERCE_TITLE, PIERCE_TO = "Older Adults", "OLAD"
PIERCE_RULING = "Sam in session, 2026-11-30, about 3:25 PM PT: \"good to use olad on pierce\""
PIERCE_BEFORE = {"common_code": None, "local_title": "Older Adults", "who": "a reviewer", "at": "2026-11-26T17:06:54.",
                 "read_from": "kb/status/subject_decisions.json at 9153d04b"}
AED_BEFORE = {"common_code": "OLAD", "local_title": "Adult Education", "who": "a reviewer", "at": "2026-11-22T14:22:11.",
              "read_from": "kb/status/subject_decisions.json at 534cd288"}


def read_json(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return json.load(f)


def fold(s):
    return re.sub(r"[^a-z0-9]+", " ", str(s or "").lower()).strip()


def slug_map():
    m = {fold(c["college"]): c["slug"] for c in read_json(TITLES)["colleges"]}
    m.update(EXTRA_SLUGS)
    return m


def read_csv():
    with open(os.path.join(ROOT, CSV_PATH), encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def category_of(r):
    """The band's category: the CSV's one category, less its course count."""
    m = re.fullmatch(r"(.+?) (\d+)", r["categories"].strip())
    if not m:
        raise SystemExit("REFUSED: %s %s does not name one category: %r" % (r["college"], r["code"], r["categories"]))
    return m.group(1)


def key(slug, code, band):
    if "|" in slug or "|" in code:
        raise ValueError("a key segment may not hold |: %s %s" % (slug, code))
    return PREFIX + slug + "|" + code + "|" + band


def plan(csv_rows=None):
    """One save per key: course_id, slug, code (the key's), csv_codes, category, common_code, existing, nc, value."""
    csv_rows = read_csv() if csv_rows is None else csv_rows
    slugs, names = read_json(TITLES)["noncredit_slugs"], slug_map()
    canon = {v.get("canonical_subj4") for v in read_json(CANONICAL).get("disciplines", {}).values()}
    out = {}
    for r in csv_rows:
        slug = names.get(fold(r["college"]))
        if not slug:
            raise SystemExit("REFUSED: no slug for the college %r" % r["college"])
        if r["new_common"] not in canon:
            raise SystemExit("REFUSED: %s is not a canonical SUBJ in %s" % (r["new_common"], CANONICAL))
        if (slug, r["code"]) in EXCLUDED:
            continue
        cat = category_of(r)
        if cat not in slugs or slugs[cat] == "uncategorized":
            raise SystemExit("REFUSED: %r is not a listed noncredit category" % cat)
        code = KEY_CODE.get((slug, r["code"]), r["code"])
        cid = key(slug, code, "nc:" + slugs[cat])
        if cid in out:
            p = out[cid]
            if p["common_code"] != r["new_common"]:
                raise SystemExit("REFUSED: two rows give %s two common codes" % cid)
            p["csv_codes"].append(r["code"]); p["nc"] += int(r["nc_total"])
            continue
        value = {"common_code": r["new_common"], "decided_by": "Sam", "decided_at": DECIDED_AT, "source": SOURCE}
        out[cid] = {"course_id": cid, "slug": slug, "code": code, "csv_codes": [r["code"]], "category": cat,
                    "common_code": r["new_common"], "existing": r["existing_common"], "nc": int(r["nc_total"]),
                    "value": json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))}
    return [out[k] for k in sorted(out)]


def rows_md5(rows):
    """md5 of each row's course_id, a tab and its value, joined by newline, in course_id order (S701's digest)."""
    return hashlib.md5("\n".join(r["course_id"] + "\t" + r["value"] for r in sorted(rows, key=lambda r: r["course_id"]))
                       .encode("utf-8")).hexdigest()


def sql_text(s):
    return "'" + s.replace("'", "''") + "'"


AED_REVISED = {"from": AED_FROM, "to": AED_TO, "by": "Sam", "on": DECIDED_AT, "source": SOURCE}
PIERCE_REVISED = {"from": None, "to": PIERCE_TO, "by": "Sam", "on": DECIDED_AT, "source": PIERCE_RULING,
                  "kept": "the person's local title " + PIERCE_TITLE}


def render(rows):
    n = len(rows)
    by = {}
    for r in rows:
        by[r["common_code"]] = by.get(r["common_code"], 0) + 1
    replaced = sum(1 for r in rows if r["existing"])
    revised = json.dumps(AED_REVISED, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    pierce_revised = json.dumps(PIERCE_REVISED, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    landed = [r for r in rows if r["course_id"] not in PERSON_HELD]
    head = [
        "-- Sam's approved college-level noncredit saves of 2026-11-30 as kb_curation rows (S758, Part 7; #4010, COBIx's",
        "-- comment 7293130299). NOT APPLIED. Sam applies it (a data load waits for Sam); NOT pointed at by kb/migrations/.apply.",
        "-- Written by kb/_file_nc_subject_saves.py from %s: 377 rows, 376 filed (Cabrillo TEST excluded by" % CSV_PATH,
        "-- Sam's ruling, a placeholder record), %d keys (Chabot HEAG, HEAGFN and HEAGSW are one)," % n,
        "-- rows md5 %s. Key SUBJ:<college>|<local code>|nc:<category slug>, field subject_decision; by common code:" % rows_md5(rows),
        "-- %s." % ", ".join("%s %d" % (c, by[c]) for c in sorted(by, key=lambda c: (-by[c], c))),
        "-- %d replace a credit common code on the Subjects row; no M-ID is re-minted (the cards to flag: %s)." % (replaced, FLAGS),
        "-- Rule 10: INSERT only, ON CONFLICT (course_id, field) DO NOTHING, so a row a person saved first stands. One cohort,",
        "-- reviewer_email %s; reviewer_label is generated from it and reads the same cohort id." % COHORT,
        "-- Steps 2a and 2b are the two guarded UPDATEs of a person's save: Cerritos AED's Short-term Vocational save, OLAD to",
        "-- VOCE (Sam's approved list), and LA Pierce OLD, OLAD added beside the person's title (%s)." % PIERCE_RULING,
        "-- Step 1 reads both before-images for the receipt. Cabrillo TEST files nothing and its person's save (not a",
        "-- subject) stands. Assumes kb_curation.value is text holding JSON (the sync reads it so).",
        "-- Privacy (Rule 10 a3): a college slug, a subject code and a common code per row, and the cohort id; no student or",
        "-- staff detail. kb/governance_surface_map.json maps field:kb_curation.subject_decision to DR-25.",
        "-- ROLLBACK: %s" % ROLLBACK,
        "",
        "-- Step 1. The before-images (copy each into the receipt's before_value_live):",
        "select json_build_object('aed_before', (select to_jsonb(k) - 'reviewer_email' from public.kb_curation k",
        "  where k.course_id = %s and k.field = %s)," % (sql_text(AED_KEY), sql_text(FIELD)),
        "  'pierce_before', (select to_jsonb(k) - 'reviewer_email' from public.kb_curation k",
        "  where k.course_id = %s and k.field = %s));" % (sql_text(PIERCE_KEY), sql_text(FIELD)),
        "",
        "-- Step 2a. AED (expect 1 row; 0 means the save moved since 2026-11-22: stop and read it):",
        "update public.kb_curation k",
        "set value = (jsonb_set(k.value::jsonb, '{common_code}', '\"%s\"') || jsonb_build_object('revised', %s::jsonb))::text"
        % (AED_TO, sql_text(revised)),
        "where k.course_id = %s and k.field = %s" % (sql_text(AED_KEY), sql_text(FIELD)),
        "  and k.value::jsonb->>'common_code' = %s and not (k.value::jsonb ? 'revised')" % sql_text(AED_FROM),
        "returning k.course_id, k.value;",
        "",
        "-- Step 2b. Pierce OLD (expect 1 row; 0 means the save moved since 2026-11-26: stop and read it):",
        "update public.kb_curation k",
        "set value = (k.value::jsonb || jsonb_build_object('common_code', %s, 'revised', %s::jsonb))::text"
        % (sql_text(PIERCE_TO), sql_text(pierce_revised)),
        "where k.course_id = %s and k.field = %s" % (sql_text(PIERCE_KEY), sql_text(FIELD)),
        "  and coalesce(k.value::jsonb->>'common_code', '') = '' and k.value::jsonb->>'local_title' = %s"
        % sql_text(PIERCE_TITLE),
        "  and not (k.value::jsonb ? 'revised')",
        "returning k.course_id, k.value;",
        "",
        "-- Step 3. The %d saves (the %d keys less the %d a person saved first):" % (len(landed), n, n - len(landed)),
        "insert into public.kb_curation (course_id, field, value, reviewer_email) values",
    ]
    vals = ["  (%s, %s, %s, %s)" % (sql_text(r["course_id"]), sql_text(FIELD), sql_text(r["value"]), sql_text(COHORT))
            for r in landed]
    body = ",\n".join(vals) + "\non conflict (course_id, field) do nothing;\n"
    tail = ("\n-- Read back (expect cohort_rows %d, md5 %s, aed_common VOCE, pierce_common OLAD,\n"
            "-- pierce_title Older Adults):\n"
            "select json_build_object('cohort_rows', count(*) filter (where reviewer_email = %s),\n"
            "  'md5', md5(string_agg(course_id || chr(9) || value, chr(10) order by course_id)\n"
            "    filter (where reviewer_email = %s)),\n"
            "  'aed_common', max(value::jsonb->>'common_code') filter (where course_id = %s),\n"
            "  'pierce_common', max(value::jsonb->>'common_code') filter (where course_id = %s),\n"
            "  'pierce_title', max(value::jsonb->>'local_title') filter (where course_id = %s))\n"
            "from public.kb_curation where field = %s and course_id like 'SUBJ:%%';\n"
            % (len(landed), rows_md5(landed), sql_text(COHORT), sql_text(COHORT), sql_text(AED_KEY),
               sql_text(PIERCE_KEY), sql_text(PIERCE_KEY), sql_text(FIELD)))
    forward = "\n".join(head) + "\n" + body + tail
    rollback = (
        "-- Rollback of %s (S758). Per docs/reference/data_write_rollback.md, read live first and hold out any\n"
        "-- row changed since the apply.\n"
        "-- (1) The %d saves: deletes only the cohort's subject_decision rows, so a row a person saved under the same key\n"
        "-- (their own reviewer_email) stays.\n"
        "delete from public.kb_curation where reviewer_email = %s and course_id like 'SUBJ:%%' and field = %s;\n"
        "-- (2) Cerritos AED's Short-term Vocational save back to OLAD, only where the update's note still stands; the\n"
        "-- receipt's before_value is the full image to compare against.\n"
        "update public.kb_curation k set value = (jsonb_set(k.value::jsonb, '{common_code}', '\"%s\"') - 'revised')::text\n"
        "where k.course_id = %s and k.field = %s and k.value::jsonb->>'common_code' = %s\n"
        "  and k.value::jsonb->'revised'->>'to' = %s;\n"
        "-- (3) LA Pierce OLD back to the person's title alone: drops the common code and the note, only where the note\n"
        "-- still stands; compare the receipt's pierce before_value_live (a null common_code reads the same to the sync).\n"
        "update public.kb_curation k set value = (k.value::jsonb - 'common_code' - 'revised')::text\n"
        "where k.course_id = %s and k.field = %s and k.value::jsonb->>'common_code' = %s\n"
        "  and k.value::jsonb->'revised'->>'to' = %s;\n"
        % (FORWARD, len(landed), sql_text(COHORT), sql_text(FIELD), AED_FROM, sql_text(AED_KEY), sql_text(FIELD),
           sql_text(AED_TO), sql_text(AED_TO), sql_text(PIERCE_KEY), sql_text(FIELD), sql_text(PIERCE_TO),
           sql_text(PIERCE_TO)))
    return forward, rollback


def members_courses(college_name, code):
    """(mid, number) for a college's courses under a code, from the M-ID member file: for a college with no course file."""
    path = os.path.join(ROOT, MEMBERS)
    if not os.path.exists(path):
        return []
    s = open(path, encoding="utf-8").read()
    d = json.loads(s[s.index("= {") + 2:s.rstrip().rstrip(";").rindex("}") + 1])
    try:
        ci = d["colleges"].index(college_name)
    except ValueError:
        return []
    out = []
    for mid, rows in d["members"].items():
        for m in rows if isinstance(rows, list) else []:
            n = str(m.get("n") or "")
            if m.get("c") == ci and n.upper().startswith(code.upper() + " "):
                out.append((mid, n))
    return out


def mid_flags(rows, csv_rows):
    """The cards to flag: each M-ID whose noncredit courses under a saved key carry another discipline prefix, and each
    row that replaces a credit common code."""
    names = {fold(r["college"]): r["college"] for r in csv_rows}
    slug_to_name = {v: names.get(k) for k, v in slug_map().items()}
    targets = [(r["course_id"], r["slug"], r["csv_codes"], r["category"], r["common_code"]) for r in rows]
    targets.append((AED_KEY, "cerritos", ["AED"], "Short-term Vocational", AED_TO))
    agg = {}
    for cid, slug, codes, cat, new in targets:
        path = os.path.join(COURSES, slug + ".json")
        found = []
        if os.path.exists(os.path.join(ROOT, path)):
            d = read_json(path)
            cols = d["columns"]
            for code in sorted(set(codes) | {cid.split("|")[1]}):
                ne = [dict(zip(cols, c)) for c in d["codes"].get(code, []) if dict(zip(cols, c))["band"] in ("N", "E")]
                inband = [c for c in ne if c["category"] == cat]
                found += [c["mid"] for c in (inband or ne) if c["mid"]]
        else:
            for code in codes:
                found += [m for m, _ in members_courses(slug_to_name.get(slug) or "", code)]
        for mid in found:
            prefix = mid.split()[0]
            if prefix == new:
                continue
            e = agg.setdefault((mid, new), {"keys": set(), "courses": 0})
            e["keys"].add(cid)
            e["courses"] += 1
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    w.writerow(["kind", "mid_or_key", "now", "new_common", "saved_keys", "nc_courses"])
    for (mid, new) in sorted(agg):
        e = agg[(mid, new)]
        w.writerow(["mid", mid, mid.split()[0], new, " ".join(sorted(e["keys"])), e["courses"]])
    for r in rows:
        if r["existing"]:
            w.writerow(["replacement", r["course_id"], r["existing"], r["common_code"], r["course_id"], r["nc"]])
    for (slug, code) in sorted(EXCLUDED):
        path = os.path.join(COURSES, slug + ".json")
        d = read_json(path) if os.path.exists(os.path.join(ROOT, path)) else {"columns": [], "codes": {}}
        for c in d["codes"].get(code, []):
            c = dict(zip(d["columns"], c))
            w.writerow(["placeholder", c["mid"] or "", "%s %s %s, %s" % (slug, code, c["number"], c["title"]), "",
                        "not a real course: never count or mint it. " + EXCLUDED[(slug, code)], 0])
    return buf.getvalue()


def outputs():
    csv_rows = read_csv()
    rows = plan(csv_rows)
    forward, rollback = render(rows)
    return {FORWARD: forward, ROLLBACK: rollback, FLAGS: mid_flags(rows, csv_rows)}


def main(argv):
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
