"""Compton College: what the round file says of the college and its read."""
import common as K
import comp as M
import comp_rows as R
FULL = K.load(K.RUN2, M.SLUG)[M.PDF]
HEAD = {x.split(': ', 1)[0]: x.split(': ', 1)[1] for x in FULL['lines'][:9] if ': ' in x}
MADE = 262
assert HEAD['access'] == 'ok' and FULL['lines'][9].startswith('--- 245 of %d PDF pages' % MADE) and len(M.PAGES) == 245 and '2026-2027 | CATALOG' in M.PAGES[1]
assert not [x for v in M.PAGES.values() for x in v if 'addend' in x.lower()]
COLLEGE = {'catalog': M.PDF,
           'index_read': "the college's catalog PDF of %d pages: its table of degrees and certificates (PDF pp.70-72), its list of %d degrees open to financial aid (PDF p.16), and the sections of the three degrees it prints and of Mathematics 2.0. The catalog names no addendum" % (MADE, len(R.DEG))}
READS = [{'run': M.RUN, 'plan': 'kb/college_reads/compton_missing_programs_s880.json', 'college': K.NAME[M.SLUG], 'url': M.PDF, 'sha256': M.SHA, 'pages': MADE,
          'how': "The whole 2026-2027 catalog as one PDF, %d pages. The reader printed 245 of them and left out 17 that name none of its search words." % MADE}]
WHEN = ("Compton College's catalog prints Automotive Technology, Cosmetology and Physical Science as associate degrees, each under its own heading with its outcomes. "
        "Of mathematics it prints the newer transfer degree alone, Mathematics 2.0.")
if __name__ == '__main__':
    print(COLLEGE, *READS, WHEN, sep='\n')
