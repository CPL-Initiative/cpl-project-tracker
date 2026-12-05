#!/usr/bin/env python3
"""The COR wave workflow (.github/workflows/cor-wave-intake.yml) keeps the shape Sam set (S758).

Sam, 2026-11-30 afternoon note, Part 1, Build 2. The failure modes pinned here, each one a way a wave could reach the
table or main without the check: a trigger other than workflow_dispatch; a dry run that commits to a claude/** branch
or touches kb/course_outcomes/.load (either would fire course-outcomes-load.yml's push-triggered load); a dry run
that calls the database; a load that runs off its cor-wave/<wave> branch, skips the intake or the standing test, or
keeps going past a failed folder; a receipt left uncommitted after a failure; a workflow that merges; the drops key
echoed or kept in the checkout; a run block that is not valid shell or Python. Needs PyYAML (installed by the step
that runs it in .github/workflows/js-tests.yml).
"""
import os
import re
import subprocess
import sys

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, ".github", "workflows", "cor-wave-intake.yml")
TEXT = open(PATH, encoding="utf-8").read()
DOC = yaml.safe_load(TEXT)
JOBS = DOC["jobs"]
results = []


def check(name, cond, detail=""):
    results.append((name, bool(cond), detail))


def runs(job):
    return "\n".join(s.get("run") or "" for s in JOBS[job]["steps"])


def step_index(job, pred):
    return next(i for i, s in enumerate(JOBS[job]["steps"]) if pred(s))


on = DOC.get(True, DOC.get("on"))
check("workflow_dispatch is the only trigger, with wave, mode (dry or load, default dry) and head_sha",
      list(on) == ["workflow_dispatch"]
      and set(on["workflow_dispatch"]["inputs"]) == {"wave", "mode", "head_sha"}
      and on["workflow_dispatch"]["inputs"]["mode"]["options"] == ["dry", "load"]
      and on["workflow_dispatch"]["inputs"]["mode"]["default"] == "dry", on)
# actions: read is the red-main stop's (S759, 2026-12-01): the dry run reads main's last JS tests run.
check("permissions are contents, pull-requests and statuses write and actions read, nothing else",
      DOC["permissions"] == {"contents": "write", "pull-requests": "write", "statuses": "write", "actions": "read"},
      DOC["permissions"])
check("a dry run refuses while main's JS tests are red, before it reads the drops",
      any("Refuse while main's JS tests are red" == st.get("name") for st in JOBS["dry"]["steps"][:3]))
check("the two jobs run on their mode", JOBS["dry"]["if"] == "inputs.mode == 'dry'"
      and JOBS["load"]["if"] == "inputs.mode == 'load'")
check("the wave reaches a shell through env only, and is checked before use",
      "${{ inputs.wave }}" not in "".join(s.get("run") or "" for j in JOBS for s in JOBS[j]["steps"])
      and all('[[ "$WAVE" =~ ^w[0-9]+[a-z]?$ ]]' in (JOBS[j]["steps"][0].get("run") or "") for j in JOBS))
check("both modes run on main; the load in the main-only live-counts environment, so its code is always main's "
      "(COBIx on #4013, item 1)",
      all('[ "$GITHUB_REF" = "refs/heads/main" ]' in JOBS[j]["steps"][0]["run"] for j in JOBS)
      and JOBS["load"].get("environment") == "live-counts" and "environment" not in JOBS["dry"])
check("load: refuses unless head_sha is 40 hex and is cor-wave/<wave>'s head",
      '[[ "$HEAD_SHA" =~ ^[0-9a-f]{40}$ ]]' in JOBS["load"]["steps"][0]["run"]
      and 'git fetch -q --depth=1 origin "refs/heads/cor-wave/$WAVE"' in runs("load")
      and '[ "$got" = "$HEAD_SHA" ]' in runs("load"))

for job in JOBS:
    drops = [s for s in JOBS[job]["steps"] if (s.get("with") or {}).get("repository") == "CPL-Initiative/cor-collection-drops"]
    check("%s: the drops repo is checked out into ./drops with the read-only token, its credentials not kept" % job,
          len(drops) == 1 and drops[0]["with"].get("path") == "drops"
          and drops[0]["with"].get("token") == "${{ secrets.COR_DROPS_TOKEN }}"
          and "ssh-key" not in drops[0]["with"]
          and drops[0]["with"].get("persist-credentials") is False, drops)
check("the drops token is read only by checkout's token and the is-it-set test (never in a run line or an echo)",
      TEXT.count("secrets.COR_DROPS_TOKEN") == 4
      and TEXT.count("${{ secrets.COR_DROPS_TOKEN != '' }}") == 2
      and not re.search(r"run:.*COR_DROPS_TOKEN", TEXT)
      and not re.search(r"echo[^\n]*\$\{\{\s*secrets\.", TEXT))
