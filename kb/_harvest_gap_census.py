#!/usr/bin/env python3
"""The harvest gap census: where the active programs without a passing record are, and why.

Sam, 2026-11-12, in session (S644): "I want to continue progress on our commons harvesting. we are
making great progress but we need to increase our throughput." The program requirements harvest
(lane: docs/reference/lanes/program-requirements-harvest.md) picked its next college by hand, one at
a time, with no ranked account of why each program lacks a passing record. This census gives every
active program without one exactly ONE cause from a closed list (CAUSES), then one lever (LEVERS):
the one change that would move it, free or paid, with the estimate. A person reads the table in
kb/status/harvest_gap_census.md; the JSON beside it carries every count.

THE UNIVERSE is the tab's own: one coci_college_programs row per control number with status exactly
'Active' (program_requirements.js, the S415 headline; queue_status.py HEADLINE_SQL). Teachout and
Approved rows the harvest also reads are counted apart, never inside it.

PASSING is the tab's count, the scorer's counts_passing_on_tab over the live row's flat checks: coverage
and invented true and the arithmetic "equal" or "unstated" (program_requirements.js machineFails, the
headline's complete count; S644), so the census headline equals the tab's. A row the tab counts passing
whose filed score fails the scorer's own unstated test (the page names a figure the record lacks) is
listed apart, as TAB_ONLY, and is no gap. The harvest's holds keep passes_live, equal-only (S641 review,
call 3), for the sub-causes that ask whether a filed record passes. places_none is the scorer's too
(kb/_program_requirements_score.py). Neither is restated here: the live table's flat checks
(_program_requirements_load.py writes coverage and invented as booleans, arithmetic as a status) are
handed to the scorer as they are, or put back in the score's shape for passes_live.

READS. On a runner, anon REST, a page of PAGE_SIZE at a time. The two large lists are read by key,
each page starting after the last row of the one before (keyset_pages): coci_college_programs in
id order, program_requirement_records (college, control number, checks) in the order of its
primary key. The two small reads keep the college script's own fetch_all (limit and offset):
program_source_registry (catalog_url), and coci_program_courses only for the programs a capture
filed with no closed list. In a sandbox or a test, --from FILE reads the same
four lists from a JSON export ({"programs", "records", "registry", "program_courses"}). With
neither, --committed-only gives the view the committed files alone can show: the universe becomes
the programs the captures listed, and the causes that need the live table cannot be told apart.
Then the committed files under kb/program_requirements_college/<slug>/ (sources.json, records/,
summary.json, capture.json or capture_preview.json, kept_passing.json).

DISCONTINUED. A program kb/_program_discontinued.py flags (kb/status/program_discontinued.json) leaves the gap
and is listed beside it with the line that marks it, so universe = passing + gap + discontinued-in-gap.

SET ASIDE, COLLEGE TO CONFIRM (Sam, 2026-12-09, 5:31 PM PT, #4478; r-set-aside-not-in-catalog-ad-sam-2026-12-09, amending
r-not-in-catalog-abc-sam-2026-11-28). A program of the not-in-catalog rounds with letter A or D
(kb/_program_confidence_bar.py SET_ASIDE_LETTERS) leaves the gap and the outstanding count: it is listed under
set_aside with its flag, for the college to confirm, and its COCI status is never changed. Letters B and C stay in the
gap with their flags until the title-suffix fix re-runs. So universe = passing + gap + discontinued + set aside
(+ collected with gaps).

COLLECTED WITH GAPS. A row whose checks.gaps names a gap (kb/_program_named_gaps.py), with coverage and invented
passing, is collected (Sam, 2026-11-17), after the discontinued flag: it leaves the gap and is listed under collected_with_gaps by name.

COLLEGE-NAMED GAPS (S748's change, redone in S750 with its reader's three fixes; f-census-ignores-college-named-
gaps-s727). A program a college's own named-gap file lists (kb/program_requirements_college/<slug>/
named_gaps_*.json: collected as a named gap with no record, its reason and note filed there) has no live row to carry
checks.gaps, so each fresh census relisted it for a read already made. The census reads those files and labels the
program ("college_named": its reason), only where NO LIVE ROW exists (a live row is decided by its own checks, and on
the committed files alone a failing filed record whose live state is unknown takes no label). Only main() hands the
files in (college_named_gaps()); a caller that passes none (the Commons data build) reads no college's file.

WRITTEN CATALOG GAPS, COLLECTED (Sam, 2026-11-28, r-no-hard-gates-confidence-bars-sam-2026-11-28, conversion 6). A
GE-pattern certificate, a program the state lists twice, and a program its college's file names are collected with
the gap noted (record false, flags, a bar from kb/_program_confidence_bar.py no_record) and leave the gap; each keeps
its cause, sub-cause and lever, and the named_gaps and college_named_gaps summaries count them where they now sit.

THE MACHINE VALUE, ON PURPOSE (S758; Sam, 2026-11-30, call 1). The census calls B.assess and B.from_checks with no
confirm, so its bars and its worst-first triage are the machine's own value. A person's confirm raises the bar only
where a record is shown (kb/_build_roep_display.py, B.with_confirm); the census does not count it. A checked record can
therefore read higher on the display than in the census, and that difference is intended. The college load
(kb/_program_requirements_college.py) writes the machine bar the same way.

Writes no table. Workflow: .github/workflows/harvest-gap-census.yml (dispatch only, anon only).
Guard: tests/harvest_gap_census_test.py.
"""
from __future__ import annotations

import argparse
import collections
import glob
import json
import re
import os
import statistics
import sys
import time
import urllib.error
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import _program_requirements_college as C  # noqa: E402
import _program_requirements_score as S  # noqa: E402
import collection_lane as CL  # noqa: E402
import _program_discontinued as D  # noqa: E402
import _program_named_gaps as NG  # noqa: E402
import _program_confidence_bar as B  # noqa: E402

COLLEGE_DIR = os.path.join(HERE, "program_requirements_college")
OUT_JSON = os.path.join(HERE, "status", "harvest_gap_census.json")
OUT_MD = os.path.join(HERE, "status", "harvest_gap_census.md")

# Sam's limit for a paid read with no card (2026-10-14, sam-extraction-standing-go-40-per-college-2026-10-14).
COLLEGE_LIMIT_USD = 40.0

# The capture's methods that hand a program a page (sources.json "method").
FOUND_METHODS = {"sitemap_page", "pdf_pages", "link_search"}

# Colleges the lane parks (each a cpl_memory decision or the queue's stopping rule). Since S752 (conversion 14) a
# park holds spend alone: a parked college's programs keep their own causes and count as any other's, and the
# census marks each gap program there parked and leaves it out of the next paid wave.
# Glendale left the list on Sam's ruling (relayed by COBIx on #3111, 2026-11-12;
# sam-glendale-unpark-2026-11-12): its 2026-27 Coursedog catalog is read, so its programs take their own causes.
# Los Angeles Valley and Monterey Peninsula left it on Sam's word (S752, 2026-11-28, relayed from COBIx:
# "Clear the stale parked_college tags on LA Valley (16) and Monterey (19), since Sam unparked both";
# r-unpark-lavc-monterey-sam-2026-11-28). Los Medanos left it the same day (Sam's lightning call 1, 2026-11-28:
# "Unpark Los Medanos. Read it again. Handle outliers afterward"; r-unpark-los-medanos-sam-2026-11-28). The list is
# empty; a college parks again only by a named decision.
PARKED = {}

