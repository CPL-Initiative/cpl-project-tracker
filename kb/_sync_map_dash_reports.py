#!/usr/bin/env python3
"""Store the two MAP Custom Reports the dash tables read, and log them against the feed.

Dash source fix 2 of 2 (Sam's rulings, 2026-12-06, 8:06 to 8:09 AM PT, relayed by
COBIx). Called by kb/_sync_map_custom_reports.py inside map-custom-report-load.yml,
on the CustomReport JSON that workflow already fetched: no second getReport call.

    View_CreditDistributionByCollege_APIDataset  ->  map_credit_distribution_daily
    View_StudentAggregatedValues_APIDataset      ->  stg_ / map_student_aggregated_values
    (both, with the Details rows just loaded)    ->  map_dash_student_totals_daily

Schema: kb/supabase_map_dash_reports_daily.sql.

THE STUDENT RULE (Sam, 2026-12-07, 7:07 and 7:11 AM PT, #4308; replaces 2026-12-06's).
The dash headline is MAP's Students: every distinct SAV student at the feed's colleges.
Students are never filtered by applied or transcribed credit, any unit value (0 or null),
or whether they have an exhibit; those limit unit totals only. Test students and rows with
no college_id stay out and are counted in the log. Students at a college_id the feed does
not list (partners, continuing education) keep their own rows and sit outside the headline
as other_entity_students. A student is a JST student when the view gives them military
credit or a Military CPL type.

DEFAULT CREDIT (item 4). A college is set_up when the Details view
(map_student_credit's source) holds a row with exhibit_id "Default Credit" or a
"Credit for Basic Military Service-*" course type; not_set_up when it holds the
college's rows and none of those; unknown when it holds none of the college's rows.
That is a proxy, not a settings flag. default_credit_units is 0 at not_set_up and
unknown colleges; at a set_up college it is the observed spec (the most common
default-credit units per student already carrying it) times the JST students who do
not already carry applied default credit, and 0 when the spec cannot be seen.

NEVER FAILS THE LOAD. Every step here runs after the MAP promotion has landed. A
missing table, a refused promotion or a gap against the feed is printed and skipped;
nothing here raises out of run().

MINIMIZATION. MAP Internal StudentID becomes the dense surrogate map_student_credit
uses (assign_student_keys in kb/_sync_map_custom_reports.py, the same function) and
is then discarded. The request already leaves out names, StudentID and birth dates.

A BLANK ID (S867). MAP sends a few rows whose MAP Internal StudentID is empty (2 of 66,691 on
2026-12-20, 3 of 66,774 on 2026-12-21; none on 2026-12-19 or 12-23). The view holds one row per student, so
each such row takes the next surrogate and counts as one student, and the log says how many. Above
MAX_BLANK_IDS the key stays null and the promotion's gate A6 refuses the pull, as it did for two blanks.
"""

from __future__ import annotations

import datetime as _dt
import json
import os
import sys
import urllib.error
import urllib.request
from collections import Counter, defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _sync_map_custom_reports as sync  # noqa: E402  (kb/, beside this file)

try:
    from zoneinfo import ZoneInfo
    _PT = ZoneInfo("America/Los_Angeles")
except Exception:  # pragma: no cover
    _PT = _dt.timezone(_dt.timedelta(hours=-8))

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FEED_FILE = os.path.join(REPO, "dashboard_feed_snapshot.json")

CD_VIEW = "View_CreditDistributionByCollege_APIDataset"
SAV_VIEW = "View_StudentAggregatedValues_APIDataset"

CD_TABLE = "map_credit_distribution_daily"
SAV_STAGING = "stg_map_student_aggregated_values"
SAV_TABLE = "map_student_aggregated_values"
TOTALS_TABLE = "map_dash_student_totals_daily"
FEED_TABLE = "map_dashboard_feed_daily"
CLEAR_RPC = "rpc/map_clear_student_aggregated_staging"
PROMOTE_RPC = "rpc/map_promote_student_aggregated_values"

# Mapped by name, as fetch_custom_report.py requests them.
CD_COLUMNS = {
    "College": "college",
    "CollegeID": "college_id",
    "Students Awarded": "students_awarded",
    "Applied Credits": "applied_credits",
    "Eligible Credits": "eligible_credits",
    "Transcribed Credits": "transcribed_credits",
    "Area Credits": "area_credits",
    "Course Credits": "course_credits",
    "Elective Credits": "elective_credits",
    "Default Area Credits": "default_area_credits",
}
CD_REQUIRED = ("College", "CollegeID", "Students Awarded", "Applied Credits",
               "Eligible Credits", "Transcribed Credits")

