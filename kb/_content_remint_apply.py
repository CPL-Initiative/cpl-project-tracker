#!/usr/bin/env python3
"""The Batch-1 content remint: the plan and the apply (S839, SkyShearwater). The dry run is kb/_content_remint.py.

THE GO. COBIx, 2026-12-18, relayed by Sam in session S839: the discipline gate is cleared (all 122
seed_untouched_discipline cards of the 443 resolved) and the remint runs with three inputs. cpl_memory
d-batch-1-remint-discipline-gate-cleared-2026-12-18 and r-electricity-electronics-cross-list-sam-2026-12-18.

  1  LIVE DISCIPLINES. The discipline and cross_listed_disciplines rows of public.kb_curation for the 443 ids, read
     live at build time (Rule 10) into kb/content_remint_out/<date>/live_disciplines_read.txt. A row whose discipline
     differs from the identity record moves the record. When the discipline's Common SUBJ (kb/discipline_canonical_subj4
     .json) differs from the id's prefix, the id re-keys onto it and keeps its number (the keep-number pattern of the
     WEXP and alignment re-mints, Sam's 8:15 AM PT principle of 2026-12-17: an M-ID's prefix matches its primary
     discipline); otherwise only the record's discipline field changes. A live row is a curator's save and is never
     overridden; an umbrella discipline (Foreign Languages, Kinesiology) keeps its per-subject codes.
  2  THE SEVEN SPLITS, COBIx-cleared (marked with that source, never routed to the split review queue): ARCH M1137,
     DENT M1004, DENT M1042, DENT M1043, DENT M1046, PTAS M1011, EMST M1045. Each course lands in its own discipline's
     lane. A member's discipline comes from its own local subject (kb/subject_decisions.py: a college's save, Sam's
     rule families, COBI's pick, the statewide filing); its TOP code rides beside it as a corroborator and never
     decides (Rule 7). Units never split an identity. The part in the card's own discipline keeps the id; a part with
     minted members takes a new id under its discipline's Common SUBJ (keep the number when free, else gap-fill); a
     card merged into the split card follows its discipline: to that part's id, or, when no minted member is in its
     discipline, the largest such card becomes the home and the others of its discipline point to it.
  3  ELECTRICITY, ELECTRONICS, ELECTRONIC TECHNOLOGY stay three MQ disciplines. A card whose members' local subjects
     sit in two or three of them is cross-listed with the others it holds (an INSERT for a card with no row; a bot
     row lacking one is appended to; a person's row is listed, never touched). An apprenticeship row whose local
     subject AND TOP both name another trade (Welding, Carpentry, Construction Technology, Plumbing, Sheet Metal) leaves
     Electricity: a whole card of them moves to that trade's discipline; a member leaves as its own part; a card merged
     in leaves by its pointer.
  4  RETIRE CHECK. ITIS M1578 and MACH M1063 hold no minted member, and the playbook's retire path needs a card with
     no members at all. Each is measured on the List after the pass and retires only at 0.

THE APPLY writes the five identity files (kb/_eths_remint.py's apply_plan for the re-keys, the mapped remint's split
for the parts), registers nothing itself (the caller adds the receipt to kb/alias_chain.py ALIAS_MAPS in the same
commit, then runs kb/_post_apply_chain.py, the SkyView re-key and the era-keyed flag builders). The kb_curation writes
are three migration files under kb/migrations/ (pointers, cross-lists, and their rollbacks), applied after the merge
through supabase-migrate.yml; the id re-keys move live rows with supabase-rekey.yml from the receipt. Nothing here
reads or writes Supabase.

    python3 kb/_content_remint_apply.py                       # the plan -> kb/content_remint_out/<date>/apply/
    python3 kb/_content_remint_apply.py --apply --fresh-read <live.json>
    python3 kb/_content_remint_apply.py --rollback            # the five files back from apply/rollback.json
"""
import argparse
import copy
import csv
import io
import json
import os
import re
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import _card_descriptions as CD  # noqa: E402  (a split card carries its own members' description, S860)
import _authority_recode_dryrun as rec  # noqa: E402  (Allocator, kept_number, SUBJ4_RE, load_id_reservations)
import _eths_remint as er  # noqa: E402  (apply_plan, load_docs, dump, ever_minted_ids, fresh_read_check)
import _mapped_remint as mr  # noqa: E402  (modal, modal_title, code_of, lookup_titles)
import alias_chain as ac  # noqa: E402  (the one chain: imported, never restated)
import subject_decisions as SD  # noqa: E402  (a course's own local subject -> its discipline)
import split_codes as SC  # noqa: E402  (re-mint step 3: codes whose meaning differs by college)
from _suggest_unclassified import load_js  # noqa: E402

DATE = "2026-12-18"
SESSION = "S839"
SCOPE = "content-remint-b1"
SPLITS_FIELD = "splits"   # the plan's and the receipt's key for a split id's parts (kb/_mapped_remint.py names it the same way)
STAMP = "_content_remint_b1_from"
SPLIT_STAMP = "_content_remint_b1_split_from"
COHORT = "content-remint-s839@bot"
OUT_ROOT = os.path.join("kb", "content_remint_out")
HANDOFF_IDS = os.path.join(OUT_ROOT, "handoff_batch1_ids.json")
GO = ("COBIx, 2026-12-18, relayed by Sam in session S839: the Batch-1 discipline gate is cleared, the remint runs with "
      "the live disciplines, the seven splits by discipline and the Electricity/Electronics cross-list rule")
SPLIT_SOURCE = "COBIx, 2026-12-18 (cleared; not routed to the split review queue)"
ELEC_RULE = "r-electricity-electronics-cross-list-sam-2026-12-18"
MIGRATION_STEM = "2026-12-18_s839_content_remint_b1"

# The seven held cards COBIx cleared, pinned with the title the card carries today (V0 refuses a drifted card).
SPLIT_CARDS = {
    "ARCH M1137": "Portfolio",
    "DENT M1004": "Clinical Experience 4",
    "DENT M1042": "Clinical Experience 1",
    "DENT M1043": "Clinical Experience 2",
    "DENT M1046": "Clinical Externship 2",
    "PTAS M1011": "Clinical Experience 3",
    "EMST M1045": "Medical Emergencies",
}
RETIRE_CHECK = ("ITIS M1578", "MACH M1063")
UMBRELLA = {"Foreign Languages", "Kinesiology"}
ELEC = ("Electricity", "Electronics", "Electronic Technology")
# Another trade's apprenticeship: the subject and the TOP must both name it (Rule 7: the TOP corroborates, never alone).
TRADE_TOPS = {"Welding": ("0956.40", "0956.50"), "Sheet Metal": ("0956.40",), "Carpentry": ("0952.10",),
              "Construction Technology": ("0952.10",), "Plumbing": ("0952.30",)}
ELEC_TOPS = ("0934", "0935", "0952.20", "0953.30")
REVIEWERS = {"map": "map@rccd.edu"}


def _rel(p):
    return os.path.relpath(p, ROOT).replace(os.sep, "/")


def out_dir(root=ROOT, date=DATE):
    return os.path.join(root, OUT_ROOT, date)


# ── inputs ──────────────────────────────────────────────────────────────────