# The closed list. Each gap program takes exactly one, in this order of precedence.
CAUSES = [
    ("parked_college", "parked college"),
    ("college_never_read", "college never read"),
    ("not_in_capture", "program not in the college's capture"),
    ("no_closed_list", "no closed list in the Program Course File"),
    ("page_not_found", "page not found"),
    ("found_not_extracted", "page found, never extracted"),
    ("places_none", "extracted, places none of its courses"),
    ("not_loaded", "extracted, not loaded"),
    ("extraction_error", "extracted, no score (an error)"),
    ("coverage_fails", "live, coverage fails"),
    ("course_added", "live, a course added"),
    ("units_unequal", "live, units unequal"),
    ("units_incomplete", "live, units incomplete"),
    ("units_unstated", "live, no figure stated"),
    ("unknown_without_live", "filed record fails, live state unknown"),
]
CAUSE_IDS = [c for c, _ in CAUSES]
# Listed beside the gap, never in it: the tab counts the row passing on its "unstated" status while the
# filed score's own unstated test fails.
TAB_ONLY = ("tab_passes_scorer_fails", "counts as passing on the tab; the scorer's own test fails")
# Listed beside the gap, out of it: a program the college has discontinued (kb/_program_discontinued.py; Sam,
# 2026-11-17, relayed by COBIx on #3480: flag, never delete, never show as needing attention).
DISCONTINUED = ("discontinued", "discontinued by the college: flagged, kept, not counted as a gap")
CAUSE_WORDS = dict(CAUSES)

# Named gaps (Commons Clarity's ask A11, #3480 comment 6967374303; COBIx's brief on #3358): a plain reason shown
# in place of a failure. The program stays in the gap under its cause; the label says why no read will move it.
# Part 1 gates on the title alone: the state's TOP code (4901) is never a gate (CLAUDE.md, the TOP caveat).
GE_PATTERN_TITLE = re.compile(r"cal\s*-?\s*getc|\bigetc\b|\bcsu\s*-?\s*(?:ge\b|general\s+education|breadth)"
                              r"|\bgeneral\s+education\b|\bintersegmental\b|\blocal\s+GE\b"
                              r"|\b(?:7|seven)\s*-?\s*course\s+pattern\b", re.I)  # "UC 7 Course Pattern" (Desert, Diablo Valley)
# A high school equivalency program names "general education" too (Pasadena 33410 "GENERAL EDUCATION DIPLOMA",
# 33411, Los Angeles Harbor 36919; second reader of #3496, F2): a diploma or GED is never a GE pattern certificate.
NOT_GE_PATTERN_TITLE = re.compile(r"\bdiploma\b|\bGED\b|\bgeneral\s+education\s+development\b|\bhigh\s+school\b", re.I)
# READ BY TITLE (S811; Sam, 2026-12-14: unblock the programs "Not complete yet" wherever possible). A program the
# state's Program Course File lists no course for (no_closed_list, 1,189 on Dec 14's census) is read by its title and
# award: the capture's catalog lookup (kb/_program_requirements_college.py ncl_lookup) finds its own page, files it as
# its source, and the record it gives is collected with no_state_course_list (kb/_program_named_gaps.py). Its
# sub-cause says where it stands on that road (ncl_sub): no_lookup (its capture ran before the lookup: a fresh free
# capture reads it by title), lookup_not_matched (the lookup found no page: a reader change), lookup_found_unfiled
# (the lookup found its own page by title and award, and the page checks left it unfiled on the document type).
# The last is collected with the gap noted (NCL_PAGE_FOUND, no record, NO_RECORD_BAR's college_named bar), as a
# written catalog gap is (conversion 6): the catalog prints the program, and the gap is that no list was read. A
# page rule A refused (it does not print the title with its award) is no proof the page is the program's: it stays.
# Nor is a page a later round opened and found empty (found_page_empty, S880): that round's letter decides.
NCL_PAGE_FOUND = "no_state_course_list_page_found"
NCL_SUBS = ("no_lookup", "lookup_not_matched", "lookup_found_unfiled")
NAMED_GAPS = {
    "ge_pattern_certificate": "General-education pattern certificate. It has no fixed course list by design.",
    "listed_twice": "The state lists this program twice. The other listing has the course list.",
    NCL_PAGE_FOUND: "The state lists no course for this program. The catalog prints its own page, found by title and "
                    "award; its courses are not read from that page yet.",
}


def ncl_sub(src: dict | None) -> str:
    """Where a no-closed-list program stands on the read-by-title road (NCL_SUBS), from its sources.json entry."""
    ans = (src or {}).get("catalog_lookup")
    if not isinstance(ans, dict):
        return "no_lookup"
    if ans.get("result") != "found":
        return "lookup_not_matched"
    if str(ans.get("unfiled") or "").startswith("rule A"):
        return "lookup_not_matched"
    return "lookup_found_unfiled"


def _title_key(t) -> str:
    return re.sub(r"[^a-z0-9]+", " ", str(t or "").lower()).strip()


def named_gap(col: dict | None, cn: str, cause: str, title: str | None = None) -> tuple[str, str | None] | None:
    """(label, the other listing's control number or None), or None. Part 1: a general-education pattern
    certificate, by its title, among no closed list and page not found. Part 2: a program with no closed list
    whose college lists the same title and award again under a newer control number that has a course list."""
    col = col or {}
    if CL.held(col.get("college")):
        # The collection lane holds this college tonight (kb/collection_lane.py): no label from this lane.
        return None
    title = title or (col.get("titles") or {}).get(cn)
    if (cause in ("no_closed_list", "page_not_found") and title and GE_PATTERN_TITLE.search(title)
            and not NOT_GE_PATTERN_TITLE.search(title)):
        return "ge_pattern_certificate", None
    if cause == "no_closed_list" and title and not (col.get("listed") or {}).get(cn):
        # The label claims this listing has no course list and the other one does: never on a listing that has its
        # own (round two of #3496, R2).
        # The award's name (award_name): the state's old wording ("Certificate of Achievement: 18 or greater
        # semester units") meets its new wording ("Certificate of Achievement requiring 16S/24Q ..."), and a
        # Certificate of Achievement never meets a Certificate of Proficiency of the same title (F2 review of #3496).
        award = award_name((col.get("awards") or {}).get(cn))
        key = (_title_key(title), award)
        for other, t in sorted((col.get("titles") or {}).items()):
            if (other != cn and other > cn and (col.get("listed") or {}).get(other) and award
                    and (_title_key(t), award_name((col.get("awards") or {}).get(other))) == key):
                return "listed_twice", other
    return None


def award_name(award) -> str:
    """The award as named, before the state's unit wording: "Certificate of Achievement: 18 or greater semester
    units" and "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units" both read "certificate
    of achievement"."""
    a = re.split(r":|\brequiring\b|\(", str(award or ""), maxsplit=1)[0]
    return _title_key(a)


def norm_cn(cn) -> str:
    return str(cn or "").strip()


def host_of(url: str | None) -> str | None:
    if not url:
        return None
    h = urllib.parse.urlparse(url).netloc.lower()
    return h[4:] if h.startswith("www.") else (h or None)


def flat_checks(score: dict | None) -> dict:
    """A filed score's three checks as the load writes them to the live row (booleans and a status)."""
    sc = score or {}
    out = {"coverage": (sc.get("coverage") or {}).get("pass"), "invented": (sc.get("invented") or {}).get("pass"),
           "arithmetic": (sc.get("arithmetic") or {}).get("status")}
    if sc.get("gaps"):
        # A named gap (kb/_program_named_gaps.py): the live row carries the names in checks.gaps.
        out["gaps"] = [g.get("gap") if isinstance(g, dict) else g for g in sc["gaps"]]
    return out


