#!/usr/bin/env python3
"""The Mt. SAC WebCMS programs-of-study converter (S765, COBIx's load note of 2026-12-02): the source as received, the
zero-pad, the dedupe, the class split, the note's four examples, the committed load and receipt as the converter writes
them, the runner's add-only checks, and the three hunt rows counted from the file. Where a Postgres server is at hand
(PGTEST_HOST, or initdb as a non-root user), it also applies the table, then the load through the runner's wrap, twice:
284 rows, then none.
Run from repo root: python3 tests/program_webcms_extract_test.py
"""
import hashlib
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import _program_webcms_extract as X  # noqa: E402
import supabase_migrate as M  # noqa: E402

failures, n = [], [0]


def check(cond, msg):
    n[0] += 1
    print(("  ok   " if cond else "  FAIL ") + msg)
    if not cond:
        failures.append(msg)


MIG = os.path.join(ROOT, "kb", "migrations")
LOAD = os.path.join(MIG, "2026-12-02_s765_mtsac_webcms_pos_load.sql")
RECEIPT = os.path.join(MIG, "2026-12-02_s765_mtsac_webcms_pos_load_receipt.json")
TABLE = os.path.join(MIG, "2026-12-02_s765_program_webcms_extract_table.sql")

raw, data = X.read_source(os.path.join(ROOT, X.SRC))
check(hashlib.sha256(raw).hexdigest() == X.SRC_SHA256 and len(raw) == 873932,
      "the committed extract is the file as received: sha256 38122f19...fd861, 873,932 bytes")
check(b"\r\n" in raw[:20] and len(data) == 293, "its CRLF line endings stayed, and it holds 293 records")

check(X.pad(3001) == "03001" and X.pad("41117") == "41117" and X.pad(None) is None and X.pad("") is None,
      "SP00 zero-pads to five digits (3001 -> 03001); a blank stays null")
check(X.clean("<p>A&amp;B&nbsp; <b>x</b>\n\t y</p>") == "A&B x y", "text: HTML stripped, entities decoded, spaces collapsed")
check(X.clean("Associate  in Science Degree") == "Associate in Science Degree", "the program type's double space collapses")
check(X.top6("050200 *Accounting") == "050200" and X.top6("0502.00* Accounting") == "050200",
      "a TOP code reads as six digits from either form")
cips = X.load_cip()
check(X.cip6("520301", cips) == "520301" and X.cip6("01.0901\t", cips) == "010901" and X.cip6("115", cips) is None,
      "a CIP code keeps only a six-digit value the CIP 2020 taxonomy holds")

prr = X.committed_records()
rows, rep = X.convert(data, X.load_coci(), cips, X.SRC_SHA256, prr, X.load_coci_all())
check(X.differences(rep) == [], "the dry run matches the note: %d read, %d collapsed, %d to load, %s"
      % (rep["read"], rep["collapsed"], rep["load"], rep["classes"]))
check(rep["classes"] == {"agree": 219, "coci_award_null": 6, "award_conflict": 44, "not_in_coci": 4,
                         "no_control_number": 11}, "the class split is 219, 6, 44, 4 and 11, for 284")
check(len({r["fingerprint"] for r in rows}) == len(rows) == 284, "every fingerprint is unique: a rerun adds nothing")
check(sorted(r["control_number"] for r in rows if r["row_class"] == "coci_award_null")
      == ["24075", "24088", "24113", "24215", "24342", "24374"], "the six coci_award_null rows are the note's")
check(sorted(r["control_number"] for r in rows if r["row_class"] == "not_in_coci") == ["08044", "08044", "24061", "24213"]
      and all(r["webcms_status"] == "Inactive" for r in rows if r["row_class"] == "not_in_coci"),
      "not_in_coci is 08044 twice, 24061 and 24213, all Inactive")
check(all(r["confidence"] == X.CONFIDENCE[r["row_class"]] for r in rows), "confidence follows the class")
check(all(r["control_number"] is None or len(r["control_number"]) == 5 for r in rows), "every control number is 5 digits or null")
check(all(("webcms_status_" + r["webcms_status"].lower() in r["flags"])
          == (r["webcms_status"] in ("Deleted", "Draft", "Inactive")) for r in rows),
      "a Deleted, Draft or Inactive WebCMS status flags its row, and no other status does")


