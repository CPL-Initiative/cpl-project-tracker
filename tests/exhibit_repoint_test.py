#!/usr/bin/env python3
"""exhibit_repoint_test.py — the pair re-point moves one (MAP exhibit id + local title) and nothing beside it.

COBIx's item 6 on #3464 (S678). What this pins, each a way the apply could go wrong without an error:

  same id      CTCNC: one exhibit id (MAPICA-CTCC10-1-001) carries many local titles that share one course-title
               canonical ("Rigging") and must go to different families. Each pair lands on its own family, the
               canonical key stays, a graded exhibit under the same canonical does not move.
  same title   Split: one local title ("CompTIA A+") carried by a graded and a cert-based exhibit. The graded pair
               moves at exhibit grain, the cert-based exhibit that shares the name stays, and the title's own link
               is untouched. Held by default until the dashboard reads the exhibit grain.
  never        a tap-only row (Sam-curated) is never applied; a drifted pair is held; a bot row does not land on a
               Sam-curated target; a local title key is never edited; a source canonical is never renamed.
  undo         --undo-pairs puts every file back byte for byte and refuses a value changed since.
  the list     the committed kb/exhibit_repoint_list.json: each batch's measured count, pinned beside COBIx's
               figure (a difference is a finding, documented here, never forced), and the CTCNC trade rule.

No network. Run from the repo root:  python3 tests/exhibit_repoint_test.py
"""
import contextlib
import copy
import io
import json
import os
import shutil
import sys
import tempfile
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import exhibit_repoint as xr  # noqa: E402
import _build_exhibit_repoint_list as builder  # noqa: E402
import slash_titles  # noqa: E402
import _cred_rename_apply as app  # noqa: E402

FAILS = []


def check(cond, msg):
    if not cond:
        FAILS.append(msg)
        print("FAIL:", msg)


CTC = "MAPICA-CTCC10-1-001"
SAM = "a curator"  # what the committed records hold for a person's save (kb/curator_label.py)


def fixture():
    ut = {
        "Carpenter’s Training Center CTCNC CARP 019": {"unified_title": "Rigging", "confidence_title": 0.75,
                                                       "source_exhibit_ids": [CTC]},
        "Carpenter’s Training Center CTCNC CARP 312": {"unified_title": "Rigging", "confidence_title": 0.75,
                                                       "source_exhibit_ids": [CTC]},
        "Rigging - Credit by Exam": {"unified_title": "Rigging", "confidence_title": 0.9,
                                     "source_exhibit_ids": ["MAPCXS-RIG-1-001"]},
        "CompTIA A+": {"unified_title": "CompTIA A+", "confidence_title": 0.95,
                       "source_exhibit_ids": ["MAPCXI-CA-1-001", "MAPICI-CA-1-001"]},
        "Settled title": {"unified_title": "Sam Canon", "confidence_title": 0.7, "reviewed_by": SAM,
                          "source_exhibit_ids": ["MAPICA-SET-1-001"]},
    }
    creds = {
        "Rigging": [{"issuing_agency": "Carpenters Training Committee for Northern California (CTCNC)"}],
        "Carpenters Apprenticeship — Carpenter": [{"issuing_agency": "CTCNC", "confidence_issuer": 1.0}],
        "Carpenters Apprenticeship — Scaffold Erector": [{"issuing_agency": "CTCNC", "confidence_issuer": 1.0}],
        "CompTIA A+": [{"issuing_agency": "CompTIA"}],
        "Sam Canon": [{"issuing_agency": "X", "reviewed_by": SAM}],
    }

    def art(cid, eid, title, ut_):
        return {"course_id": cid, "exhibit_id": eid, "exhibit_title": title, "unified_title": ut_,
                "issuing_agency": "orig", "cpl_type_description": ""}
    arts = [art("CNST M1", CTC, "Carpenter’s Training Center CTCNC CARP 019", "Rigging"),
            art("CNST M2", CTC, "Carpenter’s Training Center CTCNC CARP 312", "Rigging"),
            art("CNST M3", "MAPCXS-RIG-1-001", "Rigging - Credit by Exam", "Rigging"),
            art("COMP M1", "MAPCXI-CA-1-001", "CompTIA A+", "CompTIA A+"),
            art("COMP M2", "MAPICI-CA-1-001", "CompTIA A+", "CompTIA A+")]
    return ut, creds, arts


def rows():
    def r(batch, eid, local, action, frm, to, **kw):
        return dict({"batch": batch, "exhibit_id": eid, "local_title": local, "action": action, "from": frm,
                     "to": to}, **kw)
    return [
        r("ctcnc", CTC, "Carpenter’s Training Center CTCNC CARP 019", "repoint", "Rigging",
          "Carpenters Apprenticeship — Carpenter"),
        r("ctcnc", CTC, "Carpenter’s Training Center CTCNC CARP 312", "repoint", "Rigging",
          "Carpenters Apprenticeship — Scaffold Erector"),
        r("split", "MAPCXI-CA-1-001", "CompTIA A+", "repoint", "CompTIA A+",
          "Introduction to Computers (CompTIA A+ Standards)", target_issuer="California Community Colleges"),
        r("split", "MAPICA-SET-1-001", "Settled title", "tap_only", "Sam Canon", "Somewhere Else"),
        r("ctcnc", "MAPCXS-RIG-1-001", "Rigging - Credit by Exam", "repoint", "Not Rigging", "Elsewhere"),
        r("ctcnc", "MAPICI-CA-1-001", "CompTIA A+", "repoint", "CompTIA A+", "Sam Canon", target_sam_curated=True),
    ]