def collected_with_gaps(checks: dict | None) -> list[str]:
    """The gap names of a row collected with its gaps named (Sam, 2026-11-17: never drop a record for failing;
    collect it with gaps noted and confidence scores): checks.gaps not empty, coverage and invented passing."""
    c = checks or {}
    gaps = c.get("gaps") or []
    return list(gaps) if gaps and c.get("coverage") is True and c.get("invented") is True else []


def bar_collected(checks: dict | None, whole: dict | None, src: dict | None, holders: dict | None = None,
                  college: str | None = None) -> dict | None:
    """The bar and flags of a program collected under Sam's no-hard-gates ruling (2026-11-28,
    r-no-hard-gates-confidence-bars-sam-2026-11-28), or None where it stays in the gap. A row that does not pass on
    the tab and names no gap: conversion 1 collects it where coverage and invented pass and the units alone fail (the
    generic units gap, kb/_program_confidence_bar.py); conversion 2 where coverage fails only because the state lists
    no course (no_state_course_list, NG.collected_no_list on the live row, NG.no_list_sole_reason on the filed score);
    conversion 3 where coverage fails on a share of the listed courses (flag list_incomplete, the share its
    course_list_match); conversion 8 where a record places none of the list on a page that names the program's
    title and award (places_none_of_list, course_list_match 10); conversion 12 where a course is added (course_added).
    A row the bar refuses (known wrong, or no record) stays out."""
    c = checks or {}
    if not c or S.counts_passing_on_tab(c):
        return None
    no_list = NG.collected_no_list(c) or bool(whole is not None and NG.no_list_sole_reason(whole.get("score") or {}))
    # Conversion 3: coverage that fails on a share of the listed courses is collected, the share its bar.
    cov_read = c.get("coverage") is True or no_list or c.get("coverage") is False
    # Conversion 12: a course added (invented fails) is collected too, flagged course_added, its list score lower.
    if not (cov_read and c.get("invented") in (True, False)):
        return None
    if whole is not None and S.places_none(whole.get("score")):
        # Conversion 8, S753: a record that places none of the list is collected low and flagged; only a page a
        # program of a different title was read from scores 0 and stays out (B.refusal, HARD_RULES).
        res = B.assess(whole, src, holders=holders, college=college)
        return None if res.get("refused") else res
    # A live row that places none, with no filed record to check, is collected low and flagged by from_checks
    # (S753, the third read: it was dropped here outside refusal()).
    res = B.from_checks(c, whole, src, holders, college=college)
    return None if res is None or res.get("refused") else res


def collected_entry(college: str, cn: str, gaps: list, res: dict | None) -> dict:
    """One collected program as the census lists it: its named gaps, its bar's value and its flags' codes."""
    res = res or {}
    return {"college": college, "control_number": cn, "gaps": gaps,
            "bar": (res.get(B.BAR) or {}).get("value"),
            "flags": [f["code"] for f in res.get(B.FLAGS) or []]}


def college_named_gaps(base: str = COLLEGE_DIR) -> dict:
    """{(college, control number): reason} from each college's own named-gap files (named_gaps_*.json: a program
    collected as a named gap with no record). A file names its college and lists its programs, each with its
    reason, a key of the file's own reasons; a later file's entry stands over an earlier one's. A file that does not
    parse, names no college, or an entry with no control number or a reason the file does not define, is left out."""
    out = {}
    for path in sorted(glob.glob(os.path.join(base, "*", "named_gaps_*.json"))):
        try:
            with open(path, encoding="utf-8") as fh:
                d = json.load(fh)
        except (OSError, ValueError):
            continue
        if not isinstance(d, dict):
            continue
        college, reasons = d.get("college"), d.get("reasons") or {}
        if not college or not isinstance(d.get("programs"), list):
            continue
        for row in d["programs"]:
            cn = norm_cn((row or {}).get("control_number")) if isinstance(row, dict) else ""
            if cn and row.get("reason") in reasons:
                out[(college, cn)] = row["reason"]
    return out


def college_named_reason(college_named: dict | None, names: tuple, cn: str, rec: dict | None,
                         cause: str, sub: str | None) -> str | None:
    """The reason a college's own file names for a gap program, or None. Only where no live row exists: a live row
    (rec) is decided by its own checks, and a failing filed record whose live state is unknown (the committed files
    alone; a parked college carries that cause as its sub-cause) may be live, so neither takes the label."""
    own = (sub or "").split(":")[0] if cause == "parked_college" else cause
    if not college_named or rec is not None or own == "unknown_without_live":
        return None
    for name in names:
        if (name, cn) in college_named:
            return college_named[(name, cn)]
    return None


def scorer_unstated_fails(checks: dict | None, filed: dict | None) -> bool:
    """A row the tab counts passing on "unstated" whose filed score's own unstated test failed."""
    a = (filed or {}).get("arithmetic") or {}
    return (checks or {}).get("arithmetic") == "unstated" and a.get("status") == "unstated" and a.get("pass") is False


def live_score(checks: dict | None) -> dict:
    """The live row's flat checks in the score's shape, so the scorer's own passes_live reads them."""
    c = checks or {}
    return {"coverage": {"pass": c.get("coverage")}, "invented": {"pass": c.get("invented")},
            "arithmetic": {"status": c.get("arithmetic")}}


def failing_check(score: dict) -> str:
    """The first check a non-passing score fails, in passes_live's own order."""
    if (score.get("coverage") or {}).get("pass") is not True:
        return "coverage_fails"
    if (score.get("invented") or {}).get("pass") is not True:
        return "course_added"
    st = (score.get("arithmetic") or {}).get("status")
    return {"unequal": "units_unequal", "incomplete": "units_incomplete",
            "unstated": "units_unstated"}.get(st, "units_incomplete")


def units_sub(score: dict | None) -> str | None:
    """Where the filed record shows why its units fail: a general education pattern named with no
    units (the scorer's degree_check reason; fact-ge-pattern-no-units-shared-cause-2026-11-12), or a
    noncredit record measured in hours (docs/harvest_wave3_diagnoses_s639.md, cause 2)."""
    sc = score or {}
    arith = sc.get("arithmetic") or {}
    if arith.get("status") == "equal":
        return None
    if any("pattern, but no units for it" in (w or "") for w in arith.get("why") or []):
        return "ge_pattern_no_units"
    if sc.get("measure") == "hours":
        return "noncredit_hours"
    return None


