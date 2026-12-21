#!/usr/bin/env python3
"""The content remint dry run (kb/_content_remint.py, S819) on hand-built M-IDs and on its committed outputs.

Sam, Dec 15 2026, 4:22 PM PT (relayed by COBIx, handoffs/20261215/remint/FOR_SKY.md): every remint determination
carries its evidence per source as part of its confidence, and no remint row ships without its evidence block.
Sam, Dec 16 2026: a dry run only; no apply, no ID changes and no live writes.

WHAT THIS GUARDS:
  (1) every plan row and every split part has an evidence block with counts and all eight source keys, and every
      scored source has a receipt whose files are in the plan's table; the guard is proven to fail on a row with its
      block removed and on a part missing a source;
  (2) the confidence recomputes exactly from the sources, the weights and credit_weight_ai, and moves with the setting;
  (3) a person's ruling on the grouping sets 100; an unchecked source adds 0; a source with no members is null, never
      0; TOP/CIP and units never make a confidence alone (Rule 7);
  (4) a C-ID/CCN carrier, a noncredit course and a pattern-folded course are counted in no row;
  (5) split conservation: each eligible member sits in exactly one part, and the kept part is the largest;
  (6) the district guard: a part whose outlines sit in one district is unchecked and never passes the apply rule;
  (7) a D row never carries apply_rule_pass true; a row that proposes no split carries none;
  (8) the batch rule on the loader's posted reads reproduces COBIx's 443 ids (the committed plan records it);
  (9) --check passes on current outputs and fails on stale ones;
  (10) the carve-outs: no DANC, no modal TOP 1001.00 or 1008.00, no group with a KIN, ART or CHICANO member;
  (11) the dry run is a dry run: the builder has no apply, writes only its five outputs, and names no person;
  (12) the committed reads are stacked: a new-only reread adds to the whole read beneath it and never replaces it;
  (13) the split rule (Sam's ruling of Dec 16 2026): a split is automatic only when every part has outline text from
       2 or more districts, a second source (description or title/code) splits the same way, and the confidence is 85
       or more. The guard fails a split marked automatic that misses any one of the three (each broken one at a
       time), fails an automatic split backed only by program outcomes, runs over every committed split, and checks
       that the splits to review sit in batches of 6 in a stable order.

Run from repo root: python3 tests/content_remint_test.py
"""
import glob
import importlib.util
import json
import os
import shutil
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "kb"))
spec = importlib.util.spec_from_file_location("content_remint", os.path.join(ROOT, "kb", "_content_remint.py"))
cr = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cr)

FAILS = []


def check(name, ok, why=""):
    print(("PASS " if ok else "FAIL ") + name + ("" if ok or not why else "\n     " + str(why)[:600]))
    if not ok:
        FAILS.append(name)


# ── The fixture ────────────────────────────────────────────────────────────────────────────────────────────────────
mmr = cr._load("_mid_mapped_readiness", "_mid_mapped_readiness.py")
cmp = mmr._compare_module()
mmr.LINK = cmp.LINK

TOPIC = {
    "fire": "combustion flame oxidation pyrolysis ignition flashover backdraft ventilation hydrant nozzle extinguishment "
            "smoke heat conduction convection radiation fuel oxygen",
    "pharm": "pharmacology dosage medication antibiotic analgesic toxicity prescription pharmacokinetics absorption "
             "metabolism excretion contraindication injection intravenous receptor",
    "dose": "arithmetic ratio proportion milligram conversion decimal fraction calculation metric apothecary dimensional "
            "titration infusion drip weight",
}


def _vocab(seed):
    """Eighteen made-up words no other topic shares: the compare drops a stem more than 15% of the courses print, so
    each fixture group needs a vocabulary of its own."""
    cons, vow = "bdfgklmnprstvz", "aeiou"
    return " ".join("".join(cons[(seed * 7 + i * 3 + j * 5) % len(cons)] + vow[(seed + i + j * 2) % len(vow)] for j in range(3))
                    + vow[seed % 5] + cons[(seed * 3 + i) % len(cons)] for i in range(18))


for _i, _t in enumerate(("t3a", "t3b", "t4", "t5", "t6", "t7", "t8")):
    TOPIC[_t] = _vocab(_i + 1)

DISTRICT = {"Alder College": "d1", "Birch College": "d2", "Cedar College": "d3", "Dogwood College": "d4",
            "Elm College": "d5", "Fir College": "d6", "Gum College": "d6", "Hazel College": "d7"}


def voice(college):
    return DISTRICT.get(cmp.norm_college(college)) or DISTRICT.get(college) or ("college:" + cmp.norm_college(college))


VOICE = {cmp.norm_college(k): v for k, v in DISTRICT.items()}


def voice(college):  # noqa: F811  (keyed the way the builder keys a college)
    return VOICE.get(cmp.norm_college(college)) or ("college:" + cmp.norm_college(college))


def desc(topic, n):
    words = TOPIC[topic].split()
    return "This course covers " + " ".join(words[n % 3:] + words[:n % 3]) + " for the working practitioner in the field."


def member(college, code, title, topic, n, units=3.0, top="2133.00", text=True, described=True):
    return {"college": college, "code": code, "title": title, "units": units, "top": top,
            "desc": desc(topic, n) if described else "", "_topic": topic, "_text": text, "_n": n}


def outcome_rows(m):
    if not m["_text"]:
        return []
    w = TOPIC[m["_topic"]].split()
    n, L = m["_n"] + sum(map(ord, m["code"])), len(w)   # each course words its lines its own way: no line is boilerplate
    q = sum(map(ord, m["college"]))
    lines = ["Explain %s and %s in %s." % (w[(n * 3 + i) % L], w[(q * 5 + i * 2 + 1) % L], w[((n + q) * 7 + i * 3 + 2) % L]) for i in range(8)]
    base = {"college": m["college"], "course_code": m["code"], "course_title": m["title"], "read_run": "1",
            "source_url": "https://example.org/%s/%s" % (m["college"], m["code"])}
    return [dict(base, kind="slo", outcomes=lines[:5]), dict(base, kind="objective", outcomes=lines[3:])]


COLS = ["Alder College", "Birch College", "Cedar College", "Dogwood College", "Elm College", "Fir College"]
MEMBERS = {
    # A: ready and confirmed. Six eligible courses in six districts, five with outlines; one carrier, one noncredit.
    "FIRE M1001": [member(c, "FIRE %d" % (i + 1), "Fire Behavior and Combustion", "fire", i, text=i < 5) for i, c in enumerate(COLS)]
    + [member("Hazel College", "FT 9", "Fire Behavior and Combustion", "fire", 7, text=False, described=False),    # a C-ID carrier
       member("Hazel College", "FT 800", "Fire Behavior Noncredit", "fire", 8, units=0, text=False, described=False)],   # noncredit
    # C: a partial split the compare reads: three colleges teach pharmacology, three teach dosage calculation.
    "NRSR M1002": [member(c, "NURS %d" % (i + 10), "Pharmacology" if i < 3 else "Dosage Calculations",
                          "pharm" if i < 3 else "dose", i, top="1230.10") for i, c in enumerate(COLS)],
    # D: a limited split whose second group sits in one district (Fir and Gum share d6).
    "NRSR M1003": [member(c, "NSG %d" % (i + 20), "Pharmacology", "t3a", i, top="1230.10") for i, c in enumerate(COLS[:4])]
    + [member("Fir College", "NSG 30", "Pharmacology", "t3b", 1, top="1230.10"),
       member("Gum College", "NSG 31", "Pharmacology", "t3b", 2, top="1230.10")],
    # A person ruled on this grouping.
    "FIRE M1004": [member(c, "FTEC %d" % (i + 40), "Fire Prevention", "t4", i + 1) for i, c in enumerate(COLS)],
    # Carve-outs: Dance, Fine Arts General by TOP, and a group with a KIN member.
    "DANC M1005": [member(c, "DANCE %d" % (i + 50), "Ballet", "t5", i) for i, c in enumerate(COLS)],
    "ARTS M1006": [member(c, "FA %d" % (i + 60), "Drawing", "t6", i, top="1001.00") for i, c in enumerate(COLS)],
    "KINE M1007": [member(c, ("KIN %d" if i == 0 else "PE %d") % (i + 70), "Fitness", "t7", i) for i, c in enumerate(COLS)],
    # Not Strong: outlines from four districts only.
    "FIRE M1008": [member(c, "FS %d" % (i + 80), "Fire Hydraulics", "t8", i, text=i < 4) for i, c in enumerate(COLS)],
}


