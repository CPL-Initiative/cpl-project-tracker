#!/usr/bin/env python3
"""Guard Sam's final Common CR Reference rules (2026-12-18) in kb/_build_cr_reference.py.

    python3 tests/cr_reference_rules_test.py

Sam cleared the review queue in public.cr_reference_decisions (1,931 confirmed rows and one split) and ruled
(cpl_memory r-common-cr-reference-final-rules-sam-2026-12-18):

  1. One title form, "Community and the Justice System (C-ID AJ 160) (3 units)": an hour lead moves to the end as
     units 1:1, a C-ID sits in parentheses before the units, and a literal "NULL" C-ID is no C-ID.
  2. The same learning under several local departments is one CR with primary and secondary subjects, as each
     confirmed row's note records them; different learning stays separate; the split GE line is replaced by exactly
     the four HIST exam rows.
  3. A group whose local subject codes the confirmed decisions map 100% to one subject takes it at 100, over the
     phrase families that drag Auto Electrical Systems 1 to "check" at 65 beside AVIA and INDT rows.
  4. The decisions are read live, and a failed read stops the build loudly; it never writes a decision-less worklist.

Each check guards a failure mode, and rule 3's fixture is run both with the fix and with it switched off, so the
check is known to go red without it.
"""

from __future__ import annotations

import collections
import importlib.util
import io
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
spec = importlib.util.spec_from_file_location("build_cr_rules", os.path.join(ROOT, "kb", "_build_cr_reference.py"))
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)

failures: list[str] = []


def check(cond, msg):
    if not cond:
        failures.append(msg)


# ── 1. The title form ─────────────────────────────────────────────────────
b.CID_TITLES, b.CCN_TITLES = {}, {"ENGL C1000": "Academic Reading and Writing"}
U = b.wording_units
cases = [
    ("3 hours in Community and the Justice System", [], "Community and the Justice System (3 units)"),
    ("AJ 160 — Community and the Justice System", [U("3 hours in Community Relations")],
     "Community and the Justice System (C-ID AJ 160) (3 units)"),
    ("SPAN 100 — Elementary Spanish I", [U("4 hours in X"), U("5 hours in X")],
     "Elementary Spanish I (C-ID SPAN 100) (4–5 units)"),
    ("1 hour in Knots", [], "Knots (1 unit)"),
    ("1.5 hours in Rigging", [], "Rigging (1.5 units)"),
    ("0 hours in Electric Vehicle Safety", [], "Electric Vehicle Safety (noncredit)"),
    ("3-4 hours in Engine Repair", [], "Engine Repair (3–4 units)"),
    ("NULL — Water Treatment I", [U("3 hours in Water Treatment I")], "Water Treatment I (3 units)"),
    ("Water Treatment I (C-ID NULL) (3 units)", [], "Water Treatment I (3 units)"),
    ("ENGL C1000 — Academic Reading and Writing", [U("3 hours in X")],
     "Academic Reading and Writing (CCN ENGL C1000) (3 units)"),
    # A wording that only looks like an id stays a wording: "CSU GE E" carries no course number.
    ("3 hours in CSU GE E — Lifelong Understanding", [], "CSU GE E — Lifelong Understanding (3 units)"),
]
for name, members, want in cases:
    got = b.format_title(name, members)
    check(got == want, "format_title(%r) should read %r, got %r" % (name, want, got))
    check(b.format_title(got, members) == got, "format_title is not idempotent on %r" % got)
check(b.official_name("Community and the Justice System", "NULL") == "Community and the Justice System",
      "a literal NULL C-ID must name no C-ID")


# ── A small corpus the builder runs on ────────────────────────────────────
def peer(rec, cred, college, subject, course=None, system=None):
    return {"credit_rec": rec, "unified_title": cred, "college": college, "subject": subject,
            "course_id": course, "identity_system": system}


