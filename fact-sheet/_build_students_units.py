#!/usr/bin/env python3
"""Build the "CPL headcount in MAP and units in detail" section of the Fact Sheet from real counts.

    python3 fact-sheet/_build_students_units.py

Reads (all committed, all aggregate):
  ../kpi_history.json       statewide daily snapshots (Table 1: today, last 30 days, since Aug 8)
  ../live_metrics.json      MAP's own dashboard feed (today's headline students and units)
  students_units.json       counts by CPL type, by mode of learning and by college, taken from
                            View_CreditDistributionByCollege_APIDataset (units) and the MAP feed /
                            View_StudentAggregatedValues_APIDataset (students). It never holds a
                            map_student_credit sum, a student row or a staff contact.
and rewrites the block between the students-units markers in index.html (idempotent). Counts under
10 students are shown as <10 and their units as a dash. Nothing here names a college outside a
table body. Last activity is the most recent Uploaded Date in View_StudentAggregatedValues_APIDataset
(test and potential-student records excluded). "First added since Aug 8" by college is a gross inflow
(students with an Uploaded Date on or after Aug 8 and their applied units), not the net change on the
cards: kpi_history.json is statewide only and map_dashboard_feed_daily does not reach back to Aug 8.
students_units.json holds no student count from 1 to 9: a college under 10 students carries no counts (null), and a
first-added count from 1 to 9 is null with its applied units (flagged new_students_under_10).
"""
import datetime as dt
import html
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent
REPO = ROOT.parent
INDEX = ROOT / "index.html"
e = html.escape
BASELINE = "2026-08-08"
START = "<!-- students-units:start -->"
END = "<!-- students-units:end -->"
K = 10  # small-cell floor: counts of 1 to 9 students are suppressed

def parts(c):
    """A cell is a string, or (html, cls), or (html, cls, sort_key)."""
    if isinstance(c, tuple):
        if len(c) == 3:
            return c[0], c[1], c[2]
        return c[0], c[1], None
    return c, "", None

def table(title, caption, heads, rows, kind="", total=None, src="", note="", tid="",
          sortable=False, preview=None, default_sort=None, extra_note="", wrap_class="", nosort=()):
    """heads: list of (label, cls). rows: list of (first_cell_html, [cells], row_cls, sub).
       cells: str or (html, cls) or (html, cls, sort_key).
       default_sort: (column_index, direction) with direction -1 descending, +1 ascending."""
    out = []
    # One .tbl-wrap holds the title, table, show-all control, note and source line, so the
    # Curate hide button and the Word/print `.fs-ov-hidden` suppression take the whole unit.
    long_cls = " fs-dash-long" if preview else ""
    out.append(f'<div class="tbl-wrap fs-dash-unit{long_cls}{(" " + wrap_class) if wrap_class else ""}">')
    out.append(f'<h3 class="fs-dash-title" id="{tid}">{e(title)}</h3>')
    tbl_cls = "data fs-dash fs-stack"
    if kind:
        tbl_cls += " " + kind
    if sortable:
        tbl_cls += " fs-sortable"
    attrs = f' class="{tbl_cls}" role="table"'
    if preview:
        attrs += f' data-preview="{int(preview)}" data-expanded="0"'
    if default_sort:
        attrs += f' data-sort-col="{default_sort[0]}" data-sort-dir="{default_sort[1]}"'
    body_id = f'{tid}-body' if tid else ""
    out.append(f'<table{attrs}>')
    out.append(f'<caption class="sr-only">{e(caption)}</caption>')
    out.append('<thead role="rowgroup"><tr role="row">')
    for i, (h, c) in enumerate(heads):
        cls = f' class="{c}"' if c else ""
        # Headers are always centered; the first column and .txt body cells stay left.
        sort_now = default_sort and i == default_sort[0]
        aria = ""
        can_sort = sortable and i not in nosort
        if can_sort:
            aria = ' aria-sort="' + ("descending" if (sort_now and default_sort[1] < 0) else "ascending" if sort_now else "none") + '"'
        out.append(f'<th scope="col" role="columnheader"{cls} align="center"{aria}>')
        if can_sort:
            arrow_hidden = "" if sort_now else " hidden"
            adir = "down" if (sort_now and default_sort[1] < 0) else ("up" if sort_now else "")
            now = "descending" if (sort_now and default_sort[1] < 0) else ("ascending" if sort_now else "unsorted")
            nxt = "ascending" if (sort_now and default_sort[1] < 0) else "descending"
            out.append(
                f'<button type="button" class="fs-sort" data-col="{e(h)}" '
                f'aria-label="Sort by {e(h)}, currently {now}. Activate to sort {nxt}.">{e(h)}'
                f'<span class="fs-sort-arrow" data-dir="{adir}" aria-hidden="true"{arrow_hidden}></span></button>'
            )
        else:
            out.append(e(h))
        out.append('</th>')
    bid = f' id="{body_id}"' if body_id else ""
    out.append(f'</tr></thead><tbody role="rowgroup"{bid}>')
    allrows = list(rows) + ([total] if total else [])
    for ri, r in enumerate(allrows):
        first, cells, rcls, sub = r
        trc = f' class="{rcls}"' if rcls else ""
        hide = ' hidden' if (preview and ri >= int(preview) and rcls != "total") else ""
        out.append(f'<tr role="row"{trc}{hide}>')
        thc = ' class="sub"' if sub else ""
        out.append(f'<th scope="row" role="rowheader"{thc} align="left">{first}</th>')
        for j, c in enumerate(cells):
            html, cls, sort = parts(c)
            lab = e(heads[j + 1][0])
            clsattr = f' class="{cls}"' if cls else ""
            al = "left" if cls == "txt" else "center"
            ds = f' data-sort="{e(str(sort))}"' if sort is not None else ""
            out.append(f'<td role="cell" data-label="{lab}"{clsattr} align="{al}"{ds}>{html}</td>')
        out.append('</tr>')
    out.append('</tbody></table>')
    if preview:
        n = len(rows)
        out.append(
            f'<button type="button" class="fs-show-all no-print" aria-expanded="false" '
            f'aria-controls="{body_id}">Show all {n} colleges</button>'
        )
    if note:
        out.append(f'<p class="fs-note">{note}</p>')
    if extra_note:
        out.append(f'<p class="fs-note">{extra_note}</p>')
    out.append(f'<p class="fs-src">{src}</p>')
    out.append('</div>')
    return "\n".join(out)