def test_pairs():
    ut, creds, arts = fixture()
    ut0, creds0, arts0 = copy.deepcopy(ut), copy.deepcopy(creds), copy.deepcopy(arts)
    ut1, creds1, arts1, undo, rep = xr.apply_rows(rows(), ut, creds, arts, today="2026-11-17")
    check((ut, creds, arts) == (ut0, creds0, arts0), "apply_rows mutated its inputs")
    check(set(ut1) == set(ut0), "a local title key changed")
    check(set(creds0) <= set(creds1), "a source canonical key disappeared (renamed)")
    # same id, many titles: each CTCNC pair to its own family; the graded exhibit stays.
    check(ut1["Carpenter’s Training Center CTCNC CARP 019"]["unified_title"] == "Carpenters Apprenticeship — Carpenter",
          "CARP 019 did not land on Carpenter")
    check(ut1["Carpenter’s Training Center CTCNC CARP 312"]["unified_title"] ==
          "Carpenters Apprenticeship — Scaffold Erector", "CARP 312 did not land on Scaffold Erector")
    check(ut1["Rigging - Credit by Exam"] == ut0["Rigging - Credit by Exam"], "the graded Rigging exhibit moved")
    check(arts1[2] == arts0[2], "the graded Rigging articulation was re-issued")
    check(arts1[0]["unified_title"] == "Carpenters Apprenticeship — Carpenter" and arts1[0]["issuing_agency"] == "CTCNC",
          "CARP 019's articulation was not re-issued onto its family and the family's issuer")
    # same title, two exhibits: held by default (the dashboard reads the title alone).
    held = {(h["exhibit_id"], h["local_title"]): h["why"] for h in rep["held"]}
    check(held.get(("MAPCXI-CA-1-001", "CompTIA A+"), "").startswith("exhibit grain"),
          "the shared-title split was not held at exhibit grain by default")
    check(ut1["CompTIA A+"] == ut0["CompTIA A+"] and arts1[3:] == arts0[3:], "a held exhibit-grain row changed data")
    # never: tap-only, drift, Sam-curated target.
    check(not any(a["action"] == "tap_only" for a in rep["applied"]), "a tap-only row was applied")
    check(ut1["Settled title"] == ut0["Settled title"], "the Sam-curated title moved")
    check(held.get(("MAPCXS-RIG-1-001", "Rigging - Credit by Exam"), "").startswith("drift"), "drift not held")
    check("Sam-curated" in held.get(("MAPICI-CA-1-001", "CompTIA A+"), ""), "a bot row landed on a Sam target")
    check(rep["counts"]["applied"] == 2 and rep["counts"]["articulations_reissued"] == 2,
          "expected 2 applied pairs and 2 re-issued articulations, got %r" % rep["counts"])

    # With the exhibit grain on: the graded CompTIA pair moves, its cert-based twin and the title link stay.
    ut2, creds2, arts2, undo2, rep2 = xr.apply_rows(rows(), ut, creds, arts, with_exhibit_grain=True)
    rec = ut2["CompTIA A+"]
    check(rec["unified_title"] == "CompTIA A+", "the shared title's own link changed")
    check(rec.get("exhibit_unified_titles") == {"MAPCXI-CA-1-001": "Introduction to Computers (CompTIA A+ Standards)"},
          "the exhibit-grain link was not written for the graded exhibit alone")
    check(arts2[4] == arts0[4], "the cert-based exhibit that shares the name was re-issued")
    check(arts2[3]["unified_title"].startswith("Introduction to Computers") and
          arts2[3]["issuing_agency"] == "California Community Colleges", "the graded articulation was not re-issued")
    new = creds2.get("Introduction to Computers (CompTIA A+ Standards)") or [{}]
    check(new[0].get("issuing_agency") == "California Community Colleges" and new[0].get("reviewed_by") is None,
          "the new graded canonical key was not created with the college issuer")
    check(creds2["CompTIA A+"] == creds0["CompTIA A+"], "the source canonical's record changed")
    check("CompTIA A+" not in json.dumps(creds2["Introduction to Computers (CompTIA A+ Standards)"]),
          "the source canonical was written onto the target")

    # Undo puts it all back, and refuses a value changed since.
    ut3, creds3, arts3, refused = xr.undo_pairs(undo2, ut2, creds2, arts2)
    check(not refused and (ut3, creds3, arts3) == (ut0, creds0, arts0), "undo did not restore the fixture: %r" % refused)
    ut2b = copy.deepcopy(ut2)
    ut2b["CompTIA A+"]["unified_title"] = "Changed by a person"
    _, _, _, refused = xr.undo_pairs(undo2, ut2b, creds2, arts2)
    check(("unified_titles", "CompTIA A+") in [x[:2] for x in refused],
          "undo did not refuse a value a person changed since")


def test_created_title_needs_a_credited_course():
    """Sam, 2026-12-15: "Leave ... out unless they credit a course". A row whose new canonical would take no
    articulation with it is held; a row whose new canonical carries one applies; nothing else moves."""
    ut = {"Bare local": {"unified_title": "Old A", "confidence_title": 0.7, "source_exhibit_ids": ["MAPICN-B-1-001"]},
          "Credited local": {"unified_title": "Old B", "confidence_title": 0.7, "source_exhibit_ids": ["MAPICN-C-1-001"]}}
    creds = {"Old A": [{"issuing_agency": "X"}], "Old B": [{"issuing_agency": "X"}]}
    arts = [{"course_id": "c1", "exhibit_id": "MAPICN-C-1-001", "exhibit_title": "Credited local",
             "unified_title": "Old B", "issuing_agency": "X"}]
    rs = [{"exhibit_id": "MAPICN-B-1-001", "local_title": "Bare local", "action": "repoint", "batch": "cert_twin",
           "from": "Old A", "to": "Old A (Industry Certification)", "target_issuer": "X"},
          {"exhibit_id": "MAPICN-C-1-001", "local_title": "Credited local", "action": "repoint", "batch": "cert_twin",
           "from": "Old B", "to": "Old B (Industry Certification)", "target_issuer": "X"}]
    ut1, creds1, arts1, undo, rep = xr.apply_rows(rs, ut, creds, arts, slash_plan={})
    held = {(h["exhibit_id"], h["local_title"]): h["why"] for h in rep["held"]}
    check(held.get(("MAPICN-B-1-001", "Bare local"), "") == xr.NO_COURSE_HOLD, "a title with no credited course was not held: %r" % held)
    check("Old A (Industry Certification)" not in creds1 and ut1["Bare local"] == ut["Bare local"], "the held row created its title or moved its link")
    check(list(undo["credentials_created"]) == ["Old B (Industry Certification)"] and rep["counts"]["applied"] == 1 and
          ut1["Credited local"]["unified_title"] == "Old B (Industry Certification)" and
          arts1[0]["unified_title"] == "Old B (Industry Certification)", "the row whose title credits a course did not apply")
    check(app.created_without_a_course(undo) == [], "an applied plan still creates a title with no credited course")


def test_cert_twin_keeps_a_listings_issuer():
    """Sam, 2026-12-15: a listing re-issued onto its cert-based twin keeps its issuing agency (WELD M10DB keeps ACE,
    FIRE M1274 keeps State Fire Training). A marked row fills a listing that names none, and an unmarked row (a
    graded split) still takes the target's issuer."""
    ut = {"Has issuer": {"unified_title": "Old A", "confidence_title": 0.7, "source_exhibit_ids": ["MAPICN-K-1-001"]},
          "No issuer": {"unified_title": "Old B", "confidence_title": 0.7, "source_exhibit_ids": ["MAPICN-L-1-001"]},
          "To existing": {"unified_title": "Old C", "confidence_title": 0.7, "source_exhibit_ids": ["MAPICN-M-1-001"]}}
    creds = {"Old A": [{"issuing_agency": "X"}], "Old B": [{"issuing_agency": "X"}], "Old C": [{"issuing_agency": "X"}],
             "Existing": [{"issuing_agency": "Its own", "confidence_issuer": 1.0}]}
    arts = [{"course_id": "c1", "exhibit_id": "MAPICN-K-1-001", "exhibit_title": "Has issuer", "unified_title": "Old A",
             "issuing_agency": "American Council on Education (ACE)"},
            {"course_id": "c2", "exhibit_id": "MAPICN-K-1-001", "exhibit_title": "Has issuer", "unified_title": "Old A",
             "issuing_agency": "American Council on Education (ACE)"},
            {"course_id": "c3", "exhibit_id": "MAPICN-L-1-001", "exhibit_title": "No issuer", "unified_title": "Old B",
             "issuing_agency": None},
            {"course_id": "c4", "exhibit_id": "MAPICN-M-1-001", "exhibit_title": "To existing", "unified_title": "Old C",
             "issuing_agency": "American Council on Education (ACE)"}]
    rs = [{"exhibit_id": "MAPICN-K-1-001", "local_title": "Has issuer", "action": "repoint", "batch": "cert_twin",
           "from": "Old A", "to": "Old A (Industry Certification)", "target_issuer": "Row issuer",
           "keep_listing_issuer": True},
          {"exhibit_id": "MAPICN-L-1-001", "local_title": "No issuer", "action": "repoint", "batch": "cert_twin",
           "from": "Old B", "to": "Old B (Industry Certification)", "target_issuer": "Row issuer",
           "keep_listing_issuer": True},
          {"exhibit_id": "MAPICN-M-1-001", "local_title": "To existing", "action": "repoint", "batch": "cert_twin",
           "from": "Old C", "to": "Existing", "target_issuer": "Row issuer"}]
    _, creds1, arts1, undo, rep = xr.apply_rows(rs, ut, creds, arts, slash_plan={})
    got = {a["course_id"]: (a["unified_title"], a["issuing_agency"]) for a in arts1}
    check(rep["counts"]["applied"] == 3, "the three rows did not all apply: %r" % rep["counts"])
    check(got["c1"] == got["c2"] == ("Old A (Industry Certification)", "American Council on Education (ACE)"),
          "a marked row's listing lost its issuing agency: %r" % (got,))
    check(got["c3"] == ("Old B (Industry Certification)", "Row issuer"), "a listing with no issuer did not take the row's: %r" % (got,))
    check(got["c4"] == ("Existing", "Its own"), "an unmarked row did not take the target's issuer: %r" % (got,))
    check(all(c["after"]["issuing_agency"] == got[c["course_id"]][1] for c in undo["articulations"]),
          "the undo's after-values differ from the listings written")


