#!/usr/bin/env python3
"""The official description and objectives of each common course number (CCN), word for word from the Chancellor's Office templates.

WHY. Sam, 2026-12-27: "on the course descriptions, any time there is a CID or CCN, we just go with the official text." The C-ID text was on
file (kb/reference/cid_descriptors.json); the CCN text was not, so a CCN course showed one college's catalog text, or none.

SOURCE. One PDF per number on the Chancellor's Office page of course outline templates (PAGE). Each prints "Catalog/Course Description" in two
parts: Part 1 is "Identical and Required" at every college, and that is the official description. Part 2 is each college's own and is never read.
"Course Objectives/Outcomes" has the same two parts, and its Part 1 is the list of objectives every college's outline carries.

OUTPUT. kb/reference/ccn_courses.json: `description`, `objectives` with `objectives_lead` (the line that opens the list), and `template` (phase,
printed date, link, the PDF's sha256) on each course, and under `templates_only` the numbers with a template and no course in COCI's list yet.
Titles and numbers stay COCI's. kb/official_descriptions.py reads the descriptions and kb/_statewide_objectives.py the objectives.

HOW. pdftotext -layout; the lines from Part 1 to Part 2, less the page headers and footers that fall inside a description when it crosses a page.
Line breaks become spaces; no other character changes. A template that fails a check is refused by name, never guessed: a number other than the
link's, no Part 1, page furniture left in the text, no full stop at the end, a list whose numbers skip, or a second reading in the PDF's own
text order that differs.

Run: python3 kb/_read_ccn_templates.py DIR --fetch    download the page and every template into DIR, then write
     python3 kb/_read_ccn_templates.py DIR            write from the PDFs already in DIR
     python3 kb/_read_ccn_templates.py DIR --check    exit 1 when the committed file differs from the PDFs in DIR
"""
import argparse
import hashlib
import html
import json
import os
import re
import subprocess
import sys
import time
import urllib.request
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "reference", "ccn_courses.json")
PAGE = ("https://www.cccco.edu/About-Us/Chancellors-Office/Divisions/Educational-Services-and-Support/"
        "course-outline-of-records-submission/")
NOTE = (" description = the official CCN template's Catalog/Course Description, Part 1 (Identical and Required), word for word; template = "
        "the PDF it was read from; objectives = the template's Course Objectives/Outcomes, Part 1 (Identical and Required), and objectives_lead "
        "the line that opens them; templates_only = numbers with a template and no course in COCI's list yet (kb/_read_ccn_templates.py). A "
        "refresh from COCI keeps these fields.")
