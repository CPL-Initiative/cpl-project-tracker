#!/usr/bin/env python3
"""The Exhibits production filing, note 3 of 3: the common exhibit CIP (kb/_exhibit_cip_fill.py). Sam approved the
filing on 2026-12-04 at 5:03 PM PT; only the 19 rows the Exhibits proposal set at 80+ are new, and no TOP is filed.

What has to stay true:
  - the committed CSV holds 2,648 rows, no group_id twice, and 19 rows read "Exhibits 80+";
  - the plan over the committed CSV writes exactly those 19 titles, two rows each (cip_override, cip_source), and
    none for an "existing" CIP, a TOP, or a " | " title; none of the 19 sits in two groups with a different CIP/TOP;
  - a title main already derives a sector for, a title already carrying a stored CIP, a " | " title and a title in
    two groups that disagree are skipped with their reason;
  - only cip_override and cip_source are written, under one cohort; the receipt carries the before-images and is
    written before the INSERT; a second run inserts nothing; --undo removes exactly the cohort's rows;
  - the nightly schedule skips the step (off), a dispatch previews by default, and both fields are mapped in the
    governance surface map.
Run from the repo root: python3 tests/exhibit_cip_fill_test.py
"""
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _exhibit_cip_fill as F  # noqa: E402

fails = []
count = [0]


def check(cond, msg):
    count[0] += 1
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        fails.append(msg)


NINETEEN = {"G0447", "G0580", "G0581", "G0582", "G0758", "G0790", "G2075", "G2182", "G2329", "G2342", "G2380",
            "G2432", "G2496", "G2501", "G2502", "G2503", "G1700", "G2074", "G2079"}

# ── the committed file ──────────────────────────────────────────────────────
rows = F.read_rows()
check(len(rows) == 2648, "the CSV holds 2,648 rows (%d)" % len(rows))
check(len({r["group_id"] for r in rows}) == len(rows), "no group_id appears twice")
new = [r for r in rows if r["cip_source"] == F.WRITE_SOURCE]
check({r["group_id"] for r in new} == NINETEEN and len(new) == 19, "19 rows read \"Exhibits 80+\", the 19 COBIx named")
check(all(r["cip_conf"] == "83" for r in new), "every one of the 19 reads confidence 83")
check(list(rows[0].keys()) == ["group_id", "title", "cip_code", "cip_title", "cip_source", "cip_conf", "top_code",
                               "top_title", "top_source", "top_conf"], "the columns are the filing's ten")
raw = open(F.CSV_PATH, "rb").read()
check(b"\r" not in raw, "the committed CSV has LF line endings")

# ── the plan over the committed files ───────────────────────────────────────
inp = F.load_inputs()
p = F.plan(inp)
titles19 = {r["title"] for r in new}
check({f["group_id"] for f in p["fills"]} == NINETEEN, "the offline plan fills exactly the 19 (%d)" % len(p["fills"]))
check(len(p["rows"]) == 38, "two rows each, 38 in all")
check({r["field"] for r in p["rows"]} == {"cip_override", "cip_source"}, "only cip_override and cip_source are written")
check(all("top" not in r["field"] for r in p["rows"]), "no TOP field is written")
check({r["course_id"] for r in p["rows"]} == {F.KEY_PREFIX + t for t in titles19},
      "each row is keyed _CREDENTIAL_REVIEW::<final common title>")
check(all(" | " not in t for t in titles19), "none of the 19 holds \" | \"")
check(not (titles19 & F.conflicting_titles(rows)), "none of the 19 sits in two groups with a different CIP or TOP")
check(not any(inp["derived"].get(t) for t in titles19), "main derives no sector for any of the 19 (nothing overwritten)")
existing = {r["title"] for r in rows if r["cip_source"] == "existing"} - titles19
check(not ({r["course_id"][len(F.KEY_PREFIX):] for r in p["rows"]} & existing), "no \"existing\" CIP title is written")
by = {r["course_id"]: r["value"] for r in p["rows"] if r["field"] == "cip_override"}
check(by.get(F.KEY_PREFIX + "Strength of Architectural Materials 1") == "04"
      and by.get(F.KEY_PREFIX + "Confined Space Awareness") == "43", "the codes are the file's, as written")