def _shared(n):
    """One local title carried by n exhibits, all under "Old"; "New" exists."""
    ids = ["MAPICA-SH%d-1-001" % i for i in range(n)]
    ut = {"Shared title": {"unified_title": "Old", "confidence_title": 0.7, "source_exhibit_ids": list(ids)}}
    creds = {"Old": [{"issuing_agency": "X"}], "New": [{"issuing_agency": "Y", "confidence_issuer": 1.0}]}
    arts = [{"course_id": "C%d" % i, "exhibit_id": e, "exhibit_title": "Shared title", "unified_title": "Old",
             "issuing_agency": "X", "cpl_type_description": ""} for i, e in enumerate(ids)]
    return ids, ut, creds, arts


def test_held_sibling_never_moves():
    """COBIx finding 1 on #3472: a held row never counts as moving, so a sibling's move cannot rewrite the title's
    link under it. Two exhibits on one title, both listed to the same target; one drifts (its row's `from` is stale)."""
    ids, ut, creds, arts = _shared(2)
    a, b = ids
    rs = [{"batch": "t", "exhibit_id": a, "local_title": "Shared title", "action": "repoint", "from": "Stale",
           "to": "New"},
          {"batch": "t", "exhibit_id": b, "local_title": "Shared title", "action": "repoint", "from": "Old",
           "to": "New"}]
    ut1, _, arts1, _, rep = xr.apply_rows(rs, ut, creds, arts)
    held = {h["exhibit_id"]: h["why"] for h in rep["held"]}
    check(held.get(a, "").startswith("drift"), "the drifted row was not held")
    check(held.get(b, "").startswith("exhibit grain"),
          "the sibling of a held row was not held at exhibit grain: %r" % held.get(b))
    check(ut1["Shared title"]["unified_title"] == "Old", "a sibling's title-grain rewrite moved a held row's link")
    check(arts1 == arts, "an articulation moved while both rows were held")
    ut2, _, arts2, _, rep2 = xr.apply_rows(rs, ut, creds, arts, with_exhibit_grain=True)
    check(ut2["Shared title"]["unified_title"] == "Old" and
          ut2["Shared title"].get("exhibit_unified_titles") == {b: "New"},
          "with the exhibit grain on, the sibling did not move alone: %r" % ut2["Shared title"])
    check(arts2[0] == arts[0] and arts2[1]["unified_title"] == "New", "the wrong articulation was re-issued")
    # Cascade: three exhibits, one held for a Sam-curated target. The other two still move together, at exhibit grain.
    ids, ut, creds, arts = _shared(3)
    rs = [{"batch": "t", "exhibit_id": e, "local_title": "Shared title", "action": "repoint", "from": "Old",
           "to": "New", "target_sam_curated": i == 0} for i, e in enumerate(ids)]
    ut3, _, _, _, rep3 = xr.apply_rows(rs, ut, creds, arts, with_exhibit_grain=True)
    check(ut3["Shared title"]["unified_title"] == "Old" and
          ut3["Shared title"].get("exhibit_unified_titles") == {ids[1]: "New", ids[2]: "New"},
          "the cascade moved the held exhibit or missed a sibling: %r" % ut3["Shared title"])
    # The plain case still takes the title grain: every exhibit on the title moves to one target.
    rs = [dict(r, target_sam_curated=False) for r in rs]
    ut4, _, _, _, rep4 = xr.apply_rows(rs, ut, creds, arts)
    check(ut4["Shared title"]["unified_title"] == "New" and rep4["counts"]["by_grain"] == {"title": 3},
          "a title whose every exhibit moves did not take the title grain: %r" % rep4["counts"])


def test_force_undo_skips_whole():
    """COBIx finding 2 on #3472: --undo-pairs --force skips every value changed since the apply, in all three stores,
    and keeps a title's link and its articulations in step: a changed title is skipped whole (its link and its
    articulations), a created canonical still named after the undo stays, and the output lists what it skipped."""
    ut = {"T1": {"unified_title": "Old1", "source_exhibit_ids": ["E1"]},
          "T2": {"unified_title": "Old2", "source_exhibit_ids": ["E2"]}}
    creds = {"Old1": [{"issuing_agency": "X"}], "Old2": [{"issuing_agency": "X"}]}
    arts = [{"course_id": "C1", "exhibit_id": "E1", "exhibit_title": "T1", "unified_title": "Old1",
             "issuing_agency": "X"},
            {"course_id": "C2", "exhibit_id": "E2", "exhibit_title": "T2", "unified_title": "Old2",
             "issuing_agency": "X"}]
    rs = [{"batch": "t", "exhibit_id": "E1", "local_title": "T1", "action": "repoint", "from": "Old1", "to": "Made1",
           "target_issuer": "I1"},
          {"batch": "t", "exhibit_id": "E2", "local_title": "T2", "action": "repoint", "from": "Old2", "to": "Made2",
           "target_issuer": "I2"}]
    ut1, creds1, arts1, undo, rep = xr.apply_rows(rs, ut, creds, arts)
    check(rep["counts"]["applied"] == 2 and "Made1" in creds1 and "Made2" in creds1, "the fixture apply did not run")
    # A person sets T1's confidence after the apply: T1 changed since.
    ut1b = copy.deepcopy(ut1)
    ut1b["T1"]["reviewed_by"] = "a person"
    _, _, _, refused = xr.undo_pairs(undo, ut1b, creds1, arts1)
    check(refused, "the plain undo did not refuse a changed title")
    ut2, creds2, arts2, skipped = xr.undo_pairs(undo, ut1b, creds1, arts1, force=True)
    check(ut2["T1"] == ut1b["T1"], "--force overwrote a title a person changed since")
    check(arts2[0] == arts1[0], "--force restored the articulation of a skipped title (link and articulations out of step)")
    check("Made1" in creds2 and creds2["Made1"] == creds1["Made1"],
          "--force deleted a created canonical the skipped title still names")
    check(ut2["T2"] == ut["T2"] and arts2[1] == arts[1] and "Made2" not in creds2, "--force did not restore the rest")
    sk = {x[:2] for x in skipped}
    check(("unified_titles", "T1") in sk and ("credentials", "Made1") in sk and
          any(s == "articulations" for s, _ in sk), "--force did not list what it skipped: %r" % sorted(sk))
    # A changed credential and a changed articulation are skipped too, never overwritten or deleted.
    creds1c = copy.deepcopy(creds1)
    creds1c["Made2"][0]["reviewed_by"] = "a person"
    arts1c = copy.deepcopy(arts1)
    arts1c[0]["unified_title"] = "Moved by a person"
    ut3, creds3, arts3, skipped3 = xr.undo_pairs(undo, ut1, creds1c, arts1c, force=True)
    check(creds3.get("Made2") == creds1c["Made2"], "--force deleted a created canonical changed since")
    check(arts3[0] == arts1c[0] and ut3["T1"] == ut1["T1"],
          "--force restored T1's link while its articulation had changed (out of step)")
    check(ut3["T2"] == ut["T2"] and arts3[1] == arts[1], "--force did not restore T2 beside a changed canonical")
    check(("credentials", "Made2") in {x[:2] for x in skipped3}, "the changed canonical was not listed as skipped")


