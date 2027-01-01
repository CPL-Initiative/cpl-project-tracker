#!/usr/bin/env python3
"""course_key.py: the one course-code key the Commons counts match courses on (S761, PR 1 of COBIx's "stale notes
must not hide loaded records" plan; the sweep's finding 1, kb/reports/hidden_blockers_sky_sweep_2026-12-01.md).

WHY. coci_program_courses and course_outcomes spell one course two ways: Solano's Active programs list ACCT 1, ACCT 2
and ACCT 50 and its outlines ACCT 001, ACCT 002 and ACCT 050; West Valley's ACCT 10 against ACCT010. The key of
d-course-key-normalized-s648 (upper case, spaces and hyphens removed) left about 4,700 loaded SLO courses and 4,200
objective courses counted as missing, and a scheduler that re-queued those colleges every night.

THE KEY, two steps:
  raw   upper case with spaces and hyphens removed (d-course-key-normalized-s648): "ANTH C141" and "ANTHC 141" are one
        course. A period inside the subject goes too (S881): MUS.100 is MUS 100, and AQUA 109.1 keeps its point.
  fold  leading zeros dropped in each numeric run: ACCT001 -> ACCT1, ACCT010 -> ACCT10, ACCT000 -> ACCT0. A run that
        follows a decimal point keeps its zeros (1.05 is not 1.5).
A key folds only where the fold is unambiguous. Where two distinct raw keys at one college fold to the same key in
one source (the Active course list, or the outlines on file), both keep their raw key, so the two courses stay apart
and match only exactly (85 Active key pairs collide live on 2026-12-01). The SQL below mirrors this, so the harvest
row, the Commons counts and the scheduler gap read one key. This supersedes d-course-key-normalized-s648.

A PROGRAM-RECORD PREFIX (S866n, 2026-12-23; hunt-courses-palomar-coci-prefix-codes-counted-missing-s866n).
Palomar's program records spell a code with a prefix its outlines do not print: AP for apprenticeship (AP AC 701 is
the outline AC 701), N for noncredit (N ESL 901 is ESL 901) and NAP (NAPPRE901 is PRE 901). 130 Active-program
courses held SLO rows and were counted as lacking them (live read 2026-12-23T09:18Z: AP 92, N 30, NAP 8; the same
read found the shape at no other college). prefix_aliases() joins such a code to its outline, and only when every
one of these holds, so it never moves a code that is a course of its own on an Active program or in the outlines
(one gap is left open on purpose: N MATH 15 would join a credit MATH 15 that holds an outline and sits on no
Active program; no such pair is live at Palomar, where every N target is a noncredit outline, second read of #5339):
  - the college is listed in PROGRAM_CODE_PREFIXES (the rule is the college's, never statewide);
  - no outline carries the full code;
  - an outline carries the code without the prefix (the longest listed prefix that fits wins);
  - no Active-program course carries the code without the prefix as its own code;
  - no second program code lands on the same outline (then neither moves).
It runs on the finished keys, after the fold, and PREFIX_SQL below mirrors it for the harvest row.

A RENAMED COURSE (S878n, 2026-12-25; hunt-courses-active-programs-name-renumbered-codes). A catalog year can rename
a course (Diablo Valley's 2026-2027 catalog moved BIOSC 116 to BIOL 116 and ECON 220 to ECON C2002) while the state's
course list for an Active program still names the old code. The outline, and its SLOs, are on file under the new
code, so the old code counted as lacking them (live read 2026-12-25T09:42Z: 20 at Diablo Valley). The pairs come from
kb/reference/elumen_renamed_course_pages.json, each read from the college's own course page ("Formerly BIOSC-116");
none is typed here and none comes from a title match. renamed_credits() credits an Active-program course when:
  - the file lists it as an old code at that college (the rule is the college's, never statewide);
  - it holds no row of that kind under its own code;
  - a row of that kind is on file under the new code the file pairs it with.
It credits; it moves nothing: the Active course list keeps both codes, so the count of Active courses is unchanged,
and a college's count of courses with SLOs on file (off the Active list) is unchanged too. RENAMED_SQL mirrors it.

A FAMILY OUTLINE (S881, 2026-12-31). A college can write one outline for a family of courses and print their letters
together: Chaffey's GEOG 16ABC, Field Geography: Mountains, is the outline of GEOG 16A, GEOG 16B and GEOG 16C, which its
Active programs list one by one. family_names() says which courses such an outline is for, each of these holding:
  - the code ends in two or more letters in alphabetical order, right after the number (AB, BC, ABCD);
  - the joined code is not itself a course on an Active program (El Camino's PE 106ABC is one course);
  - the course is on one of the college's Active programs;
  - its title in the state's file is the outline's own, word for word. West Valley's MATH 003BC, Just-in-Time Support
    for Calculus and Analytical Geometry II, is not the outline of MATH 3B, Calculus and Analytical Geometry.
It is a rule, not a count: kb/_course_outcomes_load.py files the outline under each such course (family_rows), so the
counts, the queue and every page find it by the course's own code, and nothing here needs a second key for it.

A RENAMED OUTLINE (S881, 2027-01-01). A college renames a subject and its outlines follow at once, while the course list
behind the Active programs keeps the older code: Riverside City College's HIS 2 stands there and its outline is on file as
HIST 2, World History since 1500. renamed_evidence() says whether an outline is an Active-program course's own, and on what:
  - its title is the state's title for the course, word for word, in every case;
  - "control_number": the state files the course's control number under the outline's code too, in its course list or its
    newer Program Course File. Where the two codes differ in punctuation alone (CSIS 211 and CS/IS 211), the program file's
    spelling proves nothing, because it drops every mark, so no other control number may stand under the outline's code;
  - "title_and_number": the state's two files hold the outline's code for no course at the college, so no control number can
    speak; the number is the same (or the new code is a common course number); and the two subjects are one name spelled two
    ways (DANC and DANCE), or control numbers at the college moved from the one to the other, or the code is the outline's with
    a prefix PROGRAM_CODE_PREFIXES lists. No number and title may stand at the college under both subjects as two courses,
    only one of the college's outlines may fit the course, and only one of its courses the outline.
A control number that stands under the outline's code and is not the course's means another course, and nothing is filed: a
cross-listed pair (Mt. San Jacinto's LIT 207 and ENGL 207) and a noncredit twin (Canyons' NCMEA 208 and MEA 208) share a title
and a number and are two courses.
renamed_otherwise() is asked of a pair those two do not prove, so it changes nothing they file. It holds three proofs more:
  - "common_number": the college gave the course a statewide common course number, and the common title came with it. The
    state's two files hold both codes under one control number (Bakersfield's ANTH B1, Physical Anthropology, and ANTH C1001,
    Introduction to Biological Anthropology), and the outline prints the common title, the state's for the college, or none.
    The state's own list says which codes are common numbers, for MUSI C2161 is MUSIC 2161; the control number an outline
    prints is never the proof. Under any other new code a changed title proves nothing, for one control number can carry two
    courses (Los Angeles Harbor's HUMAN 2, Studies in Selected Cultures, and HUMAN 8, Great Women in the Humanities);
  - "college_page": a public page of the college shows the rename (Coastline's page for CHEM C180C prints Formerly CHEM C180;
    RENAME_FILES in kb/_course_outcomes_load.py names the files), no state file gives the new code to another control number,
    and the outline prints the state's title for the course, the page's for the new code, or none;
  - "mis_course_file": the two files hold the outline's code for no course at the college, the fall 2025 MIS course file holds
    it under the course's control number (Victor Valley's KIN 1401 is KIN 101 there), and the title is the state's.
None of the three gives a course under its common number the outline of the local code it replaced (Grossmont's ENGL C1002 and
ENGL 122): the common course came after that outline.
Like family_names() it is a rule, not a count: kb/_course_outcomes_load.py files the rows
(renamed_rows), so RENAMED_SQL and renamed_credits() stay for the pages the college itself prints "Formerly" on.

ONE TITLE, TWO COURSES (S881, 2027-01-01). A college teaches one course for credit and without (San Joaquin Delta's ELECT 12 and
ELECT 112, Solid State Devices), lists one under two subjects (College of Marin's BIOL 108A and BEHS 103, Human Sexuality), or
renumbers one (El Camino's BUS 11 is BUS 126 in its catalog), and writes its outline once. A course that lacks SLOs or objectives
takes them from the college's outline of the same title. Nothing proves the two are one course, so the rule is a measure: of the
pairs of one title at one college where both codes hold an outline of their own, SAME_TITLE_PAIRS counts how many print the same
list. same_title_class() sorts a pair by its two subjects and its two units. A class loads at 75 percent or more
(same_title_confidence); levels (Ballet A and B: one subject, the same units) print one list 12 times in 100 and never load.
Within one subject at the same units one thing more can speak: renumbered() asks the college's program pages on file
(kb/program_requirements_college), read from its current catalog, whether the old number is gone and the new one stands in its
place.

Guard: tests/loaded_outranks_notes_test.py, tests/queue_status_test.py for the SQL, tests/renamed_outline_test.py for the
renamed outlines, tests/same_title_outline_test.py for the last.
"""
from __future__ import annotations

