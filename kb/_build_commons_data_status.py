#!/usr/bin/env python3
"""_build_commons_data_status.py — the Commons data dashboard's figures, college by college (#3215, slice 1).

Sam, 2026-11-13, relayed by COBIx on #3215: a Commons dashboard for each college's datasets we pull, with
completeness and confidence, known gaps and the asks that would improve them, in the Funding Follow-up
Dashboard's pattern (tiles that filter, a college list, later a side panel). Slice 1 is the tiles and the
college list at #commons/data (commons_data.js draws them from the file this writes).

WHAT IT READS, committed files only (it writes no table and calls no network):
  kb/college_identity/<newest>/crosswalk.json     the universe, through kb/_college_identity_latest.py: every
                                                   college and continuing-education campus, by district (the two
                                                   partner entities stay off this page).
  kb/program_requirements_college/<slug>/          each harvested college's capture (capture.json "started", or
                                                   capture_preview.json on a pull request branch), its filed
                                                   records' scores and summary.json (cost_usd and the programs that
                                                   passed the machine checks at read time).
  kb/_harvest_gap_census.py                        its committed-files functions, imported and never restated: the
                                                   universe the captures listed, the tab's passing test, and one
                                                   cause for each program without a passing record.
  kb/course_outcomes/queue.json                    the colleges whose course SLO read is none, held or parser.
  kb/harvest_scouting/scout-*.json                 COBIx's source scouts: recommendation, access challenge, date.
  kb/spot_checks/*.check.json                      COBIx's spot-check receipts, filed byte for byte as he posted
                                                   them (schema 1: a top-level "tally" keyed by college name, a
                                                   top-level "checked_at", "records", "holds").
  kb/spot_checks/*.later.json                      ours, beside a receipt: a later settlement COBIx posted without
                                                   JSON (kb/spot_checks/README.md names each source comment).

ONE BASIS. Every program figure here is the committed files' own view (the census's --committed-only
universe: the programs each capture listed). It is not the live table's Active count, which the Program
Requirements tab reads; the page says so beside the figure and never mixes the two.

A figure no committed file supplies is null with its reason in "tba", and the page shows TBA (the house rule
for an unmeasured metric), never a zero and never a stand-in.

FOUR MORE TOP-LEVEL KEYS (S647, #3215 and #3220), the contract with the view's later slices (commons_data.js):

  "live"        the live counts per college, basis "live", never mixed with the committed-files figures above.
                Written by kb/_commons_data_live.py in the census workflow's live-counts job (main only, the
                live-counts environment's service key, counts only; its docstring names every table and column it
                reads), handed to the census job as an artifact and taken in here with --live PATH. Shape:
                  {"basis": "live", "state": "read" | "not read yet", "read_at": UTC | null, "run_id": str | null,
                   "source", "tables": {figure: table}, "rule": {...}, "reads": {"counts", "pages"},
                   "statewide": {"colleges", "programs": {...}, "records": {...}, ...,
                                 "totals": {"local_courses", "slo_statements", "slo_courses", "slo_colleges",
                                            "slo_wordings", "plo_statements", "plo_programs", "plo_colleges",
                                            "plo_wordings", "read_at"}},
                   "unmatched": [COCI names],
                   "colleges": {"<crosswalk college_id>": {
                       "names": [COCI spellings],
                       "programs": {"active", "teachout", "approved"},
                       "records": {"total", "checked", "active", "active_passing", "active_with_plos", "teachout",
                                   "teachout_passing", "teachout_with_plos", "approved", "approved_passing",
                                   "approved_with_plos"},
                       "program_courses": {"rows", "active_courses"},
                       "outcomes": {"slo_courses", "slo_courses_on_active", "slo_loaded_at", "objective_courses",
                                    "objective_courses_on_active", "objective_loaded_at",
                                    "slo_renamed_credited", "objective_renamed_credited"},
                       "registry": {"row", "catalog_link", "course_outline_link", "sequence_source",
                                    "sequence_checked"}}},
                   "last_attempt": {"at", "run_id", "ok", "error_class", "http_status", "counts",
                                    "accepted_by_override"} | null,
                   "override": {"accepted_by_override": "accept_active_shift", "active", "previous_active",
                                "run_id"} | null,
                   "flag": "internal"}
                Until the first run: {"basis": "live", "state": "not read yet", "read_at": null, "colleges": {}, ...}
                (LIVE_NOT_READ). FAIL SOFT: a failed read, a missing file, a block that is not counts only, or a
                short read (the floors at COLLEGE_SHARE, ACTIVE_BAND and ACTIVE_FLOOR, documented there) keeps the
                previous committed block whole and records the attempt in last_attempt (ok false, one class from
                ERROR_CLASSES, the HTTP status, and for a short read the counts it saw; never an exception's or an
                export's text), so the page shows the older read_at. With no --live the previous block is carried unchanged, so
                --check holds between census runs. statewide.totals comes from one call apart from the rest
                (collection_totals(), LIVE_TOTALS): a read without all nine keeps the previous nine and their own
                read_at, and nothing else is ever kept under that key.
  "overall"     each college's overall completeness, from "live" alone, basis "live". COBIx's rule on #3215
                (comment 1, "Rules Sam may revisit"), quoted: "Overall = (catalog source + program requirements
                passing + (SLOs + PLOs)/2) / 3, the whole-collection rule. Unread parts count as zero. Objectives,
                descriptions, CPL, PPM, MIS, COE and every Planned bar are left out." and "Catalog source bar: checks
                done out of 3 (catalog link, curriculum view, program maps)." The parts here: catalog = (catalog
                link + curriculum view held + program maps checked) / 3 (the registry records a curriculum view
                only when one is seen, so "checked" reads as "held" there); requirements = Active passing / Active;
                SLOs = SLO courses on Active programs / courses on Active programs; PLOs = Active records with PLOs
                / Active. Each part is clamped to 0..1, and a part with no denominator counts as zero.
                  {"basis": "live", "state", "read_at", "rule", "flag": "shareable",
                   "statewide": {"mean", "colleges"},
                   "colleges": {"<college_id>": {"value": 0..1,
                                                 "parts": {"catalog", "requirements", "slos", "plos"}}}}
                A college the live read did not hold is absent (unread), never zero.
  "dictionary"  one entry per dataset of docs/reference/data_dictionary.md, parsed from the doc (the one source):
                  {"source", "flag": "internal", "errors": [...], "datasets": [{"name", "group", "stage", "owner",
                   "procedure_today", "planned_improvement", "link", "evidence", "evidence_cited",
                   "repo_verifiable", "evidence_missing", "unverified_claims"}]}
                evidence_cited is evidence in the doc family (DOC_FAMILY), a citation and no check; repo_verifiable
                is false when nothing else backs the entry, and then its external claims carry the doc's mark.
  "apis"        the doc's API connection checklist: each API, whether a connection is needed, its status and the
                evidence in the repo for it. A row whose evidence is missing, or a connected or in-progress row
                whose evidence is only cited (the doc family), reads status "unverified", never the status it
                claims (kept as "claimed").
                  {"source", "flag": "internal", "connected", "total", "by_status": {...},
                   "rows": [{"api", "holder", "needed", "status", "claimed", "priority", "evidence",
                             "evidence_cited", "evidence_missing", "note"}]}
  "catalog_coverage"  the catalog data items collected of those needed, four fields pooled statewide (Sam,
                2026-12-06: "pool every item statewide"), from "live" and the live gap census (CENSUS), one row per
                college weakest first; kb/_catalog_coverage.py holds the rule and the shape. The Commons card
                Colleges and catalogs leads with it.

THE CAUSE SIDECARS (S649, #3229: COBIx's item 1, Sam's "make sure any card that has what looks like a link opens up
to something"). Beside the file, one small file per harvested college, PROGRAMS_DIR/<slug>.json, so a cause in the
college's row opens the programs it counts. The page fetches a college's file only when its row or panel opens.
                  {"schema", "college", "slug", "basis": "committed files only",
                   "correction_rules": true | false,
                   "programs": [{"cn", "title", "award", "cause", "lever", "url"[, "units"][, "not_in_catalog",
                                  "bar", "flags"[, "college_can_correct"]]}]}
One entry per program the gap census counts as still to pass at that college: its live read (CENSUS,
programs_by_college, the cause before "|", the lever from its levers' members) where it holds the college, else the
committed-files census, and the file and the row's census_basis say which (review of #3261: the lists had come from
the committed files while the census beside them read live). The row's census_causes and census_levers count the
same entries, so a cause's list and its count agree; the row's causes, levers and gap stay the committed files' own
(the program figures' basis). title and award come from the capture's sources.json; url is the filed record's
source_url where a record is filed (it names the page the reader used), else the capture's source page, and null
when neither is an http(s) address. Sorted by cause, then title. A college with nothing still to pass gets no file.
A college the run no longer holds loses its file. --check compares every sidecar too.
A units cause (units_unequal, units_incomplete, units_unstated) carries "units", the filed record's own sum beside the
figure the catalog prints, from its score (S678, #3461 page finding 3, "our lists add up to A; the catalog prints B"):
{"sum": [lo, hi], "printed": [lo, hi], "status", "measure", "against"}, each figure null where the score holds none.
A program in a round of programs absent from their live 2026-27 catalogs (Sam, 2026-11-28, r-not-in-catalog-abc-sam-
2026-11-28: the 385 and the blocked-120 check's NOT LISTED; kb/_program_confidence_bar.py not_in_catalog_round, by slug
and control number) carries the round's letter, its low bar and its flag (likely_discontinued, with
college_can_correct; not_in_current_catalog; not_in_current_catalog_verify), whichever census the row came from.
Never a status.
correction_rules says whether the college has correction rules of its own on file (a "colleges" entry in
kb/program_requirements_reconcile.json), so the page can say who acts and whether anything is there yet (page finding 4).

THE OUTCOME SIDECARS (S649, Sam's asks 4 and 5 in session: the Overall card's SLO and PLO lines open what is
collected). Beside them, PROGRAMS_DIR/<slug>.outcomes.json for each harvested college with either:
                  {"schema", "college", "slug", "basis": "committed files only",
                   "courses": {"slo_courses", "objective_courses", "read_at", "sources": [...],
                               "by_subject": [{"subject", "slo_courses", "objective_courses"}]},
                   "programs": [{"cn", "title", "award", "outcomes": ["<the record's own words>", ...][, "set_by": "department"]}]}
programs are the filed records' program learning outcomes (record.program.outcomes), text; courses are counts only,
from the committed course-outline reads (kb/course_outcomes/<folder>/read_*.json, trial folders left out), a course
counted once on its normalized key (d-course-key-normalized-s648) and attributed through each row's named_by. One
list read from one outline under AQUA 109 and again under AQUA 109.1 is one course (counted_once, S881). The live read's
per-college counts stay the headline; these say what the committed files hold.

Usage, from the repo root:
  python3 kb/_build_commons_data_status.py [--root DIR] [--out PATH] [--programs-out DIR] [--live PATH] [--check] [--quiet]
(--programs-out defaults to PROGRAMS_DIR beside the default --out, or commons_data_programs/ beside a given --out.)
Refresh: the harvest gap census workflow runs it after the census and the live export (fails soft). Guards:
tests/commons_data_status_build_test.py and tests/commons_data_live_test.py; the view's guard is
tests/commons_data.test.js.
"""
from __future__ import annotations

