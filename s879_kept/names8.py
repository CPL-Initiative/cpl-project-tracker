import csv,sys,collections,random,json
B='/tmp/claude-0/s/846507693353/scratchpad/cc1/'; sys.path.insert(0,B+'wt_p4m/kb')
import exhibit_name_check as X
c=X.Check(B+'wt_p4m'); N=[r['Item'] for r in csv.DictReader(open(B+'exh_now.csv',encoding='utf-8-sig',newline='')) if r['Status']=='Not curated']
o=c.open_names(); t=collections.Counter(); P=[]; F=[]
for n in N:
    if n not in o: t['no open MAP title']+=1; continue
    conf,ev,held=c.judge(n,o[n]); full=all(ev.values())
    k='pass' if conf else 'only the CPL type' if held==['cpl-type'] and full else 'CPL type and no evidence' if held==['cpl-type'] else 'no evidence' if not held else 'rule: '+'+'.join(held)
    t[k]+=1; (P if conf else F).append((k,n,o[n][0],sorted({x for v in ev.values() for x in v})))
print(len(N),t.most_common(20)); json.dump({'pass':P,'fail':F},open(B+'names8.json','w'))
random.seed(11)
for k,n,r,e in random.sample(P,min(24,len(P))): print('  ',n[:60],'<=',' '.join(r.split())[:66],e)
