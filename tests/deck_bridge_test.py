"""The slide deck's bridge from courses to credentials is counted from the record, never typed (Sam, 2026-12-27: "in the end, all colleges with
intro to networking adopt the exhibit and now students get equal access throughout the system"). Fails when a figure stops being its source's
own, when one college is counted twice, when a college is lit that does not award the credit on this course, when a dot covers another or leaves
the state, or when a source that cannot be read shows as zero in place of being left out. The review of credit from another college (the slide
after it) fails here when a pair of courses at one college is counted, when a course C-ID approved only as half of a sequence is counted as
approved, when a description is counted for the wrong course, or when the example's name leaves C-ID's own."""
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
check('(8) the picks hold no count', not re.search(r'"(courses|colleges|today|programs|outcomes|pairs|approved|descriptions)"\s*:', open(os.path.join(ROOT, 'kb/reference/deck_bridge_example.json'), encoding='utf-8').read()))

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

# the review of credit from another college: one shared ID, and the evidence on file beside each of its courses
r, ask = d['review'], pick['review']
members = mem['members'][ask['id']]
its = [x for x in members if x['u']]   # a course with no units is noncredit, and the slide is about credit
homes = [mem['colleges'][x['c']].strip() for x in its]
own = {x['descriptor']: x['title'] for x in B.read(ROOT, 'kb/reference/cid_descriptors.json')['descriptors']}
check('(11) the courses are the credit courses of the shared ID, never its noncredit ones, and the example is named as C-ID names it',
      r['courses'] == len(its) > 100 and len(its) < len(members) and 0 < r['colleges'] <= len(set(homes)) and ask['id_kind'] == 'C-ID' and r['course'] == ask['course'] == own[ask['id']], [r['courses'], r['colleges'], own.get(ask['id'])])
every = len(its) * (len(its) - 1) // 2
twice = sum(v * (v - 1) // 2 for v in (homes.count(h) for h in set(homes)))
check('(11) a pair is two courses at two different colleges', 0 < r['pairs'] <= every - twice and (r['pairs'] == every - twice or r['colleges'] < len(set(homes))), [r['pairs'], every, twice])
art = B.read(ROOT, 'kb/reference/cid_articulations.json')
half = {(a['college'], a['subject'], a['number']) for a in art['articulations'] if a['cid'] == ask['id'] and a.get('sequence')}
whole = {(a['college'], a['subject'], a['number']) for a in art['articulations'] if a['cid'] == ask['id'] and not a.get('sequence')}
check('(11) the approvals are C-ID\'s own, with the day the list was taken, and a course approved only as half of a sequence is left out',
      0 < r['approved'] <= min(len(its), len(whole)) and r['approved_as_of'] == art['_ingested_at'] and re.match(r'20\d\d-\d\d-\d\d', r['approved_as_of']) and half - whole, [r['approved'], len(whole), len(half)])
check('(11) the join is the college and the course number, and never the title', B.approved(ROOT, ask['id'], [(homes[0], 'ZZZ 999')])[0] is None)
sure = next(a for a in art['articulations'] if a['cid'] == ask['id'] and not a.get('sequence') and a['subject'].isalpha())
as_said, another = (sure['college'], B.code(sure['subject'] + ' ' + sure['number'])), (sure['college'], B.code('QQQ ' + sure['number']))
check('(11) a subject written another way still joins on its number, and a second course with that number never counts beside the exact one',
      [B.approved(ROOT, ask['id'], x)[0] for x in ([as_said], [another], [as_said, another])] == [1, 1, 1], [as_said, another])
desc = B.js(ROOT, 'unified_courses_member_desc.js')['desc'][ask['id']]
check('(11) the descriptions and the outcomes on file are counted for its own courses', r['descriptions'] == sum(1 for x, m in zip(desc, members) if m['u'] and (x or '').strip()) <= r['courses'] and 0 < r['outcomes'] <= r['courses'], [r['descriptions'], r['outcomes']])
try:
    B.described(ROOT, ask['id'], len(members) + 1, range(len(its)))
    check('(11) descriptions out of step with the courses count for nothing', False)
except ValueError:
    check('(11) descriptions out of step with the courses count for nothing', True)
check('(11) one college\'s broken letter is read as it writes its name', B.named('Ca\u00c3\u00b1ada College') == B.named('Ca\u00f1ada College') == 'Ca\u00f1ada College', B.named('Ca\u00c3\u00b1ada College'))
o, seen = r['no_c_id'], ask['no_c_id']
check('(11) the course an evaluator looks at has no C-ID: it is an M-ID, C-ID approved none of it, and each count is its own and within its courses',
      seen['id_kind'] == 'M-ID' and o['id'] == seen['id'] and o['approved'] is None and o['approved_as_of'] is None and 0 < o['descriptions'] <= o['courses'] and 0 < o['outcomes'] <= o['courses'] and 0 < o['colleges'] <= o['courses'] and 0 < o['cpl'] <= o['colleges'], o)
check('(11) with that course gone, only it is left out', (lambda x: x['no_c_id'] is None and x['courses'] == r['courses'])(B.build(pick=dict(pick, review=dict(ask, no_c_id=dict(seen, id='NO SUCH ID'))))['review']))


def away(root, rel):
    if rel == 'kb/reference/cid_articulations.json':
        raise OSError('not here')
    return real(root, rel)


B.read = away
sys.stderr = open(os.devnull, 'w')
poor = B.build(pick=dict(pick))['review']
bare = B.build(pick={k: v for k, v in pick.items() if k != 'review'})['review']
lost = B.build(pick=dict(pick, review=dict(ask, id='NO SUCH ID')))
sys.stderr = sys.__stderr__
B.read = real
check('(12) with C-ID\'s list missing the approvals are None, never zero, and every other figure stands', poor['approved'] is None and poor['approved_as_of'] is None and all(poor[k] == r[k] for k in ('courses', 'colleges', 'pairs', 'descriptions', 'outcomes')), poor)
check('(12) with no example picked, or one whose ID is gone, there is no review and the bridge still stands', bare is None and lost['review'] is None and lost['courses'] == d['courses'], [bare, lost['review']])

print(f'{n - bad}/{n} checks passed')
sys.exit(1 if bad else 0)
