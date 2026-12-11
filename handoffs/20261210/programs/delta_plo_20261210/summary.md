# San Joaquin Delta College: 2026-27 Program Learning Outcomes book, staged for loading

Prepared by the Programs bot, Dec 10, 2026 (PT). Read-only toward the repo: `/workspace/programs/tracker-main` was fetched and reset to origin/main at `ed5e3a5f8` (Dec 10, 2026, 5:16 PM PT). Nothing was pushed, opened as a PR or posted.

Source: Delta's *Program Learning Outcomes, 2026-2027 Academic Year*, Office of Instruction and Planning, 43 pages, handed to the Courses bot and saved at `/workspace/commons-bots/courses/evidence/delta_plo/` (PDF sha256 `00b0f849…91b5`, text `dplo.txt` sha256 `b7e9b186…7d76`). No public web address came with the file.

## Counts

| Measure | Count |
|---|---|
| Programs in the PLO book (76 departments) | 248 |
| Outcome bullets in the book | 945 |
| Book programs matched to an **Active** COCI program | 239 entries = 238 distinct programs (Physics is printed twice) |
| Book programs matched only to a COCI program with status **Approved** | 6 |
| Book programs with no COCI match | 3 |
| Active COCI programs at Delta (COCI export 2026-06-17; live census 2026-12-10 agrees on 245) | 245 |
| Active COCI programs with no PLOs in the book | 7 |

Check: 238 matched + 7 not in book = 245 Active. Book side: 239 + 6 + 3 = 248.

## Against Delta's current program-outcome coverage

Live coverage on main: the Colleges and catalogs card gives Delta program outcomes **222 of 245** Active programs (`kb/status/commons_data.json`, `catalog_coverage`, live read 2026-12-10 3:51 PM PT). The committed records agree: 222 Active programs carry `record.program.outcomes`. The committed outcomes file lists 227 programs, but 5 of those are Approved, not Active.

- **16 Active programs gain outcomes** from the book: 222 → **238 of 245**.
  - 15 have no committed record at all (outcomes-only staged files).
  - 1 has a record whose outcomes list is empty: 46410 Spanish for Medical Professions (noncredit).
- 1 more Approved program (33018 Computer Science AS-T) gains outcomes but is outside the Active count.
- The 7 Active programs still without outcomes are the 7 not in the book (below).

Programs that gain outcomes:

| COCI | Status | COCI title | Award | Book page | Outcomes | Staged file |
|---|---|---|---|---|---|---|
| 05601 | Active | Heating & Air Conditioning: Refrigeration | A.S. Degree | 32 | 2 | `staged_outcomes_only/05601.json` |
| 07421 | Active | Graphic Arts | A.A. Degree | 31 | 4 | `staged_outcomes_only/07421.json` |
| 14147 | Active | Heavy Equipment Technician | A.S. Degree | 18 | 1 | `staged_outcomes_only/14147.json` |
| 18858 | Active | Interdisciplinary Studies - Business Option | A.A. Degree | 10 | 4 | `staged_outcomes_only/18858.json` |
| 19689 | Active | Business | A.S. Degree | 10 | 3 | `staged_outcomes_only/19689.json` |
| 19692 | Active | Retail Management and Merchandising | A.S. Degree | 12 | 3 | `staged_outcomes_only/19692.json` |
| 19693 | Active | Transportation | A.A. Degree | 36 | 3 | `staged_outcomes_only/19693.json` |
| 19738 | Active | Interior Design | A.A. Degree | 34 | 1 | `staged_outcomes_only/19738.json` |
| 19739 | Active | Fashion Merchandising | A.S. Degree | 29 | 2 | `staged_outcomes_only/19739.json` |
| 19740 | Active | Early Childhood Education | A.A. Degree | 20 | 3 | `staged_outcomes_only/19740.json` |
| 19741 | Active | Culinary Arts | A.A. Degree | 16 | 4 | `staged_outcomes_only/19741.json` |
| 32478 | Active | Political Science | A.A- T Degree | 40 | 7 | `staged_outcomes_only/32478.json` |
| 33018 | Approved | Computer Science | A.S. T Degree | 15 | 2 | `staged_outcomes_only/33018.json` |
| 33038 | Active | Art History | A.A- T Degree | 8 | 5 | `staged_outcomes_only/33038.json` |
| 33197 | Active | Music | A.A- T Degree | 38 | 5 | `staged_outcomes_only/33197.json` |
| 35073 | Active | Electrical Technology - General Electrician Trainee | Certificate of Achievement requiring 30S/45Q to fewer than 60S/90Q units | 22 | 2 | `staged_outcomes_only/35073.json` |
| 46410 | Active | Spanish for Medical Professions | Noncredit program | 42 | 5 | `staged_records/46410.json` |

