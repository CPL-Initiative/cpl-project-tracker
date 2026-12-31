#!/usr/bin/env python3
"""The fast job's Python runner: serial list, split, and the working-tree guard.

Guards: a selected test named on the serial list runs in the serial batch and not in the parallel one; a
serial-list name the selection did not pick is not added; comments and blank lines in the list are ignored;
and a porcelain snapshot that changes is the guard's failure, with the list named in the message.
"""
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import ci_fast_py as R  # noqa: E402

results = []


def check(name, ok, extra=""):
    results.append(bool(ok))
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  " + str(extra)))


with tempfile.TemporaryDirectory() as tmp:
    listing = os.path.join(tmp, "serial.txt")
    open(listing, "w", encoding="utf-8").write(
        "# writers\n"
        "tests/writes_tree_test.py  # swaps a committed file\n"
        "\n"
        "tests/moves_index_test.py\n"
        "tests/writes_tree_test.py\n"
    )
    serial = R.load_serial(listing)
    check("the serial list keeps order, drops comments, blanks and duplicates",
          serial == ["tests/writes_tree_test.py", "tests/moves_index_test.py"], serial)

    selected = [
        "tests/reads_only_test.py",
        "tests/writes_tree_test.py",
        "tests/another_reader_test.py",
        "tests/moves_index_test.py",
    ]
    first, rest = R.split(selected, serial)
    check("selected serial tests run first, in selection order",
          first == ["tests/writes_tree_test.py", "tests/moves_index_test.py"], first)
    check("the parallel batch is every selected test not on the serial list, in selection order",
          rest == ["tests/reads_only_test.py", "tests/another_reader_test.py"], rest)
    first, rest = R.split(["tests/reads_only_test.py"], serial)
    check("a serial-list name the selection did not pick is not added",
          first == [] and rest == ["tests/reads_only_test.py"], (first, rest))
    first, rest = R.split([], serial)
    check("an empty selection stays empty", first == [] and rest == [], (first, rest))

    fast = os.path.join(tmp, "fast.json")
    json.dump({"py": selected, "js": []}, open(fast, "w"))
    import io
    from contextlib import redirect_stdout
    buf = io.StringIO()
    with redirect_stdout(buf):
        rc = R.main([fast, "--root", ROOT, "--serial-list", listing, "--split-only"])
    got = json.loads(buf.getvalue())
    check("--split-only prints the same serial and parallel batches",
          rc == 0 and got["serial"] == ["tests/writes_tree_test.py", "tests/moves_index_test.py"]
          and got["parallel"] == ["tests/reads_only_test.py", "tests/another_reader_test.py"], got)

check("the guard message names the serial list",
      "scripts/ci_fast_py_serial.txt" in R.GUARD_MSG and "parallel" in R.GUARD_MSG, R.GUARD_MSG)

# The guard reads git status --porcelain: a write in a scratch repo changes the snapshot.
with tempfile.TemporaryDirectory() as repo:
    subprocess.run(["git", "init", "-q"], cwd=repo, check=True, capture_output=True)
    subprocess.run(["git", "config", "user.email", "t@t"], cwd=repo, check=True, capture_output=True)
    subprocess.run(["git", "config", "user.name", "t"], cwd=repo, check=True, capture_output=True)
    open(os.path.join(repo, "kept.txt"), "w").write("kept\n")
    subprocess.run(["git", "add", "kept.txt"], cwd=repo, check=True, capture_output=True)
    subprocess.run(["git", "commit", "-qm", "base"], cwd=repo, check=True, capture_output=True)
    before = R.porcelain(repo)
    check("a clean scratch repo has an empty porcelain snapshot", before == "", repr(before))
    open(os.path.join(repo, "kept.txt"), "w").write("changed\n")
    after = R.porcelain(repo)
    check("a write in the working tree changes the porcelain snapshot", after != before and "kept.txt" in after, after)
    subprocess.run(["git", "add", "kept.txt"], cwd=repo, check=True, capture_output=True)
    staged = R.porcelain(repo)
    check("a staged index change also shows in porcelain", staged != before and "kept.txt" in staged, staged)

    # A writer left off the serial list fails the guard after the parallel batch.
    os.makedirs(os.path.join(repo, "tests"))
    os.makedirs(os.path.join(repo, "scripts"))
    open(os.path.join(repo, "scripts", "serial.txt"), "w").write("# none\n")
    open(os.path.join(repo, "tests", "reader_test.py"), "w").write("print('reader')\n")
    open(os.path.join(repo, "tests", "writer_test.py"), "w").write(
        "open('kept.txt','w').write('from writer\\n')\n")
    subprocess.run(["git", "add", "-A"], cwd=repo, check=True, capture_output=True)
    subprocess.run(["git", "commit", "-qm", "tests"], cwd=repo, check=True, capture_output=True)
    fast = os.path.join(repo, "fast.json")
    json.dump({"py": ["tests/reader_test.py", "tests/writer_test.py"]}, open(fast, "w"))
    buf = io.StringIO()
    with redirect_stdout(buf):
        rc = R.main([fast, "--root", repo, "--serial-list", os.path.join(repo, "scripts", "serial.txt"),
                     "--workers", "2"])
    out = buf.getvalue()
    check("a parallel writer left off the serial list fails the tree guard",
          rc == 1 and "scripts/ci_fast_py_serial.txt" in out, out[-400:])
    subprocess.run(["git", "checkout", "--", "."], cwd=repo, check=True, capture_output=True)
    open(os.path.join(repo, "scripts", "serial.txt"), "w").write("tests/writer_test.py  # writes kept.txt\n")
    buf = io.StringIO()
    with redirect_stdout(buf):
        rc = R.main([fast, "--root", repo, "--serial-list", os.path.join(repo, "scripts", "serial.txt"),
                     "--workers", "2"])
    out = buf.getvalue()
    check("the same writer on the serial list runs first and the guard stays clean",
          rc == 0 and "1 serial, 1 parallel" in out, out[-400:])

# The checked-in list exists, names only tests that exist, and every line carries a reason.
real = os.path.join(ROOT, "scripts", "ci_fast_py_serial.txt")
check("the checked-in serial list exists", os.path.isfile(real), real)
if os.path.isfile(real):
    names = R.load_serial(real)
    missing = [n for n in names if not os.path.isfile(os.path.join(ROOT, n))]
    check("every serial-list path is a file in the tree", not missing, missing)
    reasons = []
    for raw in open(real, encoding="utf-8"):
        line = raw.split("#", 1)
        if line[0].strip() and (len(line) < 2 or not line[1].strip()):
            reasons.append(line[0].strip())
    check("every serial-list path carries a reason", not reasons, reasons)
    check("the serial list names the Adult Ed rebuild, which writes the library page",
          "tests/adult_ed_rebuild_test.py" in names, names)
    check("the serial list names the SkyView orbit test, which writes a temp folder under the repo",
          "tests/ccr_universe_orbits_test.py" in names, names)

print("ci_fast_py_test.py: %d/%d checks passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
