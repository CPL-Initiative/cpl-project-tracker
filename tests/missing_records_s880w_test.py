#!/usr/bin/env python3
"""The records of the missing-records round s880w, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261230_missing_21.json holds the programs of Las Positas College, Lemoore
College, Los Angeles Valley College, Los Medanos College, Merced College and Porterville College that had no record and
that their 2026-27 catalogs print. Their verdicts stand in
kb/reference/programs/catalog_check_round_s880w_2026-12-30.json (tests/catalog_check_round_s880_test.py guards the round
and the batch). tests/fixtures/missing_records_s880w_pages.json holds the lines each record was read from.

This file holds one reader a college (READERS). WHAT GOES RED HERE:
  1. tests/missing_records_common.py, whose run() reads each record's lines again with them
  2. Las Positas's 39074 and 45735, older records read again (kb/_program_records_read_again.py, batch
     reread_20261230_own_entry): where a record and its own entry disagree, an outcome it left is not the other program's,
     or its re-read line posts anything else

Offline, no network. tests/catalog_check_round_test.py runs this file (tests/every_test_runs_test.py UNRUN).
"""
import contextlib
import hashlib
import io
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "kb"))
import _program_records_read_again as RA  # noqa: E402
import _program_requirements_college as C  # noqa: E402
import _program_requirements_hand_filed as HF  # noqa: E402
from missing_records_common import COUNT, LIVE, NO_DEGREE, R, S, a_list, differs, ends, read, run  # noqa: E402
from missing_records_s880t_test import spoiled, verdict  # noqa: E402

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880w_2026-12-30.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880w_pages.json")
BATCH = HF.MISSING_21
SIZE = {"courses": 1004, "outcomes": 84, "careers": 30}        # what the records hold, all together


def course(code, units=None):
    """A course as a row holds it: its code and its units, none where the page prints none."""
    return (code, float(units) if units else None, None)


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
def las_positas(lines):
    """A program's entry. A list is a name with its units in brackets; a name with no row under it is an area whose parts
    follow. A row is three lines: a code, a title and its units. Two codes with a stroke between them are one course."""
    told, asked = lines.index("Program Learning Outcome(s)") + 1, lines.index("SUBJECT #")
    said = [x.replace("Upon completion of this program, students will be able to:", "").strip() for x in lines[told:asked] if not x.endswith(": Program Requirements")]
    out = {"heading": lines[0], "lists": [], "total": None, "outcomes": [x for x in said if x], **NO_DEGREE}
    general = 0
    for i, x in enumerate(lines[asked:], asked):
        named = re.match(r"^(.+?):? \((\d+(?:-\d+)?) Units?\)$", x)
        area = re.match(r"^Area \d - .+ (\d) units?\)$", x)
        if named:
            asks = re.search(r"Select (One|Two)\b", named.group(1))
            out["lists"].append(a_list(named.group(1), *(("choose_courses", COUNT[asks.group(1).lower()]) if asks else ("all", None)), figure=ends(named.group(2))))
        elif re.match(r"^[A-Z]{2,4} C?\d+[A-Z]*(/[A-Z]{2,4} C?\d+[A-Z]*)?$", x):
            out["lists"][-1]["courses"].append([course(c, lines[i + 2]) for c in x.split("/")])
        elif x == "Total Units for the Major":
            out["total"] = ends(lines[i + 1])
        elif x.startswith("Total"):
            out["degree" if out["total"] else "total"] = ends(x.split(":")[1])
        elif area and not (lines + [""])[i + 1].startswith("Not required for AS degrees."):
            general += int(area.group(1))                      # the college's own pattern, area by area
    out["general education"] = ends(str(general)) if general else None
    out["lists"] = [b for b in out["lists"] if b["courses"]]
    return out


