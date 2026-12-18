#!/usr/bin/env python3
"""The content remint, batch 1: DRY RUN ONLY (S819; COBIx's spec handoffs/20261215/remint/FOR_SKY.md, commit d1d61c3).

Sam, Dec 15 2026, 4:17 to 4:22 PM PT (relayed by COBIx): a remint of every M-ID with enough description, SLO and
objective samples, strongest batch first, and every determination records its evidence, per source, as part of its
confidence. Sam, Dec 16 2026: "It's a dry run only ... No apply, no ID changes and no live writes."

THIS FILE HAS NO --apply. It writes six files and nothing else: no M-ID, no alias map, no forwarding row, no catalog
record, no table. The ids a split rehearsal names are allocated in memory with the re-mints' Allocator and are
reserved nowhere.

BUILT ON, NEVER FORKED. kb/_mid_mapped_readiness.py (eligible courses, the pool, the bar, the holds, Sims),
kb/_mid_outcomes_compare.py (the reader, the stems, Space, LINK, the district guard, the level reader),
kb/_mapped_remint.py and kb/_authority_recode_dryrun.py (the Allocator and what counts as a used id), kb/alias_chain.py
(a stored id resolves through it before it meets the live set; Rule 7, ruling 8).

THE READS ARE REFRESHED FIRST. The loader's read_files lets a new-only reread stand in for the whole read of its
college, so the committed reads lost six colleges' outlines the live table still holds. The compare's
outcome_rows_from_files(stack_new_only=True) puts the whole read back beneath the reread (the rule
kb/_build_commons_status.py already counts by). No network and no table is read. What it cannot recover is counted and
named in the plan (outlines.not_in_committed_reads_by_college), never dropped in silence.

BATCH 1, re-derived from the rule, never read from a list. Strong tier: eligible courses at 5 or more colleges; outline
text (the compare's "enough text") from 5 or more districts and on 50% or more of the eligible courses; a description
of 60 or more characters, not the legacy marker, on 80% or more. Minus DANC and the modal TOP codes 1001.00 and
1008.00; minus a group with any member whose local subject is KIN, ART or CHICANO (rulings pending).

THE EVIDENCE BLOCK, on every determination and every split part:
  counts   members, eligible, colleges, districts, with_description, with_slo, with_objectives, with_all_three,
           with_outline_text, in_programs, with_plo
  sources  description, slo, objective, title_code, top_cip, units_hours, program_outcomes, human_ruling. Each carries
           a sub-score (null with its count when it has no members, never 0), its member counts, a receipt
           ({files, id}; files index the plan's files table of {file, commit}) and a state: human, ai_checked (the
           source cleared its own check: 2 or more independent pairs, a pair being independent when its two courses
           sit in two districts) or unchecked.
  confidence  100 x sum(w x credit x score) / sum(w over the sources with data); credit is 1.0 for human,
           credit_weight_ai for ai_checked (a setting, default 0.75, Sam's to rule) and 0 for unchecked. A person's
           ruling on the grouping itself sets 100.

RULE 7 IN THE WEIGHTS. TOP/CIP and units corroborate only. They decide no determination, form no split part and are
not read by the apply rule. They enter the confidence only when a content source (description, SLO or objective)
cleared its own check, so they never make or carry a confidence alone; together they weigh 0.15 of 1.00. Units are
shown as a range and never split an identity (Sam, 2026-09-27).

DETERMINATIONS (the compare's class against the refreshed readiness state):
  A  ready and the outcomes confirm: confirm and pin              B  ready, the compare reads a split: evidence, hold
  C  split proposal at strong or partial: rehearse the split      D  limited split (outcomes alone): review queue
  E  held, the outcomes confirm: evidence, re-read
The apply rule is a column, never applied here: a C split would apply only when each part holds outline text from 2 or
more districts, the descriptions or the titles separate the same way, and the split's confidence is 85 or more
(Sam's Decision 2, pending). A pinned id is never unpinned; drift is listed per group.

THE SPLIT RULE (Sam's ruling of Dec 16 2026), recorded on every split as evidence.split_rule; split_route() is the one
function. A split goes through without review only when all three hold:
  outline_text_2_districts   every part has outline text (SLO or objective text from an outline) from 2 or more
                             districts; a district comes from the college identity crosswalk, never a college count
  second_source_agrees       a second source, the descriptions or the titles and course numbers, splits the same way
  confidence_85              the split's confidence (its lowest part) is 85 or more
Every other split, and any split backed only by program outcomes, goes to the Commons review queue, 6 at a time
(split_review_queue.json, the shape of a Commons batch). Nothing is routed anywhere by this file: the route is a
recorded reading of a dry run.

    python3 kb/_content_remint.py --batch 1 --dry-run           # the default; about 6 minutes
    python3 kb/_content_remint.py --check                       # exit 1 when the newest committed outputs are stale
    python3 kb/_content_remint.py --credit-weight-ai 0.6        # the partial-credit weight, a setting
    python3 kb/_content_remint.py --stdout                      # print the summary, write nothing

Standard library only; no model, no paid call, no network.
"""
from __future__ import annotations

import argparse
import datetime as dt
import glob
import importlib.util
import json
import os
import re
import statistics
import subprocess
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
if HERE not in sys.path:
    sys.path.insert(0, HERE)

OUT_ROOT = os.path.join("kb", "content_remint_out")
EVIDENCE = os.path.join("kb", "status", "remint_evidence.json")
# The approved splits (Sam, 2026-12-17, the ARCH M1107 three-way split): the ruling's words, written once. The build
# copies each entry onto its group in every output; nothing types it into an output by hand (COBIx on #4893).
APPROVED_SPLITS = os.path.join(OUT_ROOT, "approved_splits.json")
HANDOFF_IDS = os.path.join(OUT_ROOT, "handoff_batch1_ids.json")
SESSION = "S819"
SPEC = "COBIx, handoffs/20261215/remint/FOR_SKY.md on cobix/handoff-20261215-remint (commit d1d61c3)"

# ── The settings (every one is written into the plan) ──────────────────────────────────────────────────────────────
CREDIT_WEIGHT_AI = 0.75   # partial credit for an AI-checked source; a CLI setting until Sam rules (Courses' recommendation)
WEIGHTS = {"slo": 0.25, "objective": 0.20, "description": 0.20, "title_code": 0.10, "top_cip": 0.10,
           "units_hours": 0.05, "program_outcomes": 0.10}
SOURCES = ("description", "slo", "objective", "title_code", "top_cip", "units_hours", "program_outcomes", "human_ruling")
PRIMARY = ("description", "slo", "objective")     # the content sources
CORROBORATING = ("top_cip", "units_hours")        # Rule 7: last in line, never alone
CREDIT = {"human": 1.0, "ai_checked": None, "unchecked": 0.0}   # ai_checked takes the setting
MIN_INDEPENDENT_PAIRS = 2
STRONG = {"colleges": 5, "outline_districts": 5, "outline_share": 0.50, "description_share": 0.80}
DESC_MIN_CHARS = 60
LEGACY = re.compile(r"no public (catalog )?description|legacy", re.I)
OFF_PREFIX = "DANC "
OFF_TOPS = ("1001.00", "1008.00")
PENDING_SUBJECTS = ("KIN", "ART", "CHICANO")
APPLY_RULE = {"part_outline_districts": 2, "confidence": 85,
              "status": "the ruling of Dec 16 2026 settled it as the split rule (evidence.split_rule on every split); "
                        "this column is kept for the C and D rows and is applied nowhere"}
REVIEW_GROUP = 6
# The split rule (Sam's ruling of Dec 16 2026). The three conditions are named once, here; split_route() reads them.
SPLIT_RULE = {"ruling": "Dec 16 2026", "part_outline_districts": 2, "second_sources": ["description", "title_code"],
              "confidence": 85, "review_batch": REVIEW_GROUP,
              "conditions": ["outline_text_2_districts", "second_source_agrees", "confidence_85"],
              "words": "A split goes through without review only when every part has outline text from 2 or more "
                       "districts, a second source (description or title/code) splits the same way, and the confidence "
                       "is 85 or higher. Every other split, including any backed only by program outcomes, goes to "
                       "the Commons review queue 6 at a time."}
ACTIONS = {
    "A": "Confirm and pin as mapped: ready, and the outcomes confirm",
    "B": "Ready by the bar, but the compare reads a split: evidence only, held for review",
    "C": "Split proposal at strong or partial: the split is rehearsed, nothing is applied",
    "D": "Limited split, outcomes alone: evidence only, review queue",
    "E": "Held, and the outcomes confirm: evidence only, re-read",
}
ROLE_LEAD, ROLE_REVIEWER, ROLE_CURATION = "project lead", "reviewer", "curation pass"   # role words only: no person is named in any output


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


# ── Pure pieces (the tests call these on hand-built rows) ──────────────────────────────────────────────────────────

def has_description(text):
    t = (text or "").strip()
    return len(t) >= DESC_MIN_CHARS and not LEGACY.search(t)


def local_subject(code):
    m = re.match(r"^[A-Z&/]+", (code or "").upper().replace(" ", ""))
    return m.group(0) if m else ""


def is_strong(r):
    """r: {"colleges", "n", "enough", "enough_districts", "desc"} over an M-ID's eligible courses."""
    n = r["n"]
    return bool(n and r["colleges"] >= STRONG["colleges"] and r["enough_districts"] >= STRONG["outline_districts"]
                and r["enough"] >= STRONG["outline_share"] * n and r["desc"] >= STRONG["description_share"] * n)


def carve_out(mid, modal_top, raw_codes):
    """Why a Strong group is left out of batch 1, or None. raw_codes: every member's local code, eligible or not."""
    if mid.startswith(OFF_PREFIX) or modal_top in OFF_TOPS:
        return "off"
    if any(local_subject(c) in PENDING_SUBJECTS for c in raw_codes):
        return "pending_subject"
    return None


def determination(state, cls, level):
    """A to E from the readiness state ("ready" or anything else) and the compare's class and level."""
    if state == "ready" and cls == "Confirmed":
        return "A"
    if state == "ready":
        return "B"
    if cls == "Split" and level in ("strong", "partial"):
        return "C"
    if cls == "Split":
        return "D"
    return "E"


