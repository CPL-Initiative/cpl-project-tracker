#!/usr/bin/env python3
"""Add the learning outcomes a college prints to its program records that hold none, one add-only batch a college (S880).

Sam, 2026-12-26: "I would like to make another run at the missing pieces of our college collections next." 3,133 program
records held no outcomes (live, 2026-12-27) and most of their colleges print them (kb/program_outcomes_leads.json). This
follows kb/_taft_plo_handover_s819.py, the first add-only outcomes load, and keeps its rules.

ADD-ONLY. A record that holds an outcome keeps what it holds and takes nothing. A record that holds none takes the set
its college prints for it, whole and in the printed order. The live write appends to the row's own array, and only while
every row of the batch still holds none, so a second run changes nothing.

EVERY OUTCOME IS PROVEN. The printed sets are filed under kb/program_outcomes_printed/, each with the lines its page
prints and the page's address. An outcome that does not stand on those lines stops the build (proof()).

THE RULES, by name (RULES). Each says which printed set belongs to a record, the bare flag its row carries and a 0-100
confidence. A sure match is by control number, or by exact title and award. An unsure one is loaded too, under a flag
of its own and a lower confidence, with its reason on the record: REVIEWED names those pairs one by one, so none is a
score's guess (kb/_program_outcomes_pairs.py holds those of rounds 3 to 5, kb/program_outcomes_places/ those of rounds 6 and 7).
A record no rule reaches is a skip, counted and named with its reason. Six colleges print their outcomes by department, and by program in a few of them only:
San Diego's Continuing Education (round 2) and the five of round 5. Such a row says so in its flag and names the department.

THE COHORT KEY. Every row carries checks.plo_handover = {batch, flag, confidence, application}, the key Taft's load made:
checks->'plo_handover'->>'batch' finds one college's batch, and one statement takes it back. load_rows carries the same
block from the record file, so a later college load posts it again.

THE RECHECKS. A record left with none keeps its reason in its college's receipt and, until a later read fills it, a row in rechecks, in
kb/program_outcomes_leads.json, so the college's next catalog year brings it back into view.
A record filed by hand from a catalog that prints no outcomes for it has a row there too (BY_HAND; COBIx, #5722).

A CLOSED ROUND. Once a college's round is read back live (LIVE_RESULT), its receipt and its statement stay as they were
applied. A record filed by hand on a later day is outside it (filed_after): the round neither counts, fills nor skips it,
and a later round takes it up. San Diego's Continuing Education gained 13 such records on 2026-12-29.
A record that a later read was put in place of (kb/_program_records_read_again.py, or a batch filed by hand) stays inside
its round, as the read it replaced (at_round). SEEN names the later reads a round found on file already: it takes those as
they are.

WHAT A ROUND WRITES (ROUNDS: a few colleges, one migration)
  records   kb/program_requirements_college/<slug>/records/<cn>.json   the outcomes, and a plo_handover block
  receipt   kb/receipts/program_requirement_records_<slug>_plo_s880.json, one a college
  SQL       kb/migrations/2026-12-27_s880_plo_round_<n>.sql and its _rollback.sql, neither applied by this file
  leads     rechecks in kb/program_outcomes_leads.json, from the receipts of every round

A LIST A RECORD HOLDS IN PART (--partial, S881). A round leaves such a record alone. Here each one was read beside the set
the college prints for the same program and the same award, and kb/program_outcomes_partial.json holds the verdict. The
printed set takes the place of the shorter list, or one entry that ran several outcomes together comes apart into them,
word for word. A department's list and another award's set never do. The receipt (..._plo_partial_s881.json) names every
outcome the record held and the printed set lacks; the SQL writes only while each row still holds the list that was read,
and its rollback gives that list back. To complete another list, add its row to the table and name its reason.

    python3 kb/_program_outcomes_add.py --round 1            # write the records, the receipts and the SQL
    python3 kb/_program_outcomes_add.py --round 1 --check    # fail when one of them no longer matches
    python3 kb/_program_outcomes_add.py --partial            # complete the lists the table names; --check as above
    python3 kb/_program_outcomes_add.py --check              # the same, for every round and the partial lists
Guards: tests/program_outcomes_add_test.py, tests/program_outcomes_partial_test.py.
"""
from __future__ import annotations

import argparse
import collections
import copy
import functools
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import _program_records_read_again as READ_AGAIN  # noqa: E402  (a record a later read was put in place of)
import _program_outcomes_pairs as PAIRS  # noqa: E402
import _program_outcomes_printed as P  # noqa: E402
import _program_requirements_hand_filed as HAND  # noqa: E402

COLLEGE_DIR = os.path.join(HERE, "program_requirements_college")
PRINTED = os.path.join(HERE, "program_outcomes_printed")
SESSION, DAY, DASHED = "S880", "20261227", "2026-12-27"

# rule: (flag, confidence, application, the rule in words)
RULES = {
    "own_page_own_number": ("outcomes_from_the_catalog_page", 95, "own_page",
                            "the record's own catalog page prints the set, with the record's control number"),
    "own_page": ("outcomes_from_the_catalog_page", 90, "own_page",
                 "the record's own catalog page prints the set; the page prints no control number"),
    "public_view_own_number": ("outcomes_from_the_public_elumen_view", 95, "public_view",
                               "the college's public eLumen view gives the set under the record's control number"),
    "public_view_set_named_for_another": ("outcome_set_named_for_another_program", 75, "public_view",
                                          "the public view gives the set under the record's control number, and the set's "
                                          "own name is another award's or another program's"),
    "public_view_title_and_award": ("outcomes_from_the_public_elumen_view", 85, "public_view",
                                    "the public view gives the program with no control number; its title and award are the "
                                    "record's"),
    "public_view_other_number": ("outcomes_view_gives_another_control_number", 75, "public_view",
                                 "the public view gives the record's title and award another control number"),
    "public_view_name_of_the_set": ("outcome_typed_as_the_name_of_its_set", 70, "public_view",
                                    "the public view holds an empty set whose name is the outcome itself"),
    "public_view_title_spelled": ("outcomes_title_printed_differently", 80, "public_view",
                                  "the public view gives the program with no control number and spells its title differently; "
                                  "the award is the same"),
    "public_view_by_course": ("outcomes_printed_by_course", 75, "public_view",
                              "the public view gives the program's outcomes under the courses that teach them"),
    "public_view_two_lists": ("outcomes_printed_twice_and_differ", 75, "public_view",
                              "the public view gives the program two lists in one set, and they differ in words"),
    "section_title_and_award": ("outcomes_from_the_catalog_section", 90, "catalog_section",
                                "the catalog's outcomes section prints the set under the record's own title and award"),
    "section_title_spelled": ("outcomes_title_printed_differently", 80, "catalog_section",
                              "the section spells or prefixes the title differently; the award is the same"),
    "section_title_renamed": ("outcomes_title_printed_differently", 65, "catalog_section",
                              "the section prints the set under another name for what looks like the same program"),
    "section_printed_twice": ("outcomes_printed_twice_and_differ", 75, "catalog_section",
                              "the section prints the program twice with different sets"),
    "section_other_award": ("outcomes_printed_under_another_award", 60, "catalog_section",
                            "the section prints the title under another award only"),
    "own_page_set_named_for_another": ("outcome_set_named_for_another_program", 75, "own_page",
                                       "the record's own catalog page prints a set whose own name is another award's or "
                                       "another program's"),
    "own_page_by_course": ("outcomes_printed_by_course", 75, "own_page",
                           "the record's own catalog page prints the program's outcomes under the courses that teach them"),
    "own_page_set_of_the_program": ("outcomes_shared_by_the_programs_options", 75, "own_page",
                                    "the record's own catalog page prints one set for a program, and the record is one of "
                                    "the program's options"),
    "own_page_title_spelled": ("outcomes_title_printed_differently", 80, "own_page",
                               "the record's own catalog page spells or prefixes the title differently; the award is the same"),
    "own_page_title_renamed": ("outcomes_title_printed_differently", 65, "own_page",
                               "the record's catalog page carries another name for what looks like the same program"),
    "own_page_other_award": ("outcomes_printed_under_another_award", 60, "own_page",
                             "the record's catalog page prints the program under another award only"),
    "own_page_of_two_versions": ("outcomes_of_the_programs_newer_version", 65, "own_page",
                                 "the catalog prints one page for the program, and the state lists a newer version of it apart"),
    "own_page_of_the_active_version": ("outcomes_of_the_programs_active_version", 85, "own_page",
                                       "the catalog prints one page for the program; the record is the version the state lists as "
                                       "active, and the state lists an older version of it apart"),
    "own_page_words_of_something_else": ("outcomes_worded_for_something_else", 50, "own_page",
                                         "the record's own catalog page prints the set, and its words are the college's plans for the "
                                         "program or another program's outcomes"),
    "own_page_other_number": ("page_prints_another_control_number", 85, "own_page",
                              "the page prints the record's own title and award, with a control number the state gives to "
                              "another program"),
    "own_page_names_the_colleges_set": ("outcomes_of_the_college_itself", 75, "own_page",
                                        "the certificate's own catalog page says that its outcomes are the college's institutional "
                                        "outcomes, which the catalog prints on a page of their own"),
    "program_page": ("outcomes_from_the_colleges_program_page", 80, "own_page",
                     "the catalog prints no outcomes for the program, and the college's own page of it, outside the catalog, does"),
    "program_page_of_several_awards": ("outcomes_set_by_the_department", 75, "department_set",
                                       "the catalog prints no outcomes for the program; the college's own page of its field names the degrees "
                                       "and certificates it covers, this one among them, and prints one list for them all"),
    "page_of_the_newer_version": ("outcomes_of_the_programs_newer_version", 65, "own_page",
                                  "the record's page is now its newer version's, and prints that version's number"),
    "department_set": ("outcomes_set_by_the_department", 50, "department_set",
                       "the college sets one list for a department and none for a program; the catalog puts the record's "
                       "program in the department"),
    "department_set_program_not_named": ("outcomes_set_by_the_department", 30, "department_set",
                                         "the same, and the department's page names the programs it covers without this one"),
    "department_set_for_all_awards": ("outcomes_set_by_the_department", 75, "department_set",
                                      "the college sets one list for a department and says that it is for all the department's degrees and "
                                      "certificates, so for this program too; 75 and no more, because the list is not the program's alone"),
    "department_page_title": ("outcomes_from_the_department_page", 85, "department_set",
                              "the department's page prints a list for each of its programs, and the record's under its own name"),
    "department_page_title_renamed": ("outcomes_title_printed_differently", 65, "department_set",
                                      "the department's page prints a list for each of its programs, and the record's under another name "
                                      "for what looks like the same program"),
    "department_set_words_of_something_else": ("outcomes_worded_for_something_else", 30, "department_set",
                                               "the college's list for the department, in words for something other than the record's "
                                               "program"),
}
FLAG = re.compile(r"^[a-z0-9_]+$")

HOLDS = "the record already holds outcomes; it keeps them and takes nothing"
NOT_LIVE = "the live table holds no row for this record, so there is nothing to add to"


def _json(path: str):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def printed(name: str) -> dict:
    return _json(os.path.join(PRINTED, name + ".json"))


def squash(s) -> str:
    return re.sub(r"\s+", " ", s or "").strip()


# ── the records ──────────────────────────────────────────────────────────────
def batch_of(slug: str) -> str:
    return "plo_%s_%s" % (slug, DAY)


# The later reads rounds 6 and 7 found on file at their colleges.
SEEN = dict.fromkeys(P.ROUND_6, (
    "reread_20261229_empty_1", "reread_20261229_wrong_page_1", "reread_20261230_wrong_page_2", "hand_filed_20261229_missing_12",
    "hand_filed_20261229_missing_13", "hand_filed_20261229_missing_15", "hand_filed_20261230_missing_18", "hand_filed_20261230_held_3"))
SEEN.update(dict.fromkeys(P.ROUND_7, (
    "reread_20261229_empty_1", "reread_20261229_wrong_page_1", "reread_20261230_wrong_page_2", "reread_20261230_own_entry",
    "reread_20261230_no_course", "hand_filed_20261214", "hand_filed_20261215_matches", "hand_filed_20261228_missing",
    *("hand_filed_%s_missing_%s" % at for at in (("20261228", 2), ("20261229", 3), ("20261229", 5), ("20261229", 6), ("20261229", 7),
                                                 ("20261229", 8), ("20261229", 10), ("20261229", 11), ("20261229", 13), ("20261229", 15),
                                                 ("20261229", 16), ("20261230", 17), ("20261230", 19), ("20261230", 20), ("20261230", 21),
                                                 ("20261230", 22), ("20261230", 23))))))


def read_again(slug: str, cn: str) -> dict | None:
    """What a later read was put in place of (kb/_program_records_read_again.py), unless the college's round found it on file."""
    batches = (os.path.join(COLLEGE_DIR, b + ".json") for b in READ_AGAIN.BATCHES if b not in SEEN.get(slug, ()))
    return next((was for was in (READ_AGAIN.replaced(slug, cn, b) for b in batches) if was), None)


def at_round(slug: str, rec: dict) -> dict:
    """A record as its round found it. Where a later read was put in its place (kb/_program_records_read_again.py, or a batch
    filed by hand), it comes back with the page and the outcomes of the read it replaced, which are what the round looked at. So does a record whose
    list was completed since (--partial), with the shorter list its round saw."""
    rec = before_partial(rec)
    seen = (rec.get("hand_filed") or {}).get("batch") in SEEN.get(slug, ())
    was = read_again(slug, str(rec.get("control_number"))) or (None if seen else HAND.replaced(slug, rec))
    if not was:
        return rec
    out = copy.deepcopy(rec)
    out.pop("hand_filed", None)
    out["source_url"], out["record"]["program"]["outcomes"] = was["source_url"], list(was["outcomes"])
    if was.get("plo_handover"):          # the outcomes a round added were another program's, and left with their cohort key
        out["plo_handover"] = copy.deepcopy(was["plo_handover"])
    return out


