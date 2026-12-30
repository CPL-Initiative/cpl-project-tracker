#!/usr/bin/env python3
"""The records of the missing-records round s880m, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261229_missing_13.json holds the programs of Los Angeles Pierce College, West
Los Angeles College, Los Angeles Harbor College and Imperial Valley College that had no record and that each college's
2026-27 catalog prints. Their verdicts stand in
kb/reference/programs/catalog_check_round_s880m_2026-12-29.json (tests/catalog_check_round_s880_test.py guards the round
and the batch). tests/fixtures/missing_records_s880m_pages.json holds the lines each record was read from.

This file holds one reader a college (READERS). WHAT GOES RED HERE: tests/missing_records_common.py, whose run() reads
each record's lines again with them.

Offline, no network. tests/catalog_check_round_test.py runs this file (tests/every_test_runs_test.py UNRUN).
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "kb"))
import _program_requirements_hand_filed as HF  # noqa: E402
from missing_records_common import COUNT, NO_DEGREE, a_list, ends, run  # noqa: E402

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880m_2026-12-29.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880m_pages.json")
BATCH = HF.MISSING_13
SIZE = {"courses": 1796, "outcomes": 172, "careers": 88}      # what the records hold, all together


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
PIERCE = r"[A-Z]+(?: [A-Z]+)* C?\d{3,4}[A-Z]{0,2}(?:-\d)?"


def flow(rows):
    """Printed lines as running text: a hyphen at a line's end breaks a word."""
    return re.sub(r"(?<=[a-z])- (?=\S)", "", " ".join(rows))


def told(lines, stop):
    """The outcomes a section prints: its bullets, up to the line that opens the next part."""
    first = lines.index("Upon completion of this program, students will:") + 1
    last = next(i for i in range(first, len(lines)) if re.match(stop, lines[i]))
    return [x.strip() for x in flow(lines[first:last]).split("\u2022 ")[1:]]


def pierce_run(text):
    """'ACCTG 001 (5 units), 002 (5 units)' word by word: a subject stands for each number after it, and a number of two subjects is a course of each."""
    out, subject, fresh = [], [], True
    for w in re.sub(r"[,;)]", " ", text).replace("units", " ").replace("unit", " ").split():
        if w[0] == "(":
            out[-1] = [(c, float(w[1:]), None) for c in out[-1]]
        elif re.fullmatch(r"C?\d{3,4}[A-Z]?(?:-\d)?", w):
            out.append(["%s %s" % (s, w) for s in " ".join(subject).split(" OR ")])
            fresh = True
        else:
            subject, fresh = [w] if fresh else subject + [w], False
    return out


def pierce_pattern(lines):
    """The Cal-GETC page: an area, what it asks for, then its courses. A raised date, a plus or a star after a number is no part of it."""
    lists, i = [], next(k for k, x in enumerate(lines) if x.startswith("AREA 1 "))
    body = lines[i:next(k for k, x in enumerate(lines) if x.startswith("OPTIONAL: UC GRADUATION"))]
    heads = [k for k, x in enumerate(body) if re.match(r"(?:AREA )?\d[A-C]? [-\u2013] ", x)]
    for k, nxt in zip(heads, heads[1:] + [len(body)]):
        part = body[k:nxt]
        first = next((n for n, x in enumerate(part) if n and re.match(r"(?:A S L|[A-Z]{2,}(?: [A-Z]{2,})*) C?\d{3}", x)), None)
        if first is None:      # an area that only opens its own lists
            continue
        asks = next(n for n, x in enumerate(part) if n and re.match(r"One course|Two courses|Associated with", x)) if re.search("AREA|1", part[0][:6]) or part[0].startswith("5C") else 1
        words = re.sub(r"\([^)]*\)", " ", " ".join(x for x in part[first:] if not x.startswith(("***COMM", "meet UC", "bound ", "1B. CSU"))))
        codes, subject, fresh = [], [], True
        for w in re.sub(r"[,;]", " ", words).split():
            number = re.fullmatch(r"(C?\d{3,4}(?:[A-Z](?!\d))?(?:-\d)?)[+*]*(?:[FSW]\d\d)?[+*]*", w)
            if number:
                codes.append(" ".join(subject + [number.group(1)]))
                fresh = True
            elif not re.fullmatch(r"[FSW]\d\d|[+*]+", w):
                subject, fresh = [w] if fresh else subject + [w], False
        need = re.match(r"(One|Two) courses?\b", part[asks])
        figure = next((re.search(r"(\d) semester", x) for x in part[asks:first] if re.search(r"\d semester", x)), None)
        some = 2 if need and need.group(1) == "Two" else 1
        a = a_list(" ".join(part[:asks]), "choose_courses", some, ends(figure.group(1)) if figure else None)
        if len(codes) == 1:
            a.update(rule="all", minimum=None)
        a["courses"] = [[(c, None, None)] for c in codes]
        lists.append(a)
    return lists


