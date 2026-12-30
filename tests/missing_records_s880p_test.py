#!/usr/bin/env python3
"""The records of the missing-records round s880p, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261229_missing_14.json holds the programs of Cerro Coso Community College,
Santa Ana College, Laney College and Hartnell College that had no record and that their 2026-27 catalogs print. Their
verdicts stand in kb/reference/programs/catalog_check_round_s880p_2026-12-29.json
(tests/catalog_check_round_s880_test.py guards the round and the batch). tests/fixtures/missing_records_s880p_pages.json
holds the lines each record was read from.

This file holds one reader a college (READERS). WHAT GOES RED HERE: tests/missing_records_common.py, whose run() reads
each record's lines again with them, and aside(), for the one record the loader leaves out.

Offline, no network. tests/catalog_check_round_test.py runs this file (tests/every_test_runs_test.py UNRUN).
"""
import copy
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "kb"))
import _program_requirements_college as C  # noqa: E402
import _program_requirements_hand_filed as HF  # noqa: E402
from missing_records_common import COUNT, NO_DEGREE, SPOILS, a_list, differs, ends, read, run  # noqa: E402

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880p_2026-12-29.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880p_pages.json")
BATCH = HF.MISSING_14
SIZE = {"courses": 1082, "outcomes": 58, "careers": 45}      # what the records hold, all together
FIGURE = r"\d+(?:\.\d+)?(?: ?- ?\d+(?:\.\d+)?)?"               # '3', '2.5', '1 -4', '18 - 26'


def course(code, units=None, pair=None):
    """A course as a row holds it: one figure, two where the page prints a range, none where it prints no units."""
    low, high = ends(units.replace(" ", "")) if units else (None, None)
    return (code, low, None if low == high else high) + ((pair, None) if pair else ())


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
CERRO_HEAD = re.compile(r"^(?:Required Core:|Complete (?:all|the following courses)|Select |Choose a minimum |List [A-C]( - .*)?$|Semester I+$)")
CERRO_ROW = re.compile(r"^(or )?([A-Z]{2,4}) ?(C?\d{3,4}[A-Z]?)\*?(?= |$)")
CERRO_ASIDE = {"public relations, and advertising.", "The degree also prepares more generally for various other", "careers, including law, communications, government, and", "a number of business environments.",
               "Complete the following general education pattern.", "OPTION B Cal-GETC – California General Education Transfer", "Curriculum"}      # words of the page's other column, between two rows


def cerro_coso(lines):
    """A section of the catalog's PDF. A row starts with its code; its figure closes the row, or closes the row's title where the page
    prints the codes first and the titles beside them, so each figure goes to the first code still without one."""
    flow, first = " ".join(lines), lines.index("Courses")
    told = next(i for i, x in enumerate(lines) if x.startswith("Upon successful completion of the program, "))
    told = next(i for i in range(told, first) if lines[i].startswith("\uf06e"))
    units = re.search(r"(\d+(?:-\d+)?) units in (?:the )?(?:major|area of emphasis)", re.sub(r"\s+", " ", flow)) or re.search(r"\((\d+) units\)", flow)
    patterns = [ends(m.group(1)) for m in (re.match(r"^\((\d+) Units\)$", x) for x in lines) if m]
    out = {"heading": lines[0], "lists": [], "total": ends(units.group(1)), "outcomes": [x.strip() for x in " ".join(lines[told:first]).split("\uf06e")[1:]], **NO_DEGREE}
    if patterns:
        out["degree"] = ends(re.search(r"\((\d+) ?units total", flow).group(1))
        out["general education"] = (min(p[0] for p in patterns), max(p[1] for p in patterns))
    asks, open_, naming = [], [], False      # each list's words, the rows still without a figure, and whether a list's words go on
    for x in lines[first + 1:]:
        if x == "Conditions of Enrollment" or (x.startswith("Complete one of the following general education") and not open_):
            break
        row = CERRO_ROW.match(x)
        if x in CERRO_ASIDE:
            continue
        if CERRO_HEAD.match(x) and not (naming and re.match(r"^List [A-C]$", x)):
            if re.match(r"^(?:List [AB]|Area [AB])$", x):
                continue                              # a part of the list above it
            asks.append(x)
            out["lists"].append(a_list(None))
            naming = not re.search(r"[:.]$|^Semester ", x)
        elif naming and not row:
            asks[-1] += " " + x
            naming = not re.search(r"[:.]$", x)
        elif row and asks:
            naming, entry = False, [course("%s %s" % row.groups()[1:])]
            rows = out["lists"][-1]["courses"]
            if row.group(1):
                rows[-1] += entry
                open_.append((rows[-1], len(rows[-1]) - 1))
            else:
                rows.append(entry)
                open_.append((entry, 0))
        elif asks and re.match(r"^For (?:depth|breadth) of study, ", x) or asks and asks[-1].count("For depth of study") and not out["lists"][-1]["courses"]:
            asks[-1] += " " + x
        figure = re.search(r"(?:\.+ ?|(?<=[a-z])|(?<=[a-z] ))(\d(?:\.\d)?)(?: Units?)?$", x) if open_ else None
        if figure:
            entry, i = open_.pop(0)
            entry[i] = course(entry[i][0], figure.group(1))
    assert not open_, open_
    for b, ask in zip(out["lists"], asks):
        b["name"] = ask.rstrip(":.")
        many, some = re.search(r"\b(\d+) units\b", ask), re.search(r"\b(one|two|any)\b(?= of the following| course)", ask.rpartition("; or ")[2])
        if many:
            b.update(rule="choose_units", minimum=int(many.group(1)), figure=ends(many.group(1)))
        elif some and ask.startswith(("Select", "List")):
            b.update(rule="choose_courses", minimum=COUNT.get(some.group(1), 1))
    out["lists"] = [b for b in out["lists"] if b["courses"] or b["rule"] != "all"]      # 'Complete all of the following courses', over three semesters' own lists
    return out


