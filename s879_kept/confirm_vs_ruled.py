"""Read only: which courses in the confirm round's lists carry a misfile ruling, and does that ruling keep the subject the round would confirm?"""
import collections
import json
import subprocess

G = '/home/user/cpl-project-tracker'


def show(path):
    return json.loads(subprocess.run(['git', '-C', G, 'show', 'origin/main:' + path], capture_output=True, text=True, check=True).stdout)


R = show('kb/reference/misfile_rulings.json')
rows = R.get('rulings') or R.get('rows')
rows = rows if isinstance(rows, list) else [dict(mid=k, **v) for k, v in rows.items()]
print('rulings', len(rows), 'keys', sorted({k for r in rows for k in r})[:22])
print('one split:', json.dumps(next(r for r in rows if r.get('parts')))[:420])
S = json.load(open('/tmp/claude-0/s/846507693353/scratchpad/cc1/cs_main.json'))
T = next(r['facts']['to_confirm'] for r in S['rows'] if isinstance(r.get('facts'), dict) and 'to_confirm' in r['facts'])
where = {}
for d in T['by_discipline']:
    for c in d['courses'].split(';'):
        where[c.split(':')[0]] = (d['discipline'], d['code'])
print('courses to confirm', len(where))
TEN = {'Automotive Technology', 'Mathematics', 'Chicano Studies', 'Geography', 'Environmental Technologies', 'Physical Therapy Assisting', 'Foreign Languages', 'Earth Science', 'Library Science', 'Art'}
ten = [m for m, (d, c) in where.items() if d in TEN]
print('in the ten subjects', len(ten), collections.Counter(where[m][0] for m in ten))
hit = collections.Counter()
for r in rows:
    m = r.get('mid') or r.get('id')
    if m in where:
        print(('TEN ' if where[m][0] in TEN else '    ') + m, '| offered', where[m][0], '|', r.get('action') or r.get('call') or r.get('ruling'), '| to', r.get('to') or r.get('subject'),
              '| second', r.get('secondary'), '| parts', [(p.get('to') or p.get('subject'), bool(p.get('keeps') or p.get('keeps_number') or p.get('keep'))) for p in r.get('parts') or []][:3])
        hit[r.get('action') or r.get('call') or r.get('ruling')] += 1
print(hit)
