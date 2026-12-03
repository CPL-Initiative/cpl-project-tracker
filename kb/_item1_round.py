#!/usr/bin/env python3
"""The Programs lightning round, item 1: Sam's sort of the 719 page-not-found programs, filed (S765, 2026-12-02).

    python3 kb/_item1_round.py              # write the round's files that exist (a, b, c)
    python3 kb/_item1_round.py --write a    # write one bucket's file (a, b or c)
    python3 kb/_item1_round.py --check      # exit 1 when a committed file is stale
    python3 kb/_item1_round.py --preread-sql   # the live rows of the 719, one SELECT returning one JSON value

THE SORT. kb/reference/programs/item1_sort_20261202.csv (with its .md), committed as Sam shared it: one row per
program, a free full-text and sitemap check from outside the harvest, bucket a (a candidate page, 380), b (the
college's listing was read whole and nothing matched: on the CO curriculum inventory only, 134) or c (the host blocked
the sort's own reader, 205). The plan (handoff 765 item 2, ruled):

  a  The 59 at confidence 85 or more are pinned to their page (verdict EXACT: no factor, the record's own scores set
     its bar). The 321 at 50 to 84 are pinned too, verdict UNCERTAIN: the record carries the sort's confidence as its
     item1_candidate factor and the flag item1_candidate_uncertain. A pin is a site_pages pin the capture reads and
     binds only where the page's heading names the program (kb/_program_requirements_college.py site_pinned); a paid
     read then files the record. Three kinds of row take no pin and are kept, each named with its reason:
       other_college_page  the page sits in another college's section of a district catalog (catalog.cccd.edu serves
                           Coastline, Golden West and Orange Coast; catalog.vcccd.edu Moorpark, Oxnard, Ventura): a
                           heading there can print the program's title and award and still be the other college's;
       pdf_page_candidate  a page of a whole-catalog PDF: the PDF route binds a page range (pdf_pages, with its
                           through and until), never a site pin, so the row names the page for that route;
       page_held           the page is another program's filed source at the college (sources.json), the holder
                           named, as the blocked-120 round does;
       weak_heading        at confidence 60 or below the page's heading shares no distinctive word with the title,
                           or COBIx read the page by hand and found another program's (review of #4094).
     Each held action has one hunt row in kb/reference/area_hunt_seeds.json (owner Programs, recheck 2026-12-09),
     written here with the short-listing colleges' row (bucket c's code S), so kb/_collect_hunts.py lists them.
  b  Flagged coci_only_not_in_catalog ("active on the CO curriculum inventory but not in the current college catalog"),
     the 385 round's mechanism (kb/_program_confidence_bar.py not_in_catalog_round, letter D, bar 20): a flag and a
     low bar on the census gap row, never a status; the program stays Active and in the gap.
  c  Hunt rows in kb/_collect_hunts.py's seed shape, one a college, owner Sky, recheck 2026-12-09. Before filing, each
     college was matched against the harvest's own committed capture of its catalog (capture.json, sources.json): the
     harvest read every one of these catalogs (a plain read, or the hand-fetched copies COBIx posted on #3510), so a
     row names what the capture found for the programs, not a host block. The sort's short-listing colleges (code S:
     Irvine Valley, Feather River, San Bernardino Valley) take no per-college row; one statewide short-listing hunt
     row names them.

Nothing here writes a table or dispatches a run. Guard: tests/item1_round_test.py.
"""
from __future__ import annotations

import csv
import json
import os
import re
import sys
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)

CSV = os.path.join(HERE, "reference", "programs", "item1_sort_20261202.csv")
OUT_A = os.path.join(HERE, "reference", "programs", "item1_round_a_2026-12-02.json")
OUT_B = os.path.join(HERE, "reference", "item1_round_b_2026-12-02.json")
OUT_C = os.path.join(HERE, "reference", "item1_hunt_rows_2026-12-02.json")
OUTS = {"a": OUT_A, "b": OUT_B, "c": OUT_C}
COLLEGE_DIR = os.path.join(HERE, "program_requirements_college")
ROUND_ID = "item1-2026-12-02"
SORT = "kb/reference/programs/item1_sort_20261202.csv"
PROVENANCE = {
    "who": "Sam's sort of the 719 page-not-found programs (a free full-text and sitemap check, plain public GETs, "
           "robots.txt first), committed as he shared it (S765); filed by the S765 worker",
    "when": "2026-12-02",
    "plan": "handoff 765 item 2: a pins the 59 at 85+ and loads the 321 at 50-84 flagged uncertain with their "
            "confidence; b flagged coci_only_not_in_catalog; c hunt rows, recheck 2026-12-09",
}
HIGH = 85
UNCERTAIN_FLAG = "item1_candidate_uncertain"
COCI_ONLY_FLAG = "coci_only_not_in_catalog"
COCI_ONLY_LETTER = "D"
RECHECK = "2026-12-09"