def read_live(path):
    """The committed live read: course_id -> {discipline|cross_listed_disciplines: {value, reviewer_email, at}}.
    A missing file fails the run (Rule 10: the remint never builds from a remembered read)."""
    if not os.path.exists(path):
        raise SystemExit("missing input: %s (the live kb_curation read)" % _rel(path))
    out = defaultdict(dict)
    with open(path, encoding="utf-8") as f:
        for line in f:
            if line.startswith("#") or not line.strip():
                continue
            cid, fld, value, who, at = line.rstrip("\n").split("|")
            field = {"d": "discipline", "c": "cross_listed_disciplines"}[fld]
            out[cid][field] = {"value": value, "reviewer_email": REVIEWERS.get(who, who + "@bot"), "at": at}
    return dict(out)


def is_person(email):
    return bool(email) and not str(email).endswith("@bot")


def split_list(v):
    return [x.strip() for x in (v or "").split(",") if x.strip()]


class Resolver:
    """A course's discipline from its own local subject (kb/subject_decisions.py precedence), with its TOP beside it.

    Re-mint step 3 (S849, kb/split_codes.py): the statewide filing reads a code with no college. Where the code means
    different disciplines at different colleges (split), the statewide answer stands only when this college's own
    identity members under the code carry the same discipline; otherwise the course is held (discipline None, from
    split_code_held) with both answers beside it for the reviewer. A college's own save, a rule family and a COBI pick
    are college-keyed and stand as before."""

    def __init__(self, root=ROOT, split=None):
        self.d = SD.load(root)
        self.slugs = SD.slugs_by_college(root)
        self.split = split
        self.cache = {}

    def of(self, college, subject):
        k = (college, subject)
        if k not in self.cache:
            slug = self.slugs.get(SD.college_key(college))
            hit, src = (None, None)
            if slug and subject:
                hit, src = self.d.resolve(slug, subject, "credit")
                if hit is None:
                    bare = re.sub(r"\s*\(([A-Za-z&]+)\)\s*$", "", subject).strip()
                    inner = re.search(r"\(([A-Za-z&]+)\)\s*$", subject)
                    for alt in (bare, inner.group(1) if inner else None):
                        if alt and alt != subject and hit is None:
                            hit, src = self.d.resolve(slug, alt, "credit")
            rec_ = {"discipline": (hit or {}).get("discipline"), "from": src, "key": (hit or {}).get("key")}
            if src == "local_subjects_list" and self.split is not None and subject and self.split.split(subject):
                own = self.split.of(subject, college)
                if own != rec_["discipline"]:
                    rec_ = {"discipline": None, "from": "split_code_held", "key": rec_["key"],
                            "statewide": rec_["discipline"], "college_own": own,
                            "meanings": self.split.meanings(subject)}
            self.cache[k] = rec_
        return self.cache[k]


def split_code(n):
    m = re.match(r"^(.*?)\s+(\S+)$", (n or "").strip())
    return (m.group(1), m.group(2)) if m else ((n or "").strip(), "")


LIST_DATE = "2026-12-15"   # COBIx's list of the 443 was counted on origin/main 50263e0154, Dec 15


def map_date(path):
    m = re.search(r"(\d{4}-\d{2}-\d{2})", path)
    return m.group(1) if m else "0000-00-00"


OWN_RECEIPT = "kb/content_remint_out/%s/apply/alias_map.json" % DATE


def chain_before_this_pass():
    """kb/alias_chain.py's chain without this pass's own receipt: the plan is built on the era before it, so a rerun
    after the receipt is registered plans the same pass (the receipt is the one map it must not read)."""
    return [p for p in ac.ALIAS_MAPS if p != OWN_RECEIPT]


def resolve_batch(ids, since=LIST_DATE):
    """The stored ids of Dec 15, resolved through every alias map registered after them and before this pass
    (kb/alias_chain.py; a stored id is never compared to the live set directly, ruling 8)."""
    later = ac.load_maps([p for p in chain_before_this_pass() if map_date(p) > since])
    return [ac.resolve_id(i, later) for i in ids]


def ever_minted_before_this_pass():
    """Every old and new id a receipt registered before this pass names (er.ever_minted_ids on the earlier chain)."""
    ids = set()
    for m in ac.load_maps(chain_before_this_pass()):
        for old, v in m.items():
            ids.add(old)
            new = ac.step(v)
            if new:
                ids.add(new)
    return ids


def load_inputs(root=ROOT, date=DATE):
    docs = er.load_docs(os.path.join(root, "kb"))
    with open(os.path.join(root, "kb", "discipline_canonical_subj4.json"), encoding="utf-8") as f:
        canon = json.load(f)
    with open(os.path.join(root, HANDOFF_IDS), encoding="utf-8") as f:
        batch = resolve_batch(json.load(f)["batch1"])
    return {"docs": docs, "canon": canon, "batch": batch,
            "live": read_live(os.path.join(out_dir(root, date), "live_disciplines_read.txt")),
            "members_js": load_js(os.path.join(root, "unified_courses_members.js")),
            "lookup": load_js(os.path.join(root, "coci_lookup_data.js")),
            "resolver": Resolver(root, split=SC.SplitCodes(SC.holders(docs["memberships"]["memberships"],
                                                                       docs["courses"]["courses"], SC.misfiled_mids()))),
            "reservations": rec.load_id_reservations(), "vacated": ever_minted_before_this_pass()}


# ── the plan ────────────────────────────────────────────────────────────────

def effective_discipline(cid, courses, singletons, curations):
    c = curations.get(cid) if isinstance(curations.get(cid), dict) else {}
    r = courses.get(cid) or singletons.get(cid) or {}
    return c.get("discipline") or r.get("discipline")


def children_of(curations):
    out = defaultdict(list)
    for k, v in curations.items():
        if isinstance(v, dict) and v.get("merge_into"):
            out[v["merge_into"]].append(k)
    return out


def canonical_of(canon, discipline):
    return ((canon.get("disciplines") or {}).get(discipline) or {}).get("canonical_subj4")


def member_rows(cid, docs):
    """A card's own course rows: its minted memberships, or the stand-alone itself."""
    mem = docs["memberships"]["memberships"].get(cid)
    if isinstance(mem, list):
        return mem
    s = docs["singletons"]["courses"].get(cid)
    if s and s.get("control_number"):
        return [{"college": s.get("college"), "control_number": s.get("control_number"), "subject": s.get("subject"),
                 "course_number": s.get("course_number"), "units": s.get("typical_units"),
                 "credit_status": s.get("credit_status"), "top_code": s.get("top_code")}]
    return []


def course_discipline(m, res):
    """One course's discipline evidence: its local subject first, its TOP beside it."""
    hit = res.of(m.get("college"), m.get("subject"))
    top = (m.get("top_code") or "").split(":")[0].strip()
    out = {"college": m.get("college"), "code": mr.code_of(m), "control_number": m.get("control_number"),
           "top_code": top, "discipline": hit["discipline"], "from": hit["from"], "subject_key": hit["key"]}
    if hit["from"] == "split_code_held":
        out.update(statewide=hit["statewide"], college_own=hit["college_own"], meanings=hit["meanings"])
    return out


def unit_discipline(rows):
    """A merged card's discipline: the most common of its courses' own disciplines (ties by name)."""
    c = Counter(r["discipline"] for r in rows if r["discipline"])
    return sorted(c.items(), key=lambda kv: (-kv[1], kv[0]))[0][0] if c else None


