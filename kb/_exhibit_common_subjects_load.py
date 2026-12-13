#!/usr/bin/env python3
"""Exhibits production filing, note 2 of 3: the common exhibit subjects, loaded as deltas only.

Sam approved the Exhibits production filing on 2026-12-04 at 5:03 PM PT. Note 1 (the common titles) is live
(#4206, #4208), so this file is keyed by the FINAL common title. The Dec 4 file,
kb/reference/exhibits_production_2026-12-04/common_subjects.csv (2,460 groups), loaded live on 2026-12-05 (receipt
kb/exhibit_subject_out/production/saved_2026-12-05T16-05-38Z.json) and stays as the record of that load.
The loader now reads Sam's Dec 5 workbook (saved 8:24 AM PT):
kb/reference/exhibits_production_2026-12-05/common_subjects.csv, one row per exhibit group (group_id, title,
final_subject_code, final_subject_title, source, exhibit_count, fold_set; fold_set is not read). It is a superset of
the Dec 4 file: 206 new groups (127 "Sam (accepted Exhibits guess)", 79 "Sam") and one changed code (Game Design
Advanced, COMP to ITIS). Rows already written compare equal and are left alone.

WHERE THE SUBJECT LIVES. The Common SUBJ of a credential is the kb_curation row `subj_override` (with its words in
`subj_source`) on `_CREDENTIAL_REVIEW::<title>`, which credential_reference.js and the Exhibits List (listSubj in
exhibits.js) read before any articulation's subject token. This loader writes those two fields and nothing else:
no title, no discipline_override, no local subject code, no kb file that carries local codes.

WHAT IS WRITTEN. Only the deltas.
  - source "existing": never written. Preview and save compare each to the live subj_override (or, with none
    stored, the subject the Catalog reads from the committed articulations) and list every mismatch.
  - source "Sam", "Sam (accepted Exhibits guess)", "Exhibits 60+", "Exhibits 90+": subj_override = final_subject_code and subj_source = the
    filing's words (SOURCE_WORDS). A title with no live subject takes an INSERT. A title whose live subject
    differs takes a guarded UPDATE whose before-image the receipt holds. A live subject equal to the filing's
    is left as it stands.
  - A person's save is never overwritten when it is newer than the ruling: a newer word wins, and the title is
    skipped and listed. The ruling is the filing that carries the title's Sam row. A "Sam" row the Dec 4 file
    already holds (the same group_id with the same code, DEC4_CSV_PATH) is Dec 4's word: CUTOFF, 2026-12-05
    01:03Z (Dec 4 5:03 PM PT), and the Dec 4 words. Any other "Sam" row (a new group, or Game Design Advanced,
    whose code changed) is Dec 5's word: CUTOFF_DEC5, 2026-12-05T16:24Z (Dec 5 8:24 AM PT, Sam's workbook), and
    the Dec 5 words. A person's save older than its cutoff yields to Sam's word.
  - A guess (60+ or 90+) and "Sam (accepted Exhibits guess)" never overwrite a person's save of any date: Sam
    accepted the guess without seeing a competing save, so only Sam's own typed word does. A person is any
    reviewer_email that is not a procedure cohort (`...@bot`), as kb_curation's reviewer_label reads it.
  - Every skipped title is listed under the one hunt row, HELD_HUNT_ROW, in the preview and the receipt.
  - The key is the title, never group_id. A title holding " | " is not a key and is skipped (all are
    "existing"). A title the file gives two different codes in two groups is HELD whole and listed: the
    set is detected, and refused unless it is exactly HELD_TITLES.
  - Every written code must be in the Common Subjects Pick List (the canonical_subj4 values of
    kb/discipline_canonical_subj4.json); the run refuses otherwise.

RULE 10, ENFORCED HERE. A fresh live read of every _CREDENTIAL_REVIEW:: subj_override and subj_source row at
write time (Range-paginated, through kb/_exhibit_subject_fill.py's reader); one cohort,
exhibit-common-subjects-s776@bot, on every row written; the receipt under
kb/exhibit_subject_out/production/ is written BEFORE the first write and names every row and its before-image.
The repository is public, so a before-image keeps a cohort's reviewer_email as it is and gives a person only
"a reviewer" and the sha256 of the address; the exact addresses go to the private cpl-receipts bucket
(kb/_receipt_store.py, named in kb/receipts/index/) before the write, and the undo reads them back.

RUN IT ON A RUNNER (Supabase is egress-blocked from the agent sandbox): exhibit-common-subjects-load.yml, a
dispatch from main after this lands, preview by default.

    python3 kb/_exhibit_common_subjects_load.py                  # the plan from the committed files, no network
    python3 kb/_exhibit_common_subjects_load.py --save preview   # the plan against a fresh read, nothing written
    python3 kb/_exhibit_common_subjects_load.py --save on        # write the rows
    python3 kb/_exhibit_common_subjects_load.py --undo [RECEIPT] # put back every row the receipt wrote

THE DEC 6 CORRECTIONS FILING (Sam, 2026-12-06 7:33 AM PT, "ok as built"):
kb/reference/exhibits_production_2026-12-06/subject_corrections.csv, 84 titles, under
exhibit-subject-corrections-s776@bot with subj_source "Sam, Exhibits subject corrections Dec 6, 2026". The guard reads
the effective subject (the stored subj_override, else the Catalog's): a guarded UPDATE where the stored row is
current_code, an INSERT where no row is stored and the Catalog reads current_code (a pin insert where it already
reads new_code). It overwrites a person's save (Sam ruled on every row); the undo restores each before-image, value
and reviewer_email, and deletes each inserted row. Same receipts, same undo (it reads the cohort from the receipt).
See run_corrections().

    python3 kb/_exhibit_common_subjects_load.py --filing corrections_2026-12-06 [--save preview|on]

THE DEC 7 FILING (Sam approved the 25 corrections 2026-12-07 5:59 AM PT in the Exhibits chat, "all yes on 25-row"; his
picks for the 59 credentials with no common subject and the 23 PLMB cross-references are of 5:49 AM PT):
kb/reference/exhibits_production_2026-12-07/, three files in one pass and one receipt under
exhibit-subject-dec7-s777@bot, primaries before cross-references. The cross-references go to a new field,
cross_ref_subjects, on the same _CREDENTIAL_REVIEW record. See run_dec7().

    python3 kb/_exhibit_common_subjects_load.py --filing dec7_2026-12-07 [--save preview|on]

THE DEC 13 RULINGS (Sam ruled on all 29 credentials with no common subject on 2026-12-13, 8:05 to 8:09 AM PT, in the
Exhibits chat; COBIx handed the files over on cobix/handoff-20261213): kb/reference/exhibits_production_2026-12-13/,
29 new assignments in one pass and one receipt under exhibit-subject-nosubj-s803@bot. See run_nosubj13().

    python3 kb/_exhibit_common_subjects_load.py --filing nosubj_2026-12-13 [--save preview|on]
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import shutil
import sys
import tempfile
from collections import Counter, defaultdict
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _exhibit_subject_fill as FILL  # noqa: E402  (the reader, the key, the field names, the Catalog's subjOf)

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CSV_PATH = os.path.join(HERE, "reference", "exhibits_production_2026-12-05", "common_subjects.csv")
DEC4_CSV_PATH = os.path.join(HERE, "reference", "exhibits_production_2026-12-04", "common_subjects.csv")
PICK_LIST = os.path.join(HERE, "discipline_canonical_subj4.json")
CREDREF = os.path.join(ROOT, "credential_reference_data.js")
OUT_DIR = os.path.join(HERE, "exhibit_subject_out", "production")

KEY_PREFIX = FILL.KEY_PREFIX
FIELD_SUBJ = FILL.FIELD_SUBJ
FIELD_SOURCE = FILL.FIELD_SOURCE
FIELDS = (FIELD_SUBJ, FIELD_SOURCE)
COHORT = "exhibit-common-subjects-s776@bot"
CUTOFF = "2026-12-05T01:03:00Z"          # Dec 4 2026 5:03 PM PT, the ruling
CUTOFF_DEC5 = "2026-12-05T16:24:00Z"     # Dec 5 2026 8:24 AM PT, Sam's workbook
EXISTING = "existing"
ACCEPTED = "Sam (accepted Exhibits guess)"
SOURCE_WORDS = {
    "Sam": "Sam, Exhibits production filing Dec 4, 2026",
    ACCEPTED: "Sam accepted an Exhibits guess, Exhibits production filing Dec 5, 2026",
    "Exhibits 60+": "Exhibits guess at 60+",
    "Exhibits 90+": "Exhibits guess at 90+",
}
SAM_DEC5_WORDS = "Sam, Exhibits production filing Dec 5, 2026"
CUTOFFS = {"Dec 4": CUTOFF, "Dec 5": CUTOFF_DEC5}
GUESSES = {"Exhibits 60+", "Exhibits 90+", ACCEPTED}   # never overwrite a person's save of any date
PRECEDENCE = ("Sam", ACCEPTED, "Exhibits 90+", "Exhibits 60+")   # one title in two delta groups takes the first
HELD_TITLES = {
    "Blueprint Reading 1",
    "Emergency Medical Technician",
    "Engineering Design Graphics",
    "Residential Electrician Journeyman Certificate",
    "Microsoft Excel 1",
    "Microsoft Word 1",
}
# The hunt row "exhibit title subject held from the Dec 4 filing" (kb/reference/area_hunt_seeds.json): it carries the
# six titles with two codes and every title where a guess meets a person's saved subject.
HELD_HUNT_ROW = "hunt-exhibits-subject-held-dec4-filing"
PRIVATE_KIND = "exhibit_common_subjects_before"
RULING = ("Sam approved the Exhibits production filing on 2026-12-04 at 5:03 PM PT and saved the Dec 5 workbook at "
          "8:24 AM PT; note 2 of 3 loads the common exhibit subjects as deltas only (Sam, Sam (accepted Exhibits "
          "guess), Exhibits 60+, Exhibits 90+); existing subjects are compared, never written; a person's save "
          "newer than Sam's ruling wins, and a guess or an accepted guess never overwrites a person's save")


# ── the committed inputs ────────────────────────────────────────────────────

def read_csv(path=CSV_PATH):
    """The filing's rows, a carriage return or byte-order mark stripped."""
    with open(path, encoding="utf-8-sig", newline="") as f:
        text = f.read().replace("\r\n", "\n").replace("\r", "\n")
    rows = list(csv.DictReader(text.splitlines()))
    for r in rows:
        for k in list(r):
            r[k] = (r[k] or "").strip()
    return rows


def pick_list(path=PICK_LIST, former=False, hidden=False):
    """The Common Subjects Pick List: every Common SUBJ the reference holds, except a code the table hides from the
    exhibit pick list (`exhibit_pick_hidden`, S776: an assigned code nothing uses; hiding deletes nothing). With
    `former`, also a code an entry records in `formerly`, and with `hidden`, the hidden codes too: the Dec 4 and Dec 5
    files load as filed (S776: the Subjects bot's audit retired DTTC, which the Dec 4 file gives Certified Dietary
    Manager (CDM); the Exhibits filing that follows moves it). A new filing takes the default, so it never writes a
    retired code, and a hidden one is refused with its reason (pick_refusal), never dropped."""
    doc = json.load(open(path, encoding="utf-8"))
    out = set()
    for e in (doc.get("disciplines") or {}).values():
        if e and e.get("canonical_subj4"):
            if hidden or not e.get("exhibit_pick_hidden"):
                out.add(e["canonical_subj4"])
            if former:
                out.update(h.get("code") for h in (e.get("formerly") or []) if h.get("code"))
    return out


def pick_refusal(code, path=PICK_LIST):
    """Why a code is not on the Pick List, in words: hidden (and how to bring it back), retired (and its code now), or
    held by no discipline."""
    doc = json.load(open(path, encoding="utf-8"))
    for d, e in (doc.get("disciplines") or {}).items():
        if e and e.get("canonical_subj4") == code and e.get("exhibit_pick_hidden"):
            return ("%s (%s) is hidden from the exhibit pick list as unused (%s); set exhibit_pick_hidden to null in "
                    "kb/discipline_canonical_subj4.json to bring it back" % (code, d, (e["exhibit_pick_hidden"] or {}).get("by", "")))
        if e and any(h.get("code") == code for h in (e.get("formerly") or [])):
            return "%s is a retired code: %s is %s now" % (code, d, e.get("canonical_subj4"))
    return "%s is no discipline's code in kb/discipline_canonical_subj4.json" % code