def _state(indep):
    return "ai_checked" if indep >= MIN_INDEPENDENT_PAIRS else "unchecked"


def text_source(members, has, sim, voice, receipt, same_source=None, link=0.30):
    """A cosine source over the members that hold a vector: the mean over independent pairs.
    has(m) -> bool; sim(a, b) -> cosine or None; same_source(a, b) -> True when two courses print one outline."""
    data = [m for m in members if has(m)]
    pairs = indep = linked = 0
    total = 0.0
    for i in range(len(data)):
        for j in range(i + 1, len(data)):
            a, b = data[i], data[j]
            pairs += 1
            if voice(a["college"]) == voice(b["college"]) or (same_source and same_source(a, b)):
                continue
            s = sim(a, b) or 0.0
            indep += 1
            total += s
            linked += s >= link
    out = {"score": round(total / indep, 4) if indep else None, "pairs": pairs, "independent_pairs": indep,
           "members_with_data": len(data), "districts": len({voice(m["college"]) for m in data}),
           "link_share": round(linked / indep, 4) if indep else None, "state": _state(indep),
           "receipt": receipt if data else None}
    return out


def title_code_source(members, voice, title_stems, level_key, receipt):
    """Titles and course numbers: the mean title stem overlap (Jaccard) and the share of pairs naming one level (the
    compare's level reader), over independent pairs; the score is their mean."""
    data = [(m, title_stems(m["title"]), level_key(m["title"])) for m in members if (m.get("title") or "").strip()]
    data = [d for d in data if d[1]]
    indep = same_level = 0
    overlap = 0.0
    for i in range(len(data)):
        for j in range(i + 1, len(data)):
            (a, sa, la), (b, sb, lb) = data[i], data[j]
            if voice(a["college"]) == voice(b["college"]):
                continue
            indep += 1
            overlap += len(sa & sb) / len(sa | sb)
            same_level += la == lb
    ov = round(overlap / indep, 4) if indep else None
    lv = round(same_level / indep, 4) if indep else None
    return {"score": round((ov + lv) / 2, 4) if indep else None, "title_overlap": ov, "level_agreement": lv,
            "independent_pairs": indep, "members_with_data": len(data),
            "districts": len({voice(d[0]["college"]) for d in data}), "state": _state(indep),
            "receipt": receipt if data else None}


def top_cip_source(members, voice, top_table, topcip, receipt):
    """The share of members on the modal TOP code, with the CIP codes the crosswalk gives it. Corroborates only."""
    data = [m for m in members if m.get("top")]
    tops = Counter(str(m["top"]) for m in data)
    if not tops:
        return {"score": None, "modal_top": None, "modal_cip": [], "share": None, "members_with_data": 0,
                "districts": 0, "state": "unchecked", "role": "corroborates only", "receipt": None}
    modal = sorted(tops.items(), key=lambda kv: (-kv[1], kv[0]))[0][0]
    share = round(tops[modal] / len(data), 4)
    districts = len({voice(m["college"]) for m in data})
    known = modal in top_table
    return {"score": share, "modal_top": modal, "modal_top_in_table": known,
            "modal_cip": [c[0] for c in (topcip.get(modal) or {}).get("c") or []], "share": share,
            "distinct_tops": len(tops), "members_with_data": len(data), "districts": districts,
            "state": "ai_checked" if districts >= 2 and known else "unchecked", "role": "corroborates only",
            "receipt": receipt}


def units_source(members, voice, receipt):
    """Units as a range, and the share within one unit of the median. Corroborates only; units never split an
    identity. Hours are not on file in the members file, so the source reads units alone."""
    data = [m for m in members if isinstance(m.get("units"), (int, float))]
    if not data:
        return {"score": None, "range": None, "share_within_1_unit": None, "members_with_data": 0, "districts": 0,
                "state": "unchecked", "role": "corroborates only", "receipt": None}
    units = sorted(float(m["units"]) for m in data)
    med = statistics.median(units)
    share = round(sum(1 for u in units if abs(u - med) <= 1.0) / len(units), 4)
    districts = len({voice(m["college"]) for m in data})
    return {"score": share, "range": [units[0], units[-1]], "share_within_1_unit": share,
            "members_with_data": len(data), "districts": districts,
            "state": "ai_checked" if districts >= 2 else "unchecked", "role": "corroborates only", "receipt": receipt}


def human_source(rulings):
    """rulings: [{"by_role", "at", "file", "line_or_id", "scope", "what"}]. Only a ruling on the grouping itself
    makes the state human; a person's rename, discipline or merge save is listed and sets nothing."""
    rulings = sorted(rulings or [], key=lambda r: (r.get("at") or "", r.get("file") or "", str(r.get("line_or_id"))))
    return {"state": "human" if any(r.get("scope") == "grouping" for r in rulings) else "none", "rulings": rulings}


def compose(sources, weights=None, credit_weight_ai=CREDIT_WEIGHT_AI):
    """The confidence block from the eight sources. Pure: the tests recompute it from a committed row."""
    weights = weights or WEIGHTS
    rule = ("human=1.0; ai-checked with receipt and passed check=credit_weight_ai; neither=0; TOP/CIP and units count "
            "only when a content source passed its check")
    if (sources.get("human_ruling") or {}).get("state") == "human":
        return {"value": 100.0, "composed_from": [{"source": "human_ruling", "credit": 1.0}],
                "credit_weight_ai": credit_weight_ai, "corroborators_counted": False, "rule": rule}
    with_data = [s for s in weights if (sources.get(s) or {}).get("score") is not None]
    content_ok = any(s in with_data and sources[s]["state"] in ("human", "ai_checked") for s in PRIMARY)
    use = [s for s in with_data if content_ok or s not in CORROBORATING]
    num = den = 0.0
    parts = []
    for s in use:
        st = sources[s]["state"]
        credit = credit_weight_ai if st == "ai_checked" else CREDIT[st]
        num += weights[s] * credit * sources[s]["score"]
        den += weights[s]
        parts.append({"source": s, "weight": weights[s], "credit": credit, "score": sources[s]["score"]})
    return {"value": round(100.0 * num / den, 1) if den else None, "composed_from": parts,
            "credit_weight_ai": credit_weight_ai, "corroborators_counted": bool(content_ok), "rule": rule}


def apply_rule(action, parts, second_signal, split_confidence):
    """(pass, why). Never applied in this file. A D row is never true; a row that proposes no split has none."""
    if action == "D":
        return False, ["a limited split rests on the outcomes alone: review queue, never applied"]
    if action != "C":
        return None, []
    why = []
    thin = [p["label"] for p in parts if p["evidence"]["counts"]["outline_districts"] < APPLY_RULE["part_outline_districts"]]
    if thin:
        why.append("%d of %d parts hold outline text from fewer than 2 districts" % (len(thin), len(parts)))
    if not second_signal:
        why.append("neither the descriptions nor the titles separate every pair of parts")
    if split_confidence is None or split_confidence < APPLY_RULE["confidence"]:
        why.append("the split's confidence is %s, under %d" % (
            "not scored" if split_confidence is None else ("%.1f" % split_confidence), APPLY_RULE["confidence"]))
    return (not why), why


def split_route(parts, second_sources, split_confidence, backed_by):
    """The split rule (Sam's ruling of Dec 16 2026): the route of one split and the conditions it met. Pure.
    parts: the split's parts, each with its evidence block. second_sources: which of description and title_code split
    the same way as the outlines. split_confidence: the lowest part's, or None. backed_by: the sources that set the
    parts apart (outline, description, title_code, program_outcomes).
    automatic only when all three conditions hold and the split is not backed by program outcomes alone."""
    need = SPLIT_RULE["part_outline_districts"]
    thin = [p["label"] for p in parts if p["evidence"]["counts"]["outline_districts"] < need]
    second = [s for s in SPLIT_RULE["second_sources"] if s in (second_sources or [])]
    plo_only = list(backed_by or []) == ["program_outcomes"]
    cond = {
        "outline_text_2_districts": {"held": len(parts) >= 2 and not thin, "parts": len(parts), "parts_below": thin,
                                     "fewest_districts": min((p["evidence"]["counts"]["outline_districts"] for p in parts), default=0)},
        "second_source_agrees": {"held": bool(second), "sources": second},
        "confidence_85": {"held": split_confidence is not None and split_confidence >= SPLIT_RULE["confidence"],
                          "value": split_confidence},
    }
    reason = []
    if len(parts) < 2:
        reason.append("only one part holds a counted course, so there is nothing to split")
    elif thin:
        reason.append("%d of %d parts hold outline text from fewer than %d districts" % (len(thin), len(parts), need))
    if not second:
        reason.append("neither the descriptions nor the titles and course numbers split the same way")
    if not cond["confidence_85"]["held"]:
        reason.append("the confidence is not scored" if split_confidence is None else
                      "the confidence is %.1f, under %d" % (split_confidence, SPLIT_RULE["confidence"]))
    if plo_only:
        reason.append("the split is backed only by program outcomes")
    if not backed_by:
        reason.append("no source sets the parts apart")
    auto = all(cond[k]["held"] for k in SPLIT_RULE["conditions"]) and not plo_only and bool(backed_by)
    return {"route": "automatic" if auto else "review", "ruling": SPLIT_RULE["ruling"], "conditions": cond,
            "conditions_held": [k for k in SPLIT_RULE["conditions"] if cond[k]["held"]],
            "backed_by": list(backed_by or []), "program_outcomes_only": plo_only, "reason": [] if auto else reason}


