#!/usr/bin/env python3
"""Fix 1 (Sam, 2026-12-11): scripts/pin_status_data.sh holds the bot's data at refs/tags/ci-pin-status-green for the JS
suite, and live-data-checks.yml moves the pin. It must fail open, restore only bot-only files, and never gate a merge.
Runs in a throwaway git sandbox; no network."""
import os, re, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
SCRIPT = os.path.join(ROOT, "scripts", "pin_status_data.sh")
results = []


def check(name, ok, extra=""):
    results.append(bool(ok))
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  " + str(extra)))


def sh(cmd, cwd, env=None, check_rc=True):
    r = subprocess.run(cmd, cwd=cwd, shell=True, capture_output=True, text=True, env=dict(os.environ, **(env or {})))
    if check_rc and r.returncode:
        raise RuntimeError(cmd + "\n" + r.stderr)
    return r


def commit(cwd, who, msg):
    sh("git add -A && git -c user.name='%s' -c user.email=x@y commit -q -m '%s'" % (who, msg), cwd)


with tempfile.TemporaryDirectory() as t:
    sh("git init -q --bare origin.git && git clone -q origin.git w", t, check_rc=False)
    w = os.path.join(t, "w")
    sh("git checkout -q -b main && mkdir -p kb/status", w)
    sh("mkdir -p docs/reference library/my-cpl-story/photos library/other scripts/innovation_showcase", w)
    for f, v in (("kb/status/data.json", "v1"), ("app.js", "code1"), ("mixed.json", "d1"), ("kb/dependency_map.json", "m1"),
                 ("cobi_admin_surface.js", "s1"), ("docs/reference/dependency_map.md", "md1"),
                 ("library/my-cpl-story/index.html", "p1"), ("scripts/innovation_showcase/stories.json", "j1"),
                 ("library/other/x.json", "x1"), ("kb/status/commons.json", "c1"), ("kb/it_ai_credential_catalog.json", "k1")):
        open(os.path.join(w, f), "w").write(v)
    commit(w, "samueltlee", "base")
    sh("git push -q origin main && git push -q origin main:refs/tags/ci-pin-status-green", w)
    open(os.path.join(w, "kb/status/data.json"), "w").write("v2")
    open(os.path.join(w, "kb/status/newbot.json"), "w").write("new")
    open(os.path.join(w, "kb/dependency_map.json"), "w").write("m2")
    open(os.path.join(w, "cobi_admin_surface.js"), "w").write("s2")
    open(os.path.join(w, "docs/reference/dependency_map.md"), "w").write("md2")
    # The Stories sync (S824): one bot commit writes the story page, a new photo and stories.json together.
    open(os.path.join(w, "library/my-cpl-story/index.html"), "w").write("p2")
    open(os.path.join(w, "library/my-cpl-story/photos/new.jpg"), "w").write("jpg")
    open(os.path.join(w, "scripts/innovation_showcase/stories.json"), "w").write("j2")
    open(os.path.join(w, "library/other/x.json"), "w").write("x2")
    open(os.path.join(w, "kb/it_ai_credential_catalog.json"), "w").write("k2")
    commit(w, "github-actions[bot]", "load")
    open(os.path.join(w, "mixed.json"), "w").write("d2")
    commit(w, "github-actions[bot]", "load2")
    open(os.path.join(w, "mixed.json"), "w").write("d3")
    open(os.path.join(w, "app.js"), "w").write("code2")
    open(os.path.join(w, "library/my-cpl-story/index.html"), "w").write("p3")
    open(os.path.join(w, "kb/status/commons.json"), "w").write("c3")
    commit(w, "samueltlee", "human")
    sh("git push -q origin main", w)
    # A pull request that also edits the bot's data file (its own change is kept).
    sh("git checkout -q -b pr HEAD~3", w)
    open(os.path.join(w, "other.js"), "w").write("pr")
    commit(w, "samueltlee", "pr")
    sh("git checkout -q --detach main && git -c user.name=g -c user.email=x@y merge -q --no-ff pr -m merge "
       "&& git push -q origin HEAD:refs/pull/1/merge", w)
    sh("git clone -q --depth=1 file://%s/origin.git ci && cd ci && git fetch -q --depth=1 origin refs/pull/1/merge "
       "&& git checkout -q --detach FETCH_HEAD" % t, t, check_rc=False)
    ci = os.path.join(t, "ci")
    r = sh("bash " + SCRIPT, ci, {"GITHUB_EVENT_NAME": "pull_request", "GITHUB_STEP_SUMMARY": ""}, check_rc=False)
    read = lambda f: open(os.path.join(ci, f)).read() if os.path.exists(os.path.join(ci, f)) else None  # noqa: E731
    check("exits 0", r.returncode == 0, r.stdout + r.stderr)
    check("a file only the bot changed since the pin reads its pinned copy", read("kb/status/data.json") == "v1", r.stdout)
    check("a file the bot added after the pin is set aside", read("kb/status/newbot.json") is None)
    check("a file a person also changed since the pin is left as is", read("mixed.json") == "d3")
    check("code a person changed is left as is", read("app.js") == "code2")
    check("the pull request's own file is left as is", read("other.js") == "pr")
    check("the code-derived dependency map is never pinned (admin_tab reads it beside cobi_admin_surface.js)",
          read("kb/dependency_map.json") == "m2")
    # S816: the hourly job commits these two beside the map, so a bot-only change to either must stay current too.
    check("what the hourly job builds from the map is never pinned either (cobi_admin_surface.js, the map's page)",
          read("cobi_admin_surface.js") == "s2" and read("docs/reference/dependency_map.md") == "md2", r.stdout)
    # S824 (runs 49930251059, 49932570637): a person changed the story page after the Stories sync, so the photo and
    # stories.json that sync wrote stay with it; a library/<slug>/ set no person touched still restores.
    check("⭐ a built set a person touched restores none of its files (the story page, its new photo, stories.json)",
          read("library/my-cpl-story/index.html") == "p3" and read("library/my-cpl-story/photos/new.jpg") == "jpg"
          and read("scripts/innovation_showcase/stories.json") == "j2", r.stdout)
    check("the second BUILT_SETS line holds too: a hand-committed commons.json keeps the catalog it counts current",
          read("kb/status/commons.json") == "c3" and read("kb/it_ai_credential_catalog.json") == "k2", r.stdout)
    check("a library set no person touched still reads its pinned copy", read("library/other/x.json") == "x1", r.stdout)

    sh("git clone -q --depth=1 -b main file://%s/origin.git live" % t, t, check_rc=False)
    live = os.path.join(t, "live")
    r = sh("bash " + SCRIPT, live, {"CPL_LIVE_DATA": "1", "GITHUB_STEP_SUMMARY": ""}, check_rc=False)
    check("the live check (CPL_LIVE_DATA=1) changes nothing",
          r.returncode == 0 and open(os.path.join(live, "kb/status/data.json")).read() == "v2")

    sh("git push -q origin :refs/tags/ci-pin-status-green", w)
    sh("git clone -q --depth=1 -b main file://%s/origin.git nopin" % t, t, check_rc=False)
    nopin = os.path.join(t, "nopin")
    r = sh("bash " + SCRIPT, nopin, {"GITHUB_STEP_SUMMARY": ""}, check_rc=False)
    st = sh("git status --porcelain", nopin).stdout
    check("FAIL-OPEN: with no pin it exits 0, says so, and leaves the tree untouched",
          r.returncode == 0 and "no status pin yet" in r.stdout and st == "", (r.stdout, st))

