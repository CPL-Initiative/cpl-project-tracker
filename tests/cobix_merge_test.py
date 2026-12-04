#!/usr/bin/env python3
"""The COBIx merge decision (S759, 2026-12-01): scripts/cobix_merge.py decide() and its workflow.

Guards: a PR merges only on a green `test` and the newest cobi-cto <!-- cobix --> "No blockers" naming its head, or a
head it only merged main into; a later comment with blockers, another login, an unmarked comment or a named SHA the
PR's own files moved past all hold it; a `hold` label and a red main (without `fixes-main`) hold
it; a migration PR merges on No blockers like any other; run() re-reads a PR GitHub reads `unknown` (up to 8 times)
before it decides; and the workflow merges only with MERGE_BOT_TOKEN, triggers only on cobi-cto's comments and a
session's "Ready for COBIx review" comment, holds its concurrency group on the job, and runs main's code.
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "scripts"))
import cobix_merge as M  # noqa: E402

results = []


def check(name, ok, extra=""):
    results.append(bool(ok))
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  " + str(extra)))


H, OLD = "a" * 40, "b" * 40
REPO = {"full_name": "CPL-Initiative/cpl-project-tracker"}
PR = lambda **k: dict({"state": "open", "draft": False, "base": {"ref": "main", "repo": REPO},  # noqa: E731
                       "mergeable_state": "clean", "mergeable": True, "labels": [], "head": {"sha": H, "repo": REPO}}, **k)
C = lambda body, who="cobi-cto", kind="User", edited=False: {  # noqa: E731
    "user": {"login": who, "type": kind}, "body": body,
    "created_at": "2026-12-01T00:00:00Z", "updated_at": "2026-12-01T00:05:00Z" if edited else "2026-12-01T00:00:00Z"}
V = lambda sha: "<!-- cobix -->\n## COBIx\n\nAll clear.\n\nVerdict: No blockers on %s\n" % sha  # noqa: E731
OK = [C(V(H))]
never = lambda sha: False  # noqa: E731
d = lambda pr=None, test=True, comments=OK, files=(), red=False, carried=never, reviews=(), commits=(H, OLD), full=False: \
    M.decide(pr or PR(), test, comments, list(files), red, carried, list(reviews), list(commits), full)  # noqa: E731

check("merges: green test and the anchored verdict naming the head", d()[0], d())
check("holds: `test` has not succeeded", not d(test=False)[0])
check("holds: no COBIx comment", not d(comments=[])[0])
check("holds: the newest COBIx comment says Verdict: Blockers, even after an earlier pass",
      not d(comments=OK + [C("<!-- cobix -->\nOne blocker.\nVerdict: Blockers\n")])[0])
# COBIx's three samples on #4043: a pass phrase that is not the anchored verdict line never passes.
for body in ("<!-- cobix -->\n1. Blocker: the earlier No blockers on %s no longer holds" % H,
             "<!-- cobix -->\nNot No blockers yet on %s" % H,
             "<!-- cobix -->\nMain %s. No blockers on %s" % (OLD, H),
             "<!-- cobix -->\n**No blockers on %s.**" % H):
    check("holds: a pass phrase outside the verdict line (%s)" % body.split("\n")[1][:40], not d(comments=[C(body)])[0])
check("holds: an edited comment, another login, a bot account, or no mark",
      not d(comments=[C(V(H), edited=True)])[0] and not d(comments=[C(V(H), who="someone")])[0]
      and not d(comments=[C(V(H), kind="Bot")])[0] and not d(comments=[C(V(H).replace("<!-- cobix -->", ""))])[0])
check("holds: a verdict line only inside a code fence; a fenced example beside the real line still merges",
      not d(comments=[C("<!-- cobix -->\nExample:\n```\nVerdict: No blockers on %s\n```\nVerdict: Blockers\n" % H)])[0]
      and not d(comments=[C("<!-- cobix -->\n~~~text\nVerdict: No blockers on %s\n~~~\n" % H)])[0]
      and d(comments=[C("<!-- cobix -->\n```\nVerdict: Blockers\n```\n\nVerdict: No blockers on %s\n" % H)])[0])
check("holds: two verdict lines in one comment", not d(comments=[C(V(H) + "Verdict: No blockers on %s\n" % OLD)])[0])
older = [C(V(OLD))]
check("merges: the verdict names one of the PR's commits the head only merged main into (carried)",
      d(comments=older, carried=lambda s: s == OLD)[0] and "carried" in d(comments=older, carried=lambda s: s == OLD)[1])
check("holds: the verdict names a commit the head's own change moved past", not d(comments=older)[0])
check("holds: the verdict names a SHA that is not one of the PR's commits",
      not d(comments=[C(V("c" * 40))], carried=lambda s: True)[0])
check("holds: a head in another repository", not d(pr=PR(head={"sha": H, "repo": {"full_name": "x/y"}}))[0])
# Sam, 2026-12-03, 12:59 PM PT: a PR touching kb/migrations/ merges once COBIx has read the SQL and posted No blockers
# on its head; no person or session merges it. The bot reads no SQL; the nets run at apply (#4045).
SQL = lambda name, body: {"filename": name, "status": "added", "patch": "\n".join("+" + l for l in body.split("\n"))}  # noqa: E731
for label, f in (("the .apply pointer alone", {"filename": "kb/migrations/.apply", "status": "modified", "patch": "+file=x.sql"}),
                 ("a migration with its nets", SQL("kb/migrations/x.sql", "-- declared-rows: 3\ndelete from t where id in (1,2,3);")),
                 ("a rollback file", SQL("kb/migrations/x_rollback.sql", "drop table kb_curation_backup_s1;")),
                 ("a .sql file GitHub shows no patch for", {"filename": "kb/migrations/big.sql", "status": "added"}),
                 ("a file renamed out of kb/migrations/", {"filename": "kb/x.sql", "previous_filename": "kb/migrations/x.sql", "status": "renamed"})):
    got = d(files=[f])
    check("merges a migration PR on No blockers: %s" % label, got[0] and "by hand" not in got[1], got)
    check("holds a migration PR without No blockers on its head: %s" % label,
          not d(files=[f], comments=[C(V(OLD))])[0])
check("the bot reads no SQL: a statement outside kb/migrations/ is not its business",
      d(files=[SQL("scripts/x.sql", "drop table x;")])[0] and not hasattr(M, "HARD_STOP") and not hasattr(M, "held_write"))
check("holds: funding figures published to colleges (the label, or the public funding pages)",
      not d(pr=PR(labels=[{"name": "funding-to-colleges"}]))[0]
      and not d(files=[{"filename": "cpl_funding_public.html", "status": "modified", "patch": "+x"}])[0]
      and not d(files=[{"filename": "funding-model/index.html", "status": "modified", "patch": "+x"}])[0])
check("merges: a removed harvested file or receipt (no longer a hold)",
      d(files=[{"filename": "kb/receipts/a.json", "status": "removed"}])[0])
check("holds: a reviewer's latest review requests changes; a later approval clears it",
      not d(reviews=[{"user": {"login": "u"}, "state": "CHANGES_REQUESTED"}])[0]
      and d(reviews=[{"user": {"login": "u"}, "state": "CHANGES_REQUESTED"}, {"user": {"login": "u"}, "state": "APPROVED"}])[0])
check("holds: the hold label", not d(pr=PR(labels=[{"name": "hold"}]))[0])
check("holds on a red main: no fixes-main label, or fixes-main without a full-mode test on the head",
      not d(red=True)[0] and not d(pr=PR(labels=[{"name": "fixes-main"}]), red=True)[0])
check("merges on a red main: fixes-main and a full-mode test passed", d(pr=PR(labels=[{"name": "fixes-main"}]), red=True, full=True)[0])
LINT = lambda ns, bad=(): [{"name": "lints (%d)" % i, "conclusion": "failure" if i in bad else "success"} for i in ns]  # noqa: E731
check("full mode is all six lints shards green: one, or five, is not; a red sixth is not",
      M.lints_all_green(LINT(range(1, 7))) and not M.lints_all_green(LINT([1])) and not M.lints_all_green(LINT(range(1, 6)))
      and not M.lints_all_green(LINT(range(1, 7), bad=(6,))))
import re as _re  # noqa: E402
_js = open(os.path.join(HERE, "..", ".github", "workflows", "js-tests.yml"), encoding="utf-8").read()
_lints = _js[_js.index("\n  lints:"):]
_m = _re.search(r"matrix:\s*\n\s*shard: \[([\d, ]+)\]", _lints)
check("LINT_SHARDS is js-tests.yml's lints matrix", _m and len(_m.group(1).split(",")) == M.LINT_SHARDS, _m and _m.group(1))
check("holds: a draft, a closed PR, another base, or GitHub reading it blocked or dirty",
      not any(d(pr=PR(**k))[0] for k in ({"draft": True}, {"state": "closed"}, {"base": {"ref": "x", "repo": REPO}},
                                          {"mergeable_state": "blocked"}, {"mergeable_state": "dirty"})))
# Sam, 2026-12-03, 5:30 AM PT: "Merge cleared PRs as they stand ... Don't merge main into it first."
check("merges on behind: a cleared PR is not brought up to date first", d(pr=PR(mergeable_state="behind"))[0])
# Sam, 2026-12-03, 5:23 AM PT: the verdict carries over a head whose later commits only rebuilt generated status files.
import pr_change_same as P  # noqa: E402
_own = [{"filename": "kb/x.py", "status": "modified", "sha": "1" * 40}]
_gen = lambda sha: [{"filename": n, "status": "modified", "sha": sha} for n in (  # noqa: E731
    "kb/status/commons_data.json", "kb/status/commons_data_programs/p1.json", "kb/status/priority_items.json",
    "kb/status/collect_hunts.json")]
check("carry-over ignores the generated status files: same own diff, generated files rebuilt or added",
      P.same(_own, _own + _gen("2" * 40)) and P.same(_own + _gen("3" * 40), _own + _gen("4" * 40)))
check("carry-over still reads a change to the PR's own files, or a file renamed into a generated path, as different",
      not P.same(_own, [dict(_own[0], sha="5" * 40)] + _gen("2" * 40))
      and not P.same(_own, _own + [{"filename": "kb/status/collect_hunts.json", "previous_filename": "kb/y.json",
                                     "status": "renamed", "sha": "6" * 40}])
      and not P.same(_gen("2" * 40), _gen("3" * 40)))
check("merges on unstable (a non-required check red)", d(pr=PR(mergeable_state="unstable"))[0])

# COBIx on #4043 (re-review, blocker 1): run() and main() end to end with `gh` stubbed, so a missing helper fails here.
HEADX = "d" * 40
FAKE = {
    "repos/R/pulls?state=open&base=main&per_page=100&page=1": [{"number": 7, "draft": False}],
    "repos/R/pulls/7": dict(PR(), head={"sha": HEADX, "repo": {"full_name": "R"}}, base={"ref": "main", "repo": {"full_name": "R"}}),
    "repos/R/commits/%s/check-runs?per_page=100" % HEADX: {"check_runs": [{"name": "test", "conclusion": "success", "app": {"slug": "github-actions"}}]
                                                             + [dict(c, app={"slug": "github-actions"}) for c in LINT(range(1, 7))]},
    "repos/R/issues/7/comments?per_page=100&page=1": [C(V(HEADX))],
    "repos/R/pulls/7/reviews?per_page=100&page=1": [],
    "repos/R/pulls/7/files?per_page=100&page=1": [{"filename": "kb/x.json", "status": "added", "patch": "+{}"}],
    "repos/R/pulls/7/commits?per_page=100&page=1": [{"sha": HEADX}],
    "repos/R/actions/workflows/js-tests.yml/runs?branch=main&status=completed&per_page=10": {"workflow_runs": [{"event": "push", "conclusion": "success"}]},
}
calls = []
M.gh = lambda *a: (calls.append(a), FAKE.get(a[-1]) if a[0] != "-X" else {"merged": True})[1]
import io, contextlib  # noqa: E401,E402
out = io.StringIO()
with contextlib.redirect_stdout(out):
    M.main(["R", "--dry"])
check("main() sweeps the open PRs and decides each end to end (dry: no merge call)",
      "#7 would merge" in out.getvalue() and not any(c[0] == "-X" for c in calls), out.getvalue())
out = io.StringIO()
with contextlib.redirect_stdout(out):
    M.main(["R", "7"])
check("main() merges a cleared PR, squash, pinned to its head",
      any(c[:3] == ("-X", "PUT", "repos/R/pulls/7/merge") and "sha=" + HEADX in c for c in calls), out.getvalue())
check("prose naming a statement does not hold a PR",
      d(files=[{"filename": "docs/x.md", "status": "added", "patch": "+never DROP TABLE"}])[0])

# Merge-delay audit (Sam's session, 2026-12-03, item 4): GitHub computes mergeability lazily, so run() re-reads a PR
# that reads `unknown` (or `mergeable` null) every 5 s, up to 8 times, then decides. The sleep is injected: no waiting.
def lazy(states):
    """A fake gh whose pulls/7 read walks `states` (then stays on the last one); every other path is FAKE's."""
    seq = list(states)

    def fake(*a):
        if a[-1] == "repos/R/pulls/7":
            st = seq.pop(0) if len(seq) > 1 else seq[0]
            return dict(FAKE["repos/R/pulls/7"], mergeable_state=st, mergeable=None if st == "unknown" else True)
        return FAKE.get(a[-1]) if a[0] != "-X" else {"merged": True}
    return fake


