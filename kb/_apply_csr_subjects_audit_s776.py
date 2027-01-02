#!/usr/bin/env python3
"""Apply the Subjects bot's common-subject audit to the Common Subjects Reference (S776; Sam approved it on 2026-12-06 at
7:13 AM PT, relayed by COBIx). The common subjects table side only: no exhibit subject row and no college's local
subject code changes here (Sam's standing hold); the exhibit rows move in a separate Exhibits filing.

WHAT IT CHANGES, in kb/discipline_canonical_subj4.json (the table; kb/_apply_canonical_subj4.py keeps it in step with
kb_curation `_CANON_SUBJ4::` rows, and no such row names any of these disciplines, checked live at S776):
  1. Code swaps. Each discipline's code changes, the old one kept in the entry's `formerly` (record_former):
       Hotel and Motel Services HOTL -> HOSP, Banking and Finance BFIN -> FINA, Dietetic Technician DTTC -> DIET,
       Marine Diving Technology MDIV -> MDTC, Sheet Metal SHME -> SMTL.
     HELD: Travel Services TRVL -> TOUR. TRVL prefixes 12 M-IDs (TRVL M1001 to M1004 in kb/coci_minted_courses.json,
     TRVL M10AA to M10AH in kb/coci_minted_singletons.json), so the change re-keys M-IDs, which is the re-mint
     playbook's (docs/coursecontrolnumber_remint.md; CLAUDE.md Rule 7), never this script's. The same hold
     kb/_apply_minted_codes_s749.py applies. Its two local mappings (Saddleback TOUR, Southwestern T&T) stay on TRVL.
     COBI's picks that name an old code (kb/subject_title_hunt/*common_picks*.csv) move with it, so no local common
     mapping points at a retired code. kb/subject_decisions.py recoded() reads this receipt after S749's, in order, so
     S749's HOSP -> HOTL, FINA -> BFIN and DIET -> DTTC no longer send a pick back to the retired code.
     CPHT and HLMS stay as they are (PHTC and HSEC were proposed; HSEC is the local code at Santa Barbara City and San
     Diego Miramar). DIET is titled by its discipline, Dietetic Technician, never Dietetics (FDNT).
  2. Names against the 20th-edition MQ handbook (kb/reference/mq_handbook_20th.json). BREW, CNMH and UASY are official
     MQ disciplines: `mq_backed` true and `mq_name` the handbook's name. CNMH stays its own code (never folded into
     COUN). DSPN keeps its code; `display_title` reads "Specialized Instruction (DSPS): Noncredit". EOPS, DRAF, HSDR,
     LSKL, PEDS and WEXP carry `mq_name`, the handbook's long name, where ours is shorter.
Item 4 of the audit (CCSF's local PHTC to PHMT) is a kb_curation row:
kb/migrations/2026-12-06_s776_ccsf_phtc_pharmacy.sql.

RECEIPT. kb/receipts/csr_subjects_audit_s776.json: every change with its before-value; `git revert` of the commit
undoes the file changes.
Run: python3 kb/_apply_csr_subjects_audit_s776.py [--apply]; item 3: [--hide [--apply]]
"""
import csv
import glob
import io
import json
import os
import sys
from collections import Counter
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
from _apply_canonical_subj4 import record_former  # noqa: E402

CANON = os.path.join(ROOT, "kb", "discipline_canonical_subj4.json")
HANDBOOK = os.path.join(ROOT, "kb", "reference", "mq_handbook_20th.json")
PICKS = os.path.join(ROOT, "kb", "subject_title_hunt", "*common_picks*.csv")
MINTS = (os.path.join(ROOT, "kb", "coci_minted_courses.json"), os.path.join(ROOT, "kb", "coci_minted_singletons.json"))
RECEIPT = os.path.join(ROOT, "kb", "receipts", "csr_subjects_audit_s776.json")
BY = "csr-s776@bot"
RULING = "Sam approved the Subjects bot's exhibit common-subject audit, 2026-12-06 7:13 AM PT (relayed by COBIx)"