# ── the committed files ────────────────────────────────────────────────────
def read_college_dir(path: str) -> dict:
    """One college's committed harvest: its capture account, each program's method, each filed score."""
    def load(name):
        p = os.path.join(path, name)
        if not os.path.exists(p):
            return None
        with open(p, encoding="utf-8") as fh:
            return json.load(fh)
    summary = load("summary.json") or {}
    capture = load("capture.json")
    preview = load("capture_preview.json")
    sources = load("sources.json") or []
    records, filed = {}, {}
    rd = os.path.join(path, "records")
    if os.path.isdir(rd):
        for f in sorted(os.listdir(rd)):
            if f.endswith(".json"):
                with open(os.path.join(rd, f), encoding="utf-8") as fh:
                    r = json.load(fh)
                records[norm_cn(r.get("control_number") or f[:-5])] = r.get("score")
                filed[norm_cn(r.get("control_number") or f[:-5])] = r
    kept = load("kept_passing.json") or {}
    acct = capture or preview or {}
    return {
        "college": summary.get("college") or acct.get("college"),
        "read": bool(sources) and capture is not None,
        "preview_only": capture is None and preview is not None,
        "catalog_url": acct.get("catalog_url"),
        "cost_per_program": summary.get("cost_per_program"),
        "methods": {norm_cn(s.get("control_number")): s.get("method") for s in sources},
        "titles": {norm_cn(s.get("control_number")): s.get("title") for s in sources},
        "awards": {norm_cn(s.get("control_number")): s.get("award") for s in sources},
        "listed": {norm_cn(s.get("control_number")): s.get("listed") or 0 for s in sources},
        "records": records,
        # The whole filed record and its sources.json entry, for the confidence bar (kb/_program_confidence_bar.py).
        "filed": filed,
        "sources": {norm_cn(s.get("control_number")): s for s in sources},
        "holders": B.url_holders(sources),
        "lookup": {k: v for k, v in (((capture or {}).get("catalog_lookup") or {}).items())
                   if k in ("self_test", "found_read")},
        "kept": {norm_cn(k.get("control_number")) for k in kept.get("programs") or []},
    }


def read_committed(base: str = COLLEGE_DIR) -> dict:
    out = {}
    for slug in sorted(os.listdir(base)) if os.path.isdir(base) else []:
        p = os.path.join(base, slug)
        if os.path.isdir(p):
            out[slug] = read_college_dir(p)
    return out


# ── the live reads ─────────────────────────────────────────────────────────
# A page is read by key, never by offset. With limit and offset every page scans the table from its first row.
# Measured on the live tables on 2026-12-18 with EXPLAIN (ANALYZE, BUFFERS): the last offset page read 8,971
# buffers of coci_college_programs (22,335 rows) and 20,095 of program_requirement_records (20,027 rows); a page by
# key read 65 and about 300. The database's time for one statement swings: the same last offset page took 918 ms
# and 1,472 ms on programs, 1,875 ms and 164 ms on records, minutes apart, against the anon role's 3-second
# statement timeout. Past it PostgREST answers HTTP 500, and the census stopped (runs 50162094954 and 49976712356,
# Dec 17). So a page does less work, and a page that still fails is asked again. The MID outcomes compare had the
# same fault (#4734, #5063).
RETRY_WAITS = (5, 20)     # seconds before the second and third try of a page that answered 5xx or timed out


def _retryable(err) -> bool:
    """A 5xx answer, a timeout or a dropped connection. A 4xx is the request's own fault and is never tried again."""
    code = getattr(err, "code", None)
    if isinstance(code, int):
        return code >= 500
    return isinstance(err, (TimeoutError, urllib.error.URLError, ConnectionError))


def get_retrying(get, path_qs: str, waits=RETRY_WAITS, sleep=time.sleep) -> list[dict]:
    """One page. A 5xx or a timeout is tried again after each wait; a 4xx, or the last try's fault, stops the run."""
    for i in range(len(waits) + 1):
        try:
            return get(path_qs)
        except Exception as err:  # noqa: BLE001 - re-raised below unless it is a transient fault
            if i == len(waits) or not _retryable(err):
                raise
            print("census read: %s; try %d of %d in %ds" % (err, i + 2, len(waits) + 1, waits[i]), file=sys.stderr)
            sleep(waits[i])


def _quoted(v) -> str:
    """A value as PostgREST reads it inside or=(...): double-quoted, so a space, a comma, a dot or a parenthesis
    in a college's name is part of the value, then percent-encoded (live_closed_lists quotes in.(...) the same way)."""
    return urllib.parse.quote('"%s"' % str(v).replace("\\", "\\\\").replace('"', '\\"'), safe="")


def after_id(last: dict) -> str:
    return "&id=gt.%d" % int(last["id"])


def after_college_control(last: dict) -> str:
    """The rows after (college, control_number), in that order. `college >= X` is the range the primary key's
    index reads; within it, a later college or a later control number at the same college."""
    c, n = _quoted(last["college"]), _quoted(last["control_number"])
    # Outside or=(...) PostgREST takes a value as written, quotes included, so the range filter is unquoted,
    # as college=eq. is everywhere else in these scripts.
    return "&college=gte.%s&or=(college.gt.%s,control_number.gt.%s)" % (C.P.q(last["college"]), c, n)


def keyset_pages(path_qs: str, order: str, after, get=None, page: int | None = None, sleep=time.sleep) -> list[dict]:
    """Every row of a PostgREST read in `order`, a page at a time, each page asking for the rows after the last
    one read (`after(last row)` is that filter). `order` must be unique per row, or a row sharing its key with a
    page's last row would be skipped. A page that does not move past the one before stops the run."""
    get = get or C.P._get
    page = page or C.PAGE_SIZE
    out, tail = [], ""
    while True:
        rows = get_retrying(get, "%s&order=%s&limit=%d%s" % (path_qs, order, page, tail), sleep=sleep)
        out.extend(rows)
        if len(rows) < page:
            return out
        nxt = after(rows[-1])
        if nxt == tail:
            raise SystemExit("census read: the page after %r did not move on; stopping (order=%s)" % (tail, order))
        tail = nxt


def read_live(get=None, sleep=time.sleep) -> dict:
    """The three lists by anon REST. Programs come in id order and are put in (college, control_number) order
    here, the order the offset read gave: (college, control_number) carries no unique constraint on that table,
    so it is no safe key to page by. Records page on their primary key."""
    programs = keyset_pages("coci_college_programs?select=id,college,control_number,status,program_title"
                            "&or=(status.like.Active*,status.eq.Approved)", "id", after_id, get, sleep=sleep)
    programs.sort(key=lambda p: (p.get("college") or "", p.get("control_number") or "", p["id"]))
    for p in programs:
        del p["id"]
    records = keyset_pages("program_requirement_records?select=college,control_number,checks",
                           "college,control_number", after_college_control, get, sleep=sleep)
    registry = C.fetch_all("program_source_registry?select=college,catalog_url&order=college")
    return {"programs": programs, "records": records, "registry": registry, "program_courses": None}


def live_closed_lists(asks: dict[str, list[str]]) -> list[dict]:
    """For each college's no-closed-list programs, the rows the Program Course File holds now."""
    out = []
    for college, cns in sorted(asks.items()):
        for i in range(0, len(cns), 150):
            part = ",".join(urllib.parse.quote('"%s"' % c, safe="") for c in cns[i:i + 150])
            out += C.fetch_all("coci_program_courses?select=college,program_control_number&college=eq.%s"
                               "&program_control_number=in.(%s)&order=program_control_number"
                               % (urllib.parse.quote(college, safe=""), part))
    return out


