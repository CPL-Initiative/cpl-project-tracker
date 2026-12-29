#!/usr/bin/env python3
"""COR drop intake: the check a COR collection wave passes before its reads enter kb/course_outcomes (S758).

Sam, 2026-11-30 (afternoon note, Part 1, Build 1): the Grok bots read course outlines of record and file them in the
private repo CPL-Initiative/cor-collection-drops as drops/<wave>/grok_<slug>/read_<run>_p<i>of<n>.json, the shape
kb/_course_outcomes_load.py already reads, with drops/<wave>/manifest.json naming each folder as
{slug, kind: all|objective, bot, rows, hard_stops}. This script checks a wave before the wave workflow
(.github/workflows/cor-wave-intake.yml) copies it into the tracker. It exits nonzero, naming the file and the row,
when any of these fails:

  1. The manifest and the folders agree: every folder is listed once, every listed folder exists, and each folder's
     row and hard-stop counts are the manifest's. Every folder is grok_<slug>, and every slug has loaded program
     records (kb/program_requirements_college/<slug>/records).
  2. Every head key is present, run is digits and agrees with the file name, part and of are whole numbers that
     agree with it, the read is whole (parts 1..of, complete), slugs is the folder's one slug as a string, and each
     file is under 4 MB.
  3. Every row has report, objectives and confidence (and the other keys of the drop format, nothing more: no
     description or page text); both fingerprints recompute with the loader's own md5; why_none is null or one of
     the four hard stops (and a hard stop scores 0); named_by is [slug].
  4. Duplicate guard: a kind=all folder files no (slug, code) another kb/course_outcomes/*/ read already filed with
     SLOs; a kind=objective folder none already filed with objectives.
  5. The flag objectives_hidden_in_template appears only in grok_ folders, and only for Columbia and Contra Costa
     (Sam, 11:59 AM PT); no other read in kb/course_outcomes carries it.

Bar and flag, never a gate on content: a row at confidence 30 passes with its flags. The checks above are format,
identity and duplicate checks only.

Usage:
  python3 scripts/cor_drop_intake.py <drops dir> <wave> [--summary out.json] [--counts out.md] [--root REPO]

<drops dir>/<wave>/ is the wave, or <drops dir>/drops/<wave>/ when the drops repo is checked out whole. --summary
files the folders the workflow copies and loads; --counts files the dry-run counts per college for the PR body,
taken from the loader's own rows_from (rows by kind, skipped by reason, confidence bands, the top 5 flags), with each
college's objectives share (outlines printing SLOs that print objectives too), reported and never a gate.
"""
from __future__ import annotations

import argparse
import glob
import hashlib
import importlib.util
import json
import os
import re
import sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILE_CAP = 4 * 1024 * 1024
FOLDER = re.compile(r"^grok_([a-z0-9][a-z0-9_]*)$")
READ_FILE = re.compile(r"^read_(\d+)_p(\d+)of(\d+)\.json$")
KINDS = ("all", "objective")
MANIFEST_KEYS = ("slug", "kind", "bot", "rows", "hard_stops")
HEAD_KEYS = ("run", "part", "of", "slugs", "complete", "system", "source_kind", "collects", "host", "wanted",
             "slice", "at", "read_by", "rows")
# The drop format's row keys (afternoon note, CHECK THIS FIRST 1). A row holds these and nothing else: no
# description, no page text, no person.
ROW_KEYS = ("code", "title", "control_number", "report", "status", "shape", "heading", "lead", "maps_to", "outcomes",
            "fingerprint", "objectives", "objectives_heading", "objectives_lead", "objectives_fingerprint",
            "named_by", "confidence", "flags", "why_none", "match", "coci_title")
# A key no head may carry: the drop holds no description or page text.
HEAD_FORBIDDEN = re.compile(r"^(description|text|page|page_text|html|body|chars)$", re.I)
SHAPES = ("list", "paragraph", "none")
# The four hard stops, word for word as kb/_laccd_elumen_read.py files them (row_of; tests/cor_drop_intake_test.py
# pins each against that file): an empty record, the wrong document, no SLOs and no objectives, no college.
HARD_STOPS = (
    "empty record: no outline in fullCourseInfo",
    "wrong document: no course",
    "the outline prints no SLOs and no objectives",
    "the tenant names no district college",
)
HIDDEN_FLAG = "objectives_hidden_in_template"
HIDDEN_SLUGS = ("columbia", "contra_costa")


