"""
Row-level Trust-Card auditor for the Unified Courses tab (UCL).

Purpose
-------
Every M-ID (and every curator-formed Unified merge target) is a draft Model Curriculum
(MC) in waiting. We deliberately say MC, NOT TMC: Transfer Model Curriculum
implies intersegmental transferability (CCC/CSU/UC agreement via CIAC), and
M-IDs are intentionally NOT a transferability claim — they're CPL articulation
adoption signals, which keeps the bar lower and takes the angst out of
faculty/AO review. Approved MCs become CIDs (or CIDx for CTE) via ASCCC
submission, at which point the M-ID is substituted out for its new CID in
the Unified Course catalog (alias-tracked, same Rule 7 / re-mint playbook).

Before a row is put in front of discipline faculty for
adoption-of-a-cross-college-articulation review, the data on the row needs
to be either real, transparently aggregated, or transparently synthetic. The
auditor walks every M-ID + Unified merge target, classifies each field, and writes a
per-row Trust Card with two scores:

  * faculty_trust_score — is the row trustworthy enough that a discipline
    faculty member should rely on it to ratify a cross-college articulation
    decision their colleagues already made?
  * mc_ready_score     — is the row complete enough that it could be
    drafted into a Model Curriculum package and submitted to ASCCC? (Includes
    forward-compat MC fields like SLOs / content outline / methods of
    evaluation, all initially `not_yet_captured` — every row starts well
    below the mc_ready bar until SLO ingestion lands. That's the strategic
    message: MC-readiness is the destination, not the current state. NB:
    transferability and degree-applicability are intentionally excluded from
    the MC slot list — those belong to TMC, which is out of scope for M-IDs.)

Output
------
  kb/row_audit/<YYYY-MM-DD>.json   — full per-row Trust Cards (machine)
  kb/row_audit/<YYYY-MM-DD>.md     — top-50 by leverage×deficit + dists
  kb/row_audit/latest.json         — copy of the latest run, for UI

READ-ONLY. The auditor never mutates kb/* or Supabase. Suggested-fix payloads
are emitted on every fix-able field in the shape that _apply_curation.py
already understands, so a future Phase 1b "Repair from members" curate action
can consume them without rework.

Scope: M-ID + Unified merge targets only (singletons out of scope for Phase 1a — they're
the suggested-merges worklist's job, not this auditor's). C-ID/CCN reference
anchors are excluded too; they're upstream authority.

Run from repo root:  python3 kb/_row_audit.py
"""
from __future__ import annotations

import json
import os
import re
from collections import Counter, defaultdict
from datetime import date, datetime, timezone

try:  # the course flags (Sam, 2026-11-17: flag the record, never delete it); absent -> no flags
    import sys as _sys
    _sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import _flags
except ImportError:  # pragma: no cover
    _flags = None

# ─── token vocabulary for the discipline_title_mismatch rule ───────────────
# STOP: common English words that don't carry discipline signal.
# GENERIC: course-catalog scaffolding terms ("introduction", "advanced", etc.)
# that appear across every discipline and would dilute the bag.
TITLE_STOP = {"and","the","for","with","into","from","this","that","such","very","both",
              "your","you","but","are","was","not","new","old","one","two","its","any",
              "all","may","can","per","via","off","out","over","under","when","how","why",
              "iii","using","use","upon","than","then"}
TITLE_GENERIC = {"introduction","intermediate","advanced","fundamentals","principles",
                 "applications","methods","basic","general","seminar","internship",
                 "capstone","topics","independent","study","theory","practice","skills",
                 "workshop","cooperative","work","experience","honors","supervision",
                 "management","project","laboratory","beginning","preparation","prep"}

# Stricter set for the generic_title_concrete_discipline rule — ONLY tokens
# that carry zero discipline signal even in isolation (course format /
# scaffolding / competition labels / sequence indicators). Pruned from
# TITLE_GENERIC: management, supervision, principles, methods, theory,
# practice, skills, work, applications, general — these CAN be substantive
# in context ("Principles of Management" is genuine Business content;
# flagging would be a false positive).
STRICT_GENERIC_TITLE = {
    "introduction", "intermediate", "advanced", "fundamentals", "basic",
    "seminar", "internship", "externship", "capstone", "topics",
    "independent", "study", "studies", "workshop", "cooperative",
    "experience", "honors", "project", "laboratory", "lab", "lecture",
    "beginning", "preparation", "prep", "practicum", "portfolio",
    "certification", "directed", "selected", "special", "field",
    "clinical", "clinic", "orientation", "overview", "review",
    "exam", "examination",
    # competition / club programs (zero discipline signal alone)
    "skillsusa", "deca", "fbla",
    # sequence indicators
    "first", "second", "third", "fourth", "fifth",
}

# Disciplines that are themselves "generic catch-all" — assigning a generic
# title to a generic discipline isn't a misassignment. Skip these as the
# `disc` of generic_title_concrete_discipline.
GENERIC_DISCIPLINES = {
    "Interdisciplinary Studies",
    "Interdisciplinary-General Education",
    "Interdisciplinary-Basic Skills: Noncredit",
    "Interdisciplinary-Liberal Arts and Sciences",
    "Other",
    "Cooperative Work Experience",
    "Older Adults: Noncredit",
}

# Umbrella MQ disciplines: one MQ discipline that legitimately spans many SUBJ4
# "subjects". 'Foreign Languages' splits per language (FLSP/FLFR/… — the
# 2026-06-09 re-mint, docs/fl_subj4_remint_scope.md); 'Kinesiology' spans
# KINE (instruction) + ATHL (intercollegiate athletics) since the 2026-06-10
# KIN/PE convergence (docs/kin_pe_convergence_scope.md §5.2). The SUBJ4 tracks
# the subject a student enrolls in while the MQ discipline stays coarse. EXEMPT
# from subject_collision_signal (they are SUPPOSED to span >1 SUBJ4).
UMBRELLA_DISCIPLINES = {"Foreign Languages", "Kinesiology", "Agriculture", "Agricultural Production"}

def _title_tokens(s):
    """Lowercase tokens ≥3 chars, with stop-words filtered."""
    if not s:
        return set()
    return {w for w in re.findall(r"[a-z]+", s.lower())
            if len(w) >= 3 and w not in TITLE_STOP}

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "row_audit")
TODAY = date.today().isoformat()
NOW_ISO = datetime.now(timezone.utc).isoformat(timespec="seconds")


def load(name: str):
    with open(os.path.join(HERE, name), encoding="utf-8") as f:
        return json.load(f)


# ─── field-roster definitions ────────────────────────────────────────────────
# Faculty-trust weights: discipline > credit/units > top/description > confidence.
# These are what a faculty member actually evaluates when deciding whether to
# adopt a cross-college articulation decision.
FACULTY_WEIGHTS = {
    "discipline":    0.30,
    "credit_status": 0.20,
    "typical_units": 0.20,
    "top_code":      0.10,
    "description":   0.15,
    "confidence":    0.05,
}

# MC fields the data model doesn't yet capture. Listed so the audit reflects
# the gap from day one (forward-compat per user decision). When any of these
# graduate to real data, change `state` and add weights to MC_WEIGHTS.
#
# Intentionally EXCLUDED: `transferability`, `degree_applicability`. M-IDs
# don't claim transferability (that's TMC territory, requiring CIAC
# intersegmental approval). Including them in MC scoring would muddy the
# waters and reintroduce the UC-defaults trap M-IDs were designed to avoid.
MC_NOT_YET_CAPTURED = [
    "slos",                  # Student Learning Outcomes
    "course_objectives",
    "content_outline",
    "methods_of_evaluation",
    "methods_of_instruction",
    "prerequisites",
    "corequisites",
    "advisories",
    "repeatability",
    "lecture_hours",
    "lab_hours",
    "outside_of_class_hours",
    "sample_textbooks",
]

# mc_ready_score weights faculty_fields heavy + mc_fields light. With every
# mc field currently scoring 0 (not_yet_captured), no row can hit mc_ready
# until SLOs land — which is correct. Weights sum to 1.0.
MC_WEIGHTS_FACULTY_SHARE = 0.70
MC_WEIGHTS_MC_SHARE      = 0.30  # spread evenly across MC_NOT_YET_CAPTURED

# Per-tag penalties on the relevant field's per-field score. Each tag is
# independent evidence (e.g. title-mismatch is one signal, TOP-disagreement
# is another, description-disagreement is a third), so multiple tags firing
# on the same field compound. Subtracted from STATE_SCORE before the field's
# weighted contribution to faculty_trust_score; floored at 0.
#
# Calibration intent: a row with all three discipline cross-validation
# signals firing + seed_untouched should approach 0 on the discipline
# field, propagating to a low overall faculty_trust_score. A row with
# zero audit tags keeps its state-score unchanged.
TAG_PENALTY_ON_DISCIPLINE = {
    "discipline_title_mismatch":           0.20,
    "top_discipline_disagreement":         0.15,
    "description_discipline_disagreement": 0.15,
    "generic_title_concrete_discipline":   0.20,
    # member_top_divergence is member-level cross-validation: the M-ID's
    # member colleges carry TOP codes spanning ≥2 broad divisions, so a single
    # assigned discipline cannot be right for all of them. Penalty parallels
    # its sibling TOP-based signal top_discipline_disagreement (0.15) —
    # conservative for a v1 rule; revisit after curator calibration. Stacks
    # with the other discipline signals (overlap is small — ~9% also fire
    # top_discipline_disagreement) so a doubly-flagged row drops further.
    "member_top_divergence":               0.15,
    # subject_discipline_outlier requires TWO independent signals to agree
    # (the row is a minority for its local-subject-code cohort AND TOP/lexicon
    # corroborate a different discipline), so it's a strong misassignment
    # flag — penalty parallels discipline_title_mismatch (0.20). Stacks with
    # top_discipline_disagreement when both fire (deliberate: doubly-flagged).
    "subject_discipline_outlier":          0.20,
    "seed_untouched_discipline":           0.00,  # already captured by state-score
    "blank_discipline":                    0.00,  # already captured by state-score
}

TAG_PENALTY_ON_UNITS = {
    # An M-ID's typical_units is the seed's representative pick. unit_anomaly
    # fires when member colleges' modal unit value clearly disagrees with that
    # pick — the seed chose 3.0 but most members offer the course at 4.0, for
    # instance. Mid-strength penalty: enough to drop the row's faculty_trust
    # below "ready" but not enough to dominate the score on its own.
    "unit_anomaly": 0.20,
}

# `merge_into_orphan` carries no per-field penalty — it's a curation-pointer
# data-integrity signal, not evidence against any specific faculty field. The
# tag itself surfaces in the chip / triage; readiness scoring is unaffected.

# Per-field-state score (how much of the field's weight the row earns). The
# state taxonomy doubles as the trust-card vocabulary the UI can render later.
STATE_SCORE = {
    "real":                  1.00,  # direct from member catalog
    "curated":               1.00,  # human in kb_curation overlay
    "aggregated-unanimous":  1.00,  # members agree
    "aggregated-modal":      0.80,  # ≥⅔ members agree; surface modal+spread
    "inferred-high":         0.80,  # subject_map (curator-anchored subject code)
    "inferred-low":          0.60,  # title_keyword / description / top_code / top_division (heuristic)
    "machine-decided":       0.80,  # confidence_v1 / past_rulings_v1 / music_split_v1 (issue 3454): the scorer decided
    "session-mint":          0.60,  # pile_mint (kb/_pile_mint_apply.py): a session's mint, no person confirmed
    "ai-checked":            0.75,  # set below from AI_CHECKED_WEIGHT: an AI-checked value with a receipt and a passed check, and the Nov 24 bulk confirm (ruling, Dec 16)
    "aggregated-varied":     0.40,  # members disagree; spread shown, no single value
    "seed-untouched":        0.30,  # original Phase B seed, never re-checked
    "off-scheme":            0.00,  # ID family doesn't follow CCN-aligned scheme
    "missing":               0.00,  # null with no synthesizable basis
    "conflicting":           0.00,  # members carry contradictory authorities
    "not_yet_captured":      0.00,  # MC field the data model doesn't hold yet
}

READINESS_TIERS = [  # (lower_bound, label) — order matters
    (0.85, "ready"),
    (0.65, "needs_review"),
    (0.40, "needs_repair"),
    (0.00, "not_ready"),
]


def tier_of(score: float) -> str:
    for lo, label in READINESS_TIERS:
        if score >= lo:
            return label
    return "not_ready"


# ─── zero college courses is never ready (#3480 Source 13, item 3) ───────────
# The score reads a card's stored fields, and those survive after every college's
# course has moved off the card (re-mints, C-ID routing, the re-home steps in
# excel_to_dashboard.py): 270 emptied cards scored ready on 2026-11-17. Ready means
# faculty can adopt the card's fields, which needs at least one college's course
# behind them, so a live card with none on the Courses List's file
# (unified_courses_members.js, merged cards' courses folded into their target) is
# capped below ready and tagged. An exhibit link does not exempt it.
NO_MEMBER_TAG = "no_member_courses"
NO_MEMBER_CAP = round(READINESS_TIERS[0][0] - 0.01, 2)


def _list_member_counts(list_members, curation):
    """Card id -> its college courses on the Courses List, merged cards folded in; None when the file is absent."""
    if not list_members or not list_members.get("members") or not _flags:
        return None
    counts = Counter()
    for cid, rows in list_members["members"].items():
        counts[_flags.final_target(cid, curation)] += len(rows or [])
    return counts


def _no_member_cap(course_id, tags, f_score, list_counts, curation):
    """Tag and cap a live card with no college course; a merged card counts on its target and is left alone."""
    if list_counts is None or (curation.get(course_id) or {}).get("merge_into"):
        return f_score
    if list_counts.get(course_id, 0) == 0:
        tags.append(NO_MEMBER_TAG)
        return min(f_score, NO_MEMBER_CAP)
    return f_score