import argparse
import datetime as dt
import glob
import importlib.util
import json
import math
import os
import re
import sys

SCHEMA = 1
OUT = "kb/status/commons_data.json"
CENSUS = "kb/status/harvest_gap_census.json"   # the gap census's own file, basis live when its workflow wrote it
PROGRAMS_DIR = "kb/status/commons_data_programs"   # the per-college cause sidecars (S649)
CROSSWALK_DIR = "kb/college_identity"   # the newest dated baseline, asked of kb/_college_identity_latest.py
COLLEGE_DIR = "kb/program_requirements_college"
SLO_QUEUE = "kb/course_outcomes/queue.json"
SET_BY_DEPARTMENT = "outcomes_set_by_the_department"   # a list the college sets for a department (kb/_program_outcomes_add.py)
SCOUTS = "kb/harvest_scouting/scout-*.json"
SPOT_CHECKS = "kb/spot_checks/*.check.json"
SPOT_LATER = ".later.json"   # ours, beside <name>.check.json
SPOT_README = "kb/spot_checks/README.md"   # names each receipt's source comment: the tie-break on checked_at
STRONG_AT = 5                # strong needs this many checked records at the college, all agreeing
HOLD_AT = 2                  # this many differing records hold the college's display (the spot-check contract, #3111)
IN_SCOPE = ("college", "continuing_education")

# The age cue on a stamp, in days, in one place (Sam, 1:23 AM PT on #3215): fresh within 7, recent within 30,
# stale after. The page reads these from the file and never restates them.
AGE_DAYS = {"fresh": 7, "recent": 30}

# A college whose displayed catalog link differs from its capture root (COBIx's correction on #3229, comment
# 6867640358, 23:35Z 2026-11-13; taken by the S649 conductor at 02:59Z 2026-11-14): only Copper Mountain. Its capture
# read the 09.03.26 catalog PDF, which now answers 404; the academic-catalogs page answers and links the 26-27 catalog
# reissued 10.26.26. The capture root stays what the capture read until a recapture moves the registry's catalog_url
# (a live write, not this file's). Cosumnes River, El Camino and Citrus answered from outside and stay as stored.
# S740 (2026-11-26): Copper Mountain's entry is removed, as catalog_links() below asks once a recapture moves the
# capture root. Plan s740r1 moved the registry's catalog_url to the college's reissue of 2026-11-18
# (.../2026/11/Final-26-27-Catalog-11.18.26r1.pdf), and read 45836803063 captured that file, so the capture root is
# the file the college serves now and no entry is left. The entry's shape, for the next college: {slug: {"display":
# the catalog page, "current_file": the file it links now, "checks": [{"url", "status", "checked_at", "by"}]}}
# (tests/commons_data_status_build_test.py, 15c and 15d, keeps Copper Mountain's as its worked example).
CATALOG_LINKS: dict = {}

# Every field a college row carries, flagged for the College view (a later slice draws only "shareable").
# catalog_url here is the displayed link; the capture root (capture_root) is the registry's catalog_url field.
FIELDS = {
    "id": "shareable", "name": "shareable", "district": "shareable", "kind": "shareable",
    "harvested": "shareable", "programs": "shareable", "passing": "shareable", "gap": "shareable",
    "read_at": "shareable", "read_kind": "internal", "slug": "internal", "causes": "internal", "programs_file": "internal", "outcomes_file": "internal", "outline_system": "internal",
    "census_causes": "internal", "census_levers": "internal", "census_basis": "internal",
    "census_programs": "shareable", "census_passing": "shareable", "census_gap": "shareable",
    "census_collected": "shareable", "census_set_aside": "shareable",
    "objectives_printed": "shareable",
    "cost_usd": "internal", "passed_at_read": "internal", "slo_queue": "internal", "slo_next": "internal", "scout": "internal",
    "spot_check": "internal", "confidence": "shareable",
    # slice 2 (the expanding row and the side panel): what the college's read receipt says about its read
    "listed_closed": "shareable", "found": "shareable", "extracted": "shareable", "errors": "internal",
    "failed_checks": "internal", "platform": "shareable", "catalog_year": "shareable", "catalog_url": "shareable",
    "capture_root": "shareable", "catalog_now": "shareable", "catalog_checks": "internal",
    "read_seconds": "internal", "run": "internal", "levers": "internal",
    # #3310: who collected each lane, the program maps and the integration line (costs among them, so internal)
    "collection": "internal",
    # the field list the slice 2 read figures take from a harvested college (None, never a zero, when unread)
}

# The figures slice 1 cannot read from a committed file, each with its reason (shown as TBA on the page).
TBA = {
    "confidence": "No spot-check receipt is committed yet (kb/spot_checks/). COBIx's tallies sit on the wave pull "
                  "requests; confidence reads strong, partial or limited once a receipt is filed.",
    "overall": "The overall bar averages catalog source, program requirements and outcomes (SLOs and PLOs "
               "averaged), from live counts per college. It waits on the first live read of the census workflow.",
    "teachout_approved": "Teachout and Approved programs are counted apart from Active in the live COCI table; "
                         "the counts wait on the first live read of the census workflow.",
    "apis": "The checklist is filed in the data dictionary; this tile shows it in the next slice of the page.",
    "jst": "The JST funnel waits on an authorized-student feed from CCCStart; counts only, when it exists.",
    # slice 2: the side panel's sections with no committed source per college, each with its reason
    # "slo" and "objectives" are written by outcome_reasons() from what kb/course_outcomes/ holds, so the count
    # in the words is the count on disk.
    "plo": "Program outcomes are filed with each committed program record (record.program.outcomes in "
           "kb/program_requirements_college/<slug>/records/), not yet read per college here.",
    "catalog_registry": "The catalog link, curriculum view and program map checks are rows in the live program "
                        "source registry, which this file does not carry.",
    "ppm": "Program Pathways Mapper has no official export; 4 pilot term maps are committed "
           "(kb/program_requirements_pilot/sequences/), not yet read per college here.",
    "descriptions": "Usable course descriptions per college come from the description classifier, whose "
                    "counts are not a committed file yet.",
    "cpl": "MAP exhibits per college are a live sync, and no completeness denominator for CPL is defined yet.",
    "mis": "The Fall 2025 MIS course file is committed but not yet joined to each college here.",
    "coe": "The regional labor market crosswalk is committed but not yet read per college here.",
    # The load time only (Sam, Nov 13, on #3229: downfocus whether a person reviewed something; the reason now
    # names the load time alone).
    "loaded": "The load time is a column of the live program requirements table, which this file does not carry.",
    "owners": "The gap census names the change that would move each program, not who makes it; an owner joins each "
              "ask when the asks are filed with one.",
}

RULE = {
    "basis": "committed files only: the programs each college's capture listed (the gap census's committed universe)",
    "passing": "coverage and invented true, arithmetic equal or unstated (the Program Requirements tab's own test)",
    # Plain words on the page (COBIx on #3510, A5): no "key overall, basis live", the acronyms spelled out.
    "overall": "the average of three parts: catalog source, program requirements passing, and the mean of course student "
               "learning outcomes (SLOs) and program learning outcomes (PLOs), from the nightly database count; a part not "
               "read yet counts as zero",
    "confidence": "strong = 5 or more spot-checked records at the college, all agreeing; partial = 5 or more "
                  "checked with one differing, or 5 agree beside an unreachable page; limited = machine checks only, "
                  "fewer than 5 checked whatever they found (a cross-college check), or 2 or more differ (the "
                  "college's figures stay hidden until they agree). An unreachable page is not a checked record; the newest check counts, and on a tie the one "
                  "whose source note is later",
    # The Confidence card's one line on the College Data Collection page (#3229), from the same thresholds as
    # confidence() below, so the page never types a threshold of its own.
    "confidence_card": "Strong: %d or more spot-checked records at the college, all agreeing. Partial: %d or more "
                       "checked with one differing, or %d agreeing beside an unreachable page. Limited: machine checks "
                       "only, fewer than %d checked, or %d or more differing (the college's figures stay hidden until they agree)."
                       % (STRONG_AT, STRONG_AT, STRONG_AT, STRONG_AT, HOLD_AT),
    "age_days": AGE_DAYS,
}


DICTIONARY_DOC = "docs/reference/data_dictionary.md"
DICT_SECTION = "## The datasets"
API_SECTION = "## API connection checklist"
DICT_LABELS = {   # the doc's labels, each on one line, to the key the page reads (None: required, not emitted)
    "Group": "group", "Stage": "stage", "Purpose": None, "Owner / steward": "owner", "Grain": None, "Refresh": None,
    "How we procure or connect today": "procedure_today", "Access and terms": None,
    "Planned improvements": "planned_improvement", "Confidence method": None, "Evidence in the repo": "evidence",
}
GROUPS = ("Harvested", "Connected", "Planned")
STAGES = ("Found", "Assessed", "Asked", "Connected", "Scheduled")   # the register's (docs/reference/data_sources.md)
API_STATUSES = ("connected", "in progress", "planned", "not needed")
UNVERIFIED_MARK = "not verified in the repo"

LIVE_NOT_READ = {"basis": "live", "state": "not read yet", "read_at": None, "run_id": None,
                 "source": "kb/_commons_data_live.py in the live-counts job of harvest-gap-census.yml (the live-counts environment)",
                 "statewide": {}, "unmatched": [], "colleges": {}, "last_attempt": None, "flag": "internal"}
LIVE_GROUPS = ("programs", "records", "program_courses", "outcomes", "registry")
# statewide.totals, beside its read_at: what collection_totals() answers (kb/migrations/2026-12-26_s879_collection_totals.sql).
LIVE_TOTALS = ("local_courses", "slo_statements", "slo_courses", "slo_colleges", "slo_wordings",
               "plo_statements", "plo_programs", "plo_colleges", "plo_wordings")


def iso_now() -> str:
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def load(root: str, rel: str):
    with open(os.path.join(root, rel), encoding="utf-8") as f:
        return json.load(f)


def norm(s: str | None) -> str:
    s = (s or "").replace("Ã±", "ñ").lower()
    s = re.sub(r"\s+(non-credit|noncredit|credit)$", "", s.strip())
    return re.sub(r"[^a-z0-9ñ]+", " ", s).strip()


def display_name(name: str) -> str:
    """Calbright's crosswalk name carries COCI's credit split ("Calbright College Non-Credit"); the page names
    the college once."""
    return re.sub(r"\s+(Non-Credit|Credit)$", "", name)


class Resolver:
    """Every spelling a committed file uses for a college, to its crosswalk entity: the name, its variants and
    its short name, compared without a trailing Credit or Non-Credit (COCI lists Calbright and the two
    continuing-education campuses twice)."""

    def __init__(self, entities: list[dict]):
        self.by = {}
        for e in entities:
            for n in [e.get("college_name"), e.get("short")] + list(e.get("variants") or []):
                if n:
                    self.by.setdefault(norm(n), e["college_id"])

    def __call__(self, name: str | None):
        return self.by.get(norm(name))


def filed_cost(summary: dict) -> float | None:
    """What the college's filed records cost to read. summarize() in _program_requirements_college.py writes
    cost_usd_filed (every filed record's cost, whichever run paid it) beside cost_usd_run (this run's spend,
    0.0 on a free rescore); a summary written before S647 carries cost_usd alone, the run that filed every
    record. A free rescore must never zero a college's cost or drop it from the totals (S653)."""
    v = summary.get("cost_usd_filed")
    return v if isinstance(v, (int, float)) else summary.get("cost_usd")


