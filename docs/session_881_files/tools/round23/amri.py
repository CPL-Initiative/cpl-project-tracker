"""American River College: 3 records, read from the 2026-27 catalog (one PDF of 999 pages, the copy filed by hand), and their printed lines. The Cal-GETC certificate sends its reader to the pattern in the same catalog."""
import re
import common as K
import pdfcol as P
import _program_requirements_college as C
SLUG, RUN = 'american_river', K.RUN2
PDF = 'https://arc.losrios.edu/catalog/compiled-catalog/arc-catalog-26-27.pdf'
READ = next(iter(K.load(RUN, SLUG).values()))
PAGES = {int(k): [' '.join(K.clean(x).split()) for x in v] for k, v in READ['pdf'].items()}
SHA, PDFURL = READ['sha256'], READ['url']
MODEL = 'none (deterministic parse of the 2026-27 catalog PDF, staged 2026-12-30; not an extraction run)'
FOOT = re.compile(r'^(?:(?:Programs of Study|Graduation and Transfer) – .*|\d+ American River College \| 2026-2027 Official Catalog|American River College \| 2026-2027 Official Catalog \d+)$')
RECORD, TEXT, META, STATE, PARSER, WHERE = {}, {}, {}, {}, {}, {}
CODE = r'[A-Z]{2,6} C?\d{3,4}[A-Z]?'
FIG = r'(\d+(?:\.\d+)?)(?: ?- ?(\d+(?:\.\d+)?))?'
ROW = re.compile(r'^(or |and )?(%s) (.*?) (?:\(%s\)|%s)$' % (CODE, FIG, FIG))
HEAD = {'Course Code Course Title Units', 'Course', 'Code Course Title Units'}
FROM = re.compile(r'^A minimum of (\d+(?:\.\d+)?) units? from the following: (\d+(?:\.\d+)?)$')
TOTAL = re.compile(r'^Total Units: %s$' % FIG)


def section(first, start, stop):
    """The section's own lines, from its heading (one line or two) to the line before stop, page footers left out; and the pages it stands on."""
    out, pages, n = [], [], first
    i = max(k for k, x in enumerate(PAGES[n]) if x == start[0])      # a department's page names each award in its list first
    assert PAGES[n][i:i + len(start)] == list(start), (n, PAGES[n][i:i + 2])
    while True:
        for x in PAGES[n][i:]:
            if x == stop and out:
                return out, pages
            if FOOT.match(x):
                continue
            out.append(x)
            if n not in pages:
                pages.append(n)
        n, i = n + 1, 0
        assert n < first + 5, (first, start, stop)


def joined(L):
    """The requirement lines with a code, a title or a subtotal that the page breaks over lines put together again."""
    out, k = [], 0
    L = [x for x in L if x not in HEAD]
    while k < len(L):
        x = L[k]
        if x == 'Subtotal' and L[k + 1].startswith('Units: '):
            x, k = x + ' ' + L[k + 1], k + 1
        elif re.match(r'^(?:or )?[A-Z]{2,6}$', x) and k + 1 < len(L) and re.match(r'^C?\d{3,4}[A-Z]?\b', L[k + 1]):      # the subject on one line, its number on the next
            x, k = x + ' ' + L[k + 1], k + 1
            while not re.search(r'(?:\)|\d)$', x) or re.match(r'^(?:or )?%s$' % CODE, x):
                k += 1
                x += ' ' + L[k]
        out.append(x)
        k += 1
    return out


def outcomes(L):
    """The bulleted outcomes under 'Student Learning Outcomes', each whole."""
    i = L.index('Student Learning Outcomes')
    assert L[i + 1] == 'Upon completion of this program, the student will be able to:'
    out = []
    for x in L[i + 2:]:
        if x == 'Career Information':
            break
        if x.startswith('• '):
            out.append(x[2:])
        else:
            out[-1] += ('' if re.search(r'[/-]$', out[-1]) else ' ') + x
    return out


def lists(cn, L, name, foot):
    """The blocks of one requirement table: the rows to take whole, then each 'A minimum of N units from the following'. In a list to choose from, 'or' joins two courses that each count toward its units, so each is a
    course of the list. foot: a line whose figure runs together with a footnote's mark, and the line as it reads without the mark."""
    blocks, words = [K.block(name, 'all', None, [])], []
    for x in L:
        x = foot.get(x, x)
        f, m = FROM.match(x), ROW.match(x)
        if f:
            assert f.group(2) == f.group(1), (cn, x)
            blocks.append(K.block(x.rsplit(':', 1)[0], 'choose_units', K.num(f.group(1)), [], (K.num(f.group(1)), K.num(f.group(1)))))
        elif m:
            g = m.groups()[3:]
            lo, hi = (g[0], g[1]) if g[0] is not None else (g[2], g[3])
            assert not (m.group(1) and blocks[-1]['rule'] == 'all'), (cn, x)
            blocks[-1]['courses'].append(K.whole(K.course(cn, m.group(2), K.num(lo), K.num(hi))))
        else:
            words.append((len(blocks), x))
    return [b for b in blocks if b['courses'] or b['rule'] != 'all'], words


