"""A file of a college's site that the browser does not open, and a Word file's text.

fetch() is one plain request by the reader that names the CPL Initiative: robots.txt first, the reader's own delay, and a
401, 403, 429 or a bot check is a refusal, never tried another way. word_text() reads a .docx from its own XML and an
older .doc by antiword or catdoc, which the runner installs. It writes nothing. Used by kb/_course_outcomes_word.py.
"""
from __future__ import annotations

import io
import re
import shutil
import subprocess
import tempfile
import time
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