# ── the census ─────────────────────────────────────────────────────────────
def assign(prog: dict, col: dict | None, live_rec: dict | None, live: bool, parked: dict) -> tuple[str, str | None]:
    """One program's (cause, sub-cause). `prog` is passing-or-not already known to be not passing."""
    cn = prog["control_number"]
    cause, sub = None, None
    score = (col or {}).get("records", {}).get(cn, "absent")
    filed = score if isinstance(score, dict) else None
    if live_rec is not None:
        # A live row decides by its own checks; the filed record names the sub-cause where it can.
        cause = failing_check(live_score(live_rec.get("checks")))
        if filed is not None and S.passes_live(filed):
            sub = "filed record passes (reread not run)"
        elif filed is None:
            sub = "no filed record"
        elif cause.startswith("units_"):
            sub = units_sub(filed)
    elif col is None or not col["read"]:
        cause, sub = "college_never_read", ("capture found no pages" if col and col["preview_only"] else None)
    else:
        method = col["methods"].get(cn)
        if method is None and score == "absent":
            cause = "not_in_capture"
        elif score != "absent":
            if score is None:
                cause = "extraction_error"
            elif S.places_none(score):
                cause = "places_none"
            elif live:
                cause = "not_loaded"
                sub = "filed record passes" if S.passes_live(score) else "filed record fails"
            else:
                cause = "unknown_without_live"
                us = units_sub(score)
                sub = failing_check(score) + ((":" + us) if us else "")
        elif method == "no_closed_list":
            cause = "no_closed_list"
            sub = ncl_sub(((col or {}).get("sources") or {}).get(cn))
        elif method in FOUND_METHODS:
            cause = "found_not_extracted"
        else:
            cause, sub = "page_not_found", method
    # Conversion 14 (Sam, 2026-11-28, r-no-hard-gates-confidence-bars-sam-2026-11-28): parking is a spend hold only,
    # never a counting hold. A parked college's program keeps its own cause; census() marks it parked and leaves it
    # out of the next paid wave. `parked` stays in the signature for callers; parked_college is never assigned.
    return cause, sub


def lever_of(cause: str, sub: str | None, college: str, closed_now: bool | None) -> tuple[str, str]:
    """(lever id, scope) for one gap program: the one change that would move it."""
    if cause == "parked_college":
        return "unpark", college
    if cause == "college_never_read":
        return "first_read", college
    if cause == "not_in_capture":
        return "capture_and_read", college
    if cause == "no_closed_list":
        if closed_now is True:
            return "capture_rerun_closed_list_now_filed", college
        # Read by title (S811): a capture that never ran the lookup reads it by title for free; a lookup that found
        # no page waits on a reader change at the college.
        if sub == "no_lookup":
            return "capture_title_lookup", college
        if sub == "lookup_not_matched":
            return "reader_title_lookup", college
        if closed_now is False:
            return "program_course_file_refresh", "statewide"
        return "program_course_file_check", "statewide"
    if cause == "page_not_found":
        return "reader_page_search", college
    if cause == "found_not_extracted":
        return "paid_read", college
    if cause == "places_none":
        return "reader_page_assignment", college
    if cause == "not_loaded":
        return ("load", college) if sub == "filed record passes" else ("reconcile_then_load", college)
    if cause == "extraction_error":
        return "paid_read", college
    if sub == "filed record passes (reread not run)":
        return "reread", college
    if sub and sub.endswith("ge_pattern_no_units"):
        return "ge_units_steps", "statewide"
    if sub and sub.endswith("noncredit_hours"):
        return "scorer_noncredit_hours", "statewide"
    return "reconcile_steps", college


# Each lever in plain words that name who acts (S678, #3461 page finding 4: "the pipeline's reconcile steps" read as
# coder wording). "A team session" is one of the MAP team's Claude sessions; the Commons shows these words.
LEVER_WORDS = {
    "unpark": ("free", "a session takes the parked college back up under its decision"),
    "first_read": ("paid", "a first read of a college never read (capture free, extraction paid)"),
    "capture_and_read": ("paid", "a fresh capture lists the program, then its extraction"),
    "capture_rerun_closed_list_now_filed": ("paid", "the Program Course File now lists its courses: a fresh capture, then extraction"),
    "capture_title_lookup": ("free", "a fresh capture reads it by its title and award: the state lists no course for "
                                     "it, and the capture on file ran before the title lookup"),
    "reader_title_lookup": ("free", "a reader change finds its page by title and award: the state lists no course "
                                    "for it, and the title lookup found no page"),
    "program_course_file_refresh": ("free", "the Program Course File lists no course for it: program-course-fetch.yml, or none exists"),
    "program_course_file_check": ("free", "check the Program Course File for its courses (needs the live read)"),
    "reader_page_search": ("free", "a reader change finds the program's page (a free page read first)"),
    "paid_read": ("paid", "extraction of a page the capture already found"),
    "reader_page_assignment": ("paid", "a reader change hands it its own page, then extraction"),
    "load": ("free", "the saved record passes and was never loaded into the database: a team session loads it"),
    "reconcile_then_load": ("free", "the saved record fails: a team session writes correction rules from the catalog's own "
                                    "wording, rescores the record, then loads it into the database"),
    "reread": ("free", "the saved record passes and the database holds an older copy: a team session reloads it"),
    "ge_units_steps": ("free", "a team session writes a correction rule that gives the general education pattern its "
                               "units, then rescores the saved record"),
    "scorer_noncredit_hours": ("free", "a scorer reading for a noncredit total in hours"),
    "reconcile_steps": ("free", "a team session writes correction rules from the catalog's own wording, then rescores "
                                "the saved record"),
}


