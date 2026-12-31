#!/usr/bin/env python3
"""Guards for the any-field widening of kb/_build_it_ai_credential_catalog.py (Sam, 2026-10-30).

The failure modes worth a test, none of them "does it parse":
  1. A GUESSED FIELD. A credential no source places reads "Not yet assigned"
     with a null CIP code; the build never invents one.
  2. THE REGISTRY'S OWN CIP LOSING TO A RULE. A CTDL instructionalProgramType
     outranks the name rules and the SOC fallback.
  3. A CTID ON THE WRONG CREDENTIAL. Two boards' "Certified Dental Assistant"
     are two credentials; a CTID rides only on the owner's row.
  4. A DEAD CIP CODE in any rule table (the build fails on one).
  5. THE MAP JOIN (2026-10-31). A name join outside IT needs the issuer to agree: a
     college's own "Bookkeeping" course is not NACPB's certification, and two
     same-named rows from two issuers resolve to the one whose issuer MAP names.
     The hand check of Credential Engine's top 50 wins: its 11 in_map credentials
     come out in MAP, and its related and not_in_map ones stay out (ASE Entry-Level
     is not ASE G1; PCEP is not PCAP). Acronym twins need the issuer too (CDA, CPT).
  6. THE EXAMS (S546, 2026-11-02). Every official AP, CLEP and IB exam the fold readers
     list is a catalog row of kind "exam" under its issuer, a retired exam marked retired
     (never IB Mathematics: Analysis and Approaches, which merely shares a prefix with the
     retired IB Mathematics), and every reference title that is an official exam joins its
     row; the link holds each one, and a title naming no one exam stays unresolved.

Run: python3 tests/credential_catalog_widening_test.py
"""
import json
import os
import sys
import unittest

REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(REPO, "kb"))
import _build_it_ai_credential_catalog as b  # noqa: E402
import _build_exhibit_cert_links as lk  # noqa: E402
import credential_aliases  # noqa: E402

_NOW = credential_aliases.resolver(REPO)


class _Links(dict):
    """kb/exhibit_cert_links.json's links, keyed by today's credential titles. A pinned title a ruled rename moved
    (S776: "Microsoft Office Specialist — Excel" took a colon) is read through the alias chain on a lookup; membership
    (`in`) stays literal, so an assertNotIn still means the literal title holds no link."""
    def __missing__(self, key):
        now = _NOW(key)
        if now != key and dict.__contains__(self, now):
            return dict.__getitem__(self, now)
        raise KeyError(key)


class FieldCip(unittest.TestCase):
    def test_registry_cip_outranks_rules(self):
        ctdl = {"instructional_program_type": [{"code": "03.0601", "name": "Wildlife"}]}
        self.assertEqual(b.field_cip("Certified Welder", ctdl)[0], "03.0601")

    def test_name_before_issuer_before_soc(self):
        self.assertEqual(b.field_cip("Certified Welder", None, "Some Board of Medicine")[0], "48.0508")
        self.assertEqual(b.field_cip("Spectacle Lens Dispenser", None, "Board of Optometry")[0], "51.1801")
        soc = {"occupation_type": [{"code": "53-3032.00", "name": "Heavy truck drivers"}]}
        self.assertEqual(b.field_cip("Widget Credential", soc, "Widget Council")[0], "49.0205")

    def test_unplaced_credential_is_not_guessed(self):
        self.assertEqual(b.field_cip("Concepts of Business Management", None, "Assessment Group"), (None, None))

    def test_every_rule_code_is_live(self):
        titles = b.load_cip_titles(os.path.join(REPO, "kb", "reference", "CIPCode2020.csv"))
        codes = [c for _p, c in b.FIELD_RULES + b.ISSUER_FIELD_RULES] + list(b.SOC_MAJOR_CIP.values()) \
            + [c for _i, _n, c, _w in b.ASE_SERIES_CIP]
        self.assertEqual([c for c in codes if c not in titles], [])