# ─── id-scheme classifier ────────────────────────────────────────────────────
# CCN-aligned surrogate M-ID: SUBJ M####  or  SUBJ M<band><d><LL>  (4-char tail).
M_ID_RE = re.compile(r"^[A-Z]{2,6} M[0-9][0-9A-Z]{3}H?$")   # H: an Honors M-ID (kb/honors_of.py)
# The 2026-06-15 UC-CUR→Z re-mint's synthetic-Unified shape, SUBJ Z<band><seq:03d>.
# RETIRED 2026-09-03 (items 20-21 of Sam's rulings; kb/_zband_retire_apply.py):
# every machine cluster is a real M-ID record now (origin 'machine cluster'), so
# a Z id is OFF-scheme — the regex stays only to recognize a stray.
Z_ID_RE = re.compile(r"^[A-Z]{2,6} Z[0-9][0-9A-Z]{3}$")


def id_in_scheme(course_id: str, id_system: str) -> bool:
    """Is the row's ID in the documented CCN-aligned scheme?

    M-ID expected `SUBJ M####` / `SUBJ M<band><d><LL>`.
    C-ID and CCN reference anchors carry their own format; trusted.
    Z-ids (`SUBJ Z<band><seq>`) were the curator/auto Unified format until the
    2026-09-03 retirement; a Z id is off-scheme now (it should be an M-ID record).
    Transient `UC-CUR-*` placeholders are off-scheme (they mint to M, never Z).
    """
    if id_system in ("C-ID", "CCN", "CCN-ID"):
        return True
    if id_system == "M-ID":
        return bool(M_ID_RE.match(course_id or ""))
    if course_id and Z_ID_RE.match(course_id):
        return False   # the Z band retired 2026-09-03
    if course_id and course_id.startswith("UC-CUR-"):
        return False
    return True  # unknown families: don't flag (no scheme to violate)


# ─── field classifiers for M-ID rows ─────────────────────────────────────────
# M-IDs already aggregated their own constituent memberships at mint time.
# `*_mixed` flags on the record tell us whether that aggregation was unanimous.
# We classify by trusting those flags rather than re-walking memberships for
# every M-ID (we'd burn cycles re-deriving what the seed script already wrote).

def _classify_mid_discipline(rec):
    v = rec.get("discipline")
    src = rec.get("discipline_source")
    if not v:
        return {"state": "missing", "value": None}
    # description_and_top: the seed confirmed by its catalog description (clear margin) with TOP's plurality
    # agreeing, on Sam's ruling per discipline (kb/_ccr_seed_confirm_apply.py; Open Asks Sheet 174 card 1).
    if src in ("subject_map", "description_and_top"):
        return {"state": "inferred-high", "value": v, "source": src,
                "confidence": rec.get("discipline_confidence")}
    # Issue 3454: the confidence scorer's decisions (kb/_ccr_confidence_score.py, stamped by
    # kb/_ccr_confidence_apply.py). The machine accepted the guess (confidence_v1, rules G and M's keeps among them),
    # followed past rulings to a narrower field (past_rulings_v1) or split Music by title (music_split_v1, rule M) on
    # stated evidence. That is not a person's confirmation, and it is no longer an untouched seed either; a person
    # always overrides it (the overlay's discipline reads as curated).
    if src in ("confidence_v1", "past_rulings_v1", "music_split_v1"):
        return {"state": "machine-decided", "value": v, "source": src,
                "confidence": rec.get("discipline_confidence"),
                "rule": (rec.get("_confidence_from") or {}).get("rule")}
    # The pile mint (kb/_pile_mint_dryrun.py, landed by kb/_pile_mint_apply.py): a session placed the SUBJ4 and the
    # discipline together on a route measured at 98% (`pile_mint_route`). No person confirmed it and no second signal
    # checked it, so it scores as a session's mint, below the curator-anchored subject map and the scorer's decisions,
    # and it is never the untouched Phase B seed.
    if src == "pile_mint":
        return {"state": "session-mint", "value": v, "source": src,
                "confidence": rec.get("discipline_confidence"), "route": rec.get("pile_mint_route")}
    if src in ("title_keyword", "description", "top_code", "top_division"):
        # TOP is faculty-entered in COCI with no data-entry gatekeeper, so it is
        # a last-in-line signal — never authoritative (see the TOP caveat in
        # CLAUDE.md §7 / methodology-top-is-a-last-in-line-signal). A discipline
        # inferred from TOP (top_code conf 0.5, top_division conf 0.4) is scored
        # inferred-low so it never earns the same trust as the curator-anchored
        # subject_map, and so it is NOT mislabeled seed-untouched below.
        return {"state": "inferred-low", "value": v, "source": src,
                "confidence": rec.get("discipline_confidence")}
    # No source label + value set ≡ original Phase B "draft" classification
    # that the inference passes deliberately don't touch. This is the AB-M1011
    # pattern: looks Verified-ish in the UI but never re-checked against title.
    return {"state": "seed-untouched", "value": v,
            "note": "Phase B seed; subject-map heuristic; never re-checked"}


def _classify_mid_credit(rec):
    v = rec.get("credit_status")
    if not v:
        return {"state": "missing", "value": None}
    if rec.get("credit_status_mixed"):
        return {"state": "aggregated-modal", "value": v,
                "note": "members disagree; modal shown"}
    return {"state": "aggregated-unanimous", "value": v}


def _classify_mid_top(rec):
    v = rec.get("top_code")
    if not v:
        return {"state": "missing", "value": None}
    if rec.get("top_code_mixed"):
        dist = rec.get("top_code_distribution") or {}
        return {"state": "aggregated-modal", "value": v,
                "note": "members disagree; modal shown",
                "spread": dist}
    return {"state": "aggregated-unanimous", "value": v}


def _classify_mid_units(rec):
    v = rec.get("typical_units")
    if v is None:
        return {"state": "missing", "value": None}
    # No mixed flag on units; trust the seed's representative value.
    return {"state": "real", "value": v}


def _classify_mid_conf(rec):
    v = rec.get("confidence")
    if v is None:
        return {"state": "missing", "value": None}
    return {"state": "real", "value": v}


# The legacy marker kb/_card_descriptions.py leaves on a card none of whose members has a description (S811). It is a
# note, never a description: a card carrying it reads as missing.
LEGACY_DESCRIPTION_FLAG = "legacy_no_public_description"
MEMBERS_CARRY = "(members carry descriptions; the card carries none)"


def _classify_mid_description(rec, members_have=False):
    """The card's own description, or its members' (S811; Sam, 2026-12-14). A card counts as blank only when neither
    it nor any of its member courses has one. A card with none of its own whose members carry one reads
    aggregated-modal and is tagged description_not_carried: the fill (kb/_card_descriptions.py) dropped or never ran,
    which is a bug to fix at the source, never a to-do for a person."""
    v = rec.get("description")
    if v and rec.get("description_flag") != LEGACY_DESCRIPTION_FLAG:
        return {"state": "real", "value_len": len(v)}
    if members_have:
        return {"state": "aggregated-modal", "value": MEMBERS_CARRY}
    return {"state": "missing", "value": None}


def _member_desc_ids(path):
    """Card ids whose member courses carry a description, from unified_courses_member_desc.js (the page's own file,
    built by excel_to_dashboard.py before this auditor runs). Absent reads as none: every card then stands on its own
    field, as before S811."""
    if not _flags or not os.path.exists(path):
        return set()
    d = _flags.loadjs(path) or {}
    # "/" and "-" are no description (College of the Siskiyous PEMA 1035 carries "/"), as in kb/_card_descriptions.py.
    return {k for k, v in (d.get("desc") or {}).items()
            if any((x or "").strip() not in ("", "/", "-") for x in v or [])}


def _apply_curation_overlay(card, fields, curation_entry):
    """If the curation overlay sets a field, promote that field's state to
    'curated' and stash the human-supplied value."""
    if not curation_entry:
        return
    for key in ("discipline", "credit_status", "typical_units", "top_code",
                "description"):
        if curation_entry.get(key) is not None:
            fields[key] = {"state": "curated", "value": curation_entry[key]}


# ─── curation receipts (ruling, Dec 15: scores reflect the curation already done) ──────────────────────────
# The overlay above is one receipt; these are the others the auditor did not read. A person's ruling or confirm tied
# to the card reads as curated (1.00), exactly as the overlay does. A machine value that carries a receipt and passed
# the seed_recheck check (the catalog description fits the discipline with a clear margin and TOP names no other;
# kb/ccr_procedures.json "seed_recheck", on, set 2026-11-08) reads as ai-checked (0.75). A receipt only confirms the
# value the card already carries; it never changes a value, and the overlay always wins.
SEED_CONFIRM_GLOB = os.path.join("ccr_seed_confirm_out", "*", "*.json")       # per-discipline confirms (Sheets 174, 180)
SUBJECT_DECISIONS = os.path.join("status", "subject_decisions.json")           # statewide filings, _SUBJ_DISC::<CODE>
PROCEDURES = "ccr_procedures.json"                                             # requests: a person's keep rulings
REMINT_PLANS_GLOB = os.path.join("mapped_remint_out", "*", "plan.json")        # the Dec 8 split rulings
RECHECK_VERDICTS = os.path.join("ccr_seed_recheck_dryrun", "verdicts.json")    # per-card seed_recheck verdicts
REMINT_RULED_PARTS = {"nursing/LVN": "Nursing", "dental hygiene": "Dental Technology",
                      "C": "Computer Science", "C++": "Computer Science", "C#": "Computer Science"}
AI_CHECKED_SOURCES = (None, "title_keyword", "description", "top_code", "top_division", "pile_mint")

# The partial-credit weight (ruling, Dec 16): an AI-checked value with a receipt and a passed check counts at 0.75,
# below a person's ruling or confirm (1.00). One setting; the default is 0.75.
AI_CHECKED_WEIGHT_DEFAULT = 0.75
AI_CHECKED_WEIGHT_FILE = os.path.join("status", "confidence_settings.json")   # optional: {"ai_checked_weight": 0.75}


def _ai_checked_weight():
    raw = os.environ.get("COBI_AI_CHECKED_WEIGHT")
    if raw is None:
        try:
            raw = (load(AI_CHECKED_WEIGHT_FILE) or {}).get("ai_checked_weight")
        except (IOError, ValueError):
            raw = None
    try:
        w = float(raw) if raw is not None else AI_CHECKED_WEIGHT_DEFAULT
    except (TypeError, ValueError):
        w = AI_CHECKED_WEIGHT_DEFAULT
    return w if 0.0 <= w <= 1.0 else AI_CHECKED_WEIGHT_DEFAULT


STATE_SCORE["ai-checked"] = _ai_checked_weight()

# The Nov 24 bulk confirm by subject code (ruling, Dec 16): the 1,309 statewide filings in
# kb/status/subject_decisions.json saved within one minute (2026-11-24 12:46 UTC) count as AI-checked partial
# credit, not as a full confirm. Every other statewide filing, and every other human receipt, keeps full credit.
BULK_CONFIRM_MINUTE = "2026-11-24T12:46"


# The all-cards confirm by common subject (ruling, Dec 16, 8:59 AM PT: "a confirm with 'batch 1 only' counts as a full
# human confirm, but a confirm with 'all cards' gets partial credit at 0.75 weight, like the Nov 24 bulk confirm").
# The Courses List writes an all-cards confirm as its own kb_curation field, so the row itself says which it is; the
# daily sync folds those rows into the overlay's _bulk_confirms (kb/_apply_curation.py). A batch-1 confirm is a plain
# `discipline` row and reads curated through the overlay, as any person's save does.
BULK_CONFIRM_FIELD = "discipline_bulk_confirm"
BULK_CONFIRMS_KEY = "_bulk_confirms"


