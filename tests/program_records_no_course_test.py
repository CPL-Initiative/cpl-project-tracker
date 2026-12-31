#!/usr/bin/env python3
"""The 80 program records that held no course, or that a round before had left as closed, read again from what their catalogs print (S881).

kb/_program_records_read_again.py filed a new record in place of 55 of them, batch reread_20261230_no_course. Its manifest
gives each of the 80 one verdict: 10 hold their own courses now, 45 are of programs their college's 2026-27 catalog does not
print, 15 are printed with no list of courses, and 10 stand at colleges whose catalog is closed to the page reader. This file
reads the printed lines again (tests/fixtures/program_records_no_course_pages.json).

  1. each program of the list has one verdict and none has two: the 63 live records that held no course and had no answer from
     any round, and the 17 the two rounds before called closed (Citrus College's two were answered apart).
  2. each of the 10 filed records and the lines it was read from say the same, list by list, to a reader that knows nothing of
     the record: the courses in their order, units, figures, headings, totals, outcomes and careers. A copy with one thing
     changed goes red.
  3. each of the 45 emptied records holds no course, no outcome and no career. No name on the college's own list is the
     program's, a list with the program put on it goes red, every phrase the evidence quotes prints, and every count it gives
     is counted: the names on a list, the awards of a kind, the courses another program shares with this one.
  4. the 15 and the 10 are untouched, and the words that say why print. The reader's own answer is on file for a closed college.
  5. the re-read line of each college posts its new records and nothing else, and nothing an earlier record held is lost. The one
     filed program with no live record, Fullerton College's Technical Theatre (18750), has a load line that posts it alone.
  6. the undo the manifest gives puts each earlier file back, byte for byte.

    python3 tests/program_records_no_course_test.py
"""
import collections
import contextlib
import copy
import csv
import gzip
import hashlib
import io
import json
import os
import re
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from missing_records_common import COUNT, FAILS, LIVE, N, NO_DEGREE, R, ROOT, S, SPOILS, a_list, check, differs, ends, read, seen_by_rounds  # noqa: E402
import program_records_wrong_page_2_test as SECOND  # noqa: E402
import _blocked_hosts as BLOCKED  # noqa: E402
import _harvest_gap_census as G  # noqa: E402
import _program_confidence_bar as B  # noqa: E402
import _program_outcomes_add as O  # noqa: E402
import _program_records_read_again as RA  # noqa: E402
import _program_requirements_college as C  # noqa: E402

BATCH = RA.NO_COURSE
MANIFEST = os.path.join(RA.COLLEGE_DIR, "%s.json" % BATCH)
FIXTURE = os.path.join("tests", "fixtures", "program_records_no_course_pages.json")
words, is_named, as_printed, QUOTE, GAP = SECOND.words, SECOND.is_named, SECOND.as_printed, SECOND.QUOTE, SECOND.GAP
# The live records of December 30, 2026 that held no course and had no answer from any round, by college.
LIST = {
    "bakersfield": "02023 09247", "calbright_credit": "44719", "clovis_community": "33496", "coalinga": "07610",
    "coastline_community": "19516 35740 42005 42525 42526", "cosumnes_river": "04638 07302 11348 12741 20204 35350 35742",
    "cypress": "30290 42390", "el_camino": "02497 08020", "gavilan": "06111", "grossmont": "18775", "lassen": "09316 17742 31178 44495",
    "long_beach_city": "02659 02686 08832 08837 14898 35183 46290", "los_angeles_southwest": "18903",
    "los_angeles_valley": "02967 17625 17959 21881 44483", "mendocino": "36788", "miracosta": "05130", "mission": "18067",
    "mt_san_jacinto": "04404 04405", "napa_valley": "11495", "ohlone": "22195", "palomar": "10888", "san_diego_city": "22352 38732",
    "san_diego_mesa": "45826", "san_jose_city": "46293 46579", "santiago_canyon": "18117", "shasta": "39382", "skyline": "45600 45698 45699",
    "solano_community": "06541 20992", "taft": "46186", "victor_valley": "04946", "yuba": "40743"}
VERDICTS = {"filed": 10, "not_in_catalog": 45, "no_list_printed": 15, "closed": 10}
PRINTED = {"courses": 235, "outcomes": 26, "careers": 11}
# Codes of the state's list that the page of a filed program does not print, or prints in another form.
SHORT = {"46290": (5, 10), "17742": (65, 66), "18067": (0, 1), "21106": (2, 6), "17369": (0, 6)}


# ---- the readers: what a college's printed lines say, in the form missing_records_common.as_filed gives a record

def skyline(lines):
    """A program's own page: a list's line ends in the word Units, a row is a code, a title and its units, and OR joins two courses."""
    out = dict(NO_DEGREE, heading=lines[0], total=None, outcomes=[], lists=[])
    if "Program Learning Outcomes" in lines:
        out["outcomes"] = lines[lines.index("Program Learning Outcomes") + 2:lines.index("Program Overview")]
    over, joined = "", False
    for line in lines[lines.index("Program Requirements") + 1:]:
        row, total = re.fullmatch(r"([^\t]+)\t[^\t]+\t([\d.]+) units?", line), re.fullmatch(r"Total Required Major Units: ([\d.]+)(?: - ([\d.]+))?", line)
        if row:
            course = (row.group(1), float(row.group(2)), None)
            if joined:
                out["lists"][-1]["courses"][-1].append(course)
            else:
                out["lists"][-1]["courses"].append([course])
        elif line.endswith("\tUnits"):
            name, figure = line[:-len("\tUnits")].rstrip(":"), re.search(r"([\d.]+)(-[\d.]+)? units", line)
            low, high = ends(figure.group(1) + (figure.group(2) or ""))
            out["lists"].append(a_list(over + re.sub(r" \([\d.-]+ units\)$", "", name), "choose_units" if low != high else "all", low if low != high else None, (low, high)))
        elif " - Choose a minimum of " in line:
            over = line.split(" - ")[0] + ", "
        elif total:
            out["total"] = ends(total.group(1), total.group(2))
        joined = line == "OR"
    return out