CAL = 'Local General Education Pattern or California General Education Transfer Curriculum (Cal-GETC)'      # the words the college's other degree records hold
SAYS = re.compile(r'degree may be obtained by completion of the required program, and either \(a\) the Local General Education Pattern or \(b\) the California General Education Transfer Curriculum \(Cal-GETC\), plus sufficient '
                  r'electives for a total of at least 60 units\. See ARC graduation requirements\.')
SIXTY = "The section asks for 'sufficient electives for a total of at least 60 units' and prints no figure for general education."
NO_LIST = 'the state lists no course to compare'


def file(cn, L, pages, blocks, total, heading, state, notes, parser, careers=(), more=()):
    text, extra, says = ' '.join(L), {}, list(notes)
    if heading.startswith('A.'):
        assert SAYS.search(text), cn
        extra, says = dict(ge_pattern=CAL, electives_fill_degree=True), says + [SIXTY]
    assert all(c in text for c in careers), (cn, [c for c in careers if c not in text])
    TEXT[cn], WHERE[cn] = L, pages
    META[cn] = {'url': '%s#page=%d' % (PDF, pages[0]), 'run': RUN, 'retrieved': K.RETRIEVED[RUN], 'at': pages, 'pages': [{'url': '%s#page=%d' % (PDF, n), 'status': 200, 'sha256': SHA} for n in pages]}
    RECORD[cn] = K.settle(SLUG, cn, K.record(cn, K.program(heading, total, outcomes(L), careers, **extra), blocks, '', says), "not printed in the program's section")
    s = K.scored(SLUG, cn, RECORD[cn], L)
    STATE[cn] = state(s)
    PARSER[cn] = parser % sum(1 + len(c['alternatives']) for b in blocks for c in b['courses'])


def table(L, name='Degree Requirements'):
    return joined(L[L.index(name) + 1:L.index('Student Learning Outcomes')])


# ── Music, A.A. ──
cn, foot = '04543', {'A minimum of 4 units from the following: 41': 'A minimum of 4 units from the following: 4'}
L, pages = section(773, ('A.A. in Music',), 'Certificates of Achievement')
body = table(L)
end = max(i for i, x in enumerate(body) if TOTAL.match(x))
blocks, words = lists(cn, body[:end], 'Degree Requirements', foot)
WAYS = ['Guitarists/Pianists/Composers', 'Instrumentalists', 'Vocalists']
assert [w for _, w in words] == ['Subtotal Units: 26', WAYS[0], WAYS[0] + ' Units: 8', 'Total Units: 34', WAYS[1], WAYS[1] + ' Units: 8', 'Total Units: 34', WAYS[2], WAYS[2] + ' Units: 8'] and body[end] == 'Total Units: 34'
assert [n for n, w in words if w in WAYS] == [2, 3, 4] and len(blocks) == 5 and body[end + 1] == '1MUIVI 411 may be taken four times for credit.'
for b, w in zip(blocks[2:], WAYS):
    b['name'], b['option_group'] = '%s: %s' % (w, b['name']), 'Area of specialization'
file(cn, L, pages, blocks, (34, 34), 'A.A. in Music', lambda s: (85, 95, "the section's own heading is the state's title and award, 'A.A. in Music'; " + NO_LIST, ['no_state_course_list'], 'degree'), [
    "The first two lists come to 26 units, the page's own subtotal. A student then takes 8 units from one of three lists, for %s, %s or %s, and each way comes to 34." % tuple(w.lower() for w in WAYS),
    "Footnote 1, beside the 4 units of applied music: 'MUIVI 411 may be taken four times for credit.' The figure prints as '41', 4 and the footnote's mark."],
     "the program's own section, PDF pp.773-774; five lists, three of them a choice of one, %d course rows",
     careers=['music performance', 'education', 'composition', 'conducting', 'retail music industry', 'music publishing', 'music therapy'])