def test_emptied_title_is_retired():
    """A re-point that leaves a canonical with no local title retires it (S821; the apply of 2026-12-15 left five
    keys behind and #4890 retired them by hand): the key leaves the catalog with its records, the receipt names it
    and where its exhibits went, the retired file and the ledger each take a line, and the undo puts it all back. A
    canonical another local title still names stays a key."""
    ut, creds, arts = fixture()
    # One more title whose only local title moves away: "Lone" is emptied; "Rigging" keeps its graded title.
    ut["Lone title - Industry Certificate"] = {"unified_title": "Lone", "confidence_title": 0.8,
                                               "source_exhibit_ids": ["MAPICI-LONE-1-001"]}
    creds["Lone"] = [{"issuing_agency": "California Community Colleges", "reviewed_by": "a person"}]
    arts.append({"course_id": "LONE M1", "exhibit_id": "MAPICI-LONE-1-001",
                 "exhibit_title": "Lone title - Industry Certificate", "unified_title": "Lone",
                 "issuing_agency": "orig", "cpl_type_description": ""})
    lone = {"batch": "cert_twin", "exhibit_id": "MAPICI-LONE-1-001", "local_title": "Lone title - Industry Certificate",
            "action": "repoint", "from": "Lone", "to": "Lone (Industry Certification)",
            "target_issuer": "California Community Colleges"}
    ut1, creds1, arts1, undo, rep = xr.apply_rows(rows() + [lone], ut, creds, arts, today="2026-11-17")
    check("Lone" not in creds1 and "Lone (Industry Certification)" in creds1, "the emptied canonical is still a key")
    check("Rigging" in creds1 and "CompTIA A+" in creds1, "a canonical a local title still names was retired")
    check(undo["credentials_retired"] == {"Lone": {"records": creds["Lone"], "to": ["Lone (Industry Certification)"]}},
          "the undo does not hold the retired canonical whole: %r" % undo.get("credentials_retired"))
    check(rep["retired"] == [{"title": "Lone", "to": ["Lone (Industry Certification)"]}]
          and rep["counts"]["credentials_retired"] == 1, "the report does not name the retire")
    named = set()
    for r in ut1.values():
        named |= xr.names_of(r)
    check(set(creds1) >= named - {None} and "Lone" not in named, "a named canonical has no key after the apply")
    ut2, creds2, arts2, skipped = xr.undo_pairs(undo, ut1, creds1, arts1)
    check(not skipped and (ut2, creds2, arts2) == (ut, creds, arts), "the undo did not put the retired key back")
    # Live again before the undo (a rename since made it a title): left as it stands, and listed.
    creds1b = copy.deepcopy(creds1)
    creds1b["Lone"] = [{"issuing_agency": "someone else"}]
    _, creds3, _, skipped3 = xr.undo_pairs(undo, ut1, creds1b, arts1, force=True)
    check(creds3["Lone"] == creds1b["Lone"] and ("credentials", "Lone") in {x[:2] for x in skipped3},
          "the undo overwrote a key that came back since")
    # --force with the retired title's own local title changed since: the title is left whole, nothing names the
    # retired canonical, so it stays retired and the skipped list says so (COBIx on #4931).
    ut1c = copy.deepcopy(ut1)
    ut1c["Lone title - Industry Certificate"]["reviewed_by"] = "a person"
    _, creds4, _, skipped4 = xr.undo_pairs(undo, ut1c, creds1, arts1, force=True)
    check("Lone" not in creds4 and ("credentials", "Lone", "retired by the apply; no restored title names it") in skipped4,
          "a retired canonical that stayed retired under --force is not listed: %r" % skipped4)
    # The command line: three files together, and the undo takes the retired file's entry back out.
    tmp = tempfile.mkdtemp()
    names = ["UNIFIED_TITLES", "CREDENTIALS", "ARTICULATIONS", "CREDENTIALS_RETIRED", "RETIRE_ROOT", "OUT_ROOT", "TODAY"]
    saved = {k: getattr(app, k) for k in names}
    try:
        app.UNIFIED_TITLES = os.path.join(tmp, "unified_titles.json")
        app.CREDENTIALS = os.path.join(tmp, "credentials.json")
        app.ARTICULATIONS = os.path.join(tmp, "coci_articulations.json")
        app.CREDENTIALS_RETIRED = os.path.join(tmp, "credentials_retired.json")
        app.RETIRE_ROOT, app.OUT_ROOT, app.TODAY = tmp, os.path.join(tmp, "out"), "2026-11-17"
        app._atomic_write_json(app.UNIFIED_TITLES, ut)
        app._atomic_write_json(app.CREDENTIALS, creds)
        app._atomic_write_json(app.ARTICULATIONS, {"articulations": arts})
        app._atomic_write_json(app.CREDENTIALS_RETIRED, {"Earlier": {"records": [{}], "retired_on": "2026-12-02",
                                                                    "reason": "kept"}})
        lst = os.path.join(tmp, "list.json")
        app._atomic_write_json(lst, {"rows": rows() + [lone]})
        with contextlib.redirect_stdout(io.StringIO()):
            app.pairs_main(["--pairs", lst, "--dry-run"])
        check(set(json.load(open(app.CREDENTIALS_RETIRED, encoding="utf-8"))) == {"Earlier"}
              and not os.path.exists(os.path.join(tmp, "kb")), "a dry run wrote a retire")
        with contextlib.redirect_stdout(io.StringIO()):
            app.pairs_main(["--pairs", lst])
        rec = os.path.join(app.OUT_ROOT, "2026-11-17-pairs")
        ret = json.load(open(app.CREDENTIALS_RETIRED, encoding="utf-8"))
        check(set(ret) == {"Earlier", "Lone"} and ret["Lone"]["records"] == creds["Lone"]
              and ret["Lone"]["retired_on"] == "2026-11-17" and "Lone (Industry Certification)" in ret["Lone"]["reason"],
              "the retired file does not hold the emptied canonical: %r" % ret.get("Lone"))
        check("Lone" not in json.load(open(app.CREDENTIALS, encoding="utf-8")), "the CLI apply left the emptied key")
        ledger = json.load(open(os.path.join(tmp, "kb", "unclassified_fold", "retires.json"), encoding="utf-8"))["retires"]
        check(len(ledger) == 1 and ledger[0]["title"] == "Lone" and ledger[0]["to"] == ["Lone (Industry Certification)"]
              and "pair re-point" in ledger[0]["by"] and "not a nightly fold" in ledger[0]["by"],
              "the retire has no ledger line: %r" % ledger)
        check("`Lone` to `Lone (Industry Certification)`" in open(os.path.join(rec, "validation.md"), encoding="utf-8").read(),
              "the receipt does not name the retire")
        with contextlib.redirect_stdout(io.StringIO()):
            app.pairs_main(["--undo-pairs", rec])
        check(json.load(open(app.CREDENTIALS, encoding="utf-8")) == creds, "--undo-pairs did not put the key back")
        check(set(json.load(open(app.CREDENTIALS_RETIRED, encoding="utf-8"))) == {"Earlier"},
              "--undo-pairs left the key in the retired file")
    finally:
        for k, v in saved.items():
            setattr(app, k, v)
        shutil.rmtree(tmp, ignore_errors=True)


