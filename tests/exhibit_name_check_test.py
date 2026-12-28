#!/usr/bin/env python3
"""kb/exhibit_name_check.py: a May name passes only on exact evidence and with no naming rule against it.

Every guard here stopped a real name that a person later changed. The made-up root holds one case per guard; the
last part runs the self-recall test on the repository's own names.

Run: python3 tests/exhibit_name_check_test.py
"""
import json
import os
import sys
import tempfile
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import exhibit_ai_checked as A      # noqa: E402
from curator_label import LABEL     # noqa: E402  (what the served file holds for a person)
import exhibit_name_check as N      # noqa: E402

ok = bad = 0


def check(name, cond, why=""):
    global ok, bad
    if cond:
        ok += 1
        print("PASS", name)
    else:
        bad += 1
        print("FAIL", name, " --", str(why)[:300])


def put(root, rel, obj):
    path = os.path.join(root, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f)


def may(title, **kw):
    return dict({"unified_title": title, "confidence_title": 0.7, "classified_at": "2026-05-20", "reviewed_at": None,
                 "reviewed_by": None}, **kw)


def person(title):
    return may(title, reviewed_at="2026-08-01", reviewed_by="reviewer@example.org")


def art(raw, subject, number, title, credit=None):
    return {"exhibit_title": raw, "local_courses": [{"subject": subject, "number": number, "title": title}],
            "credit_recommendations": [credit] if credit else [], "earned_by_colleges": ["Example College"]}


CTCNC = "Carpenter’s Training Center CTCNC CARP "


