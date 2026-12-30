"""De Anza College: 5 records, each from its own public page of the college's 2026-2027 catalog (eLumen). The Cal-GETC certificate's page prints its award, its 45 quarter units and its outcomes, and no course."""
import re
import common as K
import _program_requirements_college as C
SLUG = 'de_anza'
SITE = 'https://deanza.elumenapp.com/catalog/2026-2027/'
API = 'https://api-prod.elumenapp.com/catalog/sites/publish/content/2026-2027,%s?tenant=deanza.elumenapp.com'
MODEL = "none (deterministic parse of the 2026-2027 catalog's program pages, staged 2026-12-30; not an extraction run)"
PAGES, RUN_OF = {}, {}
for run in (K.RUN1, K.RUN3):
    for u, d in K.load(run, SLUG).items():
        PAGES[u], RUN_OF[u] = d, run
PG = lambda u: {'url': u, 'status': int(PAGES[u]['status']), 'sha256': PAGES[u]['sha256']}
RECORD, TEXT, META, STATE, PARSER = {}, {}, {}, {}, {}
AFTER_ALL = {'45279'}      # the round of November 28 had marked it as letter B, not in the current catalog
COURSE = re.compile(r'([A-Z]{2,5} C?\d{1,4}[A-Z]?) (.+?) (\d+(?:\.\d)?)')
HEAD = re.compile(r'(Required Core.*?): \((\d+(?:\.\d)?) Units\)')
OPEN = 'Upon completion, students will be able to'


def lines(url):
    """The page's own lines, each clean, the blank ones left out."""
    L = PAGES[url]['lines']
    return [x for x in (' '.join(K.clean(y).split()) for y in L[next(i for i, x in enumerate(L) if x.startswith("--- the capture's text")) + 1:]) if x and x != '(blank)']


def main(slug):
    """(the page's address, the lines of the program: from its award or title to its total)."""
    url = SITE + 'program/' + slug
    L = lines(url)
    a = next(i for i, x in enumerate(L) if x == 'Go Back Print')
    assert L[a - 1] == '2026-2027 De Anza College Catalog' and L[-1].startswith('Total Required: '), (L[a - 1], L[-1])
    return url, L[a + 1:]


def file(cn, slug, award, says, more=()):
    url, T = main(slug)
    title = K.title(SLUG, cn)
    assert sorted(T[:2]) == sorted([title, award]) or cn == '45279', T[:2]
    total = K.num(re.fullmatch(r'Total Required: (\d+(?:\.\d)?) Units', T[-1]).group(1))
    i = T.index(OPEN) + 1
    outcomes = T[i:next(j for j in range(i, len(T)) if T[j].startswith((award.split(' (')[0] + ' Requirements', 'Program Requirements')))]
    blocks, R = [], T[len(T) - 1 - T[::-1].index('Program Requirements') + 1:-1]
    for x in R:
        h, c = HEAD.fullmatch(x), COURSE.fullmatch(x)
        if h:
            blocks.append(K.block(h.group(1), 'all', None, [], (K.num(h.group(2)),) * 2))
        elif c and blocks:
            blocks[-1]['courses'].append(K.whole(K.course(cn, c.group(1), c.group(3))))
        else:
            assert x in ('Course Title Units', 'Units') or x.startswith(('IMPORTANT NOTE: ', 'This is an evening, in-service program', 'See Cal-GETC pattern', 'Note: This is an exception')), x
    return url, T, title, total, outcomes, blocks


def done(cn, url, T, prog, blocks, notes, conf, why, flags, extra=(), gone="not printed on the program's page"):
    RECORD[cn] = K.settle(SLUG, cn, K.record(cn, prog, blocks, '', notes), gone)
    urls = [url] + list(extra)
    TEXT[cn] = T + [x for u in extra for x in lines(u) if x.startswith('Cal-GETC requirements for the 2026-2027 catalog year ')]
    META[cn] = {'url': url, 'run': ', '.join(sorted({RUN_OF[u] for u in urls})), 'retrieved': K.RETRIEVED[RUN_OF[url]], 'at': urls, 'pages': [PG(u) for u in urls]}
    n = sum(len(b['courses']) for b in blocks)
    PARSER[cn] = "the program's own page: %d list%s, %d course rows, %d outcomes" % (len(blocks), '' if len(blocks) == 1 else 's', n, len(prog['outcomes']))
    STATE[cn] = (conf, 95, why, flags, C.shape_of(K.TABLE[(SLUG, cn)]['award']))