def fixture(root):
    c = cr.Ctx()
    c.root, c.mmr, c.cmp, c.voice = root, mmr, cmp, voice
    import alias_chain as ac
    c.ac, c.era = ac, ac.ALIAS_MAPS[-1]
    c.members = {mid: [dict(m) for m in rows] for mid, rows in MEMBERS.items()}
    c.members_at, c.crosswalk, c.reads, c.hosts, c.posted_sims = "fixture", None, "stacked", ["fixture"], None
    c.raw_codes = {mid: [m["code"] for m in rows] for mid, rows in MEMBERS.items()}
    key = cmp.course_key
    c.elig = {key("Hazel College", "FT 9"): {"credit": True, "carrier": True},
              key("Hazel College", "FT 800"): {"credit": False, "carrier": False}}
    c.index = {mid: {"title": rows[0]["title"]} for mid, rows in MEMBERS.items()}
    rows = [r for ms in MEMBERS.values() for m in ms for r in outcome_rows(m)]
    c.rows_n = len(rows)
    c.read_file = {(key(r["college"], r["course_code"]), r["kind"]): {"kb/course_outcomes/fixture/read_1_p1of1.json"} for r in rows}
    c.courses, _ = cmp.build_courses(rows)
    c.sims = mmr.Sims(cmp, c.courses)
    c.kind = {}
    for kind in ("slo", "objective"):
        courses, _ = cmp.build_courses([r for r in rows if r["kind"] == kind])
        c.kind[kind] = mmr.Sims(cmp, courses)
        c.kind[kind].any = {k for k, v in courses.items() if v["lines"]}
    c.plos = {key("Alder College", "FIRE 1"): {"programs": {"alder/1"}, "lines": ["Apply combustion theory to fire attack."], "files": {"kb/program_requirements_college/alder/records/1.json"}}}
    c.plo_space = cmp.Space({k: cmp.stems_of(" ".join(v["lines"])) for k, v in c.plos.items()})
    docs = {}
    for mid, ms in c.members.items():
        for i, m in enumerate(ms):
            toks = cmp.stems_of(cmp.DESC_NOISE.sub(" ", m.get("desc") or ""))
            if len(toks) >= cmp.MIN_LEX:
                docs[("d", mid, i)] = toks
    c.desc_space = cmp.Space(docs)
    c.top_table = {"2133.00": {"title": "Fire Technology", "cte": True}, "1230.10": {"title": "Registered Nursing", "cte": True}}
    c.topcip = {"2133.00": {"t": "Fire Technology", "c": [["43.0203", "o"]]}}
    c.rulings = {"FIRE M1004": [{"by_role": cr.ROLE_LEAD, "at": "2026-12-09", "scope": "grouping", "file": "kb/mapped_remint_out/2026-12-09/plan.json",
                                 "line_or_id": "alias[FIRE M1004] part a", "what": "a ruled split part of FIRE M1004"}],
                 "FIRE M1001": [{"by_role": cr.ROLE_REVIEWER, "at": "2026-11-09", "scope": "title", "file": "kb/coci_curation.json",
                                 "line_or_id": "FIRE M1001", "what": "a person set the title"}]}
    c.pinned = {"FIRE M1001", "NRSR M1003"}
    c.pins_doc, c.readiness_file = {}, {"ready_ids": ["FIRE M1001"], "held_ids": {"split": ["NRSR M1002"]}, "outlines_not_in_pairs": 0}

    def text_rows(mid):
        return [[m["college"], m["code"], m["title"], m["units"], m["top"], 1, 8] for m in MEMBERS[mid] if m["_text"]]

    def ref(mid, idx):
        return [[MEMBERS[mid][i]["college"], MEMBERS[mid][i]["code"]] for i in idx]
    c.compare_path = "kb/status/mid_outcomes_compare_fixture.json"
    c.compare = {"date": "2026-12-12", "mids": {
        "FIRE M1001": {"title": "Fire Behavior and Combustion", "cls": "Confirmed", "level": "partial", "why": "outcomes agree",
                       "members_with_text": text_rows("FIRE M1001"), "cbe_titled_from_mid": [["Fire Behavior", "", 5]]},
        "NRSR M1002": {"title": "Pharmacology", "cls": "Split", "level": "partial", "why": "outcomes and titles say the groups differ",
                       "members_with_text": text_rows("NRSR M1002"),
                       "groups": [{"members": ref("NRSR M1002", [0, 1, 2]), "districts": 3}, {"members": ref("NRSR M1002", [3, 4, 5]), "districts": 3}],
                       "cross": [{"groups": [0, 1], "desc_disagrees": True, "titles_differ": True}]},
        "NRSR M1003": {"title": "Pharmacology", "cls": "Split", "level": "limited", "why": "only the outcomes say the groups differ",
                       "members_with_text": text_rows("NRSR M1003"),
                       "groups": [{"members": ref("NRSR M1003", [0, 1, 2, 3]), "districts": 4}, {"members": ref("NRSR M1003", [4, 5]), "districts": 1}],
                       "cross": [{"groups": [0, 1], "desc_disagrees": False, "titles_differ": False}]},
        "FIRE M1004": {"title": "Fire Prevention", "cls": "Confirmed", "level": "partial", "members_with_text": text_rows("FIRE M1004")},
    }}

    class Alloc:
        n = 0

        def place(self, old, prefix, prefer_keep=True, reason=""):
            Alloc.n += 1
            return "%s M19%02d" % (prefix, Alloc.n), "gap-filled"
    c.allocator = Alloc()
    return c


