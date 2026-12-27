#!/usr/bin/env python3
"""The courses of a certificate that count in a degree, read from the course lists of the two filed records.

WHY (Sam's CPL Pathways, 2026-12-27). kb/_build_program_ladders.py found every degree whose record lists a
certificate's courses, and the page said "Every course carries in". A list also says how many of its courses it takes.
Rio Hondo's certificate 38641 asks for four administration of justice courses. Corrections (03239) lists all four in
one place, "Plus 6 units selected from the following courses", so two of the four count there. Homeland Security
(36957) takes "a minimum of 9 units" from one list that holds them all, so three count. The transfer degree in
Administration of Justice (32591) lists them in a core and a choice of two, and its second choice also takes "Any
course not used above", so all four count.

N OF M. M is how many courses the certificate asks a student to take, which is fewer than it lists wherever it offers
a choice. N is the most of those courses that fill what the degree's own lists ask for. Both come from the best way
through the two programs: the options that lose the fewest courses, then the ones that ask for the fewest. An option of
the certificate that is cut short (below) is not read while another is whole: Ohlone 44383's film option names two of
its five courses. A rule that courses come from different areas is not read, so N is the most there can be. The other
courses may still count as electives toward the degree's units; the records do not say which, so nothing here claims
they do or do not.

A LIST'S ROOM. An all-required list takes each course it names, one course to a line ("A or B" is one line). A list
that asks for a number of courses takes that number. A list that asks for units takes courses until its units are
reached, or as many as fit the range it prints. A choice that prints no number takes the units the program's total
leaves (_fold). A recommended list asks for nothing, so nothing counts in it.

A COURSE is its code as the build compares codes, by letters and digits: a college prints AG 259A and AG259A. Its units
are the ones its own list prints, else the least another record of the college prints, else the state's course table
(`state`, read by the build), else 3.

NEVER A SHORTFALL THE RECORD CANNOT PROVE. Where the page leaves room no list accounts for, the room is given:
  leftover courses   "any course not used above", in a heading or in the reader's note, opens the earlier lists to
                     this one (Rio Hondo 32591). A note opens the list it names, to the lists it names: Ohlone 22938's
                     "unused Area 1-4 courses may also count toward Area 5" gives Area 4 nothing.
  units in common    A printed program total whose least is a whole course above everything the lists ask for is units
                     taken from any of them, and the total is their limit (Grossmont 19820: 18 units, with a course
                     each in business and economics). A short course in a list leaves more for the rest. A note that
                     calls the units general education closes this room (MiraCosta 07879). A degree that prints no
                     total for its major has what its 60 units leave after general education and electives (Cabrillo
                     10017: 18, over three lists of 3).
  a list cut short   An all-required list that prints a whole course more than the courses it names, in a program whose
                     total needs it (Cuesta 30452's General Business Concentration). A list that reaches its units by
                     taking a course again is whole (Canyons 41576, "each course may be taken 4 times"), and so, as far
                     as anyone can tell, is one whose courses print no units (Monterey 03653's academy).
  units, not a count A list read as "choose 1" whose printed units one course cannot carry (MiraCosta 15546, "Select at
                     least 9 elective units") is read by its units, unless its heading prints the count.
proven() and short_of_room() say whether the two records carry the count at all. A record can leave a whole course of
its units without a course: a list is missing from it (Sacramento City 12285 opens "partial; table begins before page
275"), a list is cut short (Imperial Valley 16809), or the page asks for units the lists do not place (City of San
Francisco 38267, "a minimum of 16 units" with no minimum on its electives). A certificate's M is not known from such a
record, and such a degree does not show that a course its lists do not name is left out. Nor is a shortfall stated
where the page says more than its lists do (_unlisted): a list takes courses it does not name (Cabrillo 12365, "or any
HSERV course"), two courses count as one choice (Cuyamaca 05051), or the page is cut and prints no total (Santiago
Canyon 11908). And a count that needs room the page does not plainly give proves nothing (_strict): the units no list
accounts for, unless the page says that they come from its lists (it does at Grossmont 19822, "from either category";
it does not at College of the Desert 13485), and leftover courses, where a note does not say which list takes them
(Fullerton 44959). Where a certificate's lists ask for more than its total, M is not known, and all_count() says whether
every one of the courses has a place.

Standard library only. The build that calls it: kb/_build_program_ladders.py. Test: tests/program_ladders_test.py.
"""
import collections
import heapq
import itertools
import math
import re

EPS = 1e-6
CHOICES = ("choose_courses", "choose_units")
ONE_COURSE = 3.0         # a course: the units of one that no source prints, and the least gap that is a course
SEARCH_LIMIT = 4000      # the placements tried for one pair; the most any has needed is 1,487 (2026-12-27)
WAYS_LIMIT = 400         # the ways through one program's options

WORD = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6}
_N = r"(one|two|three|four|five|six|[1-6])"
_USED = r"(?:used|taken|selected|chosen|completed|counted|applied|satisf\w+)"
_NOT_USED = r"(?:not|n't)\s+(?:(?:already|previously|yet|been|being|otherwise|also)\s+)*" + _USED
_WORDS = r"(?:[^.;:]|\.(?=\d|\s+not\b))"          # the words of one clause: the points of "B.2." end none
# "any course not used above", "one course from List A not already taken", "or Core courses not already used"; never
# "the following courses may not be used", nor "a general rule and not used here".
LEFTOVER = re.compile(
    r"\bunused\b|\b(?:any|anything)\b(?:(?!\b(?:following|below|was|were|is|are|if)\b)" + _WORDS + r"){0,90}?\b" + _NOT_USED
    + r"|\b(?:one|an?(?=\s)|another|additional)\b(?:(?!\b(?:following|below|was|were|is|are|if)\b|(?:,|\band)\s+not\b)"
    + _WORDS + r"){0,90}?\b" + _NOT_USED
    + r"|\b(?:also|may|allows?|accepts?|or)\b(?:(?!\b(?:following|below|only)\b)" + _WORDS
    + r"){0,90}?\bcourses?(?:\(s\))?\s+" + _NOT_USED
    + r"|\bcourses?(?:\(s\))?(?:\s+from\b[^.;:]{0,60}?)?\s+" + _NOT_USED
    + r"(?:\s*\([^)]*\))?[^.;:]{0,90}?\b(?:may|or the following)\b"
    + r"|\bmay use course from[^.;:]{0,60}?\b" + _NOT_USED + r"|\bor from\b[^.;:(]{0,60}?\(\s*" + _NOT_USED
    + r"|\badditional courses? listed above\b|\bany remaining courses?\b", re.I)
