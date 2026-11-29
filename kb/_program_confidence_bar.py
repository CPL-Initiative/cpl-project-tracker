#!/usr/bin/env python3
"""One confidence bar and its public flags for every harvested program (Sam, 2026-11-28; r-no-hard-gates-confidence-bars-sam-2026-11-28).

Sam's ruling, 2026-11-28 3:17 PM PT, relayed in S752: "no hard gates keep data out of collection. Convert every
pass/fail gate in the harvest into a 0-100 confidence bar plus a public flag (the same style as the CPL Pathways
sidebar gap/error flags). Nothing is hidden. Give me a worst-first triage view. This finishes my Nov 17 'collect
with gaps' ruling." Confidence is one 0-100 bar (Sam, 2026-11-24; CPL_COMMONS.confBar in commons.js).

THE FIELDS, named here and nowhere else (BAR and FLAGS):
  confidence_bar  {"value": 0-100, "factors": {name: 0-100}, "discounts": {name: multiplier}, "formula": FORMULA}
  flags           [{"code": a key of FLAG_WORDS or of GAPS in kb/_program_named_gaps.py, "words": a plain sentence}]
They ride where a record is read: the load writes both into program_requirement_records.checks
(kb/_program_requirements_college.py load_rows), the display build into display.checks (kb/_build_roep_display.py),
and the census lists each collected program with both, worst first (kb/_harvest_gap_census.py, "triage"). A filed
record file is not rewritten for them: assess() is a pure function of the filed record, its sources.json entry and
its capture's lookup account, so every reader computes the same bar from the same files.

THE BAR. value = round(min(factors) x product(discounts)), clipped to 0-100. The factors are the five scores
kb/_program_named_gaps.py confidence() already files (unit_arithmetic, course_list_match, ge_pattern, catalog_year,
source), with two read from the page finder where a record came from a found page (page_finder, lookup_self_test).
A factor that does not apply is left out. The weakest factor sets the bar, so the triage view sorts on it; a
discount lowers it for a thin measure (a truncated read, a small tested sample), never below what a factor says.

WHAT STAYS HARD (refusal(): the record scores 0 and is never filed or counted): a record that is no record (an
extraction error, no blocks); a page known to be another program's (places none of the listed courses and is not
the program's own by title and award: another program's source at the college holds it, or its heading does not print
the title exactly beside the award; title_award_match, its self-recall in
tests/program_title_award_self_recall_s752_test.py); and, outside this module and unchanged, rule B (a
course-descriptions or GE page is the wrong document type: kb/_reader_page_checks.py site_page), the
universe of Active programs, privacy and legal holds, and the spend caps (MAX_PAGES, MAX_FALLBACKS, $1.55 a call,
$40 a college), which limit spend and hold nothing out of a count.

NOT IN THE CURRENT CATALOG (Sam, 2026-11-28, r-not-in-catalog-abc-sam-2026-11-28): not_in_catalog_round() reads
COBIx's round of 385 by slug and control number, and not_in_catalog_fields() gives a census gap row its flag and low
bar. A flag and a bar only: no status, no Teachout.

Guard: tests/program_confidence_bar_s752_test.py.
"""
from __future__ import annotations

import json
import os
import re
import sys
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import _program_requirements_score as S  # noqa: E402
import _program_named_gaps as NG  # noqa: E402
import _reader_page_checks as RC  # noqa: E402

RULING = "r-no-hard-gates-confidence-bars-sam-2026-11-28"
BAR = "confidence_bar"
FLAGS = "flags"
FORMULA = "min(factors) x product(discounts), 0-100"