tmp = tempfile.mkdtemp(prefix="content_remint_test_")
try:
    approved_dir = os.path.join(tmp, "kb", "content_remint_out")
    os.makedirs(approved_dir)
    with open(os.path.join(approved_dir, "approved_splits.json"), "w", encoding="utf-8") as f:
        json.dump({"splits": {}}, f)
    built = cr.build(tmp, date="2026-12-16", ctx=fixture(tmp))
    plan, ev_doc, rehearsal, queue, md, splitq = built
    G = plan["groups"]

    # (10) carve-outs and the tier
    check("(10) batch 1 is the four Strong groups left after the carve-outs", sorted(G) == ["FIRE M1001", "FIRE M1004", "NRSR M1002", "NRSR M1003"], sorted(G))
    check("(10) Dance and Fine Arts General are off; the KIN group waits on its ruling",
          plan["batch_rule"]["off_ids"] == ["ARTS M1006", "DANC M1005"] and plan["batch_rule"]["pending_subject_ids"] == ["KINE M1007"], plan["batch_rule"])
    check("(10) outlines from four districts are not Strong", "FIRE M1008" not in G and plan["batch_rule"]["strong"] == 7)
    check("(10) carve_out reads the local subject, never the common one",
          cr.carve_out("KINE M1", "0835.00", ["PE 1", "KIN 2"]) == "pending_subject" and cr.carve_out("KINE M1", "0835.00", ["KINE 1"]) is None
          and cr.carve_out("ARTS M1", "1002.00", ["ART 1"]) == "pending_subject" and cr.carve_out("ETHN M1", "2203.00", ["CHICANO 7"]) == "pending_subject"
          and cr.carve_out("DANC M1", "", []) == "off" and cr.carve_out("MUSI M1", "1008.00", ["MUS 1"]) == "off")

    # (1) the evidence block
    lack = [x for r in G.values() for x in cr.missing_evidence(r)]
    check("(1) every row and every split part has its whole evidence block", not lack, lack)
    nfiles = len(plan["files"])
    ok = all(all(0 <= i < nfiles for i in s["receipt"]["files"]) and s["receipt"]["id"]
             for r in G.values() for e in [r["evidence"]] + [p["evidence"] for p in r["parts"]]
             for k, s in e["sources"].items() if k != "human_ruling" and s["score"] is not None)
    check("(1) every scored source's receipt names files in the plan's table", ok)
    check("(1) the counts are whole", all(set(r["evidence"]["counts"]) >= {"members", "eligible", "colleges", "districts", "with_description", "with_slo",
          "with_objectives", "with_all_three", "with_outline_text", "in_programs", "with_plo"} for r in G.values()))
    gone = dict(G["NRSR M1002"]); gone.pop("evidence")
    check("(1) the guard fails a row with no evidence block", any("no evidence block" in x for x in cr.missing_evidence(gone)))
    part = json.loads(json.dumps(G["NRSR M1002"])); del part["parts"][1]["evidence"]["sources"]["slo"]
    check("(1) the guard fails a split part missing a source", any("part 2" in x and "no slo source" in x for x in cr.missing_evidence(part)))
    bare = json.loads(json.dumps(G["FIRE M1001"])); bare["evidence"]["sources"]["description"]["receipt"] = None
    check("(1) the guard fails a scored source with no receipt", any("description has a score and no receipt" in x for x in cr.missing_evidence(bare)))
    check("(1) the card's file carries the same blocks", set(ev_doc["mids"]) == set(G) and all(
        ev_doc["mids"][m]["evidence"] == G[m]["evidence"] and len(ev_doc["mids"][m]["parts"]) == len(G[m]["parts"]) for m in G))

    # (2) the confidence recomputes
    def recompute(ev, w, ai):
        S = ev["sources"]
        if S["human_ruling"]["state"] == "human":
            return 100.0
        have = [s for s in w if S[s]["score"] is not None]
        ok_ = any(s in have and S[s]["state"] != "unchecked" for s in cr.PRIMARY)
        use = [s for s in have if ok_ or s not in cr.CORROBORATING]
        num = sum(w[s] * (1.0 if S[s]["state"] == "human" else ai if S[s]["state"] == "ai_checked" else 0.0) * S[s]["score"] for s in use)
        den = sum(w[s] for s in use)
        return round(100.0 * num / den, 1) if den else None
    blocks = [(m, r["evidence"]) for m, r in G.items()] + [(m + p["label"], p["evidence"]) for m, r in G.items() for p in r["parts"]]
    wrong = [(m, e["confidence"]["value"], recompute(e, plan["settings"]["weights"], 0.75)) for m, e in blocks
             if e["confidence"]["value"] != recompute(e, plan["settings"]["weights"], 0.75)]
    check("(2) every confidence recomputes exactly from its sources, the weights and credit_weight_ai", not wrong, wrong)
    check("(2) the weights sum to 1 and the setting defaults to 0.75", abs(sum(cr.WEIGHTS.values()) - 1.0) < 1e-9 and cr.CREDIT_WEIGHT_AI == 0.75
          and plan["settings"]["credit_weight_ai"] == 0.75)
    lower = cr.build(tmp, date="2026-12-16", credit_weight_ai=0.5, ctx=fixture(tmp))[0]
    a, b = G["FIRE M1001"]["confidence"], lower["groups"]["FIRE M1001"]["confidence"]
    check("(2) the partial-credit weight is a setting: 0.5 scores two thirds of 0.75", a and b and abs(b - a * 0.5 / 0.75) < 0.11
          and lower["settings"]["credit_weight_ai"] == 0.5, (a, b))
    check("(2) the composed_from list names each source it used", all(
        {x["source"] for x in e["confidence"]["composed_from"]} <= set(cr.SOURCES) for _, e in blocks))

    # (3) human sets 100; unchecked adds 0; no members is null; the corroborators never stand alone
    check("(3) a person's ruling on the grouping sets 100", G["FIRE M1004"]["confidence"] == 100.0
          and G["FIRE M1004"]["evidence"]["sources"]["human_ruling"]["state"] == "human")
    check("(3) a person's title save is listed and sets nothing", G["FIRE M1001"]["evidence"]["sources"]["human_ruling"]["state"] == "none"
          and len(G["FIRE M1001"]["evidence"]["sources"]["human_ruling"]["rulings"]) == 1 and G["FIRE M1001"]["confidence"] < 100)
    src = {"description": {"score": 0.9, "state": "unchecked"}, "slo": {"score": 0.8, "state": "ai_checked"},
           "objective": {"score": None, "state": "unchecked"}, "title_code": {"score": None, "state": "unchecked"},
           "top_cip": {"score": None, "state": "unchecked"}, "units_hours": {"score": None, "state": "unchecked"},
           "program_outcomes": {"score": None, "state": "unchecked"}, "human_ruling": {"state": "none", "rulings": []}}
    got = cr.compose(src)["value"]
    check("(3) an unchecked source adds 0 and still counts in the weights", got == round(100 * (0.25 * 0.75 * 0.8) / 0.45, 1), got)
    alone = dict(src, description={"score": None, "state": "unchecked"}, slo={"score": None, "state": "unchecked"},
                 top_cip={"score": 1.0, "state": "ai_checked"}, units_hours={"score": 1.0, "state": "ai_checked"})
    check("(3) TOP/CIP and units alone make no confidence (Rule 7)", cr.compose(alone)["value"] is None and not cr.compose(alone)["corroborators_counted"])
    beside = dict(alone, slo={"score": 0.5, "state": "ai_checked"})
    check("(3) beside a checked content source they count", cr.compose(beside)["corroborators_counted"]
          and cr.compose(beside)["value"] == round(100 * 0.75 * (0.25 * 0.5 + 0.10 + 0.05) / 0.40, 1))
    unch = dict(alone, slo={"score": 0.5, "state": "unchecked"})
    check("(3) beside an unchecked content source they do not", not cr.compose(unch)["corroborators_counted"] and cr.compose(unch)["value"] == 0.0)
    po = G["FIRE M1001"]["evidence"]["sources"]["program_outcomes"]
    check("(3) a source with too few members is null with its count, never 0", po["score"] is None and po["members_with_data"] == 1 and po["programs"] == 1)
    check("(3) TOP/CIP and units are marked as corroborating", all(e["sources"][s]["role"] == "corroborates only" for _, e in blocks for s in cr.CORROBORATING))
    check("(3) TOP and units weigh 0.15 of 1.00 together", abs(sum(cr.WEIGHTS[s] for s in cr.CORROBORATING) - 0.15) < 1e-9)

    # (4) eligibility
    n = G["FIRE M1001"]["evidence"]["counts"]
    check("(4) a carrier and a noncredit course are members and are not counted", n["members"] == 8 and n["eligible"] == 6 and n["colleges"] == 6, n)
    check("(4) no source reads them", all(s.get("members_with_data", 0) <= 6 for k, s in G["FIRE M1001"]["evidence"]["sources"].items() if k != "human_ruling"))

    # (5) split conservation
    for mid in ("NRSR M1002", "NRSR M1003"):
        elig = {(m["college"], m["code"]) for m in MEMBERS[mid]}
        seen = [tuple(x) for p in G[mid]["parts"] for x in p["members"]]
        check("(5) %s: each eligible member in exactly one part" % mid, sorted(seen) == sorted(elig) and len(seen) == len(set(seen)), seen)
        check("(5) %s: the first part keeps the id and is the largest" % mid, G[mid]["parts"][0]["keeps_id"] and not any(p["keeps_id"] for p in G[mid]["parts"][1:])
              and len(G[mid]["parts"][0]["members"]) == max(len(p["members"]) for p in G[mid]["parts"]))
    members = [{"college": "A", "code": "1"}, {"college": "B", "code": "2"}, {"college": "C", "code": "3"}, {"college": "D", "code": "4"}]
    parts = cr.split_parts(members, [[["A", "1"], ["Z", "9"]], [["B", "2"], ["C", "3"], ["A", "1"]]], lambda a, b: (a, b))
    check("(5) a member with no outline text stays with the kept part; a course outside the eligible set joins none; none is placed twice",
          [sorted(m["code"] for m in p) for p, _ in parts] == [["2", "3", "4"], ["1"]], parts)

    # (6) the district guard, (7) the apply rule
    d = G["NRSR M1003"]
    p2 = d["parts"][1]["evidence"]
    check("(6) a part whose outlines sit in one district is unchecked and unscored on its text",
          p2["counts"]["outline_districts"] == 1 and all(p2["sources"][s]["state"] == "unchecked" and p2["sources"][s]["score"] is None
                                                         for s in ("slo", "objective", "description")), p2["sources"]["slo"])
    one = json.loads(json.dumps(G["NRSR M1002"]["parts"])); one[1]["evidence"]["counts"]["outline_districts"] = 1
    check("(6) one district never makes a split pass the apply rule", cr.apply_rule("C", one, True, 99.0)[0] is False)
    check("(7) a D row never carries apply_rule_pass true", d["action"] == "D" and d["apply_rule_pass"] is False and cr.apply_rule("D", one, True, 100.0)[0] is False)
    c2 = G["NRSR M1002"]
    check("(7) a C row's rule needs 85: this one does not pass, and says why", c2["action"] == "C" and c2["apply_rule_pass"] is False
          and any("under 85" in w for w in c2["apply_rule_why"]) and c2["second_signal_separates"] is True, c2["apply_rule_why"])
    check("(7) the rule passes only with all three", cr.apply_rule("C", G["NRSR M1002"]["parts"], True, 85.0)[0] is True
          and cr.apply_rule("C", G["NRSR M1002"]["parts"], False, 99.0)[0] is False and cr.apply_rule("C", G["NRSR M1002"]["parts"], True, 84.9)[0] is False)
    check("(7) a row that proposes no split carries no apply rule", G["FIRE M1001"]["apply_rule_pass"] is None and cr.apply_rule("A", [], False, None)[0] is None)
    # (13) the split rule
    good = json.loads(json.dumps(G["NRSR M1002"]["parts"]))
    for p in good:
        p["evidence"]["confidence"]["value"] = 90.0
    ok = cr.split_route(good, ["title_code"], 90.0, ["outline", "title_code"])
    check("(13) all three conditions make a split automatic, and the block names each one",
          ok["route"] == "automatic" and ok["conditions_held"] == cr.SPLIT_RULE["conditions"] and ok["reason"] == []
          and ok["conditions"]["second_source_agrees"]["sources"] == ["title_code"], ok)
    check("(13) the description alone is a second source too", cr.split_route(good, ["description"], 85.0, ["outline", "description"])["route"] == "automatic")
    thin = json.loads(json.dumps(good)); thin[1]["evidence"]["counts"]["outline_districts"] = 1
    low = json.loads(json.dumps(good)); low[1]["evidence"]["confidence"]["value"] = 84.9
    broken = {"outline_text_2_districts": cr.split_route(thin, ["title_code"], 90.0, ["outline", "title_code"]),
              "second_source_agrees": cr.split_route(good, [], 90.0, ["outline"]),
              "confidence_85": cr.split_route(low, ["title_code"], 84.9, ["outline", "title_code"])}
    for k, got in broken.items():
        check("(13) without %s the split goes to review, and the block says so" % k,
              got["route"] == "review" and got["conditions"][k]["held"] is False and got["reason"]
              and got["conditions_held"] == [x for x in cr.SPLIT_RULE["conditions"] if x != k], got)
    check("(13) a split with no scored confidence goes to review", cr.split_route(good, ["title_code"], None, ["outline", "title_code"])["route"] == "review")
    check("(13) a source that is not description or title/code is no second source",
          cr.split_route(good, ["program_outcomes", "top_cip", "units_hours"], 90.0, ["outline"])["route"] == "review")
    plo = cr.split_route(good, ["title_code"], 99.0, ["program_outcomes"])
    check("(13) a split backed only by program outcomes is always review, whatever else holds",
          plo["route"] == "review" and plo["program_outcomes_only"] is True and plo["conditions_held"] == cr.SPLIT_RULE["conditions"]
          and any("program outcomes" in w for w in plo["reason"]), plo)
    check("(13) one part is no split", cr.split_route(good[:1], ["title_code"], 90.0, ["outline"])["route"] == "review")

    def forged(parts, second, backed, route="automatic"):
        """A row whose block is marked `route` whatever its parts say: what the guard must catch."""
        sr = cr.split_route(good, ["title_code"], 90.0, ["outline", "title_code"])
        sr = dict(sr, route=route, backed_by=backed, program_outcomes_only=backed == ["program_outcomes"],
                  conditions=dict(sr["conditions"], second_source_agrees={"held": bool(second), "sources": second}))
        return {"mid": "TEST M1", "parts": parts, "evidence": {"split_rule": sr}}
    check("(13) the guard passes an automatic split that holds all three", cr.split_rule_faults(forged(good, ["title_code"], ["outline", "title_code"])) == [])
    for k, parts, second in (("outline_text_2_districts", thin, ["title_code"]), ("second_source_agrees", good, []), ("confidence_85", low, ["title_code"])):
        f = cr.split_rule_faults(forged(parts, second, ["outline"] + second))
        check("(13) the guard FAILS a split marked automatic that misses %s" % k, any("marked automatic and misses " + k in x for x in f), f)
    f = cr.split_rule_faults(forged(good, ["title_code"], ["program_outcomes"]))
    check("(13) the guard FAILS an automatic split backed only by program outcomes", any("only by program outcomes" in x for x in f), f)
    gone = forged(good, ["title_code"], ["outline"]); del gone["evidence"]["split_rule"]
    check("(13) the guard FAILS a split with no route, and the evidence guard does too",
          cr.split_rule_faults(gone) and any("no split rule" in x for x in cr.missing_evidence(dict(gone, evidence={"counts": {}, "sources": {}, "confidence": {}}))))
    check("(13) a row with no parts has no route to check", cr.split_rule_faults({"mid": "X", "parts": [], "evidence": {}}) == [])
    for mid in ("NRSR M1002", "NRSR M1003"):
        sr = G[mid]["evidence"]["split_rule"]
        check("(13) %s: the built split records its route, each condition and why" % mid,
              sr["route"] == "review" and set(sr["conditions"]) == set(cr.SPLIT_RULE["conditions"]) and sr["reason"]
              and not cr.split_rule_faults(G[mid]) and ev_doc["mids"][mid]["evidence"]["split_rule"] == sr, sr)
    check("(13) the C split holds two conditions and misses only the confidence; the D split has no second source",
          G["NRSR M1002"]["evidence"]["split_rule"]["conditions_held"] == ["outline_text_2_districts", "second_source_agrees"]
          and G["NRSR M1003"]["evidence"]["split_rule"]["conditions"]["second_source_agrees"]["held"] is False,
          [G[m]["evidence"]["split_rule"]["conditions_held"] for m in ("NRSR M1002", "NRSR M1003")])
    check("(13) a group that is no split carries no route", "split_rule" not in G["FIRE M1001"]["evidence"] and "route" not in G["FIRE M1001"])
    check("(13) the plan counts splits, parts and routes apart", plan["counts"]["splits"]["splits"] == 2 and plan["counts"]["splits"]["parts"] == 4
          and plan["counts"]["splits"]["automatic"] == 0 and plan["counts"]["splits"]["review"] == 2 and plan["counts"]["splits"]["review_batches"] == 1,
          plan["counts"]["splits"])
    check("(13) the fixture's review queue holds both splits in one Commons-shaped batch",
          [c_["id"] for b in splitq["batches"] for c_ in b["cards"]] == ["NRSR M1002", "NRSR M1003"] and splitq["dry_run"] is True
          and set(splitq["batches"][0]) >= {"kind", "n", "of", "title", "teaches", "stop", "cards", "at"} and splitq["automatic"] == [])

    def fake(i, route="review"):
        sr = dict(cr.split_route(good, [], 10.0, ["outline"]), route=route)
        return {"mid": "TEST M%04d" % i, "title": "T", "action": "D", "reach": i % 3, "parts": good, "route": route,
                "split_confidence": 10.0, "evidence": {"counts": {"eligible": 6 + i % 2}, "split_rule": sr}}
    many = [fake(i) for i in range(14)] + [fake(99, "automatic")]
    q1, q2 = cr.split_queue(many, "2026-12-16"), cr.split_queue(list(reversed(many)), "2026-12-16")
    ids = [c_["id"] for b in q1["batches"] for c_ in b["cards"]]
    check("(13) fourteen splits to review make batches of 6, 6 and 2; an automatic one is in no batch",
          [b["n"] for b in q1["batches"]] == [6, 6, 2] == [len(b["cards"]) for b in q1["batches"]] and all(b["of"] == 14 for b in q1["batches"])
          and "TEST M0099" not in ids and q1["automatic"] == ["TEST M0099"] and len(set(ids)) == 14)
    check("(13) the order is stable: most reach, then most courses, then the id, whatever order the rows arrive in",
          q1 == q2 and ids == [r["mid"] for r in sorted(many[:14], key=lambda r: (-r["reach"], -r["evidence"]["counts"]["eligible"], r["mid"]))])

    check("the determinations: A ready and confirmed, C a partial split, D a limited one",
          (G["FIRE M1001"]["action"], c2["action"], d["action"]) == ("A", "C", "D")
          and [cr.determination(*x) for x in (("ready", "Confirmed", "partial"), ("ready", "Split", "limited"), ("held: split", "Split", "strong"),
                                              ("needs_text", "Split", "limited"), ("held: weak_agreement", "Confirmed", "partial"))] == list("ABCDE"))
    r = rehearsal["splits"]
    check("the split rehearsal names an id for each part and reserves none", list(r) == ["NRSR M1002"] and r["NRSR M1002"]["parts"][0]["rehearsal_id"] == "NRSR M1002"
          and r["NRSR M1002"]["parts"][1]["rehearsal_id"].startswith("NRSR M19") and "reserved nowhere" in rehearsal["_about"])
    check("pin drift is said per group and no pin is removed", "pinned and ready" in G["FIRE M1001"]["pin_drift"] and "pin stays" in d["pin_drift"]
          and "not pinned" in c2["pin_drift"])
    q = [x["mid"] for g in queue["groups"] for x in g]
    check("the review queue holds B, D and E in groups of six, never A or C", q == ["NRSR M1003"] and all(len(g) <= 6 for g in queue["groups"]))

    # (9) --check
    for path, text in cr.outputs(tmp, "2026-12-16", built).items():
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)
    wrote = sorted(os.path.relpath(p, tmp) for p in glob.glob(os.path.join(tmp, "**", "*.*"), recursive=True))
    wrote = [p for p in wrote if p != "kb/content_remint_out/approved_splits.json"]
    check("(11) the builder writes its six outputs and nothing else", wrote == sorted([
        "kb/content_remint_out/2026-12-16/plan.json", "kb/content_remint_out/2026-12-16/report.md",
        "kb/content_remint_out/2026-12-16/review_queue.json", "kb/content_remint_out/2026-12-16/split_rehearsal.json",
        "kb/content_remint_out/2026-12-16/split_review_queue.json",
        "kb/status/remint_evidence.json"]), wrote)
    code, lines = cr.check(tmp, ctx=fixture(tmp))
    check("(9) --check passes on current outputs", code == 0, lines)
    ev_path = os.path.join(tmp, "kb", "status", "remint_evidence.json")
    text = open(ev_path, encoding="utf-8").read()
    with open(ev_path, "w", encoding="utf-8") as f:
        f.write(text.replace('"credit_weight_ai": 0.75', '"credit_weight_ai": 0.7', 1))
    code, lines = cr.check(tmp, ctx=fixture(tmp))
    check("(9) --check fails on a stale evidence file, and names it", code == 1 and "remint_evidence.json" in lines[0], lines)
    with open(ev_path, "w", encoding="utf-8") as f:
        f.write(text.replace('"commit": null', '"commit": "abc1234"'))
    check("(9) a receipt's commit alone (a shallow clone) does not make it stale", cr.check(tmp, ctx=fixture(tmp))[0] == 0)
    os.remove(os.path.join(tmp, "kb", "content_remint_out", "2026-12-16", "plan.json"))
    check("(9) --check fails with no plan", cr.check(tmp, ctx=fixture(tmp))[0] == 1)
