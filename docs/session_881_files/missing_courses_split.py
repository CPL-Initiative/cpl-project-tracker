# The true split of the courses active programs name that stand on none of our cards (December 30, 2026).
import json,re,csv,collections,random
S='/tmp/claude-0/s/191517059510/scratchpad/'; T=S+'links/'
key=lambda n: re.sub(r'^CCC0*','',str(n or '').strip()); fold=lambda t: re.sub(r'[^a-z0-9]+',' ',str(t or '').lower()).strip()
def code(s): # spaces, hyphens, slashes and leading zeros go; the decimal point stays
    s=re.sub(r'[\s\-/&]+','',str(s or '')).upper(); return re.sub(r'(^|[^0-9.])0+([0-9])',r'\1\2',s)
miss=json.load(open(S+'nocard/missing.json')); X=json.load(open(S+'nocard/sheet.json'))
C=json.load(open(S+'twocourse/work/courses.json')); card={key(v['cn']):v['card'] for v in C.values()}
import gzip,io
J={}
for row in csv.DictReader(io.TextIOWrapper(gzip.open(T+'kb/reference/coci_program_course_file.csv.gz'),encoding='utf-8',errors='replace',newline='')): J.setdefault(key(row['CourseControlNumber']),row)
M={}
for row in csv.DictReader(open(T+'kb/reference/cb_course_basic_fall2025.csv',encoding='utf-8',errors='replace',newline='')): M[key(row['CB_CONTROL_NUMBER'])]=row
byC=collections.defaultdict(list); byT=collections.defaultdict(list)
for k,v in X.items(): byC[(v[0],code(v[1]))].append(k); byT[(v[0],fold(v[2]))].append(k)
R=collections.defaultdict(list)
for c,m in miss.items():
    for n,k in m.items():
        t=(J.get(n) or {}).get('Title'); st=(J.get(n) or {}).get('CourseStatus')
        if n in X: R['held, no card'].append((c,n,k,X[n][2],st)); continue
        h=[q for q in byC.get((c,code(k)),[])]; ct=[q for q in h if fold(X[q][2])==fold(t)]
        tt=[q for q in byT.get((c,fold(t)),[])] if t else []
        if ct: R['same code and same title'].append((c,n,k,t,st,ct[0],card.get(ct[0])))
        elif h: R['same code, another title'].append((c,n,k,t,st,h[0],card.get(h[0]),X[h[0]][2]))
        elif len(tt)==1: R['another code, same title once'].append((c,n,k,t,st,tt[0],card.get(tt[0]),X[tt[0]][1]))
        elif tt: R['another code, same title several'].append((c,n,k,t,st,tt[0],card.get(tt[0]),X[tt[0]][1]))
        else: R['not held'].append((c,n,k,t,st,n in M))
print('all',sum(len(v) for v in R.values()))
random.seed(7)
for k,v in R.items():
    print('==',k,len(v),'| on a card through the older number',sum(1 for x in v if len(x)>6 and x[6]) if k not in ('held, no card','not held') else '-', '|', collections.Counter(x[4] for x in v).most_common(3))
    for x in random.sample(v,5): print('    ',tuple(str(y)[:44] for y in x))
N=R['not held']; print('not held: common number',sum(1 for x in N if re.search(r'C1\d{3}',x[2])),'| in the Fall 2025 state file',sum(1 for x in N if x[5]),'| Active or Approved',sum(1 for x in N if x[4] in('Active','Approved'))); print(collections.Counter(x[0] for x in N).most_common(9))
cr=collections.Counter((M[x[1]]['CB_CREDIT_STATUS'] if x[1] in M else '?') for x in N); print('credit status in the state file',cr.most_common(5))
json.dump(R,open(S+'nocard/split3.json','w'))