slept = []
M.gh = lazy(["unknown", "unknown", "clean"])
got = M.run("R", 7, True, sleep=slept.append)
check("run() re-reads a PR GitHub reads unknown twice, then clean: would merge, after two 5 s waits",
      got.startswith("#7 would merge") and slept == [5, 5], (got, slept))
slept = []
M.gh = lazy(["unknown"])
got = M.run("R", 7, True, sleep=slept.append)
check("run() stops re-reading after 8 tries (40 s) of unknown and still decides: left alone",
      got.startswith("#7 left alone: GitHub reads it unknown") and slept == [5] * 8, (got, slept))
slept, _reads = [], []
M.gh = lambda *a: (_reads.append(1), dict(FAKE["repos/R/pulls/7"], mergeable=None if len(_reads) == 1 else True))[1] \
    if a[-1] == "repos/R/pulls/7" else FAKE.get(a[-1])
got = M.run("R", 7, True, sleep=slept.append)
check("run() re-reads a PR whose `mergeable` is still null even when its state reads clean",
      got.startswith("#7 would merge") and slept == [5] and len(_reads) == 2, (got, slept, _reads))
slept = []
M.gh = lazy(["blocked"])
got = M.run("R", 7, True, sleep=slept.append)
check("run() decides a blocked PR at once and logs its raw mergeable_state",
      got.startswith("#7 left alone") and "raw mergeable_state='blocked'" in got and slept == [], (got, slept))
