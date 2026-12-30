"""De Anza College: what the round file says of the college and its two reads."""
import re
import common as K
import dean as M
import dean_rows as R
PLAN = {K.RUN1: 'de_anza_missing_programs_s880', K.RUN3: 'de_anza_missing_programs_s880_2'}
COLLEGE = {'catalog': M.SITE + 'home',
           'index_read': "the 2026-2027 online catalog: its opening page, its page of automotive degrees and certificates, the public pages of the five programs with the content calls they draw, their sister awards, and its page of the Cal-GETC pattern. No addendum is named there"}
OWN = {M.SITE + 'home': "the catalog's opening page.", M.SITE + 'automotive-technology-degrees-and-certificates': 'the page of automotive degrees and certificates.',
       M.WAY: "the catalog's own page of the Cal-GETC pattern, which names no course.", M.API % 'cal-getc-requirements': 'the same page, by the content call it draws.'}
AWARD = re.compile(r'^(?:Certificate of Achievement(?:-Advanced)? \(COA(?:-A)?\)|Associate in (?:Arts|Science) Degree.*|A\.?[AS]\.? Degree.*)$')


def how(u):
    if u in OWN:
        return OWN[u]
    L = M.lines(u)
    a = L.index('Go Back Print') + 1
    return '%s, %s: %s.' % (tuple(L[a:a + 2][::-1] if L[a] != 'Cal-GETC' else L[a:a + 2]) + ('its public page' if 'deanza.elumenapp.com/catalog/' in u.split('?')[0] else 'its own page, by the content call it draws',))


READS = [{'run': M.RUN_OF[u], 'plan': 'kb/college_reads/%s.json' % PLAN[M.RUN_OF[u]], 'college': K.NAME[M.SLUG], 'url': u, 'sha256': p['sha256'], 'pages': 1, 'how': how(u)} for u, p in M.PAGES.items()]
assert len(READS) == 19 and set(OWN) <= set(M.PAGES)
assert not [x for u in M.PAGES for x in M.PAGES[u]['lines'] if 'addend' in x.lower()]
WHEN = ("De Anza College's catalog prints all five of its programs under their own titles, each on a page of its own beside its sister awards. The Cal-GETC certificate's page prints its award, its 45 quarter units and its outcomes, and no course.")
if __name__ == '__main__':
    print(COLLEGE, *READS, WHEN, sep='\n')