def fingerprint(items: list) -> str:
    """The loader's own fingerprint (kb/_course_outcomes_load.py fingerprint)."""
    return hashlib.md5(json.dumps(items, ensure_ascii=False).encode()).hexdigest()


def code_key(code) -> str:
    """One spelling per course, the decimal point inside its number kept: KFIT 1.1 and KFIT 11 are two courses, and with
    the point dropped the duplicate guard read a filed KFIT 11 as KFIT 1.1's (S880)."""
    return re.sub(r"[^A-Z0-9.]|(?<!\d)\.|\.(?!\d)", "", str(code or "").upper())


class Refusals:
    def __init__(self):
        self.lines: list[str] = []

    def add(self, where: str, why: str, row: int | None = None, code=None):
        at = where if row is None else "%s row %d (%s)" % (where, row, code if code else "no code")
        self.lines.append("%s: %s" % (at, why))

    def __bool__(self):
        return bool(self.lines)


def wave_dir_of(drops: str, wave: str) -> str | None:
    for cand in (os.path.join(drops, wave), os.path.join(drops, "drops", wave)):
        if os.path.isdir(cand):
            return cand
    return None


def manifest_of(wave_dir: str, ref: Refusals) -> list[dict]:
    path = os.path.join(wave_dir, "manifest.json")
    if not os.path.isfile(path):
        ref.add("manifest.json", "the wave has no manifest")
        return []
    try:
        doc = json.load(open(path, encoding="utf-8"))
    except ValueError as exc:
        ref.add("manifest.json", "not JSON (%s)" % str(exc)[:120])
        return []
    entries = doc.get("folders") if isinstance(doc, dict) else doc
    if not isinstance(entries, list) or not entries:
        ref.add("manifest.json", "lists no folders (a list, or {\"folders\": [...]})")
        return []
    out, seen = [], set()
    for i, e in enumerate(entries, 1):
        where = "manifest.json entry %d" % i
        if not isinstance(e, dict):
            ref.add(where, "not an object")
            continue
        missing = [k for k in MANIFEST_KEYS if k not in e]
        if missing:
            ref.add(where, "missing %s" % ", ".join(missing))
            continue
        if e["kind"] not in KINDS:
            ref.add(where, "kind %r is neither all nor objective" % (e["kind"],))
            continue
        if not isinstance(e["slug"], str) or not FOLDER.match("grok_" + e["slug"]):
            ref.add(where, "slug %r is no college slug" % (e["slug"],))
            continue
        if e["slug"] in seen:
            ref.add(where, "slug %s is listed twice" % e["slug"])
            continue
        if not (isinstance(e["rows"], int) and isinstance(e["hard_stops"], int)):
            ref.add(where, "rows and hard_stops are not whole numbers")
            continue
        seen.add(e["slug"])
        out.append(e)
    return out


def check_folders(wave_dir: str, manifest: list[dict], root: str, ref: Refusals) -> list[str]:
    """The folder names on disk; refuses a stray entry, a folder not listed, a listed folder that is missing, and a
    slug with no loaded program records."""
    listed = {"grok_" + e["slug"] for e in manifest}
    on_disk = []
    for name in sorted(os.listdir(wave_dir)):
        if name == "manifest.json" or name.startswith("."):
            continue
        path = os.path.join(wave_dir, name)
        if not os.path.isdir(path) or not FOLDER.match(name):
            ref.add(name, "not a grok_<slug> folder (a wave holds manifest.json and grok_<slug>/ folders only)")
            continue
        on_disk.append(name)
        if name not in listed:
            ref.add(name, "the manifest does not list this folder")
    for name in sorted(listed - set(on_disk)):
        ref.add(name, "the manifest lists this folder and the wave does not hold it")
    for e in manifest:
        records = os.path.join(root, "kb", "program_requirements_college", e["slug"], "records")
        if not glob.glob(os.path.join(records, "*.json")):
            ref.add("grok_" + e["slug"], "no loaded program records name this college "
                                         "(kb/program_requirements_college/%s/records)" % e["slug"])
    return on_disk


