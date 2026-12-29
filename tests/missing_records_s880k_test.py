#!/usr/bin/env python3
"""The records of the missing-records round s880k, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261229_missing_11.json holds the programs of Sierra College, Sacramento City
College and San Joaquin Delta College that had no record and that their 2026-27 catalogs print, and two certificates of
Sierra College whose earlier file named no course. Their verdicts stand in
kb/reference/programs/catalog_check_round_s880k_2026-12-29.json (tests/catalog_check_round_s880_test.py guards the round
and the batch). tests/fixtures/missing_records_s880k_pages.json holds the lines each record was read from.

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

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880k_2026-12-29.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880k_pages.json")
BATCH = HF.MISSING_11
SIZE = {"courses": 1094, "outcomes": 214, "careers": 131}      # what the records hold, all together
FIGURE = r"\d+(?:\.\d+)?(?: ?- ?\d+(?:\.\d+)?)?"               # '3', '2.5', '1 -4', '18 - 26'


def course(code, units=None, pair=None):
    """A course as a row holds it: one figure, two where the page prints a range, none where it prints no units."""
    low, high = ends(units.replace(" ", "")) if units else (None, None)
    return (code, low, None if low == high else high) + ((pair, None) if pair else ())


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
def sierra(lines):
    """A department's page. A row is a code, a title and its units with tabs between them. In a list to choose from, where the
    heading prints the units, a row prints none; a row there that prints its own units is a course every student takes."""
    award = next(i for i, x in enumerate(lines) if x in ("AA or AS Degree", "Certificate of Achievement"))
    table, told = lines.index("Course List"), lines.index("Program Student Learning Outcomes (PSLOs)")
    floor = re.search(r"complete a minimum of (\d+) degree-applicable", " ".join(lines[:table]))
    former = [x for x in lines[award + 1:award + 2] if x.startswith("(formerly ")]
    label, total = lines[told - 1].split("\t")
    assert label == "Total Units"
    out = {"heading": " ".join(lines[award - 1:award + 1] + former), "lists": [a_list(lines[table - 1])], "total": ends(total), "outcomes": lines[told + 1:], **NO_DEGREE}
    out["degree"] = ends(floor.group(1)) if floor else None
    for x in lines[table + 2:told - 1]:
        ask = re.match(r"^(Select (\d+)\S* +units from the following):\t?(\S*)$", x)
        row = re.match(r"^(or |& )?([A-Z]+ \d{4}[A-Z]?)(?:\t[^\t]+)?(?:\t(\S+))?$", x)
        if ask:
            out["lists"].append(a_list(" ".join(ask.group(1).split()), "choose_units", int(ask.group(2)), ends(ask.group(3)) if ask.group(3) else None))
        elif row and row.group(1) is None:
            required = row.group(3) and out["lists"][-1]["figure"]
            out["lists"][0 if required else -1]["courses"].append([course(*row.groups()[1:])])
        elif row and row.group(1) == "or ":
            out["lists"][-1]["courses"][-1].append(course(*row.groups()[1:]))
        elif row:                                    # '& BUS 0159': taken with the course above it
            entry = out["lists"][-1]["courses"][-1]
            entry[-1:] = [course(entry[-1][0], pair="pair 1"), course(row.group(2), pair="pair 1")]
    return out


ROW = re.compile(r"^(or \[ |or |and )?([A-Z]{2,6} C?\d{3,4})(?: \])? .*?[A-Za-z)] (?:\((%s)\)(?: (?:%s))?|(%s))$" % (FIGURE, FIGURE, FIGURE))


def sacramento_city(lines):
    """A section of the catalog's PDF. A row ends with its figure; a course of a list to choose from prints its units in
    brackets, and so does each course that stands for another. A narrow table breaks a row over several lines."""
    if lines[1] == "Curriculum (Cal-GETC) Certificate":
        return sacramento_city_getc(lines)
    at = next(i for i, x in enumerate(lines) if x in ("Degree Requirements", "Certificate Requirements"))
    told, work, table = lines.index("Student Learning Outcomes"), lines.index("Career Information"), []
    for x in lines[at + 1:told]:
        whole = not table or ROW.match(table[-1]) or not re.match(r"^(?:(?:or |and |or \[ )?[A-Z]{2,6}(?: C?\d{3}.*)?|(?:Subt|T)otal(?: Units:)?(?: [\d.]+ -)?)$", table[-1])
        if not whole:
            table[-1] += " " + x
        elif not re.match(r"^(?:Course|(?:Course )?Code Course Title Units)$", x):
            table.append(x)
    last = max(i for i, x in enumerate(table) if x.startswith("Total Units: "))
    notes = re.findall(r"(?:^|(?<= ))(\d)([A-Z][A-Za-z].*?)(?= \d[A-Z][A-Za-z]|$)", " ".join(table[last + 1:]))      # '1CISC 306 AND CISW 370 may be substituted'
    notes = {n: re.findall(r"[A-Z]{4} \d{3}", words) if "may be substituted" in words else [] for n, words in notes}
    out = {"heading": lines[0] + (" " + lines[1] if len(lines[1]) < 25 else ""), "lists": [], "outcomes": bullets(lines[told + 2:work]), **NO_DEGREE}
    totals, part, options = [], None, []
    for x in table[:last + 1]:
        row, ask, added = ROW.match(x), re.match(r"^(A minimum of (\d+) units from the following): \d+$", x), re.match(r"^(.*?) ?Units: (%s)$" % FIGURE, x)
        if row:
            lead, code, own, bare = row.groups()
            mark = bare[-1] if bare and re.match(r"^\d\d$", bare) and bare[-1] in notes else ""      # '51' is 5 units and note 1
            if not out["lists"]:
                out["lists"].append(a_list(lines[at]))
            rows = out["lists"][-1]["courses"]
            if lead is None:
                rows.append([course(code, own or bare[:len(bare) - len(mark)])] + [course(c, pair="footnote " + mark) for c in notes.get(mark, [])])
            else:
                rows[-1].append(course(code, own, pair=None if lead == "or " else "pair 1"))
        elif ask:
            out["lists"].append(a_list(": ".join(([part] if part else []) + [ask.group(1)]), "choose_units", int(ask.group(2)), ends(ask.group(2)), part))
        elif added and added.group(1) == "Total":
            totals.append(ends(added.group(2).replace(" ", "")))
        elif added:
            mine = [b for b in out["lists"] if b["group"] == part]
            if len(mine) == 1:
                mine[0]["figure"] = ends(added.group(2).replace(" ", ""))
        else:                                        # a part's own name; the courses under it stand in a list of that name
            part = x.rstrip(":")
            options.append(part)
            out["lists"].append(a_list(part, group=part))
    out["lists"] = [b for b in out["lists"] if b["courses"]]
    for b in out["lists"]:
        b["group"] = ", ".join(options[:-1]) + " or " + options[-1] if b["group"] and len(totals) > 1 else None
    out["total"] = (min(t[0] for t in totals), max(t[1] for t in totals))
    return out


def bullets(lines):
    """The outcomes of the PDF, each from its bullet to the next one."""
    return [x.strip() for x in " ".join(lines).split("• ")[1:]]


def sacramento_city_getc(lines):
    """The certificate's section, then the pattern it sends its reader to: an area's heading, what it asks for, and a group's
    label and courses. A digit after a common course number is a note's mark."""
    pattern = lines.index("California General Education Transfer Curriculum Requirements")
    out = {"heading": " ".join(lines[:2]), "lists": [], "total": ends(next(x for x in lines if x.startswith("Total Units: "))[13:]),
           "outcomes": bullets(lines[lines.index("Student Learning Outcomes") + 2:pattern]), **NO_DEGREE}
    text = " ".join(lines[pattern:])
    areas = re.split(r" (?=\d\. [A-Z][A-Za-z ]+? Choose )", text)[1:]
    for area in areas:
        title, asks, groups = re.match(r"^(\d\. .*?) (Choose .*?) Area Courses (.*)$", area).groups()
        for label, held in re.findall(r"(\d[ABC]?\. ?.*?) (?=[A-Z]{2,6} C?\d)(.*?)(?= \d[ABC]\. |$)", groups):
            lettered = re.match(r"^\d[ABC]", label)
            each = re.search(r"\((\w+) semester[^)]*\) from (?:%s)" % re.escape(label[:3]), asks)
            alone = re.search(r"Choose (\w+) courses?\b.*? for a minimum of (\w+) semester", asks)
            figure = each.group(1) if lettered and each else alone.group(2) if alone and not lettered else None
            block = a_list(label if lettered else title, "choose_courses", 1 if lettered else COUNT[alone.group(1)], ends(str(COUNT[figure])) if figure else None)
            subject = None
            for word, number in re.findall(r"(?:([A-Z]{2,6}) )?(C\d{4}[HL]?|\d{3})\d?(?=[ ,]|$)", re.sub(r"\(formerly [^)]*\)", "", held)):
                subject = word or subject
                block["courses"].append([course("%s %s" % (subject, number))])
            out["lists"].append(block)
    return out


