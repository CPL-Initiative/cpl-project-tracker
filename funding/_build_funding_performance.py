#!/usr/bin/env python3
"""Build cpl_funding_performance.js — per-college P2/P3 actuals vs the funding
priorities, from the daily CustomReport pull.

Runs in the daily GitHub Actions workflow right after fetch_custom_report.py
(the input, CustomReport_latest.json, is TRANSIENT runner data — never
committed; it carries pseudonymous per-student rows). Local/manual:

    python3 funding/_build_funding_performance.py [CustomReport_latest.json] [--out path]

Metrics (per docs/funding_priority_metrics_scope.md; forks ratified by Sam
2026-06-11):
  P2 (access)   = distinct students with Transcribed Credits >= 6
  P3 (capacity) = distinct students with Transcribed Credits > 0  (MAP half;
                  the "and MIS" cross-check has no feed yet)
  PE (added 2026-07-06) = distinct students with Eligible Credits > 0 — credit
                  identified in MAP, whether or not transcribed yet. Serves the
                  reworded P1 "eligible for at least one course offered through
                  CPL" metric (wired in cpl_funding.js MEASURES, 2026-07-27).
  PA (added 2026-08-01 per Sam) = distinct students with Applied Credits > 0,
                  and `pa_u` their unit sum. The middle rung of MAP's funnel
                  (eligible -> APPLIED -> transcribed) and the one P1 should be
                  scored on, for two reasons:
                    1. ELIGIBLE IS THE WHOLE JST BY DESIGN, and the gap to
                       applied is the college doing its job. ⚠️ CORRECTED
                       2026-09-15 — this note used to say eligible is "inflated
                       upstream and we cannot fix it" by ACE/JST skill-level
                       duplication (map_data_quality 10ad9e0a). cpl_funding.js
                       retired that reading the same day, and Sam confirmed the
                       history: "we had thought it best to parse the JST credit
                       recommendations and list all those as Eligible credits
                       that the college should articulate if possible and then
                       decide if they can be applied". So eligible is the
                       college's WORKLIST, chosen deliberately, and much of a
                       JST was never applicable to a CCC — his example, one unit
                       in marksmanship. Our arithmetic is sound either way (the
                       unit_crosscheck below reads 1.0054 against MAP's
                       published totals); what was wrong was calling the source
                       figure defective, which invites someone to "fix" a
                       measure with nothing wrong with it.
                       ⚠️ AND THE ASYMMETRY IS STRUCTURAL, not a data-quality
                       difference (Sam, same day): "Colleges only adopt an
                       industry exhibit if they have course(s) they can
                       articulate with it", while "for JST, they have to deal
                       with whatever is listed based on the service members MOS
                       and training". Industry eligibility arrives pre-filtered
                       by construction; JST eligibility cannot be. Measured
                       2026-09-15: Industry Certification converts 1,272
                       eligible students to 1,249 applied (98%), Military 92%
                       of 27,528 — but 63% of all eligible students are
                       military, which is where the UNIT loss lives.
                    1b. THE LOSS IS IN UNITS, NOT STUDENTS, which is the same
                       fact from the other side: 43,654 eligible students become
                       39,604 applied (91%), while 1,410,529 eligible units
                       become 219,704 (15.6%). Applying credit is a per-student
                       action taken once, so it carries no duplication and no
                       inapplicable rungs.
                    2. Eligible measures OPPORTUNITY, not performance: 98 of 102
                       colleges clear an eligible-based target, median 42x. What
                       a college controls is whether it ACTS on the eligibility.
                  Statewide the funnel, measured 2026-09-15 on the published
                  artifact: 1,410,529 eligible -> 219,704 applied (15.6%) ->
                  73,000 transcribed (5.2%) UNITS. ⚠️ These move daily — read
                  them from cpl_funding_performance.js rather than quoting this
                  line, which is a dated sample and not a source.
  PP (added 2026-07-27 per Sam) = distinct PORTAL-ORIGIN students (Potential
                  Student = Yes, Test Student != Yes) with any transcribed CPL —
                  the P3 "transcribed Credit from either CPL Student Portal or
                  CPL Landing Page" metric. Achievement-based: a college earns on
                  its actual portal count and one with none earns $0 (#906). Tiny
                  & mostly test until the Portal launches.
  PAC / PTC (added 2026-09-01 / 2026-09-23 per Sam) = APPLIED / TRANSCRIBED
                  units for students whose Counselor step is checked (MAP's
                  `Counselor_Verified`), both cohorts. PTC is his Scenario 3
                  Priority 2 measure ("We have the transcribed CPL in the
                  dataset as well as the counselor step boolean indicator, so
                  combining them should work"). Omitted with the column.
  VET_STAR (added 2026-07-27) = a per-college Veteran Star flag (funding-name ->
                  bool) read from veteran_jst.json (>= star_threshold, 0.75, of
                  enrolled veterans have a JST uploaded). It is NOT a student
                  count — it's the auto-computed "75% veteran JSTs" eligibility
                  qualifier for the funding tab's Elig glyph. Emitted as the
                  top-level payload key `vet_star` (+ as_of/threshold/n).

  FEEDERS.F1 (added 2026-07-27 per Sam) = per-noncredit-feeder eligible headcount
                  (distinct students with Eligible Credits > 0), keyed by the
                  feeder SHORT name (NOCE / SD Cont. Ed / Mt. SAC NC / Calbright).
                  The one measure a noncredit campus can stand up (it can't
                  transcribe — colleges do that; F2 waivers have no feed yet).
                  Emitted as top-level `feeders`; empty until campuses attach
                  exhibits to their NC student records in MAP.

  ORIGINATION / NC_* (added 2026-08-31, the N2 b gate) = the noncredit-origin
                  cut of the funnel, keyed by MAP's `LocID2` (the identity of
                  the noncredit origin — NULL when unknown, NEVER defaulted;
                  see the Malone/Pedro instructions doc, CPLBrain
                  04-projects/cpl-initiative/20260831_MAP_Custom_Reports_
                  Origination_Data_Instructions.md). Three cuts from the same
                  rows, ALL OMITTED (never zeroed) until the pull carries the
                  LocID2 column — the `pa` absent-keys pattern:
                    1. Per-college `nc_pe`/`nc_pa`/`nc_pt` (+ `_u` unit sums):
                       the receiving college's funnel among students whose
                       LocID2 names a KNOWN noncredit location. These are the
                       keys METRIC_SOURCES in cpl_funding.js declared on
                       2026-08-27 as nc_pe_u/nc_pa_u/nc_pt_u — the college
                       NC-share measures. Same first-seen dedupe + <5
                       suppression as the credit rungs.
                    2. `origination.in_scope` per origin institution: the
                       SCOPED originated funnel — the same keys, deduped per
                       (origin, student), counted only where the receiving
                       college is inside the origin's ruled scope (NOCE/SDCCE:
                       their district's credit colleges; Calbright: statewide
                       — feeder `origin_scope`/`district` in
                       cpl_funding_data.js). This is what the trio's
                       origination earn-out reads (N2 b: they draw only as
                       originated CPL posts). Computed at the student grain so
                       a suppressed college cell never subtracts from it.
                    3. `origination.by_origin` — the (origin × college)
                       matrix, for display/audit, cell-suppressed.
                  An unresolvable non-empty LocID2 lands in
                  `origination.unmatched_origins` (visible, earns nothing) —
                  never guessed onto an institution: a wrong origin now
                  misdirects funding, not just analytics. The `Origin` column
                  (Student Portal / Landing Page / Batch / College Entered) is
                  DETECTED and surfaced as a value histogram when it appears,
                  but the ppa cutover from `Potential Student` waits for
                  verified value spellings — switching the cohort logic on
                  guessed strings could silently zero an $8M priority.

  CPL_TYPES (added 2026-08-06) = per-college distinct-student counts BY
                  `CPL Type Description` for the pe/pa/p3 rungs, emitted as
                  `cpl_types` (+ `cpl_types_statewide`). Two things the
                  undifferentiated counts cannot distinguish:
                    1. A college whose CPL practice is still ONLY the military
                       lane. Uploading a JST creates the Student CPL Plan and
                       the DD-214/JST Basic Training rows auto-apply against an
                       already-articulated exhibit — so applied credit can post
                       WITHOUT the college ever performing the per-CR
                       articulation step that is the actual ask. Statewide the
                       fingerprint is stark: applied-students ≈ JSTs-uploaded at
                       a ratio of ~1.00 for the median college.
                    2. A transcribed figure that is really a BATCH. Batch
                       Cx/AP/IB uploads land already-transcribed by construction
                       (those students are in the college SIS and are merely
                       being surfaced in MAP — Sam, 2026-08-06), so scoring an
                       undifferentiated transcribed count rewards batch loading
                       and real counselling identically.
                  COUNTS ONLY, no per-type unit sums — see the block comment at
                  the accumulator for why (rows are repeats, not partitions).

  The field -> priority mapping lives in cpl_funding.js (MEASURES), not here;
  this script only emits the raw pe/p2/p3/pp counts (+ the vet_star flags +
  the per-feeder F1 eligible headcount + the cpl_types breakdown).

Privacy (docs/kb-notes/adr-funding-priority-metrics-privacy.md — RATIFIED):
  - aggregate per-college counts only; the student grain never leaves the
    runner; MAP Internal StudentID is used solely as a distinct-count set key
    (the _compute_college_military_students pattern in excel_to_dashboard.py)
  - per-college STUDENT COUNTS 1..SUPPRESS_BELOW-1 bake as null + "<10" flag,
    every metric alike (Sam, 2026-09-03: the public view masks under 10; the
    2026-07-27 `pp` carve-out and its `ppa` extension are retired — a public
    rule keeps no exception for one group of students). Exact zero stays 0.
  - per-college UNIT sums are NEVER masked (Sam, 2026-09-03: "compute the
    numbers in the FTES total and funding"). Units, FTES and dollars describe
    credit, not people; and a masked count that earned nothing had priced 54
    small-portal colleges at $0 on Access. The public page coarsens DOLLARS
    instead (cpl_funding.js: "<$1,000" floor, nearest $1,000 above it).
  - complementary masking: when exactly ONE college is masked for a metric,
    the smallest visible college is masked too, so the hidden count cannot be
    read off the statewide figure by subtraction. Statewide counts are
    cross-college distinct, so the residual would be a bound rather than an
    equality — the cheap safeguard is taken anyway (as it is for types).
  - Test Student rows and the MAP test colleges are excluded; Potential Student
    rows are routed to `pp` (not counted in pe/p2/p3)

College-name join: MAP college names resolve to the funding workbook's names
via kb/college_short_names.json (canonical/alias → short) with a normalized
fallback, then a collision-checked "College"/"Community College" STEM fallback
(see _stem); unresolved colleges are emitted under "unmatched" for visibility
(suppressed the same way).

Graceful behavior: if the input JSON or the StudentAggregatedValues view is
absent, prints a notice and exits 0 WITHOUT touching any existing artifact
(a failed fetch day keeps yesterday's numbers).
"""
import glob
import json
import os
import re
import sys
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, ".."))
OUT_JS = os.path.join(ROOT, "cpl_funding_performance.js")
SHORT_NAMES = os.path.join(ROOT, "kb", "college_short_names.json")
FUNDING_DATA = os.path.join(ROOT, "cpl_funding_data.js")
VETERAN_JST = os.path.join(ROOT, "veteran_jst.json")  # daily Vets/JST + Veteran Star
# Goal (C), career attainment: the Chancellor's Office's EDD wage-record measure,
# committed as an aggregate import (format: docs/kb-notes/reference-career-attainment-import.md).
CAREER_IMPORT = os.path.join(ROOT, "funding", "career_attainment_import.json")
VIEW = "View_StudentAggregatedValues_APIDataset"
SUPPRESS_BELOW = 10  # raised 5 -> 10 (Sam, 2026-09-03: "to conform with ferpa practices often
                     # used"); the CR-backlog artifact moved on 2026-08-10. One floor for every
                     # public student count. COUNTS mask; UNITS never do (see suppress()).
P2_MIN_UNITS = 6.0

TEST_COLLEGES = {"RivTest City College", "MorTest City College", "Nortest City College",
                 "CA MAP INITIATIVE COLLEGE", "RivTest", "MorTest", "Nortest"}
