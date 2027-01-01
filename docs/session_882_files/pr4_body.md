Sam, December 30, 2026: *"there's still no throughput to MAP where the exhibits are built"*, then *"pick the best features from each view and make sure a version of those are on our views"* (`r-best-features-of-each-view-on-our-views-sam-2026-12-30`). This is the last feature on that list: the exhibit a request leads to.

**What a college sees.** The page behind a credit request already sets a certification's skills beside the course's outcomes (#5893). Below them it now shows one of two things:

- **Exhibit to adopt.** Where the Mapping Articulated Pathways (MAP) platform holds an exhibit for the credential, the page lists it with its link, the college's own first. An adopted exhibit skips MAP team review.
- **MAP exhibit draft.** Where MAP holds none, the page answers MAP's own *Create a New Exhibit* form, section by section in MAP's order, with *Copy* beside each answer and *Copy all* above them. The competencies are the skill areas both sides carry, in the certification's own words. The fields only the college can answer (hours, TOP, SOC and CIP codes, dates, notes) are named in one line.

**Where the form's fields come from.** The Library's published training guide to MAP's New Exhibit Module, which the draft links. A test holds each field and step the page names to that guide's words, so a change to the guide turns the test red.

**Where the answers come from.** The Catalog's card (title, issuer, MAP's CPL types, field), CPL-AI's comparison (description, competencies) and the course. The learning mode is the one most MAP exhibits of that type carry: *Industry training (I)* on 1,764 of 2,253 industry certifications, read December 30, 2026.

**Tests.** `tests/request_evidence.test.js`, 73 checks, ten of them new. Read in a real browser for CompTIA SecurityX in Allan Hancock College's AJ 162 (a draft) and for EMT at Chaffey College (37 exhibits to adopt). Accessibility passes in light and dark.

The page writes nothing, here or in MAP. No database, workflow or figure changes.
