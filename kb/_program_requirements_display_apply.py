#!/usr/bin/env python3
"""Apply a display build's receipt to program_requirement_records from a runner: only the programs whose facts changed.

WHY. kb/_build_roep_display.py writes each harvested program's display facts
twice: into cpl_pathways_roep_data.js for the page, and into a receipt
(kb/receipts/program_requirement_records_display_<date>_<build>.sql.gz, gzipped
from S398; earlier builds' are plain .sql) for the
table Sierra and the Records view read. Until S356 a session applied the
receipt through the Supabase connector's apply_migration, a batch of about
twenty statements a migration. That held for the pilot's 22 programs (185 KB).
A full college is a 2.2 MB receipt for Cerritos alone, and every college after
it adds another; pushed through a session, each one costs hundreds of thousands
of tokens and an afternoon of timeouts. So the receipt is applied where the
service key already lives: the college workflow's display job
(.github/workflows/program-requirements-college.yml, step=display).

WHAT IT APPLIES. The receipt of the build the page carries: the build stamp in
cpl_pathways_roep_data.js names it, so the table and the page agree by
construction, and a dispatch needs no input to get it right.

WHERE THE RECEIPT COMES FROM (S680, #3476). Git ignores the display receipts
(about 17 MB each; 1,531 MB of a 2.0 GB clone). The display job builds the
receipt from the branch's committed records (kb/_build_roep_display.py
--receipt-only, refused when its build differs from the page's), stores it in the
private cpl-receipts bucket and files its sha256 in kb/receipts/index/
(kb/_receipt_store.py store-display), and then runs this. --receipt NAME re-applies
one stored receipt instead (the display rollback, step=display force=NAME), and
--only-keys-from limits it to the keys an applied record sends back to that build. --apply reads the bucket
first and the repo copy second (an older build's committed receipt), and refuses
both unless their bytes carry the sha256 the index names: no apply without a
stored, checked receipt. --dry-run also reads a receipt the index does not name
yet (a session's own build), and says so. Each statement's
display JSON is applied exactly as the receipt prints it (the receipt is the
reviewed artifact; nothing here rebuilds it), with one PATCH a changed program on its
key, writing display and nothing else. The verdict trigger
(program_requirement_records_follow_verdict) re-applies the latest verdict
from record and checks, which a display write leaves alone, so a person's
Confirm survives. --college "<name>" applies only that college's statements.

HOW (S880; Sam, 2026-12-29: "no need to overwrite all with same data"). A program's
*facts* are its display without its two marks, build and built. Until S880 a run wrote
every row whose mark was not the new build's, which after a new build is every row:
run 52635073220 set out to write 20,411 rows again, eight at a time, for 14 new programs,
and the database stopped answering. The nine builds of December 28 and 29 changed 6,584
rows and planned 182,149 writes. Now:
  1. One paged read takes every row's key and display_facts_md5, the md5 of its facts
     that a trigger keeps beside them (kb/migrations/2026-12-29_s880_program_display_facts_md5.sql).
     It opens no display. A row with a display and no fingerprint yet has it filled first,
     FILL_ROWS a request: about 20 minutes on the first run, nothing after it. A row no fill
     named in its answer is read again, so a lost answer never leaves its facts unknown.
  2. The plan is the rows whose facts are not the receipt's. A row that holds the same facts
     is counted `already` and keeps its older mark: a mark names the build that last changed
     the row. So a run after a stopped one writes only what is left.
  3. What each planned row holds is read from the row by key, and the plan is filed in the
     applied record BEFORE the first write; a run canceled mid-write still leaves its rollback
     behind. A row that holds a display with no build mark is left alone, named and an error:
     no receipt could put it back.
  4. The writes go one at a time, at the pace the database keeps (Pace, below). After TRIES
     tries a row is an error.
  5. A second read, of the planned rows alone and by key, confirms which hold the receipt's
     facts. The applied record is finished from it, never from a write's response: a write
     whose response was lost still ends confirmed.
PACE. Every request waits its turn, with a short rest after each. An answer that fails or
takes over SLOW seconds is a strain: the rest grows from 5 seconds to 60 while strains last
and halves with each quick answer. STRAIN_STOP strains in a row, or RUN_SECONDS, stop the
run: it asks nothing more, files what it sent (state "stopped") and exits 1. The next run
picks up where it stood.
Missing keys are listed and reported, and are not fatal by themselves: the
run exits 1 when a planned row does not hold the receipt's facts afterward, or when
more statements are still missing than both 1% of them and 30 keys (the
wrong build), and 0 otherwise. A key missing at the first read that the confirming read finds
(a load inserted it mid-run) is listed as `present_now`: not written, run
again. A receipt with no statement (or none of --college's) is refused.

ROLLBACK (Rule 10 a2). The applied record beside the receipt (<receipt>.applied_<run>.json; a
re-run adds its attempt above 1, from GITHUB_RUN_ATTEMPT, and a --college run adds the
college's slug) files each planned row's before-build (from S695 the display job stores it in
cpl-receipts at display/applied/ and commits its index entry; --only-keys-from fetches a stored
one through that entry): a row that the read before the writes found with no display goes back
to null, and a row that held an older build goes back by re-applying that build's receipt. The
rollback names every row the run may have written: while the record is still a plan (state
"planned" or "unconfirmed"), every planned row; of a "stopped" run, every row it sent a write;
once confirmed, every planned row it sent a write, errored and unconfirmed rows included (a
PATCH that timed out can still commit after the confirming read), leaving out only a row never
tried and a row the server refused outright on every try (a 4xx other than 408 or 429) that the
confirming read shows still holding the facts it held before. Naming an unwritten row is safe:
putting it back to its before-build leaves it as it was. A row counted `already` was not
written by this run and is not in its rollback; the earlier run that wrote it holds it in its
own record. The record also files the fingerprint each planned row held (before_facts). A row
whose display was edited outside any build held other facts than its build's receipt, so
--only-keys-from leaves it alone, names it and exits 1: that row goes back by hand. A display
write on a checked program waits on Sam's go (his sheet 42 card 2 practice); the dispatch is
that go carried out, so the workflow never runs this on a push.

Usage, from the repo root:
  python3 kb/_program_requirements_display_apply.py --dry-run [--college NAME]
      name the build and receipt, parse every statement, write nothing (a
      receipt the index does not name yet is read from kb/receipts)
  python3 kb/_program_requirements_display_apply.py --apply [--run N] [--college NAME]
      apply it with SUPABASE_SERVICE_KEY and file the applied record

Guards: tests/program_requirements_display_apply_test.py, tests/display_receipt_store_test.py,
tests/program_display_facts_sql_proof.py (the trigger, in a throwaway Postgres).
"""
from __future__ import annotations

