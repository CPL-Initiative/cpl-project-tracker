"""Madera College: three records from the visitor's pages of its 2026-2027 catalog (curriQunet, catalog 6). Its address keeps last year's name, and every page prints '2026-2027 Madera Community College Catalog'.
A page prints a course on three lines: its code, its title, its units."""
import html, json, re
import common as K
import _program_requirements_college as C
SLUG = 'madera'
MODEL = "none (deterministic parse of the 2026-2027 catalog's program pages, staged 2026-12-30; not an extraction run)"
SITE = 'https://madera.curriqunet.com/catalog/iq/'
PROGRAMS = SITE + '2025-2026-MCC-Catalog-Associate-Degree-and-Certificate-Programs/'
WAY = SITE + '2025-2026-MCC-Catalog-Transfer-Information-and-Requirements/1059'
LIST = 'https://madera.curriqunet.com/Catalog/_getPage?catalogId=6&id=1003'
PAGES, RUN_OF = {}, {}
for run in (K.RUN1, K.RUN3, K.RUN5, K.RUN6):
    for u, p in K.load(run, SLUG).items():
        PAGES[u], RUN_OF[u] = p, run
PG = lambda u: {'url': u, 'status': int(PAGES[u]['status']), 'sha256': PAGES[u]['sha256']}
RECORD, TEXT, META, STATE, PARSER = {}, {}, {}, {}, {}
AFTER_ALL = {'39787', '45353', '45445'}      # an earlier round had set each aside: B, C and C
squeeze = lambda x: ' '.join(K.clean(x).split())
FOOT = '2026-2027 Madera Community College Catalog'


def lines(at):
    """The page's own words, line for line: what stands after the site's menu. The line that names a department's adviser is a person's name and is left out."""
    L = [squeeze(x) for x in PAGES[at]['lines']]
    assert 'Madera Community College Catalog' in L and L[L.index('Madera Community College Catalog') + 1] == '2026-2027'
    return [x for x in L[L.index('Show the catalog navigation') + 1:] if x and x != '(blank)' and not x.startswith('Advisor:')]


def raw(cn):
    return lines(META[cn]['at'][0])


CODE = r'[A-Z]{2,6} C?\d{1,4}[A-Z]{0,2}'
FIGURE = re.compile(r'\d{1,2}\.\d')


def rows(cn, L):
    """The courses of a list: code, title, units; one that follows 'OR' stands for the row above it."""
    out, i, other = [], 0, False
    while i < len(L):
        if L[i] == 'OR':
            other, i = True, i + 1
            continue
        assert re.fullmatch(CODE, L[i]) and FIGURE.fullmatch(L[i + 2]) and re.search('[a-z]', L[i + 1]), L[i:i + 3]
        c = K.course(cn, L[i], float(L[i + 2]))
        out.append((other, c))
        other, i = False, i + 3
    return out


def lists(cn, L, heads):
    """[(name, its figure, its rows)]: each head stands over its figure and its courses."""
    at = [L.index(h) for h in heads] + [next(i for i, x in enumerate(L) if x.startswith('Total:'))]
    out = []
    for h, a, z in zip(heads, at, at[1:]):
        assert FIGURE.fullmatch(L[a + 1]), L[a:a + 2]
        out.append((h, float(L[a + 1]), rows(cn, L[a + 2:z])))
    return out, float(L[at[-1]].split(':')[1])


def file(cn, url, L, prog, blocks, notes, why, more=(), whys=None):
    """whys: how the page prints a course the state's list names under another code."""
    RECORD[cn] = K.settle(SLUG, cn, K.record(cn, prog, blocks, '', notes), "not printed on the program's page", whys)
    urls = [url] + list(more)
    TEXT[cn] = L
    META[cn] = {'url': url, 'run': ', '.join(sorted({RUN_OF[u] for u in urls})), 'retrieved': K.RETRIEVED[RUN_OF[url]], 'at': [url], 'pages': [PG(u) for u in urls]}
    n = sum(1 + len(c['alternatives']) for b in blocks for c in b['courses'])
    PARSER[cn] = "the program's own page: %d list%s, %d course rows, %d outcomes" % (len(blocks), '' if len(blocks) == 1 else 's', n, len(prog['outcomes']))
    s, t = K.scored(SLUG, cn, RECORD[cn], TEXT[cn]), K.TABLE[(SLUG, cn)]
    listed, lost = K.lacks(SLUG, cn, RECORD[cn])
    flags = []
    if any(c.get('catalog_addition') for b in blocks for x in b['courses'] for c in [x] + x['alternatives']):
        flags.append('course_added')
    told = {K.bare(c) for c in whys or {}}      # printed, under another code
    if [c for c in lost if K.bare(c) not in told]:
        flags.append('list_incomplete')
    if not s['arithmetic'].get('pass'):
        flags.append('units_dont_add_up')
    STATE[cn] = (80 if 'units_dont_add_up' in flags else 85 if flags else 90, 95, '%s; the page prints %s courses the state lists%s' % (
        why, 'all %d' % listed if not lost else '%d of the %d' % (listed - len(lost), listed), ', and the other %d under another code' % len(lost) if lost and {K.bare(c) for c in lost} <= told else ''), flags, C.shape_of(t['award']))


