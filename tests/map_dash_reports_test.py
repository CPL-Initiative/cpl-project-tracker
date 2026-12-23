#!/usr/bin/env python3
"""Guard dash source fix 2: the two stored reports, the student rule, default credit and the chip's hold.

    python3 tests/map_dash_reports_test.py

Sam's rulings, 2026-12-06, 8:06 to 8:09 AM PT (relayed by COBIx): every JST student counts at
every college, set up or not, units or not; default-credit units only where a college has a
setup, never invented; funding figures do not change.

THE FIXTURES ARE SYNTHETIC, and say so. No response of View_CreditDistributionByCollege_APIDataset
or View_StudentAggregatedValues_APIDataset is committed (the raw pull carries student grain and the
repo is public). The Credit Distribution fixture is built from the REAL feed reply committed by fix 1
(tests/fixtures/dashboard_feed_potential_savings_20261206.json): each college's applied credits are
its feed Units and its transcribed credits its feed TranscribedUnits, the equality COBIx measured on
2026-12-06 (295,093.2 and 88,941.65; 115 of 115 matched colleges). So the statewide check here
proves the parse, the sum and the comparison, not MAP's numbers; the live check is the first nightly
load's log. The Student Aggregated Values and Details rows are a handful of invented students at five
real college ids, shaped like the cases the spec names (Grossmont, El Camino, Los Angeles City).
"""

from __future__ import annotations

import importlib.util
import io
import json
import os
import re
import sys
import urllib.error
from contextlib import redirect_stdout

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _sync_map_custom_reports as sync  # noqa: E402
import _sync_map_dash_reports as dash  # noqa: E402

failures: list[str] = []


def check(cond, msg):
    if not cond:
        failures.append(msg)


FEED = json.load(open(os.path.join(ROOT, "tests/fixtures/dashboard_feed_potential_savings_20261206.json")))
FEED_COLLEGES = [r for r in FEED if r.get("Sorder") == 2]
FEED_ALL = next(r for r in FEED if r.get("Sorder") == 1)

# Credit Distribution, in an order unlike fetch_custom_report.py's, so a positional read fails.
CD_COLS = ["Transcribed Credits", "College", "Applied Credits", "Students Awarded", "CollegeID",
           "Eligible Credits", "Area Credits", "Course Credits", "Elective Credits", "Default Area Credits"]


def cd_ds(rows=None, data_count=None):
    rows = rows if rows is not None else [
        [r["TranscribedUnits"], r["College"], r["Units"], r["Students"], r["CollegeID"],
         r["Units"] * 1.5, r["AreaCredits"], r["CourseCredits"], r["ElectiveCredits"], 0]
        for r in FEED_COLLEGES]
    return {"viewName": dash.CD_VIEW, "columnName": CD_COLS, "columnValue": rows,
            "dataCount": len(rows) if data_count is None else data_count}


# Five colleges, by real id: Grossmont (not set up, JST, no units), El Camino (set up, default
# applied), Los Angeles City (set up, BMS rows at 0), Coastline (no Details rows: unknown), Cuesta
# (set up, default only as potential: units can be added).
NAMES = {c["CollegeID"]: c["College"] for c in FEED_COLLEGES}
GROSS = next(i for i, n in NAMES.items() if n.startswith("Grossmont"))
ELC = next(i for i, n in NAMES.items() if n.startswith("El Camino"))
LAC = next(i for i, n in NAMES.items() if n.startswith("Los Angeles City"))
COAST = next(i for i, n in NAMES.items() if n.startswith("Coastline"))
CUESTA = next(i for i, n in NAMES.items() if n.startswith("Cuesta"))

SAV_COLS = ["College", "Catalog Year", "Applied Credits", "Apprenticeship Credits", "Area Credits",
            "Course Credits", "CPL Mode of Learning", "CPL Type Description", "Default Area Credits",
            "Elective Credits", "Eligible Credits", "Last Updated", "MAP Internal StudentID",
            "Military Credits", "NonMilitary Credits", "Potential Student", "Test Student",
            "Transcribed Credits", "Uploaded Date", "Counselor_Verified"]


