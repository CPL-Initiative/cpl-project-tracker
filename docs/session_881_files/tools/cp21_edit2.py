# Bring the closing handoff's text up to the morning of December 30: python3 cp21_edit2.py
p = '/tmp/claude-0/s/191517059510/scratchpad/cp21_handoff.py'
s = open(p, encoding='utf-8').read()


def sub(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:80])
    s = s.replace(a, b)


sub("Its own checks found both, and nothing was harmed. Nothing of Sky 880's still runs.",
    "Its own checks found both, and nothing was harmed. Four asks Sam sent at 7:04 and 7:06 AM PT kept it open until they were done. Nothing of Sky 880's still runs.")
sub("the December 27 to 29 rows of [`sam_rulings`]", "the December 27 to 30 rows of [`sam_rulings`]")
sub("runs from `main` with {pr(5867)}, deployed 6:40 AM PT, December 30.", "{A['sierra']}")
sub("Sam gave Sky 880 the deploy command for that session only, so the next deploy asks Sam again.",
    "Sam gave Sky 880 the deploy command for that session only, so the next deploy asks Sam again.")
i = s.index("- **21 more catalog records, live with their credit,**")
j = s.index("- **A printed common course number finds its card at every college**")
s = s[:i] + """- **44 more catalog records, live with their credit** (round 21, 21 records and two of Las Positas's lists mended, {pr(5858)}; round 22, 23 records at six colleges, {pr(5871)}). Read live at {A['live_at']} PT: {n_(A['records'])} records; {n_(A['held'])} of 20,282 active programs hold one and {n_(A['without'])} do not. At the last recount (5:46 AM PT) {n_(A['passing'])} passed every check at 118 colleges and {n_(A['gaps'])} more carried named gaps.
""" + s[j:]
sub("- **A printed common course number finds its card at every college** ({pr(5861)}): 3,319 more *Adopt* chips on 1,729 program pages at 100 colleges, 55 of them their first. No page lost one and no credit figure moved. Written 1,802 of 1,802 and read live at San Diego Mesa's 05304.",
    "- **A printed common course number finds its card at every college** ({pr(5861)}, {pr(5870)}): 3,319 more *Adopt* chips on 1,729 program pages at 100 colleges, then 1,644 more on 964 pages at 55 colleges. No page lost one and no credit figure moved. {A['display']}")
sub("and ENGL C1000E as a common course of its own ({pr(5863)}, {pr(5865)}).",
    "ENGL C1000E as a common course of its own ({pr(5863)}, {pr(5865)}), and step 2, 507 courses that catalogs print and the state's file lacks ({pr(5869)}). Both show after the next site build.")
sub("in two rounds ({pr(5864)}).\n",
    """in two rounds ({pr(5864)}).
- **17 confidence scores that read low for a reason since mended** are scored again ({pr(5868)}).
- **Sam's four asks of 7:04 and 7:06 AM PT:** {A['asks']}
""")
sub("## Next, in order\n1. **The 277 groups,",
    """## Next, in order
0. **The SLO and PLO lists of College Collections (Sam, December 30, 7:50 AM PT, for you to build).** His words: *"on slos and plos, I don't suppose we need the curated status. these are scraped as is from the colleges and don't need curation...at least until we decide to make mid slos and plos. also, the unique slos and plos don't need a college associated with it since we will list the unique slo only once, even when it's repeated at other colleges. sc: are we listing objectives in the outcomes list? if so, let's use the curated column to note outcome vs objective. think about whether it would be useful to count (w/ hover over course names) the number of courses (slos) and programs (plos) on those views"*
   - **Told to Sam:** the lists hold outcomes only, so the *Status* column, the *Not curated* filter, the *Curate* button and the side panel's *Status* go and no column takes their place. Objectives stand apart in the same table (`kind=objective`: 74,523 courses, 687,041 statements) and join the lists, with an *Outcome* / *Objective* column, only if Sam asks.
   - **One exception to put right:** 619 Butte College courses, whose page heads the list *Objectives*, are filed as outcomes. Look first for a ruling that put them there; then refile them with a receipt.
   - **Each statement once.** *Unique SLOs* lists every course's statements, 25 courses at a time (`loadSlos` in `commons_canonical_lists.js`), so a sentence repeats. Joined by exact wording (case, spaces and end marks aside): 303,901 SLO statements are 245,882 unique, 29,881 of them in two or more courses and 9,145 at two or more colleges; 74,497 PLO statements are 48,322 unique, 14,237 in two or more programs. So each list needs a table or a nightly file built ahead.
   - **The count: yes.** Each row carries its number of courses or programs, most first. Hover and keyboard focus name them, and a press opens them in the side panel, since a phone has no hover. The rows on hand read *One row per course, so a statement can repeat*: that line goes.
1. **The 277 groups,""")
i = s.index("- **37 course subjects, asked at 8:50 PM PT, December 29:**")
j = s.index("- **A fresh course list from MAP, asked at 3:11 AM PT, December 30:**")
s = s[:i] + s[j:]
sub("- **To tell Sam, one line each when it is true:** #5869's gain once it shows; ENGL C1000E's card; the records whose low score is mended (#5868); each catalog round; program outcomes, round 6.",
    "- **To tell Sam, one line each when it is true:** #5869's gain once it shows (201 chips on 115 programs); ENGL C1000E's card (33 courses at 33 colleges); the six exhibit titles gone from *Another look*; each catalog round; program outcomes, round 6.")
sub("COBIx's small ideas on #5854, #5855, #5858 and #5867, each marked not blocking;",
    "COBIx's small ideas on #5854, #5855, #5858, #5867, #5869 (Los Angeles Trade-Tech ESL 001CE stores the word NULL as its TOP code) and #5871, each marked not blocking;")
sub("- **A rehearsed build writes into the tree**",
    """- **A list that redraws must keep its place.** Fifteen links of the Commons landed right and then slid off the screen when a late read drew the list again. It showed only in the older browser GitHub's machine runs, so the click-through there is the proof ({pr(5877)}).
- **Rebuild the page file after every merge of records, and run the display step before the next one.** The step refuses when the two are a build apart, and it is right to.
- **A rehearsed build writes into the tree**""")
open(p, 'w', encoding='utf-8').write(s)
print(len(s))
