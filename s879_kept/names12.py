import sys,csv,re,json,collections
B='/tmp/claude-0/s/846507693353/scratchpad/cc1/'; sys.path.insert(0,B+'wt_p4m/kb'); import os; os.chdir(B+'wt_p4m')
import exhibit_name_check as X
c=X.Check('.'); O=c.open_names(); N=[r['Item'] for r in csv.DictReader(open(B+'exh_now.csv',encoding='utf-8-sig',newline='')) if r['Status']=='Not curated']
arc=collections.defaultdict(list)
for k,v in json.load(open(B+'own_courses.json')):
    for col,t in v:
        if col=='American River College': arc[(k[0].replace(' ',''),k[1])].append(t)
byt=collections.defaultdict(list)
for (s,n),ts in arc.items():
    for t in ts:
        if re.match('CARPT|DRLTH|MILL|PILE',s): byt[' '.join(X.words(X.style.restyle_title(X.rules.to_arabic(t))))].append((s,n,t))
P=[]
for n in N:
    if n not in O: continue
    conf,ev,held=c.judge(n,O[n])
    if conf: continue
    raw=O[n][0]; prop=None; why=''
    off={c.common_course(r) for r in O[n]}-{''}
    m=re.search(r'\b(ELECT|SHME)\s*(\d+)\b',raw)
    w=' '.join(X.words(X.style.restyle_title(X.rules.to_arabic(n))))
    if 'common-course' in held and len(off)==1: prop=X.style.restyle_title(X.rules.to_arabic(off.pop())); why='official title'
    elif m and arc.get((m.group(1),m.group(2))): prop=X.style.restyle_title(X.rules.to_arabic(arc[(m.group(1),m.group(2))][0])).replace('Elect Appr','Electrical Appr'); why='American River College '+m.group(0)
    elif 'CTCNC' in raw and byt.get(w): prop=X.style.restyle_title(X.rules.to_arabic(n)); why='module '+str(byt[w][0][:2])
    elif held==['level-word'] and all(ev.values()): prop=X.style.restyle_title(n); why='level word last'
    P.append((why or 'none',n,prop,held,' '.join(raw.split())))
print(collections.Counter(p[0].split(' ')[0]+(' SHME' if 'SHME' in p[0] else '') for p in P)); json.dump(P,open(B+'names_next.json','w'))
for p in P:
    if p[0].startswith(('official','module','level')): print(p[0][:22],'|',p[1][:52],'=>',(p[2] or '')[:52])