# Institutions on MAP that sit outside the California Community Colleges.
# Sam, open-asks sheet 33 card 2 (2026-10-04): "funding is only provided to CCC
# colleges and campuses." Cal State LA, the first CSU on MAP, stays counted as
# a MAP participant (his opening note: "Keep CSU LA in the mix"), so it is left
# out here BY NAME, beside the partners: skipped at the row, it reaches no
# college, no statewide total and no `unmatched` bucket. MAP's identity data
# holds no row for it to classify, so the names live in one shared list,
# kb/non_ccc_institutions.json, which the dashboard and Sierra read too.
NON_CCC_FILE = os.path.join(ROOT, "kb", "non_ccc_institutions.json")


def _non_ccc_names():
    with open(NON_CCC_FILE, encoding="utf-8") as f:
        data = json.load(f)
    return {n for i in data["institutions"] for n in [i["name"]] + list(i.get("variants") or [])}


NON_CCC_INSTITUTIONS = _non_ccc_names()
# MAP's own identity data names the agencies we host a CPL landing page for as
# `entity_kind: "partner"` (kb/_build_college_identity_crosswalk.py).
COLLEGE_IDENTITY_DIR = os.path.join(ROOT, "kb", "college_identity")


def _norm(name):
    return re.sub(r"[^a-z0-9]", "", str(name).lower())


# A trailing institutional suffix, normalized: "…College" or "…Community College".
_SUFFIX_RE = re.compile(r"(?:community)?college$")


def _partner_stems():
    """The stems of every MAP partner agency, read from the latest identity
    crosswalk: `entity_kind == "partner"`, its name and every variant.

    Sam, 2026-09-24 (review sheet item 5): "Launch is an agency partner we have
    provided a CPL Landing page to and should not be included in the college
    count or mentioned on the CCC CPL funding model -- they are not a CCC." The
    funding model covers California Community Colleges, so a partner's MAP
    activity is SKIPPED at the row, like a test college: it reaches no college,
    no statewide total and no `unmatched` bucket. `unmatched` stays for what it
    is for, a CCC name the resolver missed, where a curator has something to fix.

    The list is MAP's own classification rather than one kept here, so a new
    partner joins it the day the crosswalk is rebuilt. An absent crosswalk
    returns an empty set and says so, because a silent empty set would put the
    partners back into the statewide totals unannounced."""
    try:
        dates = sorted(d for d in os.listdir(COLLEGE_IDENTITY_DIR)
                       if re.fullmatch(r"\d{4}-\d{2}-\d{2}", d)
                       and os.path.exists(os.path.join(COLLEGE_IDENTITY_DIR, d, "crosswalk.json")))
    except OSError:
        dates = []
    if not dates:
        print("funding-performance: WARNING — no college identity crosswalk under "
              "kb/college_identity/; MAP partner agencies are NOT excluded this run.")
        return set()
    with open(os.path.join(COLLEGE_IDENTITY_DIR, dates[-1], "crosswalk.json"), encoding="utf-8") as f:
        cw = json.load(f)
    stems = set()
    for c in cw.get("colleges", []):
        if c.get("entity_kind") == "partner":
            for n in [c.get("college_name")] + list(c.get("variants") or []):
                if n:
                    stems.add(_stem(n))
    return stems


def _stem(name):
    """Normalized name with a TRAILING institutional suffix removed.

    MAP and the funding workbook disagree on "X College" vs "X Community
    College" — and in BOTH directions, so no single canonical spelling per
    college can match both (2026-07-31):

        workbook "Barstow College"              MAP "Barstow Community College"
        workbook "Lassen Community College"     MAP "Lassen College"
        workbook "Madera Community College"     MAP "Madera College"
        workbook "Southwestern Community College"  MAP "Southwestern College"

    Only a TRAILING suffix is stripped, so "College of Alameda", "College of
    Marin" and "College of the Siskiyous" are untouched, and a distinguishing
    mid-name word survives ("San Diego City College" -> "sandiegocity").
    Callers must use this through a COLLISION-CHECKED index (see
    _name_resolver) so it can never merge two distinct institutions.
    """
    n = _norm(name)
    m = _SUFFIX_RE.search(n)
    stemmed = n[:m.start()] if m else n
    return stemmed or n          # never stem a bare "College" down to ""


def _load_input(argv):
    args = [a for a in argv if not a.startswith("--")]
    path = args[0] if args else None
    if path is None:
        latest = os.path.join(os.getcwd(), "CustomReport_latest.json")
        if os.path.exists(latest):
            path = latest
        else:
            cands = sorted(glob.glob(os.path.join(os.getcwd(), "CustomReport_*.json")))
            path = cands[-1] if cands else None
    if not path or not os.path.exists(path):
        return None, None
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    for report in data if isinstance(data, list) else []:
        if report.get("viewName") == VIEW and report.get("columnValue"):
            col_map = {c: i for i, c in enumerate(report.get("columnName", []))}
            return {"rows": report["columnValue"], "col_map": col_map,
                    "generated_at": report.get("generatedAt", "")}, path
    return None, path


CREDIT_DIST_VIEW = "View_CreditDistributionByCollege_APIDataset"


def _load_credit_distribution(path, resolve):
    """MAP's OWN per-college credit totals, used purely as a CROSS-CHECK.

    We sum units from the per-student view so the population matches the counts
    exactly (Test/Potential excluded) and so portal-origin units — which only
    exist at the student grain — come from the same place as the other two.
    But that sum rests on an assumption about the view's row grain, so compare
    it against MAP's published totals and REPORT the gap rather than assume.

    The two are not expected to match exactly: this view carries no Test /
    Potential flags, so it is a slightly wider population. A small positive gap
    is the expected shape; a ~2x gap would mean our per-student rows are
    partitions and the first-seen reducer is dropping units.
    """
    if not path or not os.path.exists(path):
        return None
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
    except (OSError, ValueError):
        return None
    for report in data if isinstance(data, list) else []:
        if report.get("viewName") != CREDIT_DIST_VIEW or not report.get("columnValue"):
            continue
        cm = {c: i for i, c in enumerate(report.get("columnName", []))}
        i_col, i_e, i_t = cm.get("College"), cm.get("Eligible Credits"), cm.get("Transcribed Credits")
        i_a = cm.get("Applied Credits")
        if i_col is None or i_e is None or i_t is None:
            return None
        out = {}
        for row in report["columnValue"]:
            name = (row[i_col] or "").strip()
            if not name or name in TEST_COLLEGES:
                continue
            target = resolve(name)
            if not target:
                continue
            try:
                e = float(row[i_e] or 0)
                t = float(row[i_t] or 0)
                a = float(row[i_a] or 0) if i_a is not None else 0.0
            except (TypeError, ValueError):
                continue
            rec = out.setdefault(target, {"pe_u": 0.0, "pa_u": 0.0, "p3_u": 0.0})
            rec["pe_u"] += e
            rec["pa_u"] += a
            rec["p3_u"] += t
        return out or None
    return None


def _name_resolver():
    """MAP college name -> funding-workbook college name (or None)."""
    with open(SHORT_NAMES, encoding="utf-8") as f:
        shorts = json.load(f)["colleges"]
    with open(FUNDING_DATA, encoding="utf-8") as f:
        m = re.search(r"window\.CPL_FUNDING = (\{.*\});\s*$", f.read(), re.S)
    funding_names = [c["college"] for c in json.loads(m.group(1))["colleges"]]
    by_norm_funding = {_norm(n): n for n in funding_names}
    _fstems = {}
    for n in funding_names:
        _fstems.setdefault(_stem(n), set()).add(n)
    by_stem_funding = {s: next(iter(v)) for s, v in _fstems.items() if len(v) == 1 and s}

    def _find_funding(*candidates):
        """First candidate spelling that names a funding college, exact-then-stem."""
        for c in candidates:
            if not c:
                continue
            hit = by_norm_funding.get(_norm(c)) or by_stem_funding.get(_stem(c))
            if hit:
                return hit
        return None

    # canonical + every alias -> the funding name whose normalized form matches
    # the entry's short (e.g. "College of Alameda" -> short "Alameda" -> "Alameda").
    # `short_caps` is tried too: the workbook sometimes carries the CAPS form in
    # title case instead of the short one, and matching on `short` ALONE silently
    # skipped the whole entry — which is why "Los Angeles Southwest College"
    # resolved to nothing (workbook "LA Swest" vs short "LA Southwest").
    # The aliases are tried last: a prior short kept as an alias ("San Francisco", "Desert") is how the funding
    # roster still names the college after its short changed, and matching on short and canonical alone left both
    # in `unmatched` from the 2026-10-31 run (S544; tests/funding_name_resolver_test.py).
    lookup = {}
    for entry in shorts:
        target = _find_funding(entry.get("short"), entry.get("short_caps"), entry.get("canonical"),
                               *(entry.get("aliases") or []))
        if not target:
            continue
        for alias in set([entry["canonical"], entry["short"], entry.get("short_caps")]
                         + list(entry.get("aliases", []))):
            if alias:
                lookup[_norm(alias)] = target

    # Suffix-tolerant fallback, COLLISION-CHECKED: a stem is usable only when
    # every known spelling that reduces to it points at ONE funding college. A
    # stem shared by two institutions is dropped rather than guessed, so this
    # can add matches but can never merge distinct colleges.
    stems = {}
    for key, target in list(lookup.items()) + list(by_norm_funding.items()):
        stems.setdefault(_stem(key), set()).add(target)
    by_stem = {s: next(iter(t)) for s, t in stems.items() if len(t) == 1 and s}

    def resolve(map_name):
        key = _norm(map_name)
        return (lookup.get(key) or by_norm_funding.get(key)
                or by_stem.get(_stem(key)))
    return resolve


def _feeder_resolver():
    """MAP college name -> noncredit-feeder SHORT name (or None). Feeders live
    only in cpl_funding_data.js `feeders` (they were moved out of the college
    table — they can't earn the CPL priority metrics). Matches on the feeder's
    full name or its short. Supports F1 (eligible headcount) — the one measure a
    noncredit campus can stand up once it attaches exhibits to its NC records."""
    with open(FUNDING_DATA, encoding="utf-8") as f:
        m = re.search(r"window\.CPL_FUNDING = (\{.*\});\s*$", f.read(), re.S)
    feeders = json.loads(m.group(1)).get("feeders", []) if m else []
    lookup = {}
    for fd in feeders:
        short = fd.get("short")
        if not short:
            continue
        for nm in (fd.get("name"), short):
            if nm:
                lookup[_norm(nm)] = short

    # MAP names an institution's credit location with a trailing lane word:
    # "North Orange Continuing Education Credit", "Calbright College Credit".
    # The shared identity file already folds that word away (its _meta note:
    # "their Credit/Non-Credit variants fold to one short"); this resolver did
    # not, so both schools' MAP activity landed in `unmatched` beside the rows
    # the funding table carries for them (Sam, 2026-09-23: "NOCE and Calbright
    # are on the table. LAUNCH is correctly NOT on the table").
    def resolve(map_name):
        key = _norm(map_name)
        return lookup.get(key) or lookup.get(_fold_lane(key))
    return resolve


# A trailing lane word, normalized: "…credit" or "…noncredit".
_LANE_SUFFIX_RE = re.compile(r"(?:non)?credit$")


def _fold_lane(n):
    """A normalized name without its trailing lane word, or unchanged."""
    m = _LANE_SUFFIX_RE.search(n)
    return (n[:m.start()] or n) if m else n


NC_ORIGIN_LOCIDS = os.path.join(ROOT, "kb", "nc_origin_locids.json")


def _origin_resolver():
    """LocID2 value -> noncredit-origin SHORT name (or None).

    LocID2 is "the MAP LocID (same namespace as CollegeID)" per the ruled
    field plan — but until real values arrive we cannot know whether the pull
    will carry IDs or names. So: resolve NAMES against the feeder roster
    (full name / short, normalized), and IDs through kb/nc_origin_locids.json
    ({"<locid>": "<feeder short>"}) — a file that DOES NOT EXIST yet and is
    created the day MAP tells us the IDs. Anything unresolved is surfaced in
    `origination.unmatched_origins` rather than guessed: NULL-when-unknown /
    never-defaulted is the ruled invariant, and a wrong origin misdirects
    funding."""
    feeder_resolve = _feeder_resolver()
    id_map = {}
    if os.path.exists(NC_ORIGIN_LOCIDS):
        try:
            with open(NC_ORIGIN_LOCIDS, encoding="utf-8") as f:
                raw = json.load(f)
            id_map = {str(k).strip(): v for k, v in raw.items() if v}
        except (OSError, ValueError):
            id_map = {}

    def resolve(loc2):
        v = str(loc2 or "").strip()
        if not v:
            return None
        return id_map.get(v) or feeder_resolve(v)
    return resolve