def los_angeles_pierce(lines):
    """A program's section of the catalog's one PDF: its title and award to its state code in brackets, its outcomes, then a table of
    courses to the printed total. An OR on a line of its own puts the next course beside the one before it. An area of emphasis
    prints its courses as runs of numbers, and the Cal-GETC certificate sends the reader to the pattern, whose lines follow it here."""
    top = next(i for i, x in enumerate(lines) if x.startswith("(STATE CODE "))
    dated = next((i for i, x in enumerate(lines[:top]) if x.startswith("Effective: ")), None)
    named = [x for i, x in enumerate(lines[:top + 1]) if dated is None or i < dated or not (i == dated or lines[i - 1].endswith(";"))]
    out = dict(NO_DEGREE, heading=" ".join(named).replace("C A L- G E TC", "CAL-GETC"), lists=[])
    if "AREA 1 \u2013 English Communication" in lines:
        figure = re.search(r"The Cal-GETC totals (\d+) UC/CSU", flow(lines)).group(1)
        return dict(out, outcomes=told(lines, "See LAPC "), lists=pierce_pattern(lines), total=ends(figure))
    if "CHOOSE A SINGLE AREA OF EMPHASIS" in lines:
        ask = lines[lines.index("CHOOSE A SINGLE AREA OF EMPHASIS") + 1].rstrip(".")
        first = next(i for i, x in enumerate(lines) if re.match(r"AP Computer Science|[A-Z]+(?: [A-Z]+)* \d{3} \(\d", x))
        foot = next(i for i, x in enumerate(lines) if "EMPHASIS" in x and i > first)
        text = re.sub(r"^AP Computer Science.*? \(3 units\);", "", " ".join(lines[first:foot]))
        a = a_list(ask, "choose_units", int(ask.split()[1]), ends(ask.split()[1]))
        a["courses"] = pierce_run(text)
        assert re.search(r"\. ?18$", lines[foot]) or re.search(r"\. ?18$", lines[foot + 1])
        return dict(out, outcomes=told(lines, "CHOOSE A SINGLE"), lists=[a], total=ends("18"))
    start = next(i for i, x in enumerate(lines) if x.startswith("SUBJECT & NO. COURSE"))
    foot = next(i for i, x in enumerate(lines) if "- TOTAL " in x)
    pair = re.compile(r"([A-Z]+) (\d{3}-\d) & (\d{3})")
    rows, opens = [], re.compile(r"OR$|Any |Area \d|List |Select |Large |Note:|Only |Courses must|HEALTH Any|KIN Any|(?:Ceramics|Digital Art|Drawing|Painting|Photography|Printmaking|Sculpture|Other Media|Second Semester)|"
                                 + PIERCE + r"(?![A-Z0-9])")
    for x in lines[start + 1:foot]:
        if opens.match(x) or pair.fullmatch(rows[-1]):
            rows.append(x)
        else:
            rows[-1] += " " + x
    first = lines[start - 1]
    lists, beside, areas = [a_list(first)], False, False
    figure = lambda x: re.search(r"(\d+(?:\.\d+)?(?:-\d+)?)$", x)
    for n, x in enumerate(rows):
        code = re.match(PIERCE, x)
        if x == "OR":
            beside = True
        elif code:
            two = pair.fullmatch(x)
            if two:      # a pair: its two titles and their units print in the two lines under it
                c = [("%s %s" % (two.group(1), two.group(k)), float(u), None) for k, u in zip((2, 3), re.findall(r"\. ?(\d)(?= |$)", rows[n + 1]))]
                lists[-1]["courses"][-1].append(("pair", x, c))
            else:
                one = (code.group(),) + ((float(figure(x).group(1)), None))
                if beside or areas == "open":
                    lists[-1]["courses"][-1].append(one)
                else:
                    lists[-1]["courses"].append([one])
                if areas:
                    areas = "open"
            beside = False
        elif re.match(r"(?:HEALTH|KIN) Any", x):
            subject = x.split()[0]
            a = a_list(re.split(r" ?\. ?\.", x)[0].strip(), "choose_courses", 1, ends(figure(x).group(1)))
            a["courses"] = [[(m.group(1), float(m.group(2)), None)] for m in (re.match(r"(%s \d{3}(?:-\d)?) .*?\((\d)\)" % subject, y) for y in lines[foot:]) if m]
            lists.insert(0, a)
        elif re.search(r"\b(?:Select|Choose|selected from)\b", x) and not x.startswith("Any "):
            name, many = re.split(r":? ?\. ?\.", x)[0].rstrip(": "), re.search(r"\b(?:Select|Choose)(?: at least)? (one|two|three)\b", x)
            by = re.search(r"(\d) units in", x)
            lists.append(a_list(name, "choose_courses" if many else "choose_units", COUNT[many.group(1)] if many else int(by.group(1)), ends(figure(x).group(1))))
            areas = "of the areas listed below" in x
        elif x.startswith("Area ") and areas:
            areas = True      # the area's first course opens a row, and the courses after its ORs stand beside it
    wild = [a for a in lists if " Any " in a["name"]]
    lists = [a for a in lists if a not in wild]
    lists[1:1] = wild[::-1]
    out_lists = []
    for a in lists:
        seen, kept = set(), []
        for c in a["courses"]:
            pairs = [e for e in c if e[0] == "pair"]
            if pairs:      # each way to meet the choice is a list of its own
                ways = [(e[1], e[2]) if e[0] == "pair" else (e[0], [e]) for e in c]
                a["ways"] = [dict(a_list(w, group=" or ".join(w for w, _ in ways)), courses=[[e] for e in es]) for w, es in ways]
            elif c[0][0] == "COMM 104" and "COMM 104" in seen:
                a["ways"] = [dict(a_list("%s: %s" % (a["name"], " or ".join(e[0] for e in c)), "choose_courses", 1), courses=[[e] for e in c])]
            elif c[0][0] not in seen:
                kept.append(c)
            seen.add(c[0][0])
        ways = a.pop("ways", [])
        out_lists += [dict(a, courses=kept)] + ways if kept else ways
    out.update(outcomes=told(lines, r"(?:MAJOR|CERTIFICATE) - REQUIRED"), lists=out_lists, total=ends(re.search(r"([\d]+(?:-\d+)?)$", lines[foot]).group(1)))
    ge = re.search(r"Cal-GETC \((\d+) units\)$", lines[-1])      # the award's own row; a degree that takes either pattern names LACCD GE after it
    if ge:
        out["general education"] = ends(ge.group(1))
    return out


