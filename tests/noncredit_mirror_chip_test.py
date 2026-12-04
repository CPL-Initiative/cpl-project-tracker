#!/usr/bin/env python3
"""Guard for PR B of the noncredit mirror chip (kb/_build_roep_display.py, the credit version of a noncredit course).

Sam approved Dec 3, 2026, 1:26 PM PT: docs/notes/noncredit-mirror-chip-2026-12-03.md, section B. A noncredit course
with the same title as a credit course shows the credit course's Credit-by-Exam exhibits, and its noncredit-sourced
ones (MAP's CPL Mode of Learning N; the id's trailing N only where that field is blank), flagged
through_credit_version with the credit course's code.

The failures this guards:
  1. the exhibit-to-course join falls back to a title match: an exhibit lands on a course whose title reads like the
     exhibit, where MAP articulated it to another course (section 1);
  2. a copy is counted twice: an exhibit that is both Credit By Exam and Mode of Learning N, one the feed and MAP's
     view both name, one two credit courses share, or one the noncredit course already holds (section 2);
  3. the mode rule reads the id letter where MAP's field speaks, or copies a type that is neither (section 3);
  4. a pair whose titles differ loads, or a lower band loads without its flag (section 4);
  5. the note's pins on the committed pair table and MAP's exhibits (section 5).

    python3 tests/noncredit_mirror_chip_test.py
"""
import os
import sys
from collections import OrderedDict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))

import _build_roep_display as b  # noqa: E402

fails = []


def check(cond, msg):
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        fails.append(msg)


def group(ids, ctype, title, recs, by_college, records=None):
    return {"exhibit_ids": ids, "cpl_type": ctype, "title": title, "unified_title": title,
            "exhibit_records": records or [{"id": i, "title": title} for i in ids],
            "credit_recs": [{"course": c, "credit": "3 hours in " + title} for c in recs],
            "adopter_rec_idx": by_college}


def pair(college, cc, ct, nc, nt, score=100, basis="title_exact", flags=()):
    return {"pair_id": "%s~%s@%s" % (cc, nc, college), "college": college, "credit_code": cc, "credit_title": ct,
            "nc_code": nc, "nc_title": nt, "score": score, "match_basis": basis, "flags": list(flags)}


def run(statewide, pairs, feed=None, codes_at=None):
    facts = b.exhibit_facts(statewide)
    idx, unresolved = b.exhibit_course_index(statewide, codes_at or {}, feed or {}, facts)
    copies, skipped = b.mirror_copies(pairs, idx)
    return copies, skipped, idx, unresolved


def at(copies, college, code):
    return copies.get((b.norm_college(college), b.ck(code)), [])


C = "Cabrillo College"

# 1. The join is by ExhibitID, never by a title. MAP articulated MAPCXN-VI1-1-001 ("Video I") to AP 14A, whose catalog
#    title is "Digital Video Basics"; VID 1 is titled "Video I" and holds no exhibit. A title match would copy the
#    exhibit onto VID 401 (VID 1's noncredit twin) and miss AP 414A.
sw = {"exhibits": [group(["MAPCXN-VI1-1-001"], "Credit By Exam", "Video I", ["AP 14A"], {C: [0]})]}
pairs = [pair(C, "AP 14A", "Digital Video Basics", "AP 414A", "Digital Video Basics"),
         pair(C, "VID 1", "Video I", "VID 401", "Video I")]
copies, _, idx, _ = run(sw, pairs)
got = at(copies, C, "AP 414A")
check([c["exhibit"] for c in got] == ["MAPCXN-VI1-1-001"],
      "exhibit-id join: AP 414A takes MAPCXN-VI1-1-001 through AP 14A (got %s)" % [c["exhibit"] for c in got])
check(not at(copies, C, "VID 401"),
      "exhibit-id join: VID 401 gets nothing though VID 1 carries the exhibit's title (got %s)" % at(copies, C, "VID 401"))
check(got and got[0]["credit_course"] == "AP 14A" and got[0]["flags"][0] == "through_credit_version",
      "exhibit-id join: the copy is flagged through_credit_version with the credit course's code")
check(set(idx) == {(b.norm_college(C), b.ck("AP 14A"))},
      "exhibit-id join: the course index holds only the course MAP's row names (got %s)" % sorted(idx))

