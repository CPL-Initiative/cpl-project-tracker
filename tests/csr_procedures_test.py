#!/usr/bin/env python3
"""The Common Subjects Reference's procedures store (kb/csr_procedures.json, S425).

Sam, 2026-10-19: "We should have a CSR dash card for each key step that needs monitoring and
stores the procedures needed by agents." Wave 2 PR 7 retired the Progress view into
#commons/lists/subjects; kb/_build_commons_status.py still reads the store's names for
the Commons row, so what has to stay true is the store and the words:

  - every carded procedure keeps a stable id, and confirmation still runs without a card;
  - each carries a name, a kind (routine, rule or check), on, a cadence, an owner, a rule in
    plain words, its steps, what it reads and its source (who, when, the words);
  - the words are plain: no glyph, no markdown, American spelling (the view shows them as text).

Run from the repo root: python3 tests/csr_procedures_test.py
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STORE = os.path.join(ROOT, "kb", "csr_procedures.json")
BUILDER = os.path.join(ROOT, "kb", "_build_commons_status.py")
GLYPH = re.compile("[←-⇿☀-➿⬀-⯿\U0001f300-\U0001faff]")
BRITISH = re.compile(r"\b(colour|behaviour|organisation|analyse|centre|cancelled|catalogue|whilst|amongst|licence|programme|grey)\b", re.I)

fails = []


def check(cond, msg):
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        fails.append(msg)


def plain(text, where):
    check(isinstance(text, str) and text.strip() != "", where + " is non-empty text")
    if isinstance(text, str):
        check(not GLYPH.search(text), where + " carries no glyph")
        check("**" not in text and not re.match(r"^\s*[-*]\s", text), where + " carries no markdown")
        check(not BRITISH.search(text), where + " is spelled the American way")


doc = json.load(open(STORE, encoding="utf-8"))
procs = doc.get("procedures")
check(isinstance(procs, list) and len(procs) >= 1, "the store holds a list of procedures")
check(isinstance(doc.get("_about"), str) and "docs/reference/lanes/" in doc["_about"], "the store names its lane file")

CARD_IDS = ["mq_list", "authority_tables", "authority_rule", "mid_subjects", "every_code_homed", "cross_listings", "checks"]
# A procedure marked "card": false runs on the back end with no card (S758: confirmation, its card retired by Sam's 11:59 AM PT call 3).
proc_ids = [p.get("id") for p in procs if p.get("card") is not False]
check([p.get("id") for p in procs if p.get("card") is False] == ["confirmation"], "only the confirmation procedure runs without a card")
check(sorted(proc_ids) == sorted(CARD_IDS), "one procedure per former Progress card, no more and no less: %r vs %r" % (sorted(proc_ids), sorted(CARD_IDS)))
check(len(set(proc_ids)) == len(proc_ids), "procedure ids are unique")
builder = open(BUILDER, encoding="utf-8").read()
check("kb/csr_procedures.json" in builder, "the Commons status builder still reads the procedures store")
check(not os.path.exists(os.path.join(ROOT, "canonical_subj4.js")), "the retired CSR module is gone")

for p in procs:
    w = "procedures[%s]" % p.get("id")
    plain(p.get("name"), w + ".name")
    check(p.get("kind") in ("routine", "rule", "check"), w + ".kind is routine, rule or check")
    check(isinstance(p.get("on"), bool), w + ".on is true or false")
    plain(p.get("cadence"), w + ".cadence")
    plain(p.get("owner"), w + ".owner")
    plain(p.get("status"), w + ".status")
    plain(p.get("rule"), w + ".rule")
    check(isinstance(p.get("steps"), list) and len(p["steps"]) >= 1, w + ".steps is a non-empty list")
    for i, s in enumerate(p.get("steps") or []):
        plain(s, w + ".steps[%d]" % i)
    check(isinstance(p.get("reads"), list) and len(p["reads"]) >= 1, w + ".reads names what it reads")
    for r in p.get("reads") or []:
        check(os.path.exists(os.path.join(ROOT, r)) or r.startswith("kb/csr_out/"), w + " reads an existing file: " + str(r))
    srcd = p.get("source") or {}
    check(isinstance(srcd, dict) and srcd.get("who") and srcd.get("date") and srcd.get("words"), w + ".source names who, when and the words")
    check(re.match(r"^\d{4}-\d{2}-\d{2}$", str(srcd.get("date") or "")) is not None, w + ".source.date is a date")

# The confirmation procedure went on with Sam's ruling (Open Asks Sheet 99 card 2, 2026-10-19): a
# write to a shared table, so the procedure's words name the cohort and the receipt.
conf = [p for p in procs if p.get("id") == "confirmation"]
check(bool(conf) and conf[0].get("on") is True, "the cohort confirm is on since Sam ruled it (Sheet 99 card 2)")
check(bool(conf) and "csr-confirm-authority@bot" in conf[0].get("rule", "") and "receipt" in conf[0].get("rule", ""),
      "the confirmation procedure names its cohort and its receipt")
# The daily scan is on: the step the daily workflow runs.
# The daily's build commands live in scripts/daily_build.sh, run by its one build step (S641): read in place.
wf = open(os.path.join(ROOT, ".github", "workflows", "daily-dashboard.yml"), encoding="utf-8").read().replace("run: bash scripts/daily_build.sh", "run: bash scripts/daily_build.sh\n" + open(os.path.join(ROOT, "scripts", "daily_build.sh"), encoding="utf-8").read())
check("python3 kb/_csr_trail.py --latest" in wf, "the daily workflow runs the scan with --latest")
check("git add kb/csr_out/latest.json" in wf, "the daily workflow commits kb/csr_out/latest.json")
check(wf.index("_csr_trail.py --latest") < wf.index("_build_commons_status.py"), "the scan runs before the Commons status build")

if fails:
    print("\n%d check(s) failed" % len(fails))
    sys.exit(1)
print("\nall checks passed")