import json
import os
import re

RAW_RE = re.compile(r"[\s\-]+")
FOLD_RE = re.compile(r"(^|[^0-9.])0+([0-9])")
# The same two steps in Postgres. FOLD_PATTERN is one string for both engines; tests pin the Python regex to it.
FOLD_PATTERN = r"(^|[^0-9.])0+([0-9])"
# A period inside the subject is spelling too: the state's list prints San Mateo's Music courses as MUS.100 and its P.E. as
# P.E.102, and the college's outlines print MUS 100 and P.E. 102 (S881: 74 of San Mateo's Active courses, 65 of Skyline's
# and 42 of Cañada's are listed so, and a course on file under MUS 100 counted as lacking its outcomes). A period in the
# number stays: AQUA 109.1 and AQUA 109 are two courses.
DOTTED_SUBJECT = "^([A-Z]+)\\.([A-Z]*)\\.?([A-Z]*)\\.?"
DOTTED_RE = re.compile(DOTTED_SUBJECT)
COURSE_KEY_SQL = "regexp_replace(upper(regexp_replace(%s, '[\\s-]+', '', 'g')), '" + DOTTED_SUBJECT + "', '\\1\\2\\3')"
FOLD_SQL = "regexp_replace(%s, '" + FOLD_PATTERN + "', '\\1\\2', 'g')"