SAC_CODE = re.compile(r"^[A-Z]{2,5} C?\d{2,4}[A-Z]{0,2}$")


def santa_ana(lines):
    """An entry of the online catalog; three of the records take another shape, which the lines themselves show."""
    entries = [i - 1 for i, x in enumerate(lines) if x.startswith("Program Code: ")]
    if "Requirements" not in lines:
        return santa_ana_pattern(lines) if any(x.startswith("Area 1A: ") for x in lines) else santa_ana_book(lines)
    parts = [santa_ana_entry(lines[a:b]) for a, b in zip(entries, entries[1:] + [len(lines)])]
    if len(parts) == 1:
        return parts[0]
    # One degree in two entries, one for each emphasis: the first list is the same in both, and the lists after it are two ways to finish.
    ways = [re.search(r" - (.+ Emphasis): ", p["heading"]).group(1) for p in parts]
    core = [(p["lists"][0]["courses"], p["lists"][0]["figure"], p["outcomes"]) for p in parts]
    assert core[0] == core[1], "the two entries print one core and one set of outcomes"
    after = [dict(b, name="Option %d: %s: %s" % (n, way, b["name"].replace(" - " + way, "")), group=" or ".join(ways)) for n, (p, way) in enumerate(zip(parts, ways), 1) for b in p["lists"][1:]]
    totals = [p["total"] for p in parts]
    return dict(parts[0], total=(min(t[0] for t in totals), max(t[1] for t in totals)), lists=parts[0]["lists"][:1] + after)


def santa_ana_entry(lines):
    """A course is three lines: its code, its title with the course's state ('( Active )') and its units; 'OR' joins the next one to it. A list is its words and a
    figure. It asks for every course where its rows add up to that figure, for so many courses where its words say so, and for its low figure otherwise."""
    figure = lambda x: ends(x.replace(" ", "")) if re.fullmatch(r"\d+\.\d(?:- ?\d+\.\d)?", x) else None
    end = next(i for i, x in enumerate(lines) if x.startswith("Total : "))
    L, out = lines[lines.index("Requirements") + 1:end], []
    row = lambda i: i + 2 < len(L) and SAC_CODE.match(L[i]) and re.search(r" \( (?:Active|Historical) \)", L[i + 1]) and figure(L[i + 2])
    i, joined, either = 0, False, None
    while i < len(L):
        if row(i):
            entry = course(L[i], L[i + 2])
            out[-1]["courses"][-1].append(entry) if joined else out[-1]["courses"].append([entry])
            i, joined = i + 3, False
        elif L[i] == "OR":
            i, joined = i + 1, True
        elif figure(L[i]) or L[i].startswith("(the group above ends here"):
            i += 1                                       # the figure or the end of a pair of courses
        else:
            words = []
            while i < len(L) and not figure(L[i]) and not row(i):
                words.append(L[i])
                i += 1
            name, asks = " ".join(words).rstrip(":"), figure(L[i]) if i < len(L) else None
            if words[0].startswith("Emphasis: "):        # what each of the lists under it asks for
                either = (int(re.search(r"additional minimum of (\d+) units", name).group(1)), asks)
            elif asks and not (row(i + 1) and L[i + 2].startswith(name + " ( ")):      # words that are the title of the course under them name a pair
                out.append(a_list(name, figure=asks))
                if either:
                    out[-1].update(rule="choose_units", minimum=either[0], figure=either[1], group="Emphasis")
    for b in out:
        pick = re.search(r"\(Choose (\d)\)|^Select ([A-Z]+) course", b["name"])
        whole = [(min(e[1] for e in r), max(e[2] or e[1] for e in r)) for r in b["courses"]]
        if pick:
            b.update(rule="choose_courses", minimum=int(pick.group(1) or COUNT[pick.group(2).lower()]), courses=[[e] for r in b["courses"] for e in r])
        elif b["rule"] == "all" and ("high school credits" in b["name"] or " credits (" in b["name"] or (sum(x[0] for x in whole), sum(x[1] for x in whole)) != b["figure"]):
            b.update(rule="choose_units", minimum=b["figure"][0])
    return {"heading": lines[0], "lists": out, "total": figure(lines[end][len("Total : "):]), "outcomes": lines[lines.index("Learning Outcome(s):") + 1:], **NO_DEGREE}


