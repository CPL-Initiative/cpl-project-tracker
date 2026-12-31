#!/usr/bin/env python3
"""kb/_build_program_ladders.py: where a program leads and what it starts from (Sam, 2026-11-27).

Failure modes: a certificate linked to a degree that holds only some of its courses as if it held all; a certificate
of one or two courses linked to every degree that lists them; a degree at another college counted; an alternative's
code left out of a record's set; a bachelor's linked by TOP code (doctrine: TOP is a last-in-line signal), by a
CIP that agrees only on its first 2 digits, or by a CIP with no title word (Foothill's Sports Medicine led to
Respiratory Care); a link written one way only; the curated Cerritos B.S. lost; a rerun that writes other bytes; a
committed file the build would rewrite.

And, since 2026-12-27: "Every course carries in" where the degree lists every course and takes only some (Rio Hondo
38641 in 03239); a shortfall the record cannot prove (the same certificate in 32591, whose second choice takes "Any
course not used above"); room read into a list that is whole, because its courses print no units (Monterey 03653) or
are taken again (Canyons 41576); a pathway joined by a common word, or by CIP 99.9999, which the state's export labels
Unknown; a program listed twice in search.json; a pair missed because one course is filed as ELTE 105 on the certificate
and as ELTE105 on the degree (192 of them); a bachelor's that a pathway reaches and its own degree's page never names
(17 of 41).

Run from repo root: python3 tests/program_ladders_test.py
"""
import collections
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _build_program_ladders as B  # noqa: E402
import _program_course_count as N  # noqa: E402

results = []


def check(name, cond):
    results.append(bool(cond))
    print(("  ok  " if cond else "FAIL  ") + name)


def prog(title, award, level, codes, units=None):
    return {"title": title, "award": award, "level": level, "codes": set(codes), "units": units}


TEN = ["WELD %d" % i for i in range(1, 11)]
RECORDS = {
    "alpha": {"college": "Alpha College", "programs": {
        "100": prog("Welding", "A.S. Degree", "associate", TEN + ["MATH 1"], [30, 32]),
        "200": prog("Welding Basics", "Certificate of Achievement", "certificate", TEN[:5]),
        "201": prog("Welding Plus", "Certificate of Achievement", "certificate", TEN[:8] + ["ART 1", "ART 2"]),
        "202": prog("Welding Mostly", "Certificate of Achievement", "certificate", TEN[:9] + ["ART 3"]),
        "203": prog("Two Courses", "Certificate of Achievement", "certificate", TEN[:2]),
        "300": prog("Nursing", "A.S. Degree", "associate", ["NURS 1"]),
        "301": prog("Nursing Topics", "A.A. Degree", "associate", ["NURS 2"]),
        "302": prog("Health Science", "A.S. Degree", "associate", ["HLTH 1"]),
        "303": prog("Practical Nursing", "A.S. Degree", "associate", ["NURS 3"]),
    }},
    "beta": {"college": "Beta College", "programs": {
        "900": prog("Welding Elsewhere", "Certificate of Achievement", "certificate", TEN[:5]),
    }},
    "cerritos": {"college": "Cerritos College", "programs": {
        "42158": prog("Apprenticeship: Field Ironworkers", "A.S. Degree", "associate", ["IWAP 1", "IWAP 2", "IWAP 3"]),
    }},
}
EXPORT = [
    {"COLLEGE": "ALPHA", "CONTROL NUMBER": "300", "TOP CODE": "1230.10 Nursing", "CIP CODE": "51.3801 Nursing.",
     "AWARD": "A.S. Degree", "STATUS": "Active", "TITLE": "Nursing"},
    {"COLLEGE": "ALPHA", "CONTROL NUMBER": "301", "TOP CODE": "1230.10 Nursing", "CIP CODE": "51.0000 Health.",
     "AWARD": "A.A. Degree", "STATUS": "Active", "TITLE": "Nursing Topics"},
    {"COLLEGE": "ALPHA", "CONTROL NUMBER": "302", "TOP CODE": "1201.00 Health", "CIP CODE": "51.3899 Nursing, other.",
     "AWARD": "A.S. Degree", "STATUS": "Active", "TITLE": "Health Science"},
    {"COLLEGE": "ALPHA", "CONTROL NUMBER": "303", "TOP CODE": "1201.00 Health", "CIP CODE": "51.3899 Nursing, other.",
     "AWARD": "A.S. Degree", "STATUS": "Active", "TITLE": "Practical Nursing"},
    {"COLLEGE": "ALPHA", "CONTROL NUMBER": "500", "TOP CODE": "1230.10 Nursing", "CIP CODE": "51.3818 Nursing Practice.",
     "AWARD": "Baccalaureate of Science (B.S.) Degree.", "STATUS": "Active", "TITLE": "Nursing"},
    {"COLLEGE": "ALPHA", "CONTROL NUMBER": "501", "TOP CODE": "1230.10 Nursing", "CIP CODE": "51.3801 Nursing.",
     "AWARD": "Baccalaureate of Science (B.S.) Degree.", "STATUS": "Inactive", "TITLE": "Old Nursing"},
]
docs, index, stats = B.build(ROOT, records=RECORDS, export=EXPORT, bacc_ids={("ALPHA", "500"): "1230-alpha-nursing"})
A = docs["alpha"]["programs"]


def to(ctl, target, side="leads_to"):
    return [e for e in A.get(ctl, {}).get(side, []) if e.get("control_number") == target]


check("a certificate whose every course is in a degree reads contains, with its counts",
      [(e["kind"], e["shared"], e["of"]) for e in to("200", "100")] == [("contains", 5, 5)])
check("the link is written both ways: the degree names the certificate under comes_from",
      [e["kind"] for e in to("100", "200", "comes_from")] == ["contains"])
check("at 80% or more, short of all, it reads mostly with shared and of",
      [(e["kind"], e["shared"], e["of"]) for e in to("201", "100")] == [("mostly", 8, 10)]
      and [(e["kind"], e["shared"]) for e in to("202", "100")] == [("mostly", 9)])
check("a certificate under 3 courses takes no link", "203" not in A)
check("a degree at another college is never counted", "900" not in docs["beta"]["programs"] if "beta" in docs else True)
check("an associate links to an active bachelor's whose program CIP agrees on 4 digits",
      [(e["kind"], e["cip"], e.get("pathway")) for e in to("300", "500")] == [("same_field", "51.38", "1230-alpha-nursing")])
