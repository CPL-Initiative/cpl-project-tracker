"""The lines of a course outline's lists that are no outcome and no objective (S880): a line that is only a section
heading, and the page's own words (its button, another section's lines, the mark of an empty field). settle_lists runs
both rules. One copy, used by the reader (kb/_course_outcomes_read.py settle_row and its reparses), the LA district
reader (kb/_laccd_elumen_read.py) and the loader (kb/_course_outcomes_load.py, for the reads filed before the rules).
Its own module so the loader, which the daily build runs, never imports the reader: the reader walks its read folders,
and no file the build runs may walk a tree (tests/apply_concurrency_test.py). It runs on the parsed row, after the base
parse and never inside it, so no host's parser fingerprint moves.

Where the headings came from (the live table, 2026-12-29):
- Golden West College prints "Course Outcomes" as the first item of its SLO list. The reader takes "Course outcomes:"
  there as the lead (CCCD_SUBHEAD, S665), but only with the colon, so 484 rows filed the heading as outcome 1.
- College of the Siskiyous' course pages print "SLO:" and the outcomes after the objectives, and the text parse of the
  objectives ran on through both. Los Angeles Southwest College's objective field holds both lists the same way.
- College of the Redwoods and Contra Costa College print a prerequisite course's objectives and "Outcomes" inside the
  objectives; the course's own SLO row holds other statements.
- El Camino College prints the label in a side column over two lines, "Student Learning" and "Outcomes:", and an
  outside read of its PDFs filed half of the label as the one outcome of 13 courses.

Where the page's own words came from (the same table):
- An eLumen course page opens each section with a hidden button, "Toggle", which the page's text keeps as a line. 849
  lists of Mission College, College of the Siskiyous, College of the Redwoods and Contra Costa College ran on to it, and
  17 of the Redwoods' ran on through the next section, "General Education Status".
- The Coast district's pages print "Method(s) of Instruction" after the objectives. 46 of Orange Coast College's lists
  and 9 of Coastline College's ran on through it, 35 of them to the page's foot: its copyright line and "Back to top".
- A field left empty holds a mark. The Santa Ana and Santiago Canyon outlines print "Diversity:" and "N/A" under it;
  College of Marin's objective field holds "NULL", and Fresno City College's syllabi say "No SLO available".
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
# The button an eLumen course page prints between one section and the next, which the page's text keeps as a line. On
# another host's page "Toggle" can be a kind of switch, and it stays.
PAGE_BUTTON = "Toggle"
ELUMEN_PAGE = re.compile(r"\.elumenapp\.com/catalog/", re.I)
# The first line of another section on the Coast district's pages, and the two lines at a page's foot. As printed: a
# teaching course can list "Methods of instruction" as a topic, and an art course "Copyright".
NEXT_SECTION = re.compile(r"Method\(s\) of Instruction|\u00a9 ?\d{4}\b.*|Back to top")
# The mark of an empty field, the whole line. Each word opens with a capital, for a small "none" can end a wrapped
# sentence. "NA" is no mark (Narcotics Anonymous), and "NULL" is one only where nothing else stays: a database course
# names it.
EMPTY_FIELD = re.compile(r"[Nn]/[Aa]|N(?i:ot applicable|one|o (?:SLO|objective)s? available)|T(?i:o be determined)")
EMPTY_LIST = re.compile(r"NULL|\"NULL\"")
ITEM_NUMBER = re.compile(r"\(?(\d{1,2})(?:[.):]\s*|\s+(?=[A-Z]))(?=\S)")
CLOSED = re.compile(r"[.;:?!][\"'\u201d\u2019)\]]?$")
ASSESSMENT = re.compile(r"assessment\b", re.I)

# What happened to the lines after an outcomes heading in an objective list, and the words the counts print.
SAME, MOVED, LEFT = "same", "moved", "left"
AFTER_WORDS = {SAME: "the lines after it left too, for the course's SLO row holds the same statements",
               MOVED: "the lines after it became the SLO row the course lacked",
               LEFT: "the heading left alone, for the lines after it are not shown to be the course's SLOs"}
# Why a page's own word left a list, and the words the counts print.
BUTTON, SECTION, EMPTY, LABEL = "button", "section", "empty", "label"
PAGE_WORDS_WHY = {BUTTON: "the page's button", SECTION: "the lines of the page's next section",
                  EMPTY: "the mark of an empty field", LABEL: "the label of an empty field"}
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


def _without(block: dict, places) -> dict:
    """The outcomes block without the lines at these places, its shape and fingerprint taken again. No word of the
    lines that stay changes."""
    lines, maps = block.get("outcomes") or [], block.get("maps_to")
    keep = [i for i in range(len(lines)) if i not in places]
    own = [lines[i] for i in keep]
    new = {**block, "outcomes": own, "fingerprint": _fingerprint(own) if own else None}
    if block.get("shape") in ("list", "paragraph"):
        new["shape"] = _shape(own)
    if not own:
        new.update({k: None for k in ("heading", "lead") if k in block})
    if isinstance(maps, list) and len(maps) == len(lines):
        # What each outcome maps to stands at the outcome's own place.
        maps = [maps[i] for i in keep]
        new["maps_to"] = maps if any(maps) else None
    return new


def _with_objectives(row: dict, lines: list[str]) -> dict:
    """The row with these objectives, and no heading or lead over an empty list."""
    new = {**row, "objectives": lines, "objectives_fingerprint": _fingerprint(lines) if lines else None}
    if not lines:
        new.update(objectives_heading=None, objectives_lead=None)
    return new


def _without_headings(block: dict) -> dict:
    """The outcomes block without its heading lines, which `heading_rule` keeps; the block itself when it holds none."""
    out = {i: x for i, x in enumerate(block.get("outcomes") or []) if heading_only(x)}
    return {**_without(block, out), "heading_rule": {"slo": list(out.values())}} if out else block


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
    new = {**_with_objectives(new, kept), "heading_rule": rule}
    if block:
        new = {**{k: v for k, v in new.items() if k != "no_slos_why"}, **block}
        if "missing_slos" in (new.get("flags") or []):
            new["flags"] = [f for f in new["flags"] if f != "missing_slos"]
    return new


def _said(lines: list[str]) -> list[str]:
    return [" ".join((x or "").split()) for x in lines]


def foreign_lines(lines: list[str], elumen: bool = False) -> dict[int, str]:
    """{place: why} for the lines a list took from outside itself. Another section's: each line after the page's button
    or from another section's first line on, up to the next heading of outcomes or objectives, whose lines are a list
    again. An empty field's: its mark, and the label it answers, which is the line right above when that is a heading or
    closes with a colon (nothing else tells a label from an outcome). The button is not among them: the heading rule
    ends an SLO block by it."""
    said, out = _said(lines), {}
    begun = inside = False
    for i, line in enumerate(said):
        if elumen and line == PAGE_BUTTON:
            inside = begun   # a button before the list's first line ends the section before it
            continue
        begun = True
        if heading_only(line):
            inside = False
        elif inside or NEXT_SECTION.fullmatch(line):
            inside, out[i] = True, SECTION
        elif EMPTY_FIELD.fullmatch(line):
            out[i] = EMPTY
            if i and i - 1 not in out and (said[i - 1].endswith(":") or heading_only(said[i - 1])):
                out[i - 1] = LABEL
    rest = [i for i, x in enumerate(said) if i not in out and not heading_only(x) and not (elumen and x == PAGE_BUTTON)]
    if all(EMPTY_LIST.fullmatch(said[i]) for i in rest):
        out.update(dict.fromkeys(rest, EMPTY))
    return out


def buttons(lines: list[str], elumen: bool = False) -> dict[int, str]:
    """{place: why} for the page's button."""
    return {i: BUTTON for i, line in enumerate(_said(lines)) if elumen and line == PAGE_BUTTON}