def raw_key(code) -> str | None:
    """Upper case; spaces, hyphens and a subject's periods removed; None for an empty code."""
    c = DOTTED_RE.sub(r"\1\2\3", RAW_RE.sub("", str(code or "")).upper())
    return c or None


def fold(raw: str | None) -> str | None:
    """Leading zeros dropped in each numeric run that does not follow a decimal point."""
    return FOLD_RE.sub(r"\1\2", raw) if raw else raw


def ambiguous(*code_sets) -> set:
    """The folded keys two distinct raw keys share inside any one of the given sets (one set per source)."""
    out = set()
    for codes in code_sets:
        seen: dict[str, str] = {}
        for r in codes:
            if not r:
                continue
            f = fold(r)
            if f in seen and seen[f] != r:
                out.add(f)
            seen.setdefault(f, r)
    return out


class Keyer:
    """One college's key: fold, unless the folded key is ambiguous at that college, then the raw key."""

    def __init__(self, *code_sets):
        self.ambiguous = ambiguous(*code_sets)

    def key(self, raw: str | None) -> str | None:
        if not raw:
            return None
        f = fold(raw)
        return raw if f in self.ambiguous else f


# The colleges whose program records print a prefix their outlines leave out, and the prefixes (see the docstring).
PROGRAM_CODE_PREFIXES = {"Palomar College": ("NAP", "AP", "N")}


def prefixes_for(names) -> tuple:
    """The prefixes of the first listed college among the given names (a college's names in the live tables)."""
    for n in names or ():
        if n in PROGRAM_CODE_PREFIXES:
            return tuple(sorted(PROGRAM_CODE_PREFIXES[n], key=lambda p: (-len(p), p)))
    return ()