def west_los_angeles(lines):
    """A program's section of the catalog's one PDF: its title, its state number, its numbered outcomes, then its courses. A degree
    of an area of emphasis prints a bullet a subject, with its numbers; a noncredit certificate prints a row a course, in hours."""
    top = next(i for i, x in enumerate(lines) if x.startswith(("MAJOR CODE", "ACADEMIC PROGRAM CODE")))
    text = flow(lines[top:])
    ask = r"Area of Emphasis Elective Units.*? ?\.{5,} [\d-]+(?= )"
    said, rest = re.split(r" (?=Area of Emphasis Elective Units|Required Courses (?:BSICSKL|VOC ED))", text.split("students will be able to\u2026 ")[1], maxsplit=1)
    out = dict(NO_DEGREE, heading=" ".join(lines[:top]), lists=[], outcomes=[x.strip() for x in re.split(r"(?:^| )\d{1,2}\. (?=[A-Z])", said)[1:]])
    if rest.startswith("Required Courses"):
        a = a_list("Required Courses")
        a["courses"] = [[(c, float(low), float(high) if high else None)]
                        for c, low, high in re.findall(r"((?:BSICSKL|VOC ED) \d{3}CE) [^.]+?\.{5,} (\d+)(?:-(\d+))? hours", rest)]
        return dict(out, lists=[a], total=ends(re.search(r"\(([\d-]+) hours\)", text).group(1)))
    body, foot = rest.split(" Total Elective Units ")
    heads = re.findall(ask, body)
    for head, bullets in zip(heads, re.split(ask, body)[1:]):
        name, figure = re.fullmatch(r"(.+?) ?\.{5,} ([\d-]+)", head).groups()
        pick = re.search(r"choose (\d) from", name)
        a = a_list(name, "choose_courses" if pick else "choose_units", int(pick.group(1)) if pick else int(figure), ends(figure))
        for bullet in bullets.split(" \u2020 Only 1 course")[0].split("\u2022 ")[1:]:
            subject, beside = [], False
            for w in re.findall(r"[A-Z]+(?![\dA-Z])|C?\d{3,4}[A-Z]{0,2}|/|or", bullet):
                if w in ("/", "or"):
                    beside = True
                elif not re.search(r"\d", w):
                    subject = [w] if subject and subject[-1] == "" else subject + [w]
                else:
                    one = (" ".join(x for x in subject if x) + " " + w, None, None)
                    if beside:
                        a["courses"][-1].append(one)
                    else:
                        a["courses"].append([one])
                    subject, beside = subject + [""] if subject[-1] else subject, False
        out["lists"].append(a)
    return dict(out, total=ends(re.search(r"\. ([\d-]+) Total Units", foot).group(1)), degree=ends(re.search(r"Total Units \.+ (\d+)", foot).group(1)))


