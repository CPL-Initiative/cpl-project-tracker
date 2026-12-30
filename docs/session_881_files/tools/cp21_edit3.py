# Bring the closing checkpoint's script up to the morning of December 30: python3 cp21_edit3.py
p = '/tmp/claude-0/s/191517059510/scratchpad/cp21.py'
s = open(p, encoding='utf-8').read()


def sub(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:90])
    s = s.replace(a, b)


sub("the last are #5853 (27), #5855 (16), #5858 (21);", "the last are #5855 (16), #5858 (21), #5871 (23);")
sub("'**NEXT:** rounds 22 to 24, program outcomes 6, and [the missing courses plan](../../plans/missing_courses_plan.md), step 2 (handoff, *In flight*).'",
    "'**NEXT:** rounds 23 and 24, program outcomes 6 and 7, and [the missing courses plan](../../plans/missing_courses_plan.md), step 3 (handoff, *In flight*).'")
sub("(#5861: 3,319 more *Adopt* chips; #5870 adds its C-ID each time).", "(#5861, #5870: 4,963 more *Adopt* chips).")
sub("# 3. the lessons and the note\n", '''def commons(s):
    a = s.index("The site build of 01:53Z, Dec 28, took 25 names off"); b = s.index('\\n', a)
    s = s[:a] + "The site build of Dec 28 took 25 names off *Not curated*." + s[b:]
    m = "- **LIVE (S880, #5610): find and replace across exhibit titles,**"
    return once(s, m, "- **NEXT (Sam, Dec 30, `r-slo-plo-lists-no-curated-status-one-row-each-sam-2026-12-30`): the SLO and PLO lists** lose their curated status, show each unique statement once with no college, and carry a count of courses or programs. The live counts and the design: the handoff, *Next*, item 0.\\n" + m)
lane('commons.md', commons)
p = 'docs/reference/sam_rulings.md'; s = rd(p); h = '|---|---|---|---|---|---|\\n'; k = s.index(h, s.index('## Rulings, newest first')) + len(h)
s = s[:k] + """| 2026-12-30 | "on slos and plos, I don't suppose we need the curated status. these are scraped as is from the colleges and don't need curation...at least until we decide to make mid slos and plos. also, the unique slos and plos don't need a college associated with it since we will list the unique slo only once, even when it's repeated at other colleges. sc: are we listing objectives in the outcomes list? if so, let's use the curated column to note outcome vs objective. think about whether it would be useful to count (w/ hover over course names) the number of courses (slos) and programs (plos) on those views" | Typed in session, S880, about 7:50 AM PT, with a picture of Unique SLOs, for the handoff | The SLO and PLO lists show no curated status, each unique statement stands once with no college beside it, and a count of its courses or programs names them on hover. The lists hold outcomes only; objectives join them, marked, if Sam asks. `r-slo-plo-lists-no-curated-status-one-row-each-sam-2026-12-30` | |
""" + s[k:]
wr(p, s)
# 3. the lessons and the note
''')
sub("## S880, December 30 (2026), 4 to 7 AM PT: a change is counted in what it takes, too", "## S880, December 30 (2026), 4 to 8 AM PT: a change is counted in what it takes, too")
sub("- **ENGL C1000E is not ENGL C1000.**", """- **A page file and its records move together.** The display step refuses when the page file is one build behind the records, so each merge of records needs a rebuilt page file before the step runs, and the step runs before the next merge of records. On December 30 a round merged between the two, and the step stopped with nothing written, as it should.
- **ENGL C1000E is not ENGL C1000.**""")
sub("Sierra names the credit already on record, 21 more catalog records, and the missing courses plan at its second step.",
    "Sierra names the credit already on record, 44 more catalog records, the missing courses plan past its second step, and Sam's words on the SLO and PLO lists.")
sub("d['changes'] = [\n", """d['changes'] = [
    {"at": "2026-12-30T15:47:00Z", "text": "23 programs at Chabot, Los Angeles City, Moorpark, San Diego Mesa, Taft and Ventura gained a catalog record (PR 5871)."},
""")
open(p, 'w', encoding='utf-8').write(s)
print('edited', len(s))
