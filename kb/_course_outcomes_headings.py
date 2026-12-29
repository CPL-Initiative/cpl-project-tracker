"""The heading rule for course outlines (S880): a line that is only a section heading is never an outcome or an
objective. One copy, used by the reader (kb/_course_outcomes_read.py settle_row and its reparses), the LA district
reader (kb/_laccd_elumen_read.py) and the loader (kb/_course_outcomes_load.py, for the reads filed before the rule).
Its own module so the loader, which the daily build runs, never imports the reader: the reader walks its read folders,
and no file the build runs may walk a tree (tests/apply_concurrency_test.py). It runs on the parsed row, after the base
parse and never inside it, so no host's parser fingerprint moves.

Where the lines came from (the live table, 2026-12-29):
- Golden West College prints "Course Outcomes" as the first item of its SLO list. The reader takes "Course outcomes:"
  there as the lead (CCCD_SUBHEAD, S665), but only with the colon, so 484 rows filed the heading as outcome 1.
- College of the Siskiyous' course pages print "SLO:" and the outcomes after the objectives, and the text parse of the
  objectives ran on through both. Los Angeles Southwest College's objective field holds both lists the same way.
- College of the Redwoods and Contra Costa College print a prerequisite course's objectives and "Outcomes" inside the
  objectives; the course's own SLO row holds other statements.
- El Camino College prints the label in a side column over two lines, "Student Learning" and "Outcomes:", and an
  outside read of its PDFs filed half of the label as the one outcome of 13 courses.
"""
from __future__ import annotations

import hashlib
import json
import re
import unicodedata

# The whole line, and nothing beside it: "Course Outcomes", "Student Learning Objectives (SLO's):", "Course Objectives
# Continued". A heading that groups the lines under it ("LAB OBJECTIVES", "Part 2: Local Course Objectives",
# "For SLO-1:") says something about them and stays. "Couse" is Golden West's own spelling on MUS G111.
HEADING = re.compile(r"(?P<course>(?:course|couse)(?: level)? )?(?:(?:student )?learning )?(?:outcomes?|objectives?)"
                     r"(?:\(s\))?(?: ?\(c?slo['\u2019]?s?\))?(?: ?\(?continued\)?)?:?", re.I)
# A word that opens small. "Learning objectives" can be a topic of a teaching course and "Learning Outcomes" is a title,
# so a line that neither says "course" nor closes with a colon is a heading only when each of its words is capitalized.
SMALL_WORD = re.compile(r"(?<![\w'\u2019(])[a-z]")
# The short names, a field label eLumen prints beside an SLO (Los Angeles Pierce's HUMAN 185 filed it alone), and El
# Camino's label cut at the end of its first line. As printed, capitals and all: "student learning" can end a sentence.
SHORT_NAME = re.compile(r"(?:C?SLO|ILO)['\u2019]?[sS]?:?|Expected SLO Performance:?|Student Learning:?")
NAMES_OUTCOMES = re.compile(r"outcome|\bc?slo", re.I)
# A heading in an objective list whose lines are the course's own SLOs. A plain "Outcomes" says no such thing: at the
# Redwoods and Contra Costa it opens the prerequisite's.
NAMES_SLOS = re.compile(r"\bc?slo['\u2019]?s?\b|\bstudent learning (?:outcomes?|objectives?)\b", re.I)
# The button an eLumen course page prints at the end of each section, which the page's text keeps as a line.
PAGE_BUTTON = "Toggle"
ITEM_NUMBER = re.compile(r"\(?(\d{1,2})(?:[.):]\s*|\s+(?=[A-Z]))(?=\S)")
CLOSED = re.compile(r"[.;:?!][\"'\u201d\u2019)\]]?$")
ASSESSMENT = re.compile(r"assessment\b", re.I)

# What happened to the lines after an outcomes heading in an objective list, and the words the counts print.
SAME, MOVED, LEFT = "same", "moved", "left"
AFTER_WORDS = {SAME: "the lines after it left too, for the course's SLO row holds the same statements",
               MOVED: "the lines after it became the SLO row the course lacked",
               LEFT: "the heading left alone, for the lines after it are not shown to be the course's SLOs"}