def prefix_aliases(names, courses: set, outlines: set) -> dict:
    """{program-record key: the outline key it joins} for one college, on finished keys (Keyer.key's output).

    courses: the Active-program course keys; outlines: every key an outline row is live under (SLOs and objectives).
    Empty for a college PROGRAM_CODE_PREFIXES does not list."""
    out: dict[str, str] = {}
    for k in sorted(courses - outlines):
        for pre in prefixes_for(names):
            rest = k[len(pre):]
            if k.startswith(pre) and rest and rest in outlines and rest not in courses:
                out[k] = rest
                break
    landed: dict[str, int] = {}
    for rest in out.values():
        landed[rest] = landed.get(rest, 0) + 1
    return {k: rest for k, rest in out.items() if landed[rest] == 1}


# The letters a family outline's code ends in (see the docstring).
FAMILY_RE = re.compile(r"^(.*[0-9])([A-Z]{2,8})$")


def family_members(code) -> list:
    """The courses a family code names, spelled as the code is: "GEOG 16ABC" gives GEOG 16A, GEOG 16B and GEOG 16C.
    Empty for any other code, one whose last letters are not in alphabetical order among them (ANTH C1200HL)."""
    m = FAMILY_RE.match(str(code or "").strip().upper())
    if not m or any(ord(b) - ord(a) != 1 for a, b in zip(m[2], m[2][1:])):
        return []
    return [m[1] + letter for letter in m[2]]


def title_words(title) -> str:
    """A title's words in their order, capitals and punctuation aside ("&" reads as "and")."""
    return " ".join(re.findall(r"[a-z0-9]+", str(title or "").lower().replace("&", " and ")))


def same_title(a, b) -> bool:
    """The same words in the same order (title_words)."""
    return bool(title_words(a)) and title_words(a) == title_words(b)


def family_names(code, title, active: dict) -> tuple[list, list]:
    """(the courses a family outline is for, the courses it names whose title is another one), at one college.

    active: {course key: the state's titles for it} of the courses on the college's Active programs. A course the letters
    name that is on no Active program is in neither list."""
    named = [] if fold(raw_key(code)) in active else [c for c in family_members(code) if fold(raw_key(c)) in active]
    same = [c for c in named if any(same_title(title, t) for t in active[fold(raw_key(c))])]
    return same, [c for c in named if c not in same]


# A renamed outline (see the docstring). `state` is one college's view of the state's two files, built by
# kb/_course_outcomes_load.py (_state_codes):
#   active    {course key: {control number: title}}   the courses on its Active programs, as the live list spells them
#   printed   {course key: the code as that list spells it}
#   stands    {state_spelling: {control number: title}}   every code either file gives a course at the college
#   exact     {course key: {control numbers}}   the course list's own spelling, marks kept
#   moves     {(subject, new subject): {control numbers}}   the codes that changed between the two files, number kept
#   twins     {frozenset of two subjects}   the subjects one number and title stand under as two courses
#   reported  {state_spelling: {control number: title}}   the codes neither file holds, as the fall 2025 MIS course file does
#   pages     {(course key, state_spelling): title}   the new code, and its title, on the college's page that shows the rename
#   common    {state_spelling: title}   the statewide common course numbers (AB 1111), from the state's own list
CONTROL_NUMBER, TITLE_AND_NUMBER = "control_number", "title_and_number"
COMMON_NUMBER, COLLEGE_PAGE, MIS_FILE = "common_number", "college_page", "mis_course_file"
PROOFS = (CONTROL_NUMBER, TITLE_AND_NUMBER, COMMON_NUMBER, COLLEGE_PAGE, MIS_FILE)     # in the order they speak
COMMON_NUMBER_RE = re.compile(r"C\d{4}[A-Z]{0,2}$")


def state_spelling(code) -> str:
    """A code as the state's Program Course File spells it: letters and digits alone ("F/TV 2A" and "FTV2A" read FTV2A)."""
    return re.sub(r"[^A-Z0-9]", "", fold(raw_key(code)) or "")


def subject_and_number(code) -> tuple[str, str]:
    """("HIST", "2") for "HIST 002": the letters before the first digit, and the rest. A code with no digit has no number."""
    s = state_spelling(code)
    m = re.search(r"\d", s)
    return (s[:m.start()], s[m.start():]) if m else (s, "")