def _load_receipts(courses, singletons, curation, memberships, list_doc, bulk_confirms=None):
    """{card_id: {"class": "human"|"ai"|"bulk", "source": str, "value": discipline}}; absent files read as no receipts."""
    import glob as _glob
    try:
        from _alias_canon import alternate_to_canonical
        _rev = alternate_to_canonical()
    except Exception:  # pragma: no cover
        _rev = {}
    canon = lambda d: _rev.get(d, d) if d else d
    out = {}

    RANK = {"ai": 0, "bulk": 0, "human": 1}

    def add(cid, cls, source, value):
        # A person's receipt always wins over a partial one; a partial one never replaces a person's.
        if cid not in out or RANK[cls] > RANK[out[cid]["class"]]:
            out[cid] = {"class": cls, "source": source, "value": value}

    def uncurated(cid):
        c = curation.get(cid) or {}
        return not c.get("discipline") and not c.get("merge_into")

    # 1. statewide filings: every member course's local subject code is filed under the card's discipline.
    try:
        sd = load(SUBJECT_DECISIONS) or {}
    except (IOError, ValueError):
        sd = {}
    filing = {_norm_subj_code(x.get("code")): canon(x.get("discipline"))
              for x in sd.get("statewide") or [] if x.get("discipline")}
    bulk_codes = {_norm_subj_code(x.get("code")) for x in sd.get("statewide") or []
                  if x.get("discipline") and str(x.get("at") or "")[:16] == BULK_CONFIRM_MINUTE}
    other_codes = {_norm_subj_code(x.get("code")) for x in sd.get("statewide") or []
                   if x.get("discipline") and str(x.get("at") or "")[:16] != BULK_CONFIRM_MINUTE}
    lst = (list_doc or {}).get("members") or {}
    if filing:
        for cid, rec in list(courses.items()) + list(singletons.items()):
            if cid.startswith("_") or not isinstance(rec, dict) or not uncurated(cid) or not rec.get("discipline"):
                continue
            if cid in courses:
                codes = [m.get("subject") for m in memberships.get(cid) or []] or                         [str(r.get("n") or "").split(" ")[0] for r in lst.get(cid) or []]
            else:
                codes = [rec.get("subject")]
            codes = [_norm_subj_code(c) for c in codes if c]
            if codes and all(filing.get(c) == canon(rec["discipline"]) for c in codes):
                if all(c in other_codes for c in codes):
                    add(cid, "human", "statewide subject filing, all %d member codes" % len(codes), rec["discipline"])
                else:
                    # Depends on at least one Nov 24 bulk filing: partial credit (ruling, Dec 16).
                    add(cid, "bulk", "Nov 24 bulk confirm by subject code (partial credit), all %d member codes" % len(codes),
                        rec["discipline"])
    # 1b. the all-cards confirms by common subject: partial credit, and only for the value the card still carries.
    # A stored id that is no longer a card resolves through the one applied chain before it is compared (Rule 7):
    # kb/_disciplines_to_confirm.py current_map imports the one resolver, so nothing is restated here.
    if bulk_confirms:
        try:
            from _disciplines_to_confirm import current_map
            _now = current_map(bulk_confirms, courses)
        except Exception:  # pragma: no cover
            _now = {}
        for old, b in sorted(bulk_confirms.items()):
            cid = _now.get(old, old)
            rec = courses.get(cid) or {}
            if isinstance(b, dict) and rec.get("discipline") and uncurated(cid) and canon(rec["discipline"]) == canon(b.get("discipline")):
                add(cid, "bulk", "all-cards confirm by common subject (partial credit), saved %s" % str(b.get("at") or "")[:10], rec["discipline"])
    # 2. per-discipline seed confirms: the receipt lists the card and the card still carries that stamp.
    for f in sorted(_glob.glob(os.path.join(HERE, SEED_CONFIRM_GLOB))):
        try:
            d = load(f)
        except (IOError, ValueError):
            continue
        for cid in d.get("before") or {}:
            rec = courses.get(cid) or {}
            if rec.get("discipline_source") == "description_and_top" and canon(rec.get("discipline")) == canon(d.get("discipline")):
                add(cid, "human", "seed confirm %s" % os.path.relpath(f, HERE), rec.get("discipline"))
    # 3. a person's keep ruling the overlay never saved (issue 3447: a Keep PATCHed validated_at only).
    try:
        reqs = (load(PROCEDURES) or {}).get("requests") or []
    except (IOError, ValueError):
        reqs = []
    for rq in reqs:
        cid = rq.get("mid")
        if rq.get("ruling") == "keep" and uncurated(cid) and (courses.get(cid) or {}).get("discipline"):
            add(cid, "human", "keep ruling %s (kb/ccr_procedures.json)" % rq.get("ruled_on"), courses[cid]["discipline"])
    # 4. the Dec 8 remint rulings: a ruled split part that names the card's field.
    for f in sorted(_glob.glob(os.path.join(HERE, REMINT_PLANS_GLOB))):
        try:
            pl = load(f)
        except (IOError, ValueError):
            continue
        for old, al in (pl.get("alias") or {}).items():
            for s in al.get("splits") or []:
                nid, want = s.get("new_id"), REMINT_RULED_PARTS.get(s.get("part"))
                if want and (courses.get(nid) or {}).get("discipline") == want and uncurated(nid):
                    add(nid, "human", "remint ruling (%s, part %s)" % (old, s.get("part")), want)
    # 5. the seed_recheck verdicts (machine; partial credit).
    try:
        ver = (load(RECHECK_VERDICTS) or {}).get("cards") or {}
    except (IOError, ValueError):
        ver = {}
    for cid, v in ver.items():
        rec = courses.get(cid) or {}
        if str(v.get("verdict", "")).startswith("confirmed_by_description") and uncurated(cid)                 and rec.get("discipline_source") in AI_CHECKED_SOURCES and rec.get("discipline") == v.get("discipline"):
            add(cid, "ai", "seed_recheck %s" % v["verdict"], rec.get("discipline"))
    return out


def _apply_receipts(card_id, fields, receipts):
    """Promote the discipline field by its receipt; never below its current state, never a different value."""
    r = (receipts or {}).get(card_id)
    f = fields.get("discipline") or {}
    if not r or f.get("state") == "curated" or f.get("value") != r["value"]:
        return
    if r["class"] == "human":
        fields["discipline"] = {"state": "curated", "value": f.get("value"), "receipt": r["source"],
                                "receipt_class": "person"}
    elif r["class"] in ("ai", "bulk") and STATE_SCORE["ai-checked"] > STATE_SCORE.get(f.get("state"), 0.0):
        fields["discipline"] = {"state": "ai-checked", "value": f.get("value"), "receipt": r["source"],
                                "receipt_class": "bulk_confirm" if r["class"] == "bulk" else "ai_checked",
                                "was": f.get("state")}


# ─── cluster aggregation ─────────────────────────────────────────────────────
# A Unified merge-target row (UC-CUR-* / curator-defined merge target) renders with
# credit/units/top/conf hardcoded to None in excel_to_dashboard.py:4357.
# Its members ARE M-IDs / singletons whose fields are already populated.
# So we aggregate from members for these blanked fields.

def _resolve_member(mid, courses, singletons):
    """Resolve a cluster member id → record dict (M-ID or singleton)."""
    if mid in courses:
        return courses[mid], "mid"
    if mid in singletons:
        return singletons[mid], "singleton"
    return None, None


def _agg_field(values, *, allow_modal_threshold=0.67):
    """Aggregate a list of values → (state, value, spread/note).

    States: aggregated-unanimous / aggregated-modal / aggregated-varied / missing.
    """
    vals = [v for v in values if v is not None]
    if not vals:
        return "missing", None, None
    cnt = Counter(vals)
    top_val, top_n = cnt.most_common(1)[0]
    if len(cnt) == 1:
        return "aggregated-unanimous", top_val, None
    if top_n / len(vals) >= allow_modal_threshold:
        return "aggregated-modal", top_val, dict(cnt)
    return "aggregated-varied", None, dict(cnt)


def _normalize_top(top):
    """Membership top_code may be 'CODE: Title' or just 'CODE'; we compare on CODE."""
    if not top:
        return None
    s = str(top).strip()
    if ":" in s:
        s = s.split(":", 1)[0].strip()
    return s or None


def _agg_confidence(members_recs):
    """Synthesize a cluster confidence as mean(member_conf) × agreement_factor."""
    confs = [r.get("confidence") for r, _kind in members_recs if r and r.get("confidence") is not None]
    if not confs:
        return {"state": "missing", "value": None}
    mean = round(sum(confs) / len(confs), 3)
    # Boost if credit + top are unanimous (members agree → cluster is coherent).
    credits = [r.get("credit_status") for r, _ in members_recs if r and r.get("credit_status")]
    tops    = [_normalize_top(r.get("top_code")) for r, _ in members_recs if r and r.get("top_code")]
    coherent = (len(set(credits)) <= 1) and (len(set(tops)) <= 1)
    factor = 0.85 if coherent else 0.70
    synth = round(min(1.0, mean / max(factor, 0.01)), 3)
    return {"state": "aggregated-unanimous" if coherent else "aggregated-modal",
            "value": synth, "rationale": f"mean({mean}) ÷ factor({factor}) = {synth}; "
                                        f"members_n={len(confs)}"}


def _classify_cluster_fields(cluster_id, members_ids, courses, singletons):
    """Build a Unified merge-target row's faculty_fields by walking its members."""
    members_recs = [(courses.get(m) or singletons.get(m),
                     "mid" if m in courses else ("singleton" if m in singletons else None))
                    for m in members_ids]
    # Filter out unresolvable members (defensive — surfaces via tag if any).
    resolved = [(r, k) for r, k in members_recs if r is not None]

    def agg(key, normalizer=None):
        vals = []
        for r, _k in resolved:
            v = r.get(key)
            if normalizer:
                v = normalizer(v)
            vals.append(v)
        state, value, spread = _agg_field(vals)
        out = {"state": state, "value": value}
        if spread:
            out["spread"] = spread
        if state == "aggregated-modal":
            out["note"] = "members disagree; modal shown"
        elif state == "aggregated-varied":
            out["note"] = "members disagree; no single representative"
        return out

    return {
        "credit_status": agg("credit_status"),
        "typical_units": agg("typical_units"),
        "top_code":      agg("top_code", normalizer=_normalize_top),
        "confidence":    _agg_confidence(resolved),
        "description":   {"state": "missing", "value": None}
                          if not any(r.get("description") for r, _ in resolved)
                          else {"state": "aggregated-modal", "value": "(members carry descriptions; cluster description not synthesized)"},
        # discipline filled later from curation overlay
    }, len(resolved), len(members_recs) - len(resolved)


def _cluster_member_colleges(members_ids, courses, singletons):
    """Distinct colleges touched by a cluster's members (singletons embed the
    college; M-IDs would need memberships — for cluster ripeness we approximate
    via M-ID source_college_count + singleton.college)."""
    colleges = set()
    for m in members_ids:
        if m in singletons:
            c = singletons[m].get("college")
            if c:
                colleges.add(c)
        # M-ID source_college_count is a count not a roster; skip exact roster
        # for now — for the ripeness gate we only need ≥2 distinct colleges and
        # singletons already give us one per. M-ID members give us at minimum 1
        # additional college each (corroboration ≥ 1).
    return colleges


# ─── score + readiness ──────────────────────────────────────────────────────

def _score(fields_with_weights, per_field_penalty=None):
    """Compute weighted mean of field-state scores, optionally subtracting
    per-field tag penalties (floored at 0 to prevent negative contributions).

    `fields_with_weights` is a list of (field_key, field_dict, weight) when
    penalties are in play (key needed to look up the field's penalty), or
    (field_dict, weight) pairs when not. The dual signature keeps backward
    compat with the simpler MC-share computation that has no per-field
    penalty notion.
    """
    total_w, total_s = 0.0, 0.0
    for entry in fields_with_weights:
        if len(entry) == 3:
            key, field, weight = entry
        else:
            field, weight = entry
            key = None
        state = (field or {}).get("state", "missing")
        per_field_score = STATE_SCORE.get(state, 0.0)
        if per_field_penalty and key:
            per_field_score = max(0.0, per_field_score - per_field_penalty.get(key, 0.0))
        total_w += weight
        total_s += weight * per_field_score
    return round(total_s / total_w, 3) if total_w else 0.0


def _virtual_mc(per_row_overrides):
    """Default every MC slot to not_yet_captured; per-row overrides win.

    Lets scoring stay correct without inlining 13 identical fields per row in
    the output JSON (the overhead would 4× the file size for no information).
    """
    base = {k: {"state": "not_yet_captured"} for k in MC_NOT_YET_CAPTURED}
    base.update(per_row_overrides or {})
    return base


def _compute_scores(faculty_fields, mc_fields, tags=None):
    """Compute faculty_trust_score + mc_ready_score with per-tag penalties.

    Tags that point at a specific field apply a small penalty to that
    field's per-field score before it contributes to the weighted mean.
    See TAG_PENALTY_ON_DISCIPLINE and TAG_PENALTY_ON_UNITS. The result is
    that a row with multiple cross-validation signals firing has a
    materially lower faculty_trust_score than a row with the same field
    states but no audit tags.
    """
    # Aggregate per-field penalties from tags.
    tags = tags or []
    disc_penalty  = sum(TAG_PENALTY_ON_DISCIPLINE.get(t, 0.0) for t in tags)
    units_penalty = sum(TAG_PENALTY_ON_UNITS.get(t, 0.0) for t in tags)
    per_field_penalty = {}
    if disc_penalty:  per_field_penalty["discipline"]    = disc_penalty
    if units_penalty: per_field_penalty["typical_units"] = units_penalty
    per_field_penalty = per_field_penalty or None
    fw = [(k, faculty_fields.get(k), w) for k, w in FACULTY_WEIGHTS.items()]
    faculty_score = _score(fw, per_field_penalty=per_field_penalty)
    # MC: faculty share (using same per-field scores + penalties) + MC share.
    mc_field_weight = MC_WEIGHTS_MC_SHARE / max(len(MC_NOT_YET_CAPTURED), 1)
    mc_fw = [(k, faculty_fields.get(k), w * MC_WEIGHTS_FACULTY_SHARE)
             for k, w in FACULTY_WEIGHTS.items()]
    mc_fw += [(k, mc_fields.get(k), mc_field_weight) for k in MC_NOT_YET_CAPTURED]
    mc_score = _score(mc_fw, per_field_penalty=per_field_penalty)
    return faculty_score, mc_score


# ─── tag generators ─────────────────────────────────────────────────────────