slept = []
M.gh = lambda *a: dict(FAKE["repos/R/pulls/7"], state="closed", mergeable=None, mergeable_state="unknown") \
    if a[-1] == "repos/R/pulls/7" else FAKE.get(a[-1])
got = M.run("R", 7, True, sleep=slept.append)
check("run() never waits on a closed PR's mergeability", got.startswith("#7 left alone") and slept == [], (got, slept))

# Sam, S760: the script itself, end to end, as a subprocess in dry-run mode. The stub is a `gh` executable on PATH, so
# the real gh() and pages() run (an in-process stub of M.gh would hide a deleted gh(), the fault COBIx found at 69e02e1a).
import json, subprocess, tempfile  # noqa: E401,E402
with tempfile.TemporaryDirectory() as tmp:
    fx, log = os.path.join(tmp, "fixtures.json"), os.path.join(tmp, "calls.log")
    FAKE["repos/R/pulls?state=open&base=main&per_page=100&page=1"] = [{"number": 7, "draft": False}, {"number": 8, "draft": False}]
    FAKE["repos/R/pulls/8"] = dict(FAKE["repos/R/pulls/7"], number=8)
    for k in ("issues/%d/comments", "pulls/%d/reviews", "pulls/%d/commits"):
        FAKE["repos/R/" + (k % 8) + "?per_page=100&page=1"] = FAKE["repos/R/" + (k % 7) + "?per_page=100&page=1"]
    FAKE["repos/R/pulls/8/files?per_page=100&page=1"] = [{"filename": "cpl_funding_public.html", "status": "modified", "patch": "+x"}]
    json.dump(FAKE, open(fx, "w"))
    gh_bin = os.path.join(tmp, "gh")
    with open(gh_bin, "w") as g:
        g.write("#!/usr/bin/env python3\nimport json, os, sys\n"
                "a = sys.argv[1:]\nopen(os.environ['FAKE_GH_LOG'], 'a').write(json.dumps(a) + '\\n')\n"
                "assert a[0] == 'api', a\n"
                "if '-X' in a: print(json.dumps({'merged': True})); sys.exit(0)\n"
                "fx = json.load(open(os.environ['FAKE_GH_FIXTURES']))\n"
                "if a[-1] not in fx: sys.stderr.write('no fixture ' + a[-1]); sys.exit(1)\n"
                "print(json.dumps(fx[a[-1]]))\n")
    os.chmod(gh_bin, 0o755)
    env = dict(os.environ, PATH=tmp + os.pathsep + os.environ.get("PATH", ""), FAKE_GH_FIXTURES=fx, FAKE_GH_LOG=log)
    r = subprocess.run([sys.executable, os.path.join(HERE, "..", "scripts", "cobix_merge.py"), "R", "--dry"],
                       capture_output=True, text=True, env=env)
    sent = [json.loads(l) for l in open(log)] if os.path.exists(log) else []
    check("the script runs end to end as a subprocess, dry: #7 would merge, #8 (funding for colleges) is left for Sam",
          r.returncode == 0 and "#7 would merge" in r.stdout and "#8 left alone" in r.stdout and "wait for Sam" in r.stdout
          and "not decided" not in r.stdout, (r.returncode, r.stdout, r.stderr[-300:]))
    check("the dry run sends no write: every gh call is a GET", sent and not any("-X" in a for a in sent), sent[-3:])