def census(universe: list[dict], committed: dict, records: dict | None, registry: dict,
           closed_now: dict | None = None, parked: dict | None = None,
           outside: dict | None = None, discontinued: dict | None = None,
           college_named: dict | None = None, not_in_catalog: dict | None = None) -> dict:
    """universe: [{college, control_number}]; committed: read_committed(); records: {cn: live row} or
    None when there is no live read; registry: {college: catalog_url}; closed_now: {cn: bool};
    discontinued: {(college, cn): flag} (kb/_program_discontinued.py keys()), each listed apart from the gap;
    college_named: {(college, cn): reason} (college_named_gaps()), each labeled in the gap where it has no live row,
    or None to read no college's file (the output then carries no college_named_gaps key); not_in_catalog:
    {(slug, cn): entry} (kb/_program_confidence_bar.py not_in_catalog_round()), or None to read the committed rounds."""
    parked = PARKED if parked is None else parked
    live = records is not None
    nic_round = B.not_in_catalog_round() if not_in_catalog is None else not_in_catalog
    nic_in_gap, retired_n = collections.Counter(), 0
    by_slug = committed
    gap, passing, tab_only, flagged, collected, aside = [], 0, [], [], [], []
    for prog in universe:
        cn = norm_cn(prog["control_number"])
        slug = C.slug_of(prog["college"])
        col = by_slug.get(slug)
        rec = (records or {}).get(cn)
        filed = (col or {}).get("records", {}).get(cn)
        filed = filed if isinstance(filed, dict) else None
        if live:
            checks = rec.get("checks") if rec is not None else None
        else:
            checks = flat_checks(filed) if filed is not None else None
        if checks is not None and S.counts_passing_on_tab(checks):
            passing += 1
            if scorer_unstated_fails(checks, filed):
                tab_only.append({"college": (col or {}).get("college") or prog["college"], "control_number": cn})
            continue
        college = (col or {}).get("college") or prog["college"]
        flag = (discontinued or {}).get((college, cn)) or (discontinued or {}).get((prog["college"], cn))
        if flag:
            flagged.append({"college": college, "control_number": cn, "how": flag.get("how"),
                            "source_line": flag.get("source_line")})
            continue
        whole = ((col or {}).get("filed") or {}).get(cn)
        src = ((col or {}).get("sources") or {}).get(cn)
        if checks is not None and collected_with_gaps(checks):
            collected.append(collected_entry(college, cn, collected_with_gaps(checks),
                                             B.from_checks(checks, whole, src, (col or {}).get("holders"),
                                                           college=slug)))
            continue
        res = bar_collected(checks, whole, src, (col or {}).get("holders"), college=slug)
        nic = nic_round.get((slug, cn))
        # A record that holds no course, of a program a round found absent from the current catalog (S880): it held
        # another program's page until a later read took that off it. The round's letter decides below, as with no record.
        if res is not None and nic and B.catalog_absent(slug, whole):
            res = None
        if res is not None:
            # The cause and lever it would carry in the gap stay with it: what would raise its bar.
            cause, sub = assign({"control_number": cn, "college": prog["college"]}, col, rec, live, parked)
            lever, _ = lever_of(cause, sub, college, (closed_now or {}).get(cn) if closed_now is not None else None)
            collected.append(dict(collected_entry(college, cn, [], res), cause=cause, sub=sub, lever=lever))
            continue
        cause, sub = assign({"control_number": cn, "college": prog["college"]}, col, rec, live, parked)
        lever, scope = lever_of(cause, sub, college, (closed_now or {}).get(cn) if closed_now is not None else None)
        row = {"college": college, "control_number": cn, "cause": cause, "sub": sub, "lever": lever, "scope": scope}
        if college in parked or prog["college"] in parked:
            row["parked"] = parked.get(college) or parked.get(prog["college"])   # a spend hold: no paid wave
        ng = named_gap(col, cn, cause, prog.get("title"))
        # A found page that a later read opened and found empty (S880: 20 of Skyline's old addresses answer with no
        # course and no total) prints no program, so the round's letter decides below.
        empty = (nic or {}).get("found_page_empty")
        if not ng and cause == "no_closed_list" and sub == "lookup_found_unfiled" and not empty:
            ng = (NCL_PAGE_FOUND, None)
            row["found_page"] = ((((col or {}).get("sources") or {}).get(cn) or {}).get("catalog_lookup")
                                 or {}).get("page", {}).get("url")
        if ng:
            row["named_gap"], row["other_listing"] = ng
        # A college's own named-gap file labels the program with its reason.
        reason = college_named_reason(college_named, (college, prog["college"]), cn, rec, cause, sub)
        if reason:
            row["college_named"] = reason
        if ng or reason:
            # Conversion 6 (Sam, 2026-11-28, r-no-hard-gates-confidence-bars-sam-2026-11-28): a written catalog gap
            # (a GE-pattern certificate, a program the state lists twice, a gap its college's file names) is
            # collected with the gap noted and its bar (kb/_program_confidence_bar.py no_record), out of the gap.
            code = ng[0] if ng else "college_named"
            words = NAMED_GAPS.get(code) if ng else "%s (the college's own file)" % reason
            chk = B.catalog_check_of(slug, cn)
            if chk and chk["verdict"] == "RETIRED":
                # Sam, 2026-11-28: an IGETC or CSU-GE certificate retired for Cal-GETC scores 0 on its old title.
                got, retired_n = B.retired_record(chk), retired_n + 1
            else:
                got = B.no_record(code, words)
            collected.append(dict(collected_entry(college, cn, [], got), record=False,
                                  **{k: v for k, v in row.items() if k not in ("college", "control_number")}))
            continue
        chk = B.catalog_check_of(slug, cn)
        if chk and chk.get("holder") and not (checks is not None or filed is not None):
            # The blocked-120 check names a page another program holds (S755): collected listed_twice, the holder
            # named, kept and never dropped (kb/_program_confidence_bar.py listed_twice_record).
            collected.append(dict(collected_entry(college, cn, [], B.listed_twice_record(chk)), record=False,
                                  named_gap="listed_twice", other_listing=chk["holder"],
                                  **{k: v for k, v in row.items() if k not in ("college", "control_number")}))
            continue
        if nic:
            # Sam, 2026-11-28 (r-not-in-catalog-abc-sam-2026-11-28): absent from its live 2026-27 catalog, the
            # program stays in the gap and the Active universe (the ETA counts it) with the round's flag and a low
            # bar; its COCI status is never changed and no Teachout is set (kb/_program_confidence_bar.py).
            row.update(B.not_in_catalog_fields(nic))
            if nic["recommendation"] in B.SET_ASIDE_LETTERS:
                # Sam, 2026-12-09 (r-set-aside-not-in-catalog-ad-sam-2026-12-09): A and D leave the gap, set aside
                # for the college to confirm; listed apart, never a status change.
                aside.append(row)
                continue
            nic_in_gap[nic["recommendation"]] += 1
        gap.append(row)

    labeled_all = gap + [c for c in collected if c.get("named_gap") or c.get("college_named")]
    by_cause = collections.Counter(g["cause"] for g in gap)
    by_sub = collections.Counter((g["cause"], g["sub"]) for g in gap if g["sub"])
    per_college = {}
    for g in gap:
        pc = per_college.setdefault(g["college"], collections.Counter())
        pc[g["cause"]] += 1

    costs = [c["cost_per_program"] for c in committed.values() if c.get("cost_per_program")]
    median_cost = round(statistics.median(costs), 4) if costs else None
    cost_by_college = {c["college"]: c.get("cost_per_program") for c in committed.values() if c.get("college")}

    labeled = {g["control_number"] for g in gap if g.get("college_named")}
    levers = collections.OrderedDict()
    for g in gap:
        key = (g["lever"], g["scope"])
        L = levers.setdefault(key, {"lever": g["lever"], "scope": g["scope"], "members": []})
        L["members"].append(g["control_number"])
    out_levers = []
    for (lid, scope), L in levers.items():
        kind, words = LEVER_WORDS[lid]
        n = len(L["members"])
        est = None
        if kind == "paid":
            cpp = cost_by_college.get(scope) or median_cost
            est = round(n * cpp, 2) if cpp else None
        out_levers.append({"lever": lid, "scope": scope, "programs": n, "kind": kind, "what": words,
                           "estimate_usd": est,
                           "over_college_limit": bool(est is not None and scope != "statewide" and est > COLLEGE_LIMIT_USD),
                           "members": sorted(L["members"])})
        named_here = sum(1 for m in L["members"] if m in labeled)
        if named_here:
            # A read already made: these members are named gaps in their college's own file.
            out_levers[-1]["college_named"] = named_here
    out_levers.sort(key=lambda x: (-x["programs"], x["lever"], x["scope"]))

    # The next wave: one college per catalog host, by the programs a read there would gain.
    paid_gain = collections.Counter()
    for g in gap:
        if g["lever"] in ("first_read", "paid_read", "capture_and_read", "reader_page_assignment",
                          "capture_rerun_closed_list_now_filed") and not g.get("college_named") and not g.get("parked"):
            paid_gain[g["college"]] += 1
    hosts = {}
    for college, n in paid_gain.items():
        url = registry.get(college)
        if not url:
            for c in committed.values():
                if c.get("college") == college:
                    url = c.get("catalog_url")
        h = host_of(url) or "(no catalog address)"
        cpp = cost_by_college.get(college) or median_cost
        cand = {"college": college, "host": h, "programs": n,
                "estimate_usd": round(n * cpp, 2) if cpp else None,
                "read_before": any(c.get("college") == college and c["read"] for c in committed.values())}
        if h not in hosts or n > hosts[h]["programs"]:
            hosts[h] = cand
    wave = sorted(hosts.values(), key=lambda x: (-x["programs"], x["college"]))

    out = {
        "basis": "live" if live else "committed files only",
        "universe": len(universe),
        "passing": passing,
        "gap": len(gap),
        "outside_universe": outside or {},
        "tab_only": {"cause": TAB_ONLY[0], "what": TAB_ONLY[1], "programs": len(tab_only),
                     "members": sorted(tab_only, key=lambda x: (x["college"], x["control_number"]))},
        "collected_with_gaps": {"what": "collected with its gaps named (checks.gaps) or with a confidence bar and its "
                                        "flags (ruling, 2026-11-28: no hard gates), counted as collected",
                                "programs": len(collected),
                                "by_gap": dict(collections.Counter(g for c in collected for g in c["gaps"])),
                                "by_flag": dict(sorted(collections.Counter(
                                    f for c in collected for f in c.get("flags") or []).items())),
                                "members": sorted(collected, key=lambda x: (x["college"], x["control_number"]))},
        # Worst first (Sam, 2026-11-28: "Give me a worst-first triage view"): every collected program by its bar.
        "triage": [dict(c) for c in sorted(collected, key=lambda x: (
            x["bar"] if isinstance(x.get("bar"), (int, float)) else 101, x["college"], x["control_number"]))],
        "gap_labels": gap_labels(),
        # Since conversion 6 every labeled program is collected (record false); the labels are counted there.
        "named_gaps": {k: {"words": w, "programs": sum(1 for g in labeled_all if g.get("named_gap") == k),
                           "by_cause": dict(collections.Counter(g["cause"] for g in labeled_all if g.get("named_gap") == k)),
                           "members": sorted(([g["college"], g["control_number"]] + ([g["other_listing"]] if g.get("other_listing") else []))
                                             for g in labeled_all if g.get("named_gap") == k)}
                       for k, w in NAMED_GAPS.items()},
        # The rounds of programs absent from their live 2026-27 catalogs (Sam, 2026-11-28, r-not-in-catalog-abc-sam-
        # 2026-11-28: the 385 and the blocked-120 check's NOT LISTED): a flag and a low bar on gap rows, never a status;
        # in_gap counts the rounds' programs still here. catalog_check: the blocked-120 check's other calls.
        "not_in_catalog_round": {"ruling": B.NOT_IN_CATALOG_RULING,
                                 "sources": [os.path.relpath(p, ROOT) for p in B.NOT_IN_CATALOG_ROUNDS],
                                 "programs": dict(sorted(collections.Counter(
                                     v["recommendation"] for v in nic_round.values()).items())),
                                 "in_gap": dict(sorted(nic_in_gap.items())),
                                 "set_aside": dict(sorted(collections.Counter(
                                     a["not_in_catalog"] for a in aside).items())),
                                 "flags": {code: {"recommendation": k, "bar": bar, "words": B.FLAG_WORDS[code]}
                                           for k, (code, bar) in sorted(B.NOT_IN_CATALOG.items())}},
        "catalog_check": {"source": os.path.relpath(B.CATALOG_CHECK_ROUND, ROOT),
                          "item1_source": os.path.relpath(B.ITEM1_ROUND_A, ROOT),
                          "missing_records_sources": [os.path.relpath(p, ROOT) for p in B.MISSING_RECORDS_ROUNDS],
                          "wrong_page_sources": [os.path.relpath(p, ROOT) for p in B.WRONG_PAGE_ROUNDS],
                          "programs": dict(sorted(collections.Counter(
                              v["verdict"] for v in B.catalog_checks().values()).items())),
                          "retired_collected": retired_n},
        "discontinued": {"cause": DISCONTINUED[0], "what": DISCONTINUED[1], "programs": len(flagged),
                         "members": sorted(flagged, key=lambda x: (x["college"], x["control_number"]))},
        # Sam, 2026-12-09, 5:31 PM PT (#4478): letters A and D out of the gap and the outstanding count, for the
        # college to confirm. Each member keeps its cause, its letter and its flag.
        "set_aside": {"ruling": B.SET_ASIDE_RULING, "amends": B.NOT_IN_CATALOG_RULING, "words": B.SET_ASIDE_WORDS,
                      "letters": list(B.SET_ASIDE_LETTERS), "programs": len(aside),
                      # Of the set aside, the second COCI listings (Duplicate in COCI) and the rest (Not in catalog):
                      # kb/reference/count_labels.json names both, and both leave the Offered denominator.
                      "duplicate_in_coci": sum(1 for x in aside if x["not_in_catalog"] in B.DUPLICATE_LETTERS),
                      "duplicate_ruling": B.DUPLICATE_RULING,
                      "not_in_catalog": sum(1 for x in aside if x["not_in_catalog"] not in B.DUPLICATE_LETTERS),
                      "by_letter": dict(sorted(collections.Counter(a["not_in_catalog"] for a in aside).items())),
                      "by_college": dict(sorted(collections.Counter(a["college"] for a in aside).items())),
                      "members": [{"college": a["college"], "control_number": a["control_number"],
                                   "not_in_catalog": a["not_in_catalog"], "cause": a["cause"], "flags": a.get("flags") or []}
                                  for a in sorted(aside, key=lambda x: (x["college"], x["control_number"]))]},
        "statewide_by_cause": {c: by_cause.get(c, 0) for c in CAUSE_IDS},
        "sub_causes": [{"cause": c, "sub": s, "programs": n}
                       for (c, s), n in sorted(by_sub.items(), key=lambda x: -x[1])],
        "per_college": {k: dict(sorted(v.items())) for k, v in sorted(per_college.items())},
        "median_cost_per_program": median_cost,
        "college_limit_usd": COLLEGE_LIMIT_USD,
        "levers": out_levers,
        "next_wave": wave,
        "programs": gap,
    }
    if college_named is not None:
        named = [g for g in labeled_all if g.get("college_named")]
        out["college_named_gaps"] = {
            "what": "named as a gap in the college's own file (named_gaps_*.json), with no live row: collected with the "
                    "gap noted (ruling, 2026-11-28: no hard gates), its cause kept; no further read is owed",
            "programs": len(named),
            "by_reason": dict(sorted(collections.Counter(g["college_named"] for g in named).items())),
            "by_cause": dict(sorted(collections.Counter(g["cause"] for g in named).items())),
            "members": sorted([g["college"], g["control_number"], g["college_named"]] for g in named)}
    return out