def harbor_pattern(lines):
    """The Cal-GETC pattern of the addendum: an area opens with its number, name and units, then its courses. A mark or a raised
    date after a number, and what stands in brackets, is no part of it."""
    lists, opens = [], re.compile(r"(\d[A-C]?: .+?):? \((\d)(?: sem[a-z.]*)? units?(?: minimum)?\)")
    heads = [k for k, x in enumerate(lines) if opens.match(x)]
    for k, nxt in zip(heads, heads[1:] + [len(lines)]):
        name, figure = opens.match(lines[k]).groups()
        stop = next((i for i in range(k + 1, nxt) if lines[i].startswith(("\u00b1 Might", "AREA "))), nxt)
        words = re.sub(r"\([^)]*\)", "", " ".join(lines[k + 1:stop]))
        codes, subject, fresh = [], [], True
        for w in re.sub(r"[,;]", " ", words).split():
            number = re.fullmatch(r"(C?\d{3,4}(?:-\d)?[A-Z]?(?=$|[\u00b1*^]|[FS]P?\d\d))[\u00b1*^]*(?:[FS]P?\d\d)?[\u00b1*^]*", w)
            if number:
                codes.append(" ".join(subject + [number.group(1)]))
                fresh = True
            else:
                subject, fresh = [w] if fresh else subject + [w], False
        a = a_list(name, "choose_courses", 2 if figure == "6" else 1, ends(figure))
        if len(codes) == 1:
            a.update(rule="all", minimum=None)
        a["courses"] = [[(c, None, None)] for c in codes]
        lists.append(a)
    return lists