def split_rule_faults(row):
    """What is wrong with a split's recorded route: [] when it is whole and an automatic one holds all three
    conditions. Recomputed from the row's own parts, never trusted from the recorded flags. The tests use it."""
    if not row.get("parts"):
        return []
    mid = row.get("mid") or "?"
    sr = (row.get("evidence") or {}).get("split_rule")
    if not isinstance(sr, dict) or sr.get("route") not in ("automatic", "review"):
        return ["%s: a split with no route in its evidence block" % mid]
    out = []
    cond = sr.get("conditions") or {}
    for k in SPLIT_RULE["conditions"]:
        if not isinstance(cond.get(k), dict) or not isinstance(cond[k].get("held"), bool):
            out.append("%s: the route does not record %s" % (mid, k))
    if out:
        return out
    parts = row["parts"]
    districts = [((p.get("evidence") or {}).get("counts") or {}).get("outline_districts") or 0 for p in parts]
    confs = [((p.get("evidence") or {}).get("confidence") or {}).get("value") for p in parts]
    a = len(parts) >= 2 and all(d >= SPLIT_RULE["part_outline_districts"] for d in districts)
    c = all(v is not None for v in confs) and min(confs) >= SPLIT_RULE["confidence"]
    b = bool(set(cond["second_source_agrees"].get("sources") or []) & set(SPLIT_RULE["second_sources"]))
    for k, real in (("outline_text_2_districts", a), ("second_source_agrees", b), ("confidence_85", c)):
        if cond[k]["held"] != real:
            out.append("%s: %s is recorded %s and its parts say %s" % (mid, k, cond[k]["held"], real))
    if sr["route"] == "automatic":
        for k, real in (("outline_text_2_districts", a), ("second_source_agrees", b), ("confidence_85", c)):
            if not real:
                out.append("%s: marked automatic and misses %s" % (mid, k))
        if sr.get("program_outcomes_only") or list(sr.get("backed_by") or []) in ([], ["program_outcomes"]):
            out.append("%s: marked automatic and backed only by program outcomes" % mid)
    elif not sr.get("reason"):
        out.append("%s: sent to review with no reason" % mid)
    return out


def split_parts(eligible, groups, key_of):
    """Each eligible member in exactly one part. groups: the compare's outline groups as [[college, code], ...] lists.
    The largest part by eligible members keeps the id; a member with no outline text stays with it (a missing SLO
    counts against no one). Returns [(members, why)] with the kept part first."""
    by_key = {}
    for m in eligible:      # two member rows of one course (a college listing it twice) travel together
        by_key.setdefault(key_of(m["college"], m["code"]), []).append(m)
    placed, parts = set(), []
    for g in groups:
        got = []
        for college, code in g:
            k = key_of(college, code)
            if k in by_key and k not in placed:
                placed.add(k)
                got.extend(by_key[k])
        if got:
            parts.append(got)
    if not parts:
        return [(list(eligible), "no outline group holds an eligible member")]
    order = sorted(range(len(parts)), key=lambda i: (-len(parts[i]), i))
    kept = order[0]
    rest = [m for m in eligible if key_of(m["college"], m["code"]) not in placed]
    out = [(parts[kept] + rest, "the largest outline group; %d member%s with no outline text stay%s with it" % (
        len(rest), "" if len(rest) == 1 else "s", "s" if len(rest) == 1 else ""))]
    out += [(parts[i], "an outline group the compare set apart") for i in order[1:]]
    return out


def pin_drift(pinned, ready):
    if pinned and ready:
        return "pinned and ready: the pin stands"
    if ready:
        return "ready, not pinned: joins the pin at an apply"
    if pinned:
        return "pinned, not ready now: the pin stays and is questioned, never removed here"
    return "not pinned, not ready"


def missing_evidence(row):
    """What a plan or evidence row lacks: [] when its block, and every part's, is whole. The tests and --check use it."""
    out = []

    def one(where, ev):
        if not isinstance(ev, dict):
            return out.append("%s: no evidence block" % where)
        for k in ("counts", "sources", "confidence"):
            if not isinstance(ev.get(k), dict):
                out.append("%s: no %s" % (where, k))
        for s in SOURCES:
            src = (ev.get("sources") or {}).get(s)
            if not isinstance(src, dict):
                out.append("%s: no %s source" % (where, s))
            elif s != "human_ruling" and src.get("score") is not None:
                r = src.get("receipt")
                if not (isinstance(r, dict) and r.get("files") and r.get("id")):
                    out.append("%s: %s has a score and no receipt" % (where, s))
    one(row.get("mid") or "?", row.get("evidence"))
    for p in row.get("parts") or []:
        one("%s [%s]" % (row.get("mid"), p.get("label")), p.get("evidence"))
    if row.get("parts") and not isinstance((row.get("evidence") or {}).get("split_rule"), dict):
        out.append("%s: a split with no split rule in its evidence block" % row.get("mid"))
    return out


# ── Inputs ─────────────────────────────────────────────────────────────────────────────────────────────────────────

def file_commits(root, files):
    """file -> the short id of the last commit that changed it, from one git log; None where git cannot say."""
    want, out = set(files), {}
    try:
        proc = subprocess.run(["git", "-C", root, "log", "--format=@%h", "--name-only", "--"] + sorted(want),
                              capture_output=True, text=True, timeout=300)
    except (OSError, subprocess.SubprocessError):
        return {f: None for f in files}
    cur, dirs = None, {w for w in want if w.endswith("/")}
    for line in proc.stdout.splitlines():
        if line.startswith("@"):
            cur = line[1:]
        elif line and line in want and line not in out:
            out[line] = cur
        elif line and dirs:
            d = os.path.dirname(line) + "/"
            if d in dirs and d not in out:
                out[d] = cur
    return {f: out.get(f) for f in files}


def require_json(root, rel):
    """Read one committed input. A missing or unreadable file fails the run: it is not an empty result."""
    p = os.path.join(root, rel)
    if not os.path.isfile(p):
        raise SystemExit("missing input: %s" % rel)
    try:
        with open(p, encoding="utf-8") as f:
            return json.load(f)
    except ValueError as e:
        raise SystemExit("unreadable input: %s (%s)" % (rel, e))


def load_plos(root, cmp):
    """course key -> {"programs": {program id}, "lines": [PLO statements]} from the loaded program records: a course
    sits in a program when the record names its code (the outline index's own record_codes pattern). An unreadable
    record fails the run. Nothing is skipped and counted as zero."""
    out, bad = {}, []
    base = os.path.join(root, "kb", "program_requirements_college")
    for path in sorted(glob.glob(os.path.join(base, "*", "records", "*.json"))):
        try:
            with open(path, encoding="utf-8") as f:
                d = json.load(f) or {}
        except ValueError:
            bad.append(os.path.relpath(path, root).replace(os.sep, "/"))
            continue
        rec = d.get("record") or {}
        plos = [" ".join(str(x).split()) for x in ((rec.get("program") or {}).get("outcomes") or []) if str(x).strip()]
        college = d.get("college")
        if not college:
            continue
        pid = "%s/%s" % (os.path.basename(os.path.dirname(os.path.dirname(path))), d.get("control_number"))
        for raw in set(re.findall(r'"(?:code|course_code|course)"\s*:\s*"([^"]+)"', json.dumps(rec))):
            k = cmp.course_key(college, raw)
            if not k:
                continue
            e = out.setdefault(k, {"programs": set(), "lines": [], "files": set()})
            e["programs"].add(pid)
            if plos:
                # The receipt names the college's records folder, not each record: 7,500 record files in the
                # files table put the plan over the repo's 5 MB file limit.
                e["files"].add(os.path.relpath(os.path.dirname(path), root).replace(os.sep, "/") + "/")
                e.setdefault("records", set()).add(pid)
                e["lines"].extend(x for x in plos if x not in e["lines"])
    if bad:
        raise SystemExit("unreadable program records (%d); nothing was counted: %s"
                         % (len(bad), ", ".join(bad[:8])))
    return out


def load_rulings(root, ac):
    """M-ID -> [ruling]. A person's saves on the card (kb/coci_curation.json), the keep and move rulings
    (kb/ccr_procedures.json) and the ruled splits of the mapped remint (kb/mapped_remint_out/*/plan.json). Stored ids
    resolve through kb/alias_chain.py: the curation overlay is re-keyed at every apply, so no map is pending for it;
    a remint plan's ids pass the maps registered after its own."""
    out = defaultdict(list)

    cur = (require_json(root, "kb/coci_curation.json") or {}).get("curations") or {}
    for cid, v in cur.items():
        if not isinstance(v, dict) or not v.get("reviewed_by") or str(v["reviewed_by"]).endswith("@bot"):
            continue
        at = str(v.get("reviewed_at") or "")[:10]
        base = {"by_role": ROLE_REVIEWER, "at": at, "file": "kb/coci_curation.json", "line_or_id": cid}
        if v.get("merge_into"):
            out[v["merge_into"]].append(dict(base, scope="merge", what="a person folded %s into this course" % cid))
        if v.get("merge_dismissed"):
            out[cid].append(dict(base, scope="merge_dismissed", what="a person dismissed a proposed merge"))
        if v.get("discipline"):
            out[cid].append(dict(base, scope="discipline", what="a person set or confirmed the discipline"))
        if v.get("unified_title"):
            out[cid].append(dict(base, scope="title", what="a person set the title"))
    for i, rq in enumerate((require_json(root, "kb/ccr_procedures.json") or {}).get("requests") or []):
        if rq.get("mid"):
            out[rq["mid"]].append({"by_role": ROLE_LEAD, "at": str(rq.get("ruled_on") or ""), "scope": "discipline",
                                   "file": "kb/ccr_procedures.json", "line_or_id": "requests[%d]" % i,
                                   "what": "a %s ruling on the discipline" % rq.get("ruling")})
    for path in sorted(glob.glob(os.path.join(root, "kb", "mapped_remint_out", "*", "plan.json"))):
        rel = os.path.relpath(path, root).replace(os.sep, "/")
        amap = os.path.join(os.path.dirname(rel), "alias_map.json")
        later = ac.load_maps(ac.ALIAS_MAPS[ac.ALIAS_MAPS.index(amap) + 1:]) if amap in ac.ALIAS_MAPS else []
        with open(path, encoding="utf-8") as f:
            plan = json.load(f)
        at = os.path.basename(os.path.dirname(path))
        # The plan's own lists of its parts: allocation names each minted part's id, kept_update the part that keeps
        # the id. No alias-map value is unwrapped here; ids pass kb/alias_chain.py's resolve_id.
        named = [(k.rsplit(" [", 1)[0], k.rsplit(" [", 1)[1].rstrip("]"), v.get("new_id"), "allocation[%s]" % k)
                 for k, v in (plan.get("allocation") or {}).items() if " [" in k]
        named += [(old, v.get("part"), old, "kept_update[%s]" % old) for old, v in (plan.get("kept_update") or {}).items()]
        for old, part, new, where in named:
            if new:
                out[ac.resolve_id(new, later)].append(
                    {"by_role": ROLE_LEAD, "at": at, "scope": "grouping", "file": rel, "line_or_id": where,
                     "what": "the %s part of the ruled split of %s" % (part, old)})
    for cid, rows in load_live_disciplines(root, ac).items():
        out[cid].extend(rows)
    return out