def catalog_subjects(path=CREDREF):
    """{title: the subject the Catalog reads from its articulations, or None}."""
    return {t["ut"]: FILL.catalog_subject(t) for t in FILL.read_js_object(path)["unified_titles"]}


def catalog_titles(root=ROOT):
    """Every title the Catalog knows: credential_reference_data.js, kb/unified_titles.json's targets and
    kb/credentials.json's keys."""
    titles = {t["ut"] for t in FILL.read_js_object(os.path.join(root, "credential_reference_data.js"))["unified_titles"]}
    ut = json.load(open(os.path.join(root, "kb", "unified_titles.json"), encoding="utf-8"))
    titles |= {(v or {}).get("unified_title") for v in ut.values() if isinstance(v, dict)} - {None}
    titles |= set(json.load(open(os.path.join(root, "kb", "credentials.json"), encoding="utf-8")))
    return titles


def not_in_catalog(t, known):
    """The targets the Catalog does not hold yet: written all the same (keyed by title), and listed."""
    return [{"title": x["title"], "group_ids": x["group_ids"], "code": x["code"], "source": x["source"]}
            for x in t["targets"] if x["title"] not in known]


def held_titles(rows):
    """Titles the file gives two or more different codes in different groups."""
    codes = defaultdict(set)
    for r in rows:
        codes[r["title"]].add(r["final_subject_code"])
    return {t for t, c in codes.items() if len(c) > 1}


def dec4_sam(path=DEC4_CSV_PATH):
    """The Dec 4 file's "Sam" rows as (group_id, code): Sam's Dec 4 word. Any other "Sam" row is his Dec 5 word."""
    return {(r["group_id"], r["final_subject_code"]) for r in read_csv(path) if r["source"] == "Sam"}


def filing_of(source, delta, dec4):
    """Which filing's ruling a target carries: "Dec 5" for an accepted guess or a Sam row the Dec 4 file does not
    hold; "Dec 4" otherwise (a Sam row it holds, and the 60+ and 90+ guesses, which are unchanged)."""
    if source == ACCEPTED:
        return "Dec 5"
    if source == "Sam" and any((r["group_id"], r["final_subject_code"]) not in dec4
                               for r in delta if r["source"] == "Sam"):
        return "Dec 5"
    return "Dec 4"


def targets(rows, pick, dec4=None):
    """The titles to write, and what is skipped. Refuses a held set other than HELD_TITLES and a code
    outside the Pick List. `dec4` is the Dec 4 file's Sam rows (dec4_sam()), read from disk when None."""
    dec4 = dec4_sam() if dec4 is None else dec4
    held = held_titles(rows)
    if held != HELD_TITLES:
        raise SystemExit("REFUSING: the titles the file gives different codes are %s, not the six held titles %s"
                         % (sorted(held), sorted(HELD_TITLES)))
    unknown = sorted({r["source"] for r in rows} - set(SOURCE_WORDS) - {EXISTING})
    if unknown:
        raise SystemExit("REFUSING: unknown source(s) %s" % unknown)
    by_title = defaultdict(list)
    pipe, held_rows = [], []
    for r in rows:
        if " | " in r["title"]:
            pipe.append(r)
        elif r["title"] in HELD_TITLES:
            held_rows.append(r)
        else:
            by_title[r["title"]].append(r)
    out, existing = [], []
    for title in sorted(by_title):
        rs = by_title[title]
        delta = [r for r in rs if r["source"] != EXISTING]
        if not delta:
            existing.append({"title": title, "code": rs[0]["final_subject_code"],
                             "group_ids": [r["group_id"] for r in rs]})
            continue
        source = next(s for s in PRECEDENCE if any(r["source"] == s for r in delta))
        code = delta[0]["final_subject_code"]
        if code not in pick:
            raise SystemExit("REFUSING: %s takes %s, which the Common Subjects Pick List does not hold: %s"
                             % (title, code, pick_refusal(code)))
        filing = filing_of(source, delta, dec4)
        words = SAM_DEC5_WORDS if (source == "Sam" and filing == "Dec 5") else SOURCE_WORDS[source]
        out.append({"title": title, "code": code, "source": source, "subj_source": words, "filing": filing,
                    "cutoff": CUTOFFS[filing], "group_ids": [r["group_id"] for r in rs], "delta_rows": len(delta)})
    held = defaultdict(list)
    for r in held_rows:
        held[r["title"]].append("%s=%s (%s)" % (r["group_id"], r["final_subject_code"], r["source"]))
    return {"targets": out, "existing": existing,
            "held": [{"title": t, "groups": held[t]} for t in sorted(held)],
            "held_delta_rows": sum(1 for r in held_rows if r["source"] != EXISTING),
            "pipe": [{"title": r["title"], "group_id": r["group_id"], "source": r["source"]} for r in pipe]}


# ── who saved a row ─────────────────────────────────────────────────────────

def is_person(row):
    return not str((row or {}).get("reviewer_email") or "").endswith("@bot")


def _when(stamp):
    s = str(stamp or "").strip().replace("Z", "+00:00")
    if not s:
        return None
    try:
        d = datetime.fromisoformat(s)
    except ValueError:
        return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


def newer_than_ruling(row, cutoff=CUTOFF):
    d = _when((row or {}).get("reviewed_at"))
    return bool(d and d > _when(cutoff))


def _sha(s):
    return hashlib.sha256(str(s).encode("utf-8")).hexdigest()


def public_image(row):
    """A before-row as the public receipt may hold it: a person's address becomes a label and a sha256."""
    if row is None:
        return None
    img = {"value": row.get("value"), "reviewed_at": row.get("reviewed_at")}
    if is_person(row):
        img.update(reviewer_email=None, reviewer_label="a reviewer",
                   reviewer_sha256=_sha(row["reviewer_email"]) if row.get("reviewer_email") else None)
    else:
        img.update(reviewer_email=row.get("reviewer_email"), reviewer_label=row.get("reviewer_email"))
    return img


# ── the plan ────────────────────────────────────────────────────────────────

def plan(t, live=None, catalog=None):
    """The ops against `live` ({title: {field: row}}); `live` None plans from the committed files alone."""
    ops, already, skipped = [], [], []
    for x in t["targets"]:
        lv = (live or {}).get(x["title"]) or {}
        cur, src = lv.get(FIELD_SUBJ), lv.get(FIELD_SOURCE)
        if cur is not None and (cur.get("value") or "") == x["code"]:
            already.append({"title": x["title"], "code": x["code"], "source": x["source"],
                            "saved_by": public_image(cur)["reviewer_label"]})
            continue
        newer = [f for f, r in ((FIELD_SUBJ, cur), (FIELD_SOURCE, src)) if r is not None and is_person(r)
                 and newer_than_ruling(r, x.get("cutoff", CUTOFF))]
        saved = (cur or {}).get("value")
        if newer:
            skipped.append(dict(x, why="a person saved this title's subject after the ruling; the newer word wins",
                                file_code=x["code"], saved_code=saved, hunt_row=HELD_HUNT_ROW, live=public_image(cur)))
            continue
        if cur is not None and x["source"] in GUESSES and is_person(cur):
            skipped.append(dict(x, why="a person's saved subject; a guess never overwrites it", file_code=x["code"],
                                saved_code=saved, hunt_row=HELD_HUNT_ROW, live=public_image(cur)))
            continue
        key = KEY_PREFIX + x["title"]
        rows = []
        for field, value, before in ((FIELD_SUBJ, x["code"], cur), (FIELD_SOURCE, x["subj_source"], src)):
            rows.append({"course_id": key, "field": field, "value": value, "reviewer_email": COHORT,
                         "action": "insert" if before is None else "update", "before": before})
        ops.append(dict(x, action="insert" if cur is None else "update", rows=rows))
    compare = compare_existing(t["existing"], live, catalog)
    return {"ops": ops, "already": already, "skipped": skipped, "compare": compare}


def compare_existing(existing, live, catalog):
    """Every "existing" title against the live subj_override, else the Catalog's subject: never written."""
    if live is None:
        return {"compared": False, "titles": len(existing)}
    same, mismatch, none = 0, [], []
    for e in existing:
        cur = ((live.get(e["title"]) or {}).get(FIELD_SUBJ) or {}).get("value")
        where = "live subj_override"
        if not cur:
            cur, where = (catalog or {}).get(e["title"]), "the Catalog's articulations"
        if not cur:
            none.append({"title": e["title"], "file": e["code"]})
        elif cur == e["code"]:
            same += 1
        else:
            mismatch.append({"title": e["title"], "file": e["code"], "live": cur, "from": where})
    return {"compared": True, "titles": len(existing), "same": same, "mismatch": mismatch, "no_subject_live": none}


# ── the store ───────────────────────────────────────────────────────────────

def _eq(v):
    return "is.null" if v is None else "eq." + str(v)


class Curation(FILL.Curation):
    """The fill's kb_curation reader, with the guarded single-row PATCH and DELETE this load needs. It also reads
    cross_ref_subjects (the Dec 7 filing's second-subject field), so the Dec 7 plan and its undo see those rows."""

    FIELDS = "in.(%s,%s,%s)" % (FIELD_SUBJ, FIELD_SOURCE, "cross_ref_subjects")

    def _one(self, course_id, field, guard):
        p = {"course_id": "eq." + course_id, "field": "eq." + field}
        for k, v in guard.items():
            p[k] = _eq(v)
        return p

    def patch(self, course_id, field, guard, values):
        return self._send("PATCH", self._one(course_id, field, guard), values,
                          headers={"Prefer": "return=representation"}) or []

    def delete(self, course_id, field, guard):
        return self._send("DELETE", self._one(course_id, field, guard), headers={"Prefer": "return=representation"}) or []


def _now(now=None):
    return now or datetime.now(timezone.utc)


def _ts(now=None):
    return _now(now).strftime("%Y-%m-%dT%H-%M-%SZ")


def _iso(now=None):
    return _now(now).strftime("%Y-%m-%dT%H:%M:%SZ")


def _write_json(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=1, ensure_ascii=False)
        f.write("\n")


def _store_private(images, name, storage, run_id, now, index_path=None, out=print):
    """The exact before-addresses of a person's rows, to the private bucket, before any write."""
    import _receipt_store as RS
    tmp = tempfile.mkdtemp()
    try:
        path = os.path.join(tmp, name)
        _write_json(path, {"kind": PRIVATE_KIND, "rows": images})
        entry = RS.store_file(path, kind=PRIVATE_KIND, build=None, built=_now(now).strftime("%Y-%m-%d"),
                              rows=len(images), storage=storage, run=run_id or None, index_path=index_path, log=out)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    return {"name": entry["name"], "object": entry["object"], "sha256": entry["sha256"], "rows": len(images)}


def _public_ops(ops):
    return [dict({k: v for k, v in o.items() if k != "rows"},
                 rows=[dict({k: v for k, v in r.items() if k != "before"}, before=public_image(r["before"]))
                       for r in o["rows"]]) for o in ops]


