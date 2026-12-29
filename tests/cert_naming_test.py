#!/usr/bin/env python3
"""cert_naming_test.py — an exhibit based on a certification is named by the certification.

Sam's ruling of 2026-11-11 (kb/cert_naming.py): the certification's official name first and its code in
parentheses, "Medium/Heavy Truck Parts Specialist (ASE P1)"; the program name does not lead. What this
pins, each a way the ruling could fail without an error:

  the rule    a new ASE card is proposed in the format, and a title already in the format gets no card
              again (the card that kept returning to Another look);
  no rename   a title in the reference under an older form is never moved by a card or by the builders:
              it is listed in the rename batch, and only a saved approval takes it out;
  the batch   program-first, code-first, missing-code and two-titles-for-one-certification rows, the
              title that leads a group, and what is left to a card or already decided;
  the alias   an applied rename keeps the old title searchable, in the Exhibits index and in the public
              Credential Catalog's records.

Run from the repo root:
    python3 tests/cert_naming_test.py
"""
import hashlib
import json
import os
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import cert_naming as cn  # noqa: E402
import credential_aliases  # noqa: E402
import _build_exhibits_related as rel  # noqa: E402
import _sweep_exhibit_titles as sw  # noqa: E402

results = []
ASE = cn.ASE_ISSUER
CCC = "California Community Colleges"


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


def write(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f)


