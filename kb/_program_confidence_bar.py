#!/usr/bin/env python3
"""One confidence bar and its public flags for every harvested program (Sam, 2026-11-28; r-no-hard-gates-confidence-bars-sam-2026-11-28).

Sam's ruling, 2026-11-28 3:17 PM PT, relayed in S752: "no hard gates keep data out of collection. Convert every
pass/fail gate in the harvest into a 0-100 confidence bar plus a public flag (the same style as the CPL Pathways
sidebar gap/error flags). Nothing is hidden. Give me a worst-first triage view. This finishes my Nov 17 'collect
with gaps' ruling." Confidence is one 0-100 bar (Sam, 2026-11-24; CPL_COMMONS.confBar in commons.js).

THE FIELDS, named here and nowhere else (BAR and FLAGS):
  confidence_bar  {"value": 0-100, "factors": {name: 0-100}, "discounts": {name: multiplier}, "formula": FORMULA}
  flags           [{"code": a key of FLAG_WORDS or of GAPS in kb/_program_named_gaps.py, "words": a plain sentence}]
They ride where a record is read: the load writes both into program_requirement_records.checks
(kb/_program_requirements_college.py load_rows), the display build into display.checks (kb/_build_roep_display.py),
and the census lists each collected program with both, worst first (kb/_harvest_gap_census.py, "triage"). A filed
record file is not rewritten for them: assess() is a pure function of the filed record, its sources.json entry and
its capture's lookup account, so every reader computes the same bar from the same files.

THE BAR. value = round(min(factors) x product(discounts)), clipped to 0-100. The factors are the five scores
kb/_program_named_gaps.py confidence() already files (unit_arithmetic, course_list_match, ge_pattern, catalog_year,
source), with two read from the page finder where a record came from a found page (page_finder, lookup_self_test).
A factor that does not apply is left out. The weakest factor sets the bar, so the triage view sorts on it; a
discount lowers it for a thin measure (a truncated read, a small tested sample), never below what a factor says.

WHAT STAYS HARD (refusal(): the record scores 0 and is never filed or counted): a record that is no record (an
extraction error, no blocks); a page known to be another program's (it places none of the listed courses and a
program of a different title was read from it; a label or heading that misses the title is a low bar and a flag,
S753); and, outside this module and unchanged, rule B (a
course-descriptions or GE page is the wrong document type: kb/_reader_page_checks.py site_page), the
universe of Active programs, privacy and legal holds, and the spend caps (MAX_PAGES, MAX_FALLBACKS, $1.55 a call,
$40 a college), which limit spend and hold nothing out of a count.

NOT IN THE CURRENT CATALOG, AND THE CATALOG CHECK (Sam, 2026-11-28; r-not-in-catalog-abc-sam-2026-11-28 and his calls
on COBIx's blocked-120 check): not_in_catalog_round() reads the 385 round and the blocked-120 NOT LISTED rows by slug
and control number, and not_in_catalog_fields() gives a census gap row its flag and low bar (no status, no Teachout).
catalog_checks() reads the blocked-120 round's EXACT, CLOSE and RETIRED rows; assess(..., college=slug) adds no factor
for EXACT, a low catalog_check factor and the close-match flag for CLOSE, and 0 with the retirement flag for an IGETC
or CSU-GE certificate replaced by Cal-GETC. A bar and a flag, never a refusal: HARD_RULES is unchanged.

A PERSON'S CONFIRM RAISES THE BAR; ITS ABSENCE NEVER LOWERS IT (Sam, 2026-11-30, 11:59 AM PT, call 1; S758). A
record a person checked in CPL Pathways (program_requirement_records.checked, checked_by, checked_at) carries the
CONFIRMED key, {"by": "a person", "at": day}, and its value is raised to at least CONFIRM_BAR, the settled line the
Subjects bar uses ("from the data or from a person's confirm"). The machine's own value stays in machine_value. With
no confirm nothing changes: no factor, discount or penalty reads an unchecked record. A session or procedure cohort
(@bot) is no person's confirm, and a refused record stays 0. The address never rides on the bar.

A RECORD FILED BY HAND SHOWS ITS READER'S CONFIDENCE (S880, 2026-12-28). The reader that matched the page and read its
list scored each such record 0-100 (hand_filed.confidence, kb/_program_requirements_hand_filed.py). with_reader() makes
that score the bar the display shows, keeps the computed one in machine_value, and flags a record under READER_LINE.
The computed bar alone would print 0 of 100 for 433 of the 597: 419 name courses for a program the state lists no course
for, where the share of listed courses placed is none of none, and 14 place none of their list. assess() is unchanged,
so the census and the load read what they read before.

A HEADING THAT IS ANOTHER PROGRAM'S TITLE (S880, 2026-12-29). label_not_title_award was read only from the capture's word
score, and only for a record that placed none of its listed courses, so a record that held a neighbor's page and shared a
few courses with it showed no doubt at all. names_another() reads the heading the record itself carries against the exact
title and award of every other program in the college's sources.json, and the flag then names that program. Over the
20,479 records it names 73, 8 of the 38 a reader of the catalogs found wrong and none of the 11 found right.

WHEN THE STATE AND THE CATALOG PRINT DIFFERENT CODES (S880, 2026-12-30). A record that places none of the courses the state
lists scored 10 whatever its page was, and 0 where its courses carried no mark. For a neighbor's page that is right. It was
wrong for the colleges that gave the same courses new codes, and for two pages that are plainly the program's own.
kb/_program_renumbered_courses.py compares such a record's courses with the state's by title and number and files a verdict
with its evidence (RENUMBERED_ROUND). assess() then takes that row's bar in place of the 10 and says why the lists differ.
moved() honors a row only while its record still prints those codes and still places none of the list. A page's title alone
earns nothing, and a row that says stays_low changes nothing.

Guard: tests/program_confidence_bar_s752_test.py; the rounds: tests/catalog_check_round_test.py; the confirm:
tests/program_confidence_confirm_s758_test.py; the reader's confidence:
tests/program_requirements_hand_filed_s811_test.py; the renumbered courses: tests/program_renumbered_courses_test.py.
"""
from __future__ import annotations

import glob
import json
import os
import re
import sys
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import _program_requirements_score as S  # noqa: E402
import _program_named_gaps as NG  # noqa: E402

RULING = "r-no-hard-gates-confidence-bars-sam-2026-11-28"

# THE HARD RULES (S753, COBIx's procedure note relayed by Sam, 2026-11-29). The one list of what may keep a record out
# of collection; everything else is a bar and a flag. refusal() and the college load's skips name a rule from it, and
# tests/no_hard_gates_guard_test.py fails when collection or harvest code drops a record any other way. A new check
# comes in as a flag (FLAG_WORDS); a new hard rule means changing this list, which is Sam's ruling to change.
HARD_RULES = {
    "no_record": "an extraction error, or a read that gave no record or no blocks",
    "malformed_record": "a record the load cannot post: its total is not a number, or it names no extraction run",
    "held_by_other_program": "a page that places none of the listed courses and a program of a different title was "
                             "read from, or a tab held for another program whose record fails there",
    "wrong_document_type": "rule B: a course-descriptions or GE page, or a tab the rule refuses",
    "outside_universe": "not one of the college's Active programs in the state's measure, or another college's record",
    "privacy_or_legal_hold": "a privacy or legal hold",
}
# The college load's skip reasons (load_rows in kb/_program_requirements_college.py), each by the start of its words,
# and the hard rule each one is. The guard test reads load_rows and fails on a skip this map does not name.
LOAD_SKIPS = {
    "a record of ": "outside_universe",
    "read from a tab the rule refuses": "wrong_document_type",
    "held from another program's tab": "held_by_other_program",
    "extraction error": "no_record",
    "no record": "no_record",
    "measure ": "outside_universe",
    "a total that is not a number": "malformed_record",
    "no extraction run": "malformed_record",
    "places none of its listed courses": "held_by_other_program",
}


def hard(code: str, words: str) -> str:
    """A refusal's reason, named by its hard rule: "<code>: <words>". A code outside HARD_RULES is a programming
    error, never a new rule (S753)."""
    if code not in HARD_RULES:
        raise ValueError("%r is not a hard rule (kb/_program_confidence_bar.py HARD_RULES)" % code)
    return "%s: %s" % (code, words)