import argparse
import glob
import gzip
import hashlib
import http.client
import json
import os
import re
import socket
import sys
import time
import urllib.error
import urllib.parse
import tempfile
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
RECEIPTS = os.path.join(HERE, "receipts")
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import _receipt_store as S  # noqa: E402  (the one index and bucket)
from pg_jsonb_md5 import jsonb_md5  # noqa: E402  (a JSON value's md5 as Postgres prints it)

PAGE = os.path.join(ROOT, "cpl_pathways_roep_data.js")
SUPABASE_URL = os.environ.get("SUPABASE_URL", "https://hvuwhnbuahrtptokpqfh.supabase.co").rstrip("/")
TABLE = "program_requirement_records"
FACTS = "display_facts_md5"      # the md5 of display without its marks, kept by a trigger
MIGRATION = "kb/migrations/2026-12-29_s880_program_display_facts_md5.sql"
MARKS = ("build", "built")       # what a build stamps on every display; the rest of it is the facts
HOLDS = "&display=not.is.null"   # narrows a read to the rows that hold a display, and opens none
BUILD = re.compile(r'"build":\s*"([0-9a-f]{12})"')
HEAD = "insert into public.program_requirement_records "
JSON_AT = "r.checks, '"
KEY = re.compile(r"^::jsonb from public\.program_requirement_records r where r\.college = '((?:[^']|'')*)' "
                 r"and r\.control_number = '((?:[^']|'')*)' on conflict \(college, control_number\) "
                 r"do update set display = excluded\.display;\s*$")


def page_build(src: str | None = None) -> str:
    """The one build the page carries; refuses a page that mixes builds."""
    if src is None:
        with open(PAGE, encoding="utf-8") as fh:
            src = fh.read()
    builds = set(BUILD.findall(src))
    if len(builds) != 1:
        raise SystemExit("the page carries %d builds (%s); rebuild it before applying"
                         % (len(builds), ", ".join(sorted(builds)) or "none"))
    return builds.pop()


def receipt_for(build: str, folder: str = RECEIPTS) -> str:
    """The full receipt of a build, gzipped (S398 on) or plain. A delta receipt
    (its name ends _delta) writes only the rows that moved, so it never stands
    for the build."""
    hits = [p for pat in ("program_requirement_records_display_*_%s.sql", "program_requirement_records_display_*_%s.sql.gz")
            for p in glob.glob(os.path.join(folder, pat % build))
            if not os.path.basename(p).endswith(("_delta.sql", "_delta.sql.gz"))]
    if len(hits) != 1:
        raise SystemExit("%d full receipts name build %s in %s" % (len(hits), build, folder))
    return hits[0]


