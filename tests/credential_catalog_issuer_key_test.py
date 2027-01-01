#!/usr/bin/env python3
"""Guards for the issuer key and the industry/CER join check in kb/_build_it_ai_credential_catalog.py (S766,
COBIx's credential audit of 2026-12-02).

The failure modes:
  1. A FUZZY MERGE. issuer_key applies R1 to R5 and nothing else: an all-caps acronym in a trailing parenthetical
     drops, a lower-case one ("(Certification Board)") never does; initials and substrings never match.
  2. A MERGE NOBODY LISTED. The build merges exactly the pairs kb/reference/issuer_key_merges.json lists; a key match
     beyond it stays two rows and lands on the review list, and this test fails on it.
  3. THE WRONG ROW SHOWN. A merged row shows the issuer string that carries the acronym, the union of sources, and
     the CTID from the Credential Engine row. "Associate" and "Associate+" stay two rows.
  4. THE JOIN CHECK IGNORED. kb/reference/industry_cer_join_check.json's 16 in_map rows carry a MAP status from their
     CER title; its 8 related rows stay "not in MAP" and off the shares-a-CER-title flag; its 8 person rows stay as
     they are.

Run: python3 tests/credential_catalog_issuer_key_test.py
"""
import glob
import json
import os
import re
import sys
import unittest

REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(REPO, "kb"))
import _build_it_ai_credential_catalog as b  # noqa: E402


def load(rel):
    with open(os.path.join(REPO, rel), encoding="utf-8") as fh:
        return json.load(fh)


class IssuerKey(unittest.TestCase):
    def test_rules(self):
        k = b.issuer_key
        self.assertEqual(k("Pet Sitters International (PSI)"), k("Pet Sitters International"))
        self.assertEqual(k(r"International Certification \& Reciprocity Consortium (IC\&RC)"),
                         k("International Certification and Reciprocity Consortium"))
        self.assertEqual(k(r"American Board of Physical Medicine & Rehabilitation (ABPM\&R)"),
                         k("American Board of Physical Medicine and Rehabilitation"))
        self.assertEqual(k("Autodesk, Inc."), k("Autodesk"))
        self.assertEqual(k("Intuit Inc."), k("Intuit"))
        self.assertEqual(k("The National Certification Corporation"), k("National Certification Corporation"))
        self.assertEqual(k("C++ Institute"), "c++institute")
        self.assertEqual(k("C# Academy"), "c#academy")

    def test_inc_with_or_without_its_period(self):
        """Sam, 2026-12-16: four pairs that differ only by the period after Inc are one row each."""
        self.assertEqual(b.issuer_key("BMC Software, Inc"), b.issuer_key("BMC Software, Inc."))
        self.assertEqual(b.issuer_key("BMC Software Inc"), b.issuer_key("BMC Software"))
        self.assertNotEqual(b.issuer_key("Zinc"), b.issuer_key("Z"))

    def test_never_fuzzy(self):
        k = b.issuer_key
        self.assertNotEqual(k("American Association of Legal Nurse Consultants (Certification Board)"),
                            k("American Association of Legal Nurse Consultants"))
        self.assertNotEqual(k("Elanco"), k("Elanco Animal Health"))
        self.assertNotEqual(k("NCCER"), k("National Center for Construction Education and Research"))
        self.assertNotEqual(k("Microsoft"), k("Certiport"))
        # One acronym only, and only a trailing one.
        self.assertNotEqual(k("Board (BB) of Nursing"), k("Board of Nursing"))


