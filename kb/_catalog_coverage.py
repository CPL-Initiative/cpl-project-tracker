#!/usr/bin/env python3
"""_catalog_coverage.py — how much of the needed catalog data is collected, every item statewide pooled.

Sam, 2026-12-06, 9:13 AM PT, relayed by COBIx: "pool every item statewide." The Commons card Colleges and catalogs
leads with the catalog data items collected of those needed, four fields pooled, then each college, weakest first.
kb/_build_commons_data_status.py calls block() and files the result as `catalog_coverage` in
kb/status/commons_data.json, so the daily rebuild and the Refresh button keep the card current. This file reads and
writes nothing itself; tests/catalog_coverage_test.py runs it over a committed fixture with no network.

COUNT LABELS (the owner's ask and ruling, 2026-12-15, 4:03 PM PT; cobix/handoff-20261215-commons-cards, FOR_SKY.md
section (f)). kb/reference/count_labels.json holds the one vocabulary (LABELS here): Active in COCI, Offered, Not in
catalog, Catalog only, Catalog not checked. A progress denominator is Offered: Active in COCI less the programs
flagged Not in catalog (the set aside, below), which are counted beside the bar and never inside it. Each field
carries its denominator_bucket; the two program fields carry flagged.not_in_catalog and
flagged.duplicate_in_coci; the two course fields read
catalog_unchecked, because catalog course lists are filed for few colleges (statewide.courses_catalog_checked), so
their base stays the courses on programs active in COCI. tests/count_labels.test.js and tests/catalog_coverage_test.py
(9) recount it: needed + flagged not in catalog + flagged duplicate in COCI = Active in COCI.

THE FOUR FIELDS, per college (needed / collected):
  programs     Offered programs / programs complete, or collected with a gap noted. Complete and gap noted come from
               the live gap census (kb/status/harvest_gap_census.json): a program in the census's gap is not
               collected, a discontinued program is set aside (below), and every other Active program is collected; the gap
               noted count is the census's collected_with_gaps members at the college. Statewide this equals the
               Programs card's figure (kb/status/program-requirements.json's complete plus gaps_noted). A program
               set aside (below) is neither needed nor collected.
  plos         Active programs less those set aside / Active programs whose record holds program outcomes (live
               records.active_with_plos), capped at the needed count.
  slos         courses on Active programs / those with course SLOs (live outcomes.slo_courses_on_active).
  objectives   courses on Active programs / those with course objectives (live outcomes.objective_courses_on_active).

SET ASIDE, COLLEGE TO CONFIRM (Sam, 2026-12-09, 5:31 PM PT, r-set-aside-not-in-catalog-ad-sam-2026-12-09, amending
r-not-in-catalog-abc-sam-2026-11-28; #4478). The surest COCI-only programs, the not-in-catalog rounds' letters A
(likely discontinued) and D (a whole catalog listing read prints nothing for it), leave the programs and program
outcomes needed counts at their own college. The gap census lists them (its set_aside block); a census written
before that block reads them from its gap with the rounds' letters (aside_keys). Each college carries its own, so the
college rows sum to the headline with no statewide-only line. This replaces the typed COCI_ONLY = 713 estimate.
Letters B and C stay needed until the title-suffix fix re-runs. A program flagged discontinued (the census's discontinued
block, kb/status/program_discontinued.json: the college's newest catalog no longer prints it) is set aside the same way: it is
out of the queue (the ruling of 2026-11-17 on #3480), so nothing is left to collect for it (S881).
"""
import json
import os

LABELS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "reference", "count_labels.json"),
                        encoding="utf-8"))
L = LABELS["labels"]
PROGRESS_BUCKET = LABELS["progress_denominator"]
# Letter E of the rounds: a second COCI listing, flagged apart. The one constant, never a copy.
from _program_confidence_bar import DUPLICATE_LETTERS  # noqa: E402
BUCKET = {"programs": PROGRESS_BUCKET, "plos": PROGRESS_BUCKET, "slos": "catalog_unchecked", "objectives": "catalog_unchecked"}
FIELDS = ("programs", "plos", "slos", "objectives")
WORDS = {"programs": "programs (complete, or with a gap noted)", "plos": "program outcomes",
         "slos": "course SLOs", "objectives": "course objectives"}
SPLIT = {"catalog": ("programs", "plos"), "outlines": ("slos", "objectives")}
SPLIT_WORDS = {"catalog": "Catalog items (programs and program outcomes)",
               "outlines": "Course outline items (course SLOs and objectives)"}


def _n(v) -> int:
    return v if isinstance(v, int) and not isinstance(v, bool) and v > 0 else 0


