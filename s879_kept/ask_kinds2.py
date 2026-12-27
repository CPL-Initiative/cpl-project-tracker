import sys,collections,json
sys.path.insert(0,'kb')
import _pile_mint_dryrun as pm
inp=pm.load_inputs(); plan=pm.compute_plan(inp, pm.date.today().isoformat())
H=plan['held']['shell_title_no_convention']; print('held shell titles',len(H)); print('one row',json.dumps(H[0])[:420])
c=collections.Counter(r.get('kind') for r in H); print(len(c),'kinds'); 
cr=lambda r: r.get('credit') or r.get('band')
for k,n in c.most_common(24):
    ex=[r for r in H if r.get('kind')==k]; col=len({r['college'] for r in ex})
    print(n,'|',k,'|',col,'colleges |',collections.Counter(str(cr(r)) for r in ex).most_common(3),'|',[(r['college'],r['subject'],r['title'][:44]) for r in ex[:2]])
print('ruled kinds',[ (r.get('slug'),r['kinds'][:4]) for r in pm.RULED_KINDS])
