# CPL Pathways candidates

`python3 kb/_build_cpl_pathways_candidates.py` writes two files:

- `cpl_pathways_candidates.json` holds every candidate: each California community college bachelor's degree, each
  certificate or associate degree that feeds one, and each transfer pathway the program ladders model.
- `cpl_pathways_families.json` holds the complete families alone. The front page of CPL Pathways draws one card for each,
  and each stage on the card opens its page.

Six stages: high school, adult school, certificate, associate degree, bachelor's degree, career. A stage is held only where
a record on file shows it at that college. An empty stage names one official public URL, or `none found`.

A family is a college and the bachelor's degree or transfer program its rows lead to. The rows of a family share its stages.

- **High school.** A class the college gives CPL for, whose title names a high school or its district, or which MAP files as
  high school coursework.
- **Adult school.** An adult school's class first, then a college's noncredit: a class the college gives CPL for, the
  pathway's own noncredit program, or a class in the college's own region for a credential that earns CPL there
  (`library/adult-ed-cpl-starting-points/classes_by_credential.json`).
- **Career.** The careers a program's catalog page names, an apprenticeship, or a credential that is itself the name of an
  occupation.

The first two, and a career that rests on a credential, count only through a course in the pathway's own field. A subject is
in the field when it makes up at least a quarter of the courses the certificate or degree requires, or of all the courses it
lists. KIN 30, a first aid course on a list of choices, is no step into early childhood education. In a transfer pathway the
course must be one the transfer degree itself lists.

Complete families come first, then the rows nearest to complete. Ties break by the courses of the pathway that have CPL at
the college.

No workflow rebuilds these files. Run the builder when the class list or MAP's exhibits have changed.

Test: `node tests/cpl_pathways_candidates.test.js`.