# ── the catalog's own table of programs ──
NAMED = {}      # {the program's id: (title, award, department)}; a row may print two ids and two awards
for body in json.loads(next(x for x in PAGES[LIST]['lines'] if x.startswith('{"page"')))['body']:
    for tr in re.findall(r'<tr[^>]*>(.*?)</tr>', body.get('text') or '', re.S):
        cells = [' '.join(html.unescape(re.sub(r'<[^>]+>', ' ', c)).split()) for c in re.findall(r'<td[^>]*>(.*?)</td>', tr, re.S)]
        if cells:
            ids, kinds = cells[1].split(', '), cells[2].split(', ')
            assert len(cells) == 4 and len(ids) == len(kinds), cells
            for i, k in zip(ids, kinds):
                assert (i, k) not in NAMED
                NAMED[(i, k)] = (cells[0], cells[3])
OWN = {'39787': ('M.1220.AS', 'Speech-Language Pathology Assistant'), '45353': ('M.5901.CA', 'California General Education Transfer Curriculum (CalGETC)'), '45445': ('M.3100.AS', 'Addiction and Drug Studies'),
       '45913': ('M.5814.CA', 'Instrumental Performance'), '46525': ('M.1021.CA', 'Agriculture Business')}
assert all(NAMED[(k, k.split('.')[-1])][0] == v for k, v in OWN.values()) and len({t for t, _ in NAMED.values()}) == 102, len({t for t, _ in NAMED.values()})

# ── Speech-Language Pathology Assistant, A.S. ──
cn, url = '39787', PROGRAMS + '1112/1315'
L = lines(url)
L = L[L.index('[Tab: Speech Language Pathology Assistant- Major #M.1220.AS]') + 1:]
assert L[:2] == ['Speech Language Pathology Assistant - Major # M.1220.AS', 'Associate in Science Degree'] and L[-1] == 'Total: 40.0' and not [x for x in L if 'outcome' in x.lower()]
assert L[2].startswith('Upon successful completion of the Associate Degree in the Speech-Language Pathology Assistant Program, the graduate is able to apply for licensure') and 'A licensed Speech-Language Pathology Assistant (SLPA) works under' in L[2]
(req, one), total = lists(cn, L, ['Required Courses', 'Select one course'])
assert (req[1], one[1], total) == (37, 3, 40) and len(req[2]) == 12 and [o for o, _ in one[2]] == [False, True] and not any(o for o, _ in req[2])
file(cn, url, L, K.program(L[0], (40, 40), (), ['Speech-Language Pathology Assistant']), [
    K.block(req[0], 'all', None, [K.whole(c) for _, c in req[2]], (37, 37)), K.block(one[0], 'choose_courses', 1, [K.whole(c) for _, c in one[2]], (3, 3))], [
    "The page prints no heading for outcomes. Its second paragraph says 'The graduate will be able to conduct screenings for speech, language and hearing disorders without interpretation, administer treatment as prescribed by the supervising Speech-Language Pathologist and assist with clinical documentation.'",
    'The page prints the 40 units of the major and names no general education pattern and no total for the degree.',
    'SLPA 3L stands here as printed; the certificate for speech aides (39786), on the same page, prints SLPA 3.'],
     "the page's own heading is '%s', with the award 'Associate in Science Degree'" % L[0])

# ── Addiction and Drug Studies, A.S. ──
cn, url = '45445', PROGRAMS + '1314'
L = lines(url)
L = L[L.index('Addiction and Drug Studies - Major # M.3100.AS'):]
L = L[:next(i for i, x in enumerate(L) if x.startswith('Total:')) + 1]
WORDS = L[2]
assert L[1] == 'Associate in Science' and L[3] == 'Learning Outcome(s):' and L[-1] == 'Total: 41.0' and '(3) Completion of 60 degree-applicable units with an overall GPA of at least 2.0.' in WORDS and 'knowledge and understanding required of addictions counselors' in WORDS
assert '(2) Completion of one of the following general education patterns: a. Madera Community College General Education b. California State GE Transfer Curriculum (CalGETC)' in WORDS
outs = L[4:L.index('Required Core Courses')]
(core, one), total = lists(cn, L, ['Required Core Courses', 'Select from one of the Behavioral Courses'])
assert (core[1], one[1], total) == (38, 3, 41) and len(core[2]) == 12 and [o for o, _ in one[2]] == [False, True, True, True, True] and len(outs) == 5
file(cn, url, L, K.program(L[0], (41, 41), outs, ['addictions counselors'], ge_pattern='Madera Community College General Education or California State GE Transfer Curriculum (CalGETC)'), [
    K.block(core[0], 'all', None, [K.whole(c) for _, c in core[2]], (38, 38)), K.block(one[0], 'choose_courses', 1, [K.whole(c) for _, c in one[2]], (3, 3))], [
    "The page asks for 'Completion of 60 degree-applicable units' and one of two general education patterns, and prints no figure for general education."],
     "the page's own heading is '%s', with the award 'Associate in Science'" % L[0])

