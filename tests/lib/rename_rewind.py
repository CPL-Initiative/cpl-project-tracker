"""Rewind copies of kb/credentials.json and kb/unified_titles.json to the moment right after an apply, so a test can
undo that apply over them and reach the files a ruled plan was built on.

Why: a test that checks an old plan (Sheet 181, the two standards plans) rebuilds its pre-apply files by undoing every
applied rename snapshot newest first. The undo refuses a value that changed since its apply, and skips the whole fold
group under --force. The nightly changes values after every apply (2026-12-05: Sam's saved second issuer, ASE, was
appended to the four merged "(ASE A# Standards)" titles), so the groups a later plan renamed again stayed folded and
the older plan's titles never came back. Resetting each key the receipt touched to the value its apply left takes the
nightly's later additions out of the copies only; the undo then puts every key back. Never used on the repo's files.
"""
import json
import os


def settle(receipt, credentials_path, unified_titles_path):
    """Set every key receipt/undo.json touched to its "after" value in the two copies (a key the apply removed is
    removed). Articulation rows are left: the undo matches them by their own keys."""
    with open(os.path.join(receipt, "undo.json"), encoding="utf-8") as f:
        u = json.load(f)
    with open(credentials_path, encoding="utf-8") as f:
        cr = json.load(f)
    for key, ba in (u.get("credentials") or {}).items():
        if ba.get("after") is None:
            cr.pop(key, None)
        else:
            cr[key] = ba["after"]
    with open(credentials_path, "w", encoding="utf-8") as f:
        json.dump(cr, f, ensure_ascii=False, indent=2)
    with open(unified_titles_path, encoding="utf-8") as f:
        ut = json.load(f)
    for raw, ba in (u.get("unified_titles") or {}).items():
        if isinstance(ut.get(raw), dict):
            ut[raw]["unified_title"] = ba["after"]
    with open(unified_titles_path, "w", encoding="utf-8") as f:
        json.dump(ut, f, ensure_ascii=False, indent=2)