finally:
    shutil.rmtree(tmp, ignore_errors=True)

# (11) a dry run: no apply, no write beyond its outputs, no name
SRC = open(os.path.join(ROOT, "kb", "_content_remint.py"), encoding="utf-8").read()
check("(11) the builder has no --apply and writes no alias map, promotion or table",
      '"--apply"' not in SRC and "add_argument(\"--apply" not in SRC and "requests" not in SRC.split('"""', 2)[2].split("def load_rulings")[0]
      and "urllib" not in SRC and "supabase" not in SRC.lower() and "promotions.json" not in SRC)
check("(11) it declares no alias chain of its own", "ALIAS_MAPS =" not in SRC and "ALIAS_MAPS=" not in SRC)
check("(11) the role words stand in for every person", cr.ROLE_LEAD == "project lead" and cr.ROLE_REVIEWER == "reviewer")

# (12) the stacked reads
class Load:
    @staticmethod
    def _slug_set(d):
        return frozenset(x for x in str(d.get("slugs") or "").split(",") if x)

    @staticmethod
    def read_ranks(heads):
        return {str(h["run"]): (h["at"], int(h["run"])) for _, h in heads}


d2 = tempfile.mkdtemp(prefix="content_remint_reads_")
try:
    host = os.path.join(d2, "kb", "course_outcomes", "alder")
    os.makedirs(host)

    def put(run, part, of, at, **more):
        p = os.path.join(host, "read_%s_p%dof%d.json" % (run, part, of))
        with open(p, "w", encoding="utf-8") as f:
            json.dump(dict({"run": run, "part": part, "of": of, "slugs": "alder", "complete": True, "at": at, "rows": []}, **more), f)
        return p
    old = [put("100", 1, 2, "2026-11-01T00:00:00Z"), put("100", 2, 2, "2026-11-01T01:00:00Z")]
    whole = [put("200", 1, 2, "2026-12-01T00:00:00Z"), put("200", 2, 2, "2026-12-01T01:00:00Z")]
    add = put("300", 1, 1, "2026-12-14T00:00:00Z", new_only=4)
    Load.read_files = staticmethod(lambda host_: [add])       # what the loader posts: the reread alone
    w, a = cmp.committed_read_paths(Load, "alder")
    check("(12) a new-only reread adds to the newest whole read beneath it", w == sorted(whole) and a == [add], (w, a))
    Load.read_files = staticmethod(lambda host_: sorted(whole))
    w, a = cmp.committed_read_paths(Load, "alder")
    check("(12) a host with no reread reads what the loader posts", w == sorted(whole) and a == [])
    with open(os.path.join(d2, "kb", "course_outcomes", "queue.json"), "w", encoding="utf-8") as f:
        json.dump({"never_load": {"200": "a void read"}}, f)
    Load.read_files = staticmethod(lambda host_: [add])
    w, a = cmp.committed_read_paths(Load, "alder")
    check("(12) a read the queue voids never stands beneath a reread", w == sorted(old) and a == [add], (w, a))