SAV_KEY_COLUMN = "MAP Internal StudentID"
SAV_COLUMNS = {
    "College": "college",
    "Catalog Year": "catalog_year",
    "Applied Credits": "applied_credits",
    "Eligible Credits": "eligible_credits",
    "Transcribed Credits": "transcribed_credits",
    "Military Credits": "military_credits",
    "NonMilitary Credits": "non_military_credits",
    "Apprenticeship Credits": "apprenticeship_credits",
    "CPL Mode of Learning": "cpl_mode",
    "CPL Type Description": "cpl_type",
    "Test Student": "test_student",
    "Potential Student": "potential_student",
    "Uploaded Date": "uploaded_date",
    "Last Updated": "last_updated",
    "Counselor_Verified": "counselor_verified",
}
SAV_REQUIRED = ("College", SAV_KEY_COLUMN, "Applied Credits", "Eligible Credits",
                "Transcribed Credits", "Military Credits", "Test Student", "Potential Student")
# Fetched and not stored: a credit split with no consumer at student grain.
SAV_HELD = ("Area Credits", "Course Credits", "Elective Credits", "Default Area Credits")
SAV_NUM = {"applied_credits", "eligible_credits", "transcribed_credits", "military_credits",
           "non_military_credits", "apprenticeship_credits"}
SAV_BOOL = {"test_student", "potential_student", "counselor_verified"}
SAV_TIME = {"uploaded_date", "last_updated"}

DEFAULT_CREDIT_EXHIBIT = "Default Credit"
BMS_TYPES = {
    "Credit for Basic Military Service-Area": "area",
    "Credit for Basic Military Service-Course": "course",
    "Credit for Basic Military Service-Elective": "elective",
}
UNIT_TOL = 0.005
MAX_BLANK_IDS = 25    # more rows than this with no student id is a broken pull, left for gate A6 to refuse
CHIP_WORDS = "No default credit set up"


class Skip(Exception):
    """A step that cannot run tonight; printed, never raised out of run()."""


# ── Parsing ────────────────────────────────────────────────────────────────

def load_date_pt(now: _dt.datetime | None = None) -> str:
    """The load's date in Pacific time, the clock fix 1's feed_date uses, so the
    04:57 UTC load (evening Pacific) pairs with that evening's feed."""
    now = now or _dt.datetime.now(_dt.timezone.utc)
    return now.astimezone(_PT).date().isoformat()


def _num(v):
    if v is None or (isinstance(v, str) and not v.strip()):
        return None
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def _bool(v):
    if v is None:
        return None
    s = str(v).strip().lower()
    if s in ("yes", "true", "1", "y", "t"):
        return True
    if s in ("no", "false", "0", "n", "f"):
        return False
    return None


def _time(v):
    s = (str(v).strip() if v is not None else "")
    if not s:
        return None
    for fmt in ("%m/%d/%Y %I:%M:%S %p", "%m/%d/%Y %I:%M %p", "%m/%d/%Y"):
        try:
            return _dt.datetime.strptime(s, fmt).isoformat()
        except ValueError:
            continue
    try:
        return _dt.datetime.fromisoformat(s[:19]).isoformat()
    except ValueError:
        return None


def _index(ds: dict, view: str, required) -> dict:
    names = [str(n).strip() for n in (ds.get("columnName") or [])]
    index = {n: i for i, n in enumerate(names)}
    missing = [n for n in required if n not in index]
    if missing:
        raise Skip(f"{view} is missing {missing} (payload columns: {names})")
    return index


def parse_credit_distribution(report: list) -> tuple[list, dict]:
    """Credit Distribution rows, one per college, keyed by MAP CollegeID.

    A row with no CollegeID is kept out and counted; a pull whose parsed rows do
    not equal MAP's dataCount is refused (a short or padded pull)."""
    ds = sync.dataset(report, CD_VIEW)
    if ds is None:
        raise Skip(f"{CD_VIEW} is not in tonight's pull")
    index = _index(ds, CD_VIEW, CD_REQUIRED)
    raw = sync.rows_of(ds)
    if isinstance(ds.get("dataCount"), int) and ds["dataCount"] != len(raw):
        raise Skip(f"{CD_VIEW}: {len(raw):,} rows parsed, MAP dataCount {ds['dataCount']:,} (short or padded pull)")
    rows, no_id = [], []
    for r in raw:
        rec = {}
        for src, dst in CD_COLUMNS.items():
            v = r[index[src]] if src in index and index[src] < len(r) else None
            if dst == "college":
                rec[dst] = (str(v).strip() if v is not None else None)
            elif dst == "college_id":
                n = _num(v)
                rec[dst] = int(n) if n is not None else None
            else:
                rec[dst] = _num(v)
        if rec["college_id"] is None or rec["college_id"] == 0:
            no_id.append(rec.get("college") or "(blank)")
            continue
        rows.append(rec)
    return rows, {"parsed": len(raw), "no_college_id": no_id,
                  "absent_optional": [c for c in CD_COLUMNS if c not in index]}


def _norm(name) -> str:
    return " ".join(str(name or "").split()).casefold()


