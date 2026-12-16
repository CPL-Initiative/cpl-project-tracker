import json,re,sys
o=json.load(open('/workspace/programs/inventory_only_setaside_20261215/match_pass1.json'))
sys.path.insert(0,'/workspace/programs/inventory_only_setaside_20261215')
def same(a,b):
    if a==b: return True
    return False
rev=[];auto=[]
for r in o:
    sc=[c for c in r['cands'] if (c[1]==r['ac'] or r['ac']=='?' or c[1]=='?')]
    r['same_class_cands']=sc
    if sc or r['text_hits'] or r.get('cn_hits'): rev.append(r)
    else: auto.append(r)
print(len(rev),len(auto))
json.dump(rev,open('/workspace/programs/inventory_only_setaside_20261215/review_set.json','w'),indent=0)
only=sys.argv[1] if len(sys.argv)>1 else None
for r in rev:
    if only and r['slug']!=only: continue
    print(f"{r['slug'][:12]}|{r['cn']}|{r['bucket']}|tw:{r.get('twin','')}|{r['title'][:42]}|{r['award'][:24]}|{r['ac']}")
    for c in r['same_class_cands'][:3]: print('    C',c[0],c[2][:52],'|',c[3][:18],'|',c[4][:24],'|',c[5][-48:])
    for h in r['text_hits'][:2]: print('    T',h)
    for h in r.get('cn_hits',[])[:2]: print('    N',h)