def check_row(where: str, i: int, r, slug: str, ref: Refusals) -> None:
    if not isinstance(r, dict):
        ref.add(where, "the row is not an object", i)
        return
    code = r.get("code")
    for k in ("report", "objectives", "confidence"):
        if k not in r:
            ref.add(where, "no %s" % k, i, code)
    missing = [k for k in ROW_KEYS if k not in r and k not in ("report", "objectives", "confidence")]
    if missing:
        ref.add(where, "missing %s" % ", ".join(missing), i, code)
    extra = sorted(set(r) - set(ROW_KEYS))
    if extra:
        ref.add(where, "keys the drop format does not name (no description or page text): %s" % ", ".join(extra),
                i, code)
    if not isinstance(code, str) or not code.strip():
        ref.add(where, "no course code", i, code)
    if "report" in r and (not isinstance(r["report"], str) or not r["report"].strip()):
        ref.add(where, "report is empty (the outline's address is the row's source)", i, code)
    if "status" in r and (not isinstance(r["status"], int) or isinstance(r["status"], bool)):
        ref.add(where, "status %r is not a whole number (the loader reads 200)" % (r["status"],), i, code)
    conf = r.get("confidence")
    if "confidence" in r and (not isinstance(conf, int) or isinstance(conf, bool) or not 0 <= conf <= 100):
        ref.add(where, "confidence %r is not a whole number 0-100" % (conf,), i, code)
    flags = r.get("flags")
    if "flags" in r and (not isinstance(flags, list) or not all(isinstance(f, str) for f in flags)):
        ref.add(where, "flags is not a list of words", i, code)
    if r.get("named_by") != [slug]:
        ref.add(where, "named_by is %r, not [%r]" % (r.get("named_by"), slug), i, code)
    why = r.get("why_none")
    if why is not None and why not in HARD_STOPS:
        ref.add(where, "why_none %r is none of the four hard stops" % (why,), i, code)
    if why is not None and why in HARD_STOPS and conf != 0:
        ref.add(where, "a hard stop scores confidence 0, not %r" % (conf,), i, code)
    for items_key, fp_key in (("outcomes", "fingerprint"), ("objectives", "objectives_fingerprint")):
        items = r.get(items_key)
        if items_key not in r:
            continue
        if not isinstance(items, list) or not all(isinstance(x, str) for x in items):
            ref.add(where, "%s is not a list of text" % items_key, i, code)
            continue
        want = fingerprint(items) if items else None
        if r.get(fp_key) != want:
            ref.add(where, "%s does not recompute from %s (md5 of json.dumps, ensure_ascii=False)"
                    % (fp_key, items_key), i, code)
    if "shape" in r:
        if r["shape"] not in SHAPES:
            ref.add(where, "shape %r is not list, paragraph or none" % (r["shape"],), i, code)
        elif (r["shape"] == "none") != (not r.get("outcomes")):
            ref.add(where, "shape %s disagrees with its %d SLOs" % (r["shape"], len(r.get("outcomes") or [])), i, code)
    if isinstance(flags, list) and HIDDEN_FLAG in flags and slug not in HIDDEN_SLUGS:
        ref.add(where, "%s is allowed only at %s" % (HIDDEN_FLAG, " and ".join(HIDDEN_SLUGS)), i, code)