BAR = "confidence_bar"
FLAGS = "flags"
CONFIRMED = "confirmed"
CONFIRM_RULING = "r-confirm-raises-bar-sam-2026-11-30"
CONFIRM_BAR = 90             # the settled line (Subjects: 90 or better, from the data or from a person's confirm)
HAND_READ = "hand_read"
READER_LINE = 80             # kb/_program_requirements_hand_filed.py PUBLIC_AT (its test pins the two together)
READER_LOW = "hand_filed_low_confidence"
NO_SUBJECT = "course_code_without_subject"   # the filers' flag of the same name (a course code with no subject)
FORMULA = "min(factors) x product(discounts), 0-100"

# The generic units gap (conversion 1): coverage and invented pass, the units do not add up, and no named gap's rule
# matches. Its unit_arithmetic factor runs from 50 (the sum meets the printed figure's range at either end) down to 20
# (the sum misses by half the printed figure or more); a sum that cannot be made (a course with no units) is 20.
UNITS_GAP = NG.UNITS_GAP    # "units_dont_add_up", its sentence in NG.GAPS
UNITS_HIGH, UNITS_LOW, UNITS_SPAN = 50, 20, 0.5
UNITS_UNSTATED = 30          # the record states no figure though the page prints one
PLACES_NONE_LIST = 10        # conversion 8: the page is the program's by title and award, none of its list placed
HEADING_LOOSE = 30           # the page's heading names the title's words, not the exact title (S753; a bar, no gate)
LABEL_MISS = 20              # the page's label misses the title or award: renamed, or a neighbor's page (a bar, no 0)
ANOTHER_FITS = 0.2           # the page's courses fit the program its heading names better than this one by a fifth (S880)
TEXT_TRUNCATED = 0.9         # conversion 10: the read's text reached the reader's cap
TEXT_CAP = 16000             # kb/_program_requirements_pilot.py TEXT_CAP (tests pin the two together)
SAMPLE_FLOOR = 0.5           # conversion 13: a measure on fewer programs than its old minimum keeps at least half
UNMEASURED = 50              # a measure the capture could not take (none tested): half confidence, never a skip

FLAG_WORDS = {
    UNITS_GAP: NG.GAPS[UNITS_GAP],
    "list_incomplete": "The page prints only some of the courses the state lists for this program, so its course "
                       "list may be incomplete.",
    "found_page": "The page was found by the program's title and award in the catalog, since the state lists no "
                  "course for it; the page finder's own test at this college sets how far that match is trusted.",
    "lookup_below_floor": "The page finder's self-test at this college came back below the 80% it once required "
                          "before it would look a program up.",
    "small_sample": "A measure behind this record was taken on fewer programs than it once required, so it counts "
                    "for less.",
    "low_page_coverage": "The page names the program's title and award but prints under half of the courses the "
                         "state lists for it.",
    "places_none_of_list": "The page is the program's own by its title and award, and it prints none of the courses "
                           "the state lists for this program.",
    "heading_not_title": "The page's heading names the program's title words but not its exact title, so it may be a "
                         "neighboring program's page.",
    "label_not_title_award": "The page does not name the program's title and award as the state lists them: it may "
                             "be the program under another name, or another program's page.",
    "kept_failing_record": "The latest catalog read reached no page for this program, so the earlier read stands; "
                           "that record fails a check.",
    "text_truncated": "The page's text ran past the reader's limit, so the end of the program's section may be "
                      "missing from the record.",
    "course_added": "The record names a course the state does not list for this program and the page does not mark "
                    "as an addition.",
    "ge_pattern_certificate": "General-education pattern certificate. It has no fixed course list by design.",
    "listed_twice": "The state lists this program twice. The other listing has the course list.",
    "college_named": "The college's own catalog read names this program as a gap; no further read is owed.",
    READER_LOW: "This record was filed by hand from the college's catalog at a confidence under 80 of 100, so check it "
                "against the catalog.",
    NO_SUBJECT: "A course code in this record names no subject, because the page prints the number alone.",
}
NAMES_ANOTHER = ("The page's heading names another program on the state's list, %s, and not this one, so its courses may be that "
                 "program's.")
# A program collected with no record (conversion 6): its bar is how well the written gap describes it.
NO_RECORD_BAR = {"ge_pattern_certificate": 70, "listed_twice": 60, "college_named": 30}

# NOT IN THE CURRENT CATALOG (Sam, 2026-11-28 4:17-4:18 PM PT, r-not-in-catalog-abc-sam-2026-11-28). COBIx's round of
# 385 programs absent from their live 2026-27 catalogs (kb/reference/not_in_catalog_round_2026-11-28.json, carried
# from claude/s752-confidence-bars-reader-fix f53f60af, where it was built and never merged), and the 28 NOT LISTED
# rows of the blocked-120 check (kb/college_reads/blocked_catalog_120_2026-11-28.json, Sam: "treat like the 385
# not-in-catalog round"), one entry per program by slug and control number with its letter. Each keeps its COCI status
# (Active; none is Teachout) and stays in the Active universe and the gap, so the ETA still counts it: the round adds a
# flag and a low bar, never a status. A: likely discontinued, and the college can correct it. B: a real program the
# current catalog does not print. C: not in the current catalog, to verify, with no college ask.
NOT_IN_CATALOG_RULING = "r-not-in-catalog-abc-sam-2026-11-28"
NOT_IN_CATALOG_ROUND = os.path.join(HERE, "reference", "not_in_catalog_round_2026-11-28.json")
CATALOG_CHECK_ROUND = os.path.join(HERE, "college_reads", "blocked_catalog_120_2026-11-28.json")
# The item 1 round's bucket b (S765, kb/_item1_round.py): the college's listing was read whole and printed nothing
# for the program, letter D, read after the earlier rounds so their letter stands for a program both name.
ITEM1_ROUND_B = os.path.join(HERE, "reference", "item1_round_b_2026-12-02.json")
# The Calbright catalog hand-over (S793; Sam, 2026-12-11: "Flag 41215 and 42862 as possibly COCI-only"): the college's
# whole 2026-27 catalog, read from a hand-over of the PDF, prints neither program, so each is letter D. It is read
# first, so its letter replaces the Nov 28 round's C, which rested on no catalog to check (kb/_calbright_catalog_s793.py).
CALBRIGHT_ROUND = os.path.join(HERE, "reference", "programs", "calbright_catalog_round_2026-12-11.json")
# The inventory-only round (S819; the owner's ruling of 2026-12-16 on COBIx's check of 392 programs active in COCI with
# no catalog page found, handoffs/20261215/inventory-only on cobix/handoff-20261215-commons-cards). Read first, so its
# letter replaces an earlier round's B or C. D: not in the catalog, set aside (303). E: a second COCI listing of a
# program already loaded, out of the denominator and flagged Duplicate in COCI (18). R: a probable rename, which stays
# in the count and the gap at a low score (22). The 49 the catalog prints carry no letter.
INVENTORY_ONLY_ROUND = os.path.join(HERE, "reference", "programs", "inventory_only_round_2026-12-15.json")
# The missing-records rounds (S880; Sam, 2026-12-26: "another run at the missing pieces of our college collections"): one
# verdict for each active program that held no record, from the college's 2026-27 catalog, each with its evidence, date,
# reader and pages. Read first: their letter replaces an earlier round's, and their verdicts an earlier check's
# (catalog_checks). A program they find printed under its own title carries no letter and, where an earlier round had
# set it aside, is listed in CATALOG_PRINTS. This is the one list of these files, taken from the folder itself, so no
# round on disk is left out; every reader takes it whole, and tests/catalog_check_round_s880_test.py names each round.
#   s880   City College of San Francisco (92) and Skyline (50)
#   s880b  Ohlone (48) and Mt. San Antonio (45)
#   s880c  Golden West and Los Angeles Southwest (41 each)
#   s880d  Glendale and San Diego Continuing Education (41 each)
#   s880e  Santa Barbara City (38), Orange Coast and Saddleback (37 each), and College of the Desert (36)
#   s880f  Pasadena and San Jose City (33 each)
#   s880g  College of the Canyons (30) and Shasta (29)
#   s880h  Fresno City (28), Butte and Gavilan (26 each), and El Camino (27)
#   s880i  College of Marin and Rio Hondo (26 each), and Contra Costa (25)
#   s880j  Mt. San Jacinto (25), and Victor Valley, College of San Mateo and Los Angeles Mission (23 each)
#   s880k  Sierra (23), Sacramento City and San Joaquin Delta (22 each)
#   s880l  Santa Rosa Junior College (25), Napa Valley and Diablo Valley (19 each), and Cuesta (18)
#   s880m  Los Angeles Pierce (21), West Los Angeles (17), Los Angeles Harbor (14) and Imperial Valley (18)
#   s880q  Cerritos and Allan Hancock (16 each), Riverside City and Irvine Valley (15 each)
#   s880p  Cerro Coso (18), Santa Ana and Laney (17 each), and Hartnell (16)
#   s880r  San Diego City and College of Alameda (14 each), Los Angeles Trade-Technical (12) and Palomar (11)
#   s880s  Copper Mountain, Grossmont and Mendocino (11 each), Solano and Yuba (10 each)
#   s880t  MiraCosta, Feather River, East Los Angeles, Crafton Hills and College of the Sequoias (10 each)
#   s880u  Cosumnes River, Long Beach City, Mission, Norco and San Diego Miramar (9 each)
#   s880v  Chaffey (10), Lake Tahoe and Lassen (8 each), Coastline, Bakersfield and Berkeley City (7 each)
#   s880w  Las Positas, Lemoore, Los Angeles Valley, Los Medanos, Merced and Porterville (7 each)
#   s880x  Los Angeles City, San Diego Mesa and West Valley (6 each), Chabot, Moorpark, Ventura, the Siskiyous and Taft (5 each)
#   s880y  Coalinga, De Anza, Foothill, Madera and Moreno Valley (5 each), American River, Compton and Reedley (4 each)
#   s880z  San Bernardino Valley, Santiago Canyon and Woodland (4 each), the Redwoods, Cuyamaca, Modesto and Monterey Peninsula (3 each),
#          Antelope Valley, Cabrillo, Calbright, Oxnard and Palo Verde (2 each), Barstow, Columbia, Folsom Lake and Merritt (1 each)
ROUND_NAME = re.compile(r"^catalog_check_round_(s\d+[a-z]?)_(20\d\d-\d\d-\d\d)\.json$")


