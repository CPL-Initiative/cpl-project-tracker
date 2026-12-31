#!/usr/bin/env python3
"""The program records that were read from another program's page, each with one verdict (S881, December 31, 2026).

On December 30 a check of every live record named 125 at 61 colleges: the page's heading is the exact title of a second program
of the college, or the courses are that program's. kb/_program_records_read_again.py filed the answers as batch
reread_20261231_namesake. This file reads the printed lines again (tests/fixtures/program_records_namesake_pages.json).

  1. each program of the list has one verdict and none has two. Three had an answer from an earlier round and keep it, and one
     program beside the list, Skyline's older communication studies degree, is the other of a pair the list names.
  2. each filed record and the lines it was read from say the same, list by list, to a reader that knows nothing of the record:
     the courses in their order, units, figures, headings, totals, outcomes and careers. A copy with one thing changed goes red.
     No record of the list holds its neighbor's courses any more, but for the ones that share a page and the closed ones.
  3. each emptied record holds no course, no outcome and no career. No name its college prints with the subject's words is the
     program's, a list with the program put on it goes red, the version printed in its place stands there, and every phrase and
     every count of the evidence is checked.
  4. the ones that stay are untouched, and the words that say why print. A closed one quotes the catalog's answer, its day and
     its run, and from this batch on apply() refuses one that does not. The batches before it are as they were.
  5. the re-read line of each college posts its new records and nothing else, and nothing an earlier record held is lost.
  6. the undo the manifest gives puts each earlier file back, byte for byte.

    python3 tests/program_records_namesake_test.py
"""
import collections
import copy
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from missing_records_common import COUNT, FAILS, LIVE, N, NO_DEGREE, R, ROOT, S, SPOILS, a_list, check, differs, ends, read, seen_by_rounds  # noqa: E402
import missing_records_s880q_test as ROUND_Q  # noqa: E402
import program_records_no_course_test as THIRD  # noqa: E402
import program_records_wrong_page_2_test as SECOND  # noqa: E402
import _blocked_hosts as B_LOCKED  # noqa: E402
import _harvest_gap_census as G  # noqa: E402
import _program_confidence_bar as B  # noqa: E402
import _program_outcomes_add as O  # noqa: E402
import _program_records_read_again as RA  # noqa: E402
import _program_requirements_college as C  # noqa: E402

BATCH = RA.NAMESAKE
MANIFEST = os.path.join(RA.COLLEGE_DIR, "%s.json" % BATCH)
FIXTURE = os.path.join("tests", "fixtures", "program_records_namesake_pages.json")
as_printed, QUOTE = SECOND.as_printed, SECOND.QUOTE
# What the check named, by college: the program, and the one whose page it was read from.
OLDER = {
    "allan_hancock": "31828:41542", "american_river": "35620:46503", "antelope_valley": "33010:46295 43964:45736", "bakersfield": "33173:45618",
    "barstow_community": "33071:41556", "berkeley_city": "31835:46229", "cabrillo": "32069:43111", "city_of_san_francisco": "32868:41638",
    "coalinga": "32945:43642", "coastline_community": "33014:43057", "college_of_the_desert": "30546:45566", "college_of_the_redwoods": "32809:46085",
    "college_of_the_sequoias": "35434:45818", "college_of_the_siskiyous": "31083:42804", "cosumnes_river": "30720:42792 31995:46419",
    "crafton_hills": "30559:46391 31385:41140 31770:46553 33545:46384", "cuesta": "31857:42763 32153:41742", "cuyamaca": "32279:41304",
    "cypress": "31002:43849", "east_los_angeles": "38093:46348", "folsom_lake": "32447:42655", "gavilan": "30577:44470",
    "golden_west": "30582:44209 31436:41509 33205:46548", "imperial_valley": "31457:43019", "irvine_valley": "31974:41551",
    "lemoore": "32899:44247 32933:45975", "long_beach_city": "30676:43106 31215:41830", "los_angeles_harbor": "42458:46297",
    "los_angeles_pierce": "35334:46089 35464:46335", "los_angeles_trade_technical": "38910:42785",
    "los_angeles_valley": "30699:43774 31036:46196 32740:46270", "mission": "32426:41391", "mt_san_antonio": "30847:45123",
    "mt_san_jacinto": "31140:41691 32120:43000", "napa_valley": "30819:46488", "orange_coast": "30642:44116 32086:41373", "oxnard": "31838:45659",
    "palo_verde": "32252:43196 39853:43010", "palomar": "32058:41586", "pasadena_city": "31426:41517", "porterville": "37556:45797 39837:43487 39841:46183",
    "riverside_city": "30578:42892 32745:46317 33829:41364", "sacramento_city": "30659:42894", "san_bernardino_valley": "31886:43049 32458:45758",
    "santa_monica": "31449:41376", "santa_rosa_junior": "30816:45601 32298:46305", "solano_community": "30671:46127 38652:46201",
    "west_los_angeles": "37029:46550", "west_valley": "30976:43024"}
OTHERS = {
    "bakersfield": "09258:11282 40359:40393", "cerritos": "09907:20480 42020:45549", "city_of_san_francisco": "22724:37060 22731:12357",
    "college_of_marin": "03375:15552 12469:15552 12470:15552 21935:21933 21947:21946 21948:21946 21961:45251",
    "college_of_the_desert": "39401:40196 40197:40196 42492:45016", "cosumnes_river": "15314:39585 11347:", "crafton_hills": "41335:20896",
    "diablo_valley": "12142:39114", "evergreen_valley": "46457:30980", "fullerton": "08422:46182 21273:36787", "irvine_valley": "46292:46291",
    "long_beach_city": "11315:20936 21014:42166 37308:37498 37346:43482 37497:37496 37767:37873 37770:37883", "los_angeles_trade_technical": "44055:24459",
    "merced": "03476:03478 19499:19501", "mt_san_antonio": "08075:22176 12544:22172 42022:42359", "napa_valley": "36312:44506",
    "porterville": "43139:35388", "riverside_city": "04513:44949 22814:38929", "san_diego_city": "22360:38668", "san_diego_mesa": "05338:18265 12098:12099",
    "san_diego_miramar": "12104:12105", "santa_rosa_junior": "44902:42872", "sierra": "39209:33637",
    "skyline": "18615:18611 32964:45267 44453:39394 45697:", "southwestern": "08156:08159 20622:20623"}

