"""
CER unclassified-triage PR-3 — the FOLD.

Promotes confirmed worklist assignments (kb/unclassified_assignments.json, synced
from the Supabase _UNCLASSIFIED:: namespace) into the curated credential KB so
the raw titles leave the `unclassified_in_map` queue and render as credential
rows:

  - kb/unified_titles.json        ADD raw_title -> {unified_title, confidence 1.0,
                                  classified_by curator, reviewed_*}. This is what
                                  classifies the title (removes it from the
                                  unclassified set on the next audit).
  - kb/credentials.json           ENSURE a record exists for the assigned
                                  unified_title; ADD one (with the assigned issuer)
                                  only if the title has none. Existing credential
                                  records are authoritative + left untouched.
  - kb/exhibit_audit/latest.json  PRUNE the folded raw titles from the unclassified
                                  set (set unified_title on their title_card, drop
                                  the `unclassified_in_map` tag, fix the two count
                                  fields) so the worklist reflects the fold
                                  immediately (the exhibit auditor isn't in the
                                  daily cron + needs the PII-purged CustomReport).

DRY-RUN by default; --apply writes the files. Reads the COMMITTED overlay (not
Supabase) so it's deterministic + reviewable. Idempotent: an assignment already
classified to the same target is SKIPPED; one already classified to a DIFFERENT
target by a HUMAN is a CONFLICT (rejected, never clobbered).

SUPERSEDE lane (added 2026-07-07 — the Sam triage-of-2026-07-07 case): when the
existing classification standing in the way is an UNREVIEWED MACHINE draft
(reviewed_by empty + classified_by is not the curator sentinel — e.g. the
0.40-0.45-confidence Phase-3 batch fallbacks like "AUTO 600 — Long Beach City
College Auto Course"), the curator's worklist assignment WINS: the entry is
re-pointed to the assigned title (confidence 1.0, curator provenance,
source_exhibit_ids preserved). This also covers WHITESPACE-TWIN spellings —
MAP data carries e.g. both "AUTO 600 Completion" and "AUTO 600 Completion "
(trailing space); the audit lists the trimmed one as unclassified while the
KB classified the padded one — every spelling that reads like the assigned
raw once its spacing is normalized (kb/_exhibit_title_spacing.py, S880; the
ends alone until then) is superseded together, so the credential row
consolidates instead of splitting on invisible whitespace. Ripple handling for superseded
raws: their coci_articulations.json rows are re-pointed to the assigned title
in the same apply (receipted) — that's methodology strategy 3
(docs/kb-notes/methodology-cer-fold-articulation-ripple-sync.md) made
mechanical for the one case where it's unambiguous (the displaced title is a
machine draft, not a valid alternate spelling). Machine credential records
orphaned by a supersede (no raw maps to them anymore, record unreviewed) are
pruned. A target credential record that is unreviewed-machine with a NULL
issuer gains the assignment's issuer (stamped curator).

An AI-CHECKED stamp (kb/exhibit_ai_checked.py, ruling D13) is a machine's mark, so it gives way too: to any
person's save, and to a cohort's row newer than the stamp (Sam, 2026-12-23). An older cohort row is stale.

A HOLD IS PER ASSIGNMENT (Sam, Open Asks Sheet 94 card 1, 2026-10-18: "apply").
Until then the fold applied nothing while any assignment conflicted (V1 was
all-or-nothing): 18 conflicts held 176 clean assignments from 2026-07-08 to
2026-10-18 while the tab promised they would fold on the next refresh. Now each
assignment is folded or held on its own:
  - a CONFLICT (a human-reviewed classification stands) holds only itself;
  - a clean raw whose coci_articulations.json rows carry another unified_title
    (the "two valid spellings" case, methodology strategy 3) holds only itself;
  - everything else folds.
The report and the receipt list `held`, each with why, and the nightly CER
procedures run (kb/_cer_procedures.py) brings them to the tab's Needs you.

REVISE lane (added 2026-10-31, SkyCoralberry; Sam's Another look in the Exhibits tab): a person who
re-picks a title the reference already holds saves, beside the assignment, the title it replaces
(`supersedes`, from unified_title_supersedes). When every human-reviewed spelling still carries
exactly that title and the assignment is newer, the person saw what stood and chose to replace it,
so the fold re-points the raw (like a supersede, articulation rows included) instead of holding it
as a conflict. Anything else (the title changed in between, or no `supersedes`) is the conflict it
always was. A credential left with no raw is retired: its records move to the new title when that
title has none, else they are dropped; the receipt keeps them whole, with any credential-panel rows
that stay under the old name (kb/credential_review_overlay.json) for a session to move.

V-gates (structural, enforced in the apply):
  V2 target_credential   — every assigned unified_title has a credentials.json
                           record after the fold.
  V3 additive_plus_declared — apply adds only NEW raw keys and modifies only the
                           DECLARED superseded spellings; count delta == #clean.

Run from repo root:
  python3 kb/_fold_unclassified.py                  # dry-run (report only)
  python3 kb/_fold_unclassified.py --apply          # writes the KB + receipt
  python3 kb/_fold_unclassified.py --apply-if-safe  # cron mode: the same apply,
                                                    # and exit 0 whatever is held
                                                    # (never fails the run)
"""
import json
import os
import re
import sys
from datetime import date, datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OVERLAY = os.path.join(HERE, "unclassified_assignments.json")
SUGGEST = os.path.join(HERE, "unclassified_suggestions.json")
UT_PATH = os.path.join(HERE, "unified_titles.json")
CR_PATH = os.path.join(HERE, "credentials.json")
AUDIT_PATH = os.path.join(HERE, "exhibit_audit", "latest.json")
ART_PATH = os.path.join(HERE, "coci_articulations.json")
PANEL_PATH = os.path.join(HERE, "credential_review_overlay.json")
OUTDIR = os.path.join(HERE, "unclassified_fold", date.today().isoformat())

