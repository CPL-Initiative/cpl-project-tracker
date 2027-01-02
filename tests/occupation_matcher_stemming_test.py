#!/usr/bin/env python3
"""The occupation matcher: two different words must not merge onto one token, and the
pairs it makes are scored on a sample read by hand.

⚠️ This guard exists because the coverage rule cannot catch the failure it
guards. `stem()` strips -er/-or past four characters, which is right for
`installers -> install` and wrong for `engineer -> engine` and `actors -> act`:
those land on a DIFFERENT word. By the time `hit()` computes coverage, the
collapsed token is a genuine member of both sets, so every downstream threshold
certifies the match.

Measured 2026-09-16 joining the 369 California occupational and professional
licenses to the 541 COE occupations: 8 false pairs from engineer/engine and 1
from actors/act. The worked examples below are those pairs.

⚠️ THE OBVIOUS FIX IS WRONG AND IS PINNED AGAINST HERE. "Protect the strip when
the bare word is also in play" was tried first and cost Santa Rosa three correct
rows: Roofers/Roof, Floral Designers/Floral Design, Data Entry Keyers/10-Key are
all true agent nouns, where the bare word being present is exactly when the merge
is RIGHT. The guard names forbidden LANDING POINTS instead, and those three pairs
are checked below so the wrong fix cannot come back green.

⚠️ CI's python steps are STDLIB-ONLY by convention, and this file imports the
generator to reach stem/toks/Matcher. That made it fail on the runner with
`ModuleNotFoundError: openpyxl` while passing locally (2026-09-17) — the
generator imported openpyxl at module scope. The import now lives inside
write_workbook(). Keep it that way, and add no third-party import here.

THE SAMPLE (2027-01-02) is tests/fixtures/occupation_match_pairs.json: 317 pairs from
all nine regions, each with what the rule said before. A page tells a college to adopt
a credential on the strength of one of these pairs, so a change may not say more wrong
ones than today's rule does, and may not lose a right one it does not win back.

Run: python3 tests/occupation_matcher_stemming_test.py
"""
import contextlib
import importlib.util
import io
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location(
    "rco", ROOT / "kb" / "_build_regional_cpl_opportunity.py")
rco = importlib.util.module_from_spec(spec)
sys.modules["rco"] = rco
spec.loader.exec_module(rco)

FAILS = []
CHECKS = 0


def check(cond, msg):
    global CHECKS
    CHECKS += 1
    if not cond:
        FAILS.append(msg)


def tokens(a, b):
    return (rco.tokset(rco.clean_title(a)), rco.tokset(rco.clean_title(b)))


# 1. The measured false pairs must not match.
MUST_NOT_MATCH = [
    ("Bus and Truck Mechanics and Diesel Engine Specialists", "Engineer In Training (E.I.T.)",
     "engineer collapsing onto engine"),
    ("Actors", "California Residential Mortgage Lending Act",
     "actors collapsing onto act"),
]
m = rco.Matcher([b for _, b, _ in MUST_NOT_MATCH])
for a, b, why in MUST_NOT_MATCH:
    check(m.hit(a, b) is None, f"{a!r} still matches {b!r} — {why}")
    A, B = tokens(a, b)
    check(not (A & B), f"{a!r} and {b!r} still share a token: {sorted(A & B)}")

# 2. The plural strip still runs, so two spellings of the same occupation reach
#    each other. Falling through to the next suffix is what preserves this.
check(rco.stem("engineers") == "engineer", "engineers must reduce to engineer")
check(rco.stem("engineer") == "engineer", "engineer must NOT reduce to engine")
check(rco.stem("actors") == "actor", "actors must reduce to actor")
check(rco.stem("actor") == "actor", "actor must NOT reduce to act")
A, B = tokens("Locomotive Engineers", "Marine Engineer")
check(A & B, "two engineer titles must still share a token")

# 3. TRUE AGENT NOUNS MUST KEEP MERGING. Each of these lost a correct Santa Rosa
#    row under the first attempt at this guard; they are the reason it was
#    rewritten. A fix that protects on "the bare word is in play" fails here.
for occ, cand in [("Roofers", "Basic Roof Framing"),
                  ("Floral Designers", "Floral Design"),
                  ("Data Entry Keyers", "10-Key Data Entry"),
                  ("Electricians", "Electrician Apprenticeship")]:
    A, B = tokens(occ, cand)
    check(A & B, f"{occ!r} must still share a token with {cand!r}")

# 4. The documented good match survives (kb/_build_regional_cpl_opportunity.py's
#    own comment names it): a single shared token that is the whole of one side.
m2 = rco.Matcher(["Paralegal Studies"])
check(m2.hit("Paralegals and Legal Assistants", "Paralegal Studies") is not None,
      "Paralegals and Legal Assistants must still reach Paralegal Studies")

hit = rco.Matcher([]).hit