def test_cli_end_to_end():
    """The reviewed path: --pairs --dry-run writes nothing; --pairs writes a receipt; --undo-pairs restores."""
    ut, creds, arts = fixture()
    tmp = tempfile.mkdtemp()
    try:
        paths = {"UNIFIED_TITLES": "unified_titles.json", "CREDENTIALS": "credentials.json",
                 "ARTICULATIONS": "coci_articulations.json"}
        saved = {k: getattr(app, k) for k in list(paths) + ["CREDENTIALS_RETIRED", "RETIRE_ROOT"]}
        saved_out, saved_today = app.OUT_ROOT, app.TODAY
        for k, f in paths.items():
            setattr(app, k, os.path.join(tmp, f))
        app.CREDENTIALS_RETIRED, app.RETIRE_ROOT = os.path.join(tmp, "credentials_retired.json"), tmp
        app.OUT_ROOT = os.path.join(tmp, "out")
        app.TODAY = "2026-11-17"
        app._atomic_write_json(app.UNIFIED_TITLES, ut)
        app._atomic_write_json(app.CREDENTIALS, creds)
        app._atomic_write_json(app.ARTICULATIONS, {"articulations": arts})
        lst = os.path.join(tmp, "list.json")
        app._atomic_write_json(lst, {"rows": rows()})
        before = {f: open(os.path.join(tmp, f), encoding="utf-8").read() for f in paths.values()}
        with contextlib.redirect_stdout(io.StringIO()):
            app.pairs_main(["--pairs", lst, "--dry-run"])
        check(before == {f: open(os.path.join(tmp, f), encoding="utf-8").read() for f in paths.values()},
              "a dry run wrote a file")
        check(not os.path.exists(app.OUT_ROOT), "a dry run wrote a receipt")
        with contextlib.redirect_stdout(io.StringIO()):
            app.pairs_main(["--pairs", lst])
        rec = os.path.join(app.OUT_ROOT, "2026-11-17-pairs")
        check(os.path.isfile(os.path.join(rec, "pair_undo.json")) and os.path.isfile(os.path.join(rec, "validation.md")),
              "the apply wrote no receipt")
        moved = json.load(open(app.UNIFIED_TITLES, encoding="utf-8"))
        check(moved["Carpenter’s Training Center CTCNC CARP 312"]["unified_title"] ==
              "Carpenters Apprenticeship — Scaffold Erector", "the CLI apply did not move CARP 312")
        with contextlib.redirect_stdout(io.StringIO()):
            app.pairs_main(["--undo-pairs", rec])
        after = {f: json.load(open(os.path.join(tmp, f), encoding="utf-8")) for f in paths.values()}
        check(after["unified_titles.json"] == ut and after["credentials.json"] == creds and
              after["coci_articulations.json"]["articulations"] == arts, "--undo-pairs did not restore the files")
    finally:
        for k, v in saved.items():
            setattr(app, k, v)
        app.OUT_ROOT, app.TODAY = saved_out, saved_today
        shutil.rmtree(tmp, ignore_errors=True)


def test_cli_force_undo():
    """COBIx finding 2 at the command line: the plain --undo-pairs refuses and writes nothing; --force leaves the
    changed title whole, restores the rest, and lists what it left in the receipt folder."""
    ut, creds, arts = fixture()
    tmp = tempfile.mkdtemp()
    paths = {"UNIFIED_TITLES": "unified_titles.json", "CREDENTIALS": "credentials.json",
             "ARTICULATIONS": "coci_articulations.json"}
    saved = {k: getattr(app, k) for k in list(paths) + ["CREDENTIALS_RETIRED", "RETIRE_ROOT"]}
    saved_out, saved_today = app.OUT_ROOT, app.TODAY
    try:
        for k, f in paths.items():
            setattr(app, k, os.path.join(tmp, f))
        app.CREDENTIALS_RETIRED, app.RETIRE_ROOT = os.path.join(tmp, "credentials_retired.json"), tmp
        app.OUT_ROOT = os.path.join(tmp, "out")
        app.TODAY = "2026-11-17"
        app._atomic_write_json(app.UNIFIED_TITLES, ut)
        app._atomic_write_json(app.CREDENTIALS, creds)
        app._atomic_write_json(app.ARTICULATIONS, {"articulations": arts})
        lst = os.path.join(tmp, "list.json")
        app._atomic_write_json(lst, {"rows": rows()})
        with contextlib.redirect_stdout(io.StringIO()):
            app.pairs_main(["--pairs", lst])
        rec = os.path.join(app.OUT_ROOT, "2026-11-17-pairs")
        moved = json.load(open(app.UNIFIED_TITLES, encoding="utf-8"))
        moved["Carpenter’s Training Center CTCNC CARP 312"]["reviewed_by"] = "a person"
        app._atomic_write_json(app.UNIFIED_TITLES, moved)
        snap = {f: open(os.path.join(tmp, f), encoding="utf-8").read() for f in paths.values()}
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                app.pairs_main(["--undo-pairs", rec])
            check(False, "the plain --undo-pairs did not refuse a changed title")
        except SystemExit as e:
            check("--force leaves each local title" in str(e), "the refusal does not say what --force does: %s" % e)
        check(snap == {f: open(os.path.join(tmp, f), encoding="utf-8").read() for f in paths.values()},
              "a refused undo wrote a file")
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            app.pairs_main(["--undo-pairs", rec, "--force"])
        after = json.load(open(app.UNIFIED_TITLES, encoding="utf-8"))
        arts2 = json.load(open(app.ARTICULATIONS, encoding="utf-8"))["articulations"]
        check(after["Carpenter’s Training Center CTCNC CARP 312"] ==
              moved["Carpenter’s Training Center CTCNC CARP 312"], "--force overwrote the changed title")
        check(arts2[1]["unified_title"] == "Carpenters Apprenticeship — Scaffold Erector",
              "--force put back the changed title's articulation")
        check(after["Carpenter’s Training Center CTCNC CARP 019"] == ut["Carpenter’s Training Center CTCNC CARP 019"]
              and arts2[0] == arts[0], "--force did not restore the unchanged title")
        lst_skip = json.load(open(os.path.join(rec, "pair_undo_skipped.json"), encoding="utf-8"))
        check({(s["store"], s["key"]) for s in lst_skip} >= {
            ("unified_titles", "Carpenter’s Training Center CTCNC CARP 312"), ("articulations", CTC + " CNST M2")},
            "pair_undo_skipped.json does not list the title and its articulation: %r" % lst_skip)
        check("left unified_titles" in out.getvalue(), "--force did not print what it left")
    finally:
        for k, v in saved.items():
            setattr(app, k, v)
        app.OUT_ROOT, app.TODAY = saved_out, saved_today
        shutil.rmtree(tmp, ignore_errors=True)


def test_naming():
    check(builder.clean_local_title("Intro to Human Resources Management -- (BUS 178)") ==
          "Introduction to Human Resources Management", "Sam's cleaning example failed")
    check(builder.clean_local_title("BASIC LIFE SUPPORT FOR THE HEALTHCARE PROVIDER") ==
          "Basic Life Support for the Healthcare Provider", "SHOUTING-case cleaning failed")
    check(builder.cert_link(["Certified Ethical Hacker (CEH)"], ["EC-Council"]) == "EC-Council CEH Standards",
          "the CEH suffix does not name issuer plus cert")
    check(builder.cert_link(["AP Calculus AB", "Calculus AB AP"], ["College Board"]) == "",
          "AP took a cert suffix (a standardized assessment never does)")
    check(builder.cert_link(["ASE A5 — Brakes"], []) == "ASE A5 Standards", "the ASE suffix is missing")
    check(builder.ctcnc_series(506) == "Insulator" and builder.ctcnc_title_trade(
        "Commercial Blueprint Reading and Mobile Tower Scaffolds") == [], "scaffold as equipment overrode the series")


