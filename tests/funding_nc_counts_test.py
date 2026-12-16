#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Scenario 4's noncredit outcome counts: nc_cdcp, nc_exh, nc_course, builder checks.

Sam's Open Asks Sheets 113 and 114 (2026-10-22) release each noncredit share on
NC-1 (exhibits built or adopted for the noncredit program's learning, against
the greater of 2 and 5% of nc_cdcp, capped at 10) and NC-2 (a noncredit CPL
portfolio-development course chaptered in a CDCP program). The builder reads one
service-role RPC (kb/supabase_cpl_funding_nc_counts.sql) and matches here.

What this pins, in order of how expensive each would be to get wrong:

  1. ABSENT, NOT ZERO. With no RPC payload there is no nc_exh / nc_cdcp /
     nc_course key anywhere. srcDelivered() asks the artifact for the key, and a
     zero would turn TBA into a measured nothing.
  2. NO DENOMINATOR, NO TARGET. An institution COCI does not carry (or carries
     with no funding category) gets no nc_cdcp: a 0 would set NC-1's floor of 2.
  3. THE CHANNELS COUNT AS S468 MEASURED. Channel 2 (a target credit course
     with a CDCP twin), channel 1 (the exhibit's own title), channel 4 (the
     attested list, by MAP exhibit ID or title); one exhibit counts once.
  4. A STANDALONE COUNTS AT ITS DISTRICT'S CREDIT COLLEGES, against its own CDCP
     titles, and lands in origination.in_scope, never in colleges.
  5. NC-2 COUNTS ONLY A CONFIRMED COURSE: an attested control number the COCI
     read did not confirm stays 0.
  6. CHANNEL 3 COUNTS ONLY A CONFIRMED CROSSWALK ROW (funding/nc_credential_crosswalk.json),
     and only while one of its courses is still a CDCP title there; a proposed row
     counts nothing, and an exhibit already counted counts once.
  7. NEVER GUESSED. A COCI name that does not resolve is logged and moves nothing.
  9. MAP'S OWN DESIGNATION COUNTS (2026-11-12). An exhibit whose mode of learning
     is Noncredit (nc_mode true) counts with no title match at all: Las Positas
     read 9 against 47 in MAP while the count leaned on titles alone. It counts
     once beside another channel, and an absent or false nc_mode counts nothing.
     The count runs after the nightly refresh of the table it reads.
 10. ONLY A QUALIFYING TYPE COUNTS BY MODE OF LEARNING (Sam, 2026-12-10, #4510 PR 1): Credit By Exam,
     Industry Certification and Portfolio Review. Standardized Assessment and Other count only through a
     mirrored channel or a confirmed crosswalk row; a payload with no cpl_type keeps the earlier count; the
     run prints a receipt of IDs and counts.
  8. A COLD RPC GETS A SECOND TRY. PostgREST cancels at the authenticator's 8 s and
     answers 500 (2026-10-25 11:40Z); the retry answers warm. A 4xx is not retried.

Run: python3 tests/funding_nc_counts_test.py
"""
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BUILDER = os.path.join(ROOT, "funding", "_build_funding_performance.py")
SQL = os.path.join(ROOT, "kb", "supabase_cpl_funding_nc_counts.sql")
WORKFLOW = os.path.join(ROOT, ".github", "workflows", "daily-dashboard.yml")
VIEW = "View_StudentAggregatedValues_APIDataset"
COLUMNS = ["College", "Catalog Year", "Applied Credits", "Eligible Credits",
           "Transcribed Credits", "MAP Internal StudentID", "Potential Student", "Test Student"]
NC_KEYS = ("nc_exh", "nc_cdcp", "nc_course")

failures = []
checks = [0]


def check(label, cond, detail=""):
    checks[0] += 1
    if cond:
        print(f"PASS  {label}")
    else:
        print(f"FAIL  {label}" + (f"  — {detail}" if detail else ""))
        failures.append(label)


MAP_ROWS = [["Bakersfield College", "2026-2027", "6", "12", "6", f"b{i}", "", ""] for i in range(12)]


def ex(college, xid, title, title_norm, targets, exhibit_id=None):
    return {"college": college, "xid": xid, "exhibit_id": exhibit_id if exhibit_id is not None else xid,
            "title": title, "title_norm": title_norm, "targets": targets}


FIXTURE = {
    "fiscal_year": "2026-27",
    "institutions": [
        {"college": "Cabrillo College", "cdcp": 166,
         "titles": ["blueprint reading", "understanding infant development", "esl beginning literacy"]},
        {"college": "Cypress College", "cdcp": 0, "titles": []},
        {"college": "North Orange Continuing Education", "cdcp": 199, "titles": ["esl level one"]},
        {"college": "Nowhere Community College", "cdcp": 40, "titles": ["blueprint reading"]},
    ],
    "exhibits": [
        ex("Cabrillo College", "C-1", "Blueprint Reading I", "blueprint reading i", ["blueprint reading"]),   # channel 2
        ex("Cabrillo College", "C-2", "Understanding Infant Development", "understanding infant development", []),  # channel 1
        ex("Cabrillo College", "C-3", "Calculus", "calculus", ["calculus"]),                                 # none
        ex("Cabrillo College", "C-4", "QuickBooks", "quickbooks", []),                                       # attested by id
        ex("Cabrillo College", "t:French Wines", "French Wines", "french wines", [], exhibit_id=""),         # attested by title
        ex("Cabrillo College", "C-7", "Fork Lift", "fork lift", []),                                       # proposed only
        ex("Cabrillo College", "t:Wine Pairing", "Wine Pairing", "wine pairing", [], exhibit_id=""),        # course gone
        ex("Cabrillo College", "C-6", "Blueprint Reading", "blueprint reading", ["blueprint reading"]),      # channels 1 and 2: once
        ex("Cypress College", "CY-1", "ESL One", "esl one", ["esl level one"]),                              # NOCE's twin
        ex("Fullerton College", "CY-1", "ESL One", "esl one", ["esl level one"]),                            # same exhibit, adopted
        ex("Santa Ana College", "SA-1", "ESL One", "esl one", ["esl level one"]),                            # outside NOCE's district
    ],
    "attestations": [
        {"college": "Cabrillo", "status": "self_attested", "exhibits": "c-4; french wines\nNOT-IN-MAP",
         "portfolio_course": "CCC000111"},
        {"college": "NOCE", "status": "confirmed", "exhibits": None, "portfolio_course": "CCC000999"},
    ],
    "portfolio_courses": [{"college": "Cabrillo College", "control_number": "CCC000111"}],
}


CROSSWALK = {"rows": [
    {"college": "Cabrillo College", "exhibit": "C-3", "status": "confirmed", "confirmed_by": "test",
     "courses": [{"code": "BP 400", "title_norm": "blueprint reading"}]},                  # counts
    {"college": "Cabrillo College", "exhibit": "C-7", "status": "proposed", "confirmed_by": None,
     "courses": [{"code": "BP 400", "title_norm": "blueprint reading"}]},                  # proposed: no
    {"college": "Cabrillo College", "exhibit": "Wine Pairing", "status": "confirmed", "confirmed_by": "test",
     "courses": [{"code": "X 1", "title_norm": "no longer offered"}]},                     # course gone: no
    {"college": "Cabrillo College", "exhibit": "C-1", "status": "confirmed", "confirmed_by": "test",
     "courses": [{"code": "BP 400", "title_norm": "blueprint reading"}]},                  # channel 2 already: once
]}
COMMITTED_XWALK = os.path.join(ROOT, "funding", "nc_credential_crosswalk.json")


def run_builder(fixture=None, crosswalk=None):
    payload = [{"viewName": VIEW, "generatedAt": "2026-10-25T00:00:00+00:00",
                "columnName": COLUMNS, "columnValue": MAP_ROWS}]
    env = {k: v for k, v in os.environ.items() if k != "SUPABASE_SERVICE_KEY"}
    with tempfile.TemporaryDirectory() as td:
        src = os.path.join(td, "CustomReport_latest.json")
        out = os.path.join(td, "out.js")
        with open(src, "w", encoding="utf-8") as f:
            json.dump(payload, f)
        argv = [sys.executable, BUILDER, src, "--out", out]
        if fixture is not None:
            fx = os.path.join(td, "nc_counts.json")
            with open(fx, "w", encoding="utf-8") as f:
                json.dump(fixture, f)
            argv += ["--nc-counts", fx]
        if crosswalk is not None:
            xw = os.path.join(td, "xwalk.json")
            with open(xw, "w", encoding="utf-8") as f:
                json.dump(crosswalk, f)
            argv += ["--nc-crosswalk", xw]
        proc = subprocess.run(argv, capture_output=True, text=True, cwd=td, env=env)
        if proc.returncode != 0:
            raise AssertionError(f"builder exited {proc.returncode}\n{proc.stderr}")
        text = open(out, encoding="utf-8").read()
    return json.loads(text[text.index("{"):text.rindex("};") + 1]), proc.stdout


def all_keys(obj, out=None):
    out = set() if out is None else out
    if isinstance(obj, dict):
        for k, v in obj.items():
            out.add(k)
            all_keys(v, out)
    elif isinstance(obj, list):
        for v in obj:
            all_keys(v, out)
    return out


def main():
    # ── 1. no payload: absent, never zero ───────────────────────────────────
    p, log = run_builder()
    keys = all_keys(p)
    check("1a: with no RPC payload and no key, no nc_exh, nc_cdcp or nc_course anywhere",
          not any(k in keys for k in NC_KEYS), str(sorted(k for k in keys if k.startswith("nc_"))))
    check("1b: …and the run says why", "SUPABASE_SERVICE_KEY unset" in log)
    check("1c: the MAP measures still build", p["statewide"].get("pe", 0) > 0)

    # ── 2-6. a payload ──────────────────────────────────────────────────────
    p, log = run_builder(FIXTURE, {"rows": []})
    cols, st = p["colleges"], p["statewide"]
    og = (p.get("origination") or {}).get("in_scope") or {}
    cab, noce = cols.get("Cabrillo", {}), og.get("NOCE", {})
    check("2a: an institution COCI does not carry gets no nc_cdcp (Fresno City)",
          "nc_cdcp" not in cols.get("Fresno City", {}))
    check("2b: an institution COCI carries with no CDCP course gets a measured 0 (Cypress)",
          cols.get("Cypress", {}).get("nc_cdcp") == 0)
    check("3a: Cabrillo counts channels 1, 2 and 4, each exhibit once (C-1, C-2, C-4, French Wines, C-6)",
          cab.get("nc_exh") == 5, f"got {cab.get('nc_exh')}")
    check("3b: Cabrillo's denominator is its CDCP course count", cab.get("nc_cdcp") == 166)
    check("3c: Cypress counts no exhibit whose twin is NOCE's course", cols.get("Cypress", {}).get("nc_exh") == 0)
    check("4a: NOCE lands in origination.in_scope, never in colleges", "NOCE" not in cols and noce.get("nc_cdcp") == 199)
    check("4b: NOCE counts its district's exhibit once across Cypress and Fullerton, never Santa Ana's",
          noce.get("nc_exh") == 1, f"got {noce.get('nc_exh')}")
    check("5a: NC-2 counts Cabrillo's confirmed course", cab.get("nc_course") == 1)
    check("5b: an attested course COCI did not confirm stays 0 (NOCE)", noce.get("nc_course") == 0)
    check("6a: a COCI name that does not resolve is logged", "Nowhere Community College" in log)
    check("6b: …and moves no figure", st.get("nc_cdcp") == 166 + 0 + 199, f"got {st.get('nc_cdcp')}")
    check("6c: the statewide keys srcDelivered() reads are the institutions' sums",
          st.get("nc_exh") == 6 and st.get("nc_course") == 1, f"got {st.get('nc_exh')} / {st.get('nc_course')}")

    # ── channel 3: the curated crosswalk ────────────────────────────────────
    p3, log3 = run_builder(FIXTURE, CROSSWALK)
    cab3 = p3["colleges"].get("Cabrillo", {})
    check("6d: a confirmed crosswalk row adds its exhibit; a proposed row, a row whose course is no longer "
          "CDCP, and an exhibit already counted add nothing (5 + C-3 = 6)",
          cab3.get("nc_exh") == 6, f"got {cab3.get('nc_exh')}")
    check("6e: the run log names the confirmed rows it read", "3 confirmed crosswalk row(s)" in log3)
    xw = json.load(open(COMMITTED_XWALK, encoding="utf-8"))
    rows = xw.get("rows") or []
    check("6f: every committed crosswalk row is proposed or confirmed, and a confirmed row names who confirmed it",
          rows and all(r.get("status") in ("proposed", "confirmed") for r in rows) and
          all(r.get("confirmed_by") for r in rows if r.get("status") == "confirmed"))
    check("6g: every committed row names its college, exhibit and at least one course title_norm",
          all(r.get("college") and r.get("exhibit") and r.get("courses") and
              all(c.get("title_norm") for c in r["courses"]) for r in rows))

    # ── the SQL and the workflow ────────────────────────────────────────────
    sql = open(SQL, encoding="utf-8").read()
    check("7a: the RPC is closed to public, anon and authenticated, open to service_role (Rule 10 b2)",
          "revoke all on function public.cpl_funding_nc_counts() from public, anon, authenticated;" in sql and
          "grant execute on function public.cpl_funding_nc_counts() to service_role;" in sql)
    check("7b: the RPC returns no attestor, email or award count",
          not any(w in sql.split("select jsonb_build_object(")[1] for w in ("attestor", "email", "nc_awarded_count")))
    # The daily's build commands live in scripts/daily_build.sh, run by its one build step (S641): read in place.
    wf = open(WORKFLOW, encoding="utf-8").read().replace("run: bash scripts/daily_build.sh", "run: bash scripts/daily_build.sh\n" + open(os.path.join(ROOT, "scripts", "daily_build.sh"), encoding="utf-8").read())
    step = wf[wf.index('step "Build funding priority-metric actuals"'):]   # its block in scripts/daily_build.sh
    step = step[:step.index('\nstep "', 10)]
    check("7c: the daily step hands the builder the service key", "SUPABASE_SERVICE_KEY" in step)

    # ── the retry on a cold RPC (S476) ──────────────────────────────────────
    import importlib.util
    import io
    import urllib.error
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location("bfp", BUILDER)
    bfp = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(bfp)

    def fake(codes):
        calls = []
        def urlopen(req, timeout=None):
            code = codes[len(calls)]
            calls.append(code)
            if code != 200:
                raise urllib.error.HTTPError(req.full_url, code, "err", {}, io.BytesIO(b""))
            return io.BytesIO(b'{"institutions": []}')
        return urlopen, calls

    op, calls = fake([500, 200])
    got = bfp.call_nc_counts_rpc("http://x/rpc", "k", wait=0, urlopen=op)
    check("8a: a 500 then a 200 returns the payload on the second attempt",
          got == {"institutions": []} and calls == [500, 200], f"{got} {calls}")
    op, calls = fake([500, 500, 500])
    got = bfp.call_nc_counts_rpc("http://x/rpc", "k", wait=0, urlopen=op)
    check("8b: three 500s give up and return None (the keys stay absent)", got is None and len(calls) == 3)
    op, calls = fake([403, 200])
    got = bfp.call_nc_counts_rpc("http://x/rpc", "k", wait=0, urlopen=op)
    check("8c: a 4xx is not retried", got is None and calls == [403])

    # ── 9. MAP's own designation: the Noncredit mode of learning ────────────
    fx = json.loads(json.dumps(FIXTURE))
    fx["exhibits"] += [
        dict(ex("Cabrillo College", "C-20", "Noncredit Course for KIN 1", "noncredit course kin", []), nc_mode=True),
        dict(ex("Cabrillo College", "C-21", "Welding Basics", "welding basics", []), nc_mode=False),
        dict(ex("Cabrillo College", "C-22", "Yoga", "yoga", [])),                       # no nc_mode key
        dict(ex("Santa Ana College", "SA-9", "Noncredit ESL", "noncredit esl", []), nc_mode=True),
    ]
    for e in fx["exhibits"]:
        if e["xid"] == "C-1":
            e["nc_mode"] = True                                                        # channel 2 already
    p9, _ = run_builder(fx, {"rows": []})
    check("9a: an exhibit MAP lists as Noncredit counts with no title match; one already counted counts once",
          p9["colleges"].get("Cabrillo", {}).get("nc_exh") == cab.get("nc_exh") + 1,
          f"got {p9['colleges'].get('Cabrillo', {}).get('nc_exh')} against {cab.get('nc_exh')}")
    check("9b: it counts for its own college only (NOCE's count is unmoved by Santa Ana's)",
          ((p9.get("origination") or {}).get("in_scope") or {}).get("NOCE", {}).get("nc_exh") == noce.get("nc_exh"))
    check("9c: the SQL returns nc_mode from the table's learning_mode",
          "'nc_mode', nc_mode" in sql and "learning_mode" in sql)
    build = open(os.path.join(ROOT, "scripts", "daily_build.sh"), encoding="utf-8").read()
    check("9d: the daily build refreshes the exhibit table before it counts",
          0 < build.find("chatbox/sync_chatbox_exhibits.py") < build.find("funding/_build_funding_performance.py"))

    import datetime
    d0 = datetime.date(2026, 11, 12)
    check("9e: a table never refreshed, or last changed days ago, prints a warning; a fresh one and an old payload do not",
          "never been refreshed" in (bfp.exhibits_stale_warning({"exhibits_synced_at": None}, d0) or "")
          and "5 days ago" in (bfp.exhibits_stale_warning({"exhibits_synced_at": "2026-11-07T06:20:00+00:00"}, d0) or "")
          and bfp.exhibits_stale_warning({"exhibits_synced_at": "2026-11-12T06:20:00+00:00"}, d0) is None
          and bfp.exhibits_stale_warning({}, d0) is None)

    # ── 10. only a qualifying type counts by mode of learning (Sam, 2026-12-10, #4510 PR 1) ──
    # Channel 5 counts Credit By Exam, Industry Certification and Portfolio Review alone; a mirrored match (title,
    # CDCP twin, attested list) and a confirmed crosswalk row keep counting whatever the type; a payload with no
    # cpl_type keeps the earlier count.
    fx10 = json.loads(json.dumps(FIXTURE))
    fx10["exhibits"] += [
        dict(ex("Cabrillo College", "C-30", "AP English Language", "ap english language", []),
             nc_mode=True, cpl_type="Standardized Assessment"),                               # mode only: dropped
        dict(ex("Cabrillo College", "C-31", "AP Drafting", "ap drafting", ["blueprint reading"]),
             nc_mode=True, cpl_type="Standardized Assessment"),                               # CDCP twin: kept
        dict(ex("Cabrillo College", "C-32", "Noncredit Welding", "noncredit welding", []),
             nc_mode=True, cpl_type="Other"),                                                 # mode only: dropped
        dict(ex("Cabrillo College", "C-33", "Shop Safety", "shop safety", []),
             nc_mode=False, cpl_type="Other"),                                                # crosswalk: kept
        dict(ex("Cabrillo College", "C-34", "ESL Final Exam", "esl final exam", []),
             nc_mode=True, cpl_type="Credit By Exam"),                                        # qualifying: kept
        dict(ex("Cabrillo College", "C-35", "OSHA 10", "osha 10", []),
             nc_mode=True, cpl_type="Industry Certification"),                                # qualifying: kept
        dict(ex("Cabrillo College", "C-36", "Garden Portfolio", "garden portfolio", []),
             nc_mode=True, cpl_type="Portfolio Review"),                                      # qualifying: kept
    ]
    xw10 = {"rows": [{"college": "Cabrillo College", "exhibit": "C-33", "status": "confirmed", "confirmed_by": "test",
                      "courses": [{"code": "BP 400", "title_norm": "blueprint reading"}]}]}
    p10, log10 = run_builder(fx10, xw10)
    cab10 = p10["colleges"].get("Cabrillo", {}).get("nc_exh")
    base = cab.get("nc_exh")
    check("10a: a Standardized Assessment exhibit matched by mode of learning alone does not count; the three "
          "qualifying types do (5 + C-31 + C-33 + C-34 + C-35 + C-36 = 10)",
          cab10 == base + 5, f"got {cab10} against {base}")
    fx10b = json.loads(json.dumps(fx10))
    fx10b["exhibits"] = [e for e in fx10b["exhibits"] if e["xid"] != "C-31"]
    p10b, _ = run_builder(fx10b, xw10)
    check("10b: the same Standardized Assessment exhibit with a CDCP twin counts (the mirrored exemption): "
          "taking C-31 away moves the count by one",
          p10b["colleges"].get("Cabrillo", {}).get("nc_exh") == cab10 - 1)
    fx10c = json.loads(json.dumps(fx10))
    fx10c["exhibits"] = [e for e in fx10c["exhibits"] if e["xid"] != "C-32"]
    p10c, _ = run_builder(fx10c, xw10)
    check("10c: an Other exhibit matched by mode of learning alone does not count: taking C-32 away moves nothing",
          p10c["colleges"].get("Cabrillo", {}).get("nc_exh") == cab10)
    p10d, _ = run_builder(fx10, {"rows": []})
    check("10d: a confirmed crosswalk row keeps an Other exhibit counted: without the row C-33 drops",
          p10d["colleges"].get("Cabrillo", {}).get("nc_exh") == cab10 - 1)
    fx10e = json.loads(json.dumps(fx10))
    for e in fx10e["exhibits"]:
        e.pop("cpl_type", None)
    p10e, log10e = run_builder(fx10e, xw10)
    check("10e: a payload without cpl_type keeps the earlier count: every Noncredit-mode exhibit counts (5 + 7 = 12)",
          p10e["colleges"].get("Cabrillo", {}).get("nc_exh") == base + 7,
          f"got {p10e['colleges'].get('Cabrillo', {}).get('nc_exh')}")
    check("10f: the receipt counts by channel, names the dropped types, and lists each kept non-qualifying exhibit "
          "with its type and channel; an untyped payload says so",
          "nc receipt: counted by channel" in log10 and "Other=1, Standardized Assessment=1" in log10 and
          "Cabrillo | C-31 | Standardized Assessment | cdcp_twin" in log10 and
          "Cabrillo | C-33 | Other | crosswalk" in log10 and "C-30" not in log10 and
          "carries no cpl_type" in log10e)
    check("10g: the receipt carries exhibit IDs and counts, never a title",
          "AP English" not in log10 and "AP Drafting" not in log10 and "Shop Safety" not in log10)
    check("10h: the SQL returns cpl_type per exhibit", "min(cpl_type) as cpl_type" in sql and "'cpl_type', cpl_type" in sql)
    trig = dict(ln.split("=", 1) for ln in open(os.path.join(ROOT, "kb", "migrations", ".apply"), encoding="utf-8")
                .read().splitlines() if "=" in ln and not ln.startswith("#"))
    mig = os.path.join(ROOT, "kb", "migrations", "2026-12-10_s791_cpl_funding_nc_counts_cpl_type.sql")
    rb = mig.replace(".sql", "_rollback.sql")
    if trig.get("file", "").endswith("s791_cpl_funding_nc_counts_cpl_type.sql"):
        ms, rs = open(mig, encoding="utf-8").read(), open(rb, encoding="utf-8").read()
        check("10i: the migration and its rollback each close the function (Rule 10 b2); only the migration "
              "returns cpl_type",
              all("revoke all on function public.cpl_funding_nc_counts() from public, anon, authenticated;" in t and
                  "grant execute on function public.cpl_funding_nc_counts() to service_role;" in t for t in (ms, rs))
              and "'cpl_type', cpl_type" in ms and "'cpl_type'" not in rs)

    # ── 11. the student-articulation count, for the noncredit-only institutions (Malone, 2026-12-16) ──
    def scoped(payload_, key):
        return ((payload_.get("origination") or {}).get("in_scope") or {}).get(key, {})

    fx11 = json.loads(json.dumps(FIXTURE))
    fx11["attestations"].append({"college": "Calbright", "status": "confirmed", "exhibits": None,
                                 "portfolio_course": None})
    # Three Noncredit-mode exhibits somewhere in the state: Calbright's channel count would be 3 (plus none of its own).
    for i in range(3):
        e = ex("Santa Ana College", f"NM-{i}", f"Noncredit Mode {i}", f"noncredit mode {i}", [])
        e["nc_mode"] = True
        fx11["exhibits"].append(e)
    p11a, log11a = run_builder(fx11)
    noce_a, cal_a = scoped(p11a, "NOCE"), scoped(p11a, "Calbright")
    check("11a: a payload without student_exhibits keeps NOCE's channel count and says which count it is",
          noce_a.get("nc_exh") == noce.get("nc_exh") and noce_a.get("nc_exh_listed") == noce.get("nc_exh") and
          "nc_exh_on_students" not in noce_a, f"got {noce_a}")
    check("11b: without student_exhibits Calbright's exhibit count is absent, never the statewide channel count",
          "nc_exh" not in cal_a and cal_a.get("nc_exh_listed") == 3 and "Calbright: listed=3" in log11a and
          "counted=absent" in log11a, f"got {cal_a}")

    fx11["student_exhibits"] = [
        # NOCE, under both of its MAP entries. CY-1 is at Cypress and Fullerton (2), SA-1 at Santa Ana (1),
        # NO-SUCH at no college (0). CY-1 on both entries counts once: 2 + 1 + 0 = 3.
        {"college": "North Orange Continuing Education Credit", "exhibit_id": "CY-1"},
        {"college": "North Orange Continuing Education", "exhibit_id": "CY-1"},
        {"college": "North Orange Continuing Education Credit", "exhibit_id": "SA-1"},
        {"college": "North Orange Continuing Education", "exhibit_id": "NO-SUCH"},
        # Calbright: SA-1 (1) + C-3 at Cabrillo (1) = 2, below its channel count of 3.
        {"college": "Calbright College Credit", "exhibit_id": "SA-1"},
        {"college": "Calbright College Credit", "exhibit_id": "C-3"},
        # A college that is not a noncredit-only institution: ignored.
        {"college": "Cabrillo College", "exhibit_id": "CY-1"},
    ]
    p11, log11 = run_builder(fx11)
    noce11, cal11, cab11 = scoped(p11, "NOCE"), scoped(p11, "Calbright"), p11["colleges"].get("Cabrillo", {})
    check("11c: NOCE takes the higher count: each exhibit on its students once per college that articulates it "
          "(2 + 1 + 0 = 3 against a channel count of 1), an exhibit on both of its MAP entries counted once",
          noce11.get("nc_exh") == 3 and noce11.get("nc_exh_on_students") == 3 and noce11.get("nc_exh_listed") == 1,
          f"got {noce11}")
    check("11d: Calbright takes the student count alone, even below its channel count (2, never 3)",
          cal11.get("nc_exh") == 2 and cal11.get("nc_exh_on_students") == 2 and cal11.get("nc_exh_listed") == 3,
          f"got {cal11}")
    check("11e: a credit college's count never reads student_exhibits",
          cab11.get("nc_exh") == cab.get("nc_exh") and "nc_exh_on_students" not in cab11)
    fx11f = json.loads(json.dumps(fx11))
    fx11f["student_exhibits"] = [r for r in fx11f["student_exhibits"] if r["exhibit_id"] == "NO-SUCH"]
    p11f, _ = run_builder(fx11f)
    check("11f: where the student count is lower, NOCE keeps its channel count; Calbright with no exhibit on a "
          "student counts a measured 0",
          scoped(p11f, "NOCE").get("nc_exh") == 1 and scoped(p11f, "Calbright").get("nc_exh") == 0,
          f"got {scoped(p11f, 'NOCE')} {scoped(p11f, 'Calbright')}")
    check("11g: the receipt names each institution's two counts, the rule, and the exhibit IDs at no college",
          "NOCE: listed=1, on students=3 from 3 exhibit ID(s) on its students, counted=3 (the higher)" in log11 and
          "at no college in the exhibit list: NO-SUCH" in log11 and
          "Calbright: listed=3, on students=2 from 2 exhibit ID(s) on its students, counted=2 (on students alone)" in log11)
    check("11h: the statewide exhibit sum follows the counts it adds",
          p11["statewide"]["nc_exh"] == p11a["statewide"]["nc_exh"] + (3 - 1) + 2,
          f"got {p11['statewide']['nc_exh']} against {p11a['statewide']['nc_exh']}")
    stx = sql[sql.index("  stx as ("):sql.index("  pcs as (")]
    built = sql.split("'student_exhibits'")[1].split("from stx")[0]
    check("11i: the SQL returns exhibit IDs alone for the three institutions: no student key, no count",
          "select distinct n.college, s.exhibit_id::text as exhibit_id" in stx and "student_key" not in stx and
          "count(" not in stx and "student" not in built and
          all(n in stx for n in ("Calbright College%", "North Orange Continuing Education%",
                                 "San Diego College of Continuing Education%")))
    mig11 = os.path.join(ROOT, "kb", "migrations", "2026-12-16_cpl_funding_nc_counts_student_exhibits.sql")
    ms11, rs11 = (open(f, encoding="utf-8").read() for f in (mig11, mig11.replace(".sql", "_rollback.sql")))
    fn = lambda t: t[t.index("create or replace function"):].split("$$;")[0]
    check("11j: the migration carries the SQL of record's function; it and its rollback close the function "
          "(Rule 10 b2); only the migration returns student_exhibits",
          fn(ms11) == fn(sql) and "'student_exhibits'" in ms11 and "student_exhibits" not in fn(rs11) and
          all("revoke all on function public.cpl_funding_nc_counts() from public, anon, authenticated;" in t and
              "grant execute on function public.cpl_funding_nc_counts() to service_role;" in t for t in (ms11, rs11)))
    import re as _re
    data_js = open(os.path.join(ROOT, "cpl_funding_data.js"), encoding="utf-8").read()
    feeders = json.loads(_re.search(r"window\.CPL_FUNDING = (\{.*\});\s*$", data_js, _re.S).group(1))["feeders"]
    own = {f["short"]: (f.get("nc_exh_target"), f.get("nc_exh_count")) for f in feeders
           if f.get("nc_exh_target") is not None or f.get("nc_exh_count")}
    check("11k: Calbright alone carries its own exhibit target (10) and the student-count rule",
          own == {"Calbright": (10, "student_articulations")}, f"got {own}")

    print(f"\n{checks[0] - len(failures)}/{checks[0]} passed")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
