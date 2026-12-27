- **SAM, @NOW@ (about 2:06 PM PT), pasted in session from COBIx, verbatim. THE SYSTEMS SLIDE:**

Sam says the systems and partners slide is still too limited, because it only reflects the few examples he shared in chat. Please widen it.

Where it is. Slide 6, "Credentials, credit and partners" (#commons/lists/slides/credentials), drawn in commons_deck.js from the card mission lines in commons_canonical_lists.js. It shows seven College Collections lists: Exhibits, Credit Recs, Credentials, Skills, Agency Issuers, Training Agencies and Connections. Only the Connections card mentions outside systems, naming just COCI and the Program Pathways Mapper. None of the systems Sam named appear in the deck.

What to change. Keep slide 6 and its seven cards as they are (the deck test checks that every card's mission line is on the two card slides). Add one new slide right after it, before the Cerritos pathway slide: title "Systems and partners across California", address word systems. Update test (14) in tests/cc_slide_deck.test.js, which today expects the pathway right after credentials. Put the new slide's words in one named constant, the way VISION holds the vision words, so they are written once.

Layout. Four columns, one per role, in the deck's card style: a thin rule above each entry, the name as the heading, one short line under it. Add a short status tag only where a system is not fully live. If the printed 1280x720 page overflows, split it into two slides: systems for the first two groups and partners for the last two.

Proposed text:

Student entry and records
- CCCStart (Rolling out): The new CCCApply, where students start at a California community college. Colleges are moving over in waves through June 2027.
- eTranscript California: The statewide exchange that sends electronic transcripts among the community colleges, CSU, UC and other institutions.
- MAP, Mapping Articulated Pathways: Where college teams record credit for prior learning, built on the exhibits and credit recommendations collected here.

Curriculum and pathways
- COCI, the Chancellor's Office Curriculum Inventory (Modernizing): The statewide record of courses and programs, a main source for College Collections. Its course and program forms are being redesigned.
- C-ID and Common Course Numbering: Shared course identifiers from the Academic Senate, linked with COCI so colleges enter course details once.
- Program Pathways Mapper: Program maps that lay out each program's courses term by term, ready to show where credit for prior learning fits.
- California Virtual Campus: Opens online classes at one college to students at another, linked from course cards here.
- ASSIST: The official record of how community college courses transfer and articulate to CSU and UC.

Transfer and careers
- CSU Transfer Planner: CSU's free tool where community college students track their courses against CSU transfer requirements.
- California Career Passport (Website launched): A secure record of a person's education, verified skills, credentials and credit for prior learning, which they control and share with employers and schools. The website launched December 8, 2026, and the full passport is still being phased in.
- Credential Registry (Forthcoming): A shared, machine-readable record of credentials and credit for prior learning, built with Credential Engine so other systems can find and link them.
- Cradle-to-Career Data System: The state's linked education and workforce data, a partner in building the Career Passport.

AI and apprenticeship
- CPL Finder with N2N (Pilot): AI-assisted apprenticeship tool developed with N2N (piloted at Santiago Canyon College, expanding to American River College and statewide) that surfaces journeyworkers who earned their card with advanced placement and waived courses so colleges can award retroactive credit for prior learning, local certificates, and SCFF completions — with regional trade-partner outreach next to offer 25–45 units of CPL toward an associate or baccalaureate degree.
- LAUNCH Apprenticeship Network: Helps community colleges build registered apprenticeships and connect them to credit for prior learning.
- ACE: Credit recommendations for military training and other learning outside college, a source for the credit recommendations collected here.

Live today versus coming: CCCStart is rolling out college by college, and CCCApply stays up until July 1, 2027. COCI is live and being modernized. The Career Passport website is up, but the passport itself is not fully phased in. The Credential Registry is forthcoming. CPL Finder with N2N is in pilot at Santiago Canyon College and expanding to American River College. eTranscript California, the CSU Transfer Planner, ASSIST, CVC, PPM, MAP, C-ID and LAUNCH are live. Keep those tags so the slide doesn't overstate readiness, and don't say a system is connected to College Collections unless kb/cdc_integrations.json shows it live.

Rules for the slide: no counts, no internal names (say College Collections, not COBI), plain language, acronyms spelled out on first use. Keep the seal blue ground and Playfair Display titles. Label the PR cobix-review.