def discipline_moves(I):
    """Input 1. Each batch id whose live discipline row differs from its record."""
    docs, canon, live = I["docs"], I["canon"], I["live"]
    courses, singletons = docs["courses"]["courses"], docs["singletons"]["courses"]
    moves, updates, held = {}, {}, []
    for cid in I["batch"]:
        row = (live.get(cid) or {}).get("discipline")
        r = courses.get(cid) or singletons.get(cid)
        if not row or not r:
            continue
        want, before = row["value"], r.get("discipline")
        if want == before:
            continue
        code = canonical_of(canon, want)
        base = {"old_id": cid, "title": r.get("common_title") or "", "discipline": want, "discipline_before": before,
                "source": "minted" if cid in courses else "singleton", "live_row": row,
                "cross_listed_disciplines": ((live.get(cid) or {}).get("cross_listed_disciplines") or {}).get("value"),
                "why": "the live discipline row (%s, %s) names %s; the record says %s"
                       % (row["reviewer_email"], row["at"], want, before)}
        if not code:
            held.append(dict(base, held="the discipline %r has no Common SUBJ in the canonical file" % want))
        elif want in UMBRELLA or code == cid.split(" ")[0]:
            updates[cid] = dict(base, route=cid.split(" ")[0])
        else:
            moves[cid] = dict(base, route=code)
    return moves, updates, held


def elec_rule(I):
    """Input 3. The cross-lists across the three disciplines, and the apprenticeship strays leaving Electricity."""
    docs, res, live = I["docs"], I["resolver"], I["live"]
    courses, singletons, cur = docs["courses"]["courses"], docs["singletons"]["courses"], docs["curation"]["curations"]
    kids = children_of(cur)
    cross, other, strays, whole, member_out, child_out = [], [], [], {}, defaultdict(list), []
    for cid in sorted(set(courses) | set(singletons)):
        if (cur.get(cid) or {}).get("merge_into"):
            continue
        d = effective_discipline(cid, courses, singletons, cur)
        units = [("member", None, course_discipline(m, res)) for m in member_rows(cid, docs)]
        for k in kids.get(cid, []):
            for m in member_rows(k, docs):
                units.append(("child", k, course_discipline(m, res)))
        fam = {u[2]["discipline"] for u in units if u[2]["discipline"] in ELEC}
        if d in ELEC:
            fam.add(d)
        if len(fam) >= 2 and d not in ELEC:
            # The rule is about the three disciplines' own cards; a card of another trade that holds electrical
            # courses is listed for the discipline lane, not cross-listed here.
            other.append({"course_id": cid, "discipline": d, "holds": sorted(fam)})
        elif len(fam) >= 2:
            have = (live.get(cid) or {}).get("cross_listed_disciplines")
            ov = (cur.get(cid) or {}).get("cross_listed_disciplines")
            want = [x for x in ELEC if x in fam and x != d]
            cross.append({"course_id": cid, "discipline": d, "holds": sorted(fam), "add": want,
                          "live_row": have, "overlay": ov})
        if d != "Electricity":
            continue
        bad = []
        for kind, child, u in units:
            t = u["top_code"]
            if u["discipline"] in TRADE_TOPS and t.startswith(TRADE_TOPS[u["discipline"]]):
                bad.append((kind, child, u))
        if not bad:
            continue
        elec_evidence = [u for _, _, u in units if u["discipline"] in ELEC or u["top_code"].startswith(ELEC_TOPS)]
        if not elec_evidence:
            # A course whose subject does not resolve follows the trade only on two signals together: its TOP names
            # that trade, and the card holds no Electricity evidence at all (TOP alone never decides, Rule 7).
            trades = {u["discipline"] for _, _, u in bad}
            for kind, child, u in units:
                if u["discipline"] is None:
                    hit = [d for d in sorted(trades) if u["top_code"].startswith(TRADE_TOPS[d])]
                    if len(hit) == 1:
                        u.update(discipline=hit[0], joined="its TOP names %s and the card holds no Electricity "
                                                           "evidence" % hit[0])
                        bad.append((kind, child, u))
        for kind, child, u in bad:
            strays.append(dict(u, card=cid, via=child or "member"))
        if not elec_evidence and len(bad) == len(units) and any(k == "member" for k, _, _ in bad):
            to = Counter(u["discipline"] for _, _, u in bad).most_common(1)[0][0]
            whole[cid] = to
            continue
        for kind, child, u in bad:
            if kind == "member":
                member_out[cid].append(u)
            else:
                child_out.append({"child": child, "card": cid, "discipline": u["discipline"], "course": u})
    return {"cross": cross, "other_trade_cards": other, "strays": strays, "whole": whole, "member_out": dict(member_out), "child_out": child_out}


def split_card(cid, docs, res, kept_discipline, only=None):
    """Input 2 (and a stray's member split). Units: the card's own members and the cards merged into it. Returns
    {discipline: {"members": [...], "children": {child: [courses]}}}; `only` limits the leaving members to that set."""
    cur = docs["curation"]["curations"]
    parts = defaultdict(lambda: {"members": [], "children": {}})
    for m in member_rows(cid, docs):
        u = course_discipline(m, res)
        d = u["discipline"] or kept_discipline
        if only is not None and (u["college"], u["code"]) not in only:
            d = kept_discipline
        parts[d]["members"].append(dict(u, unresolved=u["discipline"] is None))
    if only is None:
        for k in sorted(children_of(cur).get(cid, [])):
            rows = [course_discipline(m, res) for m in member_rows(k, docs)]
            d = unit_discipline(rows) or kept_discipline
            parts[d]["children"][k] = rows
    return parts


