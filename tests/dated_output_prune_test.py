#!/usr/bin/env python3
"""kb/_dated_output_prune.py: dated run output leaves the tree only once stored, and the newest stays (S874, #3476).

Guards the failure modes: a file removed with no stored, read-back copy; the newest fold report, applied.json or the
retires.json ledger removed (the Exhibits page and the search aliases read them); a store failure that fails the daily
run; a daily commit that stages a removal and not its entry.
Run: python3 tests/dated_output_prune_test.py
"""
import contextlib
import io
import json
import os
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _cer_procedures as CP  # noqa: E402
import _dated_output_prune as D  # noqa: E402
import _receipt_move_display as M  # noqa: E402
import _receipt_store as RS  # noqa: E402

results = []
TMP = tempfile.mkdtemp(prefix="dated_output_test_")


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


class Bucket:
    def __init__(self, fail_put=False, fail_get=False, corrupt=False):
        self.objects, self.puts, self.fail_put, self.fail_get, self.corrupt = {}, 0, fail_put, fail_get, corrupt

    def put(self, obj, data):
        if self.fail_put:
            raise OSError("upload refused")
        self.puts += 1
        if obj in self.objects:
            return "exists"
        self.objects[obj] = data
        return "stored"

    def get(self, obj):
        if self.fail_get:
            raise OSError("read refused")
        return self.objects[obj] + (b"x" if self.corrupt else b"")


DAYS = ["2026-10-%02d" % d for d in range(1, 9)]
REGIONS = ["2026-09-16-santa-rosa", "2026-09-30-bay28"]


def fixture():
    root = tempfile.mkdtemp(dir=TMP)
    fold = os.path.join(root, "unclassified_fold")
    for i, d in enumerate(DAYS):
        os.makedirs(os.path.join(fold, d))
        rep = {"_generated_at": d, "skip": [1, 2], "held": [{"raw": "Raw %s" % d, "why": "w", "standing": []}]}
        json.dump(rep, open(os.path.join(fold, d, "report.json"), "w"))
        if i % 2:
            json.dump({"at": d}, open(os.path.join(fold, d, "applied.json"), "w"))
    json.dump({"retires": []}, open(os.path.join(fold, "retires.json"), "w"))
    for r in REGIONS:
        os.makedirs(os.path.join(root, "regional_cpl_out", r))
        json.dump({"rows": [r]}, open(os.path.join(root, "regional_cpl_out", r, "crosswalk.json"), "w"))
    return root, os.path.join(root, "receipts", "index")


def files(root):
    return sorted(os.path.relpath(os.path.join(d, f), root) for d, _, fs in os.walk(root) for f in fs
                  if not os.path.relpath(d, root).startswith("receipts"))


def run(root, index, storage, **kw):
    return D.prune(root=root, storage=storage, index_path=index, log=lambda *_: None, **kw)


# 1. The older fold reports and every crosswalk go; the newest 3, applied.json and the ledger stay.
root, index = fixture()
raw = {p: open(os.path.join(root, p), "rb").read() for p in files(root)}
before = CP.fold_held(os.path.join(root, "unclassified_fold"))
b = Bucket()
res = run(root, index, b)
gone = sorted(set(raw) - set(files(root)))
want = sorted(["unclassified_fold/%s/report.json" % d for d in DAYS[:-3]]
              + ["regional_cpl_out/%s/crosswalk.json" % r for r in REGIONS])
check("exactly the older reports and the crosswalks leave", gone == want and not res["stayed"], (gone, res))
check("the reader of the newest report sees what it saw before", before and
      CP.fold_held(os.path.join(root, "unclassified_fold")) == before)
ents = RS.load_index(index)["receipts"]
check("each has a sound entry", len(ents) == len(want) and all(RS.entry_problems(e) == [] for e in ents),
      [RS.entry_problems(e) for e in ents])
e = RS.read_entry("unclassified_fold_%s.json" % DAYS[0], index)
check("the entry names the gzipped object and the repo file's blob",
      e["object"] == "unclassified_fold/unclassified_fold_%s.json.gz" % DAYS[0] and e["gzip"] is True
      and e["repo_blob"] == RS.git_blob(raw["unclassified_fold/%s/report.json" % DAYS[0]]) and e["rows"] == 3, e)
got = RS.fetch("regional_cpl_%s.json" % REGIONS[1], b, out=os.path.join(TMP, "out"), index_path=index,
               log=lambda *_: None, for_artifact=True)
check("a crosswalk comes back byte for byte, as a session fetches it",
      open(got, "rb").read() == raw["regional_cpl_out/%s/crosswalk.json" % REGIONS[1]])
try:
    RS.fetch(e["name"], b, out=os.path.join(TMP, "out"), index_path=index, log=lambda *_: None, for_artifact=True)
    check("a fold report, which names reviewers, is never a public artifact", False)
except SystemExit:
    check("a fold report, which names reviewers, is never a public artifact", True)
check("an entry whose date is not its name's, or that is not gzipped, is refused",
      RS.entry_problems(dict(e, built="2020-01-01")) and RS.entry_problems({k: v for k, v in e.items() if k != "gzip"}))
puts = b.puts
res = run(root, index, b)
check("a second run stores and removes nothing", b.puts == puts and not res["removed"] and not res["stayed"], res)

# 2. Any store failure, or no key, removes nothing.
for label, store in (("the upload fails", Bucket(fail_put=True)), ("the read-back fails", Bucket(fail_get=True)),
                     ("the read-back differs", Bucket(corrupt=True)), ("there is no key", None)):
    root, index = fixture()
    was = files(root)
    res = run(root, index, store)
    check("nothing leaves when %s" % label, files(root) == was and not res["removed"] and len(res["stayed"]) == 7, res)