def save(p, t, cur, storage=None, run_id="", now=None, out_dir=OUT_DIR, index_path=None, out=print,
         cohort=COHORT, header=None):
    """Receipt first (with the private before-addresses stored), then the INSERTs, then the guarded UPDATEs.
    `cohort` is the reviewer_email every written row carries; `header`, when given, replaces the production
    filing's receipt fields (the corrections filing passes its own)."""
    ops = p["ops"]
    if not ops:
        out("saved: nothing to write")
        return {"written": 0, "raced": 0, "receipt": None}
    ts = _ts(now)
    path = os.path.join(out_dir, "saved_%s.json" % ts)
    people = [{"course_id": r["course_id"], "field": r["field"], "reviewer_email": r["before"]["reviewer_email"]}
              for o in ops for r in o["rows"] if r["before"] is not None and is_person(r["before"])
              and r["before"].get("reviewer_email")]
    private = None
    if people:
        if storage is None:
            raise SystemExit("REFUSING: %d before-row(s) carry a person's address, and no private store was given; "
                             "nothing is written" % len(people))
        private = _store_private(people, "exhibit_common_subjects_before_%s.json" % ts, storage, run_id, now,
                                 index_path=index_path, out=out)
    undo_words = ("dispatch exhibit-common-subjects-load.yml with mode=undo receipt=%s (python3 "
                  "kb/_exhibit_common_subjects_load.py --undo %s)" % (os.path.basename(path), os.path.basename(path)))
    if header is None:
        receipt = {"table": "kb_curation", "mode": "save", "at": ts, "run_id": run_id, "ruling": RULING,
                   "cohort": cohort, "cutoff": CUTOFF, "cutoffs": CUTOFFS, "fields": list(FIELDS),
                   "csv": os.path.relpath(CSV_PATH, ROOT), "undo": undo_words,
                   "private_before": private, "ops": _public_ops(ops), "already": p["already"], "skipped": p["skipped"],
                   "compare_existing": p["compare"], "held": t["held"], "held_hunt_row": HELD_HUNT_ROW,
                   "not_in_catalog": t.get("not_in_catalog"), "pipe_skipped": t["pipe"], "result": "pending"}
    else:
        receipt = dict({"table": "kb_curation", "mode": "save", "at": ts, "run_id": run_id}, **header)
        receipt.update(cohort=cohort, fields=list(FIELDS), undo=undo_words, private_before=private,
                       ops=_public_ops(ops), skipped=p["skipped"], result="pending")
    _write_json(path, receipt)
    stamp = _iso(now)
    written, raced = set(), []
    if header is not None:
        # The corrections filing writes each title as a pair, subj_override first: its subj_source (Sam's words) is
        # written only when the subj_override write landed (the guarded UPDATE matched, or the INSERT found no row
        # since the read), so no title carries the words beside an unchanged code.
        # An op may name the rows it `requires` (the Dec 7 cross-references: the title's SMTL subj_override from the
        # primaries pass, which comes first in the op list); unless each was written above, the op is not written.
        for o in ops:
            first = True
            need = [tuple(k) for k in o.get("requires") or []]
            if any(k not in written for k in need):
                for r in o["rows"]:
                    raced.append({"course_id": r["course_id"], "field": r["field"],
                                  "why": "the primary subject it requires was not written"})
                continue
            for r in o["rows"]:
                k = (r["course_id"], r["field"])
                if not first:
                    raced.append({"course_id": k[0], "field": k[1], "why": "its subj_override was not written"})
                    continue
                b = r["before"]
                if r["action"] == "insert":
                    got = cur.insert([{f: r[f] for f in ("course_id", "field", "value")} | {"reviewer_email": cohort}])
                else:
                    got = cur.patch(k[0], k[1], {"value": b.get("value"), "reviewer_email": b.get("reviewer_email")},
                                    {"value": r["value"], "reviewer_email": cohort, "reviewed_at": stamp})
                if got:
                    written.add(k)
                else:
                    first = False
                    raced.append({"course_id": k[0], "field": k[1], "why": "the row changed since the read"})
        inserts = [r for o in ops for r in o["rows"] if r["action"] == "insert"]
        ops = []   # written above; the loops below have nothing left to do
    else:
        inserts = [r for o in ops for r in o["rows"] if r["action"] == "insert"]
    if inserts and header is None:
        got = cur.insert([{k: r[k] for k in ("course_id", "field", "value", "reviewer_email")} for r in inserts])
        keys = {(g.get("course_id"), g.get("field")) for g in got}
        for r in inserts:
            (written.add((r["course_id"], r["field"])) if (r["course_id"], r["field"]) in keys
             else raced.append({"course_id": r["course_id"], "field": r["field"], "why": "a row appeared since the read"}))
    for o in ops:
        for r in o["rows"]:
            if r["action"] != "update":
                continue
            b = r["before"]
            got = cur.patch(r["course_id"], r["field"], {"value": b.get("value"), "reviewer_email": b.get("reviewer_email")},
                            {"value": r["value"], "reviewer_email": cohort, "reviewed_at": stamp})
            if got:
                written.add((r["course_id"], r["field"]))
            else:
                raced.append({"course_id": r["course_id"], "field": r["field"], "why": "the row changed since the read"})
    for o in receipt["ops"]:
        for r in o["rows"]:
            r["result"] = "written" if (r["course_id"], r["field"]) in written else "not written"
    receipt.update(result="written", written=len(written), raced=raced, written_at=stamp)
    _write_json(path, receipt)
    out("saved: %d row(s) written as %s (%d inserted, %d updated), %d not written (changed since the read); receipt %s"
        % (len(written), cohort, sum(1 for r in inserts if (r["course_id"], r["field"]) in written),
           len(written) - sum(1 for r in inserts if (r["course_id"], r["field"]) in written), len(raced),
           os.path.relpath(path, ROOT)))
    return {"written": len(written), "raced": len(raced), "receipt": path}


def latest_receipt(out_dir=OUT_DIR):
    names = sorted(n for n in os.listdir(out_dir) if n.startswith("saved_") and n.endswith(".json")) \
        if os.path.isdir(out_dir) else []
    if not names:
        raise SystemExit("REFUSING: no saved_*.json receipt in %s" % out_dir)
    return os.path.join(out_dir, names[-1])


def undo(cur, receipt_path=None, storage=None, now=None, out_dir=OUT_DIR, index_path=None, out=print):
    """Put back every row the receipt wrote that still stands as written; hold out a row changed since."""
    path = receipt_path if receipt_path and os.path.isabs(receipt_path) else (
        os.path.join(out_dir, receipt_path) if receipt_path else latest_receipt(out_dir))
    rec = json.load(open(path, encoding="utf-8"))
    addresses = {}
    if rec.get("private_before"):
        if storage is None:
            raise SystemExit("REFUSING: the receipt's person before-rows live in the private bucket; no store given")
        import _receipt_store as RS
        tmp = tempfile.mkdtemp()
        try:
            got = RS.fetch(rec["private_before"]["name"], storage, out=tmp, index_path=index_path, log=out)
            for r in json.load(open(got, encoding="utf-8"))["rows"]:
                addresses[(r["course_id"], r["field"])] = r["reviewer_email"]
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    cohort = rec.get("cohort") or COHORT   # the corrections filing writes under its own cohort
    live = cur.subjects()
    restored, held, gone = [], [], []
    for o in rec["ops"]:
        for r in o["rows"]:
            if r.get("result") != "written":
                continue
            k = (r["course_id"], r["field"])
            now_row = (live.get(r["course_id"][len(KEY_PREFIX):]) or {}).get(r["field"])
            if now_row is None:
                gone.append({"course_id": k[0], "field": k[1]})
                continue
            if now_row.get("value") != r["value"] or now_row.get("reviewer_email") != cohort:
                held.append({"course_id": k[0], "field": k[1], "why": "changed since the load",
                             "now": public_image(now_row)})
                continue
            b = r.get("before")
            guard = {"value": r["value"], "reviewer_email": cohort}
            if b is None:
                res = cur.delete(k[0], k[1], guard)
            else:
                email = b.get("reviewer_email")
                if email is None and b.get("reviewer_sha256"):
                    email = addresses.get(k)
                    if email is None or _sha(email) != b["reviewer_sha256"]:
                        held.append({"course_id": k[0], "field": k[1], "why": "the private before-address is missing "
                                     "or does not match the receipt's sha256"})
                        continue
                res = cur.patch(k[0], k[1], guard, {"value": b.get("value"), "reviewer_email": email,
                                                    "reviewed_at": b.get("reviewed_at")})
            if res:
                restored.append({"course_id": k[0], "field": k[1],
                                 "how": "deleted" if b is None else "before-image restored"})
            else:
                held.append({"course_id": k[0], "field": k[1], "why": "changed between the read and the undo"})
    total = sum(1 for o in rec["ops"] for r in o["rows"] if r.get("result") == "written")
    if len(restored) + len(held) + len(gone) != total:
        raise SystemExit("REFUSING: the undo's counts do not add up to the receipt's %d rows" % total)
    upath = os.path.join(out_dir, "undo_%s.json" % _ts(now))
    _write_json(upath, {"table": "kb_curation", "mode": "undo", "at": _ts(now), "of": os.path.basename(path),
                        "cohort": cohort, "restored": restored, "held_out": held, "already_gone": gone})
    out("undo: %d row(s) put back, %d held out (changed since the load), %d already gone; receipt %s"
        % (len(restored), len(held), len(gone), os.path.relpath(upath, ROOT)))
    return {"restored": len(restored), "held": len(held), "gone": len(gone), "receipt": upath}


# ── the Dec 6 corrections filing ────────────────────────────────────────────
#
# Sam approved it on 2026-12-06 at 7:33 AM PT ("ok as built"). It corrects the live subjects the Dec 4 and Dec 5
# loads left (receipt saved_2026-12-06T14-47-52Z.json); it is not a reload. One row per title: group_id, title,
# current_code, new_code, reason, source_item, live_source, overwrites_person_save. The key is the title.
#
# The guard reads the title's EFFECTIVE subject, the one the Catalog and the Exhibits List show: the stored
# subj_override, else the Catalog's subject from its articulations (catalog_subjects()). 59 of the 84 titles hold no
# stored row; their subject on screen is the Catalog's (COBIx, on run 47673513709's preview).
#   - stored subj_override == current_code: a guarded UPDATE of both fields, before-images kept ("update");
#   - stored subj_override == new_code: listed as "already", not written;
#   - no stored row, Catalog subject == current_code: an INSERT of subj_override and subj_source ("insert");
#   - no stored row, Catalog subject == new_code: an INSERT all the same, so the subject is pinned ("pin insert");
#   - anything else (a stored value that moved, or a Catalog subject that is neither code): skipped and listed
#     (title, expected, live); no other code is ever written.
# An inserted row's before-image is null, so the undo deletes it. This filing is the one exception to "a guess never
# overwrites a person's save": Sam ruled on every row, the 79 that overwrite a person's save included. The
# before-image of every updated field (value, reviewer_email, reviewed_at) is kept, so the undo restores a person's
# save exactly.

CORR_FILING = "corrections_2026-12-06"
CORR_CSV_PATH = os.path.join(HERE, "reference", "exhibits_production_2026-12-06", "subject_corrections.csv")
CORR_COHORT = "exhibit-subject-corrections-s776@bot"
CORR_WORDS = "Sam, Exhibits subject corrections Dec 6, 2026"
CORR_COLUMNS = ["group_id", "title", "current_code", "new_code", "reason", "source_item", "live_source",
                "overwrites_person_save"]
CORR_ROWS = 84
# The declared ceiling (Rule 10): the save refuses, writing nothing, a plan of more rows than this. The expected
# write is 24 updates, 56 inserts and 3 pin inserts: 83 titles, two fields each.
CORR_MAX_ROWS = 166
# Held by Sam, not in the filing: the run refuses if any appears.
CORR_HELD = {
    "Blueprint Reading 1",
    "Emergency Medical Technician",
    "Engineering Design Graphics",
    "Residential Electrician Journeyman Certificate",
    "AP Seminar",
    "CLEP Introductory Business Law",
    "CLEP Natural Sciences",
}
CORR_RULING = ("Sam approved the Exhibits subject corrections filing on 2026-12-06 at 7:33 AM PT (\"ok as built\"); "
               "it corrects the live Dec 5 subjects load, one guarded write per title, written only while the "
               "effective subject (the stored subj_override, else the Catalog's) equals current_code: an UPDATE of a "
               "stored row, an INSERT where none is stored (a pin insert where the Catalog already reads new_code); "
               "Sam ruled on every row, so it overwrites a person's save")


def current_pick_list():
    """The Pick List's CURRENT codes only: a code an entry records as `formerly` is not one a correction may write.
    Passes former=False where pick_list() takes it; at a base without the parameter the two mean the same."""
    import inspect
    if "former" in inspect.signature(pick_list).parameters:
        return pick_list(former=False)
    return pick_list()