## Book programs matched only to Approved COCI programs (6)

- 32914 Administration of Justice (A.S. T Degree): book p. 4
- 33018 Computer Science (A.S. T Degree): book p. 15
- 46499 Electronics Technology - Manufacturing Associate (Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units): book p. 25
- 46500 Viticulture - Level 1 (Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units): book p. 40
- 46501 Viticulture - Level 2 (Certificate of Achievement requiring 30S/45Q to fewer than 60S/90Q units): book p. 40
- 46502 Nurse Assistant and Home Health Aide (Certificate of Achievement requiring 8S/12Q to fewer than 16S/24Q units): book p. 32

## Book programs with no COCI match (3)

- **Biology AS-T** (AS-T), book p. 10. The 2026-27 catalog lists "Biology 2.0, AS-T", but the 2026-06-17 COCI export has no Biology program for Delta.
- **Geography Associate in Arts for Transfer Degree** (AA-T), book p. 30. The catalog lists "Geography, AA-T"; it is not in the COCI export.
- **Associate Degree General Education Requirements** (Other Instructional Program), book p. 30. This is a general education pattern, not a COCI program.

These three are staged in `unmatched_book_programs/` with no control number.

## Active COCI programs with no PLOs in the book (7)

Per the standing ruling, these are not gaps. Each is flagged as a possible COCI-only program, for optional COCI cleanup by the college. None has a committed record.

- 17714 Computer Networking - Essentials (Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units): active on the Chancellor's Office curriculum inventory but not in the current college catalog (possible COCI-only program; not a gap)
- 18025 Computer Networking-Competence (Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units): active on the Chancellor's Office curriculum inventory but not in the current college catalog (possible COCI-only program; not a gap)
- 05593 Computer Operations (Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units): active on the Chancellor's Office curriculum inventory but not in the current college catalog (possible COCI-only program; not a gap)
- 17715 Computer Programming - Essentials (Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units): active on the Chancellor's Office curriculum inventory but not in the current college catalog (possible COCI-only program; not a gap)
- 18026 Computer Programming-Competence (Certificate of Achievement requiring 30S/45Q to fewer than 60S/90Q units): active on the Chancellor's Office curriculum inventory but not in the current college catalog (possible COCI-only program; not a gap)
- 10139 Computer Support - Technician (Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units): active on the Chancellor's Office curriculum inventory but not in the current college catalog (possible COCI-only program; not a gap)
- 18336 Computer Web Developer Technician (Certificate of Achievement requiring 30S/45Q to fewer than 60S/90Q units): active on the Chancellor's Office curriculum inventory but not in the current college catalog (possible COCI-only program; not a gap)

## Where the book and the committed record disagree

Of the matched programs whose record already has outcomes, 189 have the same outcomes (ignoring order and punctuation) and 34 differ only in wording: lead-ins such as "Students will", course-code tags such as "(AJ 21, 23, 51)" on Law Enforcement, or small word changes. For all of these the staged copy keeps the committed outcomes.

Four differ in content. They are staged with the committed outcomes kept and the book outcomes beside them, for Sky to review:

- 10257 Psychiatric Technician, p. 39: the book prints 1 outcome; the record has 9.
- 43463 Social Media Strategy (noncredit), p. 37: all 4 outcomes differ.
- 22252 Diesel Equipment Technician certificate, p. 18: the book names ARB emissions certification; the record names BAR.
- 14595 Electrical Technology: Apprenticeship Option, p. 22: the book names IBEW and NECA; the record names IBEW, WECA and ABC.

## Match notes (title and award variants)

- 229 book entries matched on exact normalized title and award.
- Title variants, each confirmed by matching outcome text where a record exists: Studio Art → 31692 Studio Arts (AA-T); Administrative Assistant II → 07408 Administrative Office Assistant II; Administrative Executive Assistant → 07407 Administrative Office Executive; Medical Administrative Assistant → 13977 Medical Office Assistant; Paralegal/Legal Assistant Studies (AS) → 37612 Paralegal/Legal Assistant; Nursing → 05623 Nursing R.N.
- **Probable match:** "Logistics and Transportation — Associate in Science Degree" (p. 36) → 19693 "Transportation", A.A. Degree. The title and the award both differ, but the catalog prints the degree as "Logistics and Transportation, AS", and 19693 is the only Active logistics degree in COCI. 19693 has no record today, so this adds outcomes. Sky should confirm the pairing.
- Noncredit: the book's "Certificate of Completion" or "Certificate of Competency" maps to COCI "Noncredit program". For the two Nurse Assistant and Home Health Aide entries, the credit Certificate of Achievement went to 46502 (Approved) and the Certificate of Completion to 45195 (Active noncredit). For Spanish for Medical Professions, the Certificate of Achievement went to 46287 (credit) and the Certificate of Completion to 46410 (noncredit).
- Where an Active and an Inactive COCI row share a title and award (Accounting AS, Business Administration 2.0, Communication Studies 2.0, Horticulture AS), the Active row was used.
- Physics is printed twice: "Physics 2.0" (p. 39) and "Physics for Transfer (AS-T)" (p. 40), both AS-T, with the same four outcomes apart from "problem"/"problems". Both map to 31651, and the Physics 2.0 entry is staged.