def one_subject_two_ways(a: str, b: str) -> bool:
    """One subject code spelled two ways: the same first letter, and the shorter one's letters stand in the longer one's in
    order (DANC in DANCE, CDEV in CHDEV). LIT and ENGL are two subjects."""
    short, long_ = sorted((a, b), key=len)
    rest = iter(long_)
    return len(short) > 1 and short[0] == long_[0] and all(x in rest for x in short)


def renamed_evidence(course, outline, title, state: dict, prefixes=()) -> tuple[str | None, str]:
    """(the evidence that the outline is the Active-program course's own, or None, and the reason when none)."""
    key, spelled = fold(raw_key(course)), state_spelling(outline)
    mine = state["active"].get(key) or {}
    if not spelled or not any(same_title(title, t) for t in mine.values()):
        return None, "the titles differ"
    there = state["stands"].get(spelled) or {}
    others = {c: t for c, t in there.items() if c not in mine}
    if set(mine) & set(there):
        if state_spelling(course) == spelled and state["exact"].get(fold(raw_key(outline)), set()) - set(mine):
            return None, "the outline's code is another course's, by its control number"
        if any(not same_title(title, t) for t in others.values()):
            return None, "the state gives the outline's code to a course of another title too"
        return CONTROL_NUMBER, ""
    if others:
        return None, "the outline's code is another course's, by its control number"
    (a, n), (b, m) = subject_and_number(course), subject_and_number(outline)
    if any(a.startswith(p) for p in prefixes):     # a prefixed code is the code without the prefix, and no other
        if n == m and any(a == p + b for p in prefixes):
            return TITLE_AND_NUMBER, ""
        return None, "the code without its prefix is another one"
    common = COMMON_NUMBER_RE.search(spelled)
    if common:                                     # ECON C2001: the C belongs to the number
        b = spelled[:common.start()]
    elif not n or n != m:
        return None, "the numbers differ, and the state names the outline's code nowhere"
    if a != b and frozenset((a, b)) in state["twins"]:
        return None, "the college has the two subjects side by side, one number and title as two courses"
    if a == b or one_subject_two_ways(a, b) or state["moves"].get((a, b)):
        return TITLE_AND_NUMBER, ""
    return None, "the subjects differ, and no control number shows a move from one to the other"


def renamed_otherwise(course, outline, title, state: dict) -> tuple[str | None, str]:
    """(the proof that the outline is the course's own, asked where renamed_evidence() finds none, or None, and the reason
    when none; no reason where none of the three knows the pair)."""
    key, spelled, words = fold(raw_key(course)), state_spelling(outline), title_words(title)
    if state_spelling(course) in state["common"]:
        return None, ""
    mine, there = state["active"].get(key) or {}, state["stands"].get(spelled) or {}
    old, page = state["reported"].get(spelled) or {}, state["pages"].get((key, spelled))
    its_own, both, why = any(same_title(title, t) for t in mine.values()), set(mine) & set(there), ""
    if both and spelled in state["common"]:
        titles = {title_words(t) for t in [state["common"][spelled], *(there[c] for c in both)]}
        if {title_words(t) for t in there.values()} | ({words} if words else set()) <= titles:
            return COMMON_NUMBER, ""
        why = "the state files the course under the common course number, and a title there or the outline's is another"
    if page is not None:
        if (set(there) | set(old)) - set(mine):
            return None, "the outline's code is another course's, by its control number"
        if not words or its_own or same_title(title, page):
            return COLLEGE_PAGE, ""
        why = "a page of the college shows the rename, and the outline prints another title"
    if its_own and set(mine) & set(old):
        if all(c in mine or same_title(title, t) for c, t in old.items()):
            return MIS_FILE, ""
        why = "the MIS course file gives the outline's code to a course of another title too"
    return None, why


