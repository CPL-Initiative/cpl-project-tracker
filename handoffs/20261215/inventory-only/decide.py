import json,re,sys,collections
exec(open('/workspace/programs/inventory_only_setaside_20261215/classify.py').read().split("res=[]")[0])
O='/workspace/programs/inventory_only_setaside_20261215/'
recs=collections.defaultdict(list)   # (slug,core)->[(cn,class,award,title,src)]
for slug,L in titles.items():
    for e in L:
        m=re.match(r'(main_record|staged):(\w+)',e['src'])
        if m: recs[(slug,norm_core(e['title']))].append((m.group(2),ac2(e['award']+' '+e['title']),e['award'],e['title'],m.group(1)))
def classes(a,t=''):
    s=(a+' '+t).lower(); c=set()
    if ac2(a+' '+t)=='adt': c.add('adt')
    if re.search(r'for transfer|\baa-t\b|\bas-t\b|a\.?[as]\.?-? ?t degree',s): c.add('adt')
    if re.search(r'noncredit|competency|completion',s): c.add('noncredit')
    if re.search(r'certificate|proficiency|\bca\b',s): c.add('cert')
    if re.search(r'associate degree|associate in|degree program|\bdegree\b|\baa\b|\bas\b|a\.a\.|a\.s\.|bachelor',s) and not re.fullmatch(r'.*for transfer.*',s) : c.add('degree')
    if 'adt' in c and not re.search(r'associate degree\s+aa\s*=|\baa or as\b',s): c.discard('degree')
    return c or {'?'}
cat=collections.defaultdict(list)
for slug,L in titles.items():
    for e in L:
        if re.match(r'(main_record|staged)',e['src']): continue
        cat[(slug,norm_core(e['title']))].append((classes(e['award'],e['title']),e))
def combined(a): return bool(re.search(r'\bAA or AS\b|AA/AS|AS or AA',a))
out=[]
for r in rows:
    m=meta.get((r['slug'],r['cn']),{}); r.update(m)
    ac=ac2(r['award']+' '+r['title']); nc=norm_core(r['title'])
    ents=cat.get((r['slug'],nc),[])
    sameE=[e for ec,e in ents if (ac in ec) or ac=='?' or '?' in ec]
    rr=[x for x in recs.get((r['slug'],nc),[]) if x[0]!=r['cn'] and (x[1]==ac or ac=='?')]
    comb=any(combined(e['award']) for e in sameE)
    d=dict(slug=r['slug'],college=r['college'],cn=r['cn'],title=r['title'],award=r['award'],bucket=r['bucket'],ac=ac,reason_old=r.get('reason',''))
    if sameE and not rr: d['cat']='MATCH_NEW'
    elif sameE and rr:
        d['cat']='MATCH_COMBINED' if (comb and any(x[2]!=r['award'] for x in rr)) else 'LISTED_TWICE'
    elif rr: d['cat']='LISTED_TWICE_NOENTRY'   # record on main but no index entry (pdf-read colleges)
    else: d['cat']='SET_ASIDE?'
    d['entries']=[(e['title'][:50],e['award'][:30],e['url']) for e in sameE][:3]
    d['records']=[(x[0],x[2][:25],x[3][:45],x[4]) for x in rr][:3]
    sib=[(sorted(ec),e['title'][:40],e['award'][:25]) for ec,e in ents if ac not in ec][:2]
    d['sibling_entries']=sib
    d['sibling_records']=[(x[0],x[2][:22]) for x in recs.get((r['slug'],nc),[]) if x[0]!=r['cn'] and x[1]!=ac][:3]
    out.append(d)
json.dump(out,open(O+'decide.json','w'),indent=0)
c=collections.Counter(d['cat'] for d in out); print(c)
bs=collections.defaultdict(collections.Counter)
for d in out: bs[d['slug']][d['cat']]+=1
for s,v in sorted(bs.items()): print(s,dict(v))
