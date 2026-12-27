import sys,csv,re,json,collections,os
B='/tmp/claude-0/s/846507693353/scratchpad/cc1/'; os.chdir(B+'wt_p4m'); sys.path.insert(0,'kb')
import exhibit_name_check as X
c=X.Check('.'); O=c.open_names(); N=[r['Item'] for r in csv.DictReader(open(B+'exh_now.csv',encoding='utf-8-sig',newline='')) if r['Status']=='Not curated']
out=[]
for n in N:
    if n not in O: out.append((n,None,[],{})); continue
    conf,ev,held=c.judge(n,O[n])
    if conf: continue
    out.append((n,O[n],held,{r:e for r,e in ev.items()}))
json.dump(out,open(B+'left_235.json','w'),ensure_ascii=False)
print(len(out)); g=collections.defaultdict(list)
for n,r,h,e in out:
    k='cert-name' if 'cert-name' in h else ('+'.join(h) or ('none' if r else 'no-open'))
    g[k].append((n,' '.join((r or [''])[0].split())))
for k,v in sorted(g.items(),key=lambda x:-len(x[1])): print(k,len(v))
print('--- cert-name')
for n,r in g['cert-name']: print(n[:70],'<=',r[:80])
