"""One course outline's filed fields from the Internet Archive's copy of it (S881): the college's own parser, on the copy.

For an outline whose college link answers 404 today (docs/reference/blocked_sources.md, step 4). The copy is asked for as
the archive captured it ("id_" after the time), so the parser reads the college's own bytes; the row says which copy.
Nothing else of the page is printed: an outline names the staff who wrote it after its last section."""
from __future__ import annotations

import json

COPY = "https://web.archive.org/web/%sid_/%s"
DROP = ("_text", "_html", "page_words", "page_excerpt")


class _Answer:
    """The archive's answer, as the parser's own request would have given it."""
    status, ok = 200, True

    def __init__(self, data, content_type=""):
        self.data, self.headers = data, {"content-type": content_type}

    def body(self):
        return self.data


class _Once:
    """A reader that hands the bytes over: the robots check and the delay were the archive's own request's."""
    delay, loads = 0, 0

    def __init__(self, data):
        self.answer, self.request = _Answer(data), self

    def _robots_for(self, url):
        return None

    def get(self, url, timeout=None, **more):
        return self.answer


def copy_of(target: dict) -> str | None:
    """The copy's address; None for a page asked at the college's own address."""
    return COPY % (target["capture"], target["original"]) if target.get("capture") else None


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
        import _course_outcomes_word as W
        row = W.read_one(_Once(data), course, R.fingerprint)
        text = row.get("_text") or ""
    else:
        page = R.cor.load_full(reader, copy_of(target) or target["original"])
        body, html_ = page.get("body") or "", R.page_html_of(reader, page)
        row = R.file_row({**course, "status": page.get("status"), "final_url": page.get("final_url"), "access": R.cor.access_of(page), "title_printed": (page.get("title") or "")[:160],
                          "chars": len(body), "html_chars": len(html_), "offered_at": R.offered_at(body), **R.parse_page(html_, body, R.page_system(course["report"]), course["report"])})
        text = body
        if R.needs_page_text(course["report"]):
            text = reader.page.evaluate(R.FULL_BODY_JS) or ""
    rows = [{k: v for k, v in row.items() if k not in DROP}]
    R.settle_row(rows, dict(rows[0], _text=text))
    return {**{k: v for k, v in rows[0].items() if k not in DROP}, "capture": target.get("capture"), "copy": copy_of(target)}


def line(reader, target: dict, data: bytes) -> str:
    return json.dumps(outline_row(reader, target, data), ensure_ascii=False)