# The generic units gap (conversion 1): coverage and invented pass, the units do not add up, and no named gap's rule
# matches. Its unit_arithmetic factor runs from 50 (the sum meets the printed figure's range at either end) down to 20
# (the sum misses by half the printed figure or more); a sum that cannot be made (a course with no units) is 20.
UNITS_GAP = NG.UNITS_GAP    # "units_dont_add_up", its sentence in NG.GAPS
UNITS_HIGH, UNITS_LOW, UNITS_SPAN = 50, 20, 0.5
UNITS_UNSTATED = 30          # the record states no figure though the page prints one
PLACES_NONE_LIST = 10        # conversion 8: the page is the program's by title and award, none of its list placed
TEXT_TRUNCATED = 0.9         # conversion 10: the read's text reached the reader's cap
TEXT_CAP = 16000             # kb/_program_requirements_pilot.py TEXT_CAP (tests pin the two together)
SAMPLE_FLOOR = 0.5           # conversion 13: a measure on fewer programs than its old minimum keeps at least half
UNMEASURED = 50              # a measure the capture could not take (none tested): half confidence, never a skip

FLAG_WORDS = {
    UNITS_GAP: NG.GAPS[UNITS_GAP],
    "list_incomplete": "The page prints only some of the courses the state lists for this program, so its course "
                       "list may be incomplete.",
    "found_page": "The page was found by the program's title and award in the catalog, since the state lists no "
                  "course for it; the page finder's own test at this college sets how far that match is trusted.",
    "lookup_below_floor": "The page finder's self-test at this college came back below the 80% it once required "
                          "before it would look a program up.",
    "small_sample": "A measure behind this record was taken on fewer programs than it once required, so it counts "
                    "for less.",
    "low_page_coverage": "The page names the program's title and award but prints under half of the courses the "
                         "state lists for it.",
    "places_none_of_list": "The page is the program's own by its title and award, and it prints none of the courses "
                           "the state lists for this program.",
    "kept_failing_record": "The latest catalog read reached no page for this program, so the earlier read stands; "
                           "that record fails a check.",
    "text_truncated": "The page's text ran past the reader's limit, so the end of the program's section may be "
                      "missing from the record.",
    "course_added": "The record names a course the state does not list for this program and the page does not mark "
                    "as an addition.",
    "ge_pattern_certificate": "General-education pattern certificate. It has no fixed course list by design.",
    "listed_twice": "The state lists this program twice. The other listing has the course list.",
    "college_named": "The college's own catalog read names this program as a gap; no further read is owed.",
}
# A program collected with no record (conversion 6): its bar is how well the written gap describes it.
NO_RECORD_BAR = {"ge_pattern_certificate": 70, "listed_twice": 60, "college_named": 30}



# The programs absent from their live 2026-27 catalogs (Sam, 2026-11-28 4:17-4:18 PM PT, r-not-in-catalog-abc-sam-
# 2026-11-28; COBIx's round, kb/reference/not_in_catalog_round_2026-11-28.json, one entry per program by slug and
# control number with its recommendation A, B or C). Each keeps its COCI status (all 385 are Active; none is Teachout)
# and stays in the Active universe and the gap, so the harvest's ETA still counts it: the round adds a flag and a low
# bar, never a status. A: likely discontinued, and the college can correct it. B: a real program the current catalog
# does not print (still advertised, or approved in 2025-26). C: not in the current catalog, to verify, with no
# college ask. The bar is how far the harvest trusts that the program still runs as filed.
NOT_IN_CATALOG_RULING = "r-not-in-catalog-abc-sam-2026-11-28"
NOT_IN_CATALOG_ROUND = os.path.join(HERE, "reference", "not_in_catalog_round_2026-11-28.json")
NOT_IN_CATALOG = {"A": ("likely_discontinued", 10), "B": ("not_in_current_catalog", 25),
                  "C": ("not_in_current_catalog_verify", 15)}
FLAG_WORDS.update({
    "likely_discontinued": "Likely discontinued: the college's 2026-27 catalog does not print this program, and the "
                           "college marks it deleted or no longer advertises it. The college can correct this.",
    "not_in_current_catalog": "Not in the current catalog: the college's 2026-27 catalog does not print this program, "
                              "though the college still advertises it or the state approved it in 2025-26.",
    "not_in_current_catalog_verify": "Not in the current catalog, to verify: the college's 2026-27 catalog does not "
                                     "print this program, and nothing yet shows whether it still runs.",
})