def build_plan(I):
    docs, canon = I["docs"], I["canon"]
    courses, singletons = docs["courses"]["courses"], docs["singletons"]["courses"]
    cur, memberships = docs["curation"]["curations"], docs["memberships"]["memberships"]
    res = I["resolver"]
    v0 = []

    moves, updates, held = discipline_moves(I)
    E = elec_rule(I)
    for cid, to in E["whole"].items():
        r = courses.get(cid) or singletons.get(cid)
        code = canonical_of(canon, to)
        moves[cid] = {"old_id": cid, "title": r.get("common_title") or "", "discipline": to, "route": code,
                      "discipline_before": r.get("discipline"), "source": "minted" if cid in courses else "singleton",
                      "why": "every course is another trade's apprenticeship: its local subject and its TOP both name "
                             "%s (%s)" % (to, ELEC_RULE)}

    # splits: the seven, then the Electricity member strays
    split_specs = {}
    for cid, title in SPLIT_CARDS.items():
        r = courses.get(cid)
        if r is None:
            v0.append("%s is not in the catalog" % cid)
            continue
        if (r.get("common_title") or "") != title:
            v0.append("%s: title %r is not %r" % (cid, r.get("common_title"), title))
        if (cur.get(cid) or {}).get("merge_into"):
            v0.append("%s is merged into %s" % (cid, cur[cid]["merge_into"]))
        kd = effective_discipline(cid, courses, singletons, cur)
        split_specs[cid] = {"source": SPLIT_SOURCE, "kept_discipline": kd, "parts": split_card(cid, docs, res, kd)}
    for cid, us in E["member_out"].items():
        kd = effective_discipline(cid, courses, singletons, cur)
        split_specs[cid] = {"source": "%s: an apprenticeship row leaves Electricity" % ELEC_RULE, "kept_discipline": kd,
                            "parts": split_card(cid, docs, res, kd, only={(u["college"], u["code"]) for u in us})}

    # allocation: keep the number when free, else gap-fill; every live key and every id an alias map names is used
    real = (set(courses) | set(singletons) | set(cur) | set((I["members_js"] or {}).get("members") or {})
            | {r[10] for r in (I["lookup"] or {}).get("rows") or [] if len(r) > 10 and r[10]})
    # An id this pass vacates is still used: an alias map is a simultaneous permutation, and a re-key landing on
    # an id another re-key leaves would send that id's stored rows to the wrong card (V2 checks it).
    alloc = rec.Allocator(real | set(I["vacated"]), I["reservations"])
    for cid in sorted(moves):
        mv = moves[cid]
        want = rec.kept_number(cid, mv["route"])
        mv["new_id"], mv["how"] = (want, "kept number") if alloc.free(want) else (None, None)
        if mv["new_id"]:
            alloc.taken.add(want)
    for cid in sorted(moves):
        if not moves[cid]["new_id"]:
            moves[cid]["new_id"], moves[cid]["how"] = alloc.place(cid, moves[cid]["route"], prefer_keep=False,
                                                                  reason="%s -> %s (%s)" % (cid, moves[cid]["route"], SCOPE))

    splits, pointers, manifest = {}, [], {}
    for cid, spec in sorted(split_specs.items()):
        kd, parts = spec["kept_discipline"], spec["parts"]
        out = []
        manifest[cid] = []
        for d in sorted(parts, key=lambda x: (x != kd, -len(parts[x]["members"]) - sum(len(v) for v in parts[x]["children"].values()), x)):
            p = parts[d]
            code = canonical_of(canon, d)
            part = {"discipline": d, "code": code, "keeps_id": d == kd, "members": p["members"],
                    "children": {k: [x["code"] + " (" + (x["college"] or "") + ")" for x in v] for k, v in p["children"].items()}}
            if d == kd:
                part["new_id"], part["how"] = cid, "keeps the id"
            elif p["members"]:
                if not code:
                    part["new_id"], part["how"] = None, "held: the discipline has no Common SUBJ"
                else:
                    want = rec.kept_number(cid, code)
                    if alloc.free(want):
                        alloc.taken.add(want)
                        part["new_id"], part["how"] = want, "kept number"
                    else:
                        part["new_id"], part["how"] = alloc.place(cid, code, prefer_keep=False,
                                                                  reason="%s [%s] (%s)" % (cid, d, SCOPE))
            else:
                home = sorted(p["children"], key=lambda k: (-len(p["children"][k]), k))[0]
                part["new_id"], part["how"] = home, "the largest card merged in becomes the home"
            for m in p["members"]:
                manifest[cid].append(dict(m, part=d, new_id=part["new_id"]))
            for k in p["children"]:
                was = (cur.get(k) or {})
                if d == kd:
                    continue
                if k == part["new_id"]:
                    pointers.append({"course_id": k, "op": "delete", "before": cid, "after": None, "card": cid,
                                     "discipline": d, "reviewer_email": was.get("reviewed_by"),
                                     "reviewed_at": was.get("reviewed_at")})
                else:
                    pointers.append({"course_id": k, "op": "update", "before": cid, "after": part["new_id"], "card": cid,
                                     "discipline": d, "reviewer_email": was.get("reviewed_by"),
                                     "reviewed_at": was.get("reviewed_at")})
            out.append(part)
        splits[cid] = {"source": spec["source"], "kept_discipline": kd, "parts": out}
    for c in E["child_out"]:
        was = cur.get(c["child"]) or {}
        # When a member of the same card leaves for the same discipline, the merged card follows it there, so one
        # trade's courses from one card land on one card, never two.
        same = [q["new_id"] for q in (splits.get(c["card"]) or {}).get("parts", [])
                if not q["keeps_id"] and q["discipline"] == c["discipline"] and q.get("new_id")]
        if same:
            pointers.append({"course_id": c["child"], "op": "update", "before": c["card"], "after": same[0],
                             "card": c["card"], "discipline": c["discipline"], "reviewer_email": was.get("reviewed_by"),
                             "reviewed_at": was.get("reviewed_at"), "why": ELEC_RULE})
            continue
        pointers.append({"course_id": c["child"], "op": "delete", "before": c["card"], "after": None, "card": c["card"],
                         "discipline": c["discipline"], "reviewer_email": was.get("reviewed_by"),
                         "reviewed_at": was.get("reviewed_at"), "why": ELEC_RULE})

    # a person's pointer is never moved (Person-settled wins): hold it and list it
    held_pointers = [p for p in pointers if is_person(p.get("reviewer_email"))]
    pointers = [p for p in pointers if not is_person(p.get("reviewer_email"))]
    # a pointer to a moving id moves with apply_plan; none of the split cards moves
    cross = []
    for c in E["cross"]:
        lr = c["live_row"]
        if not c["add"]:
            continue
        cid = moves.get(c["course_id"], {}).get("new_id") or c["course_id"]
        if lr is None and c["overlay"] is None:
            cross.append(dict(c, op="insert", course_id=cid, value=", ".join(c["add"])))
            continue
        have = lr["value"] if lr else c["overlay"]
        missing = [x for x in c["add"] if x not in split_list(have)]
        if not missing:
            continue
        who = lr["reviewer_email"] if lr else (cur.get(c["course_id"]) or {}).get("reviewed_by")
        if is_person(who):
            cross.append(dict(c, op="held", course_id=cid, value=have, missing=missing, reviewer_email=who))
        else:
            cross.append(dict(c, op="update", course_id=cid, before=have, value=", ".join(split_list(have) + missing),
                              missing=missing, reviewer_email=who))

    alias = {k: v["new_id"] for k, v in moves.items() if v.get("new_id")}
    new_split_ids = [p["new_id"] for s in splits.values() for p in s["parts"]
                     if not p["keeps_id"] and p["members"] and p.get("new_id")]
    new_ids = list(alias.values()) + new_split_ids
    stamped = sorted({r.get(STAMP) or r.get(SPLIT_STAMP) for r in list(courses.values()) + list(singletons.values())
                      if r.get(STAMP) or r.get(SPLIT_STAMP)})
    conserve = {cid: len(member_rows(cid, docs)) == sum(len(p["members"]) for p in s["parts"]) for cid, s in splits.items()}
    validation = {
        "V0_split_cards_stand": {"pass": not v0, "problems": v0},
        "P0_not_applied": {"pass": not stamped, "stamped_from": stamped},
        "V1_each_member_in_one_part": {"pass": all(conserve.values()), "by_card": conserve},
        "V1b_one_discipline_per_part": {"pass": all(len({m["discipline"] for m in p["members"] if m["discipline"]} - {p["discipline"]}) == 0
                                                    for s in splits.values() for p in s["parts"] if not p["keeps_id"])},
        "V2_new_ids_unique_and_free": {"pass": all(new_ids) and len(set(new_ids)) == len(new_ids)
                                       and not (set(new_ids) & (real | set(I["vacated"]))),
                                       "new_ids": sorted(new_ids)},
        "V3_code_follows_discipline": {"pass": all(v["new_id"].split(" ")[0] == canonical_of(canon, v["discipline"])
                                                   for v in moves.values() if v.get("new_id"))
                                       and all(p["new_id"].split(" ")[0] == p["code"] for s in splits.values()
                                               for p in s["parts"] if not p["keeps_id"] and p["members"] and p.get("new_id"))},
        "V6_no_elec_family_dropped": {"pass": all(set(c["add"]) <= set(split_list(c.get("value"))) for c in cross
                                                  if c["op"] in ("insert", "update"))},
    }
    after = membership_after(I, splits, pointers, moves)
    retire = {}
    for cid in RETIRE_CHECK:
        n = after.get(alias.get(cid, cid), 0)
        retire[cid] = {"minted_members": len(memberships.get(cid) or []), "list_courses_after": n, "retire": n == 0,
                       "why": ("no member at all after the pass: the playbook's retire path" if n == 0 else
                               "%d courses reach it through the cards merged into it, so it stays" % n)}
    return {"date": DATE, "scope": SCOPE, "go": GO, "moves": moves, "updates": updates, "held": held,
            "alias": alias, SPLITS_FIELD: splits, "manifest": manifest, "pointers": pointers,
            "held_pointers": held_pointers, "cross_lists": cross, "elec": {k: E[k] for k in ("strays", "whole", "other_trade_cards")},
            "retire": retire, "gapfilled": alloc.gapfilled, "validation": validation}