def long_beach(lines):
    """The program's own page: a row is a code, a title and its units, two codes share one row with a slash, and a choice prints its code and its title on two lines."""
    out = dict(NO_DEGREE, heading=lines[0], total=None, outcomes=lines[2:lines.index("[Tab: Program Requirements]")], lists=[])
    for line, after in zip(lines, lines[1:] + [""]):
        row, pick = re.fullmatch(r"([A-Z_]+ [\w/]+)\t[^\t]+\t([\d.]+)", line), re.fullmatch(r".+ \(([\d.]+)\)", after)
        if row:
            first, *rest = row.group(1).split("/")
            out["lists"][-1]["courses"].append([(code, float(row.group(2)), None) for code in [first] + [first.split()[0] + " " + x for x in rest]])
        elif re.fullmatch(r"[A-Z_]+ \d+[A-Z]*", line) and pick:
            out["lists"][-1]["courses"].append([(line, float(pick.group(1)), None)])
        elif line == "REQUIRED COURSES":
            out["lists"].append(a_list(line))
        elif line.startswith("Subtotal Units\t"):
            out["lists"][-1]["figure"] = ends(line.split("\t")[1])
        elif line.startswith("IN ADDITION, complete "):
            units = float(re.search(r"\((\d+)\) units", line).group(1))
            out["lists"].append(a_list(line.rstrip(":"), "choose_units", units, (units, units)))
        elif line.startswith("Required Subtotal Units\t"):
            out["total"] = ends(line.split("\t")[1])
        elif line.startswith("Complete one of the following:") and after == "LBCC-GE":
            out["general education"] = ends(line.split("\t")[1])
        elif line.startswith("Minimum Degree Total\t"):
            out["degree"] = ends(line.split("\t")[1])
    return out


def lassen(lines):
    """Two columns that came apart: a run of codes, then their titles, then their figures in the same order. Where a run prints fewer figures than
    codes, each course's units are those of its own line in the catalog (PDF p.133)."""
    code, figure = re.compile(r"((?:BUS|EMT|FS) \d+(?:\.\d+)?[A-Z]{0,2})(?: +(\S.*))?"), re.compile(r"(?:.* )?(\d+\.\d)(?:-(\d+\.\d))?")
    at = {k: lines.index("[pdf page %d]" % k) for k in (133, 67, 69)}
    own = {}
    for i in range(at[133], at[67]):
        if code.fullmatch(lines[i]):
            own[code.fullmatch(lines[i]).group(1)] = next(m.group(1) for m in (re.fullmatch(r"([\d.]+) units?", x) for x in lines[i:at[67]]) if m)
    out = dict(NO_DEGREE, heading=lines[0], total=None, outcomes=[" ".join(lines[at[69] + 4:])[3:]], lists=[])
    waiting, figures = [], []

    def settle():
        pairs = zip(waiting, figures) if len(waiting) == len(figures) else [(c, (own[c], None)) for c in waiting]
        out["lists"][-1]["courses"].extend([(c, float(lo), float(hi) if hi else None)] for c, (lo, hi) in pairs)
        waiting.clear(), figures.clear()
    for line in lines[1:at[133]]:
        head = re.match(r"(Required [\w ]+|Electives|General Education Requirements|Total Units for the Associate in Science Degree): (\d+) Units", line)
        row = code.fullmatch(line)
        if (head or row) and figures:
            settle()
        if head:
            units, name = float(head.group(2)), head.group(1)
            if name.startswith("Required "):
                pick = "select from the following" in line
                out["lists"].append(a_list(line.rstrip(":") if pick else name, "choose_units" if pick else "all", units if pick else None, (units, units)))
            else:
                out[{"E": "electives", "G": "general education", "T": "degree"}[name[0]]] = (units, units)
        elif row:
            waiting.append(row.group(1))
            line = row.group(2) or ""
        found = figure.fullmatch(line)
        if waiting and found:
            figures.append(found.groups())
    return out


def mission(lines):
    """The rule stands in the program's section, the courses in the two halves of Area 3 on the catalog's Cal-GETC page: three units each unless a figure in brackets says more."""
    at = {k: lines.index(k) for k in ("Core Requirements (Total 18 credits)", "Program Outcomes", "Liberal Arts, Arts and Humanities: Associate in", "[Cal-GETC]")}
    rule = " ".join(lines[at["Core Requirements (Total 18 credits)"] + 2:at["Program Outcomes"]])
    units = float(re.search(r"\((\d+)\)$", rule).group(1))
    out = dict(NO_DEGREE, heading=" ".join(lines[at["Liberal Arts, Arts and Humanities: Associate in"]:at["[Cal-GETC]"]]), total=ends(next(x for x in lines if x.startswith("Complete the following number")).split(": ")[1]), lists=[
        a_list("Core Requirements: " + re.sub(r"\. \(\d+\)$", "", rule), "choose_units", units, (units, units))],
        outcomes=[" ".join(x.split()) for x in " ".join(lines[at["Program Outcomes"] + 1:at["Liberal Arts, Arts and Humanities: Associate in"]]).split("\u2022") if x.strip()])
    each = float(COUNT[re.search(r"All courses are (\w+) \(3\) units", lines[at["[Cal-GETC]"] + 1]).group(1)])
    for line in lines[at["[Cal-GETC]"] + 2:]:
        row = re.fullmatch(r"([A-Z]+) (\w+)(?: or (\w+))? [-\u2013] .+?(?: \((\d+)\))?", line)
        if row:
            out["lists"][0]["courses"].append([("%s %s" % (row.group(1), x), float(row.group(4) or each), None) for x in (row.group(2), row.group(3)) if x])
    return out


def miracosta(lines):
    """The Degrees tab names the degree and says a certificate and general education make it; the certificate of the same name prints the lists.
    What the page prints as outcomes stands under the certificate, so it is the certificate's."""
    at = lines.index("[Tab: CERTIFICATES]")
    heading, own = lines[lines.index("Associate in Arts Degree") + 1], lines[at:]
    if "by completing a certificate of achievement and the general education courses" not in " ".join(lines[:at]) or own[own.index("Certificate of Achievement") + 1] != heading:
        return dict(NO_DEGREE, heading=None, total=None, outcomes=[], lists=[])
    out = dict(NO_DEGREE, heading=heading, total=None, lists=[], outcomes=[x for x in lines[:at] if "utcome" in x])
    for line in own[own.index("Course Requirements") + 1:]:
        row = re.fullmatch(r"([A-Z]+ \d+[A-Z]*)\t[^\t]+\t([\d.]+)", line)
        if row:
            out["lists"][-1]["courses"].append([(row.group(1), float(row.group(2)), None)])
        elif line.endswith(":"):
            out["lists"].append(a_list(line[:-1]))
        elif line.startswith("Total Units\t"):
            out["total"] = ends(line.split("\t")[1])
    return out


