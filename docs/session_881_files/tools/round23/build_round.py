"""Write kb/reference/programs/catalog_check_round_s880y_2026-12-30.json: one verdict for each program of the colleges done so far."""
import collections, importlib, json, os, re
import common as K
import _program_confidence_bar as B
GROUP = '23'
ROUND = 's880y'
OUT = K.REPO + 'kb/reference/programs/catalog_check_round_%s_2026-12-30.json' % ROUND
norm = K.norm
SHORT = (('Certificate of Achievement', 'Certificate of Achievement'), ('A.A- T', 'A.A.-T'), ('A.S. T', 'A.S.-T'),
         ('A.A.', 'A.A. Degree'), ('A.S.', 'A.S. Degree'), ('Noncredit', 'Noncredit program'))
BATCH = 'hand_filed_20261230_missing_' + GROUP
MODULES = (('coalinga', 'coal_rows', 'coal_college'), ('de_anza', 'dean_rows', 'dean_college'), ('foothill', 'foot_rows', 'foot_college'), ('madera', 'made_rows', 'made_college'), ('moreno_valley', 'mova_rows', 'mova_college'), ('american_river', 'amri_rows', 'amri_college'), ('compton', 'comp_rows', 'comp_college'), ('reedley', 'reed_rows', 'reed_college'))
DONE = [(s, importlib.import_module(r), importlib.import_module(c)) for s, r, c in MODULES if os.path.exists(K.W + 'work/%s.py' % c)]


def rec(slug, cn):
    return json.load(open(K.REPO + 'kb/program_requirements_college/%s/records/%s.json' % (slug, cn)))


def short(award):
    return next((v for k, v in SHORT if (award or '').startswith(k)), award or 'award not stated')


def named(slug, cn, page=None):
    """One other program, by its own record: its number, title, award and where it prints."""
    d = rec(slug, cn)
    assert d.get('record'), (slug, cn)
    e = {'cn': cn, 'title': ' '.join(d['title'].split()), 'award': short(d['award'])}
    e.update({'page': page} if page else {'url': d['source_url']})
    return e


def state(t):
    if not t['courses']:
        return None
    if not all(re.search(r'\d', c[0]) for c in t['courses']):       # San Jose City: the file cuts a code to a part of its subject's name, so its rows are counted
        return {'listed': len(t['courses']), 'active': sum(c[1] == 'Active' for c in t['courses'])}
    listed, active = {norm(c[0]) for c in t['courses']}, {norm(c[0]) for c in t['courses'] if c[1] == 'Active'}
    return {'listed': len(listed), 'active': len(active)}


def filed(slug, cn):
    return {'batch': BATCH, 'file': 'kb/program_requirements_college/%s/records/%s.json' % (slug, cn),
            'confidence': rec(slug, cn)['hand_filed']['confidence']}


def row(slug, cn, r):
    t = K.TABLE[(slug, cn)]
    f = filed(slug, cn) if r['answer'] == 'a' and not r.get('held') and not r.get('kept') else None
    out = {'college': K.NAME[slug], 'slug': slug, 'cn': cn, 'title': t['title'], 'award': t['award'] or '', 'answer': r['answer'], 'verdict': r['verdict'],
           'recommendation': r['letter']}
    flag, bar = {'EXACT': (None, None), 'CLOSE': (B.CLOSE_MATCH, 40), 'RETIRED': (B.RETIRED_CAL_GETC, 0)}.get(r['verdict'], (None, None))
    if r['verdict'] == 'NOT LISTED' and r['letter']:
        flag, bar = B.NOT_IN_CATALOG[r['letter']]
    out['flag'] = flag
    if bar is not None:
        out['bar'] = bar
    out.update({'confidence': f['confidence'] if r['verdict'] == 'CLOSE' else r['confidence'], 'catalog_year': '2026-2027', 'pages': r['pages'], 'url': r['url'],
                'evidence': r['evidence'], 'state_courses': state(t), 'read_on': '2026-12-30', 'reader': 'missing-records worker (S880)', 'run': r['run']})
    for k in ('catalog_title', 'catalog_heading', 'our_title', 'counted_by', 'why', 'found_page_empty'):
        if r.get(k):
            out[k] = r[k]
    if f:
        out['record'] = f
    for k in ('held', 'kept'):
        if r.get(k):
            out[k] = r[k]
    where = r.get('where') or {}      # {cn: PDF page}, for a catalog that is one PDF
    if r.get('under'):
        out['printed_under'] = [named(slug, u, where.get(u)) for u in r['under']]
    if r.get('near'):
        out['nearest'] = dict(named(slug, r['near'][0], where.get(r['near'][0])),
                              **({'shared_courses': r['near'][1], 'listed_courses': state(t)['listed']} if r['near'][1] is not None else {}))
    return out


def totals(rs):
    count = collections.Counter
    return {'programs': len(rs), 'answers': dict(sorted(count(r['answer'] for r in rs).items())),
            'verdicts': dict(sorted(count(r['verdict'] for r in rs).items())),
            'letters': dict(sorted(count(r['recommendation'] or 'none' for r in rs).items())),
            'records_filed': sum(1 for r in rs if r.get('record')), 'held_by_ruling': sum(1 for r in rs if r.get('held')),
            'found_page_empty': sum(1 for r in rs if r.get('found_page_empty'))}


