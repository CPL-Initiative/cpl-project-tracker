#!/usr/bin/env python3
"""_archived_outlines.py: a dated copy of a course outline its college has taken down (S881).

A college's page can link an outline that answers 404. El Camino moved its outlines' folders and 58 links broke; Foothill
takes a course's page down. The Internet Archive often holds a dated copy (docs/reference/blocked_sources.md, step 4).
ask() reads one under four rules:

  1. A copy stands in only for an address that is gone today. The college's own robots.txt is read first, then the address is
     asked (and the college's link of today, where it is another), and only a 404 or a 410 opens the way to a copy. What robots.txt bars, a sign-in, a bot challenge or any
     other refusal is never read through the archive. An address that opens is read at the college, and no copy is asked for.
  2. No copy of a host in NEVER, or of a college on the skip list (kb/reference/blocked_hosts.json).
  3. One request at a time with the reader's pause before it, as the archive's own robots.txt allows. Its first refusal
     ends the read (the page reader's stop_on_refusal).
  4. A row says what it is: the flags archived_copy and copy_dated_<day>, the archive's dated address as its source, and a
     confidence below the one a current outline of the college has, 65 at most.

The college's own parser reads the copy, and a row holds the listed fields alone: an outline names the staff who wrote it."""
from __future__ import annotations

import json
import os
import re
import time
import urllib.parse
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
COPY, SHOWN = "https://web.archive.org/web/%sid_/%s", "https://web.archive.org/web/%s/%s"      # the bytes; the page a person opens
CAPTURED = re.compile(r"^https?://web\.archive\.org/web/(\d{14})(?:id_)?/(https?://.+)$")
GONE = (404, 410)
REFUSED = re.compile(r"ECONNREFUSED|ECONNRESET|connection (?:was )?(?:refused|reset)", re.I)
CEILING, BELOW = 65, 5
FLAG, DATED = "archived_copy", "copy_dated_%s_%s_%s"
# Hosts no copy is read of, with every host under them: each has said no to automated reads, or its owner's word is awaited.
NEVER = ("c-id.net", "caljac.org", "fctconline.org", "dir.ca.gov", "gavilan.edu", "smc.edu", "losrios.edu", "fullcoll.edu",
         "cypresscollege.edu", "noce.edu", "nocccd.edu")
DROP = ("_text", "_html", "page_words", "page_excerpt")


def host_of(url: str | None) -> str:
    return urllib.parse.urlparse(url or "").netloc.lower().split(":")[0]


def never_copied(url: str | None, college: str | None = None, root: str = HERE) -> str | None:
    """Why no copy of this address is read, or None."""
    host = host_of(url)
    if not host or any(host == h or host.endswith("." + h) for h in NEVER):
        return "no copy of %s is read" % (host or "an address with no host")
    with open(os.path.join(root, "reference", "blocked_hosts.json"), encoding="utf-8") as f:
        for entry in json.load(f)["entries"]:
            if host == entry["host"] or (college and college in entry["college"]):
                return "%s is on the skip list" % entry["college"]
    return None


def copy_address(target: dict) -> str:
    return COPY % (target["capture"], target["original"])


class _Answer:
    """The bytes as the parser's own request would have given them."""
    status, ok, headers = 200, True, {}

    def __init__(self, data):
        self.data = data

    def body(self):
        return self.data


class _Once:
    """A reader that hands the bytes over: the robots check and the pause belong to the request that fetched them."""
    delay, loads = 0, 0

    def __init__(self, data):
        self.answer, self.request = _Answer(data), self

    def _robots_for(self, url):
        return None

    def get(self, url, timeout=None, **more):
        return self.answer


def page_text(reader, html_: str) -> str:
    """A page's text with nothing fetched: the browser draws the HTML already read, and every request it would make is stopped."""
    def stop(route):
        route.abort()
    reader.page.route("**/*", stop)
    try:
        reader.page.set_content(html_, wait_until="domcontentloaded")
        return reader.page.evaluate("document.body ? document.body.innerText : ''") or ""
    finally:
        reader.page.unroute("**/*", stop)


def outline_row(reader, target: dict, data: bytes) -> dict:
    """The row a read of the college's own address would file."""
    import _course_outcomes_read as R
    course = {"code": target["code"], "title": target.get("title"), "course_id": None, "report": target["original"], "named_by": target.get("named_by") or []}
    if data.startswith(b"%PDF"):
        once = _Once(data)
        row = R.pdf_read_one(once, course)
        text = row.get("_text") or ""
        if R.elcamino.on_host(course["report"]):
            row, text = R.elcamino.second_look(row, text, once.answer)
    elif data[:4] in (b"\xd0\xcf\x11\xe0", b"PK\x03\x04"):
        row = R.word.read_one(_Once(data), course, R.fingerprint)
        text = row.get("_text") or ""
    else:
        html_ = data.decode("utf-8", "replace")
        text = page_text(reader, html_)
        head = re.search(r"<title[^>]*>(.*?)</title>", html_, re.S | re.I)
        row = {**course, "status": 200, "access": "public", "title_printed": " ".join(R.html.unescape(head.group(1)).split())[:160] if head else "", "chars": len(text),
               "html_chars": len(html_), "offered_at": R.offered_at(text), **R.parse_page(html_, text, R.page_system(course["report"]), course["report"])}
    rows = [{k: v for k, v in row.items() if k not in DROP}]
    R.settle_row(rows, dict(rows[0], _text=text))
    return {k: v for k, v in rows[0].items() if k not in DROP}


