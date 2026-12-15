#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Priority 2 (noncredit): the builder's nc_transition (#4510 PR 3).

Sam approved COBIx's plan on 2026-12-10 (6:36 AM PT) and the go-ahead at 9:19 AM PT. A college reports a
completed noncredit-to-credit CPL transition commitment (cpl_funding_nc_transition); the builder emits, per
institution, nc_transition = 1 when it has a counting commitment.

What this pins:
  1. ABSENT, NEVER ZERO. With no key and no fixture, no nc_transition key reaches the artifact; a failed live
     read is absent too. A zero would turn TBA into a measured nothing.
  2. A SELF-ATTESTED A, B OR C COUNTS AT ONCE; a confirmed one counts; rejected and removed do not.
  3. D (other) COUNTS ONLY WHEN A REVIEWER CONFIRMED IT; a self-attested D counts nothing.
  4. A READ TABLE GIVES EVERY ROSTER INSTITUTION A MEASURED 0, a standalone in origination.in_scope.
  5. A AND B ARE CHECKED BY CONTROL NUMBER against chatbox_college_courses, existence at that college only:
     a course COCI does not carry still counts, and nc_transition_coci counts only those COCI holds there.
  6. COUNTS ONLY: no attestor, title, course title or control number reaches the artifact or the log.
  8. A STAFF-CONFIRMED PRIORITY 2 ATTESTATION COUNTS (Sam, 2026-12-12, S800): cpl_funding_nc_attestation kind 'p2',
     status 'confirmed', fiscal year 2026-27 or 2027-28. Self-attested, rejected, revoked, a 'lead' row or a year
     outside the funding period count nothing; the description never reaches the artifact or the log.

