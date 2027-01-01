#!/usr/bin/env python3
"""course_key.py: the one course-code key the Commons counts match courses on (S761, PR 1 of COBIx's "stale notes
must not hide loaded records" plan; the sweep's finding 1, kb/reports/hidden_blockers_sky_sweep_2026-12-01.md).

WHY. coci_program_courses and course_outcomes spell one course two ways: Solano's Active programs list ACCT 1, ACCT 2
and ACCT 50 and its outlines ACCT 001, ACCT 002 and ACCT 050; West Valley's ACCT 10 against ACCT010. The key of
d-course-key-normalized-s648 (upper case, spaces and hyphens removed) left about 4,700 loaded SLO courses and 4,200
objective courses counted as missing, and a scheduler that re-queued those colleges every night.

THE KEY, two steps:
  raw   upper case with spaces and hyphens removed (d-course-key-normalized-s648, unchanged): "ANTH C141" and
        "ANTHC 141" are one course.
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
three files, and none is typed here or comes from a title match:
  - kb/reference/elumen_renamed_course_pages.json, each read from the college's own course page ("Formerly BIOSC-116");
  - kb/reference/renamed_course_codes_rccd_reedley.json, whose matched rows each name the district's or the college's
    public page that shows the rename (Riverside City, Moreno Valley, Norco and Reedley, 99 rows; AHS 1 is ARTH C1100);
  - kb/reference/renamed_course_codes_coastline.json, in the same form, from Coastline's course pages (CHEM C180 and its
    laboratory CHEM C180L are CHEM C180C).
renamed_credits() credits an Active-program course when:
  - a file lists it as an old code at that college (the rule is the college's, never statewide);
  - it holds no row of that kind under its own code;
  - a row of that kind is on file under the new code the file pairs it with.
It credits; it moves nothing: the Active course list keeps both codes, so the count of Active courses is unchanged,
and a college's count of courses with SLOs on file (off the Active list) is unchanged too. RENAMED_SQL mirrors it.
A credit leaves the course's own page empty, for a page finds the text by the code it prints. So a load also files the
new code's outline under each old code (listed_as() below, renamed_rows in kb/_course_outcomes_load.py, S881), and a
course that holds its own row needs no credit.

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

Guard: tests/loaded_outranks_notes_test.py, and tests/queue_status_test.py for the SQL.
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


def pointless(code) -> str:
    """The key as the State's Program Course File spells it, with no decimal point and no ampersand (Cerritos's A&P 200 is
    AP200 there); empty for an empty code."""
    return re.sub(r"[.&]", "", fold(raw_key(code)) or "")


# A common course number (AB 1111): ENGL C1000, ARTH C1100H, MATH C2210.
COMMON_NUMBER = re.compile(r"^[A-Z]{3,5}C[12]\d{3}[A-Z]{0,2}$")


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


def same_title(a, b) -> bool:
    """The same words in the same order, capitals and punctuation aside ("&" reads as "and")."""
    x, y = (re.findall(r"[a-z0-9]+", str(t or "").lower().replace("&", " and ")) for t in (a, b))
    return bool(x) and x == y


def family_names(code, title, active: dict) -> tuple[list, list]:
    """(the courses a family outline is for, the courses it names whose title is another one), at one college.

    active: {course key: the state's titles for it} of the courses on the college's Active programs. A course the letters
    name that is on no Active program is in neither list."""
    named = [] if fold(raw_key(code)) in active else [c for c in family_members(code) if fold(raw_key(c)) in active]
    same = [c for c in named if any(same_title(title, t) for t in active[fold(raw_key(c))])]
    return same, [c for c in named if c not in same]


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
_REFERENCE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "reference")
RENAMED_PAGES = os.path.join(_REFERENCE, "elumen_renamed_course_pages.json")
RENAMED_CROSSWALK = os.path.join(_REFERENCE, "renamed_course_codes_rccd_reedley.json")
RENAMED_COASTLINE = os.path.join(_REFERENCE, "renamed_course_codes_coastline.json")
RENAMED_FILES = (RENAMED_PAGES, RENAMED_CROSSWALK, RENAMED_COASTLINE)
RENAMED_BY_CONTROL = os.path.join(_REFERENCE, "renamed_course_codes_by_control_number.json")


def _variants(code) -> tuple:
    """A code's raw key and its folded key (one entry when they are equal): a college's finished key is one of them."""
    r = raw_key(code)
    return tuple(dict.fromkeys(k for k in (r, fold(r)) if k))


def _page_pairs(doc: dict):
    """(college, old code, new code) for each course page that prints the code it had before ("Formerly BIOSC-116")."""
    for entry in doc["colleges"].values():
        for old, page in (entry.get("pages") or {}).items():
            yield entry.get("college"), old, (page or {}).get("page_code")


def _crosswalk_pairs(doc: dict):
    """(college, old code, new code) for each matched row; a row with no public page that shows the rename gives none."""
    for r in doc["rows"]:
        if r.get("status") == "matched" and r.get("source_url"):
            yield r.get("college"), r.get("old_code"), r.get("new_code")


def _renamed_rows(path: str = ""):
    """(college, old code, new code), as printed, from every file of renamed courses, or from path alone. A row with no
    college or no new code gives none. Each file must parse and have a form this module knows: a broken file fails
    here, it never reads as no pairs."""
    for one in (path,) if path else RENAMED_FILES:
        with open(one, encoding="utf-8") as f:
            doc = json.load(f)
        form = _page_pairs if "colleges" in doc else _crosswalk_pairs if "rows" in doc else None
        if form is None:
            raise ValueError("%s holds neither course pages nor a crosswalk" % one)
        for name, old, new in form(doc):
            if (name or "").strip() and _variants(old) and _variants(new):
                yield name.strip(), old, new


def renamed_pairs(path: str = "") -> dict:
    """{college name: {old key: {new keys}}} from the files of renamed courses, each code under its raw and folded key.
    path reads one file alone."""
    out: dict[str, dict[str, set]] = {}
    for name, old, new in _renamed_rows(path):
        news = _variants(new)
        for o in _variants(old):
            if o not in news:
                out.setdefault(name, {}).setdefault(o, set()).update(news)
    return out


def listed_as(path: str = "") -> dict:
    """{college name: {new code's folded key: [the old codes a file pairs with it, as printed]}}: renamed_pairs() the other
    way round, for the load. One outline can stand for two old codes: Coastline's CHEM C180C, General Chemistry A, is
    the lecture CHEM C180 and its laboratory CHEM C180L."""
    out: dict[str, dict[str, list]] = {}
    for name, old, new in _renamed_rows(path):
        if fold(raw_key(old)) != fold(raw_key(new)):
            codes = out.setdefault(name, {}).setdefault(fold(raw_key(new)), [])
            if fold(raw_key(old)) not in {fold(raw_key(c)) for c in codes}:
                codes.append(old.strip())
    return out


def one_control_number(path: str = "") -> dict:
    """{college name: {other code's pointless key: [(the code our program pages show, (its title, the other title))]}}, from
    the State's own files (kb/_build_renamed_by_control_number.py): one control number, two codes. For the load alone. The
    counts read no pair from here, so a course counts once its text is on file under the code the pages show."""
    with open(path or RENAMED_BY_CONTROL, encoding="utf-8") as f:
        rows = json.load(f)["rows"]
    out: dict[str, dict[str, list]] = {}
    for r in rows:
        out.setdefault(r["college"], {}).setdefault(pointless(r["new"]), []).append((r["old"], (r["old_title"], r["new_title"])))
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
