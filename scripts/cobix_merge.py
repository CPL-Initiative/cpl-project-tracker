#!/usr/bin/env python3
"""Merge a tracker pull request once its `test` passed and, for a high-risk PR, COBIx's clearance is posted (S759,
2026-12-01; tiers S791, 2026-12-10; no Ready line for a low-risk PR, S792).

The tiers (Sam, 2026-12-10, about 3:10 PM PT, in session: "yes, go ahead with the procedure changes and if you can
think of anything else to be more aggressive on iteration speed, add it as well"). The tier comes from the PR's
changed files (the REST files endpoint, new and old names) and its labels; the sweep logs the tier and the matched
path on every line.
  - HIGH-RISK when any changed file matches HIGH_RISK_PATHS: kb/migrations/** (`.apply` included) and *.sql; the
    funding figures and text colleges see, kb/funding_config_edits_out/**, funding/**, funding-model/**,
    cpl_funding*.js, cpl_funding_public.html and edit_page.js; a data-write plan or apply path, kb/*_apply/** and *_apply.py; security (auth,
    RLS, sign-in and reviewer-list checks; COBIx relaying Sam's 2:41 PM PT review-by-risk ruling), the Edge Functions
    with Sierra's and their auth helpers, chatbox/supabase/functions/**, the sign-in and session code, cpl_session.js,
    reviewer_signin.js and team_phrase*.js, and the Worker, cloudflare-worker-proxy.js (an RLS policy is *.sql); the
    gate itself, .github/workflows/** and scripts/cobix_merge.py. Or when the PR carries the `cobix-review` label.
    Or, derived and never hand-listed (COBIx's blocker on #4549): a file a database-writing workflow triggers on or
    runs. In every workflow on main that names a database secret (DB_SECRET: SUPABASE_SERVICE*, SUPABASE_DB*,
    DATABASE_URL, service_role), each `paths:` entry and each script a `run:` step calls is high-risk, unless it is on
    ADD_ONLY, the add-only loads, each listed with its undo (db_write_paths()). It needs COBIx's
    anchored verdict, exactly as before (below).
  - LOW-RISK, everything else. It needs no clearance line: a non-draft PR with `test` green on its current head is
    ready (Sam, 2026-12-10, 5:02 PM PT: "for low-risk PRs, a non-draft PR with a green test on its current head counts
    as ready; drop the separate Ready comment requirement in scripts/cobix_merge.py and stop posting Ready lines on
    low-risk PRs. A COBIx Blockers still holds. Keep draft as the way to say 'not done yet'."). A draft is not done
    yet. While COBIx's newest verdict is `Verdict: Blockers` on the head or a commit it carries over to (a Blockers
    comment that names no SHA counts as the head's), the PR holds. Otherwise COBIx reviews a low-risk PR after the
    merge, and a finding then becomes a follow-up PR or a revert, never a hold.
Every other rule below holds for both tiers.

The ask, in session 2026-12-01: "When a PR has green required checks and a cobi-cto 'No blockers' comment on its
head, it merges on its own (squash)" and "Its No blockers carries over to a new head that only merges main." The
merge rule it carries out is Sam's of 2026-11-30 as his rulings of 2026-12-03 (5:23 and 5:30 AM PT) extend it: a
cleared PR merges as it stands, without a main merge first, and the verdict carries over a head that only merged main
or rebuilt the generated status files (CLAUDE.md, Branch policy).

A PR merges (squash, pinned to its head SHA) when every one of these holds:
  - it is open, not a draft, based on main, and GitHub reads it `clean`, `unstable` or `behind` (never `dirty` or
    `blocked`); GitHub refuses a merge that really conflicts, and CI on main after each merge catches anything else;
  - the `test` check succeeded on its head;
  - (high-risk only; a low-risk PR needs no clearance, above) the newest `cobi-cto` (a User) `<!-- cobix -->` comment,
    never edited, carries one line
    `Verdict: No blockers on <40-hex>` naming the head, or one of the PR's commits whose own change equals the head's
    (the newer head only merged main or rebuilt the generated status files; scripts/pr_change_same.py);
  - its head is in this repository; no reviewer's latest review requests changes;
  - no `funding-to-colleges` label (funding figures published to colleges), the one act that waits for Sam
    (2026-12-01, 5:17 AM PT; narrowed to the label alone, Sam, 2026-12-11: the public funding pages are high-risk
    code, cleared by COBIx); no `hold` label;
  - a PR that touches kb/migrations/ (the `.apply` pointer included) merges like any other once COBIx's review has
    read the SQL and posted No blockers on its head (Sam, 2026-12-03, 12:59 PM PT, replacing S760's hand merge). The
    bot reads no SQL: COBIx does, and the safety nets run at apply, in scripts/supabase_migrate.py (#4045);
  - main's newest finished full `JS tests` run succeeded (a superseded canceled run is passed over; Sam, 2026-12-10,
    5:38 PM PT; a timed-out run, or a canceled one that is main's newest, is not green), or the PR carries `fixes-main`
    and a full-mode `test` (all six lints shards) passed on its head.
Anything else leaves the PR alone and says why. It reads every comment page before it decides.

GitHub computes mergeability lazily: the first read of an open PR after a push often says `unknown` (or `mergeable`
null). run() re-reads an open, ready PR every 5 s, up to 8 times (40 s), while it reads that way, then decides on
what it has (merge-delay audit, 2026-12-03). It logs the raw state when GitHub reads a PR `blocked`.

It merges only with a token that starts the push workflows on main (secret MERGE_BOT_TOKEN). A merge made with the
built-in token starts none of them, and about thirty workflows run on a push to main (the outcomes load and the
migration apply among them), so without that secret it decides, reports and merges nothing.

Usage: GH_TOKEN=... scripts/cobix_merge.py OWNER/REPO [PR ...] [--dry]   (no PR: every open ready PR on main)
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from pr_change_same import compare, generated, same  # noqa: E402

COBIX = "cobi-cto"
MARK = "<!-- cobix -->"
# COBIx's verdict line (COBIx on #4043, 2026-12-01): one anchored line, the full 40-hex head. A phrase found anywhere
# else in a body never counts, so "1. Blocker: the earlier No blockers on X no longer holds" reads as no verdict.
VERDICT = re.compile(r"^Verdict: (No blockers on ([0-9a-f]{40})|Blockers)\s*$", re.M)
FENCE = re.compile(r"^[ \t]*(```|~~~).*?^[ \t]*\1[^\n]*$", re.M | re.S)
# Sam, 2026-12-03, 5:30 AM PT (r-merge-cleared-prs-as-is-sam-2026-12-03): "Merge cleared PRs as they stand ... Don't
# merge main into it first." `behind` merges; `dirty` (a real conflict) and `blocked` never do.
MERGEABLE = {"clean", "unstable", "behind"}
# Sam, 2026-12-01, 5:17 AM PT (r-only-funding-waits-for-sam-sam-2026-12-01): only funding figures published to
# colleges wait for him. A migration apply and a delete of college- or person-entered data merge on the check like
# everything else, behind the safety nets (docs/reference/branch_policy.md, *Data writes: the safety nets*).
# Sam, 2026-12-11: only the label holds. The public funding pages (cpl_funding_public.html, funding-model/) are
# high-risk paths that COBIx clears, never a Sam hold read from file names.
FUNDING_LABEL = "funding-to-colleges"
# Sam, 2026-12-03, 12:59 PM PT (relayed by COBIx): the workflow merges a PR that touches kb/migrations/ (the `.apply`
# pointer included) once COBIx's review has read the SQL and posted No blockers on its head. No person or session
# merges it. This replaces S760's "a session merges a migration PR by hand". The bot still reads no SQL; the safety
# nets (one transaction, a backup first, the declared row count, no DROP or TRUNCATE) run at apply in
# scripts/supabase_migrate.py (#4045), which reads the database's own counts.
# `test` in full mode runs every lints shard; a fixes-main PR merges on a red main only when all of them succeeded on
# its head. The count is js-tests.yml's lints matrix (tests/cobix_merge_test.py pins the two together).
LINT_SHARDS = 6
# The tiered gate (Sam, 2026-12-10, about 3:10 PM PT). The one list: a PR with a changed file matching any of these,
# by its new or old name, is high-risk and waits for COBIx's verdict; every other PR merges on a green `test` on its head.
# (the pattern the sweep logs, the regex a whole path must match)
HIGH_RISK_PATHS = (
    ("kb/migrations/**", r"kb/migrations/.+"),                        # SQL and the `.apply` pointer
    ("*.sql", r"(?:.+/)?[^/]+\.sql"),
    ("kb/funding_config_edits_out/**", r"kb/funding_config_edits_out/.+"),   # funding figures and text colleges see
    ("funding/**", r"funding/.+"),
    ("funding-model/**", r"funding-model/.+"),
    ("cpl_funding*.js", r"(?:.+/)?cpl_funding[^/]*\.js"),
    ("cpl_funding_public.html", r"cpl_funding_public\.html"),
    ("edit_page.js", r"(?:.+/)?edit_page\.js"),
    ("kb/*_apply/**", r"kb/[^/]+_apply/.+"),                           # data-write plans and apply paths
    ("*_apply.py", r"(?:.+/)?[^/]+_apply\.py"),
    ("chatbox/supabase/functions/**", r"chatbox/supabase/functions/.+"),   # security: Sierra and edge-function auth
    ("cpl_session.js", r"cpl_session\.js"),                            # sign-in, the session and reviewer checks
    ("reviewer_signin.js", r"reviewer_signin\.js"),
    ("team_phrase*.js", r"team_phrase[^/]*\.js"),
    ("cloudflare-worker-proxy.js", r"cloudflare-worker-proxy\.js"),
    (".github/workflows/**", r"\.github/workflows/.+"),                # the gate itself
    ("scripts/cobix_merge.py", r"scripts/cobix_merge\.py"),
)
REVIEW_LABEL = "cobix-review"
# Derived high-risk paths (COBIx's blocker on #4549, from Sam's 2:41 PM PT ruling: "anything touching the database or
# migrations" stays under COBIx). A workflow on main that names one of these secrets writes the database; every
# `paths:` entry it triggers on and every script its `run:` steps call is high-risk.
DB_SECRET = re.compile(r"SUPABASE_SERVICE\w*|SUPABASE_DB\w*|DATABASE_URL|service_role")
# A script a `run:` step calls: after an interpreter, or at the head of a shell command.
CALL = re.compile(r"(?:\b(?:python3?|node|bash|sh|deno(?:[ \t]+run)?|tsx)(?:[ \t]+-[-\w=]+)*[ \t]+"
                  r"|(?:^[ \t]*(?:-[ \t]+)?(?:run:[ \t]*)?|&&|\|\||;|\$\(|\bthen\b|\bdo\b)[ \t]*)"
                  r"['\"]?(?:\$\{?\w+\}?/)?(?:\./)?((?:[\w.-]+/)*[\w.-]+\.(?:py|mjs|cjs|js|sh|ts))\b", re.M)
# The add-only loads that stay low-risk although a database workflow triggers on them. Each names its undo.
ADD_ONLY = {
    # course-outcomes-load.yml: INSERT-only rows into course_outcomes; undo is the receipt's `rollback` line (a delete
    # by the ids the load inserted, kb/_course_outcomes_load.py).
    "kb/course_outcomes/.load": "the receipt's rollback delete by inserted id",
    # Add-only hunt rows read by kb/_collect_hunts.py (course-outline-census.yml); no database write of their own.
    # Undo: revert the row.
    "kb/reference/area_hunt_seeds.json": "revert the hunt row",
}
WORKFLOWS = os.path.join(HERE, "..", ".github", "workflows")
# GitHub's lazy mergeability (merge-delay audit, Sam's session, 2026-12-03): re-read every UNKNOWN_WAIT seconds, at
# most UNKNOWN_TRIES times, while an open, ready PR reads `unknown` or `mergeable` null.
UNKNOWN_TRIES = 8
UNKNOWN_WAIT = 5


def gh(*args):
    r = subprocess.run(["gh", "api", *args], capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError("gh api %s: %s" % (" ".join(args), (r.stderr or r.stdout).strip()[:300]))
    return json.loads(r.stdout or "null")


def pages(path):
    out, n = [], 1
    while True:
        got = gh("%s%sper_page=100&page=%d" % (path, "&" if "?" in path else "?", n))
        out += got or []
        if not got or len(got) < 100:
            return out
        n += 1


def cobix_verdict(comments: list[dict]) -> tuple[str | None, str]:
    """(the SHA COBIx cleared, why) from the newest cobi-cto comment that carries the mark and a verdict line.
    The comment must be a User's, never edited (any writer can edit it), and its verdict line must be the anchored
    `Verdict: No blockers on <40-hex>`; `Verdict: Blockers` or no verdict line holds the PR."""
    mine = [c for c in comments if (c.get("user") or {}).get("login") == COBIX
            and (c.get("user") or {}).get("type") == "User" and MARK in (c.get("body") or "")]
    if not mine:
        return None, "no COBIx comment"
    last = mine[-1]
    if last.get("updated_at") and last.get("created_at") and last["updated_at"] != last["created_at"]:
        return None, "COBIx's newest comment was edited after it was posted"
    # A verdict line quoted inside a code fence is an example, never the verdict (COBIx's note on 7642af79).
    found = VERDICT.findall(FENCE.sub("", last.get("body") or ""))
    if len(found) != 1:
        return None, "COBIx's newest comment has %s verdict line" % ("no" if not found else "more than one")
    whole, sha = found[0]
    if not sha:
        return None, "COBIx's verdict: Blockers"
    return sha, "COBIx: No blockers on %s" % sha[:8]


def high_risk_path(files: list[dict]) -> tuple[str, str] | None:
    """(the changed file, the HIGH_RISK_PATHS pattern it matched) for the first high-risk file, or None."""
    for f in files:
        for name in (f.get("filename") or "", f.get("previous_filename") or ""):
            for pattern, rx in HIGH_RISK_PATHS:
                if name and re.fullmatch(rx, name):
                    return name, pattern
    return None


def _glob(pattern: str) -> str:
    """A GitHub `paths:` glob as a regex: `**` any run of characters, `*` any but `/`, `?` one but `/`."""
    out, i = "", 0
    while i < len(pattern):
        if pattern.startswith("**", i):
            out, i = out + ".*", i + 2
        elif pattern[i] == "*":
            out, i = out + "[^/]*", i + 1
        elif pattern[i] == "?":
            out, i = out + "[^/]", i + 1
        else:
            out, i = out + re.escape(pattern[i]), i + 1
    return out


def _trigger_paths(on: str) -> list[str]:
    """The `paths:` entries (never `paths-ignore:`, never a `!` negation) in a workflow's `on:` block."""
    out, indent = [], None
    for line in on.splitlines():
        m = re.match(r"^(\s*)paths:\s*(\[.*\])?\s*$", line)
        if m:
            indent = len(m.group(1))
            if m.group(2):
                out += [p.strip().strip("'\"") for p in m.group(2)[1:-1].split(",") if p.strip()]
                indent = None
            continue
        if indent is not None:
            m = re.match(r"^(\s*)-\s*(.+?)\s*$", line)
            if m and len(m.group(1)) >= indent:
                out.append(m.group(2).strip("'\""))
            elif line.strip():
                indent = None
    return [p for p in out if p and not p.startswith("!")]


