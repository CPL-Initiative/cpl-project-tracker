#!/usr/bin/env python3
"""The nightly issuer link check's slice, manners and counts (kb/_check_credential_links.py; Sam, 2026-12-16).

The check moved from a hand run to a nightly runner job, a slice a night. Each test guards a way that goes wrong:

1. THE LIST NEVER ROTATES. A capped run that always takes the same URLs never reaches the rest. Pinned: a 404
   waiting for its second check goes first, then a URL never checked, then the oldest check; a URL checked today
   is not asked twice; three nights of a capped run reach every URL.
2. A URL IS LEFT WITH NO COUNT. Pinned: every URL outside tonight's slice is counted under a reason, and
   checked + left always equals the list (Collection rules: nothing drops silently).
3b. A RUN THAT CANNOT SEE THE WEB MARKS THE LIST BROKEN. From this sandbox every host answered NXDOMAIN (first
   trial, 2026-12-16: 12 of 12 "broken"). Pinned: a run whose resolver cannot find a well-known host, or with over
   15% NXDOMAIN, or over 10% proxy refusals, writes nothing.
3. A FAILING LINK LEAVES THE FILE. Pinned: a run that checks a slice keeps every other URL's record; a broken
   or unverified record stays with its status and date; only a URL the catalog dropped leaves, and it is counted.
4. A HOST IS HAMMERED. Pinned: one request at a time for a host with the delay between each, and a host that
   fails to connect three times in a row is left alone, its remaining URLs counted.
5. HEAD HIDES A GOOD PAGE, OR GET IS SENT FOR NOTHING. Pinned against a local server: a 2xx HEAD sends no GET;
   a 405 or 404 HEAD is asked again with GET; redirects are followed; a loop is a loop.
6. THE WORKFLOW DRIFTS. Pinned: it runs nightly off the dashboard's rungs, on a runner, caps the run, stages
   only the results file, and the failure watch lists it.

  python3 tests/credential_link_check_test.py
"""
import http.server
import json
import os
import re
import sys
import threading
import unittest

os.environ["no_proxy"] = os.environ["NO_PROXY"] = "127.0.0.1,localhost"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _check_credential_links as lc  # noqa: E402

T = "2026-12-17"


def urls(host, n):
    return ["https://%s/p%02d" % (host, i) for i in range(n)]


class Slice(unittest.TestCase):
    def test_order_waiting_404_then_never_then_oldest(self):
        us = ["https://a.org/old", "https://a.org/never", "https://a.org/wait", "https://a.org/today",
              "https://a.org/first404today", "https://a.org/older"]
        prior = {us[0]: {"status": "ok", "checked_on": "2026-12-10"},
                 us[2]: {"status": "unverified", "checked_on": "2026-12-16", "first_404_on": "2026-12-16"},
                 us[3]: {"status": "ok", "checked_on": T},
                 us[4]: {"status": "unverified", "checked_on": T, "first_404_on": T},
                 us[5]: {"status": "broken", "checked_on": "2026-12-05", "first_404_on": "2026-12-04"}}
        chosen, skips = lc.select(us, prior, T)
        self.assertEqual(chosen, [us[2], us[1], us[5], us[0]])
        self.assertEqual(skips, {lc.SKIP_TODAY: 2})

    def test_caps_count_every_url_left(self):
        us = urls("big.org", 10) + urls("small.org", 3)
        chosen, skips = lc.select(us, {}, T, max_urls=6, max_per_host=4)
        self.assertEqual(len(chosen), 6)
        self.assertEqual(sum(1 for u in chosen if "big.org" in u), 4)
        self.assertEqual(skips[lc.SKIP_HOST_CAP], 6)
        self.assertEqual(skips[lc.SKIP_RUN_CAP], 1)
        self.assertEqual(len(chosen) + sum(skips.values()), len(us))

    def test_no_cap_takes_all(self):
        us = urls("a.org", 5)
        self.assertEqual(lc.select(us, {}, T), (us, {}))

    def test_capped_nights_reach_every_url(self):
        us = urls("a.org", 7) + urls("b.org", 5)
        prior, seen = {}, set()
        for night in ("2026-12-17", "2026-12-18", "2026-12-19"):
            chosen, skips = lc.select(us, prior, night, max_urls=4, max_per_host=3)
            self.assertEqual(len(chosen) + sum(skips.values()), len(us))
            self.assertFalse(seen & set(chosen), "a URL was asked again before the rest were reached")
            seen |= set(chosen)
            prior.update({u: {"status": "ok", "checked_on": night} for u in chosen})
        self.assertEqual(seen, set(us))