def missing_records_rounds(folder: str = os.path.join(HERE, "reference", "programs")) -> tuple:
    """The missing-records rounds' files, the newest first: by the date in the name, then by the mark before it."""
    named = [(m.group(2), m.group(1), p) for p in glob.glob(os.path.join(folder, "catalog_check_round_*.json"))
             for m in [ROUND_NAME.match(os.path.basename(p))] if m]
    return tuple(p for _, _, p in sorted(named, reverse=True))


MISSING_RECORDS_ROUNDS = missing_records_rounds()
# The wrong-page rounds (S880, kb/_program_records_read_again.py), the newest first: the programs whose record showed another
# program's page and which their college's 2026-27 catalog does not print. Their rows are the missing-records rounds' in
# every field. Each program holds a record that a later read emptied, so catalog_absent() takes the finding from here. The
# third round (S881) holds the programs whose record held no course at all, and those of the first two that were left closed.
# The fourth (S881) holds the ones a check of every live record found on another program's page, most of them older transfer
# degrees whose catalog prints the newer version alone.
WRONG_PAGE_ROUND = os.path.join(HERE, "reference", "programs", "wrong_page_round_s880_2026-12-29.json")
WRONG_PAGE_ROUND_2 = os.path.join(HERE, "reference", "programs", "wrong_page_round_s880b_2026-12-30.json")
WRONG_PAGE_ROUND_3 = os.path.join(HERE, "reference", "programs", "wrong_page_round_s881_2026-12-30.json")
WRONG_PAGE_ROUND_4 = os.path.join(HERE, "reference", "programs", "wrong_page_round_s881b_2026-12-31.json")
WRONG_PAGE_ROUNDS = (WRONG_PAGE_ROUND_4, WRONG_PAGE_ROUND_3, WRONG_PAGE_ROUND_2, WRONG_PAGE_ROUND)
CATALOG_READ_ROUNDS = MISSING_RECORDS_ROUNDS + WRONG_PAGE_ROUNDS
NOT_IN_CATALOG_ROUNDS = CATALOG_READ_ROUNDS + (INVENTORY_ONLY_ROUND, CALBRIGHT_ROUND, NOT_IN_CATALOG_ROUND,
                                               CATALOG_CHECK_ROUND, ITEM1_ROUND_B)
# A round's program the current catalog does print (S811, COBIx's Dec 14 read; ARC 40545 first): it leaves the rounds,
# so it is neither set aside nor flagged not-in-catalog. Its COCI status is never changed.
CATALOG_PRINTS = os.path.join(HERE, "reference", "programs", "set_aside_catalog_prints_s811.json")
NOT_IN_CATALOG = {"A": ("likely_discontinued", 10), "B": ("not_in_current_catalog", 25),
                  "C": ("not_in_current_catalog_verify", 15), "D": ("coci_only_not_in_catalog", 20),
                  "E": ("duplicate_in_coci", 20), "R": ("probable_rename_verify", 30)}
# SET ASIDE, COLLEGE TO CONFIRM (Sam, 2026-12-09, 5:31 PM PT, #4478; amends r-not-in-catalog-abc-sam-2026-11-28): the
# surest of the rounds' programs, letters A and D, leave the gap and the outstanding count, listed apart for the
# college to confirm (the census's set_aside block). Their COCI status is never changed. B and C stay in the gap
# until the title-suffix fix re-runs.
SET_ASIDE_RULING = "r-set-aside-not-in-catalog-ad-sam-2026-12-09"
SET_ASIDE_LETTERS = ("A", "D", "E")
# Of the set aside, the letters that are a second COCI listing of a loaded program, never a missing catalog page: they
# leave the Offered denominator under their own label, Duplicate in COCI (kb/reference/count_labels.json).
DUPLICATE_LETTERS = ("E",)
# Letter E is set aside under the owner's ruling of 2026-12-16 on the inventory-only programs, not the A/D ruling above.
DUPLICATE_RULING = "the owner's ruling of 2026-12-16 on the inventory-only programs (INVENTORY_ONLY_ROUND)"
SET_ASIDE_WORDS = "set aside, college to confirm"
# THE CATALOG CHECK (Sam's calls of 2026-11-28 about 4:50 PM PT on COBIx's blocked-120 check, kb/_catalog_check_round.py):
# EXACT adds no factor, so the record's own scores set a high bar; CLOSE is a catalog_check factor (40, and the four
# COBIx named weakest lower) with the close-match flag, the catalog's title beside ours; an IGETC or CSU-GE
# certificate retired for Cal-GETC scores 0 on its old title and is flagged, never renamed.
CLOSE_MATCH = "close_match_verify"
# THE ITEM 1 ROUND (S765, handoff 765 item 2; kb/_item1_round.py): Sam's sort of the 719 page-not-found programs.
# Bucket a's candidate pages: EXACT (85 or more) adds no factor; UNCERTAIN (50 to 84) carries the sort's confidence as
# its factor with ITEM1_UNCERTAIN. Bucket b: letter D of NOT_IN_CATALOG, beside the 385 round's letters.
ITEM1_UNCERTAIN = "item1_candidate_uncertain"
ITEM1_ROUND_A = os.path.join(HERE, "reference", "programs", "item1_round_a_2026-12-02.json")
RETIRED_CAL_GETC = "retired_replaced_by_cal_getc"
# THE STATE AND THE CATALOG PRINT DIFFERENT CODES (S880; kb/_program_renumbered_courses.py): one row for each record that placed
# none of its list on 2026-12-30, with the listed and the printed courses side by side and the verdict their comparison gives.
RENUMBERED_ROUND = os.path.join(HERE, "reference", "programs", "renumbered_courses_s880_2026-12-30.json")
STATE_LIST_OLDER, CATALOG_CODES_EARLIER = "state_list_older", "catalog_codes_earlier"
STATE_CODES_CUT, OTHER_COURSES = "state_codes_cut", "other_courses"
FLAG_WORDS.update({
    "likely_discontinued": "Likely discontinued: the college's 2026-27 catalog does not print this program, and the "
                           "college marks it deleted or no longer advertises it. The college can correct this.",
    "not_in_current_catalog": "Not in the current catalog: the college's 2026-27 catalog does not print this program, "
                              "though the college still advertises it or the state approved it in 2025-26.",
    "not_in_current_catalog_verify": "Not in the current catalog, to verify: the college's 2026-27 catalog does not "
                                     "print this program, and nothing yet shows whether it still runs.",
    "coci_only_not_in_catalog": "Active on the CO curriculum inventory but not in the current college catalog: a "
                                "read of the college's whole catalog listing found no page for this program.",
    "duplicate_in_coci": "Duplicate in COCI: the CO curriculum inventory lists this program twice, and the other "
                         "listing is already collected from the same catalog page.",
    "probable_rename_verify": "Probable rename, to verify: the current catalog prints a program that looks like this "
                              "one under another title. It stays in the count.",
    CLOSE_MATCH: "Close match, verify: the catalog prints a program close to this one under another title.",
    ITEM1_UNCERTAIN: "Uncertain candidate page: a title-and-award search of the college's catalog found this page "
                     "with a confidence under 85, so it may be a neighboring program's page.",
    RETIRED_CAL_GETC: "Retired and replaced by Cal-GETC: the college's 2026-27 catalog prints the Cal-GETC "
                      "certificate in place of this one, so this title scores 0. It is not renamed.",
    STATE_LIST_OLDER: "The state's list is older than the catalog: these courses carry new codes.",
    CATALOG_CODES_EARLIER: "The catalog prints these courses under their earlier codes; the state's list carries the later ones.",
    STATE_CODES_CUT: "The state's list prints these courses without their numbers, so they are matched by title.",
    OTHER_COURSES: "The page is this program's own, and it prints other courses than the state lists.",
})


