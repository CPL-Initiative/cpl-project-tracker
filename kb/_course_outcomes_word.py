"""Course outlines a college publishes as Word files: Grossmont College (S881).

The curriculum committee's page links each course's outline of record as a .doc or .docx file. Every outline prints the
same form: "COURSE NAME 131 - TITLE", a numbered row "Course Number  Course Title" with the course under it, "Course
Objectives" to "Instructional Facilities", and at the end "Addendum: Student Learning Outcomes". One line is one item.

The page's links are not always right: the link THTR-112 B opens the outline of THTR 122 B, and BUS-258 opens 259's. So a
file's lists are filed only where the number the file itself prints is the number asked for; another course's file gives
no list, and the row names the course it is.

An outline closes with its approval line, which names staff. The lists end before it, and no other line is filed.
"""
from __future__ import annotations

import re
import urllib.parse

HOST = "www.grossmont.edu"
COLLEGE = "Grossmont College"
SLUG = "grossmont"
SLO_HEADING = "Student Learning Outcomes"
OBJ_HEADING = "Course Objectives"

MARK = re.compile(r"^\s*(?:(?:\(?[a-z]{1,2}|\d{1,2}|[ivx]{1,4})[.)]|[-\u2022\u25aa\u25cf\u00b7\uf0a7\uf0b7o](?=\s|$)|(?-i:[a-z])\s+(?-i:(?=[A-Z])))\s*", re.I)
NUMBERED_HEAD = r"^[\s\-]*(?:\d{1,2}[.)]?)?\s*"
# A heading can carry its lead on the same line (CSIS 70: "Course Objectives The student will:").
OBJ_HEAD = re.compile(NUMBERED_HEAD + r"Course\s+Objectives?\s*:?\s*(?P<lead>(?:The\s+)?students?\s+(?:will|should)\b[^.]{0,60})?$", re.I)
OBJ_END = re.compile(NUMBERED_HEAD + r"(?:Instructional\s+Facilit(?:y|ies)|Special\s+Materials\s+Required|Course\s+Content|Method\s+of\s+Instruction|"
                     r"Methods?\s+of\s+Evaluating)\b", re.I)
SLO_HEAD = re.compile(NUMBERED_HEAD + r"(?:Addendum\s*:?\s*)?(?:Expected\s+)?(?:Student|Course)\s+Learning\s+Outcomes?\s*(?:\(SLOs?\))?\s*:?\s*"
                      r"(?P<lead>Upon\b[^.]{0,160}following\s*:?)?\s*$", re.I)
SLO_END = re.compile(r"^\s*(?:(?:Date\s+)?(?:Approved|Revised|Reviewed|Updated|Prepared|Submitted|Originated|Originator)\b|Curriculum\s+Committee|"
                     r"(?:GCCCD\s+)?Governing\s+Board|Date\s*:|Faculty\s+(?:Originator|Contact|Member)|Department\s+Chair|Addendum\b|Page\s+\d+)", re.I)
LEAD = re.compile(r"^(?:The\s+)?(?:students?|learners?)\s+(?:will|should)(?:\s+be\s+able\s+to)?(?:\s+do\s+the\s+following)?\s*:?$|"
                  r"^(?:Upon|After|At\s+the)\b.{0,140}(?:able\s+to|will|following)\b[^.]{0,40}:?$", re.I)
RUNNING_HEAD = re.compile(r"\bpage\s+\d{1,2}\s*$", re.I)
COURSE_ROW = re.compile(r"Course\s+Number\b.*Course\s+Title\b", re.I)
# The numbers an outline is for: 122 B, 265 A-B-C-D, 164-165-264-265.
NUMBERS = (r"C?\d{1,4}(?:\s*[A-Z](?![A-Za-z])(?:(?:-|\s*[,/&]\s*)[A-Z](?![A-Za-z]))*)?"
           r"(?:\s*[-,/&]\s*C?\d{1,4}(?![A-Za-z0-9])(?:\s*[A-Z](?![A-Za-z]))?)*")
NAME_LINE = re.compile(r"^\s*([A-Z][A-Z &,/'().-]{2,70}?)\s*(%s)\s*[-\u2013\u2014:]\s*(\S.*)$" % NUMBERS)
ROW_LINE = re.compile(r"^\s*([A-Z&/]{2,8})\s*[- ]?\s*(%s)(?:\s+(\S.*?))?\s*$" % NUMBERS)


def _ws(text: str | None) -> str:
    return re.sub(r"\s+", " ", text or "").strip()


def on_host(url: str | None) -> bool:
    return urllib.parse.urlparse(url or "").netloc.lower() == HOST