check("TOP is never read: the same TOP with another CIP takes no link", not to("301", "500"))
check("TOP is never read: another TOP with a CIP and a title word that agree takes the link",
      [e["kind"] for e in to("303", "500")] == ["same_field"])
check("a CIP that agrees with no title word takes no link", not to("302", "500") and "302" not in A)
check("an inactive bachelor's takes no link", not to("300", "501"))
check("the bachelor's names its associates under comes_from", sorted(e["control_number"] for e in A["500"]["comes_from"]) == ["300", "303"])
check("a bachelor's without a record says so (record false)", all(e["record"] is False for e in to("300", "500")))
check("units come from the record", to("200", "100")[0]["units"] == [30, 32])
C = docs["cerritos"]["programs"]["42158"]["leads_to"]
check("the curated Cerritos B.S. stands, with its pathway and note",
      [(e["kind"], e["pathway"], e["note"], e["control_number"]) for e in C]
      == [("curated", "cerritos-field-ironworker-bs", "First cohort Spring 2027", None)])
check("the index maps each college with a link to its slug", index["colleges"].get("Alpha College") == "alpha")
check("leads_to puts a degree before a bachelor's", [e["kind"] for e in A["200"]["leads_to"]][:1] == ["contains"])

rec = {"blocks": [{"courses": [{"code": "iwap  40.07", "alternatives": [{"code": "IWAP 40.08"}]}, {"code": "Accounting (ACCTG) 101"}]}]}
check("a record's set holds its alternatives' codes, upper case, spaces folded, through file_code",
      B.course_set(rec) == {"IWAP 40.07", "IWAP 40.08", "ACCTG 101"})
check("a degree whose award reads Baccalaureate is a bachelor's; an ADT an associate; noncredit its own; other none",
      B.level("degree", "Baccalaureate of Science") == "bachelor" and B.level("adt", "A.S. T Degree") == "associate"
      and B.level("noncredit", "Noncredit program") == "noncredit" and B.level("other", "") is None)
check("the build reads no TOP column", "TOP CODE" not in open(os.path.join(ROOT, "kb", "_build_program_ladders.py")).read()
      .split('"""', 2)[2].replace("TOP CODE is never read", ""))

again = B.build(ROOT, records=RECORDS, export=EXPORT, bacc_ids={("ALPHA", "500"): "1230-alpha-nursing"})
check("a rerun writes the same bytes", [B.dump(d) for d in again[0].values()] == [B.dump(d) for d in docs.values()])


# ---- N of M: the courses of a certificate that count in a degree, from the two records' lists ----
def lst(name, rule, codes, least=None, stated=None, group=None, units=3):
    """One list of a record. A code written "A 1/B 2" is one line with an alternative."""
    courses = []
    for c in codes:
        first, *rest = c.split("/")
        courses.append({"code": first, "units": units, "alternatives": [{"code": r, "units": None} for r in rest]})
    lo, hi = stated or (None, None)
    return {"name": name, "rule": rule, "minimum": least, "option_group": group, "courses": courses,
            "stated": {"min": lo, "max": hi}}


def plan(blocks, total=None, notes=(), versions=None, **program):
    """A record's lists as the count reads them. `total`: the printed units, a number or (least, most)."""
    lo, hi = total if isinstance(total, tuple) else (total, total)
    return N.plan({"blocks": blocks, "notes": list(notes), "program": {"total_units": {"min": lo, "max": hi}, **program}},
                  B.loose, versions=versions)


def count(cert, degree, total=None, notes=(), **program):
    return N.count(plan(cert), plan(degree, total, notes, **program))


FOUR = ["AJ 101", "AJ 102", "AJ 104", "AJ 105"]
CERT = [lst("Required", "all", FOUR)]
OTHERS = ["AJ 110", "AJ 111", "AJ 112"]
check("a list that takes 6 units holds two 3-unit courses",
      count(CERT, [lst("Plus 6 units selected from", "choose_units", FOUR + OTHERS, 6)]) == (2, 4))
check("a list that takes a minimum of 9 units holds three",
      count(CERT, [lst("a minimum of 9 units", "choose_units", FOUR + OTHERS, 9)]) == (3, 4))
check("a list that takes two courses holds two",
      count(CERT, [lst("Choose two", "choose_courses", FOUR + OTHERS, 2)]) == (2, 4))
check("a required list holds every course it names", count(CERT, [lst("Core", "all", FOUR + OTHERS)]) == (4, 4))
check("a recommended list asks for nothing", count(CERT, [lst("Recommended", "recommended", FOUR)]) == (0, 4))
check("\"A or B\" on one line holds one of the two",
      count(CERT, [lst("Core", "all", ["AJ 101/AJ 102", "AJ 104", "AJ 105"])]) == (3, 4))
TWO_LISTS = [lst("Core", "all", ["AJ 101"]), lst("Choose two", "choose_courses", FOUR[1:] + OTHERS, 2)]
check("a course the core takes leaves its place in the choice to another", count(CERT, [
    lst("Core", "all", ["AJ 101"]), lst("Choose one", "choose_courses", ["AJ 101", "AJ 102"], 1),
    lst("Choose one", "choose_courses", ["AJ 102", "AJ 104"], 1)]) == (3, 4))
check("a course placed on an \"A or B\" line moves to its other line when the next course needs that one", count(
    [lst("Required", "all", ["AJ 101", "AJ 102"])], [lst("Core", "all", ["AJ 101/AJ 102", "AJ 101/AJ 104"])]) == (2, 2))
LAST = lst("Choose one course from the following list: (Any course not used above)", "choose_courses", ["AJ 110"], 1)
check("\"Any course not used above\" opens the list to what the choices above left over", count(CERT, TWO_LISTS + [LAST]) == (4, 4)
      and count(CERT, TWO_LISTS + [dict(LAST, name="Choose one")]) == (3, 4))
check("a reader's note that says so opens it too", count(CERT, TWO_LISTS + [dict(LAST, name="Choose one")],
      notes=["The second list also takes any course not used in the first."]) == (4, 4))
check("and a note that only refuses a used course leaves the list closed", count(CERT, TWO_LISTS + [dict(LAST, name="Choose one")],
      notes=["A course may not be used in two lists.", "The last course cannot be one used above."]) == (3, 4))