_DB_PATHS = None


def db_write_paths(folder: str = None) -> list[tuple[str, str, str]]:
    """(regex, the path or script as written, its workflow) for every database-writing workflow in `folder` (main's
    .github/workflows). Raises when the folder is missing, so a sweep without it decides nothing."""
    global _DB_PATHS
    if folder is None and _DB_PATHS is not None:
        return _DB_PATHS
    names = sorted(n for n in os.listdir(folder or WORKFLOWS) if n.endswith((".yml", ".yaml")))
    if not names:
        raise RuntimeError("no workflows to derive the database-writing paths from")
    out = []
    for n in names:
        text = "\n".join(l for l in open(os.path.join(folder or WORKFLOWS, n), encoding="utf-8").read().splitlines()
                         if not l.lstrip().startswith("#"))
        if not DB_SECRET.search(text):
            continue
        cut = text.find("\njobs:")
        on, jobs = (text[:cut], text[cut:]) if cut >= 0 else (text, "")
        for p in _trigger_paths(on):
            out.append((_glob(p), p, n))
        for s in sorted(set(CALL.findall(jobs))):
            out.append((re.escape(s), s, n))
    if folder is None:
        _DB_PATHS = out
    return out


def db_write_path(files: list[dict]) -> tuple[str, str] | None:
    """(the changed file, `<pattern> in <workflow>`) for the first file a database-writing workflow triggers on or
    runs, skipping ADD_ONLY; or None."""
    rules = db_write_paths()
    for f in files:
        for name in (f.get("filename") or "", f.get("previous_filename") or ""):
            if not name or name in ADD_ONLY:
                continue
            for rx, written, wf in rules:
                if re.fullmatch(rx, name):
                    return name, "%s in %s" % (written, wf)
    return None