# A district catalog that holds several colleges under one host: the first path segment names the college.
DISTRICT_SECTIONS = {
    "catalog.cccd.edu": {"Coastline Community College": "coastline", "Golden West College": "golden-west",
                         "Orange Coast College": "orange-coast"},
    "catalog.vcccd.edu": {"Moorpark College": "moorpark", "Oxnard College": "oxnard", "Ventura College": "ventura"},
}


def slug_of(college: str) -> str:
    """As kb/_program_requirements_college.py slug_of names a college's folder."""
    return re.sub(r"[^a-z0-9]+", "_", college.lower().replace(" college", "")).strip("_")


def page_key(url: str | None) -> str:
    """An address as a pin compares it (kb/_program_requirements_college.py _page_key), less an Acalog &print."""
    u = urllib.parse.urlparse((url or "").split("&print")[0])
    return "%s://%s%s%s" % (u.scheme, (u.hostname or "").lower(), u.path.rstrip("/"), "?" + u.query if u.query else "")


def read_csv(path: str = CSV) -> list[dict]:
    with open(path, newline="", encoding="utf-8") as fh:
        return list(csv.DictReader(fh))


def _json(path: str, default=None):
    try:
        with open(path, encoding="utf-8") as fh:
            return json.load(fh)
    except (OSError, ValueError):
        return default


def filed_sources(slug: str) -> dict:
    """{page key: {control numbers}} of the programs whose filed source is that page at the college."""
    out: dict = {}
    for s in _json(os.path.join(COLLEGE_DIR, slug, "sources.json"), []) or []:
        src = s.get("source") if isinstance(s.get("source"), dict) else {}
        if src.get("url"):
            out.setdefault(page_key(src["url"]), set()).add(str(s.get("control_number")))
    return out


def other_college(college: str, url: str) -> str | None:
    u = urllib.parse.urlparse(url)
    sections = DISTRICT_SECTIONS.get((u.hostname or "").lower())
    if not sections or college not in sections:
        return None
    seg = u.path.strip("/").split("/")[0]
    if seg == sections[college]:
        return None
    owner = next((c for c, s in sections.items() if s == seg), seg)
    return "the page is in %s's section of the district catalog (%s/%s/), not %s's" % (owner, u.hostname, seg,
                                                                                      college)


def _int(v) -> int:
    try:
        return int(float(v))
    except (TypeError, ValueError):
        return 0


def _base(r: dict) -> dict:
    return {"college": r["college"], "slug": slug_of(r["college"]), "cn": r["cn"].strip(), "title": r["title"],
            "award": r["award"], "platform": r["platform"], "item_group": r["item_group"].split(",")[0].strip(),
            "mids": _int(r["mids"]), "est_mids": _int(r["est_mids"])}


# ── bucket a ─────────────────────────────────────────────────────────────
# COBIx's review of #4094 (comment 7360780518, 2026-12-02, non-blocking item 1): a pin at confidence 60 or below whose
# page heading shares no word with the program's title names another program's page, and a paid read spends about
# $0.07 on its refusal. Those take no pin (weak_heading). Three more he read by hand name another program's page at a
# higher score or with a shared word (the Computer Science page for Science; the Education area page for the GED).
WEAK_CONF = 60
NAMED_WRONG_PAGE = {
    ("santa_ana", "04264"): "COBIx read the page (review of #4094, 2026-12-02): it is the Computer Science A.S.-T page, "
                            "not Science's",
    ("pasadena_city", "33410"): "COBIx read the page (review of #4094, 2026-12-02): it is the Education area page, "
                                "not the General Education Diploma's",
    ("pasadena_city", "33411"): "COBIx read the page (review of #4094, 2026-12-02): it is the Education area page, "
                                "not the bilingual General Education Diploma's",
}
STOP = {"a", "an", "and", "the", "of", "in", "for", "to", "with", "on", "at", "or", "aa", "as", "ast", "aat", "ba",
        "bs", "degree", "degrees", "certificate", "certificates", "achievement", "completion", "competency",
        "proficiency", "transfer", "associate", "cert", "program", "programs", "noncredit", "credit", "ccp", "career",
        "preparation", "skills", "level", "i", "ii", "iii", "t", "s"}


