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

THE FILING. One write per key, in one file, one transaction:
  1. a guarded UPDATE completes the keys a person's save already holds without a title (S771, DECIDED: Sam approved
     these exact titles, so the UPDATE completes his own saves). It adds ONLY local_title, title_generated and a
     title_added block ({by, at, source}) with `value::jsonb || ...`, and only where the stored value still has no
     non-empty local_title, its common_code is the one the committed read gave, and no title_added is there. It never
     writes common_code, reviewer_email or any other key, so CCSF LIS keeps Sam's BSKL and takes its title;
  2. the INSERT files every key under one cohort, subjects-s771@bot, ON CONFLICT (course_id, field) DO NOTHING; the
     keys the UPDATE completed already hold a row, so their INSERT does nothing.
The update set is the receipt's `updates`: the keys kb/status/subject_decisions.json (the committed read of the live
saves; this filer has no live read) showed held when --receipt last ran, each with its before-value. Pinning it in the
receipt keeps --check stable after the apply.

THE DECLARED COUNT. `-- declared-rows: public.kb_curation <N>`, exact: N is the rows filed, since every key takes one
write, an INSERT where no row is there or the guarded UPDATE where a held save has no title. The runner refuses an
UPDATE in a `max` file and a table declared twice (scripts/supabase_migrate.py insert_only, declarations), so the
add-only max cannot carry the UPDATE. The cost: where the live table differs from the committed read (a person saved a
title, changed a common code, or saved one of the inserted keys first), a key takes no write, the count falls short,
and the runner rolls the whole file back with nothing written; refile from a fresh read. The runner's backup net copies
each updated row, byte for byte, into its backup table before the UPDATE (the apply receipt names the table).

The rollback strips the three added keys from the rows this file updated (where the title is still the one it added)
and deletes the cohort's inserts. No clock is read; the same CSV and receipt write the same bytes.

  python3 kb/_file_subjects_job6_saves.py             write the SQL and the rollback from the CSV and the receipt
  python3 kb/_file_subjects_job6_saves.py --receipt   rewrite the receipt first (reads kb/status/subject_decisions.json)
  python3 kb/_file_subjects_job6_saves.py --check     exit 1 if either SQL file differs from what they give
"""
import csv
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


TITLE_ADDED = {"by": COHORT, "at": DECIDED_AT,
               "source": "Sam's approval of 12:36 PM PT, 2026-12-03; %s" % NOTE}
# The guard every UPDATE carries, one clause per line, so the test can name each (tests/subjects_job6_saves_test.py).
GUARD = (
    "k.field = %s" % sql_text(FIELD),
    "k.course_id = v.course_id",
    "coalesce(k.value::jsonb->>'local_title', '') = ''",
    "k.value::jsonb->>'common_code' is not distinct from v.read_common",
    "k.value::jsonb->'title_added' is null",
    "k.reviewer_email is distinct from %s" % sql_text(COHORT),
)


def read_receipt():
    p = os.path.join(ROOT, RECEIPT)
    if not os.path.exists(p):
        return {}
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def held_saves(rows, status):
    """The keys a person's save already holds in the committed read, each with its before-value."""
    held = {d["key"]: d for d in status.get("decisions") or []}
    out = []
    for r in rows:
        d = held.get(r["course_id"])
        if not d:
            continue
        out.append({"course_id": r["course_id"], "item": r["item"],
                    "before": {"common_code": d.get("common_code"), "local_title": d.get("local_title"),
                               "not_a_subject": d.get("not_a_subject"), "who": d.get("who"), "at": d.get("at"),
                               "reviewer_email": None, "value": None},
                    "adds": {"local_title": r["local_title"], "title_generated": r["title_generated"]}})
    return out