def los_angeles_harbor(lines):
    """A program's section of the catalog's PDF or of its addendum: its title to its plan number, its outcomes, then a row a course,
    'BUS 005 Business Law I (3)'. An 'or' on a line of its own puts the next course beside the one before it. The Cal-GETC
    certificate asks for the pattern, whose lines in the addendum follow it here."""
    top = next(i for i, x in enumerate(lines) if x.startswith("Academic Plan: H"))
    first = next(i for i, x in enumerate(lines) if x.startswith("Program Learning Outcomes: "))
    first = next(i for i in range(first, len(lines)) if re.match(r"\u2022 |1\. ", lines[i]))
    last = next(i for i in range(first, len(lines)) if re.match(r"(?i)Program Requirements|Examples of", lines[i]))
    said = [re.sub(r"^\d\. ", "\u2022 ", x) for x in lines[first:last]]
    if any("(Cal-GETC)" in x for x in lines[:top]):      # one outcome prints without its bullet
        said = [("\u2022 " + x) if x.startswith("Employ ") else x for x in said]
    out = dict(NO_DEGREE, heading=" ".join(lines[:top]), lists=[], outcomes=[x.strip() for x in flow(said).split("\u2022 ")[1:]])
    if "LOS ANGELES HARBOR COLLEGE 2026-2027 ACADEMIC YEAR" in lines:
        own = lines[:lines.index("LOS ANGELES HARBOR COLLEGE 2026-2027 ACADEMIC YEAR")]
        return dict(out, lists=harbor_pattern(lines), total=ends(re.search(r"Total Units (\d+)$", own[-1]).group(1)))
    beside, course = False, re.compile(r"((?:[A-Z]{2,} )+C?\d{3,4}[A-Z]{0,2})\*? .+?\((\d+)(?: hours)?\)$")
    rows = lines[last:]
    foot = next(i for i, x in enumerate(rows) if re.match(r"Total (?:Units|Hours)|Major \(Core and Electives\)", x))
    text = []
    for x in rows[:foot]:      # a long title runs over two lines
        if text and re.match(r"[A-Z ]+C?\d{3}", text[-1]) and not course.match(text[-1]):
            text[-1] += " " + x
        else:
            text.append(x)
    for n, x in enumerate(text):
        m = course.match(x)
        if m:
            one = (m.group(1), float(m.group(2)), None)
            if beside:
                out["lists"][-1]["courses"][-1].append(one)
            else:
                out["lists"][-1]["courses"].append([one])
            beside = False
        elif x == "or":
            beside = True
        elif re.match(r"(?:REQUIRED|COMPLETE THE FOLLOWING) ", x):
            name, figure = re.fullmatch(r"(.+?)(?: \(([\d-]+) units\))?:?", x, re.I).groups()
            out["lists"].append(a_list(name, figure=ends(figure) if figure else None))
        elif x.startswith("ELECTIVE COURSES"):
            many = re.search(r"MINIMUM OF (\d+) UNITS", x).group(1)
            out["lists"].append(a_list("%s %s" % (x, text[n + 1].rstrip(":")), "choose_units", int(many), ends(many)))
    out["total"] = ends(re.search(r"([\d-]+)(?: units)?$", rows[foot]).group(1))
    if rows[foot].startswith("Major "):
        sums = dict(re.fullmatch(r"(.+?)\*? (\d+)", x).groups() for x in rows[foot + 1:foot + 4])
        out.update({"degree": ends(sums["Total Units"]), "general education": ends(sums["Additional LACCD GE Requirements"]), "electives": ends(sums["Additional Degree-applicable Requirements"])})
    return out


IMPERIAL = re.compile(r"^([A-Z]{2,5} C?\d{3,4}[A-Z]?)(?: / ([A-Z]{2,5} \d{3}))?\n.+ \( (?:Active|Historical) \)(?: \(L\))?\n(\d+\.\d)$", re.M)
LABORATORY = re.compile(r"^([A-Z]{2,5} C?\d{3,4}[A-Z]?)\n.+ \( (?:Active|Historical) \) \(L\)$", re.M)