LIVE_DISCIPLINES = "kb/content_remint_out/*/live_disciplines_read.txt"


def load_live_disciplines(root, ac):
    """M-ID -> [ruling] from the newest committed live read of kb_curation's discipline and cross-list rows
    (`course_id|d or c|value|reviewer|MMDDTHHMM`, written at build time by the apply's fresh read, Rule 10). The
    read's ids are live keys of its own date, so they pass the maps registered after that date through
    kb/alias_chain.py. A lead-cleared row (a ruling cohort, or the 2026-12-18 discipline gate) reads as the project
    lead's; another bot's row reads as a curation pass. Role words only."""
    paths = sorted(glob.glob(os.path.join(root, LIVE_DISCIPLINES)))
    if not paths:
        return {}
    path = paths[-1]
    rel = os.path.relpath(path, root).replace(os.sep, "/")
    at = os.path.basename(os.path.dirname(path))
    later = ac.load_maps([m for m in ac.ALIAS_MAPS if _map_date(m) > at])
    out = defaultdict(list)
    with open(path, encoding="utf-8") as f:
        for i, line in enumerate(f, 1):
            bits = line.rstrip("\n").split("|")
            if len(bits) != 5 or bits[1] not in ("d", "c"):
                continue
            cid, kind, value, who, when = bits
            lead = who.startswith("sam-rulings") or who == "cobix"
            out[ac.resolve_id(cid, later)].append(
                {"by_role": ROLE_LEAD if lead else ROLE_CURATION, "at": at, "scope": "discipline", "file": rel,
                 "line_or_id": "line %d" % i,
                 "what": ("the discipline is %s" if kind == "d" else "cross-listed with %s") % value})
    return dict(out)


def _map_date(path):
    m = re.search(r"(\d{4}-\d{2}-\d{2})", path)
    return m.group(1) if m else ""


def era_guard(ac, compare_date):
    """The compare's keys are current-era ids as of its date. Every map registered after that date is pending for
    them and is applied before they meet the live set (resolve_compare); none is skipped in silence (Rule 7, ruling
    8). The pending maps must be a chronological suffix of the chain, or the compare's era is unknowable.
    Returns (last map, pending map paths)."""
    chain = list(ac.ALIAS_MAPS)
    if not compare_date:
        return chain[-1], []
    pending = [p for p in chain if _map_date(p) > compare_date]
    if pending and chain[len(chain) - len(pending):] != pending:
        raise SystemExit("ERA FAIL: the maps newer than the compare of %s are not a suffix of kb/alias_chain.py's "
                         "chain: %s" % (compare_date, pending))
    return chain[-1], pending


def resolve_compare(ac, compare, pending):
    """Re-key the compare's `mids` (and each merge_with mid) through the maps newer than the compare, with
    kb/alias_chain.py's one resolver. Two ids landing on one is a stop, never a silent overwrite.
    Returns the moves as [(old, new)]."""
    if not pending:
        return []
    maps = ac.load_maps(pending)
    mids, moves, out = compare.get("mids") or {}, [], {}
    for k, rec in mids.items():
        new = ac.resolve_id(k, maps)
        if new in out:
            raise SystemExit("ERA FAIL: %s and another compare id both resolve to %s" % (k, new))
        if new != k:
            moves.append((k, new))
        for mw in (rec.get("merge_with") or []) if isinstance(rec, dict) else []:
            if isinstance(mw, dict) and mw.get("mid"):
                mw["mid"] = ac.resolve_id(mw["mid"], maps)
        out[new] = rec
    compare["mids"] = out
    return moves


# ── The build ──────────────────────────────────────────────────────────────────────────────────────────────────────

class Ctx:
    """Everything the evidence builder reads, loaded once."""


def load_ctx(root=ROOT, reads="stacked"):
    c = Ctx()
    c.root = root
    c.mmr = mmr = _load("_mid_mapped_readiness", "_mid_mapped_readiness.py")
    c.cmp = cmp = mmr._compare_module()
    mmr.LINK = cmp.LINK
    import alias_chain as ac
    c.ac = ac
    c.compare_path, c.compare = mmr.newest_compare(root)
    if not c.compare:
        raise SystemExit("no kb/status/mid_outcomes_compare_<date>.json(.gz) to read")
    c.era, pending = era_guard(ac, c.compare.get("date"))
    c.compare_moves = resolve_compare(ac, c.compare, pending)
    c.members, c.members_at = cmp.load_members(root)
    raw = cmp.load_js(os.path.join(root, "unified_courses_members.js"))
    c.raw_codes = {mid: [r.get("n") or "" for r in rows] for mid, rows in (raw.get("members") or {}).items()}
    districts, c.crosswalk = cmp.load_districts(root)
    c.voice = cmp.voice_of(districts)
    c.elig = mmr.load_eligibility(cmp, root)
    c.index = cmp.load_index(root)
    c.reads = reads
    c.paths = {}
    rows, c.hosts = cmp.outcome_rows_from_files(root, stack_new_only=(reads == "stacked"), paths_out=c.paths)
    c.rows_n = len(rows)
    # Which read file a course's rows of one kind came from: the slice of its run that names its code.
    run_files, codes_in = defaultdict(list), {}
    for host, paths in c.paths.items():
        for p in paths:
            with open(p, encoding="utf-8") as f:
                d = json.load(f)
            rel = os.path.relpath(p, root).replace(os.sep, "/")
            run_files[str(d.get("run"))].append(rel)
            codes_in[rel] = {r.get("code") for r in d.get("rows") or [] if isinstance(r, dict)}
    c.read_file = {}
    for r in rows:
        k = cmp.course_key(r.get("college"), r.get("course_code"))
        if not k:
            continue
        cands = run_files.get(str(r.get("read_run"))) or []
        hit = [p for p in cands if r.get("course_code") in codes_in[p]] or cands
        c.read_file.setdefault((k, r.get("kind") or "slo"), set()).update(hit)
    c.courses, _ = cmp.build_courses(rows)
    c.posted_sims = None
    if reads == "stacked":
        # The same rule on the loader's posted reads alone, to say how far the refresh moved the batch.
        posted, _hosts = cmp.outcome_rows_from_files(root)
        c.posted_rows_n = len(posted)
        pc, _ = cmp.build_courses(posted)
        del posted
        c.posted_sims = mmr.Sims(cmp, pc)
        del pc
    by_kind = {"slo": [], "objective": []}
    for r in rows:
        by_kind.setdefault(r.get("kind") or "slo", []).append(r)
    del rows
    c.sims = mmr.Sims(cmp, c.courses)
    c.kind = {}
    for kind in ("slo", "objective"):
        courses, _ = cmp.build_courses(by_kind[kind])
        c.kind[kind] = mmr.Sims(cmp, courses)
        c.kind[kind].any = {k for k, v in courses.items() if v["lines"]}
    del by_kind
    c.plos = load_plos(root, cmp)
    c.plo_space = cmp.Space({k: [t for x in v["lines"] for t in cmp.stems_of(cmp.strip_lead(x))]
                             for k, v in c.plos.items() if v["lines"]})
    desc_docs = {}
    for mid, ms in c.members.items():
        if not mmr.is_mid(mid):
            continue
        for i, m in enumerate(ms):
            toks = cmp.stems_of(cmp.DESC_NOISE.sub(" ", m.get("desc") or ""))
            if len(toks) >= cmp.MIN_LEX:
                desc_docs[("d", mid, i)] = toks
    c.desc_space = cmp.Space(desc_docs)
    del desc_docs
    with open(os.path.join(root, "kb", "reference", "top_categories.json"), encoding="utf-8") as f:
        c.top_table = json.load(f).get("codes") or {}
    cip = os.path.join(root, "cip_crosswalk_data.js")
    c.topcip = (cmp.load_js(cip).get("topcip") or {}) if os.path.exists(cip) else {}
    c.rulings = load_rulings(root, ac)
    c.pins_doc = _read_json(root, "kb/reference/mapped_mids.json") or {}
    through = c.pins_doc.get("_ids_current_through")
    later = ac.load_maps(ac.ALIAS_MAPS[ac.ALIAS_MAPS.index(through) + 1:]) if through in ac.ALIAS_MAPS else []
    c.pinned = {ac.resolve_id(m["id"], later) for m in c.pins_doc.get("mids") or [] if isinstance(m, dict) and m.get("id")}
    c.readiness_file = require_json(root, "kb/status/mapped_remint_readiness.json")
    return c


def _read_json(root, rel):
    p = os.path.join(root, rel)
    if not os.path.exists(p):
        return None
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def sample(c, mid, eligible):
    """The batch rule's reading of one M-ID's eligible courses, with the modal TOP."""
    cmp, voice = c.cmp, c.voice
    cols, dists, enough_d = set(), set(), set()
    desc = enough = 0
    tops = Counter()
    for m in eligible:
        cols.add(cmp.norm_college(m["college"]))
        dists.add(voice(m["college"]))
        desc += has_description(m.get("desc"))
        if c.sims.has(cmp.course_key(m["college"], m["code"])):
            enough += 1
            enough_d.add(voice(m["college"]))
        if m.get("top"):
            tops[str(m["top"])] += 1
    return {"mid": mid, "n": len(eligible), "colleges": len(cols), "districts": len(dists), "desc": desc,
            "enough": enough, "enough_districts": len(enough_d),
            "top": tops.most_common(1)[0][0] if tops else ""}


def batch_one(c, sims=None):
    """(batch ids, off ids, pending ids, {mid: sample}) from the rule. sims: another reading of which courses hold
    outline text (the loader's posted reads), to count the batch as the list of Dec 15 counted it."""
    batch, off, pend, rows = [], [], [], {}
    if sims is not None:
        c = _With(c, sims)
    for mid, rs in c.members.items():
        if not c.mmr.is_mid(mid):
            continue
        e = c.mmr.eligible_rows(rs, c.elig, c.cmp.course_key)
        if not e:
            continue
        r = sample(c, mid, e)
        if not is_strong(r):
            continue
        rows[mid] = r
        why = carve_out(mid, r["top"], c.raw_codes.get(mid) or [])
        (off if why == "off" else pend if why == "pending_subject" else batch).append(mid)
    return sorted(batch), sorted(off), sorted(pend), rows