class AseMilitarySeriesIsAutomotive(unittest.TestCase):
    """Sam, 2026-11-11: "so the hvac mil should be in auto not hvac subj". The name rules send any "Heating" or
    "Air Conditioning" to 47.0201 HVAC and "Electrical" to 46.0302 Electrician; the Military Tactical Wheeled Vehicle
    series is automotive, every test of it, by an explicit rule that runs first."""
    ASE = "National Institute for Automotive Service Excellence"
    COS = {  # CareerOneStop's own names for the eight tests (kb/reference/cos_certifications.json)
        "MIL1": "ASE Military Tactical Wheeled Vehicle Certification - MIL1 Military Fundamentals",
        "MIL2": "ASE Military Tactical Wheeled Vehicle Certification - MIL2 Diesel Engines",
        "MIL3": "ASE Military Tactical Wheeled Vehicle Certification - MIL3 Drive Train",
        "MIL4": "ASE Military Tactical Wheeled Vehicle Certification - MIL4 Chassis",
        "MIL5": "ASE Military Tactical Wheeled Vehicle Certification - MIL5 Suspension, Steering, and Hydraulics",
        "MIL6": "ASE Military Tactical Wheeled Vehicle Certification - MIL6 Electrical/ Electronic Systems",
        "MIL7": "ASE Military Tactical Wheeled Vehicle Certification - MIL7 Heating, Ventilation & Air Conditioning (HVAC)",
        "MIL8": "ASE Military Tactical Wheeled Vehicle Certification - MIL8 Preventive Maintenance Checks & Services (PMCS)",
    }

    def test_mil7_is_automotive_not_hvac(self):
        code, src = b.field_cip(self.COS["MIL7"], None, self.ASE)
        self.assertEqual(code, "47.0604")
        self.assertNotEqual(code, "47.0201")
        self.assertIn("Sam, 2026-11-11", src)

    def test_every_test_of_the_series_is_automotive(self):
        for c, name in self.COS.items():
            self.assertEqual(b.field_cip(name, None, self.ASE)[0], "47.0604", c)
        # the reference's own spelling of the titles places the same way
        sys.path.insert(0, os.path.join(REPO, "kb"))
        import cert_naming as cn
        for c in cn.MIL:
            self.assertEqual(b.field_cip(cn.ase_title(c), None, cn.ASE_ISSUER)[0], "47.0604", c)

    def test_automobile_and_truck_tests_named_like_another_trade_are_automotive(self):
        for name in ("Automobile & Light Truck Certification - A6 Electrical/Electronic Systems",
                     "Automobile & Light Truck Certification - A7 Heating & Air Conditioning",
                     "Medium-Heavy Truck Certification - T6 Electrical/Electronic Systems",
                     "Medium-Heavy Truck Certification - T7 Heating, Ventilation & Air Conditioning (HVAC)"):
            self.assertEqual(b.field_cip(name, None, self.ASE)[0], "47.0604", name)
        # the diesel tests keep their diesel CIP, and a bus test is not swept in
        self.assertEqual(b.field_cip("Medium-Heavy Truck Certification - T2 Diesel Engines", None, self.ASE)[0], "47.0605")
        self.assertEqual(b.field_cip("School Bus Certification - S7 Air Conditioning Systems & Controls", None, self.ASE)[0],
                         "47.0201")

    def test_rule_is_held_to_the_series_and_its_issuer(self):
        # another issuer's HVAC credential, and ASE's own building-trade-sounding names outside the series, keep the name rules
        self.assertEqual(b.field_cip("EPA 608 Universal", None, "U.S. Environmental Protection Agency (EPA)")[0], "47.0201")
        self.assertEqual(b.field_cip("Military Tactical Wheeled Vehicle Heating", None, "Some HVAC Board")[0], "47.0201")


class IssuerAgrees(unittest.TestCase):
    def test_same_body_under_its_other_names(self):
        self.assertTrue(b.issuer_agrees("PMI", "Project Management Institute (PMI)"))
        self.assertTrue(b.issuer_agrees("Environmental Protection Agency (EPA)", "U.S. Environmental Protection Agency (EPA)"))
        self.assertTrue(b.issuer_agrees("National Center for Construction Education and Research (NCCER)", "NCCER"))
        self.assertTrue(b.issuer_agrees("Green Business Certification Inc.",
                                        "U.S. Green Building Council (USGBC) / Green Business Certification Inc. (GBCI)"))
        self.assertTrue(b.issuer_agrees("Intuit, Inc.", "Intuit"))
        self.assertTrue(b.issuer_agrees("Open Education and Development Group LLC", "C++ Institute"))

    def test_a_college_course_or_another_body_never_agrees(self):
        self.assertFalse(b.issuer_agrees("National Association of Certified Public Bookkeepers", "California Community Colleges"))
        self.assertFalse(b.issuer_agrees("International Code Council", "International Fire Service Accreditation Congress (IFSAC) / Pro Board"))
        self.assertFalse(b.issuer_agrees("National Association of Certified Public Bookkeepers", "Intuit"))
        self.assertFalse(b.issuer_agrees("Dental Assisting National Board (DANB)", "Council for Professional Recognition"))
        self.assertFalse(b.issuer_agrees("National Healthcareer Association (NHA)", "Manufacturing Skill Standards Council (MSSC)"))
        self.assertFalse(b.issuer_agrees("", "PMI"))


