#!/usr/bin/env python3
"""exhibit_repoint.py — the pair re-point: move one (MAP exhibit id + local title) pair to another canonical title.

COBIx's item 6 on issue #3464 (S678), under Sam's framing of 2026-11-17: *"These are local exhibit titles, right? I
don't change those, just canonicalized titles they sit under."* The reviewed rename apply (kb/_cred_rename_apply.py)
re-keys whole credentials: every raw that points at an old name moves, and every articulation with that name is
re-issued. A Split (graded versus cert-based) and the American River CTCNC modules need the opposite grain: one
exhibit's link moves and its neighbors stay. One key covers both: the pair (MAP exhibit id + local title).

What a pair row does, and never does:
  * changes only that pair's canonical title, and re-issues only that pair's articulations;
  * never edits a local title (a kb/unified_titles.json key stays byte for byte), never renames the current canonical
    (its kb/credentials.json key stays), never moves another pair that shares the exhibit id or the local title;
  * never applies a tap-only row (a Sam-curated canonical): those wait for his tap and are listed, never applied;
  * creates a kb/credentials.json key when the target does not exist yet (a new graded canonical), and never writes the
    source canonical onto the target as an alias.

Where the link lives. kb/unified_titles.json is keyed by local title, one canonical per title. When every exhibit
that carries a local title moves to the same target, the row rewrites that title's `unified_title` value (the
"title" grain). When the title is shared with an exhibit that stays, the move is written to the title's
`exhibit_unified_titles` map, {exhibit id: canonical} (the "exhibit" grain). The dashboard's identity lookup
(excel_to_dashboard.py, _classify_exhibit) reads the title alone today, so an exhibit-grain row is HELD unless the
apply is run with --with-exhibit-grain; it waits on that reader.

Rollback: every apply writes kb/cred_rename_out/<date>-pairs[-N]/pair_undo.json with the before-value of every entry
it changed; undo_pairs() (python3 kb/_cred_rename_apply.py --undo-pairs <folder>) puts each back and refuses any value
changed since. With --force it leaves each local title that holds a changed value whole (its link and its
articulations, so the two stay in step) and any created canonical that changed or is still named, restores the rest,
and lists what it left in pair_undo_skipped.json.

Readers: kb/_build_exhibit_repoint_list.py (writes the list), kb/_cred_rename_apply.py --pairs (applies it).
"""
from __future__ import annotations

import copy
import json
import os
import sys
from collections import Counter, defaultdict
from datetime import date, datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import exhibit_paths  # noqa: E402
import slash_titles  # noqa: E402
from curator_label import is_person  # noqa: E402  (the committed records name a person by one plain label)
from _exhibit_title_spacing import find_title, normalize_title, shared_spellings  # noqa: E402

LIST_PATH = os.path.join(HERE, "exhibit_repoint_list.json")
COHORT = "exhibit-repoint-s678@bot"
CONFIRM_TO = 0.8  # a confirm-as-is row lifts confidence_title to at least the review threshold

# A title a person, or a ruled decision's cohort, assigned through the exhibit decisions: kb/unified_titles.json stamps
# it so. A row written before that decision never moves it back (S863: Sam's six titles of 2026-12-22, which this list's
# cert_twin rows would have returned to "(Industry Certification)").
CURATOR_ASSIGNED = "curator (CER unclassified-triage"

GRADED_TYPES = {"Credit By Exam", "Portfolio Review"}
CERT_TYPES = {"Industry Certification", "Standardized Assessment", "Military", "Other"}
PATH_GROUP = {"cx": "graded", "pr": "graded", "ic": "cert", "sa": "cert", "other": "cert"}
PATH_TYPE = {"cx": "Credit By Exam", "pr": "Portfolio Review", "ic": "Industry Certification",
             "sa": "Standardized Assessment", "other": "Other"}

APPLIED_ACTIONS = {"repoint", "assign", "confirm"}