def lemoore(lines):
    """The program's page, whose sections each open at the button Toggle. A list is a name with its total and a sentence that
    says what it asks for; a row is a code, a title and its units. The general education and the electives are sums alone."""
    asked, told = lines.index("Program Requirements"), lines.index("Program Outcomes")
    out = {"heading": lines[0], "lists": [], "total": None, "outcomes": [x.split(": ", 1)[1] for x in lines[told:] if x.startswith("PSLO ")], **NO_DEGREE}
    for x in lines[asked + 1:lines.index("Toggle", asked)]:
        named, row = re.match(r"^(.+) \(Total (\d+)\)$", x), re.match(r"^([A-Z]+\d{3}[A-Z]?) - .+ (\d)$", x)
        one = re.match(r"^Complete the following number of rules: (\d)$", x)
        if named and named.group(1) == lines[0]:
            out["degree"] = ends(named.group(2))
        elif named:
            out["lists"].append(a_list(named.group(1), figure=ends(named.group(2))))
        elif one:
            out["lists"][-1].update(rule="choose_courses", minimum=int(one.group(1)))
        elif row:
            out["lists"][-1]["courses"].append([course(*row.groups())])
        elif x.startswith("Cal-GETC requirements "):
            out["general education"] = ends(x.rsplit(" ", 1)[1])
        elif x.startswith("Transferable elective units "):
            out["electives"] = ends(x.rsplit(" ", 1)[1])
    return out


VALLEY = r"(?:VOC ED|ESL NC|ESLCVCS|NRSCE|E\.S\.L\.|COUNSEL|ENV SCI) \d{3}[A-Z]*"


def los_angeles_valley(lines):
    """An award's section of the catalog: its name in capitals, its award, its outcomes by number and its lists. A list opens at a
    sentence that says COMPLETE THE FOLLOWING, or at 'Course 1:' where one course stands for four. A row is a code, dots, a
    title, dots and its units, or no units in a noncredit award; a title may run on to the next line."""
    award = next(i for i, x in enumerate(lines) if x.startswith(("Certificate of ", "Associate of ")))
    out = {"heading": " ".join(lines[:award]), "lists": [], "total": None, "outcomes": [], **NO_DEGREE}
    whole = " ".join(lines)
    general = re.search(r"approximately (\d+) units of science and general education courses", whole)
    out["general education"] = ends(general.group(1)) if general else None
    asked = next(i for i, x in enumerate(lines) if x.startswith(("COMPLETE THE FOLLOWING", "Course 1: ", "REQUIRED COURSES:")))
    above = lines[asked - 1] if re.match(r"^[A-Z][A-Z0-9 ]+$", lines[asked - 1]) else None
    if "Program Student Learning Outcomes:" in lines:
        told = " ".join(lines[lines.index("Program Student Learning Outcomes:") + 1:asked - bool(above)])
        out["outcomes"] = [x.strip() for x in re.split(r"(?:^| )\d\. ", re.sub(r"(?<=[a-z]-) (?=[a-z])", "", told)) if x]
    if lines[asked] == "REQUIRED COURSES:":
        return pattern(lines, asked, out)
    rows, group = [], None
    for x in lines[asked - bool(above):]:                      # each row on one line
        if rows and re.match(VALLEY, rows[-1]) and re.match(r"^[A-Z][a-z]", x) and not re.match(r"^(Total|Major|Course)\b", x):
            rows[-1] += " " + x
        elif rows and rows[-1].startswith("Course ") and not rows[-1].endswith(":"):
            rows[-1] += " " + x
        else:
            rows.append(x)
    for i, x in enumerate(rows):
        row, sums = re.match(r"^(%s)\*?\{? ?\.+ .+?(?:\.{2,} ?\(?(\d+(?:\.\d+)?)\)?)?$" % VALLEY, x), re.match(r"^Major Units: (\d+) Total Minimum Units: (\d+)$", x)
        either = re.match(r"^(Course \d): Complete the following 1 or 4 required courses \(Either (.+) or (the combination of all 4 of its component courses)\):$", x)
        if either:
            group = either.group(1)
            out["lists"].append(a_list("%s: %s" % (group, either.group(2)), group=group))
            four = a_list("%s: %s" % (group, either.group(3)), group=group)
        elif x == "OR":
            out["lists"].append(four)
        elif row:
            out["lists"][-1]["courses"].append([course(*row.groups())])
        elif x.endswith("MUST COMPLETE THE FOLLOWING COURSE:"):    # asked of some students alone, outside the award's sum
            out["lists"].append(a_list(x[:-1], "recommended"))
        elif x.startswith("COMPLETE THE FOLLOWING"):
            over = rows[i - 1] if i and re.match(r"^[A-Z][A-Z0-9 ]+$", rows[i - 1]) else None
            out["lists"].append(a_list("%s: %s" % (over, x[:-1]) if over else x[:-1]))
            assert int(re.search(r"\d+", x).group()) == len([r for r in rows[i + 1:i + 1 + int(re.search(r"\d+", x).group())] if re.match(VALLEY, r)])
        elif sums:
            out["total"], out["degree"] = ends(sums.group(1)), ends(sums.group(2))
        elif x.startswith("Total: "):
            out["total"] = ends(x[7:])
    return out