def fixture(root):
    put(root, "kb/unified_titles.json", {
        # each of these passes
        "RLES 384\tReal Estate Finance - Industry Certification": may("Real Estate Finance"),
        "Auto 618 Completion": may("Automotive Fuel Systems"),
        CTCNC + "706": may("Access Floor Systems"),
        "ASE T2, T8, + Residency Units": may("ASE Certificate Bundles: T2 + T8"),
        "AP: Biology": may("AP Biology"), "AP Biology (score 3)": person("AP Biology"),
        "Advanced Watercolor Painting": may("Watercolor Painting Advanced"), "Social Media, Self-Promotion": may("Social Media and Self-Promotion"),
        "SUMMIT HIGH SCHOOL- Global Business Design": may("Global Business Design"),
        # each of these is held
        "Beginning Nursing Skills/Clinical Simulation Laboratory": may("Nursing Skills and Clinical Simulation Laboratory Beginning"),
        "Proofreading: Text-Editing Skills": may("Proofreading and Text-Editing Skills"),
        "Medical Core - Canyon High School": may("Medical Core"),
        "EHS 280 Floral Design - Industry Certification": may("Floral Design (Industry Certification)"),
        "C++ Programming II": may("C++ Programming II"),
        "Advanced AutoCAD": may("Advanced AutoCAD"),
        "AP Physics 2": may("AP Physics 2"),
        "Fire Inspector 1C: Field Inspection": may("Fire Inspector 1C — Field Inspection"),
        "Basic Automotive Air Conditioning Systems": may("Basic Automotive Air Conditioning Systems"),
        "Business Communications": may("Business Communications"), "BUS 22": person("Business Communication"),
        "Math 103 - CBE": may("College Algebra"), "MATH 110 College Algebra": person("College Algebra"),
        "ANSC 230\tPoultry Science - Industry Certification": may("Poultry Science (Industry Certification)"),
        "ANSC 231\tSwine Science - Industry Certification": may("Swine Production (Industry Certification)"),
        "WELD 210": may("WELD 210"),
        "Cal Fire Trench Rescue": may("Trench Rescue"),
        "Center for Financial Training CFTA-0015 Supervision": may("Center for Financial Training (CFT): Supervision"),
        "Revit": may("Autodesk Revit"),
        "IW- Post Tensioning II": may("Ironworker Apprenticeship: Post Tensioning 2"),
        "Automotive Services Excellence 5 (A5) Certificate + Practical Assessment": may("ASE A5: Brakes"),
        "Automotive Services Excellence 7 (A7) Certificate + Practical Assessment": may("ASE A7: Climate Control"),
        "Automotive Services Excellence 4 (A4) or 8 (A8) Certificate": may("ASE A4: Suspension and Steering"),
        "RedHat Linux Certification": may("Red Hat Certified System Administrator (RHCSA)"),
        "PHT 074 - Pharmacy Seminar (students who are Certified Pharmacy Technician)": may("Certified Pharmacy Technician (CPhT)"),
        "Cisco Networking Academy Gold": may("Cisco Networking Academy: Gold"),
        "AP Calculus BC/AB Subscore": may("AP Calculus BC"),
        "Learn High School - Emergency Medical Responder": may("Emergency Medical Responder (EMR)"),
        "EMR 001 Emergency Medical Responder": may("Emergency Medical Responder"),
        "Spanish": may("Spanish"),
        "Work Experience": may("Work Experience"),
        "Safe Boating Certification": may("Safe Boating Certification"),
        "FIW Rigging Basics": may("FIW Rigging Basics"),
        "Mach Tool Technology": may("Mach Tool Technology"),
        "ASE A6 or T6, L3": may("ASE Bundle: A6 or T6 + L3"),
        "ADJU 201 Introduction to Administration of Justice": may("Introduction to Administration of Justice"),
        "MUST 121 Music Theory 1": may("Music Theory 1"),
        "Pottery 1": may("Pottery 1"), "Glazing and Kilns": may("Pottery 1"),
        CTCNC + "900": may("Studio Lighting"),
        CTCNC + "101": may("Introduction to Apprenticeship 1"),
        "ASE T3, T4, + Residency Units": may("ASE Certificate Bundles: T3 + T4 + T5"),
        # a person saved this one under another name
        "Knife Skills": may("Knife Skills"),
    })
    put(root, "kb/coci_articulations.json", {"articulations": [
        art("Auto 618 Completion", "AUTO", "618", "Automotive Fuel Systems", "3 hours in Automotive Fuel Systems"),
        art("ADJU 201 Introduction to Administration of Justice", "ADJU", "201", "Introduction to Administration of Justice"),
        art("MUST 121 Music Theory 1", "MUST", "121", "Music Theory 1"),
        art("Basic Automotive Air Conditioning Systems", "AUTO", "50", "Basic Automotive Air Conditioning Systems")]})
    put(root, "kb/exhibits_adoption.json", {"colleges": ["Example College"], "credentials": {
        "College Algebra": {"a": {"0": [3.0, [["MATH 110", "3 hours in College Algebra"]]]}, "c": {}}}})
    put(root, "kb/status/subject_courses/american-river-college.json", {
        "college": "American River College", "columns": ["number", "title"],
        "codes": {"CARPT": [["148", "Access Floor Systems"], ["100", "Introduction to Apprenticeship I"]], "ARTPH": [["20", "Studio Lighting"]]}})
    put(root, "kb/status/subject_courses/example-college.json", {
        "college": "Example College", "columns": ["number", "title", "cid", "ccn"],
        "codes": {"ADJU": [["201", "Introduction to Administration of Justice", "AJ 110", ""]], "MUST": [["121", "Music Theory 1", "MUS 130", ""]]}})
    put(root, "kb/reference/cid_descriptors.json", {"count": 2, "descriptors": [
        {"descriptor": "AJ 110", "title": "Introduction to Criminal Justice"}, {"descriptor": "MUS 130", "title": "Music Theory I"}]})
    put(root, "kb/cred_rename_out/2026-12-15-pairs/pair_undo.json", {"unified_titles": {
        "ANSC 230\tPoultry Science - Industry Certification": {"before": may("Poultry Science"), "after": may("Poultry Science (Industry Certification)")},
        "ANSC 231\tSwine Science - Industry Certification": {"before": may("Swine Science"), "after": may("Swine Science (Industry Certification)")}}})
    put(root, "kb/credentials.json", {
        "Trench Rescue": [{"issuing_agency": "California State Fire Training (SFT)", "training_agency": "California Department of Forestry and Fire Protection (CAL FIRE)"}],
        "Center for Financial Training (CFT): Supervision": [{"issuing_agency": "Center for Financial Training (CFT)", "training_agency": None}],
        "Global Business Design": [{"issuing_agency": "Summit High School", "training_agency": "Summit High School"}],
        "Medical Core": [{"issuing_agency": "Canyon High School", "training_agency": "Canyon High School"}],
        "Autodesk Revit": [{"issuing_agency": "Autodesk", "training_agency": None}]})
    ase = "National Institute for Automotive Service Excellence (ASE)"
    put(root, "kb/it_ai_credential_catalog.json", {"credentials": [
        {"issuer": ase, "name": "Automobile & Light Truck Certification - A5 Brakes", "sources": ["CareerOneStop"]},
        {"issuer": ase, "name": "Automobile & Light Truck Certification - A7 Heating and Air Conditioning", "sources": ["CareerOneStop"]},
        {"issuer": ase, "name": "Automobile & Light Truck Certification - A4 Suspension and Steering", "sources": ["CareerOneStop"]},
        {"issuer": "Red Hat", "name": "Red Hat Certified System Administrator", "sources": ["CareerOneStop", "MAP"]},
        {"issuer": "Pharmacy Technician Certification Board", "name": "Certified Pharmacy Technician", "sources": ["CareerOneStop"]},
        {"issuer": "College Board", "name": "AP Calculus BC", "sources": ["issuer site"]},
        {"issuer": "Cisco", "name": "Cisco Certified Gold Partner", "sources": ["MAP"]}]})
    put(root, "kb/exhibit_left_map.json", {"titles": {CTCNC + "706": {"canonical": "Access Floor Systems"}}})
    put(root, "kb/unclassified_assignments.json", {"assignments": {
        "Knife Skills": {"unified_title": "Culinary Knife Skills", "reviewed_by": "reviewer@example.org", "reviewed_at": "2026-12-01T00:00:00Z"}}})