def nocccd(lines):
    """A page of the catalog that Cypress and Fullerton share. A list's line gives its figure in brackets, and once more in the units' column where
    the student picks from it. A course to pick prints its code on a line of its own."""
    out = dict(NO_DEGREE, heading=lines[0][len("h1: "):], total=None, lists=[], outcomes=[re.sub(r"(?i)^outcome \d+: ", "", x) for x in lines if re.match(r"(?i)outcome \d+: ", x)])
    more = [i for i, x in enumerate(lines) if x.endswith("field of study will be able to:")]
    out["outcomes"] += lines[more[0] + 1:] if more else []
    code, over = r"[A-Z]+ \d+ [CF]", ""
    for line, after in zip(lines, lines[1:] + [""]):
        row, other = re.fullmatch(r"(%s)\t[^\t]+\t([\d.-]+)" % code, line), re.fullmatch(r"or (%s)\t[^\t]+" % code, line)
        head = re.fullmatch(r"((.+?) \(([\d.-]+) units?\)):?(\t[\d.-]+)?", line)
        if re.fullmatch(code, line):
            row, line = re.fullmatch(r"()[^\t]+\t([\d.-]+)", after), line
        if row:
            low, high = ends(row.group(2))
            out["lists"][-1]["courses"].append([(row.group(1) or line, low, high if high != low else None)])
        elif other:
            out["lists"][-1]["courses"][-1].append((other.group(1), None, None))
        elif head:
            name, figure, pick = head.group(2), ends(head.group(3)), re.search(r"\b(one|two|three)\b(?: \w+)* courses?\b", head.group(2))
            name = over + (head.group(1) if name.endswith(" of") else name)
            out["lists"].append(a_list(name, "choose_courses" if pick else "choose_units" if head.group(4) else "all", COUNT[pick.group(1)] if pick else figure[0] if head.group(4) else None, figure))
        elif line.startswith("Total Units\t"):
            out["total"] = ends(line.split("\t")[1])
        over = "Restricted Electives: " if line == "Restricted Electives" else ""
    return out


READERS = {"skyline": skyline, "long_beach_city": long_beach, "lassen": lassen, "mission": mission, "miracosta": miracosta, "cypress": nocccd, "fullerton": nocccd}

# ---- the counts an evidence sentence gives: {control number: [(its words, how many, the names that count: a department of the list or none, a pattern)]}.
# A pattern that finds none has to find the program itself on a list that prints it, so a rule that sees nothing is red.
CIS, EVERY = "Computer Information Systems", None
COUNTED = {
    "07610": [("with one award", 1, EVERY, r"Business - Bookkeeping"), ("no associate degree", 0, EVERY, r"Bookkeeping.*(?:Degree|Associate)")],
    "19516": [("no certificate that joins the two", 0, EVERY, r"Emergency Management.Homeland.*Certificate")],
    "42005": [("no program in cloud computing", 0, EVERY, r"(?i)cloud")],
    "42525": [("no program named for Cisco or the CCNA", 0, EVERY, r"(?i)cisco|ccna")],
    "07302": [("five degrees in computer information science", 5, EVERY, r"^AS in (?:CIS|Cyber|Information Tech|Management Info|Web)"), ("none in server administration", 0, EVERY, r"(?i)server")],
    "12741": [("three degrees in biology", 3, EVERY, r"^AS\S* in Biology"), ("no Biology Concentration Option", 0, EVERY, r"(?i)concentration")],
    "20204": [("two certificates in security", 2, EVERY, r"^Cyber.*Certificate"), ("none named Information Systems Security", 0, EVERY, r"(?i)systems security")],
    "35350": [("no Business Information Worker", 0, EVERY, r"(?i)information worker")],
    "03768": [("two degrees of other names", 2, CIS, r"Degree")],
    "30290": [("three certificates in digital cinema", 3, "Media Arts Design", r"^Digital Cinema"), ("none named Arts and Industry", 0, "Media Arts Design", r"(?i)industry")],
    "35421": [("five awards and none for drones", 5, "Photography", r"."), ("none for drones", 0, "Photography", r"(?i)drone|uav"),
              ("three for unmanned aircraft", 3, "Aviation and Travel Careers", r"UAS"), ("none in photography or video", 0, "Aviation and Travel Careers", r"(?i)photo|video")],
    "42390": [("Its two degrees", 2, "Automotive Collision Repair", r"Degree")],
    "31178": [("one degree for transfer in art", 1, EVERY, r"\bArt\b.*for Transfer")],
    "02659": [("no award in drafting", 0, EVERY, r"(?i)draft")],
    "14898": [("no award in drafting", 0, EVERY, r"(?i)draft")],
    "02686": [("no Associate in Arts of that name", 0, EVERY, r"^Fashion Design\b.*Associate in Arts")],
    "08837": [("no Associate in Arts of that name", 0, EVERY, r"^Fashion Merchandising\b.*Associate in Arts")],
    "35183": [("no degree of that name", 0, EVERY, r"Information Worker.*Associate")],
    "18775": [("no 'CSU General Education Breadth'", 0, EVERY, r"CSU General")],
    "18903": [("no CSU General Education certificate", 0, EVERY, r"CSU General")],
    "17959": [("has no IGETC", 0, EVERY, r"IGETC")],
    "02967": [("one degree in Spanish", 1, EVERY, r"^Spanish AA")],
    "17625": [("no Post-Production", 0, EVERY, r"(?i)post-production")],
    "21881": [("no Post-Production", 0, EVERY, r"(?i)post-production")],
    "44483": [("one UCTP degree", 1, EVERY, r"^UCTP")],
    "04404": [("one degree in music", 1, EVERY, r"^Music")],
    "04405": [("no associate in arts of the college's own", 0, EVERY, r"^Theat(?:er|re).*(?:\bA\.A\.?(?!-T)|Associate in Arts)")],
    "38320": [("eight certificates", 8, "Business", r"."), ("none named Business Information Worker", 0, "Business", r"(?i)information worker")],
    "39325": [("no program that joins the two", 2, "English as a Second Language", r"^ESL Specialty Courses\b")],
    "39625": [("no second program of that name", 1, "Basic Skills", r"^GED/HiSET Test Preparation$")],
    "46253": [("no ESL for Personal Care Aides", 0, "English as a Second Language", r"(?i)personal care")],
    "22195": [("prints Journalism once", 1, EVERY, r"Journalism")],
    "38732": [("no certificate of achievement of that name", 0, EVERY, r"Public Accountant.*Achievement")],
    "39382": [("no name with the word web", 0, EVERY, r"(?i)\bweb")],
    "06541": [("one degree in Spanish", 1, EVERY, r"^Spanish")],
}
# What the site map of the catalog Cypress and North Orange share gives: (its words, the addresses that hold the pattern).
MAPPED = {
    "03768": ("The catalog's site map lists no page of a Computer Programming degree.", r"^comput\w*-program", ["computer-programing-certificate"]),
    "30290": ("The catalog's site map lists no other page of that name.", r"cinema|arts-and-industry", ["digital-cinema-production-certificate", "digital-cinema-techniques-technologies-certificate", "post-production-basics-cinema-video-certificate"]),
    "38320": ("The catalog's site map lists no page of that name.", r"business-information|information-worker", []),
    "46253": ("The site map gives the program an address, which answers that the page is not found.", r"^esl-for-personal-care-aides$", ["esl-for-personal-care-aides"]),
}
# The two whose name does stand on the list: North Orange's page of that name prints another control number, and Ohlone's list prints a page and no award.
SAME_NAME = {"39625": ["GED/HiSET Test Preparation"], "22195": ["Journalism"]}
NO_LIST = {"44719", "36788", "20992"}                        # Calbright's, Mendocino's and Solano's catalogs print no list of programs by award
# What the catalog prints in the place of 12 of the 45, as each one's first note says it.
SAID = {
    "07610": "Bookkeeping as a certificate and not as a degree", "03768": "Computer Programming as a certificate and not as a degree",
    "42390": "Collision Repair I-CAR Gold as a certificate and not as a degree", "02686": "Fashion Design - Associate in Science in its place",
    "08837": "Fashion Merchandising - Associate in Science in its place", "02967": "Spanish as a degree for transfer in its place",
    "06541": "Spanish as a degree for transfer in its place", "04404": "Music as a degree for transfer in its place",
    "04405": "Theatre Arts as a degree for transfer in its place", "20992": "Fire Technology as a certificate of 18 units in its place",
    "39325": "ESL Specialty Courses as two programs, Beginning and Intermediate to Advanced", "39625": "GED/HiSET Test Preparation under another control number"}