def renamed_names(outlines, have: set, state: dict, prefixes=()) -> tuple[list, list]:
    """([(course, outline, evidence)], [(course, outline, why not)]) at one college, for its outlines [(code, title)], each
    course as the live list spells it. have: the course keys that hold an outline of their own; they are not asked.

    One outline is proven, or none: where title_and_number fits two outlines of a course, or two courses of an outline,
    neither is filed; a control number speaks before it, and the proofs of renamed_otherwise() after it, in PROOFS' order."""
    by_title, by_control, by_page = {}, {}, {}
    for key, mine in state["active"].items():
        if key not in have:
            for control, t in mine.items():
                by_title.setdefault(title_words(t), set()).add(key)
                by_control.setdefault(control, set()).add(key)
    for key, spelled in state["pages"]:
        if key in state["active"] and key not in have:
            by_page.setdefault(spelled, set()).add(key)
    best, refused = {}, {}      # one code can be on file under two titles, or under none: the strongest of its rows speaks
    for code, title in outlines:
        words, spelled = title_words(title), state_spelling(code)
        named = by_page.get(spelled, set()) | (by_title.get(words, set()) if words else set())
        if spelled in state["common"]:
            named = named.union(*(by_control.get(c, ()) for c in state["stands"].get(spelled, ())))
        for key in sorted(named):
            pair = (key, fold(raw_key(code)))
            if pair[0] == pair[1]:
                continue
            how, why = renamed_evidence(key, code, title, state, prefixes)
            if not how:
                how, besides = renamed_otherwise(key, code, title, state)
                why = besides or why
            if how:
                best[pair] = min(best.get(pair, (PROOFS.index(how), code)), (PROOFS.index(how), code))
            else:
                refused.setdefault(pair, (key, code, why))
    fits, no = {how: [] for how in PROOFS}, [x for pair, x in refused.items() if pair not in best]
    for (key, _), (i, code) in best.items():
        fits[PROOFS[i]].append((key, code, PROOFS[i]))
    out = []
    for how in PROOFS:
        settled = {c for c, _, _ in out}
        mine = [x for x in fits[how] if x[0] not in settled]
        for x in mine:
            alone = sum(1 for y in mine if y[0] == x[0]) == 1 and (
                how != TITLE_AND_NUMBER or sum(1 for y in mine if y[1] == x[1]) == 1)
            (out.append(x) if alone else no.append((x[0], x[1], "two outlines or two courses fit, and none is proven")))
    printed = state["printed"]
    return [(printed[c], o, how) for c, o, how in out], [(printed[c], o, why) for c, o, why in no]


# One title, two courses (see the docstring). The classes of a pair, by its two subjects and its two units; 0 units is noncredit.
OTHER_SUBJECT, SAME_SUBJECT = "another_subject", "same_subject"
SAME_UNITS, CREDIT_AND_NONCREDIT, BOTH_NONCREDIT = "same_units", "credit_and_noncredit", "both_noncredit"
OTHER_UNITS, UNITS_UNKNOWN = "other_units", "units_not_on_file"
LEVELS = (SAME_SUBJECT, SAME_UNITS)      # Ballet A and Ballet B, and a course its college renumbered: renumbered() tells them apart
NEAR_EQUAL = 0.8                         # two lists are one where this share of their lines is equal
LOADS_AT = 75                            # the percentage of near-equal pairs a class needs
# (subject, units, whether the two numbers are equal): (near-equal pairs, pairs), SLO lists and then objective lists. Every pair
# of courses of one college and one title where both hold an outline of their own: 4,784 pairs, the live table of 2027-01-01
# 15:51Z, by same_title_pairs(), each course's units from the files _course_units() in kb/_course_outcomes_load.py reads.
SAME_TITLE_PAIRS = {
    (OTHER_SUBJECT, SAME_UNITS, True): ((712, 857), (669, 771)),
    (OTHER_SUBJECT, SAME_UNITS, False): ((147, 222), (130, 185)),
    (OTHER_SUBJECT, CREDIT_AND_NONCREDIT, True): ((81, 99), (131, 148)),
    (OTHER_SUBJECT, CREDIT_AND_NONCREDIT, False): ((23, 47), (29, 49)),
    (OTHER_SUBJECT, BOTH_NONCREDIT, True): ((11, 12), (11, 12)),
    (OTHER_SUBJECT, OTHER_UNITS, True): ((3, 9), (4, 8)),
    (OTHER_SUBJECT, OTHER_UNITS, False): ((4, 40), (3, 37)),
    (OTHER_SUBJECT, UNITS_UNKNOWN, True): ((4, 4), (4, 4)),
    (OTHER_SUBJECT, UNITS_UNKNOWN, False): ((2, 2), (2, 2)),
    (SAME_SUBJECT, SAME_UNITS, False): ((51, 411), (37, 318)),
    (SAME_SUBJECT, CREDIT_AND_NONCREDIT, False): ((488, 634), (466, 577)),
    (SAME_SUBJECT, BOTH_NONCREDIT, False): ((1, 7), (0, 7)),
    (SAME_SUBJECT, OTHER_UNITS, False): ((67, 164), (86, 156)),
    (SAME_SUBJECT, UNITS_UNKNOWN, False): ((1, 2), (0, 0)),
}