def _tags_for_mid(rec, faculty_fields, disc_bag=None, subject_map=None, top_disc=None,
                  disc_to_modal_subj4=None, mid_unit_modal=None, mid_top_div=None,
                  subj_disc_dist=None, subj_lex=None):
    tags = []
    # Recognized cross-disciplinary shared-COR courses (Undergraduate Research,
    # Work Experience, …): ONE course outline of record cross-listed under many
    # subjects BY DESIGN. Their discipline ("Interdisciplinary Studies") is an
    # intentional re-mint assignment (NOT an unreviewed seed draft), and the
    # over-merge / TOP-divergence / discipline-mismatch / seed-untouched rules
    # would all fire SPURIOUSLY. Fully exempt — return no tags. (crossdisc
    # re-mint, session 36; see kb/_apply_crossdisc_remint.py.)
    if rec.get("cross_disciplinary"):
        return tags
    if faculty_fields["discipline"]["state"] == "seed-untouched":
        tags.append("seed_untouched_discipline")
    if faculty_fields["discipline"]["state"] == "missing":
        tags.append("blank_discipline")
    if faculty_fields["description"]["state"] == "missing":
        tags.append("blank_description")
    elif faculty_fields["description"].get("value") == MEMBERS_CARRY:
        tags.append("description_not_carried")
    if rec.get("subject_spread", 0) >= 8 and (rec.get("confidence") or 1) < 0.6:
        tags.append("subject_spread_high_low_confidence")
    if not id_in_scheme(rec.get("course_id", ""), "M-ID"):
        tags.append("mid_id_off_scheme")
    # subject_collision_signal — within id_system="M-ID", the row's SUBJ4
    # is not the modal SUBJ4 for its discipline. Diagnostic for Phase 1e:
    # the 2026-05-22 re-mint synthesized SUBJ4 from each M-ID's modal local
    # college subject code, so the same discipline can end up with many
    # SUBJ4 variants across colleges (the canonical user-cited example:
    # 92 "Sign Language, American" M-IDs spread across 10 SUBJ4 codes —
    # ASL/AMSL/DEAF/SIGN/INT/INTR/ACCS/MULT/SL/SNLA). Rule 7 (revised) says
    # within id_system == "M-ID" all rows sharing a discipline share a
    # SUBJ4. Calibration target: ~7,200 pre-re-mint → 0 post-re-mint
    # (the cleanup receipt). NB: the suggested-fix target is the data-modal
    # SUBJ4 — once kb/discipline_canonical_subj4.json is curator-locked,
    # _classify_subject_collision can switch to read that file instead.
    if disc_to_modal_subj4 is not None:
        if _classify_subject_collision(rec, disc_to_modal_subj4):
            tags.append("subject_collision_signal")
    # discipline_title_mismatch — title shares ZERO tokens with the assigned
    # discipline's bag AND ≥2 tokens with some other discipline's bag. The
    # bag is bootstrapped from rows where discipline_source == "subject_map"
    # (the trust anchor — assigned because the lexicon's subject_map
    # unambiguously maps the subject code to that discipline). Phase B
    # seed-untouched rows are the target population, NOT the bootstrap set,
    # so the rule isn't self-circular. See _build_disc_bag() for the
    # construction; calibration: ~742 first-pass flags, leverage-ranked.
    if disc_bag is not None:
        if _classify_title_mismatch(rec, disc_bag):
            tags.append("discipline_title_mismatch")
    # generic_title_concrete_discipline — title is entirely course-format
    # scaffolding (SkillsUSA, Internship, Capstone, Clinical Experience, …)
    # but the assigned discipline is specific. Title alone can't justify
    # the discipline. Calibration: 44 first-pass flags, leverage-ranked.
    if _classify_generic_title_concrete_discipline(rec, subject_map):
        tags.append("generic_title_concrete_discipline")
    # top_discipline_disagreement — row's TOP code (per top_discipline_map.json)
    # maps to a different discipline than the assigned one. Cross-validation
    # signal; sister-discipline noise expected (Kinesiology vs PE etc.).
    # Calibration: 2,201 first-pass flags at m≥2 (379 at m≥5).
    if top_disc is not None:
        if _classify_top_discipline_disagreement(rec, top_disc):
            tags.append("top_discipline_disagreement")
    # subject_discipline_outlier — the row's assigned discipline is a small
    # minority of its LOCAL SUBJECT CODE cohort AND TOP/lexicon corroborate a
    # different discipline. Catches the "a title keyword overrode the real
    # field" mis-mint (HVAC M10FR = a DIESLTK/Diesel course mislabeled HVAC).
    # Uses the EFFECTIVE (curated-overlay) discipline and skips rows a curator
    # already set (state 'curated'), so it never re-flags a completed fix.
    if subj_disc_dist is not None and faculty_fields["discipline"].get("state") != "curated":
        if _classify_subject_discipline_outlier(
                rec, faculty_fields["discipline"].get("value"),
                subj_disc_dist, top_disc or {}, subj_lex or {}):
            tags.append("subject_discipline_outlier")
    # description_discipline_disagreement — description has ≥2 phrase matches
    # against a single discipline's SAFE_PHRASES list AND that discipline
    # differs from the assigned. Third cross-validation signal (after title
    # + TOP). Calibration: 78 first-pass flags. See DESC_RULES below.
    if _classify_description_discipline_disagreement(rec, DESC_RULES):
        tags.append("description_discipline_disagreement")
    # unit_anomaly — typical_units (the seed's representative pick) clearly
    # disagrees with the modal unit value across member colleges. Member-
    # level cross-validation; flags M-IDs where the seed picked the minority
    # number of units. Conservative guards (≥50% modal share, ≥0.5 gap).
    if mid_unit_modal is not None:
        if _classify_unit_anomaly(rec, mid_unit_modal):
            tags.append("unit_anomaly")
    # member_top_divergence — the M-ID's member colleges carry TOP codes
    # spanning ≥2 broad (2-digit) divisions with the minority divisions holding
    # ≥30% of members. The cross-discipline OVER-MERGE detector: a generic
    # title minted courses from structurally different program areas under one
    # identity (nursing "Leadership and Ethics" folded into an Admin-of-Justice
    # M-ID). Complements top_discipline_disagreement, which only checks the
    # M-ID's single representative TOP — it misses the case where the MEMBERS
    # diverge but the representative happens to match the discipline (the M1231
    # gap). Calibration: 1,299 flags at the 0.30 floor; ~57% carry no other
    # strong signal.
    if mid_top_div is not None:
        if _classify_member_top_divergence(rec, mid_top_div):
            tags.append("member_top_divergence")
    return tags


def _build_mid_unit_modal(memberships):
    """Build {course_id: (typ_count, total_members)} from the memberships
    file: how many member colleges offer the course at each unit value,
    used by the unit_anomaly rule.

    Stored as the raw distribution (Counter-ish dict) keyed by float unit
    value, since the classifier looks up `typical_units` specifically.
    Only M-IDs with ≥2 valid (non-null) member units are included —
    single-member rows can't have variance.
    """
    out = {}
    for mid, members in (memberships or {}).items():
        vals = [m.get("units") for m in (members or [])
                if isinstance(m.get("units"), (int, float)) and m.get("units") is not None]
        if len(vals) < 2:
            continue
        counts = defaultdict(int)
        for v in vals:
            counts[float(v)] += 1
        out[mid] = (dict(counts), len(vals))
    return out


def _classify_unit_anomaly(rec, mid_unit_modal):
    """True when the M-ID's typical_units represents fewer than half of
    member colleges — i.e., the seed's representative pick is a minority
    view because the M-ID groups colleges with substantially varying unit
    values.

    Surveying the data: every M-ID's typical_units IS the modal pick (the
    seed script at mint time was already optimal), so a "disagrees with
    modal" rule never fires. The meaningful signal is *variance* — when a
    consolidated course has members spread across many unit values, the
    typical_units is a representative pick of a noisy distribution rather
    than a clean consensus. Curators should review such M-IDs to confirm
    the cluster genuinely IS the same course (not over-merged across
    actually-different unit-load variants).

    Guards (conservative — keep false-positive rate low):
      - typical_units must be set
      - member distribution must exist (≥2 valid member units)
      - the count of members at typical_units must be < 50% of total. So
        a 2-member [3,4] split fires (1/2 = 50% does not count as ≥50%),
        a 3-member [3,3,4] does NOT fire (2/3 > 50%), and a 4-member
        [3,3,4,4] fires (2/4 = exactly 50%, not strict majority).
      - bucket lookup uses a 0.5-unit tolerance so 3.0 and 3.0 from
        different sources match cleanly (no floating-point noise).
    """
    typ = rec.get("typical_units")
    if typ is None:
        return False
    info = (mid_unit_modal or {}).get(rec.get("course_id"))
    if not info:
        return False
    counts, total = info
    typ_f = float(typ)
    # Sum counts at any unit value within 0.5 of typical_units (treats
    # 3.0 == 3.0 cleanly across float reps; legitimate 0.5-unit lab gaps
    # are still distinguished).
    typ_share = sum(n for v, n in counts.items() if abs(typ_f - v) < 0.5)
    # Strict majority: typ_share must EXCEED half of total. <= half fires.
    return typ_share * 2 <= total


# ─── member_top_divergence (cross-discipline over-merge detector) ──────────────
# Member top_code in the memberships file is "NNNN.NN: Program Title" (the
# embedded title is the TOP program name, not the MQ discipline) or a bare
# "NNNN.NN".
_MEMBER_TOP_RE = re.compile(r"^\s*(\d{4})(\.\d{2})?")


def _parse_member_top(s):
    """('NNNN.NN: Program Title') → ('NNNN.NN', 'Program Title').
    Returns (None, label_or_None) when no numeric code is present."""
    if not s:
        return None, None
    code, _, title = str(s).partition(":")
    m = _MEMBER_TOP_RE.match(code)
    if not m:
        return None, (title.strip() or None)
    return m.group(1) + (m.group(2) or ".00"), (title.strip() or None)


def _build_mid_top_divergence(memberships):
    """Per-M-ID member TOP-division spread, for the member_top_divergence rule.

    Returns {course_id: {"fams": {fam2: count}, "labels": {fam2: program_title},
    "n": n_top}} — ONLY for M-IDs whose members span ≥2 distinct 2-digit TOP
    divisions (others can't fire), keyed exactly like _build_mid_unit_modal.

    Why the 2-digit division (not the 4-digit program or the 6-digit code):
    TOP codes wobble within a division college-to-college — CLAUDE.md notes
    ~52% of consolidated M-IDs are TOP-mixed and "the coarser TOP digits are
    more stable." Cross-DIVISION divergence (e.g. 12xx Health vs 21xx Public
    & Protective Services) is the genuine over-merge signal. A useful side
    effect: most sister-discipline pairs the auditor otherwise has to suppress
    (Kinesiology/Physical Education both 0835, CIS/Computer Science both 07,
    Nursing/LVN both 1230) share a division, so this rule never fires on them —
    no SISTER_PAIRS list needed (a few cross-division sisters like Art↔Multimedia
    10↔06 remain; folded into the calibration follow-on).
    """
    out = {}
    for mid, members in (memberships or {}).items():
        fams = Counter()
        labels = defaultdict(Counter)
        n = 0
        for m in (members or []):
            code, title = _parse_member_top((m or {}).get("top_code"))
            if not code:
                continue
            n += 1
            fam = code[:2]
            fams[fam] += 1
            if title:
                labels[fam][title] += 1
        if n < 2 or len(fams) < 2:
            continue
        out[mid] = {
            "fams": dict(fams),
            "n": n,
            "labels": {f: lab.most_common(1)[0][0] for f, lab in labels.items()},
        }
    return out


def _classify_member_top_divergence(rec, mid_top_div):
    """True when an M-ID's member colleges carry TOP codes spanning ≥2 two-digit
    divisions AND the minority (non-dominant) divisions hold ≥30% of the
    TOP-carrying members.

    This is the cross-discipline OVER-MERGE detector. A generic title
    ("Ethics and Leadership", "Introduction to …") minted courses from
    structurally different program areas under one identity — the motivating
    case being Mission College's nursing "Leadership and Ethics" (TOP 1230.10)
    folded into the Administration-of-Justice M-ID CRIM M1231 because the title
    matched. Like unit_anomaly, it SURFACES the M-ID for curator review
    (members carry divergent TOP divisions → confirm it's one course, not an
    over-merge) rather than asserting a verdict — TOP codes vary by college.

    The 30% minority floor distinguishes a real divergence from a lone stray:
    a 9-vs-1 division split (minority 0.10) is likely one college's TOP miscode
    and does NOT fire; a 2-vs-1 (0.33) or 1-vs-1 (0.50) split does. Calibrated
    against the data — 0.30 captures the motivating cases (CRIM M1230/M1231,
    minority 0.33) and the near-even splits while excluding single strays in
    large clean M-IDs.
    """
    info = (mid_top_div or {}).get(rec.get("course_id"))
    if not info:
        return False
    n = info["n"]
    dominant = max(info["fams"].values())
    return (n - dominant) / n >= 0.30


def _build_disc_to_modal_subj4(courses):
    """Per-discipline modal SUBJ4 across M-ID rows.

    UMBRELLA DISCIPLINES are exempt: 'Foreign Languages' is an MQ umbrella whose
    SUBJ4 legitimately splits per language (FLSP/FLFR/… — the 2026-06-09 re-mint),
    so it is EXPECTED to span many SUBJ4s and must never fire
    subject_collision_signal. Skipping it here means it gets no modal → the rule
    can't fire on its M-IDs (keeps the 0-count honest, not by mis-sharing a SUBJ4).

    Returns {discipline: modal_subj4} for disciplines whose M-IDs span ≥2
    distinct SUBJ4 codes (the only ones where the collision rule can fire).
    Disciplines with a single SUBJ4 are omitted — no collision possible.
    Ties broken by lexical order (the canonical SUBJ4 will likely be
    curator-confirmed in kb/discipline_canonical_subj4.json before the
    Phase 1e re-mint applies; this map is the SEED basis only).
    """
    per_disc = defaultdict(Counter)
    for rec in courses.values():
        if rec.get("id_system") != "M-ID":
            continue
        d = rec.get("discipline")
        if d in UMBRELLA_DISCIPLINES:
            continue  # umbrella disciplines legitimately span many SUBJ4s — never collide
        s4 = rec.get("subject_4letter") or ""
        if not d or not s4:
            continue
        per_disc[d][s4] += 1
    out = {}
    for d, cnt in per_disc.items():
        if len(cnt) <= 1:
            continue
        # Counter.most_common is stable on counts; sort by (-count, key) for
        # deterministic tie-break across runs and environments.
        items = sorted(cnt.items(), key=lambda kv: (-kv[1], kv[0]))
        out[d] = items[0][0]
    return out