def not_in_catalog_round(path: str = NOT_IN_CATALOG_ROUND) -> dict:
    """{(slug, control number): {"recommendation", "code", "bar", "college_can_correct"}} from the round's file;
    {} where the file is absent. The control number is read as the census reads it (norm_cn: stripped)."""
    try:
        with open(path, encoding="utf-8") as fh:
            d = json.load(fh)
    except (OSError, ValueError):
        return {}
    out = {}
    for p in d.get("programs") or []:
        rec = str(p.get("recommendation") or "")
        if rec not in NOT_IN_CATALOG or not p.get("slug") or not p.get("cn"):
            continue
        code, bar = NOT_IN_CATALOG[rec]
        out[(p["slug"], str(p["cn"]).strip())] = {"recommendation": rec, "code": code, "bar": bar,
                                                            "college_can_correct": rec == "A"}
    return out


def not_in_catalog_fields(entry: dict) -> dict:
    """The fields a census gap row carries for a program in the round, in a collected entry's shape (bar, flags:
    codes; FLAG_WORDS holds each sentence): the round's letter, and, for A alone, that the college can correct it.
    Never a status."""
    out = {"not_in_catalog": entry["recommendation"], "bar": entry["bar"], "flags": [entry["code"]]}
    if entry.get("college_can_correct"):
        out["college_can_correct"] = True
    return out

def flag(code: str, words: str | None = None) -> dict:
    """One public flag: its code and its plain sentence (FLAG_WORDS, else the named gap's own GAPS sentence)."""
    return {"code": code, "words": words or FLAG_WORDS.get(code) or NG.GAPS.get(code) or code}


def sample_discount(tested, minimum) -> float:
    """Conversion 13: a measure on fewer programs than its old minimum (10 for the lookup's self-test, 30 for the
    found pages' recall) is a discount, 1.0 at the minimum down to SAMPLE_FLOOR at none tested."""
    try:
        t, m = float(tested or 0), float(minimum or 0)
    except (TypeError, ValueError):
        return SAMPLE_FLOOR
    if m <= 0 or t >= m:
        return 1.0
    return round(SAMPLE_FLOOR + (1 - SAMPLE_FLOOR) * max(t, 0) / m, 3)


def units_factor(arith: dict | None) -> int:
    """Conversion 1's unit_arithmetic for a failing units check with no named gap: 50 where the sum meets the
    printed range, falling to 20 where it misses by UNITS_SPAN of the printed figure or more; 20 for a sum that cannot
    be made, 30 for a record that states no figure the page prints."""
    a = arith or {}
    if a.get("pass"):
        return 100
    if a.get("status") == "unstated":
        return UNITS_UNSTATED
    comp, st = NG._pair(a.get("computed")), NG._pair(a.get("stated"))
    if a.get("status") != "unequal" or comp is None or st is None:
        return UNITS_LOW
    gap = max(0.0, st[0] - comp[1], comp[0] - st[1])
    rel = gap / max(st[1], 1.0)
    return int(round(UNITS_HIGH - (UNITS_HIGH - UNITS_LOW) * min(1.0, rel / UNITS_SPAN)))


def page_key(url: str | None) -> str:
    """One page's address as the shared-page test compares it: scheme and host in lower case, the path's closing
    slash set aside. A fragment stays, since a PDF block is its page number (catalog.pdf#page=340)."""
    u = urllib.parse.urlsplit((url or "").strip())
    return urllib.parse.urlunsplit((u.scheme.lower(), u.netloc.lower(), u.path.rstrip("/"), u.query, u.fragment))