class Host(unittest.TestCase):
    def test_one_at_a_time_with_the_delay(self):
        us, log = urls("a.org", 3), []
        out, skips = lc.check_host(us, T, {}, delay=2.0, sleep=lambda s: log.append(("sleep", s)),
                                   checker=lambda u, *_: log.append(("ask", u)) or {"status": "ok", "http": 200})
        self.assertEqual(log, [("ask", us[0]), ("sleep", 2.0), ("ask", us[1]), ("sleep", 2.0), ("ask", us[2])])
        self.assertEqual((len(out), skips), (3, {}))

    def test_three_connect_failures_stop_the_host(self):
        us = urls("dead.org", 8)
        out, skips = lc.check_host(us, T, {}, sleep=lambda s: None,
                                   checker=lambda *_: {"status": "unverified", "http": "timeout"})
        self.assertEqual(len(out), lc.HOST_FAIL_STOP)
        self.assertEqual(skips, {lc.SKIP_HOST_STOPPED: 5})
        self.assertTrue(all(r["status"] == "unverified" for r in out.values()))

    def test_a_403_is_an_answer_not_a_dead_host(self):
        us = urls("guarded.org", 6)
        out, skips = lc.check_host(us, T, {}, sleep=lambda s: None,
                                   checker=lambda *_: {"status": "unverified", "http": 403})
        self.assertEqual((len(out), skips), (6, {}))

    def test_the_time_limit_counts_what_it_leaves(self):
        us, ticks = urls("a.org", 5), iter([0, 0, 100, 100, 100])
        out, skips = lc.check_host(us, T, {}, sleep=lambda s: None, deadline=50, clock=lambda: next(ticks),
                                   checker=lambda *_: {"status": "ok", "http": 200})
        self.assertEqual((len(out), skips), (2, {lc.SKIP_DEADLINE: 3}))


