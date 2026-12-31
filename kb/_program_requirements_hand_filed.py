#!/usr/bin/env python3
"""File hand-read program records beside a college's harvest records, ready for the college load (S811).

Sam, 2026-12-14: unblock the programs "Not complete yet" wherever possible. COBIx's Programs bot read 102 program
pages by plain GETs of the live catalogs (curriQunet JSON, eLumen's content API, PDF text), parsed them with
deterministic code (no model call) and scored them with the repo's own scorer
(kb/_program_requirements_score.py); handoff branch cobix/handoff-20261214, commit fae1860, folder
handoffs/20261214/programs-incomplete/staged/<slug>/records/<control>.json. Each file is the repo's record shape
plus a "staging" block (confidence 0-100, source URL, match reason, flags).

WHAT THIS FILES. Each staged record goes to kb/program_requirements_college/<slug>/records/<control>.json with:
  extracted_run  HAND_RUN ("20261214"): the load function asks a numeric run of six digits or more. It sorts below
                 every Actions run id, so a later step=reread, which posts the newest run's records, never picks it.
  hand_filed     {"batch": BATCH, "confidence": 0-100, "public": confidence >= PUBLIC_AT, "by", "source", ...}: the
                 staging block, renamed, with the handoff it came from. The load copies batch, confidence and public
                 into the live row's checks (load_rows), so one filter on checks->>'hand_filed' finds the batch.
A record a read already filed under that control number is never replaced: the filer refuses it and says so.

PUBLIC. public says which side of PUBLIC_AT the reader's confidence falls on. The display build shows every record of a
batch on CPL Pathways with that confidence as its bar, and one under the line with the flag hand_filed_low_confidence
too (S880; kb/_program_confidence_bar.py with_reader). Until then the build left a record under the line out until a
person confirmed it (S811; Sam, December 16, 2026: "the 193 below 80 load held").

KEPT ACROSS A READ. A later extraction of the college replaces records/ (file_run); a hand-filed record the run did
not file again stays (file_run keeps it), so the branch keeps showing what loaded.

THE LOAD runs after the merge through the established path, one dispatch a college, naming its keys:
  gh workflow run program-requirements-college.yml -f step=load -f college="<registry name>" -f only=<keys>
The load function inserts and never touches a row already there; its receipt names every inserted key and the
rollback (delete ... where checked = false and control_number in (...)). The plan (MANIFEST) lists each college's
dispatch line.

A SECOND BATCH (S819; Sam, 2026-12-16: "load the 46 inventory-only programs that turned up in their college
catalogs, from staged_matches/, as an add-only PR with an undo"). BATCHES names each batch: its hand run, the handoff
it came from, and, where the handoff carries one, the summary list (a CSV beside the staged folders) that names every
program of the ask. A program the list names and no staged record covers is left out and printed with the list's own
reason (LEFT_OUT in the manifest), so none drops silently; a staged record the list does not name refuses the filing.
The first batch is BATCH below, unchanged; --batch names another.

A THIRD BATCH (S880; Sam, 2026-12-26: "I would like to make another run at the missing pieces of our college
collections next. Maybe there are untried options to get the remaining catalog data"). MISSING holds eight programs of
the two colleges with the most active programs and no record: four San Francisco prints under the state's own title and
four Skyline prints under a new one (flag close_match_verify, under the public line, so the display build shows them with
a low bar and their flags until a person confirms the match). All 142 programs of the two colleges carry their verdict in
kb/reference/programs/catalog_check_round_s880_2026-12-28.json.

A FOURTH BATCH (S880, the same ask at the next two colleges). MISSING_2 holds the programs of Ohlone (48) and Mt. San
Antonio (45) that had no record and that the 2026-27 catalog prints. All 93 carry their verdict in
kb/reference/programs/catalog_check_round_s880b_2026-12-28.json.

A FIFTH BATCH (S880, the same ask at the next two colleges). MISSING_3 holds the programs of Golden West and Los Angeles
Southwest (41 each) that had no record and that the 2026-27 catalog prints. All 82 carry their verdict in
kb/reference/programs/catalog_check_round_s880c_2026-12-29.json.

A SIXTH BATCH (S880, the same ask at two more colleges). MISSING_4 holds the programs of San Diego College of Continuing
Education (41) that had no record and that its 2026-27 catalog prints. Glendale's catalog prints none of its 41 under their
own title and award, so it has no record here. All 82 carry their verdict in
kb/reference/programs/catalog_check_round_s880d_2026-12-29.json.

A SEVENTH BATCH (S880, the same ask at the next colleges). MISSING_5 holds the programs of Santa Barbara City (38), Orange
Coast (37), Saddleback (37) and College of the Desert (36) that had no record and that the 2026-27 catalog prints. College of
the Desert's Agriculture Technician (36139) prints and has no record here: the read already on file for it holds its outcomes
and careers, and a batch takes the place only of a file that holds nothing. All 148 carry their verdict in
kb/reference/programs/catalog_check_round_s880e_2026-12-29.json.

THE BATCHES MISSING_6 AND MISSING_7 (S880, the same ask at four more colleges). MISSING_6 holds the programs of Pasadena
and San Jose City (33 each) that had no record and that their 2026-27 catalogs print, and MISSING_7 those of College of
the Canyons (30) and Shasta (29). All 125 carry their verdict in kb/reference/programs/, in
catalog_check_round_s880f_2026-12-29.json and catalog_check_round_s880g_2026-12-29.json. Their records are read again,
word for word, by tests/missing_records_s880f_test.py and tests/missing_records_s880g_test.py.

THE BATCH MISSING_8 (S880, the same ask at four more colleges). It holds the programs of Fresno City (28), Butte (26), Gavilan
(26) and El Camino (27) that had no record and that their 2026-27 catalogs print. All 107 carry their verdict in
kb/reference/programs/catalog_check_round_s880h_2026-12-29.json, and tests/missing_records_s880h_test.py reads the records
again, word for word.

THE BATCH MISSING_9 (S880, the same ask at three more colleges). It holds the programs of College of Marin (26), Rio Hondo (26)
and Contra Costa (25) that had no record and that their 2026-27 catalogs print. All 77 carry their verdict in
kb/reference/programs/catalog_check_round_s880i_2026-12-29.json, and tests/missing_records_s880i_test.py reads the records
again, word for word.

THE BATCH MISSING_10 (S880, the same ask at four more colleges). It holds the programs of Mt. San Jacinto (25), Victor Valley
(23), College of San Mateo (23) and Los Angeles Mission (23) that had no record and that their 2026-27 catalogs print. All 94
carry their verdict in kb/reference/programs/catalog_check_round_s880j_2026-12-29.json, and tests/missing_records_s880j_test.py
reads the records again, word for word.
THE BATCH MISSING_11 (S880, the same ask at three more colleges). It holds the programs of Sierra (23), Sacramento City (22)
and San Joaquin Delta (22) that had no record and that their 2026-27 catalogs print. All 67 carry their verdict in
kb/reference/programs/catalog_check_round_s880k_2026-12-29.json, and tests/missing_records_s880k_test.py reads the records
again, word for word.

THE BATCH MISSING_12 (S880, the same ask at four more colleges). It holds the programs of Santa Rosa Junior College (25), Napa
Valley and Diablo Valley (19 each) and Cuesta (18) that had no record and that their 2026-27 catalogs print. All 81 carry their
verdict in kb/reference/programs/catalog_check_round_s880l_2026-12-29.json, and tests/missing_records_s880l_test.py reads the
records again, word for word.

THE BATCH MISSING_13 (S880, the same ask at four more colleges). It holds the programs of Los Angeles Pierce (21), West Los
Angeles (17), Los Angeles Harbor (14) and Imperial Valley (18) that had no record and that their 2026-27 catalogs print. All 70
carry their verdict in kb/reference/programs/catalog_check_round_s880m_2026-12-29.json, and tests/missing_records_s880m_test.py
reads the records again, word for word.
THE BATCH MISSING_15 (S880, the same ask at four more colleges). It holds the programs of Cerritos and Allan Hancock (16 each),
Riverside City and Irvine Valley (15 each) that had no record and that their 2026-27 catalogs print, and two of Allan Hancock's
whose earlier file named no course. All 62 carry their verdict in kb/reference/programs/catalog_check_round_s880q_2026-12-29.json,
and tests/missing_records_s880q_test.py reads the records again, word for word.

THE BATCH MISSING_14 (S880, the same ask at four more colleges). It holds the programs of Cerro Coso (18), Santa Ana and Laney
(17 each) and Hartnell (16) that had no record and that their 2026-27 catalogs print. All 68 carry their verdict in
kb/reference/programs/catalog_check_round_s880p_2026-12-29.json, and tests/missing_records_s880p_test.py reads the records
again, word for word.

THE BATCH MISSING_16 (S880, the same ask at four more colleges). It holds the programs of San Diego City and College of Alameda (14
each), and of Palomar (11), that had no record and that their 2026-27 catalogs print. Los Angeles Trade-Technical's catalog prints none
of its 12. All 51 carry their verdict in kb/reference/programs/catalog_check_round_s880r_2026-12-29.json, and
tests/missing_records_s880r_test.py reads the records again, word for word.

THE BATCH MISSING_17 (S880, the same ask at five more colleges). It holds the programs of Copper Mountain, Grossmont and Mendocino
(11 each), and of Solano and Yuba (10 each), that had no record and that their 2026-27 catalogs print. All 53 carry their verdict in
kb/reference/programs/catalog_check_round_s880s_2026-12-30.json, and tests/missing_records_s880s_test.py reads the records
again, word for word.

THE BATCH MISSING_18 (S880, the same ask at five more colleges, ten programs each). It holds the programs of MiraCosta, Feather
River and College of the Sequoias that had no record and that their 2026-27 catalogs print. The catalogs of East Los Angeles and
Crafton Hills print none of their ten. Two programs that MiraCosta's catalog prints stand beside the batch, since the loader left
them out then (HELD_3 below). All 50 carry their verdict in kb/reference/programs/catalog_check_round_s880t_2026-12-30.json, and
tests/missing_records_s880t_test.py reads the records again, word for word.
THE BATCH MISSING_19 (S880, the same ask at five more colleges). It holds the programs of Cosumnes River, Long Beach City, Mission,
Norco and San Diego Miramar (9 each) that had no record and that their 2026-27 catalogs print; Long Beach City's 11314 holds the
record another batch filed. All 45 carry their verdict in kb/reference/programs/catalog_check_round_s880u_2026-12-30.json, and
tests/missing_records_s880u_test.py reads the records again, word for word.

THE BATCH MISSING_20 (S880, the same ask at six more colleges). It holds the programs of Chaffey (10), Coastline, Lake Tahoe and
Lassen (8 each) and Bakersfield (7) that had no record and that their 2026-27 catalogs print. Berkeley City's catalog prints none of
its 7. Of the 48, 47 carry their verdict in kb/reference/programs/catalog_check_round_s880v_2026-12-30.json, and Coastline's 11459
in the wrong-page round's file (wrong_page_round_s880b_2026-12-30.json). tests/missing_records_s880v_test.py reads the records
again, word for word.

THE BATCH HELD_3 (S880, 2026-12-30). Three programs of these rounds were printed and read, and the loader's own rules left them out. Two
records waited in held_for_person/ and are filed here: Hartnell's Respiratory Care Practitioner (31590, round s880p), whose tab has the
bachelor's degree's name, and MiraCosta's Child Development Teacher degree (15183, round s880t), whose page prints nine programs. The
loader lets both in now (namesakes_have_their_own in kb/_program_requirements_college.py, own_section in kb/_program_confidence_bar.py).
The third is MiraCosta's certificate of that title (22006). An earlier read filed it with its courses, and a batch never takes the place
of such a file, so it stays as it was filed and loads on a line of its own. The verdicts stand in the two rounds' files, and each round's
own test reads its record again, word for word.

THE BATCH MISSING_21 (S880, the same ask at six more colleges, seven programs each). It holds the programs of Las Positas, Lemoore,
Los Angeles Valley, Los Medanos, Merced and Porterville that had no record and that their 2026-27 catalogs print. All 42 carry their
verdict in kb/reference/programs/catalog_check_round_s880w_2026-12-30.json, and tests/missing_records_s880w_test.py reads the
records again, word for word.

THE BATCH MISSING_22 (S880, the same ask at eight more colleges). It holds the programs of Los Angeles City and San Diego Mesa (6 each)
and of Chabot, Moorpark, Ventura and Taft (5 each) that had no record and that their 2026-27 catalogs print. College of the Siskiyous
prints none of its 5, and West Valley's 6 were answered from what was on file, because its robots.txt disallows the reader. All 43
carry their verdict in kb/reference/programs/catalog_check_round_s880x_2026-12-30.json, and tests/missing_records_s880x_test.py reads
the records again, word for word.

THE BATCH MISSING_23 (S880, the same ask at eight more colleges). It holds the programs of Coalinga, De Anza, Foothill, Madera and
Moreno Valley (5 each) and of American River, Compton and Reedley (4 each) that had no record and that their 2026-27 catalogs print.
All 37 carry their verdict in kb/reference/programs/catalog_check_round_s880y_2026-12-30.json, and tests/missing_records_s880y_test.py
reads the records again, word for word.

THE BATCH MISSING_24 (S881, the same ask at sixteen more colleges, one to four programs each). It holds the 14 programs that had no
record and that their 2026-27 catalogs print: Woodland's 4, Cuyamaca's and Modesto's 3 each, Santiago Canyon's 2, and one each of
San Bernardino Valley and Columbia. The other ten colleges print none of theirs, except that Monterey Peninsula's catalog is closed to
the page reader and two of its 3 wait on it. All 38 carry their verdict in
kb/reference/programs/catalog_check_round_s880z_2026-12-31.json, and tests/missing_records_s880z_test.py reads the records again,
word for word.

THE LIST OF BATCHES IS THE MANIFESTS (COBIx, #5700). BATCHES is read from hand_filed_*.json beside the college folders:
a batch's own manifest says its hand run and its handoff, and this file repeats neither. A new batch has no manifest
yet, so its staged folder says both, in DIR/batch.json: {"extracted_run": "20261229", "handoff": {...}}. Where that
file is there it is read first, so a batch filed again takes its newer words.

A FAILED EARLIER READ, REPLACED BY NAME (S880). A number a read already filed is refused. The one exception is a number
the staged batch.json names under "replaces" ({"golden_west": ["18418"]}) whose committed file is an empty read: no course
list, no outcome of the program or of a course, and no career (empty_read). A committed file with no course list that does
hold outcomes or careers may be replaced the same way where the staged record prints a course list and holds every one of
them, word for word (nothing_lost: Sierra 21524 and 21526, whose first read was cut off above their sections). The whole
file goes into the manifest's replaced[] (before), with before_sha256 of the file as git keeps it, so it can be written
back as it was.

TWO THINGS THE FILER DOES TO A STAGED RECORD, each named on the record (hand_filed.filed_changes) and printed:
  bare alternatives   an alternative staged as a bare code ("MATH 1AH") is written as the record shape's object
                      ({"code", "units": null, "units_max": null}), the scorer's own reading of a bare code
                      (kb/_program_requirements_score.py alternatives()). The display build reads objects only.
  NO_SUBJECT          a course or alternative whose code opens with a digit ("0010L", from a printed "PHYS 0010 &
                      0010L") names no subject: the reader took a lecture's lab for an alternative. The record files
                      and loads with the flag course_code_without_subject and public false, whatever its confidence,
                      until the page is read again; nothing in it is corrected by hand.
                      Sierra's (S819; Sam, 2026-12-16): kb/_program_requirements_lab_subject.py gives a lab
                      code the subject its own catalog line prints and files the record again under its
                      own run; filing this batch again would put the staged code back.

    python3 kb/_program_requirements_hand_filed.py file --from DIR [--batch NAME]   # write the records and the manifest
    python3 kb/_program_requirements_hand_filed.py --check [--batch NAME]           # the records match the manifest
    python3 kb/_program_requirements_hand_filed.py --check --all                    # every batch
Guards: tests/program_requirements_hand_filed_s811_test.py; the third batch and later, tests/catalog_check_round_s880_test.py.
"""
from __future__ import annotations

