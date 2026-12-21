#!/usr/bin/env python3
"""The mapped remint, DRY RUN (S786; COBIx's work order, issue #4419; the count note, #4414).

THE RULINGS (Sam, Dec 8 2026, Pacific time, the Courses chat; read on #4419 section 1):
  4:12 PM  the mapped bar: outline text from at least 3 districts covering at least 25% of an M-ID's members, the
           outlines agreeing with each other (the agreement check runs before the bar test).
  4:39 PM  the art umbrella hold is released: the 131 art M-IDs are scored on their own evidence.
  4:41 PM  Sky runs the remint.
  5:24 PM  EMST M1058 and EMST M1022 stay separate. No merge.
  5:25 PM  DENT M1105 splits by TOP code into nursing/LVN, dental hygiene and other.
  5:25 PM  COMP M1038 splits by language into C, C++ and C#.

WHAT "MAPPED" WRITES. The 563 existing ready M-IDs keep their ids: no id changes, no record field changes. The run pins
them in kb/reference/mapped_mids.json (id, title, eligible courses, outlines, districts, from #4419's list, with the
rulings), the one-time relabeling Sam's Dec 2, 2:55 PM PT definition names. The 564th is the DENT nursing/LVN part,
a new M-ID; its allocated id joins the list at apply. Only the two splits change identity records.

DECISIONS beyond the rulings, each "Sky's default, S786, under the ask test; COBIx may bring to Sam":
  D1  DENT M1105 keeps its id with the dental hygiene part (DENT is the Dental Technology discipline's SUBJ4). The
      nursing/LVN part (CCSF VOCN 41D, Marin NE 188, Imperial Valley NURS 109, Lassen VN 50, LA Pierce NURSING 402,
      Madera LVN 113) mints under NRSR (Nursing) with the allocator. The other part (Glendale EMS 242, SBVC HUMSV
      133, Santa Rosa PHT 155) mints under PHMT (Pharmacy Technology): the choice most worth a look. The split is not
      TOP-only (Rule 7): the local subject codes separate the same way (NURSING, NE, VN, VOCN, LVN beside DH, DNTL;
      EMS, HUMSV, PHT apart), and 0 of 3 cross pairs of nursing-to-dental-hygiene outlines link (#4419 section 3).
  D2  The 25 DENT M1105 members folded into C-ID HIT 107 X (kb/reference/cid_pattern_folds.json, from_mid) do not
      move: they stay members of DENT M1105, so every fold still applies (gate V6). The same holds for a member whose
      display already routes to a C-ID by its one ASCCC approval (Moorpark HS M15 to HIT 107 X; six COMP M1038
      members to COMP 122 and COMP 112, all C++ by title): its membership stays on the kept id.
  D3  COMP M1038 keeps its id with C++; C and C# mint under COMP with the allocator. The title rule is #4419 section
      4's, exactly. The two C-ID/CCN carriers (LA City CS 116, Mission CIS 40) go to C++ by title: the pipeline's own
      carrier rule (excel_to_dashboard.py, the C-ID articulation routing) moves a course out of an M-ID's display only
      when it holds exactly one non-series approval; each of these holds two, so the pipeline keeps them in the M-ID
      and assigns no part. V1 conservation: 15 DENT and 35 COMP members land in exactly one part each.
  D4  EMST M1058 and EMST M1022: not touched.
  D5  The 563: no id change; the pinned list above.

ALLOCATION: the ETHS and WEXP re-mints' allocator (kb/_authority_recode_dryrun.Allocator): keep the parent's number
when that key is free, else gap-fill; never take a vacated slot (every id a registered alias map names, old or new,
counts as used, beside every live catalog, stand-alone, curation, members-file and lookup key and the reservations).

THE RECEIPT (kb/mapped_remint_out/<date>/):
  alias_map.json      the id-level moves: each split id maps to itself ({"new_id": kept, "splits": [...]}), so a
                      stored id resolves to the kept part through kb/alias_chain.py (step() reads new_id) and
                      kb/_rekey_kb_curation_supabase.py finds no pair to move (new == old)
  split_manifest.json member level: every member of the two ids, its part, its new id, and why
  plan.json           the gates, the allocation, the planned records, the dependents
  report.md           the same for a reader, and the Next steps
  fresh_read.sql      the one SELECT the apply's P3 reads

GATES: V0 (the 564 pinned ids and titles stand in the catalog, resolved through the chain since the pin; the two
split ids stand as titled), P0 (not applied), V1 (member conservation: every member in exactly one part, the parts
named as #4419 names them), V2 (new ids unique and free), V3 (code and discipline follow the canonical SUBJ4), V4
(every articulation on a split id lands on exactly one part), V5 (control-number atomicity), V6 (the C-ID/CCN pattern
folds still apply after the split), V7 (EMST M1058 and M1022 untouched). The rehearsal runs the apply's split in
memory on the committed files and writes nothing.

Run:
  python3 kb/_mapped_remint.py --pin-from <#4419 body.md>   # writes kb/reference/mapped_mids.json from the list
  python3 kb/_mapped_remint.py                              # dry run -> kb/mapped_remint_out/<date>/
  python3 kb/_mapped_remint.py --apply --receipt kb/mapped_remint_out/<date>/alias_map.json --fresh-read <live.json>
The apply (S786, after COBIx's No blockers on #4443) reruns the plan, gates P1 and P3, writes the rehearsed split to
kb/coci_minted_courses.json, kb/coci_minted_memberships.json and kb/coci_articulations.json, stamps the receipt and
joins the part's id to the pin. There is no --rekey-skyview: no id is renamed, so SkyView's layout keeps every point.
"""
import argparse
import copy
import glob
import gzip
import json
import os
import re
import sys
from collections import Counter, defaultdict
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import _card_descriptions as CD  # noqa: E402  (a split card carries its own members' description, S860)
import _authority_recode_dryrun as rec  # noqa: E402  (Allocator, kept_number, SUBJ4_RE, load_id_reservations)
import _eths_remint as er  # noqa: E402  (load_docs, dump, ever_minted_ids, fresh_read_check)
import alias_chain as ac  # noqa: E402  (the one chain: read, never restated)
import cid_pattern_folds as cpf  # noqa: E402  (the folds, read in one place)
from _suggest_unclassified import load_js  # noqa: E402

OUT_ROOT = os.environ.get("MAPPED_REMINT_OUT") or os.path.join(HERE, "mapped_remint_out")
PIN_PATH = os.path.join("kb", "reference", "mapped_mids.json")
STAMP = "_mapped_remint_split_from"
SCOPE = "mapped-remint-4419"
SESSION = "S786"
SKY_DEFAULT = "Sky's default, S786, under the ask test; COBIx may bring to Sam"
WORK_ORDER = "COBIx, issue #4419 (facts read Dec 8 2026, 5:35 to 6:00 PM PT on origin/main 210ad20f)"
RULINGS = [
    {"at": "2026-12-08 16:12 PT", "by": "Sam", "where": "Courses chat",
     "ruling": "The mapped bar: outline text from at least 3 districts covering at least 25% of an M-ID's members, "
               "the outlines agreeing with each other (agreement runs before the bar test)."},
    {"at": "2026-12-08 16:39 PT", "by": "Sam", "where": "Courses chat",
     "ruling": "Release the art umbrella hold; the 131 art M-IDs are scored on their own evidence."},
    {"at": "2026-12-08 16:41 PT", "by": "Sam", "where": "Courses chat", "ruling": "Sky runs the remint."},
    {"at": "2026-12-08 17:24 PT", "by": "Sam", "where": "Courses chat",
     "ruling": "EMST M1058 and EMST M1022 stay separate. No merge."},
    {"at": "2026-12-08 17:25 PT", "by": "Sam", "where": "Courses chat",
     "ruling": "DENT M1105 splits by TOP code into nursing/LVN, dental hygiene and other."},
    {"at": "2026-12-08 17:25 PT", "by": "Sam", "where": "Courses chat",
     "ruling": "COMP M1038 splits by language into C, C++ and C#."},
]
DECISIONS = {
    "D1": ("DENT M1105 keeps its id with the dental hygiene part; nursing/LVN mints under NRSR (Nursing); other mints "
           "under PHMT (Pharmacy Technology), the choice most worth a look. Signals beside TOP: the local subject codes "
           "separate the same way, and 0 of 3 nursing-to-dental-hygiene outline pairs link."),
    "D2": ("The 25 DENT M1105 members folded into C-ID HIT 107 X stay members of DENT M1105, and so does a member "
           "whose display routes to a C-ID by its one approval (Moorpark HS M15; six COMP M1038 C++ members)."),
    "D3": ("COMP M1038 keeps its id with C++; C and C# mint under COMP. The two C-ID/CCN carriers go to C++ by title; "
           "the pipeline's carrier rule keeps a course with two approvals in its M-ID and assigns no part."),
    "D4": "EMST M1058 and EMST M1022 are not touched.",
    "D5": "The 563 existing ready M-IDs keep their ids; the pinned list kb/reference/mapped_mids.json labels them.",
}
UNTOUCHED = ("EMST M1058", "EMST M1022")
# The receipt field that carries a split id's parts. This script writes it and never reads it back: a stored id resolves
# through kb/alias_chain.step (new_id first), never a hop of its own (tests/alias_chain_single_source_test.py).
SPLITS_FIELD = "splits"