peers = list(
    # Same learning under three local departments (rule 2): one CR.
    [peer("3 hours in Welding Fundamentals", "AWS SENSE", c, s) for c, s in (("A", "WELD"), ("B", "CNST"), ("C", "MACH"))]
    # Different learning under a similar title: two CRs.
    + [peer("3 hours in Fire Safety", "FF1", "D", "FIRE"), peer("3 hours in Construction Safety", "OSHA 10", "E", "CNST")]
    # The split GE line.
    + [peer("3 hours in Humanities or Social and Behavioral Sciences", "AP Exams", "F", "HIST")]
    # A literal NULL course id.
    + [peer("3 hours in Water Treatment I", "Water Op", "G", "WWTR", "NULL", "C-ID")]
    # Rule 3: Auto Electrical Systems 1 under AUT and AUTO, and the AVIA and INDT rows sharing "electrical systems".
    + [peer("4 hours in Auto Electrical Systems 1", "ASE A6", c, s, "AUTO M1097", "M-ID")
       for c, s in (("H", "AUT"), ("I", "AUTO"), ("J", "AUTO"))]
    + [peer("3 hours in Electrical Systems", "ASE A6", c, "AUTO", "AUTO M1098", "M-ID") for c in "VW"]
    + [peer("4 hours in Airframe Electrical Systems", "FAA A&P", c, "AVIM", "AVIA M1201", "M-ID") for c in "KLMN"]
    + [peer("3 hours in Industrial Electrical Systems", "NCCER", c, "IETE", "INDT M1050", "M-ID") for c in "OPQ"]
    + [peer("3 hours in Automotive Brakes", "ASE A5", c, "AUT", "AUTO M1010", "M-ID") for c in "RS"]
    + [peer("4 hours in Engine Repair", "ASE A1", c, "AUTO", "AUTO M1020", "M-ID") for c in "TU"]
    # An M-ID filed under neither named subject (the S839 re-mint lead): AVIA decided, the card under INDT.
    + [peer("2 hours in Maintenance Procedures Laboratory", "FAA A&P", c, "AVIATEK", "INDT M10XA", "M-ID") for c in "XY"]
)


def build(decisions, code_fix=True):
    orig_load, orig_official, orig_codes = b.load, b.load_official, b.codes_subject
    b.load = lambda path, label: ({"peer_articulations": json.loads(json.dumps(peers))}
                                  if path == b.PEERS else {"rows": []})
    b.load_official = lambda: ({}, {})
    if not code_fix:
        b.codes_subject = lambda codes, code_map: None
    try:
        groups, stats = b.build(decisions)
    finally:
        b.load, b.load_official, b.codes_subject = orig_load, orig_official, orig_codes
    return {g["key"]: g for g in groups}, stats


def row(key, decision, canonical, members, note, excluded=()):
    return {"group_key": key, "decision": decision, "canonical": canonical, "members": list(members),
            "excluded": list(excluded), "note": note, "updated_at": "2026-12-18T22:40:00Z"}


GE = "3 hours in Humanities or Social and Behavioral Sciences"
DECISIONS = [
    row("welding fundamentals", "confirmed", "Welding Fundamentals (3 units)", ["3 hours in Welding Fundamentals"],
        "Primary subject: WELD; secondary subjects: CNST, MACH. Confirmed by Sam (Batch 21 #90, 65% tier)."),
    row("fire safety", "confirmed", "Fire Safety (3 units)", ["3 hours in Fire Safety"],
        "Batch 12 #6 — FIRE (separate from Construction OSHA safety)."),
    row("construction safety", "confirmed", "Construction Safety (3 units)", ["3 hours in Construction Safety"],
        "Subject: CNST. Confirmed by Sam."),
    row("humanities or social behavioral sciences", "split", "Split into 4 standardized History exam CRs", [],
        "Replaced by 4 separate standardized-exam CRs per Sam ruling Dec 18, 2026.", excluded=[GE]),
    row("water treatment i", "confirmed", "3 hours in Water Treatment I", ["3 hours in Water Treatment I"],
        "Batch 9 #7 (ENVS, 89%, dropped literal NULL C-ID)."),
    row("automotive brakes", "confirmed", "Automotive Brakes (3 units)", ["3 hours in Automotive Brakes"],
        "100% subject confidence (AUTO, 2 rows/2 colleges)"),
    row("engine repair", "confirmed", "Engine Repair (4 units)", ["4 hours in Engine Repair"],
        "100% subject confidence (AUTO, 2 rows/2 colleges)"),
    row("maintenance procedures laboratory", "confirmed", "Maintenance Procedures Laboratory (2 units)",
        ["2 hours in Maintenance Procedures Laboratory"], "Subject: AVIA. Confirmed by Sam."),
    # An unrelated "Split from" note that names another line must not join the split.
    row("ap art history", "confirmed", "AP Art History (3 units)", ["3 hours in AP Art History"],
        "Subject: ARTH. Split from GE-bucket line (3 hours in Arts or Humanities)."),
] + [row(k, "confirmed", t + " (3 units)", ["3 hours in " + t],
         "Subject: HIST. Split from GE-bucket line (%s). Confirmed by Sam (Batch 23 #6)." % GE)
     for k, t in (("ap european history", "AP European History"), ("ap united states history", "AP United States History"),
                  ("ap world history", "AP World History"), ("ib history hl", "IB History HL"))]

