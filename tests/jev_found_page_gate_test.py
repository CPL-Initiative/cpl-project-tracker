#!/usr/bin/env python3
"""The found-page gate (`--ref fpg`, S752), guarded at its failure modes.

Sam, 2026-11-28: a "same page / same program?" gate for the page finder's wrongs; a Jev
oracle-error verdict counts as confirmed (r-jev-oracle-verdict-counts-confirmed-sam-2026-11-28).
An oracle error is: the found page is the program's own, and the oracle page is not.

These are the ways the gate would fail while looking like it worked:

  * BOTH PAGES OWN READ AS AN ORACLE ERROR. Two addresses or two versions of one page
    give two YES answers; the wrong must stay against the college.
  * A VERDICT BELOW THE BAR CONFIRMED. Only p >= 0.85 on the found page and p <= 0.15 on
    the oracle page confirms.
  * THE NEGATIVE LOOK DROPPED. Without the oracle page's own call, a YES on the found page
    alone would confirm. The sitting must spend two calls per row, one per page.
  * A LOOK TOLD WHICH PAGE IT HOLDS. The state never names the role.
  * A WRITE-BACK THAT TOUCHES ANOTHER ROW.

Pure stdlib, no network: Jev is replaced by a recorder.
Run: python3 tests/jev_found_page_gate_test.py
"""
import copy
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))

import _jev_adjudicate as J  # noqa: E402
import _found_gate_evidence as E  # noqa: E402

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


def page(url, h1, text="Program requirements COMSC 165 COMSC 260"):
    return {"url": url, "h1": h1, "title": h1, "text": text, "codes_printed": ["COMSC165"]}


def row(cn="12908", college="Diablo Valley College"):
    return {"college": college, "control_number": cn, "title": "Computer Science", "award": "A.S. Degree",
            "listed": ["COMSC165", "COMSC260"],
            "found": page("https://x.example/program,a-s-in-computer-science", "A.S. in Computer Science"),
            "oracle": page("https://x.example/program,a-s-in-computer-science-for-transfer",
                           "A.S. in Computer Science for Transfer")}


def recorder(by_url):
    """A Jev stand-in: answers by page address, and records every state it is shown."""
    seen = []

    def look(ev, pg, key):
        seen.append(J.fpg_state(ev, pg))
        return by_url.get(pg["url"])
    return look, seen


F = row()["found"]["url"]
O = row()["oracle"]["url"]

# ── 1. the verdict: found own and oracle not ─────────────────────────────────
look, seen = recorder({F: 0.96, O: 0.04})
out = J.fpg_run([row()], key=None, look=look)
check("found own, oracle not, both at the bar: an oracle error",
      out[0]["verdict"] == "oracle_error", repr(out))
check("⭐ the sitting spends two looks per row, one per page (the negative restatement)",
      len(seen) == 2 and {s["page_address"] for s in seen} == {F, O},
      f"{len(seen)} look(s): drop the oracle page's call and a found-page YES confirms alone")

# ── 2. both pages own is not an oracle error ─────────────────────────────────
look, _ = recorder({F: 0.97, O: 0.95})
out = J.fpg_run([row()], key=None, look=look)
check("⭐ both pages the program's own is NOT an oracle error",
      out[0]["verdict"] == "both_own" and J.fpg_verdict(0.99, 0.99) != "oracle_error", repr(out))

# ── 3. below the bar does not confirm ────────────────────────────────────────
check("⭐ a found page below the bar does not confirm",
      J.fpg_verdict(0.84, 0.01) != "oracle_error", J.fpg_verdict(0.84, 0.01))
check("⭐ an oracle page above 0.15 does not confirm",
      J.fpg_verdict(0.99, 0.16) != "oracle_error", J.fpg_verdict(0.99, 0.16))
check("the bar is the routine's own 0.85, and fpg carries no calibrated gate",
      J.FPG_CONFIRM == 0.85 and J.gate_for("fpg") is None, repr(J.GATES))
check("a missing look is unscored, never an oracle error",
      J.fpg_verdict(0.99, None) == "unscored" and J.fpg_verdict(None, 0.01) == "unscored")
check("the finder on another program's page reads wrong_stands",
      J.fpg_verdict(0.05, 0.97) == "wrong_stands")

# ── 4. neither look is told its role ─────────────────────────────────────────
look, seen = recorder({F: 0.96, O: 0.04})
J.fpg_run([row()], key=None, look=look)
blob = json.dumps(seen).lower()
check("⭐ no look is told which page it holds",
      all(w not in blob for w in ("oracle", "found page", "filed record", "the finder", "lookup")),
      "a state naming the role hands Jev the conclusion")
check("the state carries the program's title, award and listed codes",
      seen[0]["program_title"] == "Computer Science" and seen[0]["program_award"] == "A.S. Degree"
      and "COMSC165" in seen[0]["listed_courses"] and seen[0]["listed_courses_printed"] == "1 of 2")

