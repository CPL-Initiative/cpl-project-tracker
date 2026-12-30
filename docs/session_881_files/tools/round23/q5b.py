import json,glob,re,sys,common as K
def page(slug,part,n):
    out=[]
    for f in sorted(glob.glob(K.W+'reads/*/%s_p*.json'%slug)):
        p=json.load(open(f))
        if part in p['url'] and str(n) in (p.get('pdf') or {}):
            t=[K.clean(x) for x in p['pdf'][str(n)]]
            if t not in out: out.append(t)
    return out
for slug,part,ns in (('los_angeles_valley','Catalog%202026-2027.pdf',(112,127,163,108)),('porterville','FINAL_JUNE_1_2026',(80,84,91,102,100))):
    for n in ns:
        for t in page(slug,part,n)[:1]:
            i=[k for k,x in enumerate(t) if re.search(r'[Ll]earning [Oo]utcome|SLO|will be able to',x)]
            print('=====',slug,n,len(t),'lines; outcome words at',i)
            for k in i[:3]:
                print('    ', ' / '.join(x for x in t[max(0,k-1):k+5])[:600])