check("a refusal before the permission does not close it (Santiago Canyon 32042)", count(CERT, TWO_LISTS + [dict(LAST, name="Choose one")],
      notes=["List B adds 'a course from List A. May not be a course used to satisfy the requirements in List A.' "
             "The second List B course may be any unused List A course (AJ 104, AJ 105)"]) == (4, 4))


def one(name, *codes):
    return lst(name, "choose_courses", codes, 1)


NAMED = [one("Core: choose one", *FOUR[:2]), one("List A", *FOUR[2:]), one("List B", "AJ 110"), one("Restricted electives", "AJ 111")]
OPENED = {"List B also allows any course not already used.": 3, "Unused List A courses may also count toward List B.": 3,
          "Restricted electives may also be met with core courses not already used.": 3,
          "List A also allows 'any core course not already used'.": 2, "The last list also takes any course not used above.": 3,
          "The 18-unit minimum is a general rule and not used here.": 2, "Any of the following courses may not be used twice.": 2,
          "The plan of study recommends any course not already taken.": 2, "Take any course not already used in any of the lists.": 4}
check("a leftover rule opens the list it names, to the lists it names, and no other",
      {n: count(CERT, NAMED, notes=[n])[0] for n in OPENED} == OPENED)
check("a heading in words names its list, too", count(CERT, NAMED[:3] + [one("Law and society", "AJ 111")],
                                                      notes=["Law and society also takes any course not used above."]) == (3, 4))


def drawn(note):
    """Whether the note gives a later list the leftover course of the core, and of List A."""
    return [count([lst("Required", "all", codes)], NAMED, notes=[note]) == (2, 2) for codes in (FOUR[:2], FOUR[2:])]


DRAWN = {"Unused List A courses may also count toward List B.": [False, True],
         "List B also allows any List A course not already used (3-4 units).": [False, True],
         "List B also allows any course not already used above in List A.": [False, True],
         "List B also allows any core course not already used.": [True, False],
         "List B also allows any course not selected from List A or from the Required Core.": [True, True],
         "List B also allows any course not used in the core.": [True, True],
         "List B also allows 'any course not used above' (an unused List A course).": [True, True],
         "List B also allows any course not used in List A or an earlier list.": [True, True]}
check("a rule draws on the lists it names, and on every earlier list where its words leave that open",
      {n: drawn(n) for n in DRAWN} == DRAWN)
check("the lists a heading's rule draws on are not its own name", count([lst("Required", "all", FOUR[2:])], [
    one("List A", *FOUR[:2]), one("List B or any List A course not already used", *FOUR[2:]),
    one("List C or any List A course not already used", "AJ 110")]) == (1, 2))
check("nor does a rule in the heading hide its letter", count([lst("Required", "all", FOUR[:2])], [
    one("Core", "AJ 110"), one("List A (choose a course not already used)", *FOUR[:2]), one("List B", *FOUR[2:]),
    one("List C or any course from List A or List B not already used", "AJ 111")]) == (2, 2))
check("and a note on List B says nothing of a list whose rule names List B", count([lst("Required", "all", FOUR[:3])], [
    one("List A", *FOUR[:3]), one("List B", "AJ 110"), one("List C or any List B course not already used", "AJ 111")],
    notes=["List B also allows any List A course not already used."]) == (2, 3))
AREAS = [one("Area 1", "AJ 110"), one("Area 2", *FOUR[:2]), one("Area 3", "AJ 111"), one("Area 4", "AJ 112")]
check("and a range of lists is every list in it", count([lst("Required", "all", FOUR[:2])], AREAS,
      notes=["Unused Area 1-3 courses may also count toward Area 4."]) == (2, 2))
check("the degree's options are read one at a time, the one that takes the most", count(CERT, [
    lst("Option 1", "all", FOUR[:2] + OTHERS, group="Options"), lst("Option 2", "all", FOUR[1:], group="Options")]) == (3, 4))
check("and so are the certificate's, the shortest where every course of each counts", count([lst("Core", "all", FOUR[:1]),
    lst("Option 1", "all", FOUR[1:3], group="Options"), lst("Option 2", "all", FOUR[3:], group="Options")],
    [lst("Core", "all", FOUR)]) == (2, 2))
check("M is what the certificate asks for, not what it lists", count(
    [lst("Core", "all", FOUR[:2]), lst("Choose one", "choose_courses", FOUR[2:] + OTHERS, 1)],
    [lst("Core", "all", FOUR)]) == (3, 3))
check("a printed total a whole course above the lists is room in any of them", count(CERT, [
    lst("3 units of history", "choose_units", FOUR[:2], 3), lst("3 units of law", "choose_units", FOUR[2:], 3)], total=12) == (4, 4))
ELECTIVES = [lst("3 units of history", "choose_units", FOUR[:2], 3), lst("3 units of law", "choose_units", FOUR[2:], 3)]
check("unless a note calls those units general education",
      count(CERT, ELECTIVES, total=12, notes=["The total includes at least 6 units in general education."]) == (2, 4)
      and count(CERT, ELECTIVES, total=12, notes=["The total includes 2 units in general education."]) == (4, 4))


def cut(name="Core", units=3, total=9, notes=(), prints=6):
    """The count in a degree whose core prints 6 units and names one course, beside a list that takes 3 units."""
    return count(CERT, [lst(name, "all", ["AJ 110"], stated=(prints, prints), units=units),
                        lst("3 units from", "choose_units", FOUR, 3)], total=total, notes=notes)


check("a required list that prints a whole course more than it names is room for one, where the total needs it",
      cut() == (2, 4) and cut(total=None) == (2, 4) and cut(total=6) == (1, 4))
check("a list that prints under a course more is not cut short: a course's units changed", cut(prints=5, total=8) == (1, 4))
check("nor is one whose course prints no units: the list's units are its course's", cut(units=None) == (1, 4))
check("nor is one that reaches its units by taking its course again, in the heading or in a note",
      cut("Core, each course may be taken 2 times") == (1, 4) and cut(notes=["AJ 110 must be taken twice."]) == (1, 4)
      and cut(notes=["Courses in the Core list must be repeated once."]) == (1, 4))
check("a note about another course, or about a row printed twice, does not close it",
      cut(notes=["AJ 111 must be taken twice."]) == (2, 4) and cut(notes=["AJ 110 is printed twice."]) == (2, 4))
check("a \"choose 1\" list whose printed units one course cannot carry is read by its units", count(CERT, [
    lst("Select at least 9 elective units", "choose_courses", FOUR + OTHERS, 1, (9, 9))]) == (3, 4))