def _classify_subject_collision(rec, disc_to_modal_subj4):
    """Fire when the M-ID's SUBJ4 isn't the modal SUBJ4 for its discipline.

    Diagnostic for Phase 1e (SUBJ4-canonicalization re-mint). Returns True
    when the row's discipline has a known modal AND the row's SUBJ4 differs.
    """
    if rec.get("id_system") != "M-ID":
        return False
    disc = rec.get("discipline")
    s4 = rec.get("subject_4letter") or ""
    if not disc or not s4:
        return False
    modal = disc_to_modal_subj4.get(disc)
    if modal is None:
        return False
    return s4 != modal


def _bag_anchor(rec):
    """A row whose title may teach its discipline's bag: the subject map filled it, or a pile mint placed it through
    the subject map on an ordinary title. A pile mint on a generic-shell title (`pile_mint_shell`: practicum,
    tutoring, work experience...) never teaches a bag: its title names a format, not a field."""
    src = rec.get("discipline_source")
    if src == "subject_map":
        return True
    return src == "pile_mint" and rec.get("pile_mint_route") == "subject_map" and not rec.get("pile_mint_shell")


def _build_disc_bag(courses, lex):
    """Per-discipline token bag, bootstrapped from subject_map-sourced rows
    only (the trust anchor; `_bag_anchor`, which also admits a pile mint placed
    through the subject map on an ordinary title) + lexicon title_keywords +
    discipline-name tokens.

    Returns {discipline: set(tokens)}. Disciplines with no subject_map
    coverage and no lexicon entries still get a bag containing their own
    name tokens (so the rule can at least check name-overlap).
    """
    disc_titles = defaultdict(list)
    for cid, rec in courses.items():
        if not _bag_anchor(rec):
            continue
        if (rec.get("corroboration_members") or 0) < 2:
            continue
        d = rec.get("discipline")
        t = rec.get("common_title")
        if not d or not t:
            continue
        disc_titles[d].append(t)
    bag = {}
    for d, titles in disc_titles.items():
        b = _title_tokens(d)
        for t in titles:
            b.update(_title_tokens(t))
        b -= TITLE_GENERIC
        bag[d] = b
    # Augment with lexicon title_keywords (catches disciplines with no
    # subject_map coverage but explicit keyword rules).
    for entry in (lex or {}).get("title_keywords", []):
        d = entry.get("discipline")
        if not d:
            continue
        s = bag.setdefault(d, _title_tokens(d))
        for t in entry.get("any", []):
            s.update(_title_tokens(t))
    for e in (lex or {}).get("subject_map", {}).values():
        # entries are a plain discipline string OR the college-scoped form
        # {"discipline": ..., "colleges": [...]} (Session 45 — homonyms)
        d = e if isinstance(e, str) else (e or {}).get("discipline")
        if d and d not in bag:
            bag[d] = _title_tokens(d)
    return bag


def _classify_description_discipline_disagreement(rec, desc_rules):
    """Return desc-implied discipline if the row's description has ≥2
    matches against a single discipline's safe-phrase list AND that
    discipline ≠ the assigned one. Mirrors kb/_infer_disciplines_from_desc.py
    (SAFE_PHRASES + plurality/unique-winner), but raises the bar to ≥2
    total mentions so a single 'dental' word in a Philosophy Ethics
    description doesn't flag it as Dental Technology.

    Calibration: 78 flags at m≥2 (down from 192 with ≥1-mention V1 — the
    single-mention threshold produced too many false positives like
    "Ethics" → Dental, "Anatomy and Physiology" → EMT).

    desc_rules = [(compiled_regex, discipline), ...] — built once at
    audit start.
    """
    disc = rec.get("discipline")
    desc = rec.get("description")
    if not disc or not desc:
        return None
    if (rec.get("corroboration_members") or 0) < 2:
        return None
    hits = Counter()
    for pat, d in desc_rules:
        n = len(pat.findall(desc))
        if n:
            hits[d] += n
    if not hits:
        return None
    top = hits.most_common(2)
    if top[0][1] < 2:  # require ≥2 mentions of winning discipline
        return None
    if len(top) >= 2 and top[0][1] == top[1][1]:
        return None  # tie → skip
    if top[0][0] == disc:
        return None
    return top[0][0]


# SAFE_PHRASES: inlined copy of kb/_infer_disciplines_from_desc.py's set.
# Kept in sync manually — single source of truth lives in the inference
# script; if you edit there, mirror here (and re-validate against
# mq_disciplines.json).
_DESC_SAFE_PHRASES = [
    (["welding","gas tungsten arc","gas metal arc","shielded metal arc",
      "nondestructive testing","non-destructive testing"], "Welding"),
    (["automotive"], "Automotive Technology"),
    (["dental"], "Dental Technology"),
    (["phlebotomy"], "Health Care Ancillaries"),
    (["cosmetology"], "Cosmetology"),
    (["barbering"], "Barbering"),
    (["heating, ventilation","hvac","refrigeration"],
     "Air Conditioning, Refrigeration, Heating"),
    (["paramedic","emergency medical technician","basic life support",
      "advanced cardiac life support"], "Emergency Medical Technologies"),
    (["surgical technolog","operating room"], "Surgical Technology"),
    (["computer numerical control","cnc machin"], "Machine Tool Technology"),
    (["industrial robot","robotics"], "Robotics"),
    (["cybersecurity","cyber security","penetration testing"],
     "Computer Information Systems"),
    (["court reporting","stenograph"], "Court Reporting"),
    (["embalming","funeral service","funeral director","mortuary"],
     "Mortuary Science"),
    (["viticulture","enology"], "Agricultural Production"),
    (["solidworks","autocad","computer-aided drafting","computer aided drafting"],
     "Drafting/CADD"),
    (["photovoltaic"], "Environmental Technologies"),
    (["radiographic","fluoroscopy"], "Radiological Technology"),
    (["veterinary"], "Registered Veterinary Technician"),
    (["aircraft","airframe","flight instructor","private pilot"], "Aviation"),
    (["sonograph","ultrasound"], "Diagnostic Medical Technology"),
    (["upholster"], "Upholstering"),
    (["locksmith"], "Locksmithing"),
    (["gunsmith"], "Gunsmithing"),
    (["floral design"], "Ornamental Horticulture"),
    (["sign language interpret","american sign language"], "Sign Language, American"),
    (["pharmacy technician"], "Pharmacy Technology"),
]
DESC_RULES = [(re.compile(r"\b(?:" + "|".join(re.escape(t) for t in terms) + r")\b", re.I), d)
              for terms, d in _DESC_SAFE_PHRASES]


# Sister-discipline pairs — disciplines that are essentially synonymous or
# one is a specialization of the other. When the TOP code and the assigned
# discipline disagree but the disagreement is within a sister pair, suppress
# the flag (the curator's choice between them is stylistic, not a
# misassignment). Data-driven: identified from the top-25 disagreement
# pairs by row count. The pairs are stored as frozensets so the lookup is
# order-independent. Edit this set as curators identify more synonyms.
SISTER_PAIRS = {
    frozenset({"Kinesiology", "Physical Education"}),                  # 554 rows
    frozenset({"Computer Information Systems", "Computer Science"}),   #  95
    frozenset({"Carpentry", "Construction Technology"}),               #  75
    frozenset({"Commercial Music", "Music"}),                          #  70
    frozenset({"Stagecraft", "Theater Arts"}),                         #  63
    frozenset({"Business", "Office Technologies"}),                    #  41
    frozenset({"Construction Management", "Construction Technology"}), #  40
    frozenset({"Drama/Theater Arts", "Theater Arts"}),                 #  40
    frozenset({"Art", "Graphic Arts"}),                                #  37
    frozenset({"Culinary Arts/Food Technology",
               "Dietetics/Nutritional Science"}),                      #  36
    frozenset({"Law", "Legal Assisting"}),                             #  36
    frozenset({"Business", "Small Business Development"}),             #  34
    frozenset({"Film and Media Studies", "Media Production"}),         #  32
    frozenset({"Art", "Multimedia"}),                                  #  31
    frozenset({"Chicano Studies", "Ethnic Studies"}),                  #  31
    frozenset({"Computer Information Systems", "Office Technologies"}), # 25
    frozenset({"Sign Language, American",
               "Sign Language/ English Interpreting"}),                #  25
    frozenset({"Licensed Vocational Nursing", "Nursing"}),             #  24
    frozenset({"Graphic Arts", "Multimedia"}),                         #  20
    frozenset({"Business", "Management"}),                             #  18
    frozenset({"Business", "Marketing"}),                              #  17
}


def _classify_top_discipline_disagreement(rec, top_disc):
    """Return alt-discipline if the row's TOP code maps to a different
    discipline than the assigned one AND the pair isn't in SISTER_PAIRS.
    CLAUDE.md notes TOP codes 'vary by college so they're an intent signal,
    not ground truth' — and many disagreements are between synonymous /
    specialist-generalist disciplines (Kinesiology vs PE, Art vs Graphic
    Arts), so the SISTER_PAIRS suppression cuts ~1,100 rows of noise.

    Calibration history:
      V1 no SISTER_PAIRS → 2,201 flags (550+ were Kinesiology↔PE alone)
      V2 with SISTER_PAIRS → ~1,100 flags (more actionable)

    Returns the TOP-implied discipline if the rule fires; None otherwise.
    """
    disc = rec.get("discipline")
    if not disc:
        return None
    if (rec.get("corroboration_members") or 0) < 2:
        return None
    top = rec.get("top_code")
    if not top or top not in top_disc:
        return None
    if top_disc[top] == disc:
        return None
    if frozenset({disc, top_disc[top]}) in SISTER_PAIRS:
        return None
    return top_disc[top]


def _norm_subj_code(s):
    """Normalize a local subject code the way the subject→discipline lexicon
    keys are normalized: uppercase, alphanumerics only ('DIES-LTK' → 'DIESLTK',
    'Auto Tech' → 'AUTOTECH')."""
    return re.sub(r"[^A-Z0-9]", "", (s or "").upper())


def _build_subject_disc_dist(courses, singletons, curation):
    """Per-local-subject-code discipline distribution across ALL minted M-IDs
    (clusters + singletons), using the EFFECTIVE discipline (a curator overlay
    in kb_curation wins over the inferred value, so a just-corrected row can't
    skew its own cohort). Powers subject_discipline_outlier.

    Keyed by normalized subject code; only cohorts with ≥4 members are kept — a
    subject needs a stable modal before an outlier is meaningful.
    """
    dist = defaultdict(Counter)
    for src in (courses, singletons):
        for cid, rec in src.items():
            if rec.get("id_system", "M-ID") != "M-ID":
                continue
            s = _norm_subj_code(rec.get("subject"))
            eff = (curation.get(cid) or {}).get("discipline") or rec.get("discipline")
            if s and eff:
                dist[s][eff] += 1
    return {s: c for s, c in dist.items() if sum(c.values()) >= 4}


def _classify_subject_discipline_outlier(rec, eff_disc, subj_dist, top_disc, subj_lex):
    """Return the corrected discipline when a minted course is a clear OUTLIER
    for its LOCAL SUBJECT CODE cohort AND an independent signal (TOP code or the
    curated subject→discipline lexicon) corroborates that same correction.

    The gap this fills: top_discipline_disagreement skips singletons
    (corroboration_members < 2), yet the subject code — not the TOP code — is
    often the trustworthy signal ('DIESLTK' is unambiguously Diesel even where
    the TOP code drifts). Archetype: HVAC M10FR (LA Trade DIESLTK 122C) minted
    SUBJ4=HVAC / disciplined 'Air Conditioning…' because the title word 'HVAC'
    overrode the field, while its 28 DIESLTK cohort-mates are Diesel.

    Fires when, for the row's normalized subject code:
      * the cohort (≥4 rows) has a dominant discipline (≥40%) that ISN'T the
        assigned one and isn't a SISTER_PAIRS synonym, AND
      * the assigned discipline is a small minority (≤3 rows AND ≤15%), AND
      * the TOP code OR the curated lexicon independently implies a DIFFERENT
        (non-sister) discipline than the assigned one.
    Returns the cohort-modal discipline (the suggested correction); None else.
    """
    disc = eff_disc
    if not disc:
        return None
    s = _norm_subj_code(rec.get("subject"))
    cnt = subj_dist.get(s)
    if not cnt:
        return None
    total = sum(cnt.values())
    modal, mcount = sorted(cnt.items(), key=lambda kv: (-kv[1], kv[0]))[0]
    if modal == disc or frozenset({modal, disc}) in SISTER_PAIRS:
        return None
    a = cnt.get(disc, 0)
    if not (mcount / total >= 0.40 and a <= 3 and a / total <= 0.15):
        return None
    # An independent signal must CORROBORATE the cohort modal (the suggested
    # correction) — i.e. the TOP code or the curated lexicon must point at the
    # SAME discipline the cohort does, not merely disagree with the assigned
    # one. This two-signals-agree bar is what separates a real mis-mint from a
    # noisy cohort built on an ambiguous local subject code (the 'OT' = Office
    # Technologies vs Occupational Therapy trap).
    top_imp = top_disc.get(_normalize_top(rec.get("top_code")))
    lex_imp = subj_lex.get(s)
    if modal not in (top_imp, lex_imp):
        return None
    return modal


