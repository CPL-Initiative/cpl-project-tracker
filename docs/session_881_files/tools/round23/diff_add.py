import json, re, reed as M
d=json.load(open('/tmp/claude-0/s/191517059510/scratchpad/missing23/reads/52776291909/reedley_p1_009.json'))
L=[' '.join(x.split()) for x in d['lines']]
L=L[L.index('Show the catalog navigation')+1:]
fig=re.compile(r'^\d+\.\d+(?:-\d+\.\d+)?$'); code=re.compile(r'^[A-Z]{2,8} (?:C\d{4}[A-Z]*|\d+[A-Z]*)$')
new,cur={},None
for i,x in enumerate(L):
    if x.startswith('Area ') and fig.match(L[i+1]): cur=x; new[cur]=(L[i+1],[])
    elif code.match(x) and fig.match(L[i+2]): new[cur][1].append((x,L[i+2]))
    elif x.startswith('Total'): print(x)
print([x for x in L if 'Outcome' in x][:3], L[-12:])
old={b['name']:(b['stated']['min'],b['stated']['max'],[(c['code'],c['units'],c['units_max']) for c in b['courses']]) for b in M.RECORD['45205']['blocks']}
print(len(new),len(old),sum(len(v[1]) for v in new.values()))
for n in dict.fromkeys(list(old)+list(new)):
    a=old.get(n); b=new.get(n)
    if not a or not b: print('ONLY IN','old' if a else 'new',n); continue
    A={c for c,_,_ in a[2]}; B={c for c,_ in b[1]}
    print(n[:40],a[:2],b[0],len(A),len(B),'added',sorted(B-A),'dropped',sorted(A-B),'units moved',[(c,u,dict((q,w) for q,w,_ in a[2])[c]) for c,u in b[1] if c in A and float(u.split('-')[0])!=dict((q,w) for q,w,_ in a[2])[c]])
o=[x for x in L if x.startswith('Evaluate and apply')][0]; print(o==M.RECORD['45205']['program']['outcomes'][0], len(o))
