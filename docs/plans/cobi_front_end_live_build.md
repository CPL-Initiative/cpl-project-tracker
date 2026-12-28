---
title: "COBI's front end, built live from the mock"
created: 2026-12-28
updated: 2026-12-28
tags: [plan, cobi, ui, front-end]
kb-status: internal
obsidian-folder: cpl-project-tracker/plans
related:
  - "[[reference-ui-design-system]]"
  - "[[design-principles]]"
  - "[[cobi-dark-mode]]"
---

# COBI's front end, built live from the mock

Sam, December 28, 2026: *"I've never been happy with the cobi masthead/header or side menu or even the large kpi cards. can you reimagine the whole front end"*. On the mock: *"in love with this"*, then *"yes, let's go with your mock for the front end!"* (`r-build-cobi-live-front-end-from-the-mock-sam-2026-12-28`). The mock's source is in the vault, `04-projects/cpl-initiative/20261228_cobi_front_end_mock/`.

## Rulings it keeps

- Students served, credit applied and credit transcribed lead at one size (`r-applied-and-transcribed-credit-count-equally-with-students-sam-2026-12-28`).
- The mountains follow real Sierra ridgelines, in green, brown and granite with some gray, faint contour lines, no sun. The light comes from the upper left and the seal is ghosted in the band.
- The sky is one blue from edge to edge, a touch lighter as it nears the ridge, with no painting behind the mountains; every college's name is white and stands in clear sky (`r-front-end-plain-blue-sky-all-across-sam-2026-12-28`).
- A hint of yellow sunlight comes from the corner beside the white light (`r-front-end-hint-of-yellow-sunlight-sam-2026-12-28`).
- The logo is *Cobi* in Young Serif with a gold dot on the *i*; the *C* alone has the dot in its center. *Credit for Prior Learning Initiative* stands beside it. The written name stays COBI until Sam says otherwise.
- The First Light greeting keeps its painting. Links are blue words with no underline at rest. No all capitals.

## Approach

One script, `cobi_front.js`, draws the new front over the old one behind a switch, so COBI never shows half of it. The old menu stays in the page, hidden, and the new menu reads it: the groups, a site's own filter, the Admin arrangement and each view's address keep working because their owner is unchanged. `?front=new` shows the new front before the switch; `?front=old` shows the old one after it.

| Today | In the new front |
|---|---|
| Seal and COBI wordmark | The logo and *Credit for Prior Learning Initiative*; the seal is in the band |
| Quick start box | The search box in the header, the same box moved |
| Side menu groups | Words across the header, each opening a panel with its views and a line on each; *All views* lists every one |
| Sign-in, theme, About, Today's painting, last updated, Manually Refresh COBI | The account panel, the same controls moved |
| Three of the large cards | The three figures, each with its ridge |
| The other large cards | *All figures*, one table: the figure, its change over 1, 7 and 30 days, a link to the place that holds what it counts |
| Path to 2030 chart | A fold under the figures; *See 2030* raises the ridges |
| CPL Analytics | Stays below, unchanged |

## Data

- Each college's three figures: `window.COLLEGE_ACTIVITY_DATA`, written into the page by the daily build.
- The history: `kpi_history.json`. The goals: the workplan's own (students 250,000; units transcribed 750,000; units applied has no goal of its own, so the page says *at least 750,000*).
- *This week in the colleges*: a small daily builder keeps nine days of each college's three figures and writes the week's change.
- The ridgelines and contour lines: a file traced from U.S. Geological Survey elevation data, credited in the footer.

## As built

- **The switch** is `ON`, near the top of `cobi_front.js`. It stays false until pull request 3 makes it true.
- **A new view** shows in the new menu by itself, by name. Its line goes in `LINES`. Admin's names, groups, order and hidden views hold; `WORDS` shortens the three longest group names.
- **Growth** counts from the first day kept, April 14, 2026. The fall of August 6 and 7 was one college's records leaving the count, and they returned on December 20, so a count from any later day would read their return as growth. The changes over 1, 7 and 30 days are true counts too, and a college may load many records in one day; the page says so, and never calls a change a month's work.
- **The names on the skyline** keep the whole place in a college's name (Napa Valley, not Napa). Only *College* and *Community College* are left out, and Los Angeles reads LA.
- **A phone** has four words at its foot: Today, Views, Search and Account. The site picker is the first word under Views.
- **A side panel** starts under the band, and the band keeps the whole width of the window beside it. On a phone, what a view keeps at the foot of the window stands on the four words. A new side panel joins the list in `underBand()`; the test names one that is missing.
- **The words over the sky** are measured from the page's own pixels in thirteen states (`tests/cobi_front_contrast.js`), as part of `npm run a11y -- cobi-front`.
- **No funding figure**: the funding cards at the foot of the old Dashboard are hidden while the new front shows.
- **A failure while drawing** puts back everything it moved, and the old front shows.
- **Words to change with the switch**: about thirty lines in ten views send a reader to *the About menu in the header* for the team phrase or a sign-in (`team_phrase.js`, `sierra_training.js`, `cpl_stories.js`, `library.js`, `governance.js` and others). In the new front that place is *Sign in*, at the right of the header.
- **Retiring the old side menu** needs one thing first: the new menu reads `nav.cpl-tabs`, so that list stays in the page, hidden, or moves to data.

## Pull requests, in order

1. The files and the daily week count.
2. `cobi_front.js` behind the switch, its tests and its accessibility target.
3. The switch, after Sam has seen pictures of the real thing. The old header and side menu are retired a week later, in their own pull request.

## Ship checks

Every view opens from the new menu and from its old address, signed out and signed in; every figure is read from data; the words over the sky pass contrast in light and dark; one column on a phone with no sideways scroll; reduced motion; keyboard and screen reader names; `npm run a11y`.