LINK = re.compile(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', re.S)
NAMED = re.compile(r"Phase \w+ CCN Template\s+.*?\s([A-Z]{2,5}) (C\d{4}[A-Z]*) \(PDF\)$")
# A page's header and footer lines, as the 66 templates print them.
FURNITURE = re.compile(r"""^\s*(?:
      phase\s+\w+\s+ccn\s+template(?:\s*\|\s*\d+)?
    | ccn\s+phase\s+\w+\s+(?:course\s+)?templates?
    | developed\s+by\s+ccn\s+workgroup,?
    | based\s+on\s+ccn\s+(?:task\s+force|council)(?:\s+recommendations?)?
    | recommendations
    | (?:draft\s+)?date:\s*[\d/-]+
    | (?:co-requisite\s+)?updated:\s*[\d/-]+
    | a11y\s+[\d/]+
    | \d+
    )\s*$""", re.I | re.X)
LEFT_OVER = re.compile(r"ccn (?:phase|template|workgroup|task force|council)|template|workgroup|a11y|updated:|\bdate:|identical and required|"
                       r"part [12]\b", re.I)


def part_one(text):
    """Part 1 of the template's catalog description, as one line of text. `text` is what pdftotext prints."""
    lines = [ln for ln in text.replace("\f", "\n").splitlines() if ln.strip() and not FURNITURE.match(ln)]

    def find(pattern, start):
        for i in range(start, len(lines)):
            if re.match(pattern, lines[i], re.I):
                return i
        raise ValueError("no line reads %s" % pattern)

    head = r"\s*Part 1:?\s*\(Identical and Required\)\s*:?\s*"
    top = find(head, find(r"\s*Catalog/Course Description\b", 0) + 1)
    end = find(r"\s*Part 2:?\s*\(", top + 1)
    said = re.sub(r"\s+", " ", " ".join([re.sub("^" + head, "", lines[top], flags=re.I)] + lines[top + 1:end])).strip()
    if LEFT_OVER.search(said):
        raise ValueError("page furniture is left in the text: %r" % LEFT_OVER.search(said).group(0))
    if not said.endswith("."):
        raise ValueError("the text does not end in a full stop: %r" % said[-40:])
    return said


# The line that opens the required list, and one numbered item of it. A number can stand alone on its line in the PDF's own text order.
LEAD = re.compile(r"\s*(?:Part 1:?\s*)?((?:At|After|Upon)\b.*\bstudents?\b.*\bable to)\s*:?\s*"
                  r"(?:\((?:Identical and Required|Required and Identical)\))?\s*:?\s*$", re.I)
ITEM = re.compile(r"\s*(\d{1,2})[.)](?:\s+(\S.*))?$")


def objectives(text):
    """(the line that opens the list, its items) from Part 1 of the template's objectives. One objective may stand with no number."""
    lines = [ln for ln in text.replace("\f", "\n").splitlines() if ln.strip() and not FURNITURE.match(ln)]
    top = next((i for i, ln in enumerate(lines) if re.match(r"\s*(?:Part 1:?\s*)?(?:Course )?Objectives(?:/Outcomes)?\b", ln, re.I)), len(lines))
    lead = next((i for i in range(top, min(top + 8, len(lines))) if LEAD.match(lines[i])), None)
    if lead is None:
        raise ValueError("no line opens the objectives")
    end = next((i for i in range(lead + 1, len(lines)) if re.match(r"\s*Part 2\b", lines[i], re.I)), None)
    if end is None:
        raise ValueError("no Part 2 follows the objectives")
    said, numbered = [], False
    for ln in lines[lead + 1:end]:
        m = ITEM.match(ln)
        if m:
            if int(m.group(1)) != (len(said) if numbered else 0) + 1 or (said and not numbered):
                raise ValueError("objective %s follows %d" % (m.group(1), len(said)))
            numbered = True
            said.append(m.group(2) or "")
        elif said:
            said[-1] += ("" if re.search(r"\w-$", said[-1]) else " ") + ln.strip()   # a word split at its hyphen joins again
        else:
            said.append(ln.strip())
    said = [re.sub(r"\s+", " ", x).strip() for x in said]
    if not said or not all(said):
        raise ValueError("an objective has no text")
    for x in said:
        if LEFT_OVER.search(x):
            raise ValueError("page furniture is left in an objective: %r" % LEFT_OVER.search(x).group(0))
    return re.sub(r"\s+", " ", LEAD.match(lines[lead]).group(1)).strip(), said


def read(path, ccn, link):
    """One template: its description, its objectives and where it came from. Raises ValueError with the reason when it is not safe to use."""
    def pdf_text(*how):
        return subprocess.run(["pdftotext", *how, path, "-"], capture_output=True, text=True, check=True).stdout

    text = pdf_text("-layout")
    number = re.search(r"Proposed Course Number \(Identical\):\s*(?:[A-Z]{2,5}\s+)?(C\d{4}[A-Z]*)", text)
    subject = re.search(r"Subject Code:\s*([A-Z]{2,5})", text)
    printed = "%s %s" % (subject.group(1) if subject else "?", number.group(1) if number else "?")
    if printed != ccn:
        raise ValueError("the template prints %s" % printed)
    said = part_one(text)
    if said != part_one(pdf_text()):
        raise ValueError("the two readings of the PDF differ")
    aims = objectives(text)
    # The PDF's own text order drops the hyphen of a word that breaks across two lines.
    if [re.sub(r"[\s-]", "", x) for x in aims[1]] != [re.sub(r"[\s-]", "", x) for x in objectives(pdf_text())[1]]:
        raise ValueError("the two readings of the objectives differ")

    def day(label):
        m = re.search(r"^\s*%s:\s*(\d+)-(\d+)-(\d{4})\s*$" % label, text.split("\f")[0], re.M)
        return "%s-%02d-%02d" % (m.group(3), int(m.group(1)), int(m.group(2))) if m else None

    phase = re.search(r"phase\s+(\w+)\s+ccn\s+template", text, re.I).group(1)
    with open(path, "rb") as f:
        digest = hashlib.sha256(f.read()).hexdigest()
    template = {"phase": {"1": "I"}.get(phase, phase), "date": day("Date"), "updated": day("Updated"), "url": link, "sha256": digest}
    return (said, re.search(r"Course Title \(Identical\):\s*(.+)", text).group(1).strip(), {k: v for k, v in template.items() if v},
            {"objectives_lead": aims[0], "objectives": aims[1]})


def templates(page):
    """{number: link} for every template the page lists."""
    out = {}
    for href, words in LINK.findall(page):
        m = NAMED.search(html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", words))).strip())
        if m:
            out.setdefault("%s %s" % m.groups(), html.unescape(href))
    return out


def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible)"}), timeout=60) as r:
        return r.read()


def pdf_path(folder, ccn):
    return os.path.join(folder, ccn.replace(" ", "_") + ".pdf")


def build(folder, registry):
    """The registry with every template's text on it, and the names a check refused."""
    with open(os.path.join(folder, "page.html"), encoding="utf-8", errors="replace") as f:
        links = templates(f.read())
    refused, got = [], {}
    for ccn, link in links.items():
        try:
            got[ccn] = read(pdf_path(folder, ccn), ccn, link)
        except (OSError, ValueError, subprocess.CalledProcessError) as e:
            refused.append("%s: %s" % (ccn, e))
    courses = []
    for c in registry["courses"]:
        c = dict(c)
        if c["ccn"] in got:
            c["description"], _, c["template"], aims = got[c["ccn"]]
            c.update(aims)
        courses.append(c)
    have = {c["ccn"] for c in courses}
    waiting = [{"ccn": ccn, "title": title, "description": said, "template": template, **aims}
               for ccn, (said, title, template, aims) in sorted(got.items()) if ccn not in have]
    out = {k: v for k, v in registry.items() if k not in ("courses", "templates_only", "_description_source")}
    out["_note"] = registry["_note"].split(NOTE)[0] + NOTE
    out["_description_source"] = "%s, read %s" % (PAGE, datetime.fromtimestamp(
        os.path.getmtime(os.path.join(folder, "page.html")), timezone.utc).strftime("%Y-%m-%d"))
    out.update(courses=courses, templates_only=waiting)
    return out, refused, [c["ccn"] for c in courses if not c.get("description")]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("folder")
    ap.add_argument("--fetch", action="store_true")
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    if a.fetch:
        os.makedirs(a.folder, exist_ok=True)
        page = fetch(PAGE)
        with open(os.path.join(a.folder, "page.html"), "wb") as f:
            f.write(page)
        for ccn, link in templates(page.decode("utf-8", "replace")).items():
            if not os.path.exists(pdf_path(a.folder, ccn)):
                with open(pdf_path(a.folder, ccn), "wb") as f:
                    f.write(fetch(link))
                time.sleep(0.6)
    with open(OUT, encoding="utf-8") as f:
        committed = f.read()
    out, refused, without = build(a.folder, json.loads(committed))
    print("%d courses, %d with the official description; %d more templates with no course in COCI's list yet" % (
        len(out["courses"]), len(out["courses"]) - len(without), len(out["templates_only"])))
    for name, them in (("Refused", refused), ("No official description on file", without)):
        if them:
            print("%s: %s" % (name, "; ".join(them)))
    if a.check:   # the day it was read is the committed file's own
        out["_description_source"] = json.loads(committed).get("_description_source")
    said = json.dumps(out, ensure_ascii=False, indent=2) + "\n"
    if a.check:
        same = said == committed
        print("the committed file matches the PDFs" if same else "the committed file differs from the PDFs")
        return 0 if same and not refused else 1
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(said)
    return 1 if refused else 0


if __name__ == "__main__":
    sys.exit(main())