finally:
    shutil.rmtree(d2, ignore_errors=True)

# ── The committed outputs ──────────────────────────────────────────────────────────────────────────────────────────
path = cr.newest_plan(ROOT)
check("the committed dry run is present", bool(path), "run python3 kb/_content_remint.py")
if path:
    with open(path, encoding="utf-8") as f:
        P = json.load(f)
    with open(os.path.join(ROOT, cr.EVIDENCE), encoding="utf-8") as f:
        E = json.load(f)
    G = P["groups"]
    lack = [x for r in G.values() for x in cr.missing_evidence(r)]
    check("(1) committed: every one of the %d plan rows and every split part has its whole evidence block" % len(G), not lack, lack[:5])
    lack = [x for m, r in E["mids"].items() for x in cr.missing_evidence(dict(r, mid=m))]
    check("(1) committed: every row of kb/status/remint_evidence.json has it too", not lack and set(E["mids"]) == set(G), lack[:5])
    def published_ok(ev):
        got, full = ev["confidence"], cr.compose(ev["sources"], P["settings"]["weights"], P["settings"]["credit_weight_ai"])
        return (got.get("value") == full["value"] and got.get("credit_weight_ai") == full["credit_weight_ai"]
                and got.get("corroborators_counted") == full["corroborators_counted"]
                and "composed_from" not in got and "rule" not in got)
    bad = [m for m, r in G.items() for e in [r["evidence"]] + [p["evidence"] for p in r["parts"]] if not published_ok(e)]
    check("(2) committed: every confidence recomputes from its sources and the plan's settings", not bad, bad[:5])
    check("(11) committed: a dry run, nothing applied", P["dry_run"] is True and P["applied"] is False and E["dry_run"] is True)
    check("(7) committed: no D row passes the apply rule; no A, B or E row carries a pass",
          not [m for m, r in G.items() if r["apply_rule_pass"] is True and r["action"] != "C"])
    # (13) committed: the split rule over every split of the plan and of the card's file
    S = [r for r in G.values() if r["parts"]]
    faults = [x for r in S for x in cr.split_rule_faults(r)] + [x for m, r in E["mids"].items() for x in cr.split_rule_faults(dict(r, mid=m))]
    check("(13) committed: every one of the %d splits records its route, and no automatic one misses a condition" % len(S), not faults, faults[:5])
    if not faults:    # the readings below need each split's block
        again = [r["mid"] for r in S if r["evidence"]["split_rule"]["route"] == "automatic" and not (
            all(p["evidence"]["counts"]["outline_districts"] >= 2 for p in r["parts"]) and len(r["parts"]) >= 2
            and set(r["evidence"]["split_rule"]["conditions"]["second_source_agrees"]["sources"]) & {"description", "title_code"}
            and min(p["evidence"]["confidence"]["value"] or 0 for p in r["parts"]) >= 85)]
        check("(13) committed: read a second way, no automatic split misses any of the three", not again, again[:5])
        check("(13) committed: no split backed only by program outcomes is automatic",
              not [r["mid"] for r in S if r["evidence"]["split_rule"]["route"] == "automatic"
                   and (r["evidence"]["split_rule"]["program_outcomes_only"] or r["evidence"]["split_rule"]["backed_by"] in ([], ["program_outcomes"]))])
        check("(13) committed: a row that is no split carries no route", not [m for m, r in G.items() if not r["parts"] and "split_rule" in r["evidence"]])
        with open(os.path.join(os.path.dirname(path), "split_review_queue.json"), encoding="utf-8") as f:
            Q = json.load(f)
        cards = [c_ for b in Q["batches"] for c_ in b["cards"]]
        # A split cleared outside the rule (r["route"] == "cleared") leaves the queue. Its evidence keeps the rule's verdict.
        want = sorted((r for r in S if r.get("route") == "review"),
                      key=lambda r: (-r["reach"], -r["evidence"]["counts"]["eligible"], r["mid"]))
        n_auto = sum(1 for r in S if r.get("route") == "automatic")
        cleared = [r for r in S if r.get("route") == "cleared"]
        check("(13) committed: the review queue holds every split to review once, in the stable order, and no automatic one",
              [c_["id"] for c_ in cards] == [r["mid"] for r in want]
              and Q["automatic"] == sorted(r["mid"] for r in S if r.get("route") == "automatic")
              and not set(r["mid"] for r in cleared) & {c_["id"] for c_ in cards}
              and all(r["evidence"]["split_rule"]["route"] in ("automatic", "review") for r in cleared),
              [len(cards), len(want), len(cleared)])
        check("(13) committed: batches of 6, the last one the remainder",
              all(b["n"] == len(b["cards"]) == 6 for b in Q["batches"][:-1]) and (not Q["batches"] or 1 <= len(Q["batches"][-1]["cards"]) <= 6)
              and [b["batch"] for b in Q["batches"]] == list(range(1, len(Q["batches"]) + 1)), [len(b["cards"]) for b in Q["batches"]][-3:])
        check("(13) committed: the counts are the rows' own: %d automatic, %d to review, %d parts" % (n_auto, len(want), sum(len(r["parts"]) for r in S)),
              P["counts"]["splits"]["automatic"] == n_auto == Q["counts"]["automatic"] and P["counts"]["splits"]["review"] == len(want) == Q["counts"]["review"]
              and P["counts"]["splits"]["splits"] == len(S) and P["counts"]["splits"]["parts"] == sum(len(r["parts"]) for r in S), P["counts"]["splits"])
        check("(13) committed: the queue is dry-run data with no save key", Q["dry_run"] is True and not any("keys" in c_ for c_ in cards))
    check("(10) committed: no DANC, no modal TOP 1001.00 or 1008.00",
          not [m for m, r in G.items() if m.startswith("DANC ") or r["evidence"]["sources"]["top_cip"]["modal_top"] in cr.OFF_TOPS])
    both = set(G) & (set(P["batch_rule"]["off_ids"]) | set(P["batch_rule"]["pending_subject_ids"]))
    check("(10) committed: no carved-out group is in the batch", not both and P["batch_rule"]["batch"] == len(G), sorted(both)[:5])
    for m, r in G.items():
        if r["action"] in ("B", "C", "D") and r["parts"]:
            n = sum(len(p["members"]) for p in r["parts"])
            homes = {}
            for i, p in enumerate(r["parts"]):
                for x in p["members"]:
                    homes.setdefault(tuple(x), set()).add(i)
            if n != r["evidence"]["counts"]["eligible"] or any(len(v) > 1 for v in homes.values()):
                FAILS.append("(5) committed: %s parts hold %d of %d" % (m, n, r["evidence"]["counts"]["eligible"]))
                print("FAIL " + FAILS[-1])
    check("(5) committed: every split's parts hold each eligible member once", not [x for x in FAILS if x.startswith("(5) committed")])
    text = json.dumps(P) + json.dumps(E)
    import re
    check("(11) committed: no email address and only role words in by_role", not re.search(r"[A-Za-z0-9._-]+@[A-Za-z0-9-]+\.[a-z]{2,}", text)
          and set(re.findall(r'"by_role": "([^"]*)"', text)) <= {cr.ROLE_LEAD, cr.ROLE_REVIEWER, cr.ROLE_CURATION})
    rule = P["batch_rule"]
    hl = rule["handoff_list"]
    stamp = P["inputs"]["members_generated_at"]
    # The 443 was counted on origin/main 50263e0154, whose members file is stamped 2026-12-16 00:03. A plan rebuilt on a
    # later members file states its own count and its difference from the list; the pin holds for the pinned inputs.
    if stamp == "2026-12-16 00:03":
        check("(8) the batch is COBIx's 443 ids, by the rule on the loader's posted reads", rule["batch"] == 443 == len(G)
              and hl["count"] == 443 and hl["in_list_not_in_batch"] == [] and hl["in_batch_not_in_list"] == [],
              [rule["batch"], len(hl["in_list_not_in_batch"]), len(hl["in_batch_not_in_list"])])
    else:
        check("(8) a plan on later inputs states its difference from the list", isinstance(hl.get("in_list_not_in_batch"), list))
    ref = rule.get("on_refreshed_reads") or {}
    check("(8) the plan names what the refreshed reads would add, and adds none of it",
          isinstance(ref.get("would_join"), list) and not set(ref["would_join"]) & set(G)
          and ref.get("batch") == len(G) + len(ref["would_join"]) - len(ref.get("would_leave") or []), ref.get("batch"))
    check("(8) the actions on the readiness file's states are counted beside the refreshed ones",
          sum(P["counts"]["by_action_on_readiness_file_states"].values()) == len(G) == sum(P["counts"]["by_action"].values()))