SWAPS = [("Hotel and Motel Services", "HOTL", "HOSP"), ("Banking and Finance", "BFIN", "FINA"),
         ("Travel Services", "TRVL", "TOUR"), ("Dietetic Technician", "DTTC", "DIET"),
         ("Marine Diving Technology", "MDIV", "MDTC"), ("Sheet Metal", "SHME", "SMTL")]
KEEP = {"CPHT": "PHTC", "HLMS": "HSEC"}          # the codes the audit keeps, and what was proposed in their place
MQ_BACKED = {"BREW": "Brewing,Fermentation and Distillery Sciences", "CNMH": "Counseling: Mental Health",
             "UASY": "Uncrewed Aircraft System (UAS) Technology"}
LONG = ("EOPS", "DRAF", "HSDR", "LSKL", "PEDS", "WEXP")
DISPLAY = {"DSPN": "Specialized Instruction (DSPS): Noncredit"}


def prefixes():
    pref = Counter()
    for path in MINTS:
        if os.path.exists(path):
            ids = json.load(open(path, encoding="utf-8"))
            pref.update(k.split(" M")[0] for k in (ids.get("courses") or ids))
    return pref


def plan(doc=None, handbook=None, pref=None):
    doc = doc if doc is not None else json.load(open(CANON, encoding="utf-8"))
    hb = (handbook if handbook is not None else json.load(open(HANDBOOK, encoding="utf-8")))["disciplines"]
    pref = pref if pref is not None else prefixes()
    D = doc["disciplines"]
    by_code = {v["canonical_subj4"]: k for k, v in D.items()}
    swap, held = [], []
    for disc, old, new in SWAPS:
        cur = (D.get(disc) or {}).get("canonical_subj4")
        why = None
        if cur != old:
            why = "%s holds %s, not %s" % (disc, cur, old)
        elif pref.get(old):
            why = "%s prefixes %d M-ID(s): the re-mint playbook's (docs/coursecontrolnumber_remint.md)" % (old, pref[old])
        elif pref.get(new):
            why = "%s already prefixes %d M-ID(s)" % (new, pref[new])
        elif new in by_code:
            why = "%s is %s's code" % (new, by_code[new])
        (held if why else swap).append({"discipline": disc, "from": old, "to": new, **({"why": why} if why else {})})
    names = []
    for code, mq in MQ_BACKED.items():
        if code not in by_code or mq not in hb:
            raise SystemExit("REFUSING: %s or the handbook's %r is missing" % (code, mq))
        names.append({"code": code, "discipline": by_code[code], "mq_backed": True, "mq_name": hb[mq]["name"]})
    for code in LONG:
        d = by_code.get(code)
        if not d:
            raise SystemExit("REFUSING: %s is not in the table" % code)
        mq = long_name(d, hb)
        if not mq:
            raise SystemExit("REFUSING: no 20th-edition name for %s (%s)" % (code, d))
        names.append({"code": code, "discipline": d, "mq_name": mq})
    for code, title in DISPLAY.items():
        if code not in by_code:
            raise SystemExit("REFUSING: %s is not in the table" % code)
        names.append({"code": code, "discipline": by_code[code], "display_title": title})
    for code in KEEP:
        if code not in by_code:
            raise SystemExit("REFUSING: %s, which the audit keeps, is not in the table" % code)
    return doc, swap, held, names


def long_name(disc, hb):
    """The handbook's key for our shorter discipline name: the one key that starts with it (spaces and case aside)."""
    n = disc.lower()
    hits = [k for k in hb if k.lower().startswith(n) and k.lower() != n]
    if disc == "Health Services Director/Health":
        hits = [k for k in hb if k.startswith("Health Services Director/Health Services Coordinator")]
    if disc == "Physical Education Disabled Students":
        hits = [k for k in hb if k.startswith("Physical Education (Adapted): Disabled Student Programs and Services")]
    return hits[0] if len(hits) == 1 else None


def pick_moves(swap):
    """[(path, line, college, local code, old, new)] for each COBI pick naming a swapped code."""
    m = {s["from"]: s["to"] for s in swap}
    out = []
    for path in sorted(glob.glob(PICKS)):
        with open(path, encoding="utf-8", newline="") as f:
            for i, r in enumerate(csv.DictReader(f), 2):
                c = (r.get("common_code") or "").strip().upper()
                if c in m:
                    out.append((os.path.relpath(path, ROOT).replace(os.sep, "/"), i, r["college"], r["local_subject_code"], c, m[c]))
    return out