ADVICE = re.compile(r"\b(?:recommend|encourag|advis)", re.I)       # words that advise a student ask for nothing
# "may also satisfy List B", "count toward Area 5", "may count as an elective": the list that takes them comes after.
TAKER = re.compile(r"\b(?:satisf(?:y|ies)|fill|towards?|counts? (?:as|in|for))\b", re.I)
LIST_NAME = re.compile(
    r"\b(list|categor(?:y|ie)|group|area|section|concentration)s?\s+((?:[a-h]|\d{1,2}|i{1,3}|iv)\b(?:\s*(?:,|and|or|&|/)\s*"
    r"(?:(?:list|category|group|area|section)\s+)?(?:[a-h]|\d{1,2}|i{1,3}|iv)\b)*)", re.I)
# The words that name the lists a leftover rule draws on, and where they end.
THE_CORE = re.compile(r"\bcore\b|\brequired\b(?! (?:units|electives))|\bmajor requirements?\b", re.I)
GIVEN_END = re.compile(
    r"\((?!incl)|\b(?:may|can|cannot|also|counts?|towards?|above(?! (?:in |from )?(?:list|categor|group|area)))\b", re.I)
ALL_EARLIER = re.compile(r"\b(?:above|earlier|preceding|previous) (?:list|categor|group|area|section)"
                         r"|\b(?:list|category|group|area|section)s?\s+\w\s*[-\u2013]\s*\w\b", re.I)
COUNT_PRINTED = re.compile(
    r"\b%s\b(?:\s*\(\d\))?\s+(?:additional\s+)?(?:courses?\b|(?:of|from)\s+the\s+following\b)" % _N, re.I)
# "Select two of the following areas": a student takes two of the group's options.
SEVERAL_OPTIONS = re.compile(
    r"\b(?:choose|select|complete|take)\s+(two|three|four|[2-4])\b[^:.]{0,40}\b(?:options|specializations|groups|areas|"
    r"emphas[ei]s|pathways|pair(?:ing)?s|tracks|concentrations)\b", re.I)
# "each course may be taken 4 times", "Take MUS-39 twice", "must be repeated"; never "EDUC 132 is printed twice".
REPEATED = re.compile(r"\brepeat|\b(?:taken?|enroll(?:ed)?|completed?)\b[^.;]{0,60}?\b(?:times|twice)\b"
                      r"|\b(?:per|each) semester\b", re.I)
# The page says that the units its lists do not ask for come from the same lists: "the remaining 12 units may come from
# either list", "additional courses from A, B and/or C", "across both lists"; never "from any of the following courses".
SHARED = re.compile(
    r"\bremaining (?:\d+(?:\.\d+)? )?units\b[^.;]{0,60}?\bfrom (?:either|any|both)\b(?: of)?(?: the(?:se)?)?"
    r"(?: (?:two|three|four|five|same))*\s+(?:category|categories|lists?|areas?|groups?|blocks?)\b"
    r"|\badditional courses? (?:from|in) [A-H]\b"
    r"|\bacross (?:both|all|the (?:two|three|four|five)) (?:categories|lists|areas|groups|blocks)\b", re.I)
# "Complete 18 units from the following courses (at least one each from Science and Math)", where 18 is the total.
TOTAL_FROM = re.compile(r"\b(?:select|choose|complete|take)\b[^.;:]{0,40}?\b(\d+(?:\.\d+)?)(?:\s*-\s*\d+(?:\.\d+)?)?"
                        r" units,? (?:from|with|across)\b", re.I)
# A list open to courses it does not name: "or any HSERV course", "any 200 series agriculture course", "students may
# substitute two of the courses"; never "any 2 courses".
UNNAMED = re.compile(
    r"\bany\s+(?!(?:of|one|two|three|four|five|six|\d{1,2}|courses?|listed|required|lists?|areas?|categor\w+|groups?|sections?|"
    r"other|electives?|transferable|combination|remaining|unused|additional|single|units?)\b)"
    r"(?:[\w&/'\u2019.-]+\s+){1,3}?courses?\b|\bany courses? outside\b|\bmay substitute for\b|\bacceptable substitut"
    r"|\b(?:courses?|class(?:es)?|students?) may (?:be )?substitut\w+(?![^.;]*\bapproval\b)", re.I)
# "BIOL 1 and its lab count as one choice", "SPAN 2 OR both SPAN 2A AND SPAN 2B".
TOGETHER = re.compile(r"\btogether\b|\bcounts? as one\b|\bAND\b")
# A page that is cut; read where it prints no total to show what is missing.
CUT = re.compile(r"\bbegins? (?:mid-?\s?(?:section|list|table)|partway)|\b(?:preceding|previous|next) page\b", re.I)
GENERAL = re.compile(r"\b(\d+(?:\.\d+)?)\s+(?:GE units|units (?:in|of) general education)\b", re.I)
SEPARATOR = re.compile(r"\s*:\s*|\s+[-\u2013\u2014]+\s+|\s*;\s*|\s*\u2014\s*")
CORE = re.compile(r"\s*(?:required|core)\b", re.I)
PART = re.compile(
    r"\s*(?:required|core|electives?|and|plus|choose|select|complete|restricted|\d[\d.\u2013 -]*units?)\b", re.I)