G, stats = build(DECISIONS)

# Rule 1 in the build: the hour lead moved, the NULL course dropped.
wt = G.get("water treatment i") or {}
check(wt.get("canonical") == "Water Treatment I (3 units)", "the decided name reads in the one form, got %r" % wt.get("canonical"))
check(wt.get("official_id") is None and "NULL" not in json.dumps(wt.get("courses")),
      "a literal NULL course id must reach no group, got %r" % ((wt.get("official_id"), wt.get("courses")),))
check(wt.get("decision_canonical") == "3 hours in Water Treatment I", "the build keeps the text it read beside its form")

# Rule 2: same learning, one CR with primary and secondary subjects.
wf = G.get("welding fundamentals") or {}
check(sum(1 for k in G if "welding" in k) == 1 and wf.get("subjects") == ["CNST", "MACH", "WELD"],
      "the same learning under three departments must stay one CR, got %r" % [k for k in G if "welding" in k])
check(wf.get("primary_subject") == "WELD" and wf.get("secondary_subjects") == ["CNST", "MACH"],
      "the note's primary and secondary subjects must be kept, got %r" % ((wf.get("primary_subject"), wf.get("secondary_subjects")),))
check((wf.get("recommended_subject") or {}).get("subject") == "WELD" and wf["recommended_subject"]["confidence"] == 100,
      "the curator's primary is the common subject at 100")
check(stats.get("groups_with_secondary_subjects") == 1, "one group carries secondary subjects, got %r" % stats.get("groups_with_secondary_subjects"))
# ...and different learning under a similar title stays two CRs with their own subjects.
check((G.get("fire safety") or {}).get("primary_subject") == "FIRE"
      and (G.get("construction safety") or {}).get("primary_subject") == "CNST",
      "Fire safety and Construction safety must stay two CRs under their own subjects")

# Rule 2: the split row yields exactly the four HIST exam rows.
HIST4 = ["ap european history", "ap united states history", "ap world history", "ib history hl"]
ge = G.get("humanities or social behavioral sciences") or {}
check(ge.get("decision") == "split" and ge.get("split_into") == HIST4,
      "the split row must name exactly the four HIST exams, got %r" % ge.get("split_into"))
for k in HIST4:
    h = G.get(k) or {}
    check(h.get("primary_subject") == "HIST" and h.get("canonical", "").endswith(" (3 units)")
          and h.get("replaces") == "humanities or social behavioral sciences" and h.get("rows") == 0,
          "%s must be its own HIST reference at 3 units, got %r" % (k, {f: h.get(f) for f in ("canonical", "primary_subject", "replaces")}))
check("replaces" not in (G.get("ap art history") or {}) and stats.get("groups_decision_only") == 5,
      "a Split-from note naming another line must not join the split")