def pattern(lines, asked, out):
    """Los Angeles Valley's Cal-GETC certificate: its section asks for the areas of the general education page, which follow. A
    subject holds for the numbers after it, brackets hold a course's other number, and an area with no course has parts."""
    out["total"] = next(ends(x[7:]) for x in lines if x.startswith("Total: "))
    opens = [i for i, x in enumerate(lines) if i > asked and re.match(r"^(AREA \d|\d[ABC]) ", x)] + [len(lines)]
    for i, j in zip(opens, opens[1:]):
        key, name, asks, rest = re.match(r"^(AREA \d|\d[ABC]) (?:[-\u2013] )?(.+?) \(((?:[^()]|\([^()]*\))+)\) ?(.*)$", " ".join(lines[i:j])).groups()
        n, units = re.search(r"\b(one|two|three) courses?\b", asks, re.I), re.search(r"(\d) semester", asks).group(1)
        rest = re.sub(r"This (?:course|requirement) .+?\.(?: |$)", "", re.sub(r"\([^)]*\)", "", rest)).replace("\u2021", "")
        this, subject = a_list("%s: %s" % (key, name), "choose_courses", COUNT[n.group(1).lower()] if n else 1, ends(units)), None
        for piece in filter(None, (p.split() for p in re.split("[,;]", rest))):
            number = [w for w in piece if w[-1].isdigit() or re.match(r"C\d", w)]
            subject = " ".join(piece[:-len(number)]) or subject
            this["courses"].append([course("%s %s" % (subject, "".join(number)))])
        if len(this["courses"]) == 1:
            this.update(rule="all", minimum=None)
        out["lists"] += [this] if this["courses"] else []
    return out


def los_medanos(lines):
    """The Cal-GETC certificate's page: a list is a line that ends with its total, with the units it asks for under it, and a
    row is a code, a title and its units. The noncredit certificate has no page: its two courses' pages name it and both courses."""
    asks = re.search(r'Successfully complete (\S+) and (\S+) \(in the same semester when offered\), and then apply for the Noncredit "([^"]+)\."', " ".join(lines))
    if asks:
        first, second, heading = asks.groups()
        units = {x.split(" Basic ")[0]: lines[i + 1].split(": ")[1] for i, x in enumerate(lines) if x.endswith(" - Noncredit ESL")}
        rows = [[course(c.replace("-", " "), units[c.replace("-", " ")])] for c in (first, second)]
        assert len(units) == 2 and "Certificate of Competency (non-credit)" in " ".join(lines)
        return {"heading": heading, "lists": [dict(a_list("Required courses"), courses=rows)], "total": None, "outcomes": [], **NO_DEGREE}
    told = lines.index("Program Learning Outcomes") + 1
    out = {"heading": lines[0], "lists": [], "total": ends(lines[lines.index("Units:") + 1].replace(" units", "").replace(" ", "")), **NO_DEGREE}
    out["outcomes"] = [x.split(". ", 1)[1] for x in lines[told:lines.index("Toggle", told)]]
    for x in lines[lines.index("Complete all of the following") + 1:]:
        named, row = re.match(r"^(.+) \(Total (\d+)(?: - (\d+))?\)$", x), re.match(r"^([A-Z]+(?:C\d{4}[A-Z]?|\d{3})) - .+ (\d)$", x)
        least = re.match(r"^Complete the following number of credits: (\d+)", x)
        if named:
            out["lists"].append(a_list(named.group(1), "choose_units", figure=ends(named.group(2), named.group(3) or named.group(2))))
        elif least:
            out["lists"][-1]["minimum"] = int(least.group(1))
        elif row:
            out["lists"][-1]["courses"].append([course(*row.groups())])
    out["lists"] = [b for b in out["lists"] if b["courses"]]
    return out


