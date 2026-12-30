"""tests/fixtures/missing_records_s880y_pages.json: the printed lines each record of the batch was read from.
Every line of an entry must stand in the runs' own files for the pages META names, blanks aside."""
import importlib, json, re
import common as K
from stage import done, GROUP
ROUND = 's880y'
OUT = K.REPO + 'tests/fixtures/missing_records_%s_pages.json' % ROUND
P, ASIDE, sizes = {}, {}, {}
squeezed = lambda x: re.sub(r'[\s\u200b]+', '', x)


def printed(M, slug, cn):
    """All the reader printed for the pages this program's record names, in one string with no blank in it: the runs' own files, before any module cut or joined a line."""
    out = []
    for run in M.META[cn]['run'].split(', '):
        got = K.load(run, slug)
        for at in M.META[cn]['at']:
            if isinstance(at, str):
                out += got[at]['lines'] if at in got else []
            else:
                p = got.get(M.PDFURL) or {'pdf': {str(at): []}}      # the run that did not open the PDF
                out += p.get('pdf', {}).get(str(at), []) + ([] if p.get('pdf') else p['lines'])
    fold = getattr(M, 'fold', lambda x: x)
    return '\n'.join(squeezed(fold(K.clean(x))) for x in out) + '\n' + squeezed(fold('\n'.join(K.clean(x) for x in out)))


for slug, name in done():
    M = importlib.import_module(name)
    for cn in sorted(M.RECORD):
        m, raw = M.META[cn], printed(M, slug, cn)
        lost = [x for x in M.TEXT[cn] if squeezed(x) not in raw]
        assert not lost, (cn, lost[:3])
        held = cn in getattr(M, 'HELD', ())
        src = json.load(open('%skb/program_requirements_college/%s/%s/%s.json' % (K.REPO, slug, 'held_for_person' if held else 'records', cn)))['source_url']
        assert m['pages'][0]['url'] == src, (cn, src)
        (ASIDE if held else P)[cn] = {'slug': slug, 'run': m['run'], 'pages': [{'url': x['url'], 'sha256': x['sha256']} for x in m['pages']], 'lines': M.TEXT[cn]}
        if held:
            continue
        r = M.RECORD[cn]
        for k, n in (('courses', sum(1 + len(c['alternatives']) for b in r['blocks'] for c in b['courses'])), ('outcomes', len(r['program']['outcomes'])),
                     ('careers', len(r['program']['careers']))):
            sizes[k] = sizes.get(k, 0) + n
d = {'_what': "The lines the page reader printed for each program of kb/program_requirements_college/hand_filed_20261230_missing_23.json "
              "(run names the reader's runs of 2026-12-30 UTC; sha256 is the page's own). Each entry keeps its program's section of the page and "
              "nothing else.",
     'programs': P}
assert not ASIDE
s = json.dumps(d, ensure_ascii=False, indent=1) + '\n'
bad = re.findall(r'\S+@\S+', s) + re.findall(r'\(?\d{3}\)?[ .-]\d{3}[.-]\d{4}', s)
assert not bad, bad[:4]
open(OUT, 'w', encoding='utf-8').write(s)
print(len(s), 'chars', s.count('\n'), 'lines', len(P), 'programs', sizes)
