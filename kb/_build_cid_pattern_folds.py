#!/usr/bin/env python3
"""Write kb/reference/cid_pattern_folds.json, the C-ID/CCN pattern folds, from Sam's ranked CSV (S766).

RULED (Sam, 2026-12-02 3:35 PM PT; COBIx's recommendation approved 4:18 PM PT): a course built on a C-ID or CCN
descriptor whose college never submitted it for C-ID approval folds into that C-ID/CCN group, not an M-ID. "With
Support" variants stay separate from the base C-ID group.

DECIDED (the S766 conductor): the fold is a committed, read-only reference file. The CSV is not committed (2 MB); its
name, row count and sha256 are in the file's header, so a rebuild from the same CSV is checkable.

THE ROWS.
  folded              tier strong or likely and no person decision (the CSV's recommended_fold "yes"), less any row
                      whose title or target title says "with support" (the hard guard; kb/cid_pattern_folds.py
                      applies it again on read).
  flagged_for_review  tier strong or likely with a person decision (person_flags says why): held for a person's
                      look, never folded. One Curate item on the Commons Priority List.
  The review tier is left as it is: no row.
Each row carries its COCI control number, joined from coci_lookup_data.js on (college, subject, number), then on the
same code with its punctuation out, then on the title within the college. A row the join cannot place keeps a null
control number and is listed under `unplaced` with its reason; nothing is dropped.

THE COUNTS. From unified_courses_members.js as it stands at build time (its generated_at is recorded): how many M-IDs
lose a member, and which are left with none. An emptied M-ID is a Curate item for retirement, not a delete.

A fold is not a C-ID approval. The COCI/c-id.net carriage flag is a separate field; this file carries no carrier field
and the display line says so: "Pattern-folded into <C-ID>, not C-ID approved."

M-ID keys: the CSV was cut on 2026-12-02 against the members file of that day, after the alias map CSV_THROUGH in
kb/alias_chain.py. `_rekeyed_through` names the maps the ids have followed. Every from_mid is checked against the live
members file; one that is missing is reported, never resolved by guess.

THE REFRESH (S879; the Priority List job foldstale). Each re-mint renumbers M-IDs and moves courses, so the list goes
stale: on 2026-12-25 it named 66 courses that were no longer under their M-ID. A refresh needs no CSV. It resolves every
from_mid through the re-mints since, then asks the members file where each course is. A course still under its M-ID
stays. One the re-mints put in its C-ID group is done and moves to `landed`. One the members file does not list at that
college moves to `left_out`, with what its control number shows. Then the counts and the emptied M-IDs are counted again.

THE RULINGS (S879). A refresh carries out the rulings on file (kb/fold_rulings.py) before it follows any number, since a
ruling names the ids the list held when it was made. A held course ruled fold joins `folded` with its date; one ruled keep
moves to `kept`. An emptied M-ID ruled retire or keep moves to `ruled_mids`, where the next re-mint finds it. With Support
never folds. So the lists a person works through, `flagged_for_review` and `emptied_mids`, hold only what is still open.

    python3 kb/_build_cid_pattern_folds.py --refresh               # after a re-mint
    python3 kb/_build_cid_pattern_folds.py --csv PATH/mapped_remint_rank_20261202_cid_pattern_folds.csv
    python3 kb/_build_cid_pattern_folds.py --refresh --stdout      # print the counts, write nothing

Standard library only.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import re
import sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HERE = os.path.join(ROOT, "kb")
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import cid_pattern_folds as cpf  # noqa: E402
import course_list  # noqa: E402
import fold_rulings  # noqa: E402
from alias_chain import ALIAS_MAPS, load_maps, pending_maps, resolve_id  # noqa: E402
from _suggest_unclassified import load_js  # noqa: E402
from _text_repair import fix_moji  # noqa: E402

OUT = os.path.join(ROOT, cpf.PATH)
FOLDED_ON = "2026-12-02"
RULED_BY = "Sam Lee"
RULING = ("Sam, 2026-12-02 3:35 PM PT (rule) and 4:18 PM PT (approved COBIx's recommendation): courses built on a "
          "C-ID/CCN descriptor whose colleges never submitted them for C-ID approval fold into that C-ID/CCN group, "
          "not an M-ID. With Support variants stay separate from the base C-ID group.")
RECHECK = "2026-12-09"
CSV_THROUGH = "kb/alignment_remint_out/2026-11-28/alias_map.json"
EVIDENCE = ("pattern_title_match", "course_units", "group_modal_units", "group_units_share",
            "catalog_description_vs_descriptor_cos", "outline_vs_descriptor_cos", "outline_vs_carriers_mean_cos",
            "carriers_linked_pct", "margin_over_second", "carrier_outlines_independent_districts")
SJCC = re.compile(r"^.*\(([A-Z0-9 ]+)\)\s*(\S+)$")


def num(v):
    try:
        f = float(v)
    except (TypeError, ValueError):
        return v if v not in ("",) else None
    return int(f) if f.is_integer() else f


def compact(code):
    return re.sub(r"[^A-Z0-9]", "", (code or "").upper())


def norm_title(t):
    return re.sub(r"[^a-z0-9]", "", (t or "").lower())


class Coci:
    """coci_lookup_data.js rows, indexed three ways for the control-number join."""

    def __init__(self, root):
        d = load_js(os.path.join(root, "coci_lookup_data.js"))
        cols = [cpf.norm_college(fix_moji(c)) for c in d["colleges"]]
        self.built = d.get("_built_at")
        self.by_key, self.by_compact, self.by_title = defaultdict(list), defaultdict(list), defaultdict(list)
        # The minted M-ID, which a fold's from_mid names. The list's own column names where the course stands once folded.
        minted = course_list.minted_ids(root)
        for r in d["rows"]:
            col, code = cols[r[0]], (r[2] or "") + " " + (r[3] or "")
            row = {"ctrl": course_list.numbered(r[1]), "code": code.strip(), "title": r[4] or "", "credit": r[6] or "",
                   "mid": course_list.minted_of(minted, d["colleges"][r[0]], r[1], code)}
            self.by_key[cpf.course_key(col, code)].append(row)
            self.by_compact[(col, compact(code))].append(row)
            self.by_title[(col, norm_title(row["title"]))].append(row)

    @staticmethod
    def _one(cands, title, mid):
        if len(cands) <= 1:
            return cands
        for test in (lambda c: norm_title(c["title"]) == norm_title(title), lambda c: c["credit"] == "C",
                     lambda c: c["mid"] == mid):
            narrowed = [c for c in cands if test(c)]
            if len(narrowed) == 1:
                return narrowed
            if narrowed:
                cands = narrowed
        return cands

    def place(self, college, course, title, mid):
        """(control_number or None, how, candidates)."""
        col = cpf.norm_college(college)
        m = SJCC.match(course.strip())
        codes = [course] + ([m.group(1) + " " + m.group(2)] if m else [])
        for code in codes:
            for how, cands in (("code", self.by_key.get(cpf.course_key(college, code), [])),
                               ("code, punctuation out", self.by_compact.get((col, compact(code)), []))):
                got = self._one(cands, title, mid)
                if len(got) == 1:
                    return got[0]["ctrl"], how, []
                if got:
                    return None, "more than one COCI course under this code", [c["ctrl"] for c in got]
        digits = re.sub(r"\D", "", codes[-1].split()[-1] if codes[-1].split() else "")
        same = [c for c in self.by_title.get((col, norm_title(title)), [])
                if digits and re.sub(r"\D", "", c["code"]).endswith(digits)]
        got = self._one(same, title, mid)
        if len(got) == 1:
            return got[0]["ctrl"], "title and number within the college", []
        if got:
            return None, "more than one COCI course has this title and number at this college", [c["ctrl"] for c in got]
        return None, "no COCI course under this code or title at this college", []


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def row_of(x, coci):
    ctrl, how, cands = coci.place(x["college"], x["course"], x["title"], x["current_mid"])
    out = {"control_number": ctrl, "college": x["college"], "course": x["course"], "title": x["title"],
           "units": num(x["units"]), "from_mid": x["current_mid"], "target": x["target_group"],
           "target_system": x["target_system"], "target_title": x["target_group_title"], "tier": x["tier"],
           "evidence": {k: num(x.get(k)) for k in EVIDENCE}, "evidence_basis": x.get("evidence_basis") or ""}
    # Where COCI lists one code under several control numbers, every one is named: the members file carries each, and
    # each moves with the course. control_number stays null there, and the row is listed under `unplaced`.
    out["control_numbers"] = [ctrl] if ctrl else cands
    return out, how, cands


def build(csv_path, root=ROOT):
    with open(csv_path, encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    coci = Coci(root)
    mem = load_js(os.path.join(root, "unified_courses_members.js"))
    folded, flagged, support, unplaced, skipped = [], [], [], [], []
    for x in rows:
        if x["tier"] not in ("strong", "likely"):
            continue
        r, how, cands = row_of(x, coci)
        r["placed_by"] = how if r["control_number"] else None
        if r["control_number"] is None:
            unplaced.append({"college": r["college"], "course": r["course"], "from_mid": r["from_mid"],
                             "reason": how, "candidates": cands})
        if cpf.is_support(r["title"], r["target_title"]):
            support.append(dict(r, reason="a With Support title stays separate from the base C-ID group"))
            if x["person_decision"] != "yes":
                continue
        if x["person_decision"] == "yes":
            r["person_flags"] = x.get("person_flags") or ""
            r["with_support"] = cpf.is_support(r["title"], r["target_title"])
            r["recheck_on"] = RECHECK
            flagged.append(r)
        elif x["recommended_fold"] == "yes":
            r.update(folded_on=FOLDED_ON, ruled_by=RULED_BY, label=cpf.label(r["target"]))
            folded.append(r)
        else:
            skipped.append({"college": r["college"], "course": r["course"], "from_mid": r["from_mid"],
                            "reason": "strong or likely, but neither a recommended fold nor a person decision"})
    shrunk, emptied, not_moved = effect(folded, mem, root)
    return {
        "_about": "C-ID/CCN pattern folds: courses built on a C-ID or CCN descriptor that their college never "
                  "submitted for C-ID approval, folded into that C-ID/CCN group instead of an M-ID. READ-ONLY "
                  "reference. A fold is NOT a C-ID approval: the COCI/c-id.net carriage flag is a separate field, "
                  "and this file carries none.",
        "_built_by": "kb/_build_cid_pattern_folds.py",
        "_read_by": "kb/cid_pattern_folds.py (M-ID membership counts), prototype/ccr_universe.js (SkyView), "
                    "commons_front.js (the Priority List)",
        "_source": {"csv": os.path.basename(csv_path), "rows": len(rows), "sha256": sha256(csv_path),
                    "coci_lookup_built": coci.built, "members_generated_at": mem.get("generated_at")},
        "_rekeyed_through": list(ALIAS_MAPS[:ALIAS_MAPS.index(CSV_THROUGH) + 1]),
        "ruling": RULING,
        "decided": "The fold label is this committed read-only file (the S766 conductor's design decision).",
        "label_template": cpf.LABEL.replace("{target}", "<C-ID>"),
        "counts": counts(folded, flagged, shrunk, emptied, with_support_never_folded=len(support),
                         unplaced=len(unplaced), not_moved=len(not_moved), skipped=len(skipped)),
        "flagged_examples": examples(flagged),
        "emptied_mids": emptied,
        "unplaced": unplaced,
        "not_moved": not_moved,
        "skipped": skipped,
        "with_support_never_folded": support,
        "folded": folded,
        "flagged_for_review": flagged,
    }


def effect(folded, mem, root):
    """What the folds do to the members file: (the M-IDs that lose a course, those left with none, the folds that moved nothing)."""
    members, cols = mem.get("members") or {}, mem["colleges"]
    after, _ = cpf.apply_to_members({k: [{"college": cols[m["c"]] if isinstance(m.get("c"), int) else "",
                                          "code": m.get("n") or ""} for m in v] for k, v in members.items()}, {"folded": folded})
    shrunk = sorted({r["from_mid"] for r in folded if r["from_mid"] in members
                     and len(after.get(r["from_mid"], [])) < len(members[r["from_mid"]])})
    index = load_index(root)
    emptied = [{"mid": k, "title": index.get(k, ""), "members_before": len(members[k]), "recheck_on": RECHECK}
               for k in shrunk if k not in after]
    not_moved = [{"college": r["college"], "course": r["course"], "from_mid": r["from_mid"]} for r in folded
                 if r["from_mid"] in members
                 and not any(m.get("fold") == r["target"] and cpf.course_key(m["college"], m["code"])
                             == cpf.course_key(r["college"], r["course"]) for m in after.get(r["target"], []))]
    return shrunk, emptied, not_moved


def counts(folded, flagged, shrunk, emptied, **more):
    return dict({"folded": len(folded), "folded_mids": len({r["from_mid"] for r in folded}),
                 "folded_by_system": dict(sorted(_count(folded, "target_system").items())),
                 "flagged_for_review": len(flagged), "mids_shrunk": len(shrunk), "mids_emptied": len(emptied)}, **more)


def filed(job, root):
    """The standing ruling on each item, from the job's committed file."""
    path = os.path.join(root, "kb", "reference", job + "_rulings.json")
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as f:
        return fold_rulings.standing(job, json.load(f)["rulings"], [])[0]


