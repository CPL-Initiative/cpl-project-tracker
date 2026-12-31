#!/usr/bin/env python3
"""The fast set's selection and the main-only-merge check (S759, 2026-12-01).

Guards: a harness or CI change runs the full set; a code file selects the tests that read it; a data-only PR under
kb/ is data_only and a shared folder (kb/status, kb/receipts, ...) does not pull in every test that names it; a test
file that changed is itself selected; and two heads carry the same change only when their own files match blob for
blob (a merge of main that touched the PR's file, a capped compare or a failed one never counts as the same).
"""
import os
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "scripts"))
import ci_fast_select as S  # noqa: E402
import pr_change_same as P  # noqa: E402

results = []


def check(name, ok, extra=""):
    results.append(bool(ok))
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  " + str(extra)))


with tempfile.TemporaryDirectory() as root:
    os.makedirs(os.path.join(root, "tests"))
    files = {
        "tests/a_reads_widget.test.js": 'fs.readFileSync("commons_front.js")',
        "tests/b_imports_loader_test.py": "import _course_outcomes_load as L",
        "tests/c_reads_status_test.py": 'open("kb/status/local_subject_titles.json")',
        "tests/d_globs_outcomes_test.py": 'glob("kb/course_outcomes/rccd/read_*.json")',
        "tests/e_unrelated.test.js": "nothing here",
        "tests/_helper.py": "commons_front.js",
    }
    for p, t in files.items():
        open(os.path.join(root, p), "w").write(t)
    sel = lambda paths: S.select(paths, root)  # noqa: E731
    check("the harness or CI reaches every test: full", S.mode(["tests/run.js"]) == "full"
          and S.mode(["tests/lib/shard.js"]) == "full" and S.mode(["package.json"]) == "full"
          and S.mode(["scripts/check_generated.sh"]) == "full" and sel(["kb/x.json", "package-lock.json"])["mode"] == "full")
    check("an empty diff reads full (it could not be measured)", S.mode([]) == "full" and sel([])["mode"] == "full")
    r = sel(["commons_front.js"])
    check("a code file selects the tests that read it, and no helper or unrelated test",
          r["mode"] == "fast" and r["js"] == ["tests/a_reads_widget.test.js"] and r["py"] == [] and not r["data_only"], r)
    r = sel(["kb/_course_outcomes_load.py"])
    check("a kb module selects the tests that import it by name", r["py"] == ["tests/b_imports_loader_test.py"], r)
    r = sel(["kb/receipts/x_2026-12-01.json", "kb/migrations/y_receipt.json"])
    check("a receipts-only PR is data_only and selects nothing (the data checks run beside it)",
          r["mode"] == "fast" and r["data_only"] and r["py"] == [] and r["js"] == [], r)
    r = sel(["kb/status/held_subject_codes.json"])
    check("a shared folder is never matched by folder, only by the file's own path", r["py"] == [], r)
    r = sel(["kb/status/local_subject_titles.json"])
    check("a status file selects the test that reads it by path", r["py"] == ["tests/c_reads_status_test.py"], r)
    r = sel(["kb/course_outcomes/rccd/read_123_p1of1.json"])
    check("a record folder selects the test that globs it", r["py"] == ["tests/d_globs_outcomes_test.py"] and r["data_only"], r)
    # Friction #5445: a data file a builder reads selects the test that imports that builder, not only tests naming it.
    os.makedirs(os.path.join(root, "kb"), exist_ok=True)
    open(os.path.join(root, "kb", "_build_payload_x.py"), "w").write('open("kb/crosswalk_x.json")')
    open(os.path.join(root, "kb", "_apply_other_x.py"), "w").write('open("kb/crosswalk_x.json")')
    open(os.path.join(root, "tests", "f_payload_fresh_test.py"), "w").write("import _build_payload_x as B")
    open(os.path.join(root, "tests", "g_apply_test.py"), "w").write("import _apply_other_x as A")
    r = sel(["kb/crosswalk_x.json"])
    check("a data file a kb builder reads selects the test that imports the builder (one hop, builders only)",
          "tests/f_payload_fresh_test.py" in r["py"] and "tests/g_apply_test.py" not in r["py"] and r["data_only"], r)
    for f in ("kb/_build_payload_x.py", "kb/_apply_other_x.py", "tests/f_payload_fresh_test.py", "tests/g_apply_test.py"):
        os.remove(os.path.join(root, f))
    # S881 (2026-12-31): #5958 added a row to the hunt seeds; its fast set skipped the page test of the built list.
    seeds, built = "kb/reference/area_hunt_seeds.json", "kb/status/collect_hunts.json"
    open(os.path.join(root, "tests", "h_hunts_page.test.js"), "w").write('read("%s")' % built)
    open(os.path.join(root, "tests", "i_hunt_seeds_test.py"), "w").write('open("%s")' % seeds)
    r = sel([seeds])
    check("a change to the hunt seeds selects the tests that read the list built from them",
          S.BUILT_FROM.get(seeds) == built and "tests/h_hunts_page.test.js" in r["js"], r)
    for f in ("h_hunts_page.test.js", "i_hunt_seeds_test.py"):
        os.remove(os.path.join(root, "tests", f))
    r = sel(["tests/e_unrelated.test.js"])
    check("a changed test file is itself selected", r["js"] == ["tests/e_unrelated.test.js"], r)
    # S836n (2026-12-18): #5049 added a test file no pull-request step named; its fast set passed and main went red.
    r = sel(["tests/new_unlisted_test.py"])
    check("with no census in the tree, a changed test file selects only what exists", r["py"] == [] and r["js"] == [], r)
    open(os.path.join(root, "tests/every_test_runs_test.py"), "w").write("the census")
    open(os.path.join(root, "tests/new_unlisted_test.py"), "w").write("a new test")
    r = sel(["tests/new_unlisted_test.py"])
    check("a test file added under tests/ also runs the census of test files",
          r["py"] == ["tests/every_test_runs_test.py", "tests/new_unlisted_test.py"], r)
    r = sel(["tests/gone_test.py"])
    check("a test file deleted under tests/ runs the census too (its UNRUN line would go stale)",
          r["py"] == ["tests/every_test_runs_test.py"], r)
    r = sel(["tests/_helper.py"])
    check("a helper changed under tests/ runs the census", "tests/every_test_runs_test.py" in r["py"], r)
    r = sel(["tests/fixtures/x.json", "commons_front.js"])
    check("a fixture in a subfolder, or a file outside tests/, does not add the census",
          "tests/every_test_runs_test.py" not in r["py"], r)
    # S880 (2026-12-29): #5714 added a kb/ file with no line in the Pages list; its fast set passed and main went red.
    r = sel(["kb/a_new_file.json"])
    check("with no Pages list test in the tree, a new kb/ file selects only what exists", r["js"] == [], r)
    open(os.path.join(root, "tests/pages_allowlist.test.js"), "w").write("reads every tracked file")
    for f in ("kb/a_new_file.json", "commons_front.js", "docs/reference/a_new_page.md", "library/adopt/a_new_one.json"):
        r = sel([f])
        check("the Pages list is checked on every pull request: " + f,
              r["mode"] == "fast" and "tests/pages_allowlist.test.js" in r["js"], r)
    os.remove(os.path.join(root, "tests/pages_allowlist.test.js"))
    os.remove(os.path.join(root, "tests/every_test_runs_test.py"))
    os.remove(os.path.join(root, "tests/new_unlisted_test.py"))
    check("a workflow, the merge or carry script, or a migration's SQL runs full",
          all(S.mode([p]) == "full" for p in (".github/workflows/supabase-migrate.yml", ".github/pages_allowlist.txt",
                                                "scripts/pr_change_same.py", "scripts/cobix_merge.py",
                                                "kb/migrations/2026-12-01_x.sql", "kb/migrations/x_rollback.sql")))
    check("a migration's receipt JSON stays data", S.mode(["kb/migrations/x_receipt.json"]) == "fast")
    open(os.path.join(root, "tests/f_guard_sql_proof.py"), "w").write("kb/curation_thing.json")
    r = sel(["kb/curation_thing.json"])
    check("a *_sql_proof.py guard is selected like a test", r["py"] == ["tests/f_guard_sql_proof.py"], r)
    r = sel(["kb/status/queue_status.json"])
    check("a status or reference file no test names by path runs full (read indirectly)", r["mode"] == "full", r)
    r = sel(["kb/status/local_subject_titles.json", "kb/receipts/z.json"])
    check("a status file a selected test names by path stays fast", r["mode"] == "fast", r)

F = lambda *t: [{"filename": a, "status": b, "sha": c} for a, b, c in t]  # noqa: E731
mine = F(("kb/x.py", "modified", "1" * 40), ("tests/x_test.py", "added", "2" * 40))
check("same change: the same files, statuses and blobs", P.same(mine, list(reversed(mine))))
check("different: a merge of main that touched the PR's own file changes its blob",
      not P.same(mine, F(("kb/x.py", "modified", "3" * 40), ("tests/x_test.py", "added", "2" * 40))))
check("different: a file added or dropped", not P.same(mine, mine[:1]))
ren = lambda src: [{"filename": "B", "previous_filename": src, "status": "renamed", "sha": "4" * 40}]  # noqa: E731
check("different: B renamed from A against B renamed from C (COBIx on #4043, finding 7)", not P.same(ren("A"), ren("C")))
check("different: a failed compare or one at the API's 300-file cap",
      not P.same(None, mine) and not P.same(mine, None) and not P.same(F(*[("f%d" % i, "added", "a" * 40) for i in range(300)]) , F(*[("f%d" % i, "added", "a" * 40) for i in range(300)])))
check("different: an empty change", not P.same([], []))

print("ci_fast_select_test.py: %d/%d checks passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
