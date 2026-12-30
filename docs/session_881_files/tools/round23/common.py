"""What every college's module of this run shares: the 37 programs, the state's course lists, a record's parts and the scorer."""
import csv, gzip, json, os, re, sys
W = '/tmp/claude-0/s/191517059510/scratchpad/missing23/'
REPO = '/tmp/claude-0/s/191517059510/scratchpad/elumen2/'
if REPO + 'kb' not in sys.path:
    sys.path.insert(0, REPO + 'kb')
import _program_requirements_score as S
import _program_requirements_reconcile as R
import _course_id_route as CI
import _program_piles_s714_ccsf as LIVE
RUN1 = '52757046079'      # the page reader's runs, filled as each ends
RUN2 = '52757309657'
RUN3 = '52758757195'
RUN4 = '52759854104'
RUN5 = '52762960283'
RUN6 = '52764330264'
RUN7 = '52774905934'
RUN8 = '52775349198'
RUN9 = '52775814397'
RUN10 = '52776291909'
RETRIEVED = {'52757046079': '2026-12-30 13:12 to 13:19 UTC', '52757309657': '2026-12-30 13:19 to 13:26 UTC', '52758757195': '2026-12-30 13:27 to 13:34 UTC', '52759854104': '2026-12-30 13:34 to 13:40 UTC', '52762960283': '2026-12-30 13:46 to 13:52 UTC', '52764330264': '2026-12-30 13:55 to 13:58 UTC', '52774905934': '2026-12-30 14:55 to 14:57 UTC', '52775349198': '2026-12-30 14:58 to 15:00 UTC', '52775814397': '2026-12-30 15:00 to 15:02 UTC', '52776291909': '2026-12-30 15:03 to 15:06 UTC'}
TABLE = {(t['slug'], t['cn']): t for t in json.load(open(W + 'work/table.json'))}
NAME = {t['slug']: t['college'] for t in TABLE.values()}
norm = lambda c: re.sub(r'[^A-Z0-9]', '', (c or '').upper())
num = lambda x: None if x is None else int(float(x)) if float(x) == int(float(x)) else float(x)
none = lambda: {'min': None, 'max': None}
span = lambda t: {'min': t[0], 'max': t[1]} if t else none()
WANT = {cn for _, cn in TABLE}
ORDER = {}      # {control number: the state's codes, in the file's own order}
with gzip.open(REPO + 'kb/reference/coci_program_course_file.csv.gz', 'rt', encoding='utf-8-sig', newline='') as fh:
    for r in csv.DictReader(fh):
        if r['ProgramControlNumber'].strip() in WANT:
            ORDER.setdefault(r['ProgramControlNumber'].strip(), []).append(r['CrsId'].strip())


def title(slug, cn):
    return ' '.join(TABLE[(slug, cn)]['title'].split())


def have(cn, slug=None):
    """The state's codes for a program, squeezed; with the college's own aliases of a renumbered prefix or a common number."""
    return {norm(c) for c in ORDER.get(cn, [])}


def course(cn, code, lo=None, hi=None, aliases=None):
    """One course as the record holds it; catalog_addition says the state's list does not name it."""
    got = have(cn)
    known = norm(code) in got or any(norm(a) in got for a in (aliases or {}).get(norm(code), ()))
    return {'code': code, 'units': num(lo), 'units_max': num(hi), 'catalog_addition': not known}


def whole(c, alts=()):
    """A course of a list, with the courses that stand for it."""
    return {'code': c['code'], 'units': c['units'], 'units_max': c['units_max'], 'alternatives': list(alts), 'catalog_addition': c['catalog_addition']}


def block(name, rule, minimum, rows, stated=None, group=None):
    return {'name': name, 'rule': rule, 'minimum': minimum, 'option_group': group, 'stated': span(stated), 'courses': rows}


def program(heading, total, outcomes=(), careers=(), measure='units', **more):
    d = {'section_heading': heading, 'measure': measure, 'total_units': span(total), 'open_elective_units': None,
         'degree_elective_units': none(), 'ge_pattern': None, 'degree_total': none(), 'ge_units': none(),
         'electives_fill_degree': False, 'outcomes': list(outcomes), 'careers': list(careers)}
    for k, v in more.items():
        assert k in d, k
        d[k] = v
    return d


def record(cn, prog, blocks, why, notes=()):
    """The whole record; why says of the state's courses the page does not print."""
    placed = {norm(e['code']) for b in blocks for c in b['courses'] for e in [c] + c['alternatives']}
    missing = [{'code': c, 'why': why} for c in ORDER.get(cn, []) if norm(c) not in placed]
    return {'program': prog, 'blocks': blocks, 'course_outcomes': [], 'missing_explained': missing, 'notes': list(notes)}