def santa_ana_book(lines):
    """A section of the catalog's PDF, whose lines break anywhere: read as one run of words."""
    flow = re.match(r"^(.+?) Program Code: .+ Learning Outcome\(s\): (.+) (Courses) (\d+\.\d) (.+) Total: (\d+\.\d)$", " ".join(lines))
    heading, told, name, asks, rows, total = flow.groups()
    b = a_list(name, figure=ends(asks))
    b["courses"] = [[course(code, units)] for code, units in re.findall(r"([A-Z]{4} \d{3}[A-Z]?) (?:(?!\d\.\d).)+(\d\.\d)", rows)]
    assert sum(r[0][1] for r in b["courses"]) == b["figure"][0]      # every course of it
    return {"heading": heading, "lists": [b], "total": ends(total), "outcomes": [x.strip() for x in re.split(r"(?:^|(?<=\. ))\d\. ", told) if x.strip()], **NO_DEGREE}


def santa_ana_pattern(lines):
    """The certificate asks for the general education pattern. The pattern's page names a course by its subject and its number ('English C1000 or C1000H'); the PDF's
    contents print each subject's code ('English (ENGL)....312') and its index each course's ('ENGL C1000 (C-ID ENGL 100)....')."""
    plain = lambda x: re.sub(r"[^a-z]+", " ", x.lower().replace("&", "and")).strip()
    names = [(plain(m.group(1)), m.group(2)) for m in (re.match(r"^(.+) \(([A-Z]{2,5})\)\.\.", x) for x in lines) if m]
    index = {m.group(1) for m in (re.match(r"^([A-Z]{2,5} C?\d{3,4}[A-Z]{0,2})(?= \(|\.|$)", x) for x in lines) if m}

    def code(subject, number):
        s = plain(subject)
        found = [c for c in [c for n, c in names if n == s] or [c for n, c in names if n.startswith(s) or n.endswith(s)] if "%s %s" % (c, number) in index]
        assert len(found) == 1, (subject, number, found)
        return "%s %s" % (found[0], number)
    out, told = [], lines.index("Learning Outcome(s):") + 1
    start, stop = next(i for i, x in enumerate(lines) if x.startswith("Area 1: ")), next(i for i, x in enumerate(lines) if re.search(r"\([A-Z]{2,5}\)\.\.", x))
    for i in range(start, stop):
        asks = re.match(r"^Minimum Required: (\d) courses?, (\d) semester .*?(?:total (\d) semester .*)?$", lines[i])
        if re.match(r"^(?:Area|Group) \w+: ", lines[i]):
            head = lines[i]
        elif asks:
            out.append(a_list(head, "choose_courses", int(asks.group(1)), ends(asks.group(3) or asks.group(2))))
        elif not lines[i].startswith(("Minimum Required: ", "Important: ")):
            said = re.sub(r"\([^()]*\)", "", lines[i])
            subject = re.match(r"^\D+?(?= C?\d)", said).group(0)
            for joint, number in re.findall(r"(,|\bor\b|^\D+?) *(?<![\dA-Z])(C?\d{3,4}[A-Z]{0,2})\b", said):
                entry = course(code(subject, number))
                out[-1]["courses"][-1].append(entry) if joint == "or" else out[-1]["courses"].append([entry])
    out = [b for b in out if b["courses"]]              # a heading over two others names no course of its own
    total = re.search(r"This pattern requires a minimum of (\d+) semester units\.", " ".join(lines)).group(1)
    return {"heading": lines[0], "lists": out, "total": ends(total), "outcomes": lines[told:lines.index("California General Education Transfer Curriculum")], **NO_DEGREE}


