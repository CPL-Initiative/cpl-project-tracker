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


def put_back_retired(root, unified_titles_path, articulations_path=None):
    """Put the old titles Sam retired (kb/stale_title_retires/receipt_*.json, #4519) back into copies of
    kb/unified_titles.json and kb/coci_articulations.json, as they stood when they left. Those titles were the repo's keys
    when the older renames ran, and an undo of an older receipt, or a plan built on the files before it, reads them; the
    repo's own files no longer hold them. Never used on the repo's files."""
    import glob
    docs = []
    for path in sorted(glob.glob(os.path.join(root, "kb", "stale_title_retires", "receipt_*.json"))):
        with open(path, encoding="utf-8") as f:
            docs.append(json.load(f))
    with open(unified_titles_path, encoding="utf-8") as f:
        ut = json.load(f)
    for d in docs:
        for raw, v in (d.get("removed") or {}).items():
            ut.setdefault(raw, v["entry"])
    with open(unified_titles_path, "w", encoding="utf-8") as f:
        json.dump(ut, f, ensure_ascii=False, indent=2)
        f.write("\n")
    if articulations_path:
        with open(articulations_path, encoding="utf-8") as f:
            doc = json.load(f)
        for d in docs:
            for r in d.get("repointed_listing_rows") or []:
                for a in doc.get("articulations") or []:
                    if (a.get("course_id"), a.get("exhibit_id"), a.get("exhibit_title")) == (r["course_id"], r["exhibit_id"], r["now"]):
                        a["exhibit_title"] = r["was"]
        with open(articulations_path, "w", encoding="utf-8") as f:
            json.dump(doc, f, ensure_ascii=False, indent=2)
            f.write("\n")


def undo_pairs_since(root, credentials_path, unified_titles_path, articulations_path):
    """Undo every applied pair re-point (kb/cred_rename_out/*-pairs*/pair_undo.json, newest first) over copies of the
    three files, so an older rename's undo finds the values its apply left. A pair re-point moves one exhibit's link
    to another canonical title and re-issues its listings (2026-12-15: 144 rows, 84 listings), which an older receipt's
    undo reads as changed since. A canonical title the re-point emptied and S820 retired
    (kb/credentials_retired.json) goes back as a key first, since the undone link names it again. Returns the values
    the pair undo left in place. Never used on the repo's files."""
    import glob
    import sys
    sys.path.insert(0, os.path.join(root, "kb"))
    import exhibit_repoint as xr
    with open(unified_titles_path, encoding="utf-8") as f:
        ut = json.load(f)
    with open(credentials_path, encoding="utf-8") as f:
        cr = json.load(f)
    with open(articulations_path, encoding="utf-8") as f:
        doc = json.load(f)
    arts = doc.get("articulations") or []
    with open(os.path.join(root, "kb", "credentials_retired.json"), encoding="utf-8") as f:
        retired = json.load(f)
    left = []
    for folder in sorted(glob.glob(os.path.join(root, "kb", "cred_rename_out", "*-pairs*")), reverse=True):
        path = os.path.join(folder, "pair_undo.json")
        if not os.path.exists(path):
            continue
        with open(path, encoding="utf-8") as f:
            undo = json.load(f)
        for ba in (undo.get("unified_titles") or {}).values():
            before = (ba.get("before") or {}).get("unified_title") if isinstance(ba.get("before"), dict) else ba.get("before")
            if before and before not in cr and before in retired:
                cr[before] = retired[before]["records"]
        ut, cr, arts, skipped = xr.undo_pairs(undo, ut, cr, arts, force=True)
        left.extend(skipped)
    doc["articulations"] = arts
    for path, obj in ((unified_titles_path, ut), (credentials_path, cr), (articulations_path, doc)):
        with open(path, "w", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False, indent=2)
            f.write("\n")
    return left


def rewind_mid_rekeys(root, articulations_path):
    """Reverse every applied misfiled-subject re-mint (kb/misfile_remint_out/*/apply/alias_map.json, newest first) over
    a copy of kb/coci_articulations.json: each re-keyed course_id and identities key goes back from its new id to its old
    one. An older rename's undo matches articulation rows by course_id, so a row re-keyed after that apply reads as its
    fold group drifting (2026-12-19, S843: AVIA M1024 -> AUTO M1052 and CBIT M9001 -> BSOT M9130 pushed the Dec 5
    receipt's drift from 73 to 108; COBIx on #5134). A map is a simultaneous permutation, so each map is one lookup per
    id, never iterated. Returns the number of ids moved back. Never used on the repo's files."""
    import glob
    with open(articulations_path, encoding="utf-8") as f:
        doc = json.load(f)
    moved = 0
    for path in sorted(glob.glob(os.path.join(root, "kb", "misfile_remint_out", "*", "apply", "alias_map.json")),
                       reverse=True):
        with open(path, encoding="utf-8") as f:
            amap = json.load(f).get("aliases") or {}
        inverse = {v["new_id"]: old for old, v in amap.items() if isinstance(v, dict) and v.get("new_id")}
        for a in doc.get("articulations") or []:
            if a.get("course_id") in inverse:
                a["course_id"] = inverse[a["course_id"]]
                moved += 1
        ids = doc.get("identities")
        if isinstance(ids, dict):
            doc["identities"] = {inverse.get(k, k): v for k, v in ids.items()}
    with open(articulations_path, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=2)
        f.write("\n")
    return moved