def numbers_in(text: str) -> list[str]:
    """'265 A-B-C-D' gives 265A, 265B, 265C and 265D; 'A-D' is the same four; '164-165' gives 164 and 165."""
    out = []
    for num, tail in re.findall(r"(C?\d{1,4})((?:\s*[-,/&]?\s*[A-Z](?![A-Za-z]))*)", text):
        num, got = num.lstrip("0") or "0", re.findall(r"[A-Z]", tail)
        if len(got) == 2 and "-" in tail and got[0] < got[1]:
            got = [chr(c) for c in range(ord(got[0]), ord(got[1]) + 1)]
        out += [num + x for x in got] or [num]
    return out


def printed_courses(text: str) -> tuple[list[str], str | None]:
    """(the numbers the outline says it is for, e.g. ['265A', '265B'], the line that names the course, as printed)."""
    lines = [ln for ln in text.split("\n") if ln.strip()]
    for i, line in enumerate(lines[:14]):
        m = NAME_LINE.match(line)
        if m:
            return numbers_in(m.group(2)), _ws(line)[:160]
        if COURSE_ROW.search(line):
            for row in lines[i + 1:i + 5]:
                m = ROW_LINE.match(row)
                if m:
                    return numbers_in(m.group(2)), _ws(row)[:160]
    return [], None


def number_of(code: str | None) -> str:
    m = re.search(r"(C?\d{1,4})\s*([A-Z]*)\s*$", (code or "").upper())
    return ((m.group(1).lstrip("0") or "0") + m.group(2)) if m else ""


def is_for(code: str | None, numbers: list[str]) -> bool:
    """Whether the outline's own numbers name the course asked for. 'BUS 265A' is one of 265 A-B-C-D."""
    return number_of(code) in numbers


def items(lines: list[str]) -> tuple[str | None, list[str]]:
    """(the lead, the items) of a section's lines: one line is one item, its mark taken off. An unmarked line that opens
    with a small letter carries on the item above it: MUS 290 breaks "... at a / moderate to fast tempo" in two."""
    lead, out = [], []
    for line in lines:
        line = line.replace("\t", " ").strip()
        said = _ws(MARK.sub("", line))
        if not re.search(r"[A-Za-z]", said) or RUNNING_HEAD.search(said):
            continue
        if out and said[0].islower() and not MARK.match(line):
            out[-1] += " " + said
            continue
        if not out and LEAD.match(said):
            lead.append(said)
            continue
        out.append(said)
    return (" ".join(lead) or None), out


def section(lines: list[str], head: re.Pattern, end: re.Pattern, last: bool = False) -> list[str] | None:
    """The lines under a heading to the one that ends it; None where the outline never prints the heading."""
    at = [i for i, ln in enumerate(lines) if head.match(ln)]
    if not at:
        return None
    start = at[-1] if last else at[0]
    out = [x for x in [head.match(lines[start]).group("lead")] if x]
    for ln in lines[start + 1:]:
        if end.match(re.sub(r"^\s*-\s+(?=\d)", "", ln)) or (not last and SLO_HEAD.match(ln)):
            break
        out.append(ln)
    return out


def parse(text: str, code: str | None, fingerprint) -> dict:
    """The row fields of one outline's text: both lists, or none with the reason."""
    lines = text.split("\n")
    numbers, named = printed_courses(text)
    out = {"heading": None, "lead": None, "outcomes": [], "maps_to": None, "parsed_from": "word", "fingerprint": None, "shape": "none",
           "objectives": [], "objectives_heading": None, "objectives_lead": None, "objectives_fingerprint": None,
           "course_printed": named}
    if not numbers:
        return dict(out, why_none="the outline prints no course number to check against the link")
    if not is_for(code, numbers):
        return dict(out, why_none="the link opens another course's outline: %s" % named)
    slo, obj = section(lines, SLO_HEAD, SLO_END, last=True), section(lines, OBJ_HEAD, OBJ_END)
    lead, outcomes = items(slo or [])
    obj_lead, objectives = items(obj or [])
    out.update(shape="list" if len(outcomes) > 1 else "paragraph" if outcomes else "none",
               heading=SLO_HEADING if slo is not None else None, lead=lead if outcomes else None, outcomes=outcomes,
               fingerprint=fingerprint(outcomes) if outcomes else None, objectives=objectives,
               objectives_heading=OBJ_HEADING if objectives else None, objectives_lead=obj_lead if objectives else None,
               objectives_fingerprint=fingerprint(objectives) if objectives else None)
    if not outcomes:
        why = "the Student Learning Outcomes heading holds no outcome" if slo is not None else "the outline prints no Student Learning Outcomes heading"
        out["no_slos_why" if objectives else "why_none"] = why
    return out


