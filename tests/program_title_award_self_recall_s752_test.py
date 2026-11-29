#!/usr/bin/env python3
"""Self-recall of the title-and-award check on held answers (S752 second reader, finding 1; the S652 rule: a new
matcher ships only after a self-recall on held answers, its right and wrong counts reported).

WHY. Conversions 7 and 8 of Sam's no-hard-gates ruling (2026-11-28, r-no-hard-gates-confidence-bars-sam-2026-11-28)
keep a record that places none of its list, or file a near miss short on its listed share, only where the page is
the program's own by its title and award (kb/_program_confidence_bar.py title_award_match). The first check passed
award 1 with every title word, which does not tell a program's page from a related one: 27 committed records that
place none of their list loaded at bar 10, most on a page another program at the college holds (Fullerton's
Technical Theatre 18750 on Advanced Technical Theatre's page). The check now refuses a page another program's
source holds and asks the heading for the title exactly.

THE HELD ANSWERS, all from the committed files (kb/program_requirements_college/*/sources.json and records/):
  right  each site-page source whose record places its list (coverage passes) on a page no other source at the
         college holds: the program's own page. The check should pass it (recall).
  wrong  each such page offered to every other program at the college that the old rule passed on it (label award 1,
         every title word, kb/_program_requirements_college.py label_score), less a program the state lists twice
         under one title and award. The check should refuse it.
A record that places none of its list is judged as the load judges it (B.refusal with the college's held pages).

Run from repo root: python3 tests/program_title_award_self_recall_s752_test.py
"""
import glob
import json
import os
import re
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_confidence_bar as B  # noqa: E402
import _program_requirements_college as C  # noqa: E402
import _program_requirements_pilot as P  # noqa: E402
import _program_requirements_score as S  # noqa: E402

checks, failures = [0], []


def check(cond, msg):
    checks[0] += 1
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        failures.append(msg)


def site(s):
    so = s.get("source") if isinstance(s.get("source"), dict) else None
    return so if so and so.get("url") and isinstance(so.get("label"), dict) and \
        s.get("method") not in ("pdf_pages", "catalog_lookup") else None


def page_words(so):
    path = urllib.parse.unquote(urllib.parse.urlparse(so.get("url") or "").path).replace("-", " ")
    return set(re.findall(r"[a-z0-9]+", " ".join([so.get("h1") or "", so.get("title") or "", path]).lower()))


right = own = wrong = offered = wrong_heading_alone = 0
shared_n = shared_pass = 0
loads, refused_pn = [], 0
for folder in sorted(glob.glob(os.path.join(C.COLLEGE_DIR, "*", ""))):
    try:
        srcs = [e for e in json.load(open(os.path.join(folder, "sources.json"))) if isinstance(e, dict)]
    except (OSError, ValueError):
        continue
    held = B.held_pages(srcs)
    slug = os.path.basename(os.path.dirname(folder))
    recs = {}
    for s in srcs:
        try:
            recs[s["control_number"]] = json.load(open(os.path.join(folder, "records", s["control_number"] + ".json")))
        except (OSError, ValueError, KeyError):
            pass
    for s in srcs:
        so = s.get("source") if isinstance(s.get("source"), dict) else {}
        if so.get("url") and len(held.get(B.page_key(so["url"]), ())) > 1:
            shared_n += 1
            shared_pass += bool(B.title_award_match(s, held))
        rec = recs.get(s.get("control_number"))
        if rec and S.places_none(rec.get("score")):
            if B.refusal(rec, s, held) is None:
                loads.append("%s %s" % (slug, s["control_number"]))
            else:
                refused_pn += 1
    owns = []
    for s in srcs:
        so = site(s)
        cov = ((recs.get(s.get("control_number")) or {}).get("score") or {}).get("coverage") or {}
        if so and cov.get("pass") is True and cov.get("listed") and len(held.get(B.page_key(so["url"]), ())) == 1:
            owns.append(s)
    for s in owns:
        own += 1
        right += bool(B.title_award_match(s, held))
        words = page_words(s["source"])
        key = (frozenset(P.title_tokens(s.get("title") or "")), P.award_kind(s.get("award")))
        for o in srcs:
            if o.get("control_number") == s["control_number"] or not o.get("title"):
                continue
            if (frozenset(P.title_tokens(o["title"])), P.award_kind(o.get("award"))) == key:
                continue    # the state lists one program twice: no title check tells the two apart
            if not set(P.title_tokens(o["title"])) <= words:
                continue
            pg = {"url": s["source"]["url"], "h1": s["source"].get("h1"), "title": s["source"].get("title")}
            a, t = C.label_score(pg, {"title": o["title"], "award": o.get("award")})
            if a != 1 or t < 0.99:
                continue
            pair = dict(s, control_number=o["control_number"], title=o["title"], award=o.get("award"),
                        source=dict(s["source"], label={"award": a, "title": t}))
            offered += 1
            wrong += bool(B.title_award_match(pair, held))
            wrong_heading_alone += bool(B.title_award_match(pair))

print("self-recall on held answers: own pages right %d of %d (%.1f%%); another program's page wrong %d of %d "
      "(heading alone, no held pages: %d)" % (right, own, 100.0 * right / max(own, 1), wrong, offered,
                                               wrong_heading_alone))
print("records placing none of their list: %d load, %d refused; shared-page sources passing: %d of %d"
      % (len(loads), refused_pn, shared_pass, shared_n))
check(own > 10000 and offered > 2000, "the held answers are the committed files whole: %d own, %d offered"
      % (own, offered))
check(wrong == 0, "no program passes on another program's own page once the college's held pages are read")
check(wrong_heading_alone <= 0.03 * offered,
      "the exact heading alone refuses all but a few of the pages the old rule passed: %d of %d"
      % (wrong_heading_alone, offered))
check(right >= 0.70 * own, "the check keeps most of the programs' own pages: %d of %d" % (right, own))
check(shared_pass == 0, "no source on a page another program's source holds passes")
NAMED = ["fullerton 18750", "allan_hancock 42208", "grossmont 21402", "sacramento_city 30620", "mission 30680",
         "los_angeles_valley 02967", "long_beach_city 11314", "mt_san_antonio 38084", "mt_san_antonio 39517",
         "gavilan 21290"]
check(not set(NAMED) & set(loads), "every record the second reader named as another program's page scores 0")
check(len(loads) <= 10, "records placing none of their list that load: %d (the old check: 27): %s"
      % (len(loads), loads))

print("\n%d checks, %d failures" % (checks[0], len(failures)))
sys.exit(1 if failures else 0)
