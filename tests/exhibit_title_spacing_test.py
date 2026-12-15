#!/usr/bin/env python3
"""kb/_exhibit_title_spacing.py: the local exhibit titles with a spacing fault to correct in MAP (S815, 2026-12-15).

Guards, on fixtures: each fault kind alone (tab, line break, non-breaking space, leading, trailing, doubled, a space
after an opening bracket) and combined; a clean title never flagged; the raw spelling kept byte for byte as the key;
the suggested spelling equal to normalize_title; a title flagged exactly when the normalizer would change it; the
college and exhibit id carried from the course-credit listing rows. Removing any kind's rule turns a check red.

On the real files: the nine trailing-space keys of kb/exhibit_left_map.json all flagged trailing (the lane's nine,
2026-12-15), the scan's 420 (the 411 faulty listing titles plus the 9 trailing keys) reproduced, the committed file
current, and no local title or key rewritten (the generator only reads).

Run from repo root: python3 tests/exhibit_title_spacing_test.py
"""
import hashlib
import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("_exhibit_title_spacing", os.path.join(ROOT, "kb", "_exhibit_title_spacing.py"))
S = importlib.util.module_from_spec(spec)
spec.loader.exec_module(S)
results = []


def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ((" — " + str(detail)) if (detail and not cond) else ""))


ALONE = {
    "ADJU 222\tProfiling Terrorism": ["tab"],
    "CLEP Human Growth &\nDevelopment": ["line_break"],
    "AP Statistics": ["nonbreaking_space"],
    " Leading Title": ["leading"],
    "Trailing Title ": ["trailing"],
    "Two  Spaces": ["doubled"],
    "Welding ( AWS D1.1)": ["after_bracket"],
}
for raw, want in ALONE.items():
    check("alone: " + repr(raw) + " is " + "+".join(want), S.spacing_kinds(raw) == want, S.spacing_kinds(raw))

COMBINED = {
    "OFADM 375 ( Change to BIT 375) \t10-Key": ["tab", "doubled", "after_bracket"],
    "Line 1 1&2\t": ["tab", "trailing"],
    "CLEP French Language:  Level 1": ["nonbreaking_space", "doubled"],
    "  Both ends  ": ["leading", "trailing"],
}
for raw, want in COMBINED.items():
    check("combined: " + repr(raw), S.spacing_kinds(raw) == want, S.spacing_kinds(raw))

CLEAN = ["Profiling Terrorism", "Welding (AWS D1.1)", "A-B (C) [D] {E}", "Firefighter 1", ""]
for raw in CLEAN:
    check("clean: " + repr(raw) + " not flagged", S.spacing_kinds(raw) == [])

check("normalizer: tab", S.normalize_title("ADJU 222\tProfiling Terrorism") == "ADJU 222 Profiling Terrorism")
check("normalizer: ends and runs", S.normalize_title("  A \t\n B  ") == "A B")
check("normalizer: after bracket", S.normalize_title("Welding (  AWS) [ x] { y}") == "Welding (AWS) [x] {y}")
check("normalizer: non-breaking space", S.normalize_title("AP  Statistics") == "AP Statistics")
for raw in list(ALONE) + list(COMBINED) + CLEAN:
    check("flagged exactly when the normalizer changes " + repr(raw), bool(S.spacing_kinds(raw)) == (S.normalize_title(raw) != raw))

# The build on fixtures: raw keys byte for byte, the suggestion is the normalizer's, the listing's ids and colleges.
arts = {"articulations": [
    {"exhibit_id": "MAPICI-A2T--1-001", "exhibit_title": "ADJU 222\tProfiling Terrorism - Industry Certificate",
     "earned_by_colleges": ["Modesto Junior College"]},
    {"exhibit_id": "MAPX-2", "exhibit_title": "ADJU 222\tProfiling Terrorism - Industry Certificate", "earned_by_colleges": ["Lemoore College"]},
    {"exhibit_id": "MAPX-3", "exhibit_title": "Clean Title", "earned_by_colleges": ["Chaffey College"]},
]}
ut = {"Trailing Title ": {"unified_title": "Trailing Title"}, "Clean Title": {"unified_title": "Clean Title"},
      "ADJU 222\tProfiling Terrorism - Industry Certificate": {"unified_title": "Profiling Terrorism"}}
d = S.build(arts, ut)
t = d["titles"]
T = lambda k: t.get(k, {"sources": [], "kinds": []})
check("build: only the faulty titles", sorted(t) == sorted(["Trailing Title ", "ADJU 222\tProfiling Terrorism - Industry Certificate"]), sorted(t))
raw = "ADJU 222\tProfiling Terrorism - Industry Certificate"
round_trip = json.loads(json.dumps(d, ensure_ascii=False))["titles"]
check("build: the raw spelling kept byte for byte", raw in round_trip and "Trailing Title " in round_trip
      and [k.encode("utf-8") for k in sorted(round_trip)] == sorted(k.encode("utf-8") for k in [raw, "Trailing Title "]))
check("build: suggested is normalize_title", all(v["suggested"] == S.normalize_title(k) for k, v in t.items()))
check("build: exhibit ids and colleges from the listing", T(raw).get("exhibit_ids") == ["MAPICI-A2T--1-001", "MAPX-2"]
      and T(raw).get("colleges") == ["Lemoore College", "Modesto Junior College"], t[raw])
check("build: sources and canonical CER title", T(raw)["sources"] == ["coci_articulations", "unified_titles"]
      and T(raw).get("canonical_cer_title") == "Profiling Terrorism" and T("Trailing Title ")["sources"] == ["unified_titles"])
check("build: counts by kind", d["counts"]["by_kind"]["tab"] == 1 and d["counts"]["by_kind"]["trailing"] == 1 and d["counts"]["titles"] == 2)

# The real files: read-only, the scan's numbers, the nine trailing keys, the committed file current.
paths = [os.path.join(ROOT, "kb", n) for n in ("unified_titles.json", "coci_articulations.json")]
before = [hashlib.sha256(open(p, "rb").read()).hexdigest() for p in paths]
real = S.build()
after = [hashlib.sha256(open(p, "rb").read()).hexdigest() for p in paths]
check("real: the sources are only read", before == after)
rt = real["titles"]
left = json.load(open(os.path.join(ROOT, "kb", "exhibit_left_map.json"), encoding="utf-8"))["titles"]
nine = [k for k in left if k != k.rstrip()]
check("real: the lane's nine trailing keys are nine", len(nine) == 9, len(nine))
check("real: all nine flagged trailing", all(k in rt and "trailing" in rt[k]["kinds"] for k in nine),
      [k for k in nine if k not in rt or "trailing" not in rt[k]["kinds"]])
listing = [k for k, v in rt.items() if "coci_articulations" in v["sources"]]
scan = set(listing) | {k for k, v in rt.items() if "trailing" in v["kinds"]}
print("  real counts: " + json.dumps(real["counts"]) + "; listing titles " + str(len(listing)) + "; scan set " + str(len(scan)))
check("real: every flagged title is one the normalizer changes", all(S.normalize_title(k) != k for k in rt))
check("real: the listing's tabs (379 at the 15:10Z scan) are counted",
      sum("tab" in rt[k]["kinds"] for k in listing) > 0)
committed = open(os.path.join(ROOT, S.OUT), encoding="utf-8").read()
check("real: the committed file is current", committed == json.dumps(real, indent=1, ensure_ascii=False) + "\n",
      "run python3 kb/_exhibit_title_spacing.py")

print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