def san_joaquin_delta(lines):
    """A program's page of the catalog's site. A group of requirements is a heading, sometimes an area under it, what it asks
    for, and a row a course: 'ACCT 1A Principles of Accounting Units: 5'. In an area of emphasis one course of each area counts."""
    first = next(i for i, x in enumerate(lines) if re.match(r"^(?:Major Requirements - |Core Requirements$|Courses Within the Area of Emphasis$)", x))
    last = next(i for i, x in enumerate(lines) if re.match(r"^Minimum (?:Major |Area of Emphasis )?Units Required: ", x))
    told = lines.index("Program Learning Outcomes") + 1
    patterns = [ends(x.rpartition(": ")[2]) for x in lines[last:] if "General Education" in x and re.search(r" Units: \d+$", x)]
    degree = [x.rpartition(": ")[2] for x in lines if x.startswith("Minimum Degree Units Required: ")]
    out = {"heading": lines[0], "lists": [], "total": ends(lines[last].rpartition(": ")[2]),
           "outcomes": [x for x in lines[told:first] if not re.match(r"^Upon successful(?:ly complet| complet).* will be able to:$", x)], **NO_DEGREE}
    if degree:
        out["degree"], out["general education"] = ends(degree[0]), (min(p[0] for p in patterns), max(p[1] for p in patterns))
    heading, each = None, False
    for x in lines[first:last]:
        ask, row = re.match(r"^Complete (\d+) units(,.*)?( selected from:)?$", x), re.match(r"^((?:CUL ART|[A-Z]+(?: /[A-Z]+)?) C?\d+[A-Z]*) .* Units: ([\d.-]+)$", x)
        if row:
            out["lists"][-1]["courses"].append([course(*row.groups())])
        elif ask and " selected from:" in x:
            out["lists"][-1].update(rule="choose_units", minimum=int(ask.group(1)), figure=ends(ask.group(1)))
        elif ask:
            out["lists"][-1]["figure"] = ends(ask.group(1))
        elif x.startswith("Complete a minimum of "):
            each = "a minimum of one course from each area" in x
        elif x.startswith("Associate Degree Math Requirement "):       # a requirement with units and no course named
            units = x.rpartition(": ")[2]
            out["lists"][-1]["figure"] = None                          # the total is the list's own sum with this one
            out["lists"].append(a_list("Associate Degree Math Requirement", "choose_units", int(units), ends(units)))
        elif x.startswith("Area "):
            out["lists"].append(a_list(x, "choose_courses", 1) if each else a_list("%s: %s" % (heading, x)))
        else:
            heading = x
            out["lists"].append(a_list(x))
    out["lists"] = [b for b in out["lists"] if b["courses"] or b["rule"] == "choose_units"]
    return out


READERS = {"sierra": sierra, "sacramento_city": sacramento_city, "san_joaquin_delta": san_joaquin_delta}

if __name__ == "__main__":
    sys.exit(run(ROUND, BATCH, PAGES, READERS, SIZE))