def marks(row: dict, copy: str, gone_status: int, gone_on: str) -> dict:
    """The row of a copy: where it came from, of what day, and how far to trust it. The day is the one in the address that
    answered, which can differ from the one asked for."""
    m = CAPTURED.match(copy)
    day, original = m.group(1), row["report"]
    own = row.get("confidence") or CEILING + BELOW
    return {**row, "report": SHOWN % (day, original), "final_url": copy, "report_gone": original, "gone_status": gone_status, "gone_on": gone_on, "copy_at": day,
            "confidence": min(own - BELOW, CEILING), "flags": [FLAG, DATED % (day[:4], day[4:6], day[6:8])] + list(row.get("flags") or [])}


def ask_college(reader, target: dict) -> dict:
    """What the college's own addresses answer today: {"gone": 404 or 410, "said": [...]} where every one is gone, or the
    answer that ends it (the file itself, a rule, a refusal)."""
    from _program_source_census import challenge_header, robots_allows
    addresses = [*(target.get("listed") or []), target["original"]]      # the college's link of today first, then the address the copy has
    gone, said = None, []
    for address in addresses:
        why = never_copied(address, target.get("college"))
        if why:
            return {"access": "never_copied", "error": why, "data": None}
        if not robots_allows(reader._robots_for(address), address):
            return {"access": "robots_disallow", "error": "the college's robots.txt bars %s today, so no copy of it is read" % address, "data": None}
    for address in addresses:
        time.sleep(reader.delay)
        reader.loads += 1
        try:
            r = reader.request.get(address, timeout=60000)
        except Exception as exc:
            return {"access": "unreachable", "error": "the college's address gave no answer: %s" % str(exc).splitlines()[0][:160], "data": None}
        if challenge_header(r.headers):
            return {"access": "challenge", "status": r.status, "error": "the college's address answers with a bot challenge, so no copy of it is read", "data": None}
        if r.ok:
            return {"access": "ok", "status": r.status, "final_url": r.url, "data": r.body(), "copy": None, "gone_status": None, "opens": address}
        if r.status not in GONE:
            return {"access": "blocked" if r.status in (401, 403, 429) else "unreachable", "status": r.status,
                    "error": "the college's address answers %d, which does not say the page is gone, so no copy of it is read" % r.status, "data": None}
        gone = r.status
        said.append("%s answers %d" % (address, r.status))
    return {"gone": gone, "said": said}


def fetch(reader, target: dict) -> dict:
    """{"access", "data", "copy", "gone_status", "error"}: the college's own file where its address still opens, else the
    archive's copy of it, else why neither was read."""
    from college_files import fetch as plain
    asked = ask_college(reader, target)
    if "gone" not in asked:
        return asked
    gone = asked["gone"]
    got = plain(reader, copy_address(target))
    if REFUSED.search(got.get("error") or ""):      # the archive's way to say that it is asked too often: no second try
        return {**got, "access": "blocked", "error": "the archive refused the connection", "data": None, "gone_status": gone}
    copy = got.get("final_url") or ""
    if got.get("data") is not None and not CAPTURED.match(copy):
        return {**got, "access": "unreachable", "error": "the archive answered from an address that is no capture", "data": None, "gone_status": gone}
    return {**got, "copy": copy, "gone_status": gone}


PIECE = 3600      # the page reader prints 4,000 characters of a line


def in_pieces(row: dict) -> list[str]:
    """The row as one JSON line, or as "row 1/3: ..." lines where it is longer than the log prints. No piece ends at a space."""
    said, out = json.dumps(row, ensure_ascii=False), []
    while len(said) > PIECE:
        cut = PIECE
        while said[cut - 1].isspace() or said[cut].isspace():
            cut -= 1
        out.append(said[:cut])
        said = said[cut:]
    out.append(said)
    return out if len(out) == 1 else ["row %d/%d: %s" % (i, len(out), x) for i, x in enumerate(out, 1)]


def read(reader, target: dict) -> tuple[dict, dict | None]:
    """(what each address answered, the course's row or None)."""
    got = fetch(reader, target)
    data = got.pop("data", None)
    if data is None:
        return got, None
    row = outline_row(reader, {**target, "original": got.get("opens") or target["original"]}, data)
    if got.get("copy"):
        row = marks(row, got["copy"], got["gone_status"], datetime.now(timezone.utc).strftime("%Y-%m-%d"))
    return got, row
