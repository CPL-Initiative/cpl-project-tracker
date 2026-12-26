"""The figures in the database view are counted, never typed (Sam, 2026-12-26). Fails when a count that is missing prints as zero, when the
session number is the next one's, when the merged count is dropped, or when an internal name or a person's name reaches the page."""
import json
import os
import re
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'kb'))
import _build_how_numbers as H  # noqa: E402

bad = n = 0


def check(name, ok, got=None):
    global bad, n
    n += 1
    bad += 0 if ok else 1
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else '  [%s]' % str(got)[:200]))


with tempfile.TemporaryDirectory() as t:
    for d in ('kb/status', 'docs/reference', 'tests'):
        os.makedirs(os.path.join(t, d))
    json.dump({'live': {'statewide': {'registry': {'catalog_link': 7}, 'outcomes': {}, 'program_courses': {'rows': 40}}}}, open(os.path.join(t, 'kb/status/commons_data.json'), 'w'))
    open(os.path.join(t, 'docs/reference/sam_rulings.md'), 'w').write('| Date | Words |\n|---|---|\n| 2026-12-26 | "a" |\n| 2026-12-25 | "b" |\n')
    for k in (9, 10, 12):
        open(os.path.join(t, 'docs/session_%d_handoff.md' % k), 'w').write('x')
    open(os.path.join(t, 'tests/a.test.js'), 'w').write('x')
    open(os.path.join(t, 'tests/b_test.py'), 'w').write('x')
    got = {r['id']: r['n'] for r in H.build(t)['rows']}
    check('(1) each figure is counted from its own source', got == {'colleges': 7, 'links': 40, 'rulings': 2, 'sessions': 11, 'tests': 2}, got)
    check('(2) a count that is missing is left out, never printed as zero', 'outcomes' not in got, got)
    m = {r['id']: r['n'] for r in H.build(t, merged=4321)['rows']}
    check('(3) the merged count takes the place of the test files when it is known', m.get('merged') == 4321 and 'tests' not in m, m)
real = H.build()
check('(4) on the real tree all six stand, and each is above zero', len(real['rows']) == 6 and all(r['n'] > 0 for r in real['rows']), real)
says = ' '.join(r['says'] for r in real['rows'])
check('(5) no internal name and no person\u2019s name', not re.search(r'\b(Sky|COBIx|Sam|Jory)\b', says), says)
check('(6) the file says when it was counted', bool(re.match(r'20\d\d-\d\d-\d\dT\d\d:\d\d:\d\dZ$', real['counted_at'])), real['counted_at'])
print('%d/%d passed' % (n - bad, n))
sys.exit(1 if bad else 0)
