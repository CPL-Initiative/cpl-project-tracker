#!/usr/bin/env python3
"""The COR drop intake (scripts/cor_drop_intake.py) passes a well-formed wave and refuses each broken one (S758).

Sam, 2026-11-30 (afternoon note, Part 1, Build 1): one good fixture and one fixture per refusal. The good wave is
tests/fixtures/cor_drops/good/w0 over a made-up repo, tests/fixtures/cor_drops/root (two colleges with program
records and one filed read). Each file in tests/fixtures/cor_drops/refusals/ names the refusal it expects and the
edits that break a copy of the good wave (or of the made-up repo, "root": true). The failure modes pinned here: a
refusal that stops firing, a good wave refused, a load run's rerun refusing the wave's own copied files as
duplicates, and the four hard stops drifting from the words kb/_laccd_elumen_read.py files. Pure-stdlib python, no
network.
"""
import glob
import importlib.util
import io
import json
import os
import shutil
import sys
import tempfile
from contextlib import redirect_stdout

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIX = os.path.join(ROOT, "tests", "fixtures", "cor_drops")

spec = importlib.util.spec_from_file_location("cor_drop_intake", os.path.join(ROOT, "scripts", "cor_drop_intake.py"))
intake = importlib.util.module_from_spec(spec)
spec.loader.exec_module(intake)

checks = []


def check(name):
    def wrap(fn):
        checks.append((name, fn))
        return fn
    return wrap


def stage(tmp, nested=False):
    """A copy of the good wave and the made-up repo: (drops dir, root)."""
    drops = os.path.join(tmp, "drops")
    wave_parent = os.path.join(drops, "drops") if nested else drops
    shutil.copytree(os.path.join(FIX, "good"), wave_parent)
    root = os.path.join(tmp, "root")
    shutil.copytree(os.path.join(FIX, "root"), root)
    return drops, root


def run(drops, wave, root, *extra):
    buf = io.StringIO()
    with redirect_stdout(buf):
        code = intake.main([drops, wave, "--root", root] + list(extra))
    return code, buf.getvalue()


def _walk(doc, path):
    for k in path[:-1]:
        doc = doc[k]
    return doc, path[-1]


def apply(op, wave_dir, root):
    base = root if op.get("root") else wave_dir
    kind = op["op"]
    if kind == "wave":
        return op["value"]
    if kind in ("set", "del", "append"):
        path = os.path.join(base, op["file"])
        doc = json.load(open(path))
        parent, key = _walk(doc, op["path"])
        if kind == "set":
            parent[key] = op["repeat"][0] * op["repeat"][1] if "repeat" in op else op["value"]
        elif kind == "del":
            del parent[key]
        else:
            parent[key].append(op["value"])
        json.dump(doc, open(path, "w"), indent=1)
    elif kind == "remove":
        path = os.path.join(base, op["file"])
        shutil.rmtree(path) if os.path.isdir(path) else os.remove(path)
    elif kind == "write":
        open(os.path.join(base, op["file"]), "w").write(op["text"])
    elif kind == "rename":
        os.rename(os.path.join(base, op["from"]), os.path.join(base, op["to"]))
    elif kind == "copytree":
        shutil.copytree(os.path.join(base, op["from"]), os.path.join(base, op["to"]))
    else:
        raise AssertionError("unknown op %r" % kind)
    return None


@check("the good wave passes, and its summary names each folder, kind and file")
def _():
    tmp = tempfile.mkdtemp(prefix="cor_good_")
    try:
        drops, root = stage(tmp)
        out = os.path.join(tmp, "summary.json")
        code, text = run(drops, "w0", root, "--summary", out)
        assert code == 0, text
        s = json.load(open(out))
        got = [(f["folder"], f["kind"], f["files"], f["rows"], f["hard_stops"]) for f in s["folders"]]
        assert got == [("grok_alpha_college", "all", ["read_20261130120501_p1of1.json"], 3, 1),
                       ("grok_columbia", "objective", ["read_20261130120502_p1of1.json"], 1, 0)], got
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


@check("the good wave passes when the drops repo is checked out whole (<drops>/drops/<wave>)")
def _():
    tmp = tempfile.mkdtemp(prefix="cor_nested_")
    try:
        drops, root = stage(tmp, nested=True)
        code, text = run(drops, "w0", root)
        assert code == 0, text
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


@check("a load run's rerun passes: the wave's own files, copied into kb/course_outcomes/grok_<slug>/, are no duplicate")
def _():
    tmp = tempfile.mkdtemp(prefix="cor_rerun_")
    try:
        drops, root = stage(tmp)
        for folder in glob.glob(os.path.join(drops, "w0", "grok_*")):
            shutil.copytree(folder, os.path.join(root, "kb", "course_outcomes", os.path.basename(folder)))
        code, text = run(drops, "w0", root)
        assert code == 0, text
        # A later wave's file for the same college under another run is a duplicate.
        src = os.path.join(root, "kb", "course_outcomes", "grok_alpha_college", "read_20261130120501_p1of1.json")
        os.rename(src, src.replace("20261130120501", "20261129090001"))
        code, text = run(drops, "w0", root)
        assert code == 1 and "alpha_college BIO 2 is already filed with SLOs" in text, text
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


@check("the dry-run counts come from the loader's rows_from: rows by kind, skips by reason, bands, objectives share, "
       "top flags")