def page_places(lines: list[str], url: str | None) -> dict[int, str]:
    """{place: why} for every line of a list that is the page's own word, for a list that holds no heading."""
    elumen = bool(ELUMEN_PAGE.search(url or ""))
    return {**foreign_lines(lines, elumen), **buttons(lines, elumen)}


def _words_out(row: dict, find) -> dict:
    """The row without the lines that find(lines, elumen) names in its outcomes, its groups and its objectives; the row
    itself when it names none. `page_words` keeps each line that left, under its kind and why."""
    elumen = bool(ELUMEN_PAGE.search(row.get("report") or ""))

    def noted(block, kind, lines, out):
        words = {k: {why: list(x) for why, x in v.items()} for k, v in (block.get("page_words") or {}).items()}
        for i in sorted(out):
            words.setdefault(kind, {}).setdefault(out[i], []).append(lines[i])
        return words

    def without(block):
        lines = block.get("outcomes") or []
        out = find(lines, elumen)
        return {**_without(block, out), "page_words": noted(block, "slo", lines, out)} if out else block
    new, groups = without(row), [without(g) for g in row.get("groups") or []]
    if any(g is not old for g, old in zip(groups, row.get("groups") or [])):
        new = {**new, "groups": groups}
    lines = row.get("objectives") or []
    out = find(lines, elumen)
    if out:
        kept = [x for i, x in enumerate(lines) if i not in out]
        new = {**_with_objectives(new, kept), "page_words": noted(new, "objective", lines, out)}
    return new


def settle_lists(row: dict, slos_read: bool = True) -> dict:
    """The read row as its lists are filed, and the row itself when every line stays. The lines from outside each list
    leave first (foreign_lines), then every heading (settle_headings, which looks for the button), then the button."""
    return _words_out(settle_headings(_words_out(row, foreign_lines), slos_read), buttons)