def filed_after(slug: str, rec: dict) -> bool:
    """True for a record filed by hand on a later day than its college's round was read back live. A record no hand filed
    is never outside the round, so one that appears without a batch still fails the count; nor is one that a later read
    was put in place of, since the round counted the read it replaced (at_round)."""
    rec = at_round(slug, rec)
    day = re.search(r"\d{8}", (rec.get("hand_filed") or {}).get("batch") or "")
    read = (LIVE_RESULT.get(slug) or {}).get("read_at", "")[:10].replace("-", "")
    return bool(day and read and day.group() > read)


def records(slug: str) -> dict[str, dict]:
    """The round's records by control number, each as it stood before this batch: the college's committed ones, less those
    filed after the round was read back live (filed_after), and a stub for each live row with no committed record
    (PAIRS.LIVE_ONLY): its outcomes go into the SQL and the receipt, and no record file. So do those of a live row that is
    older than its committed record (PAIRS.LIVE_OLDER): it stands here with none, as it does live."""
    out = {cn: {"college": COLLEGES[slug]["college"], "control_number": cn, "title": title, "award": award, "live_only": True,
                "record": {"program": {"outcomes": []}}} for cn, (title, award) in PAIRS.LIVE_ONLY.get(slug, {}).items()}
    for f in sorted(glob.glob(os.path.join(COLLEGE_DIR, slug, "records", "*.json"))):
        rec = at_round(slug, _json(f))
        if filed_after(slug, rec):
            continue
        h = rec.get("plo_handover")
        if isinstance(h, dict) and h.get("batch") == batch_of(slug):
            rec["record"]["program"]["outcomes"] = list(h["before"]["outcomes"])
            rec.pop("plo_handover")
        if str(rec["control_number"]) in PAIRS.LIVE_OLDER.get(slug, ()):
            rec["record"]["program"]["outcomes"], rec["live_only"] = [], True
        out[str(rec["control_number"])] = rec
    return out


def held(rec: dict) -> list[str]:
    return list(((rec.get("record") or {}).get("program") or {}).get("outcomes") or [])


# What a list sets before an item: a number, a letter or a bullet.
MARK = re.compile(r"^(?:\(?(?:\d{1,2}|[A-Za-z])[.):]|[•·▪●])(?:\s+|(?=[A-Z][a-z]))")


BREAK = "\u00ad"        # stands for a hyphen at a line's end, which the word keeps (health-related) or loses (performance)


def run_at(want: str, lines: list[str], i: int) -> list[int]:
    """The 1-based numbers of the lines an outcome takes when it starts on line i (0-based), or none. A line that ends
    in a hyphen joins the next one, with the hyphen or without it, and one that ends in a slash with or without a space.
    A mark before the outcome is aside, and so are the words of the page's own control (P.CONTROL) and a label the college
    prints with it (PSLO 1:, P.PLACE_LABEL)."""
    got, want = "", want.replace("/ ", "/")
    for j in range(i, min(i + 16, len(lines))):
        got = squash(got if got.endswith(BREAK) else got + " ") + ("" if got.endswith(BREAK) or not got else " ") + squash(lines[j])
        bare = MARK.sub("", got, count=1)
        for t in (x.replace("/ ", "/") for x in (got, bare, P.CONTROL.sub("", bare), P.unlabeled(bare))):
            if t == want or (BREAK in t and re.fullmatch(re.escape(t).replace(re.escape(BREAK), "-?"), want)):
                return list(range(i + 1, j + 2))
        got = re.sub(r"(?<=\w)-$", BREAK, got)
    return []


def proof(text: str, lines: list[str]) -> list[int]:
    """The 1-based numbers of the printed lines an outcome stands on: one line, or the run of lines a break inside the
    item made. Empty when the page does not print it."""
    want = squash(text)
    runs = [r for r in (run_at(want, lines, i) for i in range(len(lines))) if r]
    return min(runs, key=len) if runs else []


def page_sets(r: dict) -> list[dict]:
    """A printed row's outcome sets. A line no outcome starts on names the set below it; the first line is the heading."""
    texts, sets, i = [squash(o) for o in r["outcomes"]], [], 1
    while i < len(r["lines"]):
        hit = next(((o, run) for o, run in ((o, run_at(o, r["lines"], i)) for o in texts) if run), None)
        if hit:
            if not sets:
                sets.append({"name": None, "outcomes": []})
            sets[-1]["outcomes"].append(hit[0])
            i = hit[1][-1]
        else:
            sets.append({"name": squash(r["lines"][i]), "outcomes": []})
            i += 1
    return sets


# ── which printed set belongs to which record ────────────────────────────────
# A match function answers {control number: (rule, printed file, printed row, why or None)} and {control number: reason}.
Match = tuple


def award_kind(award: str | None) -> str:
    """The record's own award (COCI's words), as one short kind."""
    a = award or ""
    for start, kind in (("A.S. T", "AS-T"), ("A.A- T", "AA-T"), ("A.A. T", "AA-T"), ("A.S.", "AS"), ("A.A.", "AA"),
                        ("Certificate", "CERTIFICATE"), ("Noncredit", "NONCREDIT"), ("B", "BS")):
        if a.startswith(start):
            return kind
    return a.upper()


# Rio Hondo's page heading ends with its award (ARCHITECTURE - Associate of Science Degree); section 11 prints a short
# form (ARCHITECTURE – AS DEGREE).
RH_HEADING = re.compile(r"^(.*?)\s+-\s+((?:Associate|Certificate|Noncredit)\b.*)$")
RH_AWARDS = {"AS DEGREE": ("AS",), "AA DEGREE": ("AA",), "AS-T DEGREE": ("AS-T",), "AA-T DEGREE": ("AA-T",),
             "CERTIFICATE": ("CERTIFICATE",), "AS DEGREE AND CERTIFICATE": ("AS", "CERTIFICATE"),
             "CERTIFICATE OF SKILL PROFICIENCY": ("CERTIFICATE OF SKILL PROFICIENCY",), "B.S.": ("BS",)}
RH_NOT_PRINTED = "neither the program's page nor the catalog's outcomes section (section 11) prints outcomes for it"
# Read one by one, 2026-12-27: the record's page heading beside the section's line. The award is the same but for the
# last group.
RH_REVIEWED = {
    "03194": ("section_title_spelled", "ELECTRONIC TECHNOLOGY – AS DEGREE", "the page says ELECTRONICS TECHNOLOGY"),
    "22710": ("section_title_spelled", "ELECTRONIC TECHNOLOGY – CERTIFICATE", "the page says ELECTRONICS TECHNOLOGY"),
    "03210": ("section_title_spelled", "ART/STUDIO ART DEGREE – AA DEGREE", "the page says ART/STUDIO ARTS"),
    "32449": ("section_title_spelled", "ART/STUDIO ART DEGREE – AA-T DEGREE", "the page says ART/STUDIO ARTS"),
    "03212": ("section_title_spelled", "THEATER ARTS – AS DEGREE", "the page says THEATRE ARTS"),
    "32580": ("section_title_spelled", "THEATER ARTS – AA-T DEGREE", "the page says THEATRE ARTS"),
    "03223": ("section_title_spelled", "NURSING/VOCATIONAL NURSING – AS DEGREE", "the page says NURSING/VOCATIONAL NURSING PROGRAM"),
    "22713": ("section_title_spelled", "NURSING/VOCATIONAL NURSING – CERTIFICATE", "the page says NURSING/VOCATIONAL NURSING PROGRAM"),
    "19275": ("section_title_spelled", "GENERAL STUDIES: SCIENCE AND MATHEMATICS – AS DEGREE", "the page says GENERAL STUDIES IN SCIENCE AND MATHEMATICS"),
    "22712": ("section_title_spelled", "WELDING TECHNOLOGY/LADBS STRUCTURAL STEEL CERTIFICATION PROGRAM – CERTIFICATE", "the page drops a letter: CERTIFICATON"),
    "30504": ("section_title_spelled", "HONDA PROFESSIONAL CAREER TRAINING PROGRAM SPECIALIZATION (PACT) – AS DEGREE", "the page adds AUTOMOTIVE; the state's title is the section's"),
    "36591": ("section_title_spelled", "GRAPHIC DESIGN/BRANDING IDENTITY DESIGN – CERTIFICATE", "the page says BRANDING IDENTITY & DESIGN"),
    "37022": ("section_title_spelled", "COMPUTER INFORMATION TECHNOLOGY/CYBERSECURITY ETHICAL HACKER – CERTIFICATE", "the page sets ETHICAL HACKER after a slash"),
    "37057": ("section_title_spelled", "KINESIOLOGY/YOGA TEACHER TRAINING – CERTIFICATE", "the page says YOGA TEACHING TRAINING CERTIFICATION"),
    "40851": ("section_title_spelled", "KINESIOLOGY/SPORTS STUDIES – CERTIFICATE", "the page says SPORT STUDIES"),
    "43653": ("section_title_spelled", "ADMINISTRATION OF JUSTICE/CRIME SCENE INVESTIGATIONS AND FORENSICS – CERTIFICATE", "the section adds the department"),
    "44406": ("section_title_spelled", "CHARACTER DESIGN FOR GAMES – CERTIFICATE", "the page adds the department, ANIMATION"),
    "44979": ("section_title_spelled", "GAME DEVELOPMENT FUNDAMENTALS – CERTIFICATE", "the page adds the department, ANIMATION"),
    "44980": ("section_title_spelled", "GAME DEVELOPMENT PRODUCTION – CERTIFICATE", "the page adds the department, ANIMATION"),
    "37977": ("section_title_renamed", "BASIC POLICE TRAINING – CERTIFICATE", "the page says POLICE ACADEMY/BASIC POLICE ACADEMY; the section names no other certificate for the whole academy"),
    "44408": ("section_title_renamed", "EMERGENCY MEDICAL TECHNICIAN – CERTIFICATE", "the page says EMERGENCY MEDICAL SERVICES; its two courses are EMT 100 and EMT 110"),
    "37869": ("section_printed_twice", "BASIC FIRE ACADEMY – CERTIFICATE", "the line FIRE ACADEMY/BASIC FIRE ACADEMY prints the emergency medical technician's nine outcomes word for word, so the second line's six are taken"),
    "12112": ("section_other_award", "INTERNATIONAL BUSINESS – AS DEGREE", "the record is the certificate; the section prints the same four outcomes for International Business Management"),
    "30753": ("section_other_award", "INTERNATIONAL BUSINESS MANAGEMENT – CERTIFICATE", "the record is the A.S. degree; the section prints the same four outcomes for International Business"),
    "36175": ("section_other_award", "HOSPITALITY MANAGEMENT – AS DEGREE", "the record is the transfer degree, the only Hospitality Management degree"),
    "35702": ("section_other_award", "KINESIOLOGY/SPORTS MEDICINE – CERTIFICATE", "the record is the A.S. degree"),
    "46069": ("section_other_award", "KINESIOLOGY/SPORT LEADERSHIP AND HUMAN PERFORMANCE – CERTIFICATE", "the record is the A.A. degree"),
    "33785": ("section_other_award", "SOCIAL WORK AND HUMAN SERVICES – AA-T DEGREE", "the record is the A.A. degree and shares the transfer degree's page"),
}
RH_NOT_THIS_AWARD = {"45795": "the section prints outcomes for the bachelor's degree in Electronic Digital Instrument only, not the "
                              "A.S. degree",
                     "32258": "the section prints outcomes for Physics 2.0 only, a program of its own (46471)"}


def title_key(t: str) -> str:
    """A title without the marks the two printings set differently: case, a slash or a dash, a comma, an ampersand."""
    t = re.sub(r"[,.]", " ", (t or "").upper().replace("&", " AND ").replace("’", "'"))
    return re.sub(r"\s+", " ", re.sub(r"\s*[:/–-]\s*", "/", t)).strip(" /")


def match_rio_hondo(recs: dict[str, dict]) -> tuple[dict, dict]:
    rows = printed("rio_hondo")["programs"]
    by_key = {r["key"]: r for r in rows}
    by_title = {}
    for r in rows:
        for kind in RH_AWARDS[r["award"]]:
            by_title.setdefault((title_key(r["title"]), kind), []).append(r)
    got, skips = {}, {}
    for cn, rec in recs.items():
        if cn in RH_REVIEWED:
            rule, key, why = RH_REVIEWED[cn]
            got[cn] = (rule, "rio_hondo", by_key[key], why)
            continue
        head = RH_HEADING.match(squash(rec["record"]["program"].get("section_heading")))
        sets = by_title.get((title_key(head.group(1)), award_kind(rec["award"]))) if head else None
        if sets and len(sets) == 1:
            got[cn] = ("section_title_and_award", "rio_hondo", sets[0], None)
        else:
            skips[cn] = RH_NOT_THIS_AWARD.get(cn, RH_NOT_PRINTED)
    return got, skips


# ── a public eLumen view: by control number ──────────────────────────────────
# A set carries a name of its own (Accounting, AS), typed by the college. Santiago Canyon's A.S. in Accounting holds the
# set named "Accounting, COA" and its certificate the one named "Accounting, AS". The college attached each to that
# program, so the row takes it, and says so when no set of its own name holds the outcome.
# Merced ends a name with its own award codes: CN, CT, CL and the other C codes for a certificate, NC for noncredit.
SET_AWARDS = (("NONCREDIT", r"\(?\b(?:[Nn]on-?credit|CC|COM|COMP|Competency|Completion|DIPL)\b\)?|\(NC\)"),
              ("AS-T", r"\bA\.?S\.?\s?-?\s?T\b"), ("AA-T", r"\bA\.?A\.?\s?-?\s?T\b"),
              ("AS", r"\bA\.S\.?(?!\w)|\bAS\b"), ("AA", r"\bA\.A\.?(?!\w)|\bAA\b"),
              ("CERTIFICATE", r"\b(?:COA|CA|CERT|CP|Cert|Certificate|CERTIFICATE)\b|\bC\.A\.|\(?\bC[BEFLMNOT]\)?\s*$"))
SET_WORDS = re.compile(r"\b(degree|of achievement|major|pslos?|plos?)\b", re.I)
SET_GENERIC = re.compile(r"$|(program |student |learning )*outcomes?$|upon completion\b")
SET_COURSE = re.compile(r"[A-Z]{2,6} ?\d{2,4}[A-Z]?$")
SET_CERTIFICATE_OF = re.compile(r"\bcertificate of (?:achievement|competency|completion|proficiency)\b", re.I)
# Names no rule pairs, read one by one (2026-12-27): each is the program's own set under another wording.
SETS_OF_THE_PROGRAM = {
    ("37806", "Home Health Aide, CC"), ("41770", "Pre-Nursing Health Science A.S."), ("43876", "Aerial Drone Photography"),
    ("45619", "California General Education Transfer Curriculum (Cal-GETC), CA"),
    ("46027", "ASE Advanced Mathematical Concepts, COM"),
} | PAIRS.SETS_OF_THE_PROGRAM