# ── helpers ─────────────────────────────────────────────────────────────────
def n0(v):
    return f"{int(round(float(v))):,}"


def signed(v, pct=False):
    r = round(v, 1) if pct else int(round(v))
    if r == 0:
        return "0.0%" if pct else "0"
    sign = "+" if r > 0 else "&minus;"
    return sign + (f"{abs(r):.1f}%" if pct else f"{abs(r):,}")


def chg(diff, pct):
    """Percent and number, deep green up, deep red down, plain at zero (Sam's saved rule)."""
    kind = "up" if round(diff) > 0 else ("down" if round(diff) < 0 else "zero")
    return (f'<span class="chg {kind}"><span class="chg-pct">{signed(pct, True)}</span> '
            f'<span class="chg-n">({signed(diff)})</span></span>', diff)


def history_at(hist, key, date_str):
    cands = [h for h in hist if h.get("date", "") <= date_str and (h.get(key) or 0) > 0]
    return max(cands, key=lambda h: h["date"]).get(key) if cands else None


def suppressed(students):
    # None: the public data file holds no count at all for a college with 1 to 9 students.
    return students is None or 0 < students < K


def cells_for(students, applied, transcribed, per_student=True):
    """(students, applied, [applied per student,] transcribed, [transcribed per student]) cells.
    A row under K is <10 with a dash for units and for both per-student figures."""
    if suppressed(students):
        out = [("&lt;10", "", 9), ("&mdash;", "", -1)]
        if per_student:
            out.append(("&mdash;", "", -1))
        out.append(("&mdash;", "", -1))
        if per_student:
            out.append(("&mdash;", "", -1))
        return out
    out = [(n0(students), "", students), (n0(applied), "", applied)]
    if per_student:
        out.append((f"{applied / students:.2f}" if students else "&mdash;", "", applied / students if students else -1))
    out.append((n0(transcribed), "", transcribed))
    if per_student:
        out.append((f"{transcribed / students:.2f}" if students else "&mdash;", "", transcribed / students if students else -1))
    return out


def last_activity_cell(iso, as_of):
    """Date in 'Dec 1, 2026' style, plus age in days; a dash when no upload date is on file."""
    if not iso:
        return ("&mdash;", "", 0)
    d = dt.date.fromisoformat(iso)
    days = (as_of - d).days
    label = f"{fmt_asof(iso)} · {days}d"
    key = d.year * 10000 + d.month * 100 + d.day
    return (e(label), "", key)


