# Checkpoint 17. Run once, from a fresh worktree off origin/main: python3 ../cp17.py HH:MM "h:mm PM" "<numbers still open, e.g. 5817 5819 5821>"
import re, sys, json
hh, pt, opened = sys.argv[1], sys.argv[2], sys.argv[3].split()
rd = lambda p: open(p, encoding='utf-8').read()
def wr(p, s): open(p, 'w', encoding='utf-8').write(s)
def swap(s, start, new):
    m = re.findall(r'(?m)^' + re.escape(start) + r'.*$', s); assert len(m) == 1, (start, len(m)); return s.replace(m[0], new)
def once(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:90]); return s.replace(a, b)
pr = lambda n: f'[#{n}](https://github.com/CPL-Initiative/cpl-project-tracker/pull/{n})'
is_open = lambda n: str(n) in opened
# 1. the handoff
p = 'docs/session_881_handoff.md'; s = rd(p)
s, n = re.subn(r'(Spend: not available; 2026-12-27T12:54Z to )2026-12-\d\dT\d\d:\d\dZ', r'\g<1>2026-12-30T' + hh + 'Z', s, count=1); assert n == 1
i = s.index(' PT, December 29), and it refreshes'); i = s.rindex('(about ', 0, i); j = s.index(' One question in two parts waits for Sam', i)
s = s[:i] + f"(about {pt} PT, December 29), and it refreshes this file at its close. It is the session's seventeenth. The stretch wrote data once, with receipts and an undo: 14 catalog records at four colleges (round 12)." + s[j:]
s = swap(s, '4. **State at this save:**', f"4. **State at this save:** ({pt} PT) Open: {', '.join(pr(n) for n in opened) or 'none'}. **No display step (`program-requirements-college.yml`, `step=display`) from anyone before {pr(5821)} is merged:** the old one rewrites all 20,433 program rows and stopped the database on December 29 from 3:26 to 4:24 PM PT. The loads of rounds 13 and 15 and the reread lines of {pr(5817)} wait for the same mend; round 12's 14 records may show no display yet. The database now runs on Supabase's Micro size (Sam). Sierra's service is deployed from `main` with {pr(5820)} (run 52652477508).")
a = re.findall(r"(?m)^- \*\*About 12:04 PM PT, with a picture of Moreno Valley College's.*$", s); assert len(a) == 1, len(a)
s = s.replace(a[0], a[0] + f"""
- **About 3:38 PM PT, with a picture of CPL Pathways at Fresno City College** after *i have a post cert and I want to go to fresno city college*: *"see the response I got to my cpl pathways sierra question...and sierra seems to be stuck processing."* (`r-credential-at-a-college-gets-its-answer-sam-2026-12-29`, `r-no-endless-wait-sam-2026-12-29`). The page answers now ({pr(5815)}).
- **About 3:44 PM PT, on College Collections' program outcomes:** *"plos stuck loading after a few minutes..."* A list that gets no answer in 20 seconds now says so, with *Try again* ({pr(5818)}).
- **About 3:50 PM PT, on the refresh that had stopped the database:** *"good...no need to overwrite all with same data"* (`r-write-only-what-changed-sam-2026-12-29`).
- **About 4:27 PM PT:** *"just did a free upgrad. let me know if it's enough"*: Supabase's Micro size (`r-database-size-micro-sam-2026-12-29`). It has answered at once since.""")
i = s.index('## What shipped since the last save'); j = s.index('## Next, in order')
s = s[:i] + f"""## What shipped since the last save (2:39 PM PT, December 29)
- **The page and Sierra give one answer on what a credential earns** ({pr(5809)}): the service works it out from the program's own course list and puts it last. On *EMT toward Paramedic at Moreno Valley College* she now says no, as the page does (run 52645980442).
- **A credential named with a college gets that college's answer** ({pr(5815)}): *POST Basic Academy earns no credit at Fresno City College yet. 37 colleges award it*, with the courses it could earn and *Request Adopt*.
- **Nothing waits without end.** Sierra's page ({pr(5816)}{', open' if is_open(5816) else ''}) and College Collections' lists ({pr(5818)}) say when no answer comes and offer *Try again*; Sierra's service ends a question soon when the database is silent, before it pays for an answer ({pr(5820)}).
- **Sierra's exhibit search,** cut at its 5-second limit in 23 of 40 calls, has the three indexes it needed ({pr(5822)}{', open' if is_open(5822) else ''}): 3,822 ms to 34 ms on a private copy, the same rows in 30 of 30 questions. **They work only once its `.apply` has run.**
- **Catalog records:** round 12 loaded 14 ({pr(5798)}); round 13 holds 43 ({pr(5796)}) and round 15 holds 36 ({pr(5808)}{', open' if is_open(5808) else ''}), neither loaded. Of 59 records that looked wrong, 11 are right, 22 are mended and 26 are not in the 2026-27 catalog ({pr(5817)}{', open' if is_open(5817) else ''}).

""" + s[j:]
s = swap(s, '7. **Colleges with no catalog record**', f"7. **Colleges with no catalog record** ([plan](plans/missing_pieces_run_plan.md)): 1,442 of 20,282 active programs at 3:16 PM PT, December 29. In this order: {pr(5821)}; the display of round 12; the loads of rounds 13 and 15, one college at a time with the database watched; the 25 reread lines in {pr(5817)}'s text, each run id checked against its college's read first; round 14 ({pr(5819)}: Cerro Coso, Santa Ana, Laney, Hartnell) and round 16 (San Diego City, Alameda, Los Angeles Trade-Technical, Palomar); then one recount (`harvest-gap-census.yml`). **Next wrong-page round:** 65 records whose heading is the exact title of another program on the state's list; 28 are older transfer degrees whose page prints the newer version (*Mathematics* beside *Mathematics 2.0*).")
s = swap(s, '**Held by Sky 880 at this save:**', f"**Held by Sky 880 at this save:** three helpers (the refresh, rounds 14 and 16), the subscriptions of the open pull requests above, and one check-in. The closing save names every check-in, subscription and watch it lets go.")
a = '- **A site update stuck in GitHub'; assert s.count(a) == 1
s = s.replace(a, "- **A refresh writes only what changed.** A new build mark on every row rewrote 20,433 programs to show 14 new ones, and the database stopped ([note](kb-notes/methodology-a-refresh-writes-only-what-changed.md)).\n" + a)
wr(p, re.sub(r'\n{3,}', '\n\n', s)); print('handoff', len(s.encode()), 'bytes')
# 2. the rulings
p = 'docs/reference/sam_rulings.md'; s = rd(p); a = '| 2026-12-29 | "note the question I asked Sierra and answer in sidebar is yes'; assert s.count(a) == 1
s = s.replace(a, '''| 2026-12-29 | "just did a free upgrad. let me know if it's enough" | Typed in session, S880, about 4:27 PM PT, with a picture of Supabase's Infrastructure page | The database runs on Supabase's Micro size. Its next size is a cost, so it is Sam's to change. `r-database-size-micro-sam-2026-12-29` | |
| 2026-12-29 | "good...no need to overwrite all with same data" | Typed in session, S880, about 3:50 PM PT, on the refresh that had stopped the database | A refresh writes only the rows whose facts changed. `r-write-only-what-changed-sam-2026-12-29` | |
| 2026-12-29 | "plos stuck loading after a few minutes..." | Typed in session, S880, about 3:44 PM PT, with a picture of College Collections' program outcomes | No page waits without end: a list or a question that gets no answer says so and offers *Try again*. `r-no-endless-wait-sam-2026-12-29` | |
| 2026-12-29 | "see the response I got to my cpl pathways sierra question...and sierra seems to be stuck processing." | Typed in session, S880, about 3:38 PM PT, with a picture of CPL Pathways at Fresno City College | A credential named with a college gets that college's answer: what it earns there, or what it could earn and who awards it. `r-credential-at-a-college-gets-its-answer-sam-2026-12-29` | |
''' + a); wr(p, s)
# 3. the lanes
D = 'docs/reference/lanes/'
def lane(name, f):
    p = D + name; s = rd(p); n0 = len(s.encode()); s = f(s); n1 = len(s.encode()); print(name, n0, '->', n1); assert n1 < 20000; wr(p, s)