def test_one_family_spelling():
    """COBIx finding 3 on #3472, then Sam's ruling of 2026-11-18 ("I believe I replaced the / with and to avoid
    formatting issues and should be a general rule for other titles. UA Plumbers and Pipefitters"). The family's
    rungs are keyed "Plumbers and Pipefitters" (Level 1, Sam's key) and "Plumbers/Pipefitters" (Levels 2 and 3): one
    family, spelled the "and" way, so every year assigns to its existing rung key and none goes to a person. A head
    that still differs once the slash reads "and" is a second spelling: the rung keyed under it goes to a person."""
    creds = {"UA Plumbers and Pipefitters Apprenticeship — Level 1": [{"issuing_agency": "UA"}],
             "UA Plumbers/Pipefitters Apprenticeship — Level 2": [{"issuing_agency": "UA"}],
             "UA Plumbers/Pipefitters Apprenticeship — Level 3": [{"issuing_agency": "UA"}]}
    titles = ["UA Local 467 Plumbing and Pipefitting Apprenticeship Year %d" % n for n in (1, 2, 3)]
    arts = [{"course_id": "P%d" % n, "exhibit_id": "MAPICA-UL4P%d-1-001" % n, "exhibit_title": t, "unified_title": None,
             "cpl_type_description": "Other"} for n, t in enumerate(titles, 1)]
    audit = {"title_cards": [{"raw_title": t, "tags": ["unclassified_in_map"]} for t in titles]}
    out = {r["local_title"]: r for r in builder.batch_apprenticeship(xr.Index({}, creds, arts), audit, {})}
    check([out[t]["action"] for t in titles] == ["assign"] * 3,
          "a year of the family did not assign: %r" % [out[t]["action"] for t in titles])
    check(out[titles[0]]["to"] == "UA Plumbers and Pipefitters Apprenticeship — Level 1",
          "Year 1 did not take Sam's Level 1 key: %r" % out[titles[0]]["to"])
    fams = {builder._and_form(out[t]["to"].split(" Apprenticeship — ")[0]) for t in titles}
    check(fams == {"UA Plumbers and Pipefitters"}, "the series resolves to more than one family: %r" % fams)
    check("slash-to-and rename" in out[titles[1]]["reason"] and "slash-to-and" not in out[titles[0]]["reason"],
          "a slash rung does not say the rename re-keys it")
    # A real second spelling (here a capital "And") is still one family's two names: the minority rung goes to a person.
    creds2 = {"UA Plumbers And Pipefitters Apprenticeship — Level 1": [{"issuing_agency": "UA"}],
              "UA Plumbers/Pipefitters Apprenticeship — Level 2": [{"issuing_agency": "UA"}],
              "UA Plumbers/Pipefitters Apprenticeship — Level 3": [{"issuing_agency": "UA"}]}
    out2 = {r["local_title"]: r for r in builder.batch_apprenticeship(xr.Index({}, creds2, arts), audit, {})}
    check(out2[titles[0]]["action"] == "person"
          and out2[titles[0]]["to"] == "UA Plumbers and Pipefitters Apprenticeship — Level 1",
          "a second spelling assigned: %r" % ((out2[titles[0]]["action"], out2[titles[0]]["to"]),))
    check(out2[titles[1]]["action"] == "assign", "the majority spelling stopped assigning")


def test_ctcnc_family_after_rename():
    """After the slash-to-and rename (Sam, 2026-11-18) the CTCNC family is keyed "Drywall and Lather"; a module of the
    Drywall/Lather series re-points to that key instead of going to a person for a missing family."""
    key = "Carpenter’s Training Center CTCNC CARP 150"
    ut = {key: {"unified_title": "Drywall Basics", "confidence_title": 0.5}}
    arts = [{"course_id": "D1", "exhibit_id": "MAPICA-CTCC10-1-001", "exhibit_title": key, "unified_title": "Drywall Basics",
             "cpl_type_description": "Other"}]
    for fam in ("Carpenters Apprenticeship — Drywall/Lather", "Carpenters Apprenticeship — Drywall and Lather"):
        creds = {fam: [{}], "Drywall Basics": [{}]}
        rows = builder.batch_ctcnc(xr.Index(ut, creds, arts))
        check([(r["action"], r["to"]) for r in rows] == [("repoint", fam)],
              "the CTCNC module does not re-point to %r: %r" % (fam, [(r["action"], r["to"]) for r in rows]))


def test_slash_rule_is_one_rule():
    """COBIx on #3472 (comment 6965961839): the builder's family-head and trade-key spelling is kb/slash_titles.py's
    rule, never a second copy. A slash inside a code stays (HVAC/R, A/C), an official phrase keeps its slash, a spaced
    slash between two whole names stays as printed (the plan holds it), and a slash joining words reads "and"."""
    import slash_titles
    cases = {"UA Plumbers/Pipefitters": "UA Plumbers and Pipefitters",
             "Carpenters Apprenticeship — Drywall/Lather": "Carpenters Apprenticeship — Drywall and Lather",
             "IBEW HVAC/R Technician": "IBEW HVAC/R Technician",
             "A/C Systems": "A/C Systems",
             "Fire Apparatus Driver/Operator": "Fire Apparatus Driver/Operator",
             "Wall and Column Forms / Cutting and Burning (Carpentry)":
                 "Wall and Column Forms / Cutting and Burning (Carpentry)",
             "Drywall And Lather / Framing": "Drywall And Lather / Framing"}
    for t, want in cases.items():
        check(builder._and_form(t) == want == slash_titles.ruled_form(t),
              "the builder's slash spelling of %r is %r, not %r" % (t, builder._and_form(t), want))
    check(builder._trade_key("HVAC/R") == "hvac/r" and builder._trade_key("Plumbers/Pipefitters")
          == builder._trade_key("Plumbers  and Pipefitters") == "plumbers and pipefitters",
          "the trade key does not follow the rule: %r" % builder._trade_key("HVAC/R"))
    src = open(builder.__file__, encoding="utf-8").read()
    check('replace("/"' not in src and 're.sub(r"\\s*/\\s*"' not in src,
          "the builder keeps its own copy of the slash rule")