wf = open(os.path.join(HERE, "..", ".github", "workflows", "cobix-merge.yml"), encoding="utf-8").read()
code = "\n".join(l for l in wf.splitlines() if not l.lstrip().startswith("#"))
check("the workflow merges only with MERGE_BOT_TOKEN, and otherwise runs --dry",
      "secrets.MERGE_BOT_TOKEN" in code and "--dry" in code and re.search(r'if \[ "\$HAS_BOT" = true \]', code))
check("every run sweeps all open PRs, and a backstop schedule sweeps too",
      "schedule:" in code and "open_prs" in open(os.path.join(HERE, "..", "scripts", "cobix_merge.py")).read())
check("it never checks out a pull request's code (issue_comment and workflow_run run main's scripts)",
      "ref:" not in code and "\n  pull_request:" not in code)
# Merge-delay audit (Sam's session, 2026-12-03). Item 2: GitHub restricts pull_request_target on public repositories,
# so its six runs ended in startup_failure; a session's "Ready for COBIx review" comment starts the sweep instead.
check("no pull_request_target trigger anywhere in the workflow (item 2)", "pull_request_target" not in code)
# Item 1: at workflow level a skipped run takes the one pending slot and cancels the real pending run.
_top = code[:code.index("\njobs:")]
_job = code[code.index("\n  decide:"):]
_cc = re.search(r"\n    concurrency:\n      group: cobix-merge\n      cancel-in-progress: false\n", _job)
check("the concurrency group is on the decide job, not the workflow (item 1)",
      "concurrency" not in _top and _cc is not None and code.count("concurrency:") == 1, _top[-200:])
