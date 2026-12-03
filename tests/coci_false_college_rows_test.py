"""excel_to_dashboard.drop_false_college_rows: the COCI-list ingest drops the
false Citrus College copies of College of the Desert courses (COBIx,
2026-12-02, COB-89 item 6) and nothing else.

Guards: only a number pinned in kb/reference/coci_false_college_rows.json drops
(COBIx's review of #4108); an unlisted Citrus + Desert number keeps both rows
and lands in the queue's unlisted_pairs; a third college on the number is left alone; a Citrus-only number is a
real Citrus course; a genuine multi-code number stays as it is; the dropped
ents leave the C-ID and CCN indexes too; the Desert row takes the
Citrus-labeled title (live COCI's wording) only when the course code matches.

Run from repo root: `python3 tests/coci_false_college_rows_test.py`.
"""
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import excel_to_dashboard as gen  # noqa: E402

COLLEGES = ["Citrus College", "College of the Desert ", "Gamma College"]


def ent(c, n, t, cid=""):
    return {"c": c, "n": n, "t": t, "cid": cid}


def main():
    mus_c, mus_d = ent(0, "MUS 2", "Music Theory II"), ent(1, "MUS 002", "Music Theory II")
    psy_c, psy_d = ent(0, "PSY 23", "Psychology of Women and Gender"), ent(1, "PSY 23", "Psych of Women")
    comm_c, comm_d = ent(0, "COMM 13", "Interpersonal", "COMM 130"), ent(1, "COMM  13", "Interpersonal", "COMM 130")
    econ_c, econ_d1, econ_d2 = ent(0, "ECON 1", "Macro"), ent(1, "ECON 1", "Macro"), ent(1, "ECON C2002", "Macroeconomics")
    tri = [ent(0, "X 1", "X"), ent(1, "X 1", "X"), ent(2, "X 1", "X")]
    cit_only = ent(0, "MUSE 104", "Harmony II")
    cn_rows = {"CCC000184388": [mus_c, mus_d], "CCC000631399": [psy_c, psy_d],
               "CCC000555013": [comm_c, comm_d], "CCC000280616": [econ_c, econ_d1, econ_d2],
               "CCC000700700": list(tri), "CCC000419209": [cit_only]}
    cid_rows = {"COMM 130": [comm_c, comm_d], "ONLY CITRUS": [psy_c]}
    ccn_rows = {}

    # A fresh Citrus + Desert number that nobody pinned: kept, and queued for a hunt.
    new_c, new_d = ent(0, "BIO 9", "Biology"), ent(1, "BIO 9", "Biology")
    cn_rows["CCC000999999"] = [new_c, new_d]
    listed = {"CCC000184388", "CCC000280616", "CCC000555013", "CCC000631399", "CCC000123456"}

    out = gen.drop_false_college_rows(cn_rows, cid_rows, ccn_rows, COLLEGES, listed)
    tmp = tempfile.mkdtemp()
    os.makedirs(os.path.join(tmp, "kb"))
    q1 = gen.write_false_college_queue(tmp, out, today="2026-12-03")
    q2 = gen.write_false_college_queue(tmp, out, today="2026-12-10")
    raw1 = json.dumps(q1, sort_keys=True)
    checks = [
        ("the drop set is the four LISTED Citrus/Desert numbers",
         out["numbers"] == ["CCC000184388", "CCC000280616", "CCC000555013", "CCC000631399"]),
        ("each keeps only its Desert rows",
         cn_rows["CCC000184388"] == [mus_d] and cn_rows["CCC000555013"] == [comm_d]
         and cn_rows["CCC000280616"] == [econ_d1, econ_d2]),
        ("four Citrus rows dropped, each written to the queue",
         len(out["dropped"]) == 4 and q1["dropped_count"] == 4
         and {d["control_number"] for d in q1["dropped"]} == set(out["numbers"])),
        ("⭐ an unlisted Citrus + Desert number keeps both rows",
         cn_rows["CCC000999999"] == [new_c, new_d]),
        ("⭐ …and lands in unlisted_pairs with the date it was first seen",
         [u["control_number"] for u in q1["unlisted_pairs"]] == ["CCC000999999"]
         and q1["unlisted_pairs"][0]["first_seen"] == "2026-12-03"),
        ("a rerun keeps first_seen, so the queue is a no-op diff while the source is unchanged",
         q2["unlisted_pairs"][0]["first_seen"] == "2026-12-03"
         and json.dumps(q2, sort_keys=True) == raw1),
        ("a listed number no longer paired is reported, not silently ignored",
         q1["listed_not_paired"] == ["CCC000123456"]),
        ("a third college on the number leaves every row", cn_rows["CCC000700700"] == tri),
        ("a Citrus-only number keeps its row", cn_rows["CCC000419209"] == [cit_only]),
        ("the dropped ent leaves the C-ID index, the Desert one stays",
         cid_rows["COMM 130"] == [comm_d] and "ONLY CITRUS" not in cid_rows),
        ("the Desert row takes the Citrus-labeled title when the code matches",
         psy_d["t"] == "Psychology of Women and Gender"
         and [r["control_number"] for r in q1["retitled"]] == ["CCC000631399"]),
        ("a different code is never retitled", econ_d2["t"] == "Macroeconomics"),
        ("an empty list drops nothing",
         gen.drop_false_college_rows({"CCC000000001": [ent(0, "A 1", "A"), ent(1, "A 1", "A")]}, {}, {},
                                     COLLEGES, set())["dropped"] == []),
    ]
    # An unreadable previous queue says so, rather than resetting first_seen in silence.
    import contextlib
    import io
    with open(os.path.join(tmp, gen.FALSE_CN_QUEUE), "w", encoding="utf-8") as f:
        f.write("{not json")
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        q3 = gen.write_false_college_queue(tmp, out, today="2026-12-17")
    checks.append(("an unreadable previous queue prints a warning naming the file and the reset",
                   gen.FALSE_CN_QUEUE in buf.getvalue() and "reset" in buf.getvalue()
                   and q3["unlisted_pairs"][0]["first_seen"] == "2026-12-17"))
    os.remove(os.path.join(tmp, gen.FALSE_CN_QUEUE))          # restore the dated queue for the hunt check
    gen.write_false_college_queue(tmp, out, today="2026-12-03")
    # ⭐ The unlisted pair becomes a hunt row for COBIx, rechecked seven days after it was first seen.
    import importlib.util
    spec = importlib.util.spec_from_file_location("collect_hunts", os.path.join(ROOT, "kb", "_collect_hunts.py"))
    H = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(H)
    hr = H.false_college_rows(tmp)
    checks.append(("⭐ an unlisted pair files one hunt row: owner COBIx, area skyview, recheck +7 days",
                   len(hr) == 1 and hr[0]["owner"] == "COBIx" and hr[0]["area"] == "skyview"
                   and hr[0]["found_on"] == "2026-12-03" and hr[0]["recheck_on"] == "2026-12-10"
                   and hr[0]["examples"] == ["CCC000999999"] and "BIO 9" in hr[0]["reason"]))
    # The committed list and queue agree with each other.
    lst = json.load(open(os.path.join(ROOT, gen.FALSE_CN_LIST), encoding="utf-8"))
    pinned = [r["control_number"] for r in lst["rows"]]
    checks.append(("the committed list holds 110 distinct numbers, each with evidence",
                   lst["count"] == len(pinned) == len(set(pinned)) == 110
                   and all(r["evidence"] and r["dropped"] for r in lst["rows"])))
    qpath = os.path.join(ROOT, gen.FALSE_CN_QUEUE)
    if os.path.exists(qpath):
        q = json.load(open(qpath, encoding="utf-8"))
        checks.append(("the committed queue drops only pinned numbers",
                       {d["control_number"] for d in q["dropped"]} <= set(pinned)))
    bad = 0
    for name, ok in checks:
        print(("PASS" if ok else "FAIL") + "  " + name)
        bad += not ok
    print(f"\n{len(checks) - bad}/{len(checks)} checks passed")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
