"""
fetch_dashboard_feed.py — the MAP dashboard feed, every field, every college
============================================================================
Dash source fix 1 of 2 (COBIx relayed, Sam approved, 2026-12-06). Our copy of
the CCCCO MAP CPL Dashboard feed, live_metrics.json from the Cloudflare Worker,
keeps statewide totals and rounded strings ("152k") and drops the population
units: military, workforce and apprentice units per college. This script keeps
them. It changes no funding figure and no dashboard card; it adds data beside
what exists.

One GET of the public potential-savings API (no auth; the same host
fetch_veteran_jst.py reads). It writes dashboard_feed_snapshot.json:

  scraped_at     when the GET answered (UTC)
  feed_date      that moment's date in America/Los_Angeles
  count_row      the feed's "Count" row (Sorder -1), as received
  all_colleges   the "ALL COLLEGES" row (Sorder 1), as received
  colleges       every college row (Sorder 2) with all 29 fields as received:
                 nothing rounded, nothing added, nothing dropped
  catalog_year_cut  the same feed cut by catalog year (IDs 10 to 13), the
                 statewide rows plus Pierce (CollegeID 72) and Chaffey (9) only

The feed's Workforce population is NonMilitary (NonMilitaryCredits,
TranscribedNonMilitaryUnits). The populations overlap, so Military plus
Workforce does not equal Units.

It also upserts one row per college, plus college_id 0 for ALL COLLEGES, into
the Supabase table map_dashboard_feed_daily (kb/supabase_map_dashboard_feed_daily.sql)
on (feed_date, college_id), with SUPABASE_SERVICE_KEY. No key: skipped. No
table yet (404, 42P01, PGRST205): logged and skipped.

Fails SOFT, like fetch_veteran_jst.py: on any error it keeps the prior
dashboard_feed_snapshot.json and exits 0. The file is written whole to a temp
path and moved into place, so a failure never leaves half a file.

Usage:
    python3 fetch_dashboard_feed.py                    # writes dashboard_feed_snapshot.json
    python3 fetch_dashboard_feed.py --output x.json
    python3 fetch_dashboard_feed.py --no-upsert        # the file only

Requirements: Python 3.9+ (stdlib only).
"""

import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

try:
    from zoneinfo import ZoneInfo
    _PT = ZoneInfo("America/Los_Angeles")
except Exception:  # pragma: no cover - zoneinfo ships with 3.9+
    _PT = timezone(timedelta(hours=-8))

# DASHBOARD_FEED_API_URL is a test hook (tests/dashboard_feed_test.py points it at a file:// reply).
API_URL = os.environ.get("DASHBOARD_FEED_API_URL",
                         "https://cpldashboardcccco.azurewebsites.net/api/potential-savings?cpltype=0&indExcludeSA=0")
SOURCE_URL = "https://cpldashboardcccco.azurewebsites.net/insights/dashboard"
OUTPUT = "dashboard_feed_snapshot.json"

# Catalog-year IDs from /api/catalog-year (probed 2026-12-06). The API takes the
# ID; a text year returns an error.
CATALOG_YEARS = {10: "2023-2024", 11: "2024-2025", 12: "2025-2026", 13: "2026-2027"}
CUT_COLLEGE_IDS = (72, 9)  # Los Angeles Pierce College, Chaffey College
CUT_PAUSE_SECONDS = 3

SUPABASE_URL = os.environ.get("SUPABASE_URL", "https://hvuwhnbuahrtptokpqfh.supabase.co").rstrip("/")
TABLE = "map_dashboard_feed_daily"

# Every numeric feed field and its column in map_dashboard_feed_daily. College
# and CollegeID have their own columns; Slug is text and stays in the file only.
# tests/dashboard_feed_test.py holds this map and the SQL file to one list.
NUMERIC_COLUMNS = {
    "Sorder": "sorder",
    "Savings": "savings",
    "YearImpact": "year_impact",
    "Units": "units",
    "Students": "students",
    "Combined": "combined",
    "AverageUnits": "average_units",
    "MilitaryCredits": "military_credits",
    "NonMilitaryCredits": "non_military_credits",
    "ApprenticeshipCredits": "apprenticeship_credits",
    "TranscribedUnits": "transcribed_units",
    "TranscribedMilitaryUnits": "transcribed_military_units",
    "TranscribedNonMilitaryUnits": "transcribed_non_military_units",
    "TranscribedApprenticeshipUnits": "transcribed_apprenticeship_units",
    "MilitaryStudents": "military_students",
    "NonMilitaryStudents": "non_military_students",
    "AprenticeStudents": "apprentice_students",  # the feed spells it with one p
    "AreaCredits": "area_credits",
    "CourseCredits": "course_credits",
    "ElectiveCredits": "elective_credits",
    "TranscribedAverage": "transcribed_average",
    "EnrolledMilitaryStudents": "enrolled_military_students",
    "VeteransWithJSTs": "veterans_with_jsts",
    "StarCollegeCount": "star_college_count",
    "EnrolledToJSTRatio": "enrolled_to_jst_ratio",
    "MoreJSTsThanEnrolled": "more_jsts_than_enrolled",
}

