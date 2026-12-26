#!/usr/bin/env python3
"""Load the two new MAP Custom Report views into Supabase STAGING tables.

    python3 kb/_sync_map_custom_reports.py --dry-run          # parse + report
    python3 kb/_sync_map_custom_reports.py                    # needs SUPABASE_SERVICE_KEY

WHAT THIS IS
------------
`fetch_custom_report.py` pulls ten datasets; two of them have never been loaded:

    View_CollegeExhibitCRByCatalogYear_APIDataset  ->  stg_map_college_cr_unit
    View_StudentDetailsCredits_APIDataset          ->  stg_map_student_credit

Both have a live counterpart already (`map_college_cr_unit` 204,714 rows,
`map_student_credit` 537,908). MAP's own counts are higher — +3.07% and +10.02%
— which `cpl_memory: two-student-counts-disagree-indicator-suspected` predicts
is OUR STALENESS RESOLVING rather than a defect. That is a claim to confirm
per-college, which is why this script reports before it writes.

IT WRITES STAGING ONLY, AND THAT IS THE POINT
---------------------------------------------
The live tables are reviewer-gated, feed the Course Credit tab, the College
Action page and both published aggregates, and one of them is student grain.
Replacing them from a runner would put a destructive step somewhere a
half-finished insert leaves a live tab blank. So the swap is a separate gated
SQL step (`docs/map_custom_report_load.md`), exactly as
`docs/map_student_credit_reload.md` established. Nothing live changes here.

MINIMISATION HAPPENS TWICE
--------------------------
`fetch_custom_report.py` decides what we ASK FOR; this decides what we KEEP, and
it keeps less. The view carries student attributes the request already accepted
(Location, CPL Mode, CPL Program, Program, ProgramGoal, Transfer Destination)
and this script deliberately drops every one: nothing downstream reads them, and
a student-grain column with no consumer is pure liability. See HELD_COLUMNS.

`StudentMAPID` never lands. It is salt-hashed (Pedro Campos, ITPI, via Sam
2026-08-19) but it is still a per-student identifier, and the spec we sent MAP
is explicit about the need it serves: "we only ever count distinct students — we
never look one up." So the hash is used to DERIVE a dense surrogate inside the
pull and then discarded.

THE THREE STATUS-SHAPED FIELDS (Sam, 2026-08-19)
------------------------------------------------
Getting these wrong is plausible rather than obvious, so they are named here:

    Status           the ARTICULATION APPROVAL STAGE the row sits at.
                     Example "Initiator" — a MAP approval-cascade role.
    CPLStatusPlan    the action taken on the CR. "Needs Action",
                     "Not Applicable". THE DISPOSITION. Already held.
    CPLPlanStatus    NOT a status. The LIFECYCLE CHECKS, and there can be
                     SEVERAL, pipe-delimited: "CPL Docs |Transcribed".

`Status` and `CPLPlanStatus` are dimensions no table we hold carries, which is
the substantive reason to load this view; freshness is the lesser one.

`CPLPlanStatus` is stored VERBATIM, pipes intact. Splitting it would fix its
grain before anyone has measured it, and a multi-valued checklist is not
something you filter on until it has been given fields.

The sandbox cannot reach *.supabase.co (CLAUDE.md Rule 10c) or the MAP API, so
this is a runner path — .github/workflows/map-custom-report-load.yml.
"""

from __future__ import annotations

import argparse
import datetime as _dt
import glob
import json
import os
import sys
import time
import urllib.error
import urllib.request
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cr_typographic import curator_refs, self_recall, side_by_side, typo_key  # noqa: E402  (kb/, beside this file)

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

SUPABASE_URL = os.environ.get("SUPABASE_URL", "https://hvuwhnbuahrtptokpqfh.supabase.co")
BATCH = 5000

# A gateway error is not an answer (S317). Twice in September an HTTP 5xx said
# nothing about what Postgres did: on 2026-09-18 a 504 on the promotion printed
# "rolled back" over a promotion that had committed (map_data_loads 35), and on
# 2026-09-30 a 520 on one 5,000-row staging batch ended the night's load, so
# live kept the day before. A transient failure is now followed by a read-back,
# never by a guess. RETRY_WAITS is the wait before each read-back, and its
# length is the number of times a batch may be sent again.
RETRY_WAITS = (15, 45, 90)
PROMOTE_POLL, PROMOTE_WAIT = 30, 600
_sleep = time.sleep  # the tests replace it

# How many of the lexicographically-smallest student hashes to retain as the
# salt-rotation sketch. A uniform sample of the key set, so overlap between
# consecutive pulls estimates their Jaccard similarity. 2,000 of ~42,000 is
# enough to make "stable" and "rotated" unmistakable without holding a hash per
# student.
SKETCH_N = 2000
# A page of the previous pull's sketch. Paging stops on an empty page, so a
# server cap smaller than this still reads every hash.
SKETCH_PAGE = 1000

CR_UNIT_VIEW = "View_CollegeExhibitCRByCatalogYear_APIDataset"
STUDENT_VIEW = "View_StudentDetailsCredits_APIDataset"
# The exhibit catalogue. We do not load its rows — `export_credential_reference`
# already rolls those up — we take exactly two columns from it, because they are
# the ones nothing else carries: the ACE id and what that id IS.
CATALOG_VIEW = "View_ExhibitCRsCatalog_Dataset"
# ACE's own recommendation wording on that view (S678): one catalog row per credit recommendation. Kept, one row
# per distinct (AceID, CreditRecommendation), in map_ace_catalog_cr through map_ace_catalog_cr_load().
ACE_CR_COLUMN = "CreditRecommendation"
ACE_CR_RPC = "rpc/map_ace_catalog_cr_load"
ACE_CR_BATCH = 2000

# ── Column contracts ───────────────────────────────────────────────────────
# Mapped BY NAME, never by position. The API echoes the requested columnName
# array back verbatim — including for an INVALID request (cpl_memory:
# map-api-echoes-requested-columns) — so the echo is the request, and a silent
# reordering upstream would go unseen by a positional read. A missing name is a
# hard failure rather than a null column.

CR_UNIT_COLUMNS = {
    "CollegeID": "college_id",
    "Source Code": "source_code",
    "ExhibitID": "exhibit_id",
    "Credit Recommendation": "credit_rec",
    "College Course": "college_course",
    "CPLStatusPlan": "cpl_status_plan",
    "Catalog Year": "catalog_year",
    "Course Type": "course_type",
    "Student Count": "distinct_students",
    "Potential Credits": "sum_potential_credits",
    "Articulated Credits": "sum_articulated_credits",
    "Applied Credits": "sum_applied_credits",
    "Transcribed Credits": "sum_transcribed_credits",
}

STUDENT_COLUMNS = {
    "CollegeID": "college_id",
    "ExhibitID": "exhibit_id",
    "Course Type": "course_type",
    "Catalog Year": "catalog_year",
    "Credit Recommendation": "credit_rec",
    "CPLStatusPlan": "cpl_status_plan",
    "Status": "status",
    "CPLPlanStatus": "cpl_plan_status",
    "PotentialCredits": "potential_credits",
    "CreditsInReview": "credits_in_review",
    "AppliedCredits": "applied_credits",
    "TranscribedCredits": "transcribed_credits",
    "ArticulatedCredits": "articulated_credits",
    "MilitaryCredits": "military_credits",
    "NonMilitaryCredits": "non_military_credits",
    "ApprenticeshipCredits": "apprenticeship_credits",
}

