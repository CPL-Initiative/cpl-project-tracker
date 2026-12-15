#!/usr/bin/env python3
"""Retire 410 old exhibit titles and fold 32 cut-off ones out of kb/unified_titles.json (issue #4519, Sam's rulings of
Dec 10, 2026, 7:53 to 8:01 AM PT).

An old title is a kb/unified_titles.json key that today's MAP export no longer lists; the exhibit auditor tags it
stale_kb_entry. Sam approved three groups of them. Each row's key below is a short fingerprint of "old title + the live
title it goes into", so the script can only touch titles Sam approved, never a look-alike:

  stray  (156)  differs from a live twin only by stray spaces or punctuation. Anything that names the old spelling is
                pointed at the twin first (the course-credit listing's exhibit_title), then the old key is removed.
  plain  (254)  nothing points at it, and its canonical title still has a live local title. Removed outright, and its
                wording is kept nowhere as a search alias (it is not written to kb/unclassified_fold/retires.json).
  fold   (32)   a cut-off form of a live title ("Industry for AJ 60" of "Industry Training Evidence for AJ 60"). Removed
                into that live title. The live title keeps the canonical title it sits under today, and no canonical
                title is deleted (8 are left with no local title; they stay).

What it changes, and only this:
  kb/unified_titles.json            the old keys, removed (nothing else in the file is touched)
  kb/coci_articulations.json        exhibit_title of a course-credit listing that carried an old stray spelling, set to
                                    the live twin exactly as the twin is spelled
  kb/exhibit_audit/latest.json      the old titles' cards removed and the counts that depend on them redone, so the
                                    stale_kb_entry count and the leftover-title list drop now, not at the next nightly
  kb/exhibit_left_map.json          rebuilt by kb/_build_left_map.py's own build()
  kb/exhibit_side_by_side.json,     rebuilt by kb/_build_side_by_side.py and kb/_build_remint_blast_radius.py (the
  kb/remint_blast_worklist.json     --apply run calls them last)
  kb/stale_title_retires/receipt_2026-12-10.json
                                    every removed entry whole (to put back by hand or by git revert), every repointed
                                    row, every skipped row. kb/_fold_unclassified.py reads this file's "removed" list
                                    (see kb/retired_titles.py) so the nightly fold never puts a retired title back from
                                    its stored assignment in kb/unclassified_assignments.json.

Every row is re-checked on the live files just before it moves, and a row that no longer matches is skipped and listed,
never forced: not on Sam's list; no longer tagged stale_kb_entry (it is back in MAP); gone already; its live title is
missing or is itself stale; something still points at it that this script does not repoint (a listing row for a plain
or fold title, a Common CR worklist row).

    python3 kb/_retire_stale_titles_4519.py            # dry run: the counts, the skipped rows; writes nothing
    python3 kb/_retire_stale_titles_4519.py --apply    # write the files above

It writes repo files only. It reads and writes no Supabase row.
"""
import argparse
import collections
import hashlib
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))

UT = "kb/unified_titles.json"
AUDIT = "kb/exhibit_audit/latest.json"
ART = "kb/coci_articulations.json"
CRW = "kb/cr_reference_worklist.json"
LEFT = "kb/exhibit_left_map.json"
# The leftover-title decisions in force (kb/_apply_left_map.py writes it nightly from kb_curation). A local exhibit title
# with any saved decision is never retired here: Sam kept all 374 on 2026-12-15 (S814), and a keep is final.
DECISIONS = "kb/left_map_decisions.json"
RECEIPT = "kb/stale_title_retires/receipt_2026-12-10.json"
EXPECT = {"stray": 156, "plain": 254, "fold": 32}