def _funding_college_names():
    """Every funding-roster college name (cpl_funding_data.js), so a read table
    gives each a measured 0 rather than leaving one with no MAP activity absent."""
    with open(FUNDING_DATA, encoding="utf-8") as f:
        m = re.search(r"window\.CPL_FUNDING = (\{.*\});\s*$", f.read(), re.S)
    return [c["college"] for c in (json.loads(m.group(1)).get("colleges", []) if m else [])]


def _origin_scopes():
    """Feeder short -> the set of funding-college names its origination counts
    toward, or None for statewide (Calbright). Data-driven from
    cpl_funding_data.js: each feeder's `origin_scope` ("district"|"statewide")
    and `district`, joined against the college rows' own district strings —
    the ruled scope (2026-08-31): NOCE and SDCCE wherever it lands among their
    district's credit colleges, Calbright statewide."""
    with open(FUNDING_DATA, encoding="utf-8") as f:
        m = re.search(r"window\.CPL_FUNDING = (\{.*\});\s*$", f.read(), re.S)
    d = json.loads(m.group(1)) if m else {}
    by_district = {}
    for c in d.get("colleges", []):
        by_district.setdefault(c.get("district"), set()).add(c["college"])
    scopes = {}
    for fd in d.get("feeders", []):
        short = fd.get("short")
        if not short:
            continue
        if fd.get("origin_scope") == "statewide":
            scopes[short] = None
        else:
            scopes[short] = set(by_district.get(fd.get("district"), set()))
    return scopes


def vet_jst_counts(rec):
    """One college's veteran and JST counts for the Minimum Conditions line
    (Sam, 2026-09-29: "Next to Vet JST not yet at 75%, show the college vet
    count vs. their JST count and the %."). Both are student counts, so each
    masks under SUPPRESS_BELOW like every other count on the funding page
    (adr-funding-counts-mask-under-10-units-carry-the-money). The percent is
    computed here on the true counts, and only when neither count is masked: a
    percent beside a masked count would give the masked count back."""
    vets, jst = int(rec.get("vets") or 0), int(rec.get("jst") or 0)
    out = {}
    for key, v in (("vets", vets), ("jst", jst)):
        if 0 < v < SUPPRESS_BELOW:
            out[key] = None
            out[key + "_suppressed"] = True
        else:
            out[key] = v
    if vets and out["vets"] is not None and out["jst"] is not None:
        out["pct"] = round(jst / vets, 4)
    return out


def read_veteran_stars(resolve):
    """Per-college Veteran Star flag (funding-name → bool) from veteran_jst.json —
    a college where >= star_threshold (0.75) of enrolled veterans have a JST
    uploaded in MAP. This is the auto-computed "75% veteran JSTs" eligibility
    qualifier on the funding tab (Sam, 2026-07-27). Graceful if the file is
    absent (a fetch-less run keeps the tab's JST sector 'pending')."""
    if not os.path.exists(VETERAN_JST):
        return None
    try:
        with open(VETERAN_JST, encoding="utf-8") as f:
            vj = json.load(f)
    except (ValueError, OSError):
        return None
    stars, counts, n = {}, {}, 0
    for map_name, rec in (vj.get("colleges") or {}).items():
        fname = resolve(map_name)
        if not fname:
            continue
        met = bool(rec.get("star"))
        stars[fname] = met
        counts[fname] = vet_jst_counts(rec)
        if met:
            n += 1
    if not stars:
        return None
    return {
        "colleges": stars,
        "counts": counts,
        "as_of": (vj.get("scraped_at") or "").split("T")[0],
        "threshold": vj.get("star_threshold"),
        "n": n,
    }


def _career_import_problems(ci):
    """Every reason a career-attainment import cannot be read, as plain strings.
    Shared with tests/funding_career_import_test.py, which runs it over the
    COMMITTED file so a malformed or unmasked import fails CI before it lands."""
    out = []
    if not isinstance(ci, dict):
        return ["the file is not a JSON object"]
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", str(ci.get("as_of") or "")):
        out.append("as_of must be the import's date, YYYY-MM-DD")
    for key in ("definition", "source"):
        if not str(ci.get(key) or "").strip():
            out.append(key + " must name " + ("CO research's outcome" if key == "definition"
                                              else "who produced the import"))
    rows = ci.get("colleges")
    if not isinstance(rows, dict) or not rows:
        out.append("colleges must be a non-empty object keyed by college name")
        return out
    for name, rec in rows.items():
        if not isinstance(rec, dict):
            out.append(f"{name}: each row is an object")
            continue
        for key in ("cpl_units", "nc_cpl_units"):
            v = rec.get(key)
            if key == "cpl_units" and v is None:
                out.append(f"{name}: cpl_units is required")
            elif v is not None and (not isinstance(v, (int, float)) or isinstance(v, bool) or v < 0):
                out.append(f"{name}: {key} must be a number of units, 0 or more")
        for key in ("students", "nc_students"):
            v = rec.get(key)
            # A count under 10 is masked by CO research BEFORE the file is
            # committed (the funding-counts ADR): null, never the number.
            if v is not None and (not isinstance(v, int) or isinstance(v, bool) or 0 < v < SUPPRESS_BELOW):
                out.append(f"{name}: {key} must be a whole count of {SUPPRESS_BELOW} or more, "
                           f"or null when masked")
    return out


def read_career_attainment(resolve, path=None):
    """Goal (C), career attainment, from the Chancellor's Office import.

    Sam, 2026-09-22: "we can use EDD wage data to measure this ... measured by
    the CO and reflected on our funding model with periodic updates (imports) of
    the data." His 2026-09-23 ruling (funding review item 2): CO research defines
    the outcome, and the import carries, per college, the CPL units of students
    awarded CPL who reach it. The model funds on UNITS, so the units are all that
    reach the artifact; any student counts in the file stay there.

    Returns None when the file is absent: ca_u / nc_ca_u stay ABSENT, never zero,
    so the tab reads "TBA" (srcDelivered() in cpl_funding.js asks
    the artifact for the key). A file that fails its checks is skipped with the
    reasons printed, and the MAP measures still build."""
    path = path or CAREER_IMPORT
    if not os.path.exists(path):
        return None
    try:
        with open(path, encoding="utf-8") as f:
            ci = json.load(f)
    except (ValueError, OSError) as e:
        print(f"funding-performance: career-attainment import unreadable ({e}) — skipped.")
        return None
    problems = _career_import_problems(ci)
    if problems:
        print("funding-performance: career-attainment import skipped — "
              + "; ".join(problems[:6]) + (" …" if len(problems) > 6 else ""))
        return None
    units, nc_units, unmatched = {}, {}, []
    for name, rec in sorted(ci["colleges"].items()):
        fname = resolve(name)
        if not fname:
            unmatched.append(name)       # the NAME only, never its figures
            continue
        units[fname] = units.get(fname, 0.0) + float(rec["cpl_units"])
        if rec.get("nc_cpl_units") is not None:
            nc_units[fname] = nc_units.get(fname, 0.0) + float(rec["nc_cpl_units"])
    return {"units": units, "nc_units": nc_units, "unmatched": unmatched,
            "as_of": ci["as_of"], "source": ci["source"].strip(),
            "definition": ci["definition"].strip()}


# ── Scenario 4's noncredit outcomes: nc_cdcp, nc_exh, nc_course ─────────────
# Sam's Open Asks Sheets 113 and 114 (2026-10-22) release each noncredit share
# on two counts: NC-1 exhibits built or adopted for the noncredit program's
# learning (target: the greater of 2 and 5% of nc_cdcp, capped at 10) and NC-2
# a noncredit CPL portfolio-development course chaptered in a CDCP program.
# The sets come from one service-role RPC (kb/supabase_cpl_funding_nc_counts.sql);
# the matching is here so a fixture can test it. These are catalog counts, not
# student counts, so the funding ADR's small-cell floor does not apply.
#
# NC-1's channels (Sheet 113), as counted:
#   1. the exhibit's own title equals a CDCP course title at the institution
#   2. one of its target credit courses has a CDCP twin (title_norm equal), the
#      counted channel S468 measured on Cabrillo (33 exhibits against 9)
#   3. a credential the program's courses name: a curated crosswalk,
#      funding/nc_credential_crosswalk.json; only a 'confirmed' row counts, and
#      only while one of its courses is still a CDCP course there
#   4. the strike team's attested list, by MAP exhibit ID or title
#   5. MAP's own designation: the exhibit's mode of learning is Noncredit (N).
#      Sam, in session 2026-11-12, after Malone found Las Positas at 9 against
#      47 in MAP: the title channels miss an exhibit whose noncredit course
#      carries no funding category in COCI, or a title one letter off. The
#      mode rides chatbox_exhibits.learning_mode, refreshed in the daily build
#      (chatbox/sync_chatbox_exhibits.py) just before this builder runs.
#      ONLY A QUALIFYING TYPE (Sam, 2026-12-10, 6:36 and 9:19 AM PT, #4510 PR 1):
#      this channel counts an exhibit only when MAP types it one of
#      NC_MODE_QUALIFYING_TYPES. A Standardized Assessment, Military or Other
#      exhibit counts only through channels 1 to 4 (the mirrored exemption).
#      A payload with no cpl_type key (the RPC before the S791 migration)
#      keeps the earlier count: absent, never zero.
# A standalone counts at its district's credit colleges (Calbright statewide):
# the exhibits sit there, the CDCP titles are its own.
#
# THE STUDENT-ARTICULATION COUNT, for the noncredit-only institutions alone
# (Malone, 2026-12-16, in session; Sam approves the merge). A second way to
# count NC-1: take each exhibit on at least one of the institution's own
# students (both of its MAP entries, "... Credit" and the noncredit one), and
# count it once for every college that articulates it, anywhere in the state.
# His worked example: three exhibits articulated at 3 colleges each and three
# at 1 each count 12. The RPC returns the exhibit IDs as `student_exhibits`
# (IDs only: no student, no student count); the colleges come from the same
# `exhibits` set the channels read.
#   NOCE, SD Cont. Ed   nc_exh = the higher of the channel count and this count
#   Calbright           nc_exh = this count alone (feeder `nc_exh_count`:
#                       "student_articulations" in cpl_funding_data.js). Its
#                       channel count was every Noncredit-mode exhibit in the
#                       state (242 on 2026-12-16), none of it Calbright's.
# Both raw counts ride the artifact beside nc_exh: nc_exh_listed (channels) and
# nc_exh_on_students (this count). A payload without `student_exhibits` (the
# RPC before its migration) keeps the channel count for NOCE and SD Cont. Ed
# and leaves Calbright's nc_exh ABSENT: TBA, never the statewide figure.
# ⚠️ chatbox_exhibits keeps one exhibit ID per (college, title), so an exhibit
# that shares its title with another at one college can count a college short
# (docs/kb-notes/reference-exhibit-table-keeps-one-id-per-title.md). These counts
# are floors.
#
# ⚠️ ABSENT, NEVER ZERO, WHEN UNKNOWN. nc_cdcp is emitted only for an institution
# whose COCI courses carry a funding category (Calbright's carry none): a
# missing denominator reads TBA, where a 0 would set a target of 2. With no
# RPC (no key, a failed call) every nc key stays absent and the outcomes read
# TBA and $0, which is what they read before this builder existed.
NC_COUNTS_RPC = "cpl_funding_nc_counts"
# MAP's chatbox_exhibits.cpl_type values that qualify through channel 5. MAP has
# no type for a not-for-credit certificate or a mirrored course, so these three
# are what the filter can express (COBIx on #4510, row 2c).
NC_MODE_QUALIFYING_TYPES = frozenset({"Credit By Exam", "Industry Certification", "Portfolio Review"})
NC_CHANNELS = ("title", "cdcp_twin", "crosswalk", "attested", "mode")


def _nc_exh_count_modes():
    """Feeder short -> its `nc_exh_count` rule from cpl_funding_data.js, for the
    feeders that name one. "student_articulations": NC-1 is the
    student-articulation count alone (Calbright)."""
    with open(FUNDING_DATA, encoding="utf-8") as f:
        m = re.search(r"window\.CPL_FUNDING = (\{.*\});\s*$", f.read(), re.S)
    d = json.loads(m.group(1)) if m else {}
    return {fd["short"]: fd["nc_exh_count"] for fd in d.get("feeders", [])
            if fd.get("short") and fd.get("nc_exh_count")}