STUDENT_KEY_COLUMN = "StudentMAPID"

# Fetched and deliberately NOT stored. Listed rather than merely omitted so the
# decision is visible to whoever next widens the load: every one is a student
# attribute with no consumer downstream.
HELD_COLUMNS = {
    "Location": "college name; college_id already identifies the college",
    "CPL Mode": "student attribute, no consumer",
    "CPL Program": "student attribute, no consumer",
    "Program": "student attribute, no consumer",
    "ProgramGoal": "student attribute, no consumer",
    "Transfer Destination": "student attribute, no consumer",
    "College Course": "college-entered free text; held at articulation grain already",
    "Source Code": "held at articulation grain already",
    "CourseCredits": "credit split, no consumer",
    "AreaCredits": "credit split, no consumer",
    "ElectiveCredits": "credit split, no consumer",
    "DefaultAreaCredits": "credit split, no consumer",
    STUDENT_KEY_COLUMN: "per-student identifier; used to derive a surrogate, then discarded",
}

INT_COLUMNS = {"college_id", "distinct_students", "student_key"}

# ── Blank numerics: zero-fill ONLY where the LIVE table says NOT NULL ───────
# The two live tables genuinely disagree, so the rule is per-table and each one
# mirrors its own contract rather than a house style:
#
#   map_college_cr_unit   every numeric is NOT NULL, and live holds 0
#                         (200,106 rows at sum_applied_credits = 0)
#   map_student_credit    applied_credits and transcribed_credits are NULLABLE
#                         and live HOLDS nulls (31,467 / 19,533), so a
#                         zero-fill there would be the same representation
#                         change #1252 removed, in the other direction
#
# Zero is the source's own meaning here, not an invention. The blanks are not
# scattered: on the by-catalog-year view `sum_applied_credits` is blank on
# EXACTLY the 26,953 `Not Applicable` rows and on no other disposition — the API
# omits the value precisely where the recommendation was ruled out. That is what
# map_dataset_sql_for_malone caveat 4 describes: "All four credit fields are 0 on
# unapproved rows. That is correct behaviour, not missing data."
#
# The columns left OUT of these sets are nullable live and stay nullable.
CR_UNIT_ZERO_FILL = {
    "distinct_students", "sum_potential_credits", "sum_articulated_credits",
    "sum_applied_credits", "sum_transcribed_credits",
}
STUDENT_ZERO_FILL = {
    "potential_credits", "credits_in_review", "articulated_credits",
    "military_credits", "non_military_credits", "apprenticeship_credits",
}
NUM_COLUMNS = {
    "sum_potential_credits", "sum_articulated_credits", "sum_applied_credits",
    "sum_transcribed_credits", "potential_credits", "credits_in_review",
    "applied_credits", "transcribed_credits", "articulated_credits",
    "military_credits", "non_military_credits", "apprenticeship_credits",
}


# ── Parsing ────────────────────────────────────────────────────────────────

def find_input(path: str | None) -> str | None:
    """Locate the CustomReport pull. Same resolution order the funding build uses."""
    if path and os.path.exists(path):
        return path
    latest = os.path.join(os.getcwd(), "CustomReport_latest.json")
    if os.path.exists(latest):
        return latest
    cands = sorted(glob.glob(os.path.join(os.getcwd(), "CustomReport_*.json")))
    return cands[-1] if cands else None


def ace_titles(report: list) -> list[dict]:
    """AceID -> Title, from the exhibit catalogue the daily pull already fetches.

    WHY THIS IS HERE AT ALL. `map_student_credit` keys on the ACE exhibit id
    (`MOS-42A-001`), and 4,001 of its Needs Action rows carry a recommendation
    that names no course — "Credit may be granted on the basis of an
    individualized assessment of the student", and nothing more. Sam,
    2026-08-20: *"if there is no course or discipline, it's meaningless and a
    copout on ACE's part."* He is right; the row's remaining content is the
    EXHIBIT, i.e. the training ACE reviewed. `MOS-42A-001` means nothing to a
    counsellor. "Human Resources Specialist" does.

    `fetch_custom_report.py` has asked this view for `AceID` AND `Title` since
    2026-08-14 and stored neither, so the pair has been arriving daily and being
    dropped. That is the cost side of "minimisation happens twice": a column
    kept out for having no consumer is invisible until something needs it.

    Deliberately NOT loading the catalogue's other 11 columns — the rollup owns
    those, and a second copy of a big table is how two numbers start disagreeing.

    `CPLTypeCode` rides along (2026-09-30, sheet 2026-09-30-sierra-credit-source
    item 5): MAP's own six-value type (M · IC · SA · Cx · PR · O), filled on every
    catalogue row. Reading the type off the exhibit id instead mistyped 546 of
    677 Credit by Exam exhibits (their ids start MAPCX, not MAPCBE), and the
    military bucket is `M`. Optional: a view without it yields None, never a guess.
    """
    ds = dataset(report, CATALOG_VIEW)
    if ds is None:
        return []
    cols = [c.strip() for c in (ds.get("columnName") or [])]
    try:
        i_ace, i_title = cols.index("AceID"), cols.index("Title")
    except ValueError:
        # A rename upstream must not pass silently as "no titles today".
        raise SystemExit(
            f"FATAL: {CATALOG_VIEW} no longer exposes AceID and/or Title "
            f"(saw {cols}). The Cx guidance list depends on that pair; fix the "
            "column contract rather than shipping a titleless list.")

    i_type = cols.index("CPLTypeCode") if "CPLTypeCode" in cols else None

    best: dict[str, str] = {}
    types: dict[str, dict[str, int]] = {}
    for row in rows_of(ds):
        if not isinstance(row, list) or len(row) <= max(i_ace, i_title):
            continue
        ace, title = _clean(row[i_ace]), _clean(row[i_title])
        if not ace or not title:
            continue
        # One id, many catalogue rows (a row per credit recommendation). Titles
        # agree in practice; keep the LONGEST rather than the last so an
        # abbreviated variant cannot win by arriving later.
        if len(title) > len(best.get(ace, "")):
            best[ace] = title
        if i_type is not None and len(row) > i_type:
            code = _clean(row[i_type])
            if code:
                votes = types.setdefault(ace, {})
                votes[code] = votes.get(code, 0) + 1
    def _type(ace):
        # The most frequent code across the exhibit's rows; ties break on the
        # code itself so the pick never depends on row order.
        votes = types.get(ace)
        return max(sorted(votes), key=lambda c: votes[c]) if votes else None
    return [{"exhibit_id": k, "title": v, "cpl_type_code": _type(k)}
            for k, v in sorted(best.items())]


class AceCheckFailed(SystemExit):
    """An ACE catalog check failed: the all-digit AceID contract stop or the side-by-side sum check.

    A SystemExit, so a caller that runs the check alone still stops. main() catches it, stores no ACE text
    tonight, lets the MAP load go ahead, and exits 1 at the end (COBIx on #3468, comment 6965997052): the
    ACE text is enrichment beside the MAP load and never holds back map_college_cr_unit or map_student_credit.
    """