src = {r["value"] for r in p["rows"] if r["field"] == "cip_source"}
check(src == {"Exhibits proposal at 80+ (83), Exhibits production filing Dec 4, 2026"}, "cip_source carries the filing's words")
check(all(r["reviewer_email"] == "exhibit-cip-s776@bot" for r in p["rows"]), "one cohort, exhibit-cip-s776@bot")
check(p["skip_counts"].get("existing CIP, never written") == 2606, "the 2,606 existing rows are counted as skips")

# ── the skips, on a fixture ─────────────────────────────────────────────────


def R(g, t, cip, src=F.WRITE_SOURCE, top=""):
    return {"group_id": g, "title": t, "cip_code": cip, "cip_title": "", "cip_source": src, "cip_conf": "83",
            "top_code": top, "top_title": "", "top_source": "", "top_conf": ""}


FIX = {
    "rows": [R("G1", "Fresh", "46"), R("G2", "Two | Titles", "46"), R("G3", "Split", "46"), R("G4", "Split", "15"),
             R("G5", "Derived", "46"), R("G6", "Kept", "46"), R("G7", "Old", "46", src="existing"),
             R("G8", "Pair", "46; 15"), R("G9", "Ghost", "46"), R("G10", "Odd", "99")],
    "derived": {"Derived": "15", "Old": "46"},
    "sectors": {"15": "Engineering Technologies", "46": "Construction Trades"},
    "titles": {"Fresh", "Two | Titles", "Split", "Derived", "Kept", "Old", "Pair", "Odd"},
}
LIVE_ROW = {"course_id": F.KEY_PREFIX + "Kept", "field": "cip_override", "value": "52", "reviewer_email": "sam@example.org"}
fp = F.plan(FIX, {"Kept": {"cip_override": LIVE_ROW}})
why = {g: w for g, _, w in fp["skips"]}
check([f["title"] for f in fp["fills"]] == ["Fresh", "Pair"], "only Fresh and Pair fill (%s)" % [f["title"] for f in fp["fills"]])
check("\" | \"" in why.get("G2", ""), "a \" | \" title is skipped")
check("more than one group" in why.get("G3", "") and "more than one group" in why.get("G4", ""),
      "a title in two groups with a different CIP is skipped")
check("already derives" in why.get("G5", ""), "a title main already derives a sector for is never overwritten")
check("already stored" in why.get("G6", ""), "a stored CIP, a person's, is never overwritten")
check(why.get("G7", "").startswith("existing CIP"), "an existing CIP is never written")
check("not a credential title" in why.get("G9", ""), "a title the reference does not hold is skipped")
check("not a CIP sector" in why.get("G10", ""), "a code that is not a sector is skipped")
check({r["value"] for r in fp["rows"] if r["course_id"].endswith("Pair") and r["field"] == "cip_override"} == {"46; 15"},
      "two sectors are stored joined by \"; \"")


# ── the store: receipt, insert, undo ────────────────────────────────────────
class FakeStore:
    def __init__(self, rows):
        self.rows = {(r["course_id"], r["field"]): dict(r) for r in rows}
        self.receipt_first = None
        self.receipt_dir = None
        self.deletes = []

    def cips(self):
        out = {}
        for (cid, f), r in self.rows.items():
            if cid.startswith(F.KEY_PREFIX) and f in F.FIELDS:
                out.setdefault(cid[len(F.KEY_PREFIX):], {})[f] = r
        return out

    def insert(self, rows):
        if self.receipt_dir:
            d = os.path.join(self.receipt_dir, "saved")
            self.receipt_first = os.path.isdir(d) and any(n.startswith("saved_") for n in os.listdir(d))
        got = []
        for r in rows:
            k = (r["course_id"], r["field"])
            if k not in self.rows:
                self.rows[k] = dict(r)
                got.append(dict(r))
        return got

    def undo(self, cohort):
        gone = [k for k, r in self.rows.items() if r.get("reviewer_email") == cohort
                and k[0].startswith(F.KEY_PREFIX) and k[1] in F.FIELDS]
        self.deletes.append(cohort)
        return [self.rows.pop(k) for k in gone]


