#!/usr/bin/env python3
"""fetch_dashboard_feed.py: the MAP dashboard feed kept whole (dash source fix 1, 2026-12-06).

Offline, from the real reply saved 2026-12-06 about 16:10 UTC
(tests/fixtures/dashboard_feed_potential_savings_20261206.json: 118 rows, 29 fields each).

Guards the failure modes the spec names:
  1. A field dropped or rounded on the way to the file: all 29 survive, as received, for every college.
  2. A college row lost or doubled: the 116 college rows add exactly to ALL COLLEGES on Students, Units,
     TranscribedUnits, MilitaryStudents, NonMilitaryStudents and AprenticeStudents. The populations overlap,
     so nothing here asserts Military + Workforce equals Units.
  3. A malformed reply overwriting the prior file: it keeps the file and the script exits 0.
  4. kpi_history's existing keys, and the trends card that shows their deltas, changed by the six new keys.
  5. live_metrics.json, CPL_Dashboard.html and index.html touched by the step.
And the table: the SQL's columns match the code's map, anon gets no grant, a missing table skips.

Run from the repo root: python3 tests/dashboard_feed_test.py
"""
import copy
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.error
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import fetch_dashboard_feed as fd  # noqa: E402

FIXTURE = os.path.join(ROOT, "tests", "fixtures", "dashboard_feed_potential_savings_20261206.json")
NOW = datetime(2026, 12, 6, 16, 10, tzinfo=timezone.utc)
results = []


def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ((" — " + str(detail)) if (detail and not cond) else ""))