Run: python3 tests/funding_nc_transition_test.py
"""
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BUILDER = os.path.join(ROOT, "funding", "_build_funding_performance.py")
sys.path.insert(0, os.path.join(ROOT, "funding"))
import _build_funding_performance as B  # noqa: E402

VIEW = "View_StudentAggregatedValues_APIDataset"
COLUMNS = ["College", "Catalog Year", "Applied Credits", "Eligible Credits",
           "Transcribed Credits", "MAP Internal StudentID", "Potential Student", "Test Student"]
MAP_ROWS = [["Bakersfield College", "2026-2027", "6", "12", "6", f"b{i}", "", ""] for i in range(12)]

failures = []


def check(label, cond, detail=""):
    if cond:
        print(f"PASS  {label}")
    else:
        print(f"FAIL  {label}" + (f"  — {detail}" if detail else ""))
        failures.append(label)


def row(college, kind, status, cn=None):
    return {"college": college, "kind": kind, "status": status, "control_number": cn}


FIXTURE = {
    "commitments": [
        row("Cabrillo", "course", "self_attested", "CCC000111"),        # A, at once, COCI holds it
        row("Cuesta", "counseling_course", "confirmed", "CCC000222"),   # B confirmed, COCI does not hold it
        row("Desert", "role", "self_attested"),                        # C, at once
        row("Woodland", "course", "rejected", "CCC000333"),            # rejected: no
        row("Long Beach", "role", "removed"),                          # removed: no
        row("Santa Ana", "other", "self_attested"),                    # D waiting: no
        row("San Francisco", "other", "confirmed"),                    # D confirmed: yes
        row("NOCE", "course", "self_attested", "CCC000444"),           # a standalone
        row("Nowhere Community College", "role", "confirmed"),         # unresolved: logged, moves nothing
    ],
    "coci": [
        {"college": "Cabrillo College", "control_number": "ccc000111"},
        {"college": "Santa Ana College", "control_number": "CCC000222"},   # B's number, at another college
        {"college": "North Orange Continuing Education", "control_number": "CCC000444"},
    ],
    "attestations": [
        {"college": "Fresno City College", "kind": "p2", "status": "confirmed", "fiscal_year": "2026-27"},   # yes
        {"college": "Glendale Community College", "kind": "p2", "status": "self_attested",
         "fiscal_year": "2026-27"},                                                    # submitted: counts (Sam, 2026-12-15)
        {"college": "Pasadena City College", "kind": "p2", "status": "revoked", "fiscal_year": "2026-27"},   # no
        {"college": "Chaffey College", "kind": "lead", "status": "confirmed", "fiscal_year": "2026-27"},     # Lead
        {"college": "Shasta College", "kind": "p2", "status": "confirmed", "fiscal_year": "2025-26"},        # before
        {"college": "Desert", "kind": "p2", "status": "confirmed", "fiscal_year": "2027-28"},                # both paths
    ],
}
SECRETS = ("Jane Attestor", "jane@cabrillo.edu", "Intro to CPL Portfolios", "Transition Specialist")


def run_builder(fixture=None):
    payload = [{"viewName": VIEW, "generatedAt": "2026-12-10T00:00:00+00:00",
                "columnName": COLUMNS, "columnValue": MAP_ROWS}]
    env = {k: v for k, v in os.environ.items() if k != "SUPABASE_SERVICE_KEY"}
    with tempfile.TemporaryDirectory() as td:
        src = os.path.join(td, "CustomReport_latest.json")
        out = os.path.join(td, "out.js")
        with open(src, "w", encoding="utf-8") as f:
            json.dump(payload, f)
        argv = [sys.executable, BUILDER, src, "--out", out]
        if fixture is not None:
            fx = os.path.join(td, "nc_transitions.json")
            with open(fx, "w", encoding="utf-8") as f:
                json.dump(fixture, f)
            argv += ["--nc-transitions", fx]
        proc = subprocess.run(argv, capture_output=True, text=True, cwd=td, env=env)
        if proc.returncode != 0:
            raise AssertionError(f"builder exited {proc.returncode}\n{proc.stderr}")
        text = open(out, encoding="utf-8").read()
    return text, json.loads(text[text.index("{"):text.rindex("};") + 1]), proc.stdout


def main():
    # 1. absent, never zero
    text, p, log = run_builder()
    check("1a: with no table read, no nc_transition key anywhere", "nc_transition" not in text)
    check("1b: …and the run says why", "nc_transition stays absent" in log)

    def boom(req, timeout=None):
        raise OSError("connection refused")
    os.environ["SUPABASE_SERVICE_KEY"] = "test-key"
    try:
        got = B.fetch_nc_transitions([], urlopen=boom)
    finally:
        del os.environ["SUPABASE_SERVICE_KEY"]
    check("1c: a failed live read returns None (absent), never an empty table", got is None)

    # 2-6. a fixture
    rich = json.loads(json.dumps(FIXTURE))
    rich["commitments"][0].update({"attestor_name": SECRETS[0], "attestor_email": SECRETS[1],
                                   "course_title": SECRETS[2], "position_title": SECRETS[3]})
    rich["attestations"][0].update({"attestor_name": SECRETS[0], "attestor_email": SECRETS[1],
                                    "p2_description": "Our transition counselor works with the CPL Lead."})
    text, p, log = run_builder(rich)
    cols, st = p["colleges"], p["statewide"]
    og = (p.get("origination") or {}).get("in_scope") or {}
    nt = lambda k: cols.get(k, {}).get("nc_transition")
    check("2a: a self-attested A counts at once (Cabrillo)", nt("Cabrillo") == 1)
    check("2b: a confirmed B counts (Cuesta)", nt("Cuesta") == 1)
    check("2c: a self-attested C counts at once (Desert)", nt("Desert") == 1)
    check("2d: a rejected A does not count (Woodland)", nt("Woodland") == 0)
    check("2e: a removed C does not count (Long Beach)", nt("Long Beach") == 0)
    check("3a: a self-attested D does not count (Santa Ana)", nt("Santa Ana") == 0)
    check("3b: a confirmed D counts (San Francisco)", nt("San Francisco") == 1)
    check("4a: a roster institution with no commitment reads a measured 0 (Bakersfield)", nt("Bakersfield") == 0)
    check("4b: a standalone lands in origination.in_scope, never colleges",
          og.get("NOCE", {}).get("nc_transition") == 1 and "NOCE" not in cols)
    # Sam, 2026-12-15: "yes it counts when submitted" (replacing 2026-12-12): Glendale's submitted p2 row counts too.
    check("4c: the statewide sum is the institutions with a counting commitment (Cabrillo, Cuesta, Desert, "
          "San Francisco, NOCE, and Fresno City and Glendale by attestation)", st.get("nc_transition") == 7,
          f"got {st.get('nc_transition')}")
    check("5a: COCI holding the control number at that college marks it (Cabrillo, any letter case)",
          cols.get("Cabrillo", {}).get("nc_transition_coci") == 1)
    check("5b: the same number at another college does not (Cuesta), and the course still counts",
          cols.get("Cuesta", {}).get("nc_transition_coci") == 0 and nt("Cuesta") == 1)
    check("5c: statewide nc_transition_coci = 2 (Cabrillo, NOCE)", st.get("nc_transition_coci") == 2)
    check("6a: an unresolved college is logged and moves no figure",
          "Nowhere Community College" in log and st.get("nc_transition") == 7)   # 7 with Glendale (Sam, 2026-12-15)
    check("6b: no name, email, course title, position title or control number reaches the artifact or the log",
          not any(s in text or s in log for s in SECRETS + ("CCC000111", "CCC000444")))

    # the rule, directly
    check("7a: the row rule: A/B/C standing count, D only confirmed, anything else none",
          B.nc_transition_counts_row(row("x", "role", "confirmed"))
          and not B.nc_transition_counts_row(row("x", "other", "self_attested"))
          and not B.nc_transition_counts_row(row("x", "mystery", "confirmed")))

    # 8. the Priority 2 attestation
    # Sam, 2026-12-15: "yes it counts when submitted" (replacing 2026-12-12, counts once confirmed).
    check("8a: a staff-confirmed Priority 2 attestation counts (Fresno City)", nt("Fresno City") == 1)
    check("8b: a submitted (self-attested) one counts at once (Glendale)", nt("Glendale") == 1)
    check("8c: a revoked one does not count (Pasadena)", nt("Pasadena") == 0)
    check("8d: a confirmed Noncredit Lead row is not Priority 2 (Chaffey)", nt("Chaffey") == 0)
    check("8e: a year before the funding period does not count (Shasta)", nt("Shasta") == 0)
    check("8f: a commitment and an attestation at one institution still count 1 (Desert)", nt("Desert") == 1)
    check("8g: the run names the attestations it counted",
          "and 3 counting Priority 2 attestation(s)" in log, log[-600:])
    check("8h: the attestation's description and attestor never reach the artifact or the log",
          not any(s in text or s in log for s in ("Our transition counselor", SECRETS[0], SECRETS[1])))
    check("8i: the attestation rule, directly",
          B.nc_p2_attestation_counts({"kind": "p2", "status": "confirmed", "fiscal_year": "2027-28"})
          and not B.nc_p2_attestation_counts({"kind": "p2", "status": "confirmed", "fiscal_year": "2028-29"})
          and B.nc_p2_attestation_counts({"kind": "p2", "status": "self_attested", "fiscal_year": "2026-27"})
          and not B.nc_p2_attestation_counts({"kind": "p2", "status": "rejected", "fiscal_year": "2026-27"})
          and not B.nc_p2_attestation_counts({"kind": "p2", "status": "revoked", "fiscal_year": "2026-27"}))

    # 8j. the funding period agrees in all three places (COBIx's #4670 note 3)
    import re as _re
    sql = open(os.path.join(ROOT, "kb/migrations/2026-12-10_s791_funding_nc_transition.sql"), encoding="utf-8").read()
    js = open(os.path.join(ROOT, "cpl_funding.js"), encoding="utf-8").read()
    sql_m = _re.search(r"daterange\(date '(\d{4}-\d{2}-\d{2})', date '(\d{4}-\d{2}-\d{2})'", sql)
    js_m = _re.search(r'NC_TRANS_WINDOW = \{ start: "([\d-]+)", end: "([\d-]+)"', js)
    check("8j: the SQL window, cpl_funding.js and NC_PERIOD name one funding period",
          sql_m and js_m and sql_m.groups() == js_m.groups() == B.NC_PERIOD,
          f"sql={sql_m and sql_m.groups()} js={js_m and js_m.groups()} py={B.NC_PERIOD}")
    check("8k: the Priority 2 fiscal years follow from the period, July 1 to June 30",
          B.NC_P2_FISCAL_YEARS == {"2026-27", "2027-28"}
          and B.fiscal_years_between("2026-12-01", "2029-06-30") == ["2026-27", "2027-28", "2028-29"]
          and B.fiscal_year_of("2026-06-30") == "2025-26" and B.fiscal_year_of("2026-07-01") == "2026-27")

    print(f"\n{'FAIL' if failures else 'OK'}: {len(failures)} failure(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