def membership_after(I, splits, pointers, moves):
    """id -> courses the List would show after the pass: own members plus every card merged into it."""
    docs = I["docs"]
    cur = docs["curation"]["curations"]
    ptr = {k: (v.get("merge_into") if isinstance(v, dict) else None) for k, v in cur.items()}
    for p in pointers:
        ptr[p["course_id"]] = p["after"]
    own = defaultdict(int)
    for k in set(docs["courses"]["courses"]) | set(docs["singletons"]["courses"]):
        own[k] = len(member_rows(k, docs))
    for cid, s in splits.items():
        for p in s["parts"]:
            if p["members"]:
                own[p["new_id"]] = own.get(p["new_id"], 0) if p["new_id"] != cid else 0
        for p in s["parts"]:
            if p["members"]:
                own[p["new_id"]] += len(p["members"])
    out = defaultdict(int)
    for k, n in own.items():
        root, seen = k, set()
        while ptr.get(root) and root not in seen:
            seen.add(root)
            root = ptr[root]
        out[root] += n
    return out


# ── the apply ───────────────────────────────────────────────────────────────

def apply_plan(docs, plan):
    """Pure on in-memory docs: the re-keys (kb/_eths_remint.py apply_plan), the record discipline updates, the splits
    (members move to their part, new records join, articulations follow their local course) and the overlay's
    pointers. Returns (docs, counts)."""
    d = copy.deepcopy(docs)
    courses, singletons = d["courses"]["courses"], d["singletons"]["courses"]
    counts = Counter()
    for cid, u in plan["updates"].items():
        r = courses.get(cid) or singletons.get(cid)
        r["discipline"], r[STAMP + "_discipline"] = u["discipline"], u["discipline_before"]
        counts["discipline_updates"] += 1
    mem = d["memberships"]["memberships"]
    for cid, s in plan[SPLITS_FIELD].items():
        parent = courses[cid]
        by_cn = {(m.get("control_number") or "").upper(): m for m in mem.get(cid) or []}
        stay, go = [], defaultdict(list)
        for p in s["parts"]:
            for m in p["members"]:
                row = by_cn[(m["control_number"] or "").upper()]
                (stay if p["keeps_id"] else go[p["new_id"]]).append(row)
        mem[cid] = stay
        for p in s["parts"]:
            if p["keeps_id"] or not p["members"]:
                continue
            rows = go[p["new_id"]]
            mem[p["new_id"]] = rows
            r = copy.deepcopy(parent)
            for k in [k for k in r if k.startswith("_")]:
                r.pop(k)
            r.update(part_stats(rows))
            r.update({"course_id": p["new_id"], "subject_4letter": p["new_id"].split(" ")[0], "discipline": p["discipline"],
                      "subject": mr.modal([x.get("subject") for x in rows]),
                      "discipline_provisional": mr.modal([x.get("subject") for x in rows]),
                      "description": None, "description_source": None,  # never the parent's text (S860)
                      "classified_at": None, "classified_by": "kb/_content_remint_apply.py (%s, %s)" % (SESSION, SCOPE),
                      "reviewed_at": None, "reviewed_by": None,
                      "_notes": "split from %s by discipline (%s)" % (cid, s["source"]), SPLIT_STAMP: cid})
            CD.carry(r, [(m.get("college") or "", str(m.get("control_number") or "").strip().upper()) for m in rows])
            courses[p["new_id"]] = r
            counts["records_added"] += 1
            counts["members_moved"] += len(rows)
        courses[cid].update(part_stats(stay))
        courses[cid][SPLIT_STAMP + "_kept"] = cid
        land = {}
        for p in s["parts"]:
            for m in p["members"]:
                land[(m["college"], m["code"])] = p["new_id"]
        for a in d["articulations"].get("articulations", []):
            if a.get("course_id") != cid:
                continue
            hits = {land.get((col, ("%s %s" % (lc.get("subject") or "", lc.get("number") or "")).strip()))
                    for col in a.get("earned_by_colleges") or [] for lc in a.get("local_courses") or []} - {None}
            if len(hits) == 1 and next(iter(hits)) != cid:
                a["course_id"] = next(iter(hits))
                counts["articulations_moved"] += 1
    cur = d["curation"]["curations"]
    for p in plan["pointers"]:
        e = cur.get(p["course_id"])
        if not isinstance(e, dict) or e.get("merge_into") != p["before"]:
            raise SystemExit("APPLY BLOCKED: the overlay's pointer %s -> %s is not the plan's %s"
                             % (p["course_id"], (e or {}).get("merge_into"), p["before"]))
        if p["op"] == "delete":
            e.pop("merge_into")
            if not [k for k in e if not k.startswith("reviewed")]:
                cur.pop(p["course_id"])
        else:
            e["merge_into"] = p["after"]
        counts["pointers_" + p["op"]] += 1
    eplan = {"alias": plan["alias"], "moves": {k: {"discipline": v["discipline"]} for k, v in plan["moves"].items()}}
    saved, er.STAMP = er.STAMP, STAMP
    try:
        d, c2 = er.apply_plan(d, eplan)
    finally:
        er.STAMP = saved
    counts.update(c2)
    # The overlay leaves the apply as kb/_apply_curation.py's fold writes it (overlay_doc): keys in sorted order and
    # `count` the entries held. The re-key keeps each moved key at its old place and the pointer deletes drop entries,
    # so without this the committed overlay is not the fold's bytes (tests/honors_of_test.py, byte-identical).
    d["curation"]["curations"] = dict(sorted(d["curation"]["curations"].items()))
    d["curation"]["count"] = len(d["curation"]["curations"])
    d["courses"]["count"] = len(d["courses"]["courses"])
    d["singletons"]["count"] = len(d["singletons"]["courses"])
    d["memberships"]["count"] = len(d["memberships"]["memberships"])
    d["memberships"]["member_courses_total"] = sum(len(x) for x in d["memberships"]["memberships"].values())
    return d, counts


def part_stats(rows):
    tops = Counter((m.get("top_code") or "").split(":")[0] for m in rows if m.get("top_code"))
    return {"corroboration_members": len(rows), "source_college_count": len({m.get("college") for m in rows}),
            "subject_spread": len({m.get("subject") for m in rows}),
            "top_code": mr.modal([(m.get("top_code") or "").split(":")[0] for m in rows]),
            "top_code_mixed": len(tops) > 1, "top_code_distribution": dict(tops.most_common()),
            "typical_units": mr.modal([m.get("units") for m in rows])}


