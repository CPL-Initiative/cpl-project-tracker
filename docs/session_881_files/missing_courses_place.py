# Where could each course our list lacks go? Evidence in order; the first that speaks decides.
import json,re,collections,random
S='/tmp/claude-0/s/191517059510/scratchpad/'; T=S+'paths/'
exec(open(S+'nocard/shells.py').read().split("R=json.load")[0].replace("print(block.strip()[:1500])",""))
fold=lambda t: re.sub(r'[^a-z0-9]+',' ',str(t or '').lower()).strip()
def code(s): s=re.sub(r'[\s\-/&]+','',str(s or '')).upper(); return re.sub(r'(^|[^0-9.])0+([0-9])',r'\1\2',s)
subj=lambda s: re.match(r'[A-Z]*',code(s)).group(0)
C=json.load(open(S+'twocourse/work/courses.json')); V=[v for v in C.values() if v.get('card')]
D=json.load(open(T+'kb/reference/ccc_coll_dist_2025.json')); print(type(D).__name__, str(D)[:160])
byTitle=collections.defaultdict(set); byST=collections.defaultdict(set); byCT=collections.defaultdict(list); ccn=collections.defaultdict(collections.Counter)
for v in V:
    byTitle[fold(v['title'])].add(v['card']); byST[(subj(v['code']),fold(v['title']))].add(v['card']); byCT[(code(v['code']),fold(v['title']))].append(v)
    m=re.search(r'([A-Z]+C[12]\d{3}[A-Z]?)$',code(v['code'])); 
    if m: ccn[m.group(1)][v['card']]+=1
R=json.load(open(S+'nocard/split3.json')); N=R['not held']; out=collections.defaultdict(list)
for c,n,k,t,st,old in N:
    f=fold(t); kk=code(k)
    if any(p.search(str(t).lower()) for p in pat): out['0 shell title, stays off'].append((c,n,k,t)); continue
    if re.search(r'C[12]\d{3}[A-Z]?$',kk):
        q=ccn.get(kk); out['1 common number, card known' if q else '1 common number, no card yet'].append((c,n,k,t,(q.most_common(1)[0][0] if q else None))); continue
    s={v['card'] for v in byCT.get((kk,f),[])}
    if len(s)==1: out['2 same code and title at another college, one card'].append((c,n,k,t,min(s),[v['college'] for v in byCT[(kk,f)]][:2])); continue
    s=byST.get((subj(k),f),set())
    if len(s)==1: out['3 same subject code and title, one card'].append((c,n,k,t,min(s))); continue
    s=byTitle.get(f,set())
    if len(s)==1: out['4 same title, one card'].append((c,n,k,t,min(s)))
    elif s: out['5 same title, several cards'].append((c,n,k,t,sorted(s)[:3]))
    else: out['6 no title like it'].append((c,n,k,t))
random.seed(11)
for k in sorted(out):
    print('==',k,len(out[k]))
    for x in random.sample(out[k],min(4,len(out[k]))): print('    ',tuple(str(y)[:46] for y in x))
print(sum(len(v) for v in out.values())); json.dump(out,open(S+'nocard/place.json','w'))
