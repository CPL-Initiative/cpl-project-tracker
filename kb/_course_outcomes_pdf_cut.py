"""The PDF outline road's list-end cut, shared by the reader (kb/_course_outcomes_read.py pdf_parse) and the loader
(kb/_course_outcomes_load.py, for rows filed before the cut). Its own module so the loader, which the daily build runs,
never imports the reader: the reader walks its read folders, and no file the build runs may walk a tree
(tests/apply_concurrency_test.py, the not_inputs walk; S779)."""
from __future__ import annotations

import re

# Where a list ends: the content table's heading ends the item it falls in and every item after it (the table's own
# numbered units read on as more items: JLE 144 filed 10 SLOs, 5 of them content); the assessment trailer an SLO prints
# under itself ("Measure of assessment: ... Year assessed, or planned year of assessment: 2016", ART 10A) ends that
# item alone. pdf_items_cut is the one cut, in pdf_parse and in the loader for rows filed before it (S778).
PDF_TABLE_CUT = re.compile(r"\s*CONTENT,\s*STUDENT PERFORMANCE OBJECTIVES\b")
PDF_TRAILER_CUT = re.compile(r"\s*Measure of assessment\s*:")


def pdf_items_cut(items: list[str]) -> list[str]:
    """The items before the content table's heading (PDF_TABLE_CUT), the one it falls in cut there, and each item cut
    at its assessment trailer (PDF_TRAILER_CUT); an item left empty is dropped."""
    out = []
    for item in items or []:
        table = PDF_TABLE_CUT.search(item)
        text = item[:table.start()] if table else item
        trailer = PDF_TRAILER_CUT.search(text)
        text = (text[:trailer.start()] if trailer else text).strip()
        if text:
            out.append(text)
        if table:
            break
    return out