def heading_of(evidence: str) -> str | None:
    """The candidate page's heading as the sort recorded it: its 'page heading', else the index entry it matched."""
    m = re.search(r'page heading "([^"]*)"', evidence or "") or re.search(r'entry "([^"]*)"', evidence or "") \
        or re.search(r'line "([^"]*)"', evidence or "")
    return m.group(1).strip() if m else None


def _words(s: str) -> set[str]:
    s = re.sub(r"associate (in|of) (arts|science)", " ", (s or "").lower())
    return {w for w in re.findall(r"[a-z0-9]+", s) if w not in STOP}


# Words too general to say which program a heading names ("Basic Firefighter" and "Basic Woodworking" share "basic").
GENERIC = {"basic", "science", "sciences", "studies", "general", "technology", "technician", "applied",
           "introduction", "advanced", "intermediate", "beginning", "fundamentals", "foundations", "professional"}


def shares_title_word(title: str, heading: str) -> bool:
    """The heading shares a word with the title that says which program it is (a generic word counts only where the
    title has nothing else)."""
    t, h = _words(title), _words(heading)
    distinct = t - GENERIC
    return bool((distinct or t) & h)


def build_a(rows: list[dict]) -> dict:
    out, held_cache = [], {}
    for r in rows:
        if r["bucket"] != "a":
            continue
        e = _base(r)
        conf = _int(r["conf"])
        e.update(confidence=conf, url=r["url"], evidence=r["evidence"],
                 verdict="EXACT" if conf >= HIGH else "UNCERTAIN")
        if conf < HIGH:
            e["bar"] = conf
            e["flag"] = UNCERTAIN_FLAG
        if e["slug"] not in held_cache:
            held_cache[e["slug"]] = filed_sources(e["slug"])
        holders = held_cache[e["slug"]].get(page_key(r["url"]), set()) - {e["cn"]}
        why_other = other_college(r["college"], r["url"])
        if why_other:
            e["action"], e["why_no_pin"] = "other_college_page", why_other
        elif ".pdf" in r["url"].lower():
            m = re.search(r"#page=(\d+)", r["url"])
            e["action"] = "pdf_page_candidate"
            e["pdf_page"] = int(m.group(1)) if m else None
            e["why_no_pin"] = ("a page of a whole-catalog PDF: the PDF route binds a page range (pdf_pages, with its "
                               "through and until), never a site pin")
        elif holders:
            e["action"], e["page_holder"] = "page_held", sorted(holders)[0]
            e["why_no_pin"] = ("the page is program %s's filed source at the college (often a sister award): no "
                               "pin, the holder named; the row is kept with its bar and flag" % e["page_holder"])
        elif (e["slug"], e["cn"]) in NAMED_WRONG_PAGE:
            e["action"], e["why_no_pin"] = "weak_heading", NAMED_WRONG_PAGE[(e["slug"], e["cn"])]
        elif conf <= WEAK_CONF and not shares_title_word(r["title"], heading_of(r["evidence"]) or ""):
            e["action"] = "weak_heading"
            e["why_no_pin"] = ("the page's heading %r shares no distinctive word with the program's title, at confidence "
                               "%d (60 or below): the heading names another program, so a read would be refused"
                               % (heading_of(r["evidence"]), conf))
        else:
            e["action"] = "pin"
            e["pin"] = pin_of(e)
        out.append(e)
    shared: dict = {}
    for e in out:
        if e["action"] == "pin":
            shared.setdefault((e["slug"], page_key(e["url"])), []).append(e["cn"])
    for e in out:
        if e["action"] == "pin":
            others = [cn for cn in shared[(e["slug"], page_key(e["url"]))] if cn != e["cn"]]
            if others:
                e["shares_page_with"] = others
    return {"round": ROUND_ID, "bucket": "a", "source": SORT, "provenance": PROVENANCE,
            "bars": {"EXACT": "no factor: the record's own scores set it (confidence %d or more)" % HIGH,
                     "UNCERTAIN": "the sort's confidence (50-84) as the item1_candidate factor, flagged %s"
                                  % UNCERTAIN_FLAG},
            "totals": _count(out, "verdict"), "actions": _count(out, "action"),
            "pins": sum(e["action"] == "pin" for e in out),
            "pins_sharing_a_page": sum(bool(e.get("shares_page_with")) for e in out),
            "paid_read": paid_read(out), "programs": out}


