"""Files and plain pages of a college's site that the browser does not open: a page's links from its own HTML, a
spreadsheet's rows, a Word file's text.

Each is one plain request by the reader that names the CPL Initiative: robots.txt first, the reader's own delay, and a
401, 403, 429 or a bot check is a refusal, never tried another way. Used by kb/_college_page_read.py for a plan page
with "file": "links", "sheet" or "word". It writes nothing.
"""
from __future__ import annotations

import html.parser
import io
import re
import shutil
import subprocess
import tempfile
import time
import urllib.parse
import zipfile
from xml.etree import ElementTree


def fetch(reader, url: str, timeout_ms: int = 120000) -> dict:
    """{"status", "access", "content_type", "data"} for one address; "data" only when it answered."""
    from _program_source_census import _blocked_entry, challenge_header, robots_allows
    out = {"url": url, "data": None}
    if _blocked_entry(url):
        return dict(out, access="skipped_listed")
    if not robots_allows(reader._robots_for(url), url):
        return dict(out, access="robots_disallow")
    time.sleep(reader.delay)
    reader.loads += 1
    try:
        r = reader.request.get(url, timeout=timeout_ms)
    except Exception as exc:
        return dict(out, access="unreachable", error=str(exc).splitlines()[0][:200])
    out.update(status=r.status, content_type=r.headers.get("content-type", ""), final_url=r.url)
    if challenge_header(r.headers):
        return dict(out, access="challenge")
    if not r.ok:
        return dict(out, access="blocked" if r.status in (401, 403, 429) else "unreachable")
    return dict(out, access="ok", data=r.body())