# 5. An exception runs to the end of the title. It was cut at the first comma, so
#    Dispatchers kept "Fire, and Ambulance" and matched Fire Technology.
for title, reads in [
    ("Dispatchers, Except Police, Fire, and Ambulance", "Dispatchers"),
    ("Electrical, Electronic, and Electromechanical Assemblers, Except Coil Winders, Tapers, "
     "and Finishers", "Electrical, Electronic, and Electromechanical Assemblers"),
    ("Floor Layers, Except Carpet, Wood, and Hard Tiles", "Floor Layers"),
    ("Sales Representatives of Services, Except Advertising, Insurance, Financial Services, "
     "and Travel", "Sales Representatives of Services"),
    ("Secretaries and Administrative Assistants, Except Legal, Medical, and Executive",
     "Secretaries and Administrative Assistants"),
    ("Sales Representatives, Wholesale and Manufacturing, Except Technical and Scientific "
     "Products", "Sales Representatives, Wholesale and Manufacturing"),
    ("First-Line Supervisors of Production and Operating Workers",
     "First-Line Supervisors of Production and Operating Workers"),
]:
    check(rco.clean_title(title) == reads,
          f"{title!r} must read {reads!r}, and reads {rco.clean_title(title)!r}")

# 6. The three rows that a rarity gate on one shared word cost (2026-09-16).
for occ, cand in [("Welders, Cutters, Solderers, and Brazers", "Welding"),
                  ("Automotive Body and Related Repairers", "Automotive Body Technology"),
                  ("Nursing Assistants", "Nursing")]:
    check(hit(occ, cand), f"{occ!r} must still match {cand!r}")

# 7. A person meets the trade that the person is named for, and no other word.
for occ, cand in [("Photographers", "Photography"), ("Dental Hygienists", "Dental Hygiene"),
                  ("Musicians and Singers", "Music"), ("Carpenters", "Carpentry"),
                  ("Machinists", "CNC Machining"), ("Machinists", "Machine Tool Technology"),
                  ("Umpires, Referees, and Other Sports Officials", "Sports Officiating"),
                  ("Firefighters", "Fire Technology"),
                  ("Hairdressers, Hairstylists, and Cosmetologists", "Cosmetology")]:
    check(hit(occ, cand), f"{occ!r} must match {cand!r}")
for occ, cand in [("Machinists", "Machine Learning"), ("Fine Artists", "Art History"),
                  ("Accountants and Auditors", "Accounting Clerk"), ("Tapers", "Tap Dance"),
                  ("Fallers", "Chamber Choir, Fall"), ("Meter Readers, Utilities", "Reading"),
                  ("Glaziers", "Ceramic Glazing Techniques")]:
    check(not hit(occ, cand), f"{occ!r} must not match {cand!r}")

# 8. A short form is its own words, and the page prints what the title says.
HVAC = "Heating, Air Conditioning, and Refrigeration Mechanics and Installers"
for occ, cand, words in [
    ("Computer Numerically Controlled Tool Operators", "CNC Machinist", ["cnc"]),
    ("Computer Numerically Controlled Tool Programmers", "Numerical Control Programming",
     ["numerical control", "programming"]),
    (HVAC, "HVAC Technology", ["HVAC"]),
    ("Emergency Medical Technicians", "EMT Preparation", ["EMT"]),
    ("Computer User Support Specialists", "Google IT Support Professional Certificate", ["IT"]),
    ("Public Safety Telecommunicators", "Public Safety Dispatcher",
     ["dispatcher", "public safety"]),
]:
    got = hit(occ, cand)
    check(got and got["words"] == words,
          f"{occ!r} must match {cand!r} on {words}, and gives {got and got['words']}")

# A title can name a machine shop and hold no field word "machine". None stops a run.
for title in ("CNC Machinery Operation", "Welders, Except Machine Tool Setters", "All Other", "", None):
    try:
        reads = rco.read(title)
    except Exception as err:    # noqa: BLE001: whatever it is, the title and the error are the finding
        reads = None
        print("  %r: %r" % (title, err))
    check(reads is not None, f"{title!r} stops the run")

# 9. One everyday word carries no match, and neither does one spelling in another trade's
#    sense. A mechanic's trade keeps its own: maintenance, and a truck's engine.
MECHANICS = "Bus and Truck Mechanics and Diesel Engine Specialists"
for occ, cand in [("Industrial Machinery Mechanics", "Industrial Maintenance"),
                  (MECHANICS, "Medium/Heavy Duty Truck Engines"),
                  ("Home Health and Personal Care Aides", "Home Care")]:
    check(hit(occ, cand), f"{occ!r} must match {cand!r}")