def parse_student_aggregated(report: list, college_ids: dict) -> tuple[list, dict]:
    """Student Aggregated Values rows at the view's own grain, with a dense student_key.

    college_ids maps a normalized college name to its MAP CollegeID (from Credit
    Distribution in the same pull: this view carries the name only). A row whose
    college does not resolve keeps college_id null and is counted."""
    ds = sync.dataset(report, SAV_VIEW)
    if ds is None:
        raise Skip(f"{SAV_VIEW} is not in tonight's pull")
    index = _index(ds, SAV_VIEW, SAV_REQUIRED)
    raw = sync.rows_of(ds)
    rows = []
    unresolved = Counter()
    for r in raw:
        rec = {}
        for src, dst in SAV_COLUMNS.items():
            v = r[index[src]] if src in index and index[src] < len(r) else None
            if dst in SAV_NUM:
                rec[dst] = _num(v)
            elif dst in SAV_BOOL:
                rec[dst] = _bool(v)
            elif dst in SAV_TIME:
                rec[dst] = _time(v)
            else:
                rec[dst] = (str(v).strip() if v is not None else None)
        cid = college_ids.get(_norm(rec["college"]))
        if cid is None:
            unresolved[rec["college"] or "(blank)"] += 1
        rec["college_id"] = cid
        rows.append(rec)
    # The same surrogate map_student_credit uses, from the same function; the raw
    # id is read inside it and never copied onto a row.
    rows, kstats = sync.assign_student_keys(ds, rows, index, key_column=SAV_KEY_COLUMN)
    if 0 < kstats["rows_without_key"] <= MAX_BLANK_IDS:
        blank = (rec for rec in rows if rec["student_key"] is None)
        for k, rec in enumerate(blank, start=kstats["distinct_students"] + 1):
            rec["student_key"] = k
        kstats["distinct_students"] += kstats["rows_without_key"]
    for i, rec in enumerate(rows, start=1):
        rec["source_row_id"] = i
    return rows, {"parsed": len(raw), "data_count": ds.get("dataCount"),
                  "distinct_students": kstats["distinct_students"],
                  "rows_without_key": kstats["rows_without_key"],
                  "unresolved_colleges": dict(unresolved),
                  "absent_optional": [c for c in SAV_COLUMNS if c not in index],
                  "held": [c for c in SAV_HELD if c in index]}


# ── The snapshot ───────────────────────────────────────────────────────────

def _is_jst(r) -> bool:
    return (r.get("military_credits") or 0) > 0 or "military" in (r.get("cpl_type") or "").lower()


def _mode(values):
    """The most common value, ties to the smaller; None for none."""
    c = Counter(round(v, 2) for v in values if v and v > 0)
    if not c:
        return None
    top = max(c.values())
    return min(v for v, n in c.items() if n == top)


def _default_bucket(r):
    ct = (r.get("course_type") or "").strip()
    if ct in BMS_TYPES:
        return BMS_TYPES[ct]
    if (r.get("exhibit_id") or "").strip() == DEFAULT_CREDIT_EXHIBIT:
        low = ct.lower()
        return "area" if "area" in low else ("elective" if "elective" in low else "course")
    return None


def _default_detail(students):
    """The default itself, by MAP's titles (Sam, 2026-12-16: "show MAP's own default credit as course and units"):
    the set of default rows most of a college's students carry, as [{name, units, kind}], or None. name is the row's
    Credit Recommendation as MAP holds it, None where MAP holds none. Ties go to the set that sorts first, so the
    same rows give the same answer every night. A college's setup, never a student's: no key and no count."""
    sets = Counter()
    for s in students:
        rows = tuple(sorted((n, round(u, 2), k) for n, u, k in s["rows"] if u and u > 0))
        if rows:
            sets[rows] += 1
    if not sets:
        return None
    top = max(sets.values())
    best = min(rows for rows, n in sets.items() if n == top)
    return [{"name": n or None, "units": u, "kind": k} for n, u, k in best]


def default_credit_by_college(details_rows: list) -> dict:
    """Per college, from the Details view's rows: status, observed spec, and what is
    already applied on Default Credit / BMS rows. Colleges absent from the rows are
    not in the result (their status is unknown)."""
    seen = set()
    per = defaultdict(lambda: defaultdict(lambda: {"applied": 0.0, "potential": 0.0,
                                                   "area": [0.0, 0.0], "course": [0.0, 0.0],
                                                   "elective": [0.0, 0.0], "rows": []}))
    for r in details_rows or []:
        cid = r.get("college_id")
        if cid is None:
            continue
        seen.add(cid)
        b = _default_bucket(r)
        if b is None:
            continue
        s = per[cid][r.get("student_key")]
        a, p = float(r.get("applied_credits") or 0), float(r.get("potential_credits") or 0)
        s["applied"] += a
        s["potential"] += p
        s[b][0] += a
        s[b][1] += p
        s["rows"].append((" ".join(str(r.get("credit_rec") or "").split()), a if a > 0 else p, b))
    out = {}
    for cid in seen:
        studs = per.get(cid)
        if not studs:
            out[cid] = {"status": "not_set_up", "spec": None, "spec_area": None, "spec_course": None,
                        "spec_elective": None, "detail": None, "students_applied": 0, "applied_units": 0.0}
            continue

        def unit(s, k=None):
            a, p = (s["applied"], s["potential"]) if k is None else s[k]
            return a if a > 0 else p
        vals = list(studs.values())
        out[cid] = {
            "status": "set_up",
            "spec": _mode(unit(s) for s in vals),
            "spec_area": _mode(unit(s, "area") for s in vals),
            "spec_course": _mode(unit(s, "course") for s in vals),
            "spec_elective": _mode(unit(s, "elective") for s in vals),
            "detail": _default_detail(vals),
            "students_applied": sum(1 for s in vals if s["applied"] > 0),
            "applied_units": round(sum(s["applied"] for s in vals), 4),
        }
    return out


