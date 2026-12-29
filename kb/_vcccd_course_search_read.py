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

WHAT IT FILES. kb/course_outcomes/vcccd_<college>/read_<run>_p<k>of<n>.json, the shape kb/_course_outcomes_load.py
reads: one row for each course the college's loaded program records name and the search lists, with its SLOs and
objectives as printed, its catalog description, units, control number, C-ID and approval dates, confidence 85 and the
flag source_vcccd_course_search. Struck-out text (CourseLeaf prints an edit's old words) is never read as current, and
a line that reads DELETE, an editor's note, is no objective (kb/_course_outcomes_headings.py; two at Moorpark). The
head names the record courses the search does not list (`gaps`) and counts the listed courses no record names, so
nothing drops silently. A read that a refusal stopped files what it holds and says so (`complete` false).

Usage (runner; a session cannot reach catalog.vcccd.edu):
  python3 kb/_vcccd_course_search_read.py --sample 5                 five courses a college, from different subjects
  python3 kb/_vcccd_course_search_read.py --full --college ventura   every record course the search lists
"""
from __future__ import annotations

import argparse
import importlib.util
import html as htmllib
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser

HERE = os.path.dirname(os.path.abspath(__file__))
HOST = "catalog.vcccd.edu"
BASE = "https://" + HOST
PAGE = "/course-search/"
API = "/course-search/api/?page=fose"
SRCDB = "202607"   # Fall 2026, the newest term the page offers
DELAY_S = 4.0
STOP_STATUS = (401, 403, 429)
FLAG, CONFIDENCE = "source_vcccd_course_search", 85   # COBIx's terms on #4449, section 6
RULING = "Sam, 2026-11-30 2:04 PM PT (keep hunting) and 2026-12-26 (the missing pieces run); terms: #4449 section 6"
# college (the program records' folder) -> the search's college value and the name the outline prints. The code's letter
# (M, R, V) is no test of the college: a common course number (ENGL C1000) and a noncredit course (ESL N100A) carry
# another one. The search sorts by college and each outline names its own.
COLLEGES = {"moorpark": ("1", "Moorpark College"), "oxnard": ("2", "Oxnard College"), "ventura": ("3", "Ventura College")}
NOTHING = re.compile(r"^(n/?a|none|tbd|not applicable|-+|\.+)\.?$", re.I)
LEADING = re.compile(r"^\s*(?:\(?\d{1,2}[.)]|\(?[a-zA-Z][.)]|[\u2022\u25cf\u00b7\u2013*-])\s+")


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


# ── One outline ──────────────────────────────────────────────────────────────
class Items(HTMLParser):
    """The top-level list items of an outline field, each with its sub-items' words behind it; a field with no list is
    split at its paragraphs and line breaks. Words an edit struck out are left out and noted."""

    VOID = ("br", "img", "hr", "input", "wbr", "col")

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.items, self.loose, self.struck, self.lists = [], [], [""], False, 0

    def _cut(self) -> bool:
        return any(s for _, s in self.stack)

    def handle_starttag(self, tag, attrs):
        words = " ".join(v or "" for k, v in attrs if k in ("class", "title", "style")).lower()
        struck = tag in ("del", "s", "strike") or "diffdel" in words or "deleted content" in words \
            or "line-through" in words
        self.struck = self.struck or struck
        if tag in ("ul", "ol"):
            self.lists += 1
        if tag == "li":
            if self.lists <= 1:
                self.items.append({"own": "", "subs": []})
            elif self.items:
                self.items[-1]["subs"].append("")
        elif tag in ("br", "p", "div") and not self.lists:
            self.loose.append("")
        elif tag in ("br", "p", "div"):
            self.handle_data(" ")
        if tag not in self.VOID:
            self.stack.append((tag, struck))

    def handle_endtag(self, tag):
        if tag in ("ul", "ol") and self.lists:
            self.lists -= 1
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        if self._cut():
            return
        if self.lists and self.items:
            it = self.items[-1]
            if self.lists > 1 and it["subs"]:
                it["subs"][-1] += data
            else:
                it["own"] += data
        elif not self.lists:
            self.loose[-1] += data


def tidy(s: str) -> str:
    s = " ".join(htmllib.unescape(s or "").replace("\u200b", "").split())
    return LEADING.sub("", s).strip()


def items_of(field: str | None) -> dict:
    """{"items", "lead", "struck"}: a field's outcomes or objectives as printed."""
    p = Items()
    p.feed(str(field or ""))
    p.close()
    lead = None
    if p.items:
        tops = [(tidy(x["own"]), [y for y in (tidy(s) for s in x["subs"]) if y]) for x in p.items]
        if len(tops) == 1 and len(tops[0][1]) > 1:
            lead, out = tops[0][0] or None, tops[0][1]
        else:
            out = [(own + (" " if own else "") + "; ".join(subs)).strip() if subs else own for own, subs in tops]
        before = tidy(" ".join(p.loose))
        lead = lead or (before or None)
    else:
        out = [tidy(x) for x in p.loose]
    return {"items": [x for x in out if x and not NOTHING.match(x)], "lead": lead, "struck": p.struck}


def text_of(field: str | None) -> str | None:
    p = Items()
    p.feed(str(field or ""))
    p.close()
    words = p.loose + [w for it in p.items for w in [it["own"]] + it["subs"]]
    return tidy(" ".join(words)) or None


def date_of(s: str | None) -> str | None:
    """A printed date; the form's own placeholder (MM/DD/YYYY) and N/A are none."""
    return s.strip() if re.fullmatch(r"\s*\d{1,2}/\d{1,2}/\d{2,4}\s*", s or "") else None


def row_of(listed: dict, status, d: dict | None, slug: str, code: str, key: str | None, S) -> dict:
    d = d or {}
    slo, obj = items_of(d.get("student_learning_outcomes")), items_of(d.get("course_objectives"))
    units = [x for x in (d.get("cb07"), d.get("cb06")) if x]
    college = COLLEGES[slug][1]
    flags, note = [FLAG], None
    if slo["struck"] or obj["struck"]:
        flags.append("outline_prints_struck_text")
    if status != 200 or not d:
        note = "the outline answered HTTP %s" % status
    elif not slo["items"]:
        note = "the outline prints no student learning outcome"
    subject = str(listed.get("code") or "").split(" ")[0]
    return {"code": code, "code_printed": listed.get("code"), "course_key": key, "title": tidy(d.get("title") or listed.get("title")),
            "report": "%s%s?srcdb=%s&subject=%s#%s" % (BASE, PAGE, SRCDB, urllib.parse.quote(subject),
                                                      str(listed.get("code") or "").replace(" ", "-")),
            "status": status, "source_kind": "course_outline", "heading": "Student Learning Outcomes", "lead": slo["lead"],
            "outcomes": slo["items"], "shape": "list" if len(slo["items"]) > 1 else ("paragraph" if slo["items"] else "none"),
            "fingerprint": S.fingerprint(slo["items"]) if slo["items"] else None, "maps_to": None,
            "objectives": obj["items"], "objectives_heading": "Course Objectives", "objectives_lead": obj["lead"],
            "objectives_fingerprint": S.fingerprint(obj["items"]) if obj["items"] else None,
            "named_by": [slug], "college": college, "match": "code", "confidence": CONFIDENCE, "flags": flags,
            "why_none": None if status == 200 and d.get("college") in (None, "", college) else
            ("the outline names %s" % d.get("college") if status == 200 else note), "note": note,
            "description": text_of(d.get("description")), "control_number": d.get("control_number") or None,
            "start_term": d.get("start_term") or None, "credit_type": d.get("credit_type") or None,
            "units": units, "cid_printed": tidy(d.get("c_id_cim") or "") or None,
            "approved": {"curriculum_committee": date_of(d.get("curriculum_committee2")), "cccco": date_of(d.get("cccco"))}}


WITHHELD = "line_withheld_by_privacy_check"


def withhold(rows: list[dict], S) -> list[tuple[str, int]]:
    """Takes out each line the shared privacy check (person_free) refuses, and flags its row, so one line never costs a
    college's read (S880: run 52112888985 lost 853 Moorpark pages to "... presented by the instructor:", a sentence the
    check reads as a schedule label). The check itself is unchanged: a line it refuses is never filed, and the log
    names the course and the count, never the words. Returns [(course, lines withheld)]."""
    out = []
    for row in rows:
        taken = 0
        for field in ("outcomes", "objectives"):
            keep = []
            for x in row.get(field) or []:
                try:
                    S.person_free([{"code_printed": row.get("code_printed"), field: [x]}])
                    keep.append(x)
                except SystemExit:
                    taken += 1
            if len(keep) != len(row.get(field) or []):
                row[field] = keep
                row["fingerprint" if field == "outcomes" else "objectives_fingerprint"] = S.fingerprint(keep) if keep else None
        if taken:
            row["shape"] = "list" if len(row["outcomes"]) > 1 else ("paragraph" if row["outcomes"] else "none")
            row["flags"] = row["flags"] + [WITHHELD]
            out.append((row.get("code_printed"), taken))
    return out


def spread(keys: list[str], n: int) -> list[str]:
    """n courses from different subjects, evenly through the list."""
    first = {}
    for k in keys:
        first.setdefault(k.split(" ")[0], k)
    firsts = list(first.values())
    return [firsts[int(i * len(firsts) / n)] for i in range(min(n, len(firsts)))]


def read_college(reader: Reader, slug: str, run: str, sample: int | None, out_root: str) -> dict:
    S = _load("simple_syllabus_read", "_simple_syllabus_read.py")
    value = COLLEGES[slug][0]
    got = reader.search([{"field": "col", "value": value}])
    listed = json.loads(got["raw"].decode("utf-8")).get("results") or [] if got["status"] == 200 else []
    listed = [x for x in listed if x.get("code") and x.get("key")]
    record_raw = {}
    for c in S.record_codes(slug):
        r = S.course_key.raw_key(c.replace("&", ""))
        if r:
            record_raw.setdefault(r, c)
    by_raw = {S.course_key.raw_key(x["code"].replace("&", "")): x for x in listed}
    join = S.Join(record_raw, set(k for k in by_raw if k))
    wanted = {x["code"]: (x, raw) for raw, x in sorted(by_raw.items(), key=lambda p: str(p[1]["code"])) if raw and join.record(raw)}
    ask = spread(list(wanted), sample) if sample else list(wanted)
    rows, stopped = [], None
    for i, code in enumerate(ask, 1):
        x, raw = wanted[code]
        k = "key:%s" % x["key"]
        try:
            d = reader.details(k, k)
        except Stopped as stop:
            stopped = str(stop)
            break
        try:
            body = json.loads(d["raw"].decode("utf-8")) if d["status"] == 200 else None
        except ValueError:
            body = None
        rows.append(row_of(x, d["status"], body, slug, join.record(raw), join.key(raw), S))
        if i % 100 == 0:
            print("%s: read %d of %d" % (slug, i, len(ask)), flush=True)
    gaps = S.gaps_of(record_raw, join, {raw: 1 for _, raw in wanted.values()})
    head = {"run": run, "road": "vcccd_course_search", "host": BASE, "system": "courseleaf_course_search",
            "source_kind": "course_outline", "slugs": slug, "collects": ["slo", "objective"], "ruling": RULING,
            "confidence": CONFIDENCE, "flag": FLAG, "term": SRCDB, "listed": len(listed), "asked": len(ask),
            "listed_not_in_records": len(listed) - len(wanted), "active_courses": len(record_raw),
            "gaps": {"count": len(gaps), "why": "record courses the district's search does not list", "codes": gaps}}
    if sample:
        head["trial"] = sample
    if stopped:
        head["stopped"] = stopped
    held = withhold(rows, S)
    if held:
        head["withheld"] = {"why": "the shared privacy check refused the line", "lines": sum(n for _, n in held),
                            "courses": [c for c, _ in held]}
        print("%s: %d line(s) withheld by the privacy check, at %s" % (slug, head["withheld"]["lines"], ", ".join(
            str(c) for c, _ in held)), flush=True)
    # An editor's note (DELETE), and every other line the shared rule names, is no outcome; the row records each one.
    settle_lists = _load("course_outcomes_headings", "_course_outcomes_headings.py").settle_lists
    rows = [settle_lists(r) for r in rows]
    if rows:
        folder = os.path.join(out_root, "vcccd_%s%s" % (slug, "_trial" if sample else ""))
        for path in S.file_read(run, rows, head, folder):
            if stopped:
                obj = json.load(open(path))
                obj["complete"] = False
                with open(path, "w") as f:
                    json.dump(obj, f, indent=1, ensure_ascii=False)
                    f.write("\n")
    s = {"college": slug, "listed": len(listed), "in_records": len(wanted), "asked": len(ask), "read": len(rows),
         "with_slos": sum(1 for r in rows if r["outcomes"]), "with_objectives": sum(1 for r in rows if r["objectives"]),
         "with_description": sum(1 for r in rows if r["description"]), "gaps": len(gaps), "stopped": stopped}
    print("RESULT %s" % json.dumps(s), flush=True)
    if sample:
        for r in rows:
            print("SAMPLE %s | %s | SLO %d | objectives %d | units %s | %s | approved %s | %s" % (
                r["code_printed"], r["title"][:40], len(r["outcomes"]), len(r["objectives"]), "-".join(r["units"]),
                r["start_term"], r["approved"]["curriculum_committee"], (r["outcomes"] or ["none"])[0][:70]), flush=True)
    return s


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--sample", type=int, metavar="N")
    g.add_argument("--full", action="store_true")
    ap.add_argument("--college", choices=sorted(COLLEGES), help="one college; default all three, one after another")
    ap.add_argument("--run", default=os.environ.get("GITHUB_RUN_ID", ""))
    a = ap.parse_args(argv)
    if not re.fullmatch(r"\d{6,}", a.run or ""):
        raise SystemExit("a numeric run id of 6 or more digits is required (course_outcomes.read_run is bigint)")
    reader, out_root = Reader(), os.path.join(HERE, "course_outcomes")
    for slug in ([a.college] if a.college else sorted(COLLEGES)):
        try:
            s = read_college(reader, slug, a.run, a.sample, out_root)
        except Stopped as stop:
            print("STOPPED %s: %s" % (slug, stop), flush=True)
            break
        if s["stopped"]:
            print("STOPPED %s: %s; no further college is asked" % (slug, s["stopped"]), flush=True)
            break
    print("requests: %d" % reader.calls)
    return 0


if __name__ == "__main__":
    sys.exit(main())