# 1b. A group of several ids: the one the adoption page names for the college is the one; with none named, the course
#     still loads (load, don't hold), its id blank, the candidates beside it, flagged exhibit_id_not_told_apart.
sw = {"exhibits": [group(["MAPCBEN-ITAB-1-001", "MAPCXS-CBEI1-1-001"], "Credit By Exam", "Introduction to Accounting",
                         ["ACCT 151A", "ACCT V03"], {C: [0], "Ventura College": [1]})]}
pairs = [pair(C, "ACCT 151A", "Introduction to Accounting: Bookkeeping Concepts", "ACCT 451A",
              "Introduction to Accounting: Bookkeeping Concepts")]
named = {("Introduction to Accounting", b.norm_college(C)): ["MAPCBEN-ITAB-1-001"]}
copies, _, _, unresolved = run(sw, pairs, codes_at=named)
check([c["exhibit"] for c in at(copies, C, "ACCT 451A")] == ["MAPCBEN-ITAB-1-001"] and unresolved == 1,
      "several ids: the id the adoption page names for Cabrillo is the one copied (Ventura's row stays unresolved)")
copies, _, _, unresolved = run(sw, pairs)
got = at(copies, C, "ACCT 451A")
check(len(got) == 1 and got[0]["exhibit"] is None and "exhibit_id_not_told_apart" in got[0]["flags"]
      and got[0]["candidates"] == ["MAPCBEN-ITAB-1-001", "MAPCXS-CBEI1-1-001"],
      "several ids, none named: one copy loads with a blank id, its candidates and the flag (got %s)" % got)

# 2. Never counted twice.
#    (a) MAPCBEN-ITAB-1-001 is Credit By Exam and carries the trailing N: one copy, copied for its type.
#    (b) the feed and MAP's view both name it: one copy.
sw = {"exhibits": [group(["MAPCBEN-ITAB-1-001"], "Credit By Exam", "Introduction to Accounting", ["ACCT 151A"], {C: [0]})]}
feed = {(b.norm_college(C), b.ck("ACCT 151A")): [{"exhibit": "MAPCBEN-ITAB-1-001", "title": "Introduction to Accounting",
                                                   "credential": "Introduction to Accounting", "type": "Credit By Exam",
                                                   "recs": ["4 hours"]}]}
copies, _, idx, _ = run(sw, pairs, feed=feed)
got = at(copies, C, "ACCT 451A")
check(len(got) == 1 and got[0]["copied_because"] == "credit_by_exam" and got[0]["mode_from"] == "type",
      "once: a Credit By Exam exhibit with the trailing N copies once, for its type (got %d)" % len(got))
check(len(idx[(b.norm_college(C), b.ck("ACCT 151A"))]) == 1,
      "once: the feed and MAP's view naming one exhibit index it once")
#    (c) two credit courses with the same exhibit pair to one noncredit course: one copy, through the stronger pair.
sw = {"exhibits": [group(["MAPCXN-IAWE-1-001"], "Credit By Exam", "Internship and Work Experience",
                         ["WORK 99", "BUS 99"], {C: [0, 1]})]}
two = [pair(C, "BUS 99", "Business Work Experience", "WORK 499", "Internship and Work Experience", 55,
            "title_fuzzy", ["generic_title"]),
       pair(C, "WORK 99", "Internship Work Experience", "WORK 499", "Internship and Work Experience", 75,
            "title_stopwords", ["generic_title"])]
copies, _, _, _ = run(sw, two)
got = at(copies, C, "WORK 499")
check(len(got) == 1 and got[0]["credit_course"] == "WORK 99" and got[0]["pair_score"] == 75,
      "once: an exhibit two credit courses share copies once, through the stronger pair (got %s)"
      % [(c["credit_course"], c["pair_score"]) for c in got])
#    (d) the noncredit course already holds the exhibit (MAP articulated it there): its own line stays, no copy joins.
own = [OrderedDict([("exhibit", "MAPCXN-IAWE-1-001"), ("title", "Internship and Work Experience"),
                    ("credential", "Internship and Work Experience"), ("type", "Credit By Exam"), ("recs", [])])]
labels = OrderedDict([("Internship and Work Experience", True)])
added = b.merge_copies(own, labels, set(), got)
check(added == [] and len(own) == 1 and "flags" not in own[0],
      "once: an exhibit the noncredit course already holds is not copied onto it again")