# 3. A file whose entry names other bytes stays; a name the bucket holds with no entry is stored beside it.
root, index = fixture()
b = Bucket()
first = os.path.join(root, "unclassified_fold", DAYS[0], "report.json")
b.objects["unclassified_fold/unclassified_fold_%s.json.gz" % DAYS[0]] = b"an earlier run's bytes"
run(root, index, b, kinds=["unclassified_fold"])
e = RS.read_entry("unclassified_fold_%s.json" % DAYS[0], index)
check("a name held with other bytes and no entry is stored beside them, so it never blocks the queue (S863)",
      not os.path.exists(first) and e.get("supersedes") and RS.entry_problems(e) == []
      and b.objects["unclassified_fold/unclassified_fold_%s.json.gz" % DAYS[0]] == b"an earlier run's bytes", e)
os.makedirs(os.path.dirname(first), exist_ok=True)
open(first, "w").write("{}")
res = run(root, index, b, kinds=["unclassified_fold"])
check("a file whose entry names other bytes stays", os.path.exists(first) and len(res["stayed"]) == 1, res)

# 4. --max-store, and --kind leaves the other kind alone.
root, index = fixture()
res = run(root, index, Bucket(), kinds=["unclassified_fold"], max_store=2)
check("--max-store 2 moves the two oldest and no crosswalk",
      res["removed"] == ["unclassified_fold_%s.json" % d for d in DAYS[:2]] and len(res["stayed"]) == 3, res)

# 5. The gate: a removal with its entry passes; one with none, or another blob, fails.
listing = "\n".join("100644 blob %s\tkb/%s" % (RS.git_blob(raw[p]), p) for p in raw)
base = D.tracked(listing)
check("the gate's listing holds the reports and crosswalks, never applied.json or the ledger",
      sorted(x["path"] for x in base) == sorted("kb/" + p for p in raw if p.endswith(("report.json", "crosswalk.json"))))
kept = {x["path"] for x in base} - {"kb/unclassified_fold/%s/report.json" % d for d in DAYS[:2]}
check("a stored removal passes the gate", M.gate(base, kept, index) == [], M.gate(base, kept, index))
check("an unstored removal fails the gate", len(M.gate(base, set(), index)) == len(base) - 2)

# 6. The daily build's own block exits 0 when the bucket refuses every call, and every file stays.
src = open(os.path.join(ROOT, "scripts", "daily_build.sh"), encoding="utf-8").read()
start = src.index('step "Store the older fold reports" SUPABASE_SERVICE_KEY <<\'STEP\'\n')
block = src[start:src.index("\nSTEP\n", start) + len("\nSTEP\n")]
check("the daily block runs after the fold, on the fold's reports alone, inside a bound",
      src.index("_fold_unclassified.py --apply-if-safe") < start and "--kind unclassified_fold" in block
      and "timeout 100" in block and "--budget-seconds" in block and "|| echo" in block, block)
root, _ = fixture()
was = files(root)
work = tempfile.mkdtemp(dir=TMP)
shutil.copytree(root, os.path.join(work, "kb"))
for fn in ("_receipt_store.py", "_row_audit_prune.py", "_dated_output_prune.py"):
    shutil.copy(os.path.join(ROOT, "kb", fn), os.path.join(work, "kb", fn))
sh = "DAILY_BUILD_FUNCTIONS_ONLY=1; . %s\n%s\necho DAILY_RC=$?\n" % (os.path.join(ROOT, "scripts/daily_build.sh"), block)
p = subprocess.run(["bash", "-e", "-c", sh], cwd=work, capture_output=True, text=True, timeout=120,
                   env=dict(os.environ, SUPABASE_SERVICE_KEY="k", SUPABASE_URL="http://127.0.0.1:9"))
check("the daily block exits 0 when the bucket refuses every call, and nothing leaves",
      p.returncode == 0 and "DAILY_RC=0" in p.stdout and "5 stayed" in p.stdout
      and set(was) <= set(files(os.path.join(work, "kb"))), (p.stdout[-400:], p.stderr[-400:]))
with contextlib.redirect_stdout(io.StringIO()):
    key = os.environ.pop("SUPABASE_SERVICE_KEY", None)
    rcs = D.main(["--root", root]), D.main(["--root", root, "--strict"])
    if key is not None:
        os.environ["SUPABASE_SERVICE_KEY"] = key
check("without --strict it exits 0 when files stay, with it 1", rcs == (0, 1), rcs)

# 7. The daily commit stages the entries and the removals; a fetched copy is ignored and an entry is not.
wf = open(os.path.join(ROOT, ".github", "workflows", "daily-dashboard.yml"), encoding="utf-8").read()
check("the daily commit stages both", "git add -A -- 'kb/receipts/index/unclassified_fold_*.json'" in wf
      and "kb/coci_articulations.json kb/unclassified_fold/ " in wf)
for n in ("unclassified_fold_2026-10-01.json", "regional_cpl_2026-09-30-bay28.json"):
    ig = [subprocess.run(["git", "check-ignore", "-q", p], cwd=ROOT).returncode
          for p in ("kb/receipts/" + n, "kb/receipts/index/%s.json" % n)]
    check("git ignores a fetched %s and tracks its entry" % n, ig == [0, 1], ig)

shutil.rmtree(TMP, ignore_errors=True)
failed = [r for r in results if not r[1]]
for name, ok, why in results:
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  -- %s" % (why,))[:600])
print("%d/%d passed" % (len(results) - len(failed), len(results)))
sys.exit(1 if failed else 0)
