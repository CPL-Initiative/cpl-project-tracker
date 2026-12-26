#!/usr/bin/env python3
"""The counted figures of the slide deck (kb/_build_deck_numbers.py). Fails when a raw total or its consolidated count is counted wrong, when a
missing source shows as zero or takes another figure with it, when a figure is typed in the builder, when programs are said to be consolidated,
or when an internal name or a person's name reaches the file."""
import ast
import datetime
import json
import os
import re
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'kb'))
import _build_deck_numbers as M  # noqa: E402

fails = []
NAMES = re.compile(r'\b(Sam|Sky|COBIx|Jory|Malone|Ashley|Jessica)\b', re.I)


def check(name, ok, got=''):
    print('%s %s' % ('PASS' if ok else 'FAIL', name) + ('' if ok else ' (%s)' % (got,)))
    if not ok:
        fails.append(name)


TOTALS = {'local_courses': 5000, 'slo_statements': 4200, 'slo_courses': 1300, 'slo_colleges': 7, 'slo_wordings': 3100,
          'plo_statements': 2400, 'plo_programs': 1100, 'plo_colleges': 6, 'plo_wordings': 1900, 'read_at': '2026-12-03T06:00:00Z'}
FILES = {
    'kb/status/commons_data.json': {'statewide': {'colleges': 9}, 'live': {'statewide': {'totals': TOTALS}},
                                    'catalog_coverage': {'read_at': '2026-12-03T05:00:00Z', 'census_at': '2026-12-02 09:30Z', 'statewide': {
                                        'coci_active': 1500, 'fields': {'programs': {'needed': 1400, 'collected': 1200}}}}},
    # A1 holds two rows and is one course; S9 stands alone, outside the common list, so its local course is not covered.
    'unified_courses_data.js': {'generated_at': '2026-12-01 19:52', 'rows': [
        {'id': i, 'id_system': s} for i, s in (('A1', 'C-ID'), ('A1', 'C-ID'), ('B1', 'CCN-ID'), ('M1', 'M-ID'), ('M2', 'M-ID'), ('M3', 'M-ID'))]},
    'unified_courses_members.js': {'members': {'A1': [{'cn': 'c1'}, {'cn': 'c2'}], 'B1': [{'cn': 'c2'}], 'M1': [{'cn': 'c3'}], 'S9': [{'cn': 'c4'}]}},
    'kb/reference/deck_targets.json': {'targets': {'courses': {'words': '3 to 4 common courses', 'ruled_on': '2026-08-24', 'memory': 'sam-a-ruling'}}},
    'kb/status/statewide_subject_codes.json': {'_sources': {'state_list_built_at': '2026-12-01'}, 'totals': {'codes': 2000}},
    'kb/discipline_canonical_subj4.json': {'_synced_at': '2026-12-02T19:50:47Z', 'disciplines': {'Accounting': {}, 'Welding': {}}},
    'kb/reference/mq_handbook_20th.json': {'count': 3},
    'kb/status/canonical_lists_registry.json': {'_as_of': '2026-12-04', 'ppm': {'R': [1, 2]}, 'agency_issuers': {'R': [1, 2, 3]}, 'training_agencies': {'R': [1]}},
    'live_metrics.json': {'scraped_at': '2026-12-05T19:37:20.023Z', 'college_count': 9, 'active_college_count': 8, 'raw': {
        'Students': 64, 'Units': 316.4, 'TranscribedUnits': 153.65, 'Savings': 4852.75, 'YearImpact': 19808.65}},
    'kb/unified_titles.json': {'_about': {'unified_title': 'no'}, 'a': {'unified_title': 'One'}, 'b': {'unified_title': 'One'},
                               'c': {'unified_title': 'Two'}, 'd': {'unified_title': ''}},
    'kb/cr_reference_worklist.json': {'groups': [1, 2, 3, 4]},
    # Two catalog rows; one ASE title in the reference (the proposed one and another issuer's stay out); then a partner names four: one is a
    # catalog row already, one is new, one is carried by two rows and so by no single one, and one is a resold listing.
    'kb/it_ai_credential_catalog.json': {'credentials': [{'name': 'Welder'}, {'id': 'x-1'}, {'name': 'Twice'}, {'name': 'twice '}]},
    'kb/exhibits_related.json': {'issuers': ['Automotive Service Excellence (ASE)', 'A college'],
                                 'titles': [['ASE A4', 0, 1, 0, 0], ['ASE A5', 0, 1, 0, 1], ['Local', 1, 1, 0, 0], ['No issuer', None, 1, 0, 0]]},
    'kb/caep_offerings.json': {'fields': ['id', 'taught_by', 'credentials'], 'tables': {'taught_by': ['school', 'national_online_catalog']},
                               'rows': [[1, 0, ['welder ', 'New one']], [2, 0, ['New one', 'Twice']], [3, 1, ['Resold']]]},
    'library/adopt/credential_skills.json': {'skills': {'a': {'s': [['Weld', 'x'], ['Weld', 'y'], [' ', 'x'], []]}, 'b': {'s': [['Cut', 'x']]}, 'c': {}}},
    'kb/status/cdc_integrations.json': {'integrations': [1, 2]},
}


