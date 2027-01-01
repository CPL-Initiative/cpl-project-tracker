# Job 7 per-course subjects, batches 1–7

`job7_per_course_b1-7.csv` contains 2,843 credit courses for job 7 rows 1–70, one line per course record. The data snapshot is CPL-Initiative/cpl-project-tracker main abb42046. Rows 1–60 are Sam's approved decisions; rows 61–70 are pending. This file is a comparison for Sky. No staged data was changed. Three records repeat a control number already used within the same college and local code (one Victor Valley pair with different course numbers and two repeated Cerritos records); all source records are retained.

| Column | Meaning |
|---|---|
| batch | Lightning-round batch, 1–7. |
| row | Job 7 row number, 1–70. |
| college | College offering the course. |
| local_code | College's local subject code, unchanged. |
| printed_title | Local subject title of the row; College of the Desert RTV keeps its own title, Radio-Television. |
| course_number | Course number within the local subject. |
| course_title | Course title. |
| control_number | COCI course control number. |
| active_coci | y if the course is active in COCI; otherwise n. |
| current_mid | Current M-ID, following merges and saved curation. Blank if there is none. |
| current_mid_discipline | Sky's current per-course discipline, as a four-character common code. |
| page_row_pick | Top four-character code suggested by the Subjects page for the whole row. |
| page_row_score | The page's 0–100 COBI score for that row pick. |
| approved_row_pick | Sam's approved four-character code for the row; `pending` for batch 7. |
| my_course_pick | Proposed four-character canonical code for the individual course, based on the MQ handbook, 20th edition, and `kb/discipline_canonical_subj4.json`. |
| my_course_discipline | MQ discipline name for `my_course_pick`. |
| agrees_with_sky | `yes` or `no`, comparing `my_course_pick` with `current_mid_discipline`; `no-mid` if the course has no current M-ID. |
| agrees_with_row | `yes` or `no`, comparing `my_course_pick` with the approved row pick, or with the proposed row pick for pending batch 7. |
| reason | Short explanation, filled only when the per-course pick differs from Sky or from the row pick. |

Per-course proposals use the course title and locally available catalog descriptions; TOP codes are not used. A course whose content fits the row, or whose title does not clearly indicate another discipline, keeps the row pick. Work experience, internships, independent and directed study, and special projects take the row pick. Rows 61, 64, 65 and 69 follow the per-course calls previously given to Sam on Jan 1, 2027.

Batch 7 proposed row picks, in row order 61–70: MDTC, SONO, PUBS, CNST, MULT, MULT, AGPR, MUSC, HEIT, HIST.
