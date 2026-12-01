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
PR = lambda **k: dict({"state": "open", "draft": False, "base": {"ref": "main"}, "mergeable_state": "clean",  # noqa: E731
                       "labels": [], "head": {"sha": H}}, **k)
C = lambda body, who="cobi-cto": {"user": {"login": who}, "body": body}  # noqa: E731
OK = [C("<!-- cobix -->\n## COBIx\n\n**No blockers on %s.**" % H)]
never = lambda sha: False  # noqa: E731
d = lambda pr=None, test=True, comments=OK, files=(), red=False, carried=never: M.decide(  # noqa: E731
    pr or PR(), test, comments, list(files), red, carried)

check("merges: green test and No blockers naming the head", d()[0], d())
check("holds: `test` has not succeeded", not d(test=False)[0])
check("holds: no COBIx comment", not d(comments=[])[0])
check("holds: the newest COBIx comment lists blockers, even after an earlier No blockers",
      not d(comments=OK + [C("<!-- cobix -->\nI found **one blocker**. Checked head `%s`." % H)])[0])
check("holds: a No blockers from another login, or without the mark",
      not d(comments=[C("<!-- cobix --> No blockers on %s" % H, who="someone")])[0]
      and not d(comments=[C("No blockers on %s" % H)])[0])
older = [C("<!-- cobix --> No blockers on %s." % OLD)]
check("merges: No blockers on an older head the current one only merged main into (carried)",
      d(comments=older, carried=lambda s: s == OLD)[0] and "carried" in d(comments=older, carried=lambda s: s == OLD)[1])
check("holds: No blockers on an older head whose own change moved since", not d(comments=older)[0])
check("holds: a migration apply waits for Sam", not d(files=["kb/migrations/.apply"])[0])
check("holds: the hold label", not d(pr=PR(labels=[{"name": "hold"}]))[0])
check("holds: a red main, unless the PR is labeled fixes-main",
      not d(red=True)[0] and d(pr=PR(labels=[{"name": "fixes-main"}]), red=True)[0])
check("holds: a draft, a closed PR, another base, or GitHub reading it blocked, dirty or behind",
      not any(d(pr=PR(**k))[0] for k in ({"draft": True}, {"state": "closed"}, {"base": {"ref": "x"}},
                                          {"mergeable_state": "blocked"}, {"mergeable_state": "dirty"},
                                          {"mergeable_state": "behind"})))
check("merges on unstable (a non-required check red)", d(pr=PR(mergeable_state="unstable"))[0])

wf = open(os.path.join(HERE, "..", ".github", "workflows", "cobix-merge.yml"), encoding="utf-8").read()
code = "\n".join(l for l in wf.splitlines() if not l.lstrip().startswith("#"))
check("the workflow merges only with MERGE_BOT_TOKEN, and otherwise runs --dry",
      "secrets.MERGE_BOT_TOKEN" in code and "--dry" in code and re.search(r'if \[ "\$HAS_BOT" = true \]', code))
check("a comment triggers it only from cobi-cto", "github.event.comment.user.login == 'cobi-cto'" in code)
check("it never checks out a pull request's code (issue_comment and workflow_run run main's scripts)",
      "ref:" not in code and "pull_request_target" not in code)
check("it squash-merges pinned to the head SHA, after reading comments and reviews to the last page",
      'merge_method=squash' in open(os.path.join(HERE, "..", "scripts", "cobix_merge.py")).read()
      and '"sha=" + head' in open(os.path.join(HERE, "..", "scripts", "cobix_merge.py")).read()
      and "/reviews" in open(os.path.join(HERE, "..", "scripts", "cobix_merge.py")).read())

print("cobix_merge_test.py: %d/%d checks passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
