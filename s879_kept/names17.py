import json,os,sys,re,collections
B='/tmp/claude-0/s/846507693353/scratchpad/cc1/'; os.chdir(B+'wt_p4m'); sys.path.insert(0,'kb')
import exhibit_name_check as X
W=lambda s:' '.join(X.words(s))
L=json.load(open(B+'left_235.json')); K=json.load(open('kb/it_ai_credential_catalog.json'))['credentials']
ase={}
for c in K:
    if 'Automotive Service Excellence' in c['issuer'] or c['issuer']=='ASE':
        m=re.search(r'(?:^| - |\()([A-Z]{1,3}\d+)\)?:? (.+)$',c['name'])
        if m: ase.setdefault(m.group(1),[]).append((m.group(2),c.get('sources')))
print(len(ase),{k:v[0] for k,v in list(ase.items())[:3]})
for name,raws,held,ev in L:
    if not raws or 'ASE' not in name: continue
    m=re.match(r'^ASE ([A-Z]{1,3}\d+): (.+)$',name); o=ase.get(m.group(1)) if m else None
    print(name[:62],'|',held,'|',('OFFICIAL' if o and any(W(x[0])==W(m.group(2)) for x in o) else 'differs: '+str([x[0][:40] for x in o]) if o else '-')[:70],'<=',' ;; '.join(' '.join(r.split())[:64] for r in raws[:3]))
