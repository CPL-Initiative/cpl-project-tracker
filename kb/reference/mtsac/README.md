# Mt. SAC WebCMS course outline extract

`MtSACOfficialCORs.json.gz` holds Mt. San Antonio College's official course outlines, extracted from Mt. SAC's WebCMS
by Pedro and delivered on 2026-12-02 at Sam's request as `MtSACOfficialCORs.json`. The file is kept byte for byte,
CRLF line ends included, inside `gzip -n -9`: the 7 MB JSON is over the repo size guard's 5 MB file limit
(`scripts/repo_size_guard.py`). `gunzip -c MtSACOfficialCORs.json.gz | sha256sum` prints the sha256 below.

- Source: Pedro, Mt. SAC WebCMS extract
- Date: 2026-12-02
- sha256 (unzipped): `71810d03f9aa668a9988cfe6c48ad0ef89fb86d40ce9b594d6620083b506f8c5` (7,021,337 bytes)
- Records: 2,123

CourseObjectives is a union of objectives, topics and assignments; no SLO text.

`kb/_mtsac_webcms_convert.py` writes the course_outcomes read files from it
(`kb/course_outcomes/mtsac_webcms/`, kind objective) and the conversion receipt
(`kb/receipts/course_outcomes_mtsac_webcms_convert_<run>.json`). It checks the sha256 and the record count before it
reads a row. The SLOs come from Mt. SAC's SLO pages (`kb/course_outcomes/mtsac/`), keyed by the same course code. The
reader (`mtsac_courses` in `kb/_course_outcomes_read.py`) takes its courses from this list too, so no course is asked
for under a shortened code. The page address is each outline's `_SLOLink`, except where the SLO site's own course list
(filed by trial 52517960503) spells the course another way: the site matches an address to the letter.