# Sam's Dec 13, 2026 re-plan (docs/rulings_sources/2026-12-13-collect-replan.md): "Re-base the Collect headline target
# to 88.9% collected with gaps noted and the tail set aside". No figure is typed in: the tail is each college's programs
# the gap census still lists, and the share is computed from the counts. False puts the Dec 9 target back.
# OFF (S819; the owner, 2026-12-15, 4:03 PM PT: progress uses Offered). The tail is offered programs still to collect,
# so it stays in the denominator; the programs needed count is Active in COCI less those flagged Not in catalog.
TAIL_SET_ASIDE = False
TAIL_RULING = "r-collect-tail-set-aside-sam-2026-12-13"


def rows_from(colleges: list, live: dict, census: dict | None, resolve, aside_keys=None) -> list:
    """One input row per college: {id, name, active, gap, gaps_noted, discontinued, set_aside, with_plos, courses,
    slos, objectives}. colleges: commons_data's college rows (id, name, slug); live: its live block; census: the gap
    census's file when its basis is live, else None (then complete and gap noted are not known and programs read
    null); resolve: a census college name to its crosswalk id; aside_keys: the (slug, control number) pairs set aside,
    read from the census's gap only when the census has no set_aside block of its own."""
    lcol = (live or {}).get("colleges") or {}
    slug = {c["id"]: c.get("slug") for c in colleges}
    gap, noted, disc, aside, dup = {}, {}, {}, {}, {}
    if census:
        held = census.get("set_aside") is not None
        for name, m in (census.get("programs_by_college") or {}).items():
            cid = resolve(name)
            if cid is not None:
                out_n = 0 if held else sum(1 for cn in (m or {}) if (slug.get(cid), str(cn).strip()) in (aside_keys or ()))
                gap[cid] = gap.get(cid, 0) + len(m or {}) - out_n
                aside[cid] = aside.get(cid, 0) + out_n
        for key, into in (("collected_with_gaps", noted), ("discontinued", disc), ("set_aside", aside)):
            for e in (census.get(key) or {}).get("members") or []:
                cid = resolve(e.get("college"))
                if cid is not None:
                    into[cid] = into.get(cid, 0) + 1
                    # Of the set aside, a second COCI listing of a loaded program (letter E): Duplicate in COCI.
                    if key == "set_aside" and e.get("not_in_catalog") in DUPLICATE_LETTERS:
                        dup[cid] = dup.get(cid, 0) + 1
    out = []
    for c in colleges:
        L = lcol.get(str(c["id"])) or {}
        P, R, PC, O = (L.get(k) or {} for k in ("programs", "records", "program_courses", "outcomes"))
        out.append({"id": c["id"], "name": c["name"], "active": _n(P.get("active")),
                    "gap": gap.get(c["id"], 0) if census else None, "gaps_noted": noted.get(c["id"], 0) if census else None,
                    "discontinued": disc.get(c["id"], 0) if census else None,
                    "set_aside": aside.get(c["id"], 0) if census else None,
                    "duplicates": dup.get(c["id"], 0) if census else None,
                    "with_plos": _n(R.get("active_with_plos")), "courses": _n(PC.get("active_courses")),
                    "slos": _n(O.get("slo_courses_on_active")), "objectives": _n(O.get("objective_courses_on_active"))})
    return out


def college(r: dict) -> dict:
    """One college's four fields and its pooled share; the programs field is null when the census is not read."""
    prog, aside = None, min((r.get("set_aside") or 0) + (r.get("discontinued") or 0), r["active"])
    need = r["active"] - aside
    dup = min(r.get("duplicates") or 0, aside)
    if r.get("gap") is not None:
        collected = max(0, need - r["gap"])
        noted = min(r.get("gaps_noted") or 0, collected)
        # Sam, 2026-12-13 (TAIL_RULING): the programs target is what is collected, complete or with a gap noted; the
        # tail (the census's gap: no course list in the state's file, no page found) is set aside from the target and
        # counted beside it. Program outcomes keep their target.
        tail = max(0, need - collected) if TAIL_SET_ASIDE else 0
        prog = {"needed": need - tail, "collected": collected, "complete": collected - noted, "gaps_noted": noted,
                "set_aside": aside, "tail": tail}
    f = {"programs": prog or {"needed": need, "collected": 0, "complete": None, "gaps_noted": None, "set_aside": aside,
                              "tail": None},
         "plos": {"needed": need, "collected": min(r["with_plos"], need)},
         "slos": {"needed": r["courses"], "collected": min(r["slos"], r["courses"])},
         "objectives": {"needed": r["courses"], "collected": min(r["objectives"], r["courses"])}}
    for k in FIELDS:
        f[k]["denominator_bucket"] = BUCKET[k]
    for k in ("programs", "plos"):
        f[k]["flagged"] = {"not_in_catalog": aside - dup, "duplicate_in_coci": dup}
    needed = sum(f[k]["needed"] for k in FIELDS)
    got = sum(f[k]["collected"] for k in FIELDS)
    return {"id": r["id"], "name": r["name"], "needed": needed, "collected": got,
            "share": round(got / needed, 4) if needed else None, "fields": f}