def test_apply_waits_on_slash_rename():
    """COBIx's point 1 on #3472 (comment 6965961839): an assign row whose target spells its family head with a slash
    the rule writes "and" is held by --pairs until the slash-to-and rename has run and the list is rebuilt, so the
    UA Local 467 series never sits under two family names and the apply never creates the slash key again."""
    l1 = "UA Plumbers and Pipefitters Apprenticeship — Level 1"
    l2 = "UA Plumbers/Pipefitters Apprenticeship — Level 2"
    l2_and = "UA Plumbers and Pipefitters Apprenticeship — Level 2"
    slash_plan = {"plan_id": "slash-to-and-2026-11-18", "entries": [{"old": l2, "new": l2_and}], "held": []}
    arts = [{"course_id": "P%d" % n, "exhibit_id": "MAPICA-UL4P%d-1-001" % n,
             "exhibit_title": "UA Local 467 Plumbing and Pipefitting Apprenticeship Year %d" % n,
             "unified_title": None, "cpl_type_description": "Other"} for n in (1, 2)]

    def row(n, to):
        return {"batch": "apprenticeship", "exhibit_id": "MAPICA-UL4P%d-1-001" % n,
                "local_title": "UA Local 467 Plumbing and Pipefitting Apprenticeship Year %d" % n,
                "action": "assign", "from": None, "to": to, "allow_sam_target": True, "target_issuer": None}
    # Before the rename: Year 2's target is the slash key, still a credential. It waits; Year 1 (already "and") lands.
    creds = {l1: [{"issuing_agency": "UA"}], l2: [{"issuing_agency": "UA"}]}
    _, _, _, _, rep = xr.apply_rows([row(1, l1), row(2, l2)], {}, creds, arts, slash_plan=slash_plan)
    held = {h["local_title"][-6:]: h["why"] for h in rep["held"]}
    check([a["to"] for a in rep["applied"]] == [l1], "the 'and' rung did not apply alone: %r" % rep["applied"])
    check("Year 2" in held and "waits on the rename" in held["Year 2"] and l2_and in held["Year 2"],
          "the slash rung was not held for the rename: %r" % held)
    # After the rename, before a rebuild: the slash key is gone. The stale row is still held and creates nothing.
    creds_after = {l1: [{"issuing_agency": "UA"}], l2_and: [{"issuing_agency": "UA"}]}
    _, creds2, _, _, rep2 = xr.apply_rows([row(2, l2)], {}, creds_after, arts, slash_plan=slash_plan)
    check(not rep2["applied"] and "rename has run" in rep2["held"][0]["why"] and l2 not in creds2,
          "a stale slash row after the rename was not held, or re-created the slash key: %r" % rep2["held"])
    # After the rebuild the row names the "and" key and applies.
    _, _, _, _, rep3 = xr.apply_rows([row(2, l2_and)], {}, creds_after, arts, slash_plan=slash_plan)
    check([a["to"] for a in rep3["applied"]] == [l2_and], "the rebuilt row did not apply: %r" % rep3["held"])
    # A new key with a word slash is held too; a code slash is not.
    _, _, _, _, rep4 = xr.apply_rows([row(1, "UA Welder/Fitter Apprenticeship — Year 1"),
                                      row(2, "UA HVAC/R Apprenticeship — Year 1")], {}, {}, arts,
                                     slash_plan=slash_plan)
    check([h["local_title"][-6:] for h in rep4["held"]] == ["Year 1"] and "new key" in rep4["held"][0]["why"]
          and [a["to"] for a in rep4["applied"]] == ["UA HVAC/R Apprenticeship — Year 1"],
          "a minted slash key or a code slash was misread: %r" % rep4["held"])
    # The committed list against the committed plan, rebuilt after the slash-to-and rename ran (commit 64f13edc,
    # S679, 2026-11-18): UA Local 467 Years 2 and 3 now assign to the "and" keys and the 14 CTCNC modules re-point
    # under "Carpenters Apprenticeship — Drywall and Lather", so no row of the committed list waits on the rename.
    # Before the rename those 16 rows waited (590 applied, 89 held in the dry run; 606 and 73 after).
    doc = json.load(open(xr.LIST_PATH, encoding="utf-8"))
    ut = json.load(open(app.UNIFIED_TITLES, encoding="utf-8"))
    cr = json.load(open(app.CREDENTIALS, encoding="utf-8"))
    ar = json.load(open(app.ARTICULATIONS, encoding="utf-8")).get("articulations") or []
    decided = xr.plan(doc["rows"], ut, cr, ar)
    waits = [r for r in decided if (r["_held"] or "").startswith("slash-to-and")]
    check(waits == [], "the committed list has rows waiting on the slash rename: %r"
          % sorted((r["batch"], r["local_title"], r["to"]) for r in waits))
    check(not any("/" in (r.get("to") or "") and slash_titles.ruled_form(r["to"]) != r["to"] for r in doc["rows"]
                  if r["action"] in xr.APPLIED_ACTIONS),
          "an applicable row of the committed list names a slash key the rule spells with 'and'")
    dry = [r for r in decided if r["batch"] == "ctcnc" and r["to"] == "Carpenters Apprenticeship — Drywall and Lather"
           and r["action"] == "repoint"]
    check(len(dry) == 14 and all(not r["_held"] for r in dry),
          "the 14 CTCNC drywall modules do not apply under 'Drywall and Lather': %r" % [r["_held"] for r in dry])
    # A repoint row onto a slash key that is still a credential waits; after the rename it still waits (stale).
    rp = {"batch": "ctcnc", "exhibit_id": CTC, "local_title": "Carpenter’s Training Center CTCNC CARP 150",
          "action": "repoint", "from": "Drywall Basics", "to": "Carpenters Apprenticeship — Drywall/Lather"}
    ut5 = {rp["local_title"]: {"unified_title": "Drywall Basics", "source_exhibit_ids": [CTC]}}
    arts5 = [{"course_id": "D1", "exhibit_id": CTC, "exhibit_title": rp["local_title"],
              "unified_title": "Drywall Basics", "cpl_type_description": "Other"}]
    plan5 = {"plan_id": "slash-to-and-2026-11-18", "held": [],
             "entries": [{"old": rp["to"], "new": "Carpenters Apprenticeship — Drywall and Lather"}]}
    for creds5 in ({rp["to"]: [{}], "Drywall Basics": [{}]},
                   {"Carpenters Apprenticeship — Drywall and Lather": [{}], "Drywall Basics": [{}]}):
        _, c5, _, _, rep5 = xr.apply_rows([rp], ut5, creds5, arts5, slash_plan=plan5)
        check(not rep5["applied"] and rep5["held"] and rep5["held"][0]["why"].startswith("slash-to-and")
              and (rp["to"] in creds5) == (rp["to"] in c5),
              "a repoint onto a slash key was not held, or minted the slash key: %r" % rep5["held"])


def test_no_repoint_key_fails_slash_check():
    """The S679 conductor on #3472, 2026-11-18: no re-point creates a canonical key that `kb/slash_titles.py --check`
    would fail. A new key is written kb/slash_titles.ruled_form (a word slash reads "and", the source's capitalization
    kept), a C-ID descriptor title keeps its printed slash as an official name, and a name the rule holds for a person
    (two whole names) is never minted. The builder, the apply and --check read one function, slashes()."""
    import slash_titles as st
    idx = xr.Index({}, {"Existing/Key": [{}]}, [])
    cases = {"Fire Service in-Service Training/EMS": ("Fire Service in-Service Training and EMS", None),
             "Algebra/Trigonometry-Based Physics A": ("Algebra/Trigonometry-Based Physics A", None),
             "Microcomputer Specialist/A+ Training (CompTIA A+ Standards)":
                 ("Microcomputer Specialist and A+ Training (CompTIA A+ Standards)", None),
             "Welding for HVAC/R": ("Welding for HVAC/R", None),
             "Existing/Key": ("Existing/Key", None)}
    for name, want in cases.items():
        check(builder._new_key(name, idx) == want, "the new key for %r is %r, not %r"
              % (name, builder._new_key(name, idx), want))
    key, why = builder._new_key("Emergency Medical Responder (EMR) / Healthcare Provider CPR", idx)
    check(key is None and "two whole names" in (why or ""), "a whole-names slash was minted: %r" % key)
    check("Algebra/Trigonometry-Based Physics A" in st.OFFICIAL_CID_TITLES
          and st.read("Algebra/Trigonometry-Based Physics A")["kind"] == "official",
          "the C-ID descriptor title PHYS 105 is not an official name")
    # The committed list: every applied row's new key passes the guard, before and after the dry-run apply.
    doc = json.load(open(xr.LIST_PATH, encoding="utf-8"))
    ut = json.load(open(app.UNIFIED_TITLES, encoding="utf-8"))
    cr = json.load(open(app.CREDENTIALS, encoding="utf-8"))
    ar = json.load(open(app.ARTICULATIONS, encoding="utf-8")).get("articulations") or []
    plan = st.load_plan() or {}
    new = sorted({r["to"] for r in doc["rows"] if r["action"] in xr.APPLIED_ACTIONS | {"tap_only"}
                  and r.get("to") and r["to"] not in cr})
    check(not [t for t in new if st.ruled_form(t) != t or st.uncovered({t: [{}]}, plan)],
          "a re-point creates a key the slash rule spells otherwise or --check fails: %r"
          % [t for t in new if st.ruled_form(t) != t or st.uncovered({t: [{}]}, plan)][:5])
    _, cr2, _, _, _ = xr.apply_rows(doc["rows"], ut, cr, ar)
    check(st.uncovered(cr2, plan) == st.uncovered(cr, plan) == [],
          "after the dry-run apply, --check fails: %r" % st.uncovered(cr2, plan)[:5])
    # The 28 S679 named: 26 written "and", 2 C-ID descriptor titles kept; the whole-names one goes to a person.
    split = [r for r in doc["rows"] if r["batch"] == "split" and r["action"] == "repoint"]
    fire = Counter(r["to"] for r in split if r["to"].startswith("Fire Service in-Service Training "))
    check(fire == Counter({"Fire Service in-Service Training and Command & Control": 6,
                           "Fire Service in-Service Training and Administration": 5,
                           "Fire Service in-Service Training and Special Operations": 5,
                           "Fire Service in-Service Training and EMS": 4,
                           "Fire Service in-Service Training and Operations": 4}),
          "the Fire Service in-Service Training names moved: %r" % dict(fire))
    check(sorted(r["to"] for r in split if r["to"].startswith("Algebra/")) ==
          ["Algebra/Trigonometry-Based Physics A", "Algebra/Trigonometry-Based Physics B"],
          "the C-ID physics descriptor titles lost their slash")
    emr = [r for r in doc["rows"] if r["batch"] == "split" and r.get("course_id") == "EMST M10JM"]
    check(emr and all(r["action"] == "person" and r["to"] is None and "two whole names" in r["reason"] for r in emr),
          "the EMR / Healthcare Provider CPR split was not sent to a person: %r" % emr)


