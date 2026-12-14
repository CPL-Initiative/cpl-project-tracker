# Nosubj 8 Rulings + ST MAIN Root-Cause Fix (2026-12-14)

Draft filing package, read-only. Nothing has been written to Supabase or GitHub, and nothing is live until Sam's load.
Checked against main `95f14d4c8399a4ef66d6685094468129c6be381f` (Commons data rebuilt Dec 14, 2026, 1:44 PM PT).

## 1. Sam's words
- Dec 14, 2026, before 2:18 PM PT, Sam asked: "is there a public works common subject?" He was told there isn't one. The Common Subjects Reference has no Public Works subject; `PUBS` is Public Safety.
- Dec 14, 2026, 2:18 PM PT, Sam wrote: "use construction".

The ruling puts all 8 open nosubj credentials, the Los Angeles Trade-Technical College (LATTC) Street Maintenance (`ST MAIN`) batch, in `CNST` (Construction Technology). These words and times come from the task relay. This session could not open the chat transcript to recheck them.

## 2. Rulings Summary
The worklist is `kb/exhibit_subject_out/worklist.json` (`written_at: 2026-12-13T23:13:30Z`, 3:13 PM PT Dec 13; 8 credentials / 8 exhibits). Loading these 8 `subj_override` rows clears the `nosubj` queue from **8 to 0**. None of the 8 was in the Dec 7 list of 59 or the Dec 13 list of 29.

| Credential | Exhibit | Local course (LATTC) | New code |
|---|---|---|---|
| Introduction to Management in Public Works | MAPCxS-CBE-201-1-001 | ST MAIN 240 (3 hours in Introduction to Management in Public Works) | `CNST` |
| Issues and Practices in Public Works | MAPCxS-CBE-195-1-001 | ST MAIN205 (3 hours in ISSUES AND PRACTICES IN PUBLIC WORKS) | `CNST` |
| Leadership in Public Works | MAPCxS-CBE-204-1-001 | ST MAIN 245 (3 hours in Leadership In Public Works) | `CNST` |
| Management in Public Works | MAPCxS-CBE-203-1-001 | ST MAIN 242 (3 hours in MANAGEMENT IN PUBLIC WORKS) | `CNST` |
| Management in Public Works 2 | MAPCxS-CBE-205-1-001 | ST MAIN 252 (3 hours in MANAGEMENT IN PUBLIC WORKS II) | `CNST` |
| Motor Sweeper Operator | MAPCxS-CBE-200-1-001 | ST MAIN210 (3 hours in MOTOR SWEEPER OPERATOR) | `CNST` |
| Plan Interpretation and Cost Estimating | MAPCxS-CBE-206-1-001 | ST MAIN 253 (3 hours in Plan Interpretation and Cost Estimating) | `CNST` |
| Project Management in Public Works | MAPCxS-CBE-202-1-001 | ST MAIN 241 (3 hours in Project Management in Public Works) | `CNST` |

| Common Subject | Discipline | Credentials | Local prefix |
|---|---|---:|---|
| `CNST` | Construction Technology | 8 | `ST MAIN` (LATTC, "Street Maintenance") |

Files:
- `nosubj-8-rulings-2026-12-14.json`: 8 `kb_curation` rows (`entity_key: "_CREDENTIAL_REVIEW::<title>"`, `field: "subj_override"`, `value: "CNST"`, `reviewed_by: "slee@cccco.edu"`, `reviewed_at: "2026-12-14T22:18:00Z"`), with the same keys as the Dec 13 JSON.
- `nosubj-8-rulings-2026-12-14.csv`: 8-row review table with the current and new codes side by side (`action: filled`), the college, the local courses and the basis.
- Earlier working files: `calls.csv` and `notes.md` (the pre-ruling analysis).

## 3. Root-Cause Fix
The Dec 13 fix to `course_code()` is on main. `kb/_exhibit_subject_fill.py` lines 145–158 read `"ST MAIN 240"` and `"ST MAIN205"` as `"ST MAIN"`, and `course_codes()` (lines 161–168) then tries `"ST"`. The gap is the lookup:
- `kb/reference/subject_discipline_map.json` has no `STMAIN` key. Its keys are normalized to uppercase letters and digits only (line 2, `_about`), so the key is `STMAIN`. Line 314 is `"STAT"`, and line 315 is `"SWMTEK"`.
- The fallback in `kb/discipline_canonical_subj4.json` `local_subject_variants` does not list `ST MAIN`. It lists only the bare `ST`, split across Education, Learning Assistance and Surgical Technology, so it stays below the 80% share.
- The lookup is `Reference.of_code()` at `kb/_exhibit_subject_fill.py` lines 194–197 (`self.subj_map.get(c) or self.variants.get(c)`), called at lines 252–253. With no match, the credential ends as `"no signal"`.

Proposed change to `kb/reference/subject_discipline_map.json`, inserting one line between line 314 and line 315:
```diff
     "STAT": "Mathematics",
+    "STMAIN": "Construction Technology",
     "SWMTEK": "Environmental Technologies",
```
Also raise `"count": 324` on line 8 to 325. With this entry, the next nightly fill gives `CNST` to every `ST MAIN` credential that has no subject. No change to `course_code()` is needed.

The local codes list does not apply as a separate change. `local_subject_variants` in `kb/discipline_canonical_subj4.json` is the Common Subjects Reference's own record, and the Subjects bot owns that file. The map entry alone resolves the prefix, as the Dec 13 additions did.

## 4. The 11 coming ST MAIN credentials the fix covers
These 11 LATTC `ST MAIN` credentials are in the credential reference (built Dec 14, 11:15 AM PT) but were not on the worklist written Dec 13, 3:13 PM PT. They have the same missing prefix, so the next nightly fill would probably add them to `nosubj`. The `STMAIN` map entry covers all 11. They are not ruling rows in this package. If Sam's "use construction" is read as covering the whole `ST MAIN` prefix, they would take `CNST` too.

| Credential | Exhibit | Local course |
|---|---|---|
| Street Maintenance (Applied Calculations in Public Works) | MAPCxS-CBE-189-1-001 | ST MAIN103 |
| Survey of Street Services | MAPCxS-CBE-190-1-001 | ST MAIN200 |
| Street Maintenance 1 | MAPCxS-CBE-191-1-001 | ST MAIN201 |
| Street Maintenance 2 | MAPCxS-CBE-192-1-001 | ST MAIN202 |
| Street Maintenance 3 | MAPCxS-CBE-193-1-001 | ST MAIN203 |
| Report Writing for Public Works | MAPCxS-CBE-194-1-001 | ST MAIN204 |
| Street Maintenance 6 | MAPCxS-CBE-196-1-001 | ST MAIN206 |
| Street Maintenance 7: Hazardous Materials Emergency Management | MAPCxS-CBE-197-1-001 | ST MAIN207 |
| Street Maintenance Technology | MAPCxS-CBE-198-1-001 | ST MAIN208 |
| Driver's License Preparation (Class B) | MAPCxS-CBE-199-1-001 | ST MAIN209 |
| Inspection: Public Works | MAPCxS-CBE-207-1-001 | ST MAIN 254 |

## 5. Overlap
- Does not touch `kb/discipline_canonical_subj4.json` (owned by Subjects). Send Subjects an FYI on the `STMAIN` addition to `kb/reference/subject_discipline_map.json`, as on Dec 13.
