#!/usr/bin/env python3
"""THE alias chain — one declaration of the applied re-mint receipts, one
resolver, one era guard. Every id-keyed artifact in this repo resolves through
THIS module; nothing declares its own chain.

⚠️ WHY THIS FILE EXISTS (Session 232, Sam's ruling 8 of 2026-09-05). The chain
used to be copy-pasted, and the copy in kb/_analyze_official_fold_evidence.py
sat under a comment reading "Must stay in lockstep with kb/_rekey_promotions.py
ALIAS_MAPS" while carrying SEVEN maps against the real fifteen — eight applies
behind, for months, silently. A comment is not a mechanism. The lockstep is now
structural (there is one list) and `tests/alias_chain_single_source_test.py`
fails any file that declares `ALIAS_MAPS` of its own.

RESOLUTION SEMANTICS (corrected 2026-06-11, Session 42 — read before editing):

An alias map is the receipt of ONE apply — a *simultaneous permutation* of the
id space, NOT a digraph to walk. Two consequences the first resolver got wrong
(the "slot-reuse telescoping" defect, receipt kb/promotions_rekey_out/
2026-06-11/ — 1,066 of 2,083 records mis-keyed):

  1. NEVER iterate within a map. The SUBJ4 canonicalization re-sequenced whole
     (SUBJ4, band) buckets, so a retired slot is routinely re-occupied by a
     DIFFERENT row in the same apply ("ECON M1001" -> "ECON M1005" while
     "AGR M1001" -> "ECON M1001"). Following A->B then B->C tracks the
     *slot-occupancy history*, not the row: B->C is the move of the unrelated
     row that previously held B. Each map is applied by ONE lookup.
  2. NEVER skip a key because it is live today. Under slot reuse, a baseline
     key being live means only that the SLOT is occupied — possibly by a
     different family ("ANTH M1023" stayed live while its family moved to
     "ANTH M1035"). Every key resolves through every pending map; "unchanged"
     is a RESULT (resolve(k) == k), not a precondition.

Maps are applied in chronological order, each at most once. Cross-map chains
are correct (subj4 moves K->B, the FL split moves B->C, the twin merge C->W):
at each map, the carried id IS the row's id at that apply's moment.

ONLY APPLY-CONFIRMED maps belong in the chain. Status headers can lie:
  * kb/subj4_apply/alias_map.json said "DRY-RUN" for 19 days — it is the
    frozen copy of the dry-run plan that kb/subj4_apply/report.md confirms
    was APPLIED verbatim 2026-05-23 (65,311 moves, including fate:"no_change"
    rows whose SUBJ4 stayed but whose number re-sequenced). The per-row
    `_subj4_remint_from` stamps on minted courses + singletons are the ground
    truth and confirm every move.
  * kb/overmerge_out/2026-05-29/alias_map.json is EXCLUDED: that plan is
    STAGED, never dispatched (Sam gates the apply — docs/roadmap_archive.md,
    Session 18). 1,259 of its 1,299 "retired" old ids are still live and 0
    apply receipts exist. If/when Sam dispatches the over-merge apply, append
    its map HERE (after the maps below, keeping chronology).

ERA STAMPING: after an apply, a re-keyed doc carries `_rekeyed_through` (the
list of maps already folded into its keys). A later run applies only maps NOT
yet in that list, which must form a chronological SUFFIX of the chain — see
`pending_maps`. Re-running is therefore a no-op and a future re-mint just
appends its map here.

Doctrine: docs/kb-notes/methodology-alias-map-resolution-semantics.md ·
docs/coursecontrolnumber_remint.md · docs/reference/mid_lifecycle.md.
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Apply-confirmed re-mints only, chronological. See the module docstring for
# why kb/overmerge_out/2026-05-29/alias_map.json is NOT here.
# ⚠️ THE ONLY declaration in the repo — do not copy this list into a script.
ALIAS_MAPS = [
    "kb/subj4_apply/alias_map.json",                      # 2026-05-23 (stamps confirm)
    "kb/crossdisc_out/alias_map.json",                    # 2026-06-09
    "kb/fl_subj4_out/2026-06-09/alias_map.json",          # 2026-06-09
    "kb/kin_pe_out/2026-06-10/alias_map.json",            # 2026-06-10
    "kb/drama_theater_out/2026-06-10/alias_map.json",     # 2026-06-10
    "kb/convergence_singletons_out/2026-06-10/alias_map.json",  # 2026-06-10
    "kb/twin_merge_out/2026-06-10/alias_map.json",        # 2026-06-10
    "kb/twin_merge_out/2026-06-12/alias_map.json",        # 2026-06-12 (statewide twins, Session 46)
    "kb/subj4_fold_out/2026-06-12/alias_map.json",        # 2026-06-12 (the canonical SUBJ4 fold, Session 50 — stamps: _subj4_fold_from)
    "kb/twin_merge_out/2026-06-12-postfold/alias_map.json",  # 2026-06-12 (post-fold statewide twins, Session 50)
    "kb/kin_pe_pass2_out/2026-06-12/alias_map.json",      # 2026-06-12 (KIN/PE pass 2, Session 51 — stamps: _kin_pe_pass2_from; no V5 stamp-era hookup needed: applied after the fold map was already folded in)
    "kb/pols_remint_out/2026-07-10/alias_map.json",       # 2026-07-10 (POSC->POLS CCN convergence, Session 111 — CSR pass CSR0006)
    "kb/authority_recode_out/2026-09-03/alias_map.json",  # 2026-09-03 (the authority recode, items 7-16, Session 224 — stamps: _authority_recode_from)
    "kb/zband_retire_out/2026-09-03/alias_map.json",      # 2026-09-03 (the Z-band retirement, items 20-21, Session 224 — stamps: _zband_retired_from; materialized records carry no earlier id)
    "kb/prefix_fold_out/2026-09-03/alias_map.json",       # 2026-09-04 (the prefix fold, Session 225 — stamps: _prefix_fold_from; scope all, nothing ruled held; Sam's yes to all 2026-09-04)
    "kb/eths_remint_out/2026-09-28/ruled/alias_map.json", # 2026-09-28 (the ETHS re-mint, Session 296 — stamps: _eths_remint_from; the 31 Sam ruled 2026-09-22, open-asks card 1)
    "kb/eths_remint_out/2026-09-29/standalone+missed/alias_map.json",  # 2026-09-29 (the ETHS re-mint's 43, Session 302 — stamps: _eths_remint_from; Sam's "remint", open-asks sheet 3 card 3; 40 moved, 3 held, the 42 merged stay)
    "kb/athl_remint_out/2026-09-30/alias_map.json",       # 2026-09-30 (card 9, Session 304 — stamps: _athl_remint_from; Grossmont's four KINE titles to ATHL, Sam's "Move them to ATHL", open-asks sheet 4)
    "kb/agab_remint_out/2026-10-19/alias_map.json",       # 2026-10-19 (Sheet 99 card 3, Session 427 — stamps: _agab_remint_from; Agricultural Business and Related Services takes AGAB, AUTB M1006 -> AGAB M1006, Sam's "agab")
    "kb/agri_family_remint_out/2026-10-20/alias_map.json",  # 2026-10-20 (Sheet 103, Session 430 — stamps: _agri_family_remint_from; 44 AGRI identities to their C-ID family codes, Sam's "Confirm the 44")
    "kb/forestry_wine_remint_out/2026-10-20/alias_map.json",  # 2026-10-20 (Sheet 104, Session 432 — stamps: _forestry_wine_remint_from; ten forestry identities AGRI -> ENVR, four wine AGRI -> AGPR, each discipline following its code, Sam's "move-ten" and "agpr")
    "kb/forestry_wine_remint_out/2026-10-20-stragglers/alias_map.json",  # 2026-10-20 (Sheet 107 card 1, Session 436 — stamps: _forestry_wine_remint_from; the two forestry identities merged into ENVR M1069, AGRI M10SY and M1104, to ENVR, Sam's "move-both")
    "kb/fl_stray_remint_out/2026-10-20/alias_map.json",  # 2026-10-20 (Sheet 107 card 2, Session 436 — stamps: _fl_stray_remint_from; the twelve Foreign Languages identities on stray codes to their language's code under the umbrella, five new codes FLAM FLHU FLEG FLKH FLTU, Sam's "rekey-twelve")
    "kb/blank_stray_remint_out/2026-10-20/alias_map.json",  # 2026-10-20 (Sheet 107 card 3, Session 436 — stamps: _blank_stray_remint_from; the 79 identities on eight blank stray codes filed under the discipline both signals name, ARCE ARTF NCAR -> ARTS, CSMT -> COSM, BRDC -> BCST, FLGH -> AVIA, ARTP -> PHOT, WELL -> HLTH, Sam's "file-eight")
    "kb/subjects_list_recode_out/2026-11-05/alias_map.json",  # 2026-11-05 (the Subjects List recode, SkyKumquat — stamps: _subjects_list_recode_from; eleven disciplines onto the Common SUBJ Sam saved on the List 2026-11-04: CSAI->CSIS BCST->BRDC CNSR->CBIT CNSC->WWKC AUTD->DIES ESCI->ENVS CSTF->WWKF GRAF->GFCD PLGL->PARA NRSV->VNRS, and Media Production FTVE->FMED, ending the fan-in)
    "kb/anchor_rekey_out/2026-11-08/alias_map.json",      # 2026-11-08 (the anchor re-key, SkySunflower S612 — stamps: _anchor_rekey_from; the curated anchor's 20 flagged keys onto their Common SUBJ, anchor-only ids, Sam's "As proposed", Open Asks Sheet 171 card 4)
    "kb/stray_code_remint_out/2026-11-25/applied/alias_map.json",  # 2026-11-25 (the stray-code re-mint, S733 SkyGodwit — r-no-mid-on-a-stray-code-sam-2026-11-25; only the 20 merged shells, each onto its merge target; the 60 retired ids have no successor and take no map)
    "kb/alignment_remint_out/2026-11-28/alias_map.json",  # 2026-11-28 (the common-subject alignment re-mint, S749 — stamps: _alignment_remint_from; r-full-remint-for-new-joins-sam-2026-11-28 and r-remint-dryrun-defaults-sam-2026-11-28: 346 ids, NUTR->FDNT 320, AERO->MILS 9, PHTC->PHOT 4, PUBR->PREL 1, TOUR->TRVL 12; the ledger is kb/mid_forwarding.csv)
    "kb/wexp_remint_out/2026-12-07/alias_map.json",       # 2026-12-07 (WEXP cleanup A1, S777 dry run #4300, applied S779 SkyRosella — stamps: _wexp_remint_from; nine whole M-IDs to WEXP, each keeping its number: BUSI M1091 M10QJ, CDEV M10TB, ELET M10FR, FIRE M1320, ITIS M11PO, REAL M10DR M10DS, THTR M10RN; Sam, Dec 7 5:52 AM PT, Subjects' chat)
    "kb/wexp_remint_out/2026-12-08/alias_map.json",       # 2026-12-08 (WEXP cleanup A2, dry run #4401, applied S784 SkyTakahe — stamps: _wexp_remint_from; CRIM M10HY to WEXP M10HY, kept number, after the A2 unmerge #4345; Sam, Dec 7 5:52 AM PT, Subjects' chat)
    "kb/mapped_remint_out/2026-12-09/alias_map.json",     # 2026-12-09 (the mapped remint, S786, dry run #4443, work order #4419 — stamps: _mapped_remint_split_from; a split, so each id maps to itself: DENT M1105 keeps dental hygiene, nursing/LVN -> NRSR M1298, other -> PHMT M1105; COMP M1038 keeps C++, C -> COMP M1115, C# -> COMP M1116; Sam, Dec 8 5:25 PM PT, Courses chat)
    "kb/subject_unfold_out/2026-12-11/musc/alias_map.json",  # 2026-12-11 (the MUSC unfold, S793, dry run #4572 — stamps: _subject_unfold_from, awaiting_remint; r-unfold-awaiting-remint-sam-2026-12-11: 9 whole moves MUSI/FMED -> MUSC, 13 splits each mapping to itself with its MUSC part in `splits`; Sam, in session S793, 2026-12-11)
    "kb/blueprint_rekey_out/2026-12-17/alias_map.json",  # 2026-12-17 (Blueprint Reading, WELD M1073 -> CNST M1181 — stamps: _cnst_rekey_from; Sam confirmed, saved live in kb_curation 2026-12-17: Construction Technology, cross-listed Welding, Machine Tool Technology, Manufacturing Technology, Electricity, Plumbing, Drafting)
    "kb/content_remint_out/2026-12-18/apply/alias_map.json",  # 2026-12-18 (the Batch-1 content remint, S839 — stamps: _content_remint_b1_from, _content_remint_b1_split_from; COBIx's discipline gate of 2026-12-18 relayed by Sam: 23 re-keys on the live disciplines and r-electricity-electronics-cross-list-sam-2026-12-18, 10 splits each mapping to itself with its other parts in `splits`)
    "kb/misfile_remint_out/2026-12-19/apply/alias_map.json",  # 2026-12-19 (the misfiled-subject re-mint, S842 dry run #5132, applied S843 SkyKittiwake — stamps: _misfile_remint_from; 123 whole moves of M-IDs the June 12 fold filed by a code's statewide meaning (DENT M1009 Advanced Tap Dance -> DANC), each member course read first; Sam, in session S842 "Build the fix and the renumbering plan" and S843 "Build with the check")
    "kb/misfile_remint_out/2026-12-21/apply/alias_map.json",  # 2026-12-21 (the misfile split, re-mint step 5, S850 — stamps: _misfile_split_from, _misfile_split_part_from; the S849 split list #5202 applied: 46 re-keys (26 umbrella groups whole, hub cards to their own title's subject, 5 homes onto their part's code) and the MANU M1016 split; r-remint-moves-only-agreeing-groups-sam-2026-12-19, d-misfile-split-id-follows-its-title-s850)
    "kb/misfile_remint_out/2026-12-22/apply/alias_map.json",  # 2026-12-22 (the 235 ready misfile moves, S862 — stamps: _misfile_ready_from; 235 whole moves three readers agree on, each member course read first; Sam, 2026-12-22 "Execute all 235 rows in the `ready` group")
    "kb/course_subject_moves_out/2027-01-02/alias_map.json",  # 2027-01-02 (the ruled courses, S881 — stamps: _course_subject_move_from; 403 common courses take another number; the courses that leave one travel by merge rows; r-move-551-as-recommended-by-kind-sam-2027-01-01, r-three-551-courses-follow-december-answers-sam-2027-01-01, r-nurse-aide-courses-health-care-ancillaries-sam-2027-01-01)
]


def load(rel):
    """Read a repo-relative JSON file."""
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return json.load(f)


def load_alias(rel):
    """One receipt's map. Every receipt wraps it differently (alias / aliases /
    alias_map), and some are the bare mapping."""
    m = load(rel)
    for k in ("alias", "aliases", "alias_map"):
        if isinstance(m, dict) and k in m:
            return m[k]
    return m


def load_maps(paths):
    """The maps for these receipt paths, in the order given."""
    return [load_alias(p) for p in paths]


def maps_after(day, same_day=False, chain=None):
    """The maps of the re-mints dated after `day` (YYYY-MM-DD; a longer stamp is cut), for an id a dated row names: a ruling, a receipt, a
    saved approval. The whole chain is wrong for one: an early map holds the same number for another course, so Sam's ruling of
    2026-12-26 on ARCH M1009 would land on ARCH M1029. With `same_day` the maps of that day count too: the row was written before
    them. A map whose path carries no date is from before every dated row."""
    day, out = str(day or "")[:10], []
    for p in (ALIAS_MAPS if chain is None else chain):
        m = re.search(r"(\d{4}-\d\d-\d\d)", p)
        if m and (m.group(1) > day or (same_day and m.group(1) == day)):
            out.append(p)
    return load_maps(out)


def step(v):
    """One alias-map hop: a flat string, {new_id}, or an over-merge split
    (follow the plurality split — the identity-continuity branch)."""
    if isinstance(v, str):
        return v
    if isinstance(v, dict):
        if v.get("new_id"):
            return v["new_id"]
        if v.get("splits"):
            pl = [s for s in v["splits"] if s.get("is_plurality")]
            return (pl or v["splits"])[0]["new_id"]
    return None


def resolve(old, maps):
    """Chronological single-step resolution: each map applied AT MOST ONCE, in
    order, no within-map iteration, no liveness shortcut (see the module
    docstring — both were the telescoping defect).

    Returns (current_id, hops)."""
    cur, hops = old, []
    for m in maps:
        if cur in m:
            nxt = step(m[cur])
            if nxt and nxt != cur:
                hops.append(nxt)
                cur = nxt
    return cur, hops


def resolve_id(old, maps):
    """`resolve` without the hop trail — for call sites that only want the id."""
    return resolve(old, maps)[0]


def pending_maps(applied_already, baseline_through=None, chain=None):
    """The maps still to fold into a doc's keys, as (pending, new_era).

    A doc with no `_rekeyed_through` needs its baseline map named — we cannot
    guess which era its keys are in, and guessing wrong silently re-applies a
    permutation. The pending set must be a chronological SUFFIX of the chain;
    anything else means the doc's era list is not a prefix of history, which is
    unrecoverable in place (rebuild from a pre-re-key baseline).

    Raises SystemExit with an operator-readable reason — these are apply-time
    aborts, not exceptions to catch."""
    chain = list(chain if chain is not None else ALIAS_MAPS)
    if not applied_already:
        if not baseline_through:
            raise SystemExit("ABORT: the document carries no _rekeyed_through — pass the "
                             "baseline (the last map already reflected in its keys).")
        if baseline_through not in chain:
            raise SystemExit(f"ABORT: baseline {baseline_through} is not in ALIAS_MAPS.")
        applied_already = chain[:chain.index(baseline_through) + 1]
    pending = [p for p in chain if p not in applied_already]
    k = len(chain) - len(pending)
    if chain[k:] != pending or not all(p in applied_already for p in chain[:k]):
        raise SystemExit(f"ERA FAIL: _rekeyed_through {applied_already} is not a prefix of ALIAS_MAPS")
    return pending, chain[:k] + pending


def lagging(keyed, maps=None):
    """The newest re-mints a daily-built file ({M-ID: value}) was built before, oldest first, each as {old id: new id}.

    For a file only the daily build writes (unified_courses_members.js), which carries no era key: between a re-mint and
    the next daily its keys are the old ids, and an old id may already be another card's (S862: 22 of 235). A map is
    still to apply when most of the ids it retired for good are keys here; once the file is rebuilt they are gone. Only
    a run of the newest maps can lag, each applied as one simultaneous step."""
    maps = load_maps(ALIAS_MAPS) if maps is None else maps
    lag = []
    for m in reversed(maps):
        hop = {k: step(v) or k for k, v in m.items()}
        gone = set(hop) - set(hop.values())
        if not gone or 2 * sum(k in keyed for k in gone) <= len(gone):
            break
        lag.append(hop)
    return lag[::-1]


def catch_up(keyed, maps=None):
    """`keyed` moved onto today's ids when `lagging` says its file predates the newest re-mints."""
    for hop in lagging(keyed, maps):
        keyed = {hop.get(k, k): v for k, v in keyed.items()}
    return keyed


def selftest():
    """The two failure modes the corrected semantics must hold against. Called
    by every apply before it touches a file."""
    slot_reuse = {"A": "B", "B": "C"}   # one apply re-sequencing: A->B, B->C
    later = {"C": "D"}                  # a later apply
    maps = [slot_reuse, later]
    assert resolve("A", maps)[0] == "B", "within-map telescoping regression"
    assert resolve("B", maps)[0] == "D", "cross-map chaining broken"
    assert resolve("C", maps)[0] == "D", "single-map resolution broken"
    assert resolve("Z", maps)[0] == "Z", "untouched key must be identity"


if __name__ == "__main__":
    selftest()
    missing = [p for p in ALIAS_MAPS if not os.path.exists(os.path.join(ROOT, p))]
    print(f"alias chain: {len(ALIAS_MAPS)} applied maps, {len(missing)} missing on disk")
    for p in missing:
        print(f"  MISSING {p}")
    print("selftest: PASS")
