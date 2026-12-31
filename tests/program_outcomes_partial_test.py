#!/usr/bin/env python3
"""Program records that held some of the outcomes their college prints now hold them all (S881).

kb/_program_outcomes_add.py --partial completes a list from the program's own printed set, by the verdicts of
kb/program_outcomes_partial.json. What this keeps from happening: a set of another program or another award lands on a
record; a list that is whole is rewritten; an outcome a record held leaves without a word; a second run changes something;
an earlier round no longer finds the record as it left it; a page still says the list is cut off.

Run from the repo root: python3 tests/program_outcomes_partial_test.py   (tests/taft_plo_handover_s819_test.py runs it in CI)
The SQL and its rollback run on a real server in tests/program_outcomes_partial_sql_proof.py.
"""
import collections
import copy
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import _program_outcomes_add as A  # noqa: E402
import _program_outcomes_printed as P  # noqa: E402
import reader_notes as R  # noqa: E402
import supabase_migrate as SM  # noqa: E402

FAILS = []


def check(ok, name, more=""):
    print(("ok   " if ok else "FAIL ") + name + ("" if ok or not more else ": %s" % (more,)))
    if not ok:
        FAILS.append(name)


def on_disk(slug, cn):
    return A._json(os.path.join(A.COLLEGE_DIR, slug, "records", cn + ".json"))


def with_row(slug, cn, records=None, **edit):
    """The plan of one college with one row of the table edited (None takes a key off), and records of one's own."""
    pairs = copy.deepcopy(A.partial_pairs())
    row = {**pairs[slug][cn], **edit}
    pairs[slug] = {cn: {k: v for k, v in row.items() if v is not None}}
    real, recs = A.partial_pairs, A.partial_records
    A.partial_pairs = lambda: pairs
    if records:
        A.partial_records = lambda s: records(recs(s))
    try:
        return A.partial_plan(slug)
    except SystemExit as e:
        return str(e)
    finally:
        A.partial_pairs, A.partial_records = real, recs


PAIRS = A.partial_pairs()
WANT, RECEIPTS = A.partial_files()
ROWS = {(rc["_slug"], r["control_number"]): r for rc in [dict(rc, _slug=slug) for slug, rc in zip(PAIRS, RECEIPTS)] for r in rc["rows"]}
LISTS = {k: r for k, r in ROWS.items() if r["verdict"] != "keep"}
STAND = {(slug, s["control_number"]): s for slug, rc in zip(PAIRS, RECEIPTS) for s in rc["stands"]}
same = A.same_text

# ── every pair has a verdict, and a verdict that is not to complete has its reason ───────────────────────────────────
said = collections.Counter(r["verdict"] for v in PAIRS.values() for r in v.values())
check(sum(said.values()) == 112 and set(said) == {"complete", "split", "keep", "differs"} and
      set(LISTS) | set(STAND) == {(s, cn) for s, v in PAIRS.items() for cn in v} and not set(LISTS) & set(STAND),
      "each of the 112 pairs is completed, split, kept or told apart, and none is in two of them", dict(said))
check(all(r.get("why") for v in PAIRS.values() for r in v.values() if r["verdict"] in ("keep", "differs")) and
      all(s["why"] == PAIRS[slug][cn].get("why") for (slug, cn), s in STAND.items()), "a list that stands says why, in the table and in the receipt")

# ── a printed set of another award never lands on a record ───────────────────────────────────────────────────────────
for slug, cn, what in (("mt_san_jacinto", "41764", "a department's list"), ("ca_ada", "35986", "a department's list"),
                       ("reedley", "01757", "the page of the transfer degree")):
    got = with_row(slug, cn, verdict="complete", why=None)
    check(isinstance(got, str) and ("is not the program's own list" in got or cn == "01757" and "no printed set was found" in got), "%s %s: %s completes nothing, whatever the table says" % (slug, cn, what), got)
for slug, cn in (("antelope_valley", "41924"), ("antelope_valley", "20174"), ("antelope_valley", "41303"), ("contra_costa", "45537")):
    got = with_row(slug, cn, takes=None)
    check(isinstance(got, str) and "is named for another program" in got or cn == "20174" and isinstance(got, str),
          "%s %s: a view that holds a set named for another program completes nothing until the table says which are its own" % (slug, cn), got)
left_out = {k: [t for s in r["sets_left_out"] for t in s["outcomes"]] for k, r in ROWS.items() if r.get("sets_left_out")}
check({cn for _s, cn in left_out} == {"41924", "20174"} and all(
      not {same(t) for t in texts} & {same(a["text"]) for a in ROWS[k]["outcomes_after"]} for k, texts in left_out.items()) and
      sum(map(len, left_out.values())) >= 3 and all(s["why"] for k in left_out for s in ROWS[k]["sets_left_out"]),
      "what another certificate's set would have added is on no record, and the receipt names the set, its outcomes and why", left_out)
own = [k for k, r in LISTS.items() if r["rule"] not in A.COMPLETES]
check(not own and not any(rule.startswith("department") or "other_award" in rule for rule in A.COMPLETES),
      "every list written comes by a rule that names the program's own set", own)
