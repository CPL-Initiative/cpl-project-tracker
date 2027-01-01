Sam, December 30, 2026: *"pick the best features from each view and make sure a version of those are on our views"* (`r-best-features-of-each-view-on-our-views-sam-2026-12-30`). A credential has its own page on CPL Pathways since #5895. This adds the ways into it from the other views, and the evidence for a college.

**What changes for a reader**

- **A program's certifications.** The panel of a certification leads to that credential's own page: *Colleges and classes*.
- **A college.** In the College view each certification it could adopt carries *Evidence* beside *Request*: the skills beside the course outcomes that ask for them.
- **Adult Education and Noncredit CPL Starting Points.** A school's panel, and one program's, lead to that school's own route to credit and a degree: *Degree route*.
- **Credential Catalog.** A settled credential's panel leads to the same page, for the college chosen: *Degree route*. The credentials no college has settled have no page there, so they show no link.
- **Ask Sierra.** *"I also have an EMT card"* opens that credential's page where no program fits or no college is named. It opened a search before.

**How the names meet.** The Adult Ed page groups its programs under 68 names of its own (*EMT certification*). An address may carry one of those names, and `opensAt` in `cpl_pathways_taught.js` finds the credential it stands for: 56 open one credential, 9 open the list of the several they stand for (*ASE automotive certifications*), and the 3 that name no certification offer no link.

**Tests.** `cpl_pathways_certs` (89), `cpl_pathways_taught_join` (17, on all 68 names), `cpl_pathways_student` (71), `public_adopt` (170), `adult_ed_noncredit` (12). Both new links were followed in a real browser: Chino Valley Adult School's EMT class opens its own route, and the Catalog's EMT panel opens Moreno Valley College's. Accessibility passes on each page touched.

No database, workflow or figure changes.
