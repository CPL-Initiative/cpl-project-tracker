#!/usr/bin/env python3
"""No hard gates, guarded (S753; COBIx's procedure note relayed by Sam, 2026-11-29, after the exact-title check came
in as a gate and 31 pile tests broke quietly on a new field).

Sam's ruling of 2026-11-28 3:17 PM (r-no-hard-gates-confidence-bars-sam-2026-11-28): no hard gate keeps data out of
collection; every check is a 0-100 bar and a flag. The short list of what may still keep a record out is
HARD_RULES in kb/_program_confidence_bar.py. This test fails when:
  1. refusal() gives a reason that does not name a hard rule;
  2. the college load (load_rows) skips a record for a reason LOAD_SKIPS does not map to a hard rule;
  3. collection or harvest code tests "places none of the list" to drop a record without going through refusal();
  4. the load writes a check field that is neither pinned by the receipts nor stated as pending
     (tests/_receipt_fields.py): the fix is to regenerate the receipts with it, or state it there.
A new check comes in as a flag. A new hard rule means changing HARD_RULES, which is Sam's ruling to change.
Run from repo root: python3 tests/no_hard_gates_guard_test.py
"""
import ast
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
sys.path.insert(0, os.path.join(ROOT, "tests"))
os.chdir(ROOT)
import _program_confidence_bar as B  # noqa: E402
import _receipt_fields as RF  # noqa: E402

checks, failures = [0], []


def check(ok, what):
    checks[0] += 1
    print(("ok   " if ok else "FAIL ") + what)
    if not ok:
        failures.append(what)


# 1. refusal() names a hard rule
PN = {"record": {"blocks": []}, "score": {"coverage": {"pass": True, "placed": 0, "listed": 6}}}
SRC = {"method": "sitemap_page", "control_number": "A", "title": "Alpha",
       "source": {"url": "https://c.edu/a", "label": {"award": 1, "title": 1.0}}}
HOLD = B.url_holders([SRC, {"method": "sitemap_page", "control_number": "B", "title": "Beta",
                            "source": {"url": "https://c.edu/a"}}])
reasons = [B.refusal({"error": "timeout"}), B.refusal({"record": {}}), B.refusal(PN, SRC, HOLD)]
check(all(r and r.split(":", 1)[0] in B.HARD_RULES for r in reasons),
      "every refusal names a hard rule: %r" % reasons)
try:
    B.hard("exact_title", "x")
    raised = False
except ValueError:
    raised = True
check(raised, "a refusal outside HARD_RULES is a programming error, never a new rule")
check(B.refusal(PN, dict(SRC, source={"url": "https://c.edu/z", "label": {"award": 0, "title": 0.5}})) is None,
      "a label or heading that misses the title is a bar and a flag, never a refusal")
# A page several programs share: a record under its own program's heading is that program's (MiraCosta 15183, 22006; S880)
CERT = "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units"


def shared(heading, courses=("X 1",)):
    return B.refusal(dict(PN, title="Alpha", award=CERT, record={"program": {"section_heading": heading}, "blocks": [
        {"courses": [{"code": c} for c in courses]}]}), SRC, HOLD)


check(shared("Alpha") is None and shared("Alpha - Certificate of Achievement") is None,
      "a record whose own heading is the program's title is not held to a page it shares")
check(shared("Certificate of Achievement Alpha") is None, "an award printed ahead of the title leaves the title whole")
check(all("held_by_other_program" in (shared(*a) or "") for a in (
          ("Beta",), ("Alpha Beta",), ("Certificate of Achievement Beta",), (None,), ("Alpha", ()))),
      "another title, no heading, or a record with no course stays held")

# 2. every skip in the college load maps to a hard rule
src = open("kb/_program_requirements_college.py", encoding="utf-8").read()
tree = ast.parse(src)
load = next(n for n in ast.walk(tree) if isinstance(n, ast.FunctionDef) and n.name == "load_rows")
whys = []
for node in ast.walk(load):
    if isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id == "why" for t in node.targets):
        v = node.value
        lit = v.left if isinstance(v, ast.BinOp) else v
        if isinstance(lit, ast.Constant) and isinstance(lit.value, str):
            whys.append(lit.value)