# ── Social Sciences, A.A., which the catalog calls Social Science ──
cn = '16714'
L, pages = section(923, ('A.A. in Social Science',), 'Social Science (SOCSC) Courses')
body = table(L)
end = body.index('Total Units: 18')
blocks, words = lists(cn, body[:end], 'Degree Requirements', {})
PICK = 'Select courses from at least 3 different disciplines.'
assert words == [(2, PICK)] and len(blocks) == 1
TWIN, TWINP = section(696, ('A.A. in Social Science',), 'A.A. in Society and the Individual')
twin, tw = lists(cn, joined(TWIN[TWIN.index('Degree Requirements') + 1:TWIN.index('Student Learning Outcomes')])[:-7], 'Degree Requirements', {})
assert TWINP == [696, 697, 698, 699] and twin == blocks and outcomes(TWIN) == outcomes(L)      # the catalog prints the degree twice, with the same courses and outcomes
file(cn, L, pages, blocks, (18, 18), 'A.A. in Social Science', lambda s: (75, 85, "the section's title is one letter short of the state's, 'A.A. in Social Science' for Social Sciences; the same award; it prints 128 of the 130 courses the state lists under the state's codes, "
     "and the other two, SOCI C1000 and SOCI C1000H, under the college's own numbers, SOC 300 and SOC 480", P.flags_of(cn, SLUG, RECORD[cn], s, close=True), 'degree'), [
    "Of the list the page says: '%s'" % PICK, "Where the page prints 'or' before a course, both courses are listed: each counts toward the 18 units."],
     "the program's own section, PDF pp.923-925 (as pp.696-699); one list, %d course rows")
assert K.lacks(SLUG, cn, RECORD[cn]) == (130, ['SOCIC1000', 'SOCIC1000H']) and not RECORD[cn]['missing_explained'] and {'SOC 300', 'SOC 480'} <= {c['code'] for c in blocks[0]['courses']}

# ── Cal-GETC, Certificate of Achievement: the section sends its reader to the pattern in the same catalog ──
AREA = [('1A. English Composition', 1, 3), ('1B. Critical Thinking and Composition', 1, 3), ('1C. Oral Communication', 1, 3), ('2. Mathematical Concepts and Quantitative Reasoning', 1, 3), ('3A. Arts', 1, 3), ('3B. Humanities', 1, 3),
        ('4. Behavioral and Social Sciences', 2, 6), ('5A. Physical Science', 1, None), ('5B. Biological Science', 1, None), ('5C. Associated Lab Component', 1, None), ('6. Ethnic Studies', 1, 3)]
FIRST, LAST = 'California General Education Transfer Curriculum', 'US History, Constitution, and American Ideals'
GETC = [x for x in PAGES[100] + PAGES[101] if not FOOT.match(x)]
assert GETC[:2] == [FIRST, 'Requirements'] and PAGES[102][0] == LAST and '2026-2027 Cal-GETC Requirements' in GETC
# each area's own row of the table: its label's lines, the last of them sharing its line with the first codes where the label is one line long
LABEL = {'1A. English Composition': ['1A. English Composition '], '1B. Critical Thinking and Composition': ['1B. Critical Thinking and', 'Composition'], '1C. Oral Communication': ['1C. Oral Communication '],
         '2. Mathematical Concepts and Quantitative Reasoning': ['2. Mathematical', 'Concepts and', 'Quantitative Reasoning'], '3A. Arts': ['3A. Arts'], '3B. Humanities': ['3B.', 'Humanities'],
         '4. Behavioral and Social Sciences': ['4.', 'Behavioral', 'and Social', 'Sciences'], '5A. Physical Science': ['5A.', 'Physical', 'Science'], '5B. Biological Science': ['5B.', 'Biological', 'Science'],
         '5C. Associated Lab Component': ['5C.', 'Associated', 'Lab', 'Component'], '6. Ethnic Studies': ['6. Ethnic Studies ']}


def getc(cn):
    """The blocks of the pattern: each area's own row of the table (its label's lines, then its codes); a subject printed once stands for the numbers after it. (blocks, how many former numbers it prints, the marks)"""
    at = []
    for name, _, _ in AREA:
        lab = LABEL[name]
        hit = [k for k in range(len(GETC)) if (GETC[k].startswith(lab[0]) and re.match(r'[A-Z]{2,6} ', GETC[k][len(lab[0]):]) if lab[0].endswith(' ') else GETC[k:k + len(lab)] == lab)]
        assert len(hit) == 1, (name, hit)
        at.append(hit[0])
    assert at == sorted(at)
    blocks, former, marks = [], 0, {'*': set(), '+': set()}
    for k, (name, n, u) in enumerate(AREA):
        lab, L = LABEL[name], GETC[at[k]:at[k + 1] if k + 1 < len(at) else len(GETC)]
        L = [L[0][len(lab[0]):]] + L[1:] if lab[0].endswith(' ') else L[len(lab):]
        stop = next((i for i, x in enumerate(L) if re.match(r'^(?:[2-6]\. [A-Z][a-z]|[*+] Courses)', x)), len(L))      # a footnote, or the next area's heading above its sentence
        run = ' '.join(L[:stop])
        former += len(re.findall(r'\((?:formerly )?[A-Z]+ \d+\)', run))
        run = re.sub(r' ?\((?:formerly )?[A-Z]+ \d+\)', '', run)
        rows, subject = [], None
        for x in [y.strip() for y in run.split(',') if y.strip()]:
            m = re.match(r'^(?:([A-Z]{2,6}) )?(C?\d{3,4}[A-Z]?)([*+])?$', x)
            assert m, (name, x)
            subject = m.group(1) or subject
            code = subject + ' ' + m.group(2)
            if m.group(3):
                marks[m.group(3)].add(code)
            rows.append(K.whole(K.course(cn, code)))
        assert len({c['code'] for c in rows}) == len(rows), name
        blocks.append(K.block(name, 'choose_courses', n, rows, (u, u) if u else None))
    return blocks, former, marks


