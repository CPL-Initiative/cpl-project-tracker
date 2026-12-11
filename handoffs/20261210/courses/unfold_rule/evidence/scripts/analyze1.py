import json,collections,re
t=json.load(open('kb/status/local_subject_titles.json'))
cols=t['columns']
tot=collections.Counter()
mism=[]   # (slug,college,code,common,decision_at,number,mid)
allfold=0
for c in t['colleges']:
    slug=c['slug']
    sc=json.load(open(f'kb/status/subject_courses/{slug}.json'))
    scol=sc['columns']; codes=sc['codes']
    rows={r[0]:dict(zip(cols,r)) for r in c['rows']}
    for code,courses in codes.items():
        r=rows.get(code,{})
        common=r.get('common')
        dec=r.get('decision') or {}
        for cr in courses:
            d=dict(zip(scol,cr))
            tot['courses']+=1
            mid=d.get('mid')
            if mid:
                tot['with_mid']+=1
                pref=mid.split(' ')[0]
                if common and pref!=common:
                    mism.append(dict(slug=slug,college=c['college'],code=code,common=common,csrc=r.get('common_source'),dec_at=dec.get('at'),dec_from=dec.get('from'),number=d['number'],title=d['title'],mid=mid,cid=d.get('cid'),ccn=d.get('ccn'),band=d.get('band'),control=d.get('control')))
                elif not common: tot['mid_nocommon']+=1
print(tot, len(mism))
json.dump(mism,open('mismatch_all.json','w'))
byc=collections.Counter((m['code'] and m['common'],) for m in mism)
mids=set(m['mid'] for m in mism)
print('distinct mids',len(mids))
# decision date distribution
dd=collections.Counter((m['dec_at'] or 'none')[:10] for m in mism)
print(sorted(dd.items()))
