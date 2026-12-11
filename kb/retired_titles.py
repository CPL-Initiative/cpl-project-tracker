"""The old local exhibit titles Sam retired out of kb/unified_titles.json (issue #4519, Dec 10, 2026).

Each retire writes kb/stale_title_retires/receipt_<date>.json, whose "removed" object is keyed by the old title as
unified_titles.json held it. kb/_fold_unclassified.py reads the keys here so a stored assignment for a retired title
(kb/unclassified_assignments.json, mirrored from Supabase kb_curation _UNCLASSIFIED::<title>) is not folded back in by the
nightly. A title a college enters again is not covered by this: it is not in MAP today, and a new MAP row for it lands in
the review queue like any other unclassified title.
"""
import glob
import json
import os


def retired(root, exact=False, through=None):
    """The set of old titles that a committed retire receipt removed: whitespace-trimmed, or as unified_titles.json held
    them (stray spaces and all) with exact=True. With through="YYYY-MM-DD", only the receipts dated on or before that
    day (the date in the receipt's file name), so a dated reading can allow for the titles retired by then."""
    out = set()
    for path in sorted(glob.glob(os.path.join(root, "kb", "stale_title_retires", "receipt_*.json"))):
        if through is not None and os.path.basename(path)[len("receipt_"):len("receipt_") + 10] > through:
            continue
        with open(path, encoding="utf-8") as f:
            out.update(k if exact else k.strip() for k in (json.load(f).get("removed") or {}))
    return out
