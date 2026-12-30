#!/usr/bin/env python3
"""The records of the missing-records round s880y, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261230_missing_23.json holds the programs of Coalinga, De Anza, Foothill, Madera,
Moreno Valley, American River, Compton and Reedley Colleges that had no record and that their 2026-27 catalogs print. Their
verdicts stand in kb/reference/programs/catalog_check_round_s880y_2026-12-30.json. tests/fixtures/missing_records_s880y_pages.json
holds the lines each record was read from.

This file holds one reader a college (READERS). WHAT GOES RED HERE: tests/missing_records_common.py, whose run() reads
each record's lines again with them.

Offline, no network.
"""
import itertools
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from missing_records_common import COUNT, NO_DEGREE, a_list, ends, run  # noqa: E402

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880y_2026-12-30.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880y_pages.json")
BATCH = "hand_filed_20261230_missing_23"
SIZE = {"courses": 1769, "outcomes": 100, "careers": 54}       # what the records hold, all together


def course(code, units=None):
    """A course as a row holds it: one figure, two where the page prints a range, none where it prints no units."""
    low, high = ends(units.replace(" ", "")) if units else (None, None)
    return (code, low, None if low == high else high)


def between(lines, start, *stops):
    """The lines between a line that begins with one word and the next one that begins with another; none where the first does not stand."""
    at = next((i for i, x in enumerate(lines) if x.startswith(start)), len(lines))
    return list(itertools.takewhile(lambda x: not x.startswith(stops), lines[at + 1:]))


def bullets(lines):
    """Outcomes with a mark each, put together again where the page breaks them over lines."""
    out = []
    for x in lines:
        if x.startswith("\u2022 "):
            out.append(x[2:])
        else:
            out[-1] += ("" if out[-1][-1] in "/-" else " ") + x
    return out


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
def coalinga(lines):
    """A program's page: a row is a code, a title and its units on one line, and 'or' puts a course in the place of the one above.
    The Cal-GETC page names its areas with their units. The pattern's page names their courses by subject ('History 004A, 004B'),
    and the printed catalog lists each course once, with its code and its units, in the order the pattern first names them."""
    pattern = lines[0].endswith("Cal-GETC")
    out = {"heading": lines[0 if pattern else 1], "lists": [], "total": None, "outcomes": [x for x in lines if x.startswith("Students will ")], **NO_DEGREE}
    way, areas = None, {}
    for x in lines:
        row = re.match(r"^(or )?([A-Z]{2,8} C?\d{3,4}[A-Z]?) .* ([\d.]+)$", x)
        last = re.search(r" ([\d.]+(?: ?- ?[\d.]+)?)$", x)
        figure = ends(last.group(1).replace(" ", "")) if last else None
        area = re.match(r"^(Area (\d[ABC]?): .*) [\d-]+$", x)
        if area:
            areas[area.group(2)] = this = a_list(area.group(1), "choose_courses", 2 if "(2 courses" in x else 1, figure)
            out["lists"].append(this)
        elif x == "Choose one of the following options:":
            way = x[:-1]
        elif re.match(r"^(?:Required Core Courses|Option \d: )", x) and not pattern:
            units = re.search(r"\(([\d-]+) Units\)", x)
            out["lists"].append(a_list(x, figure=ends(units.group(1)) if units else None, group=way))
            if "must be selected" in x:
                out["lists"][-1].update(rule="choose_units", minimum=int(units.group(1)))
        elif re.match(r"^Total (?:Core Courses|\w+ Option) ", x):
            out["lists"][-1]["figure"] = figure
        elif re.match(r"^Total (?:(?:Major|Certificate) Units )?\d", x):
            out["total"] = figure
        elif x.startswith("Total Degree Units "):
            out["degree"] = figure
        elif x.startswith("General Education (GE) Units "):
            out["general education"] = figure
        elif x.startswith("Elective Units "):
            out["electives"] = tuple(sorted(figure))
        elif row and not pattern:
            one = course(*row.groups()[1:])
            if row.group(1):
                out["lists"][-1]["courses"][-1].append(one)
            else:
                out["lists"][-1]["courses"].append([one])
    listed = iter([m for m in (re.match(r"^([A-Z]{2,8} (C?\d{3,4}[A-Z]{0,2})) .*(?:\((\d)\)|\. (\d))$", x) for x in lines) if m and pattern])
    known, at = {}, None
    for x in lines if pattern else ():
        area = re.match(r"^(?:Area )?(\d[ABC]?)\. ", x)
        named = re.match(r"^([A-Z][A-Za-z ]*[a-z]),? ((?:C?\d{3,4}[A-Z]{0,2}\*?(?:, |$))+)$", x)
        at = area.group(1) if area else at
        for number in re.findall(r"C?\d{3,4}[A-Z]{0,2}", named.group(2)) if named else ():
            key = (named.group(1).rstrip("s"), number)
            if key not in known:
                m = next(listed)
                assert m.group(2) == number, (key, m.group(0))
                known[key] = (m.group(1), m.group(3) or m.group(4))
            areas[at]["courses"].append([course(known[key][0], None if at == "5C" else known[key][1])])      # the laboratory area prints none of its own
    return out