SETTLED = {("college_of_the_desert", "39401"), ("college_of_the_desert", "40197"), ("skyline", "32964")}      # answered by an earlier round, which stands
BESIDE = {("skyline", "39394"): "44453"}                     # the older of Skyline's two degrees in communication studies: 44453 is on the list and is right
VERDICTS = {"right": 3, "filed": 27, "not_in_catalog": 90, "closed": 3}
PRINTED = {"courses": 276, "outcomes": 88, "careers": 32}
# What stands on a page under the program's own words and is not its entry: the name of a department over its programs, or in a list of
# departments; the same degree, for which the state has two numbers; two names that no page of requirements follows; and three short forms.
HEADINGS = {"30546": "Communication Studies", "30676": "Communication Studies", "30642": "Communication Studies", "31838": "Physics", "31886": "Communication Studies",
            "32458": "Physics", "30976": "COMMUNICATION STUDIES", "39394": "COMMUNICATION STUDIES", "33014": "Communication Studies", "30720": "Communication Studies",
            "31002": "Communication Studies", "30582": "Communication Studies", "31436": "Business Administration", "33205": "Physics", "31426": "Business Administration"}
SHORT_FORM = {"35620": "AS-T in Biology", "42458": "Elementary Teacher Education, Associate in Arts for Transfer", "31995": "AA-T in Elementary Teacher Education for Transfer"}
TWO_NUMBERS = {"42492": "Physical Therapist Assistant\t\tAS"}
NAMED_ONLY = {"43139": "Modern Police Science (AS)", "11347": "AA in Interdisciplinary Studies, Ethnic Studies"}
FLAGS = {cn: (bar, list(flags)) for (bar, *flags), row in {
    (98,): "44055", (95,): "09258 40359 12142 46457 21014 37308 37346 37497 37767 37770 42022 22360 05338 45697", (90, "course_added"): "09907 11315 03476 19499 12098 12104",
    (85, "course_added", "list_incomplete"): "33173 08422 21273 30577", (80, "course_added", "list_incomplete", "units_dont_add_up"): "46292",
    (75, "close_match_verify", "course_added", "no_state_course_list"): "21961"}.items() for cn in row.split()}
SHORT = {"33173": (18, 25), "08422": (14, 15), "21273": (7, 16), "30577": (7, 11), "46292": (5, 10)}      # how many of the courses the state lists each prints
ARITHMETIC, TITLED = {"46292": "unequal"}, {"21961": "Early Childhood Education Teacher Permit Pathway"}      # a total its courses do not reach; a title with three more words
HOURS, NO_OUTCOMES = {"40359"}, {"46457", "42022"}           # figures that are hours; two pages read for their courses, whose outcomes were not read
SAID = {"33014": "The 2026-27 catalog prints Communication Studies 2.0 in its place.",      # the state's title of the newer one has a slip
        "22724": "The 2026-27 catalog prints ECE Practitioner under another control number.",
        "42492": "The 2026-27 catalog prints Physical Therapist Assistant under another control number.",
        "08075": "The 2026-27 catalog prints Electronics Technology as two certificates, Level 1 and Level 2.",
        "36312": "The 2026-27 catalog prints Digital Art and Graphic Design as two degrees, one for each."}
APART = {"41335", "39841", "43139", "22724", "22731", "12142", "31974", "12104", "44902", "33010"}      # the other record has a few of these words in another form today,
                                                             # and Antelope Valley's Physics 2.0 (46295) holds one of the five outcomes its page prints
NOT_A_NAME = {"Communication Studies Transfer Program", "Science in Mathematics 2.0 for Transfer degree."}      # a line of Cypress's page, which links one degree for
                                                             # transfer, and the end of a sentence of Solano's
PLANS, OLD_CLOSED, UNDONE = 34, 29, ("44055", "31828")
RIGHT, CLOSED = {"39209", "18615", "44453"}, {"31449": "santa_monica", "08156": "southwestern", "20622": "southwestern"}
NONE = "The 2026-27 catalog does not print this program, so the record holds no course."
TEACH_OUT = "The state's file marks this one for teach-out only."
READ_AT = "2026-12-31T05:00"                                 # the receipts filed before this batch


def letters(text):
    """Solano's PDF prints the letters t and i as one sign, with a space after it."""
    return re.sub("\u019f ?", "ti", text)


def words(text):
    """The words of a line."""
    return SECOND.words(letters(text))


def is_the_one(name, title, award):
    """Whether a printed name is the program: its words and its award, which may stand in the next column, and the mark of a newer version only where the title has it."""
    name = re.sub(r"[ \t]{2,}(\S+)$", r" (\1)", name)
    return SECOND.is_named(name.replace("\t", " "), title, award) and ("2.0" in name) == ("2.0" in title)


def codes(f):
    return {SECOND.bare(e["code"]) for b in f["record"]["blocks"] for c in b["courses"] for e in [c] + (c.get("alternatives") or [])}


def tried(batch, why, verdict="closed", words_of=None):
    """What apply() makes of one verdict that brings no record: None where it files it, or the words of its refusal."""
    row = {"slug": "x", "college": "X College", "control_number": "00000", "title": "Welding", "award": "Certificate", "was": sorted(RA.BATCHES[words_of or batch]["was"])[0],
           "verdict": verdict, "why": why}
    with tempfile.TemporaryDirectory() as tmp:
        with open(os.path.join(tmp, "verdicts.json"), "w", encoding="utf-8") as fh:
            json.dump([row], fh)
        try:
            RA.apply(tmp, tmp, log=lambda *_: None, batch=batch)
        except ValueError as e:
            return str(e)


# ---- the readers: what a college's printed lines say, in the form missing_records_common.as_filed gives a record

def trade_technical(lines):
    """A certificate's section in the catalog's PDF: its award title on two lines, a bullet an outcome, and a row for a course with its units."""
    at = {k: lines.index(k) for k in ("Award Title Academic Plan", "PROGRAM OVERVIEW", "PROGRAM LEARNING OUTCOMES (PLOs)", "REQUIRED COURSES")}
    out = dict(NO_DEGREE, heading=re.sub(r" T\d{5}E$", "", " ".join(lines[at["Award Title Academic Plan"] + 1:at["PROGRAM OVERVIEW"]])), lists=[a_list("REQUIRED COURSES")])
    out["outcomes"] = [x.strip() for x in " ".join(lines[at["PROGRAM LEARNING OUTCOMES (PLOs)"] + 1:at["REQUIRED COURSES"]]).split("•") if x.strip()]
    for row in (re.fullmatch(r"(ESL NC \d{3} CE) \D+? (\d)", x) for x in lines[at["REQUIRED COURSES"] + 1:]):
        if row:
            out["lists"][0]["courses"].append([(row.group(1), float(row.group(2)), None)])
    units = sum(c[0][1] for c in out["lists"][0]["courses"])
    out["total"] = out["lists"][0]["figure"] = (units, units)
    return out