def post_gates(before, after, plan):
    b, a = before, after
    old = set(plan["alias"])
    rows_b = sum(len(v) for v in b["memberships"]["memberships"].values())
    rows_a = sum(len(v) for v in a["memberships"]["memberships"].values())
    added = sum(1 for s in plan[SPLITS_FIELD].values() for p in s["parts"] if not p["keeps_id"] and p["members"])
    left = (old & set(a["courses"]["courses"]) | old & set(a["singletons"]["courses"])
            | old & set(a["memberships"]["memberships"])
            | {v.get("merge_into") for v in a["curation"]["curations"].values() if isinstance(v, dict)} & old)
    return {"A1_member_rows_conserved": {"pass": rows_b == rows_a, "before": rows_b, "after": rows_a},
            "A2_records_added": {"pass": len(a["courses"]["courses"]) == len(b["courses"]["courses"]) + added,
                                 "added": added},
            "A3_nothing_left_on_an_old_id": {"pass": not left, "left": sorted(left)[:10]},
            "A4_discipline_follows_the_code": {"pass": all(
                (a["courses"]["courses"].get(n) or a["singletons"]["courses"].get(n) or {}).get("discipline")
                == plan["moves"][o]["discipline"] for o, n in plan["alias"].items())}}


# ── receipts ────────────────────────────────────────────────────────────────

_GONE = None


def delta_of(before, after):
    """{section: {key: before-value or None}} for each dict section of a doc whose entries changed; a changed
    non-dict section is kept whole under {"__whole__": value}."""
    out = {}
    for sec in sorted(set(before) | set(after)):
        b, a = before.get(sec), after.get(sec)
        if b == a:
            continue
        if isinstance(b, dict) and isinstance(a, dict):
            out[sec] = {k: b.get(k, _GONE) for k in sorted(set(b) | set(a)) if b.get(k, _GONE) != a.get(k, _GONE)}
        else:
            out[sec] = {"__whole__": b}
    return out


def undo_delta(doc, delta):
    """The doc with each delta entry put back (None removes an entry the apply added)."""
    doc = dict(doc)
    for sec, entries in delta.items():
        if "__whole__" in entries:
            doc[sec] = entries["__whole__"]
            continue
        cur = dict(doc.get(sec) or {})
        for k, v in entries.items():
            if v is None:
                cur.pop(k, None)
            else:
                cur[k] = v
        doc[sec] = cur
    return doc


def alias_doc(plan, applied=None):
    aliases = {k: {"new_id": v["new_id"], "route": v["route"], "discipline": v["discipline"]}
               for k, v in sorted(plan["moves"].items()) if v.get("new_id")}
    for cid, s in sorted(plan[SPLITS_FIELD].items()):
        aliases[cid] = {"new_id": cid, "kept_part": s["kept_discipline"], "route": cid.split(" ")[0], "source": s["source"],
                        SPLITS_FIELD: [{"part": p["discipline"], "new_id": p["new_id"], "is_plurality": p["keeps_id"],
                                    "route": p["code"], "discipline": p["discipline"], "members": len(p["members"]),
                                    "cards_merged_in": sorted(p["children"])}
                                   for p in s["parts"]]}
    return {"_status": "Batch-1 content remint (%s) old->new alias (receipt + rollback inverse) - %s"
                       % (SESSION, "APPLIED" if applied else "DRY RUN, not applied"),
            "_at": plan["date"], "_scope": [SCOPE], "_go": GO, "_count": len(aliases),
            "_note": "A re-key maps old -> new and keeps the number where free. A split id maps to itself (the part in "
                     "its own discipline keeps it); its other parts ride in `splits`, so a stored id resolves to the "
                     "kept part through kb/alias_chain.py and kb/_rekey_kb_curation_supabase.py moves no pair for it.",
            **({"_applied_at": applied} if applied else {}), "aliases": aliases}


def forwarding_csv(plan):
    f = io.StringIO()
    w = csv.writer(f, lineterminator="\n")
    w.writerow(["old_mid", "new_mid", "reason", "date"])
    for k, v in sorted(plan["moves"].items()):
        w.writerow([k, v["new_id"], "%s: %s -> %s" % (SCOPE, k.split(" ")[0], v["route"]), plan["date"]])
    for cid, s in sorted(plan[SPLITS_FIELD].items()):
        for p in s["parts"]:
            if not p["keeps_id"] and p["members"]:
                w.writerow([cid, p["new_id"], "%s: split, the %s part" % (SCOPE, p["discipline"]), plan["date"]])
    return f.getvalue()


def sql_str(s):
    return "'" + str(s).replace("'", "''") + "'"


def migrations(plan):
    """(apply SQL, rollback SQL) for the kb_curation writes: pointer re-points and deletes on bot rows (guarded
    UPDATE and DELETE, the runner backs rows up first) and the cross-list rows (INSERT under the cohort, or a guarded
    UPDATE of a bot row). Nothing here touches a person's row."""
    ptr, cross = plan["pointers"], [c for c in plan["cross_lists"] if c["op"] in ("insert", "update")]
    n = len(ptr) + len(cross)
    A = ["-- declared-rows: public.kb_curation %d" % n,
         "-- The Batch-1 content remint (%s): the kb_curation writes of %s." % (SESSION, SCOPE),
         "-- %s." % GO,
         "-- Applied after the merge (supabase-migrate.yml from kb/migrations/.apply), in the same cron window as",
         "-- supabase-rekey.yml with kb/content_remint_out/%s/apply/alias_map.json. Plan: the same folder's plan.json." % plan["date"],
         "-- Pointers: a card merged into a split card follows its own discipline (re-pointed), or becomes the home of",
         "-- its discipline (its merge_into row deleted). Every pointer row is a bot's; each statement is guarded on its",
         "-- value and reviewer, and raises when the row differs, so nothing is written from a stale read.",
         "-- Cross-lists (%s): an INSERT under %s where a card has no row, or a guarded" % (ELEC_RULE, COHORT),
         "-- UPDATE of a bot row that lacks one of Electricity, Electronics, Electronic Technology.",
         "-- Privacy (Rule 10 a3): course ids, pointers and discipline names only.",
         "-- ROLLBACK: kb/migrations/%s_rollback.sql" % MIGRATION_STEM, ""]
    R = ["-- The rollback of kb/migrations/%s.sql: every pointer back to its card, every cross-list" % MIGRATION_STEM,
         "-- row back to its before-value, every inserted row removed by its cohort.", ""]
    for p in ptr:
        g = ("course_id = %s and field = 'merge_into' and value = %s and reviewer_email = %s"
             % (sql_str(p["course_id"]), sql_str(p["before"]), sql_str(p["reviewer_email"])))
        if p["op"] == "update":
            A.append("do $$ begin update public.kb_curation set value = %s where %s; if not found then raise exception "
                     "'stale pointer %s'; end if; end $$;" % (sql_str(p["after"]), g, p["course_id"]))
            R.append("update public.kb_curation set value = %s where course_id = %s and field = 'merge_into' and value = %s;"
                     % (sql_str(p["before"]), sql_str(p["course_id"]), sql_str(p["after"])))
        else:
            A.append("do $$ begin delete from public.kb_curation where %s; if not found then raise exception "
                     "'stale pointer %s'; end if; end $$;" % (g, p["course_id"]))
            R.append("insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values "
                     "(%s, 'merge_into', %s, %s, %s) on conflict do nothing;"
                     % (sql_str(p["course_id"]), sql_str(p["before"]), sql_str(p["reviewer_email"]),
                        sql_str(p["reviewed_at"]) + "::timestamptz" if p.get("reviewed_at") else "now()"))
    A.append("")
    for c in cross:
        if c["op"] == "insert":
            A.append("insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values "
                     "(%s, 'cross_listed_disciplines', %s, %s, now()) on conflict do nothing;"
                     % (sql_str(c["course_id"]), sql_str(c["value"]), sql_str(COHORT)))
        else:
            A.append("do $$ begin update public.kb_curation set value = %s where course_id = %s and field = "
                     "'cross_listed_disciplines' and value = %s and reviewer_email = %s; if not found then raise "
                     "exception 'stale cross-list %s'; end if; end $$;"
                     % (sql_str(c["value"]), sql_str(c["course_id"]), sql_str(c["before"]), sql_str(c["reviewer_email"]),
                        c["course_id"]))
            R.append("update public.kb_curation set value = %s where course_id = %s and field = 'cross_listed_disciplines' "
                     "and value = %s;" % (sql_str(c["before"]), sql_str(c["course_id"]), sql_str(c["value"])))
    R.append("delete from public.kb_curation where reviewer_email = %s and field = 'cross_listed_disciplines';" % sql_str(COHORT))
    A += ["",
          "-- Read back: expect %d rows under the cohort and 0 pointers left on their old card:" % sum(1 for c in cross if c["op"] == "insert"),
          "--   select count(*) from public.kb_curation where reviewer_email = %s;" % sql_str(COHORT)]
    return "\n".join(A) + "\n", "\n".join(R) + "\n"


