#!/usr/bin/env python3
"""Put a new catalog read in place of a program record that holds no course, or another program's courses (S880).

THE FAULT. On 2026-12-29 the live table held 83 Active programs whose catalog record has no course, and six whose courses
are another program's; College of the Desert's Agriculture Technician (36139), whose record file held outcomes and careers
alone and which has no live record, makes ninety. The read behind each had reached a department page, a general education
pattern, a neighbor's section or a page that did not finish loading. The college load adds a row only where none stands, so
these stayed.

WHAT `apply DIR` DOES. DIR holds verdicts.json, one entry for each program of the list, and a staged record for each one
the current catalog prints (DIR/<college>/<control number>.json, in the shape every record file has, with a staging
block that names its pages). Each staged record is written over the program's record file:
  its run        extracted_run is the GitHub run of the page read it came from. A college takes one run, its newest, so
                 one force= posts all of its new records and nothing else. The day numbers other hand batches use sort
                 below the runs the live rows hold, and the re-read would keep such a record out.
  its block      hand_filed, with the keys kb/_program_requirements_hand_filed.py writes (it builds the block), so the
                 confidence bar, the low flag and the hold against a later extraction work as they do there.
  what it keeps  an outcome or a career the earlier record held stands in the new record or in its notes. One that is
                 another program's is named in the manifest (another_programs) and is kept there alone.
                 Taft's six programs had no record file: their earlier read is the outcomes-only file of Dec 16, 2026
                 (kb/_taft_plo_handover_s819.py), which stays where it is and whose outcomes the new record carries.
apply stops before it writes anything where a record would lose one, where its title, award or number is not the earlier
file's, where another record of the college carries the run, or where the run is not newer than the one it replaces.

THE MANIFEST, kb/program_requirements_college/reread_20261229_empty_1.json, names every program of the list. A filed one
carries its pages, its confidence and what it replaced: the earlier file's git blob, sha256 and run, and the outcomes and
careers it held. One that is left carries its verdict and why.

THE AREA CHOICE BATCH, reread_20261230_area_choice (apply DIR --batch reread_20261230_area_choice). One record: Foothill's
General Studies: Science (06103) held its six area lists, 130 courses, as required in full. Its page asks for 20 units from
one category and for so many units from each of the four areas of the other, which is the 39.5 units it prints as its total.
The new record says so list by list. Its guard is tests/missing_records_s880t_test.py.

THE OWN ENTRY BATCH, reread_20261230_own_entry (apply DIR --batch reread_20261230_own_entry). Two records at Las Positas,
Occupational Safety (39074) and AAG Automotive Technician (45735), cited the catalog entry of a program with nearly the same
title, which asks for the same courses and units, and held that program's outcomes. No rule named them, since each placed
every course the state lists. Each now holds its own entry. Its guard is tests/missing_records_s880w_test.py.

THE CITRUS BATCH, reread_20261230_citrus (apply DIR --batch reread_20261230_citrus). Two records at Citrus held no course.
Cal-GETC (45031) had been read from the associate degree's own pattern, Option I, and its note named the right page, Option
II. Public Works Administration (11244) had been read from its discipline's page. The first batch had left both as closed to
the reader, which the college's catalog is not. Each now holds its own page. Its guard is tests/citrus_records_s881_test.py.

THE SECOND BATCH, reread_20261229_wrong_page_1 (apply DIR --batch reread_20261229_wrong_page_1). 59 records at 30 colleges
looked wrong on the live pages the same day: another program's page or courses, or letters a PDF's font had broken. Each has one
verdict in its manifest:
  right            the record is the program's own and stays; why quotes the page.
  filed            as above.
  letters_mended   the program's own record, with the broken letters mended (letters_mended, kb/_course_outcomes_headings.py).
                   Every outcome of the earlier record stands in the new one, mended.
  not_in_catalog   the current catalog prints no such program. The new record holds no course, no outcome and the address of the
                   college's own list, so the page of another program is no longer shown, and what the earlier record held is
                   named in another_programs. Only a program a round found absent is emptied
                   (kb/reference/programs/wrong_page_round_s880_2026-12-29.json); the round's letter is then its bar and its
                   one flag (catalog_absent, kb/_program_confidence_bar.py). The program stays Active.

THE THIRD BATCH, reread_20261230_wrong_page_2 (apply DIR --batch reread_20261230_wrong_page_2). The rule of the second round
(names_another, kb/_program_confidence_bar.py) named 65 more records whose page heading is the exact title of another program
of the college, and the rounds before it left 16 suspects. Each of the 81 has one verdict in its manifest: right, filed and
not_in_catalog as above, and
  closed           the college's catalog is closed to the page reader, so the record stays as it is until a person looks.
About half are older transfer degrees whose page now prints the newer version, Mathematics beside Mathematics 2.0. Where the
college's own list prints only the newer one, the older program is not in the current catalog: its record holds no course and
its first note says so in one sentence, "The 2026-27 catalog prints Mathematics 2.0 in its place."
(kb/reference/programs/wrong_page_round_s880b_2026-12-30.json).

THE FOURTH BATCH, reread_20261230_no_course (apply DIR --batch reread_20261230_no_course). On December 30, 2026 a program with
no courses was opened on CPL Pathways. 63 more live records at 31 colleges held none and had no answer from any round, and the
rounds before had left 17 programs as closed (Citrus's two aside). Each of the 80 has one verdict in its manifest: filed,
no_list_printed, not_in_catalog and closed, as above. Most of those not in the catalog carry the state's own mark for teach-out
only, and the read behind each had opened the nearest page. Their records are emptied by the round
kb/reference/programs/wrong_page_round_s881_2026-12-30.json. Closed is said only of a college whose catalog was asked for that
day and refused, or that a standing rule keeps the reader away from: Cypress, Fullerton and North Orange, closed in the first
batch, opened for every page.

THE FIFTH BATCH, reread_20261231_namesake (apply DIR --batch reread_20261231_namesake). On December 30, 2026 a check of
every live record named 125 at 61 colleges whose page is another program's: its heading is the exact title of a second program
of the college, or its courses are a second program's. 72 are older transfer degrees whose page prints the newer version. Each
that no earlier round had answered has one verdict in its manifest: right, filed, not_in_catalog and closed, as above, and the
emptied ones are in kb/reference/programs/wrong_page_round_s881b_2026-12-31.json. With it comes one more word of proof:
  closed           from this batch on, its why quotes the answer the catalog gave, the day it was asked and the run that asked:
                   asked 2026-12-31, run 52864650359: "403 Forbidden". apply refuses one that does not. On December 30 eight
                   colleges were called closed, and one page read showed that the catalog of one of them, Citrus, was open.

THE LIVE ROWS. This script reads and writes files only: no network, no database. Each college's row in the manifest has
the one line that puts its records in place, for the session that holds the go:
    gh workflow run program-requirements-college.yml -f step=reread -f college="<college>" -f force=<run>
The function behind it replaces a row only while it is unchecked and from an earlier run. Its receipt
(kb/receipts/program_requirement_records_college_reread_<slug>_<run>.json) holds each row's before-values and the rollback.
It reports a program with no live record as absent and adds nothing, so such a program (36139 of the first batch, 11314 of
the third) has the load's line in its place, which names it:
    gh workflow run program-requirements-college.yml -f step=load -f college="<college>" -f only=<control number>
A program with no live record whose record is emptied needs no line: no live row holds the wrong page, so there is none to put
right (seven of the third batch).

UNDO, for the files: git cat-file blob <before.blob> > <the record's path>; for a program whose earlier read is an
outcomes-only file (before.path) or that had no file (before is null), git rm the record. For the rows: the rollback in the
receipt of the re-read or the load.

    python3 kb/_program_records_read_again.py apply DIR [--batch BATCH]   # file the staged records, write the manifest
    python3 kb/_program_records_read_again.py --check     # each record on file is the one its batch's manifest names
Guards: tests/program_records_read_again_test.py, tests/program_records_wrong_page_test.py for the second batch,
tests/program_records_wrong_page_2_test.py for the third, tests/program_records_no_course_test.py for the fourth, and
tests/program_records_namesake_test.py for the fifth.
"""
from __future__ import annotations

