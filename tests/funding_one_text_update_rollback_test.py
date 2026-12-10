#!/usr/bin/env python3
"""#4513 PR 2: the funding page's one text update runs through the real applier, offline.

kb/funding_config_edits_out/2026-12-10/plan.json is run by kb/_funding_config_edit_apply.py against an in-memory
row holding the committed snapshot of the live row (md5 436700c4): the dry run finds every path at its reviewed
before-value, the commit writes all seven in one PATCH filtered on the read's updated_at, and --rollback
restores the row to the snapshot exactly (the two created keys removed, acceptance item (h)). A path a curator
changes after the write is held out of the rollback and the rest still restore. The plan is also what
build_plan.py builds from the snapshot.

Run from repo root: python3 tests/funding_one_text_update_rollback_test.py
"""
import copy
import glob
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _funding_config_edit_apply as app  # noqa: E402

PLAN_DIR = os.path.join(ROOT, "kb", "funding_config_edits_out", "2026-12-10")
SNAP = os.path.join(PLAN_DIR, "cpl_funding_config_436700c4.json")
results = []


def check(name, cond):
    results.append((name, bool(cond)))


class FakeRest:
    def __init__(self, config):
        self.row = {"id": "default", "config": copy.deepcopy(config),
                    "updated_at": "2026-12-01 18:47:42.896649+00", "updated_by": "curator"}
        self.n = 0
        self.patches = 0

    def read(self, row_id):
        return copy.deepcopy(self.row) if row_id == "default" else None

    def write(self, row_id, updated_at, config, updated_by):
        if updated_at != self.row["updated_at"]:
            return []
        self.patches += 1
        self.n += 1
        self.row = {"id": row_id, "config": copy.deepcopy(config),
                    "updated_at": "2026-12-11 08:00:%02d+00" % self.n, "updated_by": updated_by}
        return [self.row]


with open(SNAP, encoding="utf-8") as fh:
    raw = fh.read()
check("the snapshot's md5 is the live row's 436700c4...", hashlib.md5(raw.encode()).hexdigest() == "436700c44c674f80686415d2d9bd7ae0")
SNAPSHOT = json.loads(raw)

built = subprocess.run([sys.executable, "-I", os.path.join(PLAN_DIR, "build_plan.py"), "--check"],
                       capture_output=True, text=True)
check("plan.json is what build_plan.py builds from the snapshot", built.returncode == 0)

tmp = tempfile.mkdtemp()
try:
    shutil.copy(os.path.join(PLAN_DIR, "plan.json"), tmp)
    lines = []
    rest = FakeRest(SNAPSHOT)
    plan = app.load_plan(tmp)
    check("the applier accepts the plan: seven edits, two of them declared creates",
          len(plan["edits"]) == 7 and sum(bool(e.get("create")) for e in plan["edits"]) == 2)

    rc = app.run(tmp, "dry-run", rest, out=lines.append)
    check("dry run: all seven paths at their before-value, nothing written",
          rc == 0 and lines[-1].startswith("dry run: 7 at before, 0 already at after, 0 moved") and rest.patches == 0)

    lines = []
    rc = app.run(tmp, "commit", rest, out=lines.append)
    receipts = glob.glob(os.path.join(tmp, "applied_*.json"))
    check("commit: one PATCH, read back all seven at after", rc == 0 and rest.patches == 1 and lines[-1].startswith("written: 7 path(s)"))
    with open(receipts[0], encoding="utf-8") as fh:
        rec = json.load(fh)
    check("the receipt holds every before-value", [e["before"] for e in rec["edits"]] == [e["before"] for e in plan["edits"]])
    s4 = rest.row["config"]["projects"]["cpl-implementation"]["scenarios"]["Scenario 4"]
    check("after the write, text_retired sits beside text and x_about is the old about",
          set(s4["text_retired"]) == {"faq", "about", "req_after"} and s4["text"]["x_about"] == s4["text"]["about"])
    written = copy.deepcopy(rest.row["config"])

    lines = []
    rc = app.run(tmp, "rollback", rest, out=lines.append)
    check("(h) rollback: all seven restorable and restored", rc == 0 and lines[-1].startswith("rollback: 7 restored, 0 held out"))
    check("(h) after rollback the row equals the snapshot exactly, the created keys gone",
          json.dumps(rest.row["config"], ensure_ascii=False, separators=(", ", ": ")) == raw)

    # A curator saves the public FAQ after the write: the rollback holds that path out and restores the rest.
    for p in glob.glob(os.path.join(tmp, "*_*.json")):
        os.remove(p)
    rest = FakeRest(SNAPSHOT)
    app.run(tmp, "commit", rest, out=lambda s: None)
    rest.row["config"]["projects"]["cpl-implementation"]["scenarios"]["Scenario 4"]["text"]["x_faq"] += "\n\nQ: A curator's question?\n\nYes."
    lines = []
    app.run(tmp, "rollback", rest, out=lines.append)
    check("a curator's later FAQ save is held out of the rollback; the other six restore",
          lines[-1].startswith("rollback: 6 restored, 1 held out"))

    # A row that moved after the read is refused whole.
    for p in glob.glob(os.path.join(tmp, "*_*.json")):
        os.remove(p)
    moved = copy.deepcopy(SNAPSHOT)
    moved["projects"]["cpl-implementation"]["scenarios"]["Scenario 4"]["text"]["mc_how_part"] += " "
    rest = FakeRest(moved)
    lines = []
    rc = app.run(tmp, "commit", rest, out=lines.append)
    check("a moved passage refuses the whole write", rc == 1 and rest.patches == 0 and lines[-1].startswith("REFUSED"))
    check("nothing written before the moved check", written != SNAPSHOT)
finally:
    shutil.rmtree(tmp)

ok = sum(1 for _, c in results if c)
for name, c in results:
    if not c:
        print("FAIL: " + name)
print("%d/%d passed (funding_one_text_update_rollback)" % (ok, len(results)))
sys.exit(0 if ok == len(results) else 1)