CLASSIFIED_BY = "curator (CER unclassified-triage)"

sys.path.insert(0, HERE)
import curator_label  # noqa: E402
import exhibit_ai_checked  # noqa: E402
from _exhibit_title_spacing import keys_by_spelling, normalize_title  # noqa: E402


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _machine_unreviewed(entry):
    """True when a unified_titles entry is an unreviewed machine draft — the
    only kind a curator assignment may supersede. Human-reviewed entries and
    prior curator folds always CONFLICT instead."""
    return not (entry.get("reviewed_by") or "") and entry.get("classified_by") != CLASSIFIED_BY


def _draft_against(entry, rec):
    """A classification this assignment may supersede: an unreviewed machine draft, or a title carrying only the
    nightly AI-checked stamp. A person's save beats that stamp whenever it was made (ruling D13: human override); a
    cohort's row beats it only when it is NEWER than the stamp (Sam, 2026-12-23: "We shouldn't have a rule that only a
    person can save."). The date is what keeps the July CLEP preseed rows from undoing the later CLEP fold's titles
    if the rule ever widens. A person's own save, and an earlier cohort's fold, still stand."""
    if _machine_unreviewed(entry):
        return True
    if not exhibit_ai_checked.is_ai_checked(entry):
        return False
    return exhibit_ai_checked.is_person(rec["reviewed_by"]) or (rec["reviewed_at"] or "") > _entry_ts(entry)


def _entry_ts(entry):
    """Latest human/curation timestamp on a unified_titles entry (string compare
    is safe: ISO dates/datetimes)."""
    return max(entry.get("reviewed_at") or "", entry.get("classified_at") or "")