def compute_snapshot(cd_rows: list, sav_rows: list, details_rows: list, load_date: str,
                     feed_ids=None, stats: dict | None = None) -> list:
    """One row per college, plus college_id 0 statewide, for map_dash_student_totals_daily.

    STUDENTS ARE EVERY STUDENT MAP HAS (Sam, 2026-12-07, 7:07 and 7:11 AM PT, #4308): a college's
    students are its distinct SAV students, never filtered by applied, eligible or transcribed
    credit, any unit value (0 or null), or whether they have an exhibit. Only test students and
    rows with no college_id are left out, and both are counted into stats.

    feed_ids: the feed's college list (the 116 colleges). The statewide row's student counts sum
    those colleges only; a SAV college_id outside it (a partner or continuing-education entity)
    keeps its own row and is summed into stats["other_entity_students"], never into the headline.
    With no feed list, every row counts. Units are unchanged: they sum every row, as before."""
    if stats is None:
        stats = {}
    cd = {r["college_id"]: r for r in cd_rows}
    stud = defaultdict(lambda: {"jst": False, "app": 0.0, "elig": 0.0, "pot": False})
    units = defaultdict(lambda: [0.0, 0.0])
    names = {}
    test_keys, no_college_rows = set(), 0
    for r in sav_rows:
        if r.get("college_id") is None:
            no_college_rows += 1
            continue
        if r.get("test_student"):
            test_keys.add((r["college_id"], r.get("student_key")))
            continue
        cid = r["college_id"]
        names.setdefault(cid, r.get("college"))
        s = stud[(cid, r.get("student_key"))]
        s["jst"] = s["jst"] or _is_jst(r)
        s["app"] += r.get("applied_credits") or 0
        s["elig"] += r.get("eligible_credits") or 0
        s["pot"] = s["pot"] or bool(r.get("potential_student"))
        units[cid][0] += r.get("applied_credits") or 0
        units[cid][1] += r.get("transcribed_credits") or 0
    counts = defaultdict(lambda: {"students": 0, "potential": 0, "jst": 0, "non_jst": 0})
    for (cid, _), s in stud.items():
        # Every student counts (#4308): no credit, unit or exhibit condition here.
        c = counts[cid]
        c["students"] += 1
        c["potential"] += int(s["pot"])
        c["jst"] += int(s["jst"])
        c["non_jst"] += int(not s["jst"])
    stats["test_students"] = len(test_keys - set(stud))
    stats["no_college_id_rows"] = no_college_rows
    have_details = bool(details_rows)
    dc = default_credit_by_college(details_rows) if have_details else {}

    out = []
    for cid in sorted(set(cd) | set(counts) | set(dc)):
        c, d, k = counts.get(cid), dc.get(cid), cd.get(cid, {})
        jst = c["jst"] if c else 0
        status = d["status"] if d else "unknown"
        applied_dc = d["applied_units"] if d else 0.0
        if status == "set_up" and d["spec"]:
            dcu = round(d["spec"] * max(jst - d["students_applied"], 0), 4)
        else:
            dcu = 0.0
        out.append({
            "load_date": load_date, "college_id": cid,
            "college": k.get("college") or names.get(cid),
            "students": c["students"] if c else 0,
            "students_potential": c["potential"] if c else 0,
            "jst_students": jst,
            # Every student without a JST, credit or none (#4308). The column keeps its
            # table name (a rename is a migration); it no longer implies credit.
            "non_jst_credit_students": c["non_jst"] if c else 0,
            "students_awarded": k.get("students_awarded"),
            "applied_units": k.get("applied_credits"),
            "transcribed_units": k.get("transcribed_credits"),
            "eligible_units": k.get("eligible_credits"),
            "sav_applied_units": round(units[cid][0], 4) if cid in units else 0.0,
            "sav_transcribed_units": round(units[cid][1], 4) if cid in units else 0.0,
            "default_credit_status": status,
            "default_spec_units": d["spec"] if d else None,
            "default_spec_area": d["spec_area"] if d else None,
            "default_spec_course": d["spec_course"] if d else None,
            "default_spec_elective": d["spec_elective"] if d else None,
            "default_credit_detail": d["detail"] if d else None,
            "default_credit_students_applied": d["students_applied"] if d else 0,
            "default_credit_applied_units": applied_dc,
            "default_credit_units": dcu,
            "no_default_credit": bool(jst > 0 and status != "unknown" and applied_dc == 0 and dcu == 0),
        })

    def tot(key):
        vals = [r[key] for r in out if r[key] is not None]
        return round(sum(vals), 4) if vals else None
    sw = {"load_date": load_date, "college_id": 0, "college": "ALL COLLEGES"}
    for key in ("students", "students_potential", "jst_students", "non_jst_credit_students",
                "students_awarded", "applied_units", "transcribed_units", "eligible_units",
                "sav_applied_units", "sav_transcribed_units", "default_credit_students_applied",
                "default_credit_applied_units", "default_credit_units"):
        sw[key] = tot(key)
    for key in ("students", "students_potential", "jst_students", "non_jst_credit_students",
                "default_credit_students_applied"):
        sw[key] = int(sw[key] or 0)
    # The headline students: the feed's colleges only (#4308 item 2). Units above stay summed
    # over every row, as before (item 6).
    feed_ids = {int(i) for i in feed_ids if int(i) != 0} if feed_ids else None
    other = [r for r in out if feed_ids is not None and r["college_id"] not in feed_ids and r["students"]]
    for key in ("students", "students_potential", "jst_students", "non_jst_credit_students"):
        sw[key] = sum(r[key] for r in out if feed_ids is None or r["college_id"] in feed_ids)
    stats["feed_scoped"] = feed_ids is not None
    stats["other_entity_students"] = sum(r["students"] for r in other)
    stats["other_entities"] = [(r["college_id"], r["college"], r["students"]) for r in other]
    sw.update({"default_credit_status": None, "default_spec_units": None, "default_spec_area": None,
               "default_spec_course": None, "default_spec_elective": None, "default_credit_detail": None,
               "no_default_credit": None})
    return [sw] + out


