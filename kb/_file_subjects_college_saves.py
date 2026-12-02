#!/usr/bin/env python3
"""File the Subjects college saves Sam approved at 12:36 PM PT on 2026-12-01 (relayed by COBIx) as kb_curation rows
(S761): the forward SQL and its rollback.

WHY. Sam's approval covers three groups, each committed as the CSV it was approved from and read from nowhere else:
  kb/reference/subjects_held_saves_2026-12-01.csv         the 24 held-code college saves (first called 2026-11-30,
                                                           reconfirmed 2026-12-01), Berkeley City MM/DI's credit /
                                                           noncredit split, and three Hancock PHTO course moves
  kb/reference/subjects_nc_splits_2026-12-01.csv          54 credit / noncredit splits, filed on the noncredit band only
  kb/reference/subjects_nc_near_clear_cut_2026-12-01.csv  65 near clear-cut noncredit saves, filed on the named band

A college save is terminal: it outranks a statewide filing, a family rule, a COBI pick and the subject map
(kb/subject_decisions.py resolve). Each row is a person's decision: decided_by Sam, decided_at 2026-12-01.

THE KEYS. The shapes main already stores:
  SUBJ:<slug>|<local code>|<band>      field subject_decision, value {common_code, decided_at, decided_by, source}
                                       (S701's shape; band credit, or nc:<slug> from kb/status/noncredit_categories.json)
  CRS:<slug>|<local code>|<number>     field course_subject_decision, value {band, common_code, decided_at, decided_by,
                                       from_mid, source, title} (the Subjects panel's course move, S705)
The 54 splits and the 65 file nc: bands only, the way S758 filed Cerro Coso EDUC: "Cerro Coso EDUC is saved on its
noncredit band only (its credit course C170 is untouched, as every nc: key is)." A split's credit_keeps column records
the credit side's current common code and files nothing.

REFUSED (the build stops; nothing is written):
  - a split or near clear-cut row on a band other than nc:<a listed slug>, or on nc:uncategorized (main refuses a common
    code there: "the noncredit category has no common subject code, so it takes a title only");
  - a Hancock PHTO noncredit-band save: the three noncredit courses move one by one, so the four that already hold PHOT
    M-IDs (7201B PHOT M9004, 7203B PHOT M1142, 7205 PHOT M90BL, 7206 PHOT M90AW) are not re-minted;
  - a course move on a course that holds an M-ID (kb/status/subject_courses/<slug>.json), or on one of the five North
    Orange CE ACAR moves a person filed on 2026-11-24 (they stand; the receipt names them);
  - a common code kb/discipline_canonical_subj4.json does not hold, a noncredit band whose category has no common code,
    a key whose parts disagree with its row, and two rows on one key.

THE FILING. Rule 10: INSERT only, ON CONFLICT (course_id, field) DO NOTHING, under one cohort, subjects-s761@bot. The
header's `-- declared-rows: public.kb_curation <N> max` line is an add-only load's ceiling (Sam, 2:59 PM PT
2026-12-01; the runner since #4061): any count from 0 to N loads, a key a person saved first keeps their row, and the
runner's apply receipt names every skipped key with its reason. The rollback's exact count is the apply receipt's
`loaded` once that receipt is on main (kb/receipts/migration_s761_subjects_college_saves_*.json), else N. The rollback deletes that cohort's subject_decision and course_subject_decision rows and nothing
else. No clock is read; the same inputs write the same bytes.

  python3 kb/_file_subjects_college_saves.py           write the SQL and the rollback from the committed CSVs
  python3 kb/_file_subjects_college_saves.py --check   exit 1 if either file differs from what the CSVs give
"""
import csv
import hashlib
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import subject_decisions as sd  # noqa: E402

HELD_CSV = "kb/reference/subjects_held_saves_2026-12-01.csv"
SPLITS_CSV = "kb/reference/subjects_nc_splits_2026-12-01.csv"
NCC_CSV = "kb/reference/subjects_nc_near_clear_cut_2026-12-01.csv"
CANONICAL = "kb/discipline_canonical_subj4.json"
COURSES = "kb/status/subject_courses"
FORWARD = "kb/migrations/2026-12-01_s761_subjects_college_saves.sql"
ROLLBACK = "kb/migrations/2026-12-01_s761_subjects_college_saves_rollback.sql"
RECEIPT = "kb/migrations/2026-12-01_s761_subjects_college_saves_receipt.json"
COHORT = "subjects-s761@bot"
SUBJ_FIELD, CRS_FIELD = sd.FIELD, sd.COURSE_FIELD
DECIDED_BY, DECIDED_AT = "Sam", "2026-12-01"
APPROVAL = "Sam's approval of 12:36 PM PT, 2026-12-01 (relayed by COBIx)"
GROUPS = ("held_save", "berkeley_split", "course_move", "nc_split", "nc_near_clear_cut")
# The person's course moves this filing must never touch (filed 2026-11-24; the remint gate reads them).
ACAR_MOVES = tuple("CRS:north_orange_continuing_education|ACAR|%s" % n for n in ("100", "101", "105", "106", "107"))
HANCOCK_PHTO = ("allan_hancock", "PHTO")