def fmt_asof(iso):
    d = dt.date.fromisoformat(iso)
    return f"{d.strftime('%b')} {d.day}, {d.year}"


NAVY = "#002F6D"

def sparkline_svg(values, sid, width=96, height=26):
    """Inline sparkline from daily history. Navy is the Chancellor's Office blue."""
    vals = [v for v in values if v is not None]
    if len(vals) < 2:
        return ""
    mn, mx = min(vals), max(vals)
    rng = mx - mn if mx != mn else max(abs(mx), 1)
    pad = 3
    n = len(vals)
    pts = [
        (pad + i * (width - 2 * pad) / (n - 1),
         pad + (1 - (v - mn) / rng) * (height - 2 * pad))
        for i, v in enumerate(vals)
    ]
    line = "M " + " L ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
    cx, cy = pts[-1]
    gid = "sp-" + sid
    return (
        f'<svg class="fs-spark" width="{width}" height="{height}" viewBox="0 0 {width} {height}" '
        f'role="img" aria-label="Daily trend from Aug 8 to today" >'
        f'<path d="{line}" fill="none" stroke="currentColor" stroke-width="1.6" '
        f'stroke-linejoin="round" stroke-linecap="round"/>'
        f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="2.2" fill="currentColor"/></svg>'
    )


def history_series(hist, key, start=BASELINE, last=None):
    """Daily values from Aug 8 to today; the last point can be the live headline."""
    vals = [e.get(key) for e in hist if e.get("date", "") >= start]
    if last is not None and vals:
        vals = list(vals)
        vals[-1] = last
    return vals




# ── data ────────────────────────────────────────────────────────────────────
data = json.loads((ROOT / "students_units.json").read_text(encoding="utf-8"))
hist = json.loads((REPO / "kpi_history.json").read_text(encoding="utf-8"))
live = json.loads((REPO / "live_metrics.json").read_text(encoding="utf-8"))
raw = live.get("raw", {})
ASOF = fmt_asof(data["as_of"])
today = dt.date.fromisoformat(data["as_of"])
d30 = (today - dt.timedelta(days=30)).isoformat()
last = hist[-1]

# ── Table 1: progress over time ─────────────────────────────────────────────
t1_rows = []


def t1(label, key, now, sub=False):
    cells = [n0(now)]
    for target in (d30, BASELINE):
        base = history_at(hist, key, target)
        if base:
            cells.append(chg(now - base, (now - base) / base * 100)[0])
        else:
            cells.append('<span class="fs-na">Not on file yet</span>')
    sid = "t1-" + key.replace("_", "-")
    cells.append((sparkline_svg(history_series(hist, key, last=now), sid), "fs-spark-cell"))
    t1_rows.append((label, cells, "", sub))


t1("CPL headcount in MAP", "students", raw["Students"])
t1("Military", "students_military", last["students_military"], True)
t1("Workforce and other", "students_workforce", last["students_workforce"], True)
t1("Apprentice", "students_apprentice", last["students_apprentice"], True)
t1("Applied units", "eligible_units", raw["Units"])
t1("Transcribed units", "transcribed_units", raw["TranscribedUnits"])
T1 = table(
    "Progress over time",
    f"CPL headcount in MAP, applied units and transcribed units today, with the 30-day increase and the quarterly increase (from Aug 8, 2026). As of {ASOF}.",
    [("Measure", "txt"), ("Today", ""), ("30-day increase", ""), ("Quarterly increase", ""), ("Trend", "fs-spark-head")],
    t1_rows, tid="fs-t1",
    src=f"Source: MAP CPL Dashboard daily snapshots, as of {ASOF}. Each change shows percent and number; green is an increase, red a decrease. The trend line is the daily value from Aug 8 to today. Aug 8, 2026 is the date from which unduplicated headcount is measured in MAP, and the quarterly increase is measured from that date.")

# ── Tables 4 and 5: by CPL type and by mode of learning ─────────────────────
ALL = data["all"]
ONE = {"Credit By Exam": "Credit by Exam"}
MODE = {
    "Military training (M)": "Military training",
    "High school coursework (H)": "High school coursework",
    "Self-study, exam preparation, other (S)": "Self-study, exam preparation, other",
    "Noncredit, community education, and contract education coursework (N)": "Noncredit, community and contract education",
    "Industry training (I)": "Industry training",
    "Apprenticeships, internships, work-based learning, industry-based experiential learning (A)": "Apprenticeships and work-based learning",
    "State and federal government training, professional development (G)": "State and federal government training",
    "Proprietary or non-accredited learning (P)": "Proprietary or non-accredited learning",
    "Other (O)": "Other",
}
TAIL = ("More than one type", "More than one mode", "Not recorded")

