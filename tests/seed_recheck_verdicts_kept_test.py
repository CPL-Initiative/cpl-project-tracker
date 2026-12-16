#!/usr/bin/env python3
"""The seed re-check's verdicts survive every build and reach the auditor first (S819; rulings of Dec 15 and 16, 2026).

kb/_ccr_seed_recheck_dryrun.py writes kb/ccr_seed_recheck_dryrun/verdicts.json, the per-card receipt the auditor
(kb/_row_audit.py) reads to score an AI-checked discipline at partial credit. The daily build ran the re-check for the
Courses List's doubt job and then put the whole folder back as committed, which would discard a freshly written
verdicts.json every day and leave the card scores on stale receipts.

Failure modes this file guards:

1. A RESET DISCARDS THE RECEIPTS. Every line in scripts/*.sh and .github/workflows/*.yml that puts back, cleans or
   removes anything under kb/ccr_seed_recheck_dryrun is run here in a scratch repo: verdicts.json keeps what the build
   wrote, while plan.json and report.md still go back as committed. The one exception is named: the Commons rebuild's
   failure branch, which puts the verdicts and the audit back together when the scoring failed.
2. THE AUDITOR READS YESTERDAY'S VERDICTS. Pinned: the daily build writes the verdicts before the auditor runs, and
   the Daily CPL Dashboard stages the file.
3. REFRESH EVERYTHING LEAVES THE SCORES BEHIND. The Commons Refresh dispatches commons-data-main.yml. Pinned: its
   rebuild() writes the verdicts, then scores the cards (latest.json alone, left alone when unmoved), before the
   Commons status reads the audit; stages both files; and on a failure warns and puts both back, never stops the
   rebuild. Run here in a scratch repo both ways.
4. THE VERDICTS MODE WRITES MORE THAN THE VERDICTS, OR A FILE THAT MOVES ON ITS OWN. --verdicts writes verdicts.json
   alone, with no time stamp, every judged card in it; the auditor takes a confirmed verdict only.

Run from repo root: python3 tests/seed_recheck_verdicts_kept_test.py
"""
import glob
import json
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KB = os.path.join(ROOT, "kb")
FOLDER = "kb/ccr_seed_recheck_dryrun"
VERDICTS = FOLDER + "/verdicts.json"
sys.path.insert(0, KB)

results = []


def check(name, cond, detail=None):
    results.append((name, bool(cond), detail))


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def git(cwd, *args):
    return subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True)


def scratch(tmp):
    """A repo holding the folder's three files as committed, then each rewritten as a build would."""
    git(tmp, "init", "-q")
    for k, v in (("user.name", "t"), ("user.email", "t@example.invalid"), ("commit.gpgsign", "false")):
        git(tmp, "config", k, v)
    os.makedirs(os.path.join(tmp, FOLDER))
    os.makedirs(os.path.join(tmp, "kb", "row_audit"))
    for name in ("plan.json", "report.md", "verdicts.json"):
        with open(os.path.join(tmp, FOLDER, name), "w") as f:
            f.write("committed\n")
    with open(os.path.join(tmp, "kb", "row_audit", "latest.json"), "w") as f:
        f.write("committed\n")
    git(tmp, "add", "-A")
    git(tmp, "commit", "-q", "-m", "base")
    for name in ("plan.json", "report.md", "verdicts.json"):
        with open(os.path.join(tmp, FOLDER, name), "w") as f:
            f.write("this build\n")


def held(tmp, rel):
    p = os.path.join(tmp, rel)
    return open(p).read().strip() if os.path.exists(p) else None


# ── 1. no reset discards the receipts ────────────────────────────────────────
UNDO = re.compile(r"\bgit\s+(checkout|restore|clean|reset|rm|stash)\b|\brm\s+-")
sources = sorted(glob.glob(os.path.join(ROOT, "scripts", "*.sh")) + glob.glob(os.path.join(ROOT, ".github", "workflows", "*.yml")))
resets = []
for path in sources:
    for line in open(path, encoding="utf-8"):
        t = line.strip()
        if "ccr_seed_recheck_dryrun" in t and not t.startswith("#") and UNDO.search(t) and ".py" not in t.split("||")[0]:
            # The one put-back that names verdicts.json on purpose: the Commons rebuild's failure branch, which restores
            # the verdicts and the audit together so the card never reads new scores beside old verdicts (section 3).
            if t == "git checkout -- %s kb/row_audit/latest.json 2>/dev/null || true" % VERDICTS:
                continue
            resets.append((os.path.relpath(path, ROOT), t))