def group_of(cpl_type):
    """graded for Credit By Exam and Portfolio Review; cert for the cert-based four; "" when unknown."""
    if cpl_type in GRADED_TYPES:
        return "graded"
    if cpl_type in CERT_TYPES:
        return "cert"
    return ""


def exhibit_type(exhibit_id, official_types):
    """One exhibit's CPL type: MAP's cpl_type_description, unless that is Other and the id's path is a clear
    non-Other path (COBIx's rule on the 49). Else the path read from the id (kb/exhibit_paths.py)."""
    off = sorted(official_types or ())
    path = exhibit_paths.path_of(exhibit_id)
    if len(off) == 1:
        if off[0] == "Other" and path and path != "other":
            return PATH_TYPE[path], "path"
        return off[0], "official"
    if path:
        return PATH_TYPE[path], "path"
    return "", ""


def norm(s):
    """A local title in the spelling the index finds it by, so its link and its articulations move together."""
    return normalize_title(s)


# ── the index: who carries which local title ──────────────────────────────────────────────────────────────────────

def load_json(path, default=None):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def map_exhibits(path):
    """(exhibit id, local title, CPL type) from a MAP Custom Report snapshot (CustomReport_latest.json, the runner's
    copy; never committed). [] when the file is absent."""
    doc = load_json(path) if path else None
    if not doc:
        return []
    reports = doc.get("reports", doc) if isinstance(doc, dict) else doc
    out = []
    for r in reports:
        if r.get("viewName") != "View_ArticulatedMAPExhibits_APIDataset":
            continue
        cm = {c: i for i, c in enumerate(r.get("columnName", []))}
        i_id, i_t, i_ty = cm.get("ExhibitID"), cm.get("Exhibit Title"), cm.get("CPL Type Description")
        if i_id is None or i_t is None:
            continue
        for row in r.get("columnValue", []):
            out.append((str(row[i_id] or "").strip(), str(row[i_t] or ""),
                        str(row[i_ty] or "").strip() if i_ty is not None else ""))
    return out


class Index:
    """Pairs and types from the committed records (and MAP's snapshot when the runner has one)."""

    def __init__(self, ut, creds, arts, overlay=None, map_rows=None):
        self.ut, self.creds, self.arts = ut, creds, arts
        self.overlay = overlay or {}
        self.key_of = {}  # a title as spelled, trimmed, then with its spacing normalized -> unified_titles key
        for k in ut:
            self.key_of.setdefault(k, k)
            self.key_of.setdefault(k.strip(), k)
        for spelling, k in shared_spellings(ut)[0].items():
            self.key_of.setdefault(spelling, k)
        self.official = defaultdict(set)
        self.ids_of = defaultdict(set)  # unified_titles key -> exhibit ids that carry it
        self.arts_of = defaultdict(list)  # exhibit id -> articulation records
        for k, r in ut.items():
            for e in (r or {}).get("source_exhibit_ids") or []:
                self.ids_of[k].add(e)
        for a in arts:
            e = a.get("exhibit_id")
            self.arts_of[e].append(a)
            if a.get("cpl_type_description"):
                self.official[e].add(a["cpl_type_description"])
            k = find_title(self.key_of, a.get("exhibit_title") or "")
            if k:
                self.ids_of[k].add(e)
        for e, t, ty in map_rows or []:
            if ty:
                self.official[e].add(ty)
            k = find_title(self.key_of, t)
            if k and e:
                self.ids_of[k].add(e)
        self.titles_of_canon = defaultdict(list)
        for k, r in ut.items():
            self.titles_of_canon[(r or {}).get("unified_title")].append(k)

    def type_of(self, e):
        return exhibit_type(e, self.official.get(e))

    def pair_canonical(self, key, e):
        r = self.ut.get(key) or {}
        return (r.get("exhibit_unified_titles") or {}).get(e) or r.get("unified_title")

    def sam_curated(self, canon):
        """A person's save on any credentials.json record, on the overlay (reviewed_by or a field_reviews stamp), or on
        any local title under the canonical. A person's save is final, whoever made it, and the committed records name
        every person by one label. The name stays: the committed lists carry it as `target_sam_curated`."""
        for rec in self.creds.get(canon) or []:
            if is_person((rec or {}).get("reviewed_by")):
                return True
        ov = self.overlay.get(canon) or {}
        if is_person(ov.get("reviewed_by")) or any(is_person((v or {}).get("by"))
                                                   for v in (ov.get("field_reviews") or {}).values()):
            return True
        return any(is_person((self.ut.get(k) or {}).get("reviewed_by")) for k in self.titles_of_canon.get(canon, []))


