#!/usr/bin/env python3
"""The records of the missing-records round s880f, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261229_missing_6.json holds the programs of Pasadena and San Jose City that
had no record and that their 2026-27 catalogs print. Their verdicts stand in
kb/reference/programs/catalog_check_round_s880f_2026-12-29.json (tests/catalog_check_round_s880_test.py guards the round
and the batch). tests/fixtures/missing_records_s880f_pages.json holds the lines each record was read from.

This file holds one reader a college (READERS). WHAT GOES RED HERE: tests/missing_records_common.py, whose run() reads
each record's lines again with them.

Offline, no network. tests/catalog_check_round_test.py runs this file (tests/every_test_runs_test.py UNRUN).
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from missing_records_common import COUNT, HF, NO_DEGREE, a_list, ends, run  # noqa: E402

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880f_2026-12-29.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880f_pages.json")
SIZE = {"courses": 604, "outcomes": 333, "careers": 104}      # what the records hold, all together


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
def pasadena(lines):
    """A program page: a term's rows under 'Semester I', a list to choose from under 'Select two of the following: 5-6',
    whose rows print a code alone and its title on the next line."""
    out = {"heading": lines[0], "lists": [], "total": None, "outcomes": [], **NO_DEGREE}
    at = lines.index("Program Outcomes") + 1
    end = lines.index("Requirements for the Certificate of Achievement")
    out["outcomes"] = [x for x in lines[at:end] if not x.endswith("Curriculum") and not x.startswith("Note: ")]
    for x in lines[end:]:
        row = re.match(r"^([A-Z]{2,5} \d{3}[A-Z]?)(?:\t[^\t]*\t(\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?))?)?$", x)
        pick = re.match(r"^(Select (\w+) of the following):\t([\d-]+)$", x)
        if x.startswith("Semester "):
            out["lists"].append(a_list(x))
        elif pick:
            out["lists"].append(a_list(pick.group(1), "choose_courses", COUNT[pick.group(2)], ends(pick.group(3))))
        elif row:
            out["lists"][-1]["courses"].append([(row.group(1),) + tuple(float(u) if u else None for u in row.groups()[1:])])
        elif x.startswith("Total Units\t"):
            out["total"] = ends(x.split("\t")[1])
    out["lists"] = [b for b in out["lists"] if b["courses"]]       # a term whose one line is a list to choose from
    return out


def san_jose_city(lines):
    """A program page: a list's words and its figure on one line ('Complete one of the following courses:<tab>3-5'), its rows
    as code, title and units, any of which may be missing. A degree's list of electives stands after its total, in a table
    that several pages share, so its rows go to the electives line the program printed before the total."""
    number = r"(\.?\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?))?"
    row_ = re.compile(r"^(or |& )?([A-Z]{2,5} [A-Z]?\d{3}\d?[A-Z]?)(?:\t(?![\d.-]+$)([^\t]*))?(?:\t%s)?$" % number)
    lines = [re.sub(r" *\t *", "\t", x).strip() for x in lines]
    out = {"heading": lines[0], "lists": [], "total": None, "outcomes": [], **NO_DEGREE}
    tab = next(i for i, x in enumerate(lines) if x.startswith("--- a tab panel"))
    price = {}                                 # a course of the catalog's own course list: 'ACCTG 020     Financial Accounting     5 Units'
    for x in lines[tab + 1:]:
        m = re.match(r"^([A-Z]{2,5} \d{3}[A-Z]?) {3,}.* {3,}(\d+) Units$", x)
        if m:
            price[m.group(1)] = float(m.group(2))
        elif x != "Program Learning Outcomes" and not x.startswith("Upon successful completion of this program"):
            out["outcomes"].append(x)
    start = next(i for i, x in enumerate(lines) if x in ("Major Requirements", "Certificate Requirements"))
    degree = lines.index("AS Degree Requirements") if "AS Degree Requirements" in lines else tab
    for x in lines[degree:tab]:
        for words, key in (("Total Units", "degree"), ("General Education", "general education"), ("Approved Program Electives", "electives")):
            if x.startswith(words):
                out[key] = ends(x.split("\t")[1])
    now = waiting = group = trio = None
    other = False                              # '-OR-' stood on the line above
    for x in lines[start + 1:degree]:
        words, _, figure = x.partition("\t")
        words, figure = words.split(":  *")[0].rstrip(":") if not words.startswith("Option ") else words, ends(figure) if re.match(r"^[\d.-]+$", figure) else None
        row, kind = row_.match(x), re.match(r"^(Required|Complete|Choose|Select|Plus|Non-duplicated|Approved Major Electives \(|Approved Program Electives as|Option \d)", x)
        if x == "-OR-":
            other = True
        elif words == "Total Units":
            out["total"], now = out["total"] or figure, None
        elif row:
            lead, code, _, low, high = row.groups()
            if now is None:
                now = waiting or a_list(lines[start])
                if now is not waiting:
                    out["lists"].append(now)
            entry = (code, float(low) if low else price.get(code), float(high) if high else None)
            if lead == "& ":
                trio = (trio or [now["courses"].pop()[0][0]]) + [code]
            elif trio:                         # the row the courses taken together stand beside
                now["courses"].append([entry] + [(c, None, None, " + ".join(trio), together) for c in trio])
                trio = None
            elif lead or (other and now["rule"] == "all"):
                now["courses"][-1].append(entry)
            else:
                now["courses"].append([entry])
            other = False
        elif trio and x.startswith("and ") and figure:
            together = figure[0]
        elif kind and "options" in words:
            group = (words, ends(re.search(r"(\d+) units", words).group(1)))
        elif kind and waiting and "lectives" in words:
            now = waiting                      # the shared table's own sentence, over the rows of a list already named
        elif kind:
            count = re.search(r"\b(one|two|three)\b", words)
            units = re.search(r"([\d-]+) (?:non-duplicated )?units? from", words)
            if words.startswith("Option "):
                now = a_list(words, figure=group[1], group=group[0])
            elif words.startswith("Required"):
                now = a_list(words, figure=figure)
            elif count:
                now = a_list(words, "choose_courses", COUNT[count.group(1)], figure)
            elif "as needed" in words:
                now = a_list(words, "recommended", None, figure)
            else:
                said = ends(units.group(1)) if units else figure
                now = a_list(words, "choose_units", said[0], said)
            out["lists"].append(now)
            if "lectives" in words and figure:
                now, waiting = None, now
    return out


READERS = {"pasadena_city": pasadena, "san_jose_city": san_jose_city}

if __name__ == "__main__":
    sys.exit(run(ROUND, HF.MISSING_6, PAGES, READERS, SIZE))