def _():
    tmp = tempfile.mkdtemp(prefix="cor_counts_")
    try:
        drops, root = stage(tmp)
        out = os.path.join(tmp, "counts.md")
        code, text = run(drops, "w0", root, "--counts", out)
        assert code == 0, text
        md = open(out).read()
        assert ("| Alpha College (`alpha_college`) | all | objective 2, slo 1 | 0 | the outline answered 200 and the reader parsed "
                "no SLO (shape none); its 1 objective(s) load as their own row: 1; "
                "the outline prints no SLOs and no objectives: 1 | 2 / 0 / 1 | 1 of 1 (100%) | no_code_match 1, missing_slos 1 |") in md, md
        assert ("| Columbia College (`columbia`) | objective | objective 1 | 0 | the outline answered 200 and the reader "
                "parsed no SLO (shape none); its 2 objective(s) load as their own row: 1 | "
                "1 / 0 / 0 | no SLO pages | missing_slos 1, objectives_hidden_in_template 1 |") in md, md
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


@check("a decimal course is a course of its own: a filed KFIT 11 never refuses a drop's KFIT 1.1 as already filed (S880)")
def _():
    assert intake.code_key("KFIT 1.1") == intake.code_key("kfit1.1") == "KFIT1.1", intake.code_key("KFIT 1.1")
    assert intake.code_key("KFIT 1.1") != intake.code_key("KFIT 11")
    assert intake.code_key("ACCTG 200.") == intake.code_key("ACCTG-200") == "ACCTG200", intake.code_key("ACCTG 200.")
    tmp = tempfile.mkdtemp(prefix="cor_decimal_")
    try:
        drops, root = stage(tmp)
        # The college's filed read holds BIO 11 with SLOs, and its records name BIO 1.1; the drop's BIO 2 row becomes
        # BIO 1.1. With the point dropped, the two read as one course and the wave was refused.
        for folder in glob.glob(os.path.join(drops, "w0", "grok_alpha_college")):
            shutil.copytree(folder, os.path.join(root, "kb", "course_outcomes", os.path.basename(folder)))
        filed = os.path.join(root, "kb", "course_outcomes", "grok_alpha_college", "read_20261130120501_p1of1.json")
        doc = json.load(open(filed))
        for r in doc["rows"]:
            r["code"] = "BIO 11" if r["code"] == "BIO 2" else "ZZZ %s" % r["code"].split()[-1]
        json.dump(doc, open(filed.replace("20261130120501", "20261129090001"), "w"), indent=1)
        os.remove(filed)
        drop = os.path.join(drops, "w0", "grok_alpha_college", "read_20261130120501_p1of1.json")
        doc = json.load(open(drop))
        for r in doc["rows"]:
            r["code"] = "BIO 1.1" if r["code"] == "BIO 2" else r["code"]
        json.dump(doc, open(drop, "w"), indent=1)
        code, text = run(drops, "w0", root)
        assert "already filed" not in text, text
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


REFUSALS = sorted(glob.glob(os.path.join(FIX, "refusals", "*.json")))


@check("every refusal fixture is refused with its own reason, naming the file (and the row, for a row check)")
def _():
    assert len(REFUSALS) >= 40, len(REFUSALS)
    bad = []
    for path in REFUSALS:
        fx = json.load(open(path))
        tmp = tempfile.mkdtemp(prefix="cor_refuse_")
        try:
            drops, root = stage(tmp)
            wave = "w0"
            for op in fx["ops"]:
                wave = apply(op, os.path.join(drops, "w0"), root) or wave
            code, text = run(drops, wave, root)
            if code != 1 or fx["expect"] not in text or "REFUSED" not in text:
                bad.append((os.path.basename(path), code, text[-300:]))
            elif any("rows" in op.get("path", [])[:1] for op in fx["ops"] if not op.get("root")):
                line = next(l for l in text.splitlines() if fx["expect"] in l)
                if " row " not in line:
                    bad.append((os.path.basename(path), "no row named", line))
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    assert not bad, bad


@check("each refusal fixture expects a different reason")
def _():
    expects = [json.load(open(p))["expect"] for p in REFUSALS]
    assert len(set(expects)) == len(expects), sorted(e for e in expects if expects.count(e) > 1)


@check("the four hard stops are the words kb/_laccd_elumen_read.py files, and only those four")
def _():
    src = open(os.path.join(ROOT, "kb", "_laccd_elumen_read.py"), encoding="utf-8").read()
    assert len(intake.HARD_STOPS) == 4
    for stop in intake.HARD_STOPS:
        assert '"%s"' % stop in src, stop


@check("the intake's fingerprint is the loader's")
def _():
    lspec = importlib.util.spec_from_file_location("col", os.path.join(ROOT, "kb", "_course_outcomes_load.py"))
    load = importlib.util.module_from_spec(lspec)
    lspec.loader.exec_module(load)
    for items in (["a"], ["Analyze a balance sheet.", "Écrire un essai."]):
        assert intake.fingerprint(items) == load.fingerprint(items)


@check("objectives_hidden_in_template stays out of every read the tracker filed itself")
def _():
    ref = intake.Refusals()
    intake.filed_index(ROOT, {}, ref)
    assert not ref, ref.lines[:5]


def main():
    failed = 0
    for i, (name, fn) in enumerate(checks, 1):
        try:
            fn()
            print("  ok   %d %s" % (i, name))
        except AssertionError as e:
            failed += 1
            print("  FAIL %d %s\n       %s" % (i, name, str(e)[:600]))
        except Exception as e:  # noqa: BLE001
            failed += 1
            print("  FAIL %d %s\n       %s: %s" % (i, name, type(e).__name__, str(e)[:600]))
    print("\ncor_drop_intake_test.py: %d/%d checks passed" % (len(checks) - failed, len(checks)))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