def gap_labels(path: str = NG.LABELS_OUT) -> dict:
    """The plain reasons kb/_program_named_gaps.py names for programs with no record (they stay in their pile)."""
    if not os.path.isfile(path):
        return {}
    with open(path, encoding="utf-8") as fh:
        d = json.load(fh)
    return {"programs": d.get("labeled", 0), "by_gap": d.get("by_gap") or {},
            "words": {k: (d.get("gaps") or {}).get(k) for k in d.get("by_gap") or {}}}


def universe_from_live(programs: list[dict]) -> tuple[list[dict], dict]:
    seen, uni, outside = set(), [], collections.Counter()
    for p in programs:
        cn = norm_cn(p.get("control_number"))
        if p.get("status") != "Active":
            outside[p.get("status") or "(none)"] += 1
            continue
        if cn in seen:
            continue
        seen.add(cn)
        uni.append({"college": p.get("college"), "control_number": cn, "title": p.get("program_title")})
    return uni, dict(outside)


def universe_from_committed(committed: dict) -> list[dict]:
    uni, seen = [], set()
    for c in committed.values():
        if not c["read"]:
            continue
        for cn in sorted(c["methods"]):
            if cn not in seen:
                seen.add(cn)
                uni.append({"college": c["college"], "control_number": cn})
    return uni