def set_kinds(name: str | None) -> set[str]:
    """The awards a set's name gives. AS-T outranks AS, and a noncredit word outranks the certificate beside it."""
    got = {k for k, rx in SET_AWARDS if re.search(rx, (name or "").replace("_", " "))}
    if "NONCREDIT" in got:
        return {"NONCREDIT"}
    return got - ({"AS"} if "AS-T" in got else set()) - ({"AA"} if "AA-T" in got else set())


def set_title(name: str | None) -> str:
    t = SET_CERTIFICATE_OF.sub(" ", (name or "").replace("_", " "))
    for _k, rx in SET_AWARDS:
        t = re.sub(rx, " ", t)
    return re.sub(r"[^a-z0-9]+", " ", SET_WORDS.sub(" ", t).lower().replace("&", " and ")).strip()


def set_is_the_programs(cn: str, rec: dict, title: str, name: str | None) -> bool:
    t, kinds, award = set_title(name), set_kinds(name), award_kind(rec.get("award"))
    if (cn, name) in SETS_OF_THE_PROGRAM:
        return True
    if award == "NONCREDIT" and rec.get("college") in PAIRS.NONCREDIT_SAYS_CERTIFICATE:
        kinds -= {"CERTIFICATE"}
    return bool((t in {set_title(title), set_title(rec.get("title"))} or SET_GENERIC.match(t))
                and (not kinds or award in kinds or (not award and kinds == {"NONCREDIT"})))


def unmarked(outcomes: list[str]) -> list[str]:
    """A set's outcomes without what was typed before them: bullets, or numbers or letters that run in order from the
    first (1. 2. 3., A. B. C., A: B: C:). A line of the set may have no mark; a mark out of order stays, as part of the words."""
    marks = [re.match(r"\(?(\d{1,2}|[A-Za-z])[.):](?:\s+|(?=[A-Z][a-z]))", t) for t in outcomes]
    typed = [m.group(1).upper() for m in marks if m]
    in_order = typed in ([str(i + 1) for i in range(len(typed))], [chr(65 + i) for i in range(len(typed))])
    return [t[m.end():] if m and in_order and (len(typed) > 1 or len(outcomes) == 1) else re.sub(r"^[•·▪●]\s*", "", t)
            for t, m in zip(outcomes, marks)]


def program_sets(p: dict) -> list[dict]:
    """The view's sets that are a program's own: not the college's general education set, nor another body's standards."""
    return [{**s, "outcomes": unmarked(s["outcomes"])} for s in p["sets"] if not (s["general_education"] or s["outside_standard"])]


def view_row(p: dict) -> dict:
    """A program of the public view as one printed row: each set's name, then its outcomes as the view types them."""
    sets = program_sets(p)
    return {"key": p["key"], "title": p["title"], "award": p["award"], "control_number": p["control_number"],
            "address": p["page"], "heading": p["heading"] or "Learning Outcomes",
            "lines": [x for s in p["sets"] for x in [s["name"] or ""] + s["outcomes"]],
            "outcomes": [o for s in sets for o in s["outcomes"]], "sets": [s["name"] for s in sets if s["outcomes"]]}


# record: (rule, the view's title, why). Read one by one, 2026-12-27.
VIEW_REVIEWED = {
    "santiago_canyon": {
        "45737": ("public_view_title_and_award", "Social Work and Human Services Assistant, AS", None),
        "46150": ("public_view_title_and_award", "Social Work and Human Services Assistant, CA", None),
        "45794": ("public_view_title_and_award", "California-specific Certified Community Association Management (CCAM), CC", None),
        "38281": ("public_view_other_number", "Food Handler, CC", "the view says 38181, which the state holds for another college's program"),
        "11859": ("public_view_name_of_the_set", "Business Management, AS", "the set holds no outcome of its own"),
    },
    **PAIRS.VIEW,
}
VIEW_LACKS = "the college's public eLumen view lists no program under its control number, or under its title and award"
VIEW_EMPTY = "the college's public eLumen view gives the program no outcomes"


TERM = {"W": 0, "S": 1, "U": 2, "F": 3}          # winter, spring, summer, fall: 2025F, Fall 2025


def term_key(p: dict) -> tuple:
    """A program's start term as something to sort by, the newest last."""
    t = p.get("start_term") or ""
    year, season = re.search(r"\d{4}", t), re.sub(r"[\d\s]", "", t).upper()
    return (int(year.group()) if year else 0, TERM.get("U" if season.startswith("SU") else season[:1], -1))


def view_by_number(name: str) -> dict[str, list[dict]]:
    """The view's programs by control number. A few numbers stand on two programs, and a few are not control numbers."""
    out = collections.defaultdict(list)
    for r in printed(name)["programs"]:
        if re.fullmatch(r"\d{4,5}", r["control_number"] or ""):
            out[r["control_number"].lstrip("0")].append(r)
    return dict(out)


def of_number(by_number: dict[str, list[dict]], cn: str, rec: dict) -> dict | None:
    """The view's program for a record's number: of two, the one with the record's title, then the one that starts last."""
    rows = by_number.get(cn.lstrip("0")) or []
    same = [p for p in rows if set_title(p["title"]) == set_title(rec.get("title"))]
    return max(same or rows, key=term_key) if rows else None


def view_award(p: dict) -> str:
    """The view's own words for a program's award, as one short kind."""
    for t in (p.get("award_type"), p.get("award")):
        kinds = set_kinds(t) if t else set()
        if len(kinds) == 1:
            kind = kinds.pop()
            return kind + "-T" if kind in ("AA", "AS") and re.search(r"for transfer\b", t, re.I) else kind
        if re.match(r"non-?credit", t or "", re.I):
            return "NONCREDIT"
    return ""


def of_title_and_award(name: str) -> dict[tuple, dict]:
    """The view's programs with no control number, by title and award, where only one answers to them."""
    by = collections.defaultdict(list)
    for p in printed(name)["programs"]:
        if not re.fullmatch(r"\d{4,5}", p["control_number"] or ""):
            by[(set_title(p["title"]), view_award(p))].append(p)
    return {k: v[0] for k, v in by.items() if len(v) == 1 and k[1]}


def same_text(t: str) -> str:
    """An outcome without what two printings of it set differently: case, spaces and punctuation."""
    return re.sub(r"[^a-z0-9]+", " ", t.lower()).strip()


def sets_of_others(cn: str, rec: dict, title: str, sets: list[dict]) -> list[str]:
    """The names of the sets that bring an outcome no set of the program's own name holds."""
    own = {same_text(t) for s in sets if set_is_the_programs(cn, rec, title, s["name"]) for t in s["outcomes"]}
    return [s["name"] for s in sets if any(same_text(t) not in own for t in s["outcomes"])]


def view_match(name: str, cn: str, rec: dict, p: dict, rule: str = "public_view_own_number") -> Match:
    """The match of a record to its program in the view: by its own control number, unless the rule says otherwise."""
    sets = program_sets(p)
    by_course = [s["name"] for s in sets if s["outcomes"] and SET_COURSE.match(s["name"] or "")]
    other = sets_of_others(cn, rec, p["title"], sets)
    if by_course and set(other) <= set(by_course):
        return ("public_view_by_course", name, view_row(p), "the outcomes stand under %s" % " and ".join(by_course))
    if other:
        return ("public_view_set_named_for_another", name, view_row(p), "a set it holds is named %s" % " and ".join(other))
    if cn in PAIRS.TWO_LISTS:
        return ("public_view_two_lists", name, view_row(p), PAIRS.TWO_LISTS[cn])
    return (rule, name, view_row(p), None)


def match_public_view(slug: str, recs: dict[str, dict]) -> tuple[dict, dict]:
    name = slug + "_public_view"
    by_number, by_words, by_title = view_by_number(name), of_title_and_award(name), {r["title"]: r for r in printed(name)["programs"]}
    got, skips = {}, {}
    for cn, rec in recs.items():
        reviewed = VIEW_REVIEWED.get(slug, {}).get(cn)
        if reviewed:
            rule, title, why = reviewed
            row = view_row(by_title[title])
            if rule == "public_view_name_of_the_set":
                row["outcomes"] = [squash(x) for x in row["lines"] if x]
            got[cn] = (rule, name, row, why)
            continue
        p, rule = of_number(by_number, cn, rec), "public_view_own_number"
        if not p:
            p, rule = by_words.get((set_title(rec.get("title")), award_kind(rec.get("award")))), "public_view_title_and_award"
        if not p:
            skips[cn] = VIEW_LACKS
        elif not view_row(p)["outcomes"]:
            skips[cn] = VIEW_EMPTY
        else:
            got[cn] = view_match(name, cn, rec, p, rule)
    return got, skips


# ── an eLumen catalog: the record's own page, by its address ─────────────────
# De Anza's page prints its control number, and ten records share a page with another award of the same title. The
# college's public view holds seven of them under their own numbers, and five of those seven sets differ from the page's
# (Energy Management 19532 prints two outcomes, the advanced certificate on the page three), so a shared page alone never
# says which set is whose. The other three, read one by one on 2026-12-27:
PAGE_REVIEWED = {
    "de_anza": {
        "45563": ("own_page_other_number", "the page prints 45564, which the state gives to the A.A. degree in UI/UX; this is the "
                                           "college's only A.A. degree in Illustration"),
        "36263": ("page_of_the_newer_version", "the page prints 46513, the same certificate approved again (same title, award and "
                                               "18 units); the college's public view no longer lists 36263"),
        "30911": ("page_of_the_newer_version", "the page prints 46684, Mathematics 2.0, the transfer degree on the newer state "
                                               "model; the college's public view no longer lists 30911"),
    },
    **PAIRS.PAGE,
}
PAGE_UNREAD, PAGE_EMPTY = "its catalog page was not read", "its catalog page prints no outcomes"
PAGE_SHARED = "it shares its catalog page with another award, and nothing says which outcomes are its own"
PAGE_BLANK = "its catalog page has the outcomes heading and no outcome under it"


def match_own_page(slug: str, recs: dict[str, dict]) -> tuple[dict, dict]:
    """By the address the record was read from. A page that prints another number, or that two records share, settles
    nothing alone: the college's public view does, by control number, or a pair read one by one. Where a page prints a set
    named for another program and the view gives the record's own number a set of its own, the record takes the view's."""
    by_address = {r["address"]: r for r in printed(slug)["programs"]}
    view = slug + "_public_view"
    by_number = view_by_number(view) if os.path.isfile(os.path.join(PRINTED, view + ".json")) else {}
    page_of = {cn: (rec.get("source_url") or "").split("#")[0] for cn, rec in recs.items()}
    on_page = collections.Counter(page_of.values())
    got, skips = {}, {}
    for cn, rec in recs.items():
        r = by_address.get(page_of[cn])
        if not r:
            skips[cn] = PAGE_UNREAD
            continue
        shared = bool(r["control_number"]) or on_page[page_of[cn]] > 1
        p = of_number(by_number, cn, rec) if shared else None
        if not r["outcomes"]:
            skips[cn] = PAGE_EMPTY
        elif r["control_number"] == cn:
            got[cn] = ("own_page_own_number", slug, r, None)
        elif p and view_row(p)["outcomes"]:
            got[cn] = view_match(view, cn, rec, p)
        elif cn in PAGE_REVIEWED.get(slug, {}):
            rule, why = PAGE_REVIEWED[slug][cn]
            got[cn] = (rule, slug, r, why)
        elif shared:
            skips[cn] = PAGE_SHARED
        else:
            sets = page_sets(r)
            by_course = [s["name"] for s in sets if s["outcomes"] and SET_COURSE.match(s["name"] or "")]
            other = [n or "no name" for n in sets_of_others(cn, rec, r["title"], sets)]
            p = of_number(by_number, cn, rec) if other else None
            seen = view_match(view, cn, rec, p) if p and view_row(p)["outcomes"] else None
            if by_course:
                got[cn] = ("own_page_by_course", slug, r, "the outcomes stand under %s" % ", ".join(by_course))
            elif seen and seen[0] == "public_view_own_number":
                got[cn] = seen
            elif other:
                got[cn] = ("own_page_set_named_for_another", slug, r, "a set it prints is named %s" % " and ".join(other))
            else:
                got[cn] = ("own_page", slug, r, None)
    return got, skips


# ── a page a runner read: by its address, then its own title and award ───────
# The round 4 colleges publish no eLumen view. Santa Ana's pages print the program's control number, which says whose set it
# is. The others print none, so the title and award a page prints say it. Where either differs from the record's, a session
# read the two (PAIRS.PAGE); where nobody has, the record waits. Foothill prints one set above a program's awards.
PAGE_KINDS = (("AS-T", r"\bA\.?\s?S\.?\s?-?\s?T\b|\bAssociates? (?:in|of) Science(?: Degree)?s? for Transfer"),
              ("AA-T", r"\bA\.?\s?A\.?\s?-?\s?T\b|\bAssociates? (?:in|of) Arts(?: Degree)?s? for Transfer"),
              ("AS", r"\bA\.?\s?S\b|\bAssociates? (?:in|of) Science"), ("AA", r"\bA\.?\s?A\b|\bAssociates? (?:in|of) Arts"),
              ("BS", r"\bBachelor of Science|\bB\.?\s?S\b"), ("NONCREDIT", r"\bnon[- ]?credit\b|\bCertificates? of (?:Completion|Competency)"),
              ("CERTIFICATE", r"\bCertificates? of Ach(?:ie|ei)vement|\bCoA\b"))
PAGE_DIFFERS = ("its catalog page prints another title or another award, or a second record has the same ones, and nobody has read "
                "the two side by side")