check("no deploy key: deploy keys are disabled by org policy (Sam, 2026-11-30), so no ssh-key and no COR_DROPS_DEPLOY_KEY",
      "COR_DROPS_DEPLOY" + "_KEY" not in TEXT and "ssh-key" not in TEXT and "deploy key" not in TEXT.lower())
check("no set -x anywhere in the workflow, so no step traces a command near the token",
      not re.search(r"set -[a-wyz]*x", TEXT))

# COBIx on #4013 (comment 7294771902): a refused receipt push loses nothing.
LSTEPS = JOBS["load"]["steps"]
up = [i for i, s in enumerate(LSTEPS) if str(s.get("uses", "")).startswith("actions/upload-artifact@")]
rc = [i for i, s in enumerate(LSTEPS) if "Commit the receipts" in (s.get("name") or "")]
check("load: an always() upload-artifact step keeps $RUNNER_TEMP/receipts/, after the receipt commit",
      len(up) == 1 and len(rc) == 1 and up[0] > rc[0] and LSTEPS[up[0]].get("if") == "always()"
      and LSTEPS[up[0]]["with"].get("path") == "${{ runner.temp }}/receipts/"
      and "${{ github.run_id }}" in LSTEPS[up[0]]["with"].get("name", ""), up and LSTEPS[up[0]])
rcrun = LSTEPS[rc[0]]["run"] if rc else ""
check("load: a refused push to cor-wave/<wave> pushes the receipt commit to cor-wave-receipts/<wave>-<run>",
      'if [ -z "${MERGED_PR:-}" ] && git push -q origin "HEAD:refs/heads/cor-wave/$WAVE"; then' in rcrun
      and 'fallback="cor-wave-receipts/$WAVE-$GITHUB_RUN_ID"' in rcrun
      and 'git push -q origin "HEAD:refs/heads/$fallback"' in rcrun
      and 'echo "RECEIPT_BRANCH=$fallback" >> "$GITHUB_ENV"' in rcrun)
check("load: the PR body the workflow writes names the fallback branch",
      'os.environ.get("RECEIPT_BRANCH")' in runs("load") and 'is on branch `%s` instead' in runs("load"))
check("dry: no upload or fallback branch (the receipts are the load's alone)",
      "cor-wave-receipts/" not in runs("dry"))

dry = runs("dry")
DRY_CODE = "\n".join(ln for ln in dry.splitlines() if not ln.strip().startswith("#"))
check("dry: the intake, the copy, both tests, a dry load of every folder, the size guard, in that order",
      all(x in dry for x in ("scripts/cor_drop_intake.py drops \"$WAVE\"", "shutil.copyfile",
                             "tests/course_outcomes_objectives_standing_test.py", "tests/cor_drop_intake_test.py",
                             "--host \"$folder\" --kind \"$kind\" --dry", "scripts/repo_size_guard.py"))
      and dry.index("cor_drop_intake.py drops") < dry.index("shutil.copyfile")
      < dry.index("course_outcomes_objectives_standing_test.py") < dry.index("--dry")
      < dry.index("repo_size_guard.py") < dry.index("git push"))
check("dry: commits read files only, to cor-wave/<wave>, never claude/** and never kb/course_outcomes/.load",
      'BRANCH="cor-wave/$WAVE"' in dry and "claude/" not in DRY_CODE and "course_outcomes/.load" not in DRY_CODE
      and "grep -Ev '^kb/course_outcomes/grok_[a-z0-9_]+/read_[0-9]+_p[0-9]+of[0-9]+\\.json$'" in dry)
check("dry: no database call (no service key, no load without --dry)",
      "SUPABASE_SERVICE_KEY" not in str(JOBS["dry"])
      and all("--dry" in ln for ln in dry.splitlines() if "_course_outcomes_load.py" in ln))
check("dry: opens 'COR wave <wave> (data)' with the counts and this run's link",
      'gh pr create' in dry and '--title "COR wave $WAVE (data)"' in dry and 'cat "$RUNNER_TEMP/counts.md"' in dry
      and "$RUN_URL" in dry)

load = runs("load")
li = li_ = step_index("load", lambda s: s.get("id") == "load")
check("load: the intake and the standing test run before the load step",
      step_index("load", lambda s: "cor_drop_intake.py" in (s.get("run") or "")) < li
      and step_index("load", lambda s: "course_outcomes_objectives_standing_test.py" in (s.get("run") or "")) < li)