def held_pages(srcs) -> dict:
    """{page_key: the control numbers whose source holds that page} over one college's sources.json entries."""
    out: dict = {}
    for s in srcs or []:
        so = s.get("source") if isinstance(s, dict) and isinstance(s.get("source"), dict) else None
        if so and so.get("url"):
            out.setdefault(page_key(so["url"]), set()).add(str(s.get("control_number")))
    return out


def shared_page(src: dict | None, held: dict | None) -> bool:
    """Whether another program's source at the college holds this source's page (second reader, S752 finding 1:
    Fullerton's Technical Theatre 18750 sat on Advanced Technical Theatre 42491's page)."""
    so = (src or {}).get("source") if isinstance((src or {}).get("source"), dict) else {}
    if not held or not so.get("url"):
        return False
    return bool(held.get(page_key(so["url"]), set()) - {str((src or {}).get("control_number"))})


_NUMBER = re.compile(r"\d+(?:\.\d+)?")
_YEAR = re.compile(r"\b(?:19|20)\d\d\b")
# A code a heading prints (Certificate T0328, CC8025, Major #7640).
_CODE = re.compile(r"#[\w.-]+|\b(?:[A-Z]?0*\d{5,}[A-Z]?|[A-Z]{1,3}\d{3,}[A-Z]?)\b")
_UNITS = re.compile(r"\d+(?:\.\d+)?(?:\s*-\s*\d+(?:\.\d+)?)?\s*(?:units?|credits?)(?:\s+or\s+more)?", re.I)
# The award words a heading prints beyond HEADING_AWARD (a degree "for Transfer", a "Degree Major", a certificate "of
# Competency", an ADT, a "CA", Santa Ana's "(Transcripted)"), set aside from the title and the heading alike.
_AWARD_MORE = re.compile(r"\b(?:degree\s+major|transfer\s+major|for\s+transfer|of\s+competency|competency|noncredit|"
                         r"adt|ca|coa|cert|transcripted)\b", re.I)
_PAREN = re.compile(r"\(([^)]*)\)")


def _bare(s: str | None) -> str:
    """A title or heading with its award words, printed codes, years and units figures set aside; a parenthesis
    that held only those goes with them ("(Certificate T0328)", "(18 units or more)"), one that holds a word keeps it
    ("Nursing: ADN Program (RN)", "Cosmetology (1000 hours)")."""
    import _program_requirements_college as C

    def one(x: str) -> str:
        x = _UNITS.sub(" ", _CODE.sub(" ", _YEAR.sub(" ", x)))
        return C.HEADING_AWARD.sub(" ", _AWARD_MORE.sub(" ", x))
    return one(_PAREN.sub(lambda m: " %s " % one(m.group(1)), s or ""))


def _numbers(s: str | None) -> set:
    """The numbers a title or heading prints once _bare() has set its codes, years and units aside: Math 2.0's 2.0,
    a Level 2's 2, Cosmetology's 1000 hours."""
    return set(_NUMBER.findall(_bare(s)))


def _fold(words) -> set:
    """Title words with a plural read as its word (Science, Sciences)."""
    return {w[:-1] if len(w) > 3 and w.endswith("s") else w for w in words}


def heading_exact(src: dict | None) -> str | bool:
    """Whether the source's own heading (its h1, else its page title before the site's name) prints the program's
    title exactly: its words, its award words set aside (_bare), are the title's words and no others, and its numbers
    are the title's (2.0, a level). "award" where that heading also passes the reader's rule A with the program's award
    (kb/_reader_page_checks.py heading_line), "title" where it prints no award rule A refuses (an A.A. never reads an
    AA-T heading), else False. Second reader, S752 finding 1: "every title word" passed Technical Theatre on Advanced
    Technical Theatre's page."""
    import _program_requirements_college as C
    import _program_requirements_pilot as P
    s = src or {}
    so = s.get("source") if isinstance(s.get("source"), dict) else {}
    title, award = s.get("title") or "", s.get("award")
    want = _fold(P.title_tokens(_bare(title)))
    if not want:
        return False
    heads = [x for x in ((so.get("h1") or "").strip(),
                         C.TITLE_SPLIT.split(so.get("title") or "", 1)[0].strip()) if x]
    lt = C.LEVEL.search(title)
    found = False
    for head in heads:
        head = " ".join(head.split())
        if _fold(P.title_tokens(_bare(head))) != want or _numbers(head) != _numbers(title):
            continue
        lh = C.LEVEL.search(head)
        if (lt or lh) and not (lt and lh and lt.group(1).lower() == lh.group(1).lower()):
            continue
        if RC.heading_line([head], title, award) >= 0:
            return "award"
        if C.HEADING_AWARD.search(head):
            continue      # it prints an award rule A refuses for this program's (an AA-T for an A.A.)
        found = "title"   # the title exactly, the award left to the capture's label
    return found


