#!/usr/bin/env python3
"""_build_front_week.py: *This week in the colleges*, for COBI's new front end.

Reads each college's three figures (students served, units of credit applied, units transcribed) from the page the
daily run has just built (window.COLLEGE_ACTIVITY_DATA in CPL_Dashboard.html), keeps one reading a day, and writes what
moved in the last week.

  kb/status/front_week_days.json   the nine newest days read, each college's three figures; an input, no page reads it
  kb/status/front_week.json        the week: the two dates, the colleges that rose most, how many moved; the page reads it

THE DAY is the reading's own Pacific date (CPL_DATA.data_as_of), and a day's latest reading stands, which is how
kpi_history.json dates its rows, so the week and the 7-day figures agree. The latest is judged by the page's own time,
never by the order the pages are read in: a page saved in the morning cannot replace the evening's. No clock is read:
the same page writes the same bytes, and a run whose scrape fell back adds no day.

THE WEEK compares the newest day with the nearest kept day at least seven days back, and carries both dates. Nine
readings are kept, not nine calendar days, so a day no run finished only moves that date further back.

SMALL COUNTS (the k = 10 rule for student figures): a college with one to nine students is written as three nulls when
the file is written, never hidden later. Its rise is never named; when it reaches ten it is listed under `reached`
with today's total, and it counts among the colleges that moved. A rise under ten is counted, never named.

A LOAD is a one-week rise of more than 5,000 units that at least doubles the college's total: records that arrived
together, which may be years of work. It counts as a move and is printed here, and no page calls it a week's work.

Usage, from the repo root:
  python3 kb/_build_front_week.py [--page PATH ...] [--root DIR] [--check]

--page reads other copies of the page (this is how the files were seeded, from the page's own history).
--check writes nothing: it fails when the week is not what the kept days give, or the kept days are malformed.
"""
import argparse
import datetime as dt
import json
import math
import os
import re
import sys

PAGE = "CPL_Dashboard.html"
DAYS = "kb/status/front_week_days.json"
WEEK = "kb/status/front_week.json"
KEEP = 9        # readings kept
BACK = 7        # days the comparison goes back, at least
SMALL = 10      # a student count under this is never written, and a rise under this is never named
LOAD = 5000     # units; see A LOAD above
NAMED = 3       # colleges listed for each figure, at most
STAMP = "%B %d, %Y at %I:%M %p PT"     # how the page states when it was read
FIELDS = (("students", "students"), ("applied", "eligible_units"), ("transcribed", "transcribed_units"))
ABOUT = ("Each college's students served, units applied and units transcribed, one reading a day. Three nulls stand for "
         "a college with one to nine students. Written by kb/_build_front_week.py on the daily run.")


def whole(v):
    """A figure as a whole number; None when it is missing or withheld ("<2")."""
    if isinstance(v, str):
        v = v.replace(",", "").strip()
        if not re.fullmatch(r"-?\d+(\.\d+)?", v):
            return None
        v = float(v)
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v):
        return None
    return int(math.floor(v + 0.5))


def read_page(path):
    """(the reading's day, its time as the page states it, {college: [students, applied, transcribed]})."""
    with open(path, encoding="utf-8") as f:
        text = f.read()
    stamp = re.search(r'"data_as_of":\s*"([^"]+)"', text)
    if not stamp:
        raise ValueError("%s: no data_as_of" % path)
    day = dt.datetime.strptime(stamp.group(1), STAMP).date().isoformat()
    at = text.find("window.COLLEGE_ACTIVITY_DATA")
    at = text.find("[", at) if at >= 0 else -1
    if at < 0:
        raise ValueError("%s: no COLLEGE_ACTIVITY_DATA" % path)
    rows, _ = json.JSONDecoder().raw_decode(text, at)
    out = {}
    for r in rows:
        name = str(r.get("college") or "").strip()
        if not name:
            continue
        figures = [whole(r.get(key)) for _, key in FIELDS]
        if figures[0] is None or 0 < figures[0] < SMALL:
            figures = [None, None, None]
        out[name] = figures
    if len(out) < 50:
        raise ValueError("%s: only %d colleges, so the page's list did not read" % (path, len(out)))
    return day, stamp.group(1), out


def keep(days, day, as_of, colleges):
    """The kept days with this reading in: one a day, its latest, and the newest KEEP of them."""
    out = dict(days)
    if day not in out or dt.datetime.strptime(as_of, STAMP) >= dt.datetime.strptime(out[day]["as_of"], STAMP):
        out[day] = {"as_of": as_of, "colleges": {c: colleges[c] for c in sorted(colleges)}}
    return {d: out[d] for d in sorted(out)[-KEEP:]}