# A missing required input fails the run. It is not read as "no rulings" or an empty readiness file.
miss = tempfile.mkdtemp(prefix="content_remint_missing_")
try:
    os.makedirs(os.path.join(miss, "kb", "status"))
    try:
        cr.require_json(miss, "kb/coci_curation.json")
        check("(14) a missing curation file fails the run", False)
    except SystemExit as e:
        check("(14) a missing curation file fails the run", "missing input: kb/coci_curation.json" in str(e), e)
    try:
        cr.require_json(miss, "kb/status/mapped_remint_readiness.json")
        check("(14) a missing readiness file fails the run", False)
    except SystemExit as e:
        check("(14) a missing readiness file fails the run", "missing input: kb/status/mapped_remint_readiness.json" in str(e), e)
    try:
        cr.require_json(miss, "kb/content_remint_out/approved_splits.json")
        check("(14) a missing approved-splits file fails the run", False)
    except SystemExit as e:
        check("(14) a missing approved-splits file fails the run",
              "missing input: kb/content_remint_out/approved_splits.json" in str(e), e)
    os.makedirs(os.path.join(miss, "kb", "content_remint_out"))
    with open(os.path.join(miss, "kb", "content_remint_out", "approved_splits.json"), "w", encoding="utf-8") as f:
        json.dump({}, f)
    try:
        cr.load_approved_splits(miss)
        check("(14) an approved-splits file with no splits object fails the run", False)
    except SystemExit as e:
        check("(14) an approved-splits file with no splits object fails the run",
              "has no splits" in str(e), e)
    bad_dir = os.path.join(miss, "kb", "program_requirements_college", "x", "records")
    os.makedirs(bad_dir)
    with open(os.path.join(bad_dir, "a.json"), "w", encoding="utf-8") as f:
        f.write("{")
    try:
        cr.load_plos(miss, None)
        check("(14) an unreadable program record fails the run", False)
    except SystemExit as e:
        check("(14) an unreadable program record fails the run", "unreadable program records (1)" in str(e), e)
finally:
    shutil.rmtree(miss, ignore_errors=True)

# A split that puts courses on an id must list every merge_into that still points there. Calling that id empty fails.
art = json.load(open(os.path.join(ROOT, "kb", "coci_articulations.json"), encoding="utf-8"))
cur = json.load(open(os.path.join(ROOT, "kb", "coci_curation.json"), encoding="utf-8"))
pointing = {}
for cid, v in (cur.get("curations") or {}).items():
    if isinstance(v, dict) and v.get("merge_into"):
        pointing.setdefault(v["merge_into"], []).append(cid)
for split in art.get("_content_split_applied") or []:
    check("(15) the split record has an undo line", isinstance(split.get("undo"), dict) and split["undo"].get("controls_back_to")
          and split["undo"].get("remove_ids") and split["undo"].get("restore") and split["undo"].get("articulation_course_id"))
    for part in split.get("parts") or []:
        mid = part.get("mid")
        live = sorted(pointing.get(mid) or [])
        listed = sorted(part.get("merge_into_still_points_here") or [])
        said = json.dumps(part).lower()
        check("(15) %s is not called an empty stub" % mid, "empty" not in said, said[:180])
        check("(15) every merge_into still pointing at %s is listed" % mid, live == listed, (live, listed))

# ── (16) The Batch-1 apply (kb/_content_remint_apply.py, S839): the three inputs COBIx cleared on 2026-12-18 ──────────
# Each guard runs on the committed apply and is proven to fail on a mutated copy, so a guard that cannot fail is caught.
import alias_chain as ac  # noqa: E402  (the one resolver; never a copy)