def _num(v):
    return None if v is None else float(v)


def _range(program, field):
    """(least, most) of a printed number or range, or None."""
    v = program.get(field)
    v = [_num(x) for x in ((v.get("min"), v.get("max")) if isinstance(v, dict) else (v,)) if _num(x)]
    return (min(v), max(v)) if v else None


def _count(word):
    word = str(word).lower()
    return WORD.get(word) or int(word)


def _choices(course):
    return [course] + [a for a in course.get("alternatives") or [] if isinstance(a, dict)]


# ---- reading a record ---------------------------------------------------------------------------------------------

def in_hours(record):
    return ((record or {}).get("program") or {}).get("measure") == "hours"


def college_units(records, code_key):
    """{course code: its smallest printed units} over a college's records, for the lists that print none."""
    out = {}
    for r in records:
        if in_hours(r):
            continue
        for b in r.get("blocks") or []:
            for c in b.get("courses") or []:
                for a in _choices(c):
                    u = _num(a.get("units"))
                    if u:
                        k = code_key(a.get("code"))
                        out[k] = min(u, out.get(k, u))
    return out


def plan(record, code_key, units=None, versions=None, state=None):
    """The record's lists as the count reads them. `units` and `state` give the units of a course its list prints
    none for: {code: units} from the college's other records, then {code: (least, most)} from the state's course
    table. `versions` rewrites each code as a set of codes: a noncredit course as its credit versions, so a noncredit
    program is counted by the credit courses it leads to."""
    hours = in_hours(record)
    units, state = ({}, {}) if hours else (units or {}, state or {})
    notes = [str(n) for n in record.get("notes") or []]
    lists, named = [], {}
    for b in record.get("blocks") or []:
        stated = b.get("stated") or {}
        lo, hi = _num(stated.get("min")), _num(stated.get("max"))
        name, rule = str(b.get("name") or ""), b.get("rule")
        least, most = _num(b.get("minimum")), _num(b.get("maximum"))
        size = ONE_COURSE if not hours else (least or lo or ONE_COURSE)
        courses, span, tops, known, printed = [], [], [], True, []
        for c in b.get("courses") or []:
            alts = _choices(c)
            codes = [k for k in (code_key(a.get("code")) for a in alts) if k]
            filed = [units[k] for k in codes if units.get(k)]
            table = [state[k] for k in codes if k in state]
            both = [_num(a.get(f)) for a in alts for f in ("units", "units_max") if _num(a.get(f))] or filed
            known = known and bool(both)
            tops.append(max(both or [t[0] for t in table] or [size]))      # an internship of 1 to 14 units: its least
            both = both or [u for t in table for u in t] or [size]
            span.append((min(both), max(both)))
            printed += [str(a.get("code")) for a in alts if a.get("code")]
            named.update((str(a.get("code")), code_key(a.get("code"))) for a in alts if a.get("code"))
            if codes:
                own = [_num(a.get("units")) for a in alts if _num(a.get("units"))] or filed
                own = own or [t[0] for t in table] or [size]
                if versions is not None:
                    codes = [v for k in codes for v in versions.get(k, ())]
                courses.append((frozenset(codes), min(own)))
        block = {"name": name, "rule": rule, "group": b.get("option_group"), "courses": courses, "span": span,
                 "lo": lo, "hi": hi}
        block["takes"] = _takes(block, least, most, tops)
        printed += [k for k in [name.split("(")[0].strip()] if len(k) > 3]                # a note may name the list
        again = REPEATED.search(name) or any(REPEATED.search(n) and any(k in n for k in printed) for n in notes)
        block["missing"] = _missing(block) if known and not again else 0.0
        lists.append(block)
    program = record.get("program") or {}
    p = {"lists": lists, "total": _range(program, "total_units"), "notes": notes, "codes": named}
    whole, general = _range(program, "degree_total"), _range(program, "ge_units")
    if not p["total"] and whole and general and not program.get("electives_fill_degree"):
        free = (_range(program, "open_elective_units") or _range(program, "degree_elective_units") or (0.0, 0.0))
        left = whole[0] - general[1] - free[1], whole[1] - general[0] - free[0]
        if left[0] > min(sum(_still(lists[i], ()) for i in w) for w in _ways(p)) - 0.05:
            p["total"] = left
    return p


def _read(p, what):
    """One reading of the plan (its ways, its leftover rules, its open units), made the first time a count asks."""
    if what not in p:
        p[what] = {"ways": _ways, "whole": _whole_ways, "leftover": _leftover, "open": _open_units,
                   "unlisted": _unlisted, "strict": _strict}[what](p)
    return p[what]


def _takes(b, least, most, tops):
    """("courses", at least, at most), ("units", at least, at most), or None where the list asks for no number. `tops`:
    the most units of each course."""
    if b["rule"] == "choose_courses" and least:
        n = max(1, int(least))
        top = sorted(tops, reverse=True)[:max(n, int(most or 0))]
        printed = COUNT_PRINTED.search(b["name"])
        if b["lo"] and top and sum(top) < b["lo"] - 0.05 and not (printed and _count(printed.group(1)) == n):
            return ("units", b["lo"], max(b["lo"], b["hi"] or 0))
        return ("courses", n, max(n, int(most or 0)))
    if b["rule"] == "choose_units":
        least = least if least is not None else b["lo"]
        if least:
            return ("units", least, max(least, b["hi"] or 0))
    return None


def _options(names):
    """The blocks of one option group, gathered into its options by the first words that tell their names apart
    ("Option 1", "Option 2", "Option 2: a statistics course"): lists of positions."""
    parts = [[x.strip().lower() for x in SEPARATOR.split(n) if x.strip()] or [""] for n in names]
    d = 0
    while all(len(p) > d for p in parts) and len({p[d] for p in parts}) == 1:
        d += 1
    by = {}
    for i, p in enumerate(parts):
        by.setdefault(p[d] if len(p) > d else "", []).append(i)
    return list(by.values()) if len(by) > 1 else [[i] for i in range(len(names))]