def sav_row(cid, sid, applied=0, eligible=0, transcribed=0, military=0, cpl_type="", pot="No", test="No",
            name=None):
    d = {"College": f"  {name or NAMES[cid]} ", "Catalog Year": "2025-2026", "Applied Credits": applied,
         "Apprenticeship Credits": 0, "Area Credits": 3, "Course Credits": 0, "CPL Mode of Learning": "Military",
         "CPL Type Description": cpl_type, "Default Area Credits": 9, "Elective Credits": 0,
         "Eligible Credits": eligible, "Last Updated": "12/5/2026 3:04:05 PM", "MAP Internal StudentID": sid,
         "Military Credits": military, "NonMilitary Credits": 0, "Potential Student": pot, "Test Student": test,
         "Transcribed Credits": transcribed, "Uploaded Date": "11/30/2026", "Counselor_Verified": "TRUE"}
    return [d[c] for c in SAV_COLS]


SAV_ROWS = (
    # Grossmont: three JST students with no units count; one non-JST with nothing counts too (#4308).
    [sav_row(GROSS, f"G{i}", military=0, cpl_type="Military") for i in range(3)]
    + [sav_row(GROSS, "G-none")]
    # El Camino: five JST students, two rows for one of them (the view's grain), a test student out.
    + [sav_row(ELC, f"E{i}", applied=9, eligible=9, military=9) for i in range(5)]
    + [sav_row(ELC, "E0", applied=3, eligible=3, military=3, cpl_type="Military")]
    + [sav_row(ELC, "E-test", applied=9, military=9, test="Yes")]
    # Los Angeles City: two JST students; one non-JST with eligible credit only counts.
    + [sav_row(LAC, f"L{i}", military=6) for i in range(2)]
    + [sav_row(LAC, "L-elig", eligible=4)]
    # Coastline: four JST students, no Details rows (unknown).
    + [sav_row(COAST, f"C{i}", military=3) for i in range(4)]
    # Cuesta: three JST students, one potential student with applied credit.
    + [sav_row(CUESTA, f"Q{i}", military=6) for i in range(3)]
    + [sav_row(CUESTA, "Q-pot", applied=2, eligible=2, pot="Yes")]
    # A college Credit Distribution does not name: kept, with no college_id.
    + [sav_row(GROSS, "X1", military=1, name="Nowhere College")]
)


def sav_ds(rows=SAV_ROWS):
    return {"viewName": dash.SAV_VIEW, "columnName": SAV_COLS, "columnValue": rows, "dataCount": len(rows)}


def detail(cid, sk, exhibit="AR-1", course_type="Elective", applied=0.0, potential=0.0):
    return {"college_id": cid, "student_key": sk, "exhibit_id": exhibit, "course_type": course_type,
            "applied_credits": applied, "potential_credits": potential}


BMS_A, BMS_C = "Credit for Basic Military Service-Area", "Credit for Basic Military Service-Course"
DETAILS = (
    [detail(GROSS, 1, course_type="Elective", potential=3)]                                  # rows, none default
    + [detail(ELC, k, exhibit="", course_type=BMS_A, applied=6) for k in (10, 11, 12)]       # 3 carry applied
    + [detail(ELC, k, exhibit="Default Credit", course_type=BMS_C, applied=3) for k in (10, 11, 12)]
    + [detail(LAC, 20, exhibit="", course_type=BMS_A)]                                       # BMS rows at 0
    + [detail(CUESTA, k, exhibit="", course_type=BMS_A, potential=6) for k in (30, 31)]      # potential only
    + [detail(CUESTA, 32, exhibit="", course_type=BMS_A, potential=9)]
)

REPORT = [cd_ds(), sav_ds()]
LOAD_DATE = "2026-12-06"

# ── 1. Credit Distribution parses by name and keeps Students Awarded ──────
cd_rows, cd_stats = dash.parse_credit_distribution(REPORT)
check(len(cd_rows) == len(FEED_COLLEGES), f"every college row parses: {len(cd_rows)} of {len(FEED_COLLEGES)}")
pierce = next(r for r in cd_rows if r["college_id"] == 72)
fp = next(r for r in FEED_COLLEGES if r["CollegeID"] == 72)
check(pierce["students_awarded"] == fp["Students"] and pierce["applied_credits"] == fp["Units"]
      and pierce["transcribed_credits"] == fp["TranscribedUnits"],
      f"Students Awarded, applied and transcribed map by column name: {pierce}")