def ace_catalog_crs(report: list) -> tuple[list[dict], dict]:
    """One row per distinct (AceID, CreditRecommendation), from the catalog the daily pull already fetches.

    WHY (S678, COBIx item 5 on #3464). The catalog's `CreditRecommendation` is ACE's own wording, and 25,984
    Common CR rows wait on it: without it no MAP wording can be called an exact match to ACE. The pull has asked
    for the column since 2026-08-14 and this file dropped it, the same cost `ace_titles()` above records.

    THE KEY IS AceID. The catalog also carries a numeric `ExhibitID`, a different namespace; this function never
    reads it. An AceID that is all digits is skipped and counted (the table's check constraint refuses one too),
    and when most of them are, the column contract has broken: AceCheckFailed, and main() stores no ACE text.

    THE TEXT IS KEPT AS THE CATALOG SENT IT, trimmed (`_clean`, this file's one convention). `typo_key` rides
    beside it as the typographic rule's comparison key (kb/cr_typographic.py); the text itself is never cleaned.
    A view without the column yields no rows, never a guess.
    """
    ds = dataset(report, CATALOG_VIEW)
    stats = {"catalog_rows": 0, "numeric_ace_id": 0, "blank": 0, "pairs": 0}
    if ds is None:
        return [], stats
    cols = [c.strip() for c in (ds.get("columnName") or [])]
    if "AceID" not in cols or ACE_CR_COLUMN not in cols:
        return [], stats
    i_ace, i_cr = cols.index("AceID"), cols.index(ACE_CR_COLUMN)
    seen: dict[tuple, dict] = {}
    for row in rows_of(ds):
        if not isinstance(row, list) or len(row) <= max(i_ace, i_cr):
            continue
        stats["catalog_rows"] += 1
        ace, cr = _clean(row[i_ace]), _clean(row[i_cr])
        if not ace or not cr:
            stats["blank"] += 1
            continue
        if ace.isdigit():
            stats["numeric_ace_id"] += 1
            continue
        if (ace, cr) not in seen:
            seen[(ace, cr)] = {"exhibit_id": ace, "credit_recommendation": cr, "typo_key": typo_key(cr)}
    kept = stats["catalog_rows"] - stats["blank"]
    if kept and stats["numeric_ace_id"] * 2 > kept:
        raise AceCheckFailed(
            f"FATAL: {stats['numeric_ace_id']:,} of {kept:,} {CATALOG_VIEW} rows carry an all-digit AceID. That is "
            "the catalog's numeric ExhibitID namespace, never an ACE id; fix the column contract before loading.")
    stats["pairs"] = len(seen)
    return [seen[k] for k in sorted(seen)], stats


def report_ace_crs(pairs: list, stats: dict, cr_rows: list) -> dict:
    """Print the catalog's pairs and the MAP-to-ACE side by side from this same pull.

    exact + typographic + differs + ace_missing must equal the distinct MAP (exhibit, wording) pairs counted HERE,
    apart from the classifier, or AceCheckFailed: main() then stores no ACE text and exits 1 after the MAP load.
    side_by_side() adds each pair to one bucket and to its own total together, so comparing the buckets with that total could never fail (the second reader on #3468); a set built
    from the rows directly can disagree with it, and a classifier that drops or double counts a pair is caught.
    """
    map_pairs = [(r.get("exhibit_id"), r.get("credit_rec")) for r in cr_rows]
    sbs = side_by_side(map_pairs, [(p["exhibit_id"], p["credit_recommendation"]) for p in pairs])
    distinct = {((e or "").strip(), (w or "").strip()) for e, w in map_pairs}
    distinct = {x for x in distinct if x[0] and x[1]}
    print(f"\n── {CATALOG_VIEW} → map_ace_catalog_cr ──")
    print(f"   {stats['catalog_rows']:,} catalog rows → {stats['pairs']:,} distinct (AceID, CreditRecommendation) "
          f"pairs on {sbs['ace_exhibits']:,} exhibits; {stats['blank']:,} blank, "
          f"{stats['numeric_ace_id']:,} all-digit ids skipped")
    print(f"   MAP wording beside ACE's, {sbs['map_pairs']:,} MAP pairs with an exhibit id: "
          f"exact {sbs['exact']:,} · typographic only {sbs['typographic']:,} · differs {sbs['differs']:,} · "
          f"ACE text missing {sbs['ace_missing']:,} ({sbs['no_exhibit']:,} with no exhibit id, apart)")
    print(f"   typographic rule on the MAP side: {sbs['map_typo_settled']:,} MAP pairs share an exhibit and a "
          "cleaned wording with another MAP wording (source text unchanged)")
    total = sbs["exact"] + sbs["typographic"] + sbs["differs"] + sbs["ace_missing"]
    if total != len(distinct):
        raise AceCheckFailed(f"FATAL: the side by side does not add up: its buckets hold {total:,} MAP pairs and the "
                         f"pull holds {len(distinct):,} distinct (exhibit, wording) pairs.")
    return sbs


PAIR_MATCH_SOURCE = "map_college_cr_unit vs map_ace_catalog_cr"
PAIR_MATCH_FIELDS = ("map_pairs", "exact", "typographic", "differs", "ace_missing", "no_exhibit")


def pair_match_path(arg: str | None = None) -> str:
    """Where the pair-match file goes: --pair-match-out, else $CR_PAIR_MATCH_OUT, else the runner's temp folder.
    Never a tracked path: kb/status/cr_pair_match.json is built on main by commons-data-main.yml from the artifact."""
    import tempfile
    return arg or os.environ.get("CR_PAIR_MATCH_OUT") or os.path.join(
        os.environ.get("RUNNER_TEMP") or tempfile.gettempdir(), "cr_pair_match.json")