def de_anza(lines):
    """A program's page: 'HTEC 50 Introduction to Health Technologies 2', with 'Units' on the next line. The Cal-GETC certificate names no
    course: the line under 'Program Requirements' sends its reader to the pattern."""
    kind = "Certificate of Achievement"
    out = {"heading": next(x for x in lines[:2] if not x.startswith(kind)), "lists": [], "total": ends(re.search(r"\bTotal Required: (\d+) Units", " ".join(lines)).group(1)),
           "outcomes": between(lines, "Upon completion, students will be able to", kind, "Program Requirements"), **NO_DEGREE}
    for x, following in zip(lines, lines[1:]):
        name, row = re.match(r"^(Required Core.*): \((\d+) Units\)$", x), re.match(r"^([A-Z]{4} \d+[A-Z]?) .* ([\d.]+)$", x)
        if name:
            out["lists"].append(a_list(name.group(1), figure=ends(name.group(2))))
        elif row and following == "Units":
            out["lists"][-1]["courses"].append([course(*row.groups())])
    if not out["lists"]:
        at = lines.index("Program Requirements")
        out["lists"].append(a_list(" ".join(lines[at:at + 2]), "choose_units", int(out["total"][0]), out["total"]))
    return out


FOOTHILL = r"(?:[A-Z]{2,5}|[A-Z] [A-Z]) (?:C\d{4}|\d+)[A-Z]*"


def foothill(lines):
    """A program's page. In a list to choose from, a code stands on one line and its title on the next, with no units; elsewhere a code, a
    title and its units stand on one line. 'or' puts a course in the place of the one above. A page whose certificate asks for what
    its degree asks for, or that has no degree, is read as the certificate. The Cal-GETC courses have their units on the pattern's page."""
    says = lambda word: next((x[len(word):] for x in lines if x.startswith(word)), None)
    pattern = lines[0].endswith("Cal-GETC")
    certificate = says("Certificate(s): ") and says("Major: ") in (None, says("Certificate(s): "))
    told = [x for x in between(lines, "Program Learning Outcomes", "Career Opportunities", "Award Type(s)") if not x.endswith(":")]
    out = {"heading": "Certificate of Achievement in " + says("Certificate of Achievement in ") if certificate else lines[0], "lists": [], "total": None, "outcomes": told, **NO_DEGREE}
    i, head, way = lines.index("Course List" if pattern else "Core and Support Courses") + 1, None, None
    while not (lines[i] == "Certificate Requirements" or out["total"] and "ELECTIVE COURSE" not in lines):
        x, below = lines[i], lines[i + 1]
        row = re.match(r"^(or )?(%s)(?:$| .* ([\d.]+)$)" % FOOTHILL, x)
        ask = re.match(r"^((?:Select|Complete) (?:at least )?(\w+) (units|courses?)\b.*): ([\d-]+)$", x)
        if row:
            joined, code, units = row.groups()
            if joined:
                out["lists"][-1]["courses"][-1].append(course(code, units))
            else:
                out["lists"][-1]["courses"].append([course(code, units)])
            i += 0 if units else 1                            # its title is the next line
        elif ask and not re.search(r"Area \d[ABC]", x):
            words, count, kind, figure = ask.groups()
            asks = dict(rule="choose_units" if kind == "units" else "choose_courses", minimum=int(count) if count.isdigit() else COUNT[count], figure=ends(figure))
            if "one of the following concentrations" in words:
                way = dict(asks, group="%s: %s" % (head, words))
            else:
                out["lists"].append(a_list(head if pattern else "%s: %s" % (head, words), **asks))
        elif re.match(r"^Area \d[ABC]: ", x):
            out["lists"].append(a_list(x, "choose_courses", 1))
        elif x.startswith("Total Units "):
            out["total"], way = ends(x[12:]), None
        elif way and re.match(r"^%s$" % FOOTHILL, below):
            out["lists"].append(a_list("%s: %s" % (head, x), **way))
        elif x == "CORE COURSES" or x == "Core Courses" and re.match(r"^%s .* [\d.]+$" % FOOTHILL, below):
            out["lists"].append(a_list(x))
        elif x == "ELECTIVE COURSE":
            out["lists"].append(a_list(x, "recommended"))
        elif x in ("Core Courses", "Support Courses") or x.startswith("Area "):
            head = x
        i += 1
    if out["lists"][0]["name"] == "CORE COURSES":             # its one list, a term at a time
        out["lists"][0]["figure"] = out["total"]
    cells = [re.match(r"^(%s) .* ([\d.]+(?:-[\d.]+)?)$" % FOOTHILL, c) for x in lines[i:] for c in x.split(" \u00b7 ")] if pattern else []
    units = {m.group(1): m.group(2) for m in cells if m}
    for these in [c for b in out["lists"] for c in b["courses"]] if pattern else ():
        these[0] = course(these[0][0], units[these[0][0]])
    return out