def _classify_generic_title_concrete_discipline(rec, subject_map):
    """Return True if the title is entirely composed of STRICT_GENERIC_TITLE
    tokens (course-format scaffolding with zero discipline signal) but the
    assigned discipline is SPECIFIC. Typical fix: blank the discipline so
    the curator can decide — the title can't justify a discipline.

    Guards:
      * skip Verified / curated (caller's responsibility — already filtered)
      * skip blank discipline (different rule covers it)
      * skip if assigned discipline is itself a generic catch-all
      * skip singletons (corroboration_members < 2)
      * skip if the row's subject is in the lexicon's subject_map and maps
        to the assigned discipline (positive subject-code evidence — the
        assignment is corroborated even with a generic title)
      * skip if the title has no tokens (e.g. punctuation-only)

    Example flag: AB M1012 "SkillsUSA" assigned to Auto Body Technology.
    SkillsUSA is a competition program label; doesn't say which discipline.
    """
    disc = rec.get("discipline")
    title = rec.get("common_title") or ""
    if not disc or not title:
        return False
    if disc in GENERIC_DISCIPLINES:
        return False
    if (rec.get("corroboration_members") or 0) < 2:
        return False
    t = _title_tokens(title)
    if not t:
        return False
    if not (t <= STRICT_GENERIC_TITLE):
        return False
    # subject_map corroboration guard — if subject unambiguously maps to
    # this discipline per the lexicon, the title-generic-ness is moot.
    subj = rec.get("subject") or ""
    if subject_map and subject_map.get(subj) == disc:
        return False
    return True


def _classify_merge_into_orphan(merge_into, source_id, courses, singletons,
                                anchors=frozenset()):
    """True when a curation `merge_into` target can't be resolved to any
    known identity in the staging KB.

    A target is RESOLVABLE when it's:
      * an existing M-ID key in `courses`, OR
      * an existing singleton key in `singletons`, OR
      * an OFFICIAL anchor id in `anchors` — common_courses.json keys plus the
        C-ID/CCN reference catalogs (since 2026-06-10 curators merge variant
        M-IDs INTO the official id — "rely on the C-ID/CCN as the common
        course reference"), OR
      * a `UC-CUR-*` synthetic cluster id — these are self-defining by
        construction (pointing to one IS what makes it a cluster), so we
        trust the prefix even when only one entry currently points there.

    Skips self-pointers (`merge_into == source_id`) — that's a cycle bug,
    different rule.

    The rule is preventive infrastructure — when a future re-mint leaves a
    dangling pointer, or a hand-edit misspells a target id, the next audit
    run catches it (the 2026-06-10 `PHYS M1265` ghost was exactly this).
    """
    if not merge_into:
        return False
    if merge_into == source_id:
        return False
    if merge_into in courses:
        return False
    if merge_into in singletons:
        return False
    if merge_into in anchors:
        return False
    if merge_into.startswith("UC-CUR-"):
        return False
    if Z_ID_RE.match(merge_into):
        return True    # the Z band retired 2026-09-03: a Z target is a dangling pointer
    return True


def _curation_orphan_tags(cur, source_id, courses, singletons, anchors=frozenset()):
    """Tags derived from the curation entry (not the record). Kept separate
    from `_tags_for_mid` / `_tags_for_cluster` because curation-based rules
    apply uniformly across both row kinds — clusters can also carry their
    own `merge_into` (cluster-chain) curation entry that needs the same
    integrity check.
    """
    tags = []
    if cur:
        mi = cur.get("merge_into")
        if mi and _classify_merge_into_orphan(mi, source_id, courses, singletons, anchors):
            tags.append("merge_into_orphan")
    return tags


def _classify_title_mismatch(rec, disc_bag):
    """Return suggested-alt discipline name if the row's title strongly
    suggests a discipline other than the one assigned, else None.

    Guards:
      * skip if assigned discipline not in our bag (no signal to compare)
      * skip if corroboration_members < 2 (singletons too noisy)
      * skip if subject_spread >= 8 (over-merged — own rule)
      * skip if top_code is 4930.* (ESL/basic-skills catch-all)
      * skip if title has < 2 content tokens
      * skip if title has no distinctive (non-generic) tokens
    Fire iff:
      * title ∩ assigned_disc_bag == ∅
      * AND ∃ other discipline whose bag has ≥ 2 title tokens (strong signal)
    """
    disc = rec.get("discipline")
    if not disc or disc not in disc_bag:
        return None
    if (rec.get("corroboration_members") or 0) < 2:
        return None
    if (rec.get("subject_spread") or 0) >= 8:
        return None
    if (rec.get("top_code") or "").startswith("4930."):
        return None
    title = rec.get("common_title") or ""
    t = _title_tokens(title)
    if len(t) < 2:
        return None
    distinctive = t - TITLE_GENERIC
    if not distinctive:
        return None
    if t & disc_bag[disc]:
        return None  # assigned discipline has positive support — not a mismatch
    best_alt, best_n = None, 0
    for d, b in disc_bag.items():
        if d == disc:
            continue
        n = len(t & b)
        if n > best_n:
            best_alt, best_n = d, n
    if best_n < 2:
        return None
    return best_alt


def _tags_for_cluster(cluster_id, faculty_fields, members_resolved,
                      members_dropped, colleges_touched):
    tags = []
    blanks = [k for k, f in faculty_fields.items()
              if f["state"] in ("missing", "aggregated-varied")
              and k in ("credit_status", "typical_units", "top_code", "confidence")]
    if blanks:
        # Was any of those aggregatable (≠ varied)? Then the render is the bug.
        if any(faculty_fields[k]["state"] in ("aggregated-unanimous", "aggregated-modal")
               for k in ("credit_status", "typical_units", "top_code", "confidence")):
            tags.append("cluster_blanks_when_aggregatable")
        else:
            tags.append("cluster_members_too_sparse")
    _uc_cur = cluster_id.startswith("UC-CUR-")
    _z = bool(Z_ID_RE.match(cluster_id))
    if _uc_cur:
        # Only the TRANSIENT UC-CUR-* placeholder is off-scheme now — Z is the
        # intended synthetic-Unified format (2026-06-15 re-mint), so it never
        # fires this tag.
        tags.append("cluster_id_off_scheme")
    if _uc_cur or _z:
        # Ripeness for M-ID promotion: ≥3 members, ≥2 colleges (we know singletons
        # contribute distinct colleges; M-ID members contribute ≥1 each → so ≥2
        # distinct members carrying college signal is enough corroboration).
        if members_resolved >= 3 and len(colleges_touched) >= 1:
            # ≥1 because the M-ID-only members may not have surfaced their
            # college roster here; conservative gate. Tighten when we wire
            # M-ID member-college rosters via memberships.
            tags.append("uc_cur_ripe_for_promotion")
    if members_dropped:
        tags.append("cluster_member_unresolved")
    return tags


# ─── main ────────────────────────────────────────────────────────────────────

