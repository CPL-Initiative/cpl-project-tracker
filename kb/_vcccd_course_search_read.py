#!/usr/bin/env python3
"""Ventura district course outlines: SLOs, objectives and descriptions from the district's own public course search
(S880, issue #4449 section 6).

RULINGS. Sam, 2026-11-30, 2:04 PM PT: COBI keeps hunting for a course outline source at Ventura, Moorpark and Oxnard
(kb/reference/cor_source_rulings.json). Sam, 2026-12-26: "another run at the missing pieces". COBIx's build ask, with
its terms, is on #4449 (2026-12-09).

WHAT IT READS. "Course Outlines of Record" at https://catalog.vcccd.edu/course-search/, a CourseLeaf search page that
asks its own API for a list and then for one course at a time:
  POST /course-search/api/?page=fose&route=search    a list, by college
  POST /course-search/api/?page=fose&route=details   one course's outline
Terms: robots.txt first (it closes /js/, /search/ and /pdf/, never /course-search/), one request at a time, 4 seconds
between requests, the census's user agent, no sign-in. A 401, 403, 429 or a challenge stops the run and is printed.

Usage (runner; a session cannot reach catalog.vcccd.edu):
  python3 kb/_vcccd_course_search_read.py --probe      the page, one list and five outlines, saved as fixtures
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
HOST = "catalog.vcccd.edu"
BASE = "https://" + HOST
PAGE = "/course-search/"
API = "/course-search/api/?page=fose"
SRCDB = "202607"   # Fall 2026, the newest term the page offers
DELAY_S = 4.0
STOP_STATUS = (401, 403, 429)


class Stopped(Exception):
    """The host refused or challenged the reader: the run ends here and says so."""


def _load(name: str, file: str):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


class Reader:
    """robots.txt first, then one request at a time to the course search only."""

    def __init__(self, delay: float = DELAY_S, opener=None, sleep=time.sleep):
        self.delay, self.open, self.sleep = delay, opener or self._urlopen, sleep
        self.census, self.robots, self.calls = _load("program_source_census", "_program_source_census.py"), None, 0

    def _urlopen(self, url: str, body: bytes | None = None):
        headers = {"User-Agent": self.census.UA_SUFFIX, "Accept": "*/*"}
        if body is not None:
            headers["Content-Type"] = "application/x-www-form-urlencoded; charset=UTF-8"
        req = urllib.request.Request(url, data=body, headers=headers, method="POST" if body is not None else "GET")
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return r.status, dict(r.headers), r.read()
        except urllib.error.HTTPError as e:
            return e.code, dict(e.headers or {}), e.read() or b""

    def allowed(self, url: str) -> bool:
        p = urllib.parse.urlparse(url)
        if p.netloc.lower() != HOST or not p.path.startswith(PAGE):
            raise SystemExit("refused: %s is not the public course search" % url)
        if self.robots is None:
            status, headers, body = self.open(BASE + "/robots.txt")
            if self.census.challenge_header({k.lower(): v for k, v in headers.items()}):
                raise Stopped("robots.txt answered a challenge")
            if status not in (200, 404):
                raise Stopped("robots.txt answered HTTP %s" % status)
            self.robots = body.decode("utf-8", "replace") if status == 200 else ""
        return self.census.robots_allows(self.robots or None, url)

    def ask(self, path: str, body: dict | None = None) -> tuple[int | None, bytes]:
        url = BASE + path
        if not self.allowed(url):
            raise Stopped("robots.txt disallows %s" % path)
        data = urllib.parse.quote(json.dumps(body, separators=(",", ":"))).encode() if body is not None else None
        status, raw = None, b""
        for attempt in range(3):
            self.sleep(self.delay * (1 + 2 * attempt))
            self.calls += 1
            try:
                status, headers, raw = self.open(url, data) if data is not None else self.open(url)
            except Exception as exc:
                status, raw = None, str(exc).encode()[:200]
                continue
            waf = self.census.challenge_header({k.lower(): v for k, v in headers.items()})
            if waf or status in STOP_STATUS:
                raise Stopped("%s answered HTTP %s%s" % (path, status, ", a challenge (%s)" % waf if waf else ""))
            if status < 500:
                break
        return status, raw

    def search(self, criteria: list[dict]) -> dict:
        status, raw = self.ask(API + "&route=search", {"other": {"srcdb": SRCDB}, "criteria": criteria})
        return {"status": status, "raw": raw}

    def details(self, key: str, group: str, matched: str | None = None) -> dict:
        status, raw = self.ask(API + "&route=details",
                               {"group": group, "key": key, "srcdb": SRCDB, "matched": matched or key})
        return {"status": status, "raw": raw}


def probe(out: str) -> int:
    """The page, its own script, two lists and five outlines, saved raw for the parser to be built on."""
    os.makedirs(out, exist_ok=True)
    r = Reader()

    def keep(name, raw):
        with open(os.path.join(out, name), "wb") as f:
            f.write(raw)

    try:
        status, raw = r.ask(PAGE)
        keep("robots.txt", (r.robots or "").encode())
        keep("page.html", raw)
        html = raw.decode("utf-8", "replace")
        srcs = re.findall(r'<script[^>]+src="([^"]+)"', html)
        print("PAGE %s, %d bytes; scripts %s" % (status, len(raw), srcs))
        for s in srcs:
            path = urllib.parse.urlparse(urllib.parse.urljoin(BASE + PAGE, s))
            if path.netloc == HOST and path.path.startswith(PAGE):
                st, js = r.ask(path.path + ("?" + path.query if path.query else ""))
                text = js.decode("utf-8", "replace")
                hits = [text[max(0, m.start() - 300):m.end() + 300] for m in re.finditer(r"route=", text)][:12]
                keep("script_routes.txt", ("\n=====\n".join(hits)).encode())
                print("SCRIPT %s %s, %d bytes, %d route= hits" % (path.path, st, len(js), len(hits)))
        first = r.search([{"field": "subject", "value": "ACCT"}])
        keep("search_subject_ACCT.json", first["raw"])
        print("SEARCH subject ACCT %s, %d bytes: %s" % (first["status"], len(first["raw"]), first["raw"][:400]))
        by_college = r.search([{"field": "col", "value": "3"}])
        keep("search_col_3.json", by_college["raw"])
        print("SEARCH col 3 %s, %d bytes: %s" % (by_college["status"], len(by_college["raw"]), by_college["raw"][:300]))
        rows = []
        for got in (first, by_college):
            try:
                rows += json.loads(got["raw"].decode("utf-8")).get("results") or []
            except ValueError:
                pass
        want, seen = ("ACCT V01A", "ACCT V01B", "ACCT V02", "ACCT M01", "ACCT R101"), set()
        picks = [x for x in rows if x.get("code") in want] or rows[:3]
        for x in picks:
            if x.get("code") in seen:
                continue
            seen.add(x.get("code"))
            key = "key:%s" % x.get("key")
            got = r.details(key, key)
            name = re.sub(r"\W+", "_", str(x.get("code")))
            keep("detail_%s.json" % name, got["raw"])
            print("DETAIL %s %s, %d bytes: %s" % (x.get("code"), got["status"], len(got["raw"]), got["raw"][:200]))
    except Stopped as stop:
        print("STOPPED: %s" % stop)
        keep("stopped.txt", str(stop).encode())
    print("calls: %d" % r.calls)
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--probe", action="store_true")
    ap.add_argument("--run", default=os.environ.get("GITHUB_RUN_ID", ""))
    a = ap.parse_args(argv)
    if a.probe:
        return probe(os.path.join(HERE, "course_outcomes", "vcccd_probe"))
    return 2


if __name__ == "__main__":
    sys.exit(main())