LANEY_PART = re.compile(r"^(?:1[ABC]: |AREA 2 – |3[AB] |At least 2 courses: 6 |5[ABC] |1 course, 3 semester \(or 4 quarter\) units$)")


def laney(lines):
    """The Cal-GETC certificate. One line of the catalog's page names every area with what it asks for; the college's form prints the courses, three columns
    a line. A number that follows another with no comma between them opens the next column, and a column with no subject goes on with the one above it."""
    words = next(x for x in lines if x.startswith("The California General Education Transfer Curriculum is comprised of courses taught"))
    asks = re.findall(r"((?:AREA \d [-–] |\d[A-C]: )[A-Z ]+?) \((?:(One|Two|Three) [Cc]ourses?: )?(?:[^()]*?[a-z]\. )?[^()]*?(\d) semester", words)
    parts = {name[0] for name, *_ in asks if name[1:3] == "A:"}                          # 1, 3 and 5 are taken by their own parts
    out = [a_list(name, "choose_courses", COUNT[many.lower()] if many else 1, ends(units)) for name, many, units in asks if not (name.startswith("AREA") and name[5] in parts)]
    starts = [i for i, x in enumerate(lines) if LANEY_PART.match(x)] + [next(i for i, x in enumerate(lines) if x.startswith("Note: A minimum"))]
    assert len(starts) == len(out) + 1, (len(starts), len(out))
    labs = []
    for b, i, j in zip(out, starts, starts[1:]):
        above, found = {}, []                                                            # the subject each column ended with
        for x in lines[i + 1:j]:
            column, last = -1, ","
            for token in x.replace(",", ", ").split():
                if not re.search(r"\d", token):
                    column, last = column + 1, ","
                    above[column] = token
                    continue
                if not last.endswith(","):
                    column += 1
                    above.setdefault(column, above.get(column - 1))
                elif column < 0:
                    column = 0
                number, mark = re.match(r"^(C?\d+[A-Z]{0,2})(?:(?<=[A-Z])\d)?((?:\(L\))?)[\^*#]*,?$", token).groups()
                found.append((above[column], number, mark))
                last = token
        found.sort(key=lambda e: e[0])
        if b["name"].startswith("5C"):                                                   # every course marked (L), and the two laboratories it names itself
            found = labs + [(s, n + "L", "") for s, n, _ in found]
        labs += [(s, n, "") for s, n, mark in found if mark]
        b["courses"] = [[course("%s %s" % (s, n))] for s, n, _ in found]
    return {"heading": lines[0], "lists": out, "total": ends(re.search(r"totalling (\d+) semester unit", " ".join(lines)).group(1)), "outcomes": [], **NO_DEGREE}


