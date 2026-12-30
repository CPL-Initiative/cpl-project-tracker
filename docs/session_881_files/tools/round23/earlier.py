# Every earlier finding on file for the 43 programs of the round: the round files, the wrong-page files, the sources and captures.
import csv, glob, json, os, sys
R = '/tmp/claude-0/s/191517059510/scratchpad/elumen2'
L = '/tmp/claude-0/s/191517059510/scratchpad/missing23/live_list.tsv'
SLUG = {'Coalinga College': 'coalinga', 'De Anza College': 'de_anza', 'Foothill College': 'foothill', 'Madera College': 'madera', 'Moreno Valley College': 'moreno_valley', 'American River College': 'american_river', 'Compton College': 'compton', 'Reedley College': 'reedley'}
rows = list(csv.DictReader(open(L, encoding='utf-8'), delimiter='\t'))
files = sorted(glob.glob(R + '/kb/reference/programs/*.json')) + sorted(glob.glob(R + '/kb/reference/*.json')) + sorted(glob.glob(R + '/kb/college_reads/blocked_catalog*.json')) + sorted(glob.glob(R + '/kb/status/*.json'))
data = {}
for f in files:
    try:
        d = json.load(open(f, encoding='utf-8'))
    except Exception:
        continue
    data[f] = d
def walk(o, path=''):
    if isinstance(o, dict):
        yield path, o
        for k, v in o.items():
            yield from walk(v, path + '/' + str(k))
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from walk(v, path + '[%d]' % i)
idx = {}
for f, d in data.items():
    for p, o in walk(d):
        cn = o.get('cn') or o.get('control_number') or o.get('control') or o.get('id')
        if cn is not None and str(cn).strip().zfill(5) in {r['control_number'] for r in rows}:
            idx.setdefault(str(cn).strip().zfill(5), []).append((f, p, o))
for r in rows:
    print('=' * 10, r['college'], r['control_number'], r['title'], '|', r['award'])
    for f, p, o in idx.get(r['control_number'], []):
        t = json.dumps(o, ensure_ascii=False)
        col = o.get('college') or o.get('slug') or ''
        if col and not (SLUG[r['college']] in str(col) or r['college'].lower() in str(col).lower() or r['college'].split(' College')[0].lower() in str(col).lower()):
            continue
        print('  *', os.path.relpath(f, R), p, t[:900])
