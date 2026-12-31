---
title: "COBI's front end, built live from the mock"
created: 2026-12-28
updated: 2026-12-29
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

**State (S880, December 28, 5:05 PM PT): live for everyone since 4:12 PM PT,** and looked at on the site by day, at night and on a phone. Pull requests 1 to 3 below are merged: #5682, #5696 and #5701, with #5702 for the two sentences of the team phrase box. The fourth is open, [#5709](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5709) (Sam, about 4:13 PM PT: *"Make the fix"*): on a slow line the sky, the logo and the three figures stand still at once, after 0.9 seconds on a phone with a slow signal, from 6.8. The old front stays at `?front=old` until January 4, 2027 at least. Safari, Firefox and a real phone are not checked. No lane holds the front end, so its state stands here; the menu's data is [`admin-tab-side-menu`](../reference/lanes/admin-tab-side-menu.md)'s and the theme is [`cobi-dark-mode`](../reference/lanes/cobi-dark-mode.md)'s.

## Rulings it keeps

- Students served, credit applied and credit transcribed lead at one size (`r-applied-and-transcribed-credit-count-equally-with-students-sam-2026-12-28`).
- The mountains follow real Sierra ridgelines, in green, brown and granite with some gray, faint contour lines, no sun. The light comes from the upper left and the seal is ghosted in the band.
- The sky is one blue from edge to edge, a touch lighter as it nears the ridge, with no painting behind the mountains; every college's name is white and stands in clear sky (`r-front-end-plain-blue-sky-all-across-sam-2026-12-28`).
- A hint of yellow sunlight comes from the corner beside the white light (`r-front-end-hint-of-yellow-sunlight-sam-2026-12-28`).
- The logo is *Cobi* in Young Serif with a gold dot on the *i*; the *C* alone has the dot in its center. *Credit for Prior Learning Initiative* stands beside it. The written name stays COBI until Sam says otherwise.
- The First Light greeting keeps its painting. Links are blue words with no underline at rest. No all capitals.

## Approach

One script, `cobi_front.js`, draws the new front over the old one behind a switch, so COBI never shows half of it. The old menu stays in the page, hidden, and the new menu reads it: the groups, a site's own filter, the Admin arrangement and each view's address keep working because their owner is unchanged. The switch went on for everyone on December 28, 2026, after Sam saw pictures of the real page: *"Switch it on"*. `?front=old` shows the old front for a visit, for one week.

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