check(all("students_awarded" in r for r in cd_rows), "students_awarded is stored on every row")
cd_out = dash.cd_table_rows(cd_rows, LOAD_DATE)
sw = cd_out[0]
check(sw["college_id"] == 0 and abs(sw["applied_credits"] - 295093.2) < 0.005
      and abs(sw["transcribed_credits"] - 88941.65) < 0.005,
      f"statewide applied 295,093.2 and transcribed 88,941.65 equal the feed's Units and TranscribedUnits: {sw}")
check(abs(sw["applied_credits"] - FEED_ALL["Units"]) < 0.005
      and abs(sw["transcribed_credits"] - FEED_ALL["TranscribedUnits"]) < 0.005,
      "the statewide sum equals the feed's ALL COLLEGES row")
check(all(r["load_date"] == LOAD_DATE for r in cd_out), "every Credit Distribution row carries the load_date")

for label, ds, why in (
        ("a missing column", dict(cd_ds(), columnName=[c for c in CD_COLS if c != "Students Awarded"] + ["X"]),
         "missing"),
        ("a short pull", cd_ds(data_count=999), "short or padded"),
        ("no view", None, "not in tonight's pull")):
    try:
        dash.parse_credit_distribution([ds] if ds else [])
        check(False, f"{label} must be skipped")
    except dash.Skip as e:
        check(why in str(e), f"{label}: {e}")
rows, st = dash.parse_credit_distribution([cd_ds([[1, "Blank Id", 2, 3, "", 4, 0, 0, 0, 0]] + cd_ds()["columnValue"])])
check(st["no_college_id"] == ["Blank Id"] and len(rows) == len(FEED_COLLEGES),
      f"a row with no CollegeID is kept out and named: {st['no_college_id']}")

# ── 2. Student Aggregated Values: dense key, raw id gone, grain kept ──────
ids = {dash._norm(r["college"]): r["college_id"] for r in cd_rows}
sav_rows, sav_stats = dash.parse_student_aggregated(REPORT, ids)
check(len(sav_rows) == len(SAV_ROWS), "rows are stored at the view's grain, never collapsed")
keys = sorted({r["student_key"] for r in sav_rows})
check(keys == list(range(1, len(keys) + 1)) and sav_stats["distinct_students"] == len(keys),
      f"student_key is dense 1..N: {keys[:5]}...")
flat = json.dumps(sav_rows)
check(not re.search(r'"(G|E|L|C|Q)\d"|"G-none"|"E-test"', flat), "no MAP Internal StudentID value lands on a row")
check(all(not any(k in r for k in ("map_internal_studentid", "student_id", "birth_date", "first_name"))
          for r in sav_rows), "no id, name or birth-date column")
check(all(c not in r for r in sav_rows for c in ("area_credits", "default_area_credits")),
      "the credit split stays held at student grain")
e0 = [r for r in sav_rows if r["college_id"] == ELC and r["applied_credits"] == 3][0]
check(e0["test_student"] is False and e0["counselor_verified"] is True
      and e0["last_updated"] == "2026-12-05T15:04:05" and e0["uploaded_date"] == "2026-11-30T00:00:00",
      f"booleans and dates parse: {e0}")
check(sav_stats["unresolved_colleges"] == {"Nowhere College": 1}
      and sum(1 for r in sav_rows if r["college_id"] is None) == 1,
      f"a college Credit Distribution does not name is kept and counted: {sav_stats['unresolved_colleges']}")
src_sync = open(os.path.join(ROOT, "kb/_sync_map_custom_reports.py"), encoding="utf-8").read()
check("key_column=SAV_KEY_COLUMN" in open(os.path.join(ROOT, "kb/_sync_map_dash_reports.py")).read()
      and "def assign_student_keys(ds: dict, rows: list, index: dict,\n                        key_column" in src_sync,
      "the surrogate comes from map_student_credit's own assign_student_keys, not a copy")

