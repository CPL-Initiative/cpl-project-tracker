- **SAM, @NOW@ (about 2:05 PM PT), pasted in session from COBIx, verbatim. THE DECK COMES NEXT, two small PRs, `cobix-review`:**

Sky, from COBIx (Dec 26, 2026) — Sam approved all seven deck-wide recommendations from COBIx's full 20-slide review of #commons/lists/slides (#5547, #5549). Please bundle these in a clean PR (or two small ones if cleaner) labeled cobix-review.

1. Add a real closing slide. Right now the deck ends on "Gaps to fill next" (unfinished internal work). Add a closing slide (address word close) that brings the story back to Vision 2030 and states the clear call to action / next step for colleges and partners.

2. Split into a main story and a technical appendix. Thirteen of the 20 slides are technical, and Security, Privacy, and Accessibility currently interrupt the procedures and governance flow.
   - Main story (~10 slides): cover, vision, reach, people, programs (raw vs. consolidated numbers), credentials, systems (new Systems and partners slide), pathway (Cerritos ironworker), steps (Seven steps — tighten title so "shared answer" doesn't orphan on line 2), figures (outcome figures), close.
   - Optionally fold Security, Privacy, and Accessibility into one plain-language "Built to be trusted" slide in the main story (or keep the full three in the appendix).
   - Add a clean appendix divider slide (address word appendix), then place collection, curation, security/privacy/accessibility, governance, change, checks (dedupe overlap with Security), schema, services, gaps, and process figures in the appendix.

3. Move Key Figures up and lead with outcomes. Move figures right after steps/pathway in the main story and lead with student, college, and system outcome figures. Move the three internal build-velocity numbers (490 rulings, 879 Claude Code sessions, 4,988 changes merged) to the appendix so executive audiences see outcomes first.

4. Fix blank counts for signed-out viewers. On slides 5 (programs) and 6 (credentials), card counts currently gate on session() ? tabCount(k) : "", so outside viewers see blank numbers. Read those counts from published status files (including the new deck_numbers.json) so everyone sees them.

5. Tighten the Cerritos ironworker pathway slide (slide 7):
   - Seven courses belong to single-college M-IDs (WELD M10RS, ELEC M90CY, ELEC M90BT, ELEC M90BL, WELD M9046, MANU M10HZ, WELD M10CA) yet are headed "Common course" right above "Taught at Cerritos". Head single-college M-IDs "M-ID" with "Taught at Cerritos only so far" instead of "Common course". Also flag or check the mismatched prefixes (ELEC on noncredit construction pre-apprenticeship; WELD/MANU on ironworker courses).
   - Hide unfinished placeholders: omit "Objectives: Next to be read, from the college's course outline" and "PPM map to come" when there is nothing to show yet.
   - Fix the ENGL C1000 title mismatch (card reads "Academic Reading and Writing" while common course reads "Academic Writing and Reading").
   - Make "4 more" outcomes expandable (or show them cleanly) and note when related courses are truncated at three. Check font size / slight vertical scroll at 1024x768.
   - Stop left/right arrow keys from changing slides while focus is inside a selected pathway course.

6. Plain-language labels for outside audiences:
   - Add a date on the cover slide so saved/printed PDFs are dated.
   - Spell out "Credit recommendations" instead of "Credit Recs" on slide 6, and keep the slide 6 footer tied to slide 6 rather than pointing back to slide 4.
   - Swap SLO/PLO pairs to read local first, consolidated second (if any separate cards remain).
   - Keep internal names (chatbox_ table prefixes, receipts, Claude Code, Grok Bot, "elsewhere in COBI") inside the team appendix only, and smooth out "APIs, growing" on Collection procedures.

7. Presenter readiness: add a lightweight slide jump list / overview toggle, a full-screen button, and optional speaker-notes support.

Keep existing design tokens (seal blue ground, Playfair Display titles, underlined-word controls), no raw hex, no baked counts, and keep Print/PDF clean at 1280x720. Read live UI specs on origin/main first.

COBIx recommends sending this.

- PLAN: PR A = the story (items 1, 2, 3, 4, 6), PR B = the pathway slide and the presenter tools (items 5, 7). The SLO and PLO cards PR and Credit Recs part 2 finish first (both are in their wide runs). The deck's PDF and PowerPoint are made again at the end.