# ── apply ─────────────────────────────────────────────────────────────────────────────────────────────────────────

def _row_key(row):
    return (row["exhibit_id"], row["local_title"])


def slash_wait(to, creds, slash_plan):
    """Why an assign or repoint row waits on the slash-to-and rename, or None (COBIx on #3472, comment 6965961839,
    S679; repoint rows too, the S679 conductor, 2026-11-18, so no re-point writes a key `kb/slash_titles.py --check`
    would fail).

    Sam's ruling of 2026-11-18 writes a slash joining words as "and", so the UA plumbing family reads "UA Plumbers and
    Pipefitters" once kb/slash_titles.py's plan runs. An assign row whose target still spells its family head with
    the slash would land the exhibit under the old key; if the rename has not run, the series sits under two family
    names until it does, and if it has run, the apply would create the slash key again. So the row holds while its
    target differs from the rule's form (kb/slash_titles.ruled_form, the one rule), and a rebuild after the rename
    points it at the "and" key. The plan's state is read from kb/credentials.json the way kb/ruled_renames.py reads
    it: an entry is done once its old title has left the credentials."""
    ruled = slash_titles.ruled_form(to)
    if ruled == to:
        if to not in creds and slash_titles.word_slash(to):
            return ("slash-to-and: the target %r is a new key whose slash stands between two whole names, which the "
                    "rule holds for a person (rule d, S679); a person names it, then the list is rebuilt" % to)
        return None
    entries = {e["old"]: e["new"] for e in (slash_plan or {}).get("entries") or []}
    held = {h["old"]: h.get("why") or "" for h in (slash_plan or {}).get("held") or []}
    pid = (slash_plan or {}).get("plan_id") or slash_titles.PLAN_ID
    if to in held:
        return ("slash-to-and: the plan %s holds the target %r for a person (%s); a person settles its spelling, "
                "then the list is rebuilt" % (pid, to, held[to].split(":")[0]))
    if to in creds:
        return ("slash-to-and: waits on the rename (plan %s), which re-keys the target %r to %r; run the rename, "
                "rebuild the list, then apply, so one series never sits under two family names"
                % (pid, to, entries.get(to, ruled)))
    if to in entries:
        return ("slash-to-and: the rename has run and %r is now %r; rebuild the list "
                "(python3 kb/_build_exhibit_repoint_list.py) before the apply" % (to, entries[to]))
    return ("slash-to-and: the target %r is a new key that joins words with a slash, which the rule writes %r "
            "(Sam, 2026-11-18); rebuild the list" % (to, ruled))


