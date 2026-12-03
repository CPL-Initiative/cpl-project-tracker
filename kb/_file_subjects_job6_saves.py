#!/usr/bin/env python3
"""File Subjects job 6 (Subject titles to check, all 130 codes on #commons/subjects/disagree, plus the four codes already
out of the view) as kb_curation rows (S771): the forward SQL, its rollback and its receipt.

WHY. Sam approved the whole batch as recommended at 12:36 PM PT on 2026-12-03 (relayed by COBIx;
d-subjects-job6-approved-sam-2026-12-03), the warning rows and the probable COCI error rows included. The approved
note is committed verbatim at docs/notes/subjects-job6-2026-12-03.md; kb/reference/subjects_job6_2026-12-03.csv holds
it one row per code, and this filer reads nothing else to write the SQL:
  section A  17 codes ruled one by one, and 4 already out of the view (GEOGR, HUMAN, ART, H ED: common code only);
  section B  113 rows, all kept as recommended.
Each row is a person's decision: decided_by Sam, decided_at 2026-12-03.

THE KEY. SUBJ:<slug>|<local code>|<band>, field subject_decision (S701's shape). The band follows bandOf() in
commons_subjects.js: credit where COCI lists a credit course, whole where it lists none, and for a noncredit-only code
nc:<the dominant category's slug> (kb/subject_decisions.py dominant), which is where the page and the build read a
noncredit-only code's title and common code. The CSV's band_rule column says why each band was chosen. Two cases
cannot use the dominant category, because kb/subject_decisions.py refuses a common code there:
  - the dominant category is Workforce Preparation, which has no common code (MQ in
    kb/_build_noncredit_subject_titles.py): the row is filed on the category whose noncredit common code is the one
    Sam approved (VOCE -> short-term-vocational, BSKL -> elementary-and-secondary-basic-skills);
  - COCI gives the code's courses no category: the row is filed on the band of the person's one existing noncredit
    save for the code, else on the category of the approved common code, else (a title with no common code) on
    nc:uncategorized, which takes a title only.

THE VALUE. {"local_title", "common_code" (left out where the note says "common blank" or the row saves a common code
only), "title_generated" (true for every [generated] title; the Generated chip reads exactly this key), "decided_by",
"decided_at", "source", and "note" for the retired and probable COCI error rows}.

REFUSED (the build stops; nothing is written): a key whose parts disagree with its row; two rows on one key; a band
other than credit, whole or nc:<a listed slug>; a common code neither kb/discipline_canonical_subj4.json nor the
per-language chips hold (kb/subject_decisions.py canonical and language codes); a common code on a noncredit category
that has none (Workforce Preparation, nc:uncategorized); a row with neither a title nor a common code; a
title_generated other than true or false. A row the CSV flags (a code it could not place) is printed and left out of
the SQL, never dropped quietly; the header counts it. Three are flagged: kb/subject_decisions.py base_code folds a save
onto another code, and there it would change that code's common code, which Sam did not rule (Glendale AD ST onto ADST,
ADDS -> COUN on 13 courses; LATTC DEISLTK and DIESEL onto DIESLTK, AUTO -> DIES on 38 courses and their mint routing).
The three filed saves a fold carries (Hancock GEOGR -> GEOG, HUMAN -> HUSV, LATTC HLTHHOC -> HLTHOCC) name the code the
folded code already reads (tests/subjects_job6_saves_test.py pins it).

THE FILING. Rule 10: INSERT only, ON CONFLICT (course_id, field) DO NOTHING, under one cohort, subjects-s771@bot,
declared `-- declared-rows: public.kb_curation <N> max` (an add-only load: any count from 0 to N loads). A key a
person saved first keeps their row, and the runner's apply receipt names it as skipped with its reason; the committed
receipt lists the keys expected to skip, read from kb/status/subject_decisions.json when it was written (--receipt).
The rollback deletes that cohort's subject_decision rows and nothing else. No clock is read; the same CSV writes the
same bytes.

  python3 kb/_file_subjects_job6_saves.py             write the SQL and the rollback from the committed CSV
  python3 kb/_file_subjects_job6_saves.py --receipt   also rewrite the receipt (reads kb/status/subject_decisions.json)
  python3 kb/_file_subjects_job6_saves.py --check     exit 1 if either SQL file differs from what the CSV gives
"""
import csv
import glob
import json
import os
import sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import subject_decisions as sd  # noqa: E402
from _file_subjects_college_saves import dumps, rows_md5, sql_text  # noqa: E402  (S761's helpers, one copy)

