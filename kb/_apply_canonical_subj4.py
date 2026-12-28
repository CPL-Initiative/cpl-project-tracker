"""
Sync curator edits from Supabase into kb/discipline_canonical_subj4.json.

The Canonical SUBJ4 curator tab (canonical_subj4.js) writes per-discipline
edits to Supabase public.kb_curation with a synthesized course_id namespace
`_CANON_SUBJ4::<discipline>` and fields `canonical_subj4` / `canonical_subj4_notes`.
The main `_apply_curation.py` ignores these rows (they aren't in its FIELDS
whitelist), so this script folds them into the canonical seed file instead.

The seed file's variant counts (`variants_observed`, `total_mids`, `data_modal`,
etc.) are preserved as-is — they're frozen at seed time so the curator's choice
is auditable against the data snapshot it was made against. Only the curator-
owned fields are updated: `canonical_subj4`, `_notes`, `reviewed_at`,
`reviewed_by`, `source`, `needs_review`.

WHO CONFIRMED THE PICK (2026-10-19). The pick's reviewer is the reviewer of the
`canonical_subj4` row. Until S425 the latest row across fields won, so a note a
session cohort wrote in July (csr-doctrine-s111@bot) or September overwrote the
person who picked the code in May on eleven entries, and the Commons row read
"111 by a person, 11 by a session cohort" of 122 picks a person made. The note's
own provenance is kept beside it (`_notes_by`, `_notes_at`); `reviewed_by` and
`reviewed_at` fall back to the latest row only when no code row exists.

Auth: service-role key (bypasses RLS). Same pattern as kb/_apply_curation.py.

Env:
  SUPABASE_URL          (default https://hvuwhnbuahrtptokpqfh.supabase.co)
  SUPABASE_SERVICE_KEY  (required — service_role key)

Run from repo root:
  SUPABASE_SERVICE_KEY=... python3 kb/_apply_canonical_subj4.py
Then review the diff and commit kb/discipline_canonical_subj4.json.
"""
from __future__ import annotations

import json
import os
import re
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import curator_label  # noqa: E402
SEED_PATH = os.path.join(HERE, "discipline_canonical_subj4.json")
URL = os.environ.get("SUPABASE_URL", "https://hvuwhnbuahrtptokpqfh.supabase.co").rstrip("/")
KEY = os.environ.get("SUPABASE_SERVICE_KEY")

KEY_PREFIX = "_CANON_SUBJ4::"
FIELD_CANON = "canonical_subj4"
FIELD_NOTES = "canonical_subj4_notes"
SUBJ4_RE = re.compile(r"^[A-Z]{4}$")


# No person's name in a note the Commons renders (S809, 2026-12-14): a ruling's maker reads as the ruling or the
# curator's role. The same rules as neutralWords in canonical_subj4.js; applied on every sync, so a note written
# with a name in kb_curation lands clean in the seed.
_NEUTRAL_RULES = [
    (re.compile(r"\(Sam, (\d{4}-\d{2}-\d{2}) rulings"), r"(\1 rulings"),
    (re.compile(r"\(Sam, "), "(ruling, "),
    (re.compile(r"\bSam's (?=(?:Open Asks )?Sheet\b)"), ""),
    (re.compile(r"\bSam, (?=(?:Open Asks )?Sheet\b)"), ""),
    (re.compile(r"\bSam's (\d{4}-\d{2}-\d{2}) (ruling|word|steps?)\b"), r"the \1 \2"),
    (re.compile(r"\bSam's (ruling|rulings|word|pick|steps?|cards?|call)\b"), r"the \1"),
    (re.compile(r"\bwhat Sam rules\b"), "what the ruling says"),
    (re.compile(r"\bon his (?=(?:Open Asks )?Sheet\b)"), "on "),
    (re.compile(r"\bSam's\b"), "the CPL curator's"),
    (re.compile(r"\bSam\b"), "the CPL curator"),
]


def neutral_note(text):
    """A note with no person's name in it; None and "" pass through."""
    if not text:
        return text
    out = str(text)
    for rx, sub in _NEUTRAL_RULES:
        out = rx.sub(sub, out)
    # A rewritten name that opened a sentence opens it capitalized.
    return re.sub(r"(^|[.!?]\s+)the\b", lambda m: m.group(1) + "The", out)


def record_former(entry, discipline, new_code, at, by, note):
    """Keep the code a save replaces (Sam, 2026-11-23: "I don't anticipate that we would change the 4-character codes
    year to year...but it could happen so we might need a formerly XXXX and Title"). Appends {code, title, until, by,
    note} to entry["formerly"] when the new code differs from the one on file; a rerun on the same save records
    nothing. `by` is "a person" or a cohort's @bot name, never an email. True when a code was recorded."""
    prev = entry.get("canonical_subj4")
    if not prev or not new_code or prev == new_code:
        return False
    hist = entry.setdefault("formerly", [])
    if any(h.get("code") == prev and h.get("until") == at for h in hist):
        return False
    who = by if (by and str(by).endswith("@bot")) else "a person"
    hist.append({"code": prev, "title": discipline, "until": at, "by": who, "note": note or None})
    return True


