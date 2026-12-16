import json,re,sys
ARGS=list(sys.argv[1:])
exec(open('/workspace/programs/inventory_only_setaside_20261215/decide.py').read().split("out=[]")[0])
def look(slug,cn):
    r=[x for x in rows if x['slug']==slug and x['cn']==cn][0]; r.update(meta.get((slug,cn),{}))
    S=set(norm_core(r['title'])); print('##',slug,cn,r['title'],'|',r['award'],'|',r.get('bucket'))
    seen=set()
    for e in titles[slug]:
        ce=set(norm_core(e['title']))
        if S and (S<=ce or ce<=S and ce) and len(S&ce)>=1:
            k=(e['title'][:50],e['award'][:25],e['src'][:18])
            if k in seen: continue
            seen.add(k)
            print('   ',e['src'][:26].ljust(26),e['title'][:52],'|',e['award'][:26],'|',e['url'][-48:])
for a in ARGS:
    s,c=a.split(':'); look(s,c)
