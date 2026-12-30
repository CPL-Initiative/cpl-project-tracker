# Checkpoint 21, the closing one. Run once, from a fresh worktree off origin/main, after kb/_docs_audit.py: python3 ../cp21.py ../cp21_args.json
import glob, json, re, sys
sys.path.insert(0, '/tmp/claude-0/s/191517059510/scratchpad'); import cp21_handoff
A = json.load(open(sys.argv[1]))
rd = lambda p: open(p, encoding='utf-8').read()
def wr(p, s): open(p, 'w', encoding='utf-8').write(s)
def once(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:90]); return s.replace(a, b)
pr = lambda n: f'[#{n}](https://github.com/CPL-Initiative/cpl-project-tracker/pull/{n})'
n_ = lambda x: format(int(x), ',')
rounds = sorted(glob.glob('kb/program_requirements_college/hand_filed_*_missing_*.json')); filed = 0
for f in rounds:
    d = json.loads(rd(f)); filed += sum(len(v['records']) for v in d['colleges'].values())
print('rounds', len(rounds), 'records filed', filed)
# 1. the handoff
p = 'docs/session_881_handoff.md'; s = rd(p)
i = s.index('# Session 881 handoff (from Sky 880'); g = s.index('*Greetings, you are Sky 881'); ge = s.index('\n', g)
s = s[:i] + cp21_handoff.text(A, pr, n_) + '\n' + s[g:ge] + s[ge:]
s = re.sub(r'(?m)^updated: 2026-\d\d-\d\d$', 'updated: 2026-12-30', s, count=1); wr(p, re.sub(r'\n{3,}', '\n\n', s)); print('handoff', len(s.encode()), 'bytes')
# 2. the lanes
D = 'docs/reference/lanes/'
def lane(name, f):
    p = D + name; s = rd(p); n0 = len(s.encode()); s = f(s); n1 = len(s.encode()); print(name, n0, '->', n1); assert n1 < 20000, n1; wr(p, s)
def harvest(s):
    s, n = re.subn(r'\*\*\d+ CATALOG RECORDS are LIVE, in \d+ rounds:\*\* the last are #5848 \(15\), #5853 \(27\), #5855 \(16\);', f"**{filed} CATALOG RECORDS are LIVE, in {len(rounds)} rounds:** the last are #5855 (16), #5858 (21), #5871 (23);", s); assert n == 1
    return once(s, '**NEXT:** round 21, the outcomes pages print, the 1,540 courses our list lacks (handoff, item 17).', '**NEXT:** rounds 23 and 24, program outcomes 6 and 7, and [the missing courses plan](../../plans/missing_courses_plan.md), step 3 (handoff, *In flight*).')
lane('program-requirements-harvest.md', harvest)
def absences(s):
    a = s.index('**NEXT:** her program search reads 150 rows of a subject'); b = s.index('\n', a)
    return s[:a] + "**Her program search reads up to 1,000 rows** and leaves *California* out of the words (#5860): 33 colleges have an active paramedic program, where she said *at least 29*. **The credit already on record leads to one sentence, placed once and beside the question (#5866, #5867, live December 30):** asked about a nursing assistant and an LVN program, she names Chaffey's NURVN 414, approved for *Acute Care Nursing Assistant*. The same fact placed last in her instructions was passed over, two live answers of two, while another block spoke of precedents. The quick test after that deploy passed every mode, questions 7c and 18 included. **NEXT:** a narrower guard for *post* in the further credentials (#5867's review)." + s[b:]
lane('sierra-false-absences.md', absences)
def pathways(s):
    s = once(s, "① A sister college's outcomes, labeled, live Dec 29 on 132 courses (#5765; `r-sister-college-outcomes-shown-labeled-sam-2026-12-29`): next the College Courses list and Program Requirements.", "① A sister college's outcomes (live on 132 courses, #5765): next the College Courses list and Program Requirements.")
    s = once(s, "each skill beside the outline's own words, a bar for each and one score for the whole. Then", "each skill beside the outline's own words, with one score. Then")
    s = once(s, "Its reuse terms are not confirmed, so the career stop is built without pay.", "Its reuse terms are not confirmed.")
    return once(s, "A credential named with a college gets its answer (#5815).", "A credential named with a college gets its answer (#5815). **A printed common course number finds its card everywhere** (#5861, #5870: 4,963 more *Adopt* chips).")
lane('my-college-action-page.md', pathways)
def subjects(s):
    s = once(s, " Fire titles stay and *adaptive* stays in every later round. Live 17:38Z ([#5680](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5680)).", " Live ([#5680](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5680)). **ENGL C1000E has its own card (#5865):** two official numbers never fold together.")
    return s
