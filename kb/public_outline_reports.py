#!/usr/bin/env python3
"""Which outline reports a curriculum host lets anyone read: one rule, in one place (S881).

A curriQunet or CurricUNET host answers its public search with a list of reports for each course (MetaReports). Each
report has an id, a title and the host's own mark, IsPublicReport. Every index and every read takes a report only
where that mark is true. A report marked otherwise is never asked for, whatever its title says. Where the host marks
no outline report of a college public, the college's outlines wait on the college.

  is_public(report)          the mark on one report of the host's list
  marks_of(index)            {report id: True or False}, as one filed index records them
  marks_on_file(host)        {report id: True or False} over every filed index of a host, the newest first
  public_only(index, filed)  the index with only the addresses a read may ask for, and what it left out
  open_index(path)           a filed index, opened by that rule
  none_public(index)         why a read has nothing to ask for, or None

An index filed since this rule holds PUBLIC_ONLY and lists public reports alone. One filed before it lists every
report whose title fits, and holds the marks of its first row (sample_row): an address counts there only where a filed
index of the same host marks its report public. An address no filed index marks is left out as "no mark on file", and
a fresh index of the host files the marks. The newest index that lists a report decides.

The index, the outline reader, the outline census and the SLO queue import this file; none keeps a copy of the rule.
"""
from __future__ import annotations

import glob
import json
import os
import re
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
INDEX_DIR = os.path.join(HERE, "course_outline_index")

PUBLIC_MARK = "IsPublicReport"
PUBLIC_ONLY = "public_reports_only"
# The hosts whose search returns a list of reports for each course.
REPORT_HOSTS = (".curriqunet.com", ".curricunet.com")
REPORT_ID = re.compile(r"[?&]reportId=(\d+)", re.I)
NOT_PUBLIC, NO_MARK = "not_public", "no_mark"
# Why one course has no address to ask for (why_held).
WHYS = ("the host marks no outline report of this course public",
        "no filed index says whether the host marks this course's outline report public")


def is_public(rep: dict) -> bool:
    """True only where the host's own mark is true: a missing mark, a word or a number is not one."""
    return (rep or {}).get(PUBLIC_MARK) is True


def host_of(index: dict) -> str:
    return urllib.parse.urlparse(str((index or {}).get("url") or "")).netloc.lower()


def lists_reports(index: dict) -> bool:
    """Whether the index comes from a host whose search lists each course's reports with their marks. A list of PDFs
    or a catalog route has none, and passes through unchanged."""
    return host_of(index).endswith(REPORT_HOSTS)


def report_id(address: str) -> int | None:
    m = REPORT_ID.search(str(address or ""))
    return int(m.group(1)) if m else None


def marks_of(index: dict) -> dict[int, bool]:
    """{report id: True or False} as one filed index records them: its report_titles where they hold the mark, else its
    sample row. A report some rows mark public and some do not reads as not public here."""
    out: dict[int, bool] = {}
    for t in (index or {}).get("report_titles") or []:
        if "public" in t and t.get("id") is not None:
            out[t["id"]] = out.get(t["id"], True) and t["public"] is True
    for rep in ((index or {}).get("sample_row") or {}).get("MetaReports") or []:
        if rep.get("Id") is not None:
            out.setdefault(rep["Id"], is_public(rep))
    return out


def _age(index: dict) -> tuple:
    run = str((index or {}).get("run") or "")
    return (int(run) if run.isdigit() else -1, str((index or {}).get("at") or ""))


def _pooled(indexes) -> dict[int, bool]:
    """The marks of several indexes of one host: the newest that lists a report decides."""
    out: dict[int, bool] = {}
    for d in sorted(indexes, key=_age, reverse=True):
        for i, m in marks_of(d).items():
            out.setdefault(i, m)
    return out


