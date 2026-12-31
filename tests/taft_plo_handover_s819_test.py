#!/usr/bin/env python3
"""Guards for kb/_taft_plo_handover_s819.py (S819; Sam, 2026-12-16): Taft's program outcomes from the handed-over catalog.

The failure modes these checks pin: a record, an outcomes-only file, the migration, its rollback or the receipt
drifting from the hand-over (--check); an outcome reworded, dropped, reordered or added twice (every loaded program
ends with the catalog's outcomes, in order, and the outcomes a record held stay first and untouched: Art History 31290
keeps its 2 and takes 3); an outcome with no printed line under the catalog text's sha256; the two rules running
together (a block whose lead-in names a degree's major shared with any program outside the 11 certificates of the
Dec 15 ruling's four sections); a skipped program loaded (Modern Policing 46515, the 2 local-only certificate blocks,
the 4 that already hold their outcomes); an outcomes-only file reaching records/, where the college load would post
it as a requirements record; the write losing its add-only form, its guard, its declared count or its all-or-nothing
end; the undo missing a row of the batch; and the cohort key not riding in the load's checks. Committed files only;
no network. Pure-stdlib python. Run from repo root: python3 tests/taft_plo_handover_s819_test.py
"""
import csv
import importlib.util
import io
import json
import os
import re
import sys
from contextlib import redirect_stdout

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))


