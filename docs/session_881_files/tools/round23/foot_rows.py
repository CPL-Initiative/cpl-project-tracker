"""Foothill College's five verdicts, against the list of degrees and certificates of its 2026-2027 catalog, each program's own page and the addendum."""
import re
import common as K
import foot as M
S = M.SLUG
ROWS = {}
INDEX, ADD = M.SITE, 'https://catalog.foothill.edu/addendum/'
L = M.whole_lines(INDEX)
A = M.whole_lines(ADD)
NAMES = L[L.index('Accounting'):L.index("Women's Studies") + 1]
NAMES = [x for x in NAMES if not re.fullmatch(r'[A-Z#]', x)]
assert len(NAMES) == len(set(NAMES)) == 124 and '2026-2027 EDITION' in L, len(NAMES)
FOOT = 'Winter Quarter 2027 catalog addendum published December 3, 2026.'
CHANGED = [x for x in A[A.index('Page Description of Change Effective Term/Date') + 1:A.index(FOOT)]]
assert len(CHANGED) == 32 and not [x for x in CHANGED if re.search(r'dental hygiene|sonograph|sheet metal|humanities|cal-getc|transfer studies|APSM|DMS|D H |HUMN', x, re.I)], len(CHANGED)
TAIL = ' The addendum published December 3, 2026 names 32 changes, none of them to this program.'
INDEXED = {'06104': 'Humanities', '11042': 'Diagnostic Medical Sonography', '31970': 'Apprenticeship - Sheet Metal', '34003': 'Dental Hygiene', '45361': 'Transfer Studies: Cal-GETC'}
SAYS = {
    '34003': "with the award 'BS = Bachelor of Science Degree': 34 courses of a plan of study, 100.5 quarter units, two outcomes and six fields of work. The page prints all 39 courses the state lists, six of them on the completion track of licensed dental hygienists.",
    '11042': "and under it 'Certificate of Achievement in Diagnostic Medical Sonography', 'Units: 115': 28 courses, the core of the associate degree (30483), and two outcomes. The state lists no course to compare.",
    '31970': "and names 'the Associate in Science in Sheet Metal Building Trades': 24 core courses and six of seven support courses, 61-63 quarter units. It prints 31 of the 35 courses the state lists. The certificate of the same title (11830) stands on the same page.",
    '45361': "and under it 'Certificate of Achievement in Transfer Studies: Cal-GETC', 'Units: 49-56': ten lists of courses in six areas. The state lists no course to compare. The units of each course come from the catalog's own page of the pattern."}
for cn, name in INDEXED.items():
    m, rec = M.META[cn], M.RECORD[cn]
    assert NAMES.count(name) == 1 and M.TEXT[cn][0] == name, (cn, name)
    if cn != '06104':
        ROWS[cn] = dict(answer='a', verdict='EXACT', letter=None, confidence=95, url=m['url'], run=m['run'], pages=[M.PG(INDEX)] + m['pages'] + [M.PG(ADD)],
                        evidence="The catalog's list of degrees and certificates names '%s'. Its page is headed so, %s" % (name, SAYS[cn]) + TAIL)
listed = lambda cn: K.lacks(S, cn, M.RECORD[cn])
n, gone = listed('34003')
assert (n, len(gone)) == (39, 6) and all(K.bare(g) in K.bare(' '.join(M.TEXT['34003'])) for g in gone) and len(M.RECORD['34003']['program']['careers']) == 6
n, gone = listed('31970')
assert (n, len(gone)) == (35, 4) and [K.spaced(g) for g in gone] and M.K.TABLE[(S, '31970')]['title'] == 'Sheet Metal Building Trades', gone
print('31970 not printed:', gone)
hum = [x for x in NAMES if re.search(r'humanit|general studies', x, re.I)]
assert hum == ['General Studies: Science', 'General Studies: Social Science', 'Humanities'] and listed('06104') == (5, [])
m = M.META['06104']
ROWS['06104'] = dict(answer='a', verdict='CLOSE', letter='R', confidence=75, url=m['url'], run=m['run'], pages=[M.PG(INDEX)] + m['pages'] + [M.PG(ADD)], catalog_title='Humanities', our_title=K.title(S, '06104'), evidence=(
    "The catalog prints the degree as 'Humanities', where the state's title is 'General Studies: Humanities'. Its list of degrees and certificates names 'General Studies: Science', 'General Studies: Social Science' and 'Humanities', and no other program in humanities. "
    "The page prints 'AA = Associate in Arts Degree' and 28 quarter units for the major, the figure the state's own list of programs carries for this degree, and all 5 courses the state lists.") + TAIL)
for r in ROWS.values():
    r['run'] = ', '.join(sorted({M.RUN_OF[p['url']] for p in r['pages']}))
assert sorted(ROWS) == sorted(cn for s, cn in K.TABLE if s == S)
if __name__ == '__main__':
    for cn in sorted(ROWS):
        print(cn, ROWS[cn]['answer'], ROWS[cn]['verdict'], ROWS[cn]['letter'], ROWS[cn]['confidence'], ROWS[cn]['run'], ROWS[cn]['evidence'], [p['url'][-60:] for p in ROWS[cn]['pages']])