def plan(rows, ut, creds, arts, with_exhibit_grain=False, slash_plan=None, no_course=()):
    """Decide each applicable row's grain, or why it is held. Pure: reads, never writes.

    Holds first, grain after (COBIx on #3472, S679): a title-grain rewrite moves every exhibit that reads the title,
    so a row takes it only when every other exhibit on the title moves to the same target in this same apply.
    `slash_plan` is the slash-to-and plan; None reads the committed one (kb/slash_titles.load_plan)."""
    if slash_plan is None:
        slash_plan = slash_titles.load_plan() or {}
    idx = Index(ut, creds, arts)
    live = [r for r in rows if r.get("action") in APPLIED_ACTIONS]
    seen, dupes = set(), set()
    for r in live:
        k = _row_key(r)
        if k in seen:
            dupes.add(k)
        seen.add(k)
    # Pass 1: every hold that does not depend on what the other rows do.
    decided = []
    for r in live:
        k = _row_key(r)
        held = None
        key = find_title(idx.key_of, r["local_title"])
        grain = ""
        if k in dupes:
            held = "the pair is on the list twice"
        elif r["action"] in ("repoint", "assign") and r.get("to") in no_course:
            held = NO_COURSE_HOLD
        elif r["action"] == "assign":
            if key:
                held = "the local title already has a canonical (assign is for an unclassified title)"
            elif r.get("to") is None:
                held = "no target"
            else:
                held = slash_wait(r["to"], creds, slash_plan)
                grain = "" if held else "new-title"
        elif not key:
            held = "local title not in kb/unified_titles.json"
        else:
            now = idx.pair_canonical(key, r["exhibit_id"])
            if now != r.get("from"):
                held = "drift: the pair now sits under %r, not %r" % (now, r.get("from"))
            elif r["action"] == "confirm":
                grain = "title"
            elif (r.get("target_sam_curated") or (r.get("to") in creds and idx.sam_curated(r["to"]))) \
                    and not r.get("allow_sam_target"):
                held = "target is Sam-curated; a bot row never lands on it unless its rule allows"
            elif r["exhibit_id"] not in idx.ids_of.get(key, set()):
                held = "exhibit id not seen on this local title"
            elif r.get("to") == r.get("from"):
                held = "target is the current canonical"
            elif r["action"] == "repoint" and str((ut.get(key) or {}).get("classified_by") or "").startswith(CURATOR_ASSIGNED):
                held = "a curator's decision set this title; a bot row never moves it"
            elif r["action"] == "repoint":
                held = slash_wait(r["to"], creds, slash_plan)
        decided.append([r, key, grain, held])
    # Pass 2: each repoint's grain, from the rows that really move. A held row stays where it is, so it never counts
    # as moving; holding a row can turn a sibling from title grain to exhibit grain (held too, without
    # --with-exhibit-grain), so the pass repeats until no new hold appears. Holds only grow, so it ends.
    while True:
        moving = defaultdict(dict)  # title key -> {exhibit id: target}, held rows left out
        for r, key, _grain, held in decided:
            if r["action"] == "repoint" and not held:
                moving[key][r["exhibit_id"]] = r["to"]
        new_hold = False
        for d in decided:
            r, key, _grain, held = d
            if held or r["action"] != "repoint":
                continue
            others = idx.ids_of.get(key, set()) - {r["exhibit_id"]}
            stay = [e for e in others if moving[key].get(e) != r["to"]]
            if stay:
                d[2] = "exhibit"
                if not with_exhibit_grain:
                    d[3] = ("exhibit grain: the title is shared with %d exhibit(s) that stay, and the dashboard "
                            "reads the title alone (pass --with-exhibit-grain once it reads "
                            "exhibit_unified_titles)" % len(stay))
                    new_hold = True
            else:
                d[2] = "title"
        if not new_hold:
            break
    return [dict(r, _key=key, _grain=grain, _held=held) for r, key, grain, held in decided]


def names_of(rec):
    """Every canonical one unified_titles entry names: its title-grain link and each exhibit-grain link."""
    rec = rec or {}
    return {t for t in [rec.get("unified_title")] + list((rec.get("exhibit_unified_titles") or {}).values()) if t}