class File(unittest.TestCase):
    def test_a_failing_link_keeps_its_line(self):
        us = ["https://a.org/ok", "https://a.org/broken", "https://a.org/403", "https://a.org/never"]
        prior = {us[1]: {"status": "broken", "http": 404, "checked_on": "2026-12-10", "first_404_on": "2026-12-09"},
                 us[2]: {"status": "unverified", "http": 403, "checked_on": "2026-12-10"},
                 "https://gone.org/x": {"status": "ok", "http": 200, "checked_on": "2026-12-10"}}
        new = {us[0]: {"status": "ok", "http": 200, "checked_on": T}}
        checks, left = lc.merge(us, prior, new)
        self.assertEqual(left, 1)
        self.assertEqual(list(checks), [us[2], us[1], us[0]])
        self.assertEqual(checks[us[1]], prior[us[1]])
        self.assertEqual(checks[us[2]]["checked_on"], "2026-12-10")
        stats, run = lc.summarize(us, checks, new, {lc.SKIP_RUN_CAP: 3}, left)
        self.assertEqual(stats, {"urls": 4, "ok": 1, "broken": 1, "unverified": 1, "never_checked": 1,
                                 "proxy_refused": 0})
        self.assertEqual(stats["ok"] + stats["broken"] + stats["unverified"] + stats["never_checked"], stats["urls"])
        self.assertEqual(run["checked"], 1)
        self.assertEqual(run["left_for_a_later_night"], {lc.SKIP_RUN_CAP: 3})
        self.assertEqual(run["left_the_catalog"], 1)

    def test_run_counts_name_each_answer(self):
        new = {"https://a.org/1": {"status": "unverified", "http": 403}, "https://a.org/2": {"status": "ok", "http": 200},
               "https://a.org/3": {"status": "unverified", "http": 403},
               "https://a.org/4": {"status": "broken", "http": "NXDOMAIN"}}
        _stats, run = lc.summarize(list(new), dict(new), new, {}, 0)
        self.assertEqual(run["not_ok_by_answer"], {"403": 2, "NXDOMAIN": 1, "ok": 1})
        self.assertEqual((run["ok"], run["broken"], run["unverified"]), (1, 1, 2))

    def test_dump_is_json_one_url_a_line(self):
        doc = {"_about": "x", "_checked_on": T, "_stats": {"urls": 2},
               "checks": {"https://a.org/1": {"status": "ok", "http": 200, "final_url": "https://a.org/1"},
                          "https://a.org/\"q\"": {"status": "broken", "note": "malformed URL"}}}
        text = lc.dump(doc)
        self.assertEqual(json.loads(text), doc)
        self.assertEqual(sum(1 for line in text.splitlines() if line.startswith('  "https://')), 2)
        self.assertEqual(json.loads(lc.dump({"_about": "x", "checks": {}})), {"_about": "x", "checks": {}})

    def test_a_blind_run_writes_nothing(self):
        ok = {"https://a.org/%d" % i: {"status": "ok", "http": 200} for i in range(8)}
        self.assertIsNone(lc.refuse_to_write({}))
        self.assertIsNone(lc.refuse_to_write({**ok, "https://x.org/": {"status": "broken", "http": "NXDOMAIN"}}))
        self.assertIn("resolver cannot find", lc.refuse_to_write(ok, resolver_ok=False))
        self.assertIn("resolver cannot find", lc.refuse_to_write(ok, resolver_ok=None))
        nx = {"https://n%d.org/" % i: {"status": "broken", "http": "NXDOMAIN"} for i in range(2)}
        self.assertIn("NXDOMAIN share", lc.refuse_to_write({**ok, **nx}))
        refused = {"https://r%d.org/" % i: {"status": "unverified", "http": "proxy-refused"} for i in range(2)}
        self.assertIn("proxy-refused share", lc.refuse_to_write({**ok, **refused}))

    def test_the_committed_file_reads(self):
        d = json.load(open(os.path.join(ROOT, "kb", "reference", "credential_link_checks.json"), encoding="utf-8"))
        self.assertIsInstance(d.get("checks"), dict)


class _Site(http.server.BaseHTTPRequestHandler):
    log = []

    def _answer(self):
        type(self).log.append((self.command, self.path))
        head = self.command == "HEAD"
        if self.path == "/ok":
            code, loc = 200, None
        elif self.path == "/no-head":
            code, loc = (405 if head else 200), None
        elif self.path == "/head-404":
            code, loc = (404 if head else 200), None
        elif self.path == "/gone":
            code, loc = 404, None
        elif self.path == "/moved":
            code, loc = 301, "/ok"
        elif self.path == "/loop":
            code, loc = 302, "/loop"
        else:
            code, loc = 500, None
        self.send_response(code)
        if loc:
            self.send_header("Location", loc)
        body = b"" if head or loc else b"<title>page</title>"
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    do_HEAD = do_GET = _answer

    def log_message(self, *a):
        pass