LONG, SHORT = 'Certificate of Achievement-Advanced (COA-A)', 'Certificate of Achievement (COA)'
QUARTER = 'The units are quarter units.'
for cn, slug, award, n in (('10131', 'insurance-and-coding-fall-2022', SHORT, 12), ('23075', 'automotive-chassis-technology-fall-2025', LONG, 8), ('30957', 'advanced-engine-performance-technology-fall-2022', SHORT, 4),
                           ('39306', 'mandarin-translation-and-interpretation-fall-2025', LONG, 8)):
    url, T, title, total, outcomes, blocks = file(cn, slug, award, '')
    assert sum(len(b['courses']) for b in blocks) == n and sum(c['units'] for b in blocks for c in b['courses']) == total == sum(b['stated']['min'] for b in blocks), (cn, total, [len(b['courses']) for b in blocks])
    careers, notes = [], [QUARTER, "The page's award is '%s'." % award]
    if cn == '39306':
        careers = re.search(r'The potential careers students may enter upon completion include (.+?)\.$', next(x for x in T if 'The potential careers' in x)).group(1).split('; ')
        assert len(careers) == 10
        notes.append("The page's first list, 'Required Core - Certificate of Achievement', is the whole of the shorter certificate of the same title (39305).")
    t = K.TABLE[(SLUG, cn)]
    prog = K.program(title, (total, total), outcomes, careers)
    listed, gone = K.lacks(SLUG, cn, {'blocks': blocks})
    why = "the page's own heading is '%s', with the award '%s'; %s" % (title, award, 'the state lists no course to compare' if not t['courses'] else 'the page prints all %d courses the state lists' % listed)
    assert not gone
    done(cn, url, T, prog, blocks, notes, 85 if not t['courses'] else 90, why, [] if t['courses'] else ['no_state_course_list'])

# ── the Cal-GETC certificate: its award, its total and its outcomes, and a sentence that sends the reader to the college's site for the courses ──
cn = '45279'
url, T, title, total, outcomes, blocks = file(cn, 'cal-getc-fall-2026', LONG, '')
SENDS, WAY = 'See Cal-GETC pattern found at deanza.edu/articulation/ge-requirements.', SITE + 'cal-getc-requirements'
KEEPS = next(x for x in lines(WAY) if x.startswith('Cal-GETC requirements for the 2026-2027 catalog year '))
assert T[:2] == ['Cal-GETC', LONG] and total == 45 and not blocks and T[-3] == SENDS and len(outcomes) == 5 and 'are maintained by the Articulation and Transfer Services office' in KEEPS
assert 'students must complete a minimum of 45 quarter units distributed among the six areas outlined below' in ' '.join(T)
done(cn, url, T, K.program('Cal-GETC', (45, 45), outcomes), [K.block('Program Requirements ' + SENDS, 'choose_units', 45, [], (45, 45))], [
    'This award is the Cal-GETC pattern itself, so ge_pattern is null. The units are quarter units.',
    "The page prints no course. It says '%s', and the catalog's own page of the pattern says '%s' The college's site answers the page reader with a refusal, so that list was not read." % (SENDS, KEEPS),
    "The page's text speaks of 'the six areas outlined below' and prints none of them."], 60,
     "exact title and award ('Cal-GETC', '%s'); the page prints no course, so none of the %d courses the state lists could be compared" % (LONG, len({c[0] for c in K.TABLE[(SLUG, cn)]['courses']})),
     ['current_catalog_prints_totals_only', 'courses_not_read'], [WAY], "the catalog prints no course of the pattern and sends the reader to the college's own site, which was not read")


def scored(cn):
    return K.scored(SLUG, cn, RECORD[cn], TEXT[cn])


def raw(cn):
    return [x for u in META[cn]['at'] for x in lines(u)]


if __name__ == '__main__':
    for cn in RECORD:
        K.show(cn, RECORD[cn], scored(cn))
        print('    ', STATE[cn], META[cn]['at'], len(TEXT[cn]), PARSER[cn], 'missing', [m['code'] for m in RECORD[cn]['missing_explained']][:5], RECORD[cn]['program']['careers'][:3], RECORD[cn]['program']['outcomes'][:2])