# A few rows with a blank id (S867: 2 of 66,691 on 2026-12-20 made gate A6 refuse the whole pull).
blank_ds = [cd_ds(), sav_ds(SAV_ROWS + [sav_row(GROSS, None, applied=2, eligible=2), sav_row(LAC, "  ", eligible=1)])]
b_rows, b_stats = dash.parse_student_aggregated(blank_ds, ids)
b_keys = sorted({r["student_key"] for r in b_rows if r["student_key"] is not None})
check(len(b_rows) == len(SAV_ROWS) + 2 and b_stats["rows_without_key"] == 2
      and all(r["student_key"] is not None for r in b_rows)
      and b_keys == list(range(1, len(keys) + 3)) and b_stats["distinct_students"] == len(keys) + 2,
      f"two rows with a blank id are kept, each its own student, and the key stays dense: {b_stats['distinct_students']}")
check([r["student_key"] for r in b_rows[:len(SAV_ROWS)]] == [r["student_key"] for r in sav_rows],
      "a blank id changes no other row's key")
many = [sav_row(GROSS, "") for _ in range(dash.MAX_BLANK_IDS + 1)]
m_rows, m_stats = dash.parse_student_aggregated([cd_ds(), sav_ds(SAV_ROWS + many)], ids)
check(sum(1 for r in m_rows if r["student_key"] is None) == dash.MAX_BLANK_IDS + 1
      and m_stats["distinct_students"] == len(keys),
      "more blanks than the limit keep a null key, so gate A6 refuses the pull")

# ── 3. The snapshot: the JST-everywhere rule and default credit ───────────
snap = dash.compute_snapshot(cd_rows, sav_rows, DETAILS, LOAD_DATE)
by = {r["college_id"]: r for r in snap}
g, e, la, co, cu = by[GROSS], by[ELC], by[LAC], by[COAST], by[CUESTA]
check(g["students"] == 4 and g["jst_students"] == 3,
      f"JST students with no units count, and so does the non-JST student with nothing (#4308): {g}")
check(g["applied_units"] == next(r["Units"] for r in FEED_COLLEGES if r["CollegeID"] == GROSS),
      "a college's applied units are Credit Distribution's, not a sum of students")
check(e["students"] == 5, f"one student with two rows counts once; the test student is out: {e['students']}")
check(la["students"] == 3 and la["non_jst_credit_students"] == 1,
      f"a non-JST student with eligible credit only counts: {la}")
applied_only = sum(1 for k in {(r['college_id'], r['student_key']) for r in sav_rows if not r['test_student']
                               and r['college_id'] is not None
                               and (r['applied_credits'] or 0) > 0})
check(snap[0]["students"] > applied_only,
      f"the count is not restricted to applied > 0 ({snap[0]['students']} vs {applied_only} with applied)")
check(cu["students"] == 4 and cu["students_potential"] == 1, f"a potential student counts and is named: {cu}")

check(g["default_credit_status"] == "not_set_up" and g["default_credit_units"] == 0,
      f"default_credit_units is 0 at a not_set_up college: {g['default_credit_status']} {g['default_credit_units']}")
check(all(r["default_credit_units"] == 0 for r in snap[1:] if r["default_credit_status"] != "set_up"),
      "default_credit_units is 0 at every not_set_up and unknown college")
check(e["default_credit_status"] == "set_up" and e["default_spec_units"] == 9 and e["default_spec_area"] == 6
      and e["default_spec_course"] == 3 and e["default_credit_students_applied"] == 3
      and e["default_credit_applied_units"] == 27,
      f"El Camino: spec 6 area + 3 course, 3 students carry 27 applied: {e}")
check(e["default_credit_units"] == 9 * (5 - 3),
      f"students already carrying applied default credit are not added again: {e['default_credit_units']}")
check(e["no_default_credit"] is False, "El Camino (applied default credit) is not flagged")
check(la["default_credit_status"] == "set_up" and la["default_spec_units"] is None
      and la["default_credit_units"] == 0 and la["no_default_credit"] is True,
      f"set up, BMS rows at 0: units unknown, left 0, flagged (Los Angeles City): {la}")
check(co["default_credit_status"] == "unknown" and co["default_credit_units"] == 0 and co["no_default_credit"] is False,
      f"unknown setup: never flagged, never given units (Coastline here): {co}")
check(cu["default_spec_units"] == 6 and cu["default_credit_units"] == 6 * 3 and cu["no_default_credit"] is False,
      f"set up by potential only: spec from potential, units added, not flagged: {cu}")
check(g["no_default_credit"] is True, "not set up with JST: flagged")