# Rule 3: Auto Electrical Systems 1 (AUT, AUTO) is not dragged to 65 by the AVIA and INDT "electrical systems" rows.
ae = (G.get("auto electrical systems 1") or {}).get("recommended_subject") or {}
check(ae.get("subject") == "AUTO" and ae.get("confidence") == 100 and ae.get("source") == "local_codes_confirmed",
      "AUT and AUTO confirmed 100%% to AUTO must read AUTO at 100, got %r" % ae)
G_off, _ = build(DECISIONS, code_fix=False)
ae_off = (G_off.get("auto electrical systems 1") or {}).get("recommended_subject") or {}
check(ae_off.get("flag") == "check" and ae_off.get("confidence") == 65,
      "control: without the rule the fixture must read check at 65 (else it proves nothing), got %r" % ae_off)
# A code the decisions map two ways is not confirmed.
check(b.codes_subject(["AUT", "AUTO"], {"AUT": "AUTO", "AUTO": "AUTO"}) == "AUTO", "two codes to one subject resolve")
check(b.codes_subject(["AUT", "AVIM"], {"AUT": "AUTO"}) is None, "an unmapped code resolves nothing")
check(b.confirmed_code_map({"a": "AUTO", "b": "AVIA"}, {"a": ["AUT"], "b": ["AUT"]}) == {},
      "a code confirmed to two subjects is not 100%")

# The note forms a person or COBIx wrote.
NS = [
    ("Primary subject: WELD; secondary subject: CNST. Confirmed by Sam", ("WELD", ["CNST"])),
    ("Batch 13 #15 — WELD (cross-listed CNST/MACH where applicable).", ("WELD", ["CNST", "MACH"])),
    ("primary CARP, secondary CNST (all 9 rows Carpenters Apprenticeship).", ("CARP", ["CNST"])),
    ("Subject: HUMS. Confirmed by Sam (Batch 23 #5, no-signal tier).", ("HUMS", [])),
    ("Subject: AVIA. Confirmed | later ruling: Primary subject: AUTO; secondary subjects: AVIA", ("AUTO", ["AVIA"])),
]
for note, (p, sec) in NS:
    got = b.note_subjects(note, {"WELD", "CNST", "MACH", "CARP", "AUTO", "AVIA"})
    check(got == {"primary": p, "secondary": sec}, "note_subjects(%r) should be %r, got %r" % (note, (p, sec), got))
check(b.note_subjects("Batch 9 #1 (ARTH, 89%, C-ID ARTH 110).", {"WELD"}) is None,
      "an unlabeled code the repo does not know is no subject")
check(b.note_subjects("The college wording rule: the link is flagged.", None) is None, "no subject reads None")


