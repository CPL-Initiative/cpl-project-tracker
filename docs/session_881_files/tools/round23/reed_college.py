"""Reedley College: what the round file says of the college and its four reads."""
import common as K
import reed as M
import reed_rows as R
RUNS = (K.RUN2, K.RUN4, K.RUN5, K.RUN6, K.RUN7, K.RUN8, K.RUN9, K.RUN10)
GOT = [K.load(r, M.SLUG) for r in RUNS]
assert [len(g) for g in GOT] == [44, 46, 9, 5, 1, 4, 2, 9], [len(g) for g in GOT]
named = [u for g in GOT[:4] for u, p in g.items() if any('addend' in x.lower() for x in p['lines'])]
assert named == [M.SITE + 'Catalog/_getCatalogs'], named      # the list of catalogs names an addendum of its own; the catalog's own pages name none
COLLEGE = {'catalog': M.V + '3101/3515',
           'index_read': "the college's 2026-2027 catalog (catalog 23): the menus of its %d departments with %d program entries by name, the pages of the three departments whose menus were not read, the pages of the two programs printed, its areas of study, "
                         "and its certificate, degree and transfer requirements. The college's list of catalogs also names a Spring 2027 addendum (catalog 140): its four program entries were read by name, and the one that is on this list, Cal-GETC, whole" % (len(R.DEPTS), R.N)}
HOW = {K.RUN2: ('', R.NAV(3101), "44 pages: the list of catalogs, the 2026-2027 catalog's sections, where each department's program entries stand, and one program's page."),
       K.RUN4: ('_2', R.NAV(3102), '46 pages: the menu of departments, the program entries of 39 departments by name, and the parts of five sections.'),
       K.RUN5: ('_3', M.V + '3101/3102/3515', "9 pages: Counseling, Developmental Services and Honors, the computer science entry (the catalog's data holds its title alone), and the requirements for degrees and transfer."),
       K.RUN6: ('_4', M.V + '3101/3514/3696', '5 pages: the public pages of the computer science department and of Counseling, and the areas of study.'),
       K.RUN7: ('_5', M.SITE + 'Catalog/_getNavigation?id=140&navigationtypeId=1', "1 page: the parts of the college's Spring 2027 catalog addendum."),
       K.RUN8: ('_6', M.SITE + 'Catalog/_getNavigation?id=140&parentId=3716', "4 pages: the addendum's section of degrees and certificates, and its cover."),
       K.RUN9: ('_7', M.SITE + 'Catalog/_getNavigation?id=140&parentId=3717', '2 pages: the four departments that section names.'),
       K.RUN10: ('_8', M.AGAIN, "9 pages: the addendum's part on each of the four, by its data and by its menu, and Counseling's as a visitor sees it.")}
READS = []
for run, got in zip(RUNS, GOT):
    tail, main, how = HOW[run]
    assert main in got and how.startswith('%d page%s:' % (len(got), '' if len(got) == 1 else 's')), (run, main)
    READS.append({'run': run, 'plan': 'kb/college_reads/reedley_missing_programs_s880%s.json' % tail, 'college': K.NAME[M.SLUG], 'url': main, 'sha256': got[main]['sha256'], 'pages': len(got), 'how': how})
WHEN = ("Reedley College's catalog prints the computer science transfer degree and the Cal-GETC certificate, and neither of the two noncredit programs, Leadership Development and Student Success. "
        "The catalog's data holds only the title of the computer science entry; its public page prints the entry whole. The college's Spring 2027 addendum adds neither noncredit program, and prints Cal-GETC again with eight more courses.")
if __name__ == '__main__':
    print(COLLEGE, *READS, WHEN, sep='\n')