def title_award_match(src: dict | None, held: dict | None = None) -> bool:
    """Whether the record's page is the program's own by its title and award (conversions 7 and 8): no other
    program's source at the college holds the page (held: held_pages() of its sources.json), its heading prints the
    title exactly with no award rule A refuses (heading_exact), and the award is named: the capture's label (award 1,
    every title word) on a site page, rule A's heading_named on a PDF block."""
    so = (src or {}).get("source") if isinstance((src or {}).get("source"), dict) else {}
    if shared_page(src, held):
        return False
    lab = so.get("label") if isinstance(so.get("label"), dict) else {}
    exact = heading_exact(src)
    if (src or {}).get("method") == "pdf_pages":
        return bool(exact) and so.get("heading_named") is True
    return bool(exact) and lab.get("award") == 1 and float(lab.get("title") or 0) >= 0.99


def refusal(filed: dict | None, src: dict | None = None, held: dict | None = None) -> str | None:
    """Why a filed record stays hard (scores 0, never filed or counted), or None. Only what is known wrong or is no
    record: an extraction error or a record with no blocks, and a page that places none of the state's listed courses
    and is not the program's own by title and award (title_award_match: another program's source holds it, or its
    heading does not print the program's title exactly with its award). held: held_pages() of the college's
    sources.json; every reader that has the college's sources passes it."""
    f = filed or {}
    rec = f.get("record")
    if f.get("error") or not isinstance(rec, dict) or not isinstance(rec.get("blocks"), list):
        return "no record: %s" % (str(f.get("error"))[:80] if f.get("error") else "the read gave no blocks")
    if S.places_none(f.get("score")) and not title_award_match(src, held):
        if shared_page(src, held):
            return "another program's page: it places none of the listed courses and another program's source at " \
                   "the college holds the page"
        return "another program's page: it places none of the listed courses and its heading does not print the " \
               "program's title and award"
    return None


def _gap_names(score: dict) -> list[str]:
    return [g.get("gap") if isinstance(g, dict) else g for g in score.get("gaps") or [] if g]