def elumen(lines):
    """Bakersfield, Diablo Valley and Marin print one form. A name that ends in its total heads a list or other lists, and the first is the program's own. A
    course's units stand on its line or on the next. A list whose courses add up to its total takes them all, and one of two courses may stand for the other."""
    told, asked = lines.index("Program Learning Outcomes"), lines.index("Program Requirements")
    out = dict(NO_DEGREE, heading=lines[0], lists=[], outcomes=[re.sub(r"^\d\.? ", "", x) for x in lines[told + 1:asked if told < asked else None]])
    heads, either = [], []
    for x, below in zip(lines[asked + 1:], lines[asked + 2:] + [""]):
        head, row = re.fullmatch(r"(?:\d\. )?(.+?):? ?\(Total ([\d.]+)(?: - ([\d.]+))?(?: Units)?\)", x), re.fullmatch(r"([A-Z]+C?\d+[A-Z]*) - .+?(?: ([\d.]+))?", x)
        if head:
            heads.append((head.group(1), ends(*head.groups()[1:]), []))
        elif row:
            this = (row.group(1), float(below if re.fullmatch(r"[\d.]+", below) else row.group(2)), None)
            if row.group(1) in either[1:]:
                heads[-1][2][-1].append(this)
            else:
                heads[-1][2].append([this])
        elif x.startswith("Choose One from "):
            either = [c.replace(" ", "") for c in re.findall(r"[A-Z]+ \d+", x)]
    out["total"], over = heads[0][1], ""
    for name, figure, rows in heads[1:] or [("Complete all of the following",) + heads[0][1:]]:
        if rows:
            one, full = name.startswith("Select one"), sum(r[0][1] for r in rows) == figure[0] == figure[1]
            out["lists"].append(dict(a_list(name if over in ("", name) else "%s: %s" % (over, name), "choose_courses" if one else "all" if full else "choose_units", 1 if one else None if full else figure[0], figure), courses=rows))
        else:
            over = name
    return out


def table(lines):
    """Cerritos and Long Beach City print one form, a table: a code, a title and units, with tabs between them. 'or' puts a course in the place of the one above it,
    and two numbers in one row are two courses of one choice. A course to pick has its title, with its units in brackets, on the next line."""
    told, top = lines.index("Program Student Learning Outcomes"), lines.index("Course List") + 2
    out = dict(NO_DEGREE, heading=lines[0], total=None, lists=[], outcomes=lines[told + 1:next(i for i in range(told, top) if lines[i] in ("Program Requirements", "[Tab: Program Requirements]"))])
    for x, below in zip(lines[top:], lines[top + 1:] + [""]):
        row = re.fullmatch(r"(or )?([A-Z]+ )(C?\d+[A-Z]*)(?:/(C?\d+[A-Z]*))?\t[^\t]+(?:\t([\d.-]+))?", x)
        ask = re.fullmatch(r"((?:Select|IN ADDITION, complete \w+) \(?(\d+)\)? units from the following):(?:\t.+)?", x)
        if row:
            these = [course(row.group(2) + n, row.group(5)) for n in row.groups()[2:4] if n]
            if row.group(1):
                out["lists"][-1]["courses"][-1] += these
            else:
                out["lists"][-1]["courses"].append(these)
        elif re.fullmatch(r"[A-Z]+ \d+[A-Z]*", x):
            out["lists"][-1]["courses"].append([course(x, re.search(r"\(([\d.]+)\)$", below).group(1))])
        elif ask:
            out["lists"].append(a_list(ask.group(1), "choose_units", float(ask.group(2)), ends(ask.group(2))))
        elif x.startswith("Subtotal Units\t"):
            out["lists"][-1]["figure"] = ends(x.split("\t")[1])
        elif x.startswith("Total Units\t"):
            out["total"] = ends(x.split("\t")[1])
        elif not re.fullmatch(r".+ \([\d.]+\)", x):         # not a title of a course to pick
            out["lists"].append(a_list(x))
    return out


def evergreen_valley(lines):
    """One core with two options, each a list, then a list to pick a course from, whose courses print no units."""
    out, core = dict(NO_DEGREE, heading=lines[0], total=None, outcomes=[], lists=[]), None
    for x in lines[1:]:
        option, pick, row = re.fullmatch(r"(Option \d):", x), re.fullmatch(r"(List A): \w+ one course from the following:\t(.+)", x), re.fullmatch(r"([A-Z]+ \d+[A-Z]?)(?:\t.+\t(\d))?", x)
        if ": Select Option 1 or Option 2" in x:
            core = x.split(":")[0]
        elif option:
            out["lists"].append(a_list(option.group(1), group=core))
        elif pick:
            out["lists"].append(a_list(pick.group(1), "choose_courses", 1, ends(pick.group(2))))
        elif row:
            out["lists"][-1]["courses"].append([course(*row.groups())])
        elif x.startswith("Total Units\t"):
            out["degree"] = ends(x.split("\t")[1])
    return out


def gavilan(lines):
    """An entry of the catalog: a list is a name with its units under it, and a course a code, a title and its units, a line each. 'or' stands between the two
    courses of a choice."""
    told, asked, major = (next(i for i, x in enumerate(lines) if re.search(words, x)) for words in (r"^Learning Outcome\(s\):$", r"PROGRAM REQUIREMENTS$", r"^Units Required for the Major: "))
    general = next(i for i, x in enumerate(lines) if x.startswith("General Education Requirements: "))
    out = {"heading": lines[0], "total": ends(lines[major].split(": ")[1]), "outcomes": lines[told + 1:asked], "lists": [], "electives": None,
           "general education": ends(lines[general + 1][7:].replace(" ", "")), "degree": ends(re.search(r"Total Units for the Degree: (\d+) Units", " ".join(lines)).group(1))}
    for i, x in enumerate(lines[asked + 1:major], asked + 1):
        n = re.search(r"Choose (one|two)\b", x)
        if lines[i + 1].startswith("Units: "):
            out["lists"].append(a_list(x.rstrip(": "), "choose_courses" if n else "all", COUNT[n.group(1)] if n else None, ends(lines[i + 1][7:])))
        elif re.fullmatch(r"[A-Z]{3,4} \d+[A-Z]?", x):
            this = course(x, lines[i + 2])
            if lines[i - 1] == "or":
                out["lists"][-1]["courses"][-1].append(this)
            else:
                out["lists"][-1]["courses"].append([this])
    return out