def spent_block(root: str) -> dict:
    """What the extraction runs themselves cost (S678, COBIx's item 1a): the sum of each run's cost_usd_run in the
    ledger kb/_build_spend_daily.py keeps in kb/reference/model_spend_daily.json, shown beside cost_usd (what the filed
    records cost, whichever run paid). Empty when the ledger is absent, so the page shows TBA."""
    d = _maybe(os.path.join(root, "kb/reference/model_spend_daily.json")) or {}
    runs = d.get("runner_runs") or {}
    if not runs:
        return {}
    # math.fsum, as in overall_block: a sum of floats rounds the same on Python 3.11 and 3.12 (#3602).
    return {"spent_usd": round(math.fsum(r.get("usd") or 0 for r in runs.values()), 2), "spent_runs": len(runs),
            "spent_since": d.get("runner_since")}


def harvest(root: str):
    """Per harvested college, from the committed files through the census's own functions."""
    sys.path.insert(0, os.path.join(root, "kb"))
    import _harvest_gap_census as G  # noqa: E402  (the census's functions, never restated)
    committed = G.read_committed(os.path.join(root, COLLEGE_DIR))
    universe = G.universe_from_committed(committed)
    r = G.census(universe, committed, None, {})
    listed = {}
    for u in universe:
        listed[u["college"]] = listed.get(u["college"], 0) + 1
    out = {}
    for slug, c in committed.items():
        d = os.path.join(root, COLLEGE_DIR, slug)
        summary = _maybe(os.path.join(d, "summary.json")) or {}
        cap = _maybe(os.path.join(d, "capture.json"))
        prev = _maybe(os.path.join(d, "capture_preview.json"))
        acct = cap or prev or {}
        name = c.get("college") or summary.get("college") or acct.get("college")
        causes = dict(r["per_college"].get(name) or {})
        levers = {}
        for g in r["programs"]:
            if g["college"] == name:
                levers[g["lever"]] = levers.get(g["lever"], 0) + 1
        programs = listed.get(name, 0)
        gap = sum(causes.values())
        out[slug] = {
            "name": name, "programs": programs, "passing": programs - gap, "gap": gap, "causes": causes,
            "read_at": acct.get("started"), "read_kind": "capture" if cap else ("capture_preview" if prev else None),
            "cost_usd": filed_cost(summary), "passed_at_read": summary.get("passed_machine_checks"),
            "listed_closed": summary.get("with_closed_list"), "found": summary.get("found"),
            "extracted": summary.get("extracted"), "errors": summary.get("errors"),
            "failed_checks": summary.get("failed"), "platform": acct.get("platform"),
            "catalog_year": acct.get("catalog_year"), **catalog_links(slug, acct.get("catalog_url")),
            "read_seconds": acct.get("seconds"), "run": summary.get("run") or acct.get("run"),
            "levers": dict(sorted(levers.items(), key=lambda x: (-x[1], x[0]))),
        }
    return out, r


def _http(u) -> str | None:
    return u if isinstance(u, str) and re.match(r"^https?://", u, re.I) else None


def read_live_census(root: str, path: str | None):
    """The gap census's file when its basis is live: {name: {cn: (cause, sub)}}, {cn: lever}, written_at. None
    otherwise (a missing file, or one the census wrote from the committed files alone)."""
    d = _maybe(path if path and os.path.isabs(path) else os.path.join(root, path or CENSUS))
    if not d or d.get("basis") != "live" or not isinstance(d.get("programs_by_college"), dict):
        return None
    lever = {}
    for L in d.get("levers") or []:
        for cn in L.get("members") or []:
            lever.setdefault(str(cn), L.get("lever"))
    progs = {}
    for name, m in d["programs_by_college"].items():
        progs[name] = {str(cn): (str(v).split("|")[0], ("|".join(str(v).split("|")[1:]) or None)) for cn, v in (m or {}).items()}
    # The colleges the census names anywhere (its gap or a member list): one it names with no gap has nothing left.
    held = set(progs)
    for key in ("collected_with_gaps", "discontinued", "set_aside", "tab_only"):
        held |= {e.get("college") for e in (d.get(key) or {}).get("members") or [] if isinstance(e, dict)}
    # Per college, the programs collected with a gap and those set aside (S811; Sam, 2026-12-14): the Collect bar's
    # "Not complete yet" splits into still to pass, collected with a gap and set aside.
    counts = {}
    for key in ("collected_with_gaps", "set_aside"):
        n = counts.setdefault(key, {})
        for e in (d.get(key) or {}).get("members") or []:
            if isinstance(e, dict) and e.get("college"):
                n[e["college"]] = n.get(e["college"], 0) + 1
    return {"programs": progs, "lever": lever, "written_at": d.get("written_at"), "held": held, "counts": counts}


def slo_next_of(root: str, colleges: list, live: dict) -> list:
    """Per college, in order: {"state", "why", "runnable"} from scripts/next_slo_colleges.py's queue(), or None where
    the scheduler lists no row (or the tree has no scheduler). Its live counts are this build's live block."""
    path = os.path.join(root, "scripts", "next_slo_colleges.py")
    if not os.path.isfile(path):
        return [None] * len(colleges)
    spec = importlib.util.spec_from_file_location("next_slo_colleges_build", path)
    NS = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(NS)
    lcol = (live or {}).get("colleges") or {}
    by_slug = {c["slug"]: lcol[str(c["id"])] for c in colleges if c.get("slug") and str(c["id"]) in lcol}
    NS.live_counts = lambda *_a, **_k: (by_slug, (live or {}).get("read_at"))
    rows, _ = NS.queue(os.path.join(root, "kb"))
    got = {r["slug"]: r for r in rows if r.get("slug")}
    out = []
    for c in colleges:
        r = got.get(c.get("slug"))
        out.append({"state": r["state"], "why": r.get("why"), "runnable": bool(r.get("trigger")) and not r.get("hunt")}
                   if r else None)
    return out


def merge_census(census: dict, live: dict | None, harvested: dict, resolve) -> tuple[list, dict]:
    """Each harvested college's programs still to pass, from the live census where it holds the college (the same
    figures the census tab and its counts read, review of #3261), else from the committed-files census, labeled.
    Returns (gap entries, {slug: {"basis", "at"}})."""
    by_cid, held = {}, set()
    if live:
        for name, m in live["programs"].items():
            cid = resolve(name)
            if cid is not None:
                by_cid.setdefault(cid, {}).update(m)
        held = {resolve(n) for n in live.get("held") or ()} - {None}
    out, basis = [], {}
    for slug, h in sorted(harvested.items()):
        cid = resolve(h["name"])
        # #4478: a college the live census names with no gap has nothing left (Columbia, Evergreen Valley, Palo Verde
        # on December 9), not the older committed count; one it never names keeps the committed files, labeled.
        if live and cid is not None and (cid in by_cid or cid in held):
            basis[slug] = {"basis": "live", "at": live["written_at"]}
            for cn, (cause, sub) in sorted(by_cid.get(cid, {}).items()):
                out.append({"college": h["name"], "control_number": cn, "cause": cause, "sub": sub,
                            "lever": live["lever"].get(cn) or "reconcile_steps"})
        else:
            basis[slug] = {"basis": "committed files only", "at": None}
            out += [g for g in census["programs"] if g["college"] == h["name"]]
    return out, basis


def cause_programs(root: str, census: dict, harvested: dict, basis: dict | None = None) -> dict:
    """{slug: sidecar} for each harvested college with programs still to pass: the census's own gap list, each
    program with its title, award and catalog page (see THE CAUSE SIDECARS above)."""
    sys.path.insert(0, os.path.join(root, "kb"))
    import _harvest_gap_census as G  # noqa: E402
    slug_of = {h["name"]: slug for slug, h in harvested.items() if h.get("name")}
    by_slug = {}
    for g in census["programs"]:
        slug = slug_of.get(g["college"])
        if slug:
            by_slug.setdefault(slug, []).append(g)
    out, rules = {}, correction_rule_colleges(root)
    import _program_confidence_bar as B  # noqa: E402
    nic = B.not_in_catalog_round()
    for slug, gs in sorted(by_slug.items()):
        d = os.path.join(root, COLLEGE_DIR, slug)
        src = {G.norm_cn(s.get("control_number")): s for s in (_maybe(os.path.join(d, "sources.json")) or [])}
        rd = os.path.join(d, "records")
        files = {G.norm_cn(f[:-5]): f for f in (sorted(os.listdir(rd)) if os.path.isdir(rd) else []) if f.endswith(".json")}
        rows = []
        for g in gs:
            cn = g["control_number"]
            s = src.get(cn) or {}
            url, filed = None, None
            if cn in files:
                filed = _maybe(os.path.join(rd, files[cn])) or {}
                url = _http(filed.get("source_url"))
            url = url or _http((s.get("source") or {}).get("url"))
            row = {"cn": cn, "title": s.get("title"), "award": s.get("award"), "cause": g["cause"],
                   "lever": g["lever"], "url": url}
            u = units_figures(filed) if str(g["cause"]).startswith("units_") else None
            if u:
                row["units"] = u
            if (slug, cn) in nic:
                row.update(B.not_in_catalog_fields(nic[(slug, cn)]))
            rows.append(row)
        rows.sort(key=lambda x: (x["cause"], (x["title"] or "").lower(), x["cn"]))
        b = (basis or {}).get(slug) or {"basis": "committed files only", "at": None}
        out[slug] = {"schema": SCHEMA, "college": harvested[slug]["name"], "slug": slug, "basis": b["basis"],
                     "census_at": b["at"], "correction_rules": harvested[slug]["name"] in rules,
                     "programs": rows}
    return out


def _pair(v):
    """A score's [lo, hi] as two numbers, or None where it holds no figure."""
    if not isinstance(v, (list, tuple)) or not v or v[0] is None:
        return None
    lo = v[0]
    hi = v[1] if len(v) > 1 and v[1] is not None else lo
    return [lo, hi]


def units_figures(filed: dict | None) -> dict | None:
    """The filed record's sum of its blocks beside the total the catalog prints, from its score's arithmetic check
    (see THE CAUSE SIDECARS above). None when the record or its check holds neither figure."""
    sc = (filed or {}).get("score") or {}
    ar = sc.get("arithmetic") or {}
    total, printed = _pair(ar.get("computed")), _pair(ar.get("stated"))
    if total is None and printed is None:
        return None
    return {"sum": total, "printed": printed, "status": ar.get("status"),
            "measure": "hours" if sc.get("measure") == "hours" else "units",
            "against": ar.get("against") or "program"}


def correction_rule_colleges(root: str) -> set:
    """The colleges with correction rules of their own on file (kb/program_requirements_reconcile.json)."""
    d = _maybe(os.path.join(root, "kb", "program_requirements_reconcile.json")) or {}
    return set((d.get("colleges") or {}).keys())


_ck = importlib.util.spec_from_file_location("course_key", os.path.join(os.path.dirname(os.path.abspath(__file__)), "course_key.py"))
_CK = importlib.util.module_from_spec(_ck)
_ck.loader.exec_module(_CK)


def course_key(code) -> str:
    """The one course key (d-course-key-normalized-s648), from kb/course_key.py. The page opens a subject to its courses
    under the same key (courseKey in commons_data.js), so a subject the two spelled apart would open to nothing."""
    return _CK.raw_key(code) or ""