def pair_match(sbs: dict, now: _dt.datetime | None = None) -> dict:
    """The CR card's pair-match measure (Sam, 2026-12-16, D11): MAP's distinct (exhibit, wording) pairs whose
    wording matches ACE's text on the same exhibit, exactly or in type only. Counts only, never a wording."""
    now = now or _dt.datetime.now(_dt.timezone.utc)
    out = {"schema": 1, "measured_at": now.astimezone(_dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
           "source": PAIR_MATCH_SOURCE}
    for k in PAIR_MATCH_FIELDS:
        v = sbs.get(k)
        if not isinstance(v, int) or isinstance(v, bool) or v < 0:
            raise ValueError(f"the side by side has no count for {k}: {v!r}")
        out[k] = v
    out["matched"] = out["exact"] + out["typographic"]
    if out["matched"] + out["differs"] + out["ace_missing"] != out["map_pairs"]:
        raise ValueError("the pair-match buckets do not add up to map_pairs")
    return out


def write_pair_match(sbs: dict, path: str) -> dict:
    """Write the pair-match file; a failure is logged and never fails the load (the MAP load is live by now)."""
    try:
        doc = pair_match(sbs)
        os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(doc, f, indent=1)
            f.write("\n")
    except (OSError, ValueError) as e:
        print(f"::warning::the CR pair-match file was not written: {e}")
        return {}
    print(f"   CR pair match: {doc['matched']:,} of {doc['map_pairs']:,} MAP pairs match ACE's text -> {path}")
    return doc


def report_self_recall(cr_rows: list, pairs: list, key: str) -> dict | None:
    """The self-recall line: the typographic rule against curators' own placements in cr_reference_decisions.

    A read only, with the service key, paged. A failed read says so and never fails the run (the MAP load is live).
    """
    rows, offset = [], 0
    try:
        while True:
            _, raw = _request("GET", "cr_reference_decisions?select=group_key,decision,canonical,members,excluded,"
                                     f"updated_by&order=group_key&limit=1000&offset={offset}", key)
            page = json.loads(raw or b"[]")
            rows.extend(page)
            if len(page) < 1000:
                break
            offset += len(page)
    except Exception as e:
        print(f"   self-recall NOT measured: cr_reference_decisions could not be read ({_why(e)}).")
        return None
    refs, bots = curator_refs(rows)
    rec = self_recall([(r.get("exhibit_id"), r.get("credit_rec")) for r in cr_rows],
                      [(p["exhibit_id"], p["credit_recommendation"]) for p in pairs], refs)
    print(f"\nSelf-recall of the typographic rule against {len(refs):,} wordings curators confirmed "
          f"({len(rows):,} decision rows read, {bots:,} bot rows left out):")
    for k, words in (("ace", "MAP wording beside a typographic-only ACE line"),
                     ("map", "two MAP wordings on one exhibit")):
        r = rec[k]
        print(f"   {words}: {r['pairs']:,} pairs; both placed by a curator {r['agree'] + r['contradict']:,}: "
              f"agree {r['agree']:,} · contradict {r['contradict']:,} ({r['unplaced']:,} not both placed)")
    return rec


def load_ace_catalog_crs(pairs: list, key: str) -> dict | None:
    """Send the pairs to map_ace_catalog_cr_load() in batches. Runs after the promotion, so live is already current.

    The function inserts a new pair and moves only last_seen and typo_key on a pair it holds, so a batch sent
    twice after a transient failure changes nothing: a retry is safe here, unlike the staging inserts.
    A 404 means the migration (kb/migrations/2026-11-17_s678_map_ace_catalog_cr.sql) is not applied yet; the run
    says so and goes on, because the night's MAP load has already landed and must not read as failed.
    """
    totals = {"sent": 0, "added": 0, "seen_again": 0, "held": None}
    for i in range(0, len(pairs), ACE_CR_BATCH):
        chunk = pairs[i:i + ACE_CR_BATCH]
        for wait in RETRY_WAITS + (None,):
            try:
                _, raw = _request("POST", ACE_CR_RPC, key, {"p_rows": chunk}, timeout=300)
                break
            except Exception as e:
                if isinstance(e, urllib.error.HTTPError) and e.code == 404:
                    print("   map_ace_catalog_cr_load is not in the database yet (HTTP 404): the S678 migration is "
                          "not applied. ACE catalog text NOT stored tonight; the MAP load above is unaffected.")
                    return None
                if isinstance(e, urllib.error.HTTPError) and not _transient(e):
                    detail = e.read().decode("utf-8", errors="replace")[:400]
                    raise SystemExit(f"FATAL: map_ace_catalog_cr_load refused the batch at pair {i:,}: HTTP {e.code} "
                                     f"{detail}\n  The MAP load above is already live and unaffected.")
                if not _transient(e) or wait is None:
                    raise SystemExit(f"FATAL: map_ace_catalog_cr_load failed at pair {i:,}: {_why(e)}. The MAP load "
                                     "above is already live and unaffected; the next night sends every pair again.")
                _sleep(wait)
        rep = json.loads(raw or b"{}")
        for k in ("sent", "added", "seen_again"):
            totals[k] += int(rep.get(k) or 0)
        totals["held"] = rep.get("held", totals["held"])
    return totals


def rows_of(ds: dict) -> list:
    """The MAP API returns rows under `columnValue`, NOT `data`.

    This exists because it was got wrong once, two hundred lines from code that
    had it right. `ace_titles()` shipped reading `ds.get("data")`, found an empty
    list on every dataset, and returned no titles — while the run passed, the
    gate correctly declined to blank live titles, and the log said "no titles
    parsed" as designed. Everything behaved; the answer was still empty.

    The test could not catch it either: its fixture was built from the same wrong
    assumption, so it asserted the mistake. A fixture invented alongside the code
    it tests cannot falsify the code's premise — build fixtures from the real
    contract, which is what the rest of this file's fixtures do.

    So the key now lives in exactly one function, and every reader goes through
    it.
    """
    return ds.get("columnValue") or []


def dataset(report: list, view_name: str) -> dict | None:
    for ds in report if isinstance(report, list) else []:
        if ds.get("viewName") == view_name:
            return ds
    return None


def _to_int(v):
    if v is None or v == "":
        return None
    try:
        return int(float(v))
    except (TypeError, ValueError):
        return None


def _to_num(v):
    if v is None or v == "":
        return None
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def _clean(v):
    """Trim, and otherwise pass the value through — INCLUDING the empty string.

    An earlier cut mapped "" to None and called that harmless. It is not, on two
    counts, both caught by the staging gate rather than by review:

    1. BLANKNESS IS DATA. map_dataset_sql_for_malone caveat 2 asks us not to
       normalise it: the -Course variant arrives as "Default Credit", the -Area
       variant EMPTY, at least one college sends a literal "-". Collapsing ""
       into None is precisely the normalisation the caveat forbids — the
       docstring claimed to honour it while breaking it for the empty case.

    2. THE LIVE TABLE IS THE CONTRACT. map_college_cr_unit stores "" today:
       414 catalog_year, 348 exhibit_id, 196,044 college_course, 619
       source_code. Swapping in NULLs would silently change the representation
       of blankness on ~200k rows — `count(distinct catalog_year)` alone goes
       9 to 8 — in what is supposed to be a refresh. A load must reproduce its
       source, not improve it; improving it is a separate, argued change.

    Numeric columns still coerce "" to None, in _to_int/_to_num, because "" is
    not a number. That is a type conversion, not a normalisation of meaning.
    """
    if v is None:
        return None
    return str(v).strip()


def _coerce(col: str, value, zero_fill=frozenset()):
    if col in INT_COLUMNS:
        v = _to_int(value)
        return 0 if v is None and col in zero_fill else v
    if col in NUM_COLUMNS:
        v = _to_num(value)
        return 0.0 if v is None and col in zero_fill else v
    return _clean(value)


def map_rows(ds: dict, contract: dict, view_name: str, extra_needed=(),
             zero_fill=frozenset()) -> tuple[list, dict]:
    """Map positional rows to dicts via the column NAME contract.

    Returns (rows, index_of_extra_columns). A contract name absent from the
    payload raises: a silently-null column is the failure mode that survives
    review, and this is exactly the rename the spec asked MAP to flag.
    """
    names = ds.get("columnName") or []
    index = {n: i for i, n in enumerate(names)}
    missing = [n for n in contract if n not in index]
    if missing:
        raise SystemExit(
            f"FATAL: {view_name} is missing requested column(s): {missing}\n"
            f"  payload columns: {names}\n"
            "  A rename upstream is the documented risk here — do not load a "
            "null column over live data. Fix the contract, then re-run."
        )
    missing_extra = [n for n in extra_needed if n not in index]
    if missing_extra:
        raise SystemExit(f"FATAL: {view_name} is missing {missing_extra}")

    pairs = [(index[src], dst) for src, dst in contract.items()]
    rows = []
    for raw in rows_of(ds):
        rows.append({dst: _coerce(dst, raw[i], zero_fill) for i, dst in pairs})
    return rows, index


# ── Student surrogate key ──────────────────────────────────────────────────

def assign_student_keys(ds: dict, rows: list, index: dict,
                        key_column: str = STUDENT_KEY_COLUMN) -> tuple[list, dict]:
    """Replace the hashed StudentMAPID with a dense surrogate 1..N.

    The surrogate is assigned by sorted hash, so it is deterministic for a given
    pull. It is NOT stable across pulls, and does not need to be: student_key is
    only ever `count(distinct ...)` in this codebase (supabase_map_college_goal2,
    supabase_map_college_credit_summary, supabase_credential_volume), and a
    distinct-count is invariant under relabelling. Nothing joins to it and
    nothing outside map_student_credit stores it — checked, not assumed.

    That is also why the incoming keys do NOT have to line up with the current
    table's 1..42,346, which came from a different pipeline (Access tblStudentKey)
    and cannot be joined to a hash in either direction.

    key_column (2026-12-06, dash source fix 2): Student Aggregated Values names
    its id "MAP Internal StudentID"; kb/_sync_map_dash_reports.py passes that
    name so both tables take their surrogate from this one function.
    """
    hcol = index[key_column]
    raw_values = [(_clean(r[hcol]) if hcol < len(r) else None)
                  for r in rows_of(ds)]
    distinct = sorted({h for h in raw_values if h})
    key_of = {h: i + 1 for i, h in enumerate(distinct)}

    unkeyed = 0
    for row, h in zip(rows, raw_values):
        if h:
            row["student_key"] = key_of[h]
        else:
            row["student_key"] = None
            unkeyed += 1

    stats = {
        "distinct_students": len(distinct),
        "rows_without_key": unkeyed,
        "sketch": distinct[:SKETCH_N],
        "hash_lengths": Counter(len(h) for h in distinct[:5000]),
    }
    return rows, stats


# ── Reporting ──────────────────────────────────────────────────────────────

def per_college(rows: list) -> Counter:
    return Counter(r.get("college_id") for r in rows)


def report_cr_unit(ds, rows):
    print(f"\n── {CR_UNIT_VIEW}")
    print(f"   dataCount (MAP)     {ds.get('dataCount'):,}"
          if isinstance(ds.get("dataCount"), int) else f"   dataCount {ds.get('dataCount')}")
    print(f"   rows parsed         {len(rows):,}")
    if isinstance(ds.get("dataCount"), int) and ds["dataCount"] != len(rows):
        print("   ⚠️  parsed rows != dataCount — the pull is short or padded. STOP.")
    pc = per_college(rows)
    print(f"   colleges            {len([c for c in pc if c is not None])}")
    print(f"   live table          map_college_cr_unit")
    disp = Counter(r.get("cpl_status_plan") for r in rows)
    print("   CPLStatusPlan       " + ", ".join(
        f"{k or '(null)'} {v:,}" for k, v in disp.most_common(8)))
    print(f"   Moreno Valley (3)   {pc.get(3, 0):,} rows  "
          f"[live 7,963 / 8 catalog years — the reconciliation's best single test]")


def report_student(ds, rows, stats):
    print(f"\n── {STUDENT_VIEW}")
    print(f"   dataCount (MAP)     {ds.get('dataCount'):,}"
          if isinstance(ds.get("dataCount"), int) else f"   dataCount {ds.get('dataCount')}")
    print(f"   rows parsed         {len(rows):,}")
    if isinstance(ds.get("dataCount"), int) and ds["dataCount"] != len(rows):
        print("   ⚠️  parsed rows != dataCount — the pull is short or padded. STOP.")
    pc = per_college(rows)
    print(f"   colleges            {len([c for c in pc if c is not None])}")
    # No baked live figure here: the promotion's gates measure live at run time,
    # and a stale bracket ("live holds 42,346") made a 50,027 pull read as an
    # 18% jump on 2026-09-24 when live held 49,965.
    print(f"   distinct students   {stats['distinct_students']:,}")
    if stats["rows_without_key"]:
        print(f"   ⚠️  rows with no StudentMAPID: {stats['rows_without_key']:,}")
    print(f"   hash lengths        {dict(stats['hash_lengths'])}  (expect 64 hex)")

    # The three status-shaped fields, reported separately and never merged.
    print("   Status (approval stage, Sam 2026-08-19):")
    for k, v in Counter(r.get("status") for r in rows).most_common(10):
        print(f"       {str(k or '(null)'):32s} {v:>9,}")
    print("   CPLStatusPlan (the disposition):")
    for k, v in Counter(r.get("cpl_status_plan") for r in rows).most_common(10):
        print(f"       {str(k or '(null)'):32s} {v:>9,}")
    print("   CPLPlanStatus (lifecycle CHECKS — multi-valued, stored verbatim):")
    combos = Counter(r.get("cpl_plan_status") for r in rows)
    print(f"       distinct combinations: {len(combos):,}")
    for k, v in combos.most_common(8):
        print(f"       {str(k or '(null)'):48s} {v:>9,}")
    checks = Counter()
    for r in rows:
        for part in (r.get("cpl_plan_status") or "").split("|"):
            part = part.strip()
            if part:
                checks[part] += 1
    print(f"       individual checks ({len(checks)} distinct):")
    for k, v in checks.most_common(12):
        print(f"           {k:44s} {v:>9,}")

    # Two signals for one concept. cpl_memory: applied-measure-fork-55-percent
    # is the standing precedent — publish both, name the gap, never silently
    # resolve. Measured here so nobody has to assume they agree.
    has_check = sum(1 for r in rows
                    if "transcribed" in (r.get("cpl_plan_status") or "").lower())
    has_units = sum(1 for r in rows if (r.get("transcribed_credits") or 0) > 0)
    both = sum(1 for r in rows
               if "transcribed" in (r.get("cpl_plan_status") or "").lower()
               and (r.get("transcribed_credits") or 0) > 0)
    print("   ⚠️  'Transcribed' is BOTH a lifecycle check and a numeric column:")
    print(f"       rows with the CHECK      {has_check:,}")
    print(f"       rows with UNITS > 0      {has_units:,}")
    print(f"       rows with both           {both:,}")
    print("       Do not treat these as one measure until Sam has ruled.")

    print(f"   Moreno Valley (3)   {pc.get(3, 0):,} rows")


# ── Supabase ───────────────────────────────────────────────────────────────

def _headers(key: str) -> dict:
    return {
        "apikey": key,
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
        "Prefer": "return=minimal",
    }


def _request(method: str, path: str, key: str, body=None, timeout=180):
    """PostgREST call. `Prefer: return=minimal` is set in _headers for the bulk
    inserts; the RPC needs its JSON report back, so it overrides."""
    url = f"{SUPABASE_URL}/rest/v1/{path}"
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = _headers(key)
    if path.startswith("rpc/"):
        headers["Prefer"] = "return=representation"
        headers["Accept"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.status, resp.read()


CLEAR_STAGING_RPC = "rpc/map_clear_custom_report_staging"


def clear_staging(key: str) -> dict:
    """Empty BOTH staging tables, server-side, with TRUNCATE.

    This used to be a PostgREST mass DELETE per table. On 2026-08-19 that raised
    a bare `HTTP Error 500` the first time it met a FULL stg_map_student_credit,
    and the Postgres log for that second reads `canceling statement due to
    statement timeout`: 591,820 deleted rows is 591,820 dead tuples, and it does
    not fit the role's default timeout. It failed at the step BEFORE the gated
    one, so no gate could have caught it, and it would have failed every night
    from then on.

    map_promote_custom_reports() already used TRUNCATE for the live swap for
    exactly this reason. The lesson simply never travelled to the staging half.

    The RPC takes NO ARGUMENT. That is the safety property: this function used
    to take a table name and defend itself with an `assert` on the "stg_"
    prefix, which left the reviewer-gated student-grain table one bad string
    away from the pipeline's only destructive call. The two staging tables are
    named inside the SQL function body now, so there is no argument to get
    wrong. Schema of record: kb/supabase_map_custom_report_staging.sql.
    """
    try:
        _, raw = _request("POST", CLEAR_STAGING_RPC, key, {}, timeout=300)
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", errors="replace")[:400]
        raise SystemExit(
            f"FATAL: could not clear staging (HTTP {e.code}). NOTHING LIVE HAS "
            f"CHANGED — this runs before the promotion.\n  {detail}\n"
            "  If the function is missing, apply "
            "kb/supabase_map_custom_report_staging.sql.")
    return json.loads(raw or b"{}")


def _transient(e: BaseException) -> bool:
    """A 5xx, a timeout or a dropped connection: the call failed to answer, and
    the server may or may not have done the work. A 4xx is a real refusal."""
    if isinstance(e, urllib.error.HTTPError):
        return 500 <= e.code < 600
    return isinstance(e, (urllib.error.URLError, TimeoutError, ConnectionError))


def _why(e: BaseException) -> str:
    return f"HTTP {e.code}" if isinstance(e, urllib.error.HTTPError) else type(e).__name__


def count_rows(table: str, key: str) -> int:
    """Exact row count: a HEAD with `Prefer: count=exact` answers in its
    Content-Range header ("*/N") and carries no rows. A read, so it retries."""
    headers = _headers(key)
    headers["Prefer"] = "count=exact"
    for wait in RETRY_WAITS + (None,):
        req = urllib.request.Request(f"{SUPABASE_URL}/rest/v1/{table}?select=*",
                                     headers=headers, method="HEAD")
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                rng = resp.headers.get("Content-Range") or ""
            break
        except Exception as e:
            if wait is None or not _transient(e):
                raise SystemExit(f"FATAL: could not count {table} ({_why(e)}). "
                                 "NOTHING LIVE HAS CHANGED.")
            _sleep(wait)
    total = rng.rpartition("/")[2]
    if not total.isdigit():
        raise SystemExit(f"FATAL: could not count {table}: Content-Range {rng!r}")
    return int(total)


def _insert_chunk(table: str, chunk: list, key: str, at: int, before: int) -> None:
    """POST one batch. After a transient failure, count the table: `before`
    rows means the batch did not land, so send it again; `before + len(chunk)`
    means it landed and only the answer was lost, so move on. Any other count
    stops the run. The staging tables carry no key, so a batch sent twice would
    sit there twice, and verify_staging() refuses that before the promotion."""
    for wait in RETRY_WAITS + (None,):
        try:
            _request("POST", table, key, chunk)
            return
        except Exception as e:
            if isinstance(e, urllib.error.HTTPError) and not _transient(e):
                detail = e.read().decode("utf-8", errors="replace")[:400]
                raise SystemExit(f"FATAL: insert into {table} failed at row {at}: "
                                 f"HTTP {e.code} {detail}")
            if not _transient(e):
                raise
            if wait is None:
                raise SystemExit(
                    f"FATAL: insert into {table} failed at row {at}: {_why(e)}, "
                    f"after {len(RETRY_WAITS)} retries. NOTHING LIVE HAS CHANGED: "
                    "this runs before the promotion.")
            print(f"      {table}: {_why(e)} at row {at:,}; reading the table "
                  f"back in {wait} s")
            _sleep(wait)
            n = count_rows(table, key)
            if n == before + len(chunk):
                print(f"      {table}: the batch at row {at:,} landed; "
                      "only the answer was lost")
                return
            if n != before:
                raise SystemExit(
                    f"FATAL: {table} holds {n:,} rows after a failed batch at row "
                    f"{at:,}; expected {before:,} (not landed) or "
                    f"{before + len(chunk):,} (landed). NOTHING LIVE HAS CHANGED.")
            print(f"      {table}: the batch at row {at:,} did not land; "
                  "sending it again")


def insert(table: str, rows: list, key: str) -> int:
    base = count_rows(table, key)
    sent = 0
    for i in range(0, len(rows), BATCH):
        chunk = rows[i:i + BATCH]
        _insert_chunk(table, chunk, key, i, base + sent)
        sent += len(chunk)
        if sent % (BATCH * 25) == 0:
            print(f"      {table}: {sent:,}/{len(rows):,}")
    return sent


def verify_staging(expected: dict, key: str) -> None:
    """The last check before the promotion: each staging table holds exactly
    the rows this run sent. The promotion's gates refuse a SHORT table (G2/G3)
    and never a LONG one, so a batch that landed twice would publish as doubled
    credit. A retry can send a batch twice, so this check stands beside it."""
    for table, want in expected.items():
        have = count_rows(table, key)
        if have != want:
            raise SystemExit(
                f"FATAL: {table} holds {have:,} rows; this run sent {want:,}. "
                "Refusing to promote. NOTHING LIVE HAS CHANGED.")
    print("   staging holds exactly the rows sent")


def write_sketch(sample: list, key: str, pull_date: str) -> dict:
    """Store this pull's min-hash sketch and compare with the previous one.

    Pedro Campos (ITPI), via Sam 2026-08-19: the salt does NOT rotate. This is
    therefore a REGRESSION check, not an open question — and it is worth having
    precisely because the failure it catches is silent. A rotated salt raises no
    error anywhere; distinct-student counts simply stop being comparable across
    pulls. cpl_memory: statewide-is-138-not-84 is the standing precedent for a
    correct ruling sitting unenforced because no consumer ever changed.
    """
    # PostgREST caps every response (1,000 rows on this project), whatever the
    # `limit` asks. The read here was one `limit=200000` GET over every pull, so
    # it saw only the newest pull's first 1,000 hashes, the cleanup below never
    # saw an older date, and 74 pulls (148,000 hashes) piled up between
    # 2026-08-19 and 2026-11-08 (S611). So: one row names the previous pull,
    # its hashes are paged until a page comes back empty, and the delete runs
    # on the server by date.
    head = json.loads(_request(
        "GET", "map_student_key_sketch?select=pull_date"
               f"&pull_date=neq.{pull_date}&order=pull_date.desc&limit=1", key)[1] or b"[]")
    prev_date = head[0]["pull_date"] if head else None
    prev: set = set()
    if prev_date is not None:
        offset = 0
        while True:
            page = json.loads(_request(
                "GET", "map_student_key_sketch?select=sample_hash"
                       f"&pull_date=eq.{prev_date}&order=sample_hash"
                       f"&limit={SKETCH_PAGE}&offset={offset}", key)[1] or b"[]")
            if not page:
                break
            prev.update(r["sample_hash"] for r in page)
            offset += len(page)

    _request("DELETE", f"map_student_key_sketch?pull_date=eq.{pull_date}", key)
    insert("map_student_key_sketch",
           [{"pull_date": pull_date, "sample_hash": h} for h in sample], key)

    # Keep ONE pull at rest (Sam's ruling, 2026-11-08, S604: COBI keeps no
    # student-level rows; plan step 3 on #2919). The comparison above already
    # holds the previous pull in memory, so nothing older is needed afterwards.
    _request("DELETE", f"map_student_key_sketch?pull_date=neq.{pull_date}", key)

    if prev_date is None:
        return {"verdict": "first-pull", "prev_date": None, "overlap": None}
    overlap = len(prev & set(sample)) / max(len(prev), 1)
    verdict = "stable" if overlap >= 0.5 else "ROTATED?"
    return {"verdict": verdict, "prev_date": prev_date, "overlap": overlap}


def promote(key: str) -> dict:
    """Ask Postgres to promote staging to live, gated, in ONE transaction.

    Every check lives in map_promote_custom_reports() rather than here, and that
    is the point: a gate enforced by the caller is a gate that a second caller
    skips. The function raises on any blocking failure, which rolls the whole
    transaction back — live is fully old or fully new, never partial, and the
    two aggregates rebuild inside the same transaction so the published and
    unsuppressed halves of every figure can never disagree.

    Sam, 2026-08-19: "This will run in the daily cron so just making sure I
    don't have to do a staging to live approval every day." So the human gate is
    gone and the machine gates fail closed.
    """
    last = last_promote_id(key)
    try:
        _, raw = _request("POST", "rpc/map_promote_custom_reports", key, {},
                          timeout=900)
    except Exception as e:
        if not _transient(e):
            if not isinstance(e, urllib.error.HTTPError):
                raise
            detail = e.read().decode("utf-8", errors="replace")[:800]
            raise SystemExit(
                f"PROMOTION REFUSED (HTTP {e.code}). Live is UNCHANGED — the whole "
                f"transaction rolled back.\n  {detail}\n"
                "  A G-numbered message is a gate doing its job: fix the pull, do not "
                "loosen the gate.")
        return promote_readback(key, last, _why(e))
    return json.loads(raw or b"{}")


def last_promote_id(key: str) -> int:
    """The newest promotion's map_data_loads id. The promotion writes its row
    inside its own transaction, so a higher id exists only if it committed."""
    _, raw = _request("GET", "map_data_loads?select=id"
                             "&table_name=eq.map_custom_report_promote"
                             "&order=id.desc&limit=1", key)
    rows = json.loads(raw or b"[]")
    return rows[0]["id"] if rows else 0


def promote_readback(key: str, last: int, why: str) -> dict:
    """The promotion call failed without an answer. A gateway timeout ends the
    HTTP call and never the Postgres transaction (2026-09-18, handoff 277 item
    9), so poll map_data_loads for a row newer than `last` before saying
    anything. Never send the promotion again."""
    print(f"   the promotion call ended with {why}; reading map_data_loads back "
          f"(every {PROMOTE_POLL} s, up to {PROMOTE_WAIT} s)")
    waited = 0
    while waited < PROMOTE_WAIT:
        _sleep(PROMOTE_POLL)
        waited += PROMOTE_POLL
        try:
            _, raw = _request("GET", "map_data_loads?select=id,loaded_at,note"
                                     "&table_name=eq.map_custom_report_promote"
                                     f"&id=gt.{last}&order=id.desc&limit=1", key)
        except Exception as e:
            if not _transient(e):
                raise
            continue
        rows = json.loads(raw or b"[]")
        if rows:
            return {"readback": rows[0], "why": why}
    raise SystemExit(
        f"PROMOTION NOT CONFIRMED ({why}). No map_data_loads row newer than id "
        f"{last} appeared in {PROMOTE_WAIT} s, so the transaction most likely "
        "rolled back and live is UNCHANGED. Read map_data_loads before you "
        "re-dispatch; never re-send the promotion blind.")


# ── Main ───────────────────────────────────────────────────────────────────

def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("input", nargs="?", help="CustomReport JSON (default: CustomReport_latest.json)")
    ap.add_argument("--dry-run", action="store_true", help="parse and report, write nothing")
    ap.add_argument("--no-promote", action="store_true",
                    help="load staging but do NOT promote to live (staging is inert; "
                         "use this to inspect a pull before it lands)")
    ap.add_argument("--pair-match-out", default=None,
                    help="where a promoted run writes the CR pair-match counts (default $CR_PAIR_MATCH_OUT, "
                         "else $RUNNER_TEMP/cr_pair_match.json)")
    args = ap.parse_args()

    path = find_input(args.input)
    if not path:
        print("FATAL: no CustomReport_*.json found. Run fetch_custom_report.py first.")
        return 1
    print(f"Reading {path} ({os.path.getsize(path):,} bytes)")
    with open(path, encoding="utf-8") as f:
        report = json.load(f)

    cr_ds = dataset(report, CR_UNIT_VIEW)
    st_ds = dataset(report, STUDENT_VIEW)
    titles = ace_titles(report)
    if cr_ds is None or st_ds is None:
        have = [d.get("viewName") for d in report if isinstance(d, dict)]
        print("FATAL: the pull does not carry both new views.")
        print(f"  missing: {[v for v, d in ((CR_UNIT_VIEW, cr_ds), (STUDENT_VIEW, st_ds)) if d is None]}")
        print(f"  present: {have}")
        print("  The payload change landed after the last cron run — re-fetch on a "
              "commit that carries all 10 datasets.")
        return 1

    cr_rows, _ = map_rows(cr_ds, CR_UNIT_COLUMNS, CR_UNIT_VIEW,
                          zero_fill=CR_UNIT_ZERO_FILL)
    st_rows, st_index = map_rows(st_ds, STUDENT_COLUMNS, STUDENT_VIEW,
                                 extra_needed=(STUDENT_KEY_COLUMN,),
                                 zero_fill=STUDENT_ZERO_FILL)
    st_rows, st_stats = assign_student_keys(st_ds, st_rows, st_index)
    for i, r in enumerate(st_rows, start=1):
        r["source_row_id"] = i

    report_cr_unit(cr_ds, cr_rows)
    report_student(st_ds, st_rows, st_stats)

    held = [n for n in HELD_COLUMNS if n in (st_ds.get("columnName") or [])]
    print(f"\n   fetched but NOT stored ({len(held)}): {', '.join(held)}")

    ace_fatal, sbs = None, None
    try:
        ace_crs, ace_stats = ace_catalog_crs(report)
        sbs = report_ace_crs(ace_crs, ace_stats, cr_rows)
    except AceCheckFailed as e:
        ace_fatal, ace_crs = str(e.code), []
        print(f"::error::{ace_fatal} map_ace_catalog_cr is LEFT ALONE tonight; the MAP load goes ahead, "
              "and the run exits 1 at the end.")

    if args.dry_run:
        dash_reports(report, st_rows, None, dry_run=True)
        print("\n--dry-run: nothing written.")
        return ace_exit(0, ace_fatal)

    key = os.environ.get("SUPABASE_SERVICE_KEY")
    if not key:
        print("FATAL: SUPABASE_SERVICE_KEY not set.")
        return 1

    pull_date = _dt.date.today().isoformat()
    print(f"\nWriting staging tables (pull_date {pull_date})...")
    was = clear_staging(key)
    print(f"   staging cleared (was {was.get('cr_unit_was', 0):,} + "
          f"{was.get('student_was', 0):,} rows)")
    n1 = insert("stg_map_college_cr_unit", cr_rows, key)
    print(f"   stg_map_college_cr_unit  {n1:,} rows")
    n2 = insert("stg_map_student_credit", st_rows, key)
    print(f"   stg_map_student_credit   {n2:,} rows")

    # Enrichment, not payload: a titleless run still promotes. The promotion
    # skips the title swap when staging is empty rather than replacing live
    # titles with nothing.
    n3 = insert("stg_map_ace_exhibit_titles", titles, key) if titles else 0
    print(f"   stg_map_ace_exhibit_titles {n3:,} rows"
          + ("" if n3 else "  ⚠️  no titles parsed — live titles will be LEFT ALONE"))

    sketch = write_sketch(st_stats["sketch"], key, pull_date)
    print(f"\nSalt-rotation check: {sketch['verdict']}"
          + (f" (overlap {sketch['overlap']:.3f} vs {sketch['prev_date']})"
             if sketch["overlap"] is not None else " — no previous pull to compare"))
    if sketch["verdict"] == "ROTATED?":
        print("   ⚠️  The student key set barely overlaps the previous pull. Either the "
              "salt rotated or the population changed wholesale. Distinct-student "
              "counts are NOT comparable across these two pulls until this is "
              "explained. Ask ITPI before publishing any headcount trend.")

    verify_staging({"stg_map_college_cr_unit": n1,
                    "stg_map_student_credit": n2,
                    "stg_map_ace_exhibit_titles": n3}, key)

    if args.no_promote:
        print("\nStaging loaded. --no-promote: NOTHING LIVE HAS CHANGED.")
        print("Promote with docs/map_custom_report_load.md, or re-run without the flag.")
        return ace_exit(0, ace_fatal)

    print("\nPromoting staging -> live (gated, one transaction)...")
    rep = promote(key)
    if "readback" in rep:
        rb = rep["readback"]
        print(f"   the call ended with {rep['why']}, and the promotion committed: "
              f"map_data_loads {rb['id']} at {rb['loaded_at']}")
        print(f"   {rb['note']}")
        print("\nLive is current.")
        if sbs is not None:
            write_pair_match(sbs, pair_match_path(args.pair_match_out))
        saved = save_credential_counts(key)
        dash_reports(report, st_rows, key)
        return ace_exit(store_ace_crs(ace_crs, key, cr_rows), ace_fatal) or saved
    cr, st, stu = rep.get("cr_unit", {}), rep.get("student", {}), rep.get("students", {})
    print(f"   map_college_cr_unit   {cr.get('was'):,} -> {cr.get('now'):,}")
    print(f"   map_student_credit    {st.get('was'):,} -> {st.get('now'):,}")
    print(f"   distinct students     {stu.get('was'):,} -> {stu.get('now'):,}")
    print("   published aggregates rebuilt in the same transaction")
    for w in rep.get("warnings") or []:
        print(f"   ⚠️  {w}")
    print("\nLive is current.")
    if sbs is not None:
        write_pair_match(sbs, pair_match_path(args.pair_match_out))
    saved = save_credential_counts(key)
    dash_reports(report, st_rows, key)
    return ace_exit(store_ace_crs(ace_crs, key, cr_rows), ace_fatal) or saved


CREDENTIAL_COUNTS_RPC = "rpc/save_map_credential_students_daily"


def save_credential_counts(key: str) -> int:
    """Students per credential for this load, one row each in map_credential_students_daily (Sam, 2026-12-26: "yes, let's
    save students by credential daily"). After the promotion, so a fault here never undoes the night's load. The next load
    refills the student rows, so a night not counted cannot be counted later: it asks up to three times (the same night
    writes over itself), and returns 1 when it could not, which turns the run red after everything else has run."""
    why = ""
    for turn in range(3):
        if turn:
            _sleep(PROMOTE_POLL)
        try:
            _, raw = _request("POST", CREDENTIAL_COUNTS_RPC, key, {}, timeout=330)
            r = json.loads(raw or b"{}")
            print(f"   students per credential: {r['credentials']:,} credentials saved for {r['load_date']}"
                  + (f", over {r['written_over']:,} from an earlier run that night" if r.get("written_over") else ""))
            return 0
        except Exception as e:
            why = _why(e)
    print(f"::error::students per credential were NOT saved for this load ({why}). The MAP data is current. Run "
          "select save_map_credential_students_daily(); before the next load, or this night has no count by credential.")
    return 1


def dash_reports(report: list, st_rows: list, key: str | None, dry_run: bool = False) -> None:
    """Dash source fix 2 (Sam, 2026-12-06): Credit Distribution and Student Aggregated
    Values from this same pull into their own reviewer-only tables, and the dash
    snapshot beside the feed. After the promotion, so map_student_credit is current;
    kb/_sync_map_dash_reports.py logs and skips every failure, so it never fails the load."""
    import _sync_map_dash_reports as dash
    # This module's own namespace, read at call time, so dash calls the same
    # _request / insert this run uses (and a test's stand-ins), whatever name
    # this file was loaded under.
    dash.sync = type("_ThisLoad", (), {"__getattr__": lambda _s, n: globals()[n]})()
    try:
        dash.run(report, st_rows, key, dry_run=dry_run)
    except Exception as e:  # run() catches its own; this is the last net
        print(f"::warning::dash reports: {type(e).__name__}: {e}. The MAP load is unaffected.")


def ace_exit(rc: int, ace_fatal: str | None) -> int:
    """The run's exit code: 1 when an ACE catalog check failed, after everything else has run, so the failure watch
    shows the night red while map_college_cr_unit and map_student_credit are current."""
    if ace_fatal is None:
        return rc
    print(f"\n::error::ACE catalog check failed earlier in this run: {ace_fatal} map_ace_catalog_cr was LEFT ALONE; "
          "the MAP data above is unaffected. Exiting 1.")
    return rc or 1


def store_ace_crs(ace_crs: list, key: str, cr_rows: list | None = None) -> int:
    """After the promotion: ACE's catalog text into map_ace_catalog_cr, then the self-recall line. Enrichment beside
    the MAP load, which is already live; a pull with no catalog column stores nothing and changes nothing."""
    if not ace_crs:
        print("\nACE catalog text: no CreditRecommendation pairs parsed; map_ace_catalog_cr LEFT ALONE.")
        return 0
    if cr_rows is not None:
        report_self_recall(cr_rows, ace_crs, key)
    print(f"\nStoring ACE catalog text ({len(ace_crs):,} pairs, {ACE_CR_BATCH:,} per call)...")
    got = load_ace_catalog_crs(ace_crs, key)
    if got is not None:
        print(f"   map_ace_catalog_cr: {got['added']:,} new pairs, {got['seen_again']:,} seen again, "
              f"{got['held'] if got['held'] is not None else '?'} held")
    return 0


if __name__ == "__main__":
    sys.exit(main())