def listed(slug, cn):
    """The state's list for a program: the rows the live table holds (active courses, each under its full code), or, where it holds none, the file's own
    rows, inactive ones included."""
    return LIVE.closed_list(NAME[slug], cn) or [{'code': c, 'units': None} for c in ORDER.get(cn, [])]


def aliases(slug):
    return R.prefix_aliases(NAME[slug], year='2026-2027')


def scored(slug, cn, rec, text):
    return S.score(rec, listed(slug, cn), '\n'.join(text), TABLE[(slug, cn)]['award'], aliases(slug), R.packed_codes(NAME[slug]))


def settle(slug, cn, rec, why='', whys=None):
    """catalog_addition and missing_explained as the scorer itself matches the record's codes to the state's list."""
    rows = listed(slug, cn)
    want = {S.norm_code(c['code']): c.get('units') for c in rows}
    again = S.with_prefix_aliases(S.with_course_ids(json.loads(json.dumps(rec)), want, CI.listed_ids(rows), aliases(slug)), want, aliases(slug))
    got = set()
    for (_, e, _), (_, f, _) in zip(S.placed_codes(rec), S.placed_codes(again)):
        k = S.listed_key(f['code'], want, R.packed_codes(NAME[slug]))
        e['catalog_addition'] = k not in want
        got.add(k)
    seen, out = set(), []
    for c in rows:
        k = S.norm_code(c['code'])
        if k not in got and k not in seen:
            seen.add(k)
            out.append({'code': c['code'], 'why': (whys or {}).get(c['code'], why)})
    rec['missing_explained'] = out
    return rec


def load(run, slug):
    """{url: page} of one run's reads of a college."""
    out, d = {}, W + 'reads/%s/' % run
    for f in sorted(os.listdir(d)):
        if f.startswith(slug + '_p'):
            p = json.load(open(d + f, encoding='utf-8'))
            out[p['url']] = p
    return out


def clean(x):
    """A printed line with its odd spaces plain."""
    return x.replace('\xa0', ' ').replace('\u200b', '').replace('\u2009', ' ').rstrip(' ')


def show(cn, rec, s):
    a = s['arithmetic']
    print(cn, '|', rec['program']['section_heading'], '| pass', s['pass'], a['status'], a.get('computed'), a.get('stated'), a.get('why'),
          '| cov', s['coverage'].get('placed'), s['coverage'].get('listed'), s['coverage'].get('missing'), '| inv', s['invented'].get('codes', [])[:12],
          '| rep', s['repeated'].get('codes'), '| out', len(rec['program']['outcomes']), s['outcomes'].get('pass'), '| car', len(rec['program']['careers']))
    for b in rec['blocks']:
        print('     ', b['name'][:90], '|', b['rule'], b['minimum'], b['stated']['min'], b['stated']['max'], b['option_group'], len(b['courses']),
              [(c['code'], c['units'], c['units_max'], [x['code'] for x in c['alternatives']], '+' if c['catalog_addition'] else '') for c in b['courses']][:14])


def plain(x):
    """A line's words alone, small: no mark, no doubled space."""
    x = x.replace('’', "'").replace('‘', "'").replace('‛', "'").replace('\xa0', ' ').replace('&amp;', '&')
    return ' '.join(re.sub(r"[^a-z0-9&'áéíóúñü]+", ' ', x.lower()).split())


def phrase(words, pages, own=None):
    """[(page url, line)] of every line that prints the words side by side, over all the lines the reader printed."""
    w = ' ' + plain(words) + ' '
    return [(u, x) for u, p in pages.items() for x in (own(p) if own else p['lines']) if w in ' ' + plain(x) + ' ']


bare = lambda c: re.sub(r'(?<=[A-Z])0+(?=\d)', '', norm(c))      # a course code without its spaces and leading zeros


def lacks(slug, cn, rec):
    """(how many courses the state lists, active or not, and the ones the record's page does not print, in the state's order)."""
    printed = {bare(e['code']) for b in rec['blocks'] for c in b['courses'] for e in [c] + c['alternatives']}
    seen = {}
    for c in TABLE[(slug, cn)]['courses']:
        seen.setdefault(bare(c[0]), c[0])
    return len(seen), [v for k, v in seen.items() if k not in printed]


def spaced(code):
    """A squeezed code of the state's file with the space a reader expects: HSW001 is HSW 001, COMMC1004 is COMM C1004."""
    m = re.fullmatch(r'([A-Z]+?)[ -]*(C\d{4}[A-Z]*|\d.*)', code.strip().upper())
    return '%s %s' % m.groups() if m else code.strip()


def said(codes):
    """'A, B and C'."""
    codes = [spaced(c) for c in codes]
    return codes[0] if len(codes) == 1 else ' and '.join([', '.join(codes[:-1]), codes[-1]])