def cd_table_rows(cd_rows: list, load_date: str) -> list:
    """Credit Distribution rows for map_credit_distribution_daily, plus the statewide sum."""
    out = [dict(r, load_date=load_date) for r in cd_rows]
    sw = {"load_date": load_date, "college_id": 0, "college": "ALL COLLEGES"}
    for dst in CD_COLUMNS.values():
        if dst in ("college", "college_id"):
            continue
        vals = [r[dst] for r in cd_rows if r.get(dst) is not None]
        sw[dst] = round(sum(vals), 4) if vals else None
    return [sw] + out


# ── The feed, and the log ──────────────────────────────────────────────────

FEED_FIELDS = {"Students": "students", "Units": "units", "TranscribedUnits": "transcribed_units",
               "MilitaryStudents": "military_students", "College": "college", "CollegeID": "college_id",
               "Sorder": "sorder"}


def normalize_feed(obj) -> dict:
    """{college_id: {students, units, transcribed_units, military_students, college}} from
    the raw potential-savings list, dashboard_feed_snapshot.json, or table rows. 0 is ALL COLLEGES."""
    rows = []
    if isinstance(obj, dict):
        rows = ([obj["all_colleges"]] if obj.get("all_colleges") else []) + list(obj.get("colleges") or [])
    elif isinstance(obj, list):
        rows = obj
    out = {}
    for r in rows:
        if not isinstance(r, dict):
            continue
        rec = {}
        for raw, col in FEED_FIELDS.items():
            rec[col] = r[raw] if raw in r else r.get(col)
        if rec.get("sorder") == -1 or (rec.get("college") or "").strip().lower() == "count":
            continue
        try:
            cid = int(rec.get("college_id"))
        except (TypeError, ValueError):
            continue
        if cid == 0 and (rec.get("college") or "").strip().upper() not in ("ALL COLLEGES", ""):
            continue
        out[cid] = rec
    return out


def _f(x, nd=2):
    return "-" if x is None else f"{float(x):,.{nd}f}".rstrip("0").rstrip(".")


def _differs(a, b) -> bool:
    return a is None or b is None or abs(float(a) - float(b)) > UNIT_TOL