def sha(path):
    with open(path, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()


with open(FIXTURE, encoding="utf-8") as f:
    ROWS = json.load(f)
GUARDED = [os.path.join(ROOT, p) for p in ("live_metrics.json", "CPL_Dashboard.html", "index.html", "kpi_history.json")]
before = {p: sha(p) for p in GUARDED}

# ── 1. Every field survives, as received ─────────────────────────────
snap = fd.build_snapshot(copy.deepcopy(ROWS), NOW)
src_colleges = [r for r in ROWS if r["Sorder"] == 2]
check("fixture: 118 rows of 29 fields, 116 colleges", len(ROWS) == 118 and all(len(r) == 29 for r in ROWS)
      and len(src_colleges) == 116)
check("snapshot: 116 college rows, each with all 29 fields, equal to the reply (nothing rounded or added)",
      snap["college_count"] == 116 and snap["colleges"] == src_colleges
      and all(len(r) == 29 for r in snap["colleges"]))
check("snapshot: the ALL COLLEGES and Count rows are kept as received, under their own keys",
      snap["all_colleges"] == ROWS[1] and snap["count_row"] == ROWS[0]
      and snap["count_row"]["College"] == "Count" and snap["count_row"]["Sorder"] == -1)
check("snapshot: feed_date is the America/Los_Angeles date; scraped_at is UTC",
      snap["feed_date"] == "2026-12-06" and snap["scraped_at"].startswith("2026-12-06T16:10:00"))
late = fd.build_snapshot(ROWS, datetime(2026, 12, 7, 6, 18, tzinfo=timezone.utc))
check("snapshot: a 06:18 UTC run dates to the Pacific day before", late["feed_date"] == "2026-12-06")
named = {"CollegeID", "MilitaryCredits", "NonMilitaryCredits", "ApprenticeshipCredits", "TranscribedMilitaryUnits",
         "TranscribedNonMilitaryUnits", "TranscribedApprenticeshipUnits", "AreaCredits", "CourseCredits",
         "ElectiveCredits", "EnrolledMilitaryStudents", "VeteransWithJSTs"}
check("snapshot: the fields the spec names are on every college row", all(named <= set(r) for r in snap["colleges"]))

# ── 2. The college rows add to ALL COLLEGES; the populations overlap ──
allc = snap["all_colleges"]
for field in ("Students", "Units", "TranscribedUnits", "MilitaryStudents", "NonMilitaryStudents", "AprenticeStudents"):
    total = sum(r[field] for r in snap["colleges"])
    check(f"sum: the 116 colleges add to ALL COLLEGES on {field}", round(total, 2) == round(allc[field], 2),
          (total, allc[field]))
check("statewide units as received: Military 151950 / Workforce (NonMilitary) 153002.25 / Apprentice 11868.7",
      (allc["MilitaryCredits"], allc["NonMilitaryCredits"], allc["ApprenticeshipCredits"]) == (151950, 153002.25, 11868.7))
above = [sum(1 for r in snap["colleges"] if r[f] > 0)
         for f in ("MilitaryCredits", "NonMilitaryCredits", "ApprenticeshipCredits")]
check("colleges above 0: Military 93 / Workforce 33 / Apprentice 12", above == [93, 33, 12], above)

# ── kpi keys, the table rows and the SQL ─────────────────────────────
kv = fd.kpi_unit_values(snap)
check("kpi: the six new keys, from ALL COLLEGES, to one decimal", kv == {
    "units_military": 151950.0, "units_workforce": 153002.2, "units_apprentice": 11868.7,
    "transcribed_units_military": 17090.0, "transcribed_units_workforce": 71848.6,
    "transcribed_units_apprentice": 6109.5}, kv)
rows = fd.supabase_rows(snap)
ids = [r["college_id"] for r in rows]
check("table rows: ALL COLLEGES as college_id 0 once, then 116 colleges, no Count row",
      len(rows) == 117 and ids.count(0) == 1 and rows[0]["college"] == "ALL COLLEGES" and len(set(ids)) == 117)
check("table rows: values as received (Pierce's NonMilitaryCredits)",
      next(r for r in rows if r["college_id"] == 72)["non_military_credits"] == 36984)
numeric = [k for k, v in ROWS[2].items() if k not in ("College", "CollegeID", "Slug")]
check("table rows: every numeric feed field has a column", sorted(numeric) == sorted(fd.NUMERIC_COLUMNS))
with open(os.path.join(ROOT, "kb", "supabase_map_dashboard_feed_daily.sql"), encoding="utf-8") as f:
    sql = f.read()
body = sql.split("create table if not exists public.map_dashboard_feed_daily (", 1)[1].split("primary key", 1)[0]
cols = re.findall(r"^\s+([a-z_]+)\s+\w", body, re.M)
check("SQL: the table's columns are the base four plus NUMERIC_COLUMNS",
      cols == ["feed_date", "scraped_at", "college_id", "college"] + list(fd.NUMERIC_COLUMNS.values()), cols)
check("SQL: primary key (feed_date, college_id), RLS on, a reviewer-only select policy",
      "primary key (feed_date, college_id)" in sql and "enable row level security" in sql
      and "to authenticated\n  using (public.is_allowed_reviewer())" in sql)
grants = re.findall(r"^grant .*$", sql, re.M)
check("SQL: revoked from public, anon and authenticated; no grant to anon or public",
      "revoke all on public.map_dashboard_feed_daily from public, anon, authenticated;" in sql
      and not any(re.search(r"\b(anon|public)\s*;", g) for g in grants), grants)


class FakeHTTP:
    def __init__(self, code=None, body=b""):
        self.code, self.body, self.seen = code, body, []

    def __call__(self, req, timeout=0):
        self.seen.append(req)
        if self.code:
            raise urllib.error.HTTPError(req.full_url, self.code, "x", {}, __import__("io").BytesIO(self.body))
        return __import__("io").BytesIO(b"")


ok = FakeHTTP()
check("upsert: one POST, merge-duplicates on (feed_date, college_id)",
      fd.upsert(snap, "k", ok) == "written" and len(ok.seen) == 1
      and ok.seen[0].full_url.endswith("/rest/v1/map_dashboard_feed_daily?on_conflict=feed_date,college_id")
      and "resolution=merge-duplicates" in ok.seen[0].get_header("Prefer"))
check("upsert: a missing table (404) is logged and skipped", fd.upsert(snap, "k", FakeHTTP(404)) == "no-table")
check("upsert: a missing table (42P01) is logged and skipped",
      fd.upsert(snap, "k", FakeHTTP(400, b'{"code":"42P01"}')) == "no-table")
check("upsert: another error fails soft", fd.upsert(snap, "k", FakeHTTP(500)) == "failed")
check("upsert: no key, no call", fd.upsert(snap, "", ok) == "no-key" and len(ok.seen) == 1)

# ── The catalog-year cut: four GETs, each soft ───────────────────────
calls, pauses = [], []


def fake_get(url):
    calls.append(url)
    if url.endswith("catalogyear=11"):
        raise urllib.error.URLError("down")
    return copy.deepcopy(ROWS)


with tempfile.TemporaryDirectory() as t:
    out = os.path.join(t, "dashboard_feed_snapshot.json")
    s2 = fd.run(out, get=fake_get, now=NOW, pause=pauses.append, do_upsert=False)
    with open(out, encoding="utf-8") as f:
        written = json.load(f)
check("cut: one feed GET then four catalog-year GETs by ID, three seconds apart",
      [c.rsplit("=", 1)[-1] for c in calls[1:]] == ["10", "11", "12", "13"] and pauses == [3, 3, 3])
check("cut: a failed year is skipped, the rest kept, Pierce and Chaffey only",
      sorted(written["catalog_year_cut"]) == ["10", "12", "13"]
      and sorted(r["CollegeID"] for r in written["catalog_year_cut"]["13"]["colleges"]) == [9, 72]
      and written["catalog_year_cut"]["13"]["catalog_year"] == "2026-2027")
check("run: the written file holds the snapshot", written["colleges"] == src_colleges and s2 is not None)

# ── 3. A malformed reply keeps the old file, and the script exits 0 ──
with tempfile.TemporaryDirectory() as t:
    out = os.path.join(t, "dashboard_feed_snapshot.json")
    with open(out, "w", encoding="utf-8") as f:
        f.write('{"prior": true}\n')
    prior = sha(out)
    for label, reply in (("an error object", {"error": "x"}), ("an empty list", []),
                         ("no ALL COLLEGES row", [r for r in ROWS if r["Sorder"] != 1]),
                         ("no college rows", ROWS[:2]), ("a non-object row", ROWS + ["x"])):
        r = fd.run(out, get=lambda url, reply=reply: reply, now=NOW, pause=lambda s: None, do_upsert=False)
        check(f"malformed ({label}): prior file kept", r is None and sha(out) == prior)

    def boom(url):
        raise urllib.error.URLError("unreachable")

    check("unreachable: prior file kept", fd.run(out, get=boom, now=NOW, do_upsert=False) is None and sha(out) == prior)
    bad = os.path.join(t, "bad.json")
    for text in ("not json", '{"error": "x"}'):
        with open(bad, "w", encoding="utf-8") as f:
            f.write(text)
        env = {k: v for k, v in os.environ.items() if k != "SUPABASE_SERVICE_KEY"}
        env["DASHBOARD_FEED_API_URL"] = "file://" + bad
        p = subprocess.run([sys.executable, os.path.join(ROOT, "fetch_dashboard_feed.py"), "--output", out,
                            "--no-upsert"], cwd=t, env=env, capture_output=True, text=True, timeout=60)
        check(f"script on {text!r}: exits 0 and keeps the prior file", p.returncode == 0 and sha(out) == prior,
              p.stdout[-300:] + p.stderr[-300:])

# ── 4. kpi_history: existing keys and the trends card unchanged ──────
import excel_to_dashboard as gen  # noqa: E402

with open(os.path.join(ROOT, "live_metrics.json"), encoding="utf-8") as f:
    LIVE = json.load(f)
with open(os.path.join(ROOT, "kpi_history.json"), encoding="utf-8") as f:
    # The days before the pinned "today" (2026-12-06): the committed file has carried that day, with the new keys,
    # since the daily run of 2026-12-07, and a fixture that already holds them proves nothing about adding them.
    HIST = [e for e in json.load(f) if e["date"] < "2026-12-06"]
EXHIBITS = {"total_credit_recs": 17796, "common_titles": 2633, "unique_exhibits": 3026, "articulation_colleges": 103,
            "ccc_collaborative": {"common_titles": 159, "unique_exhibits": 159, "adopting_colleges": 69}}


def logged(feed_path):
    with tempfile.TemporaryDirectory() as t:
        hist = os.path.join(t, "kpi_history.json")
        with open(hist, "w", encoding="utf-8") as f:
            json.dump(HIST, f)
        saved = (gen.HISTORY_FILE, gen.DASHBOARD_FEED_FILE, gen._committed_history_length, gen._now_pt)
        gen.HISTORY_FILE, gen.DASHBOARD_FEED_FILE = hist, feed_path
        gen._committed_history_length = lambda p: None
        gen._now_pt = lambda: datetime(2026, 12, 6, 8, 10)
        try:
            return gen.log_daily_snapshot(LIVE, EXHIBITS)
        finally:
            gen.HISTORY_FILE, gen.DASHBOARD_FEED_FILE, gen._committed_history_length, gen._now_pt = saved


with tempfile.TemporaryDirectory() as t:
    feed = os.path.join(t, "dashboard_feed_snapshot.json")
    fd.write_atomic(snap, feed)
    with_feed = logged(feed)
    without = logged(os.path.join(t, "absent.json"))
    stale = copy.deepcopy(snap)
    stale["feed_date"] = "2026-12-05"
    fd.write_atomic(stale, feed)
    with_stale = logged(feed)
today_w = next(e for e in with_feed if e["date"] == "2026-12-06")
today_o = next(e for e in without if e["date"] == "2026-12-06")
new_keys = set(fd.KPI_UNIT_KEYS)
check("kpi_history: today's entry gains exactly the six new keys, to one decimal",
      set(today_w) - set(today_o) == new_keys and {k: today_w[k] for k in new_keys} == kv)
check("kpi_history: every existing key holds the same value with or without the feed",
      {k: v for k, v in today_w.items() if k not in new_keys} == today_o)
check("kpi_history: the new keys come after every existing key", list(today_w)[:len(today_o)] == list(today_o))
check("kpi_history: no new key repurposes an existing one", not (new_keys & set(HIST[-1])))
check("kpi_history: earlier days are untouched", [e for e in with_feed if e["date"] != "2026-12-06"]
      == [e for e in HIST if e["date"] != "2026-12-06"])
check("kpi_history: a stale snapshot (a failed fetch's kept file) records nothing",
      next(e for e in with_stale if e["date"] == "2026-12-06") == today_o)
check("trends card: the 1d/7d/30d deltas render the same with or without the new keys",
      gen.render_kpi_history_card(with_feed) == gen.render_kpi_history_card(without))

# ── 5. The committed files the step must not touch ───────────────────
check("live_metrics.json, CPL_Dashboard.html, index.html and kpi_history.json byte-identical after the run",
      {p: sha(p) for p in GUARDED} == before)

print("\n%d checks, %d failed" % (len(results), results.count(False)))
sys.exit(0 if all(results) else 1)