def audit(use_receipts=True, with_before=True):
    """(cards, flags, before): every card scored, the course flags, and the same cards scored with no receipt applied
    (None when with_before is off or use_receipts is off). Reads committed files only; writes nothing."""
    courses = load("coci_minted_courses.json")["courses"]
    singletons = load("coci_minted_singletons.json")["courses"]
    # Official anchor ids — valid merge_into targets since curators fold
    # variant M-IDs INTO the C-ID/CCN (2026-06-10): curated anchors + the
    # C-ID descriptor + CCN reference catalogs. Missing files -> empty set.
    anchor_ids = set()
    try:
        anchor_ids |= set((load("common_courses.json") or {}).keys())
    except (IOError, ValueError):
        pass
    try:
        _cidd = load(os.path.join("reference", "cid_descriptors.json")) or {}
        anchor_ids |= {str(d.get("descriptor") or "").strip()
                       for d in _cidd.get("descriptors", []) if d.get("descriptor")}
    except (IOError, ValueError):
        pass
    try:
        _ccnd = load(os.path.join("reference", "ccn_courses.json")) or {}
        anchor_ids |= {c.get("ccn") for c in _ccnd.get("courses", []) if c.get("ccn")}
    except (IOError, ValueError):
        pass
    curation_blob = load("coci_curation.json")
    curation = curation_blob.get("curations", {}) or {}
    # Lexicon used for the discipline_title_mismatch rule's bag construction.
    # Missing/empty lexicon → rule falls back to just the discipline name tokens.
    try:
        lex = load("discipline_inference.json")
    except FileNotFoundError:
        lex = {}
    disc_bag = _build_disc_bag(courses, lex)
    # Flatten college-scoped entries ({"discipline": ..., "colleges": [...]},
    # Session 45) to their discipline for the corroboration guard: minority-
    # side rows no longer carry the scoped discipline, so the flat view can't
    # mis-corroborate them.
    subject_map = {k: (v if isinstance(v, str) else (v or {}).get("discipline"))
                   for k, v in ((lex or {}).get("subject_map", {})).items()}
    # TOP code → discipline lookup for the top_discipline_disagreement rule.
    # Drop None entries (deliberately-blank catch-all codes per CLAUDE.md §10)
    # and the 4930.* ESL/basic-skills bucket.
    try:
        _top_blob = load("top_discipline_map.json")
        top_disc = {k: v for k, v in (_top_blob.get("map") or {}).items()
                    if v is not None and not k.startswith("4930.")}
    except FileNotFoundError:
        top_disc = {}
    # Per-discipline modal SUBJ4 for the subject_collision_signal rule (Phase 1e).
    disc_to_modal_subj4 = _build_disc_to_modal_subj4(courses)
    # Per-local-subject-code discipline distribution + normalized subject lexicon
    # for the subject_discipline_outlier rule (built over clusters + singletons).
    subj_disc_dist = _build_subject_disc_dist(courses, singletons, curation)
    subj_lex = {_norm_subj_code(k): v for k, v in subject_map.items() if v}

    # Per-M-ID modal member-unit value for the unit_anomaly rule. Loaded
    # from the memberships file; skips gracefully when the file is absent
    # (rule simply doesn't fire — no false-positive surface).
    try:
        memberships = (load("coci_minted_memberships.json") or {}).get("memberships") or {}
    except FileNotFoundError:
        memberships = {}
    mid_unit_modal = _build_mid_unit_modal(memberships)
    # Per-M-ID member TOP-division spread for the member_top_divergence rule.
    mid_top_div = _build_mid_top_divergence(memberships)
    # discipline → set of 2-digit TOP divisions that map to it (inverted from
    # top_disc). Used only to flag the "mis-disciplined" subset in the report
    # (the assigned discipline isn't even the members' plurality division) —
    # not part of the fire/no-fire decision, so the incomplete map is harmless.
    disc_to_fams = defaultdict(set)
    for _code, _disc in (top_disc or {}).items():
        disc_to_fams[_disc].add(_code[:2])

    # Build cluster targets from merge_into.
    cluster_members = defaultdict(list)  # cluster_id -> [member_id, ...]
    for mid, c in curation.items():
        tgt = (c or {}).get("merge_into")
        if tgt:
            cluster_members[tgt].append(mid)

    # The Courses List's college courses per card, for the zero-courses cap.
    try:
        list_doc = _flags.loadjs(os.path.join(os.path.dirname(HERE), "unified_courses_members.js")) if _flags else None
    except (IOError, ValueError):
        list_doc = None
    list_counts = _list_member_counts(list_doc, curation)
    # The curation receipts beside the overlay (see _load_receipts).
    receipts = _load_receipts(courses, singletons, curation, memberships, list_doc, curation_blob.get(BULK_CONFIRMS_KEY))

    # The cards whose member courses carry a description (S811): blank_description counts a card only when none does.
    try:
        member_desc_ids = _member_desc_ids(os.path.join(os.path.dirname(HERE), "unified_courses_member_desc.js"))
    except (IOError, ValueError):
        member_desc_ids = set()

    def build(receipts):
        """Every card, scored with these receipts. An empty set scores the cards as they stood before the
        receipts counted, so the stats can say how many cards the credit moved and that none moved down."""
        cards = []

        # ── M-IDs ─────────────────────────────────────────────────────────
        for course_id, rec in courses.items():
            cur = curation.get(course_id)
            faculty = {
                "discipline":    _classify_mid_discipline(rec),
                "credit_status": _classify_mid_credit(rec),
                "typical_units": _classify_mid_units(rec),
                "top_code":      _classify_mid_top(rec),
                "confidence":    _classify_mid_conf(rec),
                "description":   _classify_mid_description(rec, course_id in member_desc_ids),
            }
            _apply_curation_overlay(None, faculty, cur)
            _apply_receipts(course_id, faculty, receipts)
            # All MC fields are not_yet_captured for every row right now (SLO
            # ingestion deferred), so we don't inline that block per-row — it's
            # listed once in the metadata header. When any MC field graduates to
            # a non-default state for any row, inline ONLY that field here.
            # Compute tags FIRST so per-tag penalties can be folded into the score.
            # See TAG_PENALTY_ON_DISCIPLINE — multiple discipline cross-validation
            # signals firing on one row depress its faculty_trust_score (instead
            # of all states-equal rows getting the same score regardless of how
            # much evidence accumulated against them).
            tags = _tags_for_mid(rec, faculty, disc_bag=disc_bag,
                                 subject_map=subject_map, top_disc=top_disc,
                                 disc_to_modal_subj4=disc_to_modal_subj4,
                                 mid_unit_modal=mid_unit_modal, mid_top_div=mid_top_div,
                                 subj_disc_dist=subj_disc_dist, subj_lex=subj_lex)
            tags += _curation_orphan_tags(cur, course_id, courses, singletons, anchor_ids)
            mc = {}
            f_score, m_score = _compute_scores(faculty, _virtual_mc(mc), tags=tags)
            f_score = _no_member_cap(course_id, tags, f_score, list_counts, curation)
            card = {
                "row_id": course_id,
                "row_kind": "Course",
                "id_system": rec.get("id_system", "M-ID"),
                "title": rec.get("common_title"),
                "subject": rec.get("subject"),
                "leverage": {
                    "members": rec.get("corroboration_members") or 0,
                    "source_colleges": rec.get("source_college_count") or 0,
                    "subject_spread": rec.get("subject_spread") or 0,
                },
                "faculty_fields": faculty,
                "faculty_trust_score": f_score,
                "mc_ready_score":      m_score,
                "faculty_readiness":   tier_of(f_score),
                "mc_readiness":        tier_of(m_score),
                "tags": tags,
            }
            # Re-key provenance (Session 54): if a FLAGGED row's SUBJ4 was changed by
            # a prior re-key (the SUBJ4 fold's _subj4_fold_from carries a DIFFERENT
            # SUBJ4), surface that prior identity so a curator can tell a deliberate
            # cross-discipline re-key (e.g. an ex-CISC → BUSI subject_collision row)
            # from a real misassignment — without digging into the staging file.
            if tags:
                _ff = rec.get("_subj4_fold_from") or rec.get("_remint_from") or ""
                _s4 = rec.get("subject_4letter") or ""
                if _ff and _s4 and not _ff.replace("M-ID ", "").startswith(_s4 + " "):
                    card["rekey"] = _ff
            # subject_discipline_outlier: surface the cohort-implied correction so
            # the Unified Courses tab can pre-fill it in the bulk re-discipline UI.
            if "subject_discipline_outlier" in tags:
                _alt = _classify_subject_discipline_outlier(
                    rec, faculty["discipline"].get("value"), subj_disc_dist, top_disc, subj_lex)
                if _alt:
                    card["suggested_fix"] = {"discipline": _alt}
            if cur:
                card["reviewed_by"] = cur.get("reviewed_by")
                card["reviewed_at"] = cur.get("reviewed_at")
            if mc:
                card["mc_fields"] = mc
            # member_top_divergence detail (report-only; lives on the full card, not
            # the slim latest.json summary) — the member TOP-division breakdown +
            # whether the assigned discipline is the members' plurality division.
            if "member_top_divergence" in tags:
                info = mid_top_div[course_id]
                fams_sorted = sorted(info["fams"].items(), key=lambda kv: (-kv[1], kv[0]))
                dominant_fam = fams_sorted[0][0]
                assigned_fams = disc_to_fams.get(rec.get("discipline"))
                card["audit_detail"] = {
                    "member_top_divergence": {
                        "n": info["n"],
                        "minority_share": round((info["n"] - fams_sorted[0][1]) / info["n"], 2),
                        "divisions": [{"fam": f, "count": c,
                                       "label": info["labels"].get(f, f)} for f, c in fams_sorted],
                        # True when the assigned discipline's division(s) don't include
                        # the members' plurality division — the highest-severity subset.
                        "assigned_is_minority": bool(assigned_fams) and dominant_fam not in assigned_fams,
                    }
                }
            cards.append(card)

        # ── Unified merge targets ─────────────────────────────────────────
        for cluster_id, members in cluster_members.items():
            cur = curation.get(cluster_id) or {}
            agg_fields, n_resolved, n_dropped = _classify_cluster_fields(
                cluster_id, members, courses, singletons)
            # Unified-row discipline comes from curation if present (it's the curator's
            # chosen unified discipline), else from majority of members.
            if cur.get("discipline"):
                agg_fields["discipline"] = {"state": "curated", "value": cur["discipline"]}
            else:
                disc_state, disc_val, disc_spread = _agg_field(
                    [(courses.get(m) or singletons.get(m) or {}).get("discipline") for m in members])
                agg_fields["discipline"] = {"state": disc_state, "value": disc_val}
                if disc_spread:
                    agg_fields["discipline"]["spread"] = disc_spread

            _apply_receipts(cluster_id, agg_fields, receipts)
            colleges = _cluster_member_colleges(members, courses, singletons)
            tags = _tags_for_cluster(cluster_id, agg_fields, n_resolved, n_dropped, colleges)
            tags += _curation_orphan_tags(cur, cluster_id, courses, singletons, anchor_ids)
            mc = {}
            f_score, m_score = _compute_scores(agg_fields, _virtual_mc(mc), tags=tags)
            card = {
                "row_id": cluster_id,
                "row_kind": "Unified",
                "id_system": "Unified",
                "title": cur.get("unified_title"),
                "leverage": {
                    "members": n_resolved,
                    "members_dropped": n_dropped,
                    "source_colleges_known": len(colleges),
                },
                "members": members,
                "faculty_fields": agg_fields,
                "faculty_trust_score": f_score,
                "mc_ready_score":      m_score,
                "faculty_readiness":   tier_of(f_score),
                "mc_readiness":        tier_of(m_score),
                "tags": tags,
                "reviewed_by": cur.get("reviewed_by"),
                "reviewed_at": cur.get("reviewed_at"),
                "suggested_fix": _build_cluster_fix(cluster_id, agg_fields),
            }
            if mc:
                card["mc_fields"] = mc
            cards.append(card)

        # ── Singletons: the ONE cross-cutting mis-mint signal ─────────────
        # Phase 1a is otherwise cluster-only (singletons are too noisy for the full
        # rule set), but subject_discipline_outlier is worth surfacing for
        # singletons — that's exactly where the HVAC M10FR class lives (single-
        # member minted courses the cluster-only rules never see). Each flagged
        # singleton gets a card carrying ONLY this tag.
        for course_id, rec in singletons.items():
            cur = curation.get(course_id)
            faculty = {
                "discipline":    _classify_mid_discipline(rec),
                "credit_status": _classify_mid_credit(rec),
                "typical_units": _classify_mid_units(rec),
                "top_code":      _classify_mid_top(rec),
                "confidence":    _classify_mid_conf(rec),
                "description":   _classify_mid_description(rec),
            }
            _apply_curation_overlay(None, faculty, cur)
            if faculty["discipline"].get("state") == "curated":
                continue  # curator already set it — never re-flag a completed fix
            _apply_receipts(course_id, faculty, receipts)  # after the guard: a confirmed singleton stays counted
            alt = _classify_subject_discipline_outlier(
                rec, faculty["discipline"].get("value"), subj_disc_dist, top_disc, subj_lex)
            if not alt:
                continue
            tags = ["subject_discipline_outlier"]
            f_score, m_score = _compute_scores(faculty, _virtual_mc({}), tags=tags)
            card = {
                "row_id": course_id,
                "row_kind": "Singleton",
                "id_system": rec.get("id_system", "M-ID"),
                "title": rec.get("common_title"),
                "subject": rec.get("subject"),
                "leverage": {
                    "members": rec.get("corroboration_members") or 1,
                    "source_colleges": rec.get("source_college_count") or 1,
                    "subject_spread": rec.get("subject_spread") or 0,
                },
                "faculty_fields": faculty,
                "faculty_trust_score": f_score,
                "mc_ready_score":      m_score,
                "faculty_readiness":   tier_of(f_score),
                "mc_readiness":        tier_of(m_score),
                "tags": tags,
                "suggested_fix": {"discipline": alt},
            }
            if cur:
                card["reviewed_by"] = cur.get("reviewed_by")
                card["reviewed_at"] = cur.get("reviewed_at")
            cards.append(card)
        return cards


    # ── outputs ───────────────────────────────────────────────────────
    flags = None
    if _flags:
        titles = {k: v.get("common_title") for k, v in courses.items() if isinstance(v, dict) and v.get("common_title")}
        titles.update({k: v.get("unified_title") for k, v in curation.items()
                       if isinstance(v, dict) and v.get("unified_title")})
        flags = _flags.load_flags(os.path.dirname(HERE), titles=titles)
    cards = build(receipts if use_receipts else {})
    # The same cards with no receipt applied: the before of the before-and-after the stats carry.
    before = (build({}) if receipts else cards) if (use_receipts and with_before) else None
    return cards, flags, before


def main(argv=None):
    import argparse
    ap = argparse.ArgumentParser(description="The row Trust-Card auditor: writes kb/row_audit/latest.json.")
    ap.add_argument("--latest-only", action="store_true",
                    help="write kb/row_audit/latest.json alone, no dated report (the Commons rebuild on main)")
    ap.add_argument("--if-changed", action="store_true",
                    help="leave latest.json as it is when nothing but its time stamp would move")
    args = ap.parse_args(argv)
    cards, flags, before = audit()
    _write_outputs(cards, flags, before, latest_only=args.latest_only, if_changed=args.if_changed)


def _build_cluster_fix(cluster_id, fields):
    """Emit a suggested-fix payload shaped for _apply_curation.py to consume
    later (Phase 1b). Only includes fields whose state is aggregated-* with a
    real value — never proposes a value for varied/missing fields."""
    apply_map = {}
    for k in ("credit_status", "typical_units", "top_code", "confidence"):
        f = fields.get(k) or {}
        if f.get("state") in ("aggregated-unanimous", "aggregated-modal") and f.get("value") is not None:
            apply_map[k] = f["value"]
    if not apply_map:
        return None
    return {
        "type": "aggregate_from_members",
        "rationale": "Unified merge-target row was rendered with blank fields; members carry "
                     "consistent enough values to synthesize a representative.",
        "apply": apply_map,
    }


def _write_outputs(cards, flags=None, before=None, latest_only=False, if_changed=False):
    if not os.path.isdir(OUT):
        os.makedirs(OUT)

    # ── JSON ─────────────────────────────────────────────────────────
    # Two outputs:
    #
    #   latest.json — slim, committed. One terse "summary" record per row
    #     (short keys for size), PLUS full breakdowns inlined for every
    #     Unified merge-target row (small population, large per-row value). This is what
    #     the Phase 1b UI consumes and what git captures day-to-day.
    #
    #   <date>.full.json — heavy, gitignored. Every card with its full
    #     faculty_fields breakdown — for local debugging / one-off inspection.
    #     Not in git; we don't need 12MB of detail in history when the MD
    #     report carries the story and latest.json carries the actionable data.

    metadata = {
        "_generated_at": NOW_ISO,
        "_generated_by": "kb/_row_audit.py (Phase 1a — trust-card auditor)",
        "_scope": "M-ID + Unified merge targets (full rule set); singletons carry ONLY the subject_discipline_outlier signal; C-ID/CCN reference anchors excluded",
        "_rules_active": [
            "seed_untouched_discipline", "blank_discipline", "blank_description", "description_not_carried",
            "subject_spread_high_low_confidence", "mid_id_off_scheme",
            "discipline_title_mismatch", "generic_title_concrete_discipline",
            "top_discipline_disagreement", "description_discipline_disagreement",
            "subject_discipline_outlier",
            "subject_collision_signal", "unit_anomaly", "member_top_divergence",
            "merge_into_orphan",
            "cluster_blanks_when_aggregatable", "cluster_members_too_sparse",
            "cluster_id_off_scheme", "uc_cur_ripe_for_promotion",
            "cluster_member_unresolved",
        ],
        "_field_state_score": STATE_SCORE,
        "_faculty_weights": FACULTY_WEIGHTS,
        "_mc_not_yet_captured": MC_NOT_YET_CAPTURED,
        "_mc_excludes": ["transferability", "degree_applicability"],
        "_mc_excludes_note": "M-IDs intentionally do not claim transferability "
                             "(that's TMC territory, requiring CIAC intersegmental "
                             "approval). Including these in MC scoring would muddy "
                             "the waters and reintroduce the UC-defaults trap "
                             "M-IDs were designed to avoid.",
        "_readiness_tiers": READINESS_TIERS,
        "_summary_schema": {
            "id":   "row_id",
            "k":    "row_kind ('C'=Course, 'X'=Unified merge target, 'S'=Singleton)",
            "lev":  "leverage.members",
            "fts":  "faculty_trust_score",
            "mcs":  "mc_ready_score (Model Curriculum readiness)",
            "fr":   "faculty_readiness tier",
            "mcr":  "mc_readiness tier",
            "tags": "rule tags fired on this row",
            "fl":   "course flags on this card, in order (kb/_flags.py: retired, merged, inactive, not_applicable)",
            "nc":   "1 when a flag takes the card out of every count, waiting pile, to-do and fetch plan",
            "mi":   "a merged card's target (its colleges are counted there)",
            "note": "the full note, only on a flagged card a person's review keeps in the counts",
        },
        "_flags_rule": "Sam, 2026-11-17: flag the record, never delete it; take flagged records out of counts, "
                       "waiting piles, to-dos and fetch plans. Every row is still written; stats count the distinct "
                       "cards no flag takes out.",
        "_flag_notes": (dict(_flags.NOTES, not_applicable=_flags.NA_CARD_NOTES) if _flags else {}),
    }

    def _summary(c):
        s = {
            "id":   c["row_id"],
            "k":    {"Course": "C", "Unified": "X", "Singleton": "S"}.get(c["row_kind"], "C"),
            "lev":  c["leverage"].get("members", 0),
            "fts":  c["faculty_trust_score"],
            "mcs":  c["mc_ready_score"],
            "fr":   c["faculty_readiness"],
            "mcr":  c["mc_readiness"],
            "tags": c["tags"],
        }
        if c.get("rekey"):
            s["rk"] = c["rekey"]   # prior cross-SUBJ4 identity (re-key provenance)
        if flags is not None and flags.kinds(c["row_id"]):
            s["fl"] = flags.kinds(c["row_id"])
            if "merged" in s["fl"]:
                s["mi"] = flags.merged.get(c["row_id"])
            if flags.counted(c["row_id"]):
                s["note"] = flags.note(c["row_id"])   # a person's ruling keeps it in: the note says so
            else:
                s["nc"] = 1
        # Inline the suggested correction wherever we computed one (flagged
        # subject_discipline_outlier rows on any kind) — small subset, high value
        # for the tab's bulk re-discipline pre-fill.
        if c.get("suggested_fix"):
            s["suggested_fix"] = c["suggested_fix"]
        # Unified merge targets: also inline the full breakdown — there are only
        # a handful, and Phase 1b's "Repair from members" action needs the
        # suggested_fix payload and the per-field state.
        if c["row_kind"] == "Unified":
            s["title"] = c.get("title")
            s["faculty_fields"] = c["faculty_fields"]
            s["members"] = c.get("members")
        # Singletons: inline the title (small flagged population) so the tab can
        # label the row without a second lookup.
        elif c["row_kind"] == "Singleton":
            s["title"] = c.get("title")
        return s

    summary_payload = {
        **metadata,
        "stats": _stats(cards, flags, before),
        "rows": [_summary(c) for c in cards],
    }
    latest_path = os.path.join(OUT, "latest.json")
    if if_changed:
        # A rebuild that would move nothing but the time stamp leaves the file alone, so a quiet tree commits nothing
        # (the Commons rebuild on main). Compared as JSON, the stamp aside.
        try:
            with open(latest_path, encoding="utf-8") as f:
                held = json.load(f)
        except (IOError, ValueError):
            held = None
        fresh = json.loads(json.dumps(summary_payload, ensure_ascii=False))
        if held is not None and {k: v for k, v in held.items() if k != "_generated_at"} == \
                {k: v for k, v in fresh.items() if k != "_generated_at"}:
            print(f"[row_audit] {latest_path} is current; left as it is")
            return
    with open(latest_path, "w", encoding="utf-8") as f:
        json.dump(summary_payload, f, ensure_ascii=False, separators=(",", ":"))
    if latest_only:
        s = summary_payload["stats"]
        print(f"[row_audit] {TODAY}: {s['total_cards']} cards, faculty readiness {dict(s['faculty_readiness'])}; "
              f"wrote {latest_path} alone")
        return

    full_path = os.path.join(OUT, f"{TODAY}.full.json")
    full_payload = {**metadata, "stats": summary_payload["stats"], "rows": cards}
    with open(full_path, "w", encoding="utf-8") as f:
        json.dump(full_payload, f, ensure_ascii=False, separators=(",", ":"))

    # ── MD ──────────────────────────────────────────────────────────
    md_path = os.path.join(OUT, f"{TODAY}.md")
    with open(md_path, "w", encoding="utf-8") as f:
        f.write(_render_md(full_payload))

    s = summary_payload["stats"]
    print(f"[row_audit] {TODAY}: {s['total_cards']} cards "
          f"({s['by_kind'].get('Course', 0)} M-IDs, "
          f"{s['by_kind'].get('Unified', 0)} unified merge targets)")
    print(f"           faculty readiness: {dict(s['faculty_readiness'])}")
    print(f"           mc readiness:      {dict(s['mc_readiness'])}")
    print(f"           top tag counts:    {dict(s['tag_counts'].most_common(10))}")
    print(f"           wrote: {latest_path}  ({os.path.getsize(latest_path)//1024} KB)")
    print(f"           wrote: {md_path}      ({os.path.getsize(md_path)//1024} KB)")
    print(f"           wrote: {full_path}    ({os.path.getsize(full_path)//1024} KB, gitignored)")


