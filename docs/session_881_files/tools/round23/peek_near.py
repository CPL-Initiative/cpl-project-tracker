import json, glob
import common as K
D = K.REPO + 'kb/program_requirements_college/madera/records/'
for cn in ('45913', '46525'):
    want = {K.bare(c[0]) for c in K.TABLE[('madera', cn)]['courses']}
    print(cn, K.title('madera', cn), sorted(want))
    out = []
    for f in glob.glob(D + '*.json'):
        d = json.load(open(f)); r = d.get('record')
        if not r: continue
        have = {K.bare(e['code']) for b in r['blocks'] for c in b['courses'] for e in [c] + (c.get('alternatives') or [])}
        out.append((len(want & have), len(have), d['control_number'], d['title'], d['award'][:40], d['source_url'][-40:], sorted(want - have)))
    for o in sorted(out, reverse=True)[:5]: print('   ', o)
P = K.load(K.RUN6, 'madera')
for u, p in P.items():
    print(u, len(p['lines']), [x for x in p['lines'] if 'Major #' in x or 'Certificate' in x or 'final_url' in x][:20])
Q = K.load(K.RUN5, 'madera')
for u, p in Q.items():
    print(u, len(p['lines']), [x for x in p['lines'] if 'Major #' in x or 'final_url' in x][:12])