# sha256(old title + NUL + live title)[:12], by group: s = stray, p = plain (live title is empty), f = fold.
APPROVED_RAW = """
s: 022f015ac94a 03e14b978df9 047585bfaed2 04d6bcfc742a 050e2e90fb39 05c3db306b69
s: 06808477c102 09dd093b2716 0acb762304fe 0af182e06efb 0b695b6e1358 0c0ad33547a3
s: 0dc08d2b9099 0e99680448dd 0fd2d3e59352 13eee48cece9 16a927968e4a 171235a986ea
s: 1768fb6625b7 18bb1c3d2bd1 19023d12bd64 1bdc1310876a 1d70e3fc31c4 1e31b626d6bf
s: 1ff58e3aa0e0 20341ef6b444 20cb12cfe271 2209a2806ac6 224cde48993d 234388895256
s: 23dfac912755 2588823642d7 278fc3cd99d5 27de01bbd799 27f443e2d9a0 283972b606c9
s: 2a02db1cd2ce 2b5ab5838aad 2bed2abc9c64 2e0eb158c6f5 32aeed16619e 3a32ce06434e
s: 3aa5ae5bac77 3d780c9b4b6f 3f23e18f2772 3f43d3fbab81 3f675612c950 400d5244479d
s: 41dd9a4a4a55 42eb87c369b6 430672bd244d 455b892f7e92 45ff56f8b5ee 46ed8646cb0e
s: 48fd24baa02a 4a1266d8c30b 4df8cb0dd147 4e6c8d0869c6 4fe91b909359 50d0ca38d5f5
s: 50d99840aa48 518e1e8c5b33 5257ca1c4379 527d189335cf 5416882886ae 5728745b4d8b
s: 596ee706616f 5ac5bf0ebb54 5b6a296fc8fb 5cfe0601b98a 5f80e410adf1 5f81f123a664
s: 6253aa0d0b84 62afd05f2876 63d6618a0071 6458d9a67784 652bcf5d455e 664246251091
s: 67aebfdc6553 68fa3aa6553d 6ac4020b85fd 6fa33765500d 753592c82908 75360f31e602
s: 78013b06e0e8 79b974b93de0 7a3b44e5b592 7d05df2dede2 809f83e61ff0 81bd330091a5
s: 8488f17b4df6 85338b6f961a 88eafc91b6b7 89d37f5bcd7c 8d945f901f65 8ff9168c9682
s: 90bac2d14e96 9d49ed229c6f 9d64ca568ba3 9d6cd8c31311 a0256e02f744 a050d0b77dae
s: a1fd216c17ed a21192f5baf3 a42ff60657d2 a60650f658a9 a720a485dc64 a92acb39416f
s: a989a2f7f41e a992d6a7decc ab93719f7436 ad5ef6dfad4c afe5debca29c b06c29533d10
s: b40935dc8b32 b5a4b2c423a1 b6ce9431ebf9 b6fe0f4eec0a b7ac650c21b1 b7cd27f72279
s: b7d6b2de3f0e ba71b13ecaab bb4fcea98319 bceec261a679 be34271d2ec5 bf2a9cc98d05
s: c4dfb097b808 c624586bc592 c6af745ea1af ccd79565c215 cd5b666dc781 d1793be41644
s: d3605c928208 d38181bfb6dd d687389466bf d6d921a9ab11 d75b06b3d558 d773084a2460
s: d8951b0ae48e da6242efa65a da94bdacdce6 dd0d9b2e618f dd59132fd174 e051911a55a0
s: e0c7e189259b e6f5d4063b66 e7d24ba0e6de e99736734192 ec0913f6674a ec46d28211e3
s: ece76e373810 eff56d4320b2 f1766018ac7a f2ee2f6dcd91 f3ad13214022 f8c7974754d5
p: 030d662d7428 0362fdab3c69 03cb22ad1f91 063959fb3c0a 07b66f9e86cd 085bd95ff1a3
p: 098eb5931041 0aba25d77676 0ca6190f94a9 0cf5af389a69 0de31838d21a 1015f06a68ef
p: 10cf20814053 12585767889d 145ed48fb417 1799b9f88439 17b1f7533a6f 181ccdc03fce
p: 1b55c86ef23c 1c59154b7636 1d8b03820e83 1e70f4997843 1e98528cb336 1ea6811c91b2
p: 1f0d199b68c1 1f202161acae 203507024b63 205ebb0a4967 20630d9d4d62 20998cc7be7b
p: 20fdc3af33b3 21ac1098d6f6 21ffabd3e256 223589809cd9 226d483eda6b 229b5b46fcad
p: 23a64a69977c 2479ba3d1c79 253ceaf47012 25749f18994b 25b1f91f0162 25e3b91ab1be
p: 25fcbaf8a152 27871afaaaea 28985f388dc4 293344ffd45a 299f3deafb24 29ca85bedb11
p: 29d2f387fa84 2acc85cb5fc9 2b1d5c96fdb6 2e41905daa2a 2fdc395031f1 3050c0e5d8da
p: 308ecc3cd4e5 30d8b5890b12 32a39123a0a8 3307d69f6db9 33410c071e6a 347501fbe568
p: 3515ac2525d4 358f79ff1ec6 359da8421e53 38c09f1165ff 3a5d8877d4ac 3b32a4822fd7
p: 3bddfbc111ae 3cecdd4c7802 3dda7dfa3b22 419082d14c50 420644565139 429f6464280f
p: 445ef4974f79 45d784d6ef1c 463734fe0449 468c8f5ac83b 477652bd09fc 47ac3fb6f9f1
p: 4982a61f0e12 49c4902a3b77 49e456538786 4a6a572fbf14 4b8143c8cdb3 4c04f7c34f0e
p: 4d07a73c822b 511345e31b0d 5227c3174697 550b7cd3b568 568abb8f629f 570a54371c06
p: 5781a0fc93c6 59fc9944df3b 5badafcfcc89 5bef0cf53712 5c9d2354d31f 5d22e6782a02
p: 5d3c04b15cfc 6103b85e38b9 6256b8c74b0a 638272ca272e 63d7ed963310 63f9d97b9a2a
p: 64dab76145a9 64ee5dd5e3cd 65da9a2e107c 6665fa7f7a7a 68af774ac405 68b73fc5b5da
p: 6a4b99e07213 6b6bf39b807c 6bb5ea88a39a 6c295c5d60ee 6c32d266ef9e 6c846b0f5cef
p: 6f949802f3d8 71be0a93d295 71ddbfdc74cf 72c551194a0f 72cb0a9c197c 72cc77b5fcff
p: 73054dae606c 7313bf99de32 732ef41c3fb5 73b6286c030e 751982c99276 75ab2d2862d1
p: 7644f52182a5 798b62d588ed 79d722030a2e 79f7454c6006 7a7bf341e6c2 7cb4e932e374
p: 7cc8f10b4e55 7d8ab4204c94 7db31cb18adf 7ecaf1e2d0ea 7ed05fb12fb9 7fa3887266cb
p: 8122bf33320a 8230bdb0019c 82e8aa9af303 841f7eaaccdf 844657cd73fd 865ca8931183
p: 876c037694fc 88076db23e7d 880e38ab15a4 899146d0716d 8a10e369c06d 8a4d69157c4b
p: 8c03a5407cd7 8c2e3ef6f1bb 8d055a302168 8ddc67470439 8e3ad14821d9 90587abb0076
p: 90f97b933dea 917e46912bec 91c6da42d061 92d8c8f93d81 931d0a68cfee 936a99cf328f
p: 9390ff41e737 942c702de9a6 945ecaff0325 959a0cd48a25 95de5e4e8283 96c2e656095e
p: 981ff3260998 98d0630be875 99552e0e4871 9b1defac4c34 9b2e52c72a39 9bc101333dc7
p: 9d06923c5bb0 9d73ebcbf0de 9e9f8cecfa22 9f00aa412ce7 9f1ccd746a9d 9f270656c01c
p: a2708e00ec5d a37bf5733d3d a48387f44529 a4ee3a588087 a7eb679f2756 a811c9e93abc
p: a86628a89894 a95e5b4d4743 aaef8781608f aff3190b77d3 b06ffc34e0b2 b0c61b88f5ff
p: b44a9eb03c47 b8c352ed9c8b b9121e6e3345 b96e1cf0874d bc7536588fc3 bd205a53ada2
p: bd2db29e9df8 be68be0b8b1e beaf2a8bacc9 beb297100cc6 bfe5d74c4d96 c14c9c66e8de
p: c2d35e04d45b c51d00241340 c55899d741e7 c6025c0748aa c99dbf6ab346 ca1d8120330b
p: cbb6fee3acc3 cc4d8d3c318d ccaa5b3f603e cdaf182fdc67 d0201417cd95 d16e03db1397
p: d1a3766949ba d20ba9b0afe0 d2e7916d566f d5bc0a371093 d6d96eefab0e d7bd20662d9f
p: db5e8f66d9e1 dd43ea3a1d09 dd7292aef3b5 de2628003424 ded929d51736 e00daaf8a503
p: e1704c391adc e19f01970144 e295892835c0 e2ddaf92a848 e46929b8aa1a e4ebc85e8e18
p: e53f0fa64dbb e81e75067b80 e8d28a496545 eb7b14088d7a ec7ddb365208 ec8de0a24fcb
p: edcf339ff4cf eedbcef8f854 f03f2d905f0a f0afaa282161 f45d9dfc8fd2 f54ba282ed7c
p: f5f4ba38e14f f60a7baaf629 f94eba0fdd1a fa687a9fa18e fb9d1bdb9db7 fc486da151fe
p: fd38bd9a80e6 fe38048344f4
f: 06b3b33b5261 0c8649c7d0ec 16f2374eb738 24f311c4ab40 2a33d064068a 2b52df0377b0
f: 3d11bb92b4e1 40f26865f61c 41daf155ab44 441fbbcc2198 6449bcdd833e 69fe1b7940a0
f: 6a272725268b 7a679296a0ad 7b31b4645ba9 7f8882603fd4 8042d562b862 816a76907d65
f: 86969e17db18 9573a830ebc8 9dc1cd48ea66 a37cc30ab3a9 a629dce66c6f adea8888a343
f: afbc92db07f3 b9dc0bf38dec c34494be062f c8ea9e04e817 ddefddf65a4c e7b953e796da
f: f331ff349934 ff6457987e10
"""


