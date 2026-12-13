# Nosubj 29 Lightning-Round Rulings + Prefix Root-Cause Fix (2026-12-13)

## 1. Rulings Summary
Sam ruled on all 29 open credentials in `kb/exhibit_subject_out/worklist.json` (`written_at: 2026-12-12T23:28:00Z`, 29 credentials / 31 exhibits) on Dec 13, 2026 (8:05–8:09 AM PT, Exhibits chat). Loading these 29 `subj_override` rows clears the `nosubj` queue from **29 to 0**.

| Common Subject | Discipline | Credentials | Local Prefix(es) |
|---|---|---:|---|
| `CARP` | Carpentry | 16 | `CRPNTRY` (LATTC) |
| `HVAC` | Air Conditioning, Refrigeration, Heating | 6 | `REF A/C` (LATTC) |
| `DRAF` | Drafting/CADD | 3 | `DRAFT` (LATTC) |
| `CNST` | Construction Technology | 3 | `CNSTR` (SJCC; Concrete Construction shared with LATTC `CRPNTRY`) |
| `ENVS` | Environmental Technologies | 1 | `SWM TEK` (LATTC: `SWM TEK102` Refuse Collection Routing) |
| **Total** | | **29** | **31 exhibits** |

Files:
- `nosubj-29-rulings-2026-12-13.json`: 29 `kb_curation` rows (`entity_key: "_CREDENTIAL_REVIEW::<title>"`, `field: "subj_override"`, `reviewed_by: "slee@cccco.edu"`, `reviewed_at: "2026-12-13T16:09:00Z"`).
- `nosubj-29-rulings-2026-12-13.csv`: 29-row review table with current/new codes (`action: filled`), colleges, local courses, and basis.

## 2. Root-Cause Fix (Requested by Sam)
All 29 credentials landed in `nosubj` because of two mechanical gaps in `kb/_exhibit_subject_fill.py` and `kb/reference/subject_discipline_map.json`:

### A. Fix `course_code()` in `kb/_exhibit_subject_fill.py` (lines 135–137)
Current code:
```python
def course_code(course):
    return re.split(r"[\s\d]", (course or "").strip(), maxsplit=1)[0]
```
This truncates multi-word and parenthesized local prefixes:
- `"REF A/C 100"` -> `"REF"` (misses `"REF A/C"`, which is already in `discipline_canonical_subj4.json` `local_subject_variants` 17/17 under `HVAC`)
- `"Construction Technology (CNSTR) 110"` -> `"Construction"` (misses `"CNSTR"`)
- `"SWM TEK102"` -> `"SWM"` (misses `"SWM TEK"`)

Proposed fix:
1. If the course string contains a parenthesized uppercase code before the course number (e.g. `Construction Technology (CNSTR) 110`), extract `CNSTR`.
2. Otherwise strip the trailing course number token (e.g. `re.sub(r"\s*[A-Z]?\d+[A-Z0-9.-]*$", "", s).strip()`) and collapse internal whitespace, so `"REF A/C 100"` -> `"REF A/C"`, `"SWM TEK102"` -> `"SWM TEK"`, `"DRAFT   062"` -> `"DRAFT"`, and `"AUTO G160"` -> `"AUTO"`.

### B. Add 5 local prefixes to `kb/reference/subject_discipline_map.json`
Based on Sam's Dec 13 rulings:
- `"REF A/C": "Air Conditioning, Refrigeration, Heating"` (`HVAC`)
- `"CRPNTRY": "Carpentry"` (`CARP`) — previously tied 1/1 in `local_subject_variants` between `CNST` and `MACH`
- `"DRAFT": "Drafting/CADD"` (`DRAF`) — previously split 7 `DRAF` / 3 `ARCH` / 1 `FASH` (below `VARIANT_SHARE`)
- `"CNSTR": "Construction Technology"` (`CNST`) — previously missing
- `"SWM TEK": "Environmental Technologies"` (`ENVS`) — previously missing

## 3. Overlap
- Does not touch `kb/discipline_canonical_subj4.json` (owned by Subjects). Sending Subjects an FYI on the 5 `subject_discipline_map.json` local prefix additions.