class Merges(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cat = b.build()
        cls.merge = cls.cat["_issuer_merges"]
        cls.listed = load("kb/reference/issuer_key_merges.json")["merges"]
        cls.rows = cls.cat["credentials"]

    def test_exactly_the_listed_pairs(self):
        got = sorted(b._pair_id(m["issuers"][0], m["issuers"][1], b.name_key(m["names"][0]))
                     for m in self.merge["merged"])
        want = sorted(b._pair_id(m["issuers"][0], m["issuers"][1], b.name_key(m["names"][0])) for m in self.listed)
        self.assertEqual(got, want)
        self.assertEqual(self.merge["unlisted"], [], "a key match no one listed: read issuer_review_groups.json")
        self.assertEqual(self.cat["_stats"]["issuer_key_merges"], len(self.listed))

    def test_inc_pairs_are_one_row_each(self):
        cat = self.rows
        rows = [r for r in cat if r["name"] == "Certified BMC Professional"]
        self.assertEqual([r["issuer"] for r in rows], ["BMC Software, Inc."])
        for name in ("Management Level II Supervisor", "Qualified Stormwater Manager",
                     "National Green Infrastructure Certified Practitioner"):
            with_inc = [r for r in cat if r["name"] == name and "Inc" in r["issuer"]]
            self.assertEqual(len(with_inc), 1, name)
            self.assertTrue(with_inc[0]["issuer"].endswith("Inc."), with_inc[0]["issuer"])

    def test_rule_ids_recorded(self):
        for m in self.listed:
            self.assertTrue(m["rules"] and set(m["rules"]) <= set(b.ISSUER_KEY_RULES), m)

    def test_display_and_sources(self):
        def find(name, issuer_key):
            return [r for r in self.rows if r["name"] == name and b.issuer_key(r["issuer"]) == issuer_key]
        pet = find("Certified Professional Pet Sitter", b.issuer_key("Pet Sitters International"))
        self.assertEqual(len(pet), 1)
        self.assertEqual(pet[0]["issuer"], "Pet Sitters International (PSI)")
        self.assertEqual(set(pet[0]["sources"]), {"CareerOneStop", "Credential Engine"})
        acu = find("Autodesk Certified User", "autodesk")
        self.assertEqual(len(acu), 1)
        self.assertEqual(acu[0]["issuer"], "Autodesk")
        ccma = [r for r in self.rows if b.issuer_key(r["issuer"]) == "nationalhealthcareerassociation"
                and b.name_key(r["name"]) == b.name_key("Certified Clinical Medical Assistant")]
        self.assertEqual(len(ccma), 1)
        self.assertTrue(ccma[0].get("ctid"))

    def test_associate_plus_stays_two(self):
        names = {r["name"] for r in self.rows if r["issuer"] == "Cloud Credential Council"}
        self.assertTrue({"Cloud Technology Associate Certification",
                         "Cloud Technology Associate+ Certification"} <= names, names)
        self.assertNotEqual(b.name_key("Associate"), b.name_key("Associate+"))

    def test_a_level_in_parentheses_stays_two(self):
        # COBIx on #4106: core() drops every parenthetical, so Section 608 "(Type I)"
        # and "(Type II)" took one key and Type II left the catalog.
        one = "Section 608 Technician Certification (Type I)"
        two = "Section 608 Technician Certification (Type II)"
        self.assertNotEqual(b.name_key(one), b.name_key(two))
        names = {r["name"] for r in self.rows if "Section 608 Technician" in r["name"]}
        self.assertIn(one, names)
        self.assertIn(two, names)
        self.assertFalse([m for m in self.listed if set(m["names"]) == {one, two}])
        # a trailing acronym, and one that spells the words before it, still go
        self.assertEqual(b.name_key("Certified Professional Coder (CPC)"),
                         b.name_key("Certified Professional Coder"))
        self.assertEqual(b.name_key("Autodesk Certified User (ACU) 3ds Max"),
                         b.name_key("Autodesk Certified User - 3DS Max"))
        self.assertNotEqual(b.name_key("Chief Engineer (Limited)"), b.name_key("Chief Engineer (Unlimited)"))
        self.assertNotEqual(b.name_key("Welder (II)"), b.name_key("Welder"))

    def test_no_private_keys_leak(self):
        self.assertFalse(any("_issuer0" in r for r in self.rows))


class JoinCheck(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cat = b.build()
        cls.checks = load("kb/reference/industry_cer_join_check.json")["checks"]
        cls.rows = cls.cat["credentials"]
        # A check keeps the MAP title a person saw on 2026-12-02; a ruled rename since (S776: "Microsoft Office
        # Specialist — Excel" to "...: Excel") is read through the one resolver, as the builder reads it.
        sys.path.insert(0, os.path.join(REPO, "kb"))
        import credential_aliases
        now = credential_aliases.resolver(REPO)
        for c in cls.checks:
            if c.get("map_title"):
                c["map_title"] = now(c["map_title"])

    def test_a_renamed_check_title_still_joins(self):
        """The failure this guards: the S776 apply renamed nine checked titles and the builder, reading the check
        file's title as written, reported ten checks unmatched and dropped their rows from MAP."""
        raw = load("kb/reference/industry_cer_join_check.json")["checks"]
        live = set(load("kb/credentials.json"))
        moved = [c for c in raw if c["verdict"] == "in_map" and c["map_title"] not in live]
        for c, was in zip([x for x in self.checks if x["verdict"] == "in_map"],
                          [x for x in raw if x["verdict"] == "in_map"]):
            self.assertIn(c["map_title"], live, was)
        self.assertEqual(self.cat["_stats"]["industry_cer_checks_unmatched"], [], moved)

    def test_a_renamed_alias_key_still_joins(self):
        """ALIASES is keyed by the MAP title of the day; a renamed key reaches its row through the chain."""
        live = set(load("kb/credentials.json"))
        sys.path.insert(0, os.path.join(REPO, "kb"))
        import credential_aliases
        now = credential_aliases.resolver(REPO)
        by_name = {}
        for r in self.rows:
            by_name.setdefault((r["issuer"], b.core(r["name"])), r)
        for (issuer, title), alias in b.ALIASES.items():
            if title in live or now(title) not in live:
                continue
            r = by_name.get((issuer, b.core(alias)))
            if r is None:
                continue
            self.assertIn(now(title), (r.get("map") or {}).get("titles", []), (issuer, title, alias))

    def rows_for(self, c):
        # A check names the issuer its source names; the row keeps that name where another body issues it (S881).
        named = lambda r: [r["issuer"], r.get("source_issuer")] + [o["source_issuer"] for o in r.get("also_listed") or []]  # noqa: E731
        return [r for r in self.rows if b.issuer_key(c["issuer"]) in [b.issuer_key(i) for i in named(r) if i]
                and b.name_key(r["name"]) == b.name_key(c["name"])] or \
               [r for r in self.rows if b.name_key(r["name"]) == b.name_key(c["name"])
                and r["map_status"] != "not in MAP" and c["map_title"] in (r.get("map") or {}).get("titles", [])
                if c.get("verdict") == "in_map"]

    def test_counts(self):
        v = [c["verdict"] for c in self.checks]
        self.assertEqual((v.count("in_map"), v.count("related"), v.count("person")), (16, 8, 8))
        self.assertEqual(self.cat["_stats"]["industry_cer_checks_unmatched"], [])

    def test_in_map_rows_carry_their_title(self):
        for c in self.checks:
            if c["verdict"] != "in_map":
                continue
            rs = self.rows_for(c)
            self.assertTrue(rs, c)
            for r in rs:
                self.assertNotEqual(r["map_status"], "not in MAP", c)
                self.assertIn(c["map_title"], r["map"]["titles"], c)

    def test_related_rows_stay_out_and_unflagged(self):
        flagged = {(f["issuer"], f["name"]) for f in self.cat["_stats"]["not_in_map_shares_cer_title"]}
        for c in self.checks:
            if c["verdict"] != "related":
                continue
            rs = self.rows_for(c)
            self.assertTrue(rs, c)
            for r in rs:
                self.assertEqual(r["map_status"], "not in MAP", c)
                self.assertNotIn((r["issuer"], r["name"]), flagged, c)

    def test_person_rows_unchanged(self):
        for c in self.checks:
            if c["verdict"] != "person":
                continue
            for r in self.rows_for(c):
                # Two listings of one credential are one row since its issuer was ruled, and MAP may hold the other (S881).
                if not r.get("also_listed"):
                    self.assertEqual(r["map_status"], "not in MAP", c)


def titles_assigned(x):
    """Every title a ruled exhibit decision's applied receipt assigned."""
    if isinstance(x, list):
        return set().union(*map(titles_assigned, x)) if x else set()
    if not isinstance(x, dict):
        return set()
    if x.get("field") == "unified_title_assignment":
        return {x.get("value")}
    return set().union(*map(titles_assigned, x.values())) if x else set()


class RetiredKeys(unittest.TestCase):
    """Stale kb/credentials.json keys move to kb/credentials_retired.json, records intact: 23 on Dec 2 (S766), and 9
    on Dec 11 (S793) when the daily export stopped naming them (six were old spellings whose new titles are keyed), and 5
    on Dec 16 (S820) that the pair re-point of Dec 15 emptied: each one's only exhibit moved to its Industry Certification
    canonical."""

    def test_keys_are_the_reference_titles(self):
        creds = load("kb/credentials.json")
        cer = b.load_js_object(os.path.join(REPO, "credential_reference_data.js"))
        ref = {u["ut"] for u in cer["unified_titles"]}
        self.assertEqual(set(creds), ref)

    def test_retired_file(self):
        ret = load("kb/credentials_retired.json")
        by_day = {}
        for v in ret.values():
            by_day[v["retired_on"]] = by_day.get(v["retired_on"], 0) + 1
        hand = {"2026-12-02": 23, "2026-12-11": 9, "2026-12-16": 5}
        self.assertEqual({d: n for d, n in by_day.items() if d in hand}, hand)
        # A later day is a pair re-point's own retire (S821: the apply retires each canonical it empties,
        # kb/exhibit_repoint.py retire_emptied): its reason names the receipt folder, and the folder's undo holds it.
        for t, v in ret.items():
            if v["retired_on"] in hand:
                continue
            m = re.search(r"receipt (kb/cred_rename_out/[\w-]+)", v["reason"])
            self.assertTrue(m, "%r was retired on %s by no pair re-point receipt" % (t, v["retired_on"]))
            undo = load(m.group(1) + "/pair_undo.json")
            self.assertIn(t, undo.get("credentials_retired") or {}, t)
        creds = load("kb/credentials.json")
        # A retired key stays out of the reference unless a ruled rename since made it a title again (S776 moved
        # "Automotive Maintenance & Light Repair" onto "Automotive Maintenance and Light Repair"): then some earlier
        # title names it now, and the retired record stays in the file as it was. A ruled exhibit decision does the same
        # (S863: Sam's ruling of 2026-12-22 titled "Auto 603 Completion" as "Automotive Brake Inspection"): an applied
        # receipt under kb/cer_decisions_out then holds that title assignment.
        sys.path.insert(0, os.path.join(REPO, "kb"))
        import credential_aliases
        renamed_onto = {m["now"] for m in credential_aliases.moves(REPO).values()}
        assigned = set()
        for p in glob.glob(os.path.join(REPO, "kb/cer_decisions_out/*/applied_*.json")):
            assigned |= titles_assigned(json.load(open(p, encoding="utf-8")))
        for t, v in ret.items():
            if t in creds:
                self.assertIn(t, renamed_onto | assigned, "%r is live again and no rename or ruled decision names it" % t)
            self.assertTrue(v["records"])
        reviewed = sum(1 for v in ret.values() if v["retired_on"] == "2026-12-02" and "map@rccd.edu" in json.dumps(v["records"]))
        self.assertEqual(reviewed, 16)


class LinkCheck(unittest.TestCase):
    """kb/_check_credential_links.py: a flag, never a delete; a proxy refusal is never the site's answer."""

    @classmethod
    def setUpClass(cls):
        import _check_credential_links as lc
        import _build_adopt_page as ap
        cls.lc, cls.ap = lc, ap

    def run_check(self, url, result=None, exc=None, prior=None, today="2026-12-03"):
        lc = self.lc
        real = lc.fetch

        def fake(_u):
            if exc:
                raise exc
            return result
        lc.fetch = fake
        try:
            return lc.check(url, today, prior)
        finally:
            lc.fetch = real

    def test_classes(self):
        u = "https://example.org/cert/page"
        self.assertEqual(self.run_check("not a url")["status"], "broken")
        self.assertEqual(self.run_check(u, (200, u, "", False))["status"], "ok")
        self.assertEqual(self.run_check(u, (None, u, "", True))["status"], "broken")
        r = self.run_check(u, (403, u, "", False))
        self.assertEqual(r["status"], "unverified")
        self.assertEqual(self.run_check(u, (503, u, "", False))["status"], "unverified")
        self.assertEqual(self.run_check(u, (200, u, "<title>Just a moment...</title>", False))["status"], "unverified")
        soft = self.run_check(u, (200, "https://example.org/", "", False))
        self.assertEqual(soft["status"], "unverified")
        first = self.run_check(u, (404, u, "", False))
        self.assertEqual((first["status"], first["first_404_on"]), ("unverified", "2026-12-03"))
        same_day = self.run_check(u, (404, u, "", False), prior={"first_404_on": "2026-12-03"})
        self.assertEqual(same_day["status"], "unverified")
        confirmed = self.run_check(u, (410, u, "", False), prior={"first_404_on": "2026-12-02"})
        self.assertEqual(confirmed["status"], "broken")

    def test_proxy_refusal_is_unverified(self):
        r = self.run_check("https://example.org/x", exc=OSError("Tunnel connection failed: 403 Forbidden"))
        self.assertEqual((r["status"], r["http"]), ("unverified", "proxy-refused"))

    def test_adopt_marks_broken_only(self):
        import tempfile
        with tempfile.TemporaryDirectory() as root:
            os.makedirs(os.path.join(root, "kb", "reference"))
            with open(os.path.join(root, "kb", "reference", "credential_link_checks.json"), "w") as fh:
                json.dump({"checks": {"https://a.org/x": {"status": "broken", "checked_on": "2026-12-03"},
                                      "https://b.org/y": {"status": "unverified", "checked_on": "2026-12-03"}}}, fh)
            rows = [{"u": "https://a.org/x"}, {"u": "https://b.org/y"}, {"t": "no link"}]
            self.assertEqual(self.ap.mark_broken_links(root, rows), 1)
            self.assertEqual(rows[0], {"u": "https://a.org/x", "lk": "broken", "lc": "2026-12-03"})
            self.assertEqual(rows[1], {"u": "https://b.org/y"})


if __name__ == "__main__":
    unittest.main(verbosity=1)