import argparse
import csv
import glob
import hashlib
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
COLLEGE_DIR = os.path.join(HERE, "program_requirements_college")
BATCH = "hand_filed_20261214"
PUBLIC_AT = 80
MANIFEST = os.path.join(COLLEGE_DIR, "%s.json" % BATCH)
# Kept from the staged file as they are; the staging block becomes hand_filed, and nothing else is added.
DROP = ("staging",)
# The 46 inventory-only programs found in their college catalogs after all (COBIx's FOR_SKY.md, Ask 6).
MATCHES = "hand_filed_20261215_matches"
# The eight of San Francisco's 92 and Skyline's 50 missing programs whose current catalog prints them (S880).
MISSING = "hand_filed_20261228_missing"
# The ones of Ohlone's 48 and Mt. San Antonio's 45 missing programs whose current catalog prints them (S880).
MISSING_2 = "hand_filed_20261228_missing_2"
# The ones of Golden West's and Los Angeles Southwest's 41 missing programs each whose current catalog prints them (S880).
MISSING_3 = "hand_filed_20261229_missing_3"
# The ones of San Diego College of Continuing Education's 41 missing programs whose current catalog prints them (S880).
MISSING_4 = "hand_filed_20261229_missing_4"
# The ones of Santa Barbara City's 38, Orange Coast's 37, Saddleback's 37 and College of the Desert's 36 missing programs whose
# current catalog prints them (S880).
MISSING_5 = "hand_filed_20261229_missing_5"
# The ones of Pasadena's and San Jose City's 33 missing programs each whose current catalog prints them (S880).
MISSING_6 = "hand_filed_20261229_missing_6"
# The ones of College of the Canyons' 30 and Shasta's 29 missing programs whose current catalog prints them (S880).
MISSING_7 = "hand_filed_20261229_missing_7"
# The ones of Fresno City's 28, Butte's 26, Gavilan's 26 and El Camino's 27 missing programs whose current catalog prints them (S880).
MISSING_8 = "hand_filed_20261229_missing_8"
# The ones of College of Marin's 26, Rio Hondo's 26 and Contra Costa's 25 missing programs whose current catalog prints them (S880).
MISSING_9 = "hand_filed_20261229_missing_9"
# The ones of Mt. San Jacinto's 25 missing programs, and of Victor Valley's, College of San Mateo's and Los Angeles Mission's 23 each, whose
# current catalog prints them (S880).
MISSING_10 = "hand_filed_20261229_missing_10"
# The ones of Sierra's 23, Sacramento City's 22 and San Joaquin Delta's 22 missing programs whose current catalog prints them (S880).
MISSING_11 = "hand_filed_20261229_missing_11"
# The ones of Santa Rosa Junior College's 25 missing programs, Napa Valley's and Diablo Valley's 19 each, and Cuesta's 18, whose current
# catalog prints them (S880).
MISSING_12 = "hand_filed_20261229_missing_12"
# The ones of Los Angeles Pierce's 21, West Los Angeles's 17, Los Angeles Harbor's 14 and Imperial Valley's 18 missing programs whose
# current catalog prints them (S880).
MISSING_13 = "hand_filed_20261229_missing_13"
# The ones of Cerritos's and Allan Hancock's 16 missing programs each, and Riverside City's and Irvine Valley's 15 each, whose current
# catalog prints them (S880).
MISSING_15 = "hand_filed_20261229_missing_15"
# The ones of Cerro Coso's 18 missing programs, Santa Ana's and Laney's 17 each, and Hartnell's 16, whose current catalog prints them (S880).
MISSING_14 = "hand_filed_20261229_missing_14"
# The ones of San Diego City's and College of Alameda's 14 missing programs each, and Palomar's 11, whose current catalog prints them;
# Los Angeles Trade-Technical's prints none of its 12 (S880).
MISSING_16 = "hand_filed_20261229_missing_16"
# The ones of Copper Mountain's, Grossmont's and Mendocino's 11 missing programs each, and Solano's and Yuba's 10 each, whose current
# catalog prints them (S880).
MISSING_17 = "hand_filed_20261230_missing_17"
# The ones of MiraCosta's, Feather River's and College of the Sequoias's 10 missing programs each whose current catalog prints them; the
# catalogs of East Los Angeles and Crafton Hills print none of their 10 (S880).
MISSING_18 = "hand_filed_20261230_missing_18"
# The ones of Cosumnes River's, Long Beach City's, Mission's, Norco's and San Diego Miramar's 9 missing programs each whose current
# catalog prints them (S880).
MISSING_19 = "hand_filed_20261230_missing_19"
# The ones of Chaffey's 10 missing programs, Coastline's, Lake Tahoe's and Lassen's 8 each, and Bakersfield's 7 whose current catalog
# prints them; Berkeley City's prints none of its 7 (S880).
MISSING_20 = "hand_filed_20261230_missing_20"
# Hartnell's 31590 and MiraCosta's 15183: printed and read by two of these rounds, and left out by the loader's rules until those told a
# program's own section or tab from another's (S880).
HELD_3 = "hand_filed_20261230_held_3"
# The ones of Las Positas's, Lemoore's, Los Angeles Valley's, Los Medanos's, Merced's and Porterville's 7 missing programs each whose
# current catalog prints them (S880).
MISSING_21 = "hand_filed_20261230_missing_21"
# The ones of Los Angeles City's and San Diego Mesa's 6 missing programs each, and Chabot's, Moorpark's, Ventura's and Taft's 5 each, whose
# current catalog prints them; the Siskiyous prints none of its 5, and West Valley's pages were not read (S880).
MISSING_22 = "hand_filed_20261230_missing_22"
# The ones of Coalinga's, De Anza's, Foothill's, Madera's and Moreno Valley's 5 missing programs each, and American River's, Compton's and
# Reedley's 4 each, whose current catalog prints them (S880).
MISSING_23 = "hand_filed_20261230_missing_23"
# The ones of Woodland's 4 missing programs, Cuyamaca's and Modesto's 3 each, Santiago Canyon's and San Bernardino Valley's 4 each, and
# Columbia's 1, whose current catalog prints them; ten more colleges print none of theirs that a read could open (S881).
MISSING_24 = "hand_filed_20261231_missing_24"
# The list that came beside a handoff's staged folders, one row a program of the ask: a CSV in the staged folder.
SUMMARIES = {MATCHES: "staged_matches_20261215.csv"}
# A manifest of the same shape that another script files and checks (kb/_program_requirements_staged_rounds.py).
ELSEWHERE = ("hand_filed_20261214_rounds",)
STAGED_BATCH = "batch.json"
BATCH_NAME = re.compile(r"^hand_filed_20\d{6}(?:_[a-z0-9]+)*$")