def harvest(s):
    i = s.index('49 active ones hold none yet. **NEXT:** '); j = s.index('\n', i)
    return s[:i] + "49 active ones hold none yet. **NEXT:** the refresh that writes only what changed (#5821), then the loads of rounds 13 and 15 and #5817's rereads; the handoff has the order." + s[j:]
lane('program-requirements-harvest.md', harvest)
lane('my-college-action-page.md', lambda s: once(s, '**Its words follow the microcopy standard** (#5802).', '**Its words follow the microcopy standard** (#5802). A credential named with a college gets its answer (#5815).'))
lane('commons.md', lambda s: once(s, '- **LIVE, Dec 29: its words follow the microcopy standard (#5800).**', '- **LIVE, Dec 29: words by the microcopy standard (#5800); *Try again* on a slow list (#5818).**'))
lane('sierra-false-absences.md', lambda s: s.rstrip('\n') + """

**S880, December 29: one answer on a credential, and no endless wait.** The service works out in code whether a credential counts toward the program asked about and places the verdict last in the prompt; a rule told to her in words had not held (#5809, live). Her page ends a silent wait with *Try again* (#5816); the service answers `database_unavailable` before the paid call when no read is heard (#5820). A table read cut by our own limit was tried four times by the database library until it was thrown as an `AbortError`. **NEXT:** the `.apply` of `kb/migrations/2026-12-30_s880_exhibit_search_indexes.sql` (#5822), one timing and one question; her page's own words for `database_unavailable`; then `search_college_programs` (1.3 seconds for six words, 8 of 40 calls cut).
""")
# 4. the lessons and the note
p = 'docs/program_requirements_harvest_lessons.md'; s = rd(p).rstrip('\n')
s += f"""

## S880, December 29 (2026), before {pt} PT: a refresh that stopped the database

- **The display step rewrote every row to stamp a new build mark.** 20,433 rows of about 60 KB each, written by eight workers beside three loads, a recount and a site build, on Supabase's smallest size. The database answered nothing from 3:26 to 4:24 PM PT. Sam: *"no need to overwrite all with same data"*. The mend compares each row's facts, without its build mark, and writes the ones that differ ([note](kb-notes/methodology-a-refresh-writes-only-what-changed.md)).
- **A cancelled run can still leave its mark on `main`.** Its 40,890-line record was committed because the bucket refused it, and the receipt gate then turned every open pull request red.
- **A record's own heading finds a neighbor's page.** A heading that is the exact title of another program on the state's list names 65 more records, 28 of them older transfer degrees whose page now prints the newer version.
"""
wr(p, s if s.endswith('\n') else s + '\n')
wr('docs/kb-notes/methodology-a-refresh-writes-only-what-changed.md', """---
title: A refresh writes only what changed
created: 2026-12-29
updated: 2026-12-29
tags: [methodology, supabase, postgres, performance, pipeline-safety]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[docs/program_requirements_harvest_lessons]]"
  - "[[docs/kb-notes/methodology-an-index-is-a-write-path-cost-until-measured]]"
artifacts:
  - kb/_program_requirements_display_apply.py
---

# A refresh writes only what changed

A derived column that carries a build mark makes every row look new at each build. On December 29, 2026 the refresh of `program_requirement_records.display` rewrote all 20,433 programs to show 14 new ones. Each row is about 60 KB, so the rewrite was more than a gigabyte of writes with their log, on a database of 1.6 GB with half a gigabyte of memory. Every page that reads it stood still for almost an hour. Sam's rule: *"no need to overwrite all with same data"*.

**The rule.** Before a bulk write, compare the facts of each row with what stands there, and leave out the build mark, the time and any other field that changes by itself. Write the rows that differ. Print how many were compared, written and left.

**What makes it hold**

- The comparison reads a short fingerprint of each row, never the whole value.
- One heavy job at a time: a load, a recount, a refresh and a site build take turns.
- A small question to the database before and during the run. When it slows, the run slows; when it stops, the run stops.
- A partial run can be started again, and it finds what is already done.

**Signs of the fault:** a run whose count of written rows equals the size of the table; a build mark inside the value that is compared; a refresh that takes as long for one new row as for all of them.
""")
# 5. the index history, the oldest line to the archive
p = 'docs/INDEX.md'; s = rd(p); h = s.index('## Update history'); bl = re.findall(r'(?m)^- .*$', s[h:]); assert len(bl) == 8, len(bl)
new = "- **2026-12-29 (Sky 880, a seventeenth checkpoint, full, that saves):** one answer on a credential from the page and from Sierra; no page waits without end; a refresh that stopped the database, and the rule it leaves; rounds 12, 13 and 15 of the missing catalog records. The handoff is [`session_881_handoff.md`](session_881_handoff.md)."
s = s.replace(bl[0], new + '\n' + bl[0], 1); s = s.replace('\n' + bl[-1], '', 1); s = re.sub(r'(?m)^updated: 2026-\d\d-\d\d$', 'updated: 2026-12-29', s, count=1); wr(p, s)
p = 'docs/roadmap_archive_12.md'; a = rd(p).rstrip('\n'); wr(p, a + '\n\n## Moved from INDEX.md, *Update history* (S880, seventeenth checkpoint)\n\n' + bl[-1] + '\n')
# 6. the progress file's words
p = 'kb/status/program-requirements.json'; raw = rd(p); d = json.loads(raw); assert d['changes'][0]['at'] == '2026-12-29T22:21:00Z', d['changes'][0]['at']
d['changes'] = [
    {"at": "2026-12-30T00:50:00Z", "text": "CPL Pathways answers a credential named with a college: what it earns there, or what it could earn and which colleges award it (PR 5815)."},
    {"at": "2026-12-29T23:15:00Z", "text": "14 programs at Santa Rosa, Napa Valley, Diablo Valley and Cuesta gained a catalog record (PR 5798)."},
] + d['changes']
d['next_step'] = {"title": "The catalog records already read, loaded one college at a time", "text": "A refresh that writes only what changed comes first. Then the records read at the next colleges load, and the records that showed another program are read again."}
ind = next(i for i in (1, 2, 4) if json.dumps(json.loads(raw), ensure_ascii=False, indent=i)[:60] == raw[:60])
wr(p, json.dumps(d, ensure_ascii=False, indent=ind) + ('\n' if raw.endswith('\n') else ''))
print('done')