def rewrite_picks(swap):
    m = {s["from"]: s["to"] for s in swap}
    for path in sorted(glob.glob(PICKS)):
        raw = open(path, encoding="utf-8", newline="").read()
        rows = list(csv.reader(io.StringIO(raw)))
        ci = rows[0].index("common_code")
        changed = False
        for r in rows[1:]:
            if len(r) > ci and r[ci].strip().upper() in m:
                r[ci] = m[r[ci].strip().upper()]
                changed = True
        if changed:
            buf = io.StringIO()
            csv.writer(buf, lineterminator="\r\n" if "\r\n" in raw else "\n").writerows(rows)
            open(path, "w", encoding="utf-8", newline="").write(buf.getvalue())


# Item 3 (COBIx, Fine on #4264): hide from the exhibit pick list the assigned codes nothing uses: source "assigned", no
# live exhibit row (read live 2026-12-06), no local mapping (kb/status/local_subject_titles.json), no held suggestion.
# That is 64; after the swap the list names MDTC, not MDIV. Three of the 64 come back because Sam's approved Dec 6
# exhibit subject corrections (#4263) pick them, and a code a filing picks stays on the list (COBIx): ADDS, SHPB,
# UASY. Hiding deletes nothing; kb/_exhibit_common_subjects_load.py pick_refusal() names the reason when a filing
# picks a hidden code.
HIDE_64 = ("ADCT ADDS APPL ARCT BCYC BKBD BLDM BMAC BREW BUED CDSC CERM COAC CPHT DDDS DHSP ELMC ELPL EOPS ESTM FBRC "
           "FLDN FLMT FLTR HLMS HSDR JANT JEWL LDDS LDSP LOCK LREL MASD MBSK MDIR MDTC MIRE MMCH MMGT MOTO MREN MTST "
           "NANO NSCP PDDS PLST PRTH PSEC PTUN RBSK RDTH RETL RSTT SARC SHPB SHRB SLPD SMEN SPHT SPVN UASY VSCT WBSK "
           "WCLK").split()
# ADDS, SHPB, UASY: new_code in kb/reference/exhibits_production_2026-12-06/subject_corrections.csv. HLMS (S777): new_code
# of 17 rows in kb/reference/exhibits_corrections_2026-12-07_emergency_smpl/emergency_prep.csv (Sam, 2026-12-07 6:42 AM PT).
PICKED_BY_A_FILING = ("ADDS", "SHPB", "UASY", "HLMS")
# A code a local mapping takes after the audit comes back too (S777: Sam's Citrus batch of 2026-12-07 maps Citrus EOPS
# to EOPS, d-citrus-common-subjects-sam-2026-12-07).
MAPPED_SINCE = ("EOPS",)
HIDE = [c for c in HIDE_64 if c not in PICKED_BY_A_FILING and c not in MAPPED_SINCE]

# HIDE is narrowed again below hide(): MAPPED_SINCE_WEXP (S777, APPL) and MAPPED_SINCE_JAN1 (S881, PLST) are taken out
# after the function.


def hide(argv):
    doc = json.load(open(CANON, encoding="utf-8"))
    D = doc["disciplines"]
    by_code = {v["canonical_subj4"]: k for k, v in D.items()}
    bad = [c for c in HIDE if c not in by_code or D[by_code[c]].get("source") != "assigned"]
    if len(HIDE_64) != 64 or bad:
        raise SystemExit("REFUSING: the list is %d codes; not an assigned code in the table: %s" % (len(HIDE_64), bad))
    print("hide %d (64 less %s, which the Dec 6 corrections pick, and %s, which a local mapping takes)"
          % (len(HIDE), ", ".join(PICKED_BY_A_FILING), ", ".join(MAPPED_SINCE)))
    if "--apply" not in argv:
        return 0
    at = datetime.now(timezone.utc).isoformat(timespec="seconds")
    for c in HIDE:
        D[by_code[c]]["exhibit_pick_hidden"] = {"at": at, "by": BY, "why": "assigned, and no exhibit row, held suggestion "
                                                "or local mapping uses it (the Subjects bot's audit, item 3)"}
    with open(CANON, "w", encoding="utf-8") as f:
        json.dump(doc, f, indent=2, ensure_ascii=False)
        f.write("\n")
    rec = json.load(open(RECEIPT, encoding="utf-8"))
    rec["hidden"] = {"at": at, "codes": HIDE, "kept_visible": list(PICKED_BY_A_FILING), "count_64": HIDE_64,
                     "undo": "set exhibit_pick_hidden to null on these entries, or git revert"}
    with open(RECEIPT, "w", encoding="utf-8") as f:
        json.dump(rec, f, indent=1, ensure_ascii=False)
        f.write("\n")
    return 0