# The split specs. `keep` keeps the parent's id; every other part mints under its code. `expect` is #4419's own
# member table for the part (college, code), the V1 check against the files.
SPLITS = {
    "DENT M1105": {
        "title": "Pharmacology", "ruling": RULINGS[4], "rule": "TOP code's first four digits: 1230 or 1201 is "
        "nursing/LVN, 1240 is dental hygiene, anything else is other (#4419 section 3)",
        "keep": "dental hygiene",
        "parts": {
            "nursing/LVN": {"code": "NRSR", "discipline": "Nursing", "expect": [
                ("City College of San Francisco", "VOCN 41D"), ("College of Marin", "NE 188"),
                ("Imperial Valley College", "NURS 109"), ("Lassen College", "VN 50"),
                ("Los Angeles Pierce College", "NURSING 402"), ("Madera College", "LVN 113")]},
            "dental hygiene": {"code": "DENT", "discipline": "Dental Technology", "expect": [
                ("Cypress College", "DH 250 C"), ("Cypress College", "DH 423 C"), ("Fresno City College", "DH 716"),
                ("Oxnard College", "DH R322"), ("Shasta College", "DNTL 31"), ("Taft College", "DNTL 2131")]},
            "other": {"code": "PHMT", "discipline": "Pharmacy Technology", "look": True, "expect": [
                ("Glendale Community College", "EMS 242"), ("San Bernardino Valley College", "HUMSV 133"),
                ("Santa Rosa Junior College", "PHT 155")]},
        },
        "eligible": 15,
    },
    "COMP M1038": {
        "title": "Programming in C++", "ruling": RULINGS[5], "rule": "lower-case the title and remove spaces; "
        "'c#' is C#, else 'c++' is C++, else C (#4419 section 4)",
        "keep": "C++",
        "parts": {
            "C": {"code": "COMP", "discipline": "Computer Science", "expect": [
                ("College of the Canyons", "CMPSCI 235"), ("El Camino College", "CSCI 25"),
                ("Evergreen Valley College", "COMSC 079C"), ("Irvine Valley College", "CS 36"),
                ("Los Angeles Pierce College", "CS 114"), ("Los Angeles Southwest College", "CS 114"),
                ("Santa Barbara City College", "CS 137"), ("Santa Monica College", "CS 50"),
                ("West Valley College", "CIST 37")]},
            "C++": {"code": "COMP", "discipline": "Computer Science", "expect": [
                ("Cabrillo College", "CS 19"), ("College of Marin", "COMP 235"), ("Fullerton College", "CIS 223 F"),
                ("Imperial Valley College", "CIS 210"), ("Irvine Valley College", "CS 37"),
                ("Los Angeles City College", "CS 116"), ("Los Angeles Southwest College", "CS 116"),
                ("Mission College", "CIS 40"), ("Mt. San Antonio College", "CISP 31"),
                ("Orange Coast College", "CS A150"), ("Pasadena City College", "CIS 14"),
                ("Santa Monica College", "CS 52"), ("West Los Angeles College", "CS 116")]},
            "C#": {"code": "COMP", "discipline": "Computer Science", "expect": [
                ("Berkeley City College", "CIS 23"), ("City College of San Francisco", "CS 114B"),
                ("College of Alameda", "CIS 23"), ("Foothill College", "C S 020A"),
                ("Los Angeles Trade Technical College", "CS 115"), ("Los Angeles Valley College", "CO SCI 895"),
                ("Los Angeles Valley College", "CS 115"), ("Mt. San Antonio College", "CISP 41"),
                ("San Joaquin Delta College", "CSP 32A"), ("Santa Ana College", "CMPR 213"),
                ("Santa Monica College", "CS 33"), ("Santiago Canyon College", "CMPR 213"),
                ("Southwestern College", "CIS 166")]},
        },
        "carriers": [("Los Angeles City College", "CS 116"), ("Mission College", "CIS 40")],
        "eligible": 35,
    },
}

# The apply's Next steps, printed by the dry run. The four era-keyed flag builders are kb/_wexp_remint.py's.
FLAG_BUILDERS_FROM = "kb/_wexp_remint.py"


# ── the pinned list ──────────────────────────────────────────────────────────
ROW_RE = re.compile(r"^(?P<id>[A-Z]{4} M\d[0-9A-Z]{3}H?)(?: \[(?P<part>[^\]]+)\])? \| (?P<title>.*?) \| "
                    r"(?P<eligible>\d+) \| (?P<outlines>\d+) \| (?P<districts>\d+)\s*$")


def parse_issue_list(body):
    """The <details> list of #4419's section 2: one row per ready M-ID, `ID | title | eligible | outlines | districts`.
    The title is the list's own, which cuts at 38 characters. Raises on a row it cannot read: a list it half-reads
    pins the wrong set."""
    m = re.search(r"<details>.*?```\n(.*?)```", body, re.S)
    if not m:
        raise ValueError("no <details> code block in the body")
    rows = []
    for line in m.group(1).splitlines():
        if not line.strip():
            continue
        r = ROW_RE.match(line)
        if not r:
            raise ValueError(f"cannot read the row {line!r}")
        rows.append({"id": r["id"], "part": r["part"], "title": r["title"], "eligible": int(r["eligible"]),
                     "outlines": int(r["outlines"]), "districts": int(r["districts"])})
    return rows


def build_pins(rows, today):
    mids = [{k: r[k] for k in ("id", "title", "eligible", "outlines", "districts")} for r in rows if not r["part"]]
    parts = [{"label": f"{r['id']} [{r['part']}]", "split_of": r["id"], "part": r["part"], "title": r["title"],
              "eligible": r["eligible"], "outlines": r["outlines"], "districts": r["districts"], "id": None,
              "joins_at_apply": "the allocated id of this split part, written by the apply"} for r in rows if r["part"]]
    return {
        "_about": ("The mapped M-IDs: the ready M-IDs of the mapped remint, pinned from COBIx's work order. 'Mapped' "
                   "is a label (Sam's Dec 2 2026, 2:55 PM PT definition: the courses are similar enough that a "
                   "student could argue for credit between them); no id changes for the 563 listed here. The split "
                   "part joins with its new id at the apply. kb/_mapped_remint.py's V0 refuses a catalog that "
                   "drifted from this list."),
        "_built_by": "kb/_mapped_remint.py --pin-from (the <details> list of #4419 section 2)",
        "_source": WORK_ORDER,
        "_pinned_on": today,
        "_ids_current_through": ac.ALIAS_MAPS[-1],
        "_title_note": "Titles are the list's own (the displayed title: a curator's unified_title, else the catalog's common title) and cut at 38 characters; V0 compares the first 38.",
        "rulings": RULINGS,
        "decisions": {k: {"text": v, "status": SKY_DEFAULT} for k, v in DECISIONS.items()},
        "count": len(mids) + len(parts),
        "eligible_total": sum(r["eligible"] for r in rows),
        "mids": mids,
        "pending_parts": parts,
    }


