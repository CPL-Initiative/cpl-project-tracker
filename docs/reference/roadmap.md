---
title: "The Roadmap: one pointer row per lane"
tags: [reference, roadmap, lanes, memory]
---

# The Roadmap

Moved out of `CLAUDE.md` §11 (Sky 844, 2026-12-19), the memory simplification's Phase 1 (Sam approved it in S843:
*trim CLAUDE.md to push rules plus one pointer*). A session arrives with the question "what is the state of lane X",
so the table is PULL. The rules are unchanged: one pointer row per lane, the state lives in the lane file, touch a
row only when its state changes, never re-inflate a cell (`stacked_roadmap_cell` in `kb/_docs_audit.py` checks this
file). The rules in full: [`lanes/README.md`](lanes/README.md).

### Roadmap

| Phase | What | Status |
|---|---|---|
| 1c | More audit rules in `kb/_row_audit.py` — nine run daily; the tenth was measured and closed. | open work: 31 mixed courses to read — [lane state](lanes/audit-rules.md) |
| **Excel→Supabase Phase 2-4** | Retire the master `.xlsx`; Supabase is the record. | 🔨 in progress · open work — [lane state](lanes/excel-to-supabase.md) |
| **NC / Learning Partners** | Noncredit, not-for-credit, adult-school, ROP, HS-Cx and apprenticeship CPL: the six modes and the COBI register tab. | ✅ live · open work — [lane state](lanes/nc-learning-partners.md) |
| **MAP Users / student contact** | Every college landing page routes a student's CPL request to a real person. MAP routes on `primary_contact_email`. | ✅ live · open work — [lane state](lanes/map-users-student-contact.md) |
| **Partner crosswalks** | Which occupations we train for already earn college credit, and where; and what one college can carry. | ✅ live · open work — [lane state](lanes/partner-crosswalks.md) |
| **Governance & team enablement** | Decision rights, acceptance standards per input, the cadences that run, and onboarding as the team grows. | ✅ live · open work — [lane state](lanes/governance-team-enablement.md) |
| **Sierra retrieval + corpus** | Sierra answers credential questions off the CURATED layer, not the raw freehand titles colleges typed into MAP. | ✅ live · open work — [lane state](lanes/sierra-retrieval-corpus.md) |
| **Sierra's page redesign** | A cleaner public Sierra after america.gov: First Light's paintings, the audience chips, one conversation. | ✅ live · open work — [lane state](lanes/sierra-page-redesign.md) |
| **Sierra: false absences + the statewide flag** | Why Sierra says "none" when there is plenty, and why she disagreed with the Fact Sheet. | ✅ live · open work — [lane state](lanes/sierra-false-absences.md) |
| **Local course ↔ CR alignment** | Which of a college's courses to articulate against a credit recommendation, and how other colleges did it. | ✅ live · open work — [lane state](lanes/local-course-cr-alignment.md) |
| **Common CR Reference** | A canonical vocabulary for freehand credit-recommendation text, as the CER is for credential titles. | ✅ live · open work — [lane state](lanes/common-cr-reference.md) |
| **Military (ACE) CR Reference** | The same vocabulary question for the 98% of MAP's CR rows from ACE-reviewed military training. | ✅ live · open work — [lane state](lanes/military-ace-cr-reference.md) |
| **College CR evidence ("we approved it, but we have no CR")** | A college names courses for a CPL type but holds no credit recommendation; MAP needs one first. | ✅ live · open work — [lane state](lanes/college-cr-evidence.md) |
| **Disposition grain / student detail** | What a college has ACTED on, not just what credit exists. | ✅ live — [lane state](lanes/disposition-grain-student-detail.md) |
| **CPL clean-up worklist** | What to fix in the CPL data, in what order, and who fixes it. | ✅ live · open work — [lane state](lanes/cpl-cleanup-worklist.md) |
| **$50k / ESS 25-82 tab** | Turn the three outcome checkmarks into where-you-are, where-you-should-be and how-to-get-there, so colleges award real CPL in MAP. | 🔨 in progress · open work — [lane state](lanes/ess-25-82-tab.md) |
| **Implementation Funding tab / the $35M model** | The priorities, their shares and factors, what counts toward each, and the college-by-college allocation. | ✅ live · open work — [lane state](lanes/implementation-funding.md) |
| **CSM Workspace** | The team's per-college queue: requests to review, follow-ups and acceptances, over the funding tab's state. | ✅ live · open work — [lane state](lanes/csm-workspace.md) |
| **CPL Pathways** | The public page where every need is met first: programs, credentials, classes and credit on one route, for students, colleges, adult schools and employers. | ✅ live · open work — [lane state](lanes/cpl-pathways.md) |
| **My College (college action page) / MAP-team queue** | A college's stats, opportunities and to-dos inside CPL Pathways' college view; the same engine runs the MAP team's backlog. | ✅ live · open work — [lane state](lanes/my-college-action-page.md) |
| **College & district identity** | Every college and district name variant resolving to MAP's `college_id` and the CCCCO MIS district code. | ✅ live · open work — [lane state](lanes/college-district-identity.md) |
| **Admin tab / the side menu as data** | One place to manage the COBI side menu (order, grouping, naming, who sees what) beside what protects each tab. | ✅ live · open work — [lane state](lanes/admin-tab-side-menu.md) |
| **Noncredit CIP categories** | Which of the CO's ten noncredit CIP categories a program belongs to, and what that means for CDCP and funding. | 🔨 in progress · open work — [lane state](lanes/noncredit-cip-categories.md) |
| **Reviewer session lifetime & scope** | What "signed in" means, how long it lasts, and which browser tab has it. | ✅ live · open work — [lane state](lanes/reviewer-session-lifetime.md) |
| **Org & phrase scope / auth model** | Which sites exist, which phrase opens which, and whether shared phrases survive at all. | 🔨 in progress · open work — [lane state](lanes/org-phrase-scope-auth.md) |
| **CER procedures / the simpler CER tab** | Sam adds a rule in plain words; the nightly run applies the rules, then the classifier; Sam sees only the exceptions. | ✅ live · open work — [lane state](lanes/cer-procedures.md) |
| **EACR — Exhibit & CR Adoption** | One place to see every exhibit, its credit recommendations, and the colleges that could adopt it. | ✅ live · open work — [lane state](lanes/eacr-exhibit-cr-adoption.md) |
| **GR register / CO policy & regulation review** | Every CO priority area's regulatory and Ed. Code revisions under consideration, with the artifacts informing them. | ✅ live · open work — [lane state](lanes/gr-register.md) |
| **Public/private repo split** | Separate the public views (Sierra, Fact Sheet, veteran map, landing pages) from COBI and the methodology. | 🔨 in progress · open work — [lane state](lanes/public-private-repo-split.md) |
| **MAP Custom Reports (3 new) / ITPI automation** | Wire the three new MAP Custom Reports, load them, keep them fresh. | ✅ live · open work — [lane state](lanes/map-custom-reports.md) |
| **Discipline cross-listing** | Nest, alias, or give a course two homes: the 1,210 rows whose colleges disagree about discipline. | 🔨 in progress · open work — [lane state](lanes/discipline-crosslist.md) |
| **SkyView / the CCR curation interface** | Common courses by discipline, their local courses, and moving a course where it belongs. | ✅ live · open work — [lane state](lanes/skyview-ccr-interface.md) |
| **ESL packaging (the first fold)** | Collapse the ESL discipline to comprehensives + carve-outs — the proof that packaging reaches the target. | ✅ live · open work — [lane state](lanes/esl-packaging.md) |
| **Title 5 §55050 → Ed. Code Article 9** | A regulation that does not implement the statute it operates under — and the amendment package that fixes it. | ✅ live · open work — [lane state](lanes/t5-55050-article-9.md) |
| **COBI dark mode / the one theme control** | One header control setting every tab's and window's theme, and the token layer under it; carries the a11y remediation pass. | ✅ live · open work — [lane state](lanes/cobi-dark-mode.md) |
| **Memory tab / Autogenerate + the Briefing** | Drafting a memory row from a typed topic, reading entries back, and curating them. | ✅ live · open work — [lane state](lanes/memory-tab.md) |
| **Annual Workplan Goals / add, move, count** | The one editor of the workplan's structure: add, move and target sub-activities, and say what each number counts. | 🔨 in progress · open work — [lane state](lanes/workplan-annual-goals.md) |
| **Program requirements harvest** | Each program's required, list-choice and elective courses at 115 colleges, so CPL units saved can be shown. | 🔨 in progress · the catalog sweep — [lane state](lanes/program-requirements-harvest.md) |
| **The CPL Commons** | Every common reference under one tracking system; the first view a card per reference. | ✅ live · open work — [lane state](lanes/commons.md) |
| **Common Subjects Reference (CSR)** | One Common SUBJ per MQ discipline, the key every M-ID is minted under; the Commons' dash and a daily scan. | ✅ live · open work — [lane state](lanes/common-subjects-reference.md) |
| **CTDL and the partner exchange** | Credential Engine and WestEd plug into COBI through one exchange; COBI's records carry their CTDL identity. | 🔨 seed drafted, waits on Malone · open work — [lane state](lanes/ctdl-partner-exchange.md) |
| **My CPL Stories** | The student stories in one table, managed from a COBI tab behind the team phrase; PII fields held. | 🔨 in progress · open work — [lane state](lanes/my-cpl-stories.md) |
| **Repo size** | Bulky generated data out of the tree into the private bucket, and a size limit on every PR. | 🔨 in progress · open work — [lane state](lanes/repo-size.md) |
| Parked | Seven parked phases with no lane file (1b, PR-D, 2, 4, 5, 6, 7). | parked — [the rows](mid_lifecycle.md#parked-roadmap-rows) |