def _mod(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


M = _mod("taft_plo_handover_s819", "kb/_taft_plo_handover_s819.py")
FAILS = []


def check(ok, what):
    print(("ok   " if ok else "FAIL ") + what)
    if not ok:
        FAILS.append(what)


def read(path):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


buf = io.StringIO()
with redirect_stdout(buf):
    rc = M.main(["--check"])
check(rc == 0, "the records, the outcomes-only files, the SQL and the receipt match the hand-over (--check)")

with open(os.path.join(M.HANDOVER, "plo_rows.csv"), encoding="utf-8", newline="") as fh:
    plos = list(csv.DictReader(fh))
receipt = read(M.RECEIPT)
rows = {r["control_number"]: r for r in receipt["rows"]}
lines = M.cited()
c = receipt["counts"]

# The counts are the data's, never typed in: they are recomputed here from plo_rows.csv.
loaded_actions = M.OWN_EXISTING + M.OWN_NEW + M.SECTION_EXISTING + M.SECTION_NEW
staged = [r for r in plos if r["action"] in loaded_actions]
check(len({r["control_number"] for r in staged}) == c["programs"] == len(rows),
      "the receipt loads every staged program (%d)" % len(rows))
held = sum(len(r["outcomes_before"]) for r in rows.values())
check(c["outcomes_added"] == len(staged) - held and c["outcomes_already_held_and_kept"] == held,
      "outcomes added = staged outcomes minus the ones already on the rows (%d = %d - %d)"
      % (c["outcomes_added"], len(staged), held))
own = [r for r in staged if r["action"] in M.OWN_EXISTING + M.OWN_NEW]
sec = [r for r in staged if r["action"] in M.SECTION_EXISTING + M.SECTION_NEW]
check(c["own_block"]["programs"] == len({r["control_number"] for r in own})
      and c["section_level_ruling_2026_12_15"]["programs"] == len({r["control_number"] for r in sec})
      and c["section_level_ruling_2026_12_15"]["outcomes_added"] == len(sec),
      "the two rules are counted apart (own block %d programs, section level %d programs and %d outcomes)"
      % (c["own_block"]["programs"], c["section_level_ruling_2026_12_15"]["programs"], len(sec)))

# Every loaded program ends with the catalog's outcomes, verbatim and in order; what it held stays first.
for cn, r in sorted(rows.items()):
    want = [x["outcome_text"] for x in sorted((x for x in staged if x["control_number"] == cn),
                                              key=lambda x: int(x["outcome_seq"]))]
    new = r["write"] == "insert"
    f = read(os.path.join(M.OUTCOMES_ONLY if new else M.RECORDS, cn + ".json"))
    got = f["record"]["program"]["outcomes"]
    before = r["outcomes_before"]
    added = [a["text"] for a in r["added"]]
    ok = (got == want and got == before + added and len(set(got)) == len(got)
          and not (set(before) & set(added)) and added)
    if not ok:
        check(False, "%s: outcomes are the catalog's, the held ones first, none twice" % cn)
    for a in r["added"]:
        printed = " ".join(M.unmarked(lines[n - 1]) for n in a["text_file_lines"])
        if not a["text_file_lines"] or M.squash(a["text"]) not in M.squash(printed):
            check(False, "%s outcome %s is printed on its cited line" % (cn, a["seq"]))
    if "outcome" not in lines[r["text_file_line"] - 1].lower():
        check(False, "%s: its block line is an outcomes heading" % cn)
check(not FAILS, "all %d programs: the catalog's outcomes in order, held ones kept first, each added one on its "
      "cited line of the text (sha256 %s...)" % (len(rows), M.TEXT_SHA256[:8]))
check(read(M.LINES)["text_sha256"] == M.TEXT_SHA256 and receipt["source"]["text_sha256"] == M.TEXT_SHA256
      and receipt["source"]["docx_sha256"] == M.DOCX_SHA256, "the receipt and the cited lines name the catalog's sha256")

# Art History 31290: 2 kept, 3 added, 5 in all.
ah = rows["31290"]
check(len(ah["outcomes_before"]) == 2 and len(ah["added"]) == 3 and ah["outcomes_after"] == 5
      and read(os.path.join(M.RECORDS, "31290.json"))["record"]["program"]["outcomes"][:2] == ah["outcomes_before"],
      "Art History 31290 keeps its 2 outcomes, first and as filed, and takes 3 (5 in all)")

# Rule "own block" against rule "section level".
certs = {str(x["control_number"]): str(x["block"]) for x in read(os.path.join(M.HANDOVER, "section_certs_manifest.json"))}
section = {cn for cn, r in rows.items() if r["application"] != "own_block"}
check(section == set(certs) and len(certs) == 11 and set(certs.values()) == set(M.SECTION_BLOCKS),
      "the section-level rule covers exactly the manifest's 11 certificates, under the four ruled blocks")
by_block = {}
for cn, r in rows.items():
    by_block.setdefault(str(r["block"]), []).append(cn)
shared = {b: cns for b, cns in by_block.items() if len(cns) > 1}
check(set(shared) <= set(M.SECTION_BLOCKS) and all(
    sorted(cns) == sorted([M.SECTION_BLOCKS[b]] + [k for k, v in certs.items() if v == b]) for b, cns in shared.items()),
    "no block is shared outside the four ruled sections; each ruled block serves its degree and its listed certificates")
lead = {r["block"]: lines[int(r["text_file_line"])] for r in plos}
naming = [b for b, t in lead.items() if M.NAMES_DEGREE.search(t)]
check(all(len(by_block.get(b, [])) <= 1 for b in naming if b not in M.SECTION_BLOCKS)
      and receipt["rules"]["blocks_shared_by_inference"] == 0,
      "a block whose lead-in names a degree's major covers only that degree (%d such blocks outside the ruling)"
      % len([b for b in naming if b not in M.SECTION_BLOCKS]))
bad = [dict(r, action="section_level_add_outcomes_to_existing_record", control_number="14669", block="3")
       for r in plos if r["block"] == "3"]
orig = M._csv
M._csv = lambda name: (plos + bad) if name == "plo_rows.csv" else orig(name)
try:
    M.plan()
    stopped = False
except SystemExit:
    stopped = True
M._csv = orig
check(stopped, "a section-level row for a certificate or a section outside the ruling stops the build")

# The skips.
check("46515" not in rows and "46515" in M.SKIP_PROGRAMS and not any(r["control_number"] == "46515" for r in plos),
      "Modern Policing 46515 is skipped: no row loads it and the hand-over stages none")
local = [s for s in receipt["skipped"] if s["action"] == "block_no_active_coci_program"]
check(len(local) == 2 and all(not s["control_number"] for s in local) and sorted(s["block"] for s in local) == [27, 37],
      "the 2 local-only certificate blocks (27 and 37) are skipped, counted and named")
kept = sorted(s["control_number"] for s in receipt["skipped"] if s["action"].startswith("keep_"))
check(kept == ["30014", "30016", "36178", "40806"] and not (set(kept) & set(rows)),
      "the 4 programs that already hold their outcomes are left as they are")

# Outcomes-only files stay out of records/, so the college load never posts one as a requirements record. A record of one
# of these programs comes from a later read of its own page, which keeps the outcomes and the cohort key of this batch and
# names the outcomes-only file as what it replaced (kb/_program_records_read_again.py, S880).
import _program_records_read_again as RA  # noqa: E402
only = sorted(cn for cn, r in rows.items() if r["write"] == "insert")


def read_since(cn):
    """The program's record, where a later read filed one with courses, this batch's outcomes and its cohort key."""
    path, first = os.path.join(M.RECORDS, cn + ".json"), json.load(open(os.path.join(M.OUTCOMES_ONLY, cn + ".json"), encoding="utf-8"))
    if not os.path.isfile(path):
        return None
    rec = json.load(open(path, encoding="utf-8"))
    return rec if ((RA.replaced(M.SLUG, cn) or {}).get("path") == os.path.relpath(os.path.join(M.OUTCOMES_ONLY, cn + ".json"), M.ROOT)
                   and any(b["courses"] for b in rec["record"]["blocks"]) and rec["plo_handover"] == first["plo_handover"]
                   and rec["record"]["program"]["outcomes"] == first["record"]["program"]["outcomes"]) else None


since = {cn for cn in only if read_since(cn)}
check(len(only) == 6 and all(os.path.isfile(os.path.join(M.OUTCOMES_ONLY, cn + ".json"))
                             and (cn in since or not os.path.isfile(os.path.join(M.RECORDS, cn + ".json"))) for cn in only),
      "the 6 outcomes-only programs are filed under outcomes_only/; a record of one keeps its outcomes and its cohort key: %d of 6" % len(since))
import _program_requirements_college as C  # noqa: E402
load_rows, skipped = C.load_rows(M.COLLEGE)
by = {r["control_number"]: r for r in load_rows}
appended = sorted(cn for cn, r in rows.items() if r["write"] == "append")
check((set(only) & set(by)) == since and all(
    by[cn]["checks"].get("plo_handover") == {"batch": M.BATCH, "flag": M.FLAG, "confidence": rows[cn]["confidence"],
                                             "application": rows[cn]["application"]} for cn in appended),
    "the college load posts the cohort key (batch, flag, confidence, application) on the %d records, and of the "
    "outcomes-only programs those with a record of their own" % len(appended))
check(all(0 <= r["confidence"] <= 100 for r in rows.values()) and re.fullmatch(r"[a-z0-9_]+", M.FLAG) is not None,
      "a bare snake_case flag and a 0-100 confidence on every row")

# A later round added outcomes to three other Taft records, so the college no longer says how a pin of an older file or row
# takes a batch off: the block's own batch does.
import _program_requirements_hand_filed as H  # noqa: E402
filed = {cn: read(os.path.join(M.RECORDS, cn + ".json")) for cn in sorted(set(appended) | since)}
earlier = [(cn, was) for cn, rec in filed.items() for was in (H.before_outcomes(M.SLUG, rec), C.before_plo_handover(M.COLLEGE, by[cn]))]
check(all("plo_handover" not in was and "plo_handover" not in (was.get("checks") or {})
          and was["record"]["program"]["outcomes"] == rows[cn]["outcomes_before"] for cn, was in earlier),
      "an older pin sees the batch's %d files and rows as they stood before it" % len(filed))
others = [dict(rec, plo_handover={**rec["plo_handover"], "batch": "another_batch"}) for rec in filed.values()]
check(all(H.before_outcomes(M.SLUG, rec) is rec for rec in others), "a block of a batch no receipt names stays on its record")

# The write: add-only, guarded, all or nothing; the undo covers the whole batch.
sql = open(M.MIGRATION, encoding="utf-8").read()
code = "\n".join(l for l in sql.split("\n") if not l.startswith("--"))
check(sql.startswith("-- declared-rows: public.program_requirement_records %d\n" % len(rows)),
      "the migration declares its %d rows" % len(rows))
check("|| v.added" in code and "record = jsonb_set(r.record, '{program,outcomes}'" in code
      and code.count("= v.before") == 2 and "on conflict (college, control_number) do nothing" in code
      and not re.search(r"\bdelete\b|\btruncate\b|\bdrop\b", code, re.I),
      "the write appends to the row's own outcomes under the before-guard, inserts with ON CONFLICT DO NOTHING, "
      "and removes nothing")
check("::int::text::json" in code and "g.n = %d" % len(appended) in code,
      "the statement writes every row or raises")
check(all(("('%s', " % cn) in code for cn in rows), "every program of the batch is in the statement")
rb = open(M.ROLLBACK, encoding="utf-8").read()
check(all(("'%s'" % cn) in rb for cn in rows) and rb.count("checks->'plo_handover'->>'batch' = '%s'" % M.BATCH) >= 3
      and "t.record->'program'->'outcomes' = v.after" in rb and "checked is not true" in rb,
      "the rollback is one statement over the whole batch, by its cohort key, guarded on what the load left")
with open(os.path.join(ROOT, "kb", "migrations", ".apply"), encoding="utf-8") as fh:
    trig = fh.read()
if "s819_taft_plo_handover" in trig:
    check("file=%s\n" % os.path.relpath(M.MIGRATION, ROOT) in trig and "rollback" not in trig.split("\n")[0],
          "the trigger names the forward file")
check(receipt["live_select_result"] is None or isinstance(receipt["live_select_result"], dict),
      "the receipt carries the live SELECT and its result once a session has run it")

# The outcomes other colleges print and the records read again (S880) follow this load's rules; no workflow step names their tests, so a red one
# fails this file (tests/every_test_runs_test.py, "run by").
import subprocess  # noqa: E402
from concurrent.futures import ThreadPoolExecutor  # noqa: E402
CHILDREN = ("program_outcomes_add_test.py", "program_outcomes_partial_test.py", "elumen_guest_programs_test.py", "program_records_read_again_test.py",
             "program_records_wrong_page_test.py", "program_records_wrong_page_2_test.py", "citrus_records_s881_test.py")
# Each is its own program and reads only files, so they run side by side; what each printed stays together.
with ThreadPoolExecutor(max_workers=min(4, os.cpu_count() or 2)) as pool:
    ran = list(pool.map(lambda name: subprocess.run([sys.executable, os.path.join(ROOT, "tests", name)],
                                                    stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True), CHILDREN))
for name, r in zip(CHILDREN, ran):
    print(r.stdout, end="")
    check(r.returncode == 0, "tests/%s passes" % name)

print()
if FAILS:
    print("%d FAILED" % len(FAILS))
    sys.exit(1)
print("all passed")