def hartnell(lines):
    """A program's own page. A course is one line, its code run into its title and its units into the end ('BIO6LPhysiology Laboratory2 cr'), or a code alone, or
    three lines; an 'or' at a title's end joins the next course to it. A list's name runs into what it asks for. An open tab is the one area of a degree
    with several; the panels the page keeps closed stand after it."""
    span = lambda words: ends(re.sub(r"\s", "", words))
    ask = re.compile(r"^(.*?)Complete (ALL of the following Courses|at least (\d+) (?:of the following courses|course in the following course sets)):(?:(%s) cr)?$" % FIGURE)
    one = re.compile(r"^([A-Z]+(?:C\d{4}|\d{1,3})(?:[A-Z](?=[A-Z][a-z]))?)([A-Z&].*?)( or)?(\d+(?:\.\d+)?(?: - \d+(?:\.\d+)?)?) cr$")
    told, last = lines.index("Program Outcomes"), lines.index("Total Required Credits")
    tab = next((x[len("[Tab: "):] for x in lines if x.startswith("[Tab: ")), None)
    closed, opened, panel, joined, i = [], [], tab, False, 0
    here = opened
    while i < told:
        x = lines[i]
        if x.startswith("--- a tab panel the capture leaves out: "):
            panel, here = x.split(": ", 1)[1], closed
        a, row = ask.match(x), one.match(x)
        if a:
            own, many = a.group(1), int(a.group(3)) if a.group(3) else None
            if panel is None:                            # a page with one list after another: the line above the first names them all
                own = own or here[-1]["name"] if here else lines[i - 1] + ": " + x.rstrip(":")
            elif panel == tab:
                own = tab + ": Complete " + a.group(2)
            elif panel != "Program Requirements":        # that panel is the page's own; a list in it goes by its own name
                own = panel + (": " + own if own else "")
            here.append(a_list(own, "recommended" if many == 0 else "choose_courses" if many else "all", many or None, span(a.group(4)) if a.group(4) else None))
            joined = False
        elif here and (row or re.fullmatch(r"[A-Z]{2,5}\d{1,4}[A-Z]?", x)):
            if row:
                entry, more = course(row.group(1), row.group(4)), bool(row.group(3))
            elif lines[i + 2] == "0 cr":                 # three lines, and no credit
                entry, more = course(x), lines[i + 1].endswith(" or")
                i += 2
            else:
                entry, more = course(x), False
            here[-1]["courses"][-1].append(entry) if joined else here[-1]["courses"].append([entry])
            joined = more
        elif here and re.match(r"^Local GE ?- Area \d", x):       # the set of the general education pattern a list takes its course from
            here[-1]["name"] += " (%s)" % re.match(r"^Local GE ?- Area \d", x).group(0)
        i += 1
    hours, asked = "Non Credit - Total hours", [int(m.group(1)) for m in (re.match(r"^(\d) units required", x) for x in lines) if m]
    total = lines[lines.index(hours) + 1] if hours in lines else None if tab else re.match(r"^(.*) credits$", lines[lines.index("Program Requirements") + 1]).group(1)
    out = {"heading": lines[0] + (", " + tab if tab else ""), "lists": closed + opened, "total": span(total) if total else None, "outcomes": [], **NO_DEGREE}
    if lines[last + 1] != "0":
        out["degree"] = ends(lines[last + 1])
    if asked:
        out["general education"] = ends(str(sum(asked)))
    for x in lines[told + 2:]:
        if x.startswith(("*", "Hartnell College ")):     # a note on a fee; the next page
            break
        if x == "Outcome":
            out["outcomes"].append("")
        else:
            out["outcomes"][-1] = (out["outcomes"][-1] + " " + x).strip()
    return out


READERS = {"cerro_coso_community": cerro_coso, "santa_ana": santa_ana, "laney": laney, "hartnell": hartnell}


def aside():
    """Hartnell's 31590, read from the same catalog and kept beside the batch: the loader's title rule leaves out a record of its
    tab. The record says what the page says, a changed copy does not, and the rule still refuses the tab. Once it no longer
    does, the record is filed and this check goes."""
    college = os.path.join("kb", "program_requirements_college", "hartnell")
    filed, page = read(os.path.join(college, "held_for_person", "31590.json")), read(PAGES)["aside"]["31590"]
    wrong = differs(filed, page, hartnell)
    print("%s  31590 stands beside the batch, and its page and its record read the same, list by list: %r" % ("FAIL" if wrong else "ok  ", wrong[:3]))
    missed = []
    for what, change in SPOILS.items():
        bad = copy.deepcopy(filed)
        change(bad["record"])
        missed += [] if differs(bad, page, hartnell) else [what]
    print("%s  red on each of the %d changes to it: %r" % ("FAIL" if missed else "ok  ", len(SPOILS), missed))
    title = {s["control_number"]: C._plain(s["title"]) for s in read(os.path.join(college, "sources.json"))}
    tab = next(e["name"] for e in read(os.path.join(college, "capture.json"))["coursedog"]["catalog"] if e["code"] == "AS.RCP")
    refused = C.tab_names_another(filed["title"], C.cd_name_title_kind(tab)[0], {t for cn, t in title.items() if cn != "31590"})
    print("%s  the loader takes the tab %r for 44537's, %r" % ("ok  " if refused and title["44537"] == C._plain(tab) else "FAIL", tab, title["44537"]))
    return 1 if wrong or missed or not refused or title["44537"] != C._plain(tab) else 0


if __name__ == "__main__":
    sys.exit(max(run(ROUND, BATCH, PAGES, READERS, SIZE), aside()))