# S879 (run 51917882271): a person changed how the status file is built, a bot rebuilt it, and the pin put the older
# file back beside the new test. One small repository for each case: nobody, then the builder, then a file it counts.
BUILDER, SKILLS = "kb/_build_commons_status.py", "library/adopt/credential_skills.json"
for who, path in (("nobody", None), ("the builder", BUILDER), ("the skills file it counts", SKILLS)):
    with tempfile.TemporaryDirectory() as t:
        sh("git init -q --bare origin.git && git clone -q origin.git w", t, check_rc=False)
        w = os.path.join(t, "w")
        sh("git checkout -q -b main && mkdir -p kb/status library/adopt", w)

        def write(pairs):
            for f, v in pairs:
                open(os.path.join(w, f), "w").write(v)

        write((("kb/status/commons.json", "c1"), ("kb/it_ai_credential_catalog.json", "k1"), (BUILDER, "b1"), (SKILLS, "s1")))
        commit(w, "samueltlee", "base")
        sh("git push -q origin main && git push -q origin main:refs/tags/ci-pin-status-green", w)
        write(((path or "note.md", "person"),))
        commit(w, "samueltlee", "human")
        write((("kb/status/commons.json", "c2"), ("kb/it_ai_credential_catalog.json", "k2")))
        commit(w, "github-actions[bot]", "rebuilt")
        sh("git push -q origin main && git clone -q --depth=1 -b main file://%s/origin.git ../ci" % t, w, check_rc=False)
        ci = os.path.join(t, "ci")
        r = sh("bash " + SCRIPT, ci, {"GITHUB_EVENT_NAME": "push", "GITHUB_STEP_SUMMARY": ""}, check_rc=False)
        got = [open(os.path.join(ci, f)).read() for f in ("kb/status/commons.json", "kb/it_ai_credential_catalog.json")]
        check("⭐ %s changed by a person since the pin: the status file and its catalog read %s"
              % (who, "the rebuilt copies" if path else "their pinned copies"),
              r.returncode == 0 and got == (["c2", "k2"] if path else ["c1", "k1"]), (got, r.stdout))

