# Item 1: the blocked counts for Crafton Hills, Cerro Coso and Clovis, reconciled (S765, 2026-12-02)

#4089 (open) labels two counts for each college and asks this file to reconcile them: COBIx's CSV (bucket c of
`item1_sort_20261202.csv`) says 10, 9 and 9; the files (`no_page_found_programs` in #4089's
`kb/reference/blocked_program_colleges.json`, read from each college's committed capture) say 1, 15 and 13. Both are
right. They count different sets, measured here from the committed files at this branch's head.

| College | CSV bucket c | Its programs, as filed | The files' count | What the files count |
|---|---|---|---|---|
| Crafton Hills | 10 | 10 of the 13 no-closed-list programs; the title-and-award lookup has not searched them | 1 | 30347, the one closed-list program no page bound; COCI lists it Active - Teachout Only, so it is outside the Active universe and the census's 719 |
| Cerro Coso | 9 | 9 closed-list programs no page bound (`not_found`) | 15 | `not_found` holds 18: the CSV's 9, 7 already in the 385 not-in-catalog round (31065, 46168, 46179, 46220 letter B; 20632, 31064, 42678 letter C), and 2 COCI lists as Approved, not yet Active (46361, 46375) |
| Clovis | 9 | 9 closed-list programs no page bound (`not_found`) | 13 | `not_found` holds 12: the CSV's 9, 2 in the 385 round (35845 letter A, 36539 letter C), and 46537, Approved, not yet Active |

The CSV counts the Active programs the gap census of 2026-12-02 calls page-not-found and no earlier round already
flags. The files count every program the capture left without a page, whatever its status or round. Read the CSV's
count as the hunt's: 10, 9 and 9 are the programs item 1's hunt rows carry.

None of the three is a host block on the harvest's side. Each college's catalog is in its committed capture: Crafton
Hills' SmartCatalog site read 229 pages on 2026-12-01; Cerro Coso's 212-page PDF on 2026-11-20; Clovis's 297-page PDF
on 2026-11-22. The sort's free reader was stopped at those hosts (codes N, E and B), the harvest's was not. So the
work is a reader or lookup miss: for Crafton Hills, the title-and-award lookup on its 10 no-list programs; for Cerro
Coso and Clovis, the near misses the capture recorded (rule A or rule B on the PDF's heading lines).

The files' 15 and 13 do not reproduce exactly from the committed `sources.json` (18 and 12 `not_found` there; 16 and
11 of them Active). The gap sits inside the round and Approved programs named above, never among the CSV's 9 and 9.

Source files: `kb/program_requirements_college/{crafton_hills,cerro_coso_community,clovis_community}/sources.json`
and `capture.json`; `kb/reference/not_in_catalog_round_2026-11-28.json`; `tmc/source_data/coci_program_export_2026-06-17.csv`.
The hunt rows: `kb/reference/item1_hunt_rows_2026-12-02.json` (`kb/_item1_round.py`).