def week(days, say=lambda line: None):
    """The week the kept days give. `since` is null when no kept day stands seven days back: the page then says nothing."""
    order = sorted(days)
    if not order:
        return {"as_of": None, "since": None}
    new = order[-1]
    floor = (dt.date.fromisoformat(new) - dt.timedelta(days=BACK)).isoformat()
    back = [d for d in order if d <= floor]
    if not back:
        return {"as_of": new, "since": None}
    old = back[-1]
    was, now = days[old]["colleges"], days[new]["colleges"]
    rise, moved, reached = {name: [] for name, _ in FIELDS}, set(), []
    for college in sorted(now):
        if college not in was or now[college][0] is None:
            continue
        if was[college][0] is None:
            moved.add(college)
            reached.append([college, now[college][0]])
            continue
        for i, (name, _) in enumerate(FIELDS):
            a, b = was[college][i], now[college][i]
            if a is None or b is None or b <= a:
                continue
            moved.add(college)
            if b - a < SMALL:
                continue
            if name != "students" and b - a > LOAD and b >= 2 * a:
                say("not named, a load: %s, %s units %s" % (college, format(b - a, ","), name))
                continue
            rise[name].append([college, b - a])
    top = lambda rows: sorted(rows, key=lambda r: (-r[1], r[0]))[:NAMED]  # noqa: E731
    out = {"as_of": new, "since": old, "moved": len(moved)}
    out.update({name: top(rise[name]) for name, _ in FIELDS})
    out["reached"] = top(reached)
    return out


def problems(days):
    out = []
    if list(days) != sorted(days):
        out.append("the days are not in order")
    if len(days) > KEEP:
        out.append("%d days kept, %d at most" % (len(days), KEEP))
    for d, row in days.items():
        for college, v in row["colleges"].items():
            ok = isinstance(v, list) and len(v) == 3 and (v == [None] * 3 or (isinstance(v[0], int) and all(
                x is None or isinstance(x, int) for x in v[1:])))
            if not ok:
                out.append("%s, %s: not three whole numbers or three nulls" % (d, college))
            elif v[0] is not None and 0 < v[0] < SMALL:
                out.append("%s, %s: a student count under %d is written out" % (d, college, SMALL))
    return out


def days_text(days):
    """One line a day, so a day's commit changes two lines."""
    lines = ["  %s: %s" % (json.dumps(d), json.dumps(days[d], ensure_ascii=False, separators=(",", ":"))) for d in sorted(days)]
    return '{\n "about": %s,\n "days": {\n%s\n }\n}\n' % (json.dumps(ABOUT), ",\n".join(lines))


def week_text(w):
    """One line a figure."""
    return "{\n" + ",\n".join(" %s: %s" % (json.dumps(k), json.dumps(v, ensure_ascii=False)) for k, v in w.items()) + "\n}\n"


def load_days(root):
    path = os.path.join(root, DAYS)
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as f:
        return json.load(f)["days"]


def main(argv=None):
    ap = argparse.ArgumentParser(description="This week in the colleges, from the page the daily run built.")
    ap.add_argument("--root", default=".")
    ap.add_argument("--page", nargs="+", help="copies of the page to read (default: %s)" % PAGE)
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    days = load_days(a.root)
    if a.check:
        bad = problems(days)
        path = os.path.join(a.root, WEEK)
        have = open(path, encoding="utf-8").read() if os.path.exists(path) else ""
        if have != week_text(week(days)):
            bad.append("%s is not what %s gives; run python3 kb/_build_front_week.py" % (WEEK, DAYS))
        for line in bad:
            print(line)
        return 1 if bad else 0
    for page in a.page or [os.path.join(a.root, PAGE)]:
        days = keep(days, *read_page(page))
    w = week(days, print)
    bad = problems(days)
    if bad:
        raise ValueError("; ".join(bad[:3]))
    for rel, text in ((DAYS, days_text(days)), (WEEK, week_text(w))):
        with open(os.path.join(a.root, rel), "w", encoding="utf-8") as f:
            f.write(text)
    print("%d days kept, %s to %s; the week since %s: %s colleges moved" % (
        len(days), min(days), max(days), w["since"] or "(no day seven days back yet)", w.get("moved", "none counted, so no")))
    return 0


if __name__ == "__main__":
    sys.exit(main())