def batch_settings(batch: str, said: dict) -> dict:
    """A batch's hand run, handoff and summary list, from what its manifest or its staged folder says."""
    run, handoff = said.get("extracted_run"), said.get("handoff")
    if not BATCH_NAME.match(batch) or not re.match(r"^\d{6,9}$", str(run or "")) or not isinstance(handoff, dict) \
            or not (handoff.get("branch") and handoff.get("by") and handoff.get("filed_by")):
        raise ValueError("%s: a batch names its hand run (6 to 9 digits, so it sorts below every Actions run id) and its "
                         "handoff (branch, by, filed_by)" % batch)
    return {"extracted_run": run, "handoff": handoff, "summary": SUMMARIES.get(batch), "replaces": said.get("replaces") or {}}


def batches(dest_dir: str = COLLEGE_DIR) -> dict:
    """{batch: its settings} for every batch this script files, read from the manifests in dest_dir."""
    out = {}
    for path in sorted(glob.glob(os.path.join(dest_dir, "hand_filed_*.json"))):
        name = os.path.splitext(os.path.basename(path))[0]
        if name not in ELSEWHERE:
            with open(path, encoding="utf-8") as fh:
                out[name] = batch_settings(name, json.load(fh))
    return out


def staged_batch(src_dir: str, batch: str) -> dict:
    """The settings a filing runs under: the staged folder's own batch.json, else the batch's manifest."""
    path = os.path.join(src_dir, STAGED_BATCH)
    if os.path.exists(path):
        with open(path, encoding="utf-8") as fh:
            return batch_settings(batch, json.load(fh))
    if batch not in BATCHES:
        raise ValueError("%s has no manifest, and %s holds no %s to say its hand run and handoff" % (batch, src_dir, STAGED_BATCH))
    return BATCHES[batch]