def _read_json(path: str):
    try:
        with open(path, encoding="utf-8") as fh:
            return json.load(fh)
    except (OSError, ValueError):
        return None


def catalog_prints(path: str = CATALOG_PRINTS) -> set:
    """{(slug, control number)} of the round programs the current catalog prints (CATALOG_PRINTS)."""
    return {(p["slug"], str(p["cn"]).strip()) for p in (_read_json(path) or {}).get("programs") or []
            if p.get("slug") and p.get("cn")}


def not_in_catalog_round(paths=NOT_IN_CATALOG_ROUNDS, prints: str | None = CATALOG_PRINTS) -> dict:
    """{(slug, control number): {"recommendation", "code", "bar", "college_can_correct"}} from the rounds' files; a
    file that is absent adds nothing. The control number is read as the census reads it (stripped). A program the
    current catalog prints (prints, CATALOG_PRINTS) is left out. An entry carries found_page_empty where the round read
    the program's old address and found a page with no course and no total (S880): the census then takes the letter over
    the title lookup's found page."""
    out = {}
    printed = catalog_prints(prints) if prints else set()
    for path in ([paths] if isinstance(paths, str) else paths):
        for p in (_read_json(path) or {}).get("programs") or []:
            rec = str(p.get("recommendation") or "")
            if rec not in NOT_IN_CATALOG or not p.get("slug") or not p.get("cn"):
                continue
            code, bar = NOT_IN_CATALOG[rec]
            if (p["slug"], str(p["cn"]).strip()) in printed:
                continue
            entry = {"recommendation": rec, "code": code, "bar": bar, "college_can_correct": rec == "A"}
            if p.get("found_page_empty") is True:
                entry["found_page_empty"] = True
            out.setdefault((p["slug"], str(p["cn"]).strip()), entry)
    return out


def not_in_catalog_fields(entry: dict) -> dict:
    """The fields a census gap row carries for a program in a round, in a collected entry's shape (bar, flags: codes;
    FLAG_WORDS holds each sentence): the round's letter, and, for A alone, that the college can correct it. Never a
    status."""
    out = {"not_in_catalog": entry["recommendation"], "bar": entry["bar"], "flags": [entry["code"]]}
    if entry.get("college_can_correct"):
        out["college_can_correct"] = True
    return out


_CHECKS_CACHE: dict = {}


def catalog_checks(path: str = CATALOG_CHECK_ROUND, item1: str | None = ITEM1_ROUND_A,
                   missing: tuple = CATALOG_READ_ROUNDS) -> dict:
    """{(slug, control number): {"verdict", "bar", "catalog_title", "our_title", "url"}} for the blocked-120 round's
    EXACT, CLOSE and RETIRED rows, and beneath them the item 1 round's bucket a (EXACT at 85 or more, UNCERTAIN at 50
    to 84 with the sort's confidence as its bar; S765), which the blocked-120 round replaces for the same program; {}
    where the files are absent. The rounds that read the catalogs (S880, CATALOG_READ_ROUNDS) stand over both, the newest
    over the older: each read its programs in the catalog itself, so its EXACT, CLOSE and RETIRED rows replace an
    earlier row for the same program, and a program it found not listed keeps no earlier candidate page."""
    missing = tuple(missing or ())
    key = (path, item1, missing)
    if key not in _CHECKS_CACHE:
        out = {}
        for p in ((_read_json(item1) or {}).get("programs") or []) if item1 else []:
            if p.get("verdict") in ("EXACT", "UNCERTAIN") and p.get("slug") and p.get("cn"):
                out[(p["slug"], str(p["cn"]).strip())] = dict(
                    {k: p.get(k) for k in ("verdict", "bar", "url", "action")}, our_title=p.get("title"),
                    round="item1")
        for later in (path, *reversed(missing)):
            for p in ((_read_json(later) or {}).get("programs") or []) if later else []:
                if not p.get("slug") or not p.get("cn"):
                    continue
                k = (p["slug"], str(p["cn"]).strip())
                if p.get("verdict") in ("EXACT", "CLOSE", "RETIRED"):
                    out[k] = {f: p.get(f) for f in ("verdict", "bar", "catalog_title", "catalog_heading", "our_title",
                                                    "url", "action", "holder")}
                elif later in missing and p.get("verdict") == "NOT LISTED":
                    out.pop(k, None)
        _CHECKS_CACHE[key] = out
    return _CHECKS_CACHE[key]


def close_words(check: dict) -> str:
    """The close-match flag's sentence, with the catalog's title beside ours."""
    return ("Close match, verify: the catalog prints %r, and our record is %r."
            % (check.get("catalog_heading") or check.get("catalog_title") or "", check.get("our_title") or ""))


def catalog_check_of(college: str | None, cn) -> dict | None:
    return catalog_checks().get((college, str(cn).strip())) if college and cn is not None else None


def apply_catalog_check(factors: dict, flags: list, check: dict | None) -> None:
    """The check's factor and flag on a bar being built (assess, from_checks): none for EXACT, the CLOSE bar and the
    close-match flag, 0 and the retirement flag for an IGETC or CSU-GE certificate."""
    if not check or check.get("verdict") == "EXACT":
        return
    if check["verdict"] == "CLOSE":
        factors["catalog_check"] = int(check.get("bar") or 0)
        flags.append(flag(CLOSE_MATCH, close_words(check)))
    elif check["verdict"] == "UNCERTAIN":
        # The item 1 sort's candidate page at 50 to 84 (S765): its confidence is the record's item1_candidate factor.
        factors["item1_candidate"] = int(check.get("bar") or 0)
        flags.append(flag(ITEM1_UNCERTAIN))
    elif check["verdict"] == "RETIRED":
        factors["catalog_check"] = 0
        flags.append(flag(RETIRED_CAL_GETC))


def listed_twice_record(check: dict) -> dict:
    """A round program whose page another state program at the college holds as its filed source (the second reader
    of 1b2a0221, S755): collected with no record under the listed_twice gap, the holder named, its bar the written
    gap's (NO_RECORD_BAR) and no higher than the round's CLOSE bar."""
    factors = {"written_gap": NO_RECORD_BAR["listed_twice"]}
    if check.get("verdict") == "CLOSE" and check.get("bar") is not None:
        factors["catalog_check"] = int(check["bar"])
    words = ("Listed twice: the catalog page COBIx's check names for this program is program %s's filed source at "
             "the college, so the state lists the program again under that number." % check.get("holder"))
    flags = [flag("listed_twice", words)]
    if check.get("verdict") == "CLOSE":
        flags.append(flag(CLOSE_MATCH, close_words(check)))
    return {BAR: bar_of(factors), FLAGS: flags, "refused": None}


def retired_record(check: dict) -> dict:
    """A retired certificate collected with no record (it had been collected as a GE-pattern certificate): bar 0 and
    its flag."""
    return {BAR: bar_of({"catalog_check": 0}), FLAGS: [flag(RETIRED_CAL_GETC)], "refused": None}


def flag(code: str, words: str | None = None) -> dict:
    """One public flag: its code and its plain sentence (FLAG_WORDS, else the named gap's own GAPS sentence)."""
    return {"code": code, "words": words or FLAG_WORDS.get(code) or NG.GAPS.get(code) or code}