def read_json(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return json.load(f)


def read_csv(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def canonical_codes():
    return {v.get("canonical_subj4") for v in read_json(CANONICAL).get("disciplines", {}).values()} - {None}


def course_mid(slug, code, number):
    """The M-ID a course holds in kb/status/subject_courses/<slug>.json ('' for none), or None when the file does not
    list the course."""
    path = os.path.join(ROOT, COURSES, slug + ".json")
    if not os.path.exists(path):
        return None
    d = read_json(os.path.join(COURSES, slug + ".json"))
    for c in d["codes"].get(code, []):
        c = dict(zip(d["columns"], c))
        if str(c["number"]) == str(number):
            return c["mid"] or ""
    return None


def dumps(v):
    return json.dumps(v, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def refuse(why):
    raise SystemExit("REFUSED: " + why)


def rows_of(held=None, splits=None, ncc=None):
    """[(group, csv row)] in the three CSVs' order."""
    held = read_csv(HELD_CSV) if held is None else held
    splits = read_csv(SPLITS_CSV) if splits is None else splits
    ncc = read_csv(NCC_CSV) if ncc is None else ncc
    out = [(r["group"], r) for r in held]
    out += [("nc_split", r) for r in splits]
    out += [("nc_near_clear_cut", r) for r in ncc]
    return out


def plan(held=None, splits=None, ncc=None):
    """One kb_curation row per key: course_id, field, value (JSON text), group, slug, code, band, common_code, source."""
    canon = canonical_codes()
    slugs = sd.read_slugs(ROOT)                 # {slug: category}
    slug_of = {c: s for s, c in slugs.items()}  # {category: slug}
    nc_codes = sd.nc_codes_table()              # {category: common code or None}
    out = {}
    for group, r in rows_of(held, splits, ncc):
        if group not in GROUPS:
            refuse("%s: the group %r is not one of %s" % (r.get("key"), group, ", ".join(GROUPS)))
        cid = (r.get("key") or "").strip()
        common = (r.get("common_code") or r.get("noncredit_new_common") or r.get("new_common") or "").strip().upper()
        if common not in canon:
            refuse("%s: %r is not a canonical SUBJ in %s" % (cid, common, CANONICAL))
        if cid in out:
            refuse("two rows give the key %s" % cid)
        source = "%s; %s" % (APPROVAL, {"nc_split": SPLITS_CSV, "nc_near_clear_cut": NCC_CSV}.get(group, HELD_CSV))
        if group == "course_move":
            k = sd.parse_course_key(cid)
            if not k or (k[0], k[1], k[2]) != (r["slug"], r["code"], r["number"]):
                refuse("%s does not read as CRS:<slug>|<code>|<number> matching its row" % cid)
            if cid in ACAR_MOVES:
                refuse("%s is a person's course move of 2026-11-24; it stands" % cid)
            mid = course_mid(k[0], k[1], k[2])
            if mid is None:
                refuse("%s: %s does not list the course" % (cid, COURSES))
            if mid:
                refuse("%s holds the M-ID %s; a course move here never re-mints" % (cid, mid))
            band = (r.get("band") or "").strip()
            if band not in sd.NONCREDIT_MARKS + (sd.CREDIT,):
                refuse("%s: the band %r is not C, N or E" % (cid, band))
            value = {"band": band, "common_code": common, "decided_at": DECIDED_AT, "decided_by": DECIDED_BY,
                     "from_mid": None, "source": source, "title": (r.get("title") or "").strip() or None}
            out[cid] = {"course_id": cid, "field": CRS_FIELD, "value": dumps(value), "group": group, "slug": k[0],
                        "code": k[1], "band": band, "number": k[2], "common_code": common}
            continue
        k = sd.parse_key(cid)
        if not k or (k[0], k[1]) != (r["slug"], r["code"]):
            refuse("%s does not read as SUBJ:<slug>|<code>|<band> matching its row" % cid)
        band = k[2]
        if group == "held_save" or group == "berkeley_split":
            if band != "credit" and not band.startswith(sd.NC_PREFIX):
                refuse("%s: the band %s is not credit or nc:<category>" % (cid, band))
            if band.startswith(sd.NC_PREFIX) and (k[0], k[1]) == HANCOCK_PHTO:
                refuse("%s: Hancock PHTO's noncredit courses move one by one (CRS:), never by band" % cid)
        if group in ("nc_split", "nc_near_clear_cut"):
            if not band.startswith(sd.NC_PREFIX):
                refuse("%s: a %s row files its noncredit band only, never %s" % (cid, group, band))
            want = sd.NC_PREFIX + slug_of.get(r.get("category") or "", "") if group == "nc_near_clear_cut" else None
            if group == "nc_split":
                m = re.fullmatch(r"(.+?) (\d+)", (r.get("categories") or "").strip())
                want = sd.NC_PREFIX + slug_of.get(m.group(1), "") if m else None
            if band != want:
                refuse("%s: the band is not the row's named category (%s)" % (cid, want))
        if band.startswith(sd.NC_PREFIX):
            cat = slugs.get(band[len(sd.NC_PREFIX):])
            if not cat or band == sd.NC_PREFIX + "uncategorized":
                refuse("%s: %s is not a listed noncredit category that takes a common code" % (cid, band))
            if not nc_codes.get(cat):
                refuse("%s: the noncredit category %s has no common subject code" % (cid, cat))
        value = {"common_code": common, "decided_at": DECIDED_AT, "decided_by": DECIDED_BY, "source": source}
        out[cid] = {"course_id": cid, "field": SUBJ_FIELD, "value": dumps(value), "group": group, "slug": k[0],
                    "code": k[1], "band": band, "common_code": common}
    order = {g: i for i, g in enumerate(GROUPS)}
    return sorted(out.values(), key=lambda p: (order[p["group"]], p["course_id"]))


def rows_md5(rows):
    """md5 of each row's course_id, a tab and its value, joined by newline, in course_id order (S701's digest)."""
    return hashlib.md5("\n".join(r["course_id"] + "\t" + r["value"] for r in sorted(rows, key=lambda r: r["course_id"]))
                       .encode("utf-8")).hexdigest()


def sql_text(s):
    return "'" + s.replace("'", "''") + "'"


def counts(rows):
    by = {}
    for r in rows:
        by[r["group"]] = by.get(r["group"], 0) + 1
    return by


def render(rows, use_receipt=True):
    n = len(rows)
    by = counts(rows)
    subj = sum(1 for r in rows if r["field"] == SUBJ_FIELD)
    head = [
        "-- declared-rows: public.kb_curation %d max" % n,
        "-- The Subjects college saves Sam approved at 12:36 PM PT on 2026-12-01 (relayed by COBIx), as kb_curation",
        "-- rows (S761).",
        "-- Written by kb/_file_subjects_college_saves.py from %s, %s and" % (HELD_CSV, SPLITS_CSV),
        "-- %s: %d rows, rows md5 %s." % (NCC_CSV, n, rows_md5(rows)),
        "-- By group: %s." % ", ".join("%s %d" % (g, by.get(g, 0)) for g in GROUPS),
        "-- %d subject_decision rows (SUBJ:<slug>|<code>|<band>) and %d course_subject_decision rows" % (subj, n - subj),
        "-- (CRS:<slug>|<code>|<number>), each decided_by Sam, decided_at %s. The 54 splits and the 65 file the" % DECIDED_AT,
        "-- noncredit band only; no credit band is written for them, and no M-ID is re-minted.",
        "-- Rule 10: INSERT only, ON CONFLICT (course_id, field) DO NOTHING, under one cohort, reviewer_email %s." % COHORT,
        "-- An add-only load declares a max (Sam, 2:59 PM PT, 2026-12-01): any count from 0 to %d loads. A key a" % n,
        "-- person saved first keeps their row (a person's save stands), and the runner's apply receipt names it as",
        "-- skipped, with its reason. Rows past the max would go to public.load_overflow, never to kb_curation.",
        "-- Applies from main through kb/migrations/.apply (supabase-migrate.yml). The PR that adds this file leaves",
        "-- the trigger alone, as S758 did.",
        "-- Privacy (Rule 10 a3): a college slug, a subject code, a course number and title, and a common code per row,",
        "-- and the cohort id; no student or staff detail. kb/governance_surface_map.json maps both fields to DR-25.",
        "-- RECEIPT: %s" % RECEIPT,
        "-- ROLLBACK: %s" % ROLLBACK,
        "",
        "insert into public.kb_curation (course_id, field, value, reviewer_email) values",
    ]
    vals = ["  (%s, %s, %s, %s)" % (sql_text(r["course_id"]), sql_text(r["field"]), sql_text(r["value"]),
                                    sql_text(COHORT)) for r in rows]
    body = ",\n".join(vals) + "\non conflict (course_id, field) do nothing;\n"
    tail = ("\n-- Read back (expect cohort_rows %d, subj_rows %d, crs_rows %d, md5 %s):\n"
            "select json_build_object('cohort_rows', count(*),\n"
            "  'subj_rows', count(*) filter (where field = %s),\n"
            "  'crs_rows', count(*) filter (where field = %s),\n"
            "  'md5', md5(string_agg(course_id || chr(9) || value, chr(10) order by course_id)))\n"
            "from public.kb_curation where reviewer_email = %s;\n"
            % (n, subj, n - subj, rows_md5(rows), sql_text(SUBJ_FIELD), sql_text(CRS_FIELD), sql_text(COHORT)))
    forward = "\n".join(head) + "\n" + body + tail
    loaded, src = applied_count(n) if use_receipt else (n, "%d, the max, until the apply receipt is on main" % n)
    rollback = (
        "-- declared-rows: public.kb_curation %d\n"
        "-- Rollback of %s (S761). Per docs/reference/data_write_rollback.md, read live first and hold out any\n"
        "-- row changed since the apply. Deletes only the cohort's rows, so a row a person saved under the same key\n"
        "-- (their own reviewer_email) stays. The %d North Orange CE ACAR course moves are a person's and are not touched.\n"
        "-- The declared count is the rows the forward file loaded: %s. Read the cohort's count first\n"
        "-- and set it to that number when a person took one of these rows back since the apply.\n"
        "delete from public.kb_curation where reviewer_email = %s\n"
        "  and ((field = %s and course_id like 'SUBJ:%%') or (field = %s and course_id like 'CRS:%%'));\n"
        % (loaded, FORWARD, len(ACAR_MOVES), src, sql_text(COHORT), sql_text(SUBJ_FIELD), sql_text(CRS_FIELD)))
    return forward, rollback


def applied_count(n):
    """The rows the forward file loaded, from the runner's apply receipt on main once it exists; else the max, n."""
    import glob
    for f in sorted(glob.glob(os.path.join(ROOT, "kb", "receipts", "migration_s761_subjects_college_saves_*.json"))):
        with open(f, encoding="utf-8") as fh:
            rep = json.load(fh)
        # The migrate runner writes the add-only report under "load" (kb/receipts/migration_*.json: load.max,
        # load.loaded, load.skipped); an older shape kept it at the top level.
        loaded = ((rep.get("load") or rep.get("report") or rep).get("loaded") or {})
        if isinstance(loaded, dict) and loaded:
            v = loaded.get("public.kb_curation", loaded.get("kb_curation", list(loaded.values())[0]))
            return int(v), "%d, the apply receipt's loaded (%s)" % (int(v), os.path.relpath(f, ROOT))
    return n, "%d, the max, until the apply receipt is on main" % n


def outputs(use_receipt=True):
    forward, rollback = render(plan(), use_receipt)
    return {FORWARD: forward, ROLLBACK: rollback}


def current(rel, text):
    """A file is current when it matches what the CSVs give; the rollback may also still carry the max, from before
    the apply receipt landed, so a receipt reaching main never turns this check red (rerun the filer to take it)."""
    if text == outputs()[rel]:
        return True
    return rel == ROLLBACK and text == outputs(False)[rel]


def main(argv):
    files = outputs()
    if "--check" in argv:
        stale = []
        for rel, text in files.items():
            try:
                with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
                    if not current(rel, f.read()):
                        stale.append(rel)
            except OSError:
                stale.append(rel)
        if stale:
            print("behind the S761 CSVs: %s; run python3 kb/_file_subjects_college_saves.py" % ", ".join(stale))
            return 1
        print("the S761 Subjects college saves filing is current")
        return 0
    for rel, text in files.items():
        with open(os.path.join(ROOT, rel), "w", encoding="utf-8") as f:
            f.write(text)
    rows = plan()
    print("%s and %s written: %d rows %s, md5 %s" % (FORWARD, ROLLBACK, len(rows), json.dumps(counts(rows)),
                                                    rows_md5(rows)))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
