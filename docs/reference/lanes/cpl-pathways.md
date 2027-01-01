---
title: "CPL Pathways — lane state"
created: 2026-12-30
updated: 2026-12-30
tags: [reference, roadmap-lane]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# CPL Pathways

**This is the one note for this workstream.** Add to it here: change a line that is no longer true. **What the lane is:** the
public page `#cpl-pathways` as the one place where every need is met first (a student, a college, an adult school or noncredit
program, an employer or workforce board, a standards body), and the views for each audience that come from it later.

**Kept elsewhere:** how a program's page is built, its credit and its skills are the [My College lane](my-college-action-page.md)'s;
the Adult Ed page and what learning partners teach are the [NC / Learning Partners lane](nc-learning-partners.md)'s; the records
behind the programs are the program requirements lanes'.

## Status

As of December 30, 2026:

- **Live:** the credentials adult schools and noncredit programs teach toward, on the Credentials list, with *Also taught in* and
  two filters ([#5892](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5892)). A follow-up to Sierra moves the page to
  the college's pathway ([#5886](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5886)).
- **On its checks:** a page for each credential, `#cpl-pathways/credential/<title>`, with the route across the top
  ([#5895](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5895)); a credit request that carries its evidence, each
  skill beside the course outcome ([#5893](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5893)).
- **Built, next in line:** a school's own route (`/class/<School>`), *Copy link* and *Print*, and the filter *No credit yet*.

## Rulings in force

- **One pathway, five views** (Sam, December 30, 2026, about 1:12 PM PT, on the mock): *"one pathway looks like the right idea"*.
  `r-one-pathway-five-views-sam-2026-12-30`
- *"pick the best features from each view and make sure a version of those are on our views"* (1:15 PM PT).
  `r-best-features-of-each-view-on-our-views-sam-2026-12-30`
- *"both live"* (1:14 PM PT): the adult ed and noncredit credentials, and the skill evidence on a request (about $3 to score).
  `r-adult-ed-credentials-and-request-evidence-live-sam-2026-12-30`
- A page and Sierra give one answer. `r-cpl-pathways-page-and-sierra-one-answer-sam-2026-12-29`
- Match notes are the college's: a student never sees them (December 30).
- **Two conditions told to Sam with the plan:** every view reads one set of data and keeps no file of its own, and the way into
  MAP comes before any new public view.

## The best features, and where each one stands

| Feature | From | On CPL Pathways |
|---|---|---|
| Colleges that give credit, nearest first | student | the credential's page, *Credit* |
| Classes toward it, adult schools first | student, adult ed | the credential's page, *Classes* |
| What it counts toward, to the degree | student | the credential's page, the route and *Programs* |
| Could adopt, with the evidence | college | the credential's page, *Request Adopt* and *Evidence* (College view) |
| The school's name first, and a page to hand on | adult ed | `/class/<School>`, *Copy link*, *Print* (next pull request) |
| Taught widely, no credit yet | adult ed | the filter *No credit yet* (next pull request) |
| Who trains and who gives credit, by region | employer, workforce board | the credential's page, *Regions* |
| Skills, as the exam or standard prints them | employer, standards body | the credential's page, *Skills* |
| The courses each college matched | standards body | the credential's page, *Credit* |
| A filled-in exhibit to carry into MAP, its status read back | college | after; it needs MAP's side |

## Next

1. The doors: a program's certification panel (`cpl_pathways_certs.js`), the Adult Ed page and the Credential Catalog each open a
   credential's page. An edit to `library/adopt/index.html` needs `python3 scripts/library_a11y_line.py adopt` run again.
2. Sierra's follow-up opens a credential's page by its address.
3. The scoring of the evidence: 60 pairs read by hand first, then the 10,877 strong pairs.
4. The way into MAP: a filled-in exhibit and its status.
5. The adult ed view, then the current Adult Ed page becomes it. The employer view last, with one workforce board and one
   occupation to start.

## How it works

- `cpl_pathways.js` keeps the address and the state (`listMem.L`: `cred`, `school`); each view is a file of its own
  (`cpl_pathways_<view>.js`) that draws from the `ctx` it is handed. `tests/every_view_has_an_address.test.js` and
  `tests/cpl_pathways_microcopy.test.js` name every view file.
- The credential's page reads the Credential Catalog's rows (`library/adopt/adopt_data.json`), the Adult Ed page's programs
  (`caep_core.json`, through `cpl_pathways_taught.js`), the pathway file (`kb/status/program_ladders/search.json`) and
  `credential_skills.json`. No two credentials in the Catalog share a title, so a title is a safe address.
- The skills file is keyed by issuer and name; 138 of the 2,577 credentials match both, so a name held once under another issuer
  answers too (EMT's skills, the NREMT exam's, are filed under an adult school's course).
