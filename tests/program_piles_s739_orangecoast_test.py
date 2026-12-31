#!/usr/bin/env python3
"""S739, lane 2's cheap piles at Orange Coast: the 17 records s721b held, four collected with named gaps (kb/_program_piles_s739_orangecoast.py).

WHY. Sam's ruling of 2026-11-17 (sam-collect-with-gaps-2026-11-17) and his routine prompt of 2026-11-25: a record held
for a gap is collected with its gap named and a lower score, never held, unless the record is not the program's own.
The shared checks are tests/program_piles_s739_common.py's. Pinned here:

  * the 17 keys are s721b's holds; s739j applied 4 (no new kind) and 41373 was rolled back after it, so 3
    collected and 14 held; 08626 is no key (it passes as filed);
  * the live runs: 32737 and 36732 are on run 39726645292 through reread 44909976872's kept keys (S731's rule: no
    other receipt posts them); 32790 is on no proved run and holds;
  * 32737's substitution list prints no figure, and without it today's scorer passes the record; 36732's Related
    Fields list prints no figure, and its note names the figures that do not match;
  * 43362 and 41373: each note quotes both figures, and each heading goes beyond its page-mate's title, so the mate
    does not own it;
  * 41373's rollback slice (kb/migrations/2026-11-26_s739j_41373_rollback.sql and its md5 pre-read): its 29 sits inside
    the printed 28-29, so the gap goes back; the slice's values line is s739j's rollback row for 41373 byte for byte,
    it names no other row, restores the before-checks only where the row holds the after-image, and expects 1.

Run from repo root: python3 tests/program_piles_s739_orangecoast_test.py
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import program_piles_s739_common as T  # noqa: E402
import _program_piles_s739 as B  # noqa: E402
import _program_piles_s739_orangecoast as M  # noqa: E402

W = M.W
NG = B.NG
ROWS = {"32737": "lists_not_closed", "36732": "lists_not_closed", "43362": "noted_figures_differ"}
# s739j applied 41373 too, and its rollback slice takes it back (below): a hold now, its record at its before-image.
ROLLED_BACK = {"41373": "noted_figures_differ"}
TAB = ["Requirements tab is not in the text", "a reread"]
HELD = {"03954": TAB, "08664": TAB, "31217": TAB, "03993": ["no kind", "a reread"],
        "08628": ["not collectable"], "19473": ["not collectable"], "19474": ["not collectable"],
        "43100": ["not collectable"], "08663": ["not the program's own", "43362"],
        "32790": ["44747523200", "no committed receipt posts"], "08670": ["60-63.5", "a scorer reading"],
        "36032": ["a scorer reading"], "42331": ["9.5-16", "a scorer reading"],
        "41373": ["inside its printed range (29-29 in 28-29)", "a units within-range kind"]}
SCORES = {"lists_not_closed": 30, "noted_figures_differ": 40}
OWN = {"43362": "own_heading", "41373": "own_heading"}

# S740's s740b files 41373 under the units within-range kind, the kind its hold waited for: either state holds here.
REFILED = {"41373": "units_within_printed_range"}
# The refiled state is exact (S740's second reader): only as the one row s740b's own receipt names.
_S740B = os.path.join(B.NG.RECEIPTS, "program_requirement_records_piles_s740_orange_coast_2026-11-26_s740b.json")
S740B = {}
if os.path.isfile(_S740B):
    with open(_S740B, encoding="utf-8") as fh:
        S740B = {r["control_number"]: r["moves_to"] for r in json.load(fh)["records"]}
# S748's paid read (run 46122364368, reread 46125067463) filed 08663 from its own page, the Food and Beverage
# Management certificate's, under its own heading. 43362 is then the one record read from the Advanced certificate's
# page: the guard asks nothing of it today, one boundary reading (its own heading not shown) no longer applies, and
# the receipt keeps the form s739j applied it under (own_heading). The form is American River's (S741, 39341).
READ_08663 = "46122364368"
MOVED = str(W.load("08663").get("extracted_run")) == READ_08663
OWN_NOW = {k: v for k, v in OWN.items() if not (MOVED and k == "43362")}
t = T.run(W, rows=ROWS, held=HELD, scores=SCORES, day="2026-11-26", boundaries=13 if MOVED else 14, own=OWN_NOW,
          receipt_own=OWN, rolled_back=ROLLED_BACK, refiled=REFILED)
check = t.check

check("08626" not in W.keys and B.S.passes_live(W.load("08626")["score"]) and "wrong page" in M.NOTE_08626,
      "08626 passes as filed and is no key")

# The live runs.
posted = W.prior.posted_runs(skip=(W.tag,))
with open(os.path.join(NG.RECEIPTS, "program_requirement_records_college_reread_orange_coast_44909976872.json"),
          encoding="utf-8") as fh:
    reread = json.load(fh)
for cn in ("32737", "36732"):
    check(cn in [str(k) for k in reread["kept_keys"]] and posted.get(cn) == [(reread["at"], "39726645292")]
          and str(W.load(cn)["extracted_run"]) == "39726645292",
          "%s is on run 39726645292 through the reread's kept keys alone" % cn)
# s741f files 32790 since, its run proved by the conductor's live read (kb/_program_piles_s741_orangecoast2.py): the
# receipts as they stood before that plan post no run for it.
check(not W.prior.posted_runs(skip=(W.tag, "s741f")).get("32790")
      and not W.on_live_run(W.load("32790"), skip=(W.tag, "s741f")),
      "32790 is on no proved live run by the receipts before s741f")
# s741b passes 08628, 19473 and 19474 by a rename (the page's ARCH/CNST A196 and A197 are the state's CNST A196 and
# A197; kb/_program_piles_s741_orangecoast.py), so each is not collectable as s739j read it, or carries that rename.


def _cross_listed(cn):
    return {x.get("printed") for x in W.load(cn)["score"].get("course_renumbers") or []} \
        == {"ARCH/CNST A196", "ARCH/CNST A197"}


# S748's plan s748c rescores 43100's coverage on the capture's finding that its page does not print PSYC A160
# (state_course_not_on_page, tests/program_piles_s748c_test.py): not collectable as s739j read it, or carrying that
# rescore with the scorer's own coverage beside it.
_cov = W.load("43100")["score"]["coverage"]
check((not NG.collectable(W.load("43100")["score"])
       or (_cov.get("as_scored") == {"pass": False, "unexplained": _cov.get("not_on_page")} and _cov.get("rescored")))
      and all(not NG.collectable(W.load(cn)["score"]) or _cross_listed(cn) for cn in ("08628", "19473", "19474")),
      "the four coverage holds are not collectable, or pass since by s741b's rename of the two cross-listed codes or "
      "by s748c's rescore of 43100")

f = W.load("32737")
check(f["score"]["arithmetic"]["status"] == "incomplete" and B.closes(f, B.apply_ops(f, [("drop", M._SUBSTITUTION)])),
      "32737: incomplete as filed, and the printed 23-25 without its substitution list")
f = W.load("36732")
check(B.shape_open(f, {"open": "Related Fields"}) and "12 core + 3-7 does not match 18-19" in f["score"]["gaps"][0]["words"],
      "36732: Related Fields prints no figure, and the gap files the note on the figures too")
for cn, mate in (("43362", "08663"), ("41373", "32086")):
    f = W.load(cn)
    g = W.load(mate)
    if (cn, mate) == ("43362", "08663") and MOVED:
        # 08663 since S748's paid read: on its own page under its own heading, so 43362's page has no mate.
        check(B.shape_note_quotes(f, M.REVIEWED[cn]) and W.shared_with(cn) == [] and W.shared_with(mate) == [],
              "43362: its note quotes both figures, and its page is its own since S748's read moved 08663")
        check(g["record"]["program"]["section_heading"] == "Food and Beverage Management, Certificate of Achievement"
              and f["record"]["program"]["section_heading"] == "Food and Beverage Management, Advanced, Certificate of Achievement"
              and g["source_url"] != f["source_url"]
              and W.own(g, {"gap": "noted_figures_differ"}) == "its page is its own",
              "08663 carries its own heading on its own page since S748's paid read (run %s)" % READ_08663)
        continue
    check(B.shape_note_quotes(f, M.REVIEWED.get(cn) or M.ROLLED_BACK[cn]) and W.shared_with(cn) == [mate],
          "%s: its note quotes both figures" % cn)
    if (g.get("hand_filed") or {}).get("batch") == "reread_20261231_namesake":
        # S881: the catalog prints Business Administration 2.0, 41373, alone, so the older degree holds no page of it now.
        check(mate == "32086" and g["record"]["blocks"] == [] and not g["record"]["program"]["section_heading"],
              "%s let go of %s's page: its record holds no heading and no course" % (mate, cn))
        continue
    check(g["record"]["program"]["section_heading"] == f["record"]["program"]["section_heading"]
          and W.own(g, {"gap": "noted_figures_differ", "own_heading": g["record"]["program"]["section_heading"]}) is None,
          "%s carries %s's heading and does not own it" % (mate, cn))

# 41373's rollback slice (S739's reader: its 29 sits inside the printed 28-29, so the gap s739j applied goes back).
row = M.rollback_41373_row()
a = row["before_image"], row["after_image"]
f = W.load("41373")
check(row["moves_to"] == "noted_figures_differ" and f["score"]["arithmetic"]["computed"] == [29.0, 29.0]
      and f["score"]["arithmetic"]["stated"] == [28.0, 29.0] and "inside its printed range (29-29 in 28-29)" in M.NOTE_41373
      and "d-lists-gap-holds-range-sums-s703" in M.NOTE_41373 and "units within-range kind" in M.NOTE_41373,
      "41373: its 29 sits inside the printed 28-29, and its note holds it for the within-range kind")
try:
    files = M.rollback_41373_files()
except SystemExit:
    # CI has no local Postgres to hash the image: the md5 pre-read's query body is read from the committed file, and
    # the checks below still hold its 41373 line to s739j's own hashes.
    with open(os.path.join(B.ROOT, M.ROLLBACK_41373["preread_md5"]), encoding="utf-8") as fh:
        _disk = fh.read()
    B.md5_pre_read = lambda rows: _disk[_disk.index("with v("):].rstrip("\n")
    files = M.rollback_41373_files()
for rel, text in files.items():
    with open(os.path.join(B.ROOT, rel), encoding="utf-8") as fh:
        check(fh.read() == text, "%s is the module's own text" % rel)
sql = files[M.ROLLBACK_41373["sql"]]
with open(os.path.join(B.ROOT, "kb", "migrations", "2026-11-26_s739j_prreq_piles_rollback.sql"), encoding="utf-8") as fh:
    whole = fh.read()
line = NG._values([row])
check(line in whole and line in sql and sql.count("'Orange Coast College'") == 1,
      "the slice's one values line is s739j's rollback row for 41373, byte for byte")
check("41373" not in M.REVIEWED and set(M.ROLLED_BACK) == {"41373"} and W.hand["41373"] == M.NOTE_41373
      and ([g.get("gap") for g in f["score"].get("gaps") or []] == []
           or ([g.get("gap") for g in f["score"].get("gaps") or []] == [REFILED["41373"]] and S740B == REFILED)),
      "41373 is no entry of the plan, holds, and its committed record carries no gap of this plan's (none, or the "
      "units within-range kind S740's s740b files)")
check(not any("'%s'" % cn in sql for cn in ROWS) and "e(expect) as (values (1))" in sql
      and "set checks = v.before_checks" in sql and "r.checks = v.after_checks" in sql
      and "r.extracted_run = v.extracted_run" in sql and "r.checked is not true" in sql
      and "s739j 41373 rollback guard" in sql,
      "the slice names 41373 alone, restores the before-checks only where the row holds the after-image, and aborts "
      "unless it matches exactly 1 row")
tail = lambda q: q[q.index("c as (select"):].replace("(values (4))", "(values (1))").replace("s739j piles rollback", "s739j 41373 rollback")  # noqa: E731
check(tail(whole) == tail(sql), "past its values, the slice is s739j's rollback with its expect at 1 and its own name")
md5 = files[M.ROLLBACK_41373["preread_md5"]]
with open(os.path.join(B.ROOT, "kb", "migrations", "2026-11-26_s739j_prreq_piles_preread_md5.sql"), encoding="utf-8") as fh:
    md5_whole = [ln for ln in fh.read().splitlines() if "'41373'" in ln]
mine = [ln for ln in md5.splitlines() if "'41373'" in ln]
check(len(md5_whole) == 1 == len(mine) and mine[0].rstrip("),") == md5_whole[0].rstrip("),")
      and mine[0].count("'") == 10
      and md5.count("'Orange Coast College'") == 1 and "'already_after'" in md5 and "already_after 1" in md5
      and "update " not in md5.lower().replace("-- ", ""),
      "the md5 pre-read names 41373 alone with s739j's own three hashes, expects the after-image, and writes nothing")

sys.exit(t.done())