def updates_of(rows, rec=None):
    """The guarded UPDATE's rows, from the receipt's pinned update set: each held key whose save has no title and
    whose approved row carries one. [(filed row, before)]"""
    rec = read_receipt() if rec is None else rec
    by = {r["course_id"]: r for r in rows}
    out = []
    for u in rec.get("updates") or []:
        r = by.get(u["course_id"])
        if r and r["local_title"] and not (u["before"].get("local_title") or "").strip():
            out.append((r, u["before"]))
    return sorted(out, key=lambda x: x[0]["course_id"])


def update_sql(ups):
    """One guarded UPDATE over a VALUES list: adds local_title, title_generated and title_added, nothing else."""
    if not ups:
        return ""
    vals = ["    (%s, %s, %s, %s)" % (sql_text(r["course_id"]),
                                     sql_text(b["common_code"]) if b.get("common_code") else "null::text",
                                     sql_text(r["local_title"]), "true" if r["title_generated"] else "false")
            for r, b in ups]
    return ("update public.kb_curation k\n"
            "   set value = (k.value::jsonb || jsonb_build_object('local_title', v.title, 'title_generated', v.gen,\n"
            "                'title_added', %s::jsonb))::text\n"
            "  from (values\n%s\n  ) as v(course_id, read_common, title, gen)\n"
            " where %s;\n" % (sql_text(dumps(TITLE_ADDED)), ",\n".join(vals), "\n   and ".join(GUARD)))


def render(rows, flagged, rec=None):
    n = len(rows)
    ups = updates_of(rows, rec)
    by_band = Counter(band_kind(r["band"]) for r in rows)
    by_change = Counter(r["change"] for r in rows)
    sections = Counter(r["item"][0] for r in rows)
    head = [
        "-- declared-rows: public.kb_curation %d" % n,
        "-- Subjects job 6 (Subject titles to check): the batch Sam approved at 12:36 PM PT on 2026-12-03 (relayed by",
        "-- COBIx; d-subjects-job6-approved-sam-2026-12-03), as kb_curation rows (S771).",
        "-- Written by kb/_file_subjects_job6_saves.py from %s (the note %s)" % (CSV, NOTE),
        "-- and the update set pinned in %s:" % RECEIPT,
        "-- %d keys (section A %d, section B %d), rows md5 %s; %d CSV rows flagged and left out." % (
            n, sections.get("A", 0), sections.get("B", 0), rows_md5(rows), len(flagged)),
        "-- By band: %s. By common code: %s." % (
            ", ".join("%s %d" % (b, by_band.get(b, 0)) for b in ("credit", "whole", "noncredit")),
            ", ".join("%s %d" % (c, by_change.get(c, 0)) for c in CHANGES)),
        "-- One write per key, exact count %d: %d guarded UPDATEs complete a person's held save that has no title, and" % (
            n, len(ups)),
        "-- %d INSERTs file the rest under one cohort, reviewer_email %s, ON CONFLICT DO NOTHING." % (n - len(ups), COHORT),
        "-- The UPDATE adds only local_title, title_generated and title_added (S771, DECIDED: Sam approved these titles,",
        "-- so it completes his own saves), and only where the row still has no title, its common_code is the one the",
        "-- committed read gave (kb/status/subject_decisions.json), and no title_added is there. It never writes",
        "-- common_code or reviewer_email. A max cannot carry an UPDATE (scripts/supabase_migrate.py), so the count is",
        "-- exact: where the live table differs from the committed read, a key takes no write and the runner rolls the",
        "-- whole file back with nothing written; refile from a fresh read. The runner's backup table holds each updated",
        "-- row's before-value byte for byte.",
        "-- Applies from main through kb/migrations/.apply (supabase-migrate.yml) once the PR merges.",
        "-- Privacy (Rule 10 a3): a college slug, a subject code, a title and a common code per row, and the cohort id;",
        "-- no student or staff detail. kb/governance_surface_map.json maps subject_decision to DR-25.",
        "-- RECEIPT: %s" % RECEIPT,
        "-- ROLLBACK: %s" % ROLLBACK,
        "",
    ]
    vals = ["  (%s, %s, %s, %s)" % (sql_text(r["course_id"]), sql_text(r["field"]), sql_text(r["value"]),
                                    sql_text(COHORT)) for r in rows]
    body = (update_sql(ups) + "\ninsert into public.kb_curation (course_id, field, value, reviewer_email) values\n"
            + ",\n".join(vals) + "\non conflict (course_id, field) do nothing;\n")
    tail = ("\n-- Read back (expect cohort_rows %d and completed %d):\n"
            "select json_build_object('cohort_rows', count(*) filter (where reviewer_email = %s),\n"
            "  'completed', count(*) filter (where value like '%%\"title_added\"%%' and value like '%%%s%%'))\n"
            "from public.kb_curation where field = %s and course_id like 'SUBJ:%%';\n"
            % (n - len(ups), len(ups), sql_text(COHORT), COHORT, sql_text(FIELD)))
    forward = "\n".join(head) + "\n" + body + tail
    strip = ""
    if ups:
        strip = ("update public.kb_curation k\n"
                 "   set value = (k.value::jsonb - 'local_title' - 'title_generated' - 'title_added')::text\n"
                 "  from (values\n%s\n  ) as v(course_id, title)\n"
                 " where k.field = %s and k.course_id = v.course_id\n"
                 "   and k.value::jsonb->'title_added'->>'by' = %s and k.value::jsonb->>'local_title' = v.title;\n"
                 % (",\n".join("    (%s, %s)" % (sql_text(r["course_id"]), sql_text(r["local_title"])) for r, _b in ups),
                    sql_text(FIELD), sql_text(COHORT)))
    rollback = (
        "-- declared-rows: public.kb_curation %d\n"
        "-- Rollback of %s (S771). Per docs/reference/data_write_rollback.md, read live first and hold out any\n"
        "-- row changed since the apply, then set the count to the rows this will touch. It strips the three keys the\n"
        "-- forward file added from the %d rows it completed (where the title is still the one it added), which gives back\n"
        "-- each row's before-value as content (the receipt's updates[].before); the runner's backup table, named in the\n"
        "-- apply receipt (kb/receipts/migration_s771_subjects_job6_saves_<run>.json), holds the byte-exact text. It\n"
        "-- deletes the cohort's %d inserts; a row a person saved under the same key (their own reviewer_email) stays.\n"
        "%s"
        "delete from public.kb_curation where reviewer_email = %s\n"
        "  and field = %s and course_id like 'SUBJ:%%';\n"
        % (n, FORWARD, len(ups), n - len(ups), strip, sql_text(COHORT), sql_text(FIELD)))
    return forward, rollback