def official_titles(root=ROOT):
    """Each C-ID and CCN on file, with its title: the only places a ruling may send a course."""
    return {r["id"]: r.get("title") or "" for r in load_js(os.path.join(root, "unified_courses_data.js"))["rows"] if r.get("id_system") in ("C-ID", "CCN-ID")}


def sent(r, said, titles):
    """The row, on the group its ruling names. A ruling is keyed on the group the build proposed, so that one stays on the row as `proposed`."""
    first, title = r.get("proposed") or r["target"], r.get("proposed_title") or r["target_title"]
    to = said.get("to") or first
    if to == r["target"]:
        return r
    r = {k: v for k, v in r.items() if k not in ("proposed", "proposed_title")}
    if to == first:
        return dict(r, target=first, target_title=title)
    return dict(r, target=to, target_title=titles[to], proposed=first, proposed_title=title)


def carry(doc, look, titles=None):
    """(folded, held, kept, how many moved): each course a person looked at, in the list its standing ruling names (THE RULINGS)."""
    to, moved = {"fold": [r for r in doc["folded"] if "person_flags" not in r], None: [], "keep": []}, 0
    for now, rows in (("fold", [r for r in doc["folded"] if "person_flags" in r]), ("keep", doc.get("kept") or []),
                      (None, doc["flagged_for_review"])):
        for r in rows:
            said = look.get(fold_rulings.key("foldlook", dict(r, target=r.get("proposed") or r["target"]))) or {}
            if said.get("to") and said["to"] not in (titles or {}):
                print("left as it was: %s %s, sent to %s, which is no C-ID or CCN on file" % (r["college"], r["course"], said["to"]))
                said = {}
            word = said.get("ruling", now)
            if said:
                was, r = r["target"], sent(r, said if word == "fold" else {}, titles or {})
                if r["target"] != was and word == now:   # the same list, another group
                    moved += 1
                    r = dict(r, label=cpf.label(r["target"]))
            if word == "fold" and cpf.is_support(r["title"], r["target_title"]):
                word, r = None, sent(r, {}, titles or {})
            if word != now:
                moved += 1
                r = {k: v for k, v in r.items() if k not in ("folded_on", "label", "kept_on", "ruled_by", "words")}
                if word:
                    r.update({"folded_on" if word == "fold" else "kept_on": said["date"], "ruled_by": said["who"],
                              "words": said.get("words") or ""}, **({"label": cpf.label(r["target"])} if word == "fold" else {}))
            to[word].append(r)
    return to["fold"], to[None], to["keep"], moved


