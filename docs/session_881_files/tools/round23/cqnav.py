"""The items of a curriQunet list the reader printed: python3 -I cqnav.py RUN NAME [regex]"""
import sys,re,json
sys.path.insert(0,'/tmp/claude-0/s/191517059510/scratchpad/missing23/work')
import cq
def items(run,name):
    j=json.loads(cq.answer(cq.load(run,name)))
    v=j if isinstance(j,list) else j.get('navs') or j.get('nav') or []
    out=[]
    def walk(v,d):
        for x in v:
            if isinstance(x,dict):
                out.append((d,x)); walk(x.get('navs') or x.get('items') or [],d+1)
    walk(v,0)
    return out
if __name__=='__main__':
    r=re.compile(sys.argv[3]) if len(sys.argv)>3 else None
    it=items(sys.argv[1],sys.argv[2]); print(sys.argv[2],len(it), list(it[0][1])[:20] if it else '')
    for d,x in it:
        t=x.get('text') or x.get('title') or ''
        if not r or r.search(t): print('   '*d,x.get('id'),t[:130],'| sub',x.get('subitemcount'))