def outputs(rec=None):
    rows, flagged = plan()
    forward, rollback = render(rows, flagged, rec)
    return {FORWARD: forward, ROLLBACK: rollback}


def current(rel, text):
    """Current when it matches what the CSV and the receipt's pinned update set give."""
    return text == outputs()[rel]


def receipt(rows, flagged, status=None):
    """The committed receipt: what the file writes, by band and change, and the held keys the UPDATE completes, each
    with its before-value from the committed read."""
    status = read_json(STATUS) if status is None else status
    held = held_saves(rows, status)
    n = len(rows)
    skips = []
    for h in held:
        b, r = h["before"], [x for x in rows if x["course_id"] == h["course_id"]][0]
        why = "a person's save holds the key (%s, %s): common %s, %s" % (
            b.get("who") or "?", b.get("at") or "?", b.get("common_code") or "none",
            ("title %r" % b["local_title"]) if b.get("local_title") else "no title")
        if (b.get("common_code") or None) != r["common_code"]:
            why += "; the approved common code was %s, and the person's save stands" % (r["common_code"] or "blank")
        why += ("; the INSERT does nothing and the guarded UPDATE adds the approved title %r" % r["local_title"]
                if r["local_title"] and not b.get("local_title") else "; nothing to add")
        skips.append({"key": h["course_id"], "item": h["item"], "why": why})
    rec = {"updates": [h for h in held if h["adds"]["local_title"] and not (h["before"].get("local_title") or "")]}
    ups = updates_of(rows, rec)
    return {
        "_what": ("Receipt for %s (S771): Subjects job 6, the batch Sam approved at 12:36 PM PT on 2026-12-03 "
                  "(relayed by COBIx): %d kb_curation subject_decision keys, one write each: %d guarded UPDATEs that "
                  "add the approved title to a person's held save, and %d INSERTs under one cohort."
                  % (FORWARD, n, len(ups), n - len(ups))),
        "migration": FORWARD, "rollback": ROLLBACK, "filer": "kb/_file_subjects_job6_saves.py",
        "source_csv": CSV, "source_note": NOTE, "table": "public.kb_curation", "field": FIELD,
        "shape": ("guarded UPDATE (adds local_title, title_generated, title_added only) on the held keys, then an "
                  "INSERT-only cohort, ON CONFLICT (course_id, field) DO NOTHING"),
        "cohort_reviewer_email": COHORT,
        "declared_rows": ("-- declared-rows: public.kb_curation %d (exact: one write per key; a max may not carry an "
                          "UPDATE, scripts/supabase_migrate.py insert_only)" % n),
        "decided": ("S771 DECIDED: Sam approved these exact titles at 12:36 PM PT on 2026-12-03, so the UPDATE completes "
                    "his own saves and overrides none; common_code is never written (CCSF LIS keeps his BSKL)."),
        "decided_by": DECIDED_BY, "decided_at": DECIDED_AT, "status": "not applied",
        "apply_how": ("From main, after the PR merges on a green test and COBIx's No blockers, through "
                      "kb/migrations/.apply (supabase-migrate.yml), which this PR points at the file. The count is exact: "
                      "a key that takes no write (the live table moved since the committed read) rolls the whole file "
                      "back with nothing written; refile from a fresh read."),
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
        "expected_updated": len(ups),
        "skips": skips,
        "before_value": ("Each updated row's before-value is in updates[].before, derived from %s (the committed read "
                         "of the live saves; the filer has no live database read): common_code, local_title, who and at. "
                         "The raw value text and reviewer_email are not in that read (null here); the runner's backup "
                         "table, named in the apply receipt, holds each updated row byte for byte. The UPDATE's guard "
                         "makes a stale before-value harmless: a row whose title or common code moved takes no write, "
                         "and the exact count then stops the apply." % STATUS),
        "updates": rec["updates"],
        "undo_all": ("%s: strips local_title, title_generated and title_added from the updated rows (where the title is "
                     "still the one added) and deletes the cohort's inserts; read live first and hold out any row "
                     "changed since the apply." % ROLLBACK),
        "proof": ("the read-back select at the end of %s; then the Subjects sync (kb/_sync_subject_decisions.py) carries "
                  "the rows into %s." % (FORWARD, STATUS)),
    }


def main(argv):
    rows, flagged = plan()
    if "--receipt" in argv:
        with open(os.path.join(ROOT, RECEIPT), "w", encoding="utf-8") as f:
            json.dump(receipt(rows, flagged), f, ensure_ascii=False, indent=2)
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
            print("behind %s: %s; run python3 kb/_file_subjects_job6_saves.py" % (CSV, ", ".join(stale)))
            return 1
        print("the S771 Subjects job 6 filing is current")
        return 0
    for rel, text in files.items():
        with open(os.path.join(ROOT, rel), "w", encoding="utf-8") as f:
            f.write(text)
    for r in flagged:
        print("FLAGGED, not filed: %s %s|%s: %s" % (r.get("item"), r.get("slug"), r.get("code"), r.get("flag")))
    print("%s and %s written: %d keys, %d guarded updates, %d flagged, md5 %s" % (
        FORWARD, ROLLBACK, len(rows), len(updates_of(rows)), len(flagged), rows_md5(rows)))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
