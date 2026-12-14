
import json, glob, os, collections, pickle
R='/workspace/lay/repo/'
def loadjs(p):
    s=open(p,encoding='utf-8').read(); i=s.index('= {')+2; return json.loads(s[i:s.rindex('}')+1])
D=loadjs(R+'coci_lookup_data.js')
M=loadjs(R+'unified_courses_members.js')
MD=loadjs(R+'unified_courses_member_desc.js')
A=json.load(open(R+'kb/row_audit/latest.json'))
print('audit keys',[k for k in A.keys() if not k=='rows'][:30])
nodesc=set(); ncs=0
for row in A['rows']:
    if row.get('nc'): ncs+=1; continue
    if 'blank_description' in (row.get('tags') or []): nodesc.add(row['id'])
print('cards tagged', len(nodesc), 'nc skipped', ncs)
names=[str(c or '').strip() for c in M['colleges']]
byKey=collections.defaultdict(list); byCn=collections.defaultdict(list); size={}
mdesc={}  # (id, college|cn) -> desc
for mid,lst in M['members'].items():
    size[mid]=len(lst); dl=(MD['desc'].get(mid) or [])
    for j,m in enumerate(lst):
        if not m or not m.get('cn'): continue
        k=names[m['c']]+'|'+m['cn']
        if mid not in byKey[k]: byKey[k].append(mid)
        if mid not in byCn[m['cn']]: byCn[m['cn']].append(mid)
        if j < len(dl) and dl[j]: mdesc[(mid,k)]=dl[j]
print('member sample', next(iter(M['members'].items()))[1][:1])
cols=[str(c or '').strip() for c in D['colleges']]
# COCI desc
cdesc={}
for p in glob.glob(R+'coci_lookup_desc_*.js'):
    d=loadjs(p)
    for L,dd in d.items(): pass
s=None
for p in glob.glob(R+'coci_lookup_desc_*.js'):
    txt=open(p,encoding='utf-8').read()
    i=txt.index('= {')+2
    dd=json.loads(txt[i:txt.rindex('}')+1]); cdesc.update(dd)
print('coci desc entries', len(cdesc))
out=[]
for r in D['rows']:
    college=cols[r[0]]; ctrl=str(r[1] or '')
    ids=list(byKey.get(college+'|'+ctrl) or byCn.get(ctrl) or [])
    ids.sort(key=lambda a:(-size.get(a,0),a))
    if any(i in nodesc for i in ids):
        mid=ids[0]; band=[i for i in ids if i in nodesc]
        out.append(dict(college=college,ctrl=ctrl,subj=str(r[2] or ''),num=str(r[3] or ''),title=str(r[4] or ''),units=r[5],credit=r[6],top=r[7],mid=mid,mids=';'.join(ids),nodesc_mids=';'.join(band),
          coci_desc=cdesc.get(ctrl,''), member_desc=mdesc.get((band[0],college+'|'+ctrl),'')))
print('rows', len(out), 'cards hit', len(set(x for o in out for x in o['nodesc_mids'].split(';'))))
print('rows with coci desc', sum(1 for o in out if o['coci_desc']), 'with member desc', sum(1 for o in out if o['member_desc']))
pickle.dump(dict(rows=out,nodesc=nodesc),open('/tmp/bd_rows.pkl','wb'))
c=collections.Counter(o['college'] for o in out); print(c.most_common(25)); print('colleges',len(c))