FIGURE = re.compile(r"^\d+\.\d+(?:-\d+\.\d+)?$")               # a line that is a figure and nothing else


def stacked(lines, outcomes):
    """A list is a name with its figure under it, and a row a code, a title and its units on three lines. In a choice every course stands
    for itself, so the 'OR' between two of them says no more than the name does."""
    out = {"heading": lines[0], "lists": [], "total": None, "outcomes": outcomes, **NO_DEGREE}
    i = next(n for n, x in enumerate(lines[1:]) if FIGURE.match(x))
    while out["total"] is None:
        x, below = (lines + [""])[i:i + 2]
        if x.startswith("Total"):
            out["total"] = ends(x.split(":")[1].strip())
        elif x == "OR":
            i += 1
        elif FIGURE.match(below):
            pick = re.search(r"\b(one|two) (?:of|courses?)\b", x, re.I)
            out["lists"].append(a_list(x.rstrip(":"), "choose_courses" if pick else "all", COUNT[pick.group(1).lower()] if pick else None, ends(below)))
            i += 2
        else:
            out["lists"][-1]["courses"].append([course(x, lines[i + 2])])
            i += 3
    return out


OLDER = {"SOC": "SOCI", "CHDEV": "CDEV"}                     # a subject's code before the change, and since


def madera_areas(lines):
    """The Cal-GETC pattern names its courses by subject ('English C1000, C1000H'). The catalog's list of transfer courses has each
    subject's code, and its list of renumbered courses the code a course takes ('ASTRO-10 ... ASTR C1000'). An (L) marks a laboratory."""
    start = next(i for i, x in enumerate(lines) if re.match(r"^[A-Z][A-Za-z ]+ \([A-Z]+\)", x))
    codes, numbers, now = {"Mathematics": "MATH"}, {}, {}
    for x in lines[start:]:
        subject, change = re.match(r"^([A-Z][A-Za-z ]+) \(([A-Z]+)\)(.*)$", x), re.match(r"^([A-Z]+)-(\d+[A-Z]*) .*? ([A-Z]{3,4})[- ]+(C\d{4}[A-Z]*) ", x)
        if subject:
            codes[subject.group(1)] = subject.group(2)
            numbers[subject.group(2)] = re.findall(r"C?\d+[A-Z]*", subject.group(3))
        elif change:
            old, number, new, its = change.groups()
            now[(OLDER.get(old, old), number)] = "%s %s" % (new, its)
    out, labs = [], []
    for x in lines[:start]:
        area = re.match(r"^(?:Area \d|(\d[ABC])): ", x)
        ask = re.match(r"^(One|Two) courses? (?:required|from) .*?\((three|six) semester units\)", x)
        row = re.match(r"^([A-Z][A-Za-z ]+) ((?:C?\d+[A-Z]*(?:\(L\))?(?:, ?|$))+)$", x)
        if area:
            out.append(a_list(x, "choose_courses", 1))
            part = area.group(1)
        elif ask:
            out[-1].update(minimum=COUNT[ask.group(1).lower()], figure=(float(COUNT[ask.group(2)]),) * 2)
        elif row:
            subject = codes[row.group(1)]
            for number, lab in re.findall(r"(C?\d+[A-Z]*)(\(L\))?", row.group(2)):
                if part == "5C" and ((subject, number + "L") in now or number + "L" in numbers[subject]):      # a laboratory with a number of its own
                    number += "L"
                moved = now.get((subject, number)) or (subject == "ART" and number in numbers["ARTH"] and "ARTH " + number)      # art history has a code of its own
                one = [course("%s %s" % (subject, number))] + ([course(moved)] if moved else [])
                if part != "5C" or one not in labs:
                    out[-1]["courses"].append(one)
                labs += [one] if lab else []
        elif x.startswith("One course from 5A or 5B marked with (L)"):
            out[-1]["courses"] = list(labs)
    return [b for b in out if b["courses"]]