def load_pins(root=ROOT):
    with open(os.path.join(root, PIN_PATH), encoding="utf-8") as f:
        return json.load(f)


def maps_since(through):
    """The registered maps after the pin's era, as loaded maps: a pinned id resolves through these before V0 reads
    it. A pin naming a map the chain lacks is an era failure, never a guess."""
    if through not in ac.ALIAS_MAPS:
        raise SystemExit(f"ERA FAIL: the pin's _ids_current_through {through} is not in ALIAS_MAPS")
    return ac.load_maps(ac.ALIAS_MAPS[ac.ALIAS_MAPS.index(through) + 1:])


def v0_check(pins, courses, singletons, curations, later_maps):
    """V0: each pinned id, resolved through the maps since the pin, stands in the catalog under its pinned title and
    is not merged away; the split parts name the two split ids. Returns the problems, empty when it passes."""
    bad = []
    n_m, n_p = len(pins.get("mids") or []), len(pins.get("pending_parts") or [])
    if pins.get("count") != 564 or (n_m, n_p) not in ((563, 1), (564, 0)):
        bad.append(f"the pin holds {n_m} ids and {n_p} parts (count {pins.get('count')}), not 563 and 1 (564), "
                   "or 564 and none once applied")
    seen = Counter(r["id"] for r in pins.get("mids") or [])
    bad += [f"{k} is pinned {n} times" for k, n in sorted(seen.items()) if n > 1]
    for r in pins.get("mids") or []:
        cid = ac.resolve_id(r["id"], later_maps)
        rec_ = courses.get(cid) or singletons.get(cid)
        tag = r["id"] if cid == r["id"] else f"{r['id']} (now {cid})"
        if rec_ is None:
            bad.append(f"{tag} is not in the catalog")
            continue
        cur = curations.get(cid) or {}
        cur = cur if isinstance(cur, dict) else {}
        # The displayed title: the curator's unified_title over the catalog's common title (the list's own source).
        got = (cur.get("unified_title") or rec_.get("common_title") or "")[:38].rstrip()
        if got != r["title"].rstrip():
            bad.append(f"{tag}: title {got!r} is not the pinned {r['title']!r}")
        if cur.get("merge_into"):
            bad.append(f"{tag} is merged into {cur['merge_into']}")
    for p in pins.get("pending_parts") or []:
        if p.get("split_of") not in SPLITS:
            bad.append(f"the pending part {p.get('label')} names no ruled split")
    return bad


# ── the split ────────────────────────────────────────────────────────────────
def dent_part(top_code):
    top4 = re.sub(r"\D", "", (top_code or "").split(":")[0])[:4]
    if top4 in ("1230", "1201"):
        return "nursing/LVN"
    if top4 == "1240":
        return "dental hygiene"
    return "other"


def comp_part(title):
    t = (title or "").lower().replace(" ", "")
    if "c#" in t:
        return "C#"
    if "c++" in t:
        return "C++"
    return "C"


def part_for(split_id, member, title):
    return dent_part(member.get("top_code")) if split_id == "DENT M1105" else comp_part(title)


def code_of(m):
    return f"{m.get('subject') or ''} {m.get('course_number') or ''}".strip()


def routed_control_numbers(joins_doc):
    """The control numbers whose display routes to a C-ID by their ASCCC approvals, by the generator's own rule
    (excel_to_dashboard.py, "C-ID articulation authority routing"): new_authority or compatible_multi approvals,
    exactly one non-series descriptor (or one series descriptor alone). Two or more non-series approvals route
    nowhere: the course stays in its M-ID's display."""
    by_cn = defaultdict(set)
    for j in (joins_doc or {}).get("joins", []):
        if j.get("disposition") in ("new_authority", "compatible_multi") and j.get("control_number"):
            by_cn[j["control_number"].strip().upper()].add(j["cid"])
    out = {}
    for cn, cids in by_cn.items():
        nons = sorted(c for c in cids if not c.endswith(" S"))
        if len(nons) == 1:
            out[cn] = nons[0]
        elif not nons and len(cids) == 1:
            out[cn] = next(iter(cids))
    return out, {cn: sorted(c) for cn, c in by_cn.items()}


def lookup_titles(lookup):
    """(control number, 'SUBJ NUM') -> the COCI title, from coci_lookup_data.js."""
    out = {}
    for r in (lookup or {}).get("rows") or []:
        out[((r[1] or "").strip().upper(), f"{r[2] or ''} {r[3] or ''}".strip())] = r[4] or ""
    return out


def modal(values):
    c = Counter(v for v in values if v not in (None, ""))
    return c.most_common(1)[0][0] if c else None


def modal_title(titles):
    """The most common title by its folded form, shown as its most common spelling."""
    fold = Counter(re.sub(r"\s+", " ", t.strip()).lower() for t in titles if t and t.strip())
    if not fold:
        return None
    best = fold.most_common(1)[0][0]
    forms = Counter(re.sub(r"\s+", " ", t.strip()) for t in titles if t and re.sub(r"\s+", " ", t.strip()).lower() == best)
    return forms.most_common(1)[0][0]


def classify(split_id, members, folds, routed, titles):
    """Every member of a split id, in order: (member, part or None, reason). A member with no part stays on the kept
    id: folded into a C-ID group (D2) or routed to one by its single approval (D2)."""
    folded = {cpf.course_key(r.get("college"), r.get("course")): r.get("target")
              for r in cpf.folded_rows(folds) if r.get("from_mid") == split_id}
    out = []
    for m in members:
        cn = (m.get("control_number") or "").strip().upper()
        code = code_of(m)
        title = titles.get((cn, code)) or ""
        k = cpf.course_key(m.get("college"), code)
        if k in folded:
            out.append((m, None, f"pattern-folded into {folded[k]}; stays on the kept id (D2)", title))
        elif cn in routed:
            out.append((m, None, f"routed to {routed[cn]} by its one ASCCC approval; stays on the kept id (D2)", title))
        else:
            out.append((m, part_for(split_id, m, title), "the ruling's rule", title))
    return out


