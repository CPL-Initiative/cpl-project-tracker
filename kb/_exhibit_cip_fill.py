#!/usr/bin/env python3
"""Store the common exhibit CIP sectors the Exhibits production filing proposes (note 3 of 3).

Sam approved the Exhibits production filing on 2026-12-04 at 5:03 PM PT in the Exhibits chat ("give this to cobix to
put in production... let's get these curation booked"). Note 1 (the common titles) is applied; this is note 3, the
CIP file: kb/reference/exhibits_production_2026-12-04/cip_top.csv, one row per common exhibit, keyed by its final
common title (group_id is a workbook label only).

WHAT IS WRITTEN. Only the rows whose cip_source reads "Exhibits 80+" (the Exhibits proposal at 80 or above; every
one reads 83). Each writes two kb_curation rows on _CREDENTIAL_REVIEW::<final common title>, beside subj_override:
  cip_override   the two-digit CIP sector code(s), joined by "; "
  cip_source     "Exhibits proposal at 80+ (83), Exhibits production filing Dec 4, 2026"
The Exhibits List's CIP column reads cip_override first, then the sector kb/exhibits_adoption.json derives from TOP.

WHAT IS NEVER WRITTEN. An "existing" CIP (the file restates what main already derives); any TOP (this filing writes no
TOP, and TOP is never a gate: docs/kb-notes/methodology-top-is-a-last-in-line-signal.md); a title holding " | " (two
titles in one cell); a title that sits in more than one group with a different CIP or TOP; a title that is not a
credential key in the reference (the List would never read it); a code that is not a CIP sector; a title main
already derives a sector for (no CIP is overwritten); a title that already carries a stored cip_override or
cip_source, whoever set it. Every skip is counted and printed with its reason.

RULE 10, ENFORCED HERE. A fresh live read of every cip_override and cip_source row at write time (Range-paginated);
the receipt, with the before-image of every key it will write, lands under kb/exhibit_cip_out/saved/ BEFORE the
INSERT; INSERT-only with duplicates ignored (the key is course_id, field) under one cohort, exhibit-cip-s776@bot;
`--undo` deletes the cohort's rows in one DELETE and writes its own receipt.

RUN IT ON A RUNNER (Supabase is egress-blocked from the agent sandbox): the cip_fill input of cer-procedures.yml,
off on the nightly schedule, preview by default on a dispatch.

    python3 kb/_exhibit_cip_fill.py                  # the plan from the committed file, no network
    python3 kb/_exhibit_cip_fill.py --compare        # the "existing" rows against main's derived sector, no writes
    python3 kb/_exhibit_cip_fill.py --save preview   # the plan against a fresh read, nothing written
    python3 kb/_exhibit_cip_fill.py --save on        # write the rows
    python3 kb/_exhibit_cip_fill.py --undo           # take the cohort's rows back
"""
from __future__ import annotations

import argparse
import csv
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter, defaultdict
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CSV_PATH = os.path.join(HERE, "reference", "exhibits_production_2026-12-04", "cip_top.csv")
OUT_DIR = os.path.join(HERE, "exhibit_cip_out")
SUPABASE_URL = os.environ.get("SUPABASE_URL", "https://hvuwhnbuahrtptokpqfh.supabase.co").rstrip("/")

KEY_PREFIX = "_CREDENTIAL_REVIEW::"
FIELD_CIP = "cip_override"
FIELD_SOURCE = "cip_source"
FIELDS = (FIELD_CIP, FIELD_SOURCE)
COHORT = "exhibit-cip-s776@bot"
WRITE_SOURCE = "Exhibits 80+"
SOURCE_WORDS = "Exhibits proposal at 80+ (83), Exhibits production filing Dec 4, 2026"
PAGE = 1000
ATTEMPTS = 5
TRANSIENT_HTTP = {429, 500, 502, 503, 504}
RULING = ("Sam Lee approved the Exhibits production filing on 2026-12-04 at 5:03 PM PT in the Exhibits chat: \"give "
          "this to cobix to put in production... let's get these curation booked\". Note 3 of 3, the common exhibit "
          "CIP assignments (cip_top.csv, 2,648 rows): only the 19 rows the Exhibits proposal set at 80+ are new; no "
          "TOP is part of the filing.")


