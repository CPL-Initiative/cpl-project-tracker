---
title: Troubleshooting — dashboard, Pages, scrape, and the stop-hook false positives
created: 2026-08-19
updated: 2026-12-28
tags: [reference, troubleshooting, dashboard, pages, cron, scrape, stop-hook]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference
related:
  - "[[CLAUDE]]"
---

<!-- Moved out of CLAUDE.md on 2026-08-19 (Session 171, SkyLoad) — same
     pare-down as pipeline_reference / kb_build_status / mid_lifecycle. It is
     symptom-triggered reference: you go looking for it when something is
     broken, so it does not need to be resident in every session's context.
     5,302 bytes of tax on every run, for a page nobody reads until they need it. -->

## Troubleshooting

### Dashboard not updating
1. Check the GitHub Actions run — Actions tab in GitHub
2. Check `live_metrics.json` → `scraped_at` timestamp
3. Check if commit was pushed (`git log origin/main -5`)
4. If browser shows stale content, hard-refresh (Ctrl/Cmd+Shift+R)

### The site build stays at "Commit and push to main"
Another change merged while the build was publishing. The step's push is then refused, and it rebases. When the merge
changed a file the build reads (anything outside `docs/` and `tests/`), the step builds once more from the new `main`,
about ten minutes, and pushes again. It rebuilds at most once a run; a later merge costs a rebase and a push. On
December 28 the step took 10 minutes 49 seconds that way (run 52263224865). The header of
`.github/workflows/daily-dashboard.yml` names each case, and what ends a run red.
1. Read the step's log first. Never start a second build beside it.
2. **While a build runs, a finished low-risk pull request waits as a draft.** Mark it ready once *Daily dashboard update*
   is on `main`.

### Pages deploy failed / site still stale after a merge
1. The merge landed on `main` but Pages didn't publish → check the **"Deploy
   Pages (lean)"** (`pages.yml`) run for that commit (Actions tab).
2. A transient Pages **503** (`No server is currently available` / `is
   githubstatus.com reporting a Pages outage`) fails ONLY the final deploy step —
   the lean-site assembly + served-path assertion passed, so the build is fine.
3. Fix = re-deploy by **dispatching a FRESH run**:
   `mcp__github__actions_run_trigger run_workflow pages.yml ref main`. Do **NOT**
   `rerun_failed_jobs` — re-running the job re-runs the upload step, leaving TWO
   `github-pages` artifacts → `deploy-pages` fails with *"Multiple artifacts named
   github-pages"*. Playbook: [`docs/kb-notes/playbook-github-pages-manual-redeploy.md`](docs/kb-notes/playbook-github-pages-manual-redeploy.md).
3a. **`Found 0 artifact(s)`** in `deploy-pages`, 0.3 s after the upload finalized (three runs, S745): the site keeps
   serving the previous build while the run reads red. Since #3916, `pages.yml` waits 20 s before `deploy-pages` and
   retries once after 60 s (live from run 46063125125). If it still fails, dispatch a fresh run as in step 3.