def find(cn=None, title=None, ptype=None):
    return [r for r in rows if (cn is None or r["control_number"] == cn) and (title is None or r["program_title"] == title)
            and (ptype is None or r["program_type"] == ptype)]


a = find("03001", ptype="Associate in Science Degree")
check(len(a) == 1 and a[0]["row_class"] == "agree" and a[0]["confidence"] == 80 and a[0]["flags"] == []
      and a[0]["approved_date"] == "2019-01-09" and (a[0]["units_min"], a[0]["units_max"]) == (28.0, 29.0),
      "example 1: 03001 Accounting AS, approved 2019-01-09, 28 to 29 units, agree, 80, no flags")
b = find("03001", ptype="Certificate of Achievement")
check(len(b) == 1 and b[0]["row_class"] == "award_conflict" and b[0]["confidence"] == 20
      and "webcms_award_conflict" in b[0]["flags"], "example 1: its Certificate of Achievement row is an award_conflict")
c = find("24075")
check(len(c) == 1 and c[0]["row_class"] == "coci_award_null" and c[0]["confidence"] == 70
      and c[0]["flags"] == ["award_from_webcms_only"], "example 2: 24075 Sports Turf Management, coci_award_null, 70")
d = find("41117", ptype="Noncredit Certificate")
check(len(d) == 1 and d[0]["row_class"] == "award_conflict" and d[0]["confidence"] == 20 and d[0]["units_min"] == 0,
      "example 3: 41117 Electronics Technology Level 2, Noncredit Certificate, 0 units, award_conflict, 20")
e = find(title="Tutor Training")
check(sum(1 for r in data if r["ProgramTitle"] == "Tutor Training") == 3 and len(e) == 1
      and e[0]["row_class"] == "no_control_number" and e[0]["confidence"] == 25
      and e[0]["flags"] == ["no_control_number", "webcms_status_deleted"],
      "example 4: Tutor Training's 3 identical rows load as one, no_control_number, 25")
links = {(s.get("_SLOLink") or "").strip() for s in data} - {""}
check({r["slo_link"] for r in rows if r["slo_link"]} == links, "slo_link is kept as printed")

# The committed load and receipt are the converter's output, never hand-edited.
rel = os.path.relpath(RECEIPT, ROOT)
src = open(LOAD, encoding="utf-8").read()
check(src == X.sql(rows, rep, "s765_mtsac_webcms_pos_load", rel),
      "the committed load is what the converter writes (rerun kb/_program_webcms_extract.py --sql ... --receipt ...)")
rec = json.load(open(RECEIPT, encoding="utf-8"))
check(rec["source_sha256"] == X.SRC_SHA256 and rec["dry_run"]["classes"] == rep["classes"]
      and rec["dry_run"]["load"] == 284 and "read_run = %d" % X.READ_RUN in rec["undo"],
      "the receipt names the sha256, the class split, the 284 rows and the undo by read_run")
decl, _rw, why = M.declarations(src)
check(why is None and decl == {("public", "program_webcms_extract"): 284} and M.max_tables(src),
      "the load declares public.program_webcms_extract 284 max")
keys, why_max = M.insert_only(src, M.max_tables(src))
check(why_max is None and tuple(keys.get(("public", "program_webcms_extract")) or ()) == ("college", "fingerprint"),
      "the runner reads it as add-only, keyed on (college, fingerprint)")
check(M.count_lint(src) == [], "its VALUES list 284 rows, within the max")
check(M.declarations(open(TABLE, encoding="utf-8").read())[0] == {}, "the table file writes no rows and declares none")

# The hunt rows: counted from the file, so the seeds carry no typed-in figure.
seeds = {r["id"]: r for r in json.load(open(os.path.join(ROOT, "kb", "reference", "area_hunt_seeds.json"),
                                            encoding="utf-8"))["rows"]}