# ── 4. The live read: Range-paginated, and loud when it fails ─────────────
class Resp(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


seen = []


def pager(rows):
    def opener(req, timeout=None):
        seen.append(req.get_header("Range"))
        lo, hi = (int(x) for x in req.get_header("Range").split("-"))
        return Resp(json.dumps(rows[lo:hi + 1]).encode())
    return opener


got = b.fetch_decisions_live(url="https://example.invalid", key="k", page=2, opener=pager([{"group_key": str(i)} for i in range(5)]))
check(len(got) == 5 and seen == ["0-1", "2-3", "4-5"], "the read must page by Range to a short page, got %r %r" % (len(got), seen))


def raises(fn):
    try:
        fn()
    except b.DecisionsReadFailed:
        return True
    return False


b.time.sleep = lambda s: None
check(raises(lambda: b.fetch_decisions_live(key="")), "no key must fail the read, not return []")
check(raises(lambda: b.fetch_decisions_live(url="https://example.invalid", key="k", opener=pager([]))),
      "an empty table read (RLS filtered) must fail, not build an empty worklist")


def down(req, timeout=None):
    raise OSError("connection refused")


check(raises(lambda: b.fetch_decisions_live(url="https://example.invalid", key="k", opener=down)),
      "a failed page must fail the read after its retries")
check(raises(lambda: b.fetch_decisions_live(url="https://example.invalid", key="k",
                                            opener=lambda req, timeout=None: Resp(b'{"message": "denied"}'))),
      "an answer that is not a list of rows must fail the read")

# main() exits non-zero and writes nothing when the read fails.
d = tempfile.mkdtemp()
b.OUT = os.path.join(d, "cr_reference_worklist.json")
os.environ.pop("SUPABASE_SERVICE_KEY", None)
os.environ.pop("CR_DECISIONS_SNAPSHOT", None)
for argv in ([], ["--decisions", os.path.join(d, "missing.json")]):
    code = None
    try:
        b.main(argv)
    except SystemExit as e:
        code = e.code
    check(code not in (None, 0) and not os.path.exists(b.OUT),
          "main(%r) must exit non-zero and write nothing, got exit %r, written %r" % (argv, code, os.path.exists(b.OUT)))
with open(os.path.join(d, "empty.json"), "w") as fh:
    json.dump({"rows": []}, fh)
check(raises(lambda: b.load_decisions(os.path.join(d, "empty.json"))), "an empty snapshot must fail, not build")

# ── 5. M-IDs outside the named subjects, and the live file (S840) ─────────
mpl = G.get("maintenance procedures laboratory") or {}
check(mpl.get("mid_outside_subjects") == ["INDT M10XA"],
      "an M-ID under neither named subject must be listed, got %r" % mpl.get("mid_outside_subjects"))
check((G.get("engine repair") or {}).get("mid_outside_subjects") == [],
      "an M-ID under the named primary must not be listed")
check((G.get("welding fundamentals") or {}).get("mid_outside_subjects") == [], "a group with no M-ID lists none")
# The group's "courses" field shows 12; the check reads every course (COBIx on #5101, finding 2).
many = [peer("3 hours in Big Lab", "Cred", "Z", "AVIM", "AVIA M10%02d" % k, "M-ID") for k in range(12)] + \
       [peer("3 hours in Big Lab", "Cred", "Z", "AVIM", "ZZZZ M1999", "M-ID")]
peers += many
G2, _ = build(DECISIONS + [row("big lab", "confirmed", "Big Lab (3 units)", ["3 hours in Big Lab"], "Subject: AVIA.")])
peers = peers[:-len(many)]
check(len((G2.get("big lab") or {}).get("courses") or []) == 12 and G2["big lab"]["mid_outside_subjects"] == ["ZZZZ M1999"],
      "an M-ID past the 12 shown must still be listed, got %r" % (G2.get("big lab") or {}).get("mid_outside_subjects"))
check(stats.get("groups_mid_outside_subjects") == 1,
      "one group carries an M-ID outside its subjects, got %r" % stats.get("groups_mid_outside_subjects"))
spec_c = importlib.util.spec_from_file_location("commons_status_cr", os.path.join(ROOT, "kb", "_build_commons_status.py"))
cs = importlib.util.module_from_spec(spec_c)
spec_c.loader.exec_module(cs)
check(set(b.LIVE_KEYS) == set(cs.CR_LIVE_KEYS), "the live file's columns must be the Commons allowlist exactly")
saved = [dict(r, updated_by="someone@example.edu") for r in DECISIONS]
doc = b.live_rows_doc(saved)
check(all(set(r) == set(b.LIVE_KEYS) for r in doc["rows"]) and "someone@example.edu" not in json.dumps(doc),
      "the live file must never carry who saved a decision")
check([r["group_key"] for r in doc["rows"]] == sorted(r["group_key"] for r in DECISIONS), "rows sort by group_key")
d2 = tempfile.mkdtemp()
lp = os.path.join(d2, "kb", "status", "cr_decisions_live.json")
check(b.write_if_changed(lp, doc) and not b.write_if_changed(lp, b.live_rows_doc(saved)),
      "an unchanged table must write the same bytes, so the daily run commits nothing")
check(len(cs.live_cr_rows(d2)) == len(DECISIONS), "the Commons reader must accept the file the build writes")

if failures:
    print("FAIL")
    for f in failures:
        print("  -", f)
    sys.exit(1)
print("ok — the Common CR Reference final rules hold (title form, subjects, split, local codes, live read)")