def merced(lines):
    """Three pages of the catalog, one after the other: the certificate's own, which prints each area with its credits and what it asks
    for; the page that tells its outcomes; and the pattern, which prints the courses of each area. There a subject holds
    for the numbers after it, brackets hold a course's former number, and a star marks a course of more than one area."""
    out = {"heading": lines[0], "lists": [], "total": None, "outcomes": [x[3:] for x in lines if re.match(r"^[A-E]\. ", x)], **NO_DEGREE}
    codes = []
    for x in lines[1:]:
        area, picks = re.match(r"^(.+) \(Total Credits (\d+\.\d) - (\d+\.\d)\)$", x), re.match(r"^(Select (\d) .+)\. \(Total Credits ", x)
        if picks:
            out["lists"].append(a_list("%s: %s" % (head[0], picks.group(1)), "choose_courses", int(picks.group(2)), head[1]))
        elif area:
            head = (area.group(1), ends(*area.groups()[1:]))
            out["total"] = out["total"] or head[1]             # the first figure is the certificate's
        elif re.match(r"^\(\d[A-C]?\) .+ units?\)$", x):
            codes.append([])
        elif codes and re.match(r"^[A-Z]{3,4}-", x):
            for piece in re.sub(r"\(formerly [^)]*\)", "", x).split(","):
                subject, _, number = piece.strip(" *").rpartition("-")
                kept = subject or kept
                codes[-1].append([course("%s-%s" % (kept, number.strip()))])
    assert len(codes) == len(out["lists"])
    for this, rows in zip(out["lists"], codes):
        this["courses"] = rows
    return out


def porterville(lines):
    """A program's section of the catalog or of its addendum. The outcomes are one sentence, with semicolons between them and an *and* before the last. A list is
    a name with a colon, or 'List A' with its units and a sentence; a row is a code, a title, dots and its units or hours,
    and its title may run on. AND and OR after a row's units join it to the next: two ways to meet the list."""
    named = next(i for i, x in enumerate(lines) if x.startswith(("Associate in ", "Certificate of ", "The Certificate of ")))
    whole = re.sub(r"(?<=high-) (?=[a-z])", "", re.sub(r"(?<!high)- (?=[a-z])", "", " ".join(lines)))
    told = re.search(r"Program Learning Outcomes: (?:Upon completion of this program,? students will be able to:? )?(.+?) "
                     r"(?:Students must satisfy|Required C|The certificate program requires)", whole)
    out = {"heading": " ".join(lines[:named]), "lists": [], "total": None, "outcomes": [re.sub("^and ", "", x.strip()) for x in told.group(1).split(";")], **NO_DEGREE}
    for k, rx in (("total", r"Total Major Units[ .]+(\d+) units|requires (\d+) units for completion|\((\d+) units total\)"),
                  ("degree", r"(?:Total Units Required for Degree|Total Degree Units)[ .]+(\d+) units"),
                  ("general education", r"General Education \(Cal-GETC\)(?: Units)?[ .]+(\d+) units"),
                  ("electives", r"Elective (?:Units \(as needed\)|\(CSU transferable\) Units)[ .]+(\d+) units")):
        m = re.search(rx, whole)
        out[k] = ends(next(x for x in m.groups() if x)) if m else None
    code, wait, ways = r"[A-Z]{2,4}\d? [CP]\d{2,4}[A-Z]{0,2}", "", []
    for x in lines[next(i for i, x in enumerate(lines) if x.startswith("Required C")):]:
        wait = (wait + " " + x).strip()
        row = re.match(r"^(%s) ?[-\u2013] ?.+?[ .](\d+) (?:units|hours)(AND|OR)?$" % code, wait)
        core = re.match(r"^(Required (?:Core )?Courses)(: \d courses)?:?(?: \((\d+) units\))?:?$", wait)
        a_part = re.match(r"^(List [ABC])(?:: Select (\d) courses?)? ?:? ?\((\d+) [Uu]nits\):?$", wait)
        told = re.match(r"^All students must (?:select (\w+) courses? .+?|take the following course)(?=[:;])", wait)
        if row:
            out["lists"][-1]["courses"].append([course(row.group(1), row.group(2))])
            ways += [row.group(3)] if row.group(3) else []
            if row.group(3) == "OR":
                out["lists"].append(a_list(out["lists"][-1]["name"]))
        elif core:
            out["lists"].append(a_list(core.group(1) + (core.group(2) or ""), figure=ends(core.group(3)) if core.group(3) else None))
        elif a_part:
            n = a_part.group(2)
            out["lists"].append(a_list(a_part.group(1) + (": Select %s course%s" % (n, "s" * (n != "1")) if n else ""), *(("choose_courses", int(n)) if n else ()),
                                       figure=ends(a_part.group(3))))
        elif told:
            this, n = out["lists"][-1], told.group(1)
            this.update(name="%s: %s" % (this["name"], told.group()), **({"rule": "choose_courses", "minimum": COUNT[n]} if n else {}))
        elif x == "Choose 1 course from the following:":
            out["lists"].append(a_list("Required Core Courses: " + x[:-1], "choose_courses", 1))
        elif x == "Complete the following required courses:":
            out["lists"].append(a_list(x[:-1]))
        elif re.match(code, wait) or wait.startswith("All students must"):
            continue                                           # it runs on to the next line
        wait = ""
    for b in out["lists"] if len(out["lists"]) > 1 else []:
        if b["name"].startswith("Required Core Courses"):     # its units stand over every list that follows
            b["figure"] = None
        if ways and b["name"] == "Required Core Courses":     # two pairs of courses, one of them asked for
            b.update(name="%s: %s" % (b["name"], " AND ".join(c[0][0] for c in b["courses"])), group="Programming courses")
    return out