def digest(path):
    with open(path, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()


# ── the format ──
check("Sam's ruling for the card reads from the table", cn.ase_title("P1") == "Medium/Heavy Truck Parts Specialist (ASE P1)")
check("the rule records who set it, when, his words and the three paths in its notes",
      cn.RULE["set_by"] == "Sam" and cn.RULE["date"] == "2026-11-11" and "official name first" in cn.RULE["words"]
      and len(cn.RULE["notes"]) == 5 and "mirrored" in cn.RULE["notes"][1] and "CX CPL notation" in cn.RULE["notes"][2]
      and "existing articulation" in cn.RULE["notes"][3] and "not under the program" in cn.RULE["notes"][4])
check("a title in the format fits", cn.ase_read("Brakes (ASE A5)")["kind"] == "fits")
got = cn.ase_read("Automotive Technology (ASE A5 Brakes)", CCC)
check("a program name in front is program-first, with the certification's name proposed",
      got["kind"] == "program-first" and got["proposed"] == "Brakes (ASE A5)", got)
got = cn.ase_read("ASE A5 — Brakes", ASE)
check("the code in front is code-first", got["kind"] == "code-first" and got["proposed"] == "Brakes (ASE A5)", got)
# The filing of 2026-12-04 made each dash a colon, and 17 certifications then read as "more than one test" with no name
# proposed, 4 more as wrongly named over the dash alone (found 2026-12-29 on the Exhibits list, Waiting for a rename).
got = cn.ase_read("ASE A5: Brakes")
check("a colon after the code reads as a dash does: code-first, one test, its name proposed",
      got["kind"] == "code-first" and got["codes"] == ["A5"] and got["proposed"] == "Brakes (ASE A5)", got)
got = cn.ase_read("Military Tactical Wheeled Vehicle: Drive Train (ASE MIL3)")
check("a colon where the official name prints a dash is no wrong name", got["kind"] == "fits", got)
check("two tests before the colon stay several, with nothing proposed",
      cn.ase_read("ASE C1 or G1: Service Consultant or Auto Maintenance and Light Repair")["kind"] == "several")
got = cn.ase_read("ASE C1 — Service Consultant", ASE)
check("the proposed name is ASE's official one, not the reference's wording",
      got["proposed"] == "Automobile Service Consultant (ASE C1)", got)
got = cn.ase_read("Heating and Air Conditioning", ASE)
check("an ASE title with no code takes the one test its words name",
      got["kind"] == "missing-code" and got["proposed"] == "Heating and Air Conditioning (ASE A7)", got)
got = cn.ase_read("Automotive Braking Systems", ASE)
check("words that fit two tests (A5 and T4 are both Brakes) propose nothing", got["kind"] == "missing-code" and got["proposed"] == "", got)
for t in ("ASE Bundle — A4, A5", "ASE Master Automobile Technician (A1–A8 + L1)", "ASE A2 + A3 + A6 — Transmission, Drive Train, and Electrical",
          "ASE C1 or G1 — Service Consultant or Auto Maintenance and Light Repair", "ASE Master Automobile Technician"):
    got = cn.ase_read(t, ASE)
    check("more than one test has no single name: " + t, got["kind"] == "several" and got["proposed"] == "", got)
# ── ASE's Military Tactical Wheeled Vehicle series (Sam, 2026-11-11: "adjust the canonical title to match the official
# ASE titles"): each of the eight is named in the format, with the series, so none reads as a T-series truck test ──
MIL_WANT = {
    "MIL1": "Military Tactical Wheeled Vehicle – Military Fundamentals (ASE MIL1)",
    "MIL2": "Military Tactical Wheeled Vehicle – Diesel Engines (ASE MIL2)",
    "MIL3": "Military Tactical Wheeled Vehicle – Drive Train (ASE MIL3)",
    "MIL4": "Military Tactical Wheeled Vehicle – Chassis (ASE MIL4)",
    "MIL5": "Military Tactical Wheeled Vehicle – Suspension, Steering, and Hydraulics (ASE MIL5)",
    "MIL6": "Military Tactical Wheeled Vehicle – Electrical/Electronic Systems (ASE MIL6)",
    "MIL7": "Military Tactical Wheeled Vehicle – Heating, Ventilation and Air Conditioning (ASE MIL7)",
    "MIL8": "Military Tactical Wheeled Vehicle – Preventive Maintenance Checks and Services (ASE MIL8)",
}
check("the eight MIL titles are written in the format, the series named",
      {c: cn.ase_title(c) for c in cn.MIL} == MIL_WANT, {c: cn.ase_title(c) for c in cn.MIL})
check("a MIL title in the format fits", all(cn.ase_read(t, ASE)["kind"] == "fits" for t in MIL_WANT.values()))
got = cn.ase_read("ASE MIL7 — Heating, Ventilation & Air Conditioning", ASE)
check("a MIL code in front is code-first, the official name proposed",
      got["kind"] == "code-first" and got["proposed"] == MIL_WANT["MIL7"], got)
got = cn.ase_read("Drive Train (ASE MIL3)", ASE)
check("a MIL title without the series is a wrong name", got["kind"] == "wrong-name" and got["proposed"] == MIL_WANT["MIL3"], got)
check("the MIL names take no word-match from the truck and car tests",
      cn.code_by_words("Diesel Engines") == "T2" and cn.code_by_words("Drive Train") == "T3"
      and cn.code_by_words("Heating and Air Conditioning") == "A7")
check("a MIL code is read as one code, never as its last letter and digit",
      cn.ase_read("ASE MIL6 — Electrical/Electronic Systems", ASE)["codes"] == ["MIL6"])
check("a title that is not ASE's is not read",cn.ase_read("Phase Change Materials", CCC) is None
      and cn.ase_read("CompTIA A+", "CompTIA") is None)
check("a new proposal goes out in the format; any other title goes out as it came",
      cn.canonical("Automotive Technology (ASE A7 Heating and Air Conditioning)") == "Heating and Air Conditioning (ASE A7)"
      and cn.canonical("ASE A1 — Engine Repair") == "Engine Repair (ASE A1)" and cn.canonical("Guitar 1") == "Guitar 1")
check("the families after ASE wait their turn, in Sam's order",
      [f["short"] for f in cn.FAMILIES] == ["ASE", "CompTIA", "AWS", "NCCER"] and [f["active"] for f in cn.FAMILIES] == [True, False, False, False])

# ── the sweep's rule ──
P1 = "Noncredit for AUTO P1"
got = sw.rule_ase(P1, "Automotive Technology (ASE P1 Medium-Heavy Truck Parts Specialist certification)", {}, True)
check("the card that kept returning is proposed as Sam ruled it", got and got[0] == "Medium/Heavy Truck Parts Specialist (ASE P1)", got)
check("and once it carries that title, it gets no card again", sw.rule_ase(P1, "Medium/Heavy Truck Parts Specialist (ASE P1)", {}, True) is None)
check("a title that names the right test in the older form is the batch's, never a card's",
      sw.rule_ase("Noncredit for AUTO A5", "Automotive Technology (ASE A5 Brakes)", {}, True) is None)
got = sw.rule_ase("Noncredit for AUTO A5", "Brakes", {}, True)
check("a new ASE card is proposed in the format, the program name gone", got and got[0] == "Brakes (ASE A5)", got)
check("the sweep's rule carries the ruling and its notes for the Rules view",
      sw.RULES[0]["id"] == "ase" and sw.RULES[0]["ruling"]["date"] == "2026-11-11" and sw.RULES[0]["notes"] == cn.RULE["notes"])
check("no other rule rewrites the format", sw.propose(P1, "Medium/Heavy Truck Parts Specialist (ASE P1)", {}, True)
      == ("Medium/Heavy Truck Parts Specialist (ASE P1)", []))


# ── the batch, on a fixture ──
def fixture(root, overlay=None):
    stamp = {"reviewed_by": "slee@cccco.edu", "reviewed_at": "2026-10-31T10:00:00+00:00"}
    titles = {
        "ASE A5 cert": "ASE A5 — Brakes", "ASE A5 certificate (Brakes)": "ASE A5 — Brakes",
        "Noncredit for AUTO A5": "Automotive Technology (ASE A5 Brakes)",
        "Noncredit for AUTO A7": "Automotive Technology (ASE A7 Heating and Air Conditioning)",
        "ASE A4 A5 bundle": "ASE Bundle — A4, A5",
        "Noncredit for AUTO P1": "Automotive Technology (ASE P1 Medium-Heavy Truck Parts Specialist certification)",
        "Noncredit for AUTO A1": "Engine Repair (ASE A1)",
        "Guitar I": "Guitar 1",
    }
    write(os.path.join(root, "kb", "unified_titles.json"),
          {raw: dict(stamp, unified_title=t, source_exhibit_ids=["X-" + raw]) for raw, t in titles.items()})
    issuer = {"ASE A5 — Brakes": ASE, "ASE Bundle — A4, A5": ASE}
    write(os.path.join(root, "kb", "credentials.json"),
          {t: [{"issuing_agency": issuer.get(t, CCC)}] for t in set(titles.values())})
    write(os.path.join(root, "kb", "unclassified_assignments.json"),
          {"assignments": {"Smog check local": {"unified_title": "Smog Check Inspector", "issuing_agency": "Bureau of Automotive Repair"}}})
    write(os.path.join(root, "kb", "exhibits_review.json"), {"held": [{"raw": "Held", "title": "Held Proposal", "issuer": ""}]})
    write(os.path.join(root, "kb", "exhibits_adoption.json"), {"colleges": ["College %d" % n for n in range(10)], "credentials": {"ASE A5 — Brakes": {"a": {"3": [], "9": []}}}})
    write(os.path.join(root, "kb", "exhibits_sweep.json"),
          {"cards": [{"current": "Automotive Technology (ASE P1 Medium-Heavy Truck Parts Specialist certification)"}]})
    write(os.path.join(root, "kb", "credential_review_overlay.json"), {"overrides": overlay or {}})
    write(os.path.join(root, "kb", "cred_rename_out", "2026-07-08", "alias_map.json"),
          {"_applied_at": "2026-07-08T12:00:00Z", "renames": {"Guitar I": "Guitar One"}, "merges": {}})
    write(os.path.join(root, "kb", "cred_rename_out", "2026-10-01", "alias_map.json"),
          {"_applied_at": "2026-10-01T12:00:00Z", "renames": {"Guitar One": "Guitar 1"}, "merges": {"Class Guitar": "Guitar 1"}})
    write(os.path.join(root, "kb", "cred_rename_out", "2026-11-01", "alias_map.json"),
          {"renames": {"Never Applied": "Guitar 1"}, "merges": {}})


tmp = tempfile.mkdtemp(prefix="cert-naming-test-")
try:
    fixture(tmp)
    before = {f: digest(os.path.join(tmp, "kb", f)) for f in ("unified_titles.json", "credentials.json")}
    d = rel.build(tmp)
    after = {f: digest(os.path.join(tmp, "kb", f)) for f in before}
    check("building the batch renames nothing: the reference's files are untouched", before == after)
    # Sam, 2026-12-26, on 3D Animation 1: a save on a credential is its title's review. The row says whose kind it was, never who.
    some = sorted((t[0] for t in d["titles"]), key=str.lower)[:3]
    write_js = "window.CPL_CREDENTIAL_REFERENCE = " + json.dumps({"unified_titles": [
        {"ut": some[0], "issuer": "", "curated_by": "someone@example.org"}, {"ut": some[1], "issuer": "", "curated_by": "a-batch@bot"}, {"ut": some[2], "issuer": "A"}]}) + ";"
    with open(os.path.join(tmp, "credential_reference_data.js"), "w", encoding="utf-8") as fh:
        fh.write(write_js)
    marked = rel.build(tmp)
    was, now = {t[0]: t for t in d["titles"]}, {t[0]: t for t in marked["titles"]}
    check("a title's row carries a person's save as 2 and a batch's as 1, and a title nobody saved carries neither",
          [(now[t] + [[]] * 8)[7] for t in some] == [2, 1, []], [now[t] for t in some])
    # The issuer index is left out of the comparison: a saved issuer, an empty one included, wins over the classifier's.
    facts = lambda t: [x for n, x in enumerate((t + [[]] * 7)[:7]) if n != 1]
    check("the mark sits after every other fact, and each of those keeps its own place", all(facts(now[t]) == facts(was[t]) for t in some), [(was[t], now[t]) for t in some])
    check("the file names nobody who saved", "example.org" not in json.dumps(marked) and "@bot" not in json.dumps(marked["titles"]))
    os.replace(os.path.join(tmp, "credential_reference_data.js"), os.path.join(tmp, "reference_done.txt"))
    b = d["batches"][0]
    rows = {r["current"]: r for r in b["rows"]}
    check("the batch is ASE's, in the format's words", b["id"] == "ase" and b["format"] == "<Official cert name> (ASE <code>)")
    check("a title already in the format is counted and left out", b["fits"] == 1 and "Engine Repair (ASE A1)" not in rows)
    check("a title with its own open card in Another look is left to that card",
          b["left_to_cards"] == 1 and not any("P1" in t for t in rows))
    r = rows.get("ASE A5 — Brakes") or {}
    check("a row carries the current and proposed titles, the local titles, the colleges that articulate it and its exhibits",
          r.get("proposed") == "Brakes (ASE A5)" and r.get("locals") == 2 and r.get("adopted") == 2 and len(r.get("ids") or []) == 2, r)
    r2 = rows.get("Automotive Technology (ASE A5 Brakes)") or {}
    check("two titles for one certification share a proposed title; ASE's own title leads and the other folds into it",
          r.get("merge") is False and r2.get("merge") is True and r2.get("twins") == ["ASE A5 — Brakes"]
          and "one of 2 titles" in r2.get("why", ""), (r, r2))
    r3 = rows.get("ASE Bundle — A4, A5") or {}
    check("a bundle is listed with no proposed title", r3.get("kind") == "several" and r3.get("proposed") == "", r3)
    check("every undecided row is marked rename pending for the side panel",
          d["pending"].get("ASE A5 — Brakes") == "Brakes (ASE A5)" and "ASE Bundle — A4, A5" in d["pending"]
          and "Engine Repair (ASE A1)" not in d["pending"])
    check("the families that wait are named", d["waiting"] == ["CompTIA", "AWS", "NCCER"])
    idx = {row[0]: row for row in d["titles"]}
    check("the index carries every title with its issuer, local titles, colleges and whether it is in the reference",
          idx["ASE A5 — Brakes"][1:5] == [d["issuers"].index(ASE), 2, 2, 0], idx["ASE A5 — Brakes"])
    check("a title saved or held but not yet folded is proposed, with its issuer",
          idx["Smog Check Inspector"][4] == 1 and d["issuers"][idx["Smog Check Inspector"][1]] == "Bureau of Automotive Repair"
          and idx["Held Proposal"][4] == 1)
    check("a renamed title keeps the names it carried, oldest first, through a second rename and a merge",
          idx["Guitar 1"][5] == ["Guitar I", "Guitar One", "Class Guitar"], idx["Guitar 1"])
    aka = credential_aliases.load(tmp)
    check("a snapshot that was never applied names no alias", "Never Applied" not in aka.get("Guitar 1", []) and "Guitar One" not in aka)

    # A saved approval or a skip takes a row out; nothing else does.
    fixture(tmp, {"ASE A5 — Brakes": {"unified_title_override": "Brakes (ASE A5)"},
                  "Automotive Technology (ASE A7 Heating and Air Conditioning)": {"cert_rename_kept": "Heating and Air Conditioning (ASE A7)"},
                  "ASE Bundle — A4, A5": {"cert_rename_kept": "Some other proposal"}})
    d2 = rel.build(tmp)
    left = [r["current"] for r in d2["batches"][0]["rows"]]
    check("an approved row and a skipped row leave the batch; a skip of some other proposal does not",
          left == ["Automotive Technology (ASE A5 Brakes)", "ASE Bundle — A4, A5"], left)
    check("and the approved title is no longer marked rename pending", "ASE A5 — Brakes" not in d2["pending"])
finally:
    shutil.rmtree(tmp, ignore_errors=True)

# ── each local exhibit's path and assessor (Sam's rulings on #3110, 2026-11-11) ──
import exhibit_paths as ep  # noqa: E402
check("the path is read from the MAP exhibit id, in each of the spellings MAP writes",
      [ep.path_of(i) for i in ("MAPICI-ASE1-1-001", "CPLICI-ASE5-1-001", "MAPCXS-O3(C2-1-001", "MAPCxS-3CDA-1-001",
                               "MAPCBEH-EARS-1-001", "MAPSAH-ASA-1-1-001", "MAPPRS-PFA--1-001", "MAPMM-ATT+-1-001", "MAPOS-A0CA-1-001")]
      == ["ic", "ic", "cx", "cx", "cx", "sa", "pr", "other", "other"])
check("an id that is not MAP's has no path", ep.path_of("AR-1406-0090") == "" and ep.path_of("") == "")
check("who assessed follows the path: the issuer for the certificate and the exam score, the college for its own exam and a portfolio",
      [ep.PATHS[k][1] for k in ("ic", "sa", "cx", "pr")] == ["issuer", "issuer", "college", "college"])
check("a title's exhibits are tallied by path, each id once",
      ep.tally(["MAPICI-A-1-001", "MAPICI-A-1-001", "MAPCXS-B-1-001", "MAPCxS-C-1-001", "ACE-1"]) == [["ic", 1], ["cx", 2]])
check("a title whose exhibits were assessed by the issuer and by a college is mixed; one path alone is not",
      ep.mixed([["ic", 9], ["cx", 2]]) and not ep.mixed([["cx", 5], ["pr", 1]]) and not ep.mixed([["ic", 3]]))
tmp2 = tempfile.mkdtemp(prefix="cert-naming-paths-")
try:
    fixture(tmp2)
    write(os.path.join(tmp2, "kb", "exhibits_adoption.json"), {"colleges": ["College %d" % n for n in range(10)], "credentials": {"ASE A5 — Brakes": {
        "a": {"3": []}, "x": [["MAPICI-ASE5-1-001", "ASE A5", 3.0], ["MAPCXS-BRAK-1-001", "Brakes Cx", 3.0]]}}})
    d3 = rel.build(tmp2)
    row = {r[0]: r for r in d3["titles"]}["ASE A5 — Brakes"]
    brow = {r["current"]: r for r in d3["batches"][0]["rows"]}["ASE A5 — Brakes"]
    check("the index and the batch row carry the title's exhibits by path, and the file says what each path means",
          row[6] == [["ic", 1], ["cx", 1]] and brow["paths"] == row[6] and d3["paths"]["cx"] == {"words": "credit by exam", "assessed_by": "college"}, (row, brow.get("paths")))
finally:
    shutil.rmtree(tmp2, ignore_errors=True)
with open(os.path.join(ROOT, "docs", "reference", "canonical_credential_model.md"), encoding="utf-8") as f:
    note = f.read()
with open(os.path.join(ROOT, "kb", "governance_register.json"), encoding="utf-8") as f:
    reg = json.load(f)
check("the model is written down and registered with Governance",
      "The canonical title carries the credential's issuer" in note and any(x["id"] == "DR-34" for x in reg["decision_rights"]))

# ── the readers ──
with open(os.path.join(ROOT, "kb", "_apply_credential_review.py"), encoding="utf-8") as f:
    sync = f.read()
check("the sync carries a skipped row to the overlay, and a skip does not stamp the credential as reviewed",
      '"cert_rename_kept"' in sync and "DECISION_ONLY" in sync)
with open(os.path.join(ROOT, "kb", "_build_adopt_page.py"), encoding="utf-8") as f:
    adopt = f.read()
with open(os.path.join(ROOT, "library", "adopt", "adopt.js"), encoding="utf-8") as f:
    adopt_js = f.read()
check("the public Credential Catalog carries the earlier titles and searches them",
      'rec["aka"] = aka[ut]' in adopt and '(c.aka || []).join(" ")' in adopt_js)
with open(os.path.join(ROOT, "kb", "governance_surface_map.json"), encoding="utf-8") as f:
    gov = f.read()
check("the skip field is mapped to the decision right the other Exhibits fields carry", '"field:kb_curation.cert_rename_kept": "DR-07"' in gov)
for wf in ("cer-procedures.yml", "daily-dashboard.yml"):
    with open(os.path.join(ROOT, ".github", "workflows", wf), encoding="utf-8") as f:
        y = f.read()
    # The daily's build commands live in scripts/daily_build.sh, run by its one build step (S641): read in place.
    y = y.replace("run: bash scripts/daily_build.sh", "run: bash scripts/daily_build.sh\n"
                  + open(os.path.join(ROOT, "scripts", "daily_build.sh"), encoding="utf-8").read())
    check(wf + " builds the related titles after Another look and commits the file",
          y.index("_sweep_exhibit_titles.py") < y.index("_build_exhibits_related.py") and "git add kb/exhibits_related.json" in y)

# ── #3228 (S647): the standards titles and the decisions that kept coming back ──
# Sam, 5:38 AM PT 2026-11-13: "the Another Look candidates keep popping on the list though I have decided on them ... Also
# the rename batch. I acted already on the Rename batch, but the keep coming back." The cause on main: cert_naming read
# "Brakes (ASE A5 standards)" (Sam's own name, ruling A) as program-first, so the batch and Another look proposed the
# cert form on every rebuild; and a keep answered only the exact wording it was saved against.
STD = "Suspension and Steering (ASE A4 standards)"
got = cn.ase_read(STD, CCC)
check("a standards title is read as standing, with no proposal", cn.is_standards(STD) and got["kind"] == "standards"
      and got["proposed"] == "" and got["codes"] == ["A4"] and cn.canonical(STD, CCC) == STD, got)
check("the cert form and a program-first title are not standards titles",
      not cn.is_standards("Suspension and Steering (ASE A4)") and not cn.is_standards("Automotive Technology (ASE A5 Brakes)"))
import fold_issuer  # noqa: E402
check("the fold's rule 2b reads the same form", fold_issuer.standards_body(STD) == ASE and fold_issuer.standards_body("Brakes (ASE A5)") is None)
check("Another look never proposes the cert form for a standards title",
      sw.rule_ase("Noncredit for AUTO A4", STD, {"courses": [["AUTO", "A4", ""]]}, True) is None
      and sw.propose("Suspension and Steering Systems", STD, {}, True) == (STD, []))
check("a keep answers a reworded proposal for the same one test",
      sw.same_decision("Suspension and Steering (ASE A4)", ["Automotive Technology (ASE A4 Suspension and Steering)"])
      and sw.same_decision("Elementary French 1", ["Elementary French I"]))
check("but not a proposal for another test or other words",
      not sw.same_decision("Brakes (ASE A5)", ["Automotive Technology (ASE A4 Suspension and Steering)"])
      and not sw.same_decision("Guitar 2", ["Guitar 1"]) and not sw.same_decision("Guitar 2", []))
tmp3 = tempfile.mkdtemp(prefix="cert-naming-std-")
try:
    fixture(tmp3)
    ut = json.load(open(os.path.join(tmp3, "kb", "unified_titles.json"), encoding="utf-8"))
    cr3 = json.load(open(os.path.join(tmp3, "kb", "credentials.json"), encoding="utf-8"))
    for raw, t, iss in (("Noncredit for AUTO A4", STD, CCC), ("Fuel systems local", "Automotive Fuel Systems", ASE)):
        ut[raw] = {"unified_title": t, "source_exhibit_ids": ["X-" + raw]}
        cr3[t] = [{"issuing_agency": iss}]
    write(os.path.join(tmp3, "kb", "unified_titles.json"), ut)
    write(os.path.join(tmp3, "kb", "credentials.json"), cr3)
    rows3 = {r["current"]: r for r in rel.build(tmp3)["batches"][0]["rows"]}
    check("the rename batch leaves a standards title alone", STD not in rows3)
    check("a row with no proposal stays until it is decided", rows3.get("Automotive Fuel Systems", {}).get("proposed") == "", rows3.keys())
    write(os.path.join(tmp3, "kb", "credential_review_overlay.json"),
          {"overrides": {"Automotive Fuel Systems": {"cert_rename_kept": "Automotive Fuel Systems"}}})
    rows4 = {r["current"] for r in rel.build(tmp3)["batches"][0]["rows"]}
    check("and a skip on it, saved as the title kept as it is, takes it out", "Automotive Fuel Systems" not in rows4, rows4)
    # COBIx's review of #3233: the builder read a keep-as-is as answering any proposal; the tab reads it as answering
    # only the empty one. A title kept as it is that later gains a proposal must come back, in both.
    ut["Heating local"] = {"unified_title": "Heating and Air Conditioning", "source_exhibit_ids": ["X-Heating local"]}
    cr3["Heating and Air Conditioning"] = [{"issuing_agency": ASE}]
    write(os.path.join(tmp3, "kb", "unified_titles.json"), ut)
    write(os.path.join(tmp3, "kb", "credentials.json"), cr3)
    write(os.path.join(tmp3, "kb", "credential_review_overlay.json"),
          {"overrides": {"Heating and Air Conditioning": {"cert_rename_kept": "Heating and Air Conditioning"}}})
    rows5 = {r["current"]: r for r in rel.build(tmp3)["batches"][0]["rows"]}
    check("keep-as-is, then a proposal appears: the row returns with it",
          rows5.get("Heating and Air Conditioning", {}).get("proposed") == "Heating and Air Conditioning (ASE A7)", rows5.keys())
finally:
    shutil.rmtree(tmp3, ignore_errors=True)

failed = [r for r in results if not r[1]]
for name, ok, why in results:
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  " + repr(why)[:500]))
print("%d checks, %d failed" % (len(results), len(failed)))
sys.exit(1 if failed else 0)
