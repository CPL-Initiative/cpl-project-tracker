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
its five courses. The other courses may still count as electives toward the degree's units; the records do not say
which, so nothing here claims they do or do not.

A LIST'S ROOM. An all-required list takes each course it names, one course to a line ("A or B" is one line). A list
that asks for a number of courses takes that number. A list that asks for units takes courses until its units are
reached, or as many as fit the range it prints. A recommended list asks for nothing, so nothing counts in it.

NEVER A SHORTFALL THE RECORD CANNOT PROVE. Where the page leaves room no list accounts for, the room is given:
  leftover courses   "any course not used above", in a heading or in the reader's note, opens the earlier lists to
                     this one (Rio Hondo 32591).
  units in common    A printed program total a whole course above everything the lists ask for is units taken from any
                     of them (Cuyamaca 18629: 3 units of Humanities, 3 of Fine Arts, 18 in all), unless a note calls
                     them general education (MiraCosta 07879).
  a list cut short   An all-required list that prints a whole course more than the courses it names, in a program whose
                     total needs it (Cuesta 30452's General Business Concentration). A list that reaches its units by
                     taking a course again is whole (Canyons 41576, "each course may be taken 4 times"), and so, as far
                     as anyone can tell, is one whose courses print no units (Monterey 03653's academy).
  units, not a count A list read as "choose 1" whose printed units one course cannot carry (MiraCosta 15546, "Select at
                     least 9 elective units") is read by its units, unless its heading prints the count.
proven() says whether the two records carry the count at all. A record can leave a whole course of its units without a
course: a list is missing from it (Sacramento City 12285 opens "partial; table begins before page 275"), a list is cut
short (Imperial Valley 16809), or the page asks for units the lists do not place (City of San Francisco 38267, "a
minimum of 16 units" with no minimum on its electives). A certificate's M is not known from such a record, and such a
degree does not show that a course its lists do not name is left out.

Standard library only. The build that calls it: kb/_build_program_ladders.py. Test: tests/program_ladders_test.py.
"""
import collections
import heapq
import itertools
import math
import re

EPS = 1e-6
ONE_COURSE = 3.0         # the units of a course no record at the college prints
SEARCH_LIMIT = 2000      # the placements tried for one pair; the most any has needed is 249 (2026-12-27)
WAYS_LIMIT = 400         # the ways through one program's options

WORD = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6}
_N = r"(one|two|three|four|five|six|[1-6])"
_USED = r"(?:used|taken|selected|chosen|completed|counted|applied|satisf\w+)"
_NOT_USED = r"(?:not|n't)\s+(?:(?:already|previously|yet|been|being|otherwise|also)\s+)*" + _USED
# "any course not used above", "one course from List A not already taken"; never "the following courses may not be used".
LEFTOVER = re.compile(
    r"\bunused\b|\b(?:any|anything|one|a|an|another)\b(?:(?!\b(?:following|below|was|were|is|are|if)\b)[^.;:]){0,90}?\b"
    + _NOT_USED + r"|\bmay use course from[^.;:]{0,60}?\b" + _NOT_USED, re.I)
LIST_NAME = re.compile(
    r"\b(list|categor(?:y|ie)|group|area|section)s?\s+((?:[a-h]|\d{1,2}|i{1,3}|iv)\b(?:\s*(?:,|and|or|&|/)\s*"
    r"(?:(?:list|category|group|area|section)\s+)?(?:[a-h]|\d{1,2}|i{1,3}|iv)\b)*)", re.I)
COUNT_PRINTED = re.compile(
    r"\b%s\b(?:\s*\(\d\))?\s+(?:additional\s+)?(?:courses?\b|(?:of|from)\s+the\s+following\b)" % _N, re.I)
# "Select two of the following areas": a student takes two of the group's options.
SEVERAL_OPTIONS = re.compile(
    r"\b(?:choose|select|complete|take)\s+(two|three|four|[2-4])\b[^:.]{0,40}\b(?:options|specializations|groups|areas|"
    r"emphas[ei]s|pathways|pair(?:ing)?s|tracks|concentrations)\b", re.I)
# "each course may be taken 4 times", "Take MUS-39 twice", "must be repeated"; never "EDUC 132 is printed twice".
REPEATED = re.compile(r"\brepeat|\b(?:taken?|enroll(?:ed)?|completed?)\b[^.;]{0,60}?\b(?:times|twice)\b"
                      r"|\b(?:per|each) semester\b", re.I)
GENERAL = re.compile(r"\b(\d+(?:\.\d+)?)\s+(?:GE units|units (?:in|of) general education)\b", re.I)
SEPARATOR = re.compile(r"\s*:\s*|\s+[-\u2013\u2014]+\s+|\s*;\s*|\s*\u2014\s*")
CORE = re.compile(r"\s*(?:required|core)\b", re.I)
PART = re.compile(
    r"\s*(?:required|core|electives?|and|plus|choose|select|complete|restricted|\d[\d.\u2013 -]*units?)\b", re.I)


def _num(v):
    return None if v is None else float(v)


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


def plan(record, code_key, units=None, versions=None):
    """The record's lists as the count reads them. `versions` rewrites each code as a set of codes: a noncredit
    course as its credit versions, so a noncredit program is counted by the credit courses it leads to."""
    hours, units = in_hours(record), {} if in_hours(record) else (units or {})
    notes = [str(n) for n in record.get("notes") or []]
    lists = []
    for b in record.get("blocks") or []:
        stated = b.get("stated") or {}
        lo, hi = _num(stated.get("min")), _num(stated.get("max"))
        name, rule = str(b.get("name") or ""), b.get("rule")
        least, most = _num(b.get("minimum")), _num(b.get("maximum"))
        size = ONE_COURSE if not hours else (least or lo or ONE_COURSE)
        courses, span, known, printed = [], [], True, []
        for c in b.get("courses") or []:
            alts = _choices(c)
            codes = [k for k in (code_key(a.get("code")) for a in alts) if k]
            filed = [units[k] for k in codes if units.get(k)]
            both = [_num(a.get(f)) for a in alts for f in ("units", "units_max") if _num(a.get(f))] or filed
            known = known and bool(both)
            both = both or [size]
            span.append((min(both), max(both)))
            printed += [str(a.get("code")) for a in alts if a.get("code")]
            if codes:
                own = [_num(a.get("units")) for a in alts if _num(a.get("units"))] or filed or [size]
                if versions is not None:
                    codes = [v for k in codes for v in versions.get(k, ())]
                courses.append((frozenset(codes), min(own)))
        block = {"name": name, "rule": rule, "group": b.get("option_group"), "courses": courses, "span": span,
                 "lo": lo, "hi": hi}
        block["takes"] = _takes(block, least, most)
        printed += [k for k in [name.split("(")[0].strip()] if len(k) > 3]                # a note may name the list
        again = REPEATED.search(name) or any(REPEATED.search(n) and any(k in n for k in printed) for n in notes)
        block["missing"] = _missing(block) if known and not again else 0.0
        lists.append(block)
    total = (record.get("program") or {}).get("total_units") or {}
    total = [_num(total.get(f)) for f in ("min", "max") if _num(total.get(f))]
    return {"lists": lists, "total": (min(total), max(total)) if total else None, "notes": notes}


def _read(p, what):
    """The plan's ways, whole ways, leftover lists or open units, read the first time a count asks."""
    if what not in p:
        p[what] = {"ways": _ways, "whole": _whole_ways, "leftover": _leftover, "open": _open_units}[what](p)
    return p[what]


def _takes(b, least, most):
    """("courses", at least, at most), ("units", at least, at most), or None where the list prints no limit."""
    if b["rule"] == "choose_courses" and least is not None:
        n = max(1, int(least))
        top = sorted((s[1] for s in b["span"]), reverse=True)[:max(n, int(most or 0))]
        printed = COUNT_PRINTED.search(b["name"])
        if least and b["lo"] and top and sum(top) < b["lo"] - 0.05 and not (printed and _count(printed.group(1)) == n):
            return ("units", b["lo"], max(b["lo"], b["hi"] or 0))
        return ("courses", n, max(n, int(most or 0)))
    if b["rule"] == "choose_units":
        least = least if least is not None else b["lo"]
        if least is not None:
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
    return [sorted(w) for w in out]


def _list_names(text):
    """{("list", "a"), ("area", "2")}: the lists a heading or a note names by letter or number."""
    return {(m.group(1).lower()[:5], x.lower()) for m in LIST_NAME.finditer(text)
            for x in re.findall(r"\b([a-h]|\d{1,2}|i{1,3}|iv)\b", m.group(2), re.I)}


def _leftover(p):
    """{list: the earlier lists whose unused courses it also takes}, from its heading or the reader's notes."""
    lists = p["lists"]
    choices = [i for i, b in enumerate(lists) if i and b["rule"] in ("choose_courses", "choose_units")]
    named = {i: _list_names(lists[i]["name"][:60]) for i in choices}
    out = {i: list(range(i)) for i in choices if LEFTOVER.search(lists[i]["name"])}
    for note in p["notes"]:
        for clause in re.split(r";|(?<=[a-z'\"\)])\.\s", note):
            m = LEFTOVER.search(clause)
            if m:
                who = _list_names(clause[:m.start()])
                for i in [i for i in choices if named[i] & who] or choices:
                    out.setdefault(i, list(range(i)))
    return out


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


def _beyond(p, total, longest=False):
    """The units of a printed total beyond all the lists, on the fullest way through the program, less the units a
    note calls general education."""
    left = total - max(sum(_fills(p["lists"][i], longest) for i in w) for w in _read(p, "ways"))
    return 0.0 if any(abs(float(g) - left) < 0.05 for n in p["notes"] for g in GENERAL.findall(n)) else left


def _missing_on(p, way):
    """The units missing from the lists of one way, where the program's total needs them."""
    blocks = [p["lists"][i] for i in way]
    missing = sum(b["missing"] for b in blocks)
    needed = not p["total"] or sum(_fills(b) for b in blocks) - missing < p["total"][0] - 0.05
    return missing if needed else 0.0


def _whole_ways(p):
    """The ways whose lists name courses for all the units they print."""
    return [w for w in _read(p, "ways") if not _missing_on(p, w)]


def _open_units(p):
    """For each way, the units the page prints that no list accounts for."""
    total, common = p["total"], 0.0
    # Under a whole course, the difference is a four-unit course in a three-unit list, not room.
    if total and _beyond(p, total[1]) >= ONE_COURSE - 0.05 and _beyond(p, total[1], True) > 0.05:
        common = _beyond(p, total[1])
    return [round(common + _missing_on(p, w), 2) for w in _read(p, "ways")]


def as_listed(codes):
    """A degree that takes every course it lists, each once: the count with no list's limit."""
    b = {"name": "", "rule": "all", "group": None, "lo": None, "hi": None, "takes": None, "span": [],
         "missing": 0.0, "courses": [(frozenset([k]), ONE_COURSE) for k in sorted(codes)]}
    return {"lists": [b], "total": None, "notes": []}


# ---- placing the courses ------------------------------------------------------------------------------------------

def fits(units, least, most):
    """Whether a list of `least` to `most` units takes these courses: each is needed to reach the least, or all fit."""
    total = sum(units)
    return not units or total - max(units) < least - EPS or total <= most + EPS


class Placing:
    """The certificate's courses in the degree's lists, one course to a line, placed one at a time. Adding a course
    may move those already placed (an augmenting path), so the number placed is the most there can be."""

    def __init__(self, reach, owner, lines, room, caps):
        self.reach, self.owner, self.lines, self.room, self.caps = reach, owner, lines, room, caps
        self.line_of, self.course_on = {}, {}
        self.held, self.held_of_size = collections.Counter(), collections.Counter()
        self.mine = collections.defaultdict(list)
        for course, block in enumerate(owner):
            self.mine[block].append(course)

    def add(self, courses, choices):
        """Place one more of `courses`. `choices`: the certificate's lists whose placed course may give way to another
        course of the same list. False: no line is left for any of them."""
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
                if x in self.line_of and self.owner[x] in choices:
                    go(("choice", self.owner[x]), at)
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
    a list of units over courses of several sizes, the fewest courses that reach its units, or the courses that have
    a place, longest or shortest first, and then the fewest others."""
    counted = asked = 0
    choices = set()

    def turn(i):
        return (0 if lists[i]["rule"] == "all" else 2 if (lists[i]["takes"] or ("",))[0] == "units" else 1, i)
    for i in sorted(set(owner) & set(way), key=turn):
        mine = [c for c, block in enumerate(owner) if block == i]
        takes = lists[i]["takes"]
        if lists[i]["rule"] == "all":
            n = len(mine)
        elif takes is None or not takes[1]:
            n = 1
        elif takes[0] == "courses":
            n = min(len(mine), takes[1])
        elif len({size[c] for c in mine}) == 1:
            n = min(len(mine), math.ceil(takes[1] / size[mine[0]] - EPS))
        else:
            units, over = 0.0, []
            if pick == "fewest":
                for c in sorted(mine, key=lambda c: (-size[c], c)):
                    if units >= takes[1] - EPS:
                        break
                    asked, units = asked + 1, units + size[c]
                    counted += placing.add([d for d in mine if size[d] == size[c]], choices)
                continue
            for c in sorted(mine, key=lambda c: (size[c] if pick == "shortest" else -size[c], c)):
                if units >= takes[1] - EPS:
                    break
                if placing.add([c], choices):
                    counted, asked, units = counted + 1, asked + 1, units + size[c]
                else:
                    over.append(c)
            for c in sorted(over, key=lambda c: -size[c]):
                if units >= takes[1] - EPS:
                    break
                asked, units = asked + 1, units + size[c]
            continue
        asked += n
        if lists[i]["rule"] != "all":
            choices.add(i)
        for _ in range(n):
            if not placing.add(mine, choices):
                break
            counted += 1
    return counted, asked


COMMON = -1              # the units the page prints over all its lists together


def _count_way(cert, cway, degree, dway, open_units):
    """(counted, asked) for one way through each program. A list of units takes some sets of courses and not others,
    so the search starts with the most courses each list could hold and lowers one list at a time, fewest lost first."""
    lines, codes = [], []
    for i in dway:
        b = degree["lists"][i]
        if b["rule"] == "recommended":
            continue
        for ks, u in b["courses"]:
            codes.append(ks)
            lines.append((i, u))
        have = set().union(*(ks for ks, _ in b["courses"])) if b["courses"] else set()
        for j in _read(degree, "leftover").get(i, ()):
            if j in dway:
                for ks, u in degree["lists"][j]["courses"]:
                    for k in sorted(ks - have):
                        have.add(k)
                        codes.append(frozenset([k]))
                        lines.append((i, u))
    if open_units:
        have = set()
        for b in degree["lists"]:
            for ks, u in b["courses"]:
                for k in sorted(ks - have):
                    have.add(k)
                    codes.append(frozenset([k]))
                    lines.append((COMMON, u))
    owner, size, reach, required = [], [], [], set()
    for i in cway:
        b = cert["lists"][i]
        if b["rule"] == "recommended":
            continue
        for ks, u in b["courses"]:
            if b["rule"] == "all" and ks:
                if ks in required:                           # printed in two required lists, taken once
                    continue
                required.add(ks)
            owner.append(i)
            size.append(u)
            reach.append([line for line, kk in enumerate(codes) if ks & kk])
    limits = {i: degree["lists"][i]["takes"] for i in dway}
    limits[COMMON] = ("units", open_units, open_units)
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
    picks = PICKS if several else PICKS[:1]
    heap, seen, first = [], set(), None

    def try_caps(caps):
        key = tuple(sorted(caps.items()))
        if key not in seen:
            seen.add(key)
            for pick in picks:
                placing = Placing(reach, owner, lines, room, caps)
                counted, asked = _take(cert["lists"], cway, owner, size, placing, pick)
                heapq.heappush(heap, (asked - counted, asked, len(seen), pick, caps, placing))
    try_caps({})
    while True:
        lost, asked, _, _, caps, placing = heapq.heappop(heap)
        first = first or (asked - lost, asked)
        for i in by_units:
            held = collections.Counter(lines[line][1] for line in placing.course_on if lines[line][0] == i)
            if not fits(list(held.elements()), *limits[i][1:]):
                break
        else:
            return asked - lost, asked
        if len(seen) > SEARCH_LIMIT:
            return first                                     # the most the lists could hold: never too few
        for u, n in sorted(held.items()):
            try_caps({**caps, (i, u): n - 1})


def count(cert, degree):
    """(N, M): of the M courses the certificate asks for, the N that count in the degree's own lists."""
    best = None
    for cway in _read(cert, "whole") or _read(cert, "ways"):
        for dway, open_units in zip(_read(degree, "ways"), _read(degree, "open")):
            n, m = _count_way(cert, cway, degree, dway, open_units)
            if best is None or (m - n, m) < (best[1] - best[0], best[1]):
                best = (n, m)
            if n == m:
                break
    return best


def _total_held(p):
    """Whether the lists hold the program's printed total, to within a course."""
    return not p["total"] or _beyond(p, p["total"][0]) < ONE_COURSE - 0.05


def proven(cert, degree, n, m):
    """Whether the two records carry the count N of M: the certificate's lists hold all the units it prints, so M is
    known; and where a course is said not to count, so do the degree's, on every way through it."""
    known = _total_held(cert) and bool(_read(cert, "whole"))
    return known and (n == m or (_total_held(degree) and len(_read(degree, "whole")) == len(_read(degree, "ways"))))


def short_of_room(cert, codes, n, m):
    """Whether the degree's limits keep a course it lists from counting: the count loses more courses than it would
    if every course among `codes`, the degree's whole set, had a place."""
    if n == m:
        return False
    a, b = count(cert, as_listed(codes))
    return m - n > b - a
