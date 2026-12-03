"""excel_to_dashboard.drop_false_college_rows: the COCI-list ingest drops the
false Citrus College copies of College of the Desert courses (COBIx,
2026-12-02, COB-89 item 6) and nothing else.

Guards: a third college on the number is left alone; a Citrus-only number is a
real Citrus course; a genuine multi-code number stays as it is; the dropped
ents leave the C-ID and CCN indexes too; the Desert row takes the
Citrus-labeled title (live COCI's wording) only when the course code matches.

Run from repo root: `python3 tests/coci_false_college_rows_test.py`.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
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

    out = gen.drop_false_college_rows(cn_rows, cid_rows, ccn_rows, COLLEGES)
    checks = [
        ("the drop set is the four Citrus/Desert numbers",
         out["numbers"] == ["CCC000184388", "CCC000280616", "CCC000555013", "CCC000631399"]),
        ("each keeps only its Desert rows",
         cn_rows["CCC000184388"] == [mus_d] and cn_rows["CCC000555013"] == [comm_d]
         and cn_rows["CCC000280616"] == [econ_d1, econ_d2]),
        ("four Citrus rows dropped", out["dropped"] == 4),
        ("a third college on the number leaves every row", cn_rows["CCC000700700"] == tri),
        ("a Citrus-only number keeps its row", cn_rows["CCC000419209"] == [cit_only]),
        ("the dropped ent leaves the C-ID index, the Desert one stays",
         cid_rows["COMM 130"] == [comm_d] and "ONLY CITRUS" not in cid_rows),
        ("the Desert row takes the Citrus-labeled title when the code matches",
         psy_d["t"] == "Psychology of Women and Gender"
         and [r["control_number"] for r in out["retitled"]] == ["CCC000631399"]),
        ("a different code is never retitled", econ_d2["t"] == "Macroeconomics"),
    ]
    bad = 0
    for name, ok in checks:
        print(("PASS" if ok else "FAIL") + "  " + name)
        bad += not ok
    print(f"\n{len(checks) - bad}/{len(checks)} checks passed")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