# The default itself, by MAP's titles (S821; Sam, 2026-12-16): the set of default rows most students carry.
check(e["default_credit_detail"] == [{"name": None, "units": 3, "kind": "course"}, {"name": None, "units": 6, "kind": "area"}],
      f"rows with no title in MAP keep their units and kind, name None: {e['default_credit_detail']}")
check(g["default_credit_detail"] is None and la["default_credit_detail"] is None and co["default_credit_detail"] is None,
      "no detail where no default is set up, where its rows carry 0 units, or where the setup is unknown")
check(cu["default_credit_detail"] == [{"name": None, "units": 6, "kind": "area"}],
      f"the most common set wins (two students at 6, one at 9): {cu['default_credit_detail']}")
check(snap[0]["default_credit_detail"] is None, "the statewide row carries no detail")


def titled(sk, rows):
    return [dict(detail(7, sk, exhibit="Default Credit", course_type=ct, applied=u), credit_rec=t) for t, u, ct in rows]


NAMED = [("  HEAL  100 ", 3, BMS_C), ("PE 100", 2, BMS_C)]
by = dash.default_credit_by_college(
    titled(1, NAMED) + titled(2, list(reversed(NAMED))) + titled(3, NAMED)
    + titled(4, [("HEAL 100", 3, BMS_C)]) + [detail(7, 5, course_type="Elective", potential=3)])
check(by[7]["detail"] == [{"name": "HEAL 100", "units": 3, "kind": "course"}, {"name": "PE 100", "units": 2, "kind": "course"}],
      f"MAP's own titles, spaces tidied, the same whatever order the rows arrive in: {by[7]['detail']}")
check(all(set(x) == {"name", "units", "kind"} for x in by[7]["detail"]),
      "an entry is a title, units and a kind: no student key and no count")
tie = dash.default_credit_by_college(titled(1, [("B", 3, BMS_C)]) + titled(2, [("A", 3, BMS_C)]))
check(tie[7]["detail"] == [{"name": "A", "units": 3, "kind": "course"}], f"a tie goes to the set that sorts first: {tie[7]['detail']}")
check(all(r["no_default_credit"] == (r["jst_students"] > 0 and r["default_credit_status"] != "unknown"
                                     and r["default_credit_applied_units"] == 0 and r["default_credit_units"] == 0)
          for r in snap[1:]), "no_default_credit is exactly JST > 0, status known, no default credit at all")
check(snap[0]["college_id"] == 0 and snap[0]["no_default_credit"] is None
      and snap[0]["default_credit_units"] == sum(r["default_credit_units"] for r in snap[1:]),
      "the statewide row sums default_credit_units and carries no flag")
none_known = dash.compute_snapshot(cd_rows, sav_rows, [], LOAD_DATE)
check(all(r["default_credit_status"] == "unknown" and not r["no_default_credit"] for r in none_known[1:]),
      "with no Details rows every college is unknown and none is flagged")

# ── 4. The log: report vs feed, never a failure ───────────────────────────
feed = dash.normalize_feed(FEED)
check(0 in feed and len(feed) == len(FEED_COLLEGES) + 1, f"the feed normalizes to ALL COLLEGES plus colleges: {len(feed)}")
lines = "\n".join(dash.report_lines(snap, feed, "fixture"))
check("applied vs Units: match" in lines and "transcribed vs TranscribedUnits: match" in lines,
      "statewide report vs feed prints match")
check(f"{len(FEED_COLLEGES)} of {len(FEED_COLLEGES)} matched colleges agree" in lines, "per-college unit agreement prints")
check("vs feed Students 61,695" in lines and "vs feed MilitaryStudents 33,271" in lines,
      "the student and JST counts print beside the feed's 61,695 and 33,271")
check(re.search(r"set_up: \d+ colleges, JST", lines) and "not_set_up:" in lines and "unknown:" in lines,
      "set_up / not_set_up / unknown counts print with JST totals")
check("default_credit_units statewide" in lines and "at not_set_up and unknown colleges: 0" in lines,
      "default_credit_units statewide prints, and 0 at not-set-up colleges")
check(re.search(r"no_default_credit: 2 colleges", lines) and "Grossmont" in lines,
      "the no_default_credit list prints")
