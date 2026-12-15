# Credentials with no common subject: 16 proposals (COBIx, Dec 15, 2026)

Status: **proposals only. Sam has not ruled on these.** Nothing was pushed, no PR was opened, and nothing was written to Supabase.

## Live count

The count is **16**. Sources: `kb/exhibit_subject_out/worklist.json` (`no_subject`: 16, written 2026-12-15T04:08:20Z, which is 8:08 PM PT Dec 14) and `kb/status/commons.json` (`no_subject`: 16, written 15:00Z Dec 15). The live GitHub Pages copies show the same 16. None of the 16 has a row in `kb/reference/nosubj_subject_rulings.json`.

How the count moved:
- Dec 12: 29. Sam ruled on these Dec 13, and they loaded in #4718.
- Dec 13: 8, the LATTC ST MAIN batch. Sam ruled "use construction" on Dec 14, and they loaded in #4807.
- Dec 14: the 103 held exhibit titles loaded (#4794). The credential reference grew from 2,994 to 3,126 titles, and these 16 came in with that batch.
- The nightly CER procedures run on Dec 15 filled 112 credentials (`kb/exhibit_subject_out/saved/saved_2026-12-15T04-08-20Z.json`) and left these 16.

The lane note expected the ST MAIN map fix to bring the count to 0. That did not happen: the 16 are a new batch, not leftover ST MAIN rows.

## Proposals

| # | Credential | College and local courses | Proposed | Conf. | Reason | Runner-up |
|---|---|---|---|---|---|---|
| 1 | California Variable Life and Variable Annuity Authority | Pierce: CPL 1 (elective placeholder) | INSR | high | California Department of Insurance license. Sam gave California Life Agent License INSR. The list suggests INSR. | FINA |
| 2 | Cardiopulmonary Resuscitation for Healthcare Providers | Mission: HOC 002 | NRSR | med | Mission's HOC (Health Occupation) is filed NRSR. Sam gave Adult CPR and Standard First Aid NRSR. | EMST |
| 3 | Computers in Health Occupations | Mission: HOC 001A, HOC 905 | NRSR | med | HOC is filed NRSR. | HLTH |
| 4 | Digital Video Production 1 | Mission: GDS 074 | MULT | med | Sam gave Introduction to Digital Video Production MULT. GDS 074 is TOP 0612.20 Film Production, and GDS is filed GFCD. | FTVE |
| 5 | Hyundai Express Technician | Pierce: A S T 002, A S T 005 | AUTO | high | A S T is Automotive Service Technology (TOP 0948), filed AUTO. | |
| 6 | Kia Elite Certification: Maintenance Technician | Pierce: A S T 005, A S T 002 | AUTO | high | Same automotive courses as Hyundai. | |
| 7 | MS Excel I | Mission: CAP 062B | BSOT | high | CAP (Computer Applications) is filed BSOT. Microsoft Excel 1 already carries BSOT. | |
| 8 | MS PowerPoint I | Mission: CAP 046D | BSOT | high | CAP is filed BSOT. | |
| 9 | Nursing Assistant Clinical Experience | Mission: HOC 019B | NRSR | high | Nursing assistant course, TOP 1230.30. The title-word suggestion NSCP is not backed by the local subject. | NSCP |
| 10 | Nursing Assistant Fundamentals | Mission: HOC 019A | NRSR | high | Same as above. | NSCP |
| 11 | Nursing Assistant Fundamentals Laboratory | Mission: HOC 019AL | NRSR | high | Same as above. | NSCP |
| 12 | Personal Health and Life Style | Mission: HOC 006 | HLTH | med | Personal health content. Sam gave Exercise and Nutrition for Healthy Living and Health Science HLTH. | NRSR |
| 13 | Small Wind Energy Systems Principles and Practices | LATTC: BLDGCTQ 215, ECONMT 215 | ELMT | low | The fill reads the two courses as CARP and ELMT, a tie. ECONMT holds LATTC's renewable and solar courses, which the fill gave ELMT. | ENVS |
| 14 | Steam Plant Operation 1 | LATTC: OPMAINT 228 | CNSM | med | OPMAINT is Engineer-Operator/Maintenance, TOP 0957.00 Civil and Construction Management Technology, which is CNSM's TOP. The local-subjects list files OPMAINT as CNSM. | HVAC |
| 15 | Steam Plant Operation 2 | LATTC: OPMAINT 229 | CNSM | med | Same as Steam Plant Operation 1. | HVAC |
| 16 | Uniform Securities Agent State Law Examination (Series 63) | Pierce: CPL 1 (elective placeholder) | FINA | high | FINRA exam. Sam gave FINRA SIE and Series 6 FINA. | |

Every proposed code and runner-up is a `canonical_subj4` in `kb/discipline_canonical_subj4.json`. No local subject code changes; a ruling writes only the credential's `subj_override`.

## Root cause

The ST MAIN case was a missing prefix in the map. The same kind of gap covers 14 of the 16, and the "CPL 1" placeholder covers the other 2.

- **Missing prefixes in the fill's lookup (14 rows).** The fill (`kb/_exhibit_subject_fill.py`) resolves a local prefix through `kb/reference/subject_discipline_map.json`, or through the Common Subjects Reference variants when at least 80% of a prefix's uses sit under one discipline. These prefixes resolve through neither:
  - Mission **HOC**: 6 rows. Its variants split Nursing 13, Surgical Technology 3, Respiratory 1, which is 76%, under the 80% bar.
  - Mission **GDS**: 1 row. Its variants split Graphic Arts 43, Art 11, Photography 2, which is 77%.
  - Mission **CAP**: 2 rows. It is not in the map and has no variants.
  - LATTC **OPMAINT**: 2 rows. It is not in the map and has no variants.
  - Pierce **A S T**: 2 rows. The fill normalizes it to `AST`. `AST` is not in the map. Its only variant is Astronomy (4 uses), because Mission's AST is Astronomy.
  - The local-subjects list (`kb/status/local_subject_titles.json`) already gives each of these a common subject per college: Mission HOC NRSR, CAP BSOT, GDS GFCD; Pierce A S T AUTO; LATTC OPMAINT CNSM. The fill does not read that list. It also uses no college, so a bare `AST` key in the map would be wrong for Mission's Astronomy.
- **Elective placeholder (2 rows).** Pierce credits the Variable Annuity and Series 63 credentials only to `CPL 1` ("Elective Course Credits"). That is not a subject. 14 credentials across colleges use CPL placeholders. The other 12 already have subjects from Sam's earlier rulings (for example California Life Agent License INSR, and FINRA SIE and Series 6 FINA).
- **Small Wind is a split, not a gap.** The fill reads BLDGCTQ as CARP through the variants, but the local-subjects list files BLDGCTQ as CNST. It reads ECONMT as ELMT, but the list files ECONMT as ELET. The fill and the local-subjects list disagree on both prefixes.

A possible root-cause fix, for Sam or Sky to weigh: let the fill fall back to the college's own local-subjects entry (college plus prefix, from `local_subject_titles.json`) when the global map has no answer. That would have filled 13 of the 16 without a ruling. GDS would get GFCD, which differs from the MULT proposed here. This is a proposal only.

## Files

- `nosubj_16_proposals.csv`: one row per credential, with the requested columns.
- `nosubj_rulings_PROPOSED_not_ruled.csv`: the same picks in the loader's filing shape. The columns match `kb/reference/exhibits_production_2026-12-14/nosubj_rulings.csv`: title, current_code, new_code, discipline, action, exhibits, colleges, local_courses, basis. The basis says "NOT yet ruled by Sam".

## How Sky would load them, after Sam rules

Loader: `kb/_exhibit_common_subjects_load.py`, run by `.github/workflows/exhibit-common-subjects-load.yml` (workflow_dispatch from main).

1. After Sam rules, copy the approved rows to `kb/reference/exhibits_production_2026-12-15/nosubj_rulings.csv`. Change the basis to cite Sam's ruling and time, and drop any row he changes or rejects.
2. Add a `NOSUBJ15` spec next to `NOSUBJ14` in the loader, with its own cohort (for example `exhibit-subject-nosubj15-<session>@bot`). Set `rows` to the approved count and `codes` to the approved code counts. Add the filing to the `--filing` choices. Add the `filing=nosubj_2026-12-15` option to the workflow.
3. Run `mode=preview`, then `mode=on`. The load writes only `subj_override` and `subj_source` on `_CREDENTIAL_REVIEW::<title>`. It inserts only where the credential still has no subject, or updates only the nightly fill's own guess. It skips a person's save and never touches a local subject code. It is add-only, the receipt holds every before-image, and `mode=undo` puts the rows back.
4. Optional, and separate from the load: add the per-college prefix fallback above, so the next batch of new titles does not land on this list.
5. After the load, add Sam's rulings to `kb/reference/nosubj_subject_rulings.json` and file them in `docs/reference/sam_rulings.md`.