# ── Cal-GETC, the certificate: the catalog's own page of the pattern ──
cn, url = '45353', WAY
A = lines(url)
P = A[A.index('Madera Community College California General Education Transfer Curriculum 2026-2027'):]
P = P[:P.index('CSU Graduation Requirement in U.S. History, Constitution, and American Ideals')]
U = [m for x in A[A.index('Madera Community College courses that are acceptable for transfer credit at the University of California:') + 1:A.index('Course/unit limitations:')] for m in [re.match(r'^([A-Z][A-Za-z ]+?) ?\(([A-Z]+)\)', x)] if m]
SUBJECT = {m.group(1): m.group(2) for m in U}      # 'English (ENGL) 2, 2H, ...': the same page's list for the University of California
assert len(U) == len(SUBJECT) == 52, len(U)
SUBJECT['Mathematics'] = SUBJECT['Math']      # the pattern prints 'Mathematics', the list 'Math (MATH)'
OLD, NUMBERS = {}, A[A.index('Old number New number (CCN)') + 1:A.index(FOOT)]      # the same page's table of common course numbers: 'ART-5 Art History I / ARTH-C1100 Survey of Art ...'
for x in NUMBERS:
    m = re.match(r'^([A-Z]+)-(\d+[A-Z]*) .*? ([A-Z]{4}) ?- ?(C\d{4}[A-Z]?) |^([A-Z]+)-(\d+[A-Z]*) .*? ([A-Z]{4}) (C\d{4}[A-Z]?) ', x)
    assert m, x
    g = [y for y in m.groups() if y]
    OLD[(g[0], g[1])] = '%s %s' % (g[2], g[3])
assert len(OLD) == len(NUMBERS) == 30, (len(OLD), len(NUMBERS))


def newer(subject, n):
    """The number the page's own table gives a course the pattern still prints under its older one; None where it gives none."""
    got = {v for (a, b), v in OLD.items() if b == n and subject in (a, v.split()[0])}
    assert len(got) < 2, (subject, n, got)
    return got.pop() if got else None


ART_HISTORY = re.split(r', ?', next(x for x in A if x.startswith('Art History (ARTH) ')).split(') ', 1)[1])
assert ART_HISTORY[:3] == ['2', '26', '27'] and not {'2', '26'} & set(re.split(r', ?', next(x for x in A if x.startswith('Art (ART) ')).split(') ', 1)[1]))


def area(cn, L, lab=False):
    """[(row, whether it carries the laboratory's mark)] of an area's lines: 'Chemistry 1A(L), 1B(L), 8' is three courses of CHEM."""
    out = []
    for x in L:
        name = max((n for n in SUBJECT if x.startswith(n + ' ')), key=len)
        for n in re.split(r', ?', x[len(name) + 1:]):
            m = re.fullmatch(r'(C?\d{1,4}[A-Z]{0,2})(\(L\))?', n)
            assert m, (x, n)
            number = m.group(1) + ('L' if lab and SUBJECT[name] in ('BIOL', 'PLS') else '')      # 'Biology 10(L)' in 5C is the laboratory course itself, BIOL 10L
            also = newer(SUBJECT[name], number) or ('ARTH ' + number if SUBJECT[name] == 'ART' and number in ART_HISTORY else None)
            out.append((K.whole(K.course(cn, '%s %s' % (SUBJECT[name], number)), [K.course(cn, also)] if also else []), bool(m.group(2))))
    return out


HEADS = ['1A: English Composition', '1B: Critical Thinking and Composition', '1C: Oral Communication', 'Area 2: Mathematical Concepts and Quantitative Reasoning', '3A: Arts', '3B: Humanities',
         'Area 4: Social and Behavioral Sciences', '5A: Physical Science', '5B: Biological Science', '5C: Laboratory', 'Area 6: Ethnic Studies']
ASKS = ['Three courses required, one each from 1A, 1B, and 1C (nine semester units minimum).', 'One course required (three semester units).', 'At least two courses with at least one from Arts and one from Humanities (six semester units).',
        'Two courses from at least two different disciplines (six semester units).', 'Two courses, one Physical Science and one Biological Science. One course must have a lab component (indicated by L), (seven semester units).',
        'One course required (three semester units).']