def _ways(p):
    """Every way through the program's options: the positions of the lists a student meets on each."""
    lists, groups, parts, choices = p["lists"], {}, [], []
    for i, b in enumerate(lists):
        if b["group"]:
            groups.setdefault(b["group"], []).append(i)
    for group, ix in groups.items():
        names, rules = [lists[i]["name"] for i in ix], [lists[i]["rule"] for i in ix]
        # A group named for one option ("Kinesiology Option") whose blocks are "Required" and "3 units from": the
        # blocks are that option's parts, and the program's other options are its other groups.
        if (re.search(r"\boption\b", group, re.I) and rules[0] == "all" and CORE.match(names[0])
                and all(PART.match(n) for n in names)
                and (len(ix) == 1 or any(r != "all" or re.match(r"\s*and\b", n, re.I)
                                         for r, n in zip(rules[1:], names[1:])))):
            parts.append(ix)
            continue
        several = SEVERAL_OPTIONS.search(names[0])
        options = [[ix[j] for j in o] for o in _options(names)]
        choices.append((options, min(_count(several.group(1)), len(options)) if several else 1))
    if parts:
        choices.append((parts, 1))
    out = [[i for i, b in enumerate(lists) if not b["group"]]]
    for options, n in choices:
        out = [w + [i for o in c for i in o] for w in out for c in itertools.combinations(options, n)][:WAYS_LIMIT]
    return [_fold(p, sorted(w)) for w in out]


def _fold(p, way):
    """The way with its lists that ask for no number read as one. It takes the units the program's total leaves, as far
    as its courses go: their own, or every list's where a note says so (`from`). The high end of a total leaves units
    too (Gavilan 33046: 20 to 25, 20 of them required), which a student may take and is not asked to. A total reached
    without these lists (`inside` is False) leaves each the most it prints (Golden West 32277, "up to 10 additional
    units"), and one that prints none takes nothing; its courses may stand in for a choice (_also)."""
    lists = p["lists"]
    free = [i for i in way if lists[i]["takes"] is None and lists[i]["rule"] in CHOICES]
    if not (free and p["total"]):
        return way
    rest, own = [i for i in way if i not in free], [lists[i] for i in free]
    least = sum(_still(lists[i], ()) for i in rest)
    asks, most = (t - least for t in p["total"])
    inside = max(asks, p["total"][1] - sum(_fills(lists[i]) for i in rest)) >= ONE_COURSE - 0.05
    every = own if inside else [b for b in own if b["hi"]]
    top = sum(b["hi"] or math.inf for b in every)
    if inside and _shares(p):
        every = [b for b in lists if "of" not in b]
    top = min(top, sum(s[1] for b in every for s in b["span"]))
    lists.append({"name": "", "rule": "choose_units", "group": None, "lo": None, "hi": None, "missing": 0.0, "of": free,
                  "from": every, "inside": inside, "span": [s for b in own for s in b["span"]],
                  "courses": [c for b in own for c in b["courses"]],
                  "takes": ("units", min(top, asks) if asks >= ONE_COURSE - 0.05 else 0.0,
                            min(top, most) if inside else top)})
    return rest + [len(lists) - 1]


def _also(p, way, i):
    """The other lists of the way whose courses list i takes too: the ones a leftover rule opens to it, and for a
    choice the lists that take no units of their own."""
    lists = p["lists"]
    met = {x: j for j in way for x in lists[j].get("of", [j])}
    out = {met[x] for y in lists[i].get("of", [i]) for x in _read(p, "leftover")[1].get(y, ()) if x in met}
    if lists[i]["rule"] in CHOICES:
        out |= {j for j in way if lists[j].get("of") and not lists[j]["takes"][2]}
    return sorted(out - {i})


def _list_names(text):
    """{("list", "a"), ("area", "2")}: the lists a heading or a note names by letter or number."""
    return {(m.group(1).lower()[:5], x.lower()) for m in LIST_NAME.finditer(text)
            for x in re.findall(r"\b([a-h]|\d{1,2}|i{1,3}|iv)\b", m.group(2), re.I)}


def _lead(name):
    """A heading's own words, up to its rule: "restricted electives"; "" for a heading that is a rule alone."""
    lead = re.split(r"\s*[(:;,]|\s[-\u2013\u2014]\s|\s*\d", name.strip())[0].strip().lower()
    rule = re.match(r"(?:choose|select|complete|plus|take|and|any|minimum|at least|one|two|three)\b", lead)
    return "" if rule or len(lead) < 8 else lead


def _rule_at(text, m):
    """Where the leftover rule starts: after the A of "List A also allows", which is no article."""
    letter = re.search(r"\b(?:list|category|group|area|section)s?\s+$", text[:m.start()], re.I)
    return m.start() + bool(letter and re.match(r"\w\b(?!\s+courses?\b)", text[m.start():]))


def _own_names(name):
    """The letter or number a heading gives its own list, not the ones its rule draws on: "List B or any List A course
    not already used"."""
    rule = LEFTOVER.search(name)
    return _list_names(name[:min(_rule_at(name, rule) if rule else 60, 60)])