class HeadThenGet(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _Site)
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()
        cls.base = "http://127.0.0.1:%d" % cls.srv.server_address[1]

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()
        cls.srv.server_close()

    def ask(self, path):
        _Site.log.clear()
        return lc.fetch(self.base + path), list(_Site.log)

    def test_a_2xx_head_sends_no_get(self):
        (http, final, _body, loop), log = self.ask("/ok")
        self.assertEqual((http, final, loop, log), (200, self.base + "/ok", False, [("HEAD", "/ok")]))

    def test_a_refused_head_is_asked_again_with_get(self):
        for path in ("/no-head", "/head-404"):
            (http, _final, body, _loop), log = self.ask(path)
            self.assertEqual((http, log), (200, [("HEAD", path), ("GET", path)]))
            self.assertIn("page", body)

    def test_a_404_is_a_404_after_get(self):
        (http, _final, _body, _loop), log = self.ask("/gone")
        self.assertEqual((http, log), (404, [("HEAD", "/gone"), ("GET", "/gone")]))

    def test_redirects_are_followed_and_a_loop_is_a_loop(self):
        (http, final, _body, loop), log = self.ask("/moved")
        self.assertEqual((http, final, loop), (200, self.base + "/ok", False))
        self.assertEqual(log, [("HEAD", "/moved"), ("HEAD", "/ok")])
        (_http, _final, _body, loop), _log = self.ask("/loop")
        self.assertTrue(loop)

    def test_the_request_names_no_person(self):
        self.assertNotRegex(lc.UA, r"@|mailto|https?://")

    def test_check_classifies_the_live_answers(self):
        self.assertEqual(lc.check(self.base + "/ok", T, None)["status"], "ok")
        first = lc.check(self.base + "/gone", T, None)
        self.assertEqual((first["status"], first["first_404_on"]), ("unverified", T))
        self.assertEqual(lc.check(self.base + "/gone", T, {"first_404_on": "2026-12-16"})["status"], "broken")
        self.assertEqual(lc.check(self.base + "/loop", T, None)["status"], "broken")
        self.assertEqual(lc.check(self.base + "/boom", T, None)["status"], "unverified")


class Workflow(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.text = open(os.path.join(ROOT, ".github", "workflows", "credential-link-check.yml"), encoding="utf-8").read()

    def test_nightly_off_the_dashboard_rungs(self):
        crons = re.findall(r"^\s*- cron: ['\"]([^'\"]+)['\"]", self.text, re.M)
        self.assertEqual(len(crons), 1)
        minute, hour, dom, month, dow = crons[0].split()
        self.assertEqual((dom, month, dow), ("*", "*", "*"))
        self.assertNotIn(int(hour), (6, 9, 12), "the daily dashboard's rungs are 06:17, 09:17 and 12:17 UTC")
        self.assertNotIn(int(minute), (0, 17, 30))
        self.assertIn("workflow_dispatch:", self.text)

    def test_runs_on_a_runner_capped_and_stages_one_file(self):
        self.assertIn("runs-on: ubuntu-latest", self.text)
        self.assertRegex(self.text, r"_check_credential_links\.py[^\n]*--max-urls")
        self.assertIn("--max-per-host", self.text)
        self.assertIn("--host-delay", self.text)
        adds = re.findall(r"^\s*git add (.+)$", self.text, re.M)
        self.assertEqual(adds, ["kb/reference/credential_link_checks.json"])
        self.assertNotIn("secrets.", self.text.replace("secrets.GITHUB_TOKEN", ""))
        self.assertNotIn("--force", self.text)

    def test_the_results_file_is_withheld_from_pages_and_the_watch_lists_the_job(self):
        allow = open(os.path.join(ROOT, ".github", "pages_allowlist.txt"), encoding="utf-8").read()
        self.assertIn("withhold kb/reference/credential_link_checks.json", allow)
        name = re.search(r"^name: (.+)$", self.text, re.M).group(1).strip().strip('"')
        watch = open(os.path.join(ROOT, ".github", "workflows", "workflow-failure-watch.yml"), encoding="utf-8").read()
        self.assertIn('- "%s"' % name, watch)


if __name__ == "__main__":
    unittest.main(verbosity=1)
