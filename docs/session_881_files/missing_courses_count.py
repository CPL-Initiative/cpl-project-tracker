import json,re,collections,glob
D='/root/.claude/projects/-home-user/447c945d-17a0-5299-9e99-fa04c2c9b5be/tool-results/mcp-Supabase-execute_sql-'
A={}
for k in ('toqzdtghzsrc','ummilkwbegxd','pvoptyjffkqp','vtvnmdddoqlj'):
    raw=open(D+k+'.txt',encoding='utf-8').read()
    try: t=json.loads(raw)['result']
    except Exception: t=raw
    i=t.index('[{'); j=json.JSONDecoder().raw_decode(t[i:])[0]; o=j[0]['jsonb_build_object']; o=json.loads(o) if isinstance(o,str) else o
    for c,l in o['a'].items():
        A[c]={}
        for x in l.split(' '):
            n,_,code=x.partition(':'); A[c][n]=code
C=json.load(open('/tmp/claude-0/s/191517059510/scratchpad/twocourse/work/courses.json')); V=list(C.values()) if isinstance(C,dict) else C
key=lambda n: re.sub(r'^CCC0*','',str(n or ''))
have=collections.defaultdict(set); codes=collections.defaultdict(set)
for v in V: have[v['college']].add(key(v['cn'])); codes[v['college']].add(re.sub(r'\s+','',v['code'] or '').upper())
allcn=set().union(*have.values())
tot=sum(len(x) for x in A.values()); rows=[]; miss={}
for c,x in A.items():
    m={n:k for n,k in x.items() if n not in allcn}
    samecode={n for n,k in m.items() if k.upper() in codes.get(c,set())}
    miss[c]=m; rows.append((len(m),c,len(x),len(samecode),collections.Counter(re.match(r'[A-Za-z&/. ]*',k).group(0) for k in m.values()).most_common(5)))
rows.sort(reverse=True)
print('courses named by active programs',tot,'at',len(A),'| on no list of ours',sum(r[0] for r in rows),'| of those, a course of ours has the same code',sum(r[3] for r in rows))
print('colleges not in our list by name',[c for c in A if c not in have][:8])
for r in rows[:14]: print(r)
json.dump(miss,open('/tmp/claude-0/s/191517059510/scratchpad/nocard/missing.json','w'))