def madera(lines):
    """A program's page, or the Cal-GETC pattern, which the state names in full."""
    if "General Education Transfer Curriculum" not in lines[0]:
        return stacked(lines, between(lines, "Learning Outcome(s):", "Required Core Courses"))
    name = re.search(r"California General Education Transfer Curriculum", lines[0]).group(0)
    return {"heading": name + " (Cal-GETC)", "lists": madera_areas(lines), "total": ends(re.match(r"^Up to (\d+) ", lines[-1]).group(1)), "outcomes": [], **NO_DEGREE}


def moreno_valley(lines):
    """A program's entry: 'Units: 61.50' under the name of its list. The dental hygiene rows stand term by term."""
    rows = [re.sub(r"^Units: ", "", x) for x in lines if x not in ("COURSE", "TITLE", "UNITS") and not re.match(r"^(?:Fall|Winter Intersession|Spring|Summer):$", x)]
    return stacked(rows, between(lines, "Upon successful completion of this program", "Program Requirements"))


def american_river(lines):
    """Two columns of the printed catalog: a code breaks from its number and a title over lines, so a list is one text here. In a list to
    choose from every course stands for itself, after 'or' as well. '41' is four units and the mark of note 1."""
    at, stop = next(i for i, x in enumerate(lines) if x.endswith(" Requirements")), lines.index("Student Learning Outcomes")
    told = between(lines, "Upon completion of this program", "Career Information", "California General Education Transfer Curriculum")
    out = {"heading": lines[0] if lines[0].startswith("A.A. in ") else " ".join(lines[:2]), "lists": [], "total": None, "outcomes": bullets(told), **NO_DEGREE}
    asked, texts = [x for x in lines[at:stop] if x not in ("Course", "Code Course Title Units", "Course Code Course Title Units")], []
    for before, x in zip([""] + asked, asked):
        ask = re.match(r"^(A minimum of (\d+) units from the following): ", x)
        if x == "Degree Requirements":
            out["lists"].append(a_list(x))
            texts.append([])
        elif ask:
            way = before if before in ("Guitarists/Pianists/Composers", "Instrumentalists", "Vocalists") else None
            out["lists"].append(a_list("%s: %s" % (way, ask.group(1)) if way else ask.group(1), "choose_units", int(ask.group(2)), ends(ask.group(2)), "Area of specialization" if way else None))
            texts.append([])
        elif x.startswith("Total Units: "):
            out["total"] = ends(x[13:])
        elif texts:
            texts[-1].append(x)
    for this, words in zip(out["lists"], texts):
        for code, bracket, plain in re.findall(r"\b([A-Z]{2,6} (?:C\d{4}|\d{3})[A-Z]?) .*?(?: \((\d)\)| (\d)(?= [A-Z]{2,6} \d{3}|$))", " ".join(words)):
            this["courses"].append([course(code, bracket or plain)])
    if "2026-2027 Cal-GETC Requirements" in lines:
        out["lists"] = american_river_areas(" ".join(lines[lines.index("2026-2027 Cal-GETC Requirements") + 1:]))
    out["lists"] = [b for b in out["lists"] if b["courses"]]
    return out