import argparse
import copy
import functools
import glob
import hashlib
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import _program_requirements_hand_filed as H  # noqa: E402  (the hand_filed block, the record digest and the public line)

COLLEGE_DIR = H.COLLEGE_DIR
BATCH = "reread_20261229_empty_1"
MANIFEST = os.path.join(COLLEGE_DIR, "%s.json" % BATCH)
HANDOFF = {"branch": "claude/empty-records-s880", "by": "S880, the page reader's runs of 2026-12-28 and 2026-12-29",
           "filed_by": "S880, 2026-12-29"}
VERDICTS = {
    "filed": "the current catalog prints the program and its courses, and the new record stands in the old one's place",
    "no_list_printed": "the current catalog prints the program and names no course for it, or asks for courses by a rule",
    "not_printed": "the current catalog prints no such program",
    "closed": "the page that would answer is closed to the reader",
    "left": "left for a person, with the reason",
}
WAS = {"no_course": "the live record holds no course", "another_program": "the live record holds another program's courses",
       "no_live_record": "the program has no live record, and the read on file for it holds no course"}
WHAT = "New catalog reads in place of program records that held no course, or another program's courses"
NO_COURSE = "reread_20261230_no_course"
AREA_CHOICE = "reread_20261230_area_choice"
OWN_ENTRY = "reread_20261230_own_entry"
WRONG_PAGE = "reread_20261229_wrong_page_1"
WRONG_PAGE_2 = "reread_20261230_wrong_page_2"
CITRUS = "reread_20261230_citrus"
NAMESAKE = "reread_20261231_namesake"
# Each batch's own words. The first keeps its names, which its test and the scripts that read its manifest use.
BATCHES = {
    BATCH: {"what": WHAT, "handoff": HANDOFF, "verdicts": VERDICTS, "was": WAS},
    AREA_CHOICE: {
        "what": "A new catalog read in place of a program record that held each list of a choice as required in full",
        "handoff": {"branch": "claude/missing-records-18-s880", "by": "S880, the page reader's run of 2026-12-29", "filed_by": "S880, 2026-12-30"},
        "verdicts": {"filed": "the current catalog prints the program, and the new record stands in the old one's place"},
        "was": {"choices_as_required": "the record holds each area's list as required in full, where the page asks for units from it"},
    },
    OWN_ENTRY: {
        "what": "A new catalog read in place of two program records that held the entry of a program with nearly the same title",
        "handoff": {"branch": "claude/missing-records-21-s880", "by": "S880, the page reader's runs of 2026-12-30", "filed_by": "S880, 2026-12-30"},
        "verdicts": {"filed": "the current catalog prints the program, and the new record stands in the old one's place"},
        "was": {"another_page": "the record cites another program's entry, with the same courses, and holds that program's outcomes"},
    },
    CITRUS: {
        "what": "A new catalog read in place of two Citrus College records that cited another page and held no course",
        "handoff": {"branch": "claude/citrus-cal-getc-page-s881", "by": "S881, the page reader's runs of 2026-12-30", "filed_by": "S881, 2026-12-30"},
        "verdicts": {"filed": "the current catalog prints the program, and the new record stands in the old one's place"},
        "was": {"another_page": "the record cites a page that is not the program's own, and holds no course"},
    },
    WRONG_PAGE: {
        "what": "One verdict for each of 59 program records that looked wrong, and a new record where one was",
        "handoff": {"branch": "claude/wrong-page-records-s880", "by": "S880, the page reader's runs of 2026-12-27 to 2026-12-29",
                    "filed_by": "S880, 2026-12-29"},
        "verdicts": {
            "right": "the record is the program's own, and it stays as it is",
            "filed": "the current catalog prints the program, and the new record stands in the old one's place",
            "letters_mended": "the record is the program's own, and the new one has the letters its PDF's font had broken",
            "not_in_catalog": "the current catalog prints no such program: the new record holds no course, and its round says why",
        },
        "was": {"another_program": "the record holds another program's courses",
                "another_page": "the record names another program's page and holds no course",
                "broken_letters": "the record is the program's own, with letters its PDF's font broke",
                "live_row_alone": "the live record holds one long list of courses, and the repository holds no file of it",
                "own_page": "the record holds its own page"},
    },
    WRONG_PAGE_2: {
        "what": "One verdict for each of 81 program records whose page is, or may be, another program's, and a new record where one was",
        "handoff": {"branch": "claude/wrong-page-records-2-s880", "by": "S880, the page reader's runs of 2026-12-28 to 2026-12-30",
                    "filed_by": "S880, 2026-12-30"},
        "verdicts": {
            "right": "the record is the program's own, and it stays as it is",
            "filed": "the current catalog prints the program, and the new record stands in the old one's place",
            "not_in_catalog": "the current catalog prints no such program: the new record holds no course, and its round says why",
            "closed": "the catalog is closed to the page reader, so the record stays as it is until a person looks",
        },
        "was": {"another_program": "the record holds another program's courses",
                "another_page": "the record names another program's page and holds no course",
                "no_live_record": "the program has no live record, and the read on file for it is of another program's page",
                "own_page": "the record holds its own page"},
    },
    NO_COURSE: {
        "what": "One verdict for each of 80 programs whose catalog record held no course or was left as closed, and a new record where the catalog gives one",
        "handoff": {"branch": "claude/no-course-records-s881", "by": "S881, the page reader's runs of 2026-12-28 to 2026-12-30",
                    "filed_by": "S881, 2026-12-30"},
        "verdicts": {
            "filed": "the current catalog prints the program and its courses, and the new record stands in the old one's place",
            "no_list_printed": "the current catalog prints the program and names no course for it, or asks for courses by a rule",
            "not_in_catalog": "the current catalog prints no such program: the new record holds no course, and its round says why",
            "closed": "the catalog is closed to the page reader, so the record stays as it is until a person looks",
        },
        "was": {"no_course": "the live record holds no course",
                "another_program": "the record holds another program's courses",
                "another_page": "the record names another program's page and holds no course",
                "no_live_record": "the program has no live record, and the read on file for it is of another program's page"},
    },
    NAMESAKE: {
        "what": "One verdict for each of the program records that had been read from another program's page, and a new record where one was",
        "handoff": {"branch": "claude/namesake-pages-s881", "by": "S881, the page reader's runs of 2026-12-24 to 2026-12-31",
                    "filed_by": "S881, 2026-12-31"},
        "verdicts": {
            "right": "the record is the program's own, and it stays as it is",
            "filed": "the current catalog prints the program, and the new record stands in the old one's place",
            "not_in_catalog": "the current catalog prints no such program: the new record holds no course, and its round says why",
            "closed": "the catalog is closed to the page reader, so the record stays as it is until a person looks",
        },
        "was": {"another_program": "the record holds another program's courses",
                "another_page": "the record names another program's page and holds no course",
                "own_page": "the record holds its own page"},
    },
}
# The batches filed before December 31, 2026 say closed in their own words. Every batch after them quotes the catalog's answer.
CLOSED_IN_WORDS = (BATCH, AREA_CHOICE, OWN_ENTRY, CITRUS, WRONG_PAGE, WRONG_PAGE_2, NO_COURSE)
CLOSED_ANSWER = re.compile(r'\basked (20\d\d-[01]\d-[0-3]\d), run (\d{11}): "([^"]*[^"\s][^"]*)"')
NEW_RECORD = ("filed", "letters_mended", "not_in_catalog")     # the verdicts that write a record
REREAD = 'gh workflow run program-requirements-college.yml -f step=reread -f college="%s" -f force=%s'
LOAD = 'gh workflow run program-requirements-college.yml -f step=load -f college="%s" -f only=%s'


