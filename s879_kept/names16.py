import json,os,sys,re,collections
B='/tmp/claude-0/s/846507693353/scratchpad/cc1/'; os.chdir(B+'wt_p4m'); sys.path.insert(0,'kb')
import exhibit_name_check as X
W=lambda s:' '.join(X.words(s))
L=json.load(open(B+'left_235.json')); K=json.load(open('kb/it_ai_credential_catalog.json'))['credentials']; M=json.load(open('kb/cos_matches.json')); M=M.get('matches') or M
by=collections.defaultdict(list)
for c in K: by[W(c['name'])].append((c['name'],c['issuer'],c.get('code'),'|'.join(c.get('sources') or [])))
ase={}
for c in K:
    if 'Automotive Service Excellence' in c['issuer'] or c['issuer']=='ASE': ase[c.get('code') or c['name']]=c['name']
print('ase',len(ase),list(ase.items())[:6])
n=0
for name,raws,held,ev in L:
    if not raws: continue
    bare=re.sub(r'\s*\([A-Z][A-Za-z&/-]{1,9}\)','',name); hit=by.get(W(name)) or by.get(W(bare)); m=re.match(r'^ASE ([A-Z]{1,3}\d+): (.+)$',name)
    if m and not hit:
        o=ase.get(m.group(1)); hit=[(o,'ASE',m.group(1),'')] if o and W(o)==W(m.group(2)) else None
    cos=M.get(name)
    if cos and cos.get('tier')=='exact' and not hit: hit=[(cos['name'],cos['org'],cos.get('acronym'),'cos')]
    if hit: n+=1; print(name[:60],'|',held,'|',hit[0][0][:44],'/',hit[0][1][:22],'/',hit[0][3][:22],'<=',' ;; '.join(' '.join(r.split())[:56] for r in raws[:3]))
print(n)
