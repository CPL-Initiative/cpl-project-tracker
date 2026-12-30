"""Fetch a reader run's log and split it into its plan pages: reads/<run>/<slug>_p<plan>_<n>.json (a PDF's pages apart).
usage: python3 -I split.py RUN"""
import json, os, re, subprocess, sys
W = '/tmp/claude-0/s/191517059510/scratchpad/missing23/'
SLUG = {'Coalinga College': 'coalinga', 'De Anza College': 'de_anza', 'Foothill College': 'foothill', 'Madera College': 'madera', 'Moreno Valley College': 'moreno_valley', 'American River College': 'american_river', 'Compton College': 'compton', 'Reedley College': 'reedley'}
run = sys.argv[1]
log = W + 'logs/run_%s.log' % run
if not os.path.exists(log) or os.path.getsize(log) < 1000:
    with open(log, 'w', encoding='utf-8') as fh:
        subprocess.run(['gh', 'run', 'view', run, '--repo', 'cpl-initiative/cpl-project-tracker', '--log'], stdout=fh, check=True)
L = []
for x in open(log, encoding='utf-8'):
    p = x.rstrip('\n').split('\t', 2)
    if len(p) == 3 and p[1] == 'Read':
        L.append(re.sub(r'^\ufeff?\d{4}-\d\d-\d\dT[\d:.]+Z ?', '', p[2]))
out = W + 'reads/%s' % run
os.makedirs(out, exist_ok=True)
pages, cur, college, plan = [], None, None, 0
for ln in L:
    m = re.match(r'college page read: (.*), (\d+) pages,', ln)
    if m:
        college, plan = m.group(1), plan + 1
    if ln.startswith('=== COLLEGE PAGE READ JSON BEGIN'):
        if cur: pages.append(cur)
        cur = None
        continue
    m = re.match(r'##### PAGE (\d+) · answers: (.*)$', ln)
    if m:
        if cur: pages.append(cur)
        cur = {'college': college, 'plan': plan, 'n': int(m.group(1)), 'answers': m.group(2), 'lines': []}
        continue
    if cur is not None:
        cur['lines'].append(ln)
if cur: pages.append(cur)
for p in pages:
    for k in ('url', 'final_url', 'status', 'access', 'sha256', 'title', 'h1', 'kind', 'chars'):
        for ln in p['lines'][:25]:
            if ln.startswith(k + ': '):
                p[k] = ln[len(k) + 2:]
                break
    if p.get('kind') == 'pdf':
        pp, c = {}, None
        for ln in p['lines']:
            m = re.match(r'\[pdf page (\d+)\]$', ln)
            if m:
                c = int(m.group(1)); pp[c] = []
                continue
            if c: pp[c].append(ln)
        p['pdf'] = pp
    fn = os.path.join(out, '%s_p%d_%03d.json' % (SLUG.get(p['college'], 'x'), p['plan'], p['n']))
    json.dump(p, open(fn, 'w', encoding='utf-8'), ensure_ascii=False)
    print(os.path.basename(fn), p.get('status'), p.get('access'), p.get('kind'), p.get('sha256'), p.get('chars'), '|', p.get('url'),
          '| lines', len(p['lines']), '| pdf pages', len(p.get('pdf') or {}))