def assess(filed: dict | None, src: dict | None = None, lookup: dict | None = None, kept_failing: bool = False,
           method: str | None = None, year_ok: bool | None = True, held: dict | None = None) -> dict:
    """The bar and the flags of one filed record. src: its sources.json entry (labels, text length, method); lookup:
    its capture's page-finder measures, {"self_test": ncl_self_test(), "found_read": ncl_found_recall()}, for a
    record read from a found page; kept_failing: the latest read reached no page and this earlier record stands
    (conversion 9); held: held_pages() of the college's sources.json (refusal). Returns {BAR: ..., FLAGS: [...],
    "refused": why or None}; a refused record's value is 0."""
    filed = filed or {}
    sc = filed.get("score") or {}
    why = refusal(filed, src, held)
    if why:
        return {BAR: {"value": 0, "factors": {}, "discounts": {}, "formula": FORMULA}, FLAGS: [], "refused": why}
    gaps = _gap_names(sc)
    first = gaps[0] if gaps else None
    method = method or (src or {}).get("method")
    factors = {k: v for k, v in NG.confidence(filed, first, method, year_ok).items() if v is not None}
    flags = [flag(g) for g in gaps]
    a = sc.get("arithmetic") or {}
    cov = sc.get("coverage") or {}
    inv = sc.get("invented") or {}
    if not a.get("pass") and not gaps:
        factors["unit_arithmetic"] = units_factor(a)
        flags.append(flag(UNITS_GAP))
    if cov.get("no_list") and S.NO_LIST_GAP not in gaps:
        flags.append(flag(S.NO_LIST_GAP, NG.GAPS.get(S.NO_LIST_GAP) or S.NO_LIST_WORDS))
    if S.places_none(sc):
        factors["course_list_match"] = PLACES_NONE_LIST
        flags.append(flag("places_none_of_list"))
    elif cov.get("pass") is False and cov.get("listed"):
        flags.append(flag("list_incomplete", "The page prints %s of the %s courses the state lists for this program, "
                                             "so its course list may be incomplete."
                          % (cov.get("placed"), cov.get("listed"))))
    if inv.get("pass") is False:
        # Conversion 12: the list score falls by the share of courses no list or mark accounts for.
        unflagged = len([k for k in inv.get("invented") or [] if k not in set(inv.get("flagged") or [])]) or 1
        placed = int(cov.get("placed") or 0)
        factors["course_list_match"] = min(factors.get("course_list_match", 100),
                                           int(round(100 * placed / (placed + unflagged))))
        flags.append(flag("course_added"))
    src_cov = (src or {}).get("coverage")
    if (src or {}).get("low_coverage") or (isinstance(src_cov, (int, float)) and 0 < src_cov < 0.5
                                           and title_award_match(src)):
        flags.append(flag("low_page_coverage"))
    discounts = {}
    chars = (src or {}).get("text_chars")
    # Conversion 10: the reader keeps TEXT_CAP characters and drops the rest silently; a read that reached the cap is
    # flagged (the filing's text_truncated, or its text_chars at the cap). The cap itself does not change here.
    if (src or {}).get("text_truncated") is True or (isinstance(chars, (int, float)) and chars >= TEXT_CAP):
        discounts["text_truncated"] = TEXT_TRUNCATED
        flags.append(flag("text_truncated"))
    if kept_failing or filed.get("kept_failing"):
        flags.append(flag("kept_failing_record"))
    if lookup:
        st, fr = lookup.get("self_test") or {}, lookup.get("found_read") or {}
        flags.append(flag("found_page"))
        if fr:
            factors["page_finder"] = page_finder_factor(fr)
            d = sample_discount(fr.get("tested"), fr.get("min_tested") or 30)
            if d < 1:
                discounts["found_pages_sample"] = d
        if st:
            factors["lookup_self_test"] = self_test_factor(st)
            if not st.get("searches", True):
                flags.append(flag("lookup_below_floor"))
            d = sample_discount(st.get("tested"), 10)
            if d < 1:
                discounts["self_test_sample"] = d
        if any(k.endswith("_sample") for k in discounts):
            flags.append(flag("small_sample"))
    return {BAR: bar_of(factors, discounts), FLAGS: flags, "refused": None}


def bar_of(factors: dict, discounts: dict | None = None) -> dict:
    """{"value", "factors", "discounts", "formula"}: the weakest factor times every discount (FORMULA)."""
    vals = [v for v in factors.values() if isinstance(v, (int, float))]
    mult = 1.0
    for d in (discounts or {}).values():
        mult *= float(d)
    value = None if not vals else max(0, min(100, int(round(min(vals) * mult))))
    return {"value": value, "factors": dict(sorted(factors.items())), "discounts": dict(sorted((discounts or {}).items())),
            "formula": FORMULA}