def made(change=None, without=None):
    """What the builder counts over the small tree, with one file changed or missing."""
    root = tempfile.mkdtemp()
    try:
        for rel, data in FILES.items():
            if rel == without:
                continue
            os.makedirs(os.path.dirname(os.path.join(root, rel)) or root, exist_ok=True)
            with open(os.path.join(root, rel), 'w', encoding='utf8') as f:
                f.write(('window.X = %s;\n' if rel.endswith('.js') else '%s') % json.dumps(change[1] if change and change[0] == rel else data))
        return M.build(root, datetime.datetime(2026, 12, 6, 7, 8, 9))
    finally:
        shutil.rmtree(root)


def changed(rel, **parts):
    return rel, {**FILES[rel], **parts}


def pairs(d):
    return {p['id']: p for p in d['pairs']}


full = made()
P = pairs(full)
check('the file says when it was counted, and holds six pairs in slide order',
      full['schema'] == 1 and full['counted_at'] == '2026-12-06T07:08:09Z' and list(P) == ['courses', 'subjects', 'programs', 'slos', 'plos', 'ppm'], list(P))
WANT = {
    'courses': (5000, 'local courses in the state inventory (COCI)', 'consolidated to', 5, 'common courses', '2026-12-01T19:52:00Z'),
    'subjects': (2000, 'local subject codes', 'consolidated to', 2, 'common subjects', '2026-12-01T12:00:00Z'),
    'programs': (1500, 'programs active in COCI', 'requirements collected for', 1200, 'programs', '2026-12-02T09:30:00Z'),
    'slos': (4200, 'local learning outcome statements', 'distinct by wording', 3100, 'statements', '2026-12-03T06:00:00Z'),
    'plos': (2400, 'local program outcome statements', 'distinct by wording', 1900, 'statements', '2026-12-03T06:00:00Z'),
    'ppm': (None, None, None, 2, 'of 9 colleges with a Program Pathways Mapper on file', '2026-12-04T12:00:00Z'),
}
for i, want in WANT.items():
    got = tuple(P[i].get(k) for k in ('raw', 'raw_says', 'joins', 'n', 'says', 'read_at'))
    check('%s: the raw total, its count, their words and the oldest read time' % i, got == want, got)