h = X.hunts(rows, X.load_coci_all())
for sid, got in (("hunt-programs-mtsac-webcms-award-conflict", len(h["award_conflict"])),
                 ("hunt-programs-mtsac-webcms-no-control-number", len(h["no_control_number"])),
                 ("hunt-programs-mtsac-webcms-gone-active-in-coci", len(h["gone_in_webcms_active_in_coci"]))):
    s = seeds.get(sid) or {}
    check(s.get("frees", {}).get("n") == got and ("(%d)" % got) in s.get("title", "")
          and len(s.get("examples") or []) >= 2 and s.get("owner") and s.get("recheck_on") == "2026-12-09"
          and s.get("found_on") == "2026-12-02",
          "hunt row %s counts %d from the file, with examples, an owner and a recheck date" % (sid, got))
gone = {g["coci_control_number"] for g in h["gone_in_webcms_active_in_coci"]}
check({"36441", "30541", "37437"} <= gone, "the gone-but-Active row holds the note's examples 36441, 30541, 37437")


def _postgres():
    import glob, shutil, subprocess, tempfile, atexit  # noqa: E401
    if os.environ.get("PGTEST_HOST"):
        return {"host": os.environ["PGTEST_HOST"], "port": os.environ.get("PGTEST_PORT", "5432")}
    initdb = sorted(glob.glob("/usr/lib/postgresql/*/bin/initdb"))
    if not initdb or not shutil.which("psql") or os.geteuid() == 0:
        return None
    bindir, tmp = os.path.dirname(initdb[-1]), tempfile.mkdtemp()
    data_dir = os.path.join(tmp, "data")
    subprocess.run([os.path.join(bindir, "initdb"), "-D", data_dir, "-U", "postgres", "-A", "trust"], check=True,
                   capture_output=True)
    subprocess.run([os.path.join(bindir, "pg_ctl"), "-D", data_dir, "-w", "-l", os.path.join(tmp, "log"), "-o",
                    "-k %s -p 54337 -c listen_addresses=''" % tmp, "start"], check=True, capture_output=True)
    atexit.register(lambda: subprocess.run([os.path.join(bindir, "pg_ctl"), "-D", data_dir, "-m", "immediate", "stop"],
                                           capture_output=True))
    return {"host": tmp, "port": "54337"}


PG = _postgres()
if PG is None:
    print("  skip the Postgres apply: no server (set PGTEST_HOST, or run where initdb runs as a non-root user)")
else:
    import subprocess

    def psql(db, sql):
        r = subprocess.run(["psql", "-h", PG["host"], "-p", PG["port"], "-U", "postgres", "-d", db, "-X", "-q", "-At",
                            "-v", "ON_ERROR_STOP=1"], input=sql, capture_output=True, text=True)
        return r.returncode, r.stdout.strip(), r.stderr.strip()

    for role in ("anon", "authenticated", "service_role"):
        psql("postgres", "create role %s" % role)
    psql("postgres", "drop database if exists webcms")
    psql("postgres", "create database webcms")
    rc, _o, err = psql("webcms", open(TABLE, encoding="utf-8").read())
    check(rc == 0, "the table migration applies%s" % ("" if rc == 0 else ": " + err[-300:]))
    overflow = open(os.path.join(MIG, "2026-12-01_s761_load_overflow.sql"), encoding="utf-8").read()
    psql("webcms", overflow)
    for i, want in ((1, "284"), (2, "284")):
        body = M.wrap(src, decl, set(), "2026120200000%d" % i, keys, "s765_mtsac_webcms_pos_load", os.path.relpath(LOAD, ROOT))
        rc, out, err = psql("webcms", body)
        got = psql("webcms", "select count(*) from public.program_webcms_extract")[1]
        check(rc == 0 and got == want, "load %d through the runner's nets: %s rows in the table%s"
              % (i, got, "" if rc == 0 else ": " + err[-300:]))
    check(psql("webcms", "select count(*) from public.load_overflow")[1] == "0", "nothing went to load_overflow")

if failures:
    print("FAIL: %d" % len(failures))
    sys.exit(1)
print("program_webcms_extract_test.py: %d/%d checks passed" % (n[0], n[0]))