def read_corrections(path=CORR_CSV_PATH, pick=None):
    """The filing's rows, checked: the columns, one row per title, no held title, two different codes, and every
    new_code in the Common Subjects Pick List (every missing code listed in one refusal)."""
    with open(path, encoding="utf-8-sig", newline="") as f:
        header = next(csv.reader(f), [])
    if header != CORR_COLUMNS:
        raise SystemExit("REFUSING: the corrections file's columns are %s, not %s" % (header, CORR_COLUMNS))
    rows = read_csv(path)
    titles = Counter(r["title"] for r in rows)
    dup = sorted(t for t, n in titles.items() if n > 1)
    if dup:
        raise SystemExit("REFUSING: a title appears twice in the corrections file: %s" % dup)
    held = sorted(set(titles) & CORR_HELD)
    if held:
        raise SystemExit("REFUSING: the corrections file carries a held title: %s" % held)
    same = sorted(r["title"] for r in rows if r["current_code"] == r["new_code"])
    if same or any(not r["title"] or not r["current_code"] or not r["new_code"] for r in rows):
        raise SystemExit("REFUSING: a row without a title, a current_code or a new_code, or with the two codes equal: %s"
                         % same)
    pick = current_pick_list() if pick is None else pick
    missing = sorted({(r["title"], r["new_code"]) for r in rows if r["new_code"] not in pick})
    if missing:
        raise SystemExit("REFUSING: new_code(s) the Common Subjects Pick List does not hold; nothing is written: %s"
                         % "; ".join("%s: %s" % m for m in missing))
    return rows


CORR_ACTIONS = ("update", "insert", "pin insert")


def corr_plan(rows, live=None, catalog=None):
    """The guarded writes against `live` ({title: {field: row}}) and `catalog` ({title: the Catalog's subject}, read
    for a title with no stored subj_override); `live` None plans from the file alone."""
    ops, skipped, already = [], [], []
    for r in rows:
        title = r["title"]
        x = {"title": title, "group_ids": [r["group_id"]], "current_code": r["current_code"], "code": r["new_code"],
             "source": CORR_FILING, "subj_source": CORR_WORDS, "live_source": r["live_source"],
             "overwrites_person_save": r["overwrites_person_save"]}
        if live is None:   # offline: the two rows each title is planned to take, actions and before-images unread
            ops.append(dict(x, action="planned", rows=[
                {"course_id": KEY_PREFIX + title, "field": f, "value": v, "reviewer_email": CORR_COHORT,
                 "action": "planned", "before": None} for f, v in ((FIELD_SUBJ, r["new_code"]), (FIELD_SOURCE, CORR_WORDS))]))
            continue
        lv = live.get(title) or {}
        cur, src = lv.get(FIELD_SUBJ), lv.get(FIELD_SOURCE)
        if cur is not None:
            stored = cur.get("value") or ""
            if stored == r["new_code"]:
                already.append({"title": title, "code": r["new_code"], "live": stored, "from": "stored subj_override",
                                "saved_by": public_image(cur)["reviewer_label"]})
                continue
            if stored != r["current_code"]:
                skipped.append({"title": title, "expected": r["current_code"], "live": stored,
                                "from": "stored subj_override",
                                "why": "the stored subj_override is neither current_code nor new_code; the row is "
                                       "left as it stands", "live_row": public_image(cur)})
                continue
            action = "update"
        else:
            shown = (catalog or {}).get(title)
            if shown == r["current_code"]:
                action = "insert"
            elif shown == r["new_code"]:
                action = "pin insert"
            else:
                skipped.append({"title": title, "expected": r["current_code"], "live": shown,
                                "from": "the Catalog's articulations (no stored subj_override)",
                                "why": "no stored subj_override, and the Catalog's subject is neither current_code "
                                       "nor new_code; nothing is written"})
                continue
        key = KEY_PREFIX + title
        out = []
        for field, value, before in ((FIELD_SUBJ, r["new_code"], cur), (FIELD_SOURCE, CORR_WORDS, src)):
            out.append({"course_id": key, "field": field, "value": value, "reviewer_email": CORR_COHORT,
                        "action": "insert" if before is None else "update", "before": before})
        ops.append(dict(x, action=action, rows=out))
    return {"ops": ops, "skipped": skipped, "already": already, "compare": {"compared": False, "titles": 0}}


def corr_counts(rows, p):
    """The summary's categories: updates, inserts, pin inserts, already, skipped, titles written, rows."""
    acts = Counter(o["action"] for o in p["ops"])
    return {"titles": len(rows), "update": acts.get("update", 0), "insert": acts.get("insert", 0),
            "pin insert": acts.get("pin insert", 0), "planned": acts.get("planned", 0),
            "already": len(p["already"]), "skipped": len(p["skipped"]),
            "titles written": len(p["ops"]), "rows": sum(len(o["rows"]) for o in p["ops"])}


def corr_describe(rows, p, mode, out=print):
    c = corr_counts(rows, p)
    if c["planned"]:   # offline: no live read, so no title is sorted into a category yet
        out("subject corrections (%s): %d title(s) in the file, %d planned (the live read sorts each into update, "
            "insert, pin insert, already or skipped), at most %d row(s) (offline plan, no live read)"
            % (CORR_FILING, c["titles"], c["planned"], c["rows"]))
    else:
        out("subject corrections (%s): %d title(s) in the file: %d update(s), %d insert(s), %d pin insert(s), "
            "%d already, %d skipped; %d title(s) written, %d row(s)%s"
            % (CORR_FILING, c["titles"], c["update"], c["insert"], c["pin insert"], c["already"], c["skipped"],
               c["titles written"], c["rows"], {"on": "", "preview": " (preview: nothing written)"}.get(mode, "")))
        acts = Counter(r["action"] for o in p["ops"] for r in o["rows"])
        out("  rows by write: %d update, %d insert" % (acts.get("update", 0), acts.get("insert", 0)))
    for a in p["already"]:
        out("  already: %s: stored %s" % (a["title"], a["live"]))
    for o in p["ops"]:
        if o["action"] == "pin insert":
            out("  pin insert: %s: the Catalog already reads %s; the stored row pins it" % (o["title"], o["code"]))
    out("  live source: %s; overwrites a person's save: %s"
        % (", ".join("%s %d" % kv for kv in sorted(Counter(r["live_source"] for r in rows).items())),
           ", ".join("%s %d" % kv for kv in sorted(Counter(r["overwrites_person_save"] for r in rows).items()))))
    out("  every new_code is in the Common Subjects Pick List; held, not in the file: %s" % "; ".join(sorted(CORR_HELD)))
    for s in p["skipped"]:
        out("  skipped: %s: expected %s, live %s: %s" % (s["title"], s["expected"], s["live"], s["why"]))


def run_corrections(mode=None, key=None, cur=None, storage=None, rows=None, pick=None, catalog=None, run_id="",
                    now=None, out_dir=OUT_DIR, index_path=None, out=print):
    rows = rows if rows is not None else read_corrections(pick=pick)
    pick = pick if pick is not None else current_pick_list()
    missing = sorted({r["new_code"] for r in rows if r["new_code"] not in pick})
    if missing:   # the same check again, on rows a caller passed in
        raise SystemExit("REFUSING: new_code(s) the Common Subjects Pick List does not hold: %s" % missing)
    live = None
    if mode in ("on", "preview"):
        if cur is None:
            if not key:
                sys.exit("--save needs SUPABASE_SERVICE_KEY (the fresh read and the write go through it).")
            cur = Curation(key)
        live = cur.subjects()
        if catalog is None:
            catalog = catalog_subjects()
    p = corr_plan(rows, live, catalog)
    corr_describe(rows, p, mode, out)
    counts = corr_counts(rows, p)
    res = {"planned": len(p["ops"]), "rows": counts["rows"], "counts": counts, "plan": p}
    header = {"filing": CORR_FILING, "ruling": CORR_RULING, "csv": os.path.relpath(CORR_CSV_PATH, ROOT),
              "corrects": "saved_2026-12-06T14-47-52Z.json", "held_not_in_file": sorted(CORR_HELD),
              "max_rows": CORR_MAX_ROWS, "counts": counts, "already": p["already"]}
    if mode == "preview":
        path = os.path.join(out_dir, "preview_%s.json" % _ts(now))
        _write_json(path, dict({"mode": "preview", "at": _ts(now), "run_id": run_id, "cohort": CORR_COHORT}, **header,
                               ops=_public_ops(p["ops"]), skipped=p["skipped"]))
        res["report"] = path
    if mode == "on" and counts["rows"] > CORR_MAX_ROWS:
        raise SystemExit("REFUSING: the corrections plan writes %d rows, more than the %d declared; nothing is written"
                         % (counts["rows"], CORR_MAX_ROWS))
    if mode == "on":
        if storage is None and key:
            import _receipt_store as RS
            storage = RS.Storage(key)
        res.update(save(p, None, cur, storage=storage, run_id=run_id, now=now, out_dir=out_dir, index_path=index_path,
                        out=out, cohort=CORR_COHORT, header=header))
    return res


# ── the Dec 7 filing: corrections, the nosubj picks, the PLMB cross-references ──
#
# Three files in kb/reference/exhibits_production_2026-12-07/, loaded in one pass and one receipt, in this order:
#   1. subject_corrections.csv, 25 rows (Sam approved all 25 on 2026-12-07 at 5:59 AM PT in the Exhibits chat, "all yes
#      on 25-row"; G1776 Keyboard Skills was dropped at Subjects' request and is not in the file). 20 rows overwrite a
#      save (17 a person's, 3 Sam's own earlier picks: G1359 HMDT to PLMB, G0095 ARTS to GFCD, G0600 DTTC to DIET),
#      G0876 overwrites an Exhibits 60+ guess, and G0050-G0053 are new SMTL assignments (current_code blank).
#   2. nosubj_assignments.csv, 59 rows: Sam's picks of Dec 7 5:49 AM PT for the 59 credentials with no common subject,
#      all new assignments (current_code blank on every row). Keyed by the exact title, as nosubjOf() reads it.
#   3. cross_references.csv, 23 rows: primary SMTL, cross-reference PLMB (the 19 UA Local 342 rows of file 2 and
#      G0050-G0053 of file 1). Written to cross_ref_subjects, a JSON array of common subject codes on the same
#      _CREDENTIAL_REVIEW record. It is additive: it never replaces subj_override, never changes a college's local
#      subject code, and subject counts keep counting the primary only. Each code is a current Pick List code, with no
#      duplicates and never the primary (cross_ref_problems()). The Exhibits List reads it (exhibits.js, xrefOf).
#
# The key is the title. G0050-G0053 each hold two titles Sam marked "(no fold)" (title_changes.csv of Dec 5), so each
# of those rows writes both final titles (DEC7_GROUP_TITLES). Adobe Photoshop 1 is two groups (G0094, G0095) with one
# title and one code: one write.
#
# The guard reads the EFFECTIVE subject, as the Dec 6 filing does (the stored subj_override, else the Catalog's):
#   - a current_code: the Dec 6 rules (update a stored current_code, insert where the Catalog reads current_code, pin
#     insert where it reads new_code, already where new_code is stored, skip anything else);
#   - a blank current_code (a new assignment): insert where nothing is stored and the Catalog reads nothing; pin insert
#     where the Catalog already reads new_code; already where new_code is stored; an update where the stored value is
#     the nightly fill's guess (kb/_exhibit_subject_fill.py's cohort; Sam's word beats a machine guess); skip anything
#     else (a person's or another filing's value the file did not expect).
# A cross-reference is written only where the title's primary is SMTL once the primaries are in: an op that wrote SMTL
# this run (`requires`, checked at write time) or a stored SMTL; a stored cross_ref_subjects is never overwritten.
# One cohort, exhibit-subject-dec7-s777@bot; the receipt keeps every before-image, and mode=undo restores them.

