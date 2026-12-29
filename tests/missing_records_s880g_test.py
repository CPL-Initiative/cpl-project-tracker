#!/usr/bin/env python3
"""The records of the missing-records round s880g, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261229_missing_7.json holds the programs of College of the Canyons and
Shasta that had no record and that their 2026-27 catalogs print. Their verdicts stand in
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
SIZE = {"courses": 612, "outcomes": 102, "careers": 20}      # what the records hold, all together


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


def shasta(lines):
    """A section of the catalog's PDF. A certificate or a transfer degree prints a course to a line, its units at the end. An
    emphasis of University Studies or General Studies prints a subject once and its numbers after it ('ART 1, 4, 6'), and its
    outcomes are its degree's own, whose lines follow the section's. Courses asked for before admission are in no list."""
    award, emphasis = lines[1].rstrip(":"), re.search(r"(\d+) Unit Emphasis", lines[1])
    out = {"heading": lines[0] if award == "Certificate" else "%s%s %s" % (lines[0], ":" if emphasis else ",", award), "lists": [],
           "total": ends(emphasis.group(1)) if emphasis else None, "outcomes": [], **NO_DEGREE}
    start = max(i for i, x in enumerate(lines) if x.endswith("LEARNING OUTCOMES:"))
    for x in lines[start + 1:]:
        if re.match(r"^\d\. ", x):
            out["outcomes"].append(x[3:])
        elif re.match(r"^[A-Z]{8,}[A-Z ]*\*?:?", x):           # the next heading, in capitals
            break
        elif out["outcomes"]:
            out["outcomes"][-1] += " " + x
    now, subject, code = None, None, r"C?\d{1,4}[A-Z]{0,2}"
    if emphasis:
        ask, _, rest = "\n".join(lines[:start]).partition("Degree Learning Outcomes, see page ")[2].partition("\n")[2].partition(":")
        named, whole = " ".join(ask.split()), ask.startswith("Complete")
        units = ends(re.search(r"\d+", named).group())
        out["lists"].append(a_list(named, "all" if whole else "choose_units", None if whole else units[0], units))
        for x in rest.lstrip("*").strip().split("\n"):
            if x.startswith("*"):              # the list's own footnote
                break
            row = re.match(r"^([A-Z]+) (%s) .*\((\d+)\)$" % code, x)
            words = [("", row.group(1)), (row.group(2), "")] if row else re.findall(r"\b(%s)\b|\b([A-Z]{2,5})\b" % code, re.sub(r"\(.*?\)", "", x))
            for number, word in words:
                if word == "OR":
                    now = "OR"
                elif word:
                    subject = word
                else:
                    course = ("%s %s" % (subject, number), float(row.group(3)) if row else None, None)
                    if now == "OR":
                        out["lists"][-1]["courses"][-1].append(course)
                    else:
                        out["lists"][-1]["courses"].append([course])
                    now = None
        return out
    either = False
    for x in lines[start:]:
        x = " ".join(x.split())
        opens = re.match(r"^((?:CERTIFICATE|DEGREE) REQUIREMENTS|REQUIRED (?:CORE|NONCREDIT COURSES)|RECOMMENDED COURSES \(not required\)|Additional Recommended Preparation)\*?:$", x)
        row = re.match(r"^([A-Z]{2,5}) (%s)(?:/(%s))?#? (.*)$" % (code, code), x)
        units = re.search(r"(?:^| |\()(\d+(?:\.\d+)?)(?: units\))?$", x)
        said = re.match(r"^(TOTAL UNITS FOR CERTIFICATE|Major|General Education|Additional Electives|Degree Total)\D* (\d+(?:\.\d+)?)", x)
        if opens:
            now = a_list(opens.group(1), "recommended" if "ecommended" in x.lower() else "all")
            out["lists"].append(now)
        elif said:
            out[{"General Education": "general education", "Additional Electives": "electives", "Degree Total": "degree"}.get(said.group(1), "total")] = ends(said.group(2))
            now = None
        elif x.startswith("PREREQUISITE COURSES"):
            now = None
        elif row and now:
            both = [n for n in row.groups()[1:3] if n]          # 'CHEM 1A/1B ... (10 units)': one figure for the two
            for n in both:
                course = ("%s %s" % (row.group(1), n), float(units.group(1)) if units and len(both) == 1 else None, None)
                if either:
                    now["courses"][-1].append(course)
                else:
                    now["courses"].append([course])
            either = bool(re.search(r" OR(?: [\d.]+)?$", x))
        elif now and now["courses"] and units and now["courses"][-1][-1][1] is None and not x.startswith("#"):       # a title's second line
            now["courses"][-1][-1] = (now["courses"][-1][-1][0], float(units.group(1)), None)
    return out


READERS = {"college_of_the_canyons": college_of_the_canyons, "shasta": shasta}

if __name__ == "__main__":
    sys.exit(run(ROUND, HF.MISSING_7, PAGES, READERS, SIZE))