BATCHES = batches()
HAND_RUN, HANDOFF = (BATCHES.get(BATCH) or {}).get("extracted_run"), (BATCHES.get(BATCH) or {}).get("handoff")
# Staging keys a later handoff added; each is carried into hand_filed only where the staged file has it.
EXTRA = ("parser_notes", "found_in_catalog_after_all", "closed_list")
NO_SUBJECT = "course_code_without_subject"


def shape_alternatives(record: dict) -> tuple[int, list[str]]:
    """Write each bare-code alternative of record as an object, in place; returns how many were rewritten and the
    codes, of courses and alternatives alike, that open with a digit (no subject)."""
    rewritten, no_subject = 0, []
    for block in record.get("blocks") or []:
        for course in block.get("courses") or []:
            alts = course.get("alternatives")
            if isinstance(alts, list):
                for i, a in enumerate(alts):
                    if isinstance(a, str):
                        alts[i] = {"code": a, "units": None, "units_max": None}
                        rewritten += 1
            for entry in [course] + [a for a in (alts or []) if isinstance(a, dict)]:
                code = str(entry.get("code") or "")
                if code[:1].isdigit():
                    no_subject.append(code)
    return rewritten, no_subject


def manifest_path(batch: str = BATCH, dest_dir: str = COLLEGE_DIR) -> str:
    return os.path.join(dest_dir, "%s.json" % batch)