check("a degree's list that names a course twice for two needs is matched, never counted twice", count(CERT, [
    lst("Choose one", "choose_courses", ["AJ 101"], 1), lst("Choose one", "choose_courses", ["AJ 101"], 1)]) == (1, 4))
mixed = lst("Electives", "all", ["AJ 101", "AJ 102", "AJ 104"])
mixed["courses"][0]["units"] = 5
five = lst("6 to 8 units from", "choose_units", ["AJ 101", "AJ 102", "AJ 104"], 6, (6, 8))
five["courses"][0]["units"] = 5
check("courses of several sizes fill a range as far as they fit it", count([mixed], [five]) == (2, 3))
check("a course is its letters and digits: AJ 101, AJ-101 and AJ0101 are one",
      count(CERT, [lst("Core", "all", ["AJ-101", "AJ0102", "AJ104", "AJ 105"])]) == (4, 4))

# A choice that prints no number, beside a core of two courses the certificate does not ask for.
CORE = lst("Core", "all", OTHERS[:2])
FREE = lst("Electives", "choose_units", FOUR)
check("a choice that prints no number takes the units the printed total leaves", count(CERT, [CORE, FREE], 12) == (2, 4)
      and count(CERT, [CORE, FREE], 15) == (3, 4))
check("the high end of a printed range leaves units too (Gavilan 33046)", count(CERT, [CORE, FREE], (6, 12)) == (2, 4))
check("two such choices share what the total leaves",
      count(CERT, [CORE, lst("Law", "choose_units", FOUR[:2]), lst("History", "choose_units", FOUR[2:])], 12) == (2, 4))
check("where the total is reached without it, it takes the most it prints, or nothing", count(CERT, [CORE, FREE], 6) == (0, 4)
      and count(CERT, [CORE, dict(FREE, stated={"min": None, "max": 6})], 6) == (2, 4))
check("and its courses may then stand in for a choice beside it",
      count(CERT, [CORE, lst("Choose one", "choose_courses", OTHERS[2:], 1), FREE], 9) == (1, 4))
check("it takes its own courses, or every list's where a note says so", [
    count(CERT, [lst("3 units of law", "choose_units", FOUR[:3], 3), lst("History", "choose_units", FOUR[3:] + OTHERS)], 9, notes)
    for notes in ((), ["The remaining units may come from any of the lists."])] == [(2, 4), (3, 4)])
check("a least of none asks for no number", N.count(plan([lst("Core", "all", FOUR[:2]), lst("Extras", "choose_courses", FOUR[2:], 0)], 6),
                                                    plan([lst("Core", "all", FOUR)])) == (2, 2))
check("a degree that prints no total for its major has what its 60 units leave after general education and electives", [
    count(CERT, [lst("Law", "choose_units", FOUR, 3), lst("History", "choose_units", OTHERS, 3)],
          degree_total={"min": 60, "max": 60}, ge_units={"min": 24, "max": 24}, open_elective_units=free) for free in (30, 24)]
      == [(1, 4), (3, 4)])

cert = plan(CERT)
listed = {B.loose(k) for k in FOUR}


def short(degree, notes=(), codes=listed, of=cert, n=2, total=None):
    return N.short_of_room(of, plan(degree, total, notes), codes, n, 4)


SIX = [lst("6 units from", "choose_units", FOUR, 6)]
check("a count is short of room only where a listed course has no place", short(SIX)
      and not short(SIX, codes=set(sorted(listed)[:2])) and not short(SIX, n=4))
check("no shortfall is stated where a list takes courses it does not name", not any(short(*x) for x in (
    (SIX, ["The list ends with 'or any AJ course'."]), (SIX, ["Students may substitute two of the courses."]),
    (SIX, ["The list ends with 'any 200 series law course'."]),
    (SIX + [lst("3 more units from any section above", "choose_units", [], 3)],),
    ([SIX[0], dict(FREE, name="Courses (heading cut off at the page break)", courses=[])],)))
      and short([dict(SIX[0], name="6 units (heading cut off at the page break)")])
      and short(SIX, ["Any AJ courses taken elsewhere may be substituted with the approval of the chair."]) is False
      and short(SIX, ["Courses may be substituted with the approval of the chair."])
      and short(SIX, ["Any of the courses may be taken first; any two courses fill it."]))
check("nor where the page says that two of the certificate's courses count as one", not short(SIX, ["AJ 101 and AJ 102 together are one choice."])
      and not short([lst("6 units from", "choose_units", ["AJ 101/AJ 101L"] + FOUR[2:], 6)], of=plan([lst("Required", "all", ["AJ 101", "AJ 101L"] + FOUR[2:])]))
      and short(SIX, ["AJ 110 and AJ 111 together are one choice."]))
check("nor where the page is cut and prints no total", not short(SIX, ["The text begins mid-section on page 141."])
      and short(SIX, ["The text begins mid-section on page 141."], total=6))
over = plan([lst("Core", "all", FOUR), lst("Electives", "choose_units", OTHERS, 3)], 12)
check("nor where the certificate's own lists ask for a course more than its total, or may ask for none", not short(SIX, of=over)
      and not short(SIX, of=plan([lst("Core", "all", FOUR[:3]), lst("Mathematics", "all", FOUR[3:], stated=(0, 3))])))
whole, torn = [plan(CERT, t) for t in (12, 18)]
check("a certificate that prints 18 units and lists 12 proves no count",
      N.proven(whole, whole, 2, 4) and not N.proven(torn, whole, 2, 4) and not N.proven(torn, whole, 4, 4))
check("a degree that prints 18 units and lists 12 proves no course left out, and still proves that every course counts",
      not N.proven(whole, torn, 2, 4) and N.proven(whole, torn, 4, 4))


def shown(n, blocks, total=None, *notes, **program):
    """Whether the degree's page shows that n of the four courses count, where its lists and the rest let n in."""
    degree = plan(blocks, total, notes, **program)
    return (N.count(whole, degree)[0], N.proven(whole, degree, n, 4)) == (n, True)


ANY = "Any course not used above may be taken."
check("a note that does not say which list takes the leftover courses proves no count, unless a heading says it",
      count(CERT, NAMED, notes=[ANY]) == (4, 4) and not shown(4, NAMED, None, ANY) and not short(NAMED, [ANY], n=3)
      and shown(3, NAMED[:3] + [one("One course not used above", "AJ 111")], None, ANY))