check("the daily build still puts the dry-run plan and report back (one reset line names the folder's files)",
      [r for r in resets if r[0] == "scripts/daily_build.sh"], resets)
for rel, line in resets:
    with tempfile.TemporaryDirectory() as tmp:
        scratch(tmp)
        subprocess.run(["bash", "-c", line], cwd=tmp, capture_output=True, text=True)
        check("⭐ %s: the reset keeps the build's verdicts.json" % rel, held(tmp, VERDICTS) == "this build", (line, held(tmp, VERDICTS)))
        if rel == "scripts/daily_build.sh":
            check("and still puts plan.json and report.md back as committed",
                  held(tmp, FOLDER + "/plan.json") == "committed" and held(tmp, FOLDER + "/report.md") == "committed", line)
with tempfile.TemporaryDirectory() as tmp:
    scratch(tmp)
    subprocess.run(["bash", "-c", "git checkout -- kb/ccr_seed_recheck_dryrun/ 2>/dev/null || true"], cwd=tmp)
    check("the old whole-folder reset is the failure: it discards the verdicts (the check above would catch it)",
          held(tmp, VERDICTS) == "committed")
check("no line resets the whole folder", not [r for r in resets if re.search(r"ccr_seed_recheck_dryrun/?(\s|$|\"|')", r[1])], resets)

# ── 2. the daily build: verdicts before the auditor, and committed ───────────
daily = read("scripts/daily_build.sh")
v_at, a_at = daily.find("python3 kb/_ccr_seed_recheck_dryrun.py --verdicts"), daily.find("python3 kb/_row_audit.py")
check("the daily build writes the verdicts before the auditor scores the cards", 0 <= v_at < a_at, (v_at, a_at))
v_line = daily[v_at:daily.find("\n", v_at)] if v_at >= 0 else ""
check("a failed verdicts run warns and the build goes on", "|| echo \"::warning" in v_line, v_line[:120])
dash = read(".github/workflows/daily-dashboard.yml")
check("the Daily CPL Dashboard stages verdicts.json beside the audit it commits",
      "git add " + VERDICTS in dash and "kb/row_audit/latest.json" in dash)

# ── 3. Refresh everything: commons-data-main.yml's rebuild() ─────────────────
wf = read(".github/workflows/commons-data-main.yml")
refresh = read("commons_refresh.js") if os.path.exists(os.path.join(ROOT, "commons_refresh.js")) else ""
check("the Commons Refresh dispatches commons-data-main.yml", "commons-data-main.yml" in refresh)
rb = wf[wf.find("          rebuild() {"):wf.find("          if census_busy; then exit 0; fi")]
BLOCK = re.search(r"if python3 kb/_ccr_seed_recheck_dryrun\.py --verdicts >/dev/null \\\n\s+&& python3 kb/_row_audit\.py --latest-only "
                  r"--if-changed >/dev/null; then\n(.*?)\n\s+fi\n", rb, re.S)
check("rebuild() writes the verdicts, then scores the cards (latest.json alone, left alone when unmoved)", BLOCK)
block = BLOCK.group(0) if BLOCK else ""
check("it stages the verdicts and the audit, and nothing else",
      re.findall(r"git add[^\n]*", block) == ["git add %s kb/row_audit/latest.json" % VERDICTS], re.findall(r"git add[^\n]*", block))
check("a failure warns and puts both files back as main holds them; it never stops the rebuild",
      "::warning title=Course card scores not rebuilt::" in block and "exit 1" not in block
      and "git checkout -- %s kb/row_audit/latest.json 2>/dev/null || true" % VERDICTS in block)
check("the scores are rebuilt after the card descriptions are filled and before the Commons status reads the audit",
      0 <= rb.find("kb/_card_descriptions.py --apply") < rb.find(block) < rb.find("python3 kb/_build_commons_status.py") if block else False)
check("it starts no workflow and names no secret (no loop, no new permission)", "gh workflow run" not in block and "secrets." not in block)
check("the job stands down while the Daily CPL Dashboard, which writes the same two files, is running",
      "for wf in harvest-gap-census.yml daily-dashboard.yml cer-procedures.yml; do" in wf)