- **The switch** is `ON`, near the top of `cobi_front.js`, true since December 28, 2026. `?front=old` holds for the visit and leaves the page exactly as the script found it; `?front=new` undoes it. A page framed by another keeps the old front.
- **A new view** shows in the new menu by itself, by name. Its line goes in `LINES`. Admin's names, groups, order and hidden views hold; `WORDS` shortens the three longest group names.
- **Growth** counts from the first day kept, April 14, 2026. The fall of August 6 and 7 was one college's records leaving the count, and they returned on December 20, so a count from any later day would read their return as growth. The changes over 1, 7 and 30 days are true counts too, and a college may load many records in one day; the page says so, and never calls a change a month's work.
- **The names on the skyline** keep the whole place in a college's name (Napa Valley, not Napa). Only *College* and *Community College* are left out, and Los Angeles reads LA.
- **A phone** has four words at its foot: Today, Views, Search and Account. The site picker is the first word under Views.
- **A side panel** starts under the band, and the band keeps the whole width of the window beside it. On a phone, what a view keeps at the foot of the window stands on the four words. A new side panel joins the list in `underBand()`; the test names one that is missing.
- **The words over the sky** are measured from the page's own pixels in thirteen states (`tests/cobi_front_contrast.js`), as part of `npm run a11y -- cobi-front`.
- **On view** hangs six places when nobody has chosen others (`WALL`): CPL Pathways in the large window, then College Collections, Credential Catalog, CPL Fact Sheet, the Library and Sierra. SkyView left the wall on December 30, 2026, and stays in the menu, in the search box and at its address.
- **The choice of what hangs there** is made on the Admin tab's *Front page* card, for everyone, from one place to eight. It is one row of the menu's own table, `cobi_nav`: key `front-page`, the views in `orgs`, in order. The wall waits for it unseen, a second and a half at most; with no choice, or no answer, `WALL` hangs. A browser that was here before keeps the last choice it read. The card offers what everyone sees, then what a person sees once signed in (College Collections is one), marked *Team*, by the menu's own *Seen by*. A view that a site or a person cannot open is passed over.
- **A picture on the wall** is `cobi_front/wall_<view>.webp`, taken by `prototype/cobi_front/wall_pictures.js` and named in `PICTURES`. A view with none hangs as a blue plate with its name. The large window shows the most of a picture, so CPL Pathways' is taken larger.
- **No funding figure**: the funding cards at the foot of the old Dashboard are hidden while the new front shows.
- **A failure while drawing** puts back everything it moved, and the old front shows.
- **The first moments of a visit**: the front can be drawn only once every script has arrived, which takes seconds on a slow line. Until then the sky, the logo and the three figures stand still in their final places (`drawStill()`), the numbers read from the old cards, with nothing that acts. The front takes them away in the same step that draws it, and CPL Analytics waits until then, since Today is drawn above it. `tests/cobi_front_still.js` measures that nothing moves, as part of `npm run a11y -- cobi-front`.
- **The way to the sign-in** reads *at the top right of the page (Account on a phone)* in every view that names it. The word there is *Sign in*, *Hi CPL team*, a name or *Signed in*, so a line that names the place holds in all four. `tests/team_phrase_affordance.test.js` names a line that sends a reader to a place the page no longer has. The shared unlock box (`team_phrase.js`) changes its own two sentences in a pull request of its own, since that file is on the list a reviewer clears. Two funding lines keep *the account control in the header*.
- **A view has the whole width of the window**, 260 pixels more than beside the side menu. Activity cards are at least 320 pixels wide, so that each holds its own year table.
- **Retiring the old front**, in one pull request: the old header, side menu and large cards; `ON` and `?front=old` in `cobi_front.js`; the `?front=old` checks in `tests/cobi_front.test.js`; the `cobi-old-front` target in `a11y.config.js`; `scripts/check_cobi_header_layout.js`; and the two `?front=old` addresses in `prototype/cobi_front/wall_pictures.js`. Two things come first: the new menu reads `nav.cpl-tabs`, and the first moments read their three numbers from the old cards. Both stay in the page, hidden, or move to data.

## Pull requests, in order

1. The files and the daily week count.
2. `cobi_front.js` behind the switch, its tests and its accessibility target.
3. The switch, on for everyone, on Sam's go of December 28, 2026.
4. The first moments of a visit on a slow line, on Sam's go of December 28, 2026: *"Make the fix"*.
5. The old front retired, a week later, from January 4, 2027.

## Ship checks

Every view opens from the new menu and from its old address, signed out and signed in; every figure is read from data; the words over the sky pass contrast in light and dark; one column on a phone with no sideways scroll; reduced motion; keyboard and screen reader names; `npm run a11y`.

## After the switch: names, bars and the wall (Sam, December 30, 8:00 AM PT)

- **College names** and **Mountains / Bars** stand on the *See 2030* line and last only while the page is open ([#5882](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5882)). The bars stand in one row on one zero line ([#5884](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5884)): transcribed at the back and widest, applied, then students in front, so all three always show. They overlap and are never stacked. Units share one scale, so the pale bar against the brown one shows how much applied credit is transcribed; students have their own. The districts come from `kb/reference/funding_college_map.json`, never from `college_lookup.js`, which names ten of them wrong.
- **The bars look more uneven than the mountains** on purpose: the mountains keep small colleges in sight, the bars keep true proportion.
- **What the wall shows** is one row of `cobi_nav` (kind `tab`, key `front-page`, the views in `orgs`), written by the Admin tab's *Front page* card ([#5883](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5883)). A place outside a reader's menu is skipped, so the public front shows only what the public may open. With no row, or no answer in a second and a half, `WALL` in `cobi_front.js` hangs.