capply_spec = importlib.util.spec_from_file_location("content_remint_apply", os.path.join(ROOT, "kb", "_content_remint_apply.py"))
capply = importlib.util.module_from_spec(capply_spec)
capply_spec.loader.exec_module(capply)
AP = os.path.join(ROOT, "kb", "content_remint_out", capply.DATE, "apply")
if os.path.exists(os.path.join(AP, "plan.json")):
    plan = json.load(open(os.path.join(AP, "plan.json"), encoding="utf-8"))
    applied = bool(plan.get("applied"))
    receipt = os.path.join("kb", "content_remint_out", capply.DATE, "apply", "alias_map.json")
    later = ac.load_maps([m for m in ac.ALIAS_MAPS if capply.map_date(m) > capply.LIST_DATE])
    courses = json.load(open(os.path.join(ROOT, "kb", "coci_minted_courses.json"), encoding="utf-8"))["courses"]
    singles = json.load(open(os.path.join(ROOT, "kb", "coci_minted_singletons.json"), encoding="utf-8"))["courses"]
    mships = json.load(open(os.path.join(ROOT, "kb", "coci_minted_memberships.json"), encoding="utf-8"))["memberships"]
    cards = dict(singles, **courses)
    batch = json.load(open(os.path.join(ROOT, cr.HANDOFF_IDS), encoding="utf-8"))["batch1"]
    check("(16) the apply is landed and its receipt is in kb/alias_chain.py's chain", applied and receipt in ac.ALIAS_MAPS,
          (applied, receipt in ac.ALIAS_MAPS))

    # (16a) a live discipline row is never ignored: every live `discipline` row on a Batch-1 id holds on the card the
    # id resolves to through the chain.
    live = [line.rstrip("\n").split("|") for line in open(os.path.join(ROOT, "kb", "content_remint_out", capply.DATE,
                                                                       "live_disciplines_read.txt"), encoding="utf-8")
            if not line.startswith("#") and line.count("|") == 4]
    def ignored_live(cards_after):
        out = []
        for cid, kind, value, who, _ in live:
            if kind != "d" or cid not in batch:
                continue
            now = ac.resolve_id(cid, later)
            if (cards_after.get(now) or {}).get("discipline") != value:
                out.append((cid, now, value, (cards_after.get(now) or {}).get("discipline")))
        return out
    miss = ignored_live(cards)
    check("(16a) every live discipline row on a Batch-1 card holds after the apply", not miss, miss[:5])
    probe = [r for r in live if r[1] == "d" and r[0] in batch]
    if probe:
        mut = dict(cards)
        k = ac.resolve_id(probe[0][0], later)
        mut[k] = dict(mut.get(k) or {}, discipline="Business" if probe[0][2] != "Business" else "Accounting")
        check("(16a) the guard fails when one live row is ignored", bool(ignored_live(mut)))

    # (16b) a split card never keeps members of two disciplines in one part: every member whose own subject resolves
    # sits in that discipline's part (the seven COBIx-cleared cards), and every part names one discipline.
    def mixed_parts(splits):
        bad = []
        for cid in capply.SPLIT_CARDS:
            for p in (splits.get(cid) or {}).get("parts") or []:
                ds = {m["discipline"] for m in p["members"] if m.get("discipline")}
                if ds - {p["discipline"]}:
                    bad.append((cid, p["discipline"], sorted(ds)))
        return bad
    check("(16b) the seven splits: all seven are in the plan, each with two or more parts",
          all(len((plan["splits"].get(c) or {}).get("parts") or []) >= 2 for c in capply.SPLIT_CARDS))
    check("(16b) no split part holds members of two disciplines", not mixed_parts(plan["splits"]), mixed_parts(plan["splits"]))
    mut = json.loads(json.dumps(plan["splits"]))
    parts = mut["DENT M1042"]["parts"]
    donor = next(p for p in parts if not p["keeps_id"] and p["members"])
    parts[0]["members"].append(donor["members"][0])
    check("(16b) the guard fails when a member of one discipline joins another's part", bool(mixed_parts(mut)))
    if applied:
        placed = {}
        for p in plan["splits"]["DENT M1042"]["parts"]:
            for m in p["members"]:
                placed[(m["college"], m["code"])] = p["new_id"]
        wrong = []
        for (col, code), nid in placed.items():
            on = [k for k, ms in mships.items() if any(mr.get("college") == col and capply.mr.code_of(mr) == code for mr in ms)]
            if nid not in on:
                wrong.append((col, code, nid, on))
        check("(16b) after the apply each DENT M1042 member sits on its part's card", not wrong, wrong[:4])

    # (16c) Electricity, Electronics and Electronic Technology: none is dropped. Every card of the three that holds two
    # or more of them lists the others, and no card of the three moves to another of the three.
    def dropped(cross_rows, moves):
        bad = [(c["course_id"], c["value"]) for c in cross_rows
               if c["op"] in ("insert", "update") and not set(c["holds"]) - {c["discipline"]} <= set(capply.split_list(c["value"]))]
        bad += [(k, v["discipline"]) for k, v in moves.items()
                if v.get("discipline_before") in capply.ELEC and v["discipline"] in capply.ELEC and v["discipline"] != v["discipline_before"]]
        return bad
    check("(16c) the plan cross-lists the three across overlapping cards", len(plan["cross_lists"]) > 0 and not dropped(plan["cross_lists"], plan["moves"]),
          dropped(plan["cross_lists"], plan["moves"])[:5])
    mut = json.loads(json.dumps(plan["cross_lists"]))
    two = next(c for c in mut if len(set(c["holds"]) - {c["discipline"]}) >= 1)
    two["value"] = ""
    check("(16c) the guard fails when a cross-list drops one of the three", bool(dropped(mut, plan["moves"])))
    sql = open(os.path.join(ROOT, "kb", "migrations", capply.MIGRATION_STEM + ".sql"), encoding="utf-8").read()
    check("(16c) every planned cross-list is in the migration", all(("'%s', 'cross_listed_disciplines', '%s'" % (c["course_id"], c["value"])) in sql
                                                                 for c in plan["cross_lists"] if c["op"] == "insert"))

    # (16d) American River's CARPT 215 and IW 170 leave Electricity.
    def in_elec(ms, cs):
        out = []
        for k, rows in ms.items():
            for m in rows:
                if m.get("college", "").startswith("American River") and capply.mr.code_of(m) in ("CARPT 215", "IW 170"):
                    if (cs.get(k) or {}).get("discipline") == "Electricity":
                        out.append((k, capply.mr.code_of(m)))
        return out
    if applied:
        check("(16d) CARPT 215 and IW 170 sit on no Electricity card", not in_elec(mships, cards), in_elec(mships, cards))
        found = {capply.mr.code_of(m) for rows in mships.values() for m in rows if m.get("college", "").startswith("American River")
                 and capply.mr.code_of(m) in ("CARPT 215", "IW 170")}
        check("(16d) both courses are still on a card (moved, not dropped)", found == {"CARPT 215", "IW 170"}, found)
        mut = dict(mships)
        mut["ELEC M1047"] = list(mships.get("ELEC M1047") or []) + [m for rows in mships.values() for m in rows
                                                                    if capply.mr.code_of(m) == "CARPT 215" and m.get("college", "").startswith("American River")][:1]
        check("(16d) the guard fails when CARPT 215 is back on an Electricity card", bool(in_elec(mut, cards)))
    strays = {(s["college"], s["code"]) for s in plan["elec"]["strays"]}
    check("(16d) the plan names both strays", {("American River College", "CARPT 215"), ("American River College", "IW 170")} <= strays, sorted(strays)[:6])

    # (16e) an id is compared only after kb/alias_chain.py resolves it: the Dec-15 list meets the live cards through the
    # chain; read directly, the ids this pass moved read as dead, so a direct compare would report live cards as gone.
    alive = set(cards) | {k for k, v in json.load(open(os.path.join(ROOT, "kb", "coci_curation.json"), encoding="utf-8"))["curations"].items()
                          if isinstance(v, dict) and v.get("merge_into")}
    dead_chain = [i for i in batch if ac.resolve_id(i, later) not in alive]
    dead_direct = [i for i in batch if i not in alive]
    if applied:
        check("(16e) through the chain every Batch-1 id meets a live card", not dead_chain, dead_chain[:5])
        check("(16e) read directly, the moved ids read dead (the guard can fail)", set(plan["alias"]) & set(batch) <= set(dead_direct),
              sorted(set(plan["alias"]) & set(batch) - set(dead_direct))[:5])
    src = open(os.path.join(ROOT, "kb", "_content_remint_apply.py"), encoding="utf-8").read()
    check("(16e) the apply imports kb/alias_chain.py and defines no resolver of its own",
          "import alias_chain as ac" in src and "def resolve(" not in src and "def resolve_id(" not in src)

    # (16f) The overlay after the apply. It is the fold's bytes (kb/_apply_curation.py overlay_doc): keys sorted and
    # `count` the entries held. Before the fix the re-key kept each moved key at its old place and the five pointer
    # deletes left `count` at 31225 over 31220 entries, so tests/honors_of_test.py's byte-identical check went red.
    ov_doc = json.load(open(os.path.join(ROOT, "kb", "coci_curation.json"), encoding="utf-8"))
    def overlay_faults(doc):
        keys = list(doc["curations"])
        return ([] if keys == sorted(keys) else ["keys out of order"]) + \
               ([] if doc.get("count") == len(keys) else ["count %s over %d entries" % (doc.get("count"), len(keys))])
    if applied:
        check("(16f) the overlay is in the fold's key order and its count is its entries", not overlay_faults(ov_doc),
              overlay_faults(ov_doc))
        mut = dict(ov_doc, count=ov_doc["count"] + 5)
        check("(16f) the guard fails on a stale count", bool(overlay_faults(mut)))
        mut = dict(ov_doc, curations=dict(sorted(ov_doc["curations"].items(), reverse=True)))
        check("(16f) the guard fails on keys out of order", bool(overlay_faults(mut)))
    src_apply = open(os.path.join(ROOT, "kb", "_content_remint_apply.py"), encoding="utf-8").read()
    check("(16f) apply_plan writes the overlay sorted with its count",
          'd["curation"]["curations"] = dict(sorted(d["curation"]["curations"].items()))' in src_apply
          and 'd["curation"]["count"] = len(d["curation"]["curations"])' in src_apply)

    # (16g) Every Honors pair follows its base (docs/reference/honors_of_design.md): no honors_of key or value is left
    # on an id this receipt moved. HUMA M10ME's base HUMA M1110 (step 1, 2026-11-14) reads RLST M1110, and FTVE M10NK's
    # base COMP M1085 reads MULT M1180; the live re-key (supabase-rekey.yml) moves the rows the same way.
    moved = {k: ac.step(v) for k, v in ac.load_alias(receipt).items() if ac.step(v) and ac.step(v) != k}
    def stale_honors(curs):
        return sorted((k, v["honors_of"]) for k, v in curs.items()
                      if isinstance(v, dict) and v.get("honors_of") and (k in moved or v["honors_of"] in moved))
    if applied:
        check("(16g) no Honors pair names an id the remint moved", not stale_honors(ov_doc["curations"]),
              stale_honors(ov_doc["curations"])[:5])
        check("(16g) HUMA M10ME's base follows to RLST M1110",
              (ov_doc["curations"].get("HUMA M10ME") or {}).get("honors_of") == "RLST M1110")
        mut = dict(ov_doc["curations"], **{"HUMA M10ME": dict(ov_doc["curations"]["HUMA M10ME"], honors_of="HUMA M1110")})
        check("(16g) the guard fails when a pair keeps its old base", bool(stale_honors(mut)))

    # The retire check: a card retires only with no member and no card merged into it.
    for k, x in plan["retire"].items():
        check("(16) %s retires only when nothing reaches it" % k, (not x["retire"]) or x["list_courses_after"] == 0, x)

