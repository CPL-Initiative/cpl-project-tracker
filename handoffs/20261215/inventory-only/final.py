import json,collections
exec(open('overrides.py').read())
d=json.load(open('decide.json'))
for x in d:
    c=x['cn']
    if c in MATCH: x['final']='MATCH'; x['freason']=MATCH[c]
    elif c in LISTED: x['final']='LISTED'; x['freason']=LISTED[c]
    elif c in NEEDS: x['final']='NEEDS'; x['freason']=NEEDS[c]
    elif x['cat'] in('MATCH_NEW',): x['final']='MATCH?'; x['freason']=''
    elif x['cat'].startswith('LISTED') or x['cat']=='MATCH_COMBINED': x['final']='LISTED?'; x['freason']=''
    else: x['final']='ASIDE'
json.dump(d,open('final.json','w'))
print(collections.Counter(x['final'] for x in d))
for x in d:
    if x['final'] in('MATCH?','LISTED?'): print(x['slug'][:10],x['cn'],x['final'],x['cat'],x['title'][:45],'|',x['award'][:20],'|',[str(e)[:50] for e in (x['records'] or x['entries'])[:1]])
for k in MATCH:
    pass
ids={x['cn'] for x in d}
print('missing ids',[c for c in list(MATCH)+list(LISTED)+list(NEEDS) if c not in ids])