def pin_of(e: dict) -> dict:
    words = ("%s %s %s: a candidate page from Sam's item 1 sort (%s, confidence %d; %s)."
             % (e["title"], e["award"].split(" requiring")[0].split(":")[0], e["cn"], ROUND_ID, e["confidence"],
                e["evidence"][:200]))
    return {"url": e["url"], "evidence": words, "catalog_check": e["verdict"].lower(), "round": ROUND_ID}


RATE = 0.0707      # $ a program, the sort's paid-extract rate
CAP_USD = 30.0     # the conductor's stop line for this read ($26.87 expected)


def paid_read(programs: list[dict]) -> dict:
    """The paid read's inputs: one program-requirements-college.yml dispatch a college, step read, extract 1, only the
    round's pinned programs at that college (a pinned page binds; a no-closed-list program's page is read and the
    title-and-award lookup can find it there). A row with no pin is not named: nothing would read its page."""
    by: dict = {}
    for e in programs:
        if e["action"] != "pin":
            continue
        by.setdefault(e["college"], []).append(e["cn"])
    est = round(RATE * sum(len(v) for v in by.values()), 2)
    return {"rate_usd": RATE, "programs": sum(len(v) for v in by.values()), "colleges": len(by),
            "estimate_usd": est, "cap_usd": CAP_USD,
            "dispatches": [{"college": c, "only": ",".join(sorted(v)), "programs": len(v),
                            "estimate_usd": round(RATE * len(v), 2)} for c, v in sorted(by.items())]}


# ── bucket b ─────────────────────────────────────────────────────────────
B_BAR = 20
B_WORDS = "active on the CO curriculum inventory but not in the current college catalog"


def build_b(rows: list[dict]) -> dict:
    out = []
    for r in rows:
        if r["bucket"] != "b":
            continue
        e = _base(r)
        e.update(recommendation=COCI_ONLY_LETTER, flag=COCI_ONLY_FLAG, bar=B_BAR,
                 closest=r["url"] or None, closest_score=_int(r["conf"]) or None, evidence=r["evidence"],
                 routes=r["routes"])
        out.append(e)
    return {"round": ROUND_ID, "bucket": "b", "source": SORT, "provenance": PROVENANCE, "label": B_WORDS,
            "flag": COCI_ONLY_FLAG, "letter": COCI_ONLY_LETTER, "bar": B_BAR,
            "rule": "the college's listing was read whole (at least 80% of the programs already read there) and "
                    "nothing scored 50 or more; closest and closest_score name the nearest entry where one was seen",
            "near_misses_40_49": sum(1 for e in out if (e["closest_score"] or 0) >= 40),
            "totals": {"n": len(out), "colleges": len({e["slug"] for e in out})}, "programs": out}


# ── bucket c ─────────────────────────────────────────────────────────────
C_SHORT = {"Irvine Valley College", "Feather River College", "San Bernardino Valley College"}
C_CODES = {   # the sort's .md table: code, catalog link tried
    "Southwestern College": "B", "Grossmont College": "B", "Los Angeles Trade Technical College": "R",
    "West Los Angeles College": "R", "Los Angeles Mission College": "R", "Crafton Hills College": "N",
    "Cerro Coso Community College": "E", "Clovis Community College": "B", "Fullerton College": "B",
    "East Los Angeles College": "R", "Los Angeles Harbor College": "R", "Los Angeles Pierce College": "R",
    "Cañada College": "E", "Ohlone College": "B", "Porterville College": "E", "Los Angeles City College": "R",
    "North Orange Continuing Education": "B", "Los Angeles Valley College": "R", "West Valley College": "E",
    "Los Angeles Southwest College": "R", "Merced College": "N",
}
CODE_WORDS = {"B": "bot check", "R": "LACCD blocks", "E": "robots.txt disallows", "N": "no listing route"}
NEW_ROWS = {"Crafton Hills College", "West Valley College", "Merced College"}   # not on the Page before (the .md)
FIRST_MATCH = ["Southwestern College", "Grossmont College", "Los Angeles Trade Technical College",
               "West Los Angeles College", "Los Angeles Mission College"]