DEC7_FILING = "dec7_2026-12-07"
DEC7_DIR = os.path.join(HERE, "reference", "exhibits_production_2026-12-07")
DEC7_CORR_CSV = os.path.join(DEC7_DIR, "subject_corrections.csv")
DEC7_NOSUBJ_CSV = os.path.join(DEC7_DIR, "nosubj_assignments.csv")
DEC7_XREF_CSV = os.path.join(DEC7_DIR, "cross_references.csv")
DEC7_COHORT = "exhibit-subject-dec7-s777@bot"
DEC7_CORR_WORDS = "Sam, Exhibits subject corrections Dec 7, 2026"
DEC7_NOSUBJ_WORDS = "Sam, Exhibits subject picks for credentials with no common subject, Dec 7, 2026"
FIELD_XREF = "cross_ref_subjects"
DEC7_CORR_COLUMNS = ["group_id", "title", "current_code", "new_code", "reason", "live_source", "overwrites_person_save",
                     "overwrites_sam_pick", "note"]
DEC7_NOSUBJ_COLUMNS = ["group_id", "title", "current_code", "new_code", "source", "new_assignment", "cross_ref_codes",
                       "note"]
DEC7_XREF_COLUMNS = ["group_id", "title", "primary_code", "cross_ref_code", "source"]
DEC7_COUNTS = {"corrections": 25, "nosubj": 59, "xref": 23}
DEC7_EXCLUDED_GROUPS = {"G1776"}   # Keyboard Skills, dropped at Subjects' request
DEC7_GROUP_TITLES = {
    "G0050": ("SMART Sheet Metal Apprenticeship: Year 1", "Sheet Metal Apprenticeship: Year 1"),
    "G0051": ("SMART Sheet Metal Apprenticeship: Year 2", "Sheet Metal Apprenticeship: Year 2"),
    "G0052": ("SMART Sheet Metal Apprenticeship: Year 3", "Sheet Metal Apprenticeship: Year 3"),
    "G0053": ("SMART Sheet Metal Apprenticeship: Year 4", "Sheet Metal Apprenticeship: Year 4"),
}
# The declared ceiling (Rule 10): 28 correction titles and 59 nosubj titles, two fields each, and 27 cross-reference
# titles, one field each.
DEC7_MAX_ROWS = 2 * 28 + 2 * 59 + 27
DEC7_RULING = ("Sam approved the Dec 7 exhibit subject corrections (25 rows) on 2026-12-07 at 5:59 AM PT in the Exhibits "
               "chat (\"all yes on 25-row\") and picked the subjects of the 59 credentials with no common subject, with "
               "PLMB cross-references on 23 sheet metal titles, at 5:49 AM PT; one pass, primaries before "
               "cross-references, written only while the effective subject is the one each file expects")


def _read_checked(path, columns):
    with open(path, encoding="utf-8-sig", newline="") as f:
        header = next(csv.reader(f), [])
    if header != columns:
        raise SystemExit("REFUSING: %s has columns %s, not %s" % (os.path.relpath(path, ROOT), header, columns))
    return read_csv(path)


def dec7_keys(r):
    """The _CREDENTIAL_REVIEW titles one filed row writes: both titles of a G0050-G0053 group, else the row's title."""
    return list(DEC7_GROUP_TITLES.get(r.get("group_id") or "", ())) or [r["title"]]


def cross_ref_problems(primary, codes, pick):
    """What is wrong with a cross_ref_subjects value, in words (an empty list when it may be written)."""
    out = []
    if not codes:
        out.append("no code")
    dup = sorted(c for c, n in Counter(codes).items() if n > 1)
    if dup:
        out.append("a code twice: %s" % ", ".join(dup))
    if primary in codes:
        out.append("the primary %s is not a cross-reference" % primary)
    off = sorted(set(c for c in codes if c not in pick))
    if off:
        out.append("not a common subject code: %s" % ", ".join(off))
    return out


def read_dec7(pick=None):
    """The three files, checked, as targets: (primaries in load order, cross-references)."""
    pick = current_pick_list() if pick is None else pick
    corr = _read_checked(DEC7_CORR_CSV, DEC7_CORR_COLUMNS)
    nos = _read_checked(DEC7_NOSUBJ_CSV, DEC7_NOSUBJ_COLUMNS)
    xref = _read_checked(DEC7_XREF_CSV, DEC7_XREF_COLUMNS)
    got = {"corrections": len(corr), "nosubj": len(nos), "xref": len(xref)}
    if got != DEC7_COUNTS:
        raise SystemExit("REFUSING: the Dec 7 files hold %s rows, not %s" % (got, DEC7_COUNTS))
    bad = sorted({r["group_id"] for r in corr + nos + xref} & DEC7_EXCLUDED_GROUPS)
    if bad:
        raise SystemExit("REFUSING: an excluded group is in the Dec 7 files: %s" % bad)
    if any("awaiting Sam confirmation" in r["reason"] for r in corr):
        raise SystemExit("REFUSING: a correction's reason still reads 'awaiting Sam confirmation'; Sam confirmed all 25")
    prim, where = [], {}
    for part, rows, words in (("corrections", corr, DEC7_CORR_WORDS), ("nosubj", nos, DEC7_NOSUBJ_WORDS)):
        for r in rows:
            if not r["title"] or not r["new_code"] or r["current_code"] == r["new_code"]:
                raise SystemExit("REFUSING: a %s row without a title or new_code, or with the two codes equal: %s"
                                 % (part, r["title"]))
            if r["new_code"] not in pick:
                raise SystemExit("REFUSING: %s: %s" % (r["title"], pick_refusal(r["new_code"])))
            for title in dec7_keys(r):
                x = where.get(title)
                if x is not None:
                    if (x["code"], x["current_code"], x["part"]) != (r["new_code"], r["current_code"], part):
                        raise SystemExit("REFUSING: %s is filed twice with different codes" % title)
                    x["group_ids"].append(r["group_id"])
                    for f in ("overwrites_person_save", "overwrites_sam_pick"):   # one group's mark marks the title
                        if r.get(f) == "yes":
                            x[f] = "yes"
                    continue
                x = {"title": title, "group_ids": [r["group_id"]], "part": part, "current_code": r["current_code"],
                     "code": r["new_code"], "subj_source": words, "live_source": r.get("live_source", ""),
                     "overwrites_person_save": r.get("overwrites_person_save", "no"),
                     "overwrites_sam_pick": r.get("overwrites_sam_pick", "no"),
                     "filed_title": r["title"]}
                where[title] = x
                prim.append(x)
    xs, xby = [], {}
    for r in xref:
        for title in dec7_keys(r):
            p = where.get(title)
            if p is None or p["code"] != r["primary_code"]:
                raise SystemExit("REFUSING: the cross-reference on %s names primary %s, which neither Dec 7 file gives "
                                 "it" % (title, r["primary_code"]))
            x = xby.get(title)
            if x is None:
                x = xby[title] = {"title": title, "group_ids": [r["group_id"]] if r["group_id"] else [], "part": "xref",
                                  "primary": r["primary_code"], "codes": [], "filed_title": r["title"]}
                xs.append(x)
            x["codes"].append(r["cross_ref_code"])
    for x in xs:
        why = cross_ref_problems(x["primary"], x["codes"], pick)
        if why:
            raise SystemExit("REFUSING: the cross-reference on %s: %s" % (x["title"], "; ".join(why)))
    # The nosubj file's own cross_ref_codes column must say the same as the cross-reference file.
    for r in nos:
        want = [c for c in (r["cross_ref_codes"] or "").replace(";", ",").split(",") if c.strip()]
        have = (xby.get(r["title"]) or {}).get("codes") or []
        if sorted(c.strip() for c in want) != sorted(have):
            raise SystemExit("REFUSING: %s: the nosubj file's cross_ref_codes %s differ from the cross-reference file's %s"
                             % (r["title"], want, have))
    return prim, xs


def xref_value(codes):
    return json.dumps(list(codes), separators=(",", ":"))


def xref_codes(value):
    """A stored cross_ref_subjects value as a list ([] when empty or unreadable)."""
    try:
        v = json.loads(value or "[]")
    except ValueError:
        return []
    return [str(c) for c in v] if isinstance(v, list) else []


def _overwrites(x, before):
    """What a write over `before` overwrites, in words, from the file's marks and the live row."""
    if before is None:
        return "nothing (insert)"
    if x.get("overwrites_sam_pick") == "yes":
        return "Sam's earlier pick"
    if x.get("overwrites_person_save") == "yes":
        return "a person's save"
    if str(x.get("live_source") or "").startswith("Exhibits "):
        return "an %s guess" % x["live_source"]
    if str(before.get("reviewer_email") or "") == FILL.COHORT:
        return "the nightly fill's guess"
    return "a saved value (%s)" % (public_image(before) or {}).get("reviewer_label")


def dec7_plan(prim, xs, live=None, catalog=None):
    """The ops, primaries first, then cross-references; `live` None plans from the files alone."""
    ops, skipped, already = [], [], []
    wrote = {}
    for x in prim:
        base = {k: x[k] for k in ("title", "group_ids", "part", "current_code", "code", "subj_source", "live_source",
                                  "overwrites_person_save", "overwrites_sam_pick", "filed_title")}
        base["source"] = DEC7_FILING
        key = KEY_PREFIX + x["title"]
        if live is None:
            ops.append(dict(base, action="planned", overwrites="read at the live read", rows=[
                {"course_id": key, "field": f, "value": v, "reviewer_email": DEC7_COHORT, "action": "planned",
                 "before": None} for f, v in ((FIELD_SUBJ, x["code"]), (FIELD_SOURCE, x["subj_source"]))]))
            wrote[x["title"]] = x["code"]
            continue
        lv = live.get(x["title"]) or {}
        cur, src = lv.get(FIELD_SUBJ), lv.get(FIELD_SOURCE)
        stored = (cur or {}).get("value") or ""
        shown = (catalog or {}).get(x["title"]) or ""
        action = None
        if cur is not None and stored:
            if stored == x["code"]:
                already.append({"title": x["title"], "part": x["part"], "code": x["code"], "live": stored,
                                "from": "stored subj_override", "saved_by": public_image(cur)["reviewer_label"]})
                continue
            if x["current_code"] and stored == x["current_code"]:
                action = "update"
            elif not x["current_code"] and str(cur.get("reviewer_email") or "") == FILL.COHORT:
                action = "update"
        elif x["current_code"]:
            action = {x["current_code"]: "insert", x["code"]: "pin insert"}.get(shown)
        else:
            action = {"": "insert", x["code"]: "pin insert"}.get(shown)
        if action is None:
            skipped.append({"title": x["title"], "part": x["part"], "expected": x["current_code"] or "(no subject)",
                            "live": stored or shown or None,
                            "from": "stored subj_override" if stored else "the Catalog's articulations",
                            "why": "the effective subject is not the one the file expects; nothing is written",
                            "live_row": public_image(cur)})
            continue
        rows = []
        for field, value, before in ((FIELD_SUBJ, x["code"], cur), (FIELD_SOURCE, x["subj_source"], src)):
            rows.append({"course_id": key, "field": field, "value": value, "reviewer_email": DEC7_COHORT,
                         "action": "insert" if before is None else "update", "before": before})
        ops.append(dict(base, action=action, overwrites=_overwrites(x, cur), current_live=stored or shown or None,
                        rows=rows))
        wrote[x["title"]] = x["code"]
    for x in xs:
        key = KEY_PREFIX + x["title"]
        value = xref_value(x["codes"])
        base = {"title": x["title"], "group_ids": x["group_ids"], "part": "xref", "primary": x["primary"],
                "codes": x["codes"], "source": DEC7_FILING, "filed_title": x["filed_title"]}
        if live is None:
            ops.append(dict(base, action="planned", requires=[[key, FIELD_SUBJ]], rows=[
                {"course_id": key, "field": FIELD_XREF, "value": value, "reviewer_email": DEC7_COHORT,
                 "action": "planned", "before": None}]))
            continue
        lv = live.get(x["title"]) or {}
        stored_primary = ((lv.get(FIELD_SUBJ) or {}).get("value") or "")
        if wrote.get(x["title"]) == x["primary"]:
            requires = [[key, FIELD_SUBJ]]
        elif stored_primary == x["primary"]:
            requires = []
        else:
            skipped.append({"title": x["title"], "part": "xref", "expected": x["primary"], "live": stored_primary or None,
                            "from": "stored subj_override",
                            "why": "the primary is not %s and this pass does not write it; no cross-reference is "
                                   "written" % x["primary"]})
            continue
        cur = lv.get(FIELD_XREF)
        if cur is not None:
            if sorted(xref_codes(cur.get("value"))) == sorted(x["codes"]):
                already.append({"title": x["title"], "part": "xref", "code": value, "live": cur.get("value"),
                                "from": "stored cross_ref_subjects", "saved_by": public_image(cur)["reviewer_label"]})
            else:
                skipped.append({"title": x["title"], "part": "xref", "expected": "(none)", "live": cur.get("value"),
                                "from": "stored cross_ref_subjects",
                                "why": "a stored cross-reference is never overwritten", "live_row": public_image(cur)})
            continue
        ops.append(dict(base, action="insert", requires=requires, overwrites="nothing (insert)", rows=[
            {"course_id": key, "field": FIELD_XREF, "value": value, "reviewer_email": DEC7_COHORT, "action": "insert",
             "before": None}]))
    return {"ops": ops, "skipped": skipped, "already": already, "compare": {"compared": False, "titles": 0}}


