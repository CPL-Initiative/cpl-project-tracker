import json,re,sys,collections
exec(open('/workspace/programs/inventory_only_setaside_20261215/classify.py').read().split("res=[]")[0])
c=json.load(open(O+'classify.json')) if False else json.load(open('/workspace/programs/inventory_only_setaside_20261215/classify.json'))
only=sys.argv[1:]
for r in c:
    if only and r['slug'] not in only: continue
    nc=r['nc']; S=set(nc)
    cat=[];rc=[]
    for e in titles.get(r['slug'],[]):
        ce=norm_core(e['title'])
        if not ce: continue
        if ce==nc or (S and len(S&set(ce))/len(S|set(ce))>=0.6):
            if re.match(r'(main_record|staged)',e['src']):
                if e['src'].split(':')[1]!=r['cn']: rc.append((e['src'].split(':')[1],e['title'][:40],e['award'][:20]))
            else: cat.append((e['title'][:45],e['award'][:28],e['url'][-55:]))
    if not cat and not rc: continue
    print(f"{r['slug'][:10]}|{r['cn']}|{r['bucket']}|{r['title'][:40]}|{r['award'][:20]}")
    seen=set()
    for x in cat:
        if x in seen: continue
        seen.add(x); print('   CAT',x)
    seen=set()
    for x in rc:
        if x in seen: continue
        seen.add(x); print('   REC',x)