def capture_of(slug: str) -> dict:
    """What the harvest's committed capture says it read: when, how many pages or PDF pages."""
    c = _json(os.path.join(COLLEGE_DIR, slug, "capture.json"), {}) or {}
    pdf = c.get("pdf") if isinstance(c.get("pdf"), dict) else {}
    return {"started": str(c.get("started") or "")[:10] or None, "platform": c.get("platform"),
            "catalog_url": c.get("catalog_url"), "pages_read": c.get("pages_read"),
            "pdf_pages": pdf.get("pages_total"), "pdf_status": pdf.get("status"),
            "not_found": {x.get("control_number"): (x.get("near_miss") or {}).get("why")
                          for x in (c.get("not_found") or []) if isinstance(x, dict)}}


def matched(college: str, cns: list[str]) -> dict:
    """Each program against the college's committed capture and filed sources: how it was filed and why no page."""
    slug = slug_of(college)
    cap = capture_of(slug)
    src = {str(s.get("control_number")): s for s in _json(os.path.join(COLLEGE_DIR, slug, "sources.json"), []) or []}
    out = {"capture": {k: v for k, v in cap.items() if k != "not_found"}, "programs": {}}
    for cn in cns:
        s = src.get(cn) or {}
        method = s.get("method") or "not_in_sources"
        if method == "no_closed_list":
            res = (s.get("catalog_lookup") or {}).get("result") or "not_searched"
            why = "no closed list; the title-and-award lookup's answer: %s" % res
        else:
            why = cap["not_found"].get(cn) or "no page bound in the capture (no near miss recorded)"
        out["programs"][cn] = {"method": method, "why": why}
    return out


def build_c(rows: list[dict]) -> dict:
    by: dict = {}
    for r in rows:
        if r["bucket"] == "c":
            by.setdefault(r["college"], []).append(r)
    hunt, skipped = [], []
    for college, rs in sorted(by.items(), key=lambda kv: (-len(kv[1]), kv[0])):
        cns = sorted(r["cn"].strip() for r in rs)
        if college in C_SHORT:
            skipped.append({"college": college, "programs": len(cns),
                            "why": "a short listing (code S), not a block: Sky's curriQunet or sitemap index work "
                                   "covers it, so it takes no per-college row here; the statewide short-listing "
                                   "hunt row (hunt-programs-item1-short-listing) names it"})
            continue
        m = matched(college, cns)
        cap = m["capture"]
        ncl = [cn for cn, p in m["programs"].items() if p["method"] == "no_closed_list"]
        closed = [cn for cn in cns if cn not in ncl]
        read = ("the harvest's capture of %s read %s" %
                (cap["started"], ("%s pages" % cap["pages_read"]) if cap["pages_read"] else
                 ("the %s-page PDF catalog" % cap["pdf_pages"]) if cap["pdf_pages"] else "the catalog"))
        parts = []
        if ncl:
            parts.append("%d with no closed list the title-and-award lookup has not searched there" % len(ncl))
        if closed:
            parts.append("%d with a closed list no page bound" % len(closed))
        code = C_CODES.get(college, "?")
        mids = sum(_int(r["mids"]) for r in rs)
        est = sum(_int(r["est_mids"]) for r in rs)
        hunt.append({
            "area": "programs", "id": "hunt-programs-item1-%s" % slug_of(college).replace("_", "-"),
            "key": "programs_item1_page_not_found|%s" % slug_of(college), "kind": "programs_item1_page_not_found",
            "college": college,
            "source": "Sam's item 1 sort (%s, bucket c, code %s: %s) against the harvest's committed capture"
                      % (SORT, code, CODE_WORDS.get(code, code)),
            "reason": "%d Active programs with no page found. The sort's own reader was stopped at this host (%s); %s, "
                      "so the catalog is on file: %s." % (len(cns), CODE_WORDS.get(code, code), read, "; ".join(parts)),
            "examples": ["%s %s" % (r["cn"].strip(), r["title"]) for r in sorted(rs, key=lambda r: -_int(r["mids"]))[:3]],
            **({"examples_note": "the row holds one program"} if len(cns) < 2 else {}),
            "found_on": "2026-12-02", "recheck_on": RECHECK, "owner": "Sky",
            "frees": {"n": len(cns), "what": "programs"},
            "actions": ["Paste a URL", "Name a contact", "Needs a sign-in", "No source"],
            "pillar": "Build" if cap["started"] else "Collect",
            "from": "S765 item 1 worker, 2026-12-02 (handoff 765 item 2)",
            "new_row": college in NEW_ROWS,
            "first_match": college in FIRST_MATCH,
            "mid_links": {"counted": mids, "estimated": est},
            "match": m,
        })
    return {"round": ROUND_ID, "bucket": "c", "source": SORT, "provenance": PROVENANCE,
            "schema_from": "kb/_collect_hunts.py seed_rows (kb/reference/area_hunt_seeds.json's row shape)",
            "note": "Owner 'Sky' in this internal file; pages render the owner as COBI. Every hunt college's catalog is "
                    "in the harvest's committed capture, so each row is a reader or lookup miss to work, never a host "
                    "to hand-fetch again (Collection rules: show me first).",
            "totals": {"rows": len(hunt), "programs": sum(x["frees"]["n"] for x in hunt),
                       "skipped_short_listing": sum(x["programs"] for x in skipped)},
            "rows": hunt, "skipped": skipped}