def compute_plan(docs, pins, folds, joins_doc, lookup, members_js, reservations, vacated, later_maps):
    """Pure. The plan the receipt, the manifest and the report carry."""
    courses, singletons = docs["courses"]["courses"], docs["singletons"]["courses"]
    curations, memberships = docs["curation"]["curations"], docs["memberships"]["memberships"]
    titles = lookup_titles(lookup)
    routed, approvals = routed_control_numbers(joins_doc)
    stamped = sorted({r.get(STAMP) for r in list(courses.values()) + list(singletons.values()) if r.get(STAMP)})

    v0_bad = v0_check(pins, courses, singletons, curations, later_maps)
    split_bad = []
    for sid, spec in SPLITS.items():
        r = courses.get(sid)
        if r is None:
            split_bad.append(f"{sid} is not in the catalog")
        elif (r.get("common_title") or "") != spec["title"]:
            split_bad.append(f"{sid}: title {r.get('common_title')!r} is not {spec['title']!r}")
        if isinstance(curations.get(sid), dict) and curations[sid].get("merge_into"):
            split_bad.append(f"{sid} is merged into {curations[sid]['merge_into']}")

    manifest, parts, v1_bad = {}, {}, []
    for sid, spec in SPLITS.items():
        rows = classify(sid, memberships.get(sid) or [], folds, routed, titles)
        manifest[sid] = []
        got = defaultdict(list)
        for m, part, why, title in rows:
            manifest[sid].append({"college": m.get("college"), "code": code_of(m), "control_number": m.get("control_number"),
                                  "title": title, "top_code": (m.get("top_code") or "").split(":")[0],
                                  "part": part, "why": why,
                                  "approvals": approvals.get((m.get("control_number") or "").strip().upper(), [])})
            if part:
                got[part].append((m.get("college"), code_of(m)))
        n_split = sum(len(v) for v in got.values())
        if n_split != spec["eligible"]:
            v1_bad.append(f"{sid}: {n_split} members take a part, #4419 names {spec['eligible']}")
        for pname, p in spec["parts"].items():
            if sorted(got.get(pname, [])) != sorted(p["expect"]):
                v1_bad.append(f"{sid} [{pname}]: members {sorted(got.get(pname, []))} differ from #4419's "
                              f"{sorted(p['expect'])}")
        extra = sorted(set(got) - set(spec["parts"]))
        if extra:
            v1_bad.append(f"{sid}: parts {extra} the ruling does not name")
        if len(manifest[sid]) != len(memberships.get(sid) or []):
            v1_bad.append(f"{sid}: the manifest holds {len(manifest[sid])} of {len(memberships.get(sid) or [])} members")
        for c in spec.get("carriers", []):
            hit = [e for e in manifest[sid] if (e["college"], e["code"]) == c]
            if not hit or hit[0]["part"] != spec["keep"]:
                v1_bad.append(f"{sid}: the carrier {c} is not in the {spec['keep']} part")
        parts[sid] = {p: sorted(got.get(p, [])) for p in spec["parts"]}

    # allocation: keep the number when free, else gap-fill; vacated slots and every live key count as used
    real = (set(courses) | set(singletons) | set(curations) | set((members_js or {}).get("members") or {})
            | {r[10] for r in (lookup or {}).get("rows") or [] if len(r) > 10 and r[10]})
    used = real | set(vacated)
    alloc = rec.Allocator(used, reservations)
    new_parts = [(sid, pname, p) for sid, spec in SPLITS.items() for pname, p in spec["parts"].items()
                 if pname != spec["keep"]]
    alloc_rows = {}
    for sid, pname, p in new_parts:                         # pass 1: keep the number
        want = rec.kept_number(sid, p["code"])
        alloc_rows[(sid, pname)] = {"wanted": want, "new_id": None, "how": None}
        if alloc.free(want):
            alloc.taken.add(want)
            alloc_rows[(sid, pname)].update(new_id=want, how="kept number")
        else:
            alloc_rows[(sid, pname)]["why_not_kept"] = ("vacated by an earlier re-mint" if want in vacated and want not in real
                                                         else "a live key")
    for sid, pname, p in new_parts:                         # pass 2: gap-fill the rest
        a = alloc_rows[(sid, pname)]
        if not a["new_id"]:
            a["new_id"], a["how"] = alloc.place(sid, p["code"], prefer_keep=False,
                                                reason=f"{sid} [{pname}] -> {p['code']} ({SCOPE})")
    new_ids = [a["new_id"] for a in alloc_rows.values()]

    # the planned records and the articulation routing
    by_member = {}
    for sid, rows in manifest.items():
        for e in rows:
            by_member[(sid, e["college"], e["code"])] = e["part"]
    records, kept_update = {}, {}
    for sid, spec in SPLITS.items():
        parent = courses.get(sid) or {}
        for pname, p in spec["parts"].items():
            mem = [m for m in memberships.get(sid) or [] if by_member.get((sid, m.get("college"), code_of(m))) == pname]
            if pname == spec["keep"]:
                mem = [m for m in memberships.get(sid) or [] if by_member.get((sid, m.get("college"), code_of(m))) in (pname, None)]
            ttl = [titles.get(((m.get("control_number") or "").strip().upper(), code_of(m))) for m in mem]
            tops = Counter((m.get("top_code") or "").split(":")[0] for m in mem if m.get("top_code"))
            stats = {"corroboration_members": len(mem), "source_college_count": len({m.get("college") for m in mem}),
                     "subject_spread": len({m.get("subject") for m in mem}),
                     "top_code": modal([(m.get("top_code") or "").split(":")[0] for m in mem]),
                     "top_code_mixed": len(tops) > 1, "top_code_distribution": dict(tops.most_common()),
                     "typical_units": modal([m.get("units") for m in mem])}
            if pname == spec["keep"]:
                kept_update[sid] = {"part": pname, **stats}
                continue
            nid = alloc_rows[(sid, pname)]["new_id"]
            r = copy.deepcopy(parent)
            for k in [k for k in r if k.startswith("_")]:
                r.pop(k)
            r.update({"course_id": nid, "subject_4letter": nid.split(" ")[0] if nid else None,
                      "discipline": p["discipline"], "discipline_provisional": modal([m.get("subject") for m in mem]),
                      "subject": modal([m.get("subject") for m in mem]),
                      "common_title": modal_title(ttl) or parent.get("common_title"),
                      "common_title_source": "split part: the members' modal title (kb/_mapped_remint.py)",
                      "description": None, "description_source": None,  # never the parent's text (S860)
                      "classified_at": None, "classified_by": f"kb/_mapped_remint.py ({SESSION}, {SCOPE})",
                      "reviewed_at": None, "reviewed_by": None,
                      "_notes": f"split from {sid} [{pname}] by Sam's ruling of {spec['ruling']['at']}", STAMP: sid,
                      **stats})
            CD.carry(r, [(m.get("college") or "", str(m.get("control_number") or "").strip().upper()) for m in mem])
            records[nid] = r
    articulations = []
    for a in docs["articulations"].get("articulations", []):
        sid = a.get("course_id")
        if sid not in SPLITS:
            continue
        hits = set()
        for col in a.get("earned_by_colleges") or []:
            for lc in a.get("local_courses") or []:
                code = f"{lc.get('subject') or ''} {lc.get('number') or ''}".strip()
                for e in manifest[sid]:
                    if cpf.course_key(e["college"], e["code"]) == cpf.course_key(col, code):
                        hits.add(e["part"] or SPLITS[sid]["keep"])
        lands = (alloc_rows[(sid, next(iter(hits)))]["new_id"] if len(hits) == 1 and next(iter(hits)) != SPLITS[sid]["keep"]
                 else sid if hits == {SPLITS[sid]["keep"]} else None)
        articulations.append({"course_id": sid, "exhibit_id": a.get("exhibit_id"), "exhibit_title": a.get("exhibit_title"),
                              "earned_by": a.get("earned_by_colleges"), "local": [f"{x.get('subject')} {x.get('number')}" for x in a.get("local_courses") or []],
                              "parts": sorted(hits), "lands_on": lands})

    alias = {sid: {"new_id": sid, "kept_part": spec["keep"], "route": sid.split(" ")[0],
                   SPLITS_FIELD: [{"part": pname, "new_id": (sid if pname == spec["keep"] else alloc_rows[(sid, pname)]["new_id"]),
                               "is_plurality": pname == spec["keep"], "route": p["code"], "discipline": p["discipline"],
                               "members": len(parts[sid][pname]) + (sum(1 for e in manifest[sid] if e["part"] is None)
                                                                     if pname == spec["keep"] else 0)}
                              for pname, p in spec["parts"].items()]}
             for sid, spec in SPLITS.items()}
    canon = docs.get("canon") or {}

    def code_ok(nid, disc):
        want = ((canon.get("disciplines") or {}).get(disc) or {}).get("canonical_subj4")
        return bool(nid) and rec.SUBJ4_RE.match(nid.split(" ")[0]) and nid.split(" ")[0] == want

    cn_parts = defaultdict(set)
    for sid, rows in manifest.items():
        for e in rows:
            cn_parts[(sid, (e["control_number"] or "").upper())].add(e["part"] or SPLITS[sid]["keep"])
    split_cns = sorted(f"{s} {cn}" for (s, cn), ps in cn_parts.items() if len(ps) > 1)

    validation = {
        "V0_pinned_564": {"pass": not v0_bad, "problems": v0_bad[:20], "n_problems": len(v0_bad)},
        "V0b_split_ids_stand": {"pass": not split_bad, "problems": split_bad},
        "P0_not_applied": {"pass": not stamped, "stamped_from": stamped},
        "V1_member_conservation": {"pass": not v1_bad, "problems": v1_bad,
                                   "counts": {sid: {p: len(v) for p, v in ps.items()} for sid, ps in parts.items()},
                                   "stay_on_kept_id": {sid: sum(1 for e in manifest[sid] if e["part"] is None) for sid in manifest},
                                   "members_file": {sid: len(memberships.get(sid) or []) for sid in SPLITS}},
        "V2_new_ids_unique_and_free": {"pass": all(new_ids) and len(set(new_ids)) == len(new_ids)
                                       and not (set(new_ids) & used), "new_ids": new_ids},
        "V3_code_and_discipline": {"pass": all(code_ok(alloc_rows[(sid, pn)]["new_id"], p["discipline"])
                                               for sid, pn, p in new_parts)
                                   and all(code_ok(sid, SPLITS[sid]["parts"][SPLITS[sid]["keep"]]["discipline"]) for sid in SPLITS)},
        "V4_articulations_land_once": {"pass": all(x["lands_on"] for x in articulations), "n": len(articulations)},
        "V5_control_number_atomicity": {"pass": not split_cns, "split": split_cns},
        "V7_emst_untouched": {"pass": all(u in courses and u not in SPLITS for u in UNTOUCHED)},
    }
    return {"scopes": [SCOPE], "alias": alias, "allocation": {f"{s} [{p}]": a for (s, p), a in alloc_rows.items()},
            "gapfilled": alloc.gapfilled, "manifest": manifest, "parts": parts, "records": records,
            "kept_update": kept_update, "articulations": articulations, "validation": validation}