def tier(pr: dict, files: list) -> tuple[bool, str]:
    """(high-risk?, why): the `cobix-review` label, a changed file on HIGH_RISK_PATHS, or one a database-writing
    workflow triggers on or runs (db_write_paths); anything else is low-risk."""
    files = [f if isinstance(f, dict) else {"filename": f} for f in files]
    if REVIEW_LABEL in {l.get("name") for l in pr.get("labels") or []}:
        return True, "tier high-risk: labeled %s" % REVIEW_LABEL
    hit = high_risk_path(files) or db_write_path(files)
    if hit:
        return True, "tier high-risk: %s matches %s" % hit
    return False, "tier low-risk: no changed file on the high-risk list"


SHA = re.compile(r"\b[0-9a-f]{40}\b")


def blockers_standing(comments: list[dict], head: str, commits, carried) -> bool:
    """COBIx's newest marked comment with a verdict line says Blockers, and it is about the head: it names the head,
    or a PR commit the head only carried over from, or no SHA at all. Only a new COBIx
    verdict, or a fix that moves the PR's own change past the named SHA, clears it (COBIx on #4549)."""
    for c in reversed(comments):
        if (c.get("user") or {}).get("login") != COBIX or MARK not in (c.get("body") or ""):
            continue
        body = FENCE.sub("", c.get("body") or "")
        found = VERDICT.findall(body)
        if not found:
            continue
        if all(sha for _, sha in found):
            return False
        named = set(SHA.findall(body))
        return not named or head in named or any(s in set(commits) and carried(s) for s in named)
    return False