def nc_mode_type_ok(cpl_type, has_type):
    """May channel 5 count this exhibit? Always, for a payload without cpl_type."""
    if not has_type:
        return True
    return _loose(cpl_type) in {_loose(t) for t in NC_MODE_QUALIFYING_TYPES}
NC_CROSSWALK = os.path.join(HERE, "nc_credential_crosswalk.json")


def load_nc_crosswalk(argv):
    """Channel 3's confirmed rows, from `--nc-crosswalk FILE` or the committed
    file. A 'proposed' row counts nothing until a curator confirms it."""
    path = argv[argv.index("--nc-crosswalk") + 1] if "--nc-crosswalk" in argv else NC_CROSSWALK
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        rows = json.load(f).get("rows") or []
    return [r for r in rows if r.get("status") == "confirmed"]


def fetch_nc_counts(argv):
    """The RPC's payload: from `--nc-counts FILE` (tests, a local run), else the
    live RPC with SUPABASE_SERVICE_KEY, else None."""
    if "--nc-counts" in argv:
        with open(argv[argv.index("--nc-counts") + 1], encoding="utf-8") as f:
            return json.load(f)
    key = os.environ.get("SUPABASE_SERVICE_KEY", "")
    if not key:
        print("funding-performance: SUPABASE_SERVICE_KEY unset; the noncredit outcome counts "
              "stay absent (TBA).")
        return None
    url = os.environ.get("SUPABASE_URL", "https://hvuwhnbuahrtptokpqfh.supabase.co")
    return call_nc_counts_rpc(f"{url}/rest/v1/rpc/{NC_COUNTS_RPC}", key)


# PostgREST cancels a call at the authenticator's 8 s statement_timeout, and the
# function's own `set statement_timeout` does not lift it: Postgres arms the
# timer when the outer statement starts. The RPC answers in about 1 s, but the
# database stalls for 4 to 5 s at times (every slow call read from shared
# buffers, so the cache is not the cause); on 2026-10-25 11:40Z the call ran past
# 8 s and came back 500 ("canceling statement due to statement timeout"). A stall
# passes, so a second attempt on a 5xx or a dropped connection answers (S476, S477).
NC_COUNTS_ATTEMPTS = 3


def call_nc_counts_rpc(endpoint, key, attempts=NC_COUNTS_ATTEMPTS, wait=5, urlopen=None):
    import time
    import urllib.error
    import urllib.request
    urlopen = urlopen or urllib.request.urlopen
    for attempt in range(1, attempts + 1):
        req = urllib.request.Request(
            endpoint, data=b"{}", method="POST",
            headers={"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json"})
        try:
            with urlopen(req, timeout=180) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception as e:  # non-fatal: the outcomes read TBA, the rest of the artifact stands
            retry = not isinstance(e, urllib.error.HTTPError) or e.code >= 500
            if retry and attempt < attempts:
                print(f"funding-performance: {NC_COUNTS_RPC} attempt {attempt} failed ({e}); retrying.")
                time.sleep(wait * attempt)
                continue
            print(f"funding-performance: {NC_COUNTS_RPC} failed ({e}); the noncredit outcome "
                  "counts stay absent (TBA).")
            return None


def _loose(s):
    return re.sub(r"\s+", " ", str(s or "")).strip().lower()


def exhibits_stale_warning(data, today=None, max_days=2):
    """A line to print when the exhibit table the count reads has not been
    refreshed: the nightly refresh is non-fatal, so a stalled one must say so.
    `exhibits_synced_at` moves when a row changes, so a quiet stretch of days
    reads as stale here too; that is the safe direction."""
    if "exhibits_synced_at" not in data:
        return None
    stamp = data.get("exhibits_synced_at")
    if not stamp:
        return ("funding-performance: WARNING chatbox_exhibits has never been refreshed; "
                "the noncredit exhibit count reads its first load.")
    today = today or date.today()
    try:
        age = (today - date.fromisoformat(str(stamp)[:10])).days
    except ValueError:
        return None
    if age > max_days:
        return (f"funding-performance: WARNING chatbox_exhibits last changed {age} days ago ({str(stamp)[:10]}); "
                "check the 'Refresh Sierra's exhibit list' step.")
    return None


def nc_outcome_counts(data, resolve, feeder_resolve, scopes, crosswalk=(), receipt=None, count_modes=None):
    """Institution key -> {nc_cdcp, nc_exh, nc_course}, plus unmatched COCI names.

    Keys are funding-college names (resolve) or standalone shorts
    (feeder_resolve), the same keys perfFor() reads. A dict passed as `receipt`
    is filled with what nc_receipt_lines() prints: counted by channel, dropped
    by type, and each counted exhibit whose type does not qualify."""
    def inst_key(name):
        return feeder_resolve(name) or resolve(name)

    cdcp, titles, unmatched = {}, {}, []
    for row in data.get("institutions") or []:
        k = inst_key(row.get("college"))
        if not k:
            unmatched.append(row.get("college"))
            continue
        cdcp[k] = cdcp.get(k, 0) + int(row.get("cdcp") or 0)
        titles.setdefault(k, set()).update(t for t in (row.get("titles") or []) if t)

    # (funding college, xid, exhibit_id, loose title, title_norm, targets, nc_mode, cpl_type, has_type)
    exhibits = []
    for e in data.get("exhibits") or []:
        exhibits.append((resolve(e.get("college")), e.get("xid"), str(e.get("exhibit_id") or ""),
                         _loose(e.get("title")), e.get("title_norm") or "", set(e.get("targets") or []),
                         e.get("nc_mode") is True, e.get("cpl_type"), "cpl_type" in e))

    def pool(k):
        """The exhibits an institution's count reads: its own, or a standalone's
        district colleges (None = statewide)."""
        if k in scopes:
            scope = scopes[k]
            return [x for x in exhibits if x[0] and (scope is None or x[0] in scope)]
        return [x for x in exhibits if x[0] == k]

    att = {}
    for a in data.get("attestations") or []:
        k = inst_key(a.get("college"))
        if k:
            att[k] = a
    confirmed = set()
    for p in data.get("portfolio_courses") or []:
        k = inst_key(p.get("college"))
        if k:
            confirmed.add((k, str(p.get("control_number") or "").strip()))

    xwalk = {}
    for r in crosswalk:
        k = inst_key(r.get("college"))
        if k:
            xwalk.setdefault(k, []).append(r)

    # The student-articulation count's two sets. `on_students` is None when the
    # payload has no `student_exhibits` key (the RPC before its migration):
    # unknown, which is not "no exhibits on students".
    count_modes = count_modes or {}
    on_students = None
    if "student_exhibits" in data:
        on_students = {}
        for r in data.get("student_exhibits") or []:
            k = feeder_resolve(r.get("college"))
            eid = str(r.get("exhibit_id") or "").strip()
            if k and k in scopes and eid:
                on_students.setdefault(k, set()).add(eid)
    articulating = {}   # exhibit ID -> every college MAP lists it at, by MAP's own name
    for e in data.get("exhibits") or []:
        eid = str(e.get("exhibit_id") or "").strip()
        if eid and e.get("college"):
            articulating.setdefault(eid, set()).add(e.get("college"))

    rc = receipt if receipt is not None else {}
    rc.update({"by_channel": {c: 0 for c in NC_CHANNELS}, "dropped_by_type": {}, "retained": [],
               "typed": any(x[8] for x in exhibits), "standalone": []})
    out = {}
    for k in sorted(set(cdcp) | set(att) | set(on_students or ())):
        mine, tset = pool(k), titles.get(k, set())
        chan = {}   # xid -> the channels it counted through, in NC_CHANNELS order
        byx = {x[1]: x for x in mine}

        def add(xid, c):
            chan.setdefault(xid, [])
            if c not in chan[xid]:
                chan[xid].append(c)
        mode_only = {}   # xid -> type, for a Noncredit-mode exhibit whose type does not qualify
        for x in mine:
            if x[4] and x[4] in tset:
                add(x[1], "title")
            if x[5] & tset:
                add(x[1], "cdcp_twin")
            if x[6]:
                if nc_mode_type_ok(x[7], x[8]):
                    add(x[1], "mode")
                else:
                    mode_only[x[1]] = x[7]
        a = att.get(k)
        if a and a.get("exhibits"):
            for tok in re.split(r"[,;\n]+", a["exhibits"]):
                t = _loose(tok)
                if t:
                    for x in mine:
                        if t == x[2].lower() or t == x[3]:
                            add(x[1], "attested")
        for r in xwalk.get(k, []):
            if any(c.get("title_norm") in tset for c in r.get("courses") or []):
                t = _loose(r.get("exhibit"))
                for x in mine:
                    if t in (_loose(x[1]), x[2].lower(), x[3]):
                        add(x[1], "crosswalk")
        hit = set(chan)
        for xid, cs in chan.items():
            for c in cs:
                rc["by_channel"][c] += 1
            x = byx.get(xid)
            if x and x[8] and not nc_mode_type_ok(x[7], True):
                rc["retained"].append({"institution": k, "college": x[0], "exhibit_id": x[2] or xid,
                                       "cpl_type": x[7], "channels": [c for c in cs if c != "mode"]})
        for xid, typ in mode_only.items():
            if xid not in hit:
                t = typ or "(blank)"
                rc["dropped_by_type"][t] = rc["dropped_by_type"].get(t, 0) + 1
        course = (a or {}).get("portfolio_course")
        rec = {"nc_exh": len(hit),
               "nc_course": 1 if course and (k, str(course).strip()) in confirmed else 0}
        if k in cdcp:
            rec["nc_cdcp"] = cdcp[k]
        if k in scopes:
            # A noncredit-only institution: see THE STUDENT-ARTICULATION COUNT above.
            alone = count_modes.get(k) == "student_articulations"
            mine_ids = (on_students or {}).get(k, set())
            adopt = sum(len(articulating.get(eid, ())) for eid in mine_ids)
            rec["nc_exh_listed"] = len(hit)
            if on_students is None:
                if alone:
                    del rec["nc_exh"]          # absent, never the statewide channel count
                rule = "student exhibits not in the payload; " + ("left absent" if alone else "listed kept")
            else:
                rec["nc_exh_on_students"] = adopt
                rec["nc_exh"] = adopt if alone else max(len(hit), adopt)
                rule = "on students alone" if alone else "the higher"
            rc["standalone"].append({"institution": k, "listed": len(hit),
                                     "on_students": None if on_students is None else adopt,
                                     "student_exhibit_ids": len(mine_ids),
                                     "unarticulated": sorted(e for e in mine_ids if e not in articulating),
                                     "counted": rec.get("nc_exh"), "rule": rule})
        out[k] = rec
    return out, sorted(n for n in unmatched if n)


def nc_receipt_lines(rc):
    """The per-run receipt (#4510 item 3): counts and exhibit IDs only, never a
    title or a person. Each line counts an (institution, exhibit) pair, so a
    standalone that re-counts its district's exhibits counts them again."""
    if not rc:
        return []
    if not rc.get("typed"):
        return ["funding-performance: nc receipt: the payload carries no cpl_type (the RPC before the S791 "
                "migration); the mode-of-learning channel counts every type, as before #4510."] \
            + nc_standalone_receipt_lines(rc)
    ch = rc.get("by_channel") or {}
    dropped = rc.get("dropped_by_type") or {}
    kept = rc.get("retained") or []
    lines = ["funding-performance: nc receipt: counted by channel (an exhibit may match several): "
             + ", ".join(f"{c}={ch.get(c, 0)}" for c in NC_CHANNELS),
             "funding-performance: nc receipt: dropped by type (Noncredit mode, no other channel): "
             + (", ".join(f"{t}={n}" for t, n in sorted(dropped.items())) or "none")
             + f"; qualifying types: {', '.join(sorted(NC_MODE_QUALIFYING_TYPES))}",
             f"funding-performance: nc receipt: {len(kept)} counted exhibit(s) of a non-qualifying type, "
             "kept by the mirrored exemption (institution | exhibit ID | type | channel):"]
    for r in sorted(kept, key=lambda r: (r["institution"], r["exhibit_id"])):
        lines.append(f"funding-performance: nc receipt:   {r['institution']} | {r['exhibit_id']} | "
                     f"{r['cpl_type'] or '(blank)'} | {'+'.join(r['channels'])}")
    return lines + nc_standalone_receipt_lines(rc)