check("units no list accounts for prove no count, unless the page says that they come from its lists",
      [shown(4, ELECTIVES, 12, *n) for n in ((), ["The remaining 6 units may come from either list."],
       ["Then complete additional courses from A and/or B."], ["Select 12 units from the following groups."],
       ["Select 6 units from the following groups."], ["The remaining units may come from any of the following courses."])]
      == [False, True, True, True, False, False])
check("a page that says so also proves that a course is left out",
      shown(3, ELECTIVES, 9, "The remaining 3 units may come from either list."))
SIXTY = {"degree_total": {"min": 60, "max": 60}, "ge_units": {"min": 24, "max": 24}, "open_elective_units": 24}
check("nor do those of a total worked out from the 60", not shown(4, ELECTIVES, None, **SIXTY)
      and shown(4, ELECTIVES, None, "The remaining units may come from either list.", **SIXTY))
check("a choice with no number that a total leaves room for proves its count", shown(2, [CORE, FREE], 12) and shown(2, [CORE, FREE], (6, 12)))
QUARTER = dict(FREE, minimum=9, courses=[dict(c, units=None) for c in FREE["courses"]])
check("a course no record prints units for has the state's: two of 4.5 fill 9 units, where three of 3 would", [
    N.count(cert, N.plan({"blocks": [QUARTER]}, B.loose, state=s))[0] for s in (None, {B.loose(k): (4.5, 4.5) for k in FOUR})] == [3, 2])
lost_row = plan([lst("Required", "all", FOUR, stated=(15, 15))], 15)
check("nor does a record whose own list is cut short, on either side",
      not N.proven(lost_row, whole, 4, 4) and not N.proven(whole, lost_row, 3, 4) and N.proven(whole, lost_row, 4, 4))
# Option 1 prints 9 units and names one course of 3; Option 2 names all three.
OPTIONS = [lst("Core", "all", FOUR[:1]), lst("Option 1", "all", FOUR[1:2], stated=(9, 9), group="Options"),
           lst("Option 2", "all", FOUR[1:], stated=(9, 9), group="Options")]
check("a certificate's option that is cut short is not read while another is whole, and the count is proven",
      count(OPTIONS, [lst("Choose two", "choose_courses", FOUR, 2)]) == (2, 4)
      and N.proven(plan(OPTIONS), whole, 2, 4))
# Option 1 prints 9 units and names one course: the certificate's fourth may be among the ones it does not name.
TRACKS = [[lst("Core", "all", FOUR[:1]), lst("Option 1", "all", named, stated=(9, 9), group="Options"),
           lst("Option 2", "all", FOUR[1:3] + ["AJ 111"], stated=(9, 9), group="Options")] for named in (["AJ 110"], OTHERS)]
check("a degree's option that is cut short may take the course the others leave out, so no shortfall is proven",
      [(N.count(whole, d), N.proven(whole, d, 3, 4)) for d in map(plan, TRACKS)] == [((3, 4), False), ((3, 4), True)])
check("where every option is cut short, the count reads them and proves nothing",
      count(OPTIONS[:2], [lst("Choose two", "choose_courses", FOUR, 2)]) == (2, 2)
      and not N.proven(plan(OPTIONS[:2]), whole, 2, 2))
check("a degree with one option cut short proves no course left out",
      not N.proven(whole, plan(OPTIONS), 3, 4))
law = lambda level, blocks, *notes: dict(prog("Law", "", level, FOUR), record={"blocks": blocks, "notes": list(notes)})
LINKS = B.Counts({"1": law("certificate", CERT), "2": law("associate", SIX), "3": law("associate", CERT),
                  "4": law("associate", SIX, "The list ends with 'or any AJ course'.")})
check("a link prints N of M, or says nothing where every course counts, or says listed where the records do not show how many do",
      [LINKS.short("1", d) for d in "234"] == [{"counts": 2, "asks": 4}, {}, {"listed": True}])
# 15 units of lists over a printed total of 12: M is 4 or 5.
both = plan([lst("Core", "all", FOUR), lst("Electives", "choose_units", OTHERS, 3)])
check("where a certificate's lists ask for more than its total and every course has a place, all count and no N of M is proven",
      N.count(over, both) == (5, 5) and N.all_count(over, both, 5, 5) and not N.proven(over, both, 5, 5)
      and not N.all_count(over, plan(CERT), 4, 5) and not N.all_count(torn, whole, 4, 4))
check("nor do all count where a certificate prints no total and one of its choices no number",
      not N.all_count(plan([CORE, FREE]), plan([CORE, lst("Law", "choose_units", FOUR, 6)]), 3, 3))
hours = plan([lst("Core", "all", ["AJN 1", "AJN 2", "AJN 3"])], versions={"AJN1": {"AJ101"}, "AJN2": {"AJ102"}})
check("a noncredit course counts as its credit version", N.count(hours, cert) == (2, 3))

# ---- the leading word ----
check("the leading word agrees past an ending, and in either title",
      B.leads_agree("Histotechnician Training", "Histotechnology") and B.leads_agree("Practical Nursing", "Nursing")
      and B.leads_agree("Occupational Therapy Assistant", "Occupational Studies"))
check("technology, technician, management and the like never join two titles, even where one leads with it",
      not any(B.leads_agree(a, b) for a, b in (
          ("Technology Fundamentals", "Dental Technology"), ("Technician Training", "Dental Technician"),
          ("Management and Supervision", "Hotel Management"), ("Management", "Management"))))
check("two titles with no word in common never agree", not B.leads_agree("Sports Medicine", "Respiratory Care"))
check("a word of both titles that leads neither never joins them", not B.leads_agree("Theatre - Performance", "Building Performance"))
check("CIP 99.9999 states no field", B.cip4("99.9999 Unknown") is None and B.cip4("43.0301 Homeland Security.") == "43.03" and B.cip4("") is None)

# ---- the pathways ----
CUL = ["CUL %d" % i for i in range(1, 11)]
MOST = CUL[:4] + ["BUS 1"]                                  # 4 of 5 courses in each degree that lists CUL 1 to 4


def noncredit(title, codes):
    return dict(prog(title, "Noncredit program", "noncredit", codes), record={"blocks": [lst("Core", "all", codes)]})