# Mode-of-learning rows folded into one (Sam, 2026-12-07). Each student is in
# only one source category, so the students and units add. Per-student figures
# are recomputed from the combined totals, not averaged.
COMBINE_MODES = {
    "Industry training (I)",
    "Apprenticeships, internships, work-based learning, industry-based experiential learning (A)",
    "State and federal government training, professional development (G)",
    "Other (O)",
    "Proprietary or non-accredited learning (P)",
    "More than one mode",
    "Not recorded",
}
COMBINED_MODE = "Industry certification, apprenticeship, and other learning"
COMBINED_MODE_SOURCES = (
    "Industry training; Apprenticeships and work-based learning; "
    "State and federal government training; Other; "
    "Proprietary or non-accredited learning; More than one mode; and Not recorded"
)


def ordered(rows):
    body = sorted([r for r in rows if r["name"] not in TAIL], key=lambda r: -r["students"])
    tail = [r for name in TAIL for r in rows if r["name"] == name]
    return body + tail


def collapse_modes(rows):
    """Keep the four leading modes in student order; sum the rest into one last row."""
    keep, comb = [], []
    for r in rows:
        (comb if r["name"] in COMBINE_MODES else keep).append(r)
    keep = sorted(keep, key=lambda r: -r["students"])
    return keep + [{
        "name": COMBINED_MODE,
        "students": sum(r["students"] for r in comb),
        "applied": sum(r["applied"] for r in comb),
        "transcribed": sum(r["transcribed"] for r in comb),
    }]


H45 = [("", "txt"), ("Students", ""), ("Applied units", ""), ("Applied per student", ""), ("Transcribed units", ""), ("Transcribed per student", "")]


def dim_table(title, first, rows, rename, tid, note, caption, already_ordered=False):
    seq = rows if already_ordered else ordered(rows)
    trs = [(rename.get(r["name"], r["name"]), cells_for(r["students"], r["applied"], r["transcribed"]),
            "fs-pin-last" if r["name"] in TAIL or r["name"] == COMBINED_MODE else "", False)
           for r in seq]
    total = ("All students, counted once", cells_for(ALL["students"], ALL["applied"], ALL["transcribed"]), "total", False)
    return table(title, caption + f" As of {ASOF}.", [(first, "txt")] + H45[1:], trs, tid=tid, total=total, note=note,
                 src=f"Source: MAP Credit Distribution and Student Aggregated Values reports, as of {ASOF}.",
                 sortable=True, default_sort=(1, -1))


T4 = dim_table(
    "By type of CPL", "CPL type", data["by_type"], ONE, "fs-t4",
    "Each student is counted once, in the row for their type. A student with more than one type is in &ldquo;More than one type&rdquo;, so the rows add to the total. Applied per student and transcribed per student divide that row&rsquo;s units by its students.",
    "Students, applied units, applied units per student, transcribed units and transcribed units per student by CPL type.")
T5 = dim_table(
    "By mode of learning", "Mode of learning", collapse_modes(data["by_mode"]), MODE, "fs-t5",
    "Each student is counted once, in the row for their mode. "
    "&ldquo;" + COMBINED_MODE + "&rdquo; combines " + COMBINED_MODE_SOURCES +
    ". Those source categories do not overlap, so the students and units are added, and applied per student and transcribed per student are taken from the combined totals (not an average of the rows).",
    "Students, applied units, applied units per student, transcribed units and transcribed units per student by mode of learning.",
    already_ordered=True)

