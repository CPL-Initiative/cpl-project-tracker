"""Coalinga College's five verdicts, against the list of programs of its 2026-2027 catalog and each program's own page."""
import common as K
import coal as M
S = M.SLUG
ROWS = {}
INDEX = M.SITE + 'index.php'
L = M.INDEX
LISTED = "The catalog's list of programs "
# what the list prints for each: the program's name and, on the next line, its award
NAMED = {'19021': ('Liberal Arts - Area of Emphasis for Arts and Humanities', 'AA Degree'), '20332': ('Business - Bookkeeping', 'Certificate of Achievement'), '20333': ('Business - Management', 'Certificate of Achievement'),
         '20334': ('Business - Retail Business Management', 'Certificate of Achievement'), '45288': ('Transfer Studies: Cal-GETC', 'Certificate of Achievement')}
pairs = list(zip(L, L[1:]))      # the list prints a program's name on one line and its award on the next
SAYS = {
    '19021': "'Total Major Units 18', from 36 courses of two or more disciplines. The state lists no course to compare.",
    '20332': '24 units, and all 9 courses the state lists.',
    '20333': 'a core of 15-16 units and one of two options, Management or Bookkeeping, 24-26 units in all, and all 13 courses the state lists.',
    '20334': '22-23 units, and all 8 courses the state lists.',
    '45288': "eleven areas and 33-41 units. The page names no course: the catalog's page Transfer Information prints them, area by area, and they are all 90 courses the state lists."}
for cn, (name, award) in NAMED.items():
    m, rec = M.META[cn], M.RECORD[cn]
    assert (name, award) in pairs, (cn, [p for p in pairs if name in p])
    listed, gone = K.lacks(S, cn, rec)
    assert not gone and sum(len(b['courses']) for b in rec['blocks']) and (str(listed) in SAYS[cn] or not listed), (cn, listed, gone)
    ROWS[cn] = dict(answer='a', verdict='EXACT', letter=None, confidence=95, url=m['url'], run=m['run'], pages=[M.PG(INDEX)] + [p for p in m['pages'] if p['url'] != INDEX],
                    evidence=LISTED + "names '%s' with the award '%s', and its own page prints it as '%s': %s" % (name, award, rec['program']['section_heading'], SAYS[cn]))
assert sorted(ROWS) == sorted(cn for s, cn in K.TABLE if s == S)
assert len([c for b in M.RECORD['19021']['blocks'] for c in b['courses']]) == 36 and len(M.RECORD['45288']['blocks']) == 11
if __name__ == '__main__':
    for cn in sorted(ROWS):
        print(cn, ROWS[cn]['answer'], ROWS[cn]['verdict'], ROWS[cn]['letter'], ROWS[cn]['confidence'], ROWS[cn]['evidence'], [p['url'][-60:] for p in ROWS[cn]['pages']])
