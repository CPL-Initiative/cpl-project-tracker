import json,os,sys,re,glob
B='/tmp/claude-0/s/846507693353/scratchpad/cc1/'; os.chdir(B+'wt_p4m'); sys.path.insert(0,'kb')
import exhibit_name_check as X
W=lambda s:' '.join(X.words(s))
L=json.load(open(B+'left_235.json'))
m=json.load(open('kb/cos_matches.json')); print({k:(len(v) if isinstance(v,(dict,list)) else str(v)[:80]) for k,v in m.items()})
M=m.get('matches') or m
cat=[]
for p in glob.glob('kb/**/*credential*catalog*.json',recursive=True)+glob.glob('kb/reference/*credential*.json'):
    print(p,os.path.getsize(p))
links=json.load(open('kb/exhibit_cert_links.json')); certs=links['certs']
n1=[]
for n,r,h,e in L:
    c=M.get(n); l=links['links'].get(n)
    if c or l: n1.append((n,h,(c or {}).get('tier'),(c or {}).get('name'),(c or {}).get('org'),[certs[i]['name'] for i in (l or {}).get('certs',[])] if l else None))
print(len(n1))
for a in n1: print(a[0][:58],'|',a[1],'|',a[2],a[3],'|',(a[4] or '')[:40],'|',a[5])
