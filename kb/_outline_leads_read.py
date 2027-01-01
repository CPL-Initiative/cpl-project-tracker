#!/usr/bin/env python3
"""A short look at the pages where Cañada and Skyline could print their courses' outcomes (S881, January 1, 2027).

Neither college has a public outline route on file: the district's outline search is closed by robots.txt for the whole
host (kb/reference/blocked_hosts.json), and it is not asked here. Cañada's assessment office lists reports that set each
course's outcomes beside its program's, and Skyline's lists plans by department. This reads those list pages once each
and files their links, then opens a few of the PDF reports they link and files the text of Cañada's. It runs inside
kb/_course_outcomes_read.py on a read branch and is not on main.

One reader, robots.txt first, the census's delay before each load, a user agent that names the CPL Initiative. A host
that refuses, asks for a sign-in or answers a challenge is asked nothing more. No page text is filed, since the pages
name staff; a line of a report that could name a person is left out."""
from __future__ import annotations

import json
import os
import re
import urllib.parse
from datetime import datetime, timezone

LISTS = [
    "https://canadacollege.edu/assessmentsloplo/plos.php",
    "https://canadacollege.edu/assessmentsloplo/",
    "https://canadacollege.edu/programreview/slo_pr.php",
    "https://canadacollege.edu/transfercenter/articulation.php",
    "https://canadacollege.edu/curriculum-committee/",
    "https://skylinecollege.edu/sloac/pslos.php",
    "https://skylinecollege.edu/sloac/index.php",
    "https://skylinecollege.edu/sloac/deptthreeyearassessmentplans.php",
    "https://skylinecollege.edu/curriculumcommittee/resources.php",
    "https://skylinecollege.edu/curriculumcommittee/",
]
WORDS = re.compile(r"align|outline|outcome|\bslo|\bplo|\bilo|curric|course|assess", re.I)
NEVER = re.compile(r"^(?:mailto|tel|javascript):|/directory|facebook|twitter|instagram|youtube", re.I)
PERSON = re.compile(r"@|coordinator|contact|prepared by|submitted by|faculty|professor|instructor:|\bdean\b", re.I)
CODE = re.compile(r"\b[A-Z]{2,5}\.?\s?\d{2,3}[A-Z]{0,2}\b")
SAYS = re.compile(r"\bable to\b|\bstudents? will\b", re.I)
REFUSED = ("robots_disallow", "challenge", "blocked", "login", "signin", "skipped_listed")


def kept_links(links: list[dict]) -> list[dict]:
    out, seen = [], set()
    for ln in links or []:
        href, text = (ln.get("href") or "").split("#")[0], " ".join((ln.get("text") or "").split())
        if not href or href in seen or NEVER.search(href) or not (WORDS.search(href) or WORDS.search(text)):
            continue
        seen.add(href)
        out.append({"href": href, "text": text[:120]})
    return out


def refused(page: dict) -> bool:
    return page.get("status") in (401, 403, 429) or page.get("access") in REFUSED


def main(a, reader, read_pdf, out_root: str) -> int:
    run = os.environ.get("GITHUB_RUN_ID", "local")
    out_dir = os.path.join(out_root, "trial_%s" % run)
    os.makedirs(out_dir, exist_ok=True)
    closed: dict[str, str] = {}
    pages, reports = [], []
    for url in LISTS:
        host = urllib.parse.urlparse(url).netloc
        if host in closed:
            pages.append({"url": url, "not_asked": closed[host]})
            continue
        got = reader.load(url)
        row = {k: got.get(k) for k in ("url", "final_url", "status", "access", "title")}
        row["links_on_page"] = len(got.get("links") or [])
        row["links"] = kept_links(got.get("links"))
        pages.append(row)
        print(row["status"], row["access"], url, "%d of %d links kept" % (len(row["links"]), row["links_on_page"]), flush=True)
        if refused(got):
            closed[host] = "the host answered %s (%s)" % (got.get("status"), got.get("access"))
    linked = [ln["href"] for p in pages for ln in p.get("links") or [] if ".pdf" in ln["href"].lower()]
    canada = list(dict.fromkeys(h for h in linked if "canadacollege.edu" in h and re.search("align", h, re.I)))
    sky = list(dict.fromkeys(h for h in linked if "skylinecollege.edu" in h and re.search("threeyearplans|mapping", h, re.I)))
    n = max(1, a.trial)
    step = max(1, len(canada) // n)
    picks = [("canada", h) for h in canada[::step][:n]] + [("skyline", h) for h in sky[:2]]
    print("alignment reports linked: %d; plans or maps linked at Skyline: %d" % (len(canada), len(sky)), flush=True)
    for who, url in picks:
        host = urllib.parse.urlparse(url).netloc
        if host in closed:
            reports.append({"url": url, "not_asked": closed[host]})
            continue
        got = read_pdf(reader, url, {})
        text = got.get("pages") or []
        lines = [x for page in text for x in page.split("\n") if x.strip()]
        row = {"college": who, "url": url, "status": got.get("status"), "access": got.get("access"), "pages": len(text),
               "lines": len(lines), "course_codes": sorted({m.group(0) for x in lines for m in CODE.finditer(x)})[:80],
               "lines_that_say_able_to": sum(1 for x in lines if SAYS.search(x))}
        reports.append(row)
        print(row["status"], row["access"], url, row["pages"], "page(s)", len(row["course_codes"]), "code(s)", flush=True)
        if got.get("status") in (401, 403, 429) or got.get("access") in REFUSED:
            closed[host] = "the host answered %s (%s)" % (got.get("status"), got.get("access"))
        if who == "canada" and text:
            name = re.sub(r"[^A-Za-z0-9]+", "_", urllib.parse.unquote(url.rsplit("/", 1)[-1])).strip("_") + ".txt"
            kept = "\f".join("\n".join(x for x in page.split("\n") if not PERSON.search(x)) for page in text)
            row["left_out_lines"] = sum(1 for x in lines if PERSON.search(x))
            with open(os.path.join(out_dir, name), "w", encoding="utf-8") as f:
                f.write(kept)
            row["text"] = name
    doc = {"run": run, "at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "system": "outline_leads",
           "loads": reader.loads, "pages": pages, "alignment_reports": canada, "plans_at_skyline": sky, "reports": reports}
    with open(os.path.join(out_dir, "leads.json"), "w", encoding="utf-8") as f:
        json.dump(doc, f, indent=1, ensure_ascii=False)
        f.write("\n")
    print("wrote", out_dir)
    return 0