rows = [row(s, cn, m.ROWS[cn]) for s, m, _ in DONE for cn in sorted(m.ROWS)]
several = lambda xs: xs[0] if len(xs) == 1 else ', '.join(xs[:-1]) + ' and ' + xs[-1]
names = ['%s (%d)' % (K.NAME[s], len(m.ROWS)) for s, m, _ in DONE]
unread = [r for r in rows if r['answer'] == 'd']
has = lambda **k: any(all(r.get(a) == b for a, b in k.items()) for r in rows)
kept = sum(1 for r in rows if r['verdict'] == 'NOT LISTED' and r['recommendation'] == 'R')
NUM = {1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight'}
D = {
    'round': 'catalog-check-%s-2026-12-30' % ROUND, 'session': 'S880',
    'ruling': json.load(open(K.REPO + 'kb/reference/programs/catalog_check_round_s880_2026-12-28.json'))['ruling'],
    'what': "One verdict for each active COCI program of %s that held no catalog record on 2026-12-30 (the database's list, read at 03:32 UTC), from "
            "%s 2026-2027 catalog.%s" % (several(names), "each college's" if len(names) > 1 else "the college's", ''.join(
                " One more stood on that list, %s's %s, and is not repeated here: %s, which emptied its record after the list was read, already answers for it." % (K.NAME[s], cn, f)
                for s, m, _ in DONE for cn, f in getattr(m, 'ELSEWHERE', {}).items())),
    'answers': {
        'a': 'Printed in the current catalog: its record is filed.' + (' The loader leaves %s out: held or kept names its file, its rule and the tracked row.' % several(
            ["%s's %s" % (r['college'].replace(' College', ''), r['cn']) for r in rows if r.get('held') or r.get('kept')]) if any(r.get('held') or r.get('kept') for r in rows) else ''),
        'b': 'Printed under another control number that holds a record (printed_under names it).' + ('' if has(answer='b') else ' No program here.'),
        'c': "Not in the college's current catalog.",
        'd': 'Could not be read (why says what stood in the way).' + ('' if unread else ' No program here.')},
    'letters': {
        'A': "Likely discontinued: the college itself removed, archived, deleted or suspended the program, or its 2025-26 catalog printed it and this catalog prints no requirements for it "
             "(likely_discontinued); set aside.",
        'D': 'Not in catalog: active in COCI, printed nowhere as a program (coci_only_not_in_catalog), or printed under another number that holds a record; set aside.',
        'E': 'Duplicate in COCI: another listing of a program that prints under another number and holds its record '
             '(duplicate_in_coci); set aside.',
        'R': "Printed under a new title: its record is filed as a close match (probable_rename_verify until it loads)." + (
             " Or one of the %s Sam's ruling of 2026-12-16 keeps as a probable rename, in the count until a person checks it." % NUM[kept] if kept else ''),
        'none': "Printed under its own title%s." % (", or named by the college's own gap file, which counts it (counted_by)" if any(r.get('counted_by') for r in rows) else '')},
    'rule': "kb/_program_confidence_bar.py reads this file first, so its answer stands over an earlier round's for the same program: "
            "not_in_catalog_round() takes the letters, catalog_checks() the verdicts. A program printed under its own title carries no "
            "letter; its number is in set_aside_catalog_prints_s811.json where an earlier round had set it aside. Every COCI status "
            "stays as it is. Undo: revert the commit that added this file.",
    'confidence_rule': "95: two readings agree (the catalog's list names no such program and its words print together on no page read, or the program prints under its own title). "
                       "90: the list names none, and the words print as something else or under another number. 85: the title still prints as a program's name, and no page read prints "
                       "its requirements. A close match takes its record's confidence.",
    'state_courses': "The courses the state's Program Course File lists for the program and how many of them are active "
                     "(kb/reference/coci_program_course_file.csv.gz); null where it lists none.",
    'when_loaded': ' '.join(c.WHEN for _, _, c in DONE),
    'colleges': {K.NAME[s]: dict({'slug': s, 'programs': len(m.ROWS)}, **c.COLLEGE) for s, m, c in DONE},
    'reads': [x for _, _, c in DONE for x in c.READS],
    'totals': dict(totals(rows), colleges={K.NAME[s]: totals([r for r in rows if r['slug'] == s]) for s, _, _ in DONE}),
    'programs': rows}
if __name__ == '__main__':
    with open(OUT, 'w', encoding='utf-8') as fh:
        json.dump(D, fh, ensure_ascii=False, indent=1)
        fh.write('\n')
    print(json.dumps(D['totals'], ensure_ascii=False))
    print(sorted(collections.Counter((r['slug'], r['answer'], r['verdict'], r['recommendation'] or '-', r['confidence']) for r in rows).items()))
    print('kept as a rename:', [r['cn'] for r in rows if r['verdict'] == 'NOT LISTED' and r['recommendation'] == 'R'])