def fresh_read_sql(plan):
    """The one SELECT the apply's P3 reads: every row on a moving or split id, every pointer naming one, and every
    cross-list row the plan writes."""
    ids = sorted(set(plan["alias"]) | set(plan[SPLITS_FIELD]) | {p["course_id"] for p in plan["pointers"]}
                 | {c["course_id"] for c in plan["cross_lists"]})
    arr = ",\n    ".join(sql_str(i) for i in ids)
    return ("-- The Batch-1 content remint (%s): the fresh read P3 needs. One SELECT, one JSON value; save it as\n"
            "-- live.json and pass it as --fresh-read.\n"
            "with ids(id) as (select unnest(array[\n    %s\n]))\n"
            "select coalesce(json_agg(json_build_object('course_id', k.course_id, 'field', k.field, 'value', k.value,\n"
            "                                           'reviewer_email', k.reviewer_email) order by k.course_id, k.field),\n"
            "                '[]'::json)\n"
            "from public.kb_curation k\n"
            "where k.course_id in (select id from ids)\n"
            "   or (k.field in ('merge_into', 'honors_of') and k.value in (select id from ids));\n" % (SESSION, arr))


def report(plan, applied=None):
    v = plan["validation"]
    L = ["# The Batch-1 content remint: the plan%s (%s)" % (" and its apply" if applied else "", plan["date"]), "",
         "%s. Written by `kb/_content_remint_apply.py`; the dry run beside it is `kb/_content_remint.py`." % GO, "",
         "## Gates", ""]
    L += ["- **%s**: %s" % (k, "pass" if x.get("pass") else "FAIL " + json.dumps({a: b for a, b in x.items() if a != "pass"})[:300])
          for k, x in v.items()]
    mv = plan["moves"]
    L += ["", "## Input 1: the live disciplines (%d re-keys, %d record updates, %d held)" % (
        sum(1 for x in mv.values() if "live_row" in x), len(plan["updates"]), len(plan["held"])), "",
          "| Old id | New id | How | Title | Discipline before | Discipline | Live row |", "|---|---|---|---|---|---|---|"]
    for k, x in sorted(mv.items()):
        if "live_row" in x:
            L.append("| %s | %s | %s | %s | %s | %s | %s %s |" % (k, x["new_id"], x["how"], x["title"], x["discipline_before"],
                                                                 x["discipline"], x["live_row"]["reviewer_email"], x["live_row"]["at"]))
    for k, x in sorted(plan["updates"].items()):
        L.append("| %s | %s | the code already matches | %s | %s | %s | %s %s |" % (
            k, k, x["title"], x["discipline_before"], x["discipline"], x["live_row"]["reviewer_email"], x["live_row"]["at"]))
    for x in plan["held"]:
        L.append("| %s | held | %s | %s | %s | %s | |" % (x["old_id"], x["held"], x["title"], x["discipline_before"], x["discipline"]))
    L += ["", "## Input 2: the splits by discipline", ""]
    for cid, s in sorted(plan[SPLITS_FIELD].items()):
        L += ["### %s (%s)" % (cid, s["source"]), ""]
        for p in s["parts"]:
            ms = "; ".join("%s %s (TOP %s, %s)" % (m["college"], m["code"], m["top_code"] or "none",
                                                   "subject unresolved, stays" if m.get("unresolved") else m["from"])
                           for m in p["members"]) or "none"
            ch = "; ".join("%s: %s" % (k, ", ".join(v)) for k, v in sorted(p["children"].items())) or "none"
            L.append("- **%s** -> `%s` (%s). Members: %s. Cards merged in: %s." % (
                p["discipline"], p["new_id"], p["how"], ms, ch))
        L.append("")
    L += ["## Pointers (%d to write, %d held as a person's)" % (len(plan["pointers"]), len(plan["held_pointers"])), ""]
    L += ["- %s: %s %s -> %s (%s)" % (p["course_id"], p["op"], p["before"], p["after"] or "its own card", p["discipline"])
          for p in plan["pointers"]]
    L += ["- held: %s -> %s (%s)" % (p["course_id"], p["before"], p["reviewer_email"]) for p in plan["held_pointers"]]
    cl = Counter(c["op"] for c in plan["cross_lists"])
    L += ["", "## Input 3: Electricity, Electronics, Electronic Technology (%s)" % ELEC_RULE, "",
          "Cross-lists: %d to insert, %d bot rows to extend, %d a person's row (listed, untouched)." % (
              cl.get("insert", 0), cl.get("update", 0), cl.get("held", 0)), "",
          "Apprenticeship rows leaving Electricity (the local subject and the TOP both name the trade, unless the line "
          "says otherwise):", ""]
    L += ["- %s %s (TOP %s, %s) on %s via %s%s" % (s["college"], s["code"], s["top_code"], s["discipline"], s["card"],
                                                   s["via"], ("; " + s["joined"]) if s.get("joined") else "")
          for s in plan["elec"]["strays"]]
    L += ["", "Whole cards moving out: " + (", ".join("%s -> %s" % kv for kv in sorted(plan["elec"]["whole"].items())) or "none"), "",
          "Cards of another discipline that hold two of the three (listed for the discipline lane, not cross-listed "
          "here, since the rule is about the three disciplines' own cards):", ""]
    L += ["- %s (%s) holds %s" % (c["course_id"], c["discipline"], ", ".join(c["holds"]))
          for c in plan["elec"]["other_trade_cards"]] or ["- none"]
    L += ["",
          "## The retire check", ""]
    L += ["- %s: %d minted members; %d courses on the List after the pass. %s." % (
        k, x["minted_members"], x["list_courses_after"], ("Retires" if x["retire"] else "Stays") + ": " + x["why"])
          for k, x in plan["retire"].items()]
    L += ["", "## The apply, in one cron window (after COBIx's No blockers and the merge)", "",
          "1. In this PR: the five identity files are re-keyed and split, the receipt is registered in "
          "`kb/alias_chain.py` ALIAS_MAPS, `kb/_post_apply_chain.py` ran (promotions, CR/NC mirrors), the SkyView layout "
          "and payloads and the era-keyed flag files were rebuilt.",
          "2. After the merge, before the next cron's curation sync (the workflow's own job, or a person): "
          "dispatch `supabase-rekey.yml` with `alias_map_path=kb/content_remint_out/%s/apply/alias_map.json`, and point "
          "`kb/migrations/.apply` at `kb/migrations/%s.sql` (pointers and cross-lists)." % (plan["date"], MIGRATION_STEM),
          "3. Dispatch the daily build; one live SELECT on the receipt shows the rows (Done means live).",
          "4. Undo: `python3 kb/_content_remint_apply.py --rollback` restores the five files from `apply/rollback.json`; "
          "`kb/migrations/%s_rollback.sql` restores the rows; drop the map from ALIAS_MAPS." % MIGRATION_STEM, ""]
    return "\n".join(L)