def check_folder(wave_dir: str, entry: dict, ref: Refusals) -> dict:
    """Reads one folder; returns {files, rows (list of row dicts), hard_stops}."""
    slug, name = entry["slug"], "grok_" + entry["slug"]
    folder = os.path.join(wave_dir, name)
    out = {"files": [], "rows": [], "hard_stops": 0}
    names = sorted(os.listdir(folder))
    runs: dict[str, dict] = {}
    for fn in names:
        where = "%s/%s" % (name, fn)
        path = os.path.join(folder, fn)
        m = READ_FILE.match(fn)
        if not m or not os.path.isfile(path):
            ref.add(where, "not a read file (read_<run>_p<i>of<n>.json)")
            continue
        size = os.path.getsize(path)
        if size >= FILE_CAP:
            ref.add(where, "%d bytes: each file stays under 4 MB" % size)
            continue
        try:
            d = json.load(open(path, encoding="utf-8"))
        except ValueError as exc:
            ref.add(where, "not JSON (%s)" % str(exc)[:120])
            continue
        if not isinstance(d, dict):
            ref.add(where, "the file is not an object")
            continue
        missing = [k for k in HEAD_KEYS if k not in d]
        if missing:
            ref.add(where, "head key missing: %s" % ", ".join(missing))
            continue
        bad = [k for k in d if HEAD_FORBIDDEN.match(k)]
        if bad:
            ref.add(where, "head holds %s (no description or page text in a drop)" % ", ".join(bad))
        run = d["run"]
        if not re.fullmatch(r"\d+", str(run)) or isinstance(run, bool):
            ref.add(where, "run %r is not digits (read_files does int(run))" % (run,))
            continue
        if str(run) != m.group(1):
            ref.add(where, "run %s disagrees with the file name's %s" % (run, m.group(1)))
        for k, want in (("part", int(m.group(2))), ("of", int(m.group(3)))):
            if not isinstance(d[k], int) or isinstance(d[k], bool) or d[k] != want:
                ref.add(where, "%s %r disagrees with the file name's %d" % (k, d[k], want))
        if d["complete"] is not True:
            ref.add(where, "complete is %r: the loader skips an unfinished read" % (d["complete"],))
        if d["slugs"] != slug:
            ref.add(where, "slugs is %r, not the folder's one slug %r as a string" % (d["slugs"], slug))
        if d["source_kind"] != "course_outline":
            ref.add(where, "source_kind %r is not course_outline" % (d["source_kind"],))
        if d["collects"] != ["slo", "objective"]:
            ref.add(where, "collects %r is not [\"slo\", \"objective\"]" % (d["collects"],))
        if not isinstance(d["system"], str) or not d["system"]:
            ref.add(where, "system is empty")
        if not isinstance(d["rows"], list):
            ref.add(where, "rows is not a list")
            continue
        r_ = runs.setdefault(str(run), {"of": set(), "parts": set()})
        r_["of"].add(int(m.group(3)))
        r_["parts"].add(int(m.group(2)))
        for i, r in enumerate(d["rows"], 1):
            check_row(where, i, r, slug, ref)
            if isinstance(r, dict):
                out["rows"].append((where, i, r))
                if r.get("why_none"):
                    out["hard_stops"] += 1
        out["files"].append(fn)
    for run, info in sorted(runs.items()):
        ofs = info["of"]
        if len(ofs) != 1 or info["parts"] != set(range(1, next(iter(ofs)) + 1)):
            ref.add(name, "read %s is not whole: parts %s of %s" % (run, sorted(info["parts"]), sorted(ofs)))
    if not out["files"] and not any(l.startswith(name + "/") for l in ref.lines):
        ref.add(name, "the folder holds no read file")
    if len(out["rows"]) != entry["rows"]:
        ref.add(name, "holds %d rows; the manifest says %d" % (len(out["rows"]), entry["rows"]))
    if out["hard_stops"] != entry["hard_stops"]:
        ref.add(name, "holds %d hard stops; the manifest says %d" % (out["hard_stops"], entry["hard_stops"]))
    return out


def filed_reads(root: str):
    """(host, file name, doc) for every complete read filed in kb/course_outcomes/*/, never_load and trials left
    out."""
    out_dir = os.path.join(root, "kb", "course_outcomes")
    queue = os.path.join(out_dir, "queue.json")
    void = set()
    if os.path.exists(queue):
        void = {str(k) for k in (json.load(open(queue)).get("never_load") or {})}
    for path in sorted(glob.glob(os.path.join(out_dir, "*", "read_*_p*of*.json"))):
        host = os.path.basename(os.path.dirname(path))
        if host.startswith("trial_"):
            continue
        d = json.load(open(path, encoding="utf-8"))
        if not d.get("complete") or str(d.get("run")) in void:
            continue
        yield host, os.path.basename(path), d


def has_slos(r: dict) -> bool:
    return bool(r.get("outcomes")) or any(g.get("outcomes") for g in r.get("groups") or [])