def refresh(doc, root=ROOT, chain=None, rulings=None):
    """The committed list brought up to the members file of today, with no CSV (THE REFRESH, THE RULINGS). `doc` is not changed."""
    look, retire = rulings or (filed("foldlook", root), filed("foldretire", root))
    groups = official_titles(root)
    folded, flagged, kept, _ = carry(doc, look, groups)
    mem = load_js(os.path.join(root, "unified_courses_members.js"))
    pending, era = pending_maps(doc["_rekeyed_through"], chain=chain)
    maps, where, listed = load_maps(pending), defaultdict(set), {}
    for mid, rows in (mem.get("members") or {}).items():
        for m in rows:
            college = mem["colleges"][m["c"]] if isinstance(m.get("c"), int) else ""
            where[cpf.course_key(college, m.get("n"))].add(mid)
            if m.get("cn"):
                listed[m["cn"]] = "%s %s, in %s" % (fix_moji(college), re.sub(r"\s+", " ", m.get("n") or ""), mid)
    landed, left_out = list(doc.get("landed") or []), list(doc.get("left_out") or [])

    def follow(rows, name):
        stay = []
        for r in rows:
            mid, held = resolve_id(r["from_mid"], maps), where.get(cpf.course_key(r["college"], r["course"]), set())
            row = {k: r[k] for k in ("college", "course", "title", "control_number", "target")}
            row.update(from_mid=mid, from_list=name)
            if mid in held:
                stay.append(dict(r, from_mid=mid))
            elif r["target"] in held:
                landed.append(row)
            else:
                at = ", ".join(sorted(held)) or listed.get(r["control_number"])
                left_out.append(dict(row, why=("the members file has it at " + at) if at else "not in the members file"))
        return stay

    folded, flagged, kept = follow(folded, "folded"), follow(flagged, "flagged_for_review"), follow(kept, "kept")
    shrunk, emptied, not_moved = effect(folded, mem, root)
    said = {}
    for x in doc["emptied_mids"] + (doc.get("ruled_mids") or []):
        r = retire.get(x["mid"])
        now = {"ruling": r["ruling"], "ruled_on": r["date"], "ruled_by": r["who"], "words": r.get("words") or ""} if r else x
        if "ruling" in now:
            said[resolve_id(x["mid"], maps)] = {k: now[k] for k in ("ruling", "ruled_on", "ruled_by", "words")}
    ruled = [dict(x, **said[x["mid"]]) for x in emptied if x["mid"] in said]
    emptied = [x for x in emptied if x["mid"] not in said]
    old = doc["counts"]
    new = dict(doc, _source=dict(doc["_source"], members_generated_at=mem.get("generated_at")), _rekeyed_through=era,
               counts=counts(folded, flagged, shrunk, emptied, with_support_never_folded=old["with_support_never_folded"],
                             unplaced=old["unplaced"], not_moved=len(not_moved), skipped=old["skipped"],
                             landed=len(landed), left_out=len(left_out), kept=len(kept), mids_ruled=len(ruled)),
               flagged_examples=examples(flagged), emptied_mids=emptied, not_moved=not_moved,
               unplaced=[dict(u, from_mid=resolve_id(u["from_mid"], maps)) for u in doc["unplaced"]],
               groups=dict(sorted(groups.items())))   # the C-IDs and CCNs a ruling may name: the page's picker reads them here
    for k, v in (("ruled_mids", ruled), ("landed", landed), ("left_out", left_out), ("kept", kept), ("folded", folded),
                 ("flagged_for_review", flagged)):
        new.pop(k, None)
        new[k] = v
    return new