def changes_requested(reviews: list[dict]) -> str | None:
    latest = {}
    for r in reviews:
        who = (r.get("user") or {}).get("login")
        if who and r.get("state") in ("APPROVED", "CHANGES_REQUESTED", "DISMISSED"):
            latest[who] = r["state"]
    asked = sorted(w for w, st in latest.items() if st == "CHANGES_REQUESTED")
    return ", ".join(asked) or None


def decide(pr: dict, test_ok: bool, comments: list[dict], files: list, main_red: bool, carried,
           reviews: list[dict] = (), commits: list[str] = (), full_ok: bool = False) -> tuple[bool, str]:
    """Whether to merge, and why. `files` are pulls/N/files entries (or bare names); `carried(sha)` says whether the
    head only merged main or rebuilt generated status files after `sha`; `commits` are the PR's commit SHAs; `full_ok` says a full-mode `test` (every
    lints shard, all six) passed on the head."""
    files = [f if isinstance(f, dict) else {"filename": f} for f in files]
    if pr.get("state") != "open" or pr.get("draft"):
        return False, "not an open ready PR"
    if (pr.get("base") or {}).get("ref") != "main":
        return False, "not based on main"
    if ((pr.get("head") or {}).get("repo") or {}).get("full_name") != ((pr.get("base") or {}).get("repo") or {}).get("full_name"):
        return False, "its head is in another repository"
    if pr.get("mergeable_state") not in MERGEABLE:
        return False, "GitHub reads it %s" % pr.get("mergeable_state")
    labels = {l.get("name") for l in pr.get("labels") or []}
    if "hold" in labels:
        return False, "labeled hold"
    if FUNDING_LABEL in labels:
        return False, "labeled %s: funding figures published to colleges wait for Sam" % FUNDING_LABEL
    asked = changes_requested(list(reviews))
    if asked:
        return False, "changes requested by " + asked
    if main_red and "fixes-main" not in labels:
        return False, "main's JS tests are red: the next merge fixes main (label fixes-main)"
    if main_red and not full_ok:
        return False, "main is red and this fixes-main PR has no full-mode `test` on its head"
    if not test_ok:
        return False, "`test` has not succeeded on the head"
    if not tier(pr, files)[0]:
        # Low-risk (Sam, 2026-12-10, 5:02 PM PT): non-draft and green `test` on the head is ready; no Ready line.
        if blockers_standing(comments, (pr.get("head") or {}).get("sha"), commits, carried):
            return False, "COBIx's newest verdict on this head is Blockers"
        return True, "low-risk: not a draft, `test` green on the head"
    sha, why = cobix_verdict(comments)
    if not sha:
        return False, why
    head = (pr.get("head") or {}).get("sha")
    if sha == head:
        return True, why + " (the head)"
    if sha not in set(commits):
        return False, why + ", a SHA that is not one of this PR's commits"
    if carried(sha):
        return True, why + ", carried: the head only merged main or rebuilt generated status files since"
    return False, why + ", and the head changed the PR's own files since"