# The flag and the confidence cap of an SLO row that came out of an objective list (the collection rule "Load, don't
# hold"): the words are the outline's own under its own SLO heading, and the one doubt is where the list ends.
SLOS_FROM_LIST_FLAG = "slos_from_objectives_list"
SLOS_FROM_LIST_CONFIDENCE = 90


def slos_from_list_marks(confidence: int | None, flags: list[str] | None) -> tuple[int, list[str]]:
    """The confidence and flags of an SLO row that came out of an objective list, from its course's own."""
    cap = SLOS_FROM_LIST_CONFIDENCE
    return (cap if confidence is None else min(confidence, cap),
            [f for f in flags or [] if f != "missing_slos"] + [SLOS_FROM_LIST_FLAG])


def heading_only(text: str | None) -> bool:
    """True when the line is a section heading and nothing else. It opens with a capital and closes with no period, so
    the tail of a wrapped sentence ("... to achieve a desired" / "outcome.") is never one."""
    line = " ".join((text or "").split())
    if not line[:1].isupper():
        return False
    m = HEADING.fullmatch(line)
    if m:
        return bool(m.group("course") or line.endswith(":") or not SMALL_WORD.search(line))
    return bool(SHORT_NAME.fullmatch(line))


def _fingerprint(lines: list[str]) -> str:
    """The reader's and the loader's fingerprint."""
    return hashlib.md5(json.dumps(lines, ensure_ascii=False).encode()).hexdigest()


def _shape(lines: list[str]) -> str:
    return "list" if len(lines) > 1 else ("paragraph" if lines else "none")


def statements(lines: list[str]) -> list[str]:
    """The statements a list makes, to compare two lists by: a numbered list's wrapped lines joined to their number,
    then each without its number, case, punctuation or place in the list."""
    numbered, whole = bool(lines and ITEM_NUMBER.match(lines[0])), []
    for line in lines:
        if numbered and whole and not ITEM_NUMBER.match(line):
            whole[-1] += " " + line
        else:
            whole.append(line)
    out = []
    for text in whole:
        while ITEM_NUMBER.match(text):
            text = text[ITEM_NUMBER.match(text).end():]
        out.append(" ".join(re.findall(r"[a-z0-9]+", unicodedata.normalize("NFKC", text).lower())))
    return sorted(out)


def outcomes_after(lines: list[str], at: int) -> tuple[str | None, list[str], int]:
    """(lead-in, outcomes, the place after them) for the list the heading at place `at` opens. It runs to the page's
    button where one prints. A numbered list runs to the end of the last statement that goes on counting: one that
    starts again at 1, or goes on with unnumbered lines after a finished statement, is another list (Los Angeles
    Southwest's lab objectives). Any other list runs to the end."""
    first, lead = at + 1, None
    if first + 1 < len(lines) and lines[first].rstrip().endswith(":") and not ITEM_NUMBER.match(lines[first]):
        lead, first = lines[first], first + 1
    button = next((i for i in range(first, len(lines)) if lines[i].strip() == PAGE_BUTTON), None)
    if button is not None:
        return lead, lines[first:button], button + 1
    if not ITEM_NUMBER.match(lines[first]):
        return lead, lines[first:], len(lines)
    count, end = 0, first
    for i in range(first, len(lines)):
        number = ITEM_NUMBER.match(lines[i])
        if number and int(number.group(1)) <= count:
            break
        if number:
            count, end = int(number.group(1)), i + 1
    while end < len(lines) and not ITEM_NUMBER.match(lines[end]) and (
            not CLOSED.search(lines[end - 1].rstrip()) or ASSESSMENT.match(lines[end])):
        end += 1
    return lead, lines[first:end], end


