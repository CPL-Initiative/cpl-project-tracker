#!/usr/bin/env python3
"""Rechecks and readers skip hosts already listed as blocked (kb/reference/blocked_hosts.json), and ask them nothing,
robots.txt included. Offline: every request is a fake that records what was asked. Hunt rows are not touched."""
import importlib.util
import json
import os
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
KB = os.path.join(os.path.dirname(HERE), "kb")


def load(name):
    spec = importlib.util.spec_from_file_location(name, os.path.join(KB, name + ".py"))
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


BH = load("_blocked_hosts")
CEN = load("_program_source_census")


class FakeResp:
    def __init__(self):
        self.headers = {"content-type": "text/plain"}
        self.ok = True

    def text(self):
        return "User-agent: *\nAllow: /\n"


class FakeRequest:
    def __init__(self):
        self.asked = []

    def get(self, url, timeout=None):
        self.asked.append(url)
        return FakeResp()


class NoBrowser:
    def __init__(self):
        self.opened = []

    def goto(self, url, **k):
        self.opened.append(url)
        raise AssertionError("a listed host's page was opened")


class BlockedHostsTest(unittest.TestCase):
    def test_listed_hosts(self):
        self.assertEqual(BH.blocked_entry("https://santamonica.curriqunet.com/")["reason"], "robots_disallow")
        self.assertEqual(BH.blocked_entry("https://catalog.swccd.edu/course-descriptions/math/")["reason"], "challenge")
        self.assertEqual(BH.blocked_entry("https://catalog.mpc.edu/robots.txt")["reason"], "challenge")

    def test_other_hosts_of_the_same_colleges_are_not_listed(self):
        for url in ("https://www.swccd.edu/administration/", "https://www.mpc.edu/", "https://catalog.smc.edu/current/",
                    "https://delta.curriqunet.com/", "https://www.deltacollege.edu/"):
            self.assertIsNone(BH.blocked_entry(url), url)

    def test_reader_asks_a_listed_host_nothing(self):
        for url in ("https://santamonica.curriqunet.com/", "https://catalog.swccd.edu/", "https://catalog.mpc.edu/"):
            req, page = FakeRequest(), NoBrowser()
            rd = CEN.Reader(page, req, 0)
            got = rd.load(url)
            self.assertEqual(got["access"], "skipped_listed", got)
            self.assertEqual(req.asked, [], "robots.txt was asked on a listed host")
            self.assertEqual(page.opened, [])
            self.assertEqual(rd._robots_for(url), CEN.ROBOTS_CHALLENGED)
            self.assertEqual(req.asked, [])

    def test_an_unlisted_host_reads_robots_as_before(self):
        req = FakeRequest()
        rd = CEN.Reader(NoBrowser(), req, 0)
        rd._robots_for("https://www.swccd.edu/")
        self.assertEqual(req.asked, ["https://www.swccd.edu/robots.txt"])

    def test_hosts_added_from_4449(self):
        # COBIx on #3358, 2026-12-09T15:14Z: www.curricunet.com (whole host), www.cloviscollege.edu (403), and
        # www.cos.edu's outlines folder page and Course Outcomes list page (401).
        self.assertEqual(BH.blocked_entry("https://www.curricunet.com/SMCCCD/")["reason"], "robots_disallow")
        self.assertEqual(BH.blocked_entry("https://www.curricunet.com/robots.txt")["reason"], "robots_disallow")
        self.assertEqual(BH.blocked_entry("https://www.cloviscollege.edu/robots.txt")["reason"], "http_403")
        folder = "https://www.cos.edu/en-us/Governance/Academic-Senate/Curriculum-Committee/Outlines/"
        self.assertEqual(BH.blocked_entry(folder)["reason"], "http_401")
        self.assertEqual(BH.blocked_entry(folder.rstrip("/"))["reason"], "http_401")
        self.assertEqual(BH.blocked_entry("https://www.cos.edu/en-us/Outcomes-Assessment/Lists/Course%20Outcomes"
                                          "/AllItems.aspx")["reason"], "http_401")
        self.assertEqual(BH.blocked_entry("https://www.cos.edu/en-us/outcomes-assessment/lists/course outcomes")
                         ["reason"], "http_401")
        # A single outline PDF under the folder answers 200 when its name is known: not listed.
        self.assertIsNone(BH.blocked_entry(folder + "ENGL%20001.pdf"))
        self.assertIsNone(BH.blocked_entry("https://www.cos.edu/robots.txt"))
        self.assertIsNone(BH.blocked_entry("https://curricunet.com/Mission/reports/course_outline.cfm"))

    def test_reader_skips_whole_hosts_and_pages_but_reads_robots_for_a_page_entry(self):
        for url in ("https://www.curricunet.com/SMCCCD/", "https://www.cloviscollege.edu/"):
            req, page = FakeRequest(), NoBrowser()
            got = CEN.Reader(page, req, 0).load(url)
            self.assertEqual(got["access"], "skipped_listed", got)
            self.assertEqual(req.asked, [])
        req, page = FakeRequest(), NoBrowser()
        rd = CEN.Reader(page, req, 0)
        got = rd.load("https://www.cos.edu/en-us/Governance/Academic-Senate/Curriculum-Committee/Outlines/")
        self.assertEqual(got["access"], "skipped_listed", got)
        self.assertIn("http_401", got["skipped_listed"])
        self.assertEqual(req.asked, [])
        # The host itself is not listed: its robots.txt is still read for the pages the entries do not cover.
        self.assertNotEqual(rd._robots_for("https://www.cos.edu/"), CEN.ROBOTS_CHALLENGED)
        self.assertEqual(req.asked, ["https://www.cos.edu/robots.txt"])

    def test_handover_fetch_api_asks_a_listed_host_nothing(self):
        HP = load("_handover_pickup")
        asked = []

        def opener(req, timeout=None):
            asked.append(req.full_url)
            raise AssertionError("a listed host was asked")
        for url in ("https://santamonica.curriqunet.com/api/x", "https://www.curricunet.com/SMCCCD/x"):
            status, headers, body, err, refused = HP.fetch_api(url, "test", lambda r, u: True, opener=opener)
            self.assertTrue(refused)
            self.assertIsNone(status)
        self.assertEqual(asked, [])

    def test_unblock_met_lifts_the_skip(self):
        import tempfile
        with open(BH.BLOCKED_HOSTS, encoding="utf-8") as f:
            d = json.load(f)
        d["entries"][0]["unblock_met"] = {"on": "2026-12-09", "what": "hand-over", "source": "test"}
        with tempfile.TemporaryDirectory() as tmp:
            path = os.path.join(tmp, "blocked_hosts.json")
            with open(path, "w", encoding="utf-8") as f:
                json.dump(d, f)
            self.assertIsNone(BH.blocked_entry("https://santamonica.curriqunet.com/", path))

    def test_every_entry_names_reason_date_evidence_and_unblock(self):
        with open(BH.BLOCKED_HOSTS, encoding="utf-8") as f:
            entries = json.load(f)["entries"]
        for e in entries:
            for k in ("host", "reason", "recorded_on", "evidence", "unblock_when"):
                self.assertTrue(e.get(k), (e.get("host"), k))
            self.assertIn("unblock_met", e)


if __name__ == "__main__":
    unittest.main()
