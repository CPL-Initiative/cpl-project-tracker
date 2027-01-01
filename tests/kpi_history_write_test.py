#!/usr/bin/env python3
"""kpi_history.json cannot be wiped by a bad read (COBIx security round 1, item 11).

Guards the failure mode in `_write_kpi_history`: before 2026-11-07 a parse error
became `history = []`, today was appended, and one entry was written over the
record and committed by the cron. Rule 3's gap guard cannot catch a history with
no past.

  1. A file that does not parse stops the write and leaves the file unchanged.
  2. A file holding a non-list stops the write.
  3. A history shorter than the committed one by more than a day is refused.
  4. A normal run replaces today's entry, keeps the rest, sorts by date, and
     leaves no .tmp file behind.
  5. The committed length is read from git HEAD, so the floor works on the runner.

Imports the generator (openpyxl). Run from the repo root:

    python3 tests/kpi_history_write_test.py
"""
import json
import os
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import excel_to_dashboard as gen

failures = []


def check(label, ok):
    print(("PASS  " if ok else "FAIL  ") + label)
    if not ok:
        failures.append(label)


def raises(fn):
    try:
        fn()
    except gen.KpiHistoryError:
        return True
    return False


snap = {"date": "2026-11-07", "students": 5}
d = tempfile.mkdtemp()
path = os.path.join(d, "kpi_history.json")

# 1. Corrupt file: stop, file untouched.
with open(path, "w") as f:
    f.write('[{"date": "2026-11-05"}, {"date": "2026-11-0')
check("corrupt file raises", raises(lambda: gen._write_kpi_history(path, snap, None)))
check("corrupt file left unchanged", open(path).read().endswith('"2026-11-0'))

# 2. Non-list.
with open(path, "w") as f:
    json.dump({"date": "2026-11-05"}, f)
check("non-list raises", raises(lambda: gen._write_kpi_history(path, snap, None)))

# 3. Sanity floor against the committed length.
with open(path, "w") as f:
    json.dump([], f)
check("empty file under a committed 300 raises",
      raises(lambda: gen._write_kpi_history(path, snap, 300)))
check("refused write leaves file unchanged", json.load(open(path)) == [])
os.remove(path)
check("missing file under a committed 300 raises",
      raises(lambda: gen._write_kpi_history(path, snap, 300)))
check("first-ever file with no committed copy writes", gen._write_kpi_history(path, snap, None) == [snap])

# 4. Normal run.
prior = [{"date": "2026-11-06", "students": 4}, {"date": "2026-11-05", "students": 3},
         {"date": "2026-11-07", "students": 1}]
with open(path, "w") as f:
    json.dump(prior, f)
out = gen._write_kpi_history(path, snap, 3)
check("today replaced, history sorted", [e["date"] for e in out] == ["2026-11-05", "2026-11-06", "2026-11-07"]
      and out[-1]["students"] == 5)
check("file on disk matches", json.load(open(path)) == out)
check("no .tmp left behind", not os.path.exists(path + ".tmp"))
check("one short of committed is allowed (a dropped day)", len(gen._write_kpi_history(path, snap, 4)) == 3)

# 6. An entry takes the day its figures were scraped. January 1, 2027: a build scraped at 11:57 PM PT on December 31 and
#    wrote at 12:02 AM, so January 1 held December 31's figures, short of the six population keys, and December 31 had none.
at = lambda *a: gen.datetime(*a)
day = lambda scraped, now: gen._snapshot_day({"scraped_at": scraped}, now)
check("scraped before midnight, written after it: the day of the scrape",
      day("2027-01-01T07:57:58.973Z", at(2027, 1, 1, 0, 2)) == "2026-12-31")
check("scraped and written on one day: that day", day("2027-01-01T07:10:00Z", at(2026, 12, 31, 23, 20)) == "2026-12-31")
check("in summer the day is Pacific too", day("2026-07-02T06:30:00+00:00", at(2026, 7, 2, 0, 5)) == "2026-07-01")
check("a file a failed scrape kept is today's entry, as before", day("2026-12-30T07:15:00Z", at(2026, 12, 31, 23, 20)) == "2026-12-31")
check("no scrape time, or one not readable: today", {day(None, at(2027, 1, 1, 9, 0)), day("soon", at(2027, 1, 1, 9, 0)),
      gen._snapshot_day(None, at(2027, 1, 1, 9, 0))} == {"2027-01-01"})
src = open(gen.__file__, encoding="utf-8").read()
check("the daily entry asks for that day", "today = _snapshot_day(live_data)" in src[src.index("def log_daily_snapshot("):][:600])

# 7. The "as of" a page prints is that Pacific day too: the nightly build scrapes about 10:15 PM PT, tomorrow in UTC.
check("the day of a scrape is Pacific", gen._scrape_day({"scraped_at": "2027-01-01T06:15:00.123Z"}) == "2026-12-31")
check("a scrape time with no zone is UTC", gen._scrape_day({"scraped_at": "2027-01-01T06:15:00"}) == "2026-12-31")
check("no scrape, no day", [gen._scrape_day(x) for x in (None, {}, {"scraped_at": ""})] == ["", "", ""])
check("no page cuts a scrape's UTC day", '"scraped_at", "")[:10]' not in src and 'live_data["scraped_at"])[:10]' not in src)
sys.path.insert(0, os.path.join(os.path.dirname(gen.__file__), "scripts", "innovation_showcase"))
import build as showcase  # noqa: E402
check("the Innovation Showcase prints that day, and a plain date as it stands",
      [showcase.day("2027-01-01T07:57:58.973Z"), showcase.day("2026-08-08")] == ["Dec 31, 2026", "Aug 8, 2026"])

# 5. The committed history is readable from git HEAD.
n = gen._committed_history_length(gen.HISTORY_FILE)
check(f"committed kpi_history.json length read from git ({n})", isinstance(n, int) and n > 30)

if failures:
    print(f"\n{len(failures)} failure(s)")
    sys.exit(1)
print("\nall passed")
