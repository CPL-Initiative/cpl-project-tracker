"""The slide deck's bridge from courses to credentials is counted from the record, never typed (Sam, 2026-12-27: "in the end, all colleges with
intro to networking adopt the exhibit and now students get equal access throughout the system"). Fails when a figure stops being its source's
own, when one college is counted twice, when a college is lit that does not award the credit on this course, when a dot covers another or leaves
the state, or when a source that cannot be read shows as zero in place of being left out."""
import gzip
import json
import math
import os
import re
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'kb'))
import _build_deck_bridge as B  # noqa: E402

bad = n = 0


def check(name, ok, got=None):
    global bad, n
    n += 1
    bad += 0 if ok else 1
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else '  [' + str(got)[:300] + ']'))


d = B.build()
pick = B.read(ROOT, 'kb/reference/deck_bridge_example.json')
mem = B.js(ROOT, 'unified_courses_members.js')
rows = mem['members'][pick['id']]
names = {mem['colleges'][x['c']].strip() for x in rows}
ad = B.read(ROOT, 'kb/exhibits_adoption.json')
dots = d['map']['dots']

check('(1) the courses are the members of the shared ID, and one college under two names counts once',
      d['courses'] == len(rows) and d['colleges'] == len({pick['one_college'].get(c, c) for c in names}), [d['courses'], d['colleges'], len(names)])
check('(2) a course code reads the same with and without its leading zeros', B.code('CIS  053') == B.code('CIS 53') == 'CIS 53' and B.code('IT 105') == 'IT 105', B.code('CIS  053'))
given = {ad['colleges'][int(i)]: [B.code(c) for c, _ in v[1]] for i, v in ad['credentials'][pick['credential']]['a'].items() if v}
mine = {}
for x in rows:
    mine.setdefault(mem['colleges'][x['c']].strip(), set()).add(B.code(x['n']))
want = {c for c, L in given.items() if mine.get(c, set()) & set(L)}
check('(3) the colleges of today award the credential on a course under this ID, and only they are lit', d['today'] == len(want) == sum(1 for p in dots if p[2] == 0) > 0, [d['today'], len(want)])
check('(3) a college that awards it on another course alone is not counted', len(given) > len(want), [len(given), len(want)])
check('(4) one dot for each college, and the others light one after another', len(dots) == d['colleges'] and sorted(p[2] for p in dots if p[2]) == list(range(1, d['colleges'] - d['today'] + 1)), len(dots))
ring = [tuple(map(float, p.split())) for p in d['map']['outline'][1:-1].split('L')]
near = min(math.dist(a[:2], b[:2]) for i, a in enumerate(dots) for b in dots[i + 1:])
over = [p for p in dots if not B.inside(p, ring) and math.dist(p[:2], B.edge_near(p[:2], ring)) > 1]
check('(5) no dot covers another, and none stands outside the state', near > 6.6 and not over, [round(near, 2), over])
check('(5) the map is drawn the same way at every run', B.build()['map'] == d['map'])
check('(6) the outcomes collected, the skill areas and the programs are counted', 0 < d['outcomes'] <= d['courses'] and len(d['skills']) == 5 and d['programs'] > d['program_colleges'] > 0, [d['outcomes'], d['skills'], d['programs']])
check('(6) the program count carries the day its file was saved', re.match(r'20\d\d-\d\d-\d\dT', d['programs_as_of'] or ''), d['programs_as_of'])
cids = B.read(ROOT, 'kb/reference/cid_descriptors.json')['descriptors']
check('(7) the example has an M-ID because no C-ID is its own and none names the credential (Sam, 2026-12-27: "Because it would need an MID.")',
      d['id_kind'] == 'M-ID' and d['no_cid'] is True and not [c for c in cids if c['descriptor'] == pick['id'] or pick['credential'] in (c.get('description') or '')], d['no_cid'])
over = B.build(pick=dict(pick, credential='CompTIA Cloud+'))
check('(7) a certification that a C-ID names is never said to have none', over['no_cid'] is False, over['no_cid'])
net = B.build(pick=dict(pick, id='ITIS 150', id_kind='C-ID', credential='CompTIA Network+'))
check('(7) a C-ID example says its own: the statewide description names the credential, and two names of one college count once',
      net['names_credential'] is True and net['no_cid'] is False and net['colleges'] < len({mem['colleges'][x['c']].strip() for x in mem['members']['ITIS 150']}), [net['names_credential'], net['colleges']])
check('(7) the title is the live list\'s own, and the first scores are marked illustrative as their file says', bool(d['title']) and d['illustrative'] is True, [d['title'], d['illustrative']])
check('(8) the picks hold no count', not re.search(r'"(courses|colleges|today|programs|outcomes)"\s*:', open(os.path.join(ROOT, 'kb/reference/deck_bridge_example.json'), encoding='utf-8').read()))

# a source that cannot be read leaves its figure out; the slide still stands
real = B.read


def gone(root, rel):
    if rel in ('kb/exhibits_adoption.json', 'library/adopt/adopt_align.json', 'kb/reference/cid_descriptors.json'):
        raise OSError('not here')
    return real(root, rel)


B.read = gone
sys.stderr = open(os.devnull, 'w')
less = B.build(pick=dict(pick))
sys.stderr = sys.__stderr__
B.read = real
check('(9) a figure whose source is missing is None, never zero, and no college is lit by guess',
      less['today'] is None and less['skills'] is None and less['illustrative'] is None and less['names_credential'] is False and less['no_cid'] is False and all(p[2] for p in less['map']['dots']) and less['courses'] == d['courses'], [less['today'], less['skills']])
with tempfile.TemporaryDirectory() as t:
    os.makedirs(os.path.join(t, 'kb/reference'))
    with gzip.GzipFile(os.path.join(t, 'kb/reference/coci_program_course_file.csv.gz'), 'wb', mtime=1784223583) as f:
        f.write(('ProgramProposalId,CourseProposalId,CollegeCode,ProgramControlNumber,ProgramStatus,CourseControlNumber,CourseStatus\n'
                 '1,1,001,P1,Active,C1,Active\n1,2,001,P1,Active,C2,Active\n2,1,002,P2,Inactive,C1,Active\n3,1,003,P3,Approved,C1,Deleted\n4,9,004,P4,Active,C9,Active\n').encode())
    check('(10) a program counts once, and only while it and its course are active or approved', B.programs(t, {'C1', 'C2'}) == (1, 1, '2026-07-16T17:39:43Z'), B.programs(t, {'C1', 'C2'}))

print(f'{n - bad}/{n} checks passed')
sys.exit(1 if bad else 0)