def sha(obj) -> str:
    return hashlib.sha256(json.dumps(obj, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def before_outcomes(slug: str, rec: dict) -> dict:
    """A record file as it stood before printed program outcomes were added to it (its plo_handover block, S819 and
    S880). A manifest pins the record as filed, and a hand-over of outcomes only adds. The block's own batch says which
    hand-over it was, since Taft has both: S819's says what the record held; for any other, only what the round's own
    receipt says it added comes off (before_round in kb/_program_outcomes_add.py)."""
    h = rec.get("plo_handover")
    if not isinstance(h, dict):
        return rec
    import _taft_plo_handover_s819 as T
    if h.get("batch") != T.BATCH:
        import _program_outcomes_add as O
        return O.before_round(slug, rec)
    out = json.loads(json.dumps(rec))
    del out["plo_handover"]
    out["record"]["program"]["outcomes"] = (h.get("before") or {}).get("outcomes") or []
    return out


def hand_filed_record(staged: dict, staged_sha: str, batch: str = BATCH, cfg: dict | None = None) -> dict:
    """The record as filed: the staged record less its staging block, with the batch's hand run and the hand_filed
    block. cfg is the filing's own settings (staged_batch); without it, the batch's manifest says them."""
    cfg = cfg or BATCHES[batch]
    st = dict(staged.get("staging") or {})
    conf = st.get("confidence")
    if not isinstance(conf, (int, float)) or isinstance(conf, bool) or not 0 <= conf <= 100:
        raise ValueError("%s: staging.confidence %r is not a 0-100 number" % (staged.get("control_number"), conf))
    out = json.loads(json.dumps({k: v for k, v in staged.items() if k not in DROP}))
    rewritten, no_subject = shape_alternatives(out.get("record") or {})
    out["extracted_run"] = cfg["extracted_run"]
    out["hand_filed"] = {
        "batch": batch, "confidence": int(conf), "public": conf >= PUBLIC_AT,
        "source_url": st.get("source_url") or staged.get("source_url"), "retrieved": st.get("retrieved"),
        "match_confidence": st.get("match_confidence"), "match_why": st.get("match_why"),
        "machine_bar": st.get("machine_bar"), "flags": list(st.get("flags") or []),
        "parser_issues": list(st.get("parser_issues") or []), "handoff": cfg["handoff"], "staged_sha256": staged_sha}
    out["hand_filed"].update({k: st[k] for k in EXTRA if k in st})
    changes = []
    if rewritten:
        changes.append("%d bare alternative codes written as objects" % rewritten)
    if no_subject:
        out["hand_filed"]["public"] = False
        out["hand_filed"]["flags"].append(NO_SUBJECT)
        changes.append("public false: a code with no subject (%s)" % ", ".join(no_subject))
    if changes:
        out["hand_filed"]["filed_changes"] = changes
    return out


def empty_read(prior: dict) -> bool:
    """A committed read that holds nothing to lose: no course list, no outcome of the program or of a course and no career,
    and no hand has filed it since."""
    rec = prior.get("record") if isinstance(prior.get("record"), dict) else {}
    program = rec.get("program") or {}
    return not (prior.get("hand_filed") or rec.get("blocks") or rec.get("course_outcomes") or program.get("outcomes")
                or program.get("careers"))


def nothing_lost(prior: dict, staged: dict) -> bool:
    """A committed read with no course list, all of whose outcomes and careers the staged record holds word for word, beside a
    course list of its own. A file a hand filed, or one with a course list or course outcomes, is never replaced."""
    rec = prior.get("record") if isinstance(prior.get("record"), dict) else {}
    new = staged.get("record") if isinstance(staged.get("record"), dict) else {}
    was, now = rec.get("program") or {}, new.get("program") or {}
    return bool(new.get("blocks")) and not (prior.get("hand_filed") or rec.get("blocks") or rec.get("course_outcomes")) and all(
        x in (now.get(k) or []) for k in ("outcomes", "careers") for x in was.get(k) or [])


def replaced(slug: str, rec: dict) -> dict | None:
    """The page and the outcomes of the earlier file this record took the place of, as its batch's manifest keeps it. None
    where it replaced none, or where the manifest holds no copy (West Valley 35588)."""
    hand = rec.get("hand_filed") or {}
    if not hand.get("replaces"):
        return None
    with open(manifest_path(hand["batch"]), encoding="utf-8") as fh:
        kept = {(e["slug"], e["control_number"]): e.get("before") for e in json.load(fh).get("replaced") or []}
    was = kept.get((slug, str(rec.get("control_number"))))
    program = ((was or {}).get("record") or {}).get("program") or {}      # a file the reader left empty has no record (Pierce 45035)
    return was and {"source_url": was["source_url"], "outcomes": list(program.get("outcomes") or [])}


def summary_rows(src_dir: str, batch: str) -> list[dict] | None:
    """The handoff's summary list for a batch (one row a program of the ask), or None where the batch has none."""
    name = SUMMARIES.get(batch)
    if not name:
        return None
    with open(os.path.join(src_dir, name), encoding="utf-8", newline="") as fh:
        return [{"college": r["college"], "control_number": r["COCI control number"], "title": r["title"],
                 "award": r["award"], "status": (r.get("status") or "").strip()} for r in csv.DictReader(fh)]


def file_batch(src_dir: str, dest_dir: str = COLLEGE_DIR, log=print, batch: str = BATCH) -> dict:
    """File every staged record under src_dir/<slug>/records/ into dest_dir/<slug>/records/, and return the
    manifest. A control number a read already filed is refused, with its reason, and nothing of it is written, except
    one the staged batch.json names under "replaces" whose file is an empty read, or holds no course list and nothing the
    staged record would lose (the manifest keeps it whole)."""
    cfg = staged_batch(src_dir, batch)
    plan, refused, staged_keys, replaced = {}, [], set(), []
    kept_before = {}     # a batch filed again carries what its first filing replaced
    if os.path.exists(os.path.join(dest_dir, "%s.json" % batch)):
        with open(os.path.join(dest_dir, "%s.json" % batch), encoding="utf-8") as fh:
            kept_before = {(e["slug"], e["control_number"]): e for e in json.load(fh).get("replaced") or []}
    for path in sorted(glob.glob(os.path.join(src_dir, "*", "records", "*.json"))):
        slug = os.path.basename(os.path.dirname(os.path.dirname(path)))
        with open(path, encoding="utf-8") as fh:
            staged = json.load(fh)
        cn = str(staged.get("control_number") or os.path.splitext(os.path.basename(path))[0])
        dst = os.path.join(dest_dir, slug, "records", "%s.json" % cn)
        why, before = None, kept_before.get((slug, cn))
        if not os.path.isdir(os.path.join(dest_dir, slug)):
            why = "no harvest folder for %s" % slug
        elif os.path.exists(dst):
            with open(dst, encoding="utf-8") as fh:
                before_text = fh.read()
            prior = json.loads(before_text)
            if (prior.get("hand_filed") or {}).get("batch") == batch:
                pass     # this batch's own file, filed again
            elif cn in (cfg["replaces"].get(slug) or ()) and (empty_read(prior) or nothing_lost(prior, staged)):
                kept = {k: v for k, v in prior.items() if k != "model"}   # the name of the program that read it stays in git alone
                said = prior.get("extracted_run"), *(len(((prior.get("record") or {}).get("program") or {}).get(k) or []) for k in ("outcomes", "careers"))
                before = {"slug": slug, "control_number": cn,
                          "why": "an empty read (run %s): no course list, no outcome and no career" % said[0] if empty_read(prior) else
                                 "a read with no course list (run %s): its %d outcomes and %d careers stand in the new record, word for word" % said,
                          "before_sha256": hashlib.sha256(before_text.encode("utf-8")).hexdigest(),
                          "left_out": "the field that names the reader; the whole file stands in git, before this batch",
                          "kept_sha256": hashlib.sha256((json.dumps(kept, ensure_ascii=False, indent=1) + "\n").encode("utf-8")).hexdigest(),
                          "before": kept}
                log("replace %s %s: %s" % (slug, cn, before["why"]))
            else:
                why = "a read already filed %s (run %s)" % (cn, prior.get("extracted_run"))
        elif staged.get("error") or not isinstance(staged.get("record"), dict):
            why = "no record in the staged file"
        staged_keys.add((staged.get("college"), cn))
        if why:
            refused.append({"slug": slug, "control_number": cn, "why": why})
            log("skip %s %s: %s" % (slug, cn, why))
            continue
        rec = hand_filed_record(staged, sha(staged), batch, cfg)
        if before:
            rec["hand_filed"]["replaces"] = {k: before[k] for k in ("why", "before_sha256")}
            replaced.append(before)
        for change in rec["hand_filed"].get("filed_changes") or []:
            log("note %s %s: %s" % (slug, cn, change))
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        with open(dst, "w", encoding="utf-8") as fh:
            json.dump(rec, fh, ensure_ascii=False, indent=1)
            fh.write("\n")
        col = plan.setdefault(slug, {"college": rec["college"], "records": []})
        col["records"].append({"control_number": cn, "title": rec.get("title"), "award": rec.get("award"),
                               "confidence": rec["hand_filed"]["confidence"], "public": rec["hand_filed"]["public"],
                               "flags": rec["hand_filed"]["flags"],
                               "source_url": rec["hand_filed"]["source_url"],
                               "outcomes": len(((rec.get("record") or {}).get("program") or {}).get("outcomes") or []),
                               "sha256": sha(rec)})
    for slug, col in plan.items():
        keys = ",".join(r["control_number"] for r in col["records"])
        col["load"] = ('gh workflow run program-requirements-college.yml -f step=load -f college="%s" -f only=%s'
                       % (col["college"], keys))
    n = sum(len(c["records"]) for c in plan.values())
    pub = sum(1 for c in plan.values() for r in c["records"] if r["public"])
    manifest = {"batch": batch, "extracted_run": cfg["extracted_run"], "public_at": PUBLIC_AT,
                "handoff": cfg["handoff"],
                "records": n, "public": pub, "not_public": n - pub, "refused": refused,
                "with_outcomes": sum(1 for c in plan.values() for r in c["records"] if r["outcomes"]),
                "rollback": "per college, the load receipt's rollback (kb/receipts/program_requirement_records_college_"
                            "<slug>_<run>.json); the batch as a whole: delete from public.program_requirement_records "
                            "where checked = false and checks->'hand_filed'->>'batch' = '%s';" % batch,
                **({"replaces": cfg["replaces"], "replaced": replaced} if replaced else {}),
                "colleges": dict(sorted(plan.items()))}
    listed = summary_rows(src_dir, batch)
    if listed is not None:
        # The ask's own list against the staged folders: a listed program with no staged record is left out with the
        # list's reason; a staged record the list does not name is a mismatch, and the filing stops.
        named = {(r["college"], r["control_number"]) for r in listed}
        stray = sorted(staged_keys - named)
        if stray:
            raise ValueError("staged records the summary list does not name: %r" % stray)
        left = [r for r in listed if (r["college"], r["control_number"]) not in staged_keys]
        for r in left:
            log("skip %s %s %s: %s" % (r["college"], r["control_number"], r["title"], r["status"] or "no staged record"))
        manifest["listed"] = len(listed)
        manifest["left_out"] = [{"college": r["college"], "control_number": r["control_number"], "title": r["title"],
                                 "award": r["award"], "why": r["status"] or "no staged record"} for r in left]
        log("the list names %d programs: %d staged, %d left out for a person" % (len(listed), len(staged_keys), len(left)))
    at = sum(1 for c in plan.values() for r in c["records"] if r["confidence"] >= PUBLIC_AT)
    manifest["at_or_over_public_line"] = at
    manifest["held_from_public_by_flag"] = at - pub
    log("filed %d hand-read records (%d at %d or more, %d public, %d not public), %d refused"
        % (n, at, PUBLIC_AT, pub, n - pub, len(refused)))
    return manifest


def check(manifest_file: str = MANIFEST, dest_dir: str = COLLEGE_DIR) -> list[str]:
    """Each manifest record is filed as named; returns the problems (empty when all match)."""
    with open(manifest_file, encoding="utf-8") as fh:
        man = json.load(fh)
    bad = []
    for slug, col in man["colleges"].items():
        for r in col["records"]:
            p = os.path.join(dest_dir, slug, "records", "%s.json" % r["control_number"])
            try:
                with open(p, encoding="utf-8") as fh:
                    rec = json.load(fh)
            except (OSError, ValueError):
                bad.append("%s %s: not filed" % (slug, r["control_number"]))
                continue
            if sha(before_outcomes(slug, rec)) != r["sha256"]:
                bad.append("%s %s: the filed record differs from the manifest" % (slug, r["control_number"]))
    return bad


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("cmd", nargs="?", choices=("file",))
    ap.add_argument("--from", dest="src")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--batch", default=BATCH, help="one of %s; or a new batch, whose --from folder holds %s"
                                                   % (", ".join(sorted(BATCHES)), STAGED_BATCH))
    ap.add_argument("--all", action="store_true", help="--check every batch")
    a = ap.parse_args(argv)
    if a.check and not a.all and a.batch not in BATCHES:
        ap.error("no manifest names the batch %s; the batches are %s" % (a.batch, ", ".join(sorted(BATCHES))))
    if a.check:
        bad = [b for name in (sorted(BATCHES) if a.all else [a.batch]) for b in check(manifest_path(name))]
        for b in bad:
            print(b)
        print("hand-filed records: %s" % ("match the manifest" if not bad else "%d problems" % len(bad)))
        return 1 if bad else 0
    if a.cmd == "file" and a.src:
        man = file_batch(a.src, batch=a.batch)
        with open(manifest_path(a.batch), "w", encoding="utf-8") as fh:
            json.dump(man, fh, ensure_ascii=False, indent=1)
            fh.write("\n")
        return 0
    ap.print_help()
    return 2


if __name__ == "__main__":
    sys.exit(main())
