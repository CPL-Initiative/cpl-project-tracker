import json,collections,csv,glob
t=json.load(open('kb/status/local_subject_titles.json'))
cols=t['columns']
mem=json.load(open('kb/coci_minted_memberships.json'))['memberships']
cur=json.load(open('kb/coci_curation.json'))['curations']
# curation merge groups: target -> set of sources
mt=collections.defaultdict(set)
for k,v in cur.items():
    if 'merge_into' in v: mt[v['merge_into']].add(k)
def prefix(m): return m.split(' ')[0]
out=[]
for c in t['colleges']:
    slug=c['slug']
    sc=json.load(open(f'kb/status/subject_courses/{slug}.json')); scol=sc['columns']
    rows={r[0]:dict(zip(cols,r)) for r in c['rows']}
    for code,courses in sc['codes'].items():
        r=rows.get(code,{}); common=r.get('common'); dec=r.get('decision') or {}
        was=(dec.get('was') or {}).get('common')
        for cr in courses:
            d=dict(zip(scol,cr)); mid=d.get('mid')
            if not mid: continue
            nm=len(mem.get(mid,[]))
            out.append(dict(slug=slug,college=c['college'],code=code,number=d['number'],title=d['title'],mid=mid,prefix=prefix(mid),common=common,was=was,dec_at=(dec.get('at') or '')[:10],dec_from=dec.get('from'),src=r.get('common_source'),conf=r.get('common_confidence'),cid=d.get('cid'),ccn=d.get('ccn'),control=d.get('control'),members=nm,is_merge_target=mid in mt,merged_in=len(mt.get(mid,()))))
json.dump(out,open('courses_with_mid.json','w'))
print(len(out))