def freshen(pr: dict, test_failed: bool, comments: list[dict], files: list, main_red: bool, carried,
            reviews: list[dict] = (), commits: list[str] = (), behind_by: int | None = None) -> tuple[bool, str]:
    """Whether the workflow brings a stale, cleared PR up to main (Sam, 2026-12-11, "yes, please", relayed by S793).
    A PR that is behind main (`behind_by` > 0) and whose `test` failed is freshened by GitHub's update-branch (a merge of main, pinned
    to the head) when everything else in decide() would merge it: green main, the clearance on the head or carried,
    no hold. The new head only merged main, so the clearance carries (pr_change_same.py) and it merges once `test`
    goes green. A real failure costs one CI run, never a merge: decide() still needs a green `test`, and run() stops
    at fails_on_its_own() when the same job failed before and after a merge of main (S836n).
    The worked case is #4552 (57 behind; the receipt gate, commons status build and exhibit pairs checks read a main
    it no longer matched)."""
    # `behind_by` is the compare API's count of main commits the head lacks. GitHub reports `mergeable_state`
    # "behind" only under a require-up-to-date rule, which this repo has none of (S794: #4590 at 4 behind read
    # `unstable`, #4552 at 61 read `clean`). An unread count (None) never freshens: the guard fails open.
    if not behind_by:
        return False, "not behind main"
    if not test_failed:
        return False, "`test` has not failed on the head"
    # A red main holds every freshen but the fixes-main PR's own: it is the one merge that turns main green, and its
    # `test` reads a stale main until it is brought up (S807: #4748 sat 2 behind, its `lints` failing only on a report
    # main added, while this guard held it). decide() still needs its full-mode `test` green on the new head.
    if main_red and "fixes-main" not in {l.get("name") for l in pr.get("labels") or []}:
        return False, "main is red: freshening would bring in the failure"
    ok, why = decide(pr, True, comments, files, False, carried, reviews, commits, True)
    if not ok:
        return False, why
    return True, why