def page_kinds(award: str | None, title: str = "") -> list[str]:
    """The awards a page prints for its program, each as one short kind, or in the page's own words when it is none of
    the state's (Certificate of Specialization). A title that ends in for Transfer makes its degree a transfer degree."""
    kinds = [next((k for k, rx in PAGE_KINDS if re.search(rx, a, re.I)), squash(a).upper()) for a in (award or "").split("; ") if a]
    return [k + "-T" if k in ("AA", "AS") and re.search(r"\bfor transfer\W*$", title, re.I) else k for k in kinds]


def page_title(t: str | None) -> str:
    """A program's title as a key: a transfer degree's page may add the words for Transfer to it, and Merritt's page of a
    noncredit award the award's code (Research Skills - CP1)."""
    return re.sub(r" (?:for )?transfer$", "", set_title(re.sub(r"\bfor transfer\b|\s-\sCP\d$", " ", t or "", flags=re.I)))


def page_key(url: str | None) -> str:
    """A program's page without its anchor, and without its tab where the catalog gives each tab an address (Hartnell)."""
    return re.sub(r"(/programs/[^/]+)/[^/]+$", r"\1", (url or "").split("#")[0])


def less_others(slug: str, cn: str, r: dict, why: str | None) -> tuple[dict, str | None]:
    """A page's set without an outcome whose own words are for another award, or that the page prints cut short (PAIRS.ONLY,
    CUT_SHORT), and the reason that says so."""
    left = {t: "its own words are for " + whom for t in r["outcomes"] for words, whom, theirs in PAIRS.ONLY.get(slug, ())
            if words in t and cn not in theirs}
    left.update({t: "the page prints it cut short" for t in r["outcomes"] if t in PAIRS.CUT_SHORT.get(slug, ())})
    said = ["outcome %d is left out, because %s" % (r["outcomes"].index(t) + 1, why_not) for t, why_not in left.items()]
    return {**r, "outcomes": [t for t in r["outcomes"] if t not in left]}, "; ".join(([why] if why else []) + said) or None


def match_page_read(slug: str, recs: dict[str, dict]) -> tuple[dict, dict]:
    def names(url, title, kind):
        return page_key(url), page_title(title), kind
    on_page = collections.defaultdict(list)
    for r in printed(slug)["programs"]:
        on_page[page_key(r["address"])].append(r)
    twins = collections.Counter(names(r.get("source_url"), r.get("title"), award_kind(r.get("award"))) for r in recs.values())
    got, skips = {}, {}
    for cn, rec in recs.items():
        here, me = on_page.get(page_key(rec.get("source_url")), []), names(rec.get("source_url"), rec.get("title"), award_kind(rec.get("award")))
        named = [r for r in here if r["control_number"] == cn] or [
            r for r in here if not r["control_number"] and page_title(r["title"]) == me[1]
            and me[2] in page_kinds(r["award"], r["title"]) and twins[me] == 1]
        r, rule, why = (named or here or [None])[0] if len(named or here) < 2 else None, None, None
        if not here:
            skips[cn] = PAGE_UNREAD
        elif not any(x["outcomes"] for x in here):
            skips[cn] = PAGE_BLANK if any(x["lines"] for x in here) else PAGE_EMPTY
        elif cn in PAIRS.PAGE_LEFT.get(slug, {}):
            skips[cn] = PAIRS.PAGE_LEFT[slug][cn]
        elif cn in PAGE_REVIEWED.get(slug, {}):
            rule, why = PAGE_REVIEWED[slug][cn]
        elif r and len(page_kinds(r["award"])) > 1 and me[2] in page_kinds(r["award"]):
            rule = "own_page_set_of_the_program"
            why = "the page prints one set above its awards (%s), and this is one of them" % re.sub(r"\b[A-Z]{2} = ", "", r["award"])
        elif named and r:
            rule = "own_page_own_number" if r["control_number"] else "own_page"
        else:
            skips[cn] = PAGE_DIFFERS
        if rule:
            got[cn] = (rule, slug, *less_others(slug, cn, r, why))
    return got, skips


# ── San Francisco: the catalog's PDF, by edition, page, title and award ──────
SF = "city_of_san_francisco"
SF_AWARDS = {"AS": "AS Degree", "AA": "AA Degree", "AS-T": "AS-T Degree", "AA-T": "AA-T Degree",
             "CERTIFICATE": "Certificate of Achievement", "NONCREDIT": "Certificate of Competency"}
SF_NEAR = 5              # a program's list stands on the record's page or up to this many pages before it
SF_CUT = "its list runs on to a catalog page that was not read"
SF_NONE = "the catalog pages read print no outcomes under its title and award"


def match_catalog_pdf(slug: str, recs: dict[str, dict]) -> tuple[dict, dict]:
    """The record's address names an edition and a page; its list is the one of its own title and award just before that
    page. A few records are options of a program the catalog heads with one list, read one by one."""
    rows = collections.defaultdict(list)
    for r in printed(slug)["programs"]:
        rows[(r["edition"], set_title(r["title"]), r["award"])].append(r)
    got, skips = {}, {}
    for cn, rec in recs.items():
        m = re.search(r"catalog-([\d-]+)\.pdf#page=(\d+)", rec.get("source_url") or "")
        title, rule, why = PAIRS.CATALOG.get(slug, {}).get(cn) or (rec.get("title"), "own_page", None)
        near = [r for r in rows.get((m.group(1), set_title(title), SF_AWARDS.get(award_kind(rec.get("award")))), [])
                if 0 <= int(m.group(2)) - r["page"] <= SF_NEAR] if m else []
        if len(near) != 1:
            skips[cn] = PAIRS.CATALOG_LEFT.get(slug, {}).get(cn) or SF_NONE
        elif near[0].get("cut_after_page"):
            skips[cn] = SF_CUT
        else:
            got[cn] = (rule, slug, near[0], why)
    return got, skips


# ── a list the college sets for a department ─────────────────────────────────
# San Diego College of Continuing Education prints ten lists, one a department, and none for a program. Its catalog lists
# each certificate program under an area, and its page 4 says which areas make up a department. An outcome whose own words
# name a kind of program, or a course, is only for the programs that have it.
SD = "san_diego_of_continuing_education"
SD_ONLY = (
    ("a food/nutrition course or program", "food and nutrition programs", lambda area, codes: area == "Hospitality & Culinary Arts"),
    ("a fashion production course or program", "fashion programs", lambda area, codes: area == "Clothing & Textiles"),
    ("the CNA course", "programs with the nursing assistant course, HLTH 605", lambda area, codes: "HLTH 605" in codes),
)
# The state's title beside the catalog's line, read one by one.
SD_LISTED = {"24148": "Certified Network Associate (CCNA)", "40474": "High School Equivalency Preparation Level 1",
             "40475": "High School Equivalency Preparation Level 2"}
# The healthcare page covers "entry level healthcare careers" and names five programs. These four are not among them.
SD_NOT_NAMED = ("38005", "42360", "46213", "46214")
SD_NOT_LISTED = "the catalog's lists of certificate programs do not name it, so its department is not known"


def list_key(t: str) -> str:
    """A program's words, with ESL spelled out and no last word Program: the state and the catalog's lists vary those,
    and a hyphen (Full Stack, Full-Stack)."""
    t = re.sub(r"\bESL\b", "English as a Second Language", t or "").lower().replace("&", " and ")
    return re.sub(r" program$", "", re.sub(r"[^a-z0-9]+", " ", t).strip())


def area_of(title: str, areas: list[dict]) -> dict | None:
    """The one area whose printed list names the program: a line of it, or the two lines a break made of one."""
    want = list_key(title)
    hits = [a for a in areas if any(list_key(" ".join(a["lines"][i:i + n])) == want for n in (1, 2) for i in range(len(a["lines"])))]
    return hits[0] if len(hits) == 1 else None


def match_department(slug: str, recs: dict[str, dict]) -> tuple[dict, dict]:
    doc = printed(slug)
    by_department = {r["key"]: r for r in P.rows_of(doc)}
    got, skips = {}, {}
    for cn, rec in recs.items():
        area = area_of(SD_LISTED.get(cn) or rec["title"], doc["catalog"]["areas"])
        if not area:
            skips[cn] = SD_NOT_LISTED
            continue
        codes = {c.get("code") for b in rec["record"].get("blocks") or [] for c in b.get("courses") or []}
        r, left = by_department[area["department"]], []
        for text in r["outcomes"]:
            left += [(text, whom) for words, whom, has in SD_ONLY if words in text and not has(area["area"], codes)]
        why = "the catalog lists it under %s, in the department %s" % (area["area"], r["title"])
        for text, whom in left:
            why += "; outcome %d is left out, because its own words are for %s" % (r["outcomes"].index(text) + 1, whom)
        if cn in SD_NOT_NAMED:
            why += "; the department's page names five programs, and this is not one of them"
        out = {t for t, _w in left}
        got[cn] = ("department_set_program_not_named" if cn in SD_NOT_NAMED else "department_set", slug,
                   {**r, "outcomes": [t for t in r["outcomes"] if t not in out]}, why)
    return got, skips


# ── a list for a department, at five colleges that print none for a program ──
# Round 5. The college says which department a program is in: the department's page lists it, or the record's own page
# stands under that page, or the catalog puts the program under the department (El Camino, whose lists are one PDF). Where
# the college's list of programs does not name a record, a session read the two (PAIRS.LISTED_AS, NOT_LISTED, DEPARTMENT);
# where nobody has, the record waits. Victor Valley says on every page that its list is for all the department's awards.
BY_DEPARTMENT = ("sierra", "mt_san_jacinto", "victor_valley", "el_camino", "ca_ada")
DEPARTMENT_EMPTY = "its department's page prints no outcomes"
DEPARTMENT_UNKNOWN = "no page of the college that was read puts it under a department"
DEPARTMENT_UNREAD = "its department's list of programs does not name it, and nobody has read the two side by side"
DEPARTMENT_NO_LIST = "the college's lists of outcomes have none for %s, the department the catalog puts it under"


def program_key(url: str | None) -> str:
    """A program's address without its anchor, a doubled slash, or what a catalog adds to its number (&print)."""
    u = re.sub(r"(?<!:)//+", "/", (url or "").split("#")[0]).rstrip("/")
    number = re.search(r"\bpoid=\d+", u)
    return number.group() if number else u


def list_kinds(award: str | None) -> set[str]:
    """The awards of a line of a department's list, as short kinds: A.S.; AS Degree; AA/AS; CA; Certificate of Completion."""
    a = re.sub(r" degree$", "", (award or "").replace(".", "").replace(" (Transfer)", "-T"), flags=re.I)
    if re.search(r"Noncredit|Completion|Competency", a):
        return {"NONCREDIT"}
    return {"AA", "AS"} if a == "AA/AS" else {a} if re.fullmatch(r"A[AS](?:-T)?|BS", a) else {"CERTIFICATE"}


def departments_of(slug: str) -> list[dict]:
    """The college's printed lists, each with the programs the college puts under it. El Camino's catalog says those by the
    department's name (PAIRS.LIST_OF where its list has another name); a department with no list is a row with none."""
    doc = printed(slug)
    rows = {r["key"]: {**r, "programs": list(r.get("programs") or [])} for r in P.rows_of(doc)}
    for d in (doc.get("catalog") or {}).get("departments") or []:
        name = d["department"]
        key = PAIRS.LIST_OF.get(slug, {}).get(name, name)
        r = rows.setdefault(key, {"key": key, "department": name, "address": None, "outcomes": [], "programs": []})
        r["programs"] += [{**p, "under": name} for p in d["programs"]]
    return list(rows.values())


def listed_in(r: dict, title: str, kind: str) -> dict | None:
    """The line of a department's list of programs with a title and an award. A list may print the department's name before
    the title, or leave it out."""
    me, d = page_title(title), page_title(r["department"])
    return next((p for p in r["programs"] if kind in list_kinds(p["award"])
                 and (page_title(p["title"]) in (me, d + " " + me) or d + " " + page_title(p["title"]) == me)), None)


def match_by_department(slug: str, recs: dict[str, dict]) -> tuple[dict, dict]:
    rows = departments_of(slug)
    by_key, of_program, pages = {r["key"]: r for r in rows}, {}, collections.defaultdict(list)
    for r in rows:
        of_program.update({program_key(p["address"]): (r, p) for p in r["programs"] if p.get("address")})
        if slug not in PAIRS.LIST_OF:
            pages[program_key(r["address"])].append(r)
    got, skips = {}, {}
    for cn, rec in recs.items():
        at, kind = program_key(rec.get("source_url")), award_kind(rec.get("award"))
        title = PAIRS.LISTED_AS.get(slug, {}).get(cn) or rec.get("title")
        above = max((u for u in pages if (at + "/").startswith(u + "/")), key=len, default=None)
        r, p, rule, why = None, None, None, None
        if cn in PAIRS.DEPARTMENT_LEFT.get(slug, {}):
            skips[cn] = PAIRS.DEPARTMENT_LEFT[slug][cn][1]
            continue
        if cn in PAIRS.DEPARTMENT.get(slug, {}):
            key, rule, why = PAIRS.DEPARTMENT[slug][cn]
            r = by_key[key]
        elif at in of_program:
            r, p = of_program[at]
        elif above:
            r = pages[above][0] if len(pages[above]) == 1 else None
            p = listed_in(r, title, kind) if r else None
        else:
            hits = [(x, y) for x in rows for y in [listed_in(x, title, kind)] if y]
            r, p = hits[0] if len(hits) == 1 else (None, None)
        if not r:
            skips[cn] = DEPARTMENT_UNREAD if above else DEPARTMENT_UNKNOWN
        elif not r["outcomes"]:
            skips[cn] = DEPARTMENT_NO_LIST % p["under"] if p and p.get("under") else DEPARTMENT_EMPTY
        elif not (p or why or cn in PAIRS.NOT_LISTED.get(slug, {})) and r["programs"]:
            skips[cn] = DEPARTMENT_UNREAD
        else:
            if not why:
                why = ("the catalog puts it under %s" % p["under"] if p and p.get("under") else
                       "the college puts it in the department %s" % r["department"] if p or r["programs"] else
                       "its page stands under the department's, %s, which lists no programs" % r["department"])
                why += ", as %s" % p["title"] if p and page_title(p["title"]) != page_title(rec.get("title")) else ""
                if p and p.get("under") and page_title(p["under"]) != page_title(r["department"]) and cn not in PAIRS.NOT_LISTED.get(slug, {}):
                    why += ", and the college's list for it is headed %s" % r["department"]
            if cn in PAIRS.NOT_LISTED.get(slug, {}):
                rule, why = "department_set_program_not_named", "%s; %s" % (why, PAIRS.NOT_LISTED[slug][cn])
            elif not rule and r.get("covers"):
                rule, why = "department_set_for_all_awards", why + "; the list says it is for the department's degrees and certificates"
            got[cn] = (rule or "department_set", slug, *less_others(slug, cn, r, why))
    return got, skips


