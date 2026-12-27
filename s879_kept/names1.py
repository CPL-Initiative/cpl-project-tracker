import json,re,collections,random
B='/tmp/claude-0/s/846507693353/scratchpad/cc1/'
S=json.load(open(B+'open_461.json'))
TAIL=re.compile(r'\s*[-–—,(]?\s*\b(industry cert(ification|ificate|s)?|credit by exam|portfolio( review)?|cx|military|standardized( assessment)?|certificate of completion)\b\)?\s*$',re.I)
CODE=re.compile(r'^\s*[A-Z][A-Za-z&]{1,7}[\s\-]*[A-Z]?\d{1,4}(\.\d+)?[A-Z]{0,3}\b\s*(\(change to [^)]*\))?[\s:–-]*',re.I)
ENDCODE=re.compile(r'\s+[A-Z]{2,7}[\s\-]*[A-Z]?\d{1,4}[A-Z]{0,3}\s*$')
def words(s): return re.findall(r'[a-z0-9]+',s.lower().replace('&',' and ').replace('’',"'").replace("'s",'s'))
def clean(s):
    s=re.sub(r'\s+',' ',s).strip()
    for _ in range(3): s=TAIL.sub('',s).strip()
    s=CODE.sub('',s); s=ENDCODE.sub('',s)
    for _ in range(2): s=TAIL.sub('',s).strip()
    return s
c=collections.Counter(); left=[]
for n,l,v in S:
    base=clean(re.sub(r'\s*\((Industry Certification|Credit By Exam|Portfolio)\)$','',n)); w=words(base)
    raws=[words(clean(k)) for k,_ in v]
    if any(r==w for r in raws): kind='same words'
    elif re.search(r'CTCNC',v[0][0]): kind='CTCNC module'
    elif re.search(r'Electrical Training Center|JATC',v[0][0]): kind='electrical module'
    elif re.search(r'Local \d+',v[0][0]): kind='local union module'
    elif any(set(w)<=set(r) for r in raws): kind='name inside the MAP title'
    elif any(set(r)<=set(w) for r in raws): kind='MAP title inside the name'
    else: kind='other'
    c[kind]+=1; left.append((kind,l,n,v[0][0]))
print(c.most_common())
random.seed(3)
for k in ('name inside the MAP title','MAP title inside the name','other'):
    print('---',k)
    for x in random.sample([y for y in left if y[0]==k],9): print('%.2f'%x[1],x[2],'<=',x[3][:110])