# ── reading the committed files ─────────────────────────────────────────────

def read_rows(path=CSV_PATH):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def read_js_object(path):
    text = open(path, encoding="utf-8").read()
    start = text.index("{")
    return json.loads(text.rstrip().rstrip(";").rstrip()[start:])


def load_inputs(root=ROOT):
    adoption = json.load(open(os.path.join(root, "kb", "exhibits_adoption.json"), encoding="utf-8"))
    ref = read_js_object(os.path.join(root, "credential_reference_data.js"))
    return {
        "rows": read_rows(os.path.join(root, "kb", "reference", "exhibits_production_2026-12-04", "cip_top.csv")),
        "derived": {t: (c or {}).get("s") or "" for t, c in (adoption.get("credentials") or {}).items()},
        "sectors": adoption.get("cip_sectors") or {},
        "titles": {t["ut"] for t in ref.get("unified_titles") or []},
    }


def codes_of(value):
    return [c.strip() for c in (value or "").split(";") if c.strip()]


# ── the plan ────────────────────────────────────────────────────────────────

def conflicting_titles(rows):
    """Titles in more than one group whose groups name a different CIP or TOP."""
    seen = defaultdict(set)
    for r in rows:
        seen[r["title"]].add((";".join(sorted(codes_of(r["cip_code"]))), (r.get("top_code") or "").strip()))
    return {t for t, v in seen.items() if len(v) > 1}


def plan(inp, live=None):
    """The rows to write, every skip with its reason, and the counts. `live` is {title: {field: row}} or None."""
    rows = inp["rows"]
    conflicts = conflicting_titles(rows)
    writes, fills, skips = [], [], []
    before = {}
    for r in rows:
        title, src = r["title"], (r.get("cip_source") or "").strip()
        if src != WRITE_SOURCE:
            skips.append((r["group_id"], title, "existing CIP, never written" if src == "existing"
                          else "no CIP in the file" if not src else "cip_source %r is not the filing's" % src))
            continue
        codes = codes_of(r["cip_code"])
        reason = None
        if " | " in title:
            reason = "two titles in one cell (\" | \")"
        elif title in conflicts:
            reason = "the title sits in more than one group with a different CIP or TOP"
        elif title not in inp["titles"]:
            reason = "not a credential title in the reference"
        elif not codes or any(c not in inp["sectors"] for c in codes):
            reason = "a code that is not a CIP sector"
        elif inp["derived"].get(title):
            reason = "main already derives a CIP sector (%s); never overwritten" % inp["derived"][title]
        elif live is not None and any(f in (live.get(title) or {}) for f in FIELDS):
            reason = "a CIP already stored on the title; never overwritten"
        if reason:
            skips.append((r["group_id"], title, reason))
            continue
        key = KEY_PREFIX + title
        value = "; ".join(codes)
        fills.append({"group_id": r["group_id"], "title": title, "cip": value,
                      "cip_title": r.get("cip_title") or "", "conf": r.get("cip_conf") or ""})
        writes.append({"course_id": key, "field": FIELD_CIP, "value": value, "reviewer_email": COHORT})
        writes.append({"course_id": key, "field": FIELD_SOURCE, "value": SOURCE_WORDS, "reviewer_email": COHORT})
        before[key] = {f: ((live or {}).get(title) or {}).get(f) for f in FIELDS}
    return {"rows": writes, "fills": fills, "skips": skips, "before": before,
            "skip_counts": dict(Counter(s[2] for s in skips))}


def compare(inp):
    """The "existing" rows against the sector main derives today (kb/exhibits_adoption.json); nothing changes.
    match: the derived sector equals the file's code, or is one of its "; "-joined codes."""
    out = {"match": 0, "not_in_adoption": [], "no_derived_sector": [], "differ": []}
    for r in inp["rows"]:
        if (r.get("cip_source") or "").strip() != "existing":
            continue
        t = r["title"]
        if t not in inp["derived"]:
            out["not_in_adoption"].append((r["group_id"], t))
            continue
        s = inp["derived"][t]
        if not s:
            out["no_derived_sector"].append((r["group_id"], t, r["cip_code"]))
        elif s in codes_of(r["cip_code"]):
            out["match"] += 1
        else:
            out["differ"].append((r["group_id"], t, r["cip_code"], s))
    return out