mine = []
added = b.merge_copies(mine, OrderedDict(), set(), got + [dict(got[0])])
check(len(added) == 1 and len(mine) == 1, "once: the same copy offered twice is added once")
blank = dict(got[0], exhibit=None, candidates=["MAPCXN-IAWE-1-001", "MAPCXS-OTHER-1-001"])
check(b.merge_copies(list(own), OrderedDict(), set(), [blank]) == [],
      "once: a copy whose candidate id the course already holds is not added")
check(b.merge_copies([], OrderedDict(), {b.fold_label("Internship and Work Experience")}, got) == [],
      "once: a credential the course already holds by title keeps its own line")

# 3. Which exhibits copy: the official type Credit By Exam, or MAP's Mode of Learning N, the id letter only where the
#    field is blank.
sw = {"exhibits": [
    group(["MAPON-W7A-1-001"], "Other", "Welding", ["WELD 270B"], {"Cuesta College": [0]}),
    group(["MAPICN-9EM-1-001"], "Industry Certification", "EMT", ["EMT 90"], {"Mt. San Antonio College": [0]},
          records=[{"id": "MAPICN-9EM-1-001", "title": "EMT", "mode": "Industry training (I)"}]),
    group(["MAPCXS-CBEE6-1-001"], "Standardized Assessment", "ESL", ["ESL 131A"], {"Las Positas College": [0]},
          records=[{"id": "MAPCXS-CBEE6-1-001", "title": "ESL",
                    "learning_mode": "Noncredit, community education, and contract education coursework (N)"}]),
    group(["MAPICI-CS-1-001"], "Industry Certification", "CompTIA Security+", ["CIS 27"], {"Norco College": [0]}),
]}
pairs = [pair("Cuesta College", "WELD 270B", "Welding", "WELD 770B", "Welding"),
         pair("Mt. San Antonio College", "EMT 90", "EMT", "VOC EMT90", "EMT"),
         pair("Las Positas College", "ESL 131A", "ESL", "ESL 831A", "ESL"),
         pair("Norco College", "CIS 27", "Security", "CIS 827", "Security")]
copies, _, _, _ = run(sw, pairs)
got = at(copies, "Cuesta College", "WELD 770B")
check(len(got) == 1 and got[0]["copied_because"] == "mode_of_learning_n" and got[0]["mode_from"] == "id_letter",
      "mode: a blank field falls back to the id's trailing N (MAPON, type Other)")
check(not at(copies, "Mt. San Antonio College", "VOC EMT90"),
      "mode: MAP's field (I) wins over the id's trailing N")
got = at(copies, "Las Positas College", "ESL 831A")
check(len(got) == 1 and got[0]["mode_from"] == "field",
      "mode: MAP's field N copies an exhibit whose id carries no N (MAPCXS-CBEE6-1-001)")
check(not at(copies, "Norco College", "CIS 827"),
      "mode: an industry certification with no N anywhere does not copy")
check(b.learning_mode("N") == "N" and b.learning_mode("") is None and b.learning_mode("Military training (M)") == "M",
      "mode: the field reads as its one-letter code")

# 4. Load bands and the number-only exception.
sw = {"exhibits": [group(["MAPCXN-PFVP-1-001"], "Credit By Exam", "Preproduction", ["AP 54"], {C: [0]}),
                   group(["MAPCXN-LOW-1-001"], "Credit By Exam", "Low", ["ART 9"], {C: [0]}),
                   group(["MAPCXN-MID-1-001"], "Credit By Exam", "Mid", ["ART 8"], {C: [0]})]}
pairs = [pair(C, "AP 54", "Preproduction", "AP 454", "Something Else", 55, "description_exact"),
         pair(C, "ART 9", "Low", "ART 409", "Low", 55, "title_fuzzy", ["subject_differs"]),
         pair(C, "ART 8", "Mid", "ART 408", "Mid", 75, "title_exact", ["generic_title"])]
copies, skipped, _, _ = run(sw, pairs)
check(not at(copies, C, "AP 454") and skipped == {"description_exact": 1},
      "number-only: a pair whose titles differ does not load, and is counted (got %s)" % skipped)