def _json(path: str):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def _dump(obj) -> str:
    return json.dumps(obj, ensure_ascii=False, indent=1) + "\n"


def record_path(slug: str, cn: str, dest: str = COLLEGE_DIR) -> str:
    return os.path.join(dest, slug, "records", "%s.json" % cn)


def earlier_path(slug: str, cn: str, dest: str = COLLEGE_DIR) -> str:
    """The file that says what the live row holds: the program's record, or its outcomes-only file where it has none."""
    only = os.path.join(dest, slug, "outcomes_only", "%s.json" % cn)
    path = record_path(slug, cn, dest)
    return only if os.path.exists(only) and not os.path.exists(path) else path


def held(rec: dict | None) -> dict:
    """What a record holds: its courses (counted) and its outcomes and careers, word for word."""
    r = (rec or {}).get("record") or {}
    p = r.get("program") or {}
    return {"courses": sum(1 + len(c.get("alternatives") or []) for b in r.get("blocks") or [] for c in b.get("courses") or []),
            "outcomes": list(p.get("outcomes") or []), "careers": list(p.get("careers") or [])}


def before(slug: str, path: str, dest: str = COLLEGE_DIR) -> dict | None:
    """The earlier read as it stands, named for the undo: None where the program has none."""
    if not os.path.exists(path):
        return None
    with open(path, "rb") as fh:
        raw = fh.read()
    rec = json.loads(raw)
    return {"path": "kb/program_requirements_college/" + os.path.relpath(path, dest).replace(os.sep, "/"),
            "blob": hashlib.sha1(b"blob %d\0" % len(raw) + raw).hexdigest(), "sha256": hashlib.sha256(raw).hexdigest(),
            # The digest an earlier batch's manifest pins the same file by, so its check can tell a replaced record.
            "filed_sha256": H.sha(H.before_outcomes(slug, rec)),
            "extracted_run": str(rec.get("extracted_run") or ""), "source_url": rec.get("source_url"), **held(rec)}