def sample_discount(tested, minimum) -> float:
    """Conversion 13: a measure on fewer programs than its old minimum (10 for the lookup's self-test, 30 for the
    found pages' recall) is a discount, 1.0 at the minimum down to SAMPLE_FLOOR at none tested."""
    try:
        t, m = float(tested or 0), float(minimum or 0)
    except (TypeError, ValueError):
        return SAMPLE_FLOOR
    if m <= 0 or t >= m:
        return 1.0
    return round(SAMPLE_FLOOR + (1 - SAMPLE_FLOOR) * max(t, 0) / m, 3)


def units_factor(arith: dict | None) -> int:
    """Conversion 1's unit_arithmetic for a failing units check with no named gap: 50 where the sum meets the
    printed range, falling to 20 where it misses by UNITS_SPAN of the printed figure or more; 20 for a sum that cannot
    be made, 30 for a record that states no figure the page prints."""
    a = arith or {}
    if a.get("pass"):
        return 100
    if a.get("status") == "unstated":
        return UNITS_UNSTATED
    comp, st = NG._pair(a.get("computed")), NG._pair(a.get("stated"))
    if a.get("status") != "unequal" or comp is None or st is None:
        return UNITS_LOW
    gap = max(0.0, st[0] - comp[1], comp[0] - st[1])
    rel = gap / max(st[1], 1.0)
    return int(round(UNITS_HIGH - (UNITS_HIGH - UNITS_LOW) * min(1.0, rel / UNITS_SPAN)))


# The exact label (S753, the second reader's finding 1 on conversion 8, tightened on its second read). The capture's
# label scores title WORDS, so "Viticulture Level 2" scored 1.0 on the "Viticulture Level 1" page. The page's heading
# must now BEGIN with the program's whole title and hold NOTHING after it but award words ("Biology, A.S.-T",
# "Spanish - Associate in Arts for Transfer"): so "English" never passes on "English as a Second Language", nor
# "Accounting" on "Accounting II", nor "Child Development" on "..., Associate Teacher Certificate". Case,
# punctuation, "&", a parenthetical with no award word in it, dotted awards, roman numerals and a plural s fold; a
# part after a colon counts ("Business Administration: Logistics Management Concentration"), and a " | College" or
# " < Catalog" tail is cut. A transfer award on one side and not the other fails (Spanish A.A. on "Spanish (AA-T)").
# Self-recall and false passes: tests/program_confidence_bar_s752_test.py, on committed own and wrong pages.
AWARD_WORDS = frozenset((
    "certificate certification aa as aat ast aas aast associate degree coa ca cp cc cert ba bs bsn adn bachelor award "
    "program skills competency completion achievement accomplishment proficiency concentration option emphasis track "
    "pathway specialization low unit adt t transfer of in for arts art science sciences applied and").split())
CAMPUS_TAILS = frozenset(("mesa", "city", "miramar", "online"))   # San Diego's "...Degree: Mesa"; a tail, never a title
TRANSFER_WORDS = frozenset(("aat", "ast", "adt", "transfer", "t"))
# a catalog or state code after the award ("MAA757", "S0906", "Major #2105"), never a word of a title
_CODE = re.compile(r"^(?=[a-z0-9]*[a-z])(?=[a-z0-9]*\d)[a-z0-9]+$|^\d{3,}$|^major$|^cal$|^getc$")
_ROMAN = {"i": "1", "ii": "2", "iii": "3", "iv": "4", "v": "5"}


def _label_words(s: str | None) -> str:
    s = (s or "").lower()
    # a parenthetical goes unless it carries an award ("(AA-T)" stays: it says which award the page is)
    s = re.sub(r"\(([^)]*)\)", lambda m: " %s " % m.group(1) if set(re.findall(r"[a-z0-9]+", m.group(1).replace(".", "")))
               & {"aa", "as", "aat", "ast", "adt", "t"} else " ", s)
    s = s.replace("&", " and ").replace(".", "")
    w = [_ROMAN.get(x, x) for x in re.findall(r"[a-z0-9]+", s)]
    w = [x for x in w if x not in ("non", "credit", "noncredit")]
    return " ".join(x[:-1] if len(x) > 3 and x.endswith("s") and x not in AWARD_WORDS else x for x in w)


def _is_transfer(words) -> bool:
    w = list(words)
    return bool(set(w) & {"aat", "ast", "adt", "transfer"}) or any(
        a in ("aa", "as") and b == "t" for a, b in zip(w, w[1:]))


def exact_label(title: str | None, heading: str | None, award: str | None = None) -> bool:
    """Whether a page heading names the program's exact title: the heading (or a part after a colon), its site
    tail cut, is the title followed by award words only. With the program's award, a transfer award on one side
    and not the other fails."""
    t = _label_words(title)
    if not t or not heading:
        return False
    head = re.split(r"\s[|<]\s", str(heading))[0]
    parts = [head] + head.split(":")[1:]
    if ":" in head and _label_words(head.rsplit(":", 1)[1]) in CAMPUS_TAILS:
        parts.append(head.rsplit(":", 1)[0])          # a campus tail ("...Associate of Science Degree: Mesa")
    cands = []
    for part in parts:
        w = _label_words(part).split()
        cands.append(w)                                # the heading as printed, first ("Art History" stays whole)
        w2 = w[1:] if w and w[0].isdigit() else w      # a list number ("2. Certificate of Competency, ...")
        lead = re.match(r"\s*(?:\d+\.\s*)?([^,]*),", part)
        if lead and _label_words(lead.group(1)) and all(x in AWARD_WORDS for x in _label_words(lead.group(1)).split()):
            cands.append(_label_words(part[lead.end():]).split())          # "Certificate of Competency, High ..."
        ins = [k for k, x in enumerate(w2) if x == "in" and k and all(y in AWARD_WORDS for y in w2[:k])]
        if ins:
            cands.append(w2[ins[-1] + 1:])            # "Associate in Arts in Real Estate", "AS Degree in Real Estate"
    for h in cands:
        h = " ".join(h)
        if h != t and not h.startswith(t + " "):
            continue
        rest = [x for x in h[len(t):].split() if not _CODE.match(x)]
        if any(x not in AWARD_WORDS for x in rest):
            continue
        if award is not None and rest and _is_transfer(rest) != _is_transfer(_label_words(award).split()):
            continue
        return True
    return False


class Holders(dict):
    """{url: {control number: title}}, and beside it `programs`, the college's programs as its sources.json lists them:
    {control number: (title, award, the share of its state list that its own page prints, the title's label words)}.
    names_another reads those."""

    def __init__(self):
        super().__init__()
        self.programs: dict = {}


def url_holders(entries) -> dict:
    """{url: {control number: title}} for a college's sources.json entries read from a site page (never a PDF
    block, whose catalog url every program shares), with every entry's program beside it (Holders.programs)."""
    out = Holders()
    for e in entries or []:
        if isinstance(e, dict) and e.get("control_number"):
            out.programs[str(e["control_number"])] = (e.get("title"), e.get("award"), e.get("coverage"),
                                                      frozenset(_label_words(e.get("title")).split()))
        if not isinstance(e, dict) or e.get("method") == "pdf_pages":
            continue
        u = ((e.get("source") or {}) if isinstance(e.get("source"), dict) else {}).get("url")
        if u and e.get("control_number"):
            out.setdefault(u, {})[str(e.get("control_number"))] = e.get("title")
    return out


def held_by_other(src: dict | None, holders: dict | None) -> list[str]:
    """The other programs read from this record's site page, leaving out a program of the same title: one page often
    carries a program's A.S. and its certificate (the second reader's finding 3: Grossmont 21402 and 05016)."""
    if not src or not holders or src.get("method") == "pdf_pages":
        return []
    u = ((src.get("source") or {}) if isinstance(src.get("source"), dict) else {}).get("url")
    me, own = str(src.get("control_number")), _label_words(src.get("title"))
    return sorted(cn for cn, t in (holders.get(u) or {}).items() if cn != me and _label_words(t) != own)


def title_award_match(src: dict | None) -> bool:
    """Whether the record's page names the program's title and award (conversions 7 and 8): the capture's own label
    (award 1, every title word) on a site page, or a PDF block whose heading names the program."""
    so = (src or {}).get("source") if isinstance((src or {}).get("source"), dict) else {}
    lab = so.get("label") if isinstance(so.get("label"), dict) else {}
    if lab.get("award") == 1 and float(lab.get("title") or 0) >= 0.99:
        return True
    return (src or {}).get("method") == "pdf_pages" and so.get("heading_named") is True