def same_title_class(a, b, units_a, units_b, common=()) -> tuple[str, str, bool]:
    """(the subjects, the units, whether the numbers are equal) of two codes of one title. units: None where no file says."""
    (x, n), (y, m) = (_subject_and_number(c, common) for c in (a, b))
    if units_a is None or units_b is None:
        units = UNITS_UNKNOWN
    elif not units_a or not units_b:
        units = CREDIT_AND_NONCREDIT if units_a or units_b else BOTH_NONCREDIT
    else:
        units = SAME_UNITS if units_a == units_b else OTHER_UNITS
    return (SAME_SUBJECT if x == y else OTHER_SUBJECT), units, n == m


def _subject_and_number(code, common=()) -> tuple[str, str]:
    """subject_and_number(), where the C of a statewide common number belongs to the number (COMM C1004 is COMM)."""
    s = state_spelling(code)
    if s in common:
        at = COMMON_NUMBER_RE.search(s).start()
        return s[:at], s[at:]
    return subject_and_number(code)


def same_title_pairs(pairs, common=()) -> dict:
    """SAME_TITLE_PAIRS' form, from [(code, code, units, units, kind, share of equal lines)]."""
    out: dict[tuple, list] = {}
    for a, b, units_a, units_b, kind, share in pairs:
        n = out.setdefault(same_title_class(a, b, units_a, units_b, common), [[0, 0], [0, 0]])[kind != "slo"]
        n[0] += share >= NEAR_EQUAL
        n[1] += 1
    return {k: tuple(tuple(x) for x in v) for k, v in out.items()}


def _percent(table: dict, wanted) -> float | None:
    cells = [n for k, v in table.items() if wanted(k) for n in v]
    return 100 * sum(n[0] for n in cells) / sum(n[1] for n in cells) if sum(n[1] for n in cells) else None


def same_title_percent(subject, units, equal_numbers=None, table=None) -> float | None:
    """The percentage of near-equal pairs in a class, SLO and objective lists together; equal_numbers: of its pairs with equal
    numbers, or with different ones, alone. Where no file holds a course's units the pair can be of any class, so the whole of
    its subject side speaks."""
    return _percent(SAME_TITLE_PAIRS if table is None else table, lambda k: k[0] == subject and (
        units == UNITS_UNKNOWN or k[1] == units) and equal_numbers in (None, k[2]))