def stored_receipt(build: str | None, *, fetch=None, folder: str | None = None, index_path: str | None = None,
                   allow_unindexed: bool = False, name: str | None = None) -> dict:
    """The receipt of a build as {repo, local, entry, source}. `repo` is its name under
    kb/receipts (the applied record sits beside it), `local` the file holding its bytes.
    With an index entry: the bucket first (`fetch(object)` returns bytes), then the repo
    copy, and only bytes whose sha256 is the entry's; neither is refused. With none: a
    refusal, unless `allow_unindexed` (--dry-run), which reads the repo copy as before.
    `name` asks for one stored receipt by its file name instead (--receipt: a re-apply,
    the display rollback), whatever build the page carries."""
    folder = folder or RECEIPTS
    if name:
        entry = S.read_entry(name, index_path)
        if entry is None or entry.get("kind") != S.DISPLAY_KIND:
            raise SystemExit("REFUSING: kb/receipts/index/ names no stored display receipt %s" % name)
    else:
        entry = S.display_entry(build, S.load_index(index_path))
    if entry is None:
        if not allow_unindexed:
            raise SystemExit("REFUSING: kb/receipts/index/ names no stored receipt of build %s; the display "
                             "job stores it (kb/_receipt_store.py store-display) before it applies" % build)
        path = receipt_for(build, folder)
        return {"repo": path, "local": path, "entry": None, "source": "the repo, not stored yet"}
    repo = os.path.join(folder, entry["name"])
    tried = []
    if fetch is not None:
        try:
            data = fetch(entry["object"])
        except Exception as exc:
            data = None
            tried.append("the bucket: " + _first(exc))
        if data is not None:
            if S.sha256_bytes(data) == entry["sha256"]:
                data = S.file_bytes(entry, data)     # gunzipped when the move gzipped a plain .sql (S680)
                fd, local = tempfile.mkstemp(prefix="display_receipt_", suffix="_" + entry["name"],
                                             dir=os.environ.get("RUNNER_TEMP") or None)
                with os.fdopen(fd, "wb") as fh:
                    fh.write(data)
                return {"repo": repo, "local": local, "entry": entry,
                        "source": "%s/%s" % (entry["bucket"], entry["object"])}
            tried.append("the bucket: sha256 %s" % S.sha256_bytes(data))
    else:
        tried.append("the bucket: not read (no service key)")
    if os.path.exists(repo):
        got = S.sha256_file(repo)
        if got == (entry.get("repo_sha256") or entry["sha256"]):
            return {"repo": repo, "local": repo, "entry": entry, "source": os.path.relpath(repo, ROOT)}
        tried.append("the repo copy: sha256 %s" % got)
    else:
        tried.append("the repo copy: none")
    raise SystemExit("REFUSING: no copy of %s carries the sha256 its kb/receipts/index/ entry names (%s): %s"
                     % (entry["name"], entry["sha256"], "; ".join(tried)))


def _literal(line: str, start: int) -> tuple[str, int]:
    """The SQL string literal opening at line[start] (a quote), unescaped, and
    the index just past its closing quote. A doubled quote is a quote."""
    out, i = [], start + 1
    while i < len(line):
        ch = line[i]
        if ch == "'":
            if i + 1 < len(line) and line[i + 1] == "'":
                out.append("'")
                i += 2
                continue
            return "".join(out), i + 1
        out.append(ch)
        i += 1
    raise ValueError("an unterminated string literal")


def parse(text: str) -> list[dict]:
    """Every statement of a display receipt as {college, control_number,
    display}. A line that is neither a comment nor a statement of the receipt's
    one shape stops the parse: what applies is exactly what was reviewed."""
    rows = []
    for n, line in enumerate(text.splitlines(), 1):
        if not line.strip() or line.startswith("--"):
            continue
        if not line.startswith(HEAD):
            raise ValueError("line %d is not a display statement" % n)
        at = line.find(JSON_AT)
        if at < 0:
            raise ValueError("line %d carries no display literal" % n)
        raw, end = _literal(line, at + len(JSON_AT) - 1)
        m = KEY.match(line[end:])
        if not m:
            raise ValueError("line %d does not end on one program's key" % n)
        rows.append({"college": m.group(1).replace("''", "'"),
                     "control_number": m.group(2).replace("''", "'"),
                     "display": json.loads(raw)})
    return rows


def facts_md5(display: dict) -> str:
    """The fingerprint of a display's facts: equal to the display_facts_md5 its row holds."""
    return jsonb_md5({k: v for k, v in display.items() if k not in MARKS})