def examples(flagged, n=3):
    """A person's first look: the first row of each of the first n kinds of flag (the words before a parenthesis)."""
    seen, out = set(), []
    for r in flagged:
        kind = re.split(r"[(;]", r.get("person_flags") or "")[0].strip()
        if kind not in seen:
            seen.add(kind)
            out.append({k: r[k] for k in ("college", "course", "title", "from_mid", "target", "target_title",
                                          "person_flags")})
        if len(out) == n:
            break
    return out


def _count(rows, key):
    out = {}
    for r in rows:
        out[r[key]] = out.get(r[key], 0) + 1
    return out


def load_index(root):
    path = os.path.join(root, "unified_courses_index.js")
    with open(path, encoding="utf-8") as f:
        src = f.read()
    start = re.search(r"window\.\w+\s*=\s*\[", src).end() - 1
    return {r[0]: r[1] for r in json.loads(src[start:src.rindex("]") + 1])}


def dumps(doc):
    """One key per line and one row per line: a re-run's diff names the rows that moved, at a third of indent's size."""
    def one(v):
        return json.dumps(v, ensure_ascii=False, separators=(",", ":"))
    parts = []
    for k, v in doc.items():
        if isinstance(v, list) and v and isinstance(v[0], dict):
            body = "[\n" + ",\n".join(one(x) for x in v) + "\n]"
        else:
            body = one(v)
        parts.append(one(k) + ":" + body)
    return "{\n" + ",\n".join(parts) + "\n}\n"


