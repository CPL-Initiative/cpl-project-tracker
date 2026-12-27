- **SAM, @NOW@ (about 2:50 PM PT), pasted in session from COBIx, verbatim. THE DECK'S CLOSING SLIDE, AND ONE BRANCH FOR STORY AND PRESENTER:**

Sky, from COBIx (Dec 26, 2026):

Sam reviewed the updated deck and likes it. The closing slide, slide 12 "Next steps toward Vision 2030", still has the wrong steps. Asking colleges to "review your courses, programs and outcomes... and send us what has changed" gives homework to staff who are already overloaded. The audience is mainly Chancellor's Office leadership, so the close should say what CO leadership can align, sponsor and unlock, and that colleges are asked for nothing new.

Please replace STORY.close in commons_deck.js with:
- Title: Bringing Vision 2030 together
- Lead: College Collections does the heavy lifting from records colleges already keep, so colleges save time and more students finish.
- Align our investments: Connect CCCStart, COCI modernization, the Career Passport, the Credential Registry and eTranscript California to this one shared layer.
- Scale what works: Grow CPL Finder with N2N from the Santiago Canyon and American River pilot to colleges statewide, so apprenticeship learning becomes credit and completions.
- Share the stewardship: Set light-touch governance for the shared lists, so colleges stop rebuilding the same work and no college takes on a new review.
- Measure the gains: Track completions and the funding that follows them, so leadership can see what the shared layer unlocks.
- Footer: keep "With thanks to the faculty, curriculum committees and CPL teams whose work fills every page."

This was rendered at 1280x720 and fits with no overflow.

Three more things before this goes to main:
1. cc-deck-story and cc-deck-presenter have diverged. Bring them together so the story keeps the presenter's pathway fixes (no "PPM map to come", no "Objectives: Next to be read", single-college M-IDs headed "M-ID") and the presenter tools ("All slides", "Notes", "Full screen").
2. kb/_build_deck_numbers.py is named in the code but is not on either branch, and pages.yml does not write kb/status/deck_numbers.json. Without it, slides 5, 6 and 11 lose their figures once deployed.
3. Keep the presenter branch's CPL Finder line: "finds journeyworkers who completed an apprenticeship, so colleges can award the credit, certificates and completions they earned. Santiago Canyon College leads the pilot, and American River College is next." Also smooth out "The Chancellor's Office's new student application" on CCCStart, and update the closing presenter note to match the new slide.

Label the PR cobix-review.

COBIx recommends sending this.

- PLAN: the presenter branch (`wt_p4`, `2872a285`) already stands on the story's head, so it becomes the ONE deck branch and the one deck PR. Do there: `STORY.close` (his words exactly), the closing note in `NOTES`, the CCCStart line, the CPL Finder line kept. The counts branch (`wt_pr2`) goes first, so slides 5, 6 and 11 have their figures on the day the deck goes live.