def report_lines(snapshot: list, feed: dict, feed_label: str, stats: dict | None = None,
                 kinds: dict | None = None, summary_ids: set | None = None) -> list[str]:
    """The night's comparison, as lines. Read-only: a mismatch is printed, never raised.

    stats: compute_snapshot's; kinds: {college_id: map_colleges.entity_kind}, for the other entities;
    summary_ids: the college_ids in map_college_credit_summary, so a college whose dash count falls back
    to map_student_credit (no row tonight) is named (COBIx on #4318, carried from #4311)."""
    L = []
    sw = snapshot[0]
    colleges = snapshot[1:]
    fs = feed.get(0) if feed else None
    L.append(f"── Dash reports vs the feed ({feed_label}) ──")
    L.append(f"   Credit Distribution statewide: students_awarded {_f(sw['students_awarded'], 0)}, "
             f"applied {_f(sw['applied_units'])}, transcribed {_f(sw['transcribed_units'])}")
    if fs:
        L.append(f"   feed ALL COLLEGES:             Students {_f(fs.get('students'), 0)}, "
                 f"Units {_f(fs.get('units'))}, TranscribedUnits {_f(fs.get('transcribed_units'))}")
        for name, a, b in (("applied vs Units", sw["applied_units"], fs.get("units")),
                           ("transcribed vs TranscribedUnits", sw["transcribed_units"], fs.get("transcribed_units"))):
            L.append(f"   {name}: " + ("match" if not _differs(a, b)
                                         else f"DIFFERS by {_f((a or 0) - (b or 0))}"))
    L.append(f"   Student Aggregated Values units (potential in, test out): applied {_f(sw['sav_applied_units'])}, "
             f"transcribed {_f(sw['sav_transcribed_units'])}")
    L.append(f"   students, every SAV student at the feed's colleges: {sw['students']:,} "
             f"({sw['students_potential']:,} potential; {sw['students'] - sw['students_potential']:,} without them)"
             + (f" vs feed Students {_f(fs.get('students'), 0)}" if fs else ""))
    if stats is not None:
        L.append(f"   headline scoped to the feed: {'yes' if stats.get('feed_scoped') else 'no (no feed college list; every SAV row counts)'}")
        L.append(f"   left out: {stats.get('test_students', 0):,} test student(s), "
                 f"{stats.get('no_college_id_rows', 0):,} row(s) with no college_id")
        ents = stats.get("other_entities") or []
        L.append(f"   other_entity_students (not in the headline): {stats.get('other_entity_students', 0):,}"
                 + (" at " + ", ".join(f"{n or i} ({i}{', ' + kinds[i] if kinds and kinds.get(i) else ''}) {s:,}"
                                       for i, n, s in ents) if ents else ""))
    if feed:
        fc = [c for c in colleges if c["college_id"] in feed]
        diff = [c for c in fc if _differs(c["students"], feed[c["college_id"]].get("students"))]
        missing = sorted(set(feed) - {c["college_id"] for c in colleges} - {0})
        n_feed = len(fc) + len(missing)
        for c in diff:
            L.append(f"       {c['college'] or c['college_id']}: SAV students {c['students']:,} "
                     f"vs feed Students {_f(feed[c['college_id']].get('students'), 0)}")
        ok = not diff and not missing and fs is not None and not _differs(sw["students"], fs.get("students"))
        L.append(f"   students match the feed: {'yes' if ok else 'no'} ({n_feed - len(diff) - len(missing)} of "
                 f"{n_feed} colleges equal; {len(diff) + len(missing)} colleges differ)")
    if summary_ids is not None:
        have = {c["college_id"] for c in colleges}
        fb = sorted(i for i in summary_ids if i and i not in have)
        L.append(f"   colleges whose dash count falls back to map_student_credit (no row tonight): {len(fb)}"
                 + (" (" + ", ".join(str(i) for i in fb) + ")" if fb else ""))
    L.append(f"   JST students: {sw['jst_students']:,}"
             + (f" vs feed MilitaryStudents {_f(fs.get('military_students'), 0)}" if fs else ""))

    def fj(c):
        f = feed.get(c["college_id"]) if feed else None
        return f.get("military_students") if f else None
    by = defaultdict(list)
    for c in colleges:
        by[c["default_credit_status"]].append(c)
    for st in ("set_up", "not_set_up", "unknown"):
        grp = by.get(st, [])
        feed_jst = sum(float(fj(c) or 0) for c in grp)
        L.append(f"   {st}: {len(grp)} colleges, JST {sum(c['jst_students'] for c in grp):,}"
                 + (f" (feed MilitaryStudents {_f(feed_jst, 0)})" if feed else ""))
    nsu = sum(c["default_credit_units"] or 0 for c in by.get("not_set_up", []) + by.get("unknown", []))
    L.append(f"   default_credit_units statewide: {_f(sw['default_credit_units'])}; at not_set_up and unknown "
             f"colleges: {_f(nsu)}")
    flagged = sorted((c for c in colleges if c["no_default_credit"]), key=lambda c: -c["jst_students"])
    L.append(f"   no_default_credit: {len(flagged)} colleges, JST {sum(c['jst_students'] for c in flagged):,}")
    for c in flagged:
        L.append(f"       {c['college'] or c['college_id']}: JST {c['jst_students']:,}"
                 + (f" (feed {_f(fj(c), 0)})" if feed else "") + f" [{c['default_credit_status']}]")
    unk = [c for c in colleges if c["default_credit_status"] == "unknown" and c["jst_students"] > 0]
    if unk:
        L.append(f"   unknown setup with JST > 0 (never flagged): "
                 + ", ".join(f"{c['college'] or c['college_id']} {c['jst_students']}" for c in unk))
    if feed:
        matched = [c for c in colleges if c["college_id"] in feed]
        bad = [c for c in matched if _differs(c["applied_units"], feed[c["college_id"]].get("units"))
               or _differs(c["transcribed_units"], feed[c["college_id"]].get("transcribed_units"))]
        L.append(f"   per-college units (Credit Distribution vs feed): {len(matched) - len(bad)} of {len(matched)} "
                 f"matched colleges agree")
        for c in bad:
            f = feed[c["college_id"]]
            L.append(f"       {c['college'] or c['college_id']}: applied {_f(c['applied_units'])} vs {_f(f.get('units'))}, "
                     f"transcribed {_f(c['transcribed_units'])} vs {_f(f.get('transcribed_units'))}")
        only_feed = sorted(set(feed) - {c["college_id"] for c in colleges} - {0})
        if only_feed:
            L.append("   feed colleges with no report row: "
                     + ", ".join(str(feed[i].get("college") or i) for i in only_feed))
    else:
        L.append("   no feed to compare: report side only (map_feed_vs_report_daily joins it once it lands)")
    return L


