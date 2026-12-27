import json,os,sys,csv
B='/tmp/claude-0/s/846507693353/scratchpad/cc1/'; os.chdir(B+'wt_p4m'); sys.path.insert(0,'kb')
import exhibit_name_check as X
c=X.Check('.'); O=c.open_names(); L=json.load(open(B+'left_235.json')); n=0
for name,raws,held,ev in L:
    if name not in O: continue
    conf,e,h=c.judge(name,O[name])
    if conf:
        n+=1; print(name[:58],'<=',' ;; '.join('%s [%s]'%(' '.join(r.split())[:62],','.join(k)) for r,k in list(e.items())[:3]))
print(n)