def write_outputs(plan, root=ROOT, applied=None):
    d = os.path.join(out_dir(root, plan["date"]), "apply")
    os.makedirs(d, exist_ok=True)
    er.dump(os.path.join(d, "plan.json"), plan)
    er.dump(os.path.join(d, "alias_map.json"), alias_doc(plan, applied))
    er.dump(os.path.join(d, "split_manifest.json"), {"_status": "member-level split manifest" + (" - APPLIED" if applied else ""),
                                                     "_at": plan["date"], "members": plan["manifest"]})
    with open(os.path.join(d, "mid_forwarding.csv"), "w", encoding="utf-8") as f:
        f.write(forwarding_csv(plan))
    with open(os.path.join(d, "fresh_read.sql"), "w", encoding="utf-8") as f:
        f.write(fresh_read_sql(plan))
    with open(os.path.join(d, "report.md"), "w", encoding="utf-8") as f:
        f.write(report(plan, applied))
    a, r = migrations(plan)
    with open(os.path.join(root, "kb", "migrations", MIGRATION_STEM + ".sql"), "w", encoding="utf-8") as f:
        f.write(a)
    with open(os.path.join(root, "kb", "migrations", MIGRATION_STEM + "_rollback.sql"), "w", encoding="utf-8") as f:
        f.write(r)
    return d


def read_fresh(path):
    """The P3 read: a JSON list of rows, or the committed pipe text (`course_id|field|value|reviewer_email`, one row
    a line, as apply/fresh_read_p3.txt holds it with its md5 beside it)."""
    with open(path, encoding="utf-8") as f:
        raw = f.read()
    if path.endswith(".json"):
        return json.loads(raw)
    rows = []
    for line in raw.splitlines():
        if line.strip() and not line.startswith("#"):
            cid, field, value, who = line.split("|", 3)
            rows.append({"course_id": cid, "field": field, "value": value, "reviewer_email": who})
    return rows


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--fresh-read", help="live kb_curation rows from apply/fresh_read.sql (JSON list)")
    ap.add_argument("--rollback", action="store_true")
    a = ap.parse_args(argv)
    d = os.path.join(out_dir(), "apply")
    if a.rollback:
        with open(os.path.join(d, "rollback.json"), encoding="utf-8") as f:
            before = json.load(f)
        docs = er.load_docs()
        for name, delta in before["docs"].items():
            er.dump(os.path.join(HERE, er.FILES[name]), undo_delta(docs[name], delta))
        print("ROLLED BACK the five identity files from %s" % _rel(os.path.join(d, "rollback.json")))
        return 0
    rpath = os.path.join(d, "alias_map.json")
    if os.path.exists(rpath):
        with open(rpath, encoding="utf-8") as f:
            if json.load(f).get("_applied_at"):
                sys.exit("the receipt is APPLIED: the plan is not rebuilt over it (--rollback first to rebuild)")
    I = load_inputs()
    plan = build_plan(I)
    for k, v in plan["validation"].items():
        print("  %s: %s" % (k, "ok" if v.get("pass") else "FAIL"))
    if not a.apply:
        write_outputs(plan)
        print("PLAN - wrote %s/ and kb/migrations/%s{,_rollback}.sql" % (_rel(d), MIGRATION_STEM))
        return 0 if all(v.get("pass") for v in plan["validation"].values()) else 1
    if not a.fresh_read:
        sys.exit("--apply needs --fresh-read")
    with open(os.path.join(d, "alias_map.json"), encoding="utf-8") as f:
        receipt = json.load(f)
    if receipt.get("_applied_at"):
        sys.exit("the receipt is already APPLIED")
    plan["validation"]["P1_matches_receipt"] = {"pass": receipt["aliases"] == alias_doc(plan)["aliases"]}
    live_rows = read_fresh(a.fresh_read)
    ov = I["docs"]["curation"]["curations"]
    plan["validation"]["P3_fresh_read"] = er.fresh_read_check(live_rows, ov, {"alias": {**plan["alias"], **{s: s for s in plan[SPLITS_FIELD]}}})
    bad = [k for k, v in plan["validation"].items() if not v.get("pass")]
    if bad:
        sys.exit("APPLY BLOCKED - " + ", ".join(bad) + ": " + json.dumps({k: plan["validation"][k] for k in bad})[:800])
    before = I["docs"]
    after, counts = apply_plan(before, plan)
    gates = post_gates(before, after, plan)
    plan["validation"].update(gates)
    if not all(g["pass"] for g in gates.values()):
        sys.exit("APPLY BLOCKED - the post gates: " + json.dumps(gates)[:800])
    # Compact: the before-values include a changed list, and indent=2 puts the file over the 5 MB limit.
    with open(os.path.join(d, "rollback.json"), "w", encoding="utf-8") as f:
        json.dump({
            "_about": "The before-values of every entry the Batch-1 content remint changed in the five identity files, "
                      "keyed by file, section and entry (null: the entry did not exist). `python3 "
                      "kb/_content_remint_apply.py --rollback` restores their content (a restored entry may sit at a new place in its "
                      "section); git history holds the files byte for byte.",
            "docs": {name: delta_of(before[name], after[name]) for name in er.FILES},
        }, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    for name in er.FILES:
        er.dump(os.path.join(HERE, er.FILES[name]), after[name])
    plan["applied"] = {"at": DATE, "counts": dict(counts)}
    write_outputs(plan, applied=DATE)
    print("APPLIED - %s. Next: register apply/alias_map.json in kb/alias_chain.py ALIAS_MAPS, run "
          "kb/_post_apply_chain.py, the SkyView re-key and payload builders and the era-keyed flag builders "
          "(%s); after the merge, supabase-rekey.yml and the migration." % (dict(counts), ", ".join(
              ("kb/_build_not_applicable.py", "kb/_build_inactive_cards.py", "kb/_build_retired_cards.py",
               "kb/_build_noncredit_mirror_pairs.py"))))
    return 0


if __name__ == "__main__":
    sys.exit(main())