with tempfile.TemporaryDirectory() as tmp:
    fixture(tmp)
    c = N.Check(tmp)
    names = c.open_names()
    got = {n: c.judge(n, raws) for n, raws in names.items()}
    ev = lambda n: sorted({k for v in got[n][1].values() for k in v})   # noqa: E731

    for n, kind in (("Real Estate Finance", "words"), ("Automotive Fuel Systems", "course"), ("Access Floor Systems", "module"), ("Introduction to Apprenticeship 1", "module"),
                    ("ASE Certificate Bundles: T2 + T8", "same-tests"), ("Music Theory 1", "words"), ("Poultry Science (Industry Certification)", "batch"),
                    ("Trench Rescue", "agency"), ("Center for Financial Training (CFT): Supervision", "agency"),
                    ("Watercolor Painting Advanced", "words"), ("Social Media and Self-Promotion", "spelled-out"), ("Global Business Design", "agency"),
                    ("Ironworker Apprenticeship: Post Tensioning 2", "spelled-out"), ("ASE A5: Brakes", "official"), ("Certified Pharmacy Technician (CPhT)", "official")):
        check("passes on exact evidence (%s): %s" % (kind, n), got[n][0] == N.PASS and kind in ev(n), got[n])
    for n, rule in (("Floral Design (Industry Certification)", "cpl-type"), ("C++ Programming II", "numerals"),
                    ("Advanced AutoCAD", "level-word"), ("AP Physics 2", "exam-name"),
                    ("Fire Inspector 1C — Field Inspection", "dash"),
                    ("Basic Automotive Air Conditioning Systems", "ase"), ("Business Communications", "twin"),
                    ("WELD 210", "course-code"), ("Spanish", "language"), ("Work Experience", "generic"),
                    ("Safe Boating Certification", "cert-name"), ("FIW Rigging Basics", "abbreviation"),
                    ("Nursing Skills and Clinical Simulation Laboratory Beginning", "reordered"), ("Proofreading and Text-Editing Skills", "colon-and"),
                    ("Medical Core", "generic"), ("Mach Tool Technology", "abbreviation"), ("Introduction to Administration of Justice", "common-course")):
        check("⭐ held by the naming rule (%s), though the words agree: %s" % (rule, n), got[n][0] is None and rule in got[n][2], got[n])
    check("⭐ a batch vouches only for the name it gave: one changed since is judged like any other", got["Swine Production (Industry Certification)"][0] is None
          and "batch" not in ev("Swine Production (Industry Certification)"), got["Swine Production (Industry Certification)"])
    for n, why in (("Autodesk Revit", "an agency only the name carries is a guess, not evidence"), ("ASE A7: Climate Control", "a test's code with another test's words"),
                   ("ASE A4: Suspension and Steering", "a MAP title that names two tests"), ("Red Hat Certified System Administrator (RHCSA)", "a MAP title that does not say which certification"),
                   ("AP Calculus BC", "an exam's subscore is another score")):
        check("⭐ no evidence: " + why + ": " + n, got[n][0] is None and not ev(n), got[n])
    for n in ("Emergency Medical Responder", "Emergency Medical Responder (EMR)"):
        check("⭐ one credential written twice, once with its letters, waits for a person: " + n, got[n][0] is None and "twin" in got[n][2], got[n])
    check("Rule 5c: the held name says the official title it should take", c.common_course("ADJU 201 Introduction to Administration of Justice")
          == "Introduction to Criminal Justice", c.common_course("ADJU 201 Introduction to Administration of Justice"))
    check("a combined ASE title outside the family's own form is left for a reading", not ev("ASE Bundle: A6 or T6 + L3"), got["ASE Bundle: A6 or T6 + L3"])
    check("an exam's name passes once a person settled that name for another MAP title", got["AP Biology"][0] == N.PASS, got["AP Biology"])
    check("⭐ credit pooled under a name says nothing of one MAP title among several: Math 103 is not College Algebra",
          got["College Algebra"][0] is None and not ev("College Algebra"), got["College Algebra"])
    check("⭐ a name passes only when every open MAP title under it has evidence", got["Pottery 1"][0] is None
          and got["Pottery 1"][1]["Pottery 1"] and not got["Pottery 1"][1]["Glazing and Kilns"], got["Pottery 1"])
    check("a module's name counts only under the trade's own codes at the college that runs it", not ev("Studio Lighting"), got["Studio Lighting"])
    check("a combined ASE title names exactly the tests of the MAP title", not ev("ASE Certificate Bundles: T3 + T4 + T5"),
          got["ASE Certificate Bundles: T3 + T4 + T5"])

    listed = N.by_kind([{"name": "Trench Rescue", "titles": {"Cal Fire\tTrench Rescue": ["agency"]}}, {"name": "Pottery 1", "titles": {"Pottery 1": ["words", "course"]}},
                        {"name": "Rope Rescue", "titles": {"Cal Fire Rope Rescue": ["agency"]}}])
    check("the dry run lists the passing names under their evidence, the largest group first, each with its MAP titles", listed == [
        "passing on agency: 2", "  Trench Rescue  <-  Cal Fire Trench Rescue", "  Rope Rescue  <-  Cal Fire Rope Rescue",
        "passing on course + words: 1", "  Pottery 1  <-  Pottery 1"], listed)

    now = datetime(2026, 12, 27, 8, 0, tzinfo=timezone.utc)
    s = A.apply(tmp, now, out=lambda *_: None)
    ut = json.load(open(os.path.join(tmp, "kb", "unified_titles.json"), encoding="utf-8"))
    stamped = {r for r, e in ut.items() if A.is_ai_checked(e)}
    want = {"RLES 384\tReal Estate Finance - Industry Certification", "Auto 618 Completion", CTCNC + "706", CTCNC + "101",
            "ASE T2, T8, + Residency Units", "AP: Biology", "MUST 121 Music Theory 1",
            "ANSC 230\tPoultry Science - Industry Certification", "Cal Fire Trench Rescue", "Center for Financial Training CFTA-0015 Supervision",
            "IW- Post Tensioning II", "Automotive Services Excellence 5 (A5) Certificate + Practical Assessment",
            "PHT 074 - Pharmacy Seminar (students who are Certified Pharmacy Technician)", "Cisco Networking Academy Gold",
            "Advanced Watercolor Painting", "Social Media, Self-Promotion", "SUMMIT HIGH SCHOOL- Global Business Design"}
    check("⭐ the nightly stamps exactly the names that pass, a title MAP stopped listing among them", stamped == want and s["on_evidence"] == 17, sorted(stamped ^ want))
    check("a MAP title a person saved under another name is left to that save", not ut["Knife Skills"].get("reviewed_at"), ut["Knife Skills"])
    where = os.path.join(tmp, "kb", "receipts", "exhibit_ai_checked")
    rec = json.load(open(os.path.join(where, os.listdir(where)[0]), encoding="utf-8"))
    check("the receipt says the evidence of each and carries the ruling", {r["raw"]: r.get("evidence") for r in rec["rows"]}[CTCNC + "706"] == ["module"]
          and all(r.get("evidence") for r in rec["rows"]) and "shrink" in rec["names_ruling"], rec)
    check("a second night stamps nothing", A.apply(tmp, now, out=lambda *_: None)["stamped"] == 0)
    A.undo(tmp, now, out=lambda *_: None)
    ut = json.load(open(os.path.join(tmp, "kb", "unified_titles.json"), encoding="utf-8"))
    check("the one undo takes them all back", not [r for r, e in ut.items() if A.is_ai_checked(e)]
          and ut["AP Biology (score 3)"]["reviewed_by"] == LABEL, ut["AP Biology (score 3)"])