lane('common-subjects-reference.md', subjects)
def commons(s):
    a = s.index("The site build of 01:53Z, Dec 28, took 25 names off"); b = s.index('\n', a)
    s = s[:a].rstrip() + s[b:]
    m = "- **LIVE (S880, #5610): find and replace across exhibit titles,**"
    return once(s, m, "- **NEXT (Sam, Dec 30, `r-slo-plo-lists-no-curated-status-one-row-each-sam-2026-12-30`): the SLO and PLO lists:** no curated status, one row per unique statement, a count of its courses or programs. The design: the handoff, item 0.\n" + m)
lane('commons.md', commons)
p = 'docs/reference/sam_rulings.md'; s = rd(p); h = '|---|---|---|---|---|---|\n'; k = s.index(h, s.index('## Rulings, newest first')) + len(h)
s = s[:k] + """| 2026-12-30 | "can we nest the bars in each other the way the mountains are? so there's just one row of bars" · "smallest a11y font allowable for the college names when they're all showing" · "Put the nested bars live and show the average per student applied and transcribed units under the headline number along with what's there now" · "once those are live, go ahead with the closing handoff" | Typed in session, S880, about 9:56 to 10:28 AM PT, on pictures of the front page | Each college is one column of three nested bars on one zero line; units share one scale and students have their own. The names are 10 px on a computer and 11 px on a phone. *4.9 per student* and *2.4 per student* stand under the two unit figures. `r-front-page-bars-nested-in-one-row-sam-2026-12-30` `r-front-page-college-names-smallest-size-sam-2026-12-30` `r-front-page-averages-per-student-sam-2026-12-30` | |
| 2026-12-30 | "can you add a toggle to show all the college names on the mountain range--should be small font and perhaps gray or feint white so as not to overcomplicate the view. can you also give me a way to adjust what I want to highlight on the view, thinking of taking skyview off until it's fully ready and adding CPL Fact Sheet and Credential Catalog. would like to have cpl pathways take the window skyview has now. maybe on the Admin tab would be the best place to control those features? [...] could you also have a toggle to show the mountains as simple bar chart with each college lined up by alpha district/college and the three metrics (students, applied, transcribed) all represented in the same 3 colors used on the mountain ranges--so the transition in view is smooth and familiar. You could even keep the hover over actions (white outline, detailed data) the same." | Typed in session, S880, about 8:00 AM PT, on the live front page | The range shows every college's name on request, and turns into bars by district and college in the same three colors, with the same outline and details. The wall leads with CPL Pathways and adds the Credential Catalog and the CPL Fact Sheet; SkyView leaves the wall until it is ready, and stays in the menu and in search. A card on the Admin tab sets the wall for everyone. `r-front-page-names-bars-and-highlights-sam-2026-12-30` | |
| 2026-12-30 | "on slos and plos, I don't suppose we need the curated status. these are scraped as is from the colleges and don't need curation...at least until we decide to make mid slos and plos. also, the unique slos and plos don't need a college associated with it since we will list the unique slo only once, even when it's repeated at other colleges. sc: are we listing objectives in the outcomes list? if so, let's use the curated column to note outcome vs objective. think about whether it would be useful to count (w/ hover over course names) the number of courses (slos) and programs (plos) on those views" | Typed in session, S880, about 7:50 AM PT, with a picture of Unique SLOs, for the handoff | The SLO and PLO lists show no curated status, each unique statement stands once with no college beside it, and a count of its courses or programs names them on hover. The lists hold outcomes only; objectives join them, marked, if Sam asks. `r-slo-plo-lists-no-curated-status-one-row-each-sam-2026-12-30` | |
""" + s[k:]
wr(p, s)
# 2b. the front page's plan
p = 'docs/plans/cobi_front_end_live_build.md'; s = rd(p).rstrip('\n')
wr(p, s + '\n\n## After the switch: names, bars and the wall (Sam, December 30, 8:00 AM PT)\n\n' + A['front_plan'] + '\n')