def public_only(index: dict, filed=()) -> dict:
    """The index with only the report addresses a read may ask for. filed: every filed index of its host.

    An entry that loses an address says so (withheld: {"not_public" or "no_mark": [report ids]}), so a course with no
    public report is counted and named, never dropped in silence. The same object comes back where nothing is left out."""
    if not lists_reports(index) or not isinstance(index.get("index"), dict):
        return index
    own = index.get(PUBLIC_ONLY) is True
    marks = _pooled([d for d in filed if _age(d) > _age(index)] if own else list(filed) + [index])
    out, changed = {}, False
    for code, entries in index["index"].items():
        kept = []
        for e in entries or []:
            left = {}
            reports = []
            for address in e.get("reports") or []:
                rid = report_id(address)
                mark = marks.get(rid, True if own and rid is not None else None)
                if mark is True:
                    reports.append(address)
                else:
                    left.setdefault(NOT_PUBLIC if mark is False else NO_MARK, []).append(rid)
            if left:
                changed = True
                held = {k: list(v) for k, v in (e.get("withheld") or {}).items()}
                for k, v in left.items():
                    held[k] = held.get(k, []) + v
                e = dict(e, reports=reports, withheld=held)
            kept.append(e)
        out[code] = kept
    return dict(index, index=out) if changed else index


def standing(index: dict) -> dict[str, int]:
    """Of an index's course codes: how many have a public report (public), and of those with none, how many have an
    outline report the host marks not public (not_public) or one no filed index marks (no_mark)."""
    out = {"public": 0, NOT_PUBLIC: 0, NO_MARK: 0}
    for entries in ((index or {}).get("index") or {}).values():
        held = [e.get("withheld") or {} for e in entries or []]
        if any(e.get("reports") for e in entries or []):
            out["public"] += 1
        elif any(h.get(NOT_PUBLIC) for h in held):
            out[NOT_PUBLIC] += 1
        elif any(h.get(NO_MARK) for h in held):
            out[NO_MARK] += 1
    return out


def why_held(entries: list[dict]) -> str | None:
    """Why a course with no address to ask for has none, where its index held some back; else None."""
    held = [e.get("withheld") or {} for e in entries or []]
    if any(e.get("reports") for e in entries or []):
        return None
    if any(h.get(NOT_PUBLIC) for h in held):
        return WHYS[0]
    if any(h.get(NO_MARK) for h in held):
        return WHYS[1]
    return None


def none_public(index: dict) -> str | None:
    """Why a read of this index has nothing to ask for, where that is the rule's doing: the college's outlines wait on
    the college, or the host needs a fresh index. None where a public report is listed, or the index lists no report."""
    n = standing(index)
    if n["public"] or not (n[NOT_PUBLIC] or n[NO_MARK]):
        return None
    if n[NOT_PUBLIC]:
        return ("%s marks no outline report public (%d courses list one): these outlines wait on the college"
                % (host_of(index), n[NOT_PUBLIC]))
    return ("no filed index says which outline reports %s marks public (%d courses list one): a fresh index first"
            % (host_of(index), n[NO_MARK]))


def filed_indexes(index_dir: str | None = None, host: str | None = None) -> list[dict]:
    """Every filed index of one host (or of every host), oldest run first."""
    out = []
    for path in glob.glob(os.path.join(index_dir or INDEX_DIR, "index_*.json")):
        try:
            with open(path, encoding="utf-8") as f:
                d = json.load(f)
        except (OSError, ValueError):
            continue
        if isinstance(d, dict) and (host is None or host_of(d) == host):
            out.append(d)
    return sorted(out, key=_age)


def marks_on_file(host: str, index_dir: str | None = None) -> dict[int, bool]:
    """{report id: True or False} for one host, over every filed index of it: the newest that lists a report decides.
    For a link a page shows: a report marked otherwise is never opened, even where a page links to it."""
    host = str(host or "").lower()
    return _pooled(filed_indexes(index_dir, host)) if host.endswith(REPORT_HOSTS) else {}


def open_index(path: str, filed=None) -> dict:
    """A filed index as a read may use it. filed: the indexes of its host where the caller holds them; else those filed
    beside it."""
    with open(path, encoding="utf-8") as f:
        index = json.load(f)
    if not lists_reports(index):
        return index
    if filed is None:
        filed = filed_indexes(os.path.dirname(os.path.abspath(path)), host_of(index))
    return public_only(index, filed)