class Built(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with open(os.path.join(REPO, "kb", "it_ai_credential_catalog.json"), encoding="utf-8") as fh:
            cls.cat = json.load(fh)

    def test_unassigned_rows_carry_no_code(self):
        for r in self.cat["credentials"]:
            if r["domain"] == b.NO_FIELD:
                self.assertIsNone(r["cip"]["code"], r["name"])
            else:
                self.assertTrue(r["cip"]["code"], r["name"])

    def test_the_fifty_are_all_in_the_catalog(self):
        st = self.cat["_stats"]
        self.assertEqual((st["ce_top50_in_catalog"], st["ce_top50_total"]), (50, 50))

    def test_a_ctid_rides_only_where_the_issuer_is_its_owner_or_the_row_is_it(self):
        with open(os.path.join(REPO, "kb", "reference", "credential_engine_top50.json"), encoding="utf-8") as fh:
            top = {t["ctid"]: t for t in json.load(fh)["credentials"]}
        for r in self.cat["credentials"]:
            if r.get("ctid") and r["domain"] in (b.NO_FIELD,) or (r.get("ctid") and r["cip"]["source"] != "rule (domain and name)"):
                t = top[r["ctid"]]
                owner = b.issuer_of(b.ctdl_owner(t))[0] or b.ctdl_owner(t)
                # The registry's owner can be the association over the issuer; the row keeps the name its source used (S881).
                named = [r["issuer"], r.get("source_issuer")] + [o["source_issuer"] for o in r.get("also_listed") or []]
                self.assertIn(owner, named, r["name"])

    def _checks(self):
        with open(os.path.join(REPO, "kb", "reference", "credential_engine_top50_map_check.json"), encoding="utf-8") as fh:
            checks = json.load(fh)["checks"]
        # A check keeps the MAP title a person saw; a ruled rename since is read through the one resolver, as the
        # builder reads it (S776 renamed five of these titles and the builder had dropped their joins in silence).
        sys.path.insert(0, os.path.join(REPO, "kb"))
        import credential_aliases
        now = credential_aliases.resolver(REPO)
        for c in checks:
            if c.get("map_title"):
                c["map_title"] = now(c["map_title"])
        return checks

    def test_the_hand_checks_in_map_come_out_in_map(self):
        checks = [c for c in self._checks() if c["verdict"] == "in_map"]
        self.assertEqual(len(checks), 11)
        for c in checks:
            rows = [r for r in self.cat["credentials"] if r.get("ctid") == c["ctid"]]
            self.assertTrue(rows, c["name"])
            for r in rows:
                self.assertNotEqual(r["map_status"], "not in MAP", c["name"])
                self.assertIn(c["map_title"], r["map"]["titles"], c["name"])

    def test_related_and_not_in_map_stay_out(self):
        for c in self._checks():
            if c["verdict"] in ("related", "not_in_map"):
                for r in self.cat["credentials"]:
                    if r.get("ctid") == c["ctid"]:
                        self.assertEqual(r["map_status"], "not in MAP", c["name"])

    def test_near_misses_are_not_joined(self):
        def titles(name):
            return [t for r in self.cat["credentials"] if r["name"] == name for t in (r.get("map") or {}).get("titles", [])]
        self.assertNotIn("ASE G1 — Auto Maintenance and Light Repair", titles("ASE Entry Level -Auto: Maintenance and Light Repair (MLR)"))
        self.assertNotIn("PCAP — Certified Associate in Python Programming", titles("Certified Entry-Level Python Programmer (PCEP)"))
        self.assertEqual(titles("Bookkeeping Certification"), [])
        self.assertEqual(titles("First Aid Certification"), [])
        self.assertNotIn("Child Development Associate (CDA) Credential", titles("Certified Dental Assistant (CDA)"))


class Exams(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with open(os.path.join(REPO, "kb", "it_ai_credential_catalog.json"), encoding="utf-8") as fh:
            cls.rows = {r["name"]: r for r in json.load(fh)["credentials"] if r.get("kind") == "exam"}
        with open(os.path.join(REPO, "kb", "exhibit_cert_links.json"), encoding="utf-8") as fh:
            cls.links = _Links(json.load(fh)["links"])

    def test_every_official_exam_is_a_row_with_its_status(self):
        for fam in b.official_exam_lists():
            for name, retired in fam["exams"]:
                r = self.rows.get(name) or self.rows.get(name.replace(" (Non-English)", ""))
                self.assertIsNotNone(r, name)
                self.assertEqual(r["issuer"], fam["issuer"], name)
                if name in self.rows:
                    self.assertEqual(r["status"], "retired" if retired else "active", name)

    def test_a_shared_prefix_is_not_retirement(self):
        self.assertEqual(self.rows["IB Mathematics: Analysis and Approaches HL"]["status"], "active")
        self.assertEqual(self.rows["IB Mathematics HL"]["status"], "retired")
        self.assertEqual(self.rows["AP Physics B"]["status"], "retired")

    def test_official_titles_join_and_link(self):
        for name in ("AP Biology", "CLEP Principles of Marketing", "IB Biology HL"):
            self.assertIn(name, (self.rows[name].get("map") or {}).get("titles", []), name)
            self.assertEqual(self.links[name]["certs"], [self.rows[name]["id"]], name)

    def test_a_renamed_cert_name_still_resolves(self):
        """The failure this guards (COBIx on #4211): the catalog rebuild moved two MAP-sourced rows to their renamed
        titles and the hand table's cert-name side, matched exactly, left both links with no cert."""
        for title in ("Cisco Networking Academy: Networking Essentials",
                      "Microsoft Certified Solutions Associate (MCSA): Windows Server"):
            link = self.links[_NOW(title)]
            self.assertEqual(len(link["certs"]), 1, title)
            self.assertFalse(link.get("unresolved"), title)

    def test_two_exams_any_and_no_exam_unresolved(self):
        two = self.links["AP English Literature and Composition or AP English Language and Composition"]
        self.assertEqual((two["rule"], len(two["certs"])), ("any", 2))
        self.assertEqual(self.links["AP Physics"]["certs"], [])
        self.assertTrue(self.links["AP Physics"]["unresolved"])
        self.assertTrue(self.links["IB Language A1 HL (Non-English)"]["certs"])


class VendorCerts(unittest.TestCase):
    """CompTIA, Cisco and Microsoft (S548): every reference title in the table resolves, a version-less title holds
    any version, a two-cert bundle holds both, and a local course or a cert-less title is never linked to a cert."""

    @classmethod
    def setUpClass(cls):
        with open(os.path.join(REPO, "kb", "exhibit_cert_links.json"), encoding="utf-8") as fh:
            d = json.load(fh)
        cls.links, cls.certs = _Links(d["links"]), d["certs"]

    def test_every_named_cert_is_in_the_catalog(self):
        for title, (rule, names) in lk.VENDOR.items():
            if title not in self.links:
                continue  # a title the reference no longer carries
            missing = [u for u in self.links[title].get("unresolved", []) if u.endswith("(not in the catalog)")]
            self.assertEqual(missing, [], title)
            self.assertEqual(len(self.links[title]["certs"]), len(set(self.links[title]["certs"])), title)

    def test_the_families(self):
        self.assertEqual(self.certs[self.links["CompTIA Network+"]["certs"][0]]["issuer"], "CompTIA")
        self.assertEqual(self.links["Microsoft Office Specialist — Excel"]["rule"], "any")
        self.assertGreater(len(self.links["Microsoft Office Specialist — Excel"]["certs"]), 1)
        both = self.links["Microsoft Office Specialist — Excel Expert and Access Expert (Office 2019)"]
        self.assertEqual((both["rule"], len(both["certs"])), ("all", 2))

    def test_no_cert_named_and_courses_stay_out(self):
        self.assertEqual(self.links["CompTIA Certification (unspecified)"]["certs"], [])
        self.assertTrue(self.links["CompTIA Certification (unspecified)"]["unresolved"])
        for course in ("Microsoft Excel 1", "Microsoft Word Beginning", "Using Microsoft Windows"):
            self.assertNotIn(course, self.links)
            self.assertNotIn(course, lk.VENDOR)


if __name__ == "__main__":
    unittest.main()


class FaaCerts(unittest.TestCase):
    """The FAA (S568): every certificate in the table resolves across the catalog's two FAA spellings, a rating named
    without its category holds any that fit, and the flight labs and ground schools are never linked."""

    @classmethod
    def setUpClass(cls):
        with open(os.path.join(REPO, "kb", "exhibit_cert_links.json"), encoding="utf-8") as fh:
            d = json.load(fh)
        cls.links, cls.certs = _Links(d["links"]), d["certs"]

    def test_every_named_cert_is_in_the_catalog(self):
        for title, (rule, names) in lk.FAA.items():
            if title not in self.links:
                continue
            link = self.links[title]
            self.assertEqual(link.get("unresolved", []), [], title)
            self.assertEqual(len(link["certs"]), len(set(link["certs"])), title)
            for cid in link["certs"]:
                self.assertEqual((self.certs[cid]["issuer"], self.certs[cid]["family"]), (lk.FAA_ISSUER, "FAA"))

    def test_the_family(self):
        ap = self.links["FAA Mechanic Certificate — Airframe and Powerplant (A&P)"]
        self.assertEqual((ap["relation"], ap["rule"], len(ap["certs"])), ("holds", "all", 1))
        either = self.links["FAA Mechanic Certificate — Airframe or Powerplant Rating"]
        self.assertEqual((either["rule"], len(either["certs"])), ("any", 2))

    def test_courses_stay_out(self):
        for course in ("Private Pilot 1 Ground School", "Instrument Rating Flight Lab", "FAA Private Pilot Ground School",
                       "Aircraft and Engines"):
            self.assertNotIn(course, self.links)
            self.assertNotIn(course, lk.FAA)


class HandFamilies(unittest.TestCase):
    """Autodesk, NCCER and ASME (S569), PMI, ICC, CDPH and EMSA (S570), AWS welding and Amazon (S571), NWCG and SWRCB (S572), IAI, Intuit and DRE (S573): every named cert resolves across the issuer's two catalog spellings, and the
    titles that name no one catalog certification (levels short of journey, courses, mixed issuers) are never linked."""

    @classmethod
    def setUpClass(cls):
        with open(os.path.join(REPO, "kb", "exhibit_cert_links.json"), encoding="utf-8") as fh:
            d = json.load(fh)
        cls.links, cls.certs = _Links(d["links"]), d["certs"]

    def test_every_named_cert_is_in_the_catalog(self):
        for fam, (_, table) in lk.HAND.items():
            for title, (rule, names) in table.items():
                link = self.links[title]
                self.assertEqual(link.get("unresolved", []), [], title)
                self.assertEqual(len(link["certs"]), len(names), title)
                for cid in link["certs"]:
                    self.assertEqual(self.certs[cid]["family"], fam, title)

    def test_left_out(self):
        for title in ("NCCER Commercial Electrician Level 1", "NCCER Industrial Electrician Level 3", "AutoCAD Beginning",
                      "Autodesk Revit", "Autodesk Certified Professional", "Fire Inspector 1",
                      "ASME BPVC Section IX — GTAW Welder Qualification", "Program Management Professional (PgMP)",
                      "California Building Code Certification", "Acute Care Nursing Assistant", "EMT Certification",
                      "EMT-2 Certification", "Emergency Medical Technician Basic",
                      "AWS D1.3 GMAW Qualified Welder", "AWS Welder Qualification — D1.1/D1.3/D17.1",
                      "LA City Certified Welder — AWS D1.1 SMAW", "Shielded Metal Arc Welding (SMAW)",
                      "Water Treatment Facilities", "Basic Wildland Firefighter (S-130/S-190)", "S-130 — Firefighter Training",
                      "NWCG S-190 — Introduction to Wildland Fire Behavior",
                      "ESCO Master Specialist — Gas Heat", "Firefighter I", "Intuit QuickBooks Online Certified User",
                      "QuickBooks", "Real Estate Finance"):
            self.assertNotIn(title, self.links)