def failed_jobs(check_runs: list[dict]) -> set:
    """The names of the head's failed jobs, `test` aside (it fails whenever any of them does)."""
    return {c.get("name") for c in check_runs if c.get("conclusion") == "failure" and c.get("name") != "test"}


def fails_on_its_own(commits: list[dict], head: str, head_failed: set, parent_failed, on_main) -> bool:
    """The head is itself a merge of main, and a job that fails on it failed on the head before that merge too, so
    another merge of main would only fail again (S836n, 2026-12-18; hunt-queue-merge-workflow-freshens-a-real-
    failure-every-main-commit-s821n). #4895 changed a doc's `updated:` date without rebuilding the docs index and was
    brought up to main 17 times in three hours on Dec 16, each head failing `fast`; #5047 did the same on Dec 18.
    `commits` are pulls/N/commits entries in order; `parent_failed(sha)` gives the failed job names on a commit;
    `on_main(sha)` says a commit is on main. A first failure, a head the author pushed, or a merge whose earlier head
    failed a different job is not this case: the PR is brought up to main once, and stops when that did not help.
    A doubt (an unread parent, a head not in the list) reads as not this case, so the freshen stays as it was."""
    c = next((c for c in commits if c.get("sha") == head), None)
    parents = [p.get("sha") for p in (c or {}).get("parents") or []]
    if len(parents) != 2 or not head_failed:
        return False
    try:
        if not on_main(parents[1]):
            return False
        return bool(head_failed & set(parent_failed(parents[0]) or ()))
    except RuntimeError:
        return False