def _count(items, key) -> dict:
    out: dict = {}
    for e in items:
        out[e[key]] = out.get(e[key], 0) + 1
    return dict(sorted(out.items()))


BUILDERS = {"a": build_a, "b": build_b, "c": build_c}


# ── readers (kb/_catalog_check_round.py round_pins, kb/_program_confidence_bar.py, kb/_collect_hunts.py) ──
# ── the hunt rows for the programs the round holds (COBIx's review of #4094, blockers 1 and 2) ──
SEEDS = os.path.join(HERE, "reference", "area_hunt_seeds.json")
SEED_PREFIX = "hunt-programs-item1-"
SEED_OWNER = "Programs"
SEED_FROM = "kb/_item1_round.py (S765, COBIx's review of #4094, comment 7360780518)"
# COBIx's examples, by action (comment 7360780518): (college, control number) in the order he named them.
SEED_EXAMPLES = {
    "page_held": [("Mt. San Antonio College", "24088"), ("Rio Hondo College", "45631"), ("Rio Hondo College", "30039")],
    "pdf_page_candidate": [("American River College", "39663"), ("Mendocino College", "03442"),
                           ("Shasta College", "06441")],
    "other_college_page": [("Coastline Community College", "18050"), ("Golden West College", None),
                           ("Moorpark College", "39413")],
    "weak_heading": [("Victor Valley College", "38575"), ("College of Marin", "03411"), ("Santa Ana College", "04264")],
}


def _example(e: dict) -> str:
    where = (" p.%s" % e["pdf_page"]) if e.get("pdf_page") else ""
    held = (" on %s's page" % e["page_holder"]) if e.get("page_holder") else ""
    return "%s %s %s%s%s" % (e["college"].replace(" College", "").replace(" Community", ""), e["cn"], e["title"],
                             where, held)


def _top(items, n=3) -> str:
    c: dict = {}
    for e in items:
        c[e["college"]] = c.get(e["college"], 0) + 1
    return ", ".join("%s %d" % (k, v) for k, v in sorted(c.items(), key=lambda kv: (-kv[1], kv[0]))[:n])