DETAIL = {
    'courses': 'C-ID 1, CCN 1 and M-ID 3, covering 3 local courses',
    'subjects': '3 disciplines in the 20th edition of Minimum Qualifications',
    'programs': '1,400 programs offered. A common program list comes later.',
    'slos': 'From 1,300 courses at 7 colleges. Consolidation to basic forms comes next.',
    'plos': 'From 1,100 programs at 6 colleges. Consolidation to basic forms comes next.',
    'ppm': None,
}
check('each detail line carries its own counts', {i: p.get('detail') for i, p in P.items()} == DETAIL, {i: p.get('detail') for i, p in P.items()})
check('the target is the words on record, on courses alone, and nothing else of the ruling is published',
      P['courses']['target'] == '3 to 4 common courses' and [i for i in P if 'target' in P[i]] == ['courses'] and 'sam-a-ruling' not in json.dumps(full))
check('every pair names itself and its source', all(p['name'] and p['source'] for p in P.values()))
check('programs are never said to be consolidated', 'consolidat' not in json.dumps(P['programs']).lower(), P['programs'])

O = [(o['id'], o['n'], o['says'], o.get('unit')) for o in full['outcomes']]
check('the outcomes are the dashboard\'s own numbers, unrounded, with dollars named', O == [
    ('students', 64, 'students served', None), ('units', 316.4, 'units students are eligible for', None), ('transcribed', 153.65, 'units transcribed', None),
    ('savings', 4852.75, 'estimated savings', 'dollars'), ('impact', 19808.65, 'estimated 20-year economic impact', 'dollars'),
    ('active_colleges', 8, 'of 9 colleges active', None)] and all(o['read_at'] == '2026-12-05T19:37:20.023Z' for o in full['outcomes']), O)
check('each card is counted by its list\'s own rule', full['cards'] == {'exhibits': 2, 'crs': 4, 'credentials': 7, 'skills': 2, 'agency_issuers': 3,
                                                                       'training_agencies': 1, 'connections': 2}, full['cards'])

# a missing source: its own figures go, and every other figure stays exactly as it was
STATUS = 'kb/status/commons_data.json'
NEEDS = {STATUS: ['courses', 'programs', 'slos', 'plos', 'ppm'], 'unified_courses_data.js': ['courses'], 'kb/status/statewide_subject_codes.json': ['subjects'],
         'kb/discipline_canonical_subj4.json': ['subjects'], 'kb/status/canonical_lists_registry.json': ['ppm', 'agency_issuers', 'training_agencies'],
         'live_metrics.json': [], 'kb/unified_titles.json': ['exhibits'], 'kb/cr_reference_worklist.json': ['crs'],
         'kb/it_ai_credential_catalog.json': ['credentials'], 'kb/exhibits_related.json': ['credentials'], 'kb/caep_offerings.json': ['credentials'],
         'library/adopt/credential_skills.json': ['skills'], 'kb/status/cdc_integrations.json': ['connections']}
for rel, gone in NEEDS.items():
    d = made(without=rel)
    left = {**pairs(d), **d['cards']}
    check('without %s: %s left out, the rest as before' % (rel, ', '.join(gone) or 'the outcomes are'),
          left == {k: v for k, v in {**P, **full['cards']}.items() if k not in gone} and d['outcomes'] == ([] if rel == 'live_metrics.json' else full['outcomes']), sorted(left))
for rel, i, part in (('unified_courses_members.js', 'courses', 'detail'), ('kb/reference/deck_targets.json', 'courses', 'target'),
                     ('kb/reference/mq_handbook_20th.json', 'subjects', 'detail')):
    d = pairs(made(without=rel))
    check('without %s: %s loses its %s alone' % (rel, i, part), d == {**P, i: {k: v for k, v in P[i].items() if k != part}}, d.get(i))
d = pairs(made(changed('unified_courses_members.js', members={'A1': [{'name': 'a row with no control number'}]})))
check('a members file in another shape: courses loses its detail alone', d == {**P, 'courses': {k: v for k, v in P['courses'].items() if k != 'detail'}}, d.get('courses'))
live = {'statewide': {}}
check('before the database totals are read: three pairs wait and three stand', list(pairs(made(changed(STATUS, live=live)))) == ['subjects', 'programs', 'ppm'])
for label, totals in (('a total of zero', dict(TOTALS, local_courses=0)), ('a total that is missing', {k: v for k, v in TOTALS.items() if k != 'local_courses'}),
                      ('a total below its own count, as a table in the middle of a load gives', dict(TOTALS, local_courses=4))):
    d = made(changed(STATUS, live={'statewide': {'totals': totals}}))
    check('%s: the pair is left out, never shown' % label, list(pairs(d)) == ['subjects', 'programs', 'slos', 'plos', 'ppm'], list(pairs(d)))