def _request(method: str, path_qs: str, key: str, body: dict | None = None) -> list:
    req = urllib.request.Request(
        SUPABASE_URL + "/rest/v1/" + path_qs,
        data=json.dumps(body).encode() if body is not None else None,
        headers={"apikey": key, "Authorization": "Bearer " + key, "Content-Type": "application/json",
                 "Prefer": "return=representation"},
        method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            return json.loads(resp.read().decode() or "[]")
    except urllib.error.HTTPError as exc:
        # What the database said (a missing column, a statement timeout) is in the body.
        said = exc.read().decode("utf-8", "replace")[:300]
        raise urllib.error.HTTPError(path_qs, exc.code, "%s %s" % (exc.reason, said), exc.headers, None) from None


def _where(college: str, control_number: str) -> str:
    return "college=eq.%s&control_number=eq.%s" % (urllib.parse.quote(college, safe=""),
                                                   urllib.parse.quote(control_number, safe=""))


PAGE_ROWS = 1000      # PostgREST's max-rows; a page is ordered by the key, so pages never shear
KEY_ROWS = 100        # rows one request asks for by key
FILL_ROWS = 50        # rows whose fingerprint one request fills; each one's display is opened once
TRIES = 4             # one request, at most
ERROR_STOP = 50       # past this many failed writes the rest are not tried (a dead key or host)
READ_REST, WRITE_REST, FILL_REST = 0.5, 0.1, 2.0   # seconds of rest after each request
SLOW = 3.0            # an answer slower than this is a strain: the pages' own reads give up at 3 seconds
REST_FIRST, REST_MOST = 5.0, 60.0                  # the rest after a strain, doubling between them
STRAIN_STOP = 8       # strains in a row that stop the run
RUN_SECONDS = 100 * 60   # the job ends at 120 minutes; the run stops itself first, with its record filed
MISSING_LINE = 0.01   # more than 1% of the statements missing means the wrong build,
MISSING_FLOOR = 30    # and more than 30 keys, so a small college's few gone rows do not fail it
RECHECK_MAX = 300     # missing keys read again by key; past this the build is wrong anyway
SHOW = 30             # missing keys printed


def _key(college: str, control_number: str) -> str:
    return "%s|%s" % (college, control_number)


def _first(exc: BaseException) -> str:
    return (str(exc).splitlines() or [""])[0][:300] or type(exc).__name__


def _transient(exc: BaseException) -> bool:
    """A 5xx, a 408 or 429, a timeout or a dropped connection is worth another
    try; any other 4xx is not."""
    if isinstance(exc, urllib.error.HTTPError):
        return exc.code >= 500 or exc.code in (408, 429)
    return isinstance(exc, (urllib.error.URLError, TimeoutError, socket.timeout, ConnectionError,
                            http.client.HTTPException))


class Stopped(RuntimeError):
    """The database kept failing, or the run's time is over: ask it nothing more."""


class Pace:
    """Every request of a run, one at a time and never faster than the database answers. ask() rests after each;
    a strain (a failed answer, or one slower than SLOW) doubles the rest up to REST_MOST, a quick answer halves it,
    and STRAIN_STOP strains in a row, or RUN_SECONDS, raise Stopped before the next request goes out."""

    def __init__(self, request, sleep, clock, log):
        self.request, self.sleep, self.clock, self.log = request, sleep, clock, log
        self.began, self.sent, self.strains, self.slowed, self.rest, self.last = clock(), 0, 0, 0.0, 0.0, ""

    def _turn(self) -> None:
        if self.strains >= STRAIN_STOP:
            raise Stopped("%d answers in a row failed or took over %d seconds; the last: %s"
                          % (self.strains, SLOW, self.last))
        if self.clock() - self.began + self.rest > RUN_SECONDS:
            raise Stopped("the run's %d minutes are over" % (RUN_SECONDS / 60))
        if self.rest:
            self.sleep(self.rest)
        self.sent += 1

    def ask(self, method: str, path_qs: str, body: dict | None = None, rest: float = READ_REST) -> list:
        """The answer, in at most TRIES tries. A refusal (a 4xx) is no strain and is raised at once, its
        `first_try` saying whether an earlier try might still land."""
        for i in range(TRIES):
            self._turn()
            at, failed = self.clock(), None
            try:
                got = self.request(method, path_qs, body)
            except Exception as exc:
                if not _transient(exc):
                    self.rest, exc.first_try = max(rest, self.slowed), i == 0
                    raise
                failed = exc
            took = self.clock() - at
            if failed is None and took <= SLOW:
                self.strains, self.slowed = 0, self.slowed / 2 if self.slowed > 2 else 0.0
            else:
                self.strains, self.slowed = self.strains + 1, min(REST_MOST, max(REST_FIRST, self.slowed * 2))
                self.last = _first(failed) if failed else "a %s that took %.1f seconds" % (method, took)
                self.log("  strain %d of %d: %s; the next request waits %.0f s"
                         % (self.strains, STRAIN_STOP, self.last, self.slowed))
            self.rest = max(rest, self.slowed)
            if failed is None:
                return got
        raise failed


def _pg_quoted(v: str) -> str:
    """A value inside a PostgREST logic tree (or=(...)), double-quoted so a comma, a period or a parenthesis in a
    college's name is read as text; a double quote or backslash in it is escaped."""
    return '"%s"' % v.replace("\\", "\\\\").replace('"', '\\"')


def read_facts(ask, college: str | None = None) -> dict:
    """{key: display_facts_md5} for every row (one college's with `college`), in
    pages of PAGE_ROWS ordered by college and control number, read until an
    empty page, so a server capping a page lower than PAGE_ROWS still reads whole.
    No display is opened: about 2 MB for 20,433 rows.

    Each page starts after the last key of the one before (keyset), never at an offset: an offset page makes
    Postgres read and discard every row before it (run 44535255196; COBIx on #3556,
    f-display-confirm-read-unpaged-s685). college=gte repeats what the or= already says in the form the primary
    key's index can start from, so a page does not walk the colleges before it."""
    scope = "&college=eq.%s" % urllib.parse.quote(college, safe="") if college else ""
    out, last = {}, None
    while True:
        after = ""
        if last and college:
            after = "&control_number=gt.%s" % urllib.parse.quote(last[1], safe="")
        elif last:
            after = "&college=gte.%s&or=%s" % (urllib.parse.quote(last[0], safe=""), urllib.parse.quote(
                "(college.gt.%s,and(college.eq.%s,control_number.gt.%s))" % (
                    _pg_quoted(last[0]), _pg_quoted(last[0]), _pg_quoted(last[1])), safe=""))
        page = ask("GET", "%s?select=college,control_number,%s%s%s&order=college.asc,control_number.asc&limit=%d"
                   % (TABLE, FACTS, scope, after, PAGE_ROWS))
        if not page:
            return out
        keys = [_key(r["college"], r["control_number"]) for r in page]
        if all(k in out for k in keys):
            # A server that ignored the keyset filter would hand back the same page forever. The test is whether
            # the page holds a key not yet read, never an order compared here: the server's collation decides
            # "after", and Python's codepoint order need not agree (COBIx on #3564).
            raise RuntimeError("the page read did not advance past %s|%s" % last)
        for k, r in zip(keys, page):
            out[k] = r.get(FACTS)
        last = (page[-1]["college"], page[-1]["control_number"])


def _batches(rows: list, n: int) -> list:
    """The rows' keys as PostgREST filters, up to `n` of one college's each."""
    at = {}
    for r in rows:
        at.setdefault(r["college"], []).append(r["control_number"])
    return ["college=eq.%s&control_number=in.%s" % (
        urllib.parse.quote(c, safe=""), urllib.parse.quote("(%s)" % ",".join(_pg_quoted(x) for x in v[i:i + n]), safe=""))
        for c, v in at.items() for i in range(0, len(v), n)]


def read_keys(ask, rows: list, name: str, what: str, only: str = "") -> dict:
    """{key: what} for the rows of the table these name, `what` a PostgREST column read under `name`; `only`
    (HOLDS) narrows them, so a key not in the answer is one the filter left out."""
    return {_key(r["college"], r["control_number"]): r.get(name) for where in _batches(rows, KEY_ROWS)
            for r in ask("GET", "%s?select=college,control_number,%s:%s&%s%s" % (TABLE, name, what, where, only))}


def fill_facts(ask, rows: list, out: dict, log=print) -> None:
    """Into `out`, {key: fingerprint} of every row here that holds a display; a run stopped part way keeps what it has
    filled. The body names the column alone: its trigger works the value out from the display the row holds, and
    the display is not written.

    A fill whose answer was lost has landed, and asking again matches no row (COBIx on #5821), so each row no answer
    named is read by key. A row that holds a display and still has no fingerprint stops the run: its trigger is
    gone, and a plan made without fingerprints is every row."""
    batches = _batches(rows, FILL_ROWS)

    def take(got: dict) -> None:
        none = [k for k, v in got.items() if v is None]
        if none:
            raise RuntimeError("the fill left %s with a display and no fingerprint: its trigger is gone, so apply %s again"
                               % (", ".join(none[:3]), MIGRATION))
        out.update(got)

    for i, where in enumerate(batches, 1):
        take({_key(r["college"], r["control_number"]): r.get("facts") for r in ask(
            "PATCH", "%s?select=college,control_number,facts:%s&%s%s&%s=is.null" % (TABLE, FACTS, where, HOLDS, FACTS),
            {FACTS: None}, FILL_REST)})
        if i % 100 == 0:
            log("  fingerprints: %d of %d requests" % (i, len(batches)))
    take(read_keys(ask, [r for r in rows if _key(r["college"], r["control_number"]) not in out], "facts", FACTS, HOLDS))


def _rollback(before: dict, keys: list) -> dict:
    held = sorted({before[k] for k in keys if before[k]})
    return {
        "to_null": [k for k in keys if before[k] is None],
        "reapply": {b: [k for k in keys if before[k] == b] for b in held},
        "how": "set display to null for to_null; for each build in reapply, re-apply that build's "
               "full receipt to those keys: the one kb/receipts/index/ names (stored in cpl-receipts, "
               "from S680), or a committed kb/receipts/program_requirement_records_display_*_<build>.sql(.gz).",
    }


def _file(rec: dict, out: str | None) -> None:
    if not out:
        return
    tmp = out + ".tmp"
    with open(tmp, "w") as fh:
        json.dump(rec, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    os.replace(tmp, out)


def apply(rows: list[dict], build: str, receipt: str, run: str | None, request=None, *,
          out: str | None = None, college: str | None = None, sleep=time.sleep, clock=time.monotonic,
          log=print, stored: dict | None = None) -> dict:
    """Read every row's fingerprint, file the plan (the rows whose facts are not the
    receipt's) to `out`, write them one at a time, then confirm them by key and
    finish the record from that read. Returns the applied record;
    `request(method, path_qs, body)`, `sleep` and `clock` are injectable for the test.
    `stored` (stored_receipt's answer) names the receipt by its kb/receipts name,
    its object and its sha256, where `receipt` may be a fetched copy."""
    request = request or (lambda m, p, b=None: _request(m, p, os.environ["SUPABASE_SERVICE_KEY"], b))
    with open(receipt, "rb") as fh:
        md5 = hashlib.md5(fh.read()).hexdigest()
    rec = {
        "build": build, "receipt": os.path.relpath(receipt, ROOT), "receipt_md5": md5, "run": run,
        "scope": college or "the whole build", "compared_by": FACTS,
        "at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "state": "planned", "statements": len(rows), "already": 0, "filled": 0, "planned": 0, "written": None,
        "missing": [], "present_now": [], "errors": [], "unconfirmed": [], "before": {}, "before_facts": {},
        "rollback": _rollback({}, []),
    }
    if stored and stored.get("entry"):
        rec["receipt"] = os.path.relpath(stored["repo"], ROOT)
        rec["receipt_sha256"] = stored["entry"]["sha256"]
        rec["receipt_object"] = "%s/%s" % (stored["entry"]["bucket"], stored["entry"]["object"])
        rec["receipt_read_from"] = stored["source"]
    by_key = {}
    for r in rows:
        by_key.setdefault(_key(r["college"], r["control_number"]), r)
    want = {k: facts_md5(r["display"]) for k, r in by_key.items()}
    pace = Pace(request, sleep, clock, log)

    def named(keys):
        return [by_key[k] for k in keys]

    # 1. The fingerprints, in pages; a key the pages lack is read again by key, and a missing fingerprint is filled.
    filled = {}
    try:
        held = read_facts(pace.ask, college)
        missing = [k for k in by_key if k not in held]
        if len(missing) <= RECHECK_MAX:
            held.update(read_keys(pace.ask, named(missing), "facts", FACTS))
        bare = [k for k in by_key if k in held and held[k] is None]
        if bare:
            log("fingerprints: %d rows hold none yet; filled %d a request, a rest after each" % (len(bare), FILL_ROWS))
            fill_facts(pace.ask, named(bare), filled, log)
            held.update(filled)
        # 2. The plan, by facts. What each of its rows holds is read from the row itself, for the rollback: a row goes
        #    back to null only when that read finds no display, never because a fingerprint is not known.
        plan = [k for k in by_key if k in held and held[k] != want[k]]
        builds = read_keys(pace.ask, named(plan), "build", "display->>build", HOLDS)
        unmarked = [k for k in plan if k in builds and not builds[k]]
        plan = [k for k in plan if k not in builds or builds[k]]
    except Exception as exc:
        why = _first(exc)
        if FACTS in why and isinstance(exc, urllib.error.HTTPError):
            why = "%s has no %s column yet: apply %s first (%s)" % (TABLE, FACTS, MIGRATION, why)
        rec["state"], rec["filled"] = "not started", len(filled)
        rec["errors"].append({"key": None, "error": "the before-read: " + why})
        _file(rec, out)
        return rec
    before = {k: builds.get(k) for k in plan}
    rec["filled"] = len(filled)
    rec["missing"] = [k for k in by_key if k not in held]
    rec["already"] = len(by_key) - len(rec["missing"]) - len(plan) - len(unmarked)
    rec["planned"], rec["before"], rec["rollback"] = len(plan), before, _rollback(before, plan)
    rec["before_facts"] = {k: held[k] for k in plan}
    # A display that names no build is on no receipt, so nothing could put it back: it is left alone and named.
    alone = [{"key": k, "error": "holds a display that names no build, so no receipt could put it back: not written"}
             for k in unmarked]
    rec["errors"], rec["unconfirmed"] = alone, unmarked

    # 3. The plan is the rollback until the confirming read; it is filed before the first write.
    _file(rec, out)
    log("plan: %d to write, %d already hold build %s's facts, %d missing%s"
        % (len(plan), rec["already"], build, len(rec["missing"]),
           ", %d left alone: a display that names no build" % len(unmarked) if unmarked else ""))

    # 4. The writes, one at a time.
    failed, stopped = {}, None
    sent, refused = set(), set()     # sent a write; refused by a 4xx on its only try, so none can land late
    for n, k in enumerate(plan, 1):
        if len(failed) >= ERROR_STOP:
            failed[k] = "not tried: %d writes had failed" % ERROR_STOP
            continue
        asked, err = pace.sent, None
        try:
            back = pace.ask("PATCH", "%s?select=control_number&%s" % (
                TABLE, _where(by_key[k]["college"], by_key[k]["control_number"])), {"display": by_key[k]["display"]}, WRITE_REST)
            err = None if len(back) == 1 else "the write matched %d rows" % len(back)
        except Stopped as exc:
            stopped = _first(exc)
        except Exception as exc:
            err = _first(exc)
            if isinstance(exc, urllib.error.HTTPError) and getattr(exc, "first_try", False):
                refused.add(k)
        if pace.sent > asked:
            sent.add(k)
        if stopped:
            break
        if err:
            failed[k] = err
        if n % 500 == 0:
            log("  %d of %d written or tried, %d failed" % (n, len(plan), len(failed)))
    if stopped:
        # A database that keeps failing is asked nothing more, the confirming read included.
        rec["state"] = "stopped"
        rec["errors"] = alone + [{"key": k, "error": failed[k]} for k in plan if k in failed]
        rec["errors"].append({"key": None, "error": stopped})
        rec["unconfirmed"] = unmarked + plan
        rec["rollback"] = _rollback(before, [k for k in plan if k in sent])
        rec["sent"] = len(sent)
        _file(rec, out)
        return rec

    # 5. Confirm from a fresh read of the planned rows, never from the writes' responses. The few missing keys go
    #    with them: a load may have inserted one mid-run.
    try:
        post = read_keys(pace.ask, named(plan + (rec["missing"] if len(rec["missing"]) <= RECHECK_MAX else [])),
                         "facts", FACTS)
    except Exception as exc:
        rec["state"] = "unconfirmed"
        rec["errors"] = alone + [{"key": k, "error": failed[k]} for k in plan if k in failed]
        rec["errors"].append({"key": None, "error": "the confirming read: " + _first(exc)})
        rec["unconfirmed"] = unmarked + plan
        _file(rec, out)
        return rec
    ok = {k for k in plan if post.get(k) == want[k]}
    rec["state"] = "confirmed"
    rec["written"] = len(ok)
    rec["errors"] = alone + [{"key": k, "error": failed[k], "confirmed": k in ok} for k in plan if k in failed]
    rec["unconfirmed"] = unmarked + [k for k in plan if k not in ok]
    rec["present_now"] = [k for k in rec["missing"] if k in post]
    # Every row the run may have written: each one sent a write, but a row the server
    # refused outright that still holds its earlier facts. A timed-out write can land late.
    rec["rollback"] = _rollback(before, [k for k in plan if k in sent
                                         and not (k in refused and k in post and post[k] == held[k])])
    rec["finished"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    _file(rec, out)
    return rec


def exit_code(rec: dict) -> int:
    """1 when the run stopped or did not confirm, when a planned row does not hold the
    receipt's facts after it (an error the confirming read resolved is not one), or when
    more are still missing than both 1% of the statements and 30 keys; 0 otherwise. A key a load
    inserted mid-run (present_now) is not missing; the next run writes it."""
    return 1 if rec["state"] != "confirmed" or rec["unconfirmed"] or over_line(rec) else 0


def still_missing(rec: dict) -> list:
    now = set(rec.get("present_now", []))
    return [k for k in rec["missing"] if k not in now]


def over_line(rec: dict) -> bool:
    """The wrong-build line: more missing than 1% of the statements and more
    than MISSING_FLOOR keys, so a small --college run is not failed by the
    few keys the table no longer holds."""
    return len(still_missing(rec)) > max(MISSING_LINE * rec["statements"], MISSING_FLOOR)


def read_receipt(path: str) -> str:
    if path.endswith(".gz"):
        with gzip.open(path, "rt", encoding="utf-8") as fh:
            return fh.read()
    with open(path, encoding="utf-8") as fh:
        return fh.read()


def applied_path(receipt: str, run: str | None, college: str | None = None, attempt: str | None = None) -> str:
    """<receipt stem>.applied_<run>[_<attempt>][_<college slug>].json; the
    attempt only above 1, so a re-run of one workflow run never writes over
    the first attempt's record."""
    stem = receipt[:-len(".gz")] if receipt.endswith(".gz") else receipt
    tag = "_%d" % int(attempt) if attempt and str(attempt).isdigit() and int(attempt) > 1 else ""
    slug = "_" + re.sub(r"[^a-z0-9]+", "-", college.lower()).strip("-") if college else ""
    return stem[:-len(".sql")] + ".applied_%s%s%s.json" % (run or "local", tag, slug)


class _Reader:
    """`fetch` (the bucket's get) as the storage S.local_or_stored reads from."""

    def __init__(self, get):
        self.get = get


def main(argv: list[str] | None = None, request=None, sleep=time.sleep, fetch=None, clock=time.monotonic) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    mode = ap.add_mutually_exclusive_group(required=True)
    mode.add_argument("--dry-run", action="store_true", help="parse the receipt; write nothing")
    mode.add_argument("--apply", action="store_true", help="write it with SUPABASE_SERVICE_KEY")
    ap.add_argument("--run", default=os.environ.get("GITHUB_RUN_ID"))
    ap.add_argument("--attempt", default=os.environ.get("GITHUB_RUN_ATTEMPT"),
                    help="the run's attempt; above 1 it joins the applied record's name")
    ap.add_argument("--college", help="apply only this college's statements, as the receipt names it")
    ap.add_argument("--receipt", help="re-apply this stored receipt (its file name in kb/receipts/index/) "
                                      "instead of the page's build: the display rollback")
    ap.add_argument("--only-keys-from", help="with --receipt: only the keys an applied record's rollback "
                                             "sends back to that receipt's build (rollback.reapply)")
    args = ap.parse_args(argv)
    if args.only_keys_from and not args.receipt:
        print("REFUSING: --only-keys-from names the keys to put back to a stored receipt; name it with --receipt")
        return 1
    build, edited = None, []
    if args.receipt:
        named = S.read_entry(args.receipt)
        if named is None or named.get("kind") != S.DISPLAY_KIND:
            print("REFUSING: kb/receipts/index/ names no stored display receipt %s" % args.receipt)
            return 1
        build = named["build"]
        print("re-applying the stored receipt %s (build %s), not the page's build" % (args.receipt, build))
    else:
        build = page_build()
    key = os.environ.get("SUPABASE_SERVICE_KEY")
    if args.apply and request is None and not key:
        print("SUPABASE_SERVICE_KEY is not set; the display write takes the service role.")
        return 2
    if fetch is None and key:
        fetch = S.Storage(key).get
    try:
        stored = stored_receipt(build, fetch=fetch, allow_unindexed=args.dry_run and not args.receipt,
                                name=args.receipt)
    except SystemExit as exc:
        print(exc)
        return 1
    receipt = stored["local"]
    print("receipt of build %s read from %s" % (build, stored["source"]))
    rows = parse(read_receipt(receipt))
    if not rows:
        print("REFUSING: the receipt of build %s (%s) holds no statement" % (build, os.path.relpath(stored["repo"], ROOT)))
        return 1
    stale =[r["control_number"] for r in rows if (r["display"] or {}).get("build") != build]
    if stale:
        print("REFUSING: %d statements carry another build than %s (first: %s)" % (len(stale), build, stale[0]))
        return 1
    keys = [_key(r["college"], r["control_number"]) for r in rows]
    if len(set(keys)) != len(keys):
        print("REFUSING: %d keys appear in more than one statement, so a row would have two sets of facts"
              % (len(keys) - len(set(keys))))
        return 1
    if args.only_keys_from:
        # From S695 an applied record may live in cpl-receipts with only its index entry in the tree:
        # local_or_stored() fetches it (checked by sha256) to a temporary folder, never into kb/receipts.
        try:
            keys_from = S.local_or_stored(args.only_keys_from, _Reader(fetch) if fetch else None)
        except SystemExit as exc:
            print(exc)
            return 1
        with open(keys_from, encoding="utf-8") as fh:
            doc = json.load(fh)
        back = ((doc.get("rollback") or {}).get("reapply") or {}).get(build) or []
        if not back:
            print("REFUSING: %s sends no key back to build %s" % (args.only_keys_from, build))
            return 1
        want = set(back)
        rows = [r for r in rows if _key(r["college"], r["control_number"]) in want]
        print("only the %d keys %s sends back to build %s (%d of them in the receipt)"
              % (len(want), os.path.relpath(os.path.abspath(args.only_keys_from), ROOT), build, len(rows)))
        was = doc.get("before_facts") or {}
        edited = [k for k, r in ((_key(r["college"], r["control_number"]), r) for r in rows)
                  if was.get(k) and was[k] != facts_md5(r["display"])]
        if edited:
            print("LEFT ALONE: %d rows held other facts than this receipt's (their display was edited outside a "
                  "build), so it is not their undo; put them back by hand: %s" % (len(edited), ", ".join(edited[:SHOW])))
            rows = [r for r in rows if _key(r["college"], r["control_number"]) not in set(edited)]
        if not rows:
            print("REFUSING: the receipt holds none of those keys")
            return 1
    if args.college:
        rows = [r for r in rows if r["college"] == args.college]
        if not rows:
            print("REFUSING: no statement of build %s names the college %r" % (build, args.college))
            return 1
    print("build %s: %s, %d statements%s" % (build, os.path.relpath(stored["repo"], ROOT), len(rows),
                                             " of %s" % args.college if args.college else ""))
    if args.dry_run:
        return 0
    out = applied_path(stored["repo"], args.run, args.college, args.attempt)
    rec = apply(rows, build, receipt, args.run, request, out=out, college=args.college,
                sleep=sleep, clock=clock, stored=stored)
    gone, now = still_missing(rec), rec.get("present_now", [])
    if gone:
        print("missing %d (no row holds the key): %s%s" % (len(gone), ", ".join(gone[:SHOW]),
                                                         ", ..." if len(gone) > SHOW else ""))
    if now:
        print("present now, not written: run again (%d, a load inserted them mid-run): %s%s"
              % (len(now), ", ".join(now[:SHOW]), ", ..." if len(now) > SHOW else ""))
    print("%s: written %s of %d planned; %d already; missing %d; errors %d (%d resolved by the confirming read); "
          "not confirmed %d" % (rec["state"], rec["written"] if rec["written"] is not None else "unknown",
                                rec["planned"], rec["already"], len(rec["missing"]), len(rec["errors"]),
                                sum(1 for e in rec["errors"] if e.get("confirmed")), len(rec["unconfirmed"])))
    for e in rec["errors"][:SHOW]:
        print("  error %s: %s" % (e["key"], e["error"]))
    if rec["state"] == "not started":
        print("NOT STARTED: no display was written. Fingerprints known to be filled: %d; they stay. Run the step again "
              "when the cause above is gone." % rec["filled"])
    if rec["state"] == "stopped":
        print("STOPPED: %d of the %d planned rows were sent a write. Run the step again when the database answers: "
              "it writes only what is left." % (rec["sent"], rec["planned"]))
    if over_line(rec):
        print("FAIL: more than 1%% of the statements, and more than 30, are missing (%d of %d); "
              "is this the build the table holds?"
              % (len(gone), rec["statements"]))
    return 1 if edited else exit_code(rec)


if __name__ == "__main__":
    sys.exit(main())
