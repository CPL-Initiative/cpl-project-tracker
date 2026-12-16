import json,re,sys,collections
exec(open('/workspace/programs/inventory_only_setaside_20261215/decide.py').read().split("out=[]")[0])
dec=json.load(open(O+'decide.json'))
TEXT2=dict(TEXT); TEXT2['barstow_community']=[]
raw={}
for s,fs in TEXT.items():
    raw[s]=[re.sub(r'\s+',' ',l).strip() for f in fs for l in open(P+f,errors='ignore')]
AWR=re.compile(r'associate|certificate|degree|A\.?A\.?\b|A\.?S\.?\b|AS-T|AA-T|noncredit|competency|completion',re.I)
def scan(slug,r):
    L=raw[slug]; nc=r['nc']; S=set(nc); hits=[]
    phrase=' '.join(nc)
    for i,l in enumerate(L):
        if not l or len(l)>110: continue
        tl=norm_core(l)
        if not tl: continue
        ok=False
        if ' '.join(tl)==phrase: ok=True
        elif len(S)>=2 and S<=set(tl) and len(tl)<=len(S)+3: ok=True
        if ok:
            w=' '.join(L[max(0,i-1):i+4])
            hits.append((i+1,l[:100],bool(AWR.search(w)),w[:240]))
    return hits
out={}
for d in dec:
    if d['slug'] not in raw or d['cat']!='SET_ASIDE?': continue
    d['nc']=norm_core(d['title']); h=scan(d['slug'],d)
    # also control number
    cnh=[]
    for i,l in enumerate(raw[d['slug']]):
        if re.search(r'(?<!\d)0?%s(?!\d)'%d['cn'],l) and re.search(r'[A-Z]0?\d{5}[A-Z]|Control Number|PROGRAM CODE|Academic Plan',l): cnh.append((i+1,l[:120]))
    out[d['slug']+'|'+d['cn']]=dict(title=d['title'],award=d['award'],hits=h[:4],cn_hits=cnh[:2])
json.dump(out,open(O+'pdfscan.json','w'),indent=0)
n=collections.Counter()
for k,v in out.items(): n[(k.split('|')[0],bool(v['hits']),bool(v['cn_hits']))]+=1
for k,v in sorted(n.items()): print(k,v)