CSV = "kb/reference/subjects_job6_2026-12-03.csv"
NOTE = "docs/notes/subjects-job6-2026-12-03.md"
CANONICAL = "kb/discipline_canonical_subj4.json"
STATUS = "kb/status/subject_decisions.json"
FORWARD = "kb/migrations/2026-12-03_s771_subjects_job6_saves.sql"
ROLLBACK = "kb/migrations/2026-12-03_s771_subjects_job6_saves_rollback.sql"
RECEIPT = "kb/migrations/2026-12-03_s771_subjects_job6_saves_receipt.json"
APPLY_GLOB = "kb/receipts/migration_s771_subjects_job6_saves_*.json"
COHORT = "subjects-s771@bot"
FIELD = sd.FIELD
DECIDED_BY, DECIDED_AT = "Sam", "2026-12-03"
SOURCE = "Sam's approval of 12:36 PM PT, 2026-12-03 (relayed by COBIx); %s" % NOTE
CHANGES = ("keep", "set", "change", "blank")


def read_json(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return json.load(f)


def read_csv(rel=CSV):
    with open(os.path.join(ROOT, rel), encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def common_codes():
    """The common codes a save may name: the canonical SUBJs and the per-language codes (kb/subject_decisions.py)."""
    canon = {v.get("canonical_subj4") for v in read_json(CANONICAL).get("disciplines", {}).values()} - {None}
    return canon | sd.language_codes(ROOT)


def refuse(why):
    raise SystemExit("REFUSED: " + why)


def key_of(r):
    return "%s%s|%s|%s" % (sd.PREFIX, r["slug"], r["code"], r["band"])


def plan(rows=None):
    """(filed, flagged): one kb_curation row per placed code, in the CSV's order, and the CSV rows the CSV flags."""
    rows = read_csv() if rows is None else rows
    allowed = common_codes()
    slugs = sd.read_slugs(ROOT)                 # {category slug: category}
    nc_codes = sd.nc_codes_table()              # {category: its common code or None}
    out, flagged, seen = [], [], set()
    for r in rows:
        if (r.get("flag") or "").strip():
            flagged.append(r)
            continue
        cid = key_of(r)
        k = sd.parse_key(cid)
        if not k or (k[0], k[1], k[2]) != (r["slug"], r["code"], r["band"]):
            refuse("%s does not read as SUBJ:<slug>|<code>|<band> matching its row" % cid)
        if cid in seen:
            refuse("two rows give the key %s" % cid)
        seen.add(cid)
        band, common, title = k[2], (r.get("common_code") or "").strip().upper(), (r.get("local_title") or "").strip()
        if band not in sd.BANDS and not band.startswith(sd.NC_PREFIX):
            refuse("%s: the band %s is not credit, whole or nc:<category>" % (cid, band))
        if band.startswith(sd.NC_PREFIX):
            cat = slugs.get(band[len(sd.NC_PREFIX):])
            if not cat:
                refuse("%s: %s is not a listed noncredit category" % (cid, band))
            if common and not nc_codes.get(cat):
                refuse("%s: the noncredit category %s has no common subject code, so it takes a title only" % (cid, cat))
        if common and common not in allowed:
            refuse("%s: %r is not a canonical SUBJ in %s nor a per-language code" % (cid, common, CANONICAL))
        if not common and not title:
            refuse("%s: the row holds neither a local title nor a common subject code" % cid)
        gen = (r.get("title_generated") or "").strip().lower()
        if gen not in ("true", "false"):
            refuse("%s: title_generated is %r, not true or false" % (cid, r.get("title_generated")))
        if (r.get("change") or "") not in CHANGES:
            refuse("%s: the change %r is not one of %s" % (cid, r.get("change"), ", ".join(CHANGES)))
        value = {"title_generated": gen == "true", "decided_by": DECIDED_BY, "decided_at": DECIDED_AT, "source": SOURCE}
        if title:
            value["local_title"] = title
        if common:
            value["common_code"] = common
        if (r.get("note") or "").strip():
            value["note"] = r["note"].strip()
        out.append({"course_id": cid, "field": FIELD, "value": dumps(value), "item": r["item"], "slug": k[0],
                    "code": k[1], "band": band, "common_code": common or None, "local_title": title or None,
                    "title_generated": gen == "true", "change": r["change"]})
    return out, flagged


def band_kind(band):
    return "noncredit" if band.startswith(sd.NC_PREFIX) else band


def render(rows, flagged, use_receipt=True):
    n = len(rows)
    by_band = Counter(band_kind(r["band"]) for r in rows)
    by_change = Counter(r["change"] for r in rows)
    sections = Counter(r["item"][0] for r in rows)
    head = [
        "-- declared-rows: public.kb_curation %d max" % n,
        "-- Subjects job 6 (Subject titles to check): the batch Sam approved at 12:36 PM PT on 2026-12-03 (relayed by",
        "-- COBIx; d-subjects-job6-approved-sam-2026-12-03), as kb_curation rows (S771).",
        "-- Written by kb/_file_subjects_job6_saves.py from %s (the note %s):" % (CSV, NOTE),
        "-- %d rows (section A %d, section B %d), rows md5 %s; %d CSV rows flagged and left out." % (
            n, sections.get("A", 0), sections.get("B", 0), rows_md5(rows), len(flagged)),
        "-- By band: %s. By common code: %s." % (
            ", ".join("%s %d" % (b, by_band.get(b, 0)) for b in ("credit", "whole", "noncredit")),
            ", ".join("%s %d" % (c, by_change.get(c, 0)) for c in CHANGES)),
        "-- Each row is subject_decision on SUBJ:<slug>|<code>|<band>, decided_by Sam, decided_at %s, with" % DECIDED_AT,
        "-- title_generated true for every [generated] title. No M-ID is re-minted.",
        "-- Rule 10: INSERT only, ON CONFLICT (course_id, field) DO NOTHING, under one cohort, reviewer_email %s." % COHORT,
        "-- An add-only load declares a max: any count from 0 to %d loads. A key a person saved first keeps their row" % n,
        "-- (a person's save stands), and the runner's apply receipt names it as skipped, with its reason; the committed",
        "-- receipt lists the keys expected to skip. Rows past the max would go to public.load_overflow.",
        "-- Applies from main through kb/migrations/.apply (supabase-migrate.yml) once the PR merges.",
        "-- Privacy (Rule 10 a3): a college slug, a subject code, a title and a common code per row, and the cohort id;",
        "-- no student or staff detail. kb/governance_surface_map.json maps subject_decision to DR-25.",
        "-- RECEIPT: %s" % RECEIPT,
        "-- ROLLBACK: %s" % ROLLBACK,
        "",
        "insert into public.kb_curation (course_id, field, value, reviewer_email) values",
    ]
    vals = ["  (%s, %s, %s, %s)" % (sql_text(r["course_id"]), sql_text(r["field"]), sql_text(r["value"]),
                                    sql_text(COHORT)) for r in rows]
    body = ",\n".join(vals) + "\non conflict (course_id, field) do nothing;\n"
    tail = ("\n-- Read back (expect cohort_rows %d less the skipped keys the apply receipt names):\n"
            "select json_build_object('cohort_rows', count(*),\n"
            "  'titled', count(*) filter (where value like '%%\"local_title\"%%'),\n"
            "  'md5', md5(string_agg(course_id || chr(9) || value, chr(10) order by course_id)))\n"
            "from public.kb_curation where reviewer_email = %s;\n" % (n, sql_text(COHORT)))
    forward = "\n".join(head) + "\n" + body + tail
    loaded, src = applied_count(n) if use_receipt else (n, "%d, the max, until the apply receipt is on main" % n)
    rollback = (
        "-- declared-rows: public.kb_curation %d\n"
        "-- Rollback of %s (S771). Per docs/reference/data_write_rollback.md, read live first and hold out any\n"
        "-- row changed since the apply. Deletes only the cohort's rows, so a row a person saved under the same key\n"
        "-- (their own reviewer_email) stays.\n"
        "-- The declared count is the rows the forward file loaded: %s. Read the cohort's count first\n"
        "-- and set it to that number when a person took one of these rows back since the apply.\n"
        "delete from public.kb_curation where reviewer_email = %s\n"
        "  and field = %s and course_id like 'SUBJ:%%';\n"
        % (loaded, FORWARD, src, sql_text(COHORT), sql_text(FIELD)))
    return forward, rollback


def applied_count(n):
    """The rows the forward file loaded, from the runner's apply receipt on main once it exists; else the max, n."""
    for f in sorted(glob.glob(os.path.join(ROOT, APPLY_GLOB))):
        with open(f, encoding="utf-8") as fh:
            rep = json.load(fh)
        loaded = ((rep.get("load") or rep.get("report") or rep).get("loaded") or {})
        if isinstance(loaded, dict) and loaded:
            v = loaded.get("public.kb_curation", loaded.get("kb_curation", list(loaded.values())[0]))
            return int(v), "%d, the apply receipt's loaded (%s)" % (int(v), os.path.relpath(f, ROOT))
    return n, "%d, the max, until the apply receipt is on main" % n


def outputs(use_receipt=True):
    rows, flagged = plan()
    forward, rollback = render(rows, flagged, use_receipt)
    return {FORWARD: forward, ROLLBACK: rollback}


def current(rel, text):
    """Current when it matches what the CSV gives; the rollback may still carry the max from before the apply
    receipt landed, so the receipt reaching main never turns this red (rerun the filer to take it)."""
    if text == outputs()[rel]:
        return True
    return rel == ROLLBACK and text == outputs(False)[rel]


def receipt(rows, flagged, status=None):
    """The committed receipt: what the file writes, by band and change, and the keys a person's save already holds."""
    status = read_json(STATUS) if status is None else status
    held = {d["key"]: d for d in status.get("decisions") or []}
    skips = []
    for r in rows:
        d = held.get(r["course_id"])
        if not d:
            continue
        why = "a person's save holds the key (%s, %s): common %s, %s" % (
            d.get("who") or "?", d.get("at") or "?", d.get("common_code") or "none",
            ("title %r" % d["local_title"]) if d.get("local_title") else "no title")
        if (d.get("common_code") or None) != r["common_code"]:
            why += "; the approved common code was %s, and the person's save stands" % (r["common_code"] or "blank")
        if r["local_title"] and not d.get("local_title"):
            why += "; the approved title %r does not land" % r["local_title"]
        skips.append({"key": r["course_id"], "item": r["item"], "why": why})
    n = len(rows)
    return {
        "_what": ("Receipt for %s (S771): Subjects job 6, the batch Sam approved at 12:36 PM PT on 2026-12-03 "
                  "(relayed by COBIx), %d kb_curation subject_decision rows under one INSERT-only cohort." % (FORWARD, n)),
        "migration": FORWARD, "rollback": ROLLBACK, "filer": "kb/_file_subjects_job6_saves.py",
        "source_csv": CSV, "source_note": NOTE, "table": "public.kb_curation", "field": FIELD,
        "shape": "INSERT-only cohort, ON CONFLICT (course_id, field) DO NOTHING",
        "cohort_reviewer_email": COHORT,
        "declared_rows": "-- declared-rows: public.kb_curation %d max (an add-only load's ceiling)" % n,
        "decided_by": DECIDED_BY, "decided_at": DECIDED_AT, "status": "not applied",
        "apply_how": ("From main, after the PR merges on a green test and COBIx's No blockers, through "
                      "kb/migrations/.apply (supabase-migrate.yml), which this PR points at the file. Any count from 0 "
                      "to %d loads; the runner's apply receipt (%s) names every skipped key with its reason."
                      % (n, APPLY_GLOB.replace("*", "<run>"))),
        "rows": n, "rows_md5": rows_md5(rows),
        "rows_md5_rule": "md5 of each row's course_id, a tab and its value, joined by newline, in course_id order",
        "by_section": dict(sorted(Counter(r["item"][0] for r in rows).items())),
        "by_band": dict(sorted(Counter(band_kind(r["band"]) for r in rows).items())),
        "by_noncredit_band": dict(sorted(Counter(r["band"] for r in rows if r["band"].startswith(sd.NC_PREFIX)).items())),
        "by_change": {c: sum(1 for r in rows if r["change"] == c) for c in CHANGES},
        "title_generated": {"true": sum(1 for r in rows if r["title_generated"]),
                            "false": sum(1 for r in rows if not r["title_generated"])},
        "with_title": sum(1 for r in rows if r["local_title"]),
        "flagged_not_filed": [{"item": r.get("item"), "slug": r.get("slug"), "code": r.get("code"),
                               "flag": r.get("flag")} for r in flagged],
        "expected_skips_read_from": "%s as committed when this receipt was written" % STATUS,
        "expected_skips": len(skips),
        "expected_loaded": n - len(skips),
        "skips": skips,
        "before_value": ("None: INSERT only. A key a person saved first keeps their row (ON CONFLICT DO NOTHING) and "
                         "is named as skipped on the apply receipt."),
        "undo_all": ("%s: deletes the cohort's subject_decision rows and nothing else; read live first and hold out "
                     "any row changed since the apply." % ROLLBACK),
        "proof": ("select count(*) from public.kb_curation where reviewer_email = '%s'; then the Subjects sync "
                  "(kb/_sync_subject_decisions.py) carries the rows into %s." % (COHORT, STATUS)),
    }


def main(argv):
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
            print("behind %s: %s; run python3 kb/_file_subjects_job6_saves.py" % (CSV, ", ".join(stale)))
            return 1
        print("the S771 Subjects job 6 filing is current")
        return 0
    for rel, text in files.items():
        with open(os.path.join(ROOT, rel), "w", encoding="utf-8") as f:
            f.write(text)
    rows, flagged = plan()
    for r in flagged:
        print("FLAGGED, not filed: %s %s|%s: %s" % (r.get("item"), r.get("slug"), r.get("code"), r.get("flag")))
    if "--receipt" in argv:
        with open(os.path.join(ROOT, RECEIPT), "w", encoding="utf-8") as f:
            json.dump(receipt(rows, flagged), f, ensure_ascii=False, indent=2)
            f.write("\n")
    print("%s and %s written: %d rows, %d flagged, md5 %s" % (FORWARD, ROLLBACK, len(rows), len(flagged),
                                                             rows_md5(rows)))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