# ── a list read line by line: the college's file says which record it is for ──
# The catalogs of rounds 6 and 7 print their lists in layouts of their own, and many of the records name a page their list does not
# stand on. A session read each list beside its record (kb/program_outcomes_places/<slug>.json). What the page prints still decides:
# the record's control number, or its own title and award where the college has no second record of both. Only where neither
# says it does the file give a rule and its reason, or where one list stands above several of a program's options or awards.
# A list the page prints for another record, by its number or by its title and award, is that record's alone: a record read from
# the page of its newer version (Communication Studies, and 2.0) takes nothing from it, and the build stops where a file says so.
# Round 7 reads for the active programs whose record holds a course list. outside, in the college's file, names its other records with
# no outcomes and says why each is not one of them: the receipt counts them, and they take no row in rechecks.
ABSENT = "the catalog does not print this program"
# The rules a file may give a program whose own title and award stand beside the list: they say what the list is, not whose.
PRINTED_ANOTHER_WAY = ("own_page_set_of_the_program", "own_page_by_course", "own_page_names_the_colleges_set", "program_page",
                       "program_page_of_several_awards")
OUTSIDE = "outside the round: "


def match_place(slug: str, recs: dict[str, dict]) -> tuple[dict, dict]:
    def names(rec):
        return page_title(rec.get("title")), award_kind(rec.get("award"))
    doc, rows = P.places(slug), {r["key"]: r for r in printed(slug)["programs"]}
    twins, got = collections.Counter(names(r) for r in recs.values()), {}
    for place in doc["lists"]:
        for p in place["programs"]:
            cn, r = p["record"], rows[P.place_key(place, p)]
            number, own, page = r["control_number"], names(recs[cn]), {(page_title(r["title"]), k) for k in page_kinds(r["award"], r["title"])}
            sure = None if p.get("rule") in PRINTED_ANOTHER_WAY else "own_page_own_number" if number == cn else "own_page" if (
                not number and own in page and twins[own] == 1) else None
            if bool(sure) == bool(p.get("rule")) or cn in got or cn in doc["without"]:
                raise SystemExit("%s %s: the page says %s, the college's file %s" % (slug, cn, sure or "neither its number nor its title and award",
                                                                                   p.get("rule") or "no rule"))
            whose = [n for n, x in recs.items() if n != cn and names(x) in page and (n == number or not number and own not in page)]
            if whose and p.get("rule") != "own_page_set_of_the_program":
                raise SystemExit("%s %s: the page prints this list for %s, which has a record of its own" % (slug, cn, whose[0]))
            got[cn] = (sure or p["rule"], slug, r, p.get("why"))
    outside = {cn: OUTSIDE + why for cn, why in (doc.get("outside") or {}).items()}
    return got, {cn: doc["without"].get(cn) or outside.get(cn) or PAGE_UNREAD for cn in recs if cn not in got}


# ── the colleges, and the round that loads each ──────────────────────────────
READ_BY_PAGE = ("reedley", "merritt", "santa_ana", "cuesta", "irvine_valley", "feather_river", "hartnell", "foothill")
COLLEGES = {
    "de_anza": {"college": "De Anza College", "match": lambda recs: match_own_page("de_anza", recs)},
    "rio_hondo": {"college": "Rio Hondo College", "match": match_rio_hondo},
    "santiago_canyon": {"college": "Santiago Canyon College", "match": lambda recs: match_public_view("santiago_canyon", recs)},
    SD: {"college": "San Diego College of Continuing Education", "match": lambda recs: match_department(SD, recs)},
    "antelope_valley": {"college": "Antelope Valley College", "match": lambda recs: match_own_page("antelope_valley", recs)},
    "contra_costa": {"college": "Contra Costa College", "match": lambda recs: match_own_page("contra_costa", recs)},
    "merced": {"college": "Merced College", "match": lambda recs: match_public_view("merced", recs)},
    "glendale_community": {"college": "Glendale Community College", "match": lambda recs: match_public_view("glendale_community", recs)},
    SF: {"college": "City College of San Francisco", "match": lambda recs: match_catalog_pdf(SF, recs)},
    **{s: {"college": P.COLLEGES[s], "match": lambda recs, s=s: match_page_read(s, recs)} for s in READ_BY_PAGE},
    **{s: {"college": P.COLLEGES[s], "match": lambda recs, s=s: match_by_department(s, recs)} for s in BY_DEPARTMENT},
    **{s: {"college": P.COLLEGES[s], "match": lambda recs, s=s: match_place(s, recs)} for s in P.BY_PLACE},
}
# One migration a round, because kb/migrations/.apply names one file. Each college keeps its own batch key and its own
# undo statement.
ROUNDS = {1: ("de_anza", "rio_hondo", "santiago_canyon"), 2: (SD,), 
          3: ("antelope_valley", "contra_costa", "merced", "glendale_community", SF),
          4: READ_BY_PAGE, 5: BY_DEPARTMENT, 6: P.ROUND_6, 7: P.ROUND_7}
# What a read-only SELECT said just before a round was handed over: the college's live rows with no outcome are the same
# records as the committed ones (their control numbers, compared by md5), so every row of the batch is among them. Where
# the two differ (PAIRS.LIVE_LACKS, PAIRS.LIVE_ONLY), the entry names the rows, and the md5 is of the committed records
# with those rows taken out or put in.
LIVE_CHECK = {
    slug: {"read_at": "2026-12-%sZ" % at, "rows_with_no_outcome": n,
           "same_records_as_committed": not (slug in PAIRS.LIVE_LACKS or slug in PAIRS.LIVE_ONLY),
           **({"committed_with_no_live_row": sorted(PAIRS.LIVE_LACKS[slug])} if slug in PAIRS.LIVE_LACKS else {}),
           **({"live_with_no_committed_record": sorted(PAIRS.LIVE_ONLY[slug])} if slug in PAIRS.LIVE_ONLY else {}),
           "trial": "the statement's own expression as a SELECT on %s rows of the round: the list it leaves is the printed "
                    "set, nothing else in the record or in checks changes, and the undo gives back the row as it was" % rows}
    for slug, n, at, rows in (("de_anza", 225, "27T19:59", "four"), ("rio_hondo", 295, "27T19:59", "four"),
                              ("santiago_canyon", 253, "27T19:59", "four"), (SD, 100, "27T20:13", "four"),
                              ("antelope_valley", 65, "27T22:02", "five"), ("contra_costa", 57, "27T22:02", "five"),
                              ("merced", 174, "27T22:02", "five"), ("glendale_community", 191, "27T22:02", "five"), (SF, 48, "27T22:02", "five"),
                              ("reedley", 192, "28T00:01", "eight"), ("merritt", 70, "28T00:01", "eight"), ("santa_ana", 69, "28T00:01", "eight"),
                              ("cuesta", 54, "28T00:01", "eight"), ("irvine_valley", 49, "28T00:01", "eight"),
                              ("feather_river", 44, "28T00:01", "eight"), ("hartnell", 92, "28T00:01", "eight"), ("foothill", 43, "28T00:01", "eight"))}
# Round 5 was checked by its control numbers alone; the statement's own expression was not tried on its rows.
LIVE_CHECK.update({slug: {"read_at": "2026-12-28T14:39Z", "rows_with_no_outcome": n, "same_records_as_committed": True}
                   for slug, n in (("sierra", 73), ("mt_san_jacinto", 114), ("victor_valley", 185), ("el_camino", 162), ("ca_ada", 51))})
LIVE_CHECK.update({
    slug: {"read_at": read_at, "rows_with_no_outcome": n, "same_records_as_committed": slug not in PAIRS.LIVE_LACKS and slug not in PAIRS.LIVE_OLDER,
           **({"committed_with_no_live_row": sorted(PAIRS.LIVE_LACKS[slug])} if slug in PAIRS.LIVE_LACKS else {}),
           **({"live_rows_older_than_the_committed_record": sorted(PAIRS.LIVE_OLDER[slug])} if slug in PAIRS.LIVE_OLDER else {})}
    for slugs, read_at, rows in (
        (P.ROUND_6, "2026-12-30T11:02Z", (24, 29, 27, 19, 15, 25, 11, 9, 8, 8, 4, 5, 8, 3, 2, 16)),
        (P.ROUND_7, "2026-12-31T03:07Z", (126, 25, 31, 22, 18, 15, 30, 9, 11, 9, 8, 6, 7, 8, 6, 7,
                                          11, 7, 10, 4, 5, 4, 5, 3, 2, 2, 3, 3, 15, 3, 10, 2, 2, 4, 2, 6, 2, 3, 4, 1, 2, 3, 4, 2, 1, 1, 5, 1)))
    for slug, n in zip(slugs, rows, strict=True)})
# After the load: the read-back's own answer for a college (rows, with_outcomes, outcomes), with read_at and apply_run.
LIVE_RESULT: dict[str, dict] = {
    slug: {"rows": rows, "with_outcomes": rows, "outcomes": outcomes, "read_at": "2026-12-28T00:29Z", "apply_run": run}
    for slug, rows, outcomes, run in (("de_anza", 225, 759, 52180591435), ("rio_hondo", 212, 932, 52180591435),
                                      ("santiago_canyon", 251, 438, 52180591435), (SD, 100, 322, 52182297309))}
LIVE_RESULT.update({
    slug: {"rows": rows, "with_outcomes": rows, "outcomes": outcomes, "read_at": "2026-12-28T09:47Z", "apply_run": run}
    for run, college in ((52262539339, (("antelope_valley", 65, 266), ("contra_costa", 56, 189), ("merced", 162, 639),
                                        ("glendale_community", 186, 609), (SF, 46, 209))),
                         (52268032797, (("reedley", 184, 906), ("merritt", 70, 262), ("santa_ana", 69, 205), ("cuesta", 54, 250),
                                        ("irvine_valley", 31, 116), ("feather_river", 42, 187), ("hartnell", 92, 378), ("foothill", 43, 155))))
    for slug, rows, outcomes in college})
LIVE_RESULT.update({
    slug: {"rows": rows, "with_outcomes": rows, "outcomes": outcomes, "read_at": "2026-12-28T19:28Z", "apply_run": 52368276549}
    for slug, rows, outcomes in (("sierra", 70, 347), ("mt_san_jacinto", 113, 594), ("victor_valley", 184, 1225), ("el_camino", 148, 377),
                                 ("ca_ada", 34, 123))})
LIVE_RESULT.update({
    slug: {"rows": rows, "with_outcomes": rows, "outcomes": outcomes, "read_at": "2026-12-30T17:03Z", "apply_run": 52797462754}
    for slug, rows, outcomes in (("los_angeles_trade_technical", 18, 53), ("san_diego_city", 15, 64), ("shasta", 22, 143),
                                 ("los_angeles_pierce", 19, 88), ("college_of_san_mateo", 15, 55), ("cosumnes_river", 9, 65),
                                 ("santa_rosa_junior", 7, 52), ("ohlone", 7, 23), ("miracosta", 6, 6), ("sacramento_city", 4, 70),
                                 ("allan_hancock", 3, 12), ("copper_mountain", 3, 12), ("imperial_valley", 4, 6),
                                 ("san_diego_miramar", 2, 10), ("norco", 2, 7), ("mendocino", 15, 75))})
LIVE_RESULT.update({
    slug: {"rows": rows, "with_outcomes": rows, "outcomes": outcomes, "read_at": "2026-12-31T06:12Z", "apply_run": 52913641405}
    for slug, rows, outcomes in (("american_river", 9, 70), ("barstow_community", 1, 3), ("berkeley_city", 20, 62), ("cerritos", 1, 6), ("chabot", 5,
                                 15), ("chaffey", 2, 6), ("college_of_the_canyons", 4, 4), ("college_of_the_desert", 10, 29),
                                 ("college_of_the_siskiyous", 2, 15), ("compton", 12, 83), ("folsom_lake", 5, 19), ("lassen", 5, 24), ("lemoore", 3,
                                 11), ("long_beach_city", 1, 5), ("los_angeles_city", 2, 7), ("los_angeles_southwest", 1, 3), ("modesto_junior", 1, 4),
                                 ("mt_san_antonio", 3, 9), ("orange_coast", 3, 3), ("palomar", 1, 2), ("pasadena_city", 5, 20), ("porterville", 8, 31),
                                 ("san_diego_mesa", 7, 30), ("skyline", 10, 26), ("taft", 3, 5), ("west_los_angeles", 1, 9), ("west_valley", 1, 11),
                                 ("yuba", 2, 8))})


def paths(rnd: int) -> dict[str, str]:
    base = os.path.join(HERE, "migrations", "%s_s880_plo_round_%d" % (DASHED, rnd))
    return {"migration": base + ".sql", "rollback": base + "_rollback.sql"}


def receipt_path(slug: str) -> str:
    return os.path.join(HERE, "receipts", "program_requirement_records_%s_plo_s880.json" % slug)


def plan(slug: str) -> tuple[list[dict], list[dict]]:
    """(one entry a record to load, one a record left out)."""
    recs = records(slug)
    not_live = PAIRS.LIVE_LACKS.get(slug, set())
    got, reasons = COLLEGES[slug]["match"](recs)
    load, skips = [], []
    for cn, rec in sorted(recs.items()):
        who = {"control_number": cn, "title": rec.get("title"), "award": rec.get("award")}
        if held(rec):
            skips.append({**who, "holds": len(held(rec)), "why": HOLDS})
            continue
        if cn in not_live or cn not in got:
            skips.append({**who, "holds": 0, "why": NOT_LIVE if cn in not_live else reasons[cn]})
            continue
        rule, source, r, why = got[cn]
        flag, confidence, application, _words = RULES[rule]
        added, once = [], {}
        for text in r["outcomes"]:
            once.setdefault(same_text(text), text)     # a page that prints one outcome twice files it once
        for text in once.values():
            at = proof(text, r["lines"])
            if not at:
                raise SystemExit("%s %s: an outcome is not on its printed lines: %s" % (slug, cn, text[:120]))
            added.append({"seq": len(added) + 1, "text": text, "lines": at})
        if not added:
            raise SystemExit("%s %s: no outcome in %s" % (slug, cn, r["key"]))
        load.append({"cn": cn, "title": rec.get("title"), "award": rec.get("award"), "rule": rule, "flag": flag,
                     "confidence": confidence, "application": application, "why": why, "file": source, "printed": r,
                     "added": added})
    return load, skips