got = at(copies, C, "ART 409")
check(got and got[0]["flags"][:2] == ["through_credit_version", "low_confidence"] and "subject_differs" in got[0]["flags"],
      "bands: below 70 loads with the low-confidence flag and keeps the pair's flags")
got = at(copies, C, "ART 408")
check(got and got[0]["flags"][:2] == ["through_credit_version", "match_score_70_89"] and "generic_title" in got[0]["flags"],
      "bands: 70-89 loads with its flag; a generic title loads with its flag, never held")
check(b.load_band_flags(90) == [] and b.load_band_flags(100) == [], "bands: 90+ loads with no band flag")

# 4b. Both inputs are committed on main: a missing or unreadable one fails the build loudly, never an empty chip set.
import tempfile  # noqa: E402


def raises(**paths):
    saved = {k: getattr(b, k) for k in paths}
    try:
        for k, v in paths.items():
            setattr(b, k, v)
        b.mirror_index({})
    except RuntimeError as exc:
        return str(exc)
    finally:
        for k, v in saved.items():
            setattr(b, k, v)
    return None


tmp = tempfile.mkdtemp()
bad = os.path.join(tmp, "pairs.json")
open(bad, "w").write("{not json")
msg = raises(MIRROR_PAIRS=os.path.join(tmp, "missing.json"))
check(msg and "missing.json" in msg, "inputs: a missing pair table raises, naming the file (got %r)" % msg)
msg = raises(MIRROR_PAIRS=bad)
check(msg and "pairs.json" in msg, "inputs: an unparseable pair table raises, naming the file (got %r)" % msg)
msg = raises(STATEWIDE=os.path.join(tmp, "statewide_data.js"))
check(msg and "statewide_data.js" in msg, "inputs: a missing statewide_data.js raises, naming the file (got %r)" % msg)

# 5. The note's pins on the committed pair table and MAP's exhibits (statewide_data.js), as the display build reads them.
feed_detail = b.articulation_index(b.Identity())[3]
copies, stamp, counts = b.mirror_index(feed_detail)
check(bool(stamp) and copies, "live: the build reads the pair table and MAP's exhibits (%s)" % stamp)


def pin(college, nc, exhibit, credit, ctype, score):
    got = [c for c in at(copies, college, nc) if c["exhibit"] == exhibit]
    check(len(got) == 1 and got[0]["credit_course"] == credit and got[0]["type"] == ctype
          and got[0]["pair_score"] == score and "through_credit_version" in got[0]["flags"],
          "live: %s %s has %s (%s) through %s at %s (got %s)" % (
              college, nc, exhibit, ctype, credit, score,
              [(c["exhibit"], c["type"], c["credit_course"], c["pair_score"]) for c in at(copies, college, nc)]))


pin(C, "ACCT 451A", "MAPCBEN-ITAB-1-001", "ACCT 151A", "Credit By Exam", 100)
pin(C, "ACCT 455", "MAPCBEN-PTAW-1-001", "ACCT 155", "Credit By Exam", 100)
pin(C, "AP 414A", "MAPCXN-VI1-1-001", "AP 14A", "Credit By Exam", 100)
pin(C, "AP 432A", "MAPCXN-CPI-1-001", "AP 32A", "Credit By Exam", 100)
pin(C, "MUS 457B", "MAPCXN-MPIA-1-001", "MUS 57B", "Credit By Exam", 100)
pin("Cuesta College", "WELD 770B", "MAPON-W7(A-1-001", "WELD 270B", "Other", 100)
pin("Mt. San Antonio College", "VOC EMT90", "MAPICN-(9EM-1-001", "EMT 90", "Industry Certification", 100)
check(not at(copies, C, "AP 454"), "live: Cabrillo AP 454 does not inherit AP 54's exhibits (number only)")
check(not at(copies, C, "ACCT 151A") and not at(copies, C, "ACCT 155"),
      "live: the credit courses ACCT 151A and ACCT 155 take no copy; their own exhibits stay as they were")
check(all(c["flags"][0] == "through_credit_version" and c["credit_course"] for v in copies.values() for c in v),
      "live: every copy carries the flag and its credit course")
keys = [(k, b.copy_key(c)) for k, v in copies.items() for c in v]
check(len(keys) == len(set(keys)), "live: no noncredit course holds one exhibit twice")

if fails:
    print("\n%d check(s) failed" % len(fails))
    sys.exit(1)
print("\nall checks passed")
