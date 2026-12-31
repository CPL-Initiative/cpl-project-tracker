#!/usr/bin/env python3
"""The Adult Ed page's could-adopt lists stay current on their own (Sam, 2026-12-21, S856): cer-procedures.yml runs
kb/_build_adult_ed_could_adopt.py after the Exhibits review step that writes kb/exhibits_adoption.json, and commits
the page's caep_core.json with the review files, so a failed Side by side holds both back."""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
wf = open(os.path.join(ROOT, ".github", "workflows", "cer-procedures.yml"), encoding="utf-8").read()
fails = ran = 0


def check(name, ok):
    global fails, ran
    ran += 1
    print(("ok   " if ok else "FAIL ") + name)
    fails += 0 if ok else 1


review = wf.find("python3 kb/_build_exhibits_review.py")
build = wf.find("python3 kb/_build_adult_ed_could_adopt.py")
check("the nightly run builds the Adult Ed could-adopt lists", build > 0)
check("it builds them after the Exhibits review writes kb/exhibits_adoption.json", 0 < review < build)
commit = wf.find("- name: Commit the run")
sbs = wf.find('if [ "${{ steps.sbs.outcome }}" = "success" ]', commit)
add = wf.find("git add library/adult-ed-cpl-starting-points/caep_core.json", commit)
details = wf.find("git add library/adult-ed-cpl-starting-points/caep_details.json", commit)
other = wf.find("else", sbs)
check("the run commits caep_core.json inside the Side by side success branch", commit < sbs < add < other)
check("the run commits caep_details.json with caep_core.json, so descriptions stay in step with rows",
      sbs < add < details < other)
check("the builder exists", os.path.exists(os.path.join(ROOT, "kb", "_build_adult_ed_could_adopt.py")))
nc = wf.find("python3 kb/_build_adult_ed_noncredit_exam.py")
check("S857: the nightly run builds the page's college noncredit block (Sam, 2026-12-21)", nc > 0)
check("S857: it runs before the commit that adds caep_core.json", 0 < nc < commit)
check("S857: a failed noncredit build warns and lets the run go on", "::warning title=Adult Ed noncredit not rebuilt::" in wf)
daily = open(os.path.join(ROOT, "scripts", "daily_build.sh"), encoding="utf-8").read()
stage = open(os.path.join(ROOT, ".github", "workflows", "daily-dashboard.yml"), encoding="utf-8").read()
check("S861: the daily build rebuilds the noncredit block after its refresh steps (issue #5274)",
      0 < daily.find('step "Build the Exhibits List') < daily.find("python3 kb/_build_adult_ed_noncredit_exam.py"))
check("S861: the daily run commits caep_core.json",
      "git add library/adult-ed-cpl-starting-points/caep_core.json" in stage)
made = wf.find("run: node scripts/build_pathways_classes.js")
put = wf.find("git add library/adult-ed-cpl-starting-points/classes_by_credential.json", commit)
check("S881: the nightly run builds CPL Pathways' class list after both builds of caep_core.json, and before the commit",
      max(build, nc) < made < commit)
check("S881: it commits the list beside caep_core.json, inside the Side by side success branch", sbs < add < put < other)
day = daily.find("node scripts/build_pathways_classes.js")
check("S881: the daily build builds the list after the adoption page's data and the noncredit block, which it reads",
      0 < daily.find("python3 kb/_build_adopt_page.py") < daily.find("python3 kb/_build_adult_ed_noncredit_exam.py") < day)
check("S881: the daily run commits the list",
      "git add library/adult-ed-cpl-starting-points/classes_by_credential.json" in stage)
check("S881: a failed list warns and lets both runs go on",
      all("::warning title=Class list not rebuilt::" in f for f in (wf, daily)))
check("S881: the builder loads no package, so neither job installs one for it",
      set(re.findall(r'require\("([^"]+)"\)', open(os.path.join(ROOT, "scripts", "build_pathways_classes.js"), encoding="utf-8").read()))
      <= {"fs", "path", "vm"})
print("%d checks, %d failed" % (ran, fails))
sys.exit(1 if fails else 0)