bent = dict(feed)
bent[GROSS] = dict(bent[GROSS], units=1.0)
lines2 = "\n".join(dash.report_lines(snap, bent, "bent"))
check(f"{len(FEED_COLLEGES) - 1} of {len(FEED_COLLEGES)} matched colleges agree" in lines2
      and "Grossmont" in lines2.split("matched colleges agree", 1)[1],
      "a per-college unit mismatch is named, not raised")
check("report side only" in "\n".join(dash.report_lines(snap, {}, "no feed")), "no feed: report side only")
# The two notes COBIx carried from #4311 on #4318 (S781): the headline's scope prints, and a college whose dash
# count falls back to map_student_credit (in the summary, no row tonight) is named.
ids = [r["college_id"] for r in snap[1:]]
for scoped in (True, False):
    ls = "\n".join(dash.report_lines(snap, feed, "fixture", stats={"feed_scoped": scoped}))
    check(f"headline scoped to the feed: {'yes' if scoped else 'no'}" in ls, f"the headline scope prints ({scoped})")
check("headline scoped to the feed" not in lines, "with no stats the scope line is not invented")
ls = "\n".join(dash.report_lines(snap, feed, "fixture", summary_ids=set(ids) | {99901}))
check("falls back to map_student_credit (no row tonight): 1 (99901)" in ls, "a summary college with no dash row is named")
ls = "\n".join(dash.report_lines(snap, feed, "fixture", summary_ids=set(ids)))
check("falls back to map_student_credit (no row tonight): 0" in ls, "none falls back: the line says 0")
snapfile = {"feed_date": "2026-12-06", "all_colleges": FEED_ALL, "colleges": FEED_COLLEGES}
check(dash.normalize_feed(snapfile) == feed, "dashboard_feed_snapshot.json reads the same as the raw reply")