# kpi_history.json's new keys (NEW keys only; never a repurposed one) and the
# ALL COLLEGES field each reads. excel_to_dashboard.py imports this map.
KPI_UNIT_KEYS = {
    "units_military": "MilitaryCredits",
    "units_workforce": "NonMilitaryCredits",
    "units_apprentice": "ApprenticeshipCredits",
    "transcribed_units_military": "TranscribedMilitaryUnits",
    "transcribed_units_workforce": "TranscribedNonMilitaryUnits",
    "transcribed_units_apprentice": "TranscribedApprenticeshipUnits",
}


def _find(rows, sorder, college):
    return next((r for r in rows if isinstance(r, dict) and r.get("Sorder") == sorder
                 and r.get("College") == college), None)


def build_snapshot(rows, now_utc):
    """Pure transform: the parsed feed → the snapshot payload. Testable offline.

    Raises ValueError on a reply that is not the feed's shape, so the caller
    keeps the prior file.
    """
    if not isinstance(rows, list) or not rows:
        raise ValueError(f"expected a non-empty list of feed rows, got {type(rows).__name__}")
    if not all(isinstance(r, dict) for r in rows):
        raise ValueError("a feed row is not an object")
    allc = _find(rows, 1, "ALL COLLEGES")
    if allc is None:
        raise ValueError("no ALL COLLEGES row (Sorder 1)")
    colleges = [r for r in rows if r.get("Sorder") == 2]
    if not colleges:
        raise ValueError("no college rows (Sorder 2)")
    ids = [r.get("CollegeID") for r in colleges]
    if any(not isinstance(i, int) or i <= 0 for i in ids) or len(set(ids)) != len(ids):
        raise ValueError("college rows need a unique positive CollegeID")
    return {
        "scraped_at": now_utc.astimezone(timezone.utc).isoformat(),
        "feed_date": now_utc.astimezone(_PT).strftime("%Y-%m-%d"),
        "source_url": SOURCE_URL,
        "api_url": API_URL,
        "row_count": len(rows),
        "college_count": len(colleges),
        "count_row": _find(rows, -1, "Count"),
        "all_colleges": allc,
        "colleges": colleges,
    }


def build_catalog_year_cut(rows):
    """One catalog year's reply → its statewide rows plus Pierce and Chaffey."""
    if not isinstance(rows, list) or not all(isinstance(r, dict) for r in rows):
        raise ValueError("not a list of feed rows")
    allc = _find(rows, 1, "ALL COLLEGES")
    if allc is None:
        raise ValueError("no ALL COLLEGES row")
    return {
        "all_colleges": allc,
        "colleges": [r for r in rows if r.get("Sorder") == 2 and r.get("CollegeID") in CUT_COLLEGE_IDS],
    }


def kpi_unit_values(snapshot):
    """The six kpi_history keys from a snapshot's ALL COLLEGES row, to one decimal."""
    allc = (snapshot or {}).get("all_colleges") or {}
    out = {}
    for key, field in KPI_UNIT_KEYS.items():
        v = allc.get(field)
        if isinstance(v, (int, float)) and not isinstance(v, bool):
            out[key] = round(float(v), 1)
    return out


def supabase_rows(snapshot):
    """ALL COLLEGES (college_id 0) and every college row, as table rows."""
    out = []
    for r in [snapshot["all_colleges"]] + list(snapshot["colleges"]):
        row = {
            "feed_date": snapshot["feed_date"],
            "scraped_at": snapshot["scraped_at"],
            "college_id": 0 if r.get("Sorder") == 1 else r.get("CollegeID"),
            "college": r.get("College"),
        }
        for field, col in NUMERIC_COLUMNS.items():
            row[col] = r.get(field)
        out.append(row)
    return out


def _get_json(url, timeout=60):
    req = urllib.request.Request(url, headers={"Accept": "application/json, text/plain, */*"}, method="GET")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read())


