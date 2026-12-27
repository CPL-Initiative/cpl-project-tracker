import json,os,sys,re
B='/tmp/claude-0/s/846507693353/scratchpad/cc1/'; os.chdir(B+'wt_p4m'); sys.path.insert(0,'kb')
import exhibit_name_check as X
c=X.Check('.'); O=c.open_names(); L=json.load(open(B+'left_235.json')); out=[]
for name,raws,held,ev in L:
    if name not in O or c.judge(name,O[name])[0]: continue
    one=[c.ev.get(r.strip()) or {} for r in O[name]]
    T={X.style.restyle_title(X.rules.to_arabic(t)) for o in one for _,_,t in o.get('courses') or []}
    code=re.search(r'\b(?:RC\d{3}|H\d{2}|ELECT \d+|SHME \d+)\b|Saturday Classes|Orientation$',name)
    if code: out.append((name,sorted(T),[' '.join(r.split()) for r in O[name]],sorted({x for o in one for x in o.get('colleges') or []}),sorted({s+' '+n for o in one for s,n,_ in o.get('courses') or []})))
json.dump(out,open(B+'module_names.json','w')); print(len(out))
for n,t,r,col,cs in sorted(out): print(n[:66],'=>',' / '.join(t)[:60],'|',', '.join(cs)[:26],'|',', '.join(col)[:24])
