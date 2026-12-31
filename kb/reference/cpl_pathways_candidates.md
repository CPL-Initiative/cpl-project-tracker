# CPL Pathways candidates

Read-only list for the CPL Pathways front page. Sky builds pages from
`cpl_pathways_candidates.json`. This note does not change `waysUp` or `firstThree`.

Each California community college bachelor's degree, each associate or certificate
that feeds one, and each transfer pathway the program ladders already model, is
one candidate. Six stages: high school agreement, adult school class, certificate,
associate, bachelor's, career. A stage is held only when the repo already holds
it. An empty stage names one official public URL, or `none found`.

Sorted nearest-to-complete first (most stages held). Ties break by CPL courses
already articulated at the college, then bachelor's programs before transfer
pathways before feeders.

Rebuild: `python3 kb/_build_cpl_pathways_candidates.py`.
Shape test: `node tests/cpl_pathways_candidates.test.js`.