d = made(changed('unified_courses_data.js', rows=[r for r in FILES['unified_courses_data.js']['rows'] if r['id_system'] != 'CCN-ID']))
check('a kind of common course that vanished from its file: the pair is left out, never shown smaller', list(pairs(d)) == ['subjects', 'programs', 'slos', 'plos', 'ppm'], list(pairs(d)))
d = made(changed('live_metrics.json', raw={'Students': 0, 'Units': None}))
check('an outcome of zero or none is left out', [o['id'] for o in d['outcomes']] == ['active_colleges'], d['outcomes'])


def empties(x):
    return any(map(empties, x.values() if isinstance(x, dict) else x)) if isinstance(x, (dict, list)) else x is None or x == 0 or x == ''


check('no figure is ever written empty or zero', not empties(full) and not empties(made(changed(STATUS, live=live))))

# the builder's own text: words live there, figures never do
with open(os.path.join(ROOT, 'kb', '_build_deck_numbers.py'), encoding='utf8') as f:
    source = f.read()
tree = ast.parse(source)
docs = {id(n.body[0].value) for n in ast.walk(tree) if isinstance(n, (ast.Module, ast.FunctionDef)) and isinstance(n.body[0], ast.Expr)}
consts = [n.value for n in ast.walk(tree) if isinstance(n, ast.Constant) and id(n) not in docs]
typed = [c for c in consts if isinstance(c, str) and re.search(r'(?<![\w:{-])\d[\d,.]*(?![\w:}-])', c) or isinstance(c, (int, float)) and not isinstance(c, bool) and c > 4]
check('no figure is typed in the builder', len(consts) > 50 and not typed, typed)

# the real tree: the pairs it can fill today, every card, and the wiring
real = M.build(ROOT)
with open(os.path.join(ROOT, STATUS), encoding='utf8') as f:
    have = 'totals' in json.load(f)['live']['statewide']
check('the real tree fills every pair it holds the sources of', list(pairs(real)) == [i for i in WANT if have or i not in ('courses', 'slos', 'plos')], list(pairs(real)))
check('the real tree fills every outcome and every card', len(real['outcomes']) == 6 and list(real['cards']) == list(M.CARDS), real['cards'])
check('no internal name and no person\'s name reaches the file', not NAMES.search(json.dumps([full, real])), NAMES.findall(json.dumps([full, real])))
with open(os.path.join(ROOT, 'kb', 'reference', 'deck_targets.json'), encoding='utf8') as f:
    target = json.load(f)['targets']['courses']
check('the target names its ruling and its day', target['memory'] == 'sam-ccr-target-2000-2500-nationwide' and target['ruled_on'] == '2026-08-24' and not NAMES.search(target['words']))


def text(*p):
    with open(os.path.join(ROOT, *p), encoding='utf8') as f:
        return f.read()


pages = text('.github', 'workflows', 'pages.yml')
step = 'python3 kb/_build_deck_numbers.py --out _site/kb/status/deck_numbers.json || echo "::warning'
check('every publish counts it after the database view\'s figures, and a failure only warns', 0 < pages.find('_build_how_numbers.py --out _site') < pages.find(step))
check('the built file is never committed, and the target file is not served',
      '\nkb/status/deck_numbers.json\n' in text('.gitignore') and '\nwithhold kb/reference/deck_targets.json\n' in text('.github', 'pages_allowlist.txt'))

if fails:
    print('\n%d failed: %s' % (len(fails), '; '.join(fails)))
    sys.exit(1)
print('\nall passed')