def _takers(lists, choices, clause, m):
    """The choices a note's leftover clause speaks of: by letter or number, by heading, as the electives, or as the
    last. None where it does not say."""
    if len(choices) == 1:
        return choices
    at, to = _rule_at(clause, m), TAKER.search(clause, m.end())
    electives = [i for i in choices if re.search(r"\belectives?\b", lists[i]["name"], re.I)]
    for text in (clause[:at], clause[to.end():] if to else ""):
        name = LIST_NAME.search(text)
        who = _list_names(name.group(0)) if name else set()
        if any(_own_names(b["name"]) & who for b in lists):
            return [i for i in choices if _own_names(lists[i]["name"]) & who]
        hit = [i for i in choices if _lead(lists[i]["name"]) and _lead(lists[i]["name"]) in text.lower()]
        if hit or (len(electives) == 1 and re.search(r"\belectives?\b", text, re.I)):
            return hit or electives
    last = r"\b(?:last|final|second)\b" if len(choices) == 2 else r"\b(?:last|final)\b"
    return choices[-1:] if re.search(last, clause[:at], re.I) else None


def _given(lists, i, clause, m):
    """The earlier lists whose unused courses the clause gives to list i. It names them by letter or number, or as the
    core (each list with no letter), up to a verb, a parenthesis or "above": "any course not used in the core or List A
    may". All of them where it gives a range ("Areas 1-4") or says "earlier lists", and where it names no letter,
    unless it says that the courses are the core's ("any core course not already used")."""
    head = clause[max(0, m.start() - 9):m.end()]                    # "List A courses not used", its name before the rule
    said = head + GIVEN_END.split(clause[m.end():])[0]
    owns = [(_own_names(b["name"]), re.search(r"\bcore\b", b["name"], re.I)) for b in lists[:i]]
    names, core = _list_names(said) & set().union(*(own for own, _ in owns)), THE_CORE.search(said)
    named = [j for j, (own, is_core) in enumerate(owns) if own & names or core and (is_core or not own)]
    is_open = ALL_EARLIER.search(said) or not (names or THE_CORE.search(head))
    return list(range(i)) if is_open or not named else named


def _leftover(p):
    """(sure, wide): {list: the earlier lists whose unused courses it also takes}. Sure: its heading says so, or a note
    that says which list it speaks of. Wide: a note that does not say opens every choice, unless a heading has the
    rule it repeats."""
    lists = p["lists"]
    choices = [i for i, b in enumerate(lists) if i and b["rule"] in CHOICES and "of" not in b]
    found = {i: LEFTOVER.search(lists[i]["name"]) for i in choices}
    sure = {i: _given(lists, i, lists[i]["name"], m) for i, m in found.items() if m}
    vague, printed = False, bool(sure)
    for note in p["notes"]:
        for clause in re.split(r";|(?<=[a-z'\"\)])\.\s(?![Oo]r\b)", note):
            m = LEFTOVER.search(clause)
            if m and not ADVICE.search(clause[:m.start()]):
                who = _takers(lists, choices, clause, m)
                vague = vague or who is None and not printed
                for i in who or ():
                    sure[i] = sorted({*sure.get(i, ()), *_given(lists, i, clause, m)})
    return sure, {i: list(range(i)) for i in choices} if vague else sure


def _carries(b, longest=False):
    """The most units the list takes from its own courses. `longest`: or its one longest course, where that is more."""
    units = sorted((s[1] for s in b["span"]), reverse=True)
    if b["rule"] == "recommended":
        return 0.0
    if b["rule"] == "all":
        return sum(units) if units else (b["hi"] or 0.0)
    if b["takes"] and b["takes"][0] == "units":
        return max([b["takes"][2]] + (units[:1] if longest and b["takes"][1] else []))
    if b["rule"] == "choose_units":
        return b["hi"] or 0.0
    return max(sum(units[:b["takes"][2]] if b["takes"] else units), b["hi"] or 0)


def _missing(b):
    """The units an all-required list prints beyond the courses it names: a whole course or more, else 0."""
    left = (b["lo"] or 0.0) - _carries(b)
    if b["rule"] != "all" or not b["span"] or left < ONE_COURSE - 0.05:
        return 0.0
    return (b["hi"] or b["lo"]) - _carries(b)


def _fills(b, longest=False):
    """The units a list accounts for: what its courses carry, or what it prints."""
    return 0.0 if b["rule"] == "recommended" else max(_carries(b, longest), b["hi"] or 0.0)


def _beyond(p, end, longest=False):
    """The units of the printed total, at its low (0) or high (1) end, beyond all the lists on the fullest way through
    the program, less the units a note calls general education."""
    full = max(sum(_fills(p["lists"][i], longest) for i in w) for w in _read(p, "ways"))
    general = [float(g) for n in p["notes"] for g in GENERAL.findall(n)]
    return 0.0 if any(abs(g - (t - full)) < 0.05 for g in general for t in p["total"]) else p["total"][end] - full


def _total_held(p, end):
    """Whether the lists hold the program's printed total, to within a course, at its low (0) or high (1) end."""
    return not p["total"] or _beyond(p, end) < ONE_COURSE - 0.05


def _missing_on(p, way):
    """The units missing from the lists of one way, where the program's total needs them."""
    blocks = [p["lists"][i] for i in way]
    missing = sum(b["missing"] for b in blocks)
    needed = not p["total"] or sum(_fills(b) for b in blocks) - missing < p["total"][0] - 0.05
    return missing if needed else 0.0


def _whole_ways(p):
    """The ways whose lists name courses for all the units they print."""
    return [w for w in _read(p, "ways") if not _missing_on(p, w)]


def _still(b, held):
    """The least units a student takes in the list beyond `held`, the units of the certificate's courses in it."""
    units = sorted(s[0] for s in b["span"])
    if b["rule"] == "all":
        return max(0.0, sum(units) - sum(held))
    if b["rule"] == "recommended" or not b["takes"]:
        return 0.0
    kind, least, _ = b["takes"]
    return max(0.0, least - sum(held)) if kind == "units" else sum(units[:max(0, least - len(held))])