TEACH_OUT = "The state's file marks this one for teach-out only."
NONE = "The 2026-27 catalog does not print this program, so the record holds no course."
BARS = {("coci_only_not_in_catalog", 20): 41, ("retired_replaced_by_cal_getc", 0): 4}
RETIRED = {"17959", "18903", "36788", "18775"}                # the certificates of general education that Cal-GETC took the place of
FLAGS = {"45600": (95, []), "45698": (95, ["course_added"]), "45699": (95, []), "46290": (90, ["course_added"]), "17742": (90, ["course_added", "list_incomplete"]),
         "18067": (80, ["course_added", "places_none_of_list"]), "05130": (95, []), "21106": (85, ["course_added", "list_incomplete"]),
         "17369": (85, ["course_added", "places_none_of_list"]), "18750": (95, [])}
HOLDS = {"02023": {"outcomes": 4}, "04946": {"outcomes": 3}, "09316": {"outcomes": 3, "careers": 9}, "35742": {"careers": 3}, "45826": {"outcomes": 4}}
CLOSED = {"clovis_community": {"33462", "33496", "42839"}, "monterey_peninsula": {"39294"}, "san_jose_city": {"46293"}, "santa_monica": {"32283", "45012"}, "southwestern": {"31744", "32693", "36634"}}
ANOTHERS = {"33462": 13, "32283": 20, "31744": 9}            # the three at closed colleges that still hold another program's courses
# What five of the emptied records held that is another program's: the outcomes of a newer degree, and a department's own career line.
ASIDE = {"04404": ("32397", 6), "04405": ("35502", 3), "02686": (None, 1), "08837": (None, 1), "35183": (None, 1)}
READ_AT = "2026-12-30T21:00"                                 # the receipts filed before this round


def manifest(batch):
    return os.path.join(RA.COLLEGE_DIR, "%s.json" % batch)


def posted(call, receipt):
    """What a load or a re-read line posts, with no server behind it."""
    got = []

    def post(body):
        got.extend(body["p_rows"])
        keys = [r["control_number"] for r in body["p_rows"]]
        return {"replaced_keys": keys, "inserted_keys": keys}
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            call(post)
    finally:
        if os.path.exists(receipt):
            os.remove(receipt)
    return {r["control_number"]: (r["checks"].get("hand_filed") or {}).get("confidence") for r in got}


