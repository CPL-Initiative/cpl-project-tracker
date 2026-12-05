#!/usr/bin/env python3
"""The history rewrite workflow (#3476 Part 5; Sam's go 2026-12-04) keeps its safety order.

WHAT THIS GUARDS (.github/workflows/history-rewrite.yml, scripts/history_backup.py):
  (1) dispatch only, and the default mode is dry-run;
  (2) rewrite refuses unless `confirm` is exactly REWRITE MAIN HISTORY, checked before anything else runs, and the
      push and the timer steps run only in rewrite mode; inputs reach scripts through env, never inline;
  (3) the open-PR refusal (and the other-runs refusal) come before the backup;
  (4) the live-file check comes before the backup and the rewrite, and reads the one path list filter-repo reads;
  (5) the backup is stored, then read back by size and sha256, both before filter-repo and before the push;
  (6) the re-enable step is always(), after the push, and re-enables only the recorded list;
  (7) every git push names main alone: no --all, --mirror, --tags, no other ref;
  (8) the path list holds exactly Part 5's three sets;
  (9) the helpers: a live file at HEAD is found, a stored bundle reads back equal, and a changed part is refused;
 (10) the history/ prefix of cpl-receipts is dismissed in kb/governance_surface_map.json with its reason.
Run: python3 tests/history_rewrite_workflow_test.py
"""
import gzip
import os
import re
import subprocess
import sys
import tempfile

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import history_backup as hb  # noqa: E402

N, FAILS = [0], []


def check(name, ok, detail=""):
    N[0] += 1
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  " + str(detail)[:300]))
    if not ok:
        FAILS.append(name)


W = yaml.safe_load(open(os.path.join(ROOT, ".github", "workflows", "history-rewrite.yml"), encoding="utf-8"))
on = W.get("on", W.get(True))
check("(1) dispatch only", list(on) == ["workflow_dispatch"], list(on))
mode = on["workflow_dispatch"]["inputs"]["mode"]
check("(1) mode defaults to dry-run; the options are dry-run and rewrite",
      mode.get("default") == "dry-run" and mode.get("options") == ["dry-run", "rewrite"], mode)

steps = W["jobs"]["rewrite"]["steps"]
runs = [str(s.get("run", "")) for s in steps]


def idx(pred, what):
    hits = [i for i, s in enumerate(steps) if pred(s, runs[i])]
    check("step present: " + what, len(hits) >= 1)
    return hits[0] if hits else -1


confirm = idx(lambda s, r: '"$CONFIRM" != "REWRITE MAIN HISTORY"' in r and '"$MODE" = "rewrite"' in r
              and "exit 1" in r, "the confirm phrase check")
check("(2) the confirm check is the first step", confirm == 0, confirm)
env = W["jobs"]["rewrite"].get("env", {})
check("(2) MODE and CONFIRM come from the inputs through env",
      env.get("MODE") == "${{ inputs.mode }}" and env.get("CONFIRM") == "${{ inputs.confirm }}", env)
check("(2) no run script interpolates an input inline", not any("${{ inputs." in r for r in runs))
prs = idx(lambda s, r: "pulls?state=open" in r and "exit 1" in r and "actions/runs" in r,
          "the open-PR and other-runs refusal")
live = idx(lambda s, r: "history_backup.py live-paths" in r and "exit 1" in r, "the live-file check")
store = idx(lambda s, r: "history_backup.py store" in r and "bundle create" in r, "the backup store")
verify = idx(lambda s, r: "history_backup.py verify" in r, "the backup read-back")
filt = idx(lambda s, r: "git filter-repo" in r, "the filter-repo rewrite")
timers = idx(lambda s, r: "/disable" in r, "the timer disable")
push = idx(lambda s, r: re.search(r"\bgit\b.*\bpush\b", r) is not None, "the push")
renable = idx(lambda s, r: "/enable" in r, "the timer re-enable")
check("(3) the PR refusal comes before the backup", 0 <= prs < store, (prs, store))
check("(4) the live-file check comes before the backup and the rewrite", 0 <= live < store and live < filt)
check("(4) filter-repo reads the same path list",
      "--paths-from-file" in runs[filt] and ".github/history_rewrite_paths.txt" in runs[filt]
      and "--invert-paths" in runs[filt])
check("(5) the read-back comes after the store and before filter-repo and the push",
      0 <= store < verify < filt < push, (store, verify, filt, push))
check("(5) the read-back step has no always() or continue-on-error",
      "if" not in steps[verify] and not steps[verify].get("continue-on-error"))
for name, i in (("timer disable", timers), ("push", push)):
    check("(2) the %s runs only in rewrite mode" % name, str(steps[i].get("if", "")) == "inputs.mode == 'rewrite'",
          steps[i].get("if"))
check("(6) the timers are disabled before the push and re-enabled after it", 0 <= timers < push < renable)
check("(6) the re-enable step is always()", str(steps[renable].get("if", "")).replace(" ", "").startswith("always()"),
      steps[renable].get("if"))
check("(6) it re-enables exactly the recorded list", "disabled.txt" in runs[renable] and "disabled.txt" in runs[timers])