# ── (17) Re-mint step 3 (S849): a split code's member is never filed by its code alone (kb/split_codes.py) ──────────
# The statewide filing reads a local subject code with no college. Where the code means different disciplines at
# different colleges, its statewide answer stands only when the college's own identity members under it agree; else
# the course is held (split_code_held) and stays in its card's own part. What fails without it: Cerritos CS 102 La
# Chicana (ETHN M1020) reads Computer Information Systems, the S842 misfile shape (DA: Advanced Tap Dance to DENT).
import split_codes as SC  # noqa: E402
rows = [("DA", "Dance College", "Dance"), ("DA", "Dance College", "Dance"), ("DA", "Dental College", "Dental Technology"),
        ("ENGL", "Dance College", "English"), ("ENGL", "Dental College", "English")]
sc = SC.SplitCodes(rows)
check("(17a) a code two colleges file under two disciplines is split; one discipline everywhere is not",
      sc.split("DA") and not sc.split("ENGL") and sc.meanings("DA") == ["Dance", "Dental Technology"])
check("(17a) each college's own discipline under a split code", sc.of("DA", "Dance College") == "Dance"
      and sc.of("DA", "Dental College") == "Dental Technology" and sc.of("DA", "Nowhere") is None)
tie = SC.SplitCodes([("X", "C", "B"), ("X", "C", "A")])
check("(17a) a tie at one college reads its alphabetically first discipline", tie.of("X", "C") == "A")
mem = {"DENT M1009": [{"college": "Dance College", "subject": "DA"}], "DANC M1001": [{"college": "Dance College", "subject": "DA"}],
       "DENT M1001": [{"college": "Dental College", "subject": "DA"}]}
recs = {"DENT M1009": {"discipline": "Dental Technology"}, "DANC M1001": {"discipline": "Dance"},
        "DENT M1001": {"discipline": "Dental Technology"}}
check("(17b) a misfile sweep flag carries no vote: with it, the misfile masks nothing",
      SC.SplitCodes(SC.holders(mem, recs, skip={"DENT M1009"})).of("DA", "Dance College") == "Dance")


class _FakeD:
    def __init__(self, hit, src):
        self.hit, self.src = hit, src

    def resolve(self, slug, code, band):
        return self.hit, self.src


def _resolver(hit, src):
    r = capply.Resolver.__new__(capply.Resolver)
    r.d, r.slugs, r.cache = _FakeD(hit, src), {"dance college": "dance", "dental college": "dental"}, {}
    r.split = sc
    return r


_orig_key = capply.SD.college_key
capply.SD.college_key = lambda c: (c or "").lower()
try:
    held = _resolver({"discipline": "Dental Technology", "key": "STATE:DA"}, "local_subjects_list").of("Dance College", "DA")
    check("(17c) ⭐ the statewide answer on a split code its college disagrees with is held, both answers beside it",
          held["discipline"] is None and held["from"] == "split_code_held" and held["statewide"] == "Dental Technology"
          and held["college_own"] == "Dance", held)
    ok = _resolver({"discipline": "Dental Technology", "key": "STATE:DA"}, "local_subjects_list").of("Dental College", "DA")
    check("(17c) the statewide answer stands where the college's own members agree",
          ok["discipline"] == "Dental Technology" and ok["from"] == "local_subjects_list", ok)
    own = _resolver({"discipline": "Dental Technology", "key": "dance|DA"}, "subject_decision").of("Dance College", "DA")
    check("(17c) a college's own save stands on a split code", own["discipline"] == "Dental Technology"
          and own["from"] == "subject_decision", own)
    none = _resolver({"discipline": "Dental Technology", "key": "STATE:DA"}, "local_subjects_list")
    none.split = None
    check("(17c) with no split measure the resolver reads as before",
          none.of("Dance College", "DA")["discipline"] == "Dental Technology")
    u = capply.course_discipline({"college": "Dance College", "subject": "DA", "course_number": "10"},
                                 _resolver({"discipline": "Dental Technology", "key": "STATE:DA"}, "local_subjects_list"))
    check("(17c) course_discipline carries the held course's two answers", u["discipline"] is None
          and u["statewide"] == "Dental Technology" and u["college_own"] == "Dance", u)
finally:
    capply.SD.college_key = _orig_key

# (17d) On the identity files as they stand: the three records confirmed by hand in S849.
import _eths_remint as _er  # noqa: E402
_docs = _er.load_docs(os.path.join(ROOT, "kb"))
_res = capply.Resolver(ROOT, split=SC.SplitCodes(SC.holders(_docs["memberships"]["memberships"], _docs["courses"]["courses"],
                                                            SC.misfiled_mids())))
# (the statewide filing's reading of each code, which names another subject at that college)
for col, code, cid, wrong in [("Cerritos College", "CS", "ETHN M1020", "Computer Information Systems"),
                              ("Clovis Community College", "ESC", "IDST M1068", "Earth Science"),
                              ("El Camino College", "AHIS", "ARTS M1070", "History")]:
    h = _res.of(col, code)
    check("(17d) ⭐ %s %s (%s) is not filed by its code's statewide meaning, %s" % (col, code, cid, wrong),
          h["discipline"] != wrong and (h["from"] != "split_code_held" or h["statewide"] == wrong), h)
src3 = open(os.path.join(ROOT, "kb", "_content_remint_apply.py"), encoding="utf-8").read()
check("(17e) load_inputs builds the Resolver with the split measure, the sweep's flags left out",
      "Resolver(root, split=SC.SplitCodes(SC.holders(" in src3 and "SC.misfiled_mids()" in src3)

print("\n%d FAILED" % len(FAILS) if FAILS else "\nALL PASS")
sys.exit(1 if FAILS else 0)