# The marks the read of December 10 gave this archive (740 outlines, kb/course_outcomes/grok_grossmont), so one filter on
# the source's flag finds every row of it. ROAD_FLAG names the rows this reader filed, so one filter on it removes them
# alone. The committee stopped filing Word outlines here in December 2022, so an outline may be older than the course
# today: 65, and the month of its approval as a flag, from the file's own name.
ROAD_FLAG = "word_outline_read"
SOURCE_FLAG = "source_grossmont_cor_word_archive"
CONFIDENCE = 65
OLD_BEFORE = "2019-08"


def approved_month(report: str | None) -> str:
    """'2022-06' from '111-mus-cor-2022-06-14.docx'; '0000-00' where the file's name gives no whole date."""
    m = re.search(r"(20\d\d)-(\d\d)-\d\d", urllib.parse.unquote((report or "").rsplit("/", 1)[-1]))
    return "%s-%s" % m.groups() if m else "0000-00"


def marks(row: dict, titles_agree=None) -> dict:
    """{"confidence", "flags"} of one row of this archive. titles_agree(row's title, the outline's line) says whether the
    outline's title is the State's; without it, or without a printed title, the row says the title was not checked."""
    month = approved_month(row.get("report"))
    flags = [ROAD_FLAG, "control_number_absent", SOURCE_FLAG, "cor_approved_%s" % month.replace("-", "_"), "cor_archive_ends_2022_12"]
    if month < OLD_BEFORE:
        flags.append("cor_before_fall_2019")
    printed = printed_title(row.get("course_printed"))
    if not (titles_agree and printed and row.get("title")):
        flags.append("title_unchecked")
    elif not titles_agree(row["title"], printed):
        flags.append("title_differs")
    return {"confidence": CONFIDENCE, "flags": flags}


def printed_title(line: str | None) -> str:
    """The title in the line that names the course: 'MUSIC 111 - THE HISTORY OF JAZZ' or 'PSC 110 Introduction to ... 3'."""
    m = NAME_LINE.match(line or "")
    if m:
        return _ws(re.sub(r"\s*\bpage\s+\d+\s*$", "", m.group(3), flags=re.I))
    m = ROW_LINE.match(line or "")      # this row ends with the units
    return _ws(re.sub(r"\s\d+(?:\.\d+)?\s*$", "", m.group(3) or "")) if m else ""


def read_one(reader, course: dict, fingerprint) -> dict:
    """One Word outline: one plain request (robots first, the delay), its text, its lists. The text goes back under _text."""
    import college_files
    got = college_files.fetch(reader, course["report"])
    data = got.pop("data", None)
    text, error = "", got.get("error")
    if data:
        try:
            text = college_files.word_text(data)
        except Exception as exc:
            error = "%s: %s" % (type(exc).__name__, (str(exc).splitlines() or [""])[0][:200])
    row = {**course, "status": got.get("status"), "final_url": got.get("final_url") or course["report"], "access": got.get("access"),
           "title_printed": "", "chars": len(text), "text_cut": False, "html_chars": 0, "html_cut": False, "offered_at": None,
           "word_bytes": len(data or b""), **parse(text, course.get("code"), fingerprint)}
    if error:
        row["error"] = error
    if got.get("status") == 200 and not text.strip():
        row.update(shape="none", why_none="the Word file gave no text")
    if got.get("status") != 200:
        row.pop("why_none", None)
    row["_text"] = text
    return row


def read_courses(reader, todo: list[dict], rows: list[dict], fingerprint, after=None) -> list[dict]:
    """Each course's Word outline in turn; after(n, course, row with its text) runs as in the other routes."""
    for n, course in enumerate(todo, 1):
        row = read_one(reader, course, fingerprint)
        text = row.pop("_text", "")
        rows.append(row)
        print("%4d %-12s %s %-9s %d slo %d obj%s" % (n, course["code"], row["status"], row["shape"], len(row["outcomes"]),
                                                     len(row["objectives"]), " (%s)" % row["why_none"][:110] if row.get("why_none") else ""),
              flush=True)
        if text and not row.get("why_none") and not (row["outcomes"] and row["objectives"]):
            # A list the outline may print under another heading: the lines that name one, for the log alone.
            for line in [_ws(x) for x in text.split("\n") if re.search(r"objective|outcome", x, re.I) and not SLO_END.match(x)][:8]:
                print("       | %s" % line[:150], flush=True)
        if after:
            after(n, course, dict(row, _text=text))
    return rows


def filed_text(text: str) -> str:
    """What a trial files of an outline for the count by eye: the line that names the course and the two lists' sections."""
    lines = text.split("\n")
    slo, obj = section(lines, SLO_HEAD, SLO_END, last=True), section(lines, OBJ_HEAD, OBJ_END)
    return "\n".join([printed_courses(text)[1] or "", "", OBJ_HEADING] + (obj or ["(no such heading)"]) + [
        "", SLO_HEADING] + (slo or ["(no such heading)"])) + "\n"