childs = {same(t) for s in A.program_sets(A.view_by_number("antelope_valley_public_view")["43842"][0] if isinstance(
      A.view_by_number("antelope_valley_public_view")["43842"], list) else A.view_by_number("antelope_valley_public_view")["43842"])
          if s["name"] == "Child and Family Education Cert" for t in s["outcomes"]}
check(len(childs) == 4 and not childs & {same(t) for t in A.held(on_disk("antelope_valley", "43842"))} and
      childs <= {same(t) for t in A.held(on_disk("antelope_valley", "20198"))},
      "Skilled Parenting takes none of the four outcomes of Child and Family Education, which stand on that certificate's record")

# ── what a completed record holds, and that nothing else on it moved ─────────────────────────────────────────────────
wrong, unproven = [], []
for (slug, cn), r in LISTS.items():
    lines = next(x for f in [doc for doc in next(rc for s, rc in zip(PAIRS, RECEIPTS) if s == slug)["printed_sets"]]
                 for x in P.rows_of(A.printed(os.path.splitext(os.path.basename(f))[0])) if x["key"] == r["printed"])
    lines = A.view_row(lines)["lines"] if "sets" in lines and "lines" not in lines else lines["lines"]
    unproven += [(cn, a["seq"]) for a in r["outcomes_after"] if A.proof(a["text"], lines) != a["lines"] or not a["lines"]]
    if r.get("record_file", "") is None:
        continue
    rec = on_disk(slug, cn)
    was = A.before_partial(rec)
    if A.held(rec) != [a["text"] for a in r["outcomes_after"]] or A.held(was) != r["outcomes_before"] or "plo_handover" in was or {
            **rec, "plo_handover": None, "record": {**rec["record"], "program": {**rec["record"]["program"], "outcomes": None}}} != {
            **was, "plo_handover": None, "record": {**was["record"], "program": {**was["record"]["program"], "outcomes": None}}}:
        wrong.append(cn)
check(not unproven, "every outcome of a completed list stands on the printed lines its receipt names", unproven[:5])
check(not wrong and len(LISTS) == 103, "a completed record holds the printed set in its order, and no field but its outcomes and its cohort block moved", wrong[:5])
check(all(len(r["outcomes_after"]) >= 2 and {same(a["text"]) for a in r["outcomes_after"]} - {same(t) for t in r["outcomes_before"]} for r in LISTS.values()),
      "every list written brings an outcome its record did not hold")
check(all(r["flag"] and re.fullmatch(r"[a-z0-9_]+", r["flag"]) and 0 < r["confidence"] <= 100 and (r["confidence"] >= 80 or r["why"]) for r in ROWS.values()) and
      {r["confidence"] for r in LISTS.values()} == {75, 85, 90, 95}, "every row carries its flag and its confidence, and one under 80 says why")

# ── a list that is whole is left alone ───────────────────────────────────────────────────────────────────────────────
def whole(recs, cn="02139"):
    recs[cn]["record"]["program"]["outcomes"] = [a["text"] for a in ROWS["antelope_valley", cn]["outcomes_after"]]
    return recs


got = with_row("antelope_valley", "02139", records=whole)
check(not isinstance(got, str) and got[0] == [] and [s["why"] for s in got[1]] == [A.WHOLE], "a record that already holds every printed outcome is not written, and the receipt says so", got)
got = with_row("antelope_valley", "02139", records=lambda recs: {**whole(recs), **(recs["02139"]["record"]["program"]["outcomes"].append("Weld a joint.") or {})})
check(not isinstance(got, str) and got[0] == [], "nor is one that holds them all and one more of its own", got)
kept = [(slug, cn) for slug, cn in STAND if (slug, cn) != ("glendale_community", "19546") and (slug, cn) != ("glendale_community", "21302")]
check(len(kept) == 7 and all("plo_handover" not in on_disk(*k) and len(A.held(on_disk(*k))) == STAND[k]["holds"] and k not in ROWS for k in kept),
      "the seven lists that stand are as they were: no block, no row in the statement")

# ── one entry comes apart only word for word ─────────────────────────────────────────────────────────────────────────
near = {cn: with_row("glendale_community", cn, verdict="split", flag=None) for cn in ("19546", "21302")}
check(all(isinstance(g, str) and "word for word" in g for g in near.values()), "a near match does not come apart, whatever the table says", near)
check(all(ROWS["glendale_community", cn]["outcomes_after"] == ROWS["glendale_community", cn]["outcomes_before"] and
          ROWS["glendale_community", cn]["flag"] == "outcomes_in_one_entry" for cn in near), "the two near matches keep their list and carry a flag")
check(A.runs_together("read a plan; and weld a joint", ["Weld a joint.", "Read a plan."]) == [1, 2] and
      A.runs_together("read a plan; and always weld a joint", ["Weld a joint.", "Read a plan."]) == [] and A.runs_together("read a plan", ["Read a plan."]) == [],
      "an entry holds outcomes run together only when nothing but the word and is left over")
