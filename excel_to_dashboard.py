"""
Excel -> Dashboard Sync Script
==============================
Reads the CPL_Initiative_Project_List.xlsx and regenerates CPL_Data.js
so the HTML dashboard picks up any changes you made in Excel.

Usage:
    python excel_to_dashboard.py

Requirements:
    pip install openpyxl

The script reads from the Excel file in the same folder and overwrites CPL_Data.js.
Open (or refresh) CPL_Dashboard.html in your browser to see updated data.
"""

import json, os, re, sys, urllib.request
from datetime import datetime, timedelta, timezone
from html import escape as html_escape
from openpyxl import load_workbook

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))


def _js_safe_json(obj, indent=2):
    """json.dumps hardened for embedding inside an inline <script> element.

    Neutralizes the characters that could terminate the script element early
    or open a comment (`</script>`, `<!--`). The replacements are valid JSON
    string escapes, so the client's JSON.parse / JS parser decodes them back
    to the original characters — the data seen by the client is identical.
    Curator-editable fields (project / activity names) flow into
    window.CPL_DATA, so a name containing `</script>` would otherwise be a
    stored-XSS breakout."""
    return (
        json.dumps(obj, indent=indent, ensure_ascii=False)
        .replace("<", "\\u003c")
        .replace(">", "\\u003e")
        .replace("&", "\\u0026")
        .replace(" ", "\\u2028")
        .replace(" ", "\\u2029")
    )

# ── Timezone ─────────────────────────────────────────────────────────
# CPL Initiative is a California project; all displayed dates, daily
# snapshots, and "last updated" stamps should reflect Pacific Time.
# The daily GitHub Actions workflow runs in UTC, which was rolling the
# date forward by a day in the evening PT. Use zoneinfo when available
# (Python 3.9+) and fall back to a fixed UTC-7 offset otherwise.
try:
    from zoneinfo import ZoneInfo
    _PT = ZoneInfo("America/Los_Angeles")
except ImportError:
    _PT = timezone(timedelta(hours=-7))  # PDT fallback; DST lost

def _now_pt():
    """Return current datetime in Pacific Time, naive (tzinfo stripped).
    Stripping tzinfo keeps arithmetic compatible with existing naive
    datetimes elsewhere in the pipeline."""
    return datetime.now(_PT).replace(tzinfo=None)

# ── Excel source: prefer SharePoint-synced copy, fall back to local ──
# The SharePoint-synced folder is the single source of truth for the Excel.
# Set SHAREPOINT_EXCEL to the path of your synced file. If it exists, the
# pipeline reads from there; otherwise it falls back to the local copy.
SHAREPOINT_EXCEL = os.path.join(
    os.path.expanduser("~"),
    "Riverside Community College District",
    "California MAP Initiative - Documents",
    "CPL Workplan Dashboard",
    "CPL_Initiative_Project_List_v3.xlsx",
)
_LOCAL_EXCEL = os.path.join(SCRIPT_DIR, "CPL_Initiative_Project_List_v3.xlsx")
EXCEL_FILE = SHAREPOINT_EXCEL if os.path.exists(SHAREPOINT_EXCEL) else _LOCAL_EXCEL
OUTPUT_FILE = os.path.join(SCRIPT_DIR, "CPL_Data.js")

# NOTE (Excel-retirement P1, 2026-06-01): the card "Update" buttons used to be
# SharePoint Excel-for-the-Web deep-links built by excel_cell_url() (a curator
# clicked one and it opened Excel — the reported bug). The project cards are now
# click-to-edit via projects_editor.js, so the per-card "Update" button triggers
# the inline Latest Update editor instead. SHAREPOINT_EXCEL_URL / EXCEL_SHEET_NAME
# / excel_cell_url() were removed here, and `excel_row` is no longer emitted.
# (The workbook *path* SHAREPOINT_EXCEL/EXCEL_FILE above is still the data reader;
# it retires in the P5 finale — see docs/kb-notes/excel-dependency-audit.md.)

# ── CPL Knowledge Base (public GitHub repo) ──
# Fetched at pipeline build time and embedded into the dashboard as window.CPL_KB
# so the College Custom Report generator can ground Claude's commentary in
# authoritative CPL framing without bundling stale copies in this repo.
CPL_KB_REPO   = "CPL-Initiative/cpl-knowledge-base"
CPL_KB_BRANCH = "main"
# Explicit allowlist of files to embed in the prompt. We avoid the GitHub
# directory-listing API because unauthenticated requests are aggressively
# rate-limited (60/hr/IP); raw.githubusercontent.com has a much higher budget.
# If new KB content is added, append it here.
CPL_KB_FILES = [
    "README.md",
    "glossary.md",
    "overview/overview.md",
    "overview/map-platform.md",
    "overview/ai-ready-california.md",
    "methodology/three-pillar-initiative-design.md",
    "methodology/sprint-based-execution.md",
    "methodology/evidence-first-advocacy.md",
    "methodology/infrastructure-first-scaling.md",
    "methodology/knowledge-consolidation.md",
    "methodology/pattern-scattered-to-systematic.md",
    "methodology/pattern-ai-as-accelerant-with-faculty-validation.md",
    "current-status/README.md",
]
CPL_KB_MAX_CHARS = 24000   # prompt budget for the embedded KB excerpt

def fetch_cpl_kb(max_chars=CPL_KB_MAX_CHARS):
    """Return a concatenated string of CPL KB markdown for prompt injection.
    Best-effort: any fetch failures are logged and skipped so the pipeline never
    breaks if GitHub is briefly unreachable."""
    sections = []
    for path in CPL_KB_FILES:
        raw_url = f"https://raw.githubusercontent.com/{CPL_KB_REPO}/{CPL_KB_BRANCH}/{path}"
        try:
            req = urllib.request.Request(raw_url, headers={"User-Agent": "cpl-dashboard-pipeline"})
            with urllib.request.urlopen(req, timeout=10) as r:
                body = r.read().decode("utf-8", errors="replace")
            sections.append(f"## {path}\n\n{body.strip()}")
        except Exception as e:
            print(f"  KB fetch warning ({path}): {e}")
    if not sections:
        return ""
    full = "\n\n---\n\n".join(sections)
    if len(full) > max_chars:
        full = full[:max_chars].rsplit("\n", 1)[0] + "\n\n[KB excerpt truncated for prompt size]"
    return full

HTML_FILE   = os.path.join(SCRIPT_DIR, "CPL_Dashboard.html")
LIVE_FILE    = os.path.join(SCRIPT_DIR, "live_metrics.json")
HISTORY_FILE = os.path.join(SCRIPT_DIR, "kpi_history.json")
# Vets (veterans reported to MIS) vs JST (uploaded to MAP) + per-college Veteran
# Star, written by fetch_veteran_jst.py on the daily runner. Optional — the
# generator degrades gracefully (no Vets/JST column / proxy retained) when absent.
VETERAN_JST_FILE = os.path.join(SCRIPT_DIR, "veteran_jst.json")
# The Aug 8, 2026 baseline for population units, population savings, 20-year impact and the Veteran
# Sprint figures (read once from git history; see the file's _about). Optional: a missing file
# shows no change line for those rows (nothing is invented).
AUG8_BASELINE_FILE = os.path.join(SCRIPT_DIR, "kb", "reference", "dash_aug8_baseline.json")
# The Apprenticeship Sprint's four goals and their targets (Sam, 2026-12-22: "Should find 4 goals for the sprint").
APPRENTICE_GOALS_FILE = os.path.join(SCRIPT_DIR, "kb", "reference", "apprenticeship_sprint_goals.json")
# The MAP dashboard feed kept whole (fetch_dashboard_feed.py on the daily runner,
# dash source fix 1, 2026-12-06). Optional: kpi_history's six population-unit
# keys are recorded only on a day the file's feed_date is today.
DASHBOARD_FEED_FILE = os.path.join(SCRIPT_DIR, "dashboard_feed_snapshot.json")

# ── MAP Exhibit / Custom Report data source ─────────────────────────
# The Custom Reporting Module (customreportingmodule.azurewebsites.net) exports
# a combined JSON file containing multiple datasets.  The pipeline reads all
# available datasets and extracts KPIs from each.
#
# Search order for the JSON file:
#   1. CPL Project Tracker folder (primary — consolidated location)
#   2. Legacy MAP Exhibit Project folder paths (backward compatibility)
_EXHIBIT_LOCATIONS = [
    SCRIPT_DIR,  # primary: same folder as pipeline (consolidated)
    os.path.join(os.path.expanduser("~"), "Documents", "Claude", "Projects", "MAP Exhibit Project"),
    os.path.join(os.path.dirname(SCRIPT_DIR), "..", "MAP Exhibit Project"),  # sibling mount in Cowork
]

def _find_exhibit_json(folder):
    """Find the most recent CustomReport_*.json file in a folder.
    Prefers combined multi-dataset exports (largest file) over single-view exports.
    """
    if not os.path.isdir(folder):
        return None
    candidates = [f for f in os.listdir(folder)
                  if f.startswith("CustomReport_") and f.endswith(".json")]
    if not candidates:
        # Also check for Articulations-prefixed exports (older naming convention)
        candidates = [f for f in os.listdir(folder)
                      if f.startswith("Articulations_CustomReport_") and f.endswith(".json")]
    if not candidates:
        return None
    # Sort by date-stamp in filename (newest first)
    candidates.sort(reverse=True)
    return os.path.join(folder, candidates[0])

EXHIBIT_FILE = None
for _loc in _EXHIBIT_LOCATIONS:
    EXHIBIT_FILE = _find_exhibit_json(_loc)
    if EXHIBIT_FILE:
        break

# ── Column map (1-indexed) ──────────────────────────────────────────
COL_ID          = 1
COL_NAME        = 2
COL_DESC        = 3
COL_ACTIVITY    = 4
COL_V2030       = 5
COL_GOAL        = 6
COL_BUDGET_SRC  = 7
COL_BUDGET      = 8
COL_LEAD        = 9
COL_TEAM        = 10
COL_STATUS      = 11
COL_PCT         = 12
COL_START       = 13
COL_END         = 14
COL_MILESTONES  = 15
COL_UPDATE      = 16
COL_UPDATE_DATE = 17
COL_KPI_METRIC  = 18   # R
COL_KPI_UNIT    = 19   # S  — KPI Unit (single column for all years)
COL_KPI_G2526   = 20   # T  — KPI Goal 25-26
COL_KPI_S2526   = 21   # U  — KPI Stretch 25-26
COL_KPI_G2627   = 22   # V  — KPI Goal 26-27
COL_KPI_S2627   = 23   # W  — KPI Stretch 26-27
COL_KPI_G2728   = 24   # X  — KPI Goal 27-28
COL_KPI_S2728   = 25   # Y  — KPI Stretch 27-28
COL_KPI_G2829   = 26   # Z  — KPI Goal 28-29
COL_KPI_S2829   = 27   # AA — KPI Stretch 28-29
COL_KPI_G2930   = 28   # AB — KPI Goal 29-30 (Vision 2030)
COL_KPI_S2930   = 29   # AC — KPI Stretch 29-30
COL_WP_NOTES    = 30   # AD
COL_KPI_ORDER   = 31   # AE — display order for headline KPI cards (lower = first)
COL_SOURCE_LOGIC = 32  # AF — Source & Logic documentation (read-only reference)
COL_OVERRIDE     = 33  # AG — Algorithm Override (user-editable values)


# ── KPI Tunable Parameters & Algorithm Descriptions ─────────────────
# Default values for parameters that control KPI computation. Overridden
# by values in the "KPI_Config" sheet of the Excel workbook when present.
#
# Where each parameter is ACTUALLY applied varies:
#   - SAVINGS_DEFAULT       → this file (fallback when live scrape unavailable)
#   - TIER_*                → cloudflare-worker-proxy.js (tier classification)
#   - BEACON_PER_UNIT       → CCCCO dashboard (reference only; not recomputed here)
#   - TWENTY_YEAR_MULTIPLIER → CCCCO dashboard (reference only)
KPI_PARAMETERS_DEFAULTS = {
    "SAVINGS_DEFAULT":                       "$269M",
    "TIER_MIN_STUDENTS":                     500,
    "TIER_MIN_UNITS":                        3000,
    "TIER_MIN_AVG_UNITS_PER_STUDENT":        5,
    "TIER_MIN_TRANSCRIPTION_RATE":           0.25,
    "TIER_MIN_AVG_TRANSCRIBED_PER_STUDENT":  3,
    "BEACON_PER_UNIT_SAVINGS":               1420,
    "TWENTY_YEAR_MULTIPLIER":                4.0,
}

# (KPI_PARAMETER_META was removed in Excel-retirement P2 — it existed only to
# populate the Description / Where-Applied columns of the now-deleted KPI_Config
# sheet writer. The threshold→consumer mapping is documented at each parameter's
# use site in cloudflare-worker-proxy.js + this file's ALGO_DESCRIPTIONS.)

_DASHBOARD_CONFIG_CACHE = None

def load_dashboard_config():
    """Load kb/dashboard_config.json — the committed home for the dashboard
    title/description/attachments URL, the Col-AG config overrides, and any
    KPI-parameter overrides (Excel-retirement P2; these were Project List rows
    1-2, Col AG, and the KPI_Config sheet respectively). Cached per run.

    Returns {project_config, config_overrides, kpi_parameters}. Falls back to
    empty sections if the file is missing/unreadable — it NEVER reads Excel
    (the whole point of P2 is to drop the workbook config reads/writes).
    """
    global _DASHBOARD_CONFIG_CACHE
    if _DASHBOARD_CONFIG_CACHE is not None:
        return _DASHBOARD_CONFIG_CACHE
    cfg = {"project_config": {}, "config_overrides": {}, "kpi_parameters": {}}
    path = os.path.join(SCRIPT_DIR, "kb", "dashboard_config.json")
    try:
        with open(path, encoding="utf-8") as f:
            loaded = json.load(f)
        for k in cfg:
            if isinstance(loaded.get(k), dict):
                cfg[k] = loaded[k]
    except Exception as e:
        print(f"  WARNING: kb/dashboard_config.json unreadable ({e}); using built-in config defaults")
    _DASHBOARD_CONFIG_CACHE = cfg
    return cfg


def read_kpi_parameters():
    """Tunable KPI parameters: KPI_PARAMETERS_DEFAULTS overlaid with any
    kb/dashboard_config.json `kpi_parameters` overrides (Excel-retirement P2 —
    was the 'KPI_Config' sheet, which only ever held the code defaults).

    Still returns a '_last_modified' map for the methodology display's call
    shape, but it's now always empty: it was keyed by parameter but looked up by
    KPI *card id*, so it never matched — the display already falls back to each
    card's ALGO_DESCRIPTIONS last_modified.
    """
    params = dict(KPI_PARAMETERS_DEFAULTS)
    overrides = load_dashboard_config().get("kpi_parameters", {})
    for key, val in overrides.items():
        if key not in params or val is None or val == "":
            continue
        default = KPI_PARAMETERS_DEFAULTS[key]
        if isinstance(default, bool):
            params[key] = bool(val)
        elif isinstance(default, int):
            try: params[key] = int(float(val))
            except (ValueError, TypeError): pass
        elif isinstance(default, float):
            try: params[key] = float(val)
            except (ValueError, TypeError): pass
        else:
            params[key] = str(val)
    return {**params, "_last_modified": {}}


# Structured algorithm descriptions for each card shown on the dashboard.
# Fields support Python format-string interpolation against KPI parameters
# (e.g. "{TIER_MIN_STUDENTS}" expands to the current configured value).
# Keep descriptions concise — one or two sentences per field.
ALGO_DESCRIPTIONS = {
    # ── Headline KPI cards ──────────────────────────────────────────
    "cumulative_students": {
        "source":      "CCCCO MAP CPL Dashboard (live scrape via Cloudflare worker).",
        "formula":     "Direct value pull of the STUDENTS SERVED metric.",
        "assumptions": "Breakdowns (Military / Workforce-Other / Apprentice) are reported by CCCCO directly; not recomputed.",
        "caveats":     "Falls back to the Excel KPI metric on project 3.1 if the live scrape is unavailable.",
        "last_modified": "2026-04-19",
    },
    "eligible_units": {
        "source":      "CCCCO MAP CPL Dashboard (live scrape).",
        "formula":     "Direct value pull of MAP's own units figure (the Units field of the dashboard feed), shown as Applied units: credit units applied to students' CPL plans. It equals the Applied Credits total of View_CreditDistributionByCollege_APIDataset, unduplicated. The headline is the whole number; the change line compares with Aug 8, 2026 in kpi_history.json.",
        "assumptions": "Population breakdowns are the feed's Military, Non-military and Apprenticeship units, in whole units (kpi_history.json units_military, units_workforce, units_apprentice).",
        "caveats":     "Falls back to the Excel KPI metric on project 3.2 if the live scrape is unavailable.",
        "last_modified": "2026-04-19",
    },
    "transcripted_units": {
        "source":      "CCCCO MAP CPL Dashboard (live scrape).",
        "formula":     "Direct value pull of the TRANSCRIBED UNITS metric, rounded to a whole number. It equals the Transcribed Credits total of View_CreditDistributionByCollege_APIDataset.",
        "assumptions": "Transcribed = units posted to a student's transcript (distinct from applied units).",
        "caveats":     "Population breakdowns are reported directly by CCCCO.",
        "last_modified": "2026-04-19",
    },
    "credit_recommendations": {
        "source":      "MAP Custom Reporting Module (CustomReport_latest.json → View_ArticulatedMAPExhibits).",
        "formula":     "Count of articulation rows across all colleges (each row = one college-to-course articulation).",
        "assumptions": "Each row represents a distinct (Exhibit, College, Course) mapping.",
        "caveats":     "Known issue: the raw export contains some duplicates, so the CR count can exceed the implied product of exhibits × colleges. The underlying MAP Articulation Analysis section also inherits these duplicates.",
        "last_modified": "2026-04-19",
    },
    "map_exhibits": {
        "source":      "MAP Custom Reporting Module (View_ArticulatedMAPExhibits).",
        "formula":     "Distinct count of ExhibitID values across the dataset.",
        "assumptions": "ExhibitID is the primary key for an exhibit (same exhibit articulated at multiple colleges counts once).",
        "caveats":     "'Originating colleges' (62) counts colleges that created exhibits, not colleges that adopted them.",
        "last_modified": "2026-04-19",
    },
    "statewide_exhibits": {
        "source":      "MAP Custom Reporting Module (View_ArticulatedMAPExhibits), rows whose Collaborative Type contains 'CCC'. Program-area categories per the Statewide CPL page (map.rccd.edu/statewidecpl), curated in kb/statewide_exhibit_categories.json.",
        "formula":     "Exhibits = distinct credential groups (unified title + issuer + CPL type, the same grouping as the Exhibit Adoption table) with at least one CCC Collaborative row. Credit Recommendations = distinct (course, credit) pairs across each group's CCC rows. Adoptions = CCC rows carrying an Articulation College (one row = one college articulating one credit recommendation). Adopting Colleges = distinct colleges articulating at least one statewide exhibit (formerly the 'CCC Collaborative Adoption' card's headline, consolidated here 2026-06-12). Each exhibit's program area comes from the curated title map (keyword-rule fallback for new titles).",
        "assumptions": "Tracks the CCC Collaborative statewide-standards work (the ASCCC focus project). A mixed group counts as statewide if ANY constituent exhibit row is CCC; only its CCC rows feed the rec/adoption counts.",
        "caveats":     "Titles not yet in the curated map fall back to keyword rules, then to an 'Other Statewide' bucket (shown in the rollup, excluded from the Program Areas count) — edit kb/statewide_exhibit_categories.json to reassign. Distinct credit recs ≠ the raw CCC row count shown on the Credit Recommendations card's 'CCC Collaborative' breakdown.",
        "last_modified": "2026-06-12",
    },
    "active_colleges": {
        "source":      "CCCCO MAP CPL Dashboard (tier classification computed by the Cloudflare worker).",
        "formula":     "Leading + Advancing tiers. A college is Leading if it meets ≥3 of 5 criteria, Advancing if 1-2, Inactive otherwise.",
        "assumptions": "Criteria: Students ≥ {TIER_MIN_STUDENTS}; Units ≥ {TIER_MIN_UNITS}; Avg Units/Student ≥ {TIER_MIN_AVG_UNITS_PER_STUDENT}; Transcription Rate ≥ {TIER_MIN_TRANSCRIPTION_RATE_PCT}; Avg Transcribed/Student ≥ {TIER_MIN_AVG_TRANSCRIBED_PER_STUDENT}.",
        "caveats":     "Thresholds live in cloudflare-worker-proxy.js (lines 184-188). Editing the KPI_Config sheet updates this description but does NOT automatically redeploy the worker.",
        "last_modified": "2026-04-19",
    },
    "articulation_colleges": {
        "source":      "MAP Custom Reporting Module (View_ArticulatedMAPExhibits).",
        "formula":     "Distinct count of colleges appearing in the 'Articulation College' field.",
        "assumptions": "A college is 'articulating' if it appears as the receiving college on at least one exhibit row.",
        "caveats":     "'Originating Colleges' (62) = colleges that created exhibits; 'Adopting CCC Collaborative' (55) = subset that adopted statewide exhibits.",
        "last_modified": "2026-04-19",
    },
    "estimated_savings": {
        "source":      "CCCCO MAP CPL Dashboard feed (Savings and YearImpact, ALL COLLEGES). Aug 8 totals are the exact figures in kpi_history.json and live_metrics.json on Aug 8, 2026; the Aug 8 population figures are the MAP card's own display strings (kb/reference/dash_aug8_baseline.json).",
        "formula":     "Estimated savings is MAP's own dollar figure for the student cost of the applied units, computed at CCCCO with the Beacon Economics per-unit factor (the reference value kept here is about ${BEACON_PER_UNIT_SAVINGS} per unit; today's feed implies the ratio shown on the card). The 20-year impact is MAP's own long-run earnings figure, shown inside this card; today's feed gives it as a multiple of the savings figure, shown on the card. Each change compares today with Aug 8, 2026.",
        "assumptions": "Per-population figures (Military, Workforce and other, Apprentice) are MAP's own split. The Aug 8 population figures are rounded to the nearest $1 million, so those rows show whole-percent changes and are approximate.",
        "caveats":     "The per-unit factor and the multiple are applied at CCCCO and are not recomputed here; the ratios on the card are read from the feed and move as MAP's college mix moves.",
        "last_modified": "2026-12-07",
    },
    "pathways_with_cpl": {
        "source":      "credential_reference_data.js (the Common Exhibit Reference: which course each college articulates an exhibit to), kb/reference/coci_program_course_file.csv.gz (COCI program-to-course membership), tmc/source_data/coci_program_export_2026-06-17.csv (program titles and awards) and kb/reference/cb_course_basic_fall2025.csv (college codes). Built by pathways_with_cpl.py.",
        "formula":     "A COCI program (a degree or certificate in the Chancellor's Office Curriculum Inventory) counts when at least one course in it carries CPL at the same college. A course carries CPL when the Common Exhibit Reference lists it as that college's own course on an articulation, so the college grants credit for prior learning in it. A program counts once however many of its courses carry CPL. Programs and courses count when their COCI status is Active or Approved, the same rule as kb/_build_program_course_graph.py.",
        "assumptions": "Course matching is by college and course ID (subject plus number, spaces removed). General education pattern certificates are programs like any other.",
        "caveats":     "The program-course file does not list every program's courses, so the count is a lower bound.",
        "last_modified": "2026-12-07",
    },
    "veteran_sprint": {
        "source":      "Live CCCCO MAP CPL Dashboard feed (StarCollegeCount) and veteran_jst.json (veterans reported to MIS and JSTs uploaded to MAP, statewide and by college), plus the nightly MAP Custom Report load's default credit by college (map_dash_student_totals_daily) and the college identity list, for course credit only for basic training. The Aug 8 values are the exact counts in veteran_jst.json and kpi_history.json on Aug 8, 2026.",
        "formula":     "Headline = the number of Star Colleges. A college earns a star when the JSTs (Joint Services Transcripts, the military record of training and experience) uploaded to MAP are at least 75% of the veterans the college reported to MIS. JSTs uploaded is shown against the 30,000 Veteran Sprint goal. Course credit only for basic training = the credit colleges whose default credit for Basic Military Service in MAP gives units for a course and nothing else, which meets Veteran Sprint Goal 2. A course combined with area or elective units is the old style and does not count; area or elective units alone, the traditional way, do not count either; continuing education and partner entities stay out of the count. Military applied units = the feed's military population units. Each change compares today with Aug 8, 2026.",
        "assumptions": "Vet Sprint goal = 30,000 JSTs uploaded. A college's default is the set of default credit rows most of its JST students carry. The Aug 8 military applied units are the MAP card's own figure rounded to the nearest 1,000, so that row's change is approximate.",
        "caveats":     "The headline counts colleges, not students. The course credit only for basic training count has no stored Aug 8 value, so it shows no change, and it is held when the default credit reading is more than 2 days old.",
        "last_modified": "2026-12-22",
    },
    "apprenticeship_sprint": {
        "source":      "Live CCCCO MAP CPL Dashboard feed (apprentice students and units, statewide and by college), the MAP Custom Report's articulated exhibits (View_ArticulatedMAPExhibits) and the four sprint goals in kb/reference/apprenticeship_sprint_goals.json. Changes read kpi_history.json.",
        "formula":     "Headline = the apprentices MAP counts, against the Goal 1 target. Goal 2 = distinct exhibits that MAP tags with the apprenticeship and work-based learning mode and whose title names an apprenticeship, a journeyperson or a union program, with the distinct college courses they articulate to and the colleges that articulate them. Goal 4 = colleges with at least one apprentice in MAP. Each average is the apprentices' units divided by the apprentices.",
        "assumptions": "MAP's learning mode also covers internships, portfolios and work experience, so the title test keeps those out. The Aug 8 unit figures are the MAP card's own, rounded to the nearest 1,000, so their changes are whole percents and approximate.",
        "caveats":     "The Goal 2 counts are a lower bound: a trade exhibit whose title names no apprenticeship is left out. They count every such exhibit on file, including those built before the sprint year. Goal 3, and trade, union and region under Goal 4, have no measure in MAP yet and read TBA.",
        "last_modified": "2026-12-22",
    },
    "twenty_year_impact": {
        "source":      "CCCCO MAP CPL Dashboard (live scrape).",
        "formula":     "Direct pull of the 20-YEAR IMPACT metric. CCCCO applies a {TWENTY_YEAR_MULTIPLIER}x multiplier to one-year impact.",
        "assumptions": "Beacon Economics long-term earnings model; breakdowns by population are proportional splits.",
        "caveats":     "The multiplier lives on the CCCCO side — changing TWENTY_YEAR_MULTIPLIER here is for documentation only.",
        "last_modified": "2026-04-19",
    },

    # ── KPI Trends card ────────────────────────────────────────────
    "kpi_trends": {
        "source":      "kpi_history.json — one snapshot appended per day (idempotent; same-day runs overwrite).",
        "formula":     "For each metric, render today's value, the 30-day increase and the quarterly increase from Aug 8, 2026 (the first snapshot after the August duplicate-record cleanup). Students and units come first.",
        "assumptions": "Each change shows the number and the percent. Counts of colleges and titles show the number only.",
        "caveats":     "'Not on file yet' means no value exists for that date; tracking begins the first time the pipeline ran. Today's students and units are MAP's feed values; the snapshot file stores units truncated, so its latest transcribed value can read 1 lower.",
        "last_modified": "2026-04-19",
    },

    # ── College Activity card ─────────────────────────────────────
    "college_activity": {
        "source":      "CCCCO MAP CPL Dashboard via Cloudflare worker — per-college tier classifications.",
        "formula":     "Same 3-of-5 criteria as Active Colleges. Leading (≥3 met), Advancing (1-2 met), Inactive (<10 students and 0 units). Tiers sorted by criteria met desc, then by students desc.",
        "assumptions": "Criteria: Students ≥ {TIER_MIN_STUDENTS}; Units ≥ {TIER_MIN_UNITS}; Avg Units/Student ≥ {TIER_MIN_AVG_UNITS_PER_STUDENT}; Transcription Rate ≥ {TIER_MIN_TRANSCRIPTION_RATE_PCT}; Avg Transcribed/Student ≥ {TIER_MIN_AVG_TRANSCRIBED_PER_STUDENT}.",
        "caveats":     "⭐ indicates MAP Star College status (at least one criterion met). JST column derives from View_StudentAggregatedValues rows where Military Credits > 0.",
        "last_modified": "2026-04-19",
    },

    # ── MAP Articulation Analysis detail cards ────────────────────
    "exhibit-collaborative": {
        "source":      "Articulation columns: View_ArticulatedMAPExhibits (MAP Custom Reporting Module). Student columns: View_StudentAggregatedValues_APIDataset (MAP Custom Reporting Module), one row per student and college, test students left out.",
        "formula":     "Group rows by Collaborative Type. Count distinct exhibits, rows (credit recs), colleges, and disciplines per group.",
        "assumptions": "Categories: Local (college-specific), CCC Collaborative (statewide faculty workgroup), Industry/Other (anything else).",
        "caveats":     "An exhibit has exactly one Collaborative Type. '%' is each group's share of total credit recs.",
        "last_modified": "2026-04-19",
    },
    "exhibit-by-cpl-type": {
        "source":      "Articulation columns: View_ArticulatedMAPExhibits. Student columns: View_StudentAggregatedValues_APIDataset (MAP Custom Reporting Module), one row per student and college, test students left out.",
        "formula":     "Group by CPL Type. Count distinct exhibits, rows (credit recs), and colleges per type.",
        "assumptions": "Six CPL types: Standardized Assessment, Industry Certification, Credit By Exam, Portfolio Review, Military, Other.",
        "caveats":     "Each exhibit belongs to exactly one CPL type.",
        "last_modified": "2026-04-19",
    },
    "exhibit-by-mol": {
        "source":      "Articulation columns: View_ArticulatedMAPExhibits. Student columns: View_StudentAggregatedValues_APIDataset (MAP Custom Reporting Module), one row per student and college, test students left out.",
        "formula":     "Group by Mode of Learning code (S/I/A/H/N/M/O/G/P/J). Count exhibits, rows, colleges.",
        "assumptions": "Mode taxonomy defined by CCCCO; each exhibit carries one MoL code.",
        "caveats":     "Codes with very low counts (e.g. Justice-involved learning) reflect limited adoption, not missing data.",
        "last_modified": "2026-04-19",
    },
    "exhibit-by-discipline": {
        "source":      "Articulation columns: View_ArticulatedMAPExhibits. Student columns: View_StudentAggregatedValues_APIDataset (MAP Custom Reporting Module), one row per student and college, test students left out.",
        "formula":     "Group by CCC Discipline. Count exhibits, rows (credit recs), courses, colleges, and CCC Collaborative adoptions.",
        "assumptions": "A credit recommendation takes the discipline of its course's TOP code. One that counts toward a general education area or elective units names no course and sits in General Education Areas.",
        "caveats":     "Not Mapped holds a course with no TOP code in MAP and a TOP code the lookup does not list; its share is in the table.",
        "last_modified": "2026-12-15",
    },
    "exhibit-by-college": {
        "source":      "Articulation columns: View_ArticulatedMAPExhibits. Student columns: View_StudentAggregatedValues_APIDataset (MAP Custom Reporting Module), one row per student and college, test students left out.",
        "formula":     "Group rows by Articulation College. Count credit recs (rows), distinct exhibits, disciplines, CCC Collaborative rows, and Industry Certs.",
        "assumptions": "Each row represents one college-to-course articulation of one exhibit.",
        "caveats":     "Credit Recs > Exhibits is expected: one exhibit can articulate to multiple courses at the same college. Known inflation from duplicates in the raw export.",
        "last_modified": "2026-04-19",
    },
    "exhibit-top-50": {
        "source":      "Articulation columns: View_ArticulatedMAPExhibits. Student columns: View_StudentAggregatedValues_APIDataset (MAP Custom Reporting Module), one row per student and college, test students left out.",
        "formula":     "Group rows by ExhibitID, sum credit recommendations across all colleges, sort desc, take top 50.",
        "assumptions": "Ranking = total articulation count statewide.",
        "caveats":     "Ties broken by exhibit ID order. Counts reflect raw row counts and can include the known duplicate inflation.",
        "last_modified": "2026-04-19",
    },

    "articulations-by-course": {
        "source":      "Articulation columns: kb/coci_articulations.json — earned MAP articulations (View_ArticulatedMAPExhibits) resolved to the unified course-identity layer. Student columns: not on file yet (see the card notes).",
        "formula":     "Group earned articulations by unified course identity (C-ID/CCN when the row carries a CID Number, else a minted M-ID; multi-M-ID rows disambiguated by local Course Title). Per identity: count colleges that earned it, the modal credit recommendation, linked credential(s), and adoption leverage = peer colleges teaching the same identity that have not yet earned the articulation.",
        "assumptions": "One identity = one common course across colleges. Adoption leverage is a candidate list, not a guarantee — title-consistent membership only.",
        "caveats":     "GE-area articulations are excluded (routed separately). Adoption leverage counts every college teaching a course in the identity; subject spread is shown for information only and never withholds a college (ruled 2026-12-18).",
        "last_modified": "2026-05-22",
    },

    # ── Exhibit Adoption & Credit Recommendations (statewide_interactive.js) ──
    "statewide_adoption": {
        "source":      "View_ArticulatedMAPExhibits joined with college/district/region lookups from college_lookup.js.",
        "formula":     "For each statewide (CCC Collaborative) exhibit: count adopting colleges and list potential adopters (colleges that could adopt but haven't yet).",
        "assumptions": "Potential adopters = colleges in the CCC system not currently articulating this exhibit. Credit recs count each college-course pair separately.",
        "caveats":     "Interactive filters (CPL Type, Discipline, District, SW Region) narrow results client-side. Exports reflect current filter state.",
        "last_modified": "2026-04-19",
    },
}


def render_algo_details(card_id, params=None, container_style=None,
                        summary="How this is calculated"):
    """Return a collapsible <details> block with the algorithm description for a card.
    Returns empty string if no description is defined. Always collapsed by default.

    params: dict of KPI parameter values used for {PLACEHOLDER} interpolation.
            Defaults to KPI_PARAMETERS_DEFAULTS.
    container_style: optional inline CSS for the outer <details> element (use to
                     match the parent card's background if it sits outside a card).
    """
    desc = ALGO_DESCRIPTIONS.get(card_id)
    if not desc:
        return ""

    p = dict(KPI_PARAMETERS_DEFAULTS)
    if params:
        p.update({k: v for k, v in params.items() if not k.startswith("_")})
    # Derived format helpers
    try:
        p["TIER_MIN_TRANSCRIPTION_RATE_PCT"] = f"{float(p['TIER_MIN_TRANSCRIPTION_RATE']) * 100:.0f}%"
    except (ValueError, TypeError, KeyError):
        p["TIER_MIN_TRANSCRIPTION_RATE_PCT"] = "25%"

    def _fmt(s):
        if not isinstance(s, str):
            return s
        try:
            return s.format(**p)
        except (KeyError, IndexError, ValueError):
            return s

    rows = []
    for label, key in (("Source", "source"), ("Formula", "formula"),
                       ("Assumptions", "assumptions"), ("Caveats", "caveats")):
        v = desc.get(key)
        if v:
            rows.append(
                f'<div class="algo-row">'
                f'<span class="algo-label">{label}:</span> '
                f'<span class="algo-value">{_fmt(v)}</span>'
                f'</div>'
            )

    # Use sheet-provided last_modified if present, else fall back to desc
    lm_sheet = (params or {}).get("_last_modified", {}).get(card_id) if params else None
    lm = lm_sheet or desc.get("last_modified", "")
    meta = f'<div class="algo-meta">Description last updated: {lm}</div>' if lm else ""

    style_attr = f' style="{container_style}"' if container_style else ""
    return (
        f'<details class="algo-details"{style_attr}>'
        f'<summary>{summary}</summary>'
        f'<div class="algo-body">'
        + "".join(rows)
        + meta
        + '</div></details>'
    )


ALGO_DETAILS_CSS = """
/* ═══ Collapsible Algorithm Descriptions ═══ */
/* Every panel reads theme tokens (S352 UI pass). The base rules once assumed a
   dark ink card (white-alpha text, a mustard tint), and the cards that kept
   them, the two trend cards and the seven exhibit cards, now paint the opaque
   surface: in light their "How this is calculated" read white on white (1:1),
   and in dark the summary sat at 4.41:1. Text roles: muted for the summary and
   the meta line, body for the explanation, mustard-text for the labels. */
.algo-details {
    margin-top: 0.6rem;
    padding-top: 0.4rem;
    border-top: 1px dashed var(--border);
    font-size: 0.72rem;
}
.algo-details summary {
    cursor: pointer;
    color: var(--text-muted);
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    font-size: 0.6rem;
    padding: 0.3rem 0;
    user-select: none;
    list-style: none;
    display: flex;
    align-items: center;
    gap: 0.35rem;
}
.algo-details summary::-webkit-details-marker { display: none; }
.algo-details summary::before {
    content: "▸";
    display: inline-block;
    font-size: 0.65rem;
    transition: transform 0.15s ease;
    color: var(--mustard-text);
}
.algo-details[open] summary::before { transform: rotate(90deg); }
.algo-details summary:hover { color: var(--text-strong); }
.algo-details[open] summary { color: var(--mustard-text); }
.algo-details .algo-body {
    padding: 0.55rem 0 0.3rem;
    color: var(--text-body);
    line-height: 1.55;
}
.algo-details .algo-row { margin-bottom: 0.35rem; }
.algo-details .algo-label {
    font-weight: 700;
    color: var(--mustard-text);
    margin-right: 0.3rem;
    text-transform: uppercase;
    font-size: 0.62rem;
    letter-spacing: 0.4px;
}
.algo-details .algo-value { color: var(--text-body); }
.algo-details .algo-meta {
    margin-top: 0.6rem;
    font-size: 0.62rem;
    color: var(--text-muted);
    font-style: italic;
}
/* ═══ End Collapsible Algorithm Descriptions ═══ */
"""


def scan_attachments(attachments_dir):
    """Scan a local attachments directory with subfolders and return counts.
    Expected structure:
      Attachments/
        Activity 1/         ← activity-level attachments
        Activity 2/
        1.1 MAP Platform Development/  ← project-level attachments
        2.1 Credit Recommendations/
        (root-level files count toward total only)
    Returns dict:
      {"total": N, "root_files": N,
       "by_activity": {"1": N, "2": N, ...},
       "by_project": {"1.1": N, "2.1": N, ...}}
    """
    import re as _re
    result = {"total": 0, "root_files": 0, "by_activity": {}, "by_project": {}}
    if not attachments_dir or not os.path.isdir(attachments_dir):
        return result

    def _count_files(folder):
        """Count non-hidden files in a directory (non-recursive)."""
        if not os.path.isdir(folder):
            return 0
        return sum(1 for f in os.listdir(folder)
                   if os.path.isfile(os.path.join(folder, f)) and not f.startswith('.'))

    for entry in os.listdir(attachments_dir):
        fpath = os.path.join(attachments_dir, entry)
        if entry.startswith('.'):
            continue
        if os.path.isfile(fpath):
            result["root_files"] += 1
            result["total"] += 1
        elif os.path.isdir(fpath):
            count = _count_files(fpath)
            result["total"] += count
            # Match "Activity N" folders
            m_act = _re.match(r'^Activity\s+(\d+)', entry, _re.IGNORECASE)
            if m_act:
                result["by_activity"][m_act.group(1)] = count
                continue
            # Match "N.N Project Name" folders
            m_proj = _re.match(r'^(\d+\.\d+)', entry)
            if m_proj:
                pid = m_proj.group(1)
                result["by_project"][pid] = count
                # Also roll up to activity
                act_num = pid.split(".")[0]
                result["by_activity"][act_num] = result["by_activity"].get(act_num, 0) + count
    return result


def ensure_attachment_subfolders(attachments_dir, projects):
    """Create subfolders for each Activity and Project if they don't exist.
    Called during pipeline run to auto-create folders for new projects.
    """
    if not attachments_dir or not os.path.isdir(attachments_dir):
        return 0
    created = 0
    activities_seen = set()
    for p in projects:
        pid = p.get("id", "")
        name = p.get("name", "")
        if not pid:
            continue
        act_num = pid.split(".")[0]
        # Create Activity folder
        if act_num not in activities_seen:
            activities_seen.add(act_num)
            act_folder = os.path.join(attachments_dir, f"Activity {act_num}")
            if not os.path.exists(act_folder):
                os.makedirs(act_folder, exist_ok=True)
                created += 1
        # Create project folder (skip sub-population rows like 3.1.1)
        if pid.count(".") == 1 and name:
            # Sanitize folder name
            safe_name = "".join(c for c in name if c.isalnum() or c in " -_&().").strip()
            proj_folder = os.path.join(attachments_dir, f"{pid} {safe_name}")
            if not os.path.exists(proj_folder):
                os.makedirs(proj_folder, exist_ok=True)
                created += 1
    return created


def read_project_config():
    """Dashboard title / project id / attachments URL / description.
    Excel-retirement P2: sourced from kb/dashboard_config.json `project_config`
    (was Project List rows 1-2). Same 4-key return shape as before.
    """
    pc = load_dashboard_config().get("project_config", {})
    return {
        "title": str(pc.get("title") or "CPL Initiative").strip(),
        "project_id": str(pc.get("project_id") or "").strip(),
        "attachments_url": str(pc.get("attachments_url") or "").strip(),
        "description": str(pc.get("description") or "").strip(),
    }


# ── Official CPL Workplan Goal Definitions ─────────────────────────
# Source: CCCCO Vision 2030 Credit for Prior Learning Workplan
CPL_GOALS = {
    "Goal 1": {
        "title": "Expand Equitable CPL Access & Boost Student Success",
        "target": "By 2030, expand CPL opportunities for at least 250,000 Californians, including 220,000 working adults and apprentices, and 30,000 veterans.",
        "bullets": [
            "Offer or award CPL using 1,000 statewide credit recommendations from 25 faculty/industry workgroups",
            "80% of CPL recipients report improvements in savings, belonging, well-being, completion, and career prospects",
            "500 personal success stories documented in MAP",
        ],
        "stretch": "Stretch: Serve 500,000 learners (450K adults + 50K veterans); 3,000 credit recommendations from 40 workgroups; 90% reporting improvements; 1,000 success stories",
    },
    "Goal 2": {
        "title": "Build a Unified, Interoperable, Student-Centered CPL System",
        "target": "By 2030, build a unified statewide CPL system with CPL-embedded outreach pathways, interoperable data, and seamless student experiences.",
        "bullets": [
            "MAP platform serving all 116 colleges with AI-enhanced tools and credential matching",
            "Full interoperability with CCCApply, eTranscript, MIS, and Credential Engine",
            "Statewide CPL data infrastructure tracking offers, awards, transcription, and student outcomes",
        ],
        "stretch": "",
    },
    "Goal 3": {
        "title": "Sustainable Policies, Resources & Professional Learning",
        "target": "By 2030, establish clear CPL policies, sustainable resources, professional development, and best practices across all colleges.",
        "bullets": [
            "Permanent CPL operational funding secured ($5\u20137.5M ongoing)",
            "Title 5 \u00a755050 regulatory updates reducing residency and access barriers",
            "1,000+ staff, faculty, and administrators trained in CPL implementation",
            "Scalable technical assistance model for all 116 colleges",
        ],
        "stretch": "",
    },
}

# ── The Vision 2030 actions the CPL Workplan addresses ─────────────
# Verbatim from the Vision 2030: Credit for Prior Learning Workplan (July 2025,
# p. 1; map.rccd.edu/wp-content/uploads/2025/07/credit-for-prior-learning-workplan.pdf).
# One list for both views that state them: the Vision 2030 tab's cards
# (render_vision_2030_html) and CPL_DATA.vision2030.actions (the annual report).
# Until S365 each view carried its own wording, and the tab's matched no source.
V2030_ACTIONS = [
    {"id": "Action 1a", "desc": "Scale Credit for Prior Learning opportunities with a focus on military "
                                "service, apprenticeships, and technical industry certifications, including "
                                "service corps programs."},
    {"id": "Action 5", "desc": "Provide flexible course scheduling and credit for prior learning opportunities "
                               "to optimize working learners’ abilities to reach their educational goals "
                               "in an efficient timeline."},
]


def fmt_date(val):
    if isinstance(val, datetime):
        return val.strftime("%Y-%m-%d")
    return str(val) if val else ""


def fmt_number(val):
    """Format a number with commas for display (e.g. 42620 -> '42,620').
    Handles both numeric types and string representations of numbers.
    """
    if val is None or val == "":
        return ""
    # If it's already numeric, format directly
    if isinstance(val, (int, float)):
        if float(val) == int(val):
            return f"{int(val):,}"
        return f"{val:,.1f}"
    # Try to parse string as number (e.g. '42620' -> 42,620)
    s = str(val).strip().replace(",", "")
    try:
        n = float(s)
        if n == int(n):
            return f"{int(n):,}"
        return f"{n:,.1f}"
    except ValueError:
        return str(val)


def id_sys_label(v):
    """Display label for the id_system CLASSIFICATION value (cosmetic only).

    M-ID -> MID, C-ID -> CID, CCN-ID -> CCNID. The stored value is unchanged
    (so every `== "M-ID"` comparison still works); this maps ONLY at render
    sites. Pass-through for any other value ("Course"/"Unified"/"Stand-Alone").
    """
    return {"M-ID": "MID", "C-ID": "CID", "CCN-ID": "CCNID"}.get(v, v or "")


def fmt_dollars(val):
    """Format a numeric value as dollars with smart scaling.
    - Millions: $X.XM (e.g., 6000000 -> $6.0M)
    - Thousands: $XXK (e.g., 50000 -> $50K)
    - Exact: $XXX (e.g., 999 -> $999)
    Handles None and non-numeric gracefully (returns $0).
    """
    if val is None or val == "":
        return "$0"
    # Convert to float
    try:
        if isinstance(val, str):
            num = float(val.replace(",", "").replace("$", "").strip())
        else:
            num = float(val)
    except (ValueError, AttributeError):
        return "$0"

    if num == 0:
        return "$0"

    # Determine scaling
    abs_num = abs(num)
    if abs_num >= 1_000_000:
        # Millions
        return f"${num / 1_000_000:.1f}M".rstrip('0').rstrip('.')
    elif abs_num >= 1_000:
        # Thousands
        return f"${num / 1_000:.0f}K"
    else:
        # Exact dollars
        return f"${num:,.0f}"


def substitute_kpi(text, kpi_value):
    """Replace {KPI} tokens in text with the formatted KPI metric value."""
    if not text or not kpi_value:
        return text or ""
    formatted = fmt_number(kpi_value)  # handles both numeric and string values
    return str(text).replace("{KPI}", formatted)


def cell_val(ws, row, col, default=""):
    v = ws.cell(row=row, column=col).value
    return v if v is not None else default


def archive_updates_to_log(excel_path):
    """Auto-archive: copy current Project List notes (col P/Q) into the Update Log tab.
    Only adds a row if the project ID + date + note combo doesn't already exist.
    This runs before the read-only passes so the log is always up to date.
    """
    from openpyxl import load_workbook as _lwb
    try:
        wb = _lwb(excel_path)
    except Exception as e:
        print(f"  (Skipping update archive — cannot open Excel for writing: {e})")
        return

    # Ensure Update Log tab exists with headers
    if "Update Log" not in wb.sheetnames:
        ws_log = wb.create_sheet("Update Log")
    else:
        ws_log = wb["Update Log"]

    # Set up headers if missing or wrong
    # Col 4 = Type: "update" or "workplan" to distinguish note sources
    if ws_log.cell(1, 1).value != "Project ID" or ws_log.cell(1, 4).value != "Type":
        ws_log.cell(1, 1, "Project ID")
        ws_log.cell(1, 2, "Date")
        ws_log.cell(1, 3, "Note")
        ws_log.cell(1, 4, "Type")
        # Bold headers
        from openpyxl.styles import Font
        bold = Font(bold=True)
        for c in range(1, 5):
            ws_log.cell(1, c).font = bold

    # Read existing log entries to avoid duplicates
    # Also track the most recent note text per project per type for auto-stamp detection
    existing = set()
    latest_by_pid = {}  # pid -> {"update": (date, note), "workplan": (date, note)}
    for r in range(2, ws_log.max_row + 1):
        eid = str(ws_log.cell(r, 1).value or "").strip()
        edate = ws_log.cell(r, 2).value
        enote = str(ws_log.cell(r, 3).value or "").strip()
        etype = str(ws_log.cell(r, 4).value or "update").strip()
        if isinstance(edate, datetime):
            edate = edate.strftime("%Y-%m-%d")
        else:
            edate = str(edate or "").strip()
        existing.add((eid, edate, enote, etype))
        # Track latest note per project per type
        if eid not in latest_by_pid:
            latest_by_pid[eid] = {}
        prev = latest_by_pid[eid].get(etype)
        if prev is None or edate >= prev[0]:
            latest_by_pid[eid][etype] = (edate, enote)

    # Read Project List and archive notes from both col P (update) and col V (workplan)
    # Auto-stamp col Q if either P or V changed since last log entry
    ws_pl = wb["Project List"]
    today_str = _now_pt().strftime("%Y-%m-%d")
    archived = 0
    auto_stamped = 0
    for r in range(4, ws_pl.max_row + 1):
        pid = cell_val(ws_pl, r, COL_ID, "")
        if not pid:
            continue
        pid = str(pid).strip()
        update_note = str(cell_val(ws_pl, r, COL_UPDATE, "")).strip()
        wp_note = str(cell_val(ws_pl, r, COL_WP_NOTES, "")).strip()

        if not update_note and not wp_note:
            continue

        # Check if either note changed → auto-stamp column Q
        pid_latest = latest_by_pid.get(pid, {})
        prev_update = pid_latest.get("update")
        prev_wp = pid_latest.get("workplan")
        changed = False
        if update_note and (prev_update is None or update_note != prev_update[1]):
            changed = True
        if wp_note and (prev_wp is None or wp_note != prev_wp[1]):
            changed = True

        if changed:
            ws_pl.cell(row=r, column=COL_UPDATE_DATE, value=today_str)
            auto_stamped += 1
            date_str = today_str
        else:
            date_val = cell_val(ws_pl, r, COL_UPDATE_DATE, "")
            if isinstance(date_val, datetime):
                date_str = date_val.strftime("%Y-%m-%d")
            else:
                date_str = str(date_val or "").strip()
            if not date_str:
                ws_pl.cell(row=r, column=COL_UPDATE_DATE, value=today_str)
                auto_stamped += 1
                date_str = today_str

        # Archive update note (col P)
        if update_note:
            key = (pid, date_str, update_note, "update")
            if key not in existing:
                next_row = ws_log.max_row + 1
                ws_log.cell(next_row, 1, pid)
                ws_log.cell(next_row, 2, date_str)
                ws_log.cell(next_row, 3, update_note)
                ws_log.cell(next_row, 4, "update")
                existing.add(key)
                archived += 1

        # Archive workplan note (col V)
        if wp_note:
            key = (pid, date_str, wp_note, "workplan")
            if key not in existing:
                next_row = ws_log.max_row + 1
                ws_log.cell(next_row, 1, pid)
                ws_log.cell(next_row, 2, date_str)
                ws_log.cell(next_row, 3, wp_note)
                ws_log.cell(next_row, 4, "workplan")
                existing.add(key)
                archived += 1

    needs_save = archived > 0 or auto_stamped > 0
    if needs_save:
        try:
            wb.save(excel_path)
            if archived > 0:
                print(f"  Archived {archived} new note(s) to Update Log")
            if auto_stamped > 0:
                print(f"  Auto-stamped {auto_stamped} date(s) in column Q")
        except PermissionError:
            print(f"  (Skipping update archive — Excel file is locked)")
    else:
        print(f"  Update Log up to date (no new notes)")
    wb.close()


def read_update_log(wb):
    """Read the Update Log tab and return a dict of project_id -> list of
    {date, note, type}, sorted from newest to oldest.
    Type is 'update' (col P) or 'workplan' (col V)."""
    log = {}
    if "Update Log" not in wb.sheetnames:
        return log

    ws = wb["Update Log"]
    for r in range(2, ws.max_row + 1):
        pid = str(ws.cell(r, 1).value or "").strip()
        if not pid:
            continue
        # D.* sub-population helper rows were retired (vestigial — nothing
        # consumed their values); skip their orphaned update-log entries so
        # they don't linger in CPL_Data.js without a matching project card.
        if pid.startswith("D."):
            continue
        date_val = ws.cell(r, 2).value
        note = str(ws.cell(r, 3).value or "").strip()
        ntype = str(ws.cell(r, 4).value or "update").strip()
        if not note:
            continue
        if isinstance(date_val, datetime):
            date_str = date_val.strftime("%Y-%m-%d")
        else:
            date_str = str(date_val or "").strip()
        log.setdefault(pid, []).append({"date": date_str, "note": note, "type": ntype})

    # Sort each project's notes newest-first
    for pid in log:
        log[pid].sort(key=lambda x: x["date"], reverse=True)

    return log


def read_projects(wb):
    ws = wb["Project List"]
    projects = []

    for r in range(4, ws.max_row + 1):
        pid = cell_val(ws, r, COL_ID, None)
        if not pid:
            break

        # ── percentage ──
        pct_raw = cell_val(ws, r, COL_PCT, 0)
        if isinstance(pct_raw, (int, float)):
            pct = int(round(pct_raw * 100)) if pct_raw <= 1 else int(pct_raw)
        else:
            pct = 0

        # ── KPI columns ──
        kpi_metric = cell_val(ws, r, COL_KPI_METRIC, None)
        kpi_unit   = cell_val(ws, r, COL_KPI_UNIT, "")
        kpi_g2526  = cell_val(ws, r, COL_KPI_G2526, "")
        kpi_s2526  = cell_val(ws, r, COL_KPI_S2526, "")
        kpi_g2627  = cell_val(ws, r, COL_KPI_G2627, "")
        kpi_s2627  = cell_val(ws, r, COL_KPI_S2627, "")
        kpi_g2728  = cell_val(ws, r, COL_KPI_G2728, "")
        kpi_s2728  = cell_val(ws, r, COL_KPI_S2728, "")
        kpi_g2829  = cell_val(ws, r, COL_KPI_G2829, "")
        kpi_s2829  = cell_val(ws, r, COL_KPI_S2829, "")
        kpi_g2930  = cell_val(ws, r, COL_KPI_G2930, "")
        kpi_s2930  = cell_val(ws, r, COL_KPI_S2930, "")
        wp_notes   = cell_val(ws, r, COL_WP_NOTES, "")
        kpi_order  = cell_val(ws, r, COL_KPI_ORDER, None)
        override   = cell_val(ws, r, COL_OVERRIDE, None)

        # ── raw text fields (before substitution) ──
        desc_raw       = str(cell_val(ws, r, COL_DESC, ""))
        milestones_raw = str(cell_val(ws, r, COL_MILESTONES, ""))
        update_raw     = str(cell_val(ws, r, COL_UPDATE, ""))

        # ── {KPI} substitution ──
        desc       = substitute_kpi(desc_raw, kpi_metric)
        milestones = substitute_kpi(milestones_raw, kpi_metric)
        update     = substitute_kpi(update_raw, kpi_metric)

        projects.append({
            "id":            str(pid),
            "name":          cell_val(ws, r, COL_NAME, ""),
            "desc":          desc,
            "activity":      cell_val(ws, r, COL_ACTIVITY, ""),
            "v2030":         cell_val(ws, r, COL_V2030, ""),
            "goal":          cell_val(ws, r, COL_GOAL, ""),
            "budget_source": cell_val(ws, r, COL_BUDGET_SRC, ""),
            "budget":        cell_val(ws, r, COL_BUDGET, ""),
            "lead":          cell_val(ws, r, COL_LEAD, ""),
            "team":          cell_val(ws, r, COL_TEAM, ""),
            "status":        cell_val(ws, r, COL_STATUS, ""),
            "pct":           pct,
            "start":         fmt_date(cell_val(ws, r, COL_START, "")),
            "end":           fmt_date(cell_val(ws, r, COL_END, "")),
            "milestones":    milestones,
            "update":        update,
            "update_date":   fmt_date(cell_val(ws, r, COL_UPDATE_DATE, "")),
            "kpi_metric":    fmt_number(kpi_metric) if kpi_metric is not None else "",
            "kpi_unit":      str(kpi_unit),
            "count_note":    "",
            "kpi_goal_2526": fmt_number(kpi_g2526) if isinstance(kpi_g2526, (int, float)) else str(kpi_g2526) if kpi_g2526 else "",
            "kpi_stretch_2526": fmt_number(kpi_s2526) if isinstance(kpi_s2526, (int, float)) else str(kpi_s2526) if kpi_s2526 else "",
            "kpi_goal_2627": fmt_number(kpi_g2627) if isinstance(kpi_g2627, (int, float)) else str(kpi_g2627) if kpi_g2627 else "",
            "kpi_stretch_2627": fmt_number(kpi_s2627) if isinstance(kpi_s2627, (int, float)) else str(kpi_s2627) if kpi_s2627 else "",
            "kpi_goal_2728": fmt_number(kpi_g2728) if isinstance(kpi_g2728, (int, float)) else str(kpi_g2728) if kpi_g2728 else "",
            "kpi_stretch_2728": fmt_number(kpi_s2728) if isinstance(kpi_s2728, (int, float)) else str(kpi_s2728) if kpi_s2728 else "",
            "kpi_goal_2829": fmt_number(kpi_g2829) if isinstance(kpi_g2829, (int, float)) else str(kpi_g2829) if kpi_g2829 else "",
            "kpi_stretch_2829": fmt_number(kpi_s2829) if isinstance(kpi_s2829, (int, float)) else str(kpi_s2829) if kpi_s2829 else "",
            "kpi_goal_2930": fmt_number(kpi_g2930) if isinstance(kpi_g2930, (int, float)) else str(kpi_g2930) if kpi_g2930 else "",
            "kpi_stretch_2930": fmt_number(kpi_s2930) if isinstance(kpi_s2930, (int, float)) else str(kpi_s2930) if kpi_s2930 else "",
            "workplan_notes": substitute_kpi(str(wp_notes), kpi_metric),
            "kpi_order": int(kpi_order) if isinstance(kpi_order, (int, float)) and kpi_order else None,
            "override": override,
            "excel_row": r,
        })

    return projects


# ── Excel→Supabase Phase 2 (PR-4): build the project list from Supabase ──────
# Supabase `public.projects` column → read_projects() field name. The 6 renames
# (description/workplan_activity/vision_2030_action/cpl_goal/latest_update/
# wp_notes) + 3 type-changed columns (percent_complete/start_date/end_date) are
# handled in build_projects_from_supabase(); the rest keep their Excel names.
#
# The KPI goal/stretch ladder (kpi_goal_2526 … kpi_stretch_2930) is sourced from
# workplan_goals (the Phase-1 source of truth), NOT Excel — Phase 3 / PR-1.
# _build_wg_ladder() reads it; load_projects() enriches each project. A NULL year
# value renders as "" (blank — distinct from a literal 0, which stays "0"). The
# blank-vs-0 conflation that previously kept the ladder on Excel was fixed at the
# source (workplan_goals: the 11 genuinely-blank cells NULLed — 4.1.3/4.1.4 final
# STRETCH + all of 5.1 — while project 1.4's two real "0" targets were kept). The
# per-project Excel ladder is retained as a fallback (and read_projects() is the
# total-outage fallback in load_projects) until read_projects() is sunset.
_LADDER_SUFFIXES = ("2526", "2627", "2728", "2829", "2930")


def _empty_ladder():
    # kpi_current_<year> (S649): each year's own Current, so the reports print
    # the pair of the year they name (Sam's ruling,
    # `sam-annual-goals-every-year-editable-2026-10-19`). Blank here; filled by
    # apply_project_current from the Annual Goals row, the tab's one rule.
    d = {}
    for prefix in ("kpi_goal_", "kpi_stretch_", "kpi_current_"):
        for suffix in _LADDER_SUFFIXES:
            d[prefix + suffix] = ""
    d["kpi_current_summary"] = ""
    return d


# Phase 3 / PR-1: year-suffix → workplan_goals column. GOAL rows feed kpi_goal_*,
# STRETCH rows feed kpi_stretch_*.
_WG_YEAR_COL = {
    "2526": "yr_2025_26", "2627": "yr_2026_27", "2728": "yr_2027_28",
    "2829": "yr_2028_29", "2930": "yr_2029_30",
}


def _build_wg_ladder():
    """KPI goal/stretch ladder per project id, sourced from workplan_goals (the
    Phase-1 source of truth; Phase 3 / PR-1 repoint). A NULL year value renders
    as "" (blank — distinct from a literal 0, which fmt_number keeps as "0"), so
    the ladder is now lossless from Supabase after the blank-vs-0 fix. Returns {}
    if workplan_goals is unavailable — load_projects() then falls back to the
    per-project Excel ladder (and read_projects() is the total-outage fallback)."""
    try:
        from kb._load_workplan_goals import load_workplan_goals_full as _f
    except ImportError:
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), "kb"))
        from _load_workplan_goals import load_workplan_goals_full as _f
    try:
        rows, _assocs, _fetched, _src = _f()
    except Exception:
        return {}
    out = {}
    for r in rows:
        if r.get("kind") != "project":
            continue
        pid = r.get("activity_id")
        prefix = {"GOAL": "kpi_goal_", "STRETCH": "kpi_stretch_"}.get(r.get("row_type"))
        if not pid or not prefix:
            continue
        d = out.setdefault(pid, {})
        for suffix, col in _WG_YEAR_COL.items():
            v = r.get(col)
            d[prefix + suffix] = "" if v is None else fmt_number(v)
    return out


def build_projects_from_supabase(supabase_rows):
    """Reshape Supabase `public.projects` rows into the exact field contract
    read_projects() emits, so every downstream consumer is unaffected.

    - The 6 renamed columns map back to desc/activity/v2030/goal/update/
      workplan_notes; pct/start/end/update_date coerce via the same pct logic
      and fmt_date read_projects() uses (idempotent on already-formatted values).
    - The ladder is left blank here (see module note above) — load_projects()
      enriches it from Excel for exact parity.
    - `override` is None (verified unpopulated in Excel — a true no-op). The old
      `excel_row` field is no longer emitted at all (the Excel "Update" deep-link
      it fed was removed in Excel-retirement P1).

    Returns a list of project dicts (the 34 real grid-card projects).
    """
    out = []
    for row in supabase_rows:
        pid = str(row.get("id"))
        pct_raw = row.get("percent_complete")
        try:
            pct = int(round(float(pct_raw))) if pct_raw not in (None, "") else 0
        except (TypeError, ValueError):
            pct = 0
        kpi_metric_raw = row.get("kpi_metric")
        kpi_order_raw = row.get("kpi_order")
        proj = {
            "id":            pid,
            "name":          row.get("name") or "",
            "desc":          row.get("description") or "",
            "activity":      row.get("workplan_activity") or "",
            "v2030":         row.get("vision_2030_action") or "",
            "goal":          row.get("cpl_goal") or "",
            "budget_source": row.get("budget_source") or "",
            "budget":        row.get("budget") or "",
            "lead":          row.get("lead") or "",
            "team":          row.get("team") or "",
            "status":        row.get("status") or "",
            "pct":           pct,
            "start":         fmt_date(row.get("start_date") or ""),
            "end":           fmt_date(row.get("end_date") or ""),
            "milestones":    row.get("milestones") or "",
            "update":        row.get("latest_update") or "",
            "update_date":   fmt_date(row.get("update_date") or ""),
            "kpi_metric":    fmt_number(kpi_metric_raw) if kpi_metric_raw not in (None, "") else "",
            "kpi_unit":      str(row.get("kpi_unit") or ""),
            # How the annual goal numbers are counted (projects.count_note, Sam
            # 2026-10-12) — edited on Annual Workplan Goals, shown on the cards
            # and sent to the report generator.
            "count_note":    str(row.get("count_note") or ""),
            "workplan_notes": row.get("wp_notes") or "",
            "kpi_order":     int(kpi_order_raw) if isinstance(kpi_order_raw, (int, float)) and kpi_order_raw else None,
            "override":      None,
        }
        proj.update(_empty_ladder())
        out.append(proj)
    return out


def load_projects(wb):
    """Phase 2 (PR-4) project loader with three-tier resilience:
    Supabase → daily snapshot → Excel (read_projects).

    Returns (projects, fetched_at, source) where:
      - projects: the read_projects()-shaped list = the 34 Supabase-sourced real
        projects. Each real project's KPI ladder is enriched from workplan_goals
        (Phase 3 / PR-1; the Excel ladder is the per-project fallback). (The 15
        Excel-only D.* sub-population helper rows were retired as vestigial —
        nothing consumed their values; `excel_row` is no longer enriched or
        published either, as of Excel-retirement P1.)
      - fetched_at: 'YYYY-MM-DD' (today on a fresh fetch; the snapshot's date
        on fallback; today on the Excel fallback).
      - source: 'supabase' | 'snapshot' | 'excel'.

    On the Excel fallback (both Supabase and the snapshot unavailable) the
    read_projects() output is returned minus the retired D.* rows — the
    ultimate safety net.
    """
    excel_projects = read_projects(wb)
    excel_ladder_by_id = {
        p["id"]: {k: v for k, v in p.items()
                  if k.startswith("kpi_goal_") or k.startswith("kpi_stretch_")}
        for p in excel_projects
    }
    # Phase 3 / PR-1: the ladder now comes from workplan_goals (lossless after
    # the blank-vs-0 fix); excel_ladder_by_id is the per-project fallback.
    wg_ladder_by_id = _build_wg_ladder()

    try:
        try:
            from kb._load_projects import load_projects_full as _load_proj_full
        except ImportError:
            sys.path.insert(0, os.path.join(os.path.dirname(__file__), "kb"))
            from _load_projects import load_projects_full as _load_proj_full
        supa_rows, fetched_at, source = _load_proj_full()
        real = build_projects_from_supabase(supa_rows)
        # Enrich each real project's KPI ladder from workplan_goals (Phase 3 /
        # PR-1), falling back to the per-project Excel ladder when wg lacks it.
        # (excel_row is no longer enriched — the Excel "Update" deep-link it fed
        # was removed in Excel-retirement P1, 2026-06-01.)
        for p in real:
            ladder = wg_ladder_by_id.get(p["id"]) or excel_ladder_by_id.get(p["id"])
            if ladder:
                p.update(ladder)
        print(f"  Projects: {len(real)} from Supabase ({source}, as of {fetched_at})")
        return real, fetched_at, source
    except Exception as e:
        print(f"  Projects: Supabase + snapshot unavailable ({e}); "
              f"falling back to Excel read_projects().")
        # Excel fallback drops the retired D.* sub-population helper rows too, and
        # strips excel_row (the deep-link it fed was removed in P1).
        excel_real = [p for p in excel_projects if not str(p["id"]).startswith("D.")]
        for p in excel_real:
            p.pop("excel_row", None)
        return excel_real, _now_pt().strftime("%Y-%m-%d"), "excel"


def read_config_overrides():
    """Dashboard config overrides (workplan-chart baselines, Vision 2030 progress
    %, savings fallback, …). Excel-retirement P2: sourced from
    kb/dashboard_config.json `config_overrides` (was Project List Col AG, which
    was empty — every consumer `.get(key, default)`s with an inline fallback, so
    an empty map renders exactly as before).

    Supported keys (case-insensitive, upper-cased here to match the consumers):
      BASE_MIL, BASE_WF, BASE_APP         — workplan chart 2024 baselines
      ACTUAL_2025_MIL, ACTUAL_2025_WF,     — workplan chart 2025 actuals
      ACTUAL_2025_APP, ACTUAL_2025_TOTAL
      V2030_G2_PROGRESS, V2030_G3_PROGRESS — Vision 2030 % (Goal 1 is measured:
                                            students over 250,000); TBA until set
      V2030_G2_CURRENT, V2030_G3_CURRENT   — Vision 2030 status text; none until set
      SAVINGS_DEFAULT                       — estimated savings fallback
    """
    raw = load_dashboard_config().get("config_overrides", {})
    overrides = {str(k).strip().upper(): v for k, v in raw.items()}
    if overrides:
        print(f"  Config overrides from kb/dashboard_config.json: {list(overrides.keys())}")
    return overrides


def _kpi_int(kpis, key, default):
    """A headline KPI's value as an int ("14,195" -> 14195), or the default."""
    try:
        return int(str(kpis.get(key, {}).get("value", default)).replace(",", ""))
    except (ValueError, TypeError, AttributeError):
        return int(default)


def _bar_width(pct):
    """A progress fill's width, held to 0-100. A fill wider than its track
    (Goal 1's credit recommendations wrote width:1419.5%) is clipped by the
    track's overflow and says nothing the label does not."""
    return f"{max(0.0, min(float(pct), 100.0)):.1f}"


V2030_STUDENT_TARGET = 250000


def vision_2030_goals(kpis, config_overrides=None):
    """The three CPL goals' figures, once, for the Vision 2030 tab and the annual
    report (CPL_DATA.vision2030).

    Sam, Open Asks Sheet 66 card 1, 2026-10-11 23:44Z, his own call: "One set, as
    proposed". Until then the tab divided MAP's credit recommendations by the
    workplan's 1,000 workgroup recommendations (a full bar labeled 1419.5%) and
    painted Goal 3 at a fixed 65%, while the report measured students and stated
    the generator's 55% and 60% for Goals 2 and 3. Now:
      * Goal 1 measures students against 250,000; the credit recommendation count
        is named without a percent of the workgroup target;
      * Goals 2 and 3 show the figure and line set in kb/dashboard_config.json
        (V2030_G2_PROGRESS, V2030_G2_CURRENT, V2030_G3_PROGRESS,
        V2030_G3_CURRENT), and TBA until they are set; no default stands in;
      * Goal 2 keeps its line for active colleges.
    `progress` is a whole percent, or None for TBA."""
    co = config_overrides or {}
    students = _kpi_int(kpis, "cumulative_students", "42620")
    recs = _kpi_int(kpis, "credit_recommendations", "576")
    colleges = _kpi_int(kpis, "active_colleges", "84")

    def set_pct(key):
        v = co.get(key)
        if v is None or str(v).strip() == "":
            return None
        try:
            return int(round(max(0.0, min(float(v), 100.0))))
        except (TypeError, ValueError):
            return None

    def set_line(key):
        v = co.get(key)
        line = str(v).strip() if v is not None else ""
        return line or None

    g1 = int(round(min(students / V2030_STUDENT_TARGET * 100, 100)))
    return [
        {"id": "Goal 1", "progress": g1,
         "lines": [f"Students: {fmt_number(students)} of 250,000",
                   f"Credit recommendations in MAP: {fmt_number(recs)}"]},
        {"id": "Goal 2", "progress": set_pct("V2030_G2_PROGRESS"),
         "lines": [x for x in (set_line("V2030_G2_CURRENT"),
                               f"Active colleges: {colleges} of 116") if x]},
        {"id": "Goal 3", "progress": set_pct("V2030_G3_PROGRESS"),
         "lines": [x for x in (set_line("V2030_G3_CURRENT"),) if x]},
    ]


def render_vision_2030_html(kpis, config_overrides=None):
    """The Vision 2030 tab's section, from its start marker through its end marker.

    S365's UI pass moved this out of main() so it can be rendered and tested on
    its own. The pane's figures are unchanged from the inline version; what
    changed is the markup:
      * the actions are V2030_ACTIONS, the workplan's own words, shared with
        CPL_DATA.vision2030 (the annual report);
      * each bar is aria-hidden, because the label beside it carries every
        number the bar paints, and its width is held to 0-100;
      * the goal cards' inline styles became classes (.goal-title,
        .goal-target, .goal-bullets, .goal-progress-label) in the template's
        <style>, where the 390px layout fix lives too.
    """
    esc = html_escape

    def goal_card(f):
        """A goal measured shows its bar and percent; one not yet measured shows
        no bar and says TBA (an empty bar would read as 0%)."""
        g = CPL_GOALS[f["id"]]
        bullets = "".join(f'\n                        <li>{esc(b)}</li>' for b in g["bullets"])
        pct = f["progress"]
        bar = ('' if pct is None else
               '\n                        <div class="goal-progress-bar" aria-hidden="true">'
               f'\n                            <div class="goal-progress-fill" style="width:{_bar_width(pct)}%;"></div>'
               '\n                        </div>')
        label = " &nbsp;|&nbsp; ".join(
            [f"Progress: {pct}%" if pct is not None else "Progress: TBA"] + [esc(x) for x in f["lines"]])
        return (
            '\n                <div class="vision-card">'
            f'\n                    <h3 class="goal-title">{esc(g["title"])}</h3>'
            f'\n                    <p class="goal-target">{esc(g["target"])}</p>'
            f'\n                    <ul class="goal-bullets">{bullets}'
            '\n                    </ul>'
            '\n                    <div class="goal-progress">'
            + bar +
            f'\n                        <span class="goal-progress-label">{label}</span>'
            '\n                    </div>'
            '\n                </div>\n'
        )

    actions = "".join(
        '\n                <div class="vision-card">'
        f'\n                    <h3>Vision 2030 {esc(a["id"])}</h3>'
        f'\n                    <p>{esc(a["desc"])}</p>'
        '\n                </div>\n'
        for a in V2030_ACTIONS)

    out = ('<!-- Vision 2030 Section -->'
           '\n        <div class="vision-section">'
           '\n            <h2>Vision 2030 Alignment</h2>'
           '\n'
           '\n            <div class="vision-grid">'
           + actions
           + "".join(goal_card(f) for f in vision_2030_goals(kpis, config_overrides))
           + '            </div>'
           '\n        </div>')
    return out + '\n        <!-- End Vision 2030 Section -->\n        '


def render_annual_goals_table_html(annual_goals, activities=None, fy=None):
    """
    Render the Annual Workplan Goals as a static HTML table
    at the bottom of the dashboard. Shows GOAL, CURRENT, STRETCH for each row,
    each a five-year ladder (S426: one Current per year). `fy` is the fiscal
    year the live rows print under (defaults to the year the run is in).

    `activities` (optional) — the Supabase Activity rows, used to build the
    association-editor option list (`data-activities`) on each chip cell so the
    same click-to-edit popover that works on the grouped section also works
    here. This table is the one actually visible in the workplan-goals tab
    today (it's injected after — and into the same markers as —
    render_workplan_goals_html, so it wins), which is why the editor lives on
    both renderers.
    """
    if not annual_goals:
        return ""

    activities = activities or []
    activity_options = [{"id": a["id"], "name": a["name"]} for a in activities]
    if not activity_options:
        # Fallback: synthesize from the activity_ids that appear on the rows.
        seen = {}
        for r in annual_goals:
            for aid in r.get("activity_ids", []):
                seen.setdefault(aid, f"Activity {aid}")
        activity_options = [
            {"id": k, "name": seen[k]}
            for k in sorted(seen.keys(), key=_natural_activity_sort_key)
        ]
    activity_options_json = json.dumps(activity_options, ensure_ascii=False)
    year_cols = list(WORKPLAN_YEARS)
    fy = fy or current_workplan_year()
    # The phone card prints each year above its value (the Goal row only), so the
    # short form keeps six columns inside a 390px screen.
    year_short = {yr: yr[2:] for yr in year_cols}
    # One as-of line for every live value, instead of a date under each cell
    # (seven cells said "live, as of <date>"; on a phone the date wrapped over
    # four lines).
    live_as_of = next((r.get("current_as_of") for r in annual_goals
                       if r.get("current_source") == "live" and r.get("current_as_of")), "")

    # Presentation lives in workplan_goals.js (injectStyles, the .wpg-annual*
    # rules): classes here, no inline colors, so the theme tokens and the phone
    # card layout (below 560px) can reach every cell. S375 UI pass: the inline
    # styles carried 715 raw hexes and no media query could override them.
    # The head row holds the title, "Show all details" (each row's details fold
    # under its title, below), and, for an editor, the sign-in controls
    # workplan_goals.js mounts in .wpg-auth-slot (S426: one card, no band above).
    html = '''        <div class="wpg-annual">
            <div class="wpg-annual-head">
            <h2 class="wpg-annual-title">Annual Workplan Goals</h2>
            <button type="button" class="wpg-btn wpg-more-all">Show all details</button>
            <div class="wpg-auth-slot"></div>
            </div>
'''
    if live_as_of:
        html += (f'            <p class="wpg-annual-note">Live values are as of {html_escape(live_as_of)}; '
                 f'an earlier year on a live row is its reading at June 30.</p>\n')
    html += '''            <div class="wpg-annual-scroll" tabindex="0" role="region" aria-label="Annual Workplan Goals table">
            <table class="wpg-annual-table">
                <colgroup><col class="wpg-c-name"><col class="wpg-c-type">'''
    # No Total column (Sam, 2026-10-20): most ladders are cumulative, so a sum of
    # the five years overstated the 2030 target (1.1's 4/9/18/22/25 summed to 78).
    # The 2029-30 column is the 2030 target.
    html += '<col class="wpg-c-yr">' * len(year_cols)
    html += '''</colgroup>
                <thead>
                    <tr>
                        <th scope="col" class="wpg-h-name">Sub-Activity</th>
                        <th scope="col" class="wpg-h-type">Type</th>
'''
    for yr in year_cols:
        html += f'                        <th scope="col">{yr}</th>\n'
    html += '                    </tr>\n                </thead>\n'

    # Activity header lookup: display label ("Activity N: Name") → the activity
    # entry (id + description), so the group header can render editable title +
    # description spans that PATCH workplan_goals. Sourced from the Supabase
    # activities list; a group with no matching entry renders plain (read-only).
    act_by_name = {a["name"]: a for a in (activities or [])}

    current_activity = None
    for row in annual_goals:
        # Activity group header — curator-editable Activity name + description.
        # Name → PATCH workplan_goals.name (kind='activity', both GOAL+STRETCH);
        # description → PATCH workplan_goals.description. Single source of truth.
        # Each Activity is its own <tbody>, headed by a rowgroup <th>, so a screen
        # reader names the Activity for every cell under it.
        if row["activity"] != current_activity:
            if current_activity is not None:
                html += '                </tbody>\n'
            current_activity = row["activity"]
            act = act_by_name.get(current_activity)
            if act:
                aid_num = str(act["id"])
                prefix = f"Activity {aid_num}: "
                name_part = (current_activity[len(prefix):]
                             if current_activity.startswith(prefix)
                             else current_activity)
                act_desc = act.get("description") or ""
                # An empty description renders hidden: a reader sees nothing, an
                # editor sees "Add description" (workplan_goals.js paints it).
                # "Activity cards" opens this Activity's cards on the Activities
                # tab (Sam, 2026-10-20), the way its "Targets" link comes here.
                header_inner = (
                    f'<span class="wpg-act-num">Activity {html_escape(aid_num)}: </span>'
                    f'<span class="wpg-title-cell" data-activity-title-edit="1" '
                    f'data-aid="{html_escape(aid_num, quote=True)}" '
                    f'data-val="{html_escape(name_part, quote=True)}">{html_escape(name_part)}</span>'
                    f'<a class="wpg-card-link wpg-act-cards" '
                    f'href="#activities-projects/activity-{html_escape(aid_num, quote=True)}" '
                    f'aria-label="Activity cards for Activity {html_escape(aid_num, quote=True)}">Activity cards</a>'
                    f'<div class="wpg-act-desc-cell" data-activity-desc-edit="1" '
                    f'data-aid="{html_escape(aid_num, quote=True)}" '
                    f'data-val="{html_escape(act_desc, quote=True)}"{"" if act_desc else " hidden"}>'
                    f'{html_escape(act_desc)}</div>'
                )
            else:
                header_inner = html_escape(current_activity)
            html += ('                <tbody class="wpg-act-group">\n'
                     '                    <tr class="wpg-act-row">\n'
                     f'                        <th scope="rowgroup" colspan="{len(year_cols) + 2}" class="wpg-act-head">{header_inner}</th>\n'
                     '                    </tr>\n')

        # Three rows per sub-activity: GOAL, CURRENT, STRETCH
        for rtype, vals in [
            ("Goal", row["goal"]),
            ("Current", row["current"]),
            ("Stretch", row["stretch"]),
        ]:
            is_first = rtype == "Goal"
            name_cell = ""
            if is_first:
                # PR-B: surface "Contributes to: Activity N" chips on the
                # row name, mirroring the grouped Workplan Goals section.
                # Association editor: ★ marks the primary; the chip line is an
                # editable cell (data-assoc-edit) carrying the real association
                # rows + the activity option list.
                assoc_records = row.get("assoc_records", [])
                primary_set = {
                    r["activity_id"] for r in assoc_records if r.get("is_primary")
                }
                chips_html = ""
                for assoc_id in row.get("activity_ids", []):
                    is_primary = assoc_id in primary_set
                    star = "★ " if is_primary else ""
                    chip_cls = (
                        "wpg-act-chip wpg-act-chip-primary" if is_primary
                        else "wpg-act-chip"
                    )
                    chips_html += f'<span class="{chip_cls}">{star}Activity {assoc_id}</span>'
                assoc_json = json.dumps(assoc_records, ensure_ascii=False)
                chip_line = (
                    f'<div class="wpg-assoc-cell" data-assoc-edit="1" '
                    f'data-pid="{html_escape(row["id"], quote=True)}" '
                    f'data-assoc="{html_escape(assoc_json, quote=True)}" '
                    f'data-assoc-backfilled="{1 if row.get("assoc_backfilled") else 0}" '
                    f'data-activities="{html_escape(activity_options_json, quote=True)}">'
                    f'<span class="wpg-assoc-label">Contributes to:</span> '
                    f'{chips_html}'
                    f'<span class="wpg-assoc-edit-hint" aria-hidden="true"> ✎</span>'
                    f'</div>'
                )
                # Curator-editable id + name flow into the visible cell — escape both.
                # Session 85: the name is wrapped in an editable span (data-title-edit)
                # → PATCH projects.name (the single authoritative title store).
                # Brief description under the title — editable, single-stored in
                # projects.description (data-desc-edit → PATCH). Hidden when empty:
                # an editor sees "Add description" in its place (S375).
                proj_desc = row.get("description") or ""
                desc_line = (
                    f'<div class="wpg-desc-cell" data-desc-edit="1" '
                    f'data-pid="{html_escape(row["id"], quote=True)}" '
                    f'data-val="{html_escape(proj_desc, quote=True)}"{"" if proj_desc else " hidden"}>'
                    f'{html_escape(proj_desc)}</div>'
                )
                # What the numbers count + how they are counted (Sam, 2026-10-12:
                # "Notes for annual goals ... to define what the numbers will be
                # counting"). kpi_unit and count_note PATCH projects; an empty line
                # stays hidden for readers and opens as "Add" for an editor.
                kpi_unit = row.get("kpi_unit") or ""
                count_note = row.get("count_note") or ""
                count_line = (
                    f'<div class="wpg-count-line"{"" if kpi_unit else " hidden"}>'
                    f'<span class="wpg-count-label">Counts:</span> '
                    f'<span class="wpg-unit-cell" data-unit-edit="1" '
                    f'data-pid="{html_escape(row["id"], quote=True)}" '
                    f'data-val="{html_escape(kpi_unit, quote=True)}">{html_escape(kpi_unit)}</span></div>'
                    f'<div class="wpg-count-line"{"" if count_note else " hidden"}>'
                    f'<span class="wpg-count-label">How it is counted:</span> '
                    f'<span class="wpg-note-cell" data-note-edit="1" '
                    f'data-pid="{html_escape(row["id"], quote=True)}" '
                    f'data-val="{html_escape(count_note, quote=True)}">{html_escape(count_note)}</span></div>'
                )
                # A project with no goal ladder (Path A blank row) carries its id +
                # name so the editor can offer "Set targets", which creates the
                # missing GOAL + STRETCH rows in place.
                no_ladder_attrs = ("" if row.get("has_ladder", True) else
                                   f' data-no-ladder="1" data-pid="{html_escape(row["id"], quote=True)}"'
                                   f' data-name="{html_escape(row["name"], quote=True)}"')
                # Hierarchy: a three-level id (X.Y.Z, e.g. 4.1.1 "29 Palms" under
                # 4.1 "Veteran Sprint") renders as a SUBSIDIARY of its X.Y parent —
                # indented + an accent left-border + a "↳" marker — while staying
                # its own row (a significant project preserved as a card, per Sam).
                # Order already nests it (rows sort by home Activity + natural id).
                # The indent rides a custom property so the phone card can halve it.
                _depth = str(row["id"]).count(".")
                _indent_rem = max(0, _depth - 1) * 1.25
                _nest_cls = " wpg-nest" if _depth >= 2 else ""
                _indent_attr = (f' style="--wpg-indent:{_indent_rem:.2f}rem"'
                                if _indent_rem else "")
                _sub_marker = ('<span class="wpg-sub-marker" aria-hidden="true">↳ </span>'
                               if _depth >= 2 else '')
                # Everything under the title folds by default (Sam, 2026-10-20: "auto
                # collapse everything under the first row title ... which will make the
                # 3 rows single height as a default and less intimidating to look at").
                # Under the title sit two words: "Details" opens the description, the
                # counting notes and the chips (workplan_goals.js puts Move, Table and
                # Set targets there too), and "Activity card" opens this sub-activity's
                # card on the Activities tab (card_actions.js scrolls to it).
                pid_q = html_escape(row["id"], quote=True)
                label_q = html_escape(f'{row["id"]} {row["name"]}', quote=True)
                more_id = "wpg-more-" + re.sub(r"[^0-9A-Za-z]+", "-", str(row["id"]))
                name_links = (
                    f'<div class="wpg-name-links">'
                    f'<button type="button" class="wpg-btn wpg-more-btn" aria-expanded="false" '
                    f'aria-controls="{more_id}" aria-label="Details for {label_q}">Details</button>'
                    f'<a class="wpg-card-link" href="#activities-projects/card-{pid_q}" '
                    f'aria-label="Activity card for {label_q}">Activity card</a>'
                    f'</div>'
                )
                # The name is the row header for its three rows (Goal, Current,
                # Stretch): a screen reader names the sub-activity for each value.
                name_cell = (f'<th scope="row" rowspan="3" class="wpg-name{_nest_cls}"'
                             f'{_indent_attr}{no_ladder_attrs}>'
                             f'{_sub_marker}'
                             f'<span class="wpg-pid">{html_escape(row["id"])}</span> '
                             f'<span class="wpg-title-cell" data-title-edit="1" '
                             f'data-pid="{pid_q}">'
                             f'{html_escape(row["name"])}</span>{name_links}'
                             f'<div class="wpg-more" id="{more_id}" hidden>'
                             f'{desc_line}{count_line}{chip_line}</div></th>')

            html += f'                    <tr class="wpg-r wpg-r-{rtype.lower()}">\n'
            if name_cell:
                html += f'                        {name_cell}\n'
            html += f'                        <th scope="row" class="wpg-type">{rtype}</th>\n'
            # GOAL/STRETCH rows are editable year-ladders (Supabase). The CURRENT
            # row is HYBRID (Session 85): a KPI-mapped sub-activity shows the LIVE
            # headline value read-only (current_source=='live') under the fiscal
            # year, its closed years the June 30 reading; an unmapped one is an
            # editable ladder like the other two (S426: PATCH workplan_goals.cur_<year>).
            rt_attr = rtype.upper() if rtype in ("Goal", "Stretch") else ""
            # Path A: only rows backed by a real workplan_goals row are ladder-
            # editable. A blank-ladder project (reflected from `projects` with no
            # wg row) shows read-only year/Current cells — editing them would
            # PATCH 0 rows and silently revert. has_ladder defaults True so the
            # 22 ladder-bearing rows are unaffected.
            has_ladder = row.get("has_ladder", True)
            editable = bool(rt_attr) and has_ladder
            is_current = rtype == "Current"
            cur_live = is_current and row.get("current_source") == "live"
            year_keys_map = WORKPLAN_YEAR_COL
            cur_keys_map = WORKPLAN_CURRENT_COL
            history = row.get("current_history") or {}
            for yr in year_cols:
                v = vals.get(yr, 0)
                # Format: integers as commas, decimals with 1 place
                if isinstance(v, float) and v == int(v):
                    v = int(v)
                disp = fmt_number(v) if v else ""
                label = f' data-label="{year_short[yr]}"'
                if is_current:
                    if cur_live:
                        # The live value under this fiscal year, with a muted word
                        # under it (never a filled badge, S375); a closed year reads
                        # its June 30 value; a later year stays blank.
                        if yr == fy:
                            live_disp = html_escape(str(row.get("current_live_display", "")))
                            html += (f'                        <td class="wpg-val wpg-live"{label}>'
                                     f'{live_disp}<span class="wpg-live-badge">live</span></td>\n')
                        elif yr < fy and history.get(yr):
                            html += (f'                        <td class="wpg-val wpg-live"{label}>'
                                     f'{fmt_number(history[yr])}<span class="wpg-val-note">year end</span></td>\n')
                        else:
                            html += f'                        <td class="wpg-val"{label}></td>\n'
                        continue
                    if not has_ladder:
                        # No backing workplan_goals row → Current is read-only here
                        # (a manual edit would PATCH 0 rows). Render a plain cell.
                        html += f'                        <td class="wpg-val"{label}>{disp}</td>\n'
                        continue
                    # Manual Current: one editable cell per year, the same editor as
                    # Goal and Stretch; the save PATCHes cur_<year> on the GOAL row.
                    pct_attr = ' data-pct="1"' if row.get("is_percentage") else ''
                    cur_attrs = (
                        f' data-editable="1" data-aid="{html_escape(row["id"], quote=True)}" data-kind="project" '
                        f'data-rt="CURRENT" data-yr="{yr}" data-yr-key="{cur_keys_map[yr]}" '
                        f'data-val="{v if v else 0}"{pct_attr}'
                    )
                    html += f'                        <td class="wpg-val"{label}{cur_attrs}>{disp}</td>\n'
                    continue
                data_attrs = ""
                if editable:
                    # PR-B: data-kind="project" so the editor's PATCH scopes
                    # away from the new kind='activity' rows.
                    data_attrs = (
                        f' data-editable="1" data-aid="{row["id"]}" data-kind="project" data-rt="{rt_attr}" '
                        f'data-yr="{yr}" data-yr-key="{year_keys_map[yr]}" data-val="{v if v else 0}"'
                    )
                html += f'                        <td class="wpg-val"{label}{data_attrs}>{disp}</td>\n'
            html += '                    </tr>\n'

    if current_activity is not None:
        html += '                </tbody>\n'
    html += '            </table>\n            </div>\n        </div>\n'
    return html


# Sprint children that fold into the 4.1 "Sprints" composite KPI card.
SPRINT_IDS = ["4.1.1", "4.1.2", "4.1.3", "4.1.4"]

# The 10 KPI ladder columns (goal+stretch x 5 years) carried per project.
_ACTIVITY_KPI_LADDER_KEYS = [
    "kpi_goal_2526", "kpi_stretch_2526", "kpi_goal_2627", "kpi_stretch_2627",
    "kpi_goal_2728", "kpi_stretch_2728", "kpi_goal_2829", "kpi_stretch_2829",
    "kpi_goal_2930", "kpi_stretch_2930",
]

# Sub-activity id → headline KPI key. THE authoritative map for the live-value
# sync: the Annual Workplan "Current" column of a mapped sub-activity is driven
# from the merged live KPI value (read-only, matching the headline card by
# construction), and the same map seeds the KPI-card display order. Unmapped
# sub-activities keep a hand-entered manual Current (workplan_goals.cur_<year>).
#   3.2 "CPL Units Transcription" → transcripted_units (was eligible_units, a
#   latent mismatch — the card is transcription, not eligibility). Safe to fix
#   here: the ordering use is a no-op today (no project sets kpi_order), and the
#   value-sync is brand new (Session 85).
PID_TO_KPI_KEY = {
    "3.1": "cumulative_students",
    "3.2": "transcripted_units",
    "2.1": "credit_recommendations",
    "3.3": "active_colleges",
    "4.1": "veteran_sprint",   # Activities reorg 2026-07-21: Veteran Sprint node re-keyed 4.1.1 -> 4.1
}

# Sub-activity cards/rows whose authoritative live value is a BREAKDOWN row
# WITHIN a headline KPI rather than a top-level KPI. The CCCCO dashboard reports
# the Military / Workforce-Other / Apprentice splits of STUDENTS SERVED directly
# (the cumulative_students `breakdowns`), so these population sub-activities must
# mirror those breakdown rows to match the headline card BY CONSTRUCTION —
# exactly the way 3.1 mirrors the STUDENTS SERVED total. Before this map the 3
# cards kept their stale Excel `kpi_metric` (e.g. 3.1.2 read 22,149 while the
# headline Military breakdown was 24,864). value = (kpi_key, breakdown_label
# _prefix); the breakdown label is matched case-insensitively by prefix. Wired
# by apply_live_activity_current + apply_live_workplan_current (the same
# post-pass that handles PID_TO_KPI_KEY).
PID_TO_KPI_BREAKDOWN = {
    "3.1.1":  ("cumulative_students", "workforce"),    # Working Adults → Workforce/Other (non-military)
    "3.1.2":  ("cumulative_students", "military"),      # Veterans & Service Members → Military
    "3.1.3":  ("cumulative_students", "apprentice"),    # Apprentices and Journey Workers → Apprentice (was 3.1.2a; Activities reorg 2026-07-21)
}


def _kpi_breakdown_value(kpis, kpi_key, label_prefix):
    """Return the verbatim display value (e.g. '24,864') of the first breakdown
    whose label starts with label_prefix (case-insensitive) inside
    kpis[kpi_key]['breakdowns'], or None when the KPI/breakdown is absent (the
    Excel-fallback path carries no breakdowns → graceful no-op, no override)."""
    kpi = (kpis or {}).get(kpi_key)
    if not isinstance(kpi, dict):
        return None
    pref = str(label_prefix).lower()
    for bd in kpi.get("breakdowns", []) or []:
        if str(bd.get("label", "")).lower().startswith(pref):
            v = bd.get("value")
            if v not in (None, ""):
                return str(v)
    return None


def _kpi_cell_nonzero_any(p):
    """True if any of the project's 10 KPI ladder cells parses to a non-zero
    number. read_projects() formats these as display strings (e.g. '42,620'),
    so strip separators before the numeric test; non-numeric -> not a KPI."""
    for k in _ACTIVITY_KPI_LADDER_KEYS:
        v = p.get(k)
        if v is None or v == "":
            continue
        if isinstance(v, (int, float)):
            if float(v) != 0:
                return True
            continue
        s = str(v).strip().replace(",", "").replace("+", "")
        if not s:
            continue
        try:
            if float(s) != 0:
                return True
        except ValueError:
            continue
    return False


def derive_core_activity_ids(projects):
    """Auto-derive the ordered activity-KPI-card id list from the live Project
    List, replacing the old hardcoded `core_ids` that drifted.

    A+ rule: every project (in Project List order) with a non-zero KPI ladder,
    EXCLUDING `D.*` dashboard-metric rows and the sprint children in SPRINT_IDS
    (they fold into the 4.1 composite). The 4.1 composite anchor is guaranteed
    present whenever any sprint child exists, even if 4.1's own ladder is blank.
    """
    sprint_set = set(SPRINT_IDS)
    ids, seen = [], set()
    has_sprint = False
    for p in projects:
        pid = str(p.get("id", "")).strip()
        if not pid or pid.startswith("D."):
            continue
        if pid in sprint_set:
            has_sprint = True
            continue
        if not _kpi_cell_nonzero_any(p):
            continue
        if pid not in seen:
            ids.append(pid)
            seen.add(pid)
    # The 4.1 card represents the sprint COUNT, so it must appear whenever there
    # are sprint children -- even if 4.1's own ladder happens to be blank.
    if has_sprint and "4.1" not in seen:
        insert_at = next(
            (i for i, x in enumerate(ids) if x.startswith("4.") and x != "4.1"),
            len(ids),
        )
        ids.insert(insert_at, "4.1")
    return ids


def _activity_num_from_workplan(activity_text):
    """Return the activity number ('1'..'4') parsed from a project's
    `workplan_activity` text (e.g. "Activity 4: Sprints, Projects & Partnerships"
    → "4"). This is the AUTHORITATIVE grouping key: it folds the legacy ID-prefix
    artifacts (the `5.x` ids whose workplan_activity correctly re-homes them to
    Activities 1-4 — e.g. `5.1 AI-Ready California` → Activity 4) so no phantom
    "Activity 5" is ever manufactured from a project id. Returns None when the
    text carries no "Activity N" token (caller falls back to the id prefix)."""
    if not activity_text:
        return None
    m = re.match(r'\s*Activity\s*(\d+)', str(activity_text))
    return m.group(1) if m else None


def build_activity_kpis(projects, activities=None):
    """
    Build activity-level KPI cards from the core sub-activities, grouped by
    Activity 1-4 for the dashboard. The core id list is AUTO-DERIVED from the
    live Project List (see derive_core_activity_ids) so it stays correct as
    projects change.

    PR-C follow-up (2026-05-28): `activities` (new, optional) is the list
    returned by `build_workplan_goals_from_supabase()`. When provided, the
    Activity group labels source from the Supabase Activity row names —
    same pattern as `render_workplan_goals_html`. The hardcoded dict
    survives as a fallback (now including Activity 5 — previously the
    dict was missing it, which silently dropped the Activity 5 KPI group).
    """
    # Option-B (Activities reorg 2026-07-21): EVERY active project nests under
    # its parent Activity — there is no separate "Projects" grid anymore, so the
    # activity-kpi section is the single home for the whole work-item tree. We no
    # longer gate on a KPI ladder (the old `core_ids` rule) or fold the 4.1.x
    # sprint children into a synthetic "4.1" composite (post-reorg 4.1 = the
    # Veteran Sprint node, 4.2 = Apprenticeship — real rows, not a composite).
    # Grouping is by each project's `workplan_activity` spine, which folds legacy
    # 5.x ids into their true Activity 1-4; no phantom "Activity 5" is made.

    # Defensive fallback labels — used only when the Supabase Activity row is
    # missing. Activity 5 is dissolved, so it is intentionally absent here.
    activity_labels_fallback = {
        "1": "Activity 1: Build AI-Enhanced CPL Infrastructure",
        "2": "Activity 2: Faculty Workgroups & Credit Recommendations",
        "3": "Activity 3: Scale CPL Access, Awards, and Procedures",
        "4": "Activity 4: Sprints, Projects & Partnerships",
    }
    # Live labels from Supabase Activity rows when available
    sb_activity_labels = {a["id"]: a["name"] for a in (activities or [])}
    # Live Activity brief descriptions from the Supabase Activity rows
    # (workplan_goals.description — the single source of truth). The fallback
    # one-liners are used only if the store row has no description yet.
    sb_activity_desc = {
        a["id"]: (a.get("description") or "") for a in (activities or [])
    }
    activity_desc_fallback = {
        "1": "AI-enhanced MAP platform with student portal, integrations, and credential registry",
        "2": "1,000 statewide credit recommendations from 25 faculty/industry workgroups",
        "3": "Statewide CPL data infrastructure tracking 250K students across 116 colleges",
        "4": "Scale CPL through sprints, partnerships, training, policy, and sustainable funding",
    }

    def _act_label(act_num):
        return (
            sb_activity_labels.get(act_num)
            or activity_labels_fallback.get(act_num)
            or f"Activity {act_num}"
        )

    def _act_desc(act_num):
        return (
            sb_activity_desc.get(act_num)
            or activity_desc_fallback.get(act_num)
            or ""
        )

    # All active work-item projects (D.* helper rows excluded; tabled/archived
    # are already filtered out by the caller before build_activity_kpis).
    active = [p for p in projects if not str(p.get("id", "")).startswith("D.")]

    groups = {}  # key = "1".."4"
    for p in active:
        pid = str(p["id"])
        # Group by the project's workplan_activity (the authoritative spine),
        # NOT the id prefix — so legacy `5.x` ids land in their true Activity
        # (e.g. `5.6` → Activity 1) and no phantom "Activity 5" is manufactured.
        act_num = _activity_num_from_workplan(p.get("activity")) or pid.split(".")[0]
        if act_num not in groups:
            groups[act_num] = {
                "activity_id": f"Activity {act_num}",
                "activity_name": _act_label(act_num),
                "activity_desc": _act_desc(act_num),
                "kpis": [],
            }
        entry = {
            "id":            p["id"],
            "name":          p.get("name", ""),
            "goal":          p.get("goal", ""),
            "metric":        p.get("kpi_metric", ""),
            "unit":          p.get("kpi_unit", ""),
            "count_note":    p.get("count_note", ""),
            "goal_2526":   p.get("kpi_goal_2526", ""),
            "stretch_2526":  p.get("kpi_stretch_2526", ""),
            "goal_2627":   p.get("kpi_goal_2627", ""),
            "stretch_2627":  p.get("kpi_stretch_2627", ""),
            "goal_2728":   p.get("kpi_goal_2728", ""),
            "stretch_2728":  p.get("kpi_stretch_2728", ""),
            "goal_2829":   p.get("kpi_goal_2829", ""),
            "stretch_2829":  p.get("kpi_stretch_2829", ""),
            "goal_2930":   p.get("kpi_goal_2930", ""),
            "stretch_2930":  p.get("kpi_stretch_2930", ""),
            "workplan_notes": p.get("workplan_notes", ""),
            "update":        p.get("update", ""),
            "update_date":   p.get("update_date", ""),
            "status":        p.get("status", ""),
            "pct":           p.get("pct", 0),
            # Activities reorg: the cross-cutting Sprint campaign tag (nullable);
            # drives the ◆ badge + the sprint filter chip. `depth` (dotted-id
            # nesting level: 1.1→0, 1.1.1→1) drives the nested indentation.
            "sprint_tag":    p.get("sprint_tag", "") or "",
            "depth":         max(0, pid.count(".") - 1),
        }
        groups[act_num]["kpis"].append(entry)

    # Sort each Activity's sub-activities by natural dotted id so parents sit
    # directly above their children (1.1, 1.1.1, 1.1.2, 1.2, …).
    for g in groups.values():
        g["kpis"].sort(key=lambda e: _natural_activity_sort_key(e["id"]))

    # Return as an ordered list (Activity 1..4)
    return [groups[k] for k in sorted(groups.keys()) if k in groups]


# ── Headline students and units, and the change since Aug 8 (Sam, 2026-12-07) ──
# Headline numbers are MAP's own feed (live_metrics.json "raw", ALL COLLEGES):
# students, Units (labelled Applied units) and TranscribedUnits, as whole numbers.
# The Units and TranscribedUnits totals equal the Applied and Transcribed Credits
# of View_CreditDistributionByCollege_APIDataset. Never a map_student_credit sum
# and never the student-by-student ledger count.
TREND_BASELINE_DATE = "2026-08-08"   # first snapshot after the August duplicate-record cleanup
TREND_BASELINE_LABEL = "Aug 8"
RETIRED_HEADLINE_KPIS = ("credit_recommendations", "twenty_year_impact")
# Stable card keys for the dash's saved open/closed state: cplCommons.cardFold.v2.dash.<key>
CARD_KEYS = {
    "cumulative_students": "cplHeadcount", "eligible_units": "appliedUnits",
    "transcripted_units": "transcribedUnits", "map_exhibits": "commonExhibitTitles",
    "statewide_exhibits": "statewideExhibits", "active_colleges": "activeColleges",
    "articulation_colleges": "articulatingColleges", "estimated_savings": "estimatedSavings",
    "veteran_sprint": "veteranSprint", "pathways_with_cpl": "pathwaysWithCpl",
    "apprenticeship_sprint": "apprenticeshipSprint",
}
STAR_ICON = ('<svg class="kpi-star" role="img" aria-label="Star colleges" viewBox="0 0 24 24" width="18" height="18" '
             'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">'
             '<path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.6l6.1-.8z"/></svg>')


def _public_units_words(text):
    """The public term is Applied units, never Eligible units (Sam, 2026-12-06). Display only:
    data keys and MAP field names keep their names."""
    return (str(text).replace("Avg Eligible Units", "Avg Applied units")
            .replace("Eligible Units", "Applied units").replace("Eligible units", "Applied units"))


def _fmt_whole(v):
    return f"{int(round(float(v))):,}"


def _trend_change(today, base):
    """(diff, pct) against a baseline, or None when there is no usable baseline."""
    if today is None or not base:
        return None
    diff = today - base
    return diff, diff / base * 100


def _signed(n, pct=False):
    """+1,234 / −1,234 / 0 (a true minus sign; no sign at zero)."""
    v = round(n, 1) if pct else int(round(n))
    if v == 0:
        return "0.0%" if pct else "0"
    sign = "+" if v > 0 else "\u2212"
    body = f"{abs(v):.1f}%" if pct else f"{abs(v):,}"
    return sign + body


def _chg_class(diff):
    return "up" if diff > 0 else ("down" if diff < 0 else "zero")


def apply_headline_units(kpis, live_data, history):
    """Whole-number headlines, Applied units / Transcribed units labels, population
    units in whole numbers, and the change since Aug 8 on the three headline cards."""
    raw = (live_data or {}).get("raw") or {}
    history = history or []
    last = history[-1] if history else {}

    def base(key):
        return _history_lookup(history, key, date_str=TREND_BASELINE_DATE)

    def base30(key):
        return _history_lookup(history, key, days_ago=30)

    def trend(card, today, key):
        ch = _trend_change(today, base(key))
        if card in kpis and ch:
            kpis[card]["trend"] = {"from": base(key), "to": today, "diff": ch[0], "pct": ch[1],
                                   "d30": _trend_change(today, base30(key))}

    students = raw.get("Students")
    if students and "cumulative_students" in kpis:
        trend("cumulative_students", int(round(students)), "students")

    # The headcount card: renamed (Sam, 2026-12-07) and footnoted with what Aug 8 means in MAP.
    if "cumulative_students" in kpis:
        kpis["cumulative_students"]["label"] = HEADCOUNT_LABEL
        kpis["cumulative_students"]["footnote"] = [AUG8_HEADCOUNT_NOTE]
        # Each population's headcount change since Aug 8, from kpi_history.json (exact counts).
        raw_pop = (("Military", "students_military", raw.get("MilitaryStudents")),
                   ("Workforce/Other", "students_workforce", raw.get("NonMilitaryStudents")),
                   ("Apprentice", "students_apprentice", raw.get("AprenticeStudents")))
        for bd in kpis["cumulative_students"].get("breakdowns", []):
            for lab, hkey, today in raw_pop:
                if bd.get("label") == lab and today:
                    b0 = base(hkey)
                    bd["chg"] = _row_change(today, b0, _fmt_whole(b0), base30=base30(hkey)) if b0 else None

    pops = [("Military", "military"), ("Workforce/Other", "workforce"), ("Apprentice", "apprentice")]
    aug8 = read_aug8_baseline()
    students_today = raw.get("Students")
    students_base = base("students")
    for card, raw_key, label, hist_prefix, hist_key, b_key in (
            ("eligible_units", "Units", "Applied units", "units", "eligible_units", "units"),
            ("transcripted_units", "TranscribedUnits", "Transcribed units", "transcribed_units", "transcribed_units", "transcribed_units")):
        total = raw.get(raw_key)
        if not total or card not in kpis:
            continue
        k = kpis[card]
        k["label"] = label
        k["value"] = _fmt_whole(total)
        if all(last.get(f"{hist_prefix}_{p}") for _, p in pops):
            bds = []
            for lab, p in pops:
                today_v = last[f"{hist_prefix}_{p}"]
                # Aug 8 population units: exact from kpi_history.json when it holds them, otherwise the
                # MAP card's own rounded figure from kb/reference/dash_aug8_baseline.json.
                exact = base(f"{hist_prefix}_{p}")
                rounded = _parse_rounded((aug8.get(b_key) or {}).get(p))
                if exact:
                    chg = _row_change(today_v, exact, _fmt_whole(exact), base30=base30(f"{hist_prefix}_{p}"))
                elif rounded:
                    chg = _row_change(today_v, rounded, (aug8.get(b_key) or {}).get(p), approx=True)
                else:
                    chg = None
                bds.append({"label": lab, "value": _fmt_whole(today_v), "chg": chg})
            # Per student: units divided by students, today and on Aug 8 (both from stored totals).
            b_total = base(hist_key)
            if students_today and students_base and b_total:
                per_now = total / students_today
                per_then = b_total / students_base
                s30, t30 = base30("students"), base30(hist_key)
                per_30 = (t30 / s30) if (s30 and t30) else None
                # In the card's head, shown while the card is closed (Sam, 2026-12-22: "Add those above
                # the collapsed level, so headline level").
                k["head2"] = {"label": "Average per student", "value": f"{per_now:.2f}", "fmt": "avg",
                              "chg": _row_change(per_now, per_then, f"{per_then:.2f}", base30=per_30)}
            k["breakdowns"] = bds
        trend(card, int(round(total)), hist_key)

    # One line under the population rows: the three groups overlap (a student can be in more than one).
    for card in ("cumulative_students", "eligible_units", "transcripted_units"):
        if card in kpis:
            fn = kpis[card].get("footnote") or []
            if POPULATION_OVERLAP_NOTE not in fn:
                fn.append(POPULATION_OVERLAP_NOTE)
            kpis[card]["footnote"] = fn
    return kpis


HEADCOUNT_LABEL = "CPL headcount in MAP"
POPULATION_OVERLAP_NOTE = "The Military, Workforce and other, and Apprentice populations overlap, so their figures add to more than the total."
AUG8_HEADCOUNT_NOTE = ("Aug 8, 2026 is the date from which unduplicated headcount in MAP is measured, "
                       "and the quarterly increase is measured from that date.")


def _fmt_diff(v, kind=None):
    """A signed change: +1,234, or +$16M / +$0.06B for the dollar cards."""
    if kind == "m":
        return ("+" if v > 0 else "\u2212") + f"${abs(v):,.0f}M" if round(v) else "0"
    if kind == "b":
        return ("+" if v > 0 else "\u2212") + f"${abs(v):.2f}B" if round(v, 2) else "0"
    return _signed(v)


def _inc_html(label, num, pct, diff):
    """One increase line: the label, then the number and percent, kept together on one line."""
    return (f'<div class="kpi-inc"><span class="kpi-inc-l">{label}</span> '
            f'<span class="kpi-chg {_chg_class(diff)}">{num} \u00b7 {_signed(pct, pct=True)}</span></div>')


def _trend_line_html(kpi, trend=None):
    """The card's change block (Sam, 2026-12-07 1:25): "30-day increase" (today against 30 days ago in
    kpi_history.json), then "Quarterly increase" (today against Aug 8, 2026). A missing 30-day value
    leaves only the quarterly line."""
    t = trend if trend is not None else kpi.get("trend")
    if not t:
        return ""
    lines = ""
    d30 = t.get("d30")
    if d30:
        num = _fmt_diff(d30[0], t.get("fmt"))
        lines += _inc_html("30-day increase", num, d30[1], d30[0])
    num = t["diff_s"] if t.get("text") else _signed(t["diff"])
    lines += _inc_html("Quarterly increase", num, t["pct"], t["diff"])
    return f'<div class="kpi-trend kpi-keep">{lines}</div>'


def _head2_html(h2):
    """A second figure in the card's head, with its own 30-day and quarterly change (Sam, 2026-12-22): the
    average per student on the two unit cards, JSTs uploaded on Veteran Sprint, transcribed units on
    Apprenticeship Sprint. A 30-day change with too little history reads TBA."""
    if not h2:
        return ""
    c = h2.get("chg")
    lines = ""
    if c:
        def num(d):
            if h2.get("fmt") != "avg":
                return _signed(d)
            return ("+" if d > 0 else "\u2212") + f"{abs(d):.2f}" if round(d, 2) else "0"
        if c.get("d30"):
            lines += _inc_html("30-day increase", num(c["d30"][0]), c["d30"][1], c["d30"][0])
        else:
            lines += '<div class="kpi-inc"><span class="kpi-inc-l">30-day increase</span> <span class="kpi-chg zero">TBA</span></div>'
        if c.get("approx"):
            r = round(c["pct"])
            pct = "0%" if r == 0 else (("+" if r > 0 else "\u2212") + f"{abs(r)}%")
            lines += (f'<div class="kpi-inc"><span class="kpi-inc-l">Quarterly increase</span> '
                      f'<span class="kpi-chg {_chg_class(r)}">about {pct}</span></div>')
        else:
            lines += _inc_html("Quarterly increase", num(c["diff"]), c["pct"], c["diff"])
        lines = f'<div class="kpi-trend">{lines}</div>'
    note = f'<div class="kpi-head2-note">{h2["note"]}</div>' if h2.get("note") else ""
    return (f'<div class="kpi-keep kpi-head2"><div class="kpi-extra"><span class="kpi-extra-l">{h2["label"]}</span> '
            f'<span class="kpi-extra-v">{h2["value"]}</span></div>{note}{lines}</div>')


# MAP's learning mode for apprenticeships also covers internships, portfolios and work experience, so an
# exhibit counts toward the sprint only when its title also names an apprenticeship, a journeyperson, a joint
# apprenticeship committee, the corrections academy standard or a building-trades union.
_APPRENTICE_MODE = re.compile(r"^apprenticeships?\b", re.I)
_APPRENTICE_TITLE = re.compile(
    r"apprentic|journey ?(?:man|men|person|woman|worker|level)|\bJATC\b|\bCal[- ]?JAC\b|\bC-?POST\b|\bIBEW\b|"
    r"electrical workers|iron ?workers?\b|^IW ?-|\bcarpenters\b|\blocal \d+", re.I)


def count_apprenticeship_exhibits(rows, cm):
    """Apprenticeship Sprint Goal 2 from the articulated-exhibit rows: {exhibits, sections, colleges}.
    sections = distinct (college, course) articulations. None when the report has no learning mode column."""
    if "CPL Mode of Learning" not in cm:
        return None
    i_mode, i_title, i_ex = cm["CPL Mode of Learning"], cm.get("Exhibit Title", 2), cm.get("ExhibitID", 1)
    i_artic, i_course = cm.get("Articulation College", 4), cm.get("Course", 5)
    exhibits, sections, colleges = set(), set(), set()
    for row in rows:
        if not _APPRENTICE_MODE.search(str(row[i_mode] or "").strip()) or not _APPRENTICE_TITLE.search(str(row[i_title] or "").strip()):
            continue
        college, course, ex = ((str(row[i] or "")).strip() for i in (i_artic, i_course, i_ex))
        if not college or not ex:
            continue    # an exhibit no college has articulated yet
        exhibits.add(ex)
        colleges.add(college)
        if course:
            sections.add((college, course))
    return {"exhibits": len(exhibits), "sections": len(sections), "colleges": len(colleges)}


def apprenticeship_sprint_inputs(exhibit_data=None, feed_path=None, goals_path=None):
    """What the Apprenticeship Sprint card reads beside the statewide feed: the goals file, the colleges with an
    apprentice, the colleges whose apprentice units exceed their own total, and the Goal 2 exhibit counts."""
    def load(path):
        try:
            with open(path, "r", encoding="utf-8") as f:
                d = json.load(f)
            return d if isinstance(d, dict) else {}
        except (OSError, ValueError):
            return {}
    cols = load(feed_path or DASHBOARD_FEED_FILE).get("colleges") or []
    return {
        "goals": load(goals_path or APPRENTICE_GOALS_FILE),
        "colleges": sum(1 for c in cols if (c.get("AprenticeStudents") or 0) > 0) or None,
        "over": [(c.get("College"), c["ApprenticeshipCredits"], c.get("Units") or 0) for c in cols
                 if (c.get("ApprenticeshipCredits") or 0) > (c.get("Units") or 0)],
        "exhibits": (exhibit_data or {}).get("apprenticeship_exhibits"),
    }


def apprenticeship_sprint_card(raw, history, aug8, inputs):
    """The Apprenticeship Sprint card, built like Veteran Sprint around the sprint's four goals (Sam, 2026-12-22:
    "Add an apprenticeship sprint kpi card as well...similar to vet sprint"). None without an apprentice count."""
    n = int(raw.get("AprenticeStudents") or 0)
    if not n:
        return None
    inputs = inputs or {}
    goals = (inputs.get("goals") or {}).get("goals") or {}
    year = (inputs.get("goals") or {}).get("year") or ""
    g1, g2 = goals.get("1") or {}, goals.get("2") or {}
    last = history[-1] if history else {}

    def base(key):
        return _history_lookup(history, key, date_str=TREND_BASELINE_DATE)

    def base30(key):
        return _history_lookup(history, key, days_ago=30)

    def against(target):
        return f"goal {target:,} for {year}" if target and year else None

    target = g1.get("apprentices")
    card = {"value": f"{n:,}", "label": "Apprenticeship Sprint",
            "sub": f"Apprentices in MAP, {against(target)}" if against(target) else "Apprentices in MAP"}
    b = base("students_apprentice")
    ch = _trend_change(n, b)
    if ch:
        card["trend"] = {"from": b, "to": n, "diff": ch[0], "pct": ch[1], "d30": _trend_change(n, base30("students_apprentice"))}

    def units_change(key, rounded_key, today):
        exact = base(key)
        if exact:
            return _row_change(today, exact, _fmt_whole(exact), base30=base30(key))
        text = (aug8.get(rounded_key) or {}).get("apprentice")
        out = _row_change(today, _parse_rounded(text), text, approx=True)
        b30 = base30(key)
        if out and b30:     # today and 30 days ago are both exact even while the Aug 8 figure is rounded
            out["d30"] = (today - b30, (today - b30) / b30 * 100)
        return out

    applied, transcribed = last.get("units_apprentice"), last.get("transcribed_units_apprentice")
    if transcribed:
        card["head2"] = {"label": "Transcribed units", "value": _fmt_whole(transcribed),
                         "chg": units_change("transcribed_units_apprentice", "transcribed_units", transcribed)}

    rows = []
    if target:
        rows.append({"label": "Goal 1: apprentices uploaded", "value": f"{n / target * 100:.0f}%", "note": f"{n:,} of {target:,} for {year}"})
    ex = inputs.get("exhibits")
    for key, label, hkey in (("exhibits", "Goal 2: apprenticeship exhibits", "apprentice_exhibits"),
                             ("sections", "Goal 2: college courses articulated", "apprentice_sections"),
                             ("colleges", "Goal 2: colleges articulating", "apprentice_colleges")):
        row = {"label": label, "value": f"{ex[key]:,}" if ex else "TBA", "note": against(g2.get(key))}
        if ex and base(hkey):
            row["chg"] = _row_change(ex[key], base(hkey), f"{base(hkey):,}", base30=base30(hkey))
        rows.append(row)
    rows.append({"label": "Goal 3: statewide outreach plan", "value": "TBA", "note": f"due in {year}" if year else None})
    if inputs.get("colleges"):
        rows.append({"label": "Goal 4: colleges with apprentices in MAP", "value": f"{inputs['colleges']:,}"})
    rows.append({"label": "Goal 4: apprentices by trade, union and region", "value": "TBA"})
    if transcribed:
        rows.append({"label": "Average transcribed units per apprentice", "value": f"{transcribed / n:.2f}"})
    if applied:
        rows.append({"label": "Applied units", "value": _fmt_whole(applied),
                     "chg": units_change("units_apprentice", "units", applied)})
        rows.append({"label": "Average applied units per apprentice", "value": f"{applied / n:.2f}"})
    card["breakdowns"] = rows

    calc = [f"Apprentices, {n:,}: MAP's own count of apprentice students, the same figure as the Apprentice row on the headcount card."]
    if ex:
        calc.append(f"Goal 2 counts the exhibits MAP tags as apprenticeship and work-based learning whose title names an apprenticeship, a journeyperson or a union program: "
                    f"{ex['exhibits']:,} exhibits, {ex['sections']:,} college courses, {ex['colleges']:,} colleges. It counts every such exhibit on file, including those built before {year or 'the sprint year'}, "
                    f"and leaves out trade exhibits whose title names no apprenticeship.")
    calc.append("Goal 3, and trade, union and region under Goal 4, read TBA until MAP or the sprint team records them.")
    for name, a, total in inputs.get("over") or []:
        calc.append(f"At {name}, MAP's apprentice applied units ({a:,.0f}) are more than the college's total applied units ({total:,.0f}), so read the apprentice applied figures with care.")
    calc.append("The 30-day increase reads TBA until the daily record holds 30 days of apprentice units. The Aug 8 unit figures are the MAP card's own, rounded to the nearest 1,000, so those changes are approximate.")
    card["calc"] = calc
    src = (inputs.get("goals") or {}).get("as_of")
    if src:
        card["footnote"] = [f"Goals from the Apprenticeship Sprint plan as of {src}."]
    return card


def read_aug8_baseline(path=None):
    """kb/reference/dash_aug8_baseline.json, or {} when absent or unreadable."""
    path = path or AUG8_BASELINE_FILE
    try:
        with open(path, "r", encoding="utf-8") as f:
            d = json.load(f)
        return d if isinstance(d, dict) else {}
    except (OSError, ValueError):
        return {}


def _parse_rounded(text):
    """'123k' -> 123000.0, '$178M' -> 178000000.0, '$1.7B' -> 1.7e9; None when it is not that shape."""
    m = re.fullmatch(r"\$?\s*([0-9][0-9,]*\.?[0-9]*)\s*([kKmMbB]?)", str(text or "").strip())
    if not m:
        return None
    mult = {"": 1.0, "k": 1e3, "m": 1e6, "b": 1e9}[m.group(2).lower()]
    return float(m.group(1).replace(",", "")) * mult


def _row_change(today, base, from_text, approx=False, base30=None):
    """The per-row change since Aug 8: {from, pct, dir, approx}, or None without a usable baseline.
    approx=True is for a baseline the MAP card rounded (to 1,000 units or $1 million): the percent
    then shows as a whole number."""
    if today is None or not base:
        return None
    diff = today - base
    pct = diff / base * 100
    out = {"from": from_text, "diff": diff, "pct": pct, "approx": bool(approx),
           "dir": 1 if round(pct, 1) > 0 else (-1 if round(pct, 1) < 0 else 0)}
    if base30 and not approx:
        d = today - base30
        out["d30"] = (d, d / base30 * 100)
    return out


def _chg_line_html(c):
    """The quiet change lines under a breakdown row: '30-day increase +2,147 \u00b7 +6.9%', then
    'Quarterly increase +6,582 \u00b7 +24.7%'. A row whose Aug 8 base is MAP's rounded card figure has no 30-day
    value, so it shows the quarterly line only, as a whole percent. A ratio (per student) shows the percent only."""
    if not c:
        return ""
    def cls(p):
        return "up" if round(p, 1) > 0 else ("down" if round(p, 1) < 0 else "zero")
    def num(d):
        return "" if abs(d) < 1 and d != int(d) else _fmt_diff(d) + " \u00b7 "
    out = ""
    if c.get("d30"):
        d30, p30 = c["d30"]
        out += (f'<div class="kpi-bd-chg"><span class="kpi-inc-l">30-day increase</span> '
                f'<span class="kpi-chg {cls(p30)}">{num(d30)}{_signed(p30, pct=True)}</span></div>')
    if c.get("approx"):
        r = round(c["pct"])
        pct = "0%" if r == 0 else (("+" if r > 0 else "\u2212") + f"{abs(r)}%")
    else:
        pct = _signed(c["pct"], pct=True)
    q = pct if c.get("approx") else f'{num(c["diff"])}{pct}'
    out += (f'<div class="kpi-bd-chg"><span class="kpi-inc-l">Quarterly increase</span> '
            f'<span class="kpi-chg {cls(c["pct"])}">{q}</span></div>')
    return out


def _money_short(v):
    """$422M, $1.7B."""
    return f"${v / 1e9:.1f}B" if v >= 1e9 else f"${v / 1e6:,.0f}M"


def apply_headline_cards(kpis, live_data, history, veteran_jst=None, pathways=None, basic_training=None, apprenticeship=None):
    """Veteran Sprint and Estimated savings in the same slim format as the headcount card, with the
    20-year impact folded into Estimated savings, and the College Pathways with CPL count card
    (Sam, 2026-12-07). Every figure is a feed or repo value; a row with no stored Aug 8 value shows
    no change. Run after apply_headline_units."""
    raw = (live_data or {}).get("raw") or {}
    history = history or []
    aug8 = read_aug8_baseline()
    POP = {"Military": "military", "Workforce/Other": "workforce", "Apprentice": "apprentice"}

    def hbase(key):
        return _history_lookup(history, key, date_str=TREND_BASELINE_DATE)

    # ── Estimated savings, with the 20-year impact inside ──
    sav = raw.get("Savings"); yi = raw.get("YearImpact")
    if sav and "estimated_savings" in kpis:
        card = kpis["estimated_savings"]
        sav_m = round(sav / 1e6, 1)
        b_m = hbase("savings_m")
        card["label"] = "Estimated savings"
        card["value"] = _money_short(sav)
        card["breakdowns"] = [dict(b) for b in (card.get("breakdowns") or [])]
        if b_m:
            ch = _trend_change(sav_m, b_m)
            card["trend"] = {"text": True, "from_s": f"${b_m:,.0f}M", "to_s": f"${sav_m:,.0f}M", "diff": ch[0],
                             "diff_s": _fmt_diff(ch[0], "m"), "pct": ch[1],
                             "d30": _trend_change(sav_m, _history_lookup(history, "savings_m", days_ago=30)), "fmt": "m"}
        s_base = aug8.get("savings") or {}
        for bd in card["breakdowns"]:
            p = POP.get(bd.get("label"))
            if p:
                bd["chg"] = _row_change(_parse_rounded(bd["value"]), _parse_rounded(s_base.get(p)), s_base.get(p), approx=True)
        if yi:
            yi_b = round(yi / 1e9, 2)
            yb = hbase("year_impact_b")
            e_bds = [dict(b) for b in (kpis.get("twenty_year_impact", {}).get("breakdowns") or [])]
            y_base = aug8.get("year_impact") or {}
            for bd in e_bds:
                p = POP.get(bd.get("label"))
                if p:
                    bd["chg"] = _row_change(_parse_rounded(bd["value"]), _parse_rounded(y_base.get(p)), y_base.get(p), approx=True)
            extra = {"label": "20-year impact", "value": _money_short(yi), "breakdowns": e_bds}
            if yb:
                ch = _trend_change(yi_b, yb)
                extra["trend"] = {"text": True, "from_s": f"${yb:.2f}B", "to_s": f"${yi_b:.2f}B", "diff": ch[0],
                                  "diff_s": _fmt_diff(ch[0], "b"), "pct": ch[1],
                                  "d30": _trend_change(yi_b, _history_lookup(history, "year_impact_b", days_ago=30)), "fmt": "b"}
            card["extra"] = extra
        units = raw.get("Units")
        calc = []
        if units:
            calc.append(f"Estimated savings, {_money_short(sav)}: MAP's own figure (${sav:,.0f}) for the cost to students of the "
                        f"{units:,.0f} applied units, worked out at the Chancellor's Office with the Beacon Economics per-unit factor. "
                        f"Today's feed implies ${sav / units:,.0f} per unit.")
        a_sav = (aug8.get("savings") or {}).get("total_exact"); a_yi = (aug8.get("year_impact") or {}).get("total_exact")
        if sav and yi:
            then = f"; on Aug 8 it was {a_yi / a_sav:.2f} times" if (a_sav and a_yi) else ""
            calc.append(f"20-year impact, {_money_short(yi)}: MAP's own long-run earnings figure (${yi:,.0f}). Today it is "
                        f"{yi / sav:.2f} times the savings figure{then}.")
        calc.append("The 30-day increase compares today with 30 days ago and the quarterly increase compares today with Aug 8, 2026. Savings use kpi_history.json (whole dollar millions); the 20-year impact uses its two-decimal dollar billions. "
                    "The population rows have no 30-day value; their quarterly increase compares with the MAP card's own Aug 8 figures, which round to the nearest $1 million, so their percents are whole numbers and approximate.")
        card["calc"] = calc
        card["footnote"] = ["Source: MAP CPL Dashboard feed (Savings and YearImpact), the same figures as MAP's own dashboard.", POPULATION_OVERLAP_NOTE]

    # ── Veteran Sprint ──
    if "veteran_sprint" in kpis:
        card = kpis["veteran_sprint"]
        sw = (veteran_jst or {}).get("statewide") or {}
        vets = int(sw.get("vets") or 0); jst = int(sw.get("jst") or 0)
        stars = int((live_data or {}).get("star_college_count") or sw.get("star_colleges") or 0)
        vb = aug8.get("veteran_sprint") or {}
        card["label"] = "Veteran Sprint"
        card["sub"] = "Star colleges"
        if stars:
            card["value"] = str(stars)
            b_star = hbase("star_colleges") or vb.get("star_colleges")
            if b_star:
                ch = _trend_change(stars, b_star)
                card["trend"] = {"text": True, "from_s": f"{b_star:,}", "to_s": f"{stars:,}", "diff": ch[0],
                                 "diff_s": _signed(ch[0]), "pct": ch[1],
                                 "d30": _trend_change(stars, _history_lookup(history, "star_colleges", days_ago=30))}
        mil_units = ((history[-1] if history else {}).get("units_military"))
        rows = []
        if jst:
            # Above the fold (Sam, 2026-12-22). MAP's JST count is its military student count
            # (fetch_veteran_jst.py), so students_military holds the 30-day value.
            b = vb.get("jsts_uploaded")
            card["head2"] = {"label": "JSTs uploaded", "value": f"{jst:,}", "note": "goal 30,000",
                             "chg": _row_change(jst, b, f"{b:,}", base30=_history_lookup(history, "students_military", days_ago=30)) if b else None}
        if vets:
            b = vb.get("vets_reported")
            rows.append({"label": "Veterans reported", "value": f"{vets:,}", "note": "reported to MIS by colleges",
                         "chg": _row_change(vets, b, f"{b:,}") if b else None})
        # Goal 2 (Sam, 2026-12-16): credit colleges whose default is course credit only. A course
        # combined with area or elective units is the old style and stays out of the count ("one of
        # them needs to be course only so we know those colleges have satisfied goal 2 entirely").
        # Held, with no row, when the reading is stale.
        if basic_training:
            rows.append({"label": "Course credit only for basic training",
                         "value": f"{basic_training['course_only']:,} colleges",
                         "note": f"of {basic_training['credit_colleges']:,} credit colleges"})
        if mil_units:
            r = _parse_rounded((aug8.get("units") or {}).get("military"))
            rows.append({"label": "Military applied units", "value": _fmt_whole(mil_units),
                         "chg": _row_change(mil_units, r, (aug8.get("units") or {}).get("military"), approx=True) if r else None})
        card["breakdowns"] = rows
        card["star"] = True
        calc = []
        if stars:
            calc.append(f"Star colleges, {stars}: a college earns a star when the JSTs uploaded to MAP are at least 75% of the veterans it reported to MIS. "
                        f"The headline is MAP's own count of those colleges.")
        if jst and vets:
            b_cov = (vb.get("jsts_uploaded") or 0) / vb["vets_reported"] * 100 if vb.get("vets_reported") else None
            calc.append(f"JSTs uploaded, {jst:,}, against the 30,000 goal ({jst / 30000 * 100:.0f}%). Statewide, JSTs per veteran reported is {jst / vets * 100:.0f}% "
                        f"({jst:,} divided by {vets:,})" + (f", up from {b_cov:.0f}% on Aug 8." if b_cov else "."))
        if basic_training:
            calc.append(basic_training_calc_note(basic_training))
        else:
            calc.append(f"Course credit only for basic training is held today: the default credit reading is missing or more than "
                        f"{DEFAULT_CREDIT_MAX_AGE_DAYS} days old, so no count shows.")
        if mil_units:
            calc.append(f"Military applied units, {_fmt_whole(mil_units)}: the feed's military population units. The Aug 8 figure is the MAP card's own, rounded to the nearest 1,000, so that percent is whole and approximate.")
        calc.append("Veterans reported, JSTs uploaded and the star count on Aug 8 are exact counts from veteran_jst.json and kpi_history.json.")
        card["calc"] = calc
        card["footnote"] = ["A star marks a college whose JSTs uploaded are at least 75% of the veterans it reported to MIS."]

    # ── Apprenticeship Sprint ──
    if apprenticeship:
        card = apprenticeship_sprint_card(raw, history, aug8, apprenticeship)
        if card:
            kpis["apprenticeship_sprint"] = card

    # ── College Pathways with CPL ──
    if pathways:
        n = pathways["programs_with_cpl"]
        cur = pathways["programs_current"]
        grp = pathways.get("by_award", {})
        card = {
            "value": f"{n:,}", "label": "College Pathways with CPL",
            "sub": "COCI programs with a course that carries CPL",
            "breakdowns": [
                {"label": "Colleges", "value": f"{pathways['colleges']:,}", "note": "with at least one such program"},
                {"label": "Certificates", "value": f"{grp.get('Certificate', 0):,}"},
                {"label": "Degrees", "value": f"{grp.get('Degree', 0):,}"},
                {"label": "Associate degrees for transfer", "value": f"{grp.get('Associate degree for transfer', 0):,}"},
                {"label": "Share of current programs", "value": f"{n / cur * 100:.1f}%", "note": f"of {cur:,}"},
            ],
            "calc": [
                f"College Pathways with CPL, {n:,}: COCI programs (degrees and certificates in the Chancellor's Office Curriculum Inventory) with at least one course that carries CPL at the same college. A program counts once.",
                f"A course carries CPL when the Common Exhibit Reference lists it as the college's own course on an articulation. {pathways['cpl_courses_in_programs']:,} such courses sit inside these programs, at {pathways['colleges']:,} of the {pathways['colleges_with_cpl_courses']:,} colleges that articulate any course.",
                f"The base is the {cur:,} COCI programs with Active or Approved status that the program-course file lists. {pathways.get('active_only_programs_with_cpl', 0):,} of the {n:,} are Active programs.",
            ],
            "footnote": ["The program-course file does not list every program's courses, so this is a lower bound."],
        }
        if pathways.get("programs_with_cpl_without_flagged"):
            card["calc"].append(f"Leaving out the exhibit titles flagged as courses mistaken for exhibits gives {pathways['programs_with_cpl_without_flagged']:,}.")
        kpis["pathways_with_cpl"] = card
    return kpis


def render_kpi_section_html(kpis, kpi_display_order=None, kpi_params=None):
    """
    Generate static HTML for the headline KPI cards section,
    including LIVE badges, subtitles, and population breakdowns.
    kpi_display_order: list of KPI keys in desired display order.
    kpi_params: tunable parameters from the KPI_Config sheet (used to
                interpolate placeholders in algo descriptions).
    """
    default_order = ['cumulative_students', 'eligible_units', 'transcripted_units',
                     'map_exhibits',
                     'statewide_exhibits',
                     'active_colleges', 'articulation_colleges',
                     'estimated_savings', 'veteran_sprint', 'apprenticeship_sprint', 'pathways_with_cpl']
    display_keys =kpi_display_order if kpi_display_order else default_order
    # Credit Recommendations is dropped from the headline cards (Sam, 2026-12-07) and the 20-year
    # impact lives inside Estimated savings. Their data stays in kpis for the workplan sync and exports.
    display_keys = [k for k in display_keys if k not in RETIRED_HEADLINE_KPIS]

    cards_html = ""
    for key in display_keys:
        kpi = kpis.get(key)
        if not kpi:
            continue

        # ── Standard KPI card rendering ──
        sub_html = ""
        if kpi.get("sub"):
            keep = " kpi-keep" if (str(kpi["sub"]).startswith("Target:") or key in ("veteran_sprint", "apprenticeship_sprint")) else ""
            sub_html = f'<div class="kpi-sub{keep}" style="font-size:0.75rem;opacity:0.85;margin-top:2px;color:var(--text-muted);">{kpi["sub"]}</div>'
        trend_html = _trend_line_html(kpi)
        bd_html = ""
        if kpi.get("breakdowns"):
            rows = ""
            for bd in kpi["breakdowns"]:
                note_html = f' <span class="kpi-bd-note">({bd["note"]})</span>' if bd.get("note") else ""
                rows += (f'<div class="kpi-bd-row">'
                         f'<span class="kpi-bd-label">{bd["label"]}{note_html}</span>'
                         f'<span class="kpi-bd-value">{bd["value"]}</span>'
                         f'</div>\n' + _chg_line_html(bd.get("chg")))
            bd_html = f'<div class="kpi-breakdowns">{rows}</div>'
        # A second figure folded into the card (Estimated savings carries the 20-year impact): its line
        # stays in the card's head (kpi-keep) and its own change and rows open with the details.
        extra = kpi.get("extra")
        extra_head = extra_html = ""
        if extra:
            extra_head = (f'<div class="kpi-keep kpi-extra"><span class="kpi-extra-l">{extra["label"]}</span> '
                          f'<span class="kpi-extra-v">{extra["value"]}</span></div>')
            ex_rows = "".join(
                f'<div class="kpi-bd-row"><span class="kpi-bd-label">{b["label"]}</span>'
                f'<span class="kpi-bd-value">{b["value"]}</span></div>\n' + _chg_line_html(b.get("chg"))
                for b in extra.get("breakdowns", []))
            extra_html = (f'<div class="kpi-breakdowns kpi-extra-body"><div class="kpi-extra-title">{extra["label"]}: '
                          f'{extra["value"]}</div>{_trend_line_html(kpi, extra.get("trend"))}{ex_rows}</div>')
        calc_html = ""
        if kpi.get("calc"):
            items = "".join(f'<li>{c}</li>' for c in kpi["calc"])
            calc_html = (f'<div class="kpi-calc"><div class="kpi-calc-title">How each number is calculated</div>'
                         f'<ul>{items}</ul></div>')

        # Footnote (e.g. tier criteria for Active Colleges)
        fn_html = ""
        if kpi.get("footnote"):
            fn_items = "".join(f'<div class="kpi-fn-item">{_public_units_words(item)}</div>' for item in kpi["footnote"])
            fn_html = f'<div class="kpi-footnote">{fn_items}</div>'

        algo_html = render_algo_details(key, params=kpi_params)

        # "wide" cards span 2 grid columns (the Statewide Exhibits per-category
        # rollup) — CSS lives in EXHIBIT_ANALYSIS_CSS (.kpi-card-wide).
        card_cls = "kpi-card kpi-card-wide" if kpi.get("wide") else "kpi-card"
        # "star" cards carry a gold ⭐ beside the headline number (Veteran
        # Sprint — Star Colleges; same glyph the College Activity table uses
        # for MAP Star College status). Decorative — kept out of kpi["value"]
        # so exports/reports that read the value stay clean.
        star_html = f'<span class="kpi-star-wrap" title="MAP Star Colleges">{STAR_ICON}</span>' if kpi.get("star") else ""
        card_key = CARD_KEYS.get(key, re.sub(r"[^a-z0-9]+", "", key.title().replace("_", "")))
        cards_html += (
            f'        <div class="{card_cls}" data-card-key="{card_key}">\n'
            f'            <div class="kpi-number">{kpi["value"]}{star_html}</div>\n'
            f'            <div class="kpi-label">{kpi["label"]}</div>\n'
            f'            {extra_head}\n'
            f'            {sub_html}\n'
            f'            {trend_html}\n'
            f'            {_head2_html(kpi.get("head2"))}\n'
            f'            {bd_html}\n'
            f'            {extra_html}\n'
            f'            {fn_html}\n'
            f'            {calc_html}\n'
            f'            {algo_html}\n'
            f'        </div>\n'
        )
    return cards_html


def _att_badge(attachments, act_num=None, project_id=None):
    """Return a small count badge HTML if there are attachments for an activity or project."""
    if not attachments:
        return ""
    count = 0
    if project_id:
        count = attachments.get("by_project", {}).get(str(project_id), 0)
    elif act_num:
        count = attachments.get("by_activity", {}).get(str(act_num), 0)
    if count <= 0:
        return ""
    return (f' <span style="background:var(--gold-accent);color:var(--on-mustard);font-size:0.6rem;'
            f'font-weight:700;padding:1px 5px;border-radius:8px;margin-left:2px;">'
            f'{count}</span>')


# ── Computed progress (actual vs the Goal/Stretch ladder) ────────────────────
# The card's progress bar was the manually-entered percent_complete, which drifts
# from the actuals on the ladder (Sam, 2026-06-29: "should be 100% — actual 8 =
# the stretch of 8"). These compute progress from the current value ÷ the CURRENT
# FISCAL-YEAR cumulative target, so the bar reads "on pace this year". A blue
# (Goal) + gold (Stretch) pair replaces the single bar when the data supports it;
# otherwise the manual % bar is kept (the simplest no-regression fallback).
_FY_SUFFIXES = ["2526", "2627", "2728", "2829", "2930"]
_FY_START_TO_SUFFIX = {2025: "2526", 2026: "2627", 2027: "2728", 2028: "2829", 2029: "2930"}


def _current_fy_suffix():
    """CCC fiscal year (Jul 1–Jun 30) → ladder column suffix. 2026-06 → '2526';
    2026-07 → '2627'. Clamped to the ladder's 2025-26 … 2029-30 range."""
    now = _now_pt()
    fy_start = now.year if now.month >= 7 else now.year - 1
    fy_start = max(2025, min(2029, fy_start))
    return _FY_START_TO_SUFFIX[fy_start]


def _fy_label(suffix):
    return f"20{suffix[:2]}-{suffix[2:]}"


def _parse_metric_num(s):
    """Parse a displayed metric/ladder value ('43,630', '8', '85%', '$269M',
    '100k', '') to a float, or None if it isn't a plain number. Recognizes a
    trailing k/M/B magnitude suffix (case-insensitive) so abbreviated live KPI
    display strings still parse for the computed progress bars (without this,
    '100k'/'$269M' parsed to None and silently disabled the bar)."""
    if s is None:
        return None
    t = str(s).strip().replace(",", "").replace("%", "").replace("$", "")
    if t == "" or t in ("—", "-", "N/A", "n/a", "TBD"):
        return None
    mult = 1.0
    if t and t[-1] in "kKmMbB":
        mult = {"k": 1e3, "m": 1e6, "b": 1e9}[t[-1].lower()]
        t = t[:-1].strip()
    try:
        return float(t) * mult
    except ValueError:
        return None


def _ladder_target(vals_by_suffix, suffix):
    """The current-FY cumulative target; if that column is blank, fall back to the
    most recent non-blank target ≤ current FY, then the nearest later one. Returns
    a positive float or None."""
    v = _parse_metric_num(vals_by_suffix.get(suffix))
    if v is not None and v > 0:
        return v
    idx = _FY_SUFFIXES.index(suffix)
    order = list(range(idx, -1, -1)) + list(range(idx + 1, len(_FY_SUFFIXES)))
    for i in order:
        v = _parse_metric_num(vals_by_suffix.get(_FY_SUFFIXES[i]))
        if v is not None and v > 0:
            return v
    return None


def _compute_dual_progress(metric, goals_by_suffix, stretches_by_suffix, suffix=None):
    """Return {goal_pct, stretch_pct, fy_label} (pcts are true values, may exceed
    100) or None when it can't be computed (no numeric actual, or no positive
    target on either ladder). Caller renders the manual % bar when None."""
    actual = _parse_metric_num(metric)
    if actual is None:
        return None
    suffix = suffix or _current_fy_suffix()
    goal_t = _ladder_target(goals_by_suffix, suffix)
    stretch_t = _ladder_target(stretches_by_suffix, suffix)
    if not goal_t and not stretch_t:
        return None
    out = {"fy_label": _fy_label(suffix)}
    out["goal_pct"] = int(round(actual / goal_t * 100)) if goal_t else None
    out["stretch_pct"] = int(round(actual / stretch_t * 100)) if stretch_t else None
    return out


def _dual_progress_html(prog):
    """Render the blue (Goal) + gold (Stretch) computed-progress bars."""
    def _bar(label, pct, fill_color, text_color=None):
        # The words take the text grade (--mustard-text for the gold Stretch
        # bar): --gold-accent is a fill, 1.95:1 as ink on white (S354 UI pass).
        if pct is None:
            return ""
        met = pct >= 100
        text_color = text_color or fill_color
        label_color = "var(--green-progress)" if met else text_color
        width = max(0, min(100, pct))
        return (
            f'                    <div style="display:flex;justify-content:space-between;font-size:0.66rem;margin-bottom:0.1rem;">\n'
            f'                        <span style="color:{text_color};font-weight:600;">{label}{" ✓" if met else ""}</span>\n'
            f'                        <span style="font-weight:700;color:{label_color};">{pct}%</span>\n'
            f'                    </div>\n'
            f'                    <div style="height:5px;background:var(--surface-muted);border-radius:3px;overflow:hidden;margin-bottom:0.35rem;">\n'
            f'                        <div style="height:100%;width:{width}%;background:{"var(--green-progress)" if met else fill_color};border-radius:3px;"></div>\n'
            f'                    </div>\n'
        )
    return (
        f'                <div class="akpi-progress" style="margin-top:0.5rem;">\n'
        f'                    <div style="font-size:0.6rem;color:var(--text-muted);margin-bottom:0.25rem;" '
        f'title="Cumulative actual ÷ the {prog["fy_label"]} cumulative target">Progress vs {prog["fy_label"]} target</div>\n'
        + _bar("Goal", prog.get("goal_pct"), "var(--cobalt)")
        + _bar("Stretch", prog.get("stretch_pct"), "var(--gold-accent)", "var(--mustard-text)")
        + f'                </div>\n'
    )


def render_activity_kpis_html(activity_kpis, annual_goals=None, update_log=None, attachments=None):
    """
    Generate static HTML for the 19 activity-level KPI cards section.
    KPI cards are grouped under Goal sub-headers within each Activity.
    annual_goals: list from build_workplan_goals_from_supabase() — used to show
    2025-26 targets.
    """
    if not activity_kpis:
        return ""

    # Build a lookup: activity number → list of annual goal rows for that activity
    ag_by_activity = {}
    if annual_goals:
        for ag in annual_goals:
            act_num = ag["id"].split(".")[0]
            ag_by_activity.setdefault(act_num, []).append(ag)

    # Title now lives in the collapsible wrapper header — do not emit it here.
    html = ''

    # Activity-level goals for progress bars
    activity_goals = {
        "Activity 1": "AI-enhanced MAP platform with student portal, integrations, and credential registry",
        "Activity 2": "1,000 statewide credit recommendations from 25 faculty/industry workgroups",
        "Activity 3": "Statewide CPL data infrastructure tracking 250K students across 116 colleges",
        "Activity 4": "Scale CPL through sprints, partnerships, training, policy, and sustainable funding",
    }

    for group in activity_kpis:
        act_id = group["activity_id"]
        act_name = group["activity_name"].replace(act_id + ": ", "")
        act_num = act_id.replace("Activity ", "")

        # Compute average progress across sub-activities in this group
        pcts = [kpi.get("pct", 0) for kpi in group["kpis"]]
        avg_pct = round(sum(pcts) / len(pcts)) if pcts else 0
        completed = sum(1 for p in pcts if p >= 100)
        total_kpis = len(pcts)
        # Single source of truth: the Activity brief description now lives in
        # workplan_goals.description (carried on the group as activity_desc).
        # The hardcoded activity_goals dict is a defensive fallback only.
        act_goal_text = group.get("activity_desc") or activity_goals.get(act_id, "")

        # Determine bar color based on avg progress
        if avg_pct >= 75:
            bar_color = label_color = "var(--green-progress)"  # green
        elif avg_pct >= 50:
            bar_color, label_color = "var(--gold-accent)", "var(--mustard-text)"  # gold bar, readable label
        elif avg_pct >= 25:
            bar_color = label_color = "var(--cobalt)"  # blue
        else:
            bar_color, label_color = "#888", "var(--text-muted)"  # gray bar, readable label (#888 ink is 3.54:1)

        # This fiscal year's goals for this activity: the latest Current against
        # the year's goal (S426: one Current per year; a live row carries the live
        # value under the fiscal year).
        ag_items = ag_by_activity.get(act_num, [])
        annual_summary = ""
        if ag_items:
            _fy = current_workplan_year()
            parts = []
            for ag in ag_items:
                g_val = ag["goal"].get(_fy, 0)
                c_val = _summary_current(ag, _fy)
                if g_val:
                    g_int = int(g_val) if float(g_val) == int(g_val) else g_val
                    c_int = int(c_val) if float(c_val) == int(c_val) else c_val
                    # Shorten name for display
                    short_name = ag["name"]
                    if len(short_name) > 30:
                        short_name = short_name[:28] + "…"
                    parts.append(f'{short_name}: <strong>{fmt_number(c_int)}</strong>/{fmt_number(g_int)}')
            if parts:
                annual_summary = (
                    '<div style="margin-top:0.3rem;display:flex;flex-wrap:wrap;gap:0.3rem 1rem;">'
                    + f'<span style="font-size:0.7rem;color:var(--text-muted);font-weight:600;">{_fy} goals:</span>'
                    + ''.join(f'<span style="font-size:0.7rem;color:var(--text-muted);">{p}</span>' for p in parts)
                    + '</div>'
                )

        # data-activity-id: the Annual Workplan Goals tab's "Activity cards" link
        # lands here (card_actions.js, #activities-projects/activity-N).
        html += f'            <div class="activity-group" data-activity-id="{html_escape(str(act_num), quote=True)}">\n'
        html += (f'            <div class="activity-group-header">\n'
                 f'                <h3><span style="color:var(--text-muted);font-weight:600;">{act_id}:</span> {html_escape(act_name)}</h3>\n'
                 # The row wraps (each link keeps nowrap): with Add sub-activity it ran
                 # 71px past a 390px screen (measured S377).
                 f'                <span style="display:inline-flex;flex-wrap:wrap;gap:0.3rem 0.8rem;align-items:center;">\n'
                 f'                <a href="#raci" class="act-raci-link" data-raci-key="activity:{act_num}" title="Who\'s Responsible / Accountable / Consulted / Informed for this Activity — hover for the roster, click to open Team &amp; RACI" '
                 f'onclick="try{{sessionStorage.setItem(\'cpl_raci_focus\',\'activity:{act_num}\')}}catch(e){{}}" '
                 f'style="display:inline-flex;align-items:center;min-height:24px;font-size:0.72rem;font-weight:600;color:var(--accent-link);text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;white-space:nowrap;">RACI</a>\n'
                 # No Update link here (S377): an Activity's summary is drafted by
                 # Refresh summaries (activity_summaries.js) and posted by a reviewer.
                 f'                <a href="#raci" class="act-nudge-link" title="Nudge this Activity\'s Responsible / Accountable people for a status update (opens your mail app — nothing is auto-sent)" '
                 f'onclick="try{{sessionStorage.setItem(\'cpl_nudge_focus\',\'activity:{act_num}\')}}catch(e){{}}" '
                 f'style="display:inline-flex;align-items:center;min-height:24px;font-size:0.72rem;font-weight:600;color:var(--accent-link);text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;white-space:nowrap;">Nudge</a>\n'
                 f'                <a href="#workplan-goals" class="act-targets-link" title="Annual + 2030 targets live on the Annual Workplan Goals tab" '
                 f'style="display:inline-flex;align-items:center;min-height:24px;font-size:0.72rem;font-weight:600;color:var(--accent-link);text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;white-space:nowrap;">Targets &#8599; Annual Workplan Goals</a>\n'
                 f'                </span>\n'
                 f'            </div>\n')
        # Activity Lead — driven LIVE from the RACI Responsible by card_raci.js
        # (keyed `activity:N`); hidden until the overlay fills it (the activity
        # has no creation-era lead of its own).
        html += (f'            <div class="cpl-raci-lead-row" style="display:none;padding:0 0.5rem 0.4rem 0.5rem;font-size:0.74rem;color:var(--text-muted);">'
                 f'<strong>Lead:</strong> <span class="cpl-raci-lead" data-raci-key="activity:{act_num}" '
                 f'title="Responsible (from the Team &amp; RACI matrix)">&mdash;</span></div>\n')
        # Activity progress bar with goal + annual targets
        html += (f'            <div style="padding:0 0.5rem 0.6rem 0.5rem;">\n'
                 f'                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.25rem;">\n'
                 f'                    <span style="font-size:0.75rem;color:var(--text-muted);">{html_escape(act_goal_text)}</span>\n'
                 f'                    <span style="font-size:0.75rem;font-weight:700;color:{label_color};white-space:nowrap;margin-left:0.5rem;">{avg_pct}% avg &middot; {completed}/{total_kpis} complete (toward 2030 goal)</span>\n'
                 f'                </div>\n'
                 f'                <div style="height:6px;background:var(--surface-muted);border-radius:3px;overflow:hidden;">\n'
                 f'                    <div style="height:100%;width:{avg_pct}%;background:{bar_color};border-radius:3px;transition:width 0.3s;"></div>\n'
                 f'                </div>\n'
                 f'            </div>\n')
        # Insert 2025-26 annual goal summary below progress bar
        if annual_summary:
            html += f'            <div style="padding:0 0.5rem 0.3rem 0.5rem;">{annual_summary}</div>\n'

        # Live-update hook (Activity level) — card_updates.js fills this from the
        # Supabase `item_updates` table (RACI tab 📝 composer, keyed `activity:N`),
        # showing the newest posted Activity update with a timestamp. Hidden until populated.
        html += (f'            <div class="cpl-live-update" data-update-key="activity:{act_num}" '
                 f'style="display:none;margin:0 0.5rem 0.4rem 0.5rem;border-top:1px solid var(--border);padding-top:0.4rem;"></div>\n')

        # Option-B (Activities reorg 2026-07-21): render ALL sub-activities in a
        # single grid per Activity, ordered by dotted id (build_activity_kpis
        # already sorted them; nesting is shown via a per-card depth accent). The
        # per-Goal sub-grouping ("Goal 1/2/3" banners) is dropped — Path A: the 3
        # CPL Goals were a redundant Vision-2030 overlay. `cpl_goal` stays in the
        # data (the annual report's Vision-2030 section still reads it); it is
        # just no longer rendered as a card sub-header here.
        goal_groups = {"_all": list(group["kpis"])}
        sorted_goals = ["_all"]

        for goal_key in sorted_goals:
            goal_kpis = goal_groups[goal_key]
            goal_info = CPL_GOALS.get(goal_key, {})
            goal_title = goal_info.get("title", "")
            if goal_key != "Other" and goal_title:
                html += (f'            <div class="goal-subheader" style="margin:1rem 0 0.5rem 0;padding:0.5rem 0.8rem;'
                         f'background:linear-gradient(90deg,var(--navy-secondary) 0%,var(--navy-primary) 100%);border-radius:6px;">\n'
                         f'                <div style="display:flex;align-items:center;gap:0.6rem;">\n'
                         f'                    <span style="color:var(--gold-accent);font-weight:700;font-size:0.85rem;white-space:nowrap;">{goal_key}</span>\n'
                         f'                    <span style="color:#fff;font-size:0.8rem;font-weight:600;">{html_escape(goal_title)}</span>\n'
                         f'                </div>\n')
                # Add target text
                target = goal_info.get("target", "")
                if target:
                    html += f'                <div style="color:rgba(255,255,255,0.75);font-size:0.72rem;margin-top:0.2rem;line-height:1.3;">{html_escape(target)}</div>\n'
                html += f'            </div>\n'

            html += '            <div class="activity-kpi-grid">\n'

            for kpi in goal_kpis:
                has_metric = kpi.get("metric") and kpi["metric"] not in ("0", "")
                card_class = "has-metric" if has_metric else "no-metric"
                status_raw = kpi.get("status", "")
                status_class = status_raw.lower().replace(" ", "-")

                # Activities reorg: filter data-attrs + the ◆ sprint badge + a
                # child-depth accent so nesting reads at a glance and the sprint
                # filter chip can show/hide the campaign's pieces across cards.
                _depth = kpi.get("depth", 0)
                _sprint = kpi.get("sprint_tag", "") or ""
                _goal_m = re.match(r'(Goal\s*\d+)', kpi.get("goal", "") or "")
                _goal_num = _goal_m.group(1) if _goal_m else ""
                _child_accent = (' style="border-left:3px solid var(--cobalt);"'
                                 if _depth else '')
                _sprint_badge = (
                    f'<span class="akpi-sprint-badge" data-sprint="{html_escape(_sprint, quote=True)}" '
                    f'title="{html_escape(_sprint, quote=True)} — cross-cutting sprint campaign" '
                    f'style="font-size:0.6rem;font-weight:700;color:var(--mustard-text);'
                    f'background:var(--gold-accent);border-radius:10px;padding:1px 7px;margin-left:auto;'
                    f'white-space:nowrap;">&#9670; {html_escape(_sprint)}</span>'
                    if _sprint else '')

                html += (f'            <div class="activity-kpi-card {card_class}" '
                         f'data-pid="{html_escape(str(kpi["id"]), quote=True)}" '
                         f'data-activity="Activity {act_num}" '
                         f'data-goal="{html_escape(_goal_num, quote=True)}" '
                         f'data-sprint="{html_escape(_sprint, quote=True)}" '
                         f'data-depth="{_depth}"{_child_accent}>\n')
                html += (f'                <div class="akpi-header">\n'
                         f'                    <span class="akpi-id">{html_escape(str(kpi["id"]))}</span>\n'
                         f'                    <span class="akpi-status status-badge status-{html_escape(status_class, quote=True)}" '
                         f'style="margin:0;font-size:0.7rem;padding:0.15rem 0.5rem;">{html_escape(status_raw)}</span>\n'
                         f'                    {_sprint_badge}\n'
                         f'                </div>\n')
                html += f'                <div class="akpi-name">{html_escape(str(kpi["name"]))}</div>\n'

                # Sub-activity Lead — driven LIVE from the RACI Responsible by
                # card_raci.js (keyed `project:<id>`, the same key its RACI row
                # uses); hidden until the overlay fills it.
                html += (f'                <div class="cpl-raci-lead-row" style="display:none;font-size:0.7rem;color:var(--text-muted);margin:-0.1rem 0 0.3rem 0;">'
                         f'<strong>Lead:</strong> <span class="cpl-raci-lead" '
                         f'data-raci-key="project:{html_escape(str(kpi["id"]), quote=True)}" '
                         f'title="Responsible (from the Team &amp; RACI matrix)">&mdash;</span></div>\n')

                # 2030 Goal & Stretch subtitle
                g2930 = kpi.get("goal_2930", "")
                s2930_val = kpi.get("stretch_2930", "")
                if g2930:
                    sub_parts = [f'2030 Goal: {g2930}']
                    if s2930_val:
                        sub_parts.append(f'Stretch: {s2930_val}')
                    html += (f'                <div style="font-size:0.7rem;color:var(--text-muted);margin:-0.2rem 0 0.3rem 0;">'
                             f'{" &nbsp; ".join(sub_parts)}</div>\n')

                if has_metric:
                    html += (f'                <div class="akpi-metric-row">\n'
                             f'                    <span class="akpi-metric-value">{kpi["metric"]}</span>\n'
                             f'                    <span class="akpi-metric-unit">{html_escape(str(kpi["unit"]))}</span>\n'
                             f'                </div>\n')
                else:
                    html += (f'                <div class="akpi-metric-row">\n'
                             f'                    <span class="akpi-metric-unit akpi-metric-unit-none">{html_escape(str(kpi["unit"]))}</span>\n'
                             f'                </div>\n')
                # How the numbers are counted (projects.count_note), so a reader of a
                # tech-development target knows what a "4" means.
                if kpi.get("count_note"):
                    html += (f'                <div class="akpi-count-note" style="font-size:0.7rem;color:var(--text-muted);'
                             f'margin:-0.1rem 0 0.4rem 0;">How it is counted: {html_escape(str(kpi["count_note"]))}</div>\n')

                # Annual cumulative goals — mini table: Year / Goal / Stretch
                g2526 = kpi.get("goal_2526", "")
                g2627 = kpi.get("goal_2627", "")
                g2728 = kpi.get("goal_2728", "")
                g2829 = kpi.get("goal_2829", "")
                g2930_v = kpi.get("goal_2930", "")
                s2526 = kpi.get("stretch_2526", "")
                s2627 = kpi.get("stretch_2627", "")
                s2728 = kpi.get("stretch_2728", "")
                s2829 = kpi.get("stretch_2829", "")
                s2930 = kpi.get("stretch_2930", "")
                any_goal = g2526 or g2627 or g2728 or g2829 or g2930_v
                if any_goal:
                    tbl_style = ('font-size:0.65rem;border-collapse:collapse;width:100%;'
                                 'margin-top:0.3rem;text-align:center;')
                    th_style = 'padding:2px 4px;color:var(--text-muted);font-weight:600;border-bottom:1px solid #ddd;'
                    td_style = 'padding:2px 4px;'
                    html += f'                <table style="{tbl_style}">\n'
                    # Header row: YEAR
                    html += '                  <tr>\n'
                    html += f'                    <td style="{th_style}font-weight:700;text-align:left;">YEAR</td>\n'
                    for yr in ['2526', '2627', '2728', '2829', '2930']:
                        html += f'                    <td style="{th_style}">{yr}</td>\n'
                    html += '                  </tr>\n'
                    # Goal row
                    html += '                  <tr>\n'
                    html += f'                    <td style="{td_style}font-weight:600;text-align:left;color:var(--navy-primary);">GOAL</td>\n'
                    for v in [g2526, g2627, g2728, g2829, g2930_v]:
                        html += f'                    <td style="{td_style}">{v}</td>\n'
                    html += '                  </tr>\n'
                    # Stretch row
                    html += '                  <tr>\n'
                    html += f'                    <td style="{td_style}font-weight:600;text-align:left;color:var(--mustard-text);">STRETCH</td>\n'
                    for v in [s2526, s2627, s2728, s2829, s2930]:
                        html += f'                    <td style="{td_style}color:var(--mustard-text);">{v}</td>\n'
                    html += '                  </tr>\n'
                    html += '                </table>\n'
                    html += ('                <div style="font-size:0.55rem;color:var(--text-muted);'
                             'font-style:italic;margin-top:0.15rem;">Note: All values are cumulative</div>\n')

                # Progress — computed from the actual vs the current fiscal-year
                # Goal/Stretch ladder (blue Goal bar + gold Stretch bar). Falls
                # back to the manual percent_complete bar when the value isn't
                # numeric or the ladder has no positive target (Sam, 2026-06-29).
                _goals_by = {"2526": g2526, "2627": g2627, "2728": g2728, "2829": g2829, "2930": g2930_v}
                _stretches_by = {"2526": s2526, "2627": s2627, "2728": s2728, "2829": s2829, "2930": s2930}
                _prog = _compute_dual_progress(kpi.get("metric"), _goals_by, _stretches_by)
                if _prog is not None:
                    html += _dual_progress_html(_prog)
                    continue_manual_bar = False
                else:
                    continue_manual_bar = True

                # Manual percent_complete bar (fallback only).
                pct = kpi.get("pct", 0)
                if pct >= 75:
                    pbar_color = plabel_color = "var(--green-progress)"
                elif pct >= 50:
                    pbar_color, plabel_color = "var(--gold-accent)", "var(--mustard-text)"
                elif pct >= 25:
                    pbar_color = plabel_color = "var(--cobalt)"
                else:
                    pbar_color, plabel_color = "#888", "var(--text-muted)"  # gray bar, readable label
                if continue_manual_bar:
                    html += (f'                <div class="akpi-progress" style="margin-top:0.5rem;">\n'
                         f'                    <div style="display:flex;justify-content:space-between;font-size:0.7rem;margin-bottom:0.15rem;">\n'
                         f'                        <span style="color:var(--text-muted);">Progress</span>\n'
                         f'                        <span style="font-weight:700;color:{plabel_color};">{pct}%</span>\n'
                         f'                    </div>\n'
                         f'                    <div style="height:5px;background:var(--surface-muted);border-radius:3px;overflow:hidden;">\n'
                         f'                        <div style="height:100%;width:{pct}%;background:{pbar_color};border-radius:3px;"></div>\n'
                         f'                    </div>\n'
                         f'                </div>\n')

                # Sprint components for 4.1
                if kpi.get("sprint_components"):
                    html += '                <div class="akpi-sprint-components" style="margin-top:0.5rem;font-size:0.75rem;">\n'
                    for sc in kpi["sprint_components"]:
                        sc_status_class = sc.get("status", "").lower().replace(" ", "-")
                        html += (f'                    <div style="display:flex;justify-content:space-between;padding:0.2rem 0;border-bottom:1px solid rgba(0,0,0,0.05);">\n'
                                 f'                        <span><strong>{sc["id"]}</strong> {sc["name"]}</span>\n'
                                 f'                        <span class="status-badge status-{sc_status_class}" style="font-size:0.65rem;padding:0.1rem 0.4rem;">{sc.get("status","")}</span>\n'
                                 f'                    </div>\n')
                    html += '                </div>\n'

                # ── Notes section: Last updated + Latest Update + Workplan Note + history toggle ──
                kpi_update = kpi.get("update", "")
                kpi_wp = kpi.get("workplan_notes", "")
                kpi_date = kpi.get("update_date", "")
                kpi_pid = kpi["id"]
                kpi_notes_list = (update_log or {}).get(kpi_pid, [])

                # Live-update hook — card_updates.js fills this from the Supabase
                # `item_updates` table (the RACI tab's 📝 composer writes here),
                # showing the newest posted update with a timestamp. Hidden until
                # populated; when shown it hides the creation-era static line below.
                html += (f'                <div class="cpl-live-update" '
                         f'data-update-key="project:{html_escape(str(kpi_pid), quote=True)}" '
                         f'style="display:none;margin-top:0.5rem;border-top:1px solid var(--border);padding-top:0.4rem;"></div>\n')

                if kpi_update or kpi_wp:
                    # Toggle for full history
                    toggle_part = ""
                    if len(kpi_notes_list) > 1:
                        toggle_part = (
                            f'                        <label style="display:inline-flex;align-items:center;gap:0.3rem;'
                            f'font-size:0.68rem;color:var(--navy-secondary);cursor:pointer;margin-left:auto;min-height:24px;">'
                            f'<input type="checkbox" class="notes-history-toggle" data-pid="{kpi_pid}" '
                            f'style="accent-color:var(--accent-link);cursor:pointer;"> '
                            f'Show all ({len(kpi_notes_list)})</label>\n'
                        )

                    html += (f'                <div style="margin-top:0.5rem;border-top:1px solid var(--border);padding-top:0.4rem;">\n'
                             f'                    <div style="display:flex;align-items:center;margin-bottom:0.3rem;">\n'
                             f'                        <span style="font-size:0.7rem;color:var(--text-muted);">Last updated: '
                             f'<strong style="color:var(--navy-primary);">{kpi_date}</strong></span>\n'
                             f'{toggle_part}'
                             f'                    </div>\n')

                    # Latest Update (col P)
                    if kpi_update:
                        html += (f'                    <div class="cpl-static-update" style="font-size:0.75rem;color:var(--text-body);line-height:1.4;margin-bottom:0.3rem;">'
                                 f'<span style="font-size:0.62rem;font-weight:600;background:var(--navy-secondary);color:var(--on-accent);'
                                 f'padding:0.1rem 0.3rem;border-radius:3px;margin-right:0.25rem;">Latest Update</span>'
                                 f'{kpi_update}</div>\n')

                    # Workplan Note (col V)
                    if kpi_wp:
                        html += (f'                    <div style="font-size:0.75rem;color:var(--text-body);line-height:1.4;margin-bottom:0.3rem;">'
                                 f'<span style="font-size:0.62rem;font-weight:600;background:var(--gold-accent);color:var(--on-mustard);'
                                 f'padding:0.1rem 0.3rem;border-radius:3px;margin-right:0.25rem;">Workplan Note</span>'
                                 f'{kpi_wp}</div>\n')

                    # Full history (hidden by default)
                    if len(kpi_notes_list) > 1:
                        type_badge_css = {
                            "update":   "background:var(--navy-secondary);color:var(--on-accent);",
                            "workplan": "background:var(--gold-accent);color:var(--on-mustard);",
                        }
                        type_labels = {"update": "Progress Update", "workplan": "Workplan Note"}
                        html += (f'                    <div class="notes-history" data-pid="{kpi_pid}" '
                                 f'style="display:none;margin-top:0.3rem;max-height:200px;overflow-y:auto;'
                                 f'border-left:3px solid var(--gold-accent);padding-left:0.5rem;">\n')
                        for n in kpi_notes_list:
                            ntype = n.get("type", "update")
                            badge_style = type_badge_css.get(ntype, type_badge_css["update"])
                            badge_label = type_labels.get(ntype, "Update")
                            html += (f'                        <div style="margin-bottom:0.4rem;">'
                                     f'<span style="font-size:0.68rem;font-weight:700;color:var(--navy-primary);'
                                     f'background:var(--surface-muted);padding:0.1rem 0.35rem;border-radius:3px;">{n["date"]}</span>'
                                     f' <span style="font-size:0.6rem;font-weight:600;{badge_style}'
                                     f'padding:0.1rem 0.3rem;border-radius:3px;">{badge_label}</span>'
                                     f'<div style="font-size:0.73rem;color:var(--text-body);margin-top:0.1rem;line-height:1.3;">{n["note"]}</div>'
                                     f'</div>\n')
                        html += '                    </div>\n'

                    html += '                </div>\n'

                # Report + Attach + RACI + Update buttons. Each sub-activity is
                # its own RACI row (keyed `project:<id>`, like the Projects Grid
                # card below), so the 📝 Update composer + 👥 RACI deep-links work
                # here too (the Excel "Update" deep-link removed in Excel-retirement
                # P1 was a different, Excel-bound editor — this is the RACI tab's
                # braindump→CC composer).
                btn_style = ('display:inline-flex;align-items:center;gap:0.3rem;margin-top:0.5rem;'
                             'font-size:0.7rem;text-decoration:none;font-weight:600;'
                             'padding:0.25rem 0.5rem;border:1px solid #ddd;border-radius:4px;'
                             'cursor:pointer;transition:background 0.2s;margin-right:0.4rem;')
                kpi_pid_q = html_escape(str(kpi_pid), quote=True)
                html += (f'                <a href="reports/projects/{kpi_pid}_Report.docx" '
                         f'download class="report-btn" '
                         f'style="{btn_style}color:var(--navy-secondary);background:var(--surface-subtle);"'
                         f' onmouseover="this.style.background=\'var(--surface-muted)\'" onmouseout="this.style.background=\'var(--surface-subtle)\'">'
                         f'Report</a>'
                         f'<a href="#" '
                         f'class="attach-btn" '
                         f'data-folder="{html_escape(str(kpi_pid) + " " + str(kpi.get("name", "")), quote=True)}" '
                         f'style="{btn_style}color:var(--navy-secondary);background:var(--surface-subtle);"'
                         f' onmouseover="this.style.background=\'var(--surface-muted)\'" onmouseout="this.style.background=\'var(--surface-subtle)\'"'
                         f' title="Open SharePoint folder — use Upload or drag &amp; drop to add files">'
                         f'Attach'
                         f'{_att_badge(attachments, act_num)}</a>'
                         f'<a href="#raci" class="raci-link" data-raci-key="project:{kpi_pid_q}" '
                         f'onclick="try{{sessionStorage.setItem(\'cpl_raci_focus\',\'project:{kpi_pid_q}\')}}catch(e){{}}" '
                         f'style="{btn_style}color:var(--navy-secondary);background:var(--surface-subtle);"'
                         f' onmouseover="this.style.background=\'var(--surface-muted)\'" onmouseout="this.style.background=\'var(--surface-subtle)\'"'
                         f' title="Who\'s Responsible / Accountable / Consulted / Informed — hover for the roster, click to open Team &amp; RACI">'
                         f'RACI</a>'
                         f'<a href="#raci" class="update-link" '
                         f'onclick="try{{sessionStorage.setItem(\'cpl_update_focus\',\'project:{kpi_pid_q}\')}}catch(e){{}}" '
                         f'style="{btn_style}color:var(--navy-secondary);background:var(--surface-subtle);"'
                         f' onmouseover="this.style.background=\'var(--surface-muted)\'" onmouseout="this.style.background=\'var(--surface-subtle)\'"'
                         f' title="Braindump a quick status update — CC writes it up and saves it to this card">'
                         f'Update</a>'
                         f'<a href="#raci" class="nudge-link" '
                         f'onclick="try{{sessionStorage.setItem(\'cpl_nudge_focus\',\'project:{kpi_pid_q}\')}}catch(e){{}}" '
                         f'style="{btn_style}color:var(--navy-secondary);background:var(--surface-subtle);"'
                         f' onmouseover="this.style.background=\'var(--surface-muted)\'" onmouseout="this.style.background=\'var(--surface-subtle)\'"'
                         f' title="Nudge this item\'s Responsible / Accountable people for a status update (opens your mail app — nothing is auto-sent)">'
                         f'Nudge</a>\n')

                html += '            </div>\n'  # close activity-kpi-card

            html += '            </div>\n'  # close activity-kpi-grid (per goal)

        html += '            </div>\n'  # close activity-group

    return html


def render_workplan_goals_html(
    workplan_goals, data_source_stamp=None, activities=None
):
    """
    Render the Annual Workplan Goals as a dashboard section with
    grouped tables showing year-by-year goals and stretch goals.
    Projects are grouped by their primary number (1.x, 2.x, 3.x, 4.x, 5.x).

    PR-B (Activity↔Project model, first-class Activities):
      * `activities` (new) — list of 5 Activity entries from Supabase
        (kind='activity'). Rendered as a dedicated "Activities" section
        at the top. Ladders show even when zero (curator-editable).
      * Each project row now carries a "Contributes to: Activity N" chip
        below its name, sourced from `workplan_goals[*]['activity_ids']`.
      * Group header labels source from `activities` (Supabase); the
        hardcoded fallback dict survives for the defensive missing case.

    `workplan_goals` carries the Project rows; `activities` carries the
    Activity rows. Both lists are produced by
    `build_workplan_goals_from_supabase()`.

    data_source_stamp: optional "YYYY-MM-DD" string. When provided, a subtle
    "Data as of YYYY-MM-DD" line appears under the section description so
    curators can see when the Supabase fetch (or snapshot fallback) last
    populated the data.
    """
    if not workplan_goals:
        return ""

    activities = activities or []

    # Hardcoded fallback labels (used only when Supabase Activity rows are
    # missing — defensive after PR-A pre-seeded all 5).
    activity_group_labels_fallback = {
        "1": "Activity 1: Build AI-Enhanced CPL Infrastructure",
        "2": "Activity 2: Faculty Workgroups & Credit Recommendations",
        "3": "Activity 3: Scale CPL Access, Awards, and Procedures",
        "4": "Activity 4: Sprints, Projects & Partnerships",
    }
    # Live labels from Supabase
    sb_activity_labels = {a["id"]: a["name"] for a in activities}

    def _act_label(act_num):
        return (
            sb_activity_labels.get(act_num)
            or activity_group_labels_fallback.get(act_num)
            or f"Activity {act_num}"
        )

    # Group projects by activity number
    groups = {}
    for act in workplan_goals:
        grp = act["id"].split(".")[0]
        groups.setdefault(grp, []).append(act)

    year_key_list = [
        "yr_2025_26", "yr_2026_27", "yr_2027_28", "yr_2028_29", "yr_2029_30"
    ]
    year_label_list = ["2025-26", "2026-27", "2027-28", "2028-29", "2029-30"]

    def fmt_val(v, pct=False):
        if pct and isinstance(v, (int, float)):
            return f"{int(v * 100)}%"
        if isinstance(v, (int, float)):
            if float(v) == int(v):
                return f"{int(v):,}"
            return f"{v:,.1f}"
        return str(v) if v else "—"

    def _render_ladder_rows(entry, bg, kind, name_col_content):
        """
        Render the two-row GOAL + STRETCH ladder for either an Activity
        or a Project entry. `name_col_content` is the HTML for the
        first cell (rowspan=2). `kind` flows through to `data-kind`
        so the editor can scope its PATCH filter.
        """
        is_pct = entry.get("is_percentage", False)
        pct_attr = ' data-pct="1"' if is_pct else ''
        aid = entry["id"]
        kind_attr = f' data-kind="{kind}"'

        rows = ""
        # GOAL row
        rows += f'                    <tr style="background:{bg};">\n'
        rows += (
            f'                        <td rowspan="2" style="padding:0.5rem 0.7rem;'
            f'border-bottom:1px solid #eee;vertical-align:top;font-weight:600;'
            f'color:var(--navy-primary);">{name_col_content}</td>\n'
        )
        rows += (
            f'                        <td style="text-align:center;padding:0.3rem 0.4rem;'
            f'color:var(--navy-secondary);font-weight:600;font-size:0.72rem;">GOAL</td>\n'
        )
        for v, yk, yl in zip(entry["goal"], year_key_list, year_label_list):
            rows += (
                f'                        <td data-editable="1" data-aid="{aid}"'
                f'{kind_attr} data-rt="GOAL" data-yr="{yl}" data-yr-key="{yk}" '
                f'data-val="{v}"{pct_attr} '
                f'style="text-align:right;padding:0.3rem 0.4rem;">'
                f'{fmt_val(v, is_pct)}</td>\n'
            )
        rows += (
            f'                        <td data-aid="{aid}"{kind_attr} data-rt="GOAL" '
            f'data-total="1" data-val="{entry["goal_total"]}"{pct_attr} '
            f'style="text-align:right;padding:0.3rem 0.7rem;font-weight:700;'
            f'color:var(--navy-primary);">{fmt_val(entry["goal_total"], is_pct)}</td>\n'
        )
        rows += '                    </tr>\n'

        # STRETCH row
        rows += f'                    <tr style="background:{bg};">\n'
        rows += (
            f'                        <td style="text-align:center;padding:0.3rem 0.4rem;'
            f'border-bottom:1px solid #eee;color:var(--mustard-text);font-weight:600;'
            f'font-size:0.72rem;">STRETCH</td>\n'
        )
        for v, yk, yl in zip(entry["stretch"], year_key_list, year_label_list):
            rows += (
                f'                        <td data-editable="1" data-aid="{aid}"'
                f'{kind_attr} data-rt="STRETCH" data-yr="{yl}" data-yr-key="{yk}" '
                f'data-val="{v}"{pct_attr} '
                f'style="text-align:right;padding:0.3rem 0.4rem;'
                f'border-bottom:1px solid #eee;color:var(--mustard-text);">'
                f'{fmt_val(v, is_pct)}</td>\n'
            )
        rows += (
            f'                        <td data-aid="{aid}"{kind_attr} data-rt="STRETCH" '
            f'data-total="1" data-val="{entry["stretch_total"]}"{pct_attr} '
            f'style="text-align:right;padding:0.3rem 0.7rem;'
            f'border-bottom:1px solid #eee;font-weight:700;color:var(--mustard-text);">'
            f'{fmt_val(entry["stretch_total"], is_pct)}</td>\n'
        )
        rows += '                    </tr>\n'
        return rows

    def _table_open(header_label):
        return f'''            <div style="margin-bottom:2rem;">
            <div style="background:linear-gradient(135deg,var(--navy-secondary) 0%,var(--navy-primary) 100%);border-radius:8px 8px 0 0;padding:0.6rem 1rem;">
                <span style="color:var(--gold-accent);font-weight:700;font-size:0.9rem;">{header_label}</span>
            </div>
            <div style="overflow-x:auto;">
            <table style="width:100%;border-collapse:collapse;font-size:0.8rem;background:var(--surface-opaque);box-shadow:0 2px 8px rgba(0,0,0,0.06);border-radius:0 0 8px 8px;table-layout:fixed;">
                <colgroup>
                    <col style="width:30%;">
                    <col style="width:8%;">
                    <col style="width:10.4%;">
                    <col style="width:10.4%;">
                    <col style="width:10.4%;">
                    <col style="width:10.4%;">
                    <col style="width:10.4%;">
                    <col style="width:10%;">
                </colgroup>
                <thead>
                    <tr style="background:var(--surface-subtle);">
                        <th style="text-align:left;padding:0.5rem 0.7rem;border-bottom:2px solid #ddd;">Activity</th>
                        <th style="text-align:center;padding:0.5rem 0.4rem;border-bottom:2px solid #ddd;color:var(--text-muted);">Type</th>
                        <th style="text-align:right;padding:0.5rem 0.4rem;border-bottom:2px solid #ddd;">2025-26</th>
                        <th style="text-align:right;padding:0.5rem 0.4rem;border-bottom:2px solid #ddd;">2026-27</th>
                        <th style="text-align:right;padding:0.5rem 0.4rem;border-bottom:2px solid #ddd;">2027-28</th>
                        <th style="text-align:right;padding:0.5rem 0.4rem;border-bottom:2px solid #ddd;">2028-29</th>
                        <th style="text-align:right;padding:0.5rem 0.4rem;border-bottom:2px solid #ddd;">2029-30</th>
                        <th style="text-align:right;padding:0.5rem 0.7rem;border-bottom:2px solid #ddd;font-weight:700;">Total</th>
                    </tr>
                </thead>
                <tbody>
'''

    def _table_close():
        return '''                </tbody>
            </table>
            </div>
            </div>
'''

    stamp_html = ""
    if data_source_stamp:
        stamp_html = (
            f'<p style="color:#888;font-size:0.75rem;margin:-0.75rem 0 1.25rem 0;">'
            f'Data as of {data_source_stamp}'
            f'</p>'
        )
    html = f'''        <div class="workplan-goals-section" style="margin:2.5rem 0;">
            <h2 style="color:var(--navy-primary);margin-bottom:0.5rem;">Annual Workplan Goals & Stretch Targets</h2>
            <p style="color:var(--text-muted);font-size:0.85rem;margin-bottom:1.5rem;">Five-year trajectory from the CCCCO CPL Workplan — Goal and Stretch targets per activity per year.</p>
            {stamp_html}
'''

    # ── Activities section (PR-B) — top-level aggregate ladders ───────────
    if activities:
        html += _table_open(
            "Activities — Top-Level Aggregate Targets "
            "<span style='font-weight:400;color:var(--text-faint);font-size:0.78rem;'>(curator-managed; ladders default to 0 until set)</span>"
        )
        for i, act in enumerate(activities):
            bg = "#fff" if i % 2 == 0 else "#fafbfc"
            # Activity names already start with "Activity N:" — don't double the prefix.
            # Escape: curator-editable via the PR-C add-flow.
            name_content = html_escape(act["name"])
            html += _render_ladder_rows(act, bg, "activity", name_content)
        html += _table_close()

    # Activity option list for the association editor popover. Emitted once as
    # a JSON blob on each editable chip cell's data-activities attribute so
    # workplan_goals.js is self-contained (no second source of activity names).
    # Both id + name are escaped at the attribute boundary below via
    # html_escape(..., quote=True); the names are curator-editable.
    activity_options = [
        {"id": a["id"], "name": a["name"]} for a in activities
    ]
    # Defensive fallback: if no Supabase Activity rows came through, synthesize
    # the option list from the project group numbers + the label map so the
    # editor still has something to offer.
    if not activity_options:
        seen_grp = sorted(groups.keys(), key=_natural_activity_sort_key)
        activity_options = [
            {"id": g, "name": _act_label(g)} for g in seen_grp
        ]
    activity_options_json = json.dumps(activity_options, ensure_ascii=False)

    # ── Projects section — per-Activity tables, sub-grouped + chips ───────
    for grp_num in sorted(groups.keys()):
        acts = groups[grp_num]
        # Curator-editable Activity name lands in the table card header
        grp_label = html_escape(_act_label(grp_num))

        html += _table_open(grp_label)
        for i, p in enumerate(acts):
            bg = "#fff" if i % 2 == 0 else "#fafbfc"
            # PR-B: "Contributes to: Activity N" chips. Always render
            # (locked at scoping time). Maps each association to the
            # Supabase label when available so renames flow through.
            # Association editor: a chip carrying is_primary=true gets a ★
            # marker so curators see which Activity owns the project.
            assoc_records = p.get("assoc_records", [])
            primary_set = {
                r["activity_id"] for r in assoc_records if r.get("is_primary")
            }
            chips_html = ""
            for assoc_id in p.get("activity_ids", []):
                # Use the short "Activity N" label inside the chip — the
                # full Supabase name (which can be long) is the hover.
                # `full` is curator-editable via the PR-C add-flow, so escape
                # before it lands inside the title="" attribute (otherwise
                # a stray `"` breaks out and the rest of the name parses as
                # HTML).
                is_primary = assoc_id in primary_set
                short = f"Activity {assoc_id}"
                star = "★ " if is_primary else ""
                full = sb_activity_labels.get(assoc_id) or short
                title_txt = (full + " (primary)") if is_primary else full
                chip_cls = "wpg-act-chip wpg-act-chip-primary" if is_primary else "wpg-act-chip"
                chips_html += (
                    f'<span class="{chip_cls}" title="{html_escape(title_txt, quote=True)}" '
                    f'style="display:inline-block;margin:0 0.25rem 0 0;padding:0.05rem 0.4rem;'
                    f'background:var(--surface-muted);color:var(--navy-secondary);border-radius:10px;font-size:0.7rem;'
                    f'font-weight:600;">{star}{short}</span>'
                )
            # The editable chip cell. data-assoc carries the REAL association
            # rows (so the editor opens pre-checked correctly + knows the
            # primary); data-assoc-backfilled flags a derived (no-real-row)
            # chip so the editor opens with nothing checked for the
            # zero-association case. data-activities is the option list.
            # All curator-sourced strings are JSON-then-attribute-escaped.
            assoc_json = json.dumps(assoc_records, ensure_ascii=False)
            chip_line = (
                f'<div class="wpg-assoc-cell" data-assoc-edit="1" '
                f'data-pid="{html_escape(p["id"], quote=True)}" '
                f'data-assoc="{html_escape(assoc_json, quote=True)}" '
                f'data-assoc-backfilled="{1 if p.get("assoc_backfilled") else 0}" '
                f'data-activities="{html_escape(activity_options_json, quote=True)}" '
                f'style="font-size:0.72rem;color:var(--text-muted);font-weight:400;'
                f'margin-top:0.2rem;">'
                f'<span style="color:var(--text-muted);">Contributes to:</span> '
                f'{chips_html}'
                f'<span class="wpg-assoc-edit-hint" aria-hidden="true"> ✎</span>'
                f'</div>'
            )
            # Project name is curator-editable via the PR-C add-flow; escape.
            # `chip_line` is already known-safe (curator-injected names only
            # flow into it via escaped title=""/data-* attributes + escaped
            # chip bodies above).
            name_content = (
                f'{html_escape(p["id"])} {html_escape(p["name"])}{chip_line}'
            )
            html += _render_ladder_rows(p, bg, "project", name_content)
        html += _table_close()

    html += '        </div>\n'
    return html


def _render_single_project_card(p, update_log=None, attachments=None,
                                assoc_records_by_project=None,
                                activity_options_json=None,
                                sb_activity_labels=None,
                                lifecycle_state=None):
    """Render a single project card HTML string with full notes history.

    assoc_records_by_project / activity_options_json / sb_activity_labels
    (Dashboard-card association editor): when provided, the card gets a
    "Contributes to: Activity N" chip line + the click-to-edit association
    editor anchor (shared assoc_editor.js popover). All 34 cards render —
    including 5.2-5.8, which have no workplan_goals row and were unreachable by
    the Workplan-Goals-tab editor. Degrades gracefully: if the map is empty/None
    the card renders normally (a backfilled chip off the id prefix, still
    editable) and never throws.
    """
    pid = p["id"]
    status = p.get("status", "")
    status_class = status.lower().replace(" ", "-")
    status_css_map = {
        "goal-met": "completed",
        "stretch-met": "completed",
        "on-track": "on-track",
        "in-progress": "in-progress",
        "foundational-year": "foundational",
        "not-started": "not-started",
        # Legacy fallbacks
        "completed": "completed",
        "exceeded-target": "completed",
        "ahead-of-schedule": "on-track",
        "strong-progress": "on-track",
        "active": "in-progress",
        "at-risk": "at-risk",
        "not-yet-started": "not-started",
        "proposed": "not-started",
    }
    css_class = status_css_map.get(status_class, "in-progress")
    pct = p.get("pct", 0)
    activity = p.get("activity", "")
    v2030 = p.get("v2030", "")
    goal = p.get("goal", "")
    lead = p.get("lead", "")

    # ── Inline-editor span builder (Phase 2 PR-5) ──
    # Wraps a displayed field value so projects_editor.js can click-to-edit it
    # and PATCH the Supabase `public.projects` column named by `column`. The
    # visible body keeps the existing (unescaped) render to match prior
    # behaviour; only the data-val attribute (machine-read on edit) is escaped.
    def _ed(column, raw_value, body, dtype="text", multiline=False, body_is_html=False):
        # Curator-editable values render HTML-escaped (writers are RLS-gated to
        # allowed reviewers, but mirror PR #174's escape-curator-fields hygiene).
        # An empty value shows a neutral "—" (clean for anonymous viewers; the
        # signed-in hover affordance still signals editability). Pass
        # body_is_html=True for the few call sites that supply intentional markup
        # (they pre-escape their own dynamic content).
        raw_str = "" if raw_value is None else str(raw_value)
        ml = ' data-multiline="1"' if multiline else ""
        inner = body if body_is_html else html_escape(str(body))
        if not inner:
            inner = "—"
        return (
            f'<span class="proj-editable" data-editable="1" '
            f'data-pid="{html_escape(str(pid), quote=True)}" '
            f'data-field="{column}" data-type="{dtype}"{ml} '
            f'data-val="{html_escape(raw_str, quote=True)}">{inner}</span>'
        )

    def _ml_preview(text, limit=90):
        """Truncated single-line preview for a multi-line modal field. Empty →
        '' so _ed() renders the neutral '—' placeholder."""
        t = (text or "").replace("\n", " ").strip()
        if len(t) > limit:
            t = t[:limit].rstrip() + "…"
        return t

    # ── Current notes (always visible) ──
    update_text = p.get("update", "")
    wp_text = p.get("workplan_notes", "")
    update_date = p.get("update_date", "")

    # Current update + workplan note section. The body of each is click-to-edit
    # (modal textarea) → PATCH latest_update / wp_notes. Rendered even when blank
    # so a curator can add a first note (preview shows "(none — click to add)").
    current_notes_html = ""
    current_notes_html += (
        f'            <div class="cpl-static-update" style="font-size:0.8rem;color:var(--text-body);line-height:1.4;margin-bottom:0.35rem;">'
        f'<span style="font-size:0.65rem;font-weight:600;background:var(--navy-secondary);color:var(--on-accent);'
        f'padding:0.1rem 0.35rem;border-radius:3px;margin-right:0.3rem;">Latest Update</span>'
        f'{_ed("latest_update", update_text, update_text, multiline=True)}</div>\n'
    )
    current_notes_html += (
        f'            <div style="font-size:0.8rem;color:var(--text-body);line-height:1.4;margin-bottom:0.35rem;">'
        f'<span style="font-size:0.65rem;font-weight:600;background:var(--gold-accent);color:var(--on-mustard);'
        f'padding:0.1rem 0.35rem;border-radius:3px;margin-right:0.3rem;">Workplan Note</span>'
        f'{_ed("wp_notes", wp_text, wp_text, multiline=True)}</div>\n'
    )

    # ── Full history toggle (hidden by default, shown via JS checkbox) ──
    all_notes = (update_log or {}).get(pid, [])
    history_html = ""
    if len(all_notes) > 1:
        type_badge_css = {
            "update":   "background:var(--navy-secondary);color:var(--on-accent);",
            "workplan": "background:var(--gold-accent);color:var(--on-mustard);",
        }
        type_labels = {"update": "Progress Update", "workplan": "Workplan Note"}
        history_html += (
            f'            <div class="notes-history" data-pid="{pid}" '
            f'style="display:none;margin-top:0.4rem;max-height:240px;overflow-y:auto;'
            f'border-left:3px solid var(--gold-accent);padding-left:0.6rem;">\n'
        )
        for n in all_notes:
            ntype = n.get("type", "update")
            badge_style = type_badge_css.get(ntype, type_badge_css["update"])
            badge_label = type_labels.get(ntype, "Update")
            history_html += (
                f'                <div style="margin-bottom:0.5rem;">'
                f'<span style="font-size:0.72rem;font-weight:700;color:var(--navy-primary);'
                f'background:var(--surface-muted);padding:0.1rem 0.4rem;border-radius:3px;">{n["date"]}</span>'
                f' <span style="font-size:0.65rem;font-weight:600;{badge_style}'
                f'padding:0.1rem 0.35rem;border-radius:3px;">{badge_label}</span>'
                f'<div style="font-size:0.8rem;color:var(--text-body);margin-top:0.15rem;line-height:1.4;">{n["note"]}</div>'
                f'</div>\n'
            )
        history_html += '            </div>\n'

    # Combine into notes section
    notes_html = ""
    if current_notes_html or history_html:
        toggle_html = ""
        if len(all_notes) > 1:
            toggle_html = (
                f'                <label style="display:inline-flex;align-items:center;gap:0.3rem;'
                f'font-size:0.72rem;color:var(--navy-secondary);cursor:pointer;margin-left:auto;min-height:24px;">'
                f'<input type="checkbox" class="notes-history-toggle" data-pid="{pid}" '
                f'style="accent-color:var(--accent-link);cursor:pointer;"> '
                f'Show all ({len(all_notes)})</label>\n'
            )
        update_date_ed = _ed(
            "update_date", update_date,
            f'<strong style="color:var(--navy-primary);">{html_escape(str(update_date)) if update_date else "—"}</strong>',
            dtype="date", body_is_html=True,
        )
        # Live-update hook — card_updates.js fills this from the Supabase
        # `item_updates` table (RACI tab 📝 composer, keyed `project:<id>`), showing
        # the newest posted update with a timestamp; hides the static line when shown.
        live_hook = (
            f'                <div class="cpl-live-update" '
            f'data-update-key="project:{html_escape(str(pid), quote=True)}" '
            f'style="display:none;margin-bottom:0.35rem;"></div>\n'
        )
        notes_html = (
            f'            <div style="margin-top:0.5rem;border-top:1px solid var(--border);padding-top:0.5rem;">\n'
            f'                <div style="display:flex;align-items:center;margin-bottom:0.35rem;">\n'
            f'                    <span style="font-size:0.75rem;color:#888;">Last updated: '
            f'{update_date_ed}</span>\n'
            f'{toggle_html}'
            f'                </div>\n'
            f'{live_hook}'
            f'{current_notes_html}'
            f'{history_html}'
            f'            </div>\n'
        )

    name = p.get("name", "")
    desc = p.get("desc", "")
    team = p.get("team", "")
    kpi_metric = p.get("kpi_metric", "")
    kpi_unit = p.get("kpi_unit", "")
    start = p.get("start", "")
    end = p.get("end", "")
    milestones = p.get("milestones", "")
    budget = p.get("budget", "")
    budget_source = p.get("budget_source", "")

    # Row-label style for the supplementary editable fields (matches the
    # existing Lead/Activity/Budget rows).
    _row = 'font-size:0.85rem;color:var(--text-muted);margin-bottom:0.5rem;'

    # ── "Contributes to: Activity N" chip line + association editor ──
    # Shared assoc_editor.js popover. Rendered for ALL 34 cards (incl. 5.2-5.8,
    # which have no workplan_goals row). The assoc map comes from the
    # associations table joined to the full projects list (NOT workplan_goals,
    # which covers only 27), so 5.2-5.8 are reachable here. Degrades gracefully
    # to a backfilled chip when the map is empty.
    assoc_line = ""
    if activity_options_json is not None:
        recs = (assoc_records_by_project or {}).get(str(pid), [])
        assoc_line = render_assoc_chip_line(
            str(pid), recs, activity_options_json,
            sb_activity_labels=sb_activity_labels,
            cell_style="font-size:0.72rem;color:var(--text-muted);font-weight:400;margin:0.15rem 0 0.6rem 0;",
        )

    # Tabled / Archived projects (project_lifecycle overlay) render as a HIDDEN
    # full card in the grid — data-lifecycle marks them so dashboard_filters.js +
    # the project count skip them, and project_lifecycle.js can un-hide one on a
    # live Restore. The visible representation lives in the collapsed
    # "Tabled & Archived" section (render_tabled_archived_section).
    lifecycle_attr = ""
    if lifecycle_state in ("tabled", "archived"):
        lifecycle_attr = (
            f' data-lifecycle="{lifecycle_state}" style="display:none;"'
        )
    return f'''        <div class="project-card" data-pid="{html_escape(str(pid), quote=True)}" data-activity="{html_escape(str(activity), quote=True)}" data-v2030="{html_escape(str(v2030), quote=True)}" data-goal="{html_escape(str(goal), quote=True)}" data-status="{html_escape(str(status), quote=True)}" data-lead="{html_escape(str(lead), quote=True)}"{lifecycle_attr}>
            <div class="project-name">{_ed("name", name, name)}</div>
{('            ' + assoc_line + chr(10)) if assoc_line else ''}            <div class="project-desc">{_ed("description", desc, desc, multiline=True)}</div>
            <span class="status-badge status-{css_class}">{_ed("status", status, status)}</span>
            <div class="progress-container">
                <div class="progress-label">
                    <span>Progress</span>
                    <span>{_ed("percent_complete", pct, f"{pct}%", dtype="num")}</span>
                </div>
                <div class="progress-bar-bg">
                    <div class="progress-bar-fill" style="width:{pct}%;--progress-width:{pct}%;"></div>
                </div>
            </div>
            <div style="{_row}">
                <strong>Lead:</strong> <span class="cpl-raci-lead" data-raci-key="project:{html_escape(str(pid), quote=True)}" title="Responsible (from the Team &amp; RACI matrix)">{html_escape(str(lead)) if lead else "&mdash;"}</span>
            </div>
            <div style="{_row}">
                <strong>Team:</strong> {_ed("team", team, team)}
            </div>
            <div style="{_row}">
                <strong>Activity:</strong> {activity}
            </div>
            <div style="{_row}">
                <strong>CPL Goal:</strong> {_ed("cpl_goal", goal, _ml_preview(goal), multiline=True)}
            </div>
            <div style="{_row}">
                <strong>Timeline:</strong> {_ed("start_date", start, start, dtype="date")} &ndash; {_ed("end_date", end, end, dtype="date")}
            </div>
            <div style="{_row}">
                <strong>KPI:</strong> {_ed("kpi_metric", kpi_metric, kpi_metric)} {_ed("kpi_unit", kpi_unit, kpi_unit)}
            </div>
            <div style="{_row}">
                <strong>Milestones:</strong> {_ed("milestones", milestones, _ml_preview(milestones), multiline=True)}
            </div>
            <div style="{_row}">
                <strong>Budget:</strong> {_ed("budget", budget, budget)} ({_ed("budget_source", budget_source, budget_source)})
            </div>
{notes_html}            <div style="display:flex;gap:0.4rem;flex-wrap:wrap;margin-top:0.5rem;">
                <a href="reports/projects/{pid}_Report.docx" download class="report-btn"
                    style="display:inline-flex;align-items:center;gap:0.3rem;
                    font-size:0.75rem;color:var(--navy-secondary);text-decoration:none;font-weight:600;
                    padding:0.3rem 0.6rem;border:1px solid #ddd;border-radius:4px;
                    background:var(--surface-subtle);cursor:pointer;transition:background 0.2s;"
                    onmouseover="this.style.background='var(--surface-muted)'" onmouseout="this.style.background='var(--surface-subtle)'">
                    Report</a>
                <a href="#" class="attach-btn"
                    data-folder="{html_escape(str(pid) + ' ' + str(p.get('name', '')), quote=True)}"
                    style="display:inline-flex;align-items:center;gap:0.3rem;
                    font-size:0.75rem;color:var(--navy-secondary);text-decoration:none;font-weight:600;
                    padding:0.3rem 0.6rem;border:1px solid #ddd;border-radius:4px;
                    background:var(--surface-subtle);cursor:pointer;transition:background 0.2s;"
                    onmouseover="this.style.background='var(--surface-muted)'" onmouseout="this.style.background='var(--surface-subtle)'"
                    title="Open SharePoint folder — use Upload or drag &amp; drop to add files">
                    Attach{_att_badge(attachments, project_id=pid)}</a>
                <a href="#raci" class="raci-link" data-raci-key="project:{html_escape(str(pid), quote=True)}"
                    onclick="try{{sessionStorage.setItem('cpl_raci_focus','project:{html_escape(str(pid), quote=True)}')}}catch(e){{}}"
                    style="display:inline-flex;align-items:center;gap:0.3rem;
                    font-size:0.75rem;color:var(--navy-secondary);text-decoration:none;font-weight:600;
                    padding:0.3rem 0.6rem;border:1px solid #ddd;border-radius:4px;
                    background:var(--surface-subtle);cursor:pointer;transition:background 0.2s;"
                    onmouseover="this.style.background='var(--surface-muted)'" onmouseout="this.style.background='var(--surface-subtle)'"
                    title="Who's Responsible / Accountable / Consulted / Informed — hover for the roster, click to open Team &amp; RACI">
                    RACI</a>
                <a href="#raci" class="update-link"
                    onclick="try{{sessionStorage.setItem('cpl_update_focus','project:{html_escape(str(pid), quote=True)}')}}catch(e){{}}"
                    style="display:inline-flex;align-items:center;gap:0.3rem;
                    font-size:0.75rem;color:var(--navy-secondary);text-decoration:none;font-weight:600;
                    padding:0.3rem 0.6rem;border:1px solid #ddd;border-radius:4px;
                    background:var(--surface-subtle);cursor:pointer;transition:background 0.2s;"
                    onmouseover="this.style.background='var(--surface-muted)'" onmouseout="this.style.background='var(--surface-subtle)'"
                    title="Braindump a quick status update — CC writes it up and saves it to this card">
                    Update</a>
                <a href="#raci" class="nudge-link"
                    onclick="try{{sessionStorage.setItem('cpl_nudge_focus','project:{html_escape(str(pid), quote=True)}')}}catch(e){{}}"
                    style="display:inline-flex;align-items:center;gap:0.3rem;
                    font-size:0.75rem;color:var(--navy-secondary);text-decoration:none;font-weight:600;
                    padding:0.3rem 0.6rem;border:1px solid #ddd;border-radius:4px;
                    background:var(--surface-subtle);cursor:pointer;transition:background 0.2s;"
                    onmouseover="this.style.background='var(--surface-muted)'" onmouseout="this.style.background='var(--surface-subtle)'"
                    title="Nudge this item's Responsible / Accountable people for a status update (opens your mail app — nothing is auto-sent)">
                    Nudge</a>
            </div>
        </div>
'''


def render_projects_grid_html(projects, update_log=None, attachments=None,
                              data_source_stamp=None,
                              assoc_records_by_project=None,
                              activities=None, lifecycle=None):
    """
    Generate static HTML for the projects grid with cards,
    grouped under Goal headers (Goal 1, Goal 2, Goal 3).
    Excludes subpopulation rows (D.x IDs).
    Each card has data attributes for JS filtering.
    Multi-goal projects appear under their primary (first) goal.

    data_source_stamp (Phase 2 PR-4): when provided, renders a subtle "Project
    data as of YYYY-MM-DD" line above the grid so a snapshot-fallback day shows
    its staleness without being loud.

    assoc_records_by_project / activities (Dashboard-card association editor):
    the per-project association records (from build_assoc_records_by_project)
    + the Supabase Activity rows. When provided, each card gets the
    "Contributes to:" chip line + the shared assoc_editor.js editor anchor.
    Sourced from the associations table joined to ALL 34 projects, so projects
    with no workplan_goals row (5.2-5.8) are covered. Absent → cards render
    without the editor (graceful degradation on a Supabase outage).
    """
    # Build the shared activity-option list (one JSON blob reused by every card)
    # + the id→name label map for chip hovers. Falls back to synthesizing the
    # options from the activity_ids that actually appear on the associations so
    # the editor still offers choices even if the Activity rows didn't load.
    activities = activities or []
    activity_options = [{"id": a["id"], "name": a["name"]} for a in activities]
    sb_activity_labels = {a["id"]: a["name"] for a in activities}
    if not activity_options and assoc_records_by_project:
        seen = {}
        for recs in assoc_records_by_project.values():
            for r in recs:
                seen.setdefault(r["activity_id"], f"Activity {r['activity_id']}")
        activity_options = [
            {"id": k, "name": seen[k]}
            for k in sorted(seen.keys(), key=_natural_activity_sort_key)
        ]
    # activity_options_json stays None when there's nothing to offer → the card
    # renderer skips the editor entirely (no anchor, no chip line).
    activity_options_json = (
        json.dumps(activity_options, ensure_ascii=False)
        if (activity_options or assoc_records_by_project is not None)
        else None
    )
    # Group projects by primary goal
    goal_groups = {}
    for p in projects:
        if p["id"].startswith("D."):
            continue
        goal_raw = p.get("goal", "")
        primary_goal = ""
        if goal_raw:
            gm = re.match(r'(Goal\s*\d+)', goal_raw)
            if gm:
                primary_goal = gm.group(1)
        if not primary_goal:
            primary_goal = "Other"
        goal_groups.setdefault(primary_goal, []).append(p)

    # Sort: Goal 1, Goal 2, Goal 3, then Other
    sorted_goals = sorted(goal_groups.keys(),
                          key=lambda g: (0, int(re.search(r'\d+', g).group())) if re.search(r'\d+', g) else (1, 0))

    html = ""
    if data_source_stamp:
        html += (
            f'<p style="color:#888;font-size:0.75rem;margin:0 0 1rem 0;">'
            f'Project data as of {data_source_stamp}</p>'
        )
    for goal_key in sorted_goals:
        goal_projects = goal_groups[goal_key]
        # Header counts reflect ACTIVE projects only (tabled/archived render as
        # hidden cards in the grid + appear in the collapsed section instead).
        n_active = len([
            gp for gp in goal_projects
            if (lifecycle or {}).get(gp["id"], {}).get("state") not in ("tabled", "archived")
        ])
        goal_info = CPL_GOALS.get(goal_key, {})
        goal_title = goal_info.get("title", "")
        goal_target = goal_info.get("target", "")
        goal_bullets = goal_info.get("bullets", [])
        goal_stretch = goal_info.get("stretch", "")

        # Goal header bar with full workplan content
        if goal_key != "Other" and goal_title:
            bullets_html = ""
            if goal_bullets:
                bullets_html = '<ul style="margin:0.3rem 0 0 1.2rem;padding:0;list-style:disc;">'
                for b in goal_bullets:
                    bullets_html += f'<li style="color:rgba(255,255,255,0.8);font-size:0.75rem;margin-bottom:0.15rem;line-height:1.3;">{b}</li>'
                bullets_html += '</ul>'
            stretch_html = ""
            if goal_stretch:
                stretch_html = f'<div style="color:var(--mustard-text);font-size:0.7rem;margin-top:0.25rem;font-style:italic;">{goal_stretch}</div>'

            html += (f'        <div class="goal-header" data-goal-key="{goal_key}" style="margin:1.5rem 0 0.75rem 0;padding:0.75rem 1rem;'
                     f'background:linear-gradient(135deg,var(--navy-secondary) 0%,var(--navy-primary) 100%);border-radius:8px;">\n'
                     f'            <div style="display:flex;align-items:center;gap:0.8rem;margin-bottom:0.3rem;">\n'
                     f'                <span style="color:var(--gold-accent);font-weight:700;font-size:1rem;white-space:nowrap;">{goal_key}</span>\n'
                     f'                <span style="color:#fff;font-size:0.95rem;font-weight:600;">{goal_title}</span>\n'
                     f'                <span style="color:rgba(255,255,255,0.5);font-size:0.8rem;margin-left:auto;white-space:nowrap;">'
                     f'{n_active} projects</span>\n'
                     f'            </div>\n'
                     f'            <div style="color:rgba(255,255,255,0.75);font-size:0.78rem;line-height:1.3;">{goal_target}</div>\n'
                     f'            {bullets_html}\n'
                     f'            {stretch_html}\n'
                     f'        </div>\n')
        else:
            html += (f'        <div class="goal-header" data-goal-key="Other" style="margin:1.5rem 0 0.75rem 0;padding:0.6rem 1rem;'
                     f'background:#888;border-radius:8px;color:#fff;font-weight:700;">\n'
                     f'            Other Projects ({n_active})\n'
                     f'        </div>\n')

        # Project cards grid for this goal
        html += '        <div class="projects-grid goal-project-group">\n'
        for p in goal_projects:
            html += _render_single_project_card(
                p, update_log, attachments=attachments,
                assoc_records_by_project=assoc_records_by_project,
                activity_options_json=activity_options_json,
                sb_activity_labels=sb_activity_labels,
                lifecycle_state=(lifecycle or {}).get(p["id"], {}).get("state"),
            )
        html += '        </div>\n'

    return html


def render_tabled_archived_section(inactive_projects, lifecycle):
    """Collapsed "Tabled & Archived" section listing every soft-deleted project
    with its state, reason, and date — the auditable, reversible record of a
    removed project (Sam, Session 84). `inactive_projects` are the project dicts
    whose id is in `lifecycle`; each renders a compact card with a (JS-wired,
    reviewer/team-phrase-gated) ♻ Restore control. Returns "" when none.

    project_lifecycle.js injects the richer CSS + shows the Restore button when
    signed in; the inline styles here keep it presentable with JS disabled."""
    if not inactive_projects:
        return ""

    def _badge(state):
        if state == "archived":
            return ('<span class="tabled-badge" data-state="archived" '
                    'style="background:#6b7280;color:#fff;font-size:0.6rem;font-weight:700;'
                    'padding:0.1rem 0.4rem;border-radius:3px;text-transform:uppercase;'
                    'letter-spacing:0.03em;">Archived</span>')
        return ('<span class="tabled-badge" data-state="tabled" '
                'style="background:var(--gold-accent,#E3B341);color:#3a2e00;font-size:0.6rem;'
                'font-weight:700;padding:0.1rem 0.4rem;border-radius:3px;text-transform:uppercase;'
                'letter-spacing:0.03em;">Tabled</span>')

    # Newest removals first.
    rows = sorted(
        inactive_projects,
        key=lambda p: lifecycle.get(p["id"], {}).get("updated_at", ""),
        reverse=True,
    )
    cards = ""
    for p in rows:
        meta = lifecycle.get(p["id"], {})
        state = meta.get("state", "tabled")
        reason = (meta.get("reason") or "").strip()
        when = (meta.get("updated_at") or "")[:10]
        # The date only. updated_by is the reviewer's sign-in email, and this page is
        # public: 2026-10-14's run baked a staff address here and tests/pii_guard.test.js
        # failed every PR. Who tabled it stays in project_lifecycle and its ledger.
        meta_line = ("Since " + when) if when else ""
        reason_html = (
            f'<div class="tabled-reason" style="font-size:0.78rem;color:var(--text-body);'
            f'margin:0.3rem 0;line-height:1.4;">{html_escape(reason)}</div>'
            if reason else ''
        )
        cards += (
            f'            <div class="tabled-card" data-pid="{html_escape(str(p["id"]), quote=True)}" '
            f'data-lifecycle="{html_escape(state, quote=True)}" '
            f'style="border:1px solid var(--border);border-radius:8px;padding:0.7rem 0.9rem;background:var(--surface-subtle);">\n'
            f'                <div class="tabled-card-head" style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">\n'
            f'                    {_badge(state)}\n'
            f'                    <span class="tabled-name" style="font-weight:600;color:var(--navy-primary,#16324f);">'
            f'{html_escape(str(p.get("name", "")))}'
            f' <span style="color:#999;font-weight:400;font-size:0.75rem;">{html_escape(str(p["id"]))}</span></span>\n'
            f'                </div>\n'
            f'{reason_html}'
            f'                <div class="tabled-meta" style="font-size:0.68rem;color:#888;font-style:italic;">{meta_line}</div>\n'
            f'                <button type="button" class="tabled-restore" data-pid="{html_escape(str(p["id"]), quote=True)}" '
            f'style="display:none;margin-top:0.5rem;font-size:0.72rem;background:transparent;border:1px solid #ccc;'
            f'border-radius:4px;padding:0.25rem 0.6rem;cursor:pointer;color:var(--text-strong,#1a1a1a);">Restore to active</button>\n'
            f'            </div>\n'
        )

    return (
        '\n        <details class="tabled-archived-wrap" '
        'style="margin-top:1.5rem;border:1px solid var(--border);border-radius:10px;padding:0.5rem 1rem;background:var(--surface-opaque);">\n'
        '            <summary class="tabled-archived-summary" '
        'style="cursor:pointer;font-weight:700;color:var(--navy-primary,#16324f);font-size:0.95rem;list-style:none;">'
        f'Tabled &amp; Archived <span class="tabled-archived-count" style="color:#888;font-weight:400;font-size:0.85rem;">({len(rows)})</span></summary>\n'
        '            <div class="tabled-archived-note" '
        'style="font-size:0.76rem;color:var(--text-muted);margin:0.5rem 0 0.8rem 0;line-height:1.4;">'
        'Paused or closed projects — kept for the record but excluded from active priorities, '
        'reports, and the RACI matrix. Sign in (or unlock with the team phrase) to Restore one.</div>\n'
        '            <div class="tabled-archived-grid" '
        'style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:0.7rem;">\n'
        + cards +
        '            </div>\n'
        '        </details>\n'
    )


def render_awg_projects_section_html(work_projects):
    """The "Projects" section at the bottom of the Annual Workplan Goals tab
    (Session 95, Sam 2026-07-02: "have those Projects populate on a Project
    section of the Annual Workplan Goals tab"). Lists the real WORK-ITEM
    projects — everything that is NOT an official 1.x–4.x sub-activity (those
    live in the ladder table above) — i.e. the 4.1.x sprint children + the
    5.x initiatives. `work_projects` arrives pre-filtered (no D.* rows, no
    tabled/archived, no activity-layer ids).

    Compact single table (fits desktop widths — Activity shown as a short
    "Activity N" chip with the full text in title). The Lead cell carries the
    card_raci.js live hook (.cpl-raci-lead[data-raci-key]) so it resolves to
    the RACI Responsible at runtime, with the creation-era lead as fallback.
    The header still carries #awgProjectsAddSlot, but nothing mounts there now:
    project_add.js was retired in S375 (it had lost both mount points), and the
    one add flow is the Annual Goals dialog (workplan_goals.js,
    window.CPL_WORKPLAN_ADD). Returns "" when there are no work projects.
    """
    if not work_projects:
        return ""

    def _idkey(p):
        key = []
        for seg in str(p.get("id", "")).split("."):
            m = re.match(r'(\d+)(.*)', seg)
            key.append((int(m.group(1)), m.group(2)) if m else (0, seg))
        return key

    th = ('style="text-align:left;padding:0.5rem 0.6rem;font-size:0.68rem;'
          'text-transform:uppercase;letter-spacing:0.04em;color:#888;'
          'border-bottom:2px solid var(--border-strong);white-space:nowrap;"')
    td = 'padding:0.5rem 0.6rem;border-bottom:1px solid var(--border);vertical-align:middle;'
    body = ""
    for p in sorted(work_projects, key=_idkey):
        pid = html_escape(str(p.get("id", "")), quote=True)
        act_full = str(p.get("activity", "") or "")
        act_num = _activity_num_from_workplan(act_full)
        act_disp = f"Activity {act_num}" if act_num else (act_full or "—")
        status = str(p.get("status", "") or "")
        status_class = html_escape(status.lower().replace(" ", "-"), quote=True)
        pct = p.get("pct", 0) or 0
        timeline = " – ".join(x for x in (p.get("start", ""), p.get("end", "")) if x)
        lead = html_escape(str(p.get("lead", "") or ""))
        body += (
            f'                <tr data-awgp-pid="{pid}">\n'
            f'                    <td style="{td}white-space:nowrap;color:#888;font-weight:600;">{pid}</td>\n'
            f'                    <td style="{td}font-weight:600;color:var(--navy-primary);">{html_escape(str(p.get("name", "")))}</td>\n'
            f'                    <td style="{td}white-space:nowrap;font-size:0.78rem;color:var(--text-muted);" title="{html_escape(act_full, quote=True)}">{html_escape(act_disp)}</td>\n'
            f'                    <td style="{td}white-space:nowrap;font-size:0.78rem;color:var(--text-muted);">{html_escape(str(p.get("goal", "") or "")) or "&mdash;"}</td>\n'
            f'                    <td style="{td}font-size:0.78rem;"><span class="cpl-raci-lead" data-raci-key="project:{pid}" title="Responsible (from the Team &amp; RACI matrix)">{lead or "&mdash;"}</span></td>\n'
            f'                    <td style="{td}white-space:nowrap;">'
            f'<span class="status-badge status-{status_class}" style="font-size:0.62rem;padding:0.1rem 0.4rem;">{html_escape(status) or "&mdash;"}</span></td>\n'
            f'                    <td style="{td}min-width:110px;"><div style="display:flex;align-items:center;gap:0.4rem;">'
            f'<div style="flex:1;height:6px;background:var(--surface-muted);border-radius:3px;overflow:hidden;">'
            f'<div style="height:100%;width:{pct}%;background:var(--green-progress);border-radius:3px;"></div></div>'
            f'<span style="font-size:0.72rem;color:var(--text-muted);white-space:nowrap;">{pct}%</span></div></td>\n'
            f'                    <td style="{td}white-space:nowrap;font-size:0.75rem;color:var(--text-muted);">{html_escape(timeline) or "&mdash;"}</td>\n'
            f'                </tr>\n'
        )

    return (
        '<div class="workplan-goals-section" id="awgProjectsSection" style="margin-top:2rem;">\n'
        '            <h2 style="margin-bottom:0.25rem;">Projects '
        f'<span style="font-size:0.9rem;color:var(--text-muted);">({len(work_projects)})</span>'
        '<span id="awgProjectsAddSlot"></span></h2>\n'
        '            <p style="color:var(--text-muted);font-size:0.78rem;margin:0 0 1rem 0;">'
        'Work-item projects (sprints, demonstrations, initiatives) that contribute to the '
        'sub-activities above. Table/Archive lives on the Activities tab; '
        'tabled and archived projects are excluded here.</p>\n'
        '            <div style="overflow-x:auto;">\n'
        '            <table style="width:100%;border-collapse:collapse;background:var(--white,#fff);'
        'border-radius:8px;box-shadow:0 2px 6px rgba(0,0,0,0.08);">\n'
        '                <thead><tr>'
        f'<th {th}>ID</th><th {th}>Project</th><th {th}>Activity</th><th {th}>CPL Goal</th>'
        f'<th {th}>Lead</th><th {th}>Status</th><th {th}>Progress</th><th {th}>Timeline</th>'
        '</tr></thead>\n'
        '                <tbody>\n' + body + '                </tbody>\n'
        '            </table>\n'
        '            </div>\n'
        '        </div>\n'
    )


# The "Path to 2030" chart's three tracks, keyed by workplan_goals activity_id
# (ruled 2026-12-10, memory r-dash-path-to-2030-goal-rows-by-activity-sam-2026-12-10).
# Never match a name substring: "apprentice" also hits 4.2.1 AI Apprenticeship
# CPL Tools (ladder 2, 4), which dropped the Apprentice track from 970 to 6, and
# 3.1.2 "Veterans & Service Members" never contains "military", so that track
# drew the hardcoded defaults.
PATH_TO_2030_ROWS = {
    "military": "3.1.2",    # Veterans & Service Members
    "workforce": "3.1.1",   # Working Adults
    "apprentice": "3.1.3",  # Apprentices and Journey Workers
}


def pick_path_to_2030_rows(workplan_goals):
    """Return the (military, workforce, apprentice) workplan_goals entries, each
    picked by its `id` (the activity_id) in PATH_TO_2030_ROWS. A missing or
    ladderless (all-zero) row comes back as {} so the chart draws its default."""
    def _num(v):
        try:
            return float(v or 0)
        except (TypeError, ValueError):
            return 0.0
    wanted = set(PATH_TO_2030_ROWS.values())
    by_id = {}
    for wg in (workplan_goals or []):
        aid = str(wg.get("id", "")).strip()
        if aid in wanted and any(_num(v) for v in (wg.get("goal") or [])):
            by_id[aid] = wg
    return tuple(by_id.get(PATH_TO_2030_ROWS[k], {})
                 for k in ("military", "workforce", "apprentice"))


def path_to_2030_last(ladder):
    """The 2030 value of a cumulative ladder: its last non-zero rung."""
    for v in reversed(list(ladder or [])):
        try:
            if float(v or 0):
                return float(v)
        except (TypeError, ValueError):
            continue
    return 0.0


def render_workplan_charts_html(current_students, sub_pops=None, workplan_goals=None, config_overrides=None):
    """
    Render two side-by-side canvas-based trend charts:
      Left:  Goal trajectory (250K target)
      Right: Stretch trajectory (500K target)
    Lines are solid for actual data (up to current year) and dashed for projections.
    Charts are rendered to <canvas> so users can right-click → Copy Image.
    """
    import json as _json

    def parse_int(v, fallback=0):
        try:
            return int(str(v).replace(",", ""))
        except (ValueError, TypeError):
            return fallback

    sub_pops = sub_pops or {}
    mil_now = parse_int(sub_pops.get("military", 21866))
    wf_now = parse_int(sub_pops.get("workforce", 21526))
    app_now = parse_int(sub_pops.get("apprentice", 681))
    total_now = parse_int(current_students, mil_now + wf_now + app_now)

    # 2024 baselines — read from Col AG config overrides, fallback to original values
    cfg = config_overrides or {}
    BASE_MIL = int(cfg.get("BASE_MIL", 8248))
    BASE_WF  = int(cfg.get("BASE_WF", 9181))
    BASE_APP = int(cfg.get("BASE_APP", 196))

    # ── Pick the three population rows by activity_id (ruled 2026-12-10) ──
    mil_wg, wf_wg, app_wg = pick_path_to_2030_rows(workplan_goals)

    def get_wg(wg_dict, def_goal, def_stretch, def_gt, def_st):
        # The ladders are cumulative, so a track's target is its 2030 value (the
        # last rung), never the ladder's sum (ruled 2026-12-10).
        if not wg_dict:
            return def_goal, def_stretch, def_gt, def_st
        goal = list(wg_dict.get("goal") or def_goal)
        stretch = list(wg_dict.get("stretch") or def_stretch)
        return goal, stretch, int(path_to_2030_last(goal)), int(path_to_2030_last(stretch))

    mil_goal, mil_str, mil_gt, mil_st = get_wg(mil_wg, [30000]*5, [30000]*5, 70000, 100000)
    wf_goal, wf_str, wf_gt, wf_st = get_wg(wf_wg, [5000]*5, [10000]*5, 160000, 360000)
    app_goal, app_str, app_gt, app_st = get_wg(app_wg, [500]*5, [1000]*5, 20000, 40000)

    def build_trajectory(baseline, annual_vals, endpoint):
        pts = [(2024, baseline)]
        if not annual_vals:
            return pts
        is_cumulative = all(annual_vals[i] >= annual_vals[i-1] for i in range(1, len(annual_vals)) if annual_vals[i] > 0)
        if is_cumulative and annual_vals[-1] > annual_vals[0]:
            pts.append((2025, int((baseline + annual_vals[0]) / 2)))
            for i, val in enumerate(annual_vals):
                pts.append((2026 + i, int(val)))
        else:
            annual_sum = sum(annual_vals) if annual_vals else 1
            if not annual_sum:
                return pts
            delta = endpoint - baseline
            pts.append((2025, int(baseline + delta * (annual_vals[0] * 0.5) / annual_sum)))
            cumul_prop = 0
            for i, val in enumerate(annual_vals):
                cumul_prop += val / annual_sum
                pts.append((2026 + i, int(baseline + delta * cumul_prop)))
        return pts

    # Build GOAL trajectories
    mil_goal_traj = build_trajectory(BASE_MIL, mil_goal, mil_gt)
    wf_goal_traj = build_trajectory(BASE_WF, wf_goal, wf_gt)
    app_goal_traj = build_trajectory(BASE_APP, app_goal, app_gt)

    # Build STRETCH trajectories
    mil_str_traj = build_trajectory(BASE_MIL, mil_str, mil_st)
    wf_str_traj = build_trajectory(BASE_WF, wf_str, wf_st)
    app_str_traj = build_trajectory(BASE_APP, app_str, app_st)

    # Actuals up to current year — read 2025 values from config overrides if available
    act_2025_mil   = int(cfg.get("ACTUAL_2025_MIL", 18500))
    act_2025_wf    = int(cfg.get("ACTUAL_2025_WF", 19200))
    act_2025_app   = int(cfg.get("ACTUAL_2025_APP", 300))
    act_2025_total = int(cfg.get("ACTUAL_2025_TOTAL", act_2025_mil + act_2025_wf + act_2025_app))
    mil_actual = [[2024, BASE_MIL], [2025, act_2025_mil], [2026, mil_now]]
    wf_actual = [[2024, BASE_WF], [2025, act_2025_wf], [2026, wf_now]]
    app_actual = [[2024, BASE_APP], [2025, act_2025_app], [2026, app_now]]
    total_actual = [[2024, BASE_MIL + BASE_WF + BASE_APP], [2025, act_2025_total], [2026, total_now]]

    def val_at(series, yr):
        for y, v in series:
            if y == yr:
                return v
        return 0

    def merge_series(actual, proj):
        merged = [list(a) for a in actual]
        last_yr = actual[-1][0]
        for yr, val in proj:
            if yr > last_yr:
                merged.append([yr, val])
        return merged

    all_years = list(range(2024, 2031))

    # Total goal / stretch trajectories
    total_goal_traj = [[yr, val_at(mil_goal_traj, yr) + val_at(wf_goal_traj, yr) + val_at(app_goal_traj, yr)] for yr in all_years]
    total_str_traj = [[yr, val_at(mil_str_traj, yr) + val_at(wf_str_traj, yr) + val_at(app_str_traj, yr)] for yr in all_years]

    # Full series for each (actual + projected)
    mil_goal_full = merge_series(mil_actual, mil_goal_traj)
    wf_goal_full = merge_series(wf_actual, wf_goal_traj)
    app_goal_full = merge_series(app_actual, app_goal_traj)
    total_goal_full = merge_series(total_actual, total_goal_traj)

    mil_str_full = merge_series(mil_actual, mil_str_traj)
    wf_str_full = merge_series(wf_actual, wf_str_traj)
    app_str_full = merge_series(app_actual, app_str_traj)
    total_str_full = merge_series(total_actual, total_str_traj)

    # Compute totals for targets
    goal_total = mil_gt + wf_gt + app_gt
    stretch_total = mil_st + wf_st + app_st

    # Serialize data for JS
    chart_data = {
        "goal": {
            "total": total_goal_full, "military": mil_goal_full,
            "workforce": wf_goal_full, "apprentice": app_goal_full,
            "target": goal_total,
            "mil_target": mil_gt, "wf_target": wf_gt, "app_target": app_gt,
        },
        "stretch": {
            "total": total_str_full, "military": mil_str_full,
            "workforce": wf_str_full, "apprentice": app_str_full,
            "target": stretch_total,
            "mil_target": mil_st, "wf_target": wf_st, "app_target": app_st,
        },
        "currentYear": 2026,
    }

    data_json = _json.dumps(chart_data)

    html = f'''        <div style="margin:2rem 0;padding:1.5rem;background:var(--surface-opaque);border-radius:10px;box-shadow:0 2px 8px rgba(0,0,0,0.06);">
            <h2 style="color:var(--navy-primary);margin:0 0 0.25rem 0;font-size:1.1rem;">CPL Workplan Progress — Path to 2030</h2>
            <p style="color:var(--text-muted);font-size:0.8rem;margin:0 0 1rem 0;">Solid lines = actuals &middot; Dashed lines = projected &middot; Right-click any chart to copy image</p>
            <div style="display:flex;gap:1.5rem;flex-wrap:wrap;">
                <div style="flex:1;min-width:min(340px, 100%);">
                    <h3 style="color:var(--navy-primary);font-size:0.9rem;margin:0 0 0.5rem 0;text-align:center;">Goal Trajectory (250K Target)</h3>
                    <canvas id="goalChart" width="640" height="400" style="width:100%;height:auto;border-radius:6px;background:var(--bg-off-white);"></canvas>
                </div>
                <div style="flex:1;min-width:min(340px, 100%);">
                    <h3 style="color:var(--navy-primary);font-size:0.9rem;margin:0 0 0.5rem 0;text-align:center;">Stretch Trajectory (500K Target)</h3>
                    <canvas id="stretchChart" width="640" height="400" style="width:100%;height:auto;border-radius:6px;background:var(--bg-off-white);"></canvas>
                </div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:0.8rem 1.5rem;margin-top:0.8rem;font-size:0.8rem;color:var(--text-muted);align-items:center;">
                <span><span style="display:inline-block;width:20px;height:3px;background:var(--navy-primary);vertical-align:middle;margin-right:4px;"></span> Total</span>
                <span><span style="display:inline-block;width:20px;height:3px;background:var(--mustard-text);vertical-align:middle;margin-right:4px;"></span> Military</span>
                <span><span style="display:inline-block;width:20px;height:3px;background:var(--cobalt);vertical-align:middle;margin-right:4px;"></span> Workforce/Other</span>
                <span><span style="display:inline-block;width:20px;height:3px;background:var(--green-progress);vertical-align:middle;margin-right:4px;"></span> Apprentice</span>
                <span style="color:var(--text-muted);">&mdash; Solid = actual &nbsp; - - - Dashed = projected</span>
            </div>
        </div>
        <script>
        (function() {{
            var D = {data_json};
            window.CPL_PATH_D = D;  // path_chart.js draws the one combined chart from these series
            var COLORS = {{total:'#1C1C1A',military:'#8B6800',workforce:'#0047AB',apprentice:'#2C601A'}};
            var SERIES = ['total','military','workforce','apprentice'];
            var LABELS = {{total:'Total',military:'Military',workforce:'Workforce',apprentice:'Apprentice'}};

            function drawChart(canvasId, data, targetVal) {{
                var canvas = document.getElementById(canvasId);
                if (!canvas) return;
                var dpr = window.devicePixelRatio || 1;
                var W = 640, H = 400;
                canvas.width = W * dpr;
                canvas.height = H * dpr;
                canvas.style.width = '100%';
                canvas.style.height = 'auto';
                var ctx = canvas.getContext('2d');
                ctx.scale(dpr, dpr);

                var PAD_L = 55, PAD_R = 20, PAD_T = 20, PAD_B = 35;
                var CW = W - PAD_L - PAD_R;
                var CH = H - PAD_T - PAD_B;
                var START_YR = 2024, END_YR = 2030, SPAN = 6;
                var maxVal = Math.max(targetVal * 1.15, 300000);

                // Round maxVal up to a nice number
                var step = maxVal > 300000 ? 100000 : 50000;
                maxVal = Math.ceil(maxVal / step) * step;

                function xPos(yr) {{ return PAD_L + (yr - START_YR) / SPAN * CW; }}
                function yPos(val) {{ return PAD_T + CH - (val / maxVal * CH); }}
                function fmtK(v) {{
                    if (v >= 1000) {{
                        var k = v / 1000;
                        return (k === Math.floor(k)) ? k + 'K' : k.toFixed(1) + 'K';
                    }}
                    return '' + v;
                }}

                // Background
                ctx.fillStyle = '#F4F2ED';
                ctx.fillRect(0, 0, W, H);

                // Grid lines
                // Literal, NOT a token: canvas ignores an invalid color rather than
                // throwing, and var() is invalid here. This chart paints its own
                // light ground (#F4F2ED above), so it is light either way.
                ctx.strokeStyle = '#e8e8e8';
                ctx.lineWidth = 0.7;
                ctx.font = '10px Calibri, sans-serif';
                ctx.fillStyle = '#999';
                ctx.textAlign = 'right';
                for (var tick = 0; tick <= maxVal; tick += step) {{
                    var yy = yPos(tick);
                    ctx.beginPath();
                    ctx.moveTo(PAD_L, yy);
                    ctx.lineTo(PAD_L + CW, yy);
                    ctx.stroke();
                    ctx.fillText(fmtK(tick), PAD_L - 6, yy + 3);
                }}

                // Year labels
                ctx.textAlign = 'center';
                ctx.fillStyle = '#888';
                for (var yr = 2024; yr <= 2030; yr++) {{
                    ctx.fillText('' + yr, xPos(yr), H - 10);
                }}

                // Target ceiling line
                ctx.strokeStyle = '#1C1C1A';
                ctx.lineWidth = 1.5;
                ctx.setLineDash([8, 4]);
                ctx.globalAlpha = 0.3;
                ctx.beginPath();
                ctx.moveTo(PAD_L, yPos(targetVal));
                ctx.lineTo(PAD_L + CW, yPos(targetVal));
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.globalAlpha = 1;
                ctx.fillStyle = '#1C1C1A';
                ctx.textAlign = 'right';
                ctx.font = 'bold 10px Calibri, sans-serif';
                ctx.fillText(fmtK(targetVal) + ' Target', PAD_L + CW - 4, yPos(targetVal) - 5);

                // "Now" vertical marker
                ctx.strokeStyle = '#1C1C1A';
                ctx.lineWidth = 1;
                ctx.setLineDash([3, 3]);
                ctx.globalAlpha = 0.15;
                ctx.beginPath();
                ctx.moveTo(xPos(D.currentYear), PAD_T);
                ctx.lineTo(xPos(D.currentYear), PAD_T + CH);
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.globalAlpha = 1;
                ctx.font = '9px Calibri, sans-serif';
                ctx.fillStyle = 'rgba(28,28,26,0.5)';
                ctx.textAlign = 'center';
                ctx.fillText('Now', xPos(D.currentYear), PAD_T - 4);

                // Draw each series
                for (var si = 0; si < SERIES.length; si++) {{
                    var key = SERIES[si];
                    var pts = data[key];
                    var color = COLORS[key];
                    var lw = key === 'total' ? 3 : 2.2;

                    if (!pts || pts.length < 2) continue;

                    // Split into actual (up to currentYear) and projected (after)
                    var actualPts = [];
                    var projPts = [];
                    for (var i = 0; i < pts.length; i++) {{
                        if (pts[i][0] <= D.currentYear) {{
                            actualPts.push(pts[i]);
                        }}
                        if (pts[i][0] >= D.currentYear) {{
                            projPts.push(pts[i]);
                        }}
                    }}

                    // Draw actual (solid)
                    if (actualPts.length >= 2) {{
                        ctx.strokeStyle = color;
                        ctx.lineWidth = lw;
                        ctx.setLineDash([]);
                        ctx.beginPath();
                        ctx.moveTo(xPos(actualPts[0][0]), yPos(actualPts[0][1]));
                        for (var i = 1; i < actualPts.length; i++) {{
                            ctx.lineTo(xPos(actualPts[i][0]), yPos(actualPts[i][1]));
                        }}
                        ctx.stroke();
                    }}

                    // Draw projected (dashed)
                    if (projPts.length >= 2) {{
                        ctx.strokeStyle = color;
                        ctx.lineWidth = lw;
                        ctx.setLineDash([8, 5]);
                        ctx.beginPath();
                        ctx.moveTo(xPos(projPts[0][0]), yPos(projPts[0][1]));
                        for (var i = 1; i < projPts.length; i++) {{
                            ctx.lineTo(xPos(projPts[i][0]), yPos(projPts[i][1]));
                        }}
                        ctx.stroke();
                        ctx.setLineDash([]);
                    }}

                    // Data dots
                    var dotR = key === 'total' ? 4 : 3;
                    for (var i = 0; i < pts.length; i++) {{
                        ctx.fillStyle = color;
                        ctx.beginPath();
                        ctx.arc(xPos(pts[i][0]), yPos(pts[i][1]), dotR, 0, Math.PI * 2);
                        ctx.fill();
                    }}

                    // Value labels from currentYear onward
                    ctx.font = 'bold 9px Calibri, sans-serif';
                    ctx.fillStyle = color;
                    ctx.textAlign = 'center';
                    for (var i = 0; i < pts.length; i++) {{
                        if (pts[i][0] >= D.currentYear) {{
                            var dy = (key === 'total' || key === 'military') ? -10 : 14;
                            ctx.fillText(fmtK(pts[i][1]), xPos(pts[i][0]), yPos(pts[i][1]) + dy);
                        }}
                    }}

                    // Endpoint label at 2030
                    var lastPt = pts[pts.length - 1];
                    if (lastPt[0] === 2030) {{
                        ctx.font = 'bold 9.5px Calibri, sans-serif';
                        ctx.fillStyle = color;
                        ctx.textAlign = 'left';
                        // Only show label if total — sub-pop labels via value labels already
                    }}
                }}
            }}

            drawChart('goalChart', D.goal, D.goal.target);
            drawChart('stretchChart', D.stretch, D.stretch.target);
        }})();
        </script>
'''
    return html


def compute_headline_kpis(projects, budget, config_overrides=None, live_data=None):
    """
    Compute the 6 headline KPIs from sub-activity data.
    Falls back to hardcoded values if sub-activity data is missing.
    Col AG overrides take priority when present.
    """
    proj_map = {p["id"]: p for p in projects}
    cfg = config_overrides or {}

    def get_metric(pid, fallback=""):
        # Check Col AG override first, then KPI metric, then fallback
        p = proj_map.get(pid)
        if p and p.get("override") is not None:
            return str(p["override"])
        return p["kpi_metric"] if p and p["kpi_metric"] else fallback

    students   = get_metric("3.1", "42,620")
    units      = get_metric("3.2", "96,449")
    recs       = get_metric("2.1", "576")
    colleges   = get_metric("3.3", "84")

    # Estimated savings — read from config override or use static fallback
    savings = str(cfg.get("SAVINGS_DEFAULT", "$269M"))

    return {
        "cumulative_students": {
            "value": students,
            "label": "Cumulative CPL Students",
            "sub": "Target: 250,000 by 2030"
        },
        "transcripted_units": {
            "value": units,
            "label": "Transcripted Units",
            "sub": "Target: 85,000 (exceeded)"
        },
        "credit_recommendations": {
            "value": recs,
            "label": "Credit Recommendations",
            "sub": "281 adopted this year"
        },
        "active_colleges": {
            "value": colleges,
            "label": "Active Colleges",
            "sub": f"of {load_non_ccc()[0]} community colleges"
        },
        "estimated_savings": {
            "value": savings,
            "label": "Estimated Savings",
            "sub": "Applied units, Beacon Economics"
        },
        "veteran_sprint": (lambda: {
            "value": (lambda v: str(v) if v else "—")(int((live_data or {}).get("star_college_count", 0))),
            "label": "VETERAN SPRINT",
            "sub": "Star Colleges",
            "star": True,  # gold ⭐ beside the headline (Star Colleges)
            "breakdowns": [
                # Value = military students from the live scrape (each MAP
                # military student has an uploaded JST); 30,000 = sprint goal.
                {"label": "JSTs Uploaded", "value": "{jst_credits} / 30,000",
                 "note": "uploaded / sprint goal"},
                # Star-college stand-in; replaced with the real colleges-with-
                # a-JST count in merge_exhibit_metrics when the Custom Report
                # data is present.
                {"label": "Basic Training Credit",
                 "value": (lambda v: f'{v} Colleges' if v else '— Colleges')(int((live_data or {}).get("star_college_count", 0)))},
                {"label": "Eligible CPL", "value": "{eligible_cpl} Units"},
            ],
        })(),
    }


# ── KPI History Logging & Trend Card ────────────────────────────────

def _academic_quarter(dt):
    """Return academic quarter label for a datetime (Q1=Jul-Sep, Q2=Oct-Dec, Q3=Jan-Mar, Q4=Apr-Jun)."""
    m = dt.month
    if   m in (7, 8, 9):   return f"Q1 {dt.year}"
    elif m in (10, 11, 12): return f"Q2 {dt.year}"
    elif m in (1, 2, 3):    return f"Q3 {dt.year}"
    else:                   return f"Q4 {dt.year}"

def _quarter_start(dt):
    """Return the first day of the academic quarter containing dt."""
    m = dt.month
    if   m in (7, 8, 9):   return dt.replace(month=7,  day=1)
    elif m in (10, 11, 12): return dt.replace(month=10, day=1)
    elif m in (1, 2, 3):    return dt.replace(month=1,  day=1)
    else:                   return dt.replace(month=4,  day=1)


_PATHWAYS_RESULT = {}


def compute_pathways_with_cpl():
    """pathways_with_cpl.compute() for the repo's own files; {} (the card is left out) on any failure."""
    global _PATHWAYS_RESULT
    try:
        import importlib.util
        spec = importlib.util.spec_from_file_location("pathways_with_cpl", os.path.join(SCRIPT_DIR, "pathways_with_cpl.py"))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        res = mod.compute(SCRIPT_DIR)
        res.pop("rows", None)
        res["programs_with_cpl_without_flagged"] = mod.compute(SCRIPT_DIR, skip_flagged=True)["programs_with_cpl"]
        _PATHWAYS_RESULT = res
    except Exception as e:  # fails soft: a missing source file leaves the card out
        print(f"WARNING: College Pathways with CPL not computed: {e}")
        _PATHWAYS_RESULT = {}
    return _PATHWAYS_RESULT


def log_daily_snapshot(live_data, exhibit_data):
    """Append today's metric snapshot to kpi_history.json (idempotent — overwrites same-day entry).
    Returns the full sorted history list.
    """
    today = _now_pt().strftime("%Y-%m-%d")
    raw = (live_data or {}).get("raw", {})
    tiers = (live_data or {}).get("tiers", {})

    snapshot = {
        "date":                  today,
        # Scraped live metrics
        "students":              int(raw.get("Students", 0)),
        "students_military":     int(raw.get("MilitaryStudents", 0)),
        "students_workforce":    int(raw.get("NonMilitaryStudents", 0)),
        "students_apprentice":   int(raw.get("AprenticeStudents", 0)),   # API typo preserved
        "eligible_units":        int(round(raw.get("Units", 0))),
        "transcribed_units":     int(round(raw.get("TranscribedUnits", 0))),   # round, never truncate: 88,941.65 is 88,942 (Sam, 2026-12-07)
        "savings_m":             round(raw.get("Savings", 0) / 1_000_000, 1),
        "year_impact_b":         round(raw.get("YearImpact", 0) / 1_000_000_000, 2),
        "active_colleges":       int((live_data or {}).get("active_college_count", 0))
                           - sum(len(v) for t, v in non_ccc_by_tier(live_data).items() if t in ("leading", "advancing")),
        "leading_colleges":      int(tiers.get("leading", {}).get("count", 0)),
        "star_colleges":         int((live_data or {}).get("star_college_count", 0)),
        # Exhibit / CustomReport metrics
        "credit_recs":           int((exhibit_data or {}).get("total_credit_recs", 0)),
        # COMMON EXHIBIT TITLES (2026-07-09 re-grain, Sam's call) — distinct
        # canonical unified titles, the new headline grain. NEW keys per the
        # Session-88 precedent (ccc_exhibits, below): never repurpose an
        # existing key to a different grain — the 1d/7d/30d deltas would
        # splice two incompatible series and show a fake ▼769-style drop.
        # These read "—" on Trends until their own history accrues.
        "common_titles":         int((exhibit_data or {}).get("common_titles", 0)),
        "ccc_common_titles":     int((exhibit_data or {}).get("ccc_collaborative", {}).get("common_titles", 0)),
        # Retained for provenance (the issuer/CPL-type GROUP grain — the old
        # "MAP Exhibits" headline; now the card's "Issuer/type variants"
        # breakdown). Keeps recording so the series stays unbroken.
        "map_exhibits":          int((exhibit_data or {}).get("unique_exhibits", 0)),
        # CCC Collaborative EXHIBITS — the statewide-exhibit count, so the KPI
        # Trends "CCC Collaborative" row matches the MAP Exhibits card's "CCC
        # Collaborative" breakdown (132, "statewide exhibits"). Sam, 2026-06-30:
        # the two surfaces showed different numbers because Trends was reading
        # adopting_colleges (61) under the same label. A NEW key, so the
        # 1d/7d/30d deltas correctly read "—" until its own history accrues
        # (no fake jump off the old adopting-colleges series below).
        "ccc_exhibits":          int((exhibit_data or {}).get("ccc_collaborative", {}).get("unique_exhibits", 0)),
        # Retained for provenance (the adopting-colleges trend) — now surfaced
        # only on the Statewide Exhibits card's "Adopting Colleges" breakdown,
        # not on KPI Trends.
        "ccc_collaborative":     int((exhibit_data or {}).get("ccc_collaborative", {}).get("adopting_colleges", 0)),
        "articulating_colleges": int((exhibit_data or {}).get("articulation_colleges", 0)),
    }

    # Population units from the dashboard feed (dash source fix 1, 2026-12-06): NEW keys, after the
    # existing ones, so no existing key or its 1d/7d/30d delta changes. No KPI card reads them yet.
    snapshot.update(feed_unit_history_keys(today=today))
    # College Pathways with CPL (COCI programs with a CPL course): a NEW key, so no existing series moves.
    if _PATHWAYS_RESULT.get("programs_with_cpl"):
        snapshot["pathways_with_cpl"] = int(_PATHWAYS_RESULT["programs_with_cpl"])
    # Apprenticeship Sprint Goal 2: NEW keys, recorded so their own 30-day and quarterly changes can accrue.
    for name, n in ((exhibit_data or {}).get("apprenticeship_exhibits") or {}).items():
        snapshot[f"apprentice_{name}"] = n

    history = _write_kpi_history(HISTORY_FILE, snapshot, _committed_history_length(HISTORY_FILE))
    print(f"  Logged daily KPI snapshot ({len(history)} total entries in kpi_history.json)")
    return history


def feed_unit_history_keys(path=None, today=None):
    """kpi_history's six population-unit keys from dashboard_feed_snapshot.json, or {}.

    units_military / units_workforce / units_apprentice and their transcribed_*
    twins, from the ALL COLLEGES row, to one decimal (the map is KPI_UNIT_KEYS in
    fetch_dashboard_feed.py, loaded by path, not copied). The feed's Workforce
    population is NonMilitary. A snapshot whose feed_date is not `today` is a
    file a failed fetch kept: it records nothing, so a stale day never enters
    the series as today's.
    """
    import importlib.util
    path = path or DASHBOARD_FEED_FILE
    if not os.path.exists(path):
        return {}
    try:
        with open(path, "r", encoding="utf-8") as f:
            snap = json.load(f)
    except (json.JSONDecodeError, UnicodeDecodeError, OSError) as e:
        print(f"WARNING: Could not read {path}: {e}")
        return {}
    if not isinstance(snap, dict) or (today is not None and snap.get("feed_date") != today):
        return {}
    spec = importlib.util.spec_from_file_location(
        "fetch_dashboard_feed", os.path.join(SCRIPT_DIR, "fetch_dashboard_feed.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.kpi_unit_values(snap)


class KpiHistoryError(RuntimeError):
    """kpi_history.json could not be read safely; the run stops rather than write a short history."""


def _committed_history_length(path):
    """Entries in the committed kpi_history.json (git HEAD), or None when git cannot say."""
    import subprocess
    rel = os.path.relpath(path, SCRIPT_DIR)
    try:
        out = subprocess.run(["git", "-C", SCRIPT_DIR, "show", f"HEAD:{rel}"],
                             capture_output=True, text=True, timeout=30)
    except (OSError, subprocess.SubprocessError):
        return None
    if out.returncode != 0:
        return None
    try:
        committed = json.loads(out.stdout)
    except json.JSONDecodeError:
        return None
    return len(committed) if isinstance(committed, list) else None


def _write_kpi_history(path, snapshot, committed_len=None):
    """Replace today's entry in the history file at `path` and write it atomically.

    COBIx security round 1, item 11 (2026-11-05): the old reader turned a parse
    error into an empty history, appended today and wrote one entry over the
    record. Now a file that will not parse, or that is not a list, stops the run;
    the write goes to a temp file and `os.replace`s it; and a history shorter than
    the committed one by more than a day is refused (Rule 3's gap guard cannot see
    a history with no past). `committed_len` None skips the floor.
    """
    history = []
    if os.path.exists(path):
        try:
            with open(path, "r", encoding="utf-8") as f:
                history = json.load(f)
        except (json.JSONDecodeError, UnicodeDecodeError, OSError) as e:
            raise KpiHistoryError(f"{path} does not parse ({e}); restore it from git before rerunning") from e
        if not isinstance(history, list):
            raise KpiHistoryError(f"{path} holds a {type(history).__name__}, not a list")

    today = snapshot.get("date")
    history = [e for e in history if e.get("date") != today]
    history.append(snapshot)
    history.sort(key=lambda e: e.get("date", ""))

    if committed_len is not None and len(history) < committed_len - 1:
        raise KpiHistoryError(
            f"refusing to write {len(history)} entries over a committed history of {committed_len}")

    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(history, f, indent=2, ensure_ascii=False)
    os.replace(tmp, path)
    return history


def _sparkline_svg(values, width=110, height=28, color="#002F6D", sid="s"):
    """Return an inline SVG sparkline for a list of numeric values.

    Chancellor's Office blue is the default (Sam, 2026-12-07). Zeros stay in the
    series so a dip to zero is visible; only missing values are dropped. Each
    call needs its own `sid` so gradient ids do not collide on the page.
    """
    vals = [v for v in values if v is not None]
    if len(vals) < 2:
        return f'<svg width="{width}" height="{height}"></svg>'
    mn, mx = min(vals), max(vals)
    rng = mx - mn if mx != mn else max(mx, 1)
    pad = 4
    pts = [
        (pad + i * (width - 2*pad) / (len(vals) - 1),
         pad + (1 - (v - mn) / rng) * (height - 2*pad))
        for i, v in enumerate(vals)
    ]
    line = "M " + " L ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
    area_pts = [(pad, height - pad)] + pts + [(width - pad, height - pad)]
    area = "M " + " L ".join(f"{x:.1f},{y:.1f}" for x, y in area_pts) + " Z"
    cx, cy = pts[-1]
    return (
        f'<svg width="{width}" height="{height}" style="display:block;overflow:visible">'
        f'<defs><linearGradient id="sg-{sid}" x1="0" y1="0" x2="0" y2="1">'
        f'<stop offset="0%" stop-color="{color}" stop-opacity="0.25"/>'
        f'<stop offset="100%" stop-color="{color}" stop-opacity="0.02"/>'
        f'</linearGradient></defs>'
        f'<path d="{area}" fill="url(#sg-{sid})" stroke="none"/>'
        f'<path d="{line}" fill="none" stroke="{color}" stroke-width="1.8" '
        f'stroke-linejoin="round" stroke-linecap="round"/>'
        f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="3" fill="{color}"/>'
        f'</svg>'
    )


def _history_lookup(history, key, days_ago=None, date_str=None):
    """Return the value of `key` from `days_ago` days before today, or from a specific date."""
    if date_str is None:
        target = (_now_pt() - timedelta(days=days_ago)).strftime("%Y-%m-%d")
    else:
        target = date_str
    candidates = [e for e in history if e.get("date", "") <= target and e.get(key, 0) > 0]
    if not candidates:
        return None
    return max(candidates, key=lambda e: e["date"]).get(key)


def _delta_badge(current, previous, abs_format=False):
    """Return (html_badge, sort_key) showing change from previous to current."""
    if previous is None or previous == 0 or current == 0:
        return '<span style="color:var(--text-muted);font-size:0.68rem;">—</span>', 0
    diff = current - previous
    pct  = diff / previous * 100
    if abs(pct) < 0.05:
        return '<span style="color:var(--text-muted);font-size:0.68rem;">—</span>', 0
    color = "var(--hunter)" if diff >= 0 else "var(--crimson)"  # light trend card — readable on white
    arrow = "▲" if diff >= 0 else "▼"
    if abs_format:
        label = f"{arrow}{abs(diff):,.0f}"
    else:
        label = f"{arrow}{abs(pct):.1f}%"
    badge = (f'<span style="color:{color};font-size:0.68rem;font-weight:700;'
             f'white-space:nowrap;">{label}</span>')
    return badge, pct


def render_kpi_history_card(history, kpi_params=None, live_raw=None):
    """Render the full-width KPI Trends panel from kpi_history.json.

    Slim style (Sam, 2026-12-07): the normal 1px card border and no thick top bar.
    Columns are Today, 30-day increase and Quarterly increase (from Aug 8, 2026); students and units come first.
    Each change shows the number and the percent, deep green for an increase, deep
    red for a decrease and neutral at zero. Today's students and units are MAP's
    feed values when live_raw is given (whole numbers)."""
    if not history:
        return ""

    today_entry = history[-1]
    today_str = today_entry.get("date", "")
    raw = live_raw or {}
    live_today = {
        "students": raw.get("Students"),
        "eligible_units": raw.get("Units"),
        "transcribed_units": raw.get("TranscribedUnits"),
    }

    PERIODS = [("30-day increase", 30, None), ("Quarterly increase", None, TREND_BASELINE_DATE)]

    def _int(v): return f"{int(round(v)):,}"
    def _money(v): return f"${v:,.0f}M"

    # (key, label, formatter, show percent, indent)
    METRICS = [
        ("students",              HEADCOUNT_LABEL,             _int,   True,  False),
        ("students_military",     "Military",                  _int,   True,  True),
        ("students_workforce",    "Workforce and other",       _int,   True,  True),
        ("students_apprentice",   "Apprentice",                _int,   True,  True),
        ("eligible_units",        "Applied units",             _int,   True,  False),
        ("transcribed_units",     "Transcribed units",         _int,   True,  False),
        ("credit_recs",           "Credit recommendations",    _int,   True,  False),
        ("active_colleges",       "Active colleges",           _int,   False, False),
        ("savings_m",             "Estimated savings",         _money, True,  False),
        # Common titles re-grained 2026-07-09 (Session-88 pattern: never repoint a
        # label onto a different grain's series).
        ("common_titles",         "Common exhibit titles",     _int,   False, False),
        ("ccc_common_titles",     "CCC common titles",         _int,   False, False),
        ("articulating_colleges", "Articulating colleges",     _int,   False, False),
        ("star_colleges",         "Veteran Star colleges",     _int,   False, False),
    ]

    th = ('padding:0.4rem 0.6rem;font-size:0.8rem;font-weight:600;color:var(--text-body);'
          'text-align:center;white-space:nowrap;border-bottom:1px solid var(--border);')
    header = (f'<tr><th scope="col" style="{th}text-align:left;">Measure</th>'
              f'<th scope="col" style="{th}">Today</th>'
              + "".join(f'<th scope="col" style="{th}">{p[0]}</th>' for p in PERIODS)
              + f'<th scope="col" style="{th}">Trend</th></tr>')

    rows_html = ""
    for key, label, fmt_fn, show_pct, indent in METRICS:
        current = live_today.get(key) or today_entry.get(key, 0)
        if not current:
            continue
        current = int(round(current)) if key in live_today else current
        rs = "border-top:1px solid var(--border);"
        lab_style = (f"padding:{'0.25rem' if indent else '0.4rem'} 0.6rem {'0.25rem' if indent else '0.4rem'} "
                     f"{'1.6rem' if indent else '0.6rem'};font-size:0.85rem;"
                     f"color:{'var(--text-muted)' if indent else 'var(--text-strong)'};text-align:left;"
                     f"font-weight:{'400' if indent else '600'};{rs}")
        cell = f"padding:{'0.25rem' if indent else '0.4rem'} 0.6rem;font-size:0.85rem;text-align:center;{rs}"
        cells = ""
        for _, days_ago, date_str in PERIODS:
            prev = _history_lookup(history, key, days_ago=days_ago, date_str=date_str)
            ch = _trend_change(current, prev)
            if ch is None:
                cells += f'<td style="{cell}"><span style="color:var(--text-muted);">Not on file yet</span></td>'
                continue
            diff, pct = ch
            if key == "savings_m":
                num = ("+" if diff > 0 else "\u2212") + f"${abs(diff):,.0f}M" if round(diff) else "0"
            else:
                num = _signed(diff)
            inner = f'<span class="kpi-chg {_chg_class(diff)}">{num}</span>'
            if show_pct:
                inner += f'<br><span class="kpi-chg {_chg_class(diff)}">{_signed(pct, pct=True)}</span>'
            cells += f'<td style="{cell}">{inner}</td>'
        series = [e.get(key) for e in history if e.get("date", "") >= TREND_BASELINE_DATE]
        if series:
            series = list(series)
            series[-1] = current
        spark = _sparkline_svg(series, width=96 if indent else 110, height=22 if indent else 28, sid=key)
        rows_html += (f'<tr><th scope="row" style="{lab_style}">{label}</th>'
                      f'<td style="{cell}font-weight:600;color:var(--text-strong);">{fmt_fn(current)}</td>'
                      f'{cells}'
                      f'<td style="{cell}">{spark}</td></tr>')

    first_date = history[0].get("date", "") if history else ""
    since_note = (f"Tracking since {first_date} · {len(history)} daily snapshot"
                  f"{'s' if len(history) != 1 else ''}") if first_date else ""

    html = f"""
    <div class="kpi-trends-panel" style="grid-column:1/-1;background:var(--surface-opaque);border:1px solid var(--border);border-radius:8px;
                padding:0;overflow:hidden;box-shadow:0 8px 30px rgba(20,20,30,0.08);">
      <div class="kpi-trends-head" style="display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:0.3rem 1rem;
                  padding:0.9rem 1.5rem;border-bottom:1px solid var(--border);
                  background:radial-gradient(circle at 60% 55%, rgba(205,226,245,.45), rgba(205,226,245,0) 32%), linear-gradient(90deg, #FFFFFF 0%, #FFFFFF 55%, #F5FAFF 76%, #EAF4FB 100%);">
        <span style="font-family:Georgia,serif;font-size:1.05rem;font-weight:bold;color:#002F6D;">CPL Headcount in MAP and Units: 30-day and Quarterly Increase</span>
        <span style="font-size:0.75rem;color:#4A5565;">{since_note}</span>
      </div>
      <div class="kpi-trends-body" style="overflow-x:auto;padding:0.4rem 1.2rem 0.2rem;" tabindex="0" role="region" aria-label="KPI Trends">
        <table style="width:100%;border-collapse:collapse;">
          <thead>{header}</thead>
          <tbody>{rows_html}</tbody>
        </table>
      </div>
      <p class="kpi-trends-fn" style="margin:0;padding:0.4rem 1.5rem 0.8rem;font-size:0.75rem;line-height:1.4;color:var(--text-muted);">The 30-day increase compares today with the value 30 days ago, and the quarterly increase compares today with Aug 8, 2026, the first snapshot after August&rsquo;s duplicate-record cleanup. Each change shows the number and the percent; green is an increase and red a decrease. The trend line is the daily value from Aug 8 to today, in Chancellor&rsquo;s Office blue. Applied units are credit units applied to students&rsquo; CPL plans; transcribed units are units posted to the transcript. Aug 8, 2026 is the date from which unduplicated headcount in MAP is measured, and the quarterly increase is measured from that date.</p>
      <div style="padding:0 1.5rem 1rem;">{render_algo_details("kpi_trends", params=kpi_params)}</div>
    </div>
"""
    return html


_COLLEGE_DISTRICT_LOOKUP = None
_COLLEGE_ACTIVITY_TEMPLATE = None


def discipline_edge_fill(rows, kdir, subj_of=None):
    """DR-25: fill a BLANK discipline from the subject-discipline edge.

    Sam's rulings of 2026-09-08 (the subjects-and-disciplines sheet, items 1
    and 2). Item 1 settles the shape: SUBJECT -> DISCIPLINE IS THE PRIMARY
    EDGE, and kb/reference/subject_discipline_map.json is its authority. Every
    SUBJ4 belongs to exactly one discipline; a discipline may carry several.
    kb/discipline_canonical_subj4.json answers a different question (which of a
    discipline's codes is canonical) and is not consulted here. The C-ID/CCN
    identifier reference is an INPUT to the edge, not a parallel authority, so
    it fills only where the map file has no entry.

    WHY THIS EXISTS. All five discipline-inference passes read
    kb/coci_minted_courses.json, which holds 19,568 records every one of them
    an M-ID, so no externally-minted identifier has ever been seen by one.
    Measured 2026-09-08: 326 identities carried no discipline -- 0.4% of
    M-IDs against 47.5% of C-IDs and 49.1% of CCNs. A gap that tracks WHERE A
    ROW CAME FROM rather than what the row is, is a plumbing gap.
    `PSYC C1000` carried "discipline": "Psychology" in the identifier
    reference, classified 2026-05-20, and disc:null on every surface.

    Never overrides: a row that already has a discipline is untouched, so
    curation and the seed keep winning. Every fill is stamped `dsrc` so it
    shows its provenance rather than arriving anonymously.

    NOT TOP. 219 of those 326 carry a TOP code and Rule 7 keeps it a
    last-in-line corroborator. The edge is the identifier's own subject prefix
    against the MQ discipline list, which is an independent signal.

    Returns {"filled_map": n, "filled_ref": n, "blank_after": n}.
    """
    def _j(*parts):
        p = os.path.join(kdir, *parts)
        return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else None

    edge_doc = _j("reference", "subject_discipline_map.json") or {}
    edge_raw = edge_doc.get("subjects") or edge_doc.get("map") or edge_doc
    edge = {str(k).upper(): v for k, v in edge_raw.items() if isinstance(v, str)}

    ref_doc = _j("reference", "coci_courses.json") or {}
    ref = ref_doc.get("courses") if isinstance(ref_doc, dict) else None
    if isinstance(ref, list):
        ref = {str(r.get("course_id")): r for r in ref if isinstance(r, dict)}
    ref = ref or {}

    def _subj(r):
        """The identity's canonical SUBJ4 -- which is its ID PREFIX.

        NOT `row["subj"]`. That field is the LOCAL college subject code(s) the
        colleges typed, which the CCR list labels "Local SUBJ code(s)" on
        hover: freehand, multi-valued and dirty ("DANCE (DANCE)", "ARTHIST",
        "AEROST"). Reading it mis-filed four rows on the live payload before
        this was caught -- AERO M1001 carries local `AEROST`, ARTF M1003
        carries five local codes, and neither is in the edge map because
        neither is a SUBJ4. The id leads with the canonical code by
        construction ("PSYC C1000", "WELD M1109"), which is the same rule
        SkyView's own subjCode() applies.
        """
        if subj_of:
            return subj_of(r)
        t = str(r.get("id") or "").strip().split()
        c = t[0] if t else ""
        if c in ("M-ID", "C-ID", "CCN") and len(t) > 1:   # the older id shape
            c = t[1]
        return c.upper()

    n_map = n_ref = 0
    for r in rows:
        if r.get("disc"):
            continue
        d = edge.get(_subj(r))
        if d:
            r["disc"], r["dsrc"] = d, "subject_map_edge"
            n_map += 1
            continue
        d = (ref.get(str(r.get("id"))) or {}).get("discipline")
        if d:
            r["disc"], r["dsrc"] = d, "coci_reference"
            n_ref += 1
    blank = sum(1 for r in rows if not r.get("disc"))
    return {"filled_map": n_map, "filled_ref": n_ref, "blank_after": blank}


def _load_college_district_lookup():
    """Parse college_lookup.js into a {college_name: district} dict (cached).
    Returns an empty dict if the file is missing or unparseable.
    """
    global _COLLEGE_DISTRICT_LOOKUP
    if _COLLEGE_DISTRICT_LOOKUP is not None:
        return _COLLEGE_DISTRICT_LOOKUP

    _COLLEGE_DISTRICT_LOOKUP = {}
    path = os.path.join(SCRIPT_DIR, "college_lookup.js")
    if not os.path.isfile(path):
        return _COLLEGE_DISTRICT_LOOKUP

    try:
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()
    except IOError:
        return _COLLEGE_DISTRICT_LOOKUP

    # Match:  "College Name": { district: "District Name", swRegion: "..." }
    pattern = re.compile(
        r'"([^"]+)"\s*:\s*\{\s*district\s*:\s*"([^"]+)"',
        re.MULTILINE,
    )
    for college, district in pattern.findall(content):
        _COLLEGE_DISTRICT_LOOKUP[college] = district

    return _COLLEGE_DISTRICT_LOOKUP


def _load_college_activity_template():
    """Read college_activity_template.html (cached)."""
    global _COLLEGE_ACTIVITY_TEMPLATE
    if _COLLEGE_ACTIVITY_TEMPLATE is not None:
        return _COLLEGE_ACTIVITY_TEMPLATE
    path = os.path.join(SCRIPT_DIR, "college_activity_template.html")
    try:
        with open(path, "r", encoding="utf-8") as f:
            _COLLEGE_ACTIVITY_TEMPLATE = f.read()
    except IOError:
        _COLLEGE_ACTIVITY_TEMPLATE = ""
    return _COLLEGE_ACTIVITY_TEMPLATE


# Small-cell suppression for PUBLIC per-college cohort counts (Sam, 2026-06-04).
# A headcount of 1..floor-1 is masked as "<floor" so an exact small headcount of a
# (possibly protected) group never lands in a committed/public artifact. 0 and
# >=floor pass through as exact ints. Threshold is <2 here — mask only a true
# singleton; 2+ shows exact. (Lighter than the CER students-served <5 rule, which
# is a more sensitive credential-level rollup.) The college-activity consumer
# renders the "<N" mask as-is and excludes it from totals/sort.
COHORT_SUPPRESS_BELOW = 2

def _suppress_small(v, floor=COHORT_SUPPRESS_BELOW):
    try:
        n = int(round(float(v)))
    except (TypeError, ValueError):
        return v
    return f"<{floor}" if 1 <= n < floor else n


# ── Default credit on the College Activity card (dash source fix 2, 2026-12-06) ──
# kb/_sync_map_dash_reports.py writes map_dash_student_totals_daily in the nightly
# Custom Report load (04:57 UTC), before this run. The chip says a college has JST
# students and no default credit at all: nothing applied on its Default Credit /
# Credit for Basic Military Service rows and no default_credit_units. KPI HOLD: a
# row older than DEFAULT_CREDIT_MAX_AGE_DAYS, or one whose default_credit_units is
# missing, gives the college no field, so no chip. The statewide KPI tiles never
# carry it.
DASH_TOTALS_TABLE = "map_dash_student_totals_daily"
DEFAULT_CREDIT_MAX_AGE_DAYS = 2


def _college_key(name):
    return " ".join(str(name or "").split()).casefold()


def fetch_dash_student_totals():
    """The newest load_date's rows of map_dash_student_totals_daily, or None.

    Service key, read-only, soft: no key, no table yet or any error gives None and
    the card renders as before. DASH_TOTALS_FILE (a JSON list) stands in for tests."""
    path = os.environ.get("DASH_TOTALS_FILE")
    if path:
        try:
            with open(path, encoding="utf-8") as f:
                return json.load(f)
        except (OSError, ValueError) as e:
            print(f"  default credit: {path} not read ({e})")
            return None
    key = os.environ.get("SUPABASE_SERVICE_KEY")
    if not key:
        return None
    base = os.environ.get("SUPABASE_URL", "https://hvuwhnbuahrtptokpqfh.supabase.co").rstrip("/")
    hdr = {"apikey": key, "Authorization": f"Bearer {key}", "Accept": "application/json"}

    def get(q):
        req = urllib.request.Request(f"{base}/rest/v1/{DASH_TOTALS_TABLE}?{q}", headers=hdr)
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read() or b"[]")
    try:
        head = get("select=load_date&order=load_date.desc&limit=1")
        if not head:
            return None
        return get("select=load_date,college_id,college,jst_students,default_credit_status,"
                   "default_credit_units,default_credit_applied_units,no_default_credit,"
                   "eligible_units,applied_units,transcribed_units,"
                   "default_spec_units,default_spec_area,default_spec_course,default_spec_elective,"
                   "default_credit_detail"
                   f"&load_date=eq.{head[0]['load_date']}&limit=1000")
    except Exception as e:
        print(f"  default credit: {DASH_TOTALS_TABLE} not read ({type(e).__name__}); no chip tonight")
        return None


def default_credit_by_name(rows, today):
    """{college key: row} for the College Activity chip, holding back what is stale or missing."""
    out = {}
    if not rows:
        return out
    for r in rows:
        if not isinstance(r, dict) or not r.get("college") or r.get("college_id") in (0, None):
            continue
        try:
            age = (today - datetime.strptime(str(r.get("load_date"))[:10], "%Y-%m-%d").date()).days
        except ValueError:
            continue
        if age < 0 or age > DEFAULT_CREDIT_MAX_AGE_DAYS:
            continue
        dcu = r.get("default_credit_units")
        if isinstance(dcu, bool) or not isinstance(dcu, (int, float)):
            continue
        out[_college_key(r["college"])] = r
    print(f"  default credit: {len(out)} colleges from {DASH_TOTALS_TABLE}")
    return out


def _applied_rate_fields(r):
    """MAP's eligible and applied units for the Applied rate column (Sam, 2026-12-16).

    Both come from the same nightly row (map_dash_student_totals_daily): eligible_units is
    the sum of MAP's Eligible Credits over the college's students, applied_units the sum of
    their Applied Credits. Neither is written when the row is held back or eligible is not
    a positive number, so the page shows a dash and never a rate over nothing.

    map_transcribed_units (the same row's transcribed_units, the sum of the students'
    Transcribed Credits) rides with the pair for the goal stars' credit delivered (Sam,
    2026-12-16): written only when the pair is written and it is a number of 0 or more."""
    if not r:
        return {}
    e, a = r.get("eligible_units"), r.get("applied_units")

    def ok(v):
        return isinstance(v, (int, float)) and not isinstance(v, bool)
    if not ok(e) or e <= 0 or not ok(a) or a < 0:
        return {}
    out = {"map_eligible_units": round(e, 2), "map_applied_units": round(a, 2)}
    t = r.get("transcribed_units")
    if ok(t) and t >= 0:
        out["map_transcribed_units"] = round(t, 2)
    return out


# ── Stars four and five (Sam, 2026-12-16; S824) ──
# map_college_star_doors() (kb/migrations/2026-12-17_s824_college_star_doors.sql) counts each college's five
# doors and its transcribed units by door. Team only: the College Activity table. Soft: no key, no function yet or
# any error gives None, and the page reads stars four and five as not measured.
STAR_DOORS_RPC = "map_college_star_doors"


def fetch_star_doors():
    """{college key: row} from map_college_star_doors(), or None. STAR_DOORS_FILE (a JSON list) stands in for tests."""
    path = os.environ.get("STAR_DOORS_FILE")
    rows = None
    if path:
        try:
            with open(path, encoding="utf-8") as f:
                rows = json.load(f)
        except (OSError, ValueError) as e:
            print(f"  star doors: {path} not read ({e})")
            return None
    else:
        key = os.environ.get("SUPABASE_SERVICE_KEY")
        if not key:
            return None
        base = os.environ.get("SUPABASE_URL", "https://hvuwhnbuahrtptokpqfh.supabase.co").rstrip("/")
        req = urllib.request.Request(f"{base}/rest/v1/rpc/{STAR_DOORS_RPC}", data=b"{}", method="POST",
                                     headers={"apikey": key, "Authorization": f"Bearer {key}",
                                              "Accept": "application/json", "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                rows = json.loads(r.read() or b"[]")
        except Exception as e:
            print(f"  star doors: {STAR_DOORS_RPC}() not read ({type(e).__name__}); stars four and five read not measured")
            return None
    out = {_college_key(r.get("college")): r for r in (rows or []) if isinstance(r, dict) and r.get("college")}
    print(f"  star doors: {len(out)} colleges from {STAR_DOORS_RPC}()")
    return out


def _star_door_fields(r):
    """The college's doors for stars four and five: {"star_doors": {...}}, or nothing when unread."""
    if not r:
        return {}

    def n(k):
        v = r.get(k)
        try:
            return round(float(v), 2) if v is not None else 0
        except (TypeError, ValueError):
            return 0
    return {"star_doors": {
        "clep": int(n("clep_exams")), "license": int(n("license_creds")), "nc_hs": int(n("nc_hs_exhibits")),
        "ic": int(n("ic_exhibits")), "appr": int(n("appr_exhibits")),
        "tx": {"clep": n("clep_tx"), "license": n("license_tx"), "nc_hs": n("nc_hs_tx"), "ic": n("ic_tx"), "appr": n("appr_tx")},
        "tx_units": n("transcribed_units"),
        # A college with no MAP student rows comes back with no college_id and 0 transcribed units (COBIx on #4966):
        # its exhibit doors still read; star five and its units say "No MAP student records", never 0.
        **({"no_records": True} if not r.get("college_id") else {}),
    }}


def _default_credit_fields(r):
    """The record's default-credit fields; none at all when the KPI hold applies."""
    if not r:
        return {}
    out = {
        "default_credit_status": r.get("default_credit_status"),
        "default_credit_units":  r.get("default_credit_units"),
        "no_default_credit":     r.get("no_default_credit") is True,
    }
    # The default itself, for the column (Sam, 2026-12-16): the most common default-credit
    # units per student carrying it, in all and by kind. A kind with none is left off.
    for k in ("default_spec_units", "default_spec_area", "default_spec_course", "default_spec_elective"):
        v = r.get(k)
        if isinstance(v, (int, float)) and not isinstance(v, bool) and v > 0:
            out[k] = v
    # The same default by MAP's own titles, where MAP holds them: [{name, units, kind}].
    # The page falls back to the units by kind above when this is absent.
    detail = [{"name": (d.get("name") or None), "units": d["units"], "kind": d.get("kind")}
              for d in (r.get("default_credit_detail") or [])
              if isinstance(d, dict) and isinstance(d.get("units"), (int, float))
              and not isinstance(d.get("units"), bool) and d["units"] > 0]
    if detail:
        out["default_credit_detail"] = detail
    return out


# ── Veteran Sprint Goal 2: course credit only for basic training (Sam, 2026-12-16) ──
# The card's row counts the credit colleges whose default credit for Basic Military
# Service is a course and nothing else (default_spec_course > 0, no area or elective units).
# A course combined with area or elective units is the old style and does not count; area or
# elective units alone is the traditional way and does not count either. Which entity is a credit college comes from the
# college identity crosswalk's entity_kind (map_colleges), by MAP college_id and then by
# name or variant: "college" counts; continuing education, partner programs and a row
# under no known identity stay out of the denominator and are named in the note.
def _college_entity_kinds():
    """({college_id: entity_kind}, {name key: entity_kind}) from the newest committed
    college identity crosswalk, or None when it cannot be read."""
    try:
        kb_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "kb")
        if kb_dir not in sys.path:
            sys.path.insert(0, kb_dir)
        from _college_identity_latest import latest_crosswalk_path, latest_crosswalk_date
        with open(latest_crosswalk_path(), encoding="utf-8") as f:
            colleges = json.load(f).get("colleges") or []
        as_of = latest_crosswalk_date()
    except (SystemExit, OSError, ValueError, ImportError) as e:
        print(f"  basic training credit: college identity not read ({e}); the row is held")
        return None
    by_id, by_name = {}, {}
    for e in colleges:
        kind = e.get("entity_kind") or "unclassified"
        if e.get("college_id") is not None:
            by_id[int(e["college_id"])] = kind
        for n in [e.get("college_name")] + list(e.get("variants") or []):
            if n:
                by_name.setdefault(_college_key(n), kind)
    return {"by_id": by_id, "by_name": by_name, "as_of": as_of}


def _default_credit_kinds(r):
    """The kinds (course, area, elective) a row's default gives units for: default_spec_<kind>,
    or the kinds on default_credit_detail where the row carries only those."""
    def pos(v):
        return isinstance(v, (int, float)) and not isinstance(v, bool) and v > 0
    detail = [d for d in (r.get("default_credit_detail") or []) if isinstance(d, dict) and pos(d.get("units"))]
    return {k for k in ("course", "area", "elective")
            if pos(r.get("default_spec_" + k)) or any(d.get("kind") == k for d in detail)}


def default_credit_standing(r):
    """One row's standing: 'course' (a course in the default; Goal 2 is met only when it is the
    course alone, which basic_training_course_credit counts as course_only), 'area_elective' (the traditional way),
    'not_set_up', or 'unknown'. The rule college_activity.js draws in the College Activity
    column (defaultCreditStanding), stale-row guard included: no numeric default_credit_units,
    no standing."""
    dcu = r.get("default_credit_units")
    if isinstance(dcu, bool) or not isinstance(dcu, (int, float)):
        return "unknown"
    if r.get("no_default_credit") is True:
        return "not_set_up"
    if r.get("default_credit_status") != "set_up":
        return "unknown"
    kinds = _default_credit_kinds(r)
    if "course" in kinds:
        return "course"
    return "area_elective" if kinds else "unknown"


def basic_training_course_credit(rows, today, kinds=None):
    """The Goal 2 counts over the credit colleges, or None when the KPI hold applies
    (no row, every row older than DEFAULT_CREDIT_MAX_AGE_DAYS, or no college identity).
    course_only is the count that meets Goal 2 and the card's headline; course_plus (a course
    combined with area or elective units) is the old style; course is the two together."""
    kinds = kinds if kinds is not None else _college_entity_kinds()
    if not rows or not kinds:
        return None
    out = {"credit_colleges": 0, "course": 0, "course_only": 0, "course_plus": 0, "area_elective": 0,
           "not_set_up": 0, "unknown": 0, "left_out": {}, "load_date": None, "identity_as_of": kinds.get("as_of")}
    for r in rows:
        if not isinstance(r, dict) or not r.get("college") or r.get("college_id") in (0, None):
            continue
        day = str(r.get("load_date"))[:10]
        try:
            age = (today - datetime.strptime(day, "%Y-%m-%d").date()).days
        except ValueError:
            continue
        if age < 0 or age > DEFAULT_CREDIT_MAX_AGE_DAYS:
            continue
        out["load_date"] = max(out["load_date"] or day, day)
        try:
            kind = kinds["by_id"].get(int(r["college_id"]))
        except (TypeError, ValueError):
            kind = None
        kind = kind or kinds["by_name"].get(_college_key(r["college"])) or "unidentified"
        if kind != "college":
            out["left_out"][kind] = out["left_out"].get(kind, 0) + 1
            continue
        out["credit_colleges"] += 1
        st = default_credit_standing(r)
        out[st] += 1
        if st == "course":
            out["course_plus" if len(_default_credit_kinds(r)) > 1 else "course_only"] += 1
    if not out["credit_colleges"]:
        return None
    print(f"  basic training credit: {out['course_only']} of {out['credit_colleges']} credit colleges give course credit only "
          f"({out['course_plus']} a course combined with area or elective units, {out['area_elective']} area or elective only, {out['not_set_up']} not set up, {out['unknown']} not known; "
          f"left out {out['left_out'] or 'none'})")
    return out


_LEFT_OUT_WORDS = {
    "continuing_education": ("continuing education (noncredit) entity", "continuing education (noncredit) entities"),
    "partner": ("partner program such as an apprenticeship", "partner programs such as apprenticeships"),
    "unidentified": ("entity MAP lists under no known college identity", "entities MAP lists under no known college identity"),
}


def basic_training_calc_note(g):
    """The calculation note for the row: the full breakdown and the date of the data."""
    def cn(n):
        return f"{n} college" + ("" if n == 1 else "s")
    try:
        d = datetime.strptime(g["load_date"], "%Y-%m-%d")
        when = f"{d:%b} {d.day}, {d.year}"
    except (TypeError, ValueError):
        when = "an unknown date"
    left = []
    for kind, n in sorted(g["left_out"].items()):
        one, many = _LEFT_OUT_WORDS.get(kind, (f"{kind.replace('_', ' ')} entity", f"{kind.replace('_', ' ')} entities"))
        left.append(f"{n} {one if n == 1 else many}")
    s = (f"Course credit only for basic training, {g['course_only']} of {g['credit_colleges']} credit colleges: colleges whose "
         f"default credit for Basic Military Service in MAP gives units for a course and nothing else, which meets Veteran Sprint "
         f"Goal 2. {cn(g['course_plus'])} {'combines' if g['course_plus'] == 1 else 'combine'} a course with area or elective "
         f"units, the old style, and {'does' if g['course_plus'] == 1 else 'do'} not count. {cn(g['area_elective'])} "
         f"{'gives' if g['area_elective'] == 1 else 'give'} area or elective units only, the traditional way, and "
         f"{'does' if g['area_elective'] == 1 else 'do'} not count. {cn(g['not_set_up'])} "
         f"{'has' if g['not_set_up'] == 1 else 'have'} no default set up yet.")
    if g["unknown"]:
        s += (f" {cn(g['unknown'])} {'is' if g['unknown'] == 1 else 'are'} not known: MAP shows no default credit reading there, "
              f"or a default with no units by kind.")
    if left:
        s += (f" Left out of the {g['credit_colleges']}: " + " and ".join(left)
              + f", by the entity kind in the college identity list of {g.get('identity_as_of') or 'unknown date'}.")
    s += f" Default credit data of {when} (map_dash_student_totals_daily). No Aug 8 value is stored, so no change shows."
    return s


def render_college_activity_card(live_data, last_activity=None, military_students=None,
                                 exhibit_tables=None, kpi_params=None, veteran_jst=None,
                                 default_credit=None, star_doors=None):
    """Render the full-width College Activity card — rich single-table layout.

    Emits:
      - HTML shell (header, filter bar, table, legend) read from
        college_activity_template.html
      - <script> block with window.COLLEGE_ACTIVITY_DATA and
        window.COLLEGE_DISCIPLINE_DETAIL populated from live_data + exhibit_tables
      - <script src="college_activity.js"></script> to run the interactive logic

    Parameters:
      live_data:         parsed live_metrics.json (tiers + per-college metrics)
      last_activity:     {college_name: datetime} from CustomReport
      military_students: {college_name: int} from CustomReport (used as veterans fallback)
      veteran_jst:       parsed veteran_jst.json — per-college Vets/JST + the
                         Veteran Star (JST >= 75% of Vets); adds the Vets/JST column
      exhibit_tables:    output of build_exhibit_analysis_tables() — supplies
                         per-college exhibit counts and discipline detail
    """
    if not live_data:
        return ""

    tiers     = live_data.get("tiers", {})
    leading   = tiers.get("leading",   {}).get("colleges", [])
    advancing = tiers.get("advancing", {}).get("colleges", [])
    inactive  = tiers.get("inactive",  {}).get("colleges", [])
    # Worker may return inactive as [str, ...] or [{"college": str, ...}, ...];
    # we also accept full dicts with metrics when present.
    inactive_objs = []
    for c in inactive:
        if isinstance(c, dict):
            inactive_objs.append(c)
        else:
            inactive_objs.append({"college": c})
    inactive = inactive_objs

    if not leading and not advancing and not inactive:
        return ""

    template = _load_college_activity_template()
    if not template:
        return ""  # Missing template file — fail closed rather than emit the wrong layout

    scraped_at        = live_data.get("scraped_at", "")[:10]
    district_lookup   = _load_college_district_lookup()
    la                = last_activity or {}
    ms                = military_students or {}
    today_dt          = _now_pt()

    # Per-college Vets (veterans reported to MIS) / JST (uploaded to MAP) +
    # Veteran Star (JST >= 75% of Vets). The star col in the table reflects
    # THIS, not the near-always-on "met >=1 criterion" star (Sam, 2026-06-30;
    # Vets label corrected 2026-07-01).
    vj_colleges = (veteran_jst or {}).get("colleges", {}) or {}
    has_vj = bool(vj_colleges)

    # Per-college exhibit counts (from build_exhibit_analysis_tables output)
    by_college = {}
    college_discipline_detail = {}
    if exhibit_tables:
        for row in exhibit_tables.get("by_college", []):
            by_college[row["college"]] = {
                "exhibits":    row.get("exhibits", 0),
                "credit_recs": row.get("credit_recs", 0),
                "disciplines": row.get("disciplines", 0),
            }
        college_discipline_detail = exhibit_tables.get("college_discipline_detail", {})

    dc = default_credit or {}

    def _record(c, tier_name):
        name = c.get("college", "") if isinstance(c, dict) else str(c)
        if not isinstance(c, dict):
            c = {}
        students    = c.get("students", 0) or 0
        units       = c.get("units", 0) or 0
        transcribed = c.get("transcribedUnits", 0) or 0
        trans_rate  = c.get("transcriptionRate", 0) or 0
        criteria    = c.get("criteriaMetCount", 0) or 0
        military    = c.get("militaryStudents", ms.get(name, 0)) or 0
        non_mil     = c.get("nonMilitaryStudents", 0) or 0
        apprentice  = c.get("apprenticeStudents", 0) or 0
        savings     = c.get("savings", 0) or 0
        year_impact = c.get("yearImpact", 0) or 0

        ex = by_college.get(name, {"exhibits": 0, "credit_recs": 0, "disciplines": 0})

        last_dt = la.get(name)
        last_days = (today_dt - last_dt).days if last_dt else None

        vj = vj_colleges.get(name) or vj_colleges.get((name or "").strip()) or {}
        vets = int(vj.get("vets") or 0)
        jst = int(vj.get("jst") or 0)
        vstar = bool(vj.get("star"))
        # JST upload rate = JST / Vets (reported veterans), for the sort key +
        # inline % (0 when Vets unknown). Star = JST >= 75% of Vets.
        jst_rate = round(jst / vets * 100) if vets else (100 if jst else 0)

        return {
            "tier":               tier_name,
            "college":            name,
            "district":           district_lookup.get(name, ""),
            "students":           _suppress_small(students),
            "veterans":           _suppress_small(military),
            "working_adults":     _suppress_small(non_mil),
            "apprentices":        _suppress_small(apprentice),
            "eligible_units":     units,
            "transcribed_units":  transcribed,
            "exhibits":           ex["exhibits"],
            "credit_recs":        ex["credit_recs"],
            "disciplines":        ex["disciplines"],
            "savings":            savings,
            "year_impact":        year_impact,
            "trans_rate":         trans_rate,
            "criteria_met":       criteria,
            "last_activity_days": last_days,
            # Vets/JST + Veteran Star (Session 88; Vets label 2026-07-01).
            # `veterans` (above) stays as the report-prose field; the table
            # column now shows Vets/JST from veteran_jst.json.
            "vets":               vets,
            "jst":                jst,
            "vstar":              vstar,
            "jst_rate":           jst_rate,
            **_default_credit_fields(dc.get(_college_key(name))),
            **_applied_rate_fields(dc.get(_college_key(name))),
            **_star_door_fields((star_doors or {}).get(_college_key(name))),
        }

    all_data = (
        [_record(c, "Leading")   for c in leading] +
        [_record(c, "Advancing") for c in advancing] +
        [_record(c, "Inactive")  for c in inactive]
    )
    # A College Activity name with no star-doors row is printed, so a name mismatch is seen, not silent (COBIx, #4966).
    if star_doors:
        _sd_missing = sorted(r["college"] for r in all_data if _college_key(r["college"]) not in star_doors)
        if _sd_missing:
            print(f"  star doors: {len(_sd_missing)} College Activity colleges have no row: {'; '.join(_sd_missing)}")

    html = template.replace("__AS_OF_DATE__", scraped_at)

    # Inject collapsible algorithm description inside the card, before the
    # final closing </div>. The template ends with a legend div then the
    # outer card's </div>, so we insert right before that last boundary.
    algo_html = render_algo_details("college_activity", params=kpi_params)
    if algo_html:
        # Replace the final occurrence of "    </div>" (outer wrapper close)
        # with algo + same closing div.
        marker = "      </div>\n\n    </div>"
        if marker in html:
            html = html.replace(marker, f"      </div>\n      {algo_html}\n\n    </div>", 1)
        else:
            html = html.rstrip() + "\n" + algo_html + "\n"

    # Emit the data blob immediately before the external script so it loads first.
    # COLLEGE_HAS_JST gates the Vets/JST column + Veteran-Star col so they only
    # show once veteran_jst.json is present (degrade gracefully otherwise).
    data_script = (
        "    <script>\n"
        "    window.COLLEGE_ACTIVITY_DATA = " + _js_safe_json(all_data, indent=None) + ";\n"
        "    window.COLLEGE_DISCIPLINE_DETAIL = " + _js_safe_json(college_discipline_detail, indent=None) + ";\n"
        "    window.COLLEGE_HAS_JST = " + ("true" if has_vj else "false") + ";\n"
        "    </script>\n"
        "    <script src=\"college_activity.js\"></script>\n"
    )

    return html + "\n" + data_script


def read_live_metrics():
    """
    Read live_metrics.json (written by the daily scraper agent).
    Returns the metrics dict or None if the file doesn't exist.
    Format: {
        "scraped_at": "2026-04-01T09:00:00",
        "metrics": [
            {"title": "STUDENTS SERVED", "value": "43,321",
             "breakdowns": [{"label":"Military","value":"21,866"}, ...]},
            ...
        ]
    }
    """
    if not os.path.exists(LIVE_FILE):
        return None
    try:
        with open(LIVE_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except (json.JSONDecodeError, IOError) as e:
        print(f"WARNING: Could not read {LIVE_FILE}: {e}")
        return None


# Institutions MAP's datasets list outside the California Community Colleges.
# Sam, open-asks sheets 33-34 (2026-10-04): the CPL Initiative serves
# "California's 116 community colleges" (the 115 credit colleges plus Calbright),
# and Cal State LA, the first CSU campus on MAP, is named beside them. So the
# Active Colleges card counts community colleges only and shows any other MAP
# institution on its own row. kb/non_ccc_institutions.json is the one list
# (the funding model and Sierra read it too).
NON_CCC_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "kb", "non_ccc_institutions.json")


def _norm_name(name):
    return re.sub(r"[^a-z0-9]", "", str(name or "").lower())


def load_non_ccc():
    """(system college count, normalized non-CCC names). An unreadable file
    says so and counts every MAP institution, the behavior before the list."""
    try:
        with open(NON_CCC_FILE, encoding="utf-8") as f:
            d = json.load(f)
    except (OSError, json.JSONDecodeError) as e:
        print(f"WARNING: {NON_CCC_FILE} unreadable ({e}); Active Colleges counts every MAP institution this run")
        return 116, set()
    names = {_norm_name(n) for i in d.get("institutions", [])
             for n in [i.get("name")] + list(i.get("variants") or []) if n}
    return int(d.get("ccc_system_colleges", 116)), names


def non_ccc_by_tier(live_data):
    """{tier: [names]} for MAP institutions outside the CCC system, as MAP's
    datasets tier them (leading / advancing / inactive)."""
    _, names = load_non_ccc()
    out = {}
    for tier, block in ((live_data or {}).get("tiers") or {}).items():
        if not isinstance(block, dict):
            continue
        for c in block.get("colleges") or []:
            n = (c or {}).get("college")
            if n and _norm_name(n) in names:
                out.setdefault(tier, []).append(n)
    return out


def _minus(value, k):
    """'1,234' minus k, formatted the way the value came in."""
    try:
        n = int(str(value).replace(",", "")) - k
    except (TypeError, ValueError):
        return value
    return f"{n:,}" if "," in str(value) else str(n)


def merge_live_metrics(kpis, live_data):
    """
    Merge live dashboard metrics into the headline KPIs,
    adding population breakdowns.
    """
    if not live_data or "metrics" not in live_data:
        return kpis

    # Map live metric titles to our KPI keys
    title_map = {
        "STUDENTS SERVED": "cumulative_students",
        "ELIGIBLE UNITS": "eligible_units",
        "TRANSCRIBED UNITS": "transcripted_units",
        "SAVINGS": "estimated_savings",
        "20-YEAR IMPACT": "twenty_year_impact",
        "ACTIVE COLLEGES": "active_colleges",
    }

    for metric in live_data["metrics"]:
        title = metric.get("title", "").upper().strip()
        key = title_map.get(title)
        if not key:
            continue

        breakdowns = []
        for b in metric.get("breakdowns", []):
            bd_entry = {"label": b["label"], "value": b["value"]}
            if b.get("note"):
                bd_entry["note"] = b["note"]
            breakdowns.append(bd_entry)

        if key in kpis:
            # Update existing KPI with live value + breakdowns
            kpis[key]["value"] = metric["value"]
            kpis[key]["breakdowns"] = breakdowns
            kpis[key]["live"] = True
        else:
            # Add new KPI (eligible_units, twenty_year_impact, active_colleges)
            kpis[key] = {
                "value": metric["value"],
                "label": metric.get("title", title.title()),
                "sub": f"Source: MAP CPL Dashboard",
                "breakdowns": breakdowns,
                "live": True,
            }

        # Preserve footnote (e.g. Active Colleges criteria list)
        if metric.get("footnote"):
            kpis[key]["footnote"] = metric["footnote"]

    # The card counts community colleges; another MAP institution is named on
    # its own row (Sam, sheets 33-34, 2026-10-04). Zero today for the active
    # count: Cal State LA is Inactive, so only that tier and the new row move.
    by_tier = non_ccc_by_tier(live_data)
    ac = kpis.get("active_colleges")
    if by_tier and ac and ac.get("live"):
        ac["value"] = _minus(ac["value"], len(by_tier.get("leading", [])) + len(by_tier.get("advancing", [])))
        for bd in ac.get("breakdowns", []):
            tier = str(bd.get("label", "")).split(" ")[0].lower()
            if by_tier.get(tier):
                bd["value"] = _minus(bd["value"], len(by_tier[tier]))
        others = sorted({n for v in by_tier.values() for n in v})
        ac.setdefault("breakdowns", []).append({
            "label": "Also on MAP", "value": str(len(others)),
            "note": ", ".join(others) + ", outside the community college count"})

    # Update Veteran Sprint card from live scraped values
    if "veteran_sprint" in kpis:
        vs_bds = kpis["veteran_sprint"].get("breakdowns", [])
        # JST Credits = Military students count
        if "cumulative_students" in kpis:
            mil_students = [b for b in kpis["cumulative_students"].get("breakdowns", [])
                            if b["label"].lower().startswith("military")]
            if mil_students:
                for bd in vs_bds:
                    if "{jst_credits}" in bd["value"]:
                        bd["value"] = bd["value"].replace("{jst_credits}", str(mil_students[0]["value"]))
        # Eligible CPL = Military eligible units
        if "eligible_units" in kpis:
            mil_units = [b for b in kpis["eligible_units"].get("breakdowns", [])
                         if b["label"].lower().startswith("military")]
            if mil_units:
                for bd in vs_bds:
                    if "{eligible_cpl}" in bd["value"]:
                        bd["value"] = bd["value"].replace("{eligible_cpl}", str(mil_units[0]["value"]))
        kpis["veteran_sprint"]["live"] = True

    kpis["_live_updated"] = live_data.get("scraped_at", "")
    return kpis


def read_veteran_jst():
    """Read veteran_jst.json (Vets/JST + per-college Veteran Star), or None.

    Written by fetch_veteran_jst.py on the daily runner from the
    potential-savings API. Shape:
        {"statewide": {"vets": int, "jst": int, "star_colleges": int},
         "colleges": {name: {"vets": int, "jst": int, "star": bool}}, ...}
    Vets = veterans reported to MIS; JST = JSTs uploaded to MAP; the Veteran
    Star is JST >= 75% of Vets (Sam, 2026-07-01).
    """
    if not os.path.exists(VETERAN_JST_FILE):
        return None
    try:
        with open(VETERAN_JST_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except (json.JSONDecodeError, IOError) as e:
        print(f"WARNING: Could not read {VETERAN_JST_FILE}: {e}")
        return None


def apply_veteran_jst(kpis, vj_data):
    """Put the REAL Vets (veterans reported to MIS) + JST (uploaded to MAP) on
    the Veteran Sprint card, replacing the military-students PROXY that stood in
    for JSTs (Sam, 2026-06-30 — Vets and JST are tracked separately on the MAP
    dashboard; "Vets" label corrected 2026-07-01). The gold ⭐ is earned when a
    college uploaded JSTs for ≥75% of its reported veterans. No-op (proxy
    retained) when vj_data absent.
    """
    if not vj_data or "veteran_sprint" not in kpis:
        return kpis
    sw = vj_data.get("statewide") or {}
    vets = int(sw.get("vets") or 0)
    jst = int(sw.get("jst") or 0)
    if not (vets or jst):
        return kpis

    card = kpis["veteran_sprint"]
    bds = card.get("breakdowns", [])

    # Real JSTs uploaded (vs the 30,000 sprint goal) — overwrites the proxy that
    # merge_live_metrics filled from the military-students count.
    jst_idx = -1
    for i, bd in enumerate(bds):
        if bd.get("label", "").lower().startswith("jsts uploaded"):
            bd["value"] = f"{jst:,} / 30,000"
            bd["note"] = "JSTs uploaded to MAP / sprint goal"
            jst_idx = i
            break

    # Insert "Veterans (reported)" right after JSTs Uploaded (idempotent). Drop
    # any prior "Service Members (MIL)" breakdown from the old proxy labeling.
    bds = [b for b in bds if not b.get("label", "").lower().startswith("service members")]
    if not any(b.get("label", "").lower().startswith("veterans (reported)") for b in bds):
        vets_bd = {"label": "Veterans (reported)", "value": f"{vets:,}",
                   "note": "reported to MIS by colleges"}
        bds.insert(jst_idx + 1 if jst_idx >= 0 else 0, vets_bd)
    card["breakdowns"] = bds

    # The star rule, on the card footnote (renders like Active Colleges').
    pct = round(jst / vets * 100) if vets else 0
    rule = (f"Gold &#11088; = a college uploaded JSTs for &ge;75% of its reported "
            f"veterans. Statewide: {jst:,} JSTs / {vets:,} veterans ({pct}%).")
    fn = card.get("footnote") or []
    # Drop the prior "military students" phrasing of this rule if present.
    fn = [x for x in fn if "military students" not in x or "&ge;75%" not in x]
    if rule not in fn:
        fn.append(rule)
    card["footnote"] = fn
    card["live"] = True
    return kpis


# ── MAP Exhibit Metrics ─────────────────────────────────────────────

def read_exhibit_metrics():
    """
    Read the combined CustomReport JSON exported from the MAP Custom Reporting Module.
    The file contains multiple datasets (views) in a single JSON array.

    Recognized datasets:
      - View_ArticulatedMAPExhibits_APIDataset      → exhibit-level credit recs + Collaborative Type
      - View_ArticulatedCollegeCourses_APIDataset    → course-level articulation detail
      - View_CreditDistributionByCollege_APIDataset  → per-college credit breakdown
      - View_StudentAggregatedValues_APIDataset      → student-level credit data
      - View_PointInTime_StudentAggregatedValues_APIDataset → student aggregates by year/type
      - View_CollegeCourses_APIDataset               → college course catalog
      - View_ProgramsofStudy_APIDataset              → programs of study

    Returns a dict of computed KPIs or None if file unavailable.
    """
    if not EXHIBIT_FILE or not os.path.exists(EXHIBIT_FILE):
        return None
    try:
        with open(EXHIBIT_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
    except (json.JSONDecodeError, IOError) as e:
        print(f"WARNING: Could not read exhibit file {EXHIBIT_FILE}: {e}")
        return None

    if not data or not isinstance(data, list):
        print("WARNING: Exhibit JSON has unexpected structure")
        return None

    # ── Index datasets by view name ──
    # ⚠️ A REPEATED viewName IS DROPPED, NOT OVERWRITTEN (2026-09-10). This dict
    # is keyed by view name, so a second block of the same name used to replace
    # the first in silence. On 2026-09-08 MAP 400'd
    # View_StudentAggregatedValues_APIDataset over six columns it had just
    # removed and labelled a neighbour's data with the same name; the second
    # block won, its rows did not match its column map, and
    # _compute_college_last_activity died on an IndexError. Nine nightly runs,
    # three days dark, three steps from the cause.
    #
    # Neither copy can be trusted once the label is ambiguous — picking either
    # one is a guess about which block MAP meant — so BOTH go and the layers
    # above see the view as absent, which they already handle. The fetcher now
    # refuses to save such a payload at all (fetch_custom_report.py); this is the
    # second line of that defense, because a CustomReport file on disk did not
    # necessarily come through today's fetcher.
    seen = {}
    for report in data:
        view = report.get("viewName", "")
        if view and report.get("columnValue"):
            seen[view] = seen.get(view, 0) + 1
    ambiguous = {v for v, n in seen.items() if n > 1}
    for view in sorted(ambiguous):
        print(f"  WARNING: {view} appears {seen[view]}x — viewName cannot identify a "
              f"dataset, so BOTH copies are dropped. Check the fetch log for MAP's "
              f"responseMessage on this view.")

    datasets = {}
    for report in data:
        view = report.get("viewName", "")
        if view and view not in ambiguous and report.get("columnValue"):
            col_map = {c: i for i, c in enumerate(report.get("columnName", []))}
            datasets[view] = {
                "rows": report["columnValue"],
                "col_map": col_map,
                "generated_at": report.get("generatedAt", ""),
                "count": report.get("dataCount", len(report["columnValue"])),
            }
            print(f"  Dataset: {view} ({len(report['columnValue']):,} rows)")

    if not datasets:
        print("WARNING: No usable datasets in exhibit JSON")
        return None

    generated_at = data[0].get("generatedAt", "")

    # ── Parse exhibits from ArticulatedMAPExhibits (preferred — has Collaborative Type) ──
    exhibits_result = _parse_exhibits(datasets)

    # ── Parse credit distribution by college ──
    credit_dist = _parse_credit_distribution(datasets)

    # ── Compute last MAP activity per college ──
    last_activity = _compute_college_last_activity(datasets)

    # ── Compute per-college military/JST student counts ──
    military_students = _compute_college_military_students(datasets)

    # ── Combine into unified result ──
    result = exhibits_result or {}
    result["source_file"] = os.path.basename(EXHIBIT_FILE)
    result["generated_at"] = generated_at
    result["datasets_found"] = list(datasets.keys())
    result["college_last_activity"] = last_activity
    result["college_military_students"] = military_students

    if credit_dist:
        result["credit_distribution"] = credit_dist

    return result if result.get("total_credit_recs") else None


_TEST_COLLEGES = {"RivTest City College", "MorTest City College", "Nortest City College", "CA MAP INITIATIVE COLLEGE",
                  "RivTest", "MorTest", "Nortest"}

def _compute_college_last_activity(datasets):
    """Return {college_name: datetime} for the most recent student record upload
    per college. Uses View_StudentAggregatedValues_APIDataset's 'Uploaded Date'
    column (the newer CustomReport export replaced the old
    View_ArticulatedCollegeCourses_APIDataset which had 'Last Submitted On').
    Filters out test and potential-student records.
    Returns empty dict if the dataset is unavailable.
    """
    ds = datasets.get("View_StudentAggregatedValues_APIDataset")
    if not ds:
        # Backward compatibility: older CustomReport exports used a different dataset
        ds = datasets.get("View_ArticulatedCollegeCourses_APIDataset")
        if not ds:
            return {}
        rows  = ds["rows"]
        cm    = ds["col_map"]
        i_col  = cm.get("College")
        i_date = cm.get("Last Submitted On")
        i_pot  = None
        i_test = None
    else:
        rows   = ds["rows"]
        cm     = ds["col_map"]
        i_col  = cm.get("College")
        i_date = cm.get("Uploaded Date")
        i_pot  = cm.get("Potential Student")
        i_test = cm.get("Test Student")

    # ⚠️ NO GUESSED POSITIONS. These read `cm.get(name, <number>)` until
    # 2026-09-10, and the numbers were the column offsets of a 25-column view.
    # The live view is 19 columns wide, so `cm.get("Uploaded Date", 22)` was a
    # guess that indexes past the end of every row the day the name stops
    # matching — the same shape as the crash that brought the cron down for
    # three days. A column we cannot find BY NAME is a column we do not read:
    # the two filters below simply do not apply, and without College or a date
    # there is nothing to compute, so the caller gets {} and says so.
    if i_col is None or i_date is None:
        print("  WARNING: last-activity skipped — the student view carries no "
              "'College' and/or upload-date column under the names we read. "
              "Check the fetch log for MAP's schema.")
        return {}

    college_latest = {}  # college_name -> datetime
    for row in rows:
        college = (row[i_col] or "").strip()
        if not college or college in _TEST_COLLEGES:
            continue
        if i_pot is not None and str(row[i_pot]).strip().lower() in ("true", "1", "yes"):
            continue
        if i_test is not None and str(row[i_test]).strip().lower() in ("true", "1", "yes"):
            continue
        raw_date = (row[i_date] or "").strip()
        if not raw_date:
            continue
        # Accept either "M/D/YYYY h:mm:ss AM/PM" (new) or with seconds (old)
        dt = None
        for fmt in ("%m/%d/%Y %I:%M:%S %p", "%m/%d/%Y"):
            try:
                dt = datetime.strptime(raw_date, fmt)
                break
            except ValueError:
                continue
        if dt is None:
            continue
        if college not in college_latest or dt > college_latest[college]:
            college_latest[college] = dt

    return college_latest


def _compute_college_military_students(datasets):
    """Return {college_name: int} of military/JST student counts per college
    from View_StudentAggregatedValues_APIDataset.
    Counts distinct students (by MAP Internal StudentID when available, else rows)
    where Military Credits > 0. Filters test and potential students.
    Returns empty dict if dataset unavailable.
    """
    ds = datasets.get("View_StudentAggregatedValues_APIDataset")
    if not ds:
        return {}

    rows   = ds["rows"]
    cm     = ds["col_map"]
    i_col  = cm.get("College", 0)
    i_milcr = cm.get("Military Credits", 16)
    i_pot  = cm.get("Potential Student", 18)
    i_test = cm.get("Test Student", 20)
    i_sid  = cm.get("MAP Internal StudentID", 15)

    # Track (college, student_id) to avoid double-counting
    seen = set()
    counts = {}
    for row in rows:
        college = (row[i_col] or "").strip()
        if not college or college in _TEST_COLLEGES:
            continue
        test_s = (row[i_test] or "").strip().lower()
        pot_s  = (row[i_pot]  or "").strip().lower()
        if test_s == "yes" or pot_s == "yes":
            continue
        mil_cr_raw = (row[i_milcr] or "").strip()
        if not mil_cr_raw or mil_cr_raw == "0":
            continue
        try:
            if float(mil_cr_raw) <= 0:
                continue
        except ValueError:
            continue

        sid = (row[i_sid] or "").strip()
        key = (college, sid) if sid else (college, id(row))
        if key not in seen:
            seen.add(key)
            counts[college] = counts.get(college, 0) + 1

    return counts


def _parse_exhibits(datasets):
    """Extract exhibit metrics from available datasets.
    Prefers View_ArticulatedMAPExhibits (has Collaborative Type column).
    Falls back to View_ArticulatedCollegeCourses if needed.
    """
    # ── Primary source: ArticulatedMAPExhibits (has Collaborative Type) ──
    ds = datasets.get("View_ArticulatedMAPExhibits_APIDataset")
    if ds:
        rows = ds["rows"]
        cm = ds["col_map"]

        i_college = cm.get("College", 0)
        i_exhibit = cm.get("ExhibitID", 1)
        i_title = cm.get("Exhibit Title", 2)
        i_artic = cm.get("Articulation College", 4)
        i_course = cm.get("Course", 5)
        i_credit = cm.get("Credit Recommendation", 6)
        i_collab = cm.get("Collaborative Type", 7)
        i_top = cm.get("TOP Code", 8)
        i_cpl = cm.get("CPL Type Description", 13)

        exhibit_ids = set()
        originating_colleges = set()
        articulation_colleges = set()
        ccc_credit_recs = 0
        ccc_exhibit_ids = set()
        ccc_artic_colleges = set()
        cpl_type_counts = {}

        # Grouped-exhibit counts matching the EACR table: keyed on
        # (unified_title, issuing_agency, CPL Type, Collaborative Type) once the
        # credential identity layer (kb/unified_titles.json + kb/credentials.json)
        # is consulted. MAP frequently issues multiple ExhibitIDs for what is
        # conceptually one exhibit AND colleges enter the same credential under
        # several freehand titles — both forms of fragmentation collapse here.
        # See docs/exhibit_unification_vision.md §6.1; was previously keyed on
        # (raw title, CPL Type, Collab Type) before the EACR Phase 4 re-pivot.
        unified_lookup, issuer_pick = _load_credential_kb()
        exhibit_groups = set()
        ccc_exhibit_groups = set()
        # COMMON EXHIBIT TITLES (Sam, 2026-07-09): the pure canonical-title
        # grain — one per unified_title, NOT re-split by issuer/CPL type like
        # exhibit_groups. This is the headline count ("count the common
        # exhibit titles rather than the raw exhibits"); exhibit_groups stays
        # as the issuer/type-variant count (EACR card grain) and exhibit_ids
        # as the raw grain, both retained for provenance.
        common_titles = set()
        ccc_common_titles = set()

        # Statewide (CCC Collaborative) per-group accumulators for the
        # Statewide Exhibits KPI card (the ASCCC collaborative-focus card).
        # grp_tops collects TOP codes from ALL constituent rows so the
        # discipline pick mirrors _build_statewide_adoption (alphabetically-
        # first TOP) and the card reconciles with the EACR table's labels.
        top_lookup = _load_top_code_lookup()
        grp_tops = {}           # group -> set of TOP codes (all rows)
        ccc_grp_recs = {}       # group -> distinct (course, credit) on CCC rows
        ccc_grp_adoptions = {}  # group -> CCC rows carrying an articulation college

        for row in rows:
            college = (row[i_college] or "").strip()
            exhibit_id = (row[i_exhibit] or "").strip()
            raw_title = row[i_title] or ""
            title = raw_title.strip()
            artic_college = (row[i_artic] or "").strip()
            collab_type = (row[i_collab] or "").strip()
            cpl_type = (row[i_cpl] or "").strip()

            exhibit_ids.add(exhibit_id)
            if title and exhibit_id:
                ident = _classify_exhibit(raw_title, unified_lookup, issuer_pick)
                # EACR PR-2: key without Collaborative Type so Local + CCC merge
                # into one group (lockstep with _build_statewide_adoption). A group
                # is "CCC" if ANY constituent row is CCC (CCC top billing), so a
                # mixed group counts as CCC and drops out of the Local tally.
                grp = (ident["unified_title"], ident["issuing_agency"], cpl_type)
                exhibit_groups.add(grp)
                common_titles.add(ident["unified_title"])
                top = (row[i_top] or "").strip()
                if top:
                    grp_tops.setdefault(grp, set()).add(top)
                if "CCC" in collab_type:
                    ccc_exhibit_groups.add(grp)
                    ccc_common_titles.add(ident["unified_title"])
                    # Only CCC rows feed the statewide rec/adoption counts — a
                    # mixed group's Local articulations of the same credential
                    # are not part of the statewide standard.
                    course = (row[i_course] or "").strip()
                    credit = (row[i_credit] or "").strip()
                    if course and credit:
                        ccc_grp_recs.setdefault(grp, set()).add((course, credit))
                    if artic_college:
                        ccc_grp_adoptions[grp] = ccc_grp_adoptions.get(grp, 0) + 1
            if college:
                originating_colleges.add(college)
            if artic_college:
                articulation_colleges.add(artic_college)

            if "CCC" in collab_type:
                ccc_credit_recs += 1
                ccc_exhibit_ids.add(exhibit_id)
                # Guard the blank: a CCC rec row with no adopter must not
                # count an empty string as an "adopting college" (fixed
                # 2026-06-12 during the card consolidation).
                if artic_college:
                    ccc_artic_colleges.add(artic_college)

            if cpl_type:
                cpl_type_counts[cpl_type] = cpl_type_counts.get(cpl_type, 0) + 1

        local_credit_recs = len(rows) - ccc_credit_recs
        local_exhibit_groups = exhibit_groups - ccc_exhibit_groups

        # Statewide-by-category rollup: one program-area category per CCC group
        # via the curated kb/statewide_exhibit_categories.json (the categories
        # on map.rccd.edu/statewidecpl/). Unmatched titles land in the JSON's
        # fallback bucket. When the JSON is absent, fall back to the broad
        # TOP-code discipline (first sorted TOP, "Not Mapped" when none) so
        # the card still renders. Residual buckets are kept as rollup rows but
        # excluded from the headline category count.
        sw_cats = _load_statewide_categories()
        sw_residual = {"Not Mapped", sw_cats.get("fallback") if sw_cats else "Other Statewide"}
        sw_by_disc = {}
        for grp in ccc_exhibit_groups:
            if sw_cats:
                disc = _statewide_category(grp[0], sw_cats)
            else:
                tops = sorted(grp_tops.get(grp, ()))
                disc = _top_disc(top_lookup, tops[0] if tops else "")
            d = sw_by_disc.setdefault(disc, {"titles": set(), "credit_recs": 0, "adoptions": 0})
            # Per-category count is COMMON TITLES (2026-07-09 re-grain) — the
            # same title's issuer/CPL-type variants collapse; a title maps to
            # exactly one category, so category title-counts sum to the card
            # headline. Recs/adoptions stay summed per group (they're rec
            # counts, not exhibit counts).
            d["titles"].add(grp[0])
            d["credit_recs"] += len(ccc_grp_recs.get(grp, ()))
            d["adoptions"] += ccc_grp_adoptions.get(grp, 0)
        sw_disc_rows = [
            {"category": k, "exhibits": len(v["titles"]),
             "credit_recs": v["credit_recs"], "adoptions": v["adoptions"]}
            for k, v in sorted(sw_by_disc.items(),
                               key=lambda kv: (kv[0] in sw_residual, -len(kv[1]["titles"]), kv[0]))
        ]

        return {
            "total_credit_recs": len(rows),
            "unique_exhibits": len(exhibit_groups),
            "unique_exhibits_raw_ids": len(exhibit_ids),
            # Common Exhibit Titles — distinct unified titles (the canonical
            # grain; 2026-07-09). The headline the KPI card + Trends read.
            "common_titles": len(common_titles),
            "originating_colleges": len(originating_colleges),
            "articulation_colleges": len(articulation_colleges),
            "articulation_college_names": sorted(articulation_colleges),
            "ccc_collaborative": {
                "credit_recs": ccc_credit_recs,
                "unique_exhibits": len(ccc_exhibit_groups),
                "unique_exhibits_raw_ids": len(ccc_exhibit_ids),
                "common_titles": len(ccc_common_titles),
                "adopting_colleges": len(ccc_artic_colleges),
                "college_names": sorted(ccc_artic_colleges),
                # Statewide Exhibits KPI card payload. distinct_credit_recs
                # dedupes (course, credit) per group — unlike credit_recs above,
                # which counts raw CCC rows (the historical row-count metric).
                "category_count": sum(1 for r in sw_disc_rows
                                      if r["category"] not in sw_residual),
                "distinct_credit_recs": sum(r["credit_recs"] for r in sw_disc_rows),
                "rec_adoptions": sum(r["adoptions"] for r in sw_disc_rows),
                "by_category": sw_disc_rows,
                "in_progress": sw_cats.get("in_progress", []) if sw_cats else [],
            },
            "local": {
                "credit_recs": local_credit_recs,
                "unique_exhibits": len(local_exhibit_groups),
                "unique_exhibits_raw_ids": len(exhibit_ids - ccc_exhibit_ids),
                # Local-ONLY common titles (total − CCC), so the card's
                # CCC + Local breakdowns sum to the headline even though a
                # title can carry both statewide and local variants.
                "common_titles": len(common_titles - ccc_common_titles),
            },
            "cpl_type_breakdown": cpl_type_counts,
            "apprenticeship_exhibits": count_apprenticeship_exhibits(rows, cm),
        }

    # ── Fallback: ArticulatedCollegeCourses (no Collaborative Type) ──
    ds = datasets.get("View_ArticulatedCollegeCourses_APIDataset")
    if ds:
        rows = ds["rows"]
        cm = ds["col_map"]

        i_college = cm.get("College", 0)
        i_exhibit = cm.get("ExhibitID", 15)
        i_cpl = cm.get("CPL Type Description", 11)

        exhibit_ids = set()
        colleges = set()
        cpl_type_counts = {}

        for row in rows:
            college = (row[i_college] or "").strip()
            exhibit_id = (row[i_exhibit] or "").strip()
            cpl_type = (row[i_cpl] or "").strip()
            if exhibit_id:
                exhibit_ids.add(exhibit_id)
            if college:
                colleges.add(college)
            if cpl_type:
                cpl_type_counts[cpl_type] = cpl_type_counts.get(cpl_type, 0) + 1

        return {
            "total_credit_recs": len(rows),
            "unique_exhibits": len(exhibit_ids),
            # Fallback dataset carries no credential-identity join — 0 tells
            # merge_exhibit_metrics to fall back to the group/raw count.
            "common_titles": 0,
            "originating_colleges": len(colleges),
            "articulation_colleges": len(colleges),
            "articulation_college_names": sorted(colleges),
            "ccc_collaborative": {
                "credit_recs": 0,
                "unique_exhibits": 0,
                "common_titles": 0,
                "adopting_colleges": 0,
                "college_names": [],
                "category_count": 0,
                "distinct_credit_recs": 0,
                "rec_adoptions": 0,
                "by_category": [],
                "in_progress": [],
            },
            "local": {
                "credit_recs": len(rows),
                "unique_exhibits": len(exhibit_ids),
                "common_titles": 0,
            },
            "cpl_type_breakdown": cpl_type_counts,
        }

    return None


def _parse_credit_distribution(datasets):
    """Parse View_CreditDistributionByCollege for per-college credit metrics.
    Returns a dict with system totals and per-college detail, or None.
    """
    ds = datasets.get("View_CreditDistributionByCollege_APIDataset")
    if not ds:
        return None

    rows = ds["rows"]
    cm = ds["col_map"]

    i_college = cm.get("College", 0)
    i_eligible = cm.get("Eligible Credits", 7)
    i_transcribed = cm.get("Transcribed Credits", 9)
    i_applied = cm.get("Applied Credits", 2)
    i_students = cm.get("Students Awarded", 8)

    total_eligible = 0
    total_transcribed = 0
    total_applied = 0
    total_students = 0
    per_college = []

    for row in rows:
        college = (row[i_college] or "").strip()
        eligible = float(row[i_eligible] or 0)
        transcribed = float(row[i_transcribed] or 0)
        applied = float(row[i_applied] or 0)
        students = int(float(row[i_students] or 0))

        total_eligible += eligible
        total_transcribed += transcribed
        total_applied += applied
        total_students += students

        per_college.append({
            "college": college,
            "eligible_credits": eligible,
            "transcribed_credits": transcribed,
            "applied_credits": applied,
            "students_awarded": students,
        })

    return {
        "colleges": len(per_college),
        "total_eligible_credits": total_eligible,
        "total_transcribed_credits": total_transcribed,
        "total_applied_credits": total_applied,
        "total_students_awarded": total_students,
        "per_college": sorted(per_college, key=lambda x: -x["eligible_credits"]),
    }


def _fmt_int(n):
    """Format an integer with comma separators."""
    return f"{n:,}"


def _statewide_could_adopt_by_sector(art=None):
    """Per program-area count of colleges that already teach an aligned local
    course but have NOT yet adopted (articulated) the statewide credit
    recommendation — the adoption-leverage "untapped adoption" signal. Distinct
    colleges per sector (a college may appear in several sectors), plus the total
    distinct across all sectors. Joins kb/coci_articulations.json
    adoption_leverage → the statewide program-area via
    kb/statewide_exhibit_categories.json (matched on the unified credential
    title). M-ID leverage only (mirrors _build_statewide_prescriptive; C-ID
    leverage deferred). Every leverage college counts: could-adopt is every
    college teaching a course in the M-ID, with no subject-spread gate (Sam,
    2026-12-18). Returns ({sector: n}, n_total) or
    ({}, 0) when inputs are absent. ``art`` replaces the committed
    coci_articulations.json (kb/_identities_rebuild.py measures a planned map)."""
    art_path = os.path.join(SCRIPT_DIR, "kb", "coci_articulations.json")
    cats = _load_statewide_categories()
    if not (cats and (art is not None or os.path.exists(art_path))):
        return {}, 0
    if art is None:
        try:
            with open(art_path, encoding="utf-8") as f:
                art = json.load(f)
        except Exception as e:
            print(f"  could-adopt: failed to load coci_articulations.json ({e})")
            return {}, 0
    titles = cats.get("titles", {}) or {}
    ids = art.get("identities", {}) or {}
    from collections import defaultdict
    bysector = defaultdict(set)
    allcols = set()
    for r in (art.get("articulations") or []):
        if r.get("identity_system") != "M-ID":
            continue
        lev = r.get("adoption_leverage")
        if not isinstance(lev, list) or not lev:
            continue
        # Exact statewide-exhibit title match only (titles are pre-casefolded by
        # _load_statewide_categories) — NOT the fallback bucket, so non-statewide
        # credentials (AP exams, other certs) are correctly excluded.
        sec = titles.get((r.get("unified_title") or "").strip().casefold())
        if not sec:
            continue
        for c in lev:
            c = (c or "").strip()
            if c:
                bysector[sec].add(c); allcols.add(c)
    return {k: len(v) for k, v in bysector.items()}, len(allcols)


def _write_fact_sheet_metrics(kpis, exhibit_data, live_data=None):
    """Emit fact_sheet_metrics.json — the snapshot-tier numbers the public CPL
    Fact Sheet (fact-sheet/) binds for its 5 exhibit/recommendation KPI cards +
    the Statewide Exhibits per-sector table. Sourced from the SAME exhibit_data /
    merged kpis the COBI headline cards use, so the public sheet never diverges
    from COBI. A daily-cron artifact (in the workflow git-add list); the page
    falls back to its baked snapshot if the file is absent. Call AFTER
    merge_exhibit_metrics so the kpi cards carry the final formatted values."""
    if not exhibit_data:
        return
    ccc = exhibit_data.get("ccc_collaborative", {}) or {}
    could, could_total = _statewide_could_adopt_by_sector()

    def _cv(key):
        return str(kpis.get(key, {}).get("value", "") or "")

    def _bd(key, label):
        for b in kpis.get(key, {}).get("breakdowns", []) or []:
            if b.get("label") == label:
                return str(b.get("value", "") or "")
        return ""

    out = {
        "_about": "Snapshot-tier metrics for the public CPL Fact Sheet (fact-sheet/). "
                  "Sourced from the same MAP Custom Reporting Module exhibit data as "
                  "COBI's headline KPI cards, so the two never diverge. Refreshed by "
                  "the daily dashboard cron.",
        "_as_of": (live_data or {}).get("scraped_at") or datetime.now(timezone.utc).isoformat(),
        "credit_recommendations": {
            "total": _cv("credit_recommendations"),
            "ccc": _bd("credit_recommendations", "CCC Collaborative"),
            "local": _bd("credit_recommendations", "Local"),
            "by_type": list(kpis.get("credit_recommendations", {}).get("footnote", []) or []),
        },
        "map_exhibits": {
            "total": _cv("map_exhibits"),
            "ccc": _bd("map_exhibits", "CCC Collaborative"),
            "local": _bd("map_exhibits", "Local"),
            "originating_colleges": _fmt_int(exhibit_data.get("originating_colleges", 0)),
        },
        "statewide_exhibits": {
            "total": _cv("statewide_exhibits")
                     or _fmt_int(ccc.get("common_titles") or ccc.get("unique_exhibits", 0)),
            "program_areas": _bd("statewide_exhibits", "Program Areas") or _fmt_int(ccc.get("category_count", 0)),
            "distinct_credit_recs": _bd("statewide_exhibits", "Credit Recommendations") or _fmt_int(ccc.get("distinct_credit_recs", 0)),
            "adoptions": _bd("statewide_exhibits", "Adoptions") or _fmt_int(ccc.get("rec_adoptions", 0)),
            "adopting_colleges": _bd("statewide_exhibits", "Adopting Colleges") or _fmt_int(ccc.get("adopting_colleges", 0)),
            "by_sector": [
                {"sector": r.get("category", ""), "exhibits": r.get("exhibits", 0),
                 "credit_recs": r.get("credit_recs", 0), "adoptions": r.get("adoptions", 0),
                 "could_adopt": could.get(r.get("category", ""), 0)}
                for r in (ccc.get("by_category") or [])
            ],
            "could_adopt_total": could_total,
            "in_progress": list(ccc.get("in_progress", []) or []),
        },
        "articulating_colleges": {
            "total": _cv("articulation_colleges"),
            "originating": _bd("articulation_colleges", "Originating Colleges"),
            "adopting_ccc": _bd("articulation_colleges", "Adopting CCC Collaborative"),
        },
        "veteran_sprint": {
            "star_colleges": _fmt_int((live_data or {}).get("star_college_count", 0)),
            "basic_training_colleges": _bd("veteran_sprint", "Basic Training Credit"),
        },
    }
    try:
        path = os.path.join(SCRIPT_DIR, "fact_sheet_metrics.json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump(out, f, indent=1, ensure_ascii=False)
        sw = out["statewide_exhibits"]
        print(f"Wrote fact_sheet_metrics.json (statewide {sw['total']} exhibits / "
              f"{len(sw['by_sector'])} sectors, {out['credit_recommendations']['total']} credit recs)")
    except Exception as e:
        print(f"  WARNING: could not write fact_sheet_metrics.json: {e}")


def merge_exhibit_metrics(kpis, exhibit_data):
    """
    Merge exhibit metrics into headline KPIs.
    Updates credit_recommendations and adds MAP Exhibits, CCC Collaborative,
    and Articulating Colleges cards.  Optionally enriches with credit distribution data.
    """
    if not exhibit_data:
        return kpis

    ccc = exhibit_data["ccc_collaborative"]

    # ── 1. Replace/enhance CREDIT RECOMMENDATIONS KPI ──
    kpis["credit_recommendations"] = {
        "value": _fmt_int(exhibit_data["total_credit_recs"]),
        "label": "Credit Recommendations",
        "sub": "Source: MAP Custom Reporting Module",
        "breakdowns": [
            {"label": "CCC Collaborative", "value": _fmt_int(ccc["credit_recs"]),
             "note": "statewide faculty workgroups"},
            {"label": "Local", "value": _fmt_int(exhibit_data["local"]["credit_recs"]),
             "note": "individual college articulations"},
        ],
        "live": True,
    }

    # ── 2. COMMON EXHIBIT TITLES KPI (was "MAP Exhibits", re-grained
    # 2026-07-09 per Sam: "count the common exhibit titles rather than the
    # raw exhibits"). Headline = distinct canonical unified titles; the old
    # issuer/CPL-type group count (2,418-era) stays visible as a breakdown so
    # the collapse reads as the achievement it is. The kpi KEY stays
    # "map_exhibits" — CPL_Data.js + the fact-sheet metrics writer read it by
    # key. Falls back to the group count when the credential-identity join is
    # unavailable (the ArticulatedCollegeCourses fallback dataset).
    common_total = exhibit_data.get("common_titles") or 0
    kpis["map_exhibits"] = {
        "value": _fmt_int(common_total or exhibit_data["unique_exhibits"]),
        "label": "Common Exhibit Titles",
        "sub": (f"from {_fmt_int(exhibit_data.get('unique_exhibits_raw_ids') or exhibit_data['unique_exhibits'])} "
                f"raw MAP exhibits · {_fmt_int(exhibit_data['originating_colleges'])} originating colleges"),
        "breakdowns": [
            {"label": "CCC Collaborative",
             "value": _fmt_int(ccc.get("common_titles") if common_total else ccc["unique_exhibits"]),
             "note": "statewide titles"},
            {"label": "Local",
             "value": _fmt_int(exhibit_data["local"].get("common_titles")
                               if common_total else exhibit_data["local"]["unique_exhibits"]),
             "note": "local-only titles"},
            {"label": "Issuer/type variants", "value": _fmt_int(exhibit_data["unique_exhibits"]),
             "note": "same title split by issuer + CPL type"},
        ],
        "live": True,
    }

    # ── 3. STATEWIDE EXHIBITS KPI — the CCC Collaborative / ASCCC focus card ──
    # The former "CCC Collaborative Adoption" card was CONSOLIDATED into this
    # one (Sam, 2026-06-12): its headline (adopting colleges) is now the
    # "Adopting Colleges" breakdown below; its other two numbers were already
    # here (exhibits = this card's headline) or on the Credit Recommendations
    # card (raw CCC row count). Renders doublewide ("wide") so the
    # per-category rollup gets a 2-column footnote. Skipped when the rollup
    # is absent (fallback dataset has no Collaborative Type column).
    sw_disc = ccc.get("by_category") or []
    if sw_disc:
        fn = ["By program area — common titles · credit recs · adoptions"]
        for r in sw_disc:
            fn.append(f'{r["category"]}: {_fmt_int(r["exhibits"])} · '
                      f'{_fmt_int(r["credit_recs"])} · {_fmt_int(r["adoptions"])}')
        # Workgroups in motion (no articulated exhibits yet), verbatim from
        # the categories JSON — mirrors the statewide CPL page's listing.
        for item in ccc.get("in_progress", []):
            fn.append(f'<em>{item}</em>')
        # Headline re-grained to COMMON TITLES (2026-07-09) — the same
        # statewide credential's issuer/CPL-type variants collapse; the old
        # group count stays as the "Issuer/type variants" breakdown.
        kpis["statewide_exhibits"] = {
            "value": _fmt_int(ccc.get("common_titles") or ccc["unique_exhibits"]),
            "label": "Statewide Exhibits",
            "sub": "CCC Collaborative standards in MAP",
            "breakdowns": [
                {"label": "Program Areas", "value": _fmt_int(ccc.get("category_count", 0)),
                 "note": "statewide workgroup categories"},
                {"label": "Issuer/type variants", "value": _fmt_int(ccc["unique_exhibits"]),
                 "note": "same title split by issuer + CPL type"},
                {"label": "Credit Recommendations", "value": _fmt_int(ccc.get("distinct_credit_recs", 0)),
                 "note": "distinct course recs"},
                {"label": "Adoptions", "value": _fmt_int(ccc.get("rec_adoptions", 0)),
                 "note": "college articulations of those recs"},
                {"label": "Adopting Colleges", "value": _fmt_int(ccc["adopting_colleges"]),
                 "note": "articulating ≥1 statewide exhibit"},
            ],
            "footnote": fn,
            "wide": True,
            "live": True,
        }

    # ── 3c. VETERAN SPRINT — Basic Training Credit = colleges with a JST ──
    # Colleges with ≥1 JST student (Military Credits > 0 in
    # View_StudentAggregatedValues). Every service member with a JST has
    # completed basic training, so "has a JST on file" is how a college
    # qualifies (Sam, 2026-06-12) — replaces the star-college-count stand-in.
    # The MilStudents dataset (ACE-exhibit grain) upgrades this to the true
    # JST-upload universe once it lands in the Custom Reports module.
    mil = exhibit_data.get("college_military_students") or {}
    if mil and "veteran_sprint" in kpis:
        n_jst = sum(1 for v in mil.values() if v)
        for bd in kpis["veteran_sprint"].get("breakdowns", []):
            if bd["label"] == "Basic Training Credit":
                bd["value"] = f"{_fmt_int(n_jst)} Colleges"
                bd["note"] = "≥1 student JST on file"

    # ── 4. ARTICULATING COLLEGES KPI ──
    kpis["articulation_colleges"] = {
        "value": _fmt_int(exhibit_data["articulation_colleges"]),
        "label": "Articulating Colleges",
        "sub": "Colleges with MAP exhibits",
        "breakdowns": [
            {"label": "Originating Colleges", "value": _fmt_int(exhibit_data["originating_colleges"]),
             "note": "created exhibits"},
            {"label": "Adopting CCC Collaborative", "value": _fmt_int(ccc["adopting_colleges"]),
             "note": "statewide exhibits"},
        ],
        "live": True,
    }

    # ── CPL Type breakdown in footnote on Credit Recs card ──
    cpl_types = exhibit_data.get("cpl_type_breakdown", {})
    if cpl_types:
        sorted_types = sorted(cpl_types.items(), key=lambda x: -x[1])
        fn = [f"{name}: {_fmt_int(count)}" for name, count in sorted_types[:5]]
        kpis["credit_recommendations"]["footnote"] = fn

    # The Transcribed card used to carry an "Applied Credits (posted to student
    # records)" row. Applied units are not posted to records (transcribed units
    # are), and the number repeated the Applied units card, so the row is gone
    # (Sam, 2026-12-07; apply_headline_units sets both unit cards).
    kpis["_exhibit_updated"] = exhibit_data.get("generated_at", "")
    kpis["_exhibit_source"] = exhibit_data.get("source_file", "")
    kpis["_exhibit_datasets"] = exhibit_data.get("datasets_found", [])
    return kpis


# ── MAP Articulation Analysis Tables ─────────────────────────────────────

def _load_top_code_lookup():
    """Load MAP TOP Code → (CCC Discipline, CCC SW Sector) mapping from
    TOP_Code_Lookup.xlsx. Returns a dict where each value is itself a dict
    {"discipline": ..., "sector": ...}. Callers that only want the discipline
    can use the .get(code, {}).get("discipline", "Unknown") pattern, but the
    convenience wrapper _top_disc() handles the common case.
    Searches the same locations as the exhibit JSON."""
    for folder in _EXHIBIT_LOCATIONS:
        path = os.path.join(folder, "TOP_Code_Lookup.xlsx")
        if os.path.exists(path):
            break
    else:
        return {}
    try:
        wb = load_workbook(path, data_only=True)
        ws = wb["TOP Code Lookup"]
        lookup = {}
        # Column G (index 6) holds the CCC SW Sector classification.
        for row in ws.iter_rows(min_row=2, max_col=7, values_only=True):
            code = str(row[0]).strip() if row[0] is not None else ""
            disc = str(row[2]).strip() if row[2] else "Unknown"
            # Column D (index 3) is the CCC 4-digit TOP code — the bridge from
            # MAP's own integer TOP id to the COCI TOP codes every other
            # reference file is keyed by (kb/top_cip_map.json, the crosswalk).
            code4 = str(row[3]).strip() if len(row) > 3 and row[3] else ""
            sector = str(row[6]).strip() if len(row) > 6 and row[6] else ""
            if code:
                lookup[code] = {"discipline": disc, "sector": sector, "code4": code4}
        wb.close()
        return lookup
    except Exception as e:
        print(f"  WARNING: Could not load TOP_Code_Lookup.xlsx: {e}")
        return {}


def _top_disc(top_lookup, code, default="Not Mapped"):
    """Convenience: discipline name for a TOP code from _load_top_code_lookup()."""
    entry = top_lookup.get(code)
    if isinstance(entry, dict):
        return entry.get("discipline") or default
    # Backwards-compat: an older flat dict shape
    return entry or default


# ── A credit recommendation that names no course in a discipline ──
# Exam credit (AP, IB, CLEP) is a general education area mapping, never a course
# (docs/kb-notes/reference-ap-credit-ge-area-canonicalization.md). Its Course in
# MAP reads "Cal-GETC Area 5A" or "Local GE Area 3", or names units in place of
# a course ("CPL Units", "Elective Units", "CPL 1"), or the exam itself
# ("AP Credit SLA"). MAP holds no TOP code for such a row, so it used to fall into
# "Not Mapped" beside the real gaps: 338,375 of the 365,810 credit
# recommendations on 2026-12-15, a row that read as a tagging backlog and was not
# one. It has its own row. "Not Mapped" keeps a course with no TOP code and a TOP
# code the lookup does not list. A Course string this pattern does not know stays
# in "Not Mapped", where it is counted and seen.
DISC_NOT_MAPPED = "Not Mapped"
DISC_GE_AREA = "General Education Areas"
NON_DISCIPLINE_ROWS = frozenset((DISC_GE_AREA, DISC_NOT_MAPPED))
_GE_AREA_COURSE_RE = re.compile(
    r"^(cal-?getc|igetc|csu ?ge|local ge)\b"       # a named general education pattern
    r"|\bGE\b|\bgeneral ed"                         # other wording for one ("LACCD GE 5")
    r"|\bunits$|\belective"                         # units in place of a course
    r"|^cpl \d+$"                                   # the placeholder course some colleges use
    r"|^(ap credit|clep) \S+$|^ib ib\w*$",          # the exam itself as the course
    re.I)


def _is_ge_area_course(course):
    """True when a Course names a general education area, units or an exam, not a course."""
    return bool(_GE_AREA_COURSE_RE.search(str(course or "").strip()))


def _row_discipline(top_lookup, top_code, course):
    """The discipline row a credit recommendation sits in: its TOP code's
    discipline; else General Education Areas when its Course is one; else Not Mapped."""
    disc = _top_disc(top_lookup, top_code, default=DISC_NOT_MAPPED)
    if disc != DISC_NOT_MAPPED:
        return disc
    return DISC_GE_AREA if _is_ge_area_course(course) else DISC_NOT_MAPPED


def _disc_rank(disc):
    """Which discipline an exhibit keeps when its rows disagree: a real
    discipline, then General Education Areas, then Not Mapped."""
    if not disc or disc == DISC_NOT_MAPPED:
        return 0
    return 1 if disc == DISC_GE_AREA else 2


def _n_disciplines(names):
    """How many of these row names are disciplines (the two other rows are not)."""
    return len(set(names) - NON_DISCIPLINE_ROWS)


def _top_sector(top_lookup, code, default=""):
    """Convenience: SW sector name for a TOP code from _load_top_code_lookup()."""
    entry = top_lookup.get(code)
    if isinstance(entry, dict):
        return entry.get("sector") or default
    return default


# ── CIP sector (the two-digit CIP family) for an exhibit ────────────────────
# Sam, 2026-09-24: the EACR's "Career Cluster" filter becomes "CIP Sectors",
# with the COMPLETE family list offered rather than only the values present.
# "CIP Sector" is Sam's word for the two-digit CIP family — cip_crosswalk.js
# and college_briefing.js use it for the same level, and this is the third
# surface to, so the vocabulary is read from the same place the TOP to CIP tab
# reads it (cip_crosswalk_data.js `fams`).
#
# The route from an exhibit to a CIP: MAP's integer TOP id → the CCC 4-digit
# TOP code (TOP_Code_Lookup.xlsx column D) → the CIP family that colleges
# actually assigned to programs under that TOP (kb/top_cip_map.json, Sam's
# ruling 2026-09-21: the observed CIP beats the published crosswalk about 3x)
# → the published TOP↔CIP crosswalk only where no college has assigned one.
# Rule 7 reaches every step: a course's only route to a CIP is its TOP code, so
# this is a filter/grouping aid, never a determination.
_CIP_FAMILIES_CACHE = None


def _load_cip_families():
    """Return (by_code4, families).

    by_code4: CCC 4-digit TOP code → {"exact": family or None, "fold": {family: weight}}.
              `exact` is the family colleges assigned under the 4-digit code's
              own 6-digit form (XXXX.00) — MAP's 4-digit TOP IS that code, so it
              wins when observed. `fold` is every 6-digit code under the 4-digit
              prefix, weighted by programs observed (kb/top_cip_map.json), or 1
              per published crosswalk row where the observed map is silent.
              Measured 2026-09-24: the fold alone sent TOP 4930 (AP exams and
              general education) to CIP 32 Basic Skills, because 4930.1x–.8x are
              noncredit programs; 4930.00 itself is 24 Liberal Arts.
    families: the complete two-digit CIP family vocabulary {code: title}.

    Empty on any failure — a missing reference file must degrade to
    today's behaviour (no CIP sector on the card), never abort the daily build."""
    global _CIP_FAMILIES_CACHE
    if _CIP_FAMILIES_CACHE is not None:
        return _CIP_FAMILIES_CACHE
    by_code4, families = {}, {}
    # The vocabulary — the same `fams` the TOP to CIP tab renders.
    fam_path = os.path.join(SCRIPT_DIR, "cip_crosswalk_data.js")
    if os.path.exists(fam_path):
        try:
            with open(fam_path, encoding="utf-8") as f:
                raw = f.read()
            doc = json.loads(raw[raw.index("=") + 1:].strip().rstrip(";"))
            families = {str(k): str(v) for k, v in (doc.get("fams") or {}).items()}
        except Exception as e:
            print(f"  WARNING: could not read CIP families from cip_crosswalk_data.js: {e}")
    if not families:
        csv_path = os.path.join(SCRIPT_DIR, "kb", "reference", "CIPCode2020.csv")
        if os.path.exists(csv_path):
            try:
                import csv as _csv
                with open(csv_path, encoding="utf-8-sig") as f:
                    for r in _csv.DictReader(f):
                        code = (r.get("CIPCode") or "").strip().strip('="')
                        if len(code) == 2:
                            families[code] = (r.get("CIPTitle") or "").strip().rstrip(".").title()
            except Exception as e:
                print(f"  WARNING: could not read CIPCode2020.csv: {e}")
    # Observed TOP → CIP, keyed by the 6-digit COCI TOP; folded to 4 digits.
    obs_path = os.path.join(SCRIPT_DIR, "kb", "top_cip_map.json")
    if os.path.exists(obs_path):
        try:
            with open(obs_path, encoding="utf-8") as f:
                obs = (json.load(f) or {}).get("map") or {}
            for top6, v in obs.items():
                cip = str((v or {}).get("cip") or "")
                if len(cip) < 2:
                    continue
                w = int((v or {}).get("programs") or 1)
                code4 = str(top6)[:4]
                slot = by_code4.setdefault(code4, {"exact": None, "fold": {}})
                slot["fold"][cip[:2]] = slot["fold"].get(cip[:2], 0) + w
                if str(top6).endswith(".00"):
                    slot["exact"] = cip[:2]
        except Exception as e:
            print(f"  WARNING: could not read kb/top_cip_map.json: {e}")
    # The published crosswalk, only for 4-digit TOPs the observed map lacks.
    pub_path = os.path.join(SCRIPT_DIR, "kb", "reference", "topcip_2021_crosswalk.xlsx")
    if os.path.exists(pub_path):
        try:
            wb = load_workbook(pub_path, read_only=True, data_only=True)
            ws = wb.worksheets[0]
            pub = {}
            for row in ws.iter_rows(values_only=True):
                top, cip = (row[0] if row else None), (row[2] if row and len(row) > 2 else None)
                if not isinstance(top, (int, float)) or not isinstance(cip, (int, float)):
                    continue
                code4 = f"{float(top):07.2f}"[:4]
                fam = f"{int(cip) // 10000:02d}"
                pub.setdefault(code4, {})
                pub[code4][fam] = pub[code4].get(fam, 0) + 1
            wb.close()
            for code4, fams in pub.items():
                if code4 not in by_code4:
                    by_code4[code4] = {"exact": None, "fold": fams}
        except Exception as e:
            print(f"  WARNING: could not read topcip_2021_crosswalk.xlsx: {e}")
    _CIP_FAMILIES_CACHE = (by_code4, families)
    return _CIP_FAMILIES_CACHE


def _cip_sector_for_tops(tops, top_lookup, by_code4):
    """Modal two-digit CIP family for a group of MAP TOP ids, "" when none of
    them resolves. Each TOP resolves to ONE family first (its exact XXXX.00
    family when observed, else the programs-weighted modal family under its
    4-digit prefix), then the group takes one vote per TOP; ties break to the
    lowest code for stability."""
    tally = {}
    for t in tops or []:
        entry = top_lookup.get(t)
        code4 = entry.get("code4") if isinstance(entry, dict) else ""
        slot = by_code4.get(code4 or "")
        if not slot:
            continue
        fam = slot.get("exact")
        if not fam and slot.get("fold"):
            fam = sorted(slot["fold"].items(), key=lambda kv: (-kv[1], kv[0]))[0][0]
        if fam:
            tally[fam] = tally.get(fam, 0) + 1
    if not tally:
        return ""
    return sorted(tally.items(), key=lambda kv: (-kv[1], kv[0]))[0][0]


# ── CIP sector from the credential's TITLE ────────────────────────────────
# Sam, 2026-09-25: "We only need the CIP sector on this tab for filter and
# quick categorization. I would be just as happy if you used your own analysis
# from your knowledge to create the sectors yourself." The judgment lives in
# kb/reference/eacr_cip_title_rules.json (exact titles, then ordered patterns,
# first match wins); this code only applies it. The card-level precedence is
# at the call site: title first for Standardized Assessment, TOP first
# otherwise.
_CIP_TITLE_RULES_CACHE = None


def _load_cip_title_rules():
    """Return (titles, rules): {lower-cased title: family} and
    [(compiled pattern, family)]. Empty on any failure, so the TOP route
    answers alone rather than the daily build aborting."""
    global _CIP_TITLE_RULES_CACHE
    if _CIP_TITLE_RULES_CACHE is not None:
        return _CIP_TITLE_RULES_CACHE
    titles, rules = {}, []
    path = os.path.join(SCRIPT_DIR, "kb", "reference", "eacr_cip_title_rules.json")
    try:
        with open(path, encoding="utf-8") as f:
            doc = json.load(f) or {}
        titles = {str(k).strip().lower(): str(v) for k, v in (doc.get("titles") or {}).items()}
        rules = [(re.compile(r[0], re.I), str(r[1])) for r in (doc.get("rules") or [])]
    except Exception as e:
        print(f"  WARNING: EACR CIP title rules unavailable ({e}); CIP sectors read TOP only this run")
        titles, rules = {}, []
    _CIP_TITLE_RULES_CACHE = (titles, rules)
    return _CIP_TITLE_RULES_CACHE


def _cip_sector_for_title(title, title_rules):
    """Two-digit CIP family the title rules give a credential title, or ""."""
    titles, rules = title_rules
    t = str(title or "").strip()
    if t.lower() in titles:
        return titles[t.lower()]
    for rx, fam in rules:
        if rx.search(t):
            return fam
    return ""


# ── Statewide exhibit program-area categories ───────────────────────────
# kb/statewide_exhibit_categories.json maps each statewide (CCC Collaborative)
# exhibit title to the program-area categories listed on
# https://map.rccd.edu/statewidecpl/ (curated; seeded by
# kb/_seed_statewide_categories.py). Drives the Statewide Exhibits KPI card's
# per-category rollup. When the file is absent the card falls back to broad
# TOP-code disciplines (the pre-category behavior).
_STATEWIDE_CATS_CACHE = None


def _load_statewide_categories():
    """Return {titles, patterns, fallback, in_progress} or {} when unavailable.
    Title keys + pattern fragments are casefolded for matching; a leading "^"
    on a pattern fragment anchors it to the start of the title."""
    global _STATEWIDE_CATS_CACHE
    if _STATEWIDE_CATS_CACHE is not None:
        return _STATEWIDE_CATS_CACHE
    path = os.path.join(SCRIPT_DIR, "kb", "statewide_exhibit_categories.json")
    cats = {}
    if os.path.exists(path):
        try:
            with open(path, encoding="utf-8") as f:
                raw = json.load(f)
            cats = {
                "titles": {k.strip().casefold(): v
                           for k, v in (raw.get("titles") or {}).items()},
                "patterns": [(p[0].casefold(), p[1])
                             for p in (raw.get("patterns") or [])],
                "fallback": raw.get("fallback", "Other Statewide"),
                "in_progress": raw.get("in_progress") or [],
            }
        except Exception as e:
            print(f"  WARNING: could not load statewide_exhibit_categories.json: {e}")
            cats = {}
    _STATEWIDE_CATS_CACHE = cats
    return cats


# ── College-name rules for the adoption payload (sandbox + duplicate spellings) ──
# Sam, 2026-08-17: "CAlbright, etc. should only be in once and CAMAP can be left
# out altogether—it's our sandbox."
#
# BOTH rules are applied at BUILD time rather than in the tab, because the column
# that reaches a college by email is an export, not a screen — the card counts,
# the College filter, the Excel/JSON/Word exports and any future view all have to
# inherit one answer. Keyed on map_colleges.entity_kind (the classifier that
# already existed) rather than on a hardcoded name, via a committed snapshot so
# the build needs no network. See kb/reference/map_college_roster_rules.json.
_ROSTER_RULES_CACHE = None


def _load_map_roster_rules():
    """Return (sandbox_names:set, fold_map:dict). Empty on any failure — a
    missing reference file must degrade to today's behaviour, never abort the
    daily build."""
    global _ROSTER_RULES_CACHE
    if _ROSTER_RULES_CACHE is not None:
        return _ROSTER_RULES_CACHE
    path = os.path.join(SCRIPT_DIR, "kb", "reference", "map_college_roster_rules.json")
    sandbox, fold = set(), {}
    if os.path.exists(path):
        try:
            with open(path, encoding="utf-8") as f:
                raw = json.load(f)
            sandbox = {n.strip() for n in ((raw.get("sandbox") or {}).get("names") or []) if n.strip()}
            fold = {k.strip(): v.strip()
                    for k, v in ((raw.get("fold") or {}).get("map") or {}).items()
                    if k.strip() and v.strip()}
        except Exception as e:
            print(f"  WARNING: could not load map_college_roster_rules.json: {e}")
            sandbox, fold = set(), {}
    _ROSTER_RULES_CACHE = (sandbox, fold)
    return _ROSTER_RULES_CACHE


def _canon_college(name, sandbox, fold):
    """Canonical column identity for a college name, or "" if it must not appear.

    "" means DROP — the caller must test for it, because a sandbox org counted as
    an adopter inflates a public statewide card (CA MAP INITIATIVE COLLEGE was
    publishing 7 adopters on California Real Estate Broker License where the true
    count is 6)."""
    n = (name or "").strip()
    if not n or n in sandbox:
        return ""
    return fold.get(n, n)


def _median(values):
    """Median of a list of floats, 0.0 when empty. Median rather than mean
    because a single college that articulated an unusually deep set would drag a
    mean upward and the figure is shown to other colleges as "what peers get"."""
    vals = sorted(v for v in values if v is not None)
    if not vals:
        return 0.0
    mid = len(vals) // 2
    if len(vals) % 2:
        return round(vals[mid], 2)
    return round((vals[mid - 1] + vals[mid]) / 2.0, 2)


def _rec_units(credit_text):
    """Leading unit count in a credit-recommendation string ("3 hours in Child
    Growth" → 3.0), else 0.0. Every one of the 7,030 recommendation lines in the
    live payload parses with this rule, so a 0.0 means genuinely unusual text and
    not a missing case."""
    m = re.search(r"(\d+(?:\.\d+)?)", credit_text or "")
    if not m:
        return 0.0
    try:
        return float(m.group(1))
    except ValueError:
        return 0.0


def _statewide_category(title, cats):
    """Program-area category for a statewide exhibit title: exact
    (case-insensitive) match first, then the ordered pattern rules (future
    titles not yet seeded), else the fallback bucket."""
    key = (title or "").strip().casefold()
    hit = cats["titles"].get(key)
    if hit:
        return hit
    for frag, cat in cats["patterns"]:
        if frag.startswith("^"):
            if key.startswith(frag[1:]):
                return cat
        elif frag in key:
            return cat
    return cats["fallback"]


# ── Credential identity layer (kb/unified_titles.json + kb/credentials.json) ──
# Loaded once per pipeline run and shared by _parse_exhibits() (MAP Exhibits
# KPI) + _build_statewide_adoption() (EACR table) so both group exhibits on
# the same key. See docs/exhibit_unification_vision.md §6.1.
_CREDENTIAL_KB_CACHE = None


def _load_credential_kb():
    """Return (unified_lookup, issuer_pick).

    unified_lookup: raw_title → {unified_title, confidence_title, quality_flag, …}
                    Keyed by both the exact KB key (un-stripped, as the classifier
                    stored it) AND the stripped variant — the EACR generators
                    historically `.strip()` raw titles, so the stripped key
                    catches whitespace-variant cache hits the classifier
                    persisted under their raw MAP form.
    issuer_pick:    unified_title → highest-confidence credential record.
                    Vision §6.1's per-row issuer disambiguation (ICC vs NFPA
                    Fire Inspector I) requires row-level context not present
                    in MAP today; until then, the deterministic-pick keeps
                    all raw rows for a unified_title on the same card.
    """
    global _CREDENTIAL_KB_CACHE
    if _CREDENTIAL_KB_CACHE is not None:
        return _CREDENTIAL_KB_CACHE

    ut_path = os.path.join(SCRIPT_DIR, "kb", "unified_titles.json")
    cr_path = os.path.join(SCRIPT_DIR, "kb", "credentials.json")
    if not (os.path.exists(ut_path) and os.path.exists(cr_path)):
        print("  WARNING: kb/unified_titles.json or kb/credentials.json missing; "
              "EACR will fall back to raw-title grouping.")
        _CREDENTIAL_KB_CACHE = ({}, {})
        return _CREDENTIAL_KB_CACHE

    try:
        with open(ut_path, encoding="utf-8") as f:
            ut_raw = json.load(f)
        with open(cr_path, encoding="utf-8") as f:
            cr_raw = json.load(f)
    except Exception as e:
        print(f"  WARNING: failed to load credential KB: {e}")
        _CREDENTIAL_KB_CACHE = ({}, {})
        return _CREDENTIAL_KB_CACHE

    unified_lookup = {}
    for raw_key, entry in ut_raw.items():
        unified_lookup[raw_key] = entry
        stripped = raw_key.strip()
        if stripped and stripped != raw_key and stripped not in unified_lookup:
            unified_lookup[stripped] = entry

    issuer_pick = {}
    for ut, records in cr_raw.items():
        if not records:
            continue
        best = sorted(
            records,
            key=lambda r: (-(r.get("confidence_issuer") or 0.0),
                           r.get("issuing_agency") or ""),
        )[0]
        issuer_pick[ut] = best

    print(f"  Credential KB loaded: {len(ut_raw):,} raw→unified entries, "
          f"{len(cr_raw):,} unified→issuer entries")
    _CREDENTIAL_KB_CACHE = (unified_lookup, issuer_pick)
    return _CREDENTIAL_KB_CACHE


def _classify_exhibit(raw_title, unified_lookup=None, issuer_pick=None):
    """Return a dict describing this raw_title's place in the credential layer.

    Returned keys:
      unified_title, issuing_agency, training_agency,
      confidence_title, confidence_issuer, quality_flag, is_classified.

    For unclassified raw titles (no KB entry), `unified_title` falls back to
    `raw_title.strip()` so the row still has a group key — this preserves
    EACR coverage even before the classifier has seen a title.
    """
    if unified_lookup is None or issuer_pick is None:
        unified_lookup, issuer_pick = _load_credential_kb()

    # Exact match (preserves whitespace as classifier stored it) → stripped fallback.
    entry = unified_lookup.get(raw_title)
    if entry is None:
        stripped = (raw_title or "").strip()
        if stripped:
            entry = unified_lookup.get(stripped)

    if entry is None:
        # Unclassified — keep raw title (stripped) as the group key.
        return {
            "unified_title": (raw_title or "").strip(),
            "issuing_agency": "",
            "training_agency": "",
            "confidence_title": 0.0,
            "confidence_issuer": 0.0,
            "quality_flag": "",
            "is_classified": False,
        }

    ut = entry.get("unified_title") or (raw_title or "").strip()
    conf_t = float(entry.get("confidence_title") or 0.0)
    qflag = entry.get("quality_flag") or ""

    issuer_rec = issuer_pick.get(ut)
    if issuer_rec:
        return {
            "unified_title": ut,
            "issuing_agency": issuer_rec.get("issuing_agency") or "",
            "training_agency": issuer_rec.get("training_agency") or "",
            "confidence_title": conf_t,
            "confidence_issuer": float(issuer_rec.get("confidence_issuer") or 0.0),
            "quality_flag": qflag,
            "is_classified": True,
        }

    # KB has unified_title but no credentials.json record yet.
    return {
        "unified_title": ut,
        "issuing_agency": "",
        "training_agency": "",
        "confidence_title": conf_t,
        "confidence_issuer": 0.0,
        "quality_flag": qflag,
        "is_classified": True,
    }



# ── Students and units beside the CPL Analytics tables (Sam, 2026-12-10, "t7") ──
# Each analytics card leads with Applied (Students / Units / Per student) and
# Transcribed (Students / Units / Per student), then its articulation columns.
# The only student source is View_StudentAggregatedValues_APIDataset: one row
# per student and college, so a student is counted once per college, which is
# how MAP's dash feed counts. NEVER a map_student_credit sum (it double-counts
# credit recs, 438,113 against 295,093 applied units on 2026-12-07).
#
# The student record carries College, CPL Type Description and CPL Mode of
# Learning. It carries no exhibit, collaborative type, discipline or course:
# the exhibit, discipline and collaborative cards read map_student_credit instead
# (_build_exhibit_student_groups, below), each with its own total; Unified Course
# still shows "Not on file yet". Potential students stay in (the feed counts them); test
# students and test colleges do not.
#
# Privacy: this repo and the page are PUBLIC. Suppression happens here, before
# any HTML is written: a cell under STUDENT_CELL_K students reads "<10" and its
# units read a dash, and when only one cell in a column is that small, the next
# smallest is hidden too so it cannot be worked out from the total.
STUDENT_CELL_K = 10
STUDENT_MULTI_TYPE = "More than one type"
STUDENT_MULTI_MODE = "More than one mode"
STUDENT_NOT_RECORDED = "Not recorded"
STUDENT_NOT_ON_FILE = "Not on file yet"


def _student_yes(v):
    return str(v if v is not None else "").strip().lower() in ("yes", "true", "1")


def _student_float(v):
    try:
        return float(str(v if v is not None else "").replace(",", "").strip() or 0)
    except ValueError:
        return 0.0


def _student_split(v):
    """MAP joins several values with ' | '. Empty means not recorded."""
    return {p.strip() for p in str(v or "").split("|") if p.strip()}


_MODE_CODE_RE = re.compile(r"\(([A-Z])\)\s*$")


def _mode_code(label):
    """'Self-study, exam preparation, other (S)' -> 'S'; a bare code stays itself."""
    s = str(label or "").strip()
    m = _MODE_CODE_RE.search(s)
    return m.group(1) if m else s


def _student_agg():
    return {"students": 0, "app_stu": 0, "app": 0.0, "tr_stu": 0, "tr": 0.0}


def _student_add(a, s):
    a["students"] += 1
    if s["app"] > 0:
        a["app_stu"] += 1
        a["app"] += s["app"]
    if s["tr"] > 0:
        a["tr_stu"] += 1
        a["tr"] += s["tr"]


def _build_student_breakdowns(data):
    """Aggregate View_StudentAggregatedValues_APIDataset into the student
    columns of the CPL Analytics cards.

    Returns {"all", "by_type", "by_mode", "by_college", "generated_at"} with raw
    (unsuppressed) aggregates, or None when the view is missing, repeated or
    lacks a column we read by name. Callers suppress with
    _suppress_student_rows before rendering.
    """
    ds = None
    for report in data or []:
        if report.get("viewName") == "View_StudentAggregatedValues_APIDataset" and report.get("columnValue"):
            if ds is not None:
                # A repeated viewName cannot identify a dataset (2026-09-10): read neither.
                print("  WARNING: student columns skipped — View_StudentAggregatedValues_APIDataset appears twice.")
                return None
            ds = report
    if not ds:
        return None
    cm = {c: i for i, c in enumerate(ds.get("columnName", []))}
    need = ("College", "MAP Internal StudentID", "Applied Credits", "Transcribed Credits")
    if any(cm.get(n) is None for n in need):
        print("  WARNING: student columns skipped — the student view lacks one of "
              + ", ".join(need) + " under the names we read.")
        return None
    i_col, i_sid = cm["College"], cm["MAP Internal StudentID"]
    i_app, i_tr = cm["Applied Credits"], cm["Transcribed Credits"]
    i_type = cm.get("CPL Type Description")
    i_mode = cm.get("CPL Mode of Learning")
    i_test = cm.get("Test Student")

    people = {}
    for row in ds["columnValue"]:
        college = str(row[i_col] or "").strip()
        if not college or college in _TEST_COLLEGES:
            continue
        if i_test is not None and _student_yes(row[i_test]):
            continue
        sid = str(row[i_sid] or "").strip()
        key = (college, sid) if sid else (college, id(row))
        s = people.get(key)
        if s is None:
            s = people[key] = {"college": college, "app": 0.0, "tr": 0.0,
                               "types": set(), "modes": set()}
        s["app"] += _student_float(row[i_app])
        s["tr"] += _student_float(row[i_tr])
        if i_type is not None:
            s["types"] |= _student_split(row[i_type])
        if i_mode is not None:
            s["modes"] |= {_mode_code(m) for m in _student_split(row[i_mode])}

    out = {"all": _student_agg(), "by_type": {}, "by_mode": {}, "by_college": {},
           "generated_at": ds.get("generatedAt", "")}
    for s in people.values():
        _student_add(out["all"], s)
        _student_add(out["by_college"].setdefault(s["college"], _student_agg()), s)
        t = (STUDENT_NOT_RECORDED if not s["types"] else
             next(iter(s["types"])) if len(s["types"]) == 1 else STUDENT_MULTI_TYPE)
        _student_add(out["by_type"].setdefault(t, _student_agg()), s)
        m = (STUDENT_NOT_RECORDED if not s["modes"] else
             next(iter(s["modes"])) if len(s["modes"]) == 1 else STUDENT_MULTI_MODE)
        _student_add(out["by_mode"].setdefault(m, _student_agg()), s)
    print(f"  Student columns: {out['all']['students']:,} students, "
          f"{out['all']['app']:,.2f} applied units, {out['all']['tr']:,.2f} transcribed units")
    return out


def _suppress_student_rows(rows, k=STUDENT_CELL_K):
    """Mark each row's applied and transcribed cells for k-suppression, in place.

    rows: list of aggregate dicts (one table column set). A cell with 1..k-1
    students is 'small'. When exactly one cell in a column is small, the next
    smallest cell in that column is hidden too ('comp'), so the total cannot
    give the small one away. Rows of None are skipped.
    """
    live = [r for r in rows if r]
    for kind in ("app", "tr"):
        stu, flag = kind + "_stu", "h_" + kind
        for r in live:
            r[flag] = None
        small = [r for r in live if 0 < r[stu] < k]
        for r in small:
            r[flag] = "small"
        if len(small) == 1:
            rest = sorted((r for r in live if r[stu] >= k), key=lambda r: r[stu])
            if rest:
                rest[0][flag] = "comp"
    return rows


def _student_cells(a):
    """Six display strings: applied students, units, per student; transcribed
    students, units, per student. Suppression flags from _suppress_student_rows."""
    out = []
    for kind in ("app", "tr"):
        n, units, flag = a[kind + "_stu"], a[kind], a.get("h_" + kind)
        if flag == "small":
            out += ["&lt;10", "—", "—"]
        elif flag == "comp":
            out += ["—", "—", "—"]
        elif n == 0:
            out += ["0", "—", "—"]
        else:
            out += [f"{n:,}", f"{units:,.0f}", f"{units / n:,.1f}"]
    return out


def _student_xlsx(a):
    """The same six cells for the Excel export: numbers where shown, text where suppressed."""
    out = []
    for kind in ("app", "tr"):
        n, units, flag = a[kind + "_stu"], a[kind], a.get("h_" + kind)
        if flag == "small":
            out += ["<10", None, None]
        elif flag == "comp" or n == 0:
            out += [None if flag == "comp" else 0, None, None]
        else:
            out += [n, round(units, 2), round(units / n, 1)]
    return out


# ── Students by exhibit, discipline and collaborative type (Sam, 2026-12-11, S795) ──
# The student view above carries no exhibit, so those cards read from
# map_student_credit, which holds student x college x exhibit, loaded nightly.
# The same rules as the Sierra credit-source tables
# (kb/supabase_map_college_credit_sources.sql): applied counts only at
# 'Applied to CPL Plan', transcribed at every status. A student is one person at
# one college. Discipline and collaborative type: a student whose units sit in
# one group counts there, in several groups "More than one ...", so the rows add
# to the card's total. Top 50: a student counts under every exhibit they hold,
# and the card has no total row. Credit for Basic Military Service (exhibit id
# 'Default Credit' or blank) is its own row. This table's totals do not tie to
# the student view's (375,729 against 314,793 applied units, S795), so these
# cards name their source and carry their own total. A reviewer-only table on a
# public page: only k-suppressed aggregates leave this function's callers.
STUDENT_CREDIT_TABLE = "map_student_credit"
STUDENT_BMS = "Credit for Basic Military Service"
STUDENT_MULTI_DISC = "More than one discipline"
STUDENT_MULTI_COLLAB = "More than one type"
STUDENT_NO_EXHIBIT_INFO = "Exhibit not in the articulation file"
STUDENT_APPLIED_STATUS = "Applied to CPL Plan"


def fetch_student_credit_rows():
    """map_student_credit rows that carry applied or transcribed units, or None.

    Service key, read-only, Range-paginated, soft: no key or any error gives None
    and the cards keep "Not on file yet". STUDENT_CREDIT_FILE (a JSON list)
    stands in for tests."""
    path = os.environ.get("STUDENT_CREDIT_FILE")
    if path:
        try:
            with open(path, encoding="utf-8") as f:
                return json.load(f)
        except (OSError, ValueError) as e:
            print(f"  student credit: {path} not read ({e})")
            return None
    key = os.environ.get("SUPABASE_SERVICE_KEY")
    if not key:
        return None
    base = os.environ.get("SUPABASE_URL", "https://hvuwhnbuahrtptokpqfh.supabase.co").rstrip("/")
    q = ("select=college_id,student_key,exhibit_id,cpl_status_plan,applied_credits,transcribed_credits"
         "&or=(and(cpl_status_plan.eq.Applied%20to%20CPL%20Plan,applied_credits.gt.0),transcribed_credits.gt.0)"
         "&order=source_row_id.asc")
    out, page = [], 1000
    try:
        while True:
            req = urllib.request.Request(
                f"{base}/rest/v1/{STUDENT_CREDIT_TABLE}?{q}",
                headers={"apikey": key, "Authorization": f"Bearer {key}", "Accept": "application/json",
                         "Range-Unit": "items", "Range": f"{len(out)}-{len(out) + page - 1}"})
            with urllib.request.urlopen(req, timeout=60) as r:
                got = json.loads(r.read() or b"[]")
            out += got
            if len(got) < page:
                break
            if len(out) > 2_000_000:
                raise RuntimeError("more rows than the table holds")
    except Exception as e:
        print(f"  student credit: {STUDENT_CREDIT_TABLE} not read ({type(e).__name__}); cards stay Not on file yet")
        return None
    print(f"  student credit: {len(out):,} rows with units from {STUDENT_CREDIT_TABLE}")
    return out


def _build_exhibit_student_groups(credit_rows, exhibit_info):
    """Aggregate map_student_credit rows for the exhibit, discipline and
    collaborative cards. exhibit_info: {exhibit_id: {"title", "disc", "collab"}}
    from the articulation file. Returns raw (unsuppressed) aggregates, or None."""
    if not credit_rows:
        return None
    people = {}
    for r in credit_rows:
        if not isinstance(r, dict) or r.get("college_id") in (None, 0) or r.get("student_key") is None:
            continue
        app = _student_float(r.get("applied_credits")) if r.get("cpl_status_plan") == STUDENT_APPLIED_STATUS else 0.0
        tr = _student_float(r.get("transcribed_credits"))
        if app <= 0 and tr <= 0:
            continue
        eid = str(r.get("exhibit_id") or "").strip()
        if eid in ("", "Default Credit"):
            info = {"title": None, "disc": STUDENT_BMS, "collab": STUDENT_BMS}
        else:
            info = exhibit_info.get(eid) or {"title": None, "disc": STUDENT_NO_EXHIBIT_INFO,
                                             "collab": STUDENT_NO_EXHIBIT_INFO}
        key = (r["college_id"], r["student_key"])
        s = people.get(key)
        if s is None:
            s = people[key] = {"app": 0.0, "tr": 0.0, "discs": {}, "collabs": {}, "titles": {}}
        s["app"] += app
        s["tr"] += tr
        for k, name in (("discs", info["disc"]), ("collabs", info["collab"]), ("titles", info["title"])):
            if name:
                v = s[k].setdefault(name, [0.0, 0.0])
                v[0] += app
                v[1] += tr
    if not people:
        return None
    out = {"all": _student_agg(), "by_discipline": {}, "by_collab": {}, "by_title": {},
           "source": STUDENT_CREDIT_TABLE}
    for s in people.values():
        _student_add(out["all"], s)
        for k, dest, multi in (("discs", "by_discipline", STUDENT_MULTI_DISC),
                               ("collabs", "by_collab", STUDENT_MULTI_COLLAB)):
            g = next(iter(s[k])) if len(s[k]) == 1 else multi
            _student_add(out[dest].setdefault(g, _student_agg()), s)
        for t, (app, tr) in s["titles"].items():
            _student_add(out["by_title"].setdefault(t, _student_agg()), {"app": app, "tr": tr})
    a = out["all"]
    print(f"  Student credit by exhibit: {a['students']:,} students, {a['app']:,.2f} applied units, "
          f"{a['tr']:,.2f} transcribed units, {len(out['by_title']):,} exhibit titles")
    return out


def _college_gap_note(rows_sum, total_recs, no_college):
    """The College card's footnote on why its rows add to less than the statewide
    total, or "" when they add up. Every figure comes from the tables: the rows'
    sum, the total, and the credit recommendations with a blank Articulation
    College (no_college, keyed by collaborative category)."""
    gap = total_recs - rows_sum
    if not gap:
        return ""
    blank = sum((no_college or {}).values())
    if blank == gap:
        ccc = (no_college or {}).get("CCC Collaborative", 0)
        of_ccc = f", {ccc:,} of them on CCC Collaborative exhibits" if ccc else ""
        return (f"The college rows add to {rows_sum:,}. The other {gap:,} of the {total_recs:,} "
                f"statewide credit recommendations name no articulation college in MAP: they sit "
                f"on exhibits no college has adopted yet{of_ccc}, so no college row holds them.")
    named = f"{blank:,} name no articulation college, and " if blank else ""
    return (f"The credit recommendation rows add to {rows_sum:,}, not the {total_recs:,} "
            f"statewide used for Share; {named}the source does not say where the other "
            f"{gap - blank:,} sit.")


def build_exhibit_analysis_tables(exhibit_data):
    """
    Compute analysis tables from the combined CustomReport JSON.
    Uses View_ArticulatedMAPExhibits as the primary data source.
    Returns a dict of analysis tables ready for dashboard rendering.
    """
    if not exhibit_data or not EXHIBIT_FILE:
        return None

    try:
        with open(EXHIBIT_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception:
        return None

    # Find the ArticulatedMAPExhibits dataset (preferred)
    ds = None
    for report in data:
        if report.get("viewName") == "View_ArticulatedMAPExhibits_APIDataset":
            ds = report
            break
    if not ds:
        return None

    rows = ds["columnValue"]
    cm = {c: i for i, c in enumerate(ds.get("columnName", []))}
    top_lookup = _load_top_code_lookup()

    i_college = cm.get("College", 0)
    i_exhibit = cm.get("ExhibitID", 1)
    i_title = cm.get("Exhibit Title", 2)
    i_artic = cm.get("Articulation College", 4)
    i_course = cm.get("Course", 5)
    i_collab = cm.get("Collaborative Type", 7)
    i_top = cm.get("TOP Code", 8)
    i_cid = cm.get("CID Number", 9)
    i_mol = cm.get("CPL Mode of Learning", 11)
    i_cpl = cm.get("CPL Type Description", 13)

    from collections import defaultdict

    # ── By College ──
    by_college = defaultdict(lambda: {"recs": 0, "exhibits": set(), "disciplines": set(),
                                      "ccc": 0, "industry": 0})
    # ── By Discipline ──
    by_disc = defaultdict(lambda: {"recs": 0, "exhibits": set(), "courses": set(),
                                   "colleges": set(), "ccc": 0})
    # ── By CPL Type ──
    by_cpl = defaultdict(lambda: {"recs": 0, "exhibits": set(), "colleges": set()})
    # ── By Mode of Learning ──
    by_mol = defaultdict(lambda: {"recs": 0, "exhibits": set(), "colleges": set()})
    # ── Top Exhibits ──
    by_exhibit_title = defaultdict(lambda: {"recs": 0, "courses": set(), "colleges": set(),
                                            "cpl_type": "", "disc": ""})
    # ── Collaborative Analysis ──
    by_collab = defaultdict(lambda: {"recs": 0, "exhibits": set(), "colleges": set(),
                                     "disciplines": set()})
    # ── Per-College Per-Discipline Detail (powers the College Activity discipline filter) ──
    by_college_disc = defaultdict(lambda: defaultdict(lambda: {"recs": 0, "exhibits": set()}))

    total_recs = len(rows)
    no_college = defaultdict(int)       # blank Articulation College, by collaborative category
    no_college_src = defaultdict(int)   # ... and by the row's own College field
    exhibit_info = {}                   # exhibit id -> title, disc, collab (student columns)
    # What the two rows that are not disciplines hold, so the card can say it in counts.
    ge_exam_recs = 0                    # General Education Areas rows that are standardized exams
    not_mapped_no_top = 0               # Not Mapped: a course with no TOP code
    not_mapped_unlisted = defaultdict(int)   # Not Mapped: a TOP code the lookup does not list -> rows

    for row in rows:
        college = (row[i_college] or "").strip()
        eid = (row[i_exhibit] or "").strip()
        title = (row[i_title] or "").strip()
        artic = (row[i_artic] or "").strip()
        course = (row[i_course] or "").strip()
        collab = (row[i_collab] or "").strip()
        top_code = (row[i_top] or "").strip()
        mol = (row[i_mol] or "").strip() or "Unknown"
        cpl = (row[i_cpl] or "").strip() or "Other"

        disc = _row_discipline(top_lookup, top_code, course)
        if disc == DISC_GE_AREA:
            if cpl == "Standardized Assessment":
                ge_exam_recs += 1
        elif disc == DISC_NOT_MAPPED:
            if top_code:
                not_mapped_unlisted[top_code] += 1
            else:
                not_mapped_no_top += 1
        is_ccc = "CCC" in collab
        is_industry = cpl == "Industry Certification"

        # Collaborative category
        if is_ccc:
            collab_cat = "CCC Collaborative"
        elif collab in ("", "Other"):
            collab_cat = "Local"
        else:
            collab_cat = "Industry/Other"

        # By College. A row with a blank Articulation College is a credit
        # recommendation on an exhibit that no college has articulated (adopted)
        # yet: it counts in the statewide total but in no college row
        # (tests/statewide_kpi_test.py rule 2; tests/dash_path_to_2030_test.py).
        if not artic:
            no_college[collab_cat] += 1
            if college:
                no_college_src[college] += 1
        if artic:
            c = by_college[artic]
            c["recs"] += 1
            c["exhibits"].add(eid)
            c["disciplines"].add(disc)
            if is_ccc: c["ccc"] += 1
            if is_industry: c["industry"] += 1

            # Per-college per-discipline
            cd = by_college_disc[artic][disc]
            cd["recs"] += 1
            cd["exhibits"].add(eid)

        # By Discipline
        d = by_disc[disc]
        d["recs"] += 1
        d["exhibits"].add(eid)
        d["courses"].add(course)
        d["colleges"].add(artic)
        if is_ccc: d["ccc"] += 1

        # By CPL Type
        t = by_cpl[cpl]
        t["recs"] += 1
        t["exhibits"].add(eid)
        t["colleges"].add(artic)

        # By Mode of Learning
        m = by_mol[mol]
        m["recs"] += 1
        m["exhibits"].add(eid)
        m["colleges"].add(artic)

        # Exhibit id -> title, discipline, collaborative category for the
        # student-by-exhibit columns (the first mapped discipline wins, as in Top Exhibits)
        if eid:
            ei = exhibit_info.setdefault(eid, {"title": title or None, "disc": disc, "collab": collab_cat})
            if _disc_rank(disc) > _disc_rank(ei["disc"]):
                ei["disc"] = disc
            if not ei["title"] and title:
                ei["title"] = title

        # Top Exhibits
        e = by_exhibit_title[title]
        e["recs"] += 1
        e["courses"].add(course)
        e["colleges"].add(artic)
        if not e["cpl_type"]: e["cpl_type"] = cpl
        if not e["disc"] or _disc_rank(disc) > _disc_rank(e["disc"]): e["disc"] = disc

        # Collaborative
        cc = by_collab[collab_cat]
        cc["recs"] += 1
        cc["exhibits"].add(eid)
        cc["colleges"].add(artic)
        cc["disciplines"].add(disc)

    # ── Serialize to JSON-friendly format ──
    def pct(n): return round(n / total_recs * 100, 1) if total_recs else 0

    tables = {
        "by_college": sorted([
            {"college": k, "credit_recs": v["recs"], "exhibits": len(v["exhibits"]),
             "disciplines": _n_disciplines(v["disciplines"]), "ccc_collaborative": v["ccc"],
             "industry_certs": v["industry"], "pct": pct(v["recs"])}
            for k, v in by_college.items()
        ], key=lambda x: -x["credit_recs"]),

        "by_discipline": sorted([
            {"discipline": k, "credit_recs": v["recs"], "exhibits": len(v["exhibits"]),
             "courses": len(v["courses"]), "colleges": len(v["colleges"]),
             "ccc_collaborative": v["ccc"], "pct": pct(v["recs"])}
            for k, v in by_disc.items()
        ], key=lambda x: -x["credit_recs"]),

        "by_cpl_type": sorted([
            {"cpl_type": k, "credit_recs": v["recs"], "exhibits": len(v["exhibits"]),
             "colleges": len(v["colleges"]), "pct": pct(v["recs"])}
            for k, v in by_cpl.items()
        ], key=lambda x: -x["credit_recs"]),

        "by_mode_of_learning": sorted([
            {"mode": k, "credit_recs": v["recs"], "exhibits": len(v["exhibits"]),
             "colleges": len(v["colleges"]), "pct": pct(v["recs"])}
            for k, v in by_mol.items()
        ], key=lambda x: -x["credit_recs"]),

        "top_exhibits": sorted([
            {"title": k, "credit_recs": v["recs"], "courses": len(v["courses"]),
             "colleges": len(v["colleges"]), "cpl_type": v["cpl_type"], "discipline": v["disc"]}
            for k, v in by_exhibit_title.items()
        ], key=lambda x: -x["credit_recs"])[:50],

        "collaborative_analysis": sorted([
            {"category": k, "credit_recs": v["recs"], "exhibits": len(v["exhibits"]),
             "colleges": len(v["colleges"]), "disciplines": _n_disciplines(v["disciplines"]),
             "pct": pct(v["recs"])}
            for k, v in by_collab.items()
        ], key=lambda x: -x["credit_recs"]),

        "college_discipline_detail": {
            college: {
                disc: {"recs": d["recs"], "exhibits": len(d["exhibits"])}
                for disc, d in disc_map.items()
            }
            for college, disc_map in by_college_disc.items()
        },

        "total_credit_recs": total_recs,
        # Credit recommendations with no Articulation College: the statewide total
        # less the college rows. Keyed by collaborative category.
        "no_college_recs": dict(no_college),
        # The two discipline-card rows that are not disciplines, in counts.
        "discipline_other_rows": {
            "ge_area_recs": by_disc[DISC_GE_AREA]["recs"] if DISC_GE_AREA in by_disc else 0,
            "ge_area_exam_recs": ge_exam_recs,
            "not_mapped_recs": by_disc[DISC_NOT_MAPPED]["recs"] if DISC_NOT_MAPPED in by_disc else 0,
            "not_mapped_no_top": not_mapped_no_top,
            "not_mapped_unlisted_top": sum(not_mapped_unlisted.values()),
            "not_mapped_unlisted_codes": len(not_mapped_unlisted),
        },
        "generated_at": exhibit_data.get("generated_at", ""),
    }

    # ── Statewide Exhibit Adoption Analysis ──
    # Cross-reference CCC Collaborative exhibits with College Courses to find potential adopters
    statewide_adoption = _build_statewide_adoption(data, rows, cm)
    if statewide_adoption:
        tables["statewide_adoption"] = statewide_adoption

    # ── Articulations by Unified Course (course-identity layer) ──
    # Collapses the same course across colleges into one row via the coci
    # identity layer; surfaces cross-college adoption leverage.
    articulations_by_course = _build_articulations_by_course()
    if articulations_by_course:
        tables["articulations_by_course"] = articulations_by_course

    # ── Students and units beside the articulation columns (t7, 2026-12-10) ──
    students = _build_student_breakdowns(data)
    if students:
        tables["students"] = students
    by_exhibit = _build_exhibit_student_groups(fetch_student_credit_rows(), exhibit_info)
    if by_exhibit:
        tables["exhibit_students"] = by_exhibit

    print(f"  Built exhibit analysis tables: {len(tables['by_college'])} colleges, "
          f"{_n_disciplines(r['discipline'] for r in tables['by_discipline'])} disciplines, "
          f"{len(tables['by_cpl_type'])} CPL types, "
          f"{len(tables['by_mode_of_learning'])} modes, {len(tables['top_exhibits'])} top exhibits"
          + (f", {len(statewide_adoption)} statewide exhibits" if statewide_adoption else ""))
    _o = tables["discipline_other_rows"]
    print(f"  Discipline rows that are not disciplines: {_o['ge_area_recs']:,} credit recs in "
          f"{DISC_GE_AREA} ({_o['ge_area_exam_recs']:,} standardized exams); {_o['not_mapped_recs']:,} "
          f"{DISC_NOT_MAPPED} ({_o['not_mapped_no_top']:,} with no TOP code, "
          f"{_o['not_mapped_unlisted_top']:,} on {_o['not_mapped_unlisted_codes']} TOP codes the lookup "
          f"does not list: {sorted(not_mapped_unlisted.items(), key=lambda kv: -kv[1])[:10]})")
    if no_college:
        top_src = sorted(no_college_src.items(), key=lambda kv: -kv[1])[:5]
        print(f"  {sum(no_college.values()):,} credit recs name no articulation college "
              f"(by category {dict(no_college)}; top source colleges {top_src})")

    return tables


def _build_statewide_adoption(all_data, exhibit_rows, exhibit_cm):
    """
    For ALL exhibits (CCC Collaborative + Local), identify:
      - Colleges that have already adopted it
      - Colleges that could adopt it (matching programs by MAP TOP code via ProgramsofStudy)
      - Credit recommendations (course → credit text) for each exhibit

    Uses View_ProgramsofStudy for TOP-code-based potential-adopter matching
    (ProgramsofStudy carries the MAP integer TOP codes, same as exhibits).
    Returns a sorted list of exhibit dicts, or None.
    """
    from collections import defaultdict

    top_lookup = _load_top_code_lookup()  # MAP code → discipline name
    cip_by_code4, _cip_families = _load_cip_families()  # 4-digit TOP → CIP family weights
    cip_title_rules = _load_cip_title_rules()  # title → CIP family (Sam, 2026-09-25)
    # Sandbox orgs and duplicate spellings are resolved at every point a college
    # name ENTERS this payload — adopters, TOP potentials and C-ID potentials —
    # so no downstream consumer has to remember the rule.
    sandbox, fold = _load_map_roster_rules()

    # ── Build MAP TOP code → colleges from ProgramsofStudy ──
    # ProgramsofStudy uses MAP integer TOP codes (same as exhibits)
    programs_ds = None
    for report in all_data:
        if report.get("viewName") == "View_ProgramsofStudy_APIDataset":
            programs_ds = report
            break

    top_to_colleges = defaultdict(set)
    if programs_ds:
        pcm = {c: i for i, c in enumerate(programs_ds.get("columnName", []))}
        for row in programs_ds["columnValue"]:
            college = _canon_college(row[pcm.get("College", 0)], sandbox, fold)
            tc = (row[pcm.get("Top Code", 9)] or "").strip()
            if college and tc:
                top_to_colleges[tc].add(college)
        print(f"  ProgramsofStudy: {len(top_to_colleges)} TOP codes, "
              f"{len(set(c for cs in top_to_colleges.values() for c in cs))} colleges")

    # ── Also build CID → colleges from View_CollegeCourses for CID-based matching ──
    cid_to_colleges = defaultdict(set)
    for report in all_data:
        if report.get("viewName") == "View_CollegeCourses_APIDataset":
            ccm = {c: i for i, c in enumerate(report.get("columnName", []))}
            for row in report["columnValue"]:
                college = _canon_college(row[ccm.get("College", 0)], sandbox, fold)
                cid = (row[ccm.get("CID Number", 1)] or "").strip()
                if college and cid:
                    cid_to_colleges[cid].add(college)
            break

    # ── Gather ALL exhibits (both CCC Collaborative and Local) ──
    i_collab = exhibit_cm.get("Collaborative Type", 7)
    i_eid = exhibit_cm.get("ExhibitID", 1)
    i_title = exhibit_cm.get("Exhibit Title", 2)
    i_artic = exhibit_cm.get("Articulation College", 4)
    i_course = exhibit_cm.get("Course", 5)
    i_credit = exhibit_cm.get("Credit Recommendation", 6)
    i_cid = exhibit_cm.get("CID Number", 9)
    # A held COCI C-ID claim (kb/reference/cid_claim_holds.json) reaches MAP too: MAP's
    # exhibit rows carry the articulating course's COCI C-ID, so Moreno Valley's HES 1 put
    # HIST 150 on Basic Military Training's statewide "Principles of Health Education" and
    # Sierra matched world history to it after the member export had set the claim aside
    # (SkyBramble, 2026-11-07; Sam, Open Asks Sheet 164 card 2: "some mistake we should
    # track down on our end"). Same hold, same undo: delete its entry.
    def _hold_course(c):
        # Subject and number only, so "HES 1", "HES-1" and "HES 1 - Health Science" agree.
        m = re.match(r"\s*([A-Z]+)[\s\-]*(\d+[A-Z]*)", str(c or "").upper())
        return (m.group(1) + m.group(2)) if m else ""
    held_map_cids = {(str(h.get("college") or "").strip().lower(), _hold_course(h.get("course")),
                      str(h.get("claimed_cid") or "").strip().upper())
                     for h in _cid_claim_holds().values()}
    i_top = exhibit_cm.get("TOP Code", 8)
    i_cpl = exhibit_cm.get("CPL Type Description", 13)

    # ── EACR Phase 4 re-pivot (2026-05-26): group on the credential identity ──
    # Group key is (unified_title, issuing_agency, CPL Type, Collaborative Type)
    # for raw titles classified into the credential layer; for unclassified
    # raw titles, we keep the stripped raw title as the unified key so coverage
    # is preserved. This collapses two forms of fragmentation at once:
    #   1. ID fragmentation — MAP issues separate ExhibitIDs per articulated
    #      course (was previously handled by the raw-title grouping).
    #   2. Title drift — colleges enter the same credential under multiple
    #      freehand titles ("Google IT Support Professional Certification" vs
    #      "Google IT Support Professional Certificate" vs "CMPET 315 …").
    # See docs/exhibit_unification_vision.md §6.1 + kb/eacr_dryrun/report.md
    # (the PR-C0 measurement that estimated 3,345 → ~2,406 cards). TOP Code is
    # excluded from the key because ~295 single-credential exhibits legitimately
    # span multiple TOP codes (Dental Board cert across TOPs 101/89/171).
    unified_lookup, issuer_pick = _load_credential_kb()

    all_exhibits = defaultdict(lambda: {
        "eids": set(),
        "adopters": set(),
        # college → units this college has actually articulated for this exhibit.
        # The raw row already carries (Articulation College, Course, Credit
        # Recommendation) TOGETHER, so this attribution is a straight read — the
        # payload has simply been discarding it. Summed over DISTINCT
        # (college, course, credit) triples, because a group merges several raw
        # exhibit rows and the same recommendation recurs across them.
        "adopter_units": defaultdict(float),
        "adopter_rec_keys": set(),   # (college, course, credit) already counted
        "adopter_lines": defaultdict(int),
        "cids": set(),
        "tops": set(),
        "raw_titles": set(),  # for the consumer's "also entered as…" disclosure
        "confidence_titles": [],  # per-row for modal
        "quality_flags": set(),  # any constituent flag rolls up
        "credit_recs": [],  # list of {course, credit} dicts (deduped) — ALL collab rows (EACR)
        "rec_index": {},    # (course, credit) → its index in credit_recs
        # Per MAP exhibit record (Sam, 2026-09-24: the matrix drill-down shows
        # the record's TITLE and TOTAL UNITS, not its MAP ID): the title the
        # record was entered under and the distinct recommendation lines it
        # carries.
        "exhibit_titles": {},                # eid → raw exhibit title
        "exhibit_recs": defaultdict(set),    # eid → {(course, credit)}
        # college → indices into credit_recs, so a consumer can list what THIS
        # college articulated (the hover on a matrix cell) without a second
        # copy of the recommendation text per college.
        "adopter_rec_idx": defaultdict(list),
        # Authoritative statewide recs: ONLY rows tagged Collaborative Type == "CCC"
        # (the single MAP-published statewide exhibit — a lead college hosts it,
        # e.g. Lassen for POST), deduped by the recommendation TEXT (the local
        # Course code varies per articulating college) with the C-ID when present.
        # Adopting colleges' adaptations (Collab '' / 'Industry') are excluded so
        # the Fact Sheet shows the canonical ~10, not the per-college union. The
        # credit_recs field above is left untouched so the EACR view is unaffected.
        "authoritative_recs": [],  # list of {credit, cid} from CCC rows only
        "training_agency": "",  # set on first classified row
        "confidence_issuer": 0.0,
        "is_classified": False,
        "collab_types": [],  # all constituent Collaborative Type values (CCC-precedence label)
    })

    for row in exhibit_rows:
        eid = (row[i_eid] or "").strip()
        raw_title = row[i_title] or ""
        title = raw_title.strip()
        if not eid or not title:
            continue
        cpl = (row[i_cpl] or "").strip()
        collab = (row[i_collab] or "").strip()

        ident = _classify_exhibit(raw_title, unified_lookup, issuer_pick)
        # EACR PR-2 (2026-06-01): Collaborative Type dropped from the key so a
        # credential's Local + CCC (+ Industry/etc.) cards merge into ONE; the raw
        # collab values are collected on the group for a CCC-precedence label below.
        group_key = (
            ident["unified_title"],
            ident["issuing_agency"],
            cpl,
        )
        e = all_exhibits[group_key]
        e["collab_types"].append(collab)
        e["eids"].add(eid)
        e["raw_titles"].add(title)
        e["exhibit_titles"].setdefault(eid, title)
        if ident["confidence_title"]:
            e["confidence_titles"].append(ident["confidence_title"])
        if ident["quality_flag"]:
            e["quality_flags"].add(ident["quality_flag"])
        if ident["is_classified"]:
            e["is_classified"] = True
            # First classified row sets training_agency + confidence_issuer
            # (all rows for the same group resolve to the same issuer record).
            if not e["training_agency"]:
                e["training_agency"] = ident["training_agency"]
            if not e["confidence_issuer"]:
                e["confidence_issuer"] = ident["confidence_issuer"]

        artic = _canon_college(row[i_artic], sandbox, fold)
        if artic:
            e["adopters"].add(artic)
        cid = (row[i_cid] or "").strip()
        if cid and (str(artic or "").strip().lower(), _hold_course(row[i_course]), cid.upper()) in held_map_cids:
            cid = ""  # a held COCI claim, carried into MAP's row
        if cid:
            e["cids"].add(cid)
        top = (row[i_top] or "").strip()
        if top:
            e["tops"].add(top)
        # Collect credit recommendations (dedup across constituent raw rows).
        course = (row[i_course] or "").strip()
        credit = (row[i_credit] or "").strip()
        if course and credit:
            rec_key = (course, credit)
            if rec_key not in e["rec_index"]:
                e["rec_index"][rec_key] = len(e["credit_recs"])
                e["credit_recs"].append({"course": course, "credit": credit})
            e["exhibit_recs"][eid].add(rec_key)
            # Per-college articulated units. Guarded on the triple rather than on
            # the pair, so two colleges articulating the SAME recommendation both
            # count while one college's row repeated across merged exhibit IDs
            # counts once.
            if artic:
                trip = (artic, course, credit)
                if trip not in e["adopter_rec_keys"]:
                    e["adopter_rec_keys"].add(trip)
                    e["adopter_units"][artic] += _rec_units(credit)
                    e["adopter_lines"][artic] += 1
                    e["adopter_rec_idx"][artic].append(e["rec_index"][rec_key])
        # Authoritative statewide recs — only the CCC-tagged (MAP-published) rows,
        # deduped by recommendation text, C-ID backfilled. `eids` names the
        # exhibits that publish each one, so the Fact Sheet's Request Quick Adopt
        # link opens the card that carries it (Sam, 2026-10-30).
        if credit and collab == "CCC":
            ar = next((r for r in e["authoritative_recs"] if r["credit"] == credit), None)
            if ar is None:
                e["authoritative_recs"].append({"credit": credit, "cid": cid, "eids": [eid] if eid else []})
            else:
                if cid and not ar["cid"]:
                    ar["cid"] = cid
                if eid and eid not in ar["eids"]:
                    ar["eids"].append(eid)

    # ── Compute potential + assemble output rows ──
    from collections import Counter as _Counter
    results = []
    for group_key, e in all_exhibits.items():
        unified_title, issuing_agency, cpl_type = group_key
        adopters = e["adopters"]
        tops_sorted = sorted(e["tops"])
        map_top = tops_sorted[0] if tops_sorted else ""

        # Potential adopters via MAP TOP code (ProgramsofStudy) — union across all TOPs
        potential_top = set()
        for t in e["tops"]:
            potential_top |= top_to_colleges.get(t, set())

        # Potential adopters via CID (CollegeCourses)
        potential_cid = set()
        for cid in e["cids"]:
            potential_cid.update(cid_to_colleges.get(cid, set()))

        new_colleges = (potential_cid | potential_top) - adopters
        disc = _top_disc(top_lookup, map_top)

        # Career Cluster (CCC Strong Workforce sector). Groups that span multiple
        # TOP codes can in principle resolve to multiple sectors. Pick the most
        # common; ties broken alphabetically for stability.
        sector_counts = _Counter(s for s in (_top_sector(top_lookup, t) for t in e["tops"]) if s)
        if sector_counts:
            sector = sorted(sector_counts.items(), key=lambda kv: (-kv[1], kv[0]))[0][0]
        else:
            sector = ""
        # CIP sector — the two-digit CIP family. An exam's subject is in its
        # title and its MAP TOP id is a coarse general-education code, so a
        # Standardized Assessment reads the title rules first; every other
        # card reads the 4-digit TOP route (_load_cip_families) first and the
        # title rules only where TOP finds nothing. "" reads as "No CIP
        # assigned yet" on the tab.
        by_title = _cip_sector_for_title(unified_title, cip_title_rules)
        by_top = _cip_sector_for_tops(e["tops"], top_lookup, cip_by_code4)
        if cpl_type == "Standardized Assessment":
            cip_sector = by_title or by_top
        else:
            cip_sector = by_top or by_title

        # Classify as Statewide (CCC Collaborative) or Local. CCC takes top billing
        # (EACR PR-2): the merged card is CCC Collaborative if ANY constituent row is
        # CCC; otherwise label by the dominant (modal) local collab type.
        is_statewide = any("CCC" in (c or "") for c in e["collab_types"])
        if is_statewide:
            collab_label = "CCC Collaborative"
        else:
            non_empty = [c for c in e["collab_types"] if c]
            collab_label = _Counter(non_empty).most_common(1)[0][0] if non_empty else "Local"

        # Stable identifier for the merged group (concatenation of member MAP IDs).
        # Used by the UI as a row-selection / dedup key. Post Phase 4 the merged_id
        # may be larger than before (more raw exhibit IDs fold per card) — PR-D's
        # _EACR_FLAG keys keyed against the old merged_id are mapped via
        # kb/eacr_dryrun/alias_map.json (migration runs at PR-C2 land).
        merged_id = "|".join(sorted(e["eids"]))

        # Card "title" surfaces the unified credential name; raw_titles[] is the
        # underlying spelling-variant list for the "also entered as…" disclosure
        # PR-C2 will surface in the UI. For unclassified groups the unified_title
        # equals the (stripped) raw title, so the title field stays meaningful.
        conf_t_modal = (
            max(set(e["confidence_titles"]), key=e["confidence_titles"].count)
            if e["confidence_titles"] else 0.0
        )
        quality_flag = sorted(e["quality_flags"])[0] if e["quality_flags"] else ""

        results.append({
            "exhibit_id": merged_id,
            "exhibit_ids": sorted(e["eids"]),
            "title": unified_title,
            "unified_title": unified_title,
            "is_classified": e["is_classified"],
            "issuing_agency": issuing_agency,
            "training_agency": e["training_agency"],
            "confidence_title": conf_t_modal,
            "confidence_issuer": e["confidence_issuer"],
            "quality_flag": quality_flag,
            "raw_titles": sorted(e["raw_titles"]),
            "cpl_type": cpl_type,
            "discipline": disc,
            "sector": sector,
            "cip_sector": cip_sector,
            "top_codes": tops_sorted,
            "collaborative_type": collab_label,
            "adopters": len(adopters),
            "adopter_names": sorted(adopters),
            "potential": len(new_colleges),
            "potential_names": sorted(new_colleges),
            "total_addressable": len(adopters) + len(new_colleges),
            "credit_recs": e["credit_recs"],
            "authoritative_recs": e["authoritative_recs"],
            # One entry per MAP exhibit record folded under this card: its title
            # as entered and the total units of its distinct recommendation
            # lines. The consumer's drill-down renders these instead of IDs.
            "exhibit_records": [
                {"id": eid,
                 "title": e["exhibit_titles"].get(eid, ""),
                 "units": round(sum(_rec_units(c) for _, c in e["exhibit_recs"].get(eid, ())), 2),
                 "lines": len(e["exhibit_recs"].get(eid, ()))}
                for eid in sorted(e["eids"])
            ],
            # ── Matrix sub-tab payload ──
            # adopter_units: what each college ACTUALLY articulated (the green
            # number). peer_units_median: what adopting colleges typically get,
            # which is the only defensible "you could have this" figure.
            #
            # It is NOT the sum of credit_recs. Measured 2026-08-17 over the live
            # peer data: colleges articulate a median 3.07 of 9.26 available
            # recommendation lines and NO college has ever reached the line
            # total — AP Biology carries 12 lines / 36 units while the median
            # adopter claims 4 and the best in the state claims 12. Publishing
            # the line total as an opportunity would promise a college roughly
            # triple what the strongest peer has ever obtained, in a column that
            # leaves this tab as a CSV.
            "adopter_units": {c: round(u, 2) for c, u in sorted(e["adopter_units"].items())},
            "adopter_lines": dict(sorted(e["adopter_lines"].items())),
            # college → indices into credit_recs (what this college articulated).
            "adopter_rec_idx": {c: sorted(set(ix)) for c, ix in sorted(e["adopter_rec_idx"].items())},
            "peer_units_median": _median([e["adopter_units"][c] for c in adopters
                                          if c in e["adopter_units"]]),
            "peer_units_max": round(max([e["adopter_units"][c] for c in adopters
                                         if c in e["adopter_units"]], default=0.0), 2),
            "rec_units_total": round(sum(_rec_units(r["credit"]) for r in e["credit_recs"]), 2),
        })

    # Sort: exhibits with most potential first, then by adopters descending
    results.sort(key=lambda x: (-x["potential"], -x["adopters"]))
    return results


def _build_articulations_by_course():
    """Group earned MAP articulations by UNIFIED COURSE IDENTITY (the coci
    course-identity layer) instead of raw MAP rows, so the same course taught at
    many colleges collapses to one row and cross-college adoption leverage is
    visible.

    Reads kb/coci_articulations.json — the staging layer that already resolves
    each earned articulation to a C-ID/CCN/M-ID identity (Course → (subject,
    number) → C-ID/CCN when the row carries a CID Number, else M-ID, with
    multi-M-ID rows disambiguated by the local Course Title). Returns a list of
    per-identity dicts (ranked by adoption leverage), or None if the file is
    absent.

    Leverage is always the real leverage: could-adopt is every college teaching
    a course in the identity, with no subject-spread gate (Sam, 2026-12-18).
    """
    from collections import Counter, defaultdict

    path = os.path.join(SCRIPT_DIR, "kb", "coci_articulations.json")
    if not os.path.exists(path):
        return None
    try:
        with open(path, "r", encoding="utf-8") as f:
            doc = json.load(f)
    except Exception:
        return None

    idents = doc.get("identities", {})
    records = doc.get("articulations", [])
    if not records:
        return None

    agg = defaultdict(lambda: {
        "earned": set(), "creds": Counter(), "credit_recs": Counter(),
        "titles": Counter(), "leverage": 0, "flagged": False,
    })
    for r in records:
        cid = r.get("course_id")
        if not cid:
            continue
        a = agg[cid]
        a["earned"].update(r.get("earned_by_colleges", []))
        if r.get("unified_title"):
            a["creds"][r["unified_title"]] += 1
        for cr in (r.get("credit_recommendations") or []):
            a["credit_recs"][cr] += 1
        for lc in (r.get("local_courses") or []):
            if lc.get("title"):
                a["titles"][lc["title"]] += 1
        a["leverage"] = max(a["leverage"], r.get("adoption_leverage_count", 0) or 0)
        if r.get("quality_flag"):
            a["flagged"] = True

    out = []
    for cid, a in agg.items():
        ident = idents.get(cid, {})
        title = ident.get("title") or (a["titles"].most_common(1)[0][0] if a["titles"] else "")
        cred = a["creds"].most_common(1)[0][0] if a["creds"] else ""
        n_cred = len(a["creds"])
        credit_rec = a["credit_recs"].most_common(1)[0][0] if a["credit_recs"] else ""
        out.append({
            "course_id": cid,
            "id_system": ident.get("identity_system", ""),
            "title": title,
            "discipline": ident.get("discipline") or "—",
            "credit_status": ident.get("credit_status") or "",
            "colleges_earned": len(a["earned"]),
            "credit_rec": credit_rec,
            "credential": cred,
            "credential_count": n_cred,
            # Leverage = peer colleges teaching the same identity that have NOT yet
            # earned this articulation.
            "leverage": a["leverage"],
            "flagged": a["flagged"],
        })
    # High-leverage identities first.
    out.sort(key=lambda x: (-x["leverage"], -x["colleges_earned"]))
    return out


def _build_aligned_exhibits_by_course():
    """CCR inverse view — the mirror of the EACR.

    Pivots kb/coci_articulations.json by COURSE identity (course_id) instead of by
    credential, so each common course can list ALL the aligned exhibits/credentials
    that articulate to it. Returns ``{course_id: [{c,i,p,r,g,n,x}, ...]}`` (or None
    if the file is absent), where each entry is one aligned credential:

        c  credential (unified_title)        r  distinct credit recommendations
        i  issuing_agency                    g  earning college names
        p  modal CPL type (Industry Cert…)   n  # earning colleges
        x  "CCC" when a statewide CCC-collaborative standard exists (else "")

    Credentials are grouped by (unified_title, issuing_agency); a course's list is
    sorted CCC-standard first, then by adoption breadth (n colleges), then name.
    Deterministic (no timestamps) so the daily regen of the lazy file is a no-op diff.
    """
    from collections import Counter, defaultdict

    path = os.path.join(SCRIPT_DIR, "kb", "coci_articulations.json")
    if not os.path.exists(path):
        return None
    try:
        with open(path, "r", encoding="utf-8") as f:
            doc = json.load(f)
    except Exception:
        return None
    records = doc.get("articulations", [])
    if not records:
        return None

    by_course = defaultdict(lambda: defaultdict(lambda: {
        "cpl": Counter(), "recs": [], "cols": set(), "collab": set()}))
    for r in records:
        cid = r.get("course_id")
        if not cid:
            continue
        cred = (r.get("unified_title") or r.get("exhibit_title") or "").strip()
        iss = (r.get("issuing_agency") or "").strip()
        a = by_course[cid][(cred, iss)]
        if r.get("cpl_type_description"):
            a["cpl"][r["cpl_type_description"]] += 1
        for cr in (r.get("credit_recommendations") or []):
            if cr and cr not in a["recs"]:
                a["recs"].append(cr)
        a["cols"].update(c for c in (r.get("earned_by_colleges") or []) if c)
        ct = (r.get("collaborative_type") or "").strip()
        if ct:
            a["collab"].add(ct)

    out = {}
    for cid, creds in by_course.items():
        items = []
        for (cred, iss), a in creds.items():
            is_ccc = any("CCC" in c for c in a["collab"])
            items.append({
                "c": cred,
                "i": iss,
                "p": a["cpl"].most_common(1)[0][0] if a["cpl"] else "",
                "r": a["recs"][:6],
                "g": sorted(a["cols"]),
                "n": len(a["cols"]),
                "x": "CCC" if is_ccc else "",
            })
        # CCC statewide standard first, then by adoption breadth, then name.
        items.sort(key=lambda d: (0 if d["x"] else 1, -d["n"], d["c"].lower()))
        out[cid] = items
    return out


def _write_aligned_exhibits_js(odir):
    """Build + write unified_courses_aligned.js (``window.CPL_UC_ALIGNED``).

    Shared by export_unified_courses() and kb/_build_aligned_exhibits.py so the
    committed file is byte-identical to the daily regen. Returns the course count
    written, or None when kb/coci_articulations.json is absent.
    """
    aligned = _build_aligned_exhibits_by_course()
    if not aligned:
        return None
    path = os.path.join(odir, "unified_courses_aligned.js")
    payload = {"aligned": aligned}
    with open(path, "w", encoding="utf-8") as f:
        f.write(
            "/* CCR inverse view (mirror of the EACR) — course identity (course_id) -> "
            "the aligned exhibits/credentials that articulate to it: "
            "[{c:credential, i:issuer, p:CPL type, r:[credit recs], g:[earning colleges], "
            "n:#colleges, x:'CCC' when a statewide CCC-collaborative standard}]. Built from "
            "kb/coci_articulations.json; lazy-loaded when a CCR row is expanded. Deterministic "
            "(no timestamp) so the daily regen is a no-op diff. */\n"
            "window.CPL_UC_ALIGNED = " +
            json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n")
    return len(aligned)


def _build_cpl_by_discipline():
    """CSR rollup — the discipline grain of the CER/EACR · CCR · CSR family.

    Rolls up earned MAP articulations by DISCIPLINE so faculty see how many CPL
    opportunities (aligned exhibits/credentials) exist across colleges for the
    courses in their area. Returns ``{discipline: {n_creds, n_colleges, n_courses,
    creds:[{c,i,n}]}}`` (or None if inputs absent), where each ``creds`` entry is one
    credential (c=unified_title, i=issuer, n=#colleges that earned it).

    Discipline per articulated ``course_id`` comes from the committed minted catalogs
    (coci_minted_courses.json + coci_minted_singletons.json) — the same inference-
    filled/curated discipline the CCR/CER show (~2,062 of 2,355 articulated courses
    resolve → ~97 disciplines). The ``identities`` map inside coci_articulations.json
    keys only a small slice of the re-minted course_ids, so the catalogs are the
    authoritative discipline source. Deterministic (no timestamps).
    """
    from collections import defaultdict

    art_path = os.path.join(SCRIPT_DIR, "kb", "coci_articulations.json")
    if not os.path.exists(art_path):
        return None
    try:
        with open(art_path, encoding="utf-8") as f:
            doc = json.load(f)
    except Exception:
        return None
    records = doc.get("articulations", [])
    if not records:
        return None

    # course_id -> discipline from the committed minted catalogs (corroborated +
    # singleton). First non-blank wins; corroborated catalog read first.
    disc_of = {}
    for cat in ("coci_minted_courses.json", "coci_minted_singletons.json"):
        p = os.path.join(SCRIPT_DIR, "kb", cat)
        if not os.path.exists(p):
            continue
        try:
            with open(p, encoding="utf-8") as f:
                cdoc = json.load(f)
        except Exception:
            continue
        coll = cdoc.get("courses") or cdoc.get("singletons") or cdoc
        if isinstance(coll, dict):
            for cid, rec in coll.items():
                if cid not in disc_of and isinstance(rec, dict):
                    d = (rec.get("discipline") or "").strip()
                    if d:
                        disc_of[cid] = d
    if not disc_of:
        return None

    agg = defaultdict(lambda: {"creds": {}, "cols": set(), "courses": set()})
    for r in records:
        cid = r.get("course_id")
        if not cid:
            continue
        disc = disc_of.get(cid)
        if not disc:
            continue
        a = agg[disc]
        a["courses"].add(cid)
        cols = [c for c in (r.get("earned_by_colleges") or []) if c]
        a["cols"].update(cols)
        cred = (r.get("unified_title") or r.get("exhibit_title") or "").strip()
        if cred:
            key = (cred, (r.get("issuing_agency") or "").strip())
            a["creds"].setdefault(key, set()).update(cols)

    out = {}
    for disc, a in agg.items():
        creds = [{"c": c, "i": i, "n": len(cols)} for (c, i), cols in a["creds"].items()]
        creds.sort(key=lambda d: (-d["n"], d["c"].lower()))
        out[disc] = {
            "n_creds": len(creds),
            "n_colleges": len(a["cols"]),
            "n_courses": len(a["courses"]),
            "creds": creds,
        }
    return out


def _write_cpl_by_discipline_json(odir):
    """Build + write kb/discipline_cpl_rollup.json (fetched by the CSR tab).

    Shared by export_unified_courses() + kb/_build_cpl_by_discipline.py so the
    committed file is byte-identical to the daily regen. Returns the discipline
    count, or None when inputs are absent. Deterministic (sorted keys, no timestamp).
    """
    roll = _build_cpl_by_discipline()
    if not roll:
        return None
    path = os.path.join(odir, "kb", "discipline_cpl_rollup.json")
    # A fresh UC_OUT_DIR seam dir has no kb/ subdir — don't crash the export.
    os.makedirs(os.path.dirname(path), exist_ok=True)
    payload = {
        "_about": "CSR rollup — earned MAP articulations grouped by discipline (the "
                  "CER/EACR · CCR · CSR 'three grains' family; this is the discipline "
                  "grain). discipline -> {n_creds, n_colleges, n_courses, creds:[{c:"
                  "credential, i:issuer, n:#colleges}]}. Built by "
                  "_build_cpl_by_discipline() from kb/coci_articulations.json + the "
                  "minted catalogs. Consumed by the Common Subjects Reference tab.",
        "byDiscipline": roll,
    }
    with open(path, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
        f.write("\n")
    return len(roll)


def _build_statewide_prescriptive(art_doc=None):
    """Per-credential prescriptive adoption layer for the EACR "Credential view".

    Returns ``unified_title -> {colleges:[{college, courses:[{subject,number,
    units}]}], n_colleges}`` (or None if the inputs are absent).

    For each credential, names the specific local course a *potential adopter*
    college already teaches that maps to the credential's M-ID identity — turning
    the abstract "could adopt" list into an actionable "here is the course to
    articulate" worklist (the CCR crosswalk that powers MAP's Request-Quick-Adopt).
    Joins two committed KB files on the M-ID ``course_id``:

      kb/coci_articulations.json   articulations[].adoption_leverage = the leverage
          college NAMES (peer colleges teaching the same identity that have NOT
          earned the articulation).
      kb/coci_minted_memberships.json  memberships[course_id] = [{college, subject,
          course_number, units, …}] = the local course each member college teaches.

    Aggregated by ``unified_title`` because one credential fans to many M-IDs
    (CompTIA A+ → ~24), so the per-college recommendations union across them.

    Guardrails:
      - No subject-spread gate (Sam, 2026-12-18): could-adopt is a clean
        articulation bridge, so every leverage college of every M-ID record is
        emitted. TOP/CIP never gate it.
      - The (subject, number) membership key is lossy → recs are "likely".
      - M-ID leverage only (resolves ~100% from committed JSON). C-ID leverage is
        deferred — its per-college courses are keyed by CIDNumber in the 24 MB raw
        coci_course_list.xlsx, a heavier add.

    Verified + measured by kb/_verify_prescriptive_join.py (the in-session test;
    the full regen isn't testable here since the raw CustomReport isn't present).
    ``art_doc`` replaces the committed coci_articulations.json
    (kb/_identities_rebuild.py measures a planned identities map).
    """
    art_path = os.path.join(SCRIPT_DIR, "kb", "coci_articulations.json")
    mem_path = os.path.join(SCRIPT_DIR, "kb", "coci_minted_memberships.json")
    if not ((art_doc is not None or os.path.exists(art_path)) and os.path.exists(mem_path)):
        return None
    try:
        if art_doc is None:
            with open(art_path, encoding="utf-8") as f:
                art_doc = json.load(f)
        with open(mem_path, encoding="utf-8") as f:
            mem_doc = json.load(f)
    except Exception as e:
        print(f"  Prescriptive layer: failed to load inputs ({e})")
        return None

    identities = art_doc.get("identities", {}) or {}
    records = art_doc.get("articulations", []) or []
    memberships = mem_doc.get("memberships", {}) or {}

    acc = {}        # unified_title -> college -> set[(subject, number, units)]

    for r in records:
        if r.get("identity_system") != "M-ID":
            continue
        lev = r.get("adoption_leverage")
        if not isinstance(lev, list) or not lev:
            continue
        ut = r.get("unified_title") or ""
        if not ut:
            continue
        cid = r.get("course_id")
        by_college = {}
        for m in (memberships.get(cid) or []):
            by_college.setdefault((m.get("college") or "").strip(), []).append(m)
        ut_acc = acc.setdefault(ut, {})
        for college in lev:
            college = (college or "").strip()
            if not college:
                continue
            courses = ut_acc.setdefault(college, set())
            for m in by_college.get(college, []):
                subj = (m.get("subject") or "").strip()
                num = (m.get("course_number") or "").strip()
                if subj or num:
                    courses.add((subj, num, m.get("units")))

    out = {}
    for ut, colleges in acc.items():
        rows = []
        for college, courses in colleges.items():
            cs = sorted(courses, key=lambda t: (t[0], t[1]))
            rows.append({
                "college": college,
                # Cap at 4 local courses per college so a lab/lecture ladder
                # doesn't bloat the payload; they are all "likely" matches anyway.
                "courses": [{"subject": s, "number": n, "units": u} for (s, n, u) in cs[:4]],
            })
        rows.sort(key=lambda x: x["college"])
        out[ut] = {"colleges": rows, "n_colleges": len(rows)}
    return out


def _write_analytics_xlsx_export(card_id, title, headers, rows, output_dir):
    """Write a single CPL Analytics table to <output_dir>/<card_id>.xlsx.
    rows is a list of lists (one row per data row); headers is a list of strings.
    The first sheet row is the headers with the navy fill used by the KPI cards.
    """
    try:
        from openpyxl import Workbook
        from openpyxl.styles import Font, PatternFill, Alignment
    except ImportError:
        return None
    os.makedirs(output_dir, exist_ok=True)
    wb = Workbook()
    ws = wb.active
    ws.title = title[:31]  # Excel sheet name limit
    ws.append(headers)
    header_font = Font(bold=True, color="C9A84C", size=11)
    header_fill = PatternFill(start_color="0A2240", end_color="0A2240", fill_type="solid")
    for cell in ws[1]:
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="left", vertical="center")
    for row in rows:
        ws.append(row)
    # Auto-fit column widths (approximate)
    for col_idx, header in enumerate(headers, start=1):
        max_len = len(str(header))
        for row in rows:
            if col_idx - 1 < len(row):
                cell_len = len(str(row[col_idx - 1] or ""))
                if cell_len > max_len:
                    max_len = cell_len
        ws.column_dimensions[ws.cell(row=1, column=col_idx).column_letter].width = min(max_len + 3, 60)
    out_path = os.path.join(output_dir, f"{card_id}.xlsx")
    wb.save(out_path)
    return out_path


# ── Course-FAMILY key (the "ordinal rule") — shared by the CER identity
# consolidation (export_credential_reference) and the CCR Suggested-merges
# worklist's co-articulation family signal (export_unified_courses). Collapses
# level/format title drift ("EMT" / "EMT Academy" / "EMT I" / "EMT Training")
# while keeping genuine sequences apart: the ordinal "1"/"I" is non-distinguishing
# (a bare title == its "I") but "2"+/"II"+ are KEPT as distinguishing tokens, so
# Calculus I != II, Spanish 1 != 2, Paramedic 2/3/4 never fold. Full rationale:
# docs/kb-notes/methodology-within-credential-identity-consolidation.md
_FAM_FORMAT = {"basic", "training", "academy", "preparation", "prep",
               "certificate", "course", "application", "module", "part",
               "semester", "program"}
_FAM_DROP = {"the", "of", "to", "and", "for", "with", "in", "a", "an",
             "on", "at", "as", "or"}
_FAM_ROMAN = {"i": "1", "ii": "2", "iii": "3", "iv": "4", "v": "5",
              "vi": "6", "vii": "7", "viii": "8", "ix": "9",
              # cardinal word-numbers fold like romans (Session 46 — the smog
              # "Level One and Level Two" lesson); they hit the same digit
              # rules below ("one"→"1" drops as non-distinguishing, "two"→"2"
              # stays a distinguishing token).
              "one": "1", "two": "2", "three": "3", "four": "4", "five": "5",
              "six": "6", "seven": "7", "eight": "8", "nine": "9"}


def _fam_key(title):
    """Course-family key: sorted distinguishing tokens. Strips parentheticals,
    articles, FORMAT words, bare section letters, multi-digit course numbers, and
    the ordinal "1"/"I" (non-distinguishing). KEEPS ordinals 2–9 (roman
    normalized) as tokens — so "X" == "X I" but "X" != "X II"."""
    t = re.sub(r"\([^)]*\)", " ", str(title or "").lower())
    t = re.sub(r"[^a-z0-9 ]+", " ", t)
    toks = []
    for w in t.split():
        if w == "emt":
            toks += ["emergency", "medical", "technician"]
        elif w == "tech":
            toks.append("technician")
        else:
            toks.append(w)
    keep = []
    for w in toks:
        if len(w) == 1 and not w.isdigit():   # bare section letter ("A"/"B")
            continue                          # (keep single digits 2–9)
        if w in _FAM_DROP or w in _FAM_FORMAT:
            continue
        if w in _FAM_ROMAN:
            w = _FAM_ROMAN[w]                  # roman → digit
        if w.isdigit():
            if w == "1" or len(w) >= 2:        # "1"/"I" non-distinguishing; ≥10 = course #
                continue
            # else 2–9: keep as a distinguishing token
        keep.append(w)
    return " ".join(sorted(set(keep)))


# ── Witness-kinship gate for the official-ID fold (Session 41, 2026-06-11) ──
# A kb/promotions.json receipt ties a DEPARTED witness (a college course whose
# COCI row claims a C-ID/CCN) to the M-ID remnant of its old pre-re-mint family.
# When that old family was a lossy (subject, number) chimera, the witness is
# UNRELATED to the remnant — e.g. MiraCosta's "Automatic Transmissions and
# Transaxles" (claims AUTO 120 X) vouching for remnant AUTO M1017 "Advanced
# Automotive Engine Performance". Witness counts can't catch this ("APPLIED
# ANTHROPOLOGY" had 40 unanimous witnesses for ANTH 120 Cultural Anthropology).
# The gate: a witness is kin-valid iff the remnant's title matches the witness's
# OWN course title OR the official catalog title at token-set Jaccard ≥ 0.5
# (level-safe normalization). The witness branch preserves the evidence-over-
# lexical wins ("Spanish 3" → SPAN 200: the witnesses are titled "Spanish 3");
# the official branch keeps remnants that ARE the official course by name.
# Measured before shipping (kb/_analyze_witness_kinship.py): blocks 781 of
# 1,635 evidence edges — all eyeballed chimeras; keeps all SPAN folds.
_KIN_DROP = {"the", "of", "to", "and", "for", "with", "in", "a", "an", "on",
             "at", "as"}
_KIN_ROMAN = {"i": "1", "ii": "2", "iii": "3", "iv": "4", "v": "5",
              "vi": "6", "vii": "7", "viii": "8", "ix": "9", "x": "10"}
_KIN_THRESHOLD = 0.5


def _kin_toks(title):
    t = re.sub(r"\([^)]*\)", " ", str(title or "").lower())
    t = re.sub(r"[^a-z0-9 ]+", " ", t)
    return {_KIN_ROMAN.get(w, w) for w in t.split() if w not in _KIN_DROP}


def _kin_jac(a, b):
    if not a or not b:
        return 0.0
    return len(a & b) / len(a | b)


def _kin_slug(s):
    """College-name match key — alnum-only ASCII so the re-mint receipts'
    mojibake ("CaÃ±ada College") still matches the raw list ("Cañada College")."""
    return re.sub(r"[^A-Z0-9]+", "", str(s or "").upper().encode("ascii", "ignore").decode())


# ── Exhibit CRs Catalog → per-credential credit funnel (Sam 2026-06-09) ──
# The NEW View_ExhibitCRsCatalog_Dataset carries the long-missing PER-EXHIBIT
# eligible-credit grain (MAP's JST-aggregated totals per credit recommendation).
EXHIBIT_CR_CATALOG_VIEW = "View_ExhibitCRsCatalog_Dataset"
_CR_CREDIT_COLS = ("TotalEligibleCreditsForCR", "TotalTranscribedCreditsForCR",
                   "TotalAppliedCreditsForCR", "TotalCreditsInReviewForCR")


def _credits_to_num(v):
    """Credit-unit value → float (robust to int/float/comma/decimal string)."""
    if v is None or v == "" or isinstance(v, bool):
        return 0.0
    if isinstance(v, (int, float)):
        return float(v)
    try:
        return float(str(v).replace(",", "").strip())
    except (ValueError, TypeError):
        return 0.0


def _norm_title(s):
    return re.sub(r"\s+", " ", str(s or "").strip().lower())


def _rollup_exhibit_cr_catalog(reports, title_to_ut):
    """Roll the Exhibit CRs Catalog up to per-credential CREDIT-unit totals.

    BRIDGE = exhibit TITLE, not ExhibitID. The catalog keys exhibits by a NUMERIC
    ExhibitID (and includes military/ACE exhibits), whereas our crosswalk +
    View_ArticulatedMAPExhibits key by the `MAP…` STRING id (no military). The two
    are different id namespaces, so the only shared field for the overlapping
    (non-military) exhibits is the exhibit Title (verified: the catalog's Title
    matches the MAP canonical Exhibit Title our unified-title layer keys on). So we
    map the catalog's Title → unified_title via `title_to_ut` (normalized).

    The catalog is per (ExhibitID, SkillLevel, CreditRecommendation, …finer
    criteria/evidence…); the `Total…ForCR` values REPEAT across the finer rows
    (probe: ~16% of (exhibit,skill,CR) groups vary). So we DE-DUPE to (ExhibitID,
    SkillLevel, CreditRecommendation) by MAX (ExhibitID is still the precise dedup
    key), then SUM the credit UNITS up to the credential (eid → Title → ut).
    Credits are ADDITIVE → a per-credential credit VOLUME signal; per-CR STUDENT
    headcounts are deliberately NOT summed (one member spans CRs/levels).

    Returns ({unified_title: {eligible, transcribed, applied, in_review}}, diag).
    """
    best = {}        # (eid, skill, cr) -> {credit_col: max_value}
    eid_title = {}   # eid -> norm(Title) (for the eid → ut bridge at rollup)
    rows_seen = matched = 0
    for rep in (reports if isinstance(reports, list) else []):
        if EXHIBIT_CR_CATALOG_VIEW not in str(rep.get("viewName", "")):
            continue
        cm = {str(c).strip(): i for i, c in enumerate(rep.get("columnName", []))}
        ix, isl, icr, it = cm.get("ExhibitID"), cm.get("SkillLevel"), cm.get("CreditRecommendation"), cm.get("Title")
        colidx = {c: cm.get(c) for c in _CR_CREDIT_COLS + ("TotalStudentsForCR",)}
        if ix is None or icr is None or it is None:
            continue
        for row in (rep.get("columnValue") or []):
            rows_seen += 1
            title = _norm_title(row[it]) if it < len(row) else ""
            if title not in title_to_ut:        # only the articulated (non-military) overlap matches
                continue
            matched += 1
            eid = str(row[ix]).strip() if (ix < len(row) and row[ix] is not None) else ""
            eid_title[eid] = title
            skill = str(row[isl]).strip() if (isl is not None and isl < len(row) and row[isl] is not None) else ""
            cr = row[icr] if icr < len(row) else None
            slot = best.setdefault((eid, skill, cr), {})
            for c, ci in colidx.items():
                if ci is None or ci >= len(row):
                    continue
                v = _credits_to_num(row[ci])
                if v > slot.get(c, 0.0):
                    slot[c] = v
    out = {}  # unified_title -> {eligible, transcribed, applied, in_review, students}
    for (eid, _skill, _cr), slot in best.items():
        ut = title_to_ut.get(eid_title.get(eid))
        if not ut:
            continue
        agg = out.setdefault(ut, {"eligible": 0.0, "transcribed": 0.0, "applied": 0.0, "in_review": 0.0, "students": 0.0})
        agg["eligible"] += slot.get("TotalEligibleCreditsForCR", 0.0)
        agg["transcribed"] += slot.get("TotalTranscribedCreditsForCR", 0.0)
        agg["applied"] += slot.get("TotalAppliedCreditsForCR", 0.0)
        agg["in_review"] += slot.get("TotalCreditsInReviewForCR", 0.0)
    # STUDENTS (the catalog's TotalStudentsForCR) — a HEADCOUNT, so the rollup is
    # DIFFERENT from the additive credit units: take MAX per exhibit (one student
    # spans that exhibit's CRs/skill-levels, so summing CRs would over-count), then
    # SUM across the credential's DISTINCT exhibits. A volume signal; the consumer
    # <5-suppresses it (it's a headcount, unlike the credit columns).
    eid_smax = {}
    for (eid, _s, _c), slot in best.items():
        sv = slot.get("TotalStudentsForCR", 0.0)
        if sv > eid_smax.get(eid, 0.0):
            eid_smax[eid] = sv
    _seen_eid = set()
    for (eid, _s, _c) in best:
        if eid in _seen_eid:
            continue
        _seen_eid.add(eid)
        ut = title_to_ut.get(eid_title.get(eid))
        if ut and ut in out:
            out[ut]["students"] += eid_smax.get(eid, 0.0)
    # round to 1 dp (credit units) / int (students) — tidy payload + stable diffs
    for v in out.values():
        for k in ("eligible", "transcribed", "applied", "in_review"):
            v[k] = round(v[k], 1)
        v["students"] = int(round(v["students"]))
    diag = {"rows_seen": rows_seen, "matched": matched, "groups": len(best),
            "credentials": len(out), "with_students": sum(1 for v in out.values() if v["students"] > 0)}
    return out, diag


# The public credential reference names who curated a row only by a cohort id
# (`<lane>-s<N>@bot`) or the team mailbox. A reviewer signs in with a personal
# address, and this file is public: 2026-10-27's run baked slee@cccco.edu into
# 21 rows and tests/pii_guard.test.js failed every PR (the 2026-10-14 tabled-card
# leak, again). A signed-in reader still sees who, from the live overlay
# (credential_reference.js reads reviewed_by from Supabase).
_PUBLIC_CURATORS = {"map@rccd.edu"}
def _public_curator(v):
    v = str(v or "").strip()
    if not v:
        return v
    if v.lower().endswith("@bot") or v.lower() in _PUBLIC_CURATORS:
        return v
    return "reviewer" if "@" in v else v


# A unified-course row's reviewer credit (S809, 2026-12-14: no person's name or login on a public page). A cohort's
# `@bot` id stays (it names a procedure, and the auto-merged chip keys on it); any person, a login like the May
# 2026 pass's or an email, reads "human-verified". Truthiness is kept, so the Verified status is unchanged.
def _public_reviewer(v):
    v = str(v or "").strip()
    if not v:
        return v or None
    return v if v.lower().endswith("@bot") else "human-verified"


def _statewide_basis_titles(odir=None):
    """Unified titles based on statewide: the Fact Sheet's statewide set.

    Sam, 2026-11-01: "count all canonical exhibit titles that include a
    statewide as based on a statewide, whether local or not." The set is every
    unified title whose MAP CCC Collaborative exhibit publishes at least one
    credit recommendation (Sam, 2026-10-30: "Exhibits need at least one credit
    recommendation to show here"). fact-sheet/_build_statewide_recs.py's own
    build() decides it, read from statewide_data.js, so the Fact Sheet, the
    Exhibits List's Basis column and this reference count one set. The
    articulation lines alone found 84 of its 152 (2026-11-01).

    statewide_data.js is written earlier in the same run. Absent or unreadable,
    the set is empty and the flag falls back to the articulation lines; the
    NOTE says so in the run log.
    """
    import importlib.util
    cands = [os.path.join(odir or SCRIPT_DIR, "statewide_data.js"),
             os.path.join(SCRIPT_DIR, "statewide_data.js")]
    path = next((c for c in cands if os.path.exists(c)), None)
    if not path:
        print("  NOTE: statewide_data.js absent; the statewide flag reads articulation lines alone")
        return set()
    try:
        spec = importlib.util.spec_from_file_location(
            "_fact_sheet_statewide_recs",
            os.path.join(SCRIPT_DIR, "fact-sheet", "_build_statewide_recs.py"))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        recs, _no_ccc = mod.build(mod.load_statewide(path))
    except Exception as e:                       # noqa: BLE001 — degrade, never block
        print(f"  NOTE: statewide set unreadable ({e}); the statewide flag reads articulation lines alone")
        return set()
    return set(recs)


def export_credential_reference():
    """Build credential_reference_data.js — the lean payload consumed by the
    Credential Reference tab. Joins the credential-identity layer
    (kb/unified_titles.json + credentials.json) with the course-identity
    layer (coci_articulations.json + the minted/unified/singleton catalogs)
    so curators see, per credential identity:

      - the canonical credential name (unified_title) + issuer + trainer
      - the predominant discipline + TOP code across articulations
      - whether it is based on statewide (statewide badge): any CCC
        Collaborative articulation, or a statewide exhibit with a credit
        recommendation in MAP (_statewide_basis_titles)
      - per common-course identity (CCN-ID/C-ID/M-ID/Unified) that articulates
        to this credential: identity + title + discipline + the local college
        course rows (subject/number/title) and earning colleges

    Replaces the tab's previous runtime fetch of unified_titles.json +
    coci_articulations.json (~3MB+); the baked payload is ~300-500KB and
    pre-joined so the tab is responsive on load.
    """
    from collections import Counter, defaultdict
    from datetime import datetime as _dt
    from datetime import timezone as _tz

    kdir = os.environ.get("UC_KB_DIR") or os.path.join(SCRIPT_DIR, "kb")
    odir = os.environ.get("UC_OUT_DIR") or SCRIPT_DIR
    out_js = os.path.join(odir, "credential_reference_data.js")

    def _load(name):
        p = os.path.join(kdir, name)
        return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else None

    ut_doc = _load("unified_titles.json")
    cred_doc = _load("credentials.json")
    if not ut_doc or not cred_doc:
        with open(out_js, "w", encoding="utf-8") as f:
            f.write("/* credential-identity KB files missing */\n"
                    "window.CPL_CREDENTIAL_REFERENCE = {unified_titles: []};\n")
        print("  Credential Reference: kb files absent — wrote empty global")
        return

    # Curator overrides from Supabase (synced daily via
    # kb/_apply_credential_review.py into kb/credential_review_overlay.json).
    # When a row has an override, the override value is baked into the row's
    # visible field AND the original AI baseline is preserved on a parallel
    # _original_* field, so the dashboard's runtime applyOverlay() can show
    # the "originally: X" hint correctly. unified_title_override is
    # recorded in the overlay but NOT applied here (display-only by PR-4
    # design; rename promotion is Cred-Ref PR-5b's job).
    review_doc = _load("credential_review_overlay.json") or {}
    review_overrides = (review_doc.get("overrides") or {})

    art_doc = _load("coci_articulations.json") or {}
    identities = art_doc.get("identities", {}) or {}
    articulations = art_doc.get("articulations", []) or []

    # Elective-bucket identities (R1 noise suppression, 2026-06-04): a single
    # local course used as a generic elective dumping-ground — its credit recs
    # are ~entirely "elective" AND it spans many unrelated credentials from
    # one/two colleges (e.g. Clovis's COMM M1038 → 61 credentials, 100% "3 hours
    # in Elective Course Credits"). These pollute every credential card they
    # touch with a nonsensical common-course identity, so the consumer demotes
    # them into a collapsed disclosure. High-precision by construction: the
    # ~100%-elective + breadth signature matches exactly COMM M1038 today and
    # never the legitimately-broad CTE courses (WELD/FIRE/AJ 200 span 10-20
    # credentials too, but carry REAL credit recs → 0% elective → not flagged).
    _eb_recs = defaultdict(list)
    for _a in articulations:
        if _a.get("course_id"):
            _eb_recs[_a["course_id"]].append(_a)
    elective_bucket_ids = set()
    for _cid, _recs in _eb_recs.items():
        _creds = {a.get("unified_title") for a in _recs}
        _elec = sum(1 for a in _recs if any("elective" in str(x).lower()
                    for x in (a.get("credit_recommendations") or [])))
        _cols = {c for a in _recs for c in (a.get("earned_by_colleges") or [])}
        if _recs and _elec / len(_recs) >= 0.8 and len(_creds) >= 5 and len(_cols) <= 3:
            elective_bucket_ids.add(_cid)

    # CCC GE credit for standardized exams — AP / IB / CLEP (2026-06-04). This
    # credit is set at the SYSTEM level (AP: AB 1985 / AA 17-20 / title 5 §55052;
    # IB+CLEP: title 5 §55052.5; current charts: ESLEI 24-35, 2024-06-25). The
    # authoritative anchor for an exam is its GE Area + min units — NOT a course-
    # identity fold (course-to-course credit is explicitly a LOCAL faculty
    # decision). Join each AP/IB/CLEP credential to its statewide GE-Area credit
    # so the CER card can headline it; local course titles vary, the GE Area does
    # not. Match: strip the program prefix, normalize, then exact/alias, else a
    # per-program char-prefix rule (e.g. IB "language a" → Arts and Humanities,
    # "language b" → N/A; bridges the CER's many old IB names to the chart).
    import re as _re
    _PROG_PREFIXES = (("Advanced Placement ", "AP"), ("AP ", "AP"),
                      ("IB ", "IB"), ("CLEP ", "CLEP"))
    def _ge_prog(s):
        for _pre, _p in _PROG_PREFIXES:
            if s.startswith(_pre):
                return _p, s[len(_pre):]
        return None, s
    def _ge_norm(s):
        return _re.sub(r"[^a-z0-9]+", " ", (s or "").replace("&", "and").lower()).strip()
    ge_doc = _load(os.path.join("reference", "ccc_ge_exam_credit.json")) or {}
    # per-program lookup: program -> (exact{norm:entry}, [(norm_prefix, entry)])
    ge_luts = {}
    for _prog, _pd in (ge_doc.get("programs") or {}).items():
        _exact, _prefixes = {}, []
        for _e in (_pd.get("exams") or []):
            _exact[_ge_norm(_e.get("exam", ""))] = _e
            for _al in (_e.get("aliases") or []):
                _exact[_ge_norm(_al)] = _e
            for _pf in (_e.get("prefix") or []):
                _prefixes.append((_ge_norm(_pf), _e))
        ge_luts[_prog] = (_exact, _prefixes)
    def _ge_lookup(ut):
        _prog, _rest = _ge_prog(ut)
        if not _prog or _prog not in ge_luts:
            return None, None
        _exact, _prefixes = ge_luts[_prog]
        _n = _ge_norm(_rest)
        _e = _exact.get(_n)
        if not _e:
            for _pfx, _ent in _prefixes:
                if _n == _pfx or _n.startswith(_pfx):
                    _e = _ent
                    break
        return _prog, _e

    # Per-credential "students served" (path 1, 2026-06-04): roll up
    # View_ArticulatedCollegeCourses.Students (per college×exhibit×course) to the
    # credential via exhibit_id → unified_title (the articulation crosswalk), so
    # the CER surfaces a student-impact figure for curation prioritization. SUM
    # across articulating colleges/courses — this view carries Students *counts*,
    # not student IDs, so it's a volume signal, not a distinct headcount. The
    # CustomReport file is fetched daily but NOT committed (PII policy, gitignored)
    # → absent in a clean checkout / local regen, present during the cron, so this
    # lights up on the next daily run. PRIVACY (Sam, 2026-06-04): small-cell
    # suppression — counts below the floor are masked as "<floor" and the exact
    # number is NEVER baked, so a credential served by a handful of students at
    # one college can't be singled out in the public payload.
    #
    # RAISED 5 → 10 (Sam, 2026-08-10). Sierra answers credential questions to an
    # unauthenticated public (cpl-chat ships --no-verify-jwt), and the student
    # aggregates already use k=10; two different floors for the same anonymous
    # asker was the inconsistency. Cost: 52 credentials that showed an exact
    # 5-9 now read "<10". The floor is EMITTED in _stats so consumers render the
    # mask from it — never hard-code "<5" again (that literal was in eight
    # places, one of which already printed the floor beside a stale "<5").
    SERVED_SUPPRESS_BELOW = 10
    exid_to_ut = {}
    for _a in articulations:
        _ex, _utx = _a.get("exhibit_id"), _a.get("unified_title")
        if _ex and _utx:
            exid_to_ut.setdefault(_ex, _utx)
    served_by_ut = Counter()
    carry_served = {}  # ut -> (students_served, served_suppressed); used when the CustomReport is absent
    if EXHIBIT_FILE and os.path.exists(EXHIBIT_FILE):
        try:
            with open(EXHIBIT_FILE, encoding="utf-8") as _f:
                _cr = json.load(_f)
            def _to_count(v):
                # Robust: int / float / numeric string (commas, decimals, whitespace)
                # → int; else None. The old int(v or 0) silently zeroed a "3.0"/"3,000"
                # string (ValueError), which would blank the whole column.
                if v is None or v == "" or isinstance(v, bool):
                    return None
                if isinstance(v, (int, float)):
                    return int(v)
                try:
                    return int(float(str(v).replace(",", "").strip()))
                except (ValueError, TypeError):
                    return None

            _ds_found = _row_n = _matched = _withn = _unparsed = _total = 0
            _ix = _il = None
            _cols_seen = []
            for _rep in (_cr if isinstance(_cr, list) else []):
                if "ArticulatedCollegeCourses" not in str(_rep.get("viewName", "")):
                    continue
                _ds_found = 1
                # Normalize column names (strip stray whitespace) before lookup.
                _cm = {str(c).strip(): i for i, c in enumerate(_rep.get("columnName", []))}
                _cols_seen = list(_cm.keys())
                _ix, _ic, _il = _cm.get("ExhibitID"), _cm.get("College"), _cm.get("Students")
                _rows = _rep.get("columnValue") or []
                _row_n = len(_rows)
                if _ix is None or _il is None:
                    continue
                for _row in _rows:
                    if _ic is not None and _ic < len(_row) and _row[_ic] in _TEST_COLLEGES:
                        continue
                    # Strip the raw ExhibitID before joining (guards stray whitespace).
                    _eid = str(_row[_ix]).strip() if (_ix < len(_row) and _row[_ix] is not None) else ""
                    _ut2 = exid_to_ut.get(_eid)
                    if not _ut2:
                        continue
                    _matched += 1
                    _n = _to_count(_row[_il] if _il < len(_row) else None)
                    if _n is None:
                        _unparsed += 1
                        continue
                    if _n > 0:
                        _withn += 1
                        _total += _n
                        served_by_ut[_ut2] += _n
            # Detailed diagnostic (counts only — no raw per-row student values) so a
            # "0 students" outcome is debuggable from the cron log without the PII file.
            print(f"  Students-served roll-up: {len(served_by_ut)} credentials, {_total} students "
                  f"(dataset_found={_ds_found} rows={_row_n} matched_exhibitid={_matched} "
                  f"students>0={_withn} unparseable={_unparsed} "
                  f"ExhibitID_col={_ix} Students_col={_il})")
            if _ds_found and (_ix is None or _il is None):
                print(f"    ⚠ required column missing — ExhibitID={_ix}, Students={_il}; columns present: {_cols_seen}")
            elif _ds_found and _row_n and _matched == 0:
                print(f"    ⚠ 0 of {_row_n} rows' ExhibitID matched the crosswalk ({len(exid_to_ut)} keys) — ID-format mismatch in View_ArticulatedCollegeCourses?")
            elif _matched and _withn == 0:
                print(f"    ⚠ {_matched} rows matched the crosswalk but none had a parseable Students>0 (unparseable={_unparsed}) — value-format issue in the Students column.")
        except (json.JSONDecodeError, IOError, TypeError, KeyError) as _e:
            print(f"  Students-served roll-up skipped (CustomReport unreadable: {_e})")
    else:
        # CustomReport absent (clean checkout / a session live-on-merge regen).
        # Rather than NULL the public Students column — which oscillates blank on
        # every CER ship until the next cron repopulates it — carry forward the
        # last cron-populated values from the existing committed payload. Only the
        # cron (with the PII CustomReport) ever computes fresh counts; a local
        # regen preserves them. Privacy-safe: the prior file already holds only
        # public values (exact ≥5, or the suppressed "<5" mask), no exact <5.
        if os.path.exists(out_js):
            try:
                with open(out_js, encoding="utf-8") as _pf:
                    _ptxt = _pf.read()
                _ptxt = _ptxt[_ptxt.index("=") + 1:].strip().rstrip(";")
                for _pr in (json.loads(_ptxt).get("unified_titles") or []):
                    if _pr.get("students_served") is not None or _pr.get("served_suppressed"):
                        carry_served[_pr.get("ut")] = (_pr.get("students_served"),
                                                       bool(_pr.get("served_suppressed")))
            except (ValueError, IOError, KeyError) as _e:
                carry_served = {}
        print(f"  Students-served roll-up skipped (CustomReport absent — carried forward "
              f"{len(carry_served)} prior values; refreshes on the daily cron)")

    # Per-credential ELIGIBLE CREDITS (units) from the NEW Exhibit CRs Catalog
    # (Sam 2026-06-09) — the long-blocked eligible side. _rollup_exhibit_cr_catalog
    # de-dupes the catalog's finer-grain row repetition (max per exhibit×skill×CR)
    # and SUMS credit UNITS up to the credential. Credits, not headcounts → no <5
    # suppression (not PII). Carries forward like students_served when the
    # CustomReport is absent (local / live-on-merge regen) so the column doesn't
    # oscillate blank. exid_to_ut was built above for students_served.
    # Title-bridge: the catalog's numeric ExhibitID is a different namespace from
    # the MAP… string id our crosswalk uses (the catalog also includes military/ACE
    # exhibits the articulation view excludes), so we join on the exhibit Title —
    # the only shared field. Map the MAP canonical exhibit_title → unified_title
    # from the articulations (which carry that canonical title).
    title_to_ut = {}
    for _a in articulations:
        _et, _u = _a.get("exhibit_title"), _a.get("unified_title")
        if _et and _u:
            title_to_ut.setdefault(_norm_title(_et), _u)
    eligible_by_ut = {}   # ut -> {eligible, transcribed, applied, in_review}
    carry_eligible = {}   # ut -> {…}; used when the CustomReport is absent
    if EXHIBIT_FILE and os.path.exists(EXHIBIT_FILE):
        try:
            with open(EXHIBIT_FILE, encoding="utf-8") as _f:
                _crc = json.load(_f)
            eligible_by_ut, _eldiag = _rollup_exhibit_cr_catalog(_crc, title_to_ut)
            print(f"  Exhibit-CR eligible roll-up: {_eldiag['credentials']} credentials "
                  f"(catalog rows={_eldiag['rows_seen']} matched_exhibitid={_eldiag['matched']} "
                  f"deduped_groups={_eldiag['groups']})")
            if _eldiag['rows_seen'] and _eldiag['matched'] == 0:
                print(f"    ⚠ 0 of {_eldiag['rows_seen']} catalog rows' ExhibitID matched the "
                      f"crosswalk ({len(exid_to_ut)} keys) — ID-format mismatch?")
        except (json.JSONDecodeError, IOError, TypeError, KeyError) as _e:
            print(f"  Exhibit-CR eligible roll-up skipped (CustomReport unreadable: {_e})")
    else:
        if os.path.exists(out_js):
            try:
                with open(out_js, encoding="utf-8") as _pf:
                    _ptxt = _pf.read()
                _ptxt = _ptxt[_ptxt.index("=") + 1:].strip().rstrip(";")
                for _pr in (json.loads(_ptxt).get("unified_titles") or []):
                    if _pr.get("eligible_credits") is not None:
                        carry_eligible[_pr.get("ut")] = {
                            "eligible": _pr.get("eligible_credits"),
                            "transcribed": _pr.get("transcribed_credits"),
                            "applied": _pr.get("applied_credits"),
                            "in_review": _pr.get("in_review_credits"),
                        }
            except (ValueError, IOError, KeyError):
                carry_eligible = {}
        print(f"  Exhibit-CR eligible roll-up skipped (CustomReport absent — carried forward "
              f"{len(carry_eligible)} prior values; refreshes on the daily cron)")

    # course_ids referenced by articulations — bounds the units lookup below.
    needed_cids = {a.get("course_id") for a in articulations if a.get("course_id")}
    # Per-(course_id,(subject,number)) representative units for the local-course
    # display (item 4, 2026-06-04): singletons carry exact typical_units;
    # corroborated memberships give modal member units per (subject,number).
    units_by_cid = {}

    # Build a discipline/top/title lookup per course_id. identities[cid] is the
    # primary source but is sometimes empty ({}), so cascade to the broader
    # catalogs (minted_courses → singletons → unified_courses clusters).
    course_meta = {}
    for cid, rec in identities.items():
        if rec:
            course_meta[cid] = {
                "title": rec.get("title", "") or "",
                "discipline": rec.get("discipline", "") or "",
                "top": rec.get("top_code", "") or "",
                "sys": rec.get("identity_system", "") or "",
            }
    for name, top_key in (
        ("coci_minted_courses.json", "courses"),
        ("coci_minted_singletons.json", "courses"),
        ("coci_unified_courses.json", "clusters"),
    ):
        doc = _load(name) or {}
        is_singletons = (name == "coci_minted_singletons.json")
        for cid, rec in (doc.get(top_key) or {}).items():
            _fresh_title = rec.get("common_title") or rec.get("title") or rec.get("unified_title") or ""
            # The minted/singleton catalogs are the CCR source of truth and are
            # re-keyed by every re-mint apply. The articulation doc's `identities`
            # map is NOT: the 2026-06-12 fold's slot-reuse permutation left 681 of
            # its 693 catalog-shared keys describing each slot's PRE-fold occupant
            # (S110 finding — CNST M1009 read "Finish Carpentry" while all three
            # members are "Tool and Equipment Applications"). So on overlap the
            # fresh catalog REPLACES the identities-sourced meta; identities still
            # covers keys absent from the catalogs (C-ID/CCN anchors).
            if cid not in course_meta or _fresh_title:
                course_meta[cid] = {
                    "title": _fresh_title,
                    "discipline": rec.get("discipline", "") or "",
                    "top": rec.get("top_code", "") or "",
                    "sys": rec.get("id_system") or rec.get("identity_system")
                           or ("Unified" if top_key == "clusters" else "M-ID"),
                }
            # A singleton has exactly one member, so typical_units IS that
            # member's units — capture it for the local-course display (item 4).
            if is_singletons and cid in needed_cids:
                u = rec.get("typical_units")
                if u is not None:
                    units_by_cid.setdefault(cid, {})[(rec.get("subject", ""), rec.get("course_number", ""))] = u
        del doc  # free the 28MB minted_courses promptly

    # Corroborated M-IDs: modal member units per (subject,number) (item 4).
    # Loaded once, gated on needed_cids so memory stays bounded.
    mem_doc = _load("coci_minted_memberships.json") or {}
    for cid, members in (mem_doc.get("memberships") or {}).items():
        if cid not in needed_cids:
            continue
        acc = defaultdict(Counter)
        for m in (members or []):
            u = m.get("units")
            if u is None:
                continue
            acc[(m.get("subject", ""), m.get("course_number", ""))][u] += 1
        d = units_by_cid.setdefault(cid, {})
        for key, ctr in acc.items():
            d.setdefault(key, ctr.most_common(1)[0][0])
    del mem_doc

    # Pre-aggregate raw-variant info from unified_titles.json
    raw_count_by_ut = Counter()
    quality_by_ut = {}
    confs_by_ut = defaultdict(list)
    raw_to_ut = {}  # raw_title → unified_title (for audit-tag rollup)
    raw_variants_by_ut = defaultdict(list)  # item 6: lean variant list per ut
    for raw_title, ent in ut_doc.items():
        # A leftover local title Sam removed from its canonical title (kb/_apply_left_map.py, S678): the row and its
        # history stay in the reference, but it is no longer one of that canonical title's local titles.
        if (ent.get("left_map") or {}).get("decision") == "removed":
            continue
        ut = ent.get("unified_title") or "(blank)"
        raw_count_by_ut[ut] += 1
        raw_to_ut[raw_title] = ut
        if ent.get("quality_flag"):
            quality_by_ut[ut] = ent["quality_flag"]
        confs_by_ut[ut].append(ent.get("confidence_title", 0))
        # Lean variant record {r:raw_title, c:confidence, q?:quality_flag} so the
        # expanded CER row can list the college-entered titles (item 6).
        _v = {"r": raw_title, "c": round(ent.get("confidence_title", 0) or 0, 2)}
        if ent.get("quality_flag"):
            _v["q"] = ent["quality_flag"]
        raw_variants_by_ut[ut].append(_v)

    # Pre-aggregate audit-tag counts per unified_title — sum across raw variants.
    # Falls back to {} if the audit file isn't generated yet (first-run / clean repo).
    audit_doc = _load(os.path.join("exhibit_audit", "latest.json")) or {}
    audit_tags_by_ut = defaultdict(lambda: Counter())
    for c in (audit_doc.get("title_cards") or []):
        ut = raw_to_ut.get(c.get("raw_title"))
        if not ut:
            continue
        for t in (c.get("tags") or []):
            audit_tags_by_ut[ut][t] += 1

    # Group articulations by credential
    art_by_ut = defaultdict(list)
    for a in articulations:
        ut = a.get("unified_title")
        if ut:
            art_by_ut[ut].append(a)

    # ── Identity consolidation for the CER view (display de-clutter, 2026-06-04)
    # Within ONE credential the same course shows up as many single-college M-IDs
    # whose TITLES differ only by level/format wording ("EMT" / "EMT Academy" /
    # "EMT (Basic)" / "EMT I" / "EMT Training" / "EMERGENCY MEDICAL TECH" …). The
    # CCR Suggested-merges worklist is deliberately level-SAFE so it won't merge
    # these, and coci_articulations.json is a static raw-M-ID artifact — so the CER
    # rendered 29 rows for EMT Certification when there are ~12 real courses (Sam's
    # screenshot review, 2026-06-04). Collapse them HERE — display only, NO identity
    # mutation, fully reversible (revert the code → the rows return) — via a course
    # FAMILY key: strip parentheticals + punctuation, expand EMT/Tech, drop a small
    # FORMAT word set (basic/training/academy/…) + bare section letters, sort the
    # remaining tokens. Whatever's LEFT is the distinguishing concept, so Lab /
    # Clinical / Refresher / First-Responder / Intro-to-EMS / National-Registry
    # stay distinct (their component word survives the strip).
    #
    # ORDINALS are the trap: blindly dropping "I/II/1/2" over-merges genuine course
    # SEQUENCES (Calculus I vs II, Spanish 1 vs 2, Paramedic 1/2/3/4). So ordinals
    # are level-SAFE by default — kept as a distinguishing `level` — EXCEPT when a
    # base title carries only ONE distinct level across the card (e.g. "EMT" + "EMT
    # I" with no "EMT II" → the ordinal is non-distinguishing → merge). That two-
    # pass rule collapses the EMT-Basic core to ONE row while keeping Calculus I≠II.
    # Honors Sam's "Core EMT-Basic only" call. The DURABLE identity merges are
    # queued separately in the worklist; this is the immediate declutter ("CER view
    # + worklist"). Scoped WITHIN a credential, so the blast radius is one card.
    # _fam_key + the _FAM_* constants are module-level (shared with the worklist's
    # co-articulation family signal in export_unified_courses).
    _SYS_RANK = {"CCN-ID": 0, "C-ID": 1, "M-ID": 2, "Unified": 3}
    _FAM_MERGE_SYS = {"M-ID", "Unified"}           # only surrogate identities fold;
                                                   # C-ID/CCN anchors stay 1 row each

    def _consolidate_arts(entries):
        """Fold same-family M-ID/Unified entries (within one credential) into one
        CER row. C-ID/CCN anchors and empty-key entries are NEVER merged (each
        stays its own row — anchors are authoritative + one-per-course, and their
        title is often blank so a family key would be unreliable). Representative =
        the cleanest (fewest-token) title, then stable cid. Unions the member local
        courses; lists the folded ids for a disclosure."""
        groups, order = {}, []
        for i, a in enumerate(entries):
            fk = _fam_key(a.get("title")) if a.get("sys") in _FAM_MERGE_SYS else ""
            # empty key (anchor / unkeyable title) → unique bucket, never merges
            gk = fk if fk else "~solo%d" % i
            if gk not in groups:
                groups[gk] = []
                order.append(gk)
            groups[gk].append(a)
        out = []
        for gk in order:
            members = groups[gk]
            if len(members) == 1:
                out.append(members[0])
                continue
            rep = min(members, key=lambda a: (_SYS_RANK.get(a.get("sys"), 9),
                                              len((a.get("title") or "").split()),
                                              a.get("cid", "")))
            lset = {}
            for a in members:
                for lc in (a.get("local") or []):
                    key = (lc.get("subj", ""), lc.get("num", ""), lc.get("t", ""))
                    if key not in lset:
                        lset[key] = {"colleges": set(), "u": lc.get("u")}
                    lset[key]["colleges"].update(lc.get("colleges") or [])
                    if lset[key]["u"] is None and lc.get("u") is not None:
                        lset[key]["u"] = lc.get("u")
            local = []
            for (s, n, t) in sorted(lset):
                ent = {"subj": s, "num": n, "t": t,
                       "colleges": sorted(lset[(s, n, t)]["colleges"])}
                if lset[(s, n, t)]["u"] is not None:
                    ent["u"] = lset[(s, n, t)]["u"]
                local.append(ent)
            out.append({"cid": rep["cid"], "sys": rep.get("sys", ""),
                        "title": rep.get("title", ""), "disc": rep.get("disc", ""),
                        "top": rep.get("top", ""), "local": local,
                        "merged": len(members),
                        "members": [{"cid": a["cid"], "sys": a.get("sys", ""),
                                     "title": a.get("title", "")}
                                    for a in members if a["cid"] != rep["cid"]]})
        return out

    sw_basis = _statewide_basis_titles(odir)

    rows = []
    for ut, _n in raw_count_by_ut.items():
        creds = cred_doc.get(ut, [])
        primary = creds[0] if creds else {}
        confs = confs_by_ut[ut]
        rc = Counter(round(c, 2) for c in confs)
        conf_modal = rc.most_common(1)[0][0] if rc else 0

        ut_arts = art_by_ut.get(ut, [])
        disc_counter, top_counter = Counter(), Counter()
        # Based on statewide: a statewide exhibit with a recommendation in MAP
        # (sw_basis, the Fact Sheet's set), or any CCC Collaborative articulation.
        statewide = ut in sw_basis
        has_local = False        # any non-CCC (Local/Industry/Apprenticeship/blank) articulation
        cpl_set = set()          # distinct CPL types across this credential's articulations
        ccc_recs = Counter()     # credit-recommendation strings from CCC rows (the statewide standard)
        all_recs = Counter()     # credit-recommendation strings from all rows (the generated modal)
        adopter_cols = set()     # colleges that earned ≥1 articulation (green-badge source; also in articulations[].local[])
        potential_cols = set()   # peer colleges that could adopt (adoption_leverage; orange-badge source)
        by_cid = defaultdict(list)
        for a in ut_arts:
            cid = a.get("course_id")
            if not cid:
                continue
            by_cid[cid].append(a)
            # coci_articulations.json normalises MAP's "CCC Collaborative" to
            # "CCC". Match either form so the badge survives a future kb-pipeline
            # change that re-introduces the long form.
            ct = a.get("collaborative_type") or ""
            is_ccc = (ct == "CCC" or ct == "CCC Collaborative")
            if is_ccc:
                statewide = True
            else:
                has_local = True
            cpl = (a.get("cpl_type_description") or "").strip()
            if cpl:
                cpl_set.add(cpl)
            for cr in (a.get("credit_recommendations") or []):
                if cr:
                    all_recs[cr] += 1
                    if is_ccc:
                        ccc_recs[cr] += 1
            adopter_cols.update(c for c in (a.get("earned_by_colleges") or []) if c)
            # Could-adopt is every college teaching a course in the M-ID (Sam, 2026-12-18).
            potential_cols.update(c for c in (a.get("adoption_leverage") or []) if c)
            m = course_meta.get(cid) or {}
            if m.get("discipline"):
                disc_counter[m["discipline"]] += 1
            if m.get("top"):
                top_counter[m["top"]] += 1

        disc_modal = disc_counter.most_common(1)[0][0] if disc_counter else ""
        top_modal = top_counter.most_common(1)[0][0] if top_counter else ""
        # Scope/CPL/credit-rec rollups (Session 29 CER enrichment):
        #   ccc_rec = the statewide standard credit rec (modal across CCC rows);
        #   gen_rec = the "generated" suggestion (modal across all rows) shown
        #     consideration-only when there's no CCC standard;
        #   potential = could-adopt colleges (leverage) minus those already adopted.
        ccc_rec = ccc_recs.most_common(1)[0][0] if ccc_recs else ""
        gen_rec = all_recs.most_common(1)[0][0] if all_recs else ""
        cpl_types = sorted(cpl_set)
        potential_cols -= adopter_cols

        articulations_out = []
        for cid, recs in by_cid.items():
            m = course_meta.get(cid) or {}
            # Collapse all local_courses across recs; track colleges per local-course pair.
            local_set = {}
            for r in recs:
                cols = r.get("earned_by_colleges", []) or []
                for lc in (r.get("local_courses") or []):
                    key = (lc.get("subject", ""), lc.get("number", ""), lc.get("title", ""))
                    if key not in local_set:
                        local_set[key] = set()
                    local_set[key].update(cols)
            cid_units = units_by_cid.get(cid) or {}
            local_list = []
            for (s, n, t), cs in sorted(local_set.items()):
                entry = {"subj": s, "num": n, "t": t, "colleges": sorted(cs)}
                u = cid_units.get((s, n))
                if u is not None:
                    entry["u"] = u
                local_list.append(entry)
            articulations_out.append({
                "cid": cid,
                "sys": m.get("sys", ""),
                "title": m.get("title", ""),
                "disc": m.get("discipline", ""),
                "top": m.get("top", ""),
                "local": local_list,
            })
        # Fold near-duplicate identities (same course, level/format title drift)
        # into one row BEFORE flagging/ordering, so the subject-outlier + header
        # counts operate on the consolidated set.
        articulations_out = _consolidate_arts(articulations_out)
        # Order common-course identities: official first (CCN-ID, C-ID), then M-ID / Unified.
        sys_order = {"CCN-ID": 0, "C-ID": 1, "M-ID": 2, "Unified": 3}
        articulations_out.sort(key=lambda x: (sys_order.get(x["sys"], 9), x["cid"]))

        # Noise flags (R1, 2026-06-04) — demote/flag non-substantive identities
        # in this credential's identity table (consumer renders the treatment):
        #   bucket  — an elective-bucket identity (computed globally above) →
        #             hidden in a collapsed disclosure, not counted in the header.
        #   outlier — a subject-outlier WITHIN this credential's set: its subject
        #             (the course_id's leading token) is a small minority vs the
        #             modal subject (e.g. a lone COMM identity in a History card).
        #             Kept visible but badged for curator review — it may be a
        #             legit cross-listing, so it's a candidate, not a verdict.
        # The modal subject is computed over the non-bucket entries so a bucket
        # can't distort it. Only meaningful once a credential has ≥4 identities.
        _real = [x for x in articulations_out if x["cid"] not in elective_bucket_ids]
        _subjc = Counter(str(x["cid"]).split()[0] for x in _real if x.get("cid"))
        _modal_subj = _subjc.most_common(1)[0][0] if _subjc else ""
        _nreal = len(_real)
        for x in articulations_out:
            if x["cid"] in elective_bucket_ids:
                x["bucket"] = 1
            else:
                _s = str(x["cid"]).split()[0] if x.get("cid") else ""
                if _nreal >= 4 and _s and _s != _modal_subj and _subjc[_s] <= max(1, 0.25 * _nreal):
                    x["outlier"] = 1

        audit_tags = dict(audit_tags_by_ut.get(ut, {}))
        issuer_val = primary.get("issuing_agency")
        # All distinct issuing agencies across this title's credential records —
        # a credential can be certified by several bodies (Rule 4: Fire
        # Inspector I ⇒ ICC/NFPA/SFT/…). Emitted only when >1 so the payload
        # stays lean; the consumer renders a "+N" chip (Session 104).
        issuer_all, _iseen = [], set()
        for _cr in creds:
            _ia = (_cr.get("issuing_agency") or "").strip()
            if _ia and _ia not in _iseen:
                issuer_all.append(_ia)
                _iseen.add(_ia)
        trainer_val = primary.get("training_agency")
        family_val = next((c.get("family") for c in creds if c.get("family")), "")
        # Every distinct training site across the records, emitted only when >1
        # (the issuers pattern); a curator's list (the Exhibits panel's
        # training_sites, resolved by kb/_apply_credential_review.py) replaces it
        # below and carries the college each site trains for.
        trainer_all = []
        for _cr in creds:
            _ta = (_cr.get("training_agency") or "").strip()
            if _ta and {"site": _ta} not in trainer_all:
                trainer_all.append({"site": _ta})
        qflag_val = quality_by_ut.get(ut)
        # System-level GE-Area credit for AP/IB/CLEP exams (ESLEI 24-35 charts).
        # None for non-exam credentials + exams not on the 2024 charts (AP African
        # American Studies / Physics B / …; CLEP English Literature / Trigonometry).
        _prog, _ge = _ge_lookup(str(ut))
        ge_credit_out = None
        if _ge:
            ge_credit_out = {"program": _prog, "exam": _ge.get("exam", ""),
                             "areas": _ge.get("areas", []), "units": _ge.get("min_units"),
                             "na": bool(_ge.get("na")), "areas_all": bool(_ge.get("areas_all"))}
            if _ge.get("note"):
                ge_credit_out["note"] = _ge["note"]
        # Student-impact figure — small-cell-suppressed below 5: exact count baked
        # only when ≥5; 1-4 → served_suppressed (shown "<5", exact never leaves the
        # cron); 0 / no data → neither. SOURCE = the catalog's TotalStudentsForCR
        # (via the working Title-bridge): the original View_ArticulatedCollegeCourses
        # source is id-mismatched (numeric ExhibitID vs our MAP… crosswalk → 0
        # matches) AND has no exhibit Title to bridge, so the catalog is the path
        # that resolves. (served_by_ut still computes + logs its diagnostic above.)
        _served = (eligible_by_ut.get(ut) or {}).get("students", 0) if eligible_by_ut else 0
        if eligible_by_ut:
            students_served = _served if _served >= SERVED_SUPPRESS_BELOW else None
            served_suppressed = bool(0 < _served < SERVED_SUPPRESS_BELOW)
        else:
            # No fresh catalog this run → carry forward last cron values (else null).
            students_served, served_suppressed = carry_served.get(ut, (None, False))
        # Eligible-credit FUNNEL (units) from the Exhibit CRs Catalog. Credit UNITS,
        # not headcounts → no suppression. Cron path uses the fresh roll-up; else
        # carry forward. None (renders "—") = no catalog match; 0.0 = matched but
        # no eligible credit yet. eligible − transcribed = "credit waiting to be
        # unlocked" (computed consumer-side).
        _elig = eligible_by_ut.get(ut) if eligible_by_ut else carry_eligible.get(ut)
        eligible_credits = transcribed_credits = applied_credits = in_review_credits = None
        if _elig:
            eligible_credits = _elig.get("eligible")
            transcribed_credits = _elig.get("transcribed")
            applied_credits = _elig.get("applied")
            in_review_credits = _elig.get("in_review")
        row = {
            "ut": ut,
            "ge_credit": ge_credit_out,
            "students_served": students_served,
            "served_suppressed": served_suppressed,
            "eligible_credits": eligible_credits,
            "transcribed_credits": transcribed_credits,
            "applied_credits": applied_credits,
            "in_review_credits": in_review_credits,
            "raw_count": raw_count_by_ut[ut],
            "raw_variants": sorted(raw_variants_by_ut.get(ut, []), key=lambda v: v["r"]),
            "issuer": issuer_val,
            **({"issuers": issuer_all} if len(issuer_all) > 1 else {}),
            "trainer": trainer_val,
            **({"trainers": trainer_all} if len(trainer_all) > 1 else {}),
            # The credential family the title belongs to (Sam, 2026-11-11: each ASE bundle stays its own title
            # and carries the family; kb/_apply_credential_review.py promote_families). Emitted only when set.
            **({"family": family_val} if family_val else {}),
            "conf_title": conf_modal,
            "conf_issuer": primary.get("confidence_issuer", 0),
            "quality_flag": qflag_val,
            "disc_modal": disc_modal,
            "top_modal": top_modal,
            "statewide": statewide,
            "has_local": has_local,
            "cpl_types": cpl_types,
            "ccc_rec": ccc_rec,
            "gen_rec": gen_rec,
            "potential_colleges": sorted(potential_cols),
            "audit_tags": audit_tags,
            "audit_tag_total": sum(audit_tags.values()),
            "articulations": articulations_out,
            "n_articulation_lines": sum(len(a["local"]) for a in articulations_out),
        }
        # Apply curator overrides (Mode A: non-identity fields only). When a
        # field is overridden, the AI baseline gets preserved on _original_*
        # so the runtime applyOverlay() can show the "originally: X" hint.
        ov = review_overrides.get(ut)
        if ov:
            if "issuing_agency_override" in ov:
                row["_original_issuer"] = issuer_val
                row["issuer"] = ov["issuing_agency_override"] or None
            if "training_agency_override" in ov:
                row["_original_trainer"] = trainer_val
                row["trainer"] = ov["training_agency_override"] or None
            if ov.get("training_sites") is not None:
                row["trainers"] = ov["training_sites"]
            if "quality_flag_override" in ov:
                row["_original_quality_flag"] = qflag_val
                row["quality_flag"] = ov["quality_flag_override"] or None
            # PR-5b/0 — Mode-A display override for unified_title. IMPORTANT:
            # `ut` stays as the original (it's the overlay key — Supabase rows
            # are keyed by `_CREDENTIAL_REVIEW::<original>`, and the JS-side
            # `overlay[r.unified_title]` lookup needs the original to find
            # the override). Only the display field changes. Mode B (actual
            # rename of the source JSONs + key) is Cred-Ref PR-5b/1.
            if ov.get("unified_title_override"):
                row["_original_display_title"] = ut
                row["display_title"] = ov["unified_title_override"]
            if ov.get("reviewed_by"):
                row["curated_by"] = _public_curator(ov["reviewed_by"])
            if ov.get("reviewed_at"):
                row["curated_at"] = ov["reviewed_at"]
        rows.append(row)

    rows.sort(key=lambda r: r["ut"].lower())

    # PR-3 grouping: include a 2-digit-TOP → category title map so the
    # Credential Reference tab can show "TOP 12 — Health" instead of just
    # "12" when grouping. Lifted from kb/discipline_canonical_subj4.json
    # (the same source the CSC tab uses for its TOP categories).
    top_categories = {}
    disc_seed = _load("discipline_canonical_subj4.json") or {}
    for _disc, _rec in (disc_seed.get("disciplines") or {}).items():
        k = _rec.get("top_category_2digit")
        t = _rec.get("top_category_title")
        if k and t and k not in top_categories:
            top_categories[k] = t

    payload = {
        "_generated_at": _dt.now(_tz.utc).isoformat(timespec="seconds"),
        "_generated_by": "excel_to_dashboard.py:export_credential_reference()",
        "_stats": {
            "unified_titles": len(rows),
            "articulated_titles": sum(1 for r in rows if r["articulations"]),
            "total_articulation_lines": sum(r["n_articulation_lines"] for r in rows),
            "statewide_titles": sum(1 for r in rows if r["statewide"]),
            # Consumers render the students_served mask as "<" + this value.
            # Emitted so the label can never drift from the threshold.
            "served_suppress_below": SERVED_SUPPRESS_BELOW,
        },
        "top_categories": top_categories,
        # MQ discipline → GE division(s), for the consumer's GE-Area coherence
        # check (an articulated course whose discipline's division is disjoint
        # from the exam's GE Area → "⚠ off GE Area"). From ccc_ge_exam_credit.json.
        "disc_ge_areas": (ge_doc.get("discipline_ge_areas") or {}),
        "unified_titles": rows,
    }
    with open(out_js, "w", encoding="utf-8") as f:
        f.write("window.CPL_CREDENTIAL_REFERENCE = ")
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    sz = os.path.getsize(out_js)
    s = payload["_stats"]
    print(f"  Credential Reference: wrote {sz//1024} KB "
          f"({s['unified_titles']} unified titles · {s['articulated_titles']} articulated · "
          f"{s['total_articulation_lines']} local-course lines · {s['statewide_titles']} statewide)")
    print(f"    noise suppression: {len(elective_bucket_ids)} elective-bucket "
          f"identit{'y' if len(elective_bucket_ids)==1 else 'ies'} demoted "
          f"({', '.join(sorted(elective_bucket_ids)) or 'none'})")
    _gec = Counter(_r["ge_credit"]["program"] for _r in rows if _r.get("ge_credit"))
    print(f"    CCC GE exam credit (ESLEI 24-35): {sum(_gec.values())} credentials joined "
          f"(AP {_gec.get('AP',0)} · IB {_gec.get('IB',0)} · CLEP {_gec.get('CLEP',0)})")


# ── Raw-title mojibake repair (Sam, 2026-06-12) ─────────────────────
# Some colleges' COCI course titles carry encoding artifacts (UTF-8 read as
# cp1252, once or twice): "IntroductionÃ‚Â To..." (double-encoded NBSP),
# "Learnerâ€™s", "FolklÃ³rico". The dashboard repairs them for display and
# FLAGS the member rows (e:1 → the CCR "fix in COCI" chip) + queues every
# correction in kb/coci_title_corrections.json so the source records can be
# fixed in COCI. Mirror logic: kb/_normalize_common_titles.py fix_mojibake()
# (identity-level titles) — keep the two in sync.
_MOJIBAKE_PAIRS = [  # longest-first; remnants the decode loop can't round-trip
    ("Ã¢â‚¬â„¢", "'"), ("â€™", "'"), ("Ã¢â‚¬Ëœ", "'"), ("â€˜", "'"),
    ("Ã¢â‚¬â€œ", "–"), ("â€“", "–"), ("Ã¢â‚¬â€\x9d", "—"), ("â€”", "—"),
    ("Ã¢â‚¬Å“", '"'), ("â€œ", '"'), ("Ã¢â‚¬Â\x9d", '"'), ("â€\x9d", '"'),
    ("Ã©", "é"), ("Ã±", "ñ"), ("Ã¡", "á"), ("Ã³", "ó"), ("Ã­", "í"),
    ("Ã‚Â", " "), ("Ã‚â", " "), ("ã‚â", " "), ("Â ", " "), ("Â", ""),
]
_MOJIBAKE_HINT = re.compile(r"[ÃÂ]|â€|ã‚â")


# ⚠️ CITRUS / COLLEGE OF THE DESERT SHARED CONTROL NUMBERS (COBIx, 2026-12-02,
# COB-89 item 6). The COCI list export files 110 College of the Desert courses
# under BOTH colleges' names. Live COCI's Control Number filter returns one row,
# school DESERT, for every number sampled (12 of 12), and Citrus carries its own
# counterpart under its own number (CCC000184388 MUS 002 is Desert's; Citrus's
# Harmony II is MUSE 104 on CCC000419209). The Citrus rows are false and are
# dropped at ingest. Where the two rows carry the same course code and different
# titles, the Citrus-labeled row's title is the one live COCI shows, so the
# Desert row takes it. ONE data error, never a two-college rule: a third college
# on the number leaves every row alone.
#
# ⚠️ PINNED, NOT OPEN-ENDED (COBIx's review of #4108). Only the numbers in
# kb/reference/coci_false_college_rows.json drop, each with its evidence. A
# Citrus + Desert number NOT on that list keeps both rows and is written to the
# queue's `unlisted_pairs`, which kb/_collect_hunts.py turns into a hunt row, so a
# new pair or a reverse case is never dropped silently. The queue
# (kb/coci_false_college_rows_dropped.json) is the undo record: removing a number
# from the list restores its row at the next regen. SkyView reads the same list
# (prototype/build_ccr_atlas.py embeds it; prototype/ccr_universe.js::falseCollegeCns).
FALSE_CN_DROP_COLLEGE = "Citrus College"
FALSE_CN_KEEP_COLLEGE = "College of the Desert"
FALSE_CN_LIST = os.path.join("kb", "reference", "coci_false_college_rows.json")
FALSE_CN_QUEUE = os.path.join("kb", "coci_false_college_rows_dropped.json")


def load_false_college_list(root):
    """The pinned control numbers (a set). A missing file pins nothing, so nothing drops."""
    path = os.path.join(root, FALSE_CN_LIST)
    if not os.path.exists(path):
        return set()
    with open(path, encoding="utf-8") as f:
        return {r["control_number"] for r in json.load(f).get("rows") or []}


def drop_false_college_rows(cn_rows, cid_rows, ccn_rows, colleges, listed):
    """Drop the false Citrus copies of the LISTED numbers from the COCI-list join indexes, in place.

    cn_rows / cid_rows / ccn_rows map a key to ent dicts ({"c": college index,
    "n": code, "t": title, ...}) shared by object across the three indexes.
    Returns {"numbers": [...], "dropped": [...], "retitled": [...], "unlisted_pairs": [...],
    "listed_not_paired": [...]}.
    """
    def name(e):
        return str(colleges[e["c"]]).strip()

    def code(e):
        return " ".join(str(e.get("n") or "").split()).upper()

    numbers, gone, dropped, retitled, unlisted = [], set(), [], [], []
    for cn in sorted(cn_rows):
        ents = cn_rows[cn]
        if {name(e) for e in ents} != {FALSE_CN_DROP_COLLEGE, FALSE_CN_KEEP_COLLEGE}:
            continue
        drop = [e for e in ents if name(e) == FALSE_CN_DROP_COLLEGE]
        keep = [e for e in ents if name(e) == FALSE_CN_KEEP_COLLEGE]
        if cn not in listed:
            unlisted.append({"control_number": cn,
                             "citrus": sorted({e.get("n") or "" for e in drop}),
                             "desert": sorted({e.get("n") or "" for e in keep})})
            continue
        for k in keep:
            twin = [e for e in drop if code(e) == code(k) and (e.get("t") or "")]
            if twin and twin[0]["t"] != (k.get("t") or ""):
                retitled.append({"control_number": cn, "course": k.get("n"),
                                 "was": k.get("t") or "", "now": twin[0]["t"]})
                k["t"] = twin[0]["t"]
        numbers.append(cn)
        gone.update(id(e) for e in drop)
        dropped.extend({"control_number": cn, "college": FALSE_CN_DROP_COLLEGE,
                        "code": e.get("n") or "", "title": e.get("t") or ""} for e in drop)
        cn_rows[cn] = keep
    for idx in (cid_rows, ccn_rows):
        for key in list(idx):
            left = [e for e in idx[key] if id(e) not in gone]
            if left:
                idx[key] = left
            else:
                del idx[key]
    return {"numbers": numbers, "dropped": dropped, "retitled": retitled,
            "unlisted_pairs": unlisted, "listed_not_paired": sorted(set(listed) - set(numbers))}


def write_false_college_queue(root, result, today=None):
    """Write the drop queue beside the other COCI source-error queues. Deterministic: sorted, no
    timestamp, and an unlisted pair keeps the `first_seen` the previous queue gave it, so the file is
    a no-op diff while the source is unchanged. `first_seen` dates the hunt row's recheck."""
    import datetime as _d
    path = os.path.join(root, FALSE_CN_QUEUE)
    seen = {}
    if os.path.exists(path):
        try:
            with open(path, encoding="utf-8") as f:
                seen = {u["control_number"]: u.get("first_seen")
                        for u in json.load(f).get("unlisted_pairs") or []}
        except (ValueError, KeyError, TypeError, OSError) as e:
            # Never silent (COBIx on #4108): an unreadable queue resets every unlisted pair's first_seen to today,
            # which moves its hunt row's recheck date later.
            print(f"  ⚠️ {FALSE_CN_QUEUE} could not be read ({e.__class__.__name__}); "
                  f"first_seen dates of unlisted Citrus / Desert pairs reset to today")
            seen = {}
    day = today or _d.date.today().isoformat()
    unlisted = [dict(u, first_seen=seen.get(u["control_number"]) or day) for u in result["unlisted_pairs"]]
    doc = {
        "_purpose": ("COCI source-data error queue: the false Citrus College copies of College of the Desert "
                     "courses that the ingest dropped, only for the control numbers pinned in "
                     "kb/reference/coci_false_college_rows.json (COBIx, 2026-12-02). `retitled` is each Desert "
                     "row that took live COCI's wording from its Citrus twin. `unlisted_pairs` are Citrus + "
                     "Desert numbers NOT on the list: both rows are kept and kb/_collect_hunts.py files a hunt "
                     "row. Removing a number from the list restores its row at the next regen. "
                     "Regenerated each run by export_unified_courses()."),
        "listed": len(result["numbers"]) + len(result["listed_not_paired"]),
        "dropped_count": len(result["dropped"]),
        "dropped": sorted(result["dropped"], key=lambda x: (x["control_number"], x["code"], x["title"])),
        "retitled": sorted(result["retitled"], key=lambda x: (x["control_number"], str(x["course"]))),
        "unlisted_pairs": sorted(unlisted, key=lambda x: x["control_number"]),
        "listed_not_paired": result["listed_not_paired"],
    }
    with open(path, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=1)
        f.write("\n")
    return doc


def _fix_text_encoding(s):
    """Repair mojibake in a raw COCI text field. Returns (fixed, changed).

    The cp1252→UTF-8 decode loop only "succeeds" when the characters map to
    VALID UTF-8 byte sequences — honest text (including accented Spanish)
    never does, so it cannot be harmed. Sequences the loop can't round-trip
    (e.g. the NBSP artifact whose payload byte was flattened to a plain
    space upstream) fall through to the explicit pair map. NBSPs become
    plain spaces; whitespace runs collapse."""
    if not s or not _MOJIBAKE_HINT.search(s):
        return s, False
    orig = s
    for _ in range(3):
        try:
            cand = s.encode("cp1252").decode("utf-8")
        except (UnicodeEncodeError, UnicodeDecodeError):
            break
        if cand == s:
            break
        s = cand
    for bad, good in _MOJIBAKE_PAIRS:
        if bad in s:
            s = s.replace(bad, good)
    s = s.replace(" ", " ")
    s = re.sub(r"\s{2,}", " ", s).strip()
    return s, s != orig


def flatten_merge_chains(merge_into):
    """Resolve each merge source to the END of its chain, in place.

    A curator can merge X into Y today and merge Y into a comprehensive Z next
    month; the overlay then holds BOTH hops and Y is simultaneously a source and
    a target. The row loops skip a source, but the merge-target loop does not
    skip a target that is itself a source — so Y rendered as its own row while
    ALSO being folded into Z, and X's members stayed attributed to Y instead of
    reaching Z. Following each source to the end of its chain is what the two
    decisions together mean: X belongs wherever Y ended up.

    Measured on the 2026-08-24 overlay: 22,538 merges are direct, 490 are two
    hops, 18 are three, and 340 identities were rendering only because they were
    a target while also a source (91 of them ESL, after the Session-187 fold
    folded identities other curators had already merged into).

    There are no cycles today. The `seen` guard is for the day one appears: a
    cycle keeps the hop it already had rather than hanging the build, because a
    generator that spins is a worse failure than one that renders a stale edge.
    """
    for src in list(merge_into):
        first = merge_into[src]
        tgt, seen = first, {src}
        while tgt in merge_into and tgt not in seen:
            seen.add(tgt)
            tgt = merge_into[tgt]
        # Walking back onto the source means a cycle. Keep the hop the overlay
        # actually recorded: writing merge_into[src] = src would make the row a
        # member of itself, which is a worse artifact than a stale edge and is
        # invisible in a way the stale edge is not.
        merge_into[src] = first if tgt == src else tgt
    return merge_into


_STATE_CREDIT = {"C": "Credit", "E": "Noncredit Enhanced", "N": "Noncredit"}


def state_list_course_fields(xlsx_path, wanted):
    """Fields for re-homed courses the identity file does not hold, read from the state list.

    A `CN:<control number>` curation row re-homes one college course, and
    export_unified_courses() fills that course's subject, units, TOP and credit
    status from the identity file (the memberships and the singletons). A course
    a person assigns from the Courses List's Needs an M-ID pile is in neither
    file, so it contributed nothing: a common course minted from one landed with
    no subject, no credit status and no TOP (measured 2026-11-20 by
    kb/_assign_from_panel_dryrun.py: 12 of 12). This reads those courses from the
    state list itself and returns {control number: a record shaped like a
    memberships entry}.

    The first state-list row wins for a control number that names more than one
    course: it is the row `_leaf_cns` shows for a `CN:` key. Credit status follows
    the Courses List's own rule (kb/_build_coci_lookup.py credit_char), so the row
    and the List agree about the same course. The TOP is the bare code, the form
    the catalog and singleton records carry. Reads nothing when `wanted` is empty.
    """
    wanted = {" ".join(str(c).split()).upper() for c in (wanted or []) if str(c).strip()}
    out = {}
    if not wanted or not os.path.exists(xlsx_path):
        return out
    kb_dir = os.path.join(SCRIPT_DIR, "kb")
    if kb_dir not in sys.path:
        sys.path.insert(0, kb_dir)
    from _build_coci_lookup import credit_char
    from openpyxl import load_workbook
    wb = load_workbook(xlsx_path, read_only=True)
    try:
        rit = wb[wb.sheetnames[0]].iter_rows(values_only=True)
        next(rit, None)  # header
        for row in rit:
            if not row or not row[0]:
                continue
            ctrl = " ".join(str(row[1]).split()).upper() if row[1] is not None else ""
            if ctrl not in wanted or ctrl in out:
                continue
            units = row[5] if isinstance(row[5], (int, float)) else None
            out[ctrl] = {
                "college": str(row[0]).strip(), "control_number": ctrl,
                "subject": str(row[2]).strip() if row[2] is not None else "",
                "course_number": str(row[3]).strip() if row[3] is not None else "",
                "title": str(row[4]).strip() if row[4] is not None else "",
                "units": units,
                "credit_status": _STATE_CREDIT.get(credit_char(row[6], row[5])),
                "top_code": str(row[8] or "").partition(":")[0].strip() or None,
            }
            if len(out) == len(wanted):
                break
    finally:
        wb.close()
    return out


def _legacy_title_key(t):
    """Strict title key for the curated-anchor duplicates lane: lowercase,
    punctuation and whitespace collapsed. Deliberately NOT _sug_sig — that
    signature drops level words and digits so variants converge; a duplicate here
    must be the SAME title (the Z-band retirement's duplicates.json rule)."""
    return re.sub(r"[^a-z0-9]+", " ", str(t or "").lower()).strip()


def _legacy_disc_key(d, alias_rev):
    """Discipline key for the curated-anchor duplicates lane. The May anchors
    spell a few disciplines their own way ("English as a Second Language (ESL)",
    "Theater Arts"): strip a trailing parenthetical, then resolve through
    kb/discipline_aliases.json (alias -> canonical) — the same resolution the
    Z-band retirement dry run applied when it wrote duplicates.json."""
    d = str(d or "").strip()
    bare = re.sub(r"\s*\([^)]*\)\s*$", "", d).strip()
    return alias_rev.get(d) or alias_rev.get(bare) or bare or d


def legacy_anchor_duplicate_groups(cc, cat, sg, merge_into, rows, disc_of=None, disc_aliases=None):
    """The curated common-course anchors' duplicates, as a worklist lane.

    kb/common_courses.json carries the May 2026 curated common-course draft —
    218 M-ID anchors (re-keyed by the 2026-09-03 Z-band retirement, each stamped
    `_zband_retired_from`) that render as locked, read-only rows on the CCR tab.
    130 of them (the retirement receipt's duplicates.json) carry exactly the
    title and discipline of an identity already in the minted catalog. The
    retirement did not merge them — "a curator's merge worklist after the fold,
    not folded by it" — so this lane offers each pair to the curator, one group
    per anchor:

        members = the live catalog twin(s) FIRST, the anchor LAST

    The worklist's own survivor rule then sets the direction (targetMemberOf in
    unified_courses.js: the first non-Stand-Alone member, CCN > C-ID > M-ID). A
    multi-college catalog course keeps its identity and the anchor folds into
    it — the memberships, articulations, promotions and mirror classes keyed by
    the twin stay untouched and a memberless duplicate row retires. When the
    only twin is a single-college Stand-Alone, the anchor is the survivor and
    gains that course as its member. Nothing here writes: a Confirm is the same
    merge_into row every other lane writes, and the curator can flip the star.

    Recomputed on every build from the live catalog, so the lane shrinks as the
    curator confirms and never names a dead id: an anchor already carrying
    merge_into is skipped; a twin that was merged away resolves through the
    flattened merge_into map (Phase B and routing folds included when this runs
    after them) to its live target; a twin resolving to the anchor itself is
    dropped (already merged in); a C-ID anchor in the file is not this lane's
    (an identity duplicating an official id is the evidence lane's job).

    Args: cc — the anchor file; cat / sg — the minted courses / singletons
    ('courses' dicts); merge_into — flattened source -> target; rows — the live
    payload rows (a displayed twin's title, discipline, units and member count
    come from its row); disc_of(id, base) — the curated-discipline resolver
    (default: the record's own discipline); disc_aliases — kb/discipline_aliases
    .json's {canonical: [alias, ...]} (spelling variants on either side resolve
    to the canonical name before matching; a trailing parenthetical is dropped).
    """
    disc_of = disc_of or (lambda cid, base: base)
    alias_rev = {a: canon for canon, alts in (disc_aliases or {}).items() for a in (alts or [])}
    nt = _legacy_title_key
    dk = lambda d: _legacy_disc_key(d, alias_rev)
    tindex = {}
    for src in (cat, sg):
        for cid, v in src.items():
            key = (dk(disc_of(cid, v.get("discipline"))), nt(v.get("common_title")))
            if key[0] and key[1]:
                tindex.setdefault(key, []).append(cid)
    row_by_id = {r["id"]: r for r in rows}
    k_pri = {"CCN-ID": 0, "C-ID": 1, "M-ID": 2, "Unified": 3}

    def live(i):
        seen = set()
        while i in merge_into and i not in seen:
            seen.add(i)
            i = merge_into[i]
        return i

    def member_of(i):
        r = row_by_id.get(i)
        if r is not None:
            return {"id": i, "t": r.get("title"), "s": ";".join(r.get("subj") or []),
                    "u": r.get("units"), "k": r.get("id_system") or "M-ID",
                    "d": r.get("disc"), "n": r.get("members")}
        v = sg.get(i)
        if v is not None:
            return {"id": i, "t": v.get("common_title"), "s": v.get("subject") or "",
                    "u": v.get("typical_units"), "k": "Stand-Alone", "g": 1,
                    "d": disc_of(i, v.get("discipline")), "n": 1}
        v = cat.get(i) or {}
        # A row-less live target (a descriptor id no row carries): infer the
        # system from the id shape, the way applyMergeLocal does client-side.
        if re.search(r"\sC\d{4}", i):
            k = "CCN-ID"
        elif re.search(r"\sM[0-9A-Z]{4}H?\b", i):   # H: an Honors M-ID (kb/honors_of.py)
            k = "M-ID"
        else:
            k = "C-ID"
        return {"id": i, "t": v.get("common_title") or i, "s": v.get("subject") or "",
                "u": v.get("typical_units"), "k": k, "d": disc_of(i, v.get("discipline")),
                "n": v.get("corroboration_members")}

    groups = []
    for aid, v in cc.items():
        if v.get("id_system") != "M-ID" or aid in merge_into:
            continue
        key = (dk(v.get("discipline")), nt(v.get("common_title")))
        twins = []
        for t in tindex.get(key, []):
            if t == aid:
                continue
            lt = live(t)
            if lt == aid or lt in twins:
                continue
            twins.append(lt)
        if not twins:
            continue
        mems = [member_of(t) for t in twins]
        mems.sort(key=lambda m: (k_pri.get(m["k"], 9), -(m.get("n") or 0), m["id"]))
        anchor = {"id": aid, "t": v.get("common_title"), "s": v.get("subject") or "",
                  "u": v.get("typical_units"), "k": "M-ID", "d": v.get("discipline"),
                  "anchor": 1}
        g = {"sig": v.get("common_title") or aid, "n": len(mems) + 1, "score": 1.0,
             "anchor": aid, "origin": v.get("origin"), "members": mems + [anchor]}
        if v.get("reviewed_by"):
            g["reviewed_by"] = _public_reviewer(v["reviewed_by"])
        if v.get("reviewed_at"):
            g["reviewed_at"] = str(v["reviewed_at"])[:10]
        if v.get("_notes"):
            g["note"] = v["_notes"]
        if v.get("source_college_count"):
            g["n_src"] = v["source_college_count"]
        groups.append(g)
    # A multi-college catalog twin first (the twin keeps its identity), the
    # single-college twins after (the anchor survives); then discipline, title.
    groups.sort(key=lambda g: (g["members"][0]["k"] == "Stand-Alone",
                               g["members"][-1].get("d") or "", g["sig"]))
    return groups


def _units_from_members(shown, fallback, units, curated):
    """The unit range and scalar a displayed M-ID row shows (Sam, 2026-09-27:
    units never split an identity, so a row shows the range of what it joins).

    `shown` is the unit figures of the members the row displays (_row_ents),
    `fallback` its memberships' figures, used only when the raw catalog is
    absent, `units` the row's scalar and `curated` whether a curator set it.
    Returns (lo, hi, units): lo and hi are None unless the figures differ. The
    scalar changes only where it is wrong, missing or a figure no displayed
    member carries, and never when curated: it takes the members' modal, or
    None on a tie, where the range alone says it."""
    from collections import Counter
    us = shown or fallback
    lo = hi = None
    if us and min(us) != max(us):
        lo, hi = min(us), max(us)
    if shown and not curated and units not in shown:
        top2 = Counter(shown).most_common(2)
        units = None if len(top2) > 1 and top2[0][1] == top2[1][1] else top2[0][0]
    return lo, hi, units


def _cid_claim_holds():
    """COCI C-ID claims set aside: {normalized control number: hold}. See
    kb/reference/cid_claim_holds.json for the four signals a hold requires."""
    path = os.path.join(SCRIPT_DIR, "kb", "reference", "cid_claim_holds.json")
    try:
        with open(path, encoding="utf-8") as f:
            doc = json.load(f)
    except (IOError, ValueError):
        return {}
    out = {}
    for h in doc.get("holds", []):
        cn = " ".join(str(h.get("control_number") or "").split()).upper()
        if cn and h.get("claimed_cid"):
            out[cn] = h
    return out


def articulation_rollup(art_ident, earned, mids):
    """(adopted, potential) college name lists rolled up across member ids.
    adopted = colleges that earned >=1 articulation; potential = offering minus
    adopted. Empty unless at least one member carries an identities entry
    (kb/coci_articulations.json): a member with no entry contributes nothing,
    which is why kb/_identities_rebuild.py keeps every articulated id's entry.
    Top-level so that builder and its test call this rule, not a copy."""
    off, ad, any_art = set(), set(), False
    for m in mids:
        ident = art_ident.get(m)
        if ident:
            any_art = True
            off |= set(ident.get("colleges_offering", []))
            ad |= set(earned.get(m, set()))
    return (sorted(ad), sorted(off - ad)) if any_art else ([], [])


def export_unified_courses():
    """Build the Unified Courses tab data (window.CPL_UNIFIED_COURSES in
    unified_courses_data.js) + the full xlsx export, from the kb/coci_*.json
    staging files. Writes an empty global if the KB files are absent so the
    tab degrades gracefully. STAGING data — does not touch curated KB files."""
    from datetime import datetime as _dt
    from collections import Counter as _Counter
    # UC_KB_DIR / UC_OUT_DIR are a test seam (e.g. validating a re-mint preview);
    # unset in production, so the daily build reads kb/ and writes the repo root.
    kdir = os.environ.get("UC_KB_DIR") or os.path.join(SCRIPT_DIR, "kb")
    odir = os.environ.get("UC_OUT_DIR") or SCRIPT_DIR
    out_js = os.path.join(odir, "unified_courses_data.js")

    def _load(name):
        p = os.path.join(kdir, name)
        return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else None

    cat_doc = _load("coci_minted_courses.json")
    if not cat_doc:
        with open(out_js, "w", encoding="utf-8") as f:
            f.write("/* Unified Courses data unavailable (kb/coci_minted_courses.json missing) */\n"
                    "window.CPL_UNIFIED_COURSES = {rows: [], colleges: []};\n")
        print("  Unified Courses: kb files absent — wrote empty global")
        return

    cat = cat_doc["courses"]
    sg = (_load("coci_minted_singletons.json") or {}).get("courses", {})
    # Auto-seeded variant-unification clusters (UC-XXXXX) were DISSOLVED 2026-05-30:
    # this dict is now empty, so every `clusters` loop below no-ops. They token-sorted
    # titles (collapsing distinct course levels, e.g. "Algebra 1: Part 2" == "Algebra 2:
    # Part 1"), were never curator-reviewed, double-emitted their members as Stand-Alone
    # rows, and carried zero articulations. Their job is now done — better — by the
    # level-safe Suggested-merges worklist (curator-confirmed). The "Cluster"
    # id_system was RETIRED entirely (Session 19): curator merge targets in the
    # merge_members path below now emit their NATIVE id_system (an M-ID gaining
    # members is still that M-ID), and a synthetic curator-minted target with no
    # pre-existing identity (UC-CUR-*) emits the new "Unified" id_system. The load
    # is retained (empty) for provenance + so curation pointers / descriptions
    # still resolve cleanly; the dead auto-cluster loops below no-op on the empty dict.
    clusters = (_load("coci_unified_courses.json") or {}).get("clusters", {})
    art_doc = _load("coci_articulations.json") or {}
    art_ident = art_doc.get("identities", {})
    earned = {}
    for g in art_doc.get("articulations", []):
        earned.setdefault(g["course_id"], set()).update(g.get("earned_by_colleges", []))

    # Human curation overlay (git-canonical, synced from Supabase by
    # kb/_apply_curation.py). Applied on top of the AI drafts so curation is
    # regen-safe: a curated discipline overrides a blank, and the row is marked
    # reviewed so the daily regen never clobbers it.
    curation = (_load("coci_curation.json") or {}).get("curations", {})

    def disc_of(cid, base):
        c = curation.get(cid)
        return (c.get("discipline") or base) if c else base

    sys.path.insert(0, os.path.join(os.path.dirname(__file__), "kb"))
    from discipline_list import split_disciplines as _split_disciplines
    _mq_names = (_load(os.path.join("reference", "mq_disciplines.json")) or {}).get("disciplines", [])

    def xdisc_of(cid):
        # Secondary (cross-listed) disciplines from curation — a comma-separated
        # MQ-discipline string -> list. Lets one course list under two disciplines
        # (same number) without changing its primary `discipline`. None when unset.
        c = curation.get(cid)
        v = c.get("cross_listed_disciplines") if c else None
        if not v:
            # Cron-safe fallback: coci_curation.json is rebuilt from Supabase each
            # cron, but the minted catalog (cat) is not — so a cross-disciplinary
            # shared-COR identity (Research, Work Experience, …) carries its
            # cross-list on the minted record itself. See kb/_apply_crossdisc_remint.py.
            mrec = cat.get(cid)
            v = mrec.get("cross_listed_disciplines") if mrec else None
        if not v:
            return None
        # Two MQ names carry commas of their own ("Sign Language, American"), so
        # the split reads the MQ list as its dictionary (kb/discipline_list.py).
        return _split_disciplines(v, _mq_names) or None

    def substantive_curation(cid):
        # Curation presence implies human review (Verified) — EXCEPT a
        # `merge_dismissed` worklist dismissal (Session 51 "Keep as-is"):
        # that row only records "these stay separate" on its keyed member;
        # alone it must not promote the row to Verified nor hide its ⚙
        # machine-provenance badge.
        c = curation.get(cid)
        if not c:
            return None
        # `honors_of` (S653) is the same kind of record: a bot-written
        # equivalence on the Honors id, not a review of the row.
        # A `ruling` (issue 3447) is the Discipline-in-doubt reason folded
        # under its M-ID; its discipline row, when one landed, is what verifies.
        return c if any(k for k in c if k not in (
            "merge_dismissed", "honors_of", "reviewed_by", "reviewed_at",
            "validated_at", "validated_by", "ruling")) else None

    def reviewed_by_of(cid):
        return _public_reviewer((curation.get(cid) or {}).get("reviewed_by"))

    def reviewed_at_of(cid):
        return ((curation.get(cid) or {}).get("reviewed_at") or "")[:10]

    def _add_prov(row, cid, v):
        # Surface how a Generated discipline was inferred (subject_map vs
        # title_keyword) so reviewers can triage the riskier keyword fills.
        # Skip curated entries (human discipline, not an AI draft); the tab
        # renders those as Verified anyway. Lean: only emit when an AI source
        # exists, so blank/manual/anchor rows carry no extra keys.
        if not substantive_curation(cid):
            src = v.get("discipline_source")
            if src:
                row["dsrc"] = src
                conf = v.get("discipline_confidence")
                if conf is not None:
                    row["dconf"] = conf
        return row

    def cur_desc_of(cid):
        return (curation.get(cid) or {}).get("description")

    # Reviewer consolidations ("Generate unified course"): member course_id →
    # target unified id, from the curation overlay. Members are folded into a
    # synthesized Verified unified row keyed by the target id.
    merge_into, merge_members = {}, {}
    for _cid, _c in curation.items():
        _t = _c.get("merge_into")
        if _t:
            merge_into[_cid] = _t
    # An Honors M-ID and its base (`honors_of`, S653) never fold together: a
    # merge that would join them is cut here, pairwise, before chains flatten.
    # kb/_apply_curation.py already resolved a person's merge (Rule 10) when it
    # wrote the overlay, so any join left here is cut. No-op without the field.
    # A stored base outside the live set resolves through kb/alias_chain.py
    # (honors_of.resolve_base). The later in-memory folds (Phase B, R4,
    # routing) ask `would_join` before each write: they also consume rows, so a
    # cut after them could not restore what they removed.
    import honors_of as _honors_of
    _hmap = _honors_of.honors_map(curation, live=set(cat) | set(sg)) if any(
        isinstance(_c, dict) and _c.get("honors_of") for _c in curation.values()) else {}
    _hpairs = _honors_of.pair_list(_hmap)
    merge_into, _honors_held, _ = _honors_of.hold_merges(merge_into, _hmap)
    if _honors_held:
        print(f"  honors_of: {len(_honors_held)} merge(s) held apart from their base")
    # Chains are flattened BEFORE the member lists are built — see
    # flatten_merge_chains(). Building merge_members from the raw one-hop map is
    # what let a mid-chain identity render as its own row while also being
    # folded away.
    flatten_merge_chains(merge_into)
    for _cid, _t in merge_into.items():
        merge_members.setdefault(_t, []).append(_cid)
    # A re-homed course (CN:<control number>) that joins an existing catalog M-ID
    # is one more local course for it, never a merge of identities: the M-ID keeps
    # its own row exactly as it stands (its course count, confidence, discipline
    # source and review state) and the course joins its members (_leaf_ids).
    # Measured 2026-11-20 (kb/_assign_from_panel_dryrun.py): drawn as a merge
    # target, a 5-course M-ID read "2 members", confidence 1.0 and no discipline
    # source after one course joined it. An M-ID that also takes a merged
    # identity, a stand-alone, an official id and a new placeholder keep the
    # merge-target row.
    joined_courses = {}
    for _t in [t for t, ms in merge_members.items()
               if t in cat and t not in merge_into
               and all(isinstance(m, str) and m.startswith("CN:") for m in ms)]:
        joined_courses[_t] = merge_members.pop(_t)

    # CR/NC mirror classification (Doctrine v0.3 Q-CREDITNC) — id -> {class,...}.
    # Lets flags_of() mark an intentional CR/NC mirror pair (a CPL Credit-by-Exam
    # pathway) distinctly from a genuine band-mix over-merge. Absent file = no marks.
    crnc_mirror = (_load("crnc_mirrors.json") or {}).get("mirrors", {})

    # Auto-merge cohorts: folds applied by the gated auto-curation bot
    # (kb/_auto_merge_worklist.py) rather than a human carry a bot reviewed_by on
    # their merge_into curation — pass 1 "automerge-v1@bot" (Session 53), the
    # title lane "automerge-titlelane-v1@bot" (Session 54). Count, per surviving
    # merge target, how many folded members came from ANY such bot, and stamp the
    # target row with `auto_n` (>0 only). The CCR renders this as the ⚙ auto-merged
    # second-look chip + an "Auto-merged" Triage lane so every bot cohort is a
    # one-click review queue (revertible — delete the cohort by reviewer_email).
    def _is_automerge(rb):
        return bool(rb) and rb.startswith("automerge") and rb.endswith("@bot")

    def _auto_fold_count(member_ids):
        return sum(1 for m in member_ids
                   if _is_automerge((curation.get(m) or {}).get("reviewed_by")))

    # ── Member re-home (Session 54) ──────────────────────────────────────────
    # A curation row keyed `CN:<control_number>` pulls ONE college course out of
    # the family that minted it and re-homes it: its merge_into points at the
    # target (an existing identity, OR a freshly-minted UC-CUR-EXT* standalone).
    # Built here so the merge-target loop and the member-join both honor it.
    # Reversible — delete the CN: curation row to undo. (Control numbers are
    # space-free, so strip+upper matches the _nrm() used by the member-join.)
    memships = (_load("coci_minted_memberships.json") or {}).get("memberships", {})
    # COCI C-ID claims set aside (kb/reference/cid_claim_holds.json; Sam, 2026-11-06): a
    # held course leaves the C-ID it claimed (its CIDNumber reads blank below) and joins
    # the identity the same course holds at its sister colleges. Delete the entry to undo.
    CID_HOLDS = _cid_claim_holds()
    for _h in CID_HOLDS.values():
        _home = _h.get("home")
        _hcn = " ".join(str(_h["control_number"]).split()).upper()
        if _home and not any(" ".join(str(p.get("control_number") or "").split()).upper() == _hcn
                             for p in memships.get(_home, [])):
            _subj, _, _num = str(_h.get("course") or "").partition(" ")
            memships.setdefault(_home, []).append({
                "college": _h.get("college"), "control_number": _h["control_number"],
                "subject": _subj, "course_number": _num, "units": _h.get("units"),
                "credit_status": "Credit", "top_code": _h.get("top") or ""})
    member_extract = {str(k[3:]).strip().upper(): v for k, v in curation.items()
                      if k.startswith("CN:") and str(k[3:]).strip()}
    # control_number → a record carrying subject/units/top/credit so a re-homed
    # course's NEW row gets real fields independent of the raw-list read order
    # (memberships + singletons already carry these per member).
    cn_fields = {}
    for _plist in memships.values():
        for _p in _plist:
            _c = str(_p.get("control_number") or "").strip().upper()
            if _c:
                cn_fields.setdefault(_c, _p)
    for _sv in sg.values():
        _c = str(_sv.get("control_number") or "").strip().upper()
        if _c:
            cn_fields.setdefault(_c, _sv)
    # A course assigned from the Courses List's Needs an M-ID pile is outside the
    # identity file, so neither index above holds it. Read it from the state list:
    # its target row then carries its subject, units, TOP and credit status
    # (state_list_course_fields). No read when every re-homed course is on file.
    _outside = sorted(_c for _c in member_extract if _c not in cn_fields)
    if _outside:
        _found = state_list_course_fields(
            os.path.join(kdir, "reference", "coci_course_list.xlsx"), _outside)
        for _c, _p in _found.items():
            cn_fields.setdefault(_c, _p)
        print(f"  member re-home: {len(_found)} of {len(_outside)} course(s) outside the "
              f"identity file read from the state list")

    colleges, col_idx = [], {}

    def cidx(name):
        if name not in col_idx:
            col_idx[name] = len(colleges); colleges.append(name)
        return col_idx[name]

    def rollup(mids):
        return articulation_rollup(art_ident, earned, mids)

    def flags_of(v, cid, use_spread=True):
        sp = v.get("subject_spread", 1) or 1
        # crnc_mirror (Doctrine v0.3, Q-CREDITNC): "mirror" | "partial" | "" —
        # a credit/noncredit member mix that is an intentional CR/NC mirror
        # (same-college same-subject sibling; a CPL Credit-by-Exam pairing), NOT
        # a band-purity over-merge. Consumers reframe credit_mixed accordingly.
        _cm = crnc_mirror.get(cid)
        mirror = {"mirror": "mirror", "partial_mirror": "partial"}.get((_cm or {}).get("class"), "")
        return {
            # How many local subject codes the member courses use: a plain
            # number for information only; it never gates (Sam, 2026-12-18).
            "subject_spread": sp if use_spread else None,
            "credit_mixed": bool(v.get("credit_status_mixed")),
            "crnc_mirror": mirror,
            "top_mixed": bool(v.get("top_code_mixed")),
            "ncc_mixed": bool(v.get("noncredit_category_mixed")),
            "reviewed": bool(v.get("reviewed_at") or substantive_curation(cid)),
        }

    rows = []
    for mid, v in cat.items():
        if mid in merge_into or mid in merge_members:
            continue
        ad, pot = rollup([mid])
        rows.append(_add_prov({"kind": "Course", "id": mid, "title": v.get("common_title"),
                     "disc": disc_of(mid, v.get("discipline")), "xdisc": xdisc_of(mid), "credit": v.get("credit_status"),
                     "units": v.get("typical_units"), "top": v.get("top_code"),
                     "subj": [v["subject"]] if v.get("subject") else [],
                     "members": v.get("corroboration_members"), "conf": v.get("confidence"),
                     "id_system": "M-ID", "locked": False,
                     "flags": flags_of(v, mid),
                     "reviewed_by": reviewed_by_of(mid), "reviewed_at": reviewed_at_of(mid),
                     "adopted": [cidx(c) for c in ad], "potential": [cidx(c) for c in pot]}, mid, v))
    for uid, v in clusters.items():
        if uid in merge_into or uid in merge_members:
            continue
        ad, pot = rollup(v.get("members", []))
        rows.append(_add_prov({"kind": "Cluster", "id": uid,
                     "title": v.get("synthesized_title") or v.get("canonical_title"),
                     "disc": disc_of(uid, v.get("discipline")), "credit": v.get("credit_status"),
                     "units": v.get("typical_units"), "top": v.get("top_code"),
                     "subj": v.get("subjects", []), "members": v.get("member_count"), "conf": None,
                     "title_variants": v.get("title_variants", []),
                     "id_system": "Cluster", "locked": False,
                     "flags": flags_of(v, uid, use_spread=False),
                     "reviewed_by": reviewed_by_of(uid), "reviewed_at": reviewed_at_of(uid),
                     "adopted": [cidx(c) for c in ad], "potential": [cidx(c) for c in pot]}, uid, v))

    # Curated common-course anchor (C-ID / CCN-ID / M-ID) — shown READ-ONLY:
    # curation is disabled for these (common_courses.json is firewalled). Also
    # makes the Source filter meaningful, since the COCI staging is all M-ID.
    cc = _load("common_courses.json") or {}
    seen = set(cat.keys()) | set(clusters.keys())
    curated_n = 0
    for ccid, v in cc.items():
        if ccid in seen or ccid in merge_into or ccid in merge_members:
            continue
        curated_n += 1
        ad, pot = rollup([ccid])
        # Surface the curated sub-area (discipline_provisional) when it refines the
        # broad MQ discipline (e.g. Business -> Accounting) as a read-only signal on
        # the firewalled anchor rows. Omitted on staging rows whose provisional is
        # just a raw subject code. Rendered in the CCR discipline cell (unified_courses.js).
        _dp = v.get("discipline_provisional")
        _dp = _dp if (_dp and _dp != v.get("discipline")) else None
        # Credit status: the curated anchor file predates the credit-status join
        # and carries none. C-ID descriptors and AB-1111 CCN templates are credit
        # transfer courses by definition; M-ID anchors fall back to the system's
        # documented blank-CreditType rule (units > 0 → Credit). (Sam 2026-06-10:
        # blank Credit on anchor rows "is a theme" — SPAN 100 etc.)
        _ccredit = v.get("credit_status") or (
            "Credit" if v.get("id_system") in ("C-ID", "CCN-ID")
            or (v.get("typical_units") or 0) > 0 else None)
        rows.append({"kind": "Course", "id": ccid, "title": v.get("common_title"),
                     "disc": v.get("discipline"), "disc_prov": _dp, "credit": _ccredit,
                     "units": v.get("typical_units"), "top": None,
                     "subj": [v["subject"]] if v.get("subject") else [],
                     "members": v.get("source_college_count"), "conf": v.get("confidence"),
                     "id_system": v.get("id_system"), "locked": True,
                     "flags": {"subject_spread": None, "credit_mixed": False, "top_mixed": False,
                               "ncc_mixed": False, "reviewed": True},
                     "reviewed_by": _public_reviewer(v.get("reviewed_by")), "reviewed_at": (v.get("reviewed_at") or "")[:10],
                     "adopted": [cidx(c) for c in ad], "potential": [cidx(c) for c in pot]})

    # CCN-ID anchor (AB 1111 Common Course Numbers) — read-only/locked reference
    # rows from kb/reference/ccn_courses.json, mirroring the curated anchor above.
    # Gives CCN-ID a Source-filter value and a merge target. Skips any CCN already
    # present in the staging/anchor sets so a future CCN promotion doesn't double-emit.
    ccn_doc = _load(os.path.join("reference", "ccn_courses.json")) or {}
    ccn_courses = ccn_doc.get("courses", [])
    # Authoritative CCN id → title (the official-row title source + the kinship
    # gate's official-title branch; the C-ID mirror is _cid_desc_rec below).
    _ccn_title = {" ".join(c["ccn"].split()).upper(): (c.get("title") or "")
                  for c in ccn_courses if c.get("ccn")}
    seen_ids = seen | set(cc.keys()) | set(merge_into) | set(merge_members)
    ccn_n = 0
    for c in ccn_courses:
        ccid = c.get("ccn")
        if not ccid or ccid in seen_ids:
            continue
        ccn_n += 1
        rows.append({"kind": "Course", "id": ccid, "title": c.get("title"),
                     "disc": None, "credit": "Credit", "units": None, "top": None,
                     "subj": [c["subject"]] if c.get("subject") else [],
                     "members": None, "conf": None,
                     "id_system": "CCN-ID", "locked": True,
                     "flags": {"subject_spread": None, "credit_mixed": False, "top_mixed": False,
                               "ncc_mixed": False, "reviewed": True},
                     "reviewed_by": None, "reviewed_at": "",
                     "adopted": [], "potential": []})

    # Reviewer-consolidated unified courses (from merge_into curations) — one
    # synthesized Verified row per target id, with its members folded in.
    # C-ID descriptor catalog as a merge-TARGET authority (2026-06-10): a curator
    # can fold variant M-IDs into any official C-ID (e.g. the heritage-speaker
    # courses → SPAN 220/230) even when that C-ID has no pre-existing CCR row.
    # The descriptor record supplies the authoritative title + subject so the
    # merged row emits as a proper C-ID Course, not a synthetic "Unified".
    _cid_desc_rec = {}
    try:
        _cidd = _load(os.path.join("reference", "cid_descriptors.json")) or {}
        for _d in _cidd.get("descriptors", []):
            _did = str(_d.get("descriptor") or "").strip()
            if _did:
                _cid_desc_rec[_did] = {"common_title": _d.get("title"),
                                       "subject": _did.split()[0], "id_system": "C-ID"}
    except (IOError, ValueError):
        pass

    def _member_v(m):
        # A re-homed member (CN:<control_number>) synthesizes its fields from the
        # cn_fields index (subject/units/TOP/credit) so its new target row is
        # populated; its title comes from the target's `unified_title` curation.
        if isinstance(m, str) and m.startswith("CN:"):
            p = cn_fields.get(str(m[3:]).strip().upper())
            if not p:
                return {}
            # A memberships entry carries the TOP as "code: title"; the catalog and
            # singleton records carry the bare code. Compare like with like, so a
            # re-homed course does not read as TOP-mixed against its own code.
            return {"subject": p.get("subject"),
                    "typical_units": p.get("typical_units", p.get("units")),
                    "top_code": str(p.get("top_code") or "").partition(":")[0].strip() or None,
                    "credit_status": p.get("credit_status")}
        return cat.get(m) or sg.get(m) or cc.get(m) or clusters.get(m) or _cid_desc_rec.get(m) or {}

    def _member_title(m):
        v = _member_v(m)
        return v.get("common_title") or v.get("synthesized_title") or v.get("canonical_title")

    # ── Cluster field aggregation (formerly hardcoded to None — caused
    # UC-CUR-MPG029OM to show "—/—/—/—" for Credit/Units/TOP/Conf even though
    # all 3 members carried unanimous Credit + TOP 0949.00). Walk members,
    # aggregate per field: unanimous → that value; modal (≥⅔ agree) → that
    # value + mixed flag; varied → None. Confidence synthesized as
    # mean(member_conf) ÷ coherence_factor. Curation overrides win if set.
    # See kb/_row_audit.py for the audit-side mirror; this is the
    # render-side. Phase 1b — first half (rendering fix).
    def _agg_unanimous(values):
        """Return (value, mixed_flag) — value if all non-null agree, else (None|modal, True)."""
        vals = [v for v in values if v is not None]
        if not vals:
            return None, False
        from collections import Counter as _C
        c = _C(vals)
        top_val, top_n = c.most_common(1)[0]
        if len(c) == 1:
            return top_val, False
        if top_n / len(vals) >= 0.67:
            return top_val, True
        return None, True  # truly varied — withhold a single value

    def _synth_cluster_conf(member_recs):
        confs = [r.get("confidence") for r in member_recs if r.get("confidence") is not None]
        if not confs:
            return None
        mean = sum(confs) / len(confs)
        credits = [r.get("credit_status") for r in member_recs if r.get("credit_status")]
        tops    = [r.get("top_code") for r in member_recs if r.get("top_code")]
        coherent = (len(set(credits)) <= 1) and (len(set(tops)) <= 1)
        factor = 0.85 if coherent else 0.70
        return round(min(1.0, mean / max(factor, 0.01)), 3)

    # A curator merge target keeps its NATIVE identity (an M-ID gaining members is
    # still that M-ID); only a synthetic, curator-minted target with no pre-existing
    # identity (a `UC-CUR-*` from a singleton-only worklist merge) is a brand-new
    # "Unified" course. The "Cluster" label was RETIRED 2026-05-30 (Session 19) — it
    # used to override a real M-ID's identity just because members were folded in.
    _ccn_id_set = {c.get("ccn") for c in ccn_courses if c.get("ccn")}

    def _target_identity(tgt):
        """(kind, id_system) for a merge target — its native identity when it has
        one, else ('Unified', 'Unified') for a synthetic UC-CUR-* unified course."""
        if tgt in cat or tgt in sg:
            return "Course", "M-ID"
        if tgt in cc:
            return "Course", (cc[tgt].get("id_system") or "M-ID")
        if tgt in _ccn_id_set:
            return "Course", "CCN-ID"
        if tgt in _cid_desc_rec:
            return "Course", "C-ID"
        return "Unified", "Unified"

    for tgt, members in sorted(merge_members.items()):
        cur = curation.get(tgt, {})
        # If the target is itself an existing course (merge INTO an M-ID/C-ID),
        # include it as a member so its title/subject/articulations are folded in.
        tgt_v = _member_v(tgt)
        t_kind, t_idsys = _target_identity(tgt)
        all_members = ([tgt] if tgt_v else []) + list(members)
        member_recs = [_member_v(m) for m in all_members]
        subs = sorted({mv.get("subject") for mv in member_recs if mv.get("subject")})
        variants = [t for t in (_member_title(m) for m in all_members) if t]
        ad, pot = rollup(all_members)  # only M-ID members contribute articulations

        # A re-homed course (CN:<control number>) is one local course joining a
        # common course. On this path (a stand-alone, an official id, an anchor,
        # or an M-ID that also takes a merged identity) the target's own record
        # and the identities folded into it speak for the row's credit status,
        # units, TOP and confidence; the joined course adds its subject code and
        # can raise a mixed flag, and never out-votes the common course it joins
        # (measured 2026-11-20, kb/_assign_from_panel_dryrun.py: one course with a
        # sibling TOP blanked the TOP of a 14-course M-ID). Where those records
        # are silent on a field (an anchor carries no credit status or TOP), and
        # in a placeholder minted from re-homed courses, the courses speak.
        value_recs = ([mv for m, mv in zip(all_members, member_recs)
                       if not (isinstance(m, str) and m.startswith("CN:"))]
                      if tgt_v else member_recs)

        def _agg(field):
            vals = [mv.get(field) for mv in value_recs]
            if not any(x is not None for x in vals):
                vals = [mv.get(field) for mv in member_recs]
            return (_agg_unanimous(vals)[0],
                    _agg_unanimous([mv.get(field) for mv in member_recs])[1])

        c_credit, credit_mixed = _agg("credit_status")
        c_top,    top_mixed    = _agg("top_code")
        c_units,  _units_mixed = _agg("typical_units")
        c_disc,   _disc_mixed  = _agg("discipline")
        c_conf                 = _synth_cluster_conf(value_recs)

        # Verified semantics for merge targets (Sam, 2026-06-10): the MERGE never
        # verifies — a merged course renders Generated until explicitly verified.
        # Two explicit-verify signals: (a) validated_at on the target's curation
        # (the CCR Verify on a merged row PATCHes it — the CSR's two-tier
        # pattern); (b) for an EXISTING-identity target only, a discipline
        # curation (the dialog no longer writes one on existing targets, so its
        # presence = the normal Verify/set-discipline flow). A synthetic UC-CUR
        # target's discipline curation comes from the merge dialog itself, so it
        # does NOT count — validated_at is its only path to Verified.
        _synthetic = not tgt_v
        _validated = bool(cur.get("validated_at"))
        _verified = _validated or (not _synthetic and bool(cur.get("discipline")))
        _trow = {"kind": t_kind, "id": tgt, "mt": 1,
                     "title": cur.get("unified_title") or _member_title(tgt) or (variants[0] if variants else tgt),
                     "disc": cur.get("discipline") or tgt_v.get("discipline") or c_disc,
                     "credit": cur.get("credit_status") or c_credit,
                     "units":  cur.get("typical_units") if cur.get("typical_units") is not None else c_units,
                     "top":    cur.get("top_code")      or c_top,
                     "subj": subs, "members": len(all_members),
                     "conf": cur.get("confidence_override") if cur.get("confidence_override") is not None else c_conf,
                     "id_system": t_idsys, "locked": False, "title_variants": variants,
                     "flags": {"subject_spread": None,
                               "credit_mixed": credit_mixed and not cur.get("credit_status"),
                               "top_mixed":    top_mixed    and not cur.get("top_code"),
                               "ncc_mixed": False, "reviewed": _verified},
                     "reviewed_by": (_public_reviewer(cur.get("validated_by") if _validated else cur.get("reviewed_by"))
                                     if _verified else None),
                     "reviewed_at": (((cur.get("validated_at") if _validated else cur.get("reviewed_at")) or "")[:10]
                                     if _verified else ""),
                     "adopted": [cidx(c) for c in ad], "potential": [cidx(c) for c in pot]}
        _an = _auto_fold_count(members)
        if _an:
            _trow["auto_n"] = _an
        # Completion / merge note (Session 58, Sam 2026-06-16, task 3): a curator
        # annotation captured at merge time — e.g. "Complete both parts (1 & 2)
        # for full credit" on a course minted from segmented A/B / 1-2 members.
        # Surfaced as a ⚑ chip + a Completion-note line in the row's ⓘ modal.
        # Firewalled like unified_title: never written on an official C-ID/CCN.
        if cur.get("merge_note") and t_idsys not in ("C-ID", "CCN-ID"):
            _trow["note"] = cur.get("merge_note")
        rows.append(_trow)

    # NOTE: unified_courses_data.js is written further down, AFTER the raw COCI
    # list is indexed, so each row can carry its matched official C-ID/CCN
    # (Phase A crosswalk surfacing). See "write unified_courses_data.js" below.

    # NOTE: the "Generate unified course" search index (unified_courses_index.js)
    # is written further down, AFTER Phase B consolidation, so it reflects the
    # final identity set (consumed M-IDs dropped, official-ID rows added).

    # ---- raw COCI course list — read ONCE, feeds descriptions + member rows ---
    # The per-college course list carries CatalogDescription / CIDNumber /
    # CommonCourseNumber per local course. We index it for two lazy artifacts:
    # description fallbacks (below) and the member-college rows (further down).
    raw_xlsx = os.path.join(kdir, "reference", "coci_course_list.xlsx")
    _have_raw = os.path.exists(raw_xlsx)

    def _nrm(x):
        return " ".join(str(x).split()).upper() if x is not None else ""

    mcolleges, mcol_idx = [], {}

    def _mc(name):
        if name not in mcol_idx:
            mcol_idx[name] = len(mcolleges); mcolleges.append(name)
        return mcol_idx[name]

    # join key -> [ {c, n, t, d, cid, ccn} ] (d = CatalogDescription, kept in
    # memory only; stripped from the members file output). One ent object is
    # shared across the pair/cid/ccn indexes it belongs to.
    cid_rows, ccn_rows, cn_rows = {}, {}, {}
    top_titles = {}  # TOP code -> program title, deduped (raw TopCode is "code: title")
    # CIDNumber / CommonCourseNumber cells sometimes carry a literal sentinel
    # instead of being blank — treat these as "no official id".
    _NULLISH = {"", "NULL", "N/A", "NA", "NONE", "NOT APPLICABLE", "NOT APPLICABLE.", "TBD", "-"}

    # ---- C-ID articulation authority routing (Phase 3 — statewide) ---------
    # kb/cid_articulation_joins.json holds per-(college, course) OFFICIAL C-ID
    # approvals from the c-id.net table — the same trust tier as COCI's own
    # CIDNumber column (and ~doubles it; colleges under-report in COCI). A
    # routed member displays under its descriptor's official row and leaves
    # its M-ID's display: display-level, recomputed each regen, reversible,
    # NO KB mutation (the Phase B / R4 governance, one grain down). It splits
    # BELOW the family grain — "Calculus I" members route to MATH 210 or 211
    # per their own college's approval, which no family-level rule can do.
    # Phase 1 gated this to MATH descriptors; Phase 3 (2026-06-11) widened it
    # statewide after math proved out — every routed-to descriptor is in the
    # catalog, so the claims-only mechanism guarantees a target row. Re-scope
    # with a prefix filter on _j["cid"] here if a descriptor family ever
    # needs to be held back. docs/cid_articulation_authority_scope.md §8.
    ROUTE, _routed_live = {}, set()
    _joins_doc = _load("cid_articulation_joins.json")
    if _joins_doc:
        _by_cn = {}
        for _j in _joins_doc.get("joins", []):
            # new_authority = COCI blank, the table is the only authority;
            # compatible_multi = COCI names another of the course's OWN
            # approvals. coci_conflict NEVER routes; sequence rows never join.
            if _j.get("disposition") not in ("new_authority", "compatible_multi"):
                continue
            _by_cn.setdefault(_nrm(_j.get("control_number")), set()).add(_j["cid"])
        for _cn, _cids in _by_cn.items():
            _nons = sorted(c for c in _cids if not c.endswith(" S"))
            if len(_nons) == 1:
                ROUTE[_cn] = _nons[0]           # the unique component descriptor
            elif not _nons and len(_cids) == 1:
                ROUTE[_cn] = next(iter(_cids))  # series-only approval
            # multiple non-series descriptors → curation, never auto-route

    _title_fixes = []  # mojibake repairs → kb/coci_title_corrections.json (the COCI queue)
    # The local courses' descriptions COCI leaves blank, collected from outlines and catalogs we hold
    # (kb/reference/local_course_descriptions.json, kb/_local_descriptions_load.py, S811): a public row with text
    # fills a member's blank CatalogDescription. A not-public row (a weak title match) and a marker row never do.
    _local_desc = {}
    _ld_doc = _load(os.path.join("reference", "local_course_descriptions.json")) or {}
    for _r in _ld_doc.get("rows") or []:
        if _r.get("public") and (_r.get("description") or "").strip() and (_r.get("confidence") or 0) > 0:
            _local_desc.setdefault(_nrm(_r.get("control_number")), _r["description"])
    if _have_raw:
        from openpyxl import load_workbook as _load_wb
        wb = _load_wb(raw_xlsx, read_only=True)
        ws = wb[wb.sheetnames[0]]
        rit = ws.iter_rows(values_only=True)
        next(rit)  # header
        for row in rit:
            college, subj, num, title = row[0], row[2], row[3], row[4]
            units, cid, ccn, desc, topc = row[5], row[9], row[11], row[10], row[8]
            ctrl = _nrm(row[1])  # CourseControlNumber — exact member-join key (re-mint)
            if not college:
                continue
            code = (f"{subj} {num}".strip() if subj is not None
                    else (str(num) if num is not None else ""))
            # Repair encoding artifacts in the raw title for display; flag the
            # ent (e:1 → the CCR member chip) and queue the correction so the
            # source record can be fixed in COCI (Sam, 2026-06-12).
            t_fixed = False
            if title:
                title, t_fixed = _fix_text_encoding(str(title))
                if t_fixed:
                    _title_fixes.append({
                        "college": str(college), "control_number": ctrl,
                        "course": code, "raw": str(row[4]), "corrected": title})
            cidn, ccnn = _nrm(cid), _nrm(ccn)
            if cidn in _NULLISH:
                cidn = ""
            if cidn and ctrl in CID_HOLDS and cidn == _nrm(CID_HOLDS[ctrl].get("claimed_cid")):
                cidn = ""  # a held COCI claim (kb/reference/cid_claim_holds.json)
            if ccnn in _NULLISH:
                ccnn = ""
            if not cidn and not ccnn and ctrl in ROUTE:
                # c-id.net authority fills COCI's blank: the ent joins
                # cid_rows[descriptor] like any claimant. A course with its
                # own COCI claim already departed at the re-mint — untouched.
                cidn = ROUTE[ctrl]
                _routed_live.add(ctrl)
            tcode = ""
            if topc and str(topc).strip():
                ts = str(topc).strip()
                tcode, _, ttitle = ts.partition(":")
                tcode = tcode.strip()
                if tcode and ttitle.strip():
                    top_titles.setdefault(tcode, ttitle.strip())
            ent = {"c": _mc(str(college)), "n": code, "t": title or "",
                   "d": str(desc) if (desc and str(desc).strip()) else _local_desc.get(ctrl, ""),
                   "u": units if isinstance(units, (int, float)) else None,
                   "p": tcode, "cn": ctrl,
                   "cid": cidn, "ccn": ccnn}
            if t_fixed:
                ent["e"] = 1
            if ctrl:
                cn_rows.setdefault(ctrl, []).append(ent)
            if cidn:
                cid_rows.setdefault(cidn, []).append(ent)
            if ccnn:
                ccn_rows.setdefault(ccnn, []).append(ent)
        wb.close()
        _fc = drop_false_college_rows(cn_rows, cid_rows, ccn_rows, mcolleges,
                                      load_false_college_list(SCRIPT_DIR))
        write_false_college_queue(SCRIPT_DIR, _fc)
        print(f"  Unified Courses: {len(_fc['numbers'])} pinned control numbers filed under both "
              f"{FALSE_CN_DROP_COLLEGE} and {FALSE_CN_KEEP_COLLEGE} → {len(_fc['dropped'])} false "
              f"{FALSE_CN_DROP_COLLEGE} rows dropped, {len(_fc['retitled'])} titles taken from live COCI's wording; "
              f"{len(_fc['unlisted_pairs'])} unlisted pairs kept for a hunt → {FALSE_CN_QUEUE}")
        # COCI source-correction queue: every raw title the display layer had
        # to repair. Deterministic (sorted, no timestamp) → no-op daily diff
        # while the source data is unchanged; rows leave the queue when the
        # college fixes the title in COCI.
        _title_fixes.sort(key=lambda x: (x["college"], x["course"], x["control_number"]))
        _queue_path = os.path.join(SCRIPT_DIR, "kb", "coci_title_corrections.json")
        with open(_queue_path, "w", encoding="utf-8") as f:
            json.dump({
                "_purpose": ("COCI source-data correction queue — raw college course "
                             "titles carrying encoding artifacts (mojibake). The dashboard "
                             "displays the corrected title (and chips the member row "
                             "'fix in COCI'); the SOURCE record in COCI still needs the "
                             "fix. Regenerated by export_unified_courses() each daily run."),
                "count": len(_title_fixes),
                "corrections": _title_fixes,
            }, f, ensure_ascii=False, indent=1)
        print(f"  Unified Courses: {len(_title_fixes)} raw titles carried encoding "
              f"artifacts → repaired for display, queued in kb/coci_title_corrections.json")

        # COCI duplicate-control-number queue: a CourseControlNumber (CB00) must be
        # unique per course, but some colleges assigned ONE control # to TWO different
        # courses (e.g. SJCC CCC000529719 = "Beginning Weight Training" 056 AND
        # "Intermediate Badminton" 009B). That defeats the exact control-number
        # member-join (both courses surface under any identity containing either),
        # which _cn_match now disambiguates by the member's subject+number. This queue
        # lists the GENUINE collisions (≥2 distinct subject+number codes under one
        # control #) for the college/COCI to fix at source; a control # with only
        # multiple TITLE spellings of ONE course (same code) is a benign variant and is
        # NOT queued. Deterministic (sorted) → no-op daily diff while source is unchanged.
        _dup_cn = []
        for cn, ents in cn_rows.items():
            if len({_nrm(e.get("n", "")) for e in ents}) < 2:
                continue
            _dup_cn.append({
                "control_number": cn,
                "college": mcolleges[ents[0]["c"]] if ents else "",
                "courses": [{"code": c, "title": t} for c, t in
                            sorted({(e.get("n", ""), e.get("t", "")) for e in ents})],
            })
        _dup_cn.sort(key=lambda x: (x["college"], x["control_number"]))
        with open(os.path.join(SCRIPT_DIR, "kb", "coci_duplicate_control_numbers.json"),
                  "w", encoding="utf-8") as f:
            json.dump({
                "_purpose": ("COCI source-data error queue — CourseControlNumbers (CB00) a "
                             "college assigned to MORE THAN ONE distinct course (different "
                             "Dept Name+Number). The control number must be unique per "
                             "course; these defeat the exact control-number member-join, "
                             "which the display disambiguates by subject+number. Take to the "
                             "colleges/COCI to fix at source. Regenerated each run."),
                "count": len(_dup_cn),
                "duplicates": _dup_cn,
            }, f, ensure_ascii=False, indent=1)
        print(f"  Unified Courses: {len(_dup_cn)} duplicated CourseControlNumbers "
              f"(one control # → ≥2 courses) → kb/coci_duplicate_control_numbers.json")

    # memships loaded earlier (member-re-home block); reuse it here.
    promotions = (_load("promotions.json") or {}).get("promotions", {})

    # Member-join is now EXACT (the re-mint): each membership member carries its
    # own College/CourseControlNumber, so a displayed identity's member college
    # courses are looked up by control number — no (subject, number) ambiguity and
    # no title-Jaccard filter. C-ID/CCN rows join on the official id.
    def _id_cid(mid):
        cv = cc.get(mid)
        return _nrm(cv["c_id"]) if cv and cv.get("c_id") else ""

    def _leaf_ids(r):
        """Constituent minted/singleton identity ids for a displayed row
        (expands clusters + reviewer merge members)."""
        leaves = []

        def add_leaf(i):
            clv = clusters.get(i)
            if clv:
                for m in clv.get("members", []):
                    add_leaf(m)
            else:
                leaves.append(i)
                # the courses a person joined to this M-ID follow it wherever it displays
                leaves.extend(joined_courses.get(i, ()))

        for i in [r["id"]] + merge_members.get(r["id"], []):
            add_leaf(i)
        return leaves

    def _mcode(p):
        # The member's COCI Dept Name + Dept Number (= subject + course_number),
        # normalized to match a raw ent's "n". Tie-breaks a DUPLICATED
        # CourseControlNumber (a COCI/college error: one control # assigned to two
        # different courses, e.g. SJCC CCC000529719 = "Beginning Weight Training" 056
        # AND "Intermediate Badminton" 009B) so the member-join keeps the RIGHT
        # raw course. (CourseID/CB00 would be an even tighter key but isn't in our
        # extract; subject+number distinguishes the colliding courses just as well.)
        subj, num = p.get("subject"), p.get("course_number")
        code = (f"{subj} {num}".strip() if subj is not None
                else (str(num) if num is not None else ""))
        return _nrm(code)

    def _leaf_cns(i):
        # members routed by the C-ID articulation authority display under
        # their descriptor row (they joined cid_rows at read time) — they
        # leave every identity-side member table here. Each entry is
        # (control_number, member_code); the code disambiguates a collided
        # (duplicated) control number in _cn_match below.
        # A re-homed course (CN:<cn>) leaves its native family and joins its
        # target — resolve it to its raw ent (for the target's member display).
        if isinstance(i, str) and i.startswith("CN:"):
            cn = _nrm(i[3:])
            ents = cn_rows.get(cn, [])
            return [(cn, _nrm(ents[0].get("n", "")))] if (cn and ents) else []
        if i in memships:
            out = []
            for p in memships[i]:
                cn = _nrm(p.get("control_number") or "")
                if cn and cn not in _routed_live and cn not in member_extract:
                    out.append((cn, _mcode(p)))
            return out
        sv = sg.get(i)
        if sv and sv.get("control_number"):
            cn = _nrm(sv["control_number"])
            if cn in _routed_live or cn in member_extract:
                return []
            return [(cn, _mcode(sv))]
        return []

    # A duplicated CourseControlNumber (one control # → two different courses, a
    # COCI/college error) makes the exact control-number join ambiguous: cn_rows[cn]
    # then holds >1 raw course. Disambiguate by the member's subject+number code;
    # fall back to ALL ents if none match (never hide a member on a formatting quirk).
    def _cn_match(cn, code):
        ents = cn_rows.get(cn, [])
        if len(ents) <= 1 or not code:
            return ents
        kept = [e for e in ents if _nrm(e.get("n", "")) == code]
        return kept or ents

    # Candidate college-course ents for a displayed row — exact control-number join.
    def _row_candidates(r):
        rid, idsys = r["id"], r.get("id_system")
        if idsys in ("CCN-ID", "C-ID"):
            # Claims ∪ folded leaves (Session 41): an official row's member table
            # and stats describe what the row actually contains — the colleges'
            # own COCI claimants PLUS the members of any M-ID folded into it
            # (Phase B registers folds in merge_members, which _leaf_ids walks).
            # Pre-fix the units chip read "0–6" off invisible folded members
            # while the table showed only the 4/6/4 claimants.
            out = list(ccn_rows.get(_nrm(rid), []) if idsys == "CCN-ID"
                       else cid_rows.get(_id_cid(rid) or _nrm(rid), []))
            for i in _leaf_ids(r):
                for cn, code in _leaf_cns(i):
                    out += _cn_match(cn, code)
            return out
        out = []
        for i in _leaf_ids(r):
            for cn, code in _leaf_cns(i):
                out += _cn_match(cn, code)
        return out

    # Member entries (deduped, description stripped) for a displayed row.
    def _row_ents(r):
        seen, out = set(), []
        for ent in _row_candidates(r):
            k = (ent["c"], ent["n"], ent["t"], ent.get("cn") or "")
            if k in seen:
                continue
            e2 = {"c": ent["c"], "n": ent["n"], "t": ent["t"],
                  "u": ent.get("u"), "p": ent.get("p") or "", "d": ent.get("d") or "",
                  "cn": ent.get("cn") or ""}  # control # — lets the ⤴ re-home key the member
            if ent.get("e"):
                e2["e"] = 1  # title repaired from mojibake — needs COCI fix
            seen.add(k); out.append(e2)
        return out

    # Representative raw CatalogDescription for a row (longest among candidates).
    def _row_rawdesc(r):
        best = None
        for ent in _row_candidates(r):
            d = ent.get("d")
            if d and (best is None or len(d) > len(best)):
                best = d
        return best

    # Phase A crosswalk surfacing — sourced from the kb promotions manifest
    # (computed control-number-exact in the re-mint), NOT by scanning member CIDs:
    # the new memberships are remnant-only and carry none. Aggregates the official
    # C-ID/CCN target(s) of the row's constituent minted identities: {"cid": "ACCT
    # 110"} single agreed, {"cid_conflict": [...]} when they disagree (over-merge
    # signal), {"ccn": "..."} for a CCN. No identity change — purely informational.
    # Witness-title resolution for the kinship gate — lazy per official id, from
    # the already-streamed claim ents: namespaced official id → {college slug:
    # [claimant course titles]}. (See _kin_toks at module scope for the gate.)
    _claim_title_idx = {}

    def _claim_titles(oid_ns):
        if oid_ns not in _claim_title_idx:
            ns, _, bare = oid_ns.partition(":")
            d = {}
            for e in (ccn_rows if ns == "CCN" else cid_rows).get(bare, []):
                d.setdefault(_kin_slug(mcolleges[e["c"]]), []).append(e["t"])
            _claim_title_idx[oid_ns] = d
        return _claim_title_idx[oid_ns]

    def _official_title(osys, oid):
        if osys == "CCN-ID":
            return _ccn_title.get(oid, "")
        return (_cid_desc_rec.get(oid) or {}).get("common_title") or ""

    def _official_match(leaves):
        """Kinship-gated official-ID match over a set of leaf identity ids —
        the core of _row_official, also callable for a single stand-alone
        (the R4 singleton folds)."""
        cids, ccns = {}, {}          # raw witness counts (full distribution)
        kin_cids, kin_ccns = {}, {}  # kin-valid witness counts (what _pick sees)
        for i in leaves:
            lt = _kin_toks(_member_title(i))
            for oid_ns, w in (promotions.get(i, {}).get("official_targets") or {}).items():
                n = (w or {}).get("members", 0) or 0
                cols = (w or {}).get("colleges") or []
                if oid_ns.startswith("CCN:"):
                    pool, kin_pool, bare, osys = ccns, kin_ccns, oid_ns[4:], "CCN-ID"
                elif oid_ns.startswith("C-ID:"):
                    pool, kin_pool, bare, osys = cids, kin_cids, oid_ns[5:], "C-ID"
                else:
                    continue
                pool[bare] = pool.get(bare, 0) + n
                # WITNESS-KINSHIP GATE (Session 41 — the AUTO 120X/150X chimera
                # receipts): a witness counts toward the auto-fold only if the
                # remnant's title matches the official catalog title (wholesale
                # pass) or the witness's OWN claimant course title (per witness).
                kin = 0
                if _kin_jac(lt, _kin_toks(_official_title(osys, bare))) >= _KIN_THRESHOLD:
                    kin = n
                elif cols:
                    wt = _claim_titles(oid_ns)
                    for c in cols:
                        titles = wt.get(_kin_slug(c), [])
                        if titles and max(_kin_jac(lt, _kin_toks(t)) for t in titles) >= _KIN_THRESHOLD:
                            kin += 1
                if kin:
                    kin_pool[bare] = kin_pool.get(bare, 0) + kin

        def _pick(pool):
            # R2 (docs/official_id_fold_scope.md): unanimous evidence matches at
            # any witness count (the pre-R2 behavior); with dissent, the top
            # target must hold >=80% of witnesses AND >=2 (any 80% share over a
            # dissenter implies >=5 witnesses, so dissent is never overridden
            # on thin evidence). Below the bar -> no match (conflict surfaces
            # in the worklist evidence lane instead of auto-folding). Pools are
            # KIN-VALID counts — title-mismatched witnesses never drive a fold.
            if not pool:
                return None
            if len(pool) == 1:
                return next(iter(pool))
            top, n = max(pool.items(), key=lambda x: x[1])
            if n >= 2 and n / sum(pool.values()) >= 0.8:
                return top
            return None

        out = {}
        ccn = _pick(kin_ccns)
        if ccn:
            out["ccn"] = ccn
        cid = _pick(kin_cids)
        if cid:
            out["cid"] = cid
        elif len(kin_cids) > 1:
            out["cid_conflict"] = sorted(kin_cids)
        if cids or ccns:
            # Full witness distribution (namespace-prefixed), for the CCR badge
            # tooltips + the worklist evidence lane. `kin` = the title-checked
            # subset, present only when it differs (lean) — the lane uses it to
            # rank/flag title-mismatched receipts.
            out["evidence"] = {**{"C-ID:" + k: v for k, v in cids.items()},
                               **{"CCN:" + k: v for k, v in ccns.items()}}
            kin_all = {**{"C-ID:" + k: v for k, v in kin_cids.items()},
                       **{"CCN:" + k: v for k, v in kin_ccns.items()}}
            if kin_all != out["evidence"]:
                out["kin"] = kin_all
        return out or None

    def _row_official(r):
        if r.get("id_system") in ("C-ID", "CCN-ID"):
            return None  # already an official-ID identity
        return _official_match(_leaf_ids(r))

    # ---- write unified_courses_data.js (deferred so rows carry matched IDs) --
    if _have_raw:
        for r in rows:
            m = _row_official(r)
            if m:
                r["match"] = m

    # ---- Phase B: consolidate-by-official-ID (inline, regen-safe) ------------
    # Decision 2026-05-22: group every minted/cluster row whose title-consistent
    # members agree on ONE official C-ID or CCN into a single official-identity
    # row — folding under an existing anchor when one exists, else synthesizing
    # the official row. Collapses the N:1 fragmentation (many minted M-IDs that
    # are really the same C-ID course). NEVER touches cid_conflict rows. No KB
    # mutation: the consolidation is recomputed each run and the underlying M-ID
    # keys are recorded on the row (`consolidated_from`) + registered in
    # merge_into/merge_members so the lazy member/detail joins fold correctly and
    # curation/articulation pointers survive. Only acts when it changes something
    # (an anchor to fold into, or >1 M-ID claiming one id); a lone M-ID with no
    # anchor keeps just its Phase A badge.
    _sg_lane = []  # R4: kin-valid singleton evidence that didn't auto-fold (lane entries)
    if _have_raw:
        anchor_by_id = {r["id"]: r for r in rows
                        if r.get("locked") and r.get("id_system") in ("C-ID", "CCN-ID")}
        groups = {}
        for r in rows:
            if r.get("locked") or r.get("id_system") not in ("M-ID", "Unified"):
                continue
            m = r.get("match") or {}
            if m.get("ccn"):
                oid, osys = m["ccn"], "CCN-ID"
            elif m.get("cid") and not m.get("cid_conflict"):
                oid, osys = m["cid"], "C-ID"
            else:
                continue
            groups.setdefault(oid, {"sys": osys, "members": []})["members"].append(r)

        consumed, synthesized, folds = set(), [], 0
        for oid, g in groups.items():
            mems = g["members"]
            if _hpairs:
                # honors_of: a member whose partner is the official id, sits in
                # this group, or already ends there stays its own row. Bases
                # fold first, so the Honors side is the one left standing.
                mems = _honors_of.phase_b_members(mems, oid, merge_into, _hpairs, set(_hmap))
            anchor = anchor_by_id.get(oid)
            if not anchor and len(mems) < 2:
                continue
            if anchor:
                folds += 1
            mem_ids = [r["id"] for r in mems]
            for mid_ in mem_ids:
                consumed.add(mid_)
                merge_into[mid_] = oid
                merge_members.setdefault(oid, []).append(mid_)
            ad, pot = rollup(mem_ids)
            subj = sorted({s for r in mems for s in (r.get("subj") or [])}
                          | set((anchor or {}).get("subj") or []))
            variants = sorted({r.get("title") for r in mems if r.get("title")})
            dc = {}
            for r in mems:
                if r.get("disc"):
                    dc[r["disc"]] = dc.get(r["disc"], 0) + 1
            modal_disc = max(dc, key=dc.get) if dc else None
            target = anchor or {
                "kind": "Course", "id": oid, "id_system": g["sys"], "locked": False,
                "credit": None, "units": None, "top": None, "conf": None,
                "flags": {"subject_spread": None, "credit_mixed": False,
                          "top_mixed": False, "ncc_mixed": False, "reviewed": False},
                "reviewed_by": None, "reviewed_at": "",
            }
            target["consolidated_from"] = mem_ids
            target["subj"] = subj
            target["members"] = len(mem_ids) + (1 if anchor else 0)
            tv = sorted(set(target.get("title_variants") or []) | set(variants))
            if tv:
                target["title_variants"] = tv
            if not target.get("title"):
                # A synthesized official row is titled by the OFFICIAL catalog
                # (C-ID descriptor / CCN list), never by a folded M-ID — the
                # AUTO 120X bug rendered the C-ID under a remnant's title
                # ("Advanced Automotive Engine Performance" on the transmissions
                # descriptor). Remnant titles stay visible as title_variants.
                target["title"] = (_official_title(g["sys"], oid)
                                   or (variants[0] if variants else oid))
            if not target.get("disc") and modal_disc:
                target["disc"] = modal_disc
            target["adopted"] = sorted(set(target.get("adopted") or []) | {cidx(c) for c in ad})
            target["potential"] = sorted(set(target.get("potential") or []) | {cidx(c) for c in pot})
            target.pop("match", None)  # it IS the official id now
            if not anchor:
                synthesized.append(target)
        if consumed:
            rows = [r for r in rows if r["id"] not in consumed]
            rows.extend(synthesized)
            print(f"  Unified Courses: Phase B consolidated {len(consumed)} M-IDs into "
                  f"{len(synthesized)} new official-ID rows + {folds} anchor folds")

        # Claims-only official rows (Session 41): an official id whose claimant
        # courses exist in the raw list gets a CCR row even when no M-ID folds
        # into it — the colleges' COCI claims ARE the membership (per the ADR,
        # officials are the common-course reference). Without this, removing a
        # bogus fold made the id's real claimant courses invisible again (the
        # pre-#345 state). Bound: the id must be in an official catalog, OR be
        # claimed by >=2 distinct colleges (a lone uncataloged claim is likelier
        # a typo — it keeps badge/lane visibility only).
        _existing_ids = {r["id"] for r in rows}
        claims_only = 0
        for osys, pool, catalog in (("C-ID", cid_rows, _cid_desc_rec),
                                    ("CCN-ID", ccn_rows, _ccn_title)):
            for oid, ents in pool.items():
                if oid in _existing_ids or oid in merge_into:
                    continue
                ncol = len({e["c"] for e in ents})
                if oid not in catalog and ncol < 2:
                    continue
                title = _official_title(osys, oid)
                if not title:
                    # uncataloged but multi-college — modal claimant title
                    title = _Counter(e["t"] for e in ents if e["t"]).most_common(1)
                    title = title[0][0] if title else oid
                ad, pot = rollup([oid])
                rows.append({"kind": "Course", "id": oid, "id_system": osys,
                             "locked": False, "title": title,
                             "disc": None, "credit": None, "units": None,
                             "top": None, "conf": None,
                             "subj": [oid.split()[0]] if " " in oid else [],
                             "members": ncol,
                             "flags": {"subject_spread": None, "credit_mixed": False,
                                       "top_mixed": False, "ncc_mixed": False,
                                       "reviewed": False},
                             "reviewed_by": None, "reviewed_at": "",
                             "adopted": [cidx(c) for c in ad],
                             "potential": [cidx(c) for c in pot]})
                claims_only += 1
        if claims_only:
            print(f"  Unified Courses: {claims_only} claims-only official-ID rows "
                  f"(raw COCI claimants, no folds)")

        # ---- R4: singleton evidence folds (Session 41, scope §R4) ----------
        # Stand-alone courses whose promotions receipts carry KIN-VALID
        # official-id evidence fold under the official row the way Phase B
        # folds M-IDs — these 653 receipts were invisible before (singletons
        # aren't main-payload rows). Gate + thresholds identical to
        # _row_official (CCN > C-ID precedence). Folds only when the target
        # row EXISTS (anchor / synthesized / claims-only). Contested or
        # target-less matches surface in the evidence lane (g:1 stand-alone
        # entries); records where EVERY witness fails the kinship gate are
        # stale chimera receipts (measured: 340 of 653) and stay out of the
        # lane — recoverable via kb/_analyze_witness_kinship.py.
        _r4_folds = 0
        row_by_id = {r["id"]: r for r in rows}
        for sid in promotions:
            sv = sg.get(sid)
            if not sv or sid in cat or sid in merge_into or sid in merge_members:
                continue
            m = _official_match([sid])
            if not m:
                continue
            oid = m.get("ccn") or m.get("cid")
            tgt = row_by_id.get(oid) if oid else None
            if (tgt is not None and _hpairs
                    and _honors_of.would_join(sid, oid, merge_into, _hpairs)):
                continue  # honors_of: the stand-alone stays apart from its partner
            if tgt is not None and tgt.get("id_system") in ("C-ID", "CCN-ID"):
                merge_into[sid] = oid
                merge_members.setdefault(oid, []).append(sid)
                tgt["sfold"] = tgt.get("sfold", 0) + 1
                t = sv.get("common_title")
                if t and t != tgt.get("title"):
                    tgt["title_variants"] = sorted(set(tgt.get("title_variants") or []) | {t})
                _r4_folds += 1
            elif m.get("kin") is None or any(v > 0 for v in m["kin"].values()):
                # kin-valid evidence that couldn't auto-fold (contested /
                # sub-bar / no target row) — queue for the evidence lane.
                _sg_lane.append((sid, sv, m))
        if _r4_folds or _sg_lane:
            print(f"  Unified Courses: R4 folded {_r4_folds} evidence-bearing "
                  f"stand-alones under official rows ({len(_sg_lane)} queued to the lane)")

        # ---- C-ID articulation routing: fully-routed identities ------------
        # (Phase 1, scope §4.) Routed members already display under their
        # descriptor rows (cid_rows) and left their identity's display
        # (_leaf_cns). An identity whose EVERY member routed has nothing left
        # to show: register it like a fold (in-memory merge_into — the R4
        # pattern, NO curation writes) so the stand-alone writer excludes it
        # and provenance rides the official row (routed_from). Partially
        # routed M-IDs simply shrink (stats recomputed below). Reversible —
        # remove the joins file and the next regen restores everything.
        _r_single = _r_mids = 0
        if _routed_live:
            row_by_id = {r["id"]: r for r in rows}
            for sid, sv in sg.items():
                cn = _nrm(sv.get("control_number") or "")
                if not cn or cn not in _routed_live or sid in merge_into:
                    continue
                tgt = row_by_id.get(ROUTE.get(cn))
                if (tgt is not None and _hpairs
                        and _honors_of.would_join(sid, tgt["id"], merge_into, _hpairs)):
                    continue  # honors_of: the stand-alone stays apart from its partner
                if tgt is not None and tgt.get("id_system") == "C-ID":
                    merge_into[sid] = tgt["id"]
                    merge_members.setdefault(tgt["id"], []).append(sid)
                    tgt["rfold"] = tgt.get("rfold", 0) + 1
                    _r_single += 1
            for mid, ms in memships.items():
                cns = [_nrm(m.get("control_number") or "") for m in ms]
                if not cns or not all(c in _routed_live for c in cns):
                    continue
                r = row_by_id.get(mid)
                if (r is None or r.get("locked") or r.get("reviewed_by")
                        or mid in merge_into or r.get("consolidated_from")
                        or merge_members.get(mid) or joined_courses.get(mid)):
                    continue  # entangled rows just shrink; curation owns them
                targets = {ROUTE[c] for c in cns if c in ROUTE}
                tgt = row_by_id.get(next(iter(targets))) if len(targets) == 1 else None
                if (tgt is not None and _hpairs
                        and _honors_of.would_join(mid, tgt["id"], merge_into, _hpairs)):
                    continue  # honors_of: the M-ID stays apart from its partner
                if tgt is not None and tgt.get("id_system") == "C-ID":
                    merge_into[mid] = tgt["id"]
                    merge_members.setdefault(tgt["id"], []).append(mid)
                    tgt.setdefault("routed_from", []).append(mid)
                    tgt["rfold"] = tgt.get("rfold", 0) + 1
                    rows.remove(r)
                    _r_mids += 1
        if _routed_live:
            print(f"  Unified Courses: C-ID articulation routing — {len(_routed_live)} "
                  f"members display under their descriptor rows; {_r_mids} fully-routed "
                  f"M-IDs + {_r_single} stand-alones folded (rfold)")

    # honors_of: after every fold, no pair may end under one id. would_join is
    # complete by construction, so this never fires; when it does, a fold was
    # added without the guard. The test suite and --check (or
    # HONORS_OF_STRICT=1) fail the run; the daily run puts the count on its
    # Summary table (HONORS_PAIRS_JOINED) and a warning on the run page.
    _hleft = []
    if _hpairs:
        _hleft = _honors_of.check_apart(
            merge_into, _hpairs,
            strict=os.environ.get("HONORS_OF_STRICT") == "1" or "--check" in sys.argv)
    for _line in _honors_of.report_joined(_hleft):
        print(_line)

    # ---- per-course CPL impact: Eligible units + Students -------------------
    # Roll the CER's per-credential eligible-credit + student totals up to each
    # course via the articulation crosswalk (credential→course), so the CCR can be
    # ranked by REAL student/credit impact, not just structural leverage (Sam
    # 2026-06-09 — "where's the greatest cleanup impact"). Source = the baked
    # credential_reference_data.js (already carry-forward-safe + <5-student-
    # suppressed); a credential's totals flow to a course through the articulations
    # that earn it. A consolidated official-ID row unions its consolidated_from
    # M-IDs. Eligible-credit UNITS sum (additive volume); the student column sums
    # already-public (>=5) per-credential counts → never a fresh small cell, so the
    # course total is <5-safe by construction. Emitted only when >0 (lean payload —
    # ~2.3k of 16k rows carry articulations). NOTE: export_unified_courses() runs
    # before export_credential_reference() in main(), so on the daily cron this reads
    # YESTERDAY's CER — a 1-day lag on a slow-moving prioritization signal, self-heals
    # each day. Omitted entirely if the CER file is absent (degrades to no columns).
    cer_elig, cer_stu = {}, {}
    _cer_path = os.path.join(odir, "credential_reference_data.js")
    if not os.path.exists(_cer_path):
        # The CER is an INPUT here (yesterday's committed file at the repo
        # root); a fresh UC_OUT_DIR seam dir has no copy — fall back to the
        # repo so a /tmp preview regen doesn't silently drop the eu/st join.
        _cer_path = os.path.join(SCRIPT_DIR, "credential_reference_data.js")
    if os.path.exists(_cer_path):
        try:
            _ct = open(_cer_path, encoding="utf-8").read()
            _cerd = json.loads(_ct[_ct.index("{"):_ct.rindex("}") + 1])
            for _cr in (_cerd.get("unified_titles") or []):
                _ut = _cr.get("ut")
                if _cr.get("eligible_credits") is not None:
                    cer_elig[_ut] = _cr["eligible_credits"]
                if isinstance(_cr.get("students_served"), (int, float)):
                    cer_stu[_ut] = _cr["students_served"]
        except (ValueError, IOError, KeyError) as _e:
            print(f"  Unified Courses: CPL-impact skipped (CER unreadable: {_e})")
    if cer_elig or cer_stu:
        course_uts = {}
        for _a in art_doc.get("articulations", []):
            _cid, _ut = _a.get("course_id"), _a.get("unified_title")
            if _cid and _ut:
                course_uts.setdefault(_cid, set()).add(_ut)
        _n_eu = _n_st = 0
        for r in rows:
            uts = set()
            # Union Phase-B consolidated_from AND curator merge members —
            # articulations stay keyed on the ORIGINAL M-IDs until a Rule-7
            # re-key, so a merged course must inherit its members' credentials
            # or it silently drops out of the impact ranking (the Weight
            # Training merge, 2026-06-10: KINE M1015's 4,823 students vanished).
            for c in [r["id"]] + list(r.get("consolidated_from") or []) + merge_members.get(r["id"], []):
                uts |= course_uts.get(c, set())
            if not uts:
                continue
            eu = round(sum(cer_elig.get(u, 0) for u in uts), 1)
            st = int(sum(cer_stu.get(u, 0) for u in uts))
            if eu:
                r["eu"] = eu
                _n_eu += 1
            if st:
                r["st"] = st
                _n_st += 1
        print(f"  Unified Courses: CPL impact on {_n_eu} rows (eligible units) / {_n_st} (students)")

    # ---- typical-units RANGE: bake umin/umax when member colleges disagree --------
    # Units never split an identity (Sam, 2026-09-27): a merge or a mint that joins
    # records whose units differ keeps one identity and shows the range it joins,
    # so the consumer renders "lo–hi" and raises no alarm on its width. The range
    # and the scalar describe the members the row DISPLAYS (_row_ents, the #347
    # lesson), as the official-ID branch below does. Before 2026-09-29 the M-ID
    # range read coci_minted_memberships.json alone, which lacks merged-in
    # singletons and re-homed courses: 2,358 merge targets printed "—" or one
    # figure over members that differ, and 578 printed too narrow a range. The
    # memberships stay the fallback when the raw catalog is absent. The scalar
    # rule (48 rows carried a figure no displayed member has, on 2026-09-28) is
    # _units_from_members's. Deterministic → stable daily diff.
    _n_ur = _n_us = 0
    for r in rows:
        if r.get("id_system") in ("C-ID", "CCN-ID"):
            continue  # official rows: stats come from displayed members (below)
        mus = []
        _n_routed_here = _n_kept_here = 0
        # Same union as the eu/st rollup: curator merge targets inherit their
        # members' membership units (a UC-CUR id has no memberships of its own).
        # Members routed to a descriptor row by the articulation authority no
        # longer display here — the Members count becomes the REMAINING
        # membership records (what the row displays — the #347 lesson), not
        # arithmetic on the seed member_count (which can drift).
        for c in [r["id"]] + list(r.get("consolidated_from") or []) + merge_members.get(r["id"], []):
            for m in memships.get(c, []):
                if _nrm(m.get("control_number") or "") in _routed_live:
                    _n_routed_here += 1
                    continue
                _n_kept_here += 1
                u = m.get("units")
                if isinstance(u, (int, float)):
                    mus.append(u)
        if _n_routed_here:
            r["members"] = _n_kept_here
        # The courses a person joined to this M-ID list under it (_leaf_ids), so
        # its count grows by each one the state list holds: the count and the
        # member table say the same thing (second read of #3618).
        _joined_here = sum(1 for k in joined_courses.get(r["id"], ()) if _leaf_cns(k))
        if _joined_here and isinstance(r.get("members"), int):
            r["members"] += _joined_here
        shown = [e["u"] for e in _row_ents(r) if isinstance(e.get("u"), (int, float))]
        lo, hi, u = _units_from_members(
            shown, mus, r.get("units"),
            curation.get(r["id"], {}).get("typical_units") is not None)
        if lo is not None:
            r["umin"], r["umax"] = lo, hi
            _n_ur += 1
        if u != r.get("units"):
            r["units"] = u
            _n_us += 1

    # Official-ID row stats (Session 41) — derived from the row's DISPLAYED
    # members (claims ∪ folded leaves via _row_candidates), so the Members
    # count, Units/units-range, TOP, and Credit always describe the member
    # table the curator actually sees. Pre-fix: Members counted folded M-IDs
    # (2) while the table listed 3 claimant courses, and the range unioned
    # invisible folded members ("0–6 ⚠" vs displayed 4/6/4). Locked anchors
    # keep their curated scalars; members/umin/umax stay honest everywhere.
    _n_off = 0
    for r in rows:
        if r.get("id_system") not in ("C-ID", "CCN-ID"):
            continue
        ents = _row_ents(r)
        if not ents:
            continue
        _n_off += 1
        r["members"] = len(ents)
        us = [e["u"] for e in ents if isinstance(e.get("u"), (int, float))]
        if us:
            lo, hi = min(us), max(us)
            if lo != hi:
                r["umin"], r["umax"] = lo, hi
                _n_ur += 1
        if not r.get("locked"):
            if us:
                r["units"] = _Counter(us).most_common(1)[0][0]
            tops = [e["p"] for e in ents if e.get("p")]
            if tops:
                tval, tmix = _agg_unanimous(tops)
                if tval:
                    r["top"] = f"{tval}: {top_titles[tval]}" if tval in top_titles else tval
                r["flags"]["top_mixed"] = bool(tmix) or bool(r["flags"].get("top_mixed"))
            # Credit: modal over folded leaves' minted credit_status; a row with
            # no folded leaves (claims-only) defaults to Credit — C-ID/CCN
            # alignment is credit-course territory (the CCN anchor precedent).
            crs = [(cat.get(i) or sg.get(i) or {}).get("credit_status")
                   for i in _leaf_ids(r)]
            crs = [c for c in crs if c]
            if crs:
                cval, cmix = _agg_unanimous(crs)
                if cval:
                    r["credit"] = cval
                r["flags"]["credit_mixed"] = bool(cmix) or bool(r["flags"].get("credit_mixed"))
            if not r.get("credit"):
                r["credit"] = "Credit"
    print(f"  Unified Courses: units range on {_n_ur} rows; M-ID units set from "
          f"displayed members on {_n_us}; official-row stats refreshed on {_n_off}")

    # Compact all-course title index for the "Generate unified course" dialog —
    # a separate file the tab lazy-loads only when a curator opens it. Built from
    # the FINAL row set (post-Phase-B) plus stand-alone singletons, so consumed
    # M-IDs aren't offered as ghost merge targets and the new official-ID
    # identities are searchable. Each entry: [id, title, subject(s), kind, units].
    out_idx = os.path.join(odir, "unified_courses_index.js")
    idx = []
    for r in rows:
        k = r.get("id_system") if r.get("id_system") in ("C-ID", "CCN-ID") else r.get("kind")
        idx.append([r["id"], r.get("title"), ";".join(r.get("subj") or []), k, r.get("units")])
    for sid, v in sg.items():
        if sid not in merge_into:
            idx.append([sid, v.get("common_title"), v.get("subject"), "Stand-Alone", v.get("typical_units")])
    with open(out_idx, "w", encoding="utf-8") as f:
        f.write("/* Unified Courses search index — id,title,subject,kind. Lazy-loaded by the curation dialog. */\n"
                "window.CPL_UC_INDEX = " + json.dumps(idx, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(f"  Unified Courses: wrote {out_idx} ({len(idx)} index entries)")

    # ---- suggested-merge worklist (lazy) ------------------------------------
    # Precompute groups of courses that look like the SAME course, so a reviewer
    # can confirm merges in one click. Grouping key is a level-COLLAPSING title
    # signature (Session 57, Sam's "loosen existing lanes" — Title 5 §55050 lets a
    # college grant CPL for learning *similar* to a course's objectives, so level
    # variants are one common course; "better to over-merge than under-merge").
    # It removes parentheticals + articles AND folds the LEVEL axis (level words
    # begin/interm/advanced…, roman/word/digit ordinals, bare a–h section letters),
    # then sorts the remaining same-subject tokens — so "Japanese 1"/"Japanese II"/
    # "Elementary Japanese" now GROUP into one family (was level-SAFE: they stayed
    # apart). The level vocabulary mirrors kb/_similar_family_dryrun.py (the
    # measure-first dry-run that validated this: 99% discipline-unanimous within
    # family). STILL NEVER auto-applied — purely a worklist; the curator confirms
    # each group, so this only changes what SUGGESTIONS appear, never a merge.
    # (Generated file — add to the daily workflow git-add list.)
    #
    # Two sections (V2):
    #  - groups  (identity-anchored) — every group has >=1 main-payload identity
    #    (M-ID/Cluster, not locked, not a cid_conflict over-merge) + >=2 members;
    #    orphan singletons whose signature matches an identity are attached.
    #    Confirming MERGES into that existing identity. Higher value, shown first.
    #  - singleton_groups (NEW in V2) — signatures with >=2 single-college
    #    (Stand-Alone) courses that match NO existing identity. Confirming MINTS a
    #    brand-new unified course from them. Each carries `same_college`: True when
    #    every member resolves to one college (likely intra-college variant ladders
    #    / credit-noncredit / language pairs, NOT cross-college duplicates) — these
    #    are flagged in the UI and ranked last so genuine cross-college candidates
    #    surface first. (Decision 2026-05-22: include but flag + rank last.)
    from collections import Counter as _Ctr
    _SUG_DROP = {"the", "of", "to", "and", "for", "with", "in", "a", "an", "on", "at", "as"}
    _SUG_ROMAN = {"i": "1", "ii": "2", "iii": "3", "iv": "4", "v": "5",
                  "vi": "6", "vii": "7", "viii": "8", "ix": "9", "x": "10",
                  # + cardinal word-numbers (Session 46): "Smog Level One and
                  # Level Two" signatures like "Smog Level 1 and Level 2".
                  "one": "1", "two": "2", "three": "3", "four": "4",
                  "five": "5", "six": "6", "seven": "7", "eight": "8",
                  "nine": "9", "ten": "10"}
    # Level words we FOLD OUT (mirrors kb/_similar_family_dryrun.py, which mirrors
    # _consolidation_guards' level axis). Ambiguous markers (high/low/upper/lower)
    # are deliberately NOT folded — "High Voltage"/"High School" aren't levels.
    _SUG_LEVELWORDS = {"beginning", "beginner", "elementary", "introductory",
                       "introduction", "intro", "first", "basic", "preparatory",
                       "prep", "developmental", "intermediate", "second",
                       "advanced", "third", "fourth"}
    # STRUCTURAL SEGMENT/DIVIDER words (Session 58, Sam 2026-06-16, task 2). A
    # course split into segments ("Algebra 1-2, Semester 1" / "Elementary
    # Algebra, Part 1" / "ASL Level 1") fragmented into a DIFFERENT signature
    # than the un-segmented family ("Algebra 3-4" → "algebra") because the
    # divider word (part/semester/level) survived. Folding these out groups the
    # whole keyword family under one signature so the worklist surfaces it as ONE
    # group — Sam's ask: "courses with an obvious keyword that signals strong
    # alignment" should appear in the initial Suggested Merges. TIGHT, high-
    # confidence set ONLY — segment markers that are almost never a content noun.
    # Deliberately EXCLUDED as too risky (real content words): "section" (Conic
    # Sections), "unit"/"units" (Intensive Care Unit), "course"/"courses",
    # "series"/"sequence"/"term"/"quarter"/"block"/"phase". Measured impact:
    # 8,491 → 8,352 multi-member groups, +165 identities into families, max group
    # 44 → 60; genuinely-distinct courses STAY apart (Linear/College/Pre-Algebra
    # keep their distinguishing token). Suggestions-only — the curator confirms
    # every group, so this only changes what SURFACES, never an auto-merge.
    _SUG_SEGMENT = {"part", "semester", "module", "half", "level", "levels"}

    # SYNONYM / alias map (Session 58, Sam 2026-06-16). Abbreviation↔expansion
    # pairs share ZERO tokens — "ESL" and "English as a Second Language" never
    # group, and no similarity threshold can bridge a zero-overlap pair (the
    # strings have no word in common). This normalizes the EXPANSION phrase to
    # its canonical short form BEFORE tokenizing, so both collapse to the same
    # signature. Curated, unambiguous-standalone-abbreviation only (ESL/ASL/PE/
    # Math) — kb/synonym_map.json carries the rules + grows over time. Phrases
    # are word-boundary anchored + applied longest-first. Measured: ESL family
    # unifies to ~84 identities; sub-families (esl grammar / reading-writing /
    # conversation) correctly stay apart on their distinguishing word; global
    # group count essentially flat (8,352→8,358). Suggestions-only.
    _sug_syn = {}
    try:
        _sm = _load("synonym_map.json") or {}
        _sug_syn = {str(k).lower().strip(): str(v).lower().strip()
                    for k, v in (_sm.get("synonyms") or {}).items() if k and v}
    except Exception:
        _sug_syn = {}
    # Longest phrase first so multi-word expansions resolve before sub-phrases.
    _sug_syn_pairs = [(re.compile(r"\b" + re.escape(k) + r"\b"), v)
                      for k, v in sorted(_sug_syn.items(), key=lambda kv: -len(kv[0]))]

    # Conservative morphological stemmer (Session 70 — Sam's "Conversational ≠
    # Conversation" find). Folds inflectional/derivational suffixes so title
    # variants converge BEFORE the signature is formed (conversation/
    # conversational→conv, assisting/assistant→assist, welding/welds→weld,
    # electrical/electricity→electr). Suffix-strip, longest-meaningful-first,
    # iterated to a fixed point with a 4-char minimum stem. Identical to the
    # measure-first dry-run (kb/_morphological_variant_dryrun.py) that sized this:
    # +866 identities into merge groups, 326 clean / 246 cross-discipline unions —
    # the latter are flagged (not withheld) in the worklist, since it's
    # suggestions-only and the curator confirms every group.
    _SUG_STEM_SUF = ("ization", "ation", "ition", "ement", "ment", "ance",
                     "ence", "ing", "ed", "ant", "ent", "ive", "ity", "al",
                     "ics", "ic", "es", "er", "or")

    def _sug_stem1(w):
        if len(w) <= 4:
            return w
        if w.endswith("ies") and len(w) - 3 >= 3:
            return w[:-3] + "y"
        if w.endswith("ological"):
            return w[:-8] + "olog"
        if w.endswith("ology") and len(w) - 5 >= 3:
            return w[:-5] + "olog"
        for suf in _SUG_STEM_SUF:
            if w.endswith(suf) and len(w) - len(suf) >= 4:
                return w[:-len(suf)]
        if w.endswith("s") and not w.endswith("ss") and len(w) - 1 >= 4:
            return w[:-1]
        return w

    def _sug_stem(w):
        prev = None
        for _ in range(4):
            if w == prev:
                break
            prev = w
            w = _sug_stem1(w)
        return w

    def _sug_sig(t):
        t = re.sub(r"\([^)]*\)", " ", str(t or "").lower())
        t = re.sub(r"[^a-z0-9 ]+", " ", t)
        if _sug_syn_pairs:
            t = " ".join(t.split())          # single-space so phrases match
            for _rx, _rep in _sug_syn_pairs:
                t = _rx.sub(_rep, t)
        toks = []
        for w in t.split():
            if w in _SUG_DROP or w in _SUG_LEVELWORDS or w in _SUG_ROMAN:
                continue                        # article / level word / ordinal
            if w in _SUG_SEGMENT:
                continue                        # structural segment divider
            if w.isdigit():
                continue                        # numeric level/sequence
            if len(w) == 1 and "a" <= w <= "h":
                continue                        # bare a–h section letter
            toks.append(_sug_stem(w))           # morphological fold (Session 70)
        return " ".join(sorted(set(toks)))

    def _sug_score(members):
        # cohesion: subject agreement (modal share) + units agreement + size.
        subc = _Ctr(x for m in members for x in str(m["s"] or "").split(";") if x)
        modal = (subc.most_common(1)[0][1] / len(members)) if subc else 0.0
        us = [m["u"] for m in members if m["u"] is not None]
        units_ok = (sum(1 for u in us if abs(u - us[0]) < 0.5) / len(members)) if us else 0.0
        return round(0.5 * modal + 0.3 * units_ok + 0.2 * min(len(members), 10) / 10.0, 3)

    sug = {}
    for r in rows:
        # Official C-ID/CCN anchors JOIN their title-signature group as the
        # canonical MERGE TARGET (Sam 2026-06-10: "when there is an aligned
        # C-ID or CCN, we should rely on it as the common course reference" —
        # we only mint M-IDs where no official id exists). They are never
        # mergeable members themselves; the consumer picks the highest-
        # precedence identity (CCN > C-ID > M-ID) as the Confirm target.
        is_official_anchor = bool(r.get("locked")) and r.get("id_system") in ("C-ID", "CCN-ID")
        if not is_official_anchor:
            if r.get("locked") or r.get("id_system") not in ("M-ID", "Unified"):
                continue
            if (r.get("match") or {}).get("cid_conflict"):
                continue
        s = _sug_sig(r.get("title"))
        if not s:
            continue
        sug.setdefault(s, {"main": [], "sing": []})["main"].append(
            {"id": r["id"], "t": r.get("title"), "s": ";".join(r.get("subj") or []),
             "u": r.get("units"), "k": r.get("id_system"), "d": r.get("disc")})
    # Singletons: attach to an anchored signature when one exists; otherwise
    # bucket by signature as a singleton-only merge candidate (V2).
    _sug_row_ids = {r["id"] for r in rows}
    sing_only = {}
    for sid, v in sg.items():
        if sid in merge_into:
            continue
        # A singleton whose id is ALSO a payload identity row has been PROMOTED
        # (a curator/auto merge folded a course into it, so it now renders as a
        # multi-member Course/M-ID/Unified row). Its stale singleton record must
        # not be re-offered as a free orphan — doing so paired the identity with
        # its own ghost (member id == anchor id), a no-op "self-merge" the
        # worklist surfaced as a confusing duplicate (Sam, 2026-06-15). Skip it.
        if sid in _sug_row_ids:
            continue
        s = _sug_sig(v.get("common_title"))
        if not s:
            continue
        m = {"id": sid, "t": v.get("common_title"), "s": v.get("subject") or "",
             "u": v.get("typical_units"), "k": "Stand-Alone", "g": 1,
             "d": v.get("discipline")}
        g = sug.get(s)
        if g:  # attach only to an existing main-anchored signature
            g["sing"].append(m)
        else:
            sing_only.setdefault(s, []).append(m)

    # Identifier-precedence order for the worklist's merge target: CCN > C-ID >
    # M-ID > Unified (§10). Anchors sort first so the consumer's "first non-
    # Stand-Alone member" target pick lands on the official id when one exists.
    _SUG_K_PRI = {"CCN-ID": 0, "C-ID": 1, "M-ID": 2, "Unified": 3}
    sug_groups = []
    for s, g in sug.items():
        members = sorted(g["main"], key=lambda m: _SUG_K_PRI.get(m["k"], 9)) + g["sing"]
        mergeable = [m for m in members if m["k"] not in ("C-ID", "CCN-ID")]
        # Need something to merge (≥1 non-anchor) and ≥2 members total; a group
        # that is ONLY anchors (or one anchor alone) is not a worklist item.
        if not g["main"] or not mergeable or len(members) < 2:
            continue
        sug_groups.append({"sig": s, "n": len(members), "score": _sug_score(members),
                           "members": members})
    sug_groups.sort(key=lambda x: -x["score"])

    # Singleton-only groups (>=2 stand-alone members, no anchor). Compute a
    # same_college flag via the title-filtered forward join to the raw COCI list
    # (the same join the member-row build uses), so intra-college variant ladders
    # are flagged and demoted rather than presented as cross-college duplicates.
    def _sing_colleges(sid):
        if not _have_raw:
            return None
        return {ent["c"] for ent in _row_candidates({"id": sid, "id_system": "M-ID"})}

    singleton_groups = []
    for s, members in sing_only.items():
        if len(members) < 2:
            continue
        cols = set()
        for m in members:
            c = _sing_colleges(m["id"])
            if c:
                cols |= c
        # same_college True only when we positively resolved colleges and they
        # collapse to one; unknown (raw list absent / no match) -> not flagged.
        same_college = bool(cols) and len(cols) <= 1
        singleton_groups.append({"sig": s, "n": len(members), "score": _sug_score(members),
                                 "same_college": same_college, "members": members})
    # Cross-college candidates first (by cohesion); flagged same-college last.
    singleton_groups.sort(key=lambda x: (x["same_college"], -x["score"]))

    # ── Co-articulation family merges (NEW, 2026-06-04) — surface near-duplicate
    # M-IDs that the level-SAFE _sug_sig MISSES. The same course gets minted as
    # many single-college M-IDs whose titles differ only by level/format wording
    # ("Emergency Medical Technician" / "EMT Academy" / "EMT (Basic)" / "EMT I" /
    # "EMT Training" …); _sug_sig keeps them apart on purpose, so the EMT-style
    # clusters never surface for merging. This pass groups identities by the
    # ordinal-rule _fam_key (module-level; the SAME key the CER consolidation
    # uses) — SAFE because it's GATED on CO-ARTICULATION: two identities group
    # only when they share a credential in coci_articulations.json AND the family
    # key. That gate keeps it tight (~54 groups / 120 ids) instead of a global
    # over-merge, and the ordinal rule keeps Calculus I≠II / Paramedic 2/3/4
    # apart. Confirming a group reuses doConsolidate → merge_into (→ CCR + the
    # auditor); the EACR/CER articulation views are static raw-M-ID, so they don't
    # re-collapse from it until a re-key. NEVER auto-applied — a worklist only.
    from collections import defaultdict as _dd
    family_groups = []
    _art_doc = _load("coci_articulations.json") or {}
    if _art_doc.get("articulations"):
        # mergeable CCR rows by id (same gate as the anchored `sug` loop above)
        _row_by_id = {}
        for r in rows:
            if r.get("locked") or r.get("id_system") not in ("M-ID", "Unified"):
                continue
            if (r.get("match") or {}).get("cid_conflict"):
                continue
            _row_by_id[r["id"]] = r
        # credential -> set of mergeable ids that articulate to it
        _cred_ids = _dd(set)
        for a in _art_doc["articulations"]:
            cid, ut = a.get("course_id"), a.get("unified_title")
            if ut and cid in _row_by_id:
                _cred_ids[ut].add(cid)
        # within each credential, group ids by (M-ID subject prefix, family key);
        # emit groups of >=2, de-duping an id-set that co-articulates to several
        # credentials. The SUBJ4 prefix gate keeps the merge WITHIN one discipline
        # (per the M-ID invariant "one discipline ⇒ one SUBJ4"), so a generic
        # title can't fold across disciplines (e.g. AUTO + AVIA under one ASE
        # cert). Conservative on purpose — a worklist over-surfacing a bad merge
        # is worse than missing a cross-SUBJ4 one (curators can still Unify those).
        _seen_fam = set()
        for ut, ids in _cred_ids.items():
            fam = _dd(list)
            for cid in ids:
                k = _fam_key(_row_by_id[cid].get("title"))
                if k:
                    subj4 = str(cid).split(" ", 1)[0]   # "EMST M1064" → "EMST"
                    fam[(subj4, k)].append(cid)
            for (_subj4, k), cids in fam.items():
                if len(cids) < 2:
                    continue
                key = tuple(sorted(cids))
                if key in _seen_fam:
                    continue
                _seen_fam.add(key)
                # Lead with the cleanest-title identity (fewest tokens) so the
                # worklist's default merge target is the canonical name (e.g.
                # "Emergency Medical Technician", not "…Basic Training Application")
                # — mirrors the CER consolidation's representative pick.
                _cids = sorted(cids, key=lambda c: (
                    len((_row_by_id[c].get("title") or "").split()), c))
                members = [{"id": cid, "t": _row_by_id[cid].get("title"),
                            "s": ";".join(_row_by_id[cid].get("subj") or []),
                            "u": _row_by_id[cid].get("units"),
                            "k": _row_by_id[cid].get("id_system"),
                            "d": _row_by_id[cid].get("disc")}
                           for cid in _cids]
                family_groups.append({"sig": k, "n": len(members),
                                      "score": _sug_score(members),
                                      "credential": ut, "members": members})
        # sig tiebreak: equal scores otherwise order nondeterministically run-to-run,
        # churning the committed artifact on no-op days
        family_groups.sort(key=lambda x: (-x["score"], x["sig"]))

    # ── Evidence lane (R3, 2026-06-11 — docs/official_id_fold_scope.md) ──────
    # Rows whose promotions evidence did NOT clear the R2 auto bar (mixed /
    # below-80% — today's cid_conflict) plus rows that cleared it but Phase B
    # had nothing to act on (a lone claimant of an official id with no CCR
    # anchor row). The conflicts used to be EXCLUDED from the worklist entirely
    # — silently hidden. Now each surfaces under its TOP evidence target with
    # the full witness distribution; Confirm folds the checked members into the
    # official id via the #341/#342 flow (the descriptor catalog is a valid
    # target, row or no row). Members whose own colleges DISAGREE on the target
    # (multi-target evidence) ship `x:1` → the consumer pre-UNCHECKS them, so a
    # curator opts IN to folding a contested row (e.g. FLSP M1379 "Intermediate
    # Spanish": SPAN 200 ×8 vs SPAN 210 ×6 — two courses wearing one title).
    evidence_groups = []
    _ev_anchor_title = {r["id"]: r.get("title") for r in rows
                        if r.get("locked") and r.get("id_system") in ("C-ID", "CCN-ID")}
    _ev_by_target = {}
    # R4 stand-alone lane entries ride the same builder as light pseudo-rows
    # (g:1 in the member payload — the consumer already renders "· Stand-Alone").
    _sg_pseudo = [{"id": sid, "title": sv.get("common_title"),
                   "subj": [sv["subject"]] if sv.get("subject") else [],
                   "units": sv.get("typical_units"), "id_system": "M-ID",
                   "match": m, "_sg": 1}
                  for sid, sv, m in _sg_lane]
    for r in list(rows) + _sg_pseudo:
        ev = (r.get("match") or {}).get("evidence")
        if not ev or r.get("locked") or r.get("id_system") not in ("M-ID", "Unified"):
            continue
        # Group under the top KIN-VALID target when the kinship gate filtered
        # any witnesses (a row's strongest REAL target); raw counts tiebreak.
        # NB: kin == {} means ALL witnesses failed (≠ absent, which means none
        # were filtered) — hence the explicit None check, not `or`.
        kn = (r.get("match") or {}).get("kin")
        kn = ev if kn is None else kn
        top = max(ev, key=lambda k: (kn.get(k, 0), ev[k]))
        _ev_by_target.setdefault(top, []).append(r)
    for top, claimants in _ev_by_target.items():
        osys = "CCN-ID" if top.startswith("CCN:") else "C-ID"
        oid = top.split(":", 1)[1]
        if not (oid in _ev_anchor_title or (osys == "C-ID" and oid in _cid_desc_rec)
                or (osys == "CCN-ID" and oid in _ccn_id_set)):
            continue  # unknown official id — leave to the badge only
        otitle = (_ev_anchor_title.get(oid)
                  or (_cid_desc_rec.get(oid) or {}).get("common_title") or oid)
        members = [{"id": oid, "t": otitle, "s": oid.split()[0], "u": None, "k": osys}]
        wit = tm_total = 0

        def _kin_of(r):
            mt = r.get("match") or {}
            return mt["kin"] if mt.get("kin") is not None else (mt.get("evidence") or {})

        for r in sorted(claimants, key=lambda r: -_kin_of(r).get(top, 0)):
            ev = (r.get("match") or {}).get("evidence") or {}
            m = {"id": r["id"], "t": r.get("title"),
                 "s": ";".join(r.get("subj") or []), "u": r.get("units"),
                 "k": r.get("id_system"), "d": r.get("disc"),
                 "ev": {k.split(":", 1)[1]: v
                        for k, v in sorted(ev.items(), key=lambda x: -x[1])}}
            if r.get("_sg"):
                m["g"] = 1  # stand-alone (R4) — consumer renders "· Stand-Alone"
            if len(ev) > 1:
                m["x"] = 1  # contested — pre-unchecked in the consumer
            # Title-mismatch (the kinship gate, Session 41): witnesses whose own
            # course titles don't match this remnant — stale chimera-era
            # receipts. tm = how many of the group target's witnesses failed;
            # all-failed members are pre-unchecked like contested ones.
            kin_top = _kin_of(r).get(top, 0)
            raw_top = ev.get(top, 0)
            if kin_top < raw_top:
                m["tm"] = raw_top - kin_top
                tm_total += m["tm"]
                if kin_top == 0:
                    m["x"] = 1
            members.append(m)
            wit += kin_top
        g = {"sig": oid, "official": otitle, "n": len(members),
             "score": wit, "members": members}
        if tm_total:
            g["tm"] = tm_total
        evidence_groups.append(g)
    # Kin-valid witnesses rank; groups with NONE (pure stale-receipt noise) sink
    # to the bottom instead of swamping the curator's queue.
    evidence_groups.sort(key=lambda g: -g["score"])

    # ── Description-evidence lane (Session 45 — the DARK-M-ID consolidator) ──
    # kb/desc_consolidation_out/candidates.json is the committed receipt of
    # kb/_desc_consolidation_dryrun.py: TF-IDF description-similarity groups
    # over M-IDs with NO official evidence at all (no C-ID/CCN claim, no
    # c-id.net coverage, no promotions, no curation — 13.9k of 16.1k after the
    # statewide router). It finds what the level-safe TITLE signature cannot:
    # the same course under genuinely different names ("Infant and Toddler
    # Care and Curriculum" / "Care and Education of Infants and Toddlers" —
    # even singular/plural splits the sig). Level/gender/sport guards + units
    # + credit gates are applied at receipt build; here we only JOIN it:
    # validate each member is still a live mergeable row at regen time (drop
    # merged/promoted/curated ids), drop groups < 2. The receipt is re-run
    # MANUALLY (descriptions move slowly — like the c-id.net refresh), so the
    # daily cron stays flat and byte-stable. NEVER auto-applied — a worklist.
    desc_groups = []
    _desc_doc = _load(os.path.join("desc_consolidation_out", "candidates.json"))
    if _desc_doc:
        _mergeable = {r["id"]: r for r in rows
                      if not r.get("locked")
                      and r.get("id_system") in ("M-ID", "Unified")
                      and not (r.get("match") or {}).get("cid_conflict")}
        for g in _desc_doc.get("groups", []):
            live = [m for m in g.get("members", []) if m.get("id") in _mergeable]
            if len(live) < 2:
                continue
            # cleanest title leads (fewest tokens) — the worklist's default
            # merge target / unified title, mirroring the family lane.
            live.sort(key=lambda m: (len(str(m.get("title") or "").split()),
                                     m["id"]))
            members = [{"id": m["id"], "t": _mergeable[m["id"]].get("title"),
                        "s": ";".join(_mergeable[m["id"]].get("subj") or []),
                        "u": _mergeable[m["id"]].get("units"),
                        "k": _mergeable[m["id"]].get("id_system"),
                        "d": _mergeable[m["id"]].get("disc")}
                       for m in live]
            desc_groups.append({"sig": members[0]["t"] or members[0]["id"],
                                "n": len(members),
                                "score": g.get("cos_min"),
                                "cos_max": g.get("cos_max"),
                                "same_college": not g.get("cross_college"),
                                "terms": (g.get("shared_terms") or [])[:5],
                                "members": members})
        # cross-college first, then tightest cohesion; sig tiebreak so equal
        # scores don't churn the committed artifact run-to-run
        desc_groups.sort(key=lambda x: (x["same_college"], -(x["score"] or 0),
                                        x["sig"]))

    # ── Title-evidence lane (Session 46 — the AUTO/smog over-mint case) ──────
    # kb/title_consolidation_out/candidates.json is the committed receipt of
    # kb/_title_consolidation_dryrun.py: IDF-weighted TITLE-token similarity
    # over dark M-IDs PLUS Stand-Alone singletons (the desc lane can't see
    # singletons, and its units gate blocks externally standardized curricula
    # whose unit packaging varies by college — BAR smog runs 1.0-7.0 units for
    # one state spec). Guards (two-axis levels, word-numbers, years, variant
    # type, gender/sport, discipline-or-TOP corroboration) are applied at
    # receipt build via kb/_consolidation_guards.py; here we only JOIN it:
    # validate M-ID members are live mergeable rows and Stand-Alone members
    # are live un-merged singletons, drop groups < 2. Mixed groups merge into
    # the M-ID (the consumer's existing target pick); all-singleton groups
    # mint a new unified course (target stays blank). Re-run MANUALLY like
    # the desc receipt, so the daily cron stays byte-stable. NEVER auto-applied.
    title_groups = []
    _title_doc = _load(os.path.join("title_consolidation_out", "candidates.json"))
    if _title_doc:
        _mergeable_t = {r["id"]: r for r in rows
                        if not r.get("locked")
                        and r.get("id_system") in ("M-ID", "Unified")
                        and not (r.get("match") or {}).get("cid_conflict")}
        for g in _title_doc.get("groups", []):
            members = []
            for m in g.get("members", []):
                mid = m.get("id")
                if m.get("standalone"):
                    sv = sg.get(mid)
                    if not sv or mid in merge_into:
                        continue
                    members.append({"id": mid, "t": sv.get("common_title"),
                                    "s": sv.get("subject") or "",
                                    "u": sv.get("typical_units"),
                                    "k": "Stand-Alone", "g": 1,
                                    "d": sv.get("discipline"),
                                    "_sort": (1, len(str(sv.get("common_title") or "").split()), mid)})
                else:
                    r = _mergeable_t.get(mid)
                    if not r:
                        continue
                    members.append({"id": mid, "t": r.get("title"),
                                    "s": ";".join(r.get("subj") or []),
                                    "u": r.get("units"),
                                    "k": r.get("id_system"),
                                    "d": r.get("disc"),
                                    "_sort": (0, len(str(r.get("title") or "").split()), mid)})
            if len(members) < 2:
                continue
            # identities first (the Confirm target), cleanest title leading —
            # mirrors the family/desc lanes' representative pick.
            members.sort(key=lambda m: m["_sort"])
            for m in members:
                del m["_sort"]
            title_groups.append({"sig": members[0]["t"] or members[0]["id"],
                                 "n": len(members),
                                 "score": g.get("cos_min"),
                                 "cos_max": g.get("cos_max"),
                                 "same_college": not g.get("cross_college"),
                                 "spread": g.get("units_spread"),
                                 "terms": (g.get("shared_terms") or [])[:5],
                                 "members": members})
        title_groups.sort(key=lambda x: (x["same_college"], -(x["score"] or 0),
                                         x["sig"]))

    # ── Curated-anchor duplicates lane (SkyLand S226, 2026-09-04) ─────────────
    # The May 2026 curated common-course anchors whose title and discipline
    # exactly match a catalog identity — the Z-band retirement's duplicates.json
    # (130 at the land), recomputed live so it shrinks as the curator confirms.
    # Runs AFTER Phase B and the routing folds so a twin merged away resolves
    # to the row that actually displays. HUMAN-CONFIRMED, NEVER auto-applied.
    legacy_groups = legacy_anchor_duplicate_groups(
        cc, cat, sg, merge_into, rows, disc_of,
        (_load("discipline_aliases.json") or {}).get("aliases") or {})

    out_sug = os.path.join(odir, "unified_courses_suggestions.js")
    _sc_flagged = sum(1 for g in singleton_groups if g["same_college"])
    sug_payload = {"generated_at": _dt.now().strftime("%Y-%m-%d %H:%M"),
                   "count": len(sug_groups), "groups": sug_groups,
                   "singleton_count": len(singleton_groups),
                   "singleton_groups": singleton_groups,
                   "family_count": len(family_groups),
                   "family_groups": family_groups,
                   "desc_count": len(desc_groups),
                   "desc_groups": desc_groups,
                   "title_count": len(title_groups),
                   "title_groups": title_groups,
                   "evidence_count": len(evidence_groups),
                   "evidence_groups": evidence_groups,
                   "legacy_count": len(legacy_groups),
                   "legacy_groups": legacy_groups}
    with open(out_sug, "w", encoding="utf-8") as f:
        f.write("/* Unified Courses suggested-merge worklist — lazy-loaded. groups = "
                "identity-anchored same-title merges; singleton_groups = NEW unified "
                "courses minted from single-college matches (same_college flag = likely "
                "intra-college variants); family_groups = co-articulation family merges "
                "(near-duplicate M-IDs the level-safe signature misses, gated on a shared "
                "credential + the ordinal-rule family key); desc_groups = description-"
                "evidence merges over DARK M-IDs (no official evidence anywhere; TF-IDF "
                "catalog-description similarity, level/gender/sport-guarded — see "
                "kb/_desc_consolidation_dryrun.py); title_groups = title-evidence merges "
                "over dark M-IDs + Stand-Alone singletons (IDF-weighted title similarity, "
                "guard-suite gated, NO units gate — externally standardized curricula vary "
                "unit packaging by college; see kb/_title_consolidation_dryrun.py); "
                "evidence_groups = COCI-evidence "
                "folds into official C-ID/CCN ids (witness counts per member; x=1 members "
                "are contested and pre-unchecked); legacy_groups = the May 2026 curated "
                "common-course anchors (kb/common_courses.json, locked rows) whose title and "
                "discipline exactly match a catalog identity — the live twin(s) first, the "
                "anchor last, so the worklist's survivor rule folds the anchor into the "
                "catalog course (see legacy_anchor_duplicate_groups). HUMAN-CONFIRMED, NEVER "
                "auto-applied. */\n"
                "window.CPL_UC_SUGGESTIONS = " + json.dumps(sug_payload, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(f"  Unified Courses: wrote {out_sug} ({len(sug_groups)} anchored + "
          f"{len(singleton_groups)} singleton-only + {len(family_groups)} co-articulation-family + "
          f"{len(desc_groups)} description-evidence + {len(title_groups)} title-evidence + "
          f"{len(evidence_groups)} evidence + {len(legacy_groups)} curated-anchor-duplicate groups "
          f"[{_sc_flagged} same-college flagged])")

    # ---- DR-25: the subject-discipline edge fills what the M-ID-only passes
    # never reached (Sam, 2026-09-08, sheet items 1 and 2). Blanks only; every
    # fill carries its `dsrc`. See discipline_edge_fill().
    _ef = discipline_edge_fill(rows, kdir)
    print(f"  Unified Courses: discipline edge filled {_ef['filled_map']:,} from the subject map "
          f"+ {_ef['filled_ref']:,} from the identifier reference; "
          f"{_ef['blank_after']:,} still blank")

    mq = (_load(os.path.join("reference", "mq_disciplines.json")) or {}).get("disciplines", [])
    payload = {"generated_at": _dt.now().strftime("%Y-%m-%d %H:%M"), "beta": True,
               "colleges": colleges, "mq_disciplines": sorted(mq),
               "count_inbrowser": len(rows),
               "count_total": len(cat) + len(sg) + len(clusters) + curated_n + ccn_n,
               # What's already folded into git (kb/coci_curation.json at build
               # time) — the client diffs the live Supabase overlay against this
               # to count edits still awaiting the daily sync.
               # Only entries carrying a discipline or a merge_into: the client reads the discipline
               # (pendingSyncCount) and the key's presence for a baked merge (replayLiveMerges); an
               # honors_of-only or title-only entry would arrive as a null it never reads (#3315's
               # fourth review). _curated rows always carry a non-null discipline, so the count holds.
               "committed_curation": {cid: c.get("discipline") for cid, c in curation.items()
                                      if c.get("discipline") or c.get("merge_into")},
               # Descriptions already folded into git (kb/coci_curation.json) — the
               # client diffs the live description overlay against this to count
               # description edits still awaiting the daily sync.
               "committed_descriptions": {cid: c["description"] for cid, c in curation.items() if c.get("description")},
               # TOP code -> program title (small, ~400 entries) so the main
               # list can show the TOP title on hover without the lazy member file.
               "topmap": top_titles,
               "export_path": "exports/unified_courses.xlsx", "rows": rows}
    with open(out_js, "w", encoding="utf-8") as f:
        f.write("/* Unified Courses (COCI identity layer) — auto-generated. AI-assisted STAGING. */\n"
                "window.CPL_UNIFIED_COURSES = " + json.dumps(payload, ensure_ascii=False) + ";\n")
    print(f"  Unified Courses: wrote {out_js} ({len(rows)} in-browser rows, {len(colleges)} colleges)")

    # ---- lazy course-description detail file --------------------------------
    # Descriptions live in a SEPARATE file the tab lazy-loads only when a reviewer
    # opens the row-details modal, keeping unified_courses_data.js lean. Precedence
    # per id: curated (kb_curation) > existing layer (minted/synthesized/C-ID) >
    # raw CatalogDescription fallback from the per-college list.
    coci_ref = (_load(os.path.join("reference", "coci_courses.json")) or {}).get("courses", {})
    base_desc = {}  # course_id -> {"d": text, "s": source}
    for mid, v in cat.items():
        if v.get("description"):
            base_desc[mid] = {"d": v["description"], "s": v.get("description_source") or ""}
        elif v.get("description_note"):
            # The legacy marker kb/_card_descriptions.py leaves when no member course has a description (S811):
            # shown as a note with its own source, never as a description.
            base_desc[mid] = {"d": v["description_note"], "s": "note: " + (v.get("description_flag") or "")}
    for uid, v in clusters.items():
        if v.get("synthesized_description"):
            base_desc[uid] = {"d": v["synthesized_description"], "s": "synthesized"}
    for ccid, v in cc.items():
        if v.get("description"):
            base_desc[ccid] = {"d": v["description"], "s": v.get("description_source") or ""}
    for ccid, v in coci_ref.items():
        if v.get("description") and ccid not in base_desc:
            base_desc[ccid] = {"d": v["description"], "s": v.get("id_system") or "COCI"}

    # Emit details for in-browser rows AND stand-alone courses (so their modal has
    # a description too). Iterate in stable order so output key order is stable.
    details, _filled_raw = {}, 0

    def _detail_for(r):
        nonlocal _filled_raw
        cid = r["id"]
        if cid in details:
            return
        cd = cur_desc_of(cid)
        if cd:
            details[cid] = {"d": cd, "s": "curated"}
        elif cid in base_desc:
            details[cid] = base_desc[cid]
        else:
            rd = _row_rawdesc(r)
            if rd:
                details[cid] = {"d": rd, "s": "local catalog (COCI)"}
                _filled_raw += 1

    for r in rows:
        _detail_for(r)
    for sid, v in sg.items():
        if sid in merge_into or sid in merge_members:
            continue
        _detail_for({"id": sid, "id_system": "M-ID"})
    out_det = os.path.join(odir, "unified_courses_details.js")
    with open(out_det, "w", encoding="utf-8") as f:
        f.write("/* Unified Courses descriptions — id -> {d:description, s:source}. "
                "Lazy-loaded by the row-details modal. Curated descriptions override the base. */\n"
                "window.CPL_UC_DETAILS = " + json.dumps(details, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(f"  Unified Courses: wrote {out_det} ({len(details)} descriptions, {_filled_raw} filled from raw list)")

    # ---- lazy stand-alone (singleton) rows ----------------------------------
    # The ~57k single-college courses are deliberately kept OUT of the main
    # payload (it would balloon to tens of MB). They live in their own file the
    # tab loads only when a reviewer selects the "Stand-Alone" kind filter, so
    # they become visible + curatable without slowing the default view.
    sa_rows = []
    for sid, v in sg.items():
        if sid in merge_into or sid in merge_members:
            continue
        sa_rows.append(_add_prov({"kind": "Stand-Alone", "id": sid, "title": v.get("common_title"),
                        "disc": disc_of(sid, v.get("discipline")), "xdisc": xdisc_of(sid), "credit": v.get("credit_status"),
                        "units": v.get("typical_units"), "top": v.get("top_code"),
                        "subj": [v["subject"]] if v.get("subject") else [],
                        "members": 1, "conf": v.get("confidence"),
                        "id_system": "M-ID", "locked": False,
                        "flags": flags_of(v, sid),
                        "reviewed_by": reviewed_by_of(sid), "reviewed_at": reviewed_at_of(sid),
                        "adopted": [], "potential": []}, sid, v))
    if _have_raw:
        for r in sa_rows:
            m = _row_official(r)
            if m:
                r["match"] = m
    # DR-25 again: a stand-alone course is filed under a discipline by the same
    # edge as an identity, and the blank island counts both.
    _efs = discipline_edge_fill(sa_rows, kdir)
    print(f"  Unified Courses: stand-alone edge filled {_efs['filled_map']:,} + {_efs['filled_ref']:,}; "
          f"{_efs['blank_after']:,} still blank")

    out_sa = os.path.join(odir, "unified_courses_standalone.js")
    sa_payload = {"generated_at": _dt.now().strftime("%Y-%m-%d %H:%M"), "rows": sa_rows}
    with open(out_sa, "w", encoding="utf-8") as f:
        f.write("/* Unified Courses stand-alone (single-college) rows — lazy-loaded "
                "only when the 'Stand-Alone' kind filter is selected. */\n"
                "window.CPL_UC_STANDALONE = " + json.dumps(sa_payload, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(f"  Unified Courses: wrote {out_sa} ({len(sa_rows)} stand-alone rows)")

    # ---- lazy member-college rows (forward join to the raw COCI course list) -
    # For each displayed identity, list the member college courses that roll up
    # to it (forward join via _row_ents — see the shared index build above).
    # Forward-joining avoids guessing on ambiguous (subject, number) pairs: an
    # over-merged identity may surface a course under multiple (already-flagged)
    # cards rather than picking one. Lazy-loaded only when a row is expanded.
    if _have_raw:
        # members.js stays lean: per member college course we keep code/title +
        # units (u) + the self-describing TOP code (p, e.g. "0949.00: Automotive
        # Collision Repair"). The CatalogDescription is heavy (~56MB across all
        # member rows) so it is split into a SEPARATE on-demand file the tab loads
        # only when a curator asks to see member descriptions. mdesc[id] is a list
        # PARALLEL to members[id] (same order), each truncated to 500 chars.
        members, mdesc = {}, {}
        for r in rows + sa_rows:
            ents = _row_ents(r)
            if not ents:
                continue
            members[r["id"]] = [
                dict({"c": e["c"], "n": e["n"], "t": e["t"],
                      "u": e.get("u"), "p": e.get("p") or "",
                      "cn": e.get("cn") or ""},  # control # → the ⤴ re-home key
                     **({"e": 1} if e.get("e") else {}))
                for e in ents]
            ds = [(e.get("d") or "")[:500] for e in ents]
            if any(ds):
                mdesc[r["id"]] = ds

        out_mem = os.path.join(odir, "unified_courses_members.js")
        mem_payload = {"generated_at": _dt.now().strftime("%Y-%m-%d %H:%M"),
                       "colleges": mcolleges, "members": members, "topmap": top_titles}
        with open(out_mem, "w", encoding="utf-8") as f:
            f.write("/* Unified Courses member-college rows — id -> [{c:collegeIdx, n:code, t:title, u:units, p:topcode, e?:1}]. "
                    "e:1 = the raw COCI title carried encoding artifacts (repaired for display; queued in kb/coci_title_corrections.json). "
                    "topmap maps a TOP code -> program title. Lazy-loaded when a row is expanded. "
                    "colleges[] holds the names. Descriptions are in unified_courses_member_desc.js. */\n"
                    "window.CPL_UC_MEMBERS = " + json.dumps(mem_payload, ensure_ascii=False, separators=(",", ":")) + ";\n")
        total = sum(len(v) for v in members.values())
        print(f"  Unified Courses: wrote {out_mem} ({len(members)} identities, {total} member rows, {len(mcolleges)} colleges)")

        out_md = os.path.join(odir, "unified_courses_member_desc.js")
        md_payload = {"generated_at": _dt.now().strftime("%Y-%m-%d %H:%M"), "desc": mdesc}
        with open(out_md, "w", encoding="utf-8") as f:
            f.write("/* Unified Courses member-course descriptions — id -> [desc,...] PARALLEL to "
                    "unified_courses_members.js members[id] (each truncated to 500 chars). On-demand: "
                    "loaded only when a curator opens member descriptions. */\n"
                    "window.CPL_UC_MEMBER_DESC = " + json.dumps(md_payload, ensure_ascii=False, separators=(",", ":")) + ";\n")
        print(f"  Unified Courses: wrote {out_md} ({len(mdesc)} identities with member descriptions)")
    else:
        print("  Unified Courses: kb/reference/coci_course_list.xlsx absent — skipped member rows")

    # ---- CCR inverse view: aligned exhibits/credentials per course (lazy) ----
    n_aligned = _write_aligned_exhibits_js(odir)
    if n_aligned is not None:
        print(f"  Unified Courses: wrote {os.path.join(odir, 'unified_courses_aligned.js')} "
              f"({n_aligned} courses with aligned exhibits)")
    else:
        print("  Unified Courses: kb/coci_articulations.json absent — skipped aligned exhibits")

    # ---- CSR rollup: CPL opportunities (aligned credentials) per discipline ----
    n_cpl = _write_cpl_by_discipline_json(odir)
    if n_cpl is not None:
        print(f"  Unified Courses: wrote {os.path.join(odir, 'kb', 'discipline_cpl_rollup.json')} "
              f"({n_cpl} disciplines with CPL opportunities)")
    else:
        print("  Unified Courses: articulations/minted catalogs absent — skipped CSR rollup")

    # ---- full xlsx export (Course + Cluster + Singleton, incl. college name lists) ----
    headers = ["Kind", "ID", "Title", "Discipline", "Credit Status", "Units", "TOP Code",
               "Subject(s)", "Members", "Confidence", "Subject spread", "Credit mixed", "TOP mixed",
               "Noncredit mixed", "Reviewed", "Curated by", "Curated on", "Adopted (count)",
               "Adopted colleges", "Adoptable (count)", "Adoptable colleges"]
    xrows = []
    _baked = {r["id"]: r for r in rows}

    def _units_cell(i, seed):
        # The Units the page shows for a displayed row: its range when its
        # members differ (Sam, 2026-09-27), else its scalar. An id with no row
        # of its own (merged away, or not displayed) keeps its seed figure.
        r = _baked.get(i)
        if r is None:
            return seed
        lo, hi = r.get("umin"), r.get("umax")
        if lo is not None and hi is not None and lo != hi:
            return "%g\u2013%g" % (lo, hi)
        return r["units"] if r.get("units") is not None else seed

    def xrow(kind, cid, title, disc, credit, units, top, subj, members, conf, fl, mids):
        ad, pot = rollup(mids)
        xrows.append([kind, cid, title, disc, credit, units, top, "; ".join(subj or []),
                      members, ("" if conf is None else conf),
                      ("" if fl.get("subject_spread") is None else fl["subject_spread"]),
                      *["Y" if fl[k] else "" for k in ("credit_mixed", "top_mixed", "ncc_mixed", "reviewed")],
                      reviewed_by_of(cid) or "", reviewed_at_of(cid),
                      len(ad), "; ".join(ad), len(pot), "; ".join(pot)])

    for mid, v in cat.items():
        xrow("Course", mid, v.get("common_title"), disc_of(mid, v.get("discipline")), v.get("credit_status"),
             _units_cell(mid, v.get("typical_units")), v.get("top_code"), [v.get("subject")] if v.get("subject") else [],
             v.get("corroboration_members"), v.get("confidence"), flags_of(v, mid), [mid])
    for sid, v in sg.items():
        xrow("Stand-Alone", sid, v.get("common_title"), disc_of(sid, v.get("discipline")), v.get("credit_status"),
             _units_cell(sid, v.get("typical_units")), v.get("top_code"), [v.get("subject")] if v.get("subject") else [],
             1, v.get("confidence"), flags_of(v, sid), [sid])
    for uid, v in clusters.items():
        xrow("Cluster", uid, v.get("synthesized_title") or v.get("canonical_title"), disc_of(uid, v.get("discipline")),
             v.get("credit_status"), _units_cell(uid, v.get("typical_units")), v.get("top_code"), v.get("subjects", []),
             v.get("member_count"), None, flags_of(v, uid, use_spread=False), v.get("members", []))

    _write_analytics_xlsx_export("unified_courses", "Unified Courses", headers, xrows,
                                 os.path.join(odir, "exports"))
    print(f"  Unified Courses: wrote exports/unified_courses.xlsx ({len(xrows)} rows)")


def render_exhibit_analysis_html(tables, kpi_params=None, xlsx_export_dir=None,
                                 extra_bottom_html=""):
    """
    Render exhibit analysis tables as scrollable HTML cards inside a
    collapsible "CPL Analytics" section that mirrors the KPI Metrics header.
    Per-table xlsx exports are written to xlsx_export_dir (relative to the
    dashboard) so the in-card Export buttons link to a real file.

    extra_bottom_html: optional block emitted at the BOTTOM of the analytics
    body, after the cards grid — used for the "CPL Workplan Progress — Path
    to 2030" trajectory charts (moved into CPL Analytics from the Workplan
    Activity Metrics section Session 95; repositioned top → bottom per Sam,
    2026-07-02: "near the bottom").
    """
    if not tables:
        return ""

    def fmt(n):
        return f"{n:,}" if isinstance(n, int) else str(n)

    def pct_bar(pct_val):
        w = min(pct_val, 100)
        return (f'<div style="display:inline-block;width:60px;height:8px;background:rgba(28,28,26,0.08);'
                f'border-radius:4px;vertical-align:middle;margin-left:6px;">'
                f'<div style="width:{w}%;height:100%;background:var(--gold-accent);border-radius:4px;"></div></div>')

    # ── Student columns (t7, 2026-12-10): see _build_student_breakdowns ──
    stu = tables.get("students")

    def s_tds(cells):
        return "".join(
            f'<td class="exhibit-cell-num t7-s{" t7-gs" if i in (0, 3) else ""}">{c}</td>'
            for i, c in enumerate(cells))

    N_COUNT = ("Applied and transcribed columns count students from the MAP student record, "
               "each student once per college. Articulation columns count credit "
               "recommendations from the exhibit file.")
    N_PER = "Per student is units divided by the students in that column who have units of that kind."
    N_PRIV = ("Groups with fewer than 10 students show &lt;10, and their units show a dash. "
              "Where only one group in a column is that small, one more group is hidden with "
              "a dash so the small one cannot be worked out from the total.")

    def n_nof(what):
        return (f"Student columns read \u201cNot on file yet\u201d because the MAP student record "
                f"does not carry {what}. A per-student MAP report with {what}, counting applied "
                f"and transcribed units once per student, would fill them. The total row is real.")

    def s_total():
        if not stu:
            return None, None
        a = dict(stu["all"])
        return _student_cells(a), _student_xlsx(a)

    def s_grouped(rows, key_of, groups, n_art, label_of=lambda k: k, with_extras=True):
        """Student aggregates for rows keyed by key_of(row), plus extra rows for
        keys on the student record that no articulation row carries (More than
        one type, Not recorded, ...). Suppression runs over everything shown."""
        norm = lambda k: str(k).strip().lower()
        gkey = {norm(k): k for k in groups}
        shown, matched = {}, set()
        for r in rows:
            gk = gkey.get(norm(key_of(r)))
            shown[id(r)] = dict(groups[gk]) if gk is not None else _student_agg()
            if gk is not None:
                matched.add(gk)
        trailing = (STUDENT_MULTI_TYPE, STUDENT_MULTI_MODE, STUDENT_MULTI_DISC, STUDENT_NOT_RECORDED,
                    STUDENT_NO_EXHIBIT_INFO)
        extras = [(k, dict(v)) for k, v in sorted(
            groups.items(), key=lambda kv: (kv[0] in trailing,
                                            kv[0] in (STUDENT_NOT_RECORDED, STUDENT_NO_EXHIBIT_INFO),
                                            -kv[1]["students"]))
            if k not in matched] if with_extras else []
        _suppress_student_rows(list(shown.values()) + [v for _, v in extras])
        extra_html = "".join(
            f'<tr class="t7-extra-row"><td class="exhibit-cell-name">{label_of(k)}</td>'
            + s_tds(_student_cells(v)) + '<td class="exhibit-cell-num">—</td>' * n_art + '</tr>\n'
            for k, v in extras)
        extra_x = [[label_of(k)] + _student_xlsx(v) + [None] * n_art for k, v in extras]
        return shown, extra_html, extra_x

    def s_real(rows, key_of, groups, n_art, notes, lead=1):
        shown, extra_html, extra_x = s_grouped(rows, key_of, groups, n_art)
        tot, tot_x = s_total()
        return {"lead": lead, "cells": lambda r: _student_cells(shown[id(r)]),
                "xlsx": lambda r: _student_xlsx(shown[id(r)]),
                "total": tot, "total_xlsx": tot_x, "extra_rows_html": extra_html,
                "extra_xlsx": extra_x, "notes": notes}

    ex = tables.get("exhibit_students")
    N_EX = ("Applied and transcribed columns count students from MAP’s student-by-exhibit "
            "record, each student once per college: applied units at Applied to CPL Plan, "
            "transcribed units at every status. That record’s totals differ from the student "
            "record’s, so this card carries its own. Articulation columns count credit "
            "recommendations from the exhibit file.")
    N_EX_TOP = ("Applied and transcribed columns count students from MAP’s student-by-exhibit "
                "record, each student once per college: applied units at Applied to CPL Plan, "
                "transcribed units at every status. Articulation columns count credit "
                "recommendations from the exhibit file.")
    N_BMS = (f"{STUDENT_BMS} carries no exhibit, so it has its own row. "
             f"“{STUDENT_NO_EXHIBIT_INFO}” holds units on exhibits the articulation "
             "file does not list.")

    def s_ex(rows, key_of, gname, n_art, notes, lead=1, with_total=True):
        """Student columns from map_student_credit (see _build_exhibit_student_groups)."""
        shown, extra_html, extra_x = s_grouped(rows, key_of, ex[gname], n_art, with_extras=with_total)
        tot = tot_x = None
        if with_total:
            a = dict(ex["all"])
            tot, tot_x = _student_cells(a), _student_xlsx(a)
        return {"lead": lead, "cells": lambda r: _student_cells(shown[id(r)]),
                "xlsx": lambda r: _student_xlsx(shown[id(r)]),
                "total": tot, "total_xlsx": tot_x, "extra_rows_html": extra_html,
                "extra_xlsx": extra_x, "notes": notes}

    def s_nof(reason, what, extra_notes=(), lead=1):
        tot, tot_x = s_total()
        return {"lead": lead, "nof": reason, "total": tot, "total_xlsx": tot_x,
                "notes": [N_COUNT, n_nof(what), N_PER] + list(extra_notes)}

    # ── Card builder helper ──
    def table_card(card_id, title, subtitle, headers, rows_data, row_renderer,
                   footer=None, totals_row_html=None, xlsx_rows=None, student=None):
        """xlsx_rows: optional flat list-of-lists used to pre-generate an
        Excel export at xlsx_export_dir/<card_id>.xlsx. If provided AND
        xlsx_export_dir is set, a download button is rendered in the header.
        totals_row_html: optional <tr>...</tr> string appended to <tbody>.
        headers: list of either plain strings (no class — default left-align)
        OR (text, kind) tuples where kind is "num"/"pct"/"name". The kind
        attaches an exhibit-th-<kind> class so the header aligns with its
        data cells (see CSC-G phase 2).

        student (t7, 2026-12-10): optional dict that puts Applied and
        Transcribed student columns after the first `lead` columns —
          lead:  how many leading columns (rank, name) come first
          cells: r -> six display strings (already suppressed), or None
          nof:   reason text; when set, every body row gets one
                 "Not on file yet" cell spanning the six columns
          total: six display strings for the total row (or None)
          extra_rows_html / extra_xlsx: rows placed before the total row
          notes: list of small footnote sentences (never a college name)
        The grouped header row reads Applied / Transcribed / Articulations."""
        s_cols = ["Students", "Units", "Per student"]
        if student:
            lead = student["lead"]

            def _s_tds(cells, total=False):
                if cells is None:
                    return (f'<td class="t7-nof" colspan="6">{STUDENT_NOT_ON_FILE}: '
                            f'{student["nof"]}</td>')
                return s_tds(cells)

            def _inject(tr_html, cells):
                # Put the six student cells after the first `lead` cells of a row.
                pos = 0
                for _ in range(lead):
                    pos = tr_html.index("</td>", pos) + len("</td>")
                return tr_html[:pos] + _s_tds(cells) + tr_html[pos:]

            _base_renderer = row_renderer

            def row_renderer(r):
                return _inject(_base_renderer(r), None if student.get("nof") else student["cells"](r))

            if totals_row_html and student.get("total") is not None:
                totals_row_html = _inject(totals_row_html, student["total"])
            if student.get("extra_rows_html"):
                totals_row_html = student["extra_rows_html"] + (totals_row_html or "")
            if xlsx_rows is not None:
                s_x = [f"{g} {c.lower()}" for g in ("Applied", "Transcribed") for c in s_cols]
                n_rows = len(rows_data)
                new_x = []
                for i, xr in enumerate(xlsx_rows):
                    if student.get("nof"):
                        vals = [STUDENT_NOT_ON_FILE] + [None] * 5
                        if i >= n_rows and student.get("total_xlsx"):
                            vals = student["total_xlsx"]
                    elif i < n_rows:
                        vals = student["xlsx"](rows_data[i])
                    else:
                        vals = student.get("total_xlsx") or [None] * 6
                    new_x.append(list(xr[:lead]) + vals + list(xr[lead:]))
                xlsx_rows = new_x[:n_rows] + list(student.get("extra_xlsx") or []) + new_x[n_rows:]
            s_x = [f"{g} {c.lower()}" for g in ("Applied", "Transcribed") for c in s_cols]
            headers = list(headers[:lead]) + [(h, "num") for h in s_x] + list(headers[lead:])
        def _th(h):
            if isinstance(h, tuple):
                text, kind = h
                return f'<th scope="col" class="exhibit-th-{kind}">{text}</th>'
            return f'<th scope="col">{h}</th>'
        header_cells = "".join(_th(h) for h in headers)
        thead_html = f'<tr>{header_cells}</tr>'
        if student:
            # The xlsx header names carry the group ("Applied students"); the page
            # shows the group once, in the row above.
            vis = list(headers)
            for i in range(6):
                vis[lead + i] = (s_cols[i % 3], "num")
            n_art = len(vis) - lead - 6
            thead_html = (
                '<tr class="t7-groups">'
                + (f'<th class="t7-grp t7-grp-blank" colspan="{lead}"><span class="t7-sr">Row</span></th>')
                + '<th class="t7-grp" colspan="3" scope="colgroup">Applied</th>'
                + '<th class="t7-grp" colspan="3" scope="colgroup">Transcribed</th>'
                + f'<th class="t7-grp" colspan="{n_art}" scope="colgroup">Articulations</th></tr>'
                + '<tr class="t7-cols">' + "".join(_th(h) for h in vis) + '</tr>'
            )
        body_rows = "".join(row_renderer(r) for r in rows_data)
        if totals_row_html:
            body_rows += totals_row_html
        footer_html = (
            f'  <div class="exhibit-card-footer">{footer}</div>\n'
            if footer else ""
        )
        notes_html = ""
        if student and student.get("notes"):
            notes_html = ('  <div class="t7-notes">'
                          + "".join(f"<p>{n}</p>" for n in student["notes"]) + '</div>\n')
        algo_html = render_algo_details(card_id, params=kpi_params,
                                        summary="Calculation and source" if student else "How this is calculated")
        algo_block = f'  <div style="padding:0 1rem 0.8rem;">{algo_html}</div>\n' if algo_html else ""

        export_btn = ""
        if xlsx_rows is not None and xlsx_export_dir:
            # xlsx expects plain-string headers; strip the optional (text, kind)
            # alignment hints used by the HTML renderer above.
            xlsx_headers = [h[0] if isinstance(h, tuple) else h for h in headers]
            xlsx_path = _write_analytics_xlsx_export(
                card_id, title, xlsx_headers,
                xlsx_rows,
                os.path.join(os.path.dirname(os.path.abspath(__file__)), xlsx_export_dir),
            )
            if xlsx_path:
                rel = f"{xlsx_export_dir.rstrip('/')}/{card_id}.xlsx"
                export_btn = (
                    f'    <a class="analytics-export-btn" href="{rel}" download '
                    f'title="Download as Excel (.xlsx)">Download Excel</a>\n'
                )

        return (
            f'<div class="exhibit-card{" exhibit-card-t7" if student else ""}" id="{card_id}">\n'
            f'  <div class="exhibit-card-header">\n'
            f'    <div class="exhibit-card-title-row">\n'
            f'      <div>\n'
            f'        <div class="exhibit-card-title" id="{card_id}-title">{title}</div>\n'
            f'        <div class="exhibit-card-subtitle">{subtitle}</div>\n'
            f'      </div>\n'
            + export_btn +
            f'    </div>\n'
            f'  </div>\n'
            f'  <div class="exhibit-card-body" tabindex="0" role="region" aria-labelledby="{card_id}-title">\n'
            f'    <table class="exhibit-table">\n'
            f'      <thead>{thead_html}</thead>\n'
            f'      <tbody>{body_rows}</tbody>\n'
            f'    </table>\n'
            f'  </div>\n'
            + footer_html
            + notes_html
            + algo_block
            + f'</div>\n'
        )

    def total_row(cells):
        """Render a <tr.exhibit-total-row> from a list of (text, css_class) tuples."""
        tds = "".join(f'<td class="{c}">{t}</td>' for t, c in cells)
        return f'<tr class="exhibit-total-row">{tds}</tr>\n'

    def _s_college():
        rows = tables["by_college"]
        shown = {id(r): dict(stu["by_college"].get(r["college"]) or _student_agg()) for r in rows}
        _suppress_student_rows(list(shown.values()))
        tot, tot_x = s_total()
        notes = [N_COUNT,
                 "The student total also counts students at colleges in the student record that "
                 "have no articulations on file, so the rows can add to less than the total.",
                 N_PER, N_PRIV]
        gap_note = _college_gap_note(sum(r["credit_recs"] for r in rows), total_recs,
                                     tables.get("no_college_recs"))
        if gap_note:
            notes.insert(2, gap_note)
        return {"lead": 2, "cells": lambda r: _student_cells(shown[id(r)]),
                "xlsx": lambda r: _student_xlsx(shown[id(r)]),
                "total": tot, "total_xlsx": tot_x, "notes": notes}

    # ── 1. By College ──
    total_recs = tables['total_credit_recs']
    by_college_totals = {
        "credit_recs": sum(r["credit_recs"] for r in tables["by_college"]),
        "exhibits": sum(r["exhibits"] for r in tables["by_college"]),
        "ccc_collaborative": sum(r["ccc_collaborative"] for r in tables["by_college"]),
        "industry_certs": sum(r["industry_certs"] for r in tables["by_college"]),
    }
    college_card = table_card(
        "exhibit-by-college",
        "Credit Recommendations by College",
        f"{len(tables['by_college'])} articulating colleges | {fmt(total_recs)} total credit recs",
        ["#", ("College", "name"), ("Credit Recs", "num"), ("Exhibits", "num"),
         ("Disciplines", "num"), ("CCC Collab", "num"), ("Industry Certs", "num"), ("Share", "pct")],
        tables["by_college"],
        lambda r: (f'<tr><td>{tables["by_college"].index(r)+1}</td>'
                   f'<td class="exhibit-cell-name">{r["college"]}</td>'
                   f'<td class="exhibit-cell-num">{fmt(r["credit_recs"])}</td>'
                   f'<td class="exhibit-cell-num">{fmt(r["exhibits"])}</td>'
                   f'<td class="exhibit-cell-num">{r["disciplines"]}</td>'
                   f'<td class="exhibit-cell-num">{fmt(r["ccc_collaborative"])}</td>'
                   f'<td class="exhibit-cell-num">{fmt(r["industry_certs"])}</td>'
                   f'<td class="exhibit-cell-pct">{r["pct"]}%</td></tr>\n'),
        footer=f'Share is each college\'s part of the {fmt(total_recs)} credit recommendations statewide.',
        totals_row_html=total_row([
            ("Total", ""),
            (f'{len(tables["by_college"])} colleges', "exhibit-cell-name"),
            (fmt(by_college_totals["credit_recs"]), "exhibit-cell-num"),
            (fmt(by_college_totals["exhibits"]), "exhibit-cell-num"),
            ("—", "exhibit-cell-num"),
            (fmt(by_college_totals["ccc_collaborative"]), "exhibit-cell-num"),
            (fmt(by_college_totals["industry_certs"]), "exhibit-cell-num"),
            ("100%", "exhibit-cell-pct"),
        ]),
        xlsx_rows=[
            [i + 1, r["college"], r["credit_recs"], r["exhibits"], r["disciplines"],
             r["ccc_collaborative"], r["industry_certs"], r["pct"]]
            for i, r in enumerate(tables["by_college"])
        ] + [["Total", f'{len(tables["by_college"])} colleges',
              by_college_totals["credit_recs"], by_college_totals["exhibits"], None,
              by_college_totals["ccc_collaborative"], by_college_totals["industry_certs"], 100]],
        student=(_s_college() if stu else None),
    )

    # ── 2. By Discipline ──
    by_disc_totals = {
        "credit_recs": sum(r["credit_recs"] for r in tables["by_discipline"]),
        "exhibits": sum(r["exhibits"] for r in tables["by_discipline"]),
        "courses": sum(r["courses"] for r in tables["by_discipline"]),
        "ccc_collaborative": sum(r["ccc_collaborative"] for r in tables["by_discipline"]),
    }
    # The two rows that are not disciplines, said in counts from the tables
    # (build_exhibit_analysis_tables, "discipline_other_rows"): never a typed figure.
    _other = tables.get("discipline_other_rows") or {}
    _disc_recs = {r["discipline"]: r["credit_recs"] for r in tables["by_discipline"]}
    disc_notes = []
    if _disc_recs.get(DISC_GE_AREA):
        _ge = _disc_recs[DISC_GE_AREA]
        disc_notes.append(
            f"{DISC_GE_AREA} holds credit recommendations that count toward a general education "
            "area, such as a Cal-GETC area or a college’s own, or toward elective units. They "
            "name no course, so they carry no discipline."
            + (f" {_other['ge_area_exam_recs']:,} of the {_ge:,} are standardized exams such as "
               "AP, IB and CLEP." if _other.get("ge_area_exam_recs") else ""))
    if _disc_recs.get(DISC_NOT_MAPPED):
        _parts = []
        if _other.get("not_mapped_no_top"):
            _parts.append(f"{_other['not_mapped_no_top']:,} on a course with no TOP code in MAP")
        if _other.get("not_mapped_unlisted_top"):
            _parts.append(f"{_other['not_mapped_unlisted_top']:,} with a TOP code the lookup "
                          "does not list yet")
        disc_notes.append(
            f"{DISC_NOT_MAPPED} holds {_disc_recs[DISC_NOT_MAPPED]:,} credit recommendations"
            + (": " + " and ".join(_parts) + "." if _parts else
               " on a course with no TOP code in MAP, or with a TOP code the lookup does not list yet."))
    n_disc_areas = _n_disciplines(_disc_recs)
    disc_card = table_card(
        "exhibit-by-discipline",
        "Credit Recommendations by CCC Discipline",
        f"{n_disc_areas} discipline area{'' if n_disc_areas == 1 else 's'}",
        [("Discipline", "name"), ("Credit Recs", "num"), ("Exhibits", "num"),
         ("Courses", "num"), ("Colleges", "num"), ("CCC Collab", "num"), ("Share", "pct")],
        tables["by_discipline"],
        lambda r: (f'<tr><td class="exhibit-cell-name">{r["discipline"]}</td>'
                   f'<td class="exhibit-cell-num">{fmt(r["credit_recs"])}</td>'
                   f'<td class="exhibit-cell-num">{fmt(r["exhibits"])}</td>'
                   f'<td class="exhibit-cell-num">{fmt(r["courses"])}</td>'
                   f'<td class="exhibit-cell-num">{r["colleges"]}</td>'
                   f'<td class="exhibit-cell-num">{fmt(r["ccc_collaborative"])}</td>'
                   f'<td class="exhibit-cell-pct">{r["pct"]}%</td></tr>\n'),
        student=(s_ex(tables["by_discipline"], lambda r: r["discipline"], "by_discipline", 6,
                      [N_EX,
                       "Students sit in the row for the discipline of the exhibits behind their "
                       "units. A student with units in more than one discipline sits in "
                       f"“{STUDENT_MULTI_DISC}”, so the rows add to the total.", N_BMS]
                      + disc_notes + [N_PER, N_PRIV]) if ex else
                 s_nof("discipline is not on the student record",
                       "the discipline of the course each unit was applied to",
                       disc_notes) if stu else None),
        totals_row_html=total_row([
            ("Total", "exhibit-cell-name"),
            (fmt(by_disc_totals["credit_recs"]), "exhibit-cell-num"),
            (fmt(by_disc_totals["exhibits"]), "exhibit-cell-num"),
            (fmt(by_disc_totals["courses"]), "exhibit-cell-num"),
            ("—", "exhibit-cell-num"),
            (fmt(by_disc_totals["ccc_collaborative"]), "exhibit-cell-num"),
            ("100%", "exhibit-cell-pct"),
        ]),
        xlsx_rows=[
            [r["discipline"], r["credit_recs"], r["exhibits"], r["courses"],
             r["colleges"], r["ccc_collaborative"], r["pct"]]
            for r in tables["by_discipline"]
        ] + [["Total", by_disc_totals["credit_recs"], by_disc_totals["exhibits"],
              by_disc_totals["courses"], None, by_disc_totals["ccc_collaborative"], 100]],
    )

    # ── 3. By CPL Type ──
    by_cpl_totals = {
        "credit_recs": sum(r["credit_recs"] for r in tables["by_cpl_type"]),
        "exhibits": sum(r["exhibits"] for r in tables["by_cpl_type"]),
    }
    cpl_card = table_card(
        "exhibit-by-cpl-type",
        "Credit Recommendations by CPL Type",
        f"{len(tables['by_cpl_type'])} CPL types",
        [("CPL Type", "name"), ("Credit Recs", "num"), ("Exhibits", "num"),
         ("Colleges", "num"), ("Share", "pct")],
        tables["by_cpl_type"],
        lambda r: (f'<tr><td class="exhibit-cell-name">{r["cpl_type"]}</td>'
                   f'<td class="exhibit-cell-num">{fmt(r["credit_recs"])}</td>'
                   f'<td class="exhibit-cell-num">{fmt(r["exhibits"])}</td>'
                   f'<td class="exhibit-cell-num">{r["colleges"]}</td>'
                   f'<td class="exhibit-cell-pct">{r["pct"]}%</td></tr>\n'),
        student=(s_real(tables["by_cpl_type"], lambda r: r["cpl_type"],
                        stu["by_type"], 4,
                        [N_COUNT,
                         "Students sit in the row for the CPL type on their own record. A student "
                         "with units of more than one type sits in \u201cMore than one type\u201d, so "
                         "the rows add to the total. Credit recommendations are grouped by the "
                         "exhibit\u2019s type instead.", N_PER, N_PRIV]) if stu else None),
        totals_row_html=total_row([
            ("Total", "exhibit-cell-name"),
            (fmt(by_cpl_totals["credit_recs"]), "exhibit-cell-num"),
            (fmt(by_cpl_totals["exhibits"]), "exhibit-cell-num"),
            ("—", "exhibit-cell-num"),
            ("100%", "exhibit-cell-pct"),
        ]),
        xlsx_rows=[
            [r["cpl_type"], r["credit_recs"], r["exhibits"], r["colleges"], r["pct"]]
            for r in tables["by_cpl_type"]
        ] + [["Total", by_cpl_totals["credit_recs"], by_cpl_totals["exhibits"], None, 100]],
    )

    # ── 4. By Mode of Learning ──
    by_mol_totals = {
        "credit_recs": sum(r["credit_recs"] for r in tables["by_mode_of_learning"]),
        "exhibits": sum(r["exhibits"] for r in tables["by_mode_of_learning"]),
    }
    mol_card = table_card(
        "exhibit-by-mol",
        "Credit Recommendations by Mode of Learning",
        f"{len(tables['by_mode_of_learning'])} modes",
        [("Mode of Learning", "name"), ("Credit Recs", "num"), ("Exhibits", "num"),
         ("Colleges", "num"), ("Share", "pct")],
        tables["by_mode_of_learning"],
        lambda r: (f'<tr><td class="exhibit-cell-name">{r["mode"]}</td>'
                   f'<td class="exhibit-cell-num">{fmt(r["credit_recs"])}</td>'
                   f'<td class="exhibit-cell-num">{fmt(r["exhibits"])}</td>'
                   f'<td class="exhibit-cell-num">{r["colleges"]}</td>'
                   f'<td class="exhibit-cell-pct">{r["pct"]}%</td></tr>\n'),
        student=(s_real(tables["by_mode_of_learning"], lambda r: _mode_code(r["mode"]),
                        stu["by_mode"], 4,
                        [N_COUNT,
                         "Students sit in the row for the mode on their own record. A student with "
                         "units from more than one mode sits in \u201cMore than one mode\u201d, so the "
                         "rows add to the total. A mode no student record carries yet shows 0.",
                         N_PER, N_PRIV]) if stu else None),
        totals_row_html=total_row([
            ("Total", "exhibit-cell-name"),
            (fmt(by_mol_totals["credit_recs"]), "exhibit-cell-num"),
            (fmt(by_mol_totals["exhibits"]), "exhibit-cell-num"),
            ("—", "exhibit-cell-num"),
            ("100%", "exhibit-cell-pct"),
        ]),
        xlsx_rows=[
            [r["mode"], r["credit_recs"], r["exhibits"], r["colleges"], r["pct"]]
            for r in tables["by_mode_of_learning"]
        ] + [["Total", by_mol_totals["credit_recs"], by_mol_totals["exhibits"], None, 100]],
    )

    # ── 5. Collaborative Analysis ──
    by_collab_totals = {
        "credit_recs": sum(r["credit_recs"] for r in tables["collaborative_analysis"]),
        "exhibits": sum(r["exhibits"] for r in tables["collaborative_analysis"]),
    }
    collab_card = table_card(
        "exhibit-collaborative",
        "CCC Collaborative vs. Local Exhibits",
        "Statewide faculty workgroup articulations vs. individual college articulations",
        [("Category", "name"), ("Credit Recs", "num"), ("Exhibits", "num"),
         ("Colleges", "num"), ("Disciplines", "num"), ("Share", "pct")],
        tables["collaborative_analysis"],
        lambda r: (f'<tr><td class="exhibit-cell-name">{r["category"]}</td>'
                   f'<td class="exhibit-cell-num">{fmt(r["credit_recs"])}</td>'
                   f'<td class="exhibit-cell-num">{fmt(r["exhibits"])}</td>'
                   f'<td class="exhibit-cell-num">{r["colleges"]}</td>'
                   f'<td class="exhibit-cell-num">{r["disciplines"]}</td>'
                   f'<td class="exhibit-cell-pct">{r["pct"]}%</td></tr>\n'),
        student=(s_ex(tables["collaborative_analysis"], lambda r: r["category"], "by_collab", 5,
                      [N_EX,
                       "Students sit in the row for the collaborative type of the exhibits behind "
                       "their units. A student with units under more than one type sits in "
                       f"“{STUDENT_MULTI_COLLAB}”, so the rows add to the total.", N_BMS,
                       "Share is each group’s part of all credit recommendations.",
                       N_PER, N_PRIV]) if ex else
                 s_nof("collaborative type is not on the student record",
                       "the collaborative type of the exhibit behind each unit",
                       ["Each exhibit has one collaborative type. Share is each group\u2019s part "
                        "of all credit recommendations."]) if stu else None),
        totals_row_html=total_row([
            ("Total", "exhibit-cell-name"),
            (fmt(by_collab_totals["credit_recs"]), "exhibit-cell-num"),
            (fmt(by_collab_totals["exhibits"]), "exhibit-cell-num"),
            ("—", "exhibit-cell-num"),
            ("—", "exhibit-cell-num"),
            ("100%", "exhibit-cell-pct"),
        ]),
        xlsx_rows=[
            [r["category"], r["credit_recs"], r["exhibits"], r["colleges"], r["disciplines"], r["pct"]]
            for r in tables["collaborative_analysis"]
        ] + [["Total", by_collab_totals["credit_recs"], by_collab_totals["exhibits"], None, None, 100]],
    )

    # ── 6. Top Exhibits (ranking — no Total row; Excel export included) ──
    top_card = table_card(
        "exhibit-top-50",
        "Top 50 Most-Articulated Exhibits",
        "Ranked by total credit recommendations across all colleges",
        ["#", ("Exhibit Title", "name"), ("Credit Recs", "num"), ("Courses", "num"),
         ("Colleges", "num"), "CPL Type", "Discipline"],
        tables["top_exhibits"],
        lambda r: (f'<tr><td>{tables["top_exhibits"].index(r)+1}</td>'
                   f'<td class="exhibit-cell-name">{r["title"]}</td>'
                   f'<td class="exhibit-cell-num">{fmt(r["credit_recs"])}</td>'
                   f'<td class="exhibit-cell-num">{r["courses"]}</td>'
                   f'<td class="exhibit-cell-num">{r["colleges"]}</td>'
                   f'<td>{r["cpl_type"]}</td>'
                   f'<td>{r["discipline"]}</td></tr>\n'),
        student=(s_ex(tables["top_exhibits"], lambda r: r["title"], "by_title", 5,
                      [N_EX_TOP,
                       "A student counts under every exhibit they hold units on, so there is no "
                       "total row.", N_PER, N_PRIV], lead=2, with_total=False) if ex else
                 s_nof("exhibit is not on the student record",
                       "the exhibit ID behind each unit",
                       ["There is no total row, because students can appear under more than one "
                        "of these exhibits and a count across the top 50 is not on file yet."],
                       lead=2) if stu else None),
        xlsx_rows=[
            [i + 1, r["title"], r["credit_recs"], r["courses"], r["colleges"],
             r["cpl_type"], r["discipline"]]
            for i, r in enumerate(tables["top_exhibits"])
        ],
    )

    # ── 7. Articulations by Unified Course (course-identity grouping) ──
    abc_card = ""
    abc_all = tables.get("articulations_by_course", [])
    if abc_all:
        abc_top = abc_all[:50]
        n_ident = len(abc_all)
        n_multi = sum(1 for r in abc_all if r["colleges_earned"] > 1)

        def _abc_lev(r):
            return f'<span class="exhibit-cell-num">{fmt(r["leverage"])}</span>'

        def _abc_course(r):
            t = r["title"] or ""
            sub = f'<div style="font-size:0.72rem;opacity:0.7;">{r["course_id"]} &middot; {id_sys_label(r["id_system"])}</div>' if t else f'{r["course_id"]} &middot; {id_sys_label(r["id_system"])}'
            return (f'{t}{sub}' if t else sub)

        def _abc_cred(r):
            c = r["credential"] or "—"
            if r["credential_count"] > 1:
                c += f' <span style="opacity:0.6;">(+{r["credential_count"]-1})</span>'
            return c

        abc_card = table_card(
            "articulations-by-course",
            "Articulations by Unified Course",
            f"{fmt(n_ident)} unified course identities &middot; {fmt(n_multi)} earned at &gt;1 college &middot; top 50 by adoption leverage",
            ["#", ("Unified Course", "name"), "Discipline", ("Colleges Earned", "num"),
             "Credit Recommendation", "Credential", ("Adoption Leverage", "num")],
            abc_top,
            lambda r: (f'<tr><td>{abc_top.index(r)+1}</td>'
                       f'<td class="exhibit-cell-name">{_abc_course(r)}</td>'
                       f'<td>{r["discipline"]}</td>'
                       f'<td class="exhibit-cell-num">{fmt(r["colleges_earned"])}</td>'
                       f'<td>{r["credit_rec"] or "—"}</td>'
                       f'<td>{_abc_cred(r)}</td>'
                       f'<td class="exhibit-cell-num">{_abc_lev(r)}</td></tr>\n'),
            student=(s_nof("course identity is not on the student record",
                           "the unified course identity each unit was applied to",
                           ["There is no total row, because a count of students across the top "
                            "50 is not on file yet."], lead=2) if stu else None),
            footer=(f'Earned articulations grouped by unified course identity. '
                    f'Adoption leverage = peer colleges teaching the same course that have not yet earned it. '
                    f'Full set ({fmt(n_ident)} identities) in the Excel export.'),
            xlsx_rows=[
                [i + 1,
                 f'{r["title"]} ({r["course_id"]} · {id_sys_label(r["id_system"])})' if r["title"] else f'{r["course_id"]} · {id_sys_label(r["id_system"])}',
                 r["discipline"], r["colleges_earned"], r["credit_rec"],
                 r["credential"] + (f' (+{r["credential_count"]-1})' if r["credential_count"] > 1 else ""),
                 r["leverage"]]
                for i, r in enumerate(abc_all)
            ],
        )

    # ── 8. Statewide Exhibit Adoption — MOVED 2026-05-30 to its own top-level tab
    # (#tab-exhibit-adoption, "Exhibit Adoption & Credit Recommendations"). The
    # mount point #statewide-interactive-container now lives statically in that
    # pane and is populated by statewide_interactive.js (it finds the node by id),
    # so it is no longer injected into the CPL Analytics body. The statewide_data.js
    # export below is unchanged.

    # ── Assemble section as a collapsible wrapper that mirrors the KPI Metrics chrome ──
    gen_at = tables.get("generated_at", "")
    section = (
        '<!-- ═══ CPL Analytics Section ═══ -->\n'
        '<div class="kpi-section-wrapper" id="cplAnalyticsWrapper">\n'
        '    <div class="kpi-section-header" onclick="(function(){var w=document.getElementById(\'cplAnalyticsWrapper\');w.classList.toggle(\'collapsed\');})()">\n'
        '        <span class="kpi-section-title">CPL Analytics</span>\n'
        f'        <span class="kpi-section-updated">Source: MAP Custom Reporting · Generated {gen_at}</span>\n'
        '        <span class="kpi-toggle-arrow">&#9650;</span>\n'
        '    </div>\n'
        '    <div class="cpl-analytics-body" id="exhibitAnalysisSection">\n'
        '        <div class="exhibit-cards-grid">\n'
        f'            {collab_card}\n'
        f'            {cpl_card}\n'
        f'            {mol_card}\n'
        f'            {disc_card}\n'
        f'            {college_card}\n'
        f'            {top_card}\n'
        f'            {abc_card}\n'
        '        </div>\n'
        + (extra_bottom_html or '')
        + '    </div>\n'
        '</div>\n'
        # t7 (2026-12-10): sortable, resizable student-first tables and the one
        # combined Path to 2030 chart. Both inject their own CSS (tokens only).
        '<script src="cpl_analytics_tables.js"></script>\n'
        '<script src="path_chart.js"></script>\n'
    )

    return section


# ── CSS for exhibit analysis cards ──
EXHIBIT_ANALYSIS_CSS = """
/* ═══ MAP Articulation Analysis Cards ═══ */
/* ─── Budget inline editor (budget_editor.js) ─── */
/* Tokens only (S364, finishing S363's Budget pass): the widget and the hover take the
   themed --surface-subtle; the save states take the dark-only tints with their light
   fallbacks (the pastels sat under light text in dark, unreadable), and a failed save
   is a red outline on a muted ground, the status line naming the error beside it. */
.budget-auth-widget { display:flex; flex-wrap:wrap; gap:0.6rem; align-items:center;
    background:var(--surface-subtle); border:1px solid var(--border-strong); border-radius:8px;
    padding:0.7rem 1rem; margin:0 0 1.25rem 0; font-size:0.85rem; }
.budget-auth-widget input[type=email] { padding:0.4rem 0.6rem; border:1px solid var(--border-strong);
    border-radius:5px; font-size:0.85rem; min-width:200px; }
/* Controls are underlined words (First Light, Sam 2026-10-09; S363 UI pass). */
.budget-btn { border:0; background:none; color:var(--cobalt); font-weight:600; padding:2px 0;
    min-height:24px; font-size:0.85rem; cursor:pointer; text-decoration:underline;
    text-decoration-thickness:1px; text-underline-offset:3px; }
.budget-btn:hover { text-decoration-thickness:2px; }
.budget-btn-out { color:var(--text-muted); margin-left:auto; }
.budget-cell.budget-on { cursor:pointer; transition:background 0.15s; border-radius:3px; }
.budget-cell.budget-on:hover { background:var(--surface-subtle); outline:1px dashed var(--cobalt); }
.budget-cell-input { width:100%; box-sizing:border-box; text-align:right; padding:2px 4px;
    border:1px solid var(--cobalt); border-radius:3px; font-size:0.85rem; font-family:inherit; }
.budget-cell.budget-saving { background:var(--cpl-warn-bg, #FFF6D9); }
.budget-cell.budget-saved { background:var(--cpl-green-soft, #DBF0DD); }
.budget-cell.budget-error { background:var(--surface-muted); outline:2px solid var(--red-alert); outline-offset:-2px; }
/* ─── Doublewide KPI card (Statewide Exhibits per-category rollup) ─── */
.kpi-card-wide { grid-column: span 2; }
.kpi-card-wide .kpi-footnote {
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: 1.4rem;
}
.kpi-card-wide .kpi-footnote .kpi-fn-item:first-child { grid-column: 1 / -1; }
.kpi-card-wide .kpi-fn-item { font-size: 0.68rem; }
@media (max-width: 640px) {
    .kpi-card-wide { grid-column: auto; }
    .kpi-card-wide .kpi-footnote { display: block; }
}
/* ─── Change since Aug 8 on the headline cards and the Trends panel (2026-12-07) ───
   Deep green and deep red clear 4.5:1 on white; the dark theme gets lighter inks. */
.kpi-trend, .kpi-trends-panel { --chg-up:#095A26; --chg-down:#9C1219; --chg-zero:var(--text-muted); }
.kpi-trend { font-size:0.75rem; margin-top:4px; color:var(--text-body); }
.kpi-trend .kpi-inc { margin-top:3px; display:flex; flex-direction:column; align-items:center; line-height:1.35; }
.kpi-inc-l { white-space:nowrap; }
.kpi-inc .kpi-chg, .kpi-bd-chg .kpi-chg { white-space:nowrap; }
/* A row never stretches to an opened card (align-items:start); kpi_cards.js gives every closed card the
   same height, and only an opened card grows (Sam, 2026-12-07 1:25; COBIx nit). */
.kpi-section { align-items:start; }
.kpi-card.kc-collapsed { min-height:var(--kc-closed-h, auto); box-sizing:border-box; }
/* The white-to-blue wash runs down the whole page, behind every section to the bottom (Sam, 2026-12-07 1:25).
   It is painted on a body ::before that spans the body's full height, because a background on the root
   element is sized to the viewport only. Dark mode gets the same wash in dark inks. */
html { background: #FFFFFF; }
body { background-color: transparent; position: relative; }
body::before {
    content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none;
    background: radial-gradient(circle at 60% 55%, rgba(205,226,245,.45), rgba(205,226,245,0) 32%), linear-gradient(90deg, #FFFFFF 0%, #FFFFFF 55%, #F5FAFF 76%, #EAF4FB 100%);
}
:root[data-theme="dark"] html, :root[data-theme="dark"] { background: #14181F; }
:root[data-theme="dark"] body::before {
    background: radial-gradient(circle at 60% 55%, rgba(40,78,120,.35), rgba(40,78,120,0) 32%), linear-gradient(90deg, #14181F 0%, #14181F 55%, #16202C 76%, #18283A 100%);
}
@media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) { background: #14181F; }
    :root:not([data-theme="light"]) body::before {
        background: radial-gradient(circle at 60% 55%, rgba(40,78,120,.35), rgba(40,78,120,0) 32%), linear-gradient(90deg, #14181F 0%, #14181F 55%, #16202C 76%, #18283A 100%);
    }
}
@media print {
    body::before { display: none; }
    body { background-color: #FFFFFF; }
}
.kpi-chg.up { color:var(--chg-up); font-weight:600; }
.kpi-chg.down { color:var(--chg-down); font-weight:600; }
.kpi-chg.zero { color:var(--chg-zero); }
/* Slim card extras: a change line under a population row, the folded 20-year impact, the star icon, one small footnote font */
.kpi-bd-chg { text-align:right; font-size:0.75rem; color:var(--text-muted); margin:-0.05rem 0 0.2rem; }
.kpi-bd-chg .kpi-chg { font-weight:600; }
.kpi-bd-chg .kpi-chg.zero { font-weight:400; }
.kpi-card .kpi-extra { text-align:center; font-size:0.78rem; color:var(--text-body); margin:-0.2rem 0 0.35rem; }
.kpi-card .kpi-extra-v { font-family:'Playfair Display', Georgia, serif; font-weight:700; font-size:1.05rem; color:var(--text-strong); }
.kpi-card .kpi-head2 { margin-top:0.55rem; padding-top:0.5rem; border-top:1px solid var(--border); text-align:center; }
.kpi-card .kpi-head2 .kpi-extra { margin:0; }
.kpi-card .kpi-head2-note { font-size:0.75rem; color:var(--text-muted); }
/* "APPRENTICESHIP" is one long word: at the shared letter-spacing it runs past the card's text box. */
.kpi-card[data-card-key="apprenticeshipSprint"] .kpi-label { letter-spacing:0; font-size:0.72rem; }
.kpi-extra-body { margin-top:0.6rem; }
.kpi-extra-title { font-weight:600; font-size:0.78rem; color:var(--text-body); }
.kpi-star-wrap { display:inline-block; margin-left:0.2em; vertical-align:0.3em; color:var(--mustard-text, #7A5B00); line-height:1; }
.kpi-star-wrap .kpi-star { display:block; }
.kpi-card .kpi-footnote .kpi-fn-item, .kpi-card-wide .kpi-fn-item { font-size:0.75rem; line-height:1.4; }
.kpi-calc { margin-top:0.6rem; border-top:1px solid var(--border); padding-top:0.4rem; text-align:left; }
.kpi-calc-title { font-size:0.78rem; font-weight:600; color:var(--text-body); }
.kpi-calc ul { margin:0.2rem 0 0; padding-left:1.1rem; }
.kpi-calc li { font-size:0.75rem; line-height:1.4; color:var(--text-muted); margin:0.15rem 0; }
@media (max-width: 520px) {
    .kpi-trends-panel .kpi-trends-body { padding-left:0.4rem !important; padding-right:0.4rem !important; }
    .kpi-trends-panel th, .kpi-trends-panel td { padding-left:0.3rem !important; padding-right:0.3rem !important; font-size:0.8rem !important; }
    .kpi-trends-panel th[scope="row"] { white-space:normal !important; }
    .kpi-trends-panel .kpi-trends-head, .kpi-trends-panel .kpi-trends-fn { padding-left:1rem !important; padding-right:1rem !important; }
}
@media (max-width: 520px) {
    .ca-no-default-credit { display:table !important; margin:0.25rem 0 0 0 !important; }
}
/* Navy sparklines need a light ink on the dark theme. */
@media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) .kpi-trends-panel svg path[fill="none"] { stroke:#9CC3F0; }
    :root:not([data-theme="light"]) .kpi-trends-panel svg circle { fill:#9CC3F0; }
}
:root[data-theme="dark"] .kpi-trends-panel svg path[fill="none"] { stroke:#9CC3F0; }
:root[data-theme="dark"] .kpi-trends-panel svg circle { fill:#9CC3F0; }
@media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) .kpi-trend, :root:not([data-theme="light"]) .kpi-trends-panel { --chg-up:#7FD79A; --chg-down:#FF9AA0; }
}
:root[data-theme="dark"] .kpi-trend, :root[data-theme="dark"] .kpi-trends-panel { --chg-up:#7FD79A; --chg-down:#FF9AA0; }
.cpl-analytics-body,
.activity-kpi-body {
    background-color: var(--surface-opaque);
    padding: 1.5rem 2rem 2rem;
    margin: 0;
}
.kpi-section-wrapper.collapsed .cpl-analytics-body,
.kpi-section-wrapper.collapsed .activity-kpi-body,
.kpi-section-wrapper.collapsed .workplan-projects-body { display: none; }
.activity-kpi-body .activity-kpi-section { margin-bottom: 0; }
.exhibit-cards-grid {
    display: grid;
    /* ⚠️ minmax(500px, ...) is a HARD 500px floor — on a 390px phone it forced a
       500px track and 142px of sideways scroll. min(500px, 100%) keeps the
       desktop two-up and lets the track shrink on a narrow screen. */
    grid-template-columns: repeat(auto-fit, minmax(min(500px, 100%), 1fr));
    gap: 1.5rem;
    max-width: 1400px;
    margin: 0 auto;
}
.exhibit-card {
    background: var(--surface-opaque);
    border: 1px solid var(--border);
    /* Blue for gold (Sam, 2026-12-15): the cards' accent, title, column heads,
       total row and Excel link take the blue of the student-first tables. */
    border-top: 4px solid var(--seal-blue-text);
    border-radius: 8px;
    overflow: hidden;
    box-shadow: 0 8px 30px rgba(20,20,30,0.08);
}
.exhibit-card-header {
    padding: 0.8rem 1rem 0.5rem;
    border-bottom: 1px solid var(--border);
}
.exhibit-card-title-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.6rem;
}
.exhibit-card-title {
    font-size: 0.95rem;
    font-weight: 700;
    color: var(--seal-blue-text);
}
.exhibit-card-subtitle {
    font-size: 0.7rem;
    color: var(--text-muted);
    margin-top: 2px;
}
/* A control is an underlined word (First Light, Sam 2026-10-09): no border, no
   fill, 24px tall. */
.analytics-export-btn {
    display: inline-flex;
    align-items: center;
    min-height: 24px;
    padding: 2px 0;
    background: none;
    border: 0;
    color: var(--cobalt);
    font-size: 0.75rem;
    font-weight: 600;
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
    white-space: nowrap;
}
.analytics-export-btn:hover {
    text-decoration-thickness: 2px;
}
.analytics-export-btn:focus-visible {
    outline: 2px solid var(--cobalt);
    outline-offset: 2px;
}
.exhibit-total-row td {
    background: var(--lib-head-bg);
    color: var(--seal-blue-text);
    font-weight: 700;
    border-top: 1px solid var(--border);
    position: sticky;
    bottom: 0;
}
.exhibit-card-body {
    max-height: 420px;
    overflow: auto;
    scrollbar-width: thin;
    scrollbar-color: var(--border-strong) transparent;
}
.exhibit-card-footer {
    padding: 0.45rem 1rem;
    font-size: 0.64rem;
    color: var(--text-muted);
    border-top: 1px solid var(--border);
    font-style: italic;
}
.exhibit-card-body::-webkit-scrollbar { width: 6px; height: 6px; }
.exhibit-card-body::-webkit-scrollbar-thumb { background: var(--border-strong); border-radius: 3px; }
.exhibit-card-body::-webkit-scrollbar-track { background: transparent; }
/* The calculation panel inside a card: its marker, open summary and labels
   are mustard elsewhere on the dash and blue here. */
.exhibit-card .algo-details summary::before,
.exhibit-card .algo-details[open] summary,
.exhibit-card .algo-details .algo-label { color: var(--seal-blue-text); }
.exhibit-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.72rem;
    color: var(--text-body);
}
.exhibit-table thead {
    position: sticky;
    top: 0;
    z-index: 2;
}
.exhibit-table th {
    /* The table format (Sam, 2026-12-16): every column header centered, plain
       dark blue words at normal weight on the light blue strip, thin gray
       lines between columns and rows. cpl_analytics_tables.js makes each
       header a sort button and says the same for a sortable table. */
    background: var(--lib-head-bg);
    color: var(--seal-blue-text);
    font-size: 0.72rem;
    font-weight: 400;
    padding: 0.45rem 0.5rem;
    text-align: center;
    border: 1px solid var(--border);
    border-top: 0;
    border-bottom: 0;
    box-shadow: inset 0 -1px 0 var(--border);
    white-space: nowrap;
}
.exhibit-table th:first-child { border-left: 0; }
.exhibit-table th:last-child { border-right: 0; }
/* A double header: the top row sits on the darker blue. */
.exhibit-table tr.t7-groups th {
    background: var(--table-head-top);
    font-size: 0.68rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
}
.exhibit-table td {
    padding: 0.35rem 0.5rem;
    border-bottom: 1px solid var(--border);
    vertical-align: top;
}
/* Numbers sit centered under their headers; the name column stays left. */
.exhibit-table td.exhibit-cell-num,
.exhibit-table td.exhibit-cell-pct { text-align: center; }
.exhibit-table tbody tr:hover {
    background: var(--lib-head-bg);
}
.exhibit-cell-name {
    max-width: 280px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 600;
}
/* EACR Phase 4 PR-C2 — supporting elements around the unified-title card name. */
.sw-issuer-subtitle {
    font-size: 0.7rem;
    color: var(--text-muted);
    margin-top: 1px;
    font-style: italic;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 280px;
}
.sw-title-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
    margin-top: 2px;
}
.sw-conf-badge, .sw-quality-badge {
    display: inline-block;
    font-size: 0.58rem;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 3px;
    letter-spacing: 0.02em;
}
.sw-conf-badge {
    background: rgba(227,179,65,0.18);
    color: var(--mustard-text);
    border: 1px solid rgba(227,179,65,0.4);
}
.sw-conf-low {
    background: rgba(146,0,0,0.10);
    color: var(--crimson);
    border-color: rgba(146,0,0,0.3);
}
.sw-quality-badge {
    background: rgba(146,0,0,0.08);
    color: var(--crimson);
    border: 1px solid rgba(146,0,0,0.25);
}
.sw-also-entered {
    margin-top: 3px;
}
.sw-also-entered > summary {
    font-size: 0.7rem;
    color: var(--cobalt);
    cursor: pointer;
    list-style: none;
    user-select: none;
}
.sw-also-entered > summary::before {
    content: "▸ ";
    font-size: 0.65rem;
    transition: transform 0.15s;
    display: inline-block;
}
.sw-also-entered[open] > summary::before {
    transform: rotate(90deg);
}
.sw-also-entered > summary:hover {
    color: var(--seal-blue-text);
}
.sw-raw-titles {
    list-style: none;
    margin: 4px 0 0;
    padding: 0 0 0 14px;
    font-size: 0.7rem;
    color: var(--text-muted);
}
.sw-raw-titles li {
    padding: 1px 0;
    border-left: 1px solid rgba(125,161,212,0.2);
    padding-left: 6px;
    margin-left: -8px;
    white-space: normal;
    line-height: 1.35;
}
.exhibit-cell-num {
    text-align: right;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}
.exhibit-cell-pct {
    text-align: right;
    white-space: nowrap;
    color: var(--text-muted);
}
/* Full-width card (statewide adoption) */
.exhibit-card-full {
    grid-column: 1 / -1;
}
/* College name tags */
.sw-college-list {
    line-height: 1.8;
    max-width: 500px;
}
.sw-college {
    display: inline-block;
    font-size: 0.62rem;
    padding: 1px 6px;
    border-radius: 3px;
    margin: 1px 2px;
    white-space: nowrap;
}
.sw-adopted {
    background: rgba(44,96,26,0.16);
    color: var(--hunter);
    border: 1px solid rgba(44,96,26,0.35);
}
.sw-potential {
    background: rgba(227,179,65,0.16);
    color: var(--mustard-text);
    border: 1px solid rgba(227,179,65,0.35);
}
/* ═══ Interactive Statewide Card ═══ */
#statewide-interactive-container { grid-column: 1 / -1; }
.sw-interactive { background:var(--surface-opaque); border:1px solid var(--border); border-radius:10px; overflow:hidden; box-shadow:0 8px 30px rgba(20,20,30,0.08); }
.sw-toolbar { padding:0.8rem 1rem; display:flex; flex-wrap:wrap; gap:0.5rem; align-items:center; border-bottom:1px solid var(--border); }
.sw-toolbar input[type=text] { flex:1 1 200px; padding:0.4rem 0.6rem; border:1px solid var(--border); border-radius:5px; background:var(--surface-opaque); color:var(--text-body); font-size:0.78rem; outline:none; }
.sw-toolbar input[type=text]:focus { border-color:var(--cobalt); }
.sw-toolbar input[type=text]::placeholder { color:var(--text-muted); }
.sw-filter-group { position:relative; display:inline-block; }
.sw-filter-btn { padding:0.35rem 0.7rem; border:1px solid var(--border); border-radius:5px; background:var(--surface-subtle); color:var(--text-body); font-size:0.72rem; cursor:pointer; white-space:nowrap; }
.sw-filter-btn:hover, .sw-filter-btn.active { border-color:var(--mustard-text); color:var(--mustard-text); }
.sw-filter-dropdown { display:none; position:absolute; top:100%; left:0; z-index:100; min-width:220px; max-height:280px; overflow-y:auto; background:var(--surface-opaque); border:1px solid var(--border); border-radius:6px; box-shadow:0 6px 20px rgba(20,20,30,0.14); margin-top:4px; }
.sw-filter-dropdown.open { display:block; }
.sw-filter-dropdown label { display:flex; align-items:center; gap:0.4rem; padding:0.3rem 0.6rem; font-size:0.7rem; color:var(--text-body); cursor:pointer; }
.sw-filter-dropdown label:hover { background:rgba(227,179,65,0.12); }
.sw-filter-dropdown input[type=checkbox] { accent-color:var(--accent-link); }
.sw-filter-search { width:calc(100% - 1rem); margin:0.4rem 0.5rem; padding:0.3rem 0.5rem; border:1px solid var(--border); border-radius:4px; background:var(--surface-opaque); color:var(--text-body); font-size:0.68rem; }
.sw-action-bar { padding:0.5rem 1rem; display:flex; flex-wrap:wrap; gap:0.5rem; align-items:center; border-bottom:1px solid var(--border); }
.sw-action-btn { padding:0.35rem 0.9rem; border:1px solid rgba(227,179,65,0.5); border-radius:5px; background:rgba(227,179,65,0.12); color:var(--mustard-text); font-size:0.72rem; font-weight:600; cursor:pointer; transition:all 0.15s; }
.sw-action-btn:hover { background:rgba(227,179,65,0.25); }
.sw-action-btn.primary { background:var(--gold-accent); color:var(--on-mustard); border-color:var(--gold-accent); }
.sw-action-btn.primary:hover { background:#EBC25D; }
.sw-count { font-size:0.7rem; color:var(--text-muted); margin-left:auto; }
.sw-table-wrap { max-height:600px; overflow:auto; scrollbar-width:thin; scrollbar-color:rgba(227,179,65,0.4) transparent; }
.sw-table-wrap::-webkit-scrollbar { width:6px; height:6px; }
.sw-table-wrap::-webkit-scrollbar-thumb { background:rgba(227,179,65,0.4); border-radius:3px; }
.sw-chk { accent-color:var(--accent-link); cursor:pointer; }
.sw-row-selected { background:rgba(227,179,65,0.12) !important; }
/* Badges */
.sw-badge { display:inline-block; font-size:0.58rem; font-weight:700; padding:1px 5px; border-radius:3px; text-transform:uppercase; letter-spacing:0.03em; }
.sw-badge-ccc { background:rgba(44,96,26,0.16); color:var(--hunter); border:1px solid rgba(44,96,26,0.35); }
.sw-badge-local { background:rgba(0,71,171,0.10); color:var(--cobalt); border:1px solid rgba(0,71,171,0.25); }
/* Credit recs toggle */
.sw-recs-toggle { cursor:pointer; color:var(--seal-blue-text); font-weight:600; }
.sw-recs-toggle:hover { text-decoration:underline; }
/* Credit recs panel */
.sw-recs-panel { background:var(--surface-subtle); border:1px solid var(--border); border-radius:6px; padding:0.4rem 0.6rem; max-height:200px; overflow-y:auto; }
.sw-recs-row td { padding:0 !important; border-bottom:none !important; }
/* Pagination */
.sw-pagination { display:flex; justify-content:center; align-items:center; gap:4px; padding:0.6rem 1rem; border-top:1px solid var(--border); }
.sw-page-btn { padding:4px 10px; border:1px solid var(--border); border-radius:4px; background:var(--surface-subtle); color:var(--text-body); font-size:0.68rem; cursor:pointer; }
.sw-page-btn:hover:not([disabled]) { background:rgba(227,179,65,0.18); border-color:var(--mustard-text); color:var(--mustard-text); }
.sw-page-btn.active { background:rgba(227,179,65,0.25); border-color:var(--mustard-text); color:var(--mustard-text); font-weight:700; }
.sw-page-btn[disabled] { opacity:0.3; cursor:default; }
/* Show more link */
.sw-show-more { cursor:pointer; color:var(--seal-blue-text); font-size:0.62rem; font-weight:600; }
.sw-show-more:hover { text-decoration:underline; }
/* Inline credit recs */
.sw-credit-recs { margin-top:0.25rem; padding-top:0.2rem; border-top:1px solid var(--border); }
.sw-rec-line { font-size:0.64rem; color:var(--text-muted); line-height:1.5; padding:1px 0; }
.sw-rec-course { font-size:0.58rem; color:var(--seal-blue-text); }
/* ═══ Projects inline editor (Phase 2 PR-5 — projects_editor.js) ═══ */
.proj-auth-widget { margin:0 0 1rem 0; padding:0.75rem 1rem; background:var(--surface-subtle); border-radius:8px; font-size:0.85rem; color:var(--navy-primary); display:flex; align-items:center; gap:0.75rem; flex-wrap:wrap; }
.proj-auth-widget input[type=email] { padding:0.35rem 0.5rem; border:1px solid #ccc; border-radius:5px; font-size:0.8rem; min-width:180px; }
.proj-btn { padding:0.35rem 0.75rem; border:0; background:var(--cobalt); color:var(--on-accent); border-radius:5px; font-size:0.8rem; cursor:pointer; }
.proj-btn-out { border:1px solid #ccc; background:var(--surface-opaque); color:var(--text-strong); }
/* Click-to-edit affordance only lights up when signed in */
.proj-editable.proj-on { cursor:pointer; border-bottom:1px dashed transparent; transition:background 0.15s, border-color 0.15s; }
.proj-editable.proj-on:hover { background:rgba(0,71,171,0.06); border-bottom-color:var(--cobalt); }
.proj-editing { background:var(--surface-opaque) !important; }
.proj-cell-input { box-sizing:border-box; padding:2px 4px; font:inherit; border:1px solid var(--cobalt); border-radius:3px; background:var(--surface-opaque); min-width:60px; }
.proj-saving { background:#FFF8E1 !important; }
.proj-saved { background:#E8F5E9 !important; transition:background 0.4s; }
.proj-error { background:#FFEBEE !important; transition:background 0.4s; }
/* Multi-line edit modal */
.proj-modal-overlay { position:fixed; inset:0; background:rgba(28,28,26,0.55); z-index:9999; display:flex; align-items:flex-start; justify-content:center; overflow-y:auto; padding:3rem 1rem; }
.proj-modal-card { background:var(--surface-opaque); border-radius:10px; box-shadow:0 8px 32px rgba(0,0,0,0.25); max-width:640px; width:100%; padding:1.5rem; font-family:inherit; color:var(--navy-primary); }
.proj-modal-card h3 { margin:0 0 0.5rem 0; color:var(--navy-primary); font-size:1.05rem; }
.proj-modal-card .proj-modal-sub { color:var(--text-muted); font-size:0.78rem; margin-bottom:0.75rem; }
.proj-modal-card textarea { width:100%; min-height:140px; padding:0.5rem 0.6rem; border:1px solid #ccc; border-radius:6px; font-size:0.85rem; font-family:inherit; box-sizing:border-box; resize:vertical; }
.proj-modal-card .proj-modal-status { margin-top:0.5rem; font-size:0.82rem; min-height:1.2em; }
.proj-modal-card .proj-modal-status.err { color:var(--crimson); }
.proj-modal-actions { display:flex; justify-content:flex-end; gap:0.5rem; margin-top:1rem; }
.proj-modal-actions button { padding:0.4rem 0.9rem; border-radius:5px; font-size:0.85rem; cursor:pointer; border:0; }
.proj-btn-cancel { background:var(--surface-opaque); border:1px solid #ccc !important; color:var(--text-strong); }
.proj-btn-submit { background:var(--cobalt); color:var(--on-accent); font-weight:600; }
.proj-btn-submit:disabled { opacity:0.6; cursor:not-allowed; }
/* ── Activity↔Project association editor (workplan_goals.js) ── */
/* Primary association chip (★) reads slightly bolder than a plain chip. */
.wpg-act-chip-primary { background:var(--gold-soft,#FBF3DA) !important; color:var(--mustard-text) !important; }
/* The ✎ pencil + click affordance only appear once a curator is signed in
   (workplan_goals.js adds .wpg-assoc-on to editable chip cells). */
.wpg-assoc-edit-hint { color:var(--text-faint); font-size:0.72rem; opacity:0; transition:opacity 0.15s; }
.wpg-assoc-cell.wpg-assoc-on { cursor:pointer; border-radius:4px; transition:background 0.15s; }
.wpg-assoc-cell.wpg-assoc-on:hover { background:rgba(0,71,171,0.06); }
.wpg-assoc-cell.wpg-assoc-on:hover .wpg-assoc-edit-hint { opacity:1; color:var(--cobalt); }
.wpg-assoc-cell.wpg-assoc-saving { background:#FFF8E1 !important; }
.wpg-assoc-cell.wpg-assoc-saved { background:#E8F5E9 !important; transition:background 0.4s; }
.wpg-assoc-cell.wpg-assoc-error { background:#FFEBEE !important; transition:background 0.4s; }
/* Association popover (anchored near the clicked chip cell) */
.wpg-assoc-pop { position:absolute; z-index:10000; background:var(--surface-opaque); border:1px solid var(--border-strong); border-radius:8px; box-shadow:0 8px 28px rgba(28,28,26,0.22); width:300px; max-width:92vw; padding:0.75rem 0.85rem; font-family:inherit; color:var(--navy-primary); }
.wpg-assoc-pop h4 { margin:0 0 0.15rem 0; font-size:0.9rem; color:var(--navy-primary); }
.wpg-assoc-pop .wpg-assoc-pop-sub { color:var(--text-muted); font-size:0.72rem; margin-bottom:0.5rem; }
.wpg-assoc-pop .wpg-assoc-list { display:flex; flex-direction:column; gap:0.15rem; max-height:240px; overflow-y:auto; }
.wpg-assoc-pop .wpg-assoc-row { display:flex; align-items:center; gap:0.45rem; padding:0.2rem 0.25rem; border-radius:5px; font-size:0.8rem; }
.wpg-assoc-pop .wpg-assoc-row:hover { background:var(--surface-subtle); }
.wpg-assoc-pop .wpg-assoc-row label { flex:1; cursor:pointer; display:flex; align-items:center; gap:0.4rem; margin:0; font-weight:500; }
.wpg-assoc-pop .wpg-assoc-row .wpg-assoc-name { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
/* "primary" radio column */
.wpg-assoc-pop .wpg-assoc-prim { font-size:0.66rem; color:var(--mustard-text); display:flex; align-items:center; gap:0.25rem; cursor:pointer; white-space:nowrap; }
.wpg-assoc-pop .wpg-assoc-prim input { cursor:pointer; }
.wpg-assoc-pop .wpg-assoc-prim.wpg-assoc-prim-disabled { color:#bbb; cursor:default; }
.wpg-assoc-pop .wpg-assoc-pop-status { font-size:0.75rem; min-height:1.1em; margin-top:0.4rem; }
.wpg-assoc-pop .wpg-assoc-pop-status.err { color:var(--crimson); }
.wpg-assoc-pop .wpg-assoc-pop-status.ok { color:var(--green-progress); }
.wpg-assoc-pop .wpg-assoc-pop-actions { display:flex; justify-content:flex-end; gap:0.4rem; margin-top:0.6rem; }
.wpg-assoc-pop .wpg-assoc-pop-actions button { padding:0.3rem 0.7rem; border-radius:5px; font-size:0.78rem; cursor:pointer; border:0; }
.wpg-assoc-pop .wpg-assoc-cancel { background:var(--surface-opaque); border:1px solid #ccc !important; color:var(--text-strong); }
.wpg-assoc-pop .wpg-assoc-save { background:var(--cobalt); color:var(--on-accent); font-weight:600; }
.wpg-assoc-pop .wpg-assoc-save:disabled { opacity:0.6; cursor:not-allowed; }
.wpg-assoc-pop .wpg-assoc-note { font-size:0.68rem; color:#999; margin-top:0.45rem; line-height:1.3; }
/* ═══ End MAP Articulation Analysis Cards ═══ */
"""


def _natural_activity_sort_key(activity_id: str):
    """Natural sort key: '3.1.10' > '3.1.2', '3.1.2a' > '3.1.2'."""
    parts = []
    for p in str(activity_id).split("."):
        digit = "".join(c for c in p if c.isdigit())
        alpha = "".join(c for c in p if not c.isdigit())
        parts.append((int(digit) if digit else 0, alpha))
    return parts


def build_assoc_records_by_project(associations):
    """
    Collapse the raw public.workplan_activity_associations rows into a stable,
    de-duped per-project record map for the association editor.

    Returns project_id -> [{"activity_id": str, "is_primary": bool}, ...],
    one record per activity_id (the is_primary flags are OR'd if a project
    somehow has duplicate rows for the same activity), natural-sorted by
    activity_id so the chips + the editor's pre-checked state are deterministic.

    Shared by build_workplan_goals_from_supabase() (Workplan Goals tab) and the
    Projects Grid card renderer so both surfaces emit byte-identical data-assoc
    payloads off the SAME associations table — the Grid covers all 34 projects
    (incl. 5.2-5.8, which never reach the workplan_goals-derived tab).

    is_primary degrades gracefully: if the column is absent (migration
    unapplied) the loader's select drops it and every flag reads False.
    """
    by_project: dict[str, list[dict]] = {}
    for a in associations or []:
        pid = a.get("project_id")
        aid = a.get("activity_id")
        if not pid or not aid:
            continue
        by_project.setdefault(pid, []).append(
            {"activity_id": aid, "is_primary": bool(a.get("is_primary"))}
        )
    for pid, recs in by_project.items():
        by_aid: dict[str, bool] = {}
        for r in recs:
            by_aid[r["activity_id"]] = (
                by_aid.get(r["activity_id"], False) or r["is_primary"]
            )
        by_project[pid] = [
            {"activity_id": aid, "is_primary": by_aid[aid]}
            for aid in sorted(by_aid.keys(), key=_natural_activity_sort_key)
        ]
    return by_project


def render_assoc_chip_line(pid, assoc_records, activity_options_json,
                           sb_activity_labels=None,
                           cell_style="font-size:0.72rem;color:var(--text-muted);font-weight:400;margin-top:0.2rem;"):
    """
    Render the "Contributes to: Activity N …" chip line + the click-to-edit
    association-editor anchor. This is the SAME `data-assoc-edit` shape the
    Workplan Goals renderers emit (data-pid / data-assoc / data-assoc-backfilled
    / data-activities), so the shared assoc_editor.js popover drives it
    identically on the Dashboard project cards.

    `assoc_records` is the per-project [{activity_id, is_primary}] list from
    build_assoc_records_by_project(). When empty, the chip line is "backfilled"
    (a derived guess off the project-id prefix) and the editor opens with nothing
    checked so the curator adds the first real link.

    `activity_options_json` is the pre-serialized [{id,name}] option list (one
    JSON blob shared across all cards). `sb_activity_labels` (optional) maps
    activity_id → full Supabase Activity name for the chip hover.

    EVERY curator/Supabase string is escaped: pid + the activity name in the
    title="" attribute + the JSON blobs at the attribute boundary. The chip
    body is the literal "Activity N" (no curator string).
    """
    sb_activity_labels = sb_activity_labels or {}
    backfilled = not assoc_records
    if assoc_records:
        activity_ids = [r["activity_id"] for r in assoc_records]
    else:
        # Derived guess off the project-id prefix (e.g. "5.2" → Activity 5),
        # mirroring build_workplan_goals_from_supabase's backfill rule.
        activity_ids = [str(pid).split(".")[0]] if pid else []
    primary_set = {r["activity_id"] for r in assoc_records if r.get("is_primary")}

    chips_html = ""
    for assoc_id in activity_ids:
        is_primary = assoc_id in primary_set
        short = f"Activity {assoc_id}"
        star = "★ " if is_primary else ""
        full = sb_activity_labels.get(assoc_id) or short
        title_txt = (full + " (primary)") if is_primary else full
        chip_cls = "wpg-act-chip wpg-act-chip-primary" if is_primary else "wpg-act-chip"
        chips_html += (
            f'<span class="{chip_cls}" title="{html_escape(title_txt, quote=True)}" '
            f'style="display:inline-block;margin:0 0.25rem 0 0;padding:0.05rem 0.4rem;'
            f'background:var(--surface-muted);color:var(--navy-secondary);border-radius:10px;font-size:0.7rem;'
            f'font-weight:600;">{star}{short}</span>'
        )

    assoc_json = json.dumps(assoc_records, ensure_ascii=False)
    return (
        f'<div class="wpg-assoc-cell" data-assoc-edit="1" '
        f'data-pid="{html_escape(str(pid), quote=True)}" '
        f'data-assoc="{html_escape(assoc_json, quote=True)}" '
        f'data-assoc-backfilled="{1 if backfilled else 0}" '
        f'data-activities="{html_escape(activity_options_json, quote=True)}" '
        f'style="{cell_style}">'
        f'<span style="color:var(--text-muted);">Contributes to:</span> '
        f'{chips_html}'
        f'<span class="wpg-assoc-edit-hint" aria-hidden="true"> ✎</span>'
        f'</div>'
    )


# ── Per-year Current (S426, 2026-10-19) ──────────────────────────────────────
# Sam: "make sure all of the annual columns can be edited. Currently, only the
# 2025-2026 year is editable." The one `current` column (Session 85) held the
# 2025-26 value and nothing else. cur_2025_26 .. cur_2029_30 on the GOAL row
# (kb/supabase_workplan_goals_current_by_year.sql) carry one Current per year.
WORKPLAN_YEARS = ["2025-26", "2026-27", "2027-28", "2028-29", "2029-30"]
WORKPLAN_YEAR_COL = {"2025-26": "yr_2025_26", "2026-27": "yr_2026_27", "2027-28": "yr_2027_28",
                     "2028-29": "yr_2028_29", "2029-30": "yr_2029_30"}
WORKPLAN_CURRENT_COL = {"2025-26": "cur_2025_26", "2026-27": "cur_2026_27", "2027-28": "cur_2027_28",
                        "2028-29": "cur_2028_29", "2029-30": "cur_2029_30"}


def current_workplan_year():
    """The fiscal year the workplan is in now, as a ladder column label ('2026-27'
    from 2026-07-01), clamped to the ladder's five years."""
    return _fy_label(_current_fy_suffix())


def _num_or_none(v):
    if v is None or v == "":
        return None
    try:
        return float(str(v).replace(",", ""))
    except (TypeError, ValueError):
        return None


def _row_current_years(goal_row, stretch_row):
    """Manual Current per year from the cur_* columns (GOAL row canonical, STRETCH
    row fallback). cur_2025_26 is the one source for 2025-26: the one-column
    `current` the cur_* columns replaced is never read (S653b, the column is
    dropped in a second step; tests/workplan_goals_current_column_guard_test.py).
    Returns {label: float} for the years that carry a value; {} when none does,
    and the caller falls back to the legacy Excel kpi_metric for 2025-26."""
    out = {}
    for label in WORKPLAN_YEARS:
        col = WORKPLAN_CURRENT_COL[label]
        for r in (goal_row, stretch_row):
            if not r:
                continue
            v = _num_or_none(r.get(col))
            if v is not None:
                out[label] = v
                break
    return out


# kpi_history.json field for each live-synced KPI: a closed year's Current on a
# live row is the year-end reading (the last entry on or before June 30).
_HISTORY_FIELD = {
    "cumulative_students": "students",
    "transcripted_units": "transcribed_units",
    "credit_recommendations": "credit_recs",
    "active_colleges": "active_colleges",
}
_HISTORY_BREAKDOWN_FIELD = {
    ("cumulative_students", "military"): "students_military",
    ("cumulative_students", "workforce"): "students_workforce",
    ("cumulative_students", "apprentice"): "students_apprentice",
}


def _history_year_end(history, field, label):
    """The value of `field` in the last kpi_history entry on or before the year's
    June 30 (and no earlier than May 16 of that year), or None."""
    if not history or not field:
        return None
    end = f"20{label[5:7]}-06-30"
    floor = f"20{label[5:7]}-05-16"
    best = None
    for e in history or []:
        d = str(e.get("date", ""))
        if floor <= d <= end and e.get(field) not in (None, ""):
            if best is None or d >= best[0]:
                best = (d, e[field])
    return best[1] if best else None


def _read_kpi_history():
    """kpi_history.json as a list, or [] (the trend card reads it the same way)."""
    if not os.path.exists(HISTORY_FILE):
        return []
    try:
        with open(HISTORY_FILE, "r", encoding="utf-8") as f:
            h = json.load(f)
        return h if isinstance(h, list) else []
    except (json.JSONDecodeError, IOError):
        return []


def _summary_current(ag, fy):
    """The Current the Activities tab names beside a year's goal: the live value
    for a live row (carried under the fiscal year), else the latest year a Current
    was set (a cumulative count reads against this year's target that way)."""
    if ag.get("current_source") == "live":
        return (ag.get("current") or {}).get(fy, 0) or 0
    latest = ag.get("current_latest") or {}
    return latest.get("value", 0) or 0


def apply_live_workplan_current(annual_goals, kpis, live_data=None, history=None, fy=None):
    """Drive the Annual Workplan 'Current' for KPI-mapped sub-activities from the
    MERGED live headline KPI value, so the table matches the headline card by
    construction (Session 85). Must run AFTER merge_live_metrics +
    merge_exhibit_metrics (kpis fully populated). Mutates annual_goals rows in
    place: stamps current_source='live', current_live_display (the verbatim KPI
    display string, e.g. '48,142' / '100k'), and current_as_of (scrape date).
    A mapped row whose KPI has no live value keeps its manual Current.

    S426: the live value is THIS fiscal year's Current (current_fy, the column it
    prints under, and current[fy] as a number); each closed year before it reads
    the year-end entry of kpi_history.json (`history`) into current_history
    {label: value} and current[label]."""
    if not annual_goals:
        return
    as_of = ""
    if live_data and live_data.get("scraped_at"):
        as_of = str(live_data["scraped_at"])[:10]
    fy = fy or current_workplan_year()
    n_live = 0
    for row in annual_goals:
        key = row.get("current_kpi_key")
        bd = row.get("current_kpi_breakdown")  # (kpi_key, label_prefix) | None
        if key:
            kpi = (kpis or {}).get(key)
            val = kpi.get("value") if isinstance(kpi, dict) else None
        elif bd:
            # Population sub-activity → a STUDENTS-SERVED breakdown row, so the
            # Annual Workplan Current matches the headline breakdown the same way
            # a top-level-KPI row matches its headline card (StarMax fix).
            val = _kpi_breakdown_value(kpis, bd[0], bd[1])
        else:
            continue
        if val is None or val == "":
            continue
        row["current_source"] = "live"
        row["current_live_display"] = str(val)
        row["current_as_of"] = as_of
        row["current_fy"] = fy
        cur = row.setdefault("current", {})
        for label in WORKPLAN_YEARS:
            cur[label] = 0
        num = _parse_metric_num(val)
        if num is not None:
            cur[fy] = num
            cur["total"] = num
        field = (_HISTORY_FIELD.get(key) if key
                 else _HISTORY_BREAKDOWN_FIELD.get((bd[0], str(bd[1]).lower())))
        hist = {}
        for label in WORKPLAN_YEARS:
            if label >= fy:
                break
            hv = _num_or_none(_history_year_end(history, field, label))
            if hv:
                hist[label] = hv
                cur[label] = hv
        row["current_history"] = hist
        n_live += 1
    print(f"  Annual Workplan: {n_live} sub-activities synced to live KPI values")


def apply_project_current(projects, annual_goals, fy_now=None):
    """Stamp each project's kpi_current_<year> with exactly the Current the
    Annual Goals tab shows for that row and year (S649), so the printed reports
    name the same figure. One rule, the tab's, worked out here only:
      * a live row (current_source 'live', set by apply_live_workplan_current)
        reads this fiscal year from the live KPI and each closed year from its
        kpi_history year-end; every other year is blank (its cur_* is not the
        store);
      * any other row reads its own current_years (_row_current_years: the GOAL
        row, falling back to STRETCH; kpi_metric under 2025-26 only when no year
        carries a value), and a 0 is blank, as the tab prints it.
    kpi_current_summary is the second figure: the Current the Activities tab's
    summary names beside this year's goal (_summary_current: the live value for a
    live row, else the latest year a Current was set, since a cumulative count
    reads against this year's target). The reports print it in their Current
    column and the prompt, labeled without a year.
    Every project has an annual_goals row (the table iterates `projects`), so
    nothing else derives a Current. Must run after apply_live_workplan_current.
    Mutates `projects` in place."""
    if not projects or not annual_goals:
        return
    by_id = {p.get("id"): p for p in projects}
    this_fy = fy_now or current_workplan_year()
    for row in annual_goals:
        p = by_id.get(row.get("id"))
        if p is None:
            continue
        live = row.get("current_source") == "live"
        if live:
            p["kpi_current_summary"] = str(row.get("current_live_display") or "")
        elif row.get("current_latest"):
            # A set Current, a stored 0 included, prints as the summary does.
            p["kpi_current_summary"] = fmt_number(_summary_current(row, this_fy))
        else:
            p["kpi_current_summary"] = ""
        fy = row.get("current_fy")
        hist = row.get("current_history") or {}
        years = row.get("current_years") or {}
        for label in WORKPLAN_YEARS:
            key = "kpi_current_" + label[2:4] + label[5:7]
            if live:
                if label == fy:
                    p[key] = str(row.get("current_live_display") or "")
                elif hist.get(label):
                    p[key] = fmt_number(hist[label])
                else:
                    p[key] = ""
            else:
                v = years.get(label)
                p[key] = fmt_number(v) if v else ""


def apply_live_activity_current(activity_kpis, annual_goals, kpis, live_data=None):
    """Wire the Activity Metrics sub-activity card's big number ('metric') to the
    SAME authoritative Current the Annual Workplan tab shows (Session 86), so the
    card == headline KPI == Annual Workplan by construction instead of the stale
    Excel kpi_metric (e.g. 3.1 was 43,630 vs the live 48,158). Mutates the
    activity_kpis entries in place. Three authoritative sources:
      • Mapped sub-activities (PID_TO_KPI_KEY) → the live MERGED headline KPI value
        (verbatim display string, e.g. '48,158'), stamped metric_source='live'.
      • Population sub-activities (PID_TO_KPI_BREAKDOWN — Working Adults / Veterans
        / Apprentice) → the matching BREAKDOWN row of a headline KPI (the live
        STUDENTS-SERVED Military/Workforce/Apprentice split), also metric_source
        ='live', so each card matches the headline breakdown by construction.
      • Unmapped sub-activities that carry an EXPLICIT workplan_goals.cur_<year> →
        that manual value, so editing Current on the Annual Workplan tab updates
        the card too; stamped metric_source='workplan'. Percentage ladders are
        skipped (their Current isn't a card-style count).
    A sub-activity with no live mapping and no explicit manual Current keeps its
    existing kpi_metric (no regression). The 4.1 sprint composite (a synthetic
    count) is never in PID_TO_KPI_KEY nor annual_goals, so it is left untouched.
    Runs AFTER merge_live_metrics + merge_exhibit_metrics + apply_live_workplan_current."""
    if not activity_kpis:
        return
    ag_by_id = {r.get("id"): r for r in (annual_goals or [])}
    as_of = ""
    if live_data and live_data.get("scraped_at"):
        as_of = str(live_data["scraped_at"])[:10]
    n_live = n_manual = 0
    for group in activity_kpis:
        for kpi in group.get("kpis", []):
            aid = kpi.get("id")
            key = PID_TO_KPI_KEY.get(aid)
            if key:
                merged = (kpis or {}).get(key)
                val = merged.get("value") if isinstance(merged, dict) else None
                if val not in (None, ""):
                    kpi["metric"] = str(val)
                    kpi["metric_source"] = "live"
                    kpi["metric_as_of"] = as_of
                    n_live += 1
                    continue
            # Population sub-activity cards (Working Adults / Veterans /
            # Apprentice) mirror a BREAKDOWN row of STUDENTS SERVED, so the card
            # matches the headline KPI breakdown by construction (StarMax fix).
            bd = PID_TO_KPI_BREAKDOWN.get(aid)
            if bd:
                bval = _kpi_breakdown_value(kpis, bd[0], bd[1])
                if bval not in (None, ""):
                    kpi["metric"] = str(bval)
                    kpi["metric_source"] = "live"
                    kpi["metric_as_of"] = as_of
                    n_live += 1
                    continue
            row = ag_by_id.get(aid)
            if row and not key and row.get("current_manual_explicit") and not row.get("is_percentage"):
                # The latest year a Current was set (S426: one Current per year).
                num = (row.get("current_latest") or {}).get("value")
                if num is None:
                    num = _parse_metric_num((row.get("current") or {}).get("total"))
                if num is not None:
                    kpi["metric"] = fmt_number(num)
                    kpi["metric_source"] = "workplan"
                    n_manual += 1
    print(f"  Activity cards: {n_live} synced to live KPI, {n_manual} to manual workplan Current")


def build_workplan_goals_from_supabase(
    supabase_rows, associations, projects, live_data=None
):
    """
    Build the workplan-goals dashboard structures from the Supabase
    public.workplan_goals table (Phase 1 source-of-truth) + the
    public.workplan_activity_associations table (PR-A N-to-N).

    PR-B (Activity↔Project model, first-class Activities):
      * Activity rows (kind='activity') are returned as their own list +
        rendered as a top section with editable ladders. Curator-managed,
        currently zeroed by default.
      * Each project row carries `activity_ids: ['1']` (the Activities it
        contributes to), sourced from the associations table.
      * The hardcoded `activity_labels` dict survives as a fallback —
        looked up only when an Activity row is missing from Supabase
        (defensive; shouldn't happen post-PR-A).

    `projects` is still used to look up Excel `kpi_metric` per activity for
    the "Current" column in annual_goals (Phase 2 migrates project metadata
    to Supabase; until then, kpi_metric stays Excel-sourced).

    Returns (activities, workplan_goals, annual_goals).
    """
    year_keys = [
        ("2025-26", "yr_2025_26"),
        ("2026-27", "yr_2026_27"),
        ("2027-28", "yr_2027_28"),
        ("2028-29", "yr_2028_29"),
        ("2029-30", "yr_2029_30"),
    ]

    # Hardcoded fallback labels (used only when the Activity row is missing
    # from Supabase). Activity 5 is dissolved (Activities reorg 2026-07-21).
    activity_labels = {
        "1": "Activity 1: Build AI-Enhanced CPL Infrastructure",
        "2": "Activity 2: Faculty Workgroups & Credit Recommendations",
        "3": "Activity 3: Scale CPL Access, Awards, and Procedures",
        "4": "Activity 4: Sprints, Projects & Partnerships",
    }

    proj_map = {p["id"]: p for p in projects}

    # ── Phase 1: build the (activity_id, kind) → bucket map ────────────────
    # PR-B: track 'project' and 'activity' rows separately.
    # Rows without explicit kind default to 'project' so pre-PR-A snapshots
    # still render correctly under the snapshot-fallback path.
    proj_by_aid: dict[str, dict] = {}
    act_by_aid: dict[str, dict] = {}
    for row in supabase_rows:
        aid = row.get("activity_id")
        if not aid:
            continue
        kind = row.get("kind") or "project"
        target = act_by_aid if kind == "activity" else proj_by_aid
        bucket = target.setdefault(aid, {"name": row.get("name") or ""})
        bucket[row["row_type"]] = row
        if not bucket["name"]:
            bucket["name"] = row.get("name") or ""

    # ── Phase 2: associations index: project_id → sorted list of activity_ids ──
    # assoc_by_project carries the de-duped activity_id list (drives the chips +
    # the prefix-backfill fallback). assoc_records_by_project carries the REAL
    # association rows (activity_id + is_primary) so the editor can distinguish
    # a genuine association from a backfilled chip and show which one is primary.
    # is_primary degrades gracefully: absent column (migration unapplied) → all
    # False (the loader's select falls back to the no-is_primary shape).
    # Shared dedup with the Projects Grid card renderer — one stable record per
    # (project, activity) with OR'd is_primary, natural-sorted.
    assoc_records_by_project = build_assoc_records_by_project(associations)
    # assoc_by_project (the lean activity_id list for chips) is just the keys of
    # each project's record list, already de-duped + sorted by the helper.
    assoc_by_project: dict[str, list[str]] = {
        pid: [r["activity_id"] for r in recs]
        for pid, recs in assoc_records_by_project.items()
    }

    def _num(v):
        try:
            return float(v) if v is not None else 0.0
        except (TypeError, ValueError):
            return 0.0

    def _build_entry(aid: str, data: dict, kind: str) -> dict:
        goal_row = data.get("GOAL") or {}
        stretch_row = data.get("STRETCH") or {}
        goal_values = [_num(goal_row.get(k)) for _label, k in year_keys]
        stretch_values = [_num(stretch_row.get(k)) for _label, k in year_keys]
        goal_total = sum(goal_values)
        stretch_total = sum(stretch_values)
        # A percentage ladder needs at least one non-zero value all in (0,1). An
        # all-zero ladder (a Path-A project with no workplan_goals row) must NOT
        # read as a percentage — `all(... if v)` over an all-zero list is `all([])`
        # == True, which would mis-flag every blank row as a percentage.
        _nonzero = [v for v in goal_values if v]
        is_pct = bool(_nonzero) and all(0 < v < 1 for v in _nonzero)
        return {
            "id": aid,
            "name": data["name"],
            "kind": kind,
            # Activity-level brief description: kind='activity' rows carry it on
            # both GOAL+STRETCH. This is the single source of truth for the header
            # one-liner the Activities tab + reports used to hardcode.
            "description": (goal_row.get("description")
                            or stretch_row.get("description") or ""),
            "is_percentage": is_pct,
            "years": [label for label, _k in year_keys],
            "goal": goal_values,
            "goal_total": goal_total,
            "stretch": stretch_values if stretch_values else [0] * 5,
            "stretch_total": stretch_total,
        }

    # ── Phase 3: build Activities list (sorted by id) ─────────────────────
    activities = []
    for aid in sorted(act_by_aid.keys(), key=_natural_activity_sort_key):
        entry = _build_entry(aid, act_by_aid[aid], "activity")
        activities.append(entry)

    # ── Phase 4: build Projects list + annual_goals ────────────────────────
    # Path A (2026-07-27): iterate the SAME project set the Activities tab
    # renders (the `projects` table) — NOT only the workplan_goals ladder rows —
    # so EVERY sub-activity on the Activities tab is reflected in the Annual
    # Workplan Goals table. A project with no ladder row overlays a blank
    # (zeroed) ladder but still lists (title + description + chips editable).
    # This makes `projects` the single source of the sub-activity tree and
    # workplan_goals purely the ladder/targets overlay, so the two tabs can no
    # longer drift apart. (Pre-2026-07-27 this loop iterated workplan_goals,
    # which the #872 reorg re-key had left on the OLD numbering → 10 projects
    # missing from this table + Activity-4 targets shown off-by-one.)
    workplan_goals = []
    annual_goals = []
    # D.* helper rows never render as work items (mirror build_activity_kpis).
    project_ids = [str(p["id"]) for p in projects
                   if not str(p.get("id", "")).startswith("D.")]
    for aid in sorted(project_ids, key=_natural_activity_sort_key):
        # Ladder overlay: the workplan_goals GOAL/STRETCH rows when present, else
        # an empty bucket (blank ladder) carrying the authoritative project name.
        data = proj_by_aid.get(aid) or {"name": (proj_map.get(aid, {}) or {}).get("name") or aid}

        entry = _build_entry(aid, data, "project")
        # PR-B: enrich with the associations this project contributes to
        entry["activity_ids"] = assoc_by_project.get(aid, [])
        # The REAL association rows (with is_primary) for the editor. Distinct
        # from activity_ids, which is backfilled below for chip display.
        entry["assoc_records"] = assoc_records_by_project.get(aid, [])
        # Fall back to the prefix rule if the project has no association row
        # (defensive — every project gets backfilled in PR-A, but if a curator
        # manually deletes the association we still render a sensible chip).
        # assoc_backfilled flags the chip as a derived guess (no real row) so
        # the editor opens with nothing checked → the curator adds the FIRST
        # real link (the zero-association case).
        entry["assoc_backfilled"] = not entry["activity_ids"]
        if not entry["activity_ids"]:
            entry["activity_ids"] = [aid.split(".")[0]]
        workplan_goals.append(entry)

        # ── annual_goals row (the comprehensive table) ──
        goal_values = entry["goal"]
        stretch_values = entry["stretch"]
        goal_dict = {label: v for (label, _k), v in zip(year_keys, goal_values)}
        stretch_dict = {label: v for (label, _k), v in zip(year_keys, stretch_values)}

        # "Current" row — HYBRID (Session 85), one value per year (S426):
        #  • Mapped sub-activities (PID_TO_KPI_KEY) get their Current from the
        #    LIVE headline KPI in apply_live_workplan_current() AFTER all KPI
        #    merges, under the fiscal year the workplan is in, so Annual Workplan
        #    Current == headline card by construction. Here we just stamp the
        #    kpi_key + a manual baseline (the fallback if that KPI has no live value).
        #  • Unmapped sub-activities use the hand-entered Current of each year,
        #    stored in workplan_goals.cur_<year> (GOAL row; falls back to STRETCH;
        #    2025-26 then falls back to the legacy Excel kpi_metric).
        current_kpi_key = PID_TO_KPI_KEY.get(aid)
        # Population sub-activities map to a breakdown of a headline KPI rather
        # than a top-level KPI; apply_live_workplan_current resolves it.
        current_kpi_breakdown = PID_TO_KPI_BREAKDOWN.get(aid)
        current_years = _row_current_years(data.get("GOAL"), data.get("STRETCH"))
        # Did this Current come from an EXPLICIT workplan_goals column (vs the
        # Excel kpi_metric fallback)? The activity-card live-sync (Session 86)
        # only mirrors an explicit manual Current onto the card, so an un-set
        # sub-activity keeps its existing kpi_metric (no surprise overrides).
        current_manual_explicit = bool(current_years)
        if not current_years:
            excel_project = proj_map.get(aid, {})
            _km = _num_or_none(excel_project.get("kpi_metric"))
            if _km:
                current_years = {"2025-26": _km}
        current_dict = {label: current_years.get(label, 0) for label, _k in year_keys}
        current_dict["total"] = sum(current_years.values())
        _latest = max(current_years) if current_years else None
        current_latest = ({"year": _latest, "value": current_years[_latest]}
                          if _latest else None)

        # Single-store title (Session 85): the Annual Workplan tab is the
        # authoritative title surface. Render projects.name (card-editable, the
        # one store) when present; fall back to the workplan_goals name.
        title = (proj_map.get(aid, {}) or {}).get("name") or data["name"]

        # Group the comprehensive table by the project's HOME Activity — its
        # `workplan_activity` spine, the SAME authoritative key
        # build_activity_kpis() uses (~L1702) — NOT the smallest association
        # id. A cross-linked project (e.g. 2.3 → Activities 1-4) must render
        # under its home Activity 2, not Activity 1; keying the group on
        # activity_ids[0] repeated + interleaved the Activity headers
        # (Activity 1 ×3, Activity 3 ×3 on 2026-07-27 data). The "Contributes
        # to" chips still surface ALL associations — only the grouping is homed.
        # Label sources from the Supabase Activity name, then the hardcoded
        # fallback, then "Activity N".
        home_act = (
            _activity_num_from_workplan((proj_map.get(aid, {}) or {}).get("activity"))
            or str(aid).split(".")[0]
        )
        sb_activity = act_by_aid.get(home_act, {})
        act_label = (
            sb_activity.get("name")
            or activity_labels.get(home_act)
            or f"Activity {home_act}"
        )

        goal_dict["total"] = entry["goal_total"]
        stretch_dict["total"] = entry["stretch_total"]
        annual_goals.append({
            "id": aid,
            "name": title,
            # Sub-activity brief description — the SINGLE store is
            # projects.description (the field the retired card editor wrote).
            # Editable on the Annual Workplan Goals tab now. The loader's contract
            # names the column `desc` (build_projects_from_supabase); this read
            # named `description` alone, so every stored description printed as
            # empty and the tab offered "Add description" on 32 rows that had one
            # (Sam, 2026-10-19). Both spellings read.
            "description": ((proj_map.get(aid, {}) or {}).get("desc")
                            or (proj_map.get(aid, {}) or {}).get("description") or ""),
            # What the numbers count (projects.kpi_unit, the short label the
            # Activities cards print beside the number) and how they are counted
            # (projects.count_note, Sam 2026-10-12). Both editable on this tab.
            "kpi_unit": (proj_map.get(aid, {}) or {}).get("kpi_unit") or "",
            "count_note": (proj_map.get(aid, {}) or {}).get("count_note") or "",
            # Path A: does this project have a backing workplan_goals ladder row?
            # A blank-ladder project (reflected here but with no wg row) renders
            # its year/Current cells READ-ONLY — an editable cell would PATCH a
            # non-existent wg row and silently no-op. Title + description stay
            # editable (they PATCH projects, which always exists).
            "has_ladder": bool(data.get("GOAL") or data.get("STRETCH")),
            "is_percentage": entry["is_percentage"],
            "activity": act_label,
            "activity_ids": entry["activity_ids"],
            # Carry the REAL association rows + backfill flag so the comprehensive
            # table can host the same association editor as the grouped section.
            "assoc_records": entry["assoc_records"],
            "assoc_backfilled": entry["assoc_backfilled"],
            "goal": goal_dict,
            "current": current_dict,
            "stretch": stretch_dict,
            # The years a Current was set, and the latest of them: the Activities
            # card's number and the header summary read the latest (S426).
            "current_years": current_years,
            "current_latest": current_latest,
            # Session 85 — Current hybrid. current_source defaults to 'manual';
            # apply_live_workplan_current() flips mapped rows to 'live' after the
            # KPI merges. current_kpi_key drives that post-pass + gates the
            # renderer (live = read-only note, manual = an editable ladder).
            "current_source": "manual",
            "current_manual_explicit": current_manual_explicit,
            "current_kpi_key": current_kpi_key,
            "current_kpi_breakdown": current_kpi_breakdown,
        })

    # Order the comprehensive table by HOME Activity, then natural sub-activity
    # id, so each Activity header renders exactly once (contiguous grouping) —
    # even for a project whose home Activity differs from its id prefix (a
    # re-homed legacy id, which the model explicitly allows). Matches the
    # Activities-tab grouping. A no-op on today's data (home == id-prefix for
    # every row); the guard is future-proofing against re-homing.
    def _annual_home_sort_key(r):
        home = (
            _activity_num_from_workplan((proj_map.get(r["id"], {}) or {}).get("activity"))
            or str(r["id"]).split(".")[0]
        )
        return (int(home) if str(home).isdigit() else 999,
                _natural_activity_sort_key(r["id"]))

    annual_goals.sort(key=_annual_home_sort_key)

    print(
        f"  Built {len(activities)} activities + {len(workplan_goals)} "
        f"project goal rows from Supabase "
        f"({sum(len(p['activity_ids']) for p in workplan_goals)} associations)"
    )
    return activities, workplan_goals, annual_goals


def read_budget_plan(wb):
    """
    Read comprehensive budget and expenditure data from the "20260324 CPL Budget" tab.

    Structure:
    - Rows 6-11: Funding sources (name, category, type, source, yearly budgets, expense, total)
    - Rows 12-14: Funding subtotals (Operations, Special Projects, Local Funding)
    - Row 15: Grand total
    - Rows 19-52: Expenditure line items
    - Rows 53-56: Summary by type
    - Rows 60-67: Expense categories summary
    - Rows 70-72: Expense areas
    - Rows 75-81: Expenditure factors (FTE, costs, funding, COLA, indirect)
    - Rows 87-99: Personnel plan (positions with FTE and compensation)
    - Row 100: Personnel totals
    """
    # Find the budget sheet (search for "Budget" in name, but not exact "Budget Plan")
    ws = None
    for sheet_name in wb.sheetnames:
        if "budget" in sheet_name.lower() and sheet_name.lower() != "budget plan":
            ws = wb[sheet_name]
            break

    if not ws:
        # Fallback to old sheet name for backward compatibility
        if "Budget Plan" in wb.sheetnames:
            ws = wb["Budget Plan"]
        else:
            # Return empty structure if no budget sheet found
            return {
                "funding_sources": [],
                "funding_subtotals": {},
                "expenditures": [],
                "expense_categories": [],
                "expense_areas": [],
                "factors": {},
                "personnel": [],
                "personnel_totals": {},
                "year_labels": ["2025-26", "2026-27", "2027-28", "2028-29", "2029-30"],
                "grand_total": 0,
            }

    year_labels = ["2025-26", "2026-27", "2027-28", "2028-29", "2029-30"]

    def safe_num(val):
        """Safely convert cell value to number (0 if None or non-numeric)."""
        if val is None:
            return 0
        if isinstance(val, (int, float)):
            return val
        try:
            return float(str(val).replace(",", ""))
        except (ValueError, AttributeError):
            return 0

    # ── FUNDING SOURCES (rows 6-11) ──
    # Cols: B=name, C=category, D=type, E=source, F-K=yearly budgets (5 years), L=total, M=avg
    funding_sources = []
    for r in range(6, 12):
        name = ws.cell(row=r, column=2).value or ""
        if not name:
            break

        source_code = ws.cell(row=r, column=5).value or ""
        budget_by_year = []
        for c in range(6, 11):  # cols F-J = 5 years
            budget_by_year.append(safe_num(ws.cell(row=r, column=c).value))

        expense_2025 = safe_num(ws.cell(row=r, column=7).value)  # col G = expense
        total = safe_num(ws.cell(row=r, column=12).value)  # col L = total
        avg = safe_num(ws.cell(row=r, column=13).value)  # col M = avg

        funding_sources.append({
            "name": name,
            "source_code": source_code,
            "budget_by_year": budget_by_year,
            "expense_2025": expense_2025,
            "total": total,
            "avg": avg,
        })

    # ── FUNDING SUBTOTALS (rows 12-14) ──
    funding_subtotals = {}
    subtotal_labels = ["ops_support", "special_projects", "local_funding"]
    for idx, label in enumerate(subtotal_labels):
        r = 12 + idx
        budget_by_year = []
        for c in range(6, 11):
            budget_by_year.append(safe_num(ws.cell(row=r, column=c).value))
        total = safe_num(ws.cell(row=r, column=12).value)
        funding_subtotals[label] = {
            "budget_by_year": budget_by_year,
            "total": total,
        }

    # ── GRAND TOTAL (row 15, col L) ──
    grand_total = safe_num(ws.cell(row=15, column=12).value)

    # ── EXPENDITURE LINE ITEMS (rows 19-52) ──
    # Cols: B=description, C=category, D=type, E=source, F-K=yearly budgets, G=expense 2025, L=total
    expenditures = []
    for r in range(19, 53):
        description = ws.cell(row=r, column=2).value or ""
        if not description:
            continue

        category = ws.cell(row=r, column=3).value or ""
        exp_type = ws.cell(row=r, column=4).value or ""  # Operations/Special Projects/Local Funding
        source = ws.cell(row=r, column=5).value or ""

        budget_by_year = []
        for c in range(6, 11):  # cols F-J = 5 years
            budget_by_year.append(safe_num(ws.cell(row=r, column=c).value))

        expense_2025 = safe_num(ws.cell(row=r, column=7).value)  # col G = expense
        total = safe_num(ws.cell(row=r, column=12).value)  # col L = total

        expenditures.append({
            "description": description,
            "category": category,
            "type": exp_type,
            "source": source,
            "budget_by_year": budget_by_year,
            "expense_2025": expense_2025,
            "total": total,
        })

    # ── EXPENSE CATEGORIES (rows 60-67) ──
    # Cols: B=name, F-K=yearly budgets, G=expense, L=total, M=avg
    expense_categories = []
    for r in range(60, 68):
        name = ws.cell(row=r, column=2).value or ""
        if not name:
            continue

        budget_by_year = []
        for c in range(6, 11):
            budget_by_year.append(safe_num(ws.cell(row=r, column=c).value))

        expense_2025 = safe_num(ws.cell(row=r, column=7).value)
        total = safe_num(ws.cell(row=r, column=12).value)
        avg = safe_num(ws.cell(row=r, column=13).value)

        expense_categories.append({
            "name": name,
            "budget_by_year": budget_by_year,
            "expense_2025": expense_2025,
            "total": total,
            "avg": avg,
        })

    # ── EXPENSE AREAS (rows 70-72) ──
    expense_areas = []
    for r in range(70, 73):
        name = ws.cell(row=r, column=2).value or ""
        if not name:
            continue

        budget_by_year = []
        for c in range(6, 11):
            budget_by_year.append(safe_num(ws.cell(row=r, column=c).value))

        total = safe_num(ws.cell(row=r, column=12).value)

        expense_areas.append({
            "name": name,
            "budget_by_year": budget_by_year,
            "total": total,
        })

    # ── EXPENDITURE FACTORS (rows 75-81) ──
    factors = {}
    factor_rows = {
        75: "fte",
        76: "platform_maint",
        77: "platform_dev",
        78: "college_funding",
        79: "colleges_eligible",
        80: "cola_rate",
        81: "indirect_rate",
    }

    for r, key in factor_rows.items():
        # Values are in col F (2025-26), H-K (2026-27 through 2029-30)
        year_cols = [6, 8, 9, 10, 11]
        year_vals = [safe_num(ws.cell(row=r, column=c).value) for c in year_cols]
        non_zero = [v for v in year_vals if v != 0]
        factors[key] = sum(non_zero) / len(non_zero) if non_zero else 0

    # ── PERSONNEL PLAN (rows 87-99) ──
    # Cols: B=title, F-K=FTE by year (5 years), G=not used, L=total compensation
    personnel = []
    for r in range(87, 100):
        title = ws.cell(row=r, column=2).value or ""
        if not title:
            continue

        fte_by_year = []
        for c in range(6, 11):  # cols F-J = 5 years
            fte_by_year.append(safe_num(ws.cell(row=r, column=c).value))

        total_comp = safe_num(ws.cell(row=r, column=12).value)  # col L = total comp

        personnel.append({
            "title": title,
            "fte_by_year": fte_by_year,
            "total_comp": total_comp,
        })

    # ── PERSONNEL TOTALS (row 100) ──
    total_fte = safe_num(ws.cell(row=100, column=6).value)  # col F
    total_comp = safe_num(ws.cell(row=100, column=12).value)  # col L
    personnel_totals = {
        "total_fte": total_fte,
        "total_comp": total_comp,
    }

    return {
        "funding_sources": funding_sources,
        "funding_subtotals": funding_subtotals,
        "expenditures": expenditures,
        "expense_categories": expense_categories,
        "expense_areas": expense_areas,
        "factors": factors,
        "personnel": personnel,
        "personnel_totals": personnel_totals,
        "year_labels": year_labels,
        "grand_total": grand_total,
    }


def build_budget_from_supabase(funding_rows, personnel_rows, excel_budget):
    """Reshape Supabase `budget_funding` + `personnel` rows into the budget dict
    shape render_budget_html() expects (Excel→Supabase Phase 3 cutover).

    This FIXES the latent read_budget_plan() year-column bug for free: the
    Supabase funding rows carry the correct 6-column layout (yr_2025_26_budget,
    yr_2025_26_expense, then 4 out-years), so budget_by_year is the 5 actual
    annual budgets — not the buggy [budget, expense, …] mix that dropped 2029-30.

    Expenditures + the expense category/area rollups are left EMPTY (held — see
    kb/_load_budget.py; the Excel dollar columns are gutted, so seeding would
    publish misleading numbers). `factors` + `year_labels` come from excel_budget
    (no Supabase table yet — they stay Excel-sourced). grand_total = sum of
    funding totals.
    """
    def fnum(v):
        try:
            return float(v) if v not in (None, "") else 0.0
        except (TypeError, ValueError):
            return 0.0

    # Budget rework (2026-07-30): budget_funding now carries the whole ledger —
    # sources, uses, the $18M project pool and the pre-cutoff history — keyed by
    # `section`, with `parent_id` giving the collapsible detail beneath a total.
    #
    # TWO RULES, both load-bearing:
    #   (a) TOTALS SUM PARENT ROWS ONLY. A child is detail, never additive —
    #       summing parents+children double-counts (the exact mistake the
    #       amendment's own $74M grand total makes; see docs/cpl_funding_lessons).
    #   (b) ARCHIVED rows are excluded from every total. They precede the
    #       2025-26 cutoff and are retained only so history still reconciles.
    #
    # The 5-Year Funding Plan table is the SOURCES view, so it takes the
    # source_* sections only. Rows predating the rework carry section = NULL and
    # are treated as sources so an un-migrated database still renders.
    SOURCE_SECTIONS = ("source_one_time", "source_ongoing", None, "")

    def _is_source(r):
        return (r.get("section") in SOURCE_SECTIONS
                and not r.get("archived")
                and r.get("parent_id") in (None, ""))

    funding_sources = []
    for r in funding_rows:
        if not _is_source(r):
            continue
        funding_sources.append({
            "id": r.get("id"),               # carried for the inline editor's PATCH
            "name": r.get("name") or "",
            "source_code": r.get("source_code") or "",
            "description": r.get("description") or "",
            "window_label": r.get("window_label") or "",
            "section": r.get("section") or "",
            "_ord": r.get("sort_order"),
            # the 5 ANNUAL BUDGETS in year order (the 2025-26 EXPENSE is the
            # separate expense_2025 field, NOT a year column — the bug fix).
            "budget_by_year": [
                fnum(r.get("yr_2025_26_budget")),
                fnum(r.get("yr_2026_27")),
                fnum(r.get("yr_2027_28")),
                fnum(r.get("yr_2028_29")),
                fnum(r.get("yr_2029_30")),
            ],
            "expense_2025": fnum(r.get("yr_2025_26_expense")),
            "total": fnum(r.get("total")),
            "avg": fnum(r.get("avg_yearly")),
        })
    funding_sources.sort(key=lambda s: (s.get("_ord") if s.get("_ord") is not None else 9999,
                                        s.get("id") or 0))
    grand_total = sum(s["total"] for s in funding_sources)

    # The FULL ledger — every row with its structure — for the JS-rendered
    # Sources / Uses / Project pool / History view. Emitted verbatim; the
    # consumer applies rules (a) and (b) above when it totals anything.
    ledger = []
    for r in funding_rows:
        ledger.append({
            "id": r.get("id"),
            "name": r.get("name") or "",
            "source_code": r.get("source_code") or "",
            "description": r.get("description") or "",
            "window_label": r.get("window_label") or "",
            "section": r.get("section") or "",
            "parent_id": r.get("parent_id"),
            "archived": bool(r.get("archived")),
            "sort_order": r.get("sort_order"),
            "years": [
                fnum(r.get("yr_2025_26_budget")),
                fnum(r.get("yr_2026_27")),
                fnum(r.get("yr_2027_28")),
                fnum(r.get("yr_2028_29")),
                fnum(r.get("yr_2029_30")),
            ],
            "expense_2025": fnum(r.get("yr_2025_26_expense")),
            "total": fnum(r.get("total")),
        })
    ledger.sort(key=lambda r: (r.get("sort_order") if r.get("sort_order") is not None else 9999,
                               r.get("id") or 0))

    personnel = []
    for r in personnel_rows:
        personnel.append({
            "title": r.get("title") or "",
            "fte_by_year": [
                fnum(r.get("fte_2025_26")),
                fnum(r.get("fte_2026_27")),
                fnum(r.get("fte_2027_28")),
                fnum(r.get("fte_2028_29")),
                fnum(r.get("fte_2029_30")),
            ],
            "total_comp": fnum(r.get("total_comp")),
        })
    personnel_totals = {
        "total_fte": sum(p["fte_by_year"][0] for p in personnel),
        "total_comp": sum(p["total_comp"] for p in personnel),
    }

    excel_budget = excel_budget or {}
    return {
        "funding_sources": funding_sources,
        "funding_subtotals": {},        # unused by the renderer
        "expenditures": [],             # HELD empty — accurate figures pending
        "expense_categories": [],       # rollup of expenditures → empty while held
        "expense_areas": [],
        "factors": excel_budget.get("factors", {}),
        "personnel": personnel,
        "personnel_totals": personnel_totals,
        "year_labels": excel_budget.get(
            "year_labels", ["2025-26", "2026-27", "2027-28", "2028-29", "2029-30"]
        ),
        "grand_total": grand_total,
        "ledger": ledger,               # the full structured ledger for budget_ledger.js
        "_expenditures_held": True,     # render shows a "pending" note
    }


def load_budget(wb):
    """Phase 3 (Budget) loader with three-tier resilience:
    Supabase (budget_funding + personnel) → daily snapshot → Excel (read_budget_plan).

    Returns (budget, fetched_at, source) with source ∈ {"supabase","snapshot","excel"}.
    read_budget_plan(wb) is always called first: it supplies `factors` + `year_labels`
    for the Supabase path AND is the ultimate Excel fallback if both Supabase and
    the snapshot are unavailable.
    """
    excel_budget = read_budget_plan(wb)
    try:
        try:
            from kb._load_budget import load_budget_full as _load_budget_full
        except ImportError:
            sys.path.insert(0, os.path.join(os.path.dirname(__file__), "kb"))
            from _load_budget import load_budget_full as _load_budget_full
        funding_rows, personnel_rows, fetched_at, source = _load_budget_full()
        budget = build_budget_from_supabase(funding_rows, personnel_rows, excel_budget)
        print(f"  Budget: {len(funding_rows)} funding + {len(personnel_rows)} personnel "
              f"from Supabase ({source}, as of {fetched_at}); expenditures held empty")
        return budget, fetched_at, source
    except Exception as e:
        print(f"  Budget: Supabase + snapshot unavailable ({e}); "
              f"falling back to Excel read_budget_plan().")
        return excel_budget, _now_pt().strftime("%Y-%m-%d"), "excel"


def render_budget_html(budget, data_source_stamp=None):
    """
    Generate a complete HTML section for the budget dashboard.
    Replaces content between <!-- Budget Section --> and <!-- Vision 2030 Section -->.

    data_source_stamp (Phase 3): when provided, renders a subtle "Budget data as
    of YYYY-MM-DD" line under the section title (mirrors the projects grid stamp).

    Includes:
    - Funding Overview with stacked bar chart and source table
    - Expenditure Summary (by category and area)
    - Expenditure Detail (collapsible accordion by type)
    - Personnel Plan with FTE and compensation
    """

    if not budget or not budget.get("funding_sources"):
        # Return minimal section if no budget data
        return '''<!-- Budget Section -->
        <div class="budget-section">
            <h2>CPL Budget & Expenditures</h2>
            <p style="color:var(--text-muted);">Budget data not available</p>
        </div>
        <!-- End Budget Section -->'''

    # Extract data
    funding_sources = budget.get("funding_sources", [])
    expenditures = budget.get("expenditures", [])
    expense_categories = budget.get("expense_categories", [])
    expense_areas = budget.get("expense_areas", [])
    personnel = budget.get("personnel", [])
    personnel_totals = budget.get("personnel_totals", {})
    factors = budget.get("factors", {})
    year_labels = budget.get("year_labels", ["2025-26", "2026-27", "2027-28", "2028-29", "2029-30"])
    grand_total = budget.get("grand_total", 0)

    # Phase 3: when expenditure data is held empty (accurate figures pending),
    # the Summary + Detail sections show a "pending" note rather than empty tables.
    expenditures_held = bool(budget.get("_expenditures_held")) or not expenditures
    stamp_html = (
        f'        <p style="color:var(--text-muted);font-size:0.75rem;margin:0 0 1.25rem 0;">'
        f'Budget data as of {data_source_stamp}</p>\n'
        if data_source_stamp else ''
    )

    # Color scheme. Each fill carries the text color that reads on it in both
    # themes (S363 UI pass: white on --navy-primary read 1.21:1 in dark, where that
    # token turns light). --on-accent flips with the ink fills; mustard and cobalt
    # stay bright in both themes, so they take the dark ink of --on-mustard.
    colors = ["var(--navy-primary)", "var(--navy-secondary)", "var(--green-progress)", "var(--gold-accent)", "var(--light-blue)"]
    text_on = ["var(--on-accent)", "var(--on-accent)", "var(--on-accent)", "var(--on-mustard)", "var(--on-mustard)"]

    # === SECTION 1: FUNDING OVERVIEW ===
    # A holder that scrolls at a narrow width is reachable from the keyboard and named.
    funding_html = '<div class="budget-funding-overview" id="budget-funding" tabindex="0" role="region" aria-label="CPL 5-Year Funding Plan">\n'
    funding_html += f'        <h3>CPL 5-Year Funding Plan</h3>\n'
    funding_html += f'        <p style="font-size:1.3rem;font-weight:bold;color:var(--navy-primary);margin-bottom:1.5rem;">{fmt_dollars(grand_total)} Total Allocation</p>\n'

    # Stacked bar chart (CSS-based)
    if sum(s.get("total", 0) for s in funding_sources) > 0:
        funding_html += '        <div style="margin-bottom:2rem;">\n'
        funding_html += '            <div style="display:flex;height:40px;border-radius:4px;overflow:hidden;box-shadow:0 2px 4px rgba(0,0,0,0.1);">\n'

        total_funding = sum(s.get("total", 0) for s in funding_sources)
        for idx, source in enumerate(funding_sources):
            source_total = source.get("total", 0)
            pct = (source_total / total_funding * 100) if total_funding > 0 else 0
            color = colors[idx % len(colors)]
            ink = text_on[idx % len(text_on)]
            source_label = source.get("name", "")
            funding_html += f'                <div style="flex:{pct:.1f}%;background-color:{color};display:flex;align-items:center;justify-content:center;color:{ink};font-size:0.75rem;font-weight:bold;text-align:center;" title="{source_label}: {fmt_dollars(source_total)}">'
            if pct > 8:
                funding_html += f'{pct:.0f}%'
            funding_html += '</div>\n'

        funding_html += '            </div>\n'
        funding_html += '            <div style="display:flex;margin-top:0.5rem;font-size:0.8rem;gap:1.5rem;flex-wrap:wrap;">\n'
        for idx, source in enumerate(funding_sources):
            color = colors[idx % len(colors)]
            source_name = source.get("name", "")
            source_total = source.get("total", 0)
            funding_html += f'                <div><span style="display:inline-block;width:12px;height:12px;background-color:{color};border-radius:2px;margin-right:4px;vertical-align:middle;"></span>{source_name}: {fmt_dollars(source_total)}</div>\n'
        funding_html += '            </div>\n'
        funding_html += '        </div>\n'

    # Funding sources table
    funding_html += '        <table style="width:100%;border-collapse:collapse;margin-bottom:2rem;font-size:0.9rem;">\n'
    funding_html += '            <thead>\n'
    funding_html += '                <tr style="background-color:var(--surface-subtle);border-bottom:2px solid var(--navy-primary);">\n'
    funding_html += '                    <th style="padding:8px;text-align:left;font-weight:bold;">Funding Source</th>\n'
    for year in year_labels:
        funding_html += f'                    <th style="padding:8px;text-align:right;font-weight:bold;">{year}</th>\n'
    funding_html += '                    <th style="padding:8px;text-align:right;font-weight:bold;">2025-26 Expense</th>\n'
    funding_html += '                    <th style="padding:8px;text-align:right;font-weight:bold;border-right:2px solid var(--navy-primary);">Total</th>\n'
    funding_html += '                </tr>\n'
    funding_html += '            </thead>\n'
    funding_html += '            <tbody>\n'

    # Editable dollar cells (budget_editor.js): the 5 annual budgets + the
    # 2025-26 expense + the total each PATCH their own budget_funding column for
    # a signed-in allowed-reviewer (RLS-gated). data-val carries the raw number
    # (the cell text stays fmt_dollars()); `total` is independently editable —
    # a later PR adds the total=Σyears / avg formulas (then total goes read-only).
    YEAR_COLS = ["yr_2025_26_budget", "yr_2026_27", "yr_2027_28", "yr_2028_29", "yr_2029_30"]

    def _bcell(col, raw, bid, extra_style=""):
        """One right-aligned funding-table dollar cell; editable when bid is set."""
        dv = ("%.2f" % float(raw or 0)).rstrip("0").rstrip(".")
        attrs = "" if bid is None else (
            f' class="budget-cell" data-editable="1" data-bid="{bid}"'
            f' data-field="{col}" data-type="num" data-val="{dv}"')
        return (f'                    <td style="padding:8px;text-align:right;{extra_style}"'
                f'{attrs}>{fmt_dollars(raw)}</td>\n')

    for source in funding_sources:
        source_name = source.get("name", "")
        budget_by_year = source.get("budget_by_year", [])
        expense_2025 = source.get("expense_2025", 0)
        total = source.get("total", 0)
        bid = source.get("id")

        funding_html += f'                <tr style="border-bottom:1px solid var(--border);">\n'
        funding_html += f'                    <td style="padding:8px;font-weight:500;">{source_name}</td>\n'
        for idx in range(5):
            val = budget_by_year[idx] if idx < len(budget_by_year) else 0
            funding_html += _bcell(YEAR_COLS[idx], val, bid)
        funding_html += _bcell("yr_2025_26_expense", expense_2025, bid, "color:var(--text-muted);")
        funding_html += _bcell("total", total, bid, "border-right:2px solid var(--navy-primary);font-weight:bold;")
        funding_html += f'                </tr>\n'

    funding_html += '            </tbody>\n'
    funding_html += '        </table>\n'
    funding_html += '    </div>\n'

    # === SECTION 2: EXPENDITURE SUMMARY ===
    summary_html = '    <div class="budget-expenditure-summary" id="budget-expenditure" style="margin-top:2rem;">\n'
    summary_html += '        <h3>Expenditure Summary</h3>\n'
    summary_html += '        <div style="display:grid;grid-template-columns:1fr 1fr;gap:2rem;margin-bottom:2rem;">\n'

    # By Expense Category
    summary_html += '            <div>\n'
    summary_html += '                <h4 style="margin-bottom:1rem;">By Expense Category</h4>\n'
    summary_html += '                <table style="width:100%;border-collapse:collapse;font-size:0.85rem;">\n'
    summary_html += '                    <tbody>\n'

    for cat in expense_categories[:8]:  # Top 8 categories
        cat_name = cat.get("name", "")
        total = cat.get("total", 0)
        summary_html += f'                        <tr style="border-bottom:1px solid var(--border);">\n'
        summary_html += f'                            <td style="padding:6px;text-align:left;">{cat_name}</td>\n'
        summary_html += f'                            <td style="padding:6px;text-align:right;font-weight:bold;">{fmt_dollars(total)}</td>\n'
        summary_html += f'                        </tr>\n'

    summary_html += '                    </tbody>\n'
    summary_html += '                </table>\n'
    summary_html += '            </div>\n'

    # By Expense Area
    summary_html += '            <div>\n'
    summary_html += '                <h4 style="margin-bottom:1rem;">By Expense Area</h4>\n'
    summary_html += '                <table style="width:100%;border-collapse:collapse;font-size:0.85rem;">\n'
    summary_html += '                    <tbody>\n'

    for area in expense_areas:
        area_name = area.get("name", "")
        total = area.get("total", 0)
        summary_html += f'                        <tr style="border-bottom:1px solid var(--border);">\n'
        summary_html += f'                            <td style="padding:6px;text-align:left;">{area_name}</td>\n'
        summary_html += f'                            <td style="padding:6px;text-align:right;font-weight:bold;">{fmt_dollars(total)}</td>\n'
        summary_html += f'                        </tr>\n'

    summary_html += '                    </tbody>\n'
    summary_html += '                </table>\n'
    summary_html += '            </div>\n'
    summary_html += '        </div>\n'
    summary_html += '    </div>\n'

    # === SECTION 3: EXPENDITURE DETAIL (Accordion) ===
    detail_html = '    <div class="budget-expenditure-detail" style="margin-top:2rem;">\n'
    detail_html += '        <h3>Expenditure Detail</h3>\n'

    # Group expenditures by type
    exp_by_type = {}
    for exp in expenditures:
        exp_type = exp.get("type", "Other")
        if exp_type not in exp_by_type:
            exp_by_type[exp_type] = []
        exp_by_type[exp_type].append(exp)

    for exp_type in ["Operations & Support", "Special Projects", "Local Funding"]:
        if exp_type not in exp_by_type:
            continue

        items = exp_by_type[exp_type]
        type_total = sum(e.get("total", 0) for e in items)

        detail_html += f'        <details style="margin-bottom:1rem;border:1px solid var(--border);border-radius:4px;padding:1rem;">\n'
        detail_html += f'            <summary style="font-weight:bold;cursor:pointer;padding:0.5rem 0;user-select:none;">\n'
        detail_html += f'                {exp_type} <span style="float:right;color:var(--text-muted);">{fmt_dollars(type_total)}</span>\n'
        detail_html += f'            </summary>\n'
        detail_html += f'            <div style="margin-top:1rem;overflow-x:auto;" tabindex="0" role="region" aria-label="{exp_type} expenditures">\n'
        detail_html += f'                <table style="width:100%;border-collapse:collapse;font-size:0.8rem;">\n'
        detail_html += f'                    <thead>\n'
        detail_html += f'                        <tr style="background-color:var(--surface-subtle);border-bottom:1px solid var(--border);">\n'
        detail_html += f'                            <th style="padding:6px;text-align:left;">Description</th>\n'
        detail_html += f'                            <th style="padding:6px;text-align:left;">Category</th>\n'
        detail_html += f'                            <th style="padding:6px;text-align:left;">Source</th>\n'
        for year in year_labels:
            detail_html += f'                            <th style="padding:6px;text-align:right;font-size:0.75rem;">{year}</th>\n'
        detail_html += f'                            <th style="padding:6px;text-align:right;">Total</th>\n'
        detail_html += f'                        </tr>\n'
        detail_html += f'                    </thead>\n'
        detail_html += f'                    <tbody>\n'

        for item in items:
            desc = item.get("description", "")[:50]  # Truncate to 50 chars
            category = item.get("category", "")
            source = item.get("source", "")
            budget_by_year = item.get("budget_by_year", [])
            total = item.get("total", 0)

            detail_html += f'                        <tr style="border-bottom:1px solid var(--border);">\n'
            detail_html += f'                            <td style="padding:6px;font-size:0.75rem;">{desc}</td>\n'
            detail_html += f'                            <td style="padding:6px;font-size:0.75rem;">{category}</td>\n'
            detail_html += f'                            <td style="padding:6px;font-size:0.75rem;">{source}</td>\n'
            for budget in budget_by_year:
                detail_html += f'                            <td style="padding:6px;text-align:right;font-size:0.75rem;">{fmt_dollars(budget)}</td>\n'
            detail_html += f'                            <td style="padding:6px;text-align:right;font-weight:bold;font-size:0.75rem;">{fmt_dollars(total)}</td>\n'
            detail_html += f'                        </tr>\n'

        detail_html += f'                    </tbody>\n'
        detail_html += f'                </table>\n'
        detail_html += f'            </div>\n'
        detail_html += f'        </details>\n'

    detail_html += '    </div>\n'

    # Phase 3 — expenditures held empty: replace the (empty) Summary + Detail
    # sections with a single "pending" note rather than misleading blank tables.
    if expenditures_held:
        summary_html = (
            '    <div class="budget-expenditure-summary" id="budget-expenditure" style="margin-top:2rem;">\n'
            '        <h3>Expenditure Detail</h3>\n'
            '        <p style="color:var(--text-muted);font-style:italic;background:var(--surface-subtle);'
            'border-left:4px solid var(--gold-accent);padding:0.9rem 1.1rem;border-radius:4px;'
            'margin:0;">Detailed expenditure line items and category breakdowns '
            'are being refreshed and will appear here once updated figures are '
            'entered. The funding plan and personnel below are current.</p>\n'
            '    </div>\n'
        )
        detail_html = ''

    # === SECTION 4: PERSONNEL PLAN ===
    personnel_html = '    <div class="budget-personnel-plan" id="budget-personnel" style="margin-top:2rem;">\n'
    personnel_html += '        <h3>Personnel Plan</h3>\n'

    if personnel:
        personnel_html += '        <div style="overflow-x:auto;" tabindex="0" role="region" aria-label="Personnel Plan">\n'
        personnel_html += '            <table style="width:100%;border-collapse:collapse;margin-bottom:1.5rem;font-size:0.85rem;">\n'
        personnel_html += '                <thead>\n'
        personnel_html += '                    <tr style="background-color:var(--surface-subtle);border-bottom:2px solid var(--navy-primary);">\n'
        personnel_html += '                        <th style="padding:8px;text-align:left;font-weight:bold;">Position Title</th>\n'

        for year in year_labels:
            personnel_html += f'                        <th style="padding:8px;text-align:right;font-weight:bold;">FTE {year}</th>\n'

        personnel_html += '                        <th style="padding:8px;text-align:right;font-weight:bold;border-right:2px solid var(--navy-primary);">Total Compensation</th>\n'
        personnel_html += '                    </tr>\n'
        personnel_html += '                </thead>\n'
        personnel_html += '                <tbody>\n'

        for pos in personnel:
            title = pos.get("title", "")
            fte_by_year = pos.get("fte_by_year", [])
            total_comp = pos.get("total_comp", 0)

            personnel_html += f'                    <tr style="border-bottom:1px solid var(--border);">\n'
            personnel_html += f'                        <td style="padding:8px;">{title}</td>\n'

            for fte in fte_by_year:
                personnel_html += f'                        <td style="padding:8px;text-align:right;">{fte:.2f}</td>\n'

            personnel_html += f'                        <td style="padding:8px;text-align:right;border-right:2px solid var(--navy-primary);font-weight:bold;">{fmt_dollars(total_comp)}</td>\n'
            personnel_html += f'                    </tr>\n'

        # Personnel totals
        total_fte = personnel_totals.get("total_fte", 0)
        total_comp = personnel_totals.get("total_comp", 0)

        personnel_html += '                    <tr style="background-color:var(--surface-subtle);border-top:2px solid var(--navy-primary);border-bottom:2px solid var(--navy-primary);font-weight:bold;">\n'
        personnel_html += f'                        <td style="padding:8px;">TOTAL</td>\n'
        # Calculate totals by year from individual positions
        for year_idx in range(5):
            year_fte = sum(p.get("fte_by_year", [])[year_idx] if year_idx < len(p.get("fte_by_year", [])) else 0 for p in personnel)
            personnel_html += f'                        <td style="padding:8px;text-align:right;">{year_fte:.2f}</td>\n'
        personnel_html += f'                        <td style="padding:8px;text-align:right;border-right:2px solid var(--navy-primary);">{fmt_dollars(total_comp)}</td>\n'
        personnel_html += '                    </tr>\n'

        personnel_html += '                </tbody>\n'
        personnel_html += '            </table>\n'
        personnel_html += '        </div>\n'

    # Key factors as info cards
    if factors:
        personnel_html += '        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(180px, 1fr));gap:1rem;margin-top:1.5rem;">\n'

        factor_display = [
            ("Avg. Annual FTE", factors.get("fte", 0), lambda x: f"{x:.1f}"),
            ("Avg. COLA Rate", factors.get("cola_rate", 0), lambda x: f"{x:.1%}"),
            ("Avg. Indirect Rate", factors.get("indirect_rate", 0), lambda x: f"{x:.1%}"),
            ("Avg. Platform Maint.", factors.get("platform_maint", 0), fmt_dollars),
        ]

        for label, value, formatter in factor_display:
            try:
                formatted = formatter(value)
            except:
                formatted = str(value)

            personnel_html += f'            <div style="background-color:var(--surface-subtle);padding:1rem;border-radius:4px;border-left:4px solid var(--navy-primary);">\n'
            personnel_html += f'                <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;font-weight:bold;margin-bottom:0.5rem;">{label}</div>\n'
            personnel_html += f'                <div style="font-size:1.3rem;font-weight:bold;color:var(--navy-primary);">{formatted}</div>\n'
            personnel_html += f'            </div>\n'

        personnel_html += '        </div>\n'

    personnel_html += '    </div>\n'

    # ── Combine all sections ──
    # The consolidated ledger view (budget_ledger.js) mounts here, ABOVE the
    # 5-Year Funding Plan: Sources · Uses · the $18M project pool · the
    # pre-cutoff history, each with collapsible detail and inline editing.
    # It fetches budget_funding live (public SELECT, reviewer-gated writes), so
    # a curator's edit re-renders immediately instead of waiting for the cron.
    # Fails soft — if the fetch or the script is unavailable the mount stays
    # empty and the funding plan below is untouched.
    budget_section = f'''<!-- Budget Section -->
    <div class="budget-section" style="background-color:var(--surface-subtle);padding:2rem;border-radius:8px;margin-bottom:2rem;">
        <h2>CPL Budget & Expenditure Plan</h2>
{stamp_html}        <div id="budgetLedgerMount"></div>
{funding_html}
{summary_html}
{detail_html}
{personnel_html}
    </div>
    <!-- End Budget Section -->'''

    return budget_section


def sync_goals_to_project_list(excel_file, workplan_goals):
    """
    Write annual workplan goal targets back into the Project List sheet.
    Maps each workplan activity (1.1–4.5) to the matching project row,
    writing the 2025-26 value to KPI Target 2026 (col T) and the
    Total/2030 value to KPI Target 2030 (col U).
    Opens a separate writable workbook to avoid data_only conflicts.
    """
    from openpyxl import load_workbook as _lwb
    wb_w = _lwb(excel_file)  # writable (preserves formulas)
    ws = wb_w["Project List"]

    # Build lookup: project ID → row number
    pid_rows = {}
    for r in range(4, ws.max_row + 1):
        pid = ws.cell(row=r, column=COL_ID).value
        if pid:
            pid_rows[str(pid).strip()] = r

    # Build workplan goal lookup by activity ID
    wg_by_id = {}
    for wg in workplan_goals:
        wg_by_id[wg["id"]] = wg

    updated = 0
    for act_id, wg in wg_by_id.items():
        row = pid_rows.get(act_id)
        if not row:
            continue

        goal_vals = wg.get("goal", [])
        goal_total = wg.get("goal_total", 0)
        stretch_vals = wg.get("stretch", [])
        stretch_total = wg.get("stretch_total", 0)

        # 2025-26 = first annual value (index 0)
        t2026 = goal_vals[0] if goal_vals else None
        # 2030 = total (for cumulative data, this is the last/final target)
        t2030 = goal_total

        if t2026 is not None:
            ws.cell(row=row, column=COL_KPI_G2526, value=t2026)
        if t2030:
            ws.cell(row=row, column=COL_KPI_G2930, value=t2030)
        updated += 1

    if updated:
        wb_w.save(excel_file)
        print(f"  Synced {updated} annual goals from workplan → Project List (cols T/U)")
    else:
        print("  No matching goals to sync")

    wb_w.close()


def main():
    if not os.path.exists(EXCEL_FILE):
        print(f"ERROR: Cannot find {EXCEL_FILE}")
        sys.exit(1)

    # Create a backup before reading (prevents data loss from corruption)
    backup_file = EXCEL_FILE + ".bak"
    try:
        import shutil
        shutil.copy2(EXCEL_FILE, backup_file)
    except Exception:
        pass  # non-critical

    print(f"Reading: {EXCEL_FILE}")

    # Archive current Project List notes to Update Log tab
    archive_updates_to_log(EXCEL_FILE)

    # Read all data from the Project List (single source of truth)
    wb = load_workbook(EXCEL_FILE, data_only=True)
    project_config  = read_project_config()
    print(f"  Project: {project_config['title']} ({project_config['project_id']})")

    # Scan attachments folder (SharePoint sync or local)
    ATTACHMENTS_DIR = os.path.join(
        os.path.expanduser("~"),
        "Riverside Community College District",
        "California MAP Initiative - Documents",
        "CPL Workplan Dashboard",
        "Attachments",
    )
    _LOCAL_ATTACHMENTS = os.path.join(SCRIPT_DIR, "Attachments")
    att_dir = ATTACHMENTS_DIR if os.path.isdir(ATTACHMENTS_DIR) else _LOCAL_ATTACHMENTS
    # Will scan after projects are read (need project list for subfolder creation)
    # Excel→Supabase Phase 2 (PR-4): the 34 real projects load from Supabase
    # (with daily-snapshot + Excel fallbacks). The KPI ladder is sourced from
    # workplan_goals (Phase 3 / PR-1), the 15 D.* sub-population helper rows were
    # retired as vestigial, and `excel_row` is no longer published (the Excel
    # "Update" deep-link it fed was removed in Excel-retirement P1).
    # Behavior-preserving — see kb/_test_projects_parity.py.
    projects, projects_fetched_at, projects_source = load_projects(wb)
    # Project lifecycle overlay (soft-delete: Tabled / Archived). {id: {state,
    # reason, updated_by, updated_at}}. Non-active projects are dropped from the
    # live priority surfaces (grid cards, CPL_DATA.projects → RACI / Annual
    # Report / custom reports, the Annual Workplan Goals table) and rendered in a
    # collapsed "Tabled & Archived" section instead. Never fatal — an empty
    # overlay means every project is active.
    try:
        from kb._load_projects import load_project_lifecycle as _load_lifecycle
    except ImportError:
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), "kb"))
        from _load_projects import load_project_lifecycle as _load_lifecycle
    try:
        project_lifecycle = _load_lifecycle()
    except Exception as _le:
        print(f"  Project lifecycle overlay unavailable ({_le}); all projects active.")
        project_lifecycle = {}
    # ── Activity ⇄ Project separation (Session 95, Sam 2026-07-02) ──
    # The OFFICIAL WORKPLAN layer — the 1.x–4.x sub-activities (incl. the
    # 3.1.x population breakdowns) that render Activity-metrics KPI cards —
    # is IMMUNE to the project soft-delete overlay: a project_lifecycle row
    # pointing at one of them is ignored here, so tabling/archiving a project
    # can never remove an Activity card, its RACI rows, or its Workplan Goals
    # ladder. (The 2026-07-02 mixup: 22 sub-activities were tabled as
    # "redundant project cards" and their Activity cards vanished with them.)
    # The legacy `5.x` "Strategic Initiatives" ids are REAL projects even when
    # they carry a KPI ladder (e.g. 5.1, deliberately tabled 2026-06-29), so
    # they are NOT immune and keep their grid card. Sub-activities also no
    # longer render duplicate Projects-Grid cards — see the dedup at the
    # render call. Mirror any change to this rule in project_lifecycle.js
    # activityLayerIds().
    activity_layer_ids = {
        pid for pid in derive_core_activity_ids(projects)
        if not pid.startswith("5.")
    }
    _immune = sorted(set(project_lifecycle) & activity_layer_ids)
    if _immune:
        print(f"  Project lifecycle: ignoring {len(_immune)} overlay row(s) on "
              f"activity-layer ids ({', '.join(_immune)}) — sub-activities are "
              f"immune to table/archive.")
        for _pid in _immune:
            project_lifecycle.pop(_pid, None)
    inactive_pids = set(project_lifecycle.keys())
    if inactive_pids:
        print(f"  Project lifecycle: {len(inactive_pids)} tabled/archived "
              f"({', '.join(sorted(inactive_pids))}) → excluded from live surfaces.")
    # ── Live item updates (RACI 📝 composer) fold — Sam, 2026-07-02 ──
    # The newest item_updates row per project overrides the creation-era
    # projects.latest_update BEFORE anything renders or exports, so the baked
    # card "Latest Update" lines, CPL_Data.js (→ Custom Report prompt, Annual
    # Report), and the Master/mini Word reports all carry the same current
    # update the cards show live via card_updates.js. The full newest-per-key
    # map (incl. `activity:N`) also ships as CPL_DATA.live_updates for the
    # report generators. Soft-fails to {} (sandbox egress-block / outage) —
    # creation-era updates then stand.
    try:
        from kb._load_projects import load_item_updates as _load_item_updates
    except ImportError:
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), "kb"))
        from _load_projects import load_item_updates as _load_item_updates
    try:
        live_updates = _load_item_updates()
    except Exception as _ue:
        print(f"  Live item updates unavailable ({_ue}); keeping creation-era updates.")
        live_updates = {}
    _folded = 0
    for p in projects:
        _lu = live_updates.get(f"project:{p['id']}")
        if _lu and _lu.get("body"):
            p["update"] = _lu["body"]
            p["update_date"] = _lu.get("date") or p.get("update_date", "")
            _folded += 1
    if _folded:
        print(f"  Folded {_folded} live project update(s) into card/report data.")
    config_overrides = read_config_overrides()
    update_log      = read_update_log(wb)
    budget, budget_fetched_at, budget_source = load_budget(wb)
    # Load live CCCCO scrape early so it can seed star_college_count (single
    # source of truth for the Veteran Sprint headline + sprint composite).
    live_data       = read_live_metrics()
    # Vets/JST + per-college Veteran Star (optional; degrades gracefully).
    veteran_jst     = read_veteran_jst()
    kpis            = compute_headline_kpis(projects, budget, config_overrides, live_data)

    # Build workplan goals & annual goals from Supabase (Phase 1 source-of-truth,
    # PR-4). Snapshot fallback at kb/workplan_goals_snapshot.json covers
    # Supabase outages; subtle "as of YYYY-MM-DD" stamp in the rendered tab
    # signals staleness. kpi_metric for the "Current" column still comes from
    # Excel until Phase 2 migrates project metadata.
    # Loaded BEFORE build_activity_kpis so the Activity Metrics KPI cards can
    # use Supabase Activity row labels (vs the hardcoded fallback dict).
    try:
        from kb._load_workplan_goals import load_workplan_goals_full as _load_wpg_full
    except ImportError:
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), "kb"))
        from _load_workplan_goals import load_workplan_goals_full as _load_wpg_full
    wpg_rows, wpg_assocs, wpg_fetched_at, wpg_source = _load_wpg_full()
    activities, workplan_goals, annual_goals = build_workplan_goals_from_supabase(
        wpg_rows, wpg_assocs, projects, live_data
    )
    # Per-project association records for the Dashboard project-card editor.
    # Built from the associations table directly (NOT workplan_goals, which only
    # covers 27 projects) so all 34 grid cards — incl. 5.2-5.8 — carry the
    # "Contributes to:" chip line + the shared assoc_editor.js editor anchor.
    assoc_records_by_project = build_assoc_records_by_project(wpg_assocs)

    # inactive_pids only ever contains real work-item projects now (the
    # activity-layer ids were scrubbed above — Session 95), so this filter's
    # remaining job is folding a tabled SPRINT CHILD out of the 4.1 composite.
    # Sub-activity cards themselves can no longer be dropped by the overlay.
    activity_kpis   = build_activity_kpis(
        [p for p in projects if p["id"] not in inactive_pids], activities=activities)

    # ── KPI tunable parameters ──
    # Excel-retirement P2: KPI_PARAMETERS_DEFAULTS overlaid with any
    # kb/dashboard_config.json `kpi_parameters` overrides. (Was the KPI_Config
    # sheet + the ensure_kpi_config_sheet writer — a hard .xlsx-deletion blocker,
    # now removed; the sheet only ever held the code defaults.)
    kpi_params = read_kpi_parameters()

    # Auto-create attachment subfolders for new activities/projects
    new_folders = ensure_attachment_subfolders(att_dir, projects)
    if new_folders:
        print(f"  Created {new_folders} new attachment subfolder(s)")
    attachments = scan_attachments(att_dir)
    print(f"  Attachments: {attachments['total']} files, by activity: {attachments['by_activity']}")

    now             = _now_pt().strftime("%B %d, %Y at %-I:%M %p PT")

    # ── Build custom KPI display order from column W if present ──
    # Map project IDs to headline KPI keys (module-level PID_TO_KPI_KEY — the
    # same authoritative map drives the Annual Workplan "Current" live sync).
    pid_to_kpi_key = PID_TO_KPI_KEY
    proj_map_for_order = {p["id"]: p for p in projects}
    kpi_order_pairs = []  # (order_val, kpi_key)
    for pid, kpi_key in pid_to_kpi_key.items():
        p = proj_map_for_order.get(pid)
        if p and p.get("kpi_order") is not None:
            kpi_order_pairs.append((p["kpi_order"], kpi_key))
    if kpi_order_pairs:
        # Sort by order value, then append any keys not explicitly ordered
        kpi_order_pairs.sort(key=lambda x: x[0])
        kpi_display_order = [k for _, k in kpi_order_pairs]
        default_keys = ['cumulative_students', 'eligible_units', 'transcripted_units',
                        'map_exhibits',
                        'statewide_exhibits',
                        'active_colleges', 'articulation_colleges',
                        'estimated_savings', 'veteran_sprint', 'apprenticeship_sprint', 'pathways_with_cpl']
        for dk in default_keys:
            if dk not in kpi_display_order:
                kpi_display_order.append(dk)
        print(f"  Custom KPI display order from column W: {kpi_display_order}")
    else:
        kpi_display_order = None  # use default

    # Merge live dashboard metrics (population breakdowns) if available.
    # live_data was loaded earlier so star_college_count can seed the Veteran
    # Sprint headline before compute_headline_kpis runs.
    if live_data:
        kpis = merge_live_metrics(kpis, live_data)
        print(f"Merged live metrics from {live_data.get('scraped_at', 'unknown')}")
    else:
        print("No live_metrics.json found — using Excel data only")

    # Merge MAP Exhibit metrics (credit recommendations, exhibits, CCC Collaborative)
    exhibit_data = read_exhibit_metrics()
    if exhibit_data:
        kpis = merge_exhibit_metrics(kpis, exhibit_data)
        _write_fact_sheet_metrics(kpis, exhibit_data, live_data)
        ds_list = exhibit_data.get('datasets_found', [])
        print(f"Merged exhibit metrics from {exhibit_data.get('source_file', 'unknown')} "
              f"({len(ds_list)} datasets, "
              f"{exhibit_data['total_credit_recs']:,} credit recs, "
              f"{exhibit_data['unique_exhibits']:,} exhibits, "
              f"{exhibit_data['ccc_collaborative']['adopting_colleges']} CCC Collaborative colleges)")
    else:
        print("No exhibit data found — skipping exhibit KPIs")

    # Vets vs JST on the Veteran Sprint card — real uploaded JST + reported Vets +
    # the 75% star rule, replacing the military-students proxy. Must run after
    # merge_live_metrics (which fills the {jst_credits} proxy this overwrites).
    if veteran_jst:
        apply_veteran_jst(kpis, veteran_jst)
        _sw = veteran_jst.get("statewide", {})
        print(f"Applied Vets/JST: Vets={_sw.get('vets', 0):,} JST={_sw.get('jst', 0):,} "
              f"({len(veteran_jst.get('colleges', {}))} colleges)")

    # Session 85 — Annual Workplan "Current" hybrid: now that kpis carries the
    # fully-merged live + exhibit values, drive the Current column of the
    # KPI-mapped sub-activities (PID_TO_KPI_KEY) from the live headline value so
    # the Annual Workplan table == the headline card by construction. Unmapped
    # sub-activities keep their manual Current. Must run after both merges.
    apply_live_workplan_current(annual_goals, kpis, live_data, history=_read_kpi_history())
    # S649: the tab's per-year Current onto projects[].kpi_current_<year>, which
    # the printed reports read (generate_reports.js, master_report.js).
    apply_project_current(projects, annual_goals)

    # Session 86 — wire the Activity Metrics sub-activity cards' big number to the
    # same authoritative Current (live headline KPI for the PID_TO_KPI_KEY-mapped
    # sub-activities; explicit manual workplan_goals.cur_<year> otherwise) so the
    # cards stop drifting from the headline + Annual Workplan. Mutates
    # activity_kpis in place; must run after both merges + the workplan sync and
    # before render_activity_kpis_html.
    apply_live_activity_current(activity_kpis, annual_goals, kpis, live_data)

    # Log daily snapshot and render trends + activity cards
    compute_pathways_with_cpl()
    kpi_history = log_daily_snapshot(live_data, exhibit_data)
    # Headline cards: MAP's own whole-number students and units, Applied units
    # label, change since Aug 8. After the workplan syncs above on purpose, so the
    # Annual Workplan Current keeps reading the values it read before.
    apply_headline_units(kpis, live_data, kpi_history)
    # One read of the default credit rows for the Veteran Sprint row and the College Activity card.
    dash_totals = fetch_dash_student_totals()
    apply_headline_cards(kpis, live_data, kpi_history, veteran_jst=veteran_jst, pathways=_PATHWAYS_RESULT,
                         basic_training=basic_training_course_credit(dash_totals, _now_pt().date()),
                         apprenticeship=apprenticeship_sprint_inputs(exhibit_data))
    trends_card_html   = render_kpi_history_card(kpi_history, kpi_params=kpi_params,
                                                 live_raw=(live_data or {}).get("raw"))
    college_last_activity    = exhibit_data.get("college_last_activity",    {}) if exhibit_data else {}
    college_military_students = exhibit_data.get("college_military_students", {}) if exhibit_data else {}

    # Build exhibit tables early — College Activity card needs per-college
    # exhibit counts and per-college/discipline detail to render correctly.
    exhibit_tables = build_exhibit_analysis_tables(exhibit_data) if exhibit_data else None

    activity_card_html = render_college_activity_card(
        live_data,
        last_activity=college_last_activity,
        military_students=college_military_students,
        exhibit_tables=exhibit_tables,
        kpi_params=kpi_params,
        veteran_jst=veteran_jst,
        default_credit=default_credit_by_name(dash_totals, _now_pt().date()),
        star_doors=fetch_star_doors(),
    )

    # ── Vision 2030 progress: the tab's figures, once (vision_2030_goals) ──
    # Sam, Open Asks Sheet 66 card 1: one set for both views; TBA (progress
    # None, current "TBA") until kb/dashboard_config.json sets Goals 2 and 3.
    _v2030 = {g["id"]: g for g in vision_2030_goals(kpis, config_overrides)}

    data = {
        "last_updated": now,
        "data_as_of":   now,
        # The fiscal year the workplan is in ('2026-27'): the reports print this
        # year's goal, stretch and current beside each sub-activity (S649).
        "workplan_fy":  current_workplan_year(),
        "kpis":         kpis,
        "activity_kpis": activity_kpis,
        "update_log":   update_log,
        # Newest live item_updates row per `activity:N` / `project:<id>` key
        # (RACI 📝 composer). Project-level bodies are already folded into
        # projects[].update above; the map ships whole so the Master/Custom
        # report generators can also surface ACTIVITY-level updates and stamp
        # authorship. {} when Supabase was unreachable at build time.
        "live_updates": live_updates,
        "budget":       budget,
        "vision2030": {
            "actions": [dict(a) for a in V2030_ACTIONS],
            "goals": [
                {
                    "id": "Goal 1",
                    "name": "Expand Equitable Access & Boost Student Success",
                    "target": "250,000 Californians by 2030",
                    "progress": _v2030["Goal 1"]["progress"],
                    "current": "; ".join(_v2030["Goal 1"]["lines"]),
                },
                {
                    "id": "Goal 2",
                    "name": "Build Unified, Interoperable, Student-Centered System",
                    "target": "CPL embedded in outreach, onboarding, advising",
                    "progress": _v2030["Goal 2"]["progress"],
                    "current": "; ".join(_v2030["Goal 2"]["lines"]),
                },
                {
                    "id": "Goal 3",
                    "name": "Sustainable Policies, Resources & Professional Learning",
                    "target": "Faculty-driven policies; ongoing PD; scalable tools",
                    "progress": _v2030["Goal 3"]["progress"],
                    "current": "; ".join(_v2030["Goal 3"]["lines"]) or "TBA",
                },
            ],
        },
        # Tabled/archived projects are excluded from CPL_DATA so every JS
        # consumer (RACI matrix buildItems, Annual Report, custom report
        # generator) drops them — "not mentioned in anything" (Sam, Session 84).
        # Since Session 95 inactive_pids holds only real work-item projects
        # (activity-layer ids are immune), so sub-activities always ship here.
        "projects": [p for p in projects if p["id"] not in inactive_pids],
        "workplan_goals": [g for g in workplan_goals if g.get("id") not in inactive_pids],
    }

    js_content = (
        "/*\n"
        " * CPL Initiative Dashboard -- Live Data File\n"
        " * Auto-generated by excel_to_dashboard.py on " + now + "\n"
        " * Source: CPL_Initiative_Project_List.xlsx\n"
        " *\n"
        " * Includes:\n"
        " *   - 6 headline KPIs (derived from sub-activity data)\n"
        " *   - 19 activity-level KPI cards grouped by Activity 1-4\n"
        " *   - {KPI} token substitution in project text fields\n"
        " *   - Budget data from 5-year plan\n"
        " *   - Vision 2030 alignment\n"
        " */\n\n"
        "window.CPL_DATA = " + _js_safe_json(data) + ";\n"
    )

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        f.write(js_content)

    # ── Write statewide exhibit data as separate JS for interactive card ──
    # exhibit_tables was built earlier (above the render_college_activity_card call)
    if exhibit_tables and exhibit_tables.get("statewide_adoption"):
        sw_js_path = os.path.join(SCRIPT_DIR, "statewide_data.js")
        sw_data = {
            "exhibits": exhibit_tables["statewide_adoption"],
            "analysis": {
                "by_college": exhibit_tables["by_college"],
                "by_discipline": exhibit_tables["by_discipline"],
                "by_cpl_type": exhibit_tables["by_cpl_type"],
                "by_mode_of_learning": exhibit_tables["by_mode_of_learning"],
                "collaborative_analysis": exhibit_tables["collaborative_analysis"],
                "top_exhibits": exhibit_tables["top_exhibits"],
            },
            "generated_at": exhibit_tables.get("generated_at", ""),
            "total_credit_recs": exhibit_tables.get("total_credit_recs", 0),
            # The COMPLETE two-digit CIP family list (Sam, 2026-09-24: offer every
            # sector in the filter, not only the ones present), keyed by code.
            "cip_sectors": _load_cip_families()[1],
        }
        sw_js = ("/* Statewide Exhibit Adoption Data — auto-generated */\n"
                 "window.CPL_STATEWIDE = " + json.dumps(sw_data, indent=2, ensure_ascii=False) + ";\n")
        with open(sw_js_path, "w", encoding="utf-8") as f:
            f.write(sw_js)
        print(f"  Exported statewide data to {sw_js_path} ({len(exhibit_tables['statewide_adoption'])} exhibits)")

    # ── Write the EACR prescriptive adoption layer (PR-4) ──
    # Lazy companion to statewide_data.js, keyed by unified_title: per credential,
    # the colleges that could adopt it and the likely local course each already
    # teaches (M-ID adoption_leverage ⨝ minted memberships; every college teaching
    # a course in the M-ID, no subject-spread gate, Sam 2026-12-18). Consumed by the EACR v2 "Credential view". Always written (empty global
    # if inputs are absent) so the consumer lookup is defined and a stale prior
    # file never lingers.
    pres_js_path = os.path.join(SCRIPT_DIR, "statewide_prescriptive.js")
    try:
        prescriptive = _build_statewide_prescriptive()
    except Exception as e:
        prescriptive = None
        print(f"  Prescriptive layer build failed ({e}); writing empty global")
    if prescriptive:
        n_recs = sum(p["n_colleges"] for p in prescriptive.values())
        pres_js = (
            "/* EACR prescriptive adoption layer — auto-generated. DO NOT EDIT.\n"
            "   unified_title -> {colleges:[{college, courses:[{subject,number,units}]}],\n"
            "                     n_colleges}\n"
            "   M-ID adoption_leverage joined to minted memberships: every college\n"
            "   teaching a course in the M-ID. Recs are 'likely' (lossy key). */\n"
            "window.CPL_STATEWIDE_PRESCRIPTIVE = "
            + json.dumps(prescriptive, ensure_ascii=False) + ";\n"
        )
        with open(pres_js_path, "w", encoding="utf-8") as f:
            f.write(pres_js)
        print(f"  Exported prescriptive layer to {pres_js_path} "
              f"({len(prescriptive)} credentials, {n_recs} college recs)")
    else:
        with open(pres_js_path, "w", encoding="utf-8") as f:
            f.write("/* prescriptive inputs absent — empty global */\n"
                    "window.CPL_STATEWIDE_PRESCRIPTIVE = {};\n")
        print("  Prescriptive layer: inputs absent; wrote empty global")

    # ── Build the Unified Courses tab data + xlsx export (COCI KB staging layer) ──
    try:
        export_unified_courses()
    except Exception as e:
        print(f"  Unified Courses export failed ({e}); tab will show empty")

    # ── Build the Credential Reference tab data (credential-identity layer +
    #    common-course join). Lean payload consumed by credential_reference.js. ──
    try:
        export_credential_reference()
    except Exception as e:
        print(f"  Credential Reference export failed ({e}); tab will fall back to runtime fetch")

    # ── Inject data inline AND render static HTML into the dashboard ──
    if os.path.exists(HTML_FILE):
        with open(HTML_FILE, "r", encoding="utf-8") as f:
            html = f.read()

        # ── Update dashboard title from project config ──
        proj_title = project_config.get("title", "CPL Initiative")
        proj_desc = project_config.get("description", "")
        attach_url = project_config.get("attachments_url", "")
        dash_title = f"{proj_title} &mdash; Project Dashboard"

        # Replace <title> tag + masthead <h1> with the COBI brand. Decoupled
        # from proj_title (which still names the Word reports) so the dashboard
        # masthead reads "COBI" while the project keeps its own title elsewhere.
        # cobi_brand.js layers the runtime brand touches (the Alpha chip + the
        # alpha-testing notice) on top of this, static and regen-proof.
        import re
        # "(Alpha)" rides in the <title>/og:title on purpose: a COBI link
        # pasted into Teams/Slack unfurls as its title, so the "still in
        # testing" signal has to travel WITH the link, not only on-page.
        COBI_TITLE = "COBI (Alpha)"
        html = re.sub(r'<title>[^<]*</title>', "<title>" + COBI_TITLE + "</title>", html)
        html = re.sub(r'<meta property="og:title" content="[^"]*"',
                      '<meta property="og:title" content="' + COBI_TITLE + '"', html)
        # Replace <h1> in header
        html = re.sub(
            r'<h1>[^<]*</h1>',
            '<h1>COBI</h1>',
            html,
            count=1
        )
        # Remove any previously injected description/attachment block
        PROJ_INFO_START = '<!-- PROJ-INFO-START -->'
        PROJ_INFO_END = '<!-- PROJ-INFO-END -->'
        pi_start = html.find(PROJ_INFO_START)
        pi_end = html.find(PROJ_INFO_END)
        if pi_start != -1 and pi_end != -1:
            # Also consume the leading whitespace inserted before the block so a
            # blank indented line doesn't accrete on each regen (audit IDEM-2).
            ws = pi_start
            while ws > 0 and html[ws - 1] in ' \t\n':
                ws -= 1
            html = html[:ws] + html[pi_end + len(PROJ_INFO_END):]

        # Build description (collapsible, default collapsed) + See Attachments block
        proj_info_parts = [PROJ_INFO_START]
        if proj_desc:
            # Use full description in a collapsible <details> element
            escaped_desc = proj_desc.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            proj_info_parts.append(
                f'<details class="project-description" style="max-width:800px;margin:0.4rem auto 0;'
                f'cursor:pointer;">'
                f'<summary style="font-size:0.82rem;color:var(--light-blue);font-weight:600;'
                f'list-style:none;display:inline-flex;align-items:center;gap:0.3rem;">'
                f'<span class="desc-arrow" style="width:0;height:0;border-top:3.5px solid transparent;border-bottom:3.5px solid transparent;border-left:4px solid currentColor;transition:transform 0.2s;flex:none;"></span>'
                f' Project Description</summary>'
                f'<div style="font-size:0.82rem;color:#ccc;line-height:1.5;'
                f'margin-top:0.4rem;padding:0.5rem 0.8rem;'
                f'border-left:2px solid rgba(125,161,212,0.3);text-align:left;">'
                f'{escaped_desc}</div></details>'
                f'<style>.project-description[open] .desc-arrow{{transform:rotate(90deg);}}</style>')
        att_count = attachments.get("total", 0)
        badge_html = (f' <span style="background:var(--gold-accent);color:var(--on-mustard);font-size:0.65rem;'
                      f'font-weight:700;padding:1px 6px;border-radius:8px;margin-left:4px;">'
                      f'{att_count}</span>') if att_count > 0 else ''
        proj_info_parts.append(
            f'<div style="margin-top:0.5rem;">'
            f'<a href="#" class="attach-btn" target="_blank" '
            f'style="display:inline-flex;align-items:center;gap:0.3rem;'
            f'font-size:0.82rem;color:#fff;text-decoration:none;font-weight:600;'
            f'padding:6px 14px;border:1px solid rgba(255,255,255,0.3);border-radius:4px;'
            f'background:rgba(255,255,255,0.1);cursor:pointer;transition:background 0.2s;"'
            f' onmouseover="this.style.background=\'rgba(255,255,255,0.2)\'"'
            f' onmouseout="this.style.background=\'rgba(255,255,255,0.1)\'"'
            f' title="Open SharePoint folder — use Upload or drag &amp; drop to add files">'
            f'See Attachments{badge_html}</a></div>')
        # KB Cheat Sheet button — opens the static #kbcs-overlay modal (defined before </body>).
        # Plain string (no interpolation) so the hand-maintained HTML mirror stays byte-identical.
        proj_info_parts.append(
            '<div style="margin-top:0.5rem;"><button type="button" class="attach-btn" '
            'onclick="kbcsOpen()" '
            'style="display:inline-flex;align-items:center;gap:0.3rem;font-size:0.82rem;'
            'color:#fff;text-decoration:none;font-weight:600;padding:6px 14px;'
            'border:1px solid rgba(255,255,255,0.3);border-radius:4px;'
            'background:rgba(255,255,255,0.1);cursor:pointer;transition:background 0.2s;" '
            'onmouseover="this.style.background=\'rgba(255,255,255,0.2)\'" '
            'onmouseout="this.style.background=\'rgba(255,255,255,0.1)\'" '
            'title="How to use Claude Code with the CPL Knowledge Base">'
            'Claude + KB Cheat Sheet</button></div>')
        proj_info_parts.append(PROJ_INFO_END)
        proj_info_html = '\n        '.join(proj_info_parts)

        # Insert after the subtitle div
        subtitle_end = html.find('</div>', html.find('class="subtitle"'))
        if subtitle_end != -1:
            insert_pos = subtitle_end + len('</div>')
            html = html[:insert_pos] + '\n        ' + proj_info_html + html[insert_pos:]

        print("  Updated dashboard title: " + COBI_TITLE)

        # ── Inject attachments URL from Excel config into JS global ──
        att_script_marker = '<script src="dashboard_filters.js">'
        att_script_pos = html.find(att_script_marker)
        if att_script_pos != -1 and attach_url:
            escaped_url = attach_url.replace("'", "\\'")
            inject_js = f"<script>window.CPL_ATTACHMENTS_URL='{escaped_url}';</script>\n    "
            # Remove any previously injected CPL_ATTACHMENTS_URL script
            old_marker = "<script>window.CPL_ATTACHMENTS_URL="
            old_pos = html.find(old_marker)
            if old_pos != -1:
                old_end = html.find("</script>", old_pos) + len("</script>")
                html = html[:old_pos] + html[old_end:].lstrip()
                att_script_pos = html.find(att_script_marker)
            html = html[:att_script_pos] + inject_js + html[att_script_pos:]
            print(f"  Injected attachments URL from Excel config")

        # ── Inject CPL Knowledge Base excerpt for the College Custom Report generator ──
        try:
            kb_text = fetch_cpl_kb()
        except Exception as e:
            print(f"  KB fetch failed entirely ({e}); proceeding without window.CPL_KB")
            kb_text = ""
        # Remove any previously injected CPL_KB script
        kb_start_marker = "<script>window.CPL_KB="
        kb_old_pos = html.find(kb_start_marker)
        if kb_old_pos != -1:
            kb_old_end = html.find("</script>", kb_old_pos) + len("</script>")
            html = html[:kb_old_pos] + html[kb_old_end:].lstrip()
        if kb_text:
            kb_anchor = '<script src="dashboard_filters.js">'
            kb_anchor_pos = html.find(kb_anchor)
            if kb_anchor_pos != -1:
                kb_json = _js_safe_json(kb_text)  # hardened against </script> breakout (audit SEC-4)
                kb_inject = f"<script>window.CPL_KB={kb_json};</script>\n    "
                html = html[:kb_anchor_pos] + kb_inject + html[kb_anchor_pos:]
                print(f"  Injected CPL KB excerpt ({len(kb_text):,} chars) from {CPL_KB_REPO}")

        # ── Strip the deprecated EAGER data <script> tags (perf) ──
        # These heavy per-tab data payloads (~17 MB total) were formerly eager
        # <script src> tags loaded at page boot, freezing the main thread before
        # the default Dashboard tab was even interactive. They are now LAZY-loaded
        # on first activation of their owning tab (CCR/EACR/CER) via tabs.js
        # loadScript + each consumer's CPL_TABS.onActivate boot. Strip any stale
        # eager tag so regenerating an older HTML drops it (idempotent / self-heal).
        for stale_tag in (
            '<script src="statewide_data.js"></script>',
            '<script src="statewide_prescriptive.js"></script>',
            '<script src="unified_courses_data.js"></script>',
            '<script src="credential_reference_data.js"></script>',
        ):
            html = html.replace('    ' + stale_tag + '\n', '')

        # ── Inject statewide interactive scripts (college_lookup, consumers) ──
        # NOTE: the heavy *_data.js payloads are intentionally NOT in this list —
        # they're lazy-loaded per tab (see the stale-tag strip above). Only the
        # CONSUMER scripts are eager so they can register their onActivate boots.
        sw_scripts = [
            '<script src="docx.min.js"></script>',
            '<script src="college_lookup.js"></script>',
            '<script src="statewide_interactive.js"></script>',
            '<script src="college_report_generator.js"></script>',
            '<script src="unified_courses.js"></script>',
        ]
        # Remove any existing statewide script tags first to guarantee correct order
        for sw_tag in sw_scripts:
            html = html.replace('    ' + sw_tag + '\n', '')
        # Insert all in order before </body>
        body_end = html.rfind('</body>')
        if body_end == -1:
            body_end = len(html)
        block = ''.join('    ' + t + '\n' for t in sw_scripts)
        html = html[:body_end] + block + html[body_end:]
        print("  Ensured statewide interactive script tags present (consumers eager; data lazy)")

        START_MARKER = "<!-- DATA-START"
        END_MARKER   = "<!-- DATA-END -->"
        i_start = html.find(START_MARKER)
        i_end   = html.find(END_MARKER)

        # ── Self-heal: if DATA-END is missing (file truncated), rebuild from DATA-START ──
        if i_start != -1 and i_end == -1:
            print("  DATA-END marker missing (file truncated) — rebuilding from DATA-START")
            html = html[:i_start]  # discard everything from DATA-START onwards
            # Re-add both markers with minimal content (will be replaced below)
            html += "<!-- DATA-START (auto-replaced by excel_to_dashboard.py — do not edit manually) -->\n"
            html += "    <!-- DATA-END -->\n</body>\n</html>\n"
            i_start = html.find(START_MARKER)
            i_end = html.find(END_MARKER)

        if i_start != -1 and i_end != -1:
            # ── Filter JS is now in external file dashboard_filters.js ──
            # (loaded via <script src="dashboard_filters.js"> in the HTML template)
            # No injection needed — just clean up any old FILTER-JS blocks
            FILTER_START = "<!-- FILTER-JS-START -->"
            FILTER_END   = "<!-- FILTER-JS-END -->"
            fj_start = html.find(FILTER_START)
            fj_end = html.find(FILTER_END)
            if fj_start != -1 and fj_end != -1:
                html = html[:fj_start] + html[fj_end + len(FILTER_END):]
                print("  Removed old inline FILTER-JS block (now external file)")

            # ── Inject data inline (DATA-START block — bottom of file, OK if truncated) ──
            inline_block = (
                "<!-- DATA-START (auto-replaced by excel_to_dashboard.py — do not edit manually) -->\n"
                "    <script>\n"
                "    window.CPL_DATA = " + _js_safe_json(data) + ";\n"
                "    </script>\n"
                "    "
            )
            html = html[:i_start] + inline_block + html[i_end:]

            # ── Replace the KPI Summary Cards section with fully rendered static HTML ──
            # End-anchor is the permanent "Dashboard Sections End" SENTINEL that
            # stays in the Dashboard tab. (The Workplan Activities & Projects
            # section moved to its own #tab-activities-projects pane 2026-05-31;
            # its marker travels with it, so KPI/Analytics ops anchor on this
            # sentinel instead — see docs/kb-notes/playbook-move-generated-section-to-tab.md.)
            outer_proj_marker = '<!-- ═══ Dashboard Sections End ═══ -->'
            kpi_section_start = html.find('<!-- KPI Summary Cards -->')
            kpi_section_end = html.find(outer_proj_marker)
            if kpi_section_start != -1 and kpi_section_end != -1:
                kpi_cards_html = render_kpi_section_html(kpis, kpi_display_order, kpi_params=kpi_params)
                # Format the live-scrape timestamp as Pacific Time for the section header.
                kpi_scraped_label = "—"
                _scraped_iso = (live_data or {}).get("scraped_at", "") if live_data else ""
                if _scraped_iso:
                    try:
                        _dt = datetime.fromisoformat(_scraped_iso.replace("Z", "+00:00"))
                        _pt = _dt.astimezone(_PT).replace(tzinfo=None)
                        kpi_scraped_label = _pt.strftime("%b %-d, %Y · %-I:%M %p PT")
                    except Exception:
                        kpi_scraped_label = _scraped_iso[:16].replace("T", " ") + " UTC"
                new_kpi_section = (
                    '<!-- KPI Summary Cards -->\n'
                    '    <div class="kpi-section-wrapper" id="kpiSectionWrapper">\n'
                    '        <div class="kpi-section-header" onclick="(function(){var w=document.getElementById(\'kpiSectionWrapper\');w.classList.toggle(\'collapsed\');})()"> \n'
                    '            <span class="kpi-section-title">KPI Metrics</span>\n'
                    f'            <span class="kpi-section-updated">Live data refreshed {kpi_scraped_label}</span>\n'
                    '            <span class="kpi-toggle-arrow">&#9650;</span>\n'
                    '        </div>\n'
                    '    <div class="kpi-section">\n'
                    + kpi_cards_html
                    + trends_card_html
                    + activity_card_html +
                    '    </div>\n'
                    '    </div>\n\n    '
                )
                html = html[:kpi_section_start] + new_kpi_section + html[kpi_section_end:]
                print("  Rendered static KPI cards with breakdowns")

            # ── Inject CPL Analytics section (collapsible — replaces old toggle button + cards) ──
            # exhibit_tables was built earlier during College Activity rendering.
            # Strip any pre-existing copy first so repeat runs don't accumulate.
            import re as _re
            # The "CPL Workplan Progress — Path to 2030" trajectory charts render
            # at the BOTTOM of the CPL Analytics body (moved from the Workplan
            # Activity Metrics section Session 95; top → bottom per Sam,
            # 2026-07-02: "near the bottom"). Built here because the analytics
            # injection below consumes them.
            _current_students = kpis.get("cumulative_students", {}).get("value", "43,321")
            _bd_list = kpis.get("cumulative_students", {}).get("breakdowns", [])
            _sub_pops = {}
            for _bd in _bd_list:
                _lbl = _bd.get("label", "").lower()
                if "military" in _lbl:
                    _sub_pops["military"] = _bd.get("value", "")
                elif "workforce" in _lbl or "other" in _lbl:
                    _sub_pops["workforce"] = _bd.get("value", "")
                elif "apprentice" in _lbl:
                    _sub_pops["apprentice"] = _bd.get("value", "")
            workplan_charts_html = render_workplan_charts_html(
                _current_students, _sub_pops, workplan_goals, config_overrides,
            )
            html = _re.sub(
                r'<div style="text-align:center;"><button class="exhibit-toggle-btn".*?</button></div>\s*',
                '', html, flags=_re.DOTALL,
            )
            # Strip patterns end-anchor on the Dashboard-Sections-End sentinel so
            # the analytics block is bounded without touching anything past it.
            html = _re.sub(
                r'<!-- ═══ MAP Articulation Analysis Section ═══ -->.*?(?=<!-- ═══ Dashboard Sections End ═══ -->)',
                '', html, flags=_re.DOTALL,
            )
            html = _re.sub(
                r'<!-- ═══ CPL Analytics Section ═══ -->.*?(?=<!-- ═══ Dashboard Sections End ═══ -->)',
                '', html, flags=_re.DOTALL,
            )
            if exhibit_tables:
                exhibit_html = render_exhibit_analysis_html(
                    exhibit_tables, kpi_params=kpi_params, xlsx_export_dir="exports",
                    extra_bottom_html=workplan_charts_html,
                )
                # Insert BEFORE the sentinel so Analytics stays in the Dashboard
                # tab, after KPI Metrics and before the teaser cards.
                outer_pos = html.find('<!-- ═══ Dashboard Sections End ═══ -->')
                if outer_pos != -1:
                    html = html[:outer_pos] + exhibit_html + '\n    ' + html[outer_pos:]
                    print(f"  Injected CPL Analytics section (+ Workplan Progress charts at bottom; "
                          f"{len(exhibit_tables['by_college'])} college cards, "
                          f"{len(exhibit_tables['top_exhibits'])} top exhibits, "
                          f"{len(exhibit_tables.get('articulations_by_course', []))} unified-course articulation rows, "
                          f"7 xlsx exports written to exports/)")

                # Inject CSS before closing </style> tag (idempotent — strips any
                # previously injected copies so repeat runs don't accumulate duplicates).
                # Both the current marker block AND a legacy "MAP Exhibit
                # Analysis Cards" block (renamed 2026-05-18) need to be
                # stripped so the static template never accumulates copies.
                import re as _re
                # Strip from the start marker to the explicit END marker so the
                # WHOLE block is removed before re-injection. (Previously the
                # tail anchor was `.sw-rec-course {…}`, the last rule when the
                # guard was written — but rules appended after it, the PR-5
                # `.proj-*` editor block and the association-editor block,
                # escaped the strip and ACCUMULATED on repeat runs. The end
                # marker makes the guard durable against future additions.)
                end_marker = r'/\* ═══ End MAP Articulation Analysis Cards ═══ \*/'
                pattern = _re.compile(
                    r'\n?/\* ═══ MAP Articulation Analysis Cards ═══ \*/.*?'
                    + end_marker + r'\n?',
                    _re.DOTALL,
                )
                # Back-compat one-time transition: a copy injected BEFORE this
                # end marker existed has no end marker. Its tail is the PR-5
                # `.proj-*` editor block, whose last rule is
                # `.proj-btn-submit:disabled {…}` (the string's last line on
                # origin/main). Anchor the legacy strip there so the trailing
                # `.proj-*` rules are removed too — anchoring at `.sw-rec-course`
                # (the original guard) would orphan them and they'd accumulate.
                if not _re.search(end_marker, html):
                    legacy_no_end = _re.compile(
                        r'\n?/\* ═══ MAP Articulation Analysis Cards ═══ \*/.*?'
                        r'\.proj-btn-submit:disabled \{[^}]*\}\n?',
                        _re.DOTALL,
                    )
                    html = legacy_no_end.sub('', html)
                else:
                    html = pattern.sub('', html)
                legacy_pattern = _re.compile(
                    r'\n?/\* ═══ MAP Exhibit Analysis Cards ═══ \*/.*?\.exhibit-toggle-btn:hover \{[^}]*\}\n?',
                    _re.DOTALL,
                )
                html = legacy_pattern.sub('', html)

                # Also strip any prior copy of ALGO_DETAILS_CSS so it doesn't
                # accumulate on repeat runs.
                ALGO_CSS_MARKER = '/* ═══ Collapsible Algorithm Descriptions ═══ */'
                if ALGO_CSS_MARKER in html:
                    import re as _re
                    # Strip the new-form block (start marker .. End marker) first, then
                    # any pre-Session-26 residue (start .. last .algo-meta rule), so the
                    # marker-hardening transition can't leave two copies (audit IDEM-5).
                    html = _re.compile(
                        r'\n?/\* ═══ Collapsible Algorithm Descriptions ═══ \*/.*?'
                        r'/\* ═══ End Collapsible Algorithm Descriptions ═══ \*/\n?',
                        _re.DOTALL,
                    ).sub('', html)
                    html = _re.compile(
                        r'\n?/\* ═══ Collapsible Algorithm Descriptions ═══ \*/.*?'
                        r'\.algo-details \.algo-meta \{[^}]*\}\n?',
                        _re.DOTALL,
                    ).sub('', html)

                style_end = html.find('</style>')
                if style_end != -1:
                    html = (html[:style_end]
                            + '\n' + EXHIBIT_ANALYSIS_CSS
                            + '\n' + ALGO_DETAILS_CSS
                            + '\n' + html[style_end:])

            # ── Workplan Activity Metrics: relocate above the Filter Bar and
            # wrap in the same collapsible chrome used by KPI Metrics. ──
            # First, remove any existing copy (old position between Filter Bar
            # and Projects Grid, or a previously-wrapped copy above the Filter
            # Bar) so the section never duplicates.
            import re as _re
            # Strip the legacy in-grid placement.
            html = _re.sub(
                r'<div class="activity-kpi-section" id="activityKpiSection">.*?</div>\s*(?=<!-- Projects Grid -->)',
                '', html, flags=_re.DOTALL,
            )
            # Strip any prior wrapped copy (this generator's own previous output).
            html = _re.sub(
                r'<!-- ═══ Workplan Activity Metrics Section ═══ -->.*?(?=<!-- Filter Bar -->)',
                '', html, flags=_re.DOTALL,
            )
            act_html = render_activity_kpis_html(activity_kpis, annual_goals, update_log, attachments=attachments)
            # The "CPL Workplan Progress — Path to 2030" trajectory charts no
            # longer render here — they MOVED to the top of the CPL Analytics
            # body on the Dashboard tab (Sam, 2026-07-02 Session 95; built +
            # injected at the CPL Analytics block above). The bounded strip
            # regex over this section removes the previously-baked copy.
            # Activity Metrics is now a subsection inside the outer
            # "Workplan Activities & Projects" wrapper (defined in the static
            # template), so it no longer has its own kpi-section-wrapper /
            # header — one collapse toggles activities, filters, and projects
            # together.
            new_act_section = (
                '<!-- ═══ Workplan Activity Metrics Section ═══ -->\n'
                '        <div class="activity-kpi-body">\n'
                '            <div class="activity-kpi-section" id="activityKpiSection">\n'
                + act_html +
                '            </div>\n'
                '        </div>\n\n        '
            )
            filter_marker = '<!-- Filter Bar -->'
            filter_pos = html.find(filter_marker)
            if filter_pos != -1:
                html = html[:filter_pos] + new_act_section + html[filter_pos:]
                print(f"  Rendered Workplan Activity Metrics ({sum(len(g['kpis']) for g in activity_kpis)} sub-activities, inside Workplan Activities & Projects)")

            # ── Inject the Annual Workplan Goals section before Projects Grid ──
            workplan_goals_html = render_workplan_goals_html(
                [g for g in workplan_goals if g.get("id") not in inactive_pids],
                data_source_stamp=wpg_fetched_at,
                activities=activities,
            )
            if workplan_goals_html:
                # Insert before the Projects Grid marker
                wg_marker = '<!-- Projects Grid -->'
                wg_pos = html.find(wg_marker)
                if wg_pos != -1:
                    # Add a section marker for future updates
                    wrapped = ('<!-- Annual Workplan Goals -->\n'
                               + workplan_goals_html
                               + '        <!-- End Annual Workplan Goals -->')
                    # Check if there's already an Annual Workplan Goals section to replace
                    awg_start = html.find('<!-- Annual Workplan Goals -->')
                    awg_end = html.find('<!-- End Annual Workplan Goals -->')
                    if awg_start != -1 and awg_end != -1:
                        # lstrip the remainder + re-add a fixed trailer so leading
                        # spaces don't accrete into a mega-line each regen (audit IDEM-4).
                        rest = html[awg_end + len('<!-- End Annual Workplan Goals -->'):]
                        html = html[:awg_start] + wrapped + '\n\n        ' + rest.lstrip()
                        print(f"  Replaced Annual Workplan Goals section ({len(workplan_goals)} activities)")
                    else:
                        html = html[:wg_pos] + wrapped + '\n\n        ' + html[wg_pos:]
                        print(f"  Injected Annual Workplan Goals section ({len(workplan_goals)} activities)")

            # ── Replace the Projects Grid with fully rendered static HTML ──
            # Use <!-- End Projects Grid --> as the inner-boundary marker so
            # the surrounding tab-pane wrappers (added in Phase D) survive
            # repeated runs. Fall back to <!-- Budget Section --> on a fresh
            # template that doesn't yet have the End marker.
            proj_grid_start = html.find('<!-- Projects Grid -->')
            proj_grid_end = html.find('<!-- End Projects Grid -->')
            if proj_grid_end != -1:
                proj_grid_end_consumes = proj_grid_end + len('<!-- End Projects Grid -->')
                # Swallow the trailing blank-line run after the old End marker.
                # new_proj_section ends with its own '\n', so leaving the old
                # newline in the remainder accreted +1 blank line per run (198
                # had piled up since the tab move). Consuming the whole run and
                # re-adding one newline is byte-stable across repeat runs.
                _ws = re.match(r'(?:[ \t]*\r?\n)+', html[proj_grid_end_consumes:])
                if _ws:
                    proj_grid_end_consumes += _ws.end()
            else:
                proj_grid_end = html.find('<!-- Budget Section -->')
                proj_grid_end_consumes = proj_grid_end
            if proj_grid_start != -1 and proj_grid_end != -1:
                # Activities reorg (2026-07-21, Option B): the separate "Projects
                # (N)" grid is DISSOLVED — every active project now nests under
                # its parent Activity in the activity-kpi section above. This
                # region keeps only the collapsed "Tabled & Archived" ledger
                # (held-out/tabled records like 5.1 AI-Ready California), a
                # sibling the Activities filters ignore. The markers are kept so
                # re-injection stays idempotent.
                inactive_projects = [
                    p for p in projects
                    if p["id"] in inactive_pids and not p["id"].startswith("D.")
                ]
                tabled_archived_html = render_tabled_archived_section(
                    inactive_projects, project_lifecycle
                )
                new_proj_section = (
                    '<!-- Projects Grid -->\n'
                    + tabled_archived_html +
                    '        <!-- End Projects Grid -->\n'
                )
                html = html[:proj_grid_start] + new_proj_section + html[proj_grid_end_consumes:]
                print(f"  Projects grid dissolved into Activities (Option B); kept "
                      f"{len(inactive_projects)} tabled/archived record(s).")

            # ── Teaser cards on the Dashboard tab linking to the other tabs ──
            # Replace the static placeholder; idempotent because the placeholder
            # is wrapped in delimiting comments and stays in the template.
            # The Implementation Funding teaser pulls its headline numbers from
            # the committed cpl_funding_data.js (static asset, built by
            # funding/_build_funding_data.py); number-free fallback if absent.
            funding_teaser_p = (
                "One-time implementation funding pools, the year-specific funding "
                "priorities, and each college's potential allocation."
            )
            try:
                with open('cpl_funding_data.js', 'r', encoding='utf-8') as _ff:
                    _fm = json.loads(_ff.read().split('window.CPL_FUNDING = ', 1)[1].rstrip().rstrip(';'))
                funding_teaser_p = (
                    f"${_fm['pool']['college_funding_before_feeder'] / 1e6:.1f}M in one-time CPL "
                    f"implementation funding — a selectable multi-year window, year-specific funding "
                    f"priorities, a noncredit-feeder carve-out, and potential allocations for "
                    f"{len(_fm['colleges'])} colleges."
                )
            except Exception:
                pass
            teaser_html = (
                '<!-- Teaser cards (auto-generated, do not edit manually) -->\n'
                '        <div class="tab-teaser-grid">\n'
                f'            <div class="tab-teaser-card">\n'
                f'                <h3>Annual Workplan Goals</h3>\n'
                f'                <p>Year-by-year targets and stretch goals tracked across {len(workplan_goals)} sub-activities, with current progress and pacing toward 2030.</p>\n'
                f'                <a class="tab-teaser-link" href="#workplan-goals">View Workplan Goals →</a>\n'
                f'            </div>\n'
                f'            <div class="tab-teaser-card">\n'
                f'                <h3>Budget</h3>\n'
                f'                <p>CPL 5-year funding plan, expenditure detail, personnel, and category roll-ups including AB 123 and ESS 25-82 allocations.</p>\n'
                f'                <a class="tab-teaser-link" href="#budget">View Budget →</a>\n'
                f'            </div>\n'
                f'            <div class="tab-teaser-card">\n'
                f'                <h3>Implementation Funding</h3>\n'
                f'                <p>{funding_teaser_p}</p>\n'
                f'                <a class="tab-teaser-link" href="#implementation-funding">View Implementation Funding →</a>\n'
                f'            </div>\n'
                f'            <div class="tab-teaser-card">\n'
                f'                <h3>Vision 2030 Alignment</h3>\n'
                f'                <p>CPL Initiative alignment with Vision 2030 Actions 1a &amp; 5, and the three CPL system goals — with live progress against each.</p>\n'
                f'                <a class="tab-teaser-link" href="#vision-2030">View Vision 2030 →</a>\n'
                f'            </div>\n'
                '        </div>\n'
                '        <!-- End Teaser cards -->\n'
            )
            # Replace either the bare placeholder (first run) or an existing teaser block (later runs).
            import re as _re
            placeholder_pattern = _re.compile(
                r'<!-- TEASER_CARDS_PLACEHOLDER[^>]*-->|'
                r'<!-- Teaser cards \(auto-generated, do not edit manually\) -->.*?<!-- End Teaser cards -->',
                _re.DOTALL,
            )
            html, n_sub = placeholder_pattern.subn(teaser_html.rstrip(), html, count=1)
            if n_sub:
                print("  Injected Dashboard tab teaser cards")

            # ── Render and inject the Budget section ──
            budget_section_start = html.find('<!-- Budget Section -->')
            budget_section_end = html.find('<!-- End Budget Section -->')
            budget_html = render_budget_html(budget, data_source_stamp=budget_fetched_at)

            if budget_section_start != -1 and budget_section_end != -1:
                # Replace existing rendered budget section
                html = html[:budget_section_start] + budget_html + html[budget_section_end + len('<!-- End Budget Section -->'):]
                print("  Injected Budget section")
            elif budget_section_start != -1:
                # First run: replace old static budget through Vision 2030 marker
                v2030_marker = html.find('<!-- Vision 2030 Section -->', budget_section_start)
                if v2030_marker != -1:
                    html = html[:budget_section_start] + budget_html + '\n\n        ' + html[v2030_marker:]
                else:
                    html = html[:budget_section_start] + budget_html + html[budget_section_start:]
                print("  Injected Budget section")

            # ── Populate the Lead filter dropdown with unique leads ──
            # Full-replace the select contents every run (Session 97). The old
            # regex only matched an EMPTY select, so the options were frozen at
            # whatever run first populated them — a lead change never surfaced.
            leads = sorted(set(p.get("lead", "") for p in projects if p.get("lead") and not p["id"].startswith("D.")))
            lead_options = '<option value="">All</option>\n'
            for lead in leads:
                lead_options += f'                <option value="{lead}">{lead}</option>\n'
            html = re.sub(
                r'<select id="filterLead">.*?</select>',
                '<select id="filterLead">\n                ' + lead_options + '            </select>',
                html,
                flags=re.DOTALL,
            )

            # ── Update the last-updated timestamp ──
            html = re.sub(
                # "Dashboard last updated" (COBIx on the Kinesiology doubt page, 2026-12-02): the stamp is the
                # dashboard's publish time, not any one tab's data date. The pattern still matches the old label.
                r'(<div class="last-updated">)(?:Dashboard last updated|Last Updated):.*?(</div>)',
                r'\1Dashboard last updated: ' + data["last_updated"] + r'\2',
                html
            )

            # ── Inject Refresh Data button below the last-updated div ──
            # The click lives in cobi_refresh.js (static, both HTMLs load it): it sends the
            # reader's credential (reviewer bearer or team phrase) and the worker verifies it.
            # No secret rides in the page any more (SEC-3; COBIx round 1 item 2, 2026-11-05).
            refresh_btn = (
                '<button id="refreshBtn" class="cobi-util-link" '
                'title="Re-scrape live MAP data and regenerate the dashboard now" '
                'onclick="cobiTriggerRefresh(this)">'
                'Manually Refresh COBI</button>'
            )
            # Remove any existing refresh button first, then insert after last-updated.
            # Consume the leading newline+indent too, else a blank indented line
            # accretes on every regen (idempotency — Session 26 audit IDEM-1).
            html = re.sub(r'\n\s*<button id="refreshBtn".*?</button>', '', html)
            html = html.replace(
                '<div class="last-updated">Dashboard last updated: ' + data["last_updated"] + '</div>',
                '<div class="last-updated">Dashboard last updated: ' + data["last_updated"] + '</div>\n        ' + refresh_btn
            )

            # ── Update footer date ──
            html = re.sub(
                r'(<span id="footerDate">).*?(</span>)',
                r'\1' + data["last_updated"] + r'\2',
                html
            )

            # ── Inject Annual Workplan Goals table ──
            # Replace in place between the existing markers so the section
            # stays inside whatever wrapper it's nested in (since Phase D
            # that's the workplan-goals tab pane). Falls back to inserting
            # before Vision 2030 Section only on a fresh template.
            if annual_goals:
                goals_table_html = render_annual_goals_table_html(
                    [g for g in annual_goals if g.get("id") not in inactive_pids],
                    activities=activities)
                ag_start = html.find('<!-- Annual Workplan Goals -->')
                ag_end = html.find('<!-- End Annual Workplan Goals -->')
                if ag_start != -1 and ag_end != -1:
                    wrapped = '<!-- Annual Workplan Goals -->\n' + goals_table_html + '        <!-- End Annual Workplan Goals -->'
                    # lstrip remainder + fixed trailer so spaces don't accrete (audit IDEM-4)
                    rest = html[ag_end + len('<!-- End Annual Workplan Goals -->'):]
                    html = html[:ag_start] + wrapped + '\n\n        ' + rest.lstrip()
                    print(f"  Rendered Annual Workplan Goals table ({len(annual_goals)} rows)")
                else:
                    # Fresh template: insert before Vision 2030 Section
                    v2030_insert = html.find('<!-- Vision 2030 Section -->')
                    if v2030_insert == -1:
                        v2030_insert = html.find('<!-- DATA-START')
                    if v2030_insert != -1:
                        wrapped = '<!-- Annual Workplan Goals -->\n' + goals_table_html + '        <!-- End Annual Workplan Goals -->\n\n        '
                        html = html[:v2030_insert] + wrapped + html[v2030_insert:]
                        print(f"  Rendered Annual Workplan Goals table ({len(annual_goals)} rows, first-run insert)")

            # ── AWG "Projects" section — REMOVED (Activities reorg 2026-07-21,
            # Option B). The Annual Workplan Goals tab no longer carries a
            # separate "Projects" table; the official sub-activities stay in the
            # ladder table above and the full work-item tree nests under the
            # Activities tab. If a prior template still has the section, collapse
            # it in place (keep the paired markers, empty, so any future
            # re-injection stays idempotent).
            _AWGP_S = '<!-- AWG Projects Section -->'
            _AWGP_E = '<!-- End AWG Projects Section -->'
            aps = html.find(_AWGP_S)
            ape = html.find(_AWGP_E)
            if aps != -1 and ape != -1:
                html = html[:aps + len(_AWGP_S)] + '\n        ' + html[ape:]
                print("  AWG Projects section removed (Option B — dissolved into the Activities tab).")

            # ── Rebuild the Vision 2030 section with updated goal data ──
            # End boundary is <!-- End Vision 2030 Section --> (added Phase D)
            # so the surrounding tab-pane wrappers survive repeat runs.
            # Falls back to <!-- DATA-START --> on a fresh template.
            v2030_start = html.find('<!-- Vision 2030 Section -->')
            v2030_end = html.find('<!-- End Vision 2030 Section -->')
            if v2030_end != -1:
                v2030_end_consumes = v2030_end + len('<!-- End Vision 2030 Section -->')
                # Swallow trailing whitespace after the End marker so blank indented
                # lines don't accrete before DATA-START on each regen (audit IDEM-3).
                while v2030_end_consumes < len(html) and html[v2030_end_consumes] in ' \t\n':
                    v2030_end_consumes += 1
            else:
                v2030_end = html.find('<!-- DATA-START')
                v2030_end_consumes = v2030_end
            data_start_marker = v2030_end  # back-compat var name kept for the next block
            if v2030_start != -1 and v2030_end != -1:
                # Live KPI data drives the progress figures (render_vision_2030_html).
                html = html[:v2030_start] + render_vision_2030_html(kpis, config_overrides) + html[v2030_end_consumes:]
                print("  Rebuilt Vision 2030 section with updated CPL Goal data")

            # ── Remove the old standalone applyFilters script block if present ──
            # (now injected via DATA-START block instead)
            old_filter_start = html.find('// ── Filter & Search for Project Cards ──')
            if old_filter_start != -1:
                # Find the <script> tag before it and </script> tag after
                script_open = html.rfind('<script>', 0, old_filter_start)
                script_close = html.find('</script>', old_filter_start)
                if script_open != -1 and script_close != -1:
                    html = html[:script_open] + html[script_close + len('</script>'):]
                    print("  Removed old standalone applyFilters script block")

            # ── Ensure proper closing tags (survives Cowork sync truncation) ──
            closing_tags = "\n</body>\n</html>\n"
            # Strip any existing closing tags to avoid duplicates
            html = html.rstrip()
            for tag in ['</html>', '</body>']:
                if html.endswith(tag):
                    html = html[:html.rfind(tag)].rstrip()
            html += closing_tags

            with open(HTML_FILE, "w", encoding="utf-8") as f:
                f.write(html)
            print(f"Injected data inline into {HTML_FILE}")
        else:
            print(f"WARNING: DATA-START/DATA-END markers not found in {HTML_FILE}")
            print("  The HTML will not update. Re-add the markers between <!-- DATA-START --> and <!-- DATA-END -->.")
    else:
        print(f"WARNING: {HTML_FILE} not found — skipping inline injection.")

    # ── Summary ──
    print(f"\nExported {len(projects)} projects to {OUTPUT_FILE}")
    print(f"Headline KPIs: Students={kpis['cumulative_students']['value']}, "
          f"Units={kpis['transcripted_units']['value']}, "
          f"Recs={kpis['credit_recommendations']['value']}, "
          f"Colleges={kpis['active_colleges']['value']}")
    for grp in activity_kpis:
        print(f"  {grp['activity_id']}: {len(grp['kpis'])} sub-activity KPIs")

    # Check for {KPI} tokens that weren't substituted (debugging aid)
    unresolved = [p["id"] for p in projects if "{KPI}" in p["desc"] or "{KPI}" in p["update"] or "{KPI}" in p["milestones"]]
    if unresolved:
        print(f"\nWARNING: {len(unresolved)} project(s) still contain unresolved {{KPI}} tokens: {unresolved}")
        print("  These projects have {KPI} in their text but no KPI Metric value in column R.")
    else:
        print("\nAll {KPI} tokens resolved successfully.")

    # ── Generate Word reports ──
    import subprocess
    report_script = os.path.join(SCRIPT_DIR, "generate_reports.js")
    if os.path.exists(report_script):
        try:
            result = subprocess.run(
                ["node", report_script],
                capture_output=True, text=True, timeout=60, cwd=SCRIPT_DIR
            )
            if result.returncode == 0:
                for line in result.stdout.strip().split("\n"):
                    print(line)
            else:
                print(f"  Report generation warning: {result.stderr.strip()}")
        except Exception as e:
            print(f"  (Skipping report generation: {e})")

    # Mirror to index.html so GitHub Pages (which serves the repo root)
    # stays in sync with CPL_Dashboard.html. The daily workflow does the same
    # cp step, but doing it here too means manual regenerations don't drift.
    try:
        import shutil
        shutil.copyfile(HTML_FILE, os.path.join(SCRIPT_DIR, "index.html"))
        print("Mirrored CPL_Dashboard.html -> index.html")
    except Exception as e:
        print(f"  Warning: could not mirror to index.html ({e})")

    print("Done! Refresh CPL_Dashboard.html in your browser to see changes.")


if __name__ == "__main__":
    main()