unmapped = [w for w in whys if not any(w.startswith(p) for p in B.LOAD_SKIPS)]
check(len(whys) >= 8 and not unmapped,
      "every skip reason in load_rows maps to a hard rule (%d read); unmapped: %r" % (len(whys), unmapped))
check(set(B.LOAD_SKIPS.values()) <= set(B.HARD_RULES), "LOAD_SKIPS names only hard rules")

# 3. "places none of the list" drops a record only through refusal()
ALLOWED = {  # tests of places_none that drop nothing from collection, with why
    ("kb/_harvest_gap_census.py", "cause = "): "names the gap cause of a program the census did not collect",
    ("kb/_harvest_gap_census.py", "B.assess("): "the census collects through assess(), which refuses by refusal()",
    ("kb/_program_requirements_college.py", "incomplete"): "a condition on the arithmetic gap, not a drop",
    ("kb/_build_program_ladders.py", "def usable"): "the ladders draw only from records that place their list: a "
                                                    "display of course sequences, never a collection count",
}
leaks = []
for path in ("kb/_program_requirements_college.py", "kb/_harvest_gap_census.py", "kb/_build_roep_display.py",
             "kb/_program_requirements_extract.py", "kb/_program_named_gaps.py", "kb/_build_commons_data_status.py",
             "kb/_build_program_ladders.py"):   # kb/_program_confidence_bar.py is the helper: refusal() lives there
    if not os.path.exists(path):
        continue
    lines = open(path, encoding="utf-8").read().split("\n")
    for i, raw in enumerate(lines):
        line = raw.split("#", 1)[0]                     # a comment never excuses a drop (the third read)
        if not (re.search(r"\bplaces_none\(", line) or re.search(r"""placed["']?\]?\)?\s*==\s*0\b""", line)):
            continue
        if line.lstrip().startswith("def places_none"):
            continue
        near = "\n".join(l.split("#", 1)[0] for l in lines[max(0, i - 2):i + 4])
        if re.search(r"\brefusal\(", line) or any(p == path and k in near for (p, k) in ALLOWED):
            continue
        leaks.append("%s:%d %s" % (path, i + 1, raw.strip()[:100]))
check(not leaks, "no collection code drops a places-none record outside refusal(): %r" % leaks)

