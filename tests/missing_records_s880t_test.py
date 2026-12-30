#!/usr/bin/env python3
"""The records of the missing-records round s880t, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261230_missing_18.json holds the programs of MiraCosta College, Feather
River College and College of the Sequoias that had no record and that their 2026-27 catalogs print; East Los Angeles
College and Crafton Hills College print none of their ten. Their verdicts stand in
kb/reference/programs/catalog_check_round_s880t_2026-12-30.json (tests/catalog_check_round_s880_test.py guards the round
and the batch). tests/fixtures/missing_records_s880t_pages.json holds the lines each record was read from.

This file holds one reader a college (READERS). WHAT GOES RED HERE:
  1. tests/missing_records_common.py, whose run() reads each record's lines again with them
  2. a Sequoias degree whose open electives are not the page's
  3. MiraCosta's 15183, kept beside the batch, where its record and its page disagree, or once the loader takes it

Offline, no network. tests/catalog_check_round_test.py runs this file (tests/every_test_runs_test.py UNRUN).
"""
import copy
import itertools
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "kb"))
import _program_confidence_bar as B  # noqa: E402
import _program_requirements_hand_filed as HF  # noqa: E402
from missing_records_common import COUNT, NO_DEGREE, SPOILS, a_list, differs, ends, read, run  # noqa: E402

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880t_2026-12-30.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880t_pages.json")
BATCH = HF.MISSING_18
SIZE = {"courses": 253, "outcomes": 66, "careers": 62}        # what the records hold, all together
CODE = r"[A-Z]{2,4} (?:C\d{4}|\d{3}[A-Z]{0,2})"


def course(code, units=None):
    """A course as a row holds it: one figure, two where the page prints a range, none where it prints no units."""
    low, high = ends(units.replace(" ", "")) if units else (None, None)
    return (code, low, None if high == low else high)


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
def miracosta(lines):
    """A program's entry. The certificate's own part comes last, under its award; what stands above it is the degree of the
    same name. A row is a code, a title and its units between tabs; an elective is a code alone on its line, its title below."""
    award, told, asked = (len(lines) - 1 - lines[::-1].index(x) for x in ("Certificate of Achievement", "Program Student Learning Outcome", "Course Requirements"))
    out = {"heading": lines[award + 1], "lists": [], "total": None, "outcomes": lines[told + 1:asked], **NO_DEGREE}
    for x in lines[asked + 1:]:
        words, _, figure = x.rpartition("\t")
        row, units = re.match(r"^(or )?(%s)(?:\t|$)" % CODE, x), re.match(r"^Select at least (\d+) (elective )?units", words)
        if row and row.group(1):
            out["lists"][-1]["courses"][-1].append(course(row.group(2)))
        elif row:
            out["lists"][-1]["courses"].append([course(row.group(2), figure if words else None)])
        elif units and units.group(2):
            out["lists"].append(a_list(words.rstrip(":"), "choose_units", int(units.group(1)), ends(figure)))
        elif units:
            out["general education"] = ends(figure)
        elif words == "Total Units":
            out["total"] = ends(figure)
        elif x == "Required courses:":
            out["lists"].append(a_list(x[:-1]))
    return out


FIGURE = re.compile(r"^\d+\.\d(?:- \d+\.\d)?$")                # a line that is a figure and nothing else: '3.0', '9.0- 15.0'
NAMED = re.compile(r"^(%s)(?: \(same as (%s)\))?$" % (CODE, CODE))
FIELDS = re.compile(r"one from each of the following foundational science areas: ([^.]+)\.")