OTHER = {"course_id": F.KEY_PREFIX + "Fresh", "field": "subj_override", "value": "CONS", "reviewer_email": "exhibit-subject-s638@bot"}
store = FakeStore([LIVE_ROW, OTHER])
with tempfile.TemporaryDirectory() as tmp:
    store.receipt_dir = tmp
    lines = []
    res = F.run("on", cur=store, inp=FIX, out_dir=tmp, out=lines.append)
    check(store.receipt_first is True, "the receipt is written before the INSERT")
    check(res["inserted"] == 4, "four rows land (Fresh and Pair, two each): %s" % res.get("inserted"))
    rec = json.load(open(res["receipt"]))
    check(set(rec["before"]) == {F.KEY_PREFIX + "Fresh", F.KEY_PREFIX + "Pair"}
          and all(v == {"cip_override": None, "cip_source": None} for v in rec["before"].values()),
          "the receipt carries a before-image of every key it writes")
    check(rec["result"] == "written" and len(rec["inserted"]) == 4 and rec["cohort"] == F.COHORT, "the receipt names what landed")
    check(store.rows[(F.KEY_PREFIX + "Kept", "cip_override")]["value"] == "52", "the person's stored CIP is untouched")
    check({k[1] for k, r in store.rows.items() if r.get("reviewer_email") == F.COHORT} == set(F.FIELDS),
          "the cohort wrote only cip_override and cip_source")
    again = F.run("on", cur=store, inp=FIX, out_dir=tmp, out=lines.append)
    check(again["planned"] == 0 and again.get("inserted") == 0, "a second run plans and inserts nothing")
    u = F.undo(store, out_dir=tmp, out=lines.append)
    check(u["removed"] == 4, "--undo removes exactly the cohort's four rows")
    check((F.KEY_PREFIX + "Kept", "cip_override") in store.rows and (OTHER["course_id"], "subj_override") in store.rows,
          "--undo leaves the person's CIP and another cohort's subject")
    check(any(n.startswith("undo_") for n in os.listdir(os.path.join(tmp, "saved"))), "--undo writes its own receipt")

# preview writes nothing (with no live CIP, Kept fills too: three)
store2 = FakeStore([])
with tempfile.TemporaryDirectory() as tmp:
    r = F.run("preview", cur=store2, inp=FIX, out_dir=tmp, out=lambda *_: None)
    check(r["planned"] == 3 and not store2.rows and not os.path.isdir(os.path.join(tmp, "saved")),
          "preview reads live, plans, and writes no row and no receipt")

# The PostgREST calls: the read is Range-paginated, the DELETE names the cohort and the two fields.
sent = []


def transport(req, timeout):
    sent.append(req)
    return []


cur = F.Curation("k", url="https://example.test", transport=transport)
cur.cips()
cur.undo()
check("Range" in sent[0].headers and "cip_override" in sent[0].full_url and "cip_source" in sent[0].full_url,
      "the fresh read is Range-paginated and asks for both fields")
check(sent[1].get_method() == "DELETE" and "exhibit-cip-s776%40bot" in sent[1].full_url.replace("@", "%40")
      and "cip_override" in sent[1].full_url, "the undo DELETE names the cohort and the fields")

# ── the workflow and the governance map ─────────────────────────────────────
wf = open(os.path.join(ROOT, ".github", "workflows", "cer-procedures.yml"), encoding="utf-8").read()
check("cip_fill:" in wf and 'default: "preview"' in wf.split("cip_fill:")[1].split("concurrency:")[0],
      "a dispatch previews the CIP fill by default")
check("(inputs.cip_fill || 'off') != 'off'" in wf, "the nightly schedule skips the CIP fill")
check("git add kb/exhibit_cip_out" in wf, "the run commits the receipt")
gov = json.load(open(os.path.join(ROOT, "kb", "governance_surface_map.json"), encoding="utf-8"))
check(all(gov["mapped"].get("field:kb_curation." + f) == "DR-07" for f in F.FIELDS),
      "cip_override and cip_source are mapped in the governance surface map (DR-07)")

print("\n%d checks, %d failed" % (count[0], len(fails)))
sys.exit(1 if fails else 0)