## Spot checks (PDF page images read against the parsed rows)

1. **Accounting — Associate in Science Degree, p. 4** (COCI 05584). All 5 outcomes match the page, including the book's own typo "tranactions" and the missing final period on outcome 2, both kept as printed.
2. **Logistics and Transportation — Associate in Science Degree, p. 36** (probable COCI 19693). All 3 outcomes match the page, and the wrapped second outcome is joined correctly.
3. **Spanish for Medical Professions — Certificate of Completion, p. 42** (COCI 46410, noncredit). All 5 outcomes match the page. The Certificate of Achievement entry just above it on the same page has the same 5 outcomes and maps to 46287.

Parser checks: 248 program headings, which equals the sum of the department "N Programs" lines (248). 945 bullets, which equals the bullet count in a second extraction (`pdftotext -layout`). Every program has at least one outcome. No outcome picked up a heading, a page footer or a bullet mark.

## How program outcomes are stored in the repo

- Program outcomes (PLOs) sit inside each program record as `record.program.outcomes`, a list of strings as printed (`docs/reference/data_dictionary.md`, "Program PLOs").
- Records are files at `kb/program_requirements_college/<slug>/records/<control_number>.json`. They load into the table `program_requirement_records`, keyed by (college, control_number), through `kb/_program_requirements_load.py`. That loader has an outcomes delta (`--outcomes-delta`) that sets only `record.program.outcomes`.
- Record fields: college, control_number, shape, title, award, source_url, record_shape, model, score, record, extracted_run, read_run.
- The Commons reads them into `kb/status/commons_data_programs/<slug>.outcomes.json`.
- A hand-filed PDF is recorded in `kb/hand_filed_catalogs/<slug>.json` with college, url, fetched_by, fetched_at, catalog_year, file or copy_url, sha256 and note. The capture report copies that stamp to `capture.json` `pdf.hand_filed`.
- The closest precedent is Delta's 2026-27 SLO book (S786, #4458). It was loaded as a course-outcomes read with road `handover`, system `handover`, source_kind `other`, confidence 90, flag `source_handover_sam_delta_clo_2026_27`, and the file, sha256, parser and provenance in `source`. There is no PLO hand-over path yet, so Sky needs to choose how to file this one.

## Staged files

- `plo_rows.csv`: one row per book program per outcome (945 rows), with the COCI control number, status, page and confidence.
- `staged_records/<cn>.json`: 228 copies of Delta's committed records in the repo format. Only 46410 has its `record.program.outcomes` filled from the book. Every file carries a `staged_plo_handover` block with the action, the comparison, the provenance and the book page. Where the outcomes differ, the block also holds `book_outcomes`.
- `staged_outcomes_only/<cn>.json`: 16 programs with no committed record (15 Active, 1 Approved). They hold outcomes only and are not full requirements records.
- `unmatched_book_programs/`: the 3 book programs with no COCI match.
- `manifest.csv`: one row per matched COCI program (244), with the action.
- `active_coci_not_in_book.json`: the 7 possible COCI-only programs.
- `counts.json`, `match.json`, `parsed.json`, and the scripts `parse_delta_plo.py`, `build.py` and `stage.py`.

Actions in the manifest: add_outcomes_to_existing_record 1, keep_existing_same 189, keep_existing_wording_differs 34, outcomes_only_no_record_yet 16, review_content_differs 4.

## Parsing caveats

- Wrapped lines are joined with a space. Hyphenated line breaks are kept as printed.
- Three award lines wrap onto a second line ("Certificate of" / "Achievement", "Associate in Arts" / "Degree"). They are rejoined.
- Outcome text is kept as printed, including typos and missing final periods.
- Provenance names no person. Confidence 90 follows the SLO-book hand-over.