def test_committed_list():
    """The committed list's own counts, pinned at what this session measured on origin/main 2026-11-17 (no MAP
    snapshot in the sandbox). COBIx's figure sits beside each; where they differ the reason is the comment."""
    doc = json.load(open(xr.LIST_PATH, encoding="utf-8"))
    rs = doc["rows"]
    got = {b: Counter(r["action"] for r in rs if r["batch"] == b) for b in doc["counts"]["by_batch"]}
    check({b: dict(c) for b, c in got.items()} == doc["counts"]["by_batch"], "the list's counts disagree with its rows")
    keys = [(r["exhibit_id"], r["local_title"]) for r in rs if r["action"] in xr.APPLIED_ACTIONS]
    check(len(keys) == len(set(keys)), "an applicable pair is on the list twice")
    ctc = [r for r in rs if r["batch"] == "ctcnc"]
    # COBIx 121 re-point, 3 CTCNC tap-only (of 14; the other 11 are not CTCNC), 1 CTCNC person (FA/C). Equal.
    check(got["ctcnc"]["repoint"] == 121 and got["ctcnc"]["tap_only"] == 3, "CTCNC counts moved: %r" % got["ctcnc"])
    fam = Counter(r["to"].split(" — ")[1] for r in ctc if r["action"] == "repoint")
    want = {"Carpenter": 17, "Pile Driver": 16, "Millwright": 16, "Cabinetmaker": 16, "Drywall and Lather": 14,
            "Acoustical Installer": 12, "Scaffold Erector": 12, "Modular Installer": 8, "Insulator": 6,
            "Hardwood Floor Layer": 2, "Shingler": 2}
    check(dict(fam) == want, "the CTCNC family table moved: %r" % dict(fam))
    # COBIx's prose says all 121 carry MAPICA-CTCC10-1-001; his own CSV and the record put the three Rigging modules
    # (CARP 019, 312, 608) on MAPICA-CTCC7/8/9-1-001. Measured: 118 + 3.
    ids = Counter(r["exhibit_id"] for r in ctc if r["action"] == "repoint")
    check(ids[CTC] == 118 and sum(ids.values()) == 121, "the CTCNC exhibit ids moved: %r" % dict(ids))
    by_from = {}
    for r in ctc:
        if r["action"] == "repoint":
            by_from.setdefault(r["from"], set()).add(r["to"])
    check(len(by_from.get("Blueprint Reading-Residential", ())) == 4 and len(by_from.get("Rigging", ())) == 3,
          "the shared CTCNC canonicals do not split to different families")
    # Apprenticeship: COBIx 15 clear. Measured 13 keyed + 2 that clear by the rule but carry no exhibit id in the
    # committed record (UA Local 467 and Local 62 Plumbing and Pipefitting Journeyperson): rebuild with --map.
    # UA Local 467 Years 1 to 3 assign to the "UA Plumbers and Pipefitters Apprenticeship" Level 1 to 3 keys, one
    # family under Sam's 2026-11-18 slash-to-and ruling, now that the rename has run (13 assign, 2 person: the two
    # Journeyperson rows with no exhibit id).
    appr = [r for r in rs if r["batch"] == "apprenticeship"]
    check(got["apprenticeship"]["assign"] == 13 and sum(1 for r in appr if r["action"] == "person" and r["to"]) == 2,
          "apprenticeship counts moved: %r" % got["apprenticeship"])
    ua = [r for r in appr if r["local_title"].startswith("UA Local 467 Plumbing") and r["action"] == "assign"]
    check(len(ua) == 3 and {builder._and_form(r["to"].split(" Apprenticeship — ")[0]) for r in ua}
          == {"UA Plumbers and Pipefitters"},
          "the UA Local 467 series does not resolve to the one 'and' family: %r" % [r["to"] for r in ua])
    check(sorted(r["to"] for r in ua) == ["UA Plumbers and Pipefitters Apprenticeship — Level %d" % n for n in (1, 2, 3)],
          "UA Local 467 Years 1 to 3 are not assigned to the 'and' Level 1 to 3 keys: %r" % [r["to"] for r in ua])
    check(sum(1 for r in appr if r.get("minted")) == 7, "COBIx's mints are 7 (his text says eight but lists seven)")
    # The 710: COBIx 2 re-points (CULART010, FLIGHT 101): equal. Confirm-as-is: COBIx 369 of the 710; measured 371
    # titles over every unreviewed title below 0.80, since his first typographic pass (407) is not in the repo.
    low = [r for r in rs if r["batch"] == "low_confidence"]
    check(sorted(r["local_title"] for r in low if r["action"] == "repoint") == ["CULART010", "FLIGHT 101"],
          "the two low-confidence re-points moved")
    check(len({r["local_title"] for r in low if r["action"] == "confirm"}) == 371, "confirm-as-is title count moved")
    # Split: COBIx 265 mixed (146 title grain, 39 more at exhibit grain, 70 Sam, 10 person). Measured 219: 2,784 local
    # titles carry no exhibit id in the committed record (COBIx typed them from MAP's snapshot), and 59 canonicals
    # COBIx counts as splittable name the graded side with the current canonical itself, which moves nothing.
    sc = doc["counts"]["split_canonicals"]
    check(sc["mixed"] == 219, "split mixed count moved: %r" % sc)
    check(all(r["to"] is None for r in rs if r["batch"] == "split" and r["action"] == "person"),
          "a person row carries a target")


if __name__ == "__main__":
    test_pairs()
    test_held_sibling_never_moves()
    test_created_title_needs_a_credited_course()
    test_force_undo_skips_whole()
    test_cert_twin_keeps_a_listings_issuer()
    test_emptied_title_is_retired()
    test_cli_end_to_end()
    test_cli_force_undo()
    test_naming()
    test_one_family_spelling()
    test_ctcnc_family_after_rename()
    test_slash_rule_is_one_rule()
    test_apply_waits_on_slash_rename()
    test_no_repoint_key_fails_slash_check()
    test_committed_list()
    if FAILS:
        sys.exit("%d failure(s)" % len(FAILS))
    print("exhibit_repoint_test: all checks passed")