def filed_index(root: str, own: dict[str, set], ref: Refusals):
    """{slug: {code_key: {"slo", "objective"}}} from every filed read but the drop's own files (a load run reruns
    this check after the wave's files are copied into kb/course_outcomes/grok_<slug>/). Also refuses a non-grok_
    read that carries objectives_hidden_in_template."""
    idx: dict[str, dict[str, set]] = {}
    for host, fn, d in filed_reads(root):
        if fn in own.get(host, set()):
            continue
        for i, r in enumerate(d.get("rows") or [], 1):
            if not isinstance(r, dict):
                continue
            if not host.startswith("grok_") and HIDDEN_FLAG in (r.get("flags") or []):
                ref.add("kb/course_outcomes/%s/%s" % (host, fn), "%s outside a grok_ folder: the tracker's own "
                        "reader never reads a commented-out section" % HIDDEN_FLAG, i, r.get("code"))
            kinds = set()
            if has_slos(r):
                kinds.add("slo")
            if r.get("objectives"):
                kinds.add("objective")
            if not kinds:
                continue
            named = r.get("named_by") or []
            for s in (named if isinstance(named, list) else str(named).split(",")):
                idx.setdefault(s, {}).setdefault(code_key(r.get("code")), set()).update(kinds)
    return idx


def check_duplicates(manifest: list[dict], folders: dict, idx: dict, ref: Refusals) -> None:
    for e in manifest:
        got = folders.get(e["slug"])
        if not got:
            continue
        want = "slo" if e["kind"] == "all" else "objective"
        filed = idx.get(e["slug"]) or {}
        for where, i, r in got["rows"]:
            if r.get("why_none"):
                continue  # a hard stop loads nothing
            if want == "objective" and not r.get("objectives"):
                continue
            if want in filed.get(code_key(r.get("code")), set()):
                ref.add(where, "%s %s is already filed with %s in another kb/course_outcomes read (a kind=%s "
                        "folder)" % (e["slug"], r.get("code"), "SLOs" if want == "slo" else "objectives",
                                     e["kind"]), i, r.get("code"))