for occ, cand in [
    ("Refractory Materials Repairers, Except Brickmasons", "Materials Science"),
    ("Farm Labor Contractors", "Contracts"), ("Machine Feeders and Offbearers", "Feeds and Feeding"),
    ("Extraction Workers, All Other", "Jail Cell Extraction"),
    ("Electric Motor, Power Tool, and Related Repairers", "Tooling"),
    ("Multiple Machine Tool Setters, Operators, and Tenders, Metal and Plastic",
     "Introduction to AI Tools"),
    ("Funeral Home Managers", "Home Energy Management and Auditing"),
    ("Chemical Technicians", "Barbering Chemical Concepts"),
    ("Drafters, All Other", "Pattern Drafting"), ("Riggers", "3D Rigging Technical Director"),
    ("Diagnostic Medical Sonographers", "Diagnostic Medical Imaging"),
    ("Construction Laborers", "Landscape Construction"),
    ("Engine and Other Machine Assemblers", "Assembly Language and Machine Architecture"),
    ("Security and Fire Alarm Systems Installers", "Homeland Security"),
    (HVAC, "Core Conditioning"), (MECHANICS, "Bus Driver Training"),
]:
    check(not hit(occ, cand), f"{occ!r} must not match {cand!r}")

# 10. The sample. Every pair reported from the live page is pinned; the rest are scored.
PAIRS = json.loads((ROOT / "tests" / "fixtures" / "occupation_match_pairs.json")
                   .read_text(encoding="utf-8"))["pairs"]
for p in PAIRS:
    p["now"] = bool(hit(p["occupation"], p["title"]))
    if p["read"] == "reported":
        check(p["now"] == p["match"], "%r must %smatch the %s %r" % (
            p["occupation"], "" if p["match"] else "not ", p["kind"], p["title"]))


def said(rows, rule):
    return sum(1 for p in rows if p[rule])


def table(heads, of):
    for name in heads:
        rows = [p for p in PAIRS if of(p) == name]
        cells = []
        for match in (True, False, None):
            part = [p for p in rows if p["match"] is match]
            cells.append("%3d then %3d of %3d" % (said(part, "before"), said(part, "now"), len(part))
                         if part else "")
        print(("  %-24s %-20s   %-20s   %s" % (name, *cells)).rstrip())


right = [p for p in PAIRS if p["match"] is True]
wrong = [p for p in PAIRS if p["match"] is False]
doubt = [p for p in PAIRS if p["match"] is None]
print("occupation matches said, until 2027-01-02 then now, of %d pairs read by hand" % len(PAIRS))
print("  %-24s %-20s   %-20s   %s" % ("", "right", "wrong", "doubtful, not scored"))
table(["program", "course", "credential"], lambda p: p["kind"])
print("  by what a wrong pair shares")
table(sorted({p["why"] for p in wrong}), lambda p: p.get("why"))
for rule in ("before", "now"):
    r, w = said(right, rule), said(wrong, rule)
    print("  %-7s precision %.3f   recall %.3f" % (rule, r / (r + w), r / len(right)))

check(len(right) >= 60 and len(wrong) >= 60, "the sample needs 60 right and 60 wrong pairs")
check(len({p["region"] for p in right + wrong if p.get("region")}) == 9,
      "the sample must hold all nine regions")
check(said(wrong, "now") <= 5, "more wrong pairs are said than on 2027-01-02 (5): " + "; ".join(
    "%s ~ %s" % (p["occupation"], p["title"]) for p in wrong if p["now"]))
check(said(right, "now") >= 142, "fewer right pairs are said than on 2027-01-02 (142). Lost: " + "; ".join(
    "%s ~ %s" % (p["occupation"], p["title"]) for p in right if p["before"] and not p["now"]))

# 11. The page says how good the matches are. Those words must stay what the 139 rulings
#    at San Joaquin Delta College measure, so a new catalog or rule cannot leave them
#    stale. New words go in SAYS with the shares they are true of.
spec = importlib.util.spec_from_file_location("som", ROOT / "kb" / "_score_occupation_matcher.py")
som = importlib.util.module_from_spec(spec)
spec.loader.exec_module(som)
with contextlib.redirect_stdout(io.StringIO()):
    measured = som.score()
SAYS = {"about nine in ten": (0.85, 1), "about half": (0.45, 0.55), "about 40%": (0.35, 0.45)}
check(rco.MATCH_ACCURACY["rulings"] == measured["occupations"],
      "MATCH_ACCURACY names %s rulings and the scorer reads %s" % (
          rco.MATCH_ACCURACY["rulings"], measured["occupations"]))
for side in ("precision", "recall"):
    share, words = measured["decision"][side], rco.MATCH_ACCURACY[side]
    low, high = SAYS.get(words, (2, 2))
    check(low <= share <= high,
          "the page says %s is %r and the scorer measures %.3f: correct MATCH_ACCURACY in "
          "kb/_build_regional_cpl_opportunity.py" % (side, words, share))

if FAILS:
    print("FAIL — occupation matcher")
    for f in FAILS:
        print("  -", f)
    sys.exit(1)
print("ok — occupation matcher (%d checks)" % CHECKS)