def only_main_merges(commits: list[dict], sha: str, on_main, files_of) -> bool:
    """Every commit after the cleared `sha` is a clean merge of main, so no PR edit was pushed on top (Sam, 2026-12-11:
    "carry COBIx's verdict across update-branch merges only when the only commits added since the cleared SHA are
    clean merges of main"). A merge commit counts when its second parent is on main (`on_main(sha)`). A plain commit
    counts only when it touches nothing but the generated status files main builds (Sam, 2026-12-03). `commits` are
    pulls/N/commits entries in order; `files_of(sha)` lists a commit's file names. A doubt reads as an edit."""
    shas = [c.get("sha") for c in commits]
    if sha not in shas:
        return False
    for c in commits[shas.index(sha) + 1:]:
        parents = [p.get("sha") for p in c.get("parents") or []]
        if len(parents) == 2:
            if not on_main(parents[1]):
                return False
        else:
            names = files_of(c.get("sha"))
            if not names or not all(generated(n) for n in names):
                return False
    return True


def lints_all_green(runs: list[dict]) -> bool:
    """Every one of the six `lints (N)` shards succeeded on the head (a full-mode run). One green shard, or five, is
    not the full set (COBIx's note on 7642af79)."""
    green = {c.get("name") for c in runs if c.get("conclusion") == "success"}
    return all("lints (%d)" % i in green for i in range(1, LINT_SHARDS + 1))


MAIN_EVENTS = ("push", "workflow_dispatch", "schedule", "workflow_run", "merge_group")   # full-mode runs on main


def main_is_red(repo: str) -> bool:
    """main's newest FINISHED FULL `JS tests` run is not a success. Main pushes share one concurrency group (Sam,
    2026-12-10, 5:38 PM PT): a newer push replaces the waiting run, which ends `cancelled`. So a run still queued or
    in progress is passed over, and so is a canceled run with a newer main run after it (superseded); a canceled
    run that is main's newest, or a timed-out run, is not green (COBIx on #4043). Pull-request runs never count."""
    runs = gh("repos/%s/actions/workflows/js-tests.yml/runs?branch=main&per_page=30" % repo)
    newer = False                                         # a newer main run (any state) has been seen
    for r in (runs or {}).get("workflow_runs", []):       # newest first
        if r.get("event") not in MAIN_EVENTS:
            continue
        unfinished = r.get("status") not in (None, "completed")          # queued or in progress
        superseded = r.get("conclusion") == "cancelled" and newer        # replaced by a newer main run
        if not (unfinished or superseded):
            return r.get("conclusion") != "success"
        newer = True
    return True


def unsettled(pr: dict) -> bool:
    """GitHub has not finished computing whether an open, ready PR merges. A closed PR or a draft is decided at once."""
    if pr.get("state") != "open" or pr.get("draft"):
        return False
    return pr.get("mergeable_state") in ("unknown", None) or pr.get("mergeable") is None


def read_pr(repo: str, number: int, sleep=time.sleep) -> tuple[dict, int]:
    """The PR, re-read while GitHub's mergeability is unsettled (at most UNKNOWN_TRIES re-reads), and the re-reads
    it took. `sleep` is injectable so a test never waits."""
    pr, n = gh("repos/%s/pulls/%d" % (repo, number)), 0
    while unsettled(pr) and n < UNKNOWN_TRIES:
        sleep(UNKNOWN_WAIT)
        pr, n = gh("repos/%s/pulls/%d" % (repo, number)), n + 1
    return pr, n