def nc_standalone_receipt_lines(rc):
    """One line per noncredit-only institution: its channel count, its
    student-articulation count, which one NC-1 took, and the exhibit IDs on its
    students that MAP's exhibit list shows at no college (they count nothing)."""
    lines = []
    for r in sorted((rc or {}).get("standalone") or [], key=lambda r: r["institution"]):
        on = "not in the payload" if r["on_students"] is None else \
            f"{r['on_students']} from {r['student_exhibit_ids']} exhibit ID(s) on its students"
        gone = r.get("unarticulated") or []
        lines.append(f"funding-performance: nc receipt: {r['institution']}: listed={r['listed']}, on students={on}, "
                     f"counted={'absent' if r['counted'] is None else r['counted']} ({r['rule']})"
                     + (f"; at no college in the exhibit list: {', '.join(gone)}" if gone else ""))
    return lines


def apply_nc_counts(payload, counts, scopes, metrics=("nc_exh", "nc_course", "nc_cdcp")):
    """Merge the counts into the artifact: colleges[...] for a credit college,
    origination.in_scope[short] for a standalone (perfFor's fallback, so the
    colleges map never holds a standalone that would shadow its origination
    cut), and the statewide sums srcDelivered() reads."""
    sw = {m: 0 for m in metrics}
    for k, rec in counts.items():
        if k in scopes:
            dest = payload.setdefault("origination", {}).setdefault("in_scope", {}).setdefault(k, {})
        else:
            dest = payload["colleges"].setdefault(k, {})
        dest.update(rec)
        for m in sw:
            sw[m] += rec.get(m, 0)
    payload["statewide"].update(sw)


# ── Priority 2 (noncredit): transition-support commitments, nc_transition ─────
# Sam approved COBIx's plan for #4510 on 2026-12-10 (6:36 AM PT) and the go-ahead
# at 9:19 AM PT. A college reports a completed noncredit-to-credit CPL transition
# commitment on the public funding page (cpl_funding_nc_transition, #4510 PR 2):
#   course            (A) a noncredit CPL course
#   counseling_course (B) a college and career exploration counseling course
#   role              (C) a designated noncredit counselor or transition staff member, by role and title only
#   other             (D) up to 300 characters
# An institution counts 1 when it has a standing commitment of kind A, B or C
# (self_attested counts at once, confirmed counts; rejected and removed do not),
# or a D a reviewer confirmed. No fiscal year: the commitment counts across the
# funding period, Dec 1, 2026 to June 30, 2028, which the table's check holds.
# A and B are checked by control number against chatbox_college_courses: that
# table carries no approval date or status, so the check is existence at that
# college alone, and a course COCI does not carry yet still counts (it is
# self-attested); the count of those COCI holds rides nc_transition_coci and the
# receipt line. The noncredit share's minimum conditions (ncLaneGate) still gate
# the funding on the page; this is the measure, never the gate.
#
# The Priority 2 attestation counts too (Sam, 2026-12-12, S800): the college's
# Attest for Priority 2 (cpl_funding_nc_attestation, kind 'p2', #4618) is the
# path the stored outcome's measured-as line names. A 'p2' row counts 1 once CPL
# Initiative staff confirm it (status 'confirmed'; the page's own line: "Once they
# approve it, Priority 2 shows as attested"), in a fiscal year the funding period
# touches (NC_PERIOD: 2026-27, 2027-28). Self-attested, rejected and revoked rows count
# nothing; a 'lead' row is the Noncredit Lead, never Priority 2.
#
# ⚠️ ABSENT, NEVER ZERO, WHEN UNREADABLE: no key, or a failed read of either
# table, leaves every nc_transition key off the artifact, so the outcome reads
# TBA and $0.
NC_TRANS_TABLE = "cpl_funding_nc_transition"
NC_ATTEST_TABLE = "cpl_funding_nc_attestation"
# The funding period, the one Python copy: the SQL window
# (cpl_funding_nc_transition_window) and cpl_funding.js's NC_TRANS_WINDOW hold the
# same two dates, and tests/funding_nc_transition_test.py (8j) fails if they part.
NC_PERIOD = ("2026-12-01", "2028-06-30")


def fiscal_year_of(iso):
    """The CCC fiscal year a date falls in (July 1 to June 30), as '2026-27'."""
    y, m = int(iso[:4]), int(iso[5:7])
    start = y if m >= 7 else y - 1
    return f"{start}-{(start + 1) % 100:02d}"


def fiscal_years_between(start_iso, end_iso):
    """Every fiscal year a period touches, first to last."""
    first, last = int(fiscal_year_of(start_iso)[:4]), int(fiscal_year_of(end_iso)[:4])
    return [f"{y}-{(y + 1) % 100:02d}" for y in range(first, last + 1)]


NC_P2_FISCAL_YEARS = frozenset(fiscal_years_between(*NC_PERIOD))
NC_TRANS_STANDING = frozenset({"self_attested", "confirmed"})
NC_TRANS_AT_ONCE = frozenset({"course", "counseling_course", "role"})
NC_TRANS_COURSE_KINDS = frozenset({"course", "counseling_course"})


def nc_transition_counts_row(row):
    """Does this one commitment count? A, B, C standing; D only confirmed."""
    kind, status = row.get("kind"), row.get("status")
    if kind in NC_TRANS_AT_ONCE:
        return status in NC_TRANS_STANDING
    if kind == "other":
        return status == "confirmed"
    return False


# Sam, 2026-12-15: "yes it counts when submitted" (replacing 2026-12-12, counts once confirmed). A rejected or
# revoked row still drops out; the table's statuses are self_attested, confirmed, rejected, revoked.
NC_P2_COUNTING = frozenset({"self_attested", "confirmed"})


def nc_p2_attestation_counts(row):
    """Does this one attestation count toward Priority 2? A 'p2' row,
    submitted (self_attested) or confirmed, in a funding-period fiscal year;
    rejected and revoked rows do not (Sam, 2026-12-15)."""
    return (row.get("kind") == "p2" and row.get("status") in NC_P2_COUNTING
            and str(row.get("fiscal_year") or "") in NC_P2_FISCAL_YEARS)


def _rest_get(url, key, urlopen=None):
    import urllib.request
    urlopen = urlopen or urllib.request.urlopen
    req = urllib.request.Request(url, headers={"apikey": key, "Authorization": f"Bearer {key}"})
    with urlopen(req, timeout=120) as resp:
        return json.loads(resp.read().decode("utf-8"))


def fetch_nc_transitions(argv, urlopen=None):
    """{'commitments': [...], 'coci': [...], 'attestations': [...]} from
    `--nc-transitions FILE` (tests, a local run), else the live tables with
    SUPABASE_SERVICE_KEY, else None. The service role reads the control number
    and the attestation's college, kind, status and fiscal year; nothing here
    reads a name, an email or the description."""
    if "--nc-transitions" in argv:
        with open(argv[argv.index("--nc-transitions") + 1], encoding="utf-8") as f:
            return json.load(f)
    key = os.environ.get("SUPABASE_SERVICE_KEY", "")
    if not key:
        print("funding-performance: SUPABASE_SERVICE_KEY unset; nc_transition stays absent (TBA).")
        return None
    import urllib.parse
    base = os.environ.get("SUPABASE_URL", "https://hvuwhnbuahrtptokpqfh.supabase.co") + "/rest/v1/"
    try:
        rows = _rest_get(base + NC_TRANS_TABLE + "?select=college,kind,status,control_number", key, urlopen)
        attests = _rest_get(base + NC_ATTEST_TABLE + "?select=college,kind,status,fiscal_year&kind=eq.p2",
                            key, urlopen)
        cns = sorted({str(r.get("control_number") or "").strip() for r in rows
                      if r.get("kind") in NC_TRANS_COURSE_KINDS and str(r.get("control_number") or "").strip()})
        coci = []
        for i in range(0, len(cns), 100):
            inlist = ",".join('"' + c.replace('"', "") + '"' for c in cns[i:i + 100])
            coci += _rest_get(base + "chatbox_college_courses?select=college,control_number&control_number=in." +
                              urllib.parse.quote("(" + inlist + ")", safe=""), key, urlopen)
    except Exception as e:  # non-fatal: the outcome reads TBA, the rest of the artifact stands
        print(f"funding-performance: {NC_TRANS_TABLE} read failed ({e}); nc_transition stays absent (TBA).")
        return None
    return {"commitments": rows, "coci": coci, "attestations": attests}


def nc_transition_counts(data, resolve, feeder_resolve, keys=()):
    """Institution key -> {nc_transition, nc_transition_coci}, plus unmatched
    college names. Every key in `keys` gets a measured 0 when it has no
    counting commitment (the table was read). Counts only: no name, title or
    control number leaves this function."""
    def inst_key(name):
        return feeder_resolve(name) or resolve(name)

    held = set()
    for c in data.get("coci") or []:
        k = inst_key(c.get("college"))
        cn = str(c.get("control_number") or "").strip().upper()
        if k and cn:
            held.add((k, cn))
    out = {k: {"nc_transition": 0, "nc_transition_coci": 0} for k in keys}
    unmatched = []
    for r in data.get("commitments") or []:
        k = inst_key(r.get("college"))
        if not k:
            unmatched.append(r.get("college"))
            continue
        rec = out.setdefault(k, {"nc_transition": 0, "nc_transition_coci": 0})
        if not nc_transition_counts_row(r):
            continue
        rec["nc_transition"] = 1
        if r.get("kind") in NC_TRANS_COURSE_KINDS:
            cn = str(r.get("control_number") or "").strip().upper()
            if cn and (k, cn) in held:
                rec["nc_transition_coci"] += 1
    for r in data.get("attestations") or []:
        k = inst_key(r.get("college"))
        if not k:
            unmatched.append(r.get("college"))
            continue
        rec = out.setdefault(k, {"nc_transition": 0, "nc_transition_coci": 0})
        if nc_p2_attestation_counts(r):
            rec["nc_transition"] = 1
    return out, sorted({n for n in unmatched if n})