def merced(lines):
    """A name prints its credits twice, the least and the most, and so does a course. A list with more courses than its credits is one to choose from.
    The page prints no outcome: the ones the record keeps come after it, from the college's own curriculum record."""
    named = [m.groups() for m in (re.fullmatch(r"(.+) \(Total Credits ([\d.]+) - ([\d.]+)\)", x) for x in lines) if m]
    code = re.compile(r"([A-Z]+-?\d+[A-Z]?) .+")
    heads, rows = [x for x in named if not code.fullmatch(x[0])], [[course(code.fullmatch(x[0]).group(1), x[1])] for x in named if code.fullmatch(x[0])]
    figure = ends(*heads[-1][1:])
    part = sum(r[0][1] for r in rows) != figure[0]
    this = a_list(heads[1][0] if heads[1:] else "The following number of Credits", "choose_units" if part else "all", figure[0] if part else None, figure)
    return dict(NO_DEGREE, heading=heads[0][0], total=ends(*heads[0][1:]), outcomes=lines[lines.index("Learning Outcomes") + 1:], lists=[dict(this, courses=rows)])


def mt_san_antonio(lines):
    """One table. A line that asks for one course opens a choice, whose courses print no units; the rows after it, with units, are the table's again."""
    out = dict(NO_DEGREE, heading=lines[0], total=None, outcomes=[], lists=[a_list("Course List")])
    for x in lines[lines.index("Course List") + 2:]:
        row, pick, ask = re.fullmatch(r"([A-Z]+ \d+[A-Z]?)\t[^\t]+\t(\d)", x), re.fullmatch(r"(?:or )?([A-Z]+ \d+)", x), re.fullmatch(r"(Choose one of the following):\t(.+)", x)
        if row:
            out["lists"][0]["courses"].append([course(*row.groups())])
        elif pick:
            out["lists"][1]["courses"].append([course(pick.group(1))])
        elif ask:
            out["lists"].append(a_list(ask.group(1), "choose_courses", 1, ends(ask.group(2))))
        elif x.startswith("Total Units\t"):
            out["total"] = ends(x.split("\t")[1])
    return out


def san_diego(lines):
    """City, Mesa and Miramar print one form: a list is a name with its units under it, and a course a code, a title and its units. OR puts a course in the place
    of the one above it. Among options each course stands alone, and AND makes two courses one option, which a record holds beside the option after it."""
    told = next(i for i, x in enumerate(lines) if x.startswith("Learning Outcome(s): "))
    out = dict(NO_DEGREE, heading=lines[0], total=None, lists=[], outcomes=[lines[told].split(" will be able to: ")[1]] + lines[told + 1:])
    for i, x in enumerate(lines[:told]):
        if lines[i + 1].startswith("Semester Units: "):
            figure, n = ends(lines[i + 1][16:].replace(" ", "")), re.search(r"Select (one|two)\b", x)
            part = figure[0] != figure[1]
            out["lists"].append(a_list(x.rstrip(":"), "choose_courses" if n else "choose_units" if part else "all", COUNT[n.group(1)] if n else figure[0] if part else None, figure))
        elif re.fullmatch(r"[A-Z]{4} \d{3}[A-Z]?", x):
            rows, this = out["lists"][-1]["courses"], course(x, lines[i + 2])
            if lines[i - 1] == "AND" or lines[i - 1] == "OR" and "options" not in out["lists"][-1]["name"]:
                rows[-1].append(this)
            else:
                rows.append([this])
        elif x.startswith("Total Units: "):
            out["total"] = ends(x[13:])
    for b in out["lists"]:
        if "options" in b["name"]:
            both = [r for r in b["courses"] if len(r) == 2]
            b["courses"] = [r for r in b["courses"] if len(r) == 1]
            b["courses"][0] += [c + (" + ".join(e[0] for e in r), None) for r in both for c in r]
    return out


def course(code, units=None):
    low, high = ends(units) if units else (None, None)
    return code, low, high if high != low else None


def again(reader, change):
    """An earlier round's reader, over lines that print one thing in another way."""
    return lambda lines: reader([change(i, x) for i, x in enumerate(lines)])


READERS = {
    "los_angeles_trade_technical": trade_technical, "bakersfield": elumen, "diablo_valley": elumen, "college_of_marin": elumen, "evergreen_valley": evergreen_valley, "merced": merced, "mt_san_antonio": mt_san_antonio,
    "san_diego_city": san_diego, "san_diego_mesa": san_diego, "san_diego_miramar": san_diego, "cerritos": table, "long_beach_city": table, "irvine_valley": ROUND_Q.irvine_valley, "gavilan": gavilan,
    "fullerton": again(THIRD.nocccd, lambda i, x: x if i else "h1: " + x), "skyline": again(THIRD.skyline, lambda i, x: x.replace(" Units):", " units):"))}