def american_river_areas(text):
    """The pattern's areas, each a number, a name and its codes. A sentence before them says how many courses and units an area asks for."""
    out, asks = [], {}
    for part in re.split(r"(?<!\S)(?=\d[ABC]?\. [A-Z])", text):
        code = re.search(r"\b[A-Z]{2,6} C?\d{3,4}", part)
        ask = re.search(r"Choose (one|two) courses? .*?\b(three|six) (?:units|semester)", part)
        if ask or "Choose" in part:
            asks = dict(minimum=COUNT[ask.group(1)] if ask else 1, figure=(float(COUNT[ask.group(2)]),) * 2 if ask else None)
        elif code:
            out.append(a_list(part[:code.start()].strip(), "choose_courses", **asks))
            out[-1]["courses"] = [[course(c)] for c in re.findall(r"\b[A-Z]{2,6} C?\d{3,4}[A-Z]?", re.sub(r"\([^)]*\)", "", part[code.start():]))]
    return out


def compton(lines):
    """A two-column page of the printed catalog. A row ends in its units in brackets. 'COSM 104/105' is two courses, whose units stand in
    their own descriptions; it and the course beside it are two ways to meet one requirement. 'or' in a list puts a course in the place of the one above."""
    at, stop = (next(i for i, x in enumerate(lines) if x.startswith(word)) for word in ("Program Requirements", "Total Units: "))
    out = {"heading": lines[0], "lists": [], "total": ends(lines[stop][13:]), "outcomes": bullets(between(lines, "Program Learning Outcomes: ", "Program Requirements")[1:]), **NO_DEGREE}
    own = {x[:8]: following.split()[1] for x, following in zip(lines, lines[1:]) if re.match(r"^[A-Z]{4} \d{3} - ", x)}
    items = []
    for x in lines[at + 1:stop]:
        if items and not re.search(r"\)$|units$|\.$|^or$", items[-1]):      # a title that goes on
            items[-1] += " " + x
        else:
            items.append(x)
    rows = {k: re.match(r"^([A-Z]{4} (?:C\d{4}|\d{3})[A-Z]?)(?:/(\d{3}))? (.*) \((\d+)\)$", x) for k, x in enumerate(items)}
    way = None
    for k, x in enumerate(items):
        head, row = re.match(r"^((?:Required Core|Select .*)): ([\d-]+) units$", x), rows[k]
        beside = [rows[n] for n, word in ((k - 2, k - 1), (k + 2, k + 1)) if row and 0 <= n < len(items) and items[word] == "or"]
        if head:
            name, figure = head.groups()
            several = re.search(r"\d", name)                  # 'Select 2-4 courses' asks for its units
            pick = re.match(r"^Select (one) course$", name)
            out["lists"].append(a_list(x if several else name, "choose_units" if several else "choose_courses" if pick else "all", int(ends(figure)[0]) if several else 1 if pick else None, ends(figure)))
        elif x.startswith("Complete one of the following"):
            way = out["lists"].pop()["name"]
        elif row and [r for r in [row] + beside if r and r.group(2)]:
            code, second, title, units = row.groups()
            these = [code, "%s %s" % (code[:4], second)] if second else [code]
            this = a_list("%s/%s" % (code, second) if second else code, figure=ends(units), group=way or os.path.commonprefix([title, beside[0].group(3)]).strip())
            this["courses"] = [[course(c, own[c] if second else units)] for c in these]
            out["lists"].append(this)
        elif row:
            if not out["lists"] or out["lists"][-1]["group"]:  # after two ways to meet one requirement, the courses every student takes
                out["lists"].append(a_list("Program Requirements"))
            one = course(row.group(1), row.group(4))
            if k and items[k - 1] == "or":
                out["lists"][-1]["courses"][-1].append(one)
            else:
                out["lists"][-1]["courses"].append([one])
    return out


def reedley(lines):
    """A program's entry on its department's page, or the Cal-GETC certificate, whose areas each say how many courses they ask for."""
    return stacked(lines, between(lines, "Program Learning Outcome(s):", "SUBJECT #"))


READERS = {"coalinga": coalinga, "de_anza": de_anza, "foothill": foothill, "madera": madera, "moreno_valley": moreno_valley,
           "american_river": american_river, "compton": compton, "reedley": reedley}

if __name__ == "__main__":
    sys.exit(run(ROUND, BATCH, PAGES, READERS, SIZE))