def split_objectives(lines: list[str], outcomes: list[str],
                     slos_read: bool = True) -> tuple[list[str], str | None, dict | None]:
    """(the objectives left, what happened after the heading, the SLO block that came out of them) for an objective
    list: every heading leaves. Where the last one names the course's SLOs and stands between objectives and more
    lines, those lines are its outcomes: they leave with it when the row's outcomes are the same statements, and become
    the row's outcomes when it has none. Otherwise the heading alone leaves. slos_read False (a read that collects
    objectives alone, its SLOs in another read) never moves a line."""
    heads = [i for i, x in enumerate(lines) if heading_only(x)]
    kept = [x for x in lines if not heading_only(x)]
    words = [i for i in range(len(lines)) if i not in heads]
    middle = [i for i in heads if NAMES_OUTCOMES.search(lines[i]) and words and words[0] < i < words[-1]]
    if not middle:
        return kept, None, None
    at = heads[-1]
    if at != middle[-1] or not NAMES_SLOS.search(lines[at]) or not slos_read:
        return kept, LEFT, None
    lead, own, end = outcomes_after(lines, at)
    if not own or (outcomes and statements(own) != statements(outcomes)):
        return kept, LEFT, None
    rest = [x for i, x in enumerate(lines) if not heading_only(x) and not at < i < end]
    if outcomes:
        return rest, SAME, None
    return rest, MOVED, {"heading": " ".join(lines[at].split()).rstrip(":").rstrip(), "lead": lead, "outcomes": own,
                         "maps_to": None, "shape": _shape(own), "fingerprint": _fingerprint(own)}


def _without_headings(block: dict) -> dict:
    """The outcomes block without its heading lines, which `heading_rule` keeps; the block itself when it holds none.
    No word of the lines that stay changes."""
    lines = block.get("outcomes") or []
    out = [x for x in lines if heading_only(x)]
    if not out:
        return block
    keep = [i for i, x in enumerate(lines) if not heading_only(x)]
    own, maps = [lines[i] for i in keep], block.get("maps_to")
    new = {**block, "outcomes": own, "fingerprint": _fingerprint(own) if own else None, "heading_rule": {"slo": out}}
    if block.get("shape") in ("list", "paragraph"):
        new["shape"] = _shape(own)
    if not own:
        new.update({k: None for k in ("heading", "lead") if k in block})
    if isinstance(maps, list) and len(maps) == len(lines):
        # What each outcome maps to stands at the outcome's own place.
        maps = [maps[i] for i in keep]
        new["maps_to"] = maps if any(maps) else None
    return new


def settle_headings(row: dict, slos_read: bool = True) -> dict:
    """The read row with every heading-only line out of its outcomes, its groups and its objectives, shapes and
    fingerprints taken again; the row itself when it holds none. `heading_rule` keeps each line that left ("slo",
    "objective"), what became of the lines after a middle heading ("after") and how many of them left the objectives
    ("lines"), so nothing drops without a record; a group keeps its own."""
    new, groups = _without_headings(row), [_without_headings(g) for g in row.get("groups") or []]
    if any(g.get("heading_rule") for g in groups):
        new = {**new, "groups": groups}
    objectives = row.get("objectives") or []
    out = [x for x in objectives if heading_only(x)]
    if not out:
        return new
    # A row read as groups (a district report) has its SLOs there, each group's for its own college.
    kept, after, block = split_objectives(objectives, new.get("outcomes") or [], slos_read and not groups)
    rule = {**(new.get("heading_rule") or {}), "objective": out}
    if after:
        rule.update(after=after, lines=len(objectives) - len(out) - len(kept))
    new = {**new, "objectives": kept, "objectives_fingerprint": _fingerprint(kept) if kept else None,
           "heading_rule": rule}
    if not kept:
        new.update(objectives_heading=None, objectives_lead=None)
    if block:
        new = {**{k: v for k, v in new.items() if k != "no_slos_why"}, **block}
        if "missing_slos" in (new.get("flags") or []):
            new["flags"] = [f for f in new["flags"] if f != "missing_slos"]
    return new