def _open_units(p):
    """For each way, (units, shared): the units the page prints that no list accounts for, and whether they are what
    the printed total leaves once the lists are filled."""
    total, lists = p["total"], p["lists"]
    # Under a whole course, the difference is a four-unit course in a three-unit list, not room.
    if total and not _total_held(p, 1) and _beyond(p, 1, True) > 0.05:
        return [(round(total[1] - sum(_still(lists[i], ()) for i in w), 2), True) for w in _read(p, "ways")]
    return [(round(_missing_on(p, w), 2), False) for w in _read(p, "ways")]


def _shares(p):
    """Whether the page says that the units its lists do not ask for come from the same lists."""
    return any(SHARED.search(t) or p["total"] and any(abs(float(n) - p["total"][0]) < EPS for n in TOTAL_FROM.findall(t))
               for t in p["notes"] + [b["name"] for b in p["lists"]])


def _strict(p):
    """The plan less the room its page does not plainly give: units no list accounts for, unless the page says they
    come from its lists, and leftover courses in a list no note names. None where that takes nothing away."""
    sure, wide = _read(p, "leftover")
    guessed = any(units for units, _ in _read(p, "open")) and not _shares(p)
    if sure == wide and not guessed:
        return None
    return dict(p, leftover=(sure, sure), open=[(0.0, False) for _ in p["open"]] if guessed else p["open"])


def _unlisted(p):
    """(open, together): whether the page lets a list take courses the record does not name (a rule in words, a list
    with no courses, a heading cut off before its number, a page cut short with no total), and the sets of courses
    that count as one."""
    lists = [b for b in p["lists"] if "of" not in b and b["rule"] != "recommended"]
    is_open = (any(UNNAMED.search(t) for t in p["notes"] + [b["name"] for b in lists])
               or any(not b["takes"] if "cut off" in b["name"] else not b["courses"] and (b["takes"] or b["lo"])
                      for b in lists)
               or not p["total"] and any(CUT.search(n) for n in p["notes"]))
    together = [{k for code, k in p["codes"].items() if re.search(r"(?<!\w)%s(?!\w)" % re.escape(code), n)}
                for n in p["notes"] if TOGETHER.search(n)]
    return is_open, together + [{k, k + "L"} for b in lists for ks, _ in b["courses"] for k in ks if k + "L" in ks]


def _all_listed(cert, degree):
    """Whether the lists of the two records say all there is to say about the certificate's courses (_unlisted)."""
    (cert_open, _), (degree_open, together) = _read(cert, "unlisted"), _read(degree, "unlisted")
    asked = [ks for b in cert["lists"] if "of" not in b and b["rule"] != "recommended" for ks, _ in b["courses"]]
    return not (cert_open or degree_open or any(sum(bool(ks & s) for ks in asked) > 1 for s in together))


def as_listed(codes):
    """A degree that takes every course it lists, each once: the count with no list's limit."""
    b = {"name": "", "rule": "all", "group": None, "lo": None, "hi": None, "takes": None, "span": [],
         "missing": 0.0, "courses": [(frozenset([k]), ONE_COURSE) for k in sorted(codes)]}
    return {"lists": [b], "total": None, "notes": [], "codes": {}}


# ---- placing the courses ------------------------------------------------------------------------------------------

def fits(units, least, most):
    """Whether a list of `least` to `most` units takes these courses: each is needed to reach the least, or all fit."""
    total = sum(units)
    return not units or total - max(units) < least - EPS or total <= most + EPS


class Placing:
    """The certificate's courses in the degree's lists, one course to a line, placed one at a time. Adding a course
    may move those already placed (an augmenting path), so the number placed is the most there can be. `group`: each
    course's certificate list, or the list and the units where a list of units has courses of several sizes."""

    def __init__(self, reach, group, lines, room, caps):
        self.reach, self.group, self.lines, self.room, self.caps = reach, group, lines, room, caps
        self.line_of, self.course_on = {}, {}
        self.held, self.held_of_size = collections.Counter(), collections.Counter()
        self.mine = collections.defaultdict(list)
        for course, g in enumerate(group):
            self.mine[g].append(course)

    def add(self, courses, choices):
        """Place one more of `courses`. `choices`: the groups whose placed course may give way to another of the group.
        False: no line is left for any of them."""
        came = {("course", c): None for c in courses if c not in self.line_of}
        queue, end = collections.deque(came), None

        def go(node, start):
            if node not in came:
                came[node] = start
                queue.append(node)
        while queue and end is None:
            at = queue.popleft()
            kind, x = at
            if kind == "course":
                for line in self.reach[x]:
                    if self.line_of.get(x) != line:
                        go(("line", line), at)
                if x in self.line_of and self.group[x] in choices:
                    go(("choice", self.group[x]), at)
            elif kind == "choice":
                for c in self.mine[x]:
                    if c not in self.line_of:
                        go(("course", c), at)
            elif kind == "line":
                block, size = self.lines[x]
                if x in self.course_on:
                    go(("course", self.course_on[x]), at)
                elif self.held_of_size[(block, size)] >= self.caps.get((block, size), math.inf):
                    go(("size", (block, size)), at)
                elif self.held[block] < self.room.get(block, math.inf):
                    end = at
                else:
                    go(("full", block), at)
            else:                                            # a full list: any course it holds may move
                for line in sorted(self.course_on):
                    if (self.lines[line] if kind == "size" else self.lines[line][0]) == x:
                        go(("course", self.course_on[line]), at)
        if end is None:
            return False
        path = []
        while end is not None:
            path.append(end)
            end = came[end]
        path.reverse()
        placed, dropped = {}, []
        for at, after in zip(path, path[1:] + [None]):
            if at[0] == "course":
                if after is not None and after[0] == "line":
                    placed[at[1]] = after[1]
                else:
                    dropped.append(at[1])
        for c in list(placed) + dropped:
            if c in self.line_of:
                line = self.line_of.pop(c)
                del self.course_on[line]
                self._hold(line, -1)
        for c, line in placed.items():
            self.line_of[c], self.course_on[line] = line, c
            self._hold(line, 1)
        return True

    def _hold(self, line, n):
        self.held[self.lines[line][0]] += n
        self.held_of_size[self.lines[line]] += n