def lost(was: dict | None, new: dict, another: list) -> list[str]:
    """The outcomes and careers the earlier record held that the new one holds nowhere, less another program's."""
    now, notes = held(new), " ".join(new["record"].get("notes") or [])
    return [x for k in ("outcomes", "careers") for x in (was or {}).get(k) or []
            if x not in now[k] and x not in notes and x not in another]


def with_letters_mended(was: dict | None) -> dict | None:
    """What the earlier record held, with the letters its PDF's font broke mended."""
    import _course_outcomes_headings as LETTERS
    return was and {**was, **{k: [LETTERS.letters_mended(x) for x in was[k]] for k in ("outcomes", "careers")}}


def absent_from_catalog(slug: str, new: dict) -> bool:
    """True where a round found the program absent from its college's current catalog, or retired for Cal-GETC: the one
    ground on which a record is emptied."""
    import _program_confidence_bar as BAR      # imported here: the bar's own readers import this file
    return BAR.catalog_absent(slug, new) is not None


def pages_run(records: list[dict]) -> str:
    """A college's one run: the newest of the page reads its records came from."""
    return str(max(int(p["run"]) for r in records for p in r["staging"]["pages"]))


def runs_on_file(slug: str, dest: str = COLLEGE_DIR) -> dict:
    """{control number: extracted_run} of every record file of a college."""
    return {os.path.splitext(os.path.basename(p))[0]: str(_json(p).get("extracted_run") or "")
            for p in sorted(glob.glob(os.path.join(dest, slug, "records", "*.json")))}