def retire_emptied(ut_before, ut, creds, applied):
    """Take out of `creds` each canonical this apply emptied, and return {title: {"records", "to"}}.

    Emptied: an entry this apply changed named the title before, and no unified_titles entry names it now. The
    credential catalog's keys are the reference's titles (tests/credential_catalog_issuer_key_test.py), so a key left
    behind with no local title turns `main` red and leaves a dead end in the Exhibits review list (the apply of
    2026-12-15 left five; #4890 retired them by hand). `to` is where the apply sent the title's exhibits, for the
    retire ledger's line (kb/unclassified_fold/retires.json). A title an exhibit-grain row only partly moved is
    still named by its entry's title-grain link, so it stays."""
    was = set()
    for before in ut_before.values():
        was |= names_of(before)
    now = set()
    for rec in ut.values():
        now |= names_of(rec)
    out = {}
    for title in sorted(t for t in was - now if t in creds):
        to = sorted({a["to"] for a in applied if a.get("from") == title and a.get("to")})
        out[title] = {"records": creds.pop(title), "to": to}
    return out


NO_COURSE_HOLD = "no credited course: the canonical title it would create takes no articulation with it"


def apply_rows(rows, ut, creds, arts, with_exhibit_grain=False, today=None, slash_plan=None):
    """Apply the list's applicable rows to in-memory copies. Returns (ut, creds, arts, undo, report). The caller
    decides whether to write; a dry run simply discards the copies. `slash_plan` as in plan().

    A canonical title is created only when it credits a course (Sam, 2026-12-15: "Leave ... out unless they credit a
    course"): a row whose new target would take no articulation with it is held, and the apply is planned again
    without it, until every created title carries one. Holds only grow, so it ends."""
    no_course = set()
    while True:
        out = _apply_rows(rows, ut, creds, arts, with_exhibit_grain, today, slash_plan, no_course)
        undo = out[3]
        carried = {c["after"]["unified_title"] for c in undo["articulations"]}
        bare = {k for k in undo["credentials_created"] if k not in carried}
        if not bare:
            return out
        no_course |= bare