# ── Table 8: every college ──────────────────────────────────────────────────
def change_since_cell(r):
    """Gross inflow since Aug 8: every student with an Uploaded Date on or after Aug 8, and their applied units.
    This is not the net change on the cards (today minus the Aug 8 snapshot), so it is not called "Change"."""
    # Hide the change when today's students are already suppressed, so the
    # inflow cannot be used to work out a count under 10.
    if suppressed(r["students"]):
        return ("&mdash;", "", -1)
    ns = r.get("new_students")
    # A first-added count from 1 to 9 is not in the public data file (null, flagged new_students_under_10).
    if r.get("new_students_under_10"):
        return ("&lt;10", "", 9)
    if ns is None:
        return ("&mdash;", "", -1)
    if 0 < ns < K:
        return ("&lt;10", "", 9)
    if ns == 0:
        return ("0", "", 0)
    units = int(round(r.get("new_applied") or 0))
    # One wrapper span: a phone card lays its cells out as a flex column, which would otherwise
    # split "+168 students" and "+660 applied units" into four stacked pieces.
    html = (f'<span class="fs-inflow"><span class="chg up">{signed(ns)}</span> students'
            f'<br><span class="chg up">{signed(units)}</span> applied units</span>')
    return (html, "", ns)


H8 = [("College", "txt"), ("Students", ""), ("Applied units", ""), ("Transcribed units", ""),
      ("Last activity", ""), ("First added since Aug 8", "")]
cols = sorted(data["colleges"], key=lambda r: (-(K - 1 if r["students"] is None else r["students"]), r["name"]))
t8_rows = []
as_of_d = dt.date.fromisoformat(data["as_of"])
for r in cols:
    c = cells_for(r["students"], r["applied"], r["transcribed"], per_student=False)
    t8_rows.append((e(r["name"]), c + [last_activity_cell(r.get("last_activity"), as_of_d), change_since_cell(r)], "", False))
T8 = table(
    "CPL headcount in MAP by college",
    f"Students, applied units, transcribed units, last activity and students first added since Aug 8 for each of the {len(cols)} system colleges, in order of students. As of {ASOF}.",
    H8, t8_rows, tid="fs-t8", sortable=True, preview=10, default_sort=(1, -1),
    note="Ranked by students by default; select a column heading to sort. A college with no students on file shows 0.",
    extra_note="Last activity is the most recent student-record upload date in the Student Aggregated Values report (the Uploaded Date field), not counting test or potential-student records. A dash means no upload date is on file, or the college has fewer than 10 students. The age in days is measured to the date of these counts. First added since Aug 8 counts every student whose Uploaded Date is on or after Aug 8, 2026, and those students&rsquo; current applied units. It is a gross inflow, not the net change on the cards: the cards subtract the Aug 8 statewide snapshot from today&rsquo;s total, so they also reflect students who have since left and unit changes among students already on file. Statewide this column adds to 12,855 students and 86,635 applied units, against the cards&rsquo; net change of +12,001 students and +78,730 applied units. A college whose students today are under 10 has this column hidden, and a count under 10 reads &lt;10.",
    src=f"Source: MAP Credit Distribution and Student Aggregated Values reports and the MAP CPL Dashboard feed, as of {ASOF}. Last activity and First added since Aug 8 use Uploaded Date from the Student Aggregated Values report.")

SECTION = f'''{START}
  <section id="students-units">
    <h2>CPL headcount in MAP and units in detail</h2>
    <p class="lede">The cards above give the headline totals. These tables show who earns CPL credit and how.
      <strong>Applied units</strong> are credit units applied to a student&rsquo;s CPL plan;
      <strong>transcribed units</strong> are units posted to the student&rsquo;s transcript.</p>
{T1}
{T4}
{T5}
{T8}
    <p class="fs-fn">Counts under 10 are shown as &lt;10 to protect student privacy, and a dash replaces the units in those rows.</p>
  </section>
  {END}'''

src = INDEX.read_text(encoding="utf-8")
if START in src:
    a, b = src.index(START), src.index(END) + len(END)
    src = src[:a] + SECTION + src[b:]
else:
    marker = "  <!-- ── Statewide exhibits (CCC Collaborative) ──────────────────── -->"
    assert src.count(marker) == 1, "statewide exhibits marker moved"
    src = src.replace(marker, SECTION + "\n\n" + marker)
toc = '        <a href="#progress">Key performance indicators</a>\n'
if 'href="#students-units"' not in src:
    assert src.count(toc) == 1, "contents link moved"
    src = src.replace(toc, toc + '        <a href="#students-units">CPL headcount in MAP &amp; units in detail</a>\n')
tag = '<script src="./factsheet.js"></script>\n'
if "factsheet_dash.js" not in src:
    assert src.count(tag) == 1, "factsheet.js tag moved"
    src = src.replace(tag, tag + '<script src="./factsheet_dash.js"></script>\n')
INDEX.write_text(src, encoding="utf-8")
print("students-units section written:", len(cols), "colleges,", ASOF)
