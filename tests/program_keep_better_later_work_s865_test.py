#!/usr/bin/env python3
"""Keep-better keeps a filed record a tie would drop, and one a test pins (S865).

WHY. kb/_program_reread_keep_better.py compares stored scores, and a tie kept the re-read. Two hunt rows name what that
lost. hunt-programs-keep-better-tie-drops-later-work: six Clovis re-reads of 2026-12-07 (read 47762680634, #4283) tied
filed records that carried work the scores do not show, a named gap (33493 total_differs, 39539 heading_not_in_text),
course renumbers (33486), a pin (33433) and plan records from runs after the college's first read (33432, 37227);
each was restored by hand. hunt-programs-keep-better-replaces-pinned-record: on 2026-12-08 three PRs went red at the
merge because kept re-reads replaced records tests pin (Los Angeles Mission 44849, Los Angeles Trade-Technical
31280, 31090, 41150, Fullerton 18749 and 36863). The failure this guards: a tie or a better score replacing such a
filed record, and a run that does not say which tests to run before its PR.

  * the self-recall on the committed records: each of Clovis's six is pinned or carries later work, and the pin scan
    finds every one of the second row's examples in the test that names it;
  * a fixture through keep_better: a tie restores a filed record with a named gap, with course renumbers, or from a
    run later than the college's first read, and keeps the re-read when the filed record carries none of them; a
    pinned filed record is restored even beside a better re-read, its why naming the test; a test that names the
    control number and not the college pins nothing; the account and the printout list the tests to run.

Run from repo root: python3 tests/program_keep_better_later_work_s865_test.py
"""
import importlib.util
import json
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_reread_keep_better as K  # noqa: E402

spec = importlib.util.spec_from_file_location("kbt", os.path.join(ROOT, "tests", "program_reread_keep_better_test.py"))
T = importlib.util.module_from_spec(spec)
spec.loader.exec_module(T)

FAILS = []


def check(cond, msg):
    print(("ok  " if cond else "FAIL ") + msg)
    if not cond:
        FAILS.append(msg)


def committed(slug, cn):
    with open(os.path.join(ROOT, "kb", "program_requirements_college", slug, "records", cn + ".json")) as fh:
        return json.load(fh)


def self_recall():
    slug = "clovis_community"
    first = K.first_read(ROOT, "HEAD", "kb/program_requirements_college/" + slug + "/records")
    pins = K.pin_tests(ROOT, "Clovis Community College", slug)
    # Control numbers are written as numbers here, never quoted, so this test pins none of them itself.
    want = {33433: "pin", 33493: "total_differs", 39539: "heading_not_in_text", 33486: "course renumbers",
            33432: "later than the college's first read", 37227: "later than the college's first read"}
    for n, what in want.items():
        cn = str(n)
        rec = committed(slug, cn)
        work = K.later_work(rec, first)
        got = ("pin" if pins.get(cn) else "") + " | " + "; ".join(work)
        check(what in got, "Clovis %s keeps its filed record on a tie (%s): %s" % (cn, what, got))
    check("tests/program_requirements_pins_s703_test.py" in pins.get(str(33433), []),
          "Clovis 33433 is pinned by tests/program_requirements_pins_s703_test.py")
    examples = {("Los Angeles Mission College", "los_angeles_mission"): {44849: "program_piles_s739_persons_test.py"},
                ("Los Angeles Trade-Technical College", "los_angeles_trade_technical"):
                    {31280: "program_piles_s730_lattc_test.py", 31090: "program_piles_s730_lattc_test.py",
                     41150: "program_piles_s740_lattc_test.py"},
                ("Fullerton College", "fullerton"): {18749: "program_piles_s748c_test.py",
                                                     36863: "program_piles_s748c_test.py"}}
    for (college, slug), cns in examples.items():
        p = K.pin_tests(ROOT, college, slug)
        for n, test in cns.items():
            cn = str(n)
            check(("tests/" + test) in p.get(cn, []), "%s %s is pinned by tests/%s (found %s)" % (college, cn, test, p.get(cn)))


def pins_nothing_itself():
    hit = [cn for cn, ts in K.pin_tests(ROOT, "Clovis Community College", "clovis_community").items()
           if "tests/program_keep_better_later_work_s865_test.py" in ts]
    check(not hit, "this test pins no record itself: %s" % hit)
    check(K.name_forms("Los Angeles Trade-Technical College") == ["los angeles trade technical college",
                                                                   "los angeles trade technical"]
          and K.name_forms("Fullerton College") == ["fullerton college"]
          and K.name_forms("Mission College") == ["mission college"],
          "a one-word college keeps College, so Mission College never matches Los Angeles Mission")


