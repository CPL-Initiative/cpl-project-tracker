#!/usr/bin/env python3
"""SkyView's C-ID sidecar (prototype/ccr_universe_cid.json) — S766.

C-ID and CCN courses are not mapped to M-IDs, so SkyView needs to know which
member courses carry a C-ID. The flag rides in a sidecar built by
`kb/_build_ccr_universe.py --cid-only` from the committed members payload and
kb/reference/cid_articulations.json, by an EXACT join only.

Guards:
  * the build leaves prototype/ccr_universe.json and
    prototype/ccr_universe_members.json byte-identical (both are hand-rebuilt
    payloads; a sidecar build must never touch them);
  * the committed sidecar is what the builder produces now;
  * the named examples: Norco KIN 36 carries PH 100 (its PHS 100 row is
    archived), Chabot MUSL 2A carries MUS 120 and MUS 125, Fullerton MUS 269 F
    carries MUS 180;
  * the join is exact: a C-ID number appears only where (college, subject
    number) matched, never by title.

Run from the repo root:  python3 tests/ccr_universe_cid_test.py
"""
import hashlib
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PROTO = os.path.join(ROOT, "prototype")
failures, ran = [], []


def check(name, cond, detail=""):
    ran.append(name)
    print(("PASS  " if cond else "FAIL  ") + name + ("" if cond or not detail else "  — " + detail))
    if not cond:
        failures.append(name)


def sha(path):
    with open(path, "rb") as fh:
        return hashlib.sha256(fh.read()).hexdigest()


def main():
    layout = os.path.join(PROTO, "ccr_universe.json")
    members = os.path.join(PROTO, "ccr_universe_members.json")
    committed = os.path.join(PROTO, "ccr_universe_cid.json")
    before = (sha(layout), sha(members))
    with tempfile.TemporaryDirectory() as tmp:
        out = os.path.join(tmp, "cid.json")
        rel = os.path.relpath(out, ROOT)
        res = subprocess.run([sys.executable, "kb/_build_ccr_universe.py", "--cid-only", "--cid-out", rel],
                             cwd=ROOT, capture_output=True, text=True)
        check("the --cid-only build runs", res.returncode == 0, (res.stderr or res.stdout)[-300:])
        after = (sha(layout), sha(members))
        check("ccr_universe.json is byte-identical after the build", before[0] == after[0])
        check("ccr_universe_members.json is byte-identical after the build", before[1] == after[1])
        fresh = open(out, encoding="utf-8").read() if os.path.exists(out) else ""
    have = open(committed, encoding="utf-8").read() if os.path.exists(committed) else ""
    check("the committed sidecar is what the builder writes now", fresh and fresh == have,
          "rebuild with `python3 kb/_build_ccr_universe.py --cid-only`")
    if not have:
        return finish()
    side = json.loads(have)
    mem = json.load(open(members, encoding="utf-8"))
    check("the sidecar is stamped with the members payload's _generated_from",
          side.get("_generated_from") == mem.get("_generated_from"))
    cid = side.get("cid") or {}
    check("Norco KIN 36 carries PH 100, not the archived PHS 100", cid.get("519908") == ["PH 100"], str(cid.get("519908")))
    check("Chabot MUSL 2A carries MUS 120 and MUS 125", cid.get("581640") == ["MUS 120", "MUS 125"], str(cid.get("581640")))
    check("Fullerton MUS 269 F carries MUS 180", cid.get("61213") == ["MUS 180"], str(cid.get("61213")))
    # Exact join: every keyed control number exists in the members payload.
    cns = {str(r[0]) for recs in mem["m"].values() for r in recs}
    stray = [k for k in cid if k not in cns]
    check("every sidecar key is a member control number", not stray, ", ".join(stray[:5]))
    layout_j = json.load(open(layout, encoding="utf-8"))
    sys_of = {p["i"]: p.get("s") for isl in layout_j["islands"] for p in isl["p"]}
    in_mid = {r[0] for i, recs in mem["m"].items() if sys_of.get(i) == 0 for r in recs if str(r[0]) in cid}
    print(f"  {len(cid):,} control numbers carry a C-ID; {len(in_mid)} sit inside M-ID points")
    check("the live C-ID courses inside M-ID points are counted (234 at build)", len(in_mid) >= 230, str(len(in_mid)))
    return finish()


def finish():
    print(f"\n{len(ran)} checks, {len(failures)} failed")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
