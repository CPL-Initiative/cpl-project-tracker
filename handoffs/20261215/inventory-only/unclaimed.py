import json,re,sys,collections
exec(open('/workspace/programs/inventory_only_setaside_20261215/decide.py').read().split("out=[]")[0])
dec=json.load(open(O+'decide.json'))
# census cns per college: all COCI active programs in college (any status) -> to know claimed by cn? use recs keys
IDX=['ca_ada','college_of_san_mateo','foothill','skyline','southwestern','pasadena_city','mt_san_antonio','college_of_marin','miracosta','grossmont','allan_hancock','sierra']
res={}
for slug in IDX:
    un=[]
    for (s,nc),L in cat.items():
        if s!=slug: continue
        for ec,e in L:
            if e['src'].startswith('index:full'): continue
            cl=[x for x in recs.get((s,nc),[]) if x[1]==ec or ec=='?']
            if not cl: un.append((nc,ec,e['title'],e['award'][:28],e['url'][-60:]))
    # dedupe
    seen=set(); u2=[]
    for x in un:
        k=(x[0],x[1])
        if k in seen: continue
        seen.add(k); u2.append(x)
    res[slug]=u2
    rows_s=[d for d in dec if d['slug']==slug and d['cat']=='SET_ASIDE?']
    print('==',slug,'unclaimed catalog entries',len(u2),'set-aside candidates',len(rows_s))
    for d in rows_s:
        S=set(norm_core(d['title']))
        best=[]
        for nc,ec,t,aw,u in u2:
            if not (ec==d['ac'] or d['ac']=='?'): continue
            sc=len(S&set(nc))/len(S|set(nc)) if S else 0
            if sc>=0.34: best.append((round(sc,2),t[:50],aw,u[-45:]))
        best.sort(reverse=True)
        if best: print(' ',d['cn'],d['title'][:40],'|',d['award'][:20],'->',best[:2])
json.dump({k:[list(x) for x in v] for k,v in res.items()},open(O+'unclaimed.json','w'))