def run(repo: str, number: int, dry: bool, sleep=time.sleep) -> str:
    pr, rereads = read_pr(repo, number, sleep)
    note = ""
    if rereads:
        note = " [re-read %d times for mergeability: %s]" % (rereads, pr.get("mergeable_state"))
    if pr.get("mergeable_state") == "blocked":
        note += " [raw mergeable_state=%r mergeable=%r]" % (pr.get("mergeable_state"), pr.get("mergeable"))
    head = pr["head"]["sha"]
    runs = (gh("repos/%s/commits/%s/check-runs?per_page=100" % (repo, head)) or {}).get("check_runs", [])
    ours = [c for c in runs if (c.get("app") or {}).get("slug") == "github-actions"]
    test_ok = any(c.get("name") == "test" and c.get("conclusion") == "success" for c in ours)
    full_ok = test_ok and lints_all_green(ours)
    comments = pages("repos/%s/issues/%d/comments" % (repo, number))
    reviews = pages("repos/%s/pulls/%d/reviews" % (repo, number))   # read to the last page before any merge
    files = pages("repos/%s/pulls/%d/files" % (repo, number))
    full = pages("repos/%s/pulls/%d/commits" % (repo, number))
    commits = [c["sha"] for c in full]
    on_main = lambda p: (gh("repos/%s/compare/%s...main" % (repo, p)) or {}).get("status") in ("ahead", "identical")  # noqa: E731
    files_of = lambda c: [f.get("filename") for f in (gh("repos/%s/commits/%s" % (repo, c)) or {}).get("files") or []]  # noqa: E731
    carried = lambda sha: (only_main_merges(full, sha, on_main, files_of)                       # noqa: E731
                           and same(compare(repo, "main", sha), compare(repo, "main", head)))
    red = main_is_red(repo)
    ok, why = decide(pr, test_ok, comments, files, red, carried, reviews, commits, full_ok)
    note += " [%s]" % tier(pr, files)[1]                              # the tier and the matched path, every line
    if not ok:
        test_failed = any(c.get("name") == "test" and c.get("conclusion") == "failure" for c in ours)
        try:
            behind_by = (gh("repos/%s/compare/main...%s" % (repo, head)) or {}).get("behind_by")
        except RuntimeError:
            behind_by = None                                          # unread: never freshen
        fresh, fwhy = freshen(pr, test_failed, comments, files, red, carried, reviews, commits, behind_by)
        if fresh:
            parent_failed = lambda p: failed_jobs([c for c in (gh("repos/%s/commits/%s/check-runs?per_page=100" % (repo, p))  # noqa: E731
                                                   or {}).get("check_runs", []) if (c.get("app") or {}).get("slug") == "github-actions"])
            if fails_on_its_own(full, head, failed_jobs(ours), parent_failed, on_main):
                return ("#%d left alone: `test` failed on %s before and after a merge of main (%s): the failure is "
                        "its own, and a push to the PR is what moves it%s"
                        % (number, head[:8], ", ".join(sorted(failed_jobs(ours))), note))
            if dry:
                return "#%d would be brought up to main: %s%s" % (number, fwhy, note)
            gh("-X", "PUT", "repos/%s/pulls/%d/update-branch" % (repo, number), "-f", "expected_head_sha=" + head)
            return "#%d brought up to main from %s (%d behind, `test` failed): %s%s" % (number, head[:8], behind_by, fwhy, note)
        return "#%d left alone: %s%s" % (number, why, note)
    if dry:
        return "#%d would merge: %s%s" % (number, why, note)
    gh("-X", "PUT", "repos/%s/pulls/%d/merge" % (repo, number), "-f", "merge_method=squash", "-f", "sha=" + head)
    return "#%d merged at %s: %s%s" % (number, head[:8], why, note)


def open_prs(repo: str) -> list[int]:
    """Every open, ready PR based on main: each run sweeps them all, so an event dropped by the concurrency group or
    a PR GitHub read as `unknown` is decided on the next run (COBIx on #4043)."""
    return [p["number"] for p in pages("repos/%s/pulls?state=open&base=main" % repo) if not p.get("draft")]


def main(argv) -> int:
    dry = "--dry" in argv
    args = [a for a in argv if a != "--dry"]
    if not args:
        print(__doc__, file=sys.stderr)
        return 2
    repo = args[0]
    for n in (args[1:] or open_prs(repo)):
        try:
            print(run(repo, int(n), dry))
        except Exception as e:                                        # one PR's failure never stops the rest
            print("#%s not decided: %s" % (n, e))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