tree = N.Check(ROOT)
changed = json.load(open(os.path.join(ROOT, "tests", "fixtures", "exhibit_names_changed_since_may.json"), encoding="utf-8"))["rows"]
slipped = [(raw, was, by) for raw, was, by in changed if tree.judge(was, [raw])[0] is not None]
guarded = [x for x in changed if x[2] == "guard"]
check("⭐ self-recall: of the %d May names people changed that a naming rule stopped, none passes now" % len(guarded),
      len(guarded) > 150 and not [x for x in slipped if x[2] == "guard"], [x for x in slipped if x[2] == "guard"])
check("self-recall: the %d that only missing evidence stopped may drift as colleges add courses, by 3%% of the list at most" % (len(changed) - len(guarded)),
      len(slipped) <= len(changed) * 0.03, slipped)
good = [n for n, raws in tree.open_names().items() if tree.judge(n, raws)[0]]
loose = [n for n in good if (N.TYPE_PAREN.search(n) or " — " in n) and any(tree.batch.get(r) != n for r in tree.names[n] if not tree.ut[r].get("reviewed_at"))]
check("on the tree, a name that passes carries a CPL type or a dash only where an accepted batch gave it", not loose, loose[:3])

print("%d passed, %d failed" % (ok, bad))
sys.exit(1 if bad else 0)