def dec7_counts(p):
    """Counts per part: the 25 corrections, the 59 nosubj picks, the 23 cross-references, kept apart."""
    out = {}
    for part in ("corrections", "nosubj", "xref"):
        ops = [o for o in p["ops"] if o["part"] == part]
        acts = Counter(o["action"] for o in ops)
        out[part] = {"titles written": len(ops), "rows": sum(len(o["rows"]) for o in ops),
                     "already": sum(1 for a in p["already"] if a["part"] == part),
                     "skipped": sum(1 for s in p["skipped"] if s["part"] == part),
                     "actions": dict(sorted(acts.items())),
                     "overwrites": dict(sorted(Counter(o.get("overwrites") for o in ops if o["action"] == "update").items()))}
    out["rows"] = sum(len(o["rows"]) for o in p["ops"])
    return out


def dec7_describe(p, mode, out=print):
    c = dec7_counts(p)
    for part, n in (("corrections", 25), ("nosubj", 59), ("xref", 23)):
        k = c[part]
        out("Dec 7 %s (%d filed rows): %d title(s) to write (%s), %d already, %d skipped; %d row(s)%s"
            % (part, n, k["titles written"], ", ".join("%s %d" % kv for kv in k["actions"].items()) or "none",
               k["already"], k["skipped"], k["rows"],
               {"on": "", "preview": " (preview: nothing written)"}.get(mode, " (offline plan, no live read)")))
        if k["overwrites"]:
            out("  overwrites: %s" % ", ".join("%s %d" % kv for kv in k["overwrites"].items()))
    for s in p["skipped"]:
        out("  skipped (%s): %s: expected %s, live %s: %s" % (s["part"], s["title"], s["expected"], s["live"], s["why"]))


def run_dec7(mode=None, key=None, cur=None, storage=None, pick=None, catalog=None, run_id="", now=None,
             out_dir=OUT_DIR, index_path=None, out=print):
    prim, xs = read_dec7(pick=pick)
    live = None
    if mode in ("on", "preview"):
        if cur is None:
            if not key:
                sys.exit("--save needs SUPABASE_SERVICE_KEY (the fresh read and the write go through it).")
            cur = Curation(key)
        live = cur.subjects()
        if catalog is None:
            catalog = catalog_subjects()
    p = dec7_plan(prim, xs, live, catalog)
    dec7_describe(p, mode, out)
    counts = dec7_counts(p)
    res = {"planned": len(p["ops"]), "rows": counts["rows"], "counts": counts, "plan": p}
    header = {"filing": DEC7_FILING, "ruling": DEC7_RULING,
              "csv": [os.path.relpath(x, ROOT) for x in (DEC7_CORR_CSV, DEC7_NOSUBJ_CSV, DEC7_XREF_CSV)],
              "order": "corrections, then nosubj, then the cross-references (each requires its SMTL primary)",
              "excluded_groups": sorted(DEC7_EXCLUDED_GROUPS), "max_rows": DEC7_MAX_ROWS, "counts": counts,
              "already": p["already"]}
    if mode == "preview":
        path = os.path.join(out_dir, "preview_%s.json" % _ts(now))
        _write_json(path, dict({"mode": "preview", "at": _ts(now), "run_id": run_id, "cohort": DEC7_COHORT}, **header,
                               ops=_public_ops(p["ops"]), skipped=p["skipped"]))
        res["report"] = path
    if mode == "on" and counts["rows"] > DEC7_MAX_ROWS:
        raise SystemExit("REFUSING: the Dec 7 plan writes %d rows, more than the %d declared; nothing is written"
                         % (counts["rows"], DEC7_MAX_ROWS))
    if mode == "on":
        if storage is None and key:
            import _receipt_store as RS
            storage = RS.Storage(key)
        res.update(save(p, None, cur, storage=storage, run_id=run_id, now=now, out_dir=out_dir, index_path=index_path,
                        out=out, cohort=DEC7_COHORT, header=header))
    return res


# ── the run ─────────────────────────────────────────────────────────────────

def describe(t, p, mode, out=print):
    by_src = Counter(o["source"] for o in p["ops"])
    by_act = Counter(o["action"] for o in p["ops"])
    by_filing = Counter(o.get("filing") for o in p["ops"] if o["source"] == "Sam")
    out("common subjects (note 2 of 3): %d title(s) to write (%s; %s), %d already as filed, %d skipped%s"
        % (len(p["ops"]), ", ".join("%s %d" % (s, by_src.get(s, 0)) for s in PRECEDENCE),
           ", ".join("%s %d" % (a, by_act.get(a, 0)) for a in ("insert", "update")), len(p["already"]),
           len(p["skipped"]), {"on": "", "preview": " (preview: nothing written)"}.get(mode, " (offline plan, no live read)")))
    out("  Sam's word by filing: Dec 4 %d (cutoff %s), Dec 5 %d (cutoff %s)"
        % (by_filing.get("Dec 4", 0), CUTOFF, by_filing.get("Dec 5", 0), CUTOFF_DEC5))
    out("  held titles (%d, every row skipped; hunt row %s): %s" % (len(t["held"]), HELD_HUNT_ROW, "; ".join(
        "%s (%s)" % (h["title"], ", ".join(h["groups"])) for h in t["held"])))
    out("  titles with ' | ' skipped (not keys): %d" % len(t["pipe"]))
    nic = t.get("not_in_catalog") or []
    out("  not in the Catalog yet (written all the same, keyed by title): %d%s" % (len(nic), "".join(
        "\n    %s (%s): %s" % (x["title"], ", ".join(x["group_ids"]), x["code"]) for x in nic)))
    for s in p["skipped"]:
        out("  skipped: %s: filing %s, person's saved %s: %s%s" % (
            s["title"], s["file_code"], s["saved_code"], s["why"],
            "; hunt row " + s["hunt_row"] if s.get("hunt_row") else ""))
    c = p["compare"]
    if c.get("compared"):
        out("  existing (never written): %d titles, %d as filed, %d differ, %d with no subject live"
            % (c["titles"], c["same"], len(c["mismatch"]), len(c["no_subject_live"])))
        for m in c["mismatch"]:
            out("    differs: %s: file %s, live %s (%s)" % (m["title"], m["file"], m["live"], m["from"]))
    else:
        out("  existing (never written): %d titles; the comparison runs against the live read" % c["titles"])


def run_pick(rows=None, pick=None):
    """The pick list run() checks against: the one given; else, widened to former and hidden codes only for the
    Dec 4 and Dec 5 files as filed (rows None, read from disk); any other rows get today's current, visible list."""
    if pick is not None:
        return pick
    return pick_list(former=True, hidden=True) if rows is None else pick_list()


def run(mode=None, key=None, cur=None, storage=None, rows=None, pick=None, catalog=None, run_id="", now=None,
        out_dir=OUT_DIR, index_path=None, known=None, out=print):
    pick = run_pick(rows, pick)
    rows = rows if rows is not None else read_csv()
    t = targets(rows, pick)
    t["not_in_catalog"] = not_in_catalog(t, known if known is not None else catalog_titles())
    live = None
    if mode in ("on", "preview"):
        if cur is None:
            if not key:
                sys.exit("--save needs SUPABASE_SERVICE_KEY (the fresh read and the write go through it).")
            cur = Curation(key)
        live = cur.subjects()
        if catalog is None:
            catalog = catalog_subjects()
    p = plan(t, live, catalog)
    describe(t, p, mode, out)
    res = {"planned": len(p["ops"]), "rows": sum(len(o["rows"]) for o in p["ops"]), "plan": p, "targets": t}
    if mode == "preview":
        path = os.path.join(out_dir, "preview_%s.json" % _ts(now))
        _write_json(path, {"mode": "preview", "at": _ts(now), "run_id": run_id, "cohort": COHORT, "cutoff": CUTOFF,
                           "cutoffs": CUTOFFS, "ops": _public_ops(p["ops"]), "already": p["already"], "skipped": p["skipped"],
                           "compare_existing": p["compare"], "held": t["held"], "held_hunt_row": HELD_HUNT_ROW,
                           "not_in_catalog": t["not_in_catalog"], "pipe_skipped": t["pipe"]})
        res["report"] = path
    if mode == "on":
        if storage is None and key:
            import _receipt_store as RS
            storage = RS.Storage(key)
        res.update(save(p, t, cur, storage=storage, run_id=run_id, now=now, out_dir=out_dir, index_path=index_path,
                        out=out))
    return res


def main(argv=None):
    ap = argparse.ArgumentParser(description="load the Exhibits production filing's common subjects (deltas only)")
    ap.add_argument("--save", choices=["on", "preview"], help="on writes the rows; preview reads live and writes none")
    ap.add_argument("--undo", nargs="?", const="", default=None, metavar="RECEIPT",
                    help="put back what a receipt wrote (the newest saved_*.json when none is named)")
    ap.add_argument("--filing", choices=["production", CORR_FILING, DEC7_FILING, EMSMPL_FILING, NOSUBJ13_FILING],
                    default="production",
                    help="production (the Dec 4 and Dec 5 files), %s (Sam's Dec 6 corrections), %s (Sam's Dec 7 "
                         "corrections, nosubj picks and PLMB cross-references), %s (Sam's Dec 7 emergency-preparedness "
                         "and sheet metal/plumbing corrections) or %s (Sam's Dec 13 rulings on the 29 credentials with "
                         "no common subject)" % (CORR_FILING, DEC7_FILING, EMSMPL_FILING, NOSUBJ13_FILING))
    ap.add_argument("--run-id", default=os.environ.get("GITHUB_RUN_ID", ""))
    a = ap.parse_args(argv)
    key = (os.environ.get("SUPABASE_SERVICE_KEY") or "").strip()
    if a.undo is not None:
        if not key:
            sys.exit("--undo needs SUPABASE_SERVICE_KEY.")
        import _receipt_store as RS
        undo(Curation(key), a.undo or None, storage=RS.Storage(key))
        return 0
    if a.filing == CORR_FILING:
        run_corrections(a.save, key=key, run_id=a.run_id)
    elif a.filing == DEC7_FILING:
        run_dec7(a.save, key=key, run_id=a.run_id)
    elif a.filing == EMSMPL_FILING:
        run_emsmpl(a.save, key=key, run_id=a.run_id)
    elif a.filing == NOSUBJ13_FILING:
        run_nosubj13(a.save, key=key, run_id=a.run_id)
    else:
        run(a.save, key=key, run_id=a.run_id)
    return 0