# ── the files a person reads ───────────────────────────────────────────────
def render_md(r: dict, when: str) -> str:
    L = ["# Harvest gap census", "",
         "Written by `kb/_harvest_gap_census.py` (%s, %s). Every active program without a passing "
         "record, each with one cause and one lever. Counts are a snapshot; rerun "
         "`harvest-gap-census.yml` for today's." % (when, r["basis"]), "",
         "Universe %d · passing %d · without a passing record %d." % (r["universe"], r["passing"], r["gap"]), ""]
    if (r.get("tab_only") or {}).get("programs"):
        L += ["Of the passing, %d %s (listed in the JSON, not counted as gaps)."
              % (r["tab_only"]["programs"], r["tab_only"]["what"]), ""]
    if (r.get("discontinued") or {}).get("programs"):
        L += ["Out of the gap, %d %s (listed in the JSON with the catalog line that marks each)."
              % (r["discontinued"]["programs"], r["discontinued"]["what"]), ""]
    if (r.get("set_aside") or {}).get("programs"):
        L += ["Out of the gap, %d %s (Sam, 2026-12-09: the not-in-catalog rounds' letters %s; listed in the JSON)."
              % (r["set_aside"]["programs"], r["set_aside"]["words"], " and ".join(r["set_aside"]["letters"])), ""]
    if (r.get("collected_with_gaps") or {}).get("programs"):
        L += ["Collected with a named gap, out of the gap: %d (%s)." % (r["collected_with_gaps"]["programs"], ", ".join(
            "%s %d" % kv for kv in sorted(r["collected_with_gaps"]["by_gap"].items()))), ""]
        if r["collected_with_gaps"].get("by_flag"):
            L += ["Their public flags (ruling, 2026-11-28: no hard gates; one record may carry several): %s." % ", ".join(
                "%s %d" % kv for kv in sorted(r["collected_with_gaps"]["by_flag"].items())), ""]
    if r["outside_universe"]:
        L += ["Read by the harvest but outside the universe: " + ", ".join(
            "%s %d" % (k, v) for k, v in sorted(r["outside_universe"].items())) + ".", ""]
    for k, ng in (r.get("named_gaps") or {}).items():
        if ng["programs"]:
            L += ["Named gap, %d programs: \"%s\"" % (ng["programs"], ng["words"]), ""]
    if (r.get("college_named_gaps") or {}).get("programs"):
        L += ["Of those without a passing record, %d are named as a gap in their college's own file, with no live row "
              "(%s): no further read is owed." % (r["college_named_gaps"]["programs"], ", ".join(
                  "%s %d" % kv for kv in sorted(r["college_named_gaps"]["by_cause"].items()))), ""]
    L += ["## By cause", "", "| Cause | Programs |", "|---|---:|"]
    for c in CAUSE_IDS:
        if r["statewide_by_cause"].get(c):
            L.append("| %s | %d |" % (CAUSE_WORDS[c], r["statewide_by_cause"][c]))
    L += ["", "## Top levers", "", "| # | Lever | Where | Programs | Free or paid | Estimate |",
          "|---:|---|---|---:|---|---:|"]
    for i, lv in enumerate(r["levers"][:25], 1):
        est = ("$%.2f" % lv["estimate_usd"]) if lv["estimate_usd"] is not None else ""
        if lv["over_college_limit"]:
            est += " (over the $40 limit)"
        L.append("| %d | %s | %s | %d | %s | %s |" % (i, lv["what"], lv["scope"], lv["programs"], lv["kind"], est))
    if r.get("triage"):
        L += ["", "## Worst first: the collected programs by their confidence bar", "",
              "| Bar | College | Program | Flags |", "|---:|---|---|---|"]
        for t in r["triage"][:25]:
            L.append("| %s | %s | %s | %s |" % ("" if t.get("bar") is None else t["bar"], t["college"],
                                               t["control_number"], ", ".join(t.get("flags") or [])))
    L += ["", "## Next wave: one college per catalog host", "",
          "| College | Host | Programs a read would gain | Estimate | Read before |", "|---|---|---:|---:|---|"]
    for w in r["next_wave"][:20]:
        L.append("| %s | %s | %d | %s | %s |" % (w["college"], w["host"], w["programs"],
                                                 ("$%.2f" % w["estimate_usd"]) if w["estimate_usd"] is not None else "",
                                                 "yes" if w["read_before"] else "no"))
    return "\n".join(L) + "\n"


def dumps(r: dict) -> str:
    """The committed JSON: each program as "cause" or "cause|sub" under its college (the full rows
    run to a megabyte), one top-level key a line so a diff reads by key."""
    out = {k: v for k, v in r.items() if k != "programs"}
    pbc = {}
    for g in r["programs"]:
        pbc.setdefault(g["college"], {})[g["control_number"]] = g["cause"] + ("|" + g["sub"] if g["sub"] else "")
    out["programs_by_college"] = {k: dict(sorted(v.items())) for k, v in sorted(pbc.items())}
    lines = ["  %s: %s" % (json.dumps(k), json.dumps(v, ensure_ascii=False, separators=(",", ":")))
             for k, v in out.items()]
    return "{\n" + ",\n".join(lines) + "\n}\n"


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    src = ap.add_mutually_exclusive_group()
    src.add_argument("--from", dest="src", help="a JSON export of the live lists, in place of REST")
    src.add_argument("--committed-only", action="store_true", help="the committed files alone (no live read)")
    ap.add_argument("--export", help="also write the live lists read to this file")
    ap.add_argument("--json", default=OUT_JSON)
    ap.add_argument("--md", default=OUT_MD)
    ap.add_argument("--when", default=None, help="the date stamped in the outputs (default: today, UTC)")
    a = ap.parse_args(argv)
    import datetime
    when = a.when or datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%MZ")
    committed = read_committed()
    if a.committed_only:
        universe, outside, records, registry, closed_now = universe_from_committed(committed), {}, None, {}, None
    else:
        if a.src:
            with open(a.src, encoding="utf-8") as fh:
                data = json.load(fh)
        else:
            data = read_live()
        universe, outside = universe_from_live(data["programs"])
        records = {norm_cn(r["control_number"]): r for r in data["records"]}
        registry = {r["college"]: r.get("catalog_url") for r in data.get("registry") or []}
        rows = data.get("program_courses")
        if rows is None:
            asks = collections.defaultdict(list)
            uni_cns = {u["control_number"]: u["college"] for u in universe}
            for c in committed.values():
                for cn, m in c["methods"].items():
                    if m == "no_closed_list" and cn in uni_cns and cn not in records:
                        asks[uni_cns[cn]].append(cn)
            # An export without the rows leaves the question open (program_course_file_check).
            rows = live_closed_lists(asks) if not a.src else None
            data["program_courses"] = rows
        closed_now = None
        if rows is not None:
            have = {norm_cn(r["program_control_number"]) for r in rows}
            closed_now = {u["control_number"]: (u["control_number"] in have) for u in universe}
        if a.export:
            os.makedirs(os.path.dirname(os.path.abspath(a.export)), exist_ok=True)
            with open(a.export, "w", encoding="utf-8") as fh:
                json.dump(data, fh)
    r = census(universe, committed, records, registry, closed_now, outside=outside, discontinued=D.keys(),
               college_named=college_named_gaps())
    r["written_at"] = when
    os.makedirs(os.path.dirname(a.json), exist_ok=True)
    with open(a.json, "w", encoding="utf-8") as fh:
        fh.write(dumps(r))
    with open(a.md, "w", encoding="utf-8") as fh:
        fh.write(render_md(r, when))
    print("universe %d, passing %d, gap %d (%s)" % (r["universe"], r["passing"], r["gap"], r["basis"]))
    for c in CAUSE_IDS:
        if r["statewide_by_cause"][c]:
            print("  %-24s %d" % (c, r["statewide_by_cause"][c]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