# ── the store ───────────────────────────────────────────────────────────────

def _urlopen(req, timeout):
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read()
    return json.loads(raw) if raw else []


def _write_json(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=1, ensure_ascii=False)
        f.write("\n")


class Curation:
    """kb_curation's _CREDENTIAL_REVIEW:: CIP rows through PostgREST with the runner's service key."""

    FILTER = "in.(%s,%s)" % FIELDS

    def __init__(self, key, url=SUPABASE_URL, transport=_urlopen, sleep=time.sleep):
        self.base = url.rstrip("/") + "/rest/v1/kb_curation"
        self.key = key
        self.transport = transport
        self.sleep = sleep

    def _send(self, method, params, body=None, headers=None):
        qs = urllib.parse.urlencode(params, safe='(),."*:', quote_via=urllib.parse.quote)
        h = {"apikey": self.key, "Authorization": "Bearer " + self.key, "Accept": "application/json"}
        if body is not None:
            h["Content-Type"] = "application/json"
        h.update(headers or {})
        req = urllib.request.Request(self.base + "?" + qs, method=method, headers=h,
                                     data=None if body is None else json.dumps(body).encode())
        for attempt in range(ATTEMPTS):
            try:
                return self.transport(req, 60)
            except urllib.error.HTTPError as exc:
                if exc.code not in TRANSIENT_HTTP or attempt == ATTEMPTS - 1:
                    raise
            except (urllib.error.URLError, OSError):
                if attempt == ATTEMPTS - 1:
                    raise
            self.sleep(2 ** attempt)

    def cips(self):
        """{title: {field: row}} for every live cip_override and cip_source row, page by page (Rule 10b)."""
        out, start = {}, 0
        while True:
            rows = self._send("GET", {"select": "course_id,field,value,reviewer_email,reviewed_at",
                                      "course_id": "like." + KEY_PREFIX + "*", "field": self.FILTER,
                                      "order": "course_id,field"},
                              headers={"Range-Unit": "items", "Range": "%d-%d" % (start, start + PAGE - 1)}) or []
            for r in rows:
                t = (r.get("course_id") or "")[len(KEY_PREFIX):]
                if t:
                    out.setdefault(t, {})[r.get("field")] = r
            if len(rows) < PAGE:
                return out
            start += PAGE

    def insert(self, rows):
        return self._send("POST", {"on_conflict": "course_id,field"}, rows,
                          headers={"Prefer": "resolution=ignore-duplicates,return=representation"}) or []

    def undo(self, cohort=COHORT):
        return self._send("DELETE", {"reviewer_email": "eq." + cohort, "course_id": "like." + KEY_PREFIX + "*",
                                     "field": self.FILTER},
                          headers={"Prefer": "return=representation"}) or []


# ── the run ─────────────────────────────────────────────────────────────────

def _ts(now=None):
    return (now or datetime.now(timezone.utc)).strftime("%Y-%m-%dT%H-%M-%SZ")


def describe(p, mode, out=print):
    out("cip fill: %d common exhibit(s) take a stored CIP sector (%d rows)%s"
        % (len(p["fills"]), len(p["rows"]),
           {"on": "", "preview": " (preview: nothing written)"}.get(mode, " (offline plan, no live read)")))
    for f in p["fills"]:
        out("  %s  %-80s %s" % (f["group_id"], f["title"][:80], f["cip"]))
    for k, v in sorted(p["skip_counts"].items(), key=lambda kv: -kv[1]):
        out("  skipped: %-75s %d" % (k, v))
    for g, t, why in p["skips"]:
        if not why.startswith(("existing CIP", "no CIP")):
            out("  skipped %s %s: %s" % (g, t, why))


def describe_compare(c, out=print):
    out("existing CIP against main's derived sector: %d match, %d not in kb/exhibits_adoption.json, %d with no "
        "derived sector, %d differ (nothing changes)"
        % (c["match"], len(c["not_in_adoption"]), len(c["no_derived_sector"]), len(c["differ"])))
    for g, t, f, s in c["differ"]:
        out("  differ %s %s: file %s, main %s" % (g, t, f, s))