LAB = 'One course from 5A or 5B marked with (L) or one of the following:'
OPEN = ['Area 1: English Communication', 'Area 3: Arts and Humanities', 'Area 5: Physical and Biological Sciences']
assert [x for x in P if x in ASKS] == ASKS and [x for x in P if x in HEADS] == HEADS and P[P.index(HEADS[9]) + 1] == LAB
got = {}
for h, stop in zip(HEADS, HEADS[1:] + [None]):
    part = P[P.index(h) + 1:P.index(stop) if stop else len(P)]
    got[h] = area(cn, [x for x in part if x not in ASKS + OPEN + [LAB]], lab=h == HEADS[9])
marked = [K.whole(c, c['alternatives']) for h in HEADS[7:9] for c, m in got[h] if m]
seen = {c['code'] for c in marked}
got[HEADS[9]] = [(c, True) for c in marked] + [x for x in got[HEADS[9]] if x[0]['code'] not in seen]
CERTIFIED = next(x for x in A if x.startswith('Up to 34 GE Breadth units required can be transferred from and certified by a California community college.'))
RULE = {HEADS[3]: (1, (3, 3)), HEADS[6]: (2, (6, 6)), HEADS[10]: (1, (3, 3))}
blocks = [K.block(h, 'choose_courses', RULE.get(h, (1, None))[0], [c for c, _ in got[h]], RULE.get(h, (1, None))[1]) for h in HEADS]
OLDER = sorted({c['code'] for h in HEADS for c, _ in got[h] if c['alternatives'] and not c['alternatives'][0]['code'].startswith('ARTH ' + c['code'].split()[1])}, key=lambda c: (c.split()[0], int(re.search(r'\d+', c.split()[1]).group()), c))
file(cn, url, P + [m.string for m in U] + NUMBERS + [CERTIFIED], K.program('California General Education Transfer Curriculum (Cal-GETC)', (34, 34)), blocks, [
    "This award is the Cal-GETC pattern itself, so each area is a list and ge_pattern is null. The catalog's table of programs names the certificate, '%s', %s; no page of its own prints it, and the courses are those of the catalog's page of the pattern." % (OWN[cn][1], OWN[cn][0]),
    "The pattern prints each course by its subject's name and no course's units. The same page's list of courses for the University of California prints each name with its code ('English (ENGL)'), so the courses stand here by code. The pattern prints 'Mathematics', the list 'Math (MATH)'.",
    "The pattern still prints %d older numbers: %s. The same page's table of Common Course Numbering gives each its new number, which stands beside it. 'Art 2' and 'Art 26' stand in the same page's list under Art History (ARTH)." % (len(OLDER), K.said(OLDER)),
    "The six areas' own figures (9, 3, 6, 6, 7 and 3) add to the 34 units the page names for certification. It prints one figure for 1A, 1B and 1C together, one for 3A and 3B, and one for Area 5, so those lists state none of their own.",
    "Area 5C, as printed: '%s' Its rows are the courses of 5A and 5B that carry the mark and the ones the area names itself. 'Biology 10(L)' and 'Plant Science 1(L), 2(L)' are the laboratory courses BIOL 10L, PLS 1L and PLS 2L." % LAB,
    "As printed, of Area 4: '%s' It prints 'Political Science 3, 5, 24, C1000, C100H'; the last number stands here as printed, where C1000H is meant." % ASKS[3],
    'The page prints no learning outcomes and no career for the certificate.'],
     "the catalog's table of programs names '%s' as %s, Certificate of Achievement, and its page of the pattern prints the courses" % (OWN[cn][1], OWN[cn][0]), more=[LIST],
     whys={'POLSC C1000': 'printed as Political Science C1000, which the same page codes POLS', 'POLSC C1000H': "printed as Political Science C100H, a digit short of C1000H; the same page codes the subject POLS"})
assert [m['code'] for m in RECORD[cn]['missing_explained']] == ['POLSC C1000', 'POLSC C1000H'] and all(m['why'].startswith('printed as') for m in RECORD[cn]['missing_explained'])


def scored(cn):
    return K.scored(SLUG, cn, RECORD[cn], TEXT[cn])


if __name__ == '__main__':
    for cn in RECORD:
        K.show(cn, RECORD[cn], scored(cn))
        print('    ', STATE[cn], META[cn]['at'], len(TEXT[cn]), PARSER[cn], 'missing', RECORD[cn]['missing_explained'][:9], RECORD[cn]['program']['careers'][:3], [x[:60] for x in RECORD[cn]['program']['outcomes'][:5]])
        for n in RECORD[cn]['notes']:
            print('       *', n)