def _apply_rows(rows, ut, creds, arts, with_exhibit_grain, today, slash_plan, no_course):
    today = today or date.today().isoformat()
    ut, creds = copy.deepcopy(ut), copy.deepcopy(creds)
    arts = copy.deepcopy(arts)
    decided = plan(rows, ut, creds, arts, with_exhibit_grain, slash_plan, no_course)
    ut_before, cred_created, art_changed = {}, {}, []
    applied, held = [], []
    pair_arts = defaultdict(list)
    for i, a in enumerate(arts):
        pair_arts[(a.get("exhibit_id"), norm(a.get("exhibit_title")))].append(i)
    untouched_before = {}
    for r in decided:
        if r["_held"]:
            held.append({"exhibit_id": r["exhibit_id"], "local_title": r["local_title"], "batch": r.get("batch"),
                         "action": r["action"], "why": r["_held"]})
            continue
        key, e, to = r["_key"], r["exhibit_id"], r.get("to")
        if r["action"] == "assign":
            key = r["local_title"]
            ut_before.setdefault(key, None)
            ut[key] = {"unified_title": to, "confidence_title": r.get("confidence", 0.85),
                       "classified_at": today, "classified_by": COHORT + " (" + (r.get("batch") or "") + ")",
                       "reviewed_at": None, "reviewed_by": None, "source_exhibit_ids": [e],
                       "quality_flag": None, "_notes": r.get("reason")}
        elif r["action"] == "confirm":
            ut_before.setdefault(key, copy.deepcopy(ut[key]))
            rec = ut[key]
            rec["confidence_title"] = max(float(rec.get("confidence_title") or 0.0), CONFIRM_TO)
            rec["confirmed_by"], rec["confirmed_at"] = COHORT, today
        else:
            ut_before.setdefault(key, copy.deepcopy(ut[key]))
            rec = ut[key]
            if r["_grain"] == "title":
                rec["unified_title"] = to
            else:
                rec.setdefault("exhibit_unified_titles", {})[e] = to
        if r["action"] in ("repoint", "assign"):
            # The articulation carries the target's issuer: the existing credential's highest-confidence record
            # (the dashboard's issuer_pick), else the row's issuer for a new key.
            recs = [x for x in creds.get(to) or [] if x]
            art_issuer = (sorted(recs, key=lambda x: (-(x.get("confidence_issuer") or 0.0),
                                                      x.get("issuing_agency") or ""))[0].get("issuing_agency")
                          if recs else r.get("target_issuer"))
            # A row marked keep_listing_issuer (the cert-based twin rule, kb/exhibit_blocker_rules.py) moves an
            # exhibit to a typed twin of the same title: a listing that already names its issuing agency keeps it,
            # and the target's or the row's issuer fills only a listing that names none (Sam, 2026-12-15, after the
            # first apply moved two ACE listings and one State Fire Training listing to California Community
            # Colleges). A graded split, unmarked, still takes the row's issuer for its new key.
            keep_own = bool(r.get("keep_listing_issuer"))
            if to not in creds:
                cred_created[to] = None
                creds[to] = [{"issuing_agency": r.get("target_issuer"), "training_agency": None,
                              "confidence_issuer": 0.8, "confidence_trainer": None, "classified_at": today,
                              "classified_by": COHORT + " (" + (r.get("batch") or "") + ")",
                              "reviewed_at": None, "reviewed_by": None}]
            # Re-issue only this pair's articulations.
            for i in pair_arts.get((e, norm(r["local_title"])), []):
                a = arts[i]
                if r["action"] == "repoint" and a.get("unified_title") != r.get("from"):
                    continue
                before = {"unified_title": a.get("unified_title"), "issuing_agency": a.get("issuing_agency")}
                a["unified_title"] = to
                if art_issuer and not (keep_own and a.get("issuing_agency")):
                    a["issuing_agency"] = art_issuer
                art_changed.append({"course_id": a.get("course_id"), "exhibit_id": e,
                                    "exhibit_title": a.get("exhibit_title"), "before": before,
                                    "after": {"unified_title": a["unified_title"],
                                              "issuing_agency": a.get("issuing_agency")}})
        applied.append({"exhibit_id": e, "local_title": r["local_title"], "batch": r.get("batch"),
                        "action": r["action"], "grain": r["_grain"], "from": r.get("from"), "to": to})
    # Guard: every articulation this apply did not name is byte-identical.
    changed_idx = {(c["course_id"], c["exhibit_id"], c["exhibit_title"]) for c in art_changed}
    _ = untouched_before
    cred_retired = retire_emptied(ut_before, ut, creds, applied)
    undo = {
        "_about": "Every value the pair re-point changed, before and after. undo_pairs() reverses it; a value "
                  "changed since is refused. A title or credential absent before is null. credentials_retired holds "
                  "each canonical the apply emptied (no local title names it any more), with its records and the "
                  "titles its exhibits went to; the undo puts it back as a key.",
        "unified_titles": {k: {"before": b, "after": copy.deepcopy(ut.get(k))} for k, b in ut_before.items()},
        "credentials_created": {k: copy.deepcopy(creds[k]) for k in cred_created},
        "credentials_retired": cred_retired,
        "articulations": art_changed,
    }
    report = {"applied": applied, "held": held,
              "retired": [{"title": k, "to": v["to"]} for k, v in cred_retired.items()],
              "counts": {"rows": len(rows), "applicable": len(decided), "applied": len(applied), "held": len(held),
                         "by_batch_applied": dict(Counter(a["batch"] for a in applied)),
                         "by_grain": dict(Counter(a["grain"] for a in applied)),
                         "titles_changed": len(ut_before), "credentials_created": len(cred_created),
                         "credentials_retired": len(cred_retired),
                         "articulations_reissued": len(art_changed),
                         "articulation_pairs_reissued": len({(c["exhibit_id"], c["exhibit_title"]) for c in art_changed}),
                         "articulations_untouched": len(arts) - len(changed_idx)}}
    return ut, creds, arts, undo, report


