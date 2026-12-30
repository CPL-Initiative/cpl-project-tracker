"""Moreno Valley College's five verdicts: three programs from their own entries, two general education certificates retired for Cal-GETC."""
import re
import common as K
import cqnav
import mova as M
S = M.SLUG
ROWS = {}
title = lambda cn: K.title(S, cn)
INDEX = M.SITE + 'Catalog/_getNavigation?id=115&parentId=5096'
NAMES = {x['id']: ' '.join(x['text'].split()) for _, x in cqnav.items(K.RUN4, 'moreno_valley_p1_002')}
assert len(NAMES) == 126 and INDEX in M.PAGES
CODE = re.compile(r' ?[-\u2013] ?[A-Z]{3}\d+(?:/C ?(?:/ ?[A-Z]{3}\d+)?|/[A-Z]{3}\d+[A-Z]?)?\s?(?:\(.+\))?$')
AWARD = re.compile(r' ?[-\u2013] +(?:Associate of (?:Arts|Science) Degree(?: and Certificate of Achievement)?|Associate in (?:Arts|Science)(?: Degree)? for Transfer \(ADT\)|Certificate of (?:Achievement|Completion|Competency)|Locally Approved Certificate|Bachelor of Science Degree)$')
same = lambda x: K.plain(AWARD.sub('', CODE.sub('', x)))
LIST = "The catalog's list of %d programs" % len(NAMES)
ADD = M.V + '6375'
NOTES = [' '.join(K.clean(x).split()) for x in M.PAGES[ADD]['lines']]
CHANGE = 'The following program went through programmatic changed, the change have been implemented and approved. See below. Effective January 1, 2027. (Updated: December 9, 2026)'
assert not [x for x in NOTES if re.search(r'dental hygiene|modular academy|IGETC|CSU general education', x, re.I)]

# ── printed ──
for cn, rec in M.RECORD.items():
    shown, heading = NAMES[M.ENTRY[cn]], rec['program']['section_heading']
    assert same(shown) == same(heading) == K.plain(title(cn)), (cn, same(shown), same(heading), K.plain(title(cn)))
    n, (listed, gone) = len(rec['blocks'][0]['courses']), K.lacks(S, cn, rec)
    assert not gone
    says = 'Its entry prints %d courses, %g units and %d outcomes.' % (n, rec['program']['total_units']['min'], len(rec['program']['outcomes']))
    says += ' It prints all %d courses the state lists.' % listed if listed else ' The state lists no course to compare.'
    if cn == '37431':
        fit = {x.split(' :')[0] for x in NOTES if re.match(r'FIT-[A-Z0-9]+ : ', x)}
        assert fit == {c['code'] for c in M.after} and len(fit) == 11 and NOTES[NOTES.index(CHANGE) + 1] == shown
        says += " The entry prints a second version for January 1, 2027, and the catalog's addendum, updated December 9, 2026, names the change; the record holds the version in force on December 30, 2026."
    extra = {'37431': ' The associate degree of the same name (37393) was read from this entry too.', '38874': ' The certificate of the same name (38458) was read from this entry too.'}.get(cn, '')
    pages = [M.PG(INDEX)] + M.META[cn]['pages'] + ([M.PG(ADD)] if cn == '37431' else [])
    ROWS[cn] = dict(answer='a', verdict='EXACT', letter=None, confidence=95, url=M.META[cn]['url'], run=', '.join(sorted({M.RUN_OF[p['url']] for p in pages})), pages=pages, evidence="%s names '%s'. %s%s" % (LIST, shown, says, extra))

# ── retired for Cal-GETC ──
GE = M.V + '4703/4703/4703'
said = M.lines(GE)
PICK = next(x for x in said if x.startswith('Students pursuing an associate degree must complete either the RCCD GE or Cal-GETC general education pattern.')).split('. ')[0] + '.'
OLD = next(x for x in said if x.startswith('Students who have maintained catalog rights prior to 25-26, who already completed the CSU GE or IGETC pattern prior to Fall 25')).split('. ')[0] + '.'
pattern = [x for x in NAMES.values() if re.search(r'general education|igetc|csu|cal ?getc|breadth', same(x))]
assert not pattern, pattern      # a transfer degree's own code names its pattern in brackets, '(Cal-GETC)'; no program is a pattern
for cn in ('30171', '30172'):
    ROWS[cn] = dict(answer='c', verdict='RETIRED', letter=None, confidence=95, url=GE, run=K.RUN4, pages=[M.PG(INDEX), M.PG(GE)],
                    evidence="%s names no '%s' and no other general education certificate. Its Graduation and Transfer Requirements say: '%s' and '%s'" % (LIST, title(cn), PICK, OLD))
want = {cn for s, cn in K.TABLE if s == S}
assert set(ROWS) == want, want ^ set(ROWS)
if __name__ == '__main__':
    for cn, r in sorted(ROWS.items()):
        print(cn, r['answer'], r['verdict'], r['letter'], r['confidence'], r['run'], '|', r['evidence'], [p['url'][-40:] for p in r['pages']])