def member_moves(plan):
    """(split id, college, code) -> new id, for every member that leaves its id."""
    out = {}
    for sid, rows in plan["manifest"].items():
        for e in rows:
            if e["part"] and e["part"] != SPLITS[sid]["keep"]:
                out[(sid, e["college"], e["code"])] = plan["allocation"][f"{sid} [{e['part']}]"]["new_id"]
    return out


def rehearse(docs, plan):
    """The apply's split, on an in-memory copy: member rows move to their new ids, the new records join the catalog,
    the kept records take their part's counts, the articulations follow their local course. Writes nothing.
    Returns (docs, gates)."""
    d = copy.deepcopy(docs)
    moves = member_moves(plan)
    mem = d["memberships"]["memberships"]
    before_rows = sum(len(v) for v in mem.values())
    for sid in SPLITS:
        stay, go = [], defaultdict(list)
        for m in mem.get(sid) or []:
            nid = moves.get((sid, m.get("college"), code_of(m)))
            (go[nid] if nid else stay).append(m)
        mem[sid] = stay
        for nid, rows in go.items():
            mem[nid] = rows
    for nid, r in plan["records"].items():
        d["courses"]["courses"][nid] = r
    for sid, u in plan["kept_update"].items():
        d["courses"]["courses"][sid].update({k: v for k, v in u.items() if k != "part"})
    land = {(a["course_id"], a["exhibit_id"]): a["lands_on"] for a in plan["articulations"]}
    moved_art = 0
    for a in d["articulations"].get("articulations", []):
        nid = land.get((a.get("course_id"), a.get("exhibit_id")))
        if nid and nid != a["course_id"]:
            a["course_id"] = nid
            moved_art += 1
    after_rows = sum(len(v) for v in mem.values())
    gates = {
        "R1_rows_conserved": {"pass": before_rows == after_rows, "before": before_rows, "after": after_rows},
        "R2_records_added": {"pass": len(d["courses"]["courses"]) == len(docs["courses"]["courses"]) + len(plan["records"]),
                             "added": sorted(plan["records"])},
        "R3_every_new_id_has_members": {"pass": all(mem.get(n) for n in plan["records"])},
        "R4_articulations_moved": {"pass": moved_art == sum(1 for a in plan["articulations"] if a["lands_on"] != a["course_id"]),
                                   "moved": moved_art},
    }
    return d, gates


def folds_still_apply(plan, members_js, folds):
    """V6: the members file with the split applied still takes every fold from a split id: the same folded count, and
    no fold left unapplied."""
    names = members_js["colleges"]
    base = {k: [{"college": names[r["c"]], "code": r.get("n") or "", "title": r.get("t") or ""} for r in v]
            for k, v in members_js["members"].items() if k in SPLITS}
    moves = {(s, cpf.course_key(c, code)): n for (s, c, code), n in member_moves(plan).items()}
    after = defaultdict(list)
    for sid, rows in base.items():
        for r in rows:
            after[moves.get((sid, cpf.course_key(r["college"], r["code"])), sid)].append(r)
    fb = [r for r in cpf.folded_rows(folds) if r.get("from_mid") in SPLITS]
    sub = {**folds, "folded": fb}
    _, na_before = cpf.apply_to_members(base, folds=sub)
    res, na_after = cpf.apply_to_members(dict(after), folds=sub)
    n_folded = sum(1 for rows in res.values() for r in rows if r.get("fold"))
    return {"pass": len(na_after) == len(na_before) == 0 and n_folded == len(fb),
            "folded_from_split_ids": len(fb), "applied_after": n_folded, "not_applied_after": len(na_after),
            "not_applied_before": len(na_before)}


# ── dependents (#4419 section 7) ─────────────────────────────────────────────
DEPENDENTS = [
    # (path or glob, fate, how)
    ("kb/coci_minted_courses.json", "moved", "the apply adds the 4 part records (stamp _mapped_remint_split_from) and "
     "recounts the 2 kept records"),
    ("kb/coci_minted_memberships.json", "moved", "the apply moves each leaving member row to its part's new key"),
    ("kb/coci_minted_singletons.json", "unaffected", "neither split id is a stand-alone"),
    ("kb/coci_articulations.json", "moved", "articulations follow their local course's part; the identities map is "
     "regenerated by kb/_identities_rebuild.py --apply"),
    ("kb/coci_curation.json", "unaffected", "no overlay row on either id or pointing at one; Supabase kb_curation is "
     "confirmed by the fresh read"),
    ("kb/promotions.json", "unaffected", "keyed by the kept ids, which do not change (the self-map is a no-op for "
     "kb/_rekey_promotions.py)"),
    ("kb/cid_articulation_joins.json", "regenerated", "current_home names the kept ids only for members that stay "
     "(routed or C++); kb/_join_cid_articulations.py --write"),
    ("kb/reference/cid_pattern_folds.json", "unaffected", "from_mid stays DENT M1105 for all 25 (D2); V6 shows every "
     "fold still applies"),
    ("kb/exhibit_side_by_side.json", "regenerated", "kb/_build_side_by_side.py in the daily build"),
    ("kb/side_by_side.json", "regenerated", "kb/_build_side_by_side.py in the daily build"),
    ("kb/exhibits_review_subjects.json", "regenerated", "kb/_build_exhibits_review.py in the daily build"),
    ("unified_courses_members.js", "regenerated", "excel_to_dashboard.py in the daily run"),
    ("unified_courses_data.js", "regenerated", "excel_to_dashboard.py in the daily run"),
    ("coci_lookup_data.js", "regenerated", "kb/_build_coci_lookup.py from the minted files"),
    ("cpl_pathways_ccr_data.js", "regenerated", "kb/_build_cpl_pathway_ccr.py in the daily build"),
    ("cpl_pathways_membership_data.js", "regenerated", "kb/_build_cpl_pathway_membership.py in the daily build"),
    ("credential_reference_data.js", "regenerated", "excel_to_dashboard.py export_credential_reference()"),
    ("kb/status/subject_courses/*.json", "regenerated", "kb/_build_subject_courses.py in the daily build"),
    ("kb/status/statewide_code_courses/*.json", "regenerated", "kb/_statewide_subject_codes.py in the daily build"),
    ("kb/discipline_canonical_subj4.json", "unaffected", "NRSR, PHMT and COMP are each their discipline's canonical "
     "code (V3); nothing is added"),
    ("kb/status/subject_decisions.json", "unaffected", "names neither id"),
    ("kb/status/mid_readiness.json", "regenerated", "the daily build"),
    ("kb/status/outline_hunt.json", "regenerated", "the daily build"),
    ("kb/status/mid_outcomes_compare_*.json.gz", "regenerated", "kb/_mid_outcomes_compare.py; the committed reads "
     "name the parent ids until it reruns"),
    ("kb/status/commons.json", "regenerated", "the Commons build on main (#4414's card: 563 before, 564 after)"),
    ("kb/status/priority_items.json", "regenerated", "main builds it"),
    ("kb/row_audit/latest.json", "regenerated", "kb/_row_audit.py in the daily build"),
    ("kb/coci_retired_cards.json", "regenerated", "the era-keyed flag builders, after ALIAS_MAPS registration"),
    ("kb/coci_inactive_cards.json", "regenerated", "the era-keyed flag builders, after ALIAS_MAPS registration"),
    ("kb/coci_not_applicable.json", "regenerated", "the era-keyed flag builders, after ALIAS_MAPS registration"),
]