bad = []
for r in runs:
    joined = r.replace("\\\n", " ")
    for ln in joined.splitlines():
        if not re.search(r"\bgit\b.*\bpush\b", ln):
            continue
        toks = ln.split()
        refs = [t for t in toks if ":refs/" in t and not t.startswith("--")]
        if any(f in toks for f in ("--all", "--mirror", "--tags")) or "--delete" in toks or \
                refs != ['"$new:refs/heads/main"'] or "--force-with-lease=\"refs/heads/main:$old\"" not in toks:
            bad.append(ln.strip())
check("(7) every git push names main alone, with a lease on the old head", not bad, bad)
check("(7) the push uses MERGE_BOT_TOKEN", "MERGE_BOT_TOKEN" in str(steps[push].get("env", {})))

rs = hb.rules()
want = {("glob", "kb/receipts/program_requirement_records_display_*"), ("literal", "exports/unified_courses.xlsx")}
exts = {"mp4", "mov", "webm", "m4a", "mp3", "wav"}
want |= {("glob", "prototype/*." + e) for e in exts} | {("glob", "prototype/*." + e.upper()) for e in exts}
check("(8) the path list holds exactly Part 5's three sets", set(rs) == want and len(rs) == len(want),
      sorted(set(rs) ^ want))
check("(8) the globs reach subfolders of prototype/ and nothing outside it",
      hb.matches("prototype/funding_video/a.mp4", rs) and not hb.matches("docs/a.mp4", rs)
      and not hb.matches("prototype/a.html", rs) and not hb.matches("kb/receipts/index/x.json", rs)
      and not hb.matches("exports/unified_courses.xlsx.bak", rs))

with tempfile.TemporaryDirectory() as td:
    g = ["git", "-C", td, "-c", "user.name=t", "-c", "user.email=t@t"]
    subprocess.run(["git", "init", "-q", td], check=True)
    for p in ("prototype/v/clip.mp4", "kb/receipts/program_requirement_records_display_x.sql", "keep.txt"):
        os.makedirs(os.path.dirname(os.path.join(td, p)) or td, exist_ok=True)
        open(os.path.join(td, p), "w").write("x")
    subprocess.run(g + ["add", "-A"], check=True)
    subprocess.run(g + ["commit", "-qm", "t"], check=True)
    check("(9) live-paths lists the files at HEAD the rewrite would remove", hb.live_paths(td, rs) ==
          ["kb/receipts/program_requirement_records_display_x.sql", "prototype/v/clip.mp4"], hb.live_paths(td, rs))

    class Fake:
        def __init__(self):
            self.objs = {}

        def put(self, obj, data):
            if obj in self.objs:
                return "exists"
            self.objs[obj] = data
            return "stored"

        def get(self, obj):
            return self.objs[obj]

    b = os.path.join(td, "x.bundle")
    open(b, "wb").write(os.urandom(250_000))
    old, hb.PART = hb.PART, 100_000
    try:
        st, quiet = Fake(), (lambda *a: None)
        m = hb.store(b, "history/t", st, log=quiet)
        check("(9) the bundle goes up in gzipped parts under its prefix",
              len(m["parts"]) == 3 and all(p["object"].startswith("history/t/") and p["object"].endswith(".gz")
                                           for p in m["parts"]) and "history/t/manifest.json" in st.objs)
        check("(9) an unchanged bundle reads back equal", hb.verify(b, "history/t", st, log=quiet))
        out = os.path.join(td, "back.bundle")
        check("(9) fetch rebuilds the same bytes", hb.fetch("history/t", out, st, log=quiet)
              and open(out, "rb").read() == open(b, "rb").read())
        st.objs[m["parts"][1]["object"]] = gzip.compress(b"changed")
        try:
            hb.verify(b, "history/t", st, log=quiet)
            check("(9) a changed part is refused", False)
        except SystemExit:
            check("(9) a changed part is refused", True)
    finally:
        hb.PART = old

import json  # noqa: E402
gov = json.load(open(os.path.join(ROOT, "kb", "governance_surface_map.json"), encoding="utf-8"))
reason = gov["dismissed"].get("bucket:cpl-receipts/history", "")
check("(10) the history/ prefix is dismissed with its reason", "history-rewrite.yml" in reason and len(reason) > 200)

# (11) COBIx's notes on #4187: both refusals read the same run statuses, pending and waiting included (a run held
# behind the daily-dashboard group sits there), and the backup step fails on a failed store, not on its tail.
_st = ("queued", "in_progress", "pending", "waiting")
check("(11) the first refusal reads queued, in progress, pending and waiting", all(x in runs[prs] for x in _st))
check("(11) the push re-check reads the same four statuses", all(x in runs[push] for x in _st))
check("(11) the backup step runs with pipefail", "pipefail" in runs[store])
# COBIx's blocker on #4190: a for loop's status is its last pass, so a failed read in an earlier pass would leave
# the list empty and let the push go ahead. Every read inside both loops fails the step.
_failclosed = re.compile(r"gh api [^\n]*actions/runs\?branch=main&status=\$(?:s|st)\b[^;]*?\|\|\s*\{[^}]*exit 1;\s*\}", re.S)
check("(11) the first refusal's read fails closed", bool(_failclosed.search(runs[prs])), runs[prs][:400])
check("(11) the push re-check's read fails closed", bool(_failclosed.search(runs[push])), runs[push][:400])

print("%d checks, %d failed" % (N[0], len(FAILS)))
sys.exit(1 if FAILS else 0)