def seed_rows_a(a: dict, c: dict | None = None) -> list[dict]:
    """One hunt row a held action of bucket a, and one for the short-listing colleges bucket c skips."""
    by: dict = {}
    for e in a["programs"]:
        by.setdefault(e["action"], []).append(e)
    rec = (_json(os.path.join(HERE, "program_requirements_reconcile.json"), {}) or {}).get("colleges") or {}
    reasons = {}
    held = by.get("page_held", [])
    dup = [e for e in held if e["cn"] == "24088"]
    reasons["page_held"] = (
        "%d candidate pages are already another program's filed source at the college, usually a sister award "
        "(%d colleges; %s). Each needs its own page found, or a call that it shares one. Mt. San Antonio 24088 "
        "Landscape Irrigation is on 08049's page with the same title and award: it looks like a duplicate control "
        "number, not a sister award." % (len(held), len({e["college"] for e in held}), _top(held))) if dup else (
        "%d candidate pages are already another program's filed source at the college" % len(held))
    pdf = by.get("pdf_page_candidate", [])
    filed = [e for e in pdf if e["cn"] in ((rec.get(e["college"]) or {}).get("pdf_pages") or {})]
    nopage = [e for e in pdf if not e.get("pdf_page")]
    reasons["pdf_page_candidate"] = (
        "%d candidates are a page of a whole-catalog PDF (%d colleges; %s). The PDF route binds a page range from a "
        "pdf_pages entry; only %d have one (%s), so the other %d wait on filing theirs, %s with no page number."
        % (len(pdf), len({e["college"] for e in pdf}), _top(pdf), len(filed),
           ", ".join("%s %s" % (e["college"], e["cn"]) for e in filed) or "none", len(pdf) - len(filed),
           ("%s's %d" % (nopage[0]["college"], len(nopage))) if nopage and len({e["college"] for e in nopage}) == 1
           else "%d" % len(nopage)))
    oc = by.get("other_college_page", [])
    reasons["other_college_page"] = (
        "%d candidates sit in another college's section of a district catalog (%s). Each needs the right college's "
        "page found." % (len(oc), _top(oc, 4)))
    wk = by.get("weak_heading", [])
    reasons["weak_heading"] = (
        "%d pins were dropped before the paid read: the page's heading names another program (confidence 60 or below "
        "and no distinctive title word shared, or a page COBIx read by hand; %s). Each needs its own page found."
        % (len(wk), _top(wk, len(wk))))
    words = {"page_held": "page held by another program", "pdf_page_candidate": "PDF catalog page to file",
             "other_college_page": "page in another college's catalog section",
             "weak_heading": "page heading names another program"}
    out = []
    for action in ("page_held", "pdf_page_candidate", "other_college_page", "weak_heading"):
        items = by.get(action, [])
        if not items:
            continue
        ex = []
        for college, cn in SEED_EXAMPLES[action]:
            e = next((x for x in items if x["college"] == college and (cn is None or x["cn"] == cn)), None)
            if e:
                ex.append(_example(e))
        out.append({"area": "programs", "id": SEED_PREFIX + action.replace("_", "-"),
                    "key": "programs_item1_%s|statewide" % action, "kind": "programs_item1_%s" % action,
                    "college": None, "source": "Item 1 bucket a, %s (%s)" % (words[action], os.path.relpath(OUT_A, ROOT)),
                    "reason": reasons[action], "examples": ex[:3], "found_on": "2026-12-02", "recheck_on": RECHECK,
                    "owner": SEED_OWNER, "frees": {"n": len(items), "what": "programs"},
                    "actions": ["Paste a URL", "Name a contact", "Needs a sign-in", "No source"],
                    "pillar": "Collect", "from": SEED_FROM})
    if c and c.get("skipped"):
        sk = c["skipped"]
        out.append({"area": "programs", "id": SEED_PREFIX + "short-listing", "key": "programs_item1_short_listing|statewide",
                    "kind": "programs_item1_short_listing", "college": None,
                    "source": "Item 1 bucket c, code S (%s)" % os.path.relpath(OUT_C, ROOT),
                    "reason": "%d programs at %d colleges whose catalog listing the sort read short, so it could not "
                              "say a page is absent (%s). The curriQunet index and sitemap reads cover them; the row "
                              "stays until those reads place or clear each program."
                              % (sum(x["programs"] for x in sk), len(sk),
                                 ", ".join("%s %d" % (x["college"], x["programs"]) for x in sk)),
                    "examples": ["%s (%d program%s)" % (x["college"], x["programs"], "" if x["programs"] == 1 else "s")
                                 for x in sk][:3],
                    "found_on": "2026-12-02", "recheck_on": RECHECK, "owner": SEED_OWNER,
                    "frees": {"n": sum(x["programs"] for x in sk), "what": "programs"},
                    "actions": ["Paste a URL", "Name a contact", "Needs a sign-in", "No source"],
                    "pillar": "Collect", "from": SEED_FROM})
    return out