def apply(src: str, dest: str = COLLEGE_DIR, log=print, batch: str = BATCH) -> dict:
    """File DIR's staged records and return the batch's manifest. Nothing is written until every record has passed."""
    verdicts, plan, out, own = _json(os.path.join(src, "verdicts.json")), {}, {}, BATCHES[batch]
    manifest = os.path.join(dest, "%s.json" % batch)
    earlier = _json(manifest) if os.path.exists(manifest) else {}
    kept = {(s, r["control_number"]): r.get("before") for s, c in (earlier.get("colleges") or {}).items() for r in c["records"]}
    for v in verdicts:
        if v["verdict"] not in own["verdicts"] or v["was"] not in own["was"] or not v.get("why"):
            raise ValueError("%s %s: verdict %r, was %r, why %r" % (v["slug"], v["control_number"], v["verdict"], v["was"], v.get("why")))
        if v["verdict"] == "closed" and batch not in CLOSED_IN_WORDS and not CLOSED_ANSWER.search(v["why"]):
            raise ValueError("%s %s: closed, and its why quotes no answer of the catalog with its day and its run, as in "
                             "asked 2026-12-31, run 52864650359: \"403 Forbidden\"" % (v["slug"], v["control_number"]))
        plan.setdefault(v["slug"], []).append(v)
    for slug, vs in plan.items():
        staged = {v["control_number"]: _json(os.path.join(src, slug, "%s.json" % v["control_number"])) for v in vs if v["verdict"] in NEW_RECORD}
        run = pages_run(list(staged.values())) if staged else None
        others = sorted(cn for cn, r in runs_on_file(slug, dest).items() if r == run and cn not in staged)
        if run and (others or not re.fullmatch(r"\d{11}", run)):
            raise ValueError("%s: run %s is carried by %r too" % (slug, run, others))
        records, left = [], []
        for v in vs:
            cn = v["control_number"]
            entry = {k: v[k] for k in ("control_number", "title", "award", "was", "verdict", "why")}
            entry.update({k: v[k] for k in ("catalog", "pages", "rechecks") if v.get(k)})
            if v["verdict"] not in NEW_RECORD:
                left.append(entry)
                continue
            s, path, first = staged[cn], record_path(slug, cn, dest), earlier_path(slug, cn, dest)
            st = s["staging"]
            # A second apply finds this batch's own record on file: what it replaced is the first apply's word.
            was = kept.get((slug, cn)) if (slug, cn) in kept else before(slug, first, dest)
            old = _json(first) if os.path.exists(first) else {}
            if (s["college"], s["control_number"], s["title"], s["award"]) != (v["college"], cn, v["title"], v["award"]):
                raise ValueError("%s %s: the staged record is of %r" % (slug, cn, (s["control_number"], s["title"], s["award"])))
            if old and (old.get("title"), old.get("award")) != (s["title"], s["award"]):
                raise ValueError("%s %s: the file on record is of %r" % (slug, cn, (old.get("title"), old.get("award"))))
            if was and int(was["extracted_run"]) >= int(run):
                raise ValueError("%s %s: run %s is not newer than %s" % (slug, cn, run, was["extracted_run"]))
            words = with_letters_mended(was) if v["verdict"] == "letters_mended" else was
            gone = lost(words, s, st.get("another_programs") or [])
            if gone:
                raise ValueError("%s %s: the earlier record's %r would be lost" % (slug, cn, gone[:3]))
            emptied = v["verdict"] == "not_in_catalog"
            if emptied != (not s["record"]["blocks"]) and batch != BATCH:
                raise ValueError("%s %s: %s, and its record holds %d lists" % (slug, cn, v["verdict"], len(s["record"]["blocks"])))
            if emptied and not (held(s) == {"courses": 0, "outcomes": [], "careers": []} and absent_from_catalog(slug, s)):
                raise ValueError("%s %s: no round finds the program absent from the catalog, so its record is not emptied" % (slug, cn))
            digest = hashlib.sha256(json.dumps(s, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
            new = H.hand_filed_record(s, digest, batch, {"extracted_run": run, "handoff": own["handoff"]})
            # The cohort key of outcomes added earlier (S819, S880) stays on a record that holds those outcomes and no other.
            # Where the new read has the program's own, or the program is in no catalog, the key goes with them into what
            # the record replaced, where the round that added them still reads it (at_round, kb/_program_outcomes_add.py).
            key = old.get("plo_handover")
            if isinstance(key, dict):
                theirs = [*((key.get("before") or {}).get("outcomes") or []), *(a["text"] for a in key.get("added") or [])]
                (new if held(new)["outcomes"] == theirs else was)["plo_handover"] = key
            hf = new["hand_filed"]
            now = held(new)
            if st.get("another_programs"):                      # the earlier record's words that are another program's
                entry["another_programs"] = st["another_programs"]
            if st.get("kept"):                                  # where the words it keeps are printed, if not on its pages
                entry["kept"] = {k: v for k, v in st["kept"].items() if k != "lines"}
            records.append({**entry, "confidence": hf["confidence"], "public": hf["public"], "flags": hf["flags"],
                            "match_confidence": hf["match_confidence"], "source_url": hf["source_url"], "pages": st["pages"],
                            "courses": now["courses"], "outcomes": len(now["outcomes"]), "careers": len(now["careers"]),
                            "path": "kb/program_requirements_college/%s/records/%s.json" % (slug, cn),
                            "sha256": H.sha(H.before_outcomes(slug, new)), "before": was})
            out[path] = new
        college = vs[0]["college"]
        if len({v["college"] for v in vs}) != 1:
            raise ValueError("%s: two college names" % slug)
        # The re-read replaces a row and adds none, so a program with no live record goes in by the load, by its number. An
        # emptied one needs no row: the page lists it with the programs the catalog does not print, row or none.
        absent = [r for r in records if r["was"] == "no_live_record"]
        added = [r["control_number"] for r in absent if r["verdict"] != "not_in_catalog"]
        plan[slug] = {"college": college, "extracted_run": run, "reread": REREAD % (college, run) if len(records) > len(absent) else None,
                      **({"load": LOAD % (college, ",".join(added))} if added else {}), "records": records, "left": left}
    for path, new in out.items():
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(_dump(new))
    recs = [r for c in plan.values() for r in c["records"]]
    every = recs + [r for c in plan.values() for r in c["left"]]
    man = {"what": own["what"], "batch": batch, "handoff": own["handoff"], "public_at": H.PUBLIC_AT, "programs": len(every),
           "filed": len(recs), "by_verdict": {k: sum(1 for r in every if r["verdict"] == k) for k in own["verdicts"]},
           "verdicts": own["verdicts"], "was": own["was"],
           "under_%d" % H.PUBLIC_AT: sum(1 for r in recs if not r["public"]),
           "undo": "the files: git cat-file blob <before.blob> > <path>, or git rm <path> where before is null or names another file; "
                   "the rows: the rollback in each receipt, kb/receipts/program_requirement_records_college_reread_<slug>_<run>.json "
                   "for a re-read and kb/receipts/program_requirement_records_college_<slug>_<run>.json for a load",
           "colleges": plan}
    with open(manifest, "w", encoding="utf-8") as fh:
        fh.write(_dump(man))
    log("%d programs: %s" % (len(every), ", ".join("%s %d" % kv for kv in man["by_verdict"].items())))
    return man


@functools.lru_cache(maxsize=4)
def _before_of(manifest_file: str, written: int) -> dict:
    """{(slug, control number): what its record replaced}, read once for each writing of the manifest."""
    return {(slug, r["control_number"]): r["before"] for slug, c in _json(manifest_file)["colleges"].items() for r in c["records"]}


def manifests(dest: str = COLLEGE_DIR) -> list[str]:
    """The manifest of each batch that has been filed."""
    return [p for p in (os.path.join(dest, "%s.json" % b) for b in BATCHES) if os.path.exists(p)]


def replaced(slug: str, cn: str, manifest_file: str | None = None) -> dict | None:
    """What a batch's record of a program replaced, for the check of the batch that filed the earlier one. Without a
    manifest every batch is asked, the first one first: no program is in two."""
    for path in [manifest_file] if manifest_file else manifests():
        was = _before_of(path, os.stat(path).st_mtime_ns).get((slug, cn)) if os.path.exists(path) else None
        if was:
            return copy.deepcopy(was)
    return None


def check(manifest_file: str = MANIFEST, dest: str = COLLEGE_DIR) -> list[str]:
    """Each record the manifest names is on file as it was filed (outcomes a later round added set aside), under its
    college's run, and no other record of the college carries that run. Returns the problems."""
    bad = []
    for slug, col in _json(manifest_file)["colleges"].items():
        mine = {r["control_number"]: r for r in col["records"]}
        for cn, run in runs_on_file(slug, dest).items():
            if (run == col["extracted_run"]) != (cn in mine) and col["extracted_run"]:
                bad.append("%s %s: carries run %s" % (slug, cn, run))
        for cn, r in mine.items():
            path = record_path(slug, cn, dest)
            if not os.path.exists(path):
                bad.append("%s %s: not filed" % (slug, cn))
            elif H.sha(H.before_outcomes(slug, _json(path))) != r["sha256"]:
                bad.append("%s %s: the filed record differs from the manifest" % (slug, cn))
    return bad


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("cmd", nargs="?", choices=("apply",))
    ap.add_argument("src", nargs="?")
    ap.add_argument("--batch", choices=tuple(BATCHES), default=BATCH)
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    if a.check:
        found = {path: check(path) for path in manifests()}
        for path, bad in found.items():
            for b in bad:
                print(b)
            print("%s: %s" % (os.path.splitext(os.path.basename(path))[0],
                              "every record matches the manifest" if not bad else "%d problems" % len(bad)))
        return 1 if any(found.values()) else 0
    if a.cmd == "apply" and a.src:
        apply(a.src, batch=a.batch)
        return 0
    ap.print_help()
    return 2


if __name__ == "__main__":
    sys.exit(main())