def renumbered(before, after):
    """How many courses the refresh found under a new number, whichever list or group a ruling moved them to."""
    def rows(doc):
        return {(r["college"], r["course"], r.get("proposed") or r["target"]): r["from_mid"]
                for k in ("folded", "kept", "flagged_for_review") for r in doc.get(k) or []}
    was = rows(before)
    return sum(was.get(k, mid) != mid for k, mid in rows(after).items())


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--csv", help="Sam's ranked CSV of 2026-12-02; without it, the committed list is refreshed")
    ap.add_argument("--refresh", action="store_true", help="bring the committed list up to today's members file")
    ap.add_argument("--stdout", action="store_true")
    a = ap.parse_args(argv)
    if not a.csv and not a.refresh:
        ap.error("name --csv or --refresh")
    before = build(a.csv) if a.csv else cpf.load()
    doc = refresh(before)
    print(json.dumps(doc["counts"]))
    print("%d courses follow a new number; %d folds have landed" % (renumbered(before, doc), len(doc["landed"])))
    for u in doc["left_out"]:
        print("left out: %s %s (%s): %s" % (u["college"], u["course"], u["from_mid"], u["why"]))
    for u in doc["unplaced"]:
        print("unplaced: %s %s (%s): %s" % (u["college"], u["course"], u["from_mid"], u["reason"]))
    for s in doc["skipped"]:
        print("skipped: %s %s (%s): %s" % (s["college"], s["course"], s["from_mid"], s["reason"]))
    if a.stdout:
        return 0
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(dumps(doc))
    print("wrote %s (%d bytes)" % (os.path.relpath(OUT, ROOT), os.path.getsize(OUT)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