apart = [r for r in LISTS.values() if r["verdict"] == "split"]
check(len(apart) == 15 and all(not r["not_printed"] and all(h["is"] in ("same", "run_together") for h in r["held"]) for r in apart),
      "the 15 entries that came apart lost no word")

# ── every outcome a record held is accounted for ─────────────────────────────────────────────────────────────────────
lost = []
for k, r in LISTS.items():
    now = " | ".join(same(a["text"]) for a in r["outcomes_after"])
    gone = [t for t in r["outcomes_before"] if same(t) not in now and not A.runs_together(t, [a["text"] for a in r["outcomes_after"]])]
    if [h["text"] for h in r["held"]] != r["outcomes_before"] or r["not_printed"] != gone:
        lost.append((k, len(gone), len(r["not_printed"])))
check(not lost and sum(len(r["not_printed"]) for r in LISTS.values()) == sum(rc["counts"]["held_and_not_printed"] for rc in RECEIPTS) > 0,
      "an outcome a record held and the printed set lacks is named in the receipt with its text", lost[:4])
check(A.beside_printed(["Weld a joint.", "of plans", "Read a se", "Paint."], ["Read a set of plans.", "Weld a joint."]) == [
      {"text": "Weld a joint.", "is": "same", "printed": [2]}, {"text": "of plans", "is": "part_of", "printed": [1]},
      {"text": "Read a se", "is": "part_of", "printed": [1]}, {"text": "Paint.", "is": "not_printed"}],
      "the same outcome, a part of one and one that is not printed are told apart")

# ── a second run changes nothing, and an earlier round still finds what it left ──────────────────────────────────────
stale = [os.path.relpath(f, ROOT) for f, text in WANT.items() if not os.path.isfile(f) or open(f, encoding="utf-8").read() != text]
check(not stale and len(WANT) == 100 + 9 + 2, "built again over the completed records, every file comes out the same", stale[:4])
rec = on_disk("glendale_community", "02599")
seen = A.records("glendale_community")["02599"]
check(len(A.held(rec)) == 8 and len(A.held(seen)) == 6 and "plo_handover" not in seen and A.before_round("glendale_community", rec) == A.before_partial(rec),
      "an earlier round, and a test that pins it, see the list the record held before")
row = {"control_number": "02599", "checks": {"plo_handover": A.checks_block(rec["plo_handover"]), "bar": 1}, "record": rec["record"]}
back = A.before_round("glendale_community", row)
check(len(A.held(back)) == 6 and back["checks"] == {"bar": 1} and len(A.held(row)) == 8, "so does a row as the college load posts it")
edited = copy.deepcopy(rec)
edited["record"]["program"]["outcomes"][0] = "Changed since."
check(A.before_round("glendale_community", edited) == edited, "a record changed since comes back whole, so the pin fails on it")

# ── the statement ────────────────────────────────────────────────────────────────────────────────────────────────────
sql, back_sql = WANT[A.partial_paths()["migration"]], WANT[A.partial_paths()["rollback"]]
check(sql.startswith("-- declared-rows: public.program_requirement_records 105\n") and back_sql.startswith("-- declared-rows: public.program_requirement_records 105\n")
      and not SM.transaction_control(sql) and not SM.transaction_control(back_sql), "the statement and its rollback declare their 105 rows and open no transaction of their own")
check(sql.count("= v.before and r.checks->'plo_handover' is null") == 2, "the statement writes only while every row holds the list that was read")

# ── the page ─────────────────────────────────────────────────────────────────────────────────────────────────────────
cut = re.compile(r"outcomes?\b[^.;]*\b(?:cut off|truncated|incomplete)|further outcomes|only (?:the )?(?:\w+ )?(?:complete )?outcomes? .*recorded", re.I)
shown, was_shown, lacks = [], 0, []
for (slug, cn), r in LISTS.items():
    if r.get("record_file", "") is None:
        continue
    rec = on_disk(slug, cn)
    answered, notes = rec["plo_handover"].get("notes_answered") or {}, rec["record"].get("notes") or []
    clauses = {c for n in notes for c in R._CLAUSE.split(n.strip())}
    lacks += [(cn, c[:60]) for c in answered if c not in clauses]
    was_shown += any(cut.search(R.beside_outcomes(n)) for n in notes)
    shown += [(cn, n[:80]) for n in notes if cut.search(R.beside_outcomes(n, answered))]
check(not shown and was_shown > 60 and not lacks, "no completed record's page says its list is cut off, as %d would have" % was_shown, shown[:3] or lacks[:3])
check(R.beside_outcomes("The list is cut off; it was not recorded. The text prints 18 units.", {"The list is cut off;": "", "it was not recorded.": ""}) == "The text prints 18 units."
      and R.beside_outcomes("A. B.", {"A.": "C."}) == "C. B." and R.beside_outcomes("The list is cut off.") == "The list is cut off.",
      "a clause the list answers leaves the note, or leaves its other half, and every other clause stays")

if FAILS:
    print("%d FAILED" % len(FAILS))
    sys.exit(1)
print("all passed")