WAY = {"gamma": {"college": "Gamma College", "programs": {
    "10": prog("Culinary Arts", "A.S. Degree", "associate", CUL),
    "11": prog("Culinary Arts for Transfer", "A.S. T Degree", "associate", CUL[:6]),
    "20": prog("Culinary Basics", "Certificate of Achievement", "certificate", MOST),
    "21": prog("Bookkeeping", "Certificate of Achievement", "certificate", MOST),
    "22": prog("Event Planning", "Certificate of Achievement", "certificate", MOST),
    "23": prog("Food Handling", "Certificate of Achievement", "certificate", CUL[:3]),
    "30": noncredit("Kitchen Helper", ["NCUL 1", "NCUL 2"]),
    "31": noncredit("Culinary Arts", ["NCUL 8", "NCUL 9"]),
    "40": prog("Paralegal", "A.A. Degree", "associate", CUL[:4] + ["LAW %d" % i for i in range(1, 10)]),
    "41": prog("Retail", "A.A. Degree", "associate", ["RET 1"]),
}}}
UNKNOWN, FOOD = "99.9999 Unknown", "12.0503 Culinary Arts."
CIP = {"10": FOOD, "11": FOOD, "20": UNKNOWN, "21": UNKNOWN, "22": FOOD, "40": UNKNOWN,
       "60": UNKNOWN, "61": FOOD, "62": UNKNOWN, "63": "26.0101 Biology.", "64": "52.1803 Retailing."}
BACH = {"60": "Culinary Management", "61": "Hospitality", "62": "Unrelated Studies", "63": "Culinary Science", "64": "Retail Operations"}
ROWS = [{"COLLEGE": "GAMMA", "CONTROL NUMBER": k, "CIP CODE": v, "STATUS": "Active", "TITLE": BACH.get(k, ""),
         "AWARD": "Baccalaureate of Science (B.S.) Degree." if k in BACH else ""} for k, v in CIP.items()]
ways, _, _ = B.build(ROOT, records=WAY, export=ROWS, bacc_ids={},
                     versions={"gamma": {"NCUL 1": {"CUL 1"}, "NCUL 2": {"CUL 2"}}})
W = {w["id"]: w for w in ways["gamma"]["pathways"]}
S = {e["control_number"]: e for w in W.values() for e in w["stops"]}


def into(control):
    e = S.get(control) or {}
    return e.get("into"), e.get("counts"), e.get("asks"), [a["control_number"] for a in e.get("also", [])]


check("the degrees one college gives one title are one pathway, named for the first of them",
      {k: w["title"] for k, w in W.items()} == {"10": "Culinary Arts", "41": "Retail"}
      and [e["control_number"] for e in W.get("10", {}).get("stops", []) if e["level"] == "associate"] == ["10", "11"])
check("80% of a certificate's courses and a title word join it to the closest degree, with its N of M and the other "
      "degree it fits", into("20") == ("11", 4, 5, ["10"]))
check("80% and a CIP that agrees join it", into("22") == ("11", 4, 5, ["10"]))
check("80% and a CIP of 99.9999 on both sides never do: Unknown agrees with nothing", "21" not in S)
check("every course, a third of the degree's list, joins it by the courses alone", into("23") == ("11", 3, 3, []))
check("a noncredit program joins by its courses' credit versions", into("30") == ("11", 2, 2, []))
check("or by the same title, with no count where no credit version is on file", into("31") == ("10", None, None, []))
check("the stops run from before college to the bachelor's", [e["level"] for e in W.get("10", {}).get("stops", [])]
      == ["noncredit"] * 2 + ["certificate"] * 3 + ["associate"] * 2 + ["bachelor"])
check("a bachelor's joins by the leading word where its CIP reads 99.9999, and shows no CIP",
      (S.get("60") or {}).get("kind") == "same_field" and "cip" not in S["60"])
check("or where the degree states no CIP", [e["control_number"] for e in W.get("41", {}).get("stops", [])] == ["41", "64"])
check("a CIP alone, an Unknown one and a CIP that disagrees never join it", not {"61", "62", "63"} & set(S))
GAMMA = ways["gamma"]["programs"]


def reached(control):
    return [(e["control_number"], e["kind"], e.get("cip")) for e in GAMMA.get(control, {}).get("leads_to", []) if e["kind"] == "same_field"]


check("the degree's page names the bachelor's its pathway reaches, with a CIP only where both programs state it",
      reached("10") == [("60", "same_field", None)] and reached("41") == [("64", "same_field", None)])
check("and the bachelor's page names the degree", [e["control_number"] for e in GAMMA.get("64", {}).get("comes_from", [])] == ["41"])
check("a CIP alone, an Unknown one and a CIP that disagrees draw no link either", not {"61", "62", "63"} & set(GAMMA))
FILED = {"delta": {"college": "Delta College", "programs": {
    "1": prog("Electronics", "Certificate of Achievement", "certificate", ["ELTE 105", "ELTE 110", "ELTE 120", "HORT 54C"]),
    "2": prog("Electronics", "A.S. Degree", "associate", ["ELTE105", "ELTE110", "ELTE-120", "HORT054C", "MATH 1"])}}}
filed = B.build(ROOT, records=FILED, export=[], bacc_ids={}, versions={})[0]["delta"]["programs"]
check("one course filed two ways is one course: ELTE 105 and ELTE105, HORT 54C and HORT054C",
      [(e["kind"], e["shared"], e["of"]) for e in filed.get("1", {}).get("leads_to", [])] == [("contains", 4, 4)])
find = B.search_doc(WAY, ways)["rows"]
check("search.json lists each program once, in its pathway or alone",
      sorted(e[1] for r in find for e in r[3]) == sorted(list(WAY["gamma"]["programs"]) + ["60", "64"])
      and [len(r[3]) for r in find if r[1] in ("21", "40")] == [1, 1])

# ---- the live build ----
records = B.read_records(ROOT)
STATE = B.read_state_units(ROOT, records)
real, real_index, _ = B.build(ROOT, records=records, state=STATE)
cer = real["cerritos"]["programs"]
check("live: Cerritos 42158 comes from 36002 and 36003, every course",
      sorted((e["control_number"], e["kind"], e["shared"], e["of"], e.get("asks")) for e in cer["42158"]["comes_from"])
      == [("36002", "contains", 16, 16, None), ("36003", "contains", 16, 16, None)])
check("live: and leads to the curated B.S.", [e["kind"] for e in cer["42158"]["leads_to"]] == ["curated"])


def pair(slug, a, b, side="leads_to"):
    return next((e for e in real[slug]["programs"].get(a, {}).get(side, []) if e["control_number"] == b), None)