cn = '44845'
SEC, SECP = section(701, ('California General Education Transfer', 'Curriculum (Cal-GETC) Certificate'), 'Interdisciplinary Studies (INDIS)')
SAME, SAMEP = section(608, ('California General Education Transfer', 'Curriculum (Cal-GETC) Certificate'), 'Honors Transfer Certificate')
assert SEC == SAME and SECP == [701] and SAMEP == [608, 609]      # the catalog prints the certificate twice, word for word
BLOCKS, FORMER, MARKS = getc(cn)
assert {'HIST 1002', 'HIST 1002H'} <= {c['code'] for c in BLOCKS[6]['courses']} and any(x.startswith('HIST C1002 ') for x in PAGES[924])
assert 'A minimum of 34 units from the following: 34' in SEC and 'Total Units: 34' in SEC
MARK = {'*': '* Courses may be used to satisfy only one Cal-GETC general education area.', '+': '+ Courses may be counted in both Cal-GETC general education areas.'}
assert all(x in GETC for x in MARK.values()) and ' '.join(GETC).count('at least one of the two courses must include a laboratory component from 5C.') == 1
file(cn, SEC, SECP, BLOCKS, (34, 34), 'California General Education Transfer Curriculum (Cal-GETC) Certificate', lambda s: (80, 95, "the section is headed 'California General Education Transfer Curriculum (Cal-GETC) Certificate', the state's title, "
     "Cal-GETC, with its name in full, under 'Certificates of Achievement'; it sends its reader to the pattern in the same catalog for the courses; " + NO_LIST, ['units_dont_add_up', 'no_state_course_list', 'course_added'], 'certificate'), [
    "This award is the Cal-GETC pattern itself, so each area is a block and ge_pattern is null. The section asks for 'a minimum of 34 units used to satisfy the Cal-GETC certification requirements' and sends its reader to 'the Cal-GETC pattern in "
    "the American River College (ARC) catalog', which stands on PDF pp.100 and 101. The catalog prints the section twice, word for word, on PDF pp.608-609 and p.701.",
    "The pattern prints three units for each group of Areas 1 and 3 and for Areas 2 and 6, and six for Area 4. It prints no figure for Area 5, so its three blocks state none.",
    "As printed, of Area 4: 'Choose two courses from different disciplines'. Of Area 5: 'at least one of the two courses must include a laboratory component from 5C.'",
    "The pattern prints no course's units. Beside %d entries it prints the former number (ENGL C1000, 'formerly ENGWR 300'). Two courses of Area 4 stand there as 'HIST 1002' and 'HIST 1002H'; elsewhere the catalog prints them as HIST C1002 and HIST C1002H." % FORMER,
    "It marks %d courses with a star, '%s', and %d with a plus sign, '%s'. Each is listed here in every area that prints it." % (len(MARKS['*']), MARK['*'][2:], len(MARKS['+']), MARK['+'][2:])],
     "the certificate's own section, PDF p.701 (as pp.608-609), and the Cal-GETC pattern on PDF pp.100-101: 11 groups, %d course entries")
TEXT[cn], WHERE[cn] = SEC + GETC, [701, 100, 101]
META[cn]['at'], META[cn]['pages'] = WHERE[cn], [{'url': '%s#page=%d' % (PDF, n), 'status': 200, 'sha256': SHA} for n in WHERE[cn]]


def scored(cn):
    return K.scored(SLUG, cn, RECORD[cn], TEXT[cn])


def raw(cn):
    return [x for n in WHERE[cn] for x in PAGES[n]]


if __name__ == '__main__':
    for cn in RECORD:
        K.show(cn, RECORD[cn], scored(cn))
        print('    ', STATE[cn], META[cn]['at'], len(TEXT[cn]), PARSER[cn], 'lacks', K.lacks(SLUG, cn, RECORD[cn])[1])
        print('      out:', RECORD[cn]['program']['outcomes'], RECORD[cn]['program']['careers'])