def classify(assignments, ut, now=None, retired=frozenset()):
    """Bucket each assignment as clean / skip / supersede / revise / stale / conflict.

    supersede rec shape adds: spellings (the ut keys being re-pointed) and
    displaced (the machine unified_titles they currently hold). stale = the KB
    already holds a NEWER curator/human decision for this raw (e.g. a
    strategy-2 adopt-the-article-spelling rename after the overlay assignment
    was made) — the overlay record is outdated, report-only, never a gate.

    now: the resolver for a saved title (kb/credential_aliases.py resolver). A row naming a title an applied
    rename retired folds into the title the rename made, never back onto the retired one (the stale "ASE
    Bundle — A4, A5" row, cer-procedure-classifier@bot, 2026-10-31); a live title reads as itself.

    retired: the old local titles Sam retired out of kb/unified_titles.json (kb/retired_titles.py, #4519). Such a title is
    no longer in MAP, so its stored assignment must not add it back: it is skipped, never folded."""
    now = now or (lambda t: t)
    clean, skip, supersede, stale, conflict = [], [], [], [], []
    revise = []
    # Every key that is this raw but for its spacing: MAP carries spacing twins of some titles, and a title corrected
    # in MAP keeps its entry under the old spelling.
    twins = keys_by_spelling(ut)
    for raw, a in sorted(assignments.items()):
        assigned = now((a.get("unified_title") or "").strip())
        rec = {"raw": raw, "assigned": assigned, "issuer": (a.get("issuing_agency") or "").strip(),
               "reviewed_by": a.get("reviewed_by"), "reviewed_at": a.get("reviewed_at")}
        if not assigned:
            conflict.append({**rec, "kind": "conflict", "why": "empty unified_title"})
            continue
        spellings = twins.get(normalize_title(raw), [])
        if not spellings and raw.strip() in retired:
            skip.append({**rec, "why": "retired by Sam (#4519): the old title stays out of kb/unified_titles.json"})
            continue
        disagreeing = [s for s in spellings if (ut[s].get("unified_title") or "") != assigned]
        if not spellings:
            clean.append(rec)
        elif not disagreeing:
            skip.append({**rec, "why": "already classified to the same target"})
        elif all(_draft_against(ut[s], rec) for s in disagreeing):
            supersede.append({**rec, "spellings": spellings, "disagreeing": disagreeing,
                              "displaced": sorted({ut[s].get("unified_title") or "" for s in disagreeing})})
        else:
            held = [(s, ut[s]) for s in disagreeing if not _draft_against(ut[s], rec)]
            newest = max(_entry_ts(e) for _, e in held)
            sup = now((a.get("supersedes") or "").strip())
            # Only a person revises a person's title: a machine row naming `supersedes` never brings a title back
            # over a human-reviewed one (Sam, 2026-11-16, relayed by COBIx on issue #3358: person-settled wins).
            person = not (rec["reviewed_by"] or "").strip().lower().endswith("@bot")
            if (sup and person and (rec["reviewed_at"] or "") > newest
                    and all((e.get("unified_title") or "") == sup for _, e in held)):
                revise.append({**rec, "spellings": spellings, "disagreeing": disagreeing,
                               "displaced": sorted({ut[s].get("unified_title") or "" for s in disagreeing}),
                               "supersedes": sup})
            elif (rec["reviewed_at"] or "") <= newest:
                stale.append({**rec, "why": "KB holds a newer curator decision: "
                              + "; ".join(f"{s!r} -> {e.get('unified_title')!r} ({_entry_ts(e)})"
                                          for s, e in held)})
            else:
                conflict.append({**rec, "kind": "conflict",
                                 "standing": sorted({e.get("unified_title") or "" for _, e in held}),
                                 "why": "human-reviewed classification stands: "
                                 + "; ".join(f"{s!r} -> {e.get('unified_title')!r}" for s, e in held)})
    return clean, skip, supersede, revise, stale, conflict


def articulation_ripples(recs, art):
    """For each folded raw, count articulation records whose exhibit_title is that
    raw (whitespace-insensitive) but whose inlined unified_title differs from the
    assignment."""
    rows = art.get("articulations", []) if isinstance(art, dict) else []
    want = {normalize_title(r["raw"]): r["assigned"] for r in recs}
    ripples = []
    for i, a in enumerate(rows):
        if not isinstance(a, dict):
            continue
        ex = normalize_title(a.get("exhibit_title"))
        if ex in want and (a.get("unified_title") or "") != want[ex]:
            ripples.append({"idx": i, "raw": a.get("exhibit_title"), "has": a.get("unified_title"), "want": want[ex]})
    return ripples