def handover_block(slug: str, p: dict) -> dict:
    r, doc = p["printed"], "kb/program_outcomes_printed/%s.json" % p["file"]
    return {"session": SESSION, "batch": batch_of(slug), "flag": p["flag"], "confidence": p["confidence"],
            "application": p["application"], "action": "add_outcomes_to_existing_record", "rule": p["rule"],
            **({"why": p["why"]} if p["why"] else {}),
            "source": {"address": r["address"], "heading": r["heading"], "printed_title": r["title"],
                       "printed_award": r["award"], "printed_control_number": r["control_number"],
                       **({"printed_sets": r["sets"]} if r.get("sets") else {}), "filed_in": doc, "key": r["key"]},
            "before": {"outcomes": []}, "added": p["added"]}


def build_records(slug: str, load: list[dict]) -> dict[str, dict]:
    recs, out = records(slug), {}
    for p in load:
        rec = copy.deepcopy(recs[p["cn"]])
        rec["record"]["program"]["outcomes"] = [a["text"] for a in p["added"]]
        rec["plo_handover"] = handover_block(slug, p)
        out[p["cn"]] = rec
    return out


# ── the SQL ──────────────────────────────────────────────────────────────────
def _q(v) -> str:
    return "null" if v is None else "'" + str(v).replace("'", "''") + "'"


def _qj(v) -> str:
    return _q(json.dumps(v, ensure_ascii=False, sort_keys=True, separators=(",", ":"))) + "::jsonb"


def checks_block(h: dict) -> dict:
    return {k: h.get(k) for k in ("batch", "flag", "confidence", "application")}


HELD_SQL = "coalesce(r.record->'program'->'outcomes', '[]'::jsonb)"


def live_select(slugs) -> str:
    return ("select college, count(*) as rows, count(*) filter (where jsonb_array_length(record->'program'->'outcomes') > 0) "
            "as with_outcomes, sum(jsonb_array_length(record->'program'->'outcomes')) as outcomes from "
            "public.program_requirement_records where checks->'plo_handover'->>'batch' in (%s) group by college order by "
            "college;" % ", ".join(_q(batch_of(s)) for s in slugs))


def migration_sql(rnd: int, built: dict) -> str:
    """One statement for the round. built: slug -> (load, skips, records)."""
    n = sum(len(b[2]) for b in built.values())
    said, vals = [], []
    took = [s for s in built if built[s][2]]
    for slug, (load, _skips, recs) in ((s, built[s]) for s in took):
        college = COLLEGES[slug]["college"]
        said.append("--   %s, batch %s: %d outcomes on %d records that hold none; receipt %s"
                    % (college, batch_of(slug), sum(len(p["added"]) for p in load), len(load), os.path.relpath(receipt_path(slug), ROOT)))
        rules = collections.Counter(p["rule"] for p in load)
        # From round 5 in the order of RULES, where "the same" follows the rule it means.
        for rule, k in rules.most_common() if rnd < 5 else [(r, rules[r]) for r in RULES if r in rules]:
            said.append("--     %d: %s (%s, %d)" % (k, RULES[rule][3], RULES[rule][0], RULES[rule][1]))
        vals += ["  (%s, %s, %s, %s)" % (_q(college), _q(cn), _qj([a["text"] for a in recs[cn]["plo_handover"]["added"]]),
                                         _qj(checks_block(recs[cn]["plo_handover"]))) for cn in sorted(recs)]
    if len(took) < len(built):
        said.append("--   No record of these %d colleges takes a list, and the receipt of each says why: %s"
                    % (len(built) - len(took), ", ".join(COLLEGES[s]["college"] for s in built if s not in took)))
    said, vals = "\n".join(said), ",\n".join(vals)
    names = ", ".join(COLLEGES[s]["college"] for s in took)
    who = "%d colleges print" % len(took) if len(took) > 1 else "the college prints"
    return f"""-- declared-rows: public.program_requirement_records {n}
-- The learning outcomes {who}, added to {n} program records that hold none (S880, the missing pieces
-- run, step 3; Sam, 2026-12-26). Built by kb/_program_outcomes_add.py --round {rnd}; --check fails when this file no longer
-- matches. {names}.
-- ADD-ONLY. Each row keeps everything it holds; its empty outcome list takes the printed set. The guard: every one of the
-- {n} rows still holds no outcome, or the statement raises and writes nothing, so a second run adds nothing twice.
{said}
-- Every row takes checks.plo_handover: its college's batch, its flag, its 0-100 confidence. A batch finds or removes one
-- college. Privacy (Rule 10 a3): what the colleges publish about their programs; no student or staff detail.
-- ROLLBACK: {os.path.relpath(paths(rnd)["rollback"], ROOT)}
with v(college, control_number, added, handover) as (values
{vals}),
g as (select count(*) as n from v join public.program_requirement_records r
        on r.college = v.college and r.control_number = v.control_number
       where {HELD_SQL} = '[]'::jsonb),
u as (
update public.program_requirement_records r
   set record = jsonb_set(r.record, '{{program,outcomes}}', {HELD_SQL} || v.added),
       checks = r.checks || jsonb_build_object('plo_handover', v.handover)
  from v, g
 where g.n = {n} and r.college = v.college and r.control_number = v.control_number
   and {HELD_SQL} = '[]'::jsonb
returning r.college, r.control_number)
select case when (select count(*) from u) = {n}
            then (select json_object_agg(college, k) from (select college, count(*) as k from u group by college) t)
            else ('s880 guard: ' || (select n from g) || ' of {n} rows hold no outcome, '
                  || (select count(*) from u) || ' appended')::int::text::json end as returned;

-- Read back: expect {"; ".join("%s %d rows, %d with outcomes, %d outcomes" % (COLLEGES[s]["college"], len(b[0]), len(b[0]), sum(len(p["added"]) for p in b[0])) for s, b in built.items())}.
--   {live_select(built)}
"""


def rollback_sql(rnd: int, built: dict) -> str:
    n = sum(len(b[2]) for b in built.values())
    out = [f"""-- declared-rows: public.program_requirement_records {n}
-- Rollback for {os.path.relpath(paths(rnd)["migration"], ROOT)} (S880), NOT applied. One statement a college,
-- each found by its batch in checks->'plo_handover'->>'batch': the rows get their empty outcome lists again and lose the
-- key, only while their outcomes are still the ones the load left. A statement restores all its rows or raises. To take
-- back one college alone, keep its statement and set the first line to its number of rows."""]
    for slug, (_load, _skips, recs) in built.items():
        if not recs:                # a college that takes nothing has nothing to give back
            continue
        k, college, batch = len(recs), COLLEGES[slug]["college"], batch_of(slug)
        vals = ",\n".join("  (%s, %s)" % (_q(cn), _qj(recs[cn]["record"]["program"]["outcomes"])) for cn in sorted(recs))
        out.append(f"""
-- {college}: {k} rows.
with v(control_number, after) as (values
{vals}),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{{program,outcomes}}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = {_q(college)} and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = {_q(batch)} and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = {k}
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of {k} restored')::int::text::json end as returned;""")
    return "\n".join(out) + "\n"


# ── the receipt ──────────────────────────────────────────────────────────────
def receipt(slug: str, rnd: int, load: list[dict], skips: list[dict]) -> dict:
    p = paths(rnd)
    rows = [{"control_number": x["cn"], "title": x["title"], "award": x["award"], "rule": x["rule"], "flag": x["flag"],
             "confidence": x["confidence"], **({"why": x["why"]} if x["why"] else {}),
             **({"record_file": None} if x["cn"] in PAIRS.LIVE_ONLY.get(slug, {}) or x["cn"] in PAIRS.LIVE_OLDER.get(slug, ()) else {}),
             "printed": x["printed"]["key"],
             "address": x["printed"]["address"], "outcomes_before": [], "added": x["added"]} for x in load]
    by_rule = collections.OrderedDict()
    for r in RULES:
        mine = [x for x in load if x["rule"] == r]
        if mine:
            by_rule[r] = {"programs": len(mine), "outcomes": sum(len(x["added"]) for x in mine), "flag": RULES[r][0],
                          "confidence": RULES[r][1], "rule": RULES[r][3]}
    added = sum(len(x["added"]) for x in load)
    left = [s for s in skips if not s["holds"]]
    return {"session": SESSION, "college": COLLEGES[slug]["college"], "table": "public.program_requirement_records",
            "status": "applied" if slug in LIVE_RESULT else "handed over, not applied" if load else "nothing to add", "round": rnd, "migration": os.path.relpath(p["migration"], ROOT),
            "rollback": os.path.relpath(p["rollback"], ROOT), "batch": batch_of(slug),
            "cohort_filter": "checks->'plo_handover'->>'batch' = '%s'" % batch_of(slug),
            "printed_sets": sorted({"kb/program_outcomes_printed/%s.json" % x["file"] for x in load}),
            "counts": {"records": len(load) + len(skips), "programs_filled": len(load), "outcomes_added": added,
                       "by_rule": by_rule, "kept_as_they_are": len(skips) - len(left), "left_with_none": len(left),
                       "left_with_none_by_reason": dict(collections.Counter(s["why"] for s in left).most_common())},
            "skipped": skips, "rows": rows,
            "undo": "Apply %s through kb/migrations/.apply: its %s statement empties the %d rows' outcome lists again, each found "
                    "by checks->'plo_handover'->>'batch' = '%s'." % (os.path.relpath(p["rollback"], ROOT), COLLEGES[slug]["college"],
                                                                     len(load), batch_of(slug))
                    if load else "Nothing to undo: the batch %s holds no row." % batch_of(slug),
            "live_check_before": LIVE_CHECK.get(slug), "live_select": live_select([slug]),
            "live_select_expected": {"rows": len(load), "with_outcomes": len(load), "outcomes": added},
            "live_select_result": LIVE_RESULT.get(slug)}


def dump(obj) -> str:
    return json.dumps(obj, ensure_ascii=False, indent=1) + "\n"


# ── a record as it stood before its round ────────────────────────────────────
@functools.lru_cache(maxsize=None)
def receipt_blocks(slug: str) -> dict[str, dict]:
    """The block the college's committed receipt puts on each record it filled, by control number. The receipt's row says
    the outcomes, the rule with its flag and confidence, and the printed list with its address; the printed file it names
    says the list's heading and title. A row whose list does not stand there under its key has no entry."""
    if not os.path.exists(receipt_path(slug)):
        return {}
    doc, lists = _json(receipt_path(slug)), {}
    for name in (os.path.splitext(os.path.basename(f))[0] for f in doc["printed_sets"]):
        for r in P.rows_of(printed(name)):
            lists.setdefault(r["key"], (name, view_row(r) if name.endswith("_public_view") else r))
    return {row["control_number"]: {
        **handover_block(slug, {**row, "why": row.get("why"), "application": RULES[row["rule"]][2], "file": lists[row["printed"]][0],
                                "printed": {**lists[row["printed"]][1], "address": row["address"]}}),
        "session": doc["session"], "batch": doc["batch"], "before": {"outcomes": row["outcomes_before"]}}
        for row in doc["rows"] if row["printed"] in lists}


def before_round(slug: str, rec: dict) -> dict:
    """A record as it stood before its round, for a test or a script that pins it to an older receipt. rec is a record
    file, or a row as the college load posts it, whose checks carry four fields of the block. What comes off is what the
    round's own committed receipt says it added: the outcomes, their source and their flag. A record that says anything
    else about its outcomes comes back whole, and a change anywhere else stays on it, so the older pin fails on both. A list
    completed since (--partial) comes off first, the same way, by that mode's receipt."""
    rec = before_completion(slug, rec)
    h, out = receipt_blocks(slug).get(str(rec.get("control_number"))), copy.deepcopy(rec)
    at = out if "plo_handover" in out else out.get("checks") or {}
    said = at.pop("plo_handover", None)
    if h is None or said != (h if at is out else checks_block(h)) or held(rec) != h["before"]["outcomes"] + [
            a["text"] for a in h["added"]]:
        return rec
    out["record"]["program"]["outcomes"] = list(h["before"]["outcomes"])
    return out


# ── the records still empty, for the next catalog year ───────────────────────
LEADS = os.path.join(HERE, "program_outcomes_leads.json")
NEXT_CATALOG = "2027-28"
# The day a college's pages were read, where it is not the first day.
LOOKED = {**dict.fromkeys(BY_DEPARTMENT, "2026-12-28"), **dict.fromkeys(P.ROUND_6, "2026-12-30"), **dict.fromkeys(P.ROUND_7, "2026-12-31")}
# The batches filed by hand whose records without outcomes get a row (COBIx's notes on #5722 and #5730): every batch of the
# missing-records rounds that the filer lists, so a new round needs no edit here. by_hand() reads the records read again
# (READ_AGAIN.BATCHES, manifests of the same shape) with them. The catalog each record was read from prints none for it. Such
# a record says nothing of the college's other pages, so its reason has a name of its own. A record emptied because the
# catalog does not print its program has no row from by_hand(): there is no page of it to look at again. Round 6 gives each
# program its catalogs do not print a row (program_not_in_the_catalog), because the college's next catalog may print it.
BY_HAND = tuple(b for b in HAND.BATCHES if "_missing" in b)
CATALOG_NONE = ("catalog_prints_none", "the 2026-27 catalog its record was read from prints no outcomes for it")
# A record whose page was read for its courses alone says so in a note of its own. Its outcomes may print, so the row asks for the same catalog, not the next.
READ_IN_PART = ("outcomes_page_not_read", "its page was read for its courses, and the outcomes it may print were not read")
IN_PART, THIS_CATALOG = re.compile(r"\boutcomes\b.* have not been read yet\.$"), "2026-27"