def page_finder_factor(found_read: dict) -> int:
    """Conversion 4: the found pages' recall at the college, right of tested, after Sam's Nov 28 ruling takes the
    confirmed oracle errors out of what counts against it (kb/found_pages_wrong_verdicts_2026-11-28.json); a college
    the capture could not measure (none tested) scores UNMEASURED."""
    tested = int(found_read.get("tested") or 0) - len(found_read.get("oracle_errors_dropped") or [])
    if tested <= 0:
        return UNMEASURED
    return int(round(100 * min(1.0, float(found_read.get("right") or 0) / tested)))


def self_test_factor(test: dict) -> int:
    """Conversion 5: the lookup's self-test at the college, its programs that came back to their own page less
    those that landed on another's, of those tested; none tested scores UNMEASURED."""
    n = int(test.get("tested") or 0)
    if n <= 0:
        return UNMEASURED
    good = int(test.get("hits") or 0) - int(test.get("false") or 0) - int(test.get("false_off_own") or 0)
    return int(round(100 * max(0, good) / n))


def from_checks(checks: dict | None, filed: dict | None = None, src: dict | None = None,
                held: dict | None = None) -> dict | None:
    """The census's reading of a live row that does not pass on the tab (conversions 1, 3 and 12): the row is
    collected, with the bar and flags the load wrote (checks.confidence_bar, checks.flags) or, for a row loaded before
    they existed, those assess() gives its filed record where the row's checks still agree with it, else those its
    flat checks give alone. None for a row with no checks."""
    c = checks or {}
    if not c:
        return None
    if isinstance(c.get(BAR), dict) and isinstance(c.get(FLAGS), list):
        return {BAR: c[BAR], FLAGS: c[FLAGS], "refused": None}
    if filed and isinstance(filed.get("record"), dict) and _agrees(c, filed.get("score") or {}):
        return assess(filed, src, held=held)
    factors, flags = {}, [flag(g) for g in c.get("gaps") or []]
    conf = c.get("confidence") if isinstance(c.get("confidence"), dict) else {}
    factors.update({k: v for k, v in conf.items() if isinstance(v, (int, float))})
    if c.get("arithmetic") not in S.TAB_PASSING and not c.get("gaps"):
        factors["unit_arithmetic"] = UNITS_LOW if c.get("arithmetic") != "unstated" else UNITS_UNSTATED
        flags.append(flag(UNITS_GAP))
    if c.get("coverage") is False:
        placed, listed = c.get("placed"), c.get("listed")
        if isinstance(placed, (int, float)) and listed:
            factors["course_list_match"] = int(round(100 * placed / listed))
        flags.append(flag("list_incomplete"))
    if c.get("invented") is False:
        flags.append(flag("course_added"))
    return {BAR: bar_of(factors), FLAGS: flags, "refused": None}


def _agrees(checks: dict, score: dict) -> bool:
    """Whether a live row's flat checks are the filed score's (the same read, loaded before the bar existed)."""
    return (checks.get("coverage") == (score.get("coverage") or {}).get("pass")
            and checks.get("invented") == (score.get("invented") or {}).get("pass")
            and checks.get("arithmetic") == (score.get("arithmetic") or {}).get("status"))


def no_record(code: str, words: str | None = None) -> dict:
    """Conversion 6: a program collected with a written gap and no record (a GE-pattern certificate, a program the
    state lists twice, a gap the college's own file names), its bar NO_RECORD_BAR."""
    return {BAR: bar_of({"written_gap": NO_RECORD_BAR.get(code, NO_RECORD_BAR["college_named"])}),
            FLAGS: [flag(code, words)], "refused": None}


def checks_fields(result: dict) -> dict:
    """The two keys the load writes into a live row's checks: the bar and the flags' codes and words."""
    return {BAR: result[BAR], FLAGS: result[FLAGS]}


def without_bar(checks: dict | None) -> dict:
    """A live row's checks less the two bar fields: what a receipt written before the bar compares against."""
    return {k: v for k, v in (checks or {}).items() if k not in (BAR, FLAGS)}