def heading_exact(src: dict | None) -> bool:
    """Whether the page's heading carries the program's exact title (exact_label). A measure, never a gate (COBIx
    on #3971, 2026-11-29, under Sam's 3:17 ruling): a page whose heading misses it scores low and is flagged."""
    so = (src or {}).get("source") if isinstance((src or {}).get("source"), dict) else {}
    return any(exact_label((src or {}).get("title"), h, (src or {}).get("award"))
               for h in (so.get("h1"), so.get("title")) if h)


_SUBJECT_PAGE = re.compile(r"\([A-Z]{2,6}\)\s*$")            # "Kinesiology (KINE)": a department's courses, no program's page
_CREDIT_AWARD = re.compile(r"\bcertificate of achievement\b", re.I)
_TRANSFER = re.compile(r"\bA\.\s?([AS])\.?\s?-?\s?T\b")                # the state's "A.A- T Degree" and "A.S. T Degree"
_OWN_AWARD = re.compile(r"[\s,(-]+A\.?\s?[AS]\.?(?:\s?-?\s?T)?\)?\s*$")      # "PHYSICAL THERAPIST ASSISTANT AS"


def _stems(text: str | None) -> set[str]:
    return {w[:5] for w in S.heading_content_words(text)}


def names_another(filed: dict | None, holders: dict | None) -> str | None:
    """The other program of the college whose title a record's own heading prints, or None (S880).

    On 2026-12-29 Lemoore's Information Technology Specialist (43533) stood on CPL Pathways with the courses of Networking
    Fundamentals, a page read for both, and no flag: it placed four of its six listed courses, so nothing looked at the
    heading. A heading is another program's when it is that program's exact title (exact_label), names no award but that
    program's, and is not this program's title. Two programs can share a page, so one more sign is asked for: the record
    holds no course; or it places a share of its own state list at least ANOTHER_FITS below the share of the other's list
    that the other's page prints; or its heading shares no word with this title, and it does not place four fifths of its
    own list. A low bar and a flag, never a refusal. A department's page ("Kinesiology (KINE)") is no program's, and one
    program the state lists twice, once with its award in its title, is not two."""
    f, programs = filed or {}, getattr(holders, "programs", None) or {}
    rec = f.get("record") if isinstance(f.get("record"), dict) else {}
    title, me = f.get("title"), str(f.get("control_number") or "")
    head = unicodedata.normalize("NFKC", str((rec.get("program") or {}).get("section_heading") or ""))   # "Certi\ufb01cate"
    if not head or not title or not programs or exact_label(title, head, f.get("award")):
        return None
    mine, cov = {_label_words(title), _label_words(_OWN_AWARD.sub("", title))}, (f.get("score") or {}).get("coverage") or {}
    own = float(cov.get("placed") or 0) / cov["listed"] if cov.get("listed") else None
    bare, apart = not any(b.get("courses") for b in rec.get("blocks") or []), not _stems(head) & _stems(title)
    printed = set(_label_words(head).split())         # a title with a word the heading lacks is not the heading's
    near = [(cn, *p[:3]) for cn, p in programs.items() if p[3] and p[3] <= printed]
    for cn, other, award, share in sorted(near, key=lambda p: (-float(p[3] or 0), p[0])):
        if cn == me or _label_words(other) in mine or not exact_label(other, head, award):
            continue
        names, kind = S.heading_award_types(head, other), S.award_type(award)
        if names and kind not in names and not ("degree" in names and kind in S.DEGREE_TYPES):
            continue
        if not names and _SUBJECT_PAGE.search(head):
            continue
        if "noncredit" in str(award or "").lower() and names and (names != {"certificate"} or _CREDIT_AWARD.search(head)):
            continue
        if bare or (own is not None and float(share or 0) - own >= ANOTHER_FITS) or (apart and (own is None or own < 1 - ANOTHER_FITS)):
            named = _TRANSFER.sub(r"A.\1.-T", re.split(r" requiring |: ", award)[0]) if award and names else ""
            return "%s%s (control number %s)" % (other, ", " + named if named else "", cn)
    return None


def read_elsewhere(filed: dict | None, src: dict | None) -> bool:
    """Whether a later read emptied a record of its sources.json entry's page and filed it from another one (S880): it holds
    no block and names that other page, so the programs read from the entry's page say nothing of it."""
    if ((filed or {}).get("record") or {}).get("blocks") != []:
        return False
    own = filed.get("source_url")
    named = ((src or {}).get("source") or {}).get("url") if isinstance((src or {}).get("source"), dict) else None
    return bool(own and named and own != named)


def other_page(filed: dict | None, src: dict | None) -> bool:
    """Whether a record was filed from another page than its sources.json entry names (S881). What the reader saw of the
    entry's page, its length among it, then says nothing of the record: San Diego City's Photography (22360) was first
    read from the Digital Photography page, 16,000 characters and cut, and then from its own page, whole."""
    own = (filed or {}).get("source_url")
    named = ((src or {}).get("source") or {}).get("url") if isinstance((src or {}).get("source"), dict) else None
    return bool(own and named and own.rstrip("/") != named.rstrip("/"))


# A heading can print the award ahead of the title: "Certificate of Achievement Child Development Teacher".
_AWARD_AHEAD = re.compile(r"^\s*(?:certificate of (?:achievement|accomplishment|completion|competency|proficiency)"
                          r"|associate (?:in|of) (?:arts|science)(?: degree)?(?: for transfer)?)\s+(?=\S)", re.I)


def own_section(filed: dict | None) -> bool:
    """Whether a record read from a page several programs share comes from this program's own section (S880): the
    section's heading is the program's title, and the record holds courses. MiraCosta prints its nine Child Development
    programs on one page, and Child Development Teacher (15183, 22006) no longer asks for the one course the state
    lists for it, so the record places none of the list and is still the program's."""
    rec = (filed or {}).get("record") or {}
    head = (rec.get("program") or {}).get("section_heading")
    if not head or not any((b or {}).get("courses") for b in rec.get("blocks") or []):
        return False
    title, award = filed.get("title"), filed.get("award")
    return exact_label(title, head, award) or exact_label(title, _AWARD_AHEAD.sub("", head), award)


def refusal(filed: dict | None, src: dict | None = None, holders: dict | None = None) -> str | None:
    """Why a filed record stays hard (scores 0, never filed or counted), or None. Only what is known wrong or is no
    record: an extraction error or a record with no blocks, and a page that places none of the state's listed courses
    that another program, of a different title, was read from (S753; COBIx on #3971: a label that misses the title or
    award is a renamed program as often as a wrong page, so it is a low bar and a flag, never a 0). A record a later
    read emptied is not held to the page it was emptied of (read_elsewhere), nor is one whose own heading is the
    program's title (own_section)."""
    f = filed or {}
    rec = f.get("record")
    if f.get("error") or not isinstance(rec, dict) or not isinstance(rec.get("blocks"), list):
        return hard("no_record", str(f.get("error"))[:80] if f.get("error") else "the read gave no blocks")
    if S.places_none(f.get("score")) and not read_elsewhere(f, src) and not own_section(f):
        others = held_by_other(src, holders)
        if others:
            return hard("held_by_other_program", "it places none of the listed courses and program %s was read from "
                        "the same page" % ", ".join(others[:3]))
    return None


_ABSENT_CACHE: dict = {}


def found_absent(paths: tuple = NOT_IN_CATALOG_ROUNDS) -> dict:
    """{(slug, control number): (code, bar)} for each program a round found absent from its college's current catalog
    (S880): its letter's, or letter D's where the row carries no letter because the college's own gap file already counts
    the program (counted_by)."""
    if paths not in _ABSENT_CACHE:
        out, printed = {k: (e["code"], e["bar"]) for k, e in not_in_catalog_round(paths).items()}, catalog_prints()
        for path in paths:
            for p in (_read_json(path) or {}).get("programs") or []:
                k, own = (p.get("slug"), str(p.get("cn") or "").strip()), p.get("counted_by") or {}
                if p.get("verdict") == "NOT LISTED" and own and own.get("reason") != "listed_twice" and k not in printed:
                    out.setdefault(k, NOT_IN_CATALOG["D"])
        _ABSENT_CACHE[paths] = out
    return _ABSENT_CACHE[paths]


def catalog_absent(college: str | None, filed: dict | None) -> tuple | None:
    """(code, bar) for a record that holds no course and whose program a round found absent from the college's current
    catalog, or None (S880). Such a record held another program's page: a later read took those courses, outcomes and
    that link off it and left the finding, so the round's letter says all there is to say of it. A general education
    certificate retired for Cal-GETC reads 0, as it does with no record. A record that holds a course is measured as
    ever, whatever a round says of its program. college is the slug."""
    f = filed or {}
    if not college or not isinstance(f.get("record"), dict) or f["record"].get("blocks") != []:
        return None
    if ((f.get("score") or {}).get("coverage") or {}).get("placed"):      # its score places a course, so it is no emptied record
        return None
    cn = str(f.get("control_number") or "").strip()
    if (catalog_check_of(college, cn) or {}).get("verdict") == "RETIRED":
        return RETIRED_CAL_GETC, 0
    return found_absent().get((college, cn))