# ── 5. Storing: an upsert on (load_date, college_id); failures never escape ──
class Resp(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


sent = []
_real_urlopen = dash.urllib.request.urlopen
dash.urllib.request.urlopen = lambda req, timeout=0: (sent.append(req) or Resp(b""))
try:
    dash.upsert(dash.TOTALS_TABLE, snap, "k")
    dash.upsert(dash.TOTALS_TABLE, snap, "k")
finally:
    dash.urllib.request.urlopen = _real_urlopen
check(len(sent) == 2 and all("on_conflict=load_date,college_id" in r.full_url
                             and "resolution=merge-duplicates" in r.get_header("Prefer") for r in sent),
      "a second load with the same load_date is an upsert on the primary key")


def _http(code, body=b"{}"):
    return urllib.error.HTTPError("https://x", code, "err", {}, io.BytesIO(body))


class Fake:
    """sync's PostgREST calls in miniature. tables_missing: every write 404s."""

    def __init__(self, missing=False, refuse=False):
        self.missing, self.refuse, self.calls, self.inserted = missing, refuse, [], {}

    def _request(self, method, path, key, body=None, timeout=180):
        self.calls.append(path)
        if self.missing:
            raise _http(404, b'{"code":"PGRST205"}')
        if path == dash.PROMOTE_RPC:
            if self.refuse:
                raise _http(400, b'{"message":"A4 staging 3 rows is >10% below live 900"}')
            return 200, json.dumps({"rows": {"was": 0, "now": body["p_expected"]},
                                    "students": {"now": 1}}).encode()
        if path.startswith(dash.FEED_TABLE):
            return 200, b"[]"
        return 200, b"{}"

    def insert(self, table, rows, key):
        if self.missing:
            raise SystemExit(f"FATAL: could not count {table} (HTTP 404). NOTHING LIVE HAS CHANGED.")
        self.inserted[table] = len(rows)
        return len(rows)

    def verify_staging(self, expected, key):
        return None


def run_with(fake, upsert_fail=False, report=REPORT, details=DETAILS):
    upserts = []
    real = (dash.sync, dash.upsert)
    ns = type("NS", (), {})()
    for n in ("dataset", "rows_of", "assign_student_keys", "SUPABASE_URL", "_headers", "_why"):
        setattr(ns, n, getattr(sync, n))
    ns._request, ns.insert, ns.verify_staging = fake._request, fake.insert, fake.verify_staging
    dash.sync = ns

    def up(table, rows, key, on_conflict="load_date,college_id"):
        if upsert_fail:
            raise _http(404, b'{"code":"42P01"}')
        upserts.append((table, len(rows)))
        return len(rows)
    dash.upsert = up
    out = io.StringIO()
    try:
        with redirect_stdout(out):
            res = dash.run(report, details, "k", load_date=LOAD_DATE)
        err = None
    except BaseException as e:  # noqa: BLE001  any escape is the failure
        res, err = None, e
    finally:
        dash.sync, dash.upsert = real
    return res, err, upserts, out.getvalue()


res, err, ups, out = run_with(Fake())
check(err is None and res["stored"] == {"cd": True, "sav": True, "totals": True}
      and (dash.CD_TABLE, len(FEED_COLLEGES) + 1) in ups and (dash.TOTALS_TABLE, len(snap)) in ups,
      f"a clean night stores all three: {res and res.get('stored')}, {ups}, {err}")
check("no_default_credit:" in out and "::warning::" not in out, "a clean night logs the comparison and no warning")

check("no student id" not in out, "a clean night says nothing about blank ids")

res, err, ups, out = run_with(Fake(), report=blank_ds)
b_g = {r["college_id"]: r for r in res["snapshot"]}[GROSS] if res else {}
check(err is None and res["stored"]["totals"] and b_g["students"] == g["students"] + 1
      and "2 row(s) with no student id, each counted as one student" in out,
      f"a night with two blank ids stores, counts them and says so: {b_g.get('students')} ({err})")

res, err, ups, out = run_with(Fake(missing=True), upsert_fail=True)
check(err is None and "::warning::" in out and "not in the database yet" in out
      and res["stored"] == {"cd": False, "sav": False, "totals": False},
      f"missing tables: logged and skipped, never raised ({err})")
check("no_default_credit:" in out, "with the tables missing the log still prints the report side")

res, err, ups, out = run_with(Fake(refuse=True))
check(err is None and res["stored"]["sav"] is False and res["stored"]["totals"] is False
      and "A4" in out and "NOT stored tonight" in out,
      f"a refused promotion (short pull) stores no snapshot and says so ({err})")

res, err, ups, out = run_with(Fake(), report=[{"viewName": dash.CD_VIEW, "columnName": ["X"], "columnValue": [[1]]}])
check(err is None and "skipped" in out and not ups, f"a broken view is skipped, never raised ({err})")
res, err, ups, out = run_with(Fake(), report="not a list")
check(err is None, f"a payload that is not a list never raises ({err})")

# ── 6. The MAP load is wired, and its own gates are untouched ─────────────
main_src = src_sync[src_sync.index("def main()"):src_sync.index("def dash_reports")]
check(main_src.count("dash_reports(report, st_rows, key)") == 2
      and main_src.count("dash_reports(report, st_rows, None, dry_run=True)") == 1,
      "the load calls the dash reports after the promotion (both paths) and in a dry run")
check(main_src.index("promote(key)") < main_src.index("dash_reports(report, st_rows, key)"),
      "the dash reports run after map_student_credit is promoted")
check("DefaultAreaCredits" in sync.HELD_COLUMNS and "DefaultAreaCredits" not in sync.STUDENT_COLUMNS,
      "map_student_credit's column contract is unchanged (DefaultAreaCredits stays held)")
promote_sql = open(os.path.join(ROOT, "kb/supabase_map_promote_custom_reports.sql"), encoding="utf-8").read()
check(all(f"'G{i} " in promote_sql for i in range(1, 10)), "map_promote_custom_reports keeps gates G1..G9")
dash_src = open(os.path.join(ROOT, "kb/_sync_map_dash_reports.py"), encoding="utf-8").read()
check(not re.search(r'"(stg_)?map_student_credit"|map_promote_custom_reports|cpl_funding', dash_src),
      "the dash loader writes neither map_student_credit nor any funding output")
check("customreportingmodule" not in dash_src and "import fetch_custom_report" not in dash_src,
      "no second getReport call: the loader reads the JSON the workflow fetched")
# Not run in map-custom-report-load.yml's guard step on purpose: that step stops the MAP load, and
# this loader is built never to stop it. js-tests.yml runs it on every PR.

# ── 7. The College Activity card: the field, and the KPI hold ─────────────
sys.path.insert(0, ROOT)
import excel_to_dashboard as gen  # noqa: E402
import datetime as _dt  # noqa: E402

TODAY = _dt.date(2026, 12, 7)
DC_ROWS = [
    {"load_date": "2026-12-06", "college_id": 0, "college": "ALL COLLEGES", "default_credit_units": 36},
    {"load_date": "2026-12-06", "college_id": GROSS, "college": NAMES[GROSS], "jst_students": 3,
     "default_credit_status": "not_set_up", "default_credit_units": 0, "no_default_credit": True},
    {"load_date": "2026-12-06", "college_id": ELC, "college": NAMES[ELC], "jst_students": 5,
     "default_credit_status": "set_up", "default_credit_units": 18, "no_default_credit": False},
    {"load_date": "2026-12-06", "college_id": LAC, "college": NAMES[LAC], "default_credit_status": "set_up",
     "default_credit_units": None, "no_default_credit": True},
    {"load_date": "2026-12-01", "college_id": COAST, "college": NAMES[COAST], "default_credit_status": "not_set_up",
     "default_credit_units": 0, "no_default_credit": True},
]
with redirect_stdout(io.StringIO()):
    held = gen.default_credit_by_name(DC_ROWS, TODAY)
check(set(held) == {gen._college_key(NAMES[GROSS]), gen._college_key(NAMES[ELC])},
      f"the hold drops the statewide row, a missing default_credit_units and a stale load_date: {sorted(held)}")
check(gen.default_credit_by_name(None, TODAY) == {}, "no rows: no chip anywhere")

LIVE = {"scraped_at": "2026-12-07T06:17:00", "tiers": {"leading": {"colleges": [
    {"college": n, "students": 100, "units": 10.5, "transcribedUnits": 4, "militaryStudents": 20}
    for n in (NAMES[GROSS], NAMES[ELC], NAMES[LAC], NAMES[COAST])]}}}


def card_data(dc):
    with redirect_stdout(io.StringIO()):
        html = gen.render_college_activity_card(LIVE, default_credit=dc)
    m = re.search(r"window\.COLLEGE_ACTIVITY_DATA = (\[.*?\]);\n", html)
    return {r["college"]: r for r in json.loads(m.group(1))} if m else None


before, after = card_data(None), card_data(held)
check(before and after, "the College Activity card renders with and without default credit")
if before and after:
    g_rec, e_rec = after[NAMES[GROSS]], after[NAMES[ELC]]
    check(g_rec.get("no_default_credit") is True and g_rec.get("default_credit_units") == 0,
          f"a flagged college carries the field: {g_rec}")
    check(e_rec.get("no_default_credit") is False, "El Camino carries no flag")
    check("no_default_credit" not in after[NAMES[LAC]] and "no_default_credit" not in after[NAMES[COAST]],
          "a held college (missing units, stale row) carries no field, so no chip")
    new_keys = {"default_credit_status", "default_credit_units", "no_default_credit"}
    check(all({k: v for k, v in after[n].items() if k not in new_keys} == before[n] for n in before),
          "the card's feed figures are byte-for-byte what they were; only the new fields are added")
gen_src = open(os.path.join(ROOT, "excel_to_dashboard.py"), encoding="utf-8").read()
mlm = gen_src[gen_src.index("def merge_live_metrics"):]
mlm = mlm[:mlm.index("\ndef ", 10)]
check("default_credit" not in mlm, "the statewide KPI tiles (merge_live_metrics) never carry default credit")

# ── 8. Dates are Pacific, the feed's clock ────────────────────────────────
import datetime as _dt  # noqa: E402
check(dash.load_date_pt(_dt.datetime(2026, 12, 7, 4, 57, tzinfo=_dt.timezone.utc)) == "2026-12-06",
      "04:57 UTC on Dec 7 is load_date 2026-12-06 (Pacific), the evening fix 1's feed_date names")

if failures:
    print(f"FAIL — {len(failures)} problem(s):")
    for f in failures:
        print(f"  ✗ {f}")
    sys.exit(1)
print("OK — Credit Distribution and Student Aggregated Values parse and store by name, the JST-everywhere "
      "count, default credit only where set up, the flag, the feed log, upserts, and a load that never fails.")