# ── the Dec 7 emergency-preparedness and sheet metal/plumbing corrections ──
#
# Sam approved both filings on 2026-12-07 at 6:42 AM PT in the Exhibits chat ("yes, file both"). Primaries only:
# subj_override and subj_source on _CREDENTIAL_REVIEW::<title>, under exhibit-subject-emsmpl-s777@bot, one receipt.
#   emergency_prep.csv: 36 rows, 18 primary changes (14 FIRE to HLMS, 2 PUBS to HLMS, 1 CRIM to HLMS, G1346 BIOL to
#     FIRE), every one marked as overwriting a person's save. The 18 rows whose current_code equals new_code (the
#     stay/hold rows: Fire-titled FIRE, the hazmat FIRE rows, G1023 and G1024 PUBS) are cross-reference-only and are
#     not written. FEMA IS-200 is two groups (G1113, G1114) with one title: one write, so 17 titles.
#   smpl.csv: 32 rows, 30 primary changes (20 to PLMB, 10 to SMTL); G2388 and G0773 are cross-reference-only and are not
#     written. 29 overwrite a person's save; UA Local 342 Plumbers and Pipefitters Apprenticeship Work Experience (no
#     group_id, keyed by the exact title) overwrites Sam's own pick: WEXP from his 5:49 AM PT nosubj pick, replaced by
#     his 6:31 AM PT revision, PLMB.
# The cross_ref_codes columns are not read in this pass; no cross-reference is written.
#
# ORDER. The 5:49 AM WEXP on the Local 342 title is written by the Dec 7 filing of #4299 (dec7_2026-12-07, its
# nosubj_assignments.csv), which stays as cleared. This filing runs after it and overwrites WEXP with PLMB. mode=on
# refuses until a committed receipt under kb/exhibit_subject_out/production/ shows the dec7_2026-12-07 filing wrote
# that title's subj_override (emsmpl_order()); a preview runs either way and reports the order.
#
# The guard is the Dec 6 rule, on the effective subject (the stored subj_override, else the Catalog's): an UPDATE where
# current_code is stored, an INSERT where nothing is stored and the Catalog reads current_code (a pin insert where it
# reads new_code), already where new_code is stored, and a skip of any other value, listed. The receipt keeps every
# before-image, and mode=undo restores them.

EMSMPL_FILING = "emergency_smpl_2026-12-07"
EMSMPL_DIR = os.path.join(HERE, "reference", "exhibits_corrections_2026-12-07_emergency_smpl")
EMSMPL_FILES = (("emergency", os.path.join(EMSMPL_DIR, "emergency_prep.csv")),
                ("smpl", os.path.join(EMSMPL_DIR, "smpl.csv")))
EMSMPL_COHORT = "exhibit-subject-emsmpl-s777@bot"
EMSMPL_WORDS = {"emergency": "Sam, Exhibits subject corrections (emergency preparedness) Dec 7, 2026",
                "smpl": "Sam, Exhibits subject corrections (sheet metal and plumbing) Dec 7, 2026"}
EMSMPL_COLUMNS = ["group_id", "title", "current_code", "new_code", "reason", "live_source", "overwrites_person_save",
                  "overwrites_sam_pick", "cross_ref_codes", "source", "note"]
EMSMPL_ROWS = {"emergency": 36, "smpl": 32}
EMSMPL_CHANGES = {"emergency": 18, "smpl": 30}
EMSMPL_LOCAL342 = "UA Local 342 Plumbers and Pipefitters Apprenticeship Work Experience"
EMSMPL_AFTER = "dec7_2026-12-07"   # the filing that writes the Local 342 WEXP this one replaces
# The declared ceiling (Rule 10): 17 emergency titles and 30 smpl titles, two fields each.
EMSMPL_MAX_ROWS = 2 * (17 + 30)
EMSMPL_RULING = ("Sam approved the Dec 7 emergency-preparedness (18 primary changes) and sheet metal/plumbing (30 primary "
                 "changes) exhibit subject corrections on 2026-12-07 at 6:42 AM PT in the Exhibits chat (\"yes, file "
                 "both\"); primaries only, no cross-reference; written only while the effective subject is current_code; "
                 "the Local 342 Work Experience title replaces Sam's 5:49 AM PT WEXP pick (loaded by dec7_2026-12-07) "
                 "with his 6:31 AM PT revision, PLMB")


def read_emsmpl(pick=None):
    """The primary changes of both files, checked, as targets in file order (one per title)."""
    pick = current_pick_list() if pick is None else pick
    out, by = [], {}
    for part, path in EMSMPL_FILES:
        with open(path, encoding="utf-8-sig", newline="") as f:
            header = next(csv.reader(f), [])
        if header != EMSMPL_COLUMNS:
            raise SystemExit("REFUSING: %s has columns %s, not %s" % (os.path.relpath(path, ROOT), header, EMSMPL_COLUMNS))
        rows = read_csv(path)
        changes = [r for r in rows if r["current_code"] != r["new_code"]]
        if len(rows) != EMSMPL_ROWS[part] or len(changes) != EMSMPL_CHANGES[part]:
            raise SystemExit("REFUSING: %s holds %d rows and %d primary changes, not %d and %d"
                             % (part, len(rows), len(changes), EMSMPL_ROWS[part], EMSMPL_CHANGES[part]))
        for r in changes:
            if not r["title"] or not r["current_code"] or not r["new_code"]:
                raise SystemExit("REFUSING: a %s row without a title, a current_code or a new_code: %s" % (part, r["title"]))
            if r["new_code"] not in pick:
                raise SystemExit("REFUSING: %s: %s" % (r["title"], pick_refusal(r["new_code"])))
            x = by.get(r["title"])
            if x is not None:
                if (x["current_code"], x["code"]) != (r["current_code"], r["new_code"]):
                    raise SystemExit("REFUSING: %s is filed twice with different codes" % r["title"])
                x["group_ids"].append(r["group_id"])
                continue
            sam = r["overwrites_sam_pick"] == "yes"
            x = by[r["title"]] = {
                "title": r["title"], "group_ids": [r["group_id"]], "part": part, "current_code": r["current_code"],
                "code": r["new_code"], "subj_source": EMSMPL_WORDS[part], "live_source": r["live_source"],
                "overwrites_person_save": r["overwrites_person_save"], "overwrites_sam_pick": r["overwrites_sam_pick"],
                "overwrites": ("Sam's earlier pick (his 5:49 AM PT %s, replaced by his 6:31 AM PT revision)" % r["current_code"]
                               if sam else "a person's save" if r["overwrites_person_save"] == "yes" else "none marked")}
            out.append(x)
    sam_titles = [x["title"] for x in out if x["overwrites_sam_pick"] == "yes"]
    if sam_titles != [EMSMPL_LOCAL342]:
        raise SystemExit("REFUSING: the Sam-pick overwrite is %s, not exactly %s" % (sam_titles, EMSMPL_LOCAL342))
    return out


def emsmpl_order(out_dir=OUT_DIR):
    """The committed receipt in which the dec7_2026-12-07 filing wrote the Local 342 title's subj_override, or None."""
    key = KEY_PREFIX + EMSMPL_LOCAL342
    names = sorted(n for n in os.listdir(out_dir) if n.startswith("saved_") and n.endswith(".json")) \
        if os.path.isdir(out_dir) else []
    for n in names:
        rec = json.load(open(os.path.join(out_dir, n), encoding="utf-8"))
        if rec.get("filing") != EMSMPL_AFTER:
            continue
        for o in rec.get("ops") or []:
            for r in o.get("rows") or []:
                if (r.get("course_id"), r.get("field"), r.get("value"), r.get("result")) == (key, FIELD_SUBJ, "WEXP", "written"):
                    return n
    return None


def emsmpl_plan(targets, live=None, catalog=None):
    """The Dec 6 guard over the targets; `live` None plans from the files alone."""
    ops, skipped, already = [], [], []
    for x in targets:
        base = {k: x[k] for k in ("title", "group_ids", "part", "current_code", "code", "subj_source", "live_source",
                                  "overwrites_person_save", "overwrites_sam_pick", "overwrites")}
        base["source"] = EMSMPL_FILING
        key = KEY_PREFIX + x["title"]
        if live is None:
            ops.append(dict(base, action="planned", rows=[
                {"course_id": key, "field": f, "value": v, "reviewer_email": EMSMPL_COHORT, "action": "planned",
                 "before": None} for f, v in ((FIELD_SUBJ, x["code"]), (FIELD_SOURCE, x["subj_source"]))]))
            continue
        lv = live.get(x["title"]) or {}
        cur, src = lv.get(FIELD_SUBJ), lv.get(FIELD_SOURCE)
        stored = (cur or {}).get("value") or ""
        shown = (catalog or {}).get(x["title"]) or ""
        if cur is not None and stored:
            if stored == x["code"]:
                already.append({"title": x["title"], "part": x["part"], "code": x["code"], "live": stored,
                                "from": "stored subj_override", "saved_by": public_image(cur)["reviewer_label"]})
                continue
            action = "update" if stored == x["current_code"] else None
        else:
            action = {x["current_code"]: "insert", x["code"]: "pin insert"}.get(shown)
        if action is None:
            skipped.append({"title": x["title"], "part": x["part"], "expected": x["current_code"],
                            "live": stored or shown or None,
                            "from": "stored subj_override" if stored else "the Catalog's articulations",
                            "why": "the effective subject is not current_code; nothing is written",
                            "live_row": public_image(cur)})
            continue
        rows = [{"course_id": key, "field": field, "value": value, "reviewer_email": EMSMPL_COHORT,
                 "action": "insert" if before is None else "update", "before": before}
                for field, value, before in ((FIELD_SUBJ, x["code"], cur), (FIELD_SOURCE, x["subj_source"], src))]
        ops.append(dict(base, action=action, current_live=stored or shown or None, rows=rows))
    return {"ops": ops, "skipped": skipped, "already": already, "compare": {"compared": False, "titles": 0}}


def emsmpl_counts(p):
    out = {}
    for part in ("emergency", "smpl"):
        ops = [o for o in p["ops"] if o["part"] == part]
        out[part] = {"titles written": len(ops), "rows": sum(len(o["rows"]) for o in ops),
                     "already": sum(1 for a in p["already"] if a["part"] == part),
                     "skipped": sum(1 for s in p["skipped"] if s["part"] == part),
                     "actions": dict(sorted(Counter(o["action"] for o in ops).items())),
                     "overwrites": dict(sorted(Counter(o["overwrites"] for o in ops if o["action"] == "update").items()))}
    out["rows"] = sum(len(o["rows"]) for o in p["ops"])
    return out


def emsmpl_describe(p, mode, order, out=print):
    c = emsmpl_counts(p)
    for part, n in (("emergency", 18), ("smpl", 30)):
        k = c[part]
        out("Dec 7 %s (%d primary changes): %d title(s) to write (%s), %d already, %d skipped; %d row(s)%s"
            % (part, n, k["titles written"], ", ".join("%s %d" % kv for kv in k["actions"].items()) or "none",
               k["already"], k["skipped"], k["rows"],
               {"on": "", "preview": " (preview: nothing written)"}.get(mode, " (offline plan, no live read)")))
        if k["overwrites"]:
            out("  overwrites: %s" % ", ".join("%s %d" % kv for kv in k["overwrites"].items()))
    out("  order: %s wrote %s's WEXP first: %s" % (EMSMPL_AFTER, EMSMPL_LOCAL342,
                                                  ("yes, receipt " + order) if order else "not yet (mode=on refuses)"))
    for s in p["skipped"]:
        out("  skipped (%s): %s: expected %s, live %s: %s" % (s["part"], s["title"], s["expected"], s["live"], s["why"]))


def run_emsmpl(mode=None, key=None, cur=None, storage=None, pick=None, catalog=None, run_id="", now=None,
               out_dir=OUT_DIR, index_path=None, out=print):
    targets = read_emsmpl(pick=pick)
    order = emsmpl_order(out_dir)
    if mode == "on" and order is None:
        raise SystemExit("REFUSING: no committed receipt shows the %s filing wrote %s's WEXP; load #4299's filing first "
                         "(this filing replaces that 5:49 AM PT pick); nothing is written" % (EMSMPL_AFTER, EMSMPL_LOCAL342))
    live = None
    if mode in ("on", "preview"):
        if cur is None:
            if not key:
                sys.exit("--save needs SUPABASE_SERVICE_KEY (the fresh read and the write go through it).")
            cur = Curation(key)
        live = cur.subjects()
        if catalog is None:
            catalog = catalog_subjects()
    p = emsmpl_plan(targets, live, catalog)
    emsmpl_describe(p, mode, order, out)
    counts = emsmpl_counts(p)
    res = {"planned": len(p["ops"]), "rows": counts["rows"], "counts": counts, "plan": p, "order": order}
    header = {"filing": EMSMPL_FILING, "ruling": EMSMPL_RULING,
              "csv": [os.path.relpath(path, ROOT) for _, path in EMSMPL_FILES],
              "primaries_only": "no cross_ref_codes column, stay/hold row or cross-reference-only row is written",
              "after": {"filing": EMSMPL_AFTER, "title": EMSMPL_LOCAL342, "receipt": order},
              "max_rows": EMSMPL_MAX_ROWS, "counts": counts, "already": p["already"]}
    if mode == "preview":
        path = os.path.join(out_dir, "preview_%s.json" % _ts(now))
        _write_json(path, dict({"mode": "preview", "at": _ts(now), "run_id": run_id, "cohort": EMSMPL_COHORT}, **header,
                               ops=_public_ops(p["ops"]), skipped=p["skipped"]))
        res["report"] = path
    if mode == "on" and counts["rows"] > EMSMPL_MAX_ROWS:
        raise SystemExit("REFUSING: the plan writes %d rows, more than the %d declared; nothing is written"
                         % (counts["rows"], EMSMPL_MAX_ROWS))
    if mode == "on":
        if storage is None and key:
            import _receipt_store as RS
            storage = RS.Storage(key)
        res.update(save(p, None, cur, storage=storage, run_id=run_id, now=now, out_dir=out_dir, index_path=index_path,
                        out=out, cohort=EMSMPL_COHORT, header=header))
    return res