def undo_pairs(undo, ut, creds, arts, force=False):
    """Reverse one pair apply from its pair_undo.json. Returns (ut, creds, arts, skipped).

    The unit is the local title: its unified_titles entry and the articulations the apply re-issued under it. A title
    whose entry or any of whose articulations changed since the apply is left whole, as it stands, so its link and its
    articulations stay in step. A created canonical is removed only when it is unchanged and nothing still names it
    after the undo. `skipped` lists every value left in place as (store, key, why); without `force` the caller
    refuses the whole undo when it is not empty, and with `force` the rest is restored and `skipped` is the report
    (COBIx on #3472, S679)."""
    ut, creds, arts = copy.deepcopy(ut), copy.deepcopy(creds), copy.deepcopy(arts)
    skipped = []
    by_pair = defaultdict(list)
    for i, a in enumerate(arts):
        by_pair[(a.get("course_id"), a.get("exhibit_id"), a.get("exhibit_title"))].append(i)
    groups = defaultdict(lambda: {"ut": [], "arts": []})  # normalized local title -> what the apply changed under it
    for k in (undo.get("unified_titles") or {}):
        groups[norm(k)]["ut"].append(k)
    for c in undo.get("articulations") or []:
        groups[norm(c["exhibit_title"])]["arts"].append(c)
    restores = []
    for g in groups.values():
        ut_changed = {k for k in g["ut"] if ut.get(k) != undo["unified_titles"][k]["after"]}
        taken, hits = set(), []  # hits: (articulation change, its index now, or None when it changed since)
        for c in g["arts"]:
            idxs = by_pair.get((c["course_id"], c["exhibit_id"], c["exhibit_title"]), [])
            hit = [i for i in idxs if i not in taken and arts[i].get("unified_title") == c["after"]["unified_title"]
                   and arts[i].get("issuing_agency") == c["after"]["issuing_agency"]]
            if hit:
                taken.add(hit[0])
            hits.append((c, hit[0] if hit else None))
        if ut_changed or any(i is None for _, i in hits):
            for k in g["ut"]:
                skipped.append(("unified_titles", k, "changed since the apply" if k in ut_changed
                                else "its local title changed since the apply"))
            for c, i in hits:
                skipped.append(("articulations", c["exhibit_id"] + " " + str(c["course_id"]),
                                "changed since the apply" if i is None
                                else "its local title changed since the apply"))
            continue
        restores.append((g, hits))
    for g, hits in restores:
        for k in g["ut"]:
            before = undo["unified_titles"][k]["before"]
            if before is None:
                ut.pop(k, None)
            else:
                ut[k] = copy.deepcopy(before)
        for c, i in hits:
            arts[i]["unified_title"] = c["before"]["unified_title"]
            arts[i]["issuing_agency"] = c["before"]["issuing_agency"]
    named = {a.get("unified_title") for a in arts}
    for r in ut.values():
        named.add((r or {}).get("unified_title"))
        named.update(((r or {}).get("exhibit_unified_titles") or {}).values())
    # A canonical the apply retired goes back as a key once a restored title names it again. One that is a key
    # already (a rename since made it a title again) is left as it stands and listed.
    for k, v in (undo.get("credentials_retired") or {}).items():
        if k in creds:
            skipped.append(("credentials", k, "retired by the apply and a key again since"))
        elif k in named:
            creds[k] = copy.deepcopy(v["records"])
        else:
            # Its local title was left whole (changed since), so nothing names it: it stays retired, and is listed.
            skipped.append(("credentials", k, "retired by the apply; no restored title names it"))
    for k, after in (undo.get("credentials_created") or {}).items():
        if creds.get(k) != after:
            skipped.append(("credentials", k, "changed since the apply"))
        elif k in named:
            skipped.append(("credentials", k, "still named by a title or articulation the undo left in place"))
        else:
            creds.pop(k, None)
    return ut, creds, arts, skipped