# S880 (2026-12-28, #5657, runs 52275461674 and 52281077025): the census job writes these six in one commit, and a
# checkpoint's pull request edits the status file. The pin put the census back beside the newer headline, then the
# history back beside the newer census, and each time a Commons test read two counts. All six are held, or none is.
STATUS = "kb/status/program-requirements.json"
CENSUS_SET = ("kb/status/harvest_gap_census.json", "kb/status/harvest_gap_census.md", STATUS, "kb/status/commons_history.json",
              "kb/status/collected_first_listed.json", "kb/status/commons_data.json")
for name, edit, want in (
        ("a pull request that leaves the status file alone reads the six census files as held at the pin", ("note.md", "2"), {}),
        ("⭐ a checkpoint that edits the status file reads the six as its census wrote them: none goes back alone",
         (STATUS, "2, next step"), {f: "2, next step" if f == STATUS else "2" for f in CENSUS_SET})):
    with tempfile.TemporaryDirectory() as t:
        sh("git init -q --bare origin.git && git clone -q origin.git w", t, check_rc=False)
        w = os.path.join(t, "w")
        sh("git checkout -q -b main && mkdir -p kb/status", w)

        def put(who, *pairs):
            for f, v in pairs:
                open(os.path.join(w, f), "w").write(v)
            commit(w, who, "step")

        put("samueltlee", ("note.md", "1"), *((f, "1") for f in CENSUS_SET))
        sh("git push -q origin main && git push -q origin main:refs/tags/ci-pin-status-green", w)
        put("github-actions[bot]", *((f, "2") for f in CENSUS_SET))
        sh("git push -q origin main && git checkout -q -b pr", w)
        put("samueltlee", edit)
        sh("git checkout -q --detach main && git -c user.name=g -c user.email=x@y merge -q --no-ff pr -m merge "
           "&& git push -q origin HEAD:refs/pull/1/merge", w)
        sh("git clone -q --depth=1 file://%s/origin.git ci && cd ci && git fetch -q --depth=1 origin refs/pull/1/merge "
           "&& git checkout -q --detach FETCH_HEAD" % t, t, check_rc=False)
        ci = os.path.join(t, "ci")
        r = sh("bash " + SCRIPT, ci, {"GITHUB_EVENT_NAME": "pull_request", "GITHUB_STEP_SUMMARY": ""}, check_rc=False)
        got = {f: open(os.path.join(ci, f)).read() for f in CENSUS_SET}
        check(name, r.returncode == 0 and got == (want or dict.fromkeys(CENSUS_SET, "1")), (got, r.stdout + r.stderr))
# The job's other files stay out, each for the reason the script gives. A file the job commits later is placed on purpose.
STAYS_OUT = {"kb/status/commons_data_programs", "kb/status/harvest_heading_agreement.json", "kb/status/harvest_heading_agreement.md",
             "kb/reference/model_spend_daily.json"}
job = open(os.path.join(ROOT, ".github", "workflows", "harvest-gap-census.yml")).read()
commits = set(re.findall(r"kb/[\w./-]+\w", job[job.index("git add kb/status/harvest_gap_census.json"):]))
check("every file the census job commits is in that set, or stays out for a reason the script gives",
      set(CENSUS_SET) <= commits and commits - set(CENSUS_SET) == STAYS_OUT, sorted(commits ^ (set(CENSUS_SET) | STAYS_OUT)))

# 2026-12-28 (run 52205644167): a person changed one line of the innovation showcase, the daily build moved its figures,
# and the pin put the figures back beside the newer page, so its fresh-build check went red on main. A page that matched
# its builder is built again from the held figures; one a person left out of step is never built for them, so its own test
# still fails. A small builder stands in for the real one: the page is the words file beside the figures file.
MAKE, PAGE, WORDS, FIGURES = ("scripts/innovation_showcase/build.py", "library/cpl-innovation-showcase/index.html", "words.txt",
                              "live_metrics.json")
