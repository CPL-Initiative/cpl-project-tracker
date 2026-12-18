#!/usr/bin/env python3
"""A capture names each listed page that did not answer (S831).

College of San Mateo's free captures of Dec 13 and Dec 17, 2026 (run 50018928959) each answered 241 of
277 listed pages and filed the two counts alone, so nobody could tell a dead link from a slow page and
three programs with text waited behind pages no file named
(hunt-programs-san-mateo-unanswered-pages-carry-no-status-s830). The failure this guards: a page that
does not answer leaving the capture with no address and no status.
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_requirements_college as C  # noqa: E402

failures, checks = [], [0]


def check(cond, msg):
    checks[0] += 1
    if not cond:
        failures.append(msg)


# One page: its address, the reader's access word and the server's status.
row = C.unanswered_page("https://catalog.example.edu/current/a.php", {"access": "http_error", "status": 404})
check(row == {"url": "https://catalog.example.edu/current/a.php", "access": "http_error", "status": 404},
      "a 404 page files its address, access and status: %r" % row)

# A redirect files where it ended; an error keeps its first line, shortened.
row = C.unanswered_page("https://x.edu/a", {"access": "timeout", "status": None, "final_url": "https://x.edu/b",
                                            "error": "Timeout 30000ms exceeded\ncall log: ..." + "x" * 400})
check(row["final_url"] == "https://x.edu/b" and row["error"] == "Timeout 30000ms exceeded" and row["status"] is None,
      "a timed-out redirect files its final address and the error's first line: %r" % row)
check("final_url" not in C.unanswered_page("https://x.edu/a", {"access": "blocked", "final_url": "https://x.edu/a"}),
      "a page that ended where it started files no second address")

# A reader that returned nothing still leaves a named row, never a silent skip.
row = C.unanswered_page("https://x.edu/c", {})
check(row == {"url": "https://x.edu/c", "access": "no_answer", "status": None},
      "an empty answer files as no_answer: %r" % row)
check(C.unanswered_page("https://x.edu/c", None)["access"] == "no_answer", "a None answer files as no_answer")

# The account: the count, a tally that covers every page, and a capped list of addresses.
rows = ([C.unanswered_page("https://x.edu/p%d" % i, {"access": "http_error", "status": 404}) for i in range(30)]
        + [C.unanswered_page("https://x.edu/t%d" % i, {"access": "timeout"}) for i in range(6)])
acct = C.unanswered_account(rows)
check(acct["pages_unanswered"] == 36, "36 unanswered pages count 36")
check(acct["pages_unanswered_by_status"] == {"http_error 404": 30, "timeout no status": 6},
      "the tally names each access and status, largest first: %r" % acct["pages_unanswered_by_status"])
check(list(acct["pages_unanswered_by_status"])[0] == "http_error 404", "the largest group leads the tally")
check(len(acct["pages_unanswered_list"]) == 36 and acct["pages_unanswered_list"][0]["url"] == "https://x.edu/p0",
      "every address is filed, in the order read")

many = [C.unanswered_page("https://x.edu/%d" % i, {"access": "http_error", "status": 503}) for i in range(250)]
acct = C.unanswered_account(many)
check(acct["pages_unanswered"] == 250 and sum(acct["pages_unanswered_by_status"].values()) == 250,
      "past the cap the count and the tally still cover every page")
check(len(acct["pages_unanswered_list"]) == C.UNANSWERED_KEPT, "the address list stops at UNANSWERED_KEPT")

# A whole capture files zero and empties, so a reader can tell 'none' from 'not recorded'.
check(C.unanswered_account([]) == {"pages_unanswered": 0, "pages_unanswered_by_status": {},
                                   "pages_unanswered_list": []},
      "a capture that answered every page files 0 and two empty values")

# The account changes neither count the wave's verify and the stage step compare.
check(not any(k.startswith("pages_unanswered") for k in C.STAGE_SAME),
      "the unanswered account is not among the keys a staged read must match")
report = {"pages_read": 241, "listing_failed": 0}
check(C.pages_account(report, "custom_html", 277) == (277, 241, 0), "pages_account still reads 277 listed, 241 answered")

# The capture's page loop files the page before it moves on, and the report takes the account.
src = open(os.path.join(ROOT, "kb", "_program_requirements_college.py")).read()
check(re.search(r'if got\.get\("access"\) != "ok":\n\s+unanswered\.append\(unanswered_page\(u, got\)\)\n\s+continue', src),
      "the page loop files an unanswered page before it continues")
check("report.update(unanswered_account(unanswered))" in src, "the report takes the unanswered account")

if failures:
    print("FAIL: %d" % len(failures))
    for f in failures:
        print("  -", f)
    sys.exit(1)
print("ok: a capture names its unanswered pages (%d checks)" % checks[0])