# 3. the lessons and the note
p = 'docs/program_requirements_harvest_lessons.md'; s = rd(p).rstrip('\n')
s = re.sub(r'(?m)^updated: 2026-\d\d-\d\d$', 'updated: 2026-12-30', s, count=1)
s += f"""

## S880, December 30 (2026), 4 to 8 AM PT: a change is counted in what it takes, too

- **507 courses would have cost 148 programs a chip.** Added to the course list, each finds its common card by its own control number. The rule for a printed common course number ({pr(5861)}) brought the card's C-ID along only on its last step, for a course no list holds. So a course that joined the list lost the credit filed under the C-ID. A count of the gain alone read *110 programs*. Building all 20,686 programs with and without the courses, and comparing each one, showed the 148. The rule now brings the C-ID whichever way the card is found ({pr(5870)}), and the same 507 give 115 programs a chip and take none.
- **A C-ID counts only among the courses that hold one.** The rule first asked for more than half of all the courses on the card, so a card whose members mostly leave the C-ID blank lost it, and 175 pages with it. A blank says nothing either way.
- **A page that prints none of the state's list often means renumbered courses.** Of 22 records with a confidence of 9 or 10, 17 print the state's courses under other codes: most were renumbered, and at San José the state's export cuts the code itself. Titles and control numbers show it, and a verdict file says so for each ({pr(5868)}).
- **One catalog page can carry several programs,** so an exact title in a page's heading says whose page it is. 123 records share a page with the program the heading names.
- **A page file and its records move together.** The display step refuses when the page file is one build behind the records, so each merge of records needs a rebuilt page file before the step runs, and the step runs before the next merge of records. On December 30 a round merged between the two, and the step stopped with nothing written, as it should.
- **ENGL C1000E is not ENGL C1000.** An automatic merge of June 12 had folded the support version into the plain one, inside a batch Sam approved that night. Two official course numbers never fold together, and the merge list keeps such a pair for a person.
"""
wr(p, s)
p = 'docs/kb-notes/methodology-count-what-a-change-takes-as-well-as-what-it-gives.md'
wr(p, f"""---
title: "Methodology — count what a change takes as well as what it gives"
created: 2026-12-30
updated: 2026-12-30
tags: [methodology, verification, data, adoption]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
artifacts:
  - kb/_build_roep_display.py
  - kb/_course_list_additions.py
related:
  - methodology-a-refresh-writes-only-what-changed.md
  - methodology-ask-whether-the-list-can-contain-what-you-are-counting.md
---

# Count what a change takes as well as what it gives

A change that adds data can take something away on the page that reads it. A count of the gain alone reads as good news and hides the loss.

## The case

CPL Pathways shows an *Adopt* chip on a course when another college already awards credit for the same common course. On December 30, 2026, 507 courses that programs name were ready to join the course list. Counted by its gain, the change gave 110 programs a chip. Built with the courses and without them, all 20,686 programs compared one by one, it also took a chip from 148.

The cause sat in another rule. A course that no list holds found its common card by its printed number, and that step brought the card's C-ID along. Once the course joined the list, it found the card by its own control number, one step earlier, and the C-ID stayed behind. The credit filed under the C-ID went with it. The rule now brings the C-ID whichever way the card is found. The same 507 courses give 115 programs a chip and take none.

## The rule

- Build every page with the change and without it, and compare each page, not the totals. A total of +188 held 148 losses.
- Print three figures: how many gain, how many lose, and which other figures move. A loss of zero is a result to state, never to assume.
- When a page loses, read one of them to its cause before the change is adjusted. The fault is often in a neighbor.
- Count again after the fix, on the same build.

## Where it applies

Any change that moves a row to another path: a course that gains a number, a record that gains a match, a title that gets a new spelling, a merge.
""")
# 4. the index history, the oldest line to the archive
p = 'docs/INDEX.md'; s = rd(p); h = s.index('## Update history'); bl = re.findall(r'(?m)^- .*$', s[h:]); assert len(bl) == 8, len(bl)
new = "- **2026-12-30 UTC (Sky 880, a twenty-first checkpoint, full, that closes):** a printed common course number finds its card at every college, Sierra names the credit already on record, 44 more catalog records, the missing courses plan past its second step, and Sam's words on the SLO and PLO lists. The handoff is [`session_881_handoff.md`](session_881_handoff.md)."
s = s.replace(bl[0], new + '\n' + bl[0], 1); s = s.replace('\n' + bl[-1], '', 1); s = re.sub(r'(?m)^updated: 2026-\d\d-\d\d$', 'updated: 2026-12-30', s, count=1); wr(p, s)
p = 'docs/roadmap_archive_12.md'; a = rd(p).rstrip('\n'); wr(p, a + '\n\n## Moved from INDEX.md, *Update history* (S880, twenty-first checkpoint)\n\n' + bl[-1] + '\n')
# 5. the progress file's words
p = 'kb/status/program-requirements.json'; raw = rd(p); d = json.loads(raw); assert d['changes'][0]['at'] == '2026-12-30T11:41:00Z', d['changes'][0]['at']
d['changes'] = [
    {"at": "2026-12-30T15:47:00Z", "text": "23 programs at Chabot, Los Angeles City, Moorpark, San Diego Mesa, Taft and Ventura gained a catalog record (PR 5871)."},
    {"at": "2026-12-30T14:39:00Z", "text": "A common course number printed in a program now finds its card at every college, so 1,729 program pages show more credit another college already awards (PR 5861)."},
    {"at": "2026-12-30T13:50:00Z", "text": "21 programs at Las Positas, Lemoore, Los Angeles Valley, Los Medanos, Merced and Porterville gained a catalog record, and two lists at Las Positas were mended (PR 5858)."},
] + d['changes']
d['next_step'] = {"title": "The next catalog records, one college at a time", "text": A['next_text']}
ind = next(i for i in (1, 2, 4) if json.dumps(json.loads(raw), ensure_ascii=False, indent=i)[:60] == raw[:60])
wr(p, json.dumps(d, ensure_ascii=False, indent=ind) + ('\n' if raw.endswith('\n') else ''))
print('done')