_MOVED_CACHE: dict = {}


def moved_rows(path: str = RENUMBERED_ROUND) -> dict:
    """{(slug, control number): row} of the records whose courses the state lists under other codes (RENUMBERED_ROUND), the rows
    that carry a bar and a flag; {} where the file is absent."""
    if path not in _MOVED_CACHE:
        _MOVED_CACHE[path] = {(r["slug"], str(r["cn"])): r for r in (_read_json(path) or {}).get("programs") or []
                              if isinstance(r.get("bar"), int) and r.get("flag") in FLAG_WORDS}
    return _MOVED_CACHE[path]


def moved(college: str | None, filed: dict | None) -> dict | None:
    """The record's row in RENUMBERED_ROUND, or None (S880). It counts only while the record places none of its list and still
    names every printed code the row rests on: a later read that changes the courses takes the row with it."""
    f = filed or {}
    row = moved_rows().get((college, str(f.get("control_number") or "").strip())) if college else None
    if not row or not S.places_none(f.get("score")) or not isinstance(f.get("record"), dict):
        return None
    held = {code for code, _, _ in S.placed_codes(f["record"])}
    rests_on = [p["printed"] for p in row.get("pairs") or []] or [c["code"] for c in row.get("page_courses") or []]
    return row if rests_on and all(S.norm_code(c) in held for c in rests_on) else None


def _gap_names(score: dict) -> list[str]:
    return [g.get("gap") if isinstance(g, dict) else g for g in score.get("gaps") or [] if g]


def list_incomplete(placed, listed) -> dict:
    """The flag of a page that prints some of the listed courses, with both counts."""
    return flag("list_incomplete", "The page prints %s of the %s courses the state lists for this program, so its course list may "
                                   "be incomplete." % (placed, listed))


def assess(filed: dict | None, src: dict | None = None, lookup: dict | None = None, kept_failing: bool = False,
           method: str | None = None, year_ok: bool | None = True, holders: dict | None = None,
           college: str | None = None, confirm: dict | None = None) -> dict:
    """The bar and the flags of one filed record. src: its sources.json entry (labels, text length, method); lookup:
    its capture's page-finder measures, {"self_test": ncl_self_test(), "found_read": ncl_found_recall()}, for a
    record read from a found page; kept_failing: the latest read reached no page and this earlier record stands
    (conversion 9). college is the slug: with it, a record whose courses the state lists under other codes takes its row's bar
    and flag in place of the 10 for a page that places none of the list (moved, S880).
    Returns {BAR: ..., FLAGS: [...], "refused": why or None}; a refused record's value is 0."""
    filed = filed or {}
    sc = filed.get("score") or {}
    why = refusal(filed, src, holders)
    if why:
        return {BAR: {"value": 0, "factors": {}, "discounts": {}, "formula": FORMULA}, FLAGS: [], "refused": why}
    absent = catalog_absent(college, filed)
    if absent:
        return with_confirm({BAR: bar_of({"catalog_check": absent[1]}), FLAGS: [flag(absent[0])], "refused": None}, confirm)
    gaps = _gap_names(sc)
    first = gaps[0] if gaps else None
    method = method or (src or {}).get("method")
    factors = {k: v for k, v in NG.confidence(filed, first, method, year_ok).items() if v is not None}
    flags = [flag(g) for g in gaps]
    a = sc.get("arithmetic") or {}
    cov = sc.get("coverage") or {}
    inv = sc.get("invented") or {}
    if not a.get("pass") and not gaps:
        factors["unit_arithmetic"] = units_factor(a)
        flags.append(flag(UNITS_GAP))
    if cov.get("no_list") and S.NO_LIST_GAP not in gaps:
        flags.append(flag(S.NO_LIST_GAP, NG.GAPS.get(S.NO_LIST_GAP) or S.NO_LIST_WORDS))
    new = moved(college, filed)
    if new:
        # The state lists these courses under other codes (S880): the row's bar in place of the 10, and its reason. The row's own
        # guard read the record's heading, so the capture's word score of the page's label is not asked again.
        factors["course_list_match"] = new["bar"]
        flags.append(flag(new["flag"]))
        if new["flag"] != OTHER_COURSES and new["paired"] < new["listed"]:
            flags.append(list_incomplete(new["paired"], new["listed"]))
    else:
        if S.places_none(sc):
            factors["course_list_match"] = PLACES_NONE_LIST
            flags.append(flag("places_none_of_list"))
        if S.places_none(sc) and not title_award_match(src):
            factors["heading_match"] = LABEL_MISS
            flags.append(flag("label_not_title_award"))
        elif (S.places_none(sc) or (src or {}).get("low_coverage")) and src and not heading_exact(src):
            factors["heading_match"] = HEADING_LOOSE
            flags.append(flag("heading_not_title"))
        elif cov.get("pass") is False and cov.get("listed"):
            flags.append(list_incomplete(cov.get("placed"), cov.get("listed")))
    other = names_another(filed, holders)
    if other:                                                    # the heading says whose page it is, so the flag names it
        factors["heading_match"] = LABEL_MISS
        at = next((i for i, f in enumerate(flags) if f["code"] in ("label_not_title_award", "heading_not_title")), len(flags))
        flags[at:at + 1] = [flag("label_not_title_award", NAMES_ANOTHER % other)]
    if new:
        # A printed course that is one of the state's under another code is no added course; the others count as below.
        same = {S.norm_code(p["printed"]) for p in new.get("pairs") or []}
        more = [k for k in inv.get("codes") or [] if k not in same and k not in set(inv.get("flagged") or [])]
        if inv.get("pass") is False and more and same:
            factors["course_list_match"] = min(factors["course_list_match"], int(round(100 * len(same) / (len(same) + len(more)))))
            flags.append(flag("course_added"))
    elif inv.get("pass") is False:
        # Conversion 12: the list score falls by the share of courses no list or mark accounts for.
        unflagged = len([k for k in inv.get("invented") or [] if k not in set(inv.get("flagged") or [])]) or 1
        placed = int(cov.get("placed") or 0)
        factors["course_list_match"] = min(factors.get("course_list_match", 100),
                                           int(round(100 * placed / (placed + unflagged))))
        flags.append(flag("course_added"))
    src_cov = (src or {}).get("coverage")
    so = (src or {}).get("source") if isinstance((src or {}).get("source"), dict) else {}
    # A page a catalog-check round's pin bound is sent on the pin (X.round_pinned, S755): below half its listed share
    # it carries the flag as a near miss does, whatever its label reads.
    if not new and ((src or {}).get("low_coverage") or (isinstance(src_cov, (int, float)) and src_cov < 0.5
                                                        and (so.get("round") or (0 < src_cov and title_award_match(src))))):
        flags.append(flag("low_page_coverage"))
    discounts = {}
    chars = (src or {}).get("text_chars")
    # Conversion 10: the reader keeps TEXT_CAP characters and drops the rest silently; a read that reached the cap is
    # flagged (the filing's text_truncated, or its text_chars at the cap). The cap itself does not change here.
    # The mark is of the entry's page, so it holds only while the record is filed from that page (other_page).
    if not other_page(filed, src) and ((src or {}).get("text_truncated") is True
                                       or (isinstance(chars, (int, float)) and chars >= TEXT_CAP)):
        discounts["text_truncated"] = TEXT_TRUNCATED
        flags.append(flag("text_truncated"))
    if kept_failing or filed.get("kept_failing"):
        flags.append(flag("kept_failing_record"))
    if lookup:
        st, fr = lookup.get("self_test") or {}, lookup.get("found_read") or {}
        flags.append(flag("found_page"))
        if fr:
            factors["page_finder"] = page_finder_factor(fr)
            d = sample_discount(fr.get("tested"), fr.get("min_tested") or 30)
            if d < 1:
                discounts["found_pages_sample"] = d
        if st:
            factors["lookup_self_test"] = self_test_factor(st)
            if not st.get("searches", True):
                flags.append(flag("lookup_below_floor"))
            d = sample_discount(st.get("tested"), 10)
            if d < 1:
                discounts["self_test_sample"] = d
        if any(k.endswith("_sample") for k in discounts):
            flags.append(flag("small_sample"))
    # The blocked-120 catalog check (Sam, 2026-11-28; kb/_catalog_check_round.py): college is the slug.
    apply_catalog_check(factors, flags, catalog_check_of(college, filed.get("control_number")
                                                          or (src or {}).get("control_number")))
    return with_confirm({BAR: bar_of(factors, discounts), FLAGS: flags, "refused": None}, confirm)