def seeds_text(a: dict, c: dict | None) -> str:
    """kb/reference/area_hunt_seeds.json with the round's rows in place of any earlier copy, totals recounted."""
    d = _json(SEEDS, {}) or {}
    rows = [r for r in d.get("rows") or [] if not str(r.get("id") or "").startswith(SEED_PREFIX)]
    rows += seed_rows_a(a, c)
    d["rows"] = rows
    t = d.setdefault("totals", {})
    t["rows"] = len(rows)
    by_area: dict = {}
    for r in rows:
        by_area[r["area"]] = by_area.get(r["area"], 0) + 1
    t["by_area"] = {k: by_area.get(k, 0) for k in (t.get("by_area") or by_area)} | {
        k: v for k, v in by_area.items() if k not in (t.get("by_area") or {})}
    return json.dumps(d, indent=1, ensure_ascii=False) + "\n"


_A_PINS: dict = {}


def a_pins(path: str = OUT_A) -> dict:
    """{registry college name: {control number: pin}} for every bucket a row the round pins; {} where absent."""
    if path not in _A_PINS:
        out: dict = {}
        for e in (_json(path, {}) or {}).get("programs") or []:
            if e.get("action") == "pin" and e.get("pin"):
                out.setdefault(e["college"], {})[e["cn"]] = e["pin"]
        _A_PINS[path] = out
    return {c: dict(v) for c, v in _A_PINS[path].items()}


def preread_sql(rows: list[dict]) -> str:
    """One SELECT, one JSON value: the 719 programs' live rows (none is expected; a person's check is named), read
    before any load the round leads to."""
    keys = ",".join("('%s','%s')" % (r["college"].replace("'", "''"), r["cn"].strip()) for r in rows)
    return ("select json_build_object('at', now(), 'rows', count(*), 'by_bucket_college', coalesce(json_agg("
            "json_build_object('college', r.college, 'cn', r.control_number, 'checked', r.checked, "
            "'checked_by_person', r.checked and coalesce(r.checked_by,'') not like '%%@bot', "
            "'bar', r.checks->'confidence_bar'->'value') order by r.college, r.control_number), '[]'::json)) "
            "from program_requirement_records r where (r.college, r.control_number) in (%s);" % keys)


def _dump(obj) -> str:
    return json.dumps(obj, indent=1, ensure_ascii=False) + "\n"


def main(argv: list[str]) -> int:
    rows = read_csv()
    if "--preread-sql" in argv:
        print(preread_sql(rows))
        return 0
    which = [argv[argv.index("--write") + 1]] if "--write" in argv else [k for k, p in OUTS.items()
                                                                        if os.path.exists(p)]
    stale = []
    for k in which:
        text = _dump(BUILDERS[k](rows))
        if "--check" in argv:
            if _json(OUTS[k]) is None or open(OUTS[k], encoding="utf-8").read() != text:
                stale.append(os.path.relpath(OUTS[k], ROOT))
            continue
        os.makedirs(os.path.dirname(OUTS[k]), exist_ok=True)
        with open(OUTS[k], "w", encoding="utf-8") as fh:
            fh.write(text)
        built = json.loads(text)
        print("%s: %s %s" % (os.path.relpath(OUTS[k], ROOT), built.get("totals"), built.get("actions", "")))
    # The hunt rows for what the round holds go into the area bots' seed file, beside the others.
    a_now, c_now = _json(OUT_A), _json(OUT_C)
    if a_now is not None:
        text = seeds_text(a_now, c_now)
        if "--check" in argv:
            if open(SEEDS, encoding="utf-8").read() != text:
                stale.append(os.path.relpath(SEEDS, ROOT))
        else:
            with open(SEEDS, "w", encoding="utf-8") as fh:
                fh.write(text)
    if "--check" in argv:
        if stale:
            print("stale: %s (run python3 kb/_item1_round.py)" % ", ".join(stale))
            return 1
        print("the item 1 round's files are current")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
