# Friction loop (agents complain)

Approved by Sam on Dec 24, 2026 (weekly cadence).

- **Filing.** At the end of each session (the last step of `/checkpoint`), Sky files **up to 2** GitHub issues
  for friction that genuinely slowed it down: flaky tests, broken scripts, stale docs. **Zero is fine, no quota.**
  Use the *Friction (agent complaint)* issue template (label `friction`). File only; don't fix it on the spot.
  COBIx files its own friction the same way.
- **Triage (COBIx, weekly sweep).** Group new `friction` issues, close repeats as `duplicate` linking the main one,
  and close any that don't reproduce. Label each group `friction:safe` (docs, tests, lints, scripts, CI config;
  no live data, no UI change) or `friction:risky` (Supabase writes, `kb/` data, the public site, or a CLAUDE.md rule).
- **Fixes.** Safe groups get one PR each on a `cobix/friction-<topic>` branch with `Closes #N`, through the normal
  merge sweep and CI, never pushed to `main`. **At most 3 safe PRs per sweep.** Risky groups get no PR: they are
  labeled `hold` and listed for Sam with a recommended fix and the cost tally.