def _read(path):
    if path.endswith(".gz"):
        with gzip.open(path, "rt", encoding="utf-8") as f:
            return f.read()
    with open(path, encoding="utf-8") as f:
        return f.read()


def scan_dependents(root=ROOT):
    out = []
    for pat, fate, how in DEPENDENTS:
        paths = sorted(glob.glob(os.path.join(root, pat)))
        n = {sid: 0 for sid in SPLITS}
        files = {sid: 0 for sid in SPLITS}
        for p in paths:
            s = _read(p)
            for sid in SPLITS:
                c = s.count(f'"{sid}"') + s.count(f"({sid})")
                n[sid] += c
                files[sid] += 1 if c else 0
        out.append({"path": pat, "files": len(paths), "fate": fate, "how": how, "mentions": n,
                    "files_naming": files if len(paths) > 1 else None})
    return out


def pathway_references(root=ROOT, plan=None):
    """Who reads DENT M1105 as a credit-recommendation reference in CPL Pathways today, and which part each college's
    courses land in, so the plan can say how each part's colleges keep a reference."""
    path = os.path.join(root, "cpl_pathways_ccr_data.js")
    if not os.path.exists(path):
        return []
    d = load_js(path)
    rows = []

    def walk(key, v):
        if isinstance(v, dict):
            for opp in v.get("opportunities") or []:
                ref = opp.get("ref") or {}
                if ref.get("id") in SPLITS:
                    rows.append({"card": key, "id": ref["id"], "my_courses": opp.get("my_courses"), "peers": opp.get("peers")})
            for k2, v2 in v.items():
                if isinstance(v2, dict):
                    walk(k2, v2)
    walk("", {k: v for k, v in d.items() if not k.startswith("_")})
    if plan:
        for r in rows:
            sid = r["id"]
            col = r["card"].split("|")[0]
            parts = set()
            for e in plan["manifest"][sid]:
                if cpf.norm_college(e["college"]) == cpf.norm_college(col) and e["code"] in (r["my_courses"] or []):
                    parts.add(e["part"] or SPLITS[sid]["keep"])
            r["parts"] = sorted(parts)
    return rows


def honors_check(courses, singletons, curations, pins):
    ids = set(courses) | set(singletons) | set(curations)
    split_h = sorted(f"{s}H" for s in SPLITS if f"{s}H" in ids)
    ptr = sorted(k for k, v in curations.items() if isinstance(v, dict) and v.get("honors_of") in SPLITS)
    pinned_h = sorted(f"{r['id']}H" for r in pins.get("mids") or [] if f"{r['id']}H" in ids)
    return {"split_ids_with_honors": split_h, "honors_of_pointing_at_split_ids": ptr,
            "pinned_with_an_honors_id": pinned_h,
            "note": "No honors_of re-key: the split ids keep their ids and the 563 change none."}


# ── outputs ──────────────────────────────────────────────────────────────────
def fresh_read_sql():
    ids = sorted(SPLITS)
    arr = ", ".join(f"'{i}'" for i in ids)
    return ("-- Mapped remint (S786, #4419): the fresh read the apply's P3 needs. Every kb_curation row on a split id,\n"
            "-- and every pointer row (merge_into, honors_of) naming one. One SELECT, one JSON value; the WHERE bounds it,\n"
            "-- so no Range paging. Save the value as live.json. Expected today: [] (the committed overlay holds none).\n"
            f"with ids(id) as (select unnest(array[{arr}]))\n"
            "select coalesce(json_agg(json_build_object('course_id', k.course_id, 'field', k.field, 'value', k.value,\n"
            "                                           'reviewer_email', k.reviewer_email) order by k.course_id, k.field),\n"
            "                '[]'::json)\n"
            "from public.kb_curation k\n"
            "where k.course_id in (select id from ids)\n"
            "   or (k.field in ('merge_into', 'honors_of') and k.value in (select id from ids));\n")


def next_steps(receipt):
    import _wexp_remint as W  # the four era-keyed flag builders, named in one place
    return [
        "COBIx reviews this dry run on #4419. The apply is a separate PR.",
        "Run fresh_read.sql (one SELECT, one JSON value) right before the apply; save it as live.json (P3).",
        "The apply PR runs the split recorded here (P1: the recomputed plan equals this receipt), adds the part's "
        "new id to kb/reference/mapped_mids.json, and registers the receipt in kb/alias_chain.py ALIAS_MAPS in the "
        "same commit, before the chain runs.",
        "python3 kb/_post_apply_chain.py",
        "python3 kb/_identities_rebuild.py --apply (the nursing/LVN part's two Pierce articulations need an identity entry).",
        "Rerun the era-keyed flag builders (" + ", ".join(W.FLAG_BUILDERS) + f", from {FLAG_BUILDERS_FROM}) and commit "
        "their output with the re-keyed files.",
        f"After the merge, in the same cron window: dispatch supabase-rekey.yml with alias_map_path={receipt} after a "
        "fresh live read (0 pairs move: every split id maps to itself), then dispatch daily-dashboard.yml.",
        "Then run the Commons data build on main and confirm #4414's card reads 564, and the parts add to 15 and 35.",
    ]


def new_id_of(plan, sid, part):
    return sid if part in (None, SPLITS[sid]["keep"]) else plan["allocation"][f"{sid} [{part}]"]["new_id"]


def reference_by_part(plan):
    """Per part: the articulations it carries after the split, and the colleges whose courses land in it."""
    out = []
    for sid, spec in SPLITS.items():
        for pname in spec["parts"]:
            nid = new_id_of(plan, sid, pname)
            arts = [a for a in plan["articulations"] if a["lands_on"] == nid]
            cols = sorted({e["college"] for e in plan["manifest"][sid] if e["part"] == pname})
            peers = sorted({c for a in arts for c in a["earned_by"] or []})
            if not any(a["course_id"] == sid for a in plan["articulations"]):
                out.append(f"{sid} [{pname}] -> {nid}: {sid} carries no articulation today, so none of its "
                           f"{len(cols)} colleges has a credit-recommendation reference from it, before or after.")
            elif arts:
                out.append(f"{sid} [{pname}] -> {nid}: carries {len(arts)} articulation(s) earned by "
                           f"{', '.join(peers)}, so its {len(cols)} colleges' courses keep a credit-recommendation "
                           f"reference to {nid} with that peer.")
            else:
                out.append(f"{sid} [{pname}] -> {nid}: no articulation lands here, so its {len(cols)} colleges "
                           f"({', '.join(cols)}) carry no credit-recommendation reference from this course after "
                           "the split; a peer's articulation of the part would add one.")
    return out