def fixture():
    C = {i: str(50000 + i) for i in range(1, 8)}   # numbers, never quoted: this test pins nothing itself
    tie = T.score(False, False, 6, 10, "unequal")
    gaps = dict(tie, gaps=[{"gap": "total_differs", "words": "x"}])
    renum = dict(tie, course_renumbers=[{"from": "BA 1", "to": "BA 10"}])
    filed = {C[1]: gaps, C[2]: renum, C[3]: tie, C[4]: tie, C[5]: tie, C[6]: tie, C[7]: tie}
    reread = {cn: tie for cn in filed}
    reread[C[5]] = reread[C[6]] = T.PASS
    with tempfile.TemporaryDirectory() as tmp:
        T.new_repo(tmp)
        folder = os.path.join(tmp, "kb", "program_requirements_college", "fixture")
        rdir = os.path.join(folder, "records")
        for cn, sc in filed.items():
            # 50003 was filed by a later pass (a plan's run); the rest by the college's first read
            T.write(os.path.join(rdir, cn + ".json"), T.rec(cn, sc, 150 if cn == C[3] else T.OLD), indent=1)
        T.write(os.path.join(folder, "capture.json"), {"run": str(T.OLD)})
        os.makedirs(os.path.join(tmp, "tests"))
        with open(os.path.join(tmp, "tests", "pins_fixture_test.py"), "w") as fh:
            fh.write('COLLEGE = "Fixture College"\nPINNED = {"%s": 3}\n' % C[5])
        with open(os.path.join(tmp, "tests", "other_college_test.py"), "w") as fh:
            fh.write('COLLEGE = "Another College"\nPINNED = {"%s": 3}\n' % C[6])
        T.git(tmp, "add", "-A")
        T.git(tmp, "commit", "-qm", "base")
        T.git(tmp, "tag", "base")
        for cn, sc in reread.items():
            T.write(os.path.join(rdir, cn + ".json"), T.rec(cn, sc, T.NEW, url="https://x.edu/cat.pdf#page=2"))
        T.write(os.path.join(folder, "capture.json"), {"run": str(T.NEW)})
        lines = []
        acct = K.keep_better(folder, "base", str(T.NEW), set(), out=lines.append)
        got = {r["control_number"]: r for r in acct["runs"][str(T.NEW)]["programs"]}
        check(got[C[1]]["outcome"] == "restored" and "total_differs" in got[C[1]]["why"],
              "a tie restores a filed record with a named gap: " + got[C[1]]["why"])
        check(got[C[2]]["outcome"] == "restored" and "course renumbers" in got[C[2]]["why"],
              "a tie restores a filed record with course renumbers")
        check(got[C[3]]["outcome"] == "restored" and "run 150, later than the college's first read 111" in got[C[3]]["why"],
              "a tie restores a filed record from a run later than the first read: " + got[C[3]]["why"])
        check(got[C[4]]["outcome"] == "kept" and got[C[4]]["why"] == K.TIE,
              "a tie with nothing later on the filed record keeps the re-read")
        check(got[C[5]]["outcome"] == "restored" and got[C[5]].get("pinned_by") == ["tests/pins_fixture_test.py"],
              "a pinned filed record is restored beside a better re-read, its why naming the test")
        check(got[C[6]]["outcome"] == "kept", "a test naming the control number but another college pins nothing")
        with open(os.path.join(rdir, C[5] + ".json"), "rb") as fh:
            base = subprocess.run(["git", "show", "base:kb/program_requirements_college/fixture/records/" + C[5] + ".json"],
                                  cwd=tmp, capture_output=True).stdout
            check(fh.read() == base, "the pinned record is the base's, byte for byte")
        check(acct["tests_to_run"] == ["tests/pins_fixture_test.py"], "the account lists the tests to run")
        check(any(l == "tests to run before the PR: tests/pins_fixture_test.py" for l in lines), "the printout names them")
        c = acct["counts"]
        check(c["restored_pinned"] == 1 and c["restored_later_work"] == 3, "counts: %r" % {k: c[k] for k in ("restored_pinned", "restored_later_work")})


def main():
    self_recall()
    pins_nothing_itself()
    fixture()
    print("%d checks failed" % len(FAILS) if FAILS else "all checks pass")
    return 1 if FAILS else 0


if __name__ == "__main__":
    sys.exit(main())