def fingerprint(raw, to):
    return hashlib.sha256((raw + "\0" + to).encode("utf-8")).hexdigest()[:12]


def approved_map():
    out = {}
    for line in APPROVED_RAW.strip().splitlines():
        letter, _, rest = line.partition(":")
        for h in rest.split():
            out[h] = {"s": "stray", "p": "plain", "f": "fold"}[letter.strip()]
    return out


def load(root, rel):
    with open(os.path.join(root, rel), encoding="utf-8") as f:
        return json.load(f)


def save(root, rel, obj, **kw):
    with open(os.path.join(root, rel), "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, **kw)
        if kw.get("indent") is not None:
            f.write("\n")


def derive(root):
    """Every old title the leftover-title list pairs with a live title, by group (kb/_build_left_map.py's own rules)."""
    import _build_left_map as LM
    LM.ROOT = root
    rows = []
    for raw, t in LM.build()["titles"].items():
        how = (t.get("twin") or {}).get("how")
        if how == "the same wording":
            grp = "stray"
        elif how == "already under the same title" and not t["used"]:
            grp = "plain"
        elif how == "a longer form of the same wording":
            grp = "fold"
        else:
            continue
        rows.append({"raw": raw, "group": grp, "to": (t["twin"]["title"] if grp != "plain" else ""),
                     "canonical": t["canonical"]})
    return rows


def plan(root, approved=None, expect=None):
    """(ready rows, skipped rows [(raw, group, why)], repoints [(row index in articulations, old, new)], missing approved)."""
    approved = approved_map() if approved is None else approved
    ut = load(root, UT)
    audit = load(root, AUDIT)
    arts = load(root, ART).get("articulations") or []
    try:
        with open(os.path.join(root, CRW), encoding="utf-8") as f:
            crw_text = f.read()
    except OSError:
        crw_text = ""
    stale = {c["raw_title"] for c in audit.get("title_cards") or []
             if "stale_kb_entry" in (c.get("tags") or []) and "unclassified_in_map" not in (c.get("tags") or [])}
    derived = derive(root)
    try:
        decided = load(root, DECISIONS).get("decisions") or {}
    except FileNotFoundError:
        decided = {}
    by_title = collections.defaultdict(list)
    for i, a in enumerate(arts):
        by_title[a.get("exhibit_title")].append(i)
    ready, skipped, seen = [], [], set()
    removing = set()
    for r in derived:
        h = fingerprint(r["raw"], r["to"])
        if approved.get(h) != r["group"]:
            skipped.append((r["raw"], r["group"], "not on Sam's approved list"))
            continue
        seen.add(h)
        raw, to, why = r["raw"], r["to"], None
        if raw in decided:
            why = "a saved leftover-title decision (%s) keeps it: never retired" % decided[raw]
        elif raw not in ut:
            why = "already gone from kb/unified_titles.json"
        elif raw not in stale:
            why = "no longer tagged stale_kb_entry (it is back in MAP)"
        elif to and to not in ut:
            why = "its live title is not a key in kb/unified_titles.json"
        elif to and to in stale:
            why = "its live title is itself stale"
        elif to and (ut[to] or {}).get("unified_title") != (ut[raw] or {}).get("unified_title") and r["group"] == "stray":
            why = "its live twin sits under a different canonical title"
        elif '"' + json.dumps(raw, ensure_ascii=False)[1:-1] + '"' in crw_text:
            why = "a Common CR worklist row names it"
        elif by_title.get(raw) and r["group"] != "stray":
            why = "%d course-credit listing row(s) name it" % len(by_title[raw])
        if why:
            skipped.append((raw, r["group"], why))
            continue
        ready.append(r)
        removing.add(raw)
    missing = sorted(h for h in approved if h not in seen)
    repoints = []
    for r in ready:
        if r["group"] == "stray":
            for i in by_title.get(r["raw"], []):
                repoints.append((i, r["raw"], r["to"]))
    return ready, skipped, repoints, missing


def audit_after(audit, removed, ut_after):
    """The auditor's own stats for the cards left (kb/_audit_exhibits.py, same formulas)."""
    import _audit_exhibits as AE
    gone_cards = [c for c in audit["title_cards"] if c["raw_title"] in removed]
    audit["title_cards"] = [c for c in audit["title_cards"] if c["raw_title"] not in removed]
    st = audit["stats"]
    tc = collections.Counter(st["tag_counts"])
    bands = collections.Counter(st["title_confidence_bands"])
    reviewed = st["title_reviewed_count"]
    for c in gone_cards:
        for t in c.get("tags") or []:
            tc[t] -= 1
        bands[c.get("band")] -= 1
        if c.get("reviewed_at"):
            reviewed -= 1
    st["tag_counts"] = {k: v for k, v in tc.items() if v > 0}
    st["title_confidence_bands"] = {k: v for k, v in bands.items() if v > 0}
    st["title_reviewed_count"] = reviewed
    per = collections.Counter()
    for rec in ut_after.values():
        if rec.get("unified_title"):
            per[rec["unified_title"]] += 1
    st["total_raw_titles"] = len(ut_after)
    st["distinct_unified_titles"] = len(per)
    st["singleton_unified_titles"] = sum(1 for n in per.values() if n == 1)
    st["compression_pct"] = round(100.0 * len(per) / max(1, len(ut_after)), 1)
    st["stale_kb_entries"] = st["tag_counts"].get("stale_kb_entry", 0)
    audit["top_unified_by_variants"] = [list(x) for x in per.most_common(25)]
    assert AE  # the auditor module is the source of the formulas above
    return audit


def run(root=ROOT, apply=False, approved=None, expect=None):
    expect = EXPECT if expect is None else expect
    ready, skipped, repoints, missing = plan(root, approved, expect)
    counts = collections.Counter(r["group"] for r in ready)
    result = {"ready": counts, "skipped": skipped, "repoints": len(repoints), "missing_approved": missing}
    if not apply or not ready:
        return result  # a run with nothing ready never rewrites the receipt, which the nightly fold reads
    ut = load(root, UT)
    audit = load(root, AUDIT)
    art_doc = load(root, ART)
    arts = art_doc.get("articulations") or []
    receipt = {"_about": "Retired by kb/_retire_stale_titles_4519.py (issue #4519; Sam, Dec 10, 2026). removed holds each old "
                         "title whole so it can be put back; kb/retired_titles.py reads the keys so the nightly fold does "
                         "not re-add them from their stored assignments.",
               "counts": dict(counts), "removed": {}, "repointed_listing_rows": [], "skipped": [list(s) for s in skipped],
               "approved_not_found": missing}
    for r in ready:
        receipt["removed"][r["raw"]] = {"group": r["group"], "into": r["to"] or None, "canonical": r["canonical"],
                                        "entry": ut[r["raw"]]}
    for i, old, new in repoints:
        a = arts[i]
        receipt["repointed_listing_rows"].append({"course_id": a.get("course_id"), "exhibit_id": a.get("exhibit_id"),
                                                 "was": old, "now": new, "unified_title": a.get("unified_title")})
        a["exhibit_title"] = new
    removed = {r["raw"] for r in ready}
    ut_after = {k: v for k, v in ut.items() if k not in removed}
    audit_after(audit, removed, ut_after)
    os.makedirs(os.path.join(root, os.path.dirname(RECEIPT)), exist_ok=True)
    save(root, UT, ut_after, indent=2)
    if repoints:
        save(root, ART, art_doc, indent=2)
    save(root, AUDIT, audit, separators=(",", ":"))
    save(root, RECEIPT, receipt, indent=1)
    import _build_left_map as LM
    LM.ROOT = root
    save(root, LEFT, LM.build(), indent=1)
    return result


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    a = ap.parse_args(argv)
    res = run(ROOT, apply=a.apply)
    print("ready:", dict(res["ready"]), "of", EXPECT, "| listing rows repointed:", res["repoints"])
    for raw, grp, why in res["skipped"]:
        print("SKIPPED [%s] %r: %s" % (grp, raw, why))
    if res["missing_approved"]:
        print("approved rows with no matching old title now: %d (fingerprints, first 5: %s)"
              % (len(res["missing_approved"]), " ".join(res["missing_approved"][:5])))
    if a.apply and res["ready"]:
        # The two generated files that read the listing rows and the title keys (scripts/check_generated.sh and
        # tests/side_by_side_test.py fail when they are behind).
        for builder in ("kb/_build_side_by_side.py", "kb/_build_remint_blast_radius.py"):
            subprocess.run([sys.executable, os.path.join(ROOT, builder)], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
    print("APPLIED" if a.apply else "DRY RUN (nothing written; add --apply)")
    return 0


if __name__ == "__main__":
    sys.exit(main())