def recheck_reason(slug: str, cn: str, why: str) -> str | None:
    """A bare name for why a record is left with none, or nothing for one a new catalog cannot fill (it has no live row)."""
    if why == NOT_LIVE or why.startswith(OUTSIDE):
        return None
    if cn in PAIRS.DEPARTMENT_LEFT.get(slug, {}):
        return PAIRS.DEPARTMENT_LEFT[slug][cn][0]
    if why in (DEPARTMENT_UNKNOWN, DEPARTMENT_UNREAD):
        return "department_not_known"
    if slug == "rio_hondo" and cn in RH_NOT_THIS_AWARD:
        return "only_another_programs_set_is_printed"
    if "is another program's (" in why:
        return "only_another_programs_set_is_printed"
    if why.startswith(ABSENT):
        return "program_not_in_the_catalog"
    return "outcomes_page_not_read" if why.endswith("was not read") else "college_prints_none"


def by_hand() -> list[dict]:
    """The records of BY_HAND and of the batches read again that hold no outcome, in the manifests' order. A later round
    that fills one takes its row out."""
    out = []
    for batch in (*BY_HAND, *READ_AGAIN.BATCHES):
        day = re.search(r"(\d{4})(\d\d)(\d\d)", batch)
        for slug, c in _json(os.path.join(COLLEGE_DIR, batch + ".json"))["colleges"].items():
            for cn in (r["control_number"] for r in c["records"] if r.get("verdict") != "not_in_catalog"):
                rec = _json(os.path.join(COLLEGE_DIR, slug, "records", cn + ".json"))
                if not held(rec):
                    part = any(IN_PART.search(note) for note in rec["record"].get("notes") or [])
                    reason, why = READ_IN_PART if part else CATALOG_NONE
                    out.append({"college": rec["college"], "slug": slug, "control_number": cn, "title": rec["title"], "award": rec["award"],
                                "reason": reason, "why": why, "looked": "-".join(day.groups()), "look_again": THIS_CATALOG if part else NEXT_CATALOG})
    return out


def filled_since(slug: str, cn: str) -> bool:
    """True where a later read was put in place of the record since its round (read_again) and its page prints outcomes."""
    return bool(read_again(slug, cn)) and bool(held(_json(os.path.join(COLLEGE_DIR, slug, "records", cn + ".json"))))


def rechecks() -> list[dict]:
    """One row a record its college's batch left with none, from the receipts, less those a later read filled, then one a
    record filed by hand with none. A record in both keeps the row of its filing, which came first."""
    out, by = [], by_hand()
    filed = {(r["slug"], r["control_number"]) for r in by}
    for slug in (s for r in sorted(ROUNDS) for s in ROUNDS[r]):
        for s in _json(receipt_path(slug))["skipped"]:
            reason = None if s["holds"] or (slug, s["control_number"]) in filed or filled_since(slug, s["control_number"]) \
                else recheck_reason(slug, s["control_number"], s["why"])
            if reason:
                out.append({"college": COLLEGES[slug]["college"], "slug": slug, "control_number": s["control_number"], "title": s["title"],
                            "award": s["award"], "reason": reason, "why": s["why"], "looked": LOOKED.get(slug, DASHED), "look_again": NEXT_CATALOG})
    return out + by


def leads_text() -> str:
    doc = _json(LEADS)
    rows = rechecks()
    return dump({**{k: v for k, v in doc.items() if k not in ("rechecks_by_reason", "rechecks")},
                 "rechecks_by_reason": dict(collections.Counter(r["reason"] for r in rows).most_common()), "rechecks": rows})


# ── a list the record holds in part (--partial) ──────────────────────────────
# The rounds add to a record that holds no outcome and leave every other record alone. A record that holds some of its
# program's outcomes is read beside the printed set first, and kb/program_outcomes_partial.json holds the verdict: complete,
# split, keep or differs (the file's own _readme says each). The printed set comes from the college's matcher, as in a round.
PARTIAL = os.path.join(HERE, "program_outcomes_partial.json")
PARTIAL_SESSION, PARTIAL_DAY, PARTIAL_BATCH = "S881", "2026-12-31", "plo_partial_"
# The rules whose printed set is the program's own. A department's list, or a page that is another award's, completes nothing.
COMPLETES = ("public_view_own_number", "public_view_title_and_award", "public_view_set_named_for_another", "own_page_own_number",
             "own_page", "own_page_set_of_the_program")
PARTIAL_LIVE = {            # the read-back after the apply, one SELECT for all six colleges
    slug: {"rows": rows, "outcomes": outcomes, "read_at": "2027-01-01T01:08Z", "apply_run": 53066621165}
    for slug, rows, outcomes in (("antelope_valley", 44, 194), ("city_of_san_francisco", 4, 17), ("contra_costa", 12, 62),
                                 ("de_anza", 2, 10), ("foothill", 16, 61), ("glendale_community", 27, 99))}
WHOLE = "the record already holds every outcome its program prints"
HELD_AS_IT_IS = "held_as_it_is"         # the application of a row that takes a flag and keeps its list
OUTCOMES_IN_ONE = {"outcomes_in_one_entry": 75}


@functools.lru_cache(maxsize=None)
def partial_pairs() -> dict[str, dict]:
    return _json(PARTIAL)["pairs"]


def partial_batch(slug: str) -> str:
    return PARTIAL_BATCH + slug + "_" + PARTIAL_DAY.replace("-", "")


def partial_receipt_path(slug: str) -> str:
    return os.path.join(HERE, "receipts", "program_requirement_records_%s_plo_partial_s881.json" % slug)


def partial_paths() -> dict[str, str]:
    base = os.path.join(HERE, "migrations", "%s_s881_plo_partial" % PARTIAL_DAY)
    return {"migration": base + ".sql", "rollback": base + "_rollback.sql"}


def before_partial(rec: dict) -> dict:
    """A record as it stood before this mode completed its list. Any other record comes back as it is."""
    h = rec.get("plo_handover")
    if not (isinstance(h, dict) and str(h.get("batch")).startswith(PARTIAL_BATCH)):
        return rec
    out = copy.deepcopy(rec)
    out.pop("plo_handover")
    out["record"]["program"]["outcomes"] = list(h["before"]["outcomes"])
    return out


def partial_records(slug: str) -> dict[str, dict]:
    """The college's records as the mode finds them, and a stub for a live row with no committed record, which the table
    says what it held: its outcomes go into the SQL and the receipt, and no record file."""
    out = {str(r["control_number"]): r for r in (before_partial(_json(f)) for f in sorted(glob.glob(os.path.join(
        COLLEGE_DIR, slug, "records", "*.json"))))}
    for cn, row in partial_pairs()[slug].items():
        if row.get("live_only") and cn not in out:
            out[cn] = {"college": COLLEGES[slug]["college"], "control_number": cn, "title": row["title"], "award": row["award"],
                       "live_only": True, "record": {"program": {"outcomes": list(row["live_only"]["outcomes"])}}}
    return out


def partial_match(slug: str, recs: dict[str, dict]) -> dict:
    """The printed set of each record of the table, as a round would match it, so the table's records go in with no outcome.
    A round read a college's page only for a record that held none; for the others the college's public view answers."""
    bare = {cn: {**r, "record": {**r["record"], "program": {**r["record"]["program"], "outcomes": []}}}
            if cn in partial_pairs()[slug] else r for cn, r in recs.items()}
    got = COLLEGES[slug]["match"](bare)[0]
    if os.path.isfile(os.path.join(PRINTED, slug + "_public_view.json")):
        got.update(match_public_view(slug, {cn: bare[cn] for cn in partial_pairs()[slug] if cn in bare and cn not in got})[0])
    return got


def own_sets(slug: str, cn: str, rec: dict, row: dict, match: Match) -> tuple[Match, list[dict]]:
    """The match with the sets the table takes, and the sets it leaves with what each would have added. A view that holds a
    set named for another program completes nothing until the table says which sets are the program's own."""
    rule, name, r, why = match
    if rule not in COMPLETES:
        raise SystemExit("%s %s: %s is not the program's own list, so it completes nothing" % (slug, cn, RULES[rule][3]))
    if rule != "public_view_set_named_for_another" and not row.get("takes"):
        return match, []
    p = {x["key"]: x for x in printed(name)["programs"]}[r["key"]]
    sets, takes = [s for s in program_sets(p) if s["outcomes"]], row.get("takes") or []
    if not takes or set(takes) - {s["name"] for s in sets}:
        raise SystemExit("%s %s: a set the view holds is named for another program (%s), and the table does not say which are "
                         "this one's" % (slug, cn, ", ".join(s["name"] or "" for s in sets)))
    mine = [s for s in sets if s["name"] in takes]
    texts = [t for s in mine for t in s["outcomes"]]
    has, left = {same_text(t) for t in texts}, []
    for s in sets:
        if s["name"] not in takes:
            left.append({"set": s["name"], "why": row["leaves"][s["name"]],
                         "outcomes": [t for t in s["outcomes"] if same_text(t) not in has]})
    if all(set_is_the_programs(cn, rec, p["title"], s["name"]) for s in mine):
        rule, why = "public_view_own_number", None
    return (rule, name, {**r, "outcomes": texts, "sets": [s["name"] for s in mine]}, why), left


def runs_together(entry: str, printed_texts: list[str]) -> list[int]:
    """The printed outcomes an entry holds word for word, by number, when they and the word and are all it holds."""
    rest, got = " %s " % same_text(entry), []
    for n, t in sorted(enumerate((same_text(t) for t in printed_texts), 1), key=lambda x: -len(x[1])):
        if t and " %s " % t in rest:
            rest, got = rest.replace(" %s " % t, " | ", 1), got + [n]
    return sorted(got) if len(got) > 1 and set(rest.split()) <= {"|", "and"} else []


def beside_printed(was: list[str], printed_texts: list[str]) -> list[dict]:
    """Every outcome the record held and what became of it: the same outcome in the printed set, a part of one (its text was
    cut, in the middle of a word too), several of them run together, or not printed. Nothing the record held goes unnamed."""
    texts, out = [same_text(t) for t in printed_texts], []
    for t in was:
        same, part = [n for n, p in enumerate(texts, 1) if p == same_text(t)], [
            n for n, p in enumerate(texts, 1) if " %s " % same_text(t) in " %s " % p or p.startswith(same_text(t))]
        together = runs_together(t, printed_texts)
        out.append({"text": t, "is": "same" if same else "part_of" if part else "run_together" if together else "not_printed",
                    **({"printed": same or part[:1] or together} if same or part or together else {})})
    return out


def partial_plan(slug: str) -> tuple[list[dict], list[dict]]:
    """(one entry a live row to write, one a record whose list stands). A row that keeps its list and takes a flag is in both."""
    recs = partial_records(slug)
    got, load, stands = partial_match(slug, recs), [], []
    for cn, row in sorted(partial_pairs()[slug].items()):
        if cn not in recs:
            raise SystemExit("%s %s: no record, and the table does not say what the live row held" % (slug, cn))
        rec, was = recs[cn], held(recs[cn])
        who = {"cn": cn, "title": rec.get("title"), "award": rec.get("award"), "live_only": bool(rec.get("live_only")), "was": was}
        if row["verdict"] in ("keep", "differs"):
            stands.append({**who, "verdict": row["verdict"], "why": row["why"], "flag": row.get("flag")})
            if row.get("flag"):
                load.append({**who, "verdict": "keep", "rule": None, "flag": row["flag"], "confidence": OUTCOMES_IN_ONE[row["flag"]],
                             "application": HELD_AS_IT_IS, "why": row["why"], "after": []})
            continue
        if cn not in got:
            raise SystemExit("%s %s: the table says %s and no printed set was found" % (slug, cn, row["verdict"]))
        (rule, source, r, why), left = own_sets(slug, cn, rec, row, got[cn])
        flag, confidence, application, _words = RULES[rule]
        once = {}
        for text in r["outcomes"]:
            once.setdefault(same_text(text), text)
        after = [{"seq": n, "text": t, "lines": proof(t, r["lines"])} for n, t in enumerate(once.values(), 1)]
        bare = [a["text"][:120] for a in after if not a["lines"]]
        if bare or not after:
            raise SystemExit("%s %s: an outcome is not on its printed lines: %s" % (slug, cn, bare or r["key"]))
        texts = [a["text"] for a in after]
        if set(once) <= {same_text(t) for t in was}:
            stands.append({**who, "verdict": "keep", "why": WHOLE, "flag": None})
            continue
        beside = beside_printed(was, texts)
        if row["verdict"] == "split":
            pieces = [n for b in beside for n in b.get("printed", [])]
            if sorted(set(pieces)) != list(range(1, len(texts) + 1)) or any(b["is"] == "not_printed" for b in beside):
                raise SystemExit("%s %s: the entry does not hold the printed outcomes word for word, so it stays as it is" % (slug, cn))
        load.append({**who, "verdict": row["verdict"], "rule": rule, "flag": flag, "confidence": confidence, "application": application,
                     "why": why, "note": row.get("note"), "file": source, "printed": r, "after": after, "beside": beside, "left": left})
    return load, stands


def partial_block(slug: str, x: dict) -> dict:
    """The cohort key a completed record carries: a round's, with the list it held before and the one it holds now."""
    out = {"session": PARTIAL_SESSION, "batch": partial_batch(slug), "flag": x["flag"], "confidence": x["confidence"],
           "application": x["application"], "action": {"complete": "complete_partial_list", "split": "split_one_entry",
                                                       "keep": "flag_only"}[x["verdict"]]}
    if x["verdict"] == "keep":
        return {**out, "why": x["why"]}
    r, answered = x["printed"], partial_pairs()[slug][x["cn"]].get("notes_answered")
    return {**out, "rule": x["rule"], **({"why": x["why"]} if x["why"] else {}),
            "source": {"address": r["address"], "heading": r["heading"], "printed_title": r["title"], "printed_award": r["award"],
                       "printed_control_number": r["control_number"], **({"printed_sets": r["sets"]} if r.get("sets") else {}),
                       "filed_in": "kb/program_outcomes_printed/%s.json" % x["file"], "key": r["key"],
                       "read_date": printed(x["file"]).get("read_date")},
            "before": {"outcomes": x["was"]}, "after": x["after"],
            "not_printed": [b["text"] for b in x["beside"] if b["is"] == "not_printed"],
            **({"notes_answered": answered} if answered else {})}


