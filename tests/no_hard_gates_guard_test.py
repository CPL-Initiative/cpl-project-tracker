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
ALLOWED = {  # tests of places_none that drop nothing, with why
    ("kb/_harvest_gap_census.py", "cause = "): "names the gap cause of a program the census did not collect",
    ("kb/_harvest_gap_census.py", "B.assess("): "the census collects through assess(), which refuses by refusal()",
    ("kb/_program_requirements_college.py", "incomplete"): "a condition on the arithmetic gap, not a drop",
}
leaks = []
for path in ("kb/_program_requirements_college.py", "kb/_harvest_gap_census.py", "kb/_build_roep_display.py",
             "kb/_program_requirements_extract.py", "kb/_program_named_gaps.py", "kb/_build_commons_data_status.py"):
    if not os.path.exists(path):
        continue
    lines = open(path, encoding="utf-8").read().split("\n")
    for i, line in enumerate(lines):
        if re.search(r"\bplaces_none\(", line) and not line.lstrip().startswith(("def ", "#")):
            near = "\n".join(lines[i:i + 4])
            if "refusal(" in line or any(p == path and k in near for (p, k) in ALLOWED):
                continue
            leaks.append("%s:%d %s" % (path, i + 1, line.strip()[:100]))
check(not leaks, "no collection code drops a places-none record outside refusal(): %r" % leaks)

# 4. the load writes no check field the receipts neither pin nor state as pending
import _program_named_gaps as NG  # noqa: E402
images = NG._load_images({"Glendale Community College"})
seen = set()
for img in images.values():
    seen |= set((img.get("checks") or {}).keys())
extra = sorted(seen - set(RF.RECEIPT_CHECK_FIELDS) - set(RF.PENDING_LOAD_FIELDS))
check(images and not extra,
      "the load writes no unstated check field (%d rows read); new: %r -> regenerate the receipts with it, or state "
      "it in tests/_receipt_fields.py" % (len(images), extra))
check(set(RF.PENDING_LOAD_FIELDS) == {B.BAR, B.FLAGS},
      "the pending fields are the bar and its flags, to move into the receipts once the bar settles")

print("\n%d checks, %d failures" % (checks[0], len(failures)))
sys.exit(1 if failures else 0)