class _Links(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links, self.href, self.words = [], None, []

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            self.close_link()
            self.href, self.words = dict(attrs).get("href"), []

    def handle_data(self, data):
        if self.href is not None:
            self.words.append(data)

    def handle_endtag(self, tag):
        if tag == "a":
            self.close_link()

    def close_link(self):
        if self.href:
            self.links.append((self.href, " ".join("".join(self.words).split())))
        self.href, self.words = None, []


def page_links(data: bytes, base: str) -> list[dict]:
    """Every link of a page's HTML, in order: {"href": whole address, "text": its words}."""
    p = _Links()
    p.feed(data.decode("utf-8", "replace"))
    p.close_link()
    return [{"href": urllib.parse.urljoin(base, h.strip()), "text": t} for h, t in p.links]


def sheet_rows(data: bytes) -> list[tuple[str, int, list[str]]]:
    """(sheet name, row number, its cells as printed) for each row of an .xlsx that holds a word."""
    from openpyxl import load_workbook
    book = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    out = []
    for sheet in book.worksheets:
        for n, row in enumerate(sheet.iter_rows(values_only=True), 1):
            cells = ["" if c is None else " ".join(str(c).split()) for c in row]
            if any(cells):
                out.append((sheet.title, n, cells))
    return out


def docx_text(data: bytes) -> str:
    """A .docx's text, a paragraph to a line, in the order it stands, its tables' cells included. The names are matched
    without their namespace: Word writes one of two (a "strict" file has its own), and both print the same page."""
    def name(n):
        return n.tag.rsplit("}", 1)[-1] if isinstance(n.tag, str) else ""
    lines = []
    for p in ElementTree.fromstring(zipfile.ZipFile(io.BytesIO(data)).read("word/document.xml")).iter():
        if name(p) != "p":
            continue
        bits = []
        for n in p.iter():
            tag = name(n)
            if tag == "t":
                bits.append(n.text or "")
            elif tag in ("br", "cr"):
                bits.append("\n")
            elif tag == "tab" and not n.attrib:       # one with attributes sets a tab stop and prints nothing
                bits.append("\t")
        listed = any(name(k) == "numPr" for own in p if name(own) == "pPr" for k in own)
        lines.append(("- " if listed else "") + "".join(bits))
    return "\n".join(lines)


def doc_text(data: bytes) -> str:
    """An older .doc's text by antiword, else by catdoc; an error names the tool that is missing."""
    tools = [t for t in ("antiword", "catdoc") if shutil.which(t)]
    if not tools:
        raise RuntimeError("no reader of .doc files is installed (antiword or catdoc)")
    with tempfile.NamedTemporaryFile(suffix=".doc") as f:
        f.write(data)
        f.flush()
        errors = []
        for t in tools:
            got = subprocess.run([t, *(["-w", "0", "-m", "UTF-8.txt"] if t == "antiword" else ["-d", "utf-8", "-w"]), f.name],
                                 capture_output=True, timeout=60)
            text = got.stdout.decode("utf-8", "replace")
            if got.returncode == 0 and text.strip():
                return text
            errors.append("%s: %s" % (t, (got.stderr.decode("utf-8", "replace").strip() or "no text")[:120]))
    raise RuntimeError("; ".join(errors))


def word_text(data: bytes) -> str:
    """A Word file's text. The bytes say which kind it is, not the name: a .doc can hold a .docx."""
    if data[:2] == b"PK":
        return docx_text(data)
    if data[:5] == b"{\\rtf":
        return re.sub(r"\\'[0-9a-f]{2}|\\[a-z]+-?\d* ?|[{}]", "", data.decode("latin-1").replace("\\par", "\n"))
    return doc_text(data)


def pdf_lines(data: bytes) -> str:
    """A PDF's text, page after page (pypdf, installed on the runner)."""
    from pypdf import PdfReader
    return "\n".join((p.extract_text() or "") for p in PdfReader(io.BytesIO(data)).pages)


# The reports print four columns, and a PDF's plain text can run one column's line into the next. So a page's words are read
# with their places, and only those left of the second column count. The header row names that column on each page ("Course
# SLOs", then "Assessment Method ..."). The newer form prints the course across the page, above the header; the older one
# ("Action & Follow-Up") prints it in the first column.
def first_column(data: bytes) -> str:
    import pdfplumber
    out, edge, older = [], None, False
    with pdfplumber.open(io.BytesIO(data)) as pdf:
        for number, page in enumerate(pdf.pages, 1):
            out.append("[pdf page %d]" % number)
            rows = []
            for w in sorted(page.extract_words(x_tolerance=1.5, y_tolerance=2), key=lambda w: (w["top"], w["x0"])):
                if rows and abs(rows[-1][0]["top"] - w["top"]) <= 2.5:
                    rows[-1].append(w)
                else:
                    rows.append([w])
            for row in rows:
                row.sort(key=lambda w: w["x0"])
                said = [w["text"] for w in row]
                whole = " ".join(said)
                if said[:2] == ["Course", "SLOs"] and "Assessment" in said:
                    edge, older = row[said.index("Assessment")]["x0"] - 2, "Follow-Up" in whole or "Methods" in said
                    continue
                if re.search(r"Generated by|\bPage \d+ of \d+", whole):
                    continue
                if said[0].startswith("ECC:") and not older:
                    out.append(whole)
                    continue
                left = [w["text"] for w in row if edge is None or w["x0"] < edge]
                if left:
                    out.append(" ".join(left))
    return "\n".join(out)


# El Camino's SLO assessment reports (2013 to 2017, one a department and term) print each course as "ECC: BUS 1A:Financial
# Accounting" and each outcome as "SLO #1 Evaluation - Evaluate the ...", in the first of four columns. The other columns
# name staff, so only the course, the outcome's number and name and its statement are taken. The older form prints both on
# one line, "ECC: ARCH 100 - An Orientation to Architecture - SLO #1 Urban - Given ... (Created By ...)".
SLO_END = r"(?=\n?\s*(?:\(\s*Created\s+By|\(?\s*Created\s*\n\s*By|Inactive\s+Date\s*:|Course\s+SLO\s+Status\s*:|Course\s+SLO\s+Assessment\s+Cycle\s*:|Input\s+Date\s*:|Comments\s*::?|Assessment\s+Method\s+Description\s*:|Assessment\s+Cycle\s*:))"
REPORT_COURSE = re.compile(r"ECC:\s*([A-Z][A-Z/& ]{0,7}?)\s*(\d{1,3}[A-Za-z]{0,6}(?:/\d{1,3}[A-Za-z]{0,6})*)\s*([:\-–])\s*")
REPORT_SLO = re.compile(r"SLO\s*#\s*(\d+)\s*(.+?)" + SLO_END, re.S)


def report_places(data: bytes, pages: int = 2, rows_shown: int = 26) -> list[str]:
    """Where a report's columns stand, for a look at its layout: the words of the header rows with their places, and for
    every other row the left edge of each cell, with the first cell's words alone (the other columns name staff)."""
    import pdfplumber
    out = []
    with pdfplumber.open(io.BytesIO(data)) as pdf:
        for number, page in enumerate(pdf.pages[:pages], 1):
            out.append("page %d: %.0f x %.0f, %d words, %d lines drawn, %d boxes" % (number, page.width, page.height, len(page.extract_words()), len(page.lines), len(page.rects)))
            rows = []
            for w in sorted(page.extract_words(x_tolerance=1.5, y_tolerance=2), key=lambda w: (w["top"], w["x0"])):
                if rows and abs(rows[-1][0]["top"] - w["top"]) <= 2.5:
                    rows[-1].append(w)
                else:
                    rows.append([w])
            for row in rows[:rows_shown]:
                row.sort(key=lambda w: w["x0"])
                whole = " ".join(w["text"] for w in row)
                if re.match(r"Course ?SLOs\b.*Assessment|.*Assessment Methods? ?(?:&|Description).*(?:Results|Action)|.*(?:Generated by|Page \d+ of)", whole):
                    out.append("%.0f HEAD " % row[0]["top"] + " ".join("%s@%.0f" % (w["text"], w["x0"]) for w in row)[:400])
                    continue
                cells = [[row[0]]]
                for a, b in zip(row, row[1:]):
                    if b["x0"] - a["x1"] > 7:
                        cells.append([b])
                    else:
                        cells[-1].append(b)
                out.append("%.0f cells at %s | %s" % (row[0]["top"], ",".join("%.0f-%.0f" % (c[0]["x0"], c[-1]["x1"]) for c in cells), " ".join(w["text"] for w in cells[0])[:60] if cells[0][0]["x0"] < 60 else "-"))
    return out


def slo_reports(text: str) -> tuple[list[dict], int]:
    """(each outcome of a report: {"code", "title", "n", "name", "statement", "status", "page"}, the course headings that gave
    none). text is a PDF's lines, with "[pdf page N]" where a page begins."""
    plain, starts, at = [], [], 0
    for piece in re.split(r"(\[pdf page \d+\]\n?)", text):
        m = re.match(r"\[pdf page (\d+)\]", piece)
        if m:
            starts.append((at, int(m.group(1))))
        else:
            plain.append(piece)
            at += len(piece)
    text = "".join(plain)
    page_of = lambda offset: max([n for s, n in starts if s <= offset] or [1])
    out, none, seen = [], 0, set()
    heads = list(REPORT_COURSE.finditer(text))
    # A line that ends with a hyphen goes on in the next one: "in-" and "class" are "in-class".
    one = lambda s: re.sub(r"\s+", " ", re.sub(r"(?<=[A-Za-z])-\n(?=[A-Za-z])", "-", s or "")).strip(" -\u2013")
    for i, m in enumerate(heads):
        part = text[m.end():heads[i + 1].start() if i + 1 < len(heads) else len(text)]
        code, got = one("%s %s" % (m.group(1), m.group(2))), 0
        title = one(re.split(r"\s[-\u2013]\s*SLO\s*#", part, maxsplit=1)[0] if m.group(3) != ":" else part.split("\n", 1)[0])
        found = [s for s in REPORT_SLO.finditer(part)
                 if not (m.group(3) == ":" and part[:s.start()].rstrip(" ") and not part[:s.start()].rstrip(" ").endswith("\n"))]
        for j, s in enumerate(found):
            name, dash, said = one(s.group(2)).partition(" - ")
            after = part[s.end():found[j + 1].start() if j + 1 < len(found) else len(part)]
            status = re.search(r"Course\s+SLO\s+Status\s*:\s*(Active|Inactive|Archived|Draft)\b", after)
            row = {"code": code, "title": title[:120], "n": int(s.group(1)), "name": name if dash else "", "statement": said if dash else name,
                   "status": status.group(1) if status else "", "page": page_of(m.end() + s.start())}
            got += 1
            key = (code, row["n"], row["statement"])
            if key not in seen and len(row["statement"]) < 1500:
                seen.add(key)
                out.append(row)
        none += not got
    return out, none