def pathways(slug, control):
    """The pathways a program stands in: each as {control number: stop}."""
    ways = ({e["control_number"]: e for e in w["stops"]} for w in real[slug]["pathways"])
    return [w for w in ways if control in w]


COUNTS = {s: B.Counts(c["programs"], None, STATE.get(s)) for s, c in records.items()}


def carries_in(kind):
    """The certificate's links that say its courses carry in: (N, M, whether the two records show it)."""
    for s, d in real.items():
        for a, v in d["programs"].items():
            for e in v["leads_to"]:
                if e["kind"] == kind and "asks" not in e and "listed" not in e:
                    b, c = e["control_number"], COUNTS[s]
                    x = c.plan(a), c.plan(b), *c.of(a, b)
                    yield c.of(a, b) + (N.proven(*x) or N.all_count(*x),)


# Rio Hondo's certificate asks for AJ 101, 102, 104 and 105. Corrections takes "6 units selected from" its list;
# Homeland Security "a minimum of 9 units"; the transfer degree has a core and two choices, and its second choice
# also takes "Any course not used above".
RIO = {d: pair("rio_hondo", "38641", d) or {"kind": None} for d in ("03239", "36957", "32591")}
check("live: Rio Hondo 38641 counts 2 of its 4 courses in Corrections and 3 of 4 in Homeland Security",
      [(RIO[d]["kind"], RIO[d].get("counts"), RIO[d].get("asks")) for d in ("03239", "36957")] == [("contains", 2, 4), ("contains", 3, 4)])
check("live: and all 4 in the Administration of Justice transfer degree, whose last choice takes what the first left over",
      RIO["32591"]["kind"] == "contains" and "asks" not in RIO["32591"])
check("live: the degree's side says the same", (pair("rio_hondo", "03239", "38641", "comes_from") or {}).get("counts") == 2)
# De Anza's Hindi certificate names 16 courses and asks for 4: three in Hindi and one from a list the Mandarin degree
# shares, which holds the 13 they have in common.
HINDI = pair("de_anza", "45187", "45128") or {}
check("live: De Anza 45187 counts 1 of its 4 courses in the Mandarin degree, though it holds 13 of the 16 it names",
      [HINDI.get(k) for k in ("kind", "shared", "of", "counts", "asks")] == ["mostly", 13, 16, 1, 4])
# Monterey's academy options print 24 and 25 units over courses with no units of their own; Foothill's support list
# takes 18 units; Canyons' applied music is "each course may be taken 4 times"; 16 of MiraCosta's 52 units are general
# education. None of these is room for another course.
READ = {(s, a, b): (pair(s, a, b) or {}).get("counts") for s, a, b in (
    ("monterey_peninsula", "39356", "03653"), ("foothill", "39983", "06027"), ("foothill", "41328", "06027"),
    ("college_of_the_canyons", "42191", "41576"), ("miracosta", "16844", "07879"))}
check("live: a list that is whole gives no room: Monterey 2 of 3, Foothill 4 of 6 twice, Canyons 3 of 9, MiraCosta 8 of 9",
      list(READ.values()) == [2, 4, 4, 3, 8])
# Ohlone's certificate has three specializations. Its film option prints 15 units and names two of its five courses.
check("live: Ohlone 44383 counts 6 of its 9 courses in Virtual Production, by an option whose courses are all on file",
      [(pair("ohlone", "44383", "44254") or {}).get(k) for k in ("counts", "asks")] == [6, 9])
# Cabrillo 10017 prints no total for its major: 60 units less 24 of general education and 18 of electives leave 18, over
# three lists of 3. Grossmont 19820 asks for 18 units, a course of them in business and one in economics. Orange Coast
# 08628 has 6 units required and 12 elective, and prints no units beside a course; the state's table does. Merced 41427
# takes up to 3 units from a list of electives. MiraCosta 36442 asks for two electives as "2", and the state's table has
# courses of 1 unit among them. Ohlone 22938's Area 5 takes what Areas 1 to 4 left over, and they take a course each;
# Ventura 31361 takes one course of art history beside its core. Antelope Valley files ELTE 105 on the certificate and
# ELTE105 on the degree.
SAYS = {k: [(e or {}).get(x) for x in ("counts", "asks")] for k, e in (
    ("Cabrillo 46388", next((w["46388"] for w in pathways("cabrillo", "46388") if w["46388"]["into"] == "10017"), None)),
    ("Grossmont 21359", pair("grossmont", "21359", "19820")), ("Orange Coast 19473", pair("orange_coast", "19473", "08628")),
    ("Merced 41427", pair("merced", "41427", "41472")), ("Ohlone 35542", pair("ohlone", "35542", "22938")),
    ("Ventura 46481", pair("ventura", "46481", "31361")),
    ("MiraCosta 21980", next((w["21980"] for w in pathways("miracosta", "21980") if w["21980"]["into"] == "36442"), None)),
    ("Antelope Valley 19460", next((w["19460"] for w in pathways("antelope_valley", "19460") if w["19460"]["into"] == "02149"), None)))}
check("live: units no list prints a number for are room, and only as many as the page leaves",
      SAYS == {"Cabrillo 46388": [6, 6], "Grossmont 21359": [6, 9], "Orange Coast 19473": [6, 9], "Merced 41427": [3, 4],
               "Ohlone 35542": [4, 6], "Ventura 46481": [2, 5], "MiraCosta 21980": [11, 11], "Antelope Valley 19460": [7, 7]})
# Cerritos's English degree also takes "any language course other than English"; Cuyamaca's counts BOT-123, 124 and 125 as
# one selection; San Francisco's takes SPAN 2 "or both" SPAN 2A and 2B; Santiago Canyon's record "begins mid-section".
# College of the Desert 13485 has 63 units, 3 more than its lists and its general education print, and does not say what
# they are.
QUIET = [pair(*x) or {} for x in (("cerritos", "43127", "31114"), ("cuyamaca", "07748", "05051"),
                                  ("city_of_san_francisco", "38907", "16993"), ("santiago_canyon", "19625", "11908"),
                                  ("college_of_the_desert", "18690", "13485"))]
check("live: where a page says more than its lists do, or less, the link says listed and gives no number",
      [(e.get("listed"), "asks" in e) for e in QUIET] == [(True, False)] * 5)
