"""The slide deck's example pathway is filled in from the record, never typed (Sam, 2026-12-26). Fails when a course is shown without a title or
units, when one carries both CPL and Adopt, when a common course that holds unrelated courses is named, when a wage or an opening stops being
the pathway file's own, when a course no file knows is let through, or when the example learner could be taken for a real student."""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'kb'))
import _build_deck_example as B  # noqa: E402

bad = n = 0


def check(name, ok, got=None):
    global bad, n
    n += 1
    bad += 0 if ok else 1
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else '  [' + str(got)[:300] + ']'))


d = B.build()
C = [c for col in d['columns'] for c in col.get('courses', [])]
ways = open(os.path.join(ROOT, 'cpl_pathways_data.js'), encoding='utf-8').read()
ad = json.load(open(os.path.join(ROOT, 'kb/exhibits_adoption.json'), encoding='utf-8'))
picks = open(os.path.join(ROOT, 'kb/reference/deck_pathway_example.json'), encoding='utf-8').read()
here = str(ad['colleges'].index(d['college']))

check('(1) every course has its title and its units from a file', len(C) > 12 and all(c['title'] and c['units'] is not None for c in C), C[:2])
check('(1) the picks type no title, no units, no wage and no college count', not re.search(r'"units":|"title": "(?!Cerritos)|\$\d|\d+ colleges', picks), picks[:200])
check('(2) no course carries both CPL and Adopt', not [c['code'] for c in C if c.get('adopt') and (c['cpl'] or c.get('area'))], [c['code'] for c in C if c.get('adopt')])
check('(2) a credential to adopt is given today by at least one other college, and not for that course at Cerritos',
      all(c['adopters'] > 0 for c in C if c.get('adopt')) and any(c.get('adopt') for c in C), [(c['code'], c.get('adopters')) for c in C if c.get('adopt')])
check('(2) every credit shown stands in the nightly record for that course at the college',
      all(any(line[0] == c['code'] for line in ad['credentials'][t]['a'][here][1]) for c in C for t in c['cpl']), None)
check('(3) a common course is named only where its title agrees or the course is its only member',
      all(c['common']['colleges'] == 1 and not c['twins'] or B.agree(c['common']['title'], c['title']) for c in C if c.get('common')), None)
check('(3) unrelated titles do not agree, and two wordings of one title do', not B.agree('Iron Working 1', 'Structural Lead Hazard') and not B.agree('Welding I', 'Ironworker Rigging I')
      and B.agree('Introductory Psychology', 'Introduction to Psychology'), None)
two = [{'c': 1}, {'c': 2}]
check('(3) a group whose name says another course is left out, and a lone course keeps its own',
      B.common('INDT M1', 'Welding I', 'Ironworker Rigging I', two) is None and B.common('INDT M1', '', 'Rigging', two[:1])['title'] == 'Rigging'
      and B.common('INDT M1', 'Structural Rigging', 'Structural Rigging I', two)['colleges'] == 2)
odd = json.loads(picks)
odd['columns'][0]['courses'].append({'code': 'NOPE 999'})
try:
    B.build(pick=odd)
    let = True
except SystemExit as e:
    let = 'NOPE 999' not in str(e)
check('(5) a course no file knows stops the build and is named', not let)
ways2 = ways.replace('median $35 an hour in Los Angeles', 'median $36 an hour in Los Angeles')
check('(4) a wage follows the pathway file', B.wage(ways, 'Structural iron and steel workers').startswith('$35 to $') and B.wage(ways2, 'Structural iron and steel workers').startswith('$36 to $'),
      B.wage(ways, 'Structural iron and steel workers'))
try:
    B.wage(ways, 'Astronauts')
    stopped = False
except SystemExit:
    stopped = True
check('(4) a trade with no wage on file stops the build', stopped)
check('(5) a planned course is read from its degree, and an unknown one is not', B.planned(ways, 'IWAP 309') == ('IW Certified Rigger', 2) and B.planned(ways, 'IWAP 999') is None, B.planned(ways, 'IWAP 309'))
names = {c['ccn']: c['title'] for c in json.load(open(os.path.join(ROOT, 'kb/reference/ccn_courses.json'), encoding='utf-8'))['courses']}
ccn = [c['common'] for c in C if c.get('common') and c['common']['id'] in names]
check('(9) a common course number reads its official title, whatever wording a college gave it', ccn and all(c['title'] == names[c['id']] for c in ccn),
      [(c['id'], c['title'], names[c['id']]) for c in ccn if c['title'] != names[c['id']]] or 'no common course number on the slide')
prog = [c for c in d['columns'] if c.get('courses_in_all')]
check('(6) the major courses and those with CPL are counted', len(prog) == 1 and prog[0]['courses_in_all'] >= prog[0]['with_cpl'] > 0, prog and prog[0].get('with_cpl'))
check('(7) the learner is named as an example, and no internal name or person is in the file', 'example learner' in d['sub'] and not re.search(r'\bSky\b|cobix|\bS\d{3}\b|\bSam\b', json.dumps(d), re.I), d['sub'])
y = open(os.path.join(ROOT, '.github/workflows/pages.yml'), encoding='utf-8').read()
check('(8) the site builds the file at publish, and the repository never holds it', '_build_deck_example.py --out _site/kb/status/deck_example.json' in y
      and 'kb/status/deck_example.json' in open(os.path.join(ROOT, '.gitignore'), encoding='utf-8').read(), None)
print('%d/%d checks passed' % (n - bad, n))
sys.exit(1 if bad else 0)