def main():
    man, pages, rnd = read(MANIFEST), read(FIXTURE), read(B.WRONG_PAGE_ROUND_3)
    entry = {r["control_number"]: (slug, col, r) for slug, col in man["colleges"].items() for r in col["records"]}
    left = {r["control_number"]: (slug, r) for slug, col in man["colleges"].items() for r in col["left"]}
    ours = {cn: read(RA.record_path(slug, cn)) for cn, (slug, _, _) in entry.items()}
    stay = {cn: read(RA.record_path(slug, cn)) for cn, (slug, _) in left.items()}
    by = collections.defaultdict(list)
    for cn, r in [(cn, r) for cn, (_, _, r) in entry.items()] + [(cn, r) for cn, (_, r) in left.items()]:
        by[r["verdict"]].append(cn)
    text_of = lambda part, cn: words(" ".join(pages[part][cn]["lines"])) if cn in pages[part] else ""

    # 1. one verdict for each program
    asked = {(slug, cn) for slug, cns in LIST.items() for cn in cns.split()}
    before = {(slug, r["control_number"]) for batch in (RA.BATCH, RA.WRONG_PAGE_2) for slug, col in read(manifest(batch))["colleges"].items() if slug != "citrus"
              for r in col["left"] if r["verdict"] == "closed"}
    every = [(slug, r["control_number"]) for slug, col in man["colleges"].items() for r in col["records"] + col["left"]]
    check(len(asked) == 63 and len(LIST) == 31 and len(before) == 17 and not asked & before, "the list names 63 programs at 31 colleges, and two earlier rounds left 17 more as closed")
    check(sorted(every) == sorted(asked | before), "each of the 80 has one verdict, none has two and no other program has one: %r" % sorted(set(every) ^ (asked | before))[:4])
    check({k: len(v) for k, v in by.items()} == man["by_verdict"] == VERDICTS and man["programs"] == 80 == sum(VERDICTS.values()) and man["filed"] == 55 == len(entry)
          and len(man["colleges"]) == 36, "the verdicts add up to 80 programs at 36 colleges: %r" % man["by_verdict"])
    check(all(r["why"].endswith(".") and len(r["why"]) > 60 and r["was"] in man["was"] for r in [r for _, _, r in entry.values()] + [r for _, r in left.values()])
          and all(r["pages"] for _, _, r in entry.values()), "each verdict has its reason, and each new record the pages it was read from")

    # 2. the filed records
    printed, mended = pages["programs"], by["filed"]
    key = lambda x: (x["url"], x["sha256"], x["run"])
    check(set(printed) == set(mended) and all(p["slug"] == entry[cn][0] and p["pages"][0]["url"] == ours[cn]["source_url"] == entry[cn][2]["source_url"]
                                              and {key(x) for x in p["pages"]} <= {key(x) for x in entry[cn][2]["pages"]} for cn, p in printed.items()),
          "each of the 10 has its printed lines on file, from the pages its verdict names, and its link is the first of them")
    wrong = {cn: differs(ours[cn], p, READERS[p["slug"]])[:3] for cn, p in printed.items()}
    held = collections.Counter()
    for cn in mended:
        rec = ours[cn]["record"]
        held.update(courses=sum(1 + len(c["alternatives"]) for b in rec["blocks"] for c in b["courses"]), outcomes=len(rec["program"]["outcomes"]), careers=len(rec["program"]["careers"]))
    check(not any(wrong.values()) and dict(held) == PRINTED and {p["slug"] for p in printed.values()} == set(READERS),
          "the page and the record read the same, list by list (%r): %r" % (dict(held), {k: v for k, v in wrong.items() if v}))
    for what, change in SPOILS.items():
        kept, n = [], 0
        for cn in mended:
            bad = copy.deepcopy(ours[cn])
            try:
                change(bad["record"])
            except IndexError:                               # nothing of the kind in this record
                continue
            if bad["record"] != ours[cn]["record"]:
                n += 1
                kept += [] if differs(bad, printed[cn], READERS[printed[cn]["slug"]]) else [cn]
        check(n and not kept, "red on %s, in each of the %d records it can be tried on: %r" % (what, n, kept))
    again, heading, unsaid, short = [], [], {}, {}
    for cn in mended:
        f, rec, lines = ours[cn], ours[cn]["record"], printed[cn]["lines"]
        got = S.score(rec, LIVE.closed_list(f["college"], cn), "\n".join(lines), f["award"], R.prefix_aliases(f["college"], year="2026-2027"), R.packed_codes(f["college"]))
        again += [] if json.loads(json.dumps(got)) == f["score"] and got["arithmetic"]["status"] == "equal" and not got["coverage"]["unexplained"] else [cn]
        if got["coverage"]["placed"] != got["coverage"]["listed"]:
            short[cn] = (got["coverage"]["placed"], got["coverage"]["listed"])
        heading += [] if is_named(rec["program"]["section_heading"], f["title"], f["award"]) else [cn]
        lost = [q for n in rec["notes"] for q in QUOTE.findall(n) if words(q) not in words(" ".join(lines).replace("\t", " "))]
        if lost:
            unsaid[cn] = lost
    check(not again, "the scorer, run again on the printed lines and the state's list, gives each record the score it was filed with, its units adding up: %r" % again)
    check(short == SHORT, "five print every course the state lists; the others: %r" % short)
    check(not heading, "each one's heading is the program's own title and award: %r" % heading)
    check(not unsaid, "every phrase a note quotes prints: %r" % unsaid)
    flags = {cn: (entry[cn][2]["confidence"], sorted(entry[cn][2]["flags"])) for cn in mended}
    check(flags == FLAGS and all(ours[cn]["hand_filed"]["confidence"] == flags[cn][0] and bool(ours[cn]["score"]["invented"]["count"]) == ("course_added" in flags[cn][1])
                                 and (ours[cn]["score"]["coverage"]["placed"] == 0) == ("places_none_of_list" in flags[cn][1]) for cn in mended),
          "each has the confidence and the flags its page earns: %r" % {k: v for k, v in flags.items() if v != FLAGS.get(k)})
    leads = {(r["college"], r["control_number"]): r for r in read(O.LEADS)["rechecks"]}
    bare_ones = {cn for cn in mended if not ours[cn]["record"]["program"]["outcomes"]}
    check(bare_ones == {"45600", "05130"} and all(leads[k]["reason"] == "catalog_prints_none" for k in (("Skyline College", "45600"), ("MiraCosta College", "05130"))),
          "the two whose catalog prints no outcomes for them are on the list of records to look at again, with that reason")
    nursing, certificate = pages["programs"]["05130"]["lines"], read(RA.record_path("miracosta", "22002"))
    check(nursing[nursing.index("Upon completion of this program, the student will be able to:") + 1:nursing.index("Course Requirements")] == certificate["record"]["program"]["outcomes"]
          and certificate["title"] == ours["05130"]["title"] and "own record (22002) holds them" in ours["05130"]["record"]["notes"][-1],
          "the outcomes on the nursing degree's page stand under the certificate of its name, and that certificate's record holds them")

    # 3. the emptied records
    rows, absent = {r["cn"]: r for r in rnd["programs"]}, by["not_in_catalog"]
    earlier = {(r["slug"], r["cn"]) for path in B.MISSING_RECORDS_ROUNDS + (B.WRONG_PAGE_ROUND, B.WRONG_PAGE_ROUND_2) for r in read(path)["programs"]}
    check(set(rows) == set(absent) and len(rnd["programs"]) == 45 and all(r["slug"] == entry[cn][0] for cn, r in rows.items()) and not {(r["slug"], cn) for cn, r in rows.items()} & earlier,
          "the round answers for each of the 45, and no earlier round names one of them")
    check(all(ours[cn]["record"]["blocks"] == [] and RA.held(ours[cn]) == {"courses": 0, "outcomes": [], "careers": []} and ours[cn]["record"]["program"]["section_heading"] is None
              and "plo_handover" not in ours[cn] for cn in absent), "an emptied record holds no list, no outcome, no career and no heading")
    first = {cn: ours[cn]["record"]["notes"][0] for cn in absent}
    check(all(first[cn] == ("The 2026-27 catalog prints %s." % SAID[cn] if cn in SAID else NONE) and ours[cn]["record"]["notes"][1:] == [rows[cn]["evidence"].replace(GAP, "")] for cn in absent)
          and set(SAID) - {"07610"} == {cn for cn, r in rows.items() if r["answer"] == "b"},
          "its first note says in one sentence what the catalog prints in its place, or that it prints no such program, and the second is the round's evidence")
    check({cn: r["verdict"] for cn, r in rows.items() if r["verdict"] != "NOT LISTED"} == dict.fromkeys(RETIRED, "RETIRED"), "four are certificates of general education that Cal-GETC took the place of, and the round says retired")
    bars, loud = collections.Counter(), {}
    for cn in absent:
        got = B.with_reader(B.assess(ours[cn], None, college=entry[cn][0]), ours[cn])
        codes = [x["code"] for x in got["flags"]]
        bars[(codes[0] if len(codes) == 1 else None, got["confidence_bar"]["value"])] += 1
        if got["refused"] or ours[cn]["hand_filed"]["confidence"] != got["confidence_bar"]["value"] or ours[cn]["hand_filed"]["public"]:
            loud[cn] = (got["refused"], got["confidence_bar"]["value"])
    check(not loud and dict(bars) == BARS, "each shows its round's one flag and bar, and nothing else: %r %r" % (dict(bars), loud))
    gaps, count = G.college_named_gaps(), collections.Counter
    check(all((r.get("counted_by") or {}).get("reason") == gaps.get((r["college"], cn)) and (GAP in r["evidence"]) == bool(r.get("counted_by"))
              and (r["recommendation"] is None) == (bool(r.get("counted_by")) or cn in RETIRED) for cn, r in rows.items()) and sum(bool(r.get("counted_by")) for r in rows.values()) == 6,
          "a program its college's own gap file counts carries that file's name and no letter, and a retired one takes none")
    check(rnd["totals"]["programs"] == 45 and all(rnd["totals"][k] == dict(count(f(r) for r in rows.values())) for k, f in (
              ("answers", lambda r: r["answer"]), ("verdicts", lambda r: r["verdict"]), ("letters", lambda r: r["recommendation"] or "none")))
          and {c["slug"]: c["programs"] for c in rnd["colleges"].values()} == dict(count(r["slug"] for r in rows.values())), "the round's totals are its rows' own")
    check(all(os.path.exists(os.path.join(ROOT, p)) for r in rnd["reads"] for p in r["plan"]) and all(r["plan"] or "pull request #" in r["how"] for r in rnd["reads"])
          and {(r["college"], r["run"]) for r in rnd["reads"]} == {(r["college"], run) for r in rows.values() for run in re.findall(r"\d+", r["run"])},
          "every run a row rests on has its read plan, or the pull request that holds it")

    whole = dict(read(os.path.join("tests", "fixtures", "program_records_wrong_page_2_pages.json"))["lists"], **pages["lists"])
    flat = lambda part: [x for v in part.values() for x in v] if isinstance(part, dict) else part
    names = {cn: [] if cn in NO_LIST else flat(whole[r["slug"]]) for cn, r in rows.items()}
    same = {cn: [x for x in names[cn] if is_named(x, r["title"], r["award"])] for cn, r in rows.items()}
    check(all(names[cn] for cn in rows if cn not in NO_LIST) and {cn: x for cn, x in same.items() if x} == SAME_NAME,
          "no name on a college's own list is the program's title and award, but for the two whose own page says more: %r" % {cn: x for cn, x in same.items() if x and cn not in SAME_NAME})
    deaf = [cn for cn, r in rows.items() if not is_named(as_printed(r["title"], r["award"]), r["title"], r["award"])]
    check(not deaf, "a list that printed the program would go red, for each of the 45: %r" % deaf)
    unlisted = {cn: r["printed_under"][0]["title"] for cn, r in rows.items() if r.get("printed_under") and cn not in NO_LIST
                and not any(is_named(x, r["printed_under"][0]["title"], r["printed_under"][0]["award"]) for x in names[cn])}
    check(not unlisted, "the version a row names in the program's place stands on that list: %r" % unlisted)
    unsaid = {}
    for cn, r in rows.items():
        lost = [q for q in QUOTE.findall(r["evidence"]) if words(q) not in text_of("absent", cn) and q != " ".join(r["title"].split()) and not any(words(q) in words(x) for x in names[cn])]
        if lost or len(r["evidence"]) < 60:
            unsaid[cn] = lost
    check(not unsaid, "every phrase the evidence quotes prints, on the list or on the page it names: %r" % unsaid)
    amiss = {cn: n for cn, r in rows.items() for n in re.findall(r"(?:list|table) of (\d+)", r["evidence"]) if int(n) != len(names[cn])}
    check(not amiss and sum("list of " in r["evidence"] or "table of " in r["evidence"] for r in rows.values()) > 25, "a list holds as many names as the evidence says: %r" % amiss)
    amiss = []
    for cn, rules in COUNTED.items():
        title = as_printed(rows[cn]["title"], rows[cn]["award"])
        for said, n, part, rule in rules:
            here = pages["lists"][rows[cn]["slug"]][part] if part else names[cn]
            if said not in rows[cn]["evidence"] or sum(bool(re.search(rule, x)) for x in here) != n or n == 0 and not re.search(rule, title):
                amiss.append((cn, said, [x for x in here if re.search(rule, x)][:3]))
    check(not amiss, "each count the evidence gives is the number of names on the list, and a rule that finds none would find the program: %r" % amiss)
    tails = {cn: [x for x in pages["addresses"][rows[cn]["slug"]] if re.search(rule, x)] for cn, (_, rule, _) in MAPPED.items()}
    check(all(said in rows[cn]["evidence"] and tails[cn] == want for cn, (said, _, want) in MAPPED.items()) and pages["answers"]["46253"]["access"] == "not_found"
          and pages["answers"]["46253"]["url"].rstrip("/").endswith("/esl-for-personal-care-aides"), "the site map says what the four rows that name it say: %r" % tails)
    totals = [int(re.search(r"(\d+)$", x).group(1)) for x in pages["absent"]["20992"]["lines"] if x.startswith("Required Major Total Units")]
    check(totals == [18, 40] and "requiring 30S" in rows["20992"]["award"] and re.search(r"Total Required Units\W+15\b", " ".join(pages["absent"]["22195"]["lines"])),
          "Solano's two fire certificates are of 18 and 40 units, and Ohlone's in journalism of 15: %r" % totals)
    state, status = state_file(set(rows))
    figures, away = {}, {}
    for cn, r in rows.items():
        near = (r.get("printed_under") or [r.get("nearest")])[0]
        away.update({(cn, x): os.path.exists(RA.record_path(r["slug"], x)) for x in re.findall(r"\b\d{5}\b", r["evidence"].replace("3P45936", ""))})
        a, b = 0, len(state[cn])
        if near:
            now = {c["ccn"]: c["code"] for c in LIVE.closed_list(r["college"], cn)}
            have = {SECOND.bare(e["code"]) for x in read(RA.record_path(r["slug"], near["cn"]))["record"]["blocks"] for c in x["courses"] for e in [c] + (c.get("alternatives") or [])}
            a = sum(1 for ccn, (code, _) in state[cn].items() if {SECOND.bare(code), SECOND.bare(now.get(ccn) or code)} & have)
        phrase = "all %d courses" % b if a == b else "none of the %d courses" % b if not a else "%d of the %d courses" % (a, b)
        if (phrase in r["evidence"]) != bool(near) or ("courses the state lists" in r["evidence"]) != bool(near) or (
                r["state_courses"] != {"listed": b, "active": sum(st == "Active" for _, st in state[cn].values())}) or (TEACH_OUT in r["evidence"]) != (status[cn] == {"Active - Teachout Only"}):
            figures[cn] = (phrase, sorted(status[cn]))
    check(not figures, "the courses another program shares, the state's own count and its teach-out mark are counted from that record and the state's file: %r" % figures)
    # On December 30 one of them had none, and its row says so: Coalinga 20332, which round s880y has filed since (hand_filed_20261230_missing_23).
    check(away[("07610", "20332")] and "20332, which has no record here yet" in rows["07610"]["evidence"] and all(away.values()),
          "each program the evidence names by number holds a record, the one that had none that day too: %r" % sorted(k for k, v in away.items() if not v))
    gone = {cn: RA.lost(r["before"], ours[cn], r.get("another_programs") or []) for cn, (_, _, r) in entry.items()}
    aside = {cn: r["another_programs"] for cn, (_, _, r) in entry.items() if r.get("another_programs")}
    newer = {cn: read(RA.record_path(entry[cn][0], other))["record"]["program"]["outcomes"] for cn, (other, _) in ASIDE.items() if other}
    check(not any(gone.values()) and {cn: len(x) for cn, x in aside.items()} == {cn: n for cn, (_, n) in ASIDE.items()} and all(set(aside[cn]) <= set(x) for cn, x in newer.items()),
          "no outcome or career of an earlier record is lost, and those that were another program's are named: %r" % {k: v for k, v in gone.items() if v})

    # 4. the ones that stay
    check({slug: {cn for cn in by["closed"] if left[cn][0] == slug} for slug in {left[cn][0] for cn in by["closed"]}} == CLOSED, "ten stand at five colleges whose catalog is closed to the page reader")
    unsaid = {}
    for cn, (slug, r) in left.items():
        answer = pages["answers"].get(slug) if r["verdict"] == "closed" else None
        text = words(answer["access"]) if answer else text_of("left", cn) or words(json.dumps(stay[cn], ensure_ascii=False))
        lost = [q for q in QUOTE.findall(r["why"]) if words(q) not in text]
        if lost or answer and "run %s" % answer["run"] not in r["why"] or (slug == "santa_monica") != ("a standing rule keeps every automated read off its site" in r["why"]):
            unsaid[cn] = lost
    check(not unsaid and set(pages["left"]) <= set(left), "the words that say why each of the 25 stays print, on its page, in its record or in the reader's answer: %r" % unsaid)
    check(all(RA.replaced(slug, cn, MANIFEST) is None and BATCH not in json.dumps(stay[cn]) for cn, (slug, _) in left.items())
          and {cn: RA.held(f)["courses"] for cn, f in stay.items() if RA.held(f)["courses"]} == ANOTHERS and {cn for cn, (_, r) in left.items() if r["was"] == "another_program"} == set(ANOTHERS),
          "none of them is replaced, and none holds a course but the three that hold another program's")
    check(all(len(RA.held(stay[cn])[k]) == n and re.search(r"\b(?:%s) %s\b" % (WORD[n], k), left[cn][1]["why"]) for cn, want in HOLDS.items() for k, n in want.items())
          and stay["02023"]["record"]["program"]["total_units"] == {"min": 16, "max": 67} and "16 to 67 units" in left["02023"][1]["why"], "a record holds what the words say it keeps")
    filed_on = {cn: re.search(r"filed (?:from it )?on December (\d+)", r["why"]) for cn, (_, r) in left.items()}
    check({cn for cn, m in filed_on.items() if m} == {cn for cn, f in stay.items() if f.get("hand_filed")}
          and all(stay[cn]["hand_filed"]["batch"].startswith("hand_filed_202612%s_" % m.group(1)) for cn, m in filed_on.items() if m), "the eight filed in December from the page itself say on which day")
    doors = {slug: BLOCKED.blocked_entry(pages["answers"][slug]["url"]) for slug in ("monterey_peninsula", "southwestern")}
    rule = [e for e in BLOCKED._entries() if e["college"] == "Santa Monica College" and "no automated reads of Santa Monica" in e["unblock_when"]]
    plans = [p for p in os.listdir(os.path.join("kb", "college_reads")) if "_no_course" in p and "s881" in p]
    check(all(e and e["reason"] == "challenge" for e in doors.values()) and rule and len(plans) > 20 and not any("smc.edu" in json.dumps(read(os.path.join("kb", "college_reads", p))) for p in plans),
          "two are on the list of hosts that answered with a bot check, and no plan of the round asks for a page of Santa Monica College")

    # 5. the re-read
    check(RA.check(MANIFEST) == [], "each record is the one the manifest names, and no other of its college carries its run: %r" % RA.check(MANIFEST)[:3])
    runs = {slug: col for slug, col in man["colleges"].items() if col["records"]}
    check(len(runs) == 23 and all(re.fullmatch(r"\d{11}", col["extracted_run"]) and col["reread"] == RA.REREAD % (col["college"], col["extracted_run"])
                                  and all(int(r["before"]["extracted_run"]) < int(col["extracted_run"]) for r in col["records"]) for col in runs.values())
          and all((col["extracted_run"], col["reread"]) == (None, None) for slug, col in man["colleges"].items() if slug not in runs),
          "%d colleges have one line each, under a run newer than the ones it replaces" % len(runs))
    rowless = {cn: r["verdict"] for cn, r in [(cn, r) for cn, (_, _, r) in entry.items()] + [(cn, r) for cn, (_, r) in left.items()] if r["was"] == "no_live_record"}
    amiss = sorted(set(rowless) ^ SECOND.never_live(man, READ_AT))
    check(not amiss and rowless == {"18750": "filed", "46253": "not_in_catalog", "39294": "closed"}, "the manifest names each program that no receipt shows in the live table: %r" % amiss)
    check({slug: col["load"] for slug, col in man["colleges"].items() if "load" in col} == {"fullerton": RA.LOAD % ("Fullerton College", "18750")}, "the one filed program with no live record has the load's line, by its number, and no other college has one")
    os.environ.pop("SUPABASE_SERVICE_KEY", None)
    amiss = {}
    for slug, col in runs.items():
        got = posted(lambda post: C.reread(col["college"], "999997", post=post, extracted_run=col["extracted_run"]), C.reread_receipt_path(col["college"], "999997"))
        if got != {r["control_number"]: r["confidence"] for r in col["records"]}:
            amiss[slug] = got
    check(not amiss, "each line posts its new records and nothing else, each with its confidence: %r" % amiss)
    got = posted(lambda post: C.load("Fullerton College", "999997", post=post, only="18750"), C.receipt_path("Fullerton College", "999997"))
    check(got == {"18750": 95}, "the load's line posts 18750 alone, at 95: %r" % got)
    aside, known = {}, B.not_in_catalog_round()
    for cn in absent:
        slug, col, r = entry[cn]
        aside[cn] = G.census([{"college": col["college"], "control_number": cn, "title": r["title"]}], {slug: G.read_college_dir(os.path.join(RA.COLLEGE_DIR, slug))},
                             {}, {}, parked={}, college_named={}, not_in_catalog=known)["set_aside"]["programs"]
    check({cn for cn, k in aside.items() if k} == {cn for cn in absent if rows[cn]["recommendation"] == "D"} and sum(map(bool, aside.values())) == 35,
          "the gap census sets each program with letter D aside, as it does one with no record: %r" % sorted(cn for cn, k in aside.items() if not k))
    seen, wrong = seen_by_rounds(entry, ours, BATCH)
    check(seen and not wrong, "the outcomes rounds see the %d programs they counted as they found them: %r" % (len(seen), wrong))
    check(not {r["control_number"] for r in O.by_hand()} & set(absent), "an emptied record is not put on the list of records to look at again for outcomes")

    # 6. the undo
    here = {}
    for cn, (slug, _, r) in entry.items():
        got = subprocess.run(["git", "-C", ROOT, "cat-file", "blob", r["before"]["blob"]], capture_output=True)
        if got.returncode == 0:
            here[cn] = hashlib.sha256(got.stdout).hexdigest() == r["before"]["sha256"] and str(json.loads(got.stdout)["extracted_run"]) == r["before"]["extracted_run"]
    check(all(here.values()) and all(r["before"]["path"] == r["path"] for _, _, r in entry.values()), "the manifest names the file each of the 55 replaced (%d of them are in this clone's history)" % len(here))
    with tempfile.TemporaryDirectory() as tmp:
        git = lambda *a, **k: subprocess.run(["git", "-C", tmp, "-c", "user.name=t", "-c", "user.email=t@example.invalid", *a], capture_output=True, check=True, **k).stdout
        src, dest = os.path.join(tmp, "staged"), os.path.join(tmp, "kb", "program_requirements_college")
        first, verdicts = {}, []
        for cn in ("18750", "04404", "17959"):               # one filed, one emptied with outcomes that are another program's, one retired
            slug, _, r = entry[cn]
            f, hf = ours[cn], ours[cn]["hand_filed"]
            staged = {k: copy.deepcopy(v) for k, v in f.items() if k not in ("hand_filed", "extracted_run")}
            staged["staging"] = {"source_url": hf["source_url"], "machine_bar": 0, "parser_issues": [], "confidence": hf["confidence"], "retrieved": hf["retrieved"], "match_confidence": hf["match_confidence"],
                                 "match_why": hf["match_why"], "flags": hf["flags"], "pages": r["pages"], "lines": [], "another_programs": r.get("another_programs") or []}
            old = dict(copy.deepcopy(f), extracted_run="38282023973")
            old["record"]["program"].update(outcomes=r["before"]["outcomes"], careers=r["before"]["careers"])
            for path, d in ((RA.record_path(slug, cn, dest), old), (os.path.join(src, slug, "%s.json" % cn), staged)):
                os.makedirs(os.path.dirname(path), exist_ok=True)
                with open(path, "w", encoding="utf-8") as fh:
                    json.dump(d, fh, ensure_ascii=False)
            with open(RA.record_path(slug, cn, dest), "rb") as fh:
                first[cn] = fh.read()
            verdicts.append({"slug": slug, "college": f["college"], "control_number": cn, "title": f["title"], "award": f["award"], "was": r["was"], "verdict": r["verdict"], "why": r["why"]})
        with open(os.path.join(src, "verdicts.json"), "w", encoding="utf-8") as fh:
            json.dump(verdicts, fh)
        git("init", "-q"), git("add", "kb"), git("commit", "-qm", "as they stood")
        filed = RA.apply(src, dest, log=lambda *_: None, batch=BATCH)
        after, back = {}, {}
        for col in filed["colleges"].values():
            for r in col["records"]:
                path = os.path.join(tmp, r["path"])
                with open(path, "rb") as fh:
                    after[r["control_number"]] = fh.read()
                with open(path, "wb") as fh:                 # the manifest's own line: git cat-file blob <before.blob> > <path>
                    fh.write(git("cat-file", "blob", r["before"]["blob"]))
                with open(path, "rb") as fh:
                    back[r["control_number"]] = fh.read()
        check("git cat-file blob <before.blob> > <path>" in man["undo"] and set(after) == set(first) and all(after[cn] != first[cn] for cn in first) and back == first,
              "the undo puts each earlier file back, byte for byte")
        verdicts[1].update(verdict="no_list_printed")
        with open(os.path.join(src, "verdicts.json"), "w", encoding="utf-8") as fh:
            json.dump(verdicts[1:2], fh)
        os.remove(os.path.join(dest, "%s.json" % BATCH))
        only = RA.apply(src, dest, log=lambda *_: None, batch=BATCH)
        with open(RA.record_path("mt_san_jacinto", "04404", dest), "rb") as fh:
            check(only["filed"] == 0 and only["colleges"]["mt_san_jacinto"]["reread"] is None and fh.read() == first["04404"], "a program printed with no list keeps its record and gives no line")
    whole = json.dumps([pages, rnd, man, list(ours.values())], ensure_ascii=False)
    check(not re.search(r"[\w.+-]+@[\w-]+\.\w+|\(\d{3}\) ?\d{3}-\d{4}", whole), "no file of the round holds an email address or a phone number")
    print("\n%d checks, %d failed" % (N[0], len(FAILS)))
    return 1 if FAILS else 0


WORD = {3: "three", 4: "four", 9: "nine"}


def state_file(programs):
    """The state's Program Course File: {control number: {the course's control number: (code, status)}} and {control number: the program's statuses}."""
    courses, status = collections.defaultdict(dict), collections.defaultdict(set)
    with gzip.open(os.path.join("kb", "reference", "coci_program_course_file.csv.gz"), "rt", encoding="utf-8-sig", newline="") as fh:
        for r in csv.DictReader(fh):
            cn = r["ProgramControlNumber"].strip()
            if cn in programs:
                courses[cn][r["CourseControlNumber"].strip() or r["CrsId"].strip()] = (r["CrsId"].strip(), r["CourseStatus"].strip())
                status[cn].add(r["ProgramStatus"].strip())
    return courses, status


if __name__ == "__main__":
    sys.exit(main())