class _With:
    """A Ctx read with another Sims."""

    def __init__(self, c, sims):
        self.__dict__.update(c.__dict__)
        self.sims = sims


class Files:
    """The plan's files table: a receipt names its files by index."""

    def __init__(self):
        self.order, self.at = [], {}

    def idx(self, files):
        out = []
        for f in sorted(set(files)):
            if f not in self.at:
                self.at[f] = len(self.order)
                self.order.append(f)
            out.append(self.at[f])
        return sorted(out)

    def table(self, root):
        commits = file_commits(root, self.order)
        return [{"file": f, "commit": commits.get(f)} for f in self.order]


def evidence(c, files, mid, members, all_members=None, human=None):
    """The evidence block for one set of an M-ID's eligible members (the whole group, or one split part)."""
    cmp, voice = c.cmp, c.voice
    for m in members:
        m.setdefault("key", cmp.course_key(m["college"], m["code"]))
    keys = [m["key"] for m in members]

    def rec(fs, what):
        return {"files": files.idx(fs), "id": what}
    slo, obj = c.kind["slo"], c.kind["objective"]
    n_desc = [has_description(m.get("desc")) for m in members]
    n_slo = [k in slo.any for k in keys]
    n_obj = [k in obj.any for k in keys]
    outl = [m for m in members if c.sims.has(m["key"])]
    counts = {"members": all_members if all_members is not None else len(members), "eligible": len(members),
              "colleges": len({cmp.norm_college(m["college"]) for m in members}),
              "districts": len({voice(m["college"]) for m in members}),
              "with_description": sum(n_desc), "with_slo": sum(n_slo), "with_objectives": sum(n_obj),
              "with_all_three": sum(1 for a, b, d in zip(n_desc, n_slo, n_obj) if a and b and d),
              "with_outline_text": len(outl), "outline_districts": len({voice(m["college"]) for m in outl}),
              "in_programs": sum(1 for k in keys if k in c.plos),
              "with_plo": sum(1 for k in keys if k in c.plo_space.vec)}

    def kind_source(sims, kind):
        fs = [f for m in members if sims.has(m["key"]) for f in c.read_file.get((m["key"], kind), ())]
        return text_source(members, lambda m: sims.has(m["key"]), lambda a, b: sims(a["key"], b["key"]), voice,
                           rec(fs, "%s: course_outcomes rows of kind %s" % (mid, kind)),
                           same_source=lambda a, b: bool(sims.source(a["key"]) and sims.source(a["key"]) == sims.source(b["key"])),
                           link=cmp.LINK)
    ds = c.desc_space
    sources = {
        "description": text_source(members, lambda m: ("d", mid, m["i"]) in ds.vec,
                                   lambda a, b: ds.sim(("d", mid, a["i"]), ("d", mid, b["i"])), voice,
                                   rec(["unified_courses_member_desc.js"], "desc[%s]" % mid), link=cmp.DESC_LINK),
        "slo": kind_source(slo, "slo"),
        "objective": kind_source(obj, "objective"),
        "title_code": title_code_source(members, voice, cmp.title_stems,
                                        lambda t: (cmp.level_of(t), bool(set(re.sub(r"[^a-z0-9 ]", " ", str(t or "").lower()).split()) & cmp.LAB)),
                                        rec(["unified_courses_members.js"], "members[%s]" % mid)),
        "top_cip": top_cip_source(members, voice, c.top_table, c.topcip,
                                  rec(["unified_courses_members.js", "kb/reference/top_categories.json", "cip_crosswalk_data.js"],
                                      "members[%s].p; topcip" % mid)),
        "units_hours": units_source(members, voice, rec(["unified_courses_members.js"], "members[%s].u" % mid)),
    }
    plo = text_source(members, lambda m: m["key"] in c.plo_space.vec,
                      lambda a, b: c.plo_space.sim(a["key"], b["key"]), voice,
                      rec([f for m in members for f in (c.plos.get(m["key"]) or {}).get("files", ())],
                          "%s: record.program.outcomes of the records naming its courses" % mid), link=cmp.LINK)
    plo["programs"] = len({p for m in members for p in (c.plos.get(m["key"]) or {}).get("programs", ())})
    if plo.get("receipt"):
        plo["receipt"]["records"] = len({p for m in members for p in (c.plos.get(m["key"]) or {}).get("records", ())})
    sources["program_outcomes"] = plo
    sources["human_ruling"] = human_source(human)
    return {"counts": counts, "sources": sources, "confidence": compose(sources, WEIGHTS, c.credit_weight_ai)}


def refreshed_states(c):
    """The readiness method (kb/_mid_mapped_readiness.py classify, unchanged) over the refreshed reads."""
    resolved = c.cmp.resolve_named(list(c.mmr.PENDING_SPLITS))
    pending_ids = {now: stored for stored, now in resolved.items()}
    scored = c.mmr.classify(c.members, c.compare.get("mids") or {}, c.cmp.course_key, c.cmp.norm_college, c.voice,
                            c.sims, pending_ids, c.elig)
    return scored


def reach_of(rec):
    """Student reach, the compare's exhibit reach: earning colleges of the credit-by-exam titles that take their name
    from this M-ID, plus the held exhibit titles named from it."""
    return (sum(int(x[2] or 0) for x in rec.get("cbe_titled_from_mid") or [])
            + sum(len(x.get("exhibits") or []) for x in rec.get("exhibit_reach") or []))


def real_allocator(root):
    """The re-mints' Allocator over every id in use: the catalog, the stand-alone cards, the curation overlay, the
    members file, the lookup's identity column, every id a registered alias map names, and the reservations."""
    mr = _load("_mapped_remint", "_mapped_remint.py")
    docs, _joins, lookup, members_js, _folds = mr.load_inputs(root)
    real = (set(docs["courses"]["courses"]) | set(docs["singletons"]["courses"]) | set(docs["curation"]["curations"])
            | set((members_js or {}).get("members") or {})
            | {r[10] for r in (lookup or {}).get("rows") or [] if len(r) > 10 and r[10]})
    return mr.rec.Allocator(real | set(mr.er.ever_minted_ids()), mr.rec.load_id_reservations())


def rehearse_ids(c, rows):
    """New ids for the parts of every C row that do not keep the id: the re-mints' Allocator over every used key, in
    memory. Nothing is reserved or written; an apply allocates again."""
    alloc = getattr(c, "allocator", None) or real_allocator(c.root)
    for row in rows:
        if row["action"] != "C":
            continue
        prefix = row["mid"].split(" ")[0]
        for p in row["parts"]:
            if p["keeps_id"]:
                p["rehearsal_id"], p["how"] = row["mid"], "keeps the id"
                continue
            try:
                p["rehearsal_id"], p["how"] = alloc.place(row["mid"], prefix, prefer_keep=False,
                                                          reason="%s [%s] (content remint rehearsal)" % (row["mid"], p["label"]))
            except ValueError as e:
                p["rehearsal_id"], p["how"] = None, "not allocated: %s" % e
    return rows


