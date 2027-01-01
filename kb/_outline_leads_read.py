#!/usr/bin/env python3
"""Cañada College's three-year assessment plans of 2026-29, one PDF a department (S881, January 1, 2027).

The plans list a department's courses and the outcomes it will assess. This opens each once and files the lines that
carry a course code or an outcome, so a person can see whether the plans print the outcomes' words. Every other line is
filed as its length alone, since a plan may name its author. It runs inside kb/_course_outcomes_read.py on a read branch
and is not on main. One reader, robots.txt first, the census's delay, a user agent that names the CPL Initiative."""
from __future__ import annotations

import json
import os
import re
from datetime import datetime, timezone

LIST = "https://canadacollege.edu/assessmentsloplo/assessmentplans.php"
CODE = re.compile(r"\b[A-Z]{2,5}\.?\s?C?\d{2,4}(?:\.\d)?[A-Z]{0,2}\b")
OUTCOME = re.compile(r"\bstudents?\b|\bable to\b|^\W*(?:S?LO|PLO)\b|^\W*\d{0,2}[.)]?\s*(?:analy|appl|assess|calculat|classif|communicat|compar|compos|comput|construct|creat|critic|defin|demonstrat|describ|design|determin|develop|differentiat|discuss|distinguish|evaluat|examin|explain|formulat|gain|graph|identif|illustrat|implement|integrat|interpret|investigat|list|locat|model|model|organiz|perform|plan|practic|prepar|present|produc|propos|read|recogniz|research|select|solv|speak|summariz|synthesi|understand|use|utiliz|write)", re.I)
PERSON = re.compile(r"@|coordinator|contact|prepared by|submitted by|completed by|faculty|professor|\bdean\b|\bDr\.|\bname\b", re.I)
REFUSED = ("robots_disallow", "challenge", "blocked", "login", "signin", "skipped_listed")


def refused(page: dict) -> bool:
    return page.get("status") in (401, 403, 429) or page.get("access") in REFUSED


def shown(line: str) -> str:
    x = " ".join(line.split())
    if x and not PERSON.search(x) and (CODE.search(x) or OUTCOME.search(x)):
        return x
    return "[%d]" % len(x) if x else ""


def main(a, reader, read_pdf, out_root: str) -> int:
    run = os.environ.get("GITHUB_RUN_ID", "local")
    out_dir = os.path.join(out_root, "trial_%s" % run)
    os.makedirs(out_dir, exist_ok=True)
    got = reader.load(LIST)
    print(got.get("status"), got.get("access"), LIST, flush=True)
    links = []
    for ln in got.get("links") or []:
        href = (ln.get("href") or "").split("#")[0]
        if "/assessmentsloplo/docs/2629/" in href and href.lower().endswith(".pdf") and href not in links:
            links.append(href)
    plans = []
    for url in [] if refused(got) else links:
        pdf = read_pdf(reader, url, {})
        pages = pdf.get("pages") or []
        lines = [x for p in pages for x in p.split("\n") if x.strip()]
        plans.append({"url": url, "status": pdf.get("status"), "access": pdf.get("access"), "pages": len(pages),
                      "lines": len(lines), "codes": len({m.group(0) for x in lines for m in CODE.finditer(x)}),
                      "say_able_to": sum(1 for x in lines if re.search(r"\bable to\b|students? will", x, re.I)),
                      "text": ["\n".join(y for y in map(shown, p.split("\n")) if y) for p in pages]})
        row = plans[-1]
        print(row["status"], row["access"], url.rsplit("/", 1)[1], row["pages"], "page(s)", row["lines"], "line(s)", row["codes"], "code(s)",
              row["say_able_to"], "say able to", flush=True)
        if refused(pdf):
            break
    with open(os.path.join(out_dir, "plans.json"), "w", encoding="utf-8") as f:
        json.dump({"run": run, "at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "system": "assessment_plans",
                   "loads": reader.loads, "linked": len(links), "plans": plans}, f, indent=1, ensure_ascii=False)
        f.write("\n")
    return 0