def imperial_lists(text, prefix=""):
    """The lists of one catalog entry: a head opens each, and its courses print on three lines each (code, title with its state, units)."""
    lists, marked = [], []
    parts = re.split(r"(?m)^(?=I{1,2}\. (?:Required|Select|The major|Course)|Required|List [AB]|Emphasis in |A(?:rea|REA) \d)", text)
    for part in parts[1:]:
        head, body = part.split("\n", 1)
        group = re.search(r"(?:^|\n)OR \((BIOL 200) and (202) .+?\)\n\d\.\d\n(.+?)\n\(the group above ends here[^\n]+", body, re.S)
        pair = None
        if group:      # two courses that together are one of the ways to meet the list
            body, pair = body.replace(group.group(), ""), IMPERIAL.findall(group.group(3))
        either = re.search(r"(?m)^Select one from either .+\n", body)
        beside = [m.group(1) for m in IMPERIAL.finditer(body[either.end():body.index("(the group above ends here")])] if either else []
        rows, seen = [], set()
        for code, twin, units in IMPERIAL.findall(body):
            one = [(c, float(units), None) for c in (code, twin) if c]
            if code in beside[1:]:
                rows[-1] += one
            elif code not in seen:
                rows.append(one)
            seen.add(code)
        if re.match(r"Area 5[AB]", head):
            marked += LABORATORY.findall(body)
        if 'marked with a "L"' in head:      # Area 5C: the marked courses of 5A and 5B, whose units stand there, and its own
            rows = [[(c, None, None)] for c in marked] + rows
        if not rows:      # an area that only opens its own lists
            continue
        own = re.match(r"A(?:rea|REA) (?=\d)", head)
        figure = re.search(r"\((\d) semester" if own else r"\((\d+(?:\.\d)?)(?: ?- ?(\d+\.\d))?", head) or re.match(r"(\d+\.\d)$", body.split("\n")[0]) or re.search(r"Select a minimum of (\d+) units", body)
        some = re.search(r"(?:Select |- )(one|two)\b", head, re.I)
        if head.startswith("Emphasis in "):
            figure = re.search(r"Select a minimum of (\d+) units", body)
            a = a_list(head, "choose_units", int(figure.group(1)))
        elif some and not (own and len(rows) == 1):
            a = a_list(re.split(r" - (?:One|Two) ", head)[0] if own else head, "choose_courses", COUNT[some.group(1).lower()])
        else:
            a = a_list(re.split(r" - One ", head)[0] if own else head)
        a.update(name=prefix + a["name"], figure=ends(*figure.groups()), courses=rows)
        lists.append(a)
        if pair:
            a.update(figure=None, group="List A")
            both = sum(float(u) for _, _, u in pair)
            lists.append(dict(a_list("List A: %s and BIOL %s" % group.groups()[:2], figure=(both, both), group="List A"), courses=[[(c, float(u), None)] for c, _, u in pair]))
    return lists


def imperial_valley(lines):
    """A program's entry of the online catalog. A certificate that asks for the major's courses and its own is followed here by the
    major's entry, whose lists come first in the record. University Studies is one entry with three areas; its lines hold one."""
    text = "\n".join(lines)
    own, major = (re.split(r"\n(?=.+ \(MAJOR - A\.S\.\)$)", text, maxsplit=1, flags=re.M) + [""])[:2]
    area = next((x for x in lines if x.startswith("Emphasis in ")), None)
    said = re.search(r"\nLearning Outcome\(s\):\n(.+?)(?:\nCAREER OPPORTUNITIES|$)", own, re.S)
    ge = re.search(r"\(Cal-GETC\)(?: -)? \(?(\d+)(?:\.0)? units", own)
    sums = re.search(r"(?m)^Total : (\d+\.\d)(?:- ?(\d+\.\d))?$", own)
    out = dict(NO_DEGREE, heading=lines[0] + (": " + area if area else ""), outcomes=said.group(1).split("\n") if said else [], total=ends(*sums.groups()))
    label = re.search(r"(?m)^((?:Total )?Major Units)$", own)
    out["lists"] = (imperial_lists(major, label.group(1) + ": ") if major else []) + imperial_lists(own[:sums.start()] if not area else own)
    if ge:
        out["general education"] = ends(ge.group(1))
    return out


READERS = {"los_angeles_pierce": los_angeles_pierce, "west_los_angeles": west_los_angeles, "los_angeles_harbor": los_angeles_harbor,
           "imperial_valley": imperial_valley}

if __name__ == "__main__":
    sys.exit(run(ROUND, BATCH, PAGES, READERS, SIZE))