def main():
    ds, src = _load_input(sys.argv[1:])
    out = OUT_JS
    if "--out" in sys.argv:
        out = sys.argv[sys.argv.index("--out") + 1]
    if ds is None:
        print(f"funding-performance: no CustomReport input / {VIEW} view found "
              f"(src={src}) — keeping the existing artifact, exiting 0.")
        return
    cm = ds["col_map"]
    i_col = cm.get("College", 0)
    i_tcr = cm.get("Transcribed Credits")
    i_ecr = cm.get("Eligible Credits")
    i_acr = cm.get("Applied Credits")
    i_pot = cm.get("Potential Student")
    i_test = cm.get("Test Student")
    i_sid = cm.get("MAP Internal StudentID")
    i_type = cm.get("CPL Type Description")
    i_loc2 = cm.get("LocID2")
    i_origin = cm.get("Origin")
    # The CPL lifecycle attestation (Sam -> Pedro, 2026-09-01): boolean fields
    # for the lifecycle steps, upload through transcribe. The one the funding
    # model reads is the counselor step.
    #
    # ✅ CONFIRMED 2026-09-02. MAP serves it as `Counselor_Verified` on
    # View_StudentAggregatedValues_APIDataset — '0'/'1' strings, enumerated
    # from the API itself (kb/_probe_lifecycle_checks.py, PR #1437) and ruled
    # by Sam the same day: "the one we are focused on for the funding is
    # counselor verified, which shows us that they met with a counselor and
    # discussed their options." Counselor ALONE: `Student_Verified` is a
    # separate check that usually travels with it (3,072 rows shared, 357 /
    # 221 apart on 2026-09-02) and is NOT read here.
    #
    # The older candidate spellings stay behind the real one so a renamed feed
    # still resolves, and the match is printed so the cutover is verifiable in
    # the run log rather than inferred from a number.
    ACCEPT_CANDIDATES = ("Counselor_Verified", "Counselor Step", "Counselor",
                         "CPL Plan Accepted", "Plan Accepted", "Accepted",
                         "Counseling Step")
    accept_col = next((k for k in ACCEPT_CANDIDATES if k in cm), None)
    i_accept = cm[accept_col] if accept_col is not None else None
    if i_tcr is None or i_sid is None:
        print("funding-performance: required columns missing — exiting 0 without changes.")
        return

    resolve = _name_resolver()
    feeder_resolve = _feeder_resolver()
    # `pa` only exists when the pull carried the Applied Credits column. It is
    # OMITTED rather than emitted as zeros when the column is absent: a present-
    # but-all-zero `pa` would read to earnFraction() as "feed published, this
    # college posted nothing" and pay every college $0 on a column we simply
    # never asked for. Absent keys are the honest shape for absent data.
    has_applied = i_acr is not None
    # PPA (added 2026-08-27 per Sam) = APPLIED units among PORTAL-ORIGIN students
    # (Potential Student = Yes). This is the measure the Year-1 Access metric has
    # been asking for since it was written: "Applied units ... for students
    # originating from either CPL Portal, College CPL Landing Page, or batch
    # upload". Sam, 2026-08-27: "Potential Student ... is our temporary field
    # indicating it was submitted from a landing page or the portal ... count
    # every instance of Yes as meeting these metrics."
    #
    # ⚠️ IT IS NOT `pa` RESTRICTED — IT IS `pa`'s COMPLEMENT. Every other metric
    # here carries `and not is_potential`, so pe/pa/p2/p3 describe the DOCUMENTED
    # cohort and deliberately EXCLUDE portal-origin students; `pp` was the only
    # measure of that population and it is gated on TRANSCRIBED. So there was no
    # applied-among-portal-origin figure at all, and scoring Access on `pa` would
    # have measured the exact set of students the metric excludes.
    #
    # TEMPORARY BY DESIGN. MAP is replacing this Yes/No with an explicit `Origin`
    # (Student Portal / Landing Page / Batch / College Entered) plus a `LocID2`
    # naming the noncredit location a record came from. When those land, this
    # measure narrows to the named origins and the noncredit lane gets its own
    # cut of the same rung — see METRIC_SOURCES in cpl_funding.js.
    metrics = ("pe", "pa", "ppa", "p2", "p3", "pp") if has_applied else ("pe", "p2", "p3", "pp")
    if not has_applied:
        print("funding-performance: NOTE — 'Applied Credits' not in this pull; "
              "pa/pa_u omitted (not zeroed). Check fetch_custom_report.py's column list.")
    # ── the consolidated three (Sam, 2026-09-01) ─────────────────────────
    # `ppe` = ELIGIBLE units among portal-origin students, the Access band's
    # measure once Sam ruled "filter now". It needs no new column — Potential
    # Student is already in the pull — so unlike pac it emits from today's feed.
    #
    # ⚠️ IT IS pe's COMPLEMENT, NOT pe FILTERED, exactly as ppa is pa's: every
    # pe/pa/p2/p3 hit below carries `and not is_potential`. Reading ppe as a
    # narrowing of pe would score Access on the cohort its own wording excludes,
    # which is the error the ppa block above exists to document.
    metrics = metrics + ("ppe",)
    # `pac` = APPLIED units on an accepted Student CPL Plan. OMITTED (not zeroed)
    # until the pull carries the attestation column — same shape as pa and the
    # nc_* keys, because a present-but-all-zero key reads to earnFraction() as
    # "the feed published and this college posted nothing" and would pay every
    # college $0 on a column we never asked for.
    # `ptc` = TRANSCRIBED units for students whose Counselor step is checked (Sam,
    # 2026-09-23, his Scenario 3 sheet, item 1: "We have the transcribed CPL in
    # the dataset as well as the counselor step boolean indicator, so combining
    # them should work"). The same attestation as pac on the transcribed rung,
    # omitted with it when the column is absent.
    has_accept = i_accept is not None
    if has_accept:
        metrics = metrics + ("pac", "ptc")
        print(f"funding-performance: attestation column {accept_col!r} is in this pull — "
              "emitting pac/pac_u and ptc/ptc_u (applied and transcribed units with the "
              "Counselor step checked).")
    else:
        print("funding-performance: NOTE — no CPL lifecycle attestation column in this pull; "
              "pac/pac_u and ptc/ptc_u omitted (not zeroed). Expected `Counselor_Verified` on "
              "View_StudentAggregatedValues_APIDataset (fetched daily since 2026-09-02); "
              "srcDelivered() reads the absence as undelivered.")
    # ── ORIGINATION (2026-08-31, the N2 b gate) ──────────────────────────
    # The nc_* keys exist only when the pull carries `LocID2` — the same
    # OMITTED-not-zeroed shape as `pa`: srcDelivered() in cpl_funding.js asks
    # the artifact whether a key is there, and an absent key is what keeps the
    # noncredit shares at the honest "no feed yet" $0 rather than a measured
    # zero. The day the column lands these keys appear and the 2026-08-27
    # METRIC_SOURCES wiring starts returning real values with no consumer edit.
    has_loc2 = i_loc2 is not None
    if has_loc2:
        metrics = metrics + ("nc_pe", "nc_pa", "nc_pt")
        print("funding-performance: 'LocID2' is in this pull — emitting the "
              "nc_* origination measures and the origination block.")
    else:
        print("funding-performance: NOTE — 'LocID2' not in this pull; the nc_* "
              "origination measures and the origination block are omitted (not "
              "zeroed). They appear the day MAP ships the origination fields.")
    if i_origin is not None:
        print("funding-performance: NOTE — an 'Origin' column arrived. Its value "
              "histogram is emitted as `origin_values` for verification; the ppa "
              "cutover from 'Potential Student' to named origins stays PENDING "
              "until the value spellings are confirmed (a guessed match could "
              "silently zero the Access priority).")
    resolve_origin = _origin_resolver() if has_loc2 else None
    origin_scopes = _origin_scopes() if has_loc2 else {}
    seen = {m: set() for m in metrics}          # per-(college,sid) dedupe
    state_seen = {m: set() for m in metrics}    # statewide distinct (cross-college dedupe by sid)
    counts = {}                                 # funding-name -> {pe,p2,p3,pp}
    unmatched = {}
    state = {m: 0 for m in metrics}
    # ── UNIT sums (2026-07-31) ───────────────────────────────────────────
    # The FTES priority metrics need UNITS, not student counts. The unit value
    # rides the SAME first-seen-per-(college,sid) guard as its count, so a unit
    # sum and its student count always describe exactly the same set of students
    # — which is what makes "units per student" meaningful and lets one
    # suppression decision cover both.
    #
    # Grain caveat: the source view requests dimensional columns (Catalog Year,
    # CPL Mode of Learning, CPL Type Description) alongside the student id, so a
    # student MAY have several rows. Taking the FIRST row per (college, sid)
    # matches the existing count semantics exactly and can only ever UNDER-count;
    # a naive sum would silently DOUBLE-count if the rows are redundant repeats
    # (which is what the test fixture assumes). MAP's own per-college totals are
    # read below as an independent cross-check so the real grain is measured
    # rather than assumed.
    UNIT_METRICS = tuple(m for m in ("pe", "pa", "ppa", "ppe", "pac", "ptc", "p3", "pp",
                                     "nc_pe", "nc_pa", "nc_pt") if m in metrics)
    unit_of = {"pe": "ecr", "pa": "acr", "ppa": "acr", "ppe": "ecr", "pac": "acr",
               "ptc": "tcr", "p3": "tcr", "pp": "tcr",
               "nc_pe": "ecr", "nc_pa": "acr", "nc_pt": "tcr"}
    units = {}                                  # funding-name -> {pe_u,p3_u,pp_u}
    unmatched_units = {}
    state_units = {m: 0.0 for m in UNIT_METRICS}
    feeder_counts = {}                          # feeder-short -> {pe}  (F1 eligible headcount)
    feeder_seen = set()                         # per-(feeder,sid) dedupe
    # ── ORIGINATION accumulators (only fed when has_loc2) ────────────────
    ORIG_RUNGS = (("pe", "ecr"), ("pa", "acr"), ("pt", "tcr"))
    orig_matrix = {}        # origin short -> receiving funding name -> {pe,pe_u,pa,pa_u,pt,pt_u}
    orig_seen = set()       # per-(origin, college, sid, rung) dedupe
    orig_tot = {}           # origin short -> {nc_pe..nc_pt_u} — SCOPED, student grain
    orig_tot_seen = set()   # per-(origin, sid, rung) dedupe
    unmatched_origins = {}  # raw LocID2 value -> distinct-student set (masked on emit)
    origin_values = {}      # raw Origin value -> row count (verification only)
    # ── CPL TYPE split (2026-08-06) ──────────────────────────────────────
    # Per-college distinct-student counts BY `CPL Type Description`, for the
    # funnel rungs pe/pa/p3. Two questions it answers, neither of which the
    # undifferentiated counts can:
    #   1. Is a college's CPL practice still ONLY the military/JST lane? (The
    #      JST upload creates the CPL Plan and the DD-214/JST Basic Training
    #      rows auto-apply against an already-articulated exhibit, so a college
    #      can post applied credit without ever performing the per-CR
    #      articulation step it is actually being asked to do.)
    #   2. Is a transcribed figure real lifecycle work, or a BATCH? Batch
    #      Cx/AP/IB uploads land already-transcribed by construction (the
    #      students are in the college SIS and are merely being surfaced in
    #      MAP — Sam, 2026-08-06), so an undifferentiated transcribed count
    #      rewards batch loading and real counselling identically.
    #
    # COUNTS ONLY — deliberately no unit sums per type. Each source row carries
    # the student's TOTAL credit figures, not that type's portion (the
    # unit_crosscheck below reads ~1.005 against MAP's own totals, i.e. the
    # extra rows are redundant REPEATS, not partitions). Summing units per type
    # would therefore attribute a student's whole total to every type they
    # carry. Distinct-student counts are safe under repeats; unit sums are not.
    has_type = i_type is not None
    if not has_type:
        print("funding-performance: NOTE — 'CPL Type Description' not in this pull; "
              "cpl_types omitted (not zeroed). Check fetch_custom_report.py's column list.")
    TYPE_METRICS = tuple(m for m in ("pe", "pa", "p3") if m in metrics)
    type_counts = {}                            # funding-name -> type -> {pe,pa,p3}
    type_seen = set()                           # per-(college,type,sid,metric) dedupe
    state_types = {}                            # type -> {pe,pa,p3}
    state_type_seen = set()                     # per-(type,sid,metric) dedupe
    partner_stems = _partner_stems()
    partners_skipped = {}                       # partner name -> rows skipped (names only on emit)
    non_ccc_stems = {_stem(n) for n in NON_CCC_INSTITUTIONS}
    non_ccc_skipped = {}                        # institution name -> rows skipped (names only on emit)
    rowno = 0
    for row in ds["rows"]:
        rowno += 1
        college = (row[i_col] or "").strip()
        if not college or college in TEST_COLLEGES:
            continue
        if _stem(college) in partner_stems:
            partners_skipped[college] = partners_skipped.get(college, 0) + 1
            continue
        if _stem(college) in non_ccc_stems:
            non_ccc_skipped[college] = non_ccc_skipped.get(college, 0) + 1
            continue
        if i_test is not None and (row[i_test] or "").strip().lower() == "yes":
            continue
        # pe/p2/p3 count DOCUMENTED students (Potential excluded, as before); the
        # new `pp` counts PORTAL-ORIGIN students (Potential Student = Yes) with
        # transcribed CPL — the "from the CPL Student Portal / Landing Page"
        # metric (added 2026-07-27 per Sam; a tiny, mostly-test cohort until the
        # Portal launches). We no longer skip Potential rows outright — we route
        # them to pp instead.
        is_potential = i_pot is not None and (row[i_pot] or "").strip().lower() == "yes"
        # The lifecycle attestation. MAP has not confirmed how the boolean is
        # rendered on the wire, so every truthy spelling a boolean column
        # plausibly carries is accepted — and nothing else is, so an unexpected
        # value reads False and shows up as a missing measure rather than as a
        # silently inflated one.
        accepted = i_accept is not None and (row[i_accept] or "").strip().lower() in (
            "true", "yes", "y", "1", "t")
        # `Origin` value histogram — verification only, so the ppa cutover to
        # named origins can be made on CONFIRMED spellings, never guessed ones.
        if i_origin is not None:
            _ov = (row[i_origin] or "").strip()
            if _ov:
                origin_values[_ov] = origin_values.get(_ov, 0) + 1
        try:
            tcr = float((row[i_tcr] or "0").strip() or 0)
        except ValueError:
            continue
        try:
            ecr = float((row[i_ecr] or "0").strip() or 0) if i_ecr is not None else 0.0
        except ValueError:
            ecr = 0.0
        try:
            acr = float((row[i_acr] or "0").strip() or 0) if has_applied else 0.0
        except ValueError:
            acr = 0.0
        if tcr <= 0 and ecr <= 0 and acr <= 0:
            continue
        sid = (row[i_sid] or "").strip()
        # Origination (2026-08-31): `LocID2` names the noncredit origin. Only a
        # RESOLVED known location feeds the money-bearing nc_* measures; an
        # unknown value is surfaced in unmatched_origins, never guessed onto an
        # institution (NULL-when-unknown / never-defaulted is the ruled
        # invariant — a wrong origin misdirects funding).
        loc2 = (row[i_loc2] or "").strip() if has_loc2 else ""
        nc_origin = resolve_origin(loc2) if loc2 else None
        if loc2 and not nc_origin:
            unmatched_origins.setdefault(loc2, set()).add(sid or f"row{rowno}")
        fname = resolve(college)
        if not fname:
            # Not a funding college — is it a noncredit FEEDER campus? If so, count
            # its F1 eligible headcount (distinct students with eligible units in
            # MAP; same "eligible" measure as `pe`, Potential/Test excluded) and
            # DON'T route it to `unmatched`. Empty until campuses attach exhibits.
            fshort = feeder_resolve(college)
            if fshort:
                if ecr > 0 and not is_potential:
                    fk = (fshort, sid) if sid else (fshort, f"row{rowno}")
                    if fk not in feeder_seen:
                        feeder_seen.add(fk)
                        feeder_counts.setdefault(fshort, {"pe": 0})["pe"] += 1
                continue
        bucket = counts if fname else unmatched
        ubucket = units if fname else unmatched_units
        key = fname or college
        rec = bucket.setdefault(key, {m: 0 for m in metrics})
        urec = ubucket.setdefault(key, {m + "_u": 0.0 for m in UNIT_METRICS})
        for metric, hit in (("pe", ecr > 0 and not is_potential),
                            # `pa` is guarded by has_applied via acr staying 0.0
                            # when the column is absent, so the hit never fires.
                            ("pa", acr > 0 and not is_potential),
                            ("p3", tcr > 0 and not is_potential),
                            ("p2", tcr >= P2_MIN_UNITS and not is_potential),
                            ("pp", tcr > 0 and is_potential),
                            # The mirror of `pa` on the other side of the
                            # partition: same rung, opposite cohort.
                            ("ppa", acr > 0 and is_potential),
                            # ELIGIBLE on the portal side of the same partition
                            # — the Access band's measure (Sam, 2026-09-01).
                            ("ppe", ecr > 0 and is_potential),
                            # The accepted Student CPL Plan. Guarded by `accepted`
                            # staying False when the column is absent, so the hit
                            # never fires then (the `pa` pattern). Deliberately NO
                            # is_potential condition: the attestation is a thing
                            # done for one student regardless of how they arrived,
                            # so it spans BOTH cohorts rather than picking a side.
                            ("pac", acr > 0 and accepted),
                            # The same attestation on the TRANSCRIBED rung (Sam,
                            # 2026-09-23). Both cohorts, like pac.
                            ("ptc", tcr > 0 and accepted),
                            # Noncredit-origin cut (2026-08-31): the receiving
                            # college's funnel among students whose LocID2
                            # resolves to a known noncredit location. Guarded by
                            # nc_origin staying None when the column is absent,
                            # so the hits never fire then (the `pa` pattern).
                            # Deliberately NO is_potential condition — Origin/
                            # LocID2 are what replace that temporary flag.
                            ("nc_pe", ecr > 0 and nc_origin is not None),
                            ("nc_pa", acr > 0 and nc_origin is not None),
                            ("nc_pt", tcr > 0 and nc_origin is not None)):
            if not hit:
                continue
            k = (key, sid) if sid else (key, f"row{rowno}")
            if k not in seen[metric]:
                seen[metric].add(k)
                rec[metric] += 1
                # Units ride the SAME guard as the count — same students, so the
                # two are always describing the same set.
                if metric in UNIT_METRICS:
                    val = {"ecr": ecr, "acr": acr, "tcr": tcr}[unit_of[metric]]
                    urec[metric + "_u"] += val
                    # STATEWIDE units are a plain SUM of the per-college sums, NOT
                    # sid-deduped like the counts: units are awarded per college, so
                    # a student with CPL at two colleges legitimately contributes
                    # both. (Measured on the live feed: cross-college overlap is
                    # ~12 students in 43,000, so the two readings barely differ --
                    # but summing is the semantically correct one.)
                    state_units[metric] += val
            # Statewide COUNTS keep their own cross-college dedupe by student id.
            sk = sid if sid else f"row{rowno}"
            if sk not in state_seen[metric]:
                state_seen[metric].add(sk)
                state[metric] += 1
        # Origination matrix + scoped totals (funding colleges only — the
        # receiving side of an originated record is a credit college). The
        # SCOPED totals are computed here at the student grain, deduped per
        # (origin, student, rung), so a masked matrix cell never
        # subtracts from the figure the trio's earn-out reads.
        if nc_origin is not None and fname:
            _sk = sid if sid else f"row{rowno}"
            _scope = origin_scopes.get(nc_origin, set())
            _scoped = _scope is None or fname in _scope
            for _rung, _field in ORIG_RUNGS:
                _val = {"ecr": ecr, "acr": acr, "tcr": tcr}[_field]
                if _val <= 0:
                    continue
                _mk = (nc_origin, fname, _sk, _rung)
                if _mk not in orig_seen:
                    orig_seen.add(_mk)
                    _cell = orig_matrix.setdefault(nc_origin, {}).setdefault(
                        fname, {r + s: 0 for r, _f in ORIG_RUNGS for s in ("", "_u")})
                    _cell[_rung] += 1
                    _cell[_rung + "_u"] += _val
                if _scoped:
                    _tk = (nc_origin, _sk, _rung)
                    if _tk not in orig_tot_seen:
                        orig_tot_seen.add(_tk)
                        _tot = orig_tot.setdefault(nc_origin, {
                            "nc_" + r + s: 0 for r, _f in ORIG_RUNGS for s in ("", "_u")})
                        _tot["nc_" + _rung] += 1
                        _tot["nc_" + _rung + "_u"] += _val
        # CPL-type split — funding colleges only (the `unmatched` bucket already
        # exists for name-join visibility and doesn't need a type breakdown).
        # A student carrying rows of two types counts once under EACH; the
        # dedupe key is (college, type, sid, metric), so repeated rows of the
        # same type still count once.
        if has_type and fname:
            ctype = (row[i_type] or "").strip()
            if ctype:
                trec = type_counts.setdefault(fname, {}).setdefault(
                    ctype, {m: 0 for m in TYPE_METRICS})
                srec = state_types.setdefault(ctype, {m: 0 for m in TYPE_METRICS})
                sid_key = sid if sid else f"row{rowno}"
                for metric, hit in (("pe", ecr > 0 and not is_potential),
                                    ("pa", acr > 0 and not is_potential),
                                    ("p3", tcr > 0 and not is_potential)):
                    if not hit or metric not in TYPE_METRICS:
                        continue
                    tk = (fname, ctype, sid_key, metric)
                    if tk not in type_seen:
                        type_seen.add(tk)
                        trec[metric] += 1
                    stk = (ctype, sid_key, metric)
                    if stk not in state_type_seen:
                        state_type_seen.add(stk)
                        srec[metric] += 1

    # No count is exempt from the mask (Sam, 2026-09-03). The 2026-07-27 `pp`
    # carve-out, its 2026-08-27 `ppa` extension and the 2026-09-03 `ppe` fix
    # all existed because a masked count EARNED NOTHING in the tab; the unit
    # sums now carry the money regardless of the mask, so the carve-out's
    # reason is gone, and a public "under 10" rule keeps no exception for one
    # group of students. The set stays as the seam, empty.
    NO_SUPPRESS = set()

    def suppress(bucket, ubucket=None):
        outb = {}
        for name, rec in sorted(bucket.items()):
            o = {}
            urec = (ubucket or {}).get(name, {})
            for metric in metrics:
                n = rec.get(metric, 0)
                hide = metric not in NO_SUPPRESS and 0 < n < SUPPRESS_BELOW
                if hide:
                    o[metric] = None
                    o[metric + "_suppressed"] = True
                else:
                    o[metric] = n
                # UNIT sums are never masked (Sam, 2026-09-03: "compute the
                # numbers in the FTES total and funding"). They describe credit,
                # not people, and they are what earnFraction() prices — a masked
                # count that earned nothing had left 54 small-portal colleges at
                # $0 on Access. The public page coarsens the DOLLARS instead.
                uk = metric + "_u"
                if uk in urec:
                    o[uk] = round(urec[uk], 2)
            outb[name] = o
        # COMPLEMENTARY masking (the subtraction threat, as suppress_type_map
        # does for types): exactly one masked college for a metric would be
        # recoverable from the statewide figure minus the visible ones, so the
        # smallest visible college is masked too. Counts only; units stay.
        for metric in metrics:
            hidden = [n for n, o in outb.items() if o.get(metric + "_suppressed")]
            if len(hidden) != 1:
                continue
            visible = [(o[metric], n) for n, o in outb.items()
                       if isinstance(o.get(metric), (int, float)) and o[metric] > 0]
            if not visible:
                continue
            _, n2 = min(visible)
            outb[n2][metric] = None
            outb[n2][metric + "_suppressed"] = True
            outb[n2][metric + "_complementary"] = True
        return outb

    def suppress_feeders(bucket):
        out = {}
        for short, rec in sorted(bucket.items()):
            n = rec.get("pe", 0)
            if 0 < n < SUPPRESS_BELOW:
                out[short] = {"pe": None, "pe_suppressed": True}
            else:
                out[short] = {"pe": n}
        return out

    def _suppress_type_rec(rec):
        o = {}
        for metric in TYPE_METRICS:
            n = rec.get(metric, 0)
            if 0 < n < SUPPRESS_BELOW:
                o[metric] = None
                o[metric + "_suppressed"] = True
            else:
                o[metric] = n
        return o

    def suppress_type_map(types):
        # Drop all-zero types: a row can register a type while hitting none of
        # pe/pa/p3 (a Potential-Student row routes to `pp` only), which would
        # otherwise emit an empty cell that reads as a measured zero.
        live = {t: r for t, r in sorted(types.items())
                if any(r.get(m, 0) for m in TYPE_METRICS)}
        out = {t: _suppress_type_rec(r) for t, r in live.items()}
        # COMPLEMENTARY SUPPRESSION (the privacy ADR's subtraction threat).
        # A lone suppressed cell is recoverable: subtract the visible types from
        # the college's own count and the hidden one falls out. Multi-type
        # students blunt that (the types deliberately over-count, so the residual
        # is an upper bound rather than an equality) — but a college where no
        # student holds two types leaks the cell exactly. So whenever a metric
        # has exactly ONE suppressed type, hide the smallest visible one too.
        for metric in TYPE_METRICS:
            hidden = [t for t, r in live.items()
                      if 0 < r.get(metric, 0) < SUPPRESS_BELOW]
            if len(hidden) != 1:
                continue
            visible = [(r.get(metric, 0), t) for t, r in live.items()
                       if r.get(metric, 0) >= SUPPRESS_BELOW]
            if not visible:
                continue                     # nothing to subtract from; no leak
            _, t = min(visible)
            out[t][metric] = None
            out[t][metric + "_suppressed"] = True
        return out

    def suppress_types(bucket):
        out = {}
        for name, types in sorted(bucket.items()):
            rec = suppress_type_map(types)
            if rec:
                out[name] = rec
        return out

    payload = {
        "as_of": (ds["generated_at"] or "").split("T")[0] or date.today().isoformat(),
        "basis": ("MAP " + VIEW + " — distinct students per college; "
                  "Test students and test colleges excluded; "
                  "P2 = transcribed CPL units >= 6, P3 = any transcribed CPL, "
                  "PE = any eligible CPL units identified, "
                  "PA = any APPLIED CPL units (the middle funnel rung: eligible -> applied "
                  "-> transcribed; unlike eligible it does not carry the ACE/JST skill-level "
                  "duplication, and unlike eligible it is an action the college took), "
                  "PP = portal-origin (Potential Student = Yes) with any transcribed CPL "
                  "(the CPL Student Portal / Landing Page metric; small & mostly test until launch), "
                  "PPA = APPLIED units among those same portal-origin students — the measure the "
                  "Access metric asks for, and NOT a subset of PA: pe/pa/p2/p3 all EXCLUDE "
                  "Potential Student = Yes, so PA and PPA describe disjoint cohorts (per MAP). "
                  "PAC/PTC = APPLIED/TRANSCRIBED units for students whose Counselor step is "
                  "checked (Counselor_Verified), both cohorts; present only when the pull "
                  "carries that column. "
                  "NC_PE/NC_PA/NC_PT = the same three rungs among students whose LocID2 "
                  "resolves to a known noncredit origin (present only when the pull carries "
                  "LocID2; see the `origination` block for the per-origin scoped cuts). "
                  "*_u keys are UNIT sums over exactly the same students as their count "
                  "(first row per college+student, matching the count dedupe); statewide "
                  "unit sums are the plain sum of the per-college sums, NOT sid-deduped, "
                  "because units are awarded per college"),
        "suppress_below": SUPPRESS_BELOW,
        "statewide": dict(state, **{m + "_u": round(state_units[m], 2) for m in UNIT_METRICS}),
        "colleges": suppress(counts, units),
        "unmatched": suppress(unmatched, unmatched_units),
        # F1 (noncredit feeder eligible headcount) — per-feeder short -> {pe}.
        # Empty until the feeders attach exhibits to their NC records in MAP.
        "feeders": suppress_feeders(feeder_counts),
    }
    # CPL-type split — OMITTED (not zeroed) when the pull lacks the column, the
    # same shape `pa` uses: an all-zero breakdown would read as "measured, this
    # college has no non-military CPL" on a column we never asked for.
    if has_type:
        payload["cpl_types"] = suppress_types(type_counts)
        payload["cpl_types_statewide"] = suppress_type_map(state_types)
        payload["cpl_types_note"] = (
            "Distinct-student counts per college per `CPL Type Description`, for the "
            "funnel rungs pe/pa/p3. COUNTS ONLY — no unit sums, because each source row "
            "carries the student's TOTAL credits rather than that type's portion, so a "
            "per-type unit sum would attribute the whole total to every type a student "
            "carries. A student holding two types counts once under each, so the types "
            "do NOT sum to the college's undifferentiated count. Batch Cx/AP/IB uploads "
            "arrive already-transcribed by construction (students already in the college "
            "SIS, surfaced in MAP), so read p3 by type before treating a transcribed "
            "figure as lifecycle work.")
    # Origination block — OMITTED (not zeroed) when the pull lacks LocID2, the
    # same shape `pa` uses. The per-college nc_* keys and the statewide nc_*
    # sums already rode the ordinary machinery above; this block adds the
    # per-origin cuts the one-pool model and its audit surfaces read.
    if has_loc2:
        def _suppress_orig_rec(rec, keys):
            o = {}
            for bk in keys:
                n = rec.get(bk, 0)
                hide = 0 < n < SUPPRESS_BELOW
                o[bk] = None if hide else n
                if hide:
                    o[bk + "_suppressed"] = True
                uk = bk + "_u"
                if uk in rec:
                    o[uk] = round(rec[uk], 2)   # units never mask (2026-09-03)
            return o

        payload["origination"] = {
            "note": ("Noncredit-origin cuts keyed by MAP LocID2 (2026-08-31, the N2 b gate). "
                     "in_scope = each origin institution's originated funnel counted only where "
                     "the receiving college is inside its ruled scope (NOCE/SDCCE: their "
                     "district's credit colleges; Calbright: statewide) — computed at the "
                     "student grain, deduped per (origin, student, rung), so a suppressed "
                     "matrix cell never subtracts from it. This is what the noncredit-only "
                     "institutions' origination earn-out reads: they draw only as originated "
                     "CPL posts, no advances. by_origin = the (origin x receiving college) "
                     "matrix for audit, cell-suppressed per the privacy ADR. Only LocID2 "
                     "values resolving to a KNOWN noncredit location count; unresolved values "
                     "are surfaced in unmatched_origins, never guessed onto an institution."),
            "scopes": {short: ({"scope": "statewide", "colleges": None} if s is None
                               else {"scope": "district", "colleges": sorted(s)})
                       for short, s in origin_scopes.items()},
            "in_scope": {short: _suppress_orig_rec(rec, ("nc_pe", "nc_pa", "nc_pt"))
                         for short, rec in sorted(orig_tot.items())},
            "by_origin": {short: {cn: _suppress_orig_rec(cell, ("pe", "pa", "pt"))
                                  for cn, cell in sorted(cols.items())}
                          for short, cols in sorted(orig_matrix.items())},
            "unmatched_origins": {v: (len(sids) if len(sids) >= SUPPRESS_BELOW
                                      else "<" + str(SUPPRESS_BELOW))
                                  for v, sids in sorted(unmatched_origins.items())},
        }
    if i_origin is not None:
        payload["origin_values"] = dict(sorted(origin_values.items()))
        payload["origin_values_note"] = (
            "Row counts per raw `Origin` value — verification only. The ppa cutover from "
            "'Potential Student' to named origins is made on these CONFIRMED spellings, "
            "never guessed ones.")
    # Cross-check our per-student unit sums against MAP's OWN published per-college
    # totals. Reported, never used to overwrite: a gap is information about the
    # source view's grain, and silently "correcting" to it would mix populations
    # (that view has no Test/Potential filter).
    xcheck = _load_credit_distribution(src, resolve)
    if xcheck:
        # Only cross-check keys we actually produced this run (`pa_u` is absent
        # when the pull carried no Applied Credits column).
        xkeys = tuple(k for k in ("pe_u", "pa_u", "p3_u")
                      if any(k in u for u in units.values()))
        ours = {k: sum(u.get(k, 0.0) for u in units.values()) for k in xkeys}
        theirs = {k: sum(v.get(k, 0.0) for v in xcheck.values()) for k in xkeys}
        payload["unit_crosscheck"] = {
            "source": CREDIT_DIST_VIEW,
            "note": ("MAP's own per-college totals, which include Test/Potential rows we "
                     "exclude — so a small positive gap is expected. A ratio near 2.0 would "
                     "mean our per-student rows are partitions, not repeats, and the "
                     "first-seen reducer is dropping units."),
            "ours": {k: round(v, 2) for k, v in ours.items()},
            "map": {k: round(v, 2) for k, v in theirs.items()},
            "ratio": {k: (round(theirs[k] / ours[k], 4) if ours[k] else None) for k in ours},
        }
        print("funding-performance: unit cross-check vs " + CREDIT_DIST_VIEW + " — "
              + ", ".join("%s ours=%s map=%s ratio=%s" % (
                  k, f"{ours[k]:,.0f}", f"{theirs[k]:,.0f}",
                  (f"{theirs[k]/ours[k]:.3f}" if ours[k] else "n/a")) for k in xkeys))
    else:
        print("funding-performance: unit cross-check unavailable ("
              + CREDIT_DIST_VIEW + " not in the pull) — unit sums unverified this run.")

    # Veteran Star (>=75% of enrolled veterans' JSTs uploaded) — the auto-computed
    # eligibility qualifier for the funding tab's Elig glyph (Sam, 2026-07-27).
    vet = read_veteran_stars(resolve)
    if vet:
        payload["vet_star"] = vet["colleges"]
        payload["vet_star_as_of"] = vet["as_of"]
        payload["vet_star_threshold"] = vet["threshold"]
        payload["vet_star_n"] = vet["n"]
        payload["vet_jst"] = vet["counts"]

    # Goal (C) — the Chancellor's Office import (see read_career_attainment).
    # A college the import does not name reads as a measured zero once ca_u is
    # present statewide, which is what a complete import means.
    career_path = None
    if "--career-import" in sys.argv:
        career_path = sys.argv[sys.argv.index("--career-import") + 1]
    ca = read_career_attainment(resolve, career_path)
    if ca:
        payload["statewide"]["ca_u"] = round(sum(ca["units"].values()), 2)
        for fname, u in ca["units"].items():
            payload["colleges"].setdefault(fname, {})["ca_u"] = round(u, 2)
        if ca["nc_units"]:
            payload["statewide"]["nc_ca_u"] = round(sum(ca["nc_units"].values()), 2)
            for fname, u in ca["nc_units"].items():
                payload["colleges"].setdefault(fname, {})["nc_ca_u"] = round(u, 2)
        payload["career_attainment"] = {
            "as_of": ca["as_of"], "source": ca["source"], "definition": ca["definition"],
            "colleges": len(ca["units"]), "unmatched": ca["unmatched"],
        }
        print(f"funding-performance: career attainment from the {ca['as_of']} import — "
              f"{len(ca['units'])} colleges, ca_u={payload['statewide']['ca_u']:,.1f}"
              + (f", nc_ca_u={payload['statewide']['nc_ca_u']:,.1f}" if ca["nc_units"] else "")
              + (f", {len(ca['unmatched'])} unmatched name(s): " + ", ".join(ca["unmatched"])
                 if ca["unmatched"] else ""))
    # Scenario 4's noncredit outcomes (see nc_outcome_counts).
    nc_data = fetch_nc_counts(sys.argv)
    if nc_data:
        scopes = _origin_scopes()
        xwalk = load_nc_crosswalk(sys.argv)
        warn = exhibits_stale_warning(nc_data)
        if warn:
            print(warn)
        nc_rc = {}
        nc, nc_unmatched = nc_outcome_counts(nc_data, resolve, feeder_resolve, scopes, xwalk, nc_rc,
                                             _nc_exh_count_modes())
        apply_nc_counts(payload, nc, scopes)
        sw = payload["statewide"]
        print(f"funding-performance: noncredit outcomes for {len(nc)} institutions "
              f"(FY {nc_data.get('fiscal_year')}): nc_exh={sw['nc_exh']}, nc_course={sw['nc_course']}, "
              f"nc_cdcp={sw['nc_cdcp']:,}, {len(xwalk)} confirmed crosswalk row(s)"
              + (f"; {len(nc_unmatched)} COCI name(s) unmatched: " + ", ".join(nc_unmatched)
                 if nc_unmatched else ""))
        for line in nc_receipt_lines(nc_rc):
            print(line)
    # Priority 2 (noncredit): transition-support commitments (see nc_transition_counts).
    nt_data = fetch_nc_transitions(sys.argv)
    if nt_data is not None:
        scopes = _origin_scopes()
        keys = set(_funding_college_names()) | set(scopes)
        nt, nt_unmatched = nc_transition_counts(nt_data, resolve, feeder_resolve, keys)
        apply_nc_counts(payload, nt, scopes, ("nc_transition", "nc_transition_coci"))
        sw = payload["statewide"]
        n_rows = len(nt_data.get("commitments") or [])
        n_att = sum(1 for r in nt_data.get("attestations") or [] if nc_p2_attestation_counts(r))
        print(f"funding-performance: nc_transition for {len(nt)} institutions from {n_rows} commitment row(s) "
              f"and {n_att} counting Priority 2 attestation(s): "
              f"{sw['nc_transition']} institution(s) with a counting commitment, "
              f"{sw['nc_transition_coci']} A/B course(s) COCI holds by control number"
              + (f"; {len(nt_unmatched)} college name(s) unmatched: " + ", ".join(nt_unmatched)
                 if nt_unmatched else ""))
    with open(out, "w", encoding="utf-8") as f:
        f.write(
            "// CPL funding priority-metric actuals (P2/P3 + the PE eligible-students\n"
            "// context column) — generated daily by\n"
            "// funding/_build_funding_performance.py from the transient CustomReport\n"
            "// pull. Aggregate, small-cell-suppressed counts ONLY (see\n"
            "// docs/kb-notes/adr-funding-priority-metrics-privacy.md). Do not hand-edit.\n"
            "window.CPL_FUNDING_PERF = " + json.dumps(payload, indent=1, ensure_ascii=False) + ";\n"
        )
    sup = sum(1 for r in payload["colleges"].values() for m in ("p2", "p3") if r.get(m) is None)
    print(f"wrote {os.path.normpath(out)}: {len(payload['colleges'])} colleges "
          f"({sup} suppressed cells), {len(payload['unmatched'])} unmatched, "
          f"{len(payload['feeders'])} feeders (F1 eligible), "
          + (f"origination: {len(orig_tot)} origins in scope, "
             f"{len(unmatched_origins)} unmatched LocID2 values, " if has_loc2 else "")
          + f"statewide pe={state['pe']:,} "
          + (f"pa={state['pa']:,} " if has_applied else "")
          + f"p2={state['p2']:,} p3={state['p3']:,} "
          f"pp={state['pp']:,} "
          + (f"ppa={state['ppa']:,} " if has_applied else "")
          + "| units "
          + " ".join(f"{m}_u={state_units[m]:,.0f}" for m in UNIT_METRICS)
          + f", as_of {payload['as_of']}")
    if partners_skipped:
        print("funding-performance: skipped MAP partner agencies (not CCCs, so outside the funding "
              "model): " + ", ".join(f"{n} ({k} rows)" for n, k in sorted(partners_skipped.items())))
    if non_ccc_skipped:
        print("funding-performance: skipped institutions outside the CCC system (funding goes only to "
              "CCC colleges and campuses): "
              + ", ".join(f"{n} ({k} rows)" for n, k in sorted(non_ccc_skipped.items())))


if __name__ == "__main__":
    main()