def feather_river(lines):
    """A program's entry. A list is a name with 'Units:' and a figure under it, and a sentence may follow that says what it asks
    for. A row is three lines: a code, a title with its standing, and its units. A figure of its own, with a name or without,
    opens a group inside the list; OR and AND join a group's rows, and the reader marks where a group ends early."""
    at, last = lines.index("SUBJECT #") + 3, next(i for i, x in enumerate(lines) if x.startswith("Total : "))
    told = next(i for i, x in enumerate(lines) if x.endswith("Learning Outcome(s):")) + 1
    out = {"heading": lines[0], "lists": [], "total": ends(lines[last][8:].replace(" ", "")), "outcomes": lines[told:at - 3], **NO_DEGREE}
    starts = [i for i in range(at, last) if lines[i + 1].startswith("Units:")] + [last]
    for i, end in zip(starts, starts[1:]):
        name, figure = lines[i], lines[i + 1][6:].replace(" ", "")
        said = " ".join(itertools.takewhile(lambda x: not NAMED.match(x) and not FIGURE.match(x), lines[i + 2:end]))
        whole = re.search(r"a minimum of (\d+) units required for a bachelor", said)
        if whole:                                              # the degree's own total, under a list that prints no figure
            out["degree"] = ends(whole.group(1))
        elif figure:
            out["lists"] += listed(name, ends(figure), said, groups(lines[i + 2:end]))
    return out


def groups(lines):
    """The rows of a list in their groups: [name or None, figure or None, [(what joins it to the row above, course, its other code)]]."""
    out, i, join = [[None, None, []]], 0, ""
    while i < len(lines):
        x, after = lines[i], (lines + [""])[i + 1]
        row = NAMED.match(x)
        if row:
            out[-1][2].append((join, course(row.group(1), lines[i + 2]), row.group(2)))
            i, join = i + 3, ""
        elif FIGURE.match(x) or x.startswith("(the group above ends here"):
            out.append([None, x if FIGURE.match(x) else None, []])
            i += 1
        elif FIGURE.match(after) and not x.endswith("."):
            out.append([("OR " if join else "") + x, after, []])      # an OR above a group's name: another way to meet the list
            i, join = i + 2, ""
        else:
            i, join = i + 1, x if x in ("OR", "AND") else ""
    return [g for g in out if g[2] or g[0]]


def members(rows):
    """A group's rows as courses, each with the ones that stand for it: joined by OR, or the same course under a second code."""
    out = []
    for join, c, same in rows:
        these = [c] + ([(same,) + c[1:]] if same else [])
        if join == "OR":
            out[-1] += these
        elif not [m for m in out if these[0] in m]:
            out.append(these)
    return out


def listed(name, figure, said, parts):
    """One list, or one for each of its parts, by what its sentence asks for."""
    fields, units = FIELDS.search(said), re.search(r"(?:minimum of|Select|additional|Complete) (?:(\d+)|(\w+)) (?:\(\d\) )?(?:upper division )?units", said, re.I)
    if fields:                                                 # one course from each field; the groups stand in the order it names
        names = re.split(r", and |, | and ", fields.group(1))
        assert len(names) == len(parts) and all(p[0] in (None, n) for p, n in zip(parts, names))
        return [dict(a_list("%s: %s" % (name, n), *(("all",) if [r for r in p[2] if r[0] == "AND"] else ("choose_courses", 1))), courses=members(p[2]))
                for n, p in zip(names, parts)]
    if "Select one Pathway below" in said:
        ways, out = [p for p in parts if p[2] or p[0].endswith("Pathway")], []
        for title, f, rows in ways:
            if title.endswith("Pathway"):
                out.append(dict(a_list(re.sub("^OR ", "", title), figure=ends(f.replace(" ", "")), group=name), courses=members(rows)))
            else:                                              # a pair inside a pathway: one course or the other
                out[-1]["courses"] += members(rows)
        return out
    this = a_list(name, figure=figure)
    if "one MUST be from the English Department" in said:
        first, rest = parts
        n = COUNT[units.group(2).lower()] - int(first[2][0][1][1])
        return [dict(a_list(name + ": the English Department"), courses=members(first[2])), dict(a_list(name, "choose_units", n), courses=members(rest[2]))]
    if "not required" in said:
        this["rule"] = "recommended"
    elif units or "~" in name:
        this.update(rule="choose_units", minimum=int(units.group(1) or COUNT[units.group(2).lower()]) if units else int(re.search(r"~ (\d+) units", name).group(1)))
    this["courses"] = [m for p in parts for m in members(p[2])]
    return [this]