def weakest_first(rows: list) -> list:
    """Lowest share first; a college with nothing needed last; ties by name."""
    return sorted(rows, key=lambda c: (c["share"] is None, c["share"] if c["share"] is not None else 0, c["name"]))


def block(rows: list, connected: int | None = None, colleges: int | None = None,
          read_at: str | None = None, census_at: str | None = None, catalog_checked: int | None = None) -> dict:
    """The catalog_coverage block from the input rows (rows_from, or a fixture of them)."""
    cs = weakest_first([college(r) for r in rows])
    known = bool(rows) and all(r.get("gap") is not None for r in rows)
    sw = {}
    for k in FIELDS:
        sw[k] = {"needed": sum(c["fields"][k]["needed"] for c in cs), "collected": sum(c["fields"][k]["collected"] for c in cs)}
    sw["programs"]["complete"] = sum(c["fields"]["programs"]["complete"] or 0 for c in cs) if known else None
    sw["programs"]["gaps_noted"] = sum(c["fields"]["programs"]["gaps_noted"] or 0 for c in cs) if known else None
    aside = sum(c["fields"]["programs"]["set_aside"] for c in cs) if known else None
    sw["programs"]["set_aside"] = aside
    dups = sum(c["fields"]["programs"]["flagged"]["duplicate_in_coci"] for c in cs) if known else None
    tail = sum(c["fields"]["programs"]["tail"] or 0 for c in cs) if known else None
    sw["programs"]["tail"] = tail
    for k in FIELDS:
        sw[k]["denominator_bucket"] = BUCKET[k]
    for k in ("programs", "plos"):
        sw[k]["flagged"] = ({"not_in_catalog": aside - dups, "duplicate_in_coci": dups} if known
                            else {"not_in_catalog": None, "duplicate_in_coci": None})
    # The course fields' base is not yet Offered: a catalog course list is filed for catalog_checked colleges only.
    checked = {"colleges": catalog_checked, "of": colleges} if catalog_checked is not None else None
    for k in ("slos", "objectives"):
        sw[k]["catalog_checked"] = checked
    needed = sum(sw[k]["needed"] for k in FIELDS) if known else None
    collected = sum(sw[k]["collected"] for k in FIELDS) if known else None
    # Sam, 2026-12-09 (r-split-catalog-headline-sam-2026-12-09): the pooled headline splits into the catalog items
    # (programs and program outcomes) and the course outline items (course SLOs and objectives).
    split = {part: {"needed": sum(sw[k]["needed"] for k in ks) if known else None,
                    "collected": sum(sw[k]["collected"] for k in ks) if known else None}
             for part, ks in SPLIT.items()}
    return {
        "rule": "Four fields pooled, every item statewide (ruling, 2026-12-06): programs complete or with a gap noted, of "
                "the offered programs, which are the programs active in COCI less those flagged not in catalog (set "
                "aside, college to confirm; ruling, 2026-12-09: letters A and D of the not-in-catalog rounds) and those "
                "flagged duplicate in COCI (a second listing of a loaded program; ruling, 2026-12-16). Progress "
                "counts against offered programs (ruling, 2026-12-15), so the programs still to collect stay in the "
                "count; program outcomes, of the offered programs; course SLOs and course objectives, each of the "
                "courses on programs active in COCI (catalog not checked at most colleges). Each college's row is its "
                "own four fields and the rows sum to the headline. The headline splits into catalog items and course "
                "outline items (ruling, 2026-12-09). kb/_catalog_coverage.py.",
        "count_labels": {"labels": L, "progress_denominator": PROGRESS_BUCKET},
        "basis": "live" if known else None, "read_at": read_at, "census_at": census_at,
        "words": WORDS, "split_words": SPLIT_WORDS,
        "statewide": {"needed": needed, "collected": collected,
                      "share": round(collected / needed, 4) if known and needed else None,
                      "set_aside": aside, "tail": tail, "tail_ruling": TAIL_RULING if TAIL_SET_ASIDE else None,
                      "coci_active": sum(r["active"] for r in rows) if known else None,
                      "not_in_catalog": aside - dups if known else None, "duplicate_in_coci": dups,
                      "courses_catalog_checked": checked,
                      "split": split, "fields": sw, "connected": connected, "colleges": colleges},
        "colleges": cs,
    }