SCORE_EPS = 1e-9


def best_scores(cards, flags=None):
    """{card id: its faculty trust score}, over the distinct cards no flag takes out. A merge target writes a Course
    row and a Unified row and counts once, at the better of the two."""
    best = {}
    for c in cards:
        i = c["row_id"]
        if i not in best or c["faculty_trust_score"] > best[i]:
            best[i] = c["faculty_trust_score"]
    return {i: v for i, v in best.items() if flags is None or flags.counted(i)}


def score_counts(best):
    """The Courses and M-IDs card's three figures from best_scores: cards at 85 or better, at 90 or better, and at
    needs repair."""
    return {"at_85": sum(1 for v in best.values() if v >= 0.85 - SCORE_EPS),
            "at_90": sum(1 for v in best.values() if v >= 0.90 - SCORE_EPS),
            "needs_repair": sum(1 for v in best.values() if tier_of(v) == "needs_repair")}


def receipt_credit(cards, flags, before):
    """What the curation receipts moved (rulings of Dec 15 and Dec 16, 2026): the counts with and without them, the
    cards that moved up and down (down is always 0: a receipt only promotes), and the cards each kind of receipt
    credits. Computed from the two scorings, never typed in."""
    now, was = best_scores(cards, flags), best_scores(before, flags)
    kinds = {}
    for c in cards:
        k = ((c.get("faculty_fields") or {}).get("discipline") or {}).get("receipt_class")
        if k and c["row_id"] in now:
            kinds.setdefault(c["row_id"], set()).add(k)
    # A card with two rows counts once, under the fuller credit.
    order = ("person", "ai_checked", "bulk_confirm")
    by = Counter(next(k for k in order if k in ks) for ks in kinds.values())
    return {
        "ai_checked_weight": STATE_SCORE["ai-checked"],
        "bulk_confirm_minute": BULK_CONFIRM_MINUTE,
        "with": score_counts(now),
        "without": score_counts(was),
        "cards_up": sum(1 for i, v in now.items() if i in was and v > was[i] + SCORE_EPS),
        "cards_down": sum(1 for i, v in now.items() if i in was and v < was[i] - SCORE_EPS),
        "credited": {k: by.get(k, 0) for k in order},
    }


def _stats(cards, flags=None, before=None):
    """Counts over the distinct cards no flag takes out (Sam, 2026-11-17). A merge target writes a Course row and a
    Unified row; it counts once, at the better of its two tiers (a merge target's Unified row reads the fields its
    members carry), with the union of both rows' tags. by_kind still counts rows; rows_written and distinct_cards
    say how many of each there are."""
    rank = {label: n for n, (_lo, label) in enumerate(READINESS_TIERS)}
    by_kind = Counter(c["row_kind"] for c in cards)
    first, tagset, fr, mcr = {}, defaultdict(set), {}, {}
    for c in cards:
        i = c["row_id"]
        first.setdefault(i, c)
        tagset[i].update(c["tags"])
        if i not in fr or rank.get(c["faculty_readiness"], 9) < rank.get(fr[i], 9):
            fr[i] = c["faculty_readiness"]
        if i not in mcr or rank.get(c["mc_readiness"], 9) < rank.get(mcr[i], 9):
            mcr[i] = c["mc_readiness"]
    counted = [i for i in first if flags is None or flags.counted(i)]
    out = {
        "total_cards": len(counted),
        "by_kind": by_kind,
        "faculty_readiness": Counter(fr[i] for i in counted),
        "mc_readiness": Counter(mcr[i] for i in counted),
        "tag_counts": Counter(t for i in counted for t in tagset[i]),
        "rows_written": len(cards),
        "distinct_cards": len(first),
    }
    if all("faculty_trust_score" in c for c in cards):
        out["score_counts"] = score_counts(best_scores(cards, flags))
    if before is not None:
        out["receipt_credit"] = receipt_credit(cards, flags, before)
    if flags is not None:
        out["kept_not_counted"] = Counter(flags.hidden_kind(i) for i in first if not flags.counted(i))
        out["kept_in_counts_by_a_person"] = sum(1 for i in first if flags.kinds(i) and flags.counted(i))
        if getattr(flags, "stale", None):
            # A flag file older than the latest re-mint is set aside until the daily build rebuilds it (kb/_flags.py).
            out["flag_files_set_aside"] = list(flags.stale)
    return out


def _render_md(payload):
    s = payload["stats"]
    lines = []
    lines.append(f"# Row Trust Audit — {TODAY}")
    lines.append("")
    lines.append(f"Generated: `{payload['_generated_at']}`  ")
    lines.append(f"Scope: {payload['_scope']}")
    lines.append("")
    lines.append(f"**Total trust cards:** {s['total_cards']}  ")
    lines.append(f"**By kind:** " + ", ".join(f"{k}={v}" for k, v in sorted(s['by_kind'].items())))
    lines.append("")
    lines.append("## Faculty readiness distribution")
    lines.append("")
    lines.append("| tier | count | % |")
    lines.append("|---|---:|---:|")
    for tier in ("ready", "needs_review", "needs_repair", "not_ready"):
        n = s["faculty_readiness"].get(tier, 0)
        pct = (100.0 * n / s["total_cards"]) if s["total_cards"] else 0
        lines.append(f"| {tier} | {n} | {pct:.1f}% |")
    lines.append("")
    lines.append("## MC (Model Curriculum) readiness distribution")
    lines.append("")
    lines.append("MC = Model Curriculum (the ASCCC C-ID / CIDx submission package). "
                 "We deliberately say MC, not TMC — Transfer Model Curriculum implies "
                 "intersegmental transferability, which M-IDs do NOT claim. "
                 "Transferability and degree-applicability are intentionally excluded "
                 "from MC scoring.")
    lines.append("")
    lines.append("All rows currently sit well below mc_ready until SLO ingestion lands "
                 "(every MC field is `not_yet_captured`, scoring 0).")
    lines.append("")
    lines.append("| tier | count | % |")
    lines.append("|---|---:|---:|")
    for tier in ("ready", "needs_review", "needs_repair", "not_ready"):
        n = s["mc_readiness"].get(tier, 0)
        pct = (100.0 * n / s["total_cards"]) if s["total_cards"] else 0
        lines.append(f"| {tier} | {n} | {pct:.1f}% |")
    lines.append("")
    lines.append("## Tag frequency")
    lines.append("")
    lines.append("| tag | count |")
    lines.append("|---|---:|")
    for tag, n in s["tag_counts"].most_common():
        lines.append(f"| `{tag}` | {n} |")
    lines.append("")

    # ── Top-50 cleanup queue, by leverage × (1 - faculty_trust) ───────────
    def deficit(card):
        lev = card["leverage"].get("members", 0) or 1
        return lev * (1 - card["faculty_trust_score"])

    ranked = sorted(payload["rows"], key=deficit, reverse=True)[:50]
    lines.append("## Top 50 by cleanup leverage (members × (1 − faculty_trust_score))")
    lines.append("")
    lines.append("High-leverage rows that aren't faculty-ready — the cleanup queue.")
    lines.append("")
    lines.append("| row_id | kind | members | f-trust | tags | title |")
    lines.append("|---|---|---:|---:|---|---|")
    for c in ranked:
        tags = ", ".join(f"`{t}`" for t in c["tags"]) or "—"
        title = (c.get("title") or "")[:60]
        lines.append(f"| `{c['row_id']}` | {c['row_kind']} | "
                     f"{c['leverage'].get('members', 0)} | {c['faculty_trust_score']:.2f} | "
                     f"{tags} | {title} |")
    lines.append("")

    # ── member_top_divergence over-merge candidates ───────────────────────
    div_rows = [c for c in payload["rows"]
                if c.get("audit_detail", {}).get("member_top_divergence")]
    if div_rows:
        def _div_key(c):
            d = c["audit_detail"]["member_top_divergence"]
            return (d["assigned_is_minority"], len(d["divisions"]),
                    d["minority_share"], d["n"])
        div_rows.sort(key=_div_key, reverse=True)
        n_mis = sum(c["audit_detail"]["member_top_divergence"]["assigned_is_minority"]
                    for c in div_rows)
        lines.append("## Cross-discipline over-merge candidates "
                     "(`member_top_divergence`)")
        lines.append("")
        lines.append(f"M-IDs whose member colleges carry TOP codes spanning ≥2 broad "
                     f"divisions (≥30% minority share) — the title-collision over-merge "
                     f"queue. **{len(div_rows)} flagged**, of which **{n_mis}** are "
                     f"_mis-disciplined_ (★ — the assigned discipline isn't even the "
                     f"members' plurality division). Each `Program ×N` is a member "
                     f"TOP division. Ranked mis-disciplined-first, then most-fragmented.")
        lines.append("")
        lines.append("| row_id | disc | members | f-trust | division split | title |")
        lines.append("|---|---|---:|---:|---|---|")
        for c in div_rows[:80]:
            d = c["audit_detail"]["member_top_divergence"]
            disc = (c.get("faculty_fields", {}).get("discipline", {}).get("value") or "—")
            split = " · ".join(f"{dv['label']}×{dv['count']}" for dv in d["divisions"])[:70]
            star = "★ " if d["assigned_is_minority"] else ""
            title = (c.get("title") or "")[:38]
            lines.append(f"| `{c['row_id']}` | {star}{disc[:24]} | {d['n']} | "
                         f"{c['faculty_trust_score']:.2f} | {split} | {title} |")
        lines.append("")

    # ── Unified-merge-target spotlight (always small population) ──────────
    clusters = [c for c in payload["rows"] if c["row_kind"] == "Unified"]
    if clusters:
        lines.append("## All Unified merge targets (full inventory)")
        lines.append("")
        for c in clusters:
            lines.append(f"### `{c['row_id']}` — {c.get('title') or '(no title)'}")
            lines.append(f"- Members: {c['leverage'].get('members')} "
                         f"({c['leverage'].get('members_dropped', 0)} dropped)")
            lines.append(f"- Faculty trust: **{c['faculty_trust_score']:.2f}** "
                         f"({c['faculty_readiness']})")
            lines.append(f"- Tags: " + (", ".join(f"`{t}`" for t in c["tags"]) or "—"))
            lines.append("- Faculty fields:")
            for k, v in c["faculty_fields"].items():
                val = v.get("value")
                state = v.get("state")
                extra = ""
                if v.get("spread"):
                    extra = f"  ←spread={v['spread']}"
                elif v.get("note"):
                    extra = f"  ←{v['note']}"
                lines.append(f"  - `{k}`: state=`{state}`, value=`{val}`{extra}")
            if c.get("suggested_fix"):
                lines.append("- Suggested fix (Phase 1b will consume this):")
                lines.append(f"  ```json")
                lines.append(f"  {json.dumps(c['suggested_fix'], ensure_ascii=False)}")
                lines.append(f"  ```")
            lines.append("")
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    main()
