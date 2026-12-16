import json,re,sys
ARGS=sys.argv[1:]
exec(open('/workspace/programs/inventory_only_setaside_20261215/decide.py').read().split("out=[]")[0])
dec=json.load(open(O+'decide.json'))
for x in dec:
    if x['slug'] not in ARGS or x['cat']!='SET_ASIDE?': continue
    S={t for t in norm_core(x['title']) if len(t)>3}
    if not S: continue
    best=[]
    seen=set()
    for (s,nc),L in cat.items():
        if s!=x['slug']: continue
        for ec,e in L:
            k=(e['title'][:50],e['award'][:20])
            if k in seen or e['src'].startswith('index:full'): continue
            T={t for t in nc if len(t)>3}
            if S&T:
                sc=len(S&T)/len(S|T); seen.add(k)
                best.append((round(sc,2),e['title'][:56],sorted(ec),e['award'][:18],e['url'][-40:]))
    best.sort(key=lambda b:-b[0])
    print(x['cn'],x['title'][:46],'|',x['award'][:18],'->',best[:3])
