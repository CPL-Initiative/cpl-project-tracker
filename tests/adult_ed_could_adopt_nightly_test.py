#!/usr/bin/env python3
"""The Adult Ed page's could-adopt lists stay current on their own (Sam, 2026-12-21, S856): cer-procedures.yml runs
kb/_build_adult_ed_could_adopt.py after the Exhibits review step that writes kb/exhibits_adoption.json, and commits
the page's caep_core.json with the review files, so a failed Side by side holds both back."""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
wf = open(os.path.join(ROOT, ".github", "workflows", "cer-procedures.yml"), encoding="utf-8").read()
fails = 0


def check(name, ok):
    global fails
    print(("ok   " if ok else "FAIL ") + name)
    fails += 0 if ok else 1


review = wf.find("python3 kb/_build_exhibits_review.py")
build = wf.find("python3 kb/_build_adult_ed_could_adopt.py")
check("the nightly run builds the Adult Ed could-adopt lists", build > 0)
check("it builds them after the Exhibits review writes kb/exhibits_adoption.json", 0 < review < build)
commit = wf.find("- name: Commit the run")
sbs = wf.find('if [ "${{ steps.sbs.outcome }}" = "success" ]', commit)
add = wf.find("git add library/adult-ed-cpl-starting-points/caep_core.json", commit)
other = wf.find("else", sbs)
check("the run commits caep_core.json inside the Side by side success branch", commit < sbs < add < other)
check("the builder exists", os.path.exists(os.path.join(ROOT, "kb", "_build_adult_ed_could_adopt.py")))
print("%d checks, %d failed" % (4, fails))
sys.exit(1 if fails else 0)