def build(root=ROOT, date=None, credit_weight_ai=CREDIT_WEIGHT_AI, reads="stacked", ctx=None):
    """(plan, evidence_doc, rehearsal, queue, report_md). ctx: a loaded Ctx (the tests pass a fixture's)."""
    c = ctx or load_ctx(root, reads)
    c.credit_weight_ai = credit_weight_ai
    cmp, mmr, voice = c.cmp, c.mmr, c.voice
    date = date or dt.date.today().isoformat()
    # Batch 1 is the list Sam named: the rule on the reads the list was counted on (the loader's posted reads). Every
    # group in it is scored on the refreshed reads; the groups the refresh would add are named, not added.
    by_posted = getattr(c, "posted_sims", None) is not None
    batch, off, pend, samples = batch_one(c, c.posted_sims) if by_posted else batch_one(c)
    scored = refreshed_states(c)
    cmids = c.compare.get("mids") or {}
    file_state = {}
    for m in c.readiness_file.get("ready_ids") or []:
        file_state[m] = "ready"
    for h, ids in (c.readiness_file.get("held_ids") or {}).items():
        for m in ids:
            file_state[m] = "held: " + h
    files = Files()
    rows = []
    for mid in batch:
        all_rows = c.members[mid]
        eligible = mmr.eligible_rows([dict(m, i=i) for i, m in enumerate(all_rows)], c.elig, cmp.course_key)
        rec = cmids.get(mid) or {}
        sc = scored.get(mid) or {}
        state = "ready" if sc.get("state") == "ready" else (
            "held: " + sc["hold"] if sc.get("state") == "held" else sc.get("state") or "not scored")
        action = determination(state, rec.get("cls"), rec.get("level"))
        human = c.rulings.get(mid) or []
        ev = evidence(c, files, mid, eligible, all_members=len(all_rows), human=human)
        text = [r for r in mmr._rows(rec.get("members_with_text")) if len(r) > 5 and r[5]]
        mine = {m["key"] for m in eligible}
        unread = [r[0] for r in text if cmp.course_key(r[0], r[1]) in mine and not c.sims.has(cmp.course_key(r[0], r[1]))]
        row = {"mid": mid, "title": rec.get("title") or (c.index.get(mid) or {}).get("title") or "",
               "action": action, "action_words": ACTIONS[action], "state": state,
               "state_in_readiness_file": file_state.get(mid, "not in the file's ready or held lists"),
               "compare": {"cls": rec.get("cls"), "level": rec.get("level"), "why": rec.get("why")},
               "pinned": mid in c.pinned, "pin_drift": pin_drift(mid in c.pinned, state == "ready"),
               "reach": reach_of(rec), "outlines_not_in_committed_reads": len(unread),
               "_unread_colleges": unread,
               "evidence": ev, "confidence": ev["confidence"]["value"], "parts": [], "apply_rule_pass": None,
               "apply_rule_why": []}
        if action in ("B", "C", "D") and rec.get("cls") == "Split":
            groups = [g.get("members") or [] for g in mmr._rows(rec.get("groups"))]
            for n, (ms, why) in enumerate(split_parts(eligible, groups, cmp.course_key)):
                titles = Counter(cmp.nice_title(m["title"]) for m in ms if m.get("title"))
                pev = evidence(c, files, mid, ms, human=[])
                row["parts"].append({"label": "part %d" % (n + 1), "keeps_id": n == 0, "why": why,
                                     "title": sorted(titles.items(), key=lambda kv: (-kv[1], kv[0]))[0][0] if titles else "",
                                     "members": [[m["college"], m["code"]] for m in ms], "evidence": pev,
                                     "confidence": pev["confidence"]["value"]})
            cross = rec.get("cross") or []
            second_sources = [s for s, k in (("description", "desc_disagrees"), ("title_code", "titles_differ"))
                              if cross and all(x.get(k) for x in cross)]
            second = bool(second_sources)
            vals = [p["confidence"] for p in row["parts"]]
            row["split_confidence"] = None if any(v is None for v in vals) or not vals else min(vals)
            row["second_signal_separates"] = second
            # What sets the parts apart. The parts are the compare's outline groups, so the outlines back a split
            # whose every part holds outline text; program outcomes back it only where every part holds them.
            pc = [p["evidence"]["counts"] for p in row["parts"]]
            backed = (["outline"] if all(n["with_outline_text"] for n in pc) else []) + second_sources
            if len(pc) >= 2 and all(n["with_plo"] for n in pc):
                backed.append("program_outcomes")
            ev["split_rule"] = split_route(row["parts"], second_sources, row["split_confidence"], backed)
            row["route"] = ev["split_rule"]["route"]
            row["apply_rule_pass"], row["apply_rule_why"] = apply_rule(action, row["parts"], second, row["split_confidence"])
        elif action == "D":
            row["apply_rule_pass"], row["apply_rule_why"] = apply_rule("D", [], False, None)
        rows.append(row)
    if any(r["action"] == "C" for r in rows):
        rehearse_ids(c, rows)
    approved = load_approved_splits(c.root)
    for r in rows:
        if r["mid"] in approved:
            r["approved_split"] = {k: v for k, v in approved[r["mid"]].items() if k != "report_md"}
            if approved[r["mid"]].get("route") == "cleared":
                # A split cleared outside the split rule (the 2026-12-18 discipline gate) leaves the review queue;
                # its evidence keeps the rule's own verdict beside it.
                r["route"] = "cleared"
    unread_by = Counter(x for r in rows for x in r.pop("_unread_colleges"))
    by_action = Counter(r["action"] for r in rows)
    handoff = _read_json(c.root, HANDOFF_IDS.replace(os.sep, "/")) or {}
    hand = set(handoff.get("batch1") or [])
    refreshed = None
    if by_posted:
        rb, roff, rpend, _ = batch_one(c)
        refreshed = {"strong": len(rb) + len(roff) + len(rpend), "off": len(roff), "pending_subject": len(rpend),
                     "batch": len(rb), "courses_with_outline_text": len(c.sims.space.vec),
                     "would_join": sorted(set(rb) - set(batch)), "would_leave": sorted(set(batch) - set(rb))}
    by_file = Counter(determination(file_state.get(r["mid"], "not scored"), r["compare"]["cls"], r["compare"]["level"])
                      for r in rows)
    pool_unread = sum(r.get("outlines_not_in_pairs", 0) for r in scored.values())
    conf = sorted(r["confidence"] for r in rows if r["confidence"] is not None)
    plan = {
        "_about": ("The content remint, batch 1: a DRY RUN (kb/_content_remint.py, %s; %s). Nothing is applied: no "
                   "M-ID, alias map, forwarding row, catalog record or table is written, and a rehearsal id is "
                   "reserved nowhere. Each group carries its evidence block; a receipt's files index the files "
                   "table. No person is named: by_role holds a role word." % (SESSION, SPEC))
                  + approved_about(rows),
        "date": date, "dry_run": True, "applied": False, "batch": 1,
        "inputs": {"members_generated_at": c.members_at, "compare": c.compare_path, "compare_date": c.compare.get("date"),
                   "alias_chain_through": c.era, "compare_ids_resolved": [list(m) for m in getattr(c, "compare_moves", [])],
                   "districts_from": c.crosswalk,
                   "reads": {"mode": c.reads, "hosts": len(c.hosts), "rows": c.rows_n,
                             "courses_with_outline_text": len(c.sims.space.vec)}},
        "settings": {"credit_weight_ai": credit_weight_ai, "weights": dict(WEIGHTS), "content_sources": list(PRIMARY),
                     "corroborating_sources": list(CORROBORATING), "min_independent_pairs": MIN_INDEPENDENT_PAIRS,
                     "strong_tier": dict(STRONG), "description_min_chars": DESC_MIN_CHARS, "apply_rule": dict(APPLY_RULE),
                     "split_rule": dict(SPLIT_RULE),
                     "formula": "confidence = 100 x sum(weight x credit x score) / sum(weight over sources with data); "
                                "credit: human 1.0, ai_checked credit_weight_ai, unchecked 0; a person's ruling on the "
                                "grouping sets 100; top_cip and units_hours count only when a content source passed its check"},
        "batch_rule": {"strong": len(batch) + len(off) + len(pend), "off": len(off), "pending_subject": len(pend),
                       "batch": len(batch), "eligible_courses": sum(samples[m]["n"] for m in batch),
                       "off_ids": off, "pending_subject_ids": pend,
                       "handoff_list": {"file": HANDOFF_IDS.replace(os.sep, "/") if hand else None, "count": len(hand),
                                        "in_list_not_in_batch": sorted(hand - set(batch)),
                                        "in_batch_not_in_list": sorted(set(batch) - hand)},
                       "membership_from": "the loader's posted reads, as the list of Dec 15 was counted" if by_posted
                                          else "the reads this run scored",
                       "courses_with_outline_text": len((c.posted_sims if by_posted else c.sims).space.vec),
                       "on_refreshed_reads": refreshed},
        "outlines": {"pool": len(scored),
                     "pool_outlines_not_in_pairs": pool_unread,
                     "pool_outlines_not_in_pairs_in_readiness_file": c.readiness_file.get("outlines_not_in_pairs"),
                     "batch_members_without_a_committed_read": sum(r["outlines_not_in_committed_reads"] for r in rows),
                     "not_in_committed_reads_by_college": dict(sorted(unread_by.items()))},
        "counts": {"groups": len(rows), "by_action": {a: by_action.get(a, 0) for a in ACTIONS},
                   "by_action_on_readiness_file_states": {a: by_file.get(a, 0) for a in ACTIONS},
                   "pinned": sum(r["pinned"] for r in rows), "ready": sum(r["state"] == "ready" for r in rows),
                   "apply_rule_pass": sum(1 for r in rows if r["apply_rule_pass"] is True),
                   "splits": split_counts(rows),
                   "human_ruling_on_grouping": sum(1 for r in rows if r["evidence"]["sources"]["human_ruling"]["state"] == "human"),
                   "confidence": {"min": conf[0] if conf else None, "median": statistics.median(conf) if conf else None,
                                  "max": conf[-1] if conf else None, "at_85_or_more": sum(v >= 85 for v in conf),
                                  "not_scored": sum(1 for r in rows if r["confidence"] is None)}},
        "files": files.table(c.root),
        "groups": {r["mid"]: r for r in rows},
    }
    ev_doc = {
        "_about": ("The evidence behind each content remint determination, per source (Sam, Dec 15 2026, 4:22 PM PT). A "
                   "DRY RUN of %s: nothing is applied. Written by kb/_content_remint.py; the course card's Evidence "
                   "fold reads it. A receipt's files index the files table; by_role holds a role word, never a name."
                   % date),
        "date": date, "dry_run": True, "settings": plan["settings"], "files": plan["files"],
        "source_order": list(SOURCES),
        "mids": {r["mid"]: {"title": r["title"], "action": r["action"], "action_words": r["action_words"],
                            "state": r["state"], "pin_drift": r["pin_drift"], "evidence": r["evidence"],
                            "apply_rule_pass": r["apply_rule_pass"],
                            "parts": [{"label": p["label"], "title": p["title"], "keeps_id": p["keeps_id"],
                                       "courses": len(p["members"]), "evidence": p["evidence"]} for p in r["parts"]],
                            **with_approved(r)}
                 for r in rows},
    }
    rehearsal = {"_about": "The split of every C row, rehearsed in memory. A rehearsal id is reserved nowhere and no "
                           "record is written; an apply allocates again.",
                 "date": date, "dry_run": True,
                 "splits": {r["mid"]: {"title": r["title"], "eligible": r["evidence"]["counts"]["eligible"],
                                       "split_confidence": r.get("split_confidence"),
                                       "apply_rule_pass": r["apply_rule_pass"], "apply_rule_why": r["apply_rule_why"],
                                       "parts": [{k: p.get(k) for k in ("label", "keeps_id", "rehearsal_id", "how", "why",
                                                                         "title", "members", "confidence")}
                                                 for p in r["parts"]]}
                            for r in rows if r["action"] == "C"}}
    held = sorted((r for r in rows if r["action"] in ("B", "D", "E")),
                  key=lambda r: (-r["reach"], -r["evidence"]["counts"]["eligible"], r["mid"]))
    queue = {"_about": "B, D and E rows for a person, %d at a time, most student reach first (the compare's exhibit "
                       "reach), then most eligible courses." % REVIEW_GROUP,
             "date": date, "dry_run": True, "rows": len(held),
             "groups": [[{"mid": r["mid"], "title": r["title"], "action": r["action"], "reach": r["reach"],
                          "eligible": r["evidence"]["counts"]["eligible"], "confidence": r["confidence"],
                          "why": r["compare"]["why"], **with_approved(r)} for r in held[i:i + REVIEW_GROUP]]
                        for i in range(0, len(held), REVIEW_GROUP)]}
    return plan, ev_doc, rehearsal, queue, render(plan, approved), split_queue(rows, date)


