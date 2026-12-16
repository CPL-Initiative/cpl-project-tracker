import json,re,sys,collections
sys.argv=['x']
exec(open('/workspace/programs/inventory_only_setaside_20261215/match.py').read().split("out=[]")[0])
def ac2(s):
    s=s.lower()
    if re.search(r'for transfer|a\.?\s?[as]\.?\s?-\s?t\b|a\.?\s?[as]\.?\s+t degree|\baa-t\b|\bas-t\b|\bast\b|\baat\b|transfer degree|a\.?[as]\.?-?t\b|aa t\b|as t\b',s): return 'adt'
    if 'noncredit' in s or 'competency' in s or 'completion' in s: return 'noncredit'
    if 'certificate' in s or re.search(r'\bcert\b|proficiency',s): return 'cert'
    if re.search(r'degree|a\.a\.|a\.s\.|associate',s): return 'degree'
    return '?'
def norm_core(s):
    t=core(s)
    t=[{'theatre':'theater','programming':'programming'}.get(x,x) for x in t]
    return tuple(t)
# claims: (slug,core,class) -> list of (cn,src)
claims=collections.defaultdict(list)
for slug,L in titles.items():
    for e in L:
        m=re.match(r'(main_record|staged):(\w+)',e['src'])
        if m: claims[(slug,norm_core(e['title']),ac2(e['award']+' '+e['title']))].append((m.group(2),m.group(1)))
res=[]
for r in rows:
    m=meta.get((r['slug'],r['cn']),{}); r.update(m)
    ac=ac2(r['award']+' '+r['title']); r['ac']=ac; nc=norm_core(r['title']); r['nc']=nc
    S=set(nc)
    # catalog entries (index-type) same core
    exact=[];partial=[]
    for e in titles.get(r['slug'],[]):
        if re.match(r'(main_record|staged)',e['src']): continue
        ce=norm_core(e['title'])
        if not ce: continue
        ec=ac2(e['award']+' '+e['title'])
        sc=len(S&set(ce))/len(S|set(ce)) if S else 0
        if ce==nc: exact.append((ec,e))
        elif sc>=0.6: partial.append((ec,sc,e))
    tw=[x for x in claims.get((r['slug'],nc,ac),[]) if x[0]!=r['cn']]
    sib=[(k[2],v) for k,v in claims.items() if k[0]==r['slug'] and k[1]==nc and k[2]!=ac]
    ex_same=[e for ec,e in exact if ec==ac or ac=='?' or ec=='?']
    r['twin_claim']=tw; r['sibling_classes']=sorted({k for k,v in sib}|{ec for ec,e in exact if ec!=ac})
    r['exact_same']=[(e['title'][:50],e['award'][:25],e['url'][-60:]) for e in ex_same][:3]
    r['partial']=[(round(sc,2),ec,e['title'][:55]) for ec,sc,e in sorted(partial,key=lambda x:-x[1])[:3] if ec==ac]
    res.append(r)
json.dump(res,open(O+'classify.json','w'),indent=0)
c=collections.Counter()
for r in res:
    k=('TWIN' if r['twin_claim'] else ('EXACT_UNCLAIMED' if r['exact_same'] else ('PARTIAL' if r['partial'] else ('SIBLING' if r['sibling_classes'] else 'NONE'))))
    r['tier']=k; c[k]+=1
print(c)
json.dump(res,open(O+'classify.json','w'),indent=0)
only=sys.argv[1] if len(sys.argv)>1 else None
for r in res:
    if r['tier'] in('EXACT_UNCLAIMED','PARTIAL'):
        print(f"{r['slug'][:12]}|{r['cn']}|{r['bucket']}|{r['title'][:40]}|{r['award'][:22]}|{r['ac']}|{r['tier']}")
        for x in r['exact_same'][:2]: print('    E',x)
        for x in r['partial'][:2]: print('    P',x)