# A code a local mapping takes after the audit comes back too (S777: Sam's WEXP cleanup of 2026-12-07, 5:52 AM PT,
# section B, maps Southwestern AMR to APPL, d-wexp-cleanup-subjects-sam-2026-12-07). Kept apart from the HIDE line
# above so it lands beside the Citrus batch's EOPS (#4296) without a conflict; hide() reads HIDE when it runs.
MAPPED_SINCE_WEXP = ("APPL",)
HIDE = [c for c in HIDE if c not in MAPPED_SINCE_WEXP]
# And PLST, Plastics: two listings of 2027-01-01 (Sam, 8:14 PM PT, in session, "Yes all" to the 391 listings as
# recommended) file Palomar CMPST Composites and Orange Coast CFT Composite and Fabrication Technology under it.
MAPPED_SINCE_JAN1 = ("PLST",)
HIDE = [c for c in HIDE if c not in MAPPED_SINCE_JAN1]


def main(argv):
    if "--hide" in argv:
        return hide(argv)
    doc, swap, held, names = plan()
    moves = pick_moves(swap)
    print("swap %d, held %d, names %d, picks moved %d" % (len(swap), len(held), len(names), len(moves)))
    for h in held:
        print("  held %(discipline)s %(from)s -> %(to)s: %(why)s" % h)
    print("  picks by code:", dict(Counter(x[4] for x in moves)))
    if "--apply" not in argv:
        return 0
    at = datetime.now(timezone.utc).isoformat(timespec="seconds")
    D = doc["disciplines"]
    before = {}
    for s in swap:
        e = D[s["discipline"]]
        before[s["discipline"]] = {k: e.get(k) for k in ("canonical_subj4", "_notes", "reviewed_at", "reviewed_by", "formerly")}
        record_former(e, s["discipline"], s["to"], at, BY, "the Subjects bot's audit; " + RULING)
        e["canonical_subj4"] = s["to"]
        e["_notes"] = ("Common SUBJ %s from %s (S776): %s. " % (s["to"], s["from"], RULING)) + (e.get("_notes") or "")
        e["reviewed_at"], e["reviewed_by"] = at, BY
    for n in names:
        e = D[n["discipline"]]
        before.setdefault(n["discipline"], {}).update({k: e.get(k) for k in ("mq_backed", "mq_name", "display_title")})
        for k in ("mq_backed", "mq_name", "display_title"):
            if k in n:
                e[k] = n[k]
    with open(CANON, "w", encoding="utf-8") as f:
        json.dump(doc, f, indent=2, ensure_ascii=False)
        f.write("\n")
    rewrite_picks(swap)
    os.makedirs(os.path.dirname(RECEIPT), exist_ok=True)
    with open(RECEIPT, "w", encoding="utf-8") as f:
        json.dump({"_what": "kb/_apply_csr_subjects_audit_s776.py: each change with its before-value; git revert undoes it. "
                            "kb/subject_decisions.py recoded() reads `changed` after kb/receipts/minted_codes_s749.json.",
                   "ruling": RULING, "applied_at": at, "by": BY,
                   "changed": swap, "held": held, "names": names, "kept": KEEP,
                   "picks_moved": [{"file": p, "line": l, "college": c, "local_subject_code": k, "from": o, "to": n}
                                   for p, l, c, k, o, n in moves],
                   "before": before}, f, indent=1, ensure_ascii=False)
        f.write("\n")
    print("applied; receipt %s" % os.path.relpath(RECEIPT, ROOT))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