def save(p, cur, run_id="", now=None, out_dir=OUT_DIR, out=print):
    """Write the receipt (with the before-images), then the rows; the receipt is updated with what landed."""
    rows = p["rows"]
    if not rows:
        out("saved: nothing to write")
        return {"inserted": 0, "skipped": 0, "receipt": None}
    ts = _ts(now)
    path = os.path.join(out_dir, "saved", "saved_%s.json" % ts)
    receipt = {"table": "kb_curation", "mode": "save", "at": ts, "run_id": run_id, "ruling": RULING,
               "cohort": COHORT, "fields": list(FIELDS),
               "undo": "python3 kb/_exhibit_cip_fill.py --undo (one DELETE by the cohort and the two fields)",
               "before": p["before"], "fills": p["fills"], "rows": rows, "skip_counts": p["skip_counts"],
               "result": "pending"}
    _write_json(path, receipt)
    got = cur.insert(rows)
    keys = {(g.get("course_id"), g.get("field")) for g in got}
    receipt["inserted"] = [r for r in rows if (r["course_id"], r["field"]) in keys]
    receipt["skipped_as_duplicate"] = [r for r in rows if (r["course_id"], r["field"]) not in keys]
    receipt["result"] = "written"
    receipt["verify_sql"] = ("select json_agg(json_build_object('course_id', course_id, 'field', field, 'value', value) "
                             "order by course_id, field) from public.kb_curation where reviewer_email = '%s';" % COHORT)
    _write_json(path, receipt)
    out("saved: %d row(s) inserted as %s, %d skipped as duplicate; receipt %s"
        % (len(receipt["inserted"]), COHORT, len(receipt["skipped_as_duplicate"]), os.path.relpath(path, ROOT)))
    return {"inserted": len(receipt["inserted"]), "skipped": len(receipt["skipped_as_duplicate"]), "receipt": path}


def undo(cur, now=None, out_dir=OUT_DIR, out=print):
    removed = cur.undo(COHORT)
    ts = _ts(now)
    path = os.path.join(out_dir, "saved", "undo_%s.json" % ts)
    _write_json(path, {"table": "kb_curation", "mode": "undo", "at": ts, "cohort": COHORT, "removed": removed})
    out("undo: %d row(s) removed from kb_curation under %s; receipt %s" % (len(removed), COHORT, os.path.relpath(path, ROOT)))
    return {"removed": len(removed), "receipt": path}


def run(save_mode=None, key=None, cur=None, inp=None, run_id="", now=None, out_dir=OUT_DIR, out=print):
    inp = inp or load_inputs()
    live = None
    if save_mode in ("on", "preview"):
        if cur is None:
            if not key:
                sys.exit("--save needs SUPABASE_SERVICE_KEY (the fresh read and the write go through it).")
            cur = Curation(key)
        live = cur.cips()
    p = plan(inp, live)
    describe(p, save_mode, out)
    res = {"planned": len(p["fills"]), "skips": p["skip_counts"]}
    if save_mode == "on":
        res.update(save(p, cur, run_id=run_id, now=now, out_dir=out_dir, out=out))
    return res


def main(argv=None):
    ap = argparse.ArgumentParser(description="store the Exhibits production filing's new common exhibit CIP sectors")
    ap.add_argument("--save", choices=["on", "preview"], help="on writes the rows; preview reads live and writes nothing")
    ap.add_argument("--undo", action="store_true", help="take the cohort's rows back (one DELETE)")
    ap.add_argument("--compare", action="store_true", help="list the file's existing CIP against main's derived sector")
    ap.add_argument("--run-id", default=os.environ.get("GITHUB_RUN_ID", ""))
    a = ap.parse_args(argv)
    key = (os.environ.get("SUPABASE_SERVICE_KEY") or "").strip()
    if a.undo:
        if not key:
            sys.exit("--undo needs SUPABASE_SERVICE_KEY.")
        undo(Curation(key))
        return 0
    if a.compare:
        describe_compare(compare(load_inputs()))
        return 0
    run(a.save, key=key, run_id=a.run_id)
    return 0


if __name__ == "__main__":
    sys.exit(main())