def bar_of(factors: dict, discounts: dict | None = None) -> dict:
    """{"value", "factors", "discounts", "formula"}: the weakest factor times every discount (FORMULA)."""
    vals = [v for v in factors.values() if isinstance(v, (int, float))]
    mult = 1.0
    for d in (discounts or {}).values():
        mult *= float(d)
    value = None if not vals else max(0, min(100, int(round(min(vals) * mult))))
    return {"value": value, "factors": dict(sorted(factors.items())), "discounts": dict(sorted((discounts or {}).items())),
            "formula": FORMULA}


def page_finder_factor(found_read: dict) -> int:
    """Conversion 4: the found pages' recall at the college, right of tested, after Sam's Nov 28 ruling takes the
    confirmed oracle errors out of what counts against it (kb/found_pages_wrong_verdicts_2026-11-28.json); a college
    the capture could not measure (none tested) scores UNMEASURED."""
    tested = int(found_read.get("tested") or 0) - len(found_read.get("oracle_errors_dropped") or [])
    if tested <= 0:
        return UNMEASURED
    return int(round(100 * min(1.0, float(found_read.get("right") or 0) / tested)))


def self_test_factor(test: dict) -> int:
    """Conversion 5: the lookup's self-test at the college, its programs that came back to their own page less
    those that landed on another's, of those tested; none tested scores UNMEASURED."""
    n = int(test.get("tested") or 0)
    if n <= 0:
        return UNMEASURED
    good = int(test.get("hits") or 0) - int(test.get("false") or 0) - int(test.get("false_off_own") or 0)
    return int(round(100 * max(0, good) / n))


def from_checks(checks: dict | None, filed: dict | None = None, src: dict | None = None,
                holders: dict | None = None, college: str | None = None, confirm: dict | None = None) -> dict | None:
    """The census's reading of a live row that does not pass on the tab (conversions 1, 3 and 12): the row is
    collected, with the bar and flags the load wrote (checks.confidence_bar, checks.flags) or, for a row loaded before
    they existed, those assess() gives its filed record where the row's checks still agree with it, else those its
    flat checks give alone. None for a row with no checks."""
    c = checks or {}
    if not c:
        return None
    if isinstance(c.get(BAR), dict) and isinstance(c.get(FLAGS), list):
        return with_confirm({BAR: c[BAR], FLAGS: c[FLAGS], "refused": None}, confirm)
    if filed and isinstance(filed.get("record"), dict) and _agrees(c, filed.get("score") or {}):
        return assess(filed, src, holders=holders, college=college, confirm=confirm)
    factors, flags = {}, [flag(g) for g in c.get("gaps") or []]
    conf = c.get("confidence") if isinstance(c.get("confidence"), dict) else {}
    factors.update({k: v for k, v in conf.items() if isinstance(v, (int, float))})
    if c.get("arithmetic") not in S.TAB_PASSING and not c.get("gaps"):
        factors["unit_arithmetic"] = UNITS_LOW if c.get("arithmetic") != "unstated" else UNITS_UNSTATED
        flags.append(flag(UNITS_GAP))
    if c.get("coverage") is False:
        placed, listed = c.get("placed"), c.get("listed")
        if placed == 0 and listed:
            # S753: a live row that places none of its list, with no filed record to check, is collected low and
            # flagged, as assess() treats a filed one; never dropped outside refusal().
            factors["course_list_match"] = PLACES_NONE_LIST
            flags.append(flag("places_none_of_list"))
        else:
            if isinstance(placed, (int, float)) and listed:
                factors["course_list_match"] = int(round(100 * placed / listed))
            flags.append(flag("list_incomplete"))
    if c.get("invented") is False:
        flags.append(flag("course_added"))
    apply_catalog_check(factors, flags, catalog_check_of(college, (filed or {}).get("control_number")
                                                          or (src or {}).get("control_number")))
    return with_confirm({BAR: bar_of(factors), FLAGS: flags, "refused": None}, confirm)


def _agrees(checks: dict, score: dict) -> bool:
    """Whether a live row's flat checks are the filed score's (the same read, loaded before the bar existed)."""
    return (checks.get("coverage") == (score.get("coverage") or {}).get("pass")
            and checks.get("invented") == (score.get("invented") or {}).get("pass")
            and checks.get("arithmetic") == (score.get("arithmetic") or {}).get("status"))


def no_record(code: str, words: str | None = None) -> dict:
    """Conversion 6: a program collected with a written gap and no record (a GE-pattern certificate, a program the
    state lists twice, a gap the college's own file names), its bar NO_RECORD_BAR."""
    return {BAR: bar_of({"written_gap": NO_RECORD_BAR.get(code, NO_RECORD_BAR["college_named"])}),
            FLAGS: [flag(code, words)], "refused": None}


def confirm_of(row: dict | None) -> dict | None:
    """A person's confirm on a live row (checked, checked_by, checked_at), as {"by": "a person", "at": day}, or None.
    A cohort's check (@bot) or an unchecked row is None. The address is never kept."""
    r = row or {}
    if not r.get("checked"):
        return None
    if str(r.get("checked_by") or "").endswith("@bot"):
        return None
    return {"by": "a person", "at": str(r.get("checked_at") or "")[:10] or None}


def with_reader(result: dict, filed: dict | None) -> dict:
    """The bar of a record filed by hand: its reader's own confidence, 0-100, with the computed value kept beside it
    in machine_value. A record under READER_LINE carries the flag READER_LOW first, and one whose filer named a course
    code with no subject carries NO_SUBJECT: the two reasons a filer writes public false. A record no reader scored is
    returned unchanged, and a refused one (a hard rule) stays 0."""
    hand = (filed or {}).get("hand_filed")
    own = hand.get("confidence") if isinstance(hand, dict) else None
    if result.get("refused") or isinstance(own, bool) or not isinstance(own, (int, float)):
        return result
    own = max(0, min(100, int(round(own))))
    bar = dict(result.get(BAR) or {})
    bar["machine_value"] = bar.get("value")
    bar["value"] = own
    bar[HAND_READ] = {"confidence": own, "batch": hand.get("batch")}
    first = []
    gone = {code for code, _ in NOT_IN_CATALOG.values()} | {RETIRED_CAL_GETC}
    empty = ((filed or {}).get("record") or {}).get("blocks") == [] and any(f.get("code") in gone for f in result.get(FLAGS) or [])
    if own < READER_LINE and not empty:   # a program the catalog does not print has no list to check (catalog_absent)
        first.append(flag(READER_LOW, "This record was filed by hand from the college's catalog at a confidence of %d of "
                                      "100, under the line of %d, so check it against the catalog." % (own, READER_LINE)))
    if NO_SUBJECT in (hand.get("flags") or []):
        first.append(flag(NO_SUBJECT))
    out = dict(result)
    out[BAR], out[FLAGS] = bar, first + list(result.get(FLAGS) or [])
    return out


def with_confirm(result: dict, confirm: dict | None) -> dict:
    """Raise-only (S758, call 1): a person's confirm lifts the bar to at least CONFIRM_BAR and is named beside it; with
    no confirm the result is returned unchanged. A refused record (a hard rule) is never raised."""
    if not confirm or result.get("refused"):
        return result
    bar = dict(result.get(BAR) or {})
    machine = bar.get("value")
    bar.setdefault("machine_value", machine)   # with_reader() has kept the computed value of a record filed by hand
    bar["value"] = CONFIRM_BAR if machine is None else max(int(machine), CONFIRM_BAR)
    bar[CONFIRMED] = {"by": confirm.get("by") or "a person", "at": confirm.get("at")}
    out = dict(result)
    out[BAR] = bar
    return out


def checks_fields(result: dict) -> dict:
    """The two keys the load writes into a live row's checks: the bar and the flags' codes and words."""
    return {BAR: result[BAR], FLAGS: result[FLAGS]}


def without_bar(checks: dict | None) -> dict:
    """A live row's checks less the two bar fields: what a receipt written before the bar compares against."""
    return {k: v for k, v in (checks or {}).items() if k not in (BAR, FLAGS)}