def sequoias(lines):
    """An award's own page: a table of a code, a title and units between tabs, under lines in capitals that name each part and
    give its figure. The general education and the electives are parts with no courses of their own."""
    told, asked = lines.index("Program Outcomes") + 1, lines.index("Course List") + 2
    out = {"heading": lines[0], "lists": [], "total": None, "outcomes": list(itertools.takewhile(lambda x: x != "Career Opportunities", lines[told:])), **NO_DEGREE}
    degree = lines[0].startswith("Associate ")
    for x in lines[asked:]:
        row, part = re.match(r"^(or )?(%s)\t[^\t]+(?:\t(\d+))?$" % CODE, x), re.match(r"^([A-Z ]+)(?:\t(\d+(?:-\d+)?))?$", x)
        if row and row.group(1):
            out["lists"][-1]["courses"][-1].append(course(row.group(2)))
        elif row:
            out["lists"][-1]["courses"].append([course(row.group(2), row.group(3))])
        elif part and part.group(1) == "TOTAL":
            out["degree" if degree else "total"] = ends(part.group(2))
            break
        elif part and part.group(1).startswith("GENERAL EDUCATION"):
            out["general education"] = ends(part.group(2))
        elif part and part.group(1) == "ELECTIVES":
            out["electives"] = ends(part.group(2)) if "-" in part.group(2) else None      # one figure is the record's open electives, below
        elif part:
            out["lists"].append(a_list(part.group(1), figure=ends(part.group(2)) if part.group(2) else None))
        elif x.startswith("Select one from "):
            out["lists"][-1].update(name="%s: %s" % (out["lists"][-1]["name"], x), rule="choose_courses", minimum=1)
    return out


READERS = {"miracosta": miracosta, "feather_river": feather_river, "college_of_the_sequoias": sequoias}


def verdict(ok, words):
    print(("ok    " if ok else "FAIL  ") + words)
    return 0 if ok else 1


def open_electives():
    """A degree of the Sequoias prints one figure for its electives, or a range: the record holds the one as open electives."""
    college, printed = os.path.join("kb", "program_requirements_college", "college_of_the_sequoias", "records"), {}
    for cn, page in read(PAGES)["programs"].items():
        if page["slug"] == "college_of_the_sequoias":
            said = [x.split("\t")[1] for x in page["lines"] if x.startswith("ELECTIVES\t")]
            printed[cn] = int(said[0]) if said and said[0].isdigit() else None
    held = {cn: read(os.path.join(college, "%s.json" % cn))["record"]["program"]["open_elective_units"] for cn in printed}
    return verdict(held == printed and sorted(x for x in printed.values() if x) == [1, 3, 8], "the open electives of each Sequoias record are its page's: %r" % held)


def aside():
    """MiraCosta's 15183, read from the same catalog and kept beside the batch: the state lists one course for it, which its page
    does not print, so the loader takes the page for another program's. The record says what the page says, a changed copy
    does not, and the rule still refuses it. Once it no longer does, the record is filed and this check goes."""
    college = os.path.join("kb", "program_requirements_college", "miracosta")
    filed, page = read(os.path.join(college, "held_for_person", "15183.json")), read(PAGES)["aside"]["15183"]
    wrong, missed = differs(filed, page, miracosta), []
    for what, change in SPOILS.items():
        bad = copy.deepcopy(filed)
        try:
            change(bad["record"])
        except IndexError:                                     # it names no career to leave out
            continue
        missed += [] if bad["record"] == filed["record"] or differs(bad, page, miracosta) else [what]
    entries = read(os.path.join(college, "sources.json"))
    src = next(e for e in entries if str(e["control_number"]) == "15183")
    why = B.refusal(filed, src, B.url_holders(entries)) or ""
    same = B.exact_label(filed["title"], filed["record"]["program"]["section_heading"], filed["award"])
    return max(verdict(not wrong, "15183 stands beside the batch, and its page and its record read the same, list by list: %r" % wrong[:3]),
               verdict(not missed, "red on each of the changes to it: %r" % missed),
               verdict("places none of the listed courses" in why and same, "the loader takes its page for another program's, though the heading is its own title: %s" % why))


if __name__ == "__main__":
    sys.exit(max(run(ROUND, BATCH, PAGES, READERS, SIZE), open_electives(), aside()))