def run_block(ok):
    """The block in a scratch repo with stand-in scripts: both succeed, or the auditor fails after writing."""
    with tempfile.TemporaryDirectory() as tmp:
        scratch(tmp)
        git(tmp, "checkout", "--", ".")
        with open(os.path.join(tmp, "kb", "_ccr_seed_recheck_dryrun.py"), "w") as f:
            f.write("open(%r, 'w').write('rebuilt\\n')\n" % VERDICTS)
        with open(os.path.join(tmp, "kb", "_row_audit.py"), "w") as f:
            f.write("import sys\nopen('kb/row_audit/latest.json', 'w').write('rebuilt\\n')\nsys.exit(%d)\n" % (0 if ok else 1))
        out = subprocess.run(["bash", "-c", "set -euo pipefail\n" + block], cwd=tmp, capture_output=True, text=True)
        staged = sorted(git(tmp, "diff", "--cached", "--name-only").stdout.split())
        return out, staged, held(tmp, VERDICTS), held(tmp, "kb/row_audit/latest.json")


if block:
    out, staged, v, a = run_block(True)
    check("run here: both succeed, and the two rebuilt files are staged",
          out.returncode == 0 and staged == [VERDICTS, "kb/row_audit/latest.json"] and v == a == "rebuilt", (out.stderr, staged))
    out, staged, v, a = run_block(False)
    check("run here: the auditor fails, a warning is written, both files go back and nothing is staged (set -e on)",
          out.returncode == 0 and "::warning" in out.stdout and staged == [] and v == a == "committed", (out.stdout, out.stderr, staged, v, a))

# ── 4. the verdicts mode ─────────────────────────────────────────────────────
import _ccr_seed_recheck_dryrun as R  # noqa: E402
import _row_audit as RA  # noqa: E402

check("the auditor reads the file the re-check writes", os.path.join(os.path.basename(R.OUT), R.VERDICTS) == RA.RECHECK_VERDICTS)
with tempfile.TemporaryDirectory() as tmp:
    out_dir, doubt_before = os.path.join(tmp, "out"), read("kb/ccr_doubt.json")
    kept_out, kept_argv = R.OUT, sys.argv
    R.OUT, sys.argv = out_dir, ["_ccr_seed_recheck_dryrun.py", "--verdicts"]
    try:
        rc = R.main()
    finally:
        R.OUT, sys.argv = kept_out, kept_argv
    wrote = sorted(os.listdir(out_dir)) if os.path.isdir(out_dir) else []
    check("--verdicts writes verdicts.json alone: no plan, no report, no doubt list",
          rc == 0 and wrote == ["verdicts.json"] and read("kb/ccr_doubt.json") == doubt_before, wrote)
    doc = json.load(open(os.path.join(out_dir, "verdicts.json"), encoding="utf-8")) if wrote else {}
cards = doc.get("cards") or {}
check("every judged card is in the file with its verdict, and the counts add up",
      cards and sum((doc.get("counts") or {}).values()) == len(cards)
      and all(set(v) == {"discipline", "source", "top", "desc", "verdict"} for v in cards.values()), len(cards))
check("the file carries no time stamp, so an unmoved tree rewrites it byte for byte",
      set(doc) == {"_about", "counts", "cards"} and not re.search(r"\d{4}-\d{2}-\d{2}T", json.dumps(doc.get("_about", ""))))
check("it says a confirmed verdict is a machine check, never a person's ruling", "never a person's ruling" in str(doc.get("_about")))
check("the verdicts.json this branch commits is the same shape",
      os.path.exists(os.path.join(ROOT, VERDICTS)) and set(json.loads(read(VERDICTS))) == {"_about", "counts", "cards"})
src = read("kb/_row_audit.py")
check("the auditor takes a confirmed verdict only, on a card the overlay has not curated, for the value the card carries",
      'str(v.get("verdict", "")).startswith("confirmed_by_description") and uncurated(cid)' in src
      and 'rec.get("discipline") == v.get("discipline")' in src)

fails = [r for r in results if not r[1]]
for name, ok, detail in results:
    print("  %s %s%s" % ("ok  " if ok else "FAIL", name, "" if ok or detail is None else "  -> %r" % (detail,)))
print("seed_recheck_verdicts_kept_test.py: %d/%d checks passed" % (len(results) - len(fails), len(results)))
sys.exit(1 if fails else 0)