check("load: takes only grok_ read files from head_sha, as data, before the intake runs; never checks the branch "
      "out before the load",
      "grep -E '^kb/course_outcomes/grok_[a-z0-9_]+/read_[0-9]+_p[0-9]+of[0-9]+\\.json$'" in load
      and 'git show "$SRC:$f" > "$f"' in load and 'SRC="$HEAD_SHA"' in load
      and step_index("load", lambda s: "git show" in (s.get("run") or ""))
      < step_index("load", lambda s: "cor_drop_intake.py" in (s.get("run") or ""))
      and step_index("load", lambda s: "git checkout" in (s.get("run") or "")) > li_)
check("load: the files must be the drop's", "filecmp.cmp" in load)
check("load, merged first (Dec 3 rule): with the branch gone, the merged PR whose head was head_sha gives the merge commit "
      "on main; refs/pull/<n>/head must name head_sha; receipts go to cor-wave-receipts/<wave>-<run>, never back to the branch",
      'git ls-remote --exit-code --heads origin "refs/heads/cor-wave/$WAVE"' in load
      and 'commits/$HEAD_SHA/pulls' in load and ".merged_at != null" in load
      and 'git fetch -q --depth=1 origin "refs/pull/$number/head"' in load
      and 'compare/$src...main' in load and 'echo "MERGED_PR=$number" >> "$GITHUB_ENV"' in load
      and 'git checkout -q -f -B "cor-wave-receipts/$WAVE-$GITHUB_RUN_ID" "$SRC"' in load
      and '[ -z "${MERGED_PR:-}" ] && git push -q origin "HEAD:refs/heads/cor-wave/$WAVE"' in load
      and 'number="${MERGED_PR:-}"' in load)
check("dry: a refused or existing pull request ends the create step green with a notice (Actions may not open PRs here)",
      "if ! gh pr create" in dry and "::notice::No pull request opened" in dry)
lstep = JOBS["load"]["steps"][li]
check("load: the service key is read at the load step alone; each folder loads without --dry; the first error stops it",
      lstep.get("env", {}).get("SUPABASE_SERVICE_KEY") == "${{ secrets.SUPABASE_SERVICE_KEY }}"
      and TEXT.count("secrets.SUPABASE_SERVICE_KEY") == 1
      and '--host "$folder" --kind "$kind"; then' in lstep["run"] and "--dry" not in lstep["run"]
      and "exit 1" in lstep["run"])
after = [s for s in JOBS["load"]["steps"][li + 1:] if "uses" not in s]   # the receipts artifact is pinned below
check("load: a receipts-only commit onto head_sha, a plain push, the PR body's counts and undo lines and the status "
      "on the receipt commit, even after a failure",
      len(after) == 2 and len(JOBS["load"]["steps"][li + 1:]) == 3 and all(s.get("if") == "always()" for s in JOBS["load"]["steps"][li + 1:])
      and 'git checkout -q -f -B "cor-wave/$WAVE" "$HEAD_SHA"' in after[0]["run"]
      and 'git add kb/receipts/course_outcomes_grok_*_"$GITHUB_RUN_ID".json' in after[0]["run"]
      and "git add" in after[0]["run"] and after[0]["run"].count("git add") == 1
      and 'git push -q origin "HEAD:refs/heads/cor-wave/$WAVE"' in after[0]["run"] and "--force" not in after[0]["run"]
      and "gh pr edit" in after[1]["run"] and "delete from public.course_outcomes where" in after[1]["run"]
      and "receipts only" in after[1]["run"] and "statuses/$RECEIPT_HEAD" in after[1]["run"])
check("dry: writes its green result as the commit status cor-wave-intake on the head it pushed (COBIx on #4013, item 3)",
      'statuses/$WAVE_HEAD" -f state=success -f context=cor-wave-intake' in dry
      and dry.index("git push") < dry.index("statuses/$WAVE_HEAD") < dry.index("gh pr create"))
check("nothing in the workflow merges", not re.search(r"gh pr merge|merge_pull_request|--auto|pulls/.*/merge", TEXT))

for job in JOBS:
    for s in JOBS[job]["steps"]:
        if not s.get("run"):
            continue
        b = subprocess.run(["bash", "-n"], input=s["run"], text=True, capture_output=True)
        ok = b.returncode == 0
        for m in re.finditer(r"<<'PY'\n(.*?)\nPY\n", s["run"], re.S):
            try:
                compile(m.group(1), s.get("name") or "", "exec")
            except SyntaxError:
                ok = False
        check("%s / %s: valid shell and Python" % (job, s.get("name")), ok, b.stderr[:200])

failed = [r for r in results if not r[1]]
for name, ok, detail in results:
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok else "\n       %s" % str(detail)[:400]))
print("\ncor_wave_intake_workflow_test.py: %d/%d checks passed" % (len(results) - len(failed), len(results)))
sys.exit(1 if failed else 0)
