#!/usr/bin/env python3
"""_catalog_coverage.py — how much of the needed catalog data is collected, every item statewide pooled.

Sam, 2026-12-06, 9:13 AM PT, relayed by COBIx: "pool every item statewide." The Commons card Colleges and catalogs
leads with the catalog data items collected of those needed, four fields pooled, then each college, weakest first.
kb/_build_commons_data_status.py calls block() and files the result as `catalog_coverage` in
kb/status/commons_data.json, so the daily rebuild and the Refresh button keep the card current. This file reads and
writes nothing itself; tests/catalog_coverage_test.py runs it over a committed fixture with no network.

THE FOUR FIELDS, per college (needed / collected):
  programs     Active programs / programs complete, or collected with a gap noted. Complete and gap noted come from
               the live gap census (kb/status/harvest_gap_census.json): a program in the census's gap is not
               collected, a discontinued program is neither, and every other Active program is collected; the gap
               noted count is the census's collected_with_gaps members at the college. Statewide this equals the
               Programs card's figure (kb/status/program-requirements.json's complete plus gaps_noted).
  plos         Active programs / Active programs whose record holds program outcomes (live records.active_with_plos).
  slos         courses on Active programs / those with course SLOs (live outcomes.slo_courses_on_active).
  objectives   courses on Active programs / those with course objectives (live outcomes.objective_courses_on_active).

THE ONE STATEWIDE SUBTRACTION. The programs found only on the CO curriculum inventory (COCI), not in a current
catalog, leave the statewide programs needed count, as on the Programs card. Their number is the one constant
COCI_ONLY in commons_program_records.js, read from that file here and never restated. No college carries them, so
the college rows sum to the headline plus that one statewide line.
"""
import os
import re

PROGRAM_RECORDS_JS = "commons_program_records.js"
FIELDS = ("programs", "plos", "slos", "objectives")
WORDS = {"programs": "programs (complete, or with a gap noted)", "plos": "program outcomes",
         "slos": "course SLOs", "objectives": "course objectives"}


def coci_only(root: str) -> int | None:
    """The COCI-only Active programs, from commons_program_records.js's one constant; None when it is not found."""
    try:
        with open(os.path.join(root, PROGRAM_RECORDS_JS), encoding="utf-8") as f:
            m = re.search(r"\bvar\s+COCI_ONLY\s*=\s*(\d+)\s*;", f.read())
    except OSError:
        return None
    return int(m.group(1)) if m else None


def _n(v) -> int:
    return v if isinstance(v, int) and not isinstance(v, bool) and v > 0 else 0


def rows_from(colleges: list, live: dict, census: dict | None, resolve) -> list:
    """One input row per college: {id, name, active, gap, gaps_noted, discontinued, with_plos, courses, slos,
    objectives}. colleges: commons_data's college rows (id, name); live: its live block; census: the gap census's
    file when its basis is live, else None (then complete and gap noted are not known and programs read null);
    resolve: a census college name to its crosswalk id."""
    lcol = (live or {}).get("colleges") or {}
    gap, noted, disc = {}, {}, {}
    if census:
        for name, m in (census.get("programs_by_college") or {}).items():
            cid = resolve(name)
            if cid is not None:
                gap[cid] = gap.get(cid, 0) + len(m or {})
        for key, into in (("collected_with_gaps", noted), ("discontinued", disc)):
            for e in (census.get(key) or {}).get("members") or []:
                cid = resolve(e.get("college"))
                if cid is not None:
                    into[cid] = into.get(cid, 0) + 1
    out = []
    for c in colleges:
        L = lcol.get(str(c["id"])) or {}
        P, R, PC, O = (L.get(k) or {} for k in ("programs", "records", "program_courses", "outcomes"))
        out.append({"id": c["id"], "name": c["name"], "active": _n(P.get("active")),
                    "gap": gap.get(c["id"], 0) if census else None, "gaps_noted": noted.get(c["id"], 0) if census else None,
                    "discontinued": disc.get(c["id"], 0) if census else None,
                    "with_plos": _n(R.get("active_with_plos")), "courses": _n(PC.get("active_courses")),
                    "slos": _n(O.get("slo_courses_on_active")), "objectives": _n(O.get("objective_courses_on_active"))})
    return out


def college(r: dict) -> dict:
    """One college's four fields and its pooled share; the programs field is null when the census is not read."""
    prog = None
    if r.get("gap") is not None:
        collected = max(0, r["active"] - r["gap"] - (r.get("discontinued") or 0))
        noted = min(r.get("gaps_noted") or 0, collected)
        prog = {"needed": r["active"], "collected": collected, "complete": collected - noted, "gaps_noted": noted}
    f = {"programs": prog or {"needed": r["active"], "collected": 0, "complete": None, "gaps_noted": None},
         "plos": {"needed": r["active"], "collected": min(r["with_plos"], r["active"])},
         "slos": {"needed": r["courses"], "collected": min(r["slos"], r["courses"])},
         "objectives": {"needed": r["courses"], "collected": min(r["objectives"], r["courses"])}}
    needed = sum(f[k]["needed"] for k in FIELDS)
    got = sum(f[k]["collected"] for k in FIELDS)
    return {"id": r["id"], "name": r["name"], "needed": needed, "collected": got,
            "share": round(got / needed, 4) if needed else None, "fields": f}


def weakest_first(rows: list) -> list:
    """Lowest share first; a college with nothing needed last; ties by name."""
    return sorted(rows, key=lambda c: (c["share"] is None, c["share"] if c["share"] is not None else 0, c["name"]))


def block(rows: list, coci: int | None, connected: int | None = None, colleges: int | None = None,
          read_at: str | None = None, census_at: str | None = None) -> dict:
    """The catalog_coverage block from the input rows (rows_from, or a fixture of them)."""
    cs = weakest_first([college(r) for r in rows])
    known = all(r.get("gap") is not None for r in rows) and coci is not None and rows
    sw = {}
    for k in FIELDS:
        sw[k] = {"needed": sum(c["fields"][k]["needed"] for c in cs), "collected": sum(c["fields"][k]["collected"] for c in cs)}
    sw["programs"]["complete"] = sum(c["fields"]["programs"]["complete"] or 0 for c in cs) if known else None
    sw["programs"]["gaps_noted"] = sum(c["fields"]["programs"]["gaps_noted"] or 0 for c in cs) if known else None
    if known:
        sw["programs"]["needed"] -= coci
    needed = sum(sw[k]["needed"] for k in FIELDS) if known else None
    collected = sum(sw[k]["collected"] for k in FIELDS) if known else None
    return {
        "rule": "Four fields pooled, every item statewide (Sam, 2026-12-06): programs complete or with a gap noted, of "
                "Active programs less the COCI-only ones (a statewide-only subtraction); program outcomes, of Active "
                "programs; course SLOs and course objectives, each of the courses on Active programs. Each college's "
                "row is its own four fields; the rows plus the COCI-only line sum to the headline. kb/_catalog_coverage.py.",
        "basis": "live" if known else None, "read_at": read_at, "census_at": census_at,
        "words": WORDS,
        "statewide": {"needed": needed, "collected": collected,
                      "share": round(collected / needed, 4) if known and needed else None,
                      "coci_only": coci, "fields": sw, "connected": connected, "colleges": colleges},
        "colleges": cs,
    }