def flagged(plan):
    dent = plan["manifest"]["DENT M1105"]
    stay = [e for e in dent if e["part"] is None]
    nurse_stay = [e for e in stay if dent_part(e["top_code"]) == "nursing/LVN"]
    nid = new_id_of(plan, "DENT M1105", "nursing/LVN")
    pid = new_id_of(plan, "DENT M1105", "other")
    other = [e for e in dent if e["part"] == "other"]
    lvn = [e for e in dent if e["part"] == "nursing/LVN" and (e["top_code"].startswith("1230.2")
                                                               or e["top_code"].startswith("1201"))]
    return [
        f"The other part under PHMT (Pharmacy Technology) as {pid} (D1): the choice most worth a look. Its members "
        f"are {', '.join(e['college'] + ' ' + e['code'] + ' (TOP ' + e['top_code'] + ')' for e in other)}; only the "
        "Santa Rosa course is coded pharmacy technology, and the other two are an EMS and a human services course. "
        "Sam's ruling makes them one part; the code is Sky's pick.",
        f"The nursing/LVN part under NRSR (Nursing) as {nid}: {len(lvn)} of its 6 members are vocational nursing by "
        "TOP (1230.20 or 1201) and local code (VOCN, VN, LVN), and Licensed Vocational Nursing has its own code, "
        "VNRS. The ruling names one nursing/LVN part, so it takes the broader Nursing code.",
        f"{len(stay)} DENT M1105 members stay on the kept id because they are folded into or routed to C-ID HIT 107 X "
        f"(D2); {len(nurse_stay)} of them are nursing by TOP. They display under HIT 107 X, so no card shows them "
        "under DENT M1105, but the membership file keeps them on the dental hygiene id.",
        "Descriptions: the COMP M1038 record's description is a C# course's, and the DENT M1105 record's is an "
        "Associate Degree Nursing course's. The rehearsal gives each new part the parent's description and marks "
        "it inherited; the apply should pick each part's description from its own members.",
        "The new ids gap-fill where the parent's number is a live key under the code: "
        + ", ".join(f"{k} -> {a['new_id']}" for k, a in plan["allocation"].items() if a["how"] != "kept number")
        + "; vacated slots and reservations are skipped.",
    ]


def render_report(plan, deps, refs, honors, today, receipt):
    v = plan["validation"]
    L = [f"# Mapped remint (S786, #4419) - dry run {today}", "",
         f"The work order: {WORK_ORDER}. Nothing is applied; no file outside this folder changed.", "",
         "## Sam's rulings (Dec 8, 2026, Pacific time)", ""]
    L += [f"- {r['at']}: {r['ruling']}" for r in RULINGS]
    L += ["", f"## Decisions beyond the rulings ({SKY_DEFAULT})", ""]
    L += [f"- **{k}** {t}" for k, t in DECISIONS.items()]
    L += ["", "## Flagged for a look", ""]
    L += [f"{i}. {t}" for i, t in enumerate(flagged(plan), 1)]
    L += ["", "## Validation", ""]
    for k, x in v.items():
        L.append(f"- **{k}**: {'pass' if x.get('pass') else 'FAIL'}"
                 + ("" if x.get("pass") else f" `{json.dumps({a: b for a, b in x.items() if a != 'pass'})[:600]}`"))
    L += ["", "## What mapped writes", "",
          "The 563 existing ready M-IDs keep their ids and every record field: the label is the pinned list "
          f"`{PIN_PATH}` (id, title, eligible courses, outlines, districts, the rulings). The 564th is the DENT "
          "nursing/LVN part; its id joins the list at the apply. Only the two splits change identity records.", "",
          "## Allocated ids", "", "| Part | Code | Wanted | New id | How |", "|---|---|---|---|---|"]
    for k, a in plan["allocation"].items():
        L.append(f"| {k} | {a['new_id'].split(' ')[0] if a['new_id'] else ''} | {a['wanted']} | {a['new_id']} | {a['how']}"
                 + (f" ({a['why_not_kept']})" if a.get("why_not_kept") else "") + " |")
    for sid, spec in SPLITS.items():
        L += ["", f"## {sid} \"{spec['title']}\": {spec['rule']}", "",
              f"Kept id: the {spec['keep']} part. Members file: {len(plan['manifest'][sid])} rows.", "",
              "| College | Code | Title | TOP | Part | Lands on | Why |", "|---|---|---|---|---|---|---|"]
        for e in plan["manifest"][sid]:
            part = e["part"] or f"({spec['keep']})"
            nid = (sid if (e["part"] in (None, spec["keep"]))
                   else plan["allocation"][f"{sid} [{e['part']}]"]["new_id"])
            L.append(f"| {e['college']} | {e['code']} | {e['title']} | {e['top_code']} | {part} | {nid} | {e['why']} |")
    L += ["", "## Articulations on the split ids", "", "| Id | Exhibit | Earned by | Local | Part | Lands on |",
          "|---|---|---|---|---|---|"]
    for a in plan["articulations"]:
        L.append(f"| {a['course_id']} | {a['exhibit_title']} | {', '.join(a['earned_by'] or [])} | "
                 f"{', '.join(a['local'])} | {', '.join(a['parts'])} | {a['lands_on']} |")
    L += ["", "## CPL Pathways references to the split ids today", "",
          "Each college's card names a split id through a peer's articulation. After the split the reference follows "
          "the part of the college's own course; a part keeps a reference only where a peer articulates that part.", "",
          "| Card | Id | My courses | Peers | Part |", "|---|---|---|---|---|"]
    for r in refs:
        L.append(f"| {r['card'].replace('|', ' / ')} | {r['id']} | {', '.join(r['my_courses'] or [])} | {', '.join(r['peers'] or [])} | "
                 f"{', '.join(r.get('parts') or [])} |")
    L += ["", "How each part's colleges keep a reference:", ""]
    L += [f"- {t}" for t in reference_by_part(plan)]
    L += ["", "## Dependents (#4419 section 7)", "", "| File | Files | DENT M1105 | COMP M1038 | Fate | How |",
          "|---|---:|---:|---:|---|---|"]
    for d in deps:
        L.append(f"| `{d['path']}` | {d['files']} | {d['mentions']['DENT M1105']}"
                 + (f" ({d['files_naming']['DENT M1105']} files)" if d.get("files_naming") else "")
                 + f" | {d['mentions']['COMP M1038']}"
                 + (f" ({d['files_naming']['COMP M1038']} files)" if d.get("files_naming") else "")
                 + f" | {d['fate']} | {d['how']} |")
    L += ["", "Not touched by this run: `course_outcomes`, any `.apply`, the runner, loads, EMST M1058 and EMST M1022.",
          "", "## Honors", "", f"`{json.dumps(honors)}`", "", "## Next", ""]
    L += [f"{i}. {s}" for i, s in enumerate(next_steps(receipt), 1)]
    return "\n".join(L) + "\n"


def load_inputs(root=ROOT):
    docs = er.load_docs(os.path.join(root, "kb"))
    with open(os.path.join(root, "kb", "discipline_canonical_subj4.json"), encoding="utf-8") as f:
        docs["canon"] = json.load(f)
    with open(os.path.join(root, "kb", "cid_articulation_joins.json"), encoding="utf-8") as f:
        joins = json.load(f)
    lookup = load_js(os.path.join(root, "coci_lookup_data.js"))
    members_js = load_js(os.path.join(root, "unified_courses_members.js"))
    return docs, joins, lookup, members_js, cpf.load(root)


def run(root=ROOT, pins=None):
    """The whole dry run as data: (plan, rehearsal gates, dependents, references, honors)."""
    docs, joins, lookup, members_js, folds = load_inputs(root)
    pins = pins if pins is not None else load_pins(root)
    plan = compute_plan(docs, pins, folds, joins, lookup, members_js, rec.load_id_reservations(),
                        er.ever_minted_ids(), maps_since(pins.get("_ids_current_through") or ac.ALIAS_MAPS[-1]))
    plan["validation"]["V6_folds_still_apply"] = folds_still_apply(plan, members_js, folds)
    _, gates = rehearse(docs, plan)
    plan["validation"].update(gates)
    c, s, cur = docs["courses"]["courses"], docs["singletons"]["courses"], docs["curation"]["curations"]
    return plan, scan_dependents(root), pathway_references(root, plan), honors_check(c, s, cur, pins)