def main():
    man, pages, rnd = read(MANIFEST), read(FIXTURE), read(B.WRONG_PAGE_ROUND_4)
    entry = {r["control_number"]: (slug, col, r) for slug, col in man["colleges"].items() for r in col["records"]}
    left = {r["control_number"]: (slug, r) for slug, col in man["colleges"].items() for r in col["left"]}
    ours = {cn: read(RA.record_path(slug, cn)) for cn, (slug, _, _) in entry.items()}
    stay = {cn: read(RA.record_path(slug, cn)) for cn, (slug, _) in left.items()}
    by = collections.defaultdict(list)
    for cn, r in [(cn, r) for cn, (_, _, r) in entry.items()] + [(cn, r) for cn, (_, r) in left.items()]:
        by[r["verdict"]].append(cn)

    # 1. one verdict for each program
    asked = {(slug, x.split(":")[0]): x.split(":")[1] for part in (OLDER, OTHERS) for slug, row in part.items() for x in row.split()}
    every = [(slug, r["control_number"]) for slug, col in man["colleges"].items() for r in col["records"] + col["left"]]
    n = [sum(len(row.split()) for row in part.values()) for part in (OLDER, OTHERS)]
    check(n == [72, 53] and len(asked) == 125 and len({slug for slug, _ in asked}) == 61, "the check named 125 programs at 61 colleges, 72 of them older transfer degrees")
    check(sorted(every) == sorted((set(asked) - SETTLED) | set(BESIDE)), "each has one verdict, none has two and no other program has one: %r" % sorted(set(every) ^ ((set(asked) - SETTLED) | set(BESIDE)))[:5])
    earlier = {(r["slug"], r["cn"]): r for path in B.MISSING_RECORDS_ROUNDS + (B.WRONG_PAGE_ROUND, B.WRONG_PAGE_ROUND_2, B.WRONG_PAGE_ROUND_3) for r in read(path)["programs"]}
    check(all(k in asked and earlier[k]["verdict"] == "NOT LISTED" and not codes(read(RA.record_path(*k))) for k in SETTLED) and not set(every) & set(earlier),
          "three were answered by an earlier round, hold no course and keep that answer, and no earlier round names another")
    check({k: len(v) for k, v in by.items()} == man["by_verdict"] == VERDICTS and man["programs"] == 123 == sum(VERDICTS.values()) and man["filed"] == len(entry),
          "the verdicts add up to 123 programs at %d colleges: %r" % (len(man["colleges"]), man["by_verdict"]))
    check(all(r["why"].endswith(".") and len(r["why"]) > 60 and r["was"] in man["was"] for r in [r for _, _, r in entry.values()] + [r for _, r in left.values()])
          and all(r["pages"] for _, _, r in entry.values()), "each verdict has its reason, and each new record the pages it was read from")
    other = {cn: near for (_, cn), near in {**asked, **BESIDE}.items() if near}
    same = {cn for (slug, cn) in every if cn in other and codes(read(RA.record_path(slug, cn))) == codes(read(RA.record_path(slug, other[cn]))) != set()}
    was = {cn for cn, (slug, _, r) in entry.items() if r["was"] == "another_program"}
    check(same <= set(left) and set(CLOSED) <= same and len(was) + len(left) >= 118, "no new record holds the courses of the program it was mistaken for: %r" % sorted(same - set(left)))

    # 2. the filed records
    printed, mended = pages["programs"], by["filed"]
    key = lambda x: (x["url"], x["sha256"], x["run"])
    check(set(printed) == set(mended) and all(p["slug"] == entry[cn][0] and p["pages"][0]["url"] == ours[cn]["source_url"] == entry[cn][2]["source_url"]
                                              and {key(x) for x in p["pages"]} <= {key(x) for x in entry[cn][2]["pages"]} for cn, p in printed.items()),
          "each of the %d has its printed lines on file, from the pages its verdict names, and its link is the first of them" % len(mended))
    for cn, p in printed.items():                            # the outcomes Merced's records keep print in the college's curriculum record, not on the page
        if p.get("kept"):
            with open(p["kept"]["file"], encoding="utf-8") as fh:
                source = fh.read()
            check(entry[cn][2]["kept"]["file"] == p["kept"]["file"] and all(json.dumps(x, ensure_ascii=False)[1:-1] in source for x in p["kept"]["lines"][1:]) and "plo_handover" in ours[cn],
                  "%s: the outcomes it keeps stand in %s" % (cn, p["kept"]["file"]))
            p["lines"] = p["lines"] + p["kept"]["lines"]
    wrong = {cn: differs(ours[cn], p, READERS[p["slug"]])[:3] for cn, p in printed.items()}
    held = collections.Counter()
    for cn in mended:
        rec = ours[cn]["record"]
        held.update(courses=sum(1 + len(c["alternatives"]) for b in rec["blocks"] for c in b["courses"]), outcomes=len(rec["program"]["outcomes"]), careers=len(rec["program"]["careers"]))
    check(not any(wrong.values()) and {k: held[k] for k in PRINTED} == PRINTED and {p["slug"] for p in printed.values()} == set(READERS),
          "the page and the record read the same, list by list (%r): %r" % (dict(held), {k: v for k, v in wrong.items() if v}))
    for what, change in SPOILS.items():
        kept, tries = [], 0
        for cn in mended:
            bad = copy.deepcopy(ours[cn])
            try:
                change(bad["record"])
            except IndexError:                               # nothing of the kind in this record
                continue
            if bad["record"] != ours[cn]["record"]:
                tries += 1
                kept += [] if differs(bad, printed[cn], READERS[printed[cn]["slug"]]) else [cn]
        check(tries and not kept, "red on %s, in each of the %d records it can be tried on: %r" % (what, tries, kept))
    again, heading, unsaid, short = [], [], {}, {}
    for cn in mended:
        f, rec, lines = ours[cn], ours[cn]["record"], printed[cn]["lines"]
        got = S.score(rec, LIVE.closed_list(f["college"], cn), "\n".join(lines), f["award"], R.prefix_aliases(f["college"], year="2026-2027"), R.packed_codes(f["college"]))
        again += [] if json.loads(json.dumps(got)) == f["score"] and got["arithmetic"]["status"] == ARITHMETIC.get(cn, "equal") and not got["coverage"]["unexplained"] else [cn]
        if got["coverage"]["placed"] != got["coverage"]["listed"]:
            short[cn] = (got["coverage"]["placed"], got["coverage"]["listed"])
        named = re.sub(r" \((?:CERT|CN)\)$", " (Certificate)", rec["program"]["section_heading"])      # the marks of Cerritos and Merced
        heading += [] if is_the_one(named, TITLED.get(cn, f["title"]), f["award"]) else [cn]
        lost = [q for x in rec["notes"] for q in QUOTE.findall(x) if words(q) not in words(" ".join(lines).replace("\t", " "))]
        if lost:
            unsaid[cn] = lost
    hours = {cn for cn in mended if ours[cn]["record"]["program"]["measure"] == "hours"}
    check(hours == HOURS == {cn for cn, p in printed.items() if any(x.startswith("Credits listed are in hours") for x in p["lines"])}, "the figures of %r are hours, as its page says, and no other's are" % sorted(hours))
    check(not again, "the scorer, run again on the printed lines and the state's list, gives each record the score it was filed with, its units adding up: %r" % again)
    check(short == SHORT, "the others print every course the state lists; these do not: %r" % short)
    check(not heading, "each one's heading is the program's own title and award: %r" % heading)
    check(not unsaid, "every phrase a note quotes prints: %r" % unsaid)
    flags = {cn: (entry[cn][2]["confidence"], sorted(entry[cn][2]["flags"])) for cn in mended}
    check(flags == FLAGS and all(ours[cn]["hand_filed"]["confidence"] == flags[cn][0] and bool(ours[cn]["score"]["invented"]["count"]) == ("course_added" in flags[cn][1]) for cn in mended),
          "each has the confidence and the flags its page earns: %r" % {k: v for k, v in flags.items() if v != FLAGS.get(k)})
    leads = {(r["college"], r["control_number"]): r for r in read(O.LEADS)["rechecks"]}
    bare_ones = {cn for cn in mended if not ours[cn]["record"]["program"]["outcomes"]}
    check(bare_ones == NO_OUTCOMES and all((leads[ours[cn]["college"], cn]["reason"], leads[ours[cn]["college"], cn]["why"]) == O.READ_IN_PART for cn in bare_ones),
          "the two that hold no outcome say that theirs were not read, and are on the list of records to look at again with that reason: %r" % sorted(bare_ones))
    says = {cn: re.findall(r"(?:all|(\d+) of the) (\d+) courses the state lists|(both) courses the state lists|(state lists for the college)", entry[cn][2]["why"]) for cn in mended}
    counted = {cn: (ours[cn]["score"]["coverage"]["placed"], ours[cn]["score"]["coverage"]["listed"]) for cn in mended}
    amiss = {cn: (x, counted[cn]) for cn, x in says.items() if len(x) != 1 or ((2, 2) if x[0][2] else (0, 0) if x[0][3] else (int(x[0][0] or x[0][1]), int(x[0][1]))) != counted[cn]}
    check(not amiss, "each reason says how many of the state's courses the page prints, and the scorer counts the same: %r" % amiss)

    # 3. the emptied records
    rows, absent = {r["cn"]: r for r in rnd["programs"]}, by["not_in_catalog"]
    check(set(rows) == set(absent) == set(pages["absent"]) and len(rnd["programs"]) == len(rows) and all(r["slug"] == entry[cn][0] == pages["absent"][cn]["slug"] for cn, r in rows.items()),
          "the round answers for each of the %d, and each has its printed names on file" % len(rows))
    check(all(ours[cn]["record"]["blocks"] == [] and RA.held(ours[cn]) == {"courses": 0, "outcomes": [], "careers": []} and ours[cn]["record"]["program"]["section_heading"] is None
              and "plo_handover" not in ours[cn] for cn in absent), "an emptied record holds no list, no outcome, no career and no heading")
    first, titles = {cn: ours[cn]["record"]["notes"][0] for cn in absent}, {cn: [p["title"] for p in r.get("printed_under") or []] for cn, r in rows.items()}
    older = {x.split(":")[0] for row in OLDER.values() for x in row.split()} | {"39394"}
    check(all(first[cn] == (NONE if r["answer"] == "c" else SAID.get(cn) or "The 2026-27 catalog prints %s in its place." % titles[cn][0].strip()) and ours[cn]["record"]["notes"][1:] == [r["evidence"].replace(SECOND.GAP, "")]
              for cn, r in rows.items()) and all(rows[cn]["answer"] == "b" and [p["cn"] for p in rows[cn]["printed_under"]] == [other[cn]] for cn in older & set(rows)),
          "its first note says in one sentence what the catalog prints in its place, or that it prints no such program, and the second is the round's evidence")
    bars, loud = collections.Counter(), {}
    for cn in absent:
        got = B.with_reader(B.assess(ours[cn], None, college=entry[cn][0]), ours[cn])
        seen = [x["code"] for x in got["flags"]]
        bars[(seen[0] if len(seen) == 1 else None, got["confidence_bar"]["value"])] += 1
        if got["refused"] or ours[cn]["hand_filed"]["confidence"] != got["confidence_bar"]["value"] or ours[cn]["hand_filed"]["public"]:
            loud[cn] = (got["refused"], got["confidence_bar"]["value"])
    check(not loud and dict(bars) == {("coci_only_not_in_catalog", 20): len(absent)}, "each shows its round's one flag and bar, and nothing else: %r %r" % (dict(bars), loud))
    gaps, count = G.college_named_gaps(), collections.Counter
    check(all((r.get("counted_by") or {}).get("reason") == gaps.get((r["college"], cn)) and (SECOND.GAP in r["evidence"]) == bool(r.get("counted_by")) == (r["recommendation"] is None) for cn, r in rows.items()),
          "a program its college's own gap file counts carries that file's name and no letter")
    check(rnd["totals"]["programs"] == len(rows) and all(rnd["totals"][k] == dict(count(f(r) for r in rows.values())) for k, f in (
              ("answers", lambda r: r["answer"]), ("verdicts", lambda r: r["verdict"]), ("letters", lambda r: r["recommendation"] or "none")))
          and {c["slug"]: c["programs"] for c in rnd["colleges"].values()} == dict(count(r["slug"] for r in rows.values())), "the round's totals are its rows' own")
    check(all(os.path.exists(os.path.join(ROOT, p)) for r in rnd["reads"] for p in r["plan"]) and all(r["plan"] or "pull request #" in r["how"] for r in rnd["reads"])
          and {(r["college"], r["run"]) for r in rnd["reads"]} == {(r["college"], run) for r in rows.values() for run in re.findall(r"\d+", r["run"])},
          "every run a row rests on has its read plan, or the pull request that holds it")
    names = {cn: [letters(x) for x in pages["absent"][cn]["names"]] for cn in rows}
    known = {**HEADINGS, **SHORT_FORM, **TWO_NUMBERS, **NAMED_ONLY}
    found = {cn: [x for x in names[cn] if is_the_one(x, r["title"], r["award"])] for cn, r in rows.items()}
    check(all(names.values()) and {cn: x for cn, x in found.items() if x} == {cn: [x] for cn, x in known.items() if cn in rows},
          "no name a college prints is the program's title and award, but for the headings and the short forms: %r" % {cn: x for cn, x in found.items() if x != ([known[cn]] if cn in known else [])})
    check(all("shorter name, '%s'" % x in rows[cn]["evidence"] for cn, x in SHORT_FORM.items()) and "The state has two numbers for it" in rows["42492"]["evidence"] and "No page prints its requirements" in rows["43139"]["evidence"],
          "the evidence says what each short form, each second number and the name with no page are")
    deaf = [cn for cn, r in rows.items() if not is_the_one(as_printed(r["title"], r["award"]), r["title"], r["award"]) or not re.search(pages["absent"][cn]["subject"], r["title"], re.I)
            or not all(re.search(pages["absent"][cn]["subject"], x, re.I) for x in names[cn])]
    check(not deaf, "a page that printed the program would go red, and its name would be among the ones kept, for each of the %d: %r" % (len(rows), deaf))
    bare_twos = {cn: [x for x in names[cn] if "2.0" in x or "integrated" in x.lower()] for cn in older & set(rows)}
    check(all(bare_twos.values()), "the newer version of each older degree stands on that page: %r" % sorted(cn for cn, x in bare_twos.items() if not x))
    unsaid = {}
    for cn, r in rows.items():
        text = words(" ".join(pages["absent"][cn].get("lines") or []))
        lost = [q for q in QUOTE.findall(r["evidence"]) if words(q) not in text and q != " ".join(r["title"].split()) and not any(words(q) in words(x) for x in names[cn])]
        if lost or len(r["evidence"]) < 60:
            unsaid[cn] = lost
    check(not unsaid, "every phrase the evidence quotes prints on the pages it names: %r" % unsaid)
    transfer = {cn: {SECOND.core(x.replace("Program Tile\t", "")) for x in names[cn] if SECOND.kind(x) == "transfer" and x not in NOT_A_NAME} for cn, r in rows.items() if re.search(r"\bone degree for transfer\b", r["evidence"])}
    amiss = {cn: sorted(x) for cn, x in transfer.items() if len(x) != 1 + (cn in SHORT_FORM)}
    check(len(transfer) > 40 and not amiss, "where the evidence says one degree for transfer, %d times, one stands among the names: %r" % (len(transfer), amiss))
    state, status = THIRD.state_file(set(rows))
    figures, away = {}, {}
    for cn, r in rows.items():
        away.update({(cn, x): os.path.exists(RA.record_path(r["slug"], x)) for x in re.findall(r"(?<![A-Z\d])\d{5}\b", r["evidence"])})
        b, now, said = len(state[cn]), {c["ccn"]: c["code"] for c in LIVE.closed_list(r["college"], cn)}, set()
        for near in [p["cn"] for p in r.get("printed_under") or [r["nearest"]]]:
            have = codes(read(RA.record_path(r["slug"], near)))
            a = sum(1 for ccn, (code, _) in state[cn].items() if {SECOND.bare(code), SECOND.bare(now.get(ccn) or code)} & have)
            said.add("all %d courses" % b if a == b else "none of the %d courses" % b if not a else "%d of the %d courses" % (a, b))
        if b and not any(x in r["evidence"] for x in said) or b == 0 and "The state lists no course for this one." not in r["evidence"] or (
                r["state_courses"] != {"listed": b or None, "active": sum(st == "Active" for _, st in state[cn].values()) if b else None}) or (TEACH_OUT in r["evidence"]) != (status[cn] == {"Active - Teachout Only"}):
            figures[cn] = (said, r["state_courses"])
    check(not figures, "the courses another program shares, the state's own count and its teach-out mark are counted from that record and the state's file: %r" % figures)
    check(all(away.values()), "every control number the evidence names is a program of that college with a record: %r" % [k for k, v in away.items() if not v])
    gone = {cn: RA.lost(r["before"], ours[cn], r.get("another_programs") or []) for cn, (_, _, r) in entry.items()}
    aside = {cn: set(r["another_programs"]) for cn, (_, _, r) in entry.items() if r.get("another_programs")}
    holds = lambda f: set(f["record"]["program"].get("outcomes") or []) | set(f["record"]["program"].get("careers") or [])
    apart = {cn: sorted(x - holds(read(RA.record_path(entry[cn][0], other[cn]))))[:2] for cn, x in aside.items() if cn in other and x - holds(read(RA.record_path(entry[cn][0], other[cn])))}
    check(not any(gone.values()) and set(apart) == APART, "no outcome or career of an earlier record is lost: %d records name the ones that are another program's, and that program's record holds them: %r %r"
          % (len(aside), {k: v for k, v in gone.items() if v}, {k: v for k, v in apart.items() if k not in APART}))

    # 4. the ones that stay
    check(set(by["right"]) == RIGHT and {cn: left[cn][0] for cn in by["closed"]} == CLOSED, "%d hold their own page, and %d stand at colleges whose catalog is closed to the page reader" % (len(RIGHT), len(CLOSED)))
    unsaid = {}
    for cn, (slug, r) in left.items():
        text = words(" ".join((pages["left"].get(cn) or {}).get("lines") or [])) + words(json.dumps(stay[cn], ensure_ascii=False))
        lost = [q for q in QUOTE.findall(r["why"]) if words(q) not in text]
        if lost:
            unsaid[cn] = lost
    check(not unsaid and set(pages["left"]) == RIGHT, "the words that say why a record is right print, on its page or in the record: %r" % unsaid)
    check(all(RA.replaced(slug, cn, MANIFEST) is None and BATCH not in json.dumps(stay[cn]) for cn, (slug, _) in left.items()), "none of them is replaced")
    answers = {cn: RA.CLOSED_ANSWER.search(left[cn][1]["why"]).groups() for cn in CLOSED}
    check(answers == {"31449": ("2026-11-21", "44885033145", "those required for the Business Administration 2.0 AS-T"), "08156": ("2026-12-25", "51738160116", "robots.txt answered a challenge"),
                      "20622": ("2026-12-25", "51738160116", "robots.txt answered a challenge")}, "a closed one quotes what the catalog answered, on what day and to which run: %r" % answers)
    listed = B_LOCKED.blocked_entry("https://catalog.swccd.edu/")
    rule = [e for e in B_LOCKED._entries() if e["college"] == "Santa Monica College" and "no automated reads of Santa Monica" in e["unblock_when"]]
    plans = [p for p in os.listdir(os.path.join("kb", "college_reads")) if re.search(r"_namesake(?:_2)?_s881\.json$", p)]
    check(listed and listed["reason"] == "challenge" and rule and len(plans) == PLANS and not any(x in json.dumps(read(os.path.join("kb", "college_reads", p))) for p in plans for x in ("smc.edu", "swccd.edu")),
          "one host is on the list of those that answered with a bot check, the other has a standing rule, and no plan of this batch asks for a page of either")
    # the refusal
    good = "It holds the course list of another program. The page reader asked 2026-12-31, run 52864650359: \"403 Forbidden\"."
    bad = {"no answer": "The page reader asked 2026-12-31, run 52864650359: 403 Forbidden.", "an answer with nothing in it": "The page reader asked 2026-12-31, run 52864650359: \" \".",
           "no day": "The page reader asked in run 52864650359: \"403 Forbidden\".", "no run": "The page reader asked 2026-12-31: \"403 Forbidden\".",
           "half a run number": "The page reader asked 2026-12-31, run 5286465: \"403 Forbidden\".", "words alone": "The catalog's host is closed to the page reader."}
    refused = {k: tried(BATCH, why) for k, why in bad.items()}
    check(tried(BATCH, good) is None and all(x and "quotes no answer of the catalog" in x for x in refused.values()), "apply files a closed verdict that quotes the answer, its day and its run, and refuses one with %s: %r"
          % (", ".join(bad), sorted(k for k, x in refused.items() if not x)))
    check(tried(BATCH, bad["words alone"], "right") is None, "a verdict of another kind is not held to it")
    earlier_batches = tuple(RA.BATCHES)[:tuple(RA.BATCHES).index(BATCH)]
    check(RA.CLOSED_IN_WORDS == earlier_batches and len(earlier_batches) == 7, "the batches that may say closed in their own words are the seven filed before this one, and no later one: %r" % (RA.CLOSED_IN_WORDS,))
    RA.BATCHES["a_later_batch"] = RA.BATCHES[BATCH]
    try:
        check("quotes no answer" in (tried("a_later_batch", bad["words alone"]) or ""), "a batch after this one is held to it without a line of its own")
    finally:
        del RA.BATCHES["a_later_batch"]
    old = {batch: [r["why"] for col in read(THIRD.manifest(batch))["colleges"].values() for r in col["left"] if r["verdict"] == "closed"] for batch in earlier_batches if os.path.exists(THIRD.manifest(batch))}
    kept = {batch: [tried(batch, why) for why in whys] for batch, whys in old.items()}
    check(sum(map(len, old.values())) == OLD_CLOSED and not any(x for v in kept.values() for x in v) and all(RA.check(THIRD.manifest(batch)) == [] for batch in old),
          "the %d closed verdicts of the batches before it are filed as they were, and their %d manifests stand: %r" % (sum(map(len, old.values())), len(old), {k: v[:1] for k, v in kept.items() if any(v)}))

    # 5. the re-read
    check(RA.check(MANIFEST) == [], "each record is the one the manifest names, and no other of its college carries its run: %r" % RA.check(MANIFEST)[:3])
    runs = {slug: col for slug, col in man["colleges"].items() if col["records"]}
    check(all(re.fullmatch(r"\d{11}", col["extracted_run"]) and col["reread"] == RA.REREAD % (col["college"], col["extracted_run"]) and "load" not in col
              and all(int(r["before"]["extracted_run"]) < int(col["extracted_run"]) for r in col["records"]) for col in runs.values())
          and all((col["extracted_run"], col["reread"]) == (None, None) for slug, col in man["colleges"].items() if slug not in runs),
          "%d colleges have one line each, under a run newer than the ones it replaces" % len(runs))
    check(not SECOND.never_live(man, READ_AT), "each program stands in the live table already, so none needs a load: %r" % sorted(SECOND.never_live(man, READ_AT)))
    os.environ.pop("SUPABASE_SERVICE_KEY", None)
    amiss = {}
    for slug, col in runs.items():
        got = THIRD.posted(lambda post: C.reread(col["college"], "999997", post=post, extracted_run=col["extracted_run"]), C.reread_receipt_path(col["college"], "999997"))
        if got != {r["control_number"]: r["confidence"] for r in col["records"]}:
            amiss[slug] = got
    check(not amiss, "each line posts its new records and nothing else, each with its confidence: %r" % amiss)
    seen, wrong = seen_by_rounds(entry, ours, BATCH)
    check(seen and not wrong, "the outcomes rounds see the %d programs they counted as they found them: %r" % (len(seen), wrong))
    check(not {r["control_number"] for r in O.by_hand()} & set(absent), "an emptied record is not put on the list of records to look at again for outcomes")

    # 6. the undo
    here = {}
    for cn, (slug, _, r) in entry.items():
        got = subprocess.run(["git", "-C", ROOT, "cat-file", "blob", r["before"]["blob"]], capture_output=True)
        if got.returncode == 0:
            here[cn] = hashlib.sha256(got.stdout).hexdigest() == r["before"]["sha256"] and str(json.loads(got.stdout)["extracted_run"]) == r["before"]["extracted_run"]
    check(all(here.values()) and all(r["before"]["path"] == r["path"] for _, _, r in entry.values()), "the manifest names the file each of the %d replaced (%d of them are in this clone's history)" % (len(entry), len(here)))
    with tempfile.TemporaryDirectory() as tmp:
        git = lambda *a, **k: subprocess.run(["git", "-C", tmp, "-c", "user.name=t", "-c", "user.email=t@example.invalid", *a], capture_output=True, check=True, **k).stdout
        src, dest = os.path.join(tmp, "staged"), os.path.join(tmp, "kb", "program_requirements_college")
        before, verdicts = {}, []
        for cn in UNDONE:                                    # one filed, and one emptied that held another program's outcomes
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
                before[cn] = fh.read()
            verdicts.append({"slug": slug, "college": f["college"], "control_number": cn, "title": f["title"], "award": f["award"], "was": r["was"], "verdict": r["verdict"], "why": r["why"]})
        with open(os.path.join(src, "verdicts.json"), "w", encoding="utf-8") as fh:
            json.dump(verdicts, fh)
        git("init", "-q"), git("add", "kb"), git("commit", "-qm", "as they stood")
        after, back = {}, {}
        for col in RA.apply(src, dest, log=lambda *_: None, batch=BATCH)["colleges"].values():
            for r in col["records"]:
                path = os.path.join(tmp, r["path"])
                with open(path, "rb") as fh:
                    after[r["control_number"]] = fh.read()
                with open(path, "wb") as fh:                 # the manifest's own line: git cat-file blob <before.blob> > <path>
                    fh.write(git("cat-file", "blob", r["before"]["blob"]))
                with open(path, "rb") as fh:
                    back[r["control_number"]] = fh.read()
        check("git cat-file blob <before.blob> > <path>" in man["undo"] and set(after) == set(before) and all(after[cn] != before[cn] for cn in before) and back == before, "the undo puts each earlier file back, byte for byte")
    whole = json.dumps([pages, rnd, man, list(ours.values())], ensure_ascii=False)
    found = re.findall(r"[\w.+-]+@[\w-]+\.\w+|\(?\b\d{3}\)?[-./ ]\s?\d{3}[-. ]\d{4}\b", whole)
    check(not found, "no file of the batch holds an email address or a phone number: %d" % len(found))
    print("\n%d checks, %d failed" % (N[0], len(FAILS)))
    return 1 if FAILS else 0


if __name__ == "__main__":
    sys.exit(main())