READERS = {"las_positas": las_positas, "lemoore": lemoore, "los_angeles_valley": los_angeles_valley, "los_medanos": los_medanos,
           "merced": merced, "porterville": porterville}


def mended():
    """Las Positas's 39074, Occupational Safety, and 45735, AAG Automotive Technician. Each cited the entry of a program with nearly
    the same title, the same courses and other outcomes. Each now holds its own entry, and an outcome it left is the other's."""
    path = os.path.join(RA.COLLEGE_DIR, "%s.json" % RA.OWN_ENTRY)
    pages, man, bad = read(PAGES)["mended"], read(path), 0
    col, theirs = man["colleges"]["las_positas"], {"39074": "30354", "45735": "45734"}
    filed = {e["control_number"]: read(RA.record_path("las_positas", e["control_number"])) for e in col["records"]}
    bad = max(bad, verdict(set(filed) == set(pages) == set(theirs) and man["filed"] == man["programs"] == 2 and RA.check(path) == [], "the two records are the ones their manifest names: %r" % sorted(filed)))
    for entry in col["records"]:
        cn, was = entry["control_number"], entry["before"]
        rec, page, other = filed[cn], pages[cn], read(RA.record_path("las_positas", theirs[cn]))
        wrong, missed, left = differs(rec, page, las_positas), spoiled(rec, page, las_positas), entry["another_programs"]
        again = S.score(rec["record"], LIVE.closed_list(col["college"], cn), "\n".join(page["lines"]), rec["award"], R.prefix_aliases(col["college"], year="2026-2027"))
        bad = max(bad, verdict(not wrong and page["pages"][0]["url"] == rec["source_url"] and rec["title"] == page["lines"][0].split(", ")[0], "%s reads as its own entry does, whose name is its title: %r" % (cn, wrong[:3])))
        bad = max(bad, verdict(not missed and json.loads(json.dumps(again)) == rec["score"] and rec["score"]["pass"], "%s: red on each of the changes to it, and the score it was filed with: %r" % (cn, missed)))
        bad = max(bad, verdict(was["source_url"] == other["source_url"] != rec["source_url"] and was["courses"] == entry["courses"] and RA.lost(was, rec, left) == []
                               and left and set(left) <= set(other["record"]["program"]["outcomes"]) - set(rec["record"]["program"]["outcomes"]),
                               "%s cited the entry of %s, and each outcome it left stands in that program's record: %d" % (cn, theirs[cn], len(left))))
        got = subprocess.run(["git", "cat-file", "blob", was["blob"]], capture_output=True)              # a shallow clone may not hold it
        bad = max(bad, verdict(got.returncode != 0 or hashlib.sha256(got.stdout).hexdigest() == was["sha256"], "%s: the undo line's blob is the earlier file, byte for byte" % cn))
    rows, receipt = [], C.reread_receipt_path(col["college"], "999996")
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            C.reread(col["college"], "999996", post=lambda body: rows.extend(body["p_rows"]) or {}, extracted_run=col["extracted_run"])
    finally:
        if os.path.exists(receipt):
            os.remove(receipt)
    newest = max(p["run"] for p in pages.values())
    posted = sorted((r["control_number"], (r["checks"].get("hand_filed") or {}).get("confidence")) for r in rows)
    return max(bad, verdict(col["reread"] == RA.REREAD % (col["college"], newest) and posted == [(cn, 90) for cn in sorted(theirs)], "their re-read line posts the two and nothing else, at 90: %r" % posted))


if __name__ == "__main__":
    sys.exit(max(run(ROUND, BATCH, PAGES, READERS, SIZE), mended()))