_if = re.search(r"\n    if: >-\n((?:      .*\n)+)", _job)
_ifs = _if.group(1) if _if else ""
_logins = set(re.findall(r"github\.event\.comment\.user\.login == '([^']+)'", _ifs))
_body_tests = re.findall(r"startsWith\(github\.event\.comment\.body, '([^']+)'\)", _ifs)
check("a comment starts a sweep only from cobi-cto, or samueltlee opening 'Ready for COBIx review' (item 2)",
      _logins == {"cobi-cto", "samueltlee"} and _body_tests == ["Ready for COBIx review"]
      and re.search(r"github\.event\.comment\.user\.login == 'samueltlee' && startsWith\(github\.event\.comment\.body, "
                    r"'Ready for COBIx review'\)", _ifs) is not None
      and code.count("github.event.comment.user.login") == 2, (_logins, _body_tests))
check("the comment body is read only inside the job's if, never in a run: step or env (item 2)",
      _ifs and code.count("github.event.comment.body") == 1 and "github.event.comment.body" in _ifs
      and "comment.body" not in code.replace(_ifs, ""))
check("a JS tests run starts a sweep on a pull request or a push to main, and nothing else (item 3)",
      re.sub(r"\s+", " ", _ifs).find("(github.event_name != 'workflow_run' || (github.event.workflow_run.event == "
                                      "'pull_request' || (github.event.workflow_run.event == 'push' && "
                                      "github.event.workflow_run.head_branch == 'main')))") >= 0, _ifs)
check("no doc or header cites the cron's minutes as the schedule (item 5)",
      not re.search(r":07( and |/|, ):37", wf) and not re.search(
          r":07( and |/|, ):37", open(os.path.join(HERE, "..", "docs", "ci_merge_lessons.md"), encoding="utf-8").read())
      and not re.search(r":07( and |/|, ):37", open(os.path.join(HERE, "..", "CLAUDE.md"), encoding="utf-8").read()))
check("it squash-merges pinned to the head SHA, after reading comments and reviews to the last page",
      'merge_method=squash' in open(os.path.join(HERE, "..", "scripts", "cobix_merge.py")).read()
      and '"sha=" + head' in open(os.path.join(HERE, "..", "scripts", "cobix_merge.py")).read()
      and "/reviews" in open(os.path.join(HERE, "..", "scripts", "cobix_merge.py")).read())

print("cobix_merge_test.py: %d/%d checks passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