# ── Supabase ───────────────────────────────────────────────────────────────

def _detail(e: BaseException) -> str:
    """The error's text; an HTTP error's body is read once and kept on it."""
    if isinstance(e, urllib.error.HTTPError):
        if not hasattr(e, "_dash_body"):
            try:
                e._dash_body = e.read().decode("utf-8", errors="replace")[:400]
            except Exception:
                e._dash_body = ""
        return f"HTTP {e.code} {e._dash_body}".strip()
    if isinstance(e, SystemExit):
        return str(e.code)
    return f"{type(e).__name__}: {e}"


def _missing(e: BaseException) -> bool:
    """A table or function that is not in the database yet."""
    if isinstance(e, urllib.error.HTTPError) and e.code == 404:
        return True
    return any(s in _detail(e) for s in ("PGRST205", "PGRST202", "42P01", "42883", "HTTP 404"))


def upsert(table: str, rows: list, key: str, on_conflict: str = "load_date,college_id") -> int:
    """POST with merge-duplicates on the primary key: a second load of the same
    load_date replaces that night's rows instead of failing or doubling."""
    url = f"{sync.SUPABASE_URL}/rest/v1/{table}?on_conflict={on_conflict}"
    headers = sync._headers(key)
    headers["Prefer"] = "resolution=merge-duplicates,return=minimal"
    req = urllib.request.Request(url, data=json.dumps(rows).encode("utf-8"), headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=180) as resp:
        resp.read()
    return len(rows)


def read_feed(key: str | None, load_date: str) -> tuple[dict, str]:
    """The newest feed on or before load_date: map_dashboard_feed_daily, else the
    committed dashboard_feed_snapshot.json, else nothing."""
    if key:
        try:
            _, raw = sync._request("GET", f"{FEED_TABLE}?select=feed_date&feed_date=lte.{load_date}"
                                          "&order=feed_date.desc&limit=1", key)
            head = json.loads(raw or b"[]")
            if head:
                d = head[0]["feed_date"]
                _, raw = sync._request("GET", f"{FEED_TABLE}?select=college_id,college,sorder,students,units,"
                                              f"transcribed_units,military_students&feed_date=eq.{d}"
                                              "&limit=1000", key)
                feed = normalize_feed(json.loads(raw or b"[]"))
                if feed:
                    same = "" if d == load_date else "; tonight's feed lands with the daily run"
                    return feed, f"{FEED_TABLE} {d}{same}"
        except Exception as e:
            print(f"   feed table not read ({'not in the database yet' if _missing(e) else sync._why(e)})")
    if os.path.exists(FEED_FILE):
        try:
            with open(FEED_FILE, encoding="utf-8") as f:
                snap = json.load(f)
            feed = normalize_feed(snap)
            if feed:
                return feed, f"dashboard_feed_snapshot.json {snap.get('feed_date', '?')}"
        except (OSError, ValueError) as e:
            print(f"   {FEED_FILE} not read ({e})")
    return {}, "no feed"


def _step(name: str, fn):
    """Run one step; on any failure print it and return None. Never raises."""
    try:
        return fn()
    except BaseException as e:  # noqa: BLE001  SystemExit from sync.insert included
        if isinstance(e, KeyboardInterrupt):
            raise
        if isinstance(e, Skip):
            print(f"   {name}: skipped ({e})")
        elif _missing(e):
            print(f"::warning::{name}: not in the database yet; apply kb/supabase_map_dash_reports_daily.sql "
                  "(COBIx). Skipped; the MAP load is unaffected.")
        else:
            why = _detail(e)
            print(f"::warning::{name}: failed ({why}). Skipped; the MAP load is unaffected.")
        return None


