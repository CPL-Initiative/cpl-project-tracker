#!/usr/bin/env python3
"""A record that holds outcomes shows no note that its page prints none (S881).

American River's Carpenter Apprenticeship listed 11 outcomes on CPL Pathways and said below them "No program learning
outcomes or careers appear in the provided text" (seen live, 2026-12-31). The outcomes had been added later from the
college's own outcomes page; the note was the first read's. kb/reader_notes.py takes such a clause off the page and
leaves every other note alone. The clauses below come from filed records, and each was judged by reading it.

Run:  python3 tests/reader_notes_test.py
"""
import glob
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import reader_notes as R  # noqa: E402

passed = failed = 0


def check(ok, what):
    global passed, failed
    if ok:
        passed += 1
    else:
        failed += 1
        print("FAIL", what)


# The note says only that the page prints no outcomes: nothing is left to show.
GOES = [
    "No program learning outcomes or careers appear in the provided text.",
    "No program learning outcomes are printed in the text.",
    "No program learning outcomes printed in the text.",
    "The text prints no program learning outcomes.",
    "The text prints no program learning outcomes and names no careers.",
    "The page prints no program learning outcomes and no careers.",
    "The text prints no program learning outcomes for this certificate.",
    "No program learning outcomes or careers are printed (Program Employment Potential: N/A).",
    "No program learning outcomes or named careers printed in the text.",
    "No program learning outcomes appear in the supplied text (likely lost to truncation).",
    "No outcomes or careers for this award appear in the excerpt.",
    "The page shows a 'Program Learning Outcomes' tab, but the extracted text prints no outcomes, so outcomes are empty.",
    "The page shows a 'Program Learning Outcomes' tab heading, but no outcomes are printed in the provided text; outcomes left empty.",
    "A 'Program Learning Outcomes' tab appears on the page, but no outcomes are printed in the provided text;",
    "The Program Overview tab, which may hold outcomes and careers, is not in the text, so outcomes and careers are empty.",
    "Outcomes and careers are left empty because none are printed in the Political Science portion of the excerpt;",
    "The Outcomes tab ('Program Learning Outcomes') prints only a link to review SLOs and no outcomes of its own.",
    "The captured text (Completion Requirements view) prints no outcomes.",
    "The section prints no program learning outcomes.",
    "No program learning outcomes or career titles are printed;",
]
# The note says something else about outcomes, courses or careers: it stays word for word.
STAYS = [
    "The first outcome is copied as printed, including 'Demonstrated' and the missing comma after 'installation'.",
    "The first outcome is printed without a closing period; copied as printed.",
    "Outcome 3 is printed without a final period and is copied as printed.",
    "The line 'Review Student Learning Outcomes (SLOs) for this program.' is a link, not an outcome, and was not recorded.",
    "Further outcomes may be missing.",
    "Course descriptions printed below the requirements contain no course-level outcomes.",
    "Course descriptions on pages 88-89 print no course-level outcomes.",
    "No course outcomes printed.",
    "'certified Radiologic Technologists' describes the entry requirement, not a career outcome of the program.",
    "No careers recorded: the description describes the apprentice's work under a Journeyman Electrician but names no career outcome for graduates;",
    "The outcome's mention of 'biology-related fields' was not recorded as a career.",
    "The outcome refers to teaching as a career but no career is named in the description, so careers is left empty.",
    "The degree's separate PLO list ('Upon completion of the Degree') was not used.",
    "The Student Learning Outcomes and Career Information at the top of page 331 belong to the preceding (law-related) program and were not used.",
    "Outcome lines lack a lead-in sentence and are copied as printed, including the double period in the first.",
    "The text has a stray lead-in line 'Upon satisfactory completion of this award...' before the certificate heading with no outcomes under it;",
    "The single program outcome was taken from the 'Program Goals and Objectives' section.",
    "The trailing link 'Review Student Learning Outcomes (SLOs) for this program.' is not counted as an outcome.",
    "CARPT 298 in the catalog matches closed-list entry 'CARPT298' (no space); treated as the same course.",
    "Total Units: 37 is the major total; no degree total including GE is printed.",
    "No general education pattern is named in the text.",
]
# The note says more than that: what else it says stays.
SHORTER = [
    ("No program learning outcomes are printed; the 'Program Goals and Objectives' text is cut off mid-sentence.",
     "The 'Program Goals and Objectives' text is cut off mid-sentence."),
    ("Top of page 132 contains the tail of a preceding program; it was not read for this award. No program learning outcomes are printed for this certificate.",
     "Top of page 132 contains the tail of a preceding program; it was not read for this award."),
    ("Only the Requisites tab was provided; no program learning outcomes or careers appear in the text.",
     "Only the Requisites tab was provided."),
    ("No GE pattern, degree total, or program learning outcomes printed in this section.",
     "No GE pattern or degree total printed in this section."),
    ("No general education pattern, degree total, outcomes, or careers are printed in the text.",
     "No general education pattern, degree total or careers are printed in the text."),
    ("The extracted text prints no section heading, program description, outcomes or careers.",
     "The extracted text prints no section heading, program description or careers."),
]
for note in GOES:
    check(R.beside_outcomes(note) == "", "leaves the page: %s -> %r" % (note, R.beside_outcomes(note)))
for note in STAYS:
    check(R.beside_outcomes(note) == note, "stays word for word: %s -> %r" % (note, R.beside_outcomes(note)))
for note, want in SHORTER:
    check(R.beside_outcomes(note) == want, "keeps the rest: %s -> %r" % (note, R.beside_outcomes(note)))

# The display build asks the rule only for a record that holds outcomes.
import _build_roep_display as D  # noqa: E402


def notes_shown(outcomes, notes):
    rec = {"program": {"outcomes": outcomes}, "blocks": [], "notes": notes, "missing_explained": []}
    gaps = D.gaps_for("American River College", "curriqunet", "Certificate of Achievement", "units",
                      {"record": rec, "score": {}}, None, {"min": 37, "max": 37})
    return [g["text"] for g in gaps if g["kind"] == "Reader's note"]


NONE, OTHER = GOES[0], STAYS[18]
check(notes_shown(["demonstrate safe working practices"], [NONE, OTHER]) == [OTHER], "with outcomes, the other note alone shows")
check(notes_shown([], [NONE, OTHER]) == [NONE, OTHER], "with no outcomes, both notes show")

# Over the filed records: the rule finds the notes it was written for, and the records keep them.
changed = held = 0
for path in glob.glob(os.path.join(ROOT, "kb", "program_requirements_college", "*", "records", "*.json")):
    with open(path, encoding="utf-8") as f:
        filed = json.load(f)
    rec = filed.get("record") or filed
    if not (rec.get("program") or {}).get("outcomes"):
        continue
    held += 1
    changed += any(R.beside_outcomes(n) != n for n in rec.get("notes") or [])
check(held > 15000, "the filed records were read (%d hold outcomes)" % held)
check(changed > 1000, "the rule still finds the notes it was written for (%d records)" % changed)

print("reader_notes_test.py: %d passed, %d failed" % (passed, failed))
sys.exit(1 if failed else 0)
