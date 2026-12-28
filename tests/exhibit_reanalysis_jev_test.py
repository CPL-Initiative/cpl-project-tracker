#!/usr/bin/env python3
"""The exhibit re-analysis's Jev runner, guarded at its failure modes — kb/_exhibit_reanalysis_jev.py.

  * It asks only step 9's two questions (same credential under two names; an issuer that is
    really a training site), and only about what the code checks put in front of it: the
    `shared_mid_same_issuer` pairs and the changed credentials' issuers.
  * A pair the checks flag from both sides is asked once.
  * It carries no gate (the exhibits have no measured one), so nothing it writes reads as a
    suggestion, and a noul answer is kept as the probability it is.
  * A dry run makes no call.
  * The runner files its own answers (a session cannot download an artifact): under `jev` in
    the dated file and its latest.json copy, byte-identical to each other, and never a dry
    run's, another request's, or over another run's.
  * latest.json is the newest dated findings file (from the old Exhibits List's panel test, 2026-12-27).

Pure stdlib, no network: Jev is replaced by a recorder. Run: python3 tests/exhibit_reanalysis_jev_test.py
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))

import _exhibit_reanalysis_jev as R  # noqa: E402

results = []
def check(name, cond, why=""):
    results.append((name, bool(cond), why))

ROWS = [
    {"ut": "Alpha Cert", "issuer": "Acme Board", "cpl_types": ["IC"],
     "articulations": [{"sys": "M-ID", "cid": "M-1"}]},
    {"ut": "Alpha Certification", "issuer": "Acme Board", "cpl_types": ["IC"],
     "articulations": [{"sys": "M-ID", "cid": "M-1"}]},
]
R.C.load_rows = lambda: ROWS

DOC = {"request": "_EXHIBIT_REANALYSIS::t", "findings": [
    {"credential": "Alpha Cert", "issuer_now": ["Acme Board", "Acme Testing Center"],
     "checks": [{"check": "shared_mid_same_issuer", "pairs": [{"mid": "M-1", "credential": "Alpha Certification"}]}]},
    {"credential": "Alpha Certification", "issuer_now": ["Acme Board"],
     "checks": [{"check": "shared_mid_same_issuer", "pairs": [{"mid": "M-1", "credential": "Alpha Cert"}]},
                {"check": "no_cpl_type"}]},
]}

seen = []
def fake(state, questions, key, model=None):
    seen.append({"state": state, "questions": questions})
    return {"answers": {q: {"noul": 0.91} for q in questions}}
R.system_one = fake

out = R.run(DOC, key="k")
check("one pair asked once though flagged from both sides", len(out["same_credential"]) == 1)
check("two distinct issuers asked", sorted(i["issuer"] for i in out["training_site"]) ==
      ["Acme Board", "Acme Testing Center"])
check("calls = pairs + issuers", len(seen) == 3 and out["calls"] == 3)
check("only the two step-9 questions", {q["questions"]["verdict"]["instructions"] for q in seen} ==
      {R.Q_SAME, R.Q_SITE})
check("a pair's evidence carries both titles and the shared M-ID",
      any(s["state"].get("shared_mid") == "M-1" and s["state"]["credential_a"]["title"] == "Alpha Cert"
          for s in seen))
check("no gate, and nothing reads as suggested", out["gate"] is None and "suggest" not in
      " ".join(str(k) for it in out["same_credential"] + out["training_site"] for k in it))
check("a noul answer stays a probability", out["same_credential"][0]["p"] == 0.91)
check("the evidence leaves the written result", all("state" not in it for it in
      out["same_credential"] + out["training_site"]))

seen.clear()
dry = R.run(DOC, dry=True)
check("a dry run makes no call", not seen and dry["calls"] == 0)

# ── the runner files its own answers (hunt-exhibits-reanalysis-jev-artifact-not-copied-s821n) ──
import json  # noqa: E402
import tempfile  # noqa: E402
import yaml  # noqa: E402

def staged(indent=1, latest_request=None, jev=None):
    d = tempfile.mkdtemp()
    doc = dict(DOC, jev=jev or {"run": None, "reading": "not yet run"})
    text = json.dumps(doc, indent=indent, ensure_ascii=False) + "\n"
    open(os.path.join(d, "2026-12-16.json"), "w", encoding="utf-8").write(text)
    ldoc = dict(doc, request=latest_request) if latest_request else doc
    open(os.path.join(d, "latest.json"), "w", encoding="utf-8").write(json.dumps(ldoc, indent=indent, ensure_ascii=False) + "\n")
    return d, text

def answers_file(d, ans):
    p = os.path.join(d, "answers.json")
    open(p, "w", encoding="utf-8").write(json.dumps(ans))
    return p

d, before = staged()
dated, latest = os.path.join(d, "2026-12-16.json"), os.path.join(d, "latest.json")
written = R.file_answers(dated, answers_file(d, out), 77)
got = json.load(open(dated, encoding="utf-8"))
check("⭐ the answers land under jev with the run and every probability",
      got["jev"]["run"] == 77 and got["jev"]["same_credential"][0]["p"] == 0.91 and
      len(got["jev"]["training_site"]) == 2 and got["jev"]["gate"] is None and got["jev"]["calls"] == 3, str(got["jev"])[:200])
check("⭐ latest.json stays the dated file's copy, byte for byte (the panel test's check 4)",
      open(dated, encoding="utf-8").read() == open(latest, encoding="utf-8").read() and len(written) == 2)
check("nothing else in the findings file changes", {k: v for k, v in got.items() if k != "jev"} == DOC)
check("the file keeps its own indent", open(dated, encoding="utf-8").read().split("\n")[1].startswith(' "'))
check("filing the same run twice writes nothing", R.file_answers(dated, answers_file(d, out), 77) == [])

def refused(fn):
    try:
        fn()
    except R.FilingRefused:
        return True
    return False

check("⭐ another run is never written over the one filed", refused(lambda: R.file_answers(dated, answers_file(d, out), 78)))
d2, t2 = staged(indent=2)
check("⭐ a dry run's answers are never filed, and the file is untouched",
      refused(lambda: R.file_answers(os.path.join(d2, "2026-12-16.json"), answers_file(d2, dry), 77)) and
      open(os.path.join(d2, "2026-12-16.json"), encoding="utf-8").read() == t2)
check("another request's answers are never filed",
      refused(lambda: R.file_answers(os.path.join(d2, "2026-12-16.json"), answers_file(d2, dict(out, request="_EXHIBIT_REANALYSIS::other")), 77)))
d3, _ = staged(latest_request="_EXHIBIT_REANALYSIS::newer")
w3 = R.file_answers(os.path.join(d3, "2026-12-16.json"), answers_file(d3, out), 77)
check("a newer request's latest.json is left as is",
      len(w3) == 1 and json.load(open(os.path.join(d3, "latest.json"), encoding="utf-8"))["jev"]["run"] is None)
nosame = dict(out, same_credential=[], calls=2)
d4, _ = staged()
R.file_answers(os.path.join(d4, "2026-12-16.json"), answers_file(d4, nosame), 77)
check("no pair asked says so", "same_credential_note" in json.load(open(os.path.join(d4, "2026-12-16.json"), encoding="utf-8"))["jev"])
check("--file without a numeric --run writes nothing (exit 2)",
      R.main([os.path.join(d2, "2026-12-16.json"), "--file", answers_file(d2, out), "--run", "1; rm"]) == 2 and
      open(os.path.join(d2, "2026-12-16.json"), encoding="utf-8").read() == t2)

# the workflow: the job that holds the key cannot write, and the job that writes holds no key
wf_text = open(os.path.join(ROOT, ".github", "workflows", "typesafe-smoke.yml"), encoding="utf-8").read()
wf = yaml.safe_load(wf_text)
smoke, filing = wf["jobs"]["smoke"], wf["jobs"]["file-reanalysis"]
check("⭐ the job that holds the key stays read-only", wf["permissions"] == {"contents": "read"} and "permissions" not in smoke)
check("⭐ the job that writes main holds no secret", "secrets." not in json.dumps(filing) and
      filing["permissions"] == {"contents": "write", "actions": "read"})
check("it files only on main, only for a re-analysis, only after the asking job passed",
      filing["needs"] == "smoke" and "refs/heads/main" in filing["if"] and "inputs.reanalysis != ''" in filing["if"])
fsteps = json.dumps(filing["steps"])
check("its inputs reach the shell through the environment, never the command text",
      "${{ inputs." not in "".join(s.get("run", "") for s in filing["steps"]))
check("it commits the two findings files and nothing else",
      "git add kb/exhibits_reanalysis/" in fsteps and "git add -A" not in fsteps and "git add ." not in fsteps)
folder = os.path.join(ROOT, "kb", "exhibits_reanalysis")
dated = sorted(f for f in os.listdir(folder) if re.fullmatch(r"\d{4}-\d\d-\d\d\.json", f))
check("⭐ latest.json is the newest dated findings file", bool(dated) and open(os.path.join(folder, "latest.json"), encoding="utf-8").read()
      == open(os.path.join(folder, dated[-1]), encoding="utf-8").read(), "copy %s to latest.json" % (dated[-1:] or ["nothing"])[0])
asks = [s for s in smoke["steps"] if "_exhibit_reanalysis_jev.py" in s.get("run", "")]
check("an earlier run's artifact is filed with no new call", len(asks) == 1 and "reanalysis_from_run == ''" in asks[0]["if"])

bad = [r for r in results if not r[1]]
for name, ok, why in results:
    print(("  ok  " if ok else "  FAIL ") + name + (("  — " + why) if why and not ok else ""))
print("\n%d/%d checks passed" % (len(results) - len(bad), len(results)))
sys.exit(1 if bad else 0)