def same_title_confidence(subject, units, equal_numbers, table=None) -> int | None:
    """A pair's 0-100 confidence, or None where its class does not load: the class's percentage less 15, rounded down to a 5.
    Where the pairs whose numbers differ (or are equal) do worse than their class, their own percentage speaks."""
    whole = same_title_percent(subject, units, None, table)
    if (subject, units) == LEVELS or whole is None or whole < LOADS_AT:
        return None
    part = same_title_percent(subject, units, equal_numbers, table)
    return int((min(whole, whole if part is None else part) - 15) // 5 * 5)


def renumbered(old, new, programs) -> bool:
    """Whether the college's current catalog has the new number in the old one's place. programs: [(the course keys a program's
    page prints, the keys the state lists on that program and the page does not print)]. One page at least prints the new number
    where the state lists the old, and no page prints the old one."""
    old, new = fold(raw_key(old)), fold(raw_key(new))
    return any(new in prints and old in lacks for prints, lacks in programs) and not any(old in prints for prints, _ in programs)


def _prefix_values() -> str:
    return ", ".join("('%s', '%s')" % (c.replace("'", "''"), p) for c in sorted(PROGRAM_CODE_PREFIXES)
                     for p in PROGRAM_CODE_PREFIXES[c])


# prefix_aliases() in Postgres, as three CTEs over two the caller already holds: `crs` (college, code_key: the
# Active-program course keys) and `outl` (college, code_key: every outline key). `crk` is `crs` with each joined
# code under its outline's key; match outlines against `crk`. `crk` is materialized so the match hashes on both
# columns: inlined, the planner joined on college alone and the harvest row took 49 seconds (measured 2026-12-23).
PREFIX_SQL = """pfx(college, pre) as (values """ + _prefix_values() + """),
ali as (select distinct on (c.college, c.code_key) c.college, c.code_key, substr(c.code_key, length(x.pre) + 1) rest
        from crs c join pfx x on x.college = c.college and left(c.code_key, length(x.pre)) = x.pre
        where length(c.code_key) > length(x.pre)
          and not exists (select 1 from outl o where o.college = c.college and o.code_key = c.code_key)
          and exists (select 1 from outl o where o.college = c.college
                      and o.code_key = substr(c.code_key, length(x.pre) + 1))
          and not exists (select 1 from crs c2 where c2.college = c.college
                          and c2.code_key = substr(c.code_key, length(x.pre) + 1))
        order by c.college, c.code_key, length(x.pre) desc),
crk as materialized (select c.college, coalesce(a.rest, c.code_key) code_key from crs c
        left join (select * from ali a1 where (select count(*) from ali a2
                                               where a2.college = a1.college and a2.rest = a1.rest) = 1) a
          on a.college = c.college and a.code_key = c.code_key)"""


# The renamed course pages (see the docstring). One file, read here for the Python count and the SQL alike.
RENAMED_PAGES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "reference", "elumen_renamed_course_pages.json")


def _variants(code) -> tuple:
    """A code's raw key and its folded key (one entry when they are equal): a college's finished key is one of them."""
    r = raw_key(code)
    return tuple(dict.fromkeys(k for k in (r, fold(r)) if k))


def renamed_pairs(path: str = "") -> dict:
    """{college name: {old key: {new keys}}} from the renamed-pages file, each code under its raw and folded key.
    An entry with no "college" name, or a page with no page_code, gives no pair. The file must parse: a broken file
    fails here, it never reads as no pairs."""
    with open(path or RENAMED_PAGES, encoding="utf-8") as f:
        doc = json.load(f)
    out: dict[str, dict[str, set]] = {}
    for entry in (doc.get("colleges") or {}).values():
        name = (entry.get("college") or "").strip()
        if not name:
            continue
        for old, page in (entry.get("pages") or {}).items():
            news = _variants((page or {}).get("page_code"))
            for o in _variants(old):
                if news and o not in news:
                    out.setdefault(name, {}).setdefault(o, set()).update(news)
    return out


def renamed_credits(names, courses: set, have: set, pairs: dict | None = None) -> set:
    """The Active-program course keys to credit for one college and one kind of outcome.

    courses: the Active-program course keys (finished keys); have: the keys that hold a row of that kind. A course
    is credited when the file lists it as an old code at one of the college's names, it is not in `have`, and a new
    code the file pairs it with is."""
    pairs = renamed_pairs() if pairs is None else pairs
    out = set()
    for n in names or ():
        for old, news in (pairs.get(n) or {}).items():
            if old in courses and old not in have and news & have:
                out.add(old)
    return out


def _renamed_values() -> str:
    rows = sorted({(c, o, n) for c, by in renamed_pairs().items() for o, news in by.items() for n in news})
    if not rows:
        return "(select null::text college, null::text old, null::text new where false)"
    return "(values " + ", ".join("('%s', '%s', '%s')" % tuple(x.replace("'", "''") for x in r) for r in rows) + ")"


# renamed_credits() in Postgres, for SLOs, as two CTEs after PREFIX_SQL: `rnc` holds each Active-program key (`crk`)
# the file lists as an old code, with no SLO under its own key and one under a new key. Add its count to the match.
RENAMED_SQL = """ren(college, old, new) as """ + _renamed_values() + """,
rnc as (select distinct c.college, c.code_key from crk c join ren r on r.college = c.college and r.old = c.code_key
        where not exists (select 1 from slo s where s.college = c.college and s.code_key = c.code_key)
          and exists (select 1 from slo s where s.college = r.college and s.code_key = r.new))"""