STAND_IN = """import sys
words, figures = open("words.txt").read(), open("live_metrics.json").read()
if words == "needs f2" and figures != "f2":
    sys.exit("no such figure")
fresh = words + ", " + figures
if "--check" in sys.argv:
    sys.exit(0 if open("%s").read() == fresh else 1)
open("%s", "w").write(fresh)
""" % (PAGE, PAGE)
BOT, PERSON = "github-actions[bot]", "samueltlee"
for name, steps, want in (
        ("no person touched the page: it reads its pinned copy beside its figures",
         ((BOT, {FIGURES: "f2", PAGE: "w1, f2"}),), "w1, f1"),
        ("⭐ a person changed the page, then the daily build moved its figures: it keeps the person's words, with the held figures",
         ((PERSON, {WORDS: "w2", PAGE: "w2, f1"}), (BOT, {FIGURES: "f2", PAGE: "w2, f2"})), "w2, f1"),
        ("⭐ a person changed the words only and the daily build built the page: the same",
         ((PERSON, {WORDS: "w2"}), (BOT, {FIGURES: "f2", PAGE: "w2, f2"})), "w2, f1"),
        ("⭐ a page changed by hand, out of step with its builder, stays as the person left it, so its test fails",
         ((BOT, {FIGURES: "f2", PAGE: "w1, f2"}), (PERSON, {PAGE: "typed, f2"})), "typed, f2"),
        ("a builder that cannot read the held figures leaves the page as checked out",
         ((BOT, {FIGURES: "f2", PAGE: "w1, f2"}), (PERSON, {WORDS: "needs f2", PAGE: "needs f2, f2"})), "needs f2, f2")):
    with tempfile.TemporaryDirectory() as t:
        sh("git init -q --bare origin.git && git clone -q origin.git w", t, check_rc=False)
        w = os.path.join(t, "w")
        sh("git checkout -q -b main && mkdir -p scripts/innovation_showcase library/cpl-innovation-showcase", w)
        for i, (who, files) in enumerate((("samueltlee", {MAKE: STAND_IN, WORDS: "w1", FIGURES: "f1", PAGE: "w1, f1"}),) + steps):
            for f, v in files.items():
                open(os.path.join(w, f), "w").write(v)
            commit(w, who, "step %d" % i)
            if not i:
                sh("git push -q origin main && git push -q origin main:refs/tags/ci-pin-status-green", w)
        sh("git push -q origin main && git clone -q --depth=1 -b main file://%s/origin.git ../ci" % t, w, check_rc=False)
        ci = os.path.join(t, "ci")
        r = sh("bash " + SCRIPT, ci, {"GITHUB_EVENT_NAME": "push", "GITHUB_STEP_SUMMARY": ""}, check_rc=False)
        got = [open(os.path.join(ci, f)).read() for f in (PAGE, FIGURES)]
        check(name, r.returncode == 0 and got == [want, "f1"], (got, r.stdout + r.stderr))
builders = re.search(r"^PAGE_BUILDERS='([^']+)'", open(SCRIPT).read(), re.M).group(1).split()
check("every page builder the pin runs exists and takes --check, so a rename cannot switch this off unseen",
      MAKE in builders and all(os.path.isfile(os.path.join(ROOT, b)) and "--check" in open(os.path.join(ROOT, b)).read() for b in builders),
      builders)

js = open(os.path.join(ROOT, ".github", "workflows", "js-tests.yml")).read()
live_wf = open(os.path.join(ROOT, ".github", "workflows", "live-data-checks.yml")).read()
uses = [m.start() for m in re.finditer(r"scripts/pin_status_data\.sh", js)]
suite_at, lints_at = js.index("\n  suite:\n"), js.index("\n  lints:\n")
check("js-tests.yml runs the pin in the suite job only, and a failure there never fails the shard",
      len(uses) == 1 and suite_at < uses[0] < lints_at and "bash scripts/pin_status_data.sh || true" in js)
sparse = lambda s, at: s[s.index("sparse-checkout: |", at):s.index("- uses: actions/setup-node", s.index("sparse-checkout: |", at))]  # noqa: E731
check("a pull request labeled live-data reads the live data (the fix for a test that expects new data can pass)",
      "contains(github.event.pull_request.labels.*.name, 'live-data') && '1' || ''" in js[suite_at:lints_at]
      and "CPL_LIVE_DATA:" in js[suite_at:lints_at])
check("the live suite checks out exactly what the PR suite does",
      sparse(js, suite_at) == sparse(live_wf, live_wf.index("\n  suite:\n")))
check("the live check moves the pin only after every shard passed",
      "if: needs.suite.result == 'success'" in live_wf and "refs/tags/ci-pin-status-green" in live_wf)
watch = open(os.path.join(ROOT, ".github", "workflows", "workflow-failure-watch.yml")).read()
check("the Workflow failure watch raises an issue when the live check fails", '- "Live data checks"' in watch)
merge = open(os.path.join(ROOT, "scripts", "cobix_merge.py")).read()
check("a red live check never gates a merge (cobix_merge reads js-tests.yml for a red main)",
      "workflows/js-tests.yml/runs" in merge and "live-data-checks" not in merge)

print("pin_status_data_test.py: %d/%d checks passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