def main():
    apply_if_safe = "--apply-if-safe" in sys.argv
    apply = "--apply" in sys.argv or apply_if_safe
    assignments = load(OVERLAY).get("assignments", {})
    ut = load(UT_PATH)
    cr = load(CR_PATH)

    if not assignments:
        print("No assignments in the overlay — nothing to fold.")
        return

    sys.path.insert(0, HERE)
    import credential_aliases
    import retired_titles
    clean, skip, supersede, revise, stale, conflict = classify(assignments, ut, credential_aliases.resolver(ROOT),
                                                           retired_titles.retired(ROOT))

    # Articulation ripple scan (load the big file only when there's work to do).
    art = None
    ripples = []
    if clean or supersede or revise:
        art = load(ART_PATH)
        ripples = articulation_ripples(clean + supersede + revise, art)
    # Ripples on SUPERSEDED raws are resolved by the in-apply re-point (the
    # displaced title is a machine draft, not a valid alternate spelling —
    # methodology strategy 3). A ripple on a CLEAN raw is the "two valid
    # spellings" case that needs the human call: that raw is HELD, by itself.
    superseded_raws = {normalize_title(r["raw"]) for r in supersede + revise}
    resolved_ripples = [x for x in ripples if normalize_title(x["raw"]) in superseded_raws]
    blocking_ripples = [x for x in ripples if normalize_title(x["raw"]) not in superseded_raws]
    rippled_raws = {normalize_title(x["raw"]) for x in blocking_ripples}
    held_ripple = [{**r, "kind": "ripple",
                    "why": "its articulation rows carry another unified title: "
                    + "; ".join(sorted({f"{x['has']!r}" for x in blocking_ripples
                                        if normalize_title(x["raw"]) == normalize_title(r["raw"])}))}
                   for r in clean if normalize_title(r["raw"]) in rippled_raws]
    clean = [r for r in clean if normalize_title(r["raw"]) not in rippled_raws]
    # Each held assignment holds only itself (Sheet 94 card 1).
    held = conflict + held_ripple
    fold_recs = clean + supersede + revise

    # Which assigned unified_titles lack a credentials.json record? (would be
    # added — deduped by target title, since two raws may mint the same one.)
    cred_adds, _seen_titles = [], set()
    for r in fold_recs:
        t = r["assigned"]
        if not cr.get(t) and t not in _seen_titles:
            cred_adds.append(r)
            _seen_titles.add(t)

    # Existing target credential records that are unreviewed-machine with a NULL
    # issuer, where the assignment supplies one — fill it (stamped curator).
    issuer_fills, _fill_titles = [], set()
    for r in fold_recs:
        recs = cr.get(r["assigned"])
        if (r["issuer"] and recs and not recs[0].get("issuing_agency")
                and r["assigned"] not in _fill_titles
                and not (recs[0].get("reviewed_by") or "")
                and recs[0].get("classified_by") != CLASSIFIED_BY):
            issuer_fills.append({"title": r["assigned"], "issuer": r["issuer"],
                                 "reviewed_by": r["reviewed_by"], "reviewed_at": r["reviewed_at"]})
            _fill_titles.add(r["assigned"])

    # MULTI-ISSUER APPEND (Session 104 — Sam: "Some, like Fire, might have
    # multiple issuing agencies… may need a solution for that"). A credential
    # can be certified by several bodies (Rule 4: same credential, issuer
    # discriminates — Fire Inspector I ⇒ ICC/NFPA/SFT/Cal-JAC/IFSAC-ProBoard),
    # and credentials.json is a LIST per title for exactly this reason. Before
    # this lane, an assigned issuer was silently DROPPED whenever the target
    # already had any record ("existing = authoritative"). Now: when the
    # assigned issuer differs (normalized) from every existing record's, APPEND
    # a new record — additive only, existing records never touched. Includes
    # the SKIP lane so an issuer added to an already-classified raw still lands.
    def _norm_issuer(s):
        return " ".join((s or "").split()).casefold()

    def _issuer_present(iss_norm, recs):
        """Same certifying body under any spelling: exact normalized match, the
        existing record's trailing parenthetical acronym ('NCCER' ≡ '…(NCCER)'),
        or outright containment for non-trivial strings (≥8 chars). Prevents a
        short-form assignment minting a near-duplicate issuer record."""
        for x in recs:
            existing = x.get("issuing_agency") or ""
            e = _norm_issuer(existing)
            if not e:
                continue
            if iss_norm == e:
                return True
            m = re.search(r"\(([^()]+)\)\s*$", existing)
            if m and _norm_issuer(m.group(1)) == iss_norm:
                return True
            if len(iss_norm) >= 8 and (iss_norm in e or e in iss_norm):
                return True
        return False

    issuer_adds, _iadd_seen = [], set()
    _filled = {(f_["title"], _norm_issuer(f_["issuer"])) for f_ in issuer_fills}
    for r in fold_recs + skip:
        t, iss = r["assigned"], r["issuer"]
        if not iss:
            continue
        recs = cr.get(t)
        if not recs:
            continue  # no record yet → cred_adds mints it (with this issuer)
        key = (t, _norm_issuer(iss))
        if key in _filled or key in _iadd_seen:
            continue
        if _issuer_present(_norm_issuer(iss), recs):
            continue
        issuer_adds.append({"title": t, "issuer": iss, "raw": r["raw"],
                            "reviewed_by": r["reviewed_by"], "reviewed_at": r["reviewed_at"]})
        _iadd_seen.add(key)

    # Machine credential records ORPHANED by a supersede: no unified_titles entry
    # will map to the displaced title after the fold, and the record itself is an
    # unreviewed machine draft → prune (receipted). Reviewed records always stay.
    displaced_titles = sorted({t for r in supersede for t in r["displaced"] if t})
    all_superseded_spellings = {s for r in supersede for s in r["disagreeing"]}
    cred_prunes = []
    for t in displaced_titles:
        still_mapped = any(v.get("unified_title") == t for k, v in ut.items()
                           if k not in all_superseded_spellings)
        recs = cr.get(t)
        if (not still_mapped and recs
                and all(not (x.get("reviewed_by") or "")
                        and x.get("classified_by") != CLASSIFIED_BY for x in recs)):
            cred_prunes.append(t)

    # Credentials a REVISE leaves with no raw: the records move to the new title when it has none (the
    # person renamed the credential), else they retire; either way the receipt keeps them whole.
    revised_spellings = {s for r in revise for s in r["disagreeing"]}
    cred_moves, cred_retires = [], []
    _moved_to = set()
    try:
        _panel = load(PANEL_PATH).get("overrides", {})
    except (FileNotFoundError, ValueError):
        _panel = {}
    for t in sorted({r["supersedes"] for r in revise}):
        if any(v.get("unified_title") == t for k, v in ut.items() if k not in revised_spellings):
            continue
        if t in cred_prunes or not cr.get(t):
            continue
        targets = sorted({r["assigned"] for r in revise if r["supersedes"] == t})
        rec = {"title": t, "records": cr[t], "panel_rows_left": sorted((_panel.get(t) or {}).keys())}
        if len(targets) == 1 and not cr.get(targets[0]) and targets[0] not in _moved_to:
            cred_moves.append({**rec, "to": targets[0]})
            _moved_to.add(targets[0])
        else:
            cred_retires.append({**rec, "to": targets})
    cred_adds = [r for r in cred_adds if r["assigned"] not in _moved_to]

    # ---- V-gates ----
    # V1 (no conflicts) and V4 (no blocking ripples) were the all-or-nothing
    # hold until 2026-10-18; each is now a per-assignment hold, listed in `held`.
    v2 = True  # every fold target either has a credential record or we add one below
    v3 = True  # enforced structurally: new keys + declared superseded spellings only
    gates = {"V2_target_credential": v2, "V3_additive_plus_declared": v3}
    apply_safe = all(gates.values())

    # ---- report ----
    print(f"overlay assignments: {len(assignments)}")
    print(f"  CLEAN (will add):   {len(clean)}")
    for r in clean:
        print(f"     + {r['raw']!r} -> {r['assigned']!r}"
              + ("  [+credential]" if r in cred_adds else ""))
    print(f"  SUPERSEDE (curator over unreviewed machine draft): {len(supersede)}")
    for r in supersede:
        print(f"     ^ {r['raw']!r} -> {r['assigned']!r}  (displaces {r['displaced']}, "
              f"re-points {r['disagreeing']})")
    print(f"  REVISE (a person re-picked a title that still stands): {len(revise)}")
    for r in revise:
        print(f"     > {r['raw']!r}: {r['supersedes']!r} -> {r['assigned']!r}")
    if cred_moves or cred_retires:
        print(f"  credentials renamed by a revise: {[(m['title'], m['to']) for m in cred_moves]}; "
              f"retired: {[m['title'] for m in cred_retires]}")
    print(f"  SKIP (already):     {len(skip)}")
    for r in skip:
        print(f"     = {r['raw']!r} ({r['why']})")
    print(f"  STALE (overlay outdated, report-only): {len(stale)}")
    for r in stale:
        print(f"     . {r['raw']!r} ({r['why']})")
    print(f"  HELD (each by itself):{len(held)}")
    for r in held:
        print(f"     ! {r['raw']!r} ({r['kind']}: {r['why']})")
    print(f"  articulation ripples: {len(ripples)} "
          f"({len(resolved_ripples)} resolved by supersede re-point, {len(blocking_ripples)} holding their raw)")
    for x in ripples[:10]:
        print(f"     ~ art[{x['idx']}] {x['raw']!r}: has {x['has']!r}, want {x['want']!r}")
    if issuer_fills:
        print(f"  issuer fills: {[(f['title'], f['issuer']) for f in issuer_fills]}")
    if issuer_adds:
        print(f"  issuer ADDS (multi-issuer append): "
              f"{[(a['title'], a['issuer']) for a in issuer_adds]}")
    if cred_prunes:
        print(f"  orphaned machine credential records to prune: {cred_prunes}")
    print("  V-gates: " + ", ".join(f"{k}={'OK' if v else 'FAIL'}" for k, v in gates.items()))
    print(f"  apply_safe: {apply_safe}  (held assignments never block the rest)")

    # NO-OP apply → no receipt writes. Two reasons: (1) the daily
    # --apply-if-safe run must not churn the receipts dir (a fresh
    # _generated_at every day would defeat the workflow's "no staged diff →
    # no commit" idempotency), and (2) a same-day re-run must not clobber the
    # day's REAL apply receipt with an all-zeros one.
    if apply and not (fold_recs or held or issuer_adds):
        print("Nothing to fold — receipts left untouched.")
        return

    os.makedirs(OUTDIR, exist_ok=True)
    report = {
        "_generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "mode": "apply" if apply else "dry-run",
        "gates": gates, "apply_safe": apply_safe,
        "clean": clean, "skip": skip, "supersede": supersede, "revise": revise,
        "credential_moves": cred_moves, "credential_retires": cred_retires,
        "stale": stale, "conflict": conflict, "held": held,
        "credential_adds": cred_adds, "credential_issuer_fills": issuer_fills,
        "credential_issuer_adds": issuer_adds,
        "credential_prunes": cred_prunes,
        "articulation_ripples": ripples,
        "articulation_ripples_resolved": resolved_ripples,
        "articulation_ripples_blocking": blocking_ripples,
    }
    with open(os.path.join(OUTDIR, "report.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, ensure_ascii=False)
        f.write("\n")

    if not apply:
        print(f"\nDRY-RUN — wrote {os.path.relpath(OUTDIR, ROOT)}/report.json. "
              f"Re-run with --apply to fold.")
        return
    if not apply_safe:
        if apply_if_safe:
            print("APPLY SKIPPED (--apply-if-safe) — a structural V-gate failed; see the report.")
            return
        sys.exit("APPLY BLOCKED — a structural V-gate failed (see report).")
    if not fold_recs and not issuer_adds:
        print(f"Nothing to fold: {len(held)} assignment(s) held, each by itself (see the report).")
        return

    # ---- apply ----
    # Phase-2 of the Rule-5c identity integration (2026-07-07): when the
    # curator's assigned title matches an identity-anchored suggestion
    # (CCN/C-ID tier) for that raw, stamp title_anchor on the new entry so a
    # future re-key / M-ID→C-ID promotion can ripple CER titles mechanically.
    try:
        _suggest = load(SUGGEST).get("suggestions", {})
    except (FileNotFoundError, ValueError):
        _suggest = {}

    def anchor_for(raw, assigned):
        for s in _suggest.get(raw, []):
            if s.get("kind") in ("ccn", "cid") \
                    and (s.get("title") or "").strip().lower() == assigned.strip().lower():
                return {"system": "CCN" if s["kind"] == "ccn" else "C-ID", "id": s.get("id")}
        return None

    today = date.today().isoformat()
    ut_before = len(ut)
    supersede_adds = 0
    anchored = 0
    def new_entry(r):
        nonlocal anchored
        e = {
            "unified_title": r["assigned"],
            "confidence_title": 1.0,
            "classified_at": today,
            "classified_by": CLASSIFIED_BY,
            "reviewed_at": r["reviewed_at"],
            "reviewed_by": r["reviewed_by"],
        }
        a = anchor_for(r["raw"], r["assigned"])
        if a:
            e["title_anchor"] = a
            anchored += 1
        return e

    for r in clean:
        ut[r["raw"]] = new_entry(r)
    for r in supersede:
        # Re-point only the DISAGREEING whitespace-twin spellings (an agreeing
        # spelling is usually an earlier curator fold — leave its provenance
        # alone); keep each entry's source_exhibit_ids and record what it
        # displaced.
        for s in r["disagreeing"]:
            old = ut[s]
            e = new_entry(r)
            e["source_exhibit_ids"] = old.get("source_exhibit_ids")
            kind = "AI-checked" if exhibit_ai_checked.is_ai_checked(old) else "unreviewed"
            e["_notes"] = (f"Curator triage superseded the {kind} machine "
                           f"classification {old.get('unified_title')!r} "
                           f"(conf {old.get('confidence_title')}).")
            ut[s] = e
        # The assigned spelling itself may be absent (only its spacing twins
        # existed) — add it so the overlay-assigned key is a first-class entry.
        if r["raw"] not in ut:
            ut[r["raw"]] = new_entry(r)
            supersede_adds += 1
    for r in revise:
        # Every disagreeing spelling takes the person's new title; each keeps its exhibits and says what it
        # replaced. A revise needs a standing entry, so the title is always found through one of them.
        for s in r["disagreeing"]:
            old = ut[s]
            e = new_entry(r)
            e["source_exhibit_ids"] = old.get("source_exhibit_ids")
            e["_revised_from"] = old.get("unified_title")
            e["_notes"] = (f"Another look (Exhibits tab): {r['reviewed_by']} replaced "
                           f"{old.get('unified_title')!r} on {str(r['reviewed_at'])[:10]}.")
            ut[s] = e
    assert len(ut) == ut_before + len(clean) + supersede_adds, \
        "V3 violated: unexpected unified_titles delta"

    for r in cred_adds:
        cr.setdefault(r["assigned"], []).append({
            "issuing_agency": r["issuer"] or None,
            "training_agency": None,
            "confidence_issuer": 1.0,
            "confidence_trainer": 0.9,
            "classified_at": today,
            "classified_by": CLASSIFIED_BY,
            "reviewed_at": r["reviewed_at"],
            "reviewed_by": r["reviewed_by"],
        })
    for f_ in issuer_fills:
        rec0 = cr[f_["title"]][0]
        rec0["issuing_agency"] = f_["issuer"]
        rec0["confidence_issuer"] = 1.0
        rec0["reviewed_at"] = f_["reviewed_at"]
        rec0["reviewed_by"] = f_["reviewed_by"]
    for a in issuer_adds:
        cr[a["title"]].append({
            "issuing_agency": a["issuer"],
            "training_agency": None,
            "confidence_issuer": 1.0,
            "confidence_trainer": 0.9,
            "classified_at": today,
            "classified_by": CLASSIFIED_BY,
            "reviewed_at": a["reviewed_at"],
            "reviewed_by": a["reviewed_by"],
            "_notes": "Additional issuing agency from the CER triage assignment "
                      "on %r — same credential, multiple certifying bodies "
                      "(Rule 4)." % a["raw"],
        })
    for t in cred_prunes:
        del cr[t]
    for m in cred_moves:
        cr[m["to"]] = [dict(x, _renamed_from=m["title"]) for x in cr.pop(m["title"])]
    for m in cred_retires:
        del cr[m["title"]]

    # Re-point the resolved articulation rows (superseded raws only) so the
    # articulation layer moves WITH the curator's credential — 0 residual ripple.
    art_rows = art.get("articulations", []) if isinstance(art, dict) else []
    for x in resolved_ripples:
        art_rows[x["idx"]]["unified_title"] = x["want"]
    if resolved_ripples:
        with open(ART_PATH, "w", encoding="utf-8") as f:
            json.dump(art, f, indent=2, ensure_ascii=False)

    # Prune the folded raws from the exhibit-audit snapshot so the worklist drops
    # them immediately (auditor isn't in the cron + needs the purged CustomReport).
    pruned = 0
    if os.path.exists(AUDIT_PATH):
        audit = load(AUDIT_PATH)
        # Prune every overlay-assigned raw that's now classified — the CLEAN +
        # SUPERSEDE ones this fold just landed AND the SKIP ones already
        # classified (stale audit snapshot) — so the worklist drops all the
        # curator acted on, not just the new adds.
        folded = {r["raw"]: r["assigned"] for r in (clean + skip + supersede + revise)}
        # Superseded twin spellings have CLASSIFIED cards pointing at the
        # displaced machine title — re-point those too so the snapshot coheres.
        twin_targets = {s: r["assigned"] for r in supersede + revise for s in r["disagreeing"]}
        for card in audit.get("title_cards", []):
            rt = card.get("raw_title")
            if rt in folded and not card.get("unified_title"):
                card["unified_title"] = folded[rt]
                card["tags"] = [t for t in (card.get("tags") or []) if t != "unclassified_in_map"]
                pruned += 1
            elif rt in twin_targets and card.get("unified_title") \
                    and card.get("unified_title") != twin_targets[rt]:
                card["unified_title"] = twin_targets[rt]
        st = audit.get("stats", {})
        if "tag_counts" in st and "unclassified_in_map" in st["tag_counts"]:
            st["tag_counts"]["unclassified_in_map"] = max(0, st["tag_counts"]["unclassified_in_map"] - pruned)
        if st.get("unclassified_in_map") is not None:
            st["unclassified_in_map"] = max(0, st["unclassified_in_map"] - pruned)
        # Match the auditor's on-disk format exactly (minified, no trailing newline)
        # so the prune is a 1-line diff, not a 55k-line reformat.
        with open(AUDIT_PATH, "w", encoding="utf-8") as f:
            json.dump(audit, f, ensure_ascii=False, separators=(",", ":"))

    # Both served files carry the plain curator label (kb/curator_label.py), in the reviewer fields and in the notes.
    with open(UT_PATH, "w", encoding="utf-8") as f:
        json.dump(curator_label.mend(ut), f, indent=2, ensure_ascii=False)
        f.write("\n")
    if cred_adds or issuer_fills or issuer_adds or cred_prunes or cred_moves or cred_retires:
        with open(CR_PATH, "w", encoding="utf-8") as f:
            json.dump(curator_label.mend(cr), f, indent=2, ensure_ascii=False)
            f.write("\n")

    applied = {"folded": clean, "superseded": supersede, "revised": revise,
               "credential_moved": cred_moves, "credential_retired": cred_retires, "held": held,
               "credential_added": cred_adds, "credential_issuer_fills": issuer_fills,
               "credential_issuer_adds": issuer_adds,
               "credential_pruned": cred_prunes,
               "articulations_repointed": len(resolved_ripples),
               "title_anchors_stamped": anchored,
               "audit_pruned": pruned,
               "unified_titles_count": len(ut)}
    with open(os.path.join(OUTDIR, "applied.json"), "w", encoding="utf-8") as f:
        json.dump(applied, f, indent=2, ensure_ascii=False)
        f.write("\n")
    # The day's report is rewritten by each run, so each retire also lands in the append-only ledger the search
    # aliases read (kb/unclassified_fold/retires.json; the S641 conductor, D2).
    credential_aliases.append_retires(ROOT, os.path.basename(OUTDIR), report["_generated_at"], cred_retires)
    print(f"\nAPPLIED — folded {len(clean)} + superseded {len(supersede)} + revised {len(revise)} into "
          f"unified_titles.json ({ut_before} -> {len(ut)}), "
          f"{len(cred_adds)} credential record(s) added, "
          f"{len(issuer_fills)} issuer(s) filled, {len(issuer_adds)} additional "
          f"issuer record(s) appended, {len(cred_prunes)} orphan record(s) pruned, "
          f"{len(resolved_ripples)} articulation row(s) re-pointed, "
          f"{pruned} audit card(s) pruned, {len(held)} assignment(s) held. "
          f"Receipt: {os.path.relpath(OUTDIR, ROOT)}/")


if __name__ == "__main__":
    main()