def run(report: list, details_rows: list | None, key: str | None, dry_run: bool = False,
        load_date: str | None = None) -> dict:
    """Parse, store and log the two reports. Never raises; returns what happened."""
    load_date = load_date or load_date_pt()
    done = {"load_date": load_date, "cd": None, "sav_promoted": False, "snapshot": None}
    print(f"\n── Dash reports (load_date {load_date}, Pacific) ──")
    cd = _step("Credit Distribution", lambda: parse_credit_distribution(report))
    if cd is None:
        return done
    cd_rows, cd_stats = cd
    print(f"   {CD_VIEW}: {len(cd_rows):,} colleges"
          + (f"; {len(cd_stats['no_college_id'])} row(s) with no CollegeID kept out: "
             f"{', '.join(cd_stats['no_college_id'])}" if cd_stats["no_college_id"] else ""))
    ids = {_norm(r["college"]): r["college_id"] for r in cd_rows if r.get("college")}
    sav = _step("Student Aggregated Values", lambda: parse_student_aggregated(report, ids))
    sav_rows, sav_stats = sav if sav else ([], {})
    if sav:
        print(f"   {SAV_VIEW}: {sav_stats['parsed']:,} rows, {sav_stats['distinct_students']:,} students"
              + (f"; {sum(sav_stats['unresolved_colleges'].values()):,} row(s) at a college Credit Distribution "
                 f"does not name, kept with no college_id: {sav_stats['unresolved_colleges']}"
                 if sav_stats["unresolved_colleges"] else "")
              + (f"; {sav_stats['rows_without_key']:,} row(s) with no student id, "
                 + ("each counted as one student" if sav_stats["rows_without_key"] <= MAX_BLANK_IDS else
                    f"more than {MAX_BLANK_IDS}, left without a key")
                 if sav_stats["rows_without_key"] else "")
              + (f"; absent: {sav_stats['absent_optional']}" if sav_stats["absent_optional"] else ""))
    # The feed is read first: its college list scopes the headline students (#4308 item 2).
    feed, label = ({}, "no feed")
    if sav:
        feed, label = _step("feed read", lambda: read_feed(None if dry_run else key, load_date)) or ({}, "no feed")
    snap_stats: dict = {}
    snapshot = (compute_snapshot(cd_rows, sav_rows, details_rows or [], load_date,
                                 feed_ids=[i for i in feed if i != 0] or None, stats=snap_stats)
                if sav else None)
    done["snapshot"] = snapshot
    done["snapshot_stats"] = snap_stats

    stored = {"cd": False, "sav": False, "totals": False}
    if not dry_run and key:
        cd_rows_out = cd_table_rows(cd_rows, load_date)
        stored["cd"] = _step(CD_TABLE, lambda: upsert(CD_TABLE, cd_rows_out, key)) is not None
        if stored["cd"]:
            print(f"   {CD_TABLE}: {len(cd_rows_out):,} rows upserted for {load_date}")
        if sav:
            def sav_load():
                sync._request("POST", CLEAR_RPC, key, {}, timeout=300)
                out = [dict(r, load_date=load_date) for r in sav_rows]
                n = sync.insert(SAV_STAGING, out, key)
                sync.verify_staging({SAV_STAGING: n}, key)
                _, raw = sync._request("POST", PROMOTE_RPC, key,
                                       {"p_load_date": load_date, "p_expected": n,
                                        "p_data_count": sav_stats.get("data_count")
                                        if isinstance(sav_stats.get("data_count"), int) else None},
                                       timeout=600)
                return json.loads(raw or b"{}")
            rep = _step(SAV_TABLE, sav_load)
            if rep:
                stored["sav"] = True
                print(f"   {SAV_TABLE}: {rep.get('rows', {}).get('was')} -> {rep.get('rows', {}).get('now')} rows, "
                      f"{rep.get('students', {}).get('now')} students")
        if stored["sav"] and snapshot:
            stored["totals"] = _step(TOTALS_TABLE, lambda: upsert(TOTALS_TABLE, snapshot, key)) is not None
            if stored["totals"]:
                print(f"   {TOTALS_TABLE}: {len(snapshot):,} rows upserted for {load_date}")
        elif snapshot:
            print(f"   {TOTALS_TABLE}: NOT stored tonight ({SAV_TABLE} did not promote); the dash chip holds")
    elif dry_run:
        print("   --dry-run: nothing written")
    done["stored"] = stored
    done["cd"] = cd_rows

    if snapshot:
        kinds = (_step("map_colleges read", lambda: read_entity_kinds(key)) if key and not dry_run else None) or {}
        summary_ids = (_step("map_college_credit_summary read", lambda: read_summary_ids(key))
                       if key and not dry_run else None)
        for line in report_lines(snapshot, feed, label, stats=snap_stats, kinds=kinds, summary_ids=summary_ids):
            print(line)
    return done


def read_summary_ids(key: str) -> set:
    """The college_ids map_college_credit_summary publishes, to name the ones with no dash row."""
    _, raw = sync._request("GET", "map_college_credit_summary?select=college_id&limit=1000", key)
    return {int(r["college_id"]) for r in json.loads(raw or b"[]") if r.get("college_id") is not None}


def read_entity_kinds(key: str) -> dict:
    """{college_id: entity_kind} from map_colleges, to name the entities outside the headline."""
    _, raw = sync._request("GET", "map_colleges?select=college_id,entity_kind&limit=1000", key)
    return {int(r["college_id"]): r.get("entity_kind") or "unclassified" for r in json.loads(raw or b"[]")}