def subject_of(key: str) -> str:
    m = re.match(r"^[A-Z&/]+", key)
    return m.group(0) if m else "(no subject)"


def _no_objectives_systems() -> tuple:
    """The outline systems whose course outlines are not known to print objectives, read from OBJECTIVES_BY_SYSTEM in
    kb/_objectives_by_system.py, the one source the SLO reader imports too (S650, COBIx on #3286): every system whose
    "printed" is not True ("template" for eLumen, where each college's catalog template decides and the trial pages
    printed none). A college read only on such a system that holds no objective course reads "the outlines print
    none", never a missing figure. Never restated here."""
    here = os.path.dirname(os.path.abspath(__file__))
    spec = importlib.util.spec_from_file_location("objectives_by_system", os.path.join(here, "_objectives_by_system.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return tuple(sorted(k for k, v in mod.OBJECTIVES_BY_SYSTEM.items() if (v or {}).get("printed") is not True))


NO_OBJECTIVES_SYSTEMS = _no_objectives_systems()


def objectives_printed(s: dict | None):
    """False when every committed read of the college is on a system whose outlines print no objectives and none was
    found; None when it cannot be said (no read, or a system that prints them)."""
    if not s or s["obj"] or not s.get("systems"):
        return None
    return False if all(x in NO_OBJECTIVES_SYSTEMS for x in s["systems"]) else None


def counted_once(read: dict) -> set:
    """The courses of {course key: {(the outline's address, its list's fingerprint), ...}}, each outline's list counted
    once: a whole number leaves when every list it was read with was also read, from the same address, under that number
    with a decimal. An index that drops the decimals files AQUA 109.1's outline under AQUA 109, and a later read files it
    under its own number (S881: 22 courses of College of San Mateo and 2 of Victor Valley). A whole number and a decimal
    with an outline each, or with another list on one page, stay two courses."""
    decimals: dict[str, set] = {}
    for key, lists in read.items():
        whole, dot, part = key.rpartition(".")
        if dot and part.isdigit() and whole in read:
            decimals.setdefault(whole, set()).update(lists)
    return {key for key, lists in read.items()
            if any(None in one for one in lists) or not lists <= decimals.get(key, set())}


def college_outcomes(root: str, harvested: dict) -> dict:
    """{slug: sidecar} of what is collected about outcomes (S649, Sam's ask 4 in session): each filed record's program
    learning outcomes, in the record's own words, and the committed course-outline reads' SLO and objective courses by
    subject (counts, never text; the reads are kb/course_outcomes/<folder>/read_*.json, trial folders left out). A
    college with neither gets no file. See THE OUTCOME SIDECARS above."""
    sys.path.insert(0, os.path.join(root, "kb"))
    import _harvest_gap_census as G  # noqa: E402
    slo = {}
    for path in sorted(glob.glob(os.path.join(root, OUTCOMES, "*", "read_*.json"))):
        if os.path.basename(os.path.dirname(path)).startswith("trial_"):
            continue
        d = _maybe(path) or {}
        rel = os.path.relpath(path, root)
        for row in d.get("rows") or []:
            k = course_key(row.get("code"))
            if not k:
                continue
            # A read whose source file names its college (Mt. SAC's WebCMS extract, S765) counts every course for
            # that college, as the loader loads it, whether or not a loaded record names the course.
            from_file = [row["college_slug"]] if row.get("college_from_file") and row.get("college_slug") else []
            for slug in row.get("named_by") or from_file:
                if slug not in harvested:
                    continue
                s = slo.setdefault(slug, {"slo": {}, "obj": {}, "at": None, "files": set(), "systems": set()})
                if d.get("system"):
                    s["systems"].add(d["system"])
                # a "groups" row holds each college's SLOs in its own group (sdccd's reports)
                if row.get("outcomes") or any((g or {}).get("outcomes") for g in row.get("groups") or []):
                    s["slo"].setdefault(k, set()).add((row.get("report"), row.get("fingerprint")))
                if row.get("objectives"):
                    s["obj"].setdefault(k, set()).add((row.get("report"), row.get("objectives_fingerprint")))
                s["files"].add(rel)
                if d.get("at") and (s["at"] is None or d["at"] > s["at"]):
                    s["at"] = d["at"]
    for s in slo.values():
        s["slo"], s["obj"] = counted_once(s["slo"]), counted_once(s["obj"])
    out = {}
    for slug, h in sorted(harvested.items()):
        rd = os.path.join(root, COLLEGE_DIR, slug, "records")
        plos = []
        for f in (sorted(os.listdir(rd)) if os.path.isdir(rd) else []):
            if not f.endswith(".json"):
                continue
            r = _maybe(os.path.join(rd, f)) or {}
            o = (((r.get("record") or {}).get("program") or {}).get("outcomes")) or []
            o = [str(x).strip() for x in o if str(x or "").strip()]
            if o:
                plos.append({"cn": G.norm_cn(r.get("control_number") or f[:-5]), "title": r.get("title"),
                             "award": r.get("award"), "outcomes": o,
                             **({"set_by": "department"} if (r.get("plo_handover") or {}).get("flag") == SET_BY_DEPARTMENT else {})})
        plos.sort(key=lambda x: ((x["title"] or "").lower(), x["cn"]))
        s = slo.get(slug)
        subjects = []
        if s:
            for sub in sorted({subject_of(k) for k in s["slo"] | s["obj"]}):
                subjects.append({"subject": sub, "slo_courses": sum(1 for k in s["slo"] if subject_of(k) == sub),
                                 "objective_courses": sum(1 for k in s["obj"] if subject_of(k) == sub)})
        if not plos and not subjects:
            continue
        out[slug] = {"schema": SCHEMA, "college": h["name"], "slug": slug, "basis": "committed files only",
                     "courses": {"slo_courses": len(s["slo"]) if s else 0, "objective_courses": len(s["obj"]) if s else 0,
                                 "read_at": s["at"] if s else None, "sources": sorted(s["files"]) if s else [],
                                 "systems": sorted(s["systems"]) if s else [],
                                 "objectives_printed": objectives_printed(s),
                                 "by_subject": subjects},
                     "programs": plos}
    return out


# ── #3310 (Sam, 2026-11-14): three cards on a college's panel, How it's collected, Program pathway maps, Data
# sources, and the SIS and curriculum system integration line. Each line is what a committed file says, or it says
# plainly that nothing records it. The live registry's pathway state stays in the live block; the page joins the two.
# The Program Pathways Mapper member list: the 60 VALUES rows the S444 file holds. Its header says the list pasted
# from programmapper.org/ppm-schools named 63 community colleges. Why three were not filed, in Sam's answer (Sheet 198
# card 11, 2026-11-14): "I think the 3 were not cccs so no need to worry about it." His 2026-10-21 remark in the S444
# file says the same. The parse reads all 60, and tests/commons_data_status_build_test.py (16) pins that count.
PPM_LIST = "kb/supabase_program_source_ppm_hosts_s444.sql"
PPM_LIST_BY = "programmapper.org/ppm-schools, copied 2026-10-21"   # supplied by Sam (S444); the cards name roles, never people
MAP_FILES = "kb/program_requirements_pilot/sequences/*.json"   # the committed term-by-term program maps
COCI_EXPORTS = ("kb/reference/coci_course_list.xlsx", "tmc/source_data/coci_program_export_*.csv")
COCI_WORKFLOW = "COCI offerings sync"
# the script named in words; split so (15b) still finds no import of the reader in this file
SLO_READER = {"script": "kb/_course_outcomes_read" + ".py", "workflow": "Course outcomes read",
              "cost": "No model cost: the reader opens public pages and calls no model. Runner time is not recorded."}
PROGRAM_READER = {"scripts": "kb/_program_requirements_college.py (capture, extract, file)",
                  "workflows": ["Program requirements, one college", "Program requirements, a wave of colleges"]}
# A college whose SIS or curriculum system connection someone has confirmed: {college_id: {"state", "note", "by"}}.
# Empty: nothing in the repo records one (Sam thinks the MAP team has curriculum system connections at a few
# colleges; until its curriculum-system lead confirms which, every college reads "none known", never a guess).
SIS_CMS_INTEGRATION: dict = {}


def ppm_members(root: str) -> list:
    """[(college, host)] from the VALUES list Sam supplied (the whole list, whichever rows the update wrote)."""
    text = _read_text(os.path.join(root, PPM_LIST))
    m = re.search(r"with v\(college, host\) as \(values(.*?)\n\)", text, re.S)
    return [(a.replace("''", "'"), b) for a, b in re.findall(r"\(\s*'((?:[^']|'')*)'\s*,\s*'((?:[^']|'')*)'\s*\)", m.group(1))] if m else []


def ppm_values_rows(root: str) -> int:
    """How many rows the list's VALUES block holds, counted by line, so a row the parse drops cannot vanish unseen."""
    text = _read_text(os.path.join(root, PPM_LIST))
    m = re.search(r"with v\(college, host\) as \(values(.*?)\n\)", text, re.S)
    return sum(1 for line in (m.group(1) if m else "").splitlines() if line.strip().startswith("("))


def collection_facts(root: str, harvested: dict, outcomes: dict, resolve, unmatched: list) -> tuple[dict, dict]:
    """({college_id: facts}, statewide) for the #3310 cards, from committed files only."""
    sys.path.insert(0, os.path.join(root, "kb"))
    import _harvest_gap_census as G  # noqa: E402
    slug_id = {}
    for slug, h in harvested.items():
        cid = resolve(h["name"])
        if cid is not None:
            slug_id[slug] = cid
    out: dict = {}

    def entry(cid):
        return out.setdefault(cid, {"program_reader": None, "slo_read": None, "plo_programs": 0,
                                    "ppm_member": None, "maps": {"held": 0, "on_records": 0, "files": []}})

    # the program requirements reader: the model each filed record names, and the records' control numbers
    cns = {}
    for slug, h in harvested.items():
        cid = slug_id.get(slug)
        rd = os.path.join(root, COLLEGE_DIR, slug, "records")
        if cid is None or not os.path.isdir(rd):
            continue
        models, n = {}, 0
        cns[cid] = set()
        for f in sorted(os.listdir(rd)):
            if not f.endswith(".json"):
                continue
            r = _maybe(os.path.join(rd, f)) or {}
            n += 1
            cns[cid].add(G.norm_cn(r.get("control_number") or f[:-5]))
            if r.get("model"):
                models[r["model"]] = models.get(r["model"], 0) + 1
        e = entry(cid)
        e["program_reader"] = {"records": n, "models": dict(sorted(models.items(), key=lambda x: (-x[1], x[0]))),
                               "run": h.get("run"), "at": h.get("read_at"), "cost_usd": h.get("cost_usd"), "platform": h.get("platform")}
        e["plo_programs"] = len((outcomes.get(slug) or {}).get("programs") or [])

    # the course outcomes reader: the newest committed read that names the college (trial runs left out)
    for path in sorted(glob.glob(os.path.join(root, OUTCOMES, "*", "read_*.json"))):
        if os.path.basename(os.path.dirname(path)).startswith("trial_"):
            continue
        d = _maybe(path) or {}
        named = set()
        for row in d.get("rows") or []:
            if isinstance(row, dict):
                named.update(row.get("named_by") or [])
        for slug in named:
            cid = slug_id.get(slug)
            if cid is None:
                continue
            e = entry(cid)
            cur = e["slo_read"]
            if cur is None or (d.get("at") or "") > (cur.get("at") or ""):
                e["slo_read"] = {"run": str(d.get("run") or "") or None, "at": d.get("at"), "system": d.get("system"),
                                 "source_kind": d.get("source_kind"), "file": os.path.relpath(path, root)}

    # Program Pathways Mapper members, as Sam supplied them
    members = ppm_members(root)
    for college, host in members:
        name = college.replace("''", "'")
        cid = resolve(name)
        if cid is None:
            unmatched.append({"file": PPM_LIST, "name": name})
            continue
        entry(cid)["ppm_member"] = {"host": host, "by": PPM_LIST_BY}

    # the committed program maps, and whether each names a program in the college's committed records
    for path in sorted(glob.glob(os.path.join(root, MAP_FILES))):
        d = _maybe(path) or {}
        cid = resolve(d.get("college"))
        if cid is None:
            unmatched.append({"file": os.path.relpath(path, root), "name": d.get("college")})
            continue
        m = entry(cid)["maps"]
        m["held"] += 1
        m["files"].append(os.path.relpath(path, root))
        if G.norm_cn(d.get("control_number")) in cns.get(cid, set()):
            m["on_records"] += 1

    coci = []
    for pat in COCI_EXPORTS:
        coci.extend(sorted(os.path.relpath(p, root) for p in glob.glob(os.path.join(root, pat))))
    statewide = {"ppm_list": {"file": PPM_LIST, "by": PPM_LIST_BY, "colleges": len(members)},
                 "maps": {"files": MAP_FILES, "held": sum(e["maps"]["held"] for e in out.values())},
                 "coci": {"exports": coci, "workflow": COCI_WORKFLOW},
                 "slo_reader": SLO_READER, "program_reader": PROGRAM_READER,
                 "integration": {"known": len(SIS_CMS_INTEGRATION)}}
    return out, statewide


def dumps_programs(d: dict) -> str:
    """One program a line: small to serve, readable in a diff."""
    head = {k: v for k, v in d.items() if k != "programs"}
    lines = [json.dumps(p, ensure_ascii=False, separators=(",", ":")) for p in d["programs"]]
    return (json.dumps(head, ensure_ascii=False, separators=(",", ":"))[:-1] + ',"programs":[\n'
            + ",\n".join(lines) + "\n]}\n")


def programs_dir_for(root: str, out_arg: str | None, programs_arg: str | None) -> str:
    if programs_arg:
        return programs_arg
    if out_arg:
        return os.path.join(os.path.dirname(os.path.abspath(out_arg)), "commons_data_programs")
    return os.path.join(root, PROGRAMS_DIR)


def _maybe(path: str):
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def crosswalk_path(root: str) -> str:
    """The newest identity baseline, asked of the one helper (never a dated folder named here)."""
    sys.path.insert(0, os.path.join(root, "kb"))
    import _college_identity_latest as CL  # noqa: E402
    return CL.latest_crosswalk_path(os.path.join(root, CROSSWALK_DIR))


def receipt_comments(root: str) -> dict:
    """{file name: source comment id} from kb/spot_checks/README.md's table, the tie-break when two receipts for
    one college share a checked_at. A file the README does not name ranks below one it does."""
    text = _read_text(os.path.join(root, SPOT_README))
    return {m.group(1): int(m.group(2))
            for m in re.finditer(r"`([^`]+\.check\.json)` \| \[#\d+ comment (\d+)\]", text)}


def _read_text(path: str) -> str:
    if not os.path.exists(path):
        return ""
    with open(path, encoding="utf-8") as f:
        return f.read()


def read_spot_checks(root: str, resolve, unmatched: list) -> dict:
    """Each college's newest spot-check, read as COBIx posts it: a top-level "tally" keyed by college name and a
    top-level "checked_at". A later settlement of ours (<name>.later.json, beside the receipt) moves a record's
    unreachable count to agrees, and says so. When a college has more than one receipt, the newest by checked_at
    counts; on a tie, the later source comment id the README names (COBIx on PR 3222), never the file order."""
    spot = {}
    comments = receipt_comments(root)
    for path in sorted(glob.glob(os.path.join(root, SPOT_CHECKS))):
        rel = os.path.relpath(path, root)
        s = load(root, rel)
        later = _maybe(path[:-len(".check.json")] + SPOT_LATER) or {}
        settled = {}
        for r in later.get("records") or []:
            settled.setdefault(r.get("college"), []).append(r)
        for name, t in (s.get("tally") or {}).items():
            cid = resolve(name)
            if cid is None:
                unmatched.append({"file": rel, "name": name})
                continue
            if not isinstance(t, dict):
                continue
            agrees, differs, unreachable = int(t.get("agrees") or 0), int(t.get("differs") or 0), int(t.get("page_unreachable") or 0)
            notes = []
            for r in settled.get(name) or []:
                if r.get("was") == "page_unreachable" and r.get("now") == "agrees" and unreachable > 0:
                    unreachable -= 1
                    agrees += 1
                    notes.append(r.get("control_number"))
            entry = {"agrees": agrees, "differs": differs, "unreachable": unreachable,
                     "checked_at": s.get("checked_at"), "file": rel, "pr": s.get("pr"),
                     "comment": comments.get(os.path.basename(path)), "settled_later": notes or None,
                     "held": differs >= HOLD_AT}
            old = spot.get(cid)
            if old is None or _rank(entry) > _rank(old):
                spot[cid] = entry
    return spot


def _rank(e: dict) -> tuple:
    """A receipt's place among one college's receipts: checked_at, then the source comment id (0 when unnamed)."""
    return (e.get("checked_at") or "", e.get("comment") or 0)


def confidence(spot: dict | None, harvested: bool):
    """Sam's three levels (#3111, 2026-11-11), as COBIx's review of #3222 reads them. None for an unread college."""
    if not harvested and not spot:
        return None
    if not spot:
        return {"level": "limited", "why": "machine checks only; no spot-check yet"}
    a, d, u = spot["agrees"], spot["differs"], spot["unreachable"]
    checked = a + d
    said = "%d agree, %d differ, %d unreachable" % (a, d, u)
    if spot.get("settled_later"):
        said += " (record %s agreed later against the captured text)" % ", ".join(spot["settled_later"])
    if d >= HOLD_AT:
        return {"level": "limited", "why": said + "; display held"}
    # A thin tally reads limited whatever it found (COBIx on PR 3222): a 1-of-1 that differs never outranks one that agrees.
    if checked < STRONG_AT:
        return {"level": "limited", "why": said + "; fewer than %d records checked at this college" % STRONG_AT}
    if d == 1 or u:
        return {"level": "partial", "why": said}
    return {"level": "strong", "why": said}


SLICE2 = ("listed_closed", "found", "extracted", "errors", "failed_checks", "platform", "catalog_year", "catalog_url",
          "capture_root", "catalog_now", "catalog_checks", "read_seconds", "run", "levers")


def link_check_result(chk: dict) -> str:
    """One link check in the page's words. A 500 whose server is Pingora with an empty body is the checker's own
    egress refusing (COBIx on #3229, 23:35Z 2026-11-13: his box's egress answers 500 to every plain-http request), so
    it reads "unreachable from here", never as a dead link. Only a 404 or 410 reads "not found"."""
    st = chk.get("status")
    if st == 500 and "pingora" in str(chk.get("server") or "").lower() and not chk.get("body_bytes"):
        return "unreachable from here"
    if st in (404, 410):
        return "not found"
    if isinstance(st, int) and 200 <= st < 400:
        return "answered"
    if isinstance(st, int) and st >= 500:
        return "the site answered with a server error"
    if isinstance(st, int):
        return "the site refused the request"
    return "not checked"


def catalog_links(slug: str, capture_url) -> dict:
    """The catalog link the page displays, split from the capture root the readers use (S650). The capture root stays
    the capture's own catalog_url, the address it read; a college in CATALOG_LINKS shows its display link instead, the
    file its catalog page links to now, and the checks behind the split, each with its result in words.

    An entry holds only while the capture still names the file its checks found missing (COBIx on #3286): once a
    recapture moves the capture root, the builder stops with a plain message, so a stale hand-entered line never
    outlives the problem it fixed."""
    o = CATALOG_LINKS.get(slug) or {}
    if o:
        missing = {c.get("url") for c in o.get("checks") or [] if link_check_result(c) == "not found"}
        if capture_url not in missing:
            raise SystemExit("The catalog link override for %s in CATALOG_LINKS (kb/_build_commons_data_status.py) is "
                             "stale: the capture now reads %s, which is not the file its checks found missing. Remove "
                             "the entry, then rerun the builder." % (slug, capture_url))
    return {"catalog_url": o.get("display") or capture_url, "capture_root": capture_url,
            "catalog_now": o.get("current_file"),
            "catalog_checks": [dict(c, result=link_check_result(c)) for c in o.get("checks") or []] or None}


def slice2_fields(h: dict | None) -> dict:
    """A college's slice 2 read figures: its harvest's, or None for each when the college is unread."""
    return {k: (h.get(k) if h else None) for k in SLICE2}


OUTCOMES = "kb/course_outcomes"


def outcome_hosts(root: str) -> dict:
    """{"slo": [host], "objectives": [host]}: the hosts whose committed outline reads (read_*.json, trial runs left
    out) hold at least one course with outcomes, or with objectives."""
    out = {"slo": set(), "objectives": set()}
    for path in glob.glob(os.path.join(root, OUTCOMES, "*", "read_*.json")):
        host = os.path.basename(os.path.dirname(path))
        if host.startswith("trial_"):
            continue
        with open(path, encoding="utf-8") as f:
            d = json.load(f)
        for r in d.get("rows") or []:
            if not isinstance(r, dict):
                continue
            if r.get("outcomes"):
                out["slo"].add(host)
            if r.get("objectives"):
                out["objectives"].add(host)
    return {k: sorted(v) for k, v in out.items()}


def outcome_reasons(hosts: dict) -> dict:
    s, o = hosts["slo"], hosts["objectives"]
    return {
        "slo": "Course SLO reads are committed for %d host%s under %s/<host>/, not yet read per college here; the SLO "
               "queue's state shows where the queue holds a college." % (len(s), "" if len(s) == 1 else "s", OUTCOMES),
        "objectives": ("Course objectives are committed for %d host%s (%s) under %s/<host>/, not yet read per college "
                       "here." % (len(o), "" if len(o) == 1 else "s", ", ".join(o), OUTCOMES)) if o else
                      "No committed outline read holds course objectives yet.",
    }


def census_words() -> dict:
    """The census's own words for each cause and lever (its CAUSES and LEVER_WORDS), never restated here."""
    import _harvest_gap_census as G  # noqa: E402  (harvest() put kb/ on the path)
    return {"causes": dict(G.CAUSE_WORDS),
            "levers": {k: {"kind": v[0], "what": v[1]} for k, v in G.LEVER_WORDS.items()}}


def github_anchor(heading: str) -> str:
    """The anchor GitHub gives a heading: lower case, punctuation dropped, each space a hyphen."""
    return re.sub(r"[^\w\- ]", "", heading.strip().lower()).replace(" ", "-")


def _section(text: str, head: str) -> str:
    i = text.find("\n" + head + "\n")
    if i < 0:
        return ""
    rest = text[i + len(head) + 2:]
    j = re.search(r"^## ", rest, re.M)
    return rest[:j.start()] if j else rest


def evidence_items(cell: str | None) -> list[str]:
    return [x for x in re.findall(r"`([^`]+)`", cell or "") if x.strip()]


def evidence_ok(root: str, item: str) -> bool:
    """A repo path that exists; `path::text` must also contain the text. A folder with no file under it is missing:
    git keeps no empty folder, so a move that deletes its last file leaves it on this disk alone (COBIx, #5407)."""
    path, _, needle = item.partition("::")
    full = os.path.join(root, path.strip())
    if not os.path.exists(full):
        return False
    if os.path.isdir(full) and not any(files for _, _, files in os.walk(full)):
        return False
    if not needle:
        return True
    if os.path.isdir(full):
        return False
    with open(full, encoding="utf-8", errors="replace") as f:
        return needle in f.read()


# The doc family: evidence that points here is a citation of what this PR's own docs say, never a check of an
# external claim (the review of #3232, finding 4).
DOC_FAMILY = ("docs/reference/data_dictionary.md", "docs/reference/data_sources.md")


def cited(item: str) -> bool:
    return item.partition("::")[0].strip() in DOC_FAMILY


def parse_dictionary(root: str) -> tuple[dict, dict]:
    """The data dictionary's datasets and its API checklist, from the doc alone."""
    path = os.path.join(root, DICTIONARY_DOC)
    errors = []
    if not os.path.exists(path):
        return ({"source": DICTIONARY_DOC, "flag": "internal", "errors": ["the doc is missing"], "datasets": []},
                {"source": DICTIONARY_DOC, "flag": "internal", "connected": 0, "total": 0, "by_status": {}, "rows": []})
    with open(path, encoding="utf-8") as f:
        text = f.read()
    datasets = []
    for block in re.split(r"^### ", _section(text, DICT_SECTION), flags=re.M)[1:]:
        name, _, body = block.partition("\n")
        name = name.strip()
        got = {}
        for label, val in re.findall(r"^- \*\*(.+?):\*\* (.*)$", body, re.M):
            got[label] = val.strip()
        missing = [lb for lb in DICT_LABELS if lb not in got]
        if missing:
            errors.append("%s: no %s" % (name, ", ".join(missing)))
        if got.get("Group") not in GROUPS:
            errors.append("%s: group %r is not one of %s" % (name, got.get("Group"), ", ".join(GROUPS)))
        if got.get("Stage") not in STAGES:
            errors.append("%s: stage %r is not one of the register's stages" % (name, got.get("Stage")))
        ev = evidence_items(got.get("Evidence in the repo"))
        e = {"name": name}
        for label, key in DICT_LABELS.items():
            if key and key != "evidence":
                e[key] = got.get(label)
        e.update({"link": DICTIONARY_DOC + "#" + github_anchor(name), "evidence": ev,
                  "evidence_cited": [x for x in ev if cited(x)],
                  "repo_verifiable": any(not cited(x) for x in ev),
                  "evidence_missing": [x for x in ev if not evidence_ok(root, x)],
                  "unverified_claims": block.count(UNVERIFIED_MARK)})
        datasets.append(e)
    rows = []
    for line in _section(text, API_SECTION).splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")] if line.startswith("|") else []
        if len(cells) != 7 or cells[0] in ("API", "") or set(cells[0]) <= set("-: "):
            continue
        api, holder, needed, claimed, priority, evidence, note = cells
        ev = evidence_items(evidence)
        miss = [x for x in ev if not evidence_ok(root, x)]
        if claimed not in API_STATUSES:
            errors.append("API %s: status %r is not one of %s" % (api, claimed, ", ".join(API_STATUSES)))
        # A connection is a fact about the repo: it needs evidence outside the doc family. A plan may rest on the
        # register's line (a citation), the record that the plan exists.
        repo_ev = [x for x in ev if not cited(x)]
        held = bool(ev) and not miss and (bool(repo_ev) or claimed in ("planned", "not needed"))
        rows.append({"api": api, "holder": holder, "needed": needed,
                     "status": claimed if held else "unverified", "claimed": claimed,
                     "priority": priority.lower() == "priority", "evidence": ev,
                     "evidence_cited": [x for x in ev if cited(x)], "evidence_missing": miss, "note": note})
    by_status = {}
    for r in rows:
        by_status[r["status"]] = by_status.get(r["status"], 0) + 1
    dictionary = {"source": DICTIONARY_DOC, "flag": "internal", "errors": errors, "datasets": datasets}
    apis = {"source": DICTIONARY_DOC + "#" + github_anchor(API_SECTION[3:]), "flag": "internal",
            "connected": by_status.get("connected", 0), "total": len(rows), "by_status": by_status, "rows": rows}
    return dictionary, apis


def counts_only(block: dict) -> str | None:
    """Why a live block is not counts only, or None. Every college figure is an int or a boolean, a *_at stamp,
    or the college's COCI spellings; anything else (a row, a URL, a person's name) refuses the block."""
    if block.get("basis") != "live" or block.get("state") != "read" or not _STAMP.fullmatch(str(block.get("read_at") or "")):
        return "not a read live block (basis %r, state %r)" % (block.get("basis"), block.get("state"))
    cols = block.get("colleges")
    if not isinstance(cols, dict):
        return "no colleges"
    allowed = set(LIVE_GROUPS) | {"names"}
    for cid, e in cols.items():
        if not isinstance(e, dict) or set(e) - allowed:
            return "college %s carries %s" % (cid, sorted(set(e) - allowed) if isinstance(e, dict) else type(e).__name__)
        if not all(isinstance(n, str) for n in e.get("names") or []):
            return "college %s: names" % cid
        for g in LIVE_GROUPS:
            if not isinstance(e.get(g) or {}, dict):
                return "college %s: %s is not a group of counts" % (cid, g)
            for k, v in (e.get(g) or {}).items():
                if k.endswith("_at"):
                    ok = v is None or (isinstance(v, str) and len(v) <= 40)
                else:
                    ok = isinstance(v, (bool, int)) or v is None
                if not ok:
                    return "college %s: %s.%s is not a count" % (cid, g, k)
    return None


def totals_of(block: dict) -> dict | None:
    """A live block's statewide totals when they are the nine of LIVE_TOTALS, whole numbers all, with their read_at;
    else None, so a part of them or anything beside them is never kept."""
    t = (block.get("statewide") or {}).get("totals")
    if not isinstance(t, dict) or set(t) != {*LIVE_TOTALS, "read_at"} or not _STAMP.fullmatch(str(t["read_at"])):
        return None
    return t if all(isinstance(t[k], int) and not isinstance(t[k], bool) for k in LIVE_TOTALS) else None


def live_block(live_path: str | None, previous: dict | None, universe: int | None = None,
               accept_active_shift: bool = False) -> dict:
    """The live key: a new read, or the previous committed block kept whole (fail soft). `accept_active_shift`
    (the census workflow's dispatch input of the same name, default false) takes, for that one run, a read whose
    only fault is its Active count (outside ACTIVE_BAND, or under ACTIVE_FLOOR with no previous block), so a real,
    lasting change in COCI cannot hold the block at "short read" forever (COBIx, 6857150335). It never takes a read
    short of the college floor, nor an empty one, and the block records that it was taken by override, with the two
    counts and the run id."""
    prev = previous if isinstance(previous, dict) and previous.get("basis") == "live" else dict(LIVE_NOT_READ)
    if not live_path:
        return prev
    try:
        new = _maybe(live_path)
    except ValueError:   # a half-written export
        new, cls = None, "other"
    else:
        cls = "not read" if new is None else None
    counts = None
    if new is not None and not isinstance(new, dict):
        new, cls = None, "other"
    if new is None:
        pass
    elif new.get("state") == "failed":
        cls = new.get("error_class") if new.get("error_class") in ERROR_CLASSES else "other"
    elif counts_only(new) is not None:
        print("the live export is not counts only: %s" % counts_only(new))   # the run's log, never the file
        cls = "not counts only"
    else:
        counts = short_read(new, prev, universe)
        if counts is not None:
            cls = "short read"
    override = None
    if cls == "short read" and accept_active_shift and counts["colleges"] > 0 and counts["coverage_ok"] \
            and counts["active"] > 0:
        override = {"accepted_by_override": "accept_active_shift", "active": counts["active"],
                    "previous_active": counts["previous_active"], "run_id": _run_id(new.get("run_id"))}
        print("::notice::the Commons live counts: a read outside the Active band was accepted by override "
              "(%d Active, previous %s, run %s)" % (counts["active"], counts["previous_active"], override["run_id"]))
        cls = None
    if cls is None:
        out = {"basis": "live", "state": "read"}
        out.update({k: v for k, v in new.items() if k not in ("schema", "state", "basis", "error", "error_class",
                                                              "http_status", "override")})
        out["statewide"] = {k: v for k, v in (new.get("statewide") or {}).items() if k != "totals"}
        nine = totals_of(new) or totals_of(prev)
        if nine:
            out["statewide"]["totals"] = nine
        out["run_id"] = _run_id(new.get("run_id"))
        out["override"] = override
        out["last_attempt"] = {"at": new["read_at"], "run_id": out["run_id"], "ok": True, "error_class": None,
                               "http_status": None, "counts": counts if override else None,
                               "accepted_by_override": bool(override)}
        out["flag"] = "internal"
        return out
    status = (new or {}).get("http_status")
    at = (new or {}).get("at")
    kept = dict(prev)
    kept["last_attempt"] = {"at": at if isinstance(at, str) and _STAMP.fullmatch(at) else iso_now(),
                            "run_id": _run_id((new or {}).get("run_id")), "ok": False, "error_class": cls,
                            "http_status": status if isinstance(status, int) else None, "counts": counts}
    return kept


# The builder's own last_attempt classes: the export's ERROR_CLASSES (kb/_commons_data_live.py) and its two of its
# own. No text from an export or an exception is ever copied into the status file (the review of #3232, finding 1).
ERROR_CLASSES = ("unauthorized", "upstream 5xx", "timeout", "bad header", "count moved", "short read",
                 "no service key", "other", "not read", "not counts only")
_STAMP = re.compile(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ")

# The floors a read must clear to replace the previous block (the review of #3232, finding 2). The export takes
# its whole college universe from coci_college_programs, whose daily replace deletes the table and reloads it in
# chunks, each its own transaction; a stopped sync leaves it short, and stably so, until the next day, so the
# pager's before-and-after count agrees with itself and cannot see it. A read is kept as "read" only when:
#   colleges   it holds at least COLLEGE_SHARE of the crosswalk's colleges (90%: 107 of 118 today). COCI lists
#              programs at every college and campus on the crosswalk, so a full read holds nearly all of them; ten
#              percent leaves room for a college COCI lists under a spelling the crosswalk lacks (named in
#              "unmatched"), and a sync stopped after its first chunks holds far fewer;
#   Active     its Active program count is within ACTIVE_BAND of the previous good block's (85% to 125%). Programs
#              come and go by the dozen in a day, never by the thousand, so a drop past 15% is a short table; the
#              wider top allows a COCI catch-up load;
#   floor      with no previous good block, at least ACTIVE_FLOOR Active programs (15,000: the live census read
#              20,282 on 2026-11-13, #3215; 15,000 is about three quarters of it).
# Otherwise the previous block stays, and last_attempt records "short read" with the counts it saw. The band
# compares with the last GOOD block, so a real, lasting shift would hold the block at "short read" on every later
# run; a person accepts the new level with the census dispatch's accept_active_shift input (live_block), which takes
# that one read and records the override in the block, and never waives the college floor or an empty read.
COLLEGE_SHARE = 0.90
ACTIVE_BAND = (0.85, 1.25)
ACTIVE_FLOOR = 15000


def _run_id(v):
    return str(v) if v is not None and re.fullmatch(r"\d{1,20}", str(v)) else None


def _active(block: dict) -> int:
    return sum(int(((e or {}).get("programs") or {}).get("active") or 0) for e in (block.get("colleges") or {}).values())


def short_read(new: dict, prev: dict, universe: int | None) -> dict | None:
    """None when the read clears the floors; else the counts that failed them."""
    colleges, active = len(new.get("colleges") or {}), _active(new)
    prev_active = _active(prev) if prev.get("state") == "read" else None
    need = int(-(-COLLEGE_SHARE * universe // 1)) if universe else 1
    coverage_ok = colleges >= need
    if prev_active:
        active_ok = ACTIVE_BAND[0] * prev_active <= active <= ACTIVE_BAND[1] * prev_active
    else:
        active_ok = active >= ACTIVE_FLOOR
    if coverage_ok and active_ok:
        return None
    return {"colleges": colleges, "colleges_needed": need, "coverage_ok": coverage_ok, "active": active,
            "previous_active": prev_active, "active_ok": active_ok,
            "active_band": list(ACTIVE_BAND) if prev_active else None, "active_floor": None if prev_active else ACTIVE_FLOOR}


def _share(n, d) -> float:
    return 0.0 if not d or n is None else max(0.0, min(1.0, n / d))


def overall_block(live: dict) -> dict:
    """Each college's overall bar from the live counts (the rule is quoted in the module docstring)."""
    out = {"basis": "live", "state": live.get("state"), "read_at": live.get("read_at"), "rule": RULE["overall"],
           "flag": "shareable", "statewide": {"mean": None, "colleges": 0}, "colleges": {}}
    for cid, e in sorted((live.get("colleges") or {}).items(), key=lambda kv: (len(str(kv[0])), str(kv[0]))):
        p, r, pc, o, g = (e.get(k) or {} for k in LIVE_GROUPS)
        act = p.get("active")
        parts = {
            "catalog": round((int(bool(g.get("catalog_link"))) + int(bool(g.get("course_outline_link")))
                              + int(bool(g.get("sequence_checked")))) / 3, 4),
            "requirements": round(_share(r.get("active_passing"), act), 4),
            "slos": round(_share(o.get("slo_courses_on_active"), pc.get("active_courses")), 4),
            "plos": round(_share(r.get("active_with_plos"), act), 4),
        }
        val = (parts["catalog"] + parts["requirements"] + (parts["slos"] + parts["plos"]) / 2) / 3
        out["colleges"][str(cid)] = {"value": round(val, 4), "parts": parts}
    vals = [v["value"] for v in out["colleges"].values()]
    # math.fsum, not sum(): Python 3.12 compensates sum() over floats and 3.11 does not, so one mean rounded
    # 0.6544 here and 0.6543 in CI (#3602). fsum is exact on both, so the file builds the same everywhere.
    out["statewide"] = {"mean": round(math.fsum(vals) / len(vals), 4) if vals else None, "colleges": len(vals)}
    return out


def pending_fields(old: dict, built: dict) -> list:
    """College-row fields the builder writes (FIELDS) that no row of the committed file carries yet (S811): a PR that
    adds a field does not commit commons_data.json, which commons-data-main.yml rebuilds on main after the merge, so
    --check sets the new field aside until then. A field the committed file carries is compared as before."""
    have = {k for c in old.get("colleges") or [] if isinstance(c, dict) for k in c}
    new = {k for c in built.get("colleges") or [] if isinstance(c, dict) for k in c}
    return sorted(k for k in new - have if k in FIELDS) if old.get("colleges") else []


def without_fields(built: dict, fields: list) -> dict:
    """The built file less the named college-row fields."""
    if not fields:
        return built
    out = dict(built)
    if isinstance(built.get("fields"), dict):
        out["fields"] = {k: v for k, v in built["fields"].items() if k not in fields}
    out["colleges"] = [{k: v for k, v in c.items() if k not in fields} if isinstance(c, dict) else c
                       for c in built.get("colleges") or []]
    return out


def catalog_course_lists(root: str):
    """How many colleges have a printed catalog course list on file (kb/hand_filed_catalogs/courses/index.json), the
    only place a course can be checked against its college's catalog; None when the index is not there."""
    idx = _maybe(os.path.join(root, "kb", "hand_filed_catalogs", "courses", "index.json"))
    cols = (idx or {}).get("colleges")
    return len({c.get("slug") for c in cols if c.get("slug")}) if isinstance(cols, list) else None


def build(root: str, live_path: str | None = None, previous: dict | None = None, accept_active_shift: bool = False,
          census_path: str | None = None) -> dict:
    cw_path = crosswalk_path(root)
    cw = load(root, os.path.relpath(cw_path, root))
    entities = [e for e in cw.get("colleges") or [] if e.get("entity_kind") in IN_SCOPE]
    resolve = Resolver(entities)
    unmatched = []

    harvested, census = harvest(root)
    live_census = read_live_census(root, census_path)
    merged, cbasis = merge_census(census, live_census, harvested, resolve)
    lc_counts = {}
    for k, m in ((live_census or {}).get("counts") or {}).items():
        by_id = lc_counts.setdefault(k, {})
        for n, v in m.items():
            cid = resolve(n)
            by_id[cid] = by_id.get(cid, 0) + v   # two census names of one college add up (COBIx's note 2 on #4818)
    sidecars = cause_programs(root, {"programs": merged}, harvested, cbasis)
    ccount = {}
    for g in merged:
        cc = ccount.setdefault(g["college"], {"causes": {}, "levers": {}})
        cc["causes"][g["cause"]] = cc["causes"].get(g["cause"], 0) + 1
        cc["levers"][g["lever"]] = cc["levers"].get(g["lever"], 0) + 1
    outcomes = college_outcomes(root, harvested)
    by_id = {}
    for slug, h in harvested.items():
        cid = resolve(h["name"])
        if cid is None:
            unmatched.append({"file": COLLEGE_DIR + "/" + slug, "name": h["name"]})
            continue
        by_id[cid] = dict(h, slug=slug)

    sys.path.insert(0, os.path.join(root, "kb"))
    import _program_requirements_college as PC  # noqa: E402  (the harvest's one slug rule)
    slo = {}
    q = _maybe(os.path.join(root, SLO_QUEUE)) or {}
    slug_to_id = {h["slug"]: cid for cid, h in by_id.items()}
    for e in entities:
        slug_to_id.setdefault(PC.slug_of(e["college_name"]), e["college_id"])
        slug_to_id.setdefault(PC.slug_of(display_name(e["college_name"])), e["college_id"])
    for slug, v in (q.get("colleges") or {}).items():
        cid = slug_to_id.get(slug)
        if cid is None:
            unmatched.append({"file": SLO_QUEUE, "name": slug})
            continue
        slo[cid] = {"state": v.get("state"), "why": v.get("why"), "on": v.get("on"), "by": v.get("by")}

    scouts = {}
    for path in sorted(glob.glob(os.path.join(root, SCOUTS))):
        s = load(root, os.path.relpath(path, root))
        for c in s.get("colleges") or []:
            cid = resolve(c.get("college"))
            if cid is None:
                unmatched.append({"file": os.path.relpath(path, root), "name": c.get("college")})
                continue
            cu = c.get("catalog_url") if isinstance(c.get("catalog_url"), dict) else {}
            scouts[cid] = {"recommendation": c.get("recommendation"), "challenge": (c.get("access") or {}).get("challenge"),
                           "checked_at": c.get("checked_at"), "wave": s.get("wave"),
                           "platform": c.get("platform"), "catalog_year": cu.get("catalog_year"), "catalog_url": cu.get("found")}

    spot = read_spot_checks(root, resolve, unmatched)
    facts, collection = collection_facts(root, harvested, outcomes, resolve, unmatched)

    colleges = []
    for e in sorted(entities, key=lambda x: display_name(x["college_name"])):
        cid = e["college_id"]
        h = by_id.get(cid)
        colleges.append({
            "id": cid, "name": display_name(e["college_name"]), "district": e.get("district"),
            "kind": e.get("entity_kind"), "harvested": h is not None, "slug": h["slug"] if h else None,
            "programs": h["programs"] if h else None, "passing": h["passing"] if h else None,
            "gap": h["gap"] if h else None, "causes": h["causes"] if h else None,
            # The cause table and its program lists (review of #3261): the live census where it holds the college.
            "census_causes": dict(sorted((ccount.get(h["name"]) or {}).get("causes", {}).items())) if h else None,
            "census_levers": dict(sorted((ccount.get(h["name"]) or {}).get("levers", {}).items(), key=lambda x: (-x[1], x[0]))) if h else None,
            "census_basis": cbasis.get(h["slug"]) if h else None,
            "programs_file": (PROGRAMS_DIR + "/" + h["slug"] + ".json") if h and h["slug"] in sidecars else None,
            "outcomes_file": (PROGRAMS_DIR + "/" + h["slug"] + ".outcomes.json") if h and h["slug"] in outcomes else None,
            "outline_system": ((outcomes.get(h["slug"]) or {}).get("courses") or {}).get("systems") or None if h else None,
            "objectives_printed": ((outcomes.get(h["slug"]) or {}).get("courses") or {}).get("objectives_printed") if h else None,
            "read_at": h["read_at"] if h else None, "read_kind": h["read_kind"] if h else None,
            "cost_usd": h["cost_usd"] if h else None, "passed_at_read": h["passed_at_read"] if h else None,
            "slo_queue": slo.get(cid), "scout": scouts.get(cid), "spot_check": spot.get(cid),
            "confidence": confidence(spot.get(cid), h is not None),
            **slice2_fields(h),
            # #3310: what the three college cards read (who collected each lane, the program maps, the integration)
            "collection": dict(facts.get(cid) or {"program_reader": None, "slo_read": None, "plo_programs": 0, "ppm_member": None,
                                                  "maps": {"held": 0, "on_records": 0, "files": []}},
                               integration=SIS_CMS_INTEGRATION.get(cid) or {"state": "none_known"}),
        })

    hv = [c for c in colleges if c["harvested"]]
    costed = [c for c in hv if c["cost_usd"] is not None and c["passed_at_read"]]
    statewide = {
        "colleges": len(colleges),
        "continuing_education": sum(1 for c in colleges if c["kind"] == "continuing_education"),
        "districts": len({c["district"] for c in colleges if c["district"]}),
        "harvested": len(hv), "unread": len(colleges) - len(hv),
        "programs": sum(c["programs"] for c in hv), "passing": sum(c["passing"] for c in hv),
        "gap": sum(c["gap"] for c in hv), "with_gap": sum(1 for c in hv if c["gap"]),
        "cost_usd": round(math.fsum(c["cost_usd"] for c in costed), 2),  # math.fsum: the same on 3.11 and 3.12
        "passed_at_read": sum(c["passed_at_read"] for c in costed), "cost_receipts": len(costed),
        **spent_block(root),
        "slo_waiting": None,   # set below from the live counts (S761)
        "scouted": len(scouts),
        "scout_barrier": sum(1 for v in scouts.values() if (v.get("challenge") or "none") != "none" or v.get("recommendation") == "blocked"),
        "spot_checked": len(spot),
        "confidence": {lv: sum(1 for c in colleges if c["confidence"] and c["confidence"]["level"] == lv)
                       for lv in ("strong", "partial", "limited")},
    }
    sys.path.insert(0, os.path.join(root, "kb"))
    import _blocked_catalogs as BC  # noqa: E402  (the one source of the blocked-catalog hunt, S678)
    blocked_hunt = BC.status(root)
    if previous is None:
        previous = _maybe(os.path.join(root, OUT)) or {}
    live = live_block(live_path, previous.get("live"), len(entities), accept_active_shift)
    # One base per card (d-data-collection-two-bases-s648; review of #3261): where the live census holds a college, its
    # Active programs come from the live read and its still-to-pass from the census, so the causes sum to the figure
    # above them; passing is the difference. Elsewhere these stay null and the page shows the capture's own figures.
    lcol = live.get("colleges") or {}
    for c in colleges:
        b = c.get("census_basis") or {}
        act = ((lcol.get(str(c["id"])) or {}).get("programs") or {}).get("active")
        cg = sum((c.get("census_causes") or {}).values()) if c.get("census_causes") is not None else None
        ok = b.get("basis") == "live" and act is not None and cg is not None and cg <= act
        c["census_programs"] = act if ok else None
        c["census_gap"] = cg if ok else None
        c["census_passing"] = act - cg if ok else None
        # Not complete yet, split (S811): beside still to pass (census_gap), the collected with a gap and the set aside
        # the same live census names for the college; null where the census row is not live.
        c["census_collected"] = ((lc_counts.get("collected_with_gaps") or {}).get(c["id"], 0)) if ok else None
        c["census_set_aside"] = ((lc_counts.get("set_aside") or {}).get(c["id"], 0)) if ok else None
    on = [c for c in colleges if c.get("census_programs") is not None]
    census_card = {"basis": "live" if on else None, "at": (on[0]["census_basis"] or {}).get("at") if on else None,
                   "colleges": len(on), "programs": sum(c["census_programs"] for c in on),
                   "passing": sum(c["census_passing"] for c in on), "gap": sum(c["census_gap"] for c in on)}
    # S761 (Sam, 2026-12-01: "Load, don't hold"): an SLO read waits only where a queue row holds the college and
    # nothing is loaded on its Active programs (kb/loaded_outranks_notes.py); a queue row beside loaded courses is an
    # old verdict to review, not a wait. Without a live count the row counts as waiting, as before.
    import loaded_outranks_notes as LO  # noqa: E402
    statewide["slo_waiting"] = sum(
        1 for c in colleges if c["slo_queue"] and LO.nothing_loaded(
            *((((lcol.get(str(c["id"])) or {}).get("outcomes") or {}).get(k)) for k in ("slo_courses_on_active", "objective_courses_on_active"))))
    # #4478 (Sam, 2026-12-09, the catalog card's third question): whether the nightly SLO read can run at a college
    # now, from the scheduler itself (scripts/next_slo_colleges.py queue(), over this build's live counts, so the
    # file never reads its own older copy). runnable: the scheduler names a trigger file for it. commons_data.js
    # outlineState calls a college with nothing loaded stuck when no read can run.
    for c, nxt in zip(colleges, slo_next_of(root, colleges, live)):
        c["slo_next"] = nxt
    # Catalog data collected, every item statewide pooled (Sam, 2026-12-06: "pool every item statewide"): the four
    # fields per college from the live block and the live gap census, weakest first (kb/_catalog_coverage.py).
    import _catalog_coverage as CC  # noqa: E402
    craw = _maybe(census_path if census_path and os.path.isabs(census_path) else os.path.join(root, census_path or CENSUS))
    craw = craw if craw and craw.get("basis") == "live" else None
    import _program_confidence_bar as PCB  # noqa: E402  (the set-aside letters, Sam 2026-12-09)
    aside_keys = {k for k, v in PCB.not_in_catalog_round().items() if v["recommendation"] in PCB.SET_ASIDE_LETTERS}
    catalog_coverage = CC.block(CC.rows_from(colleges, live, craw, resolve, aside_keys),
                                connected=statewide["harvested"], colleges=statewide["colleges"],
                                read_at=live.get("read_at"), census_at=(craw or {}).get("written_at"),
                                catalog_checked=catalog_course_lists(root))
    written_at = iso_now()
    import _cor_still_needed as COR  # noqa: E402  (COR still needed, S755: every college by what its COR needs)
    cor_needed = COR.status(root, colleges, live, outcomes, today=written_at[:10])
    dictionary, apis = parse_dictionary(root)
    tba = dict(TBA if not spot else {k: v for k, v in TBA.items() if k != "confidence"}, **outcome_reasons(outcome_hosts(root)))
    if live.get("state") == "read":
        tba = {k: v for k, v in tba.items() if k not in ("overall", "teachout_approved")}
    return {
        "schema": SCHEMA,
        "written_at": written_at,
        "sources": {"universe": os.path.relpath(cw_path, root), "harvest": COLLEGE_DIR + "/<slug>/", "census": "kb/_harvest_gap_census.py (committed-files functions)",
                    "programs": PROGRAMS_DIR + "/<slug>.json (each cause's programs)", "slo_queue": SLO_QUEUE, "scouts": SCOUTS, "spot_checks": SPOT_CHECKS, "spot_check_comments": SPOT_README},
        "rule": dict(RULE, causes=census_words()["causes"], levers=census_words()["levers"]), "fields": FIELDS,
        "tba": tba,
        "statewide": statewide,
        # A record collected with a named gap, and a discontinued program, leave the census's gap without passing its
        # checks; the dashboard counts them outside the gap with the passing (programs = passing + gap).
        "census_check": {"universe": census["universe"], "passing": census["passing"], "gap": census["gap"],
                         "collected_with_gaps": (census.get("collected_with_gaps") or {}).get("programs", 0),
                         "discontinued": (census.get("discontinued") or {}).get("programs", 0),
                         "set_aside": (census.get("set_aside") or {}).get("programs", 0)},
        "census_live": census_card,
        "catalog_coverage": catalog_coverage,
        "unmatched": unmatched,
        "colleges": colleges,
        "live": live,
        "overall": overall_block(live),
        "dictionary": dictionary,
        "apis": apis,
        "collection": collection,
        "blocked_hunt": blocked_hunt,
        "cor_needed": cor_needed,
        "_sidecars": dict([(k + ".json", v) for k, v in sidecars.items()] + [(k + ".outcomes.json", v) for k, v in outcomes.items()]),
    }


def dumps(d: dict) -> str:
    d = {k: v for k, v in d.items() if k != "_sidecars"}
    return json.dumps(d, indent=1, ensure_ascii=False, sort_keys=False) + "\n"


def stamp_history_outcomes(root):
    here = os.path.dirname(os.path.abspath(__file__))
    spec = importlib.util.spec_from_file_location("build_commons_status", os.path.join(here, "_build_commons_status.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.stamp_outcomes(root)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--root", default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    ap.add_argument("--out", default=None)
    ap.add_argument("--census", default=None, help="the gap census's file (default %s); its live programs_by_college "
                                                     "gives each college's causes and program lists" % CENSUS)
    ap.add_argument("--programs-out", default=None, help="the cause sidecars' folder (see THE CAUSE SIDECARS)")
    ap.add_argument("--live", default=None, help="the live export (kb/_commons_data_live.py's out file); without it "
                                                  "the previous committed live block is kept")
    ap.add_argument("--accept-active-shift", action="store_true",
                    help="take, this once, a read whose only fault is its Active count (never one short of the "
                         "college floor, never an empty one); the block records the override")
    ap.add_argument("--check", action="store_true", help="exit 1 when the committed file differs (written_at aside)")
    ap.add_argument("--quiet", action="store_true")
    ap.add_argument("--evidence", action="store_true",
                    help="only check that every path the data dictionary names as evidence is in the tree; exit 1 when "
                         "one is not. A job that moves files out runs it before it pushes (S874)")
    a = ap.parse_args(argv)
    if a.evidence:
        dictionary, apis = parse_dictionary(a.root)
        gone = [(e["name"], x) for e in dictionary["datasets"] for x in e["evidence_missing"]]
        gone += [("API " + r["api"], x) for r in apis["rows"] for x in r["evidence_missing"]]
        for name, x in gone:
            print("%s: %s names %s, which is not in the tree" % (DICTIONARY_DOC, name, x))
        print("data dictionary evidence: %d missing" % len(gone))
        return 1 if gone else 0
    d = build(a.root, a.live, accept_active_shift=a.accept_active_shift, census_path=a.census)
    out = a.out or os.path.join(a.root, OUT)
    pdir = programs_dir_for(a.root, a.out, a.programs_out)
    side = d["_sidecars"]
    if a.check:
        old = _maybe(out) or {}
        built = json.loads(dumps({k: v for k, v in d.items() if k != "written_at"}))
        pending = pending_fields(old, built)
        same = {k: v for k, v in old.items() if k != "written_at"} == without_fields(built, pending)
        have = sorted(f for f in os.listdir(pdir) if f.endswith(".json")) if os.path.isdir(pdir) else []
        stale = [f for f in have if f not in side] + [n for n, v in side.items()
                 if not os.path.exists(os.path.join(pdir, n))
                 or open(os.path.join(pdir, n), encoding="utf-8").read() != dumps_programs(v)]
        if pending:
            print("commons_data.json: new college fields main's rebuild adds after the merge: " + ", ".join(pending))
        print("commons_data.json " + ("current" if same else "STALE: rerun kb/_build_commons_data_status.py")
              + "; college sidecars " + ("current" if not stale else "STALE (%d): %s" % (len(stale), ", ".join(sorted(stale)[:5]))))
        return 0 if same and not stale else 1
    os.makedirs(pdir, exist_ok=True)
    for f in os.listdir(pdir):
        if f.endswith(".json") and f not in side:
            os.remove(os.path.join(pdir, f))
    for name, v in side.items():
        with open(os.path.join(pdir, name), "w", encoding="utf-8") as f:
            f.write(dumps_programs(v))
    with open(out, "w", encoding="utf-8") as f:
        f.write(dumps(d))
    if not a.out:
        # The committed file's live read reaches the history's course SLO and objective series every time, the last
        # read of the UTC day winning (Sam, 2026-11-30); a build to another path is a look and stamps nothing.
        stamp_history_outcomes(a.root)
    if not a.quiet:
        s = d["statewide"]
        print("%d colleges, %d harvested; %d of %d programs passing; %d unmatched names; live %s (%s); "
              "%d datasets, %d of %d APIs connected -> %s"
              % (s["colleges"], s["harvested"], s["passing"], s["programs"], len(d["unmatched"]), d["live"]["state"],
                 d["live"]["read_at"] or "no read", len(d["dictionary"]["datasets"]), d["apis"]["connected"],
                 d["apis"]["total"], os.path.relpath(out, a.root)))
    la = d["live"].get("last_attempt")
    if la and not la["ok"]:
        print("::warning::the Commons live counts were not taken (%s); the previous block stands" % la["error_class"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
