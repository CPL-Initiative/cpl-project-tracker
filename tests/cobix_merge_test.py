#!/usr/bin/env python3
"""The COBIx merge decision (S759, 2026-12-01): scripts/cobix_merge.py decide() and its workflow.

Guards: a PR merges only on a green `test` and the newest cobi-cto <!-- cobix --> "No blockers" naming its head, or a
head it only merged main into; a later comment with blockers, another login, an unmarked comment or a named SHA the
PR's own files moved past all hold it; a migration apply, a `hold` label and a red main (without `fixes-main`) hold
it; and the workflow merges only with MERGE_BOT_TOKEN, triggers only on cobi-cto's comments, and runs main's code.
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
                       "mergeable_state": "clean", "labels": [], "head": {"sha": H, "repo": REPO}}, **k)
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
check("holds: two verdict lines in one comment", not d(comments=[C(V(H) + "Verdict: No blockers on %s\n" % OLD)])[0])
older = [C(V(OLD))]
check("merges: the verdict names one of the PR's commits the head only merged main into (carried)",
      d(comments=older, carried=lambda s: s == OLD)[0] and "carried" in d(comments=older, carried=lambda s: s == OLD)[1])
check("holds: the verdict names a commit the head's own change moved past", not d(comments=older)[0])
check("holds: the verdict names a SHA that is not one of the PR's commits",
      not d(comments=[C(V("c" * 40))], carried=lambda s: True)[0])
check("holds: a head in another repository", not d(pr=PR(head={"sha": H, "repo": {"full_name": "x/y"}}))[0])
check("holds: a migration apply waits for Sam", not d(files=["kb/migrations/.apply"])[0])
check("holds: an added DELETE, TRUNCATE, DROP or UPDATE of kb_curation outside a receipt or rollback",
      all(not d(files=[{"filename": "kb/x.sql", "status": "added", "patch": "+" + q}])[0] for q in
          ("delete from public.kb_curation where 1=1;", "TRUNCATE course_outcomes;", "drop table x;",
           "update public.kb_curation set value = '{}';")))
check("merges: the same lines inside a receipt or a rollback file",
      d(files=[{"filename": "kb/receipts/r.sql", "status": "added", "patch": "+delete from x;"},
               {"filename": "kb/migrations/y_rollback.sql", "status": "added", "patch": "+delete from x;"}])[0])
check("holds: a removed person-entered file or receipt, or a .sql file GitHub shows no patch for; a harvested file may go",
      not d(files=[{"filename": "kb/reference/a.json", "status": "removed"}])[0]
      and not d(files=[{"filename": "kb/receipts/a.json", "status": "removed"}])[0]
      and d(files=[{"filename": "kb/program_requirements_college/x/capture_preview.json", "status": "removed"}])[0]
      and not d(files=[{"filename": "kb/big.sql", "status": "added"}])[0])
check("holds: a reviewer's latest review requests changes; a later approval clears it",
      not d(reviews=[{"user": {"login": "u"}, "state": "CHANGES_REQUESTED"}])[0]
      and d(reviews=[{"user": {"login": "u"}, "state": "CHANGES_REQUESTED"}, {"user": {"login": "u"}, "state": "APPROVED"}])[0])
check("holds: the hold label", not d(pr=PR(labels=[{"name": "hold"}]))[0])
check("holds on a red main: no fixes-main label, or fixes-main without a full-mode test on the head",
      not d(red=True)[0] and not d(pr=PR(labels=[{"name": "fixes-main"}]), red=True)[0])
check("merges on a red main: fixes-main and a full-mode test passed", d(pr=PR(labels=[{"name": "fixes-main"}]), red=True, full=True)[0])
check("holds: a draft, a closed PR, another base, or GitHub reading it blocked, dirty or behind",
      not any(d(pr=PR(**k))[0] for k in ({"draft": True}, {"state": "closed"}, {"base": {"ref": "x", "repo": REPO}},
                                          {"mergeable_state": "blocked"}, {"mergeable_state": "dirty"},
                                          {"mergeable_state": "behind"})))
check("merges on unstable (a non-required check red)", d(pr=PR(mergeable_state="unstable"))[0])

wf = open(os.path.join(HERE, "..", ".github", "workflows", "cobix-merge.yml"), encoding="utf-8").read()
code = "\n".join(l for l in wf.splitlines() if not l.lstrip().startswith("#"))
check("the workflow merges only with MERGE_BOT_TOKEN, and otherwise runs --dry",
      "secrets.MERGE_BOT_TOKEN" in code and "--dry" in code and re.search(r'if \[ "\$HAS_BOT" = true \]', code))
check("every run sweeps all open PRs, and a schedule sweeps too (no event is lost to the concurrency group)",
      "schedule:" in code and "open_prs" in open(os.path.join(HERE, "..", "scripts", "cobix_merge.py")).read())
check("it never checks out a pull request's code (issue_comment and workflow_run run main's scripts)",
      "ref:" not in code and "pull_request_target" not in code)
check("it squash-merges pinned to the head SHA, after reading comments and reviews to the last page",
      'merge_method=squash' in open(os.path.join(HERE, "..", "scripts", "cobix_merge.py")).read()
      and '"sha=" + head' in open(os.path.join(HERE, "..", "scripts", "cobix_merge.py")).read()
      and "/reviews" in open(os.path.join(HERE, "..", "scripts", "cobix_merge.py")).read())

print("cobix_merge_test.py: %d/%d checks passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
