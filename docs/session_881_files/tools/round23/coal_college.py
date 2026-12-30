"""Coalinga College: what the round file says of the college and its two reads."""
import common as K
import coal as M
import coal_rows as R
PLAN = {K.RUN1: 'coalinga_missing_programs_s880', K.RUN3: 'coalinga_missing_programs_s880_2'}
BOOK = M.PAGES[M.PDFURL]
LEFT = [n for n in range(1, BOOK['pdf_pages'] + 1) if str(n) not in BOOK['pdf']] if BOOK.get('pdf_pages') else []
COLLEGE = {'catalog': M.SITE + 'index.php',
           'index_read': "the 2026-2027 online catalog: its opening page, its list of programs, the pages of the five programs and of two beside them, its transfer and graduation requirements, and the whole catalog in one PDF. No addendum is named there"}
HOW = {'https://coalingacollege.edu/catalog/2026-2027/': "the catalog's opening page.", R.INDEX: 'the list of programs, each with its award.', M.WAY: "the transfer requirements, with the courses of the Cal-GETC pattern.",
       M.WAY.replace('transfer-information', 'graduation-requirements'): 'the graduation requirements.', M.PDFURL: "the whole catalog in one PDF: its list of courses, with each course's code and units.",
       M.SITE + 'business-management.php': 'the degree beside the certificate in management.', M.SITE + 'liberal-arts-for-social-and-behavioral-science.php': 'the sister emphasis, whose record is filed.'}


def how(u):
    return HOW.get(u) or '%s: its own page.' % next(M.RECORD[cn]['program']['section_heading'] for cn in M.RECORD if M.META[cn]['url'] == u)


READS = [{'run': M.RUN_OF[u], 'plan': 'kb/college_reads/%s.json' % PLAN[M.RUN_OF[u]], 'college': K.NAME[M.SLUG], 'url': u, 'sha256': p['sha256'], 'pages': len(p['pdf']) if u == M.PDFURL else 1, 'how': how(u)} for u, p in M.PAGES.items()]
assert len(READS) == 12 and set(HOW) <= set(M.PAGES)
assert not [x for u in M.PAGES for x in (M.PAGES[u]['lines'] if u != M.PDFURL else [y for v in M.PAGES[u]['pdf'].values() for y in v]) if 'addend' in x.lower()]
WHEN = ("Coalinga College's catalog prints all five of its programs under their own titles. The Cal-GETC certificate's page names its areas and units and no course; the catalog's page Transfer Information prints the courses, and its PDF each course's code and units.")
if __name__ == '__main__':
    print(COLLEGE, *READS, WHEN, sep='\n')