def _loader(root: str):
    """The tracker's own loader, reading program records under root (the tests' made-up root holds records only)."""
    spec = importlib.util.spec_from_file_location("course_outcomes_load_intake",
                                                  os.path.join(ROOT, "kb", "_course_outcomes_load.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    mod.RECORDS = os.path.join(root, "kb", "program_requirements_college")
    return mod


def band(conf) -> str:
    if not isinstance(conf, int):
        return "none"
    return "80+" if conf >= 80 else ("50-79" if conf >= 50 else "under 50")


def counts_of(root: str, wave_dir: str, manifest: list[dict]) -> list[dict]:
    """The dry-run counts per college, from the loader's own rows_from and only_kind (what a load would post)."""
    load = _loader(root)
    out = []
    for e in manifest:
        host = "grok_" + e["slug"]
        paths = sorted(glob.glob(os.path.join(wave_dir, host, "read_*_p*of*.json")))
        rows, skipped = load.rows_from(paths, host)
        rows, held = load.only_kind(rows, e["kind"])
        flags = Counter(f for r in rows for f in r.get("flags") or [])
        # The objectives share: of the outlines that print SLOs, how many print objectives too. Reported, never a
        # gate (the standing test's objectives GUARDs skip grok_ hosts; COBIx on #4013, item 2).
        filed = [r for p in paths for r in json.load(open(p, encoding="utf-8"))["rows"]
                 if isinstance(r, dict) and not r.get("why_none") and r.get("outcomes")]
        out.append({
            "slug": e["slug"], "kind": e["kind"], "bot": e["bot"], "college": rows[0]["college"] if rows else None,
            "rows": dict(Counter(r["kind"] for r in rows)), "held_back": held,
            "skipped": dict(Counter(s.get("why") or "no SLOs printed (shape %s)" % s.get("shape") for s in skipped)),
            "bands": {b: sum(1 for r in rows if band(r.get("confidence")) == b) for b in ("80+", "50-79", "under 50")},
            "top_flags": flags.most_common(5),
            "objectives_share": [sum(1 for r in filed if r.get("objectives")), len(filed)],
        })
    return out


def counts_md(wave: str, counts: list[dict]) -> str:
    lines = ["| College | Kind | Rows by kind | Held back | Skipped by reason | 80+ / 50-79 / under 50 | "
             "Objectives on SLO pages | Top 5 flags |",
             "|---|---|---|---|---|---|---|---|"]
    for c in counts:
        got, of = c["objectives_share"]
        lines.append("| %s (`%s`) | %s | %s | %d | %s | %d / %d / %d | %s | %s |" % (
            c["college"] or c["slug"], c["slug"], c["kind"],
            ", ".join("%s %d" % kv for kv in sorted(c["rows"].items())) or "none", c["held_back"],
            "; ".join("%s: %d" % kv for kv in sorted(c["skipped"].items())) or "none",
            c["bands"]["80+"], c["bands"]["50-79"], c["bands"]["under 50"],
            ("%d of %d (%d%%)" % (got, of, round(100 * got / of))) if of else "no SLO pages",
            ", ".join("%s %d" % kv for kv in c["top_flags"]) or "none"))
    return "Dry-run counts for wave %s, per college (the loader's rows_from):\n\n%s\n" % (wave, "\n".join(lines))


def intake(drops: str, wave: str, root: str = ROOT) -> tuple[Refusals, dict]:
    ref = Refusals()
    summary = {"wave": wave, "wave_dir": None, "folders": []}
    if not re.fullmatch(r"w[0-9]+[a-z]?", wave):
        ref.add(wave, "a wave is named w<n> or w<n><letter> (w0, w1, w3a)")
        return ref, summary
    wave_dir = wave_dir_of(drops, wave)
    if not wave_dir:
        ref.add(wave, "no wave folder at %s/%s or %s/drops/%s" % (drops, wave, drops, wave))
        return ref, summary
    summary["wave_dir"] = wave_dir
    manifest = manifest_of(wave_dir, ref)
    check_folders(wave_dir, manifest, root, ref)
    folders = {}
    for e in manifest:
        if os.path.isdir(os.path.join(wave_dir, "grok_" + e["slug"])):
            folders[e["slug"]] = check_folder(wave_dir, e, ref)
    own = {"grok_" + s: set(f["files"]) for s, f in folders.items()}
    check_duplicates(manifest, folders, filed_index(root, own, ref), ref)
    summary["folders"] = [{"slug": e["slug"], "kind": e["kind"], "bot": e["bot"], "folder": "grok_" + e["slug"],
                           "files": folders.get(e["slug"], {}).get("files", []),
                           "rows": e["rows"], "hard_stops": e["hard_stops"]} for e in manifest]
    return ref, summary


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("drops", help="the drops checkout (holding <wave>/ or drops/<wave>/)")
    ap.add_argument("wave", help="the wave, e.g. w0, w1, w3a")
    ap.add_argument("--summary", help="file the folders, kinds and files as JSON here")
    ap.add_argument("--counts", help="file the dry-run counts per college as markdown here")
    ap.add_argument("--root", default=ROOT, help=argparse.SUPPRESS)
    a = ap.parse_args(argv)
    ref, summary = intake(a.drops, a.wave, a.root)
    if ref:
        for line in ref.lines[:300]:
            print("REFUSED " + line)
        if len(ref.lines) > 300:
            print("... and %d more" % (len(ref.lines) - 300))
        print("cor_drop_intake: wave %s refused (%d finding(s)); nothing copied" % (a.wave, len(ref.lines)))
        return 1
    if a.summary:
        with open(a.summary, "w") as f:
            json.dump(summary, f, indent=1)
            f.write("\n")
    if a.counts:
        with open(a.counts, "w") as f:
            f.write(counts_md(a.wave, counts_of(a.root, summary["wave_dir"], [
                {"slug": x["slug"], "kind": x["kind"], "bot": x["bot"]} for x in summary["folders"]])))
    print("cor_drop_intake: wave %s passed: %d folder(s), %d row(s), %d hard stop(s)" % (
        a.wave, len(summary["folders"]), sum(x["rows"] for x in summary["folders"]),
        sum(x["hard_stops"] for x in summary["folders"])))
    return 0


if __name__ == "__main__":
    sys.exit(main())