PICKS = ("fewest", "longest", "shortest")


def _take(lists, way, owner, size, placing, pick):
    """(counted, asked): the certificate's lists filled in turn, required courses first, then its choices. `pick`: from
    a list of units over courses of several sizes, as few courses as reach its units and of those the shortest with a
    place, or every course with a place, longest or shortest first, and then the fewest others."""
    counted = asked = 0
    choices = set()

    def turn(i):
        return (0 if lists[i]["rule"] == "all" else 2 if (lists[i]["takes"] or ("",))[0] == "units" else 1, i)
    for i in sorted(set(owner) & set(way), key=turn):
        mine = sorted((c for c, block in enumerate(owner) if block == i), key=lambda c: (-size[c], c))
        takes = lists[i]["takes"]
        need = takes[1] - EPS if takes and takes[0] == "units" else None
        if lists[i]["rule"] != "all":
            choices |= {placing.group[c] for c in mine}
        if need is None or len({size[c] for c in mine}) == 1:
            n = (len(mine) if lists[i]["rule"] == "all" else 1 if takes is None else
                 min(len(mine), takes[1] if need is None else max(0, math.ceil(need / size[mine[0]]))))
            asked += n
            for _ in range(n):
                if not placing.add(mine, choices):
                    break
                counted += 1
            continue
        lost = []

        def units():
            return sum(size[c] for c in mine if c in placing.line_of or c in lost)

        def left():
            return [c for c in mine if c not in placing.line_of and c not in lost]
        if pick == "fewest":
            n = next((n for n in range(len(mine)) if sum(size[c] for c in mine[:n]) >= need), len(mine))
            for more in reversed(range(n)):
                have, rest = units(), left()
                may = [c for c in rest if have + size[c] + sum([size[d] for d in rest if d != c][:more]) >= need] or rest
                if not placing.add(may[::-1], choices):
                    lost.append(may[0])
        else:
            for c in mine if pick == "longest" else mine[::-1]:
                if units() < need:
                    placing.add([c], choices)
            for c in left():
                if units() < need:
                    lost.append(c)
        placed = sum(c in placing.line_of for c in mine)
        counted, asked = counted + placed, asked + placed + len(lost)
    return counted, asked


COMMON = -1              # the units the page prints over all its lists together


def _places(degree, way, open_units, shared):
    """The places one way through the degree has for courses: (line, codes, limits, total). line[n] is (list, units),
    codes[n] the courses that line takes, limits each list's `takes`, total the lists that take what the total leaves.
    Units no list accounts for (COMMON) take any course the degree lists."""
    lists, lines, codes = degree["lists"], [], []

    def any_course(i, among, have):
        for b in among:
            for ks, u in b["courses"]:
                for k in sorted(ks - have):
                    have.add(k)
                    codes.append(frozenset([k]))
                    lines.append((i, u))
    total = {i for i in way if lists[i].get("inside")} | ({COMMON} if shared else set())
    for i in way:
        b, also = lists[i], [lists[j] for j in _also(degree, way, i)]
        if b.get("of"):
            any_course(i, b["from"] + also if b["takes"][2] else (), set())
        elif b["rule"] != "recommended":
            codes += [ks for ks, _ in b["courses"]]
            lines += [(i, u) for _, u in b["courses"]]
            any_course(i, also, {k for ks, _ in b["courses"] for k in ks})
    if open_units:
        any_course(COMMON, lists, set())
    limits = {i: lists[i]["takes"] for i in way}
    limits[COMMON] = ("units", open_units, open_units)
    return lines, codes, limits, total


def _fewest_lost(cert, owner, size, reach, degree, way, places, room):
    """The courses lost however they are placed: the units the certificate asks for, less the most the lists hold."""
    (lines, _, limits, total), lists = places, degree["lists"]
    asks, longest, most = 0.0, {}, {}
    for i in set(owner):
        units, takes = sorted(size[c] for c, o in enumerate(owner) if o == i), cert["lists"][i]["takes"]
        asks += (sum(units) if cert["lists"][i]["rule"] == "all" else units[0] if takes is None else
                 sum(units[:takes[1]]) if takes[0] == "courses" else min(takes[1], sum(units)))
    for c, r in enumerate(reach):
        for line in r:                                       # a line's units, by the record that prints more
            longest[line] = max(size[c], lines[line][1], longest.get(line, 0.0))
    for i in {lines[line][0] for line in longest}:
        units = sorted((u for line, u in longest.items() if lines[line][0] == i), reverse=True)[:room.get(i)]
        more = sum(u - lines[line][1] for line, u in longest.items())
        most[i] = (min(sum(units), max(limits[i][2], limits[i][1] + units[0]) + more)
                   if units and limits[i] and limits[i][0] == "units" else sum(units))
    holds = sum(most.values())
    if total & set(most):                                    # the lists together stay within the total, or go over by one
        still = sum(_still(lists[i], ()) for i in way if i not in most and i not in total)
        least, top = degree["total"]
        holds = min(holds, max(sum(u for i, u in most.items() if i not in total),
                               max(top, least + max(longest.values())) - still + more))
    return max(0, math.ceil((asks - holds) / max(size) - EPS)) if size else 0