# 3b. what the load DOES (the third read: reading load_rows' code is easy to fool). One record per case that must
# load (a doubt is a bar and a flag) and one per hard rule; every skip must name a hard rule, and its record must
# meet that rule's condition.
import json  # noqa: E402
import shutil  # noqa: E402
import tempfile  # noqa: E402
import _program_requirements_college as C  # noqa: E402
parent = tempfile.mkdtemp()
tmp = os.path.join(parent, C.slug_of("Cerritos College"))
try:
    os.makedirs(os.path.join(tmp, "records"))
    json.dump({"college": "Cerritos College", "catalog_year": "2026-2027"}, open(os.path.join(tmp, "capture.json"), "w"))
    PASS = {"coverage": {"pass": True, "placed": 11, "listed": 12}, "invented": {"pass": True},
            "arithmetic": {"status": "equal"}, "pass": True}
    NONE = {"coverage": {"pass": True, "placed": 0, "listed": 6}, "invented": {"pass": True},
            "arithmetic": {"status": "unstated"}, "pass": True}
    UNITS = dict(PASS, arithmetic={"status": "unequal", "computed": [33, 33], "stated": [30, 30]}, **{"pass": False})
    srcs = []

    def rec(key, score=PASS, src=None, **kw):
        base = {"college": "Cerritos College", "control_number": key, "title": "T" + key, "award": "A.S. Degree",
                "source_url": "https://example.edu/" + key, "extracted_run": "37961137169", "error": None,
                "score": score,
                "record": {"program": {"measure": "units", "total_units": {"min": 18, "max": 18.5}},
                           "blocks": [{"rule": "all", "courses": []}], "notes": "", "missing_explained": []}}
        base.update(kw)
        json.dump(base, open(os.path.join(tmp, "records", key + ".json"), "w"))
        if src is not None:
            srcs.append(dict(src, control_number=key))

    page = lambda url, h1, award=1, title=1.0: {"method": "sitemap_page", "title": None, "award": "A.S. Degree",
                                                 "source": {"url": url, "h1": h1,
                                                            "label": {"award": award, "title": title}}}
    MUST_LOAD = {
        "10001": "units that do not add up",
        "10002": "places none, no source entry",
        "10003": "places none, a label that misses the award",
        "10004": "places none, a heading without the exact title",
        "10005": "places none, a page a program of the SAME title holds",
    }
    rec("10001", UNITS)
    rec("10002", NONE)
    rec("10003", NONE, dict(page("https://e.edu/3", "T10003 Certificate", award=0), title="T10003"))
    rec("10004", NONE, dict(page("https://e.edu/4", "Advanced T10004 Certificate"), title="T10004"))
    rec("10005", NONE, dict(page("https://e.edu/5", "T10005 A.S. and Certificate"), title="T10005"))
    rec("10006", PASS, dict(page("https://e.edu/5", "T10005 A.S. and Certificate"), title="T10005"))
    # the hard rules
    rec("20001", NONE, dict(page("https://e.edu/x", "T20002 Certificate"), title="T20001"))
    rec("20002", PASS, dict(page("https://e.edu/x", "T20002 Certificate"), title="T20002"))
    rec("20003", error="timeout", record=None)
    rec("20004", college="Mt. San Antonio College")
    rec("20005", extracted_run=None)
    json.dump(srcs, open(os.path.join(tmp, "sources.json"), "w"))
    rows, skipped = C.load_rows("Cerritos College", folder=tmp)
finally:
    shutil.rmtree(parent, ignore_errors=True)
loaded = {r["control_number"] for r in rows}
check(set(MUST_LOAD) <= loaded, "a doubt loads with its bar and flags: missing %r"
      % {k: v for k, v in MUST_LOAD.items() if k not in loaded})
low = {r["control_number"]: (r.get("checks") or {}).get(B.BAR, {}).get("value") for r in rows}
check(all(low[k] is not None and low[k] <= 30 for k in ("10002", "10003", "10004", "10005")),
      "each places-none record loads with a low bar: %r" % {k: low.get(k) for k in ("10002", "10003", "10004", "10005")})
why = {s["control_number"]: s["why"] for s in skipped}
rule = {k: next((c for p, c in B.LOAD_SKIPS.items() if v.startswith(p)), None) for k, v in why.items()}
check(set(why) == {"20001", "20003", "20004", "20005"} and all(rule.values()),
      "the load skips only the hard-rule records, each by a mapped reason: %r" % why)
check(rule.get("20001") == "held_by_other_program" and rule.get("20003") == "no_record"
      and rule.get("20004") == "outside_universe" and rule.get("20005") == "malformed_record",
      "each skip's record meets its rule: a page another program holds, an error, another college, no run: %r" % rule)

# 4. the load writes no check field the receipts neither pin nor state as pending
import _program_named_gaps as NG  # noqa: E402
images = NG._load_images({"Glendale Community College"})
seen = set()
for img in images.values():
    seen |= set((img.get("checks") or {}).keys())
extra = sorted(seen - set(RF.RECEIPT_CHECK_FIELDS) - set(RF.PENDING_LOAD_FIELDS) - set(RF.HANDOVER_LOAD_FIELDS))
check(images and not extra,
      "the load writes no unstated check field (%d rows read); new: %r -> regenerate the receipts with it, or state "
      "it in tests/_receipt_fields.py" % (len(images), extra))
check(set(RF.PENDING_LOAD_FIELDS) == {B.BAR, B.FLAGS},
      "the pending fields are the bar and its flags, to move into the receipts once the bar settles")

print("\n%d checks, %d failures" % (checks[0], len(failures)))
sys.exit(1 if failures else 0)
