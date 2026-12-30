import common as K, cqnav, json, re, collections
T=K.TABLE
for cn in ('43594','43595','45205','45755'):
    t=T[('reedley',cn)]; print(cn,t['title'],'|',t['award'],'|',[(c[0],c[1]) for c in t['courses']])
def nav(run,name):
    return [(x.get('id'),' '.join((x.get('text') or x.get('title') or '').split()),x.get('subitemcount'),x.get('moduleid')) for d,x in cqnav.items(run,name)]
import os
NAVS={}
for run in (K.RUN2,K.RUN4,K.RUN5,K.RUN6):
    for u,p in K.load(run,'reedley').items():
        m=re.search(r'_getNavigation\?id=23&(?:parentId|navigationtypeId)=(\d+)',u)
        if m and 'parentId' in u:
            f=[f for f in os.listdir(K.W+'reads/'+run) if f.startswith('reedley') and json.load(open(K.W+'reads/'+run+'/'+f))['url']==u][0][:-5]
            NAVS[int(m.group(1))]=(run,nav(run,f))
print(len(NAVS))
print('3101',NAVS[3101][1])
tot=0
for d,name,sub,mod in NAVS[3101][1]:
    kids=NAVS.get(d); 
    if not kids: print('  no nav for',d,name,sub); continue
    line=[]
    for k,n,s,m in kids[1]:
        g=NAVS.get(k); line.append((k,n[:60],s,len(g[1]) if g else None))
    print('  ',d,name,'|',line)
print('=====')
DEP=[x for x in NAVS[3102][1]]
print(len(DEP))
allE=[]
for d,name,sub,mod in DEP:
    k=NAVS.get(d)
    if not k: print('NO NAV',d,name,sub); continue
    for a,n,s,m in k[1]:
        g=NAVS.get(a)
        e=[x[1] for x in g[1]] if g else None
        allE+= [(name,x) for x in (e or [])]
        print(d,name,'>',a,n[:40],s,'>',None if e is None else len(e))
print(len(allE)); print([x for x in allE if re.search('leader|student success|success|computer|communicat|continuing|life|college',x[1],re.I)])
print([x[1] for x in allE if re.search('noncredit|completion|competency',x[1],re.I)])