def _count_way(cert, cway, degree, dway, open_units, shared):
    """(counted, asked) for one way through each program. A list of units takes some sets of courses and not others,
    so the search starts with the most courses each list could hold and lowers one list at a time: the fewest courses
    lost first, then the fewest asked, then the closest to fitting."""
    places = lines, codes, limits, total = _places(degree, dway, open_units, shared)
    owner, group, size, reach, required = [], [], [], [], set()
    for i in cway:
        b = cert["lists"][i]
        for ks, u in b["courses"] if b["rule"] != "recommended" else ():
            if b["rule"] == "all" and ks:
                if ks in required:                           # printed in two required lists, taken once
                    continue
                required.add(ks)
            owner.append(i)
            group.append((i, u) if b["takes"] and b["takes"][0] == "units" else (i, 0))
            size.append(u)
            reach.append([line for line, kk in enumerate(codes) if ks & kk])
    used, room = collections.defaultdict(set), {}
    for r in reach:
        for line in r:
            used[lines[line][0]].add(line)
    for i, ls in used.items():
        if limits[i] and limits[i][0] == "courses":
            room[i] = limits[i][2]
        elif limits[i]:
            n, us = 0, sorted(lines[line][1] for line in ls)
            while n < len(us) and fits(us[:n + 1], *limits[i][1:]):
                n += 1
            room[i] = n
    by_units = [i for i in room if limits[i][0] == "units"]
    several = any((cert["lists"][i]["takes"] or ("",))[0] == "units"
                  and len({size[c] for c, o in enumerate(owner) if o == i}) > 1 for i in cway)
    fewest = _fewest_lost(cert, owner, size, reach, degree, dway, places, room)
    heap, seen, best = [], set(), None

    def try_caps(caps):
        nonlocal best
        key = tuple(sorted(caps.items()))
        if key in seen:
            return
        seen.add(key)
        for pick in PICKS if several else PICKS[:1]:
            placing = Placing(reach, group, lines, room, caps)
            counted, asked = _take(cert["lists"], cway, owner, size, placing, pick)
            held, over = collections.defaultdict(list), {}
            for line in placing.course_on:
                held[lines[line][0]].append(lines[line][1])
            for i in by_units:
                least, most = limits[i][1:]
                if i in total:                               # a longer course in another list leaves less
                    taken = sum(sum(held[j]) + _still(degree["lists"][j], held[j]) for j in dway if j != i)
                    least, most = (min(a, t - taken) for a, t in zip((least, most), degree["total"]))
                if not fits(held[i], least, most):
                    over[i] = min(sum(held[i]) - max(held[i]) - least, sum(held[i]) - most)
            lost = max(asked - counted, fewest)
            if not over and (best is None or (lost, asked) < best):
                best = (lost, asked)
            heapq.heappush(heap, (lost, asked, sum(over.values()), len(heap), len(seen), caps, held, sorted(over)))
    try_caps({})
    while True:
        lost, asked, _, _, _, caps, held, over = heapq.heappop(heap)
        if not over or len(seen) > SEARCH_LIMIT:             # past the limit: the most the lists could hold
            return (best[1] - lost, best[1]) if best and best[0] == lost else (asked - lost, asked)
        for j in sorted(held) if over[0] in total else over[:1]:
            for u, n in sorted(collections.Counter(held[j]).items()):
                try_caps({**caps, (j, u): n - 1})


def count(cert, degree):
    """(N, M): of the M courses the certificate asks for, the N that count in the degree's own lists."""
    best = None
    for cway in _read(cert, "whole") or _read(cert, "ways"):
        for dway, room in zip(_read(degree, "ways"), _read(degree, "open")):
            n, m = _count_way(cert, cway, degree, dway, *room)
            if best is None or (m - n, m) < (best[1] - best[0], best[1]):
                best = (n, m)
            if n == m:
                break
    return best


def _asks_known(cert):
    """Whether the certificate's own lists say how many courses it asks for. They do not where a choice asks for no
    number and no total is printed, where the lists ask for a whole course more than the total on every way, or where
    a required list may come to no units (San Bernardino 22776: a mathematics course, unless a student places past it).
    """
    ways = [[cert["lists"][i] for i in w] for w in _read(cert, "ways")]
    if any(b["rule"] == "all" and b["lo"] == 0 and b["hi"] for b in cert["lists"]):
        return False
    if not cert["total"]:
        return not any(b["takes"] is None and b["rule"] in CHOICES for w in ways for b in w)
    return min(sum(_still(b, ()) for b in w) for w in ways) - cert["total"][1] < ONE_COURSE - 0.05


def _firm(cert, degree, n, m):
    """Whether the count needs no room the degree's page does not plainly give (_strict)."""
    strict = _read(degree, "strict")
    return strict is None or count(cert, strict) == (n, m)


def _named(cert, degree, n, m):
    """Whether the certificate's lists name every course it may ask for, and the degree's page gives them the room."""
    return _total_held(cert, 0) and bool(_read(cert, "whole")) and _firm(cert, degree, n, m)


def all_count(cert, degree, n, m):
    """Whether the two records show that every course a student takes counts, however many that is. Lists that ask for
    more than the certificate's total leave M unknown, and fewer of the same courses still have a place each (Glendale
    36667: "If 20 units have not been reached in the required core, select one course")."""
    return n == m and (_asks_known(cert) or bool(cert["total"])) and _named(cert, degree, n, m)


def proven(cert, degree, n, m):
    """Whether the two records carry the count N of M: the certificate's lists ask for the units it prints, no more and
    no less, so M is known; the degree's page gives the room; and where a course is said not to count, the degree's
    lists hold its own units, on every way."""
    return _asks_known(cert) and _named(cert, degree, n, m) and (
        n == m or (_all_listed(cert, degree) and (_total_held(degree, 1) or _shares(degree))
                   and len(_read(degree, "whole")) == len(_read(degree, "ways"))))


def short_of_room(cert, degree, codes, n, m):
    """Whether the degree's limits keep a course it lists from counting: the count loses more courses than it would
    if every course among `codes`, the degree's whole set, had a place. Not said where the certificate's lists do not
    say what it asks for: one of them may be no requirement (MiraCosta 21991)."""
    if n == m or not (_asks_known(cert) and _all_listed(cert, degree) and _firm(cert, degree, n, m)):
        return False
    a, b = count(cert, as_listed(codes))
    return m - n > b - a