def partial_built(slug: str) -> tuple[list[dict], list[dict], dict[str, dict]]:
    load, stands = partial_plan(slug)
    recs, out = partial_records(slug), {}
    for x in load:
        if x["verdict"] != "keep" and not x["live_only"]:
            rec = copy.deepcopy(recs[x["cn"]])
            rec["record"]["program"]["outcomes"] = [a["text"] for a in x["after"]]
            rec["plo_handover"] = partial_block(slug, x)
            out[x["cn"]] = rec
    return load, stands, out


def after_list(x: dict) -> list[str]:
    return x["was"] if x["verdict"] == "keep" else [a["text"] for a in x["after"]]


def partial_select() -> str:
    return ("select json_object_agg(college, json_build_object('rows', n, 'outcomes', k)) from (select college, count(*) as n, "
            "sum(jsonb_array_length(record->'program'->'outcomes')) as k from public.program_requirement_records where "
            "checks->'plo_handover'->>'batch' like '%s%%' group by college) t;" % PARTIAL_BATCH.replace("_", r"\_"))


def partial_migration(built: dict) -> str:
    took = {s: b[0] for s, b in built.items() if b[0]}
    n = sum(len(v) for v in took.values())
    lists = [x for v in took.values() for x in v if x["verdict"] != "keep"]
    said = ["--   %s, batch %s: %d rows, %d outcomes held and %d after; receipt %s" % (
        COLLEGES[s]["college"], partial_batch(s), len(v), sum(len(x["was"]) for x in v), sum(len(after_list(x)) for x in v),
        os.path.relpath(partial_receipt_path(s), ROOT)) for s, v in took.items()]
    vals = ["  (%s, %s, %s, %s, %s)" % (_q(COLLEGES[s]["college"]), _q(x["cn"]), _qj(x["was"]), _qj(after_list(x)),
                                        _qj(checks_block(partial_block(s, x)))) for s, v in took.items() for x in v]
    said, vals = "\n".join(said), ",\n".join(vals)
    return f"""-- declared-rows: public.program_requirement_records {n}
-- The learning outcomes the college prints, on {len(lists)} program records that hold some of them ({PARTIAL_SESSION}). Built by
-- kb/_program_outcomes_add.py --partial from kb/program_outcomes_partial.json, where each record was read beside the
-- printed set; --check fails when this file no longer matches. {n - len(lists)} more rows keep their list and take a flag.
-- The guard: every one of the {n} rows still holds the list written here as before, and no plo_handover, or the statement
-- raises and writes nothing. A second run therefore changes nothing.
{said}
-- Privacy (Rule 10 a3): what the colleges publish about their programs; no student or staff detail.
-- ROLLBACK: {os.path.relpath(partial_paths()["rollback"], ROOT)}
with v(college, control_number, before, after, handover) as (values
{vals}),
g as (select count(*) as n from v join public.program_requirement_records r
        on r.college = v.college and r.control_number = v.control_number
       where {HELD_SQL} = v.before and r.checks->'plo_handover' is null),
u as (
update public.program_requirement_records r
   set record = jsonb_set(r.record, '{{program,outcomes}}', v.after),
       checks = r.checks || jsonb_build_object('plo_handover', v.handover)
  from v, g
 where g.n = {n} and r.college = v.college and r.control_number = v.control_number
   and {HELD_SQL} = v.before and r.checks->'plo_handover' is null
returning r.college, r.control_number)
select case when (select count(*) from u) = {n}
            then (select json_object_agg(college, k) from (select college, count(*) as k from u group by college) t)
            else ('s881 guard: ' || (select n from g) || ' of {n} rows hold the list read, '
                  || (select count(*) from u) || ' written')::int::text::json end as returned;

-- Read back: expect {"; ".join("%s %d rows, %d outcomes" % (COLLEGES[s]["college"], len(v), sum(len(after_list(x)) for x in v)) for s, v in took.items())}.
--   {partial_select()}
"""


def partial_rollback(built: dict) -> str:
    took = {s: b[0] for s, b in built.items() if b[0]}
    out = [f"""-- declared-rows: public.program_requirement_records {sum(len(v) for v in took.values())}
-- Rollback for {os.path.relpath(partial_paths()["migration"], ROOT)} ({PARTIAL_SESSION}), NOT applied. One statement a
-- college, each found by its batch in checks->'plo_handover'->>'batch': the rows get the lists they held before and lose
-- the key, only while their outcomes are still the ones the load left. A statement restores all its rows or raises. To
-- take back one college alone, keep its statement and set the first line to its number of rows."""]
    for s, v in took.items():
        vals = ",\n".join("  (%s, %s, %s)" % (_q(x["cn"]), _qj(x["was"]), _qj(after_list(x))) for x in v)
        out.append(f"""
-- {COLLEGES[s]["college"]}: {len(v)} rows.
with v(control_number, before, after) as (values
{vals}),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{{program,outcomes}}', v.before), checks = t.checks - 'plo_handover'
  from v
 where t.college = {_q(COLLEGES[s]["college"])} and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = {_q(partial_batch(s))} and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = {len(v)}
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s881 rollback: ' || (select count(*) from r) || ' of {len(v)} restored')::int::text::json end as returned;""")
    return "\n".join(out) + "\n"


def partial_receipt(slug: str, load: list[dict], stands: list[dict]) -> dict:
    p, lists = partial_paths(), [x for x in load if x["verdict"] != "keep"]
    rows = [{"control_number": x["cn"], "title": x["title"], "award": x["award"], "verdict": x["verdict"],
             **{k: v for k, v in checks_block(partial_block(slug, x)).items() if k != "batch"},
             **({"rule": x["rule"]} if x["rule"] else {}), **({"why": x["why"]} if x["why"] else {}),
             **({"note": x["note"]} if x.get("note") else {}), **({"record_file": None} if x["live_only"] else {}),
             **({"printed": x["printed"]["key"], "address": x["printed"]["address"], "read_date": printed(x["file"]).get("read_date")}
                if x["verdict"] != "keep" else {}),
             "outcomes_before": x["was"], "outcomes_after": x["after"] if x["verdict"] != "keep" else x["was"],
             **({"held": x["beside"], "not_printed": [b["text"] for b in x["beside"] if b["is"] == "not_printed"]}
                if x["verdict"] != "keep" else {}), **({"sets_left_out": x["left"]} if x.get("left") else {})} for x in load]
    before, after = sum(len(x["was"]) for x in load), sum(len(after_list(x)) for x in load)
    batch = partial_batch(slug)
    return {"session": PARTIAL_SESSION, "college": COLLEGES[slug]["college"], "table": "public.program_requirement_records",
            "status": "nothing to write" if not load else "applied" if PARTIAL_LIVE else "handed over, not applied",
            "verdicts": os.path.relpath(PARTIAL, ROOT), "migration": os.path.relpath(p["migration"], ROOT),
            "rollback": os.path.relpath(p["rollback"], ROOT), "batch": batch,
            "cohort_filter": "checks->'plo_handover'->>'batch' = '%s'" % batch,
            "printed_sets": sorted({"kb/program_outcomes_printed/%s.json" % x["file"] for x in lists}),
            "counts": {"pairs_read": len(partial_pairs()[slug]), "completed": sum(x["verdict"] == "complete" for x in load),
                       "split": sum(x["verdict"] == "split" for x in load), "flag_only": len(load) - len(lists),
                       "lists_that_stand": len(stands), "rows": len(load), "outcomes_before": before, "outcomes_after": after,
                       "held_and_not_printed": sum(b["is"] == "not_printed" for x in lists for b in x["beside"])},
            "stands": [{"control_number": x["cn"], "title": x["title"], "award": x["award"], "verdict": x["verdict"],
                        "why": x["why"], "holds": len(x["was"])} for x in stands],
            "rows": rows,
            "undo": "Apply %s through kb/migrations/.apply: its %s statement gives the %d rows the lists they held before, each found "
                    "by checks->'plo_handover'->>'batch' = '%s'." % (os.path.relpath(p["rollback"], ROOT), COLLEGES[slug]["college"],
                                                                     len(load), batch)
                    if load else "Nothing to undo: the batch %s holds no row." % batch,
            "live_select": partial_select(), "live_select_expected": {"rows": len(load), "outcomes": after} if load else None,
            "live_select_result": (PARTIAL_LIVE or {}).get(slug)}


def before_completion(slug: str, rec: dict) -> dict:
    """before_round for this mode: a record file, or a row as the college load posts it, with the list its own committed
    receipt says it held. A record that says anything else about its outcomes comes back whole."""
    at = rec if "plo_handover" in rec else rec.get("checks") or {}
    said, path = at.get("plo_handover"), partial_receipt_path(slug)
    if not (isinstance(said, dict) and str(said.get("batch")).startswith(PARTIAL_BATCH) and os.path.exists(path)):
        return rec
    doc = _json(path)
    row = {r["control_number"]: r for r in doc["rows"]}.get(str(rec.get("control_number")))
    if not row or checks_block(said) != {"batch": doc["batch"], **{k: row[k] for k in ("flag", "confidence", "application")}} or (
            held(rec) != [a["text"] for a in row["outcomes_after"]]) or (
            said.get("before", {"outcomes": row["outcomes_before"]}) != {"outcomes": row["outcomes_before"]}):
        return rec
    out = copy.deepcopy(rec)
    (out if at is rec else out["checks"]).pop("plo_handover")
    out["record"]["program"]["outcomes"] = list(row["outcomes_before"])
    return out


def partial_files() -> tuple[dict[str, str], list[dict]]:
    built = {slug: partial_built(slug) for slug in partial_pairs()}
    want, receipts = {}, []
    for slug, (load, stands, recs) in built.items():
        want.update({os.path.join(COLLEGE_DIR, slug, "records", cn + ".json"): dump(r) for cn, r in recs.items()})
        receipts.append(partial_receipt(slug, load, stands))
        want[partial_receipt_path(slug)] = dump(receipts[-1])
    want[partial_paths()["migration"]], want[partial_paths()["rollback"]] = partial_migration(built), partial_rollback(built)
    return want, receipts


def partial_main(check: bool) -> int:
    want, receipts = partial_files()
    for rc in receipts:
        c = rc["counts"]
        print("%s, batch %s: %d pairs read; %d completed, %d split, %d flagged, %d lists stand; %d outcomes before, %d after; %d held "
              "and not printed" % (rc["college"], rc["batch"], c["pairs_read"], c["completed"], c["split"], c["flag_only"],
                                   c["lists_that_stand"], c["outcomes_before"], c["outcomes_after"], c["held_and_not_printed"]))
    if check:
        stale = [os.path.relpath(f, ROOT) for f, text in sorted(want.items())
                 if not os.path.isfile(f) or open(f, encoding="utf-8").read() != text]
        if stale:
            print("STALE: %s; rerun kb/_program_outcomes_add.py --partial" % ", ".join(stale[:6]))
        return 1 if stale else 0
    for f, text in want.items():
        with open(f, "w", encoding="utf-8") as fh:
            fh.write(text)
    print("partial lists: wrote %d files" % len(want))
    return 0


def files(rnd: int) -> tuple[dict[str, str], list[dict]]:
    """Every file of a round with its text, and the receipts."""
    built, want, receipts = {}, {}, []
    for slug in ROUNDS[rnd]:
        load, skips = plan(slug)
        recs = build_records(slug, load)
        built[slug] = (load, skips, recs)
        # A record that a later read was put in place of is that batch's file: its manifest pins it, outcomes included.
        want.update({os.path.join(COLLEGE_DIR, slug, "records", cn + ".json"): dump(r) for cn, r in recs.items()
                     if not r.get("live_only") and not read_again(slug, cn)})
        receipts.append(receipt(slug, rnd, load, skips))
        want[receipt_path(slug)] = dump(receipts[-1])
    want[paths(rnd)["migration"]], want[paths(rnd)["rollback"]] = migration_sql(rnd, built), rollback_sql(rnd, built)
    return want, receipts


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--round", type=int, choices=sorted(ROUNDS), help="one round; with --check, all of them when left out")
    ap.add_argument("--partial", action="store_true", help="complete the lists kb/program_outcomes_partial.json names")
    ap.add_argument("--check", action="store_true", help="fail when a file no longer matches; without --round, the partial lists too")
    a = ap.parse_args(argv)
    if a.round and a.partial:
        ap.error("--round and --partial are two builds; name one")
    if a.partial:
        return partial_main(a.check)
    if not a.round and not a.check:
        ap.error("--round names the round to build, --partial the lists to complete")
    bad = 0 if a.round else partial_main(True)
    for rnd in [a.round] if a.round else sorted(ROUNDS):
        want, receipts = files(rnd)
        for rc in receipts:
            c = rc["counts"]
            print("%s, batch %s: %d outcomes on %d of %d records" % (rc["college"], rc["batch"], c["outcomes_added"],
                                                                    c["programs_filled"], c["records"]))
            for r, x in c["by_rule"].items():
                print("  %s: %d programs, %d outcomes (%s, %d)" % (r, x["programs"], x["outcomes"], x["flag"], x["confidence"]))
            print("  kept as they are: %d" % c["kept_as_they_are"])
            for why, k in c["left_with_none_by_reason"].items():
                print("  left with none: %d, %s" % (k, why))
        if a.check:
            stale = [os.path.relpath(f, ROOT) for f, text in sorted(want.items())
                     if not os.path.isfile(f) or open(f, encoding="utf-8").read() != text]
            if stale:
                print("STALE: %s; rerun kb/_program_outcomes_add.py --round %d" % (", ".join(stale[:6]), rnd))
                bad += 1
            continue
        for f, text in want.items():
            with open(f, "w", encoding="utf-8") as fh:
                fh.write(text)
        print("round %d: wrote %d files" % (rnd, len(want)))
    if not a.check:
        text = leads_text()
        with open(LEADS, "w", encoding="utf-8") as fh:
            fh.write(text)
    elif not a.round and not bad and leads_text() != open(LEADS, encoding="utf-8").read():
        print("STALE: rechecks in %s; rerun kb/_program_outcomes_add.py for any round" % os.path.relpath(LEADS, ROOT))
        bad += 1
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