# ── the Dec 13 rulings: the 29 credentials with no common subject ───────────
#
# Sam ruled on every credential in kb/exhibit_subject_out/worklist.json (written 2026-12-12T23:28Z: 29 credentials, 31
# exhibits) on 2026-12-13 between 8:05 and 8:09 AM PT in the Exhibits chat. COBIx filed the rulings on
# cobix/handoff-20261213 (handoffs/20261213/exhibits-nosubj-29/); the two files are committed here as filed (the CSV's
# CRLF line ends stored as LF by .gitattributes):
#   nosubj_rulings.csv   29 rows, one a credential: title, new_code, discipline, exhibits, colleges, local_courses,
#                        basis; current_code is blank on every row (a new assignment) and action is "filled".
#   nosubj_rulings.json  the same 29 as kb_curation rows (entity_key, field subj_override, value). The loader reads the
#                        CSV and refuses unless the JSON names the same titles with the same codes.
# 16 CARP, 6 HVAC, 3 DRAF, 3 CNST, 1 ENVS. Primaries only: subj_override and subj_source on _CREDENTIAL_REVIEW::<title>.
#
# The guard is the Dec 7 rule for a new assignment, on the effective subject (the stored subj_override, else the
# Catalog's): an INSERT where nothing is stored and the Catalog reads nothing (a pin insert where it already reads the
# ruled code); already where the ruled code is stored; an UPDATE where the stored value is the nightly fill's own
# (kb/_exhibit_subject_fill.py's cohort: Sam's word beats a machine's, and the fill may reach these titles first once
# it reads a course's whole code); a skip, listed, of any other value (a person's save or another filing's, which the
# rulings did not see). The receipt keeps every before-image, and mode=undo restores them.

NOSUBJ13_FILING = "nosubj_2026-12-13"
NOSUBJ13_DIR = os.path.join(HERE, "reference", "exhibits_production_2026-12-13")
NOSUBJ13_CSV = os.path.join(NOSUBJ13_DIR, "nosubj_rulings.csv")
NOSUBJ13_JSON = os.path.join(NOSUBJ13_DIR, "nosubj_rulings.json")
NOSUBJ13_COHORT = "exhibit-subject-nosubj-s803@bot"
NOSUBJ13_WORDS = "Sam, Exhibits subject rulings for credentials with no common subject, Dec 13, 2026"
NOSUBJ13_COLUMNS = ["title", "current_code", "new_code", "discipline", "action", "exhibits", "colleges", "local_courses",
                    "basis"]
NOSUBJ13_ROWS = 29
NOSUBJ13_CODES = {"CARP": 16, "HVAC": 6, "DRAF": 3, "CNST": 3, "ENVS": 1}
# The declared ceiling (Rule 10): 29 titles, two fields each.
NOSUBJ13_MAX_ROWS = 2 * NOSUBJ13_ROWS
NOSUBJ13_RULING = ("Sam ruled on all 29 credentials with no common subject (kb/exhibit_subject_out/worklist.json of "
                   "2026-12-12T23:28Z, 31 exhibits) on 2026-12-13 between 8:05 and 8:09 AM PT in the Exhibits chat, "
                   "relayed by COBIx on cobix/handoff-20261213: 16 CARP, 6 HVAC, 3 DRAF, 3 CNST, 1 ENVS; new "
                   "assignments, written only while the title has no subject or holds the nightly fill's own")


def read_nosubj13(pick=None):
    """The 29 rulings, checked, as targets in file order."""
    pick = current_pick_list() if pick is None else pick
    rows = _read_checked(NOSUBJ13_CSV, NOSUBJ13_COLUMNS)
    if len(rows) != NOSUBJ13_ROWS:
        raise SystemExit("REFUSING: the Dec 13 file holds %d rows, not %d" % (len(rows), NOSUBJ13_ROWS))
    out, seen = [], set()
    for r in rows:
        title = r["title"]
        if not title or not r["new_code"] or r["current_code"] or r["action"] != "filled":
            raise SystemExit("REFUSING: a Dec 13 row without a title or new_code, with a current_code, or not marked "
                             "filled: %s" % title)
        if " | " in title or title in seen:
            raise SystemExit("REFUSING: %s is not one title filed once" % title)
        if r["new_code"] not in pick:
            raise SystemExit("REFUSING: %s: %s" % (title, pick_refusal(r["new_code"])))
        seen.add(title)
        out.append({"title": title, "group_ids": [], "part": "nosubj", "current_code": "", "code": r["new_code"],
                    "subj_source": NOSUBJ13_WORDS, "discipline": r["discipline"], "exhibits": r["exhibits"],
                    "colleges": r["colleges"], "local_courses": r["local_courses"], "basis": r["basis"]})
    codes = dict(Counter(x["code"] for x in out))
    if codes != NOSUBJ13_CODES:
        raise SystemExit("REFUSING: the Dec 13 file's codes count %s, not %s" % (codes, NOSUBJ13_CODES))
    with open(NOSUBJ13_JSON, encoding="utf-8") as f:
        filed = json.load(f).get("kb_curation_rows") or []
    if any(k.get("field") != FIELD_SUBJ or not str(k.get("entity_key") or "").startswith(KEY_PREFIX) for k in filed):
        raise SystemExit("REFUSING: %s holds a row that is not a subj_override on a credential"
                         % os.path.relpath(NOSUBJ13_JSON, ROOT))
    if ({k["entity_key"][len(KEY_PREFIX):]: k.get("value") for k in filed} != {x["title"]: x["code"] for x in out}
            or len(filed) != len(out)):
        raise SystemExit("REFUSING: the Dec 13 CSV and JSON do not name the same titles with the same codes")
    return out


def nosubj13_plan(targets, live=None, catalog=None):
    """The Dec 7 new-assignment guard over the targets; `live` None plans from the files alone."""
    ops, skipped, already = [], [], []
    for x in targets:
        base = dict(x, source=NOSUBJ13_FILING)
        key = KEY_PREFIX + x["title"]
        if live is None:
            ops.append(dict(base, action="planned", overwrites="read at the live read", rows=[
                {"course_id": key, "field": f, "value": v, "reviewer_email": NOSUBJ13_COHORT, "action": "planned",
                 "before": None} for f, v in ((FIELD_SUBJ, x["code"]), (FIELD_SOURCE, x["subj_source"]))]))
            continue
        lv = live.get(x["title"]) or {}
        cur, src = lv.get(FIELD_SUBJ), lv.get(FIELD_SOURCE)
        stored = (cur or {}).get("value") or ""
        shown = (catalog or {}).get(x["title"]) or ""
        action = None
        if cur is not None and stored:
            if stored == x["code"] and str(cur.get("reviewer_email") or "") != FILL.COHORT:
                already.append({"title": x["title"], "part": x["part"], "code": x["code"], "live": stored,
                                "from": "stored subj_override", "saved_by": public_image(cur)["reviewer_label"]})
                continue
            if str(cur.get("reviewer_email") or "") == FILL.COHORT:
                action = "update"
        else:
            action = {"": "insert", x["code"]: "pin insert"}.get(shown)
        if action is None:
            skipped.append({"title": x["title"], "part": x["part"], "expected": "(no subject)",
                            "live": stored or shown or None,
                            "from": "stored subj_override" if stored else "the Catalog's articulations",
                            "why": "the title already has a subject the rulings did not see; nothing is written",
                            "live_row": public_image(cur)})
            continue
        rows = [{"course_id": key, "field": field, "value": value, "reviewer_email": NOSUBJ13_COHORT,
                 "action": "insert" if before is None else "update", "before": before}
                for field, value, before in ((FIELD_SUBJ, x["code"], cur), (FIELD_SOURCE, x["subj_source"], src))]
        ops.append(dict(base, action=action, current_live=stored or shown or None, rows=rows,
                        overwrites="nothing (insert)" if cur is None else "the nightly fill's own (%s)" % stored))
    return {"ops": ops, "skipped": skipped, "already": already, "compare": {"compared": False, "titles": 0}}


def nosubj13_counts(p):
    ops = p["ops"]
    return {"titles written": len(ops), "rows": sum(len(o["rows"]) for o in ops), "already": len(p["already"]),
            "skipped": len(p["skipped"]), "actions": dict(sorted(Counter(o["action"] for o in ops).items())),
            "by_code": dict(sorted(Counter(o["code"] for o in ops).items()))}


def run_nosubj13(mode=None, key=None, cur=None, storage=None, pick=None, catalog=None, run_id="", now=None,
                 out_dir=OUT_DIR, index_path=None, out=print):
    targets = read_nosubj13(pick=pick)
    live = None
    if mode in ("on", "preview"):
        if cur is None:
            if not key:
                sys.exit("--save needs SUPABASE_SERVICE_KEY (the fresh read and the write go through it).")
            cur = Curation(key)
        live = cur.subjects()
        if catalog is None:
            catalog = catalog_subjects()
    p = nosubj13_plan(targets, live, catalog)
    counts = nosubj13_counts(p)
    out("Dec 13 rulings (%d credentials): %d title(s) to write (%s), %d already, %d skipped; %d row(s)%s"
        % (NOSUBJ13_ROWS, counts["titles written"],
           ", ".join("%s %d" % kv for kv in counts["actions"].items()) or "none", counts["already"], counts["skipped"],
           counts["rows"], {"on": "", "preview": " (preview: nothing written)"}.get(mode, " (offline plan, no live read)")))
    for sk in p["skipped"]:
        out("  skipped: %s: expected %s, live %s: %s" % (sk["title"], sk["expected"], sk["live"], sk["why"]))
    res = {"planned": len(p["ops"]), "rows": counts["rows"], "counts": counts, "plan": p}
    header = {"filing": NOSUBJ13_FILING, "ruling": NOSUBJ13_RULING,
              "csv": [os.path.relpath(x, ROOT) for x in (NOSUBJ13_CSV, NOSUBJ13_JSON)],
              "primaries_only": "subj_override and subj_source; no cross-reference and no local subject code",
              "max_rows": NOSUBJ13_MAX_ROWS, "counts": counts, "already": p["already"]}
    if mode == "preview":
        path = os.path.join(out_dir, "preview_%s.json" % _ts(now))
        _write_json(path, dict({"mode": "preview", "at": _ts(now), "run_id": run_id, "cohort": NOSUBJ13_COHORT}, **header,
                               ops=_public_ops(p["ops"]), skipped=p["skipped"]))
        res["report"] = path
    if mode == "on" and counts["rows"] > NOSUBJ13_MAX_ROWS:
        raise SystemExit("REFUSING: the plan writes %d rows, more than the %d declared; nothing is written"
                         % (counts["rows"], NOSUBJ13_MAX_ROWS))
    if mode == "on":
        if storage is None and key:
            import _receipt_store as RS
            storage = RS.Storage(key)
        res.update(save(p, None, cur, storage=storage, run_id=run_id, now=now, out_dir=out_dir, index_path=index_path,
                        out=out, cohort=NOSUBJ13_COHORT, header=header))
    return res


if __name__ == "__main__":
    sys.exit(main())