# ── 5. an unread page spends no call ─────────────────────────────────────────
bare = row()
bare["found"]["text"] = ""
look, seen = recorder({F: 0.96, O: 0.04})
out = J.fpg_run([bare], key=None, look=look)
check("a page with no text spends no call and keeps its verdict",
      out[0]["verdict"] == "not_loaded" and not seen, repr(out))
skipped = dict(row(), skip="the capture does not count this program wrong today")
out = J.fpg_run([skipped], key=None, look=recorder({})[0])
check("a row the capture no longer counts wrong is not sat", out[0]["verdict"] == "not_sat")

# ── 6. the write-back changes only an oracle-error row ───────────────────────
with open(J.FPG_VERDICTS, encoding="utf-8") as fh:
    committed = json.load(fh)
with tempfile.TemporaryDirectory() as tmp:
    path = os.path.join(tmp, "v.json")
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(committed, fh)
    sitting = [
        {"college": "Diablo Valley College", "control_number": "12908", "verdict": "oracle_error",
         "p_found_own": 0.96, "p_oracle_own": 0.04, "gate": 0.85},
        {"college": "Gavilan College", "control_number": "21292", "verdict": "both_own",
         "p_found_own": 0.97, "p_oracle_own": 0.95, "gate": 0.85},
        {"college": "Allan Hancock College", "control_number": "05853", "verdict": "curator",
         "p_found_own": 0.70, "p_oracle_own": 0.04, "gate": 0.85},
        # a row not judged an oracle error is never flipped by a stray oracle_error result
        {"college": "Lemoore College", "control_number": "43533", "verdict": "oracle_error",
         "p_found_own": 0.99, "p_oracle_own": 0.01, "gate": 0.85},
    ]
    got = J.fpg_merge(sitting, path, run_id="1", now="2026-11-28T00:00:00Z")
    with open(path, encoding="utf-8") as fh:
        after = json.load(fh)
    by = {r["control_number"]: r for r in after["verdicts"]}
    before = {r["control_number"]: r for r in committed["verdicts"]}
    check("⭐ an oracle-error verdict above the bar is written confirmed, by jev, with the ruling",
          got == ["12908"] and by["12908"]["confidence"] == "confirmed" and by["12908"]["by"] == "jev"
          and by["12908"]["jev"]["ruling"] == J.FPG_RULING, repr(got))
    check("⭐ every other row is left exactly as it was",
          all(by[cn] == before[cn] for cn in before if cn != "12908"),
          [cn for cn in before if cn != "12908" and by[cn] != before[cn]])
    check("the tally follows the rows",
          after["tally"]["oracle_error_confirmed"] == committed["tally"]["oracle_error_confirmed"] + 1
          and after["tally"]["oracle_error_probable"] == committed["tally"]["oracle_error_probable"] - 1)
    import _program_requirements_college as C
    keep = C.NCL_ORACLE_VERDICTS
    try:
        C.NCL_ORACLE_VERDICTS = path
        check("⭐ the page-finder gate reads the confirmation",
              "12908" in C.ncl_confirmed_oracle_errors("Diablo Valley College")
              and "21292" not in C.ncl_confirmed_oracle_errors("Gavilan College"))
    finally:
        C.NCL_ORACLE_VERDICTS = keep

# ── 7. selection and the capture's answer ────────────────────────────────────
sel = J.fpg_select(committed["verdicts"])
check("`probable` selects the five probable oracle errors",
      sorted(r["control_number"] for r in sel) == sorted(["12908", "21292", "05853", "06396", "44639"]),
      [r["control_number"] for r in sel])
check("a confirmed row is never sat again",
      not J.fpg_select(committed["verdicts"], "05745"))
cap = {"catalog_lookup": {"found_read": {"raw_wrongs": [
    {"control_number": "12908", "found": F, "read_from": O}], "wrongs": []}}}
check("the evidence reads the capture's raw wrong (a confirmed one drops from `wrongs`)",
      E.wrong_for(cap, "12908") == {"found": F, "read_from": O} and E.wrong_for(cap, "99999") is None)


def refused(f):
    try:
        f()
    except SystemExit:
        return True
    return False


saved = os.environ.pop("GITHUB_ACTIONS", None)
try:
    check("the runner-only map edit is refused off a runner", refused(lambda: E.ask(sel)),
          "the committed found-pages map is Sam's; a sitting asks only in the runner's copy")
finally:
    if saved is not None:
        os.environ["GITHUB_ACTIONS"] = saved

failed = 0
for name, ok, why in results:
    if not ok:
        failed += 1
    print(("ok   " if ok else "FAIL ") + name + ("" if ok or not why else f"\n       {why}"))
print(f"\n{len(results) - failed}/{len(results)} checks passed")
sys.exit(1 if failed else 0)