def fetch_rows():
    # PostgREST `like` filter with %-suffix to scope to our namespace.
    # Pull validated_* columns too — they were added in the 2026-05-23 schema
    # migration for two-stage curation (review -> validate).
    qs = urllib.parse.urlencode({
        "select": "course_id,field,value,reviewer_email,reviewed_at,validated_at,validated_by",
        "course_id": f"like.{KEY_PREFIX}%",
    })
    endpoint = f"{URL}/rest/v1/kb_curation?{qs}"
    req = urllib.request.Request(endpoint, headers={
        "apikey": KEY, "Authorization": f"Bearer {KEY}", "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def main():
    if not KEY:
        sys.exit("Set SUPABASE_SERVICE_KEY (service_role key) in the environment.")
    if not os.path.exists(SEED_PATH):
        sys.exit(f"Missing {SEED_PATH} — run kb/_seed_canonical_subj4.py first.")

    rows = fetch_rows()
    # Group rows by discipline: latest timestamp across fields wins for each
    # of (reviewed_at, validated_at). Two-stage curation: a row can be
    # reviewed by curator A and validated later by curator B.
    by_disc: dict[str, dict] = {}
    for r in rows:
        cid = r.get("course_id") or ""
        if not cid.startswith(KEY_PREFIX):
            continue
        d = cid[len(KEY_PREFIX):]
        if not d:
            continue
        field = (r.get("field") or "").strip()
        rec = by_disc.setdefault(d, {})
        rec[field] = r.get("value")
        # The pick's reviewer is the code row's; a note's author is the note's.
        if field == FIELD_CANON:
            rec["_pick_by"] = r.get("reviewer_email")
            rec["_pick_at"] = r.get("reviewed_at")
        elif field == FIELD_NOTES:
            rec["_notes_by"] = r.get("reviewer_email")
            rec["_notes_at"] = r.get("reviewed_at")
        if (r.get("reviewed_at") or "") >= rec.get("reviewed_at", ""):
            rec["reviewed_by"] = r.get("reviewer_email")
            rec["reviewed_at"] = r.get("reviewed_at")
        # Validated_at: tracked independently from reviewed_at since a
        # different curator may validate after the initial review.
        v_at = r.get("validated_at")
        if v_at and v_at >= rec.get("validated_at", ""):
            rec["validated_at"] = v_at
            rec["validated_by"] = r.get("validated_by")

    with open(SEED_PATH, "r", encoding="utf-8") as f:
        seed = json.load(f)
    disciplines = seed.get("disciplines", {})

    applied = 0
    invalid = []
    unknown_disc = []
    for d, rec in by_disc.items():
        if d not in disciplines:
            unknown_disc.append(d)
            continue
        entry = disciplines[d]
        canon = rec.get(FIELD_CANON)
        notes = neutral_note(rec.get(FIELD_NOTES))
        if canon is not None:
            canon_norm = canon.strip().upper() if canon else None
            if canon_norm and not SUBJ4_RE.match(canon_norm):
                invalid.append((d, canon))
                continue
            record_former(entry, d, canon_norm, rec.get("_pick_at") or rec.get("reviewed_at"), rec.get("_pick_by"), notes)
            entry["canonical_subj4"] = canon_norm or None
            entry["source"] = "curator_override" if canon_norm else None
            entry["needs_review"] = not bool(canon_norm)
        if notes is not None:
            entry["_notes"] = notes or None
            entry["_notes_by"] = rec.get("_notes_by")
            entry["_notes_at"] = rec.get("_notes_at")
        if rec.get("_pick_at"):
            entry["reviewed_at"] = rec["_pick_at"]
            entry["reviewed_by"] = rec.get("_pick_by")
            if entry.get("canonical_subj4"):
                entry["needs_review"] = False
        elif rec.get("reviewed_at"):
            entry["reviewed_at"] = rec["reviewed_at"]
            entry["reviewed_by"] = rec.get("reviewed_by")
            # If the curator cleared canonical_subj4 (set to "") we don't claim
            # the row is reviewed yet — the canonical is required for review.
            if entry.get("canonical_subj4"):
                entry["needs_review"] = False
        # Two-stage curation: validated_at/validated_by track the faculty
        # validation step independently from the initial reviewed_at edit.
        if rec.get("validated_at"):
            entry["validated_at"] = rec["validated_at"]
            entry["validated_by"] = rec.get("validated_by")
        applied += 1

    # Refresh counts.
    needs_review_count = sum(1 for e in disciplines.values() if e.get("needs_review"))
    seed.setdefault("_counts", {})
    seed["_counts"]["needs_review"] = needs_review_count
    seed["_counts"]["seeded_default"] = len(disciplines) - needs_review_count
    seed["_synced_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    seed["_synced_from"] = (f"Supabase project (kb_curation, course_id like "
                            f"'{KEY_PREFIX}%')")
    seed["disciplines"] = dict(sorted(disciplines.items()))

    # The served file carries the plain curator label (kb/curator_label.py); the table keeps each row's account.
    with open(SEED_PATH, "w", encoding="utf-8") as f:
        json.dump(curator_label.mend(seed), f, indent=2, ensure_ascii=False)
        f.write("\n")

    print(f"applied {applied} curator edits from Supabase to {SEED_PATH}")
    print(f"  rows fetched:         {len(rows)}")
    print(f"  disciplines touched:  {applied}")
    print(f"  invalid canonical:    {len(invalid)}")
    for d, v in invalid:
        print(f"    SKIPPED {d!r}: invalid SUBJ4 {v!r} (must be 4 letters)")
    print(f"  unknown disciplines:  {len(unknown_disc)}")
    for d in unknown_disc:
        print(f"    SKIPPED {d!r} (not in seed file — re-seed?)")
    print(f"  needs_review now:     {needs_review_count}")
    print("Review the diff and commit kb/discipline_canonical_subj4.json.")


if __name__ == "__main__":
    main()