def apply_to_files(plan, docs, receipt_path, live_rows, today):
    """The apply: P1 (the recomputed plan equals the reviewed receipt and manifest), P3 (the live kb_curation read
    matches the committed overlay for the split ids), every dry-run gate, then the rehearsed split written to the
    three id-keyed files, the receipt stamped APPLIED and the part's id joined to the pin. Returns the counts."""
    with open(receipt_path, encoding="utf-8") as f:
        receipt = json.load(f)
    with open(os.path.join(os.path.dirname(receipt_path), "split_manifest.json"), encoding="utf-8") as f:
        manifest = json.load(f)
    if receipt.get("_applied_at"):
        sys.exit("the receipt is already APPLIED")
    v = plan["validation"]
    v["P1_matches_receipt"] = {"pass": plan["alias"] == receipt.get("aliases") and receipt.get("_scope") == plan["scopes"]
                               and {k: a["new_id"] for k, a in plan["allocation"].items()} == manifest.get("new_ids")
                               and plan["manifest"] == manifest.get("members")}
    v["P3_fresh_read"] = er.fresh_read_check(live_rows, docs["curation"]["curations"],
                                             {"alias": {sid: sid for sid in SPLITS}})
    bad = [k for k, x in v.items() if not x.get("pass")]
    for k in ("P1_matches_receipt", "P3_fresh_read"):
        print(f"  {k}: {'ok' if v[k].get('pass') else 'FAIL'}")
    if bad:
        sys.exit("APPLY BLOCKED - " + ", ".join(bad) + ": " + json.dumps({k: v[k] for k in bad})[:600])
    after, gates = rehearse(docs, plan)
    if not all(g["pass"] for g in gates.values()):
        sys.exit("APPLY BLOCKED - the rehearsal's gates: " + json.dumps(gates)[:600])
    after["courses"]["count"] = len(after["courses"]["courses"])
    after["memberships"]["count"] = len(after["memberships"]["memberships"])
    after["memberships"]["member_courses_total"] = sum(len(x) for x in after["memberships"]["memberships"].values())
    stamp = f"{today} ({SESSION}, {SCOPE})"
    for name in ("courses", "memberships", "articulations"):
        after[name]["_mapped_remint_split_applied_at"] = stamp
        er.dump(os.path.join(HERE, er.FILES[name]), after[name])
    counts = {"records_added": len(plan["records"]), "members_moved": len(member_moves(plan)),
              "articulations_moved": gates["R4_articulations_moved"]["moved"]}
    receipt.update({"_status": "Mapped remint (S786, #4419) id-level moves (receipt) - APPLIED. Each split id maps to "
                               "itself (the kept part); its parts ride in `splits`.",
                    "_applied_at": today, "_counts": counts,
                    "_reviewed": "COBIx, No blockers on 123927db (#4443, comment 7553463832)"})
    er.dump(receipt_path, receipt)
    manifest["_status"] = "Mapped remint (S786, #4419) member-level split manifest - APPLIED"
    manifest["_applied_at"] = today
    er.dump(os.path.join(os.path.dirname(receipt_path), "split_manifest.json"), manifest)
    pins = load_pins(ROOT)
    for part in pins.get("pending_parts") or []:
        nid = plan["allocation"][part["label"]]["new_id"]
        pins["mids"].append({"id": nid, "title": part["title"], "eligible": part["eligible"],
                             "outlines": part["outlines"], "districts": part["districts"], "split_from": part["label"]})
        pins.setdefault("applied_parts", []).append({**part, "id": nid, "joins_at_apply": None, "joined_on": today})
    pins["pending_parts"] = []
    er.dump(os.path.join(ROOT, PIN_PATH), pins)
    return counts


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--pin-from", help="#4419's body as a file: write kb/reference/mapped_mids.json from its list")
    ap.add_argument("--date", help="the dry run's folder date (default today)")
    ap.add_argument("--apply", action="store_true", help="apply the reviewed --receipt (needs --fresh-read)")
    ap.add_argument("--receipt", help="the reviewed alias_map.json the apply must reproduce (P1)")
    ap.add_argument("--fresh-read", help="live kb_curation rows from fresh_read.sql, a JSON list (P3)")
    args = ap.parse_args(argv)
    today = args.date or date.today().isoformat()
    if args.pin_from:
        with open(args.pin_from, encoding="utf-8") as f:
            rows = parse_issue_list(f.read())
        pins = build_pins(rows, today)
        er.dump(os.path.join(ROOT, PIN_PATH), pins)
        print(f"pinned {pins['count']} ({len(pins['mids'])} ids, {len(pins['pending_parts'])} split part), "
              f"{pins['eligible_total']} eligible courses -> {PIN_PATH}")
        return 0

    if args.apply:
        if not (args.receipt and args.fresh_read):
            sys.exit("--apply needs --receipt and --fresh-read")
        with open(args.fresh_read, encoding="utf-8") as f:
            live = json.load(f)
        plan, _, _, _ = run()
        docs = load_inputs(ROOT)[0]
        counts = apply_to_files(plan, docs, args.receipt, live, today)
        rel = os.path.relpath(os.path.abspath(args.receipt), ROOT).replace(os.sep, "/")
        print(f"APPLIED - {counts}. Next:")
        for i, s_ in enumerate(next_steps(rel)[2:], 1):
            print(f"  {i}. {s_}")
        return 0

    plan, deps, refs, honors = run()
    out = os.path.join(OUT_ROOT, today)
    rp = os.path.join(out, "alias_map.json")
    if os.path.exists(rp):
        with open(rp, encoding="utf-8") as f:
            if json.load(f).get("_applied_at"):
                sys.exit(f"{os.path.relpath(out, ROOT)} holds an applied receipt; a dry run never overwrites it")
    os.makedirs(out, exist_ok=True)
    rel = os.path.relpath(rp, ROOT).replace(os.sep, "/")
    er.dump(os.path.join(out, "plan.json"), {k: v for k, v in plan.items() if k != "manifest"}
            | {"dependents": deps, "pathway_references": refs, "honors": honors, "decisions": DECISIONS,
               "decision_status": SKY_DEFAULT, "rulings": RULINGS})
    er.dump(os.path.join(out, "split_manifest.json"), {
        "_status": "Mapped remint (S786, #4419) member-level split manifest - DRY RUN, not applied", "_at": today,
        "_rules": {sid: spec["rule"] for sid, spec in SPLITS.items()},
        "_kept": {sid: spec["keep"] for sid, spec in SPLITS.items()},
        "new_ids": {k: a["new_id"] for k, a in plan["allocation"].items()},
        "members": plan["manifest"]})
    er.dump(rp, {"_status": "Mapped remint (S786, #4419) id-level moves (receipt) - DRY RUN, not applied. Each split "
                            "id maps to itself (the kept part); its parts ride in `splits`.",
                 "_at": today, "_scope": plan["scopes"], "_count": len(plan["alias"]), "_rulings": [SPLITS[s]["ruling"] for s in SPLITS],
                 "_decisions": {k: DECISIONS[k] for k in ("D1", "D2", "D3")}, "_decision_status": SKY_DEFAULT,
                 "aliases": plan["alias"]})
    with open(os.path.join(out, "report.md"), "w", encoding="utf-8") as f:
        f.write(render_report(plan, deps, refs, honors, today, rel))
    with open(os.path.join(out, "fresh_read.sql"), "w", encoding="utf-8") as f:
        f.write(fresh_read_sql())
    print(f"Mapped remint (S786) - dry run {today}")
    for k, x in plan["validation"].items():
        print(f"  {k}: {'ok' if x.get('pass') else 'FAIL'}")
    for k, a in plan["allocation"].items():
        print(f"  {k} -> {a['new_id']} ({a['how']})")
    print(f"DRY RUN - wrote {os.path.relpath(out, ROOT)}/(plan.json, alias_map.json, split_manifest.json, report.md, "
          "fresh_read.sql)")
    print("Next:")
    for i, s in enumerate(next_steps(rel), 1):
        print(f"  {i}. {s}")
    return 0 if all(x.get("pass") for x in plan["validation"].values()) else 1


if __name__ == "__main__":
    sys.exit(main())