def fetch_catalog_year_cut(get=_get_json, pause=time.sleep):
    """Four GETs, three seconds apart; each fails soft on its own."""
    cut = {}
    for i, (cid, label) in enumerate(sorted(CATALOG_YEARS.items())):
        if i:
            pause(CUT_PAUSE_SECONDS)
        try:
            part = build_catalog_year_cut(get(f"{API_URL}&catalogyear={cid}"))
        except (urllib.error.HTTPError, urllib.error.URLError, ValueError, OSError) as e:
            print(f"  catalog year {cid} ({label}): skipped ({e})")
            continue
        part["catalog_year"] = label
        cut[str(cid)] = part
    return cut


def upsert(snapshot, key, opener=urllib.request.urlopen):
    """Upsert the day's rows. Returns 'written', 'no-key', 'no-table' or 'failed'; never raises."""
    if not key:
        print(f"  {TABLE}: SUPABASE_SERVICE_KEY unset, upsert skipped")
        return "no-key"
    rows = supabase_rows(snapshot)
    req = urllib.request.Request(
        f"{SUPABASE_URL}/rest/v1/{TABLE}?on_conflict=feed_date,college_id",
        data=json.dumps(rows).encode("utf-8"),
        headers={"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json",
                 "Prefer": "resolution=merge-duplicates,return=minimal"},
        method="POST",
    )
    try:
        with opener(req, timeout=60) as resp:
            resp.read()
    except urllib.error.HTTPError as e:
        try:
            body = e.read().decode("utf-8", "replace")
        except Exception:
            body = ""
        if e.code == 404 or "42P01" in body or "PGRST205" in body:
            print(f"  {TABLE}: table not there yet (HTTP {e.code}); upsert skipped. "
                  "Apply kb/supabase_map_dashboard_feed_daily.sql to start the daily rows.")
            return "no-table"
        print(f"::warning title=Dashboard feed upsert failed::{TABLE} HTTP {e.code}: {body[:200]}")
        return "failed"
    except (urllib.error.URLError, OSError, ValueError) as e:
        print(f"::warning title=Dashboard feed upsert failed::{TABLE}: {e}")
        return "failed"
    print(f"  {TABLE}: upserted {len(rows)} rows for {snapshot['feed_date']}")
    return "written"


def write_atomic(payload, path):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)
        f.write("\n")
    os.replace(tmp, path)


def run(output_path=OUTPUT, get=_get_json, now=None, pause=time.sleep, key=None, do_upsert=True,
        opener=urllib.request.urlopen):
    """The whole step. Returns the snapshot written, or None when the prior file was kept."""
    print(f"Fetching the MAP dashboard feed from {API_URL}")
    try:
        rows = get(API_URL)
        snap = build_snapshot(rows, now or datetime.now(timezone.utc))
    except (urllib.error.HTTPError, urllib.error.URLError, ValueError, OSError) as e:
        print(f"  ERROR: {e}; keeping prior {output_path} (soft-fail)")
        return None
    snap["catalog_year_cut"] = fetch_catalog_year_cut(get, pause)
    try:
        write_atomic(snap, output_path)
    except OSError as e:
        print(f"  ERROR writing {output_path}: {e}; prior file kept")
        return None
    a = snap["all_colleges"]
    cs = snap["colleges"]
    above = [sum(1 for r in cs if (r.get(f) or 0) > 0)
             for f in ("MilitaryCredits", "NonMilitaryCredits", "ApprenticeshipCredits")]
    print(f"  feed_date {snap['feed_date']}: {len(cs)} colleges; statewide units Military "
          f"{a.get('MilitaryCredits')} / Workforce {a.get('NonMilitaryCredits')} / Apprentice "
          f"{a.get('ApprenticeshipCredits')}; colleges above 0: {above[0]} / {above[1]} / {above[2]}; "
          f"catalog years cut: {sorted(snap['catalog_year_cut'])}")
    print(f"  Saved to: {output_path}")
    if do_upsert:
        upsert(snap, os.environ.get("SUPABASE_SERVICE_KEY", "") if key is None else key, opener)
    return snap


if __name__ == "__main__":
    out = OUTPUT
    if "--output" in sys.argv:
        i = sys.argv.index("--output")
        if i + 1 < len(sys.argv):
            out = sys.argv[i + 1]
    try:
        run(out, do_upsert="--no-upsert" not in sys.argv)
    except Exception as e:  # soft-fail by design: never break the daily publish over this feed
        print(f"  ERROR: {e}; prior {out} kept (soft-fail)")
    print("Done.")