# Foothill's English degree 32281 was quiet too, while its total stood above its lists. The records filed on December 30
# print the units of 26 of its courses, and its list C, which names all three courses of the Spanish certificate, takes one.
check("live: Foothill 44253 counts 1 of its 3 courses in the English degree, by units other records of the college print",
      [(pair("foothill", "44253", "32281") or {}).get(k) for k in ("listed", "counts", "asks")] == [None, 1, 3])
# Glendale's Italian certificate and degree print one core of 20 units over a total of 18 to 20, and a course more "if 20
# units have not been reached".
ITALIAN = pair("glendale_community", "36667", "36712") or {}
check("live: Glendale 36667 says every course carries in, and its stop gives no number",
      (ITALIAN.get("kind"), "listed" in ITALIAN, "asks" in ITALIAN) == ("contains", False, False)
      and ["asks" in w["36667"] for w in pathways("glendale_community", "36667")] == [False])
every, most = list(carries_in("contains")), list(carries_in("mostly"))
check("live: a card says every course carries in only where the records show that every one counts", every and all(p and n == m for n, m, p in every))
check("live: and most courses only where they show that more than half do", most and all(p and 2 * n > m for n, m, p in most))


FALSE = [("foothill", "09287", "44221", "Foothill Sports Medicine to Respiratory Care"),
         ("college_of_the_canyons", "17748", "44260", "Canyons Theatre Performance to Building Performance"),
         ("mt_san_antonio", "38095", "03057", "Mt. San Antonio Sports Medicine to Radiologic Technology"),
         ("mt_san_antonio", "38096", "03057", "Mt. San Antonio Occupational Therapy Aide to Radiologic Technology")]
for slug, a, b, name in FALSE:
    progs = records[slug]["programs"]
    check("live: no link joins " + name, a in progs and b in progs and not pair(slug, a, b)
          and not pair(slug, b, a, "comes_from") and not any(b in w for w in pathways(slug, a)))
HOLD = [("Cerritos ironworkers", "cerritos", "42158", ("36002", "36003", None)),
        ("American River ironworkers", "american_river", "12154", ("40617", "40618", "40619", "20126")),
        ("Santa Ana automotive", "santa_ana", "04209", ("40506", "39571", "46284")),
        ("De Anza automotive", "de_anza", "10117", ("41153", "23078", "45499")),
        ("Norco Construction Management", "norco", "38022", ("37676",)),
        ("Foothill Respiratory Therapy", "foothill", "06068", ("44221",)),
        ("Reedley Cybersecurity", "reedley", "45071", ("45164", "45165", "45408", "45409")),
        ("West Los Angeles Aviation", "west_los_angeles", "03313", ("08603", "08604", "44669")),
        ("Pasadena Gerontology", "pasadena_city", "33806", ("33744",)),
        ("Sacramento City Film", "sacramento_city", "18467", ("18468", "18469")),
        ("Moreno Valley Emergency Management", "moreno_valley", "41743", ("41738", "46215"))]
for name, slug, degree, stops in HOLD:
    check("live: the pathway holds: " + name, [set(w) >= set(stops) for w in pathways(slug, degree)] == [True])
check("live: Moreno Valley's B.S. joins by its title, with no CIP to show, and the degree's page names it",
      any("46215" in w and "cip" not in w["46215"] for w in pathways("moreno_valley", "41743"))
      and "cip" not in (pair("moreno_valley", "41743", "46215") or {"cip": 1}) and bool(pair("moreno_valley", "46215", "41743", "comes_from")))
REACH = [(d["slug"], a["control_number"], b) for d in real.values() for w in d["pathways"] for b in w["stops"] if b["level"] == "bachelor"
         for a in w["stops"] if a["level"] == "associate" and B.leads_agree(a["title"], b["title"])]
check("live: every bachelor's that a pathway reaches is on its degree's own page, and the degree on the bachelor's",
      len(REACH) >= 40 and all(pair(s, a, b["control_number"]) and (not b["control_number"] or pair(s, b["control_number"], a, "comes_from"))
                               for s, a, b in REACH))
AV = pair("antelope_valley", "19460", "02149") or {}
check("live: Antelope Valley's electronics certificate and degree are linked, whichever way a code is spaced",
      [AV.get(k) for k in ("kind", "shared", "of")] == ["contains", 13, 13])
check("live: only a hand entry says a bachelor's takes the credit in",
      [(d["slug"], e["pathway"]) for d in real.values() for w in d["pathways"] for e in w["stops"] if e.get("carries")]
      == [("cerritos", "cerritos-field-ironworker-bs")])
stops = [(d["slug"], w, e) for d in real.values() for w in d["pathways"] for e in w["stops"]]
certs = [(w, e) for _, w, e in stops if e["level"] == "certificate"]
check("live: every certificate stop says which degree it leads into, and all but a few their N of M",
      all(e.get("into") in {x["control_number"] for x in w["stops"]} and ("counts" in e) == ("asks" in e)
          and 0 <= e.get("counts", 0) <= e.get("asks", 0) for w, e in certs)
      and sum(1 for _, e in certs if "asks" not in e) * 30 < len(certs))
# Pierce's 20-unit certificate is the tail of a list whose first page is not in the record; the degree Sacramento City's
# certificate leads into opens "partial; table begins before page 275"; the degree Imperial Valley's electricians lead
# into prints 32 units over the 28 its courses carry, and the lost row is likely ELTT 104.
check("live: a stop states no N of M where a record prints units that none of its lists accounts for", all(
    [("into" in w[k], "asks" in w[k]) for w in pathways(s, k)] == [(True, False)]
    for s, k in (("los_angeles_pierce", "10726"), ("sacramento_city", "23009"), ("imperial_valley", "21466"))))
joined = collections.Counter((s, e["control_number"]) for s, _, e in stops if e["level"] != "bachelor")
check("live: a program below the bachelor's stands in one pathway", max(joined.values()) == 1)
search = B.search_doc(records, real)
once = collections.Counter((r[0], e[1]) for r in search["rows"] for e in r[3])
check("live: search.json lists every program with a record, each once", max(once.values()) == 1
      and {(search["colleges"][c], k) for c, k in once} >= {(c["college"], k) for c in records.values() for k in c["programs"]})
files = B.folder(real, real_index, search)
here = os.path.join(ROOT, B.OUT_DIR)
check("live: the committed files are current", sorted(os.listdir(here)) == sorted(os.path.basename(p) for p in files)
      and all(open(os.path.join(ROOT, p), encoding="utf-8").read() == t for p, t in files.items()))

print("%d/%d passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
