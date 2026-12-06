#!/usr/bin/env python3
"""A load of filed records posts only the control numbers it is handed.

WHY (S776n, 2026-12-06). Sam's yes of 2026-12-02 loads the Active programs whose record is committed with no
live row. The college-wide step=load posts every such record whatever the state's status: the 09:12Z firing put 17
Active - Teachout Only and 2 Approved rows live beside 30 Active ones. Six colleges still hold 11 Active records
beside a non-Active one (Clovis, Lassen, Los Angeles Southwest, Ohlone, San Diego Mesa, Shasta), so step=load takes
only=. The ways it goes wrong:

  * it posts a key it was not handed;
  * a handed key the load cannot post (a typo, a record load_rows leaves out) drops in silence, and the
    receipt reads as a whole load;
  * the keys only= kept back vanish from the receipt;
  * the workflow passes only= to a reread, which posts its newest run's records and would ignore it.

Run from repo root: python3 tests/program_requirements_load_only_test.py
"""
import json
import os
import re
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_requirements_college as C  # noqa: E402

FAILS = []


def check(ok, what):
    print(("ok   " if ok else "FAIL ") + what)
    if not ok:
        FAILS.append(what)


def row(cn):
    return {"college": "Test College", "control_number": cn, "extracted_run": "1",
            "checks": {"coverage": True, "invented": True, "arithmetic": "equal"}}


ROWS = [row("00001"), row("00002"), row("00003")]
SKIPPED = [{"control_number": "00009", "why": "places none of its listed courses"}]
posted = []


def post(body):
    posted.append(body)
    return {"inserted_keys": [r["control_number"] for r in body["p_rows"]], "kept_keys": []}


real = (C.load_rows, C.RECEIPTS)
tmp = tempfile.mkdtemp()
C.load_rows, C.RECEIPTS = (lambda college, folder=None: (list(ROWS), list(SKIPPED))), tmp
try:
    code = C.load("Test College", "38000000001", post=post, only="00003,00001")
    receipt = json.load(open(C.receipt_path("Test College", "38000000001")))
    sent = [r["control_number"] for b in posted for r in b["p_rows"]]
    check(code == 0 and sorted(sent) == ["00001", "00003"], "only= posts the named keys and no other: %r" % sent)
    check(receipt["only"] == ["00003", "00001"] and receipt["not_posted_by_only"] == ["00002"],
          "the receipt names the keys handed and the keys only= kept back")
    check(receipt["posted"] == 2 and receipt["records"] == 4 and len(receipt["skipped"]) == 1,
          "records counts every committed record the load read: 2 posted, 1 kept back, 1 skipped")
    check("'00002'" not in receipt["rollback"] and "'00001'" in receipt["rollback"] and "'00003'" in receipt["rollback"],
          "the rollback names only the keys this load inserted")

    del posted[:]
    typo = C.load("Test College", "38000000002", post=post, only="00001,00007")
    check(typo == 2 and not posted and not os.path.exists(C.receipt_path("Test College", "38000000002")),
          "a handed key with no committed record refuses the whole load: nothing posted, no receipt")
    left_out = C.load("Test College", "38000000003", post=post, only="00009")
    check(left_out == 2 and not posted, "a handed key load_rows leaves out refuses the load, never a silent drop")

    del posted[:]
    whole = C.load("Test College", "38000000004", post=post)
    plain = json.load(open(C.receipt_path("Test College", "38000000004")))
    check(whole == 0 and len([r for b in posted for r in b["p_rows"]]) == 3 and "only" not in plain
          and plain["records"] == 4, "a load with no only= posts every row, and its receipt is as before")
    check(C.only_keys(" 00001, 00001 ,,00002 ") == ["00001", "00002"] and C.only_keys("") == [] and C.only_keys(None) == [],
          "only_keys reads each name once, in order, and reads empty as no filter")

    # The command line reaches the filter (the second reader's finding on #4249): a main() that dropped only=
    # would post every committed record at the college with every check above still passing.
    del posted[:]
    real_rpc, had_key = C._rpc, os.environ.get("SUPABASE_SERVICE_KEY")
    C._rpc = lambda path, body, key: post(body)
    os.environ["SUPABASE_SERVICE_KEY"] = "test"
    try:
        cli = C.main(["load", "--college", "Test College", "--run", "38000000005", "--only", "00002"])
    finally:
        C._rpc = real_rpc
        if had_key is None:
            del os.environ["SUPABASE_SERVICE_KEY"]
        else:
            os.environ["SUPABASE_SERVICE_KEY"] = had_key
    check(cli == 0 and [r["control_number"] for b in posted for r in b["p_rows"]] == ["00002"],
          "the script's load step hands --only to the load: the command line posts the named key alone")
finally:
    C.load_rows, C.RECEIPTS = real

wf = open(os.path.join(ROOT, ".github/workflows/program-requirements-college.yml")).read()
load_job = wf[wf.index("\n  load:\n"):]
load_job = load_job[:re.search(r"\n  [a-z_]+:\n", load_job[1:]).start() + 1]
check("ONLY: ${{ github.event.inputs.only || '' }}" in load_job and '--only "$ONLY"' in load_job,
      "the load job hands the dispatch's only= to the script")
check(re.search(r'if \[ "\$STEP" != "load" \]; then\s+echo "::error::only belongs', load_job) is not None,
      "the load job refuses only= on a reread, which would ignore it")
check(re.search(r'\[\[ "\$ONLY" =~ \^\[0-9A-Za-z\]\+\(,\[0-9A-Za-z\]\+\)\*\$ \]\]', load_job) is not None,
      "the load job reads only= as control numbers, comma-separated, before any step runs")

print("\n%d failed" % len(FAILS) if FAILS else "\nall passed")
sys.exit(1 if FAILS else 0)
