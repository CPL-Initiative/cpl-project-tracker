#!/usr/bin/env python3
"""The records of the missing-records round s880g, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261229_missing_7.json holds the programs of College of the Canyons that had
no record and that its 2026-27 catalog prints. Their verdicts stand in
kb/reference/programs/catalog_check_round_s880g_2026-12-29.json (tests/catalog_check_round_s880_test.py guards the round
and the batch). tests/fixtures/missing_records_s880g_pages.json holds the lines each record was read from.

This file holds one reader a college (READERS). WHAT GOES RED HERE: tests/missing_records_common.py, whose run() reads
each record's lines again with them.

Offline, no network. tests/catalog_check_round_test.py runs this file (tests/every_test_runs_test.py UNRUN).
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from missing_records_common import COUNT, HF, NO_DEGREE, a_list, ends, run  # noqa: E402

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880g_2026-12-29.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880g_pages.json")
SIZE = {"courses": 230, "outcomes": 31, "careers": 16}      # what the records hold, all together


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
def college_of_the_canyons(lines):
    """A section of the catalog's PDF. A row runs over as many lines as its column needs ('BUS-157 Entrepreneurship Financial',
    'Management......3.0'), so a list is read as one text: a code, and the first figure with a decimal point after it."""
    small = re.compile(r"^(?:of|and|in|the|for|to|with)$|^[^a-z]")
    end = next(i for i, x in enumerate(lines) if x.startswith("The ") or re.search(r"Student Learning Outcomes?:$", x)
               or not all(small.match(w) for w in x.split()))
    text = re.sub(r"(?<=\w)- (?=[a-z])", "-", " ".join(" ".join(lines).split()))
    before, _, after = text.partition(" Program Requirements: ")
    out = {"heading": " ".join(lines[:end]), "lists": [a_list("Program Requirements")], "total": None, "outcomes": [], **NO_DEGREE}
    said = re.search(r" Student Learning Outcomes?: (?:Students will be able to: )?(.*)$", before)
    if said:
        out["outcomes"] = [x.strip() for x in re.split(r"(?:^| )[─–] ", said.group(1)) if x] if said.group(1)[0] in "─–" else [said.group(1)]
    out["total"] = ends(re.match(r"Units [Rr]equired: (\S+) ", after).group(1))
    code = r"(?:NC\.)?[A-ZÉ]{2,8}-C?\d{1,4}[A-Z]{0,2}"
    seen, joins = set(), {}
    for m in re.finditer(r"((?:Plus|Recommended) [^.:]*?) ?:|\b(OR|AND)\b|(%s) (.*?)(\d+\.\d{1,2})(?= |$)" % code, after):
        words, join, number, _, units = m.groups()
        now = out["lists"][-1]
        if words:
            count = [COUNT[w] for w in re.findall(r"[a-z]+", words) if w in COUNT]
            unit = "units" in words
            out["lists"].append(a_list(words, "recommended" if not count else "choose_units" if unit else "choose_courses", count[0] if count else None,
                                       (float(count[0]), float(count[-1])) if unit else None))
        elif join:
            joins[(len(out["lists"]), len(now["courses"]))] = join
        elif number in seen:                   # the course's own description: the list is over
            break
        else:
            seen.add(number)
            now["courses"].append([(number, float(units), None)])
    lists = []
    for n, b in enumerate(out["lists"], 1):
        rows, how = b["courses"], [joins.get((n, k)) for k in range(1, len(b["courses"]))]
        if "AND" in how:                       # A AND B, OR, C AND D: two lists of which one is taken
            assert how == ["AND", "OR", "AND"]
            lists += [dict(b, name="%s: %s AND %s" % (b["name"], x[0][0], y[0][0]), rule="all", minimum=None, group="Anatomy and Physiology",
                           courses=[x, y]) for x, y in (rows[:2], rows[2:])]
            continue
        got = rows[:1]
        for before_it, row in zip(how, rows[1:]):
            honors = b["rule"] == "choose_units" and row[0][0] == got[-1][0][0] + "H"      # printed as a row of its own
            if before_it == "OR" or honors:
                got[-1].append(row[0])
            else:
                got.append(row)
        lists.append(dict(b, courses=got))
    return dict(out, lists=lists)


READERS = {"college_of_the_canyons": college_of_the_canyons}

if __name__ == "__main__":
    sys.exit(run(ROUND, HF.MISSING_7, PAGES, READERS, SIZE))