def load_approved_splits(root):
    """The committed approved splits. A missing file, or a file with no splits object, fails the run.
    An empty splits object is a real answer (none approved). It is not the same as a missing file."""
    rel = APPROVED_SPLITS.replace(os.sep, "/")
    doc = require_json(root, rel)
    splits = doc.get("splits") if isinstance(doc, dict) else None
    if not isinstance(splits, dict):
        raise SystemExit("missing input: %s has no splits" % rel)
    return splits


def with_approved(r):
    """{"approved_split": ...} for a group the committed approved_splits.json names, else {}."""
    return {"approved_split": r["approved_split"]} if r.get("approved_split") else {}


def approved_about(rows):
    """The plan's sentence on the approved splits, built from the rows that carry one."""
    ids = [r["mid"] for r in rows if r.get("approved_split")]
    if not ids:
        return ""
    return (" The approved split%s of %s %s recorded on that group's approved_split (from %s) and written to the "
            "identity files; the compare's outline parts stay its evidence."
            % ("" if len(ids) == 1 else "s", ", ".join(ids), "is" if len(ids) == 1 else "are",
               APPROVED_SPLITS.replace(os.sep, "/")))


def split_counts(rows):
    """Splits (groups the compare reads as a split), their parts and their routes. A split is one group; its parts
    are counted beside it so the three figures are never confused."""
    sp = [r for r in rows if r["parts"]]
    route = Counter(r["route"] for r in sp)
    miss = Counter(k for r in sp if r["route"] == "review" for k in SPLIT_RULE["conditions"]
                   if not r["evidence"]["split_rule"]["conditions"][k]["held"])
    return {"splits": len(sp), "parts": sum(len(r["parts"]) for r in sp),
            "automatic": route.get("automatic", 0), "review": route.get("review", 0),
            "review_batches": -(-route.get("review", 0) // REVIEW_GROUP),
            "by_action": {a: {"automatic": sum(1 for r in sp if r["action"] == a and r["route"] == "automatic"),
                              "review": sum(1 for r in sp if r["action"] == a and r["route"] == "review")}
                          for a in ("B", "C", "D")},
            "review_missing": {k: miss.get(k, 0) for k in SPLIT_RULE["conditions"]},
            "review_program_outcomes_only": sum(1 for r in sp if r["evidence"]["split_rule"]["program_outcomes_only"]),
            "miss_only_confidence": sum(1 for r in sp if r["evidence"]["split_rule"]["conditions_held"]
                                            == SPLIT_RULE["conditions"][:2])}


def split_queue(rows, date):
    """The splits to review, 6 at a time, in a stable order: most student reach first, then most counted courses,
    then the id. Each batch has the shape of a Commons batch (kb/_build_commons_status.py next_batch: kind, n, of,
    title, teaches, stop, cards, at), so the Commons review queue can read the file later. DRY-RUN DATA: no page
    reads it yet and a card carries no save key, because a ruling on a split has no write path in this PR."""
    todo = sorted((r for r in rows if r["parts"] and r["route"] == "review"),
                  key=lambda r: (-r["reach"], -r["evidence"]["counts"]["eligible"], r["mid"]))
    batches = []
    for i in range(0, len(todo), REVIEW_GROUP):
        chunk = todo[i:i + REVIEW_GROUP]
        batches.append({
            "kind": "remint-split", "batch": len(batches) + 1, "n": len(chunk), "of": len(todo),
            "title": "Review %d proposed split%s of a common course" % (len(chunk), "" if len(chunk) == 1 else "s"),
            "teaches": "Split or keep together; each answer decides one common course.",
            "stop": "The batch ends when its cards are decided.", "at": date,
            "cards": [{"id": r["mid"], "title": r["title"], "action": r["action"], "reach": r["reach"],
                       "eligible": r["evidence"]["counts"]["eligible"], "confidence": r.get("split_confidence"),
                       "conditions_held": r["evidence"]["split_rule"]["conditions_held"],
                       "reason": r["evidence"]["split_rule"]["reason"],
                       "parts": [{"label": p["label"], "title": p["title"], "courses": len(p["members"]),
                                  "outline_districts": p["evidence"]["counts"]["outline_districts"]} for p in r["parts"]],
                       **with_approved(r)}
                      for r in chunk]})
    return {"_about": "The splits the rule of %s sends to review, %d at a time, for the Commons review queue. A DRY RUN: "
                      "nothing is queued anywhere, no page reads this file yet, and no card can be saved. Order: most "
                      "student reach, then most counted courses, then the id. The automatic splits are listed by id; "
                      "none is applied." % (SPLIT_RULE["ruling"], REVIEW_GROUP),
            "date": date, "dry_run": True, "rule": dict(SPLIT_RULE),
            "counts": split_counts(rows),
            "automatic": sorted(r["mid"] for r in rows if r["parts"] and r["route"] == "automatic"),
            "batches": batches}


def render(plan, approved=None):
    c, b, o = plan["counts"], plan["batch_rule"], plan["outlines"]
    rows = list(plan["groups"].values())
    L = ["# Content remint, batch 1: dry run of %s" % plan["date"], "",
         "Written by `kb/_content_remint.py`. Nothing is applied: no M-ID, alias map, forwarding row, catalog record "
         "or table changed. A rehearsal id is reserved nowhere.", "",
         "## The batch", "",
         "The rule finds %d Strong groups. %d are left out as Dance or Fine Arts General and %d wait on the subject "
         "rulings (KIN, ART, CHICANO). Batch 1 holds %d M-IDs and %d eligible courses."
         % (b["strong"], b["off"], b["pending_subject"], b["batch"], b["eligible_courses"])]
    h = b["handoff_list"]
    if h["count"]:
        L.append("COBIx's list of Dec 15 names %d. %d of them are not in this batch and %d groups here are not on it%s."
                 % (h["count"], len(h["in_list_not_in_batch"]), len(h["in_batch_not_in_list"]), ""))
    p = b.get("on_refreshed_reads")
    if p:
        L.append("Membership is the rule on the loader's posted reads, the reads the list was counted on. Each group is "
                 "scored on the refreshed reads. On the refreshed reads the same rule gives %d: %d more groups would "
                 "join and %d would leave. They are named in plan.json (batch_rule.on_refreshed_reads) and are not in "
                 "this batch." % (p["batch"], len(p["would_join"]), len(p["would_leave"])))
    L += ["", "## The reads", "",
          "Reads: %s, %d hosts, %d rows, %d courses with enough outline text." % (
              plan["inputs"]["reads"]["mode"], plan["inputs"]["reads"]["hosts"], plan["inputs"]["reads"]["rows"],
              plan["inputs"]["reads"]["courses_with_outline_text"]),
          "Across the pool of %d M-IDs, %s outlines the compare counts have no committed read (the readiness file on "
          "main says %s). In this batch %d members still lack one%s." % (
              o["pool"], o["pool_outlines_not_in_pairs"], o["pool_outlines_not_in_pairs_in_readiness_file"],
              o["batch_members_without_a_committed_read"],
              "" if not o["not_in_committed_reads_by_college"] else ": " + ", ".join(
                  "%s %d" % kv for kv in sorted(o["not_in_committed_reads_by_college"].items(), key=lambda kv: -kv[1]))),
          "", "## Determinations", "", "| Action | Groups | What it means |", "|---|---|---|"]
    for a, words in ACTIONS.items():
        L.append("| %s | %d | %s |" % (a, c["by_action"][a], words))
    f = c["by_action_on_readiness_file_states"]
    L += ["", "With the states in the readiness file on main (reads not refreshed) the same groups read "
          + ", ".join("%s %d" % (a, f[a]) for a in ACTIONS) + "."]
    cf = c["confidence"]
    L += ["", "%d of the %d are pinned as mapped and %d read ready on the refreshed reads. A person's ruling on the "
          "grouping stands on %d." % (c["pinned"], c["groups"], c["ready"], c["human_ruling_on_grouping"]),
          "", "## Confidence", "",
          "Setting: partial credit %s for an AI-checked source. Weights: %s." % (
              plan["settings"]["credit_weight_ai"], ", ".join("%s %.2f" % kv for kv in plan["settings"]["weights"].items())),
          "Lowest %s, median %s, highest %s; %d at 85 or more; %d not scored. A sub-score is a mean cosine or a share, "
          "so an AI-checked group cannot pass %d." % (cf["min"], cf["median"], cf["max"], cf["at_85_or_more"],
                                                       cf["not_scored"], round(100 * plan["settings"]["credit_weight_ai"])),
          "The apply rule (a column, applied nowhere) passes %d split proposals." % c["apply_rule_pass"],
          "", "## The split rule (ruling of %s)" % plan["settings"]["split_rule"]["ruling"], "",
          plan["settings"]["split_rule"]["words"], "",
          "The compare reads %d of the %d groups as a split, with %d parts between them. By the rule **%d are automatic "
          "and %d go to review**, in %d batches of %d (`split_review_queue.json`). Nothing is applied either way."
          % (c["splits"]["splits"], c["groups"], c["splits"]["parts"], c["splits"]["automatic"], c["splits"]["review"],
             c["splits"]["review_batches"], REVIEW_GROUP),
          "Of the splits sent to review, %d lack outline text from 2 districts in some part, %d have no second source "
          "that splits the same way, and %d are under 85 in confidence (a split can miss more than one); %d are backed "
          "only by program outcomes. %d hold the first two conditions and miss only the confidence."
          % (c["splits"]["review_missing"]["outline_text_2_districts"], c["splits"]["review_missing"]["second_source_agrees"],
             c["splits"]["review_missing"]["confidence_85"], c["splits"]["review_program_outcomes_only"],
             c["splits"]["miss_only_confidence"]),
          "", "| Determination | Automatic | Review |", "|---|---|---|"]
    L += ["| %s | %d | %d |" % (a, v["automatic"], v["review"]) for a, v in c["splits"]["by_action"].items()]
    L += ["", "## The 20 largest", "",
          "| M-ID | Title | Eligible | Colleges | With outline text | Action | State | Confidence | Pin |", "|---|---|---|---|---|---|---|---|---|"]
    for r in sorted(rows, key=lambda r: (-r["evidence"]["counts"]["eligible"], r["mid"]))[:20]:
        n = r["evidence"]["counts"]
        L.append("| %s | %s | %d | %d | %d | %s | %s | %s | %s |" % (
            r["mid"], r["title"], n["eligible"], n["colleges"], n["with_outline_text"], r["action"], r["state"],
            r["confidence"], "yes" if r["pinned"] else "no"))
    L += ["", "## Every split proposal (C)", ""]
    for r in sorted((r for r in rows if r["action"] == "C"), key=lambda r: r["mid"]):
        L.append("### %s, %s" % (r["mid"], r["title"]))
        L.append("Compare: %s %s. Split confidence %s. Apply rule: %s%s." % (
            r["compare"]["cls"], r["compare"]["level"], r.get("split_confidence"),
            "passes" if r["apply_rule_pass"] else "does not pass",
            "" if r["apply_rule_pass"] else " (" + "; ".join(r["apply_rule_why"]) + ")"))
        for p in r["parts"]:
            n = p["evidence"]["counts"]
            L.append("- %s, %s: %d courses, outline text from %d districts, confidence %s, rehearsal id %s (%s)" % (
                p["label"], p["title"] or "no title", n["eligible"], n["outline_districts"], p["confidence"],
                p.get("rehearsal_id"), p.get("how")))
        L.append("")
    if not any(r["action"] == "C" for r in rows):
        L.append("None in this batch.")
    # Each approved split's section, as approved_splits.json writes it, for the groups in this plan.
    for mid in sorted((approved or {})):
        if mid in plan["groups"] and (approved[mid] or {}).get("report_md"):
            L += ["", approved[mid]["report_md"].rstrip("\n"), ""]
    return "\n".join(L).rstrip("\n") + "\n"


# Restatements of the score. They stay on the in-memory block the fixture checks read. The published plan and the
# card file leave them out: 2,170 blocks of them put both files over the 5 MB limit.
PUBLISH_OMIT = ("pairs", "link_share", "districts", "title_overlap", "level_agreement", "share", "distinct_tops",
                "share_within_1_unit", "modal_top_in_table", "programs")


def publish_evidence(ev):
    """The evidence block as the file holds it: the score, the state, the receipt, the counts and the split rule.
    composed_from and the rule sentence restate the sources and the settings formula, so they are not written."""
    if not isinstance(ev, dict):
        return ev
    ev = dict(ev)
    cf = ev.get("confidence")
    if isinstance(cf, dict):
        ev["confidence"] = {k: v for k, v in cf.items() if k not in ("composed_from", "rule")}
    sources = ev.get("sources")
    if isinstance(sources, dict):
        ev["sources"] = {name: ({k: v for k, v in src.items() if k not in PUBLISH_OMIT} if isinstance(src, dict) else src)
                         for name, src in sources.items()}
    return ev


def publish_row(row):
    """One plan or card row with its evidence, and each part's, in the published form."""
    if not isinstance(row, dict):
        return row
    row = dict(row)
    if isinstance(row.get("evidence"), dict):
        row["evidence"] = publish_evidence(row["evidence"])
    parts = row.get("parts")
    if isinstance(parts, list):
        out = []
        for part in parts:
            if not isinstance(part, dict):
                out.append(part)
                continue
            part = dict(part)
            if isinstance(part.get("evidence"), dict):
                part["evidence"] = publish_evidence(part["evidence"])
            out.append(part)
        row["parts"] = out
    return row


def dump(doc):
    return json.dumps(doc, ensure_ascii=False, indent=1) + "\n"


def dump_rows(doc, key):
    """One record per line under `key`, so a rerun's diff reads by M-ID and the file stays small."""
    doc = dict(doc)
    rows = doc.pop(key)
    head = json.dumps(doc, ensure_ascii=False, indent=1)
    body = ",\n".join("  %s: %s" % (json.dumps(k, ensure_ascii=False), json.dumps(v, ensure_ascii=False, separators=(",", ":")))
                      for k, v in rows.items())
    return head[:-2] + ',\n "%s": {\n%s\n }\n}\n' % (key, body)


def outputs(root, date, built):
    plan, ev, rehearsal, queue, md, splitq = built
    plan = dict(plan)
    plan["groups"] = {k: publish_row(v) for k, v in plan["groups"].items()}
    ev = dict(ev)
    ev["mids"] = {k: publish_row(v) for k, v in ev["mids"].items()}
    d = os.path.join(root, OUT_ROOT, date)
    return {os.path.join(d, "plan.json"): dump_rows(plan, "groups"), os.path.join(d, "report.md"): md,
            os.path.join(d, "split_rehearsal.json"): dump(rehearsal), os.path.join(d, "review_queue.json"): dump(queue),
            os.path.join(d, "split_review_queue.json"): dump(splitq),
            os.path.join(root, EVIDENCE): dump_rows(ev, "mids")}


def _no_commits(text):
    """A receipt's commit is the tree's history, which a shallow clone cannot read: --check compares without it."""
    return re.sub(r'"commit": (?:"[0-9a-f]+"|null)', '"commit": 0', text)


def newest_plan(root=ROOT):
    paths = sorted(glob.glob(os.path.join(root, OUT_ROOT, "*", "plan.json")))
    return paths[-1] if paths else None


def check(root=ROOT, ctx=None):
    """Exit status and lines: 1 when the newest committed outputs differ from a rebuild with their own date and settings."""
    path = newest_plan(root)
    if not path:
        return 1, ["STALE: no %s/<date>/plan.json. Run python3 kb/_content_remint.py" % OUT_ROOT]
    with open(path, encoding="utf-8") as f:
        old = json.load(f)
    built = build(root, date=old.get("date"), credit_weight_ai=(old.get("settings") or {}).get("credit_weight_ai", CREDIT_WEIGHT_AI),
                  reads=((old.get("inputs") or {}).get("reads") or {}).get("mode", "stacked"), ctx=ctx)
    bad = []
    for p, text in outputs(root, old.get("date"), built).items():
        have = open(p, encoding="utf-8").read() if os.path.exists(p) else None
        if have is None or _no_commits(have) != _no_commits(text):
            bad.append(os.path.relpath(p, root))
    if bad:
        return 1, ["STALE: %s. Run python3 kb/_content_remint.py --date %s" % (", ".join(bad), old.get("date"))]
    return 0, ["ok: the content remint dry run of %s is current" % old.get("date")]


def summary(plan):
    c, b = plan["counts"], plan["batch_rule"]
    lines = ["DRY RUN, nothing applied. Batch 1: %d M-IDs, %d eligible courses (Strong %d, off %d, pending subject %d)."
             % (b["batch"], b["eligible_courses"], b["strong"], b["off"], b["pending_subject"]),
             "Actions: " + ", ".join("%s %d" % (a, c["by_action"][a]) for a in ACTIONS),
             "Confidence: min %s, median %s, max %s; apply rule passes %d." % (
                 c["confidence"]["min"], c["confidence"]["median"], c["confidence"]["max"], c["apply_rule_pass"]),
             "Split rule: %d splits (%d parts): %d automatic, %d to review in %d batches of %d." % (
                 c["splits"]["splits"], c["splits"]["parts"], c["splits"]["automatic"], c["splits"]["review"],
                 c["splits"]["review_batches"], REVIEW_GROUP)]
    h = b["handoff_list"]
    if h["count"]:
        lines.append("Against COBIx's list of %d: %d not in this batch, %d here not on the list."
                     % (h["count"], len(h["in_list_not_in_batch"]), len(h["in_batch_not_in_list"])))
        for label, ids in (("  on the list, not in the batch", h["in_list_not_in_batch"]),
                           ("  in the batch, not on the list", h["in_batch_not_in_list"])):
            if ids:
                lines.append("%s: %s%s" % (label, ", ".join(ids[:12]), " and %d more" % (len(ids) - 12) if len(ids) > 12 else ""))
    p = b.get("on_refreshed_reads")
    if p:
        lines.append("Membership: %s. On the refreshed reads the rule gives %d (%d would join, %d would leave)."
                     % (b["membership_from"], p["batch"], len(p["would_join"]), len(p["would_leave"])))
    lines.append("Actions on the readiness file's states: " + ", ".join(
        "%s %d" % kv for kv in c["by_action_on_readiness_file_states"].items()))
    o = plan["outlines"]
    lines.append("Pool outlines with no committed read: %s (readiness file on main: %s); batch members without one: %d."
                 % (o["pool_outlines_not_in_pairs"], o["pool_outlines_not_in_pairs_in_readiness_file"],
                    o["batch_members_without_a_committed_read"]))
    return "\n".join(lines)


def main(argv=None):
    ap = argparse.ArgumentParser(description="The content remint, batch 1. Dry run only: this file has no apply.")
    ap.add_argument("--batch", type=int, default=1, choices=(1,))
    ap.add_argument("--dry-run", action="store_true", default=True, help="the only mode; kept so the command says it")
    ap.add_argument("--check", action="store_true", help="exit 1 when the newest committed outputs are stale")
    ap.add_argument("--stdout", action="store_true", help="print the summary; write nothing")
    ap.add_argument("--date", default=dt.date.today().isoformat())
    ap.add_argument("--credit-weight-ai", type=float, default=CREDIT_WEIGHT_AI,
                    help="partial credit for an AI-checked source (default %s)" % CREDIT_WEIGHT_AI)
    ap.add_argument("--reads", choices=("stacked", "posted"), default="stacked",
                    help="stacked: a new-only reread adds to the whole read beneath it (the refresh); posted: the "
                         "loader's read_files alone, as the readiness count reads today")
    a = ap.parse_args(argv)
    if not 0.0 <= a.credit_weight_ai <= 1.0:
        ap.error("--credit-weight-ai is a share from 0 to 1")
    if a.check:
        code, lines = check()
        print("\n".join(lines))
        return code
    built = build(ROOT, a.date, a.credit_weight_ai, a.reads)
    print(summary(built[0]))
    if a.stdout:
        return 0
    lacking = [x for r in built[0]["groups"].values() for x in missing_evidence(r)]
    if lacking:
        raise SystemExit("%d rows lack evidence, so nothing is written: %s" % (len(lacking), "; ".join(lacking[:5])))
    for p, text in outputs(ROOT, a.date, built).items():
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w", encoding="utf-8") as f:
            f.write(text)
        print("wrote %s" % os.path.relpath(p, ROOT))
    return 0


if __name__ == "__main__":
    sys.exit(main())