4. **`allowlisted path is not in the commit: <path>`** in "Assemble lean site" (the
   Pages allowlist, #3104): a file or folder with a `publish` line in
   `.github/pages_allowlist.txt` was renamed or deleted. The site stays on its last
   good build, and **dispatching again fails the same way.** Fix in a PR: rename or
   remove the line, or mark it `publish?` when a workflow will create the path later.
5. **`B every tracked file is under a publish line ...` fails** in
   `tests/pages_allowlist.test.js` (the lints job, every PR and `main`): a new path
   has no line. Decide it in the same PR: `publish <path>` if a page reads it,
   `withhold <path>` if not (a pattern needs a fixed stem or folder; never
   `*.js`, `*.html` or `*.json` alone). For a generator output the workflow will
   commit later, add `publish? <path>`. Check F names any path a workflow
   stages with `git add` that has no line yet.

### Scrape returning errors
1. The daily run's scrape step logs the worker's HTTP status and reply, and the run's last
   step turns it red when the scrape failed (S601). Test by hand:
   `curl -H "x-scrape-secret: <SCRAPE_SECRET>" https://cpl-proxy.slee-548.workers.dev/scrape`
   (the old `CPL_SCRAPE_2026` value was rotated out; never paste the live one into a doc).
2. `Invalid or missing secret` (HTTP 403) → GitHub's `CPL_SCRAPE_SECRET` and the Worker's
   `SCRAPE_SECRET` disagree. Set both to the same value in one sitting
   ([`rotation_guide`](../security/rotation_guide.md)).
3. `CPL API returned 502` → CCCCO Dashboard may be down
4. `ALL COLLEGES row not found` → API response structure may have changed

### KPI values stale but date updated
- Pipeline updates the "Updated" date but only refreshes KPIs if
  `live_metrics.json` has newer data
- Check `live_metrics.json` → `scraped_at`
- If old, the scrape step failed — test the worker endpoint directly

### "Duplicate sections" / HTML growing on every run
- You've likely removed or broken the idempotency guard in
  `excel_to_dashboard.py`. Verify the strip block anchored on the
  `/* ═══ MAP Articulation Analysis Cards ═══ */` start/end markers (plus the
  legacy "MAP Exhibit Analysis Cards" pattern) still runs before re-injection.
  (There is no `EXHIBIT_CSS_MARKER` symbol in the code — don't grep for it.)

### `kpi_history.json` 1d delta shows stale comparison
- Check for date gaps in the JSON. If yesterday is missing, backfill with
  `"_interpolated": true`.

### Stop hook demands an amend on a `noreply@github.com` commit (REMOTE sessions)

**Do NOT amend. That commit is GitHub's own squash-merge, it is on `main`, and
amending it rewrites `main` — Rule 5.** The nag is a false positive.

**Why it recurs in Claude-Code-on-the-web sessions (diagnosed 2026-07-30, three
times in one session before the cause was found):** the repo ships an improved
hook at [`scripts/stop-hook-git-check.sh`](scripts/stop-hook-git-check.sh) that
excludes `noreply@github.com` (squash-merges) and
`github-actions[bot]@users.noreply.github.com` (the daily cron, #939). CLAUDE.md's
install step is `cp scripts/stop-hook-git-check.sh ~/.claude/` — **and that works
on Sam's local machine, but NOT in the remote sandbox.** The harness *re-provisions
its own copy* of `~/.claude/stop-hook-git-check.sh` (together with
`session-start-git-identity.sh`, `stop-hook-reply-gate.py`,
`user-prompt-submit-reply-reminder.py` and `launcher-settings.json` — all get the
same fresh mtime), silently reverting the repo version mid-session.

So in a remote session:
- Copying the repo hook clears the nag **until the next re-provision**, then it
  returns. Don't keep re-copying and don't treat it as newly broken.
- Check with `grep -c 'noreply@github.com' ~/.claude/stop-hook-git-check.sh` —
  `0` means the harness copy is active (the repo copy has 5).
- The correct response is always: **verify the flagged commit's committer is
  `noreply@github.com` (or the cron bot) and that it is an ancestor of
  `origin/main`, then ignore it.** `git log -1 --format='%h %ce %s' <sha>`.

**Variant — "There are N unpushed commit(s) on branch `claude/...`" — FIXED,
Session 228, 2026-09-04.** A SessionStart hook now runs
[`scripts/patch_stop_hook.py`](scripts/patch_stop_hook.py), which patches the
harness's own copy so the unpushed check counts **commits on no remote ref**
(`git rev-list HEAD --not --remotes`) instead of a range against a stale
upstream. If the nag returns, the patch did not run — `python3
scripts/patch_stop_hook.py` — or the harness hook changed shape, in which case
the script says so on stderr and re-deriving its `TARGET` line is the fix.
Guarded both ways by `tests/stop_hook_git_check_test.py`.

⚠️ **In a three-repo session that SessionStart hook never runs** (the repo's
settings file is INERT there; `scripts/check_hooks_live.py` says so), which is
how the nag came back on 2026-09-25 (S288: "There are 2 unpushed commit(s)"
after #1693's squash-merge deleted the branch's remote). Since then
`check_hooks_live.py --fix` applies the patch too and prints a `STOP HOOK:`
line when it did anything; `tests/install_prompt_guards_test.py` pins the
wiring. It opened every session from 2026-09-20 until Sam dropped it from the
opening line on 2026-09-28, so run it when the nag appears.

**What was actually wrong (measured 2026-09-04, after it had fired in nearly
every session since August).** Two faults, and only fixing both stops it:

1. **The predicate.** The environment manager creates a **local**
   `refs/remotes/origin/claude/<slug>` pinned at the session's *starting*
   commit, for a branch that has never existed on GitHub. `git rev-parse
   "origin/$branch"` resolves that local ref, so the hook believes there is a
   published upstream frozen at session start, and anything landing on the
   branch afterwards — *including a fast-forward onto already-published `main`* —
   counts as unpushed. On `claude/teleport-k4v8f3`: `origin/<branch>..HEAD` = 1,
   `HEAD --not --remotes` = 0. (The earlier Session-128 reading — "the branch
   auto-deletes at merge, so the remote is gone" — describes a real adjacent
   case, but the ref here was never deleted; it was never *created* on the
   remote at all.)
2. **The fix could not reach it.** The repo copy's Session-32 guard (`HEAD is an
   ancestor of origin/main → exit 0`) already handles this — and **has never
   once run in a remote session**, because the harness copy is what executes.
   ⚠️ Consequence for testing: an end-to-end test against
   `scripts/stop-hook-git-check.sh` passes *with or without* the fix, since that
   guard masks the case. The guard test uses a vendor-shaped hook instead; this
   was caught by perturbation, not by reasoning.

Do **not** fix it by copying the repo hook over the harness one: theirs carries
SSH-signature detection (`%G?` reports `N` for correctly SSH-signed CCR commits,
so our check is wrong under CCR), `--not --remotes` scoping on the signature
check, and non-linear-history rebase advice. Patch one line; keep their work.

Confirm in one command, all local except the last:

```bash
git log -1 --format='%h %ce %s' HEAD                  # committer = noreply@github.com
git log origin/main..HEAD --oneline | wc -l           # 0 = nothing unpushed
git merge-base --is-ancestor HEAD origin/main && echo published
git ls-remote --heads origin <branch> | wc -l         # 0 = auto-deleted at merge
```

`git branch --unset-upstream` clears the stale tracking ref and quiets it until
the next merge. ⚠️ Wrap any networked git call in `timeout` — `git fetch --prune`
hung for the full 2-minute limit in this sandbox at least once.

### CI dies at `npm install` with a 404 on a package tarball

**Symptom.** Every workflow on every branch fails three seconds in, at
`Run npm install`, before a single test body runs:

```
npm error 404 Not Found - GET https://registry.npmjs.org/playwright/-/playwright-1.63.0.tgz
```

**Cause — and it is not the branch you are on.** `package-lock.json` is
**gitignored** in this repo (`.gitignore:20`), so CI has no lockfile and
`npm install` resolves every RANGE against the registry *at run time*. A caret
(`^1.62.1`) therefore means "whatever npm calls latest this minute". On
2026-09-04 playwright published 1.63.0 with a tarball that 404s, and every run
after that moment died — including runs whose diff touched nothing near it. The
run half an hour earlier on the same branch had passed.

**Fix.** Pin each direct dependency EXACTLY in `package.json` — there are only
two, so a lockfile would add nothing a pin does not. Verify the way CI does:

```bash
rm -rf node_modules && npm install
```

Bump a pin deliberately when you want a newer version; never widen one back to a
range while the lockfile stays ignored. ⚠️ **A red run whose failure names a
package rather than a test is almost never the PR's** — check whether the base
branch fails the same way before debugging your own diff.

**A transitive range can race the registry too (S729, #3817).** `npm error code ETARGET` for
`tldts-core@^7.5.6` killed every job: tldts 7.5.6 was published before its core reached the
registry. A pin on our direct dependency does not reach that range; one `rerun_failed_jobs`
some minutes later cleared it.

### docx library errors
- Local `docx.min.js` is v8.0.4 UMD, 334KB. CDN versions were unreliable — do
  **not** switch back to CDN. To refresh the local copy:
  `npm pack docx@8.0.4`, extract, copy `umd/docx.min.js`.

## The stop-hook nags

*Relocated from `CLAUDE.md` at the 2026-09-09 checkpoint — symptom-triggered
reference, read only once you have seen the nag, so it is PULL. The pointer in
`CLAUDE.md`'s Troubleshooting section stays.*

⚠️ **The "N unpushed commits on `claude/...`" nag is FIXED (Session 228)** — the
SessionStart patch makes the hook count commits on NO remote ref, which is what
"unpushed" means. If it returns, the patch did not run:
`python3 scripts/patch_stop_hook.py`. The "Unverified `noreply@github.com`"
variant is still a false positive — **do not amend, do not push**; amending
rewrites `main` (Rule 5). Both are covered there with the confirming commands.

## A data load turns a test red (Fix 1, Sam, 2026-12-11)

The JS suite on pull requests and on main reads the bot's data as of `refs/tags/ci-pin-status-green`
(`scripts/pin_status_data.sh`): every file that only `github-actions` commits changed since the pin is read at the pin.
`live-data-checks.yml` runs the suite on main's head with no pin every four hours and moves the pin when it passes.
A data load that breaks a test therefore shows up as the issue **Failing: Live data checks**, not as a red `main`,
and the merge queue keeps moving. Fix the test or the data in a normal PR. **Label a PR that changes a test to expect
the new data `live-data`:** its suite then reads the live data, so it can pass, merge, and let the next live run move
the pin (COBIx on #4596). After merge, start one Live data checks run by hand and confirm the tag
`ci-pin-status-green` appears and a later suite run logs "held the data at pin".
The pin step fails open: with no pin or any doubt it leaves the tree alone. The lints and the `fast` job do not pin.
**A pull request's suite reads two figures for one thing, and the same test passes on your machine:** the pull request
changed one file of a set that one job writes, and the pin put the others back. #5657 edited
`kb/status/program-requirements.json` after a census had moved the count, and the Commons drew 15,844 in one place and
15,841 in another. Naming that pair alone left the job's history file behind, and the next run failed on it (S880). List
every file the job commits, and put on one line of `BUILT_SETS` in the script each one that a test compares with another;
a set is held whole or left whole. Give it a case in `tests/pin_status_data_test.py`. Before the push, merge `main` in a
scratch worktree, run the script and the suite's two build steps there, and run every test that reads one of the files;
then once more with a commit of the day before as the pin.
